//! The Search page (0.160.0; the owner's request of 21 Nov 2026 for "some sort of global, search functionality", their cards of
//! the same day, and their go-ahead of 6 Dec 2026; `docs/search.md`): everything the program can read for a game, overview first.
//! The tool kit's game-free `search` (phobos-modkit 1.214.0) answers from indexes it builds ahead: the game's data as mods change
//! it, a save, the log, the mods' settings. The Explorer's held snapshot is searched through its own session
//! (`explorer_page::search_held`), and Go to anything's own things are counted in the window.
//!
//! It only reads. Building the indexes writes only into the kit's own cache. What may run, checked again at every request: the
//! kit's `search` only while the manifest calls each report `reads` and gives it the `search` surface. The words are one line of a
//! sane length with no control characters, the mode and the context come from fixed lists, a source from the kit's fixed list, a
//! group one line, a page a whole number in range, and a save a save's name (never a path), which the kit then finds only among the
//! game's saves. Text from the window reaches the kit as `--option=value`, one argument each.

use crate::save_explorer;
use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit::{self, Outcome};
use serde::Serialize;
use serde_json::Value;

const COMMAND: &str = "search";
const SURFACE: &str = "search";
const READS: &str = "reads";
pub const SOURCES: &str = "sources";
pub const BUILD: &str = "build";
pub const OVERVIEW: &str = "overview";
pub const GROUP: &str = "group";
pub const ALL: &str = "all";
/// The longest words taken, as the kit's own limit.
pub const MAX_WORDS: usize = 300;
pub const MAX_GROUP: usize = 200;
pub const MAX_PAGE: u32 = 10_000;
/// Matches a page holds (the kit offers 25, 50 and 100; the page shows the first).
pub const PER_PAGE: &str = "25";
pub const MODES: [&str; 2] = ["words", "letters"];
pub const CONTEXTS: [&str; 5] = ["page", "play", "code", "help", "everywhere"];
/// The kit's sources, its fixed list (0.182.0: the methods in kept performance recordings, kit 1.255.0).
pub const KIT_SOURCES: [&str; 5] = ["data", "save", "log", "settings", "recordings"];

/// What the kit answered, or word that its Search is not there.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct SearchReading {
    pub available: bool,
    pub data: Value,
    pub command_line: String,
}

/// What a search asks, after its checks.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Words {
    pub words: String,
    pub mode: &'static str,
}

/// The words: one line, at most MAX_WORDS characters, no control characters, never empty once trimmed.
pub fn checked_words(words: &str, mode: &str) -> Result<Words, String> {
    let trimmed = words.trim();
    if trimmed.is_empty() {
        return Err("type something to look for".to_owned());
    }
    if trimmed.chars().count() > MAX_WORDS || trimmed.chars().any(char::is_control) {
        return Err(format!("keep the words to one line under {MAX_WORDS} characters"));
    }
    let mode = MODES.iter().find(|m| **m == mode).ok_or("the words match whole, or by any letters")?;
    Ok(Words { words: trimmed.to_owned(), mode })
}

/// A context the page offers; the tool kit's sources are all of Play, so Code and Help ask the kit nothing.
pub fn asks_kit(context: &str) -> Result<bool, String> {
    if !CONTEXTS.contains(&context) {
        return Err("that is not a context the page offers".to_owned());
    }
    Ok(!matches!(context, "code" | "help"))
}

fn checked_group(group: &str) -> Result<&str, String> {
    if group.chars().count() > MAX_GROUP || group.chars().any(char::is_control) {
        return Err("that is not a group the overview named".to_owned());
    }
    Ok(group)
}

fn checked_source(source: &str) -> Result<&str, String> {
    KIT_SOURCES.iter().find(|s| **s == source).copied().ok_or_else(|| "that is not one of the sources".to_owned())
}

fn checked_page(page: u32) -> Result<u32, String> {
    if (1..=MAX_PAGE).contains(&page) { Ok(page) } else { Err("that is not a page of matches".to_owned()) }
}

fn checked_save(save: Option<&str>) -> Result<Option<&str>, String> {
    match save.filter(|s| !s.is_empty()) {
        Some(name) if save_explorer::save_name(name) => Ok(Some(name)),
        Some(_) => Err("that is not a save's name".to_owned()),
        None => Ok(None),
    }
}

/// Whether the kit has its Search, and every report this page runs only reads and carries the surface.
pub fn offered(manifest: &Value, report: &str) -> Result<bool, Failure> {
    let commands = manifest["data"]["commands"].as_array().map_or(&[][..], Vec::as_slice);
    let Some(command) = commands.iter().find(|c| c["name"].as_str() == Some(COMMAND)) else { return Ok(false) };
    let reports = command["reports"].as_array().map_or(&[][..], Vec::as_slice);
    let found = reports.iter().find(|r| r["name"].as_str() == Some(report));
    match found {
        Some(r) if r["effect"].as_str() == Some(READS) && r["surface"].as_str() == Some(SURFACE) => Ok(true),
        Some(r) => Err(Failure::refused(format!(
            "the tool kit now says search {report} is {:?}, not a report that only reads",
            r["effect"].as_str().unwrap_or_default()
        ))),
        None => Ok(false),
    }
}

/// Where the game's things are, for the kit: its name and Steam number, its data folder where the list gives one, and its
/// repositories.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct GameWhere {
    pub id: String,
    pub name: String,
    pub app_id: Option<u32>,
    pub data: Option<std::path::PathBuf>,
    pub roots: Vec<std::path::PathBuf>,
}

fn game_where(id: &str) -> Result<GameWhere, Failure> {
    if !games::valid_id(id) {
        return Err(Failure::refused("that is not a game on the list"));
    }
    let places = games::places_of(id)?;
    let roots = games::repositories_of(id)?.into_iter().map(|r| r.path).collect();
    Ok(GameWhere {
        id: id.to_owned(),
        name: places.as_ref().map(|p| p.name.clone()).unwrap_or_default(),
        app_id: places.as_ref().and_then(|p| p.steam_app_id),
        data: places.and_then(|p| p.places.get("data").cloned()),
        roots,
    })
}

/// The arguments every report takes: the game and where its things are, then the save when one was chosen.
pub fn base(report: &str, game: &GameWhere, save: Option<&str>) -> Args {
    let mut args = Args::new(COMMAND, report).given("--game", &game.id);
    if !game.name.is_empty() {
        args = args.given("--name", &game.name);
    }
    if let Some(app_id) = game.app_id {
        args = args.pair("--app-id", &app_id.to_string());
    }
    if let Some(data) = &game.data {
        args = args.path("--data", data);
    }
    args = args.roots(game.roots.iter().map(std::path::PathBuf::as_path));
    if let Some(save) = save {
        args = args.given("--save", save);
    }
    args
}

/// The arguments of a question: base, then the words as one argument each.
pub fn question(report: &str, game: &GameWhere, save: Option<&str>, words: &Words) -> Args {
    base(report, game, save).given("--words", &words.words).pair("--mode", words.mode)
}

fn command_line(arguments: &[String]) -> String {
    let shown: Vec<&str> = arguments.iter().map(String::as_str).filter(|a| *a != "--json").collect();
    format!("python -m phobos_modkit {}", shown.join(" "))
}

fn unavailable() -> SearchReading {
    SearchReading { available: false, data: Value::Null, command_line: String::new() }
}

fn run(report: &str, arguments: Vec<String>, listener: Option<kit::Listener>) -> Result<SearchReading, Failure> {
    let manifest = kit::read_manifest()?;
    if !offered(&manifest, report)? {
        return Ok(unavailable());
    }
    let answer = kit::run_hearing(COMMAND, &arguments, listener)?;
    Outcome::required(&answer)?;
    Ok(SearchReading { available: true, data: answer["data"].clone(), command_line: command_line(&arguments) })
}

/// Each source: whether it can be read for this game, and its index's age.
pub fn sources(game: &str, save: Option<&str>) -> Result<SearchReading, Failure> {
    let save = checked_save(save).map_err(Failure::refused)?;
    let game = game_where(game)?;
    run(SOURCES, base(SOURCES, &game, save).json(), None)
}

/// Brings the indexes up to date, ahead of the typing: asked when the page opens, and on Build again.
pub fn build(
    game: &str,
    save: Option<&str>,
    rebuild: bool,
    listener: Option<kit::Listener>,
) -> Result<SearchReading, Failure> {
    let save = checked_save(save).map_err(Failure::refused)?;
    let game = game_where(game)?;
    let mut arguments = base(BUILD, &game, save);
    if rebuild {
        arguments = arguments.flag("--rebuild");
    }
    run(BUILD, arguments.json(), listener)
}

/// Counts by source and by mod. In Code and Help, the kit is not asked: none of its sources are there.
pub fn overview(
    game: &str,
    words: &str,
    mode: &str,
    context: &str,
    save: Option<&str>,
) -> Result<SearchReading, Failure> {
    let words = checked_words(words, mode).map_err(Failure::refused)?;
    if !asks_kit(context).map_err(Failure::refused)? {
        return Ok(SearchReading { available: true, data: Value::Null, command_line: String::new() });
    }
    let save = checked_save(save).map_err(Failure::refused)?;
    let game = game_where(game)?;
    run(OVERVIEW, question(OVERVIEW, &game, save, &words).json(), None)
}

/// One group's matches, a page at a time.
pub fn group(
    game: &str,
    words: &str,
    mode: &str,
    source: &str,
    group: &str,
    page: u32,
    save: Option<&str>,
) -> Result<SearchReading, Failure> {
    let words = checked_words(words, mode).map_err(Failure::refused)?;
    let source = checked_source(source).map_err(Failure::refused)?;
    let group = checked_group(group).map_err(Failure::refused)?;
    let page = checked_page(page).map_err(Failure::refused)?;
    let save = checked_save(save).map_err(Failure::refused)?;
    let game = game_where(game)?;
    let arguments = question(GROUP, &game, save, &words)
        .pair("--source", source)
        .given("--group", group)
        .pair("--page", &page.to_string())
        .pair("--per", PER_PAGE)
        .json();
    run(GROUP, arguments, None)
}

/// Every match in the kit's sources, one ranked list, a page at a time.
pub fn all(game: &str, words: &str, mode: &str, page: u32, save: Option<&str>) -> Result<SearchReading, Failure> {
    let words = checked_words(words, mode).map_err(Failure::refused)?;
    let page = checked_page(page).map_err(Failure::refused)?;
    let save = checked_save(save).map_err(Failure::refused)?;
    let game = game_where(game)?;
    let arguments = question(ALL, &game, save, &words).pair("--page", &page.to_string()).pair("--per", PER_PAGE).json();
    run(ALL, arguments, None)
}

#[cfg(test)]
#[path = "tests/search_page.rs"]
mod tests;
