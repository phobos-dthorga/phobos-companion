//! The licence texts of everything the program carries (0.216.0; the owner's screen note of 24 Dec 2026: "Isn't this a bit of a
//! liability issue?"). The installer puts them beside the program, written by the tool kit's `licence-texts` from the lock files
//! (`config/licence-texts.json`): one page for people, and the same as data, which About lists and opens. It only reads.

use companion_core::failure::{Failure, FailureCode};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

const FOLDER: &str = "licences";
const DATA: &str = "licences.json";
const PAGE: &str = "THIRD_PARTY_LICENCES.txt";
const VERSION: u64 = 1;

/// The file as the tool kit writes it.
#[derive(Debug, Deserialize)]
struct Written {
    version: u64,
    components: Vec<Component>,
    texts: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Component {
    pub name: String,
    pub version: String,
    pub licence: String,
    pub source: String,
    /// Which part of the program carries it, in words.
    pub part: String,
    pub note: String,
    /// The places of its texts in the file's list.
    pub texts: Vec<usize>,
}

/// What About's Built with tab lists.
#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct Licences {
    /// The page for people, whole.
    pub page: String,
    pub components: Vec<Component>,
}

fn folder(runtime: Option<&Path>) -> Result<PathBuf, Failure> {
    let folder = runtime.map(|runtime| runtime.join(FOLDER));
    folder.filter(|folder| folder.join(DATA).is_file()).ok_or_else(|| {
        let place = runtime.map(|r| r.join(FOLDER).display().to_string()).unwrap_or_default();
        Failure::new(FailureCode::Unreadable, format!("{DATA} is not in {place}"))
    })
}

fn written(folder: &Path) -> Result<Written, Failure> {
    let wrong =
        |problem: String| Failure::new(FailureCode::Unreadable, format!("{}: {problem}", folder.join(DATA).display()));
    let bytes = fs::read(folder.join(DATA)).map_err(|problem| wrong(problem.to_string()))?;
    let file: Written = serde_json::from_slice(&bytes).map_err(|problem| wrong(problem.to_string()))?;
    let whole = file.version == VERSION
        && !file.components.is_empty()
        && file.components.iter().all(|one| !one.texts.is_empty() && one.texts.iter().all(|at| *at < file.texts.len()));
    if whole { Ok(file) } else { Err(wrong("something in it has no licence text".into())) }
}

/// Everything the program carries, and where the page with every text is.
pub fn read(runtime: Option<&Path>) -> Result<Licences, Failure> {
    let folder = folder(runtime)?;
    Ok(Licences { page: folder.join(PAGE).display().to_string(), components: written(&folder)?.components })
}

/// The texts one of them came with, by its place in the list.
pub fn texts(runtime: Option<&Path>, component: usize) -> Result<Vec<String>, Failure> {
    let mut file = written(&folder(runtime)?)?;
    let places =
        file.components.get(component).ok_or_else(|| Failure::refused("nothing carried has that place in the list"))?;
    Ok(places.texts.clone().into_iter().map(|at| std::mem::take(&mut file.texts[at])).collect())
}

#[cfg(test)]
#[path = "tests/licences.rs"]
mod tests;
