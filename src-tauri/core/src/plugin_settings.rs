//! A plugin's own settings (0.140.0, `docs/plugin-abilities.md`, slice 7): `plugin.json` lists them, the Companion draws, checks and
//! keeps them, and the plugin's tools and pages are told how they stand. A plugin never draws its own settings page, so they all look
//! and work alike, by keyboard too.
//!
//! **None of them is a place for a password**: they are kept as plain text, and every tool of the plugin is told all of them.
//!
//! The kit's `plugins/form.py` follows the same rules, and its `fixtures/plugins/manifests.json` holds both to the same answers.

use crate::plugin_file::{MAX_LINE, MAX_NAME, line, word};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

const MAX_SETTINGS: usize = 24;
const MAX_CHOICES: usize = 12;
const MAX_UNIT: usize = 16;
const MAX_NUMBER: i64 = 1_000_000_000;
/// As long as Windows lets a path be, where a person has allowed long ones; far past any they pick.
const MAX_FOLDER: usize = 4096;

/// One setting, as `plugin.json` lists it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase", deny_unknown_fields)]
pub enum Setting {
    Switch {
        name: String,
        title: String,
        #[serde(default)]
        help: Option<String>,
        default: bool,
    },
    Choice {
        name: String,
        title: String,
        #[serde(default)]
        help: Option<String>,
        default: String,
        choices: Vec<Choice>,
    },
    Number {
        name: String,
        title: String,
        #[serde(default)]
        help: Option<String>,
        default: i64,
        least: i64,
        most: i64,
        #[serde(default)]
        unit: Option<String>,
    },
    Text {
        name: String,
        title: String,
        #[serde(default)]
        help: Option<String>,
        default: String,
    },
    /// None until the person picks one.
    Folder {
        name: String,
        title: String,
        #[serde(default)]
        help: Option<String>,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Choice {
    pub name: String,
    pub title: String,
}

/// One setting as it stands, for the window.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Shown {
    #[serde(flatten)]
    pub setting: Setting,
    pub value: Value,
    /// The person chose it, rather than its default standing.
    pub chosen: bool,
}

/// What a person chose, by the setting's name.
pub type Chosen = BTreeMap<String, Value>;

impl Setting {
    pub fn name(&self) -> &str {
        match self {
            Self::Switch { name, .. }
            | Self::Choice { name, .. }
            | Self::Number { name, .. }
            | Self::Text { name, .. }
            | Self::Folder { name, .. } => name,
        }
    }

    /// Its title, and its line of help when it has one.
    fn words(&self) -> (&str, Option<&str>) {
        match self {
            Self::Switch { title, help, .. }
            | Self::Choice { title, help, .. }
            | Self::Number { title, help, .. }
            | Self::Text { title, help, .. }
            | Self::Folder { title, help, .. } => (title, help.as_deref()),
        }
    }

    fn default(&self) -> Value {
        match self {
            Self::Switch { default, .. } => json!(default),
            Self::Number { default, .. } => json!(default),
            Self::Choice { default, .. } | Self::Text { default, .. } => json!(default),
            Self::Folder { .. } => Value::Null,
        }
    }

    /// Whether it may be this value.
    pub fn fits(&self, value: &Value) -> bool {
        match self {
            Self::Switch { .. } => value.is_boolean(),
            Self::Number { least, most, .. } => value.as_i64().is_some_and(|value| (*least..=*most).contains(&value)),
            Self::Choice { choices, .. } => choices.iter().any(|choice| value == &choice.name),
            Self::Text { .. } => value.as_str().is_some_and(|text| text.is_empty() || line(text, MAX_LINE)),
            Self::Folder { .. } => {
                value.as_str().is_some_and(|text| line(text, MAX_FOLDER) && Path::new(text).is_absolute())
            }
        }
    }
}

/// What is wrong with a plugin's list of settings, in words.
pub(crate) fn check(settings: &[Setting]) -> Result<(), String> {
    if settings.len() > MAX_SETTINGS {
        return Err(format!("it has {} settings; a plugin has at most {MAX_SETTINGS}", settings.len()));
    }
    let mut seen = BTreeSet::new();
    for setting in settings {
        let name = setting.name();
        if !word(name) || !seen.insert(name) {
            return Err(format!("its setting {name:?} has a name it may not, or one used twice"));
        }
        let (title, help) = setting.words();
        if !line(title, MAX_NAME) || help.is_some_and(|help| !line(help, MAX_LINE)) {
            return Err(format!("its setting {name} needs a title, and its help if it has one, of one plain line"));
        }
        check_kind(setting)?;
        if !matches!(setting, Setting::Folder { .. }) && !setting.fits(&setting.default()) {
            return Err(format!("its setting {name} has a default it may not be"));
        }
    }
    Ok(())
}

fn check_kind(setting: &Setting) -> Result<(), String> {
    let name = setting.name();
    match setting {
        Setting::Choice { choices, .. } => {
            let named: BTreeSet<&String> = choices.iter().map(|choice| &choice.name).collect();
            let plain = |choice: &Choice| word(&choice.name) && line(&choice.title, MAX_NAME);
            let own = named.len() == choices.len();
            if !own || !(2..=MAX_CHOICES).contains(&choices.len()) || !choices.iter().all(plain) {
                return Err(format!(
                    "its setting {name} needs from 2 to {MAX_CHOICES} choices, each with its own name"
                ));
            }
        }
        Setting::Number { least, most, unit, .. } => {
            let within = |limit: i64| (-MAX_NUMBER..=MAX_NUMBER).contains(&limit);
            if !within(*least) || !within(*most) || least >= most {
                return Err(format!("its setting {name} needs a least below its most, up to {MAX_NUMBER}"));
            }
            if unit.as_ref().is_some_and(|unit| !line(unit, MAX_UNIT)) {
                return Err(format!("the unit of its setting {name} is not a plain word"));
            }
        }
        _ => {}
    }
    Ok(())
}

/// How each setting stands: what was chosen, or its default where nothing was, or where this version may not be what was.
pub fn standing(settings: &[Setting], chosen: &Chosen) -> Vec<Shown> {
    let shown = |setting: &Setting| {
        let kept = chosen.get(setting.name()).filter(|value| setting.fits(value));
        Shown {
            value: kept.cloned().unwrap_or_else(|| setting.default()),
            chosen: kept.is_some(),
            setting: setting.clone(),
        }
    };
    settings.iter().map(shown).collect()
}

/// The same by name, as a plugin's tools are told.
pub fn told(settings: &[Setting], chosen: &Chosen) -> Value {
    standing(settings, chosen).into_iter().map(|shown| (shown.setting.name().to_owned(), shown.value)).collect()
}

/// Keeps one choice, or with none goes back to the default; what is wrong, in words.
pub fn choose(settings: &[Setting], chosen: &mut Chosen, name: &str, value: Option<Value>) -> Result<(), String> {
    let setting = settings.iter().find(|setting| setting.name() == name).ok_or("it has no such setting")?;
    match value {
        None => chosen.remove(name),
        Some(value) if setting.fits(&value) => chosen.insert(name.to_owned(), value),
        Some(_) => return Err(format!("\"{}\" can't be that", setting.words().0)),
    };
    Ok(())
}

#[cfg(test)]
#[path = "tests/plugin_settings.rs"]
mod tests;
