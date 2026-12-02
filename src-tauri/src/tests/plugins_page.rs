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
