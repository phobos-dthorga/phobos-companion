//! One stuck reading never freezes every page (0.205.0; the owner, 22 Dec 2026), shown with real processes: a made-up tool kit whose
//! readings can be told never to end, run through the program's own queue. A test program of its own, since which kit is used is set
//! for the whole program.

use companion_core::at_work::HERE;
use companion_core::failure::{Failure, FailureCode};
use companion_core::kit::{self, Progress};
use companion_core::lanes::{Lane, QUEUE, within};
use companion_core::page_times;
use companion_core::watched::Limits;
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{LazyLock, Mutex, MutexGuard, PoisonError};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant};

/// Its `endless` reading makes a helper of its own and goes round for far longer than any test here
/// waits (not for ever, so a test that fails leaves nothing behind); `writes` does the same for twelve seconds and then answers;
/// `slow` talks as it works; `waits` says it waits for a process. The first two note their process and the helper's in a file, to
/// look for afterwards.
const KIT: &str = r#"
import json, os, subprocess, sys, time
tool, *words = sys.argv[1:]
report = words[0] if words and not words[0].startswith("-") else None
def answer(data):
    print(json.dumps({"envelope": 1, "tool": tool, "kit_version": "1.0.0", "data": data}))
def say(**line):
    print(json.dumps({"progress": 1, **line}), file=sys.stderr, flush=True)
def note():
    helper = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(120)"],
                              stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    path = os.path.join(os.environ["STUCK_NOTES"], words[1])
    with open(path + ".part", "w") as file:
        file.write(f"{os.getpid()} {helper.pid}")
    os.replace(path + ".part", path)
    return helper
if tool == "manifest":
    time.sleep(0.5)
    effects = {"endless": "reads", "quick": "reads", "slow": "reads", "waits": "reads", "writes": "writes"}
    answer({"commands": [{"name": "boats", "reports": [{"name": n, "effect": e} for n, e in effects.items()]}]})
elif report == "endless":
    say(label="Counting the oars")
    note()
    until = time.monotonic() + 100
    while time.monotonic() < until:
        time.sleep(0.01)
elif report == "writes":
    helper = note()
    time.sleep(12)
    helper.kill()
    answer({"written": True})
elif report == "slow":
    for step in range(120):
        say(label="Rowing", step=step + 1, of=120)
        time.sleep(0.1)
    answer({"slow": True})
elif report == "waits":
    for _ in range(int(words[2]) * 2):
        say(holder=int(words[1]))
        time.sleep(0.5)
    say(holder=None)
    answer({"waited": True})
else:
    answer({"quick": True})
"#;

const SHORT: Limits =
    Limits { aside: Duration::from_millis(1500), quiet: Duration::from_secs(600), whole: Duration::from_secs(600) };
/// Silence that ends a reading here. Python's own start is silent too, and took over 2 seconds on a busy machine (GitHub, 24 Dec
/// 2026), so this leaves room for it; what must outlast it (`slow`, `waits`, `writes`) goes on for twelve.
const QUIET: Duration = Duration::from_secs(10);
const HOW: &str = "STUCK_HOW";
static ONE_AT_A_TIME: Mutex<()> = Mutex::new(());

/// The made-up kit in use, and the folder its readings note their processes in.
static NOTES: LazyLock<PathBuf> = LazyLock::new(|| {
    let root = Path::new(env!("CARGO_TARGET_TMPDIR")).join(format!("stuck-{}", std::process::id()));
    let package = root.join("kit").join("phobos_modkit");
    std::fs::create_dir_all(&package).unwrap();
    std::fs::write(package.join("__init__.py"), "").unwrap();
    std::fs::write(package.join("__main__.py"), KIT).unwrap();
    let notes = root.join("notes");
    std::fs::create_dir_all(&notes).unwrap();
    // SAFETY: set once, with every other test held back, before anything of this program reads the environment.
    unsafe {
        std::env::set_var("PHOBOS_COMPANION_KIT", root.join("kit"));
        std::env::set_var("STUCK_NOTES", &notes);
    }
    notes
});

/// Each test has the program's one queue and its limits to itself.
fn alone(limits: Limits) -> MutexGuard<'static, ()> {
    let held = ONE_AT_A_TIME.lock().unwrap_or_else(PoisonError::into_inner);
    LazyLock::force(&NOTES);
    kit::limit_readings(limits);
    held
}

fn words(all: &[&str]) -> Vec<String> {
    all.iter().map(|word| (*word).to_owned()).collect()
}

/// A page's slow reading, on a thread of its own as every request has.
fn ask(report: &'static str, note: String) -> JoinHandle<Result<Value, Failure>> {
    thread::spawn(move || within(Lane::Read, || kit::run("boats", &words(&["boats", report, &note, "12"]))))
}

fn soon(seconds: u64, check: impl Fn() -> bool) -> bool {
    let until = Instant::now() + Duration::from_secs(seconds);
    while Instant::now() < until {
        if check() {
            return true;
        }
        thread::sleep(Duration::from_millis(50));
    }
    false
}

/// The processes a reading noted, once it has.
fn processes(notes: &Path, note: &str) -> Vec<u32> {
    assert!(soon(20, || notes.join(note).is_file()), "{note} never began");
    std::fs::read_to_string(notes.join(note)).unwrap().split(' ').map(|id| id.parse().unwrap()).collect()
}

fn all_gone(pids: &[u32]) -> bool {
    soon(10, || pids.iter().all(|pid| !runs(*pid)))
}

/// Asks the system, so this needs no library.
fn runs(pid: u32) -> bool {
    let mut look = if cfg!(windows) { Command::new("tasklist") } else { Command::new("ps") };
    if cfg!(windows) {
        look.args(["/NH", "/FO", "CSV", "/FI", &format!("PID eq {pid}")]);
    } else {
        look.args(["-o", "stat=,pid=", "-p", &pid.to_string()]);
    }
    let printed = String::from_utf8_lossy(&look.stdin(Stdio::null()).output().unwrap().stdout).into_owned();
    printed.contains(&pid.to_string()) && !printed.trim_start().starts_with('Z')
}

#[test]
fn endless_readings_leave_the_other_pages_working() {
    let _alone = alone(SHORT);
    let stuck: Vec<_> = (0..3).map(|n| ask("endless", format!("page-{n}"))).collect();
    let pids: Vec<u32> = (0..3).flat_map(|n| processes(&NOTES, &format!("page-{n}"))).collect();

    // Another page's reading, while all three still go round.
    let quick = words(&["boats", "quick"]);
    let answer = within(Lane::Read, || kit::run("boats", &quick)).unwrap();
    assert_eq!(answer["data"]["quick"], true);
    // And more pages after it.
    for _ in 0..3 {
        within(Lane::Read, || kit::run("boats", &quick)).unwrap();
    }
    assert!(pids.iter().all(|pid| runs(*pid)), "they were not ended, only passed");
    HERE.end();
    HERE.stay();
    for page in stuck {
        assert!(page.join().unwrap().is_err());
    }
    assert!(all_gone(&pids), "nothing of theirs is left, their helpers included");
    assert_eq!(QUEUE.running(), (0, 0, 0));
    assert_eq!(
        page_times::usual("boats endless"),
        None,
        "one that was ended never answered, so its time is not its usual one"
    );
    assert!(page_times::usual("boats quick").is_some());
}

#[test]
fn a_waiting_page_names_what_is_in_the_way_and_stops_it() {
    let _alone = alone(Limits { aside: Duration::from_secs(600), ..SHORT });
    let stuck: Vec<_> = (0..3).map(|n| ask("endless", format!("stop-{n}"))).collect();
    let pids: Vec<u32> = (0..3).flat_map(|n| processes(&NOTES, &format!("stop-{n}"))).collect();
    let heard = Mutex::new(Vec::new());
    let listener = |progress: Progress| {
        // As the person does: every reading it is told of is stopped.
        for one in progress.waiting.iter().flatten() {
            HERE.stop(one.id.unwrap());
        }
        heard.lock().unwrap().push(progress);
    };
    within(Lane::Read, || kit::run_hearing("boats", &words(&["boats", "quick"]), Some(&listener))).unwrap();
    let heard = heard.into_inner().unwrap();
    let in_the_way = heard[0].waiting.as_ref().expect("it was told that it waits");
    assert_eq!(in_the_way.len(), 3);
    assert_eq!((in_the_way[0].what.as_str(), in_the_way[0].doing.as_str()), ("boats endless", "Counting the oars"));
    assert!(heard.last().unwrap().waiting.is_none(), "and that the wait is over");
    for page in stuck {
        assert_eq!(page.join().unwrap().unwrap_err().code, FailureCode::Stopped);
    }
    assert!(all_gone(&pids));
}

#[test]
fn a_reading_that_never_answers_is_ended_and_the_page_hears_why() {
    let _alone = alone(Limits { quiet: QUIET, ..SHORT });
    let page = ask("endless", "ended".to_owned());
    let pids = processes(&NOTES, "ended");
    let failure = page.join().unwrap().unwrap_err();
    assert_eq!(failure.code, FailureCode::TookTooLong);
    assert!(failure.detail.starts_with("boats endless said nothing for 10 s"), "{}", failure.detail);
    assert!(all_gone(&pids));
}

#[test]
fn one_that_talks_one_that_waits_and_one_that_writes_are_never_ended_for_silence() {
    let _alone = alone(Limits { quiet: QUIET, ..SHORT });
    let talks = ask("slow", String::new());
    let waits = ask("waits", "1".to_owned());
    let writes = ask("writes", "wrote".to_owned());
    assert_eq!(talks.join().unwrap().unwrap()["data"]["slow"], true);
    assert_eq!(waits.join().unwrap().unwrap()["data"]["waited"], true);
    assert_eq!(writes.join().unwrap().unwrap()["data"]["written"], true);
}

#[test]
fn a_page_that_waits_for_a_lock_names_the_reading_that_holds_it() {
    let _alone = alone(SHORT);
    let page = ask("endless", "holder".to_owned());
    let pid = processes(&NOTES, "holder")[0].to_string();
    let heard = Mutex::new(Vec::new());
    let listener = |progress: Progress| heard.lock().unwrap().push(progress);
    within(Lane::Read, || kit::run_hearing("boats", &words(&["boats", "waits", &pid, "3"]), Some(&listener))).unwrap();
    let heard = heard.into_inner().unwrap();
    let holder = heard[0].waiting.as_ref().unwrap()[0].clone();
    assert_eq!((holder.what.as_str(), holder.doing.as_str()), ("boats endless", "Counting the oars"));
    assert!(heard.last().unwrap().waiting.is_none());
    HERE.stop(holder.id.unwrap());
    assert_eq!(page.join().unwrap().unwrap_err().code, FailureCode::Stopped);
}

#[test]
fn pages_that_wait_for_a_stuck_readings_lock_hold_up_no_other() {
    let _alone = alone(SHORT);
    let stuck = ask("endless", "locked".to_owned());
    let pid = processes(&NOTES, "locked")[0].to_string();
    let wait = |pid: String| {
        thread::spawn(move || within(Lane::Read, || kit::run("boats", &words(&["boats", "waits", &pid, "15"]))))
    };
    let waiting: Vec<_> = (0..4).map(|_| wait(pid.clone())).collect();
    within(Lane::Read, || kit::run("boats", &words(&["boats", "quick"]))).unwrap();
    assert!(waiting.iter().all(|page| !page.is_finished()), "the quick one answered while they still waited");
    HERE.end();
    HERE.stay();
    assert!(stuck.join().unwrap().is_err());
    for page in waiting {
        let _ = page.join().unwrap();
    }
    assert!(soon(20, || QUEUE.running() == (0, 0, 0)));
}

/// What the tests below start: this test program again, for this part alone. It asks an endless reading at once, before the kit's
/// manifest was ever read, as a page does in the program's first seconds; then it closes, or crashes.
#[test]
#[ignore = "a part of the tests below, which start it"]
fn the_program_with_a_reading() {
    let Ok(how) = std::env::var(HOW) else { return };
    let notes = PathBuf::from(std::env::var_os("STUCK_NOTES").unwrap());
    let _page = ask("endless", how.clone());
    let _change = ask("writes", format!("{how}-writes"));
    processes(&notes, &how);
    processes(&notes, &format!("{how}-writes"));
    if how == "crashed" {
        std::process::abort();
    }
    HERE.end();
    std::process::exit(0);
}

fn after_the_program(how: &str) {
    let _alone = alone(SHORT);
    let mut program = Command::new(std::env::current_exe().unwrap())
        .args(["--exact", "the_program_with_a_reading", "--ignored"])
        .env(HOW, how)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .unwrap();
    let pids = processes(&NOTES, how);
    let writes = processes(&NOTES, &format!("{how}-writes"));
    program.wait().unwrap();
    assert!(runs(writes[0]), "what writes goes on until it is done");
    assert!(all_gone(&pids), "a reading outlived the program: {how}");
}

#[test]
fn a_reading_begun_before_the_manifest_was_read_ends_as_the_program_closes() {
    after_the_program("closed");
}

#[test]
#[cfg(windows)]
fn readings_end_with_the_program_even_when_it_crashes() {
    after_the_program("crashed");
}
