use super::*;
use crate::kit;
use crate::lanes::{Lane, Queue, place};
use std::process::{Command, Stdio};

/// A process with one of its own, as a tool with a helper has.
fn working() -> Child {
    let program = "import subprocess, sys, time\nsubprocess.run([sys.executable, '-c', 'import time; time.sleep(60)'])";
    Command::new(kit::runtime().python).args(["-c", program]).stdin(Stdio::null()).spawn().unwrap()
}

fn gone(child: &mut Child) -> bool {
    let until = Instant::now() + Duration::from_secs(10);
    while Instant::now() < until {
        if child.try_wait().unwrap().is_some() {
            return true;
        }
        std::thread::sleep(Duration::from_millis(50));
    }
    false
}

fn reading<'a>(at_work: &'a AtWork, child: &Child) -> Reading<'a> {
    let reading = at_work.begin("boats list".to_owned(), None, None);
    reading.runs(child, None);
    reading
}

#[test]
fn closing_ends_the_readings_and_nothing_else() {
    let at_work = AtWork::default();
    let (mut reads, mut writes) = (working(), working());
    let held = reading(&at_work, &reads);
    at_work.end();
    assert!(gone(&mut reads));
    assert!(writes.try_wait().unwrap().is_none(), "what is not a reading goes on");
    drop(held);

    // One that starts now has nobody to answer, until the program turns out to stay.
    let mut late = working();
    let held = reading(&at_work, &late);
    assert!(gone(&mut late));
    drop(held);
    at_work.stay();
    let held = at_work.begin("boats list".to_owned(), None, None);
    let tied = held.runs(&writes, None);
    assert!(writes.try_wait().unwrap().is_none());
    if let Some(tied) = &tied {
        tied.let_go();
    }
    drop((held, tied));
    std::thread::sleep(Duration::from_millis(200));
    assert!(writes.try_wait().unwrap().is_none(), "one let go of is not ended with what held it");
    crate::process::end_tree(&mut writes);
}

#[test]
fn a_reading_in_the_way_is_named_and_stopped_by_its_number() {
    let (at_work, queue) = (AtWork::default(), Queue::new(1));
    let turn = queue.take(Lane::Read, || {});
    let holds = at_work.begin("boats list".to_owned(), None, place());
    let waits = at_work.begin("boats find".to_owned(), None, None);
    holds.doing("Counting the oars");
    let in_the_way = at_work.holding_turns();
    assert_eq!(in_the_way.len(), 1);
    assert_eq!((in_the_way[0].what.as_str(), in_the_way[0].doing.as_str()), ("boats list", "Counting the oars"));
    assert!(at_work.stop(in_the_way[0].id.unwrap()));
    assert!(holds.stopped() && !waits.stopped());
    drop(turn);
    assert!(at_work.holding_turns().is_empty(), "its turn ended, so it is in nobody's way");
    let id = holds.id;
    drop(holds);
    assert!(!at_work.stop(id), "one that is done can't be stopped");
}

#[test]
fn a_lock_held_by_one_of_these_names_it_and_any_other_holder_is_not_ours_to_stop() {
    let at_work = AtWork::default();
    let mut child = working();
    let held = reading(&at_work, &child);
    let ours = at_work.process(child.id(), Duration::from_secs(5));
    assert_eq!((ours.id, ours.what.as_str()), (Some(held.id), "boats list"));
    let theirs = at_work.process(1, Duration::from_secs(5));
    assert_eq!((theirs.id, theirs.what.as_str(), theirs.seconds), (None, "", 5));
    drop(held);
    crate::process::end_tree(&mut child);
}
