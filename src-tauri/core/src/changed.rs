//! One look at whether anything a page reads has changed (0.210.0; phobos-rimworld's slice sp-s4, SP5): taken without the tool kit,
//! so it costs a git run for each repository, side by side, and a few folder readings. A page kept in memory comes back as it was
//! left, and reads again only when this look differs from the one taken as it last read.
//!
//! The look is one fingerprint for each part a page may read, so a page is not read again for what it never reads. It only reads,
//! and says nothing of what changed. **What it cannot see:** a program starting or stopping, and anything online.

use crate::git;
use serde_json::Value;
use std::collections::hash_map::DefaultHasher;
use std::ffi::OsString;
use std::fs;
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::SystemTime;

/// What the Companion's own folder holds that a session, the kit or a person puts there and a page shows. Named one by one: the rest
/// changes by itself (its cache, the kept answers, the tools' history, the page timings).
pub const OWN: [&str; 23] = [
    "ai.json",
    "chat.json",
    "code-colours",
    "decisions",
    "editor.json",
    "features.json",
    "games.json",
    "handoffs",
    "language.json",
    "mod-list",
    "online.json",
    "picks",
    "plugins/installed.json",
    "publishing.json",
    "safe-copies",
    "screen-notes",
    "settings-seen",
    "settings.json",
    "setup.json",
    "test-key-decisions",
    "test-verdicts",
    "themes",
    "words",
];
/// What agent sessions write there as they work, many times a minute on a busy day (0.236.0): apart from the rest, so only a page
/// about sessions is read again for it.
/// Handoffs and messages are folders of files, the messages' two levels further down (0.244.0).
pub const SESSIONS: [&str; 5] = ["away.json", "claims-line.json", "claims.json", "handoffs", "messages"];
/// How many repositories are asked at once.
const AT_ONCE: usize = 8;
/// How deep a folder of the Companion's own is read: `mod-list/<game>/<list>`, `screen-notes/<id>/resolved.json`.
const DEEP: usize = 3;
/// How deep a game's own folder is read: its log and its saves folder's files, never a whole install.
const GAME_DEEP: usize = 2;
/// The most entries one folder's reading takes, so a strange folder never holds a page up.
const MOST: usize = 5_000;

/// Several things as one short word.
pub fn print(of: impl Hash) -> String {
    let mut hasher = DefaultHasher::new();
    of.hash(&mut hasher);
    format!("{:016x}", hasher.finish())
}

/// A file's or folder's size and time, or None when it is not there.
fn stamp(path: &Path) -> Option<(u64, Option<SystemTime>)> {
    fs::metadata(path).ok().map(|found| (found.len(), found.modified().ok()))
}

/// Each repository's last commit, its branch, what is ahead of GitHub, and its changed files with their sizes and times, so a second
/// change to a file already changed is seen too. One git run for each, several at once.
pub fn repositories(paths: &[PathBuf]) -> String {
    let next = AtomicUsize::new(0);
    let mut found: Vec<(usize, u64)> = std::thread::scope(|scope| {
        let workers: Vec<_> = (0..AT_ONCE.min(paths.len()))
            .map(|_| {
                scope.spawn(|| {
                    let mut mine = Vec::new();
                    loop {
                        let at = next.fetch_add(1, Ordering::Relaxed);
                        let Some(path) = paths.get(at) else { return mine };
                        mine.push((at, repository(path)));
                    }
                })
            })
            .collect();
        workers.into_iter().flat_map(|worker| worker.join().unwrap_or_default()).collect()
    });
    found.sort_unstable();
    print((paths, found))
}

fn repository(path: &Path) -> u64 {
    let mut hasher = DefaultHasher::new();
    let status = git::text(path, &["status", "--porcelain=v2", "--branch"]);
    status.hash(&mut hasher);
    for file in status.iter().flat_map(|text| changed_files(text)) {
        stamp(&path.join(file)).hash(&mut hasher);
    }
    hasher.finish()
}

/// The files a `status --porcelain=v2` names: changed (`1`), moved (`2`), in conflict (`u`) and new (`?`). A name git had to quote is
/// left out: its line still counts, its time does not.
fn changed_files(status: &str) -> impl Iterator<Item = &str> {
    status.lines().filter_map(|line| {
        let fields = match line.split(' ').next()? {
            "1" => 9,
            "2" => 10,
            "u" => 11,
            "?" => 2,
            _ => return None,
        };
        line.splitn(fields, ' ').nth(fields - 1).and_then(|names| names.split('\t').next())
    })
}

/// The install folder's entries, and how many files each installed mod's folder holds with the newest one's time.
pub fn installed(folders: &[Vec<PathBuf>]) -> String {
    let looked: Vec<_> = folders
        .iter()
        .flat_map(|folders| folders.iter().enumerate())
        .map(|(place, folder)| if place == 0 { (Some(names_in(folder)), None) } else { (None, Some(files_of(folder))) })
        .collect();
    print(looked)
}

fn names_in(folder: &Path) -> Vec<OsString> {
    let mut names: Vec<_> =
        fs::read_dir(folder).into_iter().flatten().filter_map(Result::ok).map(|entry| entry.file_name()).collect();
    names.sort();
    names
}

/// How many files a folder holds, all the way down, and the newest one's time.
pub fn files_of(folder: &Path) -> (usize, Option<SystemTime>) {
    let (mut count, mut newest) = (0, None);
    let mut folders = vec![folder.to_path_buf()];
    while let Some(next) = folders.pop() {
        for entry in fs::read_dir(&next).into_iter().flatten().filter_map(Result::ok) {
            match entry.file_type() {
                Ok(kind) if kind.is_dir() => folders.push(entry.path()),
                Ok(_) => {
                    count += 1;
                    newest = newest.max(entry.metadata().and_then(|found| found.modified()).ok());
                }
                Err(_) => {}
            }
        }
    }
    (count, newest)
}

/// Every entry of these files and folders to a depth, with its size and time.
fn entries(places: &[PathBuf], deep: usize) -> String {
    let mut found = Vec::new();
    let mut ahead: Vec<(PathBuf, usize)> = places.iter().map(|place| (place.clone(), 0)).collect();
    while let Some((path, depth)) = ahead.pop() {
        let Some(stamp) = stamp(&path) else { continue };
        if found.len() == MOST {
            break;
        }
        // An opened folder's own time says nothing its entries do not, and Windows is slow to put it right.
        let opened = path.is_dir() && depth < deep;
        if opened {
            let inside = fs::read_dir(&path).into_iter().flatten().filter_map(Result::ok);
            ahead.extend(inside.map(|entry| (entry.path(), depth + 1)));
        }
        found.push((path, (!opened).then_some(stamp)));
    }
    found.sort();
    print(found)
}

/// What sessions, the kit and the person put in the Companion's own folder.
pub fn own(data: &Path) -> String {
    entries(&OWN.map(|name| data.join(name)), DEEP)
}

/// Who holds what, who waits for the PC, and whether the person is away.
pub fn sessions(data: &Path) -> String {
    entries(&SESSIONS.map(|name| data.join(name)), DEEP)
}

/// What Steam has of a game's Workshop (0.217.0): its own list of the items on this PC (`appworkshop_<app>.acf`, which it writes as a mod
/// is subscribed to, updated or taken off), and each item's folder with its time. `content` is the game's folder of items.
pub fn workshop(content: &Path) -> String {
    let list = content.file_name().and_then(|app| {
        let record = format!("appworkshop_{}.acf", app.to_str()?);
        stamp(&content.parent()?.parent()?.join(record))
    });
    print((list, entries(&[content.to_path_buf()], 1)))
}

/// The game's folder of Workshop items, beside the Steam library one of these paths is in; None when none is in one.
pub fn workshop_beside(paths: &[PathBuf], app_id: u32) -> Option<PathBuf> {
    let library = paths.iter().flat_map(|path| path.ancestors()).find(|folder| {
        folder.file_name().and_then(|name| name.to_str()).is_some_and(|name| name.eq_ignore_ascii_case("steamapps"))
    })?;
    Some(library.join("workshop").join("content").join(app_id.to_string()))
}

/// A game's own folders and files, as the games list names them: its log, its saves, its active mod list.
pub fn game(places: &[PathBuf]) -> String {
    entries(places, GAME_DEEP)
}

/// The install folder and every installed mod's folder an `installs status` answer names.
pub fn installed_folders(data: &Value) -> Vec<PathBuf> {
    let mods = data["mods"].as_array().map_or(&[][..], Vec::as_slice);
    data["target"]
        .as_str()
        .into_iter()
        .chain(mods.iter().filter_map(|m| m["installed"]["folder"].as_str()))
        .map(PathBuf::from)
        .collect()
}

#[cfg(test)]
#[path = "tests/changed.rs"]
mod tests;
