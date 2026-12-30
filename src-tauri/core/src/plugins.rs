//! Plugins (0.133.0, `docs/plugins.md`): groups of features a person can do without, so the Companion starts plain for a stranger
//! and full for someone who uses them. This first slice is the plugins that come with the program: data (`config/plugins.json`),
//! each switched by the person, or by default on where something on this PC shows it is used (the owner, 20 Nov 2026, of the
//! first such group: "Hidden unless switched on, or otherwise detected").
//!
//! **Off means off in the host too.** A plugin owns commands of the tool kit; while it is off they are taken out of the manifest
//! every press is checked against (`without`, called by `kit::read_manifest`), so the window can ask but nothing runs.
//!
//! The choices are kept in `features.json` in the program's own folder, written whole (`prefs`).

use crate::failure::Failure;
use crate::prefs;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

const FILE: &str = "features.json";
const KEY: &str = "plugins";
const VERSION: u64 = 1;
/// The one choice kept before plugins (0.37.0 to 0.132.0), and the plugin it became: read until that plugin is chosen again.
const OLD: (&str, &str) = ("agentFeatures", AGENT_SESSIONS);
const CENTRAL_VARIABLE: &str = "PHOBOS_SETTINGS";
const CENTRAL_FILE: &str = "settings.json";
const PLUGINS: &str = include_str!("../../../config/plugins.json");

pub const AGENT_SESSIONS: &str = "agent-sessions";

/// Where an agent program keeps its records of sessions (0.240.0): its name in `signs.programs`, the variable and the setting that
/// may name its folder, that folder in the person's own when neither does, and the folder inside it that fills as sessions run. Only
/// whether that folder holds anything is asked: nothing in it is opened, and its name is never shown.
const RECORDS: [(&str, &str, &str, &str, &str); 1] =
    [("claude-code", "CLAUDE_CONFIG_DIR", "claudeHomePath", ".claude", "projects")];

/// On where something shows it is used (found), always, or never.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Choice {
    Found,
    On,
    Off,
}

impl Choice {
    pub fn from_word(word: &str) -> Option<Choice> {
        match word {
            "found" => Some(Choice::Found),
            "on" => Some(Choice::On),
            "off" => Some(Choice::Off),
            _ => None,
        }
    }
}

/// One row of `config/plugins.json`; its description says what each field is for.
#[derive(Debug, Clone, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Plugin {
    pub id: String,
    pub name: String,
    /// How it stands until the person chooses: each plugin's own default (the owner, 3 Dec 2026: "plugin-by-plugin").
    pub starts: Choice,
    pub signs: Signs,
    pub pages: Vec<String>,
    pub commands: Vec<String>,
    pub games: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Signs {
    pub repository: Vec<String>,
    pub data: Vec<String>,
    /// Agent programs whose own records on this PC show they have worked here (0.240.0), by their names in `RECORDS`.
    #[serde(default)]
    pub programs: Vec<String>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct ListFile {
    version: u64,
    #[serde(rename = "description")]
    _description: String,
    plugins: Vec<Plugin>,
}

/// The plugins that come with the program, in the order Settings lists them.
pub fn all() -> &'static [Plugin] {
    static READ: OnceLock<Vec<Plugin>> = OnceLock::new();
    READ.get_or_init(|| {
        // The file is part of the program and a test reads it, so a fault in it never reaches a person.
        let file: ListFile = serde_json::from_str(PLUGINS).expect("config/plugins.json is not readable");
        assert_eq!(file.version, VERSION, "config/plugins.json is of another version");
        file.plugins
    })
}

/// Where on this PC a plugin's signs are looked for.
#[derive(Debug, Clone, Default)]
pub struct Looked {
    pub data: PathBuf,
    pub repositories: Vec<PathBuf>,
    pub games: Vec<String>,
    /// Each agent program's folder of records on this PC; none in a test, unless it says so.
    pub records: Vec<(String, PathBuf)>,
}

/// Every agent program's folder of records, free of the environment for its tests.
fn records(
    variable: impl Fn(&str) -> Option<PathBuf>,
    setting: impl Fn(&str) -> Option<PathBuf>,
) -> Vec<(String, PathBuf)> {
    let home = variable("USERPROFILE").or_else(|| variable("HOME"));
    RECORDS
        .iter()
        .filter_map(|(program, named, set, own, inside)| {
            let folder =
                variable(named).or_else(|| setting(set)).or_else(|| home.as_ref().map(|home| home.join(own)))?;
            Some(((*program).to_owned(), folder.join(inside)))
        })
        .collect()
}

impl Looked {
    /// The person's own: the games list's repositories and games; nothing when the list can't be read.
    pub fn here(data: &Path) -> Looked {
        Looked {
            data: data.to_path_buf(),
            repositories: crate::games::listed_repository_paths().unwrap_or_default(),
            games: crate::games::load().ok().flatten().unwrap_or_default().into_iter().map(|game| game.id).collect(),
            records: records(
                |name| env::var_os(name).filter(|value| !value.is_empty()).map(PathBuf::from),
                |key| central_value(key, data).map(PathBuf::from),
            ),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum SignKind {
    Repository,
    Data,
    Game,
    Program,
}

/// One thing that showed a plugin is used: what it is, and the repository it is in, when it is in one.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Sign {
    pub kind: SignKind,
    pub what: String,
    pub repository: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Status {
    pub id: String,
    pub choice: Choice,
    /// Whether it is on, from the choice and what was found.
    pub on: bool,
    pub signs: Vec<Sign>,
}

/// What shows a plugin is used: in each repository (by its folder), in the program's own folder, in an agent program's
/// records, on the list.
pub fn signs(plugin: &Plugin, looked: &Looked) -> Vec<Sign> {
    let mut found = Vec::new();
    for repository in &looked.repositories {
        let name = repository.file_name().map(|n| n.to_string_lossy().into_owned());
        for what in &plugin.signs.repository {
            if repository.join(what).exists() {
                found.push(Sign { kind: SignKind::Repository, what: what.clone(), repository: name.clone() });
            }
        }
    }
    for what in &plugin.signs.data {
        if has_anything(&looked.data.join(what)) {
            found.push(Sign { kind: SignKind::Data, what: what.clone(), repository: None });
        }
    }
    for what in &plugin.signs.programs {
        if looked.records.iter().any(|(program, folder)| program == what && has_anything(folder)) {
            found.push(Sign { kind: SignKind::Program, what: what.clone(), repository: None });
        }
    }
    for game in plugin.games.iter().filter(|game| looked.games.contains(game)) {
        found.push(Sign { kind: SignKind::Game, what: game.clone(), repository: None });
    }
    found
}

fn has_anything(folder: &Path) -> bool {
    fs::read_dir(folder).map(|mut entries| entries.next().is_some()).unwrap_or(false)
}

/// What the kit's central settings file says for a setting (phobos-modkit `paths.py`): the file its variable names, else
/// `settings.json` in this person's folder. None when it says nothing, or can't be read.
pub fn central_value(key: &str, data: &Path) -> Option<String> {
    let central = env::var_os(CENTRAL_VARIABLE).map_or_else(|| data.join(CENTRAL_FILE), PathBuf::from);
    let value = prefs::read_json(&central).ok().flatten()?;
    value[key].as_str().filter(|text| !text.is_empty()).map(str::to_owned)
}

/// The choices kept in the program's folder; none when none are kept, or the file can't be read (said nowhere: each plugin's own
/// start is a safe answer, and the next choice writes the file whole).
fn kept(data: &Path) -> Map<String, Value> {
    match prefs::read_json(&data.join(FILE)) {
        Ok(Some(Value::Object(map))) => map,
        _ => Map::new(),
    }
}

/// The person's choice for a plugin, or how it starts.
fn chosen(plugin: &Plugin, kept: &Map<String, Value>) -> Choice {
    let word = |value: Option<&Value>| value.and_then(Value::as_str).and_then(Choice::from_word);
    word(kept.get(KEY).and_then(|plugins| plugins.get(&plugin.id)))
        .or_else(|| if plugin.id == OLD.1 { word(kept.get(OLD.0)) } else { None })
        .unwrap_or(plugin.starts)
}

fn status_of(plugin: &Plugin, kept: &Map<String, Value>, looked: &Looked) -> Status {
    let choice = chosen(plugin, kept);
    let signs = signs(plugin, looked);
    let on = match choice {
        Choice::On => true,
        Choice::Off => false,
        Choice::Found => !signs.is_empty(),
    };
    Status { id: plugin.id.clone(), choice, on, signs }
}

/// Every plugin, whether it is on, and why.
pub fn status(looked: &Looked) -> Vec<Status> {
    let kept = kept(&looked.data);
    all().iter().map(|plugin| status_of(plugin, &kept, looked)).collect()
}

/// Keeps the person's choice for one plugin, refusing a plugin or a word there is none of.
pub fn choose(looked: &Looked, id: &str, word: &str) -> Result<Vec<Status>, Failure> {
    if !all().iter().any(|plugin| plugin.id == id) {
        return Err(Failure::refused(format!("there is no plugin \"{id}\"")));
    }
    if Choice::from_word(word).is_none() {
        return Err(Failure::refused(format!("\"{word}\" is not a choice: found, on or off")));
    }
    let mut kept = kept(&looked.data);
    let mut choices = match kept.remove(KEY) {
        Some(Value::Object(map)) => map,
        _ => Map::new(),
    };
    choices.insert(id.to_owned(), json!(word));
    if id == OLD.1 {
        kept.remove(OLD.0);
    }
    kept.insert("version".into(), json!(VERSION));
    kept.insert(KEY.into(), Value::Object(choices));
    prefs::write_json(&looked.data.join(FILE), &Value::Object(kept))?;
    Ok(status(looked))
}

/// The plugins that are off now; none before the program has said where its folder is, as in a test.
pub fn off_now() -> Vec<&'static Plugin> {
    let Some(installed) = crate::installed() else { return Vec::new() };
    let standing = status(&Looked::here(&installed.data));
    all().iter().filter(|plugin| standing.iter().any(|s| s.id == plugin.id && !s.on)).collect()
}

/// Whether a plugin is on now: for what the program does by itself, with no press to check.
pub fn is_on(id: &str) -> bool {
    !off_now().iter().any(|plugin| plugin.id == id)
}

/// Where a manifest names the commands taken out of it, each with the plugin that owns it.
const TAKEN: &str = "off";

/// The manifest without the commands of plugins that are off: every check of a press reads it, so none of them can run. It keeps
/// their names, so a refusal can say which plugin to switch on.
pub fn without(mut manifest: Value, off: &[&Plugin]) -> Value {
    if off.is_empty() {
        return manifest;
    }
    let mut taken = Map::new();
    if let Some(commands) = manifest["data"]["commands"].as_array_mut() {
        commands.retain(|command| {
            let name = command["name"].as_str().unwrap_or_default();
            let game = command["game"].as_str();
            let owner = off.iter().find(|plugin| {
                plugin.commands.iter().any(|owned| owned == name)
                    || game.is_some_and(|game| plugin.games.iter().any(|owned| owned == game))
            });
            if let Some(plugin) = owner {
                taken.insert(name.to_owned(), json!(plugin.name));
            }
            owner.is_none()
        });
        manifest["data"][TAKEN] = Value::Object(taken);
    }
    manifest
}

/// Why a command is not in the manifest, when a plugin that is off owns it.
pub fn why_missing(manifest: &Value, command: &str) -> Option<String> {
    manifest["data"][TAKEN][command]
        .as_str()
        .map(|plugin| format!("{command} belongs to the plugin {plugin}, which is off (Settings, Plugins)"))
}

#[cfg(test)]
#[path = "tests/plugins.rs"]
mod tests;
