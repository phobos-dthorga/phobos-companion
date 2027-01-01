use super::*;
use std::{env, fs};

fn folder(name: &str) -> PathBuf {
    let folder = env::temp_dir().join(format!("companion-notices-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&folder);
    fs::create_dir_all(&folder).unwrap();
    folder
}

fn told() -> Value {
    json!({"at": "t", "notices": [
        {"kind": "waits", "key": "waits:a"},
        {"kind": "question", "key": "question:b", "session": "0f-1", "facts": {"question": "Shall I?", "folder": "D:/mods"}},
        {"kind": "long", "key": "long:c"},
        {"kind": "drive", "key": "drive:D:low"},
        {"kind": "something-new", "key": "x"},
    ]})
}

fn keys(answer: &Value) -> Vec<&str> {
    answer["notices"].as_array().unwrap().iter().map(|one| one["key"].as_str().unwrap()).collect()
}

#[test]
fn a_kind_switched_off_and_one_put_away_are_not_shown() {
    let none = Map::new();
    let all = sifted(&told(), &[], &none, 1, 100);
    assert_eq!(
        keys(&all),
        ["waits:a", "question:b", "long:c"],
        "a drive has its own note, and an unknown kind no words"
    );
    assert_eq!(keys(&sifted(&told(), &["long".to_owned()], &none, 1, 100)), ["waits:a", "question:b"]);
    assert_eq!(keys(&sifted(&told(), &[], &none, SHOWS, 100)), ["question:b"]);
    let away = json!({"question:b": 100}).as_object().cloned().unwrap();
    let some = sifted(&told(), &[], &away, 1, 100 + AWAY_S - 1);
    assert_eq!((keys(&some), some["putAway"].as_u64()), (vec!["waits:a", "long:c"], Some(1)));
    assert_eq!(keys(&sifted(&told(), &[], &away, 1, 100 + AWAY_S)).len(), 3, "said again after two weeks");
}

#[test]
fn what_the_person_chose_is_kept_and_taken_back() {
    let data = folder("kept");
    assert_eq!(off(&data), Vec::<String>::new());
    assert_eq!(choose(&data, "long", false).unwrap(), ["long"]);
    not_now(&data, &["question:b".to_owned()]).unwrap();
    let (off_now, away) = kept(&data);
    assert_eq!((off_now.as_slice(), away.len()), (["long".to_owned()].as_slice(), 1));
    assert!(!fs::read_to_string(data.join(FILE)).unwrap().contains("Shall"));
    bring_back(&data).unwrap();
    assert_eq!((kept(&data).0.len(), kept(&data).1.len()), (1, 0), "a switch is no notice");
    assert_eq!(choose(&data, "long", true).unwrap(), Vec::<String>::new());
    assert!(choose(&data, "drive", false).is_err());
    for bad in [vec![], vec![String::new()], vec!["a\nb".to_owned()], vec!["x".repeat(MAX_KEY + 1)]] {
        assert!(not_now(&data, &bad).is_err());
    }
    fs::write(data.join(FILE), "{").unwrap();
    assert_eq!(off(&data), Vec::<String>::new());
    fs::remove_dir_all(data).unwrap();
}

#[test]
fn only_a_question_that_stands_opens_its_session() {
    assert_eq!(asker(&told(), "question:b").unwrap(), ("0f-1".to_owned(), PathBuf::from("D:/mods")));
    assert!(asker(&told(), "waits:a").unwrap_err().detail.contains("does not stand any more"));
    for (session, place) in [("--x", "D:/mods"), ("a&prompt=b", "D:/mods"), ("", "D:/mods")] {
        let odd =
            json!({"notices": [{"kind": "question", "key": "k", "session": session, "facts": {"folder": place}}]});
        assert!(asker(&odd, "k").is_err(), "{session}");
    }
    assert!(asker(&json!({"notices": [{"kind": "question", "key": "k", "session": "a1", "facts": {}}]}), "k").is_err());
}
