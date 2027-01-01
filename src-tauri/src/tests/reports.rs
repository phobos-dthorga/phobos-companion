use super::*;
use companion_core::failure::FailureCode;
use serde_json::json;

fn read_report(name: &str, question: Option<&str>) -> Value {
    json!({"name": name, "effect": "reads", "question": question, "options": [
        {"name": "--json", "kind": "flag", "required": false},
        {"name": "--top", "kind": "integer", "required": false},
    ]})
}

fn manifest() -> Value {
    json!({"data": {"commands": [
        {"name": "game-save", "game": "g", "reports": [
            read_report("summary", Some("What's in my save?")),
            read_report("schema", None),
            {"name": "atlas", "effect": "reads", "question": "What does it look like?", "surface": "globe",
             "options": []},
            {"name": "checks", "effect": "reads", "question": "Anything wrong?", "waits": "waiting", "options": []},
            {"name": "find", "effect": "reads", "question": "Find it?", "options": [
                {"name": "term", "kind": "text", "required": true},
            ]},
            {"name": "snapshot", "effect": "writes", "question": "Write it?", "options": []},
            {"name": "online", "effect": "reads-online", "question": "Look it up?", "options": []},
            {"name": "upload", "effect": "owner-only", "question": "Upload it?", "options": []},
        ]},
        {"name": "game-log", "game": "g", "reports": [
            {"name": null, "effect": "reads", "question": "Why?", "options": [
                {"name": "--json", "kind": "text", "required": false},
            ]},
        ]},
        {"name": "other-save", "game": "other", "reports": [read_report("summary", Some("Other?"))]},
        {"name": "core", "game": null, "reports": [read_report("summary", Some("Core?"))]},
    ]}})
}

fn code(result: Result<&[Value], Failure>) -> FailureCode {
    result.unwrap_err().code
}

#[test]
fn offers_only_reading_reports_with_a_question_and_nothing_to_type() {
    let found = entries(&manifest(), "g");
    let names: Vec<_> = found.iter().map(|e| (e.command.as_str(), e.report.as_deref())).collect();
    assert_eq!(
        names,
        [
            ("game-save", Some("summary")),
            ("game-save", Some("atlas")),
            ("game-save", Some("checks")),
            ("game-log", None)
        ]
    );
    assert_eq!(found[0].question, "What's in my save?");
}

#[test]
fn says_which_report_wants_a_page_of_its_own() {
    let found = entries(&manifest(), "g");
    let surfaces: Vec<_> = found.iter().map(|e| e.surface.as_deref()).collect();
    assert_eq!(surfaces, [None, Some("globe"), None, None]);
}

#[test]
fn says_which_report_counts_what_waits_on_the_person() {
    let found = entries(&manifest(), "g");
    let waits: Vec<_> = found.iter().map(|e| e.waits.as_deref()).collect();
    assert_eq!(waits, [None, None, Some("waiting"), None]);
    let manifest = manifest();
    assert_eq!(waits_of(&manifest, "g", "game-save", Some("checks")).as_deref(), Some("waiting"));
    assert_eq!(waits_of(&manifest, "g", "game-save", Some("summary")), None);
    assert_eq!(waits_of(&manifest, "other", "game-save", Some("checks")), None);
}

#[test]
fn a_games_surfaces_are_listed_once_and_another_games_left_out() {
    let manifest = serde_json::json!({ "data": { "commands": [
        { "name": "a-save", "game": "a", "reports": [
            { "name": "find", "effect": "reads", "surface": "save" }, { "name": "show", "effect": "reads", "surface": "save" }] },
        { "name": "a-look", "game": "a", "reports": [{ "name": "look", "effect": "runs", "surface": "look-inside" }] },
        { "name": "b-plans", "game": "b", "reports": [{ "name": "plans", "effect": "reads", "surface": "plans" }] },
        { "name": "search", "game": null, "reports": [{ "name": "overview", "effect": "reads", "surface": "search" }] },
    ] } });
    assert_eq!(surfaces_of(&manifest, "a"), ["look-inside", "save", "search"]);
    assert_eq!(surfaces_of(&manifest, "c"), ["search"]);
}

#[test]
fn a_game_with_no_tools_has_no_reports() {
    assert!(entries(&manifest(), "nothing").is_empty());
}

#[test]
fn refuses_what_it_would_not_offer() {
    let manifest = manifest();
    for report in ["snapshot", "online", "upload", "find", "schema", "not-there"] {
        assert_eq!(code(find_runnable(&manifest, "g", "game-save", Some(report))), FailureCode::Refused, "{report}");
    }
}

#[test]
fn refuses_another_games_report_and_core_commands() {
    let manifest = manifest();
    assert_eq!(code(find_runnable(&manifest, "g", "other-save", Some("summary"))), FailureCode::Refused);
    assert_eq!(code(find_runnable(&manifest, "g", "core", Some("summary"))), FailureCode::Refused);
    assert_eq!(code(find_runnable(&manifest, "g", "nope", None)), FailureCode::Refused);
}

#[test]
fn allows_what_it_offers() {
    let manifest = manifest();
    assert!(find_runnable(&manifest, "g", "game-save", Some("summary")).is_ok());
    assert!(find_runnable(&manifest, "g", "game-log", None).is_ok());
}

#[test]
fn builds_the_arguments_from_the_manifest() {
    let manifest = manifest();
    let options = find_runnable(&manifest, "g", "game-save", Some("summary")).unwrap();
    assert_eq!(
        arguments("game-save", Some("summary"), options, 100),
        ["game-save", "summary", "--json", "--top", "100"]
    );
}

#[test]
fn a_json_option_that_takes_a_value_is_sent_to_standard_output() {
    let manifest = manifest();
    let options = find_runnable(&manifest, "g", "game-log", None).unwrap();
    assert_eq!(arguments("game-log", None, options, 100), ["game-log", "--json", "-"]);
}

#[test]
fn keeps_the_row_limit_sensible() {
    let manifest = manifest();
    let options = find_runnable(&manifest, "g", "game-save", Some("summary")).unwrap();
    assert_eq!(top_arguments(options, 999_999), ["--top", "5000"]);
    assert_eq!(top_arguments(options, 0), ["--top", "1"]);
}

#[test]
fn gives_a_command_a_person_can_paste() {
    let manifest = manifest();
    let options = find_runnable(&manifest, "g", "game-save", Some("summary")).unwrap();
    assert_eq!(
        command_line("game-save", Some("summary"), options, 100),
        "python -m phobos_modkit game-save summary --top 100"
    );
}

#[test]
fn the_pinned_kit_offers_reports_for_rimworld() {
    assert!(catalogue("rimworld").unwrap().len() >= 15);
}

/// Needs a RimWorld install, so it runs only when asked: cargo test -- --ignored
#[test]
#[ignore = "needs a real game on this PC"]
fn runs_a_real_report_on_this_pc() {
    let result = run("rimworld", "rimworld-startup", Some("summary"), 100, None).unwrap();
    assert!(result.report["title"].is_string());
    assert!(result.command_line.ends_with("rimworld-startup summary --top 100"));
    assert_eq!(run("rimworld", "steam-publish", Some("upload"), 100, None).unwrap_err().code, FailureCode::Refused);
}

#[test]
fn a_report_that_reads_the_whole_pc_is_offered_for_every_game_and_no_other_game_free_one() {
    // 0.105.0, kit 1.139.0: "Why did this program crash?" needs no repository; a game-free report that reads one would read the
    // kit's own folder here, so it stays off.
    let manifest = json!({"data": {"commands": [
        {"name": "crash-dump", "game": null, "reports": [
            {"name": null, "effect": "reads", "question": "Why did this program crash?", "scope": "machine", "options": []}]},
        {"name": "art-audit", "game": null, "reports": [
            {"name": "report", "effect": "reads", "question": "Which pictures?", "scope": null, "options": []}]},
        {"name": "zeroed", "game": null, "reports": [
            {"name": "restore", "effect": "writes", "question": null, "scope": "machine", "options": []}]},
    ]}});
    for game in ["g", "a-game-with-no-tools"] {
        let names: Vec<_> = entries(&manifest, game).into_iter().map(|e| e.command).collect();
        assert_eq!(names, ["crash-dump"], "{game}");
        assert!(find_runnable(&manifest, game, "crash-dump", None).is_ok());
        assert_eq!(code(find_runnable(&manifest, game, "art-audit", Some("report"))), FailureCode::Refused);
        assert_eq!(code(find_runnable(&manifest, game, "zeroed", Some("restore"))), FailureCode::Refused);
    }
}

#[test]
fn a_plugins_reports_stand_beside_the_rest_and_only_its_own_may_go_online() {
    let report = |effect: &str| json!([{"effect": effect, "question": "Raining?", "scope": "machine", "options": []}]);
    let manifest = json!({"data": {"commands": [
        {"name": "kit-online", "game": null, "reports": report("reads-online")},
        {"name": "org.example.weather/rain", "game": null, "plugin": "Weather", "reports": report("reads-online")},
        {"name": "org.example.weather/soak", "game": null, "plugin": "Weather", "reports": report("writes")},
    ]}});
    let found = entries(&manifest, "g");
    assert_eq!(found.len(), 1);
    assert_eq!((found[0].plugin.as_deref(), found[0].online), (Some("Weather"), true));
    assert!(find_runnable(&manifest, "g", "org.example.weather/rain", None).is_ok());
    assert!(find_runnable(&manifest, "g", "org.example.weather/soak", None).is_err());
    assert!(find_runnable(&manifest, "g", "kit-online", None).is_err());
    assert_eq!(command_line("org.example.weather/rain", None, &[], 50), "");
}

#[test]
fn only_a_plugins_report_for_the_atlas_puts_anything_on_it_and_only_what_can_be_used() {
    let report = |surface: &str| json!([{"effect": "reads", "question": "Where?", "surface": surface, "options": []}]);
    let manifest = json!({"data": {"commands": [
        {"name": "kit-map", "game": "g", "reports": report("atlas")},
        {"name": "org.example.maps/towns", "game": "g", "plugin": "Towns", "reports": report("atlas")},
        {"name": "org.example.maps/list", "game": "g", "plugin": "Towns", "reports": report("globe")},
    ]}});
    let data = json!({"atlas": {"places": [{"title": "Here", "at": 7}]}});
    let read = |command: &str, data: &Value| atlas_of(&manifest, "g", command, None, data);
    assert_eq!(read("org.example.maps/towns", &data).unwrap().unwrap().places.len(), 1);
    assert!(read("kit-map", &data).unwrap().is_none());
    assert!(read("org.example.maps/list", &data).unwrap().is_none());
    assert!(read("org.example.maps/towns", &json!({})).unwrap_err().detail.contains("no data.atlas"));
}

// ---------------------------------------------------------------- a plugin's chart (0.141.0)

fn chart(command: &str, report: &str) -> companion_core::plugin_adds::Chart {
    let charts = json!({
        "question": "A?", "game": "g", "reads": {"command": command, "report": report}, "label": "Mod",
        "columns": [{"name": "size", "heading": "MB"}],
        "charts": [{"title": "T", "description": "D", "kind": "bar", "shows": [{"of": "size", "title": "S"}]}],
    });
    companion_core::plugin_adds::Chart {
        file: "/p/charts/a.json".into(),
        charts: serde_json::from_value(charts).unwrap(),
    }
}

fn with_chart() -> Value {
    let mut manifest = manifest();
    let commands = manifest["data"]["commands"].as_array_mut().unwrap();
    commands.push(json!({"name": "plugins", "game": null, "reports": [
        {"name": "chart", "effect": "reads", "question": null, "options": [{"name": "file", "required": true}]},
    ]}));
    commands.push(
        json!({"name": "org.example.sizes/=a", "game": "g", "plugin": "Sizes", "works_out": true, "reports": [
            {"name": null, "effect": "reads", "question": "A?", "options": []},
        ]}),
    );
    manifest
}

#[test]
fn a_plugins_chart_is_listed_as_worked_out_and_the_rest_are_not() {
    let found = entries(&with_chart(), "g");
    let marked: Vec<_> = found.iter().filter(|entry| entry.works_out).collect();
    assert_eq!(marked.len(), 1);
    assert_eq!((marked[0].plugin.as_deref(), marked[0].online), (Some("Sizes"), false));
    assert!(entries(&with_chart(), "other").iter().all(|entry| !entry.works_out));
}

#[test]
fn a_chart_is_worked_out_only_from_a_report_this_page_may_run_for_the_game() {
    let manifest = with_chart();
    let arguments = chart_arguments(&manifest, "g", &chart("game-save", "summary")).unwrap();
    assert_eq!(arguments, ["plugins", "chart", "/p/charts/a.json", "--json"]);
    for (command, report) in [
        ("game-save", "schema"),
        ("game-save", "snapshot"),
        ("game-save", "online"),
        ("other-save", "summary"),
        ("gone", "x"),
    ] {
        let refused = chart_arguments(&manifest, "g", &chart(command, report)).unwrap_err();
        assert!(refused.detail.contains("worked out from"), "{command} {report}: {}", refused.detail);
    }
}
