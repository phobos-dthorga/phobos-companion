use super::*;
use std::sync::atomic::{AtomicU32, Ordering};

static NEXT: AtomicU32 = AtomicU32::new(0);

/// A folder of the test's own, taken away with it.
struct Folder(PathBuf);

impl Folder {
    fn new() -> Self {
        let number = NEXT.fetch_add(1, Ordering::SeqCst);
        let folder = env::temp_dir().join(format!("companion-page-times-{}-{number}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        Self(folder)
    }

    fn place(&self, version: &str) -> Place {
        Place { captures: self.0.join(FOLDER), trend: self.0.join(TREND_FILE), version: version.to_owned() }
    }

    fn captures(&self, version: &str) -> Vec<PathBuf> {
        let folder = fs::read_dir(self.0.join(FOLDER).join(version));
        folder.into_iter().flatten().map(|entry| entry.unwrap().path()).collect()
    }
}

impl Drop for Folder {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn times(folder: &Folder, version: &str) -> PageTimes {
    let times = PageTimes::new().unwrap();
    times.keep_in(folder.place(version));
    times
}

/// One page opened, with one run of the kit in it.
fn open(times: &PageTimes, id: u64, page: &str, ready: f64) {
    assert!(times.opening(id, page, Came::Page).is_none());
    within(id, || {
        drop(times.wait());
        drop(times.run("tests list"));
        times.begun_ahead();
        times.answered(2_000);
    });
    times.begun_ahead();
    assert!(times.opened(id, ready, 20.0));
    times.settled(id, Some(300_000_000));
}

fn one(page: &str, came: &str, ready: Option<f64>, left: Option<f64>) -> Opening {
    Opening {
        page: page.to_owned(),
        came: came.to_owned(),
        ready_ms: ready,
        left_ms: left,
        readable_ms: None,
        draw_ms: ready.map(|_| 10.0),
        runs: 2,
        begun_ahead: 1.0,
        waited_ms: 5.0,
        kit_ms: 50.0,
        answer_bytes: 1_000.0,
        memory_bytes: None,
        window_ms: None,
        scripts_ms: None,
        recording_ms: 0.01,
    }
}

#[test]
fn a_start_says_how_long_until_there_was_a_window_and_its_first_page() {
    let folder = Folder::new();
    let times = times(&folder, "1.0.0");
    let said = Started { scripts_at: 9_000_800.0, chosen_at: 9_000_950.0 };
    let (window, scripts) = said.since(9_000_000.0).unwrap();
    assert!(times.opening(1, "home", Came::Start).is_none());
    times.started(1, window, scripts);
    assert!(times.opened(1, 900.0, 20.0));
    times.settled(1, None);
    let row = &times.report().versions[0].pages[0];
    assert_eq!((row.page.as_str(), row.window_ms, row.scripts_ms), ("start", Some(800.0), Some(150.0)));
    assert_eq!(said.since(9_001_000.0), None, "a clock set back is no start");
    assert_eq!(said.since(0.0), None, "nor is a window loaded again an hour later");
}

#[test]
fn an_opening_is_one_capture_phobos_scope_reads() {
    let folder = Folder::new();
    let times = times(&folder, "1.0.0");
    open(&times, 1, "tests", 400.0);
    let files = folder.captures("1.0.0");
    assert_eq!(files.len(), 1);
    let capture = read_capture(fs::File::open(&files[0]).unwrap()).unwrap();
    let opening = Opening::of(&capture).unwrap();
    assert_eq!((opening.page.as_str(), opening.came.as_str()), ("tests", "page"));
    assert_eq!((opening.ready_ms, opening.draw_ms, opening.left_ms), (Some(400.0), Some(20.0), None));
    assert_eq!((opening.runs, opening.answer_bytes, opening.memory_bytes), (1, 2_000.0, Some(300_000_000.0)));
    assert_eq!(opening.begun_ahead, 1.0, "one asked by no page is not counted");
    assert!(opening.recording_ms > 0.0, "what measuring cost is Scope's own figure");
    let kept = times.report();
    assert_eq!((kept.versions.len(), kept.versions[0].pages[0].openings, kept.problem), (1, 1, None));
}

#[test]
fn only_what_the_opening_asked_for_is_its_own() {
    let folder = Folder::new();
    let times = times(&folder, "1.0.0");
    assert!(times.run("tests list").is_none(), "no page is opening");
    let _ = times.opening(7, "tests", Came::Page);
    assert!(times.run("tests list").is_none(), "asked by no page");
    assert!(within(6, || times.run("tests list").is_none()), "asked by a page left behind");
    assert!(within(7, || lanes::within(Lane::Background, || times.run("tests list").is_none())), "read ahead");
    assert!(within(7, || times.run("tests list").is_some()));
    assert!(!times.opened(6, 1.0, 1.0), "a page left behind is never ready");
    assert!(times.opened(7, 1.0, 1.0));
    assert!(within(7, || times.run("tests list").is_none()), "the page is ready");
}

#[test]
fn a_page_left_early_is_kept_even_while_a_run_goes_on() {
    let folder = Folder::new();
    let times = times(&folder, "1.0.0");
    let _ = times.opening(1, "mods", Came::Page);
    let running = within(1, || times.run("installs list"));
    let ended = times.opening(2, "home", Came::Page).expect("the first opening ended");
    times.keep(&ended);
    drop(running);
    times.put_aside(2);
    open(&times, 3, "tests", 100.0);
    times.end();
    let report = PageTimes::new().unwrap();
    report.keep_in(folder.place("1.0.0"));
    let pages = &report.report().versions[0].pages;
    let mods = pages.iter().find(|row| row.page == "mods").unwrap();
    assert_eq!((mods.openings, mods.left), (0, 1));
    assert!(mods.in_all_ms > 0.0, "the wait counts, though the page never got ready");
}

#[test]
fn an_opening_put_aside_leaves_nothing() {
    let folder = Folder::new();
    let times = times(&folder, "1.0.0");
    let _ = times.opening(1, "mods", Came::Page);
    times.put_aside(2);
    times.put_aside(1);
    times.end();
    assert!(folder.captures("1.0.0").is_empty());
    assert!(times.opening(3, "home", Came::Page).is_none(), "the program closed");
}

#[test]
fn a_restart_reads_this_versions_openings_again() {
    let folder = Folder::new();
    open(&times(&folder, "1.0.0"), 1, "tests", 100.0);
    open(&times(&folder, "1.0.0"), 1, "tests", 300.0);
    // A file that is no capture is passed over.
    fs::write(folder.0.join(FOLDER).join("1.0.0").join("0-odd.json"), "{}").unwrap();
    let next = times(&folder, "1.0.0");
    open(&next, 1, "tests", 200.0);
    let row = next.report().versions[0].pages[0].clone();
    assert_eq!((row.openings, row.ready_ms, row.slowest_ms, row.in_all_ms), (3, 200.0, 300.0, 600.0));
    open(&times(&folder, "1.1.0"), 1, "tests", 90.0);
    let versions: Vec<String> = next.report().versions.into_iter().map(|one| one.version).collect();
    assert_eq!(versions, ["1.0.0", "1.1.0"]);
}

#[test]
fn a_page_is_its_middle_opening_and_a_start_is_not_the_pages() {
    let all = [
        one("tests", "page", Some(100.0), None),
        one("tests", "page", Some(9_000.0), None),
        one("tests", "page", Some(200.0), None),
        one("tests", "page", None, Some(700.0)),
        one("tests", "game", Some(1.0), None),
        one("home", "start", Some(3_000.0), None),
        one("tests", "again", Some(4_000.0), None),
    ];
    let rows = rows(&all);
    let names: Vec<&str> = rows.iter().map(|row| row.page.as_str()).collect();
    assert_eq!(names, ["again tests", "start", "tests"], "what was read on a press is a row of its own");
    let tests = &rows[2];
    assert_eq!((tests.openings, tests.left), (3, 1));
    assert_eq!((tests.ready_ms, tests.slowest_ms, tests.in_all_ms), (200.0, 9_000.0, 10_000.0));
    assert_eq!((tests.runs, tests.memory_bytes), (2.0, None));
}

#[test]
fn a_start_that_opened_on_another_page_says_nothing_of_how_long_home_takes() {
    let started = |page: &str, ready: f64, window: f64| {
        let mut opening = one(page, "start", Some(ready), None);
        opening.window_ms = Some(window);
        opening
    };
    let all = [started("home", 1_000.0, 700.0), started("atlas", 9_000.0, 900.0), started("home", 1_200.0, 800.0)];
    let row = rows(&all).remove(0);
    assert_eq!((row.openings, row.left, row.ready_ms, row.slowest_ms), (2, 0, 1_100.0, 1_200.0));
    assert_eq!(row.window_ms, Some(800.0), "what came before the page is every start's");
}

#[test]
fn something_to_read_is_told_apart_from_being_ready() {
    let folder = Folder::new();
    let times = times(&folder, "1.0.0");
    // A page that showed its last answer, then the fresh one.
    let _ = times.opening(1, "tests", Came::Page);
    times.readable(Readable { id: 9, ms: 1.0 });
    times.readable(Readable { id: 1, ms: f64::NAN });
    times.readable(Readable { id: 1, ms: 80.0 });
    assert!(times.opened(1, 400.0, 20.0));
    times.settled(1, None);
    // One left early after its last answer was read.
    let _ = times.opening(2, "tests", Came::Page);
    times.readable(Readable { id: 2, ms: 120.0 });
    let left = times.opening(3, "home", Came::Page).expect("the page was left");
    times.keep(&left);
    times.put_aside(3);
    // And one that had none to show.
    open(&times, 4, "tests", 500.0);
    open(&times, 5, "mods", 500.0);
    let pages = times.report().versions[0].pages.clone();
    let tests = pages.iter().find(|row| row.page == "tests").unwrap();
    assert_eq!((tests.openings, tests.left), (2, 1));
    assert_eq!((tests.readable_ms, tests.readable_openings), (Some(100.0), 2));
    let mods = pages.iter().find(|row| row.page == "mods").unwrap();
    assert_eq!((mods.readable_ms, mods.readable_openings), (None, 0));
}

#[test]
fn openings_kept_in_one_moment_are_all_kept() {
    let folder = Folder::new();
    let times = times(&folder, "1.0.0");
    let _ = times.opening(1, "tests", Came::Page);
    let left = times.opening(2, "home", Came::Page).expect("the page was left");
    for _ in 0..20 {
        times.keep(&left);
    }
    assert_eq!(folder.captures("1.0.0").len(), 20);
    let report = times.report();
    assert_eq!((report.versions[0].pages[0].left, report.problem), (20, None));
}

#[test]
fn a_trend_from_before_it_was_measured_still_reads() {
    let folder = Folder::new();
    let before = r#"{"format": 1, "versions": [{"version": "0.9.0", "last": "2026-12-01",
        "pages": [{"page": "tests", "openings": 3, "readyMs": 200.0}]}]}"#;
    fs::write(folder.0.join(TREND_FILE), before).unwrap();
    let times = times(&folder, "1.0.0");
    open(&times, 1, "tests", 100.0);
    let report = times.report();
    assert_eq!((report.versions.len(), report.problem), (2, None));
    let old = &report.versions[0].pages[0];
    assert_eq!((old.openings, old.ready_ms, old.readable_ms, old.readable_openings), (3, 200.0, None, 0));
}

#[test]
fn figures_outlive_the_captures_they_came_from() {
    let mut trend = Trend::default();
    let many = [one("tests", "page", Some(100.0), None), one("tests", "page", Some(100.0), None)];
    trend.put("1.0.0", "2026-12-01", rows(&many));
    trend.put("1.1.0", "2026-12-02", rows(&many));
    trend.put("1.0.0", "2026-12-03", rows(&[one("tests", "page", Some(5.0), None)]));
    let last = trend.versions.last().unwrap();
    assert_eq!((last.version.as_str(), last.last.as_str()), ("1.0.0", "2026-12-03"));
    assert_eq!((last.pages[0].openings, last.pages[0].ready_ms), (2, 100.0));
}

#[test]
fn a_trend_that_cannot_be_read_is_never_written_over() {
    let folder = Folder::new();
    for text in ["{ torn", r#"{"format": 2, "versions": []}"#] {
        fs::write(folder.0.join(TREND_FILE), text).unwrap();
        let times = times(&folder, "1.0.0");
        open(&times, 1, "tests", 100.0);
        assert_eq!(fs::read_to_string(folder.0.join(TREND_FILE)).unwrap(), text);
        assert!(times.report().problem.is_some());
    }
    assert_eq!(folder.captures("1.0.0").len(), 2, "the captures are kept all the same");
}

#[test]
fn a_thread_keeps_its_opening_only_within() {
    assert_eq!(here(), 0);
    assert_eq!(within(4, || (here(), within(5, here), here())), (4, 5, 4));
    assert_eq!(here(), 0);
}

#[test]
fn the_longest_reading_is_the_usual_one() {
    worked("page-times-test", Duration::from_secs(4));
    worked("page-times-test", Duration::from_secs(1));
    assert_eq!(usual("page-times-test"), Some(Duration::from_secs(4)));
    assert_eq!(usual("page-times-other"), None);
}
