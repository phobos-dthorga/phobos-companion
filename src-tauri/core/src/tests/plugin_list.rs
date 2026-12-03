use super::*;
use crate::plugin_file;
use std::fs;
use std::path::PathBuf;

fn one(change: impl FnOnce(&mut Value)) -> Value {
    let mut line = json!({
        "id": "org.example.sizes", "name": "Sizes", "author": "A tester", "summary": "How big things are.",
        "version": "1.0.0", "companion": {"from": "0.136.0"}, "sha256": "0".repeat(64), "file": "files/one",
    });
    change(&mut line);
    line
}

#[test]
fn a_line_that_cannot_be_used_is_left_out_and_the_rest_still_holds() {
    let list = json!({
        "format": 1, "something": "a newer version says",
        "plugins": [
            one(|_| ()),
            one(|line| line["new"] = json!(true)),
            one(|line| line["id"] = json!("../evil")),
            one(|line| line["version"] = json!("newest")),
            one(|line| line["name"] = json!("Sizes\u{202E}")),
            one(|line| line["companion"] = json!({"from": "soon"})),
            7,
        ],
        "withdrawn": [
            {"plugin": "org.example.sizes", "why": "two\nlines", "since": "2026-12-03"},
            {"why": "nothing named"},
            {"key": 5, "why": "no key"},
            "words",
        ],
    });
    let read = List::of(&list, Some(5)).unwrap();
    assert_eq!((read.plugins.len(), read.withdrawn.len()), (2, 1));
    assert!(read.withdrawn("org.example.sizes", "1.0.0", None).unwrap().contains("took it back"));
    assert_eq!(read.withdrawn("org.example.other", "1.0.0", None), None);
}

#[test]
fn what_is_no_list_is_never_kept_over_one_that_is() {
    let root = crate::plugin_store::tests::scratch();
    assert_eq!(List::kept(&root), List::default());
    List::keep(&root, &json!({"format": 1, "plugins": [one(|_| ())]}), 9).unwrap();
    for other in [json!({"format": 2, "plugins": []}), json!({"format": 1}), json!([])] {
        assert!(List::keep(&root, &other, 10).is_err());
    }
    let kept = List::kept(&root);
    assert_eq!((kept.read, kept.plugins.len()), (Some(9), 1));
    fs::remove_dir_all(&root).unwrap();
}

/// The list everyone reads is this repository's own, so a mistake in it stops here: every file it names is there, is the file named,
/// and is signed by a key the Companion trusts; and no file is there that it doesn't name.
#[test]
fn the_public_list_in_this_repository_is_sound() {
    let folder = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../plugins");
    let text = fs::read_to_string(folder.join("list.json")).unwrap();
    let list: Value = serde_json::from_str(&text).unwrap();
    let read = List::of(&list, None).unwrap();
    let plugins = list["plugins"].as_array().unwrap();
    assert_eq!(read.plugins.len(), plugins.len(), "every line can be used");
    assert_eq!(read.withdrawn.len(), list["withdrawn"].as_array().unwrap().len(), "every line can be used");
    let mut names = Vec::new();
    for (line, listed) in plugins.iter().zip(&read.plugins) {
        let file = line["file"].as_str().unwrap();
        let bytes = fs::read(folder.join(file)).unwrap();
        let package = plugin_file::read(&bytes, &plugin_file::keys()).unwrap();
        assert_eq!(plugin_file::sha256(&bytes), listed.sha256, "{file}");
        assert_eq!((&package.manifest.id, &package.manifest.version), (&listed.id, &listed.version), "{file}");
        let signer = package.signer.unwrap_or_else(|| panic!("{file} is not signed by a key the Companion trusts"));
        assert_eq!(read.withdrawn(&listed.id, &listed.version, Some(&signer.key)), None, "{file}");
        names.push(file.trim_start_matches("files/").to_owned());
    }
    let none = Vec::new();
    let tools = list["gameTools"].as_array().unwrap_or(&none);
    assert_eq!(read.tools.len(), tools.len(), "every line can be used");
    for (line, listed) in tools.iter().zip(&read.tools) {
        let file = line["file"].as_str().unwrap();
        let bytes = fs::read(folder.join(file)).unwrap();
        assert_eq!(Some(plugin_file::sha256(&bytes).as_str()), line["sha256"].as_str(), "{file}");
        crate::game_tools::sound(&bytes, listed, &plugin_file::keys()).unwrap_or_else(|why| panic!("{file}: {why}"));
        names.push(file.trim_start_matches("files/").to_owned());
    }
    let there = fs::read_dir(folder.join("files")).into_iter().flatten().flatten();
    let there: Vec<String> = there.map(|entry| entry.file_name().to_string_lossy().into_owned()).collect();
    assert!(there.iter().all(|name| names.contains(name)), "{there:?}");
}
