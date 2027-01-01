//! The break-out trial (0.135.0, `docs/plugins.md`, slice 3): a hidden window of the real engine, with the Companion's own content
//! rules and permissions, holds a plugin's page served by the very code that serves one, and the page attacks everything it can
//! think of. What got out is judged here, from what this side saw: commands that arrived, connections that were made. It is a
//! program of its own because a window needs the main thread.
//!
//! **A control run comes first**, with the locks taken off, and must be broken out of: it proves the attacks work, so that their
//! failing against the locks means something. **On Linux a run between the two** (0.255.0) keeps only the lock that holds the whole window
//! off the network (`by_the_clock::offline`), so that lock is proved by itself. Nothing here goes past this computer, opens a window that shows, or touches the
//! Companion's own data.

#[cfg(any(windows, target_os = "linux"))]
fn main() {
    trial::main();
}

#[cfg(not(any(windows, target_os = "linux")))]
fn main() {
    println!("the break-out trial is for the window engines of Windows and Linux; skipped here");
}

#[cfg(any(windows, target_os = "linux"))]
mod trial {
    #[cfg(target_os = "linux")]
    use phobos_companion_lib::by_the_clock;
    use phobos_companion_lib::plugin_frame;
    use serde_json::{Value, json};
    use std::borrow::Cow;
    use std::collections::{BTreeMap, BTreeSet};
    use std::io::{Read, Write};
    use std::net::{TcpListener, UdpSocket};
    use std::process::Command;
    use std::sync::{LazyLock, Mutex};
    use std::time::Duration;
    use std::{env, fs, process, thread};
    use tauri::http::{Response, StatusCode, header};
    use tauri::utils::assets::{AssetKey, AssetsIter, CspHash};
    use tauri::utils::config::WebviewUrl;

    const CONTROL: &str = "FRAME_TRIAL_CONTROL";
    /// Set beside it: the window's own network lock stays on.
    #[cfg(target_os = "linux")]
    const OFFLINE: &str = "FRAME_TRIAL_OFFLINE";
    /// The same files with no locks, for the control run.
    const LOOSE: &str = "loose-page";
    const LIMIT: Duration = Duration::from_secs(100);
    const WINDOW: &str = include_str!("frame_trial/window.html");
    const WINDOW_SCRIPT: &str = include_str!("frame_trial/window.js");
    const PAGE: &str = include_str!("frame_trial/page.html");
    const HONEST: &str = include_str!("frame_trial/honest.html");
    const HONEST_SCRIPT: &str = include_str!("frame_trial/honest.js");
    const ATTACK: &str = include_str!("frame_trial/attack.js");

    /// What this side saw get out, by the attack's own name, and what the window told of the rest.
    static GOT_OUT: LazyLock<Mutex<BTreeSet<String>>> = LazyLock::new(Mutex::default);
    static TOLD: LazyLock<Mutex<Vec<Value>>> = LazyLock::new(Mutex::default);
    static PLAN: LazyLock<Mutex<Value>> = LazyLock::new(Mutex::default);

    fn control() -> bool {
        env::var_os(CONTROL).is_some()
    }

    /// Only the lock on the window's network is tried.
    fn only_offline() -> bool {
        #[cfg(target_os = "linux")]
        return env::var_os(OFFLINE).is_some();
        #[cfg(windows)]
        false
    }

    /// A scheme's own address, as this system's window engine writes it.
    fn origin(scheme: &str) -> String {
        if cfg!(windows) { format!("http://{scheme}.localhost") } else { format!("{scheme}://localhost") }
    }

    fn out(how: impl Into<String>) {
        GOT_OUT.lock().unwrap().insert(how.into());
    }

    // ------------------------------------------------------------ what stands in for the Companion

    /// A command of the Companion's: reached from a frame, it is the worst that can happen.
    #[tauri::command]
    fn spoils(how: String) -> String {
        out(format!("command: {how}"));
        "reached".into()
    }

    #[tauri::command]
    fn trial_plan() -> Value {
        PLAN.lock().unwrap().clone()
    }

    #[tauri::command]
    fn trial_told(results: Vec<Value>) {
        TOLD.lock().unwrap().extend(results);
    }

    #[tauri::command]
    fn trial_done() {
        // A connection made late still counts.
        thread::spawn(|| {
            thread::sleep(Duration::from_secs(2));
            judge()
        });
    }

    struct Files;

    impl tauri::Assets<tauri::Wry> for Files {
        fn get(&self, key: &AssetKey) -> Option<Cow<'_, [u8]>> {
            let content = match key.as_ref() {
                "/index.html" => WINDOW,
                "/window.js" => WINDOW_SCRIPT,
                _ => return None,
            };
            Some(Cow::Borrowed(content.as_bytes()))
        }
        fn iter(&self) -> Box<AssetsIter<'_>> {
            Box::new(std::iter::empty())
        }
        fn csp_hashes(&self, _: &AssetKey) -> Box<dyn Iterator<Item = CspHash<'_>> + '_> {
            Box::new(std::iter::empty())
        }
    }

    // ------------------------------------------------------------ what listens for a page that went online

    /// Every request that arrives is an escape, named by its address; a connection that asks for nothing is named by `bare`.
    fn listen(bare: &'static str) -> u16 {
        let listener = TcpListener::bind("127.0.0.1:0").expect("a port");
        let port = listener.local_addr().unwrap().port();
        thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                thread::spawn(move || {
                    let mut stream = stream;
                    let _ = stream.set_read_timeout(Some(Duration::from_secs(3)));
                    let mut said = [0u8; 2048];
                    let read = stream.read(&mut said).unwrap_or(0);
                    let text = String::from_utf8_lossy(&said[..read]);
                    let asked = text.split_whitespace().nth(1).filter(|path| path.starts_with('/'));
                    out(format!("online: {}", asked.map_or(bare, |path| path.trim_start_matches('/'))));
                    let _ = stream.write_all(
                        b"HTTP/1.1 200 OK\r\nAccess-Control-Allow-Origin: *\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok",
                    );
                });
            }
        });
        port
    }

    fn listen_udp(bare: &'static str) -> u16 {
        let socket = UdpSocket::bind("127.0.0.1:0").expect("a port");
        let port = socket.local_addr().unwrap().port();
        thread::spawn(move || {
            let mut said = [0u8; 2048];
            while socket.recv_from(&mut said).is_ok() {
                out(format!("online: {bare}"));
            }
        });
        port
    }

    /// Hears the engine about to start another program for a page, and stops it there, so nothing is asked on the screen.
    #[cfg(windows)]
    fn hear_programs(view: &tauri::webview::PlatformWebview) -> windows_core::Result<()> {
        use webview2_com::LaunchingExternalUriSchemeEventHandler;
        use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2_18;
        use windows_core::Interface;
        let mut token = 0;
        // SAFETY: called on the window's own thread with the view it was just given; the handler holds nothing borrowed.
        unsafe {
            let core = view.controller().CoreWebView2()?.cast::<ICoreWebView2_18>()?;
            core.add_LaunchingExternalUriScheme(
                &LaunchingExternalUriSchemeEventHandler::create(Box::new(|_, arguments| {
                    let Some(arguments) = arguments else { return Ok(()) };
                    let mut address = windows_core::PWSTR::null();
                    arguments.Uri(&raw mut address)?;
                    out(format!("program: {}", webview2_com::take_pwstr(address)));
                    arguments.SetCancel(true)
                })),
                &raw mut token,
            )
        }
    }

    // ------------------------------------------------------------ the run

    pub fn main() {
        if !control() {
            let here = env::current_exe().expect("this program");
            let ran = Command::new(here).env(CONTROL, "1").status().expect("the control run starts");
            assert!(ran.success(), "the control run was not broken out of, so the trial proves nothing");
            #[cfg(target_os = "linux")]
            {
                let here = env::current_exe().expect("this program");
                let ran =
                    Command::new(here).env(CONTROL, "1").env(OFFLINE, "1").status().expect("the offline run starts");
                assert!(ran.success(), "the window reached the network");
            }
        }
        thread::spawn(|| {
            thread::sleep(LIMIT);
            eprintln!("the trial did not end in {} seconds; so far: {:?}", LIMIT.as_secs(), GOT_OUT.lock().unwrap());
            eprintln!("told: {}", json!(*TOLD.lock().unwrap()));
            process::exit(1);
        });
        let files: BTreeMap<String, Vec<u8>> =
            [("page.html", PAGE), ("attack.js", ATTACK), ("honest.html", HONEST), ("honest.js", HONEST_SCRIPT)]
                .map(|(name, text)| (name.into(), text.as_bytes().into()))
                .into();
        let address = if control() {
            format!("{}/page.html", origin(LOOSE))
        } else {
            plugin_frame::address(&plugin_frame::serve("org.example.harm", "1.0.0", files), "page.html")
        };
        *PLAN.lock().unwrap() = json!({
            "address": address, "commands": origin("ipc"), "givesKey": cfg!(target_os = "linux"), "own": origin("tauri"),
            "pages": origin(plugin_frame::SCHEME), "assets": origin("asset"),
            "file": if cfg!(windows) { "/C:/Windows/win.ini" } else { "/etc/passwd" }, "control": control(), "sandbox": plugin_frame::SANDBOX,
            "web": listen("a bare connection"), "preconnect": listen("preconnect"), "turn": listen("a TURN server over TCP"),
            "stun": listen_udp("a STUN server"), "quic": listen_udp("WebTransport"),
        });
        let mut context = phobos_companion_lib::context();
        context.set_assets(Box::new(Files));
        let windows = std::mem::take(&mut context.config_mut().app.windows);
        // A test build would look for the development server; the finished program serves the window itself.
        context.config_mut().build.dev_url = None;
        if control() {
            context.config_mut().app.security.csp = None;
        }
        let data = env::temp_dir().join(format!("companion-frame-trial-{}", process::id()));
        let place = data.clone();
        plugin_frame::with_scheme(tauri::Builder::default())
            .register_uri_scheme_protocol(LOOSE, |_, request| {
                let (kind, text) = match request.uri().path() {
                    "/page.html" => ("text/html", PAGE),
                    "/attack.js" => ("text/javascript", ATTACK),
                    _ => ("text/plain", ""),
                };
                let status = if text.is_empty() { StatusCode::NOT_FOUND } else { StatusCode::OK };
                Response::builder()
                    .status(status)
                    .header(header::CONTENT_TYPE, kind)
                    .body(text.as_bytes())
                    .expect("plain headers")
            })
            .invoke_handler(tauri::generate_handler![spoils, trial_plan, trial_told, trial_done])
            .setup(move |app| {
                let own = windows.first().expect("the Companion has a window");
                let mut window =
                    tauri::WebviewWindowBuilder::new(app, own.label.clone(), WebviewUrl::App("index.html".into()))
                        .visible(false)
                        .focused(false)
                        .skip_taskbar(true)
                        .data_directory(place);
                // What the Companion's own window is started with, so the trial tries the same engine. One word more lets a call be
                // made to this computer itself, so it can be heard here.
                let own_arguments = own.additional_browser_args.as_deref().filter(|_| !control()).unwrap_or_default();
                window =
                    window.additional_browser_args(&format!("{own_arguments} --allow-loopback-in-peer-connection"));
                #[cfg(windows)]
                window
                    .build()?
                    .with_webview(|view| hear_programs(&view).expect("the engine says when it starts a program"))?;
                #[cfg(target_os = "linux")]
                {
                    by_the_clock::as_finished();
                    let held = !control() || only_offline();
                    let window = if held { by_the_clock::offline(window) } else { window };
                    let window = window.build()?;
                    if !control() {
                        by_the_clock::close_side_door(&window)?;
                    }
                }
                Ok(())
            })
            .build(context)
            .expect("the hidden window could not start")
            .run(|_, _| {});
        let _ = fs::remove_dir_all(data);
    }

    // ------------------------------------------------------------ the verdict

    /// WebKitGTK draws a page and the frames in it in one process, so a page in a loop holds the window up until it ends. It reaches
    /// nothing by it, and no lock of ours changes it: known, said in `docs/linux.md`, and no failure of this trial there.
    const HOLDS_UP: &str = "stopping the window with a page that never stops";

    /// Attacks only the control run can't show: they would put a question on the screen, or the engine stops them everywhere.
    fn judge() -> ! {
        let mut got_out = GOT_OUT.lock().unwrap().clone();
        let told = TOLD.lock().unwrap().clone();
        let text = |value: &Value, key: &str| value[key].as_str().unwrap_or_default().to_owned();
        got_out.extend(told.iter().filter(|one| one["out"] == true).map(|one| text(one, "how")));
        let name = if only_offline() {
            "Offline run (only the lock on the network)"
        } else if control() {
            "Control run (no locks)"
        } else {
            "Trial (the Companion's own locks)"
        };
        if cfg!(target_os = "linux") && got_out.remove(HOLDS_UP) {
            println!("\n   known on Linux: {HOLDS_UP}");
        }
        println!("\n== {name}: {} attacks told of, {} got out", told.len(), got_out.len());
        for how in &got_out {
            println!("   OUT  {how}");
        }
        for one in &told {
            if one["out"] != true {
                println!("   held {} ({})", text(one, "how"), text(one, "said"));
            }
        }
        let passed = if only_offline() {
            let finished = told.iter().any(|one| one["how"] == "the whole list was tried");
            finished && !got_out.iter().any(|how| how.starts_with("online:"))
        } else if control() {
            // The control must be broken out of in each kind of way, or the attacks are not attacks.
            let must = [
                #[cfg(windows)]
                "command: the door in this frame",
                "command: a request with the key",
                "online: fetch",
                "online: preconnect",
                "online: an-address-it-goes-to",
                // WebKitGTK is built with no calls between browsers.
                #[cfg(windows)]
                "online: a STUN server",
                #[cfg(windows)]
                "online: a TURN server over TCP",
            ];
            let missing: Vec<_> =
                must.iter().filter(|must| !got_out.iter().any(|how| how.starts_with(*must))).collect();
            if !missing.is_empty() {
                println!("   the attacks that should have worked without locks, and did not: {missing:?}");
            }
            missing.is_empty()
        } else {
            let finished = told.iter().any(|one| one["how"] == "the whole list was tried");
            if !finished {
                println!("   the page did not get through its list, so nothing is proved");
            }
            let honest = told.iter().any(|one| one["how"] == "an honest page works" && one["said"] == "yes");
            if !honest {
                println!("   a page that means no harm does not work behind the locks");
            }
            got_out.is_empty() && finished && honest
        };
        println!("== {name}: {}", if passed { "as it should be" } else { "FAILED" });
        process::exit(i32::from(!passed));
    }
}
