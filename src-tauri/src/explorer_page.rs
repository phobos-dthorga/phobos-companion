//! The Explorer (owner's choice, 20 Nov 2026: "one explorer, two sources"; `docs/debugging.md`, layer 1): a look inside the running
//! game from a snapshot of its memory. Only the running game is built; reading saves comes with the save explorer.
//!
//! The game's tools hold the snapshot: the kit command whose `look-serve` carries the manifest's `look-inside` surface, started as
//! a long-lived child that answers one JSON request a line (`companion_core::serve`). The host names no game, and a game whose
//! tools have no such report is told so in words.
//!
//! What may run, checked again at every start: the command only while the manifest still calls it `runs`, only on the person's
//! press and confirmation in the window, never by itself. It only reads: a snapshot pauses the game for about half a second and
//! changes nothing in it. Every request the window sends is checked here and rebuilt from its checked parts before the child sees
//! it. **One snapshot is held at a time**, and it is let go after ten minutes at most (owner's choice), on Let it go, when the
//! page closes, and when the program closes. Addresses are good only within one snapshot, so every request names the snapshot it
//! belongs to, and one for a snapshot let go is answered "gone".
//!
//! **The checks with the game frozen** (0.102.0; the owner, 27 Nov 2026: "build the freeze button for Companion's Run the
//! checks"): a snapshot needs Windows to copy the game, and on a machine with less free memory than the game holds Windows refuses
//! (error 1450). The game's `look-check --freeze` reads it in place instead, the game standing still for the whole read (about 30
//! seconds on the owner's colony; the tools let it go after two minutes at most, and thaw it if their reader is stopped first).
//! It is one run, never held: the same press-and-confirm, only while the manifest calls `look-check` `runs`, and any snapshot held
//! is let go first, so the game is never read two ways at once.

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::{Failure, FailureCode};
use companion_core::kit::{self, Offered};
use companion_core::serve::{Reply, Served};
use serde::Serialize;
use serde_json::{Map, Value};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::thread;
use std::time::{Duration, Instant};

const SURFACE: &str = "look-inside";
const SERVE: &str = "look-serve";
/// The live checks in one run (0.102.0), read here only with the game frozen.
const CHECK: &str = "look-check";
/// The overview and one kind in one run each (0.103.0), read here only with the game frozen.
const LOOK: &str = "look";
const LOOK_KIND: &str = "look-kind";
const FREEZE: &str = "--freeze";
const RUNS: &str = "runs";
/// How long a snapshot may be held, in seconds: ten minutes at most (owner's choice, 20 Nov 2026). Windows keeps a snapshot by
/// copying each page the game changes afterwards, so one held longer costs more memory as the game runs on.
pub const LIMIT_SECONDS: u64 = 600;
/// How long the first line may take: the tools may first build their reader, and a snapshot of a large game takes a moment.
const FIRST_LINE_WAIT: Duration = Duration::from_secs(600);
/// How long past the limit the host waits on an answer before it lets the snapshot go itself: the reader ends at its limit.
const PAST_LIMIT: Duration = Duration::from_secs(30);
/// How long a close waits for the reader to end politely before ending it.
const CLOSE_GRACE: Duration = Duration::from_secs(5);
/// How long the program waits for it as it closes.
const EXIT_GRACE: Duration = Duration::from_secs(2);
/// How often the host looks whether a held snapshot's time is up.
const WATCH_EVERY: Duration = Duration::from_secs(1);

pub const MAX_SKIP: u64 = 1_000_000;
pub const MAX_TAKE: u64 = 500;
pub const MAX_HOLDERS: u64 = 500;
pub const MAX_SAMPLE: u64 = 20;
pub const MAX_MATCH: usize = 80;
/// The longest words a search of the held snapshot takes, as the Search page's own limit (0.160.0).
pub const MAX_SEARCH: usize = 300;

/// Why a snapshot is no longer held, as the window says it in words.
pub mod released {
    /// Its ten minutes were up.
    pub const LIMIT: &str = "limit";
    /// The person let it go (Let it go, or leaving the page).
    pub const ASKED: &str = "asked";
    /// The reader stopped by itself before its time.
    pub const ENDED: &str = "ended";
    /// The request named a snapshot that is not the one held (let go earlier, or another taken since).
    pub const GONE: &str = "gone";
}

/// Whether this game's tools can look inside the running game, and why not when they cannot.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Offer {
    /// False when this game's tools have no look inside.
    pub available: bool,
    /// The tools have it, but the manifest no longer gives it the effect this page runs.
    pub refusal: Option<String>,
    /// The tools can also run the checks with the game frozen (0.102.0): `look-check` on the same surface, still `runs`.
    pub frozen_checks: bool,
    /// The tools can also read the overview and one kind with the game frozen (0.103.0): `look` and `look-kind`, still `runs`.
    pub frozen_browse: bool,
}

/// What came of running the checks with the game frozen (0.102.0).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct FrozenChecks {
    /// False when this game's tools cannot run them.
    pub available: bool,
    /// The checks' answer, as the held snapshot's `checks` gives it (`checks`, `faults`, `looks`, `report`); null when refused.
    pub answer: Value,
    /// Why nothing was read, in the tools' words (the game is not running, for one).
    pub refusal: Option<String>,
    pub command_line: String,
}

/// What came of taking a snapshot.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Taken {
    /// False when this game's tools have no look inside.
    pub available: bool,
    /// The snapshot's number in this run of the program, which every request names; none when none was taken.
    pub snapshot: Option<u64>,
    /// The reader's first line: when, how long the game paused, how many objects, the time limit.
    pub ready: Value,
    /// Why no snapshot was taken, in the tools' words (the game is not running, for one).
    pub refusal: Option<String>,
    pub command_line: String,
}

/// One answer from a held snapshot, or word that it is no longer held.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Answer {
    pub ok: bool,
    pub data: Value,
    /// The reader's own words when it could not answer.
    pub error: Option<String>,
    /// Set when the snapshot is no longer held: `released::LIMIT`, `ASKED`, `ENDED` or `GONE`.
    pub released: Option<String>,
}

impl Answer {
    fn released(reason: &str, error: Option<String>) -> Self {
        Self { ok: false, data: Value::Null, error, released: Some(reason.to_owned()) }
    }
}

/// The command holding this game's look inside, found by its surface, checked to still be one this page runs.
pub fn tool_of(manifest: &Value, game: &str) -> Result<Option<String>, Failure> {
    match kit::offered(manifest, game, SURFACE, SERVE, RUNS) {
        Offered::Tool(name) => Ok(Some(name)),
        Offered::Missing => Ok(None),
        Offered::Changed(reason) => Err(Failure::refused(reason)),
    }
}

/// Whether this game's tools can look inside the running game: read when the page opens, so it can say so before any press.
pub fn offer(game: &str) -> Result<Offer, Failure> {
    let manifest = kit::read_manifest()?;
    let frozen_checks = matches!(frozen_tool_of(&manifest, game), Ok(Some(_)));
    let frozen_browse =
        [LOOK, LOOK_KIND].iter().all(|report| matches!(report_tool(&manifest, game, report), Ok(Some(_))));
    Ok(match tool_of(&manifest, game) {
        Ok(Some(_)) => Offer { available: true, refusal: None, frozen_checks, frozen_browse },
        Ok(None) => Offer { available: false, refusal: None, frozen_checks: false, frozen_browse: false },
        Err(failure) => Offer { available: true, refusal: Some(failure.detail), frozen_checks, frozen_browse },
    })
}

/// The command offering one report on the look-inside surface, checked to still be `runs`.
fn report_tool(manifest: &Value, game: &str, report: &str) -> Result<Option<String>, Failure> {
    match kit::offered(manifest, game, SURFACE, report, RUNS) {
        Offered::Tool(name) => Ok(Some(name)),
        Offered::Missing => Ok(None),
        Offered::Changed(reason) => Err(Failure::refused(reason)),
    }
}

/// The report and arguments that answer one checked request with the game frozen (0.103.0): the overview (`look`), the first
/// page of one kind (`look-kind`, largest first or filtered by a word) and the checks (`look-check`). Nothing else can be read
/// frozen: an address names an object only within one read, so nothing is followed from one freeze to the next.
pub fn frozen_request(tool: &str, checked: &Value) -> Result<(&'static str, Vec<String>), String> {
    match checked["op"].as_str().unwrap_or_default() {
        "overview" => Ok((LOOK, Args::new(tool, LOOK).flag(FREEZE).json())),
        "checks" => Ok((CHECK, frozen_arguments(tool))),
        "kind" => {
            if checked["skip"].as_u64().unwrap_or(0) > 0 {
                return Err("with the game frozen, only a kind's first page is read".to_owned());
            }
            let mut arguments = Args::new(tool, LOOK_KIND)
                .extend([checked["type"].as_str().unwrap_or_default().to_owned()])
                .flag(FREEZE)
                .pair("--top", &checked["take"].as_u64().unwrap_or(50).to_string());
            if checked["sort"] == "size" {
                arguments = arguments.flag("--largest");
            }
            let filter = checked["match"].as_str().unwrap_or_default();
            if !filter.is_empty() {
                arguments = arguments.given("--match", filter);
            }
            Ok((LOOK_KIND, arguments.json()))
        }
        _ => Err("with the game frozen, only the overview, one kind and the checks can be read".to_owned()),
    }
}

/// Answers one question with the game frozen (0.103.0), on a page the person opened after the frozen card: each is one read of
/// its own, the game standing still for it. Any snapshot held is let go first. The answer has the held snapshot's shape, so the
/// same views show it; nothing is held afterwards.
pub fn frozen_ask(game: &str, request: &Value, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    let checked = checked_request(request).map_err(Failure::refused)?;
    let manifest = kit::read_manifest()?;
    let Some(tool) = frozen_tool_of(&manifest, game)? else {
        return Err(Failure::refused("this game's tools cannot read it frozen"));
    };
    let (report, arguments) = frozen_request(&tool, &checked).map_err(Failure::refused)?;
    if report_tool(&manifest, game, report)?.is_none() {
        return Err(Failure::refused(format!("this game's tools have no {report} to read it frozen")));
    }
    if let Some(old) = take(None) {
        old.served.close(CLOSE_GRACE);
    }
    let envelope = kit::run_hearing(&tool, &arguments, listener)?;
    let refused = |error: String| Answer { ok: false, data: Value::Null, error: Some(error), released: None };
    if envelope["data"]["ok"] == Value::Bool(false) {
        return Ok(refused(envelope["data"]["refusal"].as_str().unwrap_or("the tools did not say why").to_owned()));
    }
    Ok(match report {
        CHECK => match frozen_answer(&envelope) {
            Ok(data) => Answer { ok: true, data, error: None, released: None },
            Err(error) => refused(error),
        },
        _ => Answer { ok: true, data: envelope["data"].clone(), error: None, released: None },
    })
}

/// The command running this game's live checks in one run (0.102.0), found by the same surface, checked to still be `runs`.
pub fn frozen_tool_of(manifest: &Value, game: &str) -> Result<Option<String>, Failure> {
    match kit::offered(manifest, game, SURFACE, CHECK, RUNS) {
        Offered::Tool(name) => Ok(Some(name)),
        Offered::Missing => Ok(None),
        Offered::Changed(reason) => Err(Failure::refused(reason)),
    }
}

/// The arguments that run the live checks with the game frozen: nothing from the window, so the rules come only from the tools.
pub fn frozen_arguments(tool: &str) -> Vec<String> {
    Args::new(tool, CHECK).flag(FREEZE).json()
}

/// The checks' answer from the tools' envelope, in the shape the held snapshot's `checks` gives (so one view shows both), or the
/// tools' refusal in their words.
pub fn frozen_answer(envelope: &Value) -> Result<Value, String> {
    let data = &envelope["data"];
    if data["ok"] == Value::Bool(false) {
        return Err(data["refusal"].as_str().unwrap_or("the tools did not say why").to_owned());
    }
    if !data["checks"].is_array() || !envelope["report"].is_object() {
        return Err("the tools gave no checks".to_owned());
    }
    let count = |name: &str| data[name].as_u64().unwrap_or(0);
    Ok(serde_json::json!({
        "checks": data["checks"].clone(),
        "faults": count("faults"),
        "looks": count("looks"),
        "report": envelope["report"].clone(),
    }))
}

/// Runs the live checks with the game frozen, on the person's press and confirmation: lets any snapshot held go first, so the
/// game is never read two ways at once. One run: nothing is held afterwards.
pub fn frozen_checks(game: &str, listener: Option<kit::Listener>) -> Result<FrozenChecks, Failure> {
    let manifest = kit::read_manifest()?;
    let Some(tool) = frozen_tool_of(&manifest, game)? else {
        return Ok(FrozenChecks { available: false, answer: Value::Null, refusal: None, command_line: String::new() });
    };
    if let Some(old) = take(None) {
        old.served.close(CLOSE_GRACE);
    }
    let arguments = frozen_arguments(&tool);
    let command_line = command_line(&arguments);
    let envelope = kit::run_hearing(&tool, &arguments, listener)?;
    Ok(match frozen_answer(&envelope) {
        Ok(answer) => FrozenChecks { available: true, answer, refusal: None, command_line },
        Err(refusal) => FrozenChecks { available: true, answer: Value::Null, refusal: Some(refusal), command_line },
    })
}

/// The arguments that hold a snapshot: the time limit, and the person's label as one argument.
pub fn serve_arguments(tool: &str, label: &str) -> Result<Vec<String>, String> {
    let label = checks::label(label)?;
    let mut arguments = Args::new(tool, SERVE).pair("--limit-seconds", &LIMIT_SECONDS.to_string());
    if !label.is_empty() {
        arguments = arguments.given("--label", &label);
    }
    Ok(arguments.done())
}

fn command_line(arguments: &[String]) -> String {
    format!("python -m phobos_modkit {}", arguments.join(" "))
}

fn whole(request: &Value, name: &str, range: std::ops::RangeInclusive<u64>, fallback: u64) -> Result<u64, String> {
    match &request[name] {
        Value::Null => Ok(fallback),
        value => value
            .as_u64()
            .filter(|n| range.contains(n))
            .ok_or_else(|| format!("{name} must be a whole number from {} to {}", range.start(), range.end())),
    }
}

fn text<'a>(request: &'a Value, name: &str) -> Result<&'a str, String> {
    match &request[name] {
        Value::Null => Ok(""),
        Value::String(text) => Ok(text),
        _ => Err(format!("{name} must be text")),
    }
}

fn kind_name(request: &Value) -> Result<String, String> {
    let name = text(request, "type")?;
    if checks::type_name(name) { Ok(name.to_owned()) } else { Err("that is not a kind's name".to_owned()) }
}

fn address(request: &Value) -> Result<String, String> {
    let address = text(request, "address")?;
    if checks::memory_address(address) {
        Ok(address.to_owned())
    } else {
        Err("that is not a memory address".to_owned())
    }
}

/// A request from the window, checked and rebuilt from its checked parts alone, so nothing else reaches the reader: an op the
/// page uses, a kind's name, an address, counts within their bounds, a word filter of one short line.
pub fn checked_request(request: &Value) -> Result<Value, String> {
    if !request.is_object() {
        return Err("a request is a set of named values".to_owned());
    }
    let op = text(request, "op")?;
    let mut checked = Map::new();
    checked.insert("op".to_owned(), Value::from(op));
    match op {
        // "checks" (0.91.0) asks every live check the game's tools keep of the snapshot held; it takes nothing from the window.
        "overview" | "info" | "release" | "checks" => {}
        "kind" => {
            checked.insert("type".to_owned(), kind_name(request)?.into());
            checked.insert("skip".to_owned(), whole(request, "skip", 0..=MAX_SKIP, 0)?.into());
            checked.insert("take".to_owned(), whole(request, "take", 1..=MAX_TAKE, 50)?.into());
            let sort = text(request, "sort")?;
            if !matches!(sort, "" | "size") {
                return Err("a kind is listed as found or largest first".to_owned());
            }
            checked.insert("sort".to_owned(), sort.into());
            let filter = text(request, "match")?;
            if filter.chars().count() > MAX_MATCH || filter.contains(['\n', '\r', '\0']) {
                return Err(format!("keep the filter to one line under {MAX_MATCH} characters"));
            }
            checked.insert("match".to_owned(), filter.trim().into());
        }
        "object" => {
            checked.insert("address".to_owned(), address(request)?.into());
            checked.insert("skip".to_owned(), whole(request, "skip", 0..=MAX_SKIP, 0)?.into());
            checked.insert("take".to_owned(), whole(request, "take", 1..=MAX_TAKE, 50)?.into());
        }
        "holders" => {
            checked.insert("address".to_owned(), address(request)?.into());
            checked.insert("max".to_owned(), whole(request, "max", 1..=MAX_HOLDERS, 50)?.into());
        }
        "path" => {
            checked.insert("address".to_owned(), address(request)?.into());
        }
        // "search" (0.160.0, phobos-modkit 1.214.0): every kind whose name holds the words, with its mod, and the descriptions
        // already read in this snapshot; for the Search page and this page's find a kind by name.
        "search" => {
            let words = text(request, "words")?.trim();
            if words.is_empty() || words.chars().count() > MAX_SEARCH || words.chars().any(char::is_control) {
                return Err(format!("keep the words to one line under {MAX_SEARCH} characters"));
            }
            let mode = text(request, "mode")?;
            if !matches!(mode, "words" | "letters") {
                return Err("the words match whole, or by any letters".to_owned());
            }
            checked.insert("words".to_owned(), words.into());
            checked.insert("mode".to_owned(), mode.into());
        }
        "why" => {
            checked.insert("type".to_owned(), kind_name(request)?.into());
            checked.insert("sample".to_owned(), whole(request, "sample", 1..=MAX_SAMPLE, 3)?.into());
        }
        _ => return Err("that is not a question this page asks".to_owned()),
    }
    Ok(Value::Object(checked))
}

/// When a snapshot whose first line says it was this old, with this limit, must be let go: never later than the program's own
/// limit, whatever the reader says.
pub fn deadline(ready: &Value, now: Instant) -> Instant {
    let limit = ready["limitSeconds"].as_u64().map_or(LIMIT_SECONDS, |limit| limit.min(LIMIT_SECONDS));
    let age = ready["ageSeconds"].as_f64().filter(|age| age.is_finite() && *age > 0.0).unwrap_or(0.0);
    now + Duration::from_secs(limit).saturating_sub(Duration::from_secs_f64(age.min(limit as f64)))
}

/// What a reply from the reader means for the window, and whether the snapshot is no longer held. A reader that let go as its
/// time ran out says so in its own words; the clock tells that from a reader that stopped early.
pub fn answer_of(reply: Reply, time_up: bool) -> Answer {
    let ended = if time_up { released::LIMIT } else { released::ENDED };
    match reply {
        Reply::Answer(value) => {
            let error = value["error"].as_str().map(str::to_owned);
            if value["released"] == Value::Bool(true) {
                let reason = if value["ok"] == Value::Bool(true) { released::ASKED } else { ended };
                return Answer::released(reason, error);
            }
            Answer { ok: value["ok"] == Value::Bool(true), data: value["data"].clone(), error, released: None }
        }
        Reply::Released(reason) => Answer::released(released::LIMIT, Some(reason).filter(|r| !r.is_empty())),
        Reply::Ended(said) => Answer::released(ended, Some(said).filter(|s| !s.is_empty())),
        Reply::TimedOut => Answer::released(released::LIMIT, None),
    }
}

/// The snapshot held now: its number, the reader holding it, and when it must be let go.
struct Held {
    snapshot: u64,
    served: Served,
    deadline: Instant,
}

static HELD: Mutex<Option<Arc<Held>>> = Mutex::new(None);
static TAKEN: AtomicU64 = AtomicU64::new(0);

fn held() -> MutexGuard<'static, Option<Arc<Held>>> {
    HELD.lock().unwrap_or_else(std::sync::PoisonError::into_inner)
}

/// The snapshot held now, if it is the one named.
fn current(snapshot: u64) -> Option<Arc<Held>> {
    held().as_ref().filter(|held| held.snapshot == snapshot).cloned()
}

/// Takes the snapshot named (or whichever is held, when none is named) out of the program's hands; whoever gets it closes it.
fn take(snapshot: Option<u64>) -> Option<Arc<Held>> {
    let mut held = held();
    if snapshot.is_none_or(|snapshot| held.as_ref().is_some_and(|h| h.snapshot == snapshot)) {
        held.take()
    } else {
        None
    }
}

/// Closes a reader on a thread of its own, so the window hears at once; a reader busy with a long walk is ended, with whatever
/// it started, once the grace has passed.
fn close_later(held: Arc<Held>) {
    thread::spawn(move || held.served.close(CLOSE_GRACE));
}

/// Lets the held snapshot go when its time is up, even with the page gone and no request coming.
fn watch(snapshot: u64, deadline: Instant) {
    thread::spawn(move || {
        loop {
            thread::sleep(WATCH_EVERY.min(deadline.saturating_duration_since(Instant::now())));
            if current(snapshot).is_none() {
                return;
            }
            if Instant::now() >= deadline {
                if let Some(held) = take(Some(snapshot)) {
                    close_later(held);
                }
                return;
            }
        }
    });
}

/// Takes a snapshot of the running game and holds it, on the person's press and confirmation: lets any snapshot already held go
/// first. The first line says whether it was taken; the progress of taking it goes to the listener.
pub fn start(game: &str, label: &str, listener: Option<kit::Listener>) -> Result<Taken, Failure> {
    let manifest = kit::read_manifest()?;
    let Some(tool) = tool_of(&manifest, game)? else {
        return Ok(Taken {
            available: false,
            snapshot: None,
            ready: Value::Null,
            refusal: None,
            command_line: String::new(),
        });
    };
    let arguments = serve_arguments(&tool, label).map_err(Failure::refused)?;
    if let Some(old) = take(None) {
        old.served.close(CLOSE_GRACE);
    }
    let served = Served::start(&arguments)?;
    let reply = served.first(listener, FIRST_LINE_WAIT);
    let command_line = command_line(&arguments);
    let refused = |refusal: String, ready: Value| Taken {
        available: true,
        snapshot: None,
        ready,
        refusal: Some(refusal),
        command_line: command_line.clone(),
    };
    match reply {
        Reply::Answer(ready) if ready["ready"] == Value::Bool(true) => {
            let snapshot = TAKEN.fetch_add(1, Ordering::SeqCst) + 1;
            let deadline = deadline(&ready, Instant::now());
            *held() = Some(Arc::new(Held { snapshot, served, deadline }));
            watch(snapshot, deadline);
            Ok(Taken { available: true, snapshot: Some(snapshot), ready, refusal: None, command_line })
        }
        Reply::Answer(ready) => {
            served.close(CLOSE_GRACE);
            let reason = ready["error"].as_str().unwrap_or_default().to_owned();
            Ok(refused(reason, ready))
        }
        Reply::Released(reason) => Ok(refused(reason, Value::Null)),
        Reply::Ended(said) => Err(Failure::new(
            FailureCode::ToolFailed,
            if said.is_empty() {
                "the tools stopped before they said whether a snapshot was taken".to_owned()
            } else {
                said
            },
        )),
        Reply::TimedOut => {
            served.close(Duration::ZERO);
            Err(Failure::new(FailureCode::ToolFailed, "the tools said nothing for ten minutes, so they were stopped"))
        }
    }
}

/// Asks the held snapshot one question the host has checked; answers "gone" when the snapshot named is no longer held. One
/// question is answered at a time.
pub fn ask(snapshot: u64, request: &Value, listener: Option<kit::Listener>) -> Result<Answer, Failure> {
    let checked = checked_request(request).map_err(Failure::refused)?;
    if checked["op"] == "release" {
        return Ok(if release(Some(snapshot)) {
            Answer::released(released::ASKED, None)
        } else {
            Answer::released(released::GONE, None)
        });
    }
    let Some(held) = current(snapshot) else {
        return Ok(Answer::released(released::GONE, None));
    };
    let reply = held.served.ask(&checked, listener, Some(held.deadline + PAST_LIMIT));
    let answer = answer_of(reply, Instant::now() + PAST_LIMIT >= held.deadline);
    if answer.released.is_some()
        && let Some(gone) = take(Some(snapshot))
    {
        close_later(gone);
    }
    Ok(answer)
}

/// What the Search page hears from the held snapshot (0.160.0): `held` is false while none is held, and then nothing is asked.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Searched {
    pub held: bool,
    pub answer: Option<Answer>,
}

/// Searches whichever snapshot the Explorer holds, by kind names and the descriptions already read (0.160.0): only while one is
/// held, through the same checks as the page's own questions. Never takes a snapshot.
pub fn search_held(words: &str, mode: &str) -> Result<Searched, Failure> {
    let request = serde_json::json!({"op": "search", "words": words, "mode": mode});
    checked_request(&request).map_err(Failure::refused)?;
    let Some(snapshot) = held().as_ref().map(|h| h.snapshot) else {
        return Ok(Searched { held: false, answer: None });
    };
    let answer = ask(snapshot, &request, None)?;
    Ok(Searched { held: answer.released.is_none(), answer: Some(answer) })
}

/// Lets the snapshot named go (whichever is held, when none is named): on Let it go, and when the page closes. True when one was
/// held. The reader is closed on a thread of its own, so the window hears at once.
pub fn release(snapshot: Option<u64>) -> bool {
    take(snapshot).map(close_later).is_some()
}

/// Lets any held snapshot go as the program closes, waiting a moment for the reader to end.
pub fn release_at_exit() {
    if let Some(held) = take(None) {
        held.served.close(EXIT_GRACE);
    }
}

#[cfg(test)]
#[path = "tests/explorer_page.rs"]
mod tests;
