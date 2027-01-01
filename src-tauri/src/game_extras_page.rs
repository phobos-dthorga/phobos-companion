//! What only some games have, for Game files and the Timeline (0.253.0): how long a game takes to start, what the person made in it,
//! and its crashes, each in a sentence (the kit's `game-files extras` and `crashes`, phobos-modkit 1.394.0). Which game has which is
//! the kit's data, never a name here: with another game chosen the answer simply lacks it, and so does the page.
//!
//! **A game whose plugin is switched off has none of its own rows read**, as its commands are refused then: the kit is told to pass
//! over it (`--without`). All of this only reads. The page can show a made thing in the file manager, draw a picture the game saved
//! beside one, and read one crash in full, and each only for a file an answer of this run named.

use crate::game_files_page::{known, named, remember_shots};
use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::Failure;
use companion_core::games::{self, GamePlaces};
use companion_core::kit;
use companion_core::plugin_data::PlaceKind;
use companion_core::plugins;
use serde_json::{Value, json};
use std::collections::BTreeSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

const TOOL: &str = "game-files";
const EXTRAS: &str = "extras";
const CRASHES: &str = "crashes";
const CRASH_DUMP: &str = "crash-dump";
const DATA: &str = "data";

/// Everything a person made that an answer named in this run: the only files `show` opens the file manager on for this page's shelf.
static MADE: Mutex<BTreeSet<PathBuf>> = Mutex::new(BTreeSet::new());
/// Every crash file an answer named in this run: the only ones read in full.
static CRASH_FILES: Mutex<BTreeSet<PathBuf>> = Mutex::new(BTreeSet::new());

fn remember(listed: &Mutex<BTreeSet<PathBuf>>, paths: Vec<PathBuf>) {
    listed.lock().unwrap_or_else(std::sync::PoisonError::into_inner).extend(paths);
}

fn holds(listed: &Mutex<BTreeSet<PathBuf>>, path: &Path) -> bool {
    listed.lock().unwrap_or_else(std::sync::PoisonError::into_inner).contains(path)
}

/// Whether a path is something the person made that an answer of this run named.
pub(crate) fn made_here(path: &Path) -> bool {
    holds(&MADE, path)
}

/// The games, as the kit names them, whose plugin is switched off now.
fn switched_off() -> Vec<String> {
    plugins::off_now().iter().flat_map(|plugin| plugin.games.iter().cloned()).collect()
}

/// One of the two reports for a game, passing over the games whose tools are off.
pub(crate) fn arguments(report: &str, game: &GamePlaces, known: &[String], without: &[String]) -> Vec<String> {
    let mut arguments = named(report, game, &[DATA]);
    for place in known {
        arguments = arguments.given("--known", place);
    }
    for game in without {
        arguments = arguments.given("--without", game);
    }
    arguments.flag("--no-redact").json()
}

fn ask(report: &str, game: &str) -> Result<Value, Failure> {
    if !checks::plain_name(game) {
        return Err(Failure::refused("that is not a game's id"));
    }
    let places = games::places_of(game)?.ok_or_else(|| Failure::refused(format!("{game} is not on the list")))?;
    let known = known(game, &places, &[PlaceKind::Data]);
    kit::run(TOOL, &arguments(report, &places, &known, &switched_off()))
}

fn listed<'a>(list: &'a Value, key: &'a str) -> impl Iterator<Item = PathBuf> + 'a {
    list.as_array().map_or(&[][..], Vec::as_slice).iter().filter_map(move |one| one[key].as_str()).map(PathBuf::from)
}

/// The first chart of a report, as the kit drew it; null where it has none.
pub(crate) fn chart_of(report: &Value) -> Value {
    report["sections"]
        .as_array()
        .map_or(&[][..], Vec::as_slice)
        .iter()
        .filter_map(|section| section["blocks"].as_array())
        .flatten()
        .find(|block| block["type"] == "chart")
        .cloned()
        .unwrap_or(Value::Null)
}

/// How long the game takes to start and what the person made in it: `starts` and `made`, each null where it has none, and the chart.
pub fn extras(game: &str) -> Result<Value, Failure> {
    let answer = ask(EXTRAS, game)?;
    let data = &answer["data"];
    remember(&MADE, listed(&data["made"]["list"], "path").collect());
    remember_shots(listed(&data["made"]["list"], "picture").collect(), Vec::new());
    Ok(json!({"starts": data["starts"], "made": data["made"], "chart": chart_of(&answer["report"])}))
}

/// The game's crashes that left a file on this PC, newest first, for the Timeline.
pub fn crashes(game: &str) -> Result<Value, Failure> {
    let data = ask(CRASHES, game)?["data"].clone();
    remember(&CRASH_FILES, listed(&data["crashes"], "path").collect());
    Ok(data)
}

/// One crash read in full: the kit's own reading of that file, the one Reports gives for the newest.
pub fn crash(path: &str) -> Result<Value, Failure> {
    let path = PathBuf::from(path);
    if !holds(&CRASH_FILES, &path) {
        return Err(Failure::refused("only a crash the Timeline listed can be read"));
    }
    let arguments = Args::command(CRASH_DUMP).extend([path.display().to_string()]).json();
    Ok(kit::run(CRASH_DUMP, &arguments)?["report"].clone())
}

#[cfg(test)]
#[path = "tests/game_extras_page.rs"]
mod tests;
