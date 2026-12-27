//! One report of a game's newest save, for a page that shows it as it is (0.231.0; it was Plans' own until Works in stages needed the
//! same).
//!
//! The tool is found by the manifest's surface, never by name, so another game's reader can serve the same page, and a game whose
//! tools have none is told so in words. It only reads, and runs only while the manifest calls the report `reads`. Nothing typed is
//! sent: the newest save, always.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit::{self, Answer, Offered};

pub const READS: &str = "reads";

pub fn arguments(tool: &str, report: &str) -> Vec<String> {
    Args::new(tool, report).json()
}

/// The report from a game's newest save; `available` is false when its tools have none.
pub fn read(game: &str, surface: &str, report: &str, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    let manifest = kit::read_manifest()?;
    let tool = match kit::offered(&manifest, game, surface, report, READS) {
        Offered::Tool(tool) => tool,
        Offered::Missing => return Ok(Answer::missing()),
        Offered::Changed(reason) => return Err(Failure::refused(reason)),
    };
    Ok(Answer::of(&kit::run_hearing(&tool, &arguments(&tool, report), listener)?))
}
