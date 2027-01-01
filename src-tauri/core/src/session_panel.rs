//! Words for a new session, put in the box of its panel in the person's editor (0.225.0; phobos-rimworld's CG36; the owner's card
//! `ho-ide-start-session`, 20 Dec 2026). **Filled in, never sent**: the person reads them there and presses Enter, so nothing here
//! starts a session. The first panel is Claude Code's in VS Code; which editors have one is data (`config/editors.json`, `session`).
//!
//! The editor's own program is handed the link directly, as the system would do for a link clicked anywhere (`--open-url`), so it
//! never goes through a shell, and its length is held only by what a command line takes.
//!
//! **A session works in the folder of the window its tab is in**, and the link names none (0.244.0; `docs/starting-and-speaking.md`, CC39):
//! the tab opens in the window in front. So a handoff's own project is opened first, which brings its window to the front where there is
//! one, and the link follows once the editor has taken that.

use crate::editors::{self, Computer, Editor, SessionPanel};
use crate::failure::Failure;
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::time::Duration;

/// The longest link handed over: Windows takes a command line of 32,767 characters, the program's own path included.
pub const MAX_LINK: usize = 30_000;
/// How long the editor may take to say it has the folder. One that was closed never says so: it is starting, and takes the link meanwhile.
const FOLDER_WAIT: Duration = Duration::from_secs(8);
/// Its window needs a moment more to be the one in front.
const FRONT_WAIT: Duration = Duration::from_millis(600);

/// Whether words can go to a session's panel here, and where: the first editor of the table with one, or why there is none.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "state", rename_all = "kebab-case")]
pub enum Way {
    Ready {
        panel: String,
        editor: String,
    },
    /// No editor that can have one is on this computer.
    NoEditor,
    /// The editor is here and the panel is not.
    NoPanel {
        panel: String,
        editor: String,
    },
    /// The Code editors plugin is off, so no editor is ever started.
    Off,
}

type Found = (&'static Editor, &'static SessionPanel, PathBuf, bool);

fn candidates(computer: &Computer) -> Vec<Found> {
    editors::editors()
        .iter()
        .filter_map(|editor| {
            let panel = editor.session.as_ref()?;
            let program = editors::located(editor, computer)?;
            let pattern = panel.here().and_then(|pattern| editors::expand(pattern, computer.variable));
            let installed = pattern.is_some_and(|text| !editors::matching(std::path::Path::new(&text)).is_empty());
            Some((editor, panel, program, installed))
        })
        .collect()
}

/// The way on a computer, by what is installed there.
pub fn way_on(computer: &Computer) -> Way {
    let found = candidates(computer);
    let named = |f: &Found| (f.1.name.clone(), f.0.label.clone());
    if let Some((panel, editor)) = found.iter().find(|f| f.3).map(named) {
        return Way::Ready { panel, editor };
    }
    match found.first().map(named) {
        Some((panel, editor)) => Way::NoPanel { panel, editor },
        None => Way::NoEditor,
    }
}

pub fn way() -> Way {
    if crate::plugins::is_on(crate::editor_addons::PLUGIN) { editors::this_computer(way_on) } else { Way::Off }
}

/// The link that puts these words in the panel's box. The editor decodes it once, and the panel once more after ending the words at
/// `&session=` or `&windowId=`, so the few places its second reading would change are encoded twice, as the kit's editor add-on does
/// (`editors/vscode/src/claudeLink.ts`).
pub fn link(panel: &SessionPanel, words: &str) -> String {
    let bytes = words.as_bytes();
    let mut kept = String::with_capacity(words.len());
    for (at, letter) in words.char_indices() {
        let rest = &words[at..];
        let is_code = bytes.get(at + 1..at + 3).is_some_and(|two| two.iter().all(u8::is_ascii_hexdigit));
        if letter == '%' && is_code {
            kept.push_str("%25");
        } else if letter == '&' && (rest.starts_with("&session=") || rest.starts_with("&windowId=")) {
            kept.push_str("%26");
        } else {
            kept.push(letter);
        }
    }
    let mut link = panel.link.clone();
    for byte in kept.bytes() {
        if byte.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&byte) {
            link.push(char::from(byte));
        } else {
            link.push_str(&format!("%{byte:02X}"));
        }
    }
    link
}

/// The link for these words, or for the short ones where the whole is too long to hand over.
fn fitting(panel: &SessionPanel, words: &str, short: Option<&str>) -> Result<String, Failure> {
    std::iter::once(words)
        .chain(short)
        .map(|said| link(panel, said))
        .find(|made| made.len() <= MAX_LINK)
        .ok_or_else(|| Failure::refused("the words are too long to hand to the editor: copy them instead"))
}

/// Opens the panel with these words in its box, on the person's press. Returns the panel's name and the editor's.
pub fn open(words: &str) -> Result<Way, Failure> {
    open_in(None, words, None)
}

/// The same in the window of `project`, brought to the front or opened first; None: the window in front as it stands. Where the words are
/// too long, the short ones go.
pub fn open_in(project: Option<&Path>, words: &str, short: Option<&str>) -> Result<Way, Failure> {
    let found = with_panel()?;
    let link = fitting(found.1, words, short)?;
    hand_over(found, project, &link)
}

/// Opens a session that is there already in the window of the folder it worked in, where its program finds it (0.251.0). Its box stays
/// empty: the person writes there themself. The caller has checked that the ID is letters, digits and dashes alone.
pub fn open_session(project: &Path, id: &str) -> Result<Way, Failure> {
    let found = with_panel()?;
    let link = resuming(found.1, id)?;
    hand_over(found, Some(project), &link)
}

fn resuming(panel: &SessionPanel, id: &str) -> Result<String, Failure> {
    let start = panel.resume.as_ref();
    start
        .map(|start| format!("{start}{id}"))
        .ok_or_else(|| Failure::refused("that editor cannot be told which session to open: find it there by its name"))
}

fn with_panel() -> Result<Found, Failure> {
    if !crate::plugins::is_on(crate::editor_addons::PLUGIN) {
        return Err(Failure::refused("Code editors is off in Settings, Plugins"));
    }
    editors::this_computer(|computer| candidates(computer).into_iter().find(|found| found.3))
        .ok_or_else(|| Failure::refused("no editor on this computer has a session's panel: copy the words instead"))
}

fn hand_over(found: Found, project: Option<&Path>, link: &str) -> Result<Way, Failure> {
    let (editor, panel, program, _) = found;
    let args: Vec<String> = panel.args.iter().map(|part| part.replace("{link}", link)).collect();
    let folder = program.parent().map(PathBuf::from).unwrap_or_default();
    if let Some(project) = project {
        let first = folder_arguments(panel, project)?;
        editors::start_and_wait(&program, &first, &folder, FOLDER_WAIT)?;
        std::thread::sleep(FRONT_WAIT);
    }
    editors::start(&program, &args, &folder)?;
    Ok(Way::Ready { panel: panel.name.clone(), editor: editor.label.clone() })
}

/// What opens a project's window: refused for what is no folder here, or names none from its root, so it can never be an option.
fn folder_arguments(panel: &SessionPanel, project: &Path) -> Result<Vec<String>, Failure> {
    if panel.folder.is_empty() {
        return Err(Failure::refused("that editor cannot be told which folder to open: open it there first"));
    }
    if !project.is_absolute() || !project.is_dir() {
        return Err(Failure::refused(format!("{} is not a folder on this computer", project.display())));
    }
    let project = project.to_string_lossy();
    Ok(panel.folder.iter().map(|part| part.replace("{folder}", &project)).collect())
}

#[cfg(test)]
#[path = "tests/session_panel.rs"]
mod tests;
