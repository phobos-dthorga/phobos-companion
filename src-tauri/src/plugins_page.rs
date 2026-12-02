//! Plugins a person adds (0.134.0, `docs/plugins.md`, slice 2), on Settings' Plugins tab. `companion_core::plugin_store` decides
//! everything; this module only finds the program's own folder and opens the system's own Open dialog, so the window never names a
//! file to read: it can only install the one the person chose and looked at.

use crate::pick::{self, Filter};
use companion_core::failure::{Failure, FailureCode};
use companion_core::plugin_file;
use companion_core::plugin_store::{Looked, Status, Store};
use std::fs;
use std::path::Path;

const FILTER: Filter = Filter { name: "Companion plugins", extensions: &[plugin_file::EXTENSION] };

pub fn store(data: &Path) -> Store {
    Store::new(data, plugin_file::keys(), env!("CARGO_PKG_VERSION"))
}

pub fn status(data: &Path) -> Status {
    store(data).status()
}

/// Looks at a plugin's file the person chooses: what it is, adds and asks for. Nothing when the dialog was closed.
pub fn look(app: &tauri::AppHandle, data: &Path, title: &str) -> Result<Option<Looked>, Failure> {
    let Some(path) = pick::open_file(app, title, &FILTER)? else { return Ok(None) };
    look_at(data, &path).map(Some)
}

/// The same for a file already chosen, read only when it is small enough to be a plugin.
pub fn look_at(data: &Path, path: &Path) -> Result<Looked, Failure> {
    let unreadable =
        |problem: std::io::Error| Failure::new(FailureCode::Unreadable, format!("{}: {problem}", path.display()));
    let size = fs::metadata(path).map_err(unreadable)?.len();
    if size > plugin_file::MAX_ARCHIVE {
        return Err(Failure::refused(format!("{} is larger than any plugin, so it was not read", path.display())));
    }
    let name = path.file_name().map(|name| name.to_string_lossy().into_owned()).unwrap_or_default();
    store(data).look(&fs::read(path).map_err(unreadable)?, &name)
}

/// Ends what runs of the plugin a report's command belongs to: Stop, while its report is being read.
pub fn stop(command: &str) -> Result<(), Failure> {
    let (id, _) = companion_core::plugin_tools::named(command)
        .ok_or_else(|| Failure::refused(format!("{command} is not a plugin's, so it can't be stopped here")))?;
    companion_core::plugin_tools::stop(id);
    Ok(())
}

#[cfg(test)]
#[path = "tests/plugins_page.rs"]
mod tests;
