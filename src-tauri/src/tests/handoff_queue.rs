use super::*;

#[test]
fn a_handoff_s_id_is_the_kit_s_and_nothing_else() {
    for right in ["20261231-101500-own", "20261231-101500-2-cc-s5"] {
        assert!(well_formed_handoff(right), "{right}");
    }
    for wrong in ["", "--json", "20261231-101500-../x", "20261231-101500-OWN", "own", &"1".repeat(81)] {
        assert!(!well_formed_handoff(wrong), "{wrong}");
        assert!(open(wrong, false).is_err() && not_needed(wrong).is_err());
    }
}

#[test]
fn what_the_person_typed_is_never_an_option() {
    assert_eq!(
        write_arguments("D:/my mods", "--force"),
        ["design-progress", "queue-write", "--root=D:/my mods", "--name=--force", "--json"]
    );
    assert_eq!(
        id_arguments(OPENED, "20261231-101500-own"),
        ["design-progress", "queue-opened", "20261231-101500-own", "--json"]
    );
}

#[test]
fn it_opens_in_its_own_folder_or_in_the_window_in_front() {
    let found = json!({"handoffs": [
        {"id": "1-own", "give": "whole", "giveShort": "short", "folder": "D:/my-mods"},
        {"id": "2-own", "give": "whole", "giveShort": "short", "folder": null},
    ]});
    let (words, short) = ("whole".to_owned(), "short".to_owned());
    assert_eq!(
        opening(&found, "1-own", false).unwrap(),
        (words.clone(), short.clone(), Some(PathBuf::from("D:/my-mods")))
    );
    assert_eq!(opening(&found, "1-own", true).unwrap(), (words.clone(), short.clone(), None));
    assert_eq!(opening(&found, "2-own", true).unwrap(), (words, short, None));
    assert!(opening(&found, "2-own", false).unwrap_err().detail.contains("not known on this computer"));
    assert!(opening(&found, "3-own", true).unwrap_err().detail.contains("does not wait any more"));
}
