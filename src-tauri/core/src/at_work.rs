//! The tool kit's readings at work now: named, so a page that waits can say what is in the way and offer to stop it (0.205.0), and
//! so the program can end them as it closes (0.142.1; the owner's screenshots, 4 Dec 2026). One left behind kept the installer of an
//! update waiting for an answer nobody would read. **Only what the kit's manifest says reads is ever here, so only that is ever
//! ended**: a tool that builds, installs or writes goes on until it is done, and the installer waits for it.

use crate::lanes::Place;
use crate::process::{Tied, end_tree_of};
use serde::Serialize;
use std::collections::BTreeMap;
use std::process::Child;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use std::time::{Duration, Instant};

/// Something a reading waits for, as the page says it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct InTheWay {
    /// What Stop it sends back; none for a run that is not this program's to stop.
    pub id: Option<u64>,
    /// The tool and its report ("connections around"); empty for a run of someone else's.
    pub what: String,
    /// What it last said it was doing.
    pub doing: String,
    pub seconds: u64,
}

/// One reading, from its start until its answer.
#[derive(Debug)]
struct Entry {
    what: String,
    began: Instant,
    doing: Mutex<String>,
    /// Its process, once it has one, and what holds it to this program. A plugin's report has neither: it is ended by its plugin.
    process: Mutex<Option<(u32, Option<Arc<Tied>>)>>,
    plugin: Option<String>,
    /// Its turn among the slow readings, when it holds one.
    place: Option<Arc<Place>>,
    stopped: AtomicBool,
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

impl Entry {
    fn shown(&self, id: u64) -> InTheWay {
        InTheWay {
            id: Some(id),
            what: self.what.clone(),
            doing: lock(&self.doing).clone(),
            seconds: self.began.elapsed().as_secs(),
        }
    }

    /// Ends its process and everything that started, at once.
    fn end(&self) {
        if let Some((pid, tied)) = &*lock(&self.process) {
            match tied {
                Some(tied) => tied.end(),
                None => end_tree_of(*pid),
            }
        }
    }
}

#[derive(Debug, Default)]
struct Now {
    next: u64,
    readings: BTreeMap<u64, Arc<Entry>>,
    closing: bool,
}

#[derive(Debug, Default)]
pub struct AtWork(Mutex<Now>);

/// Those of this program.
pub static HERE: AtWork = AtWork(Mutex::new(Now { next: 0, readings: BTreeMap::new(), closing: false }));

/// One reading, for as long as it is held.
#[derive(Debug)]
pub struct Reading<'a> {
    of: &'a AtWork,
    id: u64,
    entry: Arc<Entry>,
}

impl Drop for Reading<'_> {
    fn drop(&mut self) {
        self.of.now().readings.remove(&self.id);
    }
}

impl Reading<'_> {
    /// The process that does the reading, held to this program (`process::Tied`). **Let go of the reading before the process**, whose
    /// number is its own only until then. One that started while the program was closing ends at once. `held` is what holds one begun
    /// beforehand already (0.215.0).
    pub fn runs(&self, child: &Child, held: Option<Tied>) -> Option<Arc<Tied>> {
        let tied = held.or_else(|| Tied::to(child)).map(Arc::new);
        *lock(&self.entry.process) = Some((child.id(), tied.clone()));
        if self.of.now().closing {
            self.entry.end();
        }
        tied
    }

    /// What it says it is doing now.
    pub fn doing(&self, words: &str) {
        words.clone_into(&mut lock(&self.entry.doing));
    }

    /// Whether the person stopped it.
    pub fn stopped(&self) -> bool {
        self.entry.stopped.load(Ordering::SeqCst)
    }
}

impl AtWork {
    fn now(&self) -> MutexGuard<'_, Now> {
        lock(&self.0)
    }

    /// Counts a reading as at work, by its tool and report, holding `place` among the slow ones.
    pub fn begin(&self, what: String, plugin: Option<String>, place: Option<Arc<Place>>) -> Reading<'_> {
        let entry = Arc::new(Entry {
            what,
            began: Instant::now(),
            doing: Mutex::default(),
            process: Mutex::default(),
            plugin,
            place,
            stopped: AtomicBool::new(false),
        });
        let mut now = self.now();
        now.next += 1;
        let id = now.next;
        now.readings.insert(id, entry.clone());
        Reading { of: self, id, entry }
    }

    /// The readings that hold a turn among the slow ones, the longest at work first.
    pub fn holding_turns(&self) -> Vec<InTheWay> {
        let holds = |entry: &Entry| entry.place.as_ref().is_some_and(|place| place.held());
        self.now().readings.iter().filter(|(_, entry)| holds(entry)).map(|(id, entry)| entry.shown(*id)).collect()
    }

    /// Who the process `pid` is, for a reading that waits for it: one of these, or someone else's run, waited for this long.
    pub fn process(&self, pid: u32, waited: Duration) -> InTheWay {
        let ours = |entry: &Entry| lock(&entry.process).as_ref().is_some_and(|(id, _)| *id == pid);
        let now = self.now();
        now.readings.iter().find(|(_, entry)| ours(entry)).map_or_else(
            || InTheWay { id: None, what: String::new(), doing: String::new(), seconds: waited.as_secs() },
            |(id, entry)| entry.shown(*id),
        )
    }

    /// Stops one reading, on the person's press; whoever waits for its answer hears that it was stopped. False when it was done already.
    pub fn stop(&self, id: u64) -> bool {
        let Some(entry) = self.now().readings.get(&id).cloned() else { return false };
        entry.stopped.store(true, Ordering::SeqCst);
        if let Some(plugin) = &entry.plugin {
            crate::plugin_tools::stop_reports(plugin);
        }
        true
    }

    /// Ends every reading, and any that starts after this.
    pub fn end(&self) {
        let mut now = self.now();
        now.closing = true;
        // Held throughout, so none of them is done with, and its number another's, before it was ended.
        for entry in now.readings.values() {
            entry.end();
        }
    }

    /// The program did not close after all: readings may start again.
    pub fn stay(&self) {
        self.now().closing = false;
    }
}

#[cfg(test)]
#[path = "tests/at_work.rs"]
mod tests;
