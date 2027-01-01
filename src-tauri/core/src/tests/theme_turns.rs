use super::*;
use std::collections::BTreeSet;
use std::fs;

fn folder(name: &str) -> PathBuf {
    let path = std::env::temp_dir().join(format!("companion-turns-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&path);
    path
}

fn at(day: i64, hour: u16) -> Option<time::Local> {
    Some(time::Local { day, minute: hour * 60 })
}

const FIRST: fn(usize) -> usize = |_| 0;
const LAST: fn(usize) -> usize = |count| count - 1;

/// Each day from now, with the day it last changed on set to a known one.
fn each_day(folder: &Path, last: i64) {
    choose(folder, When::Day, 4).unwrap();
    let mut now = kept(folder);
    now.day = Some(last);
    keep(folder, &now).unwrap();
}

#[test]
fn nothing_changes_until_the_person_says_so_and_high_contrast_is_not_ticked() {
    let folder = folder("never");
    let status = themes::status(&folder);
    assert_eq!(status.turning.when, When::Never);
    assert_eq!(status.turning.turns_at, 4);
    assert!(status.turning.enough);
    let left_out: Vec<&str> = status
        .themes
        .iter()
        .filter(|offered| !status.turning.ticked.contains(&offered.theme.id))
        .map(|offered| offered.theme.name.as_str())
        .collect();
    assert_eq!(left_out, ["High contrast"]);
    assert_eq!(look_at(&folder, false, at(100, 12), &FIRST).unwrap(), None);
    // A window that opens is told its theme all the same.
    assert_eq!(look_at(&folder, true, at(100, 12), &FIRST).unwrap().unwrap().active.id, themes::DEFAULT_ID);
}

#[test]
fn every_ticked_theme_has_its_turn_before_any_comes_back_and_none_twice_running() {
    for pick in [FIRST, LAST, |count: usize| count / 2] {
        let folder = folder("bag");
        let ticked = themes::status(&folder).turning.ticked;
        let mut seen = vec![themes::DEFAULT_ID.to_owned()];
        for _ in 0..ticked.len() * 3 - 1 {
            seen.push(surprise_at(&folder, false, at(1, 12), &pick).unwrap().active.id);
        }
        for round in seen.chunks(ticked.len()) {
            assert_eq!(round.iter().collect::<BTreeSet<_>>().len(), ticked.len(), "one came back early: {round:?}");
        }
        assert!(seen.windows(2).all(|two| two[0] != two[1]), "the same twice running: {seen:?}");
        fs::remove_dir_all(&folder).unwrap();
    }
}

#[test]
fn the_day_turns_once_at_the_hour_chosen() {
    let folder = folder("day");
    each_day(&folder, 100);
    let was = themes::status(&folder).active.id;
    // Late the same night, and just before four.
    assert_eq!(look_at(&folder, false, at(100, 23), &FIRST).unwrap(), None);
    assert_eq!(look_at(&folder, false, at(101, 3), &FIRST).unwrap(), None);
    let next = look_at(&folder, false, at(101, 4), &FIRST).unwrap().unwrap().active.id;
    assert_ne!(next, was);
    assert_eq!(look_at(&folder, false, at(101, 9), &FIRST).unwrap(), None, "once a day");
    // A week away is one change, not seven.
    assert!(look_at(&folder, false, at(108, 9), &FIRST).unwrap().is_some());
    assert_eq!(look_at(&folder, false, at(108, 10), &FIRST).unwrap(), None);
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn a_flight_west_changes_nothing_and_a_clock_put_right_does_not_hold_it_for_years() {
    let folder = folder("clock");
    each_day(&folder, 100);
    assert_eq!(look_at(&folder, false, at(99, 20), &FIRST).unwrap(), None);
    assert!(look_at(&folder, false, at(50, 20), &FIRST).unwrap().is_some());
    assert_eq!(look_at(&folder, false, None, &FIRST).unwrap(), None, "a clock that can't be read");
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn each_time_it_opens_is_the_window_opening_and_nothing_else() {
    let folder = folder("opening");
    choose(&folder, When::Opening, 4).unwrap();
    assert_eq!(look_at(&folder, false, at(900, 12), &FIRST).unwrap(), None);
    let first = look_at(&folder, true, at(900, 12), &FIRST).unwrap().unwrap().active.id;
    let second = look_at(&folder, true, at(900, 12), &FIRST).unwrap().unwrap().active.id;
    assert_ne!(first, themes::DEFAULT_ID);
    assert_ne!(first, second);
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn not_this_one_again_unticks_it_and_takes_another() {
    let folder = folder("not-again");
    let status = surprise_at(&folder, true, at(1, 12), &FIRST).unwrap();
    assert!(!status.turning.ticked.contains(&themes::DEFAULT_ID.to_owned()));
    assert_ne!(status.active.id, themes::DEFAULT_ID);
    for _ in 0..20 {
        assert_ne!(surprise_at(&folder, false, at(1, 12), &FIRST).unwrap().active.id, themes::DEFAULT_ID);
    }
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn with_fewer_than_two_ticked_it_says_why_and_the_theme_stays() {
    let folder = folder("few");
    each_day(&folder, 100);
    for id in themes::status(&folder).turning.ticked {
        tick(&folder, &id, id == themes::DEFAULT_ID).unwrap();
    }
    let status = themes::status(&folder);
    assert!(!status.turning.enough);
    assert_eq!(look_at(&folder, false, at(101, 12), &FIRST).unwrap(), None);
    assert!(surprise_at(&folder, false, at(101, 12), &FIRST).unwrap_err().detail.contains("no other theme is ticked"));
    assert!(choose(&folder, When::Opening, 4).unwrap_err().detail.contains("fewer than two"));
    // Never can always be chosen.
    assert_eq!(choose(&folder, When::Never, 4).unwrap().turning.when, When::Never);
    assert!(tick(&folder, "no.such.theme", true).is_err());
    assert!(choose(&folder, When::Day, 24).is_err());
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn a_theme_that_can_no_longer_be_read_is_passed_over_and_the_kept_file_is_no_theme() {
    let folder = folder("broken");
    let mut theme = themes::built_ins().remove(0);
    theme.id = "my.theme".to_owned();
    theme.name = "Mine".to_owned();
    theme.colours.insert("canvas".to_owned(), "#170C21".to_owned());
    // One the person makes may come by itself from the start.
    assert!(themes::keep(&folder, &theme.to_file()).unwrap().turning.ticked.contains(&theme.id));
    themes::choose(&folder, themes::DEFAULT_ID).unwrap();
    fs::write(themes::file_of(&folder, &theme.id), "{}").unwrap();
    for _ in 0..20 {
        let status = surprise_at(&folder, false, at(1, 12), &LAST).unwrap();
        assert_ne!(status.active.id, theme.id);
        assert_eq!(status.fell_back, None);
        assert_eq!(status.unreadable.len(), 1, "{:?}", status.unreadable);
    }
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn a_kept_file_that_cannot_be_read_changes_nothing() {
    let folder = folder("half");
    fs::create_dir_all(&folder).unwrap();
    fs::write(file(&folder), "{ \"when\": \"somet").unwrap();
    assert_eq!(look_at(&folder, false, at(1, 12), &FIRST).unwrap(), None);
    assert_eq!(themes::status(&folder).turning.when, When::Never);
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn any_of_keeps_within_the_bag() {
    for count in 1..9 {
        assert!((0..50).all(|_| any_of(count) < count));
    }
}
