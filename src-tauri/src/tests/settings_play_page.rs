use serde_json::json;

use super::*;

fn manifest(surface: &str) -> Value {
    json!({"data": {"commands": [
        {"name": "other-settings", "game": "h", "reports": [{"name": "summary", "effect": "reads", "surface": SURFACE}]},
        {"name": "game-settings", "game": "g", "reports": [
            {"name": "summary", "effect": "reads", "surface": surface},
            {"name": "put-back", "effect": "owner-press", "surface": surface},
        ]},
    ]}})
}

#[test]
fn the_reader_is_found_by_its_surface_for_this_game_alone() {
    assert_eq!(tool_of(&manifest(SURFACE), "g").as_deref(), Some("game-settings"));
    assert_eq!(tool_of(&manifest("mods"), "g"), None);
    assert_eq!(tool_of(&manifest(SURFACE), "elsewhere"), None);
}

#[test]
fn a_file_goes_back_only_beside_the_state_the_owner_was_shown() {
    assert_eq!(
        put_back_arguments("game-settings", "Mod_1_A.xml", "20261203-120000", None),
        ["game-settings", "put-back", "Mod_1_A.xml", "--from", "20261203-120000", "--no-redact", "--json"]
    );
    let applied = put_back_arguments("game-settings", "Mod_1_A.xml", NEWEST, Some("none"));
    assert_eq!(applied[5..8], ["--expect", "none", "--apply"]);
}

#[test]
fn only_what_a_history_offered_can_be_put_back() {
    let data = json!({"changes": [{"file": "Mod_1_A.xml", "from": "20261203-120000"}, {"file": "Mod_2_B.xml"}]});
    assert_eq!(offered_by("g", &data), [("g".to_owned(), "Mod_1_A.xml".to_owned(), "20261203-120000".to_owned())]);
    keep(&OFFERED, |(of, ..)| of != "g-test", offered_by("g-test", &data));
    for (file, from) in [("Mod_1_A.xml", "20261204-120000"), ("Mod_2_B.xml", "20261203-120000"), ("../x", NEWEST)] {
        assert!(put_back("g-test", file, from, None).is_err(), "{file} {from}");
    }
    assert!(put_back("g-test", "Mod_1_A.xml", "20261203-120000", Some("not a hash")).is_err());
}

#[test]
fn times_states_and_names_are_what_they_say() {
    assert!(copy_time("20261203-120000") && copy_time(NEWEST));
    assert!(!copy_time("2026-12-03") && !copy_time("20261203-12000x"));
    assert!(state_of_file("none") && state_of_file(&"a1".repeat(32)));
    assert!(!state_of_file("--apply") && !state_of_file("a1"));
    assert!(plain_name("HugsLib/ModSettings.xml#Some Mod") && !plain_name("--reveal") && !plain_name("a\nb"));
}

#[test]
fn a_shown_value_is_the_one_asked_for() {
    let data = json!({"files": [{"key": "Mod_1_A.xml", "values": [{"key": "apiKey", "value": "abc"}]}]});
    assert_eq!(value_in(&data, "Mod_1_A.xml", "apiKey").as_deref(), Some("abc"));
    assert_eq!(value_in(&data, "Mod_1_A.xml", "other"), None);
    assert_eq!(value_in(&data, "Mod_2_B.xml", "apiKey"), None);
    assert_eq!(named_by("g", &data), [("g".to_owned(), "Mod_1_A.xml".to_owned())]);
    assert!(reveal("g-test", "Mod_9_Z.xml", "apiKey").is_err());
}
