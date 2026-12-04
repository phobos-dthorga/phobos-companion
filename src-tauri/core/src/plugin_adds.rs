//! What the plugins that are on add as data (0.141.0, `docs/plugin-abilities.md`, slice 8): charts listed on Reports, languages, and
//! where games keep their files (`plugin_data` reads each). **Nothing here runs anything of a plugin's**: the tool kit works a chart
//! out, the window shows the words, and the pages that read a game's files are told where to look.

use crate::plugin_data::{self, CHARTS, Charts, GAMES, GameDetails, Part, PlaceKind, WORDS, Words};
use crate::plugin_file::{self, Manifest};
use crate::plugin_store::{Held, Store};
use crate::plugin_tools::BETWEEN;
use crate::{games::GamePlaces, prefs};
use serde::Serialize;
use serde_json::{Value, json};
use std::fs;
use std::path::{Path, PathBuf};

use crate::failure::Failure;

/// What a chart's name begins with, after its plugin's id: no command's does, so the two are never taken for each other.
pub const WORKED_OUT: char = '=';
const LANGUAGE: &str = "language.json";

/// Whether a report's command is a plugin's chart, worked out by the tool kit, and no program of the plugin's.
pub fn is_chart(tool: &str) -> bool {
    crate::plugin_tools::named(tool).is_some_and(|(_, own)| own.starts_with(WORKED_OUT))
}

/// One chart of a plugin that is on, ready to be worked out.
#[derive(Debug, Clone, PartialEq)]
pub struct Chart {
    pub file: PathBuf,
    pub charts: Charts,
}

/// A language a plugin that is on brings.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Language {
    /// Which plugin, and which file of it: what is chosen.
    pub plugin: String,
    pub file: String,
    pub plugin_name: String,
    /// Whether somebody the Companion trusts signed it. The window keeps the words that keep a person safe in English otherwise.
    pub signed: bool,
    #[serde(flatten)]
    pub words: Words,
}

/// The language chosen; none for the Companion's own English.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, serde::Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Choice {
    pub plugin: String,
    pub file: String,
}

/// A chart's command in the tool kit's manifest, by the name of its file.
fn name_of(manifest: &Manifest, path: &str) -> String {
    let own = path.trim_start_matches(CHARTS).trim_end_matches(".json");
    format!("{}{BETWEEN}{WORKED_OUT}{own}", manifest.id)
}

/// A chart as the Reports page lists any question.
fn described(manifest: &Manifest, path: &str, charts: &Charts) -> Value {
    json!({
        "name": name_of(manifest, path),
        "summary": charts.question,
        "game": charts.game,
        "plugin": manifest.name,
        "works_out": true,
        "reports": [{
            "name": null, "effect": plugin_file::READS, "question": charts.question, "surface": null, "waits": null,
            "scope": charts.game.is_none().then_some(plugin_file::MACHINE), "options": [],
        }],
    })
}

/// Every file in one folder of a plugin's data, as its list has it, read and checked again.
fn parts(held: &Held, folder: &str) -> Vec<(String, Part)> {
    let mut found = Vec::new();
    for file in held.manifest.files_in(folder) {
        let content = fs::read(held.folder.join(&file.path)).unwrap_or_default();
        if plugin_file::sha256(&content) == file.sha256
            && let Some(Ok(part)) = plugin_data::read(&file.path, &content)
        {
            found.push((file.path.clone(), part));
        }
    }
    found
}

/// A plugin's charts, as commands of the tool kit's manifest.
pub(crate) fn charts_of(held: &Held) -> Vec<Value> {
    let described = |(path, part): &(String, Part)| match part {
        Part::Charts(charts) => Some(described(&held.manifest, path, charts)),
        _ => None,
    };
    parts(held, CHARTS).iter().filter_map(described).collect()
}

impl Store {
    /// The same of each plugin that is on.
    fn parts(&self, folder: &str) -> Vec<(Held, String, Part)> {
        let of = |(_, held): (_, Held)| {
            let found = parts(&held, folder);
            found.into_iter().map(move |(path, part)| (held.clone(), path, part))
        };
        self.working().into_iter().flat_map(of).collect()
    }

    /// The chart a report's command names.
    pub fn chart(&self, tool: &str) -> Result<Chart, Failure> {
        let named = |(held, path, part): (Held, String, Part)| match part {
            Part::Charts(charts) if name_of(&held.manifest, &path) == tool => {
                Some(Chart { file: held.folder.join(&path), charts })
            }
            _ => None,
        };
        self.parts(CHARTS)
            .into_iter()
            .find_map(named)
            .ok_or_else(|| Failure::refused(format!("{tool}: its plugin is not on, or has no such chart")))
    }

    /// Every language a plugin that is on brings, with all its words.
    pub fn languages(&self) -> Vec<Language> {
        let language = |(held, file, part): (Held, String, Part)| match part {
            Part::Words(words) => Some(Language {
                plugin: held.manifest.id.clone(),
                file,
                plugin_name: held.manifest.name.clone(),
                signed: held.signer.is_some(),
                words,
            }),
            _ => None,
        };
        self.parts(WORDS).into_iter().filter_map(language).collect()
    }

    /// What plugins know of a game on the list: by Steam's own number for it, or by its id where either side has none.
    fn details(&self, id: &str, game: &GamePlaces) -> Vec<GameDetails> {
        let its = |details: &GameDetails| match (details.steam_app_id, game.steam_app_id) {
            (Some(theirs), Some(own)) => theirs == own,
            _ => details.id == id,
        };
        self.every_detail().into_iter().filter(its).collect()
    }

    fn every_detail(&self) -> Vec<GameDetails> {
        let details = |(_, _, part)| match part {
            Part::Game(details) => Some(details),
            _ => None,
        };
        self.parts(GAMES).into_iter().filter_map(details).collect()
    }

    /// The same as the tool kit takes it, for these kinds: `saves=locallow:Maker/Game/Saves`. **Only for what reads**: the person's own
    /// list comes first, and nothing is written where a plugin says.
    pub fn known_places(&self, id: &str, game: &GamePlaces, kinds: &[PlaceKind]) -> Vec<String> {
        let places = self.details(id, game).into_iter().flat_map(|details| details.places);
        places
            .filter(|(kind, _)| kinds.contains(kind))
            .map(|(kind, place)| format!("{}={}", kind.name(), place.said()))
            .collect()
    }

    /// Where each game a plugin knows keeps its data, by Steam's number for it, as Add a game offers it: `294100=locallow:Maker/Game`.
    pub fn known_data(&self) -> Vec<String> {
        let data = |details: GameDetails| {
            let app = details.steam_app_id?;
            details.places.get(&PlaceKind::Data).map(|place| format!("{app}={}", place.said()))
        };
        self.every_detail().into_iter().filter_map(data).collect()
    }
}

// ---------------------------------------------------------------- the language chosen

/// The language chosen, by its plugin and file; none for English, or for a file that can't be read.
pub fn chosen(data: &Path) -> Option<Choice> {
    let value = prefs::read_json(&data.join(LANGUAGE)).ok()??;
    serde_json::from_value(value).ok()
}

/// Keeps the language chosen, or with none goes back to English. Only one a plugin that is on brings.
pub fn choose(store: &Store, data: &Path, choice: Option<&Choice>) -> Result<(), Failure> {
    let Some(choice) = choice else {
        return match fs::remove_file(data.join(LANGUAGE)) {
            Err(problem) if problem.kind() != std::io::ErrorKind::NotFound => {
                Err(Failure::refused(format!("{LANGUAGE}: {problem}")))
            }
            _ => Ok(()),
        };
    };
    if !store.languages().iter().any(|language| is(language, choice)) {
        return Err(Failure::refused("no plugin that is on brings that language"));
    }
    prefs::write_json(&data.join(LANGUAGE), &json!(choice))
}

fn is(language: &Language, choice: &Choice) -> bool {
    language.plugin == choice.plugin && language.file == choice.file
}

/// The words the window opens in; none for English, and for a language whose plugin is off or gone.
pub fn in_use(store: &Store, data: &Path) -> Option<Language> {
    let choice = chosen(data)?;
    store.languages().into_iter().find(|language| is(language, &choice))
}

#[cfg(test)]
#[path = "tests/plugin_adds.rs"]
mod tests;
