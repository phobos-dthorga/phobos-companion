use super::*;
use crate::kit;
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};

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

#[test]
fn closing_ends_the_readings_and_nothing_else() {
    let at_work = AtWork::default();
    let (mut reads, mut done, mut writes) = (working(), working(), working());
    let held = at_work.begin(reads.id());
    drop(at_work.begin(done.id()));
    at_work.end();
    assert!(gone(&mut reads));
    assert!(done.try_wait().unwrap().is_none() && writes.try_wait().unwrap().is_none());
    drop(held);

    // One that starts now has nobody to answer, until the program turns out to stay.
    let held = at_work.begin(done.id());
    assert!(gone(&mut done));
    drop(held);
    at_work.stay();
    let held = at_work.begin(writes.id());
    assert!(writes.try_wait().unwrap().is_none());
    drop(held);
    crate::process::end_tree(&mut writes);
}
