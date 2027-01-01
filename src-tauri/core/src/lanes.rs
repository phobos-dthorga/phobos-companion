//! Which kit runs wait their turn (0.116.0; the owner's speed round of 28 Nov 2026, "Queue heavy work"). Measured on the owner's
//! PC, a page's slow reading took three to four times as long while a dozen others ran beside it, so the slow readings now take
//! turns.
//!
//! - **Free**, every run unless a command says otherwise: as before, never waits. Presses, writes and the long runs (a memory watch,
//!   a snapshot) stay here, so a queue can never hold up something the person asked to happen.
//! - **Read**, the slow page readings: at most [`READS_AT_ONCE`] at a time, the rest in the order they asked.
//! - **Background**, readings the program asks by itself (the warm-up): as many at once as the person chose (0.158.0; the owner's
//!   card of 7 Dec 2026, "As a setting": 1, 2 or 3, starting at [`AHEAD_AT_ONCE`]), and only while no Read is waiting, so a page
//!   the person opens never queues behind one. A Read never waits for a Background run. Since 0.157.0 a reading ahead holds its
//!   turn for the whole reading (`whole`), not for each kit run in it, so readings ahead never take turns about and all finish
//!   late; they start in the order asked.
//! - **Panel** (0.246.0; phobos-rimworld's slice sp-s6.3), what the panel beside every page asks (Follow along): turns of the
//!   Background lane, taken before any reading ahead and never before a page. Three of its readings held every page's turn for 40 s
//!   after a start.
//! - **Joined** (0.157.0, [`Readings`]): a reading asked again while the same one is already asked ahead joins it rather than
//!   running twice; a page's reading joins one already running ahead, and runs at once, in the Read lane, for one still waiting
//!   its turn, whose answer it then gives that one too. Since 0.213.0 a page's reading is joined as well, by another page's part or
//!   by one asked ahead a moment later, **unless something changed after it began** (`stands`): a reading asked after a press never
//!   takes an answer from before it. A reading the person pressed for (`fresh`, 0.217.0) joins only another one pressed for.
//!
//! - **A turn can be given up early** (0.205.0, [`step_aside`]): a run far past its usual time lets a waiting one go, and reads on
//!   without its turn, so one that is stuck never holds up every page (`watched`).
//!
//! - **Quiet** (0.253.0, [`Queue::set_quiet`]; phobos-rimworld's slice sp-s10): while a game on the person's list runs (`playing`), what runs
//!   behind the pages goes one at a time whatever was chosen, and a reading ahead waits [`QUIET_REST`] after the last one ended. The
//!   Panel's readings take no rest, and Read and Free are as ever: what the person opens or presses is never slowed.
//!
//! The lane belongs to the worker thread running the request (`within`), so the modules below the commands never pass it along.

use crate::failure::{Failure, FailureCode};
use serde_json::Value;
use std::cell::{Cell, RefCell};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Condvar, LazyLock, Mutex, MutexGuard, Weak};
use std::time::{Duration, Instant};

/// How many slow readings run at once.
pub const READS_AT_ONCE: usize = 3;
/// How many readings ahead run at once until the person chooses (0.158.0; the owner's card of 7 Dec 2026: two finished the
/// start-up readings in about half the time of one, measured on the owner's PC).
pub const AHEAD_AT_ONCE: usize = 2;
/// The choices offered for it.
pub const AHEAD_CHOICES: [usize; 3] = [1, 2, 3];
/// How long readings ahead rest between two while a game runs (0.253.0; agent's choice, for the owner to revise).
pub const QUIET_REST: Duration = Duration::from_secs(15);
/// How often one that waits is told again, since what holds the turns changes while it waits (0.205.0).
const TELL_EVERY: Duration = Duration::from_secs(1);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Lane {
    Free,
    Read,
    Background,
    Panel,
}

thread_local! {
    static LANE: Cell<Lane> = const { Cell::new(Lane::Free) };
    /// Whether this thread already holds a turn for its whole reading (`whole`), so its kit runs take none of their own.
    static HELD: Cell<bool> = const { Cell::new(false) };
    /// The turn this thread runs on now, its whole reading's or one run's own (0.205.0).
    static PLACE: RefCell<Weak<Place>> = const { RefCell::new(Weak::new()) };
}

/// Runs `work` with this thread's kit runs in `lane`, then puts the thread's lane back.
pub fn within<T>(lane: Lane, work: impl FnOnce() -> T) -> T {
    let before = LANE.with(|cell| cell.replace(lane));
    let answer = work();
    LANE.with(|cell| cell.set(before));
    answer
}

/// The lane this thread's kit runs are in now.
pub fn current() -> Lane {
    LANE.with(Cell::get)
}

/// Runs `work` in `lane` on one turn of `queue` held for the whole of it (0.157.0), waiting for the turn first: the kit runs inside
/// take none of their own. For the readings the program asks by itself, so one never takes turns about with another.
pub fn whole_in<T>(queue: &Queue, lane: Lane, work: impl FnOnce() -> T) -> T {
    let turn = queue.take(lane, || {});
    holding(lane, turn, work)
}

/// `whole_in` the program's queue.
pub fn whole<T>(lane: Lane, work: impl FnOnce() -> T) -> T {
    whole_in(&QUEUE, lane, work)
}

/// Runs `work` in `lane` while `turn` is held, then lets the turn go and puts the thread back as it was.
fn holding<T>(lane: Lane, turn: Option<Turn>, work: impl FnOnce() -> T) -> T {
    let held = HELD.with(|cell| cell.replace(turn.is_some()));
    let answer = within(lane, work);
    HELD.with(|cell| cell.set(held));
    drop(turn);
    answer
}

#[derive(Debug, Default)]
struct Counts {
    reads: usize,
    background: usize,
    reads_waiting: usize,
    /// The panel's readings waiting, which go before those ahead (0.246.0).
    panels_waiting: usize,
    /// Readings ahead go in the order they asked: the next ticket to hand out, and the one whose turn is next.
    next_ticket: usize,
    serving: usize,
    /// When the last reading behind the pages ended (0.253.0).
    last_behind: Option<Instant>,
}

impl Counts {
    /// Whether anything waits for a turn.
    fn waited_for(&self) -> bool {
        self.reads_waiting > 0 || self.panels_waiting > 0 || self.next_ticket > self.serving
    }
}

/// Turns for the slow lanes: a count of what runs and waits, and a signal when a turn ends.
#[derive(Debug)]
pub struct Queue {
    limit: usize,
    /// How many readings ahead run at once (0.158.0), from 1 to `limit`.
    ahead: AtomicUsize,
    /// Whether a game runs (0.253.0), and how long a reading ahead then waits after the last.
    quiet: AtomicBool,
    rest: Duration,
    shared: Arc<Shared>,
}

/// What every turn of a queue needs to end.
#[derive(Debug, Default)]
struct Shared {
    counts: Mutex<Counts>,
    ended: Condvar,
}

impl Shared {
    fn counts(&self) -> MutexGuard<'_, Counts> {
        self.counts.lock().unwrap_or_else(std::sync::PoisonError::into_inner)
    }
}

/// One place among those that run at once, until it is let go of: by the turn's end, or early.
#[derive(Debug)]
pub struct Place {
    shared: Arc<Shared>,
    lane: Lane,
    gone: AtomicBool,
}

impl Place {
    /// Whether it still counts among those that run.
    pub fn held(&self) -> bool {
        !self.gone.load(Ordering::SeqCst)
    }

    fn let_go(&self) {
        if self.gone.swap(true, Ordering::SeqCst) {
            return;
        }
        let mut counts = self.shared.counts();
        match self.lane {
            Lane::Read => counts.reads -= 1,
            Lane::Background | Lane::Panel => {
                counts.background -= 1;
                counts.last_behind = Some(Instant::now());
            }
            Lane::Free => {}
        }
        drop(counts);
        self.shared.ended.notify_all();
    }
}

/// A turn held while a run goes on; ending it, by drop, lets the next one go.
#[derive(Debug)]
pub struct Turn(Arc<Place>);

impl Drop for Turn {
    fn drop(&mut self) {
        self.0.let_go();
    }
}

impl Queue {
    pub fn new(limit: usize) -> Self {
        let limit = limit.max(1);
        Self {
            limit,
            ahead: AtomicUsize::new(AHEAD_AT_ONCE.clamp(1, limit)),
            quiet: AtomicBool::new(false),
            rest: QUIET_REST,
            shared: Arc::default(),
        }
    }

    /// Lets this many readings ahead run at once, from 1 to the queue's limit (0.158.0); those waiting look again at once.
    pub fn set_ahead(&self, at_once: usize) {
        self.ahead.store(at_once.clamp(1, self.limit), Ordering::SeqCst);
        drop(self.counts());
        self.shared.ended.notify_all();
    }

    /// Goes quietly from now on, or as chosen again (0.253.0); those waiting look again at once.
    pub fn set_quiet(&self, quiet: bool) {
        if self.quiet.swap(quiet, Ordering::SeqCst) != quiet {
            drop(self.counts());
            self.shared.ended.notify_all();
        }
    }

    fn quiet(&self) -> bool {
        self.quiet.load(Ordering::SeqCst)
    }

    /// How many readings ahead may run at once now.
    pub fn ahead(&self) -> usize {
        if self.quiet() { 1 } else { self.ahead.load(Ordering::SeqCst) }
    }

    /// Whether a reading ahead still rests after the last one: only while quiet.
    fn rests(&self, counts: &Counts) -> bool {
        self.quiet() && counts.last_behind.is_some_and(|ended| ended.elapsed() < self.rest)
    }

    fn counts(&self) -> MutexGuard<'_, Counts> {
        self.shared.counts()
    }

    /// Whether a reading behind the pages must wait: as many run as were chosen, a page waits, or every turn is taken.
    fn behind_pages_full(&self, counts: &Counts) -> bool {
        counts.background >= self.ahead() || counts.reads_waiting > 0 || counts.reads + counts.background >= self.limit
    }

    /// Waits until there is room, telling the one that waits each time it looks. It is told with the counts let go of, as it may take
    /// a moment and looks at who holds the turns.
    fn until_free<'a>(
        &'a self,
        mut counts: MutexGuard<'a, Counts>,
        full: &dyn Fn(&Counts) -> bool,
        told: &mut dyn FnMut(),
    ) -> MutexGuard<'a, Counts> {
        while full(&counts) {
            drop(counts);
            told();
            counts = self.counts();
            if full(&counts) {
                let waited = self.shared.ended.wait_timeout(counts, TELL_EVERY);
                counts = waited.unwrap_or_else(std::sync::PoisonError::into_inner).0;
            }
        }
        counts
    }

    /// A turn in this lane, waiting for it first when the lane is full; None in the Free lane, which never waits. `told` hears
    /// when it has to wait, and again each second while it does, so a page can say why.
    pub fn take(&self, lane: Lane, mut told: impl FnMut()) -> Option<Turn> {
        let mut counts = self.counts();
        match lane {
            Lane::Free => return None,
            Lane::Read => {
                counts.reads_waiting += 1;
                let full = |counts: &Counts| counts.reads >= self.limit;
                counts = self.until_free(counts, &full, &mut told);
                counts.reads_waiting -= 1;
                counts.reads += 1;
            }
            Lane::Background => {
                let ticket = counts.next_ticket;
                counts.next_ticket += 1;
                let full = |counts: &Counts| {
                    ticket != counts.serving
                        || counts.panels_waiting > 0
                        || self.rests(counts)
                        || self.behind_pages_full(counts)
                };
                counts = self.until_free(counts, &full, &mut told);
                counts.background += 1;
                counts.serving += 1;
            }
            Lane::Panel => {
                counts.panels_waiting += 1;
                counts = self.until_free(counts, &|counts| self.behind_pages_full(counts), &mut told);
                counts.panels_waiting -= 1;
                counts.background += 1;
            }
        }
        drop(counts);
        // The next one in order may go now too.
        self.shared.ended.notify_all();
        let place = Arc::new(Place { shared: self.shared.clone(), lane, gone: AtomicBool::new(false) });
        PLACE.with(|cell| cell.replace(Arc::downgrade(&place)));
        Some(Turn(place))
    }

    /// (reads running, readings ahead running, reads waiting), for tests and the activity strip.
    pub fn running(&self) -> (usize, usize, usize) {
        let counts = self.counts();
        (counts.reads, counts.background, counts.reads_waiting)
    }
}

/// The program's one queue.
pub static QUEUE: LazyLock<Queue> = LazyLock::new(|| Queue::new(READS_AT_ONCE));

/// A turn for this thread's lane in the program's queue, waiting for it when it must; None in the Free lane, and None while the
/// thread already holds one for its whole reading.
pub fn turn(told: impl FnMut()) -> Option<Turn> {
    if HELD.with(Cell::get) {
        return None;
    }
    QUEUE.take(current(), told)
}

/// The place this thread runs on now, when it holds a turn (0.205.0).
pub fn place() -> Option<Arc<Place>> {
    PLACE.with(|cell| cell.borrow().upgrade()).filter(|place| place.held())
}

/// Gives up this thread's turn early when another waits for one (0.205.0): the run goes on without it.
pub fn step_aside() {
    if let Some(place) = place()
        && place.shared.counts().waited_for()
    {
        place.let_go();
    }
}

/// Where one asked reading stands.
#[derive(Debug)]
enum Phase {
    Waiting,
    /// Reading, begun while things stood `so` (the caller's own word for it), and whether the person pressed for it.
    Running {
        so: String,
        fresh: bool,
    },
    Done(Result<Value, Failure>),
}

#[derive(Debug)]
struct Slot {
    phase: Mutex<Phase>,
    settled: Condvar,
}

impl Slot {
    fn phase(&self) -> MutexGuard<'_, Phase> {
        self.phase.lock().unwrap_or_else(std::sync::PoisonError::into_inner)
    }

    /// Whether one asked while things stand as `now` may take its answer: always while it has not begun, else only when nothing
    /// changed since. One the person pressed for (`pressed`) takes it only from another they pressed for.
    fn joinable(&self, now: &str, pressed: bool) -> bool {
        match &*self.phase() {
            Phase::Running { so, fresh } => so == now && (*fresh || !pressed),
            Phase::Waiting | Phase::Done(_) => true,
        }
    }

    /// The answer, once whoever reads it has one.
    fn answer(&self) -> Result<Value, Failure> {
        let mut phase = self.phase();
        loop {
            if let Phase::Done(answer) = &*phase {
                return answer.clone();
            }
            phase = self.settled.wait(phase).unwrap_or_else(std::sync::PoisonError::into_inner);
        }
    }
}

/// Gives a reading's joiners an answer whatever becomes of it, so one that broke off never leaves them waiting.
struct Settling<'a> {
    readings: &'a Readings,
    name: &'a str,
    slot: &'a Arc<Slot>,
    settled: bool,
}

impl Settling<'_> {
    fn with(mut self, answer: &Result<Value, Failure>) {
        self.settled = true;
        self.readings.settle(self.name, self.slot, answer);
    }
}

impl Drop for Settling<'_> {
    fn drop(&mut self) {
        if !self.settled {
            let broke_off = Failure::new(FailureCode::ToolFailed, format!("{} broke off", self.name));
            self.readings.settle(self.name, self.slot, &Err(broke_off));
        }
    }
}

/// The readings asked and not answered yet, by name (the command and its key), so the same answer is never read twice at once
/// (0.157.0; a page's too since 0.213.0).
#[derive(Debug, Default)]
pub struct Readings {
    asked: Mutex<HashMap<String, Arc<Slot>>>,
}

impl Readings {
    fn asked(&self) -> MutexGuard<'_, HashMap<String, Arc<Slot>>> {
        self.asked.lock().unwrap_or_else(std::sync::PoisonError::into_inner)
    }

    /// Gives every reader of `slot` its answer, and forgets it, so the next asking reads afresh.
    fn settle(&self, name: &str, slot: &Arc<Slot>, answer: &Result<Value, Failure>) {
        let mut asked = self.asked();
        if asked.get(name).is_some_and(|found| Arc::ptr_eq(found, slot)) {
            asked.remove(name);
        }
        drop(asked);
        *slot.phase() = Phase::Done(answer.clone());
        slot.settled.notify_all();
    }

    /// A reading the program asks by itself: joins the same one already asked, or waits its turn in the Background lane and
    /// reads, held for the whole reading, unless a page's reading brought the answer meanwhile. `stands` says how things stand, in
    /// any words: it is asked as the reading begins, and one begun when they stood otherwise is not joined.
    pub fn ahead(
        &self,
        queue: &Queue,
        name: &str,
        stands: impl Fn() -> String,
        work: impl FnOnce() -> Result<Value, Failure>,
    ) -> Result<Value, Failure> {
        self.behind(queue, Lane::Background, name, stands, work)
    }

    /// `ahead`, in the lane given: the Background one or the Panel's (0.246.0).
    pub fn behind(
        &self,
        queue: &Queue,
        lane: Lane,
        name: &str,
        stands: impl Fn() -> String,
        work: impl FnOnce() -> Result<Value, Failure>,
    ) -> Result<Value, Failure> {
        let now = stands();
        let slot = {
            let mut asked = self.asked();
            if let Some(found) = asked.get(name).filter(|slot| slot.joinable(&now, false)) {
                let found = Arc::clone(found);
                drop(asked);
                return found.answer();
            }
            let slot = Arc::new(Slot { phase: Mutex::new(Phase::Waiting), settled: Condvar::new() });
            asked.insert(name.to_owned(), Arc::clone(&slot));
            slot
        };
        let turn = queue.take(lane, || {});
        {
            let mut phase = slot.phase();
            if let Phase::Done(answer) = &*phase {
                return answer.clone();
            }
            *phase = Phase::Running { so: stands(), fresh: false };
        }
        let settling = Settling { readings: self, name, slot: &slot, settled: false };
        let answer = holding(lane, turn, work);
        settling.with(&answer);
        answer
    }

    /// A reading for the page on screen, in `lane`: never behind a reading ahead. It joins the same one already running, whoever
    /// asked it, and gives its answer to one still waiting for its turn, which then never runs. One the person pressed for (`fresh`)
    /// joins none begun before the press (0.217.0).
    pub fn page(
        &self,
        lane: Lane,
        name: &str,
        fresh: bool,
        stands: impl Fn() -> String,
        work: impl FnOnce() -> Result<Value, Failure>,
    ) -> Result<Value, Failure> {
        let now = stands();
        let mut asked = self.asked();
        let found = asked.get(name).cloned();
        let running = |slot: &Slot| matches!(*slot.phase(), Phase::Running { .. });
        if let Some(slot) = found.as_deref().filter(|slot| running(slot) && slot.joinable(&now, fresh)) {
            drop(asked);
            let _waiting = crate::page_times::HERE.wait();
            return slot.answer();
        }
        let slot = Arc::new(Slot { phase: Mutex::new(Phase::Running { so: now, fresh }), settled: Condvar::new() });
        asked.insert(name.to_owned(), Arc::clone(&slot));
        drop(asked);
        let settling = Settling { readings: self, name, slot: &slot, settled: false };
        let answer = within(lane, work);
        settling.with(&answer);
        let waiting = |slot: &Slot| matches!(*slot.phase(), Phase::Waiting);
        if let Some(slot) = found.filter(|slot| waiting(slot)) {
            self.settle(name, &slot, &answer);
        }
        answer
    }
}

/// The program's readings under way.
pub static READINGS: LazyLock<Readings> = LazyLock::new(Readings::default);

#[cfg(test)]
#[path = "tests/lanes.rs"]
mod tests;
