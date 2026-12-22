//! Running an installed plugin's tools (0.134.0, `docs/plugins.md`, slice 2). Its Python program runs as a process of its own with
//! the Companion's Python, apart from the person's own Python packages (`-I`), with a cleared environment, a time limit, a limit on
//! what it may print, and its whole process tree ended on Stop. It is told, on its standard input, only what the person allowed.
//!
//! **This is not a sandbox.** A process of its own keeps a fault away from the Companion, never a bad intention: the tool can reach
//! whatever the person's own account can. What was allowed decides what the Companion tells and hands it, and nothing more.
//!
//! A program answers as a kit command does: one JSON envelope on standard output, progress lines on standard error. It may import
//! the tool kit (`from phobos_modkit.report import Report, envelope_text`) to make one.

use crate::failure::{Failure, FailureCode};
use crate::kit::{self, Listener};
use crate::plugin_facts;
use crate::plugin_file::{Command as Declared, READS, READS_ONLINE, Report};
use crate::plugin_settings;
use crate::plugin_store::{Held, Store};
use crate::process::{Tied, end_tree, hide_console, own_group};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::env;
use std::io::{BufRead, BufReader, Read, Write};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, LazyLock, Mutex, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

/// Between a plugin's id and its command's name; no kit command's name holds it.
pub const BETWEEN: char = '/';
/// The kind of going online a plugin's reports wait for (`online::KINDS`).
pub const ONLINE: &str = "plugins";
const CONTEXT_FORMAT: u64 = 1;
const MAX_ANSWER: u64 = 32 * 1024 * 1024;
/// What an ended run says, so one that was stopped is not taken for one that failed.
pub(crate) const STOPPED: &str = "it was stopped";
const TOO_MUCH: &str = "it answered with more than any report holds, so it was ended";
const MAX_SAID: usize = 16 * 1024;
pub(crate) const MAX_INPUT: usize = 64 * 1024;
pub(crate) const TIME_LIMIT: Duration = Duration::from_secs(5 * 60);
const LOOK_EVERY: Duration = Duration::from_millis(40);

/// The plugin's own files come first on the path Python looks for modules on, and the tool kit's last; then its program runs as if
/// by name. `-I` leaves out the folder the program is in, so this puts it back, and nothing else of the person's.
const START: &str = "import runpy, sys\n\
    program, tools, kit = sys.argv[1:4]\n\
    sys.path.insert(0, tools)\n\
    sys.path.append(kit)\n\
    sys.argv = [program] + sys.argv[4:]\n\
    runpy.run_path(program, run_name='__main__')\n";

/// What any program on Windows needs to start at all.
const ALWAYS: [&str; 6] = ["SystemRoot", "SystemDrive", "windir", "TEMP", "TMP", "TMPDIR"];
/// What finding and running another program needs, handed over only when that was allowed.
/// Windows' own program folders are among them (0.170.0): .NET's build tools look them up, and stop at once without them.
const FOR_PROGRAMS: [&str; 14] = [
    "PATH",
    "PATHEXT",
    "ComSpec",
    "USERPROFILE",
    "HOMEDRIVE",
    "HOMEPATH",
    "APPDATA",
    "LOCALAPPDATA",
    "HOME",
    "ProgramFiles",
    "ProgramFiles(x86)",
    "ProgramW6432",
    "ProgramData",
    "CommonProgramFiles",
];

/// The plugin and its command, when a tool's name is a plugin's.
pub fn named(tool: &str) -> Option<(&str, &str)> {
    tool.split_once(BETWEEN)
}

// ---------------------------------------------------------------- what runs now, to end it

/// What ends each run, and whether it is a job: a job goes on when the page that asked for it is closed.
type Ends = HashMap<String, Vec<(Arc<AtomicBool>, bool)>>;
static RUNNING: LazyLock<Mutex<Ends>> = LazyLock::new(Mutex::default);

fn running() -> std::sync::MutexGuard<'static, Ends> {
    RUNNING.lock().unwrap_or_else(PoisonError::into_inner)
}

/// One run, known by its plugin so that can be ended; forgotten by drop, however the run ends.
#[derive(Debug)]
pub(crate) struct Run {
    id: String,
    end: Arc<AtomicBool>,
}

impl Run {
    pub(crate) fn report(id: &str) -> Self {
        Self::start(&mut running(), id, false)
    }

    /// The one job a plugin may have at work; none while it has one already.
    pub(crate) fn job(id: &str) -> Option<Self> {
        let mut runs = running();
        let busy = runs.get(id).is_some_and(|ends| ends.iter().any(|(_, job)| *job));
        (!busy).then(|| Self::start(&mut runs, id, true))
    }

    fn start(runs: &mut Ends, id: &str, job: bool) -> Self {
        let end = Arc::new(AtomicBool::new(false));
        runs.entry(id.to_owned()).or_default().push((end.clone(), job));
        Self { id: id.to_owned(), end }
    }

    pub(crate) fn ended(&self) -> bool {
        self.end.load(Ordering::SeqCst)
    }
}

impl Drop for Run {
    fn drop(&mut self) {
        if let Some(ends) = running().get_mut(&self.id) {
            ends.retain(|(end, _)| !Arc::ptr_eq(end, &self.end));
        }
    }
}

fn end(id: &str, which: impl Fn(bool) -> bool) {
    for (end, _) in running().get(id).into_iter().flatten().filter(|(_, job)| which(*job)) {
        end.store(true, Ordering::SeqCst);
    }
}

/// Ends everything of a plugin's that runs now.
pub fn stop(id: &str) {
    end(id, |_| true);
}

/// Ends a plugin's reports, and lets a job of its go on: the person said yes to that, and it has a Stop of its own.
pub fn stop_reports(id: &str) {
    end(id, |job| !job);
}

/// Ends a plugin's job.
pub fn stop_job(id: &str) {
    end(id, |job| job);
}

/// Whether a plugin has a job at work.
pub fn has_job(id: &str) -> bool {
    running().get(id).is_some_and(|ends| ends.iter().any(|(_, job)| *job))
}

/// Whether anything of a plugin's runs now.
pub fn busy(id: &str) -> bool {
    running().get(id).is_some_and(|ends| !ends.is_empty())
}

/// Ends every plugin's runs, and waits a moment for them to go: before the program closes.
pub fn stop_all() {
    for (end, _) in running().values().flatten() {
        end.store(true, Ordering::SeqCst);
    }
    let until = Instant::now() + Duration::from_secs(3);
    while Instant::now() < until && running().values().any(|ends| !ends.is_empty()) {
        thread::sleep(LOOK_EVERY);
    }
}

// ---------------------------------------------------------------- one run

/// Runs a plugin's command for the person's own store.
pub fn run(tool: &str, arguments: &[String], listener: Option<Listener>) -> Result<Value, Failure> {
    let (store, online) = here()?;
    run_in(&store, online, TIME_LIMIT, tool, arguments, Said::default(), listener)
}

/// The person's own store, and whether plugins may go online now.
fn here() -> Result<(Store, bool), Failure> {
    let store = Store::here().ok_or_else(|| Failure::refused("no plugins are read here"))?;
    let online = crate::installed().is_some_and(|installed| crate::online::is_on(&installed.data, ONLINE));
    Ok((store, online))
}

/// What a plugin's own page asks of its tools (0.135.0, `docs/plugins.md`, slice 3).
#[derive(Debug, Clone, serde::Deserialize)]
pub struct Asked {
    pub command: String,
    #[serde(default)]
    pub report: Option<String>,
    #[serde(default)]
    pub top: Option<u32>,
    /// What the page says to its own tool, handed over as it is.
    #[serde(default)]
    pub input: Value,
}

/// The plugin a page that is open belongs to, still on and at the page's version, with what the page said small enough to pass on.
pub(crate) fn held_for_page(store: &Store, id: &str, version: &str, input: &Value) -> Result<Held, Failure> {
    let held = store.working_one(id).map_err(Failure::refused)?;
    if held.manifest.version != version {
        return Err(Failure::refused("another version of the plugin is in use now; open the page again"));
    }
    if input.to_string().len() > MAX_INPUT {
        return Err(Failure::refused(format!("a page may say at most {} KB to its tool", MAX_INPUT / 1024)));
    }
    Ok(held)
}

/// Runs a report for the plugin's own page: of its own plugin only, at the version the page is of. `pressed` is whether the person
/// had just pressed something in the window: a report that goes online runs for nothing less.
pub fn run_for_page(
    id: &str,
    version: &str,
    asked: &Asked,
    pressed: bool,
    listener: Option<Listener>,
) -> Result<Value, Failure> {
    let (store, online) = here()?;
    run_for_page_in(&store, online, id, version, asked, pressed, listener)
}

pub fn run_for_page_in(
    store: &Store,
    online: bool,
    id: &str,
    version: &str,
    asked: &Asked,
    pressed: bool,
    listener: Option<Listener>,
) -> Result<Value, Failure> {
    let held = held_for_page(store, id, version, &asked.input)?;
    let command = held.manifest.commands.iter().find(|command| command.name == asked.command);
    let report = command.and_then(|command| command.reports.iter().find(|report| report.name == asked.report));
    let report = report.ok_or_else(|| Failure::refused("the page's plugin has no such report"))?;
    if report.effect == READS_ONLINE && !pressed {
        return Err(Failure::refused("that report goes online, so it runs only just after a press"));
    }
    let mut arguments = vec![asked.command.clone()];
    arguments.extend(asked.report.clone());
    arguments.push("--json".into());
    if let Some(top) = asked.top.filter(|_| report.top) {
        arguments.extend(["--top".into(), top.clamp(1, 10_000).to_string()]);
    }
    let tool = format!("{id}{BETWEEN}{}", asked.command);
    let said = Said { input: Some(&asked.input), by_itself: false };
    run_in(store, online, TIME_LIMIT, &tool, &arguments, said, listener)
}

/// What a tool is told of this one run: what its own page said to it, and whether anyone pressed anything.
#[derive(Debug, Clone, Copy, Default)]
pub struct Said<'a> {
    pub input: Option<&'a Value>,
    pub by_itself: bool,
}

/// Runs a plugin's command: only one that is on, allowed and unchanged, only a report it declares that reads, and one that goes
/// online only while that is switched on. Nothing the window says decides any of it. What one for Home answered is kept for Home.
pub fn run_in(
    store: &Store,
    online: bool,
    limit: Duration,
    tool: &str,
    arguments: &[String],
    said: Said,
    listener: Option<Listener>,
) -> Result<Value, Failure> {
    let refused = |why: &str| Failure::refused(format!("{tool}: {why}"));
    let (id, name) = named(tool).ok_or_else(|| refused("not a plugin's command"))?;
    let held = store.working_one(id).map_err(|why| refused(&why))?;
    let held = store.held_whole(id, &held.manifest.version).map_err(|why| refused(&why))?;
    let command = held
        .manifest
        .commands
        .iter()
        .find(|c| c.name == name)
        .ok_or_else(|| refused("its plugin has no such command"))?;
    let report = asked_for(&command.reports, arguments).ok_or_else(|| refused("it has no such report"))?;
    match report.effect.as_str() {
        READS => {}
        READS_ONLINE if online => {}
        READS_ONLINE => return Err(refused("it goes online, and Plugins is off in Settings, Going online")),
        _ => return Err(refused("a plugin's tools may only read")),
    }
    let going = Going { said, job: None, limit, run: &Run::report(id), listener };
    let answer = run_held(store, &held, command, arguments, &going)?;
    if report.surface.as_deref() == Some(plugin_facts::HOME) {
        let notes = plugin_facts::home(&answer["data"]).map_err(|why| refused(&why))?;
        // Its notes are only a help: a report that answered is never failed for them.
        let _ = store.keep_notes(&held, command, report, notes);
    }
    Ok(answer)
}

/// One run: what it is told besides what the person allowed (`Said`, and which job it is to plan or do), how
/// long it may take, what ends it and who hears how far it is.
pub(crate) struct Going<'a> {
    pub said: Said<'a>,
    pub job: Option<&'a Value>,
    pub limit: Duration,
    pub run: &'a Run,
    pub listener: Option<Listener<'a>>,
}

/// Runs one command of a plugin whose files were just compared with its list.
pub(crate) fn run_held(
    store: &Store,
    held: &Held,
    command: &Declared,
    arguments: &[String],
    going: &Going,
) -> Result<Value, Failure> {
    let mut context = context(store, held, going.said);
    context["job"] = going.job.cloned().unwrap_or_default();
    let context =
        serde_json::to_vec(&context).map_err(|problem| Failure::new(FailureCode::ToolFailed, problem.to_string()))?;
    let started = start(held, &command.program, arguments)?;
    // A report ends with this program, even when it crashes (0.205.0); a job may be in the middle of its work.
    let tied = going.job.is_none().then(|| Tied::to(&started)).flatten();
    let answer = follow(started, going.run, going.limit, context, &command.name, going.listener);
    if let Some(tied) = tied {
        tied.let_go();
    }
    answer
}

/// The report these arguments ask for: the word after the command's name, or the command's only unnamed one.
fn asked_for<'a>(reports: &'a [Report], arguments: &[String]) -> Option<&'a Report> {
    let word = arguments.get(1).filter(|word| !word.starts_with('-'));
    reports.iter().find(|report| report.name.as_ref() == word)
}

/// What a tool is told, on its standard input: who runs it, its own folder, the repositories and the games, each only when allowed,
/// and what its own page said to it (`input`, null from anywhere else). Its settings as they stand are its own (0.140.0).
fn context(store: &Store, held: &Held, said: Said) -> Value {
    let asks = &held.manifest.asks;
    let games = if asks.games || asks.repositories {
        crate::games::load().ok().flatten().unwrap_or_default()
    } else {
        Vec::new()
    };
    let repositories: Vec<Value> = games
        .iter()
        .filter(|_| asks.repositories)
        .flat_map(|game| {
            game.repositories.iter().map(|r| json!({"name": r.name, "path": r.path, "game": game.id.clone()}))
        })
        .collect();
    let places: Vec<Value> = games
        .iter()
        .filter(|_| asks.games)
        .map(|game| {
            let places = crate::games::places_of(&game.id).ok().flatten().unwrap_or_default();
            json!({"id": game.id, "name": game.name, "steamAppId": places.steam_app_id, "places": places.places})
        })
        .collect();
    let folder = asks.folder.then(|| store.own_folder(&held.manifest.id));
    if let Some(folder) = &folder {
        // A tool that can't make its folder says so itself; nothing here depends on it.
        let _ = std::fs::create_dir_all(folder);
    }
    json!({
        "format": CONTEXT_FORMAT, "companion": store.companion(),
        "plugin": {"id": held.manifest.id, "version": held.manifest.version},
        "folder": folder, "repositories": repositories, "games": places, "input": said.input,
        "settings": plugin_settings::told(&held.manifest.settings, &store.chosen(&held.manifest.id)), "by_itself": said.by_itself,
    })
}

fn start(held: &Held, program: &str, arguments: &[String]) -> Result<std::process::Child, Failure> {
    let runtime = kit::runtime();
    let mut command = Command::new(&runtime.python);
    command
        .args(["-I", "-B", "-X", "utf8", "-c", START])
        .arg(held.folder.join(program))
        .arg(held.folder.join(crate::plugin_file::TOOLS.trim_end_matches('/')))
        .arg(&runtime.kit)
        .args(arguments.iter().skip(1))
        .current_dir(&held.folder)
        .env_clear()
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    let programs = if held.manifest.asks.programs.is_empty() { &[][..] } else { &FOR_PROGRAMS[..] };
    for name in ALWAYS.iter().chain(programs) {
        if let Some(value) = env::var_os(name) {
            command.env(name, value);
        }
    }
    command.env(kit::PROGRESS_VARIABLE, "1");
    hide_console(&mut command);
    own_group(&mut command);
    command.spawn().map_err(kit::not_started)
}

/// Follows a run to its end: what it says is read as it comes, and it is ended when it is stopped, takes too long or says too much.
fn follow(
    mut child: std::process::Child,
    run: &Run,
    limit: Duration,
    context: Vec<u8>,
    name: &str,
    listener: Option<Listener>,
) -> Result<Value, Failure> {
    let failed = |why: String| Failure::new(FailureCode::ToolFailed, why);
    let mut stdin = child.stdin.take().expect("standard input was piped");
    let stdout = child.stdout.take().expect("standard output was piped");
    let stderr = child.stderr.take().expect("standard error was piped");
    let too_much = AtomicBool::new(false);
    let mut ended_for = None;
    let (status, answer, said) = thread::scope(|scope| {
        scope.spawn(move || {
            let _ = stdin.write_all(&context);
        });
        let answer = scope.spawn(|| {
            let mut bytes = Vec::new();
            let read = stdout.take(MAX_ANSWER + 1).read_to_end(&mut bytes);
            too_much.store(bytes.len() as u64 > MAX_ANSWER, Ordering::SeqCst);
            read.map(|_| bytes)
        });
        let said = scope.spawn(|| hear(stderr, listener));
        let until = Instant::now() + limit;
        let status = loop {
            match child.try_wait() {
                Ok(Some(status)) => break Ok(status),
                Ok(None) => {}
                Err(problem) => break Err(problem),
            }
            ended_for = if run.end.load(Ordering::SeqCst) {
                Some(STOPPED.to_owned())
            } else if too_much.load(Ordering::SeqCst) {
                Some(TOO_MUCH.to_owned())
            } else if Instant::now() >= until {
                Some(format!("it took longer than {} seconds, so it was ended", limit.as_secs()))
            } else {
                None
            };
            if ended_for.is_some() {
                end_tree(&mut child);
                break child.wait();
            }
            // Past a minute, one that is slow lets another reading go (0.205.0).
            if until.saturating_duration_since(Instant::now()) + crate::watched::LEAST.aside < limit {
                crate::lanes::step_aside();
            }
            thread::sleep(LOOK_EVERY);
        };
        (status, answer.join(), said.join().unwrap_or_default())
    });
    // One that said too much may end by itself, its answer no longer read, before this side looks again.
    let ended_for = ended_for.or_else(|| too_much.load(Ordering::SeqCst).then(|| TOO_MUCH.to_owned()));
    if let Some(why) = ended_for {
        return Err(failed(why));
    }
    let status = status.map_err(|problem| failed(problem.to_string()))?;
    let bytes =
        answer.map_err(|_| failed("its answer could not be read".into()))?.map_err(|p| failed(p.to_string()))?;
    match kit::parse_envelope(&bytes, name) {
        Err(_) if !status.success() => Err(failed(kit::why_stopped(name, &said, status, &bytes))),
        answer => answer,
    }
}

/// What a tool says while it works: progress lines to the listener, and the last of anything else kept for when it fails.
fn hear(stderr: impl Read, listener: Option<Listener>) -> String {
    let mut reader = BufReader::new(stderr);
    let (mut said, mut raw) = (String::new(), Vec::new());
    loop {
        raw.clear();
        // A line has an end: one without is cut, so a tool can't fill the memory with one.
        match reader.by_ref().take(MAX_SAID as u64).read_until(b'\n', &mut raw) {
            Ok(0) | Err(_) => return said,
            Ok(_) => {}
        }
        let line = String::from_utf8_lossy(&raw);
        match (kit::parse_progress(&line), listener) {
            (Some(progress), Some(hear)) => hear(progress),
            (Some(_), None) => {}
            (None, _) => {
                said.push_str(&line);
                if said.len() > MAX_SAID {
                    let cut =
                        said.char_indices().map(|(at, _)| at).find(|at| said.len() - at <= MAX_SAID / 2).unwrap_or(0);
                    said.drain(..cut);
                }
            }
        }
    }
}

#[cfg(test)]
#[path = "tests/plugin_tools.rs"]
mod tests;
