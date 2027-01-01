use super::*;
use crate::plugin_file::sha256;
use crate::plugin_file::tests::{Author, listing, sign, test_keys, zipped};
use crate::plugin_store::tests::scratch;
use std::process::Command;

const KIT: &str = "1.2.0";
const FILES: &[(&str, &[u8])] = &[
    ("LICENSE", b"MIT\n"),
    ("games/rimworld/commands.py", b"COMMANDS = {}\n"),
    ("tools/heap/reader.dll", b"not really\n"),
];

/// What a package says of itself, for tests to change.
fn pack(version: &str, kits: &[&str], files: &[(&str, &[u8])]) -> Value {
    json!({
        "format": 1, "id": "org.phobosdthorga.tools.rimworld", "game": "rimworld", "name": "RimWorld",
        "version": version, "kits": kits, "files": listing(files),
    })
}

/// The whole file, with what says whose it is.
fn zip_of(pack: &Value, proof: impl FnOnce(&[u8]) -> Proof, files: &[(&str, &[u8])]) -> Vec<u8> {
    let list = serde_json::to_vec_pretty(pack).unwrap();
    let proof = proof(&list);
    let mut all = vec![(PACK, list.as_slice())];
    all.extend(proof.parts().into_iter().map(|(name, part)| (name, part.as_bytes())));
    all.extend_from_slice(files);
    zipped(&all)
}

fn unsigned(pack: &Value, files: &[(&str, &[u8])]) -> Vec<u8> {
    zip_of(pack, |_| Proof::default(), files)
}

fn packed(pack: &Value, files: &[(&str, &[u8])]) -> Vec<u8> {
    zip_of(pack, |list| Proof { signature: Some(sign(list)), ..Proof::default() }, files)
}

fn made_with() -> Vec<u8> {
    unsigned(&pack(KIT, &[KIT], FILES), FILES)
}

fn signed(version: &str, kits: &[&str]) -> Vec<u8> {
    packed(&pack(version, kits, FILES), FILES)
}

/// What the installer of a program with this kit says.
fn left_out(kit: &str, package: &[u8]) -> Apart {
    serde_json::from_value(json!({"version": 1, "kit": kit, "packages": [{
        "game": "rimworld", "name": "RimWorld", "version": kit, "file": "DthorgaRimWorldTools.zip",
        "bytes": package.len(), "sha256": sha256(package),
    }]}))
    .unwrap()
}

fn store(data: &Path) -> Store {
    Store::new(data, left_out(KIT, &made_with()), test_keys())
}

fn listed(data: &Path, tools: Value, withdrawn: Value) {
    let list = json!({"format": 1, "plugins": [], "gameTools": tools, "withdrawn": withdrawn});
    List::keep(&crate::plugin_store::folder(data), &list, 1).unwrap();
}

fn line(version: &str, kits: &[&str]) -> Value {
    json!({"game": "rimworld", "name": "RimWorld", "version": version, "kits": kits, "file": "files/one.zip", "bytes": 1, "sha256": ""})
}

fn versions(store: &Store) -> Vec<String> {
    store.sources("rimworld").iter().map(|source| source.version().to_owned()).collect()
}

fn one(store: &Store) -> Standing {
    let mut standing = store.standing();
    assert_eq!(standing.len(), 1);
    standing.remove(0)
}

fn refused(store: &Store, package: &[u8]) -> String {
    store.put(package).expect_err("it was put in").detail
}

#[test]
fn the_package_this_version_was_made_with_goes_in_unsigned_and_is_used_at_once() {
    let data = scratch();
    let store = store(&data);
    let before = one(&store);
    assert_eq!((before.plugin.as_str(), before.wanted, before.version, before.problem), ("rimworld", true, None, None));
    assert_eq!(versions(&store), [KIT]);
    assert_eq!(store.put(&made_with()).unwrap(), ("rimworld".into(), KIT.into()));
    let now = one(&store);
    assert_eq!((now.version.as_deref(), now.newer, now.problem), (Some(KIT), false, None));
    assert!(versions(&store).is_empty(), "the newest there are is here");
    let [folder] = &store.in_use()[..] else { panic!("one folder is in use") };
    assert!(folder.join("games/rimworld/commands.py").is_file() && folder.join("tools/heap/reader.dll").is_file());
    let told = prefs::read_json(&data.join(FOLDER).join(IN_USE)).unwrap().unwrap();
    assert_eq!(told, json!({"version": 1, "folders": [folder]}));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn any_other_must_be_signed_by_a_key_the_program_trusts_itself() {
    let data = scratch();
    let store = store(&data);
    let newer = pack("1.2.1", &[KIT], FILES);
    assert!(refused(&store, &unsigned(&newer, FILES)).contains("no key the Companion trusts signed it"));
    let author = Author::new("An author", "org.phobosdthorga");
    // Their card lets an author sign plugins, never a game's tools: all that is read of who signed one is its one signature.
    let theirs = zip_of(&newer, |list| author.proof(list), FILES);
    assert!(refused(&store, &theirs).contains("no key the Companion trusts signed it"));
    let mut broken = made_with();
    let middle = broken.len() / 2;
    broken[middle] ^= 1;
    store.put(&broken).unwrap_err();
    assert!(store.in_use().is_empty());
    store.put(&packed(&newer, FILES)).unwrap();
    let now = one(&store);
    assert_eq!((now.version.as_deref(), now.newer), (Some("1.2.1"), true));
    let later = Store::new(&data, left_out(KIT, &made_with()), Vec::new());
    assert!(one(&later).problem.unwrap().contains("no longer one the Companion trusts"));
    assert_eq!(versions(&later), [KIT]);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_package_for_another_kit_another_game_or_with_a_file_out_of_place_is_refused() {
    let data = scratch();
    let store = store(&data);
    assert!(refused(&store, &signed("1.3.0", &["1.3.0"])).contains("another version of the Companion"));
    let changed = |change: fn(&mut Value), files: &[(&str, &[u8])]| {
        let mut pack = pack("1.2.1", &[KIT], files);
        change(&mut pack);
        refused(&store, &packed(&pack, files))
    };
    assert!(changed(|pack| pack["format"] = json!(2), FILES).contains("newer Companion"));
    assert!(changed(|pack| pack["game"] = json!("kenshi"), FILES).contains("whose tools they are"));
    let kenshi = |pack: &mut Value| {
        pack["game"] = json!("kenshi");
        pack["id"] = json!("org.phobosdthorga.tools.kenshi");
    };
    assert!(changed(kenshi, &[("LICENSE", b"MIT\n")]).contains("has whole"));
    for place in ["cli.py", "games/kenshi/mods.py", "games/__init__.py"] {
        assert!(changed(|_| (), &[(place, b"")]).contains("no place"), "{place}");
    }
    assert!(refused(&store, b"words").contains("not a game's tools"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn files_changed_since_are_not_used_and_the_package_is_fetched_again() {
    let data = scratch();
    let store = store(&data);
    store.put(&made_with()).unwrap();
    let folder = store.in_use().remove(0);
    fs::write(folder.join("games/rimworld/commands.py"), "COMMANDS = {'other': 1}\n").unwrap();
    // As the next start would find it: it compares each file once.
    COMPARED.lock().unwrap().remove(&folder);
    assert!(store.in_use().is_empty());
    assert!(one(&store).problem.unwrap().contains("commands.py is not as it was put in"));
    assert_eq!(versions(&store), [KIT]);
    store.put(&made_with()).unwrap();
    assert_eq!(store.in_use(), std::slice::from_ref(&folder));
    fs::write(folder.join(PACK), "{}").unwrap();
    assert!(one(&store).problem.unwrap().contains("their list is not the one"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_newer_one_on_the_public_list_is_first_and_a_withdrawn_one_gives_way_to_the_one_made_with() {
    let data = scratch();
    listed(
        &data,
        json!([line("1.2.1", &[KIT, "1.1.0"]), line("1.3.0", &["1.3.0"]), line("new", &[KIT]), 5]),
        json!([]),
    );
    assert_eq!(versions(&store(&data)), ["1.2.1", KIT], "1.3.0 was not checked with this kit");
    store(&data).put(&made_with()).unwrap();
    assert_eq!(versions(&store(&data)), ["1.2.1"]);
    store(&data).put(&signed("1.2.1", &[KIT])).unwrap();
    assert!(versions(&store(&data)).is_empty());

    let taken =
        json!([{"plugin": "org.phobosdthorga.tools.rimworld", "versions": ["1.2.1"], "why": "it read the wrong file"}]);
    listed(&data, json!([line("1.2.1", &[KIT])]), taken);
    let store = store(&data);
    assert!(store.in_use().is_empty());
    assert!(one(&store).problem.unwrap().contains("it read the wrong file"));
    assert_eq!(versions(&store), [KIT]);
    assert!(refused(&store, &signed("1.2.1", &[KIT])).contains("withdrawn"));
    store.put(&made_with()).unwrap();
    assert_eq!(one(&store).version.as_deref(), Some(KIT));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_newer_companion_uses_the_old_tools_only_when_they_were_checked_with_its_kit() {
    let data = scratch();
    store(&data).put(&made_with()).unwrap();
    let next = unsigned(&pack("1.3.0", &["1.3.0"], FILES), FILES);
    let newer = Store::new(&data, left_out("1.3.0", &next), test_keys());
    assert!(newer.in_use().is_empty());
    assert!(one(&newer).problem.unwrap().contains("another version of the Companion"));
    assert_eq!(versions(&newer), ["1.3.0"]);
    newer.tell().unwrap();
    assert_eq!(prefs::read_json(&data.join(FOLDER).join(IN_USE)).unwrap().unwrap()["folders"], json!([]));
    newer.put(&next).unwrap();
    assert_eq!(one(&newer).version.as_deref(), Some("1.3.0"));
    assert_eq!(fs::read_dir(newer.files("rimworld")).unwrap().count(), 2, "something may still read the old one");
    newer.tidy();
    assert_eq!(fs::read_dir(newer.files("rimworld")).unwrap().count(), 1);
    assert_eq!(newer.in_use().len(), 1);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn an_installers_word_of_another_kind_is_as_if_nothing_was_left_out() {
    let data = scratch();
    assert_eq!(apart(&data), None);
    fs::write(data.join(APART), r#"{"version": 2, "kit": "9.0.0", "packages": []}"#).unwrap();
    assert_eq!(apart(&data), None);
    fs::write(data.join(APART), serde_json::to_string(&json!({"version": 1, "kit": KIT, "packages": []})).unwrap())
        .unwrap();
    assert_eq!(apart(&data), None);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn every_game_the_kit_comes_apart_from_belongs_to_a_plugin() {
    let held = crate::kit::runtime().kit.join("phobos_modkit/games/packages.json");
    let held: Value = serde_json::from_str(&fs::read_to_string(held).unwrap()).unwrap();
    let games: Vec<&String> = held["games"].as_object().unwrap().keys().collect();
    assert!(!games.is_empty());
    for game in games {
        assert!(plugin_of(game).is_some(), "no plugin owns {game}'s tools, so they would never be fetched");
    }
}

/// The two halves as the installer makes them: the pinned kit cut in two, its package put in by this program, and the kit beside it
/// finding every command again. The compiled tools are stand-ins.
#[test]
fn the_pinned_kit_cut_in_two_and_joined_here_offers_what_it_did_whole() {
    let data = scratch();
    let runtime = crate::kit::runtime();
    let tools = data.join("bundle");
    let program = |name: &str| format!("{name}{}", std::env::consts::EXE_SUFFIX);
    let readers = ["assemblies/reader.dll", "names/reader.dll"].map(str::to_owned);
    for name in [program("xml-index"), program("heap/PhobosModKit.Heap")].iter().chain(&readers) {
        fs::create_dir_all(tools.join(name).parent().unwrap()).unwrap();
        fs::write(tools.join(name), name).unwrap();
    }
    // The split refuses a tool whose licence texts are not beside it.
    fs::create_dir_all(tools.join("licences")).unwrap();
    for tool in ["xml-index", "heap", "assemblies", "names"] {
        fs::write(tools.join("licences").join(format!("{tool}.json")), r#"{"components": [], "texts": []}"#).unwrap();
    }
    let out = data.join("out");
    let ask = |kit: &Path, folders: &[PathBuf], arguments: &[&str]| -> Value {
        let mut command = Command::new(&runtime.python);
        command.args(["-m", "phobos_modkit"]).args(arguments).arg("--json").current_dir(kit);
        command.env("PYTHONDONTWRITEBYTECODE", "1").env("PYTHONIOENCODING", "utf-8");
        let ran = command.env("PHOBOS_MODKIT_GAMES", std::env::join_paths(folders).unwrap()).output().unwrap();
        assert!(
            ran.status.success(),
            "{}{}",
            String::from_utf8_lossy(&ran.stdout),
            String::from_utf8_lossy(&ran.stderr)
        );
        serde_json::from_slice::<Value>(&ran.stdout).unwrap()["data"].take()
    };
    let split = ["game-tools", "split", "--out", out.to_str().unwrap(), "--tools", tools.to_str().unwrap()];
    ask(&runtime.kit, &[], &split);
    let runtime_folder = data.join("runtime");
    fs::create_dir_all(&runtime_folder).unwrap();
    fs::copy(out.join("packages").join(APART), runtime_folder.join(APART)).unwrap();
    let said = apart(&runtime_folder).unwrap();
    let package = fs::read(out.join("packages").join(&said.packages[0].file)).unwrap();
    // None of the test's keys signed it: its hash alone lets it in.
    let store = Store::new(&data, said, Vec::new());
    store.put(&package).unwrap();

    let names = |data: &Value| -> Vec<String> {
        data["commands"].as_array().unwrap().iter().map(|one| one["name"].as_str().unwrap().to_owned()).collect()
    };
    let kit = out.join("kit");
    let whole = names(&ask(&runtime.kit, &[], &["manifest"]));
    let plain = names(&ask(&kit, &[], &["manifest"]));
    assert!(!plain.iter().any(|name| name.starts_with("rimworld-")) && plain.len() < whole.len());
    assert_eq!(names(&ask(&kit, &store.in_use(), &["manifest"])), whole);
    fs::remove_dir_all(&data).unwrap();
}
