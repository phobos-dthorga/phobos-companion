//! Plugins a person installed from a file (0.134.0, `docs/plugins.md`, slice 2): where they are kept, what was allowed, and each
//! step from a file to a plugin that is on. **Looking at a file, installing it and allowing it are separate steps**, each its own
//! press: looking writes only a copy to read again, installing runs nothing, and what it may do is what the person allowed.
//!
//! **One nobody the program trusts signed may be installed too** (0.136.0, slice 4), and one with a program or a page of its own does
//! nothing until the person was shown the full warning and took it at their own risk. That yes is for one file: it names the hash of
//! the plugin's list, so a newer version asks again, and a signed plugin whose key is no longer trusted never passes for one the
//! person accepted unsigned.
//!
//! **A signed one on the public list keeps itself new** (`update`), only with a newer version by the same signer that asks for nothing
//! more. **One withdrawn on that list does nothing** (`plugin_list`).
//!
//! Everything is in the program's own folder, under `plugins/`: `installed.json` (written whole, `prefs`), `files/<id>/<version>/`,
//! `kept/<id>/` (each plugin's own folder), `looked/` (the file last looked at) and `list.json` (the public list as last read). One
//! older version is kept to go back to.

use crate::failure::{Failure, FailureCode};
use crate::plugin_adds;
use crate::plugin_data::{self, Part};
use crate::plugin_diary::{self, Entry, What};
use crate::plugin_facts::{ATLAS, HOME, Note};
use crate::plugin_file::{self, BESIDE, Key, MANIFEST, Manifest, Package, Proof, Signer};
use crate::plugin_itself;
use crate::plugin_list::{List, Listed};
use crate::plugin_settings::{self, Chosen, Setting};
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
    /// What it called itself when it was installed, to name it by when its files can't be read.
    #[serde(default)]
    pub name: String,
    pub current: String,
    #[serde(default)]
    pub previous: Option<String>,
    /// The person's switch. It runs only while everything it needs is allowed too.
    #[serde(default)]
    pub on: bool,
    /// What the person allowed (`Held::needs`).
    #[serde(default)]
    pub allowed: BTreeSet<String>,
    /// Each version kept, with its list's hash: how one nobody signed is known to be the one that was installed.
    #[serde(default)]
    pub lists: BTreeMap<String, String>,
    /// Who signed it when it was installed, by name. Only they may replace it.
    #[serde(default)]
    pub signer: Option<String>,
    /// The newest version the person turned from, by going back: it never puts itself in again.
    #[serde(default)]
    pub left: Option<String>,
    /// The last time it was brought up to date by itself.
    #[serde(default)]
    pub updated: Option<Updated>,
    /// What the person set of its settings (0.140.0).
    #[serde(default)]
    pub settings: Chosen,
    /// Whether it works by itself, and how that last went (0.140.0).
    #[serde(default)]
    pub itself: Option<plugin_itself::Choice>,
    /// What each of its reports last put on Home, by its command and name (0.140.0).
    #[serde(default)]
    pub home: BTreeMap<String, Notes>,
}

/// What one report put on Home.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Notes {
    /// In Unix seconds.
    pub time: u64,
    pub notes: Vec<Note>,
}

/// One update that installed itself.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Updated {
    pub from: String,
    pub to: String,
    /// In Unix seconds.
    pub time: u64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct State {
    version: u64,
    #[serde(default)]
    plugins: BTreeMap<String, Record>,
    /// Every signed version ever installed here, with its `plugin.json`'s hash: a version's content never changes under one number,
    /// even after the plugin was removed. One nobody signed may: its maker is trying it, and the person's yes is for the one file.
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
    /// Who vouches for them, when they are an author and not one of the program's own keys.
    pub vouched_by: Option<String>,
    /// Nobody the program trusts signed it and something of it runs, so it needs the full warning and the person's own yes.
    pub own_risk: bool,
    #[serde(flatten)]
    pub data: Data,
    pub guide: usize,
    /// Its own pages, by what the page list calls each.
    pub pages: Vec<String>,
    /// Its jobs (0.139.0), by what each one's button says.
    pub jobs: Vec<String>,
    pub questions: Vec<Question>,
    /// Whether a report of its joins Home, or the Atlas, and whether any may run by itself once the person lets it (0.140.0).
    pub home: bool,
    pub atlas: bool,
    pub itself: bool,
    /// How many settings it has.
    pub settings: usize,
    pub asks: Vec<Ask>,
}

/// What it adds as data, read from its files (0.141.0 but for the themes), each by name.
#[derive(Debug, Clone, PartialEq, Default, Serialize)]
pub struct Data {
    pub themes: Vec<String>,
    /// The questions its charts answer.
    pub charts: Vec<String>,
    pub languages: Vec<Brought>,
    /// The games it knows the places of.
    pub games: Vec<String>,
}

impl Data {
    fn of(manifest: &Manifest, content: impl Fn(&str) -> Vec<u8>) -> Self {
        let mut data = Self::default();
        for file in &manifest.files {
            if file.path.starts_with(plugin_file::THEMES) {
                let text = String::from_utf8_lossy(&content(&file.path)).into_owned();
                data.themes.extend(crate::themes::usable(&text, false).ok().map(|theme| theme.name));
            } else if plugin_data::FOLDERS.iter().any(|folder| file.path.starts_with(folder)) {
                match plugin_data::read(&file.path, &content(&file.path)) {
                    Some(Ok(Part::Charts(charts))) => data.charts.push(charts.question),
                    Some(Ok(Part::Words(words))) => data.languages.push(Brought {
                        name: words.name,
                        locale: words.locale,
                        messages: words.messages.len(),
                    }),
                    Some(Ok(Part::Game(game))) => data.games.push(game.name),
                    Some(Err(_)) | None => {}
                }
            }
        }
        data
    }
}

/// One language it brings, and how many of the Companion's messages it has.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Brought {
    pub name: String,
    pub locale: String,
    pub messages: usize,
}

/// One question its tools answer, and whether answering goes online.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Question {
    pub question: String,
    pub online: bool,
}

/// One thing it needs allowed. `kind` is tools, pages, games, repositories, folder, jobs, changes, money, online or program. The last
/// two name which, and from changes on it says why.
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
    pub name: String,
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
    /// Its jobs, while it is on (0.139.0).
    pub jobs: Vec<OwnJob>,
    /// It was withdrawn on the public list; `problem` says why.
    pub withdrawn: bool,
    /// A newer version on the public list that did not put itself in, and why not.
    pub newer: Option<Newer>,
    pub updated: Option<Updated>,
    /// Its settings as they stand (0.140.0).
    pub settings: Vec<plugin_settings::Shown>,
    /// How it works by itself, when it has anything to do so (0.140.0).
    pub itself: Option<plugin_itself::Shown>,
    /// Its notes on Home, while it is on (0.140.0).
    pub home: Vec<OnHome>,
}

/// One note a plugin has on Home, and the report it is from.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct OnHome {
    #[serde(flatten)]
    pub note: Note,
    /// When it was said, in Unix seconds.
    pub time: u64,
    /// The game it is about, by its id on the games list; none for any.
    pub game: Option<String>,
    /// The report, as the Reports page names it; none when it has no question, and so is not there.
    pub command: String,
    pub report: Option<String>,
    pub listed: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Newer {
    pub version: String,
    pub why: NotByItself,
}

/// Why a newer version waits for the person.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum NotByItself {
    /// The person went back from it, or from a newer one.
    Left,
    /// The one installed is not signed, so nothing replaces it by itself.
    Unsigned,
    /// It asks for something more, or has not been fetched yet.
    Waits,
}

/// One plugin of the public list, beside what is installed here.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Offer {
    pub id: String,
    pub name: String,
    pub author: String,
    pub summary: String,
    pub version: String,
    pub standing: Standing,
    pub installed: Option<String>,
    /// Why this Companion can't use it, when it can't.
    pub unfit: Option<String>,
}

/// The public list as last read; `read` is when, in Unix seconds, and none before the first time.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Offers {
    pub read: Option<u64>,
    pub plugins: Vec<Offer>,
}

/// One page of a plugin's own, for the page list.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct OwnPage {
    pub name: String,
    pub title: String,
    pub game: Option<String>,
}

/// One job of a plugin's own, as it is planned: by its command and its name.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct OwnJob {
    pub command: String,
    pub name: String,
    pub title: String,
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
    /// Whether this version trusts any key: until it does, every plugin counts as unsigned.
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
    list: List,
}

/// The store's folder in the program's own: where the public list read last is kept too.
pub(crate) fn folder(data: &Path) -> PathBuf {
    data.join(FOLDER)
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

fn card(manifest: &Manifest, signer: Option<&Signer>, data: Data, allowed: &BTreeSet<String>) -> Card {
    let ask = |kind: &str, name: Option<&str>, why: Option<&str>| {
        let key = name.map_or_else(|| kind.to_owned(), |name| format!("{kind}:{name}"));
        Ask {
            kind: kind.to_owned(),
            name: name.map(str::to_owned),
            why: why.map(str::to_owned),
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
        (manifest.jobs().next().is_some(), "jobs"),
    ] {
        if asked {
            asks.push(ask(kind, None, None));
        }
    }
    for (why, kind) in [(&manifest.asks.changes, "changes"), (&manifest.asks.money, "money"), (&manifest.asks.ai, "ai")]
    {
        asks.extend(why.iter().map(|why| ask(kind, None, Some(why))));
    }
    for (named, kind) in [(&manifest.asks.online, "online"), (&manifest.asks.programs, "program")] {
        asks.extend(named.iter().map(|named| ask(kind, Some(&named.name), Some(&named.why))));
    }
    let reports = || manifest.commands.iter().flat_map(|command| &command.reports);
    let joins = |page: &str| reports().any(|report| report.surface.as_deref() == Some(page));
    let questions = reports()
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
        signed_by: signer.map(|signer| signer.name.clone()),
        vouched_by: signer.and_then(|signer| signer.vouched_by.clone()),
        own_risk: signer.is_none() && manifest.runs(),
        data,
        guide: manifest.files_in(plugin_file::GUIDE).len(),
        pages: manifest.pages.iter().map(|page| page.title.clone()).collect(),
        jobs: manifest.jobs().map(|(_, job)| job.title.clone()).collect(),
        questions,
        home: joins(HOME),
        atlas: joins(ATLAS),
        itself: reports().any(|report| report.itself),
        settings: manifest.settings.len(),
        asks,
    }
}

/// An installed version's own files, checked against its list: whose it is, and what it says.
#[derive(Debug, Clone)]
pub struct Held {
    pub folder: PathBuf,
    pub manifest: Manifest,
    /// None for one nobody the program trusts signed.
    pub signer: Option<Signer>,
    /// Its list's hash, which says exactly which file it is.
    pub(crate) digest: String,
}

impl Held {
    /// Everything that must be allowed before it may run: what it asks for, and the person's own risk where nobody signed it.
    pub fn needs(&self) -> BTreeSet<String> {
        needs(&self.manifest, self.signer.as_ref(), &self.digest)
    }
}

fn needs(manifest: &Manifest, signer: Option<&Signer>, digest: &str) -> BTreeSet<String> {
    let mut needs = manifest.needs();
    if signer.is_none() && manifest.runs() {
        needs.insert(format!("unsigned:{digest}"));
    }
    needs
}

/// What every withdrawn plugin's problem begins with.
const WITHDRAWN: &str = "it was withdrawn on the public list of plugins";

fn proof_in(folder: &Path) -> Proof {
    let words = |name: &str| fs::read_to_string(folder.join(name)).ok();
    Proof {
        signature: words(plugin_file::SIGNATURE),
        author: words(plugin_file::AUTHOR),
        author_signature: words(plugin_file::AUTHOR_SIGNATURE),
    }
}

impl Store {
    pub fn new(data: &Path, keys: Vec<Key>, companion: &str) -> Self {
        let root = folder(data);
        Self { list: List::kept(&root), root, keys, companion: companion.to_owned() }
    }

    /// The person's own; none before the program has said where its folder is, as in a test.
    pub fn here() -> Option<Self> {
        crate::installed().map(|installed| Self::new(&installed.data, plugin_file::keys(), &installed.version))
    }

    pub fn companion(&self) -> &str {
        &self.companion
    }

    /// Keeps the public list as it was just read, and ends what it withdraws.
    pub fn keep_list(&mut self, list: &Value, read: u64) -> Result<(), Failure> {
        self.list = List::keep(&self.root, list, read)?;
        for plugin in self.status().plugins.iter().filter(|plugin| plugin.withdrawn) {
            crate::plugin_tools::stop(&plugin.id);
        }
        Ok(())
    }

    /// When the public list was last read, in Unix seconds.
    pub fn list_read(&self) -> Option<u64> {
        self.list.read
    }

    fn files(&self, id: &str, version: &str) -> PathBuf {
        self.root.join("files").join(id).join(version)
    }

    /// Writes down what happened to a plugin (`plugin_diary`).
    pub(crate) fn tell(&self, entry: Entry) {
        plugin_diary::write(&self.root, entry);
    }

    /// The same for one installed plugin, by the name and version it has now.
    fn tell_of(&self, id: &str, what: What, detail: Option<String>) {
        let record = self.state().ok().and_then(|state| state.plugins.get(id).cloned()).unwrap_or_default();
        self.tell(Entry::now(id, &record.name, &record.current, what, detail));
    }

    /// Everything that happened to plugins, the newest first.
    pub fn diary(&self) -> Vec<Entry> {
        plugin_diary::all(&self.root)
    }

    /// A plugin's own folder, for what it keeps.
    pub fn own_folder(&self, id: &str) -> PathBuf {
        self.root.join("kept").join(id)
    }

    /// What jobs do and did (`plugin_jobs`).
    pub(crate) fn jobs_folder(&self) -> PathBuf {
        self.root.join("jobs")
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

    /// Changes what is kept of one plugin, while the version named is the one in use.
    pub(crate) fn record<T>(
        &self,
        id: &str,
        version: &str,
        change: impl FnOnce(&mut Record) -> Result<T, Failure>,
    ) -> Result<T, Failure> {
        self.change(|state| change(at_version(state, id, version)?))
    }

    // ------------------------------------------------------------ settings, and what it put on Home (0.140.0)

    /// What the person set of a plugin's settings.
    pub(crate) fn chosen(&self, id: &str) -> Chosen {
        self.state()
            .ok()
            .and_then(|mut state| state.plugins.remove(id))
            .map(|record| record.settings)
            .unwrap_or_default()
    }

    /// One setting of the version in use, as its list has it.
    pub fn setting(&self, id: &str, version: &str, name: &str) -> Result<Setting, Failure> {
        let held = self.held(id, version).map_err(Failure::refused)?;
        let found = held.manifest.settings.into_iter().find(|setting| setting.name() == name);
        found.ok_or_else(|| Failure::refused("it has no such setting"))
    }

    /// Keeps what the person set, or with none goes back to the default.
    pub fn set(&self, id: &str, version: &str, name: &str, value: Option<Value>) -> Result<Status, Failure> {
        let held = self.held(id, version).map_err(Failure::refused)?;
        self.record(id, version, |record| {
            plugin_settings::choose(&held.manifest.settings, &mut record.settings, name, value)
                .map_err(Failure::refused)
        })?;
        Ok(self.status())
    }

    /// Keeps what a report said for Home, in place of what it said before.
    pub(crate) fn keep_notes(
        &self,
        held: &Held,
        command: &plugin_file::Command,
        report: &plugin_file::Report,
        notes: Vec<Note>,
    ) -> Result<(), Failure> {
        self.record(&held.manifest.id, &held.manifest.version, |record| {
            record.home.insert(named(command, report), Notes { time: crate::time::now_unix(), notes });
            Ok(())
        })
    }

    // ------------------------------------------------------------ reading what is installed

    /// An installed version's list, its signature checked again: what the disk says now, never what was true at the install.
    fn held(&self, id: &str, version: &str) -> Result<Held, String> {
        let folder = self.files(id, version);
        let read =
            |name: &str| fs::read(folder.join(name)).map_err(|_| format!("its {name} is missing; install it again"));
        let bytes = read(MANIFEST)?;
        let signer = proof_in(&folder).signer(&bytes, id, &self.keys);
        let digest = plugin_file::sha256(&bytes);
        let installed = self.state().ok().and_then(|state| state.plugins.get(id)?.lists.get(version).cloned());
        if signer.is_none() && installed.as_ref() != Some(&digest) {
            return Err("its list was changed after it was installed, so it does nothing; install it again".into());
        }
        let manifest = plugin_file::parse(&bytes)?;
        if manifest.id != id || manifest.version != version {
            return Err("its files are another plugin's; install it again".into());
        }
        if let Some(why) = self.list.withdrawn(id, version, signer.as_ref().map(|signer| signer.key.as_str())) {
            return Err(format!("{WITHDRAWN}: {why}"));
        }
        Ok(Held { folder, manifest, signer, digest })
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
        for own in BESIDE {
            found.remove(own);
        }
        plugin_file::same(&held.manifest.files, &found).map_err(|why| {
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
            .filter(|(record, held)| held.needs().is_subset(&record.allowed))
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
            name: if record.name.is_empty() { id.to_owned() } else { record.name.clone() },
            card: None,
            version: record.current.clone(),
            previous: record.previous.clone(),
            on: false,
            waits: false,
            problem: None,
            kept: count_files(&self.own_folder(id)),
            guide: Vec::new(),
            pages: Vec::new(),
            jobs: Vec::new(),
            withdrawn: false,
            newer: self.newer(id, record),
            updated: record.updated.clone(),
            settings: Vec::new(),
            itself: None,
            home: Vec::new(),
        };
        let held = match held {
            Ok(held) => held,
            Err(why) => {
                standing.withdrawn = why.starts_with(WITHDRAWN);
                standing.problem = Some(why);
                return standing;
            }
        };
        let text = |path: &str| fs::read_to_string(held.folder.join(path)).unwrap_or_default();
        let adds = Data::of(&held.manifest, |path| fs::read(held.folder.join(path)).unwrap_or_default());
        standing.waits = !held.needs().is_subset(&record.allowed);
        standing.on = record.on && !standing.waits;
        standing.settings = plugin_settings::standing(&held.manifest.settings, &record.settings);
        standing.itself = plugin_itself::shown(&held, record.itself.as_ref());
        if standing.on {
            standing.home = on_home(&held.manifest, &record.home);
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
            standing.jobs = held
                .manifest
                .jobs()
                .map(|(command, job)| OwnJob {
                    command: command.name.clone(),
                    name: job.name.clone(),
                    title: job.title.clone(),
                })
                .collect();
        }
        standing.card = Some(card(&held.manifest, held.signer.as_ref(), adds, &record.allowed));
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
        let adds = Data::of(&package.manifest, |path| package.files[path].clone());
        let none = BTreeSet::new();
        Ok(Looked {
            token,
            file: checks::one_line(file),
            card: card(
                &package.manifest,
                package.signer.as_ref(),
                adds,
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
        let signer = package.signer.as_ref();
        let key = signer.map(|signer| signer.key.as_str());
        if let Some(why) = self.list.withdrawn(&manifest.id, &manifest.version, key) {
            return Some(format!("{WITHDRAWN}: {why}"));
        }
        // What one maker's plugin was allowed, and what it keeps, is never another's to take over.
        let maker = state.plugins.get(&manifest.id).and_then(|record| record.signer.as_ref());
        if let Some(maker) = maker
            && signer.map(|signer| &signer.name) != Some(maker)
        {
            return Some(format!(
                "the one you have is signed by {maker}, and this is not. If you trust this one, remove the one you have first"
            ));
        }
        if let Some(why) = self.unfit(&manifest.companion) {
            return Some(why);
        }
        let digest = plugin_file::sha256(&package.manifest_bytes);
        let seen = state.seen.get(&manifest.id).and_then(|versions| versions.get(&manifest.version));
        if signer.is_some() && seen.is_some_and(|seen| *seen != digest) {
            return Some(format!(
                "it calls itself {} {}, but another file of that version was installed here before. Its maker must give it a new \
                 version",
                manifest.name, manifest.version
            ));
        }
        None
    }

    /// Why this Companion is not one it fits; none when it is.
    fn unfit(&self, fits: &plugin_file::Fits) -> Option<String> {
        let here = plugin_file::version(&self.companion);
        if here < plugin_file::version(&fits.from) {
            return Some(format!("it needs Companion {} or newer, and this is {}", fits.from, self.companion));
        }
        let before = fits.before.as_ref().filter(|before| here >= plugin_file::version(before))?;
        Some(format!("it was made for Companions before {before}, and this is {}", self.companion))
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
        self.put_in(&package, None)?;
        self.tell_of(&package.manifest.id, What::Installed, None);
        clear(&self.looked())?;
        Ok(self.status())
    }

    /// Puts a package in place of the version in use, by the person's press, or by itself at a time (`update`).
    fn put_in(&self, package: &Package, by_itself: Option<u64>) -> Result<(), Failure> {
        let (id, version) = (package.manifest.id.clone(), package.manifest.version.clone());
        crate::plugin_tools::stop(&id);
        let gone = self.change(|state| {
            if let Some(why) = self.refusal(state, package) {
                return Err(Failure::refused(why));
            }
            // It may have been removed, or changed by hand, while the newer one was fetched.
            if by_itself.is_some() && standing(state.plugins.get(&id), &version) != Standing::Newer {
                return Err(Failure::refused("it changed meanwhile, so nothing was put in"));
            }
            let record = state.plugins.entry(id.clone()).or_default();
            self.put(package)?;
            record.updated = by_itself.map(|time| Updated { from: record.current.clone(), to: version.clone(), time });
            // An older one put in by hand is the person's choice, as going back is.
            let older = plugin_file::version(&version) < plugin_file::version(&record.current);
            record.left = older.then(|| record.current.clone());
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
            let digest = plugin_file::sha256(&package.manifest_bytes);
            record.lists.insert(version.clone(), digest.clone());
            let kept = [Some(&record.current), record.previous.as_ref()];
            record.lists.retain(|version, _| kept.contains(&Some(version)));
            record.signer = package.signer.as_ref().map(|signer| signer.name.clone());
            record.name.clone_from(&package.manifest.name);
            if package.signer.is_some() {
                state.seen.entry(id.clone()).or_default().insert(version, digest);
            }
            Ok(gone)
        })?;
        gone.map_or(Ok(()), |gone| clear(&self.files(&id, &gone)))
    }

    // ------------------------------------------------------------ the public list

    /// The public list as last read, beside what is installed.
    pub fn offers(&self) -> Offers {
        let state = self.state().unwrap_or_default();
        let offer = |listed: &Listed| {
            let record = state.plugins.get(&listed.id);
            Offer {
                id: listed.id.clone(),
                name: listed.name.clone(),
                author: listed.author.clone(),
                summary: listed.summary.clone(),
                version: listed.version.clone(),
                standing: standing(record, &listed.version),
                installed: record.map(|record| record.current.clone()),
                unfit: self.unfit(&listed.companion),
            }
        };
        let plugins = self.list.plugins.iter().filter(|one| self.offered(one)).map(offer).collect();
        Offers { read: self.list.read, plugins }
    }

    fn offered(&self, listed: &Listed) -> bool {
        self.list.withdrawn(&listed.id, &listed.version, None).is_none()
    }

    /// The list's line for a plugin that is newer than the one installed and fits this Companion.
    fn newer_line(&self, id: &str, record: &Record) -> Option<&Listed> {
        self.list.named(id).filter(|listed| {
            standing(Some(record), &listed.version) == Standing::Newer
                && self.unfit(&listed.companion).is_none()
                && self.offered(listed)
        })
    }

    fn newer(&self, id: &str, record: &Record) -> Option<Newer> {
        let listed = self.newer_line(id, record)?;
        let left = record
            .left
            .as_ref()
            .is_some_and(|left| plugin_file::version(&listed.version) <= plugin_file::version(left));
        let why = match (&record.signer, left) {
            (None, _) => NotByItself::Unsigned,
            (Some(_), true) => NotByItself::Left,
            (Some(_), false) => NotByItself::Waits,
        };
        Some(Newer { version: listed.version.clone(), why })
    }

    /// Each installed plugin the list has a newer version of that may put itself in, with that version.
    pub fn updates(&self) -> Vec<(String, String)> {
        let state = self.state().unwrap_or_default();
        let waiting = |(id, record): (&String, &Record)| {
            let newer = self.newer(id, record).filter(|newer| newer.why == NotByItself::Waits)?;
            Some((id.clone(), newer.version))
        };
        state.plugins.iter().filter_map(waiting).collect()
    }

    /// Puts a newer version in by itself: the very file the list names, by the same signer, that asks for nothing the one in use
    /// doesn't. Whether it did; one that asks for more is left for the person, whose plugin goes on as it was.
    pub fn update(&self, id: &str, bytes: &[u8], now: u64) -> Result<bool, Failure> {
        let state = self.state()?;
        let record = state.plugins.get(id).ok_or_else(|| Failure::refused("there is no such plugin installed"))?;
        let listed = self.newer_line(id, record).ok_or_else(|| Failure::refused("the list has nothing newer of it"))?;
        if plugin_file::sha256(bytes) != listed.sha256 {
            return Err(Failure::refused("that is not the file the public list names"));
        }
        let package = plugin_file::read(bytes, &self.keys).map_err(Failure::refused)?;
        if package.manifest.id != id || package.manifest.version != listed.version {
            return Err(Failure::refused("that is not the plugin the public list names"));
        }
        if package.signer.is_none() {
            return Err(Failure::refused("it is not signed, so it does not put itself in"));
        }
        let held = self.held_whole(id, &record.current).map_err(Failure::refused)?;
        let mut had = held.needs();
        had.extend(record.allowed.iter().cloned());
        if !package.manifest.needs().is_subset(&had) {
            return Ok(false);
        }
        let from = record.current.clone();
        self.put_in(&package, Some(now))?;
        self.tell_of(id, What::Updated, Some(from));
        Ok(true)
    }

    /// Writes a package's files whole: into a folder beside its place first, then moved there at once.
    fn put(&self, package: &Package) -> Result<(), Failure> {
        let place = self.files(&package.manifest.id, &package.manifest.version);
        let fresh = place.with_extension("new");
        clear(&fresh)?;
        let mut own = vec![(MANIFEST.to_owned(), package.manifest_bytes.clone())];
        own.extend(package.proof.parts().into_iter().map(|(name, part)| (name.to_owned(), part.clone().into_bytes())));
        for (path, content) in package.files.iter().chain(own.iter().map(|(p, c)| (p, c))) {
            let file = fresh.join(path);
            let folder = file.parent().unwrap_or(&fresh);
            fs::create_dir_all(folder).and_then(|()| fs::write(&file, content)).map_err(|p| wrong(p, &file))?;
        }
        clear(&place)?;
        fs::rename(&fresh, &place).map_err(|problem| wrong(problem, &place))
    }

    /// Allows everything the version shown asks for, and switches it on: the person's press on the card that listed it. Refused
    /// when another version is installed by now, so a press never allows what was not shown. `own_risk` is the person's yes to the
    /// full warning, which one nobody signed needs when anything of it runs.
    pub fn allow(&self, id: &str, version: &str, own_risk: bool) -> Result<Status, Failure> {
        self.change(|state| {
            let record = at_version(state, id, version)?;
            let held = self.held_whole(id, version).map_err(Failure::refused)?;
            if held.signer.is_none() && held.manifest.runs() && !own_risk {
                return Err(Failure::refused("nobody the Companion trusts signed it; read the warning first"));
            }
            record.allowed = held.needs();
            record.on = true;
            Ok(())
        })?;
        self.tell_of(id, What::Allowed, None);
        Ok(self.status())
    }

    /// Switches one on, when all it needs is allowed, or off, which ends anything of it that runs.
    pub fn switch(&self, id: &str, on: bool) -> Result<Status, Failure> {
        self.change(|state| {
            let record = found(state, id)?;
            if on {
                let held = self.held_whole(id, &record.current).map_err(Failure::refused)?;
                if !held.needs().is_subset(&record.allowed) {
                    return Err(Failure::refused("it asks for something you have not allowed yet"));
                }
            }
            record.on = on;
            Ok(())
        })?;
        self.tell_of(id, if on { What::On } else { What::Off }, None);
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
            let from = std::mem::replace(&mut record.current, previous);
            // Gone back from, a version never puts itself in again; gone forward to, nothing is held back.
            let back = plugin_file::version(&record.current) < plugin_file::version(&from);
            record.left = back.then(|| from.clone());
            record.previous = Some(from);
            record.updated = None;
            Ok(())
        })?;
        self.tell_of(id, What::WentBack, None);
        Ok(self.status())
    }

    /// Takes a plugin away with both its versions, its settings and what was allowed; what it kept in its own folder goes only when asked.
    pub fn remove(&self, id: &str, with_kept: bool) -> Result<Status, Failure> {
        crate::plugin_tools::stop(id);
        let gone = self.change(|state| {
            found(state, id)?;
            Ok(state.plugins.remove(id).unwrap_or_default())
        })?;
        self.tell(Entry::now(id, &gone.name, &gone.current, What::Removed, None));
        clear(&self.root.join("files").join(id))?;
        if with_kept {
            clear(&self.own_folder(id))?;
        }
        Ok(self.status())
    }

    /// The manifest with the commands of every plugin that is on, after the tool kit's own, so a plugin never stands in for one of
    /// them. Each is named `<plugin's id>/<command>`, which no kit command is, and says whose it is. Its charts come after its commands
    /// (0.141.0, `plugin_adds`).
    pub fn joined(&self, manifest: Value) -> Value {
        with_added(manifest, &self.added())
    }

    /// The commands `joined` adds, as the plugins stand now.
    pub fn added(&self) -> Vec<Value> {
        let mut added = Vec::new();
        for (_, held) in self.working() {
            // One with jobs alone answers no question, so there is nothing of it to run from here.
            let answering = held.manifest.commands.iter().filter(|command| !command.reports.is_empty());
            added.extend(answering.map(|command| described(&held.manifest, command)));
            added.extend(plugin_adds::charts_of(&held));
        }
        added
    }
}

/// A manifest with these commands after its own.
pub fn with_added(mut manifest: Value, added: &[Value]) -> Value {
    if let Some(commands) = manifest["data"]["commands"].as_array_mut() {
        commands.extend(added.iter().cloned());
    }
    manifest
}

fn found<'a>(state: &'a mut State, id: &str) -> Result<&'a mut Record, Failure> {
    state.plugins.get_mut(id).ok_or_else(|| Failure::refused("there is no such plugin installed"))
}

/// What is kept of a plugin, while the version the person was shown is the one in use.
fn at_version<'a>(state: &'a mut State, id: &str, version: &str) -> Result<&'a mut Record, Failure> {
    let record = found(state, id)?;
    if record.current == version {
        Ok(record)
    } else {
        Err(Failure::refused(format!("version {} is installed now; read what it asks for first", record.current)))
    }
}

/// A report by its command and name, as what it put on Home is kept.
fn named(command: &plugin_file::Command, report: &plugin_file::Report) -> String {
    format!("{} {}", command.name, report.name.as_deref().unwrap_or_default()).trim_end().to_owned()
}

/// What the reports this version has for Home said last.
fn on_home(manifest: &Manifest, kept: &BTreeMap<String, Notes>) -> Vec<OnHome> {
    let mut found = Vec::new();
    for command in &manifest.commands {
        for report in command.reports.iter().filter(|report| report.surface.as_deref() == Some(HOME)) {
            let Some(said) = kept.get(&named(command, report)) else { continue };
            found.extend(said.notes.iter().map(|note| OnHome {
                note: note.clone(),
                time: said.time,
                game: command.game.clone(),
                command: format!("{}{}{}", manifest.id, crate::plugin_tools::BETWEEN, command.name),
                report: report.name.clone(),
                listed: report.question.is_some(),
            }));
        }
    }
    found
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
            && found.len() <= plugin_file::MAX_FILES + BESIDE.len()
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
