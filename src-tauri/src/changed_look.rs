//! The window's one look at whether anything a page reads has changed (0.210.0; `companion_core::changed`): for a page kept in
//! memory as it comes back, and for the Mods page as the window comes back. The page names the parts it reads; each gets a
//! fingerprint, or None where nothing can be told yet, and then the page reads again.

use crate::{game_files_page, installs_page, kept_answers, mod_list_page};
use companion_core::changed;
use companion_core::failure::Failure;
use companion_core::games;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

/// What a page may read.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Part {
    /// The shown game's repositories.
    Repositories,
    /// Every repository on the list, whatever the game: Decisions, Picks, Designs.
    Everywhere,
    /// The game's mods as installed.
    Installed,
    /// The game's own files: its log, its saves, its active mod list.
    Game,
    /// What Steam has of the game's Workshop on this PC: a mod subscribed to, updated or taken off (0.217.0). Apart from `Installed`, so
    /// an update from Steam never makes a page read again that shows only the installed copies.
    Workshop,
    /// The Companion's own folder: handoffs, screen notes, answers given, settings.
    Own,
    /// What agent sessions write there: their claims, the line for the PC, and whether the person is away (0.236.0).
    Sessions,
}

pub type Look = BTreeMap<Part, Option<String>>;

pub fn look(data: &Path, game: Option<&str>, parts: &[Part]) -> Result<Look, Failure> {
    parts.iter().map(|&part| Ok((part, one(data, game, part)?))).collect()
}

fn one(data: &Path, game: Option<&str>, part: Part) -> Result<Option<String>, Failure> {
    Ok(match (part, game) {
        (Part::Own, _) => Some(changed::own(data)),
        (Part::Sessions, _) => Some(changed::sessions(data)),
        (Part::Everywhere, _) => Some(changed::repositories(&paths(games::every_repository()?))),
        (_, None) => None,
        (Part::Repositories, Some(game)) => Some(changed::repositories(&paths(games::repositories_of(game)?))),
        (Part::Installed, Some(game)) => install_folders(data, game).map(|folders| changed::installed(&folders)),
        (Part::Workshop, Some(game)) => {
            let beside = || {
                let app = games::places_of(game).ok()??.steam_app_id?;
                changed::workshop_beside(&install_folders(data, game)?.concat(), app)
            };
            mod_list_page::workshop_of(game).or_else(beside).map(|content| changed::workshop(&content))
        }
        (Part::Game, Some(game)) => {
            let places = game_files_page::places(game)?;
            (!places.is_empty()).then(|| changed::game(&places))
        }
    })
}

/// The folders of the installed mods, as this run last read them, else as the last kept reading did.
fn install_folders(data: &Path, game: &str) -> Option<Vec<Vec<PathBuf>>> {
    installs_page::looked_at(game)
        .or_else(|| installs_in(&kept_answers::read(data, "mod_installs", &[game.to_owned()]).ok()??.answer))
}

fn paths(repositories: Vec<games::Repository>) -> Vec<PathBuf> {
    repositories.into_iter().map(|repository| repository.path).collect()
}

/// The folders the last kept reading of the installed mods named, for the first look of a run.
fn installs_in(answer: &serde_json::Value) -> Option<Vec<Vec<PathBuf>>> {
    let read = answer.as_array()?;
    Some(read.iter().map(|one| changed::installed_folders(&one["status"])).collect())
}

#[cfg(test)]
#[path = "tests/changed_look.rs"]
mod tests;
