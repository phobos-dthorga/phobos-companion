use super::*;

#[test]
fn joins_repositories_to_the_root() {
    let games =
        parse(r#"{"schema_version":1,"root":"/work","games":[{"id":"a","name":"Game A","repositories":["one"]}]}"#)
            .unwrap();
    assert_eq!(games[0].name, "Game A");
    assert_eq!(games[0].repositories[0].name, "one");
    assert_eq!(games[0].repositories[0].path, Path::new("/work").join("one"));
}

#[test]
fn works_without_a_root() {
    let games =
        parse(r#"{"schema_version":1,"games":[{"id":"a","name":"A","repositories":["some/where/two"]}]}"#).unwrap();
    assert_eq!(games[0].repositories[0].name, "two");
}

#[test]
fn each_repository_is_under_the_first_entry_that_names_it() {
    let games = parse(
        r#"{"schema_version":1,"root":"/work","games":[
            {"id":"a","name":"A","repositories":["one","shared"]},
            {"id":"tools","name":"Tools","kind":"tools","repositories":["shared","two"]}]}"#,
    )
    .unwrap();
    let found = by_repository(games);
    assert_eq!(found.get("one").map(String::as_str), Some("a"));
    assert_eq!(found.get("shared").map(String::as_str), Some("a"));
    assert_eq!(found.get("two").map(String::as_str), Some("tools"));
}

#[test]
fn accepts_a_byte_order_mark() {
    assert!(parse("\u{feff}{\"schema_version\":1,\"games\":[]}").unwrap().is_empty());
}

#[test]
fn refuses_a_format_it_does_not_know() {
    assert!(parse(r#"{"schema_version":2,"games":[]}"#).unwrap_err().contains("schema_version"));
}

#[test]
fn refuses_a_misspelt_field() {
    assert!(parse(r#"{"schema_version":1,"games":[],"rott":"/x"}"#).is_err());
}

#[test]
fn refuses_the_same_game_twice() {
    let text = r#"{"schema_version":1,"games":[{"id":"a","name":"A","repositories":[]},{"id":"a","name":"B","repositories":[]}]}"#;
    assert!(parse(text).unwrap_err().contains("twice"));
}

#[test]
fn the_example_list_is_valid() {
    let text = include_str!("../../../../config/games.example.json");
    assert_eq!(parse(text).unwrap().len(), 3);
}

#[test]
fn an_entry_is_a_game_unless_it_says_it_is_tools() {
    let text = r#"{"schema_version": 1, "games": [
        {"id": "g", "name": "G", "repositories": []},
        {"id": "t", "name": "T", "repositories": [], "kind": "tools"}]}"#;
    let kinds: Vec<GameKind> = parse(text).unwrap().iter().map(|game| game.kind).collect();
    assert_eq!(kinds, [GameKind::Game, GameKind::Tools]);
    let odd = r#"{"schema_version": 1, "games": [{"id": "x", "name": "X", "repositories": [], "kind": "toy"}]}"#;
    assert!(parse(odd).is_err());
}

#[test]
fn a_game_may_name_its_places_and_steam_id() {
    let text = r#"{"schema_version": 1, "games": [
        {"id": "z", "name": "Zed", "repositories": [], "steam_app_id": 108600, "places": {"data": "C:/Users/me/Zomboid"}},
        {"id": "r", "name": "Ar", "repositories": []}]}"#;
    let zed = places_in(text, "z").unwrap().unwrap();
    assert_eq!(zed.steam_app_id, Some(108600));
    assert_eq!(zed.places["data"], PathBuf::from("C:/Users/me/Zomboid"));
    assert!(places_in(text, "r").unwrap().unwrap().places.is_empty());
    assert!(places_in(text, "nobody").unwrap().is_none());
    assert_eq!(parse(text).unwrap().len(), 2);
    let odd =
        r#"{"schema_version": 1, "games": [{"id": "z", "name": "Zed", "repositories": [], "places": {"music": "x"}}]}"#;
    assert!(places_in(odd, "z").is_err());
}

// ---------------------------------------------------------------- adding a game (0.31.0)

const LIST: &str = r#"{
  "schema_version": 1,
  "root": "/work",
  "games": [
    {
      "id": "rimworld",
      "name": "RimWorld",
      "repositories": [
        "phobos-rimworld"
      ]
    }
  ]
}
"#;

fn farm() -> NewGame {
    NewGame {
        id: "farming-simulator-25".into(),
        name: "Farming Simulator 25".into(),
        steam_app_id: Some(2300320),
        data: Some(if cfg!(windows) {
            r"D:\Docs\My Games\FarmingSimulator2025".into()
        } else {
            "/docs/FarmingSimulator2025".into()
        }),
        repositories: vec!["FS25_PhobosLib".into()],
    }
}

#[test]
fn a_game_is_added_after_the_others_with_the_lists_order_kept() {
    let written = with_game(LIST, &farm(), |_| true).unwrap();
    assert!(written.starts_with("{\n  \"schema_version\": 1,\n  \"root\": \"/work\",\n  \"games\": ["), "{written}");
    let games = parse(&written).unwrap();
    assert_eq!(games.iter().map(|g| g.id.as_str()).collect::<Vec<_>>(), ["rimworld", "farming-simulator-25"]);
    assert_eq!(games[1].repositories[0].path, Path::new("/work").join("FS25_PhobosLib"));
    let places = places_in(&written, "farming-simulator-25").unwrap().unwrap();
    assert_eq!(places.steam_app_id, Some(2300320));
    assert!(places.places["data"].ends_with("FarmingSimulator2025"));
    assert!(written.ends_with("}\n"));
}

#[test]
fn a_game_with_no_data_folder_or_repositories_is_added_bare() {
    let game = NewGame { data: None, repositories: vec![], ..farm() };
    let written = with_game(LIST, &game, |_| false).unwrap();
    assert!(!written.contains("places"));
    assert!(written.contains("\"steam_app_id\": 2300320"));
}

#[test]
fn what_cannot_be_added_is_refused_in_words() {
    let refused = |game: NewGame| with_game(LIST, &game, |_| true).unwrap_err();
    assert!(refused(NewGame { id: "rimworld".into(), ..farm() }).contains("already RimWorld's"));
    assert!(refused(NewGame { id: "Farm Sim".into(), ..farm() }).contains("cannot be a game's id"));
    assert!(refused(NewGame { name: "rimworld".into(), ..farm() }).contains("already on the list, as rimworld"));
    assert!(refused(NewGame { name: " ".into(), ..farm() }).contains("one line"));
    assert!(refused(NewGame { data: Some("relative/folder".into()), ..farm() }).contains("full path"));
    assert!(refused(NewGame { repositories: vec!["../elsewhere".into()], ..farm() }).contains("not a folder's name"));
    let missing = with_game(LIST, &farm(), |path| !path.ends_with("FarmingSimulator2025")).unwrap_err();
    assert!(missing.contains("is not a folder on this PC"));
    let listed = with_game(LIST, &farm(), |_| true).unwrap();
    let again =
        with_game(&listed, &NewGame { id: "fs25".into(), name: "FS25".into(), ..farm() }, |_| true).unwrap_err();
    assert!(again.contains("Steam's game 2300320 is already on the list, as farming-simulator-25"));
}

#[test]
fn a_path_pasted_with_explorers_quotes_is_taken_without_them() {
    let quoted = NewGame { data: farm().data.map(|d| format!("\"{d}\"")), ..farm() };
    let written = with_game(LIST, &quoted, |_| true).unwrap();
    assert!(!written.contains("\\\""));
}

#[test]
fn ids_are_short_and_plain() {
    assert!(valid_id("workers-and-resources"));
    assert!(valid_id("fs25"));
    assert!(!valid_id("-start"));
    assert!(!valid_id("Upper"));
    assert!(!valid_id(&"a".repeat(MAX_ID + 1)));
}

#[test]
fn only_unlisted_git_folders_are_offered() {
    let root = std::env::temp_dir().join(format!("companion-unlisted-{}", std::process::id()));
    for (name, git) in [("listed", true), ("new-mod", true), ("Another", true), ("not-a-repo", false)] {
        fs::create_dir_all(root.join(name).join(if git { ".git" } else { "src" })).unwrap();
    }
    let found = unlisted_repositories(&root, &[root.join("listed")]);
    fs::remove_dir_all(&root).unwrap();
    assert_eq!(found, ["Another", "new-mod"]);
}

// ---------------------------------------------------------------- where the list is, and starting one (0.35.0)

#[test]
fn the_list_is_where_the_program_runs() {
    let data = Path::new("/home/someone/AppData/Local/companion");
    let named = PathBuf::from("/elsewhere/games.json");
    let chosen = PathBuf::from("/chosen/games.json");
    let built = || Some(PathBuf::from("/repo"));
    assert_eq!(list_path_from(Some(named.clone()), built(), Some(chosen.clone()), Some(data)), named);
    // Beside the repository it was built from (the owner's PC): as it always was.
    assert_eq!(
        list_path_from(None, built(), Some(chosen.clone()), Some(data)),
        Path::new("/repo").join(".local").join("games.json")
    );
    // A version built on GitHub, on a PC whose settings name a list: that one, before the folder's own.
    assert_eq!(list_path_from(None, None, Some(chosen.clone()), Some(data)), chosen);
    // A stranger's PC: in their own data folder.
    assert_eq!(list_path_from(None, None, None, Some(data)), data.join("games.json"));
}

#[test]
fn the_list_the_settings_name_is_used_only_while_it_is_there() {
    let folder = std::env::temp_dir().join(format!("companion-named-list-{}", std::process::id()));
    let _ = fs::remove_dir_all(&folder);
    fs::create_dir_all(&folder).unwrap();
    assert_eq!(named_in_settings(&folder), None);
    let list = folder.join("my own games.json");
    let says = |path: &str| {
        fs::write(folder.join("settings.json"), serde_json::json!({ "companionGamesPath": path }).to_string()).unwrap();
    };
    says(&list.to_string_lossy());
    assert_eq!(named_in_settings(&folder), None, "the file has gone, or is not made yet");
    fs::write(&list, "{}").unwrap();
    assert_eq!(named_in_settings(&folder), Some(list));
    says("");
    assert_eq!(named_in_settings(&folder), None);
    says("my own games.json");
    assert_eq!(named_in_settings(&folder), None, "a path that is not whole depends on where the program was started");
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn a_first_list_is_started_empty_with_the_folder_chosen() {
    let folder = std::env::temp_dir().join(format!("companion-first-list-{}", std::process::id()));
    let _ = fs::remove_dir_all(&folder);
    let path = folder.join("games.json");
    let projects = if cfg!(windows) { r"C:\Projects" } else { "/home/Projects" };
    start_at(&path, Some(projects), |_| true).unwrap();
    let text = fs::read_to_string(&path).unwrap();
    assert!(parse(&text).unwrap().is_empty());
    assert!(text.contains("Projects"));
    assert!(start_at(&path, None, |_| true).unwrap_err().detail.contains("already"));
    fs::remove_dir_all(&folder).unwrap();
    assert!(start_at(&path, Some("relative/folder"), |_| true).unwrap_err().detail.contains("not a folder"));
    start_at(&path, None, |_| true).unwrap();
    assert!(!fs::read_to_string(&path).unwrap().contains("root"));
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn a_submodule_is_read_only_where_its_holder_lists_it_and_it_is_checked_out() {
    // 0.196.0: the code viewer's Inside commits read a submodule's checkout, named REPOSITORY/PATH; files only, never git.
    let root = std::env::temp_dir().join(format!("companion-submodules-{}", std::process::id()));
    let _ = fs::remove_dir_all(&root);
    let kit = root.join("external").join("kit");
    let inner = kit.join("vendor").join("inner");
    fs::create_dir_all(kit.join(".git")).unwrap();
    fs::create_dir_all(&inner).unwrap();
    fs::write(inner.join(".git"), "gitdir: elsewhere\n").unwrap();
    fs::create_dir_all(root.join("external").join("unlisted").join(".git")).unwrap();
    fs::write(root.join(".gitmodules"), "[submodule \"kit\"]\n\tpath = external/kit\n\turl = x\n").unwrap();
    fs::write(kit.join(".gitmodules"), "[submodule \"inner\"]\n\tpath = vendor/inner\n").unwrap();
    assert_eq!(submodule_inside(&root, "external/kit"), Some(kit.clone()));
    assert_eq!(submodule_inside(&root, "external/kit/vendor/inner"), Some(inner));
    for refused in
        ["external/unlisted", "external", "external/kit/../kit", "../x", "/external/kit", "external/kit/vendor"]
    {
        assert_eq!(submodule_inside(&root, refused), None, "{refused}");
    }
    fs::remove_dir_all(kit.join(".git")).unwrap();
    assert_eq!(submodule_inside(&root, "external/kit"), None, "not checked out");
    let _ = fs::remove_dir_all(&root);
}

#[test]
fn a_gitmodules_file_gives_its_plain_paths() {
    let text =
        "[submodule \"a\"]\n\tpath = external/a\n[submodule \"b\"]\n  path=\"b\"\n[submodule \"c\"]\n\tpath = ../c\n";
    assert_eq!(submodule_paths(text), ["external/a", "b"]);
}
/// A project's full path as this computer writes one.
fn project(name: &str) -> String {
    if cfg!(windows) { format!("C:\\work\\{name}") } else { format!("/work/{name}") }
}

#[test]
fn a_projects_folder_is_an_entry_of_its_own_and_no_game() {
    // 0.240.0: a person who makes no mods has a project kept with git, and nothing Steam knows.
    let text = r#"{"schema_version":1,"games":[]}"#;
    let (written, id) = with_folder(text, &format!("\"{}/\"", project("My Web Page!")), |_| true).unwrap();
    assert_eq!(id, "my-web-page");
    let games = parse(&written).unwrap();
    assert_eq!((games[0].name.as_str(), games[0].kind), ("My Web Page!", GameKind::Tools));
    assert_eq!(games[0].repositories[0].path, PathBuf::from(project("My Web Page!")));
    // A second whose name gives the same id takes a number; one with no letters of ours has a plain word.
    let (written, id) = with_folder(&written, &project("My web page"), |_| true).unwrap();
    assert_eq!(id, "my-web-page-2");
    assert_eq!(with_folder(&written, &project("\u{7adc}\u{7a74}"), |_| true).unwrap().1, "project");
}

#[test]
fn a_projects_folder_with_a_games_name_leaves_the_game_to_be_added() {
    let (written, id) = with_folder(r#"{"schema_version":1,"games":[]}"#, &project("RimWorld"), |_| true).unwrap();
    assert_eq!(id, "rimworld-2");
    let game = NewGame {
        id: "rimworld".into(),
        name: "RimWorld".into(),
        steam_app_id: Some(294100),
        data: None,
        repositories: vec![],
    };
    let both = parse(&with_game(&written, &game, |_| true).unwrap()).unwrap();
    assert_eq!(
        both.iter().map(|g| (g.id.as_str(), g.kind)).collect::<Vec<_>>(),
        [("rimworld-2", GameKind::Tools), ("rimworld", GameKind::Game)]
    );
}

#[test]
fn a_projects_folder_is_refused_where_it_cannot_be_told_apart_or_is_not_kept_with_git() {
    let text = r#"{"schema_version":1,"games":[]}"#;
    assert!(with_folder(text, &project("notes"), |_| false).unwrap_err().contains("no .git"));
    assert!(with_folder(text, "notes", |_| true).unwrap_err().contains("not a project's folder"));
    assert!(with_folder(text, "", |_| true).is_err());
    let (written, _) = with_folder(text, &project("notes"), |_| true).unwrap();
    assert!(with_folder(&written, &project("notes"), |_| true).unwrap_err().contains("already, under notes"));
    let elsewhere = project("old").replace("old", "old/notes");
    assert!(with_folder(&written, &elsewhere, |_| true).unwrap_err().contains("called notes already"));
}

#[test]
fn a_projects_folder_starts_the_list_and_keeps_the_one_before() {
    let place = std::env::temp_dir().join(format!("companion-folder-{}", std::process::id()));
    let _ = fs::remove_dir_all(&place);
    let (one, two) = (place.join("work").join("one"), place.join("work").join("two"));
    for repository in [&one, &two] {
        fs::create_dir_all(repository.join(".git")).unwrap();
    }
    let list = place.join("data").join("games.json");
    assert_eq!(add_folder_at(&list, &one.display().to_string()).unwrap().1, "one");
    assert!(!place.join("data").join(BEFORE_ADD).exists(), "there was no list before");
    let first = fs::read_to_string(&list).unwrap();
    add_folder_at(&list, &two.display().to_string()).unwrap();
    assert_eq!(parse(&fs::read_to_string(&list).unwrap()).unwrap().len(), 2);
    assert_eq!(fs::read_to_string(place.join("data").join(BEFORE_ADD)).unwrap(), first);
    fs::remove_dir_all(&place).unwrap();
}
