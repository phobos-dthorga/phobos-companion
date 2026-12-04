use super::*;

fn wanted() -> Wanted {
    Wanted { top: 50, ..Wanted::default() }
}

fn judged() -> Judged {
    Judged { id: "Boats_MoorDesc".to_owned(), hash: "6766a198f8ba".to_owned(), ..Judged::default() }
}

#[test]
fn a_reading_asks_only_for_what_is_wanted() {
    let root = Path::new("repo");
    assert_eq!(
        list_arguments(root, "sample", &wanted()).unwrap(),
        ["words", "list", "--root", "repo", "--game=sample", "--top", "50", "--json"]
    );
    let narrow = Wanted {
        states: vec!["new".to_owned(), "doubted".to_owned()],
        finding: "nobody-asks".to_owned(),
        folder: "mods/Boats".to_owned(),
        find: "  --moor\n the boat ".to_owned(),
        top: 9000,
    };
    assert_eq!(
        list_arguments(root, "sample", &narrow).unwrap(),
        [
            "words",
            "list",
            "--root",
            "repo",
            "--game=sample",
            "--state",
            "new",
            "--state",
            "doubted",
            "--finding=nobody-asks",
            "--in=mods/Boats/",
            "--find=--moor the boat",
            "--top",
            "500",
            "--json"
        ]
    );
}

#[test]
fn a_choice_that_is_none_is_refused() {
    let root = Path::new("repo");
    for wrong in [
        Wanted { states: vec!["--all".to_owned()], ..wanted() },
        Wanted { finding: "Nobody asks".to_owned(), ..wanted() },
        Wanted { folder: "../elsewhere".to_owned(), ..wanted() },
        Wanted { find: "x".repeat(500), ..wanted() },
    ] {
        assert!(list_arguments(root, "sample", &wrong).is_err(), "{wrong:?}");
    }
}

#[test]
fn an_answer_is_the_owners_for_the_words_that_were_read() {
    let root = Path::new("repo");
    let one = Judged { is_true: "no".to_owned(), plain: "yes".to_owned(), note: " it\n moors ".to_owned(), ..judged() };
    assert_eq!(
        judge_arguments(root, "sample", &one).unwrap(),
        [
            "words",
            "judge",
            "--root",
            "repo",
            "--game=sample",
            "--id=Boats_MoorDesc",
            "--by=owner",
            "--text=6766a198f8ba",
            "--true=no",
            "--plain=yes",
            "--note=it moors",
            "--json"
        ]
    );
}

#[test]
fn no_answer_at_all_takes_it_back() {
    let arguments = judge_arguments(Path::new("repo"), "sample", &judged()).unwrap();
    assert!(arguments.contains(&"--clear".to_owned()) && !arguments.iter().any(|one| one.starts_with("--text")));
}

#[test]
fn an_answer_that_is_none_is_refused() {
    let root = Path::new("repo");
    for wrong in [
        Judged { id: " ".to_owned(), ..judged() },
        Judged { id: "two\nlines".to_owned(), ..judged() },
        Judged { is_true: "maybe".to_owned(), ..judged() },
        Judged { is_true: "yes".to_owned(), hash: "--clear".to_owned(), ..judged() },
        Judged { is_true: "no".to_owned(), note: "x".repeat(3000), ..judged() },
    ] {
        assert!(judge_arguments(root, "sample", &wrong).is_err(), "{wrong:?}");
    }
}

#[test]
fn a_repository_not_on_the_list_is_refused_before_anything_runs() {
    assert!(list("no-such-game", "no-such-repository", &wanted(), None).is_err());
    assert!(judge("no-such-game", "no-such-repository", &judged()).is_err());
}
