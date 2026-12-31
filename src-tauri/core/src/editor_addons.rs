//! The D'thorga add-ons for code editors, ready to install (0.151.0; the owner, 6 Dec 2026: "put pygls into the installer", and
//! "package it as a ready-to-go, installable thingy"; phobos-modkit `docs/editors.md`, "Ready to install").
//!
//! The installer carries, in its runtime, the language server's Python packages (`site/`, from the kit's `lsp runtime`) and both
//! add-ons with the kit's list of them (`editors/editors.json`: each file's editor kind, version, sha256 and size). This module:
//!
//! - tells the add-ons where this program's own Python and kit are (`editors/runtime.json` in this program's folder), so an add-on
//!   on a PC with no Python of its own still starts the server; written by itself at the start, only while the Code editors plugin
//!   is on, and only when what it says has changed;
//! - lists each editor that takes an add-on (a row's `addon` in `config/editors.json`), whether it is here, and which version of the
//!   add-on it has, read from the editor's own folder;
//! - installs one, **only on the person's press**: the file the kit's list names, checked by its sha256 first, handed to the
//!   editor's own installing program as one argument, never through a shell, and on Windows only a `.exe`.

use crate::editors::{self, Addon, AddonInstall, Computer, Editor};
use crate::failure::{Failure, FailureCode};
use crate::plugin_file::sha256;
use crate::prefs;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

/// The kit's list of the add-ons it built, in the runtime's `editors` folder.
pub const LIST: &str = "editors.json";
/// The runtime's folders: the add-ons, and the language server's Python packages.
pub const ADDONS_FOLDER: &str = "editors";
pub const SITE_FOLDER: &str = "site";
/// What this program tells the add-ons, in its own `editors` folder (phobos-modkit 1.198.0 reads it).
pub const RUNTIME_FILE: &str = "runtime.json";
const RUNTIME_VERSION: u64 = 1;
/// The plugin these belong to (`config/plugins.json`).
pub const PLUGIN: &str = "code-editors";
/// How long an editor's command line may take to install one before it is stopped (agent default).
const INSTALL_WAIT: Duration = Duration::from_secs(120);
/// The most of an add-on file read to check it: the add-ons are about 1 MB.
const MAX_BYTES: u64 = 64 * 1024 * 1024;

#[derive(Debug, Clone, Deserialize)]
struct CarriedList {
    version: u64,
    addons: Vec<Carried>,
}

/// One add-on the installer carries, as the kit's list names it.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize, Serialize)]
pub struct Carried {
    /// The kind of editor it is for (`vscode`, `visualstudio`).
    pub editor: String,
    pub label: String,
    pub file: String,
    pub version: String,
    pub sha256: String,
    pub bytes: u64,
}

/// The add-ons the runtime carries; none where there is no installed runtime (a developer's build) or the list is unreadable.
pub fn carried(runtime: &Path) -> Vec<Carried> {
    let Ok(text) = fs::read_to_string(runtime.join(ADDONS_FOLDER).join(LIST)) else { return Vec::new() };
    match serde_json::from_str::<CarriedList>(&text) {
        Ok(list) if list.version == 1 => list.addons.into_iter().filter(|addon| plain_name(&addon.file)).collect(),
        _ => Vec::new(),
    }
}

/// A file's name with nothing that could reach another folder.
fn plain_name(name: &str) -> bool {
    !name.is_empty() && !name.contains(['/', '\\', ':']) && name != "." && name != ".."
}

/// Whether the runtime carries the language server's Python packages.
pub fn carries_python(runtime: &Path) -> bool {
    runtime.join(SITE_FOLDER).join("pygls").is_dir() && own_python(runtime).is_file()
}

fn own_python(runtime: &Path) -> PathBuf {
    if cfg!(windows) {
        runtime.join("python").join("python.exe")
    } else {
        runtime.join("python").join("bin").join("python3")
    }
}

/// What the add-ons are told: this program's own Python and kit, written plainly ([`editors::plain`]), and its version.
pub fn runtime_said(runtime: &Path, version: &str) -> serde_json::Value {
    json!({
        "version": RUNTIME_VERSION,
        "python": editors::plain(own_python(runtime)).to_string_lossy(),
        "kit": editors::plain(runtime.join("kit")).to_string_lossy(),
        "companion": version,
    })
}

/// Tells the add-ons where this program's Python and kit are, when the runtime carries what the server needs and the file does not
/// already say so. Returns whether it wrote. Never deletes the file.
pub fn tell(runtime: &Path, data: &Path, version: &str) -> Result<bool, Failure> {
    if !carries_python(runtime) {
        return Ok(false);
    }
    let file = data.join("editors").join(RUNTIME_FILE);
    let said = runtime_said(runtime, version);
    if prefs::read_json(&file).ok().flatten().as_ref() == Some(&said) {
        return Ok(false);
    }
    prefs::write_json(&file, &said)?;
    Ok(true)
}

/// One editor that takes an add-on, as Settings shows it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Row {
    /// The editor's row in `config/editors.json`.
    pub editor: String,
    pub label: String,
    pub found: bool,
    /// The add-on's version the installer carries for it, if any.
    pub carried: Option<String>,
    /// The add-on's version the editor has, where the editor's folder says; None when it has none or cannot be read.
    pub installed: Option<String>,
    /// Whether the editor's folder can be read for that at all (Visual Studio's cannot).
    pub knows_installed: bool,
    /// Whether the installing program is one that waits (an editor's command line) or opens a window of its own.
    pub waits: bool,
}

/// Every editor that takes an add-on, and what the runtime carries.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    /// Whether this program came with the add-ons (an installed one); a developer's build carries none.
    pub carried: bool,
    /// Whether it carries the Python the add-ons can use.
    pub python: bool,
    pub rows: Vec<Row>,
}

fn takes(editor: &Editor) -> Option<(&Addon, &AddonInstall)> {
    let addon = editor.addon.as_ref()?;
    Some((addon, addon.here()?))
}

/// The status on this computer, from a runtime folder (None: not installed).
pub fn status_on(runtime: Option<&Path>, computer: &Computer) -> Status {
    let carried = runtime.map(carried).unwrap_or_default();
    let rows = editors::editors()
        .iter()
        .filter_map(|editor| {
            let (addon, install) = takes(editor)?;
            Some(Row {
                editor: editor.id.clone(),
                label: editor.label.clone(),
                found: editors::located(editor, computer).is_some(),
                carried: carried.iter().find(|c| c.editor == addon.kind).map(|c| c.version.clone()),
                installed: install.installed.as_deref().and_then(|pattern| installed_version(pattern, computer)),
                knows_installed: install.installed.is_some(),
                waits: install.waits,
            })
        })
        .collect();
    Status { carried: !carried.is_empty(), python: runtime.is_some_and(carries_python), rows }
}

pub fn status() -> Status {
    let runtime = crate::installed().map(|installed| installed.runtime.clone());
    editors::this_computer(|computer| status_on(runtime.as_deref(), computer))
}

/// The newest version of the add-on in an editor's folder, read from each copy's `package.json`.
pub fn installed_version(pattern: &str, computer: &Computer) -> Option<String> {
    let text = editors::expand(pattern, computer.variable)?;
    editors::matching(Path::new(&text))
        .into_iter()
        .filter_map(|file| {
            let value = prefs::read_json(&file).ok().flatten()?;
            value["version"].as_str().map(str::to_owned)
        })
        .max_by(|a, b| newer(a, b))
}

/// Versions compared number by number, so 1.198.0 is newer than 1.99.0.
pub fn newer(a: &str, b: &str) -> std::cmp::Ordering {
    version_numbers(a).cmp(&version_numbers(b))
}

/// A version as numbers, for telling which copy is newer: "1.35.6" is [1, 35, 6]; a part's words after its digits ("0-insider")
/// are passed over, and a missing version is the oldest. The one reader of versions for editors and their extensions.
pub fn version_numbers(text: &str) -> Vec<u64> {
    text.split('.')
        .map(|part| part.chars().take_while(char::is_ascii_digit).collect::<String>().parse().unwrap_or(0))
        .collect()
}

/// What a press did.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Installed {
    pub editor: String,
    pub label: String,
    pub version: String,
    /// True when the editor's own installer opened a window of its own, which the person answers there.
    pub opened_window: bool,
    /// The installing program's last words, for the person.
    pub said: String,
}

/// The program, its arguments and the variables it needs, to install the file into the editor whose program is `editor_program`.
/// The file is named plainly: Visual Studio's installer reads it as a web address and stops at Windows' `\\?\` mark, which the
/// program's own folder carries (0.242.1).
pub fn plan(
    install: &AddonInstall,
    editor_program: &Path,
    file: &Path,
    windows: bool,
) -> Result<(PathBuf, Vec<String>), Failure> {
    let folder = editor_program.parent().unwrap_or(Path::new(""));
    let program = match &install.program {
        Some(relative) => folder.join(relative.replace('\\', std::path::MAIN_SEPARATOR_STR)),
        None => editor_program.to_path_buf(),
    };
    if !editors::startable(&program, windows) {
        return Err(Failure::refused(format!("{} is not a program this one may start", program.display())));
    }
    let beside = install.beside.iter().find_map(|pattern| {
        editors::matching(&folder.join(pattern.replace('\\', std::path::MAIN_SEPARATOR_STR))).into_iter().next()
    });
    let file = editors::plain(file.to_path_buf());
    let file_text = file.to_string_lossy();
    let mut args = Vec::new();
    for part in &install.args {
        if part.contains("{beside}") {
            let found = beside.as_ref().ok_or_else(|| {
                Failure::refused(format!(
                    "the editor at {} has none of the files its installer needs",
                    folder.display()
                ))
            })?;
            args.push(part.replace("{beside}", &found.to_string_lossy()));
        } else {
            args.push(part.replace("{file}", &file_text));
        }
    }
    Ok((program, args))
}

/// The carried file for an editor, checked: named by the kit's list, in the runtime's add-ons folder, of the size and sha256 the
/// list says.
pub fn checked_file(runtime: &Path, kind: &str) -> Result<(Carried, PathBuf), Failure> {
    let addon = carried(runtime).into_iter().find(|addon| addon.editor == kind).ok_or_else(|| {
        Failure::refused("this Companion did not come with that add-on: install the Companion from its setup file")
    })?;
    let file = runtime.join(ADDONS_FOLDER).join(&addon.file);
    let mut bytes = Vec::new();
    fs::File::open(&file)
        .and_then(|opened| opened.take(MAX_BYTES).read_to_end(&mut bytes))
        .map_err(|problem| Failure::refused(format!("{}: {problem}", file.display())))?;
    if bytes.len() as u64 != addon.bytes || sha256(&bytes) != addon.sha256 {
        return Err(Failure::refused(format!(
            "{} is not the file this Companion came with, so it is not installed: install the Companion again",
            addon.file
        )));
    }
    Ok((addon, file))
}

/// Installs the add-on into one editor, on the person's press.
pub fn install(editor_id: &str) -> Result<Installed, Failure> {
    if !crate::plugins::is_on(PLUGIN) {
        return Err(Failure::refused("Code editors is off in Settings, Plugins"));
    }
    let editor = editors::editors()
        .iter()
        .find(|editor| editor.id == editor_id)
        .ok_or_else(|| Failure::refused(format!("{editor_id:?} is not an editor this program knows")))?;
    let (addon, how) =
        takes(editor).ok_or_else(|| Failure::refused(format!("{} takes no add-on here", editor.label)))?;
    let runtime = crate::installed()
        .map(|installed| installed.runtime.clone())
        .ok_or_else(|| Failure::refused("only an installed Companion carries the add-ons"))?;
    let (carried, file) = checked_file(&runtime, &addon.kind)?;
    let program = editors::this_computer(|computer| editors::located(editor, computer))
        .ok_or_else(|| Failure::refused(format!("{} is not on this computer", editor.label)))?;
    let (installer, args) = plan(how, &program, &file, cfg!(windows))?;
    let mut command = Command::new(&installer);
    command.args(&args).envs(&how.env).stdin(Stdio::null());
    crate::process::hide_console(&mut command);
    let failed =
        |problem: std::io::Error| Failure::new(FailureCode::ToolFailed, format!("{}: {problem}", installer.display()));
    let done = |said: String, opened_window: bool| Installed {
        editor: editor.id.clone(),
        label: editor.label.clone(),
        version: carried.version.clone(),
        opened_window,
        said,
    };
    if !how.waits {
        // Its own window, which the person answers; waited for on a thread of its own, so it never lingers.
        let mut child = command.stdout(Stdio::null()).stderr(Stdio::null()).spawn().map_err(failed)?;
        std::thread::spawn(move || {
            let _ = child.wait();
        });
        return Ok(done(String::new(), true));
    }
    let mut child = command.stdout(Stdio::piped()).stderr(Stdio::piped()).spawn().map_err(failed)?;
    let started = Instant::now();
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) if started.elapsed() < INSTALL_WAIT => std::thread::sleep(Duration::from_millis(100)),
            _ => {
                let _ = child.kill();
                let _ = child.wait();
                return Err(Failure::new(
                    FailureCode::ToolFailed,
                    format!("{} took longer than two minutes", editor.label),
                ));
            }
        }
    };
    let mut out = String::new();
    if let Some(mut stdout) = child.stdout.take() {
        let _ = stdout.read_to_string(&mut out);
    }
    if let Some(mut stderr) = child.stderr.take() {
        let _ = stderr.read_to_string(&mut out);
    }
    let said = out.lines().map(str::trim).rfind(|line| !line.is_empty()).unwrap_or_default().to_owned();
    if !status.success() {
        return Err(Failure::new(FailureCode::ToolFailed, format!("{} said: {said}", editor.label)));
    }
    Ok(done(said, false))
}

#[cfg(test)]
#[path = "tests/editor_addons.rs"]
mod tests;
