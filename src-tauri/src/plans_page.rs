//! The Plans page (0.199.0; phobos-rimworld's slice fa-s6, FA124, the owner's go of 19 Dec 2026: "They have my go"): which plans of
//! attack are afoot in a game's newest save, each one's stages, and what each side knows of the other, from the kit's game-free plans
//! report (phobos-modkit 1.290.0, `docs/plans.md`).
//!
//! The tool is found by the manifest's `plans` surface, never by name, so another game's reader can serve the same page, and a game
//! whose tools have none is told so in words. It only reads, and runs only while the manifest calls it `reads`. Nothing typed is sent:
//! the page asks for the newest save, always.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit::{self, Answer, Offered};

/// The manifest's surface and the report that carries it.
const SURFACE: &str = "plans";
const REPORT: &str = "plans";
const READS: &str = "reads";

pub fn arguments(tool: &str) -> Vec<String> {
    Args::new(tool, REPORT).json()
}

/// The plans and knowledge in a game's newest save; `available` is false when its tools read none.
pub fn read(game: &str, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    let manifest = kit::read_manifest()?;
    let tool = match kit::offered(&manifest, game, SURFACE, REPORT, READS) {
        Offered::Tool(tool) => tool,
        Offered::Missing => return Ok(Answer::missing()),
        Offered::Changed(reason) => return Err(Failure::refused(reason)),
    };
    Ok(Answer::of(&kit::run_hearing(&tool, &arguments(&tool), listener)?))
}

#[cfg(test)]
#[path = "tests/plans_page.rs"]
mod tests;
