use super::*;
use serde_json::json;
use std::collections::BTreeMap;
use std::path::PathBuf;

fn zed() -> GamePlaces {
    let mut places = BTreeMap::new();
    places.insert("data".to_owned(), PathBuf::from("/games/zed"));
    GamePlaces { name: "Zed Game".to_owned(), steam_app_id: Some(108600), places }
}

#[test]
fn a_listing_says_which_folder_the_workshops_mods_are_in() {
    let own = json!({"source": "local", "folder": "/lib/steamapps/common/Zed/Mods/own"});
    let theirs = json!({"source": "workshop", "folder": "/lib/steamapps/workshop/content/108600/42/mods/theirs"});
    let content = PathBuf::from("/lib/steamapps/workshop/content/108600");
    assert_eq!(content_in(&json!({"mods": [own, theirs]})), Some(content));
    assert_eq!(content_in(&json!({"mods": [own]})), None);
}

#[test]
fn the_check_passes_the_name_the_id_the_data_folder_and_steam_only_when_asked() {
    assert_eq!(
        check_arguments(&zed(), true, false),
        [
            "mod-list",
            "check",
            "--name=Zed Game",
            "--app-id=108600",
            "--data",
            "/games/zed",
            "--online",
            "--no-redact",
            "--json"
        ]
    );
    let bare = GamePlaces { name: "Ar".to_owned(), ..GamePlaces::default() };
    assert_eq!(check_arguments(&bare, false, false), ["mod-list", "check", "--name=Ar", "--no-redact", "--json"]);
}

#[test]
fn known_problems_are_asked_for_only_while_the_switch_is_on() {
    let bare = GamePlaces { name: "Ar".to_owned(), ..GamePlaces::default() };
    assert_eq!(
        check_arguments(&bare, false, true),
        ["mod-list", "check", "--name=Ar", "--known", "--no-redact", "--json"]
    );
    assert_eq!(
        known_feed_arguments(&[PathBuf::from("first")]),
        ["feeds", "read", "--root", "first", "--from", "published", "--json"]
    );
}

#[test]
fn a_change_and_an_undo_always_apply_and_keep_the_window_s_text_one_argument() {
    let change = fix_arguments(&zed(), "default", "remove", "--evil mod id");
    assert!(change.contains(&"--list=default".to_owned()));
    assert!(change.contains(&"--remove=--evil mod id".to_owned()));
    assert!(change.contains(&"--apply".to_owned()));
    let undo = undo_arguments(&zed(), "save:Sandbox/Run 1");
    assert!(undo.contains(&"--list=save:Sandbox/Run 1".to_owned()));
    assert!(undo.contains(&"--apply".to_owned()));
}

#[test]
fn the_check_names_the_changes_lists_and_workshop_pages_it_offers() {
    let data = json!({
        "lists": [{"key": "active", "writable": true}, {"key": "presets", "writable": false}],
        "problems": [
            {"fixes": [{"action": "remove", "list_key": "active", "id": "example.gone"}], "workshop_id": "3820401180"},
            {"fixes": [], "workshop_id": "not a number"},
        ]
    });
    let (changes, lists, numbers) = offered_by("rimworld", &data);
    assert_eq!(changes, [("rimworld".to_owned(), "active".to_owned(), "remove".to_owned(), "example.gone".to_owned())]);
    assert_eq!(lists, [("rimworld".to_owned(), "active".to_owned())]);
    assert_eq!(numbers, ["3820401180"]);
}

#[test]
fn only_offered_changes_known_lists_and_named_pages_are_accepted() {
    assert!(change("rimworld", "active", "delete", "x", None).is_err());
    assert!(change("rimworld", "active", "remove", "never.offered", None).is_err());
    assert!(change("../evil", "active", "remove", "x", None).is_err());
    assert!(undo("rimworld", "never-checked", None).is_err());
    assert!(open_in_steam("123456789").is_err());
    assert!(open_in_steam("steam://evil").is_err());
}

#[test]
fn text_and_numbers_are_checked_for_shape() {
    assert!(sane_text("Some Workshop Mod's Name"));
    assert!(!sane_text("two\nlines"));
    assert!(!sane_text("   "));
    assert!(workshop_number("3820401180"));
    assert!(!workshop_number("12345"));
    assert!(!workshop_number("38204O1180"));
    assert_eq!(steam_page("3820401180"), "steam://url/CommunityFilePage/3820401180");
}

#[test]
fn the_editor_lists_every_mod() {
    assert_eq!(
        mods_arguments(&zed()),
        ["mod-list", "mods", "--name=Zed Game", "--app-id=108600", "--data", "/games/zed", "--no-redact", "--json"]
    );
}

#[test]
fn the_sort_writes_only_when_asked_and_rules_keep_the_window_s_text_one_argument() {
    let preview = sort_arguments(&zed(), "default", false, false);
    assert!(!preview.contains(&"--apply".to_owned()) && !preview.contains(&"--full".to_owned()));
    let written = sort_arguments(&zed(), "default", true, true);
    assert!(written.contains(&"--apply".to_owned()) && written.contains(&"--full".to_owned()));
    let after = add_rule_arguments(&zed(), "Some Mod", "after", "--drop 1");
    assert!(after.contains(&"--mod=Some Mod".to_owned()));
    assert!(after.contains(&"--after=--drop 1".to_owned()));
    let top = add_rule_arguments(&zed(), "x", "top", "");
    assert!(top.contains(&"--top".to_owned()) && top.contains(&"--apply".to_owned()));
    assert!(drop_rule_arguments(&zed(), 2).windows(2).any(|pair| pair == ["--drop", "2"]));
}

#[test]
fn a_listing_names_its_mods_entries_and_the_lists_the_kit_changes() {
    let data = json!({
        "mods": [{"id": "example.inn"}],
        "lists": [
            {"key": "active", "writable": true, "entries": [{"id": "example.gone"}]},
            {"key": "presets", "writable": false, "entries": []},
        ]
    });
    let (ids, lists) = known_by("rimworld", &data);
    assert_eq!(
        ids,
        [("rimworld".to_owned(), "example.inn".to_owned()), ("rimworld".to_owned(), "example.gone".to_owned())]
    );
    assert_eq!(lists, [("rimworld".to_owned(), "active".to_owned())]);
}

#[test]
fn save_refuses_mods_and_lists_no_listing_named() {
    let was = ["never.listed".to_owned()];
    assert!(write("rimworld", "active", &["x".to_owned()], &was, None).is_err());
    assert!(write("rimworld", "never.a.list", &was, &was, None).is_err());
}

#[test]
fn the_sort_and_rules_refuse_unknown_lists_mods_kinds_and_numbers() {
    assert!(sort("rimworld", "never.listed", false, true, None).is_err());
    assert!(add_rule("rimworld", "x", "sideways", "y").is_err());
    assert!(add_rule("rimworld", "never.listed", "after", "also.never").is_err());
    assert!(drop_rule("rimworld", 0).is_err());
    assert!(drop_rule("rimworld", MAX_RULE + 1).is_err());
}

#[test]
fn save_hands_the_kit_the_whole_list_on_its_input_never_as_arguments() {
    let ids: Vec<String> = ["ludeon.rimworld", "Some Mod With Spaces"].iter().map(|s| (*s).to_owned()).collect();
    let was: Vec<String> = vec!["ludeon.rimworld".to_owned()];
    let input: serde_json::Value = serde_json::from_slice(&write_input(&ids, &was).unwrap()).unwrap();
    assert_eq!(input["ids"][1], "Some Mod With Spaces");
    assert_eq!(input["was"][0], "ludeon.rimworld");
    let twice: Vec<String> = vec!["a".to_owned(), "a".to_owned()];
    assert!(write_input(&twice, &was).is_err());
    assert!(write_input(&["a\nb".to_owned()], &was).is_err());
    let too_many: Vec<String> = (0..=MAX_WRITTEN).map(|n| format!("m{n}")).collect();
    assert!(write_input(&too_many, &was).is_err());
    // An unread list is refused before the kit is asked.
    assert!(write("no-such-game-here", "active", &ids, &was, None).is_err());
}
