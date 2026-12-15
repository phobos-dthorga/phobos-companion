use super::*;

const PNG: [u8; 12] = [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0];

fn folder(name: &str) -> PathBuf {
    let path = std::env::temp_dir().join(format!("companion-pictures-test-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&path);
    path
}

#[test]
fn a_name_keeps_words_and_drops_what_a_file_name_cannot_hold() {
    assert_eq!(clean_name("First Sample: Make-up 2026-11-19 18.03"), "First Sample Make-up 2026-11-19 18.03");
    assert_eq!(clean_name("..\\..\\windows/system32"), "windows system32");
    assert_eq!(clean_name("D'thorga Framework (Timeline)"), "D'thorga Framework (Timeline)");
    assert_eq!(clean_name("   "), "D'thorga Companion");
    assert_eq!(clean_name(&"x".repeat(300)).chars().count(), 100);
}

#[test]
fn a_name_comes_through_the_header_percent_encoded() {
    assert_eq!(decode_name("D'thorga%20Companion%3A%20%C3%A9t%C3%A9"), "D'thorga Companion: été");
    assert_eq!(decode_name("100%"), "100%");
    assert_eq!(decode_name("%zz"), "%zz");
}

#[test]
fn only_a_png_of_a_sensible_size_is_written() {
    assert!(check_png(&PNG).is_ok());
    assert!(check_png(b"GIF89a....").is_err());
    assert!(check_png(&[]).is_err());
}

#[test]
fn a_long_pages_parts_come_apart_by_their_sizes_and_are_saved_in_order() {
    // 0.187.0: one picture of the Mods page was 16,123 pixels tall, so a long page now comes in parts.
    let mut body = PNG.to_vec();
    body.extend_from_slice(&PNG);
    body.extend_from_slice(&PNG);
    assert_eq!(split_parts(&body, Some("12,12,12")).unwrap().len(), 3);
    assert_eq!(split_parts(&PNG, None).unwrap(), vec![&PNG[..]]);
    assert!(split_parts(&body, Some("12,12")).is_err(), "sizes that do not add up are refused");
    assert!(split_parts(&body, Some("12,12,13")).is_err());
    assert!(split_parts(&body, Some("6,18,12")).is_err(), "a part that is not a PNG is refused");
    assert!(split_parts(&body, Some("twelve")).is_err());
    let many = vec!["12"; MAX_PARTS + 1].join(",");
    assert!(split_parts(&PNG.repeat(MAX_PARTS + 1), Some(&many)).is_err());
    let folder = folder("parts");
    let saved = save_parts(&folder, "Mods", &split_parts(&body, Some("12,12,12")).unwrap()).unwrap();
    let names: Vec<_> = saved.iter().map(|p| p.file_name().unwrap().to_string_lossy().into_owned()).collect();
    assert_eq!(names, ["Mods, part 1 of 3.png", "Mods, part 2 of 3.png", "Mods, part 3 of 3.png"]);
    assert_eq!(save_parts(&folder, "Home", &[&PNG]).unwrap()[0].file_name().unwrap(), "Home.png");
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn a_picture_is_saved_under_a_free_name_and_shown_only_from_the_folder() {
    let folder = folder("save");
    let first = save(&folder, "Make-up", &PNG).unwrap();
    let second = save(&folder, "Make-up", &PNG).unwrap();
    assert_eq!(first.file_name().unwrap(), "Make-up.png");
    assert_eq!(second.file_name().unwrap(), "Make-up 2.png");
    assert!(save(&folder, "Not a picture", b"hello").is_err());
    assert!(show(&folder, &std::env::temp_dir().join("elsewhere.png")).is_err());
    assert!(show(&folder, &folder.join("missing.png")).is_err());
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn explorer_is_given_the_path_in_quotes_of_its_own_so_a_space_does_not_send_it_to_documents() {
    let path = Path::new(r"C:\Users\Sample\Google Drive\RimWorld by Ludeon Studios\Saves\PG1.rws");
    assert_eq!(
        select_argument(path),
        r#"/select,"C:\Users\Sample\Google Drive\RimWorld by Ludeon Studios\Saves\PG1.rws""#
    );
}
