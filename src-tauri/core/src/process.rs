//! Starting other programs from a windowed one.

#[cfg(not(windows))]
use std::ffi::OsString;
use std::process::Command;

/// What every process this program starts goes through. On Windows a windowed program would otherwise flash a console for each.
#[cfg(windows)]
pub fn hide_console(command: &mut Command) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    command.creation_flags(CREATE_NO_WINDOW);
}

/// On Linux an AppImage sets its own libraries, looks and places before this program starts, for this program alone: an editor, a browser
/// or git handed them would load a stranger's parts, or fail (0.255.0). What the caller set itself stays.
#[cfg(not(windows))]
pub fn hide_console(command: &mut Command) {
    let (Some(_), Some(place)) = (std::env::var_os("APPIMAGE"), std::env::var_os("APPDIR")) else { return };
    let set: Vec<_> = command.get_envs().map(|(name, _)| name.to_owned()).collect();
    for (name, value) in without_appimage(std::env::vars_os(), &place.to_string_lossy()) {
        if set.contains(&name) {
            continue;
        }
        match value {
            Some(value) => command.env(name, value),
            None => command.env_remove(name),
        };
    }
}

/// Only no console, for a program whose variables are all given to it one by one (`own_variable`).
pub fn no_console(command: &mut Command) {
    #[cfg(windows)]
    hide_console(command);
    let _ = command;
}

/// A variable of this program's as it was before an AppImage changed it.
pub fn own_variable(name: &str) -> Option<std::ffi::OsString> {
    let value = std::env::var_os(name)?;
    #[cfg(not(windows))]
    if let (Some(_), Some(place)) = (std::env::var_os("APPIMAGE"), std::env::var_os("APPDIR"))
        && let Some((_, cleaned)) = without_appimage([(name.into(), value.clone())], &place.to_string_lossy()).pop()
    {
        return cleaned;
    }
    Some(value)
}

/// Each variable an AppImage at `place` set, with what it holds besides, or None when that is nothing.
#[cfg(not(windows))]
fn without_appimage(
    variables: impl IntoIterator<Item = (OsString, OsString)>,
    place: &str,
) -> Vec<(OsString, Option<OsString>)> {
    /// What it sets that names no place inside it.
    const ITS_OWN: [&str; 6] = ["APPDIR", "APPIMAGE", "ARGV0", "OWD", "GDK_BACKEND", "GTK_THEME"];
    let place = place.trim_end_matches('/');
    variables
        .into_iter()
        .filter_map(|(name, value)| {
            if ITS_OWN.iter().any(|own| name == *own) {
                return Some((name, None));
            }
            let text = value.to_str()?;
            if place.is_empty() || !text.contains(place) {
                return None;
            }
            let inside =
                |one: &str| one.strip_prefix(place).is_some_and(|rest| rest.is_empty() || rest.starts_with('/'));
            let left: Vec<&str> = text.split(':').filter(|one| !one.is_empty() && !inside(one)).collect();
            Some((name, (!left.is_empty()).then(|| left.join(":").into())))
        })
        .collect()
}

/// Hands an address to the system, which opens it with the program it keeps for that kind (a `steam://` address in the Steam
/// client, an `https://` one in the browser). Callers check the address first: only one built from what the tools named (0.65.0,
/// shared by the Mod list's Steam pages and the Logs page's report links).
pub fn open_address(address: &str) -> std::io::Result<()> {
    #[cfg(target_os = "windows")]
    let started = Command::new("explorer").arg(address).spawn();
    #[cfg(target_os = "macos")]
    let started = Command::new("open").arg(address).spawn();
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    let started = {
        let mut command = Command::new("xdg-open");
        hide_console(&mut command);
        command.arg(address).spawn()
    };
    started.map(|_| ())
}

/// Starts a process as the leader of a process group of its own (0.74.0), so `end_tree` can end everything it starts on Linux and
/// macOS too: an agent on the Chat page starts helpers of its own. On Windows `taskkill /T` follows the tree without it.
#[cfg(unix)]
pub fn own_group(command: &mut Command) {
    use std::os::unix::process::CommandExt;
    command.process_group(0);
}

#[cfg(not(unix))]
pub fn own_group(_command: &mut Command) {}

/// Ends a process and every process it started. A kit command that holds something (a snapshot of a running game) may have
/// started a helper of its own, which ending the kit's Python alone would leave running until it noticed. On Windows that is
/// Windows' own `taskkill` from the system folder, with no console. Elsewhere (0.74.0) the process group a process started with
/// `own_group` leads is ended; for any other process there is no such group, and the process alone is ended. **The system is asked
/// itself, never through its `kill` program** (0.255.0): Ubuntu 24.04's (procps 4.0.4) reads `-19999` as `-1`, which is everything
/// this person has running. Built and tried on Linux since 0.255.0; never on macOS.
pub fn end_tree(child: &mut std::process::Child) {
    if matches!(child.try_wait(), Ok(Some(_))) {
        return;
    }
    end_tree_of(child.id());
    let _ = child.kill();
    let _ = child.wait();
}

/// The same by the process's number (0.142.1), which is only its own while somebody still holds the process: make sure of that first.
pub fn end_tree_of(id: u32) {
    #[cfg(unix)]
    {
        use rustix::process::{Pid, Signal, kill_process, kill_process_group};
        // Group 1 and process 1 are the system's own.
        let Some(whom) = i32::try_from(id).ok().filter(|id| *id > 1).and_then(Pid::from_raw) else { return };
        if kill_process_group(whom, Signal::TERM).is_err() {
            let _ = kill_process(whom, Signal::TERM);
        }
    }
    #[cfg(windows)]
    {
        let system = std::env::var_os("SystemRoot").map_or_else(|| r"C:\Windows".into(), std::path::PathBuf::from);
        let mut command = Command::new(system.join("System32").join("taskkill.exe"));
        command
            .args(["/PID", &id.to_string(), "/T", "/F"])
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null());
        hide_console(&mut command);
        let _ = command.status();
    }
}

/// Holds a process, and everything it starts from then on, to this program (0.205.0): Windows ends them all when the program ends,
/// **however it ends**, a crash included, for the system closes the job this holds and the job takes its processes with it. Only for
/// what may be ended at any moment: the tool kit's readings. Elsewhere there is no such job, and `to` gives none: a reading there is
/// ended by the program as it closes, not after a crash. Linux can end a child with its parent, but means the one thread that started
/// it, and ours come and go while a reading works.
#[cfg(windows)]
#[derive(Debug)]
pub struct Tied(windows::Win32::Foundation::HANDLE);

// A job's handle is a number the system keeps for the whole program: any thread may use it, and it is closed once, by drop.
#[cfg(windows)]
unsafe impl Send for Tied {}
#[cfg(windows)]
unsafe impl Sync for Tied {}

#[cfg(windows)]
impl Tied {
    /// None when Windows refuses: the process then runs as it would have, and is ended by its number.
    pub fn to(child: &std::process::Child) -> Option<Self> {
        use std::os::windows::io::AsRawHandle;
        use windows::Win32::Foundation::HANDLE;
        use windows::Win32::System::JobObjects::{
            AssignProcessToJobObject, CreateJobObjectW, JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
        };
        // SAFETY: the job is made here and owned by `Tied`; the child's handle is open for as long as `child` is borrowed.
        unsafe {
            let tied = Self(CreateJobObjectW(None, None).ok()?);
            tied.limit(JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE).ok()?;
            AssignProcessToJobObject(tied.0, HANDLE(child.as_raw_handle())).ok()?;
            Some(tied)
        }
    }

    fn limit(&self, flags: windows::Win32::System::JobObjects::JOB_OBJECT_LIMIT) -> windows::core::Result<()> {
        use windows::Win32::System::JobObjects::{
            JOBOBJECT_EXTENDED_LIMIT_INFORMATION, JobObjectExtendedLimitInformation, SetInformationJobObject,
        };
        let mut limits = JOBOBJECT_EXTENDED_LIMIT_INFORMATION::default();
        limits.BasicLimitInformation.LimitFlags = flags;
        // SAFETY: the job is open, and `limits` is the structure this call reads, with its own size.
        unsafe {
            SetInformationJobObject(
                self.0,
                JobObjectExtendedLimitInformation,
                (&raw const limits).cast(),
                size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
            )
        }
    }

    /// Ends every process it holds, at once.
    pub fn end(&self) {
        // SAFETY: the job is open until drop.
        let _ = unsafe { windows::Win32::System::JobObjects::TerminateJobObject(self.0, 1) };
    }

    /// The process ended by itself: what it left running (a compiler's server, which other builds may be using by now) goes on.
    pub fn let_go(&self) {
        let _ = self.limit(windows::Win32::System::JobObjects::JOB_OBJECT_LIMIT::default());
    }
}

#[cfg(windows)]
impl Drop for Tied {
    fn drop(&mut self) {
        // SAFETY: closed once, here. A job not let go of ends what it holds.
        let _ = unsafe { windows::Win32::Foundation::CloseHandle(self.0) };
    }
}

#[cfg(not(windows))]
#[derive(Debug)]
pub struct Tied(());

#[cfg(not(windows))]
impl Tied {
    pub fn to(_child: &std::process::Child) -> Option<Self> {
        None
    }

    pub fn end(&self) {}

    pub fn let_go(&self) {}
}

#[cfg(all(test, not(windows)))]
#[path = "tests/process.rs"]
mod tests;
