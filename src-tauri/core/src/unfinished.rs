//! Opening where the person left off (0.248.0; phobos-rimworld's slice sp-s9, SP11; the owner's cards of 31 Dec 2026): the page they
//! were on, and what they had half written, kept on disk so that a close, a crash or a power cut loses neither.
//!
//! - **The window tells every change at once; this writes it within half a second**, on a thread of its own, and as the window closes.
//!   So a crash of the window loses nothing, and a power cut the last half second.
//! - **Each half-written thing is a file of its own**, `unfinished/<hash of its key>.json`, written whole through `prefs`: a power cut
//!   leaves the old one or the new one, and spoils no other.
//! - **It goes when the person finished it, or let it go.** Nothing here lets go of anything by its age.
//! - **`where-you-were.json` holds the place and how that window stands.** One that was still opening when it ended is not opened by
//!   itself again: a page that stops the window would stop it at every start.
//! - **The window never sends what stands in a secret box**: which parts keep what they hold is its own rule
//!   (`src/lib/unfinished/`), with a check over every part.

use crate::failure::{Failure, FailureCode};
use crate::prefs;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::fmt::Write as _;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Condvar, Mutex, MutexGuard, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

const CHOICE_FILE: &str = "reopening.json";
const PLACE_FILE: &str = "where-you-were.json";
const FOLDER: &str = "unfinished";
const FORMAT: u64 = 1;
/// What every address begins with (`src/lib/navigation/place.ts`).
const SCHEME: &str = "dthorga://";
const MAX_ADDRESS: usize = 4000;
const MAX_KEY: usize = 400;
const MAX_NAME: usize = 300;
/// A mod list of thousands, or a page many times what Steam takes, stays well under this.
const MAX_CONTENT: usize = 1024 * 1024;
const MAX_ITEMS: usize = 500;
/// How long changes are gathered before they are written.
const GATHER: Duration = Duration::from_millis(500);
/// How long to wait before trying again what could not be written.
const AGAIN: Duration = Duration::from_secs(5);
/// A window that closes still opening after this long was stuck, not closed in a hurry.
const STUCK: Duration = Duration::from_secs(15);

/// What the person chose: both start on.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Choice {
    /// The window opens on the page it closed on.
    pub place: bool,
    /// What is half written is kept.
    pub words: bool,
}

/// One half-written thing, as the window tells it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Item {
    /// Where it is written: the place's address.
    pub address: String,
    /// What it is, in the person's language: "The Workshop page of Base".
    pub about: String,
    /// How it begins, to know it by.
    pub begins: String,
    /// What its part of the page needs to put it back. Only that part reads it.
    pub content: Value,
}

/// One kept, with its key and when it was last changed, in seconds since 1970.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Kept {
    pub key: String,
    pub at: u64,
    #[serde(flatten)]
    pub item: Item,
}

/// What a window that opens is told.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Opened {
    pub choice: Choice,
    /// The page to open on.
    pub place: Option<String>,
    /// The page the last window was still opening when it ended: offered, not opened.
    pub held: Option<String>,
    /// The last window did not close: a power cut, a crash, or its process ended.
    pub suddenly: bool,
    /// The newest first.
    pub items: Vec<Kept>,
    /// Files that could not be read.
    pub unread: usize,
}

/// How the window that shows the place stands.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
enum Stands {
    Opening,
    Open,
    Closed,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct Place {
    version: u64,
    address: String,
    window: Stands,
}

struct Held {
    data: Option<PathBuf>,
    /// As last read or chosen.
    choice: Choice,
    place: Option<Place>,
    /// Since when the window opens.
    opening: Option<Instant>,
    place_changed: bool,
    /// Changed since the last writing; None is one that goes.
    items: BTreeMap<String, Option<Kept>>,
    /// Why the last writing failed, until one goes well.
    problem: Option<String>,
    writes: bool,
}

/// What the program holds of it, and the thread that writes it.
pub struct Keeper {
    held: Mutex<Held>,
    changed: Condvar,
    /// One writing at a time, so an older one never lands after a newer.
    writing: Mutex<()>,
}

/// The program's own.
pub static HERE: Keeper = Keeper::new();

fn lock<T>(what: &Mutex<T>) -> MutexGuard<'_, T> {
    what.lock().unwrap_or_else(PoisonError::into_inner)
}

/// What the person chose; a file that can't be read is as if nothing was chosen.
pub fn choice(data: &Path) -> Choice {
    let kept = prefs::read_json(&data.join(CHOICE_FILE)).ok().flatten();
    let said = |key: &str| kept.as_ref().and_then(|kept| kept[key].as_bool()).unwrap_or(true);
    Choice { place: said("place"), words: said("words") }
}

/// Until the person says otherwise.
const BOTH: Choice = Choice { place: true, words: true };

fn one_line(text: &str, most: usize) -> bool {
    text.chars().count() <= most && !text.chars().any(char::is_control)
}

fn checked_address(address: &str) -> Result<(), Failure> {
    if address.starts_with(SCHEME) && one_line(address, MAX_ADDRESS) {
        return Ok(());
    }
    Err(Failure::refused("that is not the address of a page"))
}

fn checked(key: &str, item: &Item) -> Result<(), Failure> {
    checked_address(&item.address)?;
    if key.is_empty()
        || !one_line(key, MAX_KEY)
        || !one_line(&item.about, MAX_NAME)
        || !one_line(&item.begins, MAX_NAME)
    {
        return Err(Failure::refused("that is not something half written"));
    }
    if serde_json::to_string(&item.content).map_or(usize::MAX, |text| text.len()) > MAX_CONTENT {
        return Err(Failure::refused("it is too large to keep while it is unfinished"));
    }
    Ok(())
}

fn file_of(data: &Path, key: &str) -> PathBuf {
    let mut name = String::new();
    for byte in &Sha256::digest(key.as_bytes())[..16] {
        let _ = write!(name, "{byte:02x}");
    }
    data.join(FOLDER).join(name + ".json")
}

/// One file read back, held to what it was written as.
fn read_item(data: &Path, path: &Path) -> Option<Kept> {
    let value = prefs::read_json(path).ok()??;
    if value["version"].as_u64() != Some(FORMAT) {
        return None;
    }
    let kept: Kept = serde_json::from_value(value["kept"].clone()).ok()?;
    (file_of(data, &kept.key) == path && checked(&kept.key, &kept.item).is_ok()).then_some(kept)
}

/// Nothing at all, or only zero bytes: what a power cut leaves of a file on a disk that lost it. There is nothing in it to keep.
fn is_blank(path: &Path) -> bool {
    fs::read(path).is_ok_and(|bytes| bytes.iter().all(|&byte| byte == 0))
}

/// Everything kept, the newest first, and how many files could not be read. A writing the power cut off just before its last step is
/// finished here.
fn read_items(data: &Path) -> (Vec<Kept>, usize) {
    let Ok(files) = fs::read_dir(data.join(FOLDER)) else { return (Vec::new(), 0) };
    let paths: Vec<PathBuf> = files.flatten().map(|file| file.path()).collect();
    let ends = |path: &Path, end: &str| path.file_name().is_some_and(|name| name.to_string_lossy().ends_with(end));
    for beside in paths.iter().filter(|path| ends(path, ".json.tmp")) {
        let own = beside.with_extension("");
        if read_item(data, &own).is_some() || !finish(data, beside, &own) {
            let _ = fs::remove_file(beside);
        }
    }
    let (mut kept, mut unread) = (Vec::new(), 0);
    for path in fs::read_dir(data.join(FOLDER)).into_iter().flatten().flatten().map(|file| file.path()) {
        if !ends(&path, ".json") {
            continue;
        }
        match read_item(data, &path) {
            Some(one) => kept.push(one),
            None => {
                unread += 1;
                if is_blank(&path) {
                    let _ = fs::remove_file(&path);
                }
            }
        }
    }
    kept.sort_by(|a, b| b.at.cmp(&a.at).then_with(|| a.key.cmp(&b.key)));
    (kept, unread)
}

/// Takes the file beside as its own, where it is whole.
fn finish(data: &Path, beside: &Path, own: &Path) -> bool {
    let whole = prefs::read_json(beside).ok().flatten().is_some_and(|value| {
        value["version"].as_u64() == Some(FORMAT)
            && value["kept"]["key"].as_str().is_some_and(|key| file_of(data, key) == own)
    });
    whole && fs::rename(beside, own).is_ok()
}

fn read_place(data: &Path) -> Option<Place> {
    let value = prefs::read_json(&data.join(PLACE_FILE)).ok()??;
    let place: Place = serde_json::from_value(value).ok()?;
    (place.version == FORMAT && checked_address(&place.address).is_ok()).then_some(place)
}

fn gone(path: &Path) -> Result<(), Failure> {
    match fs::remove_file(path) {
        Err(problem) if problem.kind() != std::io::ErrorKind::NotFound => {
            Err(Failure::new(FailureCode::WriteFailed, format!("{}: {problem}", path.display())))
        }
        _ => Ok(()),
    }
}

impl Default for Keeper {
    fn default() -> Self {
        Self::new()
    }
}

impl Keeper {
    pub const fn new() -> Self {
        Self {
            held: Mutex::new(Held {
                data: None,
                choice: BOTH,
                place: None,
                opening: None,
                place_changed: false,
                items: BTreeMap::new(),
                problem: None,
                writes: false,
            }),
            changed: Condvar::new(),
            writing: Mutex::new(()),
        }
    }

    /// A window opens: what the last one left. From here on this one's place is kept as still opening, until it says it is there.
    pub fn open(&self, data: &Path) -> Opened {
        self.write();
        let writing = lock(&self.writing);
        let choice = choice(data);
        let (items, unread) = read_items(data);
        let before = if choice.place { read_place(data) } else { None };
        let mut held = lock(&self.held);
        held.data = Some(data.to_owned());
        held.choice = choice;
        // The same window loaded again (a development build does): it never closed, and nothing went wrong.
        let again = held.opening.is_some() || held.place.as_ref().is_some_and(|place| place.window != Stands::Closed);
        let stood = before.as_ref().map(|place| place.window);
        let stuck = !again && stood == Some(Stands::Opening);
        let address = before.map(|place| place.address);
        held.opening = Some(Instant::now());
        // One held back is named again only once somebody goes there.
        held.place = address.clone().filter(|_| !stuck).map(|address| Place {
            version: FORMAT,
            address,
            window: Stands::Opening,
        });
        held.place_changed = held.place.is_some();
        drop(held);
        if choice.place && stuck {
            let _ = gone(&data.join(PLACE_FILE));
        }
        drop(writing);
        self.write();
        let (place, held) = if stuck { (None, address) } else { (address, None) };
        Opened {
            choice,
            place,
            held,
            suddenly: !again && stood.is_some_and(|stands| stands != Stands::Closed),
            items,
            unread,
        }
    }

    /// The window has drawn its first page and answers: opening there again is safe.
    pub fn settled(&self) {
        let mut held = lock(&self.held);
        held.opening = None;
        if let Some(place) = held.place.as_mut().filter(|place| place.window == Stands::Opening) {
            place.window = Stands::Open;
            held.place_changed = true;
        }
        self.later(held);
    }

    /// The person is on this page now. What could not be written last is given back, to be said.
    pub fn at(&self, address: &str) -> Result<Option<String>, Failure> {
        checked_address(address)?;
        let mut held = lock(&self.held);
        if held.data.is_some() && held.choice.place && held.place.as_ref().is_none_or(|place| place.address != address)
        {
            let window = if held.opening.is_some() { Stands::Opening } else { Stands::Open };
            held.place = Some(Place { version: FORMAT, address: address.to_owned(), window });
            held.place_changed = true;
        }
        let problem = held.problem.clone();
        self.later(held);
        Ok(problem)
    }

    /// One thing half written, as it stands now, or None once it is finished or let go. A thing that goes does so whatever was chosen.
    pub fn item(&self, key: &str, item: Option<Item>) -> Result<Option<String>, Failure> {
        if let Some(item) = &item {
            checked(key, item)?;
        }
        let mut held = lock(&self.held);
        let Some(data) = held.data.clone() else { return Ok(None) };
        if item.is_some() && !held.choice.words {
            return Ok(None);
        }
        if item.is_some() && !held.items.contains_key(key) && !file_of(&data, key).exists() {
            let there = fs::read_dir(data.join(FOLDER)).map_or(0, Iterator::count);
            if there + held.items.len() >= MAX_ITEMS {
                return Err(Failure::refused("too many half-written things are kept already"));
            }
        }
        let kept = item.map(|item| Kept { key: key.to_owned(), at: crate::time::now_unix(), item });
        held.items.insert(key.to_owned(), kept);
        let problem = held.problem.clone();
        self.later(held);
        Ok(problem)
    }

    /// Keeps the person's choice. With the page off, the page kept goes; what is half written stays until it is finished or let go.
    pub fn choose(&self, data: &Path, next: Choice) -> Result<Choice, Failure> {
        self.write();
        prefs::write_json(
            &data.join(CHOICE_FILE),
            &json!({"version": FORMAT, "place": next.place, "words": next.words}),
        )?;
        let _writing = lock(&self.writing);
        let mut held = lock(&self.held);
        held.choice = next;
        if !next.place {
            held.place = None;
            held.place_changed = false;
            gone(&data.join(PLACE_FILE))?;
        }
        if !next.words {
            held.items.retain(|_, kept| kept.is_none());
        }
        Ok(next)
    }

    /// The window has closed, or the program ends: everything told is written now.
    pub fn closed(&self) {
        let mut held = lock(&self.held);
        let stuck = held.opening.is_some_and(|since| since.elapsed() > STUCK);
        held.opening = None;
        if !stuck && let Some(place) = held.place.as_mut().filter(|place| place.window != Stands::Closed) {
            place.window = Stands::Closed;
            held.place_changed = true;
        }
        drop(held);
        self.write();
        // The next window is told what the disk holds.
        lock(&self.held).place = None;
    }

    /// Has the thread write what changed, beginning it the first time. Only the program's own has one: a test writes by itself.
    fn later(&self, mut held: MutexGuard<'_, Held>) {
        let begins = !held.writes && std::ptr::eq(self, &raw const HERE);
        if begins {
            held.writes = true;
        }
        drop(held);
        self.changed.notify_one();
        if begins {
            thread::spawn(|| HERE.keep_writing());
        }
    }

    fn keep_writing(&self) -> ! {
        loop {
            let mut held = lock(&self.held);
            while !held.place_changed && held.items.is_empty() {
                held = self.changed.wait(held).unwrap_or_else(PoisonError::into_inner);
            }
            drop(held);
            thread::sleep(GATHER);
            if !self.write() {
                thread::sleep(AGAIN);
            }
        }
    }

    /// Writes all that changed; false when some of it could not be, which is then tried again.
    pub fn write(&self) -> bool {
        let _writing = lock(&self.writing);
        let mut held = lock(&self.held);
        let Some(data) = held.data.clone() else { return true };
        let place = held.place.clone().filter(|_| held.place_changed);
        held.place_changed = false;
        let items = std::mem::take(&mut held.items);
        drop(held);
        let mut problem = None;
        let mut place_failed = false;
        if let Some(place) = place
            && let Err(failure) = prefs::write_json(&data.join(PLACE_FILE), &json!(place))
        {
            place_failed = true;
            problem = Some(failure.detail);
        }
        let mut failed = Vec::new();
        for (key, kept) in items {
            let path = file_of(&data, &key);
            let done = match &kept {
                Some(kept) => prefs::write_json(&path, &json!({"version": FORMAT, "kept": kept})),
                None => gone(&path),
            };
            if let Err(failure) = done {
                problem = Some(failure.detail);
                failed.push((key, kept));
            }
        }
        let mut held = lock(&self.held);
        held.place_changed |= place_failed && held.place.is_some();
        for (key, kept) in failed {
            // Unless a newer one was told meanwhile.
            held.items.entry(key).or_insert(kept);
        }
        let well = problem.is_none();
        held.problem = problem;
        well
    }
}

#[cfg(test)]
#[path = "tests/unfinished.rs"]
mod tests;
