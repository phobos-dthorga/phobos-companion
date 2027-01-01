//! How long the Companion's own pages take to open (0.208.0; phobos-rimworld's slice sp-s1.2, `docs/development/companion-speed.md`
//! there, SP1 and SP2). **Phobos Scope records it and owns the format**: this module says what to measure and where the captures go,
//! and never writes or reads one's JSON itself.
//!
//! **One capture for each opening**, from the moment a page is chosen until the window's memory was read after it, or until the
//! person leaves it. In it:
//!
//! | Name | What it is |
//! | --- | --- |
//! | `opening.ready` | A gauge in ms, told by the window: from the choice until the last answer was drawn. It crosses threads, so it is no scope |
//! | `opening.readable` | A gauge in ms, told by the window (0.214.0): from the choice until the page's kept answer was drawn, so there was something to read. Absent where none was shown |
//! | `opening.draw` | A gauge in ms: from the last answer until the window had drawn it |
//! | `opening.left` | A gauge in ms, in place of `ready` and `draw`: how long the person had waited when they went elsewhere |
//! | `opening.memory` | A gauge in bytes: the window's own processes, a moment after the page was ready |
//! | `kit.run` | A scope for each run of the tool kit the page made, waiting for another's lock included |
//! | `kit.ready` | An increment for each run that was begun beforehand (0.215.0, `ready`), timed from when it was given its words |
//! | `kit.turn` | A scope for each wait: for a turn among the slow readings, or for the same reading already under way |
//! | `kit.answer` | An increment in bytes: what the kit printed |
//! | `kit.reading` | The tool and report of each run, never its options, which hold folders and names |
//!
//! **What counts as the page's**: runs asked while its opening is under way, but for the readings the program asks ahead by itself.
//! The opening belongs to the worker thread running the request (`within`), as its lane does.
//!
//! **What it costs** is Scope's own figure in each capture, shown on the page apart from every other. Beside it: two short messages
//! from the window and one small file for each opening; when there was something to read travels in those two. A page already open is not measured at all.
//!
//! **It is also the one place that knows how long a reading usually takes** (`usual`), which `watched` gives its time limits by.

use crate::lanes::{self, Lane};
use crate::{activity, plugins, prefs, time};
use phobos_scope_core::recording::{
    CaptureOptions, ContextLabel, Counter, CounterKind, Operation, Recorder, Scope, StopReason,
};
use phobos_scope_core::{
    Error, Mode, ValidatedCapture, counter_statistics, read_capture, recording_cost, statistics, write_capture,
};
use serde::{Deserialize, Serialize};
use std::cell::Cell;
use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, LazyLock, Mutex, MutexGuard, PoisonError};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use std::{env, fs, thread};

/// The kit's setting for the folder, its variable, and the folder made inside it (phobos-modkit `companion_speed.py`).
const SETTING: &str = "companionSpeedPath";
const VARIABLE: &str = "PHOBOS_COMPANION_SPEED";
const FOLDER: &str = "companion-speed";
/// The tools' cache, where the folder is unless the setting says otherwise (phobos-modkit `paths.py`).
const CACHE_SETTING: &str = "modkitCachePath";
const CACHE_VARIABLE: &str = "PHOBOS_MODKIT_CACHE";
const CACHE_DEFAULT: &str = "phobos-modkit";
/// What each version came to, in the program's own folder, so the records copy takes it: it cannot be made again.
pub const TREND_FILE: &str = "page-speed.json";
const TREND_FORMAT: u32 = 1;

const READY: &str = "opening.ready";
const READABLE: &str = "opening.readable";
const DRAW: &str = "opening.draw";
const LEFT: &str = "opening.left";
const WINDOW: &str = "start.window";
const SCRIPTS: &str = "start.scripts";
const MEMORY: &str = "opening.memory";
const RUN: &str = "kit.run";
const TURN: &str = "kit.turn";
const BEFOREHAND: &str = "kit.ready";
const ANSWER: &str = "kit.answer";
const READING: &str = "kit.reading";
const PAGE_KEY: &str = "page";
const CAME_KEY: &str = "came";
const VERSION_KEY: &str = "companion_version";

/// Openings longer than this are cut off by the recorder; Scope's own limit.
const LONGEST: Duration = Duration::from_secs(3_600);
/// The most captures of one version read again as the program starts.
const MOST_READ: usize = 4_000;
/// How long after a page is ready its memory is read, and the longest wait for that reading.
const SETTLE: Duration = Duration::from_millis(500);
const SETTLE_WAIT: Duration = Duration::from_secs(4);

/// How a page came to be opened. Only `Page` counts towards a page's usual figures: at a start and at a change of game the window
/// reads much that is not the page's.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Came {
    /// The person went to it.
    Page,
    /// The page stayed and the game changed.
    Game,
    /// The program's first page.
    Start,
    /// The page was kept in memory, so nothing was opened (0.210.0).
    Kept,
    /// The page was read again on the person's press (0.217.0): counted, as a row of its own.
    Again,
}

impl Came {
    fn word(self) -> &'static str {
        match self {
            Came::Page => "page",
            Came::Game => "game",
            Came::Start => "start",
            Came::Kept => "kept",
            Came::Again => "again",
        }
    }
}

/// When an opening had something to read, as the window says it (0.214.0).
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
pub struct Readable {
    pub id: u64,
    pub ms: f64,
}

/// What the window says of a start, both in milliseconds of the clock (0.246.0; phobos-rimworld's slice sp-s6.2): when its scripts
/// began, and when they chose the first page.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Started {
    pub scripts_at: f64,
    pub chosen_at: f64,
}

impl Started {
    /// How long until the window's scripts began, from when the window was wanted, and from there to the first page. None for
    /// anything that is no start: the clock was set, or the window was only loaded again.
    fn since(self, wanted: f64) -> Option<(f64, f64)> {
        let (window, scripts) = (self.scripts_at - wanted, self.chosen_at - self.scripts_at);
        let sound = |ms: f64| ms.is_finite() && (0.0..LONGEST_START).contains(&ms);
        (sound(window) && sound(scripts)).then_some((window, scripts))
    }
}

/// A start longer than this is none, in milliseconds.
const LONGEST_START: f64 = 600_000.0;

/// When the window was last wanted, as milliseconds of the clock, until a start took it: 0 for none.
static WANTED: AtomicU64 = AtomicU64::new(0);

/// The window is wanted now: the program began, or it opens again from beside the clock.
pub fn window_wanted() {
    WANTED.store(unix_ms(), Ordering::SeqCst);
}

/// One opening, as its capture says.
#[derive(Debug, Clone, PartialEq)]
pub struct Opening {
    pub page: String,
    pub came: String,
    /// None when the person left before it was ready.
    pub ready_ms: Option<f64>,
    pub left_ms: Option<f64>,
    /// None when no kept answer was shown, and in captures from before 0.214.0.
    pub readable_ms: Option<f64>,
    pub draw_ms: Option<f64>,
    pub runs: u64,
    /// Those of them that were begun beforehand; none in captures from before 0.215.0.
    pub begun_ahead: f64,
    pub waited_ms: f64,
    pub kit_ms: f64,
    pub answer_bytes: f64,
    pub memory_bytes: Option<f64>,
    /// A start's own: until the window's scripts began, and from there to the first page; None before 0.246.0.
    pub window_ms: Option<f64>,
    pub scripts_ms: Option<f64>,
    pub recording_ms: f64,
}

impl Opening {
    /// None for a capture that is not one of ours, or that ended with neither a time nor a leaving.
    pub fn of(capture: &ValidatedCapture) -> Option<Self> {
        let data = capture.data();
        let said = |key: &str| data.metadata.iter().find(|one| one.key == key).map(|one| one.value.clone());
        let operations = statistics(capture);
        let counters = counter_statistics(capture);
        let ran = |name: &str| operations.iter().find(|one| one.name == name);
        let last =
            |name: &str| counters.iter().find(|one| one.name == name && one.samples > 0).and_then(|one| one.last);
        let sum = |name: &str| counters.iter().find(|one| one.name == name).and_then(|one| one.sum);
        let opening = Self {
            page: said(PAGE_KEY)?,
            came: said(CAME_KEY)?,
            ready_ms: last(READY),
            left_ms: last(LEFT),
            readable_ms: last(READABLE),
            draw_ms: last(DRAW),
            runs: ran(RUN).map_or(0, |one| one.calls),
            begun_ahead: sum(BEFOREHAND).unwrap_or(0.0),
            waited_ms: ran(TURN).map_or(0.0, |one| one.total_ms),
            kit_ms: ran(RUN).map_or(0.0, |one| one.total_ms),
            answer_bytes: sum(ANSWER).unwrap_or(0.0),
            memory_bytes: last(MEMORY),
            window_ms: last(WINDOW),
            scripts_ms: last(SCRIPTS),
            recording_ms: recording_cost(capture).map_or(0.0, |cost| cost.total_ms),
        };
        (opening.ready_ms.is_some() || opening.left_ms.is_some()).then_some(opening)
    }
}

/// What one page's openings in one version came to. Each figure but the counts and sums is the middle one (the median) of the
/// openings that got ready, so one slow start does not stand for all.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Row {
    pub page: String,
    /// Openings that got ready, and those left before.
    pub openings: u64,
    pub left: u64,
    /// Every opening's wait added up, those left early included: what the page cost the person.
    pub in_all_ms: f64,
    pub ready_ms: f64,
    pub slowest_ms: f64,
    /// When there was something to read: the middle one of the openings that showed a kept answer, those left early included, since
    /// a person may leave because they read it (0.214.0). None where none did.
    pub readable_ms: Option<f64>,
    /// How many openings that speaks for.
    pub readable_openings: u64,
    pub runs: f64,
    pub waited_ms: f64,
    pub kit_ms: f64,
    pub answer_bytes: f64,
    pub draw_ms: f64,
    pub memory_bytes: Option<f64>,
    /// The program's start alone (0.246.0): until its window's scripts began, and from there to its first page.
    pub window_ms: Option<f64>,
    pub scripts_ms: Option<f64>,
    /// What measuring one opening cost.
    pub recording_ms: f64,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Version {
    pub version: String,
    /// The day it was last used, in UTC.
    pub last: String,
    pub pages: Vec<Row>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Trend {
    pub format: u32,
    /// Oldest first.
    pub versions: Vec<Version>,
}

fn median(mut values: Vec<f64>) -> Option<f64> {
    if values.is_empty() {
        return None;
    }
    values.sort_by(f64::total_cmp);
    let middle = values.len() / 2;
    Some(if values.len() % 2 == 1 { values[middle] } else { f64::midpoint(values[middle - 1], values[middle]) })
}

/// The rows of one version's openings, one for each page, by name. The program's start is a row of its own, and so is a page read
/// again on the person's press (0.217.0): "again" and its name, since such a reading takes nothing from memory. A start may open on
/// any page (0.248.0), so how long its first page took is told from those that opened on Home alone, or it would change with the page.
pub fn rows(openings: &[Opening]) -> Vec<Row> {
    let mut pages: BTreeMap<String, Vec<&Opening>> = BTreeMap::new();
    for opening in openings {
        match opening.came.as_str() {
            "page" => pages.entry(opening.page.clone()).or_default().push(opening),
            "start" => pages.entry("start".to_owned()).or_default().push(opening),
            "again" => pages.entry(format!("again {}", opening.page)).or_default().push(opening),
            _ => {}
        }
    }
    pages.into_iter().map(|(page, openings)| row(&page, &openings)).collect()
}

const HOME: &str = "home";

fn row(page: &str, openings: &[&Opening]) -> Row {
    let start = page == "start";
    let told: Vec<&Opening> = openings.iter().copied().filter(|one| !start || one.page == HOME).collect();
    let ready: Vec<&Opening> = told.iter().copied().filter(|one| one.ready_ms.is_some()).collect();
    let before = |of: &dyn Fn(&Opening) -> Option<f64>| median(openings.iter().filter_map(|one| of(one)).collect());
    let middle = |of: &dyn Fn(&Opening) -> Option<f64>| median(ready.iter().filter_map(|one| of(one)).collect());
    let readable: Vec<f64> = told.iter().filter_map(|one| one.readable_ms).collect();
    let every = |of: &dyn Fn(&Opening) -> Option<f64>| middle(of).unwrap_or_default();
    Row {
        page: page.to_owned(),
        openings: ready.len() as u64,
        left: (told.len() - ready.len()) as u64,
        in_all_ms: openings.iter().filter_map(|one| one.ready_ms.or(one.left_ms)).sum(),
        ready_ms: every(&|one| one.ready_ms),
        slowest_ms: ready.iter().filter_map(|one| one.ready_ms).fold(0.0, f64::max),
        readable_openings: readable.len() as u64,
        readable_ms: median(readable),
        runs: every(&|one| Some(one.runs as f64)),
        waited_ms: every(&|one| Some(one.waited_ms)),
        kit_ms: every(&|one| Some(one.kit_ms)),
        answer_bytes: every(&|one| Some(one.answer_bytes)),
        draw_ms: every(&|one| one.draw_ms),
        memory_bytes: middle(&|one| one.memory_bytes),
        window_ms: before(&|one| one.window_ms),
        scripts_ms: before(&|one| one.scripts_ms),
        recording_ms: median(openings.iter().map(|one| one.recording_ms).collect()).unwrap_or_default(),
    }
}

impl Trend {
    /// Puts a version's rows in. A page's kept row stays while it speaks for more openings than the new one, since its captures may
    /// have been cleaned up.
    pub fn put(&mut self, version: &str, day: &str, rows: Vec<Row>) {
        self.format = TREND_FORMAT;
        let at = self.versions.iter().position(|one| one.version == version).unwrap_or_else(|| {
            self.versions.push(Version { version: version.to_owned(), ..Version::default() });
            self.versions.len() - 1
        });
        let mut kept = self.versions.remove(at);
        day.clone_into(&mut kept.last);
        for row in rows {
            match kept.pages.iter_mut().find(|one| one.page == row.page) {
                Some(before) if before.openings + before.left > row.openings + row.left => {}
                Some(before) => *before = row,
                None => kept.pages.push(row),
            }
        }
        // The version last used stands last.
        self.versions.push(kept);
    }
}

/// The trend, or an empty one. One that can't be read, or of a later format, is an error: it is a record, so it is never written over.
fn read_trend(file: &Path) -> Result<Trend, String> {
    let Some(value) = prefs::read_json(file).map_err(|problem| problem.detail)? else {
        return Ok(Trend::default());
    };
    let trend: Trend = serde_json::from_value(value).map_err(|problem| format!("{}: {problem}", file.display()))?;
    if trend.format == TREND_FORMAT {
        Ok(trend)
    } else {
        Err(format!("{}: written by another version of this program", file.display()))
    }
}

/// A folder the person's settings name, or a variable in their place.
fn named(variable: &str, setting: &str, data: &Path) -> Option<PathBuf> {
    env::var(variable)
        .ok()
        .filter(|text| !text.is_empty())
        .or_else(|| plugins::central_value(setting, data))
        .map(PathBuf::from)
        .filter(|path| path.is_absolute())
}

/// The tools' cache, as the tools find it.
pub fn tools_cache(data: &Path) -> PathBuf {
    named(CACHE_VARIABLE, CACHE_SETTING, data).unwrap_or_else(|| env::temp_dir().join(CACHE_DEFAULT))
}

/// Where the captures go: the setting's folder, else the tools' cache, always in a folder of their own.
fn folder(data: &Path) -> PathBuf {
    named(VARIABLE, SETTING, data).unwrap_or_else(|| tools_cache(data)).join(FOLDER)
}

/// Where one version's openings are kept.
#[derive(Debug, Clone)]
pub struct Place {
    /// The folder of every version's captures.
    pub captures: PathBuf,
    pub trend: PathBuf,
    pub version: String,
}

#[derive(Debug)]
struct Open {
    id: u64,
    page: String,
    began: Instant,
    ready: bool,
}

/// An opening that ended, not kept yet.
#[derive(Debug)]
pub struct Ended {
    capture: Arc<ValidatedCapture>,
    page: String,
}

#[derive(Debug, Default)]
struct Kept {
    /// This version's openings; None until they were read again from their captures.
    openings: Option<Vec<Opening>>,
    /// Why the last one could not be kept.
    problem: Option<String>,
}

/// The recorder of the program's page openings.
#[derive(Debug)]
pub struct PageTimes {
    recorder: Recorder,
    run: Operation,
    turn: Operation,
    ready: Counter,
    readable: Counter,
    draw: Counter,
    left: Counter,
    memory: Counter,
    window: Counter,
    scripts: Counter,
    answer: Counter,
    beforehand: Counter,
    reading: ContextLabel,
    place: Mutex<Option<Place>>,
    open: Mutex<Option<Open>>,
    kept: Mutex<Kept>,
}

fn lock<T>(of: &Mutex<T>) -> MutexGuard<'_, T> {
    of.lock().unwrap_or_else(PoisonError::into_inner)
}

impl PageTimes {
    fn new() -> Result<Self, Error> {
        let recorder = Recorder::new();
        let gauge = |name, unit| recorder.register_counter(name, "page", unit, CounterKind::Gauge);
        Ok(Self {
            run: recorder.register_operation(RUN, "kit")?,
            turn: recorder.register_operation(TURN, "kit")?,
            ready: gauge(READY, "ms")?,
            readable: gauge(READABLE, "ms")?,
            draw: gauge(DRAW, "ms")?,
            left: gauge(LEFT, "ms")?,
            memory: gauge(MEMORY, "bytes")?,
            window: gauge(WINDOW, "ms")?,
            scripts: gauge(SCRIPTS, "ms")?,
            answer: recorder.register_counter(ANSWER, "kit", "bytes", CounterKind::Increment)?,
            beforehand: recorder.register_counter(BEFOREHAND, "kit", "runs", CounterKind::Increment)?,
            reading: recorder.register_context(READING, "kit")?,
            recorder,
            place: Mutex::default(),
            open: Mutex::default(),
            kept: Mutex::default(),
        })
    }

    /// Measures from now on. Until this is called nothing is recorded.
    pub fn keep_in(&self, place: Place) {
        *lock(&self.place) = Some(place);
    }

    /// A page was chosen: whatever was being measured ends, and this opening begins. Runs asked from now on are its own. What ended
    /// is given back, to be kept (`keep`) without holding up the window.
    #[must_use = "what ended is still to be kept"]
    pub fn opening(&self, id: u64, page: &str, came: Came) -> Option<Ended> {
        let place = lock(&self.place).clone()?;
        let mut open = lock(&self.open);
        let before = self.finish(&mut open, StopReason::Manual);
        let options = CaptureOptions {
            mode: Mode::Detailed,
            max_duration: LONGEST,
            metadata: vec![
                (PAGE_KEY.to_owned(), page.to_owned()),
                (CAME_KEY.to_owned(), came.word().to_owned()),
                (VERSION_KEY.to_owned(), place.version),
                ("system".to_owned(), env::consts::OS.to_owned()),
            ],
            ..CaptureOptions::default()
        };
        if self.recorder.start(options).is_ok() {
            *open = Some(Open { id, page: page.to_owned(), began: Instant::now(), ready: false });
        }
        before
    }

    /// The opening under way had something to read after this long: told with the message that ends it, so it costs none of its own.
    pub fn readable(&self, said: Readable) {
        let open = lock(&self.open);
        if said.ms.is_finite() && said.ms >= 0.0 && open.as_ref().is_some_and(|one| one.id == said.id && !one.ready) {
            self.recorder.sample(self.readable, said.ms);
        }
    }

    /// How the start under way came to its first page.
    pub fn started(&self, id: u64, window_ms: f64, scripts_ms: f64) {
        let open = lock(&self.open);
        if open.as_ref().is_some_and(|one| one.id == id && !one.ready) {
            self.recorder.sample(self.window, window_ms);
            self.recorder.sample(self.scripts, scripts_ms);
        }
    }

    /// The window has drawn the page's last answer: how long that took from the choice, and from the answer.
    pub fn opened(&self, id: u64, ready_ms: f64, draw_ms: f64) -> bool {
        let mut open = lock(&self.open);
        let Some(now) = open.as_mut().filter(|one| one.id == id && !one.ready) else { return false };
        now.ready = true;
        self.recorder.sample(self.ready, ready_ms);
        self.recorder.sample(self.draw, draw_ms);
        true
    }

    /// The page is measured: its memory, when it could be read, and its capture kept.
    pub fn settled(&self, id: u64, memory: Option<u64>) {
        let mut open = lock(&self.open);
        if !open.as_ref().is_some_and(|one| one.id == id && one.ready) {
            return;
        }
        if let Some(bytes) = memory {
            self.recorder.sample(self.memory, bytes as f64);
        }
        let done = self.finish(&mut open, StopReason::Manual);
        drop(open);
        if let Some(ended) = done {
            self.keep(&ended);
        }
    }

    /// The opening under way is not kept.
    pub fn put_aside(&self, id: u64) {
        let mut open = lock(&self.open);
        if open.as_ref().is_some_and(|one| one.id == id && !one.ready) {
            let _ = self.finish(&mut open, StopReason::Manual);
        }
    }

    /// The program closes: what was being measured is kept first.
    pub fn end(&self) {
        let done = self.finish(&mut lock(&self.open), StopReason::ApplicationExit);
        if let Some(ended) = done {
            self.keep(&ended);
        }
        *lock(&self.place) = None;
    }

    fn finish(&self, open: &mut Option<Open>, reason: StopReason) -> Option<Ended> {
        let was = open.take()?;
        if !was.ready {
            self.recorder.sample(self.left, was.began.elapsed().as_secs_f64() * 1000.0);
        }
        self.recorder.stop(reason).ok().flatten().map(|capture| Ended { capture, page: was.page })
    }

    /// Writes the capture, and works this version's rows out again.
    pub fn keep(&self, ended: &Ended) {
        let (Some(place), Some(opening)) = (lock(&self.place).clone(), Opening::of(&ended.capture)) else { return };
        let mut kept = lock(&self.kept);
        let folder = place.captures.join(&place.version);
        let done = (|| {
            // Those there already are read before this one joins them.
            let openings = kept.openings.get_or_insert_with(|| read_openings(&folder));
            let millis = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis());
            // Two kept in one millisecond are two files: the later takes the next name free.
            let free = (millis..)
                .map(|at| folder.join(format!("{at}-{}.json", ended.page)))
                .find(|file| !file.exists())
                .ok_or("no name is free")?;
            write_capture(&ended.capture, &free).map_err(|e| e.to_string())?;
            openings.push(opening);
            let mut trend = read_trend(&place.trend)?;
            trend.put(&place.version, &time::now_utc()[..10], rows(openings));
            let value = serde_json::to_value(&trend).map_err(|e| e.to_string())?;
            prefs::write_json(&place.trend, &value).map_err(|problem| problem.detail)
        })();
        kept.problem = done.err();
    }

    /// Whether a run on this thread belongs to the opening under way.
    fn mine(&self, open: Option<&Open>) -> bool {
        !matches!(lanes::current(), Lane::Background | Lane::Panel)
            && open.is_some_and(|one| !one.ready && one.id == here())
    }

    /// Times a run of the kit until what it returns is dropped, when it belongs to the opening under way.
    pub fn run(&self, what: &str) -> Option<Scope<'_>> {
        let open = lock(&self.open);
        self.mine(open.as_ref()).then(|| {
            self.recorder.context(self.reading, what);
            self.recorder.measure(self.run)
        })
    }

    /// Times a wait: for a turn, or for the same reading already under way.
    pub fn wait(&self) -> Option<Scope<'_>> {
        let open = lock(&self.open);
        self.mine(open.as_ref()).then(|| self.recorder.measure(self.turn))
    }

    /// A run of this opening's answered with this many bytes.
    pub fn answered(&self, bytes: usize) {
        self.count(self.answer, bytes as f64);
    }

    /// A run of this opening's was begun beforehand.
    pub fn begun_ahead(&self) {
        self.count(self.beforehand, 1.0);
    }

    fn count(&self, counter: Counter, by: f64) {
        let open = lock(&self.open);
        if self.mine(open.as_ref()) {
            self.recorder.sample(counter, by);
        }
    }

    /// What the page's openings came to, version by version.
    pub fn report(&self) -> Report {
        let Some(place) = lock(&self.place).clone() else { return Report::default() };
        let problem = lock(&self.kept).problem.clone();
        let (versions, unread) = match read_trend(&place.trend) {
            Ok(trend) => (trend.versions, None),
            Err(why) => (Vec::new(), Some(why)),
        };
        Report {
            measuring: true,
            version: place.version,
            folder: place.captures.display().to_string(),
            versions,
            problem: unread.or(problem),
        }
    }
}

/// What the page is told.
#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct Report {
    /// False in a development build, which would time itself and not what people run.
    pub measuring: bool,
    pub version: String,
    pub folder: String,
    /// The version last used last.
    pub versions: Vec<Version>,
    pub problem: Option<String>,
}

/// One version's openings, read again from their captures: the newest, when there are very many. One that can't be read is passed over.
fn read_openings(folder: &Path) -> Vec<Opening> {
    let mut files: Vec<PathBuf> = fs::read_dir(folder)
        .into_iter()
        .flatten()
        .filter_map(|entry| Some(entry.ok()?.path()))
        .filter(|path| path.extension().is_some_and(|e| e == "json"))
        .collect();
    files.sort();
    let skip = files.len().saturating_sub(MOST_READ);
    files[skip..].iter().filter_map(|path| Opening::of(&read_capture(fs::File::open(path).ok()?).ok()?)).collect()
}

/// The program's one recorder.
pub static HERE: LazyLock<PageTimes> =
    LazyLock::new(|| PageTimes::new().expect("the names above are unique and short"));

/// Begins measuring, into the folder the settings name. A development build is left out: it is many times slower than what people run.
pub fn start(data: &Path, version: &str) {
    if !cfg!(debug_assertions) {
        HERE.keep_in(Place { captures: folder(data), trend: data.join(TREND_FILE), version: version.to_owned() });
    }
}

/// The longest page name taken, and what it may hold: it names a file.
const MAX_PAGE: usize = 40;

/// A page was chosen. Quick, since the window's own thread runs it: what ended is kept on another. `before` is when the page left
/// for it had something to read, if it did and never got ready.
/// `started` comes with the program's first page alone.
pub fn opening(id: u64, page: &str, came: Came, before: Option<Readable>, started: Option<Started>) {
    if let Some(said) = before {
        HERE.readable(said);
    }
    if id == 0 || page.is_empty() || page.len() > MAX_PAGE || !page.bytes().all(|b| b.is_ascii_lowercase()) {
        return;
    }
    if let Some(ended) = HERE.opening(id, page, came) {
        thread::spawn(move || HERE.keep(&ended));
    }
    if came == Came::Start
        && let Some((window, scripts)) = started
            .filter(|_| WANTED.load(Ordering::SeqCst) > 0)
            .and_then(|said| said.since(WANTED.swap(0, Ordering::SeqCst) as f64))
    {
        HERE.started(id, window, scripts);
    }
}

/// The window was hidden while the page opened, and draws nothing then: its time says nothing of the page, so it is not kept.
pub fn put_aside(id: u64) {
    HERE.put_aside(id);
}

/// The page is ready: keeps its times, then, on a thread of its own, its memory once the window has settled, unless another page
/// was opened meanwhile.
pub fn opened(id: u64, ready_ms: f64, draw_ms: f64, readable_ms: Option<f64>) {
    if !(ready_ms.is_finite() && draw_ms.is_finite() && ready_ms >= draw_ms && draw_ms >= 0.0) {
        return;
    }
    if let Some(ms) = readable_ms.filter(|&ms| ms <= ready_ms) {
        HERE.readable(Readable { id, ms });
    }
    if !HERE.opened(id, ready_ms, draw_ms) {
        return;
    }
    thread::spawn(move || HERE.settled(id, settled_memory()));
}

/// What the window holds once it has settled, from the first reading of the computer after that; None when none comes.
fn settled_memory() -> Option<u64> {
    let (began, from) = (Instant::now(), unix_ms() + SETTLE.as_millis() as u64);
    while began.elapsed() < SETTLE_WAIT {
        if let Some(sample) = activity::recent().last().filter(|sample| sample.at >= from) {
            return sample.window;
        }
        thread::sleep(Duration::from_millis(100));
    }
    None
}

fn unix_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

thread_local! {
    /// The opening this thread's work was asked for; 0 for none.
    static OPENING: Cell<u64> = const { Cell::new(0) };
}

/// The opening under way, for a request that has just come in; 0 when none is.
pub fn under_way() -> u64 {
    lock(&HERE.open).as_ref().filter(|one| !one.ready).map_or(0, |one| one.id)
}

/// The opening this thread works for, to hand on to a thread it starts.
pub fn here() -> u64 {
    OPENING.with(Cell::get)
}

/// Runs `work` as asked for by this opening, then puts the thread back as it was.
pub fn within<T>(opening: u64, work: impl FnOnce() -> T) -> T {
    let before = OPENING.with(|cell| cell.replace(opening));
    let answer = work();
    OPENING.with(|cell| cell.set(before));
    answer
}

/// The longest each kind of reading worked before it answered, in this run of the program, whoever asked it.
static USUAL: Mutex<Option<HashMap<String, Duration>>> = Mutex::new(None);

/// How long this kind of reading takes at most, or None when it has not been timed. What `watched` gives its limits by.
pub fn usual(what: &str) -> Option<Duration> {
    lock(&USUAL).as_ref()?.get(what).copied()
}

/// A reading answered after working this long.
pub fn worked(what: &str, worked: Duration) {
    let mut kept = lock(&USUAL);
    let longest = kept.get_or_insert_default().entry(what.to_owned()).or_default();
    *longest = worked.max(*longest);
}

#[cfg(test)]
#[path = "tests/page_times.rs"]
mod tests;
