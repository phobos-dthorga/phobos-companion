//! The night's story (0.237.0; phobos-rimworld's slice cc-s1.2, the owner's go of 30 Dec 2026; `docs/night-story.md`): what every agent
//! session did while the person was away, from the kit's `story show`. It only reads. It takes some seconds, since each session's own
//! record is read, so it waits its turn in the queue.
//!
//! **One session's last words** (0.238.0; slice cc-s8, the owner's card of 30 Dec 2026: "Yes, on a press, never kept") are the one thing here
//! that is a conversation's: read by the kit when the person presses for that session, handed to the page, and written nowhere.

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit;
use serde_json::Value;
use std::collections::BTreeMap;

const TOOL: &str = "story";
const SHOW: &str = "show";
const LAST_WORDS: &str = "last-words";
/// The longest a session's own ID may be, as the kit holds it to.
const LONGEST_ID: usize = 200;
/// The longest stretch the kit tells: a week, as its own records go no further back.
const MOST_HOURS: u32 = 7 * 24;
/// A time away's beginning as the kit writes one: "2026-12-29T11:55:03+00:00".
const NIGHT: &str = "0000-00-00T00:00:00+00:00";

/// Whether this is a moment as the kit writes one, so nothing else ever reaches the command line.
pub fn well_formed_night(from: &str) -> bool {
    from.len() == NIGHT.len()
        && from.chars().zip(NIGHT.chars()).all(|(c, shape)| if shape == '0' { c.is_ascii_digit() } else { c == shape })
}

/// The last time away (neither), the last so many hours, or one time away by its beginning.
pub fn arguments(hours: Option<u32>, night: Option<&str>) -> Result<Vec<String>, Failure> {
    let asked = match (hours, night) {
        (None, None) => vec![],
        (Some(hours), None) if (1..=MOST_HOURS).contains(&hours) => vec!["--hours".to_owned(), hours.to_string()],
        (None, Some(from)) if well_formed_night(from) => vec!["--night".to_owned(), from.to_owned()],
        _ => return Err(Failure::refused(format!("a story is of 1 to {MOST_HOURS} hours, or of one time away"))),
    };
    Ok(Args::new(TOOL, SHOW).extend(asked).json())
}

/// A session's own ID as its agent program writes one, so nothing else ever reaches the command line.
pub fn well_formed_session(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= LONGEST_ID
        && !id.starts_with('-')
        && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

pub fn last_words_arguments(session: &str, until: &str) -> Result<Vec<String>, Failure> {
    if !well_formed_session(session) || !well_formed_night(until) {
        return Err(Failure::refused("a session's last words are asked for by its own ID, up to a moment"));
    }
    Ok(Args::new(TOOL, LAST_WORDS).given("--session", session).given("--until", until).json())
}

/// What one session said last by the end of the night told. Only on the person's press.
pub fn last_words(session: &str, until: &str) -> Result<Value, Failure> {
    let arguments = last_words_arguments(session, until)?;
    kit::reads_only(&*kit::read_manifest()?, TOOL, LAST_WORDS).map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &arguments)?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

pub fn read(hours: Option<u32>, night: Option<&str>, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let arguments = arguments(hours, night)?;
    kit::reads_only(&*kit::read_manifest()?, TOOL, SHOW).map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &arguments, listener)?;
    kit::Outcome::required(&answer)?; // a time away it keeps no more is refused, and the page gives its reason
    let mut story = answer["data"].clone();
    if let Some(data) = story.as_object_mut() {
        // Which entry on the list each repository is under (0.240.0), so a commit opens with its own; none is no reason to refuse.
        let listed = games::load().ok().flatten().unwrap_or_default();
        data.insert("games".to_owned(), serde_json::json!(games_of(&answer["data"]["repositories"], &listed)));
    }
    Ok(story)
}

/// The entry on the list that each repository of the story is under, by the repository's name. One that lies in another folder than the listed
/// one of its name has none, nor have two that share a name: their commits would open the wrong code.
fn games_of(repositories: &Value, listed: &[games::Game]) -> BTreeMap<String, String> {
    let mut found: BTreeMap<String, Option<String>> = BTreeMap::new();
    for one in repositories.as_array().into_iter().flatten() {
        let (Some(name), Some(root)) = (one["name"].as_str(), one["root"].as_str()) else { continue };
        let game = listed
            .iter()
            .find(|g| g.repositories.iter().any(|r| checks::same_folder(root, &r.path)))
            .map(|g| g.id.clone());
        found.entry(name.to_owned()).and_modify(|known| *known = None).or_insert(game);
    }
    found.into_iter().filter_map(|(name, game)| Some((name, game?))).collect()
}

#[cfg(test)]
#[path = "tests/night_story.rs"]
mod tests;
