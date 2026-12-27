use super::*;
use serde_json::json;

#[test]
fn a_notes_words_are_the_kits_and_a_refusal_is_said() {
    assert_eq!(words_of(&json!({"data": {"give": "Read the note\n"}})).unwrap(), "Read the note");
    let refused = |answer| words_of(&answer).unwrap_err().detail;
    assert_eq!(refused(json!({"data": {"refusal": "there is no note 1"}})), "there is no note 1");
    assert!(refused(json!({"data": {"give": " "}})).contains("did not give"));
}

#[test]
fn only_a_notes_own_name_is_taken() {
    let data = std::env::temp_dir().join("companion-note-session-none");
    assert!(words(&data, "../20261227-101500").is_err());
    assert!(words(&data, "20261227-101500").unwrap_err().detail.contains("there is no note"));
}
