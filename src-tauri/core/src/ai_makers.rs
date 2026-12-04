//! What an AI service charges, and what each maker of pictures and sounds can make (0.142.0; `docs/plugin-abilities.md`, An AI service
//! asked through the Companion). Game-free.
//!
//! **The table is data** (`config/ai-makers.json`), with the day its prices were read. A plugin's job may ask an AI service only for what
//! has a price here: the person is shown the most it could cost before they say yes. Money is counted in whole millionths of a US dollar
//! and always rounded up. A dollar for a million tokens is one such millionth for each token, so a price is used as the table says it.

use crate::ai;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::sync::OnceLock;

const TABLE: &str = include_str!("../../../config/ai-makers.json");
/// What every request adds to the words in it, at most, in tokens: who is speaking, and where each part ends.
const AROUND: usize = 200;
/// How far the shape asked for may be from the nearest a maker offers, as a share of it.
const NEAR: f64 = 0.015;

/// A picture's quality, where its maker has any.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Quality {
    Low,
    Medium,
    High,
}

impl Quality {
    pub fn word(self) -> &'static str {
        match self {
            Quality::Low => "low",
            Quality::Medium => "medium",
            Quality::High => "high",
        }
    }
}

/// What a maker is asked to make once.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Wanted<'a> {
    /// `pictures`: how many it is sent to go by.
    Picture {
        prompt: &'a str,
        width: u32,
        height: u32,
        quality: Option<Quality>,
        pictures: usize,
    },
    Sound {
        prompt: &'a str,
        seconds: f64,
        looped: bool,
    },
}

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Table {
    version: u64,
    #[serde(rename = "description")]
    _description: String,
    /// The day its prices were read.
    pub prices_read: String,
    words: Vec<WordPrice>,
    pub makers: Vec<Maker>,
}

/// What one model charges for a million tokens, read and written.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct WordPrice {
    service: String,
    model: String,
    input: f64,
    output: f64,
}

impl WordPrice {
    /// The most one question could cost. No model counts more tokens than its words have bytes.
    pub fn most(&self, asked_bytes: usize, most_tokens: u32) -> u64 {
        self.cost((asked_bytes + AROUND) as u64, u64::from(most_tokens))
    }

    pub fn cost(&self, input: u64, output: u64) -> u64 {
        up(input as f64 * self.input + output as f64 * self.output)
    }
}

/// One thing that makes a picture or a sound.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Maker {
    /// What a plugin's plan calls it.
    pub id: String,
    pub name: String,
    /// The AI service it is asked through, by its id.
    pub service: String,
    /// The service's own name for it.
    pub model: String,
    /// Whether a real request was ever compared with its price.
    pub measured: bool,
    pub by: By,
}

/// How a maker is asked and what it charges.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(tag = "shape", rename_all = "kebab-case", rename_all_fields = "camelCase", deny_unknown_fields)]
pub enum By {
    OpenaiPicture {
        text_in: f64,
        picture_in: f64,
        picture_out: f64,
        grid: BTreeMap<Quality, u32>,
        picture_tokens: u32,
        most_pictures: usize,
    },
    FalPicture {
        with_pictures: Option<String>,
        sizes: Vec<Size>,
        shapes: Vec<String>,
        most_pictures: usize,
        needs_picture: bool,
    },
    ElevenSound {
        per_second: f64,
    },
}

/// One size a maker offers: its name, its longest side, and what one picture of it costs.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Size {
    pub name: String,
    pub side: u32,
    pub dollars: f64,
}

/// A part of a millionth of a dollar counts as a whole one; what floating point adds to a whole one doesn't.
fn up(millionths: f64) -> u64 {
    (millionths - 1e-6).ceil().max(0.0) as u64
}

impl Maker {
    /// The most it could charge for this once, when it can make it at all; else why it can't.
    pub fn most(&self, wanted: &Wanted) -> Result<u64, String> {
        match (&self.by, wanted) {
            (By::OpenaiPicture { .. }, Wanted::Picture { width, height, quality, pictures, prompt }) => {
                self.most_openai((*width, *height), quality.unwrap_or(Quality::Medium), *pictures, prompt.len())
            }
            (By::FalPicture { .. }, Wanted::Picture { width, height, quality, pictures, .. }) => {
                if quality.is_some() {
                    return Err(format!("{} has no qualities to choose from; leave quality out", self.name));
                }
                self.fal_size(*width, *height, *pictures).map(|(size, _)| up(size.dollars * 1e6))
            }
            (By::ElevenSound { per_second }, Wanted::Sound { seconds, .. }) => Ok(up(per_second * 1e6 * seconds)),
            (By::ElevenSound { .. }, _) => Err(format!("{} makes sounds, and no pictures", self.name)),
            _ => Err(format!("{} makes pictures, and no sounds", self.name)),
        }
    }

    fn pictures(&self, sent: usize, most: usize) -> Result<(), String> {
        (sent <= most).then_some(()).ok_or_else(|| format!("{} goes by at most {most} pictures", self.name))
    }

    fn most_openai(&self, size: (u32, u32), quality: Quality, sent: usize, asked: usize) -> Result<u64, String> {
        let By::OpenaiPicture { text_in, picture_in, picture_out, grid, picture_tokens, most_pictures } = &self.by
        else {
            return Err(format!("{} is not asked this way", self.name));
        };
        self.pictures(sent, *most_pictures)?;
        let (width, height) = size;
        let (short, long) = (width.min(height), width.max(height));
        let area = u64::from(width) * u64::from(height);
        if width % 16 != 0
            || height % 16 != 0
            || long > 3840
            || long > 3 * short
            || !(655_360..=8_294_400).contains(&area)
        {
            return Err(format!(
                "{} makes pictures from 655,360 to 8,294,400 pixels, with sides up to 3840 that divide by 16 and a shape up to 3:1; \
                 {width}x{height} is none of those",
                self.name
            ));
        }
        let across = f64::from(*grid.get(&quality).ok_or_else(|| format!("{} has no such quality", self.name))?);
        let down = (across * f64::from(short) / f64::from(long) + 0.5).floor();
        let written = (across * down * (2_000_000.0 + area as f64) / 4_000_000.0 - 1e-9).ceil();
        let read = (asked + AROUND) as f64 * text_in + sent as f64 * f64::from(*picture_tokens) * picture_in;
        Ok(up(read + written * picture_out))
    }

    /// What OpenAI says a picture took: words and pictures read, and the picture written, in tokens.
    pub fn openai_cost(&self, text: u64, pictures: u64, written: u64) -> Option<u64> {
        let By::OpenaiPicture { text_in, picture_in, picture_out, .. } = &self.by else { return None };
        Some(up(text as f64 * text_in + pictures as f64 * picture_in + written as f64 * picture_out))
    }

    /// The smallest size of fal's that holds what is asked, and its name for the shape. A shape it doesn't offer is refused, never bent.
    pub fn fal_size(&self, width: u32, height: u32, sent: usize) -> Result<(&Size, &str), String> {
        let By::FalPicture { sizes, shapes, most_pictures, needs_picture, .. } = &self.by else {
            return Err(format!("{} is not asked this way", self.name));
        };
        self.pictures(sent, *most_pictures)?;
        if *needs_picture && sent == 0 {
            return Err(format!("{} needs a picture to go by", self.name));
        }
        let long = width.max(height);
        let size = sizes.iter().find(|size| size.side >= long);
        let size = size.ok_or_else(|| format!("{} makes no picture {long} pixels long", self.name))?;
        let wanted = f64::from(width) / f64::from(height);
        let off = |shape: &str| shape_of(shape).map_or(f64::MAX, |offered| (offered - wanted).abs() / wanted);
        let nearest = shapes.iter().min_by(|a, b| off(a).total_cmp(&off(b)));
        match nearest {
            Some(shape) if off(shape) <= NEAR => Ok((size, shape)),
            Some(shape) => {
                Err(format!("{} makes no {width}x{height} picture; the nearest shape it offers is {shape}", self.name))
            }
            None => Err(format!("{} offers no shape", self.name)),
        }
    }
}

fn shape_of(shape: &str) -> Option<f64> {
    let (across, up) = shape.split_once(':')?;
    let (across, up): (f64, f64) = (across.parse().ok()?, up.parse().ok()?);
    (across > 0.0 && up > 0.0).then(|| across / up)
}

/// A table, checked: each price above nothing, each model and maker once, and each with a service of its own kind.
pub fn checked_table(text: &str) -> Result<Table, String> {
    let table: Table =
        serde_json::from_str(text).map_err(|why| format!("the table of makers could not be read: {why}"))?;
    let dear = |dollars: &f64| dollars.is_finite() && *dollars > 0.0;
    if table.version != 1 || table.prices_read.len() != 10 {
        return Err("the table of makers is not one this version reads".into());
    }
    let mut seen = BTreeSet::new();
    for word in &table.words {
        let known = ai::service(&word.service).is_ok_and(|service| service.kind() == ai::Kind::Key);
        if !known || !dear(&word.input) || !dear(&word.output) || !seen.insert((&word.service, &word.model)) {
            return Err(format!("the price of {} is not one the program can use", word.model));
        }
    }
    let mut seen = BTreeSet::new();
    for maker in &table.makers {
        let api = ai::service(&maker.service).map(|service| service.api);
        let right = match &maker.by {
            By::OpenaiPicture { text_in, picture_in, picture_out, grid, .. } => {
                api == Ok(ai::Api::Openai)
                    && [text_in, picture_in, picture_out].into_iter().all(dear)
                    && grid.len() == 3
            }
            By::FalPicture { sizes, shapes, .. } => {
                api == Ok(ai::Api::Fal)
                    && !sizes.is_empty()
                    && sizes.iter().all(|size| dear(&size.dollars))
                    && sizes.is_sorted_by_key(|size| size.side)
                    && shapes.iter().all(|shape| shape_of(shape).is_some())
            }
            By::ElevenSound { per_second } => api == Ok(ai::Api::Elevenlabs) && dear(per_second),
        };
        if !right || !seen.insert(&maker.id) {
            return Err(format!("the maker {} is not one the program can use", maker.id));
        }
    }
    Ok(table)
}

/// The table this program came with.
pub fn table() -> &'static Table {
    static FOUND: OnceLock<Table> = OnceLock::new();
    FOUND.get_or_init(|| {
        checked_table(TABLE).unwrap_or(Table {
            version: 1,
            _description: String::new(),
            prices_read: String::new(),
            words: Vec::new(),
            makers: Vec::new(),
        })
    })
}

pub fn maker(id: &str) -> Result<&'static Maker, String> {
    let makers = &table().makers;
    makers.iter().find(|maker| maker.id == id).ok_or_else(|| {
        let known: Vec<&str> = makers.iter().map(|maker| maker.id.as_str()).collect();
        format!("this Companion knows no maker called {id}; it knows {}", known.join(", "))
    })
}

/// What a model on a service charged per use costs, by its exact name, or that name with a date after it.
pub fn word_price(service: &str, model: &str) -> Option<&'static WordPrice> {
    let model = model.strip_prefix("models/").unwrap_or(model);
    let dated = |rest: &str| {
        rest.len() >= 9 && rest.starts_with('-') && rest[1..].bytes().all(|b| b.is_ascii_digit() || b == b'-')
    };
    table().words.iter().find(|one| {
        one.service == service
            && model.strip_prefix(one.model.as_str()).is_some_and(|rest| rest.is_empty() || dated(rest))
    })
}

/// What an answer in words cost, where the service said how many tokens it took and their price is known.
pub fn spent(service: &str, model: &str, input: Option<u64>, output: Option<u64>) -> Option<u64> {
    word_price(service, model).zip(input).zip(output).map(|((price, input), output)| price.cost(input, output))
}

#[cfg(test)]
#[path = "tests/ai_makers.rs"]
mod tests;
