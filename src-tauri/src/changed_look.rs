//! The window's one look at whether anything a page reads has changed (0.210.0; `companion_core::changed`): for a page kept in
//! memory as it comes back, and for the Mods page as the window comes back. The page names the parts it reads; each gets a
//! fingerprint, or None where nothing can be told yet, and then the page reads again.

use crate::{game_files_page, installs_page, kept_answers};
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
    /// The Companion's own folder: claims, handoffs, screen notes, answers given, settings.
    Own,
}

pub type Look = BTreeMap<Part, Option<String>>;

pub fn look(data: &Path, game: Option<&str>, parts: &[Part]) -> Result<Look, Failure> {
    parts.iter().map(|&part| Ok((part, one(data, game, part)?))).collect()
}

fn one(data: &Path, game: Option<&str>, part: Part) -> Result<Option<String>, Failure> {
    Ok(match (part, game) {
        (Part::Own, _) => Some(changed::own(data)),
        (Part::Everywhere, _) => Some(changed::repositories(&paths(games::every_repository()?))),
        (_, None) => None,
        (Part::Repositories, Some(game)) => Some(changed::repositories(&paths(games::repositories_of(game)?))),
        (Part::Installed, Some(game)) => installs_page::looked_at(game)
            .or_else(|| installs_in(&kept_answers::read(data, "mod_installs", &[game.to_owned()]).ok()??.answer))
            .map(|folders| changed::installed(&folders)),
        (Part::Game, Some(game)) => {
            let places = game_files_page::places(game)?;
            (!places.is_empty()).then(|| changed::game(&places))
        }
    })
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
