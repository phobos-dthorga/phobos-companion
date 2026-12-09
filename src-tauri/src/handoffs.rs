//! Handoffs waiting for a later session (0.169.0; the owner's "Absolutely!" of 9 Dec 2026 to Home showing what was left and by
//! whom): a repository's `docs/handoff*.md` files, which move to `docs/history/` once their work is built. Home lists the ones still
//! in `docs/` with when each was written and its own "Where it stands" line, so a handoff whose work is done, or one forgotten, is
//! seen. Whether its work is built is the handoff's own word, quoted; nothing here guesses it.

use crate::open_work::plain;
use serde::Serialize;
use std::fs;
use std::path::Path;

const FOLDER: &str = "docs";
const PREFIX: &str = "handoff";
const STANDS: [&str; 3] = ["**where it stands", "**status", "**state"];
const STANDS_CHARACTERS: usize = 360;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Handoff {
    pub repository: String,
    /// Its path in the repository, with forward slashes.
    pub file: String,
    pub title: String,
    /// The date in its name (`handoff-2026-12-08-...`), as written there; None when the name has none.
    pub written: Option<String>,
    /// When it last changed on disk, in Unix seconds, for a handoff whose name has no date.
    pub modified: Option<i64>,
    /// Its own "Where it stands" (or "Status") paragraph, plain and shortened; None when it has none.
    pub stands: Option<String>,
}

/// The handoffs in a repository's `docs/` folder, not its history. A repository with none, or no such folder, has none.
pub fn read_waiting(repository: &str, path: &Path) -> Vec<Handoff> {
    let Ok(entries) = fs::read_dir(path.join(FOLDER)) else { return Vec::new() };
    let mut found: Vec<Handoff> = entries
        .flatten()
        .filter_map(|entry| {
            let name = entry.file_name().to_string_lossy().into_owned();
            let lower = name.to_lowercase();
            if !lower.starts_with(PREFIX) || !lower.ends_with(".md") || !entry.path().is_file() {
                return None;
            }
            let text = fs::read(entry.path()).map(|b| String::from_utf8_lossy(&b).into_owned()).ok()?;
            Some(read_one(repository, &name, &text, modified(&entry.path())))
        })
        .collect();
    found.sort_by(|a, b| a.file.cmp(&b.file));
    found
}

fn read_one(repository: &str, name: &str, text: &str, modified: Option<i64>) -> Handoff {
    Handoff {
        repository: repository.to_owned(),
        file: format!("{FOLDER}/{name}"),
        title: title(text).unwrap_or_else(|| name.trim_end_matches(".md").to_owned()),
        written: date_in(name),
        modified,
        stands: stands(text),
    }
}

fn title(text: &str) -> Option<String> {
    text.lines().find_map(|line| line.strip_prefix("# ")).map(|t| plain(t.trim()))
}

/// The first `YYYY-MM-DD` in a file name.
fn date_in(name: &str) -> Option<String> {
    let bytes = name.as_bytes();
    (0..bytes.len().saturating_sub(9)).find_map(|start| {
        let part = name.get(start..start + 10)?;
        let shape =
            part.bytes().enumerate().all(|(i, b)| if i == 4 || i == 7 { b == b'-' } else { b.is_ascii_digit() });
        shape.then(|| part.to_owned())
    })
}

/// The paragraph that opens with a bold "Where it stands", "Status" or "State", as plain words, cut at a word near its limit.
fn stands(text: &str) -> Option<String> {
    let mut lines = text.lines().skip_while(|line| {
        let lower = line.trim_start().to_lowercase();
        !STANDS.iter().any(|mark| lower.starts_with(mark))
    });
    let first = lines.next()?;
    let paragraph: Vec<&str> =
        std::iter::once(first).chain(lines.take_while(|line| !line.trim().is_empty())).map(str::trim).collect();
    let words = plain(&paragraph.join(" "));
    Some(shortened(&words))
}

fn shortened(words: &str) -> String {
    if words.chars().count() <= STANDS_CHARACTERS {
        return words.to_owned();
    }
    let cut: String = words.chars().take(STANDS_CHARACTERS).collect();
    let at = cut.rfind(' ').unwrap_or(cut.len());
    format!("{}…", cut[..at].trim_end_matches([',', ';', ':']))
}

fn modified(file: &Path) -> Option<i64> {
    let time = fs::metadata(file).and_then(|m| m.modified()).ok()?;
    time.duration_since(std::time::UNIX_EPOCH).ok().and_then(|d| i64::try_from(d.as_secs()).ok())
}

#[cfg(test)]
#[path = "tests/handoffs.rs"]
mod tests;
