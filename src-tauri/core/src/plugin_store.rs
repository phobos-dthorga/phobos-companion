//! Plugins a person installed from a file (0.134.0, `docs/plugins.md`, slice 2): where they are kept, what was allowed, and each
//! step from a file to a plugin that is on. **Looking at a file, installing it and allowing it are separate steps**, each its own
//! press: looking writes only a copy to read again, installing runs nothing, and what it may do is what the person allowed. Until
//! plugins open to everyone, only one signed with a trusted key installs.
//!
//! Everything is in the program's own folder, under `plugins/`: `installed.json` (written whole, `prefs`), `files/<id>/<version>/`,
//! `kept/<id>/` (each plugin's own folder) and `looked/` (the file last looked at). One older version is kept to go back to.

use crate::failure::{Failure, FailureCode};
use crate::plugin_file::{self, Key, MANIFEST, Manifest, Package, SIGNATURE};
use crate::{checks, prefs};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

const FOLDER: &str = "plugins";
const STATE: &str = "installed.json";
const VERSION: u64 = 1;
/// One change at a time: two presses never write over each other.
static CHANGING: Mutex<()> = Mutex::new(());

/// What is kept of one installed plugin.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct Record {
    pub current: String,
    #[serde(default)]
    pub previous: Option<String>,
    /// The person's switch. It runs only while everything it needs is allowed too.
    #[serde(default)]
    pub on: bool,
    /// What the person allowed (`Manifest::needs`).
    #[serde(default)]
    pub allowed: BTreeSet<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct State {
    version: u64,
    #[serde(default)]
    plugins: BTreeMap<String, Record>,
    /// Every version ever installed here, with its `plugin.json`'s hash: a version's content never changes under one number, even
    /// after the plugin was removed.
    #[serde(default)]
    seen: BTreeMap<String, BTreeMap<String, String>>,
}

impl Default for State {
    fn default() -> Self {
        Self { version: VERSION, plugins: BTreeMap::new(), seen: BTreeMap::new() }
    }
}

// ---------------------------------------------------------------- what the window is told

/// What a plugin is, adds and asks for: the one card shown before installing it and after.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Card {
    pub id: String,
    pub name: String,
    pub author: String,
    pub version: String,
    pub summary: String,
    pub signed_by: Option<String>,
    pub themes: Vec<String>,
    pub guide: usize,
    /// Its own pages, by what the page list calls each.
    pub pages: Vec<String>,
    pub questions: Vec<Question>,
    pub asks: Vec<Ask>,
}

/// One question its tools answer, and whether answering goes online.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Question {
    pub question: String,
    pub online: bool,
}

/// One thing it needs allowed. `kind` is tools, pages, games, repositories, folder, online or program; the last two name which, and why.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Ask {
    pub kind: String,
    pub name: Option<String>,
    pub why: Option<String>,
    pub allowed: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Standing {
    New,
    Newer,
    Older,
    Same,
}

/// A file looked at: its card, how it stands beside what is installed, and why it can't be installed when it can't.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Looked {
    /// What names this very file when the person presses Install: its hash.
    pub token: String,
    pub file: String,
    pub card: Card,
    pub standing: Standing,
    pub installed: Option<String>,
    pub refusal: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct GuideFile {
    pub name: String,
    pub text: String,
}

/// One installed plugin as it stands.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Installed {
    pub id: String,
    /// None when its files can't be read; `problem` says why.
    pub card: Option<Card>,
    pub version: String,
    pub previous: Option<String>,
    pub on: bool,
    /// It asks for something not yet allowed, so it does nothing.
    pub waits: bool,
    pub problem: Option<String>,
    /// How many files it keeps in its own folder.
    pub kept: usize,
    /// Its Guide entries, while it is on.
    pub guide: Vec<GuideFile>,
    /// Its own pages, while it is on.
    pub pages: Vec<OwnPage>,
}

/// One page of a plugin's own, for the page list.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct OwnPage {
    pub name: String,
    pub title: String,
    pub game: Option<String>,
}

/// A page about to be opened: what its frame may load, every file as the signed list says it is.
#[derive(Debug, Clone)]
pub struct PageFiles {
    pub version: String,
    pub plugin: String,
    pub title: String,
    /// The file it starts with, and all of them, by their path inside `pages/`.
    pub start: String,
    pub files: BTreeMap<String, Vec<u8>>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Status {
    /// Whether this version trusts any key: until it does, nothing can be installed.
    pub keys: bool,
    pub plugins: Vec<Installed>,
    /// Why the list of what is installed can't be read, when it can't: nothing installed runs then.
    pub problem: Option<String>,
}

// ---------------------------------------------------------------- the store

/// Where plugins are kept, whose signatures count, and this program's version.
#[derive(Debug, Clone)]
pub struct Store {
    root: PathBuf,
    keys: Vec<Key>,
    companion: String,
}

fn wrong(problem: impl std::fmt::Display, path: &Path) -> Failure {
    Failure::new(FailureCode::WriteFailed, format!("{}: {problem}", path.display()))
}

fn count_files(folder: &Path) -> usize {
    let Ok(entries) = fs::read_dir(folder) else { return 0 };
    entries
        .filter_map(Result::ok)
        .map(|entry| if entry.file_type().is_ok_and(|kind| kind.is_dir()) { count_files(&entry.path()) } else { 1 })
        .sum()
}

/// Removes a folder of the store's own; one that is not there is already removed.
fn clear(folder: &Path) -> Result<(), Failure> {
    match fs::remove_dir_all(folder) {
        Ok(()) => Ok(()),
        Err(problem) if problem.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(problem) => Err(wrong(problem, folder)),
    }
}

fn card(manifest: &Manifest, signed_by: Option<String>, themes: Vec<String>, allowed: &BTreeSet<String>) -> Card {
    let ask = |kind: &str, name: Option<&plugin_file::Named>| {
        let key = name.map_or_else(|| kind.to_owned(), |named| format!("{kind}:{}", named.name));
        Ask {
            kind: kind.to_owned(),
            name: name.map(|named| named.name.clone()),
            why: name.map(|named| named.why.clone()),
            allowed: allowed.contains(&key),
        }
    };
    let mut asks = Vec::new();
    for (asked, kind) in [
        (!manifest.commands.is_empty(), "tools"),
        (!manifest.pages.is_empty(), "pages"),
        (manifest.asks.games, "games"),
        (manifest.asks.repositories, "repositories"),
        (manifest.asks.folder, "folder"),
    ] {
        if asked {
            asks.push(ask(kind, None));
        }
    }
    asks.extend(manifest.asks.online.iter().map(|named| ask("online", Some(named))));
    asks.extend(manifest.asks.programs.iter().map(|named| ask("program", Some(named))));
    let questions = manifest
        .commands
        .iter()
        .flat_map(|command| &command.reports)
        // One without a question is for the plugin's own page, and is not listed on Reports.
        .filter_map(|report| {
            let question = report.question.clone()?;
            Some(Question { question, online: report.effect == plugin_file::READS_ONLINE })
        })
        .collect();
    Card {
        id: manifest.id.clone(),
        name: manifest.name.clone(),
        author: manifest.author.clone(),
        version: manifest.version.clone(),
        summary: manifest.summary.clone(),
        signed_by,
        themes,
        guide: manifest.files_in(plugin_file::GUIDE).len(),
        pages: manifest.pages.iter().map(|page| page.title.clone()).collect(),
        questions,
        asks,
    }
}

fn theme_name(text: &str) -> Option<String> {
    crate::themes::usable(text, false).ok().map(|theme| theme.name)
}

/// An installed version's own files, checked against its signed list: whose it is, and what it says.
#[derive(Debug, Clone)]
pub struct Held {
    pub folder: PathBuf,
    pub manifest: Manifest,
    pub signed_by: String,
}

impl Store {
    pub fn new(data: &Path, keys: Vec<Key>, companion: &str) -> Self {
        Self { root: data.join(FOLDER), keys, companion: companion.to_owned() }
    }

    /// The person's own; none before the program has said where its folder is, as in a test.
    pub fn here() -> Option<Self> {
        crate::installed().map(|installed| Self::new(&installed.data, plugin_file::keys(), &installed.version))
    }

    pub fn companion(&self) -> &str {
        &self.companion
    }

    fn files(&self, id: &str, version: &str) -> PathBuf {
        self.root.join("files").join(id).join(version)
    }

    /// A plugin's own folder, for what it keeps.
    pub fn own_folder(&self, id: &str) -> PathBuf {
        self.root.join("kept").join(id)
    }

    fn looked(&self) -> PathBuf {
        self.root.join("looked")
    }

    fn state(&self) -> Result<State, Failure> {
        let path = self.root.join(STATE);
        let Some(value) = prefs::read_json(&path)? else { return Ok(State::default()) };
        let state: State = serde_json::from_value(value)
            .map_err(|problem| Failure::new(FailureCode::Unreadable, format!("{}: {problem}", path.display())))?;
        let sound = |version: &String| plugin_file::version(version).is_some();
        // The file is the person's to open; nothing in it may name a folder outside the store.
        let plain = state.version == VERSION
            && state.plugins.iter().all(|(id, record)| {
                plugin_file::valid_id(id) && sound(&record.current) && record.previous.as_ref().is_none_or(sound)
            });
        if plain {
            Ok(state)
        } else {
            Err(Failure::new(FailureCode::Unreadable, format!("{} is not a list this version reads", path.display())))
        }
    }

    fn write(&self, state: &State) -> Result<(), Failure> {
        prefs::write_json(&self.root.join(STATE), &json!(state))
    }

    /// Reads the state, lets `change` alter it and writes it whole, one change at a time.
    fn change<T>(&self, change: impl FnOnce(&mut State) -> Result<T, Failure>) -> Result<T, Failure> {
        let _one = CHANGING.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
        let mut state = self.state()?;
        let answer = change(&mut state)?;
        self.write(&state)?;
        Ok(answer)
    }

    // ------------------------------------------------------------ reading what is installed

    /// An installed version's list, its signature checked again: what the disk says now, never what was true at the install.
    fn held(&self, id: &str, version: &str) -> Result<Held, String> {
        let folder = self.files(id, version);
        let read =
            |name: &str| fs::read(folder.join(name)).map_err(|_| format!("its {name} is missing; install it again"));
        let bytes = read(MANIFEST)?;
        let signature = String::from_utf8(read(SIGNATURE)?).unwrap_or_default();
        let signed_by = plugin_file::signed_by(&bytes, &signature, &self.keys)
            .ok_or("its files no longer match their signature, or its key is no longer trusted; install it again")?;
        let manifest = plugin_file::parse(&bytes)?;
        if manifest.id != id || manifest.version != version {
            return Err("its files are another plugin's; install it again".into());
        }
        Ok(Held { folder, manifest, signed_by })
    }

    /// The same, with every file read and compared with the signed list: before anything of it runs.
    pub fn held_whole(&self, id: &str, version: &str) -> Result<Held, String> {
        self.held_files(id, version).map(|(held, _)| held)
    }

    /// The same, with what was read: exactly what was compared, whatever the disk says a moment later.
    fn held_files(&self, id: &str, version: &str) -> Result<(Held, BTreeMap<String, Vec<u8>>), String> {
        let held = self.held(id, version)?;
        let mut found = BTreeMap::new();
        gather(&held.folder, "", &mut found).map_err(|problem| format!("its files can't be read ({problem})"))?;
        found.remove(MANIFEST);
        found.remove(SIGNATURE);
        plugin_file::same_files(&held.manifest, &found).map_err(|why| {
            format!("{why}: its files were changed after it was installed, so it does nothing. Install it again")
        })?;
        Ok((held, found))
    }

    /// One plugin that is on and allowed all it needs; why not, in words, when it is not.
    pub fn working_one(&self, id: &str) -> Result<Held, String> {
        self.working()
            .into_iter()
            .find(|(_, held)| held.manifest.id == id)
            .map(|(_, held)| held)
            .ok_or_else(|| "its plugin is not installed, not on or waits to be allowed (Settings, Plugins)".into())
    }

    /// What a page of a plugin that is on is made of, for its frame.
    pub fn page(&self, id: &str, name: &str) -> Result<PageFiles, String> {
        let working = self.working_one(id)?;
        let (held, files) = self.held_files(id, &working.manifest.version)?;
        let page = held.manifest.pages.iter().find(|page| page.name == name).ok_or("its plugin has no such page")?;
        let inside = |path: &str| path.strip_prefix(plugin_file::PAGES).map(str::to_owned);
        Ok(PageFiles {
            version: held.manifest.version.clone(),
            plugin: held.manifest.name.clone(),
            title: page.title.clone(),
            start: inside(&page.file).unwrap_or_default(),
            files: files.into_iter().filter_map(|(path, content)| Some((inside(&path)?, content))).collect(),
        })
    }

    /// Every plugin that is on and allowed all it needs, with its list: what may add to the Companion.
    pub fn working(&self) -> Vec<(Record, Held)> {
        let Ok(state) = self.state() else { return Vec::new() };
        state
            .plugins
            .into_iter()
            .filter(|(_, record)| record.on)
            .filter_map(|(id, record)| self.held(&id, &record.current).ok().map(|held| (record, held)))
            .filter(|(record, held)| held.manifest.needs().is_subset(&record.allowed))
            .collect()
    }

    /// The themes of plugins that are on, each with its plugin's name.
    pub fn themes(&self) -> Vec<(String, crate::themes::Theme)> {
        let mut themes = Vec::new();
        for (_, held) in self.working() {
            for file in held.manifest.files_in(plugin_file::THEMES) {
                let text = fs::read_to_string(held.folder.join(&file.path)).unwrap_or_default();
                if plugin_file::sha256(text.as_bytes()) == file.sha256
                    && let Ok(theme) = crate::themes::usable(&text, false)
                {
                    themes.push((held.manifest.name.clone(), theme));
                }
            }
        }
        themes
    }

    pub fn status(&self) -> Status {
        let keys = !self.keys.is_empty();
        match self.state() {
            Err(failure) => Status { keys, plugins: Vec::new(), problem: Some(failure.detail) },
            Ok(state) => Status {
                keys,
                plugins: state.plugins.iter().map(|(id, record)| self.standing(id, record)).collect(),
                problem: None,
            },
        }
    }

    fn standing(&self, id: &str, record: &Record) -> Installed {
        let held = self.held_whole(id, &record.current);
        let mut standing = Installed {
            id: id.to_owned(),
            card: None,
            version: record.current.clone(),
            previous: record.previous.clone(),
            on: false,
            waits: false,
            problem: None,
            kept: count_files(&self.own_folder(id)),
            guide: Vec::new(),
            pages: Vec::new(),
        };
        let held = match held {
            Ok(held) => held,
            Err(why) => {
                standing.problem = Some(why);
                return standing;
            }
        };
        let text = |path: &str| fs::read_to_string(held.folder.join(path)).unwrap_or_default();
        let themes = held
            .manifest
            .files_in(plugin_file::THEMES)
            .iter()
            .filter_map(|file| theme_name(&text(&file.path)))
            .collect();
        standing.waits = !held.manifest.needs().is_subset(&record.allowed);
        standing.on = record.on && !standing.waits;
        if standing.on {
            standing.guide = held
                .manifest
                .files_in(plugin_file::GUIDE)
                .iter()
                .map(|file| GuideFile {
                    name: file.path.trim_start_matches(plugin_file::GUIDE).trim_end_matches(".md").to_owned(),
                    text: text(&file.path),
                })
                .collect();
            standing.pages = held
                .manifest
                .pages
                .iter()
                .map(|page| OwnPage { name: page.name.clone(), title: page.title.clone(), game: page.game.clone() })
                .collect();
        }
        standing.card = Some(card(&held.manifest, Some(held.signed_by.clone()), themes, &record.allowed));
        standing
    }

    // ------------------------------------------------------------ from a file to a plugin that is on

    /// Reads a plugin's file and says what it is. It writes only a copy of it, to be read again on Install, and keeps one at a time.
    pub fn look(&self, bytes: &[u8], file: &str) -> Result<Looked, Failure> {
        let package = plugin_file::read(bytes, &self.keys).map_err(Failure::refused)?;
        let state = self.state()?;
        let record = state.plugins.get(&package.manifest.id);
        let token = plugin_file::sha256(bytes);
        clear(&self.looked())?;
        let copy = self.looked().join(&token);
        fs::create_dir_all(self.looked()).and_then(|()| fs::write(&copy, bytes)).map_err(|p| wrong(p, &copy))?;
        let themes = package
            .manifest
            .files_in(plugin_file::THEMES)
            .iter()
            .filter_map(|file| theme_name(&String::from_utf8_lossy(&package.files[&file.path])))
            .collect();
        let none = BTreeSet::new();
        Ok(Looked {
            token,
            file: checks::one_line(file),
            card: card(
                &package.manifest,
                package.signed_by.clone(),
                themes,
                record.map_or(&none, |record| &record.allowed),
            ),
            standing: standing(record, &package.manifest.version),
            installed: record.map(|record| record.current.clone()),
            refusal: self.refusal(&state, &package),
        })
    }

    /// Why a plugin's file may not be installed, in words; none when it may.
    fn refusal(&self, state: &State, package: &Package) -> Option<String> {
        let manifest = &package.manifest;
        if self.keys.is_empty() {
            return Some(
                "this version of the Companion has no key to check plugins with yet, so none can be installed".into(),
            );
        }
        if package.signed_by.is_none() {
            return Some(
                if package.signature.is_some() {
                    "its signature is not from a key this version trusts, or the file was changed after it was signed"
                } else {
                    "it is not signed, and for now only plugins signed with a key the Companion trusts can be installed"
                }
                .into(),
            );
        }
        let here = plugin_file::version(&self.companion);
        if here < plugin_file::version(&manifest.companion.from) {
            return Some(format!(
                "it needs Companion {} or newer, and this is {}",
                manifest.companion.from, self.companion
            ));
        }
        if let Some(before) = &manifest.companion.before
            && here >= plugin_file::version(before)
        {
            return Some(format!("it was made for Companions before {before}, and this is {}", self.companion));
        }
        let digest = plugin_file::sha256(&package.manifest_bytes);
        let seen = state.seen.get(&manifest.id).and_then(|versions| versions.get(&manifest.version));
        if seen.is_some_and(|seen| *seen != digest) {
            return Some(format!(
                "it calls itself {} {}, but another file of that version was installed here before. Its maker must give it a new \
                 version",
                manifest.name, manifest.version
            ));
        }
        None
    }

    /// Installs the file last looked at, and nothing else: its files go in whole beside any older version, which is kept to go back
    /// to. **Nothing of it runs.** One already on stays on only while it asks for nothing new.
    pub fn install(&self, token: &str) -> Result<Status, Failure> {
        if token.len() != 64 || !token.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Err(Failure::refused("look at the plugin's file first"));
        }
        let copy = self.looked().join(token);
        let bytes = fs::read(&copy).map_err(|_| Failure::refused("look at the plugin's file again first"))?;
        if plugin_file::sha256(&bytes) != token {
            return Err(Failure::refused("the file changed since you looked at it; look at it again"));
        }
        let package = plugin_file::read(&bytes, &self.keys).map_err(Failure::refused)?;
        let (id, version) = (package.manifest.id.clone(), package.manifest.version.clone());
        crate::plugin_tools::stop(&id);
        let gone = self.change(|state| {
            if let Some(why) = self.refusal(state, &package) {
                return Err(Failure::refused(why));
            }
            let record = state.plugins.entry(id.clone()).or_default();
            self.put(&package)?;
            let gone = if record.current.is_empty() || record.current == version {
                None
            } else {
                // The version being replaced is the one to go back to; the one before it goes.
                let older = record.previous.replace(record.current.clone());
                older.filter(|older| *older != version && *older != record.current)
            };
            record.current.clone_from(&version);
            if record.previous.as_ref() == Some(&version) {
                record.previous = None;
            }
            state.seen.entry(id.clone()).or_default().insert(version, plugin_file::sha256(&package.manifest_bytes));
            Ok(gone)
        })?;
        if let Some(gone) = gone {
            clear(&self.files(&id, &gone))?;
        }
        clear(&self.looked())?;
        Ok(self.status())
    }

    /// Writes a package's files whole: into a folder beside its place first, then moved there at once.
    fn put(&self, package: &Package) -> Result<(), Failure> {
        let place = self.files(&package.manifest.id, &package.manifest.version);
        let fresh = place.with_extension("new");
        clear(&fresh)?;
        let signature = package.signature.clone().unwrap_or_default().into_bytes();
        let own = [(MANIFEST.to_owned(), package.manifest_bytes.clone()), (SIGNATURE.to_owned(), signature)];
        for (path, content) in package.files.iter().chain(own.iter().map(|(p, c)| (p, c))) {
            let file = fresh.join(path);
            let folder = file.parent().unwrap_or(&fresh);
            fs::create_dir_all(folder).and_then(|()| fs::write(&file, content)).map_err(|p| wrong(p, &file))?;
        }
        clear(&place)?;
        fs::rename(&fresh, &place).map_err(|problem| wrong(problem, &place))
    }

    /// Allows everything the version shown asks for, and switches it on: the person's press on the card that listed it. Refused
    /// when another version is installed by now, so a press never allows what was not shown.
    pub fn allow(&self, id: &str, version: &str) -> Result<Status, Failure> {
        self.change(|state| {
            let record = found(state, id)?;
            if record.current != version {
                return Err(Failure::refused(format!(
                    "version {} is installed now; read what it asks for first",
                    record.current
                )));
            }
            let held = self.held_whole(id, version).map_err(Failure::refused)?;
            record.allowed = held.manifest.needs();
            record.on = true;
            Ok(())
        })?;
        Ok(self.status())
    }

    /// Switches one on, when all it needs is allowed, or off, which ends anything of it that runs.
    pub fn switch(&self, id: &str, on: bool) -> Result<Status, Failure> {
        self.change(|state| {
            let record = found(state, id)?;
            if on {
                let held = self.held_whole(id, &record.current).map_err(Failure::refused)?;
                if !held.manifest.needs().is_subset(&record.allowed) {
                    return Err(Failure::refused("it asks for something you have not allowed yet"));
                }
            }
            record.on = on;
            Ok(())
        })?;
        if !on {
            crate::plugin_tools::stop(id);
        }
        Ok(self.status())
    }

    /// Goes back to the version kept beside the one in use, which is kept in its turn: pressed again, it returns.
    pub fn go_back(&self, id: &str) -> Result<Status, Failure> {
        crate::plugin_tools::stop(id);
        self.change(|state| {
            let record = found(state, id)?;
            let previous = record.previous.clone().ok_or(Failure::refused("there is no other version of it to use"))?;
            self.held_whole(id, &previous).map_err(Failure::refused)?;
            record.previous = Some(std::mem::replace(&mut record.current, previous));
            Ok(())
        })?;
        Ok(self.status())
    }

    /// Takes a plugin away with both its versions and what was allowed; what it kept in its own folder goes only when asked.
    pub fn remove(&self, id: &str, with_kept: bool) -> Result<Status, Failure> {
        crate::plugin_tools::stop(id);
        self.change(|state| {
            found(state, id)?;
            state.plugins.remove(id);
            Ok(())
        })?;
        clear(&self.root.join("files").join(id))?;
        if with_kept {
            clear(&self.own_folder(id))?;
        }
        Ok(self.status())
    }

    /// The manifest with the commands of every plugin that is on, after the tool kit's own, so a plugin never stands in for one of
    /// them. Each is named `<plugin's id>/<command>`, which no kit command is, and says whose it is.
    pub fn joined(&self, mut manifest: Value) -> Value {
        if let Some(commands) = manifest["data"]["commands"].as_array_mut() {
            for (_, held) in self.working() {
                commands.extend(held.manifest.commands.iter().map(|command| described(&held.manifest, command)));
            }
        }
        manifest
    }
}

fn found<'a>(state: &'a mut State, id: &str) -> Result<&'a mut Record, Failure> {
    state.plugins.get_mut(id).ok_or_else(|| Failure::refused("there is no such plugin installed"))
}

fn standing(record: Option<&Record>, version: &str) -> Standing {
    let Some(record) = record else { return Standing::New };
    match plugin_file::version(version).cmp(&plugin_file::version(&record.current)) {
        std::cmp::Ordering::Greater => Standing::Newer,
        std::cmp::Ordering::Less => Standing::Older,
        std::cmp::Ordering::Equal => Standing::Same,
    }
}

/// A plugin's command in the kit's manifest shape.
fn described(manifest: &Manifest, command: &plugin_file::Command) -> Value {
    let reports: Vec<Value> = command
        .reports
        .iter()
        .map(|report| {
            let options = if report.top {
                vec![json!({"name": "--top", "kind": "number", "required": false, "help": "how many rows to show"})]
            } else {
                Vec::new()
            };
            json!({
                "name": report.name, "effect": report.effect, "question": report.question, "surface": report.surface,
                "waits": report.waits, "scope": report.scope, "options": options,
            })
        })
        .collect();
    json!({
        "name": format!("{}{}{}", manifest.id, crate::plugin_tools::BETWEEN, command.name),
        "summary": command.summary,
        "game": command.game,
        "plugin": manifest.name,
        "reports": reports,
    })
}

/// Every file under a folder, by its path with forward slashes; a link or anything else is an error, since a plugin has none.
fn gather(folder: &Path, under: &str, found: &mut BTreeMap<String, Vec<u8>>) -> std::io::Result<()> {
    for entry in fs::read_dir(folder)? {
        let entry = entry?;
        let path = format!("{under}{}", entry.file_name().to_string_lossy());
        let kind = entry.file_type()?;
        if kind.is_dir() {
            gather(&entry.path(), &format!("{path}/"), found)?;
        } else if kind.is_file()
            && entry.metadata()?.len() <= plugin_file::MAX_FILE
            && found.len() <= plugin_file::MAX_FILES + 2
        {
            found.insert(path, fs::read(entry.path())?);
        } else {
            return Err(std::io::Error::other(format!("{path} is not a file of a plugin's")));
        }
    }
    Ok(())
}

#[cfg(test)]
#[path = "tests/plugin_store.rs"]
pub(crate) mod tests;
