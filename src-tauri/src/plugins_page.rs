//! Plugins a person adds (0.134.0, `docs/plugins.md`, slice 2), on Settings' Plugins tab. `companion_core::plugin_store` decides
//! everything; this module only finds the program's own folder and opens the system's own Open dialog, so the window never names a
//! file to read: it can only install the one the person chose and looked at.

use crate::pick::{self, Filter, Kind};
use crate::plugin_frame::{self, Asking};
use companion_core::failure::{Failure, FailureCode};
use companion_core::plugin_adds::{self, Choice, Language};
use companion_core::plugin_diary::Entry;
use companion_core::plugin_jobs::{self, Desk, Record, Shown};
use companion_core::plugin_settings::Setting;
use companion_core::plugin_store::{Looked, Status, Store};
use companion_core::plugin_tools::{self, Asked};
use companion_core::time::now_unix;
use companion_core::{online, plugin_file, plugin_itself};
use serde::Serialize;
use serde_json::Value;
use std::fs;
use std::path::Path;
use std::thread;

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

/// The same for a file already chosen.
pub fn look_at(data: &Path, path: &Path) -> Result<Looked, Failure> {
    let name = path.file_name().map(|name| name.to_string_lossy().into_owned()).unwrap_or_default();
    store(data).look(&read_whole(path)?, &name)
}

/// A file read only when it is small enough to be a plugin, or a game's own tools.
pub fn read_whole(path: &Path) -> Result<Vec<u8>, Failure> {
    let unreadable =
        |problem: std::io::Error| Failure::new(FailureCode::Unreadable, format!("{}: {problem}", path.display()));
    let size = fs::metadata(path).map_err(unreadable)?.len();
    if size > plugin_file::MAX_ARCHIVE {
        return Err(Failure::refused(format!("{} is larger than any plugin, so it was not read", path.display())));
    }
    fs::read(path).map_err(unreadable)
}

/// Ends what runs of the plugin a report's command belongs to: Stop, while its report is being read.
pub fn stop(command: &str) -> Result<(), Failure> {
    let (id, _) = companion_core::plugin_tools::named(command)
        .ok_or_else(|| Failure::refused(format!("{command} is not a plugin's, so it can't be stopped here")))?;
    companion_core::plugin_tools::stop_reports(id);
    Ok(())
}

/// A plugin's own page, ready for its frame (0.135.0, slice 3).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct OpenedPage {
    /// The name the window asks by, until it closes the page.
    pub name: String,
    pub address: String,
    pub sandbox: &'static str,
    pub plugin: String,
    pub version: String,
    pub title: String,
}

/// Opens one page of a plugin that is on, after comparing every file of the plugin with its signed list.
pub fn open_page(data: &Path, id: &str, name: &str) -> Result<OpenedPage, Failure> {
    let page = store(data).page(id, name).map_err(Failure::refused)?;
    let served = plugin_frame::serve(id, &page.version, page.files);
    Ok(OpenedPage {
        address: plugin_frame::address(&served, &page.start),
        name: served,
        sandbox: plugin_frame::SANDBOX,
        plugin: page.plugin,
        version: page.version,
        title: page.title,
    })
}

/// Closes a page, which ends the reports its plugin runs for it. A job the person said yes to goes on (0.139.0).
pub fn close_page(name: &str) {
    if let Some(open) = plugin_frame::close(name) {
        plugin_tools::stop_reports(&open.plugin);
    }
}

/// Runs a report of the open page's own plugin for it. Which plugin that is comes from the page the host opened, never from the
/// window or the page.
pub fn ask_for_page(
    name: &str,
    asked: &Asked,
    pressed: bool,
    listener: Option<companion_core::kit::Listener>,
) -> Result<Value, Failure> {
    let open = plugin_frame::opened(name).ok_or_else(|| Failure::refused("that page is closed"))?;
    let _asking = Asking::begin(&open)
        .ok_or_else(|| Failure::refused("the page already waits for as many answers as it may; let one come first"))?;
    plugin_tools::run_for_page(&open.plugin, &open.version, asked, pressed, listener)
}

// ---------------------------------------------------------------- settings, and working by itself (0.140.0, the same page)

/// Keeps one setting, or with none goes back to its default. **The window never names a folder**: the person picks it in the system's
/// own dialog (`pick_folder`), and here it can only be taken away.
pub fn set(data: &Path, id: &str, version: &str, name: &str, value: Option<Value>) -> Result<Status, Failure> {
    let store = store(data);
    let folder = matches!(store.setting(id, version, name)?, Setting::Folder { .. });
    if folder && value.is_some() {
        return Err(Failure::refused("a folder is picked in the system's own dialog"));
    }
    store.set(id, version, name, value)
}

/// Lets the person pick the folder one setting is for; nothing changes when the dialog was closed.
pub fn pick_folder(
    app: &tauri::AppHandle,
    data: &Path,
    id: &str,
    version: &str,
    name: &str,
    title: &str,
) -> Result<Status, Failure> {
    let store = store(data);
    if !matches!(store.setting(id, version, name)?, Setting::Folder { .. }) {
        return Err(Failure::refused("that setting is no folder"));
    }
    match pick::pick(app, Kind::Folder, title, None)? {
        Some(folder) => store.set(id, version, name, Some(Value::String(folder))),
        None => Ok(store.status()),
    }
}

/// Lets a plugin work by itself this often, in hours, or with none no longer.
pub fn let_by_itself(data: &Path, id: &str, version: &str, every: Option<u64>) -> Result<Status, Failure> {
    let store = store(data);
    plugin_itself::choose(&store, id, version, every)?;
    Ok(store.status())
}

/// Runs now what one plugin would do by itself, on the person's press.
pub fn run_now(data: &Path, id: &str) -> Result<Status, Failure> {
    let store = store(data);
    plugin_itself::work_now(&store, id, may_go_online(data), now_unix())?;
    Ok(store.status())
}

/// Runs each plugin that was let work by itself and whose time it is.
pub fn by_themselves(data: &Path) -> Status {
    let store = store(data);
    plugin_itself::work(&store, may_go_online(data), now_unix);
    store.status()
}

fn may_go_online(data: &Path) -> bool {
    online::is_on(data, plugin_tools::ONLINE)
}

// ---------------------------------------------------------------- languages (0.141.0, `docs/plugin-abilities.md`, slice 8)

/// Every language a plugin that is on brings, and the one chosen; none of it for the Companion's own English.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Languages {
    pub languages: Vec<Language>,
    pub chosen: Option<Choice>,
}

pub fn languages(data: &Path) -> Languages {
    Languages { languages: store(data).languages(), chosen: plugin_adds::chosen(data) }
}

/// The words the window opens in; none for English.
pub fn words(data: &Path) -> Option<Language> {
    plugin_adds::in_use(&store(data), data)
}

pub fn choose_language(data: &Path, choice: Option<&Choice>) -> Result<(), Failure> {
    plugin_adds::choose(&store(data), data, choice)
}

pub fn diary(data: &Path) -> Vec<Entry> {
    store(data).diary()
}

// ---------------------------------------------------------------- jobs (0.139.0, `docs/plugin-abilities.md`)

pub fn desk(data: &Path) -> Result<Desk, Failure> {
    Desk::new(store(data), data)
}

/// Plans a job for the open page, of its own plugin only.
pub fn plan_for_page(
    data: &Path,
    name: &str,
    asked: &plugin_jobs::Asked,
    pressed: bool,
    listener: Option<companion_core::kit::Listener>,
) -> Result<Shown, Failure> {
    let open = plugin_frame::opened(name).ok_or_else(|| Failure::refused("that page is closed"))?;
    let _asking = Asking::begin(&open)
        .ok_or_else(|| Failure::refused("the page already waits for as many answers as it may; let one come first"))?;
    plugin_jobs::plan_for_page(&desk(data)?, &open.plugin, &open.version, asked, pressed, listener)
}

/// Takes the person's answer to the plan they were shown, and how every job stands then. Yes starts it on a thread of its own, so it
/// goes on whatever page is shown, and ends when the Companion closes.
pub fn answer_plan(data: &Path, token: &str, yes: bool) -> Result<Vec<Record>, Failure> {
    let desk = desk(data)?;
    if yes {
        let approved = plugin_jobs::approve(&desk, token)?;
        let desk = desk.clone();
        thread::spawn(move || approved.work(&desk));
    } else {
        plugin_jobs::refuse(token);
    }
    jobs(&desk)
}

/// Every job, the newest first. What was made and never offered to be picked may then be shown in the window (0.233.0).
pub fn jobs(desk: &Desk) -> Result<Vec<Record>, Failure> {
    plugin_jobs::all(desk).map(shown)
}

/// Hears how far a job is until it is over, and then every job.
pub fn follow(data: &Path, id: &str, listener: companion_core::kit::Listener) -> Result<Vec<Record>, Failure> {
    plugin_jobs::follow(&desk(data)?, id, listener).map(shown)
}

fn shown(jobs: Vec<Record>) -> Vec<Record> {
    let tries = jobs.iter().flat_map(|job| &job.unoffered).flat_map(|one| &one.tries);
    crate::viewable::remember(tries.map(|one| one.path.clone()));
    jobs
}

/// The person has seen what a job could not offer them (0.233.0), and how every job stands then.
pub fn seen(data: &Path, id: &str) -> Result<Vec<Record>, Failure> {
    let desk = desk(data)?;
    plugin_jobs::seen(&desk, id)?;
    jobs(&desk)
}

/// Shows one picture or sound of what a job could not offer in the system's file manager.
pub fn show_unoffered(data: &Path, id: &str, thing: usize, one: usize) -> Result<(), Failure> {
    crate::pictures::select_in_file_manager(&plugin_jobs::an_unoffered(&desk(data)?, id, thing, one)?)
}

/// Shows one job's kept answers of AI services in the system's file manager.
pub fn show_answers(data: &Path, id: &str) -> Result<(), Failure> {
    crate::pictures::select_in_file_manager(&plugin_jobs::an_answer(&desk(data)?, id)?)
}

#[cfg(test)]
#[path = "tests/plugins_page.rs"]
mod tests;
