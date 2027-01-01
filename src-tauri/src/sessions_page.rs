//! The Sessions page (0.236.0; phobos-rimworld's slices sc-s5.2, sc-s7.2 and sc-s8, the owner's go of 30 Dec 2026;
//! `docs/session-coordination.md`, SC43 to SC59): who has the PC's one heavy run and who waits for it, every agent session and what it
//! holds, and whose each unfinished file is, from the kit's `sessions` report. Home's one line is from the same answer.
//!
//! It only reads, but for three presses, each run only while the kit's manifest calls it `owner-press`: **Put next** (`claims next`: one
//! waiting session's mark in the line's own file), **I'm off to sleep** and **I'm here** (`away sleep`, `away here`: one small file in
//! this program's folder). It never sends a session a message, never stops a run, and never answers a question for anybody.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit;
use serde_json::Value;

const TOOL: &str = "sessions";
const SHOW: &str = "show";
const CHECKOUTS: &str = "checkouts";
const CLASHES: &str = "clashes";
const CLAIMS: &str = "claims";
const NEXT: &str = "next";
const AWAY: &str = "away";
const SLEEP: &str = "sleep";
const HERE: &str = "here";
const SETUP: &str = "setup";
const FAMILY: &str = "family";
/// How many days back the family tree may look.
pub const FAMILY_DAYS: [u32; 3] = [1, 7, 30];
/// A place in the line, as the kit names one: twelve signs of a random number.
const PLACE_ID: usize = 12;

fn read_report(tool: &str, report: &str, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, tool, report).map_err(Failure::refused)?;
    let answer = kit::run_hearing(tool, &Args::new(tool, report).json(), listener)?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

/// All of the page but the checkouts: quick, so it may be asked again each half minute.
pub fn read() -> Result<Value, Failure> {
    read_report(TOOL, SHOW, None)
}

/// Whose each changed file is, in every repository on the games list: some seconds, so the page asks for it by itself.
pub fn checkouts(listener: Option<kit::Listener>) -> Result<Value, Failure> {
    read_report(TOOL, CHECKOUTS, listener)
}

/// Where two sessions' unfinished work would clash once both land (0.237.0; phobos-rimworld's slice cc-s4.2, `docs/coordinator.md`): some
/// seconds, so the page asks for it by itself. The sessions hear of it from the kit; this program tells them nothing.
pub fn clashes(listener: Option<kit::Listener>) -> Result<Value, Failure> {
    read_report(CLASHES, SHOW, listener)
}

/// What lets sessions work together and is not in Claude Code's settings yet, with the lines to add (0.240.0, kit 1.376.0). Full paths, as
/// the lines are to be used as they stand. It reads, and this program writes nothing there: the person or a session of theirs does.
pub fn setup() -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, SETUP).map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &Args::new(TOOL, SETUP).flag("--no-redact").json())?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

pub fn family_arguments(days: u32) -> Vec<String> {
    Args::new(TOOL, FAMILY).given("--days", &days.to_string()).json()
}

/// Which session came from which, as a tree with a branch for each design (0.251.0; phobos-rimworld's slice cc-s26.2; `docs/what-next.md`,
/// CC81 to CC83): some seconds the first time, so the page asks for it on a press.
pub fn family(days: u32, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    if !FAMILY_DAYS.contains(&days) {
        return Err(Failure::refused(format!("{days} days is not one of the choices")));
    }
    kit::reads_only(&*kit::read_manifest()?, TOOL, FAMILY).map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &family_arguments(days), listener)?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

/// A place's ID as the kit writes one, so nothing else ever reaches the command line.
pub fn well_formed_place(id: &str) -> bool {
    id.len() == PLACE_ID && id.chars().all(|c| c.is_ascii_hexdigit() && !c.is_ascii_uppercase())
}

pub fn next_arguments(place: &str) -> Vec<String> {
    Args::new(CLAIMS, NEXT).extend([place.to_owned()]).json()
}

/// Puts one waiting session next, or takes its mark off again (SC29). One the kit refuses answers with its reason.
pub fn put_next(place: &str) -> Result<Value, Failure> {
    if !well_formed_place(place) {
        return Err(Failure::refused(format!("{place:?} is not a place in the line")));
    }
    pressed(CLAIMS, NEXT, &next_arguments(place))
}

pub fn away_arguments(asleep: bool) -> Vec<String> {
    Args::new(AWAY, if asleep { SLEEP } else { HERE }).json()
}

/// I'm off to sleep, or I'm here (SC43): from now on sessions' questions are turned back, or reach the person again.
pub fn away(asleep: bool) -> Result<Value, Failure> {
    pressed(AWAY, if asleep { SLEEP } else { HERE }, &away_arguments(asleep))
}

fn pressed(tool: &str, report: &str, arguments: &[String]) -> Result<Value, Failure> {
    kit::allowed_on_press(&*kit::read_manifest()?, tool, report).map_err(Failure::refused)?;
    Ok(kit::run(tool, arguments)?["data"].clone())
}

#[cfg(test)]
#[path = "tests/sessions_page.rs"]
mod tests;
