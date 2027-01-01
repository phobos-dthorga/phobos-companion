//! Open in your editor (0.147.0; the owner, 5 Dec 2026, by card: "a button and key everywhere Companion shows a file and line";
//! phobos-modkit `docs/editors.md`). The editors are data, `config/editors.json`: how each is found on Windows, Linux and macOS,
//! and the arguments that open a file at a line. This finds which are on this computer, keeps the person's choice, and opens a file
//! of a listed repository in the editor chosen, or the first found until one is chosen.
//!
//! What it checks: the file must be a plain relative path inside one of the games list's repositories, and still be inside it once
//! every link is followed; the line and column are counted from 1 and of a sane size. **The editor is started directly with its
//! arguments, never through a shell**: on Windows only a `.exe` is ever started, since Windows would run a `.cmd` launcher through
//! its command prompt. The system's own choice opens only the text kinds the table names, so a press can never run a file.

use crate::checks;
use crate::failure::{Failure, FailureCode};
use crate::games;
use crate::prefs;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::ffi::OsStr;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::OnceLock;

const TABLE: &str = include_str!("../../../config/editors.json");
const VERSION: u64 = 1;
/// The person's choice, in the program's own folder.
pub const CHOICE_FILE: &str = "editor.json";
const CHOICE_KEY: &str = "editor";
/// The largest line and column a request may name (agent default: far beyond any source file).
pub const MAX_LINE: u32 = 10_000_000;
pub const MAX_COLUMN: u32 = 100_000;
/// How long Visual Studio's own finder may take before it is not waited for.
const VSWHERE_WAIT: std::time::Duration = std::time::Duration::from_secs(10);

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TableFile {
    version: u64,
    text_kinds: Vec<String>,
    editors: Vec<Editor>,
}

/// One editor's row.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Editor {
    pub id: String,
    pub label: String,
    /// Whether its arguments take it to the line; Visual Studio's and the system's do not.
    pub goes_to_line: bool,
    #[serde(default)]
    pub system: bool,
    pub args: Vec<String>,
    #[serde(default)]
    windows: Option<Finding>,
    #[serde(default)]
    linux: Option<Finding>,
    #[serde(default)]
    macos: Option<Finding>,
    /// How the D'thorga add-on is put into it (0.151.0, `editor_addons`), for an editor that takes one.
    #[serde(default)]
    pub addon: Option<Addon>,
    /// How it takes words for a session's panel of its own (0.225.0, `session_panel`), for an editor that has one.
    #[serde(default)]
    pub session: Option<SessionPanel>,
}

/// A session's panel inside an editor: the link that opens it with words in its box, how the editor's own program is handed that
/// link, and on each operating system the file that says the panel is installed (`%NAME%` and `*` as in `programs`).
#[derive(Debug, Clone, Deserialize)]
pub struct SessionPanel {
    pub name: String,
    /// The link up to the words, which are put after it, encoded.
    pub link: String,
    /// The link up to the ID of a session that is there already, which opens it with nothing in its box (0.251.0). None: it cannot.
    #[serde(default)]
    pub resume: Option<String>,
    pub args: Vec<String>,
    /// What brings the window of a folder to the front, or opens it (0.244.0): the link itself names no folder. None: it cannot.
    #[serde(default)]
    pub folder: Vec<String>,
    #[serde(default)]
    windows: Option<String>,
    #[serde(default)]
    linux: Option<String>,
    #[serde(default)]
    macos: Option<String>,
}

impl SessionPanel {
    /// The file that says it is installed, on the operating system this runs on.
    pub fn here(&self) -> Option<&str> {
        if cfg!(windows) {
            self.windows.as_deref()
        } else if cfg!(target_os = "macos") {
            self.macos.as_deref()
        } else {
            self.linux.as_deref()
        }
    }
}

/// How an editor takes the D'thorga add-on: which of the carried add-ons it takes (`kind`, as the kit's `editors.json` names
/// them), and on each operating system the program that installs it and its arguments.
#[derive(Debug, Clone, Deserialize)]
pub struct Addon {
    pub kind: String,
    #[serde(default)]
    pub windows: Option<AddonInstall>,
    #[serde(default)]
    pub linux: Option<AddonInstall>,
    #[serde(default)]
    pub macos: Option<AddonInstall>,
}

/// One operating system's way of installing an add-on. `program` is relative to the editor's own program's folder (none: the
/// editor's program itself); `beside` are files relative to that folder, a folder's name holding one `*`, the first found taking
/// `{beside}` in `args`; `{file}` is the add-on's whole path. `installed` is where the editor keeps the add-on's `package.json`,
/// with `%NAME%` and `*` as in `programs`. `waits`: whether the program does its work and ends (an editor's command line), or opens
/// a window of its own the person answers (Visual Studio's installer).
#[derive(Debug, Clone, Deserialize)]
pub struct AddonInstall {
    #[serde(default)]
    pub program: Option<String>,
    #[serde(default)]
    pub env: std::collections::BTreeMap<String, String>,
    #[serde(default)]
    pub beside: Vec<String>,
    pub args: Vec<String>,
    #[serde(default)]
    pub installed: Option<String>,
    #[serde(default = "waits")]
    pub waits: bool,
}

fn waits() -> bool {
    true
}

impl Addon {
    /// Its way of installing on the operating system this runs on.
    pub fn here(&self) -> Option<&AddonInstall> {
        if cfg!(windows) {
            self.windows.as_ref()
        } else if cfg!(target_os = "macos") {
            self.macos.as_ref()
        } else {
            self.linux.as_ref()
        }
    }
}

/// How an editor is found on one operating system.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct Finding {
    #[serde(default)]
    pub programs: Vec<String>,
    #[serde(default)]
    pub path: Vec<OnPath>,
    #[serde(default)]
    pub vswhere: Option<VsWhere>,
}

/// A name on the search path, and the program a launcher of that name starts, from the launcher's folder.
#[derive(Debug, Clone, Deserialize)]
pub struct OnPath {
    pub name: String,
    #[serde(default)]
    pub program: Option<String>,
}

/// Microsoft's own finder for Visual Studio, which names the newest one installed.
#[derive(Debug, Clone, Deserialize)]
pub struct VsWhere {
    pub program: String,
    pub args: Vec<String>,
}

struct Table {
    text_kinds: Vec<String>,
    editors: Vec<Editor>,
}

fn table() -> &'static Table {
    static READ: OnceLock<Table> = OnceLock::new();
    READ.get_or_init(|| {
        let file: TableFile = serde_json::from_str(TABLE).expect("config/editors.json is not readable");
        assert_eq!(file.version, VERSION, "config/editors.json is of another version");
        Table { text_kinds: file.text_kinds, editors: file.editors }
    })
}

/// Every editor the table knows, in its order.
pub fn editors() -> &'static [Editor] {
    &table().editors
}

/// The text kinds the system's own choice may open.
pub fn text_kinds() -> &'static [String] {
    &table().text_kinds
}

impl Editor {
    /// Its finding for the operating system this runs on.
    pub fn here(&self) -> Option<&Finding> {
        if cfg!(windows) {
            self.windows.as_ref()
        } else if cfg!(target_os = "macos") {
            self.macos.as_ref()
        } else {
            self.linux.as_ref()
        }
    }
}

/// What the finder may ask of this computer: kept apart so the tests can stand in for it.
pub struct Computer<'a> {
    pub variable: &'a dyn Fn(&str) -> Option<String>,
    pub search_path: Option<&'a OsStr>,
    pub windows: bool,
    pub vswhere: &'a dyn Fn(&Path, &[String]) -> Option<String>,
}

/// The text with each `%NAME%` replaced by that environment variable; None when one is not set.
pub fn expand(text: &str, variable: &dyn Fn(&str) -> Option<String>) -> Option<String> {
    let mut out = String::new();
    let mut rest = text;
    while let Some(start) = rest.find('%') {
        out.push_str(&rest[..start]);
        let after = &rest[start + 1..];
        let end = after.find('%')?;
        let name = &after[..end];
        let value = variable(name).filter(|value| !value.is_empty())?;
        out.push_str(&value);
        rest = &after[end + 1..];
    }
    out.push_str(rest);
    Some(out)
}

/// The files a path names, where one folder's name may hold one `*` for a version: newest name first.
pub fn matching(pattern: &Path) -> Vec<PathBuf> {
    let mut found = vec![PathBuf::new()];
    for part in pattern.components() {
        let text = part.as_os_str().to_string_lossy();
        let Some((before, after)) = text.split_once('*') else {
            found = found.into_iter().map(|path| path.join(part)).collect();
            continue;
        };
        let mut next = Vec::new();
        for folder in &found {
            let Ok(entries) = fs::read_dir(folder) else { continue };
            let mut names: Vec<String> = entries
                .flatten()
                .map(|entry| entry.file_name().to_string_lossy().into_owned())
                .filter(|name| {
                    name.len() >= before.len() + after.len() && name.starts_with(before) && name.ends_with(after)
                })
                .collect();
            names.sort_by(|a, b| b.cmp(a));
            next.extend(names.into_iter().map(|name| folder.join(name)));
        }
        found = next;
    }
    found.into_iter().filter(|path| path.is_file()).collect()
}

/// Whether a program may be started on this system: on Windows only a `.exe`, never a launcher the command prompt would run.
pub(crate) fn startable(path: &Path, windows: bool) -> bool {
    path.is_file()
        && (!windows || path.extension().and_then(OsStr::to_str).is_some_and(|e| e.eq_ignore_ascii_case("exe")))
}

/// Where an editor's program is on this computer, by its row: whole paths first, then the search path, then Visual Studio's own
/// finder. None when it is not here.
pub fn find(finding: &Finding, computer: &Computer) -> Option<PathBuf> {
    for program in &finding.programs {
        let Some(text) = expand(program, computer.variable) else { continue };
        if let Some(found) = matching(Path::new(&text)).into_iter().find(|p| startable(p, computer.windows)) {
            return Some(found);
        }
    }
    for named in &finding.path {
        let Some(search) = computer.search_path else { break };
        for folder in std::env::split_paths(search) {
            let launcher = folder.join(&named.name);
            if !launcher.is_file() {
                continue;
            }
            let program = match &named.program {
                Some(relative) => normalised(&folder.join(relative.replace('\\', std::path::MAIN_SEPARATOR_STR))),
                None => launcher,
            };
            if startable(&program, computer.windows) {
                return Some(program);
            }
        }
    }
    if let Some(vswhere) = &finding.vswhere {
        let program = PathBuf::from(expand(&vswhere.program, computer.variable)?);
        if program.is_file() {
            let answer = (computer.vswhere)(&program, &vswhere.args)?;
            return answer
                .lines()
                .map(|line| PathBuf::from(line.trim()))
                .find(|path| !path.as_os_str().is_empty() && startable(path, computer.windows));
        }
    }
    None
}

/// A path with its `..` steps taken, without asking the disk.
fn normalised(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for part in path.components() {
        match part {
            std::path::Component::ParentDir => {
                out.pop();
            }
            std::path::Component::CurDir => {}
            other => out.push(other),
        }
    }
    out
}

/// This computer, as it is.
pub(crate) fn this_computer<R>(work: impl FnOnce(&Computer) -> R) -> R {
    let variable = |name: &str| std::env::var(name).ok();
    let search = std::env::var_os("PATH");
    let computer =
        Computer { variable: &variable, search_path: search.as_deref(), windows: cfg!(windows), vswhere: &run_vswhere };
    work(&computer)
}

/// Runs Visual Studio's finder, with no console, and its answer; None when it fails or takes too long.
fn run_vswhere(program: &Path, args: &[String]) -> Option<String> {
    let mut command = Command::new(program);
    command.args(args).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null());
    crate::process::hide_console(&mut command);
    let mut child = command.spawn().ok()?;
    let started = std::time::Instant::now();
    loop {
        match child.try_wait() {
            Ok(Some(_)) => break,
            Ok(None) if started.elapsed() < VSWHERE_WAIT => std::thread::sleep(std::time::Duration::from_millis(50)),
            _ => {
                let _ = child.kill();
                let _ = child.wait();
                return None;
            }
        }
    }
    let output = child.wait_with_output().ok()?;
    Some(String::from_utf8_lossy(&output.stdout).into_owned())
}

/// The arguments that open a file at a line: each of the row's, with `{file}`, `{line}` and `{column}` put in. Each stays one
/// argument, so a file's name can never become an option of the editor's.
pub fn arguments(template: &[String], file: &Path, line: u32, column: u32) -> Vec<String> {
    let file = file.to_string_lossy();
    template
        .iter()
        .map(|part| {
            part.replace("{line}", &line.to_string()).replace("{column}", &column.to_string()).replace("{file}", &file)
        })
        .collect()
}

/// A path as people and editors write it: without the `\\?\` Windows puts before a path it has resolved.
pub fn plain(path: PathBuf) -> PathBuf {
    let text = path.to_string_lossy();
    if let Some(rest) = text.strip_prefix(r"\\?\UNC\") {
        return PathBuf::from(format!(r"\\{rest}"));
    }
    if let Some(rest) = text.strip_prefix(r"\\?\") {
        return PathBuf::from(rest);
    }
    path
}

/// The file a request names, as a whole path, when it is a file inside the repository's folder once every link is followed;
/// refused in words otherwise.
pub fn inside(root: &Path, relative: &str) -> Result<PathBuf, Failure> {
    if !checks::repository_file(relative) {
        return Err(Failure::refused(format!("{relative:?} is not a file's path in a repository")));
    }
    let gone = |problem: std::io::Error| {
        Failure::refused(format!("{relative} is not on this computer as it stands: {problem}"))
    };
    let root = fs::canonicalize(root).map_err(|problem| Failure::refused(format!("{}: {problem}", root.display())))?;
    let file = fs::canonicalize(root.join(relative)).map_err(gone)?;
    if !file.starts_with(&root) {
        return Err(Failure::refused(format!("{relative} leads outside the repository, so it is not opened")));
    }
    if !file.is_file() {
        return Err(Failure::refused(format!("{relative} is not a file")));
    }
    Ok(plain(file))
}

/// One editor in the list Settings shows: whether it is on this computer, and where.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Row {
    pub id: String,
    pub label: String,
    pub found: Option<String>,
    pub goes_to_line: bool,
    pub system: bool,
}

/// Every editor and which is used.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub editors: Vec<Row>,
    /// The person's choice, or None until they choose.
    pub chosen: Option<String>,
    /// The one a press uses now: the choice when it is here, else the first found.
    pub in_use: Option<String>,
}

/// The person's choice, when it is one the table knows.
pub fn chosen(data: &Path) -> Option<String> {
    let value = prefs::read_json(&data.join(CHOICE_FILE)).ok().flatten()?;
    let id = value[CHOICE_KEY].as_str()?;
    editors().iter().any(|editor| editor.id == id).then(|| id.to_owned())
}

/// Where one editor is on this computer; the system's own choice is always here.
pub fn located(editor: &Editor, computer: &Computer) -> Option<PathBuf> {
    if editor.system {
        return Some(PathBuf::new());
    }
    find(editor.here()?, computer)
}

/// The editor a press uses: the choice when it is here, else the first in the table that is.
pub fn in_use(chosen: Option<&str>, computer: &Computer) -> Option<(&'static Editor, PathBuf)> {
    let pick = |editor: &'static Editor| located(editor, computer).map(|found| (editor, found));
    if let Some(found) = chosen.and_then(|id| editors().iter().find(|e| e.id == id)).and_then(pick) {
        return Some(found);
    }
    editors().iter().find_map(pick)
}

/// Every editor, whether each is here, the choice and the one in use.
pub fn status(data: &Path) -> Status {
    let chosen = chosen(data);
    this_computer(|computer| status_on(chosen, computer))
}

pub fn status_on(chosen: Option<String>, computer: &Computer) -> Status {
    let editors: Vec<Row> = editors()
        .iter()
        .filter(|editor| editor.system || editor.here().is_some())
        .map(|editor| Row {
            id: editor.id.clone(),
            label: editor.label.clone(),
            found: located(editor, computer).map(|path| path.to_string_lossy().into_owned()),
            goes_to_line: editor.goes_to_line,
            system: editor.system,
        })
        .collect();
    let here = |id: &str| editors.iter().any(|row| row.id == id && row.found.is_some());
    let in_use = chosen
        .as_deref()
        .filter(|id| here(id))
        .map(str::to_owned)
        .or_else(|| editors.iter().find(|row| row.found.is_some()).map(|row| row.id.clone()));
    Status { editors, chosen, in_use }
}

/// Keeps the person's choice (None: the first found), written whole, and the list as it now stands.
pub fn choose(data: &Path, id: Option<&str>) -> Result<Status, Failure> {
    if let Some(id) = id
        && !editors().iter().any(|editor| editor.id == id)
    {
        return Err(Failure::refused(format!("{id:?} is not an editor this program knows")));
    }
    prefs::write_json(&data.join(CHOICE_FILE), &json!({"version": 1, CHOICE_KEY: id}))?;
    Ok(status(data))
}

/// What a press did.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Opened {
    pub editor: String,
    pub label: String,
    /// Whether the editor was sent to the line, or only opened the file.
    pub at_line: bool,
    pub line: u32,
}

/// Whether the system's own choice may open this file: only a text kind the table names, never one that could run.
pub fn system_may_open(file: &Path) -> bool {
    let kind = file.extension().and_then(OsStr::to_str).map(str::to_ascii_lowercase).unwrap_or_default();
    text_kinds().contains(&kind)
}

/// Opens a file of one of the game's repositories at a line, in the editor in use.
pub fn open(data: &Path, game: &str, repository: &str, file: &str, line: u32, column: u32) -> Result<Opened, Failure> {
    if !crate::plugins::is_on(crate::editor_addons::PLUGIN) {
        return Err(Failure::refused("Code editors is off in Settings, Plugins"));
    }
    if !(1..=MAX_LINE).contains(&line) || !(1..=MAX_COLUMN).contains(&column) {
        return Err(Failure::refused("a line and a column are counted from 1"));
    }
    let root = games::repository_to_read(game, repository)?.path;
    let whole = inside(&root, file)?;
    let chosen = chosen(data);
    let (editor, program) = this_computer(|computer| in_use(chosen.as_deref(), computer))
        .ok_or_else(|| Failure::refused("no editor this program knows is on this computer: choose one in Settings"))?;
    if editor.system {
        if !system_may_open(&whole) {
            return Err(Failure::refused(format!(
                "{file} is not a kind of text file, so your system's own choice does not open it: it could be a program"
            )));
        }
        crate::process::open_address(&whole.to_string_lossy())
            .map_err(|problem| Failure::new(FailureCode::ToolFailed, problem.to_string()))?;
    } else {
        start(&program, &arguments(&editor.args, &whole, line, column), &root)?;
    }
    Ok(Opened { editor: editor.id.clone(), label: editor.label.clone(), at_line: editor.goes_to_line, line })
}

/// Starts the editor as its own program, from the repository's folder, with nothing of this program's held open, and lets it go.
pub(crate) fn start(program: &Path, args: &[String], folder: &Path) -> Result<(), Failure> {
    let mut child = spawned(program, args, folder)?;
    // Waited for on a thread of its own, so it never lingers as a finished process the system still keeps.
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    Ok(())
}

/// The same, and waits for it to end, no longer than `most`: an editor that runs already is handed the arguments by a second start of its
/// program, which ends once it has them. The first start is the editor itself, and goes on.
pub(crate) fn start_and_wait(
    program: &Path,
    args: &[String],
    folder: &Path,
    most: std::time::Duration,
) -> Result<(), Failure> {
    let mut child = spawned(program, args, folder)?;
    let (ended, wait) = std::sync::mpsc::channel();
    std::thread::spawn(move || {
        let _ = child.wait();
        let _ = ended.send(());
    });
    let _ = wait.recv_timeout(most);
    Ok(())
}

fn spawned(program: &Path, args: &[String], folder: &Path) -> Result<std::process::Child, Failure> {
    let mut command = Command::new(program);
    command.args(args).current_dir(folder).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    // Started from VS Code's own terminal, this program would hand it on, and VS Code's program would then run as Node.
    command.env_remove("ELECTRON_RUN_AS_NODE");
    crate::process::hide_console(&mut command);
    command
        .spawn()
        .map_err(|problem| Failure::new(FailureCode::ToolFailed, format!("{}: {problem}", program.display())))
}

#[cfg(test)]
#[path = "tests/editors.rs"]
mod tests;
