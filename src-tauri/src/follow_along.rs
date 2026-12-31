//! Follow along (0.147.0; the owner, 5 Dec 2026, by card): the window follows the person's editor, and opens what the editor asks.
//!
//! The kit's language server writes `editors/following.json` and `editors/open.json` in this program's folder
//! (`companion_core::follow` reads them). A thread of this program's own looks at both every 750 ms, by their time and length, and
//! reads one only when it has changed; it never writes either. It tells the window through the channel the window gave when it
//! started: where the editor is now, while Follow along is on (Settings, on by default), and each new request to open a place. A
//! request already there when the program started is not acted on, so an old one never opens again. The window reads the address
//! as one of its own places, refuses one it does not know, and only then asks for the window to come to the front.

use companion_core::failure::{Failure, FailureCode};
use companion_core::follow::{self, OpenRequest, Place};
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, Once};
use std::time::{Duration, SystemTime};
use tauri::Manager;
use tauri::ipc::Channel;

/// How often the two files are looked at (agent default: the server writes at most twice a second).
const EVERY: Duration = Duration::from_millis(750);

/// What the window is told.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum News {
    /// Where the editor is now; None when Follow along is off or the file holds no place this program reads.
    Following { place: Option<Place> },
    /// A request to open one of this program's own addresses.
    Open { address: String },
}

/// The channel of the window that asked last: a window that reloads asks again, and the newest one is told.
static WINDOW: Mutex<Option<Channel<News>>> = Mutex::new(None);
static STARTED: Once = Once::new();
/// A place the editor asked for while the program was by the clock with no window (0.246.0): told to the window that opens for it.
static ASKED_FOR: Mutex<Option<String>> = Mutex::new(None);
/// The place last told, so a cursor that has not moved tells nothing.
static TOLD: Mutex<Option<Option<Place>>> = Mutex::new(None);

fn tell(news: News) {
    if let Ok(window) = WINDOW.lock()
        && let Some(channel) = window.as_ref()
    {
        let _ = channel.send(news);
    }
}

/// The place in `following.json` now, while Follow along is on and the Code editors plugin is (0.151.0).
fn place_now(data: &Path) -> Option<Place> {
    if !follow::on(data) || !companion_core::plugins::is_on(companion_core::editor_addons::PLUGIN) {
        return None;
    }
    follow::read_capped(&follow::files(data).0).as_deref().and_then(follow::following)
}

/// Tells the window where the editor is, when that is not what it was last told.
fn tell_place(place: Option<Place>) {
    let Ok(mut told) = TOLD.lock() else { return };
    if told.as_ref() == Some(&place) {
        return;
    }
    *told = Some(place.clone());
    drop(told);
    tell(News::Following { place });
}

/// Starts following, once a run, and answers with where the editor is now. Each call gives the newest window's channel.
pub fn watch(app: tauri::AppHandle, data: PathBuf, channel: Channel<News>) -> Result<Option<Place>, Failure> {
    if let Ok(mut window) = WINDOW.lock() {
        *window = Some(channel);
    }
    if let Some(address) = ASKED_FOR.lock().ok().and_then(|mut asked| asked.take()) {
        tell(News::Open { address });
    }
    let now = place_now(&data);
    if let Ok(mut told) = TOLD.lock() {
        *told = Some(now.clone());
    }
    listen(app, data);
    Ok(now)
}

/// Looks at what the editor asks from now on, with a window or without one, once a run.
pub fn listen(app: tauri::AppHandle, data: PathBuf) {
    STARTED.call_once(move || {
        let spawned = std::thread::Builder::new().name("follow-along".into()).spawn(move || look(&app, &data));
        if let Err(problem) = spawned {
            eprintln!("Follow along could not start: {problem}");
        }
    });
}

/// The window has gone: what the editor asks next opens another.
pub fn window_gone() {
    if let Ok(mut window) = WINDOW.lock() {
        *window = None;
    }
}

/// Opens a place the editor asked for: told to the window, or kept for the one that opens for it.
fn asked_for(app: &tauri::AppHandle, address: String) {
    if WINDOW.lock().is_ok_and(|window| window.is_some()) {
        return tell(News::Open { address });
    }
    if let Ok(mut asked) = ASKED_FOR.lock() {
        *asked = Some(address);
    }
    crate::by_the_clock::open(app);
}

/// What one look at `open.json` decides: the request to act on, if it is new since the last.
pub fn new_request(last: &Option<(String, u64)>, request: Option<OpenRequest>) -> Option<OpenRequest> {
    let request = request?;
    let key = (request.at.clone(), request.seq);
    (last.as_ref() != Some(&key)).then_some(request)
}

/// The thread: looks at both files every `EVERY`, for as long as the program runs.
fn look(app: &tauri::AppHandle, data: &Path) {
    let (following_file, open_file) = follow::files(data);
    let mut following_seen: Option<(SystemTime, u64)> = follow::stamp(&following_file);
    let mut open_seen = follow::stamp(&open_file);
    // A request already there at the start is the last one acted on, so it never opens again.
    let mut last_request = follow::read_capped(&open_file)
        .as_deref()
        .and_then(follow::open_request)
        .map(|request| (request.at, request.seq));
    let mut was_on = follow::on(data);
    loop {
        std::thread::sleep(EVERY);
        let on = follow::on(data);
        let stamp = follow::stamp(&following_file);
        if on != was_on || stamp != following_seen {
            following_seen = stamp;
            was_on = on;
            tell_place(place_now(data));
        }
        let stamp = follow::stamp(&open_file);
        if stamp != open_seen {
            open_seen = stamp;
            let read = follow::read_capped(&open_file).as_deref().and_then(follow::open_request);
            if let Some(request) = new_request(&last_request, read) {
                last_request = Some((request.at.clone(), request.seq));
                asked_for(app, request.address);
            }
        }
    }
}

/// Brings the window to the front, for a request the window has read as one of its own places.
pub fn come_forward(app: &tauri::AppHandle) -> Result<(), Failure> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| Failure::new(FailureCode::ToolFailed, "the window is not open"))?;
    let failed = |problem: tauri::Error| Failure::new(FailureCode::ToolFailed, problem.to_string());
    if window.is_minimized().unwrap_or(false) {
        window.unminimize().map_err(failed)?;
    }
    window.show().map_err(failed)?;
    window.set_focus().map_err(failed)
}

#[cfg(test)]
#[path = "tests/follow_along.rs"]
mod tests;
