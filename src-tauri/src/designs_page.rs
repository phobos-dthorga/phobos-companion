//! The Designs page (0.197.0; phobos-rimworld's slice dp-s3, the owner's go of 19 Dec 2026: "Go ahead with dp-s3"; that record's
//! DP10): how far along each design project is, slice by slice, and what each slice waits on, from the kit's `design-progress list`
//! over every repository on the owner's list and this program's own. It only reads; Home's "Needs you" rows come from the same answer.
//! A repository with no `config/designs` folder is not asked.
//!
//! Since 0.202.0 (phobos-rimworld's slice ho-s4, HO6 to HO8 of its `docs/development/design-handoffs.md`) it also reads one slice's
//! handoff, the prompt the page copies for a session, and the plan of what can run together. Both only read, while the kit's manifest
//! calls them `reads`; the page never writes a list, a card or a claim. **Save to the queue** writes one handoff's file in this
//! program's handoffs folder, through the kit's `design-progress queue-add` (kit 1.295.0), only on the owner's press and only
//! while the manifest calls it `writes`; the session-start hook then lists it.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit;
use serde_json::Value;
use std::path::{Path, PathBuf};

const TOOL: &str = "design-progress";
const LIST: &str = "list";
const HANDOFF: &str = "handoff";
const PLAN: &str = "plan";
const QUEUE_ADD: &str = "queue-add";
/// The folder a repository keeps its design lists in (phobos-modkit `docs/design-progress.md`).
const FOLDER: [&str; 2] = ["config", "designs"];
/// The longest slice ID the host passes on. The lists write IDs such as `ho-s4` or `wi-s2.3`.
const MAX_SLICE_ID: usize = 64;

/// Whether a repository keeps design lists: only those are asked.
pub fn has_designs(root: &Path) -> bool {
    FOLDER.iter().fold(root.to_path_buf(), |path, part| path.join(part)).is_dir()
}

/// The repositories asked: every one on the list, and this program's own, that keeps design lists.
fn repositories() -> Result<Vec<(String, PathBuf)>, Failure> {
    Ok(games::every_repository_here_and_own()?.into_iter().filter(|(_, path)| has_designs(path)).collect())
}

/// A slice or piece ID as the lists write them: lowercase letters, digits, `-` and `.`, opening with a letter, so it can never be
/// read as an option. Anything else is refused before it reaches the kit.
pub fn well_formed_slice(id: &str) -> bool {
    id.len() <= MAX_SLICE_ID
        && id.starts_with(|c: char| c.is_ascii_lowercase())
        && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-' || c == '.')
}

pub fn list_arguments(roots: &[PathBuf]) -> Vec<String> {
    Args::new(TOOL, LIST).roots(roots.iter().map(PathBuf::as_path)).json()
}

/// The handoff's arguments: the checked ID as the kit's one positional argument, and the slice's own repository.
pub fn handoff_arguments(root: &Path, id: &str) -> Vec<String> {
    Args::new(TOOL, HANDOFF).extend([id.to_owned()]).root(root).json()
}

pub fn plan_arguments(roots: &[PathBuf]) -> Vec<String> {
    Args::new(TOOL, PLAN).roots(roots.iter().map(PathBuf::as_path)).json()
}

/// Every design project in every repository that keeps them; an empty list of repositories when none does. The kit's progress
/// reaches the page's bar (0.201.0). `games` gives the entry each repository on the owner's list is under (0.206.0), so a test row or a
/// build in another repository opens that entry's Tests or Changes page.
pub fn read(listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let paths: Vec<PathBuf> = repositories()?.into_iter().map(|(_, path)| path).collect();
    if paths.is_empty() {
        return Ok(serde_json::json!({ "repositories": [] }));
    }
    let mut answer = kit::run_hearing(TOOL, &list_arguments(&paths), listener)?["data"].clone();
    if let Some(data) = answer.as_object_mut() {
        data.insert("games".to_owned(), serde_json::json!(games::game_of_each_repository()?));
    }
    Ok(answer)
}

/// Which repository a name means, among those that keep design lists: the host's check before anything is run for it.
fn repository_root(repository: &str) -> Result<PathBuf, Failure> {
    repositories()?
        .into_iter()
        .find(|(name, _)| name == repository)
        .map(|(_, root)| root)
        .ok_or_else(|| Failure::refused(format!("{repository:?} is not a repository that keeps design lists")))
}

/// The queue's arguments: the checked IDs and their own repository, and what several are called together. Who queued it is the kit's
/// default, this program.
pub fn queue_arguments(root: &Path, ids: &[String], name: &str, with_words: bool) -> Vec<String> {
    let args = Args::new(TOOL, QUEUE_ADD).extend(ids.iter().cloned()).root(root);
    let args = if name.is_empty() { args } else { args.given("--name", name) };
    (if with_words { args.flag("--with-words") } else { args }).json()
}

/// One slice's handoff (0.202.0, HO8): the kit's `design-progress handoff ID` for a repository that keeps design lists and a
/// well-formed ID, while the manifest calls it `reads`. Answers the report, which is the prompt the page copies, and the data, which
/// says whether it hands off to build or to plan. A slice the kit refuses still answers, with `data.ok` false and its reason.
pub fn handoff(repository: &str, id: &str) -> Result<Value, Failure> {
    if !well_formed_slice(id) {
        return Err(Failure::refused(format!("{id:?} is not a slice ID")));
    }
    let root = repository_root(repository)?;
    kit::reads_only(&*kit::read_manifest()?, TOOL, HANDOFF).map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &handoff_arguments(&root, id))?;
    Ok(serde_json::json!({ "report": answer["report"], "data": answer["data"] }))
}

/// Saves one slice's handoff in the queue (0.202.0, HO7), on the owner's press: the kit's `design-progress queue-add ID`, for a
/// repository that keeps design lists and a well-formed ID, only while the manifest calls it `writes`. It writes one file in this
/// program's handoffs folder and nothing else. A slice the kit refuses (built, or queued already and not taken) answers with
/// `ok` false, its reason and the handoff already waiting. Words of the owner's own go first in it, whole (0.250.0, What next): they are
/// sent to the tool, never put on its command line. Several slices become one handoff (0.252.0), which the kit refuses where one session
/// could not build them.
pub fn queue_add(repository: &str, ids: &[String], name: &str, words: &str) -> Result<Value, Failure> {
    if ids.is_empty() || ids.iter().any(|id| !well_formed_slice(id)) {
        return Err(Failure::refused(format!("{ids:?} are not slice IDs")));
    }
    let root = repository_root(repository)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, QUEUE_ADD).map_err(Failure::refused)?;
    let words = words.trim();
    let arguments = queue_arguments(&root, ids, name.trim(), !words.is_empty());
    let input = (!words.is_empty()).then_some(words.as_bytes());
    Ok(kit::run_with_input(TOOL, &arguments, None, input)?["data"].clone())
}

/// What can run together (0.202.0, HO4 and HO8): the kit's `design-progress plan` over every repository that keeps design lists,
/// while the manifest calls it `reads`. It takes some seconds, so the page's bar hears it while it waits its turn.
pub fn plan(listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let paths: Vec<PathBuf> = repositories()?.into_iter().map(|(_, path)| path).collect();
    if paths.is_empty() {
        return Ok(serde_json::json!({ "repositories": [], "waves": [], "heldBack": [], "waitingForGo": [] }));
    }
    kit::reads_only(&*kit::read_manifest()?, TOOL, PLAN).map_err(Failure::refused)?;
    Ok(kit::run_hearing(TOOL, &plan_arguments(&paths), listener)?["data"].clone())
}

#[cfg(test)]
#[path = "tests/designs_page.rs"]
mod tests;
