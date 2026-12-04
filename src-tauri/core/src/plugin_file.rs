//! A plugin's file (0.134.0, `docs/plugins.md`, slice 2): a ZIP named `.dthorgaplugin`, read strictly and whole before anything is
//! written. `plugin.json` says who made it, what it adds, what it asks for, and every file with its size and SHA-256; `signature`
//! signs `plugin.json`, so one changed byte anywhere unsigns the plugin. The rules follow OnAir WyrmGrid's packages (its ADR-0021);
//! the code and the format are this program's own.
//!
//! **Signed means "from whom, and unchanged", never "safe".** The public halves of the keys trusted are in `config/plugin-keys.json`. A
//! plugin may also be signed by an author one of those keys vouches for (0.136.0, slice 4): the author's card, `author.json`, says who
//! they are, their own key and what their plugins' ids begin with, and `author.signature` signs the card.
//!
//! The tool kit's `plugins check` follows these rules for authors, and its `fixtures/plugins/manifests.json` holds both to the same
//! answers: a rule changed here is changed there.

use crate::checks;
use crate::plugin_data;
use crate::plugin_facts::ATLAS;
use crate::plugin_settings::{self, Setting};
use minisign_verify::{PublicKey, Signature};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;
use std::io::{Cursor, Read};
use zip::{CompressionMethod, ZipArchive};

pub const FORMAT: u64 = 1;
pub const EXTENSION: &str = "dthorgaplugin";
pub const MANIFEST: &str = "plugin.json";
pub const SIGNATURE: &str = "signature";
pub const AUTHOR: &str = "author.json";
pub const AUTHOR_SIGNATURE: &str = "author.signature";
/// What stands beside a plugin's own files: its list, and who signed it.
pub const BESIDE: [&str; 4] = [MANIFEST, SIGNATURE, AUTHOR, AUTHOR_SIGNATURE];
pub const THEMES: &str = "themes/";
pub const GUIDE: &str = "guide/";
pub const TOOLS: &str = "tools/";
/// A plugin's own pages (0.135.0, slice 3), each drawn in a frame of its own (`plugin_frame` in the host).
pub const PAGES: &str = "pages/";
/// What a page may be made of.
const PAGE_KINDS: [&str; 18] = [
    "html", "js", "mjs", "css", "json", "txt", "svg", "png", "jpg", "jpeg", "webp", "gif", "woff2", "ogg", "mp3",
    "wav", "md", "csv",
];
/// The names the Companion serves to every page itself, so no plugin may bring its own.
pub const DOOR_FILES: [&str; 2] = ["companion.js", "companion.css"];
/// What may stand beside `plugin.json`, for people to read.
const READ_BY_PEOPLE: [&str; 3] = ["README.md", "LICENSE", "CHANGELOG.md"];

pub const MAX_ARCHIVE: u64 = 32 * 1024 * 1024;
pub const MAX_EXPANDED: u64 = 64 * 1024 * 1024;
pub const MAX_FILE: u64 = 16 * 1024 * 1024;
pub const MAX_MANIFEST: u64 = 256 * 1024;
/// A signature, or an author's card.
const MAX_SIGNATURE: u64 = 4 * 1024;
pub const MAX_GUIDE: u64 = 64 * 1024;
pub const MAX_FILES: usize = 512;
const MAX_PATH: usize = 240;
const MAX_PARTS: usize = 16;
const MAX_PART: usize = 80;
const MAX_ID: usize = 80;
pub const MAX_NAME: usize = 64;
pub const MAX_LINE: usize = 200;
const MAX_COMMANDS: usize = 32;
const MAX_REPORTS: usize = 32;
const MAX_JOBS: usize = 16;
const MAX_ASKED: usize = 16;
const MAX_PAGES: usize = 8;
const MAX_TITLE: usize = 32;

/// What a report of a plugin may be: it only reads. What changes something is a job, which waits for the person's yes (`plugin_jobs`).
pub const READS: &str = "reads";
pub const READS_ONLINE: &str = "reads-online";
pub const MACHINE: &str = "machine";

// ---------------------------------------------------------------- what plugin.json says

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Manifest {
    pub format: u64,
    pub id: String,
    pub name: String,
    pub author: String,
    pub version: String,
    /// One line: what it is for.
    pub summary: String,
    pub companion: Fits,
    #[serde(default)]
    pub asks: Asks,
    #[serde(default)]
    pub commands: Vec<Command>,
    #[serde(default)]
    pub pages: Vec<Page>,
    /// What the person may set (0.140.0): the Companion draws and keeps it.
    #[serde(default)]
    pub settings: Vec<Setting>,
    pub files: Vec<File>,
}

/// The Companion versions it fits: from one, and before another when its author knows of one it doesn't.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Fits {
    pub from: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub before: Option<String>,
}

/// What it asks for, shown in words before it may run. What it doesn't ask for, the Companion doesn't tell or hand it.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Asks {
    /// Where the games on the list are, and where each keeps its files.
    #[serde(default)]
    pub games: bool,
    /// Where the repositories on the list are.
    #[serde(default)]
    pub repositories: bool,
    /// A folder of its own to keep things in.
    #[serde(default)]
    pub folder: bool,
    /// Going online: each address, with why.
    #[serde(default)]
    pub online: Vec<Named>,
    /// Running other programs: each by name, with why.
    #[serde(default)]
    pub programs: Vec<Named>,
    /// Putting files in repositories and offering picks, by a job, with why (0.139.0).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub changes: Option<String>,
    /// Spending money, by a job, with why (0.139.0).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub money: Option<String>,
    /// Having the Companion ask an AI service for it, by a job, with why (0.142.0). It covers what that costs, which the Companion
    /// works out itself; `money` is for what the plugin spends by itself.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ai: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Named {
    pub name: String,
    pub why: String,
}

/// One command, in the shape of the tool kit's manifest, with the program that answers it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Command {
    pub name: String,
    pub summary: String,
    /// The Python file that answers it, in `tools/`.
    pub program: String,
    /// The game it is for, by its id on the games list; none for this PC as a whole.
    #[serde(default)]
    pub game: Option<String>,
    #[serde(default)]
    pub reports: Vec<Report>,
    /// What it may do once the person said yes to the whole of it (0.139.0).
    #[serde(default)]
    pub jobs: Vec<Job>,
}

/// One job: its program is run once to plan it, which only reads, and again to do what was planned, after the person's yes.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Job {
    pub name: String,
    /// What its button says.
    pub title: String,
    /// Whether doing it goes online. Planning it never does.
    #[serde(default)]
    pub online: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Report {
    #[serde(default)]
    pub name: Option<String>,
    pub effect: String,
    /// The question it answers, as the Reports page lists it.
    #[serde(default)]
    pub question: Option<String>,
    /// The page of the Companion it joins, by the facts beside its answer (`plugin_facts`); any other word joins none.
    #[serde(default)]
    pub surface: Option<String>,
    #[serde(default)]
    pub waits: Option<String>,
    #[serde(default)]
    pub scope: Option<String>,
    /// Whether it takes `--top`, how many rows to show.
    #[serde(default)]
    pub top: bool,
    /// Whether it may run by itself, once the person lets its plugin (0.140.0, `plugin_itself`).
    #[serde(default)]
    pub itself: bool,
}

/// One page of its own in the page list.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Page {
    pub name: String,
    /// What the page list calls it.
    pub title: String,
    /// The HTML file it starts with, in `pages/`.
    pub file: String,
    /// The game it is for, by its id on the games list; none for any.
    #[serde(default)]
    pub game: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct File {
    pub path: String,
    pub size: u64,
    pub sha256: String,
}

impl Manifest {
    /// Everything that must be allowed before it may run, as plain keys: an allowance holds exactly these. Data alone asks nothing.
    pub fn needs(&self) -> BTreeSet<String> {
        let mut needs = BTreeSet::new();
        for (asked, key) in [
            (!self.commands.is_empty(), "tools"),
            (!self.pages.is_empty(), "pages"),
            (self.asks.games, "games"),
            (self.asks.repositories, "repositories"),
            (self.asks.folder, "folder"),
            (self.jobs().next().is_some(), "jobs"),
            (self.asks.changes.is_some(), "changes"),
            (self.asks.money.is_some(), "money"),
            (self.asks.ai.is_some(), "ai"),
        ] {
            if asked {
                needs.insert(key.to_owned());
            }
        }
        needs.extend(self.asks.online.iter().map(|asked| format!("online:{}", asked.name)));
        needs.extend(self.asks.programs.iter().map(|asked| format!("program:{}", asked.name)));
        needs
    }

    /// Every job of it, with the command it is one of.
    pub fn jobs(&self) -> impl Iterator<Item = (&Command, &Job)> {
        self.commands.iter().flat_map(|command| command.jobs.iter().map(move |job| (command, job)))
    }

    /// Whether anything of it runs: a program or a page. Everything else is read as data: themes, Guide entries, charts, languages and
    /// where games keep their files.
    pub fn runs(&self) -> bool {
        !self.commands.is_empty() || !self.pages.is_empty()
    }

    pub fn files_in(&self, folder: &str) -> Vec<&File> {
        self.files.iter().filter(|file| file.path.starts_with(folder)).collect()
    }
}

// ---------------------------------------------------------------- whose signature

/// A key trusted to sign plugins: whose it is, and its public half as the key maker wrote it.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Key {
    pub name: String,
    pub public: String,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct KeysFile {
    version: u64,
    #[serde(rename = "description")]
    _description: String,
    keys: Vec<Key>,
}

/// The keys this version of the program trusts; none until the owner has made one.
pub fn keys() -> Vec<Key> {
    // The file is part of the program and a test reads it, so a fault in it never reaches a person.
    let file: KeysFile = serde_json::from_str(include_str!("../../../config/plugin-keys.json"))
        .expect("config/plugin-keys.json is not readable");
    assert_eq!(file.version, 1, "config/plugin-keys.json is of another version");
    file.keys
}

/// The text inside one line of base64, as the key maker writes keys and signatures.
fn unwrapped(text: &str) -> Option<String> {
    use base64::Engine as _;
    let bytes = base64::engine::general_purpose::STANDARD.decode(text.trim()).ok()?;
    String::from_utf8(bytes).ok()
}

/// Who signed a plugin.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Signer {
    pub name: String,
    /// Who vouches for them, for an author who is not one of the keys the program itself trusts.
    pub vouched_by: Option<String>,
    /// The public half that signed it, as the key maker wrote it: what the public list names to withdraw an author.
    pub key: String,
}

/// An author's card, as one of the trusted keys signed it.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
struct Card {
    format: u64,
    name: String,
    /// What their plugins' ids begin with, so one author never stands in for another.
    ids: String,
    public: String,
}

/// What came with a plugin to say who it is from.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct Proof {
    pub signature: Option<String>,
    pub author: Option<String>,
    pub author_signature: Option<String>,
}

impl Proof {
    /// Each part by the name it is kept under, for those that are there.
    pub fn parts(&self) -> Vec<(&'static str, &String)> {
        [(SIGNATURE, &self.signature), (AUTHOR, &self.author), (AUTHOR_SIGNATURE, &self.author_signature)]
            .into_iter()
            .filter_map(|(name, part)| part.as_ref().map(|part| (name, part)))
            .collect()
    }

    /// Who signed this plugin's list: a trusted key, or an author one of them vouches for, for an id that is theirs. None otherwise.
    pub fn signer(&self, manifest: &[u8], id: &str, keys: &[Key]) -> Option<Signer> {
        let signature = self.signature.as_deref()?;
        if let Some(key) = key_of(manifest, signature, keys) {
            return Some(Signer { name: key.name.clone(), vouched_by: None, key: key.public.trim().to_owned() });
        }
        let card = self.author.as_deref()?;
        let voucher = key_of(card.as_bytes(), self.author_signature.as_deref()?, keys)?;
        let author: Card = serde_json::from_str(card).ok()?;
        let theirs = id.strip_prefix(author.ids.as_str()).is_some_and(|rest| rest.starts_with('.'));
        if author.format != FORMAT || !theirs || !author.ids.contains('.') || !line(&author.name, MAX_NAME) {
            return None;
        }
        let own = Key { name: author.name, public: author.public.trim().to_owned() };
        key_of(manifest, signature, std::slice::from_ref(&own))?;
        Some(Signer { name: own.name, vouched_by: Some(voucher.name.clone()), key: own.public })
    }
}

/// Which of these keys signed these bytes; none when none did.
fn key_of<'a>(bytes: &[u8], signature: &str, keys: &'a [Key]) -> Option<&'a Key> {
    let signature = Signature::decode(&unwrapped(signature)?).ok()?;
    keys.iter().find(|key| {
        unwrapped(&key.public)
            .and_then(|text| PublicKey::decode(&text).ok())
            .is_some_and(|public| public.verify(bytes, &signature, false).is_ok())
    })
}

// ---------------------------------------------------------------- reading one

/// A plugin's file, read whole: every file it names is here with the size and hash it says.
#[derive(Debug, Clone)]
pub struct Package {
    pub manifest: Manifest,
    /// `plugin.json` as it was signed.
    pub manifest_bytes: Vec<u8>,
    pub proof: Proof,
    pub signer: Option<Signer>,
    pub files: BTreeMap<String, Vec<u8>>,
}

pub fn sha256(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().fold(String::new(), |mut text, byte| {
        let _ = write!(text, "{byte:02x}");
        text
    })
}

/// What an archive holds: each file by its path.
pub type Archive = BTreeMap<String, Vec<u8>>;

/// Every file of an archive, read strictly: one way to read it, plain files at plain paths, and no more than a plugin may hold. `what`
/// is what it should be, as the reader of a refusal knows it ("a plugin"); a game's own tools come this way too (0.137.0, `game_tools`).
pub fn unzipped(bytes: &[u8], what: &str) -> Result<Archive, String> {
    if bytes.len() as u64 > MAX_ARCHIVE {
        return Err(format!("it is larger than {what} may be ({} MB at most)", MAX_ARCHIVE / 1024 / 1024));
    }
    let entries = listed(bytes, what)?;
    let mut archive = ZipArchive::new(Cursor::new(bytes)).map_err(|problem| format!("it is not {what} ({problem})"))?;
    if archive.len() != entries {
        return Err("it holds two files of one name, or a list of files that can't be trusted".into());
    }
    let mut found = Archive::new();
    let mut folded = BTreeSet::new();
    let mut expanded = 0u64;
    for index in 0..archive.len() {
        let mut entry =
            archive.by_index(index).map_err(|problem| format!("one of its files can't be read ({problem})"))?;
        let path = std::str::from_utf8(entry.name_raw())
            .map_err(|_| "one of its files has a name that can't be read".to_owned())?
            .to_owned();
        plain_path(&path)?;
        if !folded.insert(path.to_ascii_lowercase()) {
            return Err(format!("it holds {path} twice, differing only in capitals"));
        }
        if entry.encrypted() || entry.is_symlink() || entry.is_dir() {
            return Err(format!("{path} is not a plain file"));
        }
        if !matches!(entry.compression(), CompressionMethod::Stored | CompressionMethod::Deflated) {
            return Err(format!("{path} is packed in a way this program doesn't read"));
        }
        let most = match path.as_str() {
            MANIFEST => MAX_MANIFEST,
            SIGNATURE | AUTHOR | AUTHOR_SIGNATURE => MAX_SIGNATURE,
            _ => MAX_FILE,
        };
        let mut content = Vec::new();
        // What the archive says of a file's size is never believed: at most the limit is read, whatever it says.
        entry
            .by_ref()
            .take(most + 1)
            .read_to_end(&mut content)
            .map_err(|problem| format!("{path} can't be read ({problem})"))?;
        expanded += content.len() as u64;
        if content.len() as u64 > most || expanded > MAX_EXPANDED {
            return Err(format!("{path} makes it larger than {what} may be"));
        }
        found.insert(path, content);
    }
    Ok(found)
}

/// Reads a plugin's file and checks all of it; what is wrong, in words, when anything is.
pub fn read(bytes: &[u8], keys: &[Key]) -> Result<Package, String> {
    let mut found = unzipped(bytes, "a plugin")?;
    let manifest_bytes = found.remove(MANIFEST).ok_or(format!("it has no {MANIFEST}, so it is not a plugin"))?;
    let mut words = |name: &str| match found.remove(name) {
        Some(bytes) => String::from_utf8(bytes).map(Some).map_err(|_| format!("its {name} can't be read")),
        None => Ok(None),
    };
    let proof =
        Proof { signature: words(SIGNATURE)?, author: words(AUTHOR)?, author_signature: words(AUTHOR_SIGNATURE)? };
    let manifest = parse(&manifest_bytes)?;
    let signer = proof.signer(&manifest_bytes, &manifest.id, keys);
    same(&manifest.files, &found)?;
    for file in manifest.files_in(THEMES) {
        crate::themes::usable(&text_of(&found, &file.path)?, false)
            .map_err(|why| format!("its theme {} can't be used: {why}", file.path))?;
    }
    for file in manifest.files_in(GUIDE) {
        text_of(&found, &file.path)?;
    }
    for (path, content) in &found {
        plugin_data::read(path, content).transpose()?;
    }
    Ok(Package { manifest, manifest_bytes, proof, signer, files: found })
}

/// How many files the archive's own list says it has, read from its last bytes. Nothing may stand before or after the archive, and
/// it may not be one of several, so there is exactly one way to read it.
fn listed(bytes: &[u8], what: &str) -> Result<usize, String> {
    const END: usize = 22;
    let not_one = || format!("it is not {what}");
    if bytes.len() < END || !bytes.starts_with(b"PK\x03\x04") {
        return Err(not_one());
    }
    let end = &bytes[bytes.len() - END..];
    if !end.starts_with(b"PK\x05\x06") || end[20..22] != [0, 0] || end[4..8] != [0, 0, 0, 0] {
        return Err("it holds more than its files, or is only part of one, so it is not read".into());
    }
    let here = u16::from_le_bytes([end[8], end[9]]);
    let count = u16::from_le_bytes([end[10], end[11]]);
    if here != count {
        return Err(not_one());
    }
    if usize::from(count) > MAX_FILES + BESIDE.len() {
        return Err(format!("it holds {count} files, and may hold at most {MAX_FILES}"));
    }
    Ok(usize::from(count))
}

fn text_of(files: &BTreeMap<String, Vec<u8>>, path: &str) -> Result<String, String> {
    let bytes = files.get(path).ok_or(format!("it has no {path}"))?;
    if bytes.len() as u64 > MAX_GUIDE {
        return Err(format!("{path} is larger than such a file may be"));
    }
    String::from_utf8(bytes.clone()).map_err(|_| format!("{path} is not text"))
}

/// Every file listed is there, as listed, and nothing else is.
pub fn same(files: &[File], found: &Archive) -> Result<(), String> {
    for file in files {
        let content = found.get(&file.path).ok_or(format!("it lists {}, which is not there", file.path))?;
        if content.len() as u64 != file.size || sha256(content) != file.sha256 {
            return Err(format!("{} is not the file its maker packed", file.path));
        }
    }
    match found.keys().find(|path| !files.iter().any(|file| &file.path == *path)) {
        Some(extra) => Err(format!("it holds {extra}, which its list doesn't name")),
        None => Ok(()),
    }
}

// ---------------------------------------------------------------- checks on what it says

/// Names Windows keeps for devices, in any folder and with any ending.
const DEVICES: [&str; 22] = [
    "con", "prn", "aux", "nul", "com1", "com2", "com3", "com4", "com5", "com6", "com7", "com8", "com9", "lpt1", "lpt2",
    "lpt3", "lpt4", "lpt5", "lpt6", "lpt7", "lpt8", "lpt9",
];

pub(crate) fn device(part: &str) -> bool {
    let first = part.split('.').next().unwrap_or_default().to_ascii_lowercase();
    DEVICES.contains(&first.as_str())
}

/// A path any system can hold, that stays inside the folder it is put in: plain letters, digits, dots, dashes and underscores.
pub fn plain_path(path: &str) -> Result<(), String> {
    let parts: Vec<&str> = path.split('/').collect();
    let plain = |part: &&str| {
        !part.is_empty()
            && part.len() <= MAX_PART
            && part.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'-' | b'_'))
            && !part.ends_with('.')
            && !part.starts_with('.')
            && !device(part)
    };
    if path.len() <= MAX_PATH && parts.len() <= MAX_PARTS && parts.iter().all(plain) {
        Ok(())
    } else {
        Err(format!("it holds a file named {:?}, which a plugin may not", checks::one_line(path)))
    }
}

/// Whether a character hides, breaks or turns the text round.
pub(crate) fn hides(c: char) -> bool {
    c.is_control()
        || matches!(c, '\u{200B}'..='\u{200F}' | '\u{2028}'..='\u{202E}' | '\u{2060}'..='\u{2069}' | '\u{FEFF}')
}

/// One line a person reads: no line breaks, and nothing that hides or turns the text round.
pub fn line(text: &str, longest: usize) -> bool {
    !text.trim().is_empty() && text.chars().count() <= longest && !text.chars().any(hides)
}

pub(crate) fn word(text: &str) -> bool {
    (1..=48).contains(&text.len())
        && text.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
        && text.starts_with(|c: char| c.is_ascii_lowercase())
}

/// An id a plugin may have: `org.example.name`, three parts or more, so two authors' plugins never share one.
pub fn valid_id(id: &str) -> bool {
    let parts: Vec<&str> = id.split('.').collect();
    id.len() <= MAX_ID && (3..=6).contains(&parts.len()) && parts.iter().all(|part| word(part)) && !device(id)
}

/// A version as three numbers, to compare; none for anything else.
pub fn version(text: &str) -> Option<[u64; 3]> {
    let number = |part: &str| -> Option<u64> {
        let plain =
            part.len() <= 6 && part.bytes().all(|b| b.is_ascii_digit()) && (part == "0" || !part.starts_with('0'));
        if plain { part.parse().ok() } else { None }
    };
    let parts: Vec<u64> = text.split('.').map(number).collect::<Option<_>>()?;
    parts.try_into().ok()
}

/// `plugin.json`, read and checked by itself; what is wrong, in words.
pub fn parse(bytes: &[u8]) -> Result<Manifest, String> {
    let head: serde_json::Value =
        serde_json::from_slice(bytes).map_err(|problem| format!("its {MANIFEST} can't be read ({problem})"))?;
    if head["format"].as_u64() != Some(FORMAT) {
        return Err(format!("it is made for plugin format {}, and this version reads format {FORMAT}", head["format"]));
    }
    let manifest: Manifest =
        serde_json::from_slice(bytes).map_err(|problem| format!("its {MANIFEST} can't be used ({problem})"))?;
    check(&manifest)?;
    Ok(manifest)
}

fn check(manifest: &Manifest) -> Result<(), String> {
    if !valid_id(&manifest.id) {
        return Err(format!("its id {:?} is not one a plugin may have, such as org.example.name", manifest.id));
    }
    if version(&manifest.version).is_none() {
        return Err(format!("its version {:?} is not three numbers, such as 1.0.0", manifest.version));
    }
    let versions = [Some(&manifest.companion.from), manifest.companion.before.as_ref()];
    if versions.into_iter().flatten().any(|text| version(text).is_none()) {
        return Err("the Companion versions it fits are not three numbers each".into());
    }
    for (what, text, longest) in [
        ("name", &manifest.name, MAX_NAME),
        ("author", &manifest.author, MAX_NAME),
        ("summary", &manifest.summary, MAX_LINE),
    ] {
        if !line(text, longest) {
            return Err(format!("its {what} must be one plain line of up to {longest} characters"));
        }
    }
    check_files(&manifest.files)?;
    check_asks(&manifest.asks)?;
    check_pages(manifest)?;
    check_commands(manifest)?;
    plugin_settings::check(&manifest.settings)?;
    let asks = &manifest.asks;
    if manifest.jobs().next().is_none() && (asks.changes.is_some() || asks.money.is_some() || asks.ai.is_some()) {
        return Err("it asks to change files, to spend money or to ask an AI service, and has no job that could".into());
    }
    if asks.changes.is_some() && !asks.repositories {
        return Err("it asks to put files in repositories, and not to know where they are".into());
    }
    Ok(())
}

fn check_files(files: &[File]) -> Result<(), String> {
    if files.is_empty() || files.len() > MAX_FILES {
        return Err(format!("it lists {} files; a plugin has from 1 to {MAX_FILES}", files.len()));
    }
    for folder in plugin_data::FOLDERS {
        if files.iter().filter(|file| file.path.starts_with(folder)).count() > plugin_data::MAX_OF_A_KIND {
            return Err(format!("it has more than {} files in {folder}", plugin_data::MAX_OF_A_KIND));
        }
    }
    let mut seen = BTreeSet::new();
    for file in files {
        let path = file.path.as_str();
        plain_path(path)?;
        if !seen.insert(path.to_ascii_lowercase()) {
            return Err(format!("it lists {path} twice"));
        }
        let depth = path.matches('/').count();
        let placed = READ_BY_PEOPLE.contains(&path)
            || (path.starts_with(THEMES) && depth == 1 && path.ends_with(".json"))
            || (plugin_data::FOLDERS.iter().any(|folder| path.starts_with(folder))
                && depth == 1
                && path.ends_with(".json"))
            || (path.starts_with(GUIDE) && depth == 1 && path.ends_with(".md"))
            || path.starts_with(TOOLS)
            || path.strip_prefix(PAGES).is_some_and(|own| {
                own.rsplit_once('.').is_some_and(|(_, kind)| PAGE_KINDS.contains(&kind)) && !DOOR_FILES.contains(&own)
            });
        if !placed {
            return Err(format!("it lists {path}, which has no place in a plugin"));
        }
        if file.sha256.len() != 64 || !file.sha256.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f')) {
            return Err(format!("its check number for {path} is not one"));
        }
    }
    Ok(())
}

fn check_asks(asks: &Asks) -> Result<(), String> {
    let address = |name: &str| {
        name.len() <= 100
            && name.contains('.')
            && name.split('.').all(|part| {
                !part.is_empty() && part.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
            })
    };
    let program = |name: &str| plain_path(name).is_ok() && !name.contains('/');
    if [&asks.changes, &asks.money, &asks.ai].into_iter().flatten().any(|why| !line(why, MAX_LINE)) {
        return Err("it doesn't say why it asks to change files, to spend money or to ask an AI service".into());
    }
    for (asked, valid, what) in [
        (&asks.online, &address as &dyn Fn(&str) -> bool, "an address to go online to"),
        (&asks.programs, &program, "a program to run"),
    ] {
        if asked.len() > MAX_ASKED {
            return Err(format!("it asks for more than {MAX_ASKED} of one kind"));
        }
        let mut seen = BTreeSet::new();
        for each in asked {
            if !valid(&each.name) || !seen.insert(&each.name) {
                return Err(format!("{:?} is not {what}, or is asked for twice", checks::one_line(&each.name)));
            }
            if !line(&each.why, MAX_LINE) {
                return Err(format!("it doesn't say why it asks for {}", each.name));
            }
        }
    }
    Ok(())
}

fn check_pages(manifest: &Manifest) -> Result<(), String> {
    if manifest.pages.len() > MAX_PAGES {
        return Err(format!("it has more than {MAX_PAGES} pages"));
    }
    if manifest.pages.is_empty() && !manifest.files_in(PAGES).is_empty() {
        return Err("it holds files for pages, and names no page".into());
    }
    let mut names = BTreeSet::new();
    for page in &manifest.pages {
        let name = &page.name;
        if !word(name) || !names.insert(name) {
            return Err(format!("its page {:?} has a name it may not, or one used twice", checks::one_line(name)));
        }
        if !line(&page.title, MAX_TITLE) {
            return Err(format!("its page {name} needs a title of one plain line, up to {MAX_TITLE} characters"));
        }
        let own = page.file.starts_with(PAGES)
            && page.file.ends_with(".html")
            && manifest.files.iter().any(|f| f.path == page.file);
        if !own {
            return Err(format!("its page {name} names no HTML file of its own in {PAGES}"));
        }
        if page.game.as_deref().is_some_and(|game| !crate::games::valid_id(game)) {
            return Err(format!("its page {name} is for a game with no id there can be"));
        }
    }
    Ok(())
}

fn check_commands(manifest: &Manifest) -> Result<(), String> {
    if manifest.commands.len() > MAX_COMMANDS {
        return Err(format!("it has more than {MAX_COMMANDS} commands"));
    }
    let mut names = BTreeSet::new();
    for command in &manifest.commands {
        let name = &command.name;
        if !word(name) || !names.insert(name) {
            return Err(format!("its command {:?} has a name it may not, or one used twice", checks::one_line(name)));
        }
        if !line(&command.summary, MAX_LINE) {
            return Err(format!("its command {name} doesn't say what it does"));
        }
        let program = &command.program;
        if !program.starts_with(TOOLS)
            || !program.ends_with(".py")
            || !manifest.files.iter().any(|file| &file.path == program)
        {
            return Err(format!("its command {name} names no Python file of its own"));
        }
        if command.game.as_deref().is_some_and(|game| !crate::games::valid_id(game)) {
            return Err(format!("its command {name} is for a game with no id there can be"));
        }
        if command.reports.is_empty() && command.jobs.is_empty() {
            return Err(format!("its command {name} has no reports and no jobs"));
        }
        if command.reports.len() > MAX_REPORTS || command.jobs.len() > MAX_JOBS {
            return Err(format!("its command {name} has more than {MAX_REPORTS} reports or {MAX_JOBS} jobs"));
        }
        let mut reports = BTreeSet::new();
        for report in &command.reports {
            check_report(manifest, command, report)?;
            if !reports.insert(&report.name) {
                return Err(format!("its command {name} names a report twice"));
            }
        }
        let mut names: BTreeSet<&str> = command.reports.iter().filter_map(|report| report.name.as_deref()).collect();
        for job in &command.jobs {
            if !word(&job.name) || !names.insert(&job.name) {
                let shown = checks::one_line(&job.name);
                return Err(format!("its job {shown:?} has a name it may not, or one used twice"));
            }
            if !line(&job.title, MAX_NAME) {
                return Err(format!("its job {} needs a title of one plain line", job.name));
            }
            if job.online && manifest.asks.online.is_empty() {
                return Err(format!("its job {} goes online, and it asks for no address", job.name));
            }
        }
    }
    Ok(())
}

fn check_report(manifest: &Manifest, command: &Command, report: &Report) -> Result<(), String> {
    let name = format!("{} {}", command.name, report.name.as_deref().unwrap_or_default());
    let name = name.trim();
    let words = [&report.name, &report.surface];
    if words.into_iter().flatten().any(|text| !word(text)) {
        return Err(format!("its report {name} has a name or a surface it may not"));
    }
    if report.waits.as_deref().is_some_and(|text| !checks::plain_name(text)) {
        return Err(format!("its report {name} names a count it may not"));
    }
    match report.effect.as_str() {
        READS => {}
        READS_ONLINE if !manifest.asks.online.is_empty() => {}
        READS_ONLINE => return Err(format!("its report {name} goes online, and it asks for no address")),
        other => {
            return Err(format!(
                "its report {name} is {:?}; a report may only read, and what changes something is a job",
                checks::one_line(other)
            ));
        }
    }
    if report.question.as_deref().is_some_and(|text| !line(text, MAX_LINE)) {
        return Err(format!("its report {name} asks no plain question"));
    }
    if report.surface.as_deref() == Some(ATLAS) && (command.game.is_none() || report.question.is_none()) {
        return Err(format!("its report {name} is for the Atlas, so its command names the game and it has a question"));
    }
    match (&command.game, report.scope.as_deref()) {
        (Some(_), None) | (None, Some(MACHINE)) => Ok(()),
        (None, _) => {
            Err(format!("its report {name} is for no game, so it must read this PC as a whole (scope {MACHINE})"))
        }
        (Some(_), Some(_)) => Err(format!("its report {name} is for one game and for the whole PC, and can't be both")),
    }
}

#[cfg(test)]
#[path = "tests/plugin_file.rs"]
pub(crate) mod tests;
