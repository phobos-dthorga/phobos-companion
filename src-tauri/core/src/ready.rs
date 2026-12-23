//! Runs of the tool kit begun before they are asked (0.215.0; phobos-rimworld's slice sp-s5, `docs/development/companion-speed.md`
//! there, SP21 to SP25): Python started and the kit's opening read, waiting for its words. **Each answers once**, so nothing of one
//! question is ever left for the next, and an ordinary run starts whenever none can be used.
//!
//! - **Only a reading is given one** (`kit::run_with_input`): what writes, builds or is the person's to press starts afresh.
//! - **Never an old kit.** Each is begun under a *key*: the kit's files, the folders of games' own tools and this program's own
//!   environment. One whose key moved is ended unasked.
//! - **None is in the way.** They begin once the first page is ready, go while the PC runs short of memory, and are all ended, and
//!   seen to end, before an update installs: Windows writes over no Python that runs.
//!
//! The kit's compiled files are kept here too (`compiled`): in the tools' cache, never beside the kit.

use crate::process::Tied;
use crate::{activity, changed, kit, page_times};
use std::collections::VecDeque;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Child, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Mutex, MutexGuard, OnceLock, PoisonError};
use std::time::{Duration, Instant};
use std::{env, fs, thread};

/// How many wait, as many as the slow readings' turns (the owner's card sp-ready-form, 23 Dec 2026).
pub const AT_ONCE: usize = 3;
/// One that waited longer is replaced (agent default).
const OLDEST: Duration = Duration::from_secs(60 * 60);
/// How often those that wait are looked over.
const LOOK_EVERY: Duration = Duration::from_secs(30);
/// After this many in a row were gone before they were asked, no more are begun until the key moves, or for a while: a kit without the
/// switch, or a guard on the PC that ends them.
const GIVE_UP: usize = AT_ONCE;
const GIVE_UP_FOR: Duration = Duration::from_secs(10 * 60);
/// Words longer than this go to an ordinary run, so writing them never waits: a pipe holds 64 KB.
const LONGEST: usize = 32 * 1024;
/// Less of the PC's memory free than one part in this is short of it, as for the pages kept (`src/lib/shell/keep.ts`).
const SHORT_PART: u64 = 10;
/// The kit's switch and its folder's name (phobos-modkit `ready.py`).
const SWITCH: &str = "--ready";
const FOLDER: &str = "companion-compiled";

/// One that waits. Dropped, it is ended, and its end waited for.
#[derive(Debug)]
struct Run {
    child: Option<Child>,
    tied: Option<Tied>,
    key: String,
    began: Instant,
}

impl Drop for Run {
    fn drop(&mut self) {
        let Some(mut child) = self.child.take() else { return };
        // It started nothing of its own, but a Python on the PATH may be a small program that starts the real one.
        if let Some(tied) = &self.tied {
            tied.end();
        }
        let _ = child.kill();
        let _ = child.wait();
    }
}

impl Run {
    fn begin(key: String) -> Option<Self> {
        let mut command = kit::kit_command(&[SWITCH.to_owned()], true).ok()?;
        let child = command.stdin(Stdio::piped()).spawn().ok()?;
        let tied = Tied::to(&child);
        Some(Self { child: Some(child), tied, key, began: Instant::now() })
    }

    fn waits(&mut self) -> bool {
        self.child.as_mut().is_some_and(|child| matches!(child.try_wait(), Ok(None)))
    }

    /// Gives it its words; None when it was gone before it had them.
    fn told(mut self, line: &[u8]) -> Option<Given> {
        if !self.waits() {
            return None;
        }
        let child = self.child.as_mut()?;
        // Its input ends with its words, as this end of it is dropped here.
        child.stdin.take()?.write_all(line).ok()?;
        Some(Given { child: self.child.take()?, tied: self.tied.take() })
    }
}

/// One that has its words, to be followed as any run is.
#[derive(Debug)]
pub struct Given {
    pub child: Child,
    pub tied: Option<Tied>,
}

#[derive(Debug, Default)]
struct Inside {
    /// Whether any may wait: from the first page until the program closes.
    open: bool,
    /// The program closes, or an update installs: a page that gets ready meanwhile begins none.
    closing: bool,
    waiting: VecDeque<Run>,
    /// How many in a row were gone before they were asked, and the key they were begun under.
    gone: usize,
    last_gone: Option<Instant>,
    key: String,
}

#[derive(Debug)]
pub struct Ready {
    inside: Mutex<Inside>,
    /// Held by the one that begins them, so there are never more than there should be, and so ending them all waits for it.
    filling: Mutex<()>,
    looked_after: AtomicBool,
    used: AtomicU64,
}

/// The program's own.
pub static HERE: Ready = Ready::new();

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

/// What a run begun now would have been begun with; None when the kit cannot be read. The environment is in it since Setup reads the
/// PATH afresh after a program was installed.
fn key() -> Option<String> {
    kit::made_by().map(|kit| changed::print((kit, env::vars_os().collect::<Vec<_>>())))
}

fn short_of_memory() -> bool {
    activity::recent().last().is_some_and(|now| {
        now.memory_total > 0 && now.memory_total.saturating_sub(now.memory_used) < now.memory_total / SHORT_PART
    })
}

impl Ready {
    const fn new() -> Self {
        Self {
            inside: Mutex::new(Inside {
                open: false,
                closing: false,
                waiting: VecDeque::new(),
                gone: 0,
                last_gone: None,
                key: String::new(),
            }),
            filling: Mutex::new(()),
            looked_after: AtomicBool::new(false),
            used: AtomicU64::new(0),
        }
    }

    /// The first page is ready: from now on some wait. Said again, nothing more happens.
    pub fn open(&'static self) {
        let mut inside = lock(&self.inside);
        if inside.open || inside.closing {
            return;
        }
        inside.open = true;
        drop(inside);
        thread::spawn(|| self.fill());
        if !self.looked_after.swap(true, Ordering::SeqCst) {
            thread::spawn(|| {
                loop {
                    thread::sleep(LOOK_EVERY);
                    self.look_over(OLDEST, short_of_memory());
                }
            });
        }
    }

    /// Begins as many as are missing, one after the other.
    fn fill(&self) {
        let _one = lock(&self.filling);
        while lock(&self.inside).open && !short_of_memory() {
            let Some(key) = key() else { return };
            let mut inside = lock(&self.inside);
            if inside.key != key || inside.last_gone.is_some_and(|at| at.elapsed() > GIVE_UP_FOR) {
                inside.key.clone_from(&key);
                inside.gone = 0;
            }
            if inside.waiting.len() >= AT_ONCE || inside.gone >= GIVE_UP {
                return;
            }
            drop(inside);
            let Some(run) = Run::begin(key) else { return };
            let mut inside = lock(&self.inside);
            if !inside.open {
                drop(inside);
                // Dropped before `filling` is let go of, so whoever ends them all sees this one end too.
                drop(run);
                return;
            }
            inside.waiting.push_back(run);
        }
    }

    /// One begun beforehand, given these words, when there is one that can be used. The next is begun in its place.
    pub fn take(&'static self, words: &[String]) -> Option<Given> {
        if !lock(&self.inside).open {
            return None;
        }
        let mut line = serde_json::to_vec(words).ok().filter(|line| line.len() < LONGEST)?;
        line.push(b'\n');
        let key = key()?;
        let mut given = None;
        while given.is_none() {
            // Each is let go of with nothing held, as ending one takes a moment.
            let Some(run) = lock(&self.inside).waiting.pop_front() else { break };
            if run.key != key || run.began.elapsed() > OLDEST {
                continue;
            }
            given = run.told(&line);
            let mut inside = lock(&self.inside);
            inside.gone = if given.is_some() { 0 } else { inside.gone + 1 };
            inside.last_gone = Some(Instant::now());
        }
        if given.is_some() {
            self.used.fetch_add(1, Ordering::SeqCst);
        }
        thread::spawn(|| self.fill());
        given
    }

    /// Ends those that are too old, that were begun with something that changed since, or all while memory is short, and begins others.
    #[doc(hidden)]
    pub fn look_over(&self, oldest: Duration, short: bool) {
        let key = key();
        let mut inside = lock(&self.inside);
        let (stay, go): (VecDeque<Run>, Vec<Run>) =
            inside.waiting.drain(..).fold((VecDeque::new(), Vec::new()), |(mut stay, mut go), run| {
                if !short && Some(&run.key) == key.as_ref() && run.began.elapsed() <= oldest {
                    stay.push_back(run);
                } else {
                    go.push(run);
                }
                (stay, go)
            });
        inside.waiting = stay;
        drop(inside);
        drop(go);
        if !short {
            self.fill();
        }
    }

    /// Lets those that wait go, when what they were begun with changed or memory runs short. Others are begun when it is time.
    pub fn let_go(&self) {
        let gone = std::mem::take(&mut lock(&self.inside).waiting);
        drop(gone);
    }

    /// Ends them all and begins no more: the program closes, or an update installs. **None runs once this returns.**
    pub fn end(&self) {
        let mut inside = lock(&self.inside);
        (inside.open, inside.closing) = (false, true);
        drop(inside);
        let _none_begins = lock(&self.filling);
        self.let_go();
    }

    /// The program did not close after all: some may wait again.
    pub fn stay(&'static self) {
        let mut inside = lock(&self.inside);
        (inside.closing, inside.gone) = (false, 0);
        drop(inside);
        self.open();
    }

    /// How many readings one of these answered, in this run of the program.
    pub fn used(&self) -> u64 {
        self.used.load(Ordering::SeqCst)
    }

    /// The processes that wait now, for tests.
    #[doc(hidden)]
    pub fn waiting(&self) -> Vec<u32> {
        lock(&self.inside).waiting.iter().filter_map(|run| run.child.as_ref().map(Child::id)).collect()
    }
}

/// Where this version keeps the kit's compiled files: the tools' cache. **By version**, as Python knows a file it compiled only by its
/// size and time, and an update may bring another file with both the same.
fn compiled_in(cache: &Path, version: &str) -> PathBuf {
    cache.join(FOLDER).join(version)
}

/// The folder, once the program knows where it is installed. Worked out once: it moves with its setting at the next start.
pub fn compiled() -> Option<&'static Path> {
    static KEPT: OnceLock<PathBuf> = OnceLock::new();
    let installed = crate::installed()?;
    Some(KEPT.get_or_init(|| {
        let folder = compiled_in(&page_times::tools_cache(&installed.data), &installed.version);
        in_use(&folder);
        folder
    }))
}

/// Marks a folder as used today: Clean up goes by its time, which only something coming or going in it moves. A folder that can't be
/// written keeps nothing, and the kit runs all the same.
fn in_use(folder: &Path) {
    let mark = folder.join("in-use");
    if fs::create_dir_all(folder).is_ok() && fs::write(&mark, "").is_ok() {
        let _ = fs::remove_file(&mark);
    }
}

#[cfg(test)]
#[path = "tests/ready.rs"]
mod tests;
