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
