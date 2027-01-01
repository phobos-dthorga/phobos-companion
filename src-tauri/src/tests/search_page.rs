use super::*;
use serde_json::json;
use std::path::PathBuf;

fn manifest(effect: &str, surface: &str) -> Value {
    json!({"data": {"commands": [
        {"name": "search", "game": null, "reports": [
            {"name": "sources", "effect": "reads", "surface": "search"},
            {"name": "overview", "effect": effect, "surface": surface},
        ]},
        {"name": "private-search", "game": null, "reports": [
            {"name": "sources", "effect": "reads", "surface": "search", "offered": false},
            {"name": "switch", "effect": "owner-press", "surface": "search", "offered": false},
        ]},
    ]}})
}

fn game() -> GameWhere {
    GameWhere {
        id: "some-game".to_owned(),
        name: "Some Game".to_owned(),
        app_id: Some(42),
        data: None,
        roots: vec![PathBuf::from("repos/one")],
    }
}

#[test]
fn a_report_runs_only_while_the_manifest_says_it_reads_with_the_surface() {
    assert!(offered(&manifest("reads", "search"), COMMAND, "overview").unwrap());
    assert!(offered(&manifest("writes", "search"), COMMAND, "overview").is_err());
    assert!(offered(&manifest("reads", "other"), COMMAND, "overview").is_err());
    assert!(!offered(&manifest("reads", "search"), COMMAND, "group").unwrap(), "a report the kit lacks is not offered");
    assert!(!offered(&json!({"data": {"commands": []}}), COMMAND, "overview").unwrap());
    assert!(offered(&manifest("reads", "search"), OWN, SOURCES).unwrap());
    assert!(offered(&manifest("reads", "search"), OWN, SWITCH).is_err(), "a switch is never run as a reading");
}

#[test]
fn the_words_are_one_line_of_a_sane_length_in_a_mode_offered() {
    assert_eq!(
        checked_words("  steel mod:Core ", "letters").unwrap(),
        Words { words: "steel mod:Core".into(), mode: "letters" }
    );
    assert!(checked_words("", "words").is_err());
    assert!(checked_words("a\nb", "words").is_err());
    assert!(checked_words(&"x".repeat(MAX_WORDS + 1), "words").is_err());
    assert!(checked_words("steel", "regex").is_err());
}

#[test]
fn contexts_come_from_a_fixed_list_and_only_play_asks_the_games_sources() {
    assert!(asks_kit("play").unwrap());
    assert!(asks_kit("everywhere").unwrap());
    assert!(asks_kit("page").unwrap());
    assert!(!asks_kit("code").unwrap());
    assert!(!asks_kit("help").unwrap());
    assert!(!asks_kit("records").unwrap(), "the person's own records are asked by their own command");
    assert!(asks_kit("anywhere").is_err());
}

#[test]
fn window_text_reaches_the_kit_as_one_argument_each() {
    let words = checked_words("--rebuild steel", "words").unwrap();
    let arguments = question(OVERVIEW, &game(), Some("-odd save"), &words).json();
    assert_eq!(
        arguments,
        [
            "search",
            "overview",
            "--game=some-game",
            "--name=Some Game",
            "--app-id",
            "42",
            "--root",
            "repos/one",
            "--save=-odd save",
            "--words=--rebuild steel",
            "--mode",
            "words",
            "--json"
        ]
    );
}

#[test]
fn a_source_group_page_and_save_are_checked() {
    assert!(checked_source("data").is_ok());
    assert!(checked_source("recordings").is_ok());
    assert!(checked_source("snapshot").is_err());
    assert_eq!(checked_group("").unwrap(), "");
    assert!(checked_group("a\nb").is_err());
    assert!(checked_page(0).is_err());
    assert!(checked_page(MAX_PAGE + 1).is_err());
    assert_eq!(checked_save(Some("Colony 4")).unwrap(), Some("Colony 4"));
    assert_eq!(checked_save(Some("")).unwrap(), None);
    assert!(checked_save(Some("..\\elsewhere")).is_err());
}

#[test]
fn a_persons_own_records_are_asked_with_no_game_and_text_as_one_argument_each() {
    let words = checked_words("--source=chats repo:companion", "letters").unwrap();
    let arguments = own_question(OVERVIEW, &words).json();
    assert_eq!(arguments[..3], ["private-search", "overview", "--games"]);
    assert_eq!(arguments[4..], ["--words=--source=chats repo:companion", "--mode", "letters", "--json"]);
    assert!(!arguments.iter().any(|a| a.starts_with("--game=")));
}

#[test]
fn only_a_place_a_match_gave_is_opened() {
    let arguments = own_opening("chats", "ae20154890021b6ef222", 4_294_967_297, 2, 20).unwrap().done();
    assert_eq!(
        arguments[4..],
        [
            "--source",
            "chats",
            "--unit",
            "ae20154890021b6ef222",
            "--spot",
            "4294967297",
            "--before",
            "2",
            "--after",
            "20"
        ]
    );
    for unit in ["", "../elsewhere", "--json", &"a".repeat(MAX_UNIT + 1)] {
        assert!(own_opening("chats", unit, 1, 2, 2).is_err(), "{unit}");
    }
    assert!(own_opening("save", "ae20", 1, 2, 2).is_err(), "a game's source is not one of the person's own");
    assert!(own_opening("chats", "ae20", 1, MAX_AROUND + 1, 2).is_err());
}

#[test]
fn only_the_three_switches_reach_the_kit() {
    for what in ["records", "answers", "", "--to"] {
        assert!(own_switch(what, true).unwrap_err().detail.contains("not one of the switches"), "{what}");
    }
}
