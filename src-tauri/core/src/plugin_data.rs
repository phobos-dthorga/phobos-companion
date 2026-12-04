//! The parts of a plugin that run nothing and are read as data (0.141.0, `docs/plugin-abilities.md`, slice 8): sums and charts worked
//! out from a report of the tool kit's (`charts/`), the Companion's words in another language (`words/`), and where a game keeps its
//! files (`games/`). **Each is checked whole before it is used for anything**, and none of them can name a program, an address or a
//! full path on this PC.
//!
//! The kit's `plugins/parts.py` reads the same forms, and its `fixtures/plugins/parts.json` holds both to the same answers. The kit
//! works a chart out (`plugins chart`); this side only says what it is and where it is listed.

use crate::games;
use crate::plugin_facts::Role;
use crate::plugin_file::{MAX_LINE, MAX_NAME, device, hides, line, word};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;
use std::ops::RangeInclusive;

pub const CHARTS: &str = "charts/";
pub const WORDS: &str = "words/";
pub const GAMES: &str = "games/";
/// The folders of such parts.
pub const FOLDERS: [&str; 3] = [CHARTS, WORDS, GAMES];
pub const MAX_OF_A_KIND: usize = 32;
const MAX_PART: u64 = 64 * 1024;
const MAX_WORDS: u64 = 2 * 1024 * 1024;

const MAX_COLUMNS: usize = 16;
const MAX_SUMS: usize = 32;
const MAX_CHARTS: usize = 8;
const MAX_SHOWN: usize = 8;
const MAX_FIRST: u32 = 100;
const MAX_HEADING: usize = 100;
const MAX_UNIT: usize = 16;
const MAX_TIMES: f64 = 1e9;

const MAX_MESSAGES: usize = 10_000;
const MAX_MESSAGE: usize = 4_000;
const MAX_KEY: usize = 80;

const MAX_STEPS: usize = 8;
const MAX_STEP: usize = 80;
const MAX_PLACE: usize = 240;
const LOGS: [&str; 2] = [".log", ".txt"];

// ---------------------------------------------------------------- sums and charts

/// One question answered by working out a table of a report there is.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Charts {
    pub question: String,
    /// The game it is for, by its id on the games list; none for this PC as a whole.
    #[serde(default)]
    pub game: Option<String>,
    pub reads: Reads,
    /// The heading its table stands under; the first that has the columns when left out.
    #[serde(default)]
    pub table: Option<String>,
    /// The heading of the column that says what each row is.
    pub label: String,
    pub columns: Vec<Column>,
    #[serde(default)]
    pub sums: Vec<Sum>,
    /// What the rows are sorted by, the largest first; as the report has them when left out.
    #[serde(default)]
    pub by: Option<String>,
    #[serde(default)]
    pub first: Option<u32>,
    /// The rows the other way round, for a report that lists the newest first.
    #[serde(default)]
    pub backwards: bool,
    pub charts: Vec<Drawn>,
}

/// The report of the tool kit's it is worked out from.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Reads {
    pub command: String,
    #[serde(default)]
    pub report: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Column {
    pub name: String,
    pub heading: String,
}

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Sum {
    pub name: String,
    pub title: String,
    #[serde(default)]
    pub unit: Option<String>,
    #[serde(rename = "do")]
    pub does: Does,
    pub of: Vec<String>,
    #[serde(default)]
    pub times: Option<f64>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Does {
    Add,
    Subtract,
    Multiply,
    Divide,
    Scale,
    /// The whole column's, on every row, so a share can be worked out.
    Total,
}

impl Does {
    /// How many columns or sums it may be of.
    fn of(self) -> RangeInclusive<usize> {
        match self {
            Self::Add | Self::Multiply => 2..=8,
            Self::Subtract | Self::Divide => 2..=2,
            Self::Scale | Self::Total => 1..=1,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Drawn {
    pub title: String,
    /// Read aloud in the chart's place.
    pub description: String,
    pub kind: Kind,
    #[serde(default)]
    pub stacked: bool,
    #[serde(default)]
    pub unit: Option<String>,
    pub shows: Vec<Shown>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Bar,
    Line,
    Area,
}

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Shown {
    pub of: String,
    pub title: String,
    #[serde(default)]
    pub role: Option<Role>,
}

fn check_charts(charts: &Charts) -> Result<(), String> {
    if !line(&charts.question, MAX_LINE) {
        return Err("it asks no plain question".into());
    }
    if charts.game.as_deref().is_some_and(|game| !games::valid_id(game)) {
        return Err("it is for a game with no id there can be".into());
    }
    if [Some(&charts.reads.command), charts.reads.report.as_ref()].into_iter().flatten().any(|name| !word(name)) {
        return Err(
            "reads names the command and, if it has one, the report of the tool kit it is worked out from".into()
        );
    }
    if charts.table.as_ref().is_some_and(|table| !line(table, MAX_LINE)) {
        return Err("table is the heading its table stands under, or left out".into());
    }
    if !line(&charts.label, MAX_HEADING) {
        return Err("label is the heading of the column that says what each row is".into());
    }
    let names = check_sums(charts)?;
    if charts.by.as_ref().is_some_and(|by| !names.contains(&by.as_str())) {
        return Err("by is none of its columns or sums".into());
    }
    if charts.first.is_some_and(|first| !(1..=MAX_FIRST).contains(&first)) {
        return Err(format!("first is how many rows it keeps, from 1 to {MAX_FIRST}"));
    }
    if !(1..=MAX_CHARTS).contains(&charts.charts.len()) {
        return Err(format!("it draws from 1 to {MAX_CHARTS} charts"));
    }
    charts.charts.iter().try_for_each(|drawn| check_drawn(drawn, &names))
}

/// Its columns and then its sums, each of only what stands before it, so no sum can wait for itself; all their names.
fn check_sums(charts: &Charts) -> Result<Vec<&str>, String> {
    let mut names: Vec<&str> = Vec::new();
    if !(1..=MAX_COLUMNS).contains(&charts.columns.len()) || charts.sums.len() > MAX_SUMS {
        return Err(format!("it takes from 1 to {MAX_COLUMNS} columns of the table, and has at most {MAX_SUMS} sums"));
    }
    for column in &charts.columns {
        if !word(&column.name) || names.contains(&column.name.as_str()) || !line(&column.heading, MAX_HEADING) {
            return Err("a column has a name of its own, and its heading in the report's table".into());
        }
        names.push(&column.name);
    }
    for sum in &charts.sums {
        let known = sum.of.iter().all(|name| names.contains(&name.as_str()));
        if !known || !sum.does.of().contains(&sum.of.len()) {
            return Err(format!("a sum that does {:?} is of columns or sums that stand before it", sum.does));
        }
        let times = match (sum.does, sum.times) {
            (Does::Scale | Does::Divide, Some(times)) => times != 0.0 && times.abs() <= MAX_TIMES,
            (Does::Scale, None) | (_, Some(_)) => false,
            (_, None) => true,
        };
        if !times {
            return Err("times is a number other than 0 for a sum that does scale, which needs it, or divide".into());
        }
        if !word(&sum.name)
            || names.contains(&sum.name.as_str())
            || !line(&sum.title, MAX_NAME)
            || !short(sum.unit.as_ref())
        {
            return Err("a sum has a name of its own, a title of one plain line and a short unit if any".into());
        }
        names.push(&sum.name);
    }
    Ok(names)
}

fn short(unit: Option<&String>) -> bool {
    unit.is_none_or(|unit| line(unit, MAX_UNIT))
}

fn check_drawn(drawn: &Drawn, names: &[&str]) -> Result<(), String> {
    if !line(&drawn.title, MAX_NAME) || !line(&drawn.description, MAX_LINE) || !short(drawn.unit.as_ref()) {
        return Err("a chart needs a title and a description of one plain line each, and a short unit if any".into());
    }
    if !(1..=MAX_SHOWN).contains(&drawn.shows.len()) {
        return Err(format!("a chart shows from 1 to {MAX_SHOWN} of its columns or sums"));
    }
    if drawn.shows.iter().any(|shown| !names.contains(&shown.of.as_str()) || !line(&shown.title, MAX_NAME)) {
        return Err("a chart shows its own columns or sums, each with a title of one plain line".into());
    }
    Ok(())
}

// ---------------------------------------------------------------- words

/// The Companion's words in another language. The window looks at each message's whole form beside English before it shows it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Words {
    pub locale: String,
    /// The language's name, as its own speakers write it.
    pub name: String,
    pub messages: BTreeMap<String, String>,
}

/// A language's short name, such as `de` or `pt-BR`.
pub fn valid_locale(locale: &str) -> bool {
    let mut parts = locale.split('-');
    let language = parts.next().unwrap_or_default();
    let rest: Vec<&str> = parts.collect();
    (2..=3).contains(&language.len())
        && language.bytes().all(|b| b.is_ascii_lowercase())
        && rest.len() <= 3
        && rest.iter().all(|part| (2..=8).contains(&part.len()) && part.bytes().all(|b| b.is_ascii_alphanumeric()))
}

fn check_words(words: &Words) -> Result<(), String> {
    if !valid_locale(&words.locale) {
        return Err("its locale is no language's short name, such as de or pt-BR".into());
    }
    if !line(&words.name, MAX_NAME) {
        return Err("it doesn't say the language's name, as its own speakers write it".into());
    }
    if !(1..=MAX_MESSAGES).contains(&words.messages.len()) {
        return Err(format!("it has no messages, or more than {MAX_MESSAGES}"));
    }
    for (key, text) in &words.messages {
        let named = key.len() <= MAX_KEY
            && key.starts_with(|c: char| c.is_ascii_lowercase())
            && key.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
        if !named {
            return Err(format!("{:?} is no message's name", crate::checks::one_line(key)));
        }
        if text.trim().is_empty() || text.chars().count() > MAX_MESSAGE || text.chars().any(unseen) {
            return Err(format!("its message {key} is empty, too long, or holds something that can't be seen"));
        }
    }
    Ok(())
}

/// What no message may hold. It may break its lines, and join or part letters and say which way they run, as some scripts need.
fn unseen(c: char) -> bool {
    hides(c) && !matches!(c, '\n' | '\u{200C}'..='\u{200F}')
}

// ---------------------------------------------------------------- where a game keeps its files

/// What a plugin knows of a game. Only ever read from: nothing writes where a plugin says.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GameDetails {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub steam_app_id: Option<u32>,
    pub places: BTreeMap<PlaceKind, Place>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PlaceKind {
    Data,
    Saves,
    Screenshots,
    Log,
}

impl PlaceKind {
    /// As the games list and the tool kit name it.
    pub fn name(self) -> &'static str {
        match self {
            Self::Data => "data",
            Self::Saves => "saves",
            Self::Screenshots => "screenshots",
            Self::Log => "log",
        }
    }
}

/// A folder, or a log's file, said the same on every PC: a home every PC has, and the path inside it.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Place {
    #[serde(rename = "in")]
    pub home: Home,
    pub path: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Home {
    Locallow,
    Local,
    Roaming,
    Documents,
    SavedGames,
    /// The person's own folder.
    Home,
    /// The game's own.
    Install,
}

impl Place {
    /// As the tool kit takes it: `locallow:Maker/Game`.
    pub fn said(&self) -> String {
        let home = match self.home {
            Home::Locallow => "locallow",
            Home::Local => "local",
            Home::Roaming => "roaming",
            Home::Documents => "documents",
            Home::SavedGames => "saved-games",
            Home::Home => "home",
            Home::Install => "install",
        };
        format!("{home}:{}", self.path)
    }
}

fn check_game(game: &GameDetails) -> Result<(), String> {
    if !games::valid_id(&game.id) {
        return Err("its id is none a game can have".into());
    }
    if !line(&game.name, MAX_NAME) {
        return Err("it doesn't say the game's name, as Steam shows it".into());
    }
    if game.steam_app_id == Some(0) {
        return Err("its Steam app ID is not one".into());
    }
    if game.places.is_empty() {
        return Err("it names no place where the game keeps anything".into());
    }
    for (kind, place) in &game.places {
        let path = place.path.to_lowercase();
        if !plain_place(&place.path) {
            return Err(format!(
                "the place of its {} is not plain folder names with / between them, such as Maker/Game",
                kind.name()
            ));
        }
        if *kind == PlaceKind::Log && !LOGS.iter().any(|ending| path.ends_with(ending)) {
            return Err("the place of its log is no log; that is a file ending .log or .txt".into());
        }
    }
    Ok(())
}

/// Folder names one inside another, as a game may write them: spaces and any letters, and never a step up or a hidden folder.
fn plain_place(path: &str) -> bool {
    let steps: Vec<&str> = path.split('/').collect();
    let plain = |step: &&str| {
        (1..=MAX_STEP).contains(&step.chars().count())
            && !step.starts_with([' ', '.'])
            && !step.ends_with([' ', '.'])
            && !step.contains(['<', '>', ':', '"', '\\', '|', '?', '*'])
            && !step.chars().any(hides)
            && !device(step)
    };
    path.chars().count() <= MAX_PLACE && steps.len() <= MAX_STEPS && steps.iter().all(plain)
}

// ---------------------------------------------------------------- reading one

/// One such part of a plugin.
#[derive(Debug, Clone, PartialEq)]
pub enum Part {
    Charts(Charts),
    Words(Words),
    Game(GameDetails),
}

/// Reads one such file strictly, by the folder it is in; none for a file that is no such part.
pub fn read(path: &str, content: &[u8]) -> Option<Result<Part, String>> {
    let folder = FOLDERS.into_iter().find(|folder| path.starts_with(folder))?;
    let most = if folder == WORDS { MAX_WORDS } else { MAX_PART };
    if content.len() as u64 > most {
        return Some(Err(format!("{path} is larger than such a file may be")));
    }
    let part = match folder {
        CHARTS => given(content).and_then(|charts| check_charts(&charts).map(|()| Part::Charts(charts))),
        WORDS => given(content).and_then(|words| check_words(&words).map(|()| Part::Words(words))),
        _ => given(content).and_then(|game| check_game(&game).map(|()| Part::Game(game))),
    };
    Some(part.map_err(|why| format!("its {path} can't be used: {why}")))
}

fn given<T: DeserializeOwned>(content: &[u8]) -> Result<T, String> {
    let value: Value = serde_json::from_slice(content).map_err(|problem| format!("it can't be read ({problem})"))?;
    if !named_parts(&value) {
        return Err("a list stands where named parts belong".into());
    }
    serde_json::from_value(value).map_err(|problem| problem.to_string())
}

/// Whether every list holds named parts, but for what a sum is of: serde would take a list for a part, its fields in order, and the kit
/// doesn't.
fn named_parts(value: &Value) -> bool {
    let Value::Object(fields) = value else { return false };
    fields.iter().all(|(name, field)| match field {
        Value::Array(all) if name != "of" => all.iter().all(named_parts),
        Value::Object(_) => named_parts(field),
        _ => true,
    })
}

#[cfg(test)]
#[path = "tests/plugin_data.rs"]
mod tests;
