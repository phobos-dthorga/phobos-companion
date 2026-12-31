//! What a sudden end leaves of the half-written words (0.248.0; phobos-rimworld's slice sp-s9), with real processes: a program that types
//! and moves about is ended by the system in the middle of it, again and again, with nothing told to it, and each time everything is read
//! back. The end of a process is as near to a power cut as a test can come: what the disk itself holds back at a cut is kept out by
//! `prefs::write_json`, which has each file on the disk before it takes the old one's place.

use companion_core::unfinished::{HERE, Item, Keeper};
use serde_json::json;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

const TYPES_IN: &str = "COMPANION_POWER_CUT_FOLDER";
const ROUNDS: u32 = 12;
/// Long enough that a torn file would show.
const LONG: usize = 60_000;

fn item(count: u64) -> Item {
    // Each says its own number at both ends, so half of one and half of another would show.
    let text = format!("{count} {} {count}", "words ".repeat(LONG / 6));
    Item {
        address: "dthorga://publish/game".into(),
        about: "A page".into(),
        begins: count.to_string(),
        content: json!({"text": text}),
    }
}

/// Not a check by itself: the program that is ended. It types into two things and moves about until then.
#[test]
fn types_until_it_is_ended() {
    let Some(data) = std::env::var_os(TYPES_IN).map(PathBuf::from) else { return };
    let began = Instant::now();
    HERE.open(&data);
    HERE.settled();
    let mut count = 0;
    // An end of its own, should nobody end it.
    while began.elapsed() < Duration::from_secs(60) {
        count += 1;
        HERE.item("page", Some(item(count))).unwrap();
        HERE.item("other", Some(item(count))).unwrap();
        HERE.at(&format!("dthorga://logs/game?signature={count}")).unwrap();
        HERE.write();
        fs::write(data.join("typed"), count.to_string()).unwrap();
    }
}

fn typed(data: &Path) -> u64 {
    fs::read_to_string(data.join("typed")).ok().and_then(|text| text.parse().ok()).unwrap_or(0)
}

#[test]
fn a_program_ended_while_it_writes_leaves_every_thing_whole() {
    let data = std::env::temp_dir().join(format!("companion-power-cut-{}", std::process::id()));
    let _ = fs::remove_dir_all(&data);
    fs::create_dir_all(&data).unwrap();
    for round in 0..ROUNDS {
        let _ = fs::remove_file(data.join("typed"));
        let mut program = Command::new(std::env::current_exe().unwrap())
            .args(["types_until_it_is_ended", "--exact", "--nocapture"])
            .env(TYPES_IN, &data)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .unwrap();
        let began = Instant::now();
        while typed(&data) < 3 {
            assert!(began.elapsed() < Duration::from_secs(30), "it never typed");
            std::thread::sleep(Duration::from_millis(5));
        }
        // Another moment of its writing each time.
        std::thread::sleep(Duration::from_millis(u64::from(round) * 7));
        program.kill().unwrap();
        program.wait().unwrap();
        let last = typed(&data);

        let opened = Keeper::new().open(&data);
        assert_eq!(opened.unread, 0, "round {round}");
        assert_eq!(opened.items.len(), 2, "round {round}");
        for kept in &opened.items {
            let count: u64 = kept.item.begins.parse().unwrap();
            assert!(kept.item == item(count), "round {round}: {} is not whole", kept.key);
            assert!(count >= last, "round {round}: {count} is older than the {last} already written");
        }
        assert!(opened.suddenly, "round {round}");
        let place = opened.place.unwrap();
        let count: u64 = place.rsplit('=').next().unwrap().parse().unwrap();
        assert!(count >= last, "round {round}");
    }
    fs::remove_dir_all(&data).unwrap();
}
