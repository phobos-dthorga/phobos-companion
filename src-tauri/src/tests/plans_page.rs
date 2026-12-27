use super::*;
use crate::newest_save::{READS, arguments};
use companion_core::kit::Offered;
use serde_json::json;

fn manifest(effect: &str) -> serde_json::Value {
    json!({ "data": { "commands": [
        { "name": "rimworld-save", "game": "rimworld", "reports": [
            { "name": "summary", "effect": "reads", "surface": "save" },
            { "name": "plans", "effect": effect, "surface": SURFACE }
        ] }
    ] } })
}

#[test]
fn the_newest_save_is_asked_for_and_nothing_typed_is_sent() {
    assert_eq!(arguments("rimworld-save", REPORT), ["rimworld-save", "plans", "--json"]);
}

#[test]
fn the_reader_is_found_by_its_surface_and_only_while_it_reads() {
    assert_eq!(
        kit::offered(&manifest(READS), "rimworld", SURFACE, REPORT, READS),
        Offered::Tool("rimworld-save".to_owned())
    );
    assert_eq!(kit::offered(&manifest(READS), "kenshi", SURFACE, REPORT, READS), Offered::Missing);
    assert!(matches!(kit::offered(&manifest("writes"), "rimworld", SURFACE, REPORT, READS), Offered::Changed(_)));
}
