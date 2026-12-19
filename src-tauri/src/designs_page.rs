//! The Designs page (0.197.0; phobos-rimworld's slice dp-s3, the owner's go of 19 Dec 2026: "Go ahead with dp-s3"; that record's
//! DP10): how far along each design project is, slice by slice, and what each slice waits on, from the kit's `design-progress list`
//! over every repository on the owner's list and this program's own. It only reads; Home's "Needs you" rows come from the same answer.
//! A repository with no `config/designs` folder is not asked.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit;
use serde_json::Value;
use std::path::{Path, PathBuf};

const TOOL: &str = "design-progress";
const LIST: &str = "list";
/// The folder a repository keeps its design lists in (phobos-modkit `docs/design-progress.md`).
const FOLDER: [&str; 2] = ["config", "designs"];

/// Whether a repository keeps design lists: only those are asked.
pub fn has_designs(root: &Path) -> bool {
    FOLDER.iter().fold(root.to_path_buf(), |path, part| path.join(part)).is_dir()
}

pub fn list_arguments(roots: &[PathBuf]) -> Vec<String> {
    Args::new(TOOL, LIST).roots(roots.iter().map(PathBuf::as_path)).json()
}

/// Every design project in every repository that keeps them; an empty list of repositories when none does. The kit's progress
/// reaches the page's bar (0.201.0).
pub fn read(listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let paths: Vec<PathBuf> =
        games::every_repository_here_and_own()?.into_iter().map(|(_, path)| path).filter(|p| has_designs(p)).collect();
    if paths.is_empty() {
        return Ok(serde_json::json!({ "repositories": [] }));
    }
    Ok(kit::run_hearing(TOOL, &list_arguments(&paths), listener)?["data"].clone())
}

#[cfg(test)]
#[path = "tests/designs_page.rs"]
mod tests;
