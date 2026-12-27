//! The Works in stages page (0.231.0; phobos-rimworld's slice sub-yd-s8, YD31b, the owner's go of 16 Dec 2026): how far each thing
//! built in stages is in a game's newest save and what it waits for, and what wears and is due a refit, from the kit's game-free works
//! report (phobos-modkit 1.347.0, `docs/works.md`). How the tool is found, and what may run, is `newest_save`'s.

use crate::newest_save;
use companion_core::failure::Failure;
use companion_core::kit::{self, Answer};

/// The manifest's surface and the report that carries it.
const SURFACE: &str = "works";
const REPORT: &str = "works";

/// What is built in stages in a game's newest save; `available` is false when its tools read none.
pub fn read(game: &str, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    newest_save::read(game, SURFACE, REPORT, listener)
}

#[cfg(test)]
#[path = "tests/works_page.rs"]
mod tests;
