use super::*;
use std::collections::BTreeMap;

fn zed() -> GamePlaces {
    let mut places = BTreeMap::new();
    places.insert("data".to_owned(), PathBuf::from("/games/zed"));
    places.insert("saves".to_owned(), PathBuf::from("/games/zed/saves"));
    GamePlaces { name: "Zed Game".to_owned(), steam_app_id: Some(108600), places }
}

#[test]
fn a_game_whose_plugin_is_off_is_passed_over_by_name() {
    let known = ["data=home:Zed".to_owned()];
    let off = ["zed".to_owned()];
    assert_eq!(
        arguments(EXTRAS, &zed(), &known, &off),
        [
            "game-files",
            "extras",
            "--name=Zed Game",
            "--app-id=108600",
            "--data",
            "/games/zed",
            "--known=data=home:Zed",
            "--without=zed",
            "--no-redact",
            "--json"
        ]
    );
    assert!(!arguments(CRASHES, &zed(), &[], &[]).iter().any(|one| one.starts_with("--without")));
}

#[test]
fn the_chart_is_the_kits_own_and_null_where_there_is_none() {
    let chart = json!({"type": "chart", "kind": "line", "title": "How long Zed took to start"});
    let report = json!({"sections": [
        {"heading": "What you made", "blocks": [{"type": "table"}]},
        {"heading": "How long it takes to start", "blocks": [{"type": "text", "text": "a"}, chart]},
    ]});
    assert_eq!(chart_of(&report), chart);
    assert_eq!(chart_of(&json!({"sections": []})), Value::Null);
    assert_eq!(chart_of(&json!({})), Value::Null);
}

#[test]
fn only_what_an_answer_named_may_be_shown_or_read() {
    let data = json!({"made": {"list": [{"path": "/wip/one", "picture": "/wip/one/a.png"}, {"path": "/wip/two", "picture": null}]}});
    let paths: Vec<PathBuf> = listed(&data["made"]["list"], "path").collect();
    assert_eq!(paths, [PathBuf::from("/wip/one"), PathBuf::from("/wip/two")]);
    assert_eq!(listed(&data["made"]["list"], "picture").count(), 1);
    remember(&MADE, paths);
    assert!(made_here(Path::new("/wip/one")));
    assert!(!made_here(Path::new("/wip/three")));
    assert!(crash("/wip/one").unwrap_err().detail.contains("only a crash the Timeline listed"));
}

#[test]
fn what_is_no_games_id_is_refused_before_anything_runs() {
    assert!(extras("../up").is_err());
    assert!(crashes("../up").is_err());
}
