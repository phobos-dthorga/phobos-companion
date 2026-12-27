use super::*;

const PNG: [u8; 12] = [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0];

fn data(name: &str) -> PathBuf {
    let path = std::env::temp_dir().join(format!("companion-notes-test-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&path);
    path
}

fn request(stamp: &str, words: &str) -> NoteRequest {
    NoteRequest {
        stamp: stamp.to_owned(),
        game: "First Sample".to_owned(),
        page: "Mods".to_owned(),
        address: "dthorga://mods/first-sample".to_owned(),
        words: words.to_owned(),
        width: 1600,
        height: 900,
        kind: Kind::Off,
        shown: String::new(),
        editing: None,
        may_change: None,
    }
}

#[test]
fn a_note_carries_the_text_being_edited_and_the_files_a_session_may_change() {
    let data = data("may-change");
    let editing =
        Editing { name: "The page".to_owned(), source: "[h1]Base[/h1]\n".to_owned(), unsaved: true, cut: false };
    let mark = MayChange { repository: "sample-mods".to_owned(), files: vec!["workshop/Base/page.bbcode".to_owned()] };
    let with = |editing: Option<Editing>, may_change: Option<MayChange>| NoteRequest {
        editing,
        may_change,
        ..request("20261227-101500", "Shorter")
    };
    let saved = save(&data, &with(Some(editing.clone()), Some(mark.clone())), "0.225.0", &[&PNG], "t").unwrap();
    let read = |folder: &str| -> Value {
        serde_json::from_str(&fs::read_to_string(PathBuf::from(folder).join(NOTE_FILE)).unwrap()).unwrap()
    };
    // The kit's names (phobos-modkit 1.340.0, docs/screen-notes.md).
    let note = read(&saved.folder);
    assert_eq!(note["mayChange"], json!({"repository": "sample-mods", "files": ["workshop/Base/page.bbcode"]}));
    assert_eq!(note["editing"]["source"], "[h1]Base[/h1]\n", "the text is kept as it is, its last line end too");
    assert_eq!((note["editing"]["unsaved"].as_bool(), note["editing"]["cut"].as_bool()), (Some(true), Some(false)));
    let plain = read(&save(&data, &with(None, None), "0.225.0", &[&PNG], "t").unwrap().folder);
    assert!(plain.get("mayChange").is_none() && plain.get("editing").is_none());
    for files in [vec![], vec!["../elsewhere.txt"], vec!["/etc/hosts"], vec!["C:/x"], vec!["ok.md", ""]] {
        let files = files.into_iter().map(str::to_owned).collect();
        assert!(check(&with(None, Some(MayChange { files, ..mark.clone() }))).is_err());
    }
    assert!(check(&with(None, Some(MayChange { repository: "a/b".to_owned(), ..mark }))).is_err());
    let long = Editing { source: "x".repeat(MAX_SOURCE + 1), ..editing };
    assert!(check(&with(Some(long), None)).is_err());
    let _ = fs::remove_dir_all(&data);
}

#[test]
fn a_note_name_is_a_stamp_with_an_optional_count() {
    assert!(is_note_id("20261119-101500"));
    assert!(is_note_id("20261119-101500-2"));
    assert!(is_note_id("20261119-101500-999"));
    assert!(!is_note_id("20261119-101500-1000"));
    assert!(!is_note_id("../20261119-1015"));
    assert!(!is_note_id("20261119_101500"));
    assert!(!is_note_id(""));
}

#[test]
fn a_note_is_written_whole_and_two_in_one_second_both_keep() {
    let data = data("save");
    let first = save(
        &data,
        &request("20261119-101500", "  The legend hides a bar  "),
        "0.22.0",
        &[&PNG],
        "2026-11-18T23:15:00Z",
    )
    .unwrap();
    let second = save(&data, &request("20261119-101500", ""), "0.22.0", &[&PNG], "2026-11-18T23:15:00Z").unwrap();
    assert_eq!(first.id, "20261119-101500");
    assert_eq!(second.id, "20261119-101500-2");
    assert_eq!(PathBuf::from(&first.folder), data.join(FOLDER).join(&first.id));
    let note: Value =
        serde_json::from_str(&fs::read_to_string(data.join(FOLDER).join(&first.id).join(NOTE_FILE)).unwrap()).unwrap();
    assert_eq!(note["words"], "The legend hides a bar");
    assert_eq!(note["window"]["width"], 1600);
    assert_eq!(note["format"], 1);
    assert!(data.join(FOLDER).join(&first.id).join(PICTURE_FILE).is_file());
    let _ = fs::remove_dir_all(&data);
}

#[test]
fn a_long_pages_picture_is_kept_in_parts_top_to_bottom() {
    // 0.187.0: the kit reads picture.png, then picture-2.png and on (phobos-modkit 1.261.0).
    let data = data("parts");
    let saved = save(&data, &request("20261215-100950", "Meep"), "0.187.0", &[&PNG, &PNG, &PNG], "t").unwrap();
    let folder = PathBuf::from(&saved.folder);
    for name in ["picture.png", "picture-2.png", "picture-3.png"] {
        assert!(folder.join(name).is_file(), "{name}");
    }
    assert!(!folder.join("picture-4.png").exists());
    assert!(save(&data, &request("20261215-100951", ""), "0.187.0", &[], "t").is_err(), "a note needs a picture");
    assert!(save(&data, &request("20261215-100952", ""), "0.187.0", &[&PNG, b"GIF89a"], "t").is_err());
    let _ = fs::remove_dir_all(&data);
}

#[test]
fn a_question_keeps_the_text_it_is_about_and_a_note_without_a_kind_is_something_off() {
    let data = data("question");
    let asked = NoteRequest {
        kind: Kind::Question,
        shown: " 2 of 605 could not be found ".to_owned(),
        ..request("20261203-051200", "Is this all good?")
    };
    let saved = save(&data, &asked, "0.130.0", &[&PNG], "2026-12-02T18:12:00Z").unwrap();
    let note: Value =
        serde_json::from_str(&fs::read_to_string(PathBuf::from(&saved.folder).join(NOTE_FILE)).unwrap()).unwrap();
    assert_eq!(note["kind"], "question");
    assert_eq!(note["shown"], "2 of 605 could not be found");
    let older = data.join(FOLDER).join("20261119-090000");
    fs::create_dir_all(&older).unwrap();
    fs::write(older.join(NOTE_FILE), r#"{"format":1,"time":"2026-11-18T22:00:00Z","words":"Too small"}"#).unwrap();
    let kinds: Vec<Kind> = list(&data).open.iter().map(|n| n.kind).collect();
    assert_eq!(kinds, [Kind::Question, Kind::Off]);
    let long = NoteRequest { shown: "x".repeat(MAX_SHOWN + 1), ..asked };
    assert!(save(&data, &long, "0.130.0", &[&PNG], "t").is_err());
    let _ = fs::remove_dir_all(&data);
}

#[test]
fn what_is_not_a_png_or_not_a_stamp_is_refused_before_anything_is_written() {
    let data = data("refuse");
    assert!(save(&data, &request("20261119-101500", ""), "0.22.0", &[b"GIF89a"], "t").is_err());
    assert!(save(&data, &request("../../elsewhere", ""), "0.22.0", &[&PNG], "t").is_err());
    assert!(save(&data, &request("20261119-101500", &"x".repeat(5000)), "0.22.0", &[&PNG], "t").is_err());
    assert!(!data.join(FOLDER).exists() || fs::read_dir(data.join(FOLDER)).unwrap().next().is_none());
}

#[test]
fn the_list_splits_open_from_dealt_with_newest_first() {
    let data = data("list");
    assert_eq!(list(&data).open.len(), 0);
    save(&data, &request("20261119-090000", "older"), "0.22.0", &[&PNG], "2026-11-18T22:00:00Z").unwrap();
    save(&data, &request("20261119-100000", "newer"), "0.22.0", &[&PNG], "2026-11-18T23:00:00Z").unwrap();
    let done = save(&data, &request("20261119-080000", "fixed"), "0.22.0", &[&PNG], "2026-11-18T21:00:00Z").unwrap();
    fs::write(data.join(FOLDER).join(&done.id).join(RESOLVED_FILE), r#"{"format":1,"time":"x","how":"Moved it"}"#)
        .unwrap();
    fs::create_dir_all(data.join(FOLDER).join("20261119-110000.partial")).unwrap();
    let notes = list(&data);
    assert_eq!(notes.open.iter().map(|n| n.words.as_str()).collect::<Vec<_>>(), ["newer", "older"]);
    assert_eq!(notes.dealt_count, 1);
    assert_eq!(notes.dealt[0].resolved.as_ref().unwrap().how, "Moved it");
    assert!(notes.open[0].has_picture);
    let _ = fs::remove_dir_all(&data);
}

#[test]
fn only_a_note_name_reaches_the_file_manager() {
    assert!(show(Path::new("."), "../../windows").is_err());
}
