//! What a plugin's job asks AI services for (0.142.0; `docs/plugin-abilities.md`; the owner's answer of 4 Dec 2026: "The Companion asks
//! the service for it."). **The plugin never sees a key and never calls a service**: its plan lists every request whole, the person is
//! shown all of it with a price worked out here, and after their yes it is asked, one at a time, before the plugin's program starts.
//!
//! 1. [`prepare`] settles who each request goes to and the most it can cost, and reads the pictures it goes by. What has no price on a
//!    service charged per use, a service that is switched off, or one without a key, is refused before there is anything to say yes to.
//! 2. At the yes it is prepared again, and must come out the same: nothing is asked for that was not shown.
//! 3. [`ask_all`] asks, and keeps each answer as a file **at once**, with what it cost on the job's record: an answer that was paid for
//!    is never thrown away because something later failed.
//!
//! **An answer is a stranger's words**: it is handed on as a file and acted on by nothing here.

use crate::ai::{self, Kind, Service};
use crate::ai_client::{self, Stop};
use crate::ai_keys::{self, SystemSecrets};
use crate::ai_make::{self, Internet, Picture, Trouble};
use crate::ai_makers::{self, Maker};
use crate::kit::Progress;
use crate::plugin_jobs::place;
use crate::plugin_plan::{GoBy, Request};
use crate::{checks, time};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::fmt::Debug;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;

/// The most the pictures one request goes by may hold together: their sending must fit every service.
const MAX_SENT: u64 = 20 * 1024 * 1024;
/// How long to wait before asking a busy service again.
const WAITS: [Duration; 2] = [Duration::from_secs(15), Duration::from_secs(60)];
const SLICE: Duration = Duration::from_millis(250);

// ---------------------------------------------------------------- who is asked, and what it can cost

/// What one answer costs the person.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "kebab-case")]
pub enum Price {
    /// The model runs on this computer.
    Free,
    /// It counts against a plan they have with a program they logged in to.
    Plan,
    /// At most this many millionths of a US dollar each time. `measured`: whether a real request was ever compared with the price.
    Most { each: u64, measured: bool },
}

impl Price {
    pub fn each(self) -> u64 {
        if let Price::Most { each, .. } = self { each } else { 0 }
    }
}

/// A picture a request goes by, as it was when it was looked at.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Seen {
    pub path: PathBuf,
    pub hash: String,
}

/// One request, settled: who it goes to, what it can cost, and the very pictures sent with it.
#[derive(Debug, Clone, PartialEq)]
pub struct Prepared {
    pub service: &'static Service,
    pub model: String,
    /// What makes it; none for words.
    pub maker: Option<&'static Maker>,
    pub price: Price,
    pub pictures: Vec<Seen>,
}

impl Prepared {
    /// What is asked, as a person knows it.
    pub fn with(&self) -> &str {
        self.maker.map_or(&self.model, |maker| &maker.name)
    }
}

/// One thing to ask once.
pub struct ToAsk<'a> {
    pub request: &'a Request,
    pub prepared: &'a Prepared,
    pub pictures: Vec<Picture>,
}

/// The tokens a service counted, read and written.
pub type Tokens = (Option<u64>, Option<u64>);

/// One answer, as a file to be. `cut`: words that reached the longest they might be.
#[derive(Debug, Clone, PartialEq)]
pub struct Got {
    pub bytes: Vec<u8>,
    pub ending: &'static str,
    pub cut: bool,
    pub spent: Option<u64>,
    pub tokens: Tokens,
}

/// The AI services as a job needs them, so its tests ask nobody and spend nothing.
pub trait Services: Debug + Send + Sync {
    /// The service and model the person chose for words, when they can be asked now.
    fn chosen(&self) -> Result<(&'static Service, String), String>;
    /// Whether a service may be asked now: going online to AI services is on, and there is a key.
    fn may(&self, service: &'static Service) -> Result<(), String>;
    fn ask(&self, asked: &ToAsk) -> Result<Got, Trouble>;
    /// Counts one answer on the person's month.
    fn count(&self, asked: &ToAsk, plugin: &str, tokens: Tokens, spent: u64);
    /// What AI services charged this month so far, in millionths of a US dollar.
    fn month(&self) -> u64;
    fn rest(&self, time: Duration) {
        std::thread::sleep(time);
    }
}

/// The person's own services, with their own keys.
#[derive(Debug)]
pub struct Real {
    pub data: PathBuf,
}

fn key(service: &Service) -> Option<String> {
    ai_keys::find(service, &ai::environment, &SystemSecrets).0
}

impl Services for Real {
    fn chosen(&self) -> Result<(&'static Service, String), String> {
        ai::ready(&self.data).map(|ready| (ready.service, ready.model)).map_err(|failure| failure.detail)
    }

    fn may(&self, service: &'static Service) -> Result<(), String> {
        ai::allowed(&self.data, service, key(service).as_deref()).map_err(|failure| failure.detail)
    }

    fn ask(&self, asked: &ToAsk) -> Result<Got, Trouble> {
        let service = asked.prepared.service;
        let key = key(service);
        ai::allowed(&self.data, service, key.as_deref())
            .map_err(|failure| Trouble { over: true, ..Trouble::new(failure.detail) })?;
        match (asked.prepared.maker, asked.request.wanted()) {
            (Some(maker), Some((_, wanted))) => {
                let key = key.unwrap_or_default();
                let made = ai_make::make(&Internet, service, &key, maker, &wanted, &asked.pictures)?;
                Ok(Got { bytes: made.bytes, ending: made.ending, cut: false, spent: made.spent, tokens: (None, None) })
            }
            _ => words(asked, key.as_deref()),
        }
    }

    fn count(&self, asked: &ToAsk, plugin: &str, tokens: Tokens, spent: u64) {
        let Prepared { service, model, .. } = asked.prepared;
        let what = format!("plugin:{plugin}");
        // The record of the job holds it too, so a count that can't be written loses nothing but the month's sum.
        let _ = ai::record_usage(&self.data, &service.id, model, &what, tokens.0, tokens.1, Some(spent));
    }

    fn month(&self) -> u64 {
        ai::month_of(&self.data, &time::now_utc()[..7]).spent
    }
}

fn words(asked: &ToAsk, key: Option<&str>) -> Result<Got, Trouble> {
    let Request::Words { instruction, prompt, most_tokens, .. } = asked.request else {
        return Err(Trouble::new("it asks for no words"));
    };
    let Prepared { service, model, .. } = asked.prepared;
    let answer = ai_client::ask(
        &ai_client::Request {
            service,
            key,
            model,
            system: instruction.as_deref().unwrap_or_default(),
            messages: &ai_client::first_messages(prompt),
            tools: &[],
            max_tokens: *most_tokens,
            held: true,
        },
        &mut |_| {},
    );
    answered(service, model, answer)
}

/// What an answer in words comes to: a file, or why there is none and whether it cost something all the same.
fn answered(service: &Service, model: &str, answer: ai_client::Answer) -> Result<Got, Trouble> {
    let tokens = (answer.input_tokens, answer.output_tokens);
    let charged = |text: &str| Trouble { charged: true, ..Trouble::new(text) };
    match (answer.stop, answer.status) {
        (Stop::Failed, Some(status)) => Err(Trouble::of(status, answer.problem.unwrap_or_default())),
        (Stop::Failed, None) => Err(charged(answer.problem.as_deref().unwrap_or("the service did not answer"))),
        (Stop::Refused, _) => Err(charged("the service declined to answer it")),
        _ if answer.text.trim().is_empty() => {
            Err(charged("it used up the longest answer it might give before it said anything; it needs more tokens"))
        }
        (stop, _) => Ok(Got {
            bytes: answer.text.into_bytes(),
            ending: "txt",
            cut: stop == Stop::Cut,
            spent: ai_makers::spent(&service.id, model, tokens.0, tokens.1),
            tokens,
        }),
    }
}

// ---------------------------------------------------------------- settling a plan's requests

/// Where the pictures a request goes by may be.
pub struct Places<'a> {
    pub repository: &'a dyn Fn(&str) -> Result<PathBuf, String>,
    /// The plugin's own folder.
    pub own: PathBuf,
}

/// Settles each request: who it goes to, the most it can cost, and its pictures; or why one can't be asked, in words.
pub fn prepare(services: &dyn Services, requests: &[Request], places: &Places) -> Result<Vec<Prepared>, String> {
    requests
        .iter()
        .map(|request| settle(services, request, places).map_err(|why| format!("its request {}: {why}", request.id())))
        .collect()
}

fn settle(services: &dyn Services, request: &Request, places: &Places) -> Result<Prepared, String> {
    let Some((with, wanted)) = request.wanted() else { return settle_words(services, request) };
    let maker = ai_makers::maker(with)?;
    let each = maker.most(&wanted)?;
    let service = ai::service(&maker.service).map_err(|failure| failure.detail)?;
    services.may(service)?;
    let (mut pictures, mut sent) = (Vec::new(), 0);
    for picture in request.go_by() {
        let (seen, bytes) = look(picture, places)?;
        sent += bytes.len() as u64;
        pictures.push(seen);
    }
    if sent > MAX_SENT {
        return Err(format!("its pictures come to more than {} MB", MAX_SENT / 1024 / 1024));
    }
    let price = Price::Most { each, measured: maker.measured };
    Ok(Prepared { service, model: maker.model.clone(), maker: Some(maker), price, pictures })
}

fn settle_words(services: &dyn Services, request: &Request) -> Result<Prepared, String> {
    let Request::Words { instruction, prompt, most_tokens, .. } = request else {
        return Err("nothing makes that".into());
    };
    let (service, model) = services.chosen()?;
    let price = match service.kind() {
        Kind::Local => Price::Free,
        Kind::Program if ai::login_of(&service.id).is_some_and(|login| login.how == ai::LoginHow::Key) => {
            return Err(format!(
                "{} is logged in with a key, which charges for each question, and nothing holds it to a price. Choose \
                 another service in Settings, AI, or log in to it with a plan",
                service.name
            ));
        }
        Kind::Program => Price::Plan,
        Kind::Key | Kind::Makes => {
            let price = ai_makers::word_price(&service.id, &model).ok_or_else(|| {
                format!(
                    "the Companion doesn't know what {model} costs, so it can't show you a price. Choose another model in \
                     Settings, AI, or one that runs on this computer"
                )
            })?;
            let asked = prompt.len() + instruction.as_ref().map_or(0, String::len);
            Price::Most { each: price.most(asked, *most_tokens), measured: true }
        }
    };
    Ok(Prepared { service, model, maker: None, price, pictures: Vec::new() })
}

/// One picture as it is now, and what it holds.
pub fn look(picture: &GoBy, places: &Places) -> Result<(Seen, Vec<u8>), String> {
    let root = match picture {
        GoBy::Own(_) => places.own.clone(),
        GoBy::Repository(file) => (places.repository)(&file.repository)?,
    };
    let named = |why: String| format!("{}: {why}", picture.path());
    let path = place(&root, picture.path()).map_err(named)?;
    let bytes = whole(&path).map_err(named)?;
    Ok((Seen { path, hash: crate::plugin_file::sha256(&bytes) }, bytes))
}

fn whole(path: &Path) -> Result<Vec<u8>, String> {
    let size = fs::metadata(path).map_err(|problem| problem.to_string())?.len();
    if size > MAX_SENT {
        return Err(format!("it is larger than {} MB", MAX_SENT / 1024 / 1024));
    }
    let bytes = fs::read(path).map_err(|problem| problem.to_string())?;
    match ai_make::picture_ending(&bytes) {
        Some(_) => Ok(bytes),
        None => Err("it is no PNG, JPEG or WebP picture".into()),
    }
}

// ---------------------------------------------------------------- asking

/// How one request came out, for the job's record.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Came {
    pub id: String,
    /// The service's name.
    pub service: String,
    /// The model or the maker, by its name.
    pub with: String,
    pub tries: u32,
    /// How many answers came.
    #[serde(default)]
    pub got: u32,
    /// The most they could cost together, in millionths of a US dollar.
    #[serde(default)]
    pub most: u64,
    /// What they cost, or the most they could where the service didn't say.
    #[serde(default)]
    pub spent: u64,
    /// Why the last one that didn't come did not.
    #[serde(default)]
    pub trouble: Option<String>,
}

/// How each request stands before any is asked.
pub fn waiting(requests: &[Request], prepared: &[Prepared]) -> Vec<Came> {
    let one = |(request, prepared): (&Request, &Prepared)| Came {
        id: request.id().to_owned(),
        service: prepared.service.name.clone(),
        with: prepared.with().to_owned(),
        tries: request.tries(),
        got: 0,
        most: prepared.price.each() * u64::from(request.tries()),
        spent: 0,
        trouble: None,
    };
    requests.iter().zip(prepared).map(one).collect()
}

/// Everything one job asks, and who hears of it.
pub struct Round<'a> {
    pub services: &'a dyn Services,
    /// The plugin, by its id.
    pub plugin: &'a str,
    pub requests: &'a [Request],
    pub prepared: &'a [Prepared],
    /// Where the answers are kept.
    pub folder: &'a Path,
    /// Whether the person stopped it. What is being asked is waited for, so it isn't paid for and lost.
    pub ended: &'a dyn Fn() -> bool,
    pub hear: &'a dyn Fn(Progress),
    /// Hears how every request stands after each answer, and what the plugin's program is to be told so far, so both are kept at once.
    pub note: &'a dyn Fn(&[Came], &[Value]),
}

/// Asks everything, one at a time, and gives what the plugin's program is told of each: its file, or why there is none.
pub fn ask_all(round: &Round) -> Result<Vec<Value>, String> {
    let mut came = waiting(round.requests, round.prepared);
    let total = came.iter().map(|one| u64::from(one.tries)).sum();
    // Services that can't be asked anything more, with why.
    let mut over: BTreeMap<&str, String> = BTreeMap::new();
    let (mut told, mut step) = (Vec::new(), 0);
    for (which, (request, prepared)) in round.requests.iter().zip(round.prepared).enumerate() {
        let service = prepared.service;
        for attempt in 1..=request.tries() {
            if (round.ended)() {
                return Err("it was stopped".into());
            }
            step += 1;
            (round.hear)(Progress {
                label: Some(format!("Asking {}: {}", service.name, request.id())),
                step: Some(step),
                of: Some(total),
                ..Progress::default()
            });
            let answer = match over.get(service.id.as_str()) {
                Some(why) => Err(Trouble::new(why.clone())),
                None => ask_once(round, request, prepared),
            };
            let mut of_it = json!({"id": request.id(), "try": attempt});
            let came_of = &mut came[which];
            match answer {
                Ok((got, spent)) => {
                    came_of.spent += spent;
                    let kept = keep(round.folder, request.id(), attempt, &got);
                    match &kept {
                        Ok(_) => came_of.got += 1,
                        Err(why) => came_of.trouble = Some(why.clone()),
                    }
                    // With nowhere to keep what is paid for, nothing more is asked for.
                    let path = kept.map_err(|why| {
                        (round.note)(&came, &told);
                        format!("an answer could not be kept: {why}")
                    })?;
                    of_it["path"] = json!(path);
                    if got.ending == "txt" {
                        of_it["text"] = json!(String::from_utf8_lossy(&got.bytes));
                        of_it["cut"] = json!(got.cut);
                    }
                }
                Err(trouble) => {
                    let words = checks::one_line(&trouble.words);
                    if trouble.charged {
                        came_of.spent += prepared.price.each();
                    }
                    came_of.trouble = Some(words.clone());
                    if trouble.over {
                        over.insert(&service.id, words.clone());
                    }
                    of_it["problem"] = json!(words);
                }
            }
            told.push(of_it);
            (round.note)(&came, &told);
        }
    }
    if came.iter().all(|one| one.got == 0) {
        let why = came.iter().rev().find_map(|one| one.trouble.clone()).unwrap_or_default();
        return Err(format!("no answer came, so the job itself was not started: {why}"));
    }
    Ok(told)
}

/// Asks once, and again after a while when the service is busy. What it cost is counted whatever comes of it.
fn ask_once(round: &Round, request: &Request, prepared: &Prepared) -> Result<(Got, u64), Trouble> {
    let mut pictures = Vec::new();
    for seen in &prepared.pictures {
        let name = seen.path.file_name().unwrap_or_default().to_string_lossy().into_owned();
        let bytes = whole(&seen.path).map_err(|why| Trouble::new(format!("{name}: {why}")))?;
        if crate::plugin_file::sha256(&bytes) != seen.hash {
            return Err(Trouble::new(format!("{name} changed since the plan was made, so it was not sent")));
        }
        pictures.push(Picture { name, bytes });
    }
    let asked = ToAsk { request, prepared, pictures };
    let most = prepared.price.each();
    let mut waits = WAITS.into_iter();
    loop {
        let trouble = match round.services.ask(&asked) {
            Ok(got) => {
                let spent = if most == 0 { 0 } else { got.spent.unwrap_or(most) };
                round.services.count(&asked, round.plugin, got.tokens, spent);
                return Ok((got, spent));
            }
            Err(trouble) => trouble,
        };
        let wait = if trouble.again { waits.next() } else { None };
        let Some(wait) = wait else {
            if trouble.charged {
                round.services.count(&asked, round.plugin, (None, None), most);
            }
            return Err(trouble);
        };
        let mut rested = Duration::ZERO;
        while rested < wait {
            if (round.ended)() {
                return Err(trouble);
            }
            round.services.rest(SLICE);
            rested += SLICE;
        }
    }
}

fn keep(folder: &Path, id: &str, attempt: u32, got: &Got) -> Result<PathBuf, String> {
    let file = folder.join(format!("{id}-{attempt}.{}", got.ending));
    let kept = fs::create_dir_all(folder).and_then(|()| fs::write(&file, &got.bytes));
    kept.map(|()| file).map_err(|problem| problem.to_string())
}

#[cfg(test)]
#[path = "tests/plugin_requests.rs"]
pub(crate) mod tests;
