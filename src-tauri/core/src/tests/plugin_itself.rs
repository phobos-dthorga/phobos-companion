use super::*;
use crate::plugin_file::tests::{manifest, packed};
use crate::plugin_store::Installed;
use crate::plugin_store::tests::{install, scratch, store};
use serde_json::{Value, json};
use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};

const HOUR: u64 = 60 * 60;
const NOW: u64 = 1_800_000_000;

/// Counts each time it runs in its own folder, and puts a note on Home that says how often, and what it was told.
const COUNTS: &str = "\
import json, pathlib, sys
from phobos_modkit.report import Report, envelope_text
told = json.load(sys.stdin)
count = pathlib.Path(told['folder'], 'count')
times = int(count.read_text()) + 1 if count.exists() else 1
count.write_text(str(times))
if times == 3:
    raise SystemExit('the third time')
print(envelope_text('sizes', Report('Sizes'), data={'home': [{'title': f'Run {times}', 'text': str(told['by_itself'])}]}))
";

/// Tests that run plugins by themselves take turns: one at a time is the rule they are about.
static TURN: Mutex<()> = Mutex::new(());

fn turn() -> std::sync::MutexGuard<'static, ()> {
    TURN.lock().unwrap_or_else(std::sync::PoisonError::into_inner)
}

/// A plugin whose one report is for Home and may run by itself, on and allowed.
fn ready(data: &Path, change: impl FnOnce(&mut Value)) -> (Store, String) {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let id = format!("org.example.alone-{}", NEXT.fetch_add(1, Ordering::SeqCst));
    let files: &[(&str, &[u8])] = &[("tools/sizes.py", COUNTS.as_bytes())];
    let mut list = manifest("1.0.0", files);
    list["id"] = json!(id);
    list["commands"][0]["reports"][0]["surface"] = json!("home");
    list["commands"][0]["reports"][0]["itself"] = json!(true);
    change(&mut list);
    let store = store(data);
    install(&store, &packed(&list, files));
    store.allow(&id, "1.0.0", false).unwrap();
    (store, id)
}

fn standing(store: &Store, id: &str) -> Installed {
    store.status().plugins.into_iter().find(|plugin| plugin.id == id).unwrap()
}

fn shown_of(store: &Store, id: &str) -> Shown {
    standing(store, id).itself.unwrap()
}

#[test]
fn a_plugin_works_by_itself_only_once_it_was_let_and_only_when_its_time_has_come() {
    let _turn = turn();
    let data = scratch();
    let (store, id) = ready(&data, |_| {});
    assert_eq!(shown_of(&store, &id).every, None);
    assert!(!work(&store, false, || NOW), "nobody let it");
    assert!(choose(&store, &id, "1.0.0", Some(2)).unwrap_err().detail.contains("each hour"));
    assert!(choose(&store, &id, "0.9.0", Some(1)).is_err(), "another version than the one shown");
    choose(&store, &id, "1.0.0", Some(6)).unwrap();
    assert!(work(&store, false, || NOW), "its first time comes at once");
    let home = standing(&store, &id).home;
    assert_eq!((home.len(), home[0].note.title.as_str(), home[0].note.text.as_deref()), (1, "Run 1", Some("True")));
    assert!(!work(&store, false, || NOW + 6 * HOUR - 1));
    assert!(work(&store, false, || NOW + 6 * HOUR));
    assert_eq!(standing(&store, &id).home[0].note.title, "Run 2");
    // The third run fails: that is said, what it last put on Home stands, and it has its turn again at the next time.
    assert!(work(&store, false, || NOW + 12 * HOUR));
    let failed = shown_of(&store, &id);
    assert!(failed.failed.unwrap().contains("the third time"));
    assert_eq!((failed.last, standing(&store, &id).home.len()), (Some(NOW + 12 * HOUR), 1));
    assert!(!work(&store, false, || NOW + 12 * HOUR + 1));
    assert!(work(&store, false, || NOW + 18 * HOUR));
    assert_eq!(shown_of(&store, &id).failed, None);
    choose(&store, &id, "1.0.0", None).unwrap();
    assert!(!work(&store, false, || NOW + 100 * HOUR));
    let said: Vec<_> = store.diary().into_iter().map(|entry| (entry.what, entry.times)).collect();
    use What::{Allowed, ByItself, Failed, Installed, NotByItself, Worked};
    assert_eq!(
        said,
        [(NotByItself, 1), (Worked, 1), (Failed, 1), (Worked, 2), (ByItself, 1), (Allowed, 1), (Installed, 1)]
    );
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn one_switched_off_or_with_more_to_run_than_was_let_stands_still() {
    let _turn = turn();
    let data = scratch();
    let (store, id) = ready(&data, |_| {});
    choose(&store, &id, "1.0.0", Some(1)).unwrap();
    store.switch(&id, false).unwrap();
    assert!(!work(&store, false, || NOW));
    store.switch(&id, true).unwrap();
    // A newer version asks for nothing more, and has one more report it would run by itself.
    let files: &[(&str, &[u8])] = &[("tools/sizes.py", COUNTS.as_bytes())];
    let mut list = manifest("1.1.0", files);
    list["id"] = json!(id);
    list["commands"][0]["reports"] = json!([
        {"effect": "reads", "scope": "machine", "itself": true}, {"name": "more", "effect": "reads", "scope": "machine", "itself": true}]);
    install(&store, &packed(&list, files));
    let now = shown_of(&store, &id);
    assert_eq!((now.every, now.changed, now.reads.len()), (None, true, 2));
    assert!(standing(&store, &id).on, "it goes on as it was otherwise");
    assert!(!work(&store, false, || NOW));
    choose(&store, &id, "1.1.0", Some(1)).unwrap();
    assert!(!shown_of(&store, &id).changed);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn one_that_goes_online_waits_for_that_switch_and_says_nothing_of_it() {
    let _turn = turn();
    let data = scratch();
    let (store, id) = ready(&data, |list| {
        list["asks"]["online"] = json!([{"name": "api.example.org", "why": "to read the weather"}]);
        list["commands"][0]["reports"][0]["effect"] = json!("reads-online");
    });
    choose(&store, &id, "1.0.0", Some(1)).unwrap();
    assert!(shown_of(&store, &id).reads[0].online);
    work(&store, false, || NOW);
    assert!(standing(&store, &id).home.is_empty() && shown_of(&store, &id).failed.is_none());
    work(&store, true, || NOW + HOUR);
    assert_eq!(standing(&store, &id).home.len(), 1);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_press_runs_it_now_whether_or_not_it_was_let() {
    let _turn = turn();
    let data = scratch();
    let (store, id) = ready(&data, |_| {});
    work_now(&store, &id, false, NOW).unwrap();
    assert_eq!(standing(&store, &id).home[0].note.title, "Run 1");
    choose(&store, &id, "1.0.0", Some(24)).unwrap();
    work_now(&store, &id, false, NOW).unwrap();
    assert!(!work(&store, false, || NOW + HOUR), "a press counts as its turn");
    assert!(work_now(&store, &id, false, NOW).unwrap_err().detail.contains("the third time"));
    store.switch(&id, false).unwrap();
    assert!(work_now(&store, &id, false, NOW).unwrap_err().detail.contains("not on"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_plugin_with_nothing_to_do_by_itself_has_no_such_choice() {
    let _turn = turn();
    let data = scratch();
    let (store, id) = ready(&data, |list| list["commands"][0]["reports"][0]["itself"] = json!(false));
    assert!(standing(&store, &id).itself.is_none());
    assert!(choose(&store, &id, "1.0.0", Some(1)).unwrap_err().detail.contains("nothing to do"));
    assert!(work_now(&store, &id, false, NOW).is_err());
    fs::remove_dir_all(&data).unwrap();
}
