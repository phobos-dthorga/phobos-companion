use super::*;
use std::env;

#[test]
fn a_file_that_is_no_plugin_is_said_in_words_and_leaves_nothing_behind() {
    let data = env::temp_dir().join(format!("companion-plugins-page-{}", std::process::id()));
    fs::create_dir_all(&data).unwrap();
    let file = data.join("holiday.dthorgaplugin");
    fs::write(&file, "not one").unwrap();
    assert!(look_at(&data, &file).unwrap_err().detail.contains("not a plugin"));
    assert!(look_at(&data, &data.join("missing.dthorgaplugin")).is_err());
    assert!(status(&data).plugins.is_empty() && !data.join("plugins").exists());
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn only_a_plugins_report_can_be_stopped() {
    assert!(stop("textures").is_err());
    assert!(stop("org.example.sizes/sizes").is_ok());
}

#[test]
fn a_setting_or_a_turn_for_no_plugin_is_refused_and_the_diary_begins_empty() {
    let data = env::temp_dir().join(format!("companion-plugins-none-{}", std::process::id()));
    let id = "org.example.none";
    assert!(set(&data, id, "1.0.0", "folder", Some(Value::String("C:/Windows".into()))).is_err());
    assert!(let_by_itself(&data, id, "1.0.0", Some(1)).is_err());
    assert!(run_now(&data, id).is_err());
    assert!(by_themselves(&data).plugins.is_empty() && diary(&data).is_empty());
    assert!(!data.exists());
}
