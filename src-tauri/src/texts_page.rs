//! The Texts page (0.146.0; the owner, 5 Dec 2026: "translatable strings are verified for their accuracy, notability, etc.", and by card
//! "A page in Companion"; `docs/texts.md`): for one of a game's repositories, the kit's `words list` (every text its players read, the
//! ones most worth looking at first, each with the code or data that shows whether it is true and what was said of it). An answer runs
//! the kit's `words judge`, which appends one line to the answers file in this program's folder: only on a press, only for a
//! repository of the game's, and only while the kit's manifest still calls that report `writes`. Nothing in a repository changes.

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit::{self, Outcome};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::Path;

const TOOL: &str = "words";
const LIST: &str = "list";
const JUDGE: &str = "judge";
/// Whose answer a press is.
const OWNER: &str = "owner";
const STATES: [&str; 6] = ["doubted", "wrong", "changed", "new", "read", "settled"];
const ANSWERS: [&str; 3] = ["yes", "no", "unsure"];
/// The most texts one reading brings to the window.
pub const MOST: u32 = 500;
const MAX_ID: usize = 400;
const MAX_NOTE: usize = 2000;

/// Which texts are asked for; each part left empty narrows nothing.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct Wanted {
    pub states: Vec<String>,
    pub finding: String,
    pub folder: String,
    pub find: String,
    pub top: u32,
}

/// The texts, or why the kit cannot read this repository's: there is no table for its game, or its config/words.json is broken.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct TextsReading {
    pub refusal: Option<String>,
    pub data: Value,
}

/// What a press said of one text. A question left empty was not answered; all three empty takes the answer back.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct Judged {
    pub id: String,
    pub hash: String,
    #[serde(rename = "true")]
    pub is_true: String,
    pub worth: String,
    pub plain: String,
    pub note: String,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct JudgeResult {
    pub ok: bool,
    pub refusal: Option<String>,
}

/// A text's id, as the kit names it: a key, or a thing and its field.
pub fn text_id(id: &str) -> bool {
    !id.trim().is_empty() && id.chars().count() <= MAX_ID && !id.chars().any(char::is_control)
}

fn hash(text: &str) -> bool {
    !text.is_empty() && text.len() <= 64 && text.bytes().all(|b| b.is_ascii_hexdigit())
}

fn lower_word(text: &str) -> bool {
    text.len() <= 40 && text.bytes().all(|b| b.is_ascii_lowercase() || b == b'-')
}

pub fn list_arguments(root: &Path, game: &str, wanted: &Wanted) -> Result<Vec<String>, String> {
    if wanted.states.iter().any(|state| !STATES.contains(&state.as_str())) || !lower_word(&wanted.finding) {
        return Err("that is not a way to choose texts".to_owned());
    }
    let mut arguments = Args::new(TOOL, LIST).root(root).given("--game", game);
    for state in &wanted.states {
        arguments = arguments.pair("--state", state);
    }
    if !wanted.finding.is_empty() {
        arguments = arguments.given("--finding", &wanted.finding);
    }
    if !wanted.folder.is_empty() {
        if !checks::repository_file(&wanted.folder) {
            return Err("that is not a folder of a repository".to_owned());
        }
        arguments = arguments.given("--in", &format!("{}/", wanted.folder));
    }
    let find = checks::one_line(&wanted.find);
    if !find.is_empty() {
        if !checks::search_pattern(&find) {
            return Err("look for fewer words".to_owned());
        }
        arguments = arguments.given("--find", &find);
    }
    Ok(arguments.pair("--top", &wanted.top.clamp(1, MOST).to_string()).json())
}

pub fn judge_arguments(root: &Path, game: &str, judged: &Judged) -> Result<Vec<String>, String> {
    if !text_id(&judged.id) {
        return Err("that is not a text".to_owned());
    }
    let arguments =
        Args::new(TOOL, JUDGE).root(root).given("--game", game).given("--id", &judged.id).given("--by", OWNER);
    let answers = [("--true", &judged.is_true), ("--worth", &judged.worth), ("--plain", &judged.plain)];
    if answers.iter().all(|(_, answer)| answer.is_empty()) {
        return Ok(arguments.flag("--clear").json());
    }
    if !hash(&judged.hash) {
        return Err("that is not how a text's words are known".to_owned());
    }
    let mut arguments = arguments.given("--text", &judged.hash);
    for (option, answer) in answers {
        if answer.is_empty() {
            continue;
        }
        if !ANSWERS.contains(&answer.as_str()) {
            return Err("an answer is yes, no or unsure".to_owned());
        }
        arguments = arguments.given(option, answer);
    }
    let note = checks::one_line(&judged.note);
    if note.chars().count() > MAX_NOTE {
        return Err(format!("keep the note under {MAX_NOTE} characters"));
    }
    Ok(if note.is_empty() { arguments.json() } else { arguments.given("--note", &note).json() })
}

/// The texts of one of the game's repositories that are wanted, the ones most worth looking at first.
pub fn list(
    game: &str,
    repository: &str,
    wanted: &Wanted,
    listener: Option<kit::Listener>,
) -> Result<TextsReading, Failure> {
    let found = games::named_repository(game, repository)?;
    kit::reads_only(&*kit::read_manifest()?, TOOL, LIST).map_err(Failure::refused)?;
    let arguments = list_arguments(&found.path, game, wanted).map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &arguments, listener)?;
    let outcome = Outcome::of(&answer);
    if !outcome.ok {
        return Ok(TextsReading { refusal: Some(outcome.refusal.unwrap_or_default()), data: Value::Null });
    }
    Ok(TextsReading { refusal: None, data: answer["data"].clone() })
}

/// Keeps the owner's answer about one text, or takes it back.
pub fn judge(game: &str, repository: &str, judged: &Judged) -> Result<JudgeResult, Failure> {
    let found = games::named_repository(game, repository)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, JUDGE).map_err(Failure::refused)?;
    let arguments = judge_arguments(&found.path, game, judged).map_err(Failure::refused)?;
    let outcome = Outcome::of(&kit::run(TOOL, &arguments)?);
    Ok(JudgeResult { ok: outcome.ok, refusal: outcome.refusal })
}

#[cfg(test)]
#[path = "tests/texts_page.rs"]
mod tests;
