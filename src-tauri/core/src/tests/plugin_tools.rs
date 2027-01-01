use super::*;
use crate::plugin_file;
use crate::plugin_file::tests::{manifest, packed};
use crate::plugin_store::tests::{install, scratch, store};
use std::env;
use std::fs;
use std::path::Path;
use std::sync::atomic::AtomicUsize;

const LONG: Duration = Duration::from_secs(60);

/// An installed plugin, on and allowed. Each has an id of its own, since ending one ends every run of that id.
struct Ready {
    store: Store,
    id: String,
    tool: String,
}

/// A plugin whose one program is this. Run with the Python and the tool kit this repository pins.
fn ready(data: &Path, program: &str, change: impl FnOnce(&mut Value)) -> Ready {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let id = format!("org.example.sizes-{}", NEXT.fetch_add(1, Ordering::SeqCst));
    let files: &[(&str, &[u8])] =
        &[("tools/sizes.py", program.as_bytes()), ("tools/beside.py", b"WORD = 'from beside'\n")];
    let mut list = manifest("1.0.0", files);
    list["id"] = json!(id);
    change(&mut list);
    let store = store(data);
    install(&store, &packed(&list, files));
    store.allow(&id, "1.0.0", false).unwrap();
    Ready { tool: format!("{id}/sizes"), store, id }
}

fn asked(ready: &Ready, limit: Duration) -> Result<Value, Failure> {
    let arguments = ["sizes", "--json", "--top", "5"].map(str::to_owned);
    run_in(&ready.store, false, limit, &ready.tool, &arguments, Said::default(), None)
}

#[test]
fn a_tool_answers_with_the_kits_own_report_and_is_told_only_what_was_allowed() {
    let data = scratch();
    let program = "\
import json, os, sys
from phobos_modkit.report import Report, envelope_text
import beside
told = json.load(sys.stdin)
print(envelope_text('sizes', Report('Sizes'), data={
    'told': told, 'arguments': sys.argv[1:], 'beside': beside.WORD, 'path': os.environ.get('PATH'),
    'secret': os.environ.get('CARGO_MANIFEST_DIR'), 'isolated': sys.flags.isolated}))
";
    let plugin = ready(&data, program, |_| {});
    let answer = asked(&plugin, LONG).unwrap();
    let given = &answer["data"];
    assert_eq!(answer["report"]["title"], "Sizes");
    assert_eq!(given["arguments"], json!(["--json", "--top", "5"]));
    assert_eq!(given["beside"], "from beside");
    assert_eq!(given["isolated"], 1);
    assert!(given["path"].is_null() && given["secret"].is_null(), "{given}");
    assert_eq!(given["told"]["plugin"]["id"], plugin.id);
    assert!(given["told"]["folder"].is_string() && plugin.store.own_folder(&plugin.id).is_dir());
    assert_eq!(given["told"]["games"], json!([]), "games were not asked for");
    // Running it leaves nothing in its folder, so it still matches its signed list.
    assert!(asked(&plugin, LONG).is_ok());
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_tool_that_asked_for_programs_is_given_where_they_are() {
    let data = scratch();
    let program = "\
import os
from phobos_modkit.report import Report, envelope_text
print(envelope_text('sizes', Report('Sizes'), data={'path': bool(os.environ.get('PATH'))}))
";
    let plugin = ready(&data, program, |m| m["asks"]["programs"] = json!([{"name": "git", "why": "to read history"}]));
    assert_eq!(asked(&plugin, LONG).unwrap()["data"]["path"], true);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn only_what_is_on_declared_and_unchanged_runs() {
    let data = scratch();
    let plugin = ready(&data, "raise SystemExit('it ran')\n", |_| {});
    let refused = |tool: &str, arguments: &[&str]| {
        let arguments: Vec<String> = arguments.iter().map(|&argument| argument.to_owned()).collect();
        run_in(&plugin.store, true, LONG, tool, &arguments, Said::default(), None).unwrap_err().detail
    };
    assert!(refused(&plugin.tool, &["sizes", "other"]).contains("no such report"));
    assert!(refused(&format!("{}/other", plugin.id), &["other"]).contains("no such command"));
    assert!(refused("org.example.missing/sizes", &["sizes"]).contains("not installed"));
    let program = plugin.store.held_whole(&plugin.id, "1.0.0").unwrap().folder.join("tools").join("sizes.py");
    fs::write(&program, "print('changed')\n").unwrap();
    assert!(refused(&plugin.tool, &["sizes"]).contains("changed after it was installed"));
    plugin.store.switch(&plugin.id, false).unwrap();
    assert!(refused(&plugin.tool, &["sizes"]).contains("not on"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_report_that_goes_online_waits_for_its_switch() {
    let data = scratch();
    let plugin = ready(&data, "raise SystemExit('it ran')\n", |m| {
        m["asks"]["online"] = json!([{"name": "api.example.org", "why": "to read the weather"}]);
        m["commands"][0]["reports"][0]["effect"] = json!("reads-online");
    });
    assert!(asked(&plugin, LONG).unwrap_err().detail.contains("Going online"));
    let ran =
        run_in(&plugin.store, true, LONG, &plugin.tool, &["sizes".to_owned()], Said::default(), None).unwrap_err();
    assert!(ran.detail.contains("it ran"), "{}", ran.detail);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn one_that_takes_too_long_or_is_stopped_is_ended_and_forgotten() {
    let data = scratch();
    let plugin = ready(&data, "import time\ntime.sleep(60)\n", |_| {});
    let began = Instant::now();
    assert!(asked(&plugin, Duration::from_secs(1)).unwrap_err().detail.contains("took longer than 1 seconds"));
    thread::scope(|scope| {
        let run = scope.spawn(|| asked(&plugin, LONG));
        while !run.is_finished() && began.elapsed() < LONG {
            stop(&plugin.id);
            thread::sleep(LOOK_EVERY);
        }
        assert!(run.join().unwrap().unwrap_err().detail.contains("it was stopped"));
    });
    assert!(began.elapsed() < Duration::from_secs(30));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn one_that_says_too_much_is_ended() {
    let data = scratch();
    let plugin = ready(&data, "import sys\nwhile True:\n    sys.stdout.write('x' * 1000000)\n", |_| {});
    assert!(asked(&plugin, LONG).unwrap_err().detail.contains("more than any report holds"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn one_that_fails_says_why_in_its_own_words_and_an_answer_for_another_is_refused() {
    let data = scratch();
    let plugin = ready(&data, "raise SystemExit('the disk is asleep')\n", |_| {});
    assert!(asked(&plugin, LONG).unwrap_err().detail.contains("the disk is asleep"));
    fs::remove_dir_all(&data).unwrap();
    let data = scratch();
    let plugin = ready(&data, "print('{\"envelope\": 1, \"tool\": \"textures\"}')\n", |_| {});
    assert!(asked(&plugin, LONG).unwrap_err().detail.contains("different tool"));
    fs::remove_dir_all(&data).unwrap();
}

/// The example plugin, packed by the tool kit as any author packs theirs, and signed by nobody: from its folder to its report.
#[test]
fn the_example_plugin_packs_installs_and_answers() {
    let data = scratch();
    let root = crate::repository_root();
    let packing = Command::new(kit::runtime().python)
        .current_dir(root.join("external").join("phobos-modkit").join("python"))
        .args(["-m", "phobos_modkit", "plugins", "pack"])
        .arg(root.join("examples").join("plugin-repository-sizes"))
        .arg("--out")
        .arg(&data)
        .output()
        .unwrap();
    assert!(packing.status.success(), "{}", String::from_utf8_lossy(&packing.stdout));
    let file = data.join("org.phobosdthorga.repository-sizes-1.3.0.dthorgaplugin");
    let store = store(&data);
    install(&store, &fs::read(&file).unwrap());
    let id = "org.phobosdthorga.repository-sizes";
    let on = store.allow(id, "1.3.0", true).unwrap().plugins.remove(0);
    assert_eq!((on.guide[0].name.as_str(), on.pages[0].title.as_str()), ("task-sizes", "Repository sizes"));
    assert_eq!(on.jobs[0].title, "Write down what takes the room");
    let card = on.card.unwrap();
    assert_eq!(card.questions.len(), 2, "the report its page alone uses is no question");
    assert!(card.home && card.itself && !card.atlas && card.settings == 2 && on.home.is_empty());
    let page = store.page(id, "overview").unwrap();
    assert!(page.files.contains_key(&page.start) && page.files.contains_key("sizes.js"));
    let heard = Mutex::new(Vec::new());
    let listen = |progress: kit::Progress| heard.lock().unwrap().push(progress);
    let arguments = ["sizes", "--json", "--top", "5"].map(str::to_owned);
    let answer =
        run_in(&store, false, LONG, &format!("{id}/sizes"), &arguments, Said::default(), Some(&listen)).unwrap();
    assert_eq!(answer["report"]["title"], "How much room each repository takes");
    // Its report for Home has nothing to say under a limit no repository of this PC reaches, and says so.
    store.set(id, "1.3.0", "limit", Some(json!(1_000_000))).unwrap();
    let large = ["sizes", "large", "--json"].map(str::to_owned);
    let answer = run_in(&store, false, LONG, &format!("{id}/sizes"), &large, Said::default(), None).unwrap();
    assert_eq!(answer["data"]["home"], json!([]));
    // Its page names a repository, and only one it was told of is looked into.
    let inside = Asked {
        command: "sizes".into(),
        report: Some("inside".into()),
        top: None,
        input: json!({"repository": "../elsewhere"}),
    };
    let refused = run_for_page_in(&store, false, id, "1.3.0", &inside, false, None).unwrap_err();
    assert!(refused.detail.contains("no repository called"), "{refused:?}");
    fs::remove_dir_all(&data).unwrap();
}

/// A trial by hand that the program reads what Tauri's own signer writes: `PLUGIN_TRIAL` names a file `plugins pack --sign` made
/// with a throwaway key, and `PLUGIN_TRIAL_KEY` that key's `.pub` file.
#[test]
#[ignore = "needs a file signed by hand with a throwaway key"]
fn a_file_signed_by_the_owners_signer_is_read_as_signed() {
    let read = |name: &str| fs::read(env::var_os(name).unwrap()).unwrap();
    let key = plugin_file::Key { name: "Trial".into(), public: String::from_utf8(read("PLUGIN_TRIAL_KEY")).unwrap() };
    assert_eq!(plugin_file::read(&read("PLUGIN_TRIAL"), &[key]).unwrap().signer.unwrap().name, "Trial");
}

#[test]
fn a_page_asks_only_its_own_plugins_tools_and_goes_online_only_after_a_press() {
    let data = scratch();
    let program = "\
import json, sys
from phobos_modkit.report import Report, envelope_text
print(envelope_text('sizes', Report('Sizes'), data={'told': json.load(sys.stdin)['input'], 'arguments': sys.argv[1:]}))
";
    let plugin = ready(&data, program, |m| {
        m["asks"]["online"] = json!([{"name": "api.example.org", "why": "to read it"}]);
        m["commands"][0]["reports"]
            .as_array_mut()
            .unwrap()
            .push(json!({"name": "latest", "effect": "reads-online", "scope": "machine"}));
    });
    let asked = |asked: Value| serde_json::from_value::<Asked>(asked).unwrap();
    let ask = |version: &str, online: bool, pressed: bool, what: Value| {
        run_for_page_in(&plugin.store, online, &plugin.id, version, &asked(what), pressed, None)
    };
    let answer = ask("1.0.0", false, false, json!({"command": "sizes", "top": 7, "input": {"of": "one"}})).unwrap();
    assert_eq!(answer["data"], json!({"told": {"of": "one"}, "arguments": ["--json", "--top", "7"]}));
    let online = json!({"command": "sizes", "report": "latest"});
    assert!(ask("1.0.0", true, false, online.clone()).unwrap_err().detail.contains("just after a press"));
    assert!(ask("1.0.0", false, true, online.clone()).unwrap_err().detail.contains("Going online"));
    assert_eq!(ask("1.0.0", true, true, online).unwrap()["data"]["arguments"], json!(["latest", "--json"]));
    let why = |answer: Result<Value, Failure>| answer.unwrap_err().detail;
    assert!(why(ask("0.9.0", false, false, json!({"command": "sizes"}))).contains("another version"));
    assert!(why(ask("1.0.0", false, false, json!({"command": "textures"}))).contains("no such report"));
    let long = json!({"command": "sizes", "input": "x".repeat(MAX_INPUT)});
    assert!(why(ask("1.0.0", false, false, long)).contains("at most"));
    plugin.store.switch(&plugin.id, false).unwrap();
    assert!(why(ask("1.0.0", false, false, json!({"command": "sizes"}))).contains("not on"));
    fs::remove_dir_all(&data).unwrap();
}
