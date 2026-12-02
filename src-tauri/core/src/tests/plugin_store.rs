use super::*;
use crate::plugin_file::tests::{manifest, packed, test_keys, zipped};
use std::env;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT: AtomicUsize = AtomicUsize::new(0);
const ID: &str = "org.example.sizes";

pub(crate) fn scratch() -> PathBuf {
    let number = NEXT.fetch_add(1, Ordering::SeqCst);
    let folder = env::temp_dir().join(format!("companion-plugin-store-{}-{number}", std::process::id()));
    fs::create_dir_all(&folder).unwrap();
    folder
}

pub(crate) fn store(data: &Path) -> Store {
    Store::new(data, test_keys(), "0.135.0")
}

/// A version of the plugin whose one program is this.
fn version(number: &str, program: &[u8]) -> Vec<u8> {
    let files: &[(&str, &[u8])] = &[("tools/sizes.py", program)];
    packed(&manifest(number, files), files)
}

/// A version of the plugin with its list changed.
fn with(number: &str, change: impl FnOnce(&mut Value)) -> Vec<u8> {
    let files: &[(&str, &[u8])] = &[("tools/sizes.py", b"pass\n")];
    let mut list = manifest(number, files);
    change(&mut list);
    packed(&list, files)
}

pub(crate) fn install(store: &Store, bytes: &[u8]) -> Status {
    let looked = store.look(bytes, "sizes.dthorgaplugin").unwrap();
    assert_eq!(looked.refusal, None);
    store.install(&looked.token).unwrap()
}

/// The commands the host's checks would see, beside one of the kit's own.
fn names(store: &Store) -> Vec<String> {
    let manifest = store.joined(json!({"data": {"commands": [{"name": "textures"}]}}));
    let commands = manifest["data"]["commands"].as_array().unwrap();
    commands.iter().map(|command| command["name"].as_str().unwrap().to_owned()).collect()
}

#[test]
fn looking_installs_nothing_installing_runs_nothing_and_allowing_is_a_step_of_its_own() {
    let data = scratch();
    let store = store(&data);
    let looked = store.look(&version("1.0.0", b"pass\n"), "sizes.dthorgaplugin").unwrap();
    assert_eq!((looked.standing, looked.card.signed_by.as_deref()), (Standing::New, Some("Test signer")));
    let asks: Vec<&str> = looked.card.asks.iter().map(|ask| ask.kind.as_str()).collect();
    assert_eq!(asks, ["tools", "repositories", "folder"]);
    assert!(store.status().plugins.is_empty());

    let status = store.install(&looked.token).unwrap();
    assert_eq!((status.plugins[0].on, status.plugins[0].waits), (false, true));
    assert!(store.switch(ID, true).unwrap_err().detail.contains("not allowed yet"));
    assert_eq!(names(&store), ["textures"]);

    assert!(store.allow(ID, "0.9.0").unwrap_err().detail.contains("read what it asks for first"));
    let status = store.allow(ID, "1.0.0").unwrap();
    assert!(status.plugins[0].on && !status.plugins[0].waits);
    assert!(status.plugins[0].card.as_ref().unwrap().asks.iter().all(|ask| ask.allowed));
    assert_eq!(names(&store), ["textures", "org.example.sizes/sizes"]);

    assert!(!store.switch(ID, false).unwrap().plugins[0].on);
    assert_eq!(names(&store), ["textures"]);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn only_the_file_looked_at_installs_and_only_when_signed_with_a_trusted_key() {
    let data = scratch();
    let trusting = store(&data);
    let bytes = version("1.0.0", b"pass\n");
    for token in ["", "..", &"0".repeat(64)] {
        assert!(trusting.install(token).is_err());
    }
    let looked = trusting.look(&bytes, "one").unwrap();
    fs::write(trusting.looked().join(&looked.token), version("1.0.0", b"import os\n")).unwrap();
    assert!(trusting.install(&looked.token).unwrap_err().detail.contains("changed since you looked"));

    let keyless = Store::new(&data, Vec::new(), "0.135.0");
    let looked = keyless.look(&bytes, "one").unwrap();
    assert!(looked.refusal.as_deref().unwrap().contains("no key"));
    assert!(keyless.install(&looked.token).is_err());
    assert!(!keyless.status().keys);

    let files: &[(&str, &[u8])] = &[("tools/sizes.py", b"pass\n")];
    let list = serde_json::to_vec(&manifest("1.0.0", files)).unwrap();
    let looked = trusting.look(&zipped(&[(MANIFEST, &list), files[0]]), "one").unwrap();
    assert!(looked.refusal.as_deref().unwrap().contains("not signed"));
    assert!(trusting.install(&looked.token).is_err());
    assert!(trusting.status().plugins.is_empty());
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_companion_it_does_not_fit_is_said() {
    let data = scratch();
    let store = store(&data);
    let newer = store.look(&with("1.0.0", |m| m["companion"]["from"] = json!("0.140.0")), "one").unwrap();
    assert!(newer.refusal.unwrap().contains("0.140.0 or newer"));
    let older = store.look(&with("1.0.0", |m| m["companion"] = json!({"from": "0.1.0", "before": "0.135.0"})), "one");
    assert!(older.unwrap().refusal.unwrap().contains("before 0.135.0"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_new_version_stays_on_only_while_it_asks_for_nothing_new_and_one_back_is_kept() {
    let data = scratch();
    let store = store(&data);
    install(&store, &version("1.0.0", b"pass\n"));
    store.allow(ID, "1.0.0").unwrap();
    let status = install(&store, &version("1.1.0", b"x = 1\n"));
    assert!(status.plugins[0].on, "it asks for the same");
    assert_eq!(status.plugins[0].previous.as_deref(), Some("1.0.0"));

    let more = with("1.2.0", |m| m["asks"]["programs"] = json!([{"name": "git", "why": "to read history"}]));
    let status = install(&store, &more);
    assert!(!status.plugins[0].on && status.plugins[0].waits, "it asks for more");
    assert_eq!(names(&store), ["textures"]);
    assert_eq!(status.plugins[0].previous.as_deref(), Some("1.1.0"));
    assert!(!store.files(ID, "1.0.0").exists(), "only one back is kept");

    let status = store.go_back(ID).unwrap();
    assert_eq!((status.plugins[0].version.as_str(), status.plugins[0].on), ("1.1.0", true));
    let status = store.go_back(ID).unwrap();
    assert_eq!((status.plugins[0].version.as_str(), status.plugins[0].waits), ("1.2.0", true));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn one_version_is_one_content_for_good_even_after_it_was_removed() {
    let data = scratch();
    let store = store(&data);
    install(&store, &version("1.0.0", b"pass\n"));
    let other = store.look(&version("1.0.0", b"x = 1\n"), "one").unwrap();
    assert_eq!(other.standing, Standing::Same);
    assert!(other.refusal.as_deref().unwrap().contains("another file of that version"));
    store.remove(ID, true).unwrap();
    assert!(store.look(&version("1.0.0", b"x = 1\n"), "one").unwrap().refusal.is_some());
    install(&store, &version("1.0.0", b"pass\n"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_file_changed_after_the_install_stops_the_plugin_and_says_so() {
    let data = scratch();
    let store = store(&data);
    install(&store, &version("1.0.0", b"pass\n"));
    store.allow(ID, "1.0.0").unwrap();
    let files = store.files(ID, "1.0.0");
    let extra = files.join("tools").join("json.py");
    fs::write(&extra, "evil = 1\n").unwrap();
    let standing = store.status().plugins.remove(0);
    assert!(!standing.on && standing.problem.unwrap().contains("changed after it was installed"));
    assert!(store.held_whole(ID, "1.0.0").is_err());
    fs::remove_file(&extra).unwrap();
    assert!(store.status().plugins[0].on);
    // Its list says what it may do, so a changed list is no list at all.
    let list = fs::read_to_string(files.join(MANIFEST)).unwrap();
    fs::write(files.join(MANIFEST), list.replace("\"repositories\": true", "\"repositories\": false")).unwrap();
    assert!(store.working().is_empty());
    assert!(store.status().plugins[0].problem.as_deref().unwrap().contains("signature"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_key_no_longer_trusted_stops_what_it_signed() {
    let data = scratch();
    install(&store(&data), &version("1.0.0", b"pass\n"));
    store(&data).allow(ID, "1.0.0").unwrap();
    let keyless = Store::new(&data, Vec::new(), "0.135.0");
    assert!(keyless.working().is_empty());
    assert!(keyless.status().plugins[0].problem.as_deref().unwrap().contains("no longer trusted"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn removing_keeps_what_it_kept_unless_asked() {
    let data = scratch();
    let store = store(&data);
    let keeps = store.own_folder(ID);
    install(&store, &version("1.0.0", b"pass\n"));
    store.allow(ID, "1.0.0").unwrap();
    fs::create_dir_all(&keeps).unwrap();
    fs::write(keeps.join("notes.json"), "{}").unwrap();
    assert_eq!(store.status().plugins[0].kept, 1);
    assert!(store.remove(ID, false).unwrap().plugins.is_empty());
    assert!(keeps.join("notes.json").exists() && !store.root.join("files").join(ID).exists());
    install(&store, &version("1.0.0", b"pass\n"));
    assert!(store.status().plugins[0].waits, "what was allowed went with it");
    store.remove(ID, true).unwrap();
    assert!(!keeps.exists());
    assert!(store.remove(ID, true).is_err());
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_list_that_cannot_be_read_runs_nothing_and_is_not_written_over() {
    let data = scratch();
    let store = store(&data);
    install(&store, &version("1.0.0", b"pass\n"));
    store.allow(ID, "1.0.0").unwrap();
    let path = store.root.join(STATE);
    let outside = fs::read_to_string(&path).unwrap().replace("\"current\": \"1.0.0\"", "\"current\": \"../../..\"");
    assert!(outside.contains("../../.."));
    for text in ["{ broken", &outside] {
        fs::write(&path, text).unwrap();
        assert!(store.status().problem.is_some() && store.working().is_empty());
        assert!(store.switch(ID, false).is_err() && store.remove(ID, true).is_err());
        assert_eq!(fs::read_to_string(&path).unwrap(), text);
    }
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn data_alone_has_nothing_to_allow_and_brings_its_guide_and_themes_while_on() {
    let data = scratch();
    let store = store(&data);
    let theme =
        include_str!("../../../../themes/high-contrast.json").replace("org.phobosdthorga.companion.", "org.example.");
    let entry = "---\ntitle: Night\nkind: task\n---\nWords.\n";
    let files: &[(&str, &[u8])] = &[("themes/night.json", theme.as_bytes()), ("guide/task-night.md", entry.as_bytes())];
    let mut list = manifest("1.0.0", files);
    list["commands"] = json!([]);
    list["asks"] = json!({});
    let status = install(&store, &packed(&list, files));
    assert!(!status.plugins[0].waits && !status.plugins[0].on && status.plugins[0].guide.is_empty());
    assert!(store.themes().is_empty());
    let status = store.switch(ID, true).unwrap();
    assert_eq!(status.plugins[0].guide[0], GuideFile { name: "task-night".into(), text: entry.into() });
    assert_eq!(store.themes()[0].0, "Sizes");
    assert_eq!(store.themes()[0].1.id, "org.example.high-contrast");
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_page_is_handed_over_only_while_its_plugin_is_on_and_unchanged() {
    use crate::plugin_file::tests::{PAGE, with_pages};
    let data = scratch();
    let store = store(&data);
    const PAGED: &str = "org.example.sizes";
    install(&store, &packed(&with_pages(PAGE), PAGE));
    assert!(store.page(PAGED, "overview").unwrap_err().contains("waits to be allowed"));
    assert!(store.status().plugins[0].pages.is_empty(), "nothing is listed before it is allowed");
    let on = store.allow(PAGED, "1.0.0").unwrap();
    assert_eq!(on.plugins[0].pages[0].title, "Sizes");
    assert_eq!(on.plugins[0].card.as_ref().unwrap().asks[0].kind, "pages");
    let page = store.page(PAGED, "overview").unwrap();
    assert_eq!(page.start, "index.html");
    assert_eq!(page.files.keys().collect::<Vec<_>>(), ["index.html", "parts/page.js"]);
    assert!(store.page(PAGED, "other").unwrap_err().contains("no such page"));
    let held = store.held_whole(PAGED, "1.0.0").unwrap();
    fs::write(held.folder.join("pages").join("parts").join("page.js"), "parent.harm()").unwrap();
    assert!(store.page(PAGED, "overview").unwrap_err().contains("not the file its maker packed"));
    fs::remove_dir_all(&data).unwrap();
}
