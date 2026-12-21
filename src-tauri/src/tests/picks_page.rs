use super::*;
use serde_json::json;

#[test]
fn picks_and_tries_have_the_kits_shape() {
    assert!(pick_id("billy-kettle"));
    assert!(pick_id("3"));
    assert!(pick_id("tent_heater.v2"));
    assert!(pick_id("none"));
    assert!(!pick_id(""));
    assert!(!pick_id("-rf"));
    assert!(!pick_id("Billy Kettle"));
    assert!(!pick_id(&"a".repeat(MAX_ID + 1)));
}

#[test]
fn a_pick_is_asked_for_as_arguments_of_its_own() {
    let one = |pick: &str| vec![pick.to_owned()];
    let arguments =
        answer_arguments(Path::new("repo"), "billy-kettle", &one("3"), "top", "  the spout\n shows ").unwrap();
    assert_eq!(
        arguments,
        ["picks", "answer", "--root", "repo", "--id=billy-kettle", "--pick=3", "--words=the spout shows", "--json"]
    );
    assert!(answer_arguments(Path::new("repo"), "billy-kettle", &one("--apply"), "top", "").is_err());
    assert!(answer_arguments(Path::new("repo"), "billy-kettle", &one("3"), "top", &"x".repeat(MAX_WORDS + 1)).is_err());
}

#[test]
fn several_picks_go_best_first_with_what_they_mean() {
    let ranked = vec!["5".to_owned(), "3".to_owned()];
    assert_eq!(
        answer_arguments(Path::new("repo"), "billy-kettle", &ranked, "all", "").unwrap(),
        ["picks", "answer", "--root", "repo", "--id=billy-kettle", "--pick=5", "--pick=3", "--use=all", "--json"]
    );
    assert!(answer_arguments(Path::new("repo"), "billy-kettle", &ranked, "some", "").is_err());
    assert!(answer_arguments(Path::new("repo"), "billy-kettle", &[], "top", "").is_err());
    assert!(
        answer_arguments(Path::new("repo"), "billy-kettle", &vec!["1".to_owned(); MAX_RANKED + 1], "top", "").is_err()
    );
}

#[test]
fn the_list_is_asked_unredacted_for_the_files_it_names() {
    let arguments = list_arguments(&[PathBuf::from("a"), PathBuf::from("b")]);
    assert_eq!(arguments, ["picks", "list", "--root", "a", "--root", "b", "--no-redact", "--json"]);
}

#[test]
fn every_file_in_use_and_every_try_is_named() {
    let data = json!({"repositories": [{"picks": [
        {"inUse": "C:/repo/Kettle.png", "tries": [{"path": "K:/art/kettle-3.png"}, {"path": "K:/art/kettle-4.png"}]},
        {"inUse": null, "tries": [{"path": "K:/art/heater-11.review.ogg", "also": [{"label": "Its picture", "path": "K:/art/heater-11.png"}]}]}
    ]}]});
    let found = files_named(&data);
    assert_eq!(found.len(), 5);
    assert!(found.contains(&PathBuf::from("K:/art/heater-11.png")));
    assert!(found.contains(&PathBuf::from("K:/art/heater-11.review.ogg")));
}

#[test]
fn a_repository_with_a_pick_already_in_the_game_is_settled_with_the_kit_s_own_report() {
    let data = json!({"repositories": [
        {"root": "C:/a", "picks": [{"inGame": false}, {"inGame": true}]},
        {"root": "C:/b", "picks": [{"inGame": false}]},
        {"root": "C:/c", "picks": []}
    ]});
    assert_eq!(with_applied(&data), vec![PathBuf::from("C:/a")]);
    assert_eq!(settle_arguments(Path::new("C:/a")), ["picks", "settle", "--root", "C:/a", "--applied", "--json"]);
}
