use super::*;
use std::env;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT: AtomicUsize = AtomicUsize::new(0);

fn scratch() -> PathBuf {
    let folder = env::temp_dir().join(format!(
        "companion-follow-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    ));
    fs::create_dir_all(&folder).unwrap();
    folder
}

/// The contract's own example (phobos-modkit docs/editors.md), with invented names.
fn example() -> Value {
    json!({"schema": 1, "editor": "vscode", "at": "2026-12-05T10:00:00Z", "seq": 17,
        "repository": "sample-mods", "game": "sample", "file": "src/Boats/Sails.cs", "line": 42, "column": 5,
        "thing": {"id": "cs:Sample.Boats.Sails.Tick", "name": "Sails.Tick", "kind": "method"}})
}

#[test]
fn the_contract_s_place_is_read_whole() {
    let place = following(&example().to_string()).unwrap();
    assert_eq!(place.repository, "sample-mods");
    assert_eq!(place.game, "sample");
    assert_eq!(place.file, "src/Boats/Sails.cs");
    assert_eq!((place.line, place.column, place.seq), (42, 5, 17));
    assert_eq!(place.thing.unwrap().id, "cs:Sample.Boats.Sails.Tick");
    let mut none = example();
    none["thing"] = Value::Null;
    assert_eq!(following(&none.to_string()).unwrap().thing, None);
}

#[test]
fn a_place_of_another_shape_is_not_used() {
    let broken: [(&str, Value); 9] = [
        ("schema", json!(2)),
        ("file", json!("../outside.cs")),
        ("file", json!("C:/Windows/win.ini")),
        ("repository", json!("../elsewhere")),
        ("game", json!("not a game id!")),
        ("line", json!(0)),
        ("at", json!("yesterday")),
        ("thing", json!({"id": "nothing-known", "name": "x", "kind": "method"})),
        ("editor", json!("two\nlines")),
    ];
    for (key, value) in broken {
        let mut document = example();
        document[key] = value;
        assert_eq!(following(&document.to_string()), None, "{key}");
    }
    assert_eq!(following("{not json"), None);
    assert_eq!(following("[]"), None);
}

#[test]
fn an_open_request_must_be_one_of_this_program_s_addresses() {
    let request = |address: &str| {
        json!({"schema": 1, "editor": "vscode", "at": "2026-12-05T10:00:03Z", "seq": 18, "address": address})
            .to_string()
    };
    let read = open_request(&request("dthorga://codemap/sample?repository=sample-mods&node=cs%3AA.B")).unwrap();
    assert_eq!(read.seq, 18);
    assert_eq!(read.address, "dthorga://codemap/sample?repository=sample-mods&node=cs%3AA.B");
    for refused in ["https://example.com", "file:///etc/passwd", "dthorga://codemap/x\nmore", ""] {
        assert_eq!(open_request(&request(refused)), None, "{refused:?}");
    }
    assert_eq!(open_request(&request(&format!("dthorga://{}", "a".repeat(MAX_ADDRESS)))), None);
}

#[test]
fn a_file_too_large_is_not_read() {
    let folder = scratch();
    let small = folder.join("small.json");
    let large = folder.join("large.json");
    fs::write(&small, "{}").unwrap();
    fs::write(&large, " ".repeat(MAX_BYTES as usize + 1)).unwrap();
    assert_eq!(read_capped(&small).as_deref(), Some("{}"));
    assert_eq!(read_capped(&large), None);
    assert_eq!(read_capped(&folder.join("gone.json")), None);
    assert!(stamp(&small).is_some());
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn follow_along_starts_on_and_keeps_the_choice() {
    let folder = scratch();
    assert!(on(&folder));
    assert!(!choose(&folder, false).unwrap());
    assert!(!on(&folder));
    assert!(choose(&folder, true).unwrap());
    let (following_file, open_file) = files(&folder);
    assert!(following_file.ends_with(Path::new("editors").join("following.json")));
    assert!(open_file.ends_with(Path::new("editors").join("open.json")));
    fs::remove_dir_all(&folder).unwrap();
}
