//! What happened to each plugin, and what it did by itself (0.140.0, `docs/plugin-abilities.md`, slice 7): `plugins/diary.json` in the
//! program's own folder, the newest first. What a job did is in `plugin_jobs`, which can put it back; this only says.
//!
//! **A diary that can't be written never stops what was done**, and one that can't be read begins anew.

use crate::{prefs, time};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::path::Path;
use std::sync::{Mutex, PoisonError};

const FILE: &str = "diary.json";
const VERSION: u64 = 1;
/// How much is remembered: some months of a few plugins.
const MOST: usize = 300;
static WRITING: Mutex<()> = Mutex::new(());

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum What {
    Installed,
    /// Brought up to date by itself.
    Updated,
    Allowed,
    On,
    Off,
    WentBack,
    Removed,
    /// Let work by itself; `detail` is how often, in hours.
    ByItself,
    NotByItself,
    /// It worked by itself.
    Worked,
    /// It tried to; `detail` says why it didn't.
    Failed,
}

/// One thing that happened, or one that happened the same way several times in a row.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Entry {
    /// The last time, in Unix seconds.
    pub time: u64,
    pub plugin: String,
    /// What it called itself then, as it may be gone by now.
    pub name: String,
    pub version: String,
    pub what: What,
    #[serde(default)]
    pub detail: Option<String>,
    #[serde(default = "once")]
    pub times: u32,
    /// The first time, when it was more than once.
    #[serde(default)]
    pub since: Option<u64>,
}

fn once() -> u32 {
    1
}

impl Entry {
    /// Something that happens now.
    pub fn now(plugin: &str, name: &str, version: &str, what: What, detail: Option<String>) -> Self {
        Self {
            time: time::now_unix(),
            plugin: plugin.to_owned(),
            name: name.to_owned(),
            version: version.to_owned(),
            what,
            detail,
            times: 1,
            since: None,
        }
    }

    /// Whether this is the same thing again: what a plugin does each hour is one line, with how many times.
    fn again(&self, before: &Self) -> bool {
        matches!(self.what, What::Worked | What::Failed)
            && self.what == before.what
            && self.plugin == before.plugin
            && self.version == before.version
            && self.detail == before.detail
    }
}

/// Everything remembered, the newest first.
pub fn all(folder: &Path) -> Vec<Entry> {
    let Ok(Some(mut value)) = prefs::read_json(&folder.join(FILE)) else { return Vec::new() };
    if value["version"].as_u64() != Some(VERSION) {
        return Vec::new();
    }
    serde_json::from_value(value["entries"].take()).unwrap_or_default()
}

/// Writes one thing down.
pub fn write(folder: &Path, mut entry: Entry) {
    let _one = WRITING.lock().unwrap_or_else(PoisonError::into_inner);
    let mut entries = all(folder);
    // The plugin's own last line, so two that work by turns don't fill the diary between them.
    let last = entries.iter().position(|before| before.plugin == entry.plugin);
    if let Some(at) = last.filter(|&at| entry.again(&entries[at])) {
        let before = entries.remove(at);
        entry.times = before.times.saturating_add(1);
        entry.since = Some(before.since.unwrap_or(before.time));
    }
    entries.insert(0, entry);
    entries.truncate(MOST);
    let _ = prefs::write_json(&folder.join(FILE), &json!({"version": VERSION, "entries": entries}));
}

#[cfg(test)]
#[path = "tests/plugin_diary.rs"]
mod tests;
