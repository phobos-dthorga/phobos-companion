use super::*;
use crate::plugin_file::tests::{manifest, packed};
use crate::plugin_requests::tests::{Pretend, got, of};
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
                     'picks': said.get('picks', []), 'requests': said.get('requests', [])}}
    data = said.get('answer', data)
else:
    said = job['plan']['own']
    Progress()('Writing', 1, 2)
    time.sleep(said.get('seconds', 0))
    if said.get('fails') or ('until' in said and Path(said['until']).exists()):
        raise SystemExit('the paint ran out')
    for path in [file['path'] for file in job['plan']['files']] + ['stray.txt']:
        if path != said.get('forgets'):
            place = Path(job['out'], 'mods', path)
            place.parent.mkdir(parents=True, exist_ok=True)
            place.write_text('made', encoding='utf-8')
    if told['folder']:
        Path(told['folder'], 'try.png').write_bytes(b'a try')
    data = {'picks': said.get('made', []), 'spent': '0.80', 'said': ['All written.', 'two\\nlines']}
    if job['answers']:
        data['said'] = [f'{one[\"id\"]} {one[\"try\"]} {one.get(\"text\") or one.get(\"problem\") or Path(one[\"path\"]).name}'
                        for one in job['answers']]
print(envelope_text('sizes', Report('Written'), data=data))
";

struct Ready {
    desk: Desk,
    id: String,
    mods: PathBuf,
    data: PathBuf,
    services: Arc<Pretend>,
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
        list["asks"]["ai"] = json!("It asks for names.");
        list["commands"][0]["jobs"] = json!([{"name": "write", "title": "Write it down"}]);
        change(&mut list);
        let store = store(&data);
        install(&store, &packed(&list, files));
        store.allow(&id, "1.0.0", false).unwrap();
        let mods = data.join("repository");
        fs::create_dir_all(&mods).unwrap();
        fs::write(mods.join("old.txt"), "before").unwrap();
        let services = Arc::new(Pretend::new());
        let desk = Desk {
            store,
            online: true,
            repositories: vec![("mods".into(), mods.clone())],
            offer: offered,
            services: services.clone(),
        };
        Self { desk, id, mods, data, services, _turn: turn }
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
        "picks": [planned("kettle", "The kettle"), planned("cup", "The cup"), planned("pan", "refuse me"), planned("pot", "The pot"), planned("lid", "The lid")],
        "made": [
            made("kettle", json!([{"id": "1", "path": "art/new.txt"}, {"id": "2", "own": "try.png", "note": "warmer",
                                    "also": [{"label": "From the side", "own": "try.png"}]}])),
            made("cup", json!([{"id": "1", "path": "C:/Users/secret.png"}])),
            made("pan", json!([{"id": "1", "path": "art/new.txt"}])),
            made("plate", json!([{"id": "1", "path": "art/new.txt"}])),
            made("lid", json!([{"id": "1", "path": "art/new.txt", "also": [{"label": "x", "path": "C:/Users/secret.png"}]}])),
        ],
    }));
    assert_eq!(job.picks.iter().map(|pick| pick.title.as_str()).collect::<Vec<_>>(), ["The kettle"]);
    let not = |title: &str| job.unoffered.iter().find(|one| one.title == title).unwrap();
    assert_eq!(job.unoffered.len(), 5, "what stands beside a try is held to the same places: {:?}", job.unoffered);
    assert!(
        not("refuse me").why.contains("already waiting as a sound") && not("The pot").why.contains("made no tries")
    );
    assert!(not("plate").why.contains("did not name it"), "what nobody said yes to is said, not lost");
    let shown = |title: &str| not(title).tries.iter().map(|one| one.path.is_file()).collect::<Vec<_>>();
    assert_eq!((shown("refuse me"), shown("plate"), shown("The lid")), (vec![true], vec![true], vec![true]));
    assert!(shown("The cup").is_empty() && shown("The pot").is_empty(), "a file elsewhere is never shown");
    assert!(job.tell);
    let offered = fs::read_to_string(ready.data.join("offered.json")).unwrap();
    let offered: Value = serde_json::from_str(&offered).unwrap();
    assert_eq!((&offered["title"], &offered["from"]), (&json!("The kettle"), &json!("Sizes 1.0.0")));
    let own = PathBuf::from(offered["tries"][1]["path"].as_str().unwrap());
    assert!(own.is_absolute() && own.is_file());
    assert_eq!(offered["tries"][0]["path"], "art/new.txt");
    assert_eq!(offered["tries"][1]["also"], json!([{"label": "From the side", "path": offered["tries"][1]["path"]}]));
}

/// A job that offers one pick of one try, with more said of it.
fn one_pick(more: &Value) -> Value {
    let mut made = json!({"repository": "mods", "id": "hull", "kind": "picture", "tries": [{"id": "1", "label": "Red", "own": "try.png"}]});
    made.as_object_mut().unwrap().extend(more.as_object().unwrap().clone());
    json!({"files": [], "picks": [{"repository": "mods", "id": "hull", "title": "The hull"}], "made": [made]})
}

#[test]
fn a_folder_where_a_file_belongs_leaves_a_finished_picture_told_of_with_the_picture_itself() {
    let ready = Ready::new(|_| {});
    fs::create_dir_all(ready.mods.join("Textures/Hulls")).unwrap();
    for (key, words) in
        [("slot", "the place it would go, Textures/Hulls: "), ("inUse", "the one in use now, Textures/Hulls: ")]
    {
        let job = ready.done(one_pick(&json!({key: "Textures/Hulls"})));
        assert_eq!((job.how, job.picks.len(), job.unoffered.len(), job.tell), (How::Done, 0, 1, true));
        let one = &job.unoffered[0];
        assert_eq!((one.title.as_str(), one.id.as_str(), one.repository.as_str()), ("The hull", "hull", "mods"));
        assert!(one.why.contains(words) && one.why.contains("is a folder, not a plain file"), "{}", one.why);
        assert_eq!(one.tries.iter().map(|one| one.label.as_str()).collect::<Vec<_>>(), ["Red"]);
        assert_eq!(fs::read(an_unoffered(&ready.desk, &job.id, 0, 0).unwrap()).unwrap(), b"a try");
        assert!(an_unoffered(&ready.desk, &job.id, 0, 1).is_err() && an_unoffered(&ready.desk, "", 0, 0).is_err());
    }
}

#[test]
fn what_was_not_offered_is_told_until_the_person_has_seen_it_or_a_later_job_offers_it() {
    let ready = Ready::new(|_| {});
    let failed = ready.done(one_pick(&json!({"kind": "refuse me"})));
    assert!(failed.tell);
    let seen_before = ready.done(one_pick(&json!({"kind": "refuse me"})));
    seen(&ready.desk, &seen_before.id).unwrap();
    let jobs = all(&ready.desk).unwrap();
    assert_eq!(jobs.iter().map(|job| job.tell).collect::<Vec<_>>(), [false, true]);
    assert_eq!(jobs[0].unoffered.len(), 1, "it stays on the record");
    assert!(seen(&ready.desk, "nothing of the kind").is_err());

    let good = ready.done(one_pick(&json!({})));
    assert_eq!((good.picks.len(), good.picks[0].id.as_str(), good.tell), (1, "hull", false));
    let jobs = all(&ready.desk).unwrap();
    assert!(jobs.iter().all(|job| !job.tell) && jobs[2].unoffered[0].since, "it was offered after all");
    // A file gone since is not shown, and what became of it is still said.
    fs::remove_file(ready.desk.store.own_folder(&ready.id).join("try.png")).unwrap();
    assert!(all(&ready.desk).unwrap()[2].unoffered[0].tries.is_empty());
}

#[test]
fn what_an_earlier_version_kept_of_picks_not_offered_is_told_too() {
    let ready = Ready::new(|_| {});
    let job = ready.done(one_pick(&json!({})));
    let path = ready.desk.store.jobs_folder().join(STATE);
    let mut kept = prefs::read_json(&path).unwrap().unwrap();
    assert!(kept["jobs"][0].get("unpicked").is_none(), "new jobs no longer write it");
    let old = |id: char, unpicked: &str| {
        let mut old = kept["jobs"][0].clone();
        old["id"] = json!(id.to_string().repeat(32));
        old["picks"] = json!([]);
        old["unpicked"] = json!([unpicked]);
        old.as_object_mut().unwrap().remove("unoffered");
        old
    };
    let (gone, since) = (old('a', "The deck: not a plain file"), old('b', "The hull: the job made no tries for it"));
    kept["jobs"][0]["picks"][0].as_object_mut().unwrap().remove("id");
    kept["jobs"].as_array_mut().unwrap().extend([gone, since]);
    prefs::write_json(&path, &kept).unwrap();
    let jobs = all(&ready.desk).unwrap();
    assert_eq!(jobs.iter().map(|job| job.tell).collect::<Vec<_>>(), [false, true, false]);
    assert_eq!(
        (jobs[0].id.as_str(), jobs[1].unoffered[0].why.as_str()),
        (job.id.as_str(), "The deck: not a plain file")
    );
}

#[test]
fn pictures_that_came_for_a_job_that_then_failed_are_told_of_however_old_it_grows() {
    let ready = Ready::new(|_| {});
    let picks = json!({"picks": [{"repository": "mods", "id": "hull", "title": "The hull"}]});
    let (said, _) = broken(&ready, picks);
    let job = ready.done(said);
    assert!(job.how == How::Failed && job.tell && job.unoffered[0].why.contains("the paint ran out"));
    let names = |job: &Record| job.unoffered[0].tries.iter().map(|one| one.label.clone()).collect::<Vec<_>>();
    assert_eq!(names(&job), ["kettle-1.png", "kettle-2.png"], "the words that came are no picture");
    let newer = |start: usize| {
        keep(&ready.desk, |records| {
            for number in start..start + REMEMBERED {
                let id = format!("{number:032x}");
                records.insert(0, Record { id, how: How::Stopped, unoffered: Vec::new(), ..job.clone() });
            }
        })
        .unwrap();
        all(&ready.desk).unwrap()
    };
    let jobs = newer(0);
    assert_eq!((jobs.len(), jobs[REMEMBERED].tell, names(&jobs[REMEMBERED]).len()), (REMEMBERED + 1, true, 2));
    seen(&ready.desk, &job.id).unwrap();
    assert!(newer(REMEMBERED).iter().all(|one| one.id != job.id) && !ready.desk.folder(&job.id).exists());

    // Its pick offered by a later job, there is nothing left to tell.
    let (said, _) = broken(&ready, json!({"picks": [{"repository": "mods", "id": "hull", "title": "The hull"}]}));
    let job = ready.done(said);
    ready.done(one_pick(&json!({})));
    assert!(all(&ready.desk).unwrap().iter().find(|one| one.id == job.id).is_some_and(|one| !one.tell));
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

// ---------------------------------------------------------------- asking AI services

const PNG: &[u8] = b"\x89PNG\r\n\x1a\nthe pot";

fn asking_for(more: Value) -> Value {
    let mut said = json!({"files": [], "requests": [
        {"id": "name", "makes": "words", "prompt": "Name a kettle.", "most_tokens": 100},
        {"id": "kettle", "makes": "picture", "with": "fal/nano-banana-2", "prompt": "A kettle.", "width": 1024, "height": 1024,
         "go_by": [{"repository": "mods", "path": "pot.png"}], "tries": 2}]});
    said.as_object_mut().unwrap().extend(more.as_object().unwrap().clone());
    said
}

#[test]
fn a_plan_that_asks_ai_services_is_shown_whole_with_the_companions_own_price_and_asks_only_after_the_yes() {
    let ready = Ready::new(|_| {});
    fs::write(ready.mods.join("pot.png"), PNG).unwrap();
    let shown = ready.plan(asking_for(json!({}))).unwrap();
    let asking = shown.asking.clone().unwrap();
    assert_eq!((asking.most, asking.month, shown.cost.is_none()), (160_000, 0, true));
    let window = json!(shown);
    assert_eq!(window["requests"][0]["price"], json!({"kind": "free"}));
    assert_eq!(window["requests"][1]["price"], json!({"kind": "most", "each": 80_000, "measured": false}));
    for (field, value) in
        [("makes", json!("picture")), ("prompt", json!("A kettle.")), ("model", json!("Nano Banana 2 (Google)"))]
    {
        assert_eq!(window["requests"][1][field], value);
    }
    assert_eq!(picture(&ready.desk, &shown.token, 1, 0).unwrap(), PNG);
    assert!(picture(&ready.desk, &shown.token, 1, 1).is_err() && picture(&ready.desk, "", 1, 0).is_err());
    assert!(of(&ready.services.asked).is_empty(), "showing a plan asks nobody");

    approve(&ready.desk, &shown.token).unwrap().work(&ready.desk);
    let job = ready.newest();
    assert_eq!((job.how, job.why.as_deref()), (How::Done, None));
    assert_eq!(job.said, ["name 1 Whistler", "kettle 1 kettle-1.png", "kettle 2 kettle-2.png"]);
    assert_eq!(job.asked.iter().map(|one| (one.got, one.spent)).collect::<Vec<_>>(), [(1, 0), (2, 160_000)]);
    assert!(job.answers == Some(Kept::Answers) && an_answer(&ready.desk, &job.id).unwrap().ends_with("kettle-1.png"));
    assert!(picture(&ready.desk, &shown.token, 1, 0).is_err(), "its plan waits no longer");
}

#[test]
fn paid_answers_stay_when_the_job_fails_after_them_and_it_never_starts_without_any() {
    let ready = Ready::new(|_| {});
    fs::write(ready.mods.join("pot.png"), PNG).unwrap();
    let job = ready.done(asking_for(json!({"fails": true})));
    assert!(job.how == How::Failed && job.why.unwrap().contains("the paint ran out"));
    assert!(job.answers.is_some() && !ready.desk.folder(&job.id).join("made").exists());
    assert_eq!(job.asked.iter().map(|one| (one.got, one.spent)).collect::<Vec<_>>(), [(1, 0), (2, 160_000)]);

    let no = || Err(crate::ai_make::Trouble::new("not today"));
    of(&ready.services.answers).extend([no(), no(), no()]);
    let job = ready.done(asking_for(json!({})));
    assert!(job.how == How::Failed && job.why.unwrap().contains("the job itself was not started: not today"));
    assert!(job.answers.is_none() && !ready.desk.folder(&job.id).exists(), "nothing is left of what came to nothing");

    of(&ready.services.answers).extend([no(), Ok(got(PNG, "png", Some(70_000))), no()]);
    let job = ready.done(asking_for(json!({})));
    assert_eq!(
        (job.how, job.said.as_slice()),
        (How::Done, &["name 1 not today", "kettle 1 kettle-1.png", "kettle 2 not today"].map(str::to_owned)[..])
    );
    assert_eq!((job.asked[1].spent, job.answers), (70_000, Some(Kept::Pictures)));
}

#[test]
fn one_stopped_after_paying_keeps_what_came_and_says_what_it_cost() {
    let ready = Ready::new(|_| {});
    fs::write(ready.mods.join("pot.png"), PNG).unwrap();
    let token = ready.plan(asking_for(json!({"seconds": 60}))).unwrap().token;
    let approved = approve(&ready.desk, &token).unwrap();
    thread::scope(|scope| {
        let began = Instant::now();
        let work = scope.spawn(|| approved.work(&ready.desk));
        let writing = || ready.newest().progress.is_some_and(|now| now.label.as_deref() == Some("Writing"));
        while !writing() && began.elapsed() < Duration::from_secs(30) {
            thread::sleep(Duration::from_millis(20));
        }
        stop(&ready.desk, &token).unwrap();
        work.join().unwrap();
    });
    let job = ready.newest();
    assert_eq!((job.how, job.asked[1].got, job.asked[1].spent), (How::Stopped, 2, 160_000));
    assert!(job.answers.is_some() && an_answer(&ready.desk, &token).is_ok());
}

/// A job that fails for as long as a file is there, as one does until its fault is mended.
fn broken(ready: &Ready, more: Value) -> (Value, PathBuf) {
    let until = ready.data.join("broken");
    fs::write(&until, "").unwrap();
    fs::write(ready.mods.join("pot.png"), PNG).unwrap();
    let mut said = asking_for(json!({"until": until, "files": ["old.txt"]}));
    said.as_object_mut().unwrap().extend(more.as_object().unwrap().clone());
    (said, until)
}

#[test]
fn one_that_failed_after_paying_is_finished_on_what_came_after_its_own_yes_and_nothing_is_asked_again() {
    let ready = Ready::new(|_| {});
    let (said, until) = broken(&ready, json!({}));
    of(&ready.services.answers).extend([
        Ok(got(b"Whistler", "txt", None)),
        Err(crate::ai_make::Trouble::new("not today")),
        Ok(got(PNG, "png", Some(70_000))),
    ]);
    let failed = ready.done(said);
    assert_eq!((failed.how, failed.finish), (How::Failed, true));
    let asked = of(&ready.services.asked).len();

    // It fails again while the fault is there, and can be finished still.
    let shown = plan_to_finish(&ready.desk, &failed.id).unwrap();
    assert!(shown.finishes && shown.requests.is_empty() && shown.asking.is_none());
    assert!(shown.files[0].replaces && ready.holds("old.txt").as_deref() == Some("before"), "showing it does nothing");
    approve(&ready.desk, &shown.token).unwrap().work(&ready.desk);
    assert_eq!((ready.newest().how, ready.newest().finish), (How::Failed, true));

    fs::remove_file(&until).unwrap();
    let shown = plan_to_finish(&ready.desk, &failed.id).unwrap();
    refuse(&shown.token);
    assert!(approve(&ready.desk, &shown.token).is_err(), "a no is a no");
    let shown = plan_to_finish(&ready.desk, &failed.id).unwrap();
    fs::write(ready.mods.join("old.txt"), "mine").unwrap();
    assert!(approve(&ready.desk, &shown.token).err().unwrap().detail.contains("changed since"));
    let shown = plan_to_finish(&ready.desk, &failed.id).unwrap();
    approve(&ready.desk, &shown.token).unwrap().work(&ready.desk);

    let jobs = all(&ready.desk).unwrap();
    assert_eq!((jobs.len(), jobs[0].how, jobs[0].finish, jobs[0].why.as_deref()), (1, How::Done, false, None));
    assert_eq!(jobs[0].said, ["name 1 Whistler", "kettle 1 not today", "kettle 2 kettle-2.png"]);
    assert_eq!((jobs[0].asked[1].got, jobs[0].asked[1].spent), (1, 70_000), "what it cost is still said");
    assert_eq!(ready.holds("old.txt").as_deref(), Some("made"));
    assert_eq!(of(&ready.services.asked).len(), asked, "nothing was asked again");
    assert!(plan_to_finish(&ready.desk, &failed.id).is_err(), "what is done is done");
    put_back(&ready.desk, &failed.id).unwrap();
    assert_eq!(ready.holds("old.txt").as_deref(), Some("mine"));
}

#[test]
fn only_a_job_with_answers_kept_and_no_files_put_can_be_finished() {
    let ready = Ready::new(|_| {});
    assert!(!ready.done(json!({"fails": true})).finish, "nothing was asked for it");
    let (said, _) = broken(&ready, json!({}));
    let job = ready.done(said);
    let folder = ready.desk.folder(&job.id);
    fs::create_dir(folder.join("before")).unwrap();
    assert!(!ready.newest().finish, "it had begun to put files in place");
    fs::remove_dir(folder.join("before")).unwrap();
    // One file gone since: the program is told so. All of them gone: there is nothing to finish it with.
    fs::remove_file(ready.desk.answers(&job.id).join("kettle-1.png")).unwrap();
    let kept = prefs::read_json(&folder.join(PAID)).unwrap().unwrap();
    let mut paid: Paid = serde_json::from_value(kept).unwrap();
    paid.answers.pop();
    let told = paid.told();
    assert_eq!(told[0]["text"].is_string(), told[0]["problem"].is_null());
    assert!(told[1]["problem"].as_str().unwrap().contains("gone since"));
    assert!(told[2]["problem"].as_str().unwrap().contains("not asked"));
    fs::remove_dir_all(ready.desk.answers(&job.id)).unwrap();
    assert!(!ready.newest().finish && plan_to_finish(&ready.desk, &job.id).is_err());
}

#[test]
fn kept_answers_are_called_what_they_are() {
    let data = scratch();
    let folder = data.join("answers");
    assert_eq!(Kept::of(&folder), None);
    fs::create_dir_all(&folder).unwrap();
    assert_eq!(Kept::of(&folder), None, "an empty folder keeps nothing");
    for (add, kind) in [("a-1.png", Kept::Pictures), ("a-2.webp", Kept::Pictures), ("b-1.mp3", Kept::Answers)] {
        fs::write(folder.join(add), "it").unwrap();
        assert_eq!(Kept::of(&folder), Some(kind), "{add}");
    }
    for (only, kind) in [("a-1.txt", Kept::Answers), ("a-1.wav", Kept::Sounds)] {
        fs::remove_dir_all(&folder).unwrap();
        fs::create_dir_all(&folder).unwrap();
        fs::write(folder.join(only), "it").unwrap();
        assert_eq!(Kept::of(&folder), Some(kind), "{only}");
    }
    let _ = fs::remove_dir_all(&data);
}

#[test]
fn a_yes_is_refused_when_what_would_be_asked_is_no_longer_what_was_shown() {
    let ready = Ready::new(|_| {});
    let changed = |change: &dyn Fn()| {
        fs::write(ready.mods.join("pot.png"), PNG).unwrap();
        *of(&ready.services.chosen) = ("ollama", "llama3.2");
        let token = ready.plan(asking_for(json!({}))).unwrap().token;
        change();
        approve(&ready.desk, &token).map(|_| ()).expect_err("it was taken").detail
    };
    assert!(
        changed(&|| fs::write(ready.mods.join("pot.png"), [PNG, b"!"].concat()).unwrap())
            .contains("no longer what was shown")
    );
    assert!(
        changed(&|| *of(&ready.services.chosen) = ("anthropic", "claude-opus-5-5"))
            .contains("no longer what was shown")
    );
    assert!(
        changed(&|| *of(&ready.services.off) = Some("AI services is switched off".into())).contains("switched off")
    );
    assert!(ready.refused(asking_for(json!({}))).contains("switched off"), "nor is it planned");
    assert!(of(&ready.services.asked).is_empty() && all(&ready.desk).unwrap().is_empty());
}

/// The example plugin whose jobs ask AI services, packed and tried by the tool kit as any author does theirs. Nobody is asked anything.
#[test]
fn the_example_that_asks_ai_services_packs_installs_and_makes_both() {
    let mut ready = Ready::new(|_| {});
    ready.desk.store = Store::new(&ready.data, Vec::new(), "0.142.0");
    let root = crate::repository_root();
    let example = root.join("examples").join("plugin-asks-ai");
    let kit = |does: &str, more: &[&std::ffi::OsStr]| {
        let ran = std::process::Command::new(crate::kit::runtime().python)
            .current_dir(root.join("external").join("phobos-modkit").join("python"))
            .args(["-m", "phobos_modkit", "plugins", does])
            .arg(&example)
            .args(more)
            .output()
            .unwrap();
        let said = String::from_utf8_lossy(&ran.stdout).into_owned();
        assert!(ran.status.success(), "{said}");
        said
    };
    kit("pack", &["--out".as_ref(), ready.data.as_os_str()]);
    let (desk, id) = (&ready.desk, "org.phobosdthorga.asks-ai");
    install(&desk.store, &fs::read(ready.data.join(format!("{id}-1.0.0.dthorgaplugin"))).unwrap());
    desk.store.allow(id, "1.0.0", true).unwrap();
    let asked = |job: &str| Asked { command: "make".into(), job: job.into(), input: Value::Null };

    let shown = plan(desk, id, &asked("names"), None).unwrap();
    assert!(shown.asking.is_none() && shown.requests.len() == 1, "a model on this computer costs nothing");
    let words = "1. Ridge Post\n\n- Night Ear";
    of(&ready.services.answers).push_back(Ok(got(words.as_bytes(), "txt", None)));
    approve(desk, &shown.token).unwrap().work(desk);
    assert_eq!(all(desk).unwrap().remove(0).said, ["Ridge Post", "Night Ear"]);

    // The pictures are for a repository on the person's own list, which a test has none of: the tool kit stands in for it.
    let refused = plan(desk, id, &asked("pictures"), None).unwrap_err();
    assert!(refused.detail.contains("say which repository"), "{refused:?}");
    let (own, made) = (ready.data.join("kept"), ready.data.join("made"));
    fs::create_dir_all(&own).unwrap();
    let mods = format!("mods={}", ready.mods.display());
    let said = kit(
        "try",
        &[
            "make".as_ref(),
            "pictures".as_ref(),
            "--repository".as_ref(),
            mods.as_ref(),
            "--setting".as_ref(),
            "repository=mods".as_ref(),
            "--keep-in".as_ref(),
            own.as_os_str(),
            "--do".as_ref(),
            "--into".as_ref(),
            made.as_os_str(),
        ],
    );
    assert!(said.contains("3 of 3 pictures came") && own.join("asks-ai-picture/3.png").is_file(), "{said}");
}
