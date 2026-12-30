use super::*;

#[test]
fn a_time_away_is_named_by_its_beginning_and_nothing_else() {
    assert!(well_formed_night("2026-12-29T11:55:03+00:00"));
    for wrong in [
        "",
        "2026-12-29",
        "2026-12-29T11:55:03Z",
        "--json-29T11:55:03+00:00",
        "2026-12-29T11:55:03+00:000",
        "２026-12-29T11:55:03+00:0",
    ] {
        assert!(!well_formed_night(wrong), "{wrong}");
    }
}

#[test]
fn last_words_are_asked_for_by_a_sessions_own_id_and_a_moment() {
    let until = "2026-12-30T07:05:00+00:00";
    assert_eq!(
        last_words_arguments("0e42390c-0830", until).ok().unwrap(),
        ["story", "last-words", "--session=0e42390c-0830", &format!("--until={until}"), "--json"]
    );
    for wrong in ["", "--json", "../other", "a b", "a*", &"a".repeat(201)] {
        assert!(last_words_arguments(wrong, until).is_err(), "{wrong}");
    }
    assert!(last_words_arguments("0e42390c", "now").is_err());
}

#[test]
fn each_choice_of_time_asks_the_kit_for_that_stretch_alone() {
    let asked = |hours, night| arguments(hours, night).ok();
    assert_eq!(asked(None, None).unwrap(), ["story", "show", "--json"]);
    assert_eq!(asked(Some(24), None).unwrap(), ["story", "show", "--hours", "24", "--json"]);
    assert_eq!(
        asked(None, Some("2026-12-29T11:55:03+00:00")).unwrap(),
        ["story", "show", "--night", "2026-12-29T11:55:03+00:00", "--json"]
    );
    assert!(asked(Some(0), None).is_none());
    assert!(asked(Some(169), None).is_none());
    assert!(asked(Some(24), Some("2026-12-29T11:55:03+00:00")).is_none());
}
