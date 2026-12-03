use super::*;
use std::env;
use std::fs;

#[test]
fn the_kit_is_asked_for_this_repositorys_own_list() {
    let source = ["--source", SOURCE, "--no-redact"];
    let list = arguments(LIST, &[], true);
    assert_eq!(list[..2], ["plugins", "list"]);
    assert_eq!(list[2..5], source);
    assert_eq!(list[5..], ["--refresh", "--json"]);
    let fetch = arguments(FETCH, &["org.example.sizes", "1.0.0"], false);
    assert_eq!(fetch[..4], ["plugins", "fetch", "org.example.sizes", "1.0.0"]);
    assert_eq!(fetch[7..], ["--json"]);
}

#[test]
fn the_kit_still_says_both_reports_only_read_online() {
    let manifest = kit::read_manifest().unwrap();
    for report in [LIST, FETCH] {
        kit::reads_online(&manifest, TOOL, report).unwrap();
    }
}

#[test]
fn it_is_read_by_itself_only_while_something_is_installed_and_about_once_a_day() {
    assert!(!due(0, None, 100) && due(1, None, 100));
    assert!(!due(1, Some(100), 100 + OLD - 1) && due(1, Some(100), 100 + OLD));
    assert!(due(1, Some(200), 100), "the clock was set back");
}

#[test]
fn switched_off_it_asks_nothing_and_what_was_read_stands() {
    let data = env::temp_dir().join(format!("companion-plugin-list-{}", std::process::id()));
    fs::create_dir_all(&data).unwrap();
    online::choose(&data, KIND, false).unwrap();
    assert!(shown(&data, true).unwrap_err().detail.contains("switched off"));
    let standing = shown(&data, false).unwrap();
    assert!(!standing.switched_on && standing.offers.read.is_none());
    assert!(keep_new(&data).plugins.is_empty());
    assert!(look(&data, "org.example.sizes", "1.0.0").unwrap_err().detail.contains("no such plugin"));
    fs::remove_dir_all(&data).unwrap();
}
