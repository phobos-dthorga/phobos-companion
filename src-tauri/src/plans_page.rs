//! The Plans page (0.199.0; phobos-rimworld's slice fa-s6, FA124, the owner's go of 19 Dec 2026: "They have my go"): which plans of
//! attack are afoot in a game's newest save, each one's stages, and what each side knows of the other, from the kit's game-free plans
//! report (phobos-modkit 1.290.0, `docs/plans.md`).
//!
//! How the tool is found, and what may run, is `newest_save`'s.

use crate::newest_save;
use companion_core::failure::Failure;
use companion_core::kit::{self, Answer};

/// The manifest's surface and the report that carries it.
const SURFACE: &str = "plans";
const REPORT: &str = "plans";

/// The plans and knowledge in a game's newest save; `available` is false when its tools read none.
pub fn read(game: &str, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    newest_save::read(game, SURFACE, REPORT, listener)
}

#[cfg(test)]
#[path = "tests/plans_page.rs"]
mod tests;
