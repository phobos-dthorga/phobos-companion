//! A note by e-mail when something needs the person (0.246.0; `docs/notes-by-mail.md`, SQ37 to SQ47; phobos-rimworld's slice sq-s7.1): one
//! short mail from an account of the person's own, saying how many things wait at the PC and never what they are.
//!
//! - **Off until it is switched on** (`online::KINDS`, `note-by-mail`), and it goes to nobody but the address the person typed.
//! - **The password is kept in the system's own key store** (`ai_keys::Secrets`), never in a file, a log or an answer to the window.
//! - **Always locked on the way** (TLS): a server that offers no lock is refused, never written to in the open.
//! - **When one goes** is decided by [`due`], which knows no clock and no network: at most one an hour, only when more waits than the
//!   last look said, none while the person is at the PC, and none in the quiet hours.
//! - **How many wait is the kit's count** (`phone-summary needs`), the one a phone will be told too.

use crate::ai_keys::Secrets;
use crate::failure::Failure;
use crate::{prefs, time};
use lettre::message::Mailbox;
use lettre::transport::smtp::authentication::Credentials;
use lettre::{Message, SmtpTransport, Transport};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::time::Duration;

/// The kind's id in Settings → Going online.
pub const KIND: &str = "note-by-mail";
const FILE: &str = "note-by-mail.json";
const VERSION: u64 = 1;
/// The password's name in the key store.
const ACCOUNT: &str = "note-by-mail";
/// The fewest seconds between two notes, and before one that was refused is tried again.
const BETWEEN: u64 = 60 * 60;
/// Somebody who touched a key or the mouse this lately is at the PC (agent default).
const AT_THE_PC: u64 = 10 * 60;
const TIMEOUT: Duration = Duration::from_secs(20);
/// The port whose talk is locked from its first word; any other must lock before anything is said.
const LOCKED_PORT: u16 = 465;
const LONGEST: usize = 254;
/// Quiet hours until the person chooses, in minutes of the day: 10 pm to 8 am.
const QUIET: Quiet = Quiet { on: true, from: 22 * 60, until: 8 * 60 };
const DAY: u16 = 24 * 60;

/// A mail provider that still lets a program send with a password made for it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct Provider {
    pub id: &'static str,
    pub name: &'static str,
    pub server: &'static str,
    pub port: u16,
    /// Where such a password is made: opened on a press.
    pub page: &'static str,
}

pub const PROVIDERS: [Provider; 4] = [
    Provider {
        id: "gmail",
        name: "Gmail",
        server: "smtp.gmail.com",
        port: 465,
        page: "https://myaccount.google.com/apppasswords",
    },
    Provider {
        id: "icloud",
        name: "iCloud",
        server: "smtp.mail.me.com",
        port: 587,
        page: "https://support.apple.com/en-us/102654",
    },
    Provider {
        id: "yahoo",
        name: "Yahoo",
        server: "smtp.mail.yahoo.com",
        port: 465,
        page: "https://help.yahoo.com/kb/SLN15241.html",
    },
    Provider {
        id: "fastmail",
        name: "Fastmail",
        server: "smtp.fastmail.com",
        port: 465,
        page: "https://www.fastmail.com/help/articles/360058752854",
    },
];
/// Any other server, which the person names.
pub const ANOTHER: &str = "another";

/// The hours without a note, in minutes of the day; `from` after `until` goes over midnight.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Quiet {
    pub on: bool,
    pub from: u16,
    pub until: u16,
}

impl Quiet {
    fn sound(self) -> bool {
        self.from < DAY && self.until < DAY
    }

    /// Whether this minute of the day is one of them. The same time twice is no hours at all.
    pub fn at(self, minute: u16) -> bool {
        self.on
            && if self.from <= self.until {
                (self.from..self.until).contains(&minute)
            } else {
                minute >= self.from || minute < self.until
            }
    }
}

/// Who sends, through which server, and who receives.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Account {
    pub provider: String,
    pub server: String,
    pub port: u16,
    /// The name the server knows the person by; the address where they gave none.
    pub login: String,
    pub from: String,
    pub to: String,
}

/// A note that went, or one that was refused.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Went {
    /// Seconds since 1970.
    pub at: u64,
    pub count: u64,
}

/// Why a note did not go: a word the window has a sentence for, and the server's or the system's own words.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Refusal {
    pub at: u64,
    pub why: Why,
    pub detail: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Why {
    /// The name or the password.
    Login,
    /// The server offers no lock, or its proof of who it is does not hold.
    Lock,
    /// Nobody answered.
    Unreachable,
    /// The server answered, and would not take the mail.
    Refused,
    /// No password is kept.
    Password,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
struct Kept {
    version: u64,
    account: Option<Account>,
    quiet: Option<Quiet>,
    /// How many waited at the last note, or fewer since: a note goes only above it.
    told: u64,
    last: Option<Went>,
    refused: Option<Refusal>,
}

/// What Settings and Home are told. Never the password, only whether there is one.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub on: bool,
    pub providers: &'static [Provider],
    pub account: Option<Account>,
    pub password: bool,
    /// The key store's name; None where this computer has none, and then no note can be set up.
    pub store: Option<&'static str>,
    pub quiet: Quiet,
    pub last: Option<Went>,
    pub refused: Option<Refusal>,
}

fn file(data: &Path) -> PathBuf {
    data.join(FILE)
}

fn kept(data: &Path) -> Kept {
    // A file that can't be read is as if nothing was set up: no note goes.
    let read = prefs::read_json(&file(data)).ok().flatten();
    read.and_then(|value| serde_json::from_value::<Kept>(value).ok())
        .filter(|k| k.version == VERSION)
        .unwrap_or_default()
}

fn keep(data: &Path, kept: Kept) -> Result<(), Failure> {
    let value = serde_json::to_value(Kept { version: VERSION, ..kept }).map_err(|p| Failure::refused(p.to_string()))?;
    prefs::write_json(&file(data), &value)
}

pub fn status(data: &Path, secrets: &dyn Secrets) -> Status {
    let kept = kept(data);
    Status {
        on: crate::online::is_on(data, KIND),
        providers: &PROVIDERS,
        password: kept.account.is_some() && matches!(secrets.get(ACCOUNT), Ok(Some(_))),
        store: secrets.name(),
        quiet: kept.quiet.unwrap_or(QUIET),
        account: kept.account,
        last: kept.last,
        refused: kept.refused,
    }
}

// ---------------------------------------------------------------- setting it up

/// One address as it was typed.
fn address(text: &str) -> Result<Mailbox, Failure> {
    let text = text.trim();
    if text.len() > LONGEST || text.chars().any(|c| c.is_whitespace() || c.is_control() || "<>,;\"".contains(c)) {
        return Err(Failure::refused("that is not one e-mail address"));
    }
    text.parse().map_err(|_| Failure::refused(format!("\"{text}\" is not an e-mail address")))
}

/// What the person filled in, once it can be used: a provider's own server whatever the window sent, or the one they named.
pub fn checked(asked: &Account) -> Result<Account, Failure> {
    let (from, to) = (address(&asked.from)?.email.to_string(), address(&asked.to)?.email.to_string());
    let (server, port) = match PROVIDERS.iter().find(|one| one.id == asked.provider) {
        Some(provider) => (provider.server.to_owned(), provider.port),
        None if asked.provider == ANOTHER => {
            let server = asked.server.trim().to_ascii_lowercase();
            let plain = |c: char| c.is_ascii_alphanumeric() || c == '.' || c == '-';
            if server.is_empty() || server.len() > LONGEST || !server.contains('.') || !server.chars().all(plain) {
                return Err(Failure::refused("that is not a server's name, such as smtp.example.com"));
            }
            if asked.port == 0 {
                return Err(Failure::refused("a server's port is a number from 1 to 65535"));
            }
            (server, asked.port)
        }
        None => return Err(Failure::refused("that is not a mail provider this program knows")),
    };
    let login = asked.login.trim();
    if login.len() > LONGEST || login.chars().any(char::is_control) {
        return Err(Failure::refused("that is not a name to log in with"));
    }
    let login = if login.is_empty() || asked.provider != ANOTHER { from.clone() } else { login.to_owned() };
    Ok(Account { provider: asked.provider.clone(), server, port, login, from, to })
}

/// A password as it was typed. Google shows its own in four groups, whose spaces are no part of it.
fn password(provider: &str, typed: &str) -> Result<String, Failure> {
    let typed = typed.trim();
    let password = if provider == "gmail" { typed.split_whitespace().collect() } else { typed.to_owned() };
    if password.is_empty() || password.len() > 512 || password.chars().any(char::is_control) {
        return Err(Failure::refused("that is not a password"));
    }
    Ok(password)
}

/// Keeps who sends and who receives, and the password when one was typed. One for another account or server is never used again: it
/// is forgotten unless a new one came with the change.
pub fn set_up(data: &Path, asked: &Account, typed: Option<&str>, secrets: &dyn Secrets) -> Result<(), Failure> {
    let account = checked(asked)?;
    let before = kept(data);
    let same = before
        .account
        .as_ref()
        .is_some_and(|was| (&was.server, was.port, &was.login) == (&account.server, account.port, &account.login));
    if let Some(typed) = typed.filter(|typed| !typed.trim().is_empty()) {
        if secrets.name().is_none() {
            return Err(Failure::refused("this computer has no key store to keep the password in"));
        }
        secrets.set(ACCOUNT, &password(&account.provider, typed)?).map_err(Failure::refused)?;
    } else if !same {
        secrets.forget(ACCOUNT).map_err(Failure::refused)?;
    }
    keep(data, Kept { account: Some(account), refused: None, ..before })
}

pub fn choose_quiet(data: &Path, quiet: Quiet) -> Result<(), Failure> {
    if !quiet.sound() {
        return Err(Failure::refused("those are not times of a day"));
    }
    keep(data, Kept { quiet: Some(quiet), ..kept(data) })
}

/// Forgets the password and everything else but the quiet hours. The password first: were the rest to fail, it is gone all the same.
pub fn remove(data: &Path, secrets: &dyn Secrets) -> Result<(), Failure> {
    secrets.forget(ACCOUNT).map_err(Failure::refused)?;
    keep(data, Kept { quiet: kept(data).quiet, ..Kept::default() })
}

// ---------------------------------------------------------------- whether one goes

/// What the kit counted, and where the person is.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Needs {
    pub count: u64,
    pub away: bool,
    pub idle_seconds: Option<u64>,
    /// This PC's name, for the subject.
    pub pc: Option<String>,
}

impl Needs {
    /// From the kit's answer; None when it holds no count.
    pub fn of(answer: &Value) -> Option<Self> {
        let data = &answer["data"];
        Some(Self {
            count: data["count"].as_u64()?,
            away: data["away"].as_bool() == Some(true),
            idle_seconds: data["idleSeconds"].as_u64(),
            pc: data["pc"].as_str().filter(|name| !name.is_empty()).map(str::to_owned),
        })
    }

    /// Whether the person sees it for themselves. Where the system can't say, only their own word that they are away counts.
    fn at_the_pc(&self) -> bool {
        !self.away && self.idle_seconds.is_none_or(|idle| idle < AT_THE_PC)
    }
}

/// What one look comes to.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Verdict {
    Send,
    /// Nothing goes, and from now on this many count as told.
    Wait {
        told: u64,
    },
}

/// Whether a note goes now. `minute` is the minute of the person's day.
fn due(kept: &Kept, needs: &Needs, now: u64, minute: u16) -> Verdict {
    // What was dealt with no longer counts as told, so the next thing is news again.
    let told = kept.told.min(needs.count);
    let tried = kept.last.as_ref().map(|one| one.at).max(kept.refused.as_ref().map(|one| one.at));
    let soon = tried.is_some_and(|at| now.saturating_sub(at) < BETWEEN);
    let quiet = kept.quiet.unwrap_or(QUIET).at(minute);
    if needs.count > told && !soon && !quiet && !needs.at_the_pc() { Verdict::Send } else { Verdict::Wait { told } }
}

/// The mail: how many, and the time. The subject is always the same for a PC, so a mail program keeps them as one conversation.
pub fn words(needs: &Needs, minute: u16) -> (String, String) {
    let subject = match &needs.pc {
        Some(pc) => format!("Your PC {pc} needs you"),
        None => "Your PC needs you".to_owned(),
    };
    let things = match needs.count {
        0 => "Nothing needs you at your PC. This is a try.".to_owned(),
        1 => "1 thing needs you at your PC.".to_owned(),
        many => format!("{many} things need you at your PC."),
    };
    let (hour, part) = (minute / 60, if minute < DAY / 2 { "am" } else { "pm" });
    let hour = if hour % 12 == 0 { 12 } else { hour % 12 };
    let body = format!(
        "{things}\n\nCounted at {hour}:{:02} {part}. The Companion shows what they are, under What waits on you.\n",
        minute % 60
    );
    (subject, body)
}

/// Something that takes a mail to its server: the real one, or a test's.
pub trait Post {
    fn send(&self, account: &Account, password: &str, subject: &str, body: &str) -> Result<(), (Why, String)>;
}

/// The person's own mail server, locked from the first word or before anything is said.
pub struct Server;

impl Post for Server {
    fn send(&self, account: &Account, password: &str, subject: &str, body: &str) -> Result<(), (Why, String)> {
        let refused = |problem: String| (Why::Refused, problem);
        let mail = Message::builder()
            .from(account.from.parse().map_err(|_| refused("the address that sends is not one".to_owned()))?)
            .to(account.to.parse().map_err(|_| refused("the address that receives is not one".to_owned()))?)
            .subject(subject)
            .body(body.to_owned())
            .map_err(|problem| refused(problem.to_string()))?;
        let server = if account.port == LOCKED_PORT {
            SmtpTransport::relay(&account.server)
        } else {
            // Refuses a server that offers no lock.
            SmtpTransport::starttls_relay(&account.server)
        };
        let server = server
            .map_err(|problem| (Why::Lock, problem.to_string()))?
            .port(account.port)
            .timeout(Some(TIMEOUT))
            .credentials(Credentials::new(account.login.clone(), password.to_owned()))
            .build();
        server.send(&mail).map(drop).map_err(|problem| (why(&problem), problem.to_string()))
    }
}

/// The answers a server gives to a name and password it does not take.
const LOGIN_REFUSED: [u16; 4] = [530, 534, 535, 538];

fn why(problem: &lettre::transport::smtp::Error) -> Why {
    match problem.status().map(u16::from) {
        Some(code) if LOGIN_REFUSED.contains(&code) => Why::Login,
        Some(_) => Why::Refused,
        // STARTTLS that is not offered is told of as a client's problem, with no code.
        None if problem.is_tls() || problem.is_client() => Why::Lock,
        None => Why::Unreachable,
    }
}

/// Sends one now and keeps how it went.
fn send(
    data: &Path,
    needs: &Needs,
    now: u64,
    minute: u16,
    secrets: &dyn Secrets,
    post: &dyn Post,
) -> Result<(), Failure> {
    let before = kept(data);
    let account = before.account.clone().ok_or_else(|| Failure::refused("nobody is set up to send it"))?;
    let (subject, body) = words(needs, minute);
    let went = match secrets.get(ACCOUNT) {
        Ok(Some(password)) => post.send(&account, &password, &subject, &body),
        Ok(None) => Err((Why::Password, "no password is kept".to_owned())),
        Err(problem) => Err((Why::Password, problem)),
    };
    let after = match went {
        Ok(()) => Kept { told: needs.count, last: Some(Went { at: now, count: needs.count }), refused: None, ..before },
        Err((why, detail)) => Kept { refused: Some(Refusal { at: now, why, detail }), ..before },
    };
    keep(data, after)
}

/// Whether a look is worth taking: the kind is on, and somebody is set up to send.
pub fn ready(data: &Path) -> bool {
    crate::online::is_on(data, KIND) && kept(data).account.is_some()
}

/// One look: sends a note when one is due.
pub fn look(data: &Path, needs: &Needs, secrets: &dyn Secrets, post: &dyn Post) -> Result<(), Failure> {
    let (now, Some(minute)) = (time::now_unix(), time::minute_of_the_day()) else { return Ok(()) };
    let before = kept(data);
    match due(&before, needs, now, minute) {
        Verdict::Send => send(data, needs, now, minute, secrets, post),
        Verdict::Wait { told } if told != before.told => keep(data, Kept { told, ..before }),
        Verdict::Wait { .. } => Ok(()),
    }
}

/// **Send me one now**, on the person's press, whatever the hour and whoever is at the PC.
pub fn send_now(data: &Path, needs: &Needs, secrets: &dyn Secrets, post: &dyn Post) -> Result<(), Failure> {
    if !crate::online::is_on(data, KIND) {
        return Err(Failure::refused("A note by e-mail is switched off in Settings, Going online"));
    }
    send(data, needs, time::now_unix(), time::minute_of_the_day().unwrap_or_default(), secrets, post)
}

/// The page where a provider's password is made.
pub fn page_of(provider: &str) -> Option<&'static str> {
    PROVIDERS.iter().find(|one| one.id == provider).map(|one| one.page)
}

#[cfg(test)]
#[path = "tests/note_mail.rs"]
mod tests;
