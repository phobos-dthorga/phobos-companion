use super::*;
use crate::plugin_file::tests::{manifest, packed};
use crate::plugin_store::tests::{install, scratch, store};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Instant;

/// One plan waits at a time for the whole program, so the tests that plan one take turns.
static TURN: Mutex<()> = Mutex::new(());

/// A job that writes what its page said into each file it planned, and one nobody planned. `AS TOLD` is put in by each test.
const PROGRAM: &str = "\
import json, sys, time
from pathlib import Path
from phobos_modkit.progress import Progress
from phobos_modkit.report import Report, envelope_text
told = json.load(sys.stdin)
job = told['job']
said = told['input'] or {}
if job['step'] == 'plan':
    data = {'plan': {'does': ['Writes it down.'], 'minutes': said.get('minutes', 1), 'own': said, 'cost': said.get('cost'),
                     'files': [{'repository': 'mods', 'path': path} for path in said.get('files', ['old.txt', 'art/new.txt'])],
                     'picks': said.get('picks', [])}}
    data = said.get('answer', data)
else:
    said = job['plan']['own']
    Progress()('Writing', 1, 2)
    time.sleep(said.get('seconds', 0))
    if said.get('fails'):
        raise SystemExit('the paint ran out')
    for path in [file['path'] for file in job['plan']['files']] + ['stray.txt']:
        if path != said.get('forgets'):
            place = Path(job['out'], 'mods', path)
            place.parent.mkdir(parents=True, exist_ok=True)
            place.write_text('made', encoding='utf-8')
    if told['folder']:
        Path(told['folder'], 'try.png').write_bytes(b'a try')
    data = {'picks': said.get('made', []), 'spent': '0.80', 'said': ['All written.', 'two\\nlines']}
print(envelope_text('sizes', Report('Written'), data=data))
";

struct Ready {
    desk: Desk,
    id: String,
    mods: PathBuf,
    data: PathBuf,
    _turn: MutexGuard<'static, ()>,
}

impl Ready {
    fn new(change: impl FnOnce(&mut Value)) -> Self {
        static NEXT: AtomicUsize = AtomicUsize::new(0);
        let turn = lock(&TURN);
        let data = scratch();
        let id = format!("org.example.writer-{}", NEXT.fetch_add(1, Ordering::SeqCst));
        let files: &[(&str, &[u8])] = &[("tools/sizes.py", PROGRAM.as_bytes())];
        let mut list = manifest("1.0.0", files);
        list["id"] = json!(id);
        list["asks"]["changes"] = json!("It writes things down.");
        list["asks"]["money"] = json!("Ink is dear.");
        list["commands"][0]["jobs"] = json!([{"name": "write", "title": "Write it down"}]);
        change(&mut list);
        let store = store(&data);
        install(&store, &packed(&list, files));
        store.allow(&id, "1.0.0", false).unwrap();
        let mods = data.join("repository");
        fs::create_dir_all(&mods).unwrap();
        fs::write(mods.join("old.txt"), "before").unwrap();
        let desk = Desk { store, online: true, repositories: vec![("mods".into(), mods.clone())], offer: offered };
        Self { desk, id, mods, data, _turn: turn }
    }

    fn plan(&self, input: Value) -> Result<Shown, Failure> {
        plan(&self.desk, &self.id, &Asked { command: "sizes".into(), job: "write".into(), input }, None)
    }

    fn refused(&self, input: Value) -> String {
        self.plan(input).expect_err("it was planned").detail
    }

    /// Plans one, says yes and waits for it.
    fn done(&self, input: Value) -> Record {
        let token = self.plan(input).unwrap().token;
        approve(&self.desk, &token).unwrap().work(&self.desk);
        self.newest()
    }

    fn newest(&self) -> Record {
        all(&self.desk).unwrap().remove(0)
    }

    fn holds(&self, path: &str) -> Option<String> {
        fs::read_to_string(self.mods.join(path)).ok()
    }
}

impl Drop for Ready {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.data);
    }
}

/// Stands in for the tool kit's `picks offer`: what would be offered is left beside the repository.
fn offered(root: &Path, file: &Path) -> Result<(), String> {
    let pick = fs::read_to_string(file).map_err(|problem| problem.to_string())?;
    if pick.contains("refuse me") {
        return Err("it is already waiting as a sound".into());
    }
    fs::write(root.with_file_name("offered.json"), pick).map_err(|problem| problem.to_string())
}

#[test]
fn a_plan_changes_nothing_and_the_yes_does_exactly_that_once() {
    let ready = Ready::new(|_| {});
    let shown = ready.plan(json!({"cost": {"most": "1.50", "currency": "USD"}})).unwrap();
    assert_eq!((shown.title.as_str(), shown.does.as_slice()), ("Write it down", &["Writes it down.".to_owned()][..]));
    assert_eq!(shown.files.iter().map(|file| file.replaces).collect::<Vec<_>>(), [true, false]);
    assert_eq!(shown.cost.as_ref().map(|cost| cost.most.as_str()), Some("1.50"));
    assert_eq!((ready.holds("old.txt").as_deref(), ready.holds("art/new.txt")), (Some("before"), None));
    assert!(all(&ready.desk).unwrap().is_empty(), "a plan alone is no job");

    approve(&ready.desk, &shown.token).unwrap().work(&ready.desk);
    let job = ready.newest();
    assert_eq!((job.how, job.why.as_deref(), job.extra), (How::Done, None, 1));
    assert_eq!(job.files.iter().map(|file| file.replaced).collect::<Vec<_>>(), [true, false]);
    assert_eq!((job.spent.as_deref(), job.said.as_slice()), (Some("0.80"), &["All written.".to_owned()][..]));
    assert_eq!(
        (ready.holds("old.txt").as_deref(), ready.holds("art/new.txt").as_deref()),
        (Some("made"), Some("made"))
    );
    assert_eq!(ready.holds("stray.txt"), None, "what nobody planned stays out");
    assert!(approve(&ready.desk, &shown.token).is_err(), "one yes is for one time");
}

#[test]
fn what_it_changed_can_be_put_back_but_never_over_what_changed_since() {
    let ready = Ready::new(|_| {});
    let job = ready.done(Value::Null);
    assert!(job.undo);
    fs::write(ready.mods.join("art/new.txt"), "mine now").unwrap();
    put_back(&ready.desk, &job.id).unwrap();
    assert_eq!(
        (ready.holds("old.txt").as_deref(), ready.holds("art/new.txt").as_deref()),
        (Some("before"), Some("mine now"))
    );
    let job = ready.newest();
    assert_eq!((job.how, job.undo), (How::PutBack, true), "what was left may be tried again");
    assert_eq!(job.files[0].left, None);
    assert!(job.files[1].left.as_ref().unwrap().contains("changed since"));
    fs::write(ready.mods.join("art/new.txt"), "made").unwrap();
    put_back(&ready.desk, &job.id).unwrap();
    assert_eq!((ready.holds("old.txt").as_deref(), ready.holds("art/new.txt")), (Some("before"), None));
    assert!(put_back(&ready.desk, &job.id).is_err(), "nothing is left to put back");

    let job = ready.done(json!({"files": ["added.txt"]}));
    put_back(&ready.desk, &job.id).unwrap();
    assert_eq!(ready.holds("added.txt"), None);
}

#[test]
fn a_yes_is_only_for_the_plan_shown_by_the_very_file_that_made_it() {
    let ready = Ready::new(|_| {});
    let yes = |token: &str| approve(&ready.desk, token).map(|_| ()).expect_err("it was taken").detail;
    assert!(yes("").contains("no longer waits"));
    let first = ready.plan(Value::Null).unwrap();
    let second = ready.plan(Value::Null).unwrap();
    assert_ne!(first.token, second.token);
    assert!(yes(&first.token).contains("no longer waits"), "a newer plan takes its place");

    let late = approve_at(&ready.desk, &second.token, second.until).map(|_| ()).unwrap_err();
    assert!(late.detail.contains("ran out"));
    refuse(&ready.plan(Value::Null).unwrap().token);
    assert!(lock(&WAITING).is_none());

    let token = ready.plan(Value::Null).unwrap().token;
    fs::write(ready.mods.join("old.txt"), "changed").unwrap();
    assert!(yes(&token).contains("old.txt changed since the plan was made"));

    let token = ready.plan(Value::Null).unwrap().token;
    let files: &[(&str, &[u8])] = &[("tools/sizes.py", b"pass\n")];
    let mut list = manifest("1.0.1", files);
    list["id"] = json!(ready.id);
    list["asks"]["changes"] = json!("It writes things down.");
    list["asks"]["money"] = json!("Ink is dear.");
    list["commands"][0]["jobs"] = json!([{"name": "write", "title": "Write it down"}]);
    install(&ready.desk.store, &packed(&list, files));
    assert!(yes(&token).contains("another version"));
    ready.desk.store.switch(&ready.id, false).unwrap();
    assert!(ready.refused(Value::Null).contains("not on"));
    assert!(all(&ready.desk).unwrap().is_empty());
}

#[test]
fn one_that_fails_or_is_stopped_puts_nothing_anywhere() {
    let ready = Ready::new(|_| {});
    let job = ready.done(json!({"fails": true}));
    assert_eq!((job.how, job.undo), (How::Failed, false));
    assert!(job.why.unwrap().contains("the paint ran out"));

    let token = ready.plan(json!({"seconds": 60})).unwrap().token;
    let approved = approve(&ready.desk, &token).unwrap();
    thread::scope(|scope| {
        let began = Instant::now();
        let work = scope.spawn(|| approved.work(&ready.desk));
        while ready.newest().progress.is_none() && began.elapsed() < Duration::from_secs(30) {
            thread::sleep(Duration::from_millis(20));
        }
        let at_work = ready.newest();
        assert_eq!(at_work.how, How::Running);
        assert_eq!(at_work.progress.unwrap().label.as_deref(), Some("Writing"));
        assert!(ready.refused(Value::Null).contains("a job at work already"));
        // Closing the page that asked for it ends its reports, and never the job.
        plugin_tools::stop_reports(&ready.id);
        let followed = scope.spawn(|| {
            let heard = Mutex::new(Vec::new());
            let jobs = follow(&ready.desk, &token, &|progress| lock(&heard).push(progress.label)).unwrap();
            (heard.into_inner().unwrap(), jobs)
        });
        thread::sleep(LOOK_EVERY);
        assert!(!work.is_finished() && plugin_tools::busy(&ready.id));
        stop(&ready.desk, &token).unwrap();
        work.join().unwrap();
        let (heard, jobs) = followed.join().unwrap();
        assert_eq!((heard, jobs[0].how), (vec![Some("Writing".to_owned())], How::Stopped));
        assert!(began.elapsed() < Duration::from_secs(50));
    });
    assert_eq!(ready.newest().how, How::Stopped);
    assert!(stop(&ready.desk, &token).is_err() && !plugin_tools::has_job(&ready.id));
    assert_eq!((ready.holds("old.txt").as_deref(), ready.holds("art/new.txt")), (Some("before"), None));
    assert!(!ready.desk.folder(&token).exists());
}

#[test]
fn a_job_the_program_never_saw_the_end_of_is_cut_short() {
    let ready = Ready::new(|_| {});
    let token = ready.plan(Value::Null).unwrap().token;
    let approved = approve(&ready.desk, &token).unwrap();
    lock(&NOW).remove(&token);
    assert_eq!(ready.newest().how, How::CutShort);
    drop(approved);
    assert!(!plugin_tools::has_job(&ready.id));
}

#[test]
fn a_file_not_made_or_changed_meanwhile_is_said_and_the_rest_are_put_in_place() {
    let ready = Ready::new(|_| {});
    let job = ready.done(json!({"forgets": "art/new.txt"}));
    assert_eq!(job.how, How::Done);
    assert!(job.files[0].put.is_some() && job.files[1].left.as_ref().unwrap().contains("did not make it"));

    let token = ready.plan(Value::Null).unwrap().token;
    let approved = approve(&ready.desk, &token).unwrap();
    fs::write(ready.mods.join("old.txt"), "mine").unwrap();
    approved.work(&ready.desk);
    let job = ready.newest();
    assert!(job.files[0].left.as_ref().unwrap().contains("left alone") && !job.files[0].replaced);
    assert_eq!(
        (ready.holds("old.txt").as_deref(), ready.holds("art/new.txt").as_deref()),
        (Some("mine"), Some("made"))
    );
    let made = ready.desk.folder(&token).join("made").join("mods").join("old.txt");
    assert!(made.is_file(), "what was made for it is still there to look at");
}

#[test]
fn it_plans_only_for_the_repositories_listed_and_inside_them() {
    let ready = Ready::new(|_| {});
    let answer = |files: Value| json!({"answer": {"plan": {"does": ["x"], "minutes": 1, "files": files}}});
    let elsewhere = answer(json!([{"repository": "other", "path": "a.txt"}]));
    assert!(ready.refused(elsewhere).contains("no repository called other"));
    assert!(ready.refused(answer(json!([{"repository": "mods", "path": "../a.txt"}]))).contains("may not"));
    fs::create_dir_all(ready.mods.join("folder")).unwrap();
    assert!(ready.refused(json!({"files": ["folder"]})).contains("not a plain file"));
    assert!(ready.refused(json!({"answer": {"ok": false, "refusal": "nothing to do"}})).contains("nothing to do"));
    assert!(ready.refused(json!({"answer": {}})).contains("plan can't be read"));
}

#[cfg(windows)]
#[test]
fn a_link_out_of_the_repository_is_never_followed() {
    let ready = Ready::new(|_| {});
    let outside = ready.data.join("outside");
    fs::create_dir_all(&outside).unwrap();
    let made = std::process::Command::new("cmd")
        .args(["/C", "mklink", "/J"])
        .arg(ready.mods.join("way"))
        .arg(&outside)
        .output()
        .unwrap();
    assert!(made.status.success(), "a junction needs no rights");
    assert!(ready.refused(json!({"files": ["way/a.txt"]})).contains("leads somewhere else"));
    assert!(ready.refused(json!({"files": ["way/deeper/a.txt"]})).contains("leads somewhere else"));
}

#[test]
fn one_that_goes_online_waits_for_its_switch_and_a_page_for_a_press() {
    let mut ready = Ready::new(|list| {
        list["asks"]["online"] = json!([{"name": "api.example.org", "why": "to draw"}]);
        list["commands"][0]["jobs"][0]["online"] = json!(true);
    });
    let asked = Asked { command: "sizes".into(), job: "write".into(), input: Value::Null };
    let for_page = |desk: &Desk, version: &str, pressed: bool| {
        plan_for_page(desk, &ready.id, version, &asked, pressed, None).map_err(|failure| failure.detail)
    };
    assert!(for_page(&ready.desk, "1.0.0", false).unwrap_err().contains("just after a press"));
    assert!(for_page(&ready.desk, "0.9.0", true).unwrap_err().contains("open the page again"));
    let token = for_page(&ready.desk, "1.0.0", true).unwrap().token;
    ready.desk.online = false;
    assert!(approve(&ready.desk, &token).map(|_| ()).unwrap_err().detail.contains("Going online"));
    assert!(ready.refused(Value::Null).contains("Going online"));
    let other = Asked { job: "inside".into(), ..asked };
    assert!(plan(&ready.desk, &ready.id, &other, None).unwrap_err().detail.contains("no such job"));
}

#[test]
fn picks_are_offered_as_they_were_shown_with_tries_of_its_own() {
    let ready = Ready::new(|_| {});
    let planned = |id: &str, title: &str| json!({"repository": "mods", "id": id, "title": title});
    let made = |id: &str, tries: Value| json!({"repository": "mods", "id": id, "title": "Other words", "kind": "picture", "tries": tries});
    let job = ready.done(json!({
        "picks": [planned("kettle", "The kettle"), planned("cup", "The cup"), planned("pan", "refuse me"), planned("pot", "The pot")],
        "made": [
            made("kettle", json!([{"id": "1", "path": "art/new.txt"}, {"id": "2", "own": "try.png", "note": "warmer"}])),
            made("cup", json!([{"id": "1", "path": "C:/Users/secret.png"}])),
            made("pan", json!([{"id": "1", "path": "art/new.txt"}])),
            made("plate", json!([{"id": "1", "path": "art/new.txt"}])),
        ],
    }));
    assert_eq!(job.picks.iter().map(|pick| pick.title.as_str()).collect::<Vec<_>>(), ["The kettle"]);
    assert_eq!(job.unpicked.len(), 3);
    assert!(job.unpicked[1].contains("already waiting as a sound") && job.unpicked[2].contains("made no tries"));
    let offered = fs::read_to_string(ready.data.join("offered.json")).unwrap();
    let offered: Value = serde_json::from_str(&offered).unwrap();
    assert_eq!((&offered["title"], &offered["from"]), (&json!("The kettle"), &json!("Sizes 1.0.0")));
    let own = PathBuf::from(offered["tries"][1]["path"].as_str().unwrap());
    assert!(own.is_absolute() && own.is_file());
    assert_eq!(offered["tries"][0]["path"], "art/new.txt");
}

#[test]
fn only_the_newest_jobs_can_be_put_back_and_the_record_has_an_end() {
    let ready = Ready::new(|_| {});
    let job = ready.done(Value::Null);
    assert!(ready.desk.folder(&job.id).join("before").is_dir());
    keep(&ready.desk, |records| {
        for number in 0..REMEMBERED {
            records.insert(0, Record { id: format!("{number:032x}"), ..job.clone() });
        }
    })
    .unwrap();
    let jobs = all(&ready.desk).unwrap();
    assert_eq!((jobs.len(), jobs.iter().filter(|job| job.undo).count()), (REMEMBERED, PUT_BACK));
    assert!(!ready.desk.folder(&job.id).exists() || jobs.iter().all(|one| one.id != job.id));
}
