use super::*;
use serde_json::json;

#[test]
fn a_status_reads_the_shutdown_the_last_look_and_the_dumps() {
    let zeroed = json!({"lastShutdown": "2026-11-22T15:24:15+00:00", "lastCheck": null, "due": true, "days": 6});
    let dumps = json!({"dumps": [
        {"file": "RimWorld.exe.70556.dmp", "program": "RimWorld", "time": "2026-11-23T13:02:24+00:00", "size": 73314872},
        {"file": "odd.dmp", "program": "odd"},
    ]});
    let status = status_of(&zeroed, &dumps);
    assert_eq!(status.last_shutdown.as_deref(), Some("2026-11-22T15:24:15+00:00"));
    assert_eq!((status.last_check, status.due, status.days), (None, true, 6));
    assert_eq!(status.dumps.len(), 1, "a dump of the wrong shape is passed over");
    assert_eq!(status.dumps[0].program, "RimWorld");
    let quiet = status_of(&json!({"lastShutdown": "", "due": false}), &json!({}));
    assert_eq!((quiet.last_shutdown, quiet.due, quiet.days, quiet.dumps.len()), (None, false, 3, 0));
}

#[test]
fn a_look_reaches_back_no_less_than_three_days_and_no_more_than_thirty() {
    assert_eq!(days_of(&json!(1)), 3);
    assert_eq!(days_of(&json!(6)), 6);
    assert_eq!(days_of(&json!(400)), 30);
    assert_eq!(days_of(&json!("6")), 3);
    let arguments = look_arguments(400);
    assert_eq!(arguments[..2], ["zeroed", "check"]);
    assert!(arguments.windows(2).any(|w| w == ["--days", "30"]), "{arguments:?}");
}

#[test]
fn the_readings_carry_only_the_programs_own_words() {
    assert_eq!(status_arguments(), ["zeroed", "status", "--json"]);
    let dumps = dumps_arguments();
    assert_eq!(dumps[0], "crash-dump");
    assert!(dumps.contains(&"--list".to_owned()) && dumps.contains(&"--json".to_owned()));
    assert!(!dumps.iter().any(|a| a.ends_with(".dmp")), "no dump is opened");
}

#[test]
fn put_back_writes_only_with_apply_and_reaches_back_as_far_as_the_look() {
    assert_eq!(put_back_arguments(5), ["zeroed", "restore", "--days", "5", "--apply", "--json"]);
    assert_eq!(put_back_arguments(0), ["zeroed", "restore", "--days", "3", "--apply", "--json"]);
    assert_eq!(put_back_arguments(400), ["zeroed", "restore", "--days", "30", "--apply", "--json"]);
}

#[test]
fn what_put_back_did_leaves_out_the_files_it_wrote_back() {
    let data = serde_json::json!({
        "restored": ["D:/repo/a.json"],
        "files": [
            {"path": "D:/repo/a.json", "kind": "tracked", "repository": "D:/repo", "size": 10, "advice": "x", "restorable": true},
            {"path": "D:/repo/b.bin", "kind": "untracked", "repository": "D:/repo", "size": 4, "advice": "y", "restorable": false},
        ],
    });
    let done = put_back_of(&data);
    assert_eq!(done.restored, ["D:/repo/a.json"]);
    assert_eq!(done.files.iter().map(|f| f.path.as_str()).collect::<Vec<_>>(), ["D:/repo/b.bin"]);
}

#[test]
fn a_file_says_what_is_wrong_and_who_claimed_it_and_an_older_kits_file_still_reads() {
    let data = serde_json::json!({
        "restored": [],
        "files": [
            {"path": "D:/repo/docs/x.md", "kind": "untracked", "repository": "D:/repo", "size": 0, "advice": "claimed by a9: ...",
             "restorable": false, "what": "empty (0 bytes)", "claimedBy": "research-round", "changed": 1.5, "place": "repo"},
            {"path": "D:/repo/a.json", "kind": "tracked", "repository": "D:/repo", "size": 10, "advice": "x", "restorable": true},
        ],
    });
    let files = put_back_of(&data).files;
    assert_eq!((files[0].what.as_str(), files[0].claimed_by.as_deref()), ("empty (0 bytes)", Some("research-round")));
    assert_eq!((files[1].what.as_str(), files[1].claimed_by.as_deref()), ("", None));
    let shown = serde_json::to_value(&files[0]).expect("a file serialises");
    assert_eq!(shown["claimedBy"], "research-round", "the window reads claimedBy");
}

#[test]
fn a_workshop_that_went_is_read_and_an_older_kits_look_has_none() {
    let data = serde_json::json!({
        "files": [],
        "workshop": [
            {"game": "sample", "appId": 999001, "folder": "C:/Steam/steamapps/workshop/content/999001", "manifest": "x.acf",
             "items": null, "steamRecord": null, "copied": 12, "copiedAt": "2026-12-15T10:00:00+00:00", "copySet": "workshop-mods",
             "restorable": true, "problems": ["its Workshop folder is gone"], "recover": ["Steam downloads it again."],
             "restore": "safe-copies restore --game sample --set workshop-mods --to FOLDER"},
            {"appId": 1},
        ],
    });
    let gone = workshop_of(&data);
    assert_eq!(gone.len(), 1, "one of the wrong shape is passed over");
    assert_eq!((gone[0].game.as_str(), gone[0].items, gone[0].copied, gone[0].restorable), ("sample", None, 12, true));
    let shown = serde_json::to_value(&gone[0]).expect("it serialises");
    assert_eq!(shown["steamRecord"], serde_json::Value::Null, "the window reads steamRecord");
    assert!(workshop_of(&serde_json::json!({"files": []})).is_empty());
}

#[test]
fn restoring_a_workshop_names_only_a_checked_game_and_always_applies() {
    assert_eq!(
        restore_workshop_arguments("rimworld").expect("a game's name"),
        ["safe-copies", "restore-workshop", "--game", "rimworld", "--apply", "--json"]
    );
    for bad in ["", "--apply", "Rim World", "../x", "rimworld;rm"] {
        assert!(restore_workshop_arguments(bad).is_err(), "{bad:?} is refused");
    }
    let back: WorkshopBack = serde_json::from_value(
        serde_json::json!({"game": "sample", "restored": 3, "kept": 1, "same": 2, "mods": 2, "other": 1}),
    )
    .expect("the kit's answer reads");
    assert_eq!((back.restored, back.kept, back.same, back.mods), (3, 1, 2, 2));
}
