//! The plan of a plugin's job (0.139.0, `docs/plugin-abilities.md`, slice 6): exactly what it would do, which files it would put where,
//! what it would offer on Picks, how long it may take and the most it says it could cost. The person sees all of it before they say
//! yes, so it is read as strictly as a plugin's list. The tool kit's `plugins try` follows these rules for authors, and its
//! `fixtures/plugins/plans.json` holds both to the same answers: a rule changed here is changed there.

use crate::ai_makers::{Quality, Wanted};
use crate::checks;
use crate::plugin_file::{Asks, MAX_LINE, line, plain_path};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeSet;

const MAX_DOES: usize = 40;
const MAX_FILES: usize = 1000;
const MAX_PICKS: usize = 200;
const MAX_OWN: usize = 256 * 1024;
const MAX_MINUTES: u64 = 24 * 60;
// What it may ask AI services for (0.142.0): little enough that a person can look all of it over.
const MAX_REQUESTS: usize = 50;
const MAX_TRIES: u32 = 8;
const MAX_ANSWERS: u32 = 100;
const MAX_GO_BY: usize = 16;
const MAX_PROMPT: usize = 32 * 1024;
const MAX_INSTRUCTION: usize = 8 * 1024;
const MAX_ASKED_TEXT: usize = 128 * 1024;
const MAX_TOKENS: u32 = 16_000;
const SIDES: std::ops::RangeInclusive<u32> = 64..=4096;
const SECONDS: std::ops::RangeInclusive<f64> = 0.5..=30.0;
const PICTURE_KINDS: [&str; 4] = ["png", "jpg", "jpeg", "webp"];

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Plan {
    /// What it would do, a plain line each.
    pub does: Vec<String>,
    /// The longest it may take: it is ended then.
    pub minutes: u64,
    /// Every file it would put in a repository.
    #[serde(default)]
    pub files: Vec<File>,
    /// Every pick it would offer on the Picks page.
    #[serde(default)]
    pub picks: Vec<Pick>,
    #[serde(default)]
    pub cost: Option<Cost>,
    /// What the Companion would ask AI services for it, before the job itself starts (0.142.0).
    #[serde(default)]
    pub requests: Vec<Request>,
    /// The plugin's own words to itself, handed back when the job is done as it was planned.
    #[serde(default)]
    pub own: Value,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct File {
    /// Which one, by its name on the games list.
    pub repository: String,
    pub path: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Pick {
    pub repository: String,
    pub id: String,
    pub title: String,
}

/// The most it says it could cost: nothing here can measure it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Cost {
    pub most: String,
    pub currency: String,
}

fn once() -> u32 {
    1
}

/// One thing asked of an AI service, with every word that is asked (0.142.0): the plugin is handed the answer as a file.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "makes", rename_all = "lowercase", deny_unknown_fields)]
pub enum Request {
    /// Words, from the service and model the person chose in Settings.
    Words {
        id: String,
        #[serde(default)]
        instruction: Option<String>,
        prompt: String,
        /// The longest answer, in the service's tokens, its thinking included.
        most_tokens: u32,
        #[serde(default = "once")]
        tries: u32,
    },
    Picture {
        id: String,
        /// The maker, by its id in `config/ai-makers.json`.
        with: String,
        prompt: String,
        width: u32,
        height: u32,
        #[serde(default)]
        quality: Option<Quality>,
        /// Pictures that are sent with it.
        #[serde(default)]
        go_by: Vec<GoBy>,
        #[serde(default = "once")]
        tries: u32,
    },
    Sound {
        id: String,
        with: String,
        prompt: String,
        seconds: f64,
        #[serde(default, rename = "loop")]
        looped: bool,
        #[serde(default = "once")]
        tries: u32,
    },
}

/// A picture a request goes by: one in the plugin's own folder, or one of a repository's.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum GoBy {
    Own(OwnPicture),
    Repository(File),
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct OwnPicture {
    pub own: String,
}

impl GoBy {
    pub fn path(&self) -> &str {
        match self {
            GoBy::Own(picture) => &picture.own,
            GoBy::Repository(file) => &file.path,
        }
    }
}

impl Request {
    pub fn id(&self) -> &str {
        let (Request::Words { id, .. } | Request::Picture { id, .. } | Request::Sound { id, .. }) = self;
        id
    }

    pub fn prompt(&self) -> &str {
        let (Request::Words { prompt, .. } | Request::Picture { prompt, .. } | Request::Sound { prompt, .. }) = self;
        prompt
    }

    /// How many times it is asked, for that many answers.
    pub fn tries(&self) -> u32 {
        let (Request::Words { tries, .. } | Request::Picture { tries, .. } | Request::Sound { tries, .. }) = self;
        *tries
    }

    pub fn go_by(&self) -> &[GoBy] {
        if let Request::Picture { go_by, .. } = self { go_by } else { &[] }
    }

    /// The maker it names and what is asked of it; none for words, which no maker makes.
    pub fn wanted(&self) -> Option<(&str, Wanted<'_>)> {
        match self {
            Request::Words { .. } => None,
            Request::Picture { with, prompt, width, height, quality, go_by, .. } => {
                let (width, height, quality) = (*width, *height, *quality);
                Some((with, Wanted::Picture { prompt, width, height, quality, pictures: go_by.len() }))
            }
            Request::Sound { with, prompt, seconds, looped, .. } => {
                Some((with, Wanted::Sound { prompt, seconds: *seconds, looped: *looped }))
            }
        }
    }
}

/// A maker's name, such as `openai/gpt-image-2`: the service's, a slash and the thing's own.
fn maker_name(name: &str) -> bool {
    let plain = |part: &str, longest: usize, more: &[u8]| {
        let letter = |b: u8| b.is_ascii_lowercase() || b.is_ascii_digit();
        (1..=longest).contains(&part.len())
            && letter(part.as_bytes()[0])
            && part.bytes().all(|b| letter(b) || more.contains(&b))
    };
    name.split_once('/').is_some_and(|(service, own)| plain(service, 40, b"-") && plain(own, 80, b"-."))
}

/// What is asked of an AI service: lines and tabs, in any script, and nothing that can't be seen, so what the person reads is all of it.
fn asked_text(text: &str, longest: usize) -> bool {
    let unseen = |c: char| {
        (c.is_control() && !matches!(c, '\n' | '\t'))
            || matches!(c, '\u{AD}' | '\u{34F}' | '\u{61C}' | '\u{115F}' | '\u{1160}' | '\u{17B4}' | '\u{17B5}' | '\u{180B}'..='\u{180F}'
                | '\u{200B}'..='\u{200F}' | '\u{2028}'..='\u{202E}' | '\u{2060}'..='\u{206F}' | '\u{3164}' | '\u{FEFF}' | '\u{FFA0}'
                | '\u{FFF9}'..='\u{FFFB}' | '\u{E0000}'..='\u{E0FFF}')
    };
    !text.trim().is_empty() && text.len() <= longest && !text.chars().any(unseen)
}

/// An amount such as "1.50", kept as it was written.
pub fn money(text: &str) -> bool {
    let digits = |part: &str| part.bytes().all(|b| b.is_ascii_digit());
    text.split_once('.')
        .is_some_and(|(whole, part)| (1..=6).contains(&whole.len()) && part.len() == 2 && digits(whole) && digits(part))
}

/// A pick's id, as the tool kit's picks file allows one.
fn pick_id(id: &str) -> bool {
    let plain = |b: u8| b.is_ascii_lowercase() || b.is_ascii_digit();
    (1..=80).contains(&id.len())
        && plain(id.as_bytes()[0])
        && id.bytes().all(|b| plain(b) || matches!(b, b'.' | b'_' | b'-'))
}

/// The plan in a tool's answer, read and checked; what is wrong, in words.
pub fn read(value: &Value, asks: &Asks) -> Result<Plan, String> {
    let plan: Plan = serde_json::from_value(value.clone()).map_err(|why| format!("its plan can't be read ({why})"))?;
    check(&plan, asks).map(|()| plan)
}

fn check(plan: &Plan, asks: &Asks) -> Result<(), String> {
    if !(1..=MAX_DOES).contains(&plan.does.len()) || !plan.does.iter().all(|said| line(said, MAX_LINE)) {
        return Err(format!("its plan must say what it does in 1 to {MAX_DOES} plain lines"));
    }
    if !(1..=MAX_MINUTES).contains(&plan.minutes) {
        return Err(format!("its plan must say the longest it may take, from 1 to {MAX_MINUTES} minutes"));
    }
    if plan.files.len() > MAX_FILES || plan.picks.len() > MAX_PICKS {
        return Err(format!("its plan names more than {MAX_FILES} files or {MAX_PICKS} picks"));
    }
    if !(plan.files.is_empty() && plan.picks.is_empty()) && asks.changes.is_none() {
        return Err("its plan would change a repository, and the plugin doesn't ask for that".into());
    }
    let repositories = plan.files.iter().map(|file| &file.repository).chain(plan.picks.iter().map(|p| &p.repository));
    if let Some(none) = repositories.into_iter().find(|name| !checks::plain_name(name)) {
        return Err(format!("its plan names a repository {:?}, which there can't be", checks::one_line(none)));
    }
    let mut seen = BTreeSet::new();
    for file in &plan.files {
        plain_path(&file.path)?;
        if !seen.insert((&file.repository, file.path.to_ascii_lowercase())) {
            return Err(format!("its plan names {} twice", file.path));
        }
    }
    let mut seen = BTreeSet::new();
    for pick in &plan.picks {
        if !pick_id(&pick.id) || !line(&pick.title, MAX_LINE) || !seen.insert((&pick.repository, &pick.id)) {
            return Err("a pick of its plan has no id or no title it may, or is named twice".into());
        }
    }
    if let Some(cost) = &plan.cost {
        if asks.money.is_none() {
            return Err("its plan would spend money, and the plugin doesn't ask for that".into());
        }
        if !money(&cost.most) || cost.currency.len() != 3 || !cost.currency.bytes().all(|b| b.is_ascii_uppercase()) {
            return Err("its plan doesn't say plainly what it could cost".into());
        }
    }
    check_requests(&plan.requests, asks)?;
    if plan.own.to_string().len() > MAX_OWN {
        return Err(format!("its plan keeps more than {} KB for itself", MAX_OWN / 1024));
    }
    Ok(())
}

fn check_requests(requests: &[Request], asks: &Asks) -> Result<(), String> {
    if !requests.is_empty() && asks.ai.is_none() {
        return Err("its plan would ask an AI service, and the plugin doesn't ask for that".into());
    }
    let (mut seen, mut answers, mut text) = (BTreeSet::new(), 0, 0);
    for request in requests {
        let id = request.id();
        if !pick_id(id) || !seen.insert(id) {
            return Err("a request of its plan has no id it may, or is named twice".into());
        }
        check_request(request, asks).map_err(|why| format!("its request {id} {why}"))?;
        answers += request.tries();
        text += request.prompt().len();
        if let Request::Words { instruction: Some(instruction), .. } = request {
            text += instruction.len();
        }
    }
    if requests.len() > MAX_REQUESTS || answers > MAX_ANSWERS || text > MAX_ASKED_TEXT {
        return Err(format!(
            "its plan has more than {MAX_REQUESTS} requests, {MAX_ANSWERS} answers or {} KB of words to ask, which is more than \
             anyone could look over",
            MAX_ASKED_TEXT / 1024
        ));
    }
    Ok(())
}

fn check_request(request: &Request, asks: &Asks) -> Result<(), String> {
    if !asked_text(request.prompt(), MAX_PROMPT) {
        let most = MAX_PROMPT / 1024;
        return Err(format!("asks nothing, asks more than {most} KB, or holds something that can't be seen"));
    }
    if !(1..=MAX_TRIES).contains(&request.tries()) {
        return Err(format!("may be asked from 1 to {MAX_TRIES} times"));
    }
    if request.wanted().is_some_and(|(with, _)| !maker_name(with)) {
        return Err("names no service and model to make it with".into());
    }
    match request {
        Request::Words { instruction, most_tokens, .. } => {
            if instruction.as_ref().is_some_and(|text| !asked_text(text, MAX_INSTRUCTION)) {
                return Err("has an instruction that is empty, too long, or holds something that can't be seen".into());
            }
            if !(1..=MAX_TOKENS).contains(most_tokens) {
                return Err(format!("says no longest answer, from 1 to {MAX_TOKENS} tokens"));
            }
        }
        Request::Picture { width, height, go_by, .. } => {
            if !SIDES.contains(width) || !SIDES.contains(height) {
                return Err(format!("needs a width and a height, from {} to {}", SIDES.start(), SIDES.end()));
            }
            check_go_by(go_by, asks)?;
        }
        Request::Sound { seconds, .. } => {
            if !SECONDS.contains(seconds) {
                return Err(format!("needs seconds, from {} to {}", SECONDS.start(), SECONDS.end()));
            }
        }
    }
    Ok(())
}

fn check_go_by(go_by: &[GoBy], asks: &Asks) -> Result<(), String> {
    if go_by.len() > MAX_GO_BY {
        return Err(format!("goes by more than {MAX_GO_BY} pictures"));
    }
    let mut seen = BTreeSet::new();
    for picture in go_by {
        let path = picture.path();
        plain_path(path)?;
        if !path.rsplit_once('.').is_some_and(|(_, kind)| PICTURE_KINDS.contains(&kind)) {
            return Err(format!("goes by {path}, which is no picture it may name"));
        }
        let (repository, may) = match picture {
            GoBy::Own(_) => ("", asks.folder),
            GoBy::Repository(file) => (&*file.repository, asks.repositories && checks::plain_name(&file.repository)),
        };
        if !may {
            return Err(format!("goes by {path}, where the plugin doesn't ask to look"));
        }
        if !seen.insert((repository, path.to_ascii_lowercase())) {
            return Err(format!("goes by {path} twice"));
        }
    }
    Ok(())
}

#[cfg(test)]
#[path = "tests/plugin_plan.rs"]
mod tests;
