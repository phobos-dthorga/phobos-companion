use super::*;

#[test]
fn every_repository_is_one_root_and_the_answer_is_json() {
    let arguments = list_arguments(&[PathBuf::from("/a"), PathBuf::from("/b")]);
    assert_eq!(arguments, ["design-progress", "list", "--root", "/a", "--root", "/b", "--json"]);
}

#[test]
fn only_a_repository_with_a_designs_folder_is_asked() {
    let tmp = std::env::temp_dir().join(format!("designs-page-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&tmp);
    std::fs::create_dir_all(tmp.join("config")).unwrap();
    assert!(!has_designs(&tmp));
    std::fs::create_dir_all(tmp.join("config").join("designs")).unwrap();
    assert!(has_designs(&tmp));
    let _ = std::fs::remove_dir_all(&tmp);
}

#[test]
fn a_handoff_names_the_slice_as_its_one_positional_argument_and_its_own_repository() {
    let arguments = handoff_arguments(Path::new("/a"), "ho-s4");
    assert_eq!(arguments, ["design-progress", "handoff", "ho-s4", "--root", "/a", "--json"]);
}

#[test]
fn the_plan_asks_every_repository() {
    let arguments = plan_arguments(&[PathBuf::from("/a"), PathBuf::from("/b")]);
    assert_eq!(arguments, ["design-progress", "plan", "--root", "/a", "--root", "/b", "--json"]);
}

#[test]
fn only_a_slice_id_as_the_lists_write_them_reaches_the_kit() {
    for good in ["ho-s4", "wi-s2.3", "fossor-s4", "sub-ls-s2"] {
        assert!(well_formed_slice(good), "{good}");
    }
    for bad in ["", "-s4", "--root=/x", "Ho-s4", "ho s4", "ho/s4", "4-ho", "ho-s4\n", &"a".repeat(65)] {
        assert!(!well_formed_slice(bad), "{bad:?}");
    }
}

#[test]
fn saving_to_the_queue_names_the_slice_and_its_own_repository() {
    let one = ["ho-s4".to_owned()];
    let arguments = queue_arguments(Path::new("/a"), &one, "", false);
    assert_eq!(arguments, ["design-progress", "queue-add", "ho-s4", "--root", "/a", "--json"]);
    let with_words = queue_arguments(Path::new("/a"), &one, "", true);
    assert_eq!(with_words, ["design-progress", "queue-add", "ho-s4", "--root", "/a", "--with-words", "--json"]);
    let several = queue_arguments(Path::new("/a"), &["ho-s4".to_owned(), "ho-s5".to_owned()], "--all", false);
    assert_eq!(several, ["design-progress", "queue-add", "ho-s4", "ho-s5", "--root", "/a", "--name=--all", "--json"]);
    for ids in [vec![], vec!["ho-s4".to_owned(), "--json".to_owned()]] {
        assert!(queue_add("my-mods", &ids, "", "").unwrap_err().detail.contains("not slice IDs"));
    }
}
