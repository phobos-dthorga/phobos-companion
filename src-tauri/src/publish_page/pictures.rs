//! The Pictures tab (0.177.0; the owner's cards of 14 Dec 2026: "the full tab", in `docs/history/handoff-2026-12-14-workshop-picture-cards.md`,
//! step 4): a mod's Workshop page pictures, drawn from the card list beside its page by the kit's `workshop-cards`. **Reading** is
//! `check` (reads); **Draw** is `draw --preview` (writes only into the kit's own preview folder in its cache); **Accept** is
//! `accept` (writes the previewed pictures and their records into the list's folder), each on a press, while the manifest calls it
//! `writes`; **Write the text** (0.179.0) is `write-text`, which writes each grid and facts card's words under its picture on the
//! mod's page, also on a press. The window sends only the game, the repository, the mod and card names the last reading named: the card list is the
//! one the mod's page reading named, never a path from the window. No game is named here.
//!
//! **The night queue** (0.180.0, kit 1.253.0): each reading also asks `gaps` for the grid tiles with no picture and where each is in
//! its night run; **Send to the night queue** is `request`, which only writes a night request file (a run waits for the owner's go),
//! and **Put the picks in their tiles** is `fill`, which names each arrived pick as its tile's icon. Only a tile the last reading
//! called a gap can be sent, each with the subject the owner typed.
use super::*;
use crate::game_files_page;

/// The kit command that draws and checks page pictures.
pub const CARDS_TOOL: &str = "workshop-cards";
const MAX_CARDS: usize = 200;

/// A mod's card list, the card names its last check named (all Accept may take), and the tiles its last reading called gaps, by
/// card and label (all the night queue may be sent).
type Remembered = (String, BTreeSet<String>, BTreeSet<(String, String)>);
/// The most tiles one night request takes, and the longest subject: the kit's own limits.
const MAX_NIGHT_TILES: usize = 100;
const MAX_SUBJECT: usize = 300;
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

fn with_cards(report: &str, root: &Path, list: &str, cards: &[String]) -> Vec<String> {
    let mut arguments = cards_base(root, report, list);
    for card in cards {
        arguments = arguments.extend(["--card".to_owned(), card.clone()]);
    }
    arguments.flag("--no-redact").json()
}

pub fn accept_arguments(root: &Path, list: &str, cards: &[String]) -> Vec<String> {
    with_cards("accept", root, list, cards)
}

/// The kit's `write-text` (0.179.0, kit 1.252.0): each grid and facts card's words written as text under its picture on the page.
pub fn write_text_arguments(root: &Path, list: &str, cards: &[String]) -> Vec<String> {
    with_cards("write-text", root, list, cards)
}

/// The kit's `gaps` (0.180.0): the grid tiles with no picture, each with where it is in its night run. Only reads.
pub fn gaps_arguments(root: &Path, list: &str) -> Vec<String> {
    cards_base(root, "gaps", list).flag("--no-redact").json()
}

/// The kit's `request` (0.180.0): a night request for the tiles sent on standard input; never starts a run.
pub fn request_arguments(root: &Path, list: &str) -> Vec<String> {
    cards_base(root, "request", list).flag("--stdin").flag("--no-redact").json()
}

/// The kit's `fill` (0.180.0): each arrived night pick named as its tile's icon.
pub fn fill_arguments(root: &Path, list: &str) -> Vec<String> {
    cards_base(root, "fill", list).flag("--no-redact").json()
}

/// The most tries shown for one tile (0.182.0): the kit lists twelve at most.
const MAX_TRIES_SHOWN: usize = 12;

/// Each tile's tries as whole paths (`tryWhole`, 0.182.0; the owner's answer "Show them on the tab too"), when each is a plain
/// path inside the repository and is there: the window reads them through the screenshot reader and never joins a folder itself.
pub fn with_tries(root: &Path, mut gaps: Value) -> (Value, Vec<PathBuf>) {
    let mut files = Vec::new();
    if let Some(tiles) = gaps["tiles"].as_array_mut() {
        for tile in tiles {
            let whole: Vec<PathBuf> = tile["tryFiles"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(Value::as_str)
                .filter(|file| plain_file(file))
                .map(|file| root.join(file))
                .filter(|path| path.is_file())
                .take(MAX_TRIES_SHOWN)
                .collect();
            tile["tryWhole"] = json!(whole.iter().map(|path| path.to_string_lossy().into_owned()).collect::<Vec<_>>());
            files.extend(whole);
        }
    }
    (gaps, files)
}

/// The states a tile may be sent in: a gap, or a tile whose every try the owner turned down (0.188.0, kit 1.262.0).
pub const ASKABLE: [&str; 2] = ["gap", "declined"];

/// The tiles a gaps reading calls askable, by card and label: the only ones the window may send.
pub fn gap_keys(gaps: &Value) -> BTreeSet<(String, String)> {
    gaps["tiles"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|tile| tile["state"].as_str().is_some_and(|state| ASKABLE.contains(&state)))
        .filter_map(|tile| Some((tile["card"].as_str()?.to_owned(), tile["label"].as_str()?.to_owned())))
        .filter(|(card, _)| card_name(card))
        .collect()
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
    // The night queue's reading; a kit that cannot give one leaves the tab as it was, with no queue.
    let gaps = kit::run(CARDS_TOOL, &gaps_arguments(root, list))
        .ok()
        .filter(|answer| answer["data"]["ok"] == true)
        .map(|answer| answer["data"].clone())
        .unwrap_or(Value::Null);
    let (gaps, tries) = with_tries(root, gaps);
    game_files_page::remember_shots(tries, Vec::new());
    if let Ok(mut lists) = LISTS.lock() {
        lists.insert((root.to_path_buf(), mod_.to_owned()), (list.to_owned(), card_names(&data), gap_keys(&gaps)));
    }
    Ok(json!({"list": list, "check": data, "gaps": gaps}))
}

/// The mod's pictures, card by card, with what has moved since each was drawn. Only reads.
pub fn read(game: &str, name: &str, mod_: &str, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    kit::reads_only(&*kit::read_manifest()?, CARDS_TOOL, "check").map_err(Failure::refused)?;
    match list_of(&root, mod_)? {
        Some(list) => checked(&root, mod_, &list, listener),
        None => {
            if let Ok(mut lists) = LISTS.lock() {
                lists.remove(&(root.clone(), mod_.to_owned()));
            }
            Ok(json!({"list": null, "check": null, "gaps": null}))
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
    let (list, _, _) = remembered(&root, mod_)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, CARDS_TOOL, "draw").map_err(Failure::refused)?;
    let drawn = kit::run_hearing(CARDS_TOOL, &draw_arguments(&root, &list), listener)?;
    let press = PressResult::of(&drawn);
    let reading = checked(&root, mod_, &list, listener)?;
    Ok(json!({"press": press, "reading": reading}))
}

/// Runs one of the kit's presses on the cards named (every one when none is named), only cards the last reading named; then the
/// fresh check. `accept` puts previewed pictures in place, and with them their words under each on the page; `write-text` writes
/// only the words (0.179.0). The kit refuses a preview that no longer matches its card, and a bold lead too long for a setup card.
fn pressed(game: &str, name: &str, mod_: &str, report: &str, cards: Vec<String>) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let (list, known, _) = remembered(&root, mod_)?;
    if cards.len() > MAX_CARDS || cards.iter().any(|card| !card_name(card) || !known.contains(card)) {
        return Err(Failure::refused("only a card the last reading named can be chosen: read the pictures again"));
    }
    kit::allowed_by_manifest(&*kit::read_manifest()?, CARDS_TOOL, report).map_err(Failure::refused)?;
    let arguments = if report == "accept" {
        accept_arguments(&root, &list, &cards)
    } else {
        write_text_arguments(&root, &list, &cards)
    };
    let answer = kit::run(CARDS_TOOL, &arguments)?;
    let press = PressResult::of(&answer);
    let reading = checked(&root, mod_, &list, None)?;
    Ok(json!({"press": press, "reading": reading}))
}

/// Puts the previewed pictures of the cards named in place, on the owner's press, with their words under each on the page.
pub fn accept(game: &str, name: &str, mod_: &str, cards: Vec<String>) -> Result<Value, Failure> {
    pressed(game, name, mod_, "accept", cards)
}

/// Writes the words of the cards named as text under their pictures on the mod's page, on the owner's press (0.179.0).
pub fn write_text(game: &str, name: &str, mod_: &str, cards: Vec<String>) -> Result<Value, Failure> {
    pressed(game, name, mod_, "write-text", cards)
}

// ---------------------------------------------------------------- the night queue (0.180.0)

/// One tile the window sends to the night queue: its card and label, as the last reading named it, and the owner's subject.
#[derive(Debug, Clone, serde::Deserialize, serde::Serialize)]
pub struct NightTile {
    pub card: String,
    pub label: String,
    pub subject: String,
}

/// The tiles a request may carry: at least one, each a gap the last reading named, once, with a subject of a sensible length.
pub fn sendable(tiles: &[NightTile], gaps: &BTreeSet<(String, String)>) -> Result<(), Failure> {
    if tiles.is_empty() || tiles.len() > MAX_NIGHT_TILES {
        return Err(Failure::refused(format!("send from 1 to {MAX_NIGHT_TILES} tiles")));
    }
    let mut seen = BTreeSet::new();
    for tile in tiles {
        let key = (tile.card.clone(), tile.label.clone());
        if !gaps.contains(&key) || !seen.insert(key) {
            return Err(Failure::refused(
                "only a tile the last reading called a gap can be sent, once: read the pictures again",
            ));
        }
        if tile.subject.trim().is_empty() || tile.subject.chars().count() > MAX_SUBJECT {
            return Err(Failure::refused(format!(
                "{}: say what is seen, in up to {MAX_SUBJECT} characters",
                tile.label
            )));
        }
    }
    Ok(())
}

/// Writes a night request for the tiles sent, on the owner's press: the kit adds entries to the next night's request file and
/// never starts a run. Then the fresh reading, where those tiles show as waiting.
pub fn send_to_night(game: &str, name: &str, mod_: &str, tiles: Vec<NightTile>) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let (list, _, gaps) = remembered(&root, mod_)?;
    sendable(&tiles, &gaps)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, CARDS_TOOL, "request").map_err(Failure::refused)?;
    let text =
        serde_json::to_vec(&json!({"night": null, "tiles": tiles})).map_err(|e| Failure::refused(e.to_string()))?;
    let answer = kit::run_with_input(CARDS_TOOL, &request_arguments(&root, &list), None, Some(&text))?;
    let press = PressResult::of(&answer);
    let reading = checked(&root, mod_, &list, None)?;
    Ok(json!({"press": press, "reading": reading, "written": answer["data"].clone()}))
}

/// Names each arrived night pick as its tile's icon, on the owner's press; then the fresh reading.
pub fn fill(game: &str, name: &str, mod_: &str) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let (list, _, _) = remembered(&root, mod_)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, CARDS_TOOL, "fill").map_err(Failure::refused)?;
    let answer = kit::run(CARDS_TOOL, &fill_arguments(&root, &list))?;
    let press = PressResult::of(&answer);
    let reading = checked(&root, mod_, &list, None)?;
    Ok(json!({"press": press, "reading": reading}))
}

// ---------------------------------------------------------------- the card list's form (0.178.0)

/// The largest card list the form reads or sends: far beyond any real one (the kit's own limit is the same).
pub const MAX_LIST_BYTES: usize = 1024 * 1024;

pub fn save_arguments(root: &Path, list: &str) -> Vec<String> {
    cards_base(root, "save", list).flag("--stdin").flag("--no-redact").json()
}

pub fn pictures_arguments(root: &Path, list: &str) -> Vec<String> {
    cards_base(root, "pictures", list).flag("--no-redact").json()
}

/// The card list itself, for the form: only the list the mod's page reading named, still inside the repository. Only reads.
pub fn list_text(game: &str, name: &str, mod_: &str) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let (list, _, _) = remembered(&root, mod_)?;
    let unreadable = |problem: std::io::Error| Failure::refused(format!("{list}: {problem}"));
    let whole = root.join(&list).canonicalize().map_err(unreadable)?;
    if !whole.starts_with(root.canonicalize().map_err(unreadable)?) {
        return Err(Failure::refused(format!("{list} is not inside the repository")));
    }
    if std::fs::metadata(&whole).map_err(unreadable)?.len() > MAX_LIST_BYTES as u64 {
        return Err(Failure::refused(format!("{list} is far larger than any card list")));
    }
    let text = std::fs::read_to_string(&whole).map_err(unreadable)?;
    let spec: Value = serde_json::from_str(&text).map_err(|e| Failure::refused(format!("{list} is not JSON: {e}")))?;
    Ok(json!({"list": list, "spec": spec}))
}

/// Each offered picture with its whole path (`whole`), remembered so the window may be handed it as a thumbnail.
pub fn with_whole(root: &Path, mut data: Value) -> (Value, Vec<PathBuf>) {
    let mut files = Vec::new();
    if let Some(pictures) = data["pictures"].as_array_mut() {
        for picture in pictures {
            let whole = picture["path"].as_str().filter(|path| plain_file(path)).map(|path| root.join(path));
            picture["whole"] = json!(whole.as_ref().map(|path| path.to_string_lossy().into_owned()));
            files.extend(whole);
        }
    }
    (data, files)
}

/// The pictures a tile may take: the mod's own, as the kit lists them. Only reads.
pub fn offered(game: &str, name: &str, mod_: &str) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let (list, _, _) = remembered(&root, mod_)?;
    kit::reads_only(&*kit::read_manifest()?, CARDS_TOOL, "pictures").map_err(Failure::refused)?;
    let answer = kit::run(CARDS_TOOL, &pictures_arguments(&root, &list))?;
    Outcome::required(&answer)?;
    let (data, files) = with_whole(&root, answer["data"].clone());
    game_files_page::remember_shots(files, Vec::new());
    Ok(data)
}

/// Saves the card list the form sends, on the owner's press: the kit writes it only when the whole list is sound. Then the fresh
/// check, so the cards whose words changed show as out of date.
pub fn save(game: &str, name: &str, mod_: &str, spec: Value) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let (list, _, _) = remembered(&root, mod_)?;
    if !spec.is_object() || !spec["cards"].is_array() {
        return Err(Failure::refused("that is not a card list"));
    }
    let text = serde_json::to_vec(&spec).map_err(|e| Failure::refused(e.to_string()))?;
    if text.len() > MAX_LIST_BYTES {
        return Err(Failure::refused("that card list is far larger than any real one"));
    }
    kit::allowed_by_manifest(&*kit::read_manifest()?, CARDS_TOOL, "save").map_err(Failure::refused)?;
    let saved = kit::run_with_input(CARDS_TOOL, &save_arguments(&root, &list), None, Some(&text))?;
    let press = PressResult::of(&saved);
    let reading = checked(&root, mod_, &list, None)?;
    Ok(json!({"press": press, "reading": reading}))
}
