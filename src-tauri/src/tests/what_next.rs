use super::*;
use std::path::PathBuf;
use std::{env, fs};

fn folder(name: &str) -> PathBuf {
    let folder = env::temp_dir().join(format!("companion-what-next-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&folder);
    fs::create_dir_all(&folder).unwrap();
    folder
}

#[test]
fn level_0_asks_for_no_groups_and_kept_reads_no_list() {
    assert_eq!(show_arguments(false, SUGGESTS), ["next-work", "show", "--json"]);
    assert_eq!(show_arguments(true, SHOWS), ["next-work", "show", "--kept", "--no-groups", "--json"]);
}

#[test]
fn it_suggests_until_a_level_is_chosen() {
    let data = folder("level");
    assert_eq!(level(&data), SUGGESTS);
    assert_eq!(choose_level(&data, SHOWS).unwrap(), SHOWS);
    assert!(choose_level(&data, 3).unwrap_err().detail.contains("none of its levels"));
    assert_eq!(level(&data), SHOWS);
    assert_eq!(choose_level(&data, PREPARES).unwrap(), PREPARES);
    for bad in [r#"{"level": 3}"#, r#"{"level": "0"}"#, "{"] {
        fs::write(data.join(LEVEL_FILE), bad).unwrap();
        assert_eq!(level(&data), SUGGESTS, "{bad}");
    }
    fs::remove_dir_all(data).unwrap();
}

#[test]
fn only_a_known_word_about_a_well_formed_slice_reaches_the_kit() {
    assert_eq!(
        mark_arguments("not-ready", "my-mods", "ab-s1"),
        ["next-work", "mark", "not-ready", "ab-s1", "--repository=my-mods", "--json"]
    );
    for (kind, repository, slice) in [
        ("gone", "my-mods", "ab-s1"),
        ("--json", "my-mods", "ab-s1"),
        ("first", "../x", "ab-s1"),
        ("first", "-x", "ab-s1"),
        ("first", "", "ab-s1"),
        ("first", "my-mods", "--json"),
        ("first", "my-mods", "AB"),
    ] {
        assert!(mark(kind, repository, slice, "").is_err(), "{kind} {repository} {slice}");
    }
}

#[test]
fn an_answer_that_did_not_hold_is_said_when_the_person_asks_again() {
    let faults = |lines: &[&str]| json!({"data": {"ok": lines.is_empty(), "problems": lines, "groups": []}});
    checked(faults(&["ab-s1 is in no group."])).unwrap();
    let kept = FAULTS.lock().unwrap().clone();
    assert_eq!(with_faults("slices", &kept), "slices\n\nYour last answer could not be used:\n- ab-s1 is in no group.");
    checked(faults(&[])).unwrap();
    assert_eq!(with_faults("slices", &FAULTS.lock().unwrap()), "slices");
    let refused = checked(json!({"data": {"ok": false, "refusal": "the lists were not read yet"}})).unwrap_err();
    assert!(refused.detail.contains("not read yet"));
}

#[test]
fn what_an_ai_is_given_is_the_kits_words_or_its_refusal() {
    assert_eq!(told(&json!({"ok": true, "text": "slices"}), "text").unwrap(), "slices");
    assert!(
        told(&json!({"ok": false, "refusal": "fewer than two"}), "text").unwrap_err().detail.contains("fewer than two")
    );
    assert!(told(&json!({}), "text").is_err());
}
