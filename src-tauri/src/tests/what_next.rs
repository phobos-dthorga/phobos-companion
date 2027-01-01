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
fn it_suggests_until_a_level_is_chosen_and_the_one_that_prepares_is_refused() {
    let data = folder("level");
    assert_eq!(level(&data), SUGGESTS);
    assert_eq!(choose_level(&data, SHOWS).unwrap(), SHOWS);
    assert!(choose_level(&data, 2).unwrap_err().detail.contains("cannot be chosen yet"));
    assert_eq!(level(&data), SHOWS);
    for bad in [r#"{"level": 2}"#, r#"{"level": "0"}"#, "{"] {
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
