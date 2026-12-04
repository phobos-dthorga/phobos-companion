//! The plan of a plugin's job (0.139.0, `docs/plugin-abilities.md`, slice 6): exactly what it would do, which files it would put where,
//! what it would offer on Picks, how long it may take and the most it says it could cost. The person sees all of it before they say
//! yes, so it is read as strictly as a plugin's list. The tool kit's `plugins try` follows these rules for authors, and its
//! `fixtures/plugins/plans.json` holds both to the same answers: a rule changed here is changed there.

use crate::checks;
use crate::plugin_file::{Asks, MAX_LINE, line, plain_path};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeSet;

const MAX_DOES: usize = 40;
const MAX_FILES: usize = 1000;
const MAX_PICKS: usize = 200;
const MAX_OWN: usize = 256 * 1024;
const MAX_MINUTES: u64 = 24 * 60;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Plan {
    /// What it would do, a plain line each.
    pub does: Vec<String>,
    /// The longest it may take: it is ended then.
    pub minutes: u64,
    /// Every file it would put in a repository.
    #[serde(default)]
    pub files: Vec<File>,
    /// Every pick it would offer on the Picks page.
    #[serde(default)]
    pub picks: Vec<Pick>,
    #[serde(default)]
    pub cost: Option<Cost>,
    /// The plugin's own words to itself, handed back when the job is done as it was planned.
    #[serde(default)]
    pub own: Value,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct File {
    /// Which one, by its name on the games list.
    pub repository: String,
    pub path: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Pick {
    pub repository: String,
    pub id: String,
    pub title: String,
}

/// The most it says it could cost: nothing here can measure it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Cost {
    pub most: String,
    pub currency: String,
}

/// An amount such as "1.50", kept as it was written.
pub fn money(text: &str) -> bool {
    let digits = |part: &str| part.bytes().all(|b| b.is_ascii_digit());
    text.split_once('.')
        .is_some_and(|(whole, part)| (1..=6).contains(&whole.len()) && part.len() == 2 && digits(whole) && digits(part))
}

/// A pick's id, as the tool kit's picks file allows one.
fn pick_id(id: &str) -> bool {
    let plain = |b: u8| b.is_ascii_lowercase() || b.is_ascii_digit();
    (1..=80).contains(&id.len())
        && plain(id.as_bytes()[0])
        && id.bytes().all(|b| plain(b) || matches!(b, b'.' | b'_' | b'-'))
}

/// The plan in a tool's answer, read and checked; what is wrong, in words.
pub fn read(value: &Value, asks: &Asks) -> Result<Plan, String> {
    let plan: Plan = serde_json::from_value(value.clone()).map_err(|why| format!("its plan can't be read ({why})"))?;
    check(&plan, asks).map(|()| plan)
}

fn check(plan: &Plan, asks: &Asks) -> Result<(), String> {
    if !(1..=MAX_DOES).contains(&plan.does.len()) || !plan.does.iter().all(|said| line(said, MAX_LINE)) {
        return Err(format!("its plan must say what it does in 1 to {MAX_DOES} plain lines"));
    }
    if !(1..=MAX_MINUTES).contains(&plan.minutes) {
        return Err(format!("its plan must say the longest it may take, from 1 to {MAX_MINUTES} minutes"));
    }
    if plan.files.len() > MAX_FILES || plan.picks.len() > MAX_PICKS {
        return Err(format!("its plan names more than {MAX_FILES} files or {MAX_PICKS} picks"));
    }
    if !(plan.files.is_empty() && plan.picks.is_empty()) && asks.changes.is_none() {
        return Err("its plan would change a repository, and the plugin doesn't ask for that".into());
    }
    let repositories = plan.files.iter().map(|file| &file.repository).chain(plan.picks.iter().map(|p| &p.repository));
    if let Some(none) = repositories.into_iter().find(|name| !checks::plain_name(name)) {
        return Err(format!("its plan names a repository {:?}, which there can't be", checks::one_line(none)));
    }
    let mut seen = BTreeSet::new();
    for file in &plan.files {
        plain_path(&file.path)?;
        if !seen.insert((&file.repository, file.path.to_ascii_lowercase())) {
            return Err(format!("its plan names {} twice", file.path));
        }
    }
    let mut seen = BTreeSet::new();
    for pick in &plan.picks {
        if !pick_id(&pick.id) || !line(&pick.title, MAX_LINE) || !seen.insert((&pick.repository, &pick.id)) {
            return Err("a pick of its plan has no id or no title it may, or is named twice".into());
        }
    }
    if let Some(cost) = &plan.cost {
        if asks.money.is_none() {
            return Err("its plan would spend money, and the plugin doesn't ask for that".into());
        }
        if !money(&cost.most) || cost.currency.len() != 3 || !cost.currency.bytes().all(|b| b.is_ascii_uppercase()) {
            return Err("its plan doesn't say plainly what it could cost".into());
        }
    }
    if plan.own.to_string().len() > MAX_OWN {
        return Err(format!("its plan keeps more than {} KB for itself", MAX_OWN / 1024));
    }
    Ok(())
}

#[cfg(test)]
#[path = "tests/plugin_plan.rs"]
mod tests;
