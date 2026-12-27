//! Words for a new session, put in the box of its panel in the person's editor (0.225.0; phobos-rimworld's CG36; the owner's card
//! `ho-ide-start-session`, 20 Dec 2026). **Filled in, never sent**: the person reads them there and presses Enter, so nothing here
//! starts a session. The first panel is Claude Code's in VS Code; which editors have one is data (`config/editors.json`, `session`).
//!
//! The editor's own program is handed the link directly, as the system would do for a link clicked anywhere (`--open-url`), so it
//! never goes through a shell, and its length is held only by what a command line takes.

use crate::editors::{self, Computer, Editor, SessionPanel};
use crate::failure::Failure;
use serde::Serialize;
use std::path::PathBuf;

/// The longest link handed over: Windows takes a command line of 32,767 characters, the program's own path included.
pub const MAX_LINK: usize = 30_000;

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

/// Opens the panel with these words in its box, on the person's press. Returns the panel's name and the editor's.
pub fn open(words: &str) -> Result<Way, Failure> {
    if !crate::plugins::is_on(crate::editor_addons::PLUGIN) {
        return Err(Failure::refused("Code editors is off in Settings, Plugins"));
    }
    let (editor, panel, program, _) = editors::this_computer(|computer| {
        candidates(computer).into_iter().find(|found| found.3)
    })
    .ok_or_else(|| Failure::refused("no editor on this computer has a session's panel: copy the words instead"))?;
    let link = link(panel, words);
    if link.len() > MAX_LINK {
        return Err(Failure::refused("the words are too long to hand to the editor: copy them instead"));
    }
    let args: Vec<String> = panel.args.iter().map(|part| part.replace("{link}", &link)).collect();
    let folder = program.parent().map(PathBuf::from).unwrap_or_default();
    editors::start(&program, &args, &folder)?;
    Ok(Way::Ready { panel: panel.name.clone(), editor: editor.label.clone() })
}

#[cfg(test)]
#[path = "tests/session_panel.rs"]
mod tests;
