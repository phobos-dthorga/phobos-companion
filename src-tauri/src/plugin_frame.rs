//! The frame a plugin's own page runs in (0.135.0, `docs/plugins.md`, slice 3). Its files are served to the window by a scheme of
//! their own, each open page under an address no one can guess, and every answer carries the rules that hold the page in: no
//! commands of the Companion's, no files, no going online, no storage, and nothing around it to read.
//!
//! **What holds is the engine's doing, so it is tried, not trusted**: `tests/frame_trial.rs` attacks a frame served by this very
//! code in the real window engine, each time the gate runs. On Windows, Tauri puts its own command door and that door's key into
//! every frame, so the locks here are the only thing between a page and the Companion's commands.

use std::borrow::Cow;
use std::collections::BTreeMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use tauri::http::{Method, Request, Response, StatusCode, header};

pub const SCHEME: &str = "plugin-page";
/// What the window's frame is allowed, and nothing else: its own scripts. The window's frame uses the same word.
pub const SANDBOX: &str = "allow-scripts";
/// What every page may load from the Companion itself, beside its own files: the script it speaks through, and plain looks in the
/// theme's colours. Served here, so a plugin never brings its own (`plugin_file::DOOR_FILES`).
const DOOR: [(&str, &str); 2] =
    [("companion.js", include_str!("plugin_frame_door.js")), ("companion.css", include_str!("plugin_frame_looks.css"))];
/// How many of its own plugin's reports a page may have running at once.
const ASKING_AT_ONCE: usize = 4;

/// The page that is open: whose it is, and the files it may load, as they were checked when it was opened.
#[derive(Debug)]
pub struct Open {
    /// The name it is served under, and the window's proof that it is this page that asks.
    pub name: String,
    pub plugin: String,
    pub version: String,
    files: BTreeMap<String, Vec<u8>>,
    asking: AtomicUsize,
}

/// One at a time, as the window shows one page at a time: opening another closes the last, however it was left.
static OPEN: Mutex<Option<Arc<Open>>> = Mutex::new(None);

fn open_page() -> MutexGuard<'static, Option<Arc<Open>>> {
    OPEN.lock().unwrap_or_else(PoisonError::into_inner)
}

/// Whether the open page is this plugin's.
pub fn shows(plugin: &str) -> bool {
    open_page().as_ref().is_some_and(|open| open.plugin == plugin)
}

/// Closes the open page when it is this plugin's, so nothing more of it is served.
pub fn close_all_of(plugin: &str) {
    let mut open = open_page();
    if open.as_ref().is_some_and(|open| open.plugin == plugin) {
        *open = None;
    }
}

/// The open page of this name; none once it was closed or another was opened.
pub fn opened(name: &str) -> Option<Arc<Open>> {
    open_page().clone().filter(|open| open.name == name)
}

/// The scheme's own address, as this system's window engine writes it.
pub fn origin() -> String {
    if cfg!(windows) { format!("http://{SCHEME}.localhost") } else { format!("{SCHEME}://localhost") }
}

/// Lets a plugin's page be loaded, and only under the name this answers, until it is closed.
pub fn serve(plugin: &str, version: &str, files: BTreeMap<String, Vec<u8>>) -> String {
    let mut random = [0u8; 16];
    getrandom::fill(&mut random).expect("the system gives random numbers");
    let name = random.iter().map(|byte| format!("{byte:02x}")).collect::<String>();
    *open_page() = Some(Arc::new(Open {
        name: name.clone(),
        plugin: plugin.to_owned(),
        version: version.to_owned(),
        files,
        asking: AtomicUsize::new(0),
    }));
    name
}

/// Closes the page of this name, if it is still the open one; whose it was.
pub fn close(name: &str) -> Option<Arc<Open>> {
    let mut open = open_page();
    if open.as_ref().is_some_and(|open| open.name == name) { open.take() } else { None }
}

/// One thing a page asks for now, counted until it is dropped; none when it already asks for as many as it may.
pub struct Asking(Arc<Open>);

impl Asking {
    pub fn begin(open: &Arc<Open>) -> Option<Self> {
        let asking = Self(open.clone());
        // Counted first and given back by drop, so two that come at once can never both slip under the limit.
        if open.asking.fetch_add(1, Ordering::SeqCst) < ASKING_AT_ONCE { Some(asking) } else { None }
    }
}

impl Drop for Asking {
    fn drop(&mut self) {
        self.0.asking.fetch_sub(1, Ordering::SeqCst);
    }
}

pub fn address(name: &str, file: &str) -> String {
    format!("{}/{name}/{file}", origin())
}

/// What an open page may do, told to the engine with every file. `own` is the page's own address and nothing beside it.
pub fn policy(own: &str) -> String {
    [
        "default-src 'none'".to_owned(),
        format!("script-src {own}"),
        format!("style-src {own} 'unsafe-inline'"),
        format!("img-src {own} data: blob:"),
        format!("font-src {own} data:"),
        format!("media-src {own} data: blob:"),
        format!("connect-src {own}"),
        "frame-src 'none'".to_owned(),
        "worker-src 'none'".to_owned(),
        "object-src 'none'".to_owned(),
        "form-action 'none'".to_owned(),
        "base-uri 'none'".to_owned(),
        "webrtc 'block'".to_owned(),
        format!("sandbox {SANDBOX}"),
    ]
    .join("; ")
}

const PERMISSIONS: &str = "camera=(), microphone=(), geolocation=(), display-capture=(), clipboard-read=(), clipboard-write=(), \
    fullscreen=(), usb=(), serial=(), hid=(), bluetooth=(), midi=(), payment=(), gamepad=(), screen-wake-lock=(), \
    idle-detection=(), local-fonts=(), window-management=(), publickey-credentials-get=(), accelerometer=(), gyroscope=(), \
    magnetometer=()";

fn kind(file: &str) -> &'static str {
    match file.rsplit('.').next().unwrap_or_default().to_ascii_lowercase().as_str() {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "woff2" => "font/woff2",
        "ogg" => "audio/ogg",
        "mp3" => "audio/mpeg",
        "wav" => "audio/wav",
        _ => "text/plain; charset=utf-8",
    }
}

/// Answers one request of the scheme's: a file of an open page, or nothing.
pub fn answer(request: &Request<Vec<u8>>) -> Response<Cow<'static, [u8]>> {
    let path = request.uri().path().trim_start_matches('/');
    let (name, file) = path.split_once('/').unwrap_or((path, ""));
    let open = if request.method() == Method::GET { opened(name) } else { None };
    let content: Option<Cow<'static, [u8]>> =
        open.and_then(|open| match DOOR.iter().find(|(served, _)| *served == file) {
            Some((_, text)) => Some(Cow::Borrowed(text.as_bytes())),
            None => open.files.get(file).map(|bytes| Cow::Owned(bytes.clone())),
        });
    let status = if content.is_some() { StatusCode::OK } else { StatusCode::NOT_FOUND };
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, kind(file))
        .header(header::CONTENT_SECURITY_POLICY, policy(&format!("{}/{name}/", origin())))
        .header("Permissions-Policy", PERMISSIONS)
        .header(header::X_CONTENT_TYPE_OPTIONS, "nosniff")
        .header(header::REFERRER_POLICY, "no-referrer")
        .header(header::X_DNS_PREFETCH_CONTROL, "off")
        .header(header::CACHE_CONTROL, "no-store")
        // The page has no origin of its own, so even its own files count as another's without this.
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .body(content.unwrap_or_default())
        .expect("the answer's headers are plain")
}

/// The program's window builder with the scheme in it; the trial uses the same.
pub fn with_scheme(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    builder.register_uri_scheme_protocol(SCHEME, |_, request| answer(&request))
}

#[cfg(test)]
#[path = "tests/plugin_frame.rs"]
mod tests;
