//! Unlisted ideas on What next (0.252.0; phobos-rimworld's slice cc-s29, the owner's card of 1 Jan 2027: "Both ways"; `docs/what-next.md`,
//! CC77 to CC80): work that no design list holds. A session may leave one as it ends, by itself, through the kit; or the person presses for
//! one, and an AI is asked (`ai_help`). **None has a go, and nothing here starts one**: the person makes a handoff of it, keeps it, or
//! waves it away.

use crate::what_next::told;
use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit;
use serde_json::Value;

const TOOL: &str = "ideas";
const LIST: &str = "list";
const ASK: &str = "ask";
const ANSWERED: &str = "answered";
const KEEP: &str = "keep";
const WAVE: &str = "wave";
const MAX_ID: usize = 40;

/// Those that stand, the newest first. Only reads.
pub fn read() -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, LIST).map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &Args::new(TOOL, LIST).json())?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

/// What an AI is given to think of one.
pub fn ask() -> Result<String, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, ASK).map_err(Failure::refused)?;
    told(&kit::run(TOOL, &Args::new(TOOL, ASK).json())?["data"], "text")
}

/// Keeps the idea an AI's answer holds. One the kit refuses answers with its reason.
pub fn answered(answer: &str, by: &str) -> Result<Value, Failure> {
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, ANSWERED).map_err(Failure::refused)?;
    let arguments = Args::new(TOOL, ANSWERED).given("--by", by).json();
    Ok(kit::run_with_input(TOOL, &arguments, None, Some(answer.as_bytes()))?["data"].clone())
}

/// Keeps one past the newest five, or waves it away, on the person's press.
pub fn settle(id: &str, keep: bool) -> Result<Value, Failure> {
    if id.is_empty() || id.len() > MAX_ID || !id.bytes().all(|b| b.is_ascii_digit()) {
        return Err(Failure::refused(format!("{id:?} is not an idea's ID")));
    }
    let report = if keep { KEEP } else { WAVE };
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, report).map_err(Failure::refused)?;
    Ok(kit::run(TOOL, &Args::new(TOOL, report).extend([id.to_owned()]).json())?["data"].clone())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_an_ideas_own_id_reaches_the_kit() {
        for bad in ["", "--json", "2027x", &"1".repeat(MAX_ID + 1)] {
            assert!(settle(bad, true).unwrap_err().detail.contains("not an idea's ID"), "{bad}");
        }
    }
}
