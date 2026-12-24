//! Settings in play, a tab of Mod list (phobos-rimworld's slice cg-s4): the settings a game's mods have saved, what changed in them
//! and when, and one file put back. The kit's reader is found through the manifest's `settings-in-play` surface, so the host names no
//! game, and a game whose tools have none is told so.
//!
//! What may run, checked again at every request: everything only reads but **putting a file back**, which writes one settings file
//! of the game's. That runs only on the owner's press and yes, only while the manifest calls it `owner-press`, only for a file and
//! a time the last history named, and only over the file the preview was made from. The kit refuses it while the game runs.
//!
//! **A value that looks like a key or a password never reaches the window** until the owner presses to see that one; the reading
//! that shows it is made for that press alone and kept nowhere.

use std::collections::BTreeSet;
use std::fs;
use std::sync::Mutex;

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit::{self, Answer};
use serde_json::Value;

const SURFACE: &str = "settings-in-play";
const SUMMARY: &str = "summary";
const ONE: &str = "one";
const HISTORY: &str = "history";
const BETWEEN: &str = "between";
const PUT_BACK: &str = "put-back";
/// The key in a repository's config/installs.json that says how to read its mods' defaults and labels.
const DEFAULTS: &str = "settingsDefaults";
/// What the kit calls the newest copy, in place of a time.
const NEWEST: &str = "newest";
const MAX_NAME: usize = 300;
const HASH_DIGITS: usize = 64;

/// (game, file, time) of every file the last history says can be put back: the only ones the page may ask for.
static OFFERED: Mutex<BTreeSet<(String, String, String)>> = Mutex::new(BTreeSet::new());
/// (game, name) of everything the last listing named a mod's settings by.
static NAMED: Mutex<BTreeSet<(String, String)>> = Mutex::new(BTreeSet::new());

/// The kit command that reads this game's mod settings: the one whose summary carries the surface.
pub fn tool_of(manifest: &Value, game: &str) -> Option<String> {
    let commands = manifest["data"]["commands"].as_array()?;
    let holds = |command: &&Value| {
        command["game"].as_str() == Some(game)
            && command["reports"].as_array().is_some_and(|reports| {
                reports.iter().any(|r| r["name"].as_str() == Some(SUMMARY) && r["surface"].as_str() == Some(SURFACE))
            })
    };
    commands.iter().find(holds).and_then(|command| command["name"].as_str().map(str::to_owned))
}

/// A name that can be given to the kit as it is: one line, and never read as an option.
pub fn plain_name(text: &str) -> bool {
    !text.trim().is_empty()
        && !text.starts_with('-')
        && text.chars().count() <= MAX_NAME
        && !text.chars().any(char::is_control)
}

/// A time as the kit's history gives it (`20261203-120000`), or the newest copy.
pub fn copy_time(text: &str) -> bool {
    text == NEWEST
        || (text.len() == 15
            && text.bytes().enumerate().all(|(at, b)| if at == 8 { b == b'-' } else { b.is_ascii_digit() }))
}

/// What a preview gave as the file's state: its hash, or `none` for no file.
pub fn state_of_file(text: &str) -> bool {
    text == "none" || (text.len() == HASH_DIGITS && text.bytes().all(|b| b.is_ascii_hexdigit()))
}

/// The game's repositories that say how to read their own mods' defaults and labels.
fn with_defaults(game: &str) -> Result<Vec<String>, Failure> {
    Ok(games::repositories_of(game)?
        .into_iter()
        .filter(|repository| {
            fs::read_to_string(repository.path.join("config").join("installs.json"))
                .ok()
                .and_then(|text| serde_json::from_str::<Value>(&text).ok())
                .is_some_and(|config| config[DEFAULTS].is_array())
        })
        .map(|repository| repository.path.display().to_string())
        .collect())
}

fn finished(arguments: Args, defaults: &[String]) -> Vec<String> {
    defaults.iter().fold(arguments, |arguments, root| arguments.pair("--defaults-of", root)).flag("--no-redact").json()
}

/// The tool, once the manifest still says this report only reads.
fn reader(game: &str, report: &str) -> Result<Option<String>, Failure> {
    let manifest = kit::read_manifest()?;
    let Some(tool) = tool_of(&manifest, game) else { return Ok(None) };
    kit::reads_only(&manifest, &tool, report).map_err(Failure::refused)?;
    Ok(Some(tool))
}

/// What a listing names each mod's settings by.
pub fn named_by(game: &str, data: &Value) -> Vec<(String, String)> {
    let files = data["files"].as_array().map_or(&[][..], Vec::as_slice);
    files
        .iter()
        .flat_map(|file| [&file["key"], &file["mod"]["packageId"]])
        .filter_map(Value::as_str)
        .map(|name| (game.to_owned(), name.to_owned()))
        .collect()
}

/// The files and times a history offers to go back to.
pub fn offered_by(game: &str, data: &Value) -> Vec<(String, String, String)> {
    let changes = data["changes"].as_array().map_or(&[][..], Vec::as_slice);
    changes
        .iter()
        .filter_map(|change| Some((change["file"].as_str()?, change["from"].as_str()?)))
        .map(|(file, from)| (game.to_owned(), file.to_owned(), from.to_owned()))
        .collect()
}

fn keep<T: Ord>(held: &Mutex<BTreeSet<T>>, stays: impl Fn(&T) -> bool, new: Vec<T>) {
    let mut held = held.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
    held.retain(stays);
    held.extend(new);
}

/// Every mod with saved settings, without their values. Only reads.
pub fn summary(game: &str, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    let Some(tool) = reader(game, SUMMARY)? else { return Ok(Answer::missing()) };
    let arguments = finished(Args::new(&tool, SUMMARY), &with_defaults(game)?);
    let answer = Answer::of(&kit::run_hearing(&tool, &arguments, listener)?);
    keep(&NAMED, |(of, _)| of != game, named_by(game, &answer.data));
    Ok(answer)
}

/// One mod's values, by what a listing names it by, or its package ID. Only reads; hidden values stay hidden.
pub fn one(game: &str, which: &str, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    if !plain_name(which) {
        return Err(Failure::refused("that is not a mod's name"));
    }
    let Some(tool) = reader(game, ONE)? else { return Ok(Answer::missing()) };
    let arguments = finished(Args::new(&tool, ONE).extend([which.to_owned()]), &with_defaults(game)?);
    Ok(Answer::of(&kit::run_hearing(&tool, &arguments, listener)?))
}

/// One hidden value, on the owner's press: read for this press, handed to the window, kept nowhere.
pub fn reveal(game: &str, file: &str, setting: &str) -> Result<String, Failure> {
    let known =
        NAMED.lock().unwrap_or_else(std::sync::PoisonError::into_inner).contains(&(game.to_owned(), file.to_owned()));
    if !known || !plain_name(file) {
        return Err(Failure::refused("only a mod the last reading named can be looked into"));
    }
    let tool = reader(game, ONE)?.ok_or_else(|| Failure::refused("this game's tools read no mod settings"))?;
    let arguments = finished(Args::new(&tool, ONE).extend([file.to_owned()]).flag("--reveal"), &[]);
    value_in(&kit::run(&tool, &arguments)?["data"], file, setting)
        .ok_or_else(|| Failure::refused("that setting is no longer there: look again"))
}

/// One setting's value in what `one` gave.
pub fn value_in(data: &Value, file: &str, setting: &str) -> Option<String> {
    let of = data["files"].as_array()?.iter().find(|one| one["key"].as_str() == Some(file))?;
    let value = of["values"].as_array()?.iter().find(|one| one["key"].as_str() == Some(setting))?;
    value["value"].as_str().map(str::to_owned)
}

/// What changed in the mods' settings and when, newest first, from the safe copies. Only reads.
pub fn history(game: &str, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    let Some(tool) = reader(game, HISTORY)? else { return Ok(Answer::missing()) };
    let arguments = finished(Args::new(&tool, HISTORY), &with_defaults(game)?);
    let answer = Answer::of(&kit::run_hearing(&tool, &arguments, listener)?);
    keep(&OFFERED, |(of, ..)| of != game, offered_by(game, &answer.data));
    Ok(answer)
}

/// What differs between two days, the later one today when none is given. Only reads.
pub fn between(
    game: &str,
    first: &str,
    second: Option<&str>,
    listener: Option<kit::Listener>,
) -> Result<Answer, Failure> {
    if ![Some(first), second].into_iter().flatten().all(checks::moment) {
        return Err(Failure::refused("that is not a day"));
    }
    let Some(tool) = reader(game, BETWEEN)? else { return Ok(Answer::missing()) };
    let days = [Some(first), second].into_iter().flatten().map(str::to_owned);
    let arguments = finished(Args::new(&tool, BETWEEN).extend(days), &with_defaults(game)?);
    Ok(Answer::of(&kit::run_hearing(&tool, &arguments, listener)?))
}

/// What putting one file back would change, or, with the state its preview gave (`expect`) and the owner's yes, putting it back.
pub fn put_back(game: &str, file: &str, from: &str, expect: Option<&str>) -> Result<Answer, Failure> {
    let offered = OFFERED.lock().unwrap_or_else(std::sync::PoisonError::into_inner).contains(&(
        game.to_owned(),
        file.to_owned(),
        from.to_owned(),
    ));
    if !offered || !plain_name(file) || !copy_time(from) || !expect.is_none_or(state_of_file) {
        return Err(Failure::refused("only a file the last reading offered can be put back: look again"));
    }
    let manifest = kit::read_manifest()?;
    let tool = tool_of(&manifest, game).ok_or_else(|| Failure::refused("this game's tools read no mod settings"))?;
    kit::allowed_on_press(&manifest, &tool, PUT_BACK).map_err(Failure::refused)?;
    Ok(Answer::of(&kit::run(&tool, &put_back_arguments(&tool, file, from, expect))?))
}

/// The preview's arguments; `--apply` only beside the state the owner was shown.
pub fn put_back_arguments(tool: &str, file: &str, from: &str, expect: Option<&str>) -> Vec<String> {
    let arguments = Args::new(tool, PUT_BACK).extend([file.to_owned()]).pair("--from", from);
    let arguments = match expect {
        Some(state) => arguments.pair("--expect", state).flag("--apply"),
        None => arguments,
    };
    finished(arguments, &[])
}

#[cfg(test)]
#[path = "tests/settings_play_page.rs"]
mod tests;
