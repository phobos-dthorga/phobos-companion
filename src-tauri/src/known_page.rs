//! What is known about a test row, a version, a fault in the log or a mod (0.253.0; `docs/joined-statements.md`): the kit's `known`,
//! which only reads, joins the records that hold each part and says how sure every statement is. The host passes its answer through
//! and works nothing out. Two speeds: a page's one line for each thing, and everything about the one thing in the address.

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit;
use serde::Deserialize;
use serde_json::Value;
use std::path::PathBuf;

const TOOL: &str = "known";
const ROWS: &str = "rows";
const VERSIONS: &str = "versions";
const FAULTS: &str = "faults";
const MODS: &str = "mods";
/// The kinds of thing whose lines are asked for a page at a time. A test row's comes with its list (`test-pass report`).
const PAGED: [&str; 3] = [VERSIONS, FAULTS, MODS];
const MAX_ID: usize = 80;
const MAX_VERSION: usize = 40;
const MAX_ENTRY: usize = 400;

/// The one thing asked about, as the page's address names it. `repository` is given for a row and a version, which live in one.
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Thing {
    pub kind: String,
    pub repository: Option<String>,
    /// A row's number, a fault's signature or a mod's package ID.
    pub id: Option<String>,
    pub changelog: Option<String>,
    pub version: Option<String>,
    /// One entry of the version, by its opening words.
    pub entry: Option<String>,
}

impl Thing {
    /// What the reading is named by, so two asks for one thing join and two things never do.
    pub fn name(&self) -> String {
        let parts = [&self.repository, &self.id, &self.changelog, &self.version, &self.entry];
        let told: Vec<&str> = parts.iter().map(|part| part.as_deref().unwrap_or_default()).collect();
        format!("{}|{}", self.kind, told.join("|"))
    }

    /// Whether it lives in one repository.
    fn in_repository(&self) -> bool {
        [ROWS, VERSIONS].contains(&self.kind.as_str())
    }
}

/// The arguments for a page of lines: a repository's versions, or a game's faults or mods with each repository of ours beside it.
pub fn page_arguments(game: &str, kind: &str, roots: &[PathBuf]) -> Result<Vec<String>, Failure> {
    if !PAGED.contains(&kind) {
        return Err(Failure::refused(format!("{kind} is not a kind of thing with a page of lines")));
    }
    let asked = Args::new(TOOL, kind);
    let asked = if kind == VERSIONS { asked } else { asked.pair("--game", game) };
    Ok(asked.roots(roots.iter().map(PathBuf::as_path)).json())
}

/// The arguments for everything about one thing. Whatever the window sent is checked, and written as one argument each.
pub fn thing_arguments(game: &str, thing: &Thing, roots: &[PathBuf]) -> Result<Vec<String>, Failure> {
    let refuse = |what: &str| Failure::refused(format!("{what} does not name anything that can be asked about"));
    let id = || {
        thing.id.as_deref().filter(|id| id.len() <= MAX_ID && checks::plain_name(id)).ok_or_else(|| refuse("the ID"))
    };
    let roots = roots.iter().map(PathBuf::as_path);
    let asked = Args::new(TOOL, &thing.kind);
    let asked = match thing.kind.as_str() {
        ROWS => asked.roots(roots).given("--id", id()?),
        VERSIONS => {
            let changelog = thing.changelog.as_deref().filter(|path| checks::changelog_path(path));
            let version = thing.version.as_deref().filter(|text| one_line(text, MAX_VERSION));
            let asked = asked
                .roots(roots)
                .given("--changelog", changelog.ok_or_else(|| refuse("the changelog"))?)
                .given("--version", version.ok_or_else(|| refuse("the version"))?);
            match thing.entry.as_deref() {
                None | Some("") => asked,
                Some(entry) if one_line(entry, MAX_ENTRY) => asked.given("--entry", entry),
                Some(_) => return Err(refuse("the entry")),
            }
        }
        FAULTS => asked.pair("--game", game).roots(roots).given("--signature", id()?),
        MODS => asked.pair("--game", game).roots(roots).given("--mod", id()?),
        _ => return Err(refuse("the kind")),
    };
    Ok(asked.json())
}

/// One line of text, not empty and not longer than it may be.
fn one_line(text: &str, most: usize) -> bool {
    !text.trim().is_empty() && text.len() <= most && !text.contains(['\n', '\r', '\0'])
}

/// The one repository a thing lives in, or every one of the game's for a thing of the game's own.
fn roots(game: &str, repository: Option<&str>, one: bool) -> Result<Vec<PathBuf>, Failure> {
    if !one {
        let every = games::repositories_of(game)?;
        return Ok(every.into_iter().map(|found| found.path).filter(|path| path.is_dir()).collect());
    }
    let name = repository.ok_or_else(|| Failure::refused("no repository was named"))?;
    Ok(vec![games::named_repository(game, name)?.path])
}

/// The one line of everything a page lists that has one.
pub fn lines(
    game: &str,
    kind: &str,
    repository: Option<&str>,
    listener: Option<kit::Listener>,
) -> Result<Value, Failure> {
    let arguments = page_arguments(game, kind, &roots(game, repository, kind == VERSIONS)?)?;
    Ok(kit::run_hearing(TOOL, &arguments, listener)?["data"].clone())
}

/// Everything known about one thing.
pub fn about(game: &str, thing: &Thing, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let arguments = thing_arguments(game, thing, &roots(game, thing.repository.as_deref(), thing.in_repository())?)?;
    Ok(kit::run_hearing(TOOL, &arguments, listener)?["data"].clone())
}

#[cfg(test)]
#[path = "tests/known_page.rs"]
mod tests;
