use super::*;
use std::process::Command;

fn folder(name: &str) -> PathBuf {
    let folder = std::env::temp_dir().join(format!("companion-changed-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&folder);
    fs::create_dir_all(&folder).unwrap();
    folder
}

fn git_in(folder: &Path, args: &[&str]) {
    let done = Command::new("git")
        .args(["-c", "user.name=Sample", "-c", "user.email=sample@example.com", "-c", "commit.gpgsign=false"])
        .args(["-c", "core.hooksPath=none"])
        .args(args)
        .current_dir(folder)
        .output()
        .unwrap();
    assert!(done.status.success(), "{}", String::from_utf8_lossy(&done.stderr));
}

#[test]
fn a_repository_changes_with_a_commit_a_changed_file_and_the_same_file_changed_again() {
    let root = folder("repository");
    git_in(&root, &["init", "-q"]);
    fs::write(root.join("one file.txt"), "one").unwrap();
    git_in(&root, &["add", "."]);
    git_in(&root, &["commit", "-qm", "first"]);
    let paths = [root.clone()];
    let clean = repositories(&paths);
    assert_eq!(repositories(&paths), clean, "nothing changed");
    fs::write(root.join("one file.txt"), "one two").unwrap();
    let once = repositories(&paths);
    assert_ne!(once, clean);
    fs::write(root.join("one file.txt"), "one two three").unwrap();
    let again = repositories(&paths);
    assert_ne!(again, once, "git's own list reads the same; the file's size does not");
    git_in(&root, &["commit", "-qam", "second"]);
    assert_ne!(repositories(&paths), again);
    fs::remove_dir_all(&root).unwrap();
}

#[test]
fn changed_files_are_read_from_each_kind_of_line() {
    let status = "# branch.oid abc\n1 .M N... 100644 100644 100644 aa bb a file.txt\n2 R. N... 1 1 1 a b R100 new.txt\told.txt\n? fresh.txt";
    assert_eq!(changed_files(status).collect::<Vec<_>>(), ["a file.txt", "new.txt", "fresh.txt"]);
}

#[test]
fn the_companions_own_folder_changes_only_with_what_pages_show() {
    let data = folder("own");
    let before = own(&data);
    fs::create_dir_all(data.join("answers")).unwrap();
    fs::write(data.join("answers").join("x.json"), "{}").unwrap();
    fs::write(data.join("page-speed.json"), "{}").unwrap();
    assert_eq!(own(&data), before, "what changes by itself is not looked at");
    let quiet = sessions(&data);
    fs::write(data.join("claims-line.json"), "{}").unwrap();
    assert_eq!(own(&data), before, "what sessions write is a part of its own");
    assert_ne!(sessions(&data), quiet);
    fs::create_dir_all(data.join("screen-notes").join("1")).unwrap();
    let noted = own(&data);
    assert_ne!(noted, before);
    fs::write(data.join("screen-notes").join("1").join("resolved.json"), "{}").unwrap();
    assert_ne!(own(&data), noted);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_game_changes_with_a_new_save() {
    let data = folder("game");
    fs::create_dir_all(data.join("Saves")).unwrap();
    let before = game(std::slice::from_ref(&data));
    fs::write(data.join("Saves").join("one.rws"), "x").unwrap();
    assert_ne!(game(std::slice::from_ref(&data)), before);
    fs::remove_dir_all(&data).unwrap();
}

#[test]
fn the_workshop_changes_with_steams_list_and_with_an_item() {
    let library = folder("workshop");
    let content = library.join("steamapps").join("workshop").join("content").join("99");
    fs::create_dir_all(content.join("1")).unwrap();
    let list = content.parent().unwrap().parent().unwrap().join("appworkshop_99.acf");
    fs::write(&list, "one").unwrap();
    let game = library.join("steamapps").join("common").join("A Game").join("Mods");
    assert_eq!(workshop_beside(&[PathBuf::from("elsewhere"), game], 99), Some(content.clone()));
    assert_eq!(workshop_beside(&[PathBuf::from("elsewhere")], 99), None);
    let before = workshop(&content);
    assert_eq!(workshop(&content), before, "nothing changed");
    fs::write(&list, "one and two").unwrap();
    let listed = workshop(&content);
    assert_ne!(listed, before);
    fs::create_dir_all(content.join("2")).unwrap();
    assert_ne!(workshop(&content), listed);
    fs::remove_dir_all(&library).unwrap();
}

#[test]
fn the_look_watches_the_install_folder_and_each_installed_mod() {
    let data = serde_json::json!({"target": "Mods", "mods": [
        {"installed": {"folder": "Mods/One"}}, {"installed": {"folder": null}}, {"installed": {"folder": "Mods/Two"}}]});
    assert_eq!(installed_folders(&data), [PathBuf::from("Mods"), PathBuf::from("Mods/One"), PathBuf::from("Mods/Two")]);
}

#[test]
fn a_folder_is_counted_all_the_way_down() {
    let folder = folder("count");
    fs::create_dir_all(folder.join("About")).unwrap();
    fs::write(folder.join("About").join("About.xml"), "<x/>").unwrap();
    fs::write(folder.join("one.dll"), "x").unwrap();
    let (count, newest) = files_of(&folder);
    assert_eq!(count, 2);
    assert!(newest.is_some());
    fs::remove_dir_all(&folder).unwrap();
    assert_eq!(files_of(&folder), (0, None));
}
