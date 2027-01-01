use super::*;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

/// How things stand in a test where nothing changes.
fn same() -> String {
    String::new()
}

/// Waits up to two seconds for a condition another thread makes true.
fn soon(check: impl Fn() -> bool) -> bool {
    for _ in 0..200 {
        if check() {
            return true;
        }
        thread::sleep(Duration::from_millis(10));
    }
    false
}

#[test]
fn the_free_lane_never_takes_a_turn() {
    let queue = Queue::new(1);
    let _held = queue.take(Lane::Read, || {});
    assert!(queue.take(Lane::Free, || panic!("the free lane never waits")).is_none());
}

#[test]
fn a_thread_keeps_its_lane_only_within() {
    assert_eq!(current(), Lane::Free);
    let inside = within(Lane::Background, current);
    assert_eq!(inside, Lane::Background);
    assert_eq!(current(), Lane::Free);
}

#[test]
fn reads_beyond_the_limit_wait_for_a_turn_to_end() {
    let queue = Arc::new(Queue::new(2));
    let first = queue.take(Lane::Read, || {});
    let _second = queue.take(Lane::Read, || {});
    let told = Arc::new(AtomicBool::new(false));
    let (waiting, heard) = (Arc::clone(&queue), Arc::clone(&told));
    let third = thread::spawn(move || {
        let _turn = waiting.take(Lane::Read, || heard.store(true, Ordering::SeqCst));
    });
    assert!(soon(|| told.load(Ordering::SeqCst)), "the third read was told it waits");
    assert_eq!(queue.running(), (2, 0, 1));
    drop(first);
    third.join().unwrap();
    assert_eq!(queue.running(), (1, 0, 0));
}

#[test]
fn a_reading_ahead_waits_while_a_read_waits_and_runs_one_at_a_time() {
    let queue = Arc::new(Queue::new(2));
    queue.set_ahead(1);
    let ahead = queue.take(Lane::Background, || {});
    // A second reading ahead waits for the first, though a turn is free.
    let started = Arc::new(AtomicBool::new(false));
    let (other, flag) = (Arc::clone(&queue), Arc::clone(&started));
    let second = thread::spawn(move || {
        let _turn = other.take(Lane::Background, || {});
        flag.store(true, Ordering::SeqCst);
    });
    thread::sleep(Duration::from_millis(50));
    assert!(!started.load(Ordering::SeqCst));
    // Reads never wait for readings ahead: two run beside the one ahead.
    let one = queue.take(Lane::Read, || panic!("a read waited for a reading ahead"));
    let two = queue.take(Lane::Read, || panic!("a read waited for a reading ahead"));
    drop(ahead);
    thread::sleep(Duration::from_millis(50));
    assert!(!started.load(Ordering::SeqCst), "the reads fill every turn, so the next reading ahead waits");
    drop(one);
    drop(two);
    second.join().unwrap();
    assert!(started.load(Ordering::SeqCst));
    assert_eq!(queue.running(), (0, 0, 0));
}

#[test]
fn a_whole_reading_holds_one_turn_and_its_kit_runs_take_none() {
    let queue = Queue::new(3);
    let (running, inner) = whole_in(&queue, Lane::Background, || {
        (queue.running(), turn(|| panic!("a kit run inside a whole reading never waits")).is_none())
    });
    assert_eq!(running, (0, 1, 0));
    assert!(inner);
    assert_eq!(queue.running(), (0, 0, 0));
    assert!(!HELD.with(Cell::get), "the thread lets go of its held turn afterwards");
}

#[test]
fn readings_ahead_go_in_the_order_they_asked() {
    let queue = Arc::new(Queue::new(3));
    queue.set_ahead(1);
    let first = queue.take(Lane::Background, || {});
    let order = Arc::new(Mutex::new(Vec::new()));
    let mut waiting = Vec::new();
    for number in 0..4 {
        let (mine, order) = (Arc::clone(&queue), Arc::clone(&order));
        waiting.push(thread::spawn(move || {
            let _turn = mine.take(Lane::Background, || {});
            order.lock().unwrap().push(number);
        }));
        // Each asks only once the one before is waiting, so the order asked is known.
        assert!(soon(|| queue.counts().next_ticket == number + 2));
    }
    drop(first);
    for thread in waiting {
        thread.join().unwrap();
    }
    assert_eq!(*order.lock().unwrap(), vec![0, 1, 2, 3]);
}

#[test]
fn the_panels_reading_goes_before_those_ahead_and_after_a_page() {
    let queue = Arc::new(Queue::new(1));
    let held = queue.take(Lane::Read, || {});
    let order = Arc::new(Mutex::new(Vec::new()));
    let mut asked = Vec::new();
    for (name, lane) in [("ahead", Lane::Background), ("panel", Lane::Panel), ("page", Lane::Read)] {
        let (queue, order, told) = (Arc::clone(&queue), Arc::clone(&order), Arc::new(AtomicBool::new(false)));
        let heard = Arc::clone(&told);
        asked.push(thread::spawn(move || {
            let _turn = queue.take(lane, || heard.store(true, Ordering::SeqCst));
            order.lock().unwrap().push(name);
        }));
        assert!(soon(|| told.load(Ordering::SeqCst)), "{name} waits");
    }
    drop(held);
    for one in asked {
        one.join().unwrap();
    }
    assert_eq!(*order.lock().unwrap(), ["page", "panel", "ahead"]);
    assert_eq!(queue.running(), (0, 0, 0));
}

#[test]
fn the_same_reading_asked_ahead_twice_runs_once() {
    let (queue, readings) = (Arc::new(Queue::new(3)), Arc::new(Readings::default()));
    let runs = Arc::new(std::sync::atomic::AtomicUsize::new(0));
    let release = Arc::new(AtomicBool::new(false));
    let ask = || {
        let (queue, readings, runs, release) =
            (Arc::clone(&queue), Arc::clone(&readings), Arc::clone(&runs), Arc::clone(&release));
        thread::spawn(move || {
            readings.ahead(&queue, "test_lists/game", same, || {
                runs.fetch_add(1, Ordering::SeqCst);
                while !release.load(Ordering::SeqCst) {
                    thread::sleep(Duration::from_millis(5));
                }
                Ok(serde_json::json!(7))
            })
        })
    };
    let one = ask();
    assert!(soon(|| runs.load(Ordering::SeqCst) == 1));
    let two = ask();
    thread::sleep(Duration::from_millis(50));
    release.store(true, Ordering::SeqCst);
    assert_eq!(one.join().unwrap().unwrap(), serde_json::json!(7));
    assert_eq!(two.join().unwrap().unwrap(), serde_json::json!(7));
    assert_eq!(runs.load(Ordering::SeqCst), 1);
}

#[test]
fn a_page_joins_the_same_reading_running_ahead() {
    let (queue, readings) = (Arc::new(Queue::new(3)), Arc::new(Readings::default()));
    let (started, release) = (Arc::new(AtomicBool::new(false)), Arc::new(AtomicBool::new(false)));
    let ahead = {
        let (queue, readings, started, release) =
            (Arc::clone(&queue), Arc::clone(&readings), Arc::clone(&started), Arc::clone(&release));
        thread::spawn(move || {
            readings.ahead(&queue, "mod_installs/game", same, || {
                started.store(true, Ordering::SeqCst);
                while !release.load(Ordering::SeqCst) {
                    thread::sleep(Duration::from_millis(5));
                }
                Ok(serde_json::json!("ahead"))
            })
        })
    };
    assert!(soon(|| started.load(Ordering::SeqCst)));
    let page = {
        let readings = Arc::clone(&readings);
        thread::spawn(move || {
            readings.page(Lane::Read, "mod_installs/game", false, same, || {
                panic!("the page joins rather than reading twice")
            })
        })
    };
    thread::sleep(Duration::from_millis(30));
    release.store(true, Ordering::SeqCst);
    assert_eq!(page.join().unwrap().unwrap(), serde_json::json!("ahead"));
    assert_eq!(ahead.join().unwrap().unwrap(), serde_json::json!("ahead"));
}

#[test]
fn a_page_never_waits_behind_readings_ahead_and_answers_the_one_waiting() {
    let (queue, readings) = (Arc::new(Queue::new(3)), Arc::new(Readings::default()));
    // Another reading ahead holds the one turn, so the test list's reading ahead waits.
    queue.set_ahead(1);
    let other = queue.take(Lane::Background, || {});
    let waiting = {
        let (queue, readings) = (Arc::clone(&queue), Arc::clone(&readings));
        thread::spawn(move || {
            readings.ahead(&queue, "test_lists/game", same, || panic!("the page's answer stands for the reading ahead"))
        })
    };
    assert!(soon(|| queue.counts().next_ticket == 2));
    // The page reads at once, in the Read lane, though the reading ahead of the same answer still waits.
    let lane = Arc::new(Mutex::new(Lane::Free));
    let seen = Arc::clone(&lane);
    let answer = readings.page(Lane::Read, "test_lists/game", false, same, move || {
        *seen.lock().unwrap() = current();
        Ok(serde_json::json!("page"))
    });
    assert_eq!(answer.unwrap(), serde_json::json!("page"));
    assert_eq!(*lane.lock().unwrap(), Lane::Read);
    drop(other);
    assert_eq!(waiting.join().unwrap().unwrap(), serde_json::json!("page"));
    assert_eq!(queue.running(), (0, 0, 0));
}

#[test]
fn a_reading_ahead_after_an_answer_reads_afresh() {
    let (queue, readings) = (Queue::new(3), Readings::default());
    assert_eq!(readings.ahead(&queue, "x", same, || Ok(serde_json::json!(1))).unwrap(), serde_json::json!(1));
    assert_eq!(readings.ahead(&queue, "x", same, || Ok(serde_json::json!(2))).unwrap(), serde_json::json!(2));
    assert!(readings.asked().is_empty());
}

#[test]
fn readings_ahead_run_as_many_at_once_as_chosen() {
    let queue = Arc::new(Queue::new(3));
    assert_eq!(queue.ahead(), AHEAD_AT_ONCE, "two at once until the person chooses");
    let one = queue.take(Lane::Background, || panic!("the first of two never waits"));
    let two = queue.take(Lane::Background, || panic!("the second of two never waits"));
    assert_eq!(queue.running(), (0, 2, 0));
    let started = Arc::new(AtomicBool::new(false));
    let (other, flag) = (Arc::clone(&queue), Arc::clone(&started));
    let third = thread::spawn(move || {
        let _turn = other.take(Lane::Background, || {});
        flag.store(true, Ordering::SeqCst);
    });
    thread::sleep(Duration::from_millis(50));
    assert!(!started.load(Ordering::SeqCst), "a third waits while two run");
    // Choosing three lets it go at once, without either ending.
    queue.set_ahead(3);
    third.join().unwrap();
    assert!(started.load(Ordering::SeqCst));
    drop((one, two));
    // A choice beyond the queue's limit, or nought, is held to it.
    queue.set_ahead(9);
    assert_eq!(queue.ahead(), 3);
    queue.set_ahead(0);
    assert_eq!(queue.ahead(), 1);
}

/// Starts a page's reading that goes on until it is let go, and says how many have begun.
fn long_reading(
    readings: &Arc<Readings>,
    runs: &Arc<AtomicUsize>,
    release: &Arc<AtomicBool>,
    stands: &'static str,
    fresh: bool,
) -> thread::JoinHandle<Result<Value, Failure>> {
    let (readings, runs, release) = (Arc::clone(readings), Arc::clone(runs), Arc::clone(release));
    thread::spawn(move || {
        readings.page(
            Lane::Read,
            "x",
            fresh,
            || stands.to_owned(),
            || {
                let mine = runs.fetch_add(1, Ordering::SeqCst) + 1;
                while !release.load(Ordering::SeqCst) {
                    thread::sleep(Duration::from_millis(5));
                }
                Ok(serde_json::json!(mine))
            },
        )
    })
}

#[test]
fn a_pages_own_reading_is_joined_by_another_and_by_one_asked_ahead() {
    let (readings, runs, release) = (Arc::default(), Arc::default(), Arc::default());
    let first = long_reading(&readings, &runs, &release, "a", false);
    assert!(soon(|| runs.load(Ordering::SeqCst) == 1));
    let second = long_reading(&readings, &runs, &release, "a", false);
    let ahead = {
        let readings = Arc::clone(&readings);
        thread::spawn(move || {
            readings.ahead(&Queue::new(3), "x", || "a".to_owned(), || panic!("asked ahead a moment later, it joins"))
        })
    };
    thread::sleep(Duration::from_millis(50));
    release.store(true, Ordering::SeqCst);
    for one in [first, second, ahead] {
        assert_eq!(one.join().unwrap().unwrap(), serde_json::json!(1));
    }
    assert_eq!(runs.load(Ordering::SeqCst), 1);
    assert!(readings.asked().is_empty());
}

#[test]
fn a_reading_asked_after_a_change_never_joins_one_begun_before_it() {
    let (readings, runs, release) = (Arc::default(), Arc::default(), Arc::default());
    let before = long_reading(&readings, &runs, &release, "a", false);
    assert!(soon(|| runs.load(Ordering::SeqCst) == 1));
    let after = long_reading(&readings, &runs, &release, "b", false);
    assert!(soon(|| runs.load(Ordering::SeqCst) == 2), "it reads for itself");
    release.store(true, Ordering::SeqCst);
    assert_eq!(before.join().unwrap().unwrap(), serde_json::json!(1));
    assert_eq!(after.join().unwrap().unwrap(), serde_json::json!(2));
    assert!(readings.asked().is_empty());
}

#[test]
fn one_the_person_pressed_for_joins_none_begun_before_and_is_joined_by_the_next() {
    let (readings, runs, release) = (Arc::default(), Arc::default(), Arc::default());
    let before = long_reading(&readings, &runs, &release, "a", false);
    assert!(soon(|| runs.load(Ordering::SeqCst) == 1));
    let pressed = long_reading(&readings, &runs, &release, "a", true);
    assert!(soon(|| runs.load(Ordering::SeqCst) == 2), "nothing changed that shows, and it still reads for itself");
    let same_press = long_reading(&readings, &runs, &release, "a", true);
    let later = long_reading(&readings, &runs, &release, "a", false);
    thread::sleep(Duration::from_millis(50));
    release.store(true, Ordering::SeqCst);
    assert_eq!(before.join().unwrap().unwrap(), serde_json::json!(1));
    for one in [pressed, same_press, later] {
        assert_eq!(one.join().unwrap().unwrap(), serde_json::json!(2));
    }
    assert!(readings.asked().is_empty());
}

#[test]
fn one_that_breaks_off_never_leaves_its_joiners_waiting() {
    let readings: Arc<Readings> = Arc::default();
    let (started, release) = (Arc::new(AtomicBool::new(false)), Arc::new(AtomicBool::new(false)));
    let broken = {
        let (readings, started, release) = (Arc::clone(&readings), Arc::clone(&started), Arc::clone(&release));
        thread::spawn(move || {
            readings.page(Lane::Read, "x", false, same, || {
                started.store(true, Ordering::SeqCst);
                while !release.load(Ordering::SeqCst) {
                    thread::sleep(Duration::from_millis(5));
                }
                panic!("broke off, as this test means it to")
            })
        })
    };
    assert!(soon(|| started.load(Ordering::SeqCst)));
    let joined = {
        let readings = Arc::clone(&readings);
        thread::spawn(move || readings.page(Lane::Read, "x", false, same, || panic!("it joins")))
    };
    thread::sleep(Duration::from_millis(50));
    release.store(true, Ordering::SeqCst);
    assert!(broken.join().is_err());
    assert!(joined.join().unwrap().is_err());
    assert!(readings.asked().is_empty());
}

#[test]
fn while_a_game_runs_readings_ahead_go_one_at_a_time_with_a_rest_between() {
    let mut queue = Queue::new(3);
    queue.rest = Duration::from_millis(400);
    queue.set_ahead(3);
    queue.set_quiet(true);
    assert_eq!(queue.ahead(), 1);
    let queue = Arc::new(queue);
    let first = queue.take(Lane::Background, || {});
    let other = Arc::clone(&queue);
    let second = thread::spawn(move || {
        let _turn = other.take(Lane::Background, || {});
        Instant::now()
    });
    assert!(soon(|| queue.counts().next_ticket == 2));
    // What the person opens goes at once, beside it and while it rests.
    drop(queue.take(Lane::Read, || panic!("a page waited")));
    let ended = Instant::now();
    drop(first);
    drop(queue.take(Lane::Read, || panic!("a page waited")));
    drop(queue.take(Lane::Panel, || panic!("the panel beside the page rested")));
    assert!(second.join().unwrap().duration_since(ended) >= Duration::from_millis(400));
}

#[test]
fn a_game_that_ends_lets_them_go_as_chosen_at_once() {
    let mut queue = Queue::new(3);
    queue.rest = Duration::from_secs(60);
    queue.set_ahead(2);
    queue.set_quiet(true);
    let queue = Arc::new(queue);
    drop(queue.take(Lane::Background, || {}));
    let other = Arc::clone(&queue);
    let resting = thread::spawn(move || drop(other.take(Lane::Background, || {})));
    assert!(soon(|| queue.counts().next_ticket == 2));
    assert!(!resting.is_finished());
    queue.set_quiet(false);
    assert!(soon(|| resting.is_finished()), "it waited out its rest");
    resting.join().unwrap();
    assert_eq!(queue.ahead(), 2);
}
