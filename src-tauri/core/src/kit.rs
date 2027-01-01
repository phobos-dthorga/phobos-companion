//! The one way to the tools: run the pinned phobos-modkit as a process and read its JSON envelope.

use crate::failure::{Failure, FailureCode};
use crate::page_times::{self, HERE};
use crate::process::{hide_console, own_group};
use crate::ready;
use crate::watched::{self, Limits, Watch};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::env;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::process::{Command, ExitStatus, Stdio};
use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex, PoisonError, RwLock};

const ENVELOPE_FORMAT: u64 = 1;
const KIT_FOLDER_VARIABLE: &str = "PHOBOS_COMPANION_KIT";
const PYTHON_VARIABLE: &str = "PHOBOS_COMPANION_PYTHON";
/// What a system calls its own Python: Debian and Ubuntu have no plain `python`.
const DEFAULT_PYTHON: &str = if cfg!(windows) { "python" } else { "python3" };
const PACKAGE: &str = "phobos_modkit";
const MANIFEST: &str = "manifest";
/// The kit's own words for the folders of games' tools it came without (phobos-modkit 1.169.0, `game_packages.py`).
const GAMES_VARIABLE: &str = "PHOBOS_MODKIT_GAMES";
pub(crate) const PROGRESS_VARIABLE: &str = "PHOBOS_MODKIT_PROGRESS";
const PROGRESS_OPENING: &str = "{\"progress\":";

/// One progress line from a working tool (phobos-modkit `docs/manifest.md`, Progress): what it is doing now, how far along when
/// it can count, and a line of the work's own output. While it waits for another run to let go of a lock, that run's process (kit 1.309.0).
#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct Progress {
    #[serde(default)]
    pub label: Option<String>,
    #[serde(default)]
    pub step: Option<u64>,
    #[serde(default)]
    pub of: Option<u64>,
    #[serde(default)]
    pub detail: Option<String>,
    #[serde(default, skip_serializing)]
    pub holder: Option<u32>,
    /// What the work waits for, told by the host itself (0.205.0): the readings in the way, none of them when it can't say, or null
    /// when it does not wait.
    #[serde(default, skip_deserializing)]
    pub waiting: Option<Vec<crate::at_work::InTheWay>>,
}

/// Something that hears progress as it comes.
pub type Listener<'a> = &'a (dyn Fn(Progress) + Sync);

/// A line of a tool's standard error as progress, or None when it is the tool's own text.
pub fn parse_progress(line: &str) -> Option<Progress> {
    let line = line.trim();
    if !line.starts_with(PROGRESS_OPENING) {
        return None;
    }
    serde_json::from_str(line).ok()
}

/// What the window is told about the tools.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct KitStatus {
    pub kit_version: String,
    pub tools: usize,
    /// Where the kit came from (0.35.0): "environment", "build-folder" or "installed".
    pub source: String,
}

/// Where the kit and the Python that runs it are, and which way they were found.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Runtime {
    pub kit: PathBuf,
    pub python: String,
    pub source: &'static str,
}

/// The carried Python itself, inside the runtime folder: python.org's portable build on Windows, a relocatable one elsewhere (0.255.0).
pub(crate) fn own_python(runtime: &Path) -> PathBuf {
    let folder = runtime.join("python");
    if cfg!(windows) { folder.join("python.exe") } else { folder.join("bin").join("python3") }
}

/// The kit's folder, the Python to run it with, and which way they were found (0.35.0): named by the environment; else beside
/// the repository this program was built from, when it is on this PC (the owner's, unchanged), with the Python on the PATH; else
/// what the installer brought: its own portable Python and kit. Kept free of the environment, for its tests.
pub fn locate(
    env_kit: Option<PathBuf>,
    env_python: Option<String>,
    built: Option<PathBuf>,
    installed: Option<&Path>,
) -> Runtime {
    let (kit, source) = match (env_kit, built, installed) {
        (Some(kit), _, _) => (kit, "environment"),
        (None, Some(root), _) => (root.join("external").join("phobos-modkit").join("python"), "build-folder"),
        (None, None, Some(runtime)) if runtime.join("kit").join(PACKAGE).is_dir() => (runtime.join("kit"), "installed"),
        (None, None, _) => {
            (crate::repository_root().join("external").join("phobos-modkit").join("python"), "build-folder")
        }
    };
    let own_python = installed.map(own_python).filter(|path| path.is_file());
    let python = match (env_python, source, own_python) {
        (Some(python), _, _) => python,
        (None, "installed", Some(own)) => own.to_string_lossy().into_owned(),
        _ => DEFAULT_PYTHON.to_owned(),
    };
    Runtime { kit, python, source }
}

/// Where the kit and its Python are, on this PC, now.
pub fn runtime() -> Runtime {
    let built = crate::from_build_folder().then(crate::repository_root);
    locate(
        env::var_os(KIT_FOLDER_VARIABLE).map(PathBuf::from),
        env::var(PYTHON_VARIABLE).ok(),
        built,
        crate::installed().map(|installed| installed.runtime.as_path()),
    )
}

fn kit_folder() -> PathBuf {
    runtime().kit
}

fn python() -> String {
    runtime().python
}

/// Runs a kit command that prints an envelope, and returns it. The command's own exit code does not decide: a tool may
/// report a finding with exit 1 and still print its report, so only a missing or unreadable answer is a failure.
pub fn run(tool: &str, arguments: &[String]) -> Result<Value, Failure> {
    run_hearing(tool, arguments, None)
}

/// The kit run as a process for these arguments, as every request runs it: the pinned kit's Python, from the kit's folder, with no
/// bytecode written but the kit's own, in a folder of this program's (0.215.0, `ready::compiled`), UTF-8 throughout and no console.
/// Standard output and error are piped and standard input is closed; a kit
/// command that stays running (`serve`) pipes its input instead. Progress lines are asked for only when someone will hear them.
pub(crate) fn kit_command(arguments: &[String], progress: bool) -> Result<Command, Failure> {
    let folder = kit_folder();
    if !folder.join(PACKAGE).is_dir() {
        return Err(Failure::new(FailureCode::KitMissing, folder.display().to_string()));
    }
    let mut command = Command::new(python());
    if let Some(compiled) = ready::compiled() {
        // The kit writes its own there; what it starts is told below to write none.
        command.arg("-X").arg(format!("pycache_prefix={}", compiled.display()));
    }
    command
        .args(["-m", PACKAGE])
        .args(arguments)
        .current_dir(&folder)
        .env("PYTHONDONTWRITEBYTECODE", "1")
        .env("PYTHONIOENCODING", "utf-8")
        .env(GAMES_VARIABLE, env::join_paths(crate::game_tools::folders()).unwrap_or_default())
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    if progress {
        command.env(PROGRESS_VARIABLE, "1");
    } else {
        command.env_remove(PROGRESS_VARIABLE);
    }
    if !cfg!(windows) {
        // Windows' portable Python reads none of these; the one carried elsewhere would, and take a stranger's packages for its own.
        command.env("PYTHONNOUSERSITE", "1").env_remove("PYTHONPATH").env_remove("PYTHONHOME");
    }
    hide_console(&mut command);
    // Off Windows this is what lets `end_tree` end a helper of its own too (0.255.0).
    own_group(&mut command);
    Ok(command)
}

/// Why a kit process could not start: no Python, or anything else.
pub(crate) fn not_started(problem: std::io::Error) -> Failure {
    let code = if problem.kind() == ErrorKind::NotFound { FailureCode::PythonMissing } else { FailureCode::ToolFailed };
    Failure::new(code, problem.to_string())
}

/// Runs a kit command as `run` does, and passes each progress line it writes to the listener while it works. Standard output is
/// read on its own thread, so a tool that fills one pipe never waits on the other.
pub fn run_hearing(tool: &str, arguments: &[String], listener: Option<Listener>) -> Result<Value, Failure> {
    run_with_input(tool, arguments, listener, None)
}

/// Runs a kit command as `run_hearing` does, handing it `input` on its standard input (0.69.0: a Workshop page's text, which may
/// run to thousands of characters over many lines, so it never travels as an argument). Standard input is written on its own
/// thread and closed, so a tool that answers before reading it all never waits on the program.
pub fn run_with_input(
    tool: &str,
    arguments: &[String],
    listener: Option<Listener>,
    input: Option<&[u8]>,
) -> Result<Value, Failure> {
    let _working = Working::begin();
    let plugin = crate::plugin_tools::named(tool).map(|(plugin, _)| plugin.to_owned());
    let reads = plugin.is_some() || only_reads(arguments);
    let _changes = (!reads).then(Changes::begin);
    // A slow reading waits its turn (0.116.0, `lanes`); the page's bar says so meanwhile, and names what is in the way (0.205.0).
    // Held until the run has answered, or has gone on for so long that it lets another go.
    let (mut waited, mut tell) = (false, crate::watched::telling(listener));
    let waiting = HERE.wait();
    let _turn = crate::lanes::turn(|| {
        waited = true;
        tell();
    });
    drop(waiting);
    if let Some(hear) = listener.filter(|_| waited) {
        hear(Progress::default());
    }
    let what = name_of(tool, arguments);
    // One that only reads is ended as the program closes (0.142.1), when the person stops it, and when it will never answer (0.205.0).
    let reading = reads.then(|| crate::at_work::HERE.begin(what.clone(), plugin.clone(), crate::lanes::place()));
    // An installed plugin's command (0.134.0): its own program answers, held to what the person allowed. None takes input yet.
    if plugin.is_some() {
        return match input {
            None => crate::plugin_tools::run(tool, arguments, listener).map_err(|failure| {
                let stopped = reading.as_ref().is_some_and(crate::at_work::Reading::stopped);
                if stopped { Failure::new(FailureCode::Stopped, failure.detail) } else { failure }
            }),
            Some(_) => Err(Failure::refused(format!("{tool} is a plugin's, and takes no text"))),
        };
    }
    let timed = HERE.run(&what);
    // A reading is given a run begun beforehand, when one waits (0.215.0): from here on it is a run like any other.
    let beforehand = (reads && tool != MANIFEST && input.is_none()).then(|| ready::HERE.take(arguments)).flatten();
    let (child, tied) = if let Some(given) = beforehand {
        HERE.begun_ahead();
        (given.child, given.tied)
    } else {
        // Progress is asked of every reading, heard or not: one that talks is not stuck.
        let mut command = kit_command(arguments, listener.is_some() || reads)?;
        if input.is_some() {
            command.stdin(Stdio::piped());
        }
        (command.spawn().map_err(not_started)?, None)
    };
    let watch = reading.map(|reading| {
        let least =
            if tool == MANIFEST { watched::MANIFEST } else { *LEAST.read().unwrap_or_else(PoisonError::into_inner) };
        let limits = least.after(page_times::usual(&what));
        Watch { reading, what, limits, tied }
    });
    let ended = watched::follow(child, watch, listener, input.map(<[u8]>::to_vec))?;
    drop(timed);
    HERE.answered(ended.printed.len());
    match parse_envelope(&ended.printed, tool) {
        Err(_) if !ended.status.success() => {
            Err(Failure::new(FailureCode::ToolFailed, why_stopped(tool, &ended.said, ended.status, &ended.printed)))
        }
        answer => answer,
    }
}

/// How often the kit was told to do something that is not a reading, counted as it begins and as it ends (0.213.0).
static CHANGES: AtomicU64 = AtomicU64::new(0);

/// How many runs of the kit go on now, readings and all (0.246.0).
static WORKING: AtomicUsize = AtomicUsize::new(0);

/// How many runs of the kit, and of plugins' own tools, go on now.
pub fn working() -> usize {
    WORKING.load(Ordering::SeqCst)
}

struct Working;

impl Working {
    fn begin() -> Self {
        WORKING.fetch_add(1, Ordering::SeqCst);
        Self
    }
}

impl Drop for Working {
    fn drop(&mut self) {
        WORKING.fetch_sub(1, Ordering::SeqCst);
    }
}

/// A word for how things stand, as far as the kit's own changes go: a reading asked after one never joins a reading begun before it.
pub fn changes() -> u64 {
    CHANGES.load(Ordering::SeqCst)
}

struct Changes;

impl Changes {
    fn begin() -> Self {
        CHANGES.fetch_add(1, Ordering::SeqCst);
        Self
    }
}

impl Drop for Changes {
    fn drop(&mut self) {
        CHANGES.fetch_add(1, Ordering::SeqCst);
    }
}

/// How long a reading may go on, at the least (`watched::Limits`).
static LEAST: RwLock<Limits> = RwLock::new(watched::LEAST);

/// For tests, which cannot wait ten minutes.
#[doc(hidden)]
pub fn limit_readings(least: Limits) {
    *LEAST.write().unwrap_or_else(PoisonError::into_inner) = least;
}

/// A run as the page names it: the tool and its report, never its options, which hold folders.
fn name_of(tool: &str, arguments: &[String]) -> String {
    match arguments.get(1).filter(|word| !word.starts_with('-')) {
        Some(report) => format!("{tool} {report}"),
        None => tool.to_owned(),
    }
}

/// How much of what a silent tool printed instead of its answer is shown.
const MAX_PRINTED: usize = 400;

/// Why a tool stopped, never empty (0.137.1: a person saw an error with nothing under its technical details): what it said; else
/// which tool it was, how it ended, and the start of what it printed instead of an answer.
pub fn why_stopped(tool: &str, said: &str, status: ExitStatus, printed: &[u8]) -> String {
    if !said.trim().is_empty() {
        return said.to_owned();
    }
    let printed = String::from_utf8_lossy(printed);
    let printed = printed.trim();
    let start: String = printed.chars().take(MAX_PRINTED).collect();
    let instead = if start.is_empty() { "It printed nothing.".to_owned() } else { format!("It printed: {start}") };
    format!("{tool} gave no reason, and ended with {status}. {instead}")
}

/// Whether the kit did what it was asked: one rule for every answer. A tool that refuses says so with `ok: false` and its reason in
/// `refusal`; an answer without `ok` is a report, which succeeded.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Outcome {
    pub ok: bool,
    pub refusal: Option<String>,
}

impl Outcome {
    pub fn of(answer: &Value) -> Self {
        let data = &answer["data"];
        Self { ok: data["ok"] != Value::Bool(false), refusal: data["refusal"].as_str().map(str::to_owned) }
    }

    /// A refusal as a failure, for a reading the page cannot show without.
    pub fn required(answer: &Value) -> Result<(), Failure> {
        let outcome = Self::of(answer);
        if outcome.ok {
            Ok(())
        } else {
            Err(Failure::new(
                FailureCode::ToolFailed,
                outcome.refusal.unwrap_or_else(|| "the tool refused, and gave no reason".to_owned()),
            ))
        }
    }
}

/// What a page's tool answered, whole (0.26.0; in the core since 0.106.0): `available` is false when the game's tools offer no
/// such report, so the page says so in words.
#[derive(Debug, Clone, PartialEq, serde::Serialize)]
pub struct Answer {
    pub available: bool,
    pub ok: bool,
    pub refusal: Option<String>,
    pub report: Value,
    pub data: Value,
}

impl Answer {
    pub fn missing() -> Self {
        Self { available: false, ok: false, refusal: None, report: Value::Null, data: Value::Null }
    }

    pub fn of(answer: &Value) -> Self {
        let outcome = Outcome::of(answer);
        let refused = answer["data"]["ok"].as_bool() == Some(false);
        let refusal = outcome.refusal.or_else(|| answer["data"]["reason"].as_str().map(str::to_owned));
        Self {
            available: true,
            ok: outcome.ok && !refused,
            refusal,
            report: answer["report"].clone(),
            data: answer["data"].clone(),
        }
    }
}

const ALLOWED_EFFECTS: [&str; 2] = ["writes", "runs"];

/// The kit's manifest still says this report writes or runs (never owner-only, never one it does not have): checked before every
/// change the program makes for the owner. An empty `report` names a command's one unnamed report, as `cleanup` has (0.27.0).
pub fn allowed_by_manifest(manifest: &Value, command: &str, report: &str) -> Result<(), String> {
    let effect = effect_of(manifest, command, report)?;
    if ALLOWED_EFFECTS.contains(&effect.as_str()) {
        Ok(())
    } else {
        Err(format!("the tool kit says {command} {report} is {effect:?}, which this program does not run"))
    }
}

const OWNER_PRESS: &str = "owner-press";

/// The kit's manifest still says this report is the owner's to press (`owner-press`, phobos-modkit 1.98.0: the Workshop uploader):
/// checked before the program runs it, only on the owner's press and their yes in the window (0.69.0, `docs/publishing.md`).
/// `owner-only` is never run, and a report that came to mean anything else is refused.
pub fn allowed_on_press(manifest: &Value, command: &str, report: &str) -> Result<(), String> {
    let effect = effect_of(manifest, command, report)?;
    if effect == OWNER_PRESS {
        Ok(())
    } else {
        Err(format!("the tool kit says {command} {report} is {effect:?}, not one the owner presses"))
    }
}

/// The kit's manifest still says this report goes online and only reads (`reads-online`): checked before the program passes a
/// report the flag that takes it online (0.61.0, `docs/online.md`), so a report that came to write is never run as a reading.
pub fn reads_online(manifest: &Value, command: &str, report: &str) -> Result<(), String> {
    let effect = effect_of(manifest, command, report)?;
    if effect == "reads-online" {
        Ok(())
    } else {
        Err(format!("the tool kit says {command} {report} is {effect:?}, not a reading that goes online"))
    }
}

/// The kit's manifest still says this report only reads (`reads`): checked before the program runs a report by itself, with no
/// press (0.105.0, Home's look after a crash), so a report that came to write or go online is never run unasked.
pub fn reads_only(manifest: &Value, command: &str, report: &str) -> Result<(), String> {
    let effect = effect_of(manifest, command, report)?;
    if effect == "reads" {
        Ok(())
    } else {
        Err(format!("the tool kit says {command} {report} is {effect:?}, not a reading this program runs by itself"))
    }
}

/// A report's effect as the manifest gives it: the one place the checks above look it up (0.105.0). An empty `report` names a
/// command's one unnamed report.
fn effect_of(manifest: &Value, command: &str, report: &str) -> Result<String, String> {
    effect_in(manifest, command, report).ok_or_else(|| {
        crate::plugins::why_missing(manifest, command)
            .or_else(|| crate::game_tools::why_missing(command))
            .unwrap_or_else(|| format!("the tool kit has no {command} {report}"))
    })
}

fn effect_in(manifest: &Value, command: &str, report: &str) -> Option<String> {
    let named = |r: &Value| if report.is_empty() { r["name"].is_null() } else { r["name"].as_str() == Some(report) };
    manifest["data"]["commands"]
        .as_array()?
        .iter()
        .find(|c| c["name"].as_str() == Some(command))
        .and_then(|c| c["reports"].as_array())
        .and_then(|reports| reports.iter().find(|r| named(r)))
        .map(|r| r["effect"].as_str().unwrap_or_default().to_owned())
}

/// Whether the manifest says a run with these arguments only reads (0.142.1), so that ending it early costs nothing. What it doesn't
/// know counts as more than that, and so does anything told to write. **The manifest is read first when there is none yet**
/// (0.205.0): the readings begun in the first seconds, before it was in, were taken for ones that might write, so closing the program
/// left them running (22 Dec 2026).
fn only_reads(arguments: &[String]) -> bool {
    if arguments.first().is_some_and(|tool| tool == MANIFEST) {
        return true;
    }
    if let Some((_, manifest)) = kept_manifest().as_ref() {
        return reads_by(manifest, arguments);
    }
    whole_manifest().is_ok_and(|manifest| reads_by(&manifest, arguments))
}

/// Options that make a report write something: a run given one is never ended early.
const WRITING: [&str; 3] = ["--apply", "--write", "--out"];

fn reads_by(manifest: &Value, arguments: &[String]) -> bool {
    let Some((command, rest)) = arguments.split_first() else { return false };
    let report = rest.first().filter(|first| !first.starts_with('-')).map_or("", String::as_str);
    let effect = effect_in(manifest, command, report).or_else(|| effect_in(manifest, command, ""));
    effect.is_some_and(|effect| effect == "reads" || effect == "reads-online")
        && !rest.iter().any(|argument| WRITING.iter().any(|option| argument.starts_with(option)))
}

/// Where a game's tools offer a report a page needs, found by what it does (its surface), never by a tool's name (0.26.0).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Offered {
    /// The command to run.
    Tool(String),
    /// This game's tools have no such report: the page says so in words.
    Missing,
    /// The report is there but the manifest now gives it another effect than the page runs: refused, with the reason.
    Changed(String),
}

/// The kit command of this game whose `report` carries `surface`, checked to still have the effect the page expects; a report
/// that writes or runs is also checked by `allowed_by_manifest`. Pages that find a tool by surface go through this one place.
/// An empty `report` is a command with no reports of its own (0.35.0), as in `allowed_by_manifest`.
pub fn offered(manifest: &Value, game: &str, surface: &str, report: &str, effect: &str) -> Offered {
    let commands = manifest["data"]["commands"].as_array().map_or(&[][..], Vec::as_slice);
    let named = |r: &Value| if report.is_empty() { r["name"].is_null() } else { r["name"].as_str() == Some(report) };
    for command in commands.iter().filter(|c| c["game"].as_str() == Some(game)) {
        let reports = command["reports"].as_array().map_or(&[][..], Vec::as_slice);
        let Some(found) = reports.iter().find(|r| named(r) && r["surface"].as_str() == Some(surface)) else {
            continue;
        };
        let name = command["name"].as_str().unwrap_or_default().to_owned();
        let has = found["effect"].as_str().unwrap_or_default();
        if has != effect {
            return Offered::Changed(format!(
                "the tool kit now says {name} {report} is {has:?}, not what this page runs"
            ));
        }
        if effect != "reads"
            && let Err(reason) = allowed_by_manifest(manifest, &name, report)
        {
            return Offered::Changed(reason);
        }
        return Offered::Tool(name);
    }
    Offered::Missing
}

/// The kit's description of every command. Kept in memory (0.116.0) while the kit's files are as they were: asking the kit took
/// about half a second, and almost every press asked it first. A changed, added or removed file of the kit asks it again, so
/// every check still reads the manifest of the kit that will run. **The commands of plugins that are off are taken out** (0.133.0,
/// `plugins::without`), and **those of installed plugins that are on are added** (0.134.0, `Store::joined`), both looked at afresh
/// each time, so switching one off refuses its presses at once. A game's own tools that came in or went (0.137.0) ask it again too.
/// **One copy is shared** (0.246.0): a copy of its own for each of the hundred places that ask cost about 14 ms a time.
pub fn read_manifest() -> Result<Arc<Value>, Failure> {
    let whole = whole_manifest()?;
    let off = crate::plugins::off_now();
    let added = crate::plugin_store::Store::here().map(|store| store.added()).unwrap_or_default();
    Ok(shaped(&SHAPED, whole, &off, added))
}

/// The kit's list as it was last shaped by the plugins off and on.
struct Shaped {
    whole: Arc<Value>,
    off: Vec<String>,
    added: Vec<Value>,
    shared: Arc<Value>,
}

static SHAPED: Mutex<Option<Shaped>> = Mutex::new(None);

/// The list without what is off and with what was added: the last one again while the kit's own list and both are as they were.
fn shaped(
    last: &Mutex<Option<Shaped>>,
    whole: Arc<Value>,
    off: &[&crate::plugins::Plugin],
    added: Vec<Value>,
) -> Arc<Value> {
    if off.is_empty() && added.is_empty() {
        return whole;
    }
    let ids: Vec<String> = off.iter().map(|plugin| plugin.id.clone()).collect();
    let mut last = last.lock().unwrap_or_else(PoisonError::into_inner);
    if let Some(kept) = last.as_ref()
        && Arc::ptr_eq(&kept.whole, &whole)
        && kept.off == ids
        && kept.added == added
    {
        return kept.shared.clone();
    }
    let manifest = crate::plugins::without((*whole).clone(), off);
    let shared = Arc::new(crate::plugin_store::with_added(manifest, &added));
    *last = Some(Shaped { whole, off: ids, added, shared: shared.clone() });
    shared
}

/// A word for the kit in use: its files' fingerprint, and the folders games' own tools come from. None when it cannot be read.
pub fn made_by() -> Option<String> {
    kit_fingerprint(&kit_folder().join(PACKAGE))
        .map(|print| crate::changed::print((print, crate::game_tools::folders())))
}

/// The kit's manifest as it describes itself, every plugin's commands included.
fn whole_manifest() -> Result<Arc<Value>, Failure> {
    let runtime = runtime();
    let key = kit_fingerprint(&runtime.kit.join(PACKAGE)).map(|print| {
        format!("{}|{}|{print}|{:?}", runtime.kit.display(), runtime.python, crate::game_tools::folders())
    });
    let kept = || {
        kept_manifest().as_ref().filter(|(kept, _)| Some(kept) == key.as_ref()).map(|(_, manifest)| manifest.clone())
    };
    if let Some(manifest) = kept() {
        return Ok(manifest);
    }
    // One asks, and the others that need it meanwhile take its answer (0.205.0): a dozen readings begin as the program opens.
    let _asking = ASKING.lock().unwrap_or_else(PoisonError::into_inner);
    if let Some(manifest) = kept() {
        return Ok(manifest);
    }
    let arguments = [MANIFEST.to_owned(), "--json".to_owned()];
    let ask = || crate::lanes::within(crate::lanes::Lane::Free, || run(MANIFEST, &arguments));
    let manifest = Arc::new(match (&key, crate::installed()) {
        (Some(key), Some(installed)) => between_starts(
            &installed.data.join(KEPT_FILE),
            &start_key(key, &installed.version, &crate::game_tools::folders()),
            ask,
        )?,
        _ => ask()?,
    });
    if let Some(key) = key {
        *kept_manifest() = Some((key, manifest.clone()));
    }
    Ok(manifest)
}

/// Where the kit's list is kept between starts (0.246.0; phobos-rimworld's slice sp-s6.1): with the kept answers, which are no record.
const KEPT_FILE: &str = "answers/tools.json";
const KEPT_FORMAT: u64 = 1;

/// What the list kept between starts goes by: all that memory goes by, the files of the games' own tools, and this program's version.
fn start_key(key: &str, version: &str, folders: &[PathBuf]) -> String {
    let tools: Vec<_> = folders.iter().map(|folder| kit_fingerprint(folder)).collect();
    format!("{version}|{key}|{tools:?}")
}

/// The kit's list as the last start left it, while its key is the same; anything else, a file that will not read included, asks the
/// kit and keeps its answer. It decides which presses are allowed, so it holds the kit's own words and nothing else reads the file.
/// Asking took 1.0 to 3.4 s, and every other reading of a start waited behind it. A failure to keep it is only a slower next start.
fn between_starts(file: &Path, key: &str, ask: impl FnOnce() -> Result<Value, Failure>) -> Result<Value, Failure> {
    if let Ok(Some(mut kept)) = crate::prefs::read_json(file)
        && kept["format"].as_u64() == Some(KEPT_FORMAT)
        && kept["key"].as_str() == Some(key)
        && let Ok(manifest) = checked(kept["manifest"].take(), MANIFEST)
        && status_of(&manifest).is_ok()
    {
        return Ok(manifest);
    }
    let manifest = ask()?;
    let kept = serde_json::json!({ "format": KEPT_FORMAT, "key": key, "manifest": manifest });
    let _ = crate::prefs::write_json(file, &kept);
    Ok(manifest)
}

static ASKING: Mutex<()> = Mutex::new(());

fn kept_manifest() -> std::sync::MutexGuard<'static, Option<(String, Arc<Value>)>> {
    KEPT_MANIFEST.lock().unwrap_or_else(PoisonError::into_inner)
}

/// The manifest last read, with the fingerprint of the kit it came from.
static KEPT_MANIFEST: Mutex<Option<(String, Arc<Value>)>> = Mutex::new(None);

/// A fingerprint of the kit's Python files: how many, and each one's path, size and time, folded together. None when the folder
/// cannot be read, so the manifest is asked afresh.
pub fn kit_fingerprint(package: &Path) -> Option<String> {
    use std::collections::hash_map::DefaultHasher;
    use std::hash::{Hash, Hasher};
    let mut hasher = DefaultHasher::new();
    let mut count = 0usize;
    let mut folders = vec![package.to_path_buf()];
    while let Some(folder) = folders.pop() {
        let mut entries: Vec<_> = std::fs::read_dir(&folder).ok()?.filter_map(Result::ok).collect();
        entries.sort_by_key(std::fs::DirEntry::file_name);
        for entry in entries {
            let path = entry.path();
            let kind = entry.file_type().ok()?;
            if kind.is_dir() {
                if entry.file_name() != "__pycache__" {
                    folders.push(path);
                }
            } else if path.extension().is_some_and(|e| e == "py" || e == "json") {
                let info = entry.metadata().ok()?;
                path.hash(&mut hasher);
                info.len().hash(&mut hasher);
                info.modified().ok()?.hash(&mut hasher);
                count += 1;
            }
        }
    }
    Some(format!("{count}:{:016x}", hasher.finish()))
}

/// Reads the kit's manifest and says how many tools it holds.
pub fn read_status() -> Result<KitStatus, Failure> {
    status_of(&*read_manifest()?)
}

pub(crate) fn parse_envelope(stdout: &[u8], tool: &str) -> Result<Value, Failure> {
    let value: Value =
        serde_json::from_slice(stdout).map_err(|problem| Failure::new(FailureCode::Unreadable, problem.to_string()))?;
    checked(value, tool)
}

/// The envelope, when it is of the format this program knows and came from the tool that was asked.
fn checked(value: Value, tool: &str) -> Result<Value, Failure> {
    let unreadable = |detail: &str| Failure::new(FailureCode::Unreadable, detail);
    if value["envelope"].as_u64() != Some(ENVELOPE_FORMAT) {
        return Err(unreadable("the envelope's format is not one this program knows"));
    }
    if value["tool"].as_str() != Some(tool) {
        return Err(unreadable("the answer came from a different tool"));
    }
    Ok(value)
}

fn status_of(value: &Value) -> Result<KitStatus, Failure> {
    let unreadable = |detail: &str| Failure::new(FailureCode::Unreadable, detail);
    let kit_version = value["kit_version"].as_str().ok_or_else(|| unreadable("the answer names no kit version"))?;
    let commands = value["data"]["commands"].as_array().ok_or_else(|| unreadable("the answer lists no commands"))?;
    let tools = commands.iter().filter(|command| command["plugin"].is_null()).count();
    Ok(KitStatus { kit_version: kit_version.to_owned(), tools, source: runtime().source.to_owned() })
}

#[cfg(test)]
#[path = "tests/kit.rs"]
mod tests;
