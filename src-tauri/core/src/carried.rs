//! What an AppImage carries, put where it can stay (0.255.0; phobos-rimworld's slice cc-s16). Linux opens an AppImage at a new place
//! each time it starts and takes the place away as it ends, and the Python and tool kit inside must outlive that: an editor is told where
//! they are, and the lines a person copies into Claude Code name them for good. So they are copied once for each build into a
//! folder of this person's own, always to the same place, and the older build's go. That folder is beside the data folder, never in it:
//! the records copy takes all that lies there, and none of this is a record.

use std::fs;
use std::io;
use std::path::{Path, PathBuf};

/// What the folder that holds them is called, after the data folder's own name.
const AFTER: &str = "-runtime";
/// Their place in it, the same for every build.
const OWN: &str = "own";
/// Written by `scripts/installer.mjs`: a name no other build has.
const BUILD: &str = "BUILD";

/// Where the carried runtime stays: its copy, made now if there is none. Without a build's name it is used where it lies.
pub fn settle(carried: &Path, data: &Path) -> io::Result<PathBuf> {
    let Some(build) =
        fs::read_to_string(carried.join(BUILD)).ok().map(|said| said.trim().to_owned()).filter(|b| plain(b))
    else {
        return Ok(carried.to_path_buf());
    };
    let home = beside(data);
    let own = home.join(OWN);
    clear(&home);
    if fs::read_to_string(own.join(BUILD)).is_ok_and(|said| said.trim() == build) {
        return Ok(own);
    }
    // Written beside its place and named once whole, so a start that ended halfway leaves nothing that looks finished.
    let (part, old) = (home.join("new"), home.join("old"));
    let put = copy(carried, &part).and_then(|()| {
        written(&part);
        if own.exists() {
            fs::rename(&own, &old)?;
        }
        fs::rename(&part, &own)
    });
    if put.is_err() && !own.exists() && old.exists() {
        let _ = fs::rename(&old, &own);
    }
    clear(&home);
    put.map(|()| own)
}

/// Takes away all but the one in place: the older build's, and what a start that ended halfway left. Only one of this program runs.
fn clear(home: &Path) {
    for other in fs::read_dir(home).into_iter().flatten().flatten().filter(|other| other.file_name() != OWN) {
        let _ = fs::remove_dir_all(other.path());
    }
}

/// Waits until the disk holds a folder's files, so a power cut can't leave a whole-looking one with nothing in them. Without the system's
/// own program for it, or in time of trouble, the copy is taken as it is.
fn written(folder: &Path) {
    #[cfg(target_os = "linux")]
    {
        let mut command = std::process::Command::new("sync");
        command.arg("--file-system").arg(folder);
        crate::process::hide_console(&mut command);
        let _ = command.status();
    }
    let _ = folder;
}

/// The folder that holds them, and nothing else.
fn beside(data: &Path) -> PathBuf {
    let mut name = data.file_name().unwrap_or_default().to_owned();
    name.push(AFTER);
    data.with_file_name(name)
}

fn plain(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 80
        && name.chars().all(|c| c.is_ascii_alphanumeric() || "-.+".contains(c))
        && !name.starts_with('.')
}

/// A folder with all in it: a link stays a link (the Python's own names for itself are links), and a program may still be run.
fn copy(from: &Path, to: &Path) -> io::Result<()> {
    fs::create_dir_all(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let (there, kind) = (to.join(entry.file_name()), entry.file_type()?);
        if kind.is_dir() {
            copy(&entry.path(), &there)?;
        } else if kind.is_symlink() {
            link(&fs::read_link(entry.path())?, &there)?;
        } else {
            fs::copy(entry.path(), &there)?;
        }
    }
    Ok(())
}

#[cfg(unix)]
fn link(target: &Path, at: &Path) -> io::Result<()> {
    std::os::unix::fs::symlink(target, at)
}

#[cfg(not(unix))]
fn link(_target: &Path, _at: &Path) -> io::Result<()> {
    Err(io::Error::from(io::ErrorKind::Unsupported))
}

#[cfg(test)]
#[path = "tests/carried.rs"]
mod tests;
