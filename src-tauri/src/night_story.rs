//! The night's story (0.237.0; phobos-rimworld's slice cc-s1.2, the owner's go of 30 Dec 2026; `docs/night-story.md`): what every agent
//! session did while the person was away, from the kit's `story show`. It only reads. It takes some seconds, since each session's own
//! record is read, so it waits its turn in the queue.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit;
use serde_json::Value;

const TOOL: &str = "story";
const SHOW: &str = "show";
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

pub fn read(hours: Option<u32>, night: Option<&str>, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let arguments = arguments(hours, night)?;
    kit::reads_only(&kit::read_manifest()?, TOOL, SHOW).map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &arguments, listener)?;
    kit::Outcome::required(&answer)?; // a time away it keeps no more is refused, and the page gives its reason
    Ok(answer["data"].clone())
}

#[cfg(test)]
#[path = "tests/night_story.rs"]
mod tests;
