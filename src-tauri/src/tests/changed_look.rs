use super::*;
use serde_json::json;

#[test]
fn only_the_parts_asked_for_are_looked_at_and_none_means_it_cannot_tell() {
    let data = std::env::temp_dir().join(format!("companion-look-{}", std::process::id()));
    std::fs::create_dir_all(&data).unwrap();
    let seen = look(&data, None, &[Part::Own, Part::Game]).unwrap();
    assert_eq!(seen.keys().copied().collect::<Vec<_>>(), [Part::Game, Part::Own]);
    assert!(seen[&Part::Own].is_some());
    assert_eq!(seen[&Part::Game], None, "no game, so nothing can be told");
    std::fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_kept_reading_names_the_installed_folders_as_a_fresh_one_does() {
    let answer =
        json!([{"repository": "one", "status": {"target": "Mods", "mods": [{"installed": {"folder": "Mods/One"}}]}}]);
    assert_eq!(installs_in(&answer), Some(vec![vec![PathBuf::from("Mods"), PathBuf::from("Mods/One")]]));
    assert_eq!(installs_in(&json!({})), None);
}

#[test]
fn the_window_names_the_parts_in_small_letters() {
    assert_eq!(serde_json::to_value([Part::Repositories, Part::Own]).unwrap(), json!(["repositories", "own"]));
}
