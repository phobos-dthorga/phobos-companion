//! The one way to the tools: run the pinned phobos-modkit as a process and read its JSON envelope.

use crate::failure::{Failure, FailureCode};
use crate::process::hide_console;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::env;
use std::io::{BufRead, BufReader, ErrorKind, Read};
use std::path::{Path, PathBuf};
use std::process::{Command, ExitStatus, Stdio};
use std::thread;

const ENVELOPE_FORMAT: u64 = 1;
const KIT_FOLDER_VARIABLE: &str = "PHOBOS_COMPANION_KIT";
const PYTHON_VARIABLE: &str = "PHOBOS_COMPANION_PYTHON";
const DEFAULT_PYTHON: &str = "python";
const PACKAGE: &str = "phobos_modkit";
const MANIFEST: &str = "manifest";
/// The kit's own words for the folders of games' tools it came without (phobos-modkit 1.169.0, `game_packages.py`).
const GAMES_VARIABLE: &str = "PHOBOS_MODKIT_GAMES";
pub(crate) const PROGRESS_VARIABLE: &str = "PHOBOS_MODKIT_PROGRESS";
const PROGRESS_OPENING: &str = "{\"progress\":";
/// What a waiting reading's bar says, as the kit's own progress lines do (in the kit's words, not the window's).
const WAITING_LABEL: &str = "Waiting for other readings to finish";

/// One progress line from a working tool (phobos-modkit `docs/manifest.md`, Progress): what it is doing now, how far along when
/// it can count, and a line of the work's own output.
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
    let own_python = installed.map(|runtime| runtime.join("python").join("python.exe")).filter(|path| path.is_file());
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
/// bytecode written, UTF-8 throughout and no console. Standard output and error are piped and standard input is closed; a kit
/// command that stays running (`serve`) pipes its input instead. Progress lines are asked for only when someone will hear them.
pub(crate) fn kit_command(arguments: &[String], progress: bool) -> Result<Command, Failure> {
    let folder = kit_folder();
    if !folder.join(PACKAGE).is_dir() {
        return Err(Failure::new(FailureCode::KitMissing, folder.display().to_string()));
    }
    let mut command = Command::new(python());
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
    hide_console(&mut command);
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
    // A slow reading waits its turn (0.116.0, `lanes`); the page's bar says so meanwhile. Held until the run has answered.
    let _turn = crate::lanes::turn(|| {
        if let Some(hear) = listener {
            hear(Progress { label: Some(WAITING_LABEL.to_owned()), ..Progress::default() });
        }
    });
    // An installed plugin's command (0.134.0): its own program answers, held to what the person allowed. None takes input yet.
    if crate::plugin_tools::named(tool).is_some() {
        return match input {
            None => crate::plugin_tools::run(tool, arguments, listener),
            Some(_) => Err(Failure::refused(format!("{tool} is a plugin's, and takes no text"))),
        };
    }
    let mut command = kit_command(arguments, listener.is_some())?;
    if input.is_some() {
        command.stdin(Stdio::piped());
    }
    let mut child = command.spawn().map_err(not_started)?;
    // One that only reads is ended as the program closes (0.142.1). Let go of before the process is, as it is the later one here.
    let _at_work = only_reads(arguments).then(|| crate::at_work::HERE.begin(child.id()));
    let writer = match (input, child.stdin.take()) {
        (Some(bytes), Some(mut stdin)) => {
            let bytes = bytes.to_vec();
            Some(thread::spawn(move || {
                use std::io::Write;
                let _ = stdin.write_all(&bytes);
            }))
        }
        _ => None,
    };
    let failed = |problem: std::io::Error| Failure::new(FailureCode::ToolFailed, problem.to_string());
    let mut stdout = child.stdout.take().expect("standard output was piped");
    let stderr = child.stderr.take().expect("standard error was piped");
    let answer = thread::spawn(move || {
        let mut bytes = Vec::new();
        stdout.read_to_end(&mut bytes).map(|_| bytes)
    });
    let mut said = String::new();
    let mut reader = BufReader::new(stderr);
    let mut raw = Vec::new();
    while reader.read_until(b'\n', &mut raw).map_err(failed)? > 0 {
        let line = String::from_utf8_lossy(&raw);
        match (parse_progress(&line), listener) {
            (Some(progress), Some(hear)) => hear(progress),
            (Some(_), None) => {}
            (None, _) => said.push_str(&line),
        }
        raw.clear();
    }
    let status = child.wait().map_err(failed)?;
    if let Some(writer) = writer {
        let _ = writer.join();
    }
    let bytes = answer.join().map_err(|_| Failure::new(FailureCode::ToolFailed, "the answer could not be read"))?;
    let bytes = bytes.map_err(failed)?;
    match parse_envelope(&bytes, tool) {
        Err(_) if !status.success() => {
            Err(Failure::new(FailureCode::ToolFailed, why_stopped(tool, &said, status, &bytes)))
        }
        answer => answer,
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

/// Whether the manifest last read says a run with these arguments only reads (0.142.1), so that ending it early costs nothing. What it
/// doesn't know counts as more than that, and so does anything told to apply what it found.
fn only_reads(arguments: &[String]) -> bool {
    let kept = KEPT_MANIFEST.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
    arguments.first().is_some_and(|tool| tool == MANIFEST)
        || kept.as_ref().is_some_and(|(_, manifest)| reads_by(manifest, arguments))
}

fn reads_by(manifest: &Value, arguments: &[String]) -> bool {
    let Some((command, rest)) = arguments.split_first() else { return false };
    let report = rest.first().filter(|first| !first.starts_with('-')).map_or("", String::as_str);
    let effect = effect_in(manifest, command, report).or_else(|| effect_in(manifest, command, ""));
    effect.is_some_and(|effect| effect == "reads" || effect == "reads-online")
        && !rest.iter().any(|argument| argument.starts_with("--apply"))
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
pub fn read_manifest() -> Result<Value, Failure> {
    let manifest = crate::plugins::without(whole_manifest()?, &crate::plugins::off_now());
    Ok(match crate::plugin_store::Store::here() {
        Some(store) => store.joined(manifest),
        None => manifest,
    })
}

/// The kit's manifest as it describes itself, every plugin's commands included.
fn whole_manifest() -> Result<Value, Failure> {
    let runtime = runtime();
    let key = kit_fingerprint(&runtime.kit.join(PACKAGE)).map(|print| {
        format!("{}|{}|{print}|{:?}", runtime.kit.display(), runtime.python, crate::game_tools::folders())
    });
    if let Some(key) = &key
        && let Some((kept_key, manifest)) =
            KEPT_MANIFEST.lock().unwrap_or_else(std::sync::PoisonError::into_inner).as_ref()
        && kept_key == key
    {
        return Ok(manifest.clone());
    }
    let arguments = [MANIFEST.to_owned(), "--json".to_owned()];
    let manifest = crate::lanes::within(crate::lanes::Lane::Free, || run(MANIFEST, &arguments))?;
    if let Some(key) = key {
        *KEPT_MANIFEST.lock().unwrap_or_else(std::sync::PoisonError::into_inner) = Some((key, manifest.clone()));
    }
    Ok(manifest)
}

/// The manifest last read, with the fingerprint of the kit it came from.
static KEPT_MANIFEST: std::sync::Mutex<Option<(String, Value)>> = std::sync::Mutex::new(None);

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
    status_of(&read_manifest()?)
}

pub(crate) fn parse_envelope(stdout: &[u8], tool: &str) -> Result<Value, Failure> {
    let unreadable = |detail: &str| Failure::new(FailureCode::Unreadable, detail);
    let value: Value = serde_json::from_slice(stdout).map_err(|problem| unreadable(&problem.to_string()))?;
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
