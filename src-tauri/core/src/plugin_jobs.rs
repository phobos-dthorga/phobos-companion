//! A plugin's jobs (0.139.0, `docs/plugin-abilities.md`, slice 6; the owner's cards of 4 Dec 2026): what a plugin does that changes
//! something, takes long or costs money. **Each is planned first, shown whole, and done once, on the person's yes to that very plan.**
//!
//! 1. `plan` runs the job's program to plan it: it only reads, and answers with its plan (`plugin_plan`).
//! 2. The person says yes or no, in the Companion's own words and buttons. One plan waits at a time, and runs out after `WAITS`.
//! 3. `approve` takes the yes: the plugin must still be the very file that planned it, and each file it would replace unchanged.
//! 4. `Approved::work` first asks the AI services what the plan said it would, when it did (0.142.0, `plugin_requests`), and keeps each
//!    answer. Then it runs the program again to do it. **It never puts anything in a repository itself**: it leaves what it made in a
//!    folder of its own, and the Companion puts in place the files the plan named, and no other, only once the whole job ended well.
//!
//! What was done is kept in `plugins/jobs/jobs.json`, with a copy of each file that was replaced, so it can be put back. **This is no more
//! a sandbox than any other run of a plugin's** (`plugin_tools`): the plan holds what the Companion does for it, not what a bad program
//! could do by itself.

use crate::args::Args;
use crate::failure::Failure;
use crate::kit::{self, Outcome, Progress};
use crate::plugin_file::{self, MAX_LINE, line, plain_path};
use crate::plugin_plan::{self, Cost, Plan};
use crate::plugin_requests::{self, Came, Places, Prepared, Price, Real, Round, Services};
use crate::plugin_store::{Held, Store};
use crate::plugin_tools::{self, Going, Run, Said};
use crate::time::now_unix;
use crate::{ai_makers, checks, games, online, prefs};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::collections::{BTreeSet, HashMap};
use std::fmt::Write as _;
use std::fs;
use std::io::{ErrorKind, Read};
use std::path::{Path, PathBuf};
use std::sync::{Arc, LazyLock, Mutex, MutexGuard, PoisonError};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const STATE: &str = "jobs.json";
/// In a job's folder: its plan and what AI services answered, so it can be finished without asking them again (0.211.0).
const PAID: &str = "paid.json";
const VERSION: u64 = 1;
/// How long a plan waits for its yes, in seconds.
pub const WAITS: u64 = 30 * 60;
/// How many jobs are remembered, and for how many of the newest the files they replaced are kept.
const REMEMBERED: usize = 200;
const PUT_BACK: usize = 20;
/// The most one file a job makes may hold.
const MAX_MADE: u64 = 256 * 1024 * 1024;
const MAX_SAID: usize = 20;
/// The most pictures and sounds kept with one thing that was not offered: a pick's tries, and what stands beside them.
const MAX_SHOWN: usize = 80;

// ---------------------------------------------------------------- what the window is told

/// A plan waiting for the person's yes: all of it, in the plugin's words where they are its own.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Shown {
    /// What names this very plan when the person answers.
    pub token: String,
    /// The plugin, by its id.
    pub plugin: String,
    pub name: String,
    pub version: String,
    pub title: String,
    pub does: Vec<String>,
    pub minutes: u64,
    pub online: bool,
    pub files: Vec<ShownFile>,
    pub picks: Vec<ShownPick>,
    pub cost: Option<Cost>,
    /// What the Companion would ask AI services for it, whole (0.142.0).
    pub requests: Vec<ShownRequest>,
    /// What that can cost; none when nothing asked has a price.
    pub asking: Option<Asking>,
    /// It finishes a job begun before, on the answers that had come: nothing is asked again (0.211.0).
    pub finishes: bool,
    /// When it runs out, in Unix seconds.
    pub until: u64,
}

/// One request of a plan as the plugin wrote it, with who it goes to and what one answer costs, as the Companion worked it out.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct ShownRequest {
    #[serde(flatten)]
    pub request: plugin_plan::Request,
    /// The service's name.
    pub service: String,
    /// The model or the maker, by its name.
    pub model: String,
    pub price: Price,
}

/// What a plan's requests can cost together, in millionths of a US dollar, beside what this month cost so far.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Asking {
    pub most: u64,
    pub month: u64,
    /// The day the prices were read.
    pub prices_read: String,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct ShownFile {
    pub repository: String,
    pub path: String,
    /// Something is there now, and this would take its place.
    pub replaces: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ShownPick {
    pub repository: String,
    /// Its name on the Picks page; empty in what was kept before 0.233.0.
    #[serde(default)]
    pub id: String,
    pub title: String,
}

impl ShownPick {
    /// Whether this is the pick of that name; one kept before names were is told by its title.
    fn is(&self, repository: &str, id: &str, title: &str) -> bool {
        self.repository == repository && if self.id.is_empty() { self.title == title } else { self.id == id }
    }
}

/// Something a job made for the person to pick from that was never offered to them (0.233.0; the owner's words of 28 Dec 2026: "make it
/// impossible for a finished picture to go unoffered without the owner being told"): why, and what there is of it to look at.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct Unoffered {
    #[serde(default)]
    pub repository: String,
    #[serde(default)]
    pub id: String,
    /// Empty for what was kept before 0.233.0: then `why` begins with it.
    #[serde(default)]
    pub title: String,
    pub why: String,
    /// What it made of it, as far as the files are still there.
    #[serde(default)]
    pub tries: Vec<Try>,
    /// A later job offered it after all.
    #[serde(default, skip_deserializing)]
    pub since: bool,
}

impl Unoffered {
    fn offered_by(&self, later: &ShownPick) -> bool {
        if self.title.is_empty() {
            self.why.starts_with(&format!("{}: ", later.title))
        } else {
            later.is(&self.repository, &self.id, &self.title)
        }
    }
}

/// One picture or sound of what was not offered, wherever it is on this PC.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Try {
    pub label: String,
    pub path: PathBuf,
}

/// How a job stands.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum How {
    Running,
    Done,
    Failed,
    Stopped,
    /// The Companion closed, or the PC went off, while it was at work.
    CutShort,
    PutBack,
}

/// One job the person said yes to, and what became of it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Record {
    pub id: String,
    pub plugin: String,
    pub name: String,
    pub version: String,
    pub title: String,
    pub how: How,
    /// In Unix seconds.
    pub started: u64,
    #[serde(default)]
    pub ended: Option<u64>,
    pub minutes: u64,
    #[serde(default)]
    pub does: Vec<String>,
    /// Why it failed, in words.
    #[serde(default)]
    pub why: Option<String>,
    /// Each file the plan named, once the job ended well.
    #[serde(default)]
    pub files: Vec<Placed>,
    /// How many files it made that the plan did not name; they were left out.
    #[serde(default)]
    pub extra: usize,
    #[serde(default)]
    pub picks: Vec<ShownPick>,
    /// Why each pick the plan named was not offered, as versions before 0.233.0 kept it. `all` hands it on in `unoffered`.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    unpicked: Vec<String>,
    /// Each thing it made to pick from that was not offered.
    #[serde(default)]
    pub unoffered: Vec<Unoffered>,
    /// The person said they had seen what was not offered.
    #[serde(default)]
    pub seen: bool,
    /// Whether the person is still to be told of something in `unoffered`.
    #[serde(default, skip_deserializing)]
    pub tell: bool,
    #[serde(default)]
    pub cost: Option<Cost>,
    /// What it says it did cost.
    #[serde(default)]
    pub spent: Option<String>,
    /// What was asked of AI services for it, and how each came out (0.142.0).
    #[serde(default)]
    pub asked: Vec<Came>,
    /// What their answers still kept here are; none when none are.
    #[serde(default, skip_deserializing)]
    pub answers: Option<Kept>,
    /// Whether it can be finished on those answers, without asking anything again.
    #[serde(default, skip_deserializing)]
    pub finish: bool,
    /// What the plugin said at the end.
    #[serde(default)]
    pub said: Vec<String>,
    /// How far it is, while it is at work.
    #[serde(default, skip_deserializing)]
    pub progress: Option<Progress>,
    /// Whether what it put in repositories can be put back.
    #[serde(default, skip_deserializing)]
    pub undo: bool,
}

/// What the answers kept for a job are, so the window can call them by their name (0.211.0).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Kept {
    Pictures,
    Sounds,
    /// Words, or more than one kind.
    Answers,
}

impl Kept {
    /// Read from the files themselves, so it holds for the jobs of earlier versions too.
    fn of(folder: &Path) -> Option<Self> {
        let kinds: BTreeSet<_> = fs::read_dir(folder).ok()?.flatten().map(|entry| kind_of(&entry.path())).collect();
        match kinds.into_iter().collect::<Vec<_>>()[..] {
            [] => None,
            ["picture"] => Some(Self::Pictures),
            ["sound"] => Some(Self::Sounds),
            _ => Some(Self::Answers),
        }
    }
}

/// What an answer kept for a job is, by its file's ending.
fn kind_of(path: &Path) -> &'static str {
    match path.extension().and_then(|ending| ending.to_str()) {
        Some("png" | "jpg" | "webp") => "picture",
        Some("txt") | None => "words",
        Some(_) => "sound",
    }
}

/// What finishing a job needs, kept while it is at work and after it came to nothing.
#[derive(Debug, Serialize, Deserialize)]
struct Paid {
    command: String,
    job: String,
    plan: Plan,
    /// What the plugin's program is told of each try, as far as they were asked.
    answers: Vec<Value>,
}

impl Paid {
    /// What the program is told when the job is finished: each try of the plan, with why there is none where there is none.
    fn told(&self) -> Vec<Value> {
        let tries = self.plan.requests.iter().flat_map(|one| (1..=one.tries()).map(move |attempt| (one.id(), attempt)));
        tries
            .map(|(id, attempt)| {
                let none = |why: &str| json!({"id": id, "try": attempt, "problem": why});
                match self.answers.iter().find(|one| one["id"] == *id && one["try"] == attempt) {
                    None => none("it was not asked before the job ended"),
                    Some(one) if one["path"].as_str().is_some_and(|path| !Path::new(path).is_file()) => {
                        none("it had come, and its file is gone since")
                    }
                    Some(one) => one.clone(),
                }
            })
            .collect()
    }
}

/// One file of a plan, and whether it was put in place.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Placed {
    pub repository: String,
    pub path: String,
    /// It took the place of another, which is kept.
    #[serde(default)]
    pub replaced: bool,
    /// The hash of what was put there; none when nothing was.
    #[serde(default)]
    pub put: Option<String>,
    /// Why it was not put there, or not put back.
    #[serde(default)]
    pub left: Option<String>,
}

// ---------------------------------------------------------------- where it works

/// What a job needs of the Companion: the store, the repositories on the list, whether plugins may go online, how a pick is offered, and
/// the AI services.
#[derive(Debug, Clone)]
pub struct Desk {
    pub store: Store,
    pub online: bool,
    pub repositories: Vec<(String, PathBuf)>,
    /// Offers the pick in a file on the Picks page of the repository at a folder.
    pub offer: fn(&Path, &Path) -> Result<(), String>,
    pub services: Arc<dyn Services>,
}

impl Desk {
    /// The person's own, with the program's folder.
    pub fn new(store: Store, data: &Path) -> Result<Self, Failure> {
        let repositories = games::every_repository()?.into_iter().map(|one| (one.name, one.path)).collect();
        let services = Arc::new(Real { data: data.to_owned() });
        Ok(Self { store, online: online::is_on(data, plugin_tools::ONLINE), repositories, offer, services })
    }

    fn repository(&self, name: &str) -> Result<&Path, String> {
        self.repositories
            .iter()
            .find(|(known, path)| known == name && path.is_dir())
            .map(|(_, path)| path.as_path())
            .ok_or_else(|| format!("there is no repository called {} on your list", checks::one_line(name)))
    }

    fn folder(&self, id: &str) -> PathBuf {
        self.store.jobs_folder().join(id)
    }

    /// Where the answers of AI services to one job are kept.
    fn answers(&self, id: &str) -> PathBuf {
        self.folder(id).join("answers")
    }

    /// Does something with the places a plugin's pictures may be in.
    fn with_places<T>(&self, plugin: &str, act: impl FnOnce(&Places) -> T) -> T {
        let repository = |name: &str| self.repository(name).map(Path::to_owned);
        act(&Places { repository: &repository, own: self.store.own_folder(plugin) })
    }

    /// Lets go of what a job that came to nothing made, and keeps what AI services answered.
    fn let_go(&self, id: &str) {
        let _ = fs::remove_dir_all(self.folder(id).join("made"));
        if Kept::of(&self.answers(id)).is_none() {
            let _ = fs::remove_file(self.folder(id).join(PAID));
        }
        // Only an empty one goes.
        let _ = fs::remove_dir(self.folder(id));
    }

    fn prepare(&self, plugin: &str, plan: &Plan) -> Result<Vec<Prepared>, Failure> {
        self.with_places(plugin, |places| plugin_requests::prepare(&*self.services, &plan.requests, places))
            .map_err(Failure::refused)
    }
}

/// Offers one pick through the tool kit, as a repository's own art tools do, while the kit says that only writes.
fn offer(root: &Path, file: &Path) -> Result<(), String> {
    let asked = || -> Result<Value, Failure> {
        kit::allowed_by_manifest(&*kit::read_manifest()?, "picks", "offer").map_err(Failure::refused)?;
        kit::run("picks", &Args::new("picks", "offer").root(root).path("--file", file).json())
    };
    let answer = asked().map_err(|failure| failure.detail)?;
    Outcome::required(&answer).map_err(|failure| failure.detail)
}

// ---------------------------------------------------------------- planning one

/// A plan waiting for its yes, with what it was made from.
struct Waiting {
    shown: Shown,
    /// The very file of the plugin that planned it.
    digest: String,
    command: String,
    job: String,
    plan: Plan,
    /// What each file of the plan held when it was made, by its hash; none where nothing was.
    was: Vec<Option<String>>,
    /// Who each of its requests goes to, and what it can cost.
    prepared: Vec<Prepared>,
    /// What had been answered, when it finishes a job begun before: then nothing is asked.
    told: Option<Vec<Value>>,
}

static WAITING: Mutex<Option<Waiting>> = Mutex::new(None);
/// How far each job at work is.
static NOW: LazyLock<Mutex<HashMap<String, Option<Progress>>>> = LazyLock::new(Mutex::default);
/// One change of the record at a time.
static KEEPING: Mutex<()> = Mutex::new(());

fn lock<T>(held: &Mutex<T>) -> MutexGuard<'_, T> {
    held.lock().unwrap_or_else(PoisonError::into_inner)
}

/// What is asked of a job, from the plugin's own page or the Companion's button.
#[derive(Debug, Clone, Deserialize)]
pub struct Asked {
    pub command: String,
    pub job: String,
    #[serde(default)]
    pub input: Value,
}

/// Plans a job for the plugin's own page, of its own plugin only, and only just after a press.
pub fn plan_for_page(
    desk: &Desk,
    id: &str,
    version: &str,
    asked: &Asked,
    pressed: bool,
    listener: Option<kit::Listener>,
) -> Result<Shown, Failure> {
    plugin_tools::held_for_page(&desk.store, id, version, &asked.input)?;
    if !pressed {
        return Err(Failure::refused("a job is planned only just after a press"));
    }
    plan(desk, id, asked, listener)
}

/// Asks a plugin what one of its jobs would do, and keeps the answer until the person says yes or no. Nothing is changed.
pub fn plan(desk: &Desk, id: &str, asked: &Asked, listener: Option<kit::Listener>) -> Result<Shown, Failure> {
    *lock(&WAITING) = None;
    let held = held(desk, id)?;
    let (command, job) = held
        .manifest
        .jobs()
        .find(|(command, job)| command.name == asked.command && job.name == asked.job)
        .ok_or_else(|| Failure::refused("the plugin has no such job"))?;
    may_start(desk, id, job.online)?;
    let step = json!({"name": job.name, "step": "plan"});
    let run = Run::report(id);
    let said = Said { input: Some(&asked.input), by_itself: false };
    let going = Going { said, job: Some(&step), limit: plugin_tools::TIME_LIMIT, run: &run, listener };
    let arguments = [&command.name, &job.name, "plan", "--json"].map(str::to_owned);
    let answer = plugin_tools::run_held(&desk.store, &held, command, &arguments, &going)?;
    Outcome::required(&answer)?;
    let plan = plugin_plan::read(&answer["data"]["plan"], &held.manifest.asks).map_err(Failure::refused)?;
    let prepared = desk.prepare(id, &plan)?;
    let token = token(id, &plan);
    wait_for_yes(desk, &held, (command, job), Planned { token, plan, prepared, told: None })
}

/// Shows again the plan of a job that did not end well after AI services had answered, to be finished on what they answered (0.211.0;
/// the owner's card of 23 Dec 2026, "Yes, showing the plan again first"). No program is run for it, and nothing is asked again. The
/// plugin is taken as it is now, since the fault may have been mended in a newer version.
pub fn plan_to_finish(desk: &Desk, id: &str) -> Result<Shown, Failure> {
    *lock(&WAITING) = None;
    let record = all(desk)?.into_iter().find(|job| job.id == id && job.finish);
    let record = record.ok_or_else(|| Failure::refused("that job can't be finished with what came"))?;
    let unreadable = |why: String| Failure::refused(format!("its plan can't be read any more ({why})"));
    let kept = prefs::read_json(&desk.folder(id).join(PAID))?.unwrap_or_default();
    let paid: Paid = serde_json::from_value(kept).map_err(|why| unreadable(why.to_string()))?;
    let held = held(desk, &record.plugin)?;
    // What the plugin may do now holds, whatever it could when the job was planned.
    plugin_plan::read(&json!(paid.plan), &held.manifest.asks).map_err(unreadable)?;
    let jobs = held.manifest.jobs().find(|(command, job)| command.name == paid.command && job.name == paid.job);
    let (command, job) = jobs.ok_or_else(|| Failure::refused("the plugin has no such job any more"))?;
    may_start(desk, &record.plugin, job.online)?;
    let told = Some(paid.told());
    // It goes on under the job's own name, so what it was and what became of it stay one entry.
    let planned = Planned { token: record.id, plan: paid.plan, prepared: Vec::new(), told };
    wait_for_yes(desk, &held, (command, job), planned)
}

/// A plan on its way to the person.
struct Planned {
    token: String,
    plan: Plan,
    prepared: Vec<Prepared>,
    told: Option<Vec<Value>>,
}

/// Looks at what a plan would replace, and keeps it waiting for the person's yes.
fn wait_for_yes(
    desk: &Desk,
    held: &Held,
    (command, job): (&plugin_file::Command, &plugin_file::Job),
    planned: Planned,
) -> Result<Shown, Failure> {
    let Planned { token, plan, prepared, told } = planned;
    let (mut files, mut was) = (Vec::new(), Vec::new());
    for file in &plan.files {
        let there = desk
            .repository(&file.repository)
            .and_then(|root| place(root, &file.path))
            .and_then(|target| hash_of(&target))
            .map_err(|why| Failure::refused(format!("{}: {why}", file.path)))?;
        files.push(ShownFile {
            repository: file.repository.clone(),
            path: file.path.clone(),
            replaces: there.is_some(),
        });
        was.push(there);
    }
    for pick in &plan.picks {
        desk.repository(&pick.repository).map_err(Failure::refused)?;
    }
    let until = now_unix() + WAITS;
    let shown = Shown {
        token,
        plugin: held.manifest.id.clone(),
        name: held.manifest.name.clone(),
        version: held.manifest.version.clone(),
        title: job.title.clone(),
        does: plan.does.clone(),
        minutes: plan.minutes,
        online: job.online,
        files,
        picks: plan.picks.iter().map(shown_pick).collect(),
        cost: plan.cost.clone(),
        requests: shown_requests(&plan, &prepared),
        asking: asking(desk, &plan, &prepared),
        finishes: told.is_some(),
        until,
    };
    *lock(&WAITING) = Some(Waiting {
        shown: shown.clone(),
        digest: held.digest.clone(),
        command: command.name.clone(),
        job: job.name.clone(),
        plan,
        was,
        prepared,
        told,
    });
    Ok(shown)
}

fn shown_pick(pick: &plugin_plan::Pick) -> ShownPick {
    ShownPick { repository: pick.repository.clone(), id: pick.id.clone(), title: pick.title.clone() }
}

fn shown_requests(plan: &Plan, prepared: &[Prepared]) -> Vec<ShownRequest> {
    let one = |(request, prepared): (&plugin_plan::Request, &Prepared)| ShownRequest {
        request: request.clone(),
        service: prepared.service.name.clone(),
        model: prepared.with().to_owned(),
        price: prepared.price,
    };
    plan.requests.iter().zip(prepared).map(one).collect()
}

fn asking(desk: &Desk, plan: &Plan, prepared: &[Prepared]) -> Option<Asking> {
    let most = plugin_requests::waiting(&plan.requests, prepared).iter().map(|one| one.most).sum();
    (most > 0).then(|| Asking {
        most,
        month: desk.services.month(),
        prices_read: ai_makers::table().prices_read.clone(),
    })
}

/// One picture a request of the waiting plan goes by, as it was when the plan was made, for the window to show it.
pub fn picture(desk: &Desk, token: &str, request: usize, picture: usize) -> Result<Vec<u8>, Failure> {
    let gone = || Failure::refused("that plan no longer waits");
    let (plugin, asked, seen) = {
        let waiting = lock(&WAITING);
        let one = waiting.as_ref().filter(|one| one.shown.token == token).ok_or_else(gone)?;
        let asked = one.plan.requests.get(request).and_then(|request| request.go_by().get(picture)).ok_or_else(gone)?;
        let seen = one.prepared.get(request).and_then(|prepared| prepared.pictures.get(picture)).ok_or_else(gone)?;
        (one.shown.plugin.clone(), asked.clone(), seen.clone())
    };
    let (now, bytes) =
        desk.with_places(&plugin, |places| plugin_requests::look(&asked, places)).map_err(Failure::refused)?;
    if now != seen {
        return Err(Failure::refused("it changed since the plan was made"));
    }
    Ok(bytes)
}

fn held(desk: &Desk, id: &str) -> Result<Held, Failure> {
    let held = desk.store.working_one(id).map_err(Failure::refused)?;
    desk.store.held_whole(id, &held.manifest.version).map_err(Failure::refused)
}

fn may_start(desk: &Desk, id: &str, online: bool) -> Result<(), Failure> {
    if online && !desk.online {
        return Err(Failure::refused("the job goes online, and Plugins is off in Settings, Going online"));
    }
    if plugin_tools::has_job(id) {
        return Err(Failure::refused("the plugin has a job at work already; wait for it, or stop it"));
    }
    Ok(())
}

/// A name for one plan, never the same for two.
fn token(id: &str, plan: &Plan) -> String {
    let when = SystemTime::now().duration_since(UNIX_EPOCH).map(|since| since.as_nanos()).unwrap_or_default();
    let mut named = crate::plugin_file::sha256(format!("{id} {when} {}", json!(plan)).as_bytes());
    named.truncate(32);
    named
}

// ---------------------------------------------------------------- the person's answer

/// The person said no: the plan is forgotten.
pub fn refuse(token: &str) {
    let mut waiting = lock(&WAITING);
    if waiting.as_ref().is_some_and(|one| one.shown.token == token) {
        *waiting = None;
    }
}

/// A job the person said yes to, to be done once: `work` uses it up.
pub struct Approved {
    waiting: Waiting,
    held: Held,
    run: Run,
}

/// Takes the person's yes to the plan of this name. Refused when it ran out, when the plugin is another file by now, or when a file it
/// would replace changed since: then the plan shown is no longer what would happen.
pub fn approve(desk: &Desk, token: &str) -> Result<Approved, Failure> {
    approve_at(desk, token, now_unix())
}

fn approve_at(desk: &Desk, token: &str, now: u64) -> Result<Approved, Failure> {
    let waiting = {
        let mut held = lock(&WAITING);
        if held.as_ref().is_none_or(|one| one.shown.token != token) {
            return Err(Failure::refused("that plan no longer waits; ask for it again"));
        }
        held.take().expect("it was just looked at")
    };
    if now >= waiting.shown.until {
        return Err(Failure::refused(format!("the plan ran out after {} minutes; ask for it again", WAITS / 60)));
    }
    let id = waiting.shown.plugin.clone();
    let held = held(desk, &id)?;
    if held.digest != waiting.digest {
        return Err(Failure::refused("another version of the plugin is in use now; ask for the plan again"));
    }
    may_start(desk, &id, waiting.shown.online)?;
    for (file, was) in waiting.plan.files.iter().zip(&waiting.was) {
        let there = desk
            .repository(&file.repository)
            .and_then(|root| place(root, &file.path))
            .and_then(|target| hash_of(&target))
            .map_err(Failure::refused)?;
        if there != *was {
            return Err(Failure::refused(format!("{} changed since the plan was made; ask for it again", file.path)));
        }
    }
    if waiting.told.is_none() && desk.prepare(&id, &waiting.plan)? != waiting.prepared {
        return Err(Failure::refused(
            "what it would ask an AI service is no longer what was shown: the service, its model, a price or a picture changed. Ask \
             for the plan again",
        ));
    }
    let run = Run::job(&id).ok_or_else(|| Failure::refused("the plugin has a job at work already"))?;
    let shown = &waiting.shown;
    let mut record = Record {
        id: shown.token.clone(),
        plugin: id,
        name: shown.name.clone(),
        version: shown.version.clone(),
        title: shown.title.clone(),
        how: How::Running,
        started: now,
        ended: None,
        minutes: shown.minutes,
        does: shown.does.clone(),
        why: None,
        files: Vec::new(),
        extra: 0,
        picks: Vec::new(),
        unpicked: Vec::new(),
        unoffered: Vec::new(),
        seen: false,
        tell: false,
        cost: shown.cost.clone(),
        spent: None,
        asked: plugin_requests::waiting(&waiting.plan.requests, &waiting.prepared),
        answers: None,
        finish: false,
        said: Vec::new(),
        progress: None,
        undo: false,
    };
    lock(&NOW).insert(shown.token.clone(), None);
    let finishes = waiting.told.is_some();
    let kept = keep(desk, |records| {
        // One that is finished is the newest again, with what was asked and paid for it before.
        if let Some(place) = records.iter().position(|one| finishes && one.id == record.id) {
            record.asked = records.remove(place).asked;
        }
        records.insert(0, record);
    });
    if let Err(failure) = kept {
        // What is done is always on record, so nothing is done when that can't be written.
        lock(&NOW).remove(&waiting.shown.token);
        return Err(failure);
    }
    Ok(Approved { waiting, held, run })
}

// ---------------------------------------------------------------- doing it

impl Approved {
    /// Does the job and says on the record what became of it. It takes as long as the plan said at most, so it runs on a thread of its
    /// own.
    pub fn work(self, desk: &Desk) {
        let id = self.waiting.shown.token.clone();
        let done = self.done(desk);
        let stopped = self.run.ended();
        let ended = now_unix();
        let kept = keep(desk, |records| {
            let Some(record) = records.iter_mut().find(|record| record.id == id) else { return };
            record.ended = Some(ended);
            match done {
                Ok(done) => {
                    record.how = How::Done;
                    record.files = done.files;
                    record.extra = done.extra;
                    record.picks = done.picks;
                    record.unoffered = done.unoffered;
                    record.spent = done.spent;
                    record.said = done.said;
                }
                Err(_) if stopped => record.how = How::Stopped,
                Err(why) => {
                    record.how = How::Failed;
                    record.why = Some(why);
                }
            }
        });
        // One that can't be written stands as cut short, which is the truth of what is known of it.
        drop(kept);
        lock(&NOW).remove(&id);
    }

    fn done(&self, desk: &Desk) -> Result<Done, String> {
        let Waiting { shown, plan, was, command, job, .. } = &self.waiting;
        let folder = desk.folder(&shown.token);
        let made = folder.join("made");
        // One that was cut short may have left some.
        let _ = fs::remove_dir_all(&made);
        fs::create_dir_all(&made).map_err(|problem| format!("{}: {problem}", made.display()))?;
        let hear = |progress: Progress| {
            if let Some(now) = lock(&NOW).get_mut(&shown.token) {
                *now = Some(heard(now.take(), progress));
            }
        };
        let answered = self.waiting.told.clone().map_or_else(|| self.ask(desk, &hear), Ok);
        let answers = match answered {
            Ok(answers) if !self.run.ended() => answers,
            ended => {
                desk.let_go(&shown.token);
                return Err(ended.err().unwrap_or_else(|| "it was stopped".to_owned()));
            }
        };
        let step = json!({"name": job, "step": "do", "plan": plan, "out": made, "answers": answers});
        let going = Going {
            said: Said::default(),
            job: Some(&step),
            limit: Duration::from_secs(plan.minutes * 60),
            run: &self.run,
            listener: Some(&hear),
        };
        let arguments = [command.as_str(), job, "do", "--json"].map(str::to_owned);
        let declared = self.held.manifest.jobs().find(|(one, two)| one.name == *command && two.name == *job);
        let (declared, _) = declared.ok_or("the plugin has no such job")?;
        let ended = plugin_tools::run_held(&desk.store, &self.held, declared, &arguments, &going)
            .and_then(|answer| Outcome::required(&answer).map(|()| answer))
            .map_err(|failure| failure.detail);
        let answer = match ended {
            Ok(answer) if !self.run.ended() => answer,
            ended => {
                // Nothing half made is put in place, or kept: a plugin keeps what is worth keeping in its own folder. What AI services
                // answered was paid for, so that stays.
                desk.let_go(&shown.token);
                return Err(ended.err().unwrap_or_else(|| "it was stopped".to_owned()));
            }
        };
        let named: BTreeSet<String> = plan.files.iter().map(|f| format!("{}/{}", f.repository, f.path)).collect();
        let extra = made_in(&made, "").iter().filter(|path| !named.contains(*path)).count();
        let files: Vec<Placed> = plan
            .files
            .iter()
            .zip(was)
            .map(|(file, was)| {
                let put = put(desk, &folder, file, was.as_ref());
                let (put, left) = match put {
                    Ok(hash) => (Some(hash), None),
                    Err(why) => (None, Some(why)),
                };
                Placed {
                    repository: file.repository.clone(),
                    path: file.path.clone(),
                    replaced: was.is_some() && put.is_some(),
                    put,
                    left,
                }
            })
            .collect();
        let (picks, unoffered) = self.picks(desk, &folder, &answer["data"]["picks"]);
        // What could not be put in place because the person changed it meanwhile is theirs to look at, so it stays.
        if files.iter().all(|file| file.left.is_none() || !made.join(&file.repository).join(&file.path).exists()) {
            let _ = fs::remove_dir_all(&made);
        }
        let _ = fs::remove_file(folder.join(PAID));
        let data = &answer["data"];
        Ok(Done {
            files,
            extra,
            picks,
            unoffered,
            spent: data["spent"]
                .as_str()
                .filter(|text| plan.cost.is_some() && plugin_plan::money(text))
                .map(str::to_owned),
            said: data["said"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(|text| text.as_str().filter(|text| line(text, MAX_LINE)).map(str::to_owned))
                .take(MAX_SAID)
                .collect(),
        })
    }

    /// Asks the AI services what the plan said it would, when it did, and says on the record how each request came out.
    fn ask(&self, desk: &Desk, hear: &dyn Fn(Progress)) -> Result<Vec<Value>, String> {
        let Waiting { shown, plan, prepared, command, job, .. } = &self.waiting;
        if plan.requests.is_empty() {
            return Ok(Vec::new());
        }
        let paid = desk.folder(&shown.token).join(PAID);
        let note = |came: &[Came], told: &[Value]| {
            let so_far =
                Paid { command: command.clone(), job: job.clone(), plan: plan.clone(), answers: told.to_vec() };
            // Without it the job can't be finished later, and is no worse off now.
            let _ = prefs::write_json(&paid, &json!(so_far));
            let kept = keep(desk, |records| {
                if let Some(record) = records.iter_mut().find(|record| record.id == shown.token) {
                    record.asked = came.to_vec();
                }
            });
            // The next answer, or the end of the job, writes it again.
            drop(kept);
        };
        plugin_requests::ask_all(&Round {
            services: &*desk.services,
            plugin: &shown.plugin,
            requests: &plan.requests,
            prepared,
            folder: &desk.answers(&shown.token),
            ended: &|| self.run.ended(),
            hear,
            note: &note,
        })
    }

    /// Offers each pick the plan named, with the tries the job says it made: those offered, and each other with why it was not. What the
    /// job made and its plan never named is not offered either, since nobody said yes to it, and is said all the same (0.233.0).
    fn picks(&self, desk: &Desk, folder: &Path, said: &Value) -> (Vec<ShownPick>, Vec<Unoffered>) {
        let said = said.as_array().map_or(&[][..], Vec::as_slice);
        let is = |one: &Value, pick: &plugin_plan::Pick| one["repository"] == *pick.repository && one["id"] == *pick.id;
        let planned = &self.waiting.plan.picks;
        let (mut offered, mut not) = (Vec::new(), Vec::new());
        for pick in planned {
            let made = said.iter().find(|one| is(one, pick));
            let done = made.ok_or_else(|| "the job made no tries for it".to_owned()).and_then(|made| {
                let root = desk.repository(&pick.repository)?;
                let offer = self.pick(desk, root, pick, made)?;
                let file = folder.join("pick.json");
                prefs::write_json(&file, &offer).map_err(|failure| failure.detail)?;
                let offered = (desk.offer)(root, &file);
                let _ = fs::remove_file(&file);
                offered
            });
            let shown = shown_pick(pick);
            match done {
                Ok(()) => offered.push(shown),
                Err(why) => not.push(Unoffered {
                    repository: shown.repository,
                    id: shown.id,
                    title: shown.title,
                    why: checks::one_line(&why),
                    tries: made.map(|made| self.there(desk, made)).unwrap_or_default(),
                    since: false,
                }),
            }
        }
        let unplanned =
            said.iter().enumerate().filter_map(|(place, one)| match planned.iter().find(|pick| is(one, pick)) {
                None => Some((one, "the plan you said yes to did not name it")),
                Some(pick) if said.iter().position(|first| is(first, pick)) != Some(place) => {
                    Some((one, "the job named it twice, and only the first was taken"))
                }
                Some(_) => None,
            });
        for (one, why) in unplanned.take(MAX_SAID) {
            let word = |key: &str| one[key].as_str().filter(|text| line(text, MAX_LINE)).unwrap_or_default().to_owned();
            let title =
                Some(word("id")).filter(|id| !id.is_empty()).unwrap_or_else(|| self.waiting.shown.title.clone());
            not.push(Unoffered {
                repository: word("repository"),
                id: word("id"),
                title,
                why: why.to_owned(),
                tries: self.there(desk, one),
                since: false,
            });
        }
        (offered, not)
    }

    /// Where a file a job named is, of the repository or of the plugin's own folder and nothing elsewhere: as the tool kit takes it, and
    /// whole.
    fn file_of(&self, desk: &Desk, root: Option<&Path>, one: &Value) -> Result<(String, PathBuf), String> {
        let own = self.held.manifest.asks.folder.then(|| desk.store.own_folder(&self.waiting.shown.plugin));
        let whole = |root: &Path, path: &str| {
            place(root, path)?;
            Ok(path.split('/').fold(root.to_owned(), |place, part| place.join(part)))
        };
        match (one["path"].as_str(), one["own"].as_str(), root, own) {
            (Some(path), None, Some(root), _) => whole(root, path).map(|there| (path.to_owned(), there)),
            (None, Some(path), _, Some(own)) => whole(&own, path).map(|there| (there.display().to_string(), there)),
            _ => Err("one of its tries is no file of the repository or of the plugin's own folder".to_owned()),
        }
    }

    /// What there is to look at of something a job made: its tries, and what stands beside each.
    fn there(&self, desk: &Desk, made: &Value) -> Vec<Try> {
        let list = |value: &Value| value.as_array().cloned().unwrap_or_default();
        let root = made["repository"].as_str().and_then(|name| desk.repository(name).ok());
        let mut found: Vec<Try> = Vec::new();
        for one in list(&made["tries"]).into_iter().flat_map(|one| [vec![one.clone()], list(&one["also"])].concat()) {
            let Ok((_, path)) = self.file_of(desk, root, &one) else { continue };
            if found.len() < MAX_SHOWN && path.is_file() && found.iter().all(|known| known.path != path) {
                let name = path.file_name().map(|name| name.to_string_lossy().into_owned()).unwrap_or_default();
                let label = one["label"].as_str().filter(|text| line(text, MAX_LINE)).map_or(name, str::to_owned);
                found.push(Try { label, path });
            }
        }
        found
    }

    /// One pick as the tool kit takes it: its title as the person was shown it, and tries that are files of the repository or of the
    /// plugin's own folder, and nothing elsewhere.
    fn pick(&self, desk: &Desk, root: &Path, pick: &plugin_plan::Pick, made: &Value) -> Result<Value, String> {
        let path = |one: &Value| self.file_of(desk, Some(root), one).map(|(path, _)| path);
        let mut tries = Vec::new();
        for one in made["tries"].as_array().into_iter().flatten() {
            // What stands beside a try to help the person judge it (0.143.0): files of the same two places.
            let also: Vec<Value> = one["also"]
                .as_array()
                .into_iter()
                .flatten()
                .map(|more| Ok(json!({"label": more["label"], "path": path(more)?})))
                .collect::<Result<_, String>>()?;
            tries.push(json!({
                "id": one["id"], "label": one["label"], "note": one["note"], "path": path(one)?, "also": also,
            }));
        }
        let inside = |key: &str, what: &str| match made[key].as_str() {
            Some(path) => place(root, path).map(|_| Value::from(path)).map_err(|why| format!("{what}, {path}: {why}")),
            None => Ok(Value::Null),
        };
        Ok(json!({
            "id": pick.id, "title": pick.title, "kind": made["kind"], "tries": tries, "context": made["context"],
            "inUse": inside("inUse", "the one in use now")?, "slot": inside("slot", "the place it would go")?,
            "from": format!("{} {}", self.held.manifest.name, self.held.manifest.version),
        }))
    }
}

/// What a job that ended well left.
struct Done {
    files: Vec<Placed>,
    extra: usize,
    picks: Vec<ShownPick>,
    unoffered: Vec<Unoffered>,
    spent: Option<String>,
    said: Vec<String>,
}

/// How far it is, after one more line of progress: a line with no label or count is the same stage going on.
fn heard(before: Option<Progress>, said: Progress) -> Progress {
    let before = before.unwrap_or_default();
    if said.label.is_some() {
        return said;
    }
    Progress {
        label: before.label,
        step: said.step.or(before.step),
        of: said.of.or(before.of),
        detail: said.detail.or(before.detail),
        ..Progress::default()
    }
}

// ---------------------------------------------------------------- files, in and out

/// Where a file of a repository is, when it is a plain file or nothing yet and no link on the way leads out of the repository.
pub(crate) fn place(root: &Path, path: &str) -> Result<PathBuf, String> {
    plain_path(path)?;
    let root = root.canonicalize().map_err(|problem| format!("its folder can't be read ({problem})"))?;
    let target = path.split('/').fold(root.clone(), |place, part| place.join(part));
    let above = target.ancestors().skip(1).find(|folder| folder.exists()).unwrap_or(&root);
    let inside = above.canonicalize().is_ok_and(|real| real.starts_with(&root)) && above.is_dir();
    match fs::symlink_metadata(&target) {
        _ if !inside => Err("a link on the way to it leads somewhere else".into()),
        Ok(found) if found.is_dir() => Err("what is there is a folder, not a plain file".into()),
        Ok(found) if !found.is_file() => Err("what is there is not a plain file".into()),
        Err(problem) if problem.kind() != ErrorKind::NotFound => Err(problem.to_string()),
        _ => Ok(target),
    }
}

/// A file's hash; none when it is not there.
fn hash_of(path: &Path) -> Result<Option<String>, String> {
    let mut file = match fs::File::open(path) {
        Ok(file) => file,
        Err(problem) if problem.kind() == ErrorKind::NotFound => return Ok(None),
        Err(problem) => return Err(problem.to_string()),
    };
    let (mut hasher, mut block) = (Sha256::new(), vec![0; 1 << 16]);
    loop {
        match file.read(&mut block) {
            Ok(0) => break,
            Ok(read) => hasher.update(&block[..read]),
            Err(problem) => return Err(problem.to_string()),
        }
    }
    Ok(Some(hasher.finalize().iter().fold(String::new(), |mut text, byte| {
        let _ = write!(text, "{byte:02x}");
        text
    })))
}

/// Every plain file in a folder, by its path with forward slashes. Links are not followed.
fn made_in(folder: &Path, under: &str) -> Vec<String> {
    let mut found = Vec::new();
    for entry in fs::read_dir(folder).into_iter().flatten().flatten() {
        let path = format!("{under}{}", entry.file_name().to_string_lossy());
        match entry.file_type() {
            Ok(kind) if kind.is_dir() => found.extend(made_in(&entry.path(), &format!("{path}/"))),
            Ok(_) => found.push(path),
            Err(_) => {}
        }
    }
    found
}

/// Puts one file the job made in its place, whole, and keeps the one it replaces; the hash of what is there now.
fn put(desk: &Desk, folder: &Path, file: &plugin_plan::File, was: Option<&String>) -> Result<String, String> {
    let made = folder.join("made").join(&file.repository);
    let from = if made.is_dir() { Some(place(&made, &file.path)?).filter(|from| from.is_file()) } else { None };
    let from = from.ok_or("the job did not make it")?;
    let size = fs::metadata(&from).map_err(|problem| problem.to_string())?.len();
    if size > MAX_MADE {
        return Err(format!("it is larger than {} MB", MAX_MADE / 1024 / 1024));
    }
    let target = desk.repository(&file.repository).and_then(|root| place(root, &file.path))?;
    if hash_of(&target)?.as_ref() != was {
        return Err("it was changed while the job was at work, so it was left alone".into());
    }
    if was.is_some() {
        let before = before(folder, &file.repository, &file.path);
        fs::create_dir_all(before.parent().unwrap_or(folder))
            .and_then(|()| fs::copy(&target, &before))
            .map_err(|problem| format!("the one there could not be kept first ({problem})"))?;
    }
    copy_whole(&from, &target)?;
    hash_of(&target)?.ok_or_else(|| "it was gone again at once".to_owned())
}

/// Where the file a job replaced is kept.
fn before(folder: &Path, repository: &str, path: &str) -> PathBuf {
    path.split('/').fold(folder.join("before").join(repository), |place, part| place.join(part))
}

/// Copies a file to a place, through one beside it, so half a file is never there.
fn copy_whole(from: &Path, to: &Path) -> Result<(), String> {
    let beside = to.with_file_name(format!(
        "{}.dthorga-new",
        to.file_name().map(|name| name.to_string_lossy()).unwrap_or_default()
    ));
    let copied = fs::create_dir_all(to.parent().unwrap_or(to))
        .and_then(|()| fs::copy(from, &beside))
        .and_then(|_| fs::rename(&beside, to));
    copied.map_err(|problem| {
        let _ = fs::remove_file(&beside);
        problem.to_string()
    })
}

// ---------------------------------------------------------------- what was done

#[derive(Debug, Serialize, Deserialize)]
struct State {
    version: u64,
    jobs: Vec<Record>,
}

fn records(desk: &Desk) -> Result<Vec<Record>, Failure> {
    let path = desk.store.jobs_folder().join(STATE);
    let Some(value) = prefs::read_json(&path)? else { return Ok(Vec::new()) };
    let state: State = serde_json::from_value(value).map_err(|problem| {
        Failure::new(crate::failure::FailureCode::Unreadable, format!("{}: {problem}", path.display()))
    })?;
    if state.version == VERSION {
        Ok(state.jobs)
    } else {
        Err(Failure::refused(format!("{} is not a record this version reads", path.display())))
    }
}

/// Changes the record, and lets go of what is too old to be put back. A job the person is still to be told of stays, with what came for
/// it, however old it is (0.233.0).
fn keep(desk: &Desk, change: impl FnOnce(&mut Vec<Record>)) -> Result<(), Failure> {
    let _one = lock(&KEEPING);
    let mut jobs = records(desk)?;
    change(&mut jobs);
    let mut standing = jobs.clone();
    stand(desk, &mut standing);
    let untold: BTreeSet<String> = standing.into_iter().filter(|job| job.tell).map(|job| job.id).collect();
    let over = |job: &&Record| known(&job.id) && !lock(&NOW).contains_key(&job.id) && !untold.contains(&job.id);
    let old: Vec<PathBuf> = jobs.iter().skip(PUT_BACK).filter(over).map(|job| desk.folder(&job.id)).collect();
    let mut place = 0;
    jobs.retain(|job| {
        place += 1;
        place <= REMEMBERED || untold.contains(&job.id)
    });
    prefs::write_json(&desk.store.jobs_folder().join(STATE), &json!(State { version: VERSION, jobs }))?;
    for folder in old {
        let _ = fs::remove_dir_all(folder);
    }
    Ok(())
}

/// Whether a record's name is one this program made, so the file it stands in can never name another folder.
fn known(id: &str) -> bool {
    id.len() == 32 && id.bytes().all(|b| b.is_ascii_hexdigit())
}

/// Every job remembered, the newest first, with how far those at work are.
pub fn all(desk: &Desk) -> Result<Vec<Record>, Failure> {
    let mut jobs = records(desk)?;
    stand(desk, &mut jobs);
    Ok(jobs)
}

/// Works out how each job stands now, the newest first: what can still be done with it, and what the person is still to be told.
fn stand(desk: &Desk, jobs: &mut [Record]) {
    let now = lock(&NOW);
    // What the jobs newer than the one looked at offered.
    let mut later: Vec<ShownPick> = Vec::new();
    for (place, job) in jobs.iter_mut().enumerate() {
        if job.how == How::Running {
            match now.get(&job.id) {
                Some(progress) => job.progress.clone_from(progress),
                None => job.how = How::CutShort,
            }
        }
        job.answers = known(&job.id).then(|| Kept::of(&desk.answers(&job.id))).flatten();
        let folder = desk.folder(&job.id);
        // One cut short while files were being put in place is left alone: the files it replaced must not be taken for its own.
        job.finish = matches!(job.how, How::Failed | How::Stopped | How::CutShort)
            && job.answers.is_some()
            && folder.join(PAID).is_file()
            && !folder.join("before").exists();
        // One whose files could not all be put back may be tried again: one may only have been open in another program.
        job.undo = matches!(job.how, How::Done | How::PutBack)
            && place < PUT_BACK
            && job.files.iter().any(|file| file.put.is_some());
        let before = job.unpicked.drain(..).map(|why| Unoffered { why, ..Unoffered::default() });
        job.unoffered.extend(before.collect::<Vec<_>>());
        for one in &mut job.unoffered {
            one.tries.retain(|one| one.path.is_file());
            one.since = later.iter().any(|later| one.offered_by(later));
        }
        job.unoffered.extend(came_to_nothing(desk, job, &later));
        job.tell = !job.seen && job.unoffered.iter().any(|one| !one.since);
        later.extend(job.picks.iter().cloned());
    }
}

/// What AI services had made for a job that then failed or was cut short: finished pictures and sounds that nobody was offered. One the
/// person stopped is no news to them.
fn came_to_nothing(desk: &Desk, job: &Record, later: &[ShownPick]) -> Option<Unoffered> {
    if job.answers.is_none() || !matches!(job.how, How::Failed | How::CutShort) {
        return None;
    }
    let files = fs::read_dir(desk.answers(&job.id)).ok()?.flatten().map(|entry| entry.path());
    let mut files: Vec<PathBuf> = files.filter(|path| kind_of(path) != "words").collect();
    files.sort();
    let plan = prefs::read_json(&desk.folder(&job.id).join(PAID)).ok().flatten();
    let plan = plan.and_then(|kept| serde_json::from_value::<Paid>(kept).ok()).map(|paid| paid.plan);
    let is_later = |pick: &plugin_plan::Pick| later.iter().any(|one| one.is(&pick.repository, &pick.id, &pick.title));
    (!files.is_empty()).then(|| Unoffered {
        title: job.title.clone(),
        why: job.why.clone().unwrap_or_default(),
        since: plan.is_some_and(|plan| !plan.picks.is_empty() && plan.picks.iter().all(is_later)),
        tries: files
            .into_iter()
            .take(MAX_SHOWN)
            .map(|path| Try { label: path.file_name().unwrap_or_default().to_string_lossy().into_owned(), path })
            .collect(),
        ..Unoffered::default()
    })
}

const LOOK_EVERY: Duration = Duration::from_millis(200);

/// Hears how far a job is until it is over, and then how every job stands. One that is over already answers at once.
pub fn follow(desk: &Desk, id: &str, listener: kit::Listener) -> Result<Vec<Record>, Failure> {
    let mut last = None;
    loop {
        let Some(progress) = lock(&NOW).get(id).cloned() else { return all(desk) };
        if progress != last {
            if let Some(progress) = &progress {
                listener(progress.clone());
            }
            last = progress;
        }
        thread::sleep(LOOK_EVERY);
    }
}

/// One of the answers kept for a job, for the file manager to show with the rest.
pub fn an_answer(desk: &Desk, id: &str) -> Result<PathBuf, Failure> {
    let gone = || Failure::refused("that job has no answers kept");
    let job = all(desk)?.into_iter().find(|job| job.id == id && job.answers.is_some()).ok_or_else(gone)?;
    let files = fs::read_dir(desk.answers(&job.id)).into_iter().flatten().flatten();
    files.map(|entry| entry.path()).min().ok_or_else(gone)
}

/// The person has seen what a job could not offer them, and is told of it no more. What became of it stays on the record.
pub fn seen(desk: &Desk, id: &str) -> Result<(), Failure> {
    let mut found = false;
    keep(desk, |records| {
        if let Some(record) = records.iter_mut().find(|record| record.id == id) {
            record.seen = true;
            found = true;
        }
    })?;
    if found { Ok(()) } else { Err(Failure::refused("that job is not on record")) }
}

/// One picture or sound of what a job could not offer, by its places on the record, for the file manager to show.
pub fn an_unoffered(desk: &Desk, id: &str, thing: usize, one: usize) -> Result<PathBuf, Failure> {
    let job = all(desk)?.into_iter().find(|job| job.id == id);
    let found = job.and_then(|job| job.unoffered.into_iter().nth(thing)?.tries.into_iter().nth(one));
    found.map(|found| found.path).ok_or_else(|| Failure::refused("that file is not there any more"))
}

/// Ends a job at work, by its name.
pub fn stop(desk: &Desk, id: &str) -> Result<(), Failure> {
    let job = all(desk)?.into_iter().find(|job| job.id == id && job.how == How::Running);
    job.map(|job| plugin_tools::stop_job(&job.plugin)).ok_or_else(|| Failure::refused("that job is not at work"))
}

/// Puts back what a job changed: each file it replaced returns and each it added goes, and one changed since is left alone and said.
pub fn put_back(desk: &Desk, id: &str) -> Result<(), Failure> {
    let job = all(desk)?.into_iter().find(|job| job.id == id && job.undo && known(id));
    let job = job.ok_or_else(|| Failure::refused("that job has nothing that can be put back"))?;
    let folder = desk.folder(id);
    let files: Vec<Placed> = job
        .files
        .into_iter()
        .map(|mut file| {
            if let Some(put) = file.put.take() {
                file.left = back(desk, &folder, &file, &put).err();
                file.put = file.left.is_some().then_some(put);
            }
            file
        })
        .collect();
    keep(desk, |records| {
        if let Some(record) = records.iter_mut().find(|record| record.id == id) {
            record.how = How::PutBack;
            record.files = files;
        }
    })
}

fn back(desk: &Desk, folder: &Path, file: &Placed, put: &str) -> Result<(), String> {
    let target = desk.repository(&file.repository).and_then(|root| place(root, &file.path))?;
    if hash_of(&target)?.as_deref() != Some(put) {
        return Err("it was changed since, so it was left as it is".into());
    }
    if file.replaced {
        copy_whole(&before(folder, &file.repository, &file.path), &target)
    } else {
        fs::remove_file(&target).map_err(|problem| problem.to_string())
    }
}

#[cfg(test)]
#[path = "tests/plugin_jobs.rs"]
mod tests;
