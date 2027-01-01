//! The Search page (0.160.0; the owner's request of 21 Nov 2026 for "some sort of global, search functionality", their cards of
//! the same day, and their go-ahead of 6 Dec 2026; `docs/search.md`): everything the program can read for a game, overview first.
//! The tool kit's game-free `search` (phobos-modkit 1.214.0) answers from indexes it builds ahead: the game's data as mods change
//! it, a save, the log, the mods' settings. The Explorer's held snapshot is searched through its own session
//! (`explorer_page::search_held`), and Go to anything's own things are counted in the window.
//!
//! **The person's own records** (0.253.0, "Our own records") belong to no game: the kit's `private-search` answers from design records,
//! changelogs, handoffs and decision cards, and from agents' notes and past conversations where the person switched each on. Its
//! switches are kept by the kit, on the person's press alone (`own_switch`).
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
/// The person's own records; never offered to an AI program, and refused by the kit inside an agent's session.
const OWN: &str = "private-search";
const SURFACE: &str = "search";
const READS: &str = "reads";
pub const SOURCES: &str = "sources";
pub const BUILD: &str = "build";
pub const OVERVIEW: &str = "overview";
pub const GROUP: &str = "group";
pub const ALL: &str = "all";
const OPEN: &str = "open";
const SWITCH: &str = "switch";
/// The longest words taken, as the kit's own limit.
pub const MAX_WORDS: usize = 300;
pub const MAX_GROUP: usize = 200;
pub const MAX_PAGE: u32 = 10_000;
/// Matches a page holds (the kit offers 25, 50 and 100; the page shows the first).
pub const PER_PAGE: &str = "25";
pub const MODES: [&str; 2] = ["words", "letters"];
pub const CONTEXTS: [&str; 6] = ["page", "play", "code", "help", "records", "everywhere"];
/// The kit's sources, its fixed list (0.182.0: the methods in kept performance recordings, kit 1.255.0).
pub const KIT_SOURCES: [&str; 5] = ["data", "save", "log", "settings", "recordings"];

/// The person's own records, the kit's fixed list (0.253.0), and what may be switched: two of them, and whether agent sessions may
/// search those two.
pub const OWN_SOURCES: [&str; 4] = ["records", "answers", "notes", "chats"];
pub const SWITCHES: [&str; 3] = ["notes", "chats", "sessions"];
/// The most entries shown on each side of a match, as the kit's own limit, and the longest mark a match's place has.
const MAX_AROUND: u32 = 100;
const MAX_UNIT: usize = 64;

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

/// A context the page offers; the game's sources are all of Play, so Code, Help and Records ask them nothing.
pub fn asks_kit(context: &str) -> Result<bool, String> {
    if !CONTEXTS.contains(&context) {
        return Err("that is not a context the page offers".to_owned());
    }
    Ok(!matches!(context, "code" | "help" | "records"))
}

fn checked_group(group: &str) -> Result<&str, String> {
    if group.chars().count() > MAX_GROUP || group.chars().any(char::is_control) {
        return Err("that is not a group the overview named".to_owned());
    }
    Ok(group)
}

fn checked_source(source: &str) -> Result<&'static str, String> {
    one_of(&KIT_SOURCES, source)
}

fn one_of(offered: &[&'static str], asked: &str) -> Result<&'static str, String> {
    offered.iter().find(|s| **s == asked).copied().ok_or_else(|| "that is not one of the sources".to_owned())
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

/// Whether the kit has this command's report, and it only reads and carries the surface.
pub fn offered(manifest: &Value, command: &str, report: &str) -> Result<bool, Failure> {
    let commands = manifest["data"]["commands"].as_array().map_or(&[][..], Vec::as_slice);
    let Some(found) = commands.iter().find(|c| c["name"].as_str() == Some(command)) else { return Ok(false) };
    let reports = found["reports"].as_array().map_or(&[][..], Vec::as_slice);
    let found = reports.iter().find(|r| r["name"].as_str() == Some(report));
    match found {
        Some(r) if r["effect"].as_str() == Some(READS) && r["surface"].as_str() == Some(SURFACE) => Ok(true),
        Some(r) => Err(Failure::refused(format!(
            "the tool kit now says {command} {report} is {:?}, not a report that only reads",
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
    run_of(COMMAND, report, arguments, listener)
}

fn run_of(
    command: &str,
    report: &str,
    arguments: Vec<String>,
    listener: Option<kit::Listener>,
) -> Result<SearchReading, Failure> {
    let manifest = kit::read_manifest()?;
    if !offered(&manifest, command, report)? {
        return Ok(unavailable());
    }
    let answer = kit::run_hearing(command, &arguments, listener)?;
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

/// The arguments every report of the person's own records takes: the games list this program reads, and no game.
fn own_base(report: &str) -> Args {
    Args::new(OWN, report).path("--games", &games::list_file())
}

fn own_question(report: &str, words: &Words) -> Args {
    own_base(report).given("--words", &words.words).pair("--mode", words.mode)
}

/// Each of the person's own sources: whether it is on, and its index's age; with how the switches stand.
pub fn own_sources() -> Result<SearchReading, Failure> {
    run_of(OWN, SOURCES, own_base(SOURCES).json(), None)
}

/// Brings their indexes up to date, reading only what changed. One that is off is passed over, unread.
pub fn own_build(rebuild: bool, listener: Option<kit::Listener>) -> Result<SearchReading, Failure> {
    let arguments = own_base(BUILD);
    let arguments = if rebuild { arguments.flag("--rebuild") } else { arguments };
    run_of(OWN, BUILD, arguments.json(), listener)
}

/// Counts by source and by repository.
pub fn own_overview(words: &str, mode: &str) -> Result<SearchReading, Failure> {
    let words = checked_words(words, mode).map_err(Failure::refused)?;
    run_of(OWN, OVERVIEW, own_question(OVERVIEW, &words).json(), None)
}

/// One repository's matches, a page at a time.
pub fn own_group(words: &str, mode: &str, source: &str, group: &str, page: u32) -> Result<SearchReading, Failure> {
    let words = checked_words(words, mode).map_err(Failure::refused)?;
    let source = one_of(&OWN_SOURCES, source).map_err(Failure::refused)?;
    let group = checked_group(group).map_err(Failure::refused)?;
    let page = checked_page(page).map_err(Failure::refused)?;
    let arguments = own_question(GROUP, &words)
        .pair("--source", source)
        .given("--group", group)
        .pair("--page", &page.to_string())
        .pair("--per", PER_PAGE);
    run_of(OWN, GROUP, arguments.json(), None)
}

/// Every match in the person's own sources, one ranked list, a page at a time.
pub fn own_all(words: &str, mode: &str, page: u32) -> Result<SearchReading, Failure> {
    let words = checked_words(words, mode).map_err(Failure::refused)?;
    let page = checked_page(page).map_err(Failure::refused)?;
    run_of(OWN, ALL, own_question(ALL, &words).pair("--page", &page.to_string()).pair("--per", PER_PAGE).json(), None)
}

/// The arguments of one match with what stands around it, from the mark and the place a match gave.
fn own_opening(source: &str, unit: &str, spot: u64, before: u32, after: u32) -> Result<Args, String> {
    let source = one_of(&OWN_SOURCES, source)?;
    if unit.is_empty() || unit.len() > MAX_UNIT || !unit.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Err("that is not a place a match gave".to_owned());
    }
    if before > MAX_AROUND || after > MAX_AROUND {
        return Err(format!("at most {MAX_AROUND} are shown on each side"));
    }
    Ok(own_base(OPEN)
        .pair("--source", source)
        .pair("--unit", unit)
        .pair("--spot", &spot.to_string())
        .pair("--before", &before.to_string())
        .pair("--after", &after.to_string()))
}

pub fn own_open(source: &str, unit: &str, spot: u64, before: u32, after: u32) -> Result<SearchReading, Failure> {
    let arguments = own_opening(source, unit, spot, before, after).map_err(Failure::refused)?;
    run_of(OWN, OPEN, arguments.json(), None)
}

/// Lets one of the two private sources be read, or agent sessions search those that are on, on the person's press. Off deletes that
/// source's index at once.
pub fn own_switch(what: &str, on: bool) -> Result<SearchReading, Failure> {
    let what =
        SWITCHES.iter().find(|s| **s == what).ok_or_else(|| Failure::refused("that is not one of the switches"))?;
    let manifest = kit::read_manifest()?;
    if !offered(&manifest, OWN, SOURCES)? {
        return Ok(unavailable());
    }
    kit::allowed_on_press(&manifest, OWN, SWITCH).map_err(Failure::refused)?;
    let arguments = own_base(SWITCH).pair("--what", what).pair("--to", if on { "on" } else { "off" }).json();
    let answer = kit::run(OWN, &arguments)?;
    Outcome::required(&answer)?;
    Ok(SearchReading { available: true, data: answer["data"].clone(), command_line: command_line(&arguments) })
}

#[cfg(test)]
#[path = "tests/search_page.rs"]
mod tests;
