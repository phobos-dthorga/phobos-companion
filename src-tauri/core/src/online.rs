//! Going online (0.61.0; `docs/online.md`): one switch for each kind of call the program makes to the internet by itself, kept in
//! `online.json` in the program's own folder, written whole (`prefs`).
//!
//! **Each kind starts on for the repositories on the games list** (the owner, 23 Nov 2026: "On for listed repositories with a
//! setting to disable otherwise, with applicable warnings of severe loss of functionality"), and the person can switch it off.
//! Off means off: the host makes no call of that kind, by itself or on a press, and the page says the kind is off. Each kind
//! names what it contacts and what stops working without it, which the Settings panel shows before the switch is turned off.

use crate::failure::Failure;
use crate::prefs;
use serde::Serialize;
use serde_json::json;
use std::path::Path;

const FILE: &str = "online.json";
const KEY: &str = "kinds";
const VERSION: u64 = 1;

/// How much is lost when a kind is switched off: the panel warns before a severe one is switched off.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Loss {
    Small,
    Severe,
}

/// One kind of call the program makes by itself. Its words are the window's (`online-<id>-…` in the locale file).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Kind {
    pub id: &'static str,
    /// The address it contacts, as a person would recognise it.
    pub contacts: &'static str,
    pub loss: Loss,
    /// Whether it is on until the person chooses (0.71.0): every kind but AI services, which sends text the person chose to send.
    pub starts_on: bool,
}

/// Every kind, in the order the panel lists them. A new kind joins here, in the locale file and in the Guide in one change.
pub const KINDS: [Kind; 12] = [
    Kind { id: "gate-lights", contacts: "api.github.com", loss: Loss::Severe, starts_on: true },
    // The nightly watch's findings, read from each repository's results branch (0.63.0, `docs/online.md` O3).
    Kind { id: "nightly-watch", contacts: "raw.githubusercontent.com", loss: Loss::Severe, starts_on: true },
    // Known problems between mods, read from each repository's published feeds/ for the Mod list check (0.64.0, O2).
    Kind { id: "known-problems", contacts: "raw.githubusercontent.com", loss: Loss::Severe, starts_on: true },
    // The community lists the Mod list's sorter and check read (0.112.0; the owner's "Own data + your rules", 28 Nov 2026, so
    // RimSort can retire): fetched from their public repositories once a run when over a week old, and on Fetch them now.
    Kind { id: "mod-databases", contacts: "raw.githubusercontent.com", loss: Loss::Small, starts_on: true },
    // Another author's existing issues, listed on a press on the Logs page (0.65.0, O4). Opening a new-issue form is the
    // browser's own visit, not a call of the program's, so it has no switch.
    Kind { id: "their-reports", contacts: "api.github.com", loss: Loss::Small, starts_on: true },
    // Each Workshop item read back from Steam's public API (keyless) on the Publish page's Read Steam back (0.69.0,
    // `docs/publishing.md`): its visibility and the day it went public. Uploading is the owner's press, not a call of this kind.
    // Since 0.107.0 also the Mod list's What players say: an item's public page and comments (steamcommunity.com), on a press;
    // since 0.111.0 the game's and its DLCs' review counts and DLC names (store.steampowered.com), on a press.
    Kind {
        id: "workshop-pages",
        contacts: "api.steampowered.com, steamcommunity.com, store.steampowered.com",
        loss: Loss::Small,
        starts_on: true,
    },
    // The updater (0.85.0, `docs/releases.md`, O1; the owner's "auto-updater", 25 Nov 2026): once a start, the latest published
    // release's latest.json, and a newer version's installer, fetched in the background and installed when the program closes.
    Kind { id: "updates", contacts: "github.com", loss: Loss::Small, starts_on: true },
    // Reports of plugins the person installed and allowed, each of which names its addresses (0.134.0, `docs/plugins.md`): asked on
    // a press, or as often as the person let the plugin work by itself (0.140.0). It starts on because each plugin's addresses were already allowed one by one before any of it may run.
    Kind { id: "plugins", contacts: "the addresses each plugin names", loss: Loss::Small, starts_on: true },
    // The public list of plugins in the Companion's own repository (0.136.0, the owner's card of 3 Dec 2026, "Plugins too: found,
    // fetched, updated"): read about once a day by itself while any plugin is installed, and on a press; newer versions of signed
    // plugins come with it. Without it a plugin found to be harmful goes on running, so switching it off asks first.
    Kind { id: "plugin-list", contacts: "raw.githubusercontent.com", loss: Loss::Severe, starts_on: true },
    // A game's own tools, which the installer leaves out (0.137.0, the owner's cards of 3 Dec 2026, "Fetched when wanted" and own
    // updates "Yes, on its own"): fetched by itself while the plugin that uses them is on, once for each new version. Without it a
    // game's pages stand empty after the next version, until a file is chosen, so switching it off asks first.
    Kind { id: "game-tools", contacts: "github.com, raw.githubusercontent.com", loss: Loss::Severe, starts_on: true },
    // An online AI service the person chose, asked on their press after they were shown what goes (0.71.0, `docs/ai.md`, A2;
    // the owner's choice of 23 Nov 2026: shown first, then a press, the switch off until turned on). Unlike every kind above it
    // sends the person's own text and their key, so it **starts off**. A model on this computer is not going online.
    Kind { id: "ai-services", contacts: "the AI service you chose", loss: Loss::Small, starts_on: false },
    // A note by e-mail when something needs the person (0.246.0, `docs/notes-by-mail.md`; the owner's go of 31 Dec 2026): how many
    // things wait at the PC, from the person's own mail account to the address they typed. The first kind that says something of the
    // person by itself, so it **starts off**.
    Kind { id: "note-by-mail", contacts: "the mail provider you chose", loss: Loss::Small, starts_on: false },
];

/// One kind as it stands: on or off, and whether that is the person's choice or the default.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct KindStatus {
    pub id: String,
    pub contacts: String,
    pub loss: Loss,
    pub on: bool,
    pub chosen: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Status {
    pub kinds: Vec<KindStatus>,
}

fn kept(data: &Path) -> serde_json::Map<String, serde_json::Value> {
    match prefs::read_json(&data.join(FILE)) {
        Ok(Some(serde_json::Value::Object(map))) => map,
        _ => serde_json::Map::new(),
    }
}

/// Each kind as the person chose, else as it starts. A file that can't be read leaves every kind as it starts (on, as the owner
/// chose, but AI services off); the next choice writes the file whole.
pub fn status(data: &Path) -> Status {
    let choices = kept(data).get(KEY).and_then(|v| v.as_object()).cloned().unwrap_or_default();
    let kinds = KINDS
        .iter()
        .map(|kind| {
            let chosen = choices.get(kind.id).and_then(serde_json::Value::as_bool);
            KindStatus {
                id: kind.id.to_owned(),
                contacts: kind.contacts.to_owned(),
                loss: kind.loss,
                on: chosen.unwrap_or(kind.starts_on),
                chosen: chosen.is_some(),
            }
        })
        .collect();
    Status { kinds }
}

/// Whether the program may make this kind of call by itself.
pub fn is_on(data: &Path, id: &str) -> bool {
    status(data).kinds.iter().any(|kind| kind.id == id && kind.on)
}

/// Keeps the person's choice for one kind, refusing a kind the program does not have.
pub fn choose(data: &Path, id: &str, on: bool) -> Result<Status, Failure> {
    if !KINDS.iter().any(|kind| kind.id == id) {
        return Err(Failure::refused(format!("\"{id}\" is not a kind of call this program makes")));
    }
    let mut file = kept(data);
    let mut choices = file.get(KEY).and_then(|v| v.as_object()).cloned().unwrap_or_default();
    choices.insert(id.to_owned(), json!(on));
    file.insert("version".into(), json!(VERSION));
    file.insert(KEY.into(), serde_json::Value::Object(choices));
    prefs::write_json(&data.join(FILE), &serde_json::Value::Object(file))?;
    Ok(status(data))
}

#[cfg(test)]
#[path = "tests/online.rs"]
mod tests;
