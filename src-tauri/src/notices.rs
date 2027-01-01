//! What is worth saying once about the agent sessions (0.251.0; phobos-rimworld's slices cc-s27.2 and cc-s30, the owner's answer of 1 Jan
//! 2027: "All three"; `docs/what-next.md`, CC84 to CC95 and CC107): the kit's `sessions notices`, less the kinds the person switched off
//! and what they put away with Not now. All of it is plain code, and none of it stops anything.
//!
//! **A question left in a session's last words is one sentence of a conversation**: it is read as the page opens and kept nowhere. What is
//! kept is the key of a notice put away, which holds no word of it.

use crate::what_next::{self, SHOWS};
use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::session_panel::{self, Way};
use companion_core::{kit, prefs};
use serde_json::{Map, Value, json};
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

const TOOL: &str = "sessions";
const REPORT: &str = "notices";
const FILE: &str = "notices.json";
/// The kinds, as the kit names them. A drive getting full is left to Home's own note and the Drive space page, which say it already.
pub const KINDS: [&str; 5] = ["waits", "question", "stoppedTwice", "long", "notStarted"];
/// At Shows nothing is offered, so only what the person was asked stands.
const AT_SHOWS: [&str; 1] = ["question"];
/// Put away for so long. A cause that still stands then is said again.
const AWAY_S: u64 = 14 * 24 * 3600;
const MAX_KEY: usize = 200;
const MAX_KEYS: usize = 500;
const MAX_ID: usize = 64;

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|since| since.as_secs()).unwrap_or_default()
}

/// What the person chose: the kinds switched off, and what was put away, with when. A file that does not read counts as none.
fn kept(data: &Path) -> (Vec<String>, Map<String, Value>) {
    let told = prefs::read_json(&data.join(FILE)).ok().flatten().unwrap_or_default();
    let off = told["off"].as_array().map(|all| all.iter().filter_map(Value::as_str).map(str::to_owned).collect());
    (off.unwrap_or_default(), told["notNow"].as_object().cloned().unwrap_or_default())
}

fn keep(data: &Path, off: &[String], away: &Map<String, Value>) -> Result<(), Failure> {
    prefs::write_json(&data.join(FILE), &json!({"version": 1, "off": off, "notNow": away}))
}

fn still_away(away: &Map<String, Value>, key: &str, at: u64) -> bool {
    away.get(key).and_then(Value::as_u64).is_some_and(|when| at.saturating_sub(when) < AWAY_S)
}

/// The kit's notices less what is switched off or put away, how many were put away, and which kinds are off.
fn sifted(told: &Value, off: &[String], away: &Map<String, Value>, level: u64, at: u64) -> Value {
    let wanted = |kind: &str| {
        KINDS.contains(&kind) && !off.iter().any(|one| one == kind) && (level > SHOWS || AT_SHOWS.contains(&kind))
    };
    let all: Vec<&Value> = told["notices"]
        .as_array()
        .map(|all| all.iter().filter(|one| one["kind"].as_str().is_some_and(wanted)).collect())
        .unwrap_or_default();
    let (gone, shown): (Vec<&Value>, Vec<&Value>) =
        all.into_iter().partition(|one| one["key"].as_str().is_some_and(|key| still_away(away, key, at)));
    json!({"notices": shown, "putAway": gone.len(), "off": off, "at": told["at"]})
}

fn ask(whole_paths: bool) -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, REPORT).map_err(Failure::refused)?;
    let args = Args::new(TOOL, REPORT);
    let answer = kit::run(TOOL, &(if whole_paths { args.flag("--no-redact") } else { args }).json())?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

pub fn read(data: &Path) -> Result<Value, Failure> {
    let told = ask(false)?;
    let (off, away) = kept(data);
    Ok(sifted(&told, &off, &away, what_next::level(data), now()))
}

/// Not now, on the person's press: these are not said again for two weeks, or until their cause comes anew.
pub fn not_now(data: &Path, keys: &[String]) -> Result<(), Failure> {
    let plain = |key: &String| !key.is_empty() && key.len() <= MAX_KEY && !key.chars().any(char::is_control);
    if keys.is_empty() || keys.len() > MAX_KEYS || !keys.iter().all(plain) {
        return Err(Failure::refused("those are not notices this page showed"));
    }
    let (off, mut away) = kept(data);
    let at = now();
    away.retain(|_, when| when.as_u64().is_some_and(|when| at.saturating_sub(when) < AWAY_S));
    for key in keys {
        away.insert(key.clone(), json!(at));
    }
    keep(data, &off, &away)
}

/// Everything put away is said again.
pub fn bring_back(data: &Path) -> Result<(), Failure> {
    keep(data, &kept(data).0, &Map::new())
}

/// The kinds switched off, as Settings shows them.
pub fn off(data: &Path) -> Vec<String> {
    kept(data).0
}

/// Switches one kind on or off, and answers with those that are off.
pub fn choose(data: &Path, kind: &str, on: bool) -> Result<Vec<String>, Failure> {
    if !KINDS.contains(&kind) {
        return Err(Failure::refused(format!("{kind:?} is no kind of notice")));
    }
    let (mut off, away) = kept(data);
    off.retain(|one| one != kind && KINDS.contains(&one.as_str()));
    if !on {
        off.push(kind.to_owned());
    }
    keep(data, &off, &away)?;
    Ok(off)
}

fn well_formed_session(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= MAX_ID
        && id.starts_with(|c: char| c.is_ascii_alphanumeric())
        && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
}

/// The session that asked, and the folder it worked in, from the kit's own answer.
fn asker(told: &Value, key: &str) -> Result<(String, PathBuf), Failure> {
    let one = told["notices"]
        .as_array()
        .and_then(|all| all.iter().find(|one| one["kind"] == "question" && one["key"].as_str() == Some(key)))
        .ok_or_else(|| {
            Failure::refused("that question does not stand any more: you wrote there since, or the session works again")
        })?;
    let id = one["session"].as_str().filter(|id| well_formed_session(id));
    match (id, one["facts"]["folder"].as_str()) {
        (Some(id), Some(folder)) => Ok((id.to_owned(), PathBuf::from(folder))),
        _ => Err(Failure::refused("the record does not say which folder that session worked in")),
    }
}

/// Opens the session that asked, in its own folder's window, on the person's press. It writes nothing there and sends nothing.
pub fn open(key: &str) -> Result<Value, Failure> {
    let (id, folder) = asker(&ask(true)?, key)?;
    let way = session_panel::open_session(&folder, &id)?;
    Ok(json!({"editor": if let Way::Ready { editor, .. } = way { editor } else { String::new() }}))
}

#[cfg(test)]
#[path = "tests/notices.rs"]
mod tests;
