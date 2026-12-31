//! The Decisions page (the owner's go-ahead, 19 Nov 2026; `docs/later.md`, item 4): the questions agents left for the owner in each
//! repository's `config/decisions.json`, with their options and the agent's lean, from the kit's `decisions list`, over every
//! repository on the owner's list and this program's own. Answering runs the kit's `decisions answer`, which appends one line to the
//! answers file in this program's folder, only when the owner presses Decide, only for a repository the list names, and only while
//! the kit's manifest still calls that report `writes`. Nothing in a repository changes: an agent acts on the answer in a commit.
//!
//! **Make this a question** (0.153.0; the owner's answer, 6 Dec 2026: "The Companion keeps the question; a session writes it") runs
//! the kit's `decisions raise` the same way: it keeps a finding as a question in this program's folder, the Decisions page lists it at
//! once, and the next agent session writes it into the repository.

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit::{self, Outcome};
use serde::Serialize;
use serde_json::Value;
use std::path::PathBuf;

const TOOL: &str = "decisions";
const LIST: &str = "list";
const ANSWER: &str = "answer";
const RAISE: &str = "raise";
/// Where a raised question came from, as the kit records it.
const RAISED_FROM: &str = "the Companion's Code health page";
const MAX_QUESTION: usize = 2000;
const MAX_ID: usize = 80;
const MAX_WORDS: usize = 4000;

/// What a press of Decide did.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct AnswerResult {
    pub ok: bool,
    pub refusal: Option<String>,
}

/// Every repository on the owner's list that is on this PC, and this program's own, each once. The kit adds those sessions work in,
/// which a person with no list has too (0.240.0, `--at-work`, kit 1.376.0).
fn roots() -> Result<Vec<(String, PathBuf)>, Failure> {
    games::every_repository_here_and_own()
}

pub fn list_arguments(roots: &[PathBuf]) -> Vec<String> {
    Args::new(TOOL, LIST).roots(roots.iter().map(PathBuf::as_path)).flag("--at-work").json()
}

/// The folder that holds one question, by its repository's name and its id: a session's own worktree goes by its repository's name too,
/// and holds only the questions that began there. `shown` is the folder of the card that was pressed, as the kit showed it: two repositories
/// may go by one name.
fn holding(answer: &Value, repository: &str, id: &str, shown: &str) -> Option<PathBuf> {
    let found = answer["data"]["repositories"].as_array().into_iter().flatten().find(|one| {
        one["repository"] == repository
            && one["root"].as_str().is_some_and(|root| checks::same_folder(shown, std::path::Path::new(root)))
            && one["decisions"].as_array().into_iter().flatten().any(|decision| decision["id"] == id)
    })?;
    found["root"].as_str().map(PathBuf::from)
}

/// A decision's or option's id, as the kit's config allows them.
pub fn decision_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= MAX_ID
        && id.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
        && !id.starts_with('-')
}

pub fn answer_arguments(root: &std::path::Path, id: &str, option: &str, words: &str) -> Result<Vec<String>, String> {
    if !decision_id(id) || !decision_id(option) {
        return Err("that is not a decision or an option".to_owned());
    }
    if words.chars().count() > MAX_WORDS {
        return Err(format!("keep the words under {MAX_WORDS} characters"));
    }
    let arguments = Args::new(TOOL, ANSWER).root(root).given("--id", id).given("--option", option);
    let words = checks::one_line(words);
    Ok(if words.is_empty() { arguments.json() } else { arguments.given("--words", &words).json() })
}

/// A question the owner raised from a finding: the id, the question and what it is about, each one argument and one line.
pub fn raise_arguments(root: &std::path::Path, id: &str, question: &str, context: &str) -> Result<Vec<String>, String> {
    if !decision_id(id) {
        return Err("that is not a question's id".to_owned());
    }
    let question = checks::one_line(question);
    if question.is_empty() || question.chars().count() > MAX_QUESTION {
        return Err(format!("a question needs words, under {MAX_QUESTION} characters"));
    }
    let context: String = checks::one_line(context).chars().take(MAX_WORDS).collect();
    let arguments = Args::new(TOOL, RAISE).root(root).given("--id", id).given("--question", &question);
    let arguments = if context.is_empty() { arguments } else { arguments.given("--context", &context) };
    Ok(arguments.given("--from", RAISED_FROM).json())
}

/// The repository a name on the list stands for, refusing any other.
fn root_of(repository: &str) -> Result<PathBuf, Failure> {
    if !games::plain_folder(repository) {
        return Err(Failure::refused("that is not a repository's name"));
    }
    roots()?
        .into_iter()
        .find(|(name, _)| name == repository)
        .map(|(_, path)| path)
        .ok_or_else(|| Failure::refused(format!("{repository} is not on the list")))
}

fn every_root() -> Result<Vec<PathBuf>, Failure> {
    Ok(roots()?.into_iter().map(|(_, path)| path).collect())
}

/// Every decision in every repository, open ones first, with any answer.
pub fn read() -> Result<Value, Failure> {
    Ok(kit::run(TOOL, &list_arguments(&every_root()?))?["data"].clone())
}

/// The repository a question is to be answered in, among those the page shows: on the list, or where a session works.
/// Its name may have a space or an accent: it is only compared, and never reaches the command line.
fn root_holding(repository: &str, id: &str, shown: &str) -> Result<PathBuf, Failure> {
    if !games::plain_folder(repository) || !decision_id(id) {
        return Err(Failure::refused("that is not a repository's name or a decision"));
    }
    let mut arguments = list_arguments(&every_root()?);
    arguments.push("--no-redact".to_owned());
    holding(&kit::run(TOOL, &arguments)?, repository, id, shown)
        .ok_or_else(|| Failure::refused(format!("{repository} has no question {id} now")))
}

/// Records the owner's answer to one decision in one repository, the one whose card was pressed.
pub fn answer(repository: &str, shown: &str, id: &str, option: &str, words: &str) -> Result<AnswerResult, Failure> {
    let root = root_holding(repository, id, shown)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, ANSWER).map_err(Failure::refused)?;
    let arguments = answer_arguments(&root, id, option, words).map_err(Failure::refused)?;
    let outcome = Outcome::of(&kit::run(TOOL, &arguments)?);
    Ok(AnswerResult { ok: outcome.ok, refusal: outcome.refusal })
}

/// Keeps a finding as a question for the owner, in this program's folder, once they press Make this a question.
pub fn raise(repository: &str, id: &str, question: &str, context: &str) -> Result<AnswerResult, Failure> {
    let root = root_of(repository)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, RAISE).map_err(Failure::refused)?;
    let arguments = raise_arguments(&root, id, question, context).map_err(Failure::refused)?;
    let outcome = Outcome::of(&kit::run(TOOL, &arguments)?);
    Ok(AnswerResult { ok: outcome.ok, refusal: outcome.refusal })
}

#[cfg(test)]
#[path = "tests/decisions_page.rs"]
mod tests;
