//! Quiet while a game runs (0.253.0; phobos-rimworld's slice sp-s10, SP12; the owner's choice of 22 Dec 2026: "one reading at a time and
//! longer pauses, as a setting that starts on"): whether a game on the person's list runs now, and what the program then asks more
//! slowly. Game-free.
//!
//! - **What slows is only what the program asks by itself**: readings ahead go one at a time with a rest between them (`lanes::set_quiet`),
//!   and the window's own looks by the clock come less often (`src/lib/shell/quiet.svelte.ts`). A page the person opens, and anything
//!   they press, goes as before.
//! - **Two signs say that a game runs**, and either is enough, so any game on the list is told without a table of programs:
//!   1. a program named for the game: its name, then only what makers add to it (`RimWorldWin64.exe`, `kenshi_x64.exe`);
//!   2. Steam's own note of what it started, when that is a game on the list. It tells a game whose program has another name. A game
//!      Steam did not start, whose program has another name, is not told, and the program goes on at its usual pace.
//! - **What it costs**: the names come from the list of processes the status bar reads every fifth second anyway (`activity`). With no
//!   window, and so no status bar, one look a minute of about 30 ms. Switched off, nothing is looked at.

use crate::failure::Failure;
use crate::games::{self, GameKind};
use crate::{activity, lanes, prefs};
use serde::Serialize;
use serde_json::json;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, PoisonError};
use std::time::{Duration, Instant};

const FILE: &str = "quiet-while-playing.json";
const KEY: &str = "quiet";
/// How long the games list stands before it is read again.
const LIST_FOR: Duration = Duration::from_secs(60);
/// The shortest name a program is told by: a shorter one begins too many others.
const SHORTEST: usize = 3;
/// The shortest name that may be numbered another way (`FarmingSimulator2025Game.exe` for Farming Simulator 25).
const SHORTEST_UNNUMBERED: usize = 6;
/// What makers add to a game's name for its program, beside numbers.
const ADDED: [&str; 8] = ["windows", "win", "linux", "macos", "mac", "game", "client", "x"];
/// Steam's own program: its note of what it started outlives a crash, so it counts only while Steam runs.
const STEAM: [&str; 3] = ["steam.exe", "steam", "steam_osx"];

/// How the setting stands, and the game that runs now as the person's list names it: none while it is switched off.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Quiet {
    pub on: bool,
    pub game: Option<String>,
}

/// A game on the person's list, as its program and Steam may name it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Listed {
    name: String,
    keys: Vec<String>,
    app: Option<u32>,
}

impl Listed {
    pub fn new(id: &str, name: &str, app: Option<u32>) -> Self {
        let mut keys: Vec<String> = [plain(name), plain(id)].into_iter().filter(|key| long(key, SHORTEST)).collect();
        keys.dedup();
        Self { name: name.to_owned(), keys, app }
    }

    /// Whether a program is this game's own, by its file name.
    pub fn runs_as(&self, program: &str) -> bool {
        let program = program.to_lowercase();
        let stem = plain(program.strip_suffix(".exe").unwrap_or(&program));
        self.keys.iter().any(|key| {
            let unnumbered = key.trim_end_matches(|c: char| c.is_ascii_digit());
            only_added(&stem, key) || (long(unnumbered, SHORTEST_UNNUMBERED) && only_added(&stem, unnumbered))
        })
    }

    /// Whether Steam means this game: by its number where the list gives one, else by its name there, or the beginning of it.
    pub fn is_steams(&self, app: u32, name: Option<&str>) -> bool {
        match self.app {
            Some(mine) => mine == app,
            None => name.map(plain).is_some_and(|theirs| self.keys.iter().any(|key| theirs.starts_with(key.as_str()))),
        }
    }
}

fn long(text: &str, least: usize) -> bool {
    text.chars().count() >= least
}

/// A name's letters and numbers alone, in small letters.
fn plain(text: &str) -> String {
    text.chars().filter(|c| c.is_alphanumeric()).flat_map(char::to_lowercase).collect()
}

/// Whether `program` is `name` and nothing more than makers add.
fn only_added(program: &str, name: &str) -> bool {
    let Some(mut rest) = program.strip_prefix(name) else { return false };
    loop {
        rest = rest.trim_start_matches(|c: char| c.is_ascii_digit());
        if rest.is_empty() {
            return true;
        }
        let Some(less) = ADDED.iter().find_map(|added| rest.strip_prefix(added)) else { return false };
        rest = less;
    }
}

/// The game that runs, by the programs that do; `steams` says what Steam started, asked only when no name tells.
pub fn running(
    games: &[Listed],
    programs: &[String],
    steams: impl FnOnce() -> Option<(u32, Option<String>)>,
) -> Option<String> {
    let named = games.iter().find(|game| programs.iter().any(|program| game.runs_as(program)));
    let found = named.or_else(|| {
        programs.iter().find(|program| STEAM.contains(&program.to_lowercase().as_str()))?;
        let (app, name) = steams()?;
        games.iter().find(|game| game.is_steams(app, name.as_deref()))
    });
    found.map(|game| game.name.clone())
}

struct Watch {
    games: Vec<Listed>,
    /// When the list was last read.
    listed: Option<Instant>,
    /// The last game Steam started and its name there, so Steam's files are read once for each.
    steam: Option<(u32, Option<String>)>,
    game: Option<String>,
}

static WATCH: Mutex<Watch> = Mutex::new(Watch { games: Vec::new(), listed: None, steam: None, game: None });
static ON: AtomicBool = AtomicBool::new(true);

fn watch() -> std::sync::MutexGuard<'static, Watch> {
    WATCH.lock().unwrap_or_else(PoisonError::into_inner)
}

/// The programs that run now, by their names: from the status bar's own list as it is read, or from `look`.
pub fn hear(programs: &[String]) {
    if !ON.load(Ordering::SeqCst) {
        return;
    }
    let mut watch = watch();
    if watch.listed.is_none_or(|at| at.elapsed() >= LIST_FOR) {
        watch.games = listed();
        watch.listed = Some(Instant::now());
    }
    let Watch { games, steam, .. } = &mut *watch;
    let game = running(games, programs, || {
        let app = steams::running_app()?;
        if steam.as_ref().is_none_or(|(before, _)| *before != app) {
            *steam = Some((app, steams::name_of(app)));
        }
        steam.clone()
    });
    lanes::QUEUE.set_quiet(game.is_some());
    watch.game = game;
}

/// A look of its own, where the status bar reads nothing.
pub fn look() {
    if ON.load(Ordering::SeqCst)
        && let Ok(programs) = activity::programs()
    {
        hear(&programs);
    }
}

/// The games on the person's list; what is no game, and a list that can't be read, say nothing.
fn listed() -> Vec<Listed> {
    let games = games::load().ok().flatten().unwrap_or_default();
    let apps = |id: &str| games::places_of(id).ok().flatten().and_then(|places| places.steam_app_id);
    games
        .iter()
        .filter(|game| game.kind == GameKind::Game)
        .map(|game| Listed::new(&game.id, &game.name, apps(&game.id)))
        .collect()
}

fn file(data: &Path) -> PathBuf {
    data.join(FILE)
}

/// The person's choice; on until they choose, as it only ever asks for less.
pub fn chosen(data: &Path) -> bool {
    prefs::read_json(&file(data)).ok().flatten().and_then(|kept| kept[KEY].as_bool()).unwrap_or(true)
}

/// Takes the kept choice as the program starts.
pub fn begin(data: &Path) {
    ON.store(chosen(data), Ordering::SeqCst);
}

/// Keeps the choice, and goes by it at once.
pub fn choose(data: &Path, on: bool) -> Result<Quiet, Failure> {
    prefs::write_json(&file(data), &json!({"version": 1, KEY: on}))?;
    ON.store(on, Ordering::SeqCst);
    if on {
        look();
    } else {
        watch().game = None;
        lanes::QUEUE.set_quiet(false);
    }
    Ok(now())
}

/// How it stands now.
pub fn now() -> Quiet {
    Quiet { on: ON.load(Ordering::SeqCst), game: watch().game.clone() }
}

/// What a line of Steam's files says under this name: `"name"  "value"`.
fn said<'a>(text: &'a str, name: &'a str) -> impl Iterator<Item = String> + 'a {
    text.lines().filter_map(move |line| {
        let mut parts = line.trim().split('"');
        let (_, key, _, value) = (parts.next()?, parts.next()?, parts.next()?, parts.next()?);
        key.eq_ignore_ascii_case(name).then(|| value.replace(r"\\", r"\"))
    })
}

/// A game's name in Steam's own record of it, in whichever of its folders on this PC has one.
fn name_under(steam: &Path, app: u32) -> Option<String> {
    let folders = fs::read_to_string(steam.join("steamapps").join("libraryfolders.vdf")).unwrap_or_default();
    let others = said(&folders, "path").map(PathBuf::from);
    std::iter::once(steam.to_path_buf()).chain(others).find_map(|folder| {
        let record = fs::read(folder.join("steamapps").join(format!("appmanifest_{app}.acf"))).ok()?;
        said(&String::from_utf8_lossy(&record), "name").next()
    })
}

/// Steam keeps these two in Windows' registry, for this person.
#[cfg(windows)]
mod steams {
    use std::path::PathBuf;
    use windows::Win32::System::Registry::{HKEY_CURRENT_USER, RRF_RT_REG_DWORD, RRF_RT_REG_SZ, RegGetValueW};
    use windows::core::{PCWSTR, w};

    const KEY: PCWSTR = w!("Software\\Valve\\Steam");
    /// Longer than any path Steam may be in.
    const LONGEST: usize = 1024;

    /// The game Steam started and that runs still, by its number.
    pub fn running_app() -> Option<u32> {
        let mut app = 0_u32;
        let mut size = u32::try_from(size_of::<u32>()).ok()?;
        // SAFETY: `app` takes the four bytes `size` says it has, only for a value of that kind, and both live through the call.
        let found = unsafe {
            RegGetValueW(
                HKEY_CURRENT_USER,
                KEY,
                w!("RunningAppID"),
                RRF_RT_REG_DWORD,
                None,
                Some((&raw mut app).cast()),
                Some(&raw mut size),
            )
        };
        (found.is_ok() && app != 0).then_some(app)
    }

    fn folder() -> Option<PathBuf> {
        let mut text = [0_u16; LONGEST];
        let mut size = u32::try_from(size_of_val(&text)).ok()?;
        // SAFETY: `text` has as many bytes as `size` says, and both live through the call, which writes no more than that.
        let found = unsafe {
            RegGetValueW(
                HKEY_CURRENT_USER,
                KEY,
                w!("SteamPath"),
                RRF_RT_REG_SZ,
                None,
                Some(text.as_mut_ptr().cast()),
                Some(&raw mut size),
            )
        };
        let end = text.iter().position(|&c| c == 0)?;
        (found.is_ok() && end > 0).then(|| PathBuf::from(String::from_utf16_lossy(&text[..end])))
    }

    pub fn name_of(app: u32) -> Option<String> {
        super::name_under(&folder()?, app)
    }
}

/// Elsewhere Steam keeps its own file in the registry's place.
#[cfg(not(windows))]
mod steams {
    use std::path::PathBuf;
    use std::{env, fs};

    fn home(inside: &str) -> Option<PathBuf> {
        Some(PathBuf::from(env::var_os("HOME")?).join(inside))
    }

    pub fn running_app() -> Option<u32> {
        let text = fs::read_to_string(home(".steam/registry.vdf")?).ok()?;
        super::said(&text, "RunningAppID").next()?.parse().ok().filter(|&app| app != 0)
    }

    pub fn name_of(app: u32) -> Option<String> {
        super::name_under(&home(".steam/steam")?, app)
    }
}

#[cfg(test)]
#[path = "tests/playing.rs"]
mod tests;
