//! A game's own tools, apart from the program (0.137.0, `docs/plugins.md`, slice 5; the owner's cards of 3 Dec 2026, "Fetched when
//! wanted" and own updates "Yes, on its own"). The installer carries a plain tool kit and `game-tools.json`, which says what each game's
//! package must be; the package itself is fetched when the plugin that uses it is on, and put here, beside the kit.
//!
//! **A package is taken only as the one this version was made with, by its hash, or signed by a key the program trusts itself**: never by
//! an author one of them vouches for, since these tools may write and start a game, as the kit's own do. **And only for a kit it was
//! checked with**, which it names: this program's kit is looked for there, so tools and kit of different versions never meet untried.
//!
//! Everything is in the program's own folder, under `game-tools/`: `installed.json` (written whole, `prefs`), `files/<game>/<name>/`, and
//! `in-use.json`, where a kit started by itself (an AI program's server) finds them. Beside the repository the program was built from,
//! the kit is whole and nothing of this is used.

use crate::failure::{Failure, FailureCode};
use crate::plugin_file::{self, Archive, File, Key, Proof};
use crate::plugin_list::{GameTools, List};
use crate::{kit, plugins, prefs};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

const FOLDER: &str = "game-tools";
const STATE: &str = "installed.json";
const IN_USE: &str = "in-use.json";
const VERSION: u64 = 1;
/// What the installer says of the packages it left out, beside its kit.
const APART: &str = "game-tools.json";
const PACK: &str = "pack.json";
const FORMAT: u64 = 1;
/// What a package's id begins with: how the public list withdraws one.
pub const ID: &str = "org.phobosdthorga.tools.";
const NOTICES: [&str; 2] = ["LICENSE", "THIRD_PARTY_NOTICES.md"];
pub const EXTENSION: &str = "zip";
/// Said of a package that is there and that this program's kit can't use, or that is not as it was.
const NEEDS: &str = "they must be fetched again";

/// One change at a time.
static CHANGING: Mutex<()> = Mutex::new(());
/// The folders whose every file was compared with its list since the program started: once is enough, and takes a moment.
static COMPARED: Mutex<BTreeSet<PathBuf>> = Mutex::new(BTreeSet::new());

// ---------------------------------------------------------------- what the installer says, and what a package says

/// `game-tools.json`: the kit the installer carries, and each game's package it left out.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Apart {
    pub version: u64,
    pub kit: String,
    pub packages: Vec<Made>,
}

/// The package this very version was made with, on its own release.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Made {
    pub game: String,
    pub name: String,
    pub version: String,
    pub file: String,
    pub bytes: u64,
    pub sha256: String,
}

/// `pack.json`. What a newer kit adds to it is passed over.
#[derive(Debug, Clone, PartialEq, Deserialize)]
struct Pack {
    format: u64,
    id: String,
    game: String,
    name: String,
    version: String,
    kits: Vec<String>,
    files: Vec<File>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct Record {
    version: String,
    /// Its folder under `files/<game>/`.
    folder: String,
    /// The hash of its `pack.json`, so what is there is known to be what was put in.
    list: String,
    /// Whose signature let it in, when it was not the one the program was made with.
    #[serde(default)]
    key: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct State {
    version: u64,
    #[serde(default)]
    games: BTreeMap<String, Record>,
}

impl Default for State {
    fn default() -> Self {
        Self { version: VERSION, games: BTreeMap::new() }
    }
}

/// Where a game's tools can come from.
#[derive(Debug, Clone, PartialEq)]
pub enum Source {
    /// This version's own release.
    Release(Made),
    /// The public list.
    Listed(GameTools),
}

impl Source {
    pub fn version(&self) -> &str {
        match self {
            Self::Release(made) => &made.version,
            Self::Listed(listed) => &listed.version,
        }
    }
}

/// How one game's tools stand, as the window shows it.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Standing {
    pub game: String,
    pub name: String,
    /// The plugin that uses them; they are fetched only while it is on.
    pub plugin: String,
    pub wanted: bool,
    /// The version in use; none while there is none this program can use.
    pub version: Option<String>,
    /// They came from the public list, after this version of the program was made.
    pub newer: bool,
    /// How large the file to fetch is.
    pub bytes: u64,
    /// What is wrong with the ones that are there, in words.
    pub problem: Option<String>,
}

// ---------------------------------------------------------------- the store

/// Where the packages are kept, what the installer says of them, whose signatures count, and what the public list said last.
#[derive(Debug, Clone)]
pub struct Store {
    root: PathBuf,
    apart: Apart,
    keys: Vec<Key>,
    list: List,
}

fn wrong(problem: impl std::fmt::Display, path: &Path) -> Failure {
    Failure::new(FailureCode::WriteFailed, format!("{}: {problem}", path.display()))
}

/// What this program's installer left out, when it runs from one; none beside a repository, whose kit is whole.
fn apart_here() -> Option<Apart> {
    let installed = crate::installed()?;
    (kit::runtime().source == "installed").then(|| apart(&installed.runtime)).flatten()
}

/// `game-tools.json` in a runtime folder; none when it is not there or not one this version reads.
pub fn apart(runtime: &Path) -> Option<Apart> {
    let said: Apart = serde_json::from_value(prefs::read_json(&runtime.join(APART)).ok()??).ok()?;
    (said.version == VERSION && !said.packages.is_empty()).then_some(said)
}

/// The plugin that comes with the program and brings a game's own tools.
fn plugin_of(game: &str) -> Option<&'static plugins::Plugin> {
    plugins::all().iter().find(|plugin| plugin.games.iter().any(|one| one == game))
}

/// The folders the kit is told of: the tools of every game whose plugin is on. Empty beside a repository.
pub fn folders() -> Vec<PathBuf> {
    Store::here().map(|store| store.in_use()).unwrap_or_default()
}

/// Why the kit has no such command, when it is one of a game whose tools are not here.
pub fn why_missing(command: &str) -> Option<String> {
    let store = Store::here()?;
    store
        .standing()
        .into_iter()
        .find(|one| one.version.is_none() && command.starts_with(&format!("{}-", one.game)))
        .map(|one| format!("{command} is one of {}'s own tools, which are not here yet (Settings, Plugins)", one.name))
}

impl Store {
    /// The store of this program, when its installer left tools out.
    pub fn here() -> Option<Self> {
        let apart = apart_here()?;
        let data = &crate::installed()?.data;
        Some(Self::new(data, apart, plugin_file::keys()))
    }

    pub fn new(data: &Path, apart: Apart, keys: Vec<Key>) -> Self {
        let list = List::kept(&crate::plugin_store::folder(data));
        Self { root: data.join(FOLDER), apart, keys, list }
    }

    fn state(&self) -> State {
        // A file that can't be read is as if nothing was there: the tools are fetched again.
        let held = prefs::read_json(&self.root.join(STATE)).ok().flatten();
        held.and_then(|held| serde_json::from_value::<State>(held).ok())
            .filter(|state| state.version == VERSION)
            .unwrap_or_default()
    }

    fn files(&self, game: &str) -> PathBuf {
        self.root.join("files").join(game)
    }

    fn wanted(&self, game: &str) -> bool {
        plugin_of(game).is_some_and(|plugin| plugins::is_on(&plugin.id))
    }

    /// One game's tools as they are here: the folder, when they can be used; why not, when something is there that can't.
    fn held(&self, game: &str, state: &State) -> Result<Option<(PathBuf, Record)>, String> {
        let Some(record) = state.games.get(game) else { return Ok(None) };
        if let Some(why) = self.list.withdrawn(&format!("{ID}{game}"), &record.version, record.key.as_deref()) {
            return Err(format!("version {} was withdrawn: {why}", record.version));
        }
        if record.key.as_ref().is_some_and(|key| !self.keys.iter().any(|trusted| trusted.public.trim() == key)) {
            return Err(format!("the key that signed them is no longer one the Companion trusts, so {NEEDS}"));
        }
        let folder = self.files(game).join(&record.folder);
        let bytes = fs::read(folder.join(PACK)).map_err(|_| format!("their files are not here, so {NEEDS}"))?;
        if plugin_file::sha256(&bytes) != record.list {
            return Err(format!("their list is not the one that was put in, so {NEEDS}"));
        }
        let pack = parse(&bytes)?;
        if !pack.kits.contains(&self.apart.kit) {
            return Err(format!("they are for another version of the Companion, so {NEEDS}"));
        }
        let mut compared = COMPARED.lock().unwrap_or_else(PoisonError::into_inner);
        if !compared.contains(&folder) {
            let same = |file: &File| {
                fs::read(folder.join(&file.path)).is_ok_and(|content| plugin_file::sha256(&content) == file.sha256)
            };
            if let Some(changed) = pack.files.iter().find(|file| !same(file)) {
                return Err(format!("{} is not as it was put in, so {NEEDS}", changed.path));
            }
            compared.insert(folder.clone());
        }
        Ok(Some((folder, record.clone())))
    }

    /// The folders of the tools in use: those that can be used, of games whose plugin is on.
    pub fn in_use(&self) -> Vec<PathBuf> {
        let state = self.state();
        let games = self.apart.packages.iter().filter(|made| self.wanted(&made.game));
        games.filter_map(|made| self.held(&made.game, &state).ok().flatten()).map(|(folder, _)| folder).collect()
    }

    /// How each game's tools stand.
    pub fn standing(&self) -> Vec<Standing> {
        let state = self.state();
        let one = |made: &Made| {
            let held = self.held(&made.game, &state);
            let record = held.as_ref().ok().and_then(Option::as_ref).map(|(_, record)| record);
            Standing {
                game: made.game.clone(),
                name: made.name.clone(),
                plugin: plugin_of(&made.game).map(|plugin| plugin.id.clone()).unwrap_or_default(),
                wanted: self.wanted(&made.game),
                version: record.map(|record| record.version.clone()),
                newer: record.is_some_and(|record| record.key.is_some()),
                bytes: made.bytes,
                problem: held.err(),
            }
        };
        self.apart.packages.iter().map(one).collect()
    }

    /// What to fetch for a game, the best first; nothing when the ones here are the newest there are for this program's kit. The
    /// newest comes first, and the one this version was made with stands behind it, for when the list's can't be had.
    pub fn sources(&self, game: &str) -> Vec<Source> {
        let Some(made) = self.apart.packages.iter().find(|made| made.game == game) else { return Vec::new() };
        let here = self.held(game, &self.state()).ok().flatten().map(|(_, record)| record.version);
        let listed = self.list.tools.iter().filter(|one| one.game == game && one.kits.contains(&self.apart.kit));
        let mut sources: Vec<Source> =
            listed.cloned().map(Source::Listed).chain([Source::Release(made.clone())]).collect();
        let id = format!("{ID}{game}");
        sources.retain(|source| {
            let version = plugin_file::version(source.version());
            version.is_some()
                && self.list.withdrawn(&id, source.version(), None).is_none()
                && here.as_deref().is_none_or(|here| version > plugin_file::version(here))
        });
        sources.sort_by_key(|source| std::cmp::Reverse(plugin_file::version(source.version())));
        sources
    }

    /// Reads a package's file and checks all of it: whose it is, whether it is for this program's kit, and every file in it.
    fn read(&self, bytes: &[u8]) -> Result<(Pack, Vec<u8>, Archive, Option<String>), String> {
        let mut files = plugin_file::unzipped(bytes, "a game's tools")?;
        let list = files.remove(PACK).ok_or(format!("it has no {PACK}, so it is not a game's tools"))?;
        let signature = files.remove(plugin_file::SIGNATURE).and_then(|bytes| String::from_utf8(bytes).ok());
        let pack = parse(&list)?;
        let made = self.apart.packages.iter().find(|made| made.game == pack.game);
        let made = made.ok_or(format!("it is for {}, whose tools this Companion has whole", pack.name))?;
        let own = plugin_file::sha256(bytes) == made.sha256;
        let proof = Proof { signature, ..Proof::default() };
        let key = if own { None } else { proof.signer(&list, &pack.id, &self.keys).map(|signer| signer.key) };
        if !own && key.is_none() {
            return Err(format!(
                "it is not the one this Companion was made with ({} {}), and no key the Companion trusts signed it",
                made.name, made.version
            ));
        }
        if !pack.kits.contains(&self.apart.kit) {
            return Err(format!("{}'s tools {} are for another version of the Companion", pack.name, pack.version));
        }
        if let Some(why) = self.list.withdrawn(&pack.id, &pack.version, key.as_deref()) {
            return Err(format!("version {} was withdrawn: {why}", pack.version));
        }
        plugin_file::same(&pack.files, &files)?;
        if !cfg!(windows) && files.keys().any(|path| path.starts_with(plugin_file::TOOLS) && path.ends_with(".exe")) {
            return Err(format!("{}'s tools {} are made for Windows", pack.name, pack.version));
        }
        Ok((pack, list, files, key))
    }

    /// Puts a package in, whole, in place of the one in use, which stays on disk until the program next starts: something may still
    /// be reading it. Which game's, and its version.
    pub fn put(&self, bytes: &[u8]) -> Result<(String, String), Failure> {
        let (pack, list, files, key) = self.read(bytes).map_err(Failure::refused)?;
        let _one = CHANGING.lock().unwrap_or_else(PoisonError::into_inner);
        let digest = plugin_file::sha256(&list);
        let name = format!("{}-{}", pack.version, &digest[..12]);
        let place = self.files(&pack.game).join(&name);
        let part = self.files(&pack.game).join(format!("{name}.part"));
        clear(&part)?;
        for (path, content) in files.iter().map(|(path, content)| (path.as_str(), content)).chain([(PACK, &list)]) {
            let target = part.join(path);
            target
                .parent()
                .map_or(Ok(()), fs::create_dir_all)
                .and_then(|()| fs::write(&target, content))
                .and_then(|()| runnable(&target, content))
                .map_err(|problem| wrong(problem, &target))?;
        }
        clear(&place)?;
        fs::rename(&part, &place).map_err(|problem| wrong(problem, &place))?;
        COMPARED.lock().unwrap_or_else(PoisonError::into_inner).remove(&place);
        let mut state = self.state();
        let record = Record { version: pack.version.clone(), folder: name, list: digest, key };
        state.games.insert(pack.game.clone(), record);
        prefs::write_json(&self.root.join(STATE), &json!(state))?;
        self.tell()?;
        Ok((pack.game, pack.version))
    }

    /// Writes which folders are in use, for a kit started by itself. Written only when it changed.
    pub fn tell(&self) -> Result<(), Failure> {
        let said = json!({"version": VERSION, "folders": self.in_use()});
        let file = self.root.join(IN_USE);
        if prefs::read_json(&file).ok().flatten().as_ref() == Some(&said) {
            return Ok(());
        }
        prefs::write_json(&file, &said)?;
        // Runs of the kit begun with other tools go now, rather than when one is next asked (0.215.0).
        crate::ready::HERE.let_go();
        Ok(())
    }

    /// Takes away what is no longer used, as the program starts and before anything reads them: older versions, and a half-written one.
    pub fn tidy(&self) {
        let state = self.state();
        for made in &self.apart.packages {
            let kept = state.games.get(&made.game).map(|record| record.folder.clone());
            let Ok(entries) = fs::read_dir(self.files(&made.game)) else { continue };
            for entry in entries.filter_map(Result::ok) {
                if Some(entry.file_name().to_string_lossy().into_owned()) != kept {
                    // One that can't go now goes another time.
                    let _ = fs::remove_dir_all(entry.path());
                }
            }
        }
    }
}

/// Whether a file on the public list is what its line says, and may come by itself: read as a Companion with a kit it names would.
#[cfg(test)]
pub(crate) fn sound(bytes: &[u8], listed: &GameTools, keys: &[Key]) -> Result<(), String> {
    let kit = listed.kits.first().ok_or("it names no kit")?.clone();
    let made = Made {
        game: listed.game.clone(),
        name: listed.name.clone(),
        version: kit.clone(),
        file: String::new(),
        bytes: 0,
        sha256: String::new(),
    };
    let apart = Apart { version: VERSION, kit, packages: vec![made] };
    let store = Store { root: PathBuf::new(), apart, keys: keys.to_vec(), list: List::default() };
    let (pack, ..) = store.read(bytes)?;
    let same = pack.version == listed.version && pack.kits == listed.kits;
    if same { Ok(()) } else { Err("its line says another version, or other kits".into()) }
}

/// A program out of a package may be run (0.255.0): Linux asks for that in the file's own rights, which a package does not carry.
#[cfg(unix)]
fn runnable(file: &Path, content: &[u8]) -> std::io::Result<()> {
    use std::os::unix::fs::PermissionsExt;
    if content.starts_with(b"\x7fELF") { fs::set_permissions(file, fs::Permissions::from_mode(0o755)) } else { Ok(()) }
}

#[cfg(not(unix))]
fn runnable(_file: &Path, _content: &[u8]) -> std::io::Result<()> {
    Ok(())
}

/// Removes a folder of the store's own; one that is not there is already removed.
fn clear(folder: &Path) -> Result<(), Failure> {
    match fs::remove_dir_all(folder) {
        Err(problem) if problem.kind() != std::io::ErrorKind::NotFound => Err(wrong(problem, folder)),
        _ => Ok(()),
    }
}

/// `pack.json`, read and checked by itself; what is wrong, in words.
fn parse(bytes: &[u8]) -> Result<Pack, String> {
    let head: Value =
        serde_json::from_slice(bytes).map_err(|problem| format!("its {PACK} can't be read ({problem})"))?;
    if head["format"].as_u64() != Some(FORMAT) {
        return Err("it is made for a newer Companion".into());
    }
    let pack: Pack =
        serde_json::from_slice(bytes).map_err(|problem| format!("its {PACK} can't be used ({problem})"))?;
    let sound = crate::games::valid_id(&pack.game)
        && pack.id == format!("{ID}{}", pack.game)
        && plugin_file::line(&pack.name, plugin_file::MAX_NAME)
        && plugin_file::version(&pack.version).is_some()
        && !pack.files.is_empty();
    if !sound {
        return Err(format!("its {PACK} does not say whose tools they are"));
    }
    let own = format!("games/{}/", pack.game);
    for file in &pack.files {
        plugin_file::plain_path(&file.path)?;
        let placed = file.path.starts_with(&own)
            || file.path.starts_with(plugin_file::TOOLS)
            || NOTICES.contains(&file.path.as_str());
        if !placed {
            return Err(format!("it lists {}, which has no place in a game's tools", file.path));
        }
    }
    Ok(pack)
}

#[cfg(test)]
#[path = "tests/game_tools.rs"]
mod tests;
