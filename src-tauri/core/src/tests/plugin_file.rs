use super::*;
use base64::Engine as _;
use serde_json::{Value, json};
use std::io::Write as _;
use std::sync::OnceLock;
use zip::write::{SimpleFileOptions, ZipWriter};

/// A key made for this run of the tests and forgotten with it; the real one is the owner's alone.
fn test_pair() -> &'static minisign::KeyPair {
    static MADE: OnceLock<minisign::KeyPair> = OnceLock::new();
    MADE.get_or_init(|| minisign::KeyPair::generate_unencrypted_keypair().unwrap())
}

fn wrapped(text: &str) -> String {
    base64::engine::general_purpose::STANDARD.encode(text)
}

fn public(pair: &minisign::KeyPair) -> String {
    wrapped(&pair.pk.to_box().unwrap().to_string())
}

pub(crate) fn test_keys() -> Vec<Key> {
    vec![Key { name: "Test signer".into(), public: public(test_pair()) }]
}

pub(crate) fn sign(bytes: &[u8]) -> String {
    sign_with(test_pair(), bytes)
}

fn sign_with(pair: &minisign::KeyPair, bytes: &[u8]) -> String {
    wrapped(&minisign::sign(Some(&pair.pk), &pair.sk, bytes, None, None).unwrap().to_string())
}

pub(crate) fn listing(files: &[(&str, &[u8])]) -> Value {
    files
        .iter()
        .map(|(path, content)| json!({"path": path, "size": content.len(), "sha256": sha256(content)}))
        .collect()
}

/// A plugin's `plugin.json` with one command, for tests to change.
pub(crate) fn manifest(version: &str, files: &[(&str, &[u8])]) -> Value {
    json!({
        "format": 1, "id": "org.example.sizes", "name": "Sizes", "author": "A tester", "version": version,
        "summary": "How big things are.", "companion": {"from": "0.134.0"},
        "asks": {"repositories": true, "folder": true},
        "commands": [{
            "name": "sizes", "summary": "How big each thing is.", "program": "tools/sizes.py",
            "reports": [{"effect": "reads", "question": "How big is each thing?", "scope": "machine", "top": true}],
        }],
        "files": listing(files),
    })
}

pub(crate) fn zipped(files: &[(&str, &[u8])]) -> Vec<u8> {
    let mut writer = ZipWriter::new(Cursor::new(Vec::new()));
    for (path, content) in files {
        writer.start_file(*path, SimpleFileOptions::default()).unwrap();
        writer.write_all(content).unwrap();
    }
    writer.finish().unwrap().into_inner()
}

/// The whole file, signed with the test key.
pub(crate) fn packed(manifest: &Value, files: &[(&str, &[u8])]) -> Vec<u8> {
    let bytes = serde_json::to_vec_pretty(manifest).unwrap();
    let signature = sign(&bytes);
    let mut all = vec![(MANIFEST, bytes.as_slice()), (SIGNATURE, signature.as_bytes())];
    all.extend_from_slice(files);
    zipped(&all)
}

/// The whole file, signed by nobody.
pub(crate) fn unsigned(manifest: &Value, files: &[(&str, &[u8])]) -> Vec<u8> {
    let bytes = serde_json::to_vec_pretty(manifest).unwrap();
    let mut all = vec![(MANIFEST, bytes.as_slice())];
    all.extend_from_slice(files);
    zipped(&all)
}

/// An author with a key of their own, whom the test key vouches for.
pub(crate) struct Author {
    pair: minisign::KeyPair,
    card: String,
}

impl Author {
    pub(crate) fn new(name: &str, ids: &str) -> Self {
        let pair = minisign::KeyPair::generate_unencrypted_keypair().unwrap();
        let card = json!({"format": 1, "name": name, "ids": ids, "public": public(&pair)}).to_string();
        Self { pair, card }
    }

    pub(crate) fn key(&self) -> String {
        public(&self.pair)
    }

    pub(crate) fn proof(&self, manifest: &[u8]) -> Proof {
        Proof {
            signature: Some(sign_with(&self.pair, manifest)),
            author: Some(self.card.clone()),
            author_signature: Some(sign(self.card.as_bytes())),
        }
    }

    pub(crate) fn packed(&self, manifest: &Value, files: &[(&str, &[u8])]) -> Vec<u8> {
        let bytes = serde_json::to_vec_pretty(manifest).unwrap();
        let proof = self.proof(&bytes);
        let mut all = vec![(MANIFEST, bytes.as_slice())];
        all.extend(proof.parts().into_iter().map(|(name, part)| (name, part.as_bytes())));
        all.extend_from_slice(files);
        zipped(&all)
    }
}

const PROGRAM: &[u8] = b"print('hello')\n";
const FILES: &[(&str, &[u8])] = &[("tools/sizes.py", PROGRAM)];

fn refused(bytes: &[u8]) -> String {
    read(bytes, &test_keys()).map(|_| ()).expect_err("it was read")
}

/// The same plugin with its list changed: what is wrong with it.
fn changed(change: impl FnOnce(&mut Value)) -> String {
    let mut manifest = manifest("1.0.0", FILES);
    change(&mut manifest);
    refused(&packed(&manifest, FILES))
}

#[test]
fn a_signed_plugin_is_read_whole_and_says_who_signed_it() {
    let package = read(&packed(&manifest("1.0.0", FILES), FILES), &test_keys()).unwrap();
    let signer = package.signer.unwrap();
    assert_eq!((signer.name.as_str(), signer.vouched_by), ("Test signer", None));
    assert_eq!(signer.key, test_keys()[0].public);
    assert_eq!(package.files["tools/sizes.py"], PROGRAM);
    let needs: Vec<String> = package.manifest.needs().into_iter().collect();
    assert_eq!(needs, ["folder", "repositories", "tools"]);
}

#[test]
fn a_changed_byte_another_key_or_no_signature_is_not_signed() {
    let bytes = serde_json::to_vec(&manifest("1.0.0", FILES)).unwrap();
    let signature = sign(&bytes);
    let signed_by = |bytes: &[u8], signature: &str, keys: &[Key]| {
        let proof = Proof { signature: Some(signature.to_owned()), ..Proof::default() };
        proof.signer(bytes, "org.example.sizes", keys).map(|signer| signer.name)
    };
    assert!(signed_by(&bytes, &signature, &test_keys()).is_some());
    let mut other = bytes.clone();
    other.push(b' ');
    assert_eq!(signed_by(&other, &signature, &test_keys()), None);
    let stranger = minisign::KeyPair::generate_unencrypted_keypair().unwrap();
    assert_eq!(signed_by(&bytes, &signature, &[Key { name: "Stranger".into(), public: public(&stranger) }]), None);
    assert_eq!(signed_by(&bytes, &signature, &[]), None);
    assert_eq!(signed_by(&bytes, "not a signature", &test_keys()), None);
    assert_eq!(read(&unsigned(&manifest("1.0.0", FILES), FILES), &test_keys()).unwrap().signer, None);
}

#[test]
fn an_author_counts_only_when_a_trusted_key_vouches_for_them_and_only_for_their_own_ids() {
    let author = Author::new("Ash", "org.example");
    let list = manifest("1.0.0", FILES);
    let signer = read(&author.packed(&list, FILES), &test_keys()).unwrap().signer.unwrap();
    assert_eq!((signer.name.as_str(), signer.vouched_by.as_deref()), ("Ash", Some("Test signer")));
    assert_eq!(signer.key, author.key());
    assert_eq!(read(&author.packed(&list, FILES), &[]).unwrap().signer, None, "nobody vouches for them here");

    let bytes = serde_json::to_vec(&list).unwrap();
    let signer = |proof: &Proof, id: &str| proof.signer(&bytes, id, &test_keys());
    let good = author.proof(&bytes);
    assert!(signer(&good, "org.example.sizes").is_some());
    for other in ["org.examples.sizes", "org.other.sizes", "org.example"] {
        assert_eq!(signer(&good, other), None, "{other}");
    }
    let mut own_word = good.clone();
    own_word.author_signature = Some(sign_with(&author.pair, author.card.as_bytes()));
    assert_eq!(signer(&own_word, "org.example.sizes"), None, "nobody vouches for themselves");
    let mut renamed = good.clone();
    renamed.author = Some(author.card.replace("Ash", "House D'thorga"));
    assert_eq!(signer(&renamed, "org.example.sizes"), None);
    let mut borrowed = good.clone();
    borrowed.signature = Some(sign_with(&Author::new("Other", "org.example").pair, &bytes));
    assert_eq!(signer(&borrowed, "org.example.sizes"), None, "another key than the card's");
    // A card for a whole ending such as "org" would cover everybody.
    let wide = Author::new("Ash", "org");
    assert_eq!(signer(&wide.proof(&bytes), "org.example.sizes"), None);
}

/// The tool kit's `plugins check` answers the same cases for a plugin's author (its `tests/test_plugins.py`).
#[test]
fn the_tool_kit_and_the_companion_agree_on_what_a_plugin_may_say() {
    let shared = include_str!("../../../../external/phobos-modkit/fixtures/plugins/manifests.json");
    let shared: Value = serde_json::from_str(shared).unwrap();
    let cases = shared_cases(&shared["base"], &shared["cases"]);
    assert!(cases.len() > 100);
    for (name, list, may) in cases {
        let answer = parse(&serde_json::to_vec(&list).unwrap());
        assert_eq!(answer.is_ok(), may, "{name}: {:?}", answer.err());
    }
}

/// Each shared case: its name, what it is once changed, and whether it may be used.
pub(crate) fn shared_cases(base: &Value, cases: &Value) -> Vec<(String, Value, bool)> {
    let changed = |case: &Value| {
        let mut list = base.clone();
        for path in case["remove"].as_array().into_iter().flatten() {
            let (parent, name) = path.as_str().unwrap().rsplit_once('/').unwrap();
            match list.pointer_mut(parent).unwrap() {
                Value::Object(fields) => drop(fields.remove(name)),
                Value::Array(lines) => drop(lines.remove(name.parse().unwrap())),
                other => panic!("{path} is inside {other}"),
            }
        }
        for (path, value) in case["set"].as_object().into_iter().flatten() {
            let (parent, name) = path.rsplit_once('/').unwrap();
            match list.pointer_mut(parent).unwrap() {
                Value::Object(fields) => drop(fields.insert(name.to_owned(), value.clone())),
                Value::Array(lines) if name == "-" => lines.push(value.clone()),
                Value::Array(lines) => lines[name.parse::<usize>().unwrap()] = value.clone(),
                other => panic!("{path} is inside {other}"),
            }
        }
        (case["name"].as_str().unwrap().to_owned(), list, case["ok"].as_bool().unwrap())
    };
    cases.as_array().unwrap().iter().map(changed).collect()
}

#[test]
fn every_file_is_the_one_listed_and_no_other() {
    let list = manifest("1.0.0", FILES);
    assert!(
        refused(&packed(&list, &[("tools/sizes.py", b"print('other')\n")])).contains("not the file its maker packed")
    );
    assert!(refused(&packed(&list, &[])).contains("is not there"));
    assert!(
        refused(&packed(&list, &[("tools/sizes.py", PROGRAM), ("tools/json.py", b"")])).contains("doesn't name"),
        "a file beside the program could stand in for one of Python's own"
    );
}

#[test]
fn names_that_leave_the_folder_or_fool_windows_are_refused() {
    for path in [
        "../evil.py",
        "/etc/evil.py",
        "tools/../../evil.py",
        "C:/evil.py",
        "tools\\evil.py",
        "tools//evil.py",
        "tools/nul.py",
        "tools/com1",
        "tools/evil.py.",
        "tools/.hidden",
        "tools/sp ace.py",
        "tools/evil.py:stream",
        "tools/\u{e9}.py",
        "",
    ] {
        assert!(plain_path(path).is_err(), "{path:?}");
    }
    assert!(plain_path("tools/parts/one_two-3.py").is_ok());
    let list = manifest("1.0.0", FILES);
    assert!(refused(&packed(&list, &[("tools/sizes.py", PROGRAM), ("../evil.py", b"")])).contains("may not"));
    assert!(refused(&packed(&list, &[("tools/sizes.py", PROGRAM), ("tools/SIZES.py", b"")])).contains("capitals"));
}

#[test]
fn an_archive_with_anything_hidden_about_it_is_refused() {
    let good = packed(&manifest("1.0.0", FILES), FILES);
    let before = [b"MZ", good.as_slice()].concat();
    let after = [good.as_slice(), b"more"].concat();
    assert!(refused(&before).contains("not a plugin"));
    assert!(refused(&after).contains("more than its files"));
    assert!(refused(b"hello").contains("not a plugin"));
    assert!(refused(&good[..good.len() / 2]).contains("only part of one"));
    // Two files of one name: the second stands in for the first in some readers, so neither is believed.
    let twins = zipped(&[("tools/aaaa.py", b"one"), ("tools/bbbb.py", b"two")]);
    let mut same = twins.clone();
    for at in 0..same.len() - 13 {
        if &same[at..at + 13] == b"tools/bbbb.py" {
            same[at..at + 13].copy_from_slice(b"tools/aaaa.py");
        }
    }
    assert_ne!(same, twins);
    let why = refused(&same);
    assert!(why.contains("two files of one name") || why.contains("twice"), "{why}");
}

#[test]
fn a_file_that_grows_past_the_limit_is_stopped_whatever_it_says_of_itself() {
    let bomb = vec![0u8; usize::try_from(MAX_FILE).unwrap() + 1];
    let bytes = packed(&manifest("1.0.0", FILES), &[("tools/sizes.py", PROGRAM), ("tools/big.py", &bomb)]);
    assert!(bytes.len() < 1024 * 1024, "it packs small");
    assert!(refused(&bytes).contains("larger than a plugin may be"));
}

#[test]
fn a_list_this_version_cannot_honour_is_refused_in_words() {
    assert!(changed(|m| m["format"] = json!(2)).contains("plugin format 2"));
    assert!(changed(|m| m["id"] = json!("sizes")).contains("org.example.name"));
    assert!(changed(|m| m["id"] = json!("con.example.sizes")).contains("org.example.name"));
    assert!(changed(|m| m["version"] = json!("1.0")).contains("three numbers"));
    assert!(changed(|m| m["name"] = json!("Sizes\u{202E}gnp")).contains("one plain line"));
    assert!(changed(|m| m["surprise"] = json!(true)).contains("surprise"));
    assert!(changed(|m| m["commands"][0]["program"] = json!("tools/other.py")).contains("no Python file"));
    assert!(changed(|m| m["commands"][0]["reports"][0]["effect"] = json!("writes")).contains("may only read"));
    assert!(changed(|m| m["commands"][0]["reports"][0]["effect"] = json!("reads-online")).contains("no address"));
    assert!(changed(|m| m["commands"][0]["reports"][0]["scope"] = Value::Null).contains("for no game"));
    assert!(changed(|m| m["asks"]["online"] = json!([{"name": "https://x/y", "why": "to look"}])).contains("address"));
    assert!(changed(|m| m["asks"]["programs"] = json!([{"name": "git", "why": ""}])).contains("why"));
    let page: &[(&str, &[u8])] = &[("pages/index.html", b"<script>")];
    assert!(refused(&packed(&manifest("1.0.0", page), page)).contains("names no page"));
    let odd: &[(&str, &[u8])] = &[("run.exe", b"MZ")];
    assert!(refused(&packed(&manifest("1.0.0", odd), odd)).contains("no place"));
}

#[test]
fn its_themes_are_held_to_the_checks_every_theme_is() {
    let theme = include_str!("../../../../themes/high-contrast.json");
    let own = theme.replace("org.phobosdthorga.companion.", "org.example.");
    let files: &[(&str, &[u8])] = &[("themes/night.json", own.as_bytes())];
    let mut list = manifest("1.0.0", files);
    list["commands"] = json!([]);
    list["asks"] = json!({});
    let package = read(&packed(&list, files), &test_keys()).unwrap();
    assert!(package.manifest.needs().is_empty(), "data alone asks for nothing");
    let reserved: &[(&str, &[u8])] = &[("themes/night.json", theme.as_bytes())];
    list["files"] = listing(reserved);
    assert!(refused(&packed(&list, reserved)).contains("can't be used"));
}

#[test]
fn the_keys_trusted_can_be_read_and_none_is_the_updaters() {
    let updater = include_str!("../../../tauri.conf.json");
    for key in keys() {
        assert!(unwrapped(&key.public).is_some_and(|text| PublicKey::decode(&text).is_ok()), "{}", key.name);
        assert!(!updater.contains(&key.public), "losing one key must never lose the other");
    }
}

/// A plugin whose one page is made of these files, with nothing else in it.
pub(crate) fn with_pages(files: &[(&str, &[u8])]) -> Value {
    let mut made = manifest("1.0.0", files);
    made["commands"] = json!([]);
    made["asks"] = json!({});
    made["pages"] = json!([{"name": "overview", "title": "Sizes", "file": "pages/index.html"}]);
    made
}

pub(crate) const PAGE: &[(&str, &[u8])] =
    &[("pages/index.html", b"<p>Words</p>"), ("pages/parts/page.js", b"companion.ready;")];

#[test]
fn its_own_pages_are_asked_for_and_hold_only_what_a_page_is_made_of() {
    let read_one = |made: &Value, files: &[(&str, &[u8])]| read(&packed(made, files), &test_keys());
    let package = read_one(&with_pages(PAGE), PAGE).unwrap();
    assert!(package.manifest.needs().contains("pages"));
    let refused = |change: &dyn Fn(&mut Value)| {
        let mut made = with_pages(PAGE);
        change(&mut made);
        read_one(&made, PAGE).map(|_| ()).unwrap_err()
    };
    assert!(refused(&|m| m["pages"][0]["file"] = json!("pages/parts/page.js")).contains("no HTML file"));
    assert!(refused(&|m| m["pages"][0]["file"] = json!("pages/missing.html")).contains("no HTML file"));
    assert!(refused(&|m| m["pages"][0]["title"] = json!("x".repeat(33))).contains("title"));
    assert!(refused(&|m| m["pages"][0]["game"] = json!("a game")).contains("no id"));
    assert!(refused(&|m| m["pages"][0]["name"] = json!("Over view")).contains("a name it may not"));
    let twice = |m: &mut Value| m["pages"] = json!([m["pages"][0].clone(), m["pages"][0].clone()]);
    assert!(refused(&twice).contains("used twice"));
    // The Companion serves its own door to every page; a plugin never stands in for it. Nor may a page bring a program.
    for name in ["pages/companion.js", "pages/companion.css", "pages/run.exe", "pages/plain"] {
        let files: &[(&str, &[u8])] = &[("pages/index.html", b"<p>"), (name, b"x")];
        assert!(read_one(&with_pages(files), files).unwrap_err().contains("no place"), "{name}");
    }
}
