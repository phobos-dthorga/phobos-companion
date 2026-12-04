use super::*;
use crate::plugin_file::tests::shared_cases;

const CASES: &str = include_str!("../../../../external/phobos-modkit/fixtures/plugins/parts.json");

fn read_as(folder: &str, value: &Value) -> Result<Part, String> {
    read(&format!("{folder}/x.json"), value.to_string().as_bytes()).unwrap()
}

#[test]
fn the_shared_cases_come_out_as_the_kit_reads_them() {
    let held: Value = serde_json::from_str(CASES).unwrap();
    let mut count = 0;
    for folder in ["charts", "words", "games"] {
        let own: Vec<Value> =
            held["cases"].as_array().unwrap().iter().filter(|case| case["for"] == folder).cloned().collect();
        for (name, value, ok) in shared_cases(&held["base"][folder], &Value::Array(own)) {
            let read = read_as(folder, &value);
            assert_eq!(read.is_ok(), ok, "{folder}, {name}: {read:?}");
            count += 1;
        }
    }
    assert_eq!(count, held["cases"].as_array().unwrap().len());
    assert!(count > 80);
}

#[test]
fn a_list_never_passes_for_named_parts() {
    let held: Value = serde_json::from_str(CASES).unwrap();
    let mut charts = held["base"]["charts"].clone();
    charts["columns"][0] = serde_json::json!(["size", "MB"]);
    assert!(read_as("charts", &charts).unwrap_err().contains("a list stands"));
    assert!(read_as("games", &serde_json::json!([1])).is_err());
}

#[test]
fn a_file_too_large_is_refused_before_it_is_read_and_no_other_file_is_one() {
    let large = vec![b' '; MAX_PART as usize + 1];
    assert!(read("charts/x.json", &large).unwrap().unwrap_err().contains("larger"));
    assert!(read("words/x.json", &large).unwrap().unwrap_err().contains("can't be read"));
    assert!(read("themes/x.json", b"{}").is_none());
}

#[test]
fn a_place_is_said_as_the_tool_kit_takes_it() {
    let game = serde_json::json!({
        "id": "x", "name": "X", "places": {"saves": {"in": "saved-games", "path": "Maker/X"}, "log": {"in": "install", "path": "x.log"}}
    });
    let Part::Game(game) = read_as("games", &game).unwrap() else { panic!() };
    assert_eq!(game.places[&PlaceKind::Saves].said(), "saved-games:Maker/X");
    assert_eq!(game.places[&PlaceKind::Log].said(), "install:x.log");
}
