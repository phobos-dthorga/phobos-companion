use super::*;
use std::sync::atomic::AtomicUsize;

static NEXT: AtomicUsize = AtomicUsize::new(0);

fn folder() -> PathBuf {
    let folder = std::env::temp_dir().join(format!(
        "companion-playing-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    ));
    fs::create_dir_all(&folder).unwrap();
    folder
}

fn programs(names: &[&str]) -> Vec<String> {
    names.iter().map(|&name| name.to_owned()).collect()
}

#[test]
fn a_program_named_for_the_game_is_the_game() {
    let boats = Listed::new("sea-boats", "Sea Boats", None);
    for program in ["SeaBoats.exe", "seaboatswin64.exe", "Sea Boats x64.exe", "SeaBoatsLinux.x86_64", "SeaBoats"] {
        assert!(boats.runs_as(program), "{program}");
    }
    for program in ["SeaBoatsModManager.exe", "SeaBoatsCrashHandler.exe", "Sea.exe", "MySeaBoats.exe", ""] {
        assert!(!boats.runs_as(program), "{program}");
    }
}

#[test]
fn a_game_numbered_another_way_is_the_same_game() {
    let farm = Listed::new("farm-works-25", "Farm Works 25", None);
    assert!(farm.runs_as("FarmWorks2025Game.exe"));
    assert!(farm.runs_as("FarmWorks25.exe"));
    assert!(!farm.runs_as("FarmWorksEditor.exe"));
    // A short name keeps its number: without it, it would begin too many others.
    assert!(!Listed::new("ab3", "Ab 3", None).runs_as("ab.exe"));
}

#[test]
fn a_name_too_short_to_tell_by_is_told_by_steam_alone() {
    let short = Listed::new("go", "Go", Some(7));
    assert!(!short.runs_as("go.exe"));
    assert!(short.is_steams(7, None));
}

#[test]
fn steam_tells_a_game_whose_program_has_another_name() {
    let games = [Listed::new("republic", "Workers of the Republic", None), Listed::new("boats", "Boats", Some(42))];
    let steams = |app: u32, name: &str| Some((app, Some(name.to_owned())));
    let with_steam = programs(&["Steam.exe", "something64.exe"]);
    let long_name = || steams(9, "Workers of the Republic: The Game");
    assert_eq!(running(&games, &with_steam, long_name).as_deref(), Some("Workers of the Republic"));
    assert_eq!(running(&games, &with_steam, || steams(42, "Ships")).as_deref(), Some("Boats"));
    // Steam runs things that are no game on the list, such as a moving desktop picture.
    assert_eq!(running(&games, &with_steam, || steams(5, "Wallpapers")), None);
    assert_eq!(running(&games, &with_steam, || None), None);
}

#[test]
fn steams_note_is_not_asked_when_a_name_tells_or_steam_is_closed() {
    let games = [Listed::new("boats", "Boats", Some(42))];
    let never = || -> Option<(u32, Option<String>)> { panic!("Steam's note was asked for") };
    assert_eq!(running(&games, &programs(&["steam.exe", "boats.exe"]), never).as_deref(), Some("Boats"));
    // The note stays after a crash, so without Steam it says nothing.
    assert_eq!(running(&games, &programs(&["explorer.exe"]), never), None);
}

#[test]
fn a_games_name_is_read_from_steams_own_record_in_any_of_its_folders() {
    let (steam, other) = (folder(), folder());
    fs::create_dir_all(steam.join("steamapps")).unwrap();
    fs::create_dir_all(other.join("steamapps")).unwrap();
    let path = other.display().to_string().replace('\\', r"\\");
    let folders = format!("\"libraryfolders\"\n{{\n\t\"1\"\n\t{{\n\t\t\"path\"\t\t\"{path}\"\n\t}}\n}}\n");
    fs::write(steam.join("steamapps").join("libraryfolders.vdf"), folders).unwrap();
    let record = "\"AppState\"\n{\n\t\"appid\"\t\t\"42\"\n\t\"name\"\t\t\"Sea Boats\"\n}\n";
    fs::write(other.join("steamapps").join("appmanifest_42.acf"), record).unwrap();
    assert_eq!(name_under(&steam, 42).as_deref(), Some("Sea Boats"));
    assert_eq!(name_under(&steam, 43), None);
    fs::remove_dir_all(&steam).unwrap();
    fs::remove_dir_all(&other).unwrap();
}

#[test]
fn it_is_on_until_the_person_says_otherwise() {
    let data = folder();
    assert!(chosen(&data));
    prefs::write_json(&file(&data), &json!({"version": 1, KEY: false})).unwrap();
    assert!(!chosen(&data));
    fs::write(file(&data), "{half").unwrap();
    assert!(chosen(&data), "a file that can't be read is as if nothing was chosen");
    fs::remove_dir_all(&data).unwrap();
}
