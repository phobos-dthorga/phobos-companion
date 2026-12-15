use super::*;

fn versions() -> Versions {
    Versions { companion: "0.100.0".to_owned(), kit: "1.128.0".to_owned(), system: "Windows 11 Pro".to_owned() }
}

#[test]
fn a_report_says_the_words_the_page_and_the_versions_and_nothing_else() {
    let made =
        report("  The bar is drawn twice\nunder the tabs ", "Settings", &versions(), Some("Report 1.png"), 1).unwrap();
    assert_eq!(made.title, "Something's off on Settings: The bar is drawn twice under the tabs");
    assert!(made.body.contains("The bar is drawn twice\nunder the tabs"));
    assert!(made.body.contains("- Page: Settings"));
    assert!(made.body.contains("D'thorga Companion 0.100.0"));
    assert!(made.body.contains("Tool kit 1.128.0"));
    assert!(made.body.contains("Windows 11 Pro"));
    assert!(made.body.contains("`Report 1.png`"));
    let quiet = report("", "Home", &versions(), None, 1).unwrap();
    assert_eq!(quiet.title, "Something's off on Home");
    assert!(quiet.body.contains("(no words given)") && !quiet.body.contains("picture"));
    assert!(report("x", "", &versions(), None, 1).is_err());
    assert!(report(&"x".repeat(MAX_WORDS + 1), "Home", &versions(), None, 1).is_err());
}

#[test]
fn the_address_is_github_s_own_new_issue_page_filled_in_and_short_enough() {
    let made = report("a & b = c?", "Mods", &versions(), None, 1).unwrap();
    let opened = address(&made);
    assert!(
        opened.starts_with("https://github.com/phobos-dthorga/phobos-companion/issues/new?title=Something%27s%20off")
    );
    assert!(opened.contains("a%20%26%20b%20%3D%20c%3F"));
    assert!(!opened.contains(' ') && !opened.contains('\n'));
    let long = report(&"é".repeat(MAX_WORDS), "Mods", &versions(), None, 1).unwrap();
    assert!(address(&long).len() <= MAX_ADDRESS + 100);
    assert!(address(&long).contains(&encoded("(cut to fit)")));
}

#[test]
fn the_home_folder_is_hidden_however_it_is_written() {
    let home = Some("C:\\Users\\Someone");
    assert_eq!(hide_home("é C:\\Users\\someone\\a and c:/users/SOMEONE/b", home), "é ~\\a and ~/b");
    assert_eq!(hide_home(r#"{"path": "C:\\Users\\Someone\\a"}"#, home), r#"{"path": "~\\a"}"#);
    assert_eq!(hide_home("/home/someone/x", Some("/home/someone/")), "~/x");
    assert_eq!(hide_home("nothing of yours", home), "nothing of yours");
    assert_eq!(hide_home("C:\\Users\\Someone", None), "C:\\Users\\Someone");
}

#[test]
fn a_long_pages_report_says_how_many_parts_to_drag_in() {
    // 0.187.0: a page taller than one picture can hold readably is saved in parts.
    let made = report("x", "Mods", &versions(), Some("Something's off, Mods, part 1 of 3.png"), 3).unwrap();
    assert!(made.body.contains("saved in 3 parts, top to bottom"));
    assert!(made.body.contains("`Something's off, Mods, part 1 of 3.png` first: drag them all here"));
    let one = report("x", "Mods", &versions(), Some("Something's off, Mods.png"), 1).unwrap();
    assert!(one.body.contains("saved as `Something's off, Mods.png`") && !one.body.contains("parts"));
}
