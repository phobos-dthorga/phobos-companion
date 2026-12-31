//! Fetching a game's own tools (0.137.0, `docs/plugins.md`, slice 5; the owner's cards of 3 Dec 2026, "Fetched when wanted" and own
//! updates "Yes, on its own"). `companion_core::game_tools` decides what is wanted, what fits and what may go in; this module asks the
//! tool kit to fetch it from the Companion's own repository on GitHub, or opens the system's Open dialog for a file.
//!
//! By itself it fetches only while the plugin that uses a game's tools is on, and only under its own switch in Settings → Going online.
//! A file the person chooses goes through the same checks, so a computer that is never online can have them too.

use crate::pick::{self, Filter};
use crate::plugins_page::read_whole;
use companion_core::args::Args;
use companion_core::failure::{Failure, FailureCode};
use companion_core::game_tools::{self, Source, Standing, Store};
use companion_core::{kit, online};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

const TOOL: &str = "game-tools";
const RELEASE: &str = "release";
const FETCH: &str = "fetch";
const SOURCE: &str = "phobos-dthorga/phobos-companion";
pub const KIND: &str = "game-tools";
const FILTER: Filter = Filter { name: "A game's tools", extensions: &[game_tools::EXTENSION] };

/// What fetching came to since the program started. Held while any are fetched, so two askings never fetch the same one.
#[derive(Debug, Default)]
struct Tried {
    /// Newer versions that could not be had: the ones in use go on, and these are not fetched each hour.
    versions: BTreeSet<(String, String)>,
    /// Why a game is without its tools.
    failed: BTreeMap<String, String>,
}

static TRIED: Mutex<Tried> = Mutex::new(Tried { versions: BTreeSet::new(), failed: BTreeMap::new() });

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Game {
    #[serde(flatten)]
    pub standing: Standing,
    /// Why fetching them last failed, while there are none to use.
    pub failed: Option<String>,
}

/// Every game whose tools came apart from this program; none where the kit is whole.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Shown {
    /// Its switch in Settings, Going online.
    pub switched_on: bool,
    pub games: Vec<Game>,
}

/// What the kit is asked for one source: the file this version's own release holds, or one the public list names.
pub fn arguments(source: &Source, companion: &str) -> Vec<String> {
    let args = match source {
        Source::Release(made) => Args::new(TOOL, RELEASE)
            .flag(&made.file)
            .pair("--tag", &format!("v{companion}"))
            .pair("--sha256", &made.sha256)
            .pair("--bytes", &made.bytes.to_string()),
        Source::Listed(listed) => Args::new(TOOL, FETCH).flag(&listed.game).flag(&listed.version),
    };
    args.pair("--source", SOURCE).flag("--no-redact").json()
}

fn fetched(source: &Source) -> Result<PathBuf, Failure> {
    let companion =
        &companion_core::installed().ok_or_else(|| Failure::refused("the program is not ready yet"))?.version;
    let report = if matches!(source, Source::Release(_)) { RELEASE } else { FETCH };
    kit::reads_online(&*kit::read_manifest()?, TOOL, report).map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &arguments(source, companion))?;
    kit::Outcome::required(&answer)?;
    let file = answer["data"]["file"].as_str();
    file.map(PathBuf::from).ok_or_else(|| Failure::new(FailureCode::ToolFailed, "nothing was fetched"))
}

fn shown(data: &Path, store: Option<&Store>) -> Shown {
    let tried = TRIED.lock().unwrap_or_else(PoisonError::into_inner);
    let game = |standing: Standing| {
        let failed = tried.failed.get(&standing.game).filter(|_| standing.version.is_none()).cloned();
        Game { standing, failed }
    };
    let standing = store.map(Store::standing).unwrap_or_default();
    Shown { switched_on: online::is_on(data, KIND), games: standing.into_iter().map(game).collect() }
}

pub fn status(data: &Path) -> Shown {
    shown(data, Store::here().as_ref())
}

/// Takes away what is no longer used and says which folders are, once, as the program starts and before anything reads them.
pub fn start() {
    if let Some(store) = Store::here() {
        store.tidy();
        // A file that can't be written leaves an AI program's own server without the game's commands, and says so in its list.
        let _ = store.tell();
    }
}

/// Fetches what is missing, and newer ones from the public list, for each game whose plugin is on. `again` is the person's press, or a
/// plugin just switched on: what failed before is tried once more.
pub fn keep(data: &Path, again: bool) -> Shown {
    let Some(store) = Store::here() else { return shown(data, None) };
    if online::is_on(data, KIND) {
        bring(&store, again, |source| fetched(source).and_then(|file| read_whole(&file)));
    }
    let _ = store.tell();
    shown(data, Some(&store))
}

fn bring(store: &Store, again: bool, fetch: impl Fn(&Source) -> Result<Vec<u8>, Failure>) {
    let mut tried = TRIED.lock().unwrap_or_else(PoisonError::into_inner);
    if again {
        tried.versions.clear();
    }
    for game in store.standing().into_iter().filter(|game| game.wanted) {
        let missing = game.version.is_none();
        let mut problem = None;
        for source in store.sources(&game.game) {
            let named = (game.game.clone(), source.version().to_owned());
            if !missing && tried.versions.contains(&named) {
                continue;
            }
            match fetch(&source).and_then(|bytes| store.put(&bytes)) {
                Ok(_) => {
                    problem = None;
                    break;
                }
                Err(failure) => {
                    tried.versions.insert(named);
                    problem = Some(failure.detail);
                }
            }
        }
        match problem {
            Some(why) if missing => tried.failed.insert(game.game, why),
            _ => tried.failed.remove(&game.game),
        };
    }
}

/// Puts in a file the person chooses, held to the same checks. Nothing changes when the dialog was closed.
pub fn from_file(app: &tauri::AppHandle, data: &Path, title: &str) -> Result<Shown, Failure> {
    let store = Store::here().ok_or_else(|| Failure::refused("this Companion has every game's tools already"))?;
    if let Some(path) = pick::open_file(app, title, &FILTER)? {
        store.put(&read_whole(&path)?)?;
    }
    Ok(shown(data, Some(&store)))
}

#[cfg(test)]
#[path = "tests/game_tools_page.rs"]
mod tests;
