use super::*;
use std::time::SystemTime;

#[test]
fn each_version_keeps_its_own_compiled_files() {
    let (one, two) = (compiled_in(Path::new("cache"), "1.0.0"), compiled_in(Path::new("cache"), "1.0.1"));
    assert_ne!(one, two);
    assert_eq!(one.parent(), two.parent());
    assert_eq!(one.parent().unwrap().file_name().unwrap(), FOLDER);
}

#[test]
fn a_folder_in_use_says_so_by_its_time_and_keeps_nothing_for_it() {
    let folder = env::temp_dir().join(format!("companion-compiled-{}", std::process::id()));
    in_use(&folder);
    let first = fs::metadata(&folder).unwrap().modified().unwrap();
    thread::sleep(Duration::from_millis(50));
    in_use(&folder);
    let again = fs::metadata(&folder).unwrap().modified().unwrap();
    assert!(again > first && again <= SystemTime::now());
    assert_eq!(fs::read_dir(&folder).unwrap().count(), 0);
    fs::remove_dir_all(&folder).unwrap();
}
