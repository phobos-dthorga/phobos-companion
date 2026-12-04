use super::*;

fn settings() -> Vec<Setting> {
    serde_json::from_value(json!([
        {"name": "hidden", "title": "Count hidden files", "kind": "switch", "default": false},
        {"name": "most", "title": "Rows to show", "kind": "number", "default": 20, "least": 1, "most": 500, "unit": "rows"},
        {"name": "order", "title": "Order", "kind": "choice", "default": "size",
         "choices": [{"name": "size", "title": "By size"}, {"name": "name", "title": "By name"}]},
        {"name": "skip", "title": "Leave out", "kind": "text", "default": ""},
        {"name": "also", "title": "Another folder", "kind": "folder"},
    ]))
    .unwrap()
}

#[test]
fn a_setting_stands_at_its_default_until_it_is_chosen_and_again_once_it_is_let_go() {
    let settings = settings();
    check(&settings).unwrap();
    let mut chosen = Chosen::new();
    let defaults = json!({"hidden": false, "most": 20, "order": "size", "skip": "", "also": null});
    assert_eq!(told(&settings, &chosen), defaults);
    let folder = if cfg!(windows) { "C:\\Mods" } else { "/mods" };
    for (name, value) in [
        ("hidden", json!(true)),
        ("most", json!(500)),
        ("order", json!("name")),
        ("skip", json!("a, b")),
        ("also", json!(folder)),
    ] {
        choose(&settings, &mut chosen, name, Some(value.clone())).unwrap();
        assert_eq!(told(&settings, &chosen)[name], value);
    }
    assert!(standing(&settings, &chosen).iter().all(|shown| shown.chosen));
    for setting in &settings {
        choose(&settings, &mut chosen, setting.name(), None).unwrap();
    }
    assert_eq!(told(&settings, &chosen), defaults);
}

#[test]
fn a_value_a_setting_may_not_be_is_refused_and_leaves_what_was_there() {
    let settings = settings();
    let mut chosen = Chosen::from([("most".to_owned(), json!(7))]);
    for (name, value) in [
        ("hidden", json!("yes")),
        ("most", json!(501)),
        ("most", json!(1.5)),
        ("order", json!("age")),
        ("skip", json!("two\nlines")),
        ("also", json!("Mods/here")),
        ("also", json!(null)),
        ("none", json!(1)),
    ] {
        assert!(choose(&settings, &mut chosen, name, Some(value.clone())).is_err(), "{name} {value}");
    }
    assert_eq!(chosen.len(), 1);
    assert_eq!(told(&settings, &chosen)["most"], 7);
}

#[test]
fn what_an_older_version_kept_and_this_one_may_not_be_falls_back() {
    let chosen = Chosen::from([("most".to_owned(), json!(900)), ("gone".to_owned(), json!(true))]);
    let shown = standing(&settings(), &chosen);
    assert_eq!((&shown[1].value, shown[1].chosen), (&json!(20), false));
    assert!(told(&settings(), &chosen).get("gone").is_none());
}

#[test]
fn the_window_is_told_all_of_a_setting_on_one_level() {
    let shown = json!(standing(&settings(), &Chosen::new())[1]);
    assert_eq!((&shown["kind"], &shown["most"], &shown["value"]), (&json!("number"), &json!(500), &json!(20)));
}
