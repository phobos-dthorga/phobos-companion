use super::*;
use serde_json::json;

fn repositories() -> Vec<PathBuf> {
    vec![PathBuf::from("one"), PathBuf::from("two")]
}

fn thing(given: Value) -> Thing {
    serde_json::from_value(given).unwrap()
}

#[test]
fn a_repositorys_versions_are_asked_of_it_alone() {
    let arguments = page_arguments("g", "versions", &[PathBuf::from("one")]).unwrap();
    assert_eq!(arguments, ["known", "versions", "--root", "one", "--json"]);
}

#[test]
fn a_games_mods_and_faults_are_asked_with_every_repository_of_ours() {
    for kind in ["mods", "faults"] {
        let arguments = page_arguments("g", kind, &repositories()).unwrap();
        assert_eq!(arguments, ["known", kind, "--game", "g", "--root", "one", "--root", "two", "--json"]);
    }
}

#[test]
fn a_page_of_rows_or_of_anything_else_is_refused() {
    assert!(page_arguments("g", "rows", &repositories()).is_err());
    assert!(page_arguments("g", "--all", &repositories()).is_err());
}

#[test]
fn each_kind_of_thing_is_asked_by_its_own_key() {
    let one = [PathBuf::from("one")];
    let row = thing(json!({"kind": "rows", "repository": "one", "id": "980"}));
    assert_eq!(thing_arguments("g", &row, &one).unwrap(), ["known", "rows", "--root", "one", "--id=980", "--json"]);
    let version = thing(json!({
        "kind": "versions", "changelog": "mods/A/CHANGELOG.md", "version": "1.2.0", "entry": "A new pump",
    }));
    assert_eq!(
        thing_arguments("g", &version, &one).unwrap(),
        [
            "known",
            "versions",
            "--root",
            "one",
            "--changelog=mods/A/CHANGELOG.md",
            "--version=1.2.0",
            "--entry=A new pump",
            "--json"
        ]
    );
    let fault = thing(json!({"kind": "faults", "id": "b4eea4be"}));
    assert_eq!(
        thing_arguments("g", &fault, &one).unwrap(),
        ["known", "faults", "--game", "g", "--root", "one", "--signature=b4eea4be", "--json"]
    );
    let other = thing(json!({"kind": "mods", "id": "author.a_mod"}));
    assert_eq!(
        thing_arguments("g", &other, &one).unwrap(),
        ["known", "mods", "--game", "g", "--root", "one", "--mod=author.a_mod", "--json"]
    );
}

#[test]
fn what_names_nothing_is_refused_before_the_kit_runs() {
    let one = [PathBuf::from("one")];
    for given in [
        json!({"kind": "rows"}),
        json!({"kind": "rows", "id": "--all"}),
        json!({"kind": "mods", "id": "two words"}),
        json!({"kind": "versions", "changelog": "../CHANGELOG.md", "version": "1.2.0"}),
        json!({"kind": "versions", "changelog": "CHANGELOG.md"}),
        json!({"kind": "versions", "changelog": "CHANGELOG.md", "version": "1.2.0", "entry": "two\nlines"}),
        json!({"kind": "saves", "id": "980"}),
    ] {
        let named = given.to_string();
        assert!(thing_arguments("g", &thing(given), &one).is_err(), "{named}");
    }
}

#[test]
fn two_things_never_share_a_name() {
    let row = thing(json!({"kind": "rows", "repository": "one", "id": "980"}));
    let same = thing(json!({"kind": "rows", "repository": "one", "id": "980"}));
    let elsewhere = thing(json!({"kind": "rows", "repository": "two", "id": "980"}));
    assert_eq!(row.name(), same.name());
    assert_ne!(row.name(), elsewhere.name());
}
