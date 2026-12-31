//! Where people may give the author something (0.243.0; phobos-rimworld's slice cc-s18). The ways are data, `config/giving.json`, built
//! in: a way with no address is shown nowhere, and the window names a way, never an address.

use companion_core::failure::Failure;
use serde::{Deserialize, Serialize};

const WAYS: &str = include_str!("../../config/giving.json");
const MAX_NAME: usize = 60;

#[derive(Deserialize)]
struct Ways {
    ways: Vec<Row>,
}

#[derive(Deserialize)]
struct Row {
    id: String,
    name: String,
    begins: String,
    address: Option<String>,
}

/// A way to give that has an address.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Way {
    pub id: String,
    pub name: String,
    pub address: String,
}

/// Whether an address is one page of the service its row names, and nothing more.
fn sound(begins: &str, address: &str) -> bool {
    begins.starts_with("https://")
        && address.strip_prefix(begins).is_some_and(|name| {
            !name.is_empty()
                && name.len() <= MAX_NAME
                && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
        })
}

/// The ways with a sound address; any other is left out.
fn shown(text: &str) -> Vec<Way> {
    let rows = serde_json::from_str::<Ways>(text).map(|w| w.ways).unwrap_or_default();
    rows.into_iter()
        .filter_map(|row| {
            let address = row.address.filter(|a| sound(&row.begins, a))?;
            Some(Way { id: row.id, name: row.name, address })
        })
        .collect()
}

pub fn ways() -> Vec<Way> {
    shown(WAYS)
}

/// Opens one way's page in the browser, on a press.
pub fn open(id: &str) -> Result<(), Failure> {
    let way = ways().into_iter().find(|way| way.id == id);
    let way = way.ok_or_else(|| Failure::refused("that is not a way to give this program knows"))?;
    crate::links::hand_over(&way.address)
}

#[cfg(test)]
#[path = "tests/giving.rs"]
mod tests;
