//! The Picks page (0.55.0; the owner, 23 Nov 2026: "Go ahead and build the picks page", after choosing in its design that picks
//! come from a file each repository keeps and that a pick is kept as an answer): the pictures and sounds a repository's art tools
//! offered in its `config/picks.json`, each with its tries, from the kit's `picks list`, over every repository on the owner's list and
//! this program's own. Every file a pick names may then be shown (`viewable.rs`).
//!
//! Picking runs the kit's `picks answer`, which appends one line to the answers file in this program's folder, only when the owner
//! presses a pick, only for a repository the list names, and only while the kit's manifest still calls that report `writes`.
//! Nothing in a repository changes on a press: a session applies the pick and settles it in a commit.
//!
//! **Several tries may be picked, ranked** (0.203.0, kit 1.302.0; the owner, 22 Dec 2026: "the ability to choose multiple things",
//! "the ability to rank those multiple choices, too"): each is one `--pick`, best first, with `--use`, the owner's choice of what
//! they mean: `top` (the first ships) or `all` (every one ships, as variants).
//!
//! **A pick already in the game settles by itself** (0.96.0; the owner's answer "Settle it by itself", Picks round two): when the
//! list says a repository has an answered pick whose try is the file in use byte for byte (kit 1.125.0's `inGame`), the host runs
//! the kit's `picks settle --applied` for that repository, while the manifest calls it `writes`, and reads the list again. It is
//! one of this program's writes without a press, and it removes only picks the kit finds in the game.

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit::{self, Outcome};
use serde::Serialize;
use serde_json::Value;
use std::path::{Path, PathBuf};

const TOOL: &str = "picks";
const LIST: &str = "list";
const ANSWER: &str = "answer";
const SETTLE: &str = "settle";
const CONFIG: [&str; 2] = ["config", "picks.json"];
const MAX_ID: usize = 80;
const MAX_WORDS: usize = 4000;
/// As many tries as a pick may have (the kit's MAX_TRIES).
const MAX_RANKED: usize = 40;
/// What several picks mean, as the kit names them: the first ships, or every one ships.
const USES: [&str; 2] = ["top", "all"];

/// What a press of a pick did.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct PickResult {
    pub ok: bool,
    pub refusal: Option<String>,
}

/// Every repository on the owner's list that is on this PC, and this program's own, each once.
fn roots() -> Result<Vec<(String, PathBuf)>, Failure> {
    games::every_repository_here_and_own()
}

/// Whether a repository keeps a picks file: only those are asked.
fn has_picks(root: &Path) -> bool {
    CONFIG.iter().fold(root.to_path_buf(), |path, part| path.join(part)).is_file()
}

pub fn list_arguments(roots: &[PathBuf]) -> Vec<String> {
    Args::new(TOOL, LIST).roots(roots.iter().map(PathBuf::as_path)).flag("--no-redact").json()
}

/// A pick's or a try's id, as the kit's file allows them; "none" is a try's answer too.
pub fn pick_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= MAX_ID
        && id.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b"._-".contains(&b))
        && id.as_bytes()[0].is_ascii_alphanumeric()
}

pub fn answer_arguments(
    root: &Path,
    id: &str,
    picks: &[String],
    used: &str,
    words: &str,
) -> Result<Vec<String>, String> {
    if !pick_id(id) || picks.is_empty() || picks.len() > MAX_RANKED || !picks.iter().all(|pick| pick_id(pick)) {
        return Err("that is not a pick or one of its tries".to_owned());
    }
    if !USES.contains(&used) {
        return Err("several picks mean the first ships, or every one ships".to_owned());
    }
    if words.chars().count() > MAX_WORDS {
        return Err(format!("keep the words under {MAX_WORDS} characters"));
    }
    let mut arguments = Args::new(TOOL, ANSWER).root(root).given("--id", id);
    for pick in picks {
        arguments = arguments.given("--pick", pick);
    }
    if picks.len() > 1 {
        arguments = arguments.given("--use", used);
    }
    let words = checks::one_line(words);
    Ok(if words.is_empty() { arguments.json() } else { arguments.given("--words", &words).json() })
}

/// Every file the list names: each pick's file in use, each try's and what stands beside a try (0.143.0), for the window to draw or
/// play.
pub fn files_named(data: &Value) -> Vec<PathBuf> {
    let list = |value: &Value| value.as_array().cloned().unwrap_or_default();
    list(&data["repositories"])
        .iter()
        .flat_map(|repository| list(&repository["picks"]))
        .flat_map(|pick| {
            let in_use = pick["inUse"].as_str().map(PathBuf::from);
            let path = |one: &Value| one["path"].as_str().map(PathBuf::from);
            let tries: Vec<PathBuf> = list(&pick["tries"])
                .iter()
                .flat_map(|one| {
                    path(one).into_iter().chain(list(&one["also"]).iter().filter_map(path)).collect::<Vec<_>>()
                })
                .collect();
            in_use.into_iter().chain(tries)
        })
        .collect()
}

pub fn settle_arguments(root: &Path) -> Vec<String> {
    Args::new(TOOL, SETTLE).root(root).flag("--applied").json()
}

/// The repositories (by their root, as the list gave it) with an answered pick already in the game.
pub fn with_applied(data: &Value) -> Vec<PathBuf> {
    let list = |value: &Value| value.as_array().cloned().unwrap_or_default();
    list(&data["repositories"])
        .iter()
        .filter(|repository| list(&repository["picks"]).iter().any(|pick| pick["inGame"].as_bool() == Some(true)))
        .filter_map(|repository| repository["root"].as_str().map(PathBuf::from))
        .collect()
}

fn listed(paths: &[PathBuf]) -> Result<Value, Failure> {
    let answer = kit::run(TOOL, &list_arguments(paths))?;
    Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

/// Every pick in every repository that keeps a picks file, waiting ones first, with any answer; picks already in the game are
/// settled first (0.96.0), and `settledByItself` names them.
pub fn read() -> Result<Value, Failure> {
    let paths: Vec<PathBuf> = roots()?.into_iter().map(|(_, path)| path).filter(|path| has_picks(path)).collect();
    if paths.is_empty() {
        return Ok(serde_json::json!({"waiting": 0, "repositories": [], "settledByItself": []}));
    }
    let mut data = listed(&paths)?;
    let applied: Vec<PathBuf> = with_applied(&data).into_iter().filter(|root| paths.contains(root)).collect();
    let mut settled: Vec<Value> = Vec::new();
    if !applied.is_empty() && kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, SETTLE).is_ok() {
        for root in &applied {
            if let Ok(answer) = kit::run(TOOL, &settle_arguments(root)) {
                settled.extend(answer["data"]["settled"].as_array().cloned().unwrap_or_default());
            }
        }
        data = listed(&paths)?;
    }
    data["settledByItself"] = Value::from(settled);
    crate::viewable::remember(files_named(&data));
    Ok(data)
}

/// Records the owner's pick in one repository: a try, "none", or several tries best first, with what they mean.
pub fn answer(repository: &str, id: &str, picks: &[String], used: &str, words: &str) -> Result<PickResult, Failure> {
    if !checks::plain_name(repository) {
        return Err(Failure::refused("that is not a repository's name"));
    }
    let root = roots()?
        .into_iter()
        .find(|(name, _)| name == repository)
        .map(|(_, path)| path)
        .ok_or_else(|| Failure::refused(format!("{repository} is not on the list")))?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, ANSWER).map_err(Failure::refused)?;
    let arguments = answer_arguments(&root, id, picks, used, words).map_err(Failure::refused)?;
    let outcome = Outcome::of(&kit::run(TOOL, &arguments)?);
    Ok(PickResult { ok: outcome.ok, refusal: outcome.refusal })
}

#[cfg(test)]
#[path = "tests/picks_page.rs"]
mod tests;
