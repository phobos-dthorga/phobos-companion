use super::*;

fn folder(name: &str) -> PathBuf {
    let folder = std::env::temp_dir().join(format!("companion-by-the-clock-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(&folder).unwrap();
    folder
}

#[test]
fn closing_stays_until_the_person_chooses_and_is_told_once() {
    let data = folder("choice");
    assert!(stays(&data), "the owner's choice: it starts at staying");
    assert!(!told(&data));
    choose(&data, false).unwrap();
    assert_eq!((stays(&data), told(&data)), (false, true));
    choose(&data, true).unwrap();
    assert_eq!((stays(&data), told(&data)), (true, true));
    std::fs::write(file(&data), "{").unwrap();
    assert!(stays(&data), "a file that can't be read is as if nothing was chosen");
    std::fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_start_opens_no_window_only_when_told_to_or_after_an_update_from_the_clock() {
    let data = folder("start");
    let none = || Vec::<String>::new();
    assert!(!quietly(&data, none()));
    assert!(quietly(&data, vec![QUIET.to_owned()]));
    come_back(&data, Some(false));
    assert!(quietly(&data, none()), "the version an update brought");
    assert!(!quietly(&data, none()), "and only that once");
    come_back(&data, Some(false));
    come_back(&data, None);
    assert!(!quietly(&data, none()), "it was not installed after all");
    come_back(&data, Some(true));
    assert!(
        !quietly(&data, vec![QUIET.to_owned()]),
        "installed from the window, by one that was started with the system"
    );
    assert!(quietly(&data, vec![QUIET.to_owned()]), "and only that once");
    let old = std::fs::File::create(data.join(BACK_QUIETLY)).unwrap();
    old.set_modified(SystemTime::now() - 2 * BACK_WITHIN).unwrap();
    drop(old);
    assert!(!quietly(&data, none()), "one from a start that never came");
    std::fs::remove_dir_all(&data).unwrap();
}

#[test]
fn the_window_is_made_by_the_program_from_the_settings_file() {
    let config: serde_json::Value = serde_json::from_str(include_str!("../../tauri.conf.json")).unwrap();
    let windows = config["app"]["windows"].as_array().unwrap();
    assert_eq!(windows.len(), 1);
    assert_eq!((windows[0]["label"].as_str(), windows[0]["create"].as_bool()), (Some(WINDOW), Some(false)));
}

#[cfg(target_os = "linux")]
#[test]
fn a_desktop_starts_it_with_no_window_and_its_path_whole() {
    use with_system::{entry, line, says};
    assert_eq!(line("/home/a b/c.AppImage").unwrap(), "Exec=\"/home/a b/c.AppImage\" --by-the-clock");
    // As the desktop entry specification writes them: a sign quoted once for the command and once for the file.
    assert_eq!(line("/a%b$c\\d").unwrap(), "Exec=\"/a%%b\\\\$c\\\\\\\\d\" --by-the-clock");
    assert!(line("/a\nExec=else").is_none());
    let own = line("/a").unwrap();
    assert!(says(&entry(&own), &own));
    assert!(!says(&entry(&own), &line("/moved").unwrap()), "an AppImage that was moved");
    for off in ["Hidden=true", "X-GNOME-Autostart-enabled=false"] {
        assert!(!says(&format!("{}{off}\n", entry(&own)), &own), "switched off in the desktop's own settings");
    }
}

#[cfg(windows)]
#[test]
fn windows_starts_it_with_no_window_and_its_path_whole() {
    assert_eq!(with_system::line("C:\\Program Files\\a b\\c.exe"), "\"C:\\Program Files\\a b\\c.exe\" --by-the-clock");
}
