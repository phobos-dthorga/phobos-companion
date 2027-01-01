//! Staying by the clock (0.246.0; the owner's cards of 31 Dec 2026; `docs/companion-squared.md`, SQ28 to SQ30; phobos-rimworld's slice
//! sq-s3): closing the window lets go of it and of its memory, and the program stays, with its icon beside the clock.
//!
//! - **What closing does is a setting** (`closing.json`), and starts at staying. The first close asks in the window itself, with both ways.
//! - **The window is made here**, not from the settings file, since it may go and come back. A second start of the program opens the
//!   window of the one that runs (`tauri-plugin-single-instance`), and so does the icon.
//! - **What only a window uses goes with it**: a held snapshot of the game, the chat, the keys taken from the system, the kept answers in
//!   memory and the runs begun beforehand, and the reading of the computer each second.
//! - **Where the person was, and what they had half written, is on disk before the window's memory goes** (0.248.0; slice sp-s9;
//!   `companion_core::unfinished`), so the next window opens there.
//! - **A waiting update installs from here** (`updates`), once there is no window and nothing runs, and the program is back by the clock.
//! - **Starting with the system is another setting, off until it is chosen**: Windows' own list for this person, which Windows' Startup
//!   apps shows too; on Linux a file in this person's autostart folder (0.255.0). Started so, the program opens no window.

use companion_core::failure::{Failure, FailureCode};
use companion_core::{activity, held_answers, kit, page_times, prefs, ready, unfinished};
use serde::Serialize;
use serde_json::json;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, PoisonError};
use std::time::{Duration, SystemTime};
use tauri::ipc::Channel;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, RunEvent, WebviewWindowBuilder, Window, WindowEvent};

/// The window's name, as `tauri.conf.json` and `capabilities/` say it.
pub const WINDOW: &str = "main";
/// A start with this word opens no window.
pub const QUIET: &str = "--by-the-clock";
const FILE: &str = "closing.json";
const STAYS: &str = "stays";
/// Whether the person was told what closing does.
const TOLD: &str = "told";
/// Left before an update installs from the clock, so the new version opens no window either: the installer starts it with the words
/// this one was started with, which may lack `QUIET`.
const BACK_QUIETLY: &str = "back-by-the-clock";
/// The same after Install now, pressed in the window: the new version opens one, though this one may have been started with `QUIET`.
const BACK_OPEN: &str = "back-with-a-window";
/// One left longer ago than this was for a start that never came.
const BACK_WITHIN: Duration = Duration::from_secs(30 * 60);
const ICON: &str = "by-the-clock";
const OPEN: &str = "open";
const QUIT: &str = "quit";

/// How closing the window stands, for its panel in Settings.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Closing {
    /// Closing the window leaves the program by the clock.
    pub stays: bool,
    /// The program starts with the system; None where it can't be chosen.
    pub with_system: Option<bool>,
}

fn file(data: &Path) -> PathBuf {
    data.join(FILE)
}

fn said(data: &Path, key: &str) -> Option<bool> {
    // A file that can't be read is as if nothing was chosen.
    prefs::read_json(&file(data)).ok().flatten().and_then(|kept| kept[key].as_bool())
}

/// Whether closing the window leaves the program running, as the person chose; it does until they choose.
pub fn stays(data: &Path) -> bool {
    said(data, STAYS).unwrap_or(true)
}

/// Whether the person was told what closing does.
fn told(data: &Path) -> bool {
    said(data, TOLD).unwrap_or(false)
}

/// Keeps the choice. Whoever makes it knows what closing does, so the first close no longer asks.
pub fn choose(data: &Path, stays: bool) -> Result<(), Failure> {
    prefs::write_json(&file(data), &json!({ STAYS: stays, TOLD: true }))
}

/// Set by the trial (`tests/clock_trial.rs`), which tries the finished program's ways in a development build.
static AS_FINISHED: AtomicBool = AtomicBool::new(false);

pub fn as_finished() {
    AS_FINISHED.store(true, Ordering::SeqCst);
}

/// A development build ends with its window, and never asks.
fn developing() -> bool {
    tauri::is_dev() && !AS_FINISHED.load(Ordering::SeqCst)
}

/// Whether this program stays when its window closes, as chosen.
fn stays_here(app: &AppHandle) -> bool {
    !developing() && app.path().app_local_data_dir().is_ok_and(|data| stays(&data))
}

/// What Settings shows.
pub fn status(app: &AppHandle, data: &Path) -> Closing {
    Closing { stays: stays(data), with_system: with_system::on(app) }
}

/// Keeps the choice, and shows the icon only while there is something for it to stand for.
pub fn settle(app: &AppHandle, data: &Path, stays: bool) -> Result<Closing, Failure> {
    choose(data, stays)?;
    show_icon(app, stays_here(app));
    Ok(status(app, data))
}

// ---------------------------------------------------------------- the window

/// The window that asked to be told of its first close.
static ASKS: Mutex<Option<Channel<()>>> = Mutex::new(None);
/// The question is on screen: a second close goes ahead as the setting stands.
static ASKED: AtomicBool = AtomicBool::new(false);
/// Held while a window is made, so two asks at once make one.
static MAKING: Mutex<()> = Mutex::new(());
/// How far this program's own start is. Until it has settled whether it opens a window, nothing else opens one: the first start of an
/// AppImage takes seconds, and a person may well start it again meanwhile.
static BEGUN: Mutex<Begun> = Mutex::new(Begun { done: false, wanted: false });

struct Begun {
    done: bool,
    /// A window was asked for before then.
    wanted: bool,
}

/// The window will show the question of its first close.
pub fn watch(channel: Channel<()>) {
    *ASKS.lock().unwrap_or_else(PoisonError::into_inner) = Some(channel);
}

/// Makes the window as `tauri.conf.json` describes it. Not from an event's own handler on Windows, where it would wait on itself.
fn make(app: &AppHandle) -> tauri::Result<()> {
    page_times::window_wanted();
    let own = app.config().app.windows.iter().find(|one| one.label == WINDOW).ok_or(tauri::Error::WindowNotFound)?;
    let window = WebviewWindowBuilder::from_config(app, own)?;
    // The engine's own files go where they do on Windows: a folder by that name is left out of the records copy.
    #[cfg(target_os = "linux")]
    let window = offline(window).data_directory(app.path().app_local_data_dir()?.join("EBWebView"));
    let window = window.build()?;
    #[cfg(target_os = "linux")]
    close_side_door(&window)?;
    #[cfg(not(target_os = "linux"))]
    let _ = window;
    activity::watched(true);
    Ok(())
}

/// The window's engine reaches no network, whatever a page asks of it. On Windows its start words hold that (`tauri.conf.json`); WebKitGTK
/// has no such words, so every connection of its own is sent to an address on this computer where nothing listens. The trial
/// (`tests/frame_trial.rs`) proves it. A development build reads its pages from the development server, so it goes without.
#[cfg(target_os = "linux")]
pub fn offline<'a, R: tauri::Runtime, M: Manager<R>>(
    window: WebviewWindowBuilder<'a, R, M>,
) -> WebviewWindowBuilder<'a, R, M> {
    if developing() { window } else { window.proxy_url(NOWHERE.parse().expect("an address")) }
}

/// WebKitGTK gives every frame, a plugin's too, a channel of its own to the program, and only the secret key to the commands would stand
/// in its way. The Companion's pages never use it (they ask by the `ipc` scheme, which the frame's locks refuse), so it is taken away.
#[cfg(target_os = "linux")]
pub fn close_side_door<R: tauri::Runtime>(window: &tauri::WebviewWindow<R>) -> tauri::Result<()> {
    use webkit2gtk::{UserContentManagerExt, WebViewExt};
    window.with_webview(|view| {
        if let Some(manager) = view.inner().user_content_manager() {
            manager.unregister_script_message_handler("ipc");
        }
    })
}

/// The port set aside for throwing away what is sent there; nothing of a desktop's listens on it.
#[cfg(target_os = "linux")]
const NOWHERE: &str = "http://127.0.0.1:9";

/// Opens the window, or brings the one there is to the front.
pub fn open(app: &AppHandle) {
    {
        let mut begun = BEGUN.lock().unwrap_or_else(PoisonError::into_inner);
        if !begun.done {
            begun.wanted = true;
            return;
        }
    }
    let app = app.clone();
    std::thread::spawn(move || {
        let _making = MAKING.lock().unwrap_or_else(PoisonError::into_inner);
        let shown = match app.get_webview_window(WINDOW) {
            Some(_) => crate::follow_along::come_forward(&app).map_err(|failure| failure.detail),
            None => make(&app).map_err(|problem| problem.to_string()),
        };
        if let Err(problem) = shown {
            eprintln!("The window could not be opened: {problem}");
        }
    });
}

/// Whether there is no window: the program is by the clock.
pub fn alone(app: &AppHandle) -> bool {
    app.get_webview_window(WINDOW).is_none()
}

/// Whether nothing would be cut off by the program going away for a moment.
pub fn idle() -> bool {
    kit::working() == 0 && crate::setup_page::fetching().is_none_or(|fetch| fetch.done())
}

/// What happens to the window: its first close asks, and what only it used goes with it.
pub fn window_event(window: &Window, event: &WindowEvent) {
    if window.label() != WINDOW {
        return;
    }
    let app = window.app_handle();
    match event {
        WindowEvent::CloseRequested { api, .. } => {
            let new = !developing() && app.path().app_local_data_dir().is_ok_and(|data| !told(&data));
            if new && !ASKED.swap(true, Ordering::SeqCst) && ask() {
                api.prevent_close();
            }
        }
        WindowEvent::Destroyed => {
            ASKED.store(false, Ordering::SeqCst);
            *ASKS.lock().unwrap_or_else(PoisonError::into_inner) = None;
            crate::follow_along::window_gone();
            unfinished::HERE.closed();
            if stays_here(app) {
                let app = app.clone();
                std::thread::spawn(move || let_go(&app));
            }
        }
        _ => {}
    }
}

/// Puts the question in the window; false when there is none to put it in.
fn ask() -> bool {
    let asks = ASKS.lock().unwrap_or_else(PoisonError::into_inner);
    asks.as_ref().is_some_and(|channel| channel.send(()).is_ok())
}

/// The answer to the first close: kept, and the window closes by it.
pub fn answer(app: &AppHandle, data: &Path, stays: bool) -> Result<(), Failure> {
    settle(app, data, stays)?;
    if let Some(window) = app.get_webview_window(WINDOW) {
        window.destroy().map_err(|problem| Failure::new(FailureCode::ToolFailed, problem.to_string()))?;
    }
    Ok(())
}

/// The question was put away without an answer: the window stays, and the next close asks again.
pub fn put_off() {
    ASKED.store(false, Ordering::SeqCst);
}

/// What only a window uses.
fn let_go(app: &AppHandle) {
    page_times::put_aside(page_times::under_way());
    crate::explorer_page::release_at_exit();
    let _ = crate::chat_page::end();
    crate::game_key::release(app);
    crate::game_key::release_record(app);
    // A window opened again meanwhile keeps its own.
    if alone(app) {
        activity::watched(false);
        held_answers::HERE.clear();
        ready::HERE.let_go();
    }
}

/// The program goes on when its last window has closed, where that is the choice. An end somebody asked for has a code.
pub fn goes_on(app: &AppHandle, event: &RunEvent) {
    if let RunEvent::ExitRequested { code: None, api, .. } = event
        && stays_here(app)
    {
        api.prevent_exit();
    }
}

// ---------------------------------------------------------------- the start, and the icon

/// Whether this start opens no window: it was started with the system, or an update installed from the clock.
fn quietly(data: &Path, words: impl IntoIterator<Item = String>) -> bool {
    let left = |name: &str| {
        let left = data.join(name);
        let lately = left
            .metadata()
            .and_then(|about| about.modified())
            .is_ok_and(|at| SystemTime::now().duration_since(at).is_ok_and(|since| since < BACK_WITHIN));
        let _ = std::fs::remove_file(&left);
        lately
    };
    let (open, quiet) = (left(BACK_OPEN), left(BACK_QUIETLY));
    !open && (quiet || words.into_iter().any(|word| word == QUIET))
}

/// Whether the new version will open a window; None when it was not installed after all.
pub fn come_back(data: &Path, window: Option<bool>) {
    for (name, wanted) in [(BACK_QUIETLY, Some(false)), (BACK_OPEN, Some(true))] {
        let left = data.join(name);
        let _ = if window == wanted { std::fs::write(left, "") } else { std::fs::remove_file(left) };
    }
}

/// The program starts: its icon, and its window unless it was started without one.
pub fn start(app: &tauri::App) -> tauri::Result<()> {
    let quiet = begin(app)?;
    let wanted = {
        let mut begun = BEGUN.lock().unwrap_or_else(PoisonError::into_inner);
        begun.done = true;
        begun.wanted
    };
    if quiet && wanted {
        open(app.handle());
    }
    Ok(())
}

/// Says whether it opened no window.
fn begin(app: &tauri::App) -> tauri::Result<bool> {
    let handle = app.handle();
    icon(handle)?;
    let quiet = stays_here(handle)
        && app.path().app_local_data_dir().is_ok_and(|data| quietly(&data, std::env::args().skip(1)));
    if quiet {
        activity::watched(false);
        if let Ok(data) = app.path().app_local_data_dir() {
            crate::follow_along::listen(handle.clone(), data);
        }
        return Ok(true);
    }
    make(handle).map(|()| false)
}

fn icon(app: &AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, OPEN, "Open D’thorga Companion", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, QUIT, "Quit", true, None::<&str>)?;
    let mut icon = TrayIconBuilder::with_id(ICON)
        .tooltip("D’thorga Companion")
        .menu(&Menu::with_items(app, &[&open, &quit])?)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            OPEN => self::open(app),
            QUIT => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                self::open(tray.app_handle());
            }
        });
    if let Some(picture) = app.default_window_icon() {
        icon = icon.icon(picture.clone());
    }
    icon.build(app)?;
    show_icon(app, stays_here(app));
    Ok(())
}

fn show_icon(app: &AppHandle, shown: bool) {
    if let Some(icon) = app.tray_by_id(ICON) {
        let _ = icon.set_visible(shown);
    }
}

// ---------------------------------------------------------------- with the system

/// Starting with Windows: this person's own list of programs that do. Nothing here needs an administrator.
#[cfg(windows)]
pub mod with_system {
    use super::QUIET;
    use companion_core::failure::{Failure, FailureCode};
    use tauri::AppHandle;
    use windows::Win32::Foundation::ERROR_FILE_NOT_FOUND;
    use windows::Win32::System::Registry::{
        HKEY_CURRENT_USER, REG_SZ, RRF_RT_REG_SZ, RegDeleteKeyValueW, RegGetValueW, RegSetKeyValueW,
    };
    use windows_core::{HSTRING, w};

    const LIST: windows_core::PCWSTR = w!("Software\\Microsoft\\Windows\\CurrentVersion\\Run");

    /// The program's own name, by which the installer takes it off the list again as it is removed.
    fn name(app: &AppHandle) -> HSTRING {
        app.config().product_name.as_deref().unwrap_or("D'thorga Companion").into()
    }

    /// What Windows starts: this very program, with no window.
    pub fn line(program: &str) -> String {
        format!("\"{program}\" {QUIET}")
    }

    /// None in a development build, which is no program to start with a computer.
    pub fn on(app: &AppHandle) -> Option<bool> {
        if tauri::is_dev() {
            return None;
        }
        // SAFETY: the names live through the call, and nothing is asked for but whether the value is there.
        let found = unsafe { RegGetValueW(HKEY_CURRENT_USER, LIST, &name(app), RRF_RT_REG_SZ, None, None, None) };
        Some(found.is_ok())
    }

    pub fn choose(app: &AppHandle, on: bool) -> Result<(), Failure> {
        if tauri::is_dev() {
            return Err(Failure::refused("a development build does not start with Windows"));
        }
        let failed = |problem: String| Failure::new(FailureCode::WriteFailed, problem);
        let done = if on {
            let program = std::env::current_exe().map_err(|problem| failed(problem.to_string()))?;
            let line: Vec<u16> = line(&program.display().to_string()).encode_utf16().chain([0]).collect();
            // SAFETY: `line` is a string of this many bytes with its closing zero, and lives through the call.
            unsafe {
                RegSetKeyValueW(
                    HKEY_CURRENT_USER,
                    LIST,
                    &name(app),
                    REG_SZ.0,
                    Some(line.as_ptr().cast()),
                    u32::try_from(size_of_val(line.as_slice())).unwrap_or_default(),
                )
            }
        } else {
            // SAFETY: the names live through the call.
            unsafe { RegDeleteKeyValueW(HKEY_CURRENT_USER, LIST, &name(app)) }
        };
        if done == ERROR_FILE_NOT_FOUND && !on {
            return Ok(());
        }
        done.ok().map_err(|problem| failed(problem.message()))
    }
}

/// Starting with the desktop (0.255.0): a small file in this person's own autostart folder, where every desktop looks (the XDG autostart
/// specification) and its own settings show it. Only for an AppImage, which is one file that stays where the person put it.
#[cfg(target_os = "linux")]
pub mod with_system {
    use super::QUIET;
    use companion_core::failure::{Failure, FailureCode};
    use std::fs;
    use std::path::PathBuf;
    use tauri::{AppHandle, Manager};

    fn file(app: &AppHandle) -> Option<PathBuf> {
        let folder = app.path().config_dir().ok()?.join("autostart");
        Some(folder.join(format!("{}.desktop", app.config().identifier)))
    }

    fn program(app: &AppHandle) -> Option<String> {
        app.env().appimage?.into_string().ok()
    }

    /// The line that starts this program with no window, its path quoted as the desktop entry specification asks. None for a path that
    /// can't be written in one line.
    pub fn line(program: &str) -> Option<String> {
        if program.chars().any(char::is_control) {
            return None;
        }
        let mut quoted = String::new();
        for c in program.chars() {
            match c {
                '%' => quoted.push('%'),
                '"' | '`' | '$' | '\\' => quoted.push('\\'),
                _ => {}
            }
            quoted.push(c);
        }
        // Every sign of that kind is written twice again, for the file itself.
        let quoted = quoted.replace('\\', r"\\");
        Some(format!("Exec=\"{quoted}\" {QUIET}"))
    }

    /// The whole file.
    pub fn entry(line: &str) -> String {
        format!("[Desktop Entry]\nType=Application\nName=D’thorga Companion\n{line}\nTerminal=false\n")
    }

    /// Whether a file says to start this program: a desktop's own settings switch one off by a word in it.
    pub fn says(text: &str, line: &str) -> bool {
        let has = |one: &str| text.lines().any(|found| found.trim() == one);
        has(line) && !has("Hidden=true") && !has("X-GNOME-Autostart-enabled=false")
    }

    /// None for anything but an AppImage.
    pub fn on(app: &AppHandle) -> Option<bool> {
        let line = line(&program(app)?)?;
        Some(fs::read_to_string(file(app)?).is_ok_and(|text| says(&text, &line)))
    }

    pub fn choose(app: &AppHandle, on: bool) -> Result<(), Failure> {
        let (Some(file), Some(line)) = (file(app), program(app).and_then(|program| line(&program))) else {
            return Err(Failure::refused("only an AppImage can start with the desktop"));
        };
        let failed = |problem: std::io::Error| Failure::new(FailureCode::WriteFailed, problem.to_string());
        if on {
            fs::create_dir_all(file.parent().expect("it has a folder")).map_err(failed)?;
            return fs::write(file, entry(&line)).map_err(failed);
        }
        match fs::remove_file(file) {
            Err(problem) if problem.kind() != std::io::ErrorKind::NotFound => Err(failed(problem)),
            _ => Ok(()),
        }
    }
}

/// Not offered on any other system.
#[cfg(not(any(windows, target_os = "linux")))]
pub mod with_system {
    use companion_core::failure::Failure;
    use tauri::AppHandle;

    pub fn on(_: &AppHandle) -> Option<bool> {
        None
    }

    pub fn choose(_: &AppHandle, _: bool) -> Result<(), Failure> {
        Err(Failure::refused("this can be chosen on Windows and Linux only so far"))
    }
}

#[cfg(test)]
#[path = "tests/by_the_clock.rs"]
mod tests;
