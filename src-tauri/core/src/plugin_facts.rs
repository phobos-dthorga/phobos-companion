//! Facts a plugin's report gives beside its answer, for a page of the Companion to draw in its own way (0.140.0,
//! `docs/plugin-abilities.md`, slice 7): notes for Home (`data.home`) and places and lines for the Atlas (`data.atlas`). **A plugin
//! says what is so, and never how it looks**: no markup, no colour, no button of its own.
//!
//! The kit's `plugins/facts.py` reads the same form, and its `fixtures/plugins/facts.json` holds both to the same answers.

use crate::plugin_file::{MAX_LINE, MAX_NAME, line, word};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// The pages a report may join, by its `surface` in `plugin.json`.
pub const HOME: &str = "home";
pub const ATLAS: &str = "atlas";

const MAX_NOTES: usize = 3;
const MAX_PLACES: usize = 2000;
const MAX_LINES: usize = 200;
const MAX_POINTS: usize = 500;
const MAX_TILE: i64 = i32::MAX as i64;

/// One note for Home.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Note {
    pub title: String,
    #[serde(default)]
    pub text: Option<String>,
    /// It needs the person before the rest.
    #[serde(default)]
    pub attention: bool,
    /// One of the plugin's own pages, by its name, which the note then opens (0.143.0).
    #[serde(default)]
    pub page: Option<String>,
}

/// How a thing is coloured, by what it means: the same words the kit's charts use.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    Accent,
    Observed,
    Comparison,
    Risk,
    Success,
    #[default]
    Neutral,
}

/// Where on the planet: a tile by its number, as the game's save has it, or longitude and latitude in degrees.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum At {
    Tile(i64),
    Degrees([f64; 2]),
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Place {
    pub title: String,
    #[serde(default)]
    pub kind: Option<String>,
    #[serde(default)]
    pub detail: Option<String>,
    #[serde(default)]
    pub role: Role,
    pub at: At,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Line {
    pub title: String,
    #[serde(default)]
    pub kind: Option<String>,
    #[serde(default)]
    pub role: Role,
    pub through: Vec<At>,
}

#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Atlas {
    #[serde(default)]
    pub places: Vec<Place>,
    #[serde(default)]
    pub lines: Vec<Line>,
}

/// A report's answer for one page, read strictly; what is wrong, in words.
fn given<T: DeserializeOwned>(data: &Value, surface: &str) -> Result<T, String> {
    let facts = data.get(surface).filter(|facts| !facts.is_null());
    let facts = facts.ok_or_else(|| format!("its report is for {surface}, and its answer has no data.{surface}"))?;
    if !named_parts(facts) {
        return Err(format!("its data.{surface} can't be used (a list stands where named parts belong)"));
    }
    serde_json::from_value(facts.clone()).map_err(|problem| format!("its data.{surface} can't be used ({problem})"))
}

/// Whether every note, place and line is an object: serde would take a list for one, its parts in order, and the kit doesn't.
fn named_parts(facts: &Value) -> bool {
    let each = |list: &Value| list.as_array().is_none_or(|all| all.iter().all(Value::is_object));
    match facts {
        Value::Object(parts) => parts.values().all(each),
        // Only Home's facts are a list, and each of its notes an object.
        Value::Array(_) => each(facts),
        _ => true,
    }
}

/// The notes a report gives for Home. None at all is an answer too: it takes its last ones away.
pub fn home(data: &Value) -> Result<Vec<Note>, String> {
    let notes: Vec<Note> = given(data, HOME)?;
    if notes.len() > MAX_NOTES {
        return Err(format!("it gives {} notes for Home, and may give {MAX_NOTES}", notes.len()));
    }
    for note in &notes {
        if !line(&note.title, MAX_NAME) || note.text.as_ref().is_some_and(|text| !line(text, MAX_LINE)) {
            return Err("a note for Home is a title and a text of one plain line each".into());
        }
        if note.page.as_ref().is_some_and(|page| !word(page)) {
            return Err("the page of a note for Home is the name of one of the plugin's own".into());
        }
    }
    Ok(notes)
}

/// The places and lines a report gives for the Atlas.
pub fn atlas(data: &Value) -> Result<Atlas, String> {
    if data.get(ATLAS).is_some_and(Value::is_array) {
        return Err("its data.atlas is a list, and needs places and lines by name".into());
    }
    let facts: Atlas = given(data, ATLAS)?;
    if facts.places.len() > MAX_PLACES || facts.lines.len() > MAX_LINES {
        return Err(format!("it gives more than {MAX_PLACES} places or {MAX_LINES} lines for the Atlas"));
    }
    let named =
        |title: &str, kind: Option<&String>| line(title, MAX_NAME) && kind.is_none_or(|kind| line(kind, MAX_NAME));
    for place in &facts.places {
        let plain = named(&place.title, place.kind.as_ref())
            && place.detail.as_ref().is_none_or(|detail| line(detail, MAX_LINE));
        if !plain {
            return Err("a place for the Atlas has a title, a kind and a detail of one plain line each".into());
        }
        somewhere(place.at)?;
    }
    for drawn in &facts.lines {
        if !named(&drawn.title, drawn.kind.as_ref()) {
            return Err("a line for the Atlas has a title and a kind of one plain line each".into());
        }
        if !(2..=MAX_POINTS).contains(&drawn.through.len()) {
            return Err(format!("a line for the Atlas goes through from 2 to {MAX_POINTS} points"));
        }
        drawn.through.iter().copied().try_for_each(somewhere)?;
    }
    Ok(facts)
}

fn somewhere(at: At) -> Result<(), String> {
    let there = match at {
        At::Tile(tile) => (0..=MAX_TILE).contains(&tile),
        At::Degrees([longitude, latitude]) => longitude.abs() <= 180.0 && latitude.abs() <= 90.0,
    };
    if there { Ok(()) } else { Err(format!("{at:?} is no place on the Atlas")) }
}

#[cfg(test)]
#[path = "tests/plugin_facts.rs"]
mod tests;
