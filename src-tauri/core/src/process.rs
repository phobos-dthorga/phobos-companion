//! Starting other programs from a windowed one.

use std::process::Command;

/// A windowed program would otherwise flash a console for every process it starts.
#[cfg(windows)]
pub fn hide_console(command: &mut Command) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    command.creation_flags(CREATE_NO_WINDOW);
}

#[cfg(not(windows))]
pub fn hide_console(_command: &mut Command) {}

/// Hands an address to the system, which opens it with the program it keeps for that kind (a `steam://` address in the Steam
/// client, an `https://` one in the browser). Callers check the address first: only one built from what the tools named (0.65.0,
/// shared by the Mod list's Steam pages and the Logs page's report links).
pub fn open_address(address: &str) -> std::io::Result<()> {
    #[cfg(target_os = "windows")]
    let started = Command::new("explorer").arg(address).spawn();
    #[cfg(target_os = "macos")]
    let started = Command::new("open").arg(address).spawn();
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    let started = Command::new("xdg-open").arg(address).spawn();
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
/// Windows' own `taskkill` from the system folder, with no console. Elsewhere (0.74.0) the system's `kill` ends the process
/// group a process started with `own_group` leads; for any other process that finds no group, and the process alone is ended.
/// **Not yet built or tried on Linux or macOS.**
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
        let kill = |whom: &str| {
            let mut command = Command::new("kill");
            command.args(["-TERM", whom]).stdin(std::process::Stdio::null());
            command.stdout(std::process::Stdio::null()).stderr(std::process::Stdio::null());
            command.status().is_ok_and(|ended| ended.success())
        };
        if !kill(&format!("-{id}")) {
            kill(&id.to_string());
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
/// ended by the program as it closes, not after a crash.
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
