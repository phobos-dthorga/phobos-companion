//! The Code health page (0.129.0; the owner's cards of 1 Dec 2026: "code guards", "a repeat finder" and "a Companion page showing
//! them"): for one of a game's repositories, the kit's `code guards` (new copies of a rule the repository keeps in one place, from
//! its `config/code-guards.json`) and `code repeats` (blocks of code repeated across files, and near-copies that have drifted
//! apart). Both only read and name no game. The host checks the repository is one of the game's and that the manifest still calls
//! each report `reads`, and runs no guards for a repository that keeps no guards file: the page says so and how to turn them on.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit;
use serde::Serialize;
use serde_json::Value;
use std::path::Path;

const TOOL: &str = "code";
const GUARDS: &str = "guards";
const REPEATS: &str = "repeats";
/// The file a repository opts in to code guards with (kit 1.164.0).
pub const GUARDS_FILE: &str = "config/code-guards.json";

/// A repository's code guards: `available` is false when it keeps no guards file, and `data` is then null.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct GuardsReading {
    pub available: bool,
    pub data: Value,
}

/// Every new copy, each guard, and each match an exception excuses with why (`--all`).
pub fn guards_arguments(root: &Path) -> Vec<String> {
    Args::new(TOOL, GUARDS).root(root).flag("--all").json()
}

/// Every family (`--top 0`), and the families the repository left on purpose with why (`--all`).
pub fn repeats_arguments(root: &Path) -> Vec<String> {
    Args::new(TOOL, REPEATS).root(root).pair("--top", "0").flag("--all").json()
}

/// The guards of one of the game's repositories, or that it keeps none.
pub fn guards(game: &str, repository: &str, listener: Option<kit::Listener>) -> Result<GuardsReading, Failure> {
    let found = games::named_repository(game, repository)?;
    kit::reads_only(&*kit::read_manifest()?, TOOL, GUARDS).map_err(Failure::refused)?;
    if !found.path.join(GUARDS_FILE).is_file() {
        return Ok(GuardsReading { available: false, data: Value::Null });
    }
    let answer = kit::run_hearing(TOOL, &guards_arguments(&found.path), listener)?;
    Ok(GuardsReading { available: true, data: answer["data"].clone() })
}

/// The repeated blocks of one of the game's repositories, every family.
pub fn repeats(game: &str, repository: &str, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let found = games::named_repository(game, repository)?;
    kit::reads_only(&*kit::read_manifest()?, TOOL, REPEATS).map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &repeats_arguments(&found.path), listener)?;
    Ok(answer["data"].clone())
}

#[cfg(test)]
#[path = "tests/code_health_page.rs"]
mod tests;
