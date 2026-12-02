//! The public list of plugins (0.136.0, `docs/plugins.md`, slice 4; the owner's card of 3 Dec 2026, "Plugins too: found, fetched,
//! updated"): `plugins/list.json` in the Companion's own repository, read through the tool kit, which keeps its last good copy.
//!
//! By itself it is read about once a day, and only while a plugin is installed: that is how a withdrawn one stops, and how a newer
//! version of a signed one comes in (`Store::update` says which may). Otherwise on a press. All of it waits for its own switch in
//! Settings → Going online, and what was read last stands without it.

use crate::plugin_frame;
use crate::plugins_page::{look_at, store};
use companion_core::args::Args;
use companion_core::failure::{Failure, FailureCode};
use companion_core::plugin_store::{Looked, Offers, Status};
use companion_core::{kit, online, plugin_file, plugin_tools};
use serde::Serialize;
use serde_json::Value;
use std::collections::BTreeSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};
use std::time::{SystemTime, UNIX_EPOCH};

const TOOL: &str = "plugins";
const LIST: &str = "list";
const FETCH: &str = "fetch";
const SOURCE: &str = "phobos-dthorga/phobos-companion";
pub const KIND: &str = "plugin-list";
/// How old the list may be before it is read again by itself, in seconds: under a day, so a person who starts the program each
/// morning reads it each morning.
const OLD: u64 = 20 * 60 * 60;

/// The versions already fetched since the program started that did not put themselves in, so none is fetched again and again. Held
/// while any are brought in, so two askings never bring the same one.
static TRIED: Mutex<BTreeSet<(String, String)>> = Mutex::new(BTreeSet::new());

/// The list beside what is installed, as the window shows it.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Shown {
    /// Its switch in Settings → Going online.
    pub switched_on: bool,
    pub offers: Offers,
    pub status: Status,
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|since| since.as_secs()).unwrap_or_default()
}

/// The arguments for one read. The kit keeps an answer for most of a day, and `refresh` asks GitHub all the same.
pub fn arguments(report: &str, named: &[&str], refresh: bool) -> Vec<String> {
    let mut args = Args::new(TOOL, report);
    for one in named {
        args = args.flag(one);
    }
    args = args.pair("--source", SOURCE).flag("--no-redact");
    if refresh { args.flag("--refresh") } else { args }.json()
}

fn asked(data: &Path, report: &str, named: &[&str], refresh: bool) -> Result<Value, Failure> {
    if !online::is_on(data, KIND) {
        return Err(Failure::refused("the public list of plugins is switched off in Settings, Going online"));
    }
    kit::reads_online(&kit::read_manifest()?, TOOL, report).map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &arguments(report, named, refresh), None)?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

/// Reads the list and keeps it; what it withdraws stops at once, with any page of it that is open.
fn read(data: &Path, refresh: bool) -> Result<(), Failure> {
    let answer = asked(data, LIST, &[], refresh)?;
    if !answer["stale"].is_null() {
        return Err(Failure::new(
            FailureCode::ToolFailed,
            "GitHub can't be reached, so the last list read still stands",
        ));
    }
    let mut store = store(data);
    store.keep_list(&answer["list"], now())?;
    for plugin in store.status().plugins.iter().filter(|plugin| plugin.withdrawn) {
        plugin_frame::close_all_of(&plugin.id);
    }
    Ok(())
}

/// One plugin the list names, fetched and compared with it by the kit: where the file is now.
fn fetched(data: &Path, id: &str, version: &str) -> Result<PathBuf, Failure> {
    let answer = asked(data, FETCH, &[id, version], false)?;
    let file = answer["file"].as_str().ok_or_else(|| Failure::new(FailureCode::ToolFailed, "nothing was fetched"))?;
    Ok(PathBuf::from(file))
}

/// Brings in what may put itself in. One in use, with a page open or a report running, waits for the next time; one that fails or
/// asks for more is left for the person, who sees that a newer version waits.
fn bring(data: &Path, again: bool) {
    let mut tried = TRIED.lock().unwrap_or_else(PoisonError::into_inner);
    if again {
        tried.clear();
    }
    for (id, version) in store(data).updates() {
        let named = (id, version);
        if tried.contains(&named) || plugin_tools::busy(&named.0) || plugin_frame::shows(&named.0) {
            continue;
        }
        let brought = fetched(data, &named.0, &named.1).and_then(|file| {
            let size = fs::metadata(&file).map(|known| known.len()).unwrap_or(u64::MAX);
            let bytes = if size > plugin_file::MAX_ARCHIVE { Vec::new() } else { fs::read(&file).unwrap_or_default() };
            store(data).update(&named.0, &bytes, now())
        });
        if !matches!(brought, Ok(true)) {
            tried.insert(named);
        }
    }
}

/// Whether the list is read by itself now: something is installed, and it is old.
pub fn due(installed: usize, read: Option<u64>, now: u64) -> bool {
    // A time in the future is a clock set back since, and counts as old.
    installed > 0 && read.is_none_or(|read| read > now || now - read >= OLD)
}

/// What the program does by itself, shortly after it starts and each hour: reads the list when it is old, and brings in what may
/// come. GitHub out of reach is nothing to say: what was read last stands, and it is asked again in an hour.
pub fn keep_new(data: &Path) -> Status {
    let held = store(data);
    let standing = held.status();
    if standing.plugins.is_empty() || !online::is_on(data, KIND) {
        return standing;
    }
    if due(standing.plugins.len(), held.list_read(), now()) {
        let _ = read(data, false);
    }
    bring(data, false);
    store(data).status()
}

/// The list beside what is installed; `refresh`, the person's press, reads it first.
pub fn shown(data: &Path, refresh: bool) -> Result<Shown, Failure> {
    if refresh {
        read(data, true)?;
        bring(data, true);
    }
    let store = store(data);
    Ok(Shown { switched_on: online::is_on(data, KIND), offers: store.offers(), status: store.status() })
}

/// Fetches one plugin of the list, on a press, and shows its card; like any other, it installs nothing.
pub fn look(data: &Path, id: &str, version: &str) -> Result<Looked, Failure> {
    if !store(data).offers().plugins.iter().any(|offer| offer.id == id && offer.version == version) {
        return Err(Failure::refused("the public list has no such plugin now; show the list again"));
    }
    look_at(data, &fetched(data, id, version)?)
}

#[cfg(test)]
#[path = "tests/plugin_list_page.rs"]
mod tests;
