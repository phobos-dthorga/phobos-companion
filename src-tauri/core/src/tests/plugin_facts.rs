use super::*;
use serde_json::json;

const CASES: &str = include_str!("../../../../external/phobos-modkit/fixtures/plugins/facts.json");

#[test]
fn the_shared_cases_come_out_as_the_kit_reads_them() {
    let held: Value = serde_json::from_str(CASES).unwrap();
    let cases = held["cases"].as_array().unwrap();
    assert!(cases.len() > 25);
    for case in cases {
        let surface = case["for"].as_str().unwrap();
        let data = json!({ surface: case["facts"] });
        let read = if surface == HOME { home(&data).map(|_| ()) } else { atlas(&data).map(|_| ()) };
        assert_eq!(read.is_ok(), case["ok"].as_bool().unwrap(), "{}: {read:?}", case["name"]);
    }
}

#[test]
fn a_report_for_a_page_that_gives_it_nothing_says_so() {
    assert!(home(&json!({})).unwrap_err().contains("no data.home"));
    assert!(atlas(&json!({"atlas": null})).unwrap_err().contains("no data.atlas"));
}

#[test]
fn a_place_is_handed_on_as_it_was_said() {
    let facts =
        atlas(&json!({"atlas": {"places": [{"title": "x", "at": 7}, {"title": "y", "at": [1, -2.5]}]}})).unwrap();
    assert_eq!(facts.places[0].at, At::Tile(7));
    assert_eq!(json!(facts.places[1].at), json!([1.0, -2.5]));
    assert_eq!(json!(facts.places[0].role), "neutral");
}
