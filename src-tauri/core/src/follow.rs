//! Follow along (0.147.0; the owner, 5 Dec 2026, by card; phobos-modkit `docs/editors.md`, "The files Companion reads"): the kit's
//! language server, started by the person's editor, writes two small files in this program's own folder, and this reads them.
//! `editors/following.json` is the place the editor is at; `editors/open.json` asks the window to open one of its own addresses.
//!
//! What it checks: both are only read, never written here; each at most 64 KB, of schema 1, and every field of the shape the
//! contract gives (a repository's name as the games list holds it, a game's id, a relative file, a line and column from 1, a
//! thing's id of the tools' shape); anything else is not used. An address must be one of this program's own (`dthorga://`), one
//! line; the window reads it as a place and refuses one it does not know.

use crate::checks;
use crate::failure::Failure;
use crate::games;
use crate::prefs;
use serde::Serialize;
use serde_json::{Value, json};
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::time::SystemTime;

/// The folder in this program's own folder that the kit's language server writes.
pub const FOLDER: &str = "editors";
pub const FOLLOWING: &str = "following.json";
pub const OPEN: &str = "open.json";
/// The most of either file read (agent default: the contract's files are a few hundred bytes).
pub const MAX_BYTES: u64 = 64 * 1024;
const SCHEMA: u64 = 1;
/// The longest address taken, as the window's own reader takes.
const MAX_ADDRESS: usize = 4000;
const SCHEME: &str = "dthorga://";
const MAX_WORDS: usize = 200;
/// The person's Follow along setting, in the program's own folder.
pub const SETTING_FILE: &str = "follow-along.json";
const SETTING_KEY: &str = "on";

/// The thing of the tools' connections that holds the editor's line.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Thing {
    pub id: String,
    pub name: String,
    pub kind: String,
}

/// Where the editor is, as `following.json` says.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Place {
    pub editor: String,
    pub at: String,
    pub seq: u64,
    pub repository: String,
    pub game: String,
    pub file: String,
    pub line: u32,
    pub column: u32,
    pub thing: Option<Thing>,
}

/// What `open.json` asks: one of this program's own addresses, with when and which request it is.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct OpenRequest {
    pub at: String,
    pub seq: u64,
    pub address: String,
}

/// Short words of one line: an editor's name, a thing's name or kind.
fn words(value: &Value, most: usize) -> Option<String> {
    let text = value.as_str()?.trim();
    (!text.is_empty() && text.chars().count() <= most && !text.contains(['\n', '\r', '\0'])).then(|| text.to_owned())
}

/// A repository's name as the games list holds it: a folder's name, never a path.
fn repository_name(value: &Value) -> Option<String> {
    let name = words(value, checks::MAX_NAME)?;
    (!name.contains(['/', '\\', ':']) && name != "." && name != "..").then_some(name)
}

fn counted_from_one(value: &Value) -> Option<u32> {
    value.as_u64().filter(|n| (1..=10_000_000).contains(n)).map(|n| n as u32)
}

fn stamp_and_seq(document: &Value) -> Option<(String, u64)> {
    if document["schema"].as_u64() != Some(SCHEMA) {
        return None;
    }
    let at = document["at"].as_str().filter(|at| checks::moment(at))?.to_owned();
    Some((at, document["seq"].as_u64()?))
}

/// The place in a `following.json`, or None when it is not one this program reads.
pub fn following(text: &str) -> Option<Place> {
    let document: Value = serde_json::from_str(text).ok()?;
    let (at, seq) = stamp_and_seq(&document)?;
    let game = document["game"].as_str().filter(|id| games::valid_id(id))?.to_owned();
    let file = document["file"].as_str().filter(|file| checks::repository_file(file))?.to_owned();
    let thing = match &document["thing"] {
        Value::Null => None,
        thing => {
            let id = thing["id"].as_str().filter(|id| checks::node_id(id))?.to_owned();
            Some(Thing { id, name: words(&thing["name"], MAX_WORDS)?, kind: words(&thing["kind"], 40)? })
        }
    };
    Some(Place {
        editor: words(&document["editor"], 40)?,
        at,
        seq,
        repository: repository_name(&document["repository"])?,
        game,
        file,
        line: counted_from_one(&document["line"])?,
        column: counted_from_one(&document["column"]).unwrap_or(1),
        thing,
    })
}

/// The request in an `open.json`, or None when it is not one this program reads.
pub fn open_request(text: &str) -> Option<OpenRequest> {
    let document: Value = serde_json::from_str(text).ok()?;
    let (at, seq) = stamp_and_seq(&document)?;
    let address = document["address"].as_str()?.trim();
    let fits = address.starts_with(SCHEME) && address.len() <= MAX_ADDRESS && !address.chars().any(char::is_control);
    fits.then(|| OpenRequest { at, seq, address: address.to_owned() })
}

/// A file's text, at most `MAX_BYTES` of it; None when it is not there, too large or not text.
pub fn read_capped(path: &Path) -> Option<String> {
    let file = fs::File::open(path).ok()?;
    if file.metadata().ok()?.len() > MAX_BYTES {
        return None;
    }
    let mut text = String::new();
    file.take(MAX_BYTES).read_to_string(&mut text).ok()?;
    Some(text)
}

/// When a file was last changed and how long it is: enough to notice a new one without reading it.
pub fn stamp(path: &Path) -> Option<(SystemTime, u64)> {
    let metadata = fs::metadata(path).ok()?;
    Some((metadata.modified().ok()?, metadata.len()))
}

/// The two files' places in the program's own folder.
pub fn files(data: &Path) -> (PathBuf, PathBuf) {
    let folder = data.join(FOLDER);
    (folder.join(FOLLOWING), folder.join(OPEN))
}

/// Whether the window follows the editor (on by default: the owner's choice by card; it only reads).
pub fn on(data: &Path) -> bool {
    match prefs::read_json(&data.join(SETTING_FILE)) {
        Ok(Some(value)) => value[SETTING_KEY].as_bool().unwrap_or(true),
        _ => true,
    }
}

/// Keeps the person's choice, written whole, and the setting as it now stands.
pub fn choose(data: &Path, on_now: bool) -> Result<bool, Failure> {
    prefs::write_json(&data.join(SETTING_FILE), &json!({"version": 1, SETTING_KEY: on_now}))?;
    Ok(on(data))
}

#[cfg(test)]
#[path = "tests/follow.rs"]
mod tests;
