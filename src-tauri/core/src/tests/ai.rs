use super::*;
use crate::ai_keys::{KeySource, Secrets};
use std::env;
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT: AtomicUsize = AtomicUsize::new(0);

fn scratch() -> PathBuf {
    let folder =
        env::temp_dir().join(format!("companion-ai-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst)));
    fs::create_dir_all(&folder).unwrap();
    folder
}

/// A key store with nothing in it: the person's own is never touched.
struct Empty;

impl Secrets for Empty {
    fn get(&self, _: &str) -> Result<Option<String>, String> {
        Ok(None)
    }
    fn set(&self, _: &str, _: &str) -> Result<(), String> {
        Ok(())
    }
    fn forget(&self, _: &str) -> Result<(), String> {
        Ok(())
    }
    fn name(&self) -> Option<&'static str> {
        Some("Sample Store")
    }
}

fn no_environment(_: &str) -> Option<String> {
    None
}

#[test]
fn the_shipped_services_are_all_usable_local_ones_first_then_programs_then_keys() {
    let found = checked_services(SERVICES).unwrap();
    assert_eq!(found.len(), services().len());
    assert!(found.len() >= 8);
    assert!(found[0].local() && found[1].local());
    let kinds: Vec<Kind> = found.iter().map(Service::kind).collect();
    assert!(
        kinds.is_sorted(),
        "Settings lists them in the file's order: on this computer, programs, then charged per use"
    );
    assert!(
        found
            .iter()
            .filter(|s| s.kind() == Kind::Key)
            .all(|s| s.address.starts_with("https://") && s.key_variable.is_some())
    );
    assert_eq!(found.iter().find(|s| s.id == "anthropic").unwrap().api, Api::Anthropic);
    let claude = found.iter().find(|s| s.id == "claude-code").unwrap();
    let program = claude.program.as_ref().unwrap();
    assert_eq!((claude.api, claude.kind(), claude.local()), (Api::Program, Kind::Program, false));
    assert!(program.args.windows(2).any(|w| w == ["--tools", ""]), "Claude Code runs with no tools");
    assert!(!program.args.iter().any(|a| a == "--bare"), "--bare never reads the subscription login");
    assert!(program.drop_variables.iter().any(|v| v == "ANTHROPIC_API_KEY"), "a key in the environment never charges");
    assert_eq!(program.models[0], OWN_CHOICE);
    for program in found.iter().filter_map(|s| s.program.as_ref()) {
        assert!(!program.tried, "a program is marked tried only once the owner has tried it");
    }
}

#[test]
fn a_program_row_that_breaks_the_rules_is_refused() {
    let row = |program: &str| {
        format!(r#"{{"services": [{{"id":"x","name":"X","api":"program","keyVariable":null,"program":{program}}}]}}"#)
    };
    let good = r#"{"command":"sample","args":["-p","{instruction-file}","{model-args}"],"modelArgs":["--model","{model}"],
                   "reads":"claude-stream","dropVariables":["SAMPLE_KEY"],"models":["default","fast"],
                   "login":{"args":["auth","status"],"reads":"claude-auth"},"get":"Install it."}"#;
    assert!(checked_services(&row(good)).is_ok());
    for (broken, why) in [
        (good.replace(r#""command":"sample""#, r#""command":"../sample""#), "a path, not a name"),
        (good.replace(r#""command":"sample""#, r#""command":"-sample""#), "a name read as an option"),
        (good.replace(r#""-p","#, r#""{other}","#), "an unknown placeholder"),
        (good.replace(r#""-p","#, r#""{model-args}","#), "a placeholder twice"),
        (good.replace(r#""--model","{model}""#, r#""--model""#), "model arguments without the model"),
        (good.replace(r#""default","fast""#, r#""default","default""#), "a model twice"),
        (good.replace(r#""models":["default","fast"]"#, r#""models":[]"#), "no model"),
        (good.replace("SAMPLE_KEY", "sample key"), "a variable that is not a name"),
        (good.replace("Install it.", " "), "no words on where to get it"),
        (good.replace(r#""reads":"claude-stream""#, r#""reads":"other""#), "an unknown reader"),
        (
            good.replace(r#""get":"Install it.""#, r#""get":"Install it.","shell":true"#),
            "a field the program does not know",
        ),
    ] {
        assert!(checked_services(&row(&broken)).is_err(), "{why}");
    }
    let with = |extra: &str| {
        format!(
            r#"{{"services": [{{"id":"x","name":"X","api":"program","keyVariable":null,{extra}"program":{good}}}]}}"#
        )
    };
    assert!(checked_services(&with(r#""address":"https://example.com","#)).is_err(), "a program has no address");
    let keyed = with("").replace(r#""keyVariable":null"#, r#""keyVariable":"X_KEY""#);
    assert!(checked_services(&keyed).is_err(), "a program has no key");
    let not_program = with("").replace(r#""api":"program""#, r#""api":"openai""#);
    assert!(checked_services(&not_program).is_err(), "a program block only on a program");
    assert!(
        checked_services(r#"{"services": [{"id":"x","name":"X","api":"program","keyVariable":null}]}"#).is_err(),
        "a program needs its block"
    );
}

#[test]
fn a_program_is_offered_only_its_own_models_and_is_ready_only_when_it_is_here() {
    let data = scratch();
    choose_service(&data, "claude-code").unwrap();
    assert!(
        choose_model(&data, "claude-code", "--dangerously-skip-permissions").is_err(),
        "only a model its row names"
    );
    choose_model(&data, "claude-code", "sonnet").unwrap();
    assert!(!status_with(&data, &no_environment, &Empty).ready, "AI services starts off, and a program goes online");
    online::choose(&data, ONLINE_KIND, true).unwrap();
    let status = status_with(&data, &no_environment, &Empty);
    let claude = status.services.iter().find(|s| s.id == "claude-code").unwrap();
    let here = program_found(services().iter().find(|s| s.id == "claude-code").unwrap().program.as_ref().unwrap());
    assert_eq!((claude.kind, claude.needs_key, claude.found), (Kind::Program, false, here));
    assert_eq!(status.ready, here, "ready exactly when Claude Code is on this computer, with no key");
    assert!(claude.get.as_deref().is_some_and(|g| g.contains("log in")));
    assert_eq!(ready(&data).is_ok(), here);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_service_file_that_breaks_the_rules_is_refused() {
    let one = |service: &str| format!("{{\"services\": [{service}]}}");
    assert!(
        checked_services(&one(
            r#"{"id":"x","name":"X","api":"openai","address":"http://example.com/v1","keyVariable":"X_KEY"}"#
        ))
        .is_err()
    );
    assert!(
        checked_services(&one(
            r#"{"id":"x","name":"X","api":"openai","address":"https://example.com/v1","keyVariable":null}"#
        ))
        .is_err()
    );
    assert!(
        checked_services(&one(
            r#"{"id":"x","name":"X","api":"openai","address":"http://localhost:1/v1","keyVariable":"X_KEY"}"#
        ))
        .is_err()
    );
    assert!(
        checked_services(&one(
            r#"{"id":"X Y","name":"X","api":"openai","address":"http://localhost:1/v1","keyVariable":null}"#
        ))
        .is_err()
    );
    assert!(
        checked_services(&one(
            r#"{"id":"x","name":"X","api":"other","address":"http://localhost:1/v1","keyVariable":null}"#
        ))
        .is_err()
    );
    assert!(
        checked_services(&one(
            r#"{"id":"x","name":"X","api":"openai","address":"http://localhost:1/v1","keyVariable":null}"#
        ))
        .is_ok()
    );
}

#[test]
fn loopback_is_only_this_computer() {
    for local in
        ["http://127.0.0.1:11434/v1", "http://localhost:1234/v1", "http://[::1]:8080/v1", "http://LOCALHOST/v1"]
    {
        assert!(is_loopback(local), "{local}");
    }
    for elsewhere in [
        "https://api.openai.com/v1",
        "http://127.0.0.1.example.com/v1",
        "http://localhost.example.com:80/v1",
        "http://example.com/127.0.0.1",
        "file://localhost/x",
        "localhost:1234",
    ] {
        assert!(!is_loopback(elsewhere), "{elsewhere}");
    }
}

#[test]
fn nothing_is_ready_until_a_service_and_model_are_chosen() {
    let data = scratch();
    let status = status_with(&data, &no_environment, &Empty);
    assert_eq!((status.chosen.as_deref(), status.ready, status.online_on), (None, false, false));
    assert_eq!(status.key_store.as_deref(), Some("Sample Store"));
    assert!(ready(&data).is_err());
    choose_service(&data, "ollama").unwrap();
    assert!(!status_with(&data, &no_environment, &Empty).ready);
    choose_model(&data, "ollama", " llama3.2 ").unwrap();
    let status = status_with(&data, &no_environment, &Empty);
    assert!(status.ready, "a model on this computer needs no key and no switch");
    assert_eq!(status.services.iter().find(|s| s.id == "ollama").unwrap().model.as_deref(), Some("llama3.2"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn an_online_service_waits_for_its_switch_and_its_key() {
    let data = scratch();
    choose_service(&data, "anthropic").unwrap();
    choose_model(&data, "anthropic", "sample-model").unwrap();
    let with_key = |name: &str| (name == "ANTHROPIC_API_KEY").then(|| "sample-key-1234".to_owned());
    assert!(!status_with(&data, &with_key, &Empty).ready, "AI services starts off");
    let claude = service("anthropic").unwrap();
    assert!(allowed(&data, claude, Some("k")).unwrap_err().detail.contains("Going online"));
    online::choose(&data, ONLINE_KIND, true).unwrap();
    assert!(allowed(&data, claude, None).unwrap_err().detail.contains("no key"));
    assert!(allowed(&data, claude, Some("k")).is_ok());
    let status = status_with(&data, &with_key, &Empty);
    assert!(status.ready);
    assert_eq!(
        status.services.iter().find(|s| s.id == "anthropic").unwrap().key,
        KeySource::Environment { variable: "ANTHROPIC_API_KEY".into() }
    );
    assert!(!status_with(&data, &no_environment, &Empty).ready);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn choices_are_checked_and_kept() {
    let data = scratch();
    assert!(choose_service(&data, "telemetry").is_err());
    assert!(choose_model(&data, "ollama", "two\nlines").is_err());
    assert!(choose_model(&data, "ollama", "").is_err());
    assert!(!data.join(CHOICES).exists());
    choose_length(&data, Length::Long).unwrap();
    assert_eq!(status_with(&data, &no_environment, &Empty).length, Length::Long);
    assert_eq!((Length::Short.max_tokens(), Length::Long.words()), (4_000, "under 800 words"));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn the_tool_kits_reports_start_on_and_the_choice_is_kept() {
    let data = scratch();
    assert!(status_with(&data, &no_environment, &Empty).tools);
    choose_tools(&data, false).unwrap();
    assert!(!status_with(&data, &no_environment, &Empty).tools);
    choose_length(&data, Length::Medium).unwrap();
    assert!(!status_with(&data, &no_environment, &Empty).tools, "another choice keeps it");
    choose_tools(&data, true).unwrap();
    assert!(status_with(&data, &no_environment, &Empty).tools);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn mods_settings_are_kept_from_ai_until_switched_on() {
    let data = scratch();
    assert!(!status_with(&data, &no_environment, &Empty).mod_settings);
    assert!(!offers_mod_settings(&data));
    choose_mod_settings(&data, true).unwrap();
    choose_tools(&data, false).unwrap();
    assert!(offers_mod_settings(&data), "another choice keeps it");
    choose_mod_settings(&data, false).unwrap();
    assert!(!status_with(&data, &no_environment, &Empty).mod_settings);
    fs::write(data.join(CHOICES), r#"{"modSettings": "yes"}"#).unwrap();
    assert!(!offers_mod_settings(&data), "only true itself switches it on");
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn the_months_count_adds_only_that_month() {
    let data = scratch();
    record_usage(&data, "ollama", "llama3.2", "explain-fault", Some(100), Some(20), Some(4_500)).unwrap();
    record_usage(&data, "ollama", "llama3.2", "explain-fault", None, None, None).unwrap();
    let mut file = fs::OpenOptions::new().append(true).open(data.join(USAGE)).unwrap();
    writeln!(file, "{{\"time\":\"1999-01-01T00:00:00Z\",\"input\":5000,\"output\":5000}}").unwrap();
    writeln!(file, "not json").unwrap();
    let month = month_of(&data, &time::now_utc()[..7]);
    assert_eq!((month.answers, month.input_tokens, month.output_tokens, month.spent), (2, 100, 20, 4_500));
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_service_that_makes_pictures_or_sounds_takes_a_key_and_is_never_chosen_for_help() {
    let data = scratch();
    for id in ["fal", "elevenlabs"] {
        let maker = service(id).unwrap();
        assert_eq!((maker.kind(), maker.api.words(), maker.key_variable.is_some()), (Kind::Makes, false, true));
        assert!(choose_service(&data, id).unwrap_err().detail.contains("answers no questions"));
        assert!(choose_model(&data, id, "x").is_err() && models(&data, id).is_err());
    }
    prefs::write_json(&data.join(CHOICES), &json!({"version": 1, "service": "fal"})).unwrap();
    assert_eq!(status_with(&data, &no_environment, &Empty).chosen, None, "not even when its name is put there by hand");
    fs::remove_dir_all(&data).unwrap();
}
