//! A plugin at work by itself (0.140.0, `docs/plugin-abilities.md`, slice 7; the owner's card of 4 Dec 2026, "Off until you switch it
//! on"). Only the reports it marks `itself` in `plugin.json`, only as often as the person chose, and **only reading**: it is the same
//! runner, held to the same list, that a press goes through. Never a job, so never a file in a repository and never money. One that
//! goes online runs only while Going online has plugins on.
//!
//! The choice is for what the plugin was when it was made. A version that asks for more, or that would run more by itself, stands
//! still until the person chooses again; so does any other file of one nobody signed.

use crate::failure::Failure;
use crate::plugin_diary::{Entry, What};
use crate::plugin_file::{Command, Manifest, READS_ONLINE, Report};
use crate::plugin_store::{Held, Store};
use crate::plugin_tools::{self, BETWEEN, STOPPED, Said, TIME_LIMIT};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::sync::{Mutex, TryLockError};
use std::time::Duration;

/// How often it may be, in hours: each hour, every six, once a day.
pub const EVERY: [u64; 3] = [1, 6, 24];
/// One plugin works by itself at a time.
static ONE: Mutex<()> = Mutex::new(());

/// What the person chose, and how it last went.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Choice {
    /// In hours.
    pub every: u64,
    /// What the plugin asked for and would run by itself when this was chosen.
    pub needs: BTreeSet<String>,
    /// When it last worked by itself, in Unix seconds.
    #[serde(default)]
    pub last: Option<u64>,
    /// Why it didn't, when it last tried.
    #[serde(default)]
    pub failed: Option<String>,
}

/// How a plugin stands that could work by itself.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Shown {
    /// How often it does, in hours; none while it doesn't.
    pub every: Option<u64>,
    pub last: Option<u64>,
    pub failed: Option<String>,
    /// It was let, and changed since: the person chooses again.
    pub changed: bool,
    /// What it would read, in its own words.
    pub reads: Vec<Reads>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Reads {
    pub what: String,
    pub online: bool,
}

/// The reports a plugin may run by itself.
fn reports(manifest: &Manifest) -> impl Iterator<Item = (&Command, &Report)> {
    let all = manifest.commands.iter().flat_map(|command| command.reports.iter().map(move |report| (command, report)));
    all.filter(|(_, report)| report.itself)
}

/// What a choice is for: everything the plugin needs allowed, and each report it would run.
fn needs(held: &Held) -> BTreeSet<String> {
    let mut needs = held.needs();
    needs.extend(reports(&held.manifest).map(|(command, report)| {
        format!("itself:{}:{}:{}", command.name, report.name.as_deref().unwrap_or_default(), report.effect)
    }));
    needs
}

/// How it stands; none for a plugin that has nothing to do by itself.
pub(crate) fn shown(held: &Held, choice: Option<&Choice>) -> Option<Shown> {
    let reads: Vec<Reads> = reports(&held.manifest)
        .map(|(command, report)| Reads {
            what: report.question.clone().unwrap_or_else(|| command.summary.clone()),
            online: report.effect == READS_ONLINE,
        })
        .collect();
    if reads.is_empty() {
        return None;
    }
    let now = choice.filter(|choice| needs(held).is_subset(&choice.needs));
    Some(Shown {
        every: now.map(|choice| choice.every),
        last: now.and_then(|choice| choice.last),
        failed: now.and_then(|choice| choice.failed.clone()),
        changed: choice.is_some() && now.is_none(),
        reads,
    })
}

/// Lets a plugin work by itself this often, or with none no longer: the person's press beside what it would read, for the version
/// shown.
pub fn choose(store: &Store, id: &str, version: &str, every: Option<u64>) -> Result<(), Failure> {
    if every.is_some_and(|every| !EVERY.contains(&every)) {
        return Err(Failure::refused("a plugin works by itself each hour, every 6 hours or once a day"));
    }
    let held = store.held_whole(id, version).map_err(Failure::refused)?;
    if every.is_some() && reports(&held.manifest).next().is_none() {
        return Err(Failure::refused("it has nothing to do by itself"));
    }
    store.record(id, version, |record| {
        let before = record.itself.take();
        record.itself = every.map(|every| Choice {
            every,
            needs: needs(&held),
            last: before.and_then(|choice| choice.last),
            failed: None,
        });
        Ok(())
    })?;
    let what = if every.is_some() { What::ByItself } else { What::NotByItself };
    store.tell(Entry::now(id, &held.manifest.name, version, what, every.map(|every| every.to_string())));
    Ok(())
}

/// The next plugin whose time it is, but for those that had their turn: on, let work by itself, and longest not at work.
fn due(store: &Store, had: &BTreeSet<String>, now: u64) -> Option<String> {
    let mut waiting: Vec<(u64, String)> = store
        .working()
        .into_iter()
        .filter_map(|(record, held)| {
            let shown = shown(&held, record.itself.as_ref())?;
            let every = shown.every? * 60 * 60;
            let last = shown.last.unwrap_or_default();
            // A time in the future is a clock set back since, and counts as long ago.
            let due = (last > now || now - last >= every) && !had.contains(&held.manifest.id);
            (due && !plugin_tools::busy(&held.manifest.id)).then_some((last.min(now), held.manifest.id))
        })
        .collect();
    waiting.sort();
    waiting.into_iter().next().map(|(_, id)| id)
}

/// Runs what is due, one plugin after another, until nothing is; whether anything was. Asked now and then by the window, and once
/// more while it still works it does nothing.
pub fn work(store: &Store, online: bool, now: impl Fn() -> u64) -> bool {
    let _one = match ONE.try_lock() {
        Ok(one) => one,
        Err(TryLockError::Poisoned(one)) => one.into_inner(),
        Err(TryLockError::WouldBlock) => return false,
    };
    let mut worked = false;
    let mut had = BTreeSet::new();
    while let Some(id) = due(store, &had, now()) {
        worked |= one(store, &id, online, now());
        had.insert(id);
    }
    worked
}

/// The same for one plugin now, on the person's press.
pub fn work_now(store: &Store, id: &str, online: bool, now: u64) -> Result<(), Failure> {
    let _one = match ONE.try_lock() {
        Ok(one) => one,
        Err(TryLockError::Poisoned(one)) => one.into_inner(),
        Err(TryLockError::WouldBlock) => {
            return Err(Failure::refused("a plugin works by itself just now; try again in a moment"));
        }
    };
    let held = store.working_one(id).map_err(Failure::refused)?;
    if reports(&held.manifest).next().is_none() {
        return Err(Failure::refused("it has nothing to do by itself"));
    }
    run_all(store, &held, online, TIME_LIMIT)?;
    note(store, &held, now, None);
    Ok(())
}

/// One plugin's turn; whether it came to anything. One that was stopped (its plugin switched off, or a page of it closed) has its turn
/// again later, as it said nothing about itself.
fn one(store: &Store, id: &str, online: bool, now: u64) -> bool {
    let Ok(held) = store.working_one(id) else { return false };
    let failed = match run_all(store, &held, online, TIME_LIMIT) {
        Err(failure) if failure.detail.contains(STOPPED) => return false,
        Err(failure) => Some(failure.detail),
        Ok(()) => None,
    };
    let what = if failed.is_some() { What::Failed } else { What::Worked };
    if note(store, &held, now, failed.clone()) {
        store.tell(Entry::now(id, &held.manifest.name, &held.manifest.version, what, failed));
    }
    true
}

/// Runs each of its reports, the rest too when one fails; the first failure. One that goes online is left out while that is off.
fn run_all(store: &Store, held: &Held, online: bool, limit: Duration) -> Result<(), Failure> {
    let mut failed = None;
    for (command, report) in reports(&held.manifest).filter(|(_, report)| online || report.effect != READS_ONLINE) {
        let tool = format!("{}{BETWEEN}{}", held.manifest.id, command.name);
        let mut arguments = vec![command.name.clone()];
        arguments.extend(report.name.clone());
        arguments.push("--json".into());
        let said = Said { input: None, by_itself: true };
        if let Err(failure) = plugin_tools::run_in(store, online, limit, &tool, &arguments, said, None) {
            let stopped = failure.detail.contains(STOPPED);
            failed.get_or_insert(failure);
            if stopped {
                break;
            }
        }
    }
    failed.map_or(Ok(()), Err)
}

/// Keeps when it last worked and how that went; whether the choice still stands.
fn note(store: &Store, held: &Held, now: u64, failed: Option<String>) -> bool {
    store
        .record(&held.manifest.id, &held.manifest.version, |record| {
            let choice = record.itself.as_mut().ok_or_else(|| Failure::refused("it no longer works by itself"))?;
            choice.last = Some(now);
            choice.failed = failed;
            Ok(())
        })
        .is_ok()
}

#[cfg(test)]
#[path = "tests/plugin_itself.rs"]
mod tests;
