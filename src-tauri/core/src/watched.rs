//! Following a kit run to its end, and ending a reading that will never answer (0.205.0; the owner, 22 Dec 2026, after one class sent a
//! reading round for ever and every page stood still: "Can we defend against this sort of thing in the future?").
//!
//! A reading that goes on too long is dealt with in two steps:
//!
//! 1. **It gives up its turn** among the slow readings once it has run far past its usual time while another waits (`Limits::aside`),
//!    and reads on. So one that is stuck holds nobody up for more than about a minute, and one that is only slow still answers.
//! 2. **It is ended** once it has said nothing for a long while, or worked far longer than any reading should (`Limits::quiet` and
//!    `whole`). Whoever asked hears why.
//!
//! **Only a reading is ever ended.** A run that builds, installs or writes is followed without any limit. A reading that says it waits
//! for another to let go of a lock (kit 1.309.0) is not stuck, so the wait never ends it; **it does give up its turn**, or three that
//! wait for a stuck one's lock would hold every turn, as they did that day. Time the computer spent asleep counts for nothing.

use crate::at_work::{HERE, InTheWay, Reading};
use crate::failure::{Failure, FailureCode};
use crate::kit::{Listener, Progress, parse_progress};
use crate::process::{Tied, end_tree};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::process::{Child, ExitStatus};
use std::sync::mpsc::{self, RecvTimeoutError};
use std::sync::{Mutex, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

const LOOK_EVERY: Duration = Duration::from_millis(250);
/// The most one look may count for, so a computer that slept does not wake to find every reading long past its time.
const LONGEST_LOOK: Duration = Duration::from_secs(2);
/// How often the end of a process is looked for once it has closed its output.
const END_LOOK: Duration = Duration::from_millis(5);

/// How long a reading may go on (agent defaults).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Limits {
    /// This long since it began, waiting for a lock included, it gives up its turn to one that waits.
    pub aside: Duration,
    /// Silent this long, it is ended.
    pub quiet: Duration,
    /// At work this long, it is ended even while it still talks.
    pub whole: Duration,
}

/// For a reading never timed before, and the least for any other.
pub const LEAST: Limits = Limits {
    aside: Duration::from_secs(60),
    quiet: Duration::from_secs(10 * 60),
    whole: Duration::from_secs(2 * 60 * 60),
};
/// The manifest, which everything else waits for: it answers in a second.
pub const MANIFEST: Limits = Limits { quiet: Duration::from_secs(2 * 60), ..LEAST };
/// How many times its usual time a reading may take before each step.
const TIMES_ASIDE: u32 = 3;
const TIMES_ENDED: u32 = 10;

impl Limits {
    /// The limits of a reading that has taken this long at most.
    pub fn after(self, usual: Option<Duration>) -> Self {
        let usual = usual.unwrap_or_default();
        Self {
            aside: self.aside.max(usual * TIMES_ASIDE),
            quiet: self.quiet.max(usual * TIMES_ENDED),
            whole: self.whole.max(usual * TIMES_ENDED),
        }
    }
}

/// The longest each kind of reading worked before it answered, in this run of the program. For the limits only, not a record of speed.
static USUAL: Mutex<Option<HashMap<String, Duration>>> = Mutex::new(None);

pub fn usual(what: &str) -> Option<Duration> {
    USUAL.lock().unwrap_or_else(PoisonError::into_inner).as_ref()?.get(what).copied()
}

fn answered(what: &str, worked: Duration) {
    let mut kept = USUAL.lock().unwrap_or_else(PoisonError::into_inner);
    let longest = kept.get_or_insert_default().entry(what.to_owned()).or_default();
    *longest = worked.max(*longest);
}

/// What to do about a reading now.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Verdict {
    GoOn,
    StepAside,
    Silent,
    TooLong,
}

/// How long a reading has worked and been silent.
#[derive(Debug, Clone, Copy, Default)]
pub struct Patience {
    /// Since it began, waiting for another run included.
    pub begun: Duration,
    pub worked: Duration,
    pub silent: Duration,
}

impl Patience {
    /// This much more time went by; one that waits for another run is neither working nor stuck.
    pub fn passed(&mut self, time: Duration, waiting: bool) {
        let time = time.min(LONGEST_LOOK);
        self.begun += time;
        if !waiting {
            self.worked += time;
            self.silent += time;
        }
    }

    pub fn heard(&mut self) {
        self.silent = Duration::ZERO;
    }

    pub fn verdict(&self, limits: &Limits) -> Verdict {
        if self.silent >= limits.quiet {
            Verdict::Silent
        } else if self.worked >= limits.whole {
            Verdict::TooLong
        } else if self.begun >= limits.aside {
            Verdict::StepAside
        } else {
            Verdict::GoOn
        }
    }
}

/// How a run ended: its status, what it printed, and what it said that was not progress.
pub struct Ended {
    pub status: ExitStatus,
    pub printed: Vec<u8>,
    pub said: String,
}

enum Heard {
    Line(Vec<u8>),
    Printed(std::io::Result<Vec<u8>>),
    /// Standard error could not be read further.
    Problem(std::io::Error),
}

/// A reading as it is followed: who it is, and how long it may take.
pub struct Watch<'a> {
    pub reading: Reading<'a>,
    pub what: String,
    pub limits: Limits,
}

/// Follows a run to its end, passing on each progress line, and ends it when it is a reading (`watch`) that was stopped or will never
/// answer. Every pipe is read or written on a thread of its own, so a tool that fills one never waits on another.
pub fn follow(
    mut child: Child,
    watch: Option<Watch<'_>>,
    listener: Option<Listener>,
    input: Option<Vec<u8>>,
) -> Result<Ended, Failure> {
    let failed = |problem: std::io::Error| Failure::new(FailureCode::ToolFailed, problem.to_string());
    let tied = watch.as_ref().and_then(|watch| watch.reading.runs(&child));
    let (send, heard) = mpsc::channel();
    if let (Some(bytes), Some(mut stdin)) = (input, child.stdin.take()) {
        thread::spawn(move || {
            let _ = stdin.write_all(&bytes);
        });
    }
    let mut stdout = child.stdout.take().expect("standard output was piped");
    let stderr = child.stderr.take().expect("standard error was piped");
    let printing = send.clone();
    thread::spawn(move || {
        let mut bytes = Vec::new();
        let read = stdout.read_to_end(&mut bytes).map(|_| bytes);
        let _ = printing.send(Heard::Printed(read));
    });
    thread::spawn(move || {
        let mut reader = BufReader::new(stderr);
        loop {
            let mut raw = Vec::new();
            match reader.read_until(b'\n', &mut raw) {
                Ok(0) => return,
                Ok(_) if send.send(Heard::Line(raw)).is_ok() => {}
                Ok(_) => return,
                Err(problem) => {
                    let _ = send.send(Heard::Problem(problem));
                    return;
                }
            }
        }
    });

    let mut hearing = Hearing { watch: watch.as_ref(), listener, said: String::new(), waits: None };
    let (mut printed, mut patience, mut looked) = (Vec::new(), Patience::default(), Instant::now());
    let status = loop {
        match heard.recv_timeout(LOOK_EVERY) {
            Ok(Heard::Line(raw)) => {
                patience.heard();
                hearing.line(&String::from_utf8_lossy(&raw));
            }
            Ok(Heard::Printed(read)) => printed = read.map_err(failed)?,
            Ok(Heard::Problem(problem)) => return Err(failed(problem)),
            Err(RecvTimeoutError::Timeout) => {}
            // Both pipes are closed, so all that is left is its end.
            Err(RecvTimeoutError::Disconnected) => match child.try_wait().map_err(failed)? {
                Some(status) => break status,
                None => thread::sleep(END_LOOK),
            },
        }
        let Some(watch) = &watch else { continue };
        patience.passed(looked.elapsed(), hearing.waits.is_some());
        looked = Instant::now();
        let verdict = patience.verdict(&watch.limits);
        if watch.reading.stopped() {
            end(&mut child, tied.as_deref());
            return Err(Failure::new(FailureCode::Stopped, format!("{} was stopped", watch.what)));
        }
        let why = match verdict {
            Verdict::GoOn => continue,
            Verdict::StepAside => {
                crate::lanes::step_aside();
                continue;
            }
            Verdict::Silent => format!("said nothing for {} s", patience.silent.as_secs()),
            Verdict::TooLong => format!("was still working after {} s", patience.worked.as_secs()),
        };
        end(&mut child, tied.as_deref());
        let said = hearing.said.trim();
        return Err(Failure::new(
            FailureCode::TookTooLong,
            format!("{} {why}, so it was ended. {said}", watch.what).trim_end().to_owned(),
        ));
    };
    if let Some(tied) = &tied {
        tied.let_go();
    }
    if let Some(watch) = &watch {
        answered(&watch.what, patience.worked);
    }
    Ok(Ended { status, printed, said: hearing.said })
}

fn end(child: &mut Child, tied: Option<&Tied>) {
    if let Some(tied) = tied {
        tied.end();
    }
    end_tree(child);
}

/// What a run says as it works: its progress to the listener and the readings' list, the rest kept for a failure's details.
struct Hearing<'a> {
    watch: Option<&'a Watch<'a>>,
    listener: Option<Listener<'a>>,
    said: String,
    /// The process it waits for, and since when.
    waits: Option<(u32, Instant)>,
}

impl Hearing<'_> {
    fn line(&mut self, line: &str) {
        let Some(mut progress) = parse_progress(line) else {
            self.said.push_str(line);
            return;
        };
        self.waits = progress.holder.map(|pid| match self.waits {
            Some((before, since)) if before == pid => (pid, since),
            _ => (pid, Instant::now()),
        });
        progress.waiting = self.waits.map(|(pid, since)| vec![HERE.process(pid, since.elapsed())]);
        if let (Some(watch), Some(label)) = (self.watch, &progress.label) {
            watch.reading.doing(label);
        }
        if let Some(hear) = self.listener {
            hear(progress);
        }
    }
}

/// Tells a page what its reading waits for: a turn, held by these. Only when that changed, as the page counts the seconds itself.
pub fn telling<'a>(listener: Option<Listener<'a>>) -> impl FnMut() + 'a {
    let mut told: Option<Vec<Option<u64>>> = None;
    move || {
        let Some(hear) = listener else { return };
        let in_the_way: Vec<InTheWay> = HERE.holding_turns();
        let now: Vec<Option<u64>> = in_the_way.iter().map(|one| one.id).collect();
        if told.as_ref() != Some(&now) {
            told = Some(now);
            hear(Progress { waiting: Some(in_the_way), ..Progress::default() });
        }
    }
}

#[cfg(test)]
#[path = "tests/watched.rs"]
mod tests;
