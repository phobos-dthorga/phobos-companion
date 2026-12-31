//! The program's own small files of the owner's choices (keyboard shortcuts, and whatever follows): read when there, written whole
//! through a file beside it and a rename, so a crash mid-write never leaves half a file. The file beside it reaches the disk before
//! the rename (0.248.0), so a power cut never leaves one of zero bytes in the old one's place.

use crate::failure::{Failure, FailureCode};
use serde_json::Value;
use std::fs;
use std::io::{ErrorKind, Write};
use std::path::Path;

/// The file's JSON, or None when it has not been written yet.
pub fn read_json(path: &Path) -> Result<Option<Value>, Failure> {
    match fs::read_to_string(path) {
        Ok(text) => serde_json::from_str(&text)
            .map(Some)
            .map_err(|problem| Failure::new(FailureCode::Unreadable, format!("{}: {problem}", path.display()))),
        Err(problem) if problem.kind() == ErrorKind::NotFound => Ok(None),
        Err(problem) => Err(Failure::new(FailureCode::Unreadable, format!("{}: {problem}", path.display()))),
    }
}

/// Writes the JSON whole: to a file beside it first, all of it on the disk, then renamed over it. A power cut leaves the old one or
/// the new one.
pub fn write_json(path: &Path, value: &Value) -> Result<(), Failure> {
    let failed =
        |problem: std::io::Error| Failure::new(FailureCode::WriteFailed, format!("{}: {problem}", path.display()));
    if let Some(folder) = path.parent() {
        fs::create_dir_all(folder).map_err(failed)?;
    }
    let text = serde_json::to_string_pretty(value)
        .map_err(|problem| Failure::new(FailureCode::WriteFailed, problem.to_string()))?;
    let temporary = path.with_extension("json.tmp");
    let mut file = fs::File::create(&temporary).map_err(failed)?;
    file.write_all((text + "\n").as_bytes()).and_then(|()| file.sync_all()).map_err(failed)?;
    // Windows replaces no file with one that is still open for writing.
    drop(file);
    fs::rename(&temporary, path).map_err(failed)
}

#[cfg(test)]
#[path = "tests/prefs.rs"]
mod tests;
