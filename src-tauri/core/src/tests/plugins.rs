use super::*;
use std::sync::atomic::{AtomicUsize, Ordering};

const SAFE_COPIES: &str = "safe-copies";

static NEXT: AtomicUsize = AtomicUsize::new(0);

fn scratch() -> PathBuf {
    let folder = env::temp_dir().join(format!(
        "companion-plugins-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    ));
    fs::create_dir_all(&folder).unwrap();
    folder
}

fn plugin(id: &str) -> &'static Plugin {
    all().iter().find(|p| p.id == id).unwrap()
}

fn of<'a>(standing: &'a [Status], id: &str) -> &'a Status {
    standing.iter().find(|s| s.id == id).unwrap()
}

#[test]
fn the_list_reads_and_no_two_plugins_own_one_thing() {
    let ids: Vec<&str> = all().iter().map(|p| p.id.as_str()).collect();
    assert_eq!(ids, vec![AGENT_SESSIONS, "workshop-publishing", SAFE_COPIES, "code-editors", "rimworld"]);
    for owned in [|p: &Plugin| p.pages.clone(), |p: &Plugin| p.commands.clone(), |p: &Plugin| p.games.clone()] {
        let mut each: Vec<String> = all().iter().flat_map(owned).collect();
        let count = each.len();
        each.sort();
        each.dedup();
        assert_eq!(each.len(), count, "two plugins own one thing");
    }
}

#[test]
fn for_a_stranger_every_plugin_starts_off() {
    let root = scratch();
    let repository = root.join("plain-mods");
    let data = root.join("data");
    fs::create_dir_all(repository.join("config")).unwrap();
    fs::write(repository.join("CHANGELOG.md"), "# Changelog\n").unwrap();
    // An empty notes folder is not a sign: the program may have made it and kept nothing.
    fs::create_dir_all(data.join("screen-notes")).unwrap();
    let looked =
        Looked { data, repositories: vec![repository], games: vec!["another-game".into()], ..Looked::default() };
    let standing = status(&looked);
    // Safe copies is left out: a backup folder named by this computer's own variables would rightly switch it on.
    for id in [AGENT_SESSIONS, "workshop-publishing", "rimworld"] {
        let found = of(&standing, id);
        assert_eq!((found.choice, found.on, found.signs.len()), (Choice::Found, false, 0), "{id}");
    }
    // Code editors starts on (0.151.0, agent default): Open in your editor was in the plain Companion before it became a plugin.
    assert_eq!((of(&standing, "code-editors").choice, of(&standing, "code-editors").on), (Choice::On, true));
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn each_is_on_where_it_is_used_and_says_what_showed_it() {
    let root = scratch();
    let repository = root.join("used-mods");
    let data = root.join("data");
    fs::create_dir_all(repository.join("config")).unwrap();
    fs::write(repository.join("AGENTS.md"), "# Rules\n").unwrap();
    for file in ["decisions", "workshop-publishing", "safe-copies"] {
        fs::write(repository.join(format!("config/{file}.json")), "{}").unwrap();
    }
    fs::create_dir_all(data.join("screen-notes").join("one")).unwrap();
    let looked = Looked { data, repositories: vec![repository], games: vec!["rimworld".into()], ..Looked::default() };
    let standing = status(&looked);
    assert!(standing.iter().all(|s| s.on));
    let sign = |kind, what: &str, repository: Option<&str>| Sign {
        kind,
        what: what.into(),
        repository: repository.map(str::to_owned),
    };
    assert_eq!(
        of(&standing, AGENT_SESSIONS).signs,
        vec![
            sign(SignKind::Repository, "AGENTS.md", Some("used-mods")),
            sign(SignKind::Repository, "config/decisions.json", Some("used-mods")),
            sign(SignKind::Data, "screen-notes", None)
        ]
    );
    assert_eq!(of(&standing, "rimworld").signs, vec![sign(SignKind::Game, "rimworld", None)]);
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn the_records_backup_belongs_to_no_plugin() {
    // The records are the one thing here nobody can make again, so the plain Companion copies them (the owner, 3 Dec 2026).
    assert!(all().iter().all(|plugin| !plugin.commands.iter().any(|command| command == "records")));
    let root = scratch();
    fs::write(root.join(CENTRAL_FILE), "{\"recordsBackupPath\": \"D:/Copies\"}").unwrap();
    let standing = status(&Looked { data: root.clone(), ..Looked::default() });
    assert!(!of(&standing, SAFE_COPIES).on, "a folder for the records asks for no Safe copies page");
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn a_game_s_own_list_is_a_sign_of_safe_copies() {
    let root = scratch();
    let repository = root.join("tools");
    fs::create_dir_all(repository.join("config").join("safe-copies")).unwrap();
    let looked = Looked { data: root.join("data"), repositories: vec![repository], ..Looked::default() };
    assert!(of(&status(&looked), SAFE_COPIES).on);
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn a_choice_overrides_what_was_found_and_leaves_the_others() {
    let root = scratch();
    let repository = root.join("agent-mods");
    fs::create_dir_all(&repository).unwrap();
    fs::write(repository.join("CLAUDE.md"), "@AGENTS.md\n").unwrap();
    let looked = Looked {
        data: root.join("data"),
        repositories: vec![repository],
        games: vec!["rimworld".into()],
        ..Looked::default()
    };
    let standing = choose(&looked, AGENT_SESSIONS, "off").unwrap();
    assert!(!of(&standing, AGENT_SESSIONS).on);
    assert_eq!(of(&standing, AGENT_SESSIONS).signs.len(), 1, "what was found is still said");
    assert!(of(&standing, "rimworld").on);
    let standing = choose(&looked, "workshop-publishing", "on").unwrap();
    assert!(of(&standing, "workshop-publishing").on && !of(&standing, AGENT_SESSIONS).on);
    assert!(of(&choose(&looked, AGENT_SESSIONS, "found").unwrap(), AGENT_SESSIONS).on);
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn the_choice_made_before_plugins_still_stands() {
    let root = scratch();
    fs::write(root.join(FILE), "{\"version\": 1, \"agentFeatures\": \"on\", \"other\": 2}").unwrap();
    let looked = Looked { data: root.clone(), ..Looked::default() };
    let standing = status(&looked);
    assert!(of(&standing, AGENT_SESSIONS).on && !of(&standing, "workshop-publishing").on);
    // Another plugin's choice leaves it; its own replaces it, and what else the file holds is kept.
    assert!(of(&choose(&looked, "rimworld", "on").unwrap(), AGENT_SESSIONS).on);
    assert!(!of(&choose(&looked, AGENT_SESSIONS, "off").unwrap(), AGENT_SESSIONS).on);
    let text = fs::read_to_string(root.join(FILE)).unwrap();
    assert!(!text.contains("agentFeatures") && text.contains("\"other\": 2"), "{text}");
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn a_plugin_or_word_not_offered_is_refused_and_nothing_written() {
    let root = scratch();
    let looked = Looked { data: root.join("data"), ..Looked::default() };
    assert!(choose(&looked, AGENT_SESSIONS, "sometimes").unwrap_err().detail.contains("not a choice"));
    assert!(choose(&looked, "../elsewhere", "on").unwrap_err().detail.contains("no plugin"));
    assert!(!looked.data.join(FILE).exists());
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn an_unreadable_file_falls_back_to_how_each_starts() {
    let root = scratch();
    let looked = Looked { data: root.clone(), ..Looked::default() };
    for text in ["{not json", "{\"plugins\": {\"agent-sessions\": \"maybe\"}}", "{\"plugins\": 3}"] {
        fs::write(root.join(FILE), text).unwrap();
        assert_eq!(of(&status(&looked), AGENT_SESSIONS).choice, Choice::Found, "{text}");
    }
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn a_plugin_that_is_off_takes_its_commands_with_it_and_says_so() {
    let command =
        |name: &str, game: Value| json!({"name": name, "game": game, "reports": [{"name": "run", "effect": "writes"}]});
    let manifest = json!({"data": {"commands": [
        command("safe-copies", Value::Null),
        command("rimworld-save", json!("rimworld")),
        command("changes", Value::Null),
    ]}});
    assert_eq!(without(manifest.clone(), &[]), manifest);
    let less = without(manifest, &[plugin(SAFE_COPIES), plugin("rimworld")]);
    let left: Vec<&str> =
        less["data"]["commands"].as_array().unwrap().iter().map(|c| c["name"].as_str().unwrap()).collect();
    assert_eq!(left, vec!["changes"]);
    let refused = crate::kit::allowed_by_manifest(&less, "safe-copies", "run").unwrap_err();
    assert!(refused.contains("the plugin Safe copies, which is off"), "{refused}");
    assert!(crate::kit::reads_only(&less, "rimworld-save", "run").unwrap_err().contains("RimWorld tools"));
    assert!(crate::kit::allowed_by_manifest(&less, "changes", "run").is_ok());
    assert!(crate::kit::allowed_by_manifest(&less, "nothing", "run").unwrap_err().contains("has no nothing"));
}
#[test]
fn an_agent_programs_own_records_switch_agent_sessions_on() {
    // 0.240.0: a person with Claude Code and no games list. Only whether its folder of records holds anything is asked.
    let root = scratch();
    let place = |name: &str| root.join(name);
    let named = |name: &str| (name == "USERPROFILE").then(|| place("home"));
    let found = records(named, |_| None);
    assert_eq!(found, vec![("claude-code".to_owned(), place("home").join(".claude").join("projects"))]);
    assert_eq!(records(named, |_| Some(place("set")))[0].1, place("set").join("projects"));
    let own = |name: &str| (name == "CLAUDE_CONFIG_DIR").then(|| place("own"));
    assert_eq!(records(own, |_| Some(place("set")))[0].1, place("own").join("projects"));
    assert!(records(|_| None, |_| None).is_empty());

    let looked = Looked { data: place("data"), records: found, ..Looked::default() };
    assert!(!of(&status(&looked), AGENT_SESSIONS).on, "no such folder");
    fs::create_dir_all(&looked.records[0].1).unwrap();
    assert!(!of(&status(&looked), AGENT_SESSIONS).on, "an empty one: it was only installed");
    fs::create_dir_all(looked.records[0].1.join("a-project")).unwrap();
    let standing = status(&looked);
    assert!(of(&standing, AGENT_SESSIONS).on);
    assert_eq!(
        of(&standing, AGENT_SESSIONS).signs,
        vec![Sign { kind: SignKind::Program, what: "claude-code".into(), repository: None }]
    );
    fs::remove_dir_all(&root).unwrap();
}
