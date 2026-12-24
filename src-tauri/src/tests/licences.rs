use super::*;

const SOUND: &str = r#"{"version": 1, "components": [
    {"name": "one", "version": "1.0", "licence": "MIT", "source": "", "part": "In the program", "note": "", "texts": [0]},
    {"name": "two", "version": "2.0", "licence": "MIT", "source": "", "part": "In its window", "note": "", "texts": [1, 0]}],
    "texts": ["shared words", "its own words"]}"#;

fn runtime(name: &str, data: Option<&str>) -> PathBuf {
    let runtime = std::env::temp_dir().join(format!("companion-licences-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&runtime);
    fs::create_dir_all(runtime.join(FOLDER)).unwrap();
    if let Some(data) = data {
        fs::write(runtime.join(FOLDER).join(DATA), data).unwrap();
    }
    runtime
}

#[test]
fn lists_what_is_carried_and_gives_the_texts_of_one() {
    let runtime = runtime("sound", Some(SOUND));
    let read = read(Some(&runtime)).unwrap();
    assert_eq!(read.components.iter().map(|one| one.name.as_str()).collect::<Vec<_>>(), ["one", "two"]);
    assert!(read.page.ends_with(PAGE));
    assert_eq!(texts(Some(&runtime), 1).unwrap(), ["its own words", "shared words"]);
    assert!(texts(Some(&runtime), 2).is_err());
    fs::remove_dir_all(runtime).unwrap();
}

#[test]
fn a_file_that_is_missing_or_not_whole_is_said_never_shown_as_nothing() {
    let missing = runtime("missing", None);
    assert_eq!(read(Some(&missing)).unwrap_err().code, FailureCode::Unreadable);
    assert_eq!(read(None).unwrap_err().code, FailureCode::Unreadable);
    fs::remove_dir_all(missing).unwrap();
    for (name, data) in [
        ("cut", SOUND[..80].to_owned()),
        ("none", r#"{"version": 1, "components": [], "texts": []}"#.to_owned()),
        ("lacking", SOUND.replace("[1, 0]", "[]")),
        ("beyond", SOUND.replace("[1, 0]", "[7]")),
        ("newer", SOUND.replace("\"version\": 1,", "\"version\": 2,")),
    ] {
        let runtime = runtime(name, Some(&data));
        assert_eq!(read(Some(&runtime)).unwrap_err().code, FailureCode::Unreadable, "{name}");
        fs::remove_dir_all(runtime).unwrap();
    }
}
