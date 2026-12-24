//! A mod's web pages, opened on a press (phobos-rimworld's slice cg-s2): its Workshop page in the Steam client or the browser, and the
//! address its own files give. One place for every page that names a mod.
//!
//! Only what the kit's own answers named in this run is opened, never an address a page typed: a Workshop number builds its two
//! addresses here, and a mod's own address has to be one a listing gave.

use std::collections::BTreeSet;
use std::sync::Mutex;

use serde_json::Value;

use crate::mod_list_page::workshop_number;
use companion_core::failure::Failure;

/// Every Workshop number an answer named in this run of the program.
static ITEMS: Mutex<BTreeSet<String>> = Mutex::new(BTreeSet::new());
/// Every web address a listing gave as a mod's own.
static ADDRESSES: Mutex<BTreeSet<String>> = Mutex::new(BTreeSet::new());

const MAX_ADDRESS: usize = 500;

fn held(set: &Mutex<BTreeSet<String>>) -> std::sync::MutexGuard<'_, BTreeSet<String>> {
    set.lock().unwrap_or_else(std::sync::PoisonError::into_inner)
}

/// Remembers the Workshop numbers an answer named; anything of another shape is passed over.
pub fn remember_items(numbers: impl IntoIterator<Item = String>) {
    held(&ITEMS).extend(numbers.into_iter().filter(|n| workshop_number(n)));
}

/// Whether every one of these numbers was named in this run.
pub fn items_known<'a>(numbers: impl IntoIterator<Item = &'a String>) -> bool {
    let known = held(&ITEMS);
    numbers.into_iter().all(|n| known.contains(n))
}

/// Remembers every page and number a listing of mods gives, each copy's too.
pub fn remember_listing(listing: &Value) {
    let rows = |value: &Value| value.as_array().map_or(&[][..], Vec::as_slice).to_vec();
    let text = |value: &Value| value.as_str().map(str::to_owned);
    for row in rows(&listing["mods"]) {
        remember_items(text(&row["workshop_id"]));
        remember_items(rows(&row["copies"]).iter().filter_map(|c| text(&c["workshop_id"])));
        held(&ADDRESSES).extend(
            rows(&row["links"])
                .iter()
                .filter(|l| l["kind"] == "own")
                .filter_map(|l| text(&l["url"]))
                .filter(|address| web_address(address)),
        );
    }
}

/// A plain web address: http or https, no spaces, quotes or control characters, and not too long to be one.
pub fn web_address(text: &str) -> bool {
    let rest = text.strip_prefix("https://").or_else(|| text.strip_prefix("http://"));
    rest.is_some_and(|r| r.starts_with(|c: char| c.is_ascii_alphanumeric()))
        && text.len() <= MAX_ADDRESS
        && text.chars().all(|c| !c.is_whitespace() && !c.is_control() && !"\"'<>`\\".contains(c))
}

/// The address a press opens: `steam` and `browser` take a Workshop number, `own` a mod's own address.
pub fn address_of(kind: &str, what: &str) -> Result<String, Failure> {
    match kind {
        "steam" | "browser" if workshop_number(what) && held(&ITEMS).contains(what) => Ok(if kind == "steam" {
            format!("steam://url/CommunityFilePage/{what}")
        } else {
            format!("https://steamcommunity.com/sharedfiles/filedetails/?id={what}")
        }),
        "steam" | "browser" => Err(Failure::refused("only a Workshop page the tools named can be opened")),
        "own" if web_address(what) && held(&ADDRESSES).contains(what) => Ok(what.to_owned()),
        "own" => Err(Failure::refused("only an address a mod's own files give can be opened")),
        _ => Err(Failure::refused("that is not a page this opens")),
    }
}

pub fn open(kind: &str, what: &str) -> Result<(), Failure> {
    hand_over(&address_of(kind, what)?)
}

/// Hands an address built here to the system: a `steam://` one to the Steam client, a web one to the browser.
pub fn hand_over(address: &str) -> Result<(), Failure> {
    companion_core::process::open_address(address)
        .map_err(|problem| Failure::refused(format!("the page could not be opened: {problem}")))
}

#[cfg(test)]
#[path = "tests/links.rs"]
mod tests;
