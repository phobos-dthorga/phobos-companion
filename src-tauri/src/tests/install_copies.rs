use super::*;
use std::fs;

fn folder(name: &str) -> PathBuf {
    let data = std::env::temp_dir().join(format!("companion-install-copies-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&data);
    fs::create_dir_all(&data).unwrap();
    data
}

#[test]
fn folding_by_itself_is_off_until_switched_on() {
    let data = folder("choice");
    assert!(!folds(&data));
    assert!(choose(&data, true).unwrap());
    assert!(!choose(&data, false).unwrap());
    fs::write(data.join(SETTING_FILE), "{half").unwrap();
    assert!(!folds(&data), "a choice that can't be read is no yes");
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn thinning_passes_on_the_plan_shown_and_the_number_typed_and_nothing_else() {
    assert_eq!(
        thin_arguments("0123456789abcdef", 13).unwrap(),
        ["records", "thin", "--plan", "0123456789abcdef", "--typed", "13", "--no-redact", "--json"]
    );
    for wrong in ["", "--from=C:/", "0123456789ABCDEF", "0123456789abcdef0", "0123456789abcde/"] {
        assert!(thin_arguments(wrong, 13).is_err(), "{wrong}");
    }
}

#[test]
fn listing_changes_nothing_and_only_folding_applies() {
    assert!(!list_arguments().contains(&"--apply".to_owned()));
    assert!(fold_arguments().contains(&"--apply".to_owned()));
}

#[test]
fn a_fold_that_left_a_folder_waits_before_it_is_tried_again() {
    assert!(left_some(&json!({"data": {"fold": {"copies": [{"folded": true}, {"folded": false}]}}})));
    assert!(!left_some(&json!({"data": {"fold": {"copies": [{"folded": true}]}}})));
}
