//! The Pictures tab (0.177.0; the owner's cards of 14 Dec 2026: "the full tab", in `docs/handoff-2026-12-14-workshop-picture-cards.md`,
//! step 4): a mod's Workshop page pictures, drawn from the card list beside its page by the kit's `workshop-cards`. **Reading** is
//! `check` (reads); **Draw** is `draw --preview` (writes only into the kit's own preview folder in its cache); **Accept** is
//! `accept` (writes the previewed pictures and their records into the list's folder), each on a press, while the manifest calls it
//! `writes`. The window sends only the game, the repository, the mod and card names the last reading named: the card list is the
//! one the mod's page reading named, never a path from the window. No game is named here.
use super::*;
use crate::game_files_page;

/// The kit command that draws and checks page pictures.
pub const CARDS_TOOL: &str = "workshop-cards";
const MAX_CARDS: usize = 200;

/// Each mod's card list, as the last page reading named it, and the card names the last check named: all Accept may take.
/// A mod's card list and the card names its last check named.
type Remembered = (String, BTreeSet<String>);
static LISTS: Mutex<BTreeMap<(PathBuf, String), Remembered>> = Mutex::new(BTreeMap::new());

/// A card list's path as a page reading names it: a plain path inside the repository, ending in `.json`.
pub fn plain_list(path: &str) -> bool {
    !path.is_empty()
        && path.len() <= 400
        && path.ends_with(".json")
        && !path.contains([':', '\\'])
        && Path::new(path).components().all(|part| matches!(part, std::path::Component::Normal(_)))
}

/// A card's name as a card list allows it: what the kit makes a file name of.
pub fn card_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= MAX_MOD_NAME
        && name.as_bytes()[0].is_ascii_alphanumeric()
        && name.bytes().all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b))
}

fn cards_base(root: &Path, report: &str, list: &str) -> Args {
    Args::new(CARDS_TOOL, report).root(root).extend(["--list".to_owned(), list.to_owned()])
}

pub fn check_arguments(root: &Path, list: &str) -> Vec<String> {
    cards_base(root, "check", list).flag("--no-redact").json()
}

pub fn draw_arguments(root: &Path, list: &str) -> Vec<String> {
    cards_base(root, "draw", list).flag("--preview").flag("--no-redact").json()
}

pub fn accept_arguments(root: &Path, list: &str, cards: &[String]) -> Vec<String> {
    let mut arguments = cards_base(root, "accept", list);
    for card in cards {
        arguments = arguments.extend(["--card".to_owned(), card.clone()]);
    }
    arguments.flag("--no-redact").json()
}

/// The mod's card list, from a fresh page reading: none when its page has none beside it.
fn list_of(root: &Path, mod_: &str) -> Result<Option<String>, Failure> {
    let answer = kit::run(TOOL, &page_arguments(root, mod_, None))?;
    Outcome::required(&answer)?;
    Ok(answer["data"]["cards"].as_str().filter(|path| plain_list(path)).map(str::to_owned))
}

fn plain_file(file: &str) -> bool {
    !file.is_empty()
        && !file.contains([':', '\\'])
        && Path::new(file).components().all(|part| matches!(part, std::path::Component::Normal(_)))
}

/// Each card's picture as it is now, as a whole path (`current`), when its file is a plain path inside the repository and is there:
/// the window reads it through the screenshot reader and never joins a repository's folder itself.
pub fn with_current(root: &Path, mut data: Value) -> Value {
    if let Some(lists) = data["lists"].as_array_mut() {
        for list in lists {
            if let Some(cards) = list["cards"].as_array_mut() {
                for card in cards {
                    let current = card["file"]
                        .as_str()
                        .filter(|file| plain_file(file))
                        .map(|file| root.join(file))
                        .filter(|path| path.is_file())
                        .map(|path| path.to_string_lossy().into_owned());
                    card["current"] = json!(current);
                }
            }
        }
    }
    data
}

/// The pictures a check named, current and previewed, each a whole path, for the window to be handed through the screenshot reader.
pub fn files_named(root: &Path, data: &Value) -> Vec<PathBuf> {
    let cards =
        data["lists"].as_array().into_iter().flatten().flat_map(|list| list["cards"].as_array().into_iter().flatten());
    let mut files = Vec::new();
    for card in cards {
        if let Some(file) = card["file"].as_str().filter(|file| plain_file(file)) {
            files.push(root.join(file));
        }
        if let Some(preview) = card["preview"].as_str() {
            files.push(PathBuf::from(preview));
        }
    }
    files
}

fn card_names(data: &Value) -> BTreeSet<String> {
    data["lists"]
        .as_array()
        .into_iter()
        .flatten()
        .flat_map(|list| list["cards"].as_array().into_iter().flatten())
        .filter_map(|card| card["card"].as_str())
        .filter(|name| card_name(name))
        .map(str::to_owned)
        .collect()
}

/// Runs the check for the mod's list, remembers what it named, and gives the window its answer, with the list it read.
fn checked(root: &Path, mod_: &str, list: &str, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let answer = kit::run_hearing(CARDS_TOOL, &check_arguments(root, list), listener)?;
    Outcome::required(&answer)?;
    let data = with_current(root, answer["data"].clone());
    game_files_page::remember_shots(files_named(root, &data), Vec::new());
    if let Ok(mut lists) = LISTS.lock() {
        lists.insert((root.to_path_buf(), mod_.to_owned()), (list.to_owned(), card_names(&data)));
    }
    Ok(json!({"list": list, "check": data}))
}

/// The mod's pictures, card by card, with what has moved since each was drawn. Only reads.
pub fn read(game: &str, name: &str, mod_: &str, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    kit::reads_only(&kit::read_manifest()?, CARDS_TOOL, "check").map_err(Failure::refused)?;
    match list_of(&root, mod_)? {
        Some(list) => checked(&root, mod_, &list, listener),
        None => {
            if let Ok(mut lists) = LISTS.lock() {
                lists.remove(&(root.clone(), mod_.to_owned()));
            }
            Ok(json!({"list": null, "check": null}))
        }
    }
}

fn remembered(root: &Path, mod_: &str) -> Result<Remembered, Failure> {
    LISTS
        .lock()
        .ok()
        .and_then(|lists| lists.get(&(root.to_path_buf(), mod_.to_owned())).cloned())
        .ok_or_else(|| Failure::refused("read the mod's pictures first"))
}

/// Draws every card of the mod's list into the kit's preview folder, on the owner's press; then the fresh check.
pub fn draw(game: &str, name: &str, mod_: &str, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let (list, _) = remembered(&root, mod_)?;
    kit::allowed_by_manifest(&kit::read_manifest()?, CARDS_TOOL, "draw").map_err(Failure::refused)?;
    let drawn = kit::run_hearing(CARDS_TOOL, &draw_arguments(&root, &list), listener)?;
    let press = PressResult::of(&drawn);
    let reading = checked(&root, mod_, &list, listener)?;
    Ok(json!({"press": press, "reading": reading}))
}

/// Puts the previewed pictures of the cards named (every one previewed when none is named) in place, on the owner's press; the
/// kit refuses a preview that no longer matches its card. Then the fresh check.
pub fn accept(game: &str, name: &str, mod_: &str, cards: Vec<String>) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let (list, known) = remembered(&root, mod_)?;
    if cards.len() > MAX_CARDS || cards.iter().any(|card| !card_name(card) || !known.contains(card)) {
        return Err(Failure::refused("only a card the last reading named can be accepted: read the pictures again"));
    }
    kit::allowed_by_manifest(&kit::read_manifest()?, CARDS_TOOL, "accept").map_err(Failure::refused)?;
    let accepted = kit::run(CARDS_TOOL, &accept_arguments(&root, &list, &cards))?;
    let press = PressResult::of(&accepted);
    let reading = checked(&root, mod_, &list, None)?;
    Ok(json!({"press": press, "reading": reading}))
}
