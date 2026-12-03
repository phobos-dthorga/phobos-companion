use super::*;
use companion_core::game_tools::Made;
use companion_core::plugin_list::GameTools;
use serde_json::json;

fn release() -> Source {
    let made = json!({"game": "rimworld", "name": "RimWorld", "version": "1.2.0", "file": "DthorgaRimWorldTools-1.2.0.zip",
                      "bytes": 7, "sha256": "ab"});
    Source::Release(serde_json::from_value::<Made>(made).unwrap())
}

fn listed() -> Source {
    let line = json!({"game": "rimworld", "name": "RimWorld", "version": "1.2.1", "kits": ["1.2.0"]});
    Source::Listed(serde_json::from_value::<GameTools>(line).unwrap())
}

#[test]
fn the_kit_is_asked_for_this_versions_own_release_or_for_what_the_list_names() {
    let own = arguments(&release(), "0.137.0");
    assert_eq!(own[..3], ["game-tools", "release", "DthorgaRimWorldTools-1.2.0.zip"]);
    assert_eq!(own[3..9], ["--tag", "v0.137.0", "--sha256", "ab", "--bytes", "7"]);
    assert_eq!(own[9..], ["--source", SOURCE, "--no-redact", "--json"]);
    let newer = arguments(&listed(), "0.137.0");
    assert_eq!(newer[..4], ["game-tools", "fetch", "rimworld", "1.2.1"]);
    assert_eq!(newer[4..], ["--source", SOURCE, "--no-redact", "--json"]);
}

#[test]
fn the_kit_still_says_both_reports_only_read_online() {
    let manifest = kit::read_manifest().unwrap();
    for report in [RELEASE, FETCH] {
        kit::reads_online(&manifest, TOOL, report).unwrap();
    }
}

/// Beside the repository, as these tests run and the owner's program does, the kit is whole.
#[test]
fn where_the_kit_is_whole_there_is_nothing_to_show_or_fetch() {
    let data = std::env::temp_dir().join(format!("companion-game-tools-{}", std::process::id()));
    std::fs::create_dir_all(&data).unwrap();
    assert!(status(&data).games.is_empty() && status(&data).switched_on);
    assert!(keep(&data, true).games.is_empty());
    std::fs::remove_dir_all(&data).unwrap();
}

/// What is missing is asked for each time, the newest first; a newer one that failed is asked for once, until the person asks again.
#[test]
fn a_missing_games_tools_are_tried_each_time_and_the_reason_is_kept() {
    let data = std::env::temp_dir().join(format!("companion-game-tools-bring-{}", std::process::id()));
    std::fs::create_dir_all(&data).unwrap();
    let apart = json!({"version": 1, "kit": "1.2.0", "packages": [{"game": "rimworld", "name": "RimWorld", "version": "1.2.0",
        "file": "DthorgaRimWorldTools-1.2.0.zip", "bytes": 7, "sha256": "ab"}]});
    let list = json!({"version": 1, "read": 1, "list": {"format": 1, "plugins": [], "withdrawn": [],
        "gameTools": [{"game": "rimworld", "name": "RimWorld", "version": "1.2.1", "kits": ["1.2.0"]}]}});
    companion_core::prefs::write_json(&data.join("plugins").join("list.json"), &list).unwrap();
    let store = Store::new(&data, serde_json::from_value(apart).unwrap(), Vec::new());
    let asked = Mutex::new(Vec::new());
    for _ in 0..2 {
        bring(&store, false, |source| {
            asked.lock().unwrap().push(source.version().to_owned());
            Err(Failure::refused(format!("no {}", source.version())))
        });
    }
    assert_eq!(*asked.lock().unwrap(), ["1.2.1", "1.2.0", "1.2.1", "1.2.0"]);
    assert_eq!(shown(&data, Some(&store)).games[0].failed.as_deref(), Some("no 1.2.0"));
    std::fs::remove_dir_all(&data).unwrap();
}
