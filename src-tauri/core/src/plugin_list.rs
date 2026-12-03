//! The public list of plugins (0.136.0, `docs/plugins.md`, slice 4): what anyone may add, the newest version of each, and what was
//! withdrawn. It is `plugins/list.json` in the Companion's own repository, read through the tool kit (`plugins list`); what was read
//! last is kept in the program's own folder and stands while GitHub can't be reached.
//!
//! **The list alone can only take away.** It can stop a plugin, and it can name one; what it names still has to be signed by a key
//! this program trusts before anything comes of it. Each line is read by itself, and one that can't be used is left out, so a newer
//! list never loses its warnings on an older Companion.

use crate::failure::Failure;
use crate::plugin_file::{self, Fits};
use crate::{checks, prefs};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::path::Path;

const FILE: &str = "list.json";
pub const FORMAT: u64 = 1;
const VERSION: u64 = 1;
const MAX_LINES: usize = 5000;

/// One plugin anyone may add, at its newest version.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Listed {
    pub id: String,
    pub name: String,
    pub author: String,
    pub summary: String,
    pub version: String,
    pub companion: Fits,
    pub sha256: String,
}

/// A newer package of a game's own tools (0.137.0, `game_tools`), signed, with the tool kits it was checked with.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GameTools {
    pub game: String,
    pub name: String,
    pub version: String,
    pub kits: Vec<String>,
}

/// What must no longer run: a plugin, some versions of it, or everything one author's key signed.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Withdrawn {
    #[serde(default)]
    pub plugin: Option<String>,
    /// None named means every version.
    #[serde(default)]
    pub versions: Vec<String>,
    #[serde(default)]
    pub key: Option<String>,
    pub why: String,
}

/// The list as it was read last; nothing before the first time.
#[derive(Debug, Clone, PartialEq, Default)]
pub struct List {
    /// When it was read, in Unix seconds.
    pub read: Option<u64>,
    pub plugins: Vec<Listed>,
    pub tools: Vec<GameTools>,
    pub withdrawn: Vec<Withdrawn>,
}

impl Listed {
    fn usable(&self) -> bool {
        plugin_file::valid_id(&self.id)
            && plugin_file::version(&self.version).is_some()
            && plugin_file::version(&self.companion.from).is_some()
            && self.companion.before.as_ref().is_none_or(|before| plugin_file::version(before).is_some())
            && plugin_file::line(&self.name, plugin_file::MAX_NAME)
            && plugin_file::line(&self.author, plugin_file::MAX_NAME)
            && plugin_file::line(&self.summary, plugin_file::MAX_LINE)
            && self.sha256.len() == 64
    }
}

impl Withdrawn {
    /// A line that names nothing withdraws nothing; one whose words can't be shown still holds, without them.
    fn usable(mut self) -> Option<Self> {
        if !plugin_file::line(&self.why, plugin_file::MAX_LINE) {
            self.why = "its maker or House D'thorga took it back".into();
        }
        (self.plugin.is_some() || self.key.is_some()).then_some(self)
    }

    fn holds(&self, id: &str, version: &str, key: Option<&str>) -> bool {
        let this_key = self.key.as_deref().is_some_and(|withdrawn| key == Some(withdrawn.trim()));
        let this_plugin = self.plugin.as_deref() == Some(id)
            && (self.versions.is_empty() || self.versions.iter().any(|one| one == version));
        this_key || this_plugin
    }
}

fn lines<T: for<'a> Deserialize<'a>>(list: &Value, name: &str) -> Vec<T> {
    let lines = list[name].as_array().map(Vec::as_slice).unwrap_or_default();
    lines.iter().take(MAX_LINES).filter_map(|line| T::deserialize(line).ok()).collect()
}

impl List {
    /// A list as the tool kit fetched it; none when it is not one this version reads.
    pub fn of(list: &Value, read: Option<u64>) -> Option<Self> {
        if list["format"].as_u64() != Some(FORMAT) || !list["plugins"].is_array() {
            return None;
        }
        let mut plugins: Vec<Listed> = lines(list, "plugins");
        plugins.retain(Listed::usable);
        let withdrawn = lines::<Withdrawn>(list, "withdrawn").into_iter().filter_map(Withdrawn::usable).collect();
        let mut tools: Vec<GameTools> = lines(list, "gameTools");
        tools.retain(|one| crate::games::valid_id(&one.game) && plugin_file::version(&one.version).is_some());
        Some(Self { read, plugins, tools, withdrawn })
    }

    /// What was read last, from the store's folder. A file that can't be read is as if none was: it is fetched again.
    pub fn kept(root: &Path) -> Self {
        let Ok(Some(kept)) = prefs::read_json(&root.join(FILE)) else { return Self::default() };
        if kept["version"].as_u64() != Some(VERSION) {
            return Self::default();
        }
        Self::of(&kept["list"], kept["read"].as_u64()).unwrap_or_default()
    }

    /// Keeps a list just read, whole; refused when it is not one, so the last good one stands.
    pub fn keep(root: &Path, list: &Value, read: u64) -> Result<Self, Failure> {
        let sound = Self::of(list, Some(read))
            .ok_or_else(|| Failure::refused("the public list is not one this version of the Companion reads"))?;
        prefs::write_json(&root.join(FILE), &json!({"version": VERSION, "read": read, "list": list}))?;
        Ok(sound)
    }

    /// Why this plugin must not run, in words; none when nothing was said of it. `key` is whose signature it carries.
    pub fn withdrawn(&self, id: &str, version: &str, key: Option<&str>) -> Option<String> {
        self.withdrawn.iter().find(|line| line.holds(id, version, key)).map(|line| checks::one_line(&line.why))
    }

    pub fn named(&self, id: &str) -> Option<&Listed> {
        self.plugins.iter().find(|listed| listed.id == id)
    }
}

#[cfg(test)]
#[path = "tests/plugin_list.rs"]
mod tests;
