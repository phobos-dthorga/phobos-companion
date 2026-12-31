use super::*;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT: AtomicUsize = AtomicUsize::new(0);

fn folder() -> PathBuf {
    let folder = std::env::temp_dir().join(format!(
        "companion-unfinished-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    ));
    fs::create_dir_all(&folder).unwrap();
    folder
}

fn words(text: &str) -> Item {
    Item {
        address: "dthorga://chat/rimworld".into(),
        about: "A message to the agent".into(),
        begins: text.chars().take(40).collect(),
        content: json!({"text": text}),
    }
}

fn texts(opened: &Opened) -> Vec<&str> {
    opened.items.iter().map(|kept| kept.item.content["text"].as_str().unwrap()).collect()
}

const HOME: &str = "dthorga://home/rimworld";
const LOGS: &str = "dthorga://logs/rimworld?signature=a1";

#[test]
fn a_first_start_has_nothing_to_go_back_to_and_both_choices_on() {
    let data = folder();
    let opened = Keeper::new().open(&data);
    assert_eq!(opened, Opened { choice: BOTH, place: None, held: None, suddenly: false, items: Vec::new(), unread: 0 });
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_window_closed_and_opened_again_is_where_it_was_with_what_was_typed() {
    let data = folder();
    // The same program: the window went, and the program stayed by the clock.
    let keeper = Keeper::new();
    keeper.open(&data);
    keeper.at(HOME).unwrap();
    keeper.settled();
    keeper.at(LOGS).unwrap();
    keeper.item("chat/rimworld", Some(words("Half a sent"))).unwrap();
    keeper.closed();
    let opened = keeper.open(&data);
    assert_eq!((opened.place.as_deref(), opened.suddenly), (Some(LOGS), false));
    assert_eq!(texts(&opened), ["Half a sent"]);
    keeper.settled();
    keeper.closed();
    // And another program, after a real end.
    let next = Keeper::new();
    let opened = next.open(&data);
    assert_eq!((opened.place.as_deref(), opened.suddenly), (Some(LOGS), false));
    assert_eq!(texts(&opened), ["Half a sent"]);
    // Sent: it is gone, for good.
    next.item("chat/rimworld", None).unwrap();
    next.closed();
    assert!(Keeper::new().open(&data).items.is_empty());
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_program_that_ended_without_closing_is_told_apart_and_loses_no_words() {
    let data = folder();
    let first = Keeper::new();
    first.open(&data);
    first.at(LOGS).unwrap();
    first.settled();
    first.item("chat/rimworld", Some(words("typed before the cut"))).unwrap();
    assert!(first.write());
    // The power goes: nothing is told, and nothing closes.
    drop(first);
    let opened = Keeper::new().open(&data);
    assert_eq!((opened.place.as_deref(), opened.held.as_deref(), opened.suddenly), (Some(LOGS), None, true));
    assert_eq!(texts(&opened), ["typed before the cut"]);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_page_that_never_opened_is_offered_and_not_opened_again() {
    let data = folder();
    let first = Keeper::new();
    first.open(&data);
    first.at(LOGS).unwrap();
    first.settled();
    first.closed();
    // Its page stops the window, and the program is ended by hand.
    let stuck = Keeper::new();
    assert_eq!(stuck.open(&data).place.as_deref(), Some(LOGS));
    drop(stuck);
    let next = Keeper::new();
    let opened = next.open(&data);
    assert_eq!((opened.place, opened.held.as_deref(), opened.suddenly), (None, Some(LOGS), true));
    // On Home now, which opens as any page does.
    next.at(HOME).unwrap();
    next.settled();
    next.closed();
    assert_eq!(Keeper::new().open(&data).place.as_deref(), Some(HOME));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_window_closed_at_once_opens_there_again_but_a_stuck_one_that_closed_does_not() {
    let data = folder();
    let first = Keeper::new();
    first.open(&data);
    first.at(LOGS).unwrap();
    first.closed();
    let hurried = Keeper::new();
    assert_eq!(hurried.open(&data).place.as_deref(), Some(LOGS), "closed before it had settled, in a hurry");
    let Some(long_ago) = Instant::now().checked_sub(2 * STUCK) else { return };
    lock(&hurried.held).opening = Some(long_ago);
    hurried.closed();
    let opened = Keeper::new().open(&data);
    assert_eq!((opened.place, opened.held.as_deref()), (None, Some(LOGS)));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_window_only_loaded_again_is_no_sudden_end() {
    let data = folder();
    let keeper = Keeper::new();
    keeper.open(&data);
    keeper.at(LOGS).unwrap();
    let opened = keeper.open(&data);
    assert_eq!((opened.place.as_deref(), opened.held.as_deref(), opened.suddenly), (Some(LOGS), None, false));
    keeper.settled();
    assert!(!keeper.open(&data).suddenly);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn what_is_switched_off_is_not_kept_and_words_kept_before_wait_for_the_person() {
    let data = folder();
    let keeper = Keeper::new();
    keeper.open(&data);
    keeper.at(LOGS).unwrap();
    keeper.item("one", Some(words("from before"))).unwrap();
    keeper.write();
    assert!(data.join(PLACE_FILE).exists());
    let off = Choice { place: false, words: false };
    assert_eq!(keeper.choose(&data, off).unwrap(), off);
    assert_eq!(choice(&data), off);
    assert!(!data.join(PLACE_FILE).exists());
    keeper.at(HOME).unwrap();
    keeper.item("two", Some(words("from after"))).unwrap();
    keeper.closed();
    assert!(!data.join(PLACE_FILE).exists());
    let next = Keeper::new();
    let opened = next.open(&data);
    assert_eq!((opened.place, opened.suddenly), (None, false));
    assert_eq!(texts(&Opened { place: None, ..opened }), ["from before"]);
    // What is let go goes, whatever is chosen.
    next.item("one", None).unwrap();
    next.closed();
    assert!(Keeper::new().open(&data).items.is_empty());
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn files_a_power_cut_spoiled_cost_only_themselves() {
    let data = folder();
    let keeper = Keeper::new();
    keeper.open(&data);
    for key in ["whole", "zeros", "cut", "other"] {
        keeper.item(key, Some(words(key))).unwrap();
    }
    keeper.write();
    let zeros = file_of(&data, "zeros");
    let long = fs::metadata(&zeros).unwrap().len() as usize;
    fs::write(&zeros, vec![0_u8; long]).unwrap();
    let cut = file_of(&data, "cut");
    let text = fs::read_to_string(&cut).unwrap();
    fs::write(&cut, &text[..text.len() / 2]).unwrap();
    // One under another's name is not taken for it.
    fs::copy(file_of(&data, "whole"), file_of(&data, "other")).unwrap();
    // Cut off just before its last step: the first writing of one, whole beside its own name, and one that is not whole.
    let beside = |key: &str| file_of(&data, key).with_extension("json.tmp");
    let kept = Kept { key: "beside".into(), at: 5, item: words("beside") };
    fs::write(beside("beside"), json!({"version": FORMAT, "kept": kept}).to_string()).unwrap();
    fs::write(beside("torn"), "{\"version\": 1, \"ke").unwrap();
    // And an older one kept, with its next writing torn.
    fs::write(beside("whole"), "").unwrap();
    let opened = Keeper::new().open(&data);
    let mut found = texts(&opened);
    found.sort_unstable();
    assert_eq!((found, opened.unread), (vec!["beside", "whole"], 3));
    assert!(!zeros.exists(), "nothing was in it");
    assert!(cut.exists(), "what can't be read is left where it is");
    assert!(!beside("torn").exists() && !beside("whole").exists());
    fs::write(data.join(PLACE_FILE), vec![0_u8; 90]).unwrap();
    let opened = Keeper::new().open(&data);
    assert_eq!((opened.place, opened.held, opened.suddenly), (None, None, false));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn what_could_not_be_written_is_said_and_tried_again() {
    let data = folder();
    let keeper = Keeper::new();
    keeper.open(&data);
    // A file stands where the folder should be.
    fs::write(data.join(FOLDER), "").unwrap();
    assert_eq!(keeper.item("one", Some(words("kept in the end"))).unwrap(), None);
    assert!(!keeper.write());
    assert!(keeper.at(HOME).unwrap().is_some());
    fs::remove_file(data.join(FOLDER)).unwrap();
    assert!(keeper.write());
    assert_eq!(keeper.at(HOME).unwrap(), None);
    assert_eq!(texts(&Keeper::new().open(&data)), ["kept in the end"]);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn only_a_page_and_words_of_a_sane_size_are_taken() {
    let data = folder();
    let keeper = Keeper::new();
    keeper.open(&data);
    for address in ["", "https://example.com/", "dthorga://logs/\nx", &format!("{SCHEME}{}", "a".repeat(MAX_ADDRESS))] {
        assert!(keeper.at(address).is_err(), "{address}");
        assert!(keeper.item("key", Some(Item { address: address.into(), ..words("a") })).is_err());
    }
    assert!(keeper.item("", Some(words("a"))).is_err());
    assert!(keeper.item("a\nb", Some(words("a"))).is_err());
    assert!(keeper.item("large", Some(words(&"a".repeat(MAX_CONTENT)))).is_err());
    assert!(keeper.item("lines", Some(words("one\ntwo"))).is_err(), "how it begins is one line");
    keeper.write();
    assert!(Keeper::new().open(&data).items.is_empty());
    fs::remove_dir_all(&data).unwrap();
}
