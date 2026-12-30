//! The owner's list of games and their repositories. It holds personal paths, so it lives outside version control.

use crate::failure::{Failure, FailureCode};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};
use std::env;
use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};

const LIST_VARIABLE: &str = "PHOBOS_COMPANION_GAMES";
/// The kit's setting for the games list (phobos-modkit `games_list.py`), chosen in Settings.
const LIST_SETTING: &str = "companionGamesPath";
const SCHEMA_VERSION: u32 = 1;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct ListFile {
    schema_version: u32,
    root: Option<PathBuf>,
    games: Vec<ListedGame>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct ListedGame {
    id: String,
    name: String,
    repositories: Vec<PathBuf>,
    /// The game's Steam app ID, when its name is not enough to find it (0.22.0).
    #[serde(default)]
    steam_app_id: Option<u32>,
    /// Where the game keeps its files, by kind, when a guess from its name would miss them (0.22.0).
    #[serde(default)]
    places: BTreeMap<String, PathBuf>,
    /// A game, or a set of tools listed beside the games so their own work shows too (0.24.0); a game when the list says nothing.
    #[serde(default)]
    kind: GameKind,
}

/// What an entry on the list is (0.24.0, the owner: the Companion "as its own game"). Tools have repositories, changelogs and
/// history like any game, but no saves, log, running game or game files, so the pages for those say so instead of looking.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum GameKind {
    #[default]
    Game,
    Tools,
}

/// The kinds of place a game's entry may name (0.22.0; `docs/later.md`, item 5).
pub const PLACE_KINDS: [&str; 3] = ["data", "saves", "screenshots"];

/// Where a game keeps its files and how Steam knows it, as the owner's list gives them; empty when the list says nothing.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct GamePlaces {
    pub name: String,
    pub steam_app_id: Option<u32>,
    pub places: BTreeMap<String, PathBuf>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Repository {
    pub name: String,
    pub path: PathBuf,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Game {
    pub id: String,
    pub name: String,
    pub repositories: Vec<Repository>,
    pub kind: GameKind,
}

/// The list's place: the variable if set; else `.local/games.json` in the folder the program was built from, when it runs beside
/// it; else the list the person's settings name, when it is there (0.137.1: the kit's tools always read it, and a version built on
/// GitHub, which knows no repository on this PC, showed the owner an empty list instead); else `games.json` in this person's own
/// data folder (0.35.0, the release audit's A3).
fn list_path() -> PathBuf {
    let data = crate::installed().map(|installed| installed.data.as_path());
    list_path_from(
        env::var_os(LIST_VARIABLE).map(PathBuf::from),
        crate::from_build_folder().then(crate::repository_root),
        data.filter(|_| !crate::as_a_stranger()).and_then(named_in_settings),
        data,
    )
}

/// The games list the settings name, when there is a file there: a list that has gone is never a reason to show nothing.
pub fn named_in_settings(data: &Path) -> Option<PathBuf> {
    crate::plugins::central_value(LIST_SETTING, data)
        .map(PathBuf::from)
        .filter(|path| path.is_absolute() && path.is_file())
}

/// `list_path`, free of the environment, for its tests.
pub fn list_path_from(
    variable: Option<PathBuf>,
    built: Option<PathBuf>,
    named: Option<PathBuf>,
    data: Option<&Path>,
) -> PathBuf {
    variable
        .or_else(|| built.map(|root| root.join(".local").join("games.json")))
        .or(named)
        .or_else(|| data.map(|folder| folder.join("games.json")))
        .unwrap_or_else(|| crate::repository_root().join(".local").join("games.json"))
}

/// Starts an empty list where `list_path` looks (0.35.0, First steps), with the folder the person's projects are in, if they
/// chose one. Refused when a list is there already, or the folder is not a full path to a folder on this PC.
pub fn start(root: Option<&str>) -> Result<PathBuf, Failure> {
    start_at(&list_path(), root, Path::is_dir)
}

pub fn start_at(path: &Path, root: Option<&str>, exists: impl Fn(&Path) -> bool) -> Result<PathBuf, Failure> {
    if path.exists() {
        return Err(Failure::refused(format!("there is a games list at {} already", path.display())));
    }
    let root = root.map(|r| r.trim().trim_matches('"')).filter(|r| !r.is_empty());
    if let Some(root) = root
        && (!Path::new(root).is_absolute() || !exists(Path::new(root)))
    {
        return Err(Failure::refused(format!("{root} is not a folder on this PC")));
    }
    let mut document = serde_json::Map::new();
    document.insert("schema_version".into(), SCHEMA_VERSION.into());
    if let Some(root) = root {
        document.insert("root".into(), root.into());
    }
    document.insert("games".into(), serde_json::Value::Array(Vec::new()));
    let text = serde_json::to_string_pretty(&serde_json::Value::Object(document)).unwrap_or_default() + "\n";
    let failed =
        |problem: std::io::Error| Failure::new(FailureCode::WriteFailed, format!("{}: {problem}", path.display()));
    if let Some(folder) = path.parent() {
        fs::create_dir_all(folder).map_err(failed)?;
    }
    fs::write(path, text).map_err(failed)?;
    Ok(path.to_path_buf())
}

/// The games on the list, or None when there is no list yet.
pub fn load() -> Result<Option<Vec<Game>>, Failure> {
    let path = list_path();
    let unreadable =
        |detail: String| Failure::new(FailureCode::ListUnreadable, format!("{}: {detail}", path.display()));
    match fs::read_to_string(&path) {
        Ok(text) => parse(&text).map(Some).map_err(unreadable),
        Err(problem) if problem.kind() == ErrorKind::NotFound => Ok(None),
        Err(problem) => Err(unreadable(problem.to_string())),
    }
}

/// One game on the owner's list, or None when it is not there (or there is no list).
/// A listed game's places and Steam app ID; None when the game is not on the list. A place of a kind no page reads is refused.
pub fn places_of(id: &str) -> Result<Option<GamePlaces>, Failure> {
    let path = list_path();
    let unreadable =
        |detail: String| Failure::new(FailureCode::ListUnreadable, format!("{}: {detail}", path.display()));
    let text = match fs::read_to_string(&path) {
        Ok(text) => text,
        Err(problem) if problem.kind() == ErrorKind::NotFound => return Ok(None),
        Err(problem) => return Err(unreadable(problem.to_string())),
    };
    places_in(&text, id).map_err(unreadable)
}

/// `places_of`, from the list's text.
fn places_in(text: &str, id: &str) -> Result<Option<GamePlaces>, String> {
    let list: ListFile =
        serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|problem| problem.to_string())?;
    let Some(game) = list.games.into_iter().find(|game| game.id == id) else { return Ok(None) };
    if let Some(kind) = game.places.keys().find(|kind| !PLACE_KINDS.contains(&kind.as_str())) {
        return Err(format!("{id} names a place of kind {kind:?}; the kinds are {}", PLACE_KINDS.join(", ")));
    }
    Ok(Some(GamePlaces { name: game.name, steam_app_id: game.steam_app_id, places: game.places }))
}

pub fn find(id: &str) -> Result<Option<Game>, Failure> {
    Ok(load()?.unwrap_or_default().into_iter().find(|game| game.id == id))
}

/// Every repository of one game; none for a game not on the list.
pub fn repositories_of(id: &str) -> Result<Vec<Repository>, Failure> {
    Ok(find(id)?.map(|game| game.repositories).unwrap_or_default())
}

/// One of a game's repositories by name, refused in words when it is not one of the game's.
pub fn named_repository(id: &str, name: &str) -> Result<Repository, Failure> {
    repositories_of(id)?
        .into_iter()
        .find(|repository| repository.name == name)
        .ok_or_else(|| Failure::refused(format!("{name} is not one of this game's repositories")))
}

/// A repository to read from (0.196.0): one of the game's by name, or a submodule's checkout inside one, named
/// `REPOSITORY/PATH` (the code viewer's "Inside" commits, kit 1.280.0). Only for what reads: a page that changes anything asks
/// `named_repository`, so a submodule is never written to through it.
pub fn repository_to_read(id: &str, name: &str) -> Result<Repository, Failure> {
    let repositories = repositories_of(id)?;
    if let Some(found) = repositories.iter().find(|repository| repository.name == name) {
        return Ok(found.clone());
    }
    let refused =
        || Failure::refused(format!("{name} is not one of this game's repositories, nor a submodule inside one"));
    let path = repositories
        .iter()
        .filter_map(|repository| {
            let inside = name.strip_prefix(repository.name.as_str())?.strip_prefix('/')?;
            submodule_inside(&repository.path, inside)
        })
        .next()
        .ok_or_else(refused)?;
    Ok(Repository { name: name.to_owned(), path })
}

/// `root` joined with `inside` when `inside` is a submodule of root (or of a submodule of it, a level at a time), each listed in
/// its holder's `.gitmodules` and checked out there; None otherwise. Reads files only, never git.
pub fn submodule_inside(root: &Path, inside: &str) -> Option<PathBuf> {
    if !crate::checks::repository_file(inside) {
        return None;
    }
    let mut holder = root.to_path_buf();
    let mut rest = inside;
    while !rest.is_empty() {
        let listed = submodule_paths(&fs::read_to_string(holder.join(".gitmodules")).ok()?);
        let path = listed
            .into_iter()
            .filter(|path| rest == path || rest.starts_with(&format!("{path}/")))
            .max_by_key(String::len)?;
        holder = holder.join(&path);
        if !holder.join(".git").exists() {
            return None;
        }
        rest = rest[path.len()..].trim_start_matches('/');
    }
    Some(holder)
}

/// The `path = ...` lines of a `.gitmodules` file, each a plain path inside the repository.
fn submodule_paths(text: &str) -> Vec<String> {
    text.lines()
        .filter_map(|line| {
            let (key, value) = line.trim().split_once('=')?;
            (key.trim() == "path").then(|| value.trim().trim_matches('"').to_owned())
        })
        .filter(|path| crate::checks::repository_file(path))
        .collect()
}

/// Every repository of every game, each once, in the list's order.
pub fn every_repository() -> Result<Vec<Repository>, Failure> {
    let mut found: Vec<Repository> = Vec::new();
    for game in load()?.unwrap_or_default() {
        for repository in game.repositories {
            if !found.iter().any(|known| known.path == repository.path) {
                found.push(repository);
            }
        }
    }
    Ok(found)
}

/// Which entry on the list each repository is under, by names (0.206.0): a link into another repository opens that entry's pages. The
/// first entry naming a repository has it.
pub fn game_of_each_repository() -> Result<BTreeMap<String, String>, Failure> {
    Ok(by_repository(load()?.unwrap_or_default()))
}

fn by_repository(games: Vec<Game>) -> BTreeMap<String, String> {
    let mut found = BTreeMap::new();
    for game in games {
        for repository in game.repositories {
            found.entry(repository.name).or_insert_with(|| game.id.clone());
        }
    }
    found
}

/// Every repository on the list that is on this PC, and this program's own, each once, as (name, folder): the repositories the
/// Decisions, Picks and Designs pages read (0.197.0, gathered from three copies).
pub fn every_repository_here_and_own() -> Result<Vec<(String, std::path::PathBuf)>, Failure> {
    let mut found: Vec<(String, std::path::PathBuf)> =
        every_repository()?.into_iter().filter(|r| r.path.is_dir()).map(|r| (r.name, r.path)).collect();
    let own = crate::repository_root();
    if let Some(name) = own.canonicalize().ok().and_then(|p| p.file_name().map(|n| n.to_string_lossy().into_owned()))
        && !found.iter().any(|(known, _)| *known == name)
    {
        found.push((name, own));
    }
    Ok(found)
}

// ---------------------------------------------------------------- adding a game (0.31.0)

/// The longest id and name a new entry may have.
pub const MAX_ID: usize = 40;
pub const MAX_NAME: usize = 100;
/// Beside the list, the list as it was before the last game was added: one copy, replaced at each add.
pub const BEFORE_ADD: &str = "games.json.before-add";

/// A game to add to the list, as the owner chose it from Steam's (0.31.0, `docs/later.md` item 5: "Add a game from Steam").
#[derive(Debug, Clone, PartialEq, Eq, Deserialize, Serialize)]
pub struct NewGame {
    pub id: String,
    pub name: String,
    pub steam_app_id: Option<u32>,
    /// Its data folder, a full path, when the owner chose one.
    pub data: Option<String>,
    /// Folder names under the list's root.
    pub repositories: Vec<String>,
}

/// One entry already on the list: enough to say a Steam game is listed, and to keep ids apart. A project's folder may have a game's name.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Listed {
    pub id: String,
    pub name: String,
    pub steam_app_id: Option<u32>,
    pub kind: GameKind,
}

/// Where the list lives.
pub fn list_file() -> PathBuf {
    list_path()
}

fn read_list(text: &str) -> Result<ListFile, String> {
    serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|problem| problem.to_string())
}

/// The entries on the list and its root folder, as `listed` gives them.
pub type Listing = (Vec<Listed>, Option<PathBuf>);

/// The entries on the list, and its root, for the add dialog; None when there is no list.
pub fn listed() -> Result<Option<Listing>, Failure> {
    let path = list_path();
    let unreadable =
        |detail: String| Failure::new(FailureCode::ListUnreadable, format!("{}: {detail}", path.display()));
    let text = match fs::read_to_string(&path) {
        Ok(text) => text,
        Err(problem) if problem.kind() == ErrorKind::NotFound => return Ok(None),
        Err(problem) => return Err(unreadable(problem.to_string())),
    };
    let list = read_list(&text).map_err(unreadable)?;
    let games = list
        .games
        .into_iter()
        .map(|g| Listed { id: g.id, name: g.name, steam_app_id: g.steam_app_id, kind: g.kind })
        .collect();
    Ok(Some((games, list.root)))
}

/// An id a new entry may take: lower-case letters, digits and dashes, starting with a letter or digit.
pub fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= MAX_ID
        && id.chars().next().is_some_and(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
        && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

/// A repository named as a plain folder under the root: no separators, no `..`.
pub fn plain_folder(name: &str) -> bool {
    !name.is_empty() && name != "." && name != ".." && !name.contains(['/', '\\', ':']) && name.trim() == name
}

/// The list's new text with the game added, checked: the id and the Steam game are not on it yet, the name is one line, the data
/// folder and every repository are folders that exist (`exists` asks), and the new text reads back as a list holding the game.
/// The list's own order and fields are kept (serde_json's `preserve_order`).
pub fn with_game(text: &str, game: &NewGame, exists: impl Fn(&Path) -> bool) -> Result<String, String> {
    let list = read_list(text)?;
    let id = game.id.trim();
    if !valid_id(id) {
        return Err(format!(
            "{id:?} cannot be a game's id: up to {MAX_ID} lower-case letters, digits and dashes, starting with a letter or digit"
        ));
    }
    if let Some(taken) = list.games.iter().find(|g| g.id == id) {
        return Err(format!("the id {id} is already {}'s", taken.name));
    }
    let name = crate::checks::one_line(&game.name);
    if name.is_empty() || name.chars().count() > MAX_NAME {
        return Err(format!("a game's name is one line of up to {MAX_NAME} characters"));
    }
    if let Some(same) =
        list.games.iter().find(|g| g.kind == GameKind::Game && g.name.to_lowercase() == name.to_lowercase())
    {
        return Err(format!("{name} is already on the list, as {}", same.id));
    }
    if let Some(app) = game.steam_app_id
        && let Some(same) = list.games.iter().find(|g| g.steam_app_id == Some(app))
    {
        return Err(format!("Steam's game {app} is already on the list, as {}", same.id));
    }
    let data = match game.data.as_deref().map(|d| d.trim().trim_matches('"')).filter(|d| !d.is_empty()) {
        None => None,
        Some(data) => {
            let path = Path::new(data);
            if !path.is_absolute() {
                return Err(format!(
                    "the data folder must be a full path, such as C:\\Users\\you\\AppData\\LocalLow\\Maker\\Game; {data} is not"
                ));
            }
            if !exists(path) {
                return Err(format!("{data} is not a folder on this PC"));
            }
            Some(data.to_owned())
        }
    };
    for repository in &game.repositories {
        if !plain_folder(repository) {
            return Err(format!("{repository:?} is not a folder's name"));
        }
        let Some(root) = &list.root else {
            return Err("the list names no root folder, so a repository cannot be found by its name".to_owned());
        };
        if !exists(&root.join(repository)) {
            return Err(format!("{repository} is not a folder in {}", root.display()));
        }
    }
    let mut document: serde_json::Value =
        serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|problem| problem.to_string())?;
    let mut entry = serde_json::Map::new();
    entry.insert("id".into(), id.into());
    entry.insert("name".into(), name.clone().into());
    entry.insert("repositories".into(), game.repositories.clone().into());
    if let Some(app) = game.steam_app_id {
        entry.insert("steam_app_id".into(), app.into());
    }
    if let Some(data) = data {
        entry.insert("places".into(), serde_json::json!({ "data": data }));
    }
    document
        .get_mut("games")
        .and_then(serde_json::Value::as_array_mut)
        .ok_or("the list has no games")?
        .push(serde_json::Value::Object(entry));
    let written = serde_json::to_string_pretty(&document).map_err(|problem| problem.to_string())? + "\n";
    let read_back = parse(&written)?;
    if !read_back.iter().any(|g| g.id == id) {
        return Err("the new list did not read back with the game in it; nothing was written".to_owned());
    }
    Ok(written)
}

/// An id for a project's folder: its name in the id's own letters, with a number when another entry has it.
fn id_for(name: &str, taken: impl Fn(&str) -> bool) -> String {
    let mut id = String::new();
    for c in name.to_lowercase().chars() {
        if c.is_ascii_lowercase() || c.is_ascii_digit() {
            id.push(c);
        } else if !id.is_empty() && !id.ends_with('-') {
            id.push('-');
        }
    }
    let id: String = id.chars().take(MAX_ID - 4).collect();
    let id = Some(id.trim_matches('-')).filter(|id| !id.is_empty()).unwrap_or("project").to_owned();
    (2..).map(|n| format!("{id}-{n}")).find(|next| !taken(next)).filter(|_| taken(&id)).unwrap_or(id)
}

/// The list's new text with one project's folder added (0.240.0): an entry of its own, of the kind tools, since a project that is no
/// game has no saves or game files to look for. `repository` says whether a folder holds a git repository. Refused in words where it
/// holds none, or it or its name is on the list already: pages and answers name a repository by its folder's name.
pub fn with_folder(text: &str, folder: &str, repository: impl Fn(&Path) -> bool) -> Result<(String, String), String> {
    let folder = folder.trim().trim_matches('"').trim_end_matches(['/', '\\']);
    let path = Path::new(folder);
    let name = path.file_name().map(|name| name.to_string_lossy().into_owned()).unwrap_or_default();
    if !path.is_absolute() || name.is_empty() {
        return Err(format!("{folder} is not a project's folder"));
    }
    if !repository(path) {
        return Err(format!("{folder} is not kept with git: there is no .git in it"));
    }
    let games = parse(text)?;
    let same = |a: &str, b: &str| a.replace('\\', "/").to_lowercase() == b.replace('\\', "/").to_lowercase();
    for game in &games {
        for listed in &game.repositories {
            if same(&listed.path.to_string_lossy(), folder) {
                return Err(format!("{folder} is on your list already, under {}", game.name));
            }
            if same(&listed.name, &name) {
                return Err(format!(
                    "{} on your list has a folder called {name} already, and the pages tell them apart by that name",
                    game.name
                ));
            }
        }
    }
    // A game's own id is left for the game: a plugin that knows it by that id would take this folder for it.
    let id = id_for(&name, |id| {
        games.iter().any(|game| game.id == id)
            || crate::plugins::all().iter().any(|plugin| plugin.games.iter().any(|game| game == id))
    });
    let mut document: serde_json::Value =
        serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|problem| problem.to_string())?;
    document
        .get_mut("games")
        .and_then(serde_json::Value::as_array_mut)
        .ok_or("the list has no games")?
        .push(serde_json::json!({ "id": id, "name": name, "kind": GameKind::Tools, "repositories": [folder] }));
    let written = serde_json::to_string_pretty(&document).map_err(|problem| problem.to_string())? + "\n";
    if !parse(&written)?.iter().any(|game| game.id == id) {
        return Err("the new list did not read back with the project in it; nothing was written".to_owned());
    }
    Ok((written, id))
}

/// Adds a project's folder to the list, starting the list where there is none (0.240.0). Returns the list's path and the entry's id.
pub fn add_folder(folder: &str) -> Result<(PathBuf, String), Failure> {
    add_folder_at(&list_path(), folder)
}

pub fn add_folder_at(path: &Path, folder: &str) -> Result<(PathBuf, String), Failure> {
    let there = match fs::read_to_string(path) {
        Ok(text) => Some(text),
        Err(problem) if problem.kind() == ErrorKind::NotFound => None,
        Err(problem) => return Err(Failure::new(FailureCode::ListUnreadable, problem.to_string())),
    };
    // A list begun this way takes the folder's own parent as its root, so the projects beside it are offered with a game later.
    let empty = || {
        let root = Path::new(folder.trim().trim_matches('"')).parent().map(|parent| parent.display().to_string());
        serde_json::json!({ "schema_version": SCHEMA_VERSION, "root": root, "games": [] }).to_string()
    };
    let text = there.clone().unwrap_or_else(empty);
    let (written, id) = with_folder(&text, folder, |folder| folder.join(".git").exists()).map_err(Failure::refused)?;
    put(path, there.as_deref(), &written)?;
    Ok((path.to_path_buf(), id))
}

/// Writes the list: as it was, kept beside it when there was one (`BEFORE_ADD`), the new one written whole and then put in its place.
fn put(path: &Path, before: Option<&str>, written: &str) -> Result<(), Failure> {
    let folder = path.parent().map(Path::to_path_buf).unwrap_or_default();
    let failed = |problem: std::io::Error| Failure::new(FailureCode::WriteFailed, problem.to_string());
    fs::create_dir_all(&folder).map_err(failed)?;
    if let Some(before) = before {
        fs::write(folder.join(BEFORE_ADD), before).map_err(failed)?;
    }
    let fresh = folder.join("games.json.new");
    fs::write(&fresh, written).map_err(failed)?;
    fs::rename(&fresh, path).map_err(failed)
}

/// Adds a game to the list: the list as it was is kept beside it (`BEFORE_ADD`), the new one written whole and then put in its
/// place. Returns the list's path. Refused in words, writing nothing, when there is no list or the game cannot be added.
pub fn add(game: &NewGame) -> Result<PathBuf, Failure> {
    let path = list_path();
    let text = match fs::read_to_string(&path) {
        Ok(text) => text,
        Err(problem) if problem.kind() == ErrorKind::NotFound => {
            return Err(Failure::refused(format!(
                "there is no games list at {} yet; make one from config/games.example.json first",
                path.display()
            )));
        }
        Err(problem) => return Err(Failure::new(FailureCode::ListUnreadable, problem.to_string())),
    };
    let written = with_game(&text, game, Path::is_dir).map_err(Failure::refused)?;
    put(&path, Some(&text), &written)?;
    Ok(path)
}

/// Folders under the root that hold a git repository and no game on the list names, by name; for the add dialog's choices.
pub fn unlisted_repositories(root: &Path, listed: &[PathBuf]) -> Vec<String> {
    let Ok(entries) = fs::read_dir(root) else { return Vec::new() };
    let mut found: Vec<String> = entries
        .filter_map(Result::ok)
        .filter(|entry| entry.path().join(".git").exists())
        .map(|entry| entry.file_name().to_string_lossy().into_owned())
        .filter(|name| !listed.iter().any(|known| known.file_name().is_some_and(|f| f.to_string_lossy() == *name)))
        .collect();
    found.sort_by_key(|name| name.to_lowercase());
    found
}

/// Every repository path the list names, as written, for `unlisted_repositories`.
pub fn listed_repository_paths() -> Result<Vec<PathBuf>, Failure> {
    Ok(load()?.unwrap_or_default().into_iter().flat_map(|g| g.repositories.into_iter().map(|r| r.path)).collect())
}

fn parse(text: &str) -> Result<Vec<Game>, String> {
    let list: ListFile =
        serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|problem| problem.to_string())?;
    if list.schema_version != SCHEMA_VERSION {
        return Err(format!("schema_version {} is not one this program knows", list.schema_version));
    }
    let root = list.root.unwrap_or_default();
    let mut seen = HashSet::new();
    let mut games = Vec::with_capacity(list.games.len());
    for game in list.games {
        if !seen.insert(game.id.clone()) {
            return Err(format!("the id {} is listed twice", game.id));
        }
        let repositories = game.repositories.iter().map(|path| repository(&root, path)).collect();
        games.push(Game { id: game.id, name: game.name, repositories, kind: game.kind });
    }
    Ok(games)
}

fn repository(root: &Path, path: &Path) -> Repository {
    let name = path.file_name().map_or_else(|| path.display().to_string(), |n| n.to_string_lossy().into_owned());
    Repository { name, path: root.join(path) }
}

#[cfg(test)]
#[path = "tests/games.rs"]
mod tests;
