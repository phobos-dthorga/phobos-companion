use super::*;
use serde_json::json;

fn manifest(effect: &str) -> Value {
    json!({"data": {"commands": [
        {"name": "installs", "game": null, "reports": [
            {"name": "status", "effect": "reads"},
            {"name": "backup", "effect": effect},
            {"name": "restore", "effect": effect},
            {"name": "install", "effect": "runs"},
            {"name": "build", "effect": "runs"}
        ]},
        {"name": "sample-textures", "game": "sample", "reports": [
            {"name": "status", "effect": "reads", "surface": "textures"},
            {"name": "encode", "effect": effect}
        ]}
    ]}})
}

fn names(list: &[&str]) -> Vec<String> {
    list.iter().map(|s| (*s).to_owned()).collect()
}

#[test]
fn moves_run_only_while_the_kit_says_they_write_or_run() {
    for action in ["backup", "restore", "install", "build"] {
        assert!(allowed_by_manifest(&manifest("writes"), "installs", action).is_ok(), "{action}");
    }
    assert!(allowed_by_manifest(&manifest("writes"), "installs", "status").is_err());
    assert!(allowed_by_manifest(&manifest("writes"), "installs", "delete").is_err());
    assert!(allowed_by_manifest(&manifest("owner-only"), "installs", "backup").is_err());
    assert!(allowed_by_manifest(&manifest("owner-only"), "sample-textures", "encode").is_err());
    assert!(allowed_by_manifest(&json!({"data": {"commands": []}}), "installs", "backup").is_err());
}

#[test]
fn each_move_takes_the_mods_it_needs_and_no_others() {
    let root = Path::new("repo");
    let restore = move_arguments(root, "restore", &names(&["Thing"]), Some("Thing-20261118-200751")).unwrap();
    assert_eq!(
        restore,
        ["installs", "restore", "--root", "repo", "--mod", "Thing", "--backup", "Thing-20261118-200751", "--json"]
    );
    let install = move_arguments(root, "install", &names(&["Thing", "Other"]), None).unwrap();
    assert_eq!(install, ["installs", "install", "--root", "repo", "--mod", "Thing", "--mod", "Other", "--json"]);
    assert_eq!(move_arguments(root, "build", &[], None).unwrap(), ["installs", "build", "--root", "repo", "--json"]);
    assert!(move_arguments(root, "build", &names(&["Thing"]), None).is_err());
    assert!(move_arguments(root, "install", &[], None).is_err());
    assert_eq!(move_arguments(root, "dedupe", &[], None).unwrap(), ["installs", "dedupe", "--root", "repo", "--json"]);
    assert_eq!(
        move_arguments(root, "dedupe", &names(&["Thing"]), None).unwrap(),
        ["installs", "dedupe", "--root", "repo", "--mod", "Thing", "--json"]
    );
    assert!(move_arguments(root, "dedupe", &[], Some("Thing-20261118-200751")).is_err());
    assert!(move_arguments(root, "backup", &names(&["Thing", "Other"]), None).is_err());
    assert!(move_arguments(root, "restore", &names(&["Thing"]), None).is_err());
    assert!(move_arguments(root, "restore", &names(&["Thing"]), Some("../Thing")).is_err());
    assert!(move_arguments(root, "install", &names(&["Thing"]), Some("Thing-1")).is_err());
    assert!(move_arguments(root, "install", &names(&["-Thing"]), None).is_err());
}

#[test]
fn the_texture_check_is_found_through_the_manifest_never_by_name() {
    assert_eq!(textures_command(&manifest("writes"), "sample").as_deref(), Some("sample-textures"));
    assert_eq!(textures_command(&manifest("writes"), "other"), None);
}

#[test]
fn settings_are_passed_only_when_a_repository_names_them() {
    let none = with_settings(vec!["t".to_owned(), "status".to_owned()], None);
    assert_eq!(none, ["t", "status", "--json"]);
    let some = with_settings(vec!["t".to_owned()], Some(PathBuf::from("s.json")));
    assert_eq!(some, ["t", "--settings", "s.json", "--json"]);
}

#[test]
fn a_refusal_comes_back_in_words() {
    let answer = json!({"report": {"title": "Refused"}, "data": {"ok": false, "refusal": "The game is running."}});
    let result = result_of(&answer);
    assert!(!result.ok);
    assert_eq!(result.refusal.as_deref(), Some("The game is running."));
    assert!(Outcome::required(&answer).is_err());
    let done = result_of(&json!({"report": {"title": "Backed up Thing"}, "data": {"ok": true, "backup": "Thing-1"}}));
    assert!(done.ok);
    assert_eq!(done.title, "Backed up Thing");
}

#[test]
fn status_reads_the_repository_it_is_given() {
    assert_eq!(status_arguments(Path::new("repo")), ["installs", "status", "--root", "repo", "--no-redact", "--json"]);
}

#[test]
fn the_quick_look_watches_the_install_folder_and_each_installed_mod() {
    let data = serde_json::json!({"target": "Mods", "mods": [
        {"installed": {"folder": "Mods/One"}}, {"installed": {"folder": null}}, {"installed": {"folder": "Mods/Two"}}]});
    assert_eq!(installed_folders(&data), [PathBuf::from("Mods"), PathBuf::from("Mods/One"), PathBuf::from("Mods/Two")]);
    assert_eq!(glance("a game this run never read"), None, "no look before a first read: the window reads");
}

#[test]
fn a_folder_is_counted_all_the_way_down() {
    let folder = std::env::temp_dir().join(format!("companion-glance-{}", std::process::id()));
    fs::create_dir_all(folder.join("About")).unwrap();
    fs::write(folder.join("About").join("About.xml"), "<x/>").unwrap();
    fs::write(folder.join("one.dll"), "x").unwrap();
    let (count, newest) = files_of(&folder);
    assert_eq!(count, 2);
    assert!(newest.is_some());
    fs::remove_dir_all(&folder).unwrap();
    assert_eq!(files_of(&folder), (0, None));
}

#[test]
fn the_committed_plan_only_reads_and_its_install_runs_only_while_the_kit_says_so() {
    let manifest = json!({"data": {"commands": [{"name": "installs", "game": null, "reports": [
        {"name": "committed", "effect": "reads"}, {"name": "install-committed", "effect": "runs"}
    ]}]}});
    assert!(kit::reads_only(&manifest, "installs", COMMITTED).is_ok());
    assert!(allowed_by_manifest(&manifest, "installs", INSTALL_COMMITTED).is_ok());
    let changed = json!({"data": {"commands": [{"name": "installs", "game": null, "reports": [
        {"name": "committed", "effect": "writes"}, {"name": "install-committed", "effect": "owner-only"}
    ]}]}});
    assert!(kit::reads_only(&changed, "installs", COMMITTED).is_err());
    assert!(allowed_by_manifest(&changed, "installs", INSTALL_COMMITTED).is_err());
}

#[test]
fn a_committed_install_takes_only_a_plans_fingerprint() {
    let root = Path::new("repo");
    assert_eq!(committed_arguments(root, None).unwrap(), ["installs", "committed", "--root", "repo", "--json"]);
    assert_eq!(
        committed_arguments(root, Some("0123456789abcdef")).unwrap(),
        ["installs", "install-committed", "--root", "repo", "--plan", "0123456789abcdef", "--json"]
    );
    for bad in ["", "0123456789abcde", "0123456789abcdefa", "0123456789abcdeg", "--root elsewhere", "../../../../etc"] {
        assert!(committed_arguments(root, Some(bad)).is_err(), "{bad:?}");
    }
}
