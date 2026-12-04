//! Asking an AI service for a picture or a sound (0.142.0; `docs/plugin-abilities.md`, An AI service asked through the Companion): what
//! each kind is sent, how its answer is read, and what it charged. Only `plugin_requests` asks, for a plugin's job the person said yes to.
//!
//! **A key goes only to the address its service's row names**: nothing here follows a redirect with one, fal's later addresses must be on
//! fal's own queue, and a finished picture is fetched from where fal left it without any key. What a service answers is only ever a file.

use crate::ai::Service;
use crate::ai_client::{endpoint, error_words, headers};
use crate::ai_makers::{By, Maker, Quality, Wanted};
use base64::Engine as _;
use base64::engine::general_purpose::STANDARD;
use serde_json::{Value, json};
use std::fmt::Write as _;
use std::io::Read;
use std::time::Duration;

const CONNECT: Duration = Duration::from_secs(15);
/// The longest one answer may take: a large picture can take minutes.
const WHOLE: Duration = Duration::from_secs(15 * 60);
const LOOK_EVERY: Duration = Duration::from_secs(3);
const LOOKS: u64 = WHOLE.as_secs() / LOOK_EVERY.as_secs();
const MAX_MADE: u64 = 64 * 1024 * 1024;

/// A picture sent for a maker to go by.
#[derive(Debug, Clone, PartialEq)]
pub struct Picture {
    pub name: String,
    pub bytes: Vec<u8>,
}

/// What came back: the file, and what it cost in millionths of a dollar where the service said.
#[derive(Debug, Clone, PartialEq)]
pub struct Made {
    pub bytes: Vec<u8>,
    pub ending: &'static str,
    pub spent: Option<u64>,
}

/// Why nothing came back.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct Trouble {
    pub words: String,
    /// The service is busy, and the same may be asked again after a while.
    pub again: bool,
    /// Nothing more asked of this service can come to anything: its key was refused, or its credit is gone.
    pub over: bool,
    /// It may have been charged for all the same.
    pub charged: bool,
}

impl Trouble {
    pub fn new(words: impl Into<String>) -> Self {
        Self { words: words.into(), ..Self::default() }
    }

    /// A service's refusal, by its HTTP status.
    pub fn of(status: u16, words: String) -> Self {
        let credit =
            ["quota", "credit", "billing", "balance"].iter().any(|word| words.to_ascii_lowercase().contains(word));
        let over = matches!(status, 401..=403) || (status == 429 && credit);
        Self { words, again: matches!(status, 429 | 503) && !over, over, charged: false }
    }
}

/// One call over the internet.
#[derive(Debug, Clone, PartialEq, Default)]
pub struct Call {
    pub address: String,
    pub headers: Vec<(&'static str, String)>,
    /// What is sent; with none, it only asks for what is there.
    pub body: Option<Vec<u8>>,
}

/// The internet, as this module needs it, so its tests stand in for it.
pub trait Web {
    /// The status and the whole answer; or why there was none, and whether the call may have arrived all the same.
    fn send(&self, call: &Call) -> Result<(u16, Vec<u8>), (String, bool)>;
    fn rest(&self, time: Duration);
}

pub struct Internet;

impl Web for Internet {
    fn send(&self, call: &Call) -> Result<(u16, Vec<u8>), (String, bool)> {
        let config = ureq::config::Config::builder()
            .http_status_as_error(false)
            .max_redirects(0)
            .timeout_connect(Some(CONNECT))
            .timeout_global(Some(WHOLE))
            .build();
        let agent = ureq::Agent::new_with_config(config);
        let with = |problem: ureq::Error| {
            let never = matches!(
                problem,
                ureq::Error::HostNotFound
                    | ureq::Error::ConnectionFailed
                    | ureq::Error::Timeout(ureq::Timeout::Connect | ureq::Timeout::Resolve)
            );
            (problem.to_string(), !never)
        };
        let answered = match &call.body {
            Some(body) => {
                let asked = agent.post(&call.address);
                call.headers.iter().fold(asked, |asked, (name, value)| asked.header(*name, value)).send(&body[..])
            }
            None => {
                let asked = agent.get(&call.address);
                call.headers.iter().fold(asked, |asked, (name, value)| asked.header(*name, value)).call()
            }
        };
        let response = answered.map_err(with)?;
        let status = response.status().as_u16();
        let mut bytes = Vec::new();
        response
            .into_body()
            .into_reader()
            .take(MAX_MADE + 1)
            .read_to_end(&mut bytes)
            .map_err(|problem| (problem.to_string(), true))?;
        if bytes.len() as u64 > MAX_MADE {
            return Err((format!("the answer is larger than {} MB", MAX_MADE / 1024 / 1024), true));
        }
        Ok((status, bytes))
    }

    fn rest(&self, time: Duration) {
        std::thread::sleep(time);
    }
}

/// Asks a maker for one picture or sound and waits for it.
pub fn make(
    web: &dyn Web,
    service: &Service,
    key: &str,
    maker: &Maker,
    wanted: &Wanted,
    pictures: &[Picture],
) -> Result<Made, Trouble> {
    maker.most(wanted).map_err(Trouble::new)?;
    let asking = Asking { web, service, key };
    let made = match (&maker.by, wanted) {
        (By::OpenaiPicture { .. }, Wanted::Picture { prompt, width, height, quality, .. }) => {
            openai(&asking, maker, prompt, (*width, *height), quality.unwrap_or(Quality::Medium), pictures)
        }
        (By::FalPicture { with_pictures, .. }, Wanted::Picture { prompt, width, height, .. }) => {
            let model = with_pictures.as_ref().filter(|_| !pictures.is_empty()).unwrap_or(&maker.model);
            fal(&asking, maker, model, prompt, (*width, *height), pictures)
        }
        (By::ElevenSound { .. }, Wanted::Sound { prompt, seconds, looped }) => {
            eleven(&asking, maker, prompt, *seconds, *looped)
        }
        _ => Err(Trouble::new(format!("{} can't make that", maker.name))),
    };
    made.map_err(|trouble| Trouble { words: trouble.words.replace(key, "(the key)"), ..trouble })
}

struct Asking<'a> {
    web: &'a dyn Web,
    service: &'a Service,
    key: &'a str,
}

impl Asking<'_> {
    /// Calls an address with the key, and reads the answer when it is one.
    fn call(&self, address: String, kind: &str, body: Option<Vec<u8>>) -> Result<Vec<u8>, Trouble> {
        let mut headers = headers(self.service, Some(self.key));
        headers.retain(|(name, _)| *name != "content-type");
        if body.is_some() {
            headers.push(("content-type", kind.to_owned()));
        }
        let call = Call { address, headers, body };
        let (status, bytes) = self.web.send(&call).map_err(|(problem, arrived)| Trouble {
            charged: arrived,
            ..Trouble::new(format!("{} did not answer: {problem}", self.service.name))
        })?;
        if (200..300).contains(&status) {
            return Ok(bytes);
        }
        Err(Trouble::of(status, format!("{} answered {status}: {}", self.service.name, said(&bytes))))
    }

    fn json(&self, address: String, body: Option<&Value>) -> Result<Value, Trouble> {
        let bytes = self.call(address, "application/json", body.map(|body| body.to_string().into_bytes()))?;
        serde_json::from_slice(&bytes).map_err(|_| self.unreadable())
    }

    /// An answer was given and can't be used, so it was charged for.
    fn unreadable(&self) -> Trouble {
        Trouble { charged: true, ..Trouble::new(format!("{} gave an answer that can't be read", self.service.name)) }
    }
}

/// The service's own words from a refusal, each service in its own way.
fn said(bytes: &[u8]) -> String {
    let Ok(body) = serde_json::from_slice::<Value>(bytes) else {
        return crate::checks::one_line(&String::from_utf8_lossy(bytes).chars().take(300).collect::<String>());
    };
    let detail = &body["detail"];
    let words = detail
        .as_str()
        .or_else(|| detail["message"].as_str())
        .or_else(|| detail[0]["msg"].as_str())
        .map_or_else(|| error_words(&body), str::to_owned);
    crate::checks::one_line(&words.chars().take(600).collect::<String>())
}

/// A picture's ending by its first bytes; none for what is no picture a plugin is handed.
pub fn picture_ending(bytes: &[u8]) -> Option<&'static str> {
    match bytes {
        [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A, ..] => Some("png"),
        [0xFF, 0xD8, 0xFF, ..] => Some("jpg"),
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => Some("webp"),
        _ => None,
    }
}

fn is_mp3(bytes: &[u8]) -> bool {
    bytes.starts_with(b"ID3") || matches!(bytes, [0xFF, second, ..] if second & 0xE0 == 0xE0)
}

fn media_type(bytes: &[u8]) -> &'static str {
    match picture_ending(bytes) {
        Some("jpg") => "image/jpeg",
        Some("webp") => "image/webp",
        _ => "image/png",
    }
}

// ---------------------------------------------------------------- each service's own way

fn openai(
    asking: &Asking,
    maker: &Maker,
    prompt: &str,
    (width, height): (u32, u32),
    quality: Quality,
    pictures: &[Picture],
) -> Result<Made, Trouble> {
    let fields = [
        ("model", maker.model.clone()),
        ("prompt", prompt.to_owned()),
        ("size", format!("{width}x{height}")),
        ("quality", quality.word().to_owned()),
        ("output_format", "png".to_owned()),
    ];
    let answer = if pictures.is_empty() {
        let mut body: Value = fields.into_iter().map(|(name, value)| (name.to_owned(), Value::String(value))).collect();
        body["n"] = json!(1);
        asking.json(endpoint(asking.service, "images/generations"), Some(&body))?
    } else {
        let (kind, body) = form(&fields, pictures);
        let bytes = asking.call(endpoint(asking.service, "images/edits"), &kind, Some(body))?;
        serde_json::from_slice(&bytes).map_err(|_| asking.unreadable())?
    };
    let usage = &answer["usage"];
    let details = &usage["input_tokens_details"];
    // With no word on which tokens were pictures, all of them count as the dearer kind.
    let text = details["text_tokens"].as_u64().filter(|_| details["image_tokens"].is_u64()).unwrap_or(0);
    let sent = details["image_tokens"].as_u64().or(usage["input_tokens"].as_u64());
    let spent = sent.zip(usage["output_tokens"].as_u64()).and_then(|(sent, out)| maker.openai_cost(text, sent, out));
    let bytes = answer["data"][0]["b64_json"].as_str().and_then(|text| STANDARD.decode(text).ok());
    let bytes = bytes.ok_or_else(|| asking.unreadable())?;
    let ending = picture_ending(&bytes).ok_or_else(|| asking.unreadable())?;
    Ok(Made { bytes, ending, spent })
}

/// A form with its fields and each picture, in the order the prompt may speak of them.
fn form(fields: &[(&str, String)], pictures: &[Picture]) -> (String, Vec<u8>) {
    // Nothing sent may hold the line that parts it, or a picture could add fields nobody was shown. A name made from all of it can't be
    // in it.
    let mut all: Vec<u8> = fields.iter().flat_map(|(_, value)| value.bytes()).collect();
    pictures.iter().for_each(|picture| all.extend(&picture.bytes));
    let boundary = format!("dthorga-{}", crate::plugin_file::sha256(&all));
    let mut body = Vec::new();
    for (name, value) in fields {
        let mut part = String::new();
        let _ = write!(part, "--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n");
        body.extend(part.into_bytes());
    }
    for picture in pictures {
        let mut part = String::new();
        let kind = media_type(&picture.bytes);
        let _ = write!(
            part,
            "--{boundary}\r\nContent-Disposition: form-data; name=\"image[]\"; filename=\"{}\"\r\nContent-Type: {kind}\r\n\r\n",
            picture.name
        );
        body.extend(part.into_bytes());
        body.extend(&picture.bytes);
        body.extend(b"\r\n");
    }
    body.extend(format!("--{boundary}--\r\n").into_bytes());
    (format!("multipart/form-data; boundary={boundary}"), body)
}

fn fal(
    asking: &Asking,
    maker: &Maker,
    model: &str,
    prompt: &str,
    (width, height): (u32, u32),
    pictures: &[Picture],
) -> Result<Made, Trouble> {
    let (size, shape) = maker.fal_size(width, height, pictures.len()).map_err(Trouble::new)?;
    let mut body = json!({"prompt": prompt, "num_images": 1, "output_format": "png", "resolution": size.name, "aspect_ratio": shape});
    if !pictures.is_empty() {
        let sent = |one: &Picture| format!("data:{};base64,{}", media_type(&one.bytes), STANDARD.encode(&one.bytes));
        body["image_urls"] = pictures.iter().map(sent).collect();
    }
    let queued = asking.json(endpoint(asking.service, model), Some(&body))?;
    // From here it is in fal's queue, and what it made may be charged for whatever becomes of the answer.
    let charged = |trouble: Trouble| Trouble { charged: true, again: false, ..trouble };
    let own = format!("{}/", asking.service.address);
    let at = |name: &str| {
        let address = queued[name].as_str().filter(|address| address.starts_with(&own));
        address.map(str::to_owned).ok_or_else(|| asking.unreadable())
    };
    let (status, response) = (at("status_url")?, at("response_url")?);
    let mut done = queued["status"] == "COMPLETED";
    for _ in 0..LOOKS {
        if done {
            break;
        }
        asking.web.rest(LOOK_EVERY);
        match asking.json(status.clone(), None) {
            Ok(state) => done = state["status"] == "COMPLETED",
            // One look missed is no failure: the picture is being made all the same.
            Err(trouble) if trouble.over => return Err(charged(trouble)),
            Err(_) => {}
        }
    }
    if !done {
        return Err(charged(Trouble::new(format!(
            "{} had not finished after {} minutes",
            asking.service.name,
            WHOLE.as_secs() / 60
        ))));
    }
    let answer = asking.json(response, None).map_err(charged)?;
    let address = answer["images"][0]["url"].as_str().filter(|address| address.starts_with("https://"));
    let address = address.ok_or_else(|| asking.unreadable())?.to_owned();
    let fetched = asking.web.send(&Call { address, ..Call::default() });
    match fetched {
        Ok((200, bytes)) => {
            let ending = picture_ending(&bytes).ok_or_else(|| asking.unreadable())?;
            Ok(Made { bytes, ending, spent: None })
        }
        Ok((status, _)) => {
            Err(charged(Trouble::new(format!("the picture was made and could not be fetched ({status})"))))
        }
        Err((problem, _)) => {
            Err(charged(Trouble::new(format!("the picture was made and could not be fetched ({problem})"))))
        }
    }
}

fn eleven(asking: &Asking, maker: &Maker, prompt: &str, seconds: f64, looped: bool) -> Result<Made, Trouble> {
    let body = json!({"text": prompt, "model_id": maker.model, "duration_seconds": seconds, "loop": looped});
    let address = endpoint(asking.service, "sound-generation?output_format=mp3_44100_128");
    let bytes = asking.call(address, "application/json", Some(body.to_string().into_bytes()))?;
    if !is_mp3(&bytes) {
        return Err(asking.unreadable());
    }
    Ok(Made { bytes, ending: "mp3", spent: None })
}

#[cfg(test)]
#[path = "tests/ai_make.rs"]
mod tests;
