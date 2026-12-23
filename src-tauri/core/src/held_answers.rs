//! Answers held in memory for this run of the program (0.213.0; phobos-rimworld's slice sp-s3.5, `docs/development/companion-speed.md`
//! there, SP18): a reading asked again when nothing it reads has changed is answered from here, without the kit.
//!
//! Each is held with a **print**: a word for everything it depends on, taken before it was read, so a change made while it was being
//! read is seen the next time. **Only an answer whose whole print can be taken is held here**: never one that says whether a program
//! runs, or that goes online (`kept_answers::STEADY` in the program says which).
//!
//! What is held has a ceiling, the least recently used let go first, and all of it goes when the PC runs short of memory.

use serde_json::Value;
use std::collections::HashMap;
use std::sync::{LazyLock, Mutex, MutexGuard, PoisonError};

/// The most held at once, as the answers' own text: 32 MB, an authored value. In memory an answer takes a few times its text.
pub const MOST_BYTES: usize = 32 * 1024 * 1024;

#[derive(Debug)]
struct Held {
    print: String,
    answer: Value,
    bytes: usize,
    used: u64,
}

#[derive(Debug, Default)]
struct Inside {
    held: HashMap<String, Held>,
    bytes: usize,
    clock: u64,
}

impl Inside {
    fn let_go(&mut self, name: &str) {
        if let Some(gone) = self.held.remove(name) {
            self.bytes -= gone.bytes;
        }
    }
}

#[derive(Debug)]
pub struct HeldAnswers {
    most: usize,
    inside: Mutex<Inside>,
}

impl HeldAnswers {
    pub fn new(most: usize) -> Self {
        Self { most, inside: Mutex::default() }
    }

    fn inside(&self) -> MutexGuard<'_, Inside> {
        self.inside.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// The answer held under this name, when everything it depends on is as it was; one that no longer holds is let go.
    pub fn get(&self, name: &str, print: &str) -> Option<Value> {
        let mut inside = self.inside();
        inside.clock += 1;
        let now = inside.clock;
        if let Some(held) = inside.held.get_mut(name).filter(|held| held.print == print) {
            held.used = now;
            return Some(held.answer.clone());
        }
        inside.let_go(name);
        None
    }

    /// Holds an answer in place of the last of its name, letting the least recently used go until all fit.
    pub fn put(&self, name: &str, print: String, answer: &Value, bytes: usize) {
        let mut inside = self.inside();
        inside.let_go(name);
        if bytes > self.most {
            return;
        }
        while inside.bytes + bytes > self.most {
            let Some(oldest) = inside.held.iter().min_by_key(|(_, held)| held.used).map(|(name, _)| name.clone())
            else {
                break;
            };
            inside.let_go(&oldest);
        }
        inside.clock += 1;
        let used = inside.clock;
        inside.bytes += bytes;
        inside.held.insert(name.to_owned(), Held { print, answer: answer.clone(), bytes, used });
    }

    /// Lets everything go.
    pub fn clear(&self) {
        *self.inside() = Inside::default();
    }
}

/// The program's own.
pub static HERE: LazyLock<HeldAnswers> = LazyLock::new(|| HeldAnswers::new(MOST_BYTES));

#[cfg(test)]
#[path = "tests/held_answers.rs"]
mod tests;
