use super::*;
use std::path::Path;

#[test]
fn ids_are_the_configs_own_shape() {
    assert!(decision_id("page-keys"));
    assert!(decision_id("s1-s5"));
    assert!(!decision_id("Page Keys"));
    assert!(!decision_id("-x"));
    assert!(!decision_id("../x"));
    assert!(!decision_id(""));
}

#[test]
fn an_answer_is_one_argument_each_and_words_stay_one_line() {
    let arguments = answer_arguments(Path::new("/repo"), "page-keys", "other", "  keep G\n for Logs ").unwrap();
    assert_eq!(
        arguments,
        [
            "decisions",
            "answer",
            "--root",
            "/repo",
            "--id=page-keys",
            "--option=other",
            "--words=keep G for Logs",
            "--json"
        ]
    );
    let plain = answer_arguments(Path::new("/repo"), "page-keys", "keep", "").unwrap();
    assert!(!plain.iter().any(|a| a.starts_with("--words")));
    assert!(answer_arguments(Path::new("/repo"), "page keys", "keep", "").is_err());
    assert!(answer_arguments(Path::new("/repo"), "page-keys", "keep", &"x".repeat(5000)).is_err());
}

#[test]
fn a_raised_question_is_one_argument_each_and_says_where_it_came_from() {
    let arguments =
        raise_arguments(Path::new("/repo"), "family-ab12", "Should Foo\nand Bar become one?", "Drifted: 12 lines")
            .unwrap();
    assert_eq!(
        arguments,
        [
            "decisions",
            "raise",
            "--root",
            "/repo",
            "--id=family-ab12",
            "--question=Should Foo and Bar become one?",
            "--context=Drifted: 12 lines",
            &format!("--from={RAISED_FROM}"),
            "--json"
        ]
    );
    assert!(!raise_arguments(Path::new("/repo"), "x", "q?", "").unwrap().iter().any(|a| a.starts_with("--context")));
    assert!(raise_arguments(Path::new("/repo"), "Bad Id", "q?", "").is_err());
    assert!(raise_arguments(Path::new("/repo"), "x", "  ", "").is_err());
}

#[test]
fn the_list_names_every_root() {
    let roots = [PathBuf::from("/a"), PathBuf::from("/b")];
    assert_eq!(list_arguments(&roots), ["decisions", "list", "--root", "/a", "--root", "/b", "--at-work", "--json"]);
}

#[test]
fn a_question_is_answered_in_the_folder_that_holds_it() {
    // 0.240.0: a repository on no list, and a session's own worktree, which goes by its repository's name.
    let mine = PathBuf::from(checks::home().unwrap()).join("My Notes");
    let answer = serde_json::json!({ "data": { "repositories": [
        { "repository": "My Notes", "root": "D:\\work\\My Notes", "decisions": [{ "id": "one" }] },
        { "repository": "notes", "root": "/work/notes", "decisions": [{ "id": "one" }] },
        { "repository": "notes", "worktree": "try", "root": "/elsewhere/try", "decisions": [{ "id": "two" }] },
        { "repository": "My Notes", "root": mine, "decisions": [{ "id": "one" }] },
        { "repository": "notes", "root": "/other/notes", "decisions": [{ "id": "one" }] },
        { "repository": "damaged", "root": "/work/damaged", "decisions": [], "refusal": "not JSON" },
    ] } });
    assert_eq!(holding(&answer, "notes", "one", "/work/notes"), Some(PathBuf::from("/work/notes")));
    assert_eq!(holding(&answer, "notes", "two", "/elsewhere/try"), Some(PathBuf::from("/elsewhere/try")));
    // Two repositories of one name and one id: the one whose card was pressed. The home folder is shown as ~.
    assert_eq!(holding(&answer, "notes", "one", "/other/notes"), Some(PathBuf::from("/other/notes")));
    assert_eq!(holding(&answer, "My Notes", "one", "~\\My Notes"), Some(mine));
    for (repository, id, shown) in [
        ("notes", "three", "/work/notes"),
        ("notes", "one", "/nowhere/notes"),
        ("notes", "one", ""),
        ("other", "one", "/work/notes"),
        ("damaged", "one", "/work/damaged"),
    ] {
        assert_eq!(holding(&answer, repository, id, shown), None, "{repository} {id} {shown}");
    }
    assert_eq!(holding(&serde_json::json!({}), "notes", "one", "/work/notes"), None);
    assert!(root_holding("../notes", "one", "/work/notes").is_err());
}
