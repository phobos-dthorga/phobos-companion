//! The note by e-mail, as the program runs it (0.246.0; `docs/notes-by-mail.md`; what one says, and when one goes, is
//! `companion_core::note_mail`): every few minutes, while it is switched on and set up, the kit is asked how many things need the person,
//! with a window or without one.

use companion_core::ai_keys::SystemSecrets;
use companion_core::failure::Failure;
use companion_core::kit;
use companion_core::note_mail::{self, Account, Needs, Server, Status};
use std::path::Path;
use std::sync::{Mutex, PoisonError};
use std::time::Duration;
use tauri::{AppHandle, Manager};

const TOOL: &str = "phone-summary";
const NEEDS: &str = "needs";
/// How often it looks (agent default): the count takes the kit half a second, and a note goes at most once an hour.
const EVERY: Duration = Duration::from_secs(5 * 60);

/// One look, set-up or note at a time, so none writes over another's word.
static ONE: Mutex<()> = Mutex::new(());

fn alone() -> std::sync::MutexGuard<'static, ()> {
    ONE.lock().unwrap_or_else(PoisonError::into_inner)
}

/// How many things need the person now, as the kit counts them.
fn needs() -> Result<Needs, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, NEEDS).map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &[TOOL, NEEDS, "--json"].map(str::to_owned))?;
    Needs::of(&answer).ok_or_else(|| Failure::refused("the tool kit did not say how many things need you"))
}

/// Looks from now on, for as long as the program runs.
pub fn start(app: &AppHandle) {
    let Ok(data) = app.path().app_local_data_dir() else { return };
    std::thread::spawn(move || {
        loop {
            std::thread::sleep(EVERY);
            if let Err(problem) = look(&data) {
                eprintln!("The note by e-mail could not look: {problem:?}");
            }
        }
    });
}

fn look(data: &Path) -> Result<(), Failure> {
    if !note_mail::ready(data) {
        return Ok(());
    }
    let needs = needs()?;
    let _alone = alone();
    note_mail::look(data, &needs, &SystemSecrets, &Server)
}

pub fn status(data: &Path) -> Status {
    note_mail::status(data, &SystemSecrets)
}

pub fn set_up(data: &Path, account: &Account, password: Option<&str>) -> Result<Status, Failure> {
    let _alone = alone();
    note_mail::set_up(data, account, password, &SystemSecrets)?;
    Ok(status(data))
}

pub fn send_now(data: &Path) -> Result<Status, Failure> {
    let needs = needs()?;
    let _alone = alone();
    note_mail::send_now(data, &needs, &SystemSecrets, &Server)?;
    Ok(status(data))
}

pub fn remove(data: &Path) -> Result<Status, Failure> {
    let _alone = alone();
    note_mail::remove(data, &SystemSecrets)?;
    Ok(status(data))
}

/// Opens a provider's own page, whose address is the program's and never the window's.
pub fn open_page(provider: &str) -> Result<(), Failure> {
    let page = note_mail::page_of(provider).ok_or_else(|| Failure::refused("that provider has no page here"))?;
    crate::links::hand_over(page)
}
