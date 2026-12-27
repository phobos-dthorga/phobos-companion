use super::*;
use std::env;

const LONG: Duration = Duration::from_secs(3);

fn folder(name: &str) -> PathBuf {
    let folder = env::temp_dir().join(format!(
        "companion-kept-{name}-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    ));
    fs::create_dir_all(&folder).unwrap();
    folder
}

fn key(parts: &[&str]) -> Vec<String> {
    parts.iter().map(|part| (*part).to_owned()).collect()
}

#[test]
fn an_answer_is_kept_and_read_back_with_when() {
    let data = folder("round");
    assert_eq!(read(&data, "test_lists", &key(&["rimworld"])).unwrap(), None);
    keep(&data, "test_lists", &key(&["rimworld"]), &json!([{"repository": "one"}]), LONG).unwrap();
    let kept = read(&data, "test_lists", &key(&["rimworld"])).unwrap().unwrap();
    assert_eq!(kept.answer, json!([{"repository": "one"}]));
    assert!(kept.at.ends_with('Z'));
    keep(&data, "test_lists", &key(&["rimworld"]), &json!([]), LONG).unwrap();
    assert_eq!(read(&data, "test_lists", &key(&["rimworld"])).unwrap().unwrap().answer, json!([]));
    let left: Vec<_> = fs::read_dir(data.join(FOLDER).join("test_lists")).unwrap().collect();
    assert_eq!(left.len(), 1, "no half-written file is left beside it");
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn an_answer_with_something_missing_is_told_from_a_whole_one() {
    let missing = json!({"ok": true, "data": {"readers": [], "limits": ["The built assembly could not be read."]}});
    assert!(lacks("connections_summary", &missing));
    assert!(!lacks("connections_summary", &json!({"ok": true, "data": {"readers": [], "limits": []}})));
    assert!(!lacks("connections_summary", &json!({"ok": true, "data": {"readers": []}})), "an older kit says nothing");
    assert!(!lacks("connections_summary", &json!({"ok": false, "refusal": "no", "data": null})));
    // The mod list's check is handed on as its data alone (0.230.0; kit 1.346.1).
    assert!(lacks("mod_list_check", &json!({"notes": ["Not read."], "limits": ["Not read."]})));
    assert!(!lacks("mod_list_check", &json!({"notes": ["Steam could not be asked."], "limits": []})));
    assert!(!lacks("mod_list_check", &json!({"notes": ["Not read."]})), "an older kit has it among the notes only");
    // A log's limits are what no log holds, so its answer is kept as before.
    assert!(!lacks("read_log", &missing));
    assert!(MISSING.iter().all(|(command, _)| LAYOUT_OF.contains_key(*command)));
}

#[test]
fn only_the_slow_readings_by_plain_names() {
    let data = folder("names");
    assert!(file(&data, "move_install", &key(&["rimworld"])).is_err(), "a press is never kept");
    assert!(file(&data, "test_code", &key(&["rimworld", "../x"])).is_err());
    assert!(file(&data, "test_code", &key(&[])).is_err());
    assert_eq!(
        file(&data, "test_code", &key(&["rimworld", "phobos-rimworld"])).unwrap(),
        data.join("answers").join("test_code").join("rimworld--phobos-rimworld.json")
    );
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn an_unreadable_or_older_kept_answer_is_none() {
    let data = folder("bad");
    let path = file(&data, "mod_installs", &key(&["rimworld"])).unwrap();
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(&path, "{not json").unwrap();
    assert_eq!(read(&data, "mod_installs", &key(&["rimworld"])).unwrap(), None);
    fs::write(&path, r#"{"format": 99, "at": "t", "answer": 1}"#).unwrap();
    assert_eq!(read(&data, "mod_installs", &key(&["rimworld"])).unwrap(), None);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn reading_ahead_starts_on_and_off_refuses_it() {
    let data = folder("ahead");
    assert!(reading_ahead_on(&data));
    assert!(allowed_ahead(&data, true).is_ok());
    assert!(!choose_reading_ahead(&data, false).unwrap());
    assert!(allowed_ahead(&data, true).is_err());
    assert!(allowed_ahead(&data, false).is_ok(), "a page's own reading is never refused");
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn readings_ahead_start_two_at_once_and_keep_one_of_the_choices() {
    let data = folder("at-once");
    assert_eq!(ahead_at_once(&data), 2);
    assert_eq!(choose_ahead_at_once(&data, 3).unwrap(), 3);
    assert!(choose_ahead_at_once(&data, 4).is_err());
    assert!(choose_ahead_at_once(&data, 0).is_err());
    assert_eq!(ahead_at_once(&data), 3);
    // Each choice keeps the other.
    assert!(!choose_reading_ahead(&data, false).unwrap());
    assert_eq!(ahead_at_once(&data), 3);
    assert_eq!(choose_ahead_at_once(&data, 1).unwrap(), 1);
    assert!(!reading_ahead_on(&data));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn one_page_is_kept_in_memory_to_start_with_and_only_a_choice_offered_is_taken() {
    let data = folder("pages");
    assert_eq!(pages_kept(&data), 1);
    assert_eq!(choose_pages_kept(&data, 5).unwrap(), 5);
    assert!(choose_pages_kept(&data, 2).is_err());
    assert_eq!(pages_kept(&data), 5);
    assert_eq!(choose_pages_kept(&data, 0).unwrap(), 0);
    assert_eq!(pages_kept(&data), 0);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn an_answer_laid_out_otherwise_is_not_shown_and_one_from_another_kit_is() {
    let data = folder("layout");
    let names = key(&["rimworld"]);
    keep(&data, "timeline", &names, &json!({"facts": []}), LONG).unwrap();
    assert!(!read(&data, "timeline", &names).unwrap().unwrap().older_kit);
    let path = file(&data, "timeline", &names).unwrap();
    let mut kept = prefs::read_json(&path).unwrap().unwrap();
    kept["kit"] = json!("another");
    fs::write(&path, kept.to_string()).unwrap();
    let read_back = read(&data, "timeline", &names).unwrap().unwrap();
    assert!(read_back.older_kit);
    assert_eq!(read_back.answer, json!({"facts": []}));
    kept["layout"] = json!(LAYOUT_OF["timeline"] + 1);
    fs::write(&path, kept.to_string()).unwrap();
    assert_eq!(read(&data, "timeline", &names).unwrap(), None);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn an_answer_is_slow_by_the_middle_of_its_last_times() {
    let data = folder("slow");
    let names = key(&["rimworld"]);
    let took = |ms| keep(&data, "plans_read", &names, &json!(1), Duration::from_millis(ms)).unwrap();
    let slow = || read(&data, "plans_read", &names).unwrap().unwrap().slow;
    took(400);
    assert!(!slow());
    took(1_500);
    assert!(slow(), "of two, the longer");
    took(300);
    assert!(!slow(), "one slow time is not usual");
    for _ in 0..3 {
        took(2_000);
    }
    assert!(slow());
    assert!(!usually_slow(vec![]));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn every_steady_reading_is_one_that_is_kept() {
    assert!(STEADY.iter().all(|(command, _)| LAYOUT_OF.contains_key(*command)));
    assert!(!STEADY.iter().any(|(command, _)| *command == "mod_installs"), "it says whether the game runs");
    assert!(print(Path::new("nowhere"), "mod_installs", Some("rimworld")).is_none());
}
