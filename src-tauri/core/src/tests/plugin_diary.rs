use super::*;
use crate::plugin_store::tests::scratch;
use std::fs;

fn at(time: u64, plugin: &str, what: What, detail: Option<&str>) -> Entry {
    Entry { time, ..Entry::now(plugin, plugin, "1.0.0", what, detail.map(str::to_owned)) }
}

#[test]
fn the_same_work_again_is_one_line_even_between_two_plugins() {
    let folder = scratch();
    for entry in [
        at(1, "a", What::Installed, None),
        at(2, "a", What::Worked, None),
        at(3, "b", What::Worked, None),
        at(4, "a", What::Worked, None),
        at(5, "a", What::Failed, Some("no")),
        at(6, "a", What::Failed, Some("no")),
        at(7, "a", What::Failed, Some("other")),
        at(8, "a", What::Off, None),
        at(9, "a", What::Off, None),
    ] {
        write(&folder, entry);
    }
    let shown: Vec<(u64, u32, Option<u64>)> = all(&folder).iter().map(|e| (e.time, e.times, e.since)).collect();
    assert_eq!(
        shown,
        [(9, 1, None), (8, 1, None), (7, 1, None), (6, 2, Some(5)), (4, 2, Some(2)), (3, 1, None), (1, 1, None)]
    );
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn only_the_newest_are_remembered_and_one_that_cannot_be_read_begins_anew() {
    let folder = scratch();
    for time in 0..(MOST as u64 + 5) {
        write(&folder, at(time, "a", What::On, None));
    }
    let entries = all(&folder);
    assert_eq!((entries.len(), entries[0].time), (MOST, MOST as u64 + 4));
    fs::write(folder.join(FILE), "{").unwrap();
    assert!(all(&folder).is_empty());
    write(&folder, at(1, "a", What::On, None));
    assert_eq!(all(&folder).len(), 1);
    fs::remove_dir_all(&folder).unwrap();
}
