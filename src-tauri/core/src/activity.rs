//! The computer's activity in the status bar (0.86.0; the owner, 25 Nov 2026: "a little display of your system activity, perhaps
//! things like CPU, Disk, and Network", and by card: the whole PC with the Companion's share beside it; CPU, memory, disk and
//! network; numbers with a tiny graph of the last minute, in the status bar). Game-free.
//!
//! Once a second the sampler reads the whole computer's CPU, memory, disk reading and writing, and network traffic, and the part
//! taken by **the Companion and every program it started** (the tool kit's Python, an agent and its commands): its own process and
//! all of their descendants, found by their parents. **Network has no share**: Windows says how much each card carried, not which
//! program it carried it for. The last minute is kept; the window asks for it and draws it. It only reads.
//!
//! **What a reading costs** (measured on the owner's PC, 470 processes, 25 Nov 2026): reading every process each second took about
//! 28 ms of the 33 a reading took. So the list of processes, and with it who belongs to the Companion's family, is read every
//! `LIST_EVERY` readings, and only the family each second: about 18 ms a second, under 2% of one processor. A program the Companion
//! starts joins its share within that many seconds.

use crate::playing;
use serde::Serialize;
use std::collections::{HashMap, HashSet, VecDeque};
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};
use sysinfo::{Disks, Networks, Pid, ProcessRefreshKind, ProcessesToUpdate, System};

/// How often it reads, and how many readings are kept (the last minute).
pub const EVERY: Duration = Duration::from_secs(1);
pub const KEPT: usize = 60;
/// How many readings pass between readings of the whole list of processes.
pub const LIST_EVERY: u32 = 5;
/// How many readings are left out, with no window to show them, between looks at whether a game runs (0.253.0, `playing`).
const UNSEEN_LOOK_EVERY: u32 = 60;

/// The part taken by the Companion and every program it started.
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Share {
    /// Of all the computer's processors together, 0 to 100.
    pub cpu: f32,
    /// Bytes.
    pub memory: u64,
    /// Bytes a second.
    pub disk_read: u64,
    pub disk_write: u64,
}

/// One reading of the whole computer, and the Companion's share of it.
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Sample {
    /// When, in Unix milliseconds.
    pub at: u64,
    /// 0 to 100.
    pub cpu: f32,
    pub memory_used: u64,
    pub memory_total: u64,
    /// Bytes a second, every disk together.
    pub disk_read: u64,
    pub disk_write: u64,
    /// Bytes a second, every network card together but the computer's own loopback.
    pub net_down: u64,
    pub net_up: u64,
    pub ours: Share,
    /// Bytes held by the window's own processes, where they can be told apart, for the timings of pages (0.208.0, `page_times`).
    #[serde(skip)]
    pub window: Option<u64>,
}

/// Bytes counted over `elapsed`, as bytes a second.
pub fn per_second(bytes: u64, elapsed: Duration) -> u64 {
    let seconds = elapsed.as_secs_f64();
    if seconds <= 0.0 { 0 } else { (bytes as f64 / seconds).round() as u64 }
}

/// A process's share of the processors (sysinfo counts one processor as 100), as a share of all of them, 0 to 100.
pub fn of_all(usage: f32, processors: usize) -> f32 {
    if processors == 0 { 0.0 } else { (usage / processors as f32).clamp(0.0, 100.0) }
}

/// `root` and every process that descends from it, by each process's parent.
pub fn family(root: u32, parents: &HashMap<u32, Option<u32>>) -> HashSet<u32> {
    let mut found = HashSet::from([root]);
    // Each pass adds the children of what is found; a family is shallow, and a loop in the parents (a reused id) stops it.
    loop {
        let before = found.len();
        for (child, parent) in parents {
            if parent.is_some_and(|p| found.contains(&p)) {
                found.insert(*child);
            }
        }
        if found.len() == before {
            return found;
        }
    }
}

/// Whether a network card is the computer's own loopback, which carries nothing over a network.
pub fn loopback(name: &str) -> bool {
    let name = name.to_ascii_lowercase();
    name == "lo" || name.contains("loopback")
}

/// Whether a program is one the window's engine runs to draw it: WebView2 on Windows, WebKitGTK on Linux.
pub fn draws_the_window(name: &str) -> bool {
    let name = name.to_ascii_lowercase();
    name.starts_with("msedgewebview2") || name.starts_with("webkit")
}

/// What reads the computer: kept between readings, since every rate is the difference since the last one.
pub struct Sampler {
    system: System,
    disks: Disks,
    networks: Networks,
    last: Instant,
    ours: u32,
    /// The Companion's family as last listed, and readings since the list was read.
    family: Vec<Pid>,
    since_list: u32,
}

impl Sampler {
    pub fn new() -> Result<Self, String> {
        let mut system = System::new().map_err(|e| e.to_string())?;
        system.refresh_cpu_usage();
        system.refresh_memory();
        let disks = Disks::new_with_refreshed_list().map_err(|e| e.to_string())?;
        let networks = Networks::new_with_refreshed_list().map_err(|e| e.to_string())?;
        Ok(Self {
            system,
            disks,
            networks,
            last: Instant::now(),
            ours: std::process::id(),
            family: Vec::new(),
            since_list: LIST_EVERY,
        })
    }

    /// The names of every program running, when the last reading listed them (0.253.0): `playing` tells from them whether a game runs.
    fn just_listed(&self) -> Option<Vec<String>> {
        (self.since_list == 1).then(|| names(&self.system))
    }

    /// One reading, of the time since the last.
    pub fn sample(&mut self) -> Sample {
        let elapsed = self.last.elapsed();
        self.last = Instant::now();
        self.system.refresh_cpu_usage();
        self.system.refresh_memory();
        if self.since_list >= LIST_EVERY {
            self.system.refresh_processes_specifics(ProcessesToUpdate::All, true, ProcessRefreshKind::nothing());
            let parents: HashMap<u32, Option<u32>> = self
                .system
                .processes()
                .iter()
                .map(|(pid, process)| (pid.as_u32(), process.parent().map(Pid::as_u32)))
                .collect();
            self.family = family(self.ours, &parents).into_iter().map(Pid::from_u32).collect();
            self.since_list = 0;
        }
        self.since_list += 1;
        self.system.refresh_processes_specifics(
            ProcessesToUpdate::Some(&self.family),
            true,
            ProcessRefreshKind::nothing().with_cpu().with_memory().with_disk_usage(),
        );
        self.disks.refresh(true);
        self.networks.refresh(true);
        let processors = self.system.cpus().len();
        let mut share = Share::default();
        let (mut read, mut written) = (0u64, 0u64);
        let mut window = None;
        for pid in &self.family {
            if let Some(process) = self.system.process(*pid) {
                let disk = process.disk_usage();
                share.cpu += of_all(process.cpu_usage(), processors);
                share.memory += process.memory();
                if draws_the_window(&process.name().to_string_lossy()) {
                    window = Some(window.unwrap_or(0) + process.memory());
                }
                read += disk.read_bytes;
                written += disk.written_bytes;
            }
        }
        share.cpu = share.cpu.min(100.0);
        share.disk_read = per_second(read, elapsed);
        share.disk_write = per_second(written, elapsed);
        let (disk_read, disk_write) = self
            .disks
            .iter()
            .map(|disk| disk.usage())
            .fold((0u64, 0u64), |(r, w), u| (r + u.read_bytes, w + u.written_bytes));
        let (down, up) = self
            .networks
            .iter()
            .filter(|(name, _)| !loopback(&name.to_string_lossy()))
            .fold((0u64, 0u64), |(d, u), (_, data)| (d + data.received(), u + data.transmitted()));
        Sample {
            at: std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_millis() as u64)
                .unwrap_or_default(),
            cpu: self.system.global_cpu_usage().clamp(0.0, 100.0),
            memory_used: self.system.used_memory(),
            memory_total: self.system.total_memory(),
            disk_read: per_second(disk_read, elapsed),
            disk_write: per_second(disk_write, elapsed),
            net_down: per_second(down, elapsed),
            net_up: per_second(up, elapsed),
            ours: share,
            window,
        }
    }
}

/// The last minute of readings, oldest first.
static KEPT_SAMPLES: Mutex<VecDeque<Sample>> = Mutex::new(VecDeque::new());

/// Keeps a reading, dropping the oldest past a minute.
pub fn keep(sample: Sample) {
    if let Ok(mut kept) = KEPT_SAMPLES.lock() {
        kept.push_back(sample);
        while kept.len() > KEPT {
            kept.pop_front();
        }
    }
}

/// The last minute, oldest first.
pub fn recent() -> Vec<Sample> {
    KEPT_SAMPLES.lock().map(|k| k.iter().copied().collect()).unwrap_or_default()
}

/// Whether a window shows the readings (0.246.0): without one the computer is not read each second.
static WATCHED: AtomicBool = AtomicBool::new(true);

pub fn watched(by_a_window: bool) {
    WATCHED.store(by_a_window, Ordering::SeqCst);
}

/// Reads once a second while there is a window to show it, on a thread of its own. The first reading only sets the counters. Whether a
/// game runs is told from the same list of programs (0.253.0), and by one look a minute while no window shows.
pub fn start() {
    std::thread::spawn(|| {
        // Before the window asks for anything ahead, where it can.
        playing::look();
        let Ok(mut sampler) = Sampler::new() else { return };
        std::thread::sleep(EVERY);
        let mut unseen = 0;
        loop {
            if WATCHED.load(Ordering::SeqCst) {
                unseen = 0;
                keep(sampler.sample());
                if let Some(programs) = sampler.just_listed() {
                    playing::hear(&programs);
                }
            } else {
                unseen += 1;
                if unseen >= UNSEEN_LOOK_EVERY {
                    unseen = 0;
                    playing::look();
                }
            }
            std::thread::sleep(EVERY);
        }
    });
}

/// This system's name and version, in words ("Windows 11 Pro 25H2"), for a report a person sends themselves (0.100.0).
pub fn system_name() -> String {
    sysinfo::System::long_os_version().unwrap_or_else(|_| std::env::consts::OS.to_owned())
}

/// The longest list of names and the longest name `running_named` takes.
pub const MAX_NAMES: usize = 8;
pub const MAX_NAME: usize = 64;

/// Whether a program's file name (`RimWorld.exe`) is one a page may ask about: plain letters, digits, `.`, `_`, `-` and spaces.
pub fn program_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= MAX_NAME
        && name.bytes().all(|b| b.is_ascii_alphanumeric() || b".-_ ".contains(&b))
}

fn names(system: &System) -> Vec<String> {
    system.processes().values().map(|process| process.name().to_string_lossy().into_owned()).collect()
}

/// The names of every program running now. One read of the list of processes, about 30 ms.
pub fn programs() -> Result<Vec<String>, String> {
    let mut system = System::new().map_err(|e| e.to_string())?;
    system.refresh_processes_specifics(ProcessesToUpdate::All, true, ProcessRefreshKind::nothing());
    Ok(names(&system))
}

/// Which of these programs run now (0.123.0; the owner's screen note of 28 Nov 2026: the Mods page kept saying RimWorld runs
/// after it closed). Names are compared without regard to case, as the tool kit's own check does; at most `MAX_NAMES`, each
/// checked first. One read of the list of processes, about 30 ms.
pub fn running_named(names: &[String]) -> Result<Vec<String>, String> {
    if names.len() > MAX_NAMES || !names.iter().all(|n| program_name(n)) {
        return Err("those are not programs' names".to_owned());
    }
    let wanted: HashSet<String> = names.iter().map(|n| n.to_lowercase()).collect();
    let mut found: Vec<String> =
        programs()?.iter().map(|name| name.to_lowercase()).filter(|name| wanted.contains(name)).collect();
    found.sort();
    found.dedup();
    Ok(found)
}

#[cfg(test)]
#[path = "tests/activity.rs"]
mod tests;
