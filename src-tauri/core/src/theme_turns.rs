//! Themes that change by themselves (0.254.0; the owner, 1 Jan 2027: "randomly change your theme to one within a designated list every
//! 24-hours"; `docs/delights.md`). The person says when (never, each day, each time the window opens) and ticks which themes may come.
//!
//! - **From a bag, not by dice**: every ticked theme has its turn before any comes back, and none comes twice running.
//! - **The day turns at an hour the person chose**, by this computer's clock. The window asks when the person comes back to it, so a
//!   theme never changes by the clock alone.
//! - **A theme is ticked until the person says otherwise, but a stark one**: whoever needs High contrast needs it every day.
//! - **Only themes on offer can come**, so one that is gone or can no longer be read is passed over.
//!
//! What is kept stands beside the themes, under a name no theme file can have.

use crate::failure::Failure;
use crate::themes::{self, Offered, Status};
use crate::{prefs, time};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

/// Not `.json`: every such file in the folder is a theme, or is named as one that can't be read.
const FILE: &str = "turning.kept";
/// The day turns at 4 in the morning until the person chooses, so a late night keeps its theme.
const TURNS_AT: u8 = 4;
/// Changing needs something to change to.
const FEWEST: usize = 2;

/// When the theme changes by itself.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum When {
    #[default]
    Never,
    Day,
    Opening,
}

/// How the changing stands, for Settings and the status bar.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Turning {
    pub when: When,
    /// The hour a new day starts at, 0 to 23.
    pub turns_at: u8,
    /// The ids of the themes that may come, of those on offer.
    pub ticked: Vec<String>,
    /// Enough are ticked for the theme to change by itself.
    pub enough: bool,
}

#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct Kept {
    when: When,
    turns_at: Option<u8>,
    /// What the person said of each theme; one not named here is ticked unless it is stark.
    ticks: BTreeMap<String, bool>,
    /// The themes that had their turn since the bag was last filled.
    had: Vec<String>,
    /// The person's own day, in days since 1970, that the theme last changed on.
    day: Option<i64>,
}

impl Kept {
    fn hour(&self) -> u8 {
        self.turns_at.filter(|hour| *hour < 24).unwrap_or(TURNS_AT)
    }

    fn ticked(&self, themes: &[Offered]) -> Vec<String> {
        themes
            .iter()
            .filter(|offered| {
                self.ticks.get(&offered.theme.id).copied().unwrap_or_else(|| !themes::is_stark(&offered.theme))
            })
            .map(|offered| offered.theme.id.clone())
            .collect()
    }

    /// Whether a change by itself is due. `opening`: the window has just opened.
    fn due(&self, opening: bool, now: Option<time::Local>) -> bool {
        match self.when {
            When::Never => false,
            When::Opening => opening,
            When::Day => match (self.today(now), self.day) {
                (None, _) => false,
                (Some(_), None) => true,
                // A day earlier is a flight west; further back is a clock that was wrong and is right again.
                (Some(today), Some(last)) => today > last || today < last - 1,
            },
        }
    }

    /// The day it is for the person, which starts at the hour they chose.
    fn today(&self, now: Option<time::Local>) -> Option<i64> {
        now.map(|now| now.day - i64::from(now.minute < u16::from(self.hour()) * 60))
    }

    /// Takes the next theme out of the bag: any ticked one that has not had its turn, never the one in use. None when there is no other.
    fn draw(&mut self, ticked: &[String], current: &str, pick: &dyn Fn(usize) -> usize) -> Option<String> {
        self.had.retain(|id| ticked.contains(id));
        if !self.had.iter().any(|id| id == current) {
            // One the person chose themselves has had its turn too.
            self.had.push(current.to_owned());
        }
        let others = |had: &[String]| -> Vec<String> {
            ticked.iter().filter(|id| *id != current && !had.contains(id)).cloned().collect()
        };
        let mut left = others(&self.had);
        if left.is_empty() {
            self.had.clear();
            left = others(&[]);
        }
        let next = left.get(pick(left.len().max(1)))?.clone();
        self.had.push(next.clone());
        Some(next)
    }
}

/// One at a time: two asks at once would change the theme twice.
static TURN: Mutex<()> = Mutex::new(());

fn file(folder: &Path) -> PathBuf {
    folder.join(FILE)
}

/// A file that can't be read is as if nothing was chosen, so the theme stays.
fn kept(folder: &Path) -> Kept {
    prefs::read_json(&file(folder))
        .ok()
        .flatten()
        .and_then(|value| serde_json::from_value(value).ok())
        .unwrap_or_default()
}

fn keep(folder: &Path, kept: &Kept) -> Result<(), Failure> {
    let value = serde_json::to_value(kept).map_err(|problem| Failure::refused(problem.to_string()))?;
    prefs::write_json(&file(folder), &value)
}

/// How the changing stands, for the themes on offer.
pub fn turning(folder: &Path, themes: &[Offered]) -> Turning {
    let kept = kept(folder);
    let ticked = kept.ticked(themes);
    Turning { when: kept.when, turns_at: kept.hour(), enough: ticked.len() >= FEWEST, ticked }
}

/// Any of `count`, with no pattern to it.
fn any_of(count: usize) -> usize {
    let mut random = [0u8; 8];
    // A system with no random numbers to give still gets a theme.
    if getrandom::fill(&mut random).is_err() {
        random = time::now_unix().to_le_bytes();
    }
    (u64::from_le_bytes(random) % count.max(1) as u64) as usize
}

/// Draws the next theme and uses it. What was drawn is kept first: should the second write fail, the theme stays for the day rather
/// than changing at every look.
fn change(
    folder: &Path,
    mut kept: Kept,
    now: Option<time::Local>,
    pick: &dyn Fn(usize) -> usize,
) -> Result<Status, Failure> {
    let status = themes::status(folder);
    let next = kept
        .draw(&kept.ticked(&status.themes), &status.active.id, pick)
        .ok_or_else(|| Failure::refused("no other theme is ticked, so there is none to change to"))?;
    kept.day = kept.today(now).or(kept.day);
    keep(folder, &kept)?;
    themes::choose(folder, &next)
}

/// The window opened, or the person came back to it: the theme changes if it is time. None when nothing changed, but for a window that
/// opens, which needs the theme either way.
pub fn look(folder: &Path, opening: bool) -> Result<Option<Status>, Failure> {
    look_at(folder, opening, time::local(), &any_of)
}

fn look_at(
    folder: &Path,
    opening: bool,
    now: Option<time::Local>,
    pick: &dyn Fn(usize) -> usize,
) -> Result<Option<Status>, Failure> {
    let _one = TURN.lock().unwrap_or_else(PoisonError::into_inner);
    let kept = kept(folder);
    if kept.due(opening, now) && turning(folder, &themes::status(folder).themes).enough {
        match change(folder, kept, now, pick) {
            Ok(status) => return Ok(Some(status)),
            Err(failure) if !opening => return Err(failure),
            // A window that opens is drawn in the theme it had.
            Err(_) => {}
        }
    }
    Ok(opening.then(|| themes::status(folder)))
}

/// **Surprise me**: another of the ticked themes, now. `not_again` unticks the one in use first.
pub fn surprise(folder: &Path, not_again: bool) -> Result<Status, Failure> {
    surprise_at(folder, not_again, time::local(), &any_of)
}

fn surprise_at(
    folder: &Path,
    not_again: bool,
    now: Option<time::Local>,
    pick: &dyn Fn(usize) -> usize,
) -> Result<Status, Failure> {
    let _one = TURN.lock().unwrap_or_else(PoisonError::into_inner);
    let mut kept = kept(folder);
    if not_again {
        kept.ticks.insert(themes::status(folder).active.id, false);
    }
    change(folder, kept, now, pick)
}

/// Keeps when the theme changes, and the hour a day starts at. Today keeps the theme it has.
pub fn choose(folder: &Path, when: When, turns_at: u8) -> Result<Status, Failure> {
    if turns_at > 23 {
        return Err(Failure::refused(format!("{turns_at} is not an hour of the day")));
    }
    let _one = TURN.lock().unwrap_or_else(PoisonError::into_inner);
    let mut kept = kept(folder);
    if when != When::Never && !turning(folder, &themes::status(folder).themes).enough {
        return Err(Failure::refused("fewer than two themes are ticked, so there is nothing to change to"));
    }
    kept.when = when;
    kept.turns_at = Some(turns_at);
    kept.day = kept.today(time::local());
    keep(folder, &kept)?;
    Ok(themes::status(folder))
}

/// Ticks a theme on offer, or takes its tick away.
pub fn tick(folder: &Path, id: &str, on: bool) -> Result<Status, Failure> {
    let _one = TURN.lock().unwrap_or_else(PoisonError::into_inner);
    if !themes::status(folder).themes.iter().any(|offered| offered.theme.id == id) {
        return Err(Failure::refused(format!("there is no theme {id} to tick")));
    }
    let mut kept = kept(folder);
    kept.ticks.insert(id.to_owned(), on);
    keep(folder, &kept)?;
    Ok(themes::status(folder))
}

#[cfg(test)]
#[path = "tests/theme_turns.rs"]
mod tests;
