use super::*;
use crate::page_times::{usual, worked};

const LIMITS: Limits =
    Limits { aside: Duration::from_secs(6), quiet: Duration::from_secs(20), whole: Duration::from_secs(60) };
const SECOND: Duration = Duration::from_secs(1);

fn after(seconds: u32, talks: bool) -> Verdict {
    let mut patience = Patience::default();
    for _ in 0..seconds {
        patience.passed(SECOND, false);
        if talks {
            patience.heard();
        }
    }
    patience.verdict(&LIMITS)
}

#[test]
fn a_silent_reading_gives_up_its_turn_and_then_is_ended() {
    assert_eq!(after(5, false), Verdict::GoOn);
    assert_eq!(after(6, false), Verdict::StepAside);
    assert_eq!(after(20, false), Verdict::Silent);
}

#[test]
fn one_that_talks_goes_on_until_it_has_worked_far_too_long() {
    assert_eq!(after(59, true), Verdict::StepAside);
    assert_eq!(after(60, true), Verdict::TooLong);
}

#[test]
fn one_that_waits_for_another_gives_up_its_turn_but_is_never_ended() {
    let mut patience = Patience::default();
    for _ in 0..1000 {
        patience.passed(SECOND, true);
    }
    assert_eq!(patience.verdict(&LIMITS), Verdict::StepAside);
}

#[test]
fn a_computer_asleep_ends_nothing() {
    let mut patience = Patience::default();
    patience.passed(Duration::from_secs(8 * 60 * 60), false);
    assert_eq!(patience.verdict(&LIMITS), Verdict::GoOn, "the computer slept for the night");
}

#[test]
fn a_reading_that_is_usually_slow_is_given_longer() {
    assert_eq!(LEAST.after(None), LEAST);
    assert_eq!(LEAST.after(Some(SECOND)), LEAST, "never less than the least");
    let slow = LEAST.after(Some(Duration::from_secs(5 * 60)));
    assert_eq!((slow.aside, slow.quiet), (Duration::from_secs(15 * 60), Duration::from_secs(50 * 60)));
    worked("watched-test slow", SECOND * 9);
    worked("watched-test slow", SECOND * 2);
    assert_eq!(usual("watched-test slow"), Some(SECOND * 9), "the longest is what it may take again");
    assert_eq!(usual("watched-test other"), None);
}
