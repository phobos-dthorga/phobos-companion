use super::*;
use serde_json::json;

fn drives() -> Value {
    json!([
        {"id": "aa", "root": "C:\\", "lastLook": null},
        {"id": "bb", "root": "D:\\", "lastLook": 1_000_000},
        {"id": "cc", "root": "K:\\", "lastLook": 900_000},
    ])
}

#[test]
fn a_folder_goes_as_one_argument_and_the_drive_after_the_options() {
    assert_eq!(drives_arguments(), ["drive-space", "drives", "--no-redact", "--json"]);
    assert_eq!(
        open_arguments("K:\\", "--json"),
        ["drive-space", "open", "--top", "60", "--at=--json", "--no-redact", "--json", "--", "K:\\"]
    );
    assert_eq!(open_arguments("/", ""), ["drive-space", "open", "--top", "60", "--no-redact", "--json", "--", "/"]);
}

#[test]
fn a_press_reads_the_drive_and_the_daily_look_only_an_old_answer() {
    assert_eq!(
        look_arguments("D:\\", None),
        ["drive-space", "look", "--top", "60", "--no-redact", "--json", "--", "D:\\"]
    );
    assert_eq!(
        look_arguments("D:\\", Some(EVERY_HOURS)),
        ["drive-space", "look", "--top", "60", "--if-older-than", "24", "--no-redact", "--json", "--", "D:\\"]
    );
}

#[test]
fn a_folder_is_text_on_one_line() {
    assert!(well_formed_folder(""));
    assert!(well_formed_folder("Videos\\2025, été"));
    assert!(!well_formed_folder("two\nlines"));
    assert!(!well_formed_folder(&"a".repeat(LONGEST + 1)));
}

#[test]
fn each_drive_is_found_by_its_own_id() {
    let roots = roots_in(&drives());
    assert_eq!(roots.get("bb").map(String::as_str), Some("D:\\"));
    assert!(roots_in(&Value::Null).is_empty());
}

#[test]
fn only_what_an_answer_named_can_be_shown() {
    let data = json!({
        "level": {"path": "D:\\", "items": [{"path": "D:\\Videos"}]},
        "largest": [{"path": "D:\\big.iso"}],
        "changed": {"items": [{"path": "D:\\new"}]},
        "unread": [{"path": "D:\\closed", "why": "no"}],
    });
    assert_eq!(paths_in(&data).len(), 4);
    assert!(!paths_in(&data).contains(&PathBuf::from("D:\\")));
    assert!(paths_in(&json!({"changed": null})).is_empty());
    assert!(show("D:\\never named by any answer").is_err());
}

#[test]
fn only_a_drive_looked_at_a_day_ago_is_due_and_the_oldest_goes_first() {
    let day = u64::from(EVERY_HOURS) * 3600;
    assert_eq!(due(&drives(), 1_000_000 + day), ["K:\\", "D:\\"]);
    assert_eq!(due(&drives(), 900_000 + day), ["K:\\"]);
    assert!(due(&drives(), 900_000).is_empty());
    // A clock set back is no reason to read a drive.
    assert!(due(&drives(), 5).is_empty());
}

#[test]
fn a_look_that_failed_waits_before_it_is_tried_again() {
    let now = Instant::now();
    let failed = BTreeMap::from([("D:\\".to_owned(), now)]);
    assert!(!may_try(&failed, "D:\\", now + Duration::from_secs(60)));
    assert!(may_try(&failed, "D:\\", now + AFTER_A_FAILURE));
    assert!(may_try(&failed, "K:\\", now));
}
