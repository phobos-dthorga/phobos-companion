use super::*;

fn folders(name: &str) -> (PathBuf, PathBuf) {
    let root = std::env::temp_dir().join(format!("companion-carried-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&root);
    let (carried, data) = (root.join("carried"), root.join("data"));
    fs::create_dir_all(carried.join("python/bin")).unwrap();
    fs::create_dir_all(&data).unwrap();
    fs::write(carried.join("python/bin/python3.14"), "a program").unwrap();
    fs::write(data.join("closing.json"), "{}").unwrap();
    (carried, data)
}

#[test]
fn each_builds_own_is_copied_once_to_the_same_place() {
    let (carried, data) = folders("once");
    fs::write(carried.join(BUILD), "0.255.0-abc\n").unwrap();
    let first = settle(&carried, &data).unwrap();
    assert_eq!(first, data.with_file_name("data-runtime").join("own"));
    assert_eq!(fs::read_to_string(first.join("python/bin/python3.14")).unwrap(), "a program");
    fs::write(first.join("mark"), "").unwrap();
    assert_eq!(settle(&carried, &data).unwrap(), first);
    assert!(first.join("mark").is_file(), "it is not copied again");

    fs::create_dir_all(data.with_file_name("data-runtime").join("new/python")).unwrap();
    fs::write(carried.join(BUILD), "0.256.0-def").unwrap();
    let second = settle(&carried, &data).unwrap();
    let left: Vec<_> =
        fs::read_dir(data.with_file_name("data-runtime")).unwrap().flatten().map(|one| one.path()).collect();
    assert_eq!(left, std::slice::from_ref(&second), "the older build's and a half-made one are gone");
    assert_eq!(second, first, "what a person copied into another program still names it");
    assert!(!second.join("mark").exists(), "and it is the new build's");
    assert_eq!(fs::read_to_string(second.join(BUILD)).unwrap(), "0.256.0-def");
    assert_eq!(fs::read_dir(&data).unwrap().count(), 1, "the data folder is as it was");
    fs::remove_dir_all(data.parent().unwrap()).unwrap();
}

#[test]
fn one_with_no_name_of_its_own_is_used_where_it_lies() {
    let (carried, data) = folders("nameless");
    for name in [None, Some(""), Some("../outside"), Some("a/b"), Some(".."), Some("a b")] {
        if let Some(name) = name {
            fs::write(carried.join(BUILD), name).unwrap();
        }
        assert_eq!(settle(&carried, &data).unwrap(), carried, "{name:?}");
    }
    assert!(!data.with_file_name("data-runtime").exists());
    fs::remove_dir_all(data.parent().unwrap()).unwrap();
}

#[cfg(unix)]
#[test]
fn a_link_stays_a_link_and_a_program_can_still_be_run() {
    use std::os::unix::fs::PermissionsExt;
    let (carried, data) = folders("links");
    fs::write(carried.join(BUILD), "one").unwrap();
    let program = carried.join("python/bin/python3.14");
    fs::set_permissions(&program, fs::Permissions::from_mode(0o755)).unwrap();
    std::os::unix::fs::symlink("python3.14", carried.join("python/bin/python3")).unwrap();
    let own = settle(&carried, &data).unwrap().join("python/bin");
    assert_eq!(fs::read_link(own.join("python3")).unwrap(), Path::new("python3.14"));
    assert_eq!(fs::metadata(own.join("python3")).unwrap().permissions().mode() & 0o777, 0o755);
    fs::remove_dir_all(data.parent().unwrap()).unwrap();
}
