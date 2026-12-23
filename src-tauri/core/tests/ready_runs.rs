//! Runs of the tool kit begun beforehand (0.215.0), with real processes: the pinned kit, in a copy these tests may change. A test program
//! of its own, since which kit is used is set for the whole program.

use companion_core::kit;
use companion_core::ready::{AT_ONCE, HERE};
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{LazyLock, Mutex, MutexGuard, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

const HOUR: Duration = Duration::from_secs(3_600);
static ONE_AT_A_TIME: Mutex<()> = Mutex::new(());

fn copy(from: &Path, to: &Path) {
    fs::create_dir_all(to).unwrap();
    for entry in fs::read_dir(from).unwrap().map(Result::unwrap) {
        let (path, into) = (entry.path(), to.join(entry.file_name()));
        if path.is_file() {
            fs::copy(&path, &into).unwrap();
        } else if entry.file_name() != "__pycache__" {
            copy(&path, &into);
        }
    }
}

/// The kit's copy, with settings, a cache and a data folder of its own, so nothing here reaches the person's.
static KIT: LazyLock<PathBuf> = LazyLock::new(|| {
    let made = Path::new(env!("CARGO_TARGET_TMPDIR"));
    // A copy is some megabytes, so those of earlier runs go; one of the last hour may be another checkout's, at work now.
    for old in fs::read_dir(made).into_iter().flatten().flatten() {
        let age = old.metadata().and_then(|found| found.modified()).ok().and_then(|at| at.elapsed().ok());
        if old.file_name().to_string_lossy().starts_with("ready-") && age.is_some_and(|age| age > HOUR) {
            let _ = fs::remove_dir_all(old.path());
        }
    }
    let root = made.join(format!("ready-{}", std::process::id()));
    let package = root.join("kit").join("phobos_modkit");
    copy(&companion_core::repository_root().join("external/phobos-modkit/python/phobos_modkit"), &package);
    // SAFETY: set once, with every other test held back, before anything of this program reads the environment.
    unsafe {
        std::env::set_var("PHOBOS_COMPANION_KIT", root.join("kit"));
        std::env::set_var("PHOBOS_SETTINGS", root.join("settings.json"));
        std::env::set_var("PHOBOS_MODKIT_CACHE", root.join("cache"));
        std::env::set_var("PHOBOS_HISTORY", root.join("history"));
        std::env::set_var("LOCALAPPDATA", root.join("data"));
        std::env::set_var("XDG_DATA_HOME", root.join("data"));
    }
    companion_core::set_installed(root.join("runtime"), root.join("data").join("companion"), "9.9.9");
    package
});

/// Each test has the program's own runs to itself, and leaves none.
struct Alone(#[expect(dead_code, reason = "held until the test ends")] MutexGuard<'static, ()>);

impl Drop for Alone {
    fn drop(&mut self) {
        HERE.end();
    }
}

fn alone() -> Alone {
    let held = ONE_AT_A_TIME.lock().unwrap_or_else(PoisonError::into_inner);
    LazyLock::force(&KIT);
    Alone(held)
}

fn full() -> Vec<u32> {
    HERE.stay();
    let until = Instant::now() + Duration::from_secs(30);
    while HERE.waiting().len() < AT_ONCE {
        assert!(Instant::now() < until, "only {:?} wait", HERE.waiting());
        thread::sleep(Duration::from_millis(20));
    }
    HERE.waiting()
}

fn ask(words: &[&str]) -> Value {
    let words: Vec<String> = words.iter().map(|&word| word.to_owned()).collect();
    kit::run(&words[0], &words).unwrap_or_else(|failure| panic!("{words:?}: {failure:?}"))
}

fn runs(pid: u32) -> bool {
    let mut look = if cfg!(windows) { Command::new("tasklist") } else { Command::new("ps") };
    if cfg!(windows) {
        look.args(["/NH", "/FO", "CSV", "/FI", &format!("PID eq {pid}")]);
    } else {
        look.args(["-o", "pid=", "-p", &pid.to_string()]);
    }
    String::from_utf8_lossy(&look.stdin(Stdio::null()).output().unwrap().stdout).contains(&pid.to_string())
}

#[test]
fn a_reading_answers_the_same_both_ways_and_nothing_else_is_given_one() {
    let _alone = alone();
    let reports: [&[&str]; 4] = [
        &["claims", "list", "--json"],
        &["rules", "list", "--json"],
        &["settings", "list", "--json"],
        &["products", "list", "--root", "no such folder", "--json"],
    ];
    let before = HERE.used();
    let plain: Vec<Value> = reports.iter().map(|words| ask(words)).collect();
    assert_eq!(HERE.used(), before, "none waits before the first page is ready");
    full();
    for (words, plain) in reports.iter().zip(&plain) {
        let before = HERE.used();
        assert_eq!(&ask(words), plain, "{words:?}");
        assert_eq!(HERE.used(), before + 1, "{words:?} was given one");
        full();
    }
    let before = HERE.used();
    ask(&["claims", "take", "a thing", "--by", "a test", "--json"]);
    ask(&["manifest", "--json"]);
    assert_eq!(HERE.used(), before, "what writes, and the manifest, start afresh");
}

fn compiled(folder: &Path) -> usize {
    let entries = fs::read_dir(folder).into_iter().flatten().flatten().map(|entry| entry.path());
    entries
        .map(
            |path| {
                if path.is_dir() { compiled(&path) } else { usize::from(path.extension().is_some_and(|e| e == "pyc")) }
            },
        )
        .sum()
}

#[test]
fn the_kits_compiled_files_are_kept_in_the_cache_and_never_beside_it() {
    let _alone = alone();
    ask(&["claims", "list", "--json"]);
    let cache = KIT.parent().unwrap().parent().unwrap().join("cache").join("companion-compiled").join("9.9.9");
    assert!(compiled(&cache) > 10, "{}", cache.display());
    assert_eq!(compiled(&KIT), 0);
}

#[test]
fn a_dozen_at_once_are_all_answered() {
    let _alone = alone();
    full();
    let before = HERE.used();
    let asked: Vec<_> = (0..12).map(|_| thread::spawn(|| ask(&["claims", "list", "--json"]))).collect();
    let answers: Vec<Value> = asked.into_iter().map(|one| one.join().unwrap()).collect();
    assert!(answers.iter().all(|answer| answer == &answers[0]));
    assert!(HERE.used() >= before + AT_ONCE as u64);
    assert_eq!(full().len(), AT_ONCE, "never more wait than should");
}

#[test]
fn one_begun_with_another_kit_is_never_asked() {
    let _alone = alone();
    let old = full();
    // The kit is written over, as an update or a session does, and says another version.
    let file = KIT.join("__init__.py");
    let was = fs::read_to_string(&file).unwrap();
    fs::write(&file, format!("{was}\n__version__ = \"999.0.0\"\n")).unwrap();
    let before = HERE.used();
    assert_eq!(ask(&["claims", "list", "--json"])["kit_version"], "999.0.0");
    assert_eq!(HERE.used(), before);
    assert!(!old.iter().any(|pid| runs(*pid)), "those with the old kit were ended");
    let new = full();
    assert!(new.iter().all(|pid| !old.contains(pid)));
    assert_eq!(ask(&["claims", "list", "--json"])["kit_version"], "999.0.0");
    assert_eq!(HERE.used(), before + 1);
    fs::write(&file, was).unwrap();
}

#[test]
fn an_ordinary_run_starts_when_those_that_wait_are_gone() {
    let _alone = alone();
    for pid in full() {
        let mut end = if cfg!(windows) { Command::new("taskkill") } else { Command::new("kill") };
        let pid = pid.to_string();
        let given: &[&str] = if cfg!(windows) { &["/F", "/PID", &pid] } else { &["-9", &pid] };
        assert!(end.args(given).stdout(Stdio::null()).status().unwrap().success());
    }
    let before = HERE.used();
    assert_eq!(ask(&["claims", "list", "--json"])["tool"], "claims");
    assert_eq!(HERE.used(), before);
}

#[test]
fn all_are_ended_before_an_update_and_come_back_if_it_does_not_install() {
    let _alone = alone();
    let waiting = full();
    HERE.end();
    assert!(!waiting.iter().any(|pid| runs(*pid)), "none runs once this returns");
    let before = HERE.used();
    ask(&["claims", "list", "--json"]);
    HERE.look_over(HOUR, false);
    HERE.open();
    thread::sleep(Duration::from_millis(300));
    assert!(HERE.waiting().is_empty(), "and none begins, not even for a page that gets ready meanwhile");
    assert_eq!(HERE.used(), before);
    // Ended while they are still being begun.
    HERE.stay();
    HERE.end();
    assert!(HERE.waiting().is_empty());
    full();
}

#[test]
fn old_ones_are_replaced_and_none_wait_while_memory_is_short() {
    let _alone = alone();
    let first = full();
    HERE.look_over(HOUR, false);
    assert_eq!(HERE.waiting(), first, "young ones stay");
    HERE.look_over(Duration::ZERO, false);
    let second = full();
    assert!(second.iter().all(|pid| !first.contains(pid)));
    HERE.look_over(HOUR, true);
    assert!(HERE.waiting().is_empty());
    assert!(!second.iter().any(|pid| runs(*pid)));
}
