use super::*;

#[test]
fn each_reading_is_one_read_only_run_of_the_whole_answer() {
    let root = Path::new("repo");
    assert_eq!(guards_arguments(root), ["code", "guards", "--root", "repo", "--all", "--json"]);
    assert_eq!(repeats_arguments(root), ["code", "repeats", "--root", "repo", "--top", "0", "--all", "--json"]);
}

#[test]
fn the_guards_file_is_the_one_the_kit_reads() {
    assert_eq!(GUARDS_FILE, "config/code-guards.json");
}

#[test]
fn a_repository_not_on_the_list_is_refused_before_anything_runs() {
    assert!(guards("no-such-game", "no-such-repository", None).is_err());
    assert!(repeats("no-such-game", "no-such-repository", None).is_err());
}
