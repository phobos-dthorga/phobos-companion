use super::*;
use std::cell::RefCell;
use std::collections::BTreeMap;

/// A key store of the test's own.
#[derive(Default)]
struct Kept1(RefCell<BTreeMap<String, String>>);

impl Secrets for Kept1 {
    fn get(&self, account: &str) -> Result<Option<String>, String> {
        Ok(self.0.borrow().get(account).cloned())
    }
    fn set(&self, account: &str, secret: &str) -> Result<(), String> {
        self.0.borrow_mut().insert(account.to_owned(), secret.to_owned());
        Ok(())
    }
    fn forget(&self, account: &str) -> Result<(), String> {
        self.0.borrow_mut().remove(account);
        Ok(())
    }
    fn name(&self) -> Option<&'static str> {
        Some("the test's store")
    }
}

/// A mail server of the test's own: what it was given, and what it answers.
#[derive(Default)]
struct Heard {
    mails: RefCell<Vec<(String, String, String)>>,
    refuses: Option<(Why, String)>,
}

impl Post for Heard {
    fn send(&self, account: &Account, password: &str, subject: &str, body: &str) -> Result<(), (Why, String)> {
        assert!(!account.to.is_empty());
        self.mails.borrow_mut().push((password.to_owned(), subject.to_owned(), body.to_owned()));
        self.refuses.clone().map_or(Ok(()), Err)
    }
}

fn folder(name: &str) -> PathBuf {
    let folder = std::env::temp_dir().join(format!("companion-note-mail-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(&folder).unwrap();
    folder
}

fn gmail() -> Account {
    Account {
        provider: "gmail".into(),
        server: "elsewhere.example".into(),
        port: 25,
        login: String::new(),
        from: " notes@example.com ".into(),
        to: "me@example.com".into(),
    }
}

fn needs(count: u64) -> Needs {
    Needs { count, away: false, idle_seconds: Some(AT_THE_PC), pc: Some("Eyrie".into()) }
}

const NOON: u16 = 12 * 60;

#[test]
fn it_starts_off_and_names_whom_it_contacts() {
    let kind = crate::online::KINDS.iter().find(|kind| kind.id == KIND).unwrap();
    assert!(!kind.starts_on, "the owner's go is for one that is off until it is switched on");
}

#[test]
fn a_provider_has_its_own_server_and_another_names_one() {
    let account = checked(&gmail()).unwrap();
    assert_eq!((account.server.as_str(), account.port), ("smtp.gmail.com", 465), "never one the window sent");
    assert_eq!((account.login.as_str(), account.from.as_str()), ("notes@example.com", "notes@example.com"));
    let another = |server: &str, port: u16| Account {
        provider: ANOTHER.into(),
        server: server.into(),
        port,
        login: "me".into(),
        ..gmail()
    };
    let account = checked(&another("SMTP.Example.com", 587)).unwrap();
    assert_eq!((account.server.as_str(), account.login.as_str()), ("smtp.example.com", "me"));
    for bad in ["", "localhost", "a b.example", "smtp.example.com/x"] {
        assert!(checked(&another(bad, 587)).is_err(), "{bad:?}");
    }
    assert!(checked(&another("smtp.example.com", 0)).is_err());
    for bad in ["", "me", "me@example.com, you@example.com", "Me <me@example.com>", "me@example.com\nBcc: x@y.z"] {
        assert!(checked(&Account { to: bad.into(), ..gmail() }).is_err(), "{bad:?}");
    }
    assert!(checked(&Account { provider: "outlook".into(), ..gmail() }).is_err());
}

#[test]
fn the_password_is_only_in_the_key_store_and_goes_with_its_account() {
    let (data, secrets) = (folder("password"), Kept1::default());
    set_up(&data, &gmail(), Some("abcd efgh ijkl mnop"), &secrets).unwrap();
    assert_eq!(secrets.get(ACCOUNT).unwrap().as_deref(), Some("abcdefghijklmnop"), "as Google shows it, joined");
    let written = std::fs::read_to_string(file(&data)).unwrap();
    assert!(!written.contains("efgh"));
    let shown = serde_json::to_string(&status(&data, &secrets)).unwrap();
    assert!(shown.contains("\"password\":true") && !shown.contains("efgh"));
    set_up(&data, &Account { to: "other@example.com".into(), ..gmail() }, None, &secrets).unwrap();
    assert!(status(&data, &secrets).password, "who receives says nothing of the password");
    set_up(&data, &Account { from: "new@example.com".into(), ..gmail() }, None, &secrets).unwrap();
    assert!(!status(&data, &secrets).password, "another account never sends with the last one's");
    set_up(&data, &gmail(), Some("again"), &secrets).unwrap();
    choose_quiet(&data, Quiet { on: false, from: 0, until: 0 }).unwrap();
    remove(&data, &secrets).unwrap();
    let after = status(&data, &secrets);
    assert_eq!((after.account, after.password, after.quiet.on), (None, false, false));
    assert_eq!(secrets.get(ACCOUNT).unwrap(), None);
    std::fs::remove_dir_all(&data).unwrap();
}

#[test]
fn one_goes_only_for_more_than_was_told_an_hour_apart_and_away_from_the_pc() {
    let now = 100_000;
    let nothing = Kept::default();
    assert_eq!(due(&nothing, &needs(2), now, NOON), Verdict::Send);
    assert_eq!(due(&nothing, &needs(0), now, NOON), Verdict::Wait { told: 0 });
    let told = Kept { told: 2, last: Some(Went { at: now, count: 2 }), ..Kept::default() };
    let later = now + BETWEEN;
    assert_eq!(due(&told, &needs(2), later, NOON), Verdict::Wait { told: 2 }, "no more than was told");
    assert_eq!(due(&told, &needs(3), now + BETWEEN - 1, NOON), Verdict::Wait { told: 2 }, "within the hour");
    assert_eq!(due(&told, &needs(3), later, NOON), Verdict::Send);
    assert_eq!(due(&told, &needs(1), later, NOON), Verdict::Wait { told: 1 }, "what was dealt with counts no longer");
    let refused =
        Kept { refused: Some(Refusal { at: now, why: Why::Login, detail: String::new() }), ..Kept::default() };
    assert_eq!(due(&refused, &needs(2), now + 60, NOON), Verdict::Wait { told: 0 }, "never in a loop");
    assert_eq!(due(&refused, &needs(2), later, NOON), Verdict::Send, "and again an hour on");
    assert_eq!(due(&nothing, &needs(2), now, 23 * 60), Verdict::Wait { told: 0 }, "quiet hours start at 10 pm");
    let here = Needs { idle_seconds: Some(AT_THE_PC - 1), ..needs(2) };
    assert_eq!(due(&nothing, &here, now, NOON), Verdict::Wait { told: 0 }, "the person is at the PC");
    assert_eq!(due(&nothing, &Needs { away: true, ..here }, now, NOON), Verdict::Send, "they said they are away");
    let unknown = Needs { idle_seconds: None, ..needs(2) };
    assert_eq!(due(&nothing, &unknown, now, NOON), Verdict::Wait { told: 0 }, "a guess sends nothing");
}

#[test]
fn quiet_hours_go_over_midnight() {
    assert!(QUIET.at(22 * 60) && QUIET.at(0) && QUIET.at(8 * 60 - 1));
    assert!(!QUIET.at(8 * 60) && !QUIET.at(22 * 60 - 1));
    let midday = Quiet { on: true, from: 60, until: 120 };
    assert!(midday.at(60) && !midday.at(120));
    assert!(!Quiet { on: false, ..midday }.at(60));
    assert!(!Quiet { on: true, from: 60, until: 60 }.at(60));
}

#[test]
fn a_mail_says_how_many_and_when_and_nothing_else() {
    let (subject, body) = words(&needs(3), 14 * 60 + 10);
    assert_eq!(subject, "Your PC Eyrie needs you");
    assert!(body.starts_with("3 things need you at your PC.") && body.contains("2:10 pm"));
    assert_eq!(words(&needs(1), NOON).0, subject, "the same subject each time");
    assert!(words(&needs(1), 0).1.contains("12:00 am"));
}

#[test]
fn a_note_that_goes_and_one_refused_are_both_kept() {
    let (data, secrets, post) = (folder("sent"), Kept1::default(), Heard::default());
    set_up(&data, &gmail(), Some("secret"), &secrets).unwrap();
    assert!(send_now(&data, &needs(3), &secrets, &post).is_err(), "off means off, even on a press");
    crate::online::choose(&data, KIND, true).unwrap();
    send_now(&data, &needs(3), &secrets, &post).unwrap();
    let after = status(&data, &secrets);
    assert_eq!(after.last.unwrap().count, 3);
    assert_eq!(post.mails.borrow().len(), 1);
    let refuses = Heard { refuses: Some((Why::Login, "535 no".into())), ..Heard::default() };
    send_now(&data, &needs(4), &secrets, &refuses).unwrap();
    let after = status(&data, &secrets);
    assert_eq!((after.refused.unwrap().why, after.last.unwrap().count), (Why::Login, 3));
    secrets.forget(ACCOUNT).unwrap();
    send_now(&data, &needs(4), &secrets, &post).unwrap();
    assert_eq!(status(&data, &secrets).refused.unwrap().why, Why::Password);
    assert_eq!(post.mails.borrow().len(), 1, "nothing is sent without one");
    std::fs::remove_dir_all(&data).unwrap();
}

#[test]
fn a_server_with_no_lock_and_one_that_is_not_there_are_told_apart() {
    use std::io::{BufRead, BufReader, Write};
    // A server that speaks in the open and offers no lock: nothing of the mail or the password may reach it.
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port();
    let served = std::thread::spawn(move || {
        let (mut stream, _) = listener.accept().unwrap();
        stream.write_all(b"220 open\r\n").unwrap();
        let mut said = Vec::new();
        for line in BufReader::new(stream.try_clone().unwrap()).lines().map_while(Result::ok) {
            let first = line.split(' ').next().unwrap_or_default().to_uppercase();
            let answer: &[u8] = if first == "EHLO" { b"250 open\r\n" } else { b"221 bye\r\n" };
            let _ = stream.write_all(answer);
            said.push(line);
        }
        said.join("\n")
    });
    let account = Account { server: "127.0.0.1".into(), port, ..checked(&gmail()).unwrap() };
    let (why, _) = Server.send(&account, "a-password", "s", "b").unwrap_err();
    assert_eq!(why, Why::Lock);
    let said = served.join().unwrap();
    assert!(!said.contains("AUTH") && !said.contains("MAIL"), "{said}");
    let (why, _) = Server.send(&account, "a-password", "s", "b").unwrap_err();
    assert_eq!(why, Why::Unreachable, "nobody listens there now");
}
