//! The tool kit's readings at work now, so the program can end them as it closes (0.142.1; the owner's screenshots, 4 Dec 2026). One left
//! behind kept the installer of an update waiting for an answer nobody would read. **Only what the kit's manifest says reads is ever
//! ended**: a tool that builds, installs or writes goes on until it is done, and the installer waits for it.

use crate::process::end_tree_of;
use std::collections::BTreeSet;
use std::sync::{Mutex, MutexGuard, PoisonError};

#[derive(Debug, Default)]
struct Now {
    readings: BTreeSet<u32>,
    closing: bool,
}

#[derive(Debug, Default)]
pub struct AtWork(Mutex<Now>);

/// Those of this program.
pub static HERE: AtWork = AtWork(Mutex::new(Now { readings: BTreeSet::new(), closing: false }));

/// One reading, for as long as it is held. **Hold it for less long than its process**, whose number is its own only until then.
#[derive(Debug)]
pub struct Reading<'a> {
    of: &'a AtWork,
    id: u32,
}

impl Drop for Reading<'_> {
    fn drop(&mut self) {
        self.of.now().readings.remove(&self.id);
    }
}

impl AtWork {
    fn now(&self) -> MutexGuard<'_, Now> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// Counts a process that only reads as at work. One that started while the program was closing ends at once.
    pub fn begin(&self, id: u32) -> Reading<'_> {
        let closing = {
            let mut now = self.now();
            now.readings.insert(id);
            now.closing
        };
        if closing {
            end_tree_of(id);
        }
        Reading { of: self, id }
    }

    /// Ends every reading, and any that starts after this.
    pub fn end(&self) {
        let mut now = self.now();
        now.closing = true;
        // Held throughout, so none of them is done with, and its number another's, before it was ended.
        for id in &now.readings {
            end_tree_of(*id);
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
