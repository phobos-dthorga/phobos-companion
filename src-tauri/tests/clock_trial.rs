//! The window closed and opened again for real (0.246.0; `docs/companion-squared.md`, SQ28): the program's own code makes, closes and makes
//! its window, which never shows here, under a name and in a data folder of the trial's own. A program of its own because a window needs
//! the main thread. What a person sees of it (the icon, the question) is for the test list.

#[cfg(any(windows, target_os = "linux"))]
fn main() {
    trial::main();
}

#[cfg(not(any(windows, target_os = "linux")))]
fn main() {
    println!("the window's trial is for Windows and Linux; skipped here");
}

#[cfg(any(windows, target_os = "linux"))]
mod trial {
    use companion_core::unfinished::{HERE, Item};
    use phobos_companion_lib::by_the_clock;
    use std::path::Path;
    use std::sync::atomic::{AtomicU32, Ordering};
    use std::time::{Duration, Instant};
    use std::{fs, process, thread};
    use tauri::ipc::{Channel, InvokeResponseBody};
    use tauri::{AppHandle, Manager};

    const LIMIT: Duration = Duration::from_secs(60);
    static ASKED: AtomicU32 = AtomicU32::new(0);

    fn until(what: &str, holds: impl Fn() -> bool) {
        let began = Instant::now();
        while !holds() {
            assert!(began.elapsed() < Duration::from_secs(15), "waited too long until {what}");
            thread::sleep(Duration::from_millis(20));
        }
    }

    fn close(app: &AppHandle) {
        app.get_webview_window(by_the_clock::WINDOW).expect("there is a window").close().unwrap();
    }

    fn watch() {
        by_the_clock::watch(Channel::new(|_: InvokeResponseBody| {
            ASKED.fetch_add(1, Ordering::SeqCst);
            Ok(())
        }));
    }

    /// Everything a person can do with the window, one after another.
    fn steps(app: &AppHandle, data: &Path) {
        let gone = || by_the_clock::alone(app);
        until("the window is made", || !gone());
        // The first close asks, and the window stays until it is answered.
        watch();
        close(app);
        until("the question is asked", || ASKED.load(Ordering::SeqCst) == 1);
        thread::sleep(Duration::from_millis(300));
        assert!(!gone(), "the first close waits for the answer");
        by_the_clock::put_off();
        close(app);
        until("a question put away is asked again", || ASKED.load(Ordering::SeqCst) == 2);
        by_the_clock::answer(app, data, true).unwrap();
        until("the window goes", gone);
        // Let the event that would have ended the program come and go.
        thread::sleep(Duration::from_millis(300));

        by_the_clock::open(app);
        by_the_clock::open(app);
        until("the window is back", || !gone());
        watch();
        // Told a moment before the close, as a person who types and closes at once (0.248.0).
        let place = "dthorga://chat/sample";
        assert_eq!(HERE.open(data).place, None);
        HERE.settled();
        HERE.at(place).unwrap();
        let half = Item {
            address: place.to_owned(),
            about: "A message".to_owned(),
            begins: "Half a".to_owned(),
            content: serde_json::json!({ "words": "Half a sentence" }),
        };
        HERE.item("chat/sample", Some(half.clone())).unwrap();
        close(app);
        until("a second close asks nothing", gone);
        assert_eq!(ASKED.load(Ordering::SeqCst), 2);
        // The window's end wrote it before anything of it went, and the next one finds it.
        thread::sleep(Duration::from_millis(300));
        let left = HERE.open(data);
        assert_eq!((left.place.as_deref(), left.suddenly), (Some(place), false));
        assert_eq!(left.items.iter().map(|one| &one.item).collect::<Vec<_>>(), [&half]);
        HERE.settled();

        by_the_clock::open(app);
        until("the window is back again", || !gone());
        by_the_clock::settle(app, data, false).unwrap();
        println!("closed, opened and closed again; now the close that ends it");
        close(app);
    }

    pub fn main() {
        by_the_clock::as_finished();
        thread::spawn(|| {
            thread::sleep(LIMIT);
            eprintln!("the trial did not end");
            process::exit(1);
        });
        let mut context = phobos_companion_lib::context();
        let config = context.config_mut();
        config.identifier = format!("org.phobosdthorga.companion.clock-trial-{}", process::id());
        config.product_name = Some("D'thorga Companion's window trial".into());
        config.build.dev_url = None;
        for own in &mut config.app.windows {
            (own.visible, own.focus, own.skip_taskbar) = (false, false, true);
        }
        let app = tauri::Builder::default()
            .on_window_event(by_the_clock::window_event)
            .plugin(tauri_plugin_global_shortcut::Builder::new().build())
            .setup(|app| {
                by_the_clock::start(app)?;
                let (app, data) = (app.handle().clone(), app.path().app_local_data_dir()?);
                fs::create_dir_all(&data)?;
                thread::spawn(move || {
                    let done = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| steps(&app, &data)));
                    if done.is_err() {
                        process::exit(1);
                    }
                });
                Ok(())
            })
            .build(context)
            .expect("the hidden window could not start");
        let data = app.path().app_local_data_dir().unwrap();
        // A close that should have ended the program and did not is caught by the limit above.
        let code = app.run_return(|app, event| by_the_clock::goes_on(app, &event));
        assert!(data.ends_with(format!("org.phobosdthorga.companion.clock-trial-{}", process::id())));
        // The window's engine lets go of its own files a moment after the window.
        for _ in 0..50 {
            if fs::remove_dir_all(&data).is_ok() || !data.exists() {
                break;
            }
            thread::sleep(Duration::from_millis(100));
        }
        assert_eq!(code, 0);
        println!("the window's trial passed");
    }
}
