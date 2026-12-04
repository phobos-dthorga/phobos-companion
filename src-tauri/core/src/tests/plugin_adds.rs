use super::*;
use crate::plugin_file::tests::{manifest, packed, unsigned};
use crate::plugin_store::tests::{install, scratch, store};

const ID: &str = "org.example.sizes";
const PARTS: &str = include_str!("../../../../external/phobos-modkit/fixtures/plugins/parts.json");

/// A plugin of data alone: a chart, a language and a game, as the shared cases have each.
fn data_alone(sign: bool) -> Vec<u8> {
    let held: Value = serde_json::from_str(PARTS).unwrap();
    let base = |kind: &str| held["base"][kind].to_string().into_bytes();
    let (charts, words, games) = (base("charts"), base("words"), base("games"));
    let files: &[(&str, &[u8])] =
        &[("charts/room.json", &charts), ("words/other.json", &words), ("games/one.json", &games)];
    let mut list = manifest("1.0.0", files);
    list["commands"] = json!([]);
    list["asks"] = json!({});
    if sign { packed(&list, files) } else { unsigned(&list, files) }
}

fn commands(store: &Store) -> Vec<Value> {
    store.joined(json!({"data": {"commands": []}}))["data"]["commands"].as_array().unwrap().clone()
}

#[test]
fn one_of_data_alone_needs_no_warning_and_adds_only_while_on() {
    let data = scratch();
    let store = store(&data);
    let status = install(&store, &data_alone(false));
    let card = status.plugins[0].card.as_ref().unwrap();
    assert!(!card.own_risk && card.asks.is_empty() && !status.plugins[0].waits);
    assert_eq!((card.data.charts.len(), card.data.languages.len(), card.data.games.len()), (1, 1, 1));
    assert!(commands(&store).is_empty() && store.languages().is_empty() && store.known_data().is_empty());
    store.switch(ID, true).unwrap();
    assert_eq!((commands(&store).len(), store.languages().len()), (1, 1));
    assert!(!store.languages()[0].signed);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_chart_is_listed_as_a_question_and_is_no_command_of_its_plugin() {
    let data = scratch();
    let store = store(&data);
    install(&store, &data_alone(true));
    store.switch(ID, true).unwrap();
    let listed = commands(&store).remove(0);
    assert_eq!(listed["name"], "org.example.sizes/=room");
    assert_eq!((&listed["works_out"], &listed["game"]), (&json!(true), &json!("rimworld")));
    assert_eq!(listed["reports"][0]["effect"], "reads");
    let tool = "org.example.sizes/=room";
    assert!(is_chart(tool) && !is_chart("org.example.sizes/room") && !is_chart("textures"));
    assert_eq!(store.chart(tool).unwrap().charts.reads.command, "textures");
    assert!(store.chart("org.example.sizes/=other").is_err());
    let run = crate::plugin_tools::run_in(
        &store,
        false,
        std::time::Duration::from_secs(5),
        tool,
        &["=room".into()],
        crate::plugin_tools::Said::default(),
        None,
    );
    assert!(run.unwrap_err().detail.contains("no such command"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_changed_file_adds_nothing() {
    let data = scratch();
    let store = store(&data);
    install(&store, &data_alone(true));
    store.switch(ID, true).unwrap();
    let file = store.chart("org.example.sizes/=room").unwrap().file;
    let other = fs::read_to_string(&file).unwrap().replace("\"first\":20", "\"first\":21");
    fs::write(&file, other).unwrap();
    assert!(commands(&store).is_empty());
    assert!(store.chart("org.example.sizes/=room").is_err());
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_language_is_chosen_only_while_its_plugin_is_on() {
    let data = scratch();
    let store = store(&data);
    install(&store, &data_alone(true));
    let choice = Choice { plugin: ID.into(), file: "words/other.json".into() };
    assert!(choose(&store, &data, Some(&choice)).is_err());
    store.switch(ID, true).unwrap();
    assert_eq!(in_use(&store, &data), None);
    choose(&store, &data, Some(&choice)).unwrap();
    assert!(in_use(&store, &data).unwrap().signed);
    store.switch(ID, false).unwrap();
    assert_eq!(in_use(&store, &data), None);
    store.switch(ID, true).unwrap();
    assert!(in_use(&store, &data).is_some());
    choose(&store, &data, None).unwrap();
    choose(&store, &data, None).unwrap();
    assert_eq!(in_use(&store, &data), None);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_games_places_are_matched_by_steams_number_or_else_by_id() {
    let data = scratch();
    let store = store(&data);
    install(&store, &data_alone(true));
    store.switch(ID, true).unwrap();
    let details = store.every_detail().remove(0);
    let app = details.steam_app_id.unwrap();
    let game = |steam_app_id| GamePlaces { name: "Any".into(), steam_app_id, ..GamePlaces::default() };
    let kinds: Vec<PlaceKind> = details.places.keys().copied().collect();
    assert_eq!(store.known_places("any", &game(Some(app)), &kinds).len(), kinds.len());
    assert!(store.known_places(&details.id, &game(Some(app + 1)), &kinds).is_empty());
    assert_eq!(store.known_places(&details.id, &game(None), &kinds[..1]).len(), 1);
    assert!(store.known_places("any", &game(None), &kinds).is_empty());
    assert!(store.known_places(&details.id, &game(None), &[]).is_empty());
    assert!(store.known_data().iter().all(|line| line.starts_with(&format!("{app}="))));
    fs::remove_dir_all(&data).unwrap();
}

/// The example with no code, packed by the tool kit as any author packs theirs: nothing to allow, and each part there once it is on.
#[test]
fn the_example_without_code_packs_installs_and_adds_its_parts() {
    let data = scratch();
    let root = crate::repository_root();
    let packing = std::process::Command::new(crate::kit::runtime().python)
        .current_dir(root.join("external").join("phobos-modkit").join("python"))
        .args(["-m", "phobos_modkit", "plugins", "pack"])
        .arg(root.join("examples").join("plugin-without-code"))
        .arg("--out")
        .arg(&data)
        .output()
        .unwrap();
    assert!(packing.status.success(), "{}", String::from_utf8_lossy(&packing.stdout));
    let file = data.join("org.phobosdthorga.without-code-1.0.0.dthorgaplugin");
    // The example fits this version of the Companion, newer than the one these tests' store calls itself.
    let store = Store::new(&data, Vec::new(), "0.141.0");
    install(&store, &fs::read(&file).unwrap());
    let on = store.switch("org.phobosdthorga.without-code", true).unwrap().plugins.remove(0);
    let card = on.card.unwrap();
    assert!(on.on && !card.own_risk && card.asks.is_empty());
    assert_eq!((card.data.charts.len(), card.data.languages.len(), card.data.games.len()), (2, 1, 1));
    assert_eq!(commands(&store).len(), 2);
    assert_eq!(store.known_data(), ["602960=local:Daedalic Entertainment GmbH/Barotrauma"]);
    fs::remove_dir_all(&data).unwrap();
}
