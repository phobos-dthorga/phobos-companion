//! The desktop host: it reads what the window shows. The window only presents.

//! What more than one part uses, and needs no window, lives in the `companion-core` crate (`core/`): the games list, the tool kit,
//! request checks, failures. This file holds the Tauri commands, each of which only delegates, on a worker thread.

mod about_page;
mod ai_help;
mod ai_programs;
mod ai_tools;
pub mod by_the_clock;
mod changed_files;
mod changed_look;
mod changes_page;
mod chat_page;
mod cleanup_page;
mod code_colours_page;
mod code_health_page;
mod connections_page;
mod crash_look;
mod decisions_page;
mod designs_page;
mod drive_space_page;
mod explorer_page;
mod follow_along;
mod game_extras_page;
mod game_files_page;
mod game_key;
mod game_tools_page;
mod games_page;
mod giving;
mod handoff_queue;
mod handoffs;
mod history_page;
mod home;
mod ideas;
mod install_copies;
mod installs_page;
mod kept_answers;
mod kit_pins;
mod known_page;
mod licences;
mod links;
mod logs_page;
mod lookup;
mod makeup_page;
mod memory_page;
mod messages_page;
mod mod_list_databases;
mod mod_list_lists;
mod mod_list_page;
mod mod_list_steam;
mod newest_save;
mod night_story;
mod nightly;
mod note_by_mail;
mod note_session;
mod notices;
mod open_work;
mod other_code_page;
mod patch_targets;
mod pending;
mod performance_page;
mod pick;
mod picks_page;
mod pictures;
mod plans_page;
pub mod plugin_frame;
mod plugin_list_page;
mod plugins_page;
mod publish_page;
mod records_backup;
mod repo_status;
mod report_links;
mod report_page;
mod reports;
mod safe_copies;
mod save_explorer;
mod screen_notes;
mod search_page;
mod sessions_page;
mod settings_ledger;
mod settings_page;
mod settings_play_page;
mod setup_page;
mod shortcuts;
mod tests_page;
mod texts_page;
mod themes_page;
mod updates;
mod view_picture;
mod viewable;
mod what_next;
mod works_page;

use companion_core::failure::{Failure, FailureCode};
use companion_core::note_mail;
use companion_core::{changed, held_answers, kit, lanes, page_times, ready, unfinished};
use std::time::Instant;
use tauri::Manager;
use tauri::ipc::Channel;

/// Runs work that starts processes or reads files on a worker thread, so the window never waits on it.
async fn blocking<T, F>(work: F) -> Result<T, Failure>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, Failure> + Send + 'static,
{
    // The page being opened, if one is, is whose this is (0.208.0, `companion_core::page_times`).
    let opening = page_times::under_way();
    tauri::async_runtime::spawn_blocking(move || page_times::within(opening, work))
        .await
        .map_err(|problem| Failure::new(FailureCode::ToolFailed, problem.to_string()))?
}

/// Runs a slow reading in its lane (0.116.0, `companion_core::lanes`): asked ahead by the window, in the Background lane, one
/// whole reading at a time (0.157.0); else in the Read lane, a turn for each of its kit runs.
fn in_lane<T>(ahead: Option<bool>, work: impl FnOnce() -> T) -> T {
    if ahead == Some(true) {
        lanes::whole(lanes::Lane::Background, work)
    } else {
        lanes::within(lanes::Lane::Read, work)
    }
}

/// A slow reading that only reads (0.116.0): it takes its turn in the queue, so a dozen at once never slow each other down.
async fn queued<T, F>(ahead: Option<bool>, work: F) -> Result<T, Failure>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, Failure> + Send + 'static,
{
    blocking(move || in_lane(ahead, work)).await
}

/// What a slow reading asks: its command, and what its kept answer is named by.
struct Question {
    command: &'static str,
    key: Vec<String>,
    /// What narrows it beyond what its page opens with (0.213.0): such an answer is never kept as the page's last one.
    narrowed: Option<String>,
}

impl Asked {
    /// By the page on screen.
    fn page(fresh: Option<bool>) -> Self {
        Self { ahead: None, panel: false, fresh }
    }

    /// By the page, or by the program itself.
    fn by(ahead: Option<bool>, fresh: Option<bool>) -> Self {
        Self { ahead, panel: false, fresh }
    }

    /// By the panel beside the page, where the window says so.
    fn or_panel(self, panel: Option<bool>) -> Self {
        Self { panel: panel == Some(true), ..self }
    }
}

impl Question {
    fn new(command: &'static str, key: &[&str]) -> Self {
        Self { command, key: key.iter().map(|&part| part.to_owned()).collect(), narrowed: None }
    }

    fn name(&self) -> String {
        format!("{}/{}/{}", self.command, self.key.join("/"), self.narrowed.as_deref().unwrap_or_default())
    }
}

/// How a slow reading was asked for.
#[derive(Clone, Copy)]
struct Asked {
    /// By the program itself.
    ahead: Option<bool>,
    /// By the panel beside every page (0.246.0): behind the page, before what is asked ahead, and not held to that setting.
    panel: bool,
    /// By **Read again**, or by **Look again** on the page (0.217.0): it always reads, and joins no reading begun before it.
    fresh: Option<bool>,
}

/// Readings of about a second, which never wait behind the slow ones.
const NEVER_QUEUED: [&str; 2] = ["designs_list", "settings_list"];

/// A slow reading whose answer is kept (0.116.0, `kept_answers`): queued as above, refused ahead while reading ahead is off, and
/// its answer kept for the page to show at once next time. A failure to keep it is only a slower next start. The same reading asked
/// again while one runs joins it (`lanes::READINGS`; a page's too since 0.213.0), unless something changed after it began, and a
/// page's reading never waits behind one asked ahead. A steady one is answered from memory while nothing it reads has changed.
async fn reading<T, F>(
    app: &tauri::AppHandle,
    question: Question,
    asked: Asked,
    work: F,
) -> Result<serde_json::Value, Failure>
where
    T: serde::Serialize + Send + 'static,
    F: FnOnce() -> Result<T, Failure> + Send + 'static,
{
    let data = data_folder(app)?;
    kept_answers::allowed_ahead(&data, asked.ahead == Some(true))?;
    blocking(move || {
        let name = question.name();
        let print = kept_answers::print(&data, question.command, question.key.first().map(String::as_str));
        if asked.fresh != Some(true)
            && let Some(answer) = print.as_deref().and_then(|print| held_answers::HERE.get(&name, print))
        {
            return Ok(answer);
        }
        // How things stand: what the kit was told to do in this run, and what the program and the person put in its own folder.
        let stands = || format!("{}|{}", kit::changes(), changed::own(&data));
        let read = || {
            let begun = Instant::now();
            let answer = serde_json::to_value(work()?)
                .map_err(|problem| Failure::new(FailureCode::ToolFailed, problem.to_string()))?;
            if kept_answers::lacks(question.command, &answer) {
                return Ok(answer);
            }
            let kept = match question.narrowed {
                None => kept_answers::keep(&data, question.command, &question.key, &answer, begun.elapsed()).ok(),
                Some(_) => print.is_some().then(|| answer.to_string().len()),
            };
            if let (Some(print), Some(bytes)) = (print, kept) {
                held_answers::HERE.put(&name, print, &answer, bytes);
            }
            Ok(answer)
        };
        if asked.panel {
            lanes::READINGS.behind(&lanes::QUEUE, lanes::Lane::Panel, &name, stands, read)
        } else if asked.ahead == Some(true) {
            lanes::READINGS.ahead(&lanes::QUEUE, &name, stands, read)
        } else {
            let quick = NEVER_QUEUED.contains(&question.command);
            let lane = if quick { lanes::Lane::Free } else { lanes::Lane::Read };
            lanes::READINGS.page(lane, &name, asked.fresh == Some(true), stands, read)
        }
    })
    .await
}

/// Lets go of the answers held in memory (0.213.0), and of the kit's runs that wait (0.215.0): the window says when the PC runs short of it.
#[tauri::command]
async fn let_answers_go() -> Result<(), Failure> {
    held_answers::HERE.clear();
    blocking(|| {
        ready::HERE.let_go();
        Ok(())
    })
    .await
}

/// A slow reading's last answer and when it was read, for the page to show while it reads again (0.116.0).
#[tauri::command]
async fn kept_answer(
    app: tauri::AppHandle,
    command: String,
    key: Vec<String>,
) -> Result<Option<kept_answers::Kept>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || kept_answers::read(&data, &command, &key)).await
}

/// One look at whether anything a page reads has changed (0.210.0, `changed_look`): a fingerprint for each part it names.
#[tauri::command]
async fn look_for_changes(
    app: tauri::AppHandle,
    game: Option<String>,
    parts: Vec<changed_look::Part>,
) -> Result<changed_look::Look, Failure> {
    let data = data_folder(&app)?;
    blocking(move || changed_look::look(&data, game.as_deref(), &parts)).await
}

/// How many pages the window keeps in memory after they are left (0.210.0; Settings, 1 by default).
#[tauri::command]
async fn pages_kept(app: tauri::AppHandle) -> Result<usize, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(kept_answers::pages_kept(&data))).await
}

/// Keeps the person's choice of how many pages stay in memory.
#[tauri::command]
async fn choose_pages_kept(app: tauri::AppHandle, pages: usize) -> Result<usize, Failure> {
    let data = data_folder(&app)?;
    blocking(move || kept_answers::choose_pages_kept(&data, pages)).await
}

/// Whether the window reads the slow pages ahead (0.116.0; Settings, on by default).
#[tauri::command]
async fn reading_ahead(app: tauri::AppHandle) -> Result<bool, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(kept_answers::reading_ahead_on(&data))).await
}

/// Keeps the person's choice of reading ahead.
#[tauri::command]
async fn choose_reading_ahead(app: tauri::AppHandle, on: bool) -> Result<bool, Failure> {
    let data = data_folder(&app)?;
    blocking(move || kept_answers::choose_reading_ahead(&data, on)).await
}

/// How many readings ahead run at once (0.158.0; Settings, 2 by default).
#[tauri::command]
async fn ahead_at_once(app: tauri::AppHandle) -> Result<usize, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(kept_answers::ahead_at_once(&data))).await
}

/// Keeps the person's choice of how many readings ahead run at once, and lets the queue run that many from now on.
#[tauri::command]
async fn choose_ahead_at_once(app: tauri::AppHandle, at_once: usize) -> Result<usize, Failure> {
    let data = data_folder(&app)?;
    blocking(move || kept_answers::choose_ahead_at_once(&data, at_once).inspect(|&n| lanes::QUEUE.set_ahead(n))).await
}

/// Whether the program goes quietly while a game runs, and the game that runs now (0.253.0, `companion_core::playing`). Only reads, and
/// what it says is in memory already.
#[tauri::command]
async fn quiet_status() -> Result<companion_core::playing::Quiet, Failure> {
    Ok(companion_core::playing::now())
}

/// Keeps the person's choice of going quietly while a game runs (0.253.0; on by default).
#[tauri::command]
async fn choose_quiet(app: tauri::AppHandle, on: bool) -> Result<companion_core::playing::Quiet, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::playing::choose(&data, on)).await
}

/// Stops one of the program's own readings, on the person's press beside a bar that waits for it (0.205.0). Only readings are ever
/// listed there, so nothing that builds, installs or writes can be stopped so. False when it was done already.
#[tauri::command]
async fn stop_reading(id: u64) -> Result<bool, Failure> {
    blocking(move || Ok(companion_core::at_work::HERE.stop(id))).await
}

/// Every code editor the program knows, whether each is on this computer, the person's choice and the one in use (0.147.0). Only
/// looks: Visual Studio's own finder is the one program it may start.
#[tauri::command]
async fn editors_status(app: tauri::AppHandle) -> Result<companion_core::editors::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(companion_core::editors::status(&data))).await
}

/// Keeps the person's choice of editor (none: the first found), on their press in Settings (0.147.0).
#[tauri::command]
async fn choose_editor(
    app: tauri::AppHandle,
    editor: Option<String>,
) -> Result<companion_core::editors::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::editors::choose(&data, editor.as_deref())).await
}

/// Opens a file of one of the game's repositories at a line in the person's editor, on their press (0.147.0).
#[tauri::command]
async fn open_in_editor(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    file: String,
    line: u32,
    column: Option<u32>,
) -> Result<companion_core::editors::Opened, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::editors::open(&data, &game, &repository, &file, line, column.unwrap_or(1))).await
}

/// Follows the person's editor (0.147.0): starts looking at the two files the kit's language server writes, once a run, and
/// answers with where the editor is now; what changes after comes through `on_event`. Only reads.
#[tauri::command]
async fn watch_editors(
    app: tauri::AppHandle,
    on_event: Channel<follow_along::News>,
) -> Result<Option<companion_core::follow::Place>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || follow_along::watch(app, data, on_event)).await
}

/// Brings the window to the front, once it has read a place the editor asked for as one of its own (0.147.0).
#[tauri::command]
async fn editor_come_forward(app: tauri::AppHandle) -> Result<(), Failure> {
    blocking(move || follow_along::come_forward(&app)).await
}

/// Whether the window follows the person's editor (0.147.0; Settings, on by default).
#[tauri::command]
async fn follow_along_on(app: tauri::AppHandle) -> Result<bool, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(companion_core::follow::on(&data))).await
}

/// Keeps the person's choice of following their editor.
#[tauri::command]
async fn choose_follow_along(app: tauri::AppHandle, on: bool) -> Result<bool, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::follow::choose(&data, on)).await
}

/// The D'thorga add-ons for code editors (0.151.0): each editor that takes one, whether it is here, the version it has and the one
/// this program came with. Only looks.
#[tauri::command]
async fn editor_addons_status() -> Result<companion_core::editor_addons::Status, Failure> {
    blocking(|| Ok(companion_core::editor_addons::status())).await
}

/// Installs the add-on this program came with into one editor, on the person's press (0.151.0): the file checked by its sha256,
/// handed to the editor's own installing program.
#[tauri::command]
async fn install_editor_addon(editor: String) -> Result<companion_core::editor_addons::Installed, Failure> {
    blocking(move || companion_core::editor_addons::install(&editor)).await
}

/// Sends each progress line of a working tool to the window, through the channel the window gave with its request. A window that
/// has gone away is not an error: the work carries on.
fn hearing(channel: Channel<kit::Progress>) -> impl Fn(kit::Progress) + Sync {
    move |progress| {
        let _ = channel.send(progress);
    }
}

/// What this program is: its version, what it was built from and when, and what its repository holds since (0.25.0).
#[tauri::command]
async fn about(app: tauri::AppHandle) -> Result<about_page::About, Failure> {
    blocking(move || Ok(about_page::read(data_folder(&app).ok()))).await
}

/// Opens one way to give in the browser, on a press (0.243.0, `giving`).
#[tauri::command]
async fn open_giving(way: String) -> Result<(), Failure> {
    blocking(move || giving::open(&way)).await
}

/// Everything the program carries that others made, with its licence (0.216.0, `licences`).
#[tauri::command]
async fn licences() -> Result<licences::Licences, Failure> {
    blocking(|| licences::read(companion_core::installed().map(|i| i.runtime.as_path()))).await
}

/// The licence texts one of them came with.
#[tauri::command]
async fn licence_texts(component: usize) -> Result<Vec<String>, Failure> {
    blocking(move || licences::texts(companion_core::installed().map(|i| i.runtime.as_path()), component)).await
}

/// How the tools are: read on a worker thread, since it starts a process.
#[tauri::command]
async fn kit_status() -> Result<kit::KitStatus, Failure> {
    blocking(kit::read_status).await
}

/// Where the owner left each game: read on a worker thread, since it starts git for every repository.
#[tauri::command]
async fn home_status() -> Result<home::Home, Failure> {
    blocking(home::read_home).await
}

/// What the chosen game's tools have, by the manifest's surfaces (0.253.0), so the page list leaves out pages they have nothing for.
#[tauri::command]
async fn game_surfaces(game: String) -> Result<Vec<String>, Failure> {
    blocking(move || reports::surfaces(&game)).await
}

/// The reports on offer for a game.
#[tauri::command]
async fn report_catalogue(game: String) -> Result<Vec<reports::ReportEntry>, Failure> {
    blocking(move || reports::catalogue(&game)).await
}

/// Runs one report the host agrees the window may run.
#[tauri::command]
async fn run_report(
    game: String,
    command: String,
    report: Option<String>,
    top: u32,
    ahead: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<reports::ReportResult, Failure> {
    queued(ahead, move || reports::run(&game, &command, report.as_deref(), top, Some(&hearing(on_progress)))).await
}

/// What closing the program does first: a snapshot of the running game is never left held (owner's choice, 20 Nov 2026), and an
/// agent ends with everything it started. Install now (0.85.0) does it too, before the installer takes over.
fn before_exit() {
    // Where the person was and what they had half written, first (0.248.0): Windows gives a program little time as it shuts down.
    unfinished::HERE.closed();
    // The page being timed is kept (0.208.0).
    page_times::HERE.end();
    explorer_page::release_at_exit();
    let _ = chat_page::end();
    companion_core::plugin_tools::stop_all();
    // The tools' readings would go on with nobody to answer, and keep an update waiting (0.142.1).
    companion_core::at_work::HERE.end();
    // And those begun beforehand hold the very Python an update writes over (0.215.0).
    ready::HERE.end();
}

/// What the last window left (0.248.0, `companion_core::unfinished`): the page to open on, and everything half written. Asked once, as
/// a window opens, before it draws anything.
#[tauri::command]
async fn reopening_open(app: tauri::AppHandle) -> Result<unfinished::Opened, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(unfinished::HERE.open(&data))).await
}

/// The window has drawn its first page and answers.
#[tauri::command]
fn reopening_settled() {
    unfinished::HERE.settled();
}

/// The person is on this page now. Answers why the last writing failed, when it did.
#[tauri::command]
async fn reopening_at(address: String) -> Result<Option<String>, Failure> {
    blocking(move || unfinished::HERE.at(&address)).await
}

/// Something half written as it stands now, or none once it is finished or let go. Answers as `reopening_at`.
#[tauri::command]
async fn unfinished_item(key: String, item: Option<unfinished::Item>) -> Result<Option<String>, Failure> {
    blocking(move || unfinished::HERE.item(&key, item)).await
}

/// Keeps the person's choice of what is kept for the next opening.
#[tauri::command]
async fn choose_reopening(app: tauri::AppHandle, place: bool, words: bool) -> Result<unfinished::Choice, Failure> {
    let data = data_folder(&app)?;
    blocking(move || unfinished::HERE.choose(&data, unfinished::Choice { place, words })).await
}

/// What closing the window does, and whether the program starts with the system (0.246.0, `by_the_clock`).
#[tauri::command]
async fn closing_status(app: tauri::AppHandle) -> Result<by_the_clock::Closing, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(by_the_clock::status(&app, &data))).await
}

/// Keeps the person's choice of what closing the window does.
#[tauri::command]
async fn choose_closing(app: tauri::AppHandle, stays: bool) -> Result<by_the_clock::Closing, Failure> {
    let data = data_folder(&app)?;
    blocking(move || by_the_clock::settle(&app, &data, stays)).await
}

/// Puts the program on Windows' list of those that start with it, or takes it off, on the person's press.
#[tauri::command]
async fn choose_with_system(app: tauri::AppHandle, on: bool) -> Result<by_the_clock::Closing, Failure> {
    let data = data_folder(&app)?;
    blocking(move || by_the_clock::with_system::choose(&app, on).map(|()| by_the_clock::status(&app, &data))).await
}

/// The window can put the question of its first close, and is told through this channel when to.
#[tauri::command]
fn watch_closing(on_close: Channel<()>) {
    by_the_clock::watch(on_close);
}

/// The answer to that question: kept, and the window closes by it. None puts it off, and the window stays.
#[tauri::command]
async fn answer_closing(app: tauri::AppHandle, stays: Option<bool>) -> Result<(), Failure> {
    let data = data_folder(&app)?;
    blocking(move || match stays {
        Some(stays) => by_the_clock::answer(&app, &data, stays),
        None => {
            by_the_clock::put_off();
            Ok(())
        }
    })
    .await
}

/// How the note by e-mail stands (0.246.0, `companion_core::note_mail`): never its password, only whether there is one.
#[tauri::command]
async fn note_mail_status(app: tauri::AppHandle) -> Result<note_mail::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(note_by_mail::status(&data))).await
}

/// Keeps who sends and who receives, and a password typed for it, in the system's own key store.
#[tauri::command]
async fn note_mail_set_up(
    app: tauri::AppHandle,
    account: note_mail::Account,
    password: Option<String>,
) -> Result<note_mail::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || note_by_mail::set_up(&data, &account, password.as_deref())).await
}

#[tauri::command]
async fn note_mail_quiet(app: tauri::AppHandle, quiet: note_mail::Quiet) -> Result<note_mail::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        note_mail::choose_quiet(&data, quiet)?;
        Ok(note_by_mail::status(&data))
    })
    .await
}

/// Sends one now, on the person's press; how it went is in the status.
#[tauri::command]
async fn note_mail_send_now(app: tauri::AppHandle) -> Result<note_mail::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || note_by_mail::send_now(&data)).await
}

/// Forgets the password and the addresses, on the person's press.
#[tauri::command]
async fn note_mail_remove(app: tauri::AppHandle) -> Result<note_mail::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || note_by_mail::remove(&data)).await
}

/// Opens the page where a provider's password is made, in the browser, on a press.
#[tauri::command]
async fn note_mail_page(provider: String) -> Result<(), Failure> {
    blocking(move || note_by_mail::open_page(&provider)).await
}

/// Which of these programs run now (0.123.0), so a page that waits on a game closing sees it close. Only reads.
#[tauri::command]
async fn programs_running(names: Vec<String>) -> Result<Vec<String>, Failure> {
    blocking(move || companion_core::activity::running_named(&names).map_err(Failure::refused)).await
}

/// The computer's activity over the last minute, with the Companion's share (0.86.0), for the status bar. Only reads.
#[tauri::command]
async fn activity() -> Vec<companion_core::activity::Sample> {
    companion_core::activity::recent()
}

/// A page was chosen, so its opening is timed (0.208.0, `companion_core::page_times`). It runs at once, on the window's own thread and
/// before anything the page asks, so what the page asks is counted as its own. `before` says when a page left early had something to
/// read (0.214.0), `started` how the program came to its first page (0.246.0).
#[tauri::command]
fn page_opening(
    id: u64,
    page: String,
    came: page_times::Came,
    before: Option<page_times::Readable>,
    started: Option<page_times::Started>,
) {
    page_times::opening(id, &page, came, before, started);
}

/// The window has drawn the page: how long that took, and how long after the last answer (0.208.0), and when a
/// kept answer gave something to read, if one was shown (0.214.0).
#[tauri::command]
fn page_opened(id: u64, ready_ms: f64, draw_ms: f64, readable_ms: Option<f64>) {
    page_times::opened(id, ready_ms, draw_ms, readable_ms);
    // The first page has all it asked for, so the kit's next runs may be begun beforehand without joining the start's rush (0.215.0).
    ready::HERE.open();
}

/// The window was hidden while the page opened, so its time is not kept (0.208.0).
#[tauri::command]
fn page_put_aside(id: u64) {
    page_times::put_aside(id);
    ready::HERE.open();
}

/// How long the Companion's own pages took to open, version by version (0.208.0). Only reads.
#[tauri::command]
async fn page_speed() -> Result<page_times::Report, Failure> {
    blocking(|| Ok(page_times::HERE.report())).await
}

/// Where the program's own Python and tool kit are: where the installer put them, and, from an AppImage, their copy beside the data folder
/// (0.255.0, `companion_core::carried`).
fn carried_runtime(app: &tauri::App, carried: &std::path::Path, data: &std::path::Path) -> std::path::PathBuf {
    #[cfg(target_os = "linux")]
    if app.env().appimage.is_some() {
        match companion_core::carried::settle(carried, data) {
            Ok(own) => return own,
            Err(problem) => eprintln!("This program's own Python could not be copied out of the AppImage: {problem}"),
        }
    }
    let _ = (app, data);
    carried.to_path_buf()
}

/// How the updater stands (0.85.0, `docs/releases.md`). Only reads.
#[tauri::command]
fn updates_status() -> updates::Status {
    updates::status()
}

/// Looks for a newer published version again, on the person's press.
#[tauri::command]
fn updates_check(app: tauri::AppHandle) -> updates::Status {
    updates::check_now(&app);
    updates::status()
}

/// Installs the update that is ready at once, and opens the new version: on the person's press.
#[tauri::command]
async fn updates_install(app: tauri::AppHandle) -> Result<(), Failure> {
    blocking(move || updates::install_from_window(&app, before_exit).map_err(Failure::refused)).await
}

/// How the setup stands (0.87.0): what the pages use beyond the Companion, and whether each is here. Only reads.
#[tauri::command]
async fn setup_status(app: tauri::AppHandle) -> Result<setup_page::Setup, Failure> {
    let data = data_folder(&app)?;
    blocking(move || setup_page::read(&data)).await
}

/// Looks again on the person's press: Windows' search path is read afresh and an ended fetch is forgotten.
#[tauri::command]
async fn setup_look_again(app: tauri::AppHandle) -> Result<setup_page::Setup, Failure> {
    let data = data_folder(&app)?;
    blocking(move || setup_page::look_again(&data)).await
}

/// The fetch that is running or has just ended, if any; cheap, for the page to ask each second while one runs.
#[tauri::command]
fn setup_fetching() -> Option<setup_page::Fetching> {
    setup_page::fetching()
}

/// Runs the command that fetches a missing program, on the person's press: the window names the program, never a command.
#[tauri::command]
async fn setup_fetch(app: tauri::AppHandle, key: String) -> Result<setup_page::Fetching, Failure> {
    let data = data_folder(&app)?;
    blocking(move || setup_page::fetch(&data, &key)).await
}

/// Stops the fetch that is running.
#[tauri::command]
fn setup_stop() {
    setup_page::stop();
}

/// Keeps the person's word that they do or don't need a program the Setup tab lists.
#[tauri::command]
async fn setup_set_aside(app: tauri::AppHandle, key: String, aside: bool) -> Result<setup_page::Setup, Failure> {
    let data = data_folder(&app)?;
    blocking(move || setup_page::set_aside(&data, &key, aside)).await
}

/// A starter's file as it would be written, with the person's values (0.93.0), to show whole before Write. Only reads.
#[tauri::command]
async fn setup_preview_starter(
    game: String,
    repository: String,
    starter: String,
    values: std::collections::BTreeMap<String, String>,
) -> Result<String, Failure> {
    blocking(move || setup_page::preview(&game, &repository, &starter, &values)).await
}

/// Tries an agent for a moment on the person's press (0.90.0): starts it, shakes hands, ends it.
#[tauri::command]
async fn chat_try(app: tauri::AppHandle, agent: String) -> Result<chat_page::Tried, Failure> {
    let data = data_folder(&app)?;
    blocking(move || chat_page::try_agent(&data, &agent)).await
}

/// Writes the chosen starter files into one listed repository, on the person's press after they saw each (0.89.0).
#[tauri::command]
async fn setup_write_starters(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    starters: Vec<String>,
    values: std::collections::BTreeMap<String, std::collections::BTreeMap<String, String>>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        let (setup, refused) = setup_page::write_starters(&data, &game, &repository, &starters, &values)?;
        Ok(serde_json::json!({ "setup": setup, "refused": refused }))
    })
    .await
}

/// Opens the page a program is got from by hand, in the browser: the address the tools name for it.
#[tauri::command]
async fn setup_open_page(key: String) -> Result<(), Failure> {
    blocking(move || setup_page::open_page(&key)).await
}

/// This program's own data folder, where the owner's test verdicts are kept.
fn data_folder(app: &tauri::AppHandle) -> Result<std::path::PathBuf, Failure> {
    app.path().app_local_data_dir().map_err(|problem| Failure::new(FailureCode::WriteFailed, problem.to_string()))
}

/// Every test list of a game, with what the game has seen working and the owner's verdicts so far.
#[tauri::command]
async fn test_lists(
    app: tauri::AppHandle,
    game: String,
    ahead: Option<bool>,
    fresh: Option<bool>,
    panel: Option<bool>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    let asked = Asked::by(ahead, fresh).or_panel(panel);
    reading(&app, Question::new("test_lists", &[&game]), asked, move || tests_page::read(&game, &data)).await
}

/// Records the owner's verdict on one test row, in this program's own folder.
#[tauri::command]
async fn record_verdict(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    row: String,
    verdict: String,
    note: String,
    spot: Option<String>,
) -> Result<tests_page::Recorded, Failure> {
    let data = data_folder(&app)?;
    blocking(move || tests_page::record(&game, &repository, &row, (&verdict, spot.as_deref()), &note, &data)).await
}

/// Records the owner's decision on a note no row names ("make a row" or "no row needed"), beside the verdicts.
#[tauri::command]
async fn record_key_decision(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    key: String,
    decision: String,
    note: String,
) -> Result<tests_page::RecordedDecision, Failure> {
    let data = data_folder(&app)?;
    blocking(move || tests_page::record_decision(&game, &repository, &key, &decision, &note, &data)).await
}

/// Each repository's mods: installed, in the repository and in backups, with what moving between them gains or loses.
#[tauri::command]
async fn mod_installs(
    app: tauri::AppHandle,
    game: String,
    ahead: Option<bool>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("mod_installs", &[&game]), Asked::by(ahead, fresh), move || {
        installs_page::read(&game, Some(&hearing(on_progress)))
    })
    .await
}

/// Makes one move the owner asked for on the Mods page: build, install, back up, or go back to a backup.
#[tauri::command]
async fn move_install(
    game: String,
    repository: String,
    action: String,
    mods: Vec<String>,
    backup: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<installs_page::MoveResult, Failure> {
    blocking(move || {
        installs_page::make_move(&game, &repository, &action, &mods, backup.as_deref(), Some(&hearing(on_progress)))
    })
    .await
}

/// What installing only what is committed, on GitHub and safe would do in one repository (0.195.0): only reads. Read on the
/// owner's press, so it never waits in the readings' queue.
#[tauri::command]
async fn committed_plan(
    game: String,
    repository: String,
    on_progress: Channel<kit::Progress>,
) -> Result<installs_page::MoveResult, Failure> {
    blocking(move || installs_page::committed_plan(&game, &repository, Some(&hearing(on_progress)))).await
}

/// Installs the committed plan the owner said yes to, from a clean copy of the last pushed commit (0.195.0).
#[tauri::command]
async fn install_committed(
    game: String,
    repository: String,
    fingerprint: String,
    on_progress: Channel<kit::Progress>,
) -> Result<installs_page::MoveResult, Failure> {
    blocking(move || installs_page::install_committed(&game, &repository, &fingerprint, Some(&hearing(on_progress))))
        .await
}

/// Whether any active mod's textures need encoding before the next launch; None for a game with no texture check.
#[tauri::command]
async fn texture_status(
    app: tauri::AppHandle,
    game: String,
    ahead: Option<bool>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("texture_status", &[&game]), Asked::by(ahead, fresh), move || {
        installs_page::read_textures(&game, Some(&hearing(on_progress)))
    })
    .await
}

/// Encodes the named mods' textures, once the owner has confirmed.
#[tauri::command]
async fn encode_textures(
    game: String,
    mods: Vec<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<installs_page::MoveResult, Failure> {
    blocking(move || installs_page::encode_textures(&game, &mods, Some(&hearing(on_progress)))).await
}

/// What each repository's changelogs say changed lately, for any game.
#[tauri::command]
async fn changes_list(
    app: tauri::AppHandle,
    game: String,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let asked = Asked::page(fresh);
    reading(&app, Question::new("changes_list", &[&game]), asked, move || {
        changes_page::read(&game, Some(&hearing(on_progress)))
    })
    .await
}

/// The code behind one changelog entry: the commit that wrote it, and what that commit changed.
#[tauri::command]
async fn entry_code(
    game: String,
    repository: String,
    changelog: String,
    text: String,
    commit: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<changes_page::EntryCode, Failure> {
    blocking(move || {
        changes_page::entry_code(&game, &repository, &changelog, &text, commit.as_deref(), Some(&hearing(on_progress)))
    })
    .await
}

/// One side of a file that isn't text, which the code viewer listed: its bytes, for the window to draw or play (0.50.0). Only reads.
#[tauri::command]
async fn changed_file(
    game: String,
    repository: String,
    commit: Option<String>,
    path: String,
    side: String,
) -> Result<tauri::ipc::Response, Failure> {
    blocking(move || {
        changed_files::bytes(&game, &repository, commit.as_deref(), &path, &side).map(tauri::ipc::Response::new)
    })
    .await
}

/// Saves one side of a listed file where the person chooses in the Save dialog, on their press (0.50.0).
#[tauri::command]
async fn save_changed_file(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    commit: Option<String>,
    path: String,
    side: String,
    title: String,
) -> Result<Option<String>, Failure> {
    blocking(move || changed_files::save(&app, &game, &repository, commit.as_deref(), &path, &side, &title)).await
}

/// Opens a copy of one side of a listed file with the system's program for its kind, on the person's press (0.50.0).
#[tauri::command]
async fn open_changed_file(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    commit: Option<String>,
    path: String,
    side: String,
) -> Result<String, Failure> {
    let data = data_folder(&app)?;
    blocking(move || changed_files::open(&data, &game, &repository, commit.as_deref(), &path, &side)).await
}

/// A picture or a sound a page listed, raw, for the window to draw or play (0.53.0). Only reads.
#[tauri::command]
async fn viewable_file(path: String) -> Result<tauri::ipc::Response, Failure> {
    blocking(move || viewable::bytes(&path).map(tauri::ipc::Response::new)).await
}

/// Whether this game's tools pair pictures with encoded textures (0.53.0). Only reads.
#[tauri::command]
async fn texture_pairs_offered(game: String) -> Result<bool, Failure> {
    blocking(move || installs_page::has_texture_pairs(&game)).await
}

/// One active mod's pictures beside their encoded textures (0.53.0). Only reads.
#[tauri::command]
async fn texture_pairs(
    game: String,
    name: String,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    blocking(move || installs_page::texture_pairs(&game, &name, Some(&hearing(on_progress)))).await
}

/// A repository's commits a page at a time, for one with no changelog (0.53.0). Only reads.
#[tauri::command]
async fn repository_commits(
    game: String,
    repository: String,
    skip: u32,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    blocking(move || changes_page::commits(&game, &repository, skip, Some(&hearing(on_progress)))).await
}

/// Every fact about a game's products over time: from git, and from this PC's history log.
#[tauri::command]
async fn timeline(
    app: tauri::AppHandle,
    game: String,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("timeline", &[&game]), Asked::page(fresh), move || {
        history_page::read(&game, Some(&hearing(on_progress)))
    })
    .await
}

/// A changelog as it stood at a commit, or at a moment when no commit is named.
#[tauri::command]
async fn as_it_stood(
    game: String,
    repository: String,
    changelog: String,
    commit: Option<String>,
    when: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<history_page::AsItStood, Failure> {
    blocking(move || {
        history_page::as_it_stood(
            &game,
            &repository,
            &changelog,
            commit.as_deref(),
            when.as_deref(),
            Some(&hearing(on_progress)),
        )
    })
    .await
}

/// Every setting the tools read, with where each value comes from.
#[tauri::command]
async fn settings_list(
    app: tauri::AppHandle,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("settings_list", &["all"]), Asked::page(fresh), move || {
        settings_page::read(Some(&hearing(on_progress)))
    })
    .await
}

/// Sets one setting in the central settings file, or clears it when no value is given, once the owner presses the button.
#[tauri::command]
async fn set_setting(
    key: String,
    value: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<settings_page::SetResult, Failure> {
    blocking(move || settings_page::set(&key, value.as_deref(), Some(&hearing(on_progress)))).await
}

/// One question about how a repository's code connects: summary, find, around, flow, changed, history, or the names in one C#
/// file (0.79.0, with the commit to read it at). The host checks it first.
#[tauri::command]
#[allow(clippy::too_many_arguments)]
async fn connections(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    kind: String,
    value: Option<String>,
    depth: Option<u8>,
    commit: Option<String>,
    fresh: Option<bool>,
    panel: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let question = connections_page::question(&kind, value, depth, commit)?;
    let opens = matches!(question, connections_page::Question::Summary);
    let (asking, about) = (game.clone(), repository.clone());
    let ask = move || connections_page::ask(&asking, &about, &question, Some(&hearing(on_progress)));
    if opens {
        // What the Code map opens with: the one answer of these that is kept (0.213.0).
        let kept = Question::new("connections_summary", &[&game, &repository]);
        return reading(&app, kept, Asked::page(fresh), ask).await;
    }
    let answer = if panel == Some(true) {
        blocking(move || lanes::whole(lanes::Lane::Panel, ask)).await?
    } else {
        queued(None, ask).await?
    };
    serde_json::to_value(answer).map_err(|problem| Failure::new(FailureCode::ToolFailed, problem.to_string()))
}

/// The game's log, grouped and compared with the run before, by the game's own log reader; says when the game has none yet.
#[tauri::command]
async fn read_log(
    app: tauri::AppHandle,
    game: String,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("read_log", &[&game]), Asked::page(fresh), move || {
        logs_page::read(&game, Some(&hearing(on_progress)))
    })
    .await
}

/// Where a repository's code notes each of its test rows, and in which method (cross-links L3).
#[tauri::command]
async fn test_code(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    ahead: Option<bool>,
    fresh: Option<bool>,
    panel: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let asked = Asked::by(ahead, fresh).or_panel(panel);
    reading(&app, Question::new("test_code", &[&game, &repository]), asked, move || {
        tests_page::code(&game, &repository, Some(&hearing(on_progress)))
    })
    .await
}

/// The one line of each of a repository's versions, or of a game's faults or mods, that has one (0.253.0): only reads, its answer kept.
#[tauri::command]
async fn known_lines(
    app: tauri::AppHandle,
    game: String,
    kind: String,
    repository: Option<String>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let key: Vec<&str> = [game.as_str(), kind.as_str()].into_iter().chain(repository.as_deref()).collect();
    let question = Question::new("known_lines", &key);
    // Behind the page's own reading: a page never opens later for its lines.
    reading(&app, question, Asked::page(fresh).or_panel(Some(true)), move || {
        known_page::lines(&game, &kind, repository.as_deref(), Some(&hearing(on_progress)))
    })
    .await
}

/// Everything known about the one thing in the address (0.253.0): only reads, for the panel beside the page.
#[tauri::command]
async fn known_about(
    app: tauri::AppHandle,
    game: String,
    thing: known_page::Thing,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let mut question = Question::new("known_about", &[&game]);
    question.narrowed = Some(thing.name());
    reading(&app, question, Asked::page(None).or_panel(Some(true)), move || {
        known_page::about(&game, &thing, Some(&hearing(on_progress)))
    })
    .await
}

/// New copies of a rule one of a game's repositories keeps in one place, and each guard (0.129.0): only reads, its answer kept.
#[tauri::command]
async fn code_guards(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    ahead: Option<bool>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("code_guards", &[&game, &repository]), Asked::by(ahead, fresh), move || {
        code_health_page::guards(&game, &repository, Some(&hearing(on_progress)))
    })
    .await
}

/// Blocks of code repeated across one of a game's repositories, and copies that have drifted apart (0.129.0): only reads, kept.
#[tauri::command]
async fn code_repeats(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    ahead: Option<bool>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("code_repeats", &[&game, &repository]), Asked::by(ahead, fresh), move || {
        code_health_page::repeats(&game, &repository, Some(&hearing(on_progress)))
    })
    .await
}

/// The texts one of a game's repositories shows its players, the ones most worth looking at first (0.146.0): only reads.
#[tauri::command]
#[allow(clippy::too_many_arguments)]
async fn texts_list(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    wanted: texts_page::Wanted,
    opens: Option<bool>,
    ahead: Option<bool>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let mut question = Question::new("texts_list", &[&game, &repository]);
    if opens != Some(true) {
        question.narrowed = Some(format!("{wanted:?}"));
    }
    reading(&app, question, Asked::by(ahead, fresh), move || {
        texts_page::list(&game, &repository, &wanted, Some(&hearing(on_progress)))
    })
    .await
}

/// Keeps the owner's answer about one text in this program's folder, or takes it back, once they press.
#[tauri::command]
async fn judge_text(
    game: String,
    repository: String,
    judged: texts_page::Judged,
) -> Result<texts_page::JudgeResult, Failure> {
    blocking(move || texts_page::judge(&game, &repository, &judged)).await
}

/// The methods a repository patches, the other mods on each and what the last update changed (cross-links L5).
#[tauri::command]
async fn patch_targets(
    game: String,
    repository: String,
    ahead: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<patch_targets::PatchTargets, Failure> {
    queued(ahead, move || patch_targets::read(&game, &repository, Some(&hearing(on_progress)))).await
}

/// Which tool kit version each of a game's repositories pins, and what a move would bring (cross-links S2).
#[tauri::command]
async fn kit_pins(game: String) -> Result<serde_json::Value, Failure> {
    blocking(move || kit_pins::read(&game)).await
}

/// One question about what a repository is made of: now, growth, churn (with how many days back) or census.
#[tauri::command]
async fn makeup(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    kind: String,
    days: Option<u32>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let asked = makeup_page::question(&kind, days)?;
    let question = Question::new("makeup", &[&game, &repository, &makeup_page::name(&asked)]);
    reading(&app, question, Asked::page(fresh), move || {
        makeup_page::ask(&game, &repository, &asked, Some(&hearing(on_progress)))
    })
    .await
}

/// Every setting a game's mods ever added, removed or gave a new default, with the owner's "Looked at" marks.
#[tauri::command]
async fn mod_settings(
    app: tauri::AppHandle,
    game: String,
    ahead: Option<bool>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    reading(&app, Question::new("mod_settings", &[&game]), Asked::by(ahead, fresh), move || {
        settings_ledger::read(&game, &data, Some(&hearing(on_progress)))
    })
    .await
}

/// Every mod with saved settings, without their values (0.220.0). Only reads.
#[tauri::command]
async fn play_settings(game: String, on_progress: Channel<kit::Progress>) -> Result<kit::Answer, Failure> {
    blocking(move || settings_play_page::summary(&game, Some(&hearing(on_progress)))).await
}

/// One mod's saved settings, hidden values left hidden. Only reads.
#[tauri::command]
async fn play_settings_one(
    game: String,
    which: String,
    on_progress: Channel<kit::Progress>,
) -> Result<kit::Answer, Failure> {
    blocking(move || settings_play_page::one(&game, &which, Some(&hearing(on_progress)))).await
}

/// One hidden value, on the owner's press.
#[tauri::command]
async fn play_settings_show(game: String, file: String, setting: String) -> Result<String, Failure> {
    blocking(move || settings_play_page::reveal(&game, &file, &setting)).await
}

/// What changed in the mods' settings and when, from the safe copies. Only reads.
#[tauri::command]
async fn play_settings_changes(game: String, on_progress: Channel<kit::Progress>) -> Result<kit::Answer, Failure> {
    blocking(move || settings_play_page::history(&game, Some(&hearing(on_progress)))).await
}

/// What differs in the mods' settings between two days. Only reads.
#[tauri::command]
async fn play_settings_between(
    game: String,
    first: String,
    second: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<kit::Answer, Failure> {
    blocking(move || settings_play_page::between(&game, &first, second.as_deref(), Some(&hearing(on_progress)))).await
}

/// What putting one settings file back would change; with `expect`, the state that preview gave, putting it back on the owner's yes.
#[tauri::command]
async fn play_settings_put_back(
    game: String,
    file: String,
    from: String,
    expect: Option<String>,
) -> Result<kit::Answer, Failure> {
    blocking(move || settings_play_page::put_back(&game, &file, &from, expect.as_deref())).await
}

/// Marks settings as looked at, or not, for one repository; the time it was written.
#[tauri::command]
async fn mark_settings(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    ids: Vec<String>,
    seen: bool,
) -> Result<String, Failure> {
    let data = data_folder(&app)?;
    blocking(move || settings_ledger::mark(&game, &repository, &ids, seen, &data)).await
}

/// The folder in the owner's Pictures that every picture of a page goes into.
fn pictures_folder(app: &tauri::AppHandle) -> Result<std::path::PathBuf, Failure> {
    let pictures = app
        .path()
        .picture_dir()
        .or_else(|_| app.path().home_dir().map(|home| home.join("Pictures")))
        .map_err(|problem| Failure::new(FailureCode::WriteFailed, problem.to_string()))?;
    Ok(pictures.join(pictures::FOLDER))
}

/// The byte sizes of a long page's picture parts, from the `x-picture-parts` header (0.187.0); none when it came whole.
fn picture_parts_header(request: &tauri::ipc::Request<'_>) -> Option<String> {
    request.headers().get(pictures::PARTS_HEADER).and_then(|value| value.to_str().ok()).map(str::to_owned)
}

/// Saves a picture of a page: its PNG bytes as the request's body, its name (percent-encoded) in the `x-picture-name` header; a
/// long page's parts one after another, their sizes in `x-picture-parts` (0.187.0). Returns where the first went.
#[tauri::command]
async fn save_picture(app: tauri::AppHandle, request: tauri::ipc::Request<'_>) -> Result<String, Failure> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err(Failure::refused("a picture is sent as its bytes"));
    };
    let name = request
        .headers()
        .get("x-picture-name")
        .and_then(|value| value.to_str().ok())
        .map(pictures::decode_name)
        .unwrap_or_default();
    let (bytes, sizes) = (bytes.clone(), picture_parts_header(&request));
    let folder = pictures_folder(&app)?;
    blocking(move || {
        let parts = pictures::split_parts(&bytes, sizes.as_deref()).map_err(Failure::refused)?;
        let saved = pictures::save_parts(&folder, &name, &parts)?;
        Ok(saved.first().map(|path| path.display().to_string()).unwrap_or_default())
    })
    .await
}

/// A picture of the window as it shows on screen, PNG bytes (0.194.2): for a plugin's page, which the window cannot draw itself.
/// Only reads.
#[tauri::command]
async fn picture_of_view(webview: tauri::Webview) -> Result<tauri::ipc::Response, Failure> {
    view_picture::take(&webview).await.map(tauri::ipc::Response::new)
}

/// The person's home folder, for the window to hide in a report's picture (0.100.0).
#[tauri::command]
fn report_home() -> Option<String> {
    report_page::home()
}

fn report_versions() -> report_page::Versions {
    report_page::Versions {
        companion: env!("CARGO_PKG_VERSION").to_owned(),
        kit: kit::read_status().map(|s| s.kit_version).unwrap_or_else(|_| "unknown".to_owned()),
        system: companion_core::activity::system_name(),
    }
}

/// The GitHub issue a report would open, shown whole before anything leaves (0.100.0). Only reads.
#[tauri::command]
async fn report_preview(words: String, page: String, parts: Option<usize>) -> Result<report_page::Report, Failure> {
    let parts = parts.unwrap_or(1).clamp(1, pictures::MAX_PARTS);
    blocking(move || {
        report_page::report(&words, &page, &report_versions(), Some("(the picture's name)"), parts)
            .map_err(Failure::refused)
    })
    .await
}

/// Saves the report's picture in the Pictures folder and opens GitHub's new-issue page, filled in, in the browser (0.100.0):
/// on the person's press. The Companion sends nothing; they submit it on GitHub, or don't.
#[tauri::command]
async fn report_open(app: tauri::AppHandle, request: tauri::ipc::Request<'_>) -> Result<String, Failure> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err(Failure::refused("a report's picture is sent as its bytes"));
    };
    let header = |name: &str| {
        request.headers().get(name).and_then(|v| v.to_str().ok()).map(pictures::decode_name).unwrap_or_default()
    };
    let (words, page) = (header("x-report-words"), header("x-report-page"));
    let (bytes, sizes) = (bytes.clone(), picture_parts_header(&request));
    let folder = pictures_folder(&app)?;
    blocking(move || {
        let name = format!("Something's off, {page}");
        let parts = if bytes.is_empty() {
            Vec::new()
        } else {
            pictures::split_parts(&bytes, sizes.as_deref()).map_err(Failure::refused)?
        };
        let first = format!("{}.png", pictures::part_name(&name, 1, parts.len()));
        let draft = report_page::report(&words, &page, &report_versions(), Some(&first), parts.len())
            .map_err(Failure::refused)?;
        let saved = report_page::open(&folder, &draft, &parts, &name)?;
        Ok(saved)
    })
    .await
}

/// Shows a saved picture in the file manager.
#[tauri::command]
async fn show_picture(app: tauri::AppHandle, path: String) -> Result<(), Failure> {
    let folder = pictures_folder(&app)?;
    blocking(move || pictures::show(&folder, std::path::Path::new(&path))).await
}

/// Saves a screen note ("something's off"): the page's PNG bytes as the request's body, what the window knows of the page as JSON
/// (percent-encoded) in the `x-screen-note` header; a long page's parts one after another, their sizes in `x-picture-parts`
/// (0.187.0). The host adds the time and its own version. Returns the note's name and folder.
#[tauri::command]
async fn save_screen_note(
    app: tauri::AppHandle,
    request: tauri::ipc::Request<'_>,
) -> Result<screen_notes::Saved, Failure> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err(Failure::refused("a note's picture is sent as its bytes"));
    };
    let note: screen_notes::NoteRequest = request
        .headers()
        .get("x-screen-note")
        .and_then(|value| value.to_str().ok())
        .map(pictures::decode_name)
        .and_then(|text| serde_json::from_str(&text).ok())
        .ok_or_else(|| Failure::refused("the note's details did not come with it"))?;
    let (bytes, sizes) = (bytes.clone(), picture_parts_header(&request));
    let data = data_folder(&app)?;
    let version = app.package_info().version.to_string();
    blocking(move || {
        let parts = pictures::split_parts(&bytes, sizes.as_deref()).map_err(Failure::refused)?;
        screen_notes::save(&data, &note, &version, &parts, &companion_core::time::now_utc())
    })
    .await
}

/// The screen notes: open ones newest first, and the newest dealt with.
#[tauri::command]
async fn screen_notes_list(app: tauri::AppHandle) -> Result<screen_notes::Notes, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(screen_notes::list(&data))).await
}

/// Whether a note can open in a session's panel in the person's editor, or why not (0.225.0). Only looks.
#[tauri::command]
async fn note_session_way() -> Result<companion_core::session_panel::Way, Failure> {
    blocking(|| Ok(companion_core::session_panel::way())).await
}

/// Opens that panel with a note's words in its box, on the person's press; the words are not sent.
#[tauri::command]
async fn note_session_start(app: tauri::AppHandle, id: String) -> Result<companion_core::session_panel::Way, Failure> {
    let data = data_folder(&app)?;
    blocking(move || note_session::start(&data, &id)).await
}

/// A note's words for a session, as the tool kit gives them: for the clipboard and the Chat page. Only reads.
#[tauri::command]
async fn note_session_words(app: tauri::AppHandle, id: String) -> Result<String, Failure> {
    let data = data_folder(&app)?;
    blocking(move || note_session::words(&data, &id)).await
}

/// Shows a screen note's picture in the file manager.
#[tauri::command]
async fn show_screen_note(app: tauri::AppHandle, id: String) -> Result<(), Failure> {
    let data = data_folder(&app)?;
    blocking(move || screen_notes::show(&data, &id)).await
}

/// What a copy of this program's records would hold, where it goes, and how old the newest copy is.
#[tauri::command]
async fn records_status() -> Result<serde_json::Value, Failure> {
    blocking(records_backup::status).await
}

/// Copies this program's records into a new dated folder, once the owner presses Back up now.
#[tauri::command]
async fn backup_records() -> Result<records_backup::BackupResult, Failure> {
    blocking(records_backup::backup).await
}

/// The copies the installer made before each install, and whether their repeated files are kept once by itself (0.249.0).
#[tauri::command]
async fn install_copies(app: tauri::AppHandle) -> Result<install_copies::Copies, Failure> {
    let data = data_folder(&app)?;
    blocking(move || install_copies::status(&data)).await
}

/// Keeps the person's choice of folding by itself; switched on, it starts at once in the background.
#[tauri::command]
async fn choose_folding(app: tauri::AppHandle, on: bool) -> Result<bool, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        let chosen = install_copies::choose(&data, on)?;
        if chosen {
            install_copies::look_soon(data);
        }
        Ok(chosen)
    })
    .await
}

/// Deletes the older copies the window listed, once the person typed how many.
#[tauri::command]
async fn thin_install_copies(plan: String, typed: u32) -> Result<install_copies::Thinned, Failure> {
    blocking(move || install_copies::thin(&plan, typed)).await
}

/// Whether the pictures and sounds AI services made for plugins are on GitHub.
#[tauri::command]
async fn paid_originals() -> Result<serde_json::Value, Failure> {
    blocking(install_copies::originals).await
}

/// Each of a game's repositories that lists safe copies: what is copied, changed since, or never copied (0.42.0). Only reads.
#[tauri::command]
async fn safe_copies_status(
    game: String,
    on_progress: Channel<kit::Progress>,
) -> Result<Vec<safe_copies::RepositoryCopies>, Failure> {
    blocking(move || safe_copies::read(&game, Some(&hearing(on_progress)))).await
}

/// Copy now: copies what changed and pushes the repository's copy, once the owner presses it (0.42.0).
#[tauri::command]
async fn safe_copies_copy(
    game: String,
    repository: String,
    list: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<safe_copies::CopyResult, Failure> {
    let list = list.unwrap_or(false);
    blocking(move || safe_copies::copy_now(&game, &repository, list, Some(&hearing(on_progress)))).await
}

/// Check the copies: hashes every copy again against its record (0.42.0). Only reads.
#[tauri::command]
async fn safe_copies_check(
    game: String,
    repository: String,
    list: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<safe_copies::CopyResult, Failure> {
    let list = list.unwrap_or(false);
    blocking(move || safe_copies::check(&game, &repository, list, Some(&hearing(on_progress)))).await
}

/// The daily run of every safe copy: whether it is set, when, and how the last went (0.44.0). Only reads.
#[tauri::command]
async fn safe_copies_daily(on_progress: Channel<kit::Progress>) -> Result<safe_copies::CopyResult, Failure> {
    blocking(move || safe_copies::daily(Some(&hearing(on_progress)))).await
}

/// Sets the daily run to the time the owner pressed, or turns it off with no time (0.44.0).
#[tauri::command]
async fn safe_copies_set_daily(
    at: Option<String>,
    times: Option<u8>,
    on_progress: Channel<kit::Progress>,
) -> Result<safe_copies::CopyResult, Failure> {
    blocking(move || safe_copies::set_daily(at.as_deref(), times.unwrap_or(1), Some(&hearing(on_progress)))).await
}

/// What packing the earlier copies would free, and what is packed already (0.221.0). Only reads.
#[tauri::command]
async fn safe_copies_packing(on_progress: Channel<kit::Progress>) -> Result<safe_copies::CopyResult, Failure> {
    blocking(move || safe_copies::packing(Some(&hearing(on_progress)))).await
}

/// Packs the earlier copies, once the owner confirms (0.221.0).
#[tauri::command]
async fn safe_copies_pack(on_progress: Channel<kit::Progress>) -> Result<safe_copies::CopyResult, Failure> {
    blocking(move || safe_copies::pack(Some(&hearing(on_progress)))).await
}

/// Each place of large files, the room it takes on the disk, and how it is kept small or why not (0.226.0). Only reads.
#[tauri::command]
async fn safe_copies_small(on_progress: Channel<kit::Progress>) -> Result<safe_copies::CopyResult, Failure> {
    blocking(move || safe_copies::small(Some(&hearing(on_progress)))).await
}

/// Keeps large files small in place, once the owner confirms (0.226.0).
#[tauri::command]
async fn safe_copies_keep_small(on_progress: Channel<kit::Progress>) -> Result<safe_copies::CopyResult, Failure> {
    blocking(move || safe_copies::keep_small(Some(&hearing(on_progress)))).await
}

/// The daily run leaves large files alone from now on (0.226.0).
#[tauri::command]
async fn safe_copies_stop_small(on_progress: Channel<kit::Progress>) -> Result<safe_copies::CopyResult, Failure> {
    blocking(move || safe_copies::stop_small(Some(&hearing(on_progress)))).await
}

/// Restore: copies one set, or one training of it, into a folder the owner picked, once they confirm (0.43.0).
#[tauri::command]
#[allow(clippy::too_many_arguments)]
async fn safe_copies_restore(
    game: String,
    repository: String,
    list: Option<bool>,
    set: String,
    unit: Option<String>,
    to: String,
    overwrite: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<safe_copies::CopyResult, Failure> {
    let list = list.unwrap_or(false);
    blocking(move || {
        safe_copies::restore(
            &game,
            &repository,
            list,
            &set,
            unit.as_deref(),
            &to,
            overwrite,
            Some(&hearing(on_progress)),
        )
    })
    .await
}

/// Let go: removes one copy the tools list as no longer taken, once the owner confirms (0.43.0).
#[tauri::command]
async fn safe_copies_let_go(
    game: String,
    repository: String,
    list: Option<bool>,
    copy: String,
    on_progress: Channel<kit::Progress>,
) -> Result<safe_copies::CopyResult, Failure> {
    let list = list.unwrap_or(false);
    blocking(move || safe_copies::let_go(&game, &repository, list, &copy, Some(&hearing(on_progress)))).await
}

/// Every game Steam has installed, with guesses at each one's data folder and whether the list holds it (0.31.0). Only reads.
#[tauri::command]
async fn steam_games(on_progress: Channel<kit::Progress>) -> Result<games_page::SteamGames, Failure> {
    blocking(move || games_page::steam_games(Some(&hearing(on_progress)))).await
}

/// Adds a game to the owner's list, once they press Add; the list as it was is kept beside it (0.31.0).
#[tauri::command]
async fn add_game(game: companion_core::games::NewGame) -> Result<games_page::Added, Failure> {
    blocking(move || games_page::add(&game)).await
}

/// Adds the folder of a project that is no game, once the person picked it (0.240.0); starts the list where there is none.
#[tauri::command]
async fn add_project_folder(folder: String) -> Result<games_page::Added, Failure> {
    blocking(move || games_page::add_folder(&folder)).await
}

/// Starts an empty games list on First steps, with the folder the person's projects are in if they chose one (0.35.0).
#[tauri::command]
async fn start_games_list(root: Option<String>) -> Result<String, Failure> {
    blocking(move || companion_core::games::start(root.as_deref()).map(|path| path.display().to_string())).await
}

/// The last copy the timer made or tried in this run, for Home and the Settings page (0.29.0).
#[tauri::command]
async fn records_automatic() -> Result<Option<records_backup::Automatic>, Failure> {
    Ok(records_backup::last_automatic())
}

/// Windows' own folder or file picker, opened where the current value is. Only answers with the path chosen (0.29.0).
#[tauri::command]
async fn pick_path(
    app: tauri::AppHandle,
    kind: String,
    title: String,
    current: Option<String>,
) -> Result<Option<String>, Failure> {
    let kind = pick::Kind::named(&kind)?;
    blocking(move || pick::pick(&app, kind, &title, current.as_deref())).await
}

/// The Sessions page's answer, and Home's line (0.236.0): who has the PC, who waits, every agent session and what it holds.
#[tauri::command]
async fn sessions_show() -> Result<serde_json::Value, Failure> {
    blocking(sessions_page::read).await
}

/// The night's story (0.237.0): what every agent session did in one stretch of time, by default the last time the person was away.
#[tauri::command]
async fn story_show(
    hours: Option<u32>,
    night: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    queued(None, move || night_story::read(hours, night.as_deref(), Some(&hearing(on_progress)))).await
}

/// What one session said last (0.238.0): a conversation's own words, so only on the person's press, and kept nowhere.
#[tauri::command]
async fn story_last_words(session: String, until: String) -> Result<serde_json::Value, Failure> {
    blocking(move || night_story::last_words(&session, &until)).await
}

/// Whose each unfinished file is, in every repository on the games list (0.236.0). Only reads; it takes some seconds.
#[tauri::command]
async fn sessions_checkouts(on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    queued(None, move || sessions_page::checkouts(Some(&hearing(on_progress)))).await
}

/// Where two sessions' unfinished work would clash once both land (0.237.0). Only reads; it takes some seconds.
#[tauri::command]
async fn sessions_clashes(on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    queued(None, move || sessions_page::clashes(Some(&hearing(on_progress)))).await
}

/// What lets sessions work together and is not in Claude Code's settings yet, with the lines to add (0.240.0). Only reads.
#[tauri::command]
async fn sessions_setup() -> Result<serde_json::Value, Failure> {
    blocking(sessions_page::setup).await
}

/// Puts one waiting session next, or takes its mark off again, on the owner's press (0.236.0).
#[tauri::command]
async fn sessions_put_next(place: String) -> Result<serde_json::Value, Failure> {
    blocking(move || sessions_page::put_next(&place)).await
}

/// I'm off to sleep, or I'm here, on the owner's press (0.236.0).
#[tauri::command]
async fn sessions_away(asleep: bool) -> Result<serde_json::Value, Failure> {
    blocking(move || sessions_page::away(asleep)).await
}

/// The handoffs that wait to be started, the projects one can be written for, and where a press can open one (0.244.0). Only reads.
#[tauri::command]
async fn handoffs_waiting() -> Result<serde_json::Value, Failure> {
    blocking(handoff_queue::read).await
}

/// Which of them cannot run side by side (0.244.0). Only reads; it takes some seconds.
#[tauri::command]
async fn handoffs_beside(on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    queued(None, move || handoff_queue::beside(Some(&hearing(on_progress)))).await
}

/// What needs the owner, what can be started side by side now, and why the rest is held back (0.250.0, What next). Only reads. Kept:
/// the last reading of the design lists sorted again, in about a second; else every list is read, which takes some seconds or more.
#[tauri::command]
async fn next_work(
    app: tauri::AppHandle,
    kept: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    if kept {
        return blocking(move || what_next::read(&data, true, None)).await;
    }
    queued(None, move || what_next::read(&data, false, Some(&hearing(on_progress)))).await
}

/// Keeps the owner's own word about one slice, on their press (0.250.0): held back with a reason, first, or the files it changes.
#[tauri::command]
async fn next_work_mark(
    kind: String,
    repository: String,
    slice: String,
    words: String,
) -> Result<serde_json::Value, Failure> {
    blocking(move || what_next::mark(&kind, &repository, &slice, &words)).await
}

/// Whether an AI's sorting of what can start holds against the lists, every fault in a line (0.252.0). Only reads.
#[tauri::command]
async fn next_work_sort_check(answer: String) -> Result<serde_json::Value, Failure> {
    blocking(move || what_next::sort_check(&answer)).await
}

/// Uses that sorting, on the owner's press; it is checked once more first (0.252.0).
#[tauri::command]
async fn next_work_sort_use(answer: String, by: String) -> Result<serde_json::Value, Failure> {
    blocking(move || what_next::sort_use(&answer, &by)).await
}

/// Goes back to the plain sorting, on the owner's press (0.252.0).
#[tauri::command]
async fn next_work_sort_plain() -> Result<(), Failure> {
    blocking(what_next::sort_plain).await
}

/// The ideas that no design list holds (0.252.0). Only reads.
#[tauri::command]
async fn ideas_read() -> Result<serde_json::Value, Failure> {
    blocking(ideas::read).await
}

/// Keeps the idea in an AI's answer, which the owner asked for (0.252.0).
#[tauri::command]
async fn ideas_answered(answer: String, by: String) -> Result<serde_json::Value, Failure> {
    blocking(move || ideas::answered(&answer, &by)).await
}

/// Keeps one idea, or waves it away, on the owner's press (0.252.0).
#[tauri::command]
async fn ideas_settle(id: String, keep: bool) -> Result<serde_json::Value, Failure> {
    blocking(move || ideas::settle(&id, keep)).await
}

/// How far What next goes (0.250.0): 0 shows, 1 suggests, 2 prepares.
#[tauri::command]
async fn how_far(app: tauri::AppHandle) -> Result<u64, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(what_next::level(&data))).await
}

/// Keeps the owner's choice of it.
#[tauri::command]
async fn choose_how_far(app: tauri::AppHandle, level: u64) -> Result<u64, Failure> {
    let data = data_folder(&app)?;
    blocking(move || what_next::choose_level(&data, level)).await
}

/// What is worth saying once about the agent sessions, less what the owner switched off or put away (0.251.0). Only reads.
#[tauri::command]
async fn notices_read(app: tauri::AppHandle) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || notices::read(&data)).await
}

/// Not now, on the owner's press (0.251.0): these notices are not said again for two weeks.
#[tauri::command]
async fn notices_not_now(app: tauri::AppHandle, keys: Vec<String>) -> Result<(), Failure> {
    let data = data_folder(&app)?;
    blocking(move || notices::not_now(&data, &keys)).await
}

/// Every notice put away is said again, on the owner's press (0.251.0).
#[tauri::command]
async fn notices_bring_back(app: tauri::AppHandle) -> Result<(), Failure> {
    let data = data_folder(&app)?;
    blocking(move || notices::bring_back(&data)).await
}

/// Which kinds of notice are switched off (0.251.0).
#[tauri::command]
async fn notices_off(app: tauri::AppHandle) -> Result<Vec<String>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(notices::off(&data))).await
}

/// Switches one kind of notice on or off, on the owner's press (0.251.0).
#[tauri::command]
async fn notices_choose(app: tauri::AppHandle, kind: String, on: bool) -> Result<Vec<String>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || notices::choose(&data, &kind, on)).await
}

/// Opens the session that left a question standing, in the owner's editor, on their press (0.251.0). It writes and sends nothing.
#[tauri::command]
async fn notice_open(key: String) -> Result<serde_json::Value, Failure> {
    blocking(move || notices::open(&key)).await
}

/// Which session came from which, as a tree (0.251.0). Only reads; some seconds the first time.
#[tauri::command]
async fn sessions_family(days: u32, on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    queued(None, move || sessions_page::family(days, Some(&hearing(on_progress)))).await
}

/// Saves a handoff in the owner's own words, on their press (0.244.0): one file in the queue.
#[tauri::command]
async fn handoff_write(root: String, name: String, words: String) -> Result<serde_json::Value, Failure> {
    blocking(move || handoff_queue::write(&root, &name, &words)).await
}

/// Opens a new session's tab in the owner's editor with a handoff's words in its box, on their press (0.244.0). It sends nothing.
#[tauri::command]
async fn handoff_open(id: String, front: bool) -> Result<serde_json::Value, Failure> {
    blocking(move || handoff_queue::open(&id, front)).await
}

/// Marks a handoff as needed no more, on the owner's press (0.244.0). Nothing is deleted.
#[tauri::command]
async fn handoff_not_needed(id: String) -> Result<serde_json::Value, Failure> {
    blocking(move || handoff_queue::not_needed(&id)).await
}

/// Who left which session a message, and whether it was read, without a word of any (0.244.0). Only reads.
#[tauri::command]
async fn messages_list() -> Result<serde_json::Value, Failure> {
    blocking(messages_page::read).await
}

/// Keeps the owner's words for one session, on their press (0.244.0). The session is told where they are at its next step.
#[tauri::command]
async fn message_leave(session: String, words: String) -> Result<serde_json::Value, Failure> {
    blocking(move || messages_page::leave(&session, &words)).await
}

/// One message's words, as the owner opens it (0.244.0). Only reads.
#[tauri::command]
async fn message_words(id: String) -> Result<serde_json::Value, Failure> {
    blocking(move || messages_page::words(&id)).await
}

/// Takes back a message no session has read, on the owner's press (0.244.0): its words are deleted.
#[tauri::command]
async fn message_take_back(id: String) -> Result<serde_json::Value, Failure> {
    blocking(move || messages_page::take_back(&id)).await
}

/// How far along each design project is, slice by slice, in every repository that keeps design lists (0.197.0, slice dp-s3).
#[tauri::command]
async fn designs_list(
    app: tauri::AppHandle,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("designs_list", &["all"]), Asked::page(fresh), move || {
        designs_page::read(Some(&hearing(on_progress)))
    })
    .await
}

/// One slice's handoff, the prompt the Designs page copies for a session (0.202.0, phobos-rimworld's slice ho-s4). Only reads.
#[tauri::command]
async fn designs_handoff(repository: String, slice: String) -> Result<serde_json::Value, Failure> {
    blocking(move || designs_page::handoff(&repository, &slice)).await
}

/// Saves one slice's handoff in the queue, on the owner's press (0.202.0): one file in this program's handoffs folder, which the
/// session-start hook lists. The owner's own words go first in it, whole (0.250.0). `with` names more slices for the same one (0.252.0).
#[tauri::command]
async fn designs_queue_add(
    repository: String,
    slice: String,
    with: Option<Vec<String>>,
    name: Option<String>,
    words: Option<String>,
) -> Result<serde_json::Value, Failure> {
    let ids: Vec<String> = std::iter::once(slice).chain(with.unwrap_or_default()).collect();
    let (name, words) = (name.unwrap_or_default(), words.unwrap_or_default());
    blocking(move || designs_page::queue_add(&repository, &ids, &name, &words)).await
}

/// What can run together: the ready slices' waves and clashes across every repository that keeps design lists (0.202.0). Only
/// reads; it takes some seconds, so its progress reaches the page's bar.
#[tauri::command]
async fn designs_plan(
    app: tauri::AppHandle,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("designs_plan", &["all"]), Asked::page(fresh), move || {
        designs_page::plan(Some(&hearing(on_progress)))
    })
    .await
}

/// The decisions waiting for the owner, in every repository on the list and this program's own.
#[tauri::command]
async fn decisions_list() -> Result<serde_json::Value, Failure> {
    blocking(decisions_page::read).await
}

/// The lines an AI program needs to start the kit's MCP server (0.70.0, Settings → AI). Only reads.
#[tauri::command]
async fn ai_programs_setup(app: tauri::AppHandle) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_programs::read(&data)).await
}

/// AI services for help on pages (0.71.0, Settings → AI): the services, the person's choices, where each key comes from, and the
/// month's count. Only reads.
#[tauri::command]
async fn ai_status(app: tauri::AppHandle) -> Result<companion_core::ai::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(companion_core::ai::status(&data))).await
}

/// Keeps the person's choice of AI service.
#[tauri::command]
async fn ai_choose_service(app: tauri::AppHandle, service: String) -> Result<companion_core::ai::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::ai::choose_service(&data, &service)).await
}

/// Keeps the person's choice of model for one service.
#[tauri::command]
async fn ai_choose_model(
    app: tauri::AppHandle,
    service: String,
    model: String,
) -> Result<companion_core::ai::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::ai::choose_model(&data, &service, &model)).await
}

/// Keeps the person's choice of answer length.
#[tauri::command]
async fn ai_choose_length(
    app: tauri::AppHandle,
    length: companion_core::ai::Length,
) -> Result<companion_core::ai::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::ai::choose_length(&data, length)).await
}

/// Keeps a key the person typed in the operating system's key store; it never comes back to the window.
#[tauri::command]
async fn ai_keep_key(
    app: tauri::AppHandle,
    service: String,
    key: String,
) -> Result<companion_core::ai::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::ai::keep_key(&data, &service, &key)).await
}

/// Forgets a service's kept key.
#[tauri::command]
async fn ai_forget_key(app: tauri::AppHandle, service: String) -> Result<companion_core::ai::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::ai::forget_key(&data, &service)).await
}

/// A service's own list of models, on a press, through the same gate as a question.
#[tauri::command]
async fn ai_models(app: tauri::AppHandle, service: String) -> Result<Vec<String>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::ai::models(&data, &service)).await
}

/// What Explain this fault would send, built by the host from the fault the Logs page last read; nothing is sent yet.
#[tauri::command]
async fn ai_prepare_fault(app: tauri::AppHandle, game: String, fault: String) -> Result<ai_help::Prepared, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::prepare_fault(&data, &game, &fault)).await
}

/// What Summarise this version would send, built by the host from the changelogs the Changes page last read (0.72.0).
#[tauri::command]
async fn ai_prepare_version(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    changelog: String,
    version: String,
) -> Result<ai_help::Prepared, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::prepare_version(&data, &game, &repository, &changelog, &version)).await
}

/// What "What does this mean for my mods?" would send, built from a repository's last update check (0.72.0).
#[tauri::command]
async fn ai_prepare_update_check(
    app: tauri::AppHandle,
    game: String,
    repository: String,
) -> Result<ai_help::Prepared, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::prepare_update_check(&data, &game, &repository)).await
}

/// What a question of the person's own about a part of a page would send (0.144.0): checked, and shown whole; nothing is sent.
#[tauri::command]
async fn ai_prepare_question(app: tauri::AppHandle, question: ai_help::Question) -> Result<ai_help::Prepared, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::prepare_question(&data, &question)).await
}

/// What a question for a whole new text would send (0.225.0): the person's words and the text being edited, shown whole; nothing is
/// sent, and the answer is only words for the window to compare.
#[tauri::command]
async fn ai_prepare_proposal(app: tauri::AppHandle, question: ai_help::Question) -> Result<ai_help::Prepared, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::prepare_proposal(&data, &question)).await
}

/// What Sort these for me would send (0.252.0): the kit's words about what can start, and the last answer's faults where the owner asks
/// again. Nothing is sent.
#[tauri::command]
async fn ai_prepare_sort(app: tauri::AppHandle, again: bool) -> Result<ai_help::Prepared, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::prepare_sort(&data, again)).await
}

/// What Ask for an unlisted idea would send (0.252.0): the names of planned work and the ideas there were. Nothing is sent.
#[tauri::command]
async fn ai_prepare_idea(app: tauri::AppHandle) -> Result<ai_help::Prepared, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::prepare_idea(&data)).await
}

/// Sends the question last prepared, on the person's press, streaming the answer's text and each report the model asks for
/// through the window's channel; it answers, or waits on the person's yes for a report an online model asked for (0.73.0).
#[tauri::command]
async fn ai_send(app: tauri::AppHandle, id: u64, on_event: Channel<ai_help::Event>) -> Result<ai_help::Step, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::send(&data, id, &mut |event| drop(on_event.send(event)))).await
}

/// The person's yes or no to the report an online model asked for, shown whole first (0.73.0); the question then goes on.
#[tauri::command]
async fn ai_answer_call(
    app: tauri::AppHandle,
    id: u64,
    allow: bool,
    on_event: Channel<ai_help::Event>,
) -> Result<ai_help::Step, Failure> {
    let data = data_folder(&app)?;
    blocking(move || ai_help::answer_call(&data, id, allow, &mut |event| drop(on_event.send(event)))).await
}

/// Keeps whether the model may ask the tool kit's reports while it answers (0.73.0).
#[tauri::command]
async fn ai_choose_tools(app: tauri::AppHandle, on: bool) -> Result<companion_core::ai::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::ai::choose_tools(&data, on)).await
}

/// Keeps whether an AI that asks the kit's reports may read mods' saved settings too (0.226.0); off until switched on.
#[tauri::command]
async fn ai_choose_mod_settings(app: tauri::AppHandle, on: bool) -> Result<companion_core::ai::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::ai::choose_mod_settings(&data, on)).await
}

/// The Chat page's switch, the agents with whether each is on this computer, and the one running (0.74.0). Only reads.
#[tauri::command]
async fn chat_status(app: tauri::AppHandle) -> Result<chat_page::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(chat_page::status(&data))).await
}

/// Switches the Chat page on or off; off also ends an agent that is running.
#[tauri::command]
async fn chat_switch(app: tauri::AppHandle, on: bool) -> Result<chat_page::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || chat_page::switch(&data, on)).await
}

/// Keeps the chosen agent.
#[tauri::command]
async fn chat_choose(app: tauri::AppHandle, agent: String) -> Result<chat_page::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || chat_page::choose(&data, &agent)).await
}

/// Keeps how the agent's commands are handled (0.84.0): refused, ask or automatic.
#[tauri::command]
async fn chat_commands(app: tauri::AppHandle, mode: String) -> Result<chat_page::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || chat_page::choose_commands(&data, &mode)).await
}

/// Keeps whether a saved screen note offers to open on the Chat page (0.225.0).
#[tauri::command]
async fn chat_notes(app: tauri::AppHandle, on: bool) -> Result<chat_page::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || chat_page::choose_notes(&data, on)).await
}

/// The person's answer to a command the agent asked to run through the Companion (0.84.0): run, no or for-chat.
#[tauri::command]
async fn chat_command(request: String, answer: String) -> Result<(), Failure> {
    blocking(move || chat_page::answer_command(&request, &answer)).await
}

/// The person allows the command a permission question names for the rest of this chat (0.84.0).
#[tauri::command]
async fn chat_allow_for_chat(request: String) -> Result<(), Failure> {
    blocking(move || chat_page::allow_for_chat(&request)).await
}

/// Starts the chosen agent in a repository of the game, on the person's press; what it says comes through the channel.
#[tauri::command]
async fn chat_start(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    on_event: Channel<companion_core::acp::Event>,
) -> Result<chat_page::Started, Failure> {
    let data = data_folder(&app)?;
    let hear: companion_core::acp::OnEvent = std::sync::Arc::new(move |event| drop(on_event.send(event)));
    blocking(move || chat_page::start(&data, &game, &repository, hear)).await
}

/// One message from the person; answers when the agent's turn ends, with why it ended.
#[tauri::command]
async fn chat_prompt(text: String) -> Result<String, Failure> {
    blocking(move || chat_page::prompt(&text)).await
}

/// Asks the agent to stop its turn.
#[tauri::command]
async fn chat_cancel() -> Result<(), Failure> {
    blocking(chat_page::cancel).await
}

/// The person's answer to a permission the agent asked: one of the options it offered, or none.
#[tauri::command]
async fn chat_permission(request: String, option: Option<String>) -> Result<(), Failure> {
    blocking(move || chat_page::answer_permission(&request, option.as_deref())).await
}

/// The person's answer to a change the agent asked to make through the Companion, shown whole first (0.75.0).
#[tauri::command]
async fn chat_write(request: String, allow: bool) -> Result<(), Failure> {
    blocking(move || chat_page::answer_write(&request, allow)).await
}

/// Ends the agent running, with every process it started.
#[tauri::command]
async fn chat_end() -> Result<(), Failure> {
    blocking(chat_page::end).await
}

/// Records the owner's answer to one decision, once they press Decide.
#[tauri::command]
async fn answer_decision(
    repository: String,
    root: String,
    id: String,
    option: String,
    words: String,
) -> Result<decisions_page::AnswerResult, Failure> {
    blocking(move || decisions_page::answer(&repository, &root, &id, &option, &words)).await
}

/// Keeps a finding as a question for the owner, in this program's folder, once they press Make this a question (0.153.0).
#[tauri::command]
async fn raise_question(
    repository: String,
    id: String,
    question: String,
    context: String,
) -> Result<decisions_page::AnswerResult, Failure> {
    blocking(move || decisions_page::raise(&repository, &id, &question, &context)).await
}

/// The pictures and sounds waiting for the owner's pick, in every repository that keeps a picks file (0.55.0). Only reads.
#[tauri::command]
async fn picks_list() -> Result<serde_json::Value, Failure> {
    blocking(picks_page::read).await
}

/// Records the owner's pick, a try or none, once they press it (0.55.0).
#[tauri::command]
async fn answer_pick(
    repository: String,
    id: String,
    picks: Vec<String>,
    used: String,
    words: String,
) -> Result<picks_page::PickResult, Failure> {
    blocking(move || picks_page::answer(&repository, &id, &picks, &used, &words)).await
}

/// Every repository of the game that keeps a Workshop catalogue, with its status and what waits (0.69.0). Only reads.
#[tauri::command]
async fn publish_read(app: tauri::AppHandle, game: String, fresh: Option<bool>) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    reading(&app, Question::new("publish_read", &[&game]), Asked::page(fresh), move || publish_page::read(&game, &data))
        .await
}

/// How many versions wait for an upload across the game's repositories, for Home's note (0.69.0). Only reads.
#[tauri::command]
async fn publish_waiting(game: String) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::waiting(&game)).await
}

/// One mod's card: the change note Steam would get, tags, Required items, receipts (0.69.0). Only reads.
#[tauri::command]
async fn publish_show(game: String, repository: String, mod_name: String) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::show(&game, &repository, &mod_name)).await
}

/// A mod's Workshop page as text, with every problem (0.69.0). Only reads.
#[tauri::command]
async fn publish_page_text(game: String, repository: String, mod_name: String) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::page(&game, &repository, &mod_name)).await
}

/// One picture of a mod's page, raw, for the preview: only a file the page's last reading named (0.171.0). Only reads.
#[tauri::command]
async fn publish_page_picture(
    game: String,
    repository: String,
    mod_name: String,
    path: String,
) -> Result<tauri::ipc::Response, Failure> {
    blocking(move || publish_page::page_picture(&game, &repository, &mod_name, &path).map(tauri::ipc::Response::new))
        .await
}

/// Checks a page's text without writing anything (0.69.0).
#[tauri::command]
async fn publish_check_page(
    game: String,
    repository: String,
    mod_name: String,
    text: String,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::check_page(&game, &repository, &mod_name, &text)).await
}

/// Saves a page's text on the owner's press; the kit refuses one with problems (0.69.0).
#[tauri::command]
async fn publish_save_page(
    game: String,
    repository: String,
    mod_name: String,
    text: String,
    expect: Option<String>,
) -> Result<publish_page::PressResult, Failure> {
    blocking(move || publish_page::save_page(&game, &repository, &mod_name, &text, expect.as_deref())).await
}

/// Writes a mod's release notes and stages a checked candidate, offline, on the owner's press (0.69.0).
#[tauri::command]
async fn publish_prepare(
    game: String,
    repository: String,
    mod_name: String,
    build: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<publish_page::PressResult, Failure> {
    blocking(move || publish_page::prepare(&game, &repository, &mod_name, build, Some(&hearing(on_progress)))).await
}

/// Sends a mod to the Workshop, only on the owner's press and their yes, while the setting is on (0.69.0).
#[tauri::command]
#[allow(clippy::too_many_arguments)]
async fn publish_upload(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    mod_name: String,
    kind: String,
    via: String,
    past_hold: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<publish_page::PressResult, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        publish_page::upload(&game, &repository, &mod_name, &kind, &via, past_hold, &data, Some(&hearing(on_progress)))
    })
    .await
}

/// Sends a mod's Workshop page and pictures alone, only on the owner's press and their yes, while the setting is on (0.227.0).
#[tauri::command]
#[allow(clippy::too_many_arguments)]
async fn publish_send_page(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    mod_name: String,
    via: String,
    fingerprint: String,
    past_hold: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<publish_page::PressResult, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        publish_page::send_page(
            &game,
            &repository,
            &mod_name,
            &via,
            &fingerprint,
            past_hold,
            &data,
            Some(&hearing(on_progress)),
        )
    })
    .await
}

/// A batch's plan for the mods the window ticked: what goes up, in which order, and why any is left out (0.156.0). Only reads.
#[tauri::command]
async fn publish_batch_plan(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    mods: Option<Vec<String>>,
    public: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    queued(None, move || publish_page::batch_plan(&game, &repository, mods, public, &data, Some(&hearing(on_progress))))
        .await
}

/// Opens the folder where each batch run keeps its log, on the owner's press (0.165.2).
#[tauri::command]
async fn publish_open_batch_logs() -> Result<(), Failure> {
    blocking(publish_page::open_batch_logs).await
}

/// Sends the batch the owner said yes to, on their press, while the setting is on (0.156.0).
#[tauri::command]
#[allow(clippy::too_many_arguments)]
async fn publish_batch_run(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    mods: Vec<String>,
    public: bool,
    via: String,
    on_progress: Channel<kit::Progress>,
) -> Result<publish_page::PressResult, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        publish_page::batch_run(&game, &repository, &mods, public, &via, &data, Some(&hearing(on_progress)))
    })
    .await
}

/// Reads each item back from Steam's public pages and writes what they show, on the owner's press (0.69.0).
#[tauri::command]
async fn publish_pull(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    on_progress: Channel<kit::Progress>,
) -> Result<publish_page::PressResult, Failure> {
    let data = data_folder(&app)?;
    blocking(move || publish_page::pull(&game, &repository, &data, Some(&hearing(on_progress)))).await
}

/// Asks Steam whether each item is still there, on the owner's press and yes (0.159.0): as the owner through the running Steam
/// client (`client`), or on Steam's public pages.
#[tauri::command]
async fn publish_on_steam(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    client: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<publish_page::PressResult, Failure> {
    let data = data_folder(&app)?;
    blocking(move || publish_page::on_steam(&game, &repository, client, &data, Some(&hearing(on_progress)))).await
}

/// Starts over mods the owner's Steam client named gone, on the owner's press and yes (0.159.0).
#[tauri::command]
async fn publish_start_over(
    game: String,
    repository: String,
    mods: Vec<String>,
) -> Result<publish_page::PressResult, Failure> {
    blocking(move || publish_page::start_over(&game, &repository, &mods)).await
}

/// Opens an item the last card named in the Steam client (0.69.0).
#[tauri::command]
async fn publish_gallery_read(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    mod_name: String,
    refresh: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        publish_page::gallery::read(&game, &repository, &mod_name, refresh, &data, Some(&hearing(on_progress)))
    })
    .await
}

#[tauri::command]
async fn publish_gallery_plan(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    mod_name: String,
    entries: serde_json::Value,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        publish_page::gallery::plan(&game, &repository, &mod_name, entries, &data, Some(&hearing(on_progress)))
    })
    .await
}

#[tauri::command]
async fn publish_gallery_discard(
    game: String,
    repository: String,
    mod_name: String,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::gallery::discard(&game, &repository, &mod_name)).await
}

#[tauri::command]
async fn publish_gallery_send(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    mod_name: String,
    on_progress: Channel<kit::Progress>,
) -> Result<publish_page::PressResult, Failure> {
    let data = data_folder(&app)?;
    blocking(move || publish_page::gallery::send(&game, &repository, &mod_name, &data, Some(&hearing(on_progress))))
        .await
}

#[tauri::command]
async fn publish_gallery_choose(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    mod_name: String,
    title: String,
) -> Result<Option<String>, Failure> {
    blocking(move || publish_page::gallery::choose(&app, &game, &repository, &mod_name, &title)).await
}

#[tauri::command]
async fn publish_gallery_accepted(
    game: String,
    repository: String,
    mod_name: String,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::gallery::accepted(&game, &repository, &mod_name)).await
}

/// A mod's Workshop page pictures, card by card, with what moved since each was drawn (0.177.0). Only reads.
#[tauri::command]
async fn publish_pictures_read(
    game: String,
    repository: String,
    mod_name: String,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::read(&game, &repository, &mod_name, Some(&hearing(on_progress)))).await
}

/// Draws a mod's page pictures into the kit's preview folder, on the owner's press (0.177.0).
#[tauri::command]
async fn publish_pictures_draw(
    game: String,
    repository: String,
    mod_name: String,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::draw(&game, &repository, &mod_name, Some(&hearing(on_progress)))).await
}

/// Puts a mod's previewed page pictures in place, on the owner's press (0.177.0).
#[tauri::command]
async fn publish_pictures_accept(
    game: String,
    repository: String,
    mod_name: String,
    cards: Vec<String>,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::accept(&game, &repository, &mod_name, cards)).await
}

/// Writes a mod's card words as text under their pictures on its page, on the owner's press (0.179.0).
#[tauri::command]
async fn publish_pictures_write_text(
    game: String,
    repository: String,
    mod_name: String,
    cards: Vec<String>,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::write_text(&game, &repository, &mod_name, cards)).await
}

/// Writes a night request for a mod's tiles with no picture, on the owner's press; never starts a run (0.180.0).
#[tauri::command]
async fn publish_pictures_night(
    game: String,
    repository: String,
    mod_name: String,
    tiles: Vec<publish_page::pictures::NightTile>,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::send_to_night(&game, &repository, &mod_name, tiles)).await
}

/// Names each arrived night pick as its tile's icon in a mod's card list, on the owner's press (0.180.0).
#[tauri::command]
async fn publish_pictures_fill(
    game: String,
    repository: String,
    mod_name: String,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::fill(&game, &repository, &mod_name)).await
}

/// A mod's card list itself, for the Pictures tab's form (0.178.0). Only reads.
#[tauri::command]
async fn publish_pictures_list(
    game: String,
    repository: String,
    mod_name: String,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::list_text(&game, &repository, &mod_name)).await
}

/// The pictures a tile may take, as the kit lists them (0.178.0). Only reads.
#[tauri::command]
async fn publish_pictures_offered(
    game: String,
    repository: String,
    mod_name: String,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::offered(&game, &repository, &mod_name)).await
}

/// Saves a mod's card list from the form, on the owner's press; the kit writes only a sound list (0.178.0).
#[tauri::command]
async fn publish_pictures_save(
    game: String,
    repository: String,
    mod_name: String,
    spec: serde_json::Value,
) -> Result<serde_json::Value, Failure> {
    blocking(move || publish_page::pictures::save(&game, &repository, &mod_name, spec)).await
}

/// Whether the owner lets this program upload to the Workshop (0.69.0; on by default).
#[tauri::command]
async fn publish_uploads_setting(app: tauri::AppHandle) -> Result<bool, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(publish_page::uploads_on(&data))).await
}

/// Keeps the owner's Workshop uploads setting (0.69.0).
#[tauri::command]
async fn publish_choose_uploads(app: tauri::AppHandle, on: bool) -> Result<bool, Failure> {
    let data = data_folder(&app)?;
    blocking(move || publish_page::choose_uploads(&data, on)).await
}

/// The owner's two batch checks: an installed copy that differs, test rows with no verdict (0.156.0).
#[tauri::command]
async fn publish_batch_checks(app: tauri::AppHandle) -> Result<publish_page::BatchChecks, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(publish_page::batch_checks(&data))).await
}

/// Keeps the owner's two batch checks (0.156.0).
#[tauri::command]
async fn publish_choose_batch_checks(
    app: tauri::AppHandle,
    checks: publish_page::BatchChecks,
) -> Result<publish_page::BatchChecks, Failure> {
    let data = data_folder(&app)?;
    blocking(move || publish_page::choose_batch_checks(&data, checks)).await
}

/// What a game writes and what Steam records about it: what changed since the last launch, saves, screenshots and space.
#[tauri::command]
async fn game_files(game: String, since: Option<String>, ahead: Option<bool>) -> Result<serde_json::Value, Failure> {
    queued(ahead, move || game_files_page::read(&game, since)).await
}

/// Shows a save or a screenshot the Game files page listed, in the file manager.
#[tauri::command]
async fn show_game_file(path: String) -> Result<(), Failure> {
    blocking(move || game_files_page::show(&path)).await
}

/// How long a game takes to start and what the person made in it, each only where the game has it (0.253.0). Only reads.
#[tauri::command]
async fn game_extras(game: String) -> Result<serde_json::Value, Failure> {
    queued(None, move || game_extras_page::extras(&game)).await
}

/// A game's crashes that left a file on this PC, for the Timeline (0.253.0). Only reads.
#[tauri::command]
async fn game_crashes(game: String) -> Result<serde_json::Value, Failure> {
    queued(None, move || game_extras_page::crashes(&game)).await
}

/// One listed crash, read in full (0.253.0). Only reads.
#[tauri::command]
async fn game_crash(path: String) -> Result<serde_json::Value, Failure> {
    queued(None, move || game_extras_page::crash(&path)).await
}

/// One game's screenshots alone, for the Timeline's gallery (0.32.0). Only reads.
#[tauri::command]
async fn game_screenshots(game: String) -> Result<serde_json::Value, Failure> {
    blocking(move || game_files_page::screenshots(&game)).await
}

/// Every theme on offer and the one in use (0.33.0). Only reads.
#[tauri::command]
async fn theme_status(app: tauri::AppHandle) -> Result<companion_core::themes::Status, Failure> {
    let folder = themes_page::folder(&data_folder(&app)?);
    blocking(move || Ok(companion_core::themes::status(&folder))).await
}

/// Every plugin that comes with the program (0.133.0): the person's choice, whether it is on, and what shows it is used.
#[tauri::command]
async fn plugins_status(app: tauri::AppHandle) -> Result<Vec<companion_core::plugins::Status>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(companion_core::plugins::status(&companion_core::plugins::Looked::here(&data)))).await
}

/// Every plugin the person installed (0.134.0): what each is, asks for and keeps, and whether it is on.
#[tauri::command]
async fn installed_plugins(app: tauri::AppHandle) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(plugins_page::status(&data))).await
}

/// Looks at a plugin's file the person chooses; it installs nothing.
#[tauri::command]
async fn look_at_plugin(
    app: tauri::AppHandle,
    title: String,
) -> Result<Option<companion_core::plugin_store::Looked>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::look(&app, &data, &title)).await
}

/// Installs the file last looked at, named by its hash; it runs nothing.
#[tauri::command]
async fn install_plugin(app: tauri::AppHandle, token: String) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::store(&data).install(&token)).await
}

/// Allows what the version shown asks for, and switches it on; `own_risk` is the person's yes to the warning about an unsigned one.
#[tauri::command]
async fn allow_plugin(
    app: tauri::AppHandle,
    id: String,
    version: String,
    own_risk: bool,
) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::store(&data).allow(&id, &version, own_risk)).await
}

/// What the program does by itself for installed plugins (0.136.0): the public list about once a day, and newer versions from it.
#[tauri::command]
async fn keep_plugins_new(app: tauri::AppHandle) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(plugin_list_page::keep_new(&data))).await
}

/// The public list of plugins beside what is installed; with `refresh`, a press, it is read from GitHub first.
#[tauri::command]
async fn plugin_list(app: tauri::AppHandle, refresh: bool) -> Result<plugin_list_page::Shown, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugin_list_page::shown(&data, refresh)).await
}

/// Fetches a plugin the public list names and says what it is; it installs nothing.
#[tauri::command]
async fn look_at_listed_plugin(
    app: tauri::AppHandle,
    id: String,
    version: String,
) -> Result<companion_core::plugin_store::Looked, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugin_list_page::look(&data, &id, &version)).await
}

/// Switches an installed plugin on or off; off ends anything of it that runs.
#[tauri::command]
async fn switch_plugin(
    app: tauri::AppHandle,
    id: String,
    on: bool,
) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::store(&data).switch(&id, on)).await
}

/// Uses the other version kept of an installed plugin.
#[tauri::command]
async fn go_back_plugin(app: tauri::AppHandle, id: String) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::store(&data).go_back(&id)).await
}

/// Takes an installed plugin away; what it kept in its own folder goes only when asked.
#[tauri::command]
async fn remove_plugin(
    app: tauri::AppHandle,
    id: String,
    with_kept: bool,
) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::store(&data).remove(&id, with_kept)).await
}

/// Keeps one of a plugin's settings (0.140.0); none goes back to its default, and a folder can only be taken away here.
#[tauri::command]
async fn set_plugin_setting(
    app: tauri::AppHandle,
    id: String,
    version: String,
    name: String,
    value: Option<serde_json::Value>,
) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::set(&data, &id, &version, &name, value)).await
}

/// Opens the system's folder dialog for one of them.
#[tauri::command]
async fn pick_plugin_folder(
    app: tauri::AppHandle,
    id: String,
    version: String,
    name: String,
    title: String,
) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::pick_folder(&app, &data, &id, &version, &name, &title)).await
}

/// Lets a plugin work by itself this often, in hours, or with none no longer (0.140.0).
#[tauri::command]
async fn let_plugin_by_itself(
    app: tauri::AppHandle,
    id: String,
    version: String,
    every: Option<u64>,
) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::let_by_itself(&data, &id, &version, every)).await
}

/// Runs now what a plugin would do by itself.
#[tauri::command]
async fn run_plugin_now(app: tauri::AppHandle, id: String) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::run_now(&data, &id)).await
}

/// Runs each plugin that was let work by itself and whose time it is; the window asks now and then, and decides nothing.
#[tauri::command]
async fn plugins_by_themselves(app: tauri::AppHandle) -> Result<companion_core::plugin_store::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(plugins_page::by_themselves(&data))).await
}

/// What happened to plugins, the newest first (0.140.0).
#[tauri::command]
async fn plugin_diary(app: tauri::AppHandle) -> Result<Vec<companion_core::plugin_diary::Entry>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(plugins_page::diary(&data))).await
}

/// Every language the plugins that are on bring, and the one chosen (0.141.0).
#[tauri::command]
async fn languages(app: tauri::AppHandle) -> Result<plugins_page::Languages, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(plugins_page::languages(&data))).await
}

/// The words the window opens in, when the person chose another language than English.
#[tauri::command]
async fn words(app: tauri::AppHandle) -> Result<Option<companion_core::plugin_adds::Language>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(plugins_page::words(&data))).await
}

/// Keeps the language chosen, or with none goes back to English; the window loads itself again for it.
#[tauri::command]
async fn choose_language(
    app: tauri::AppHandle,
    choice: Option<companion_core::plugin_adds::Choice>,
) -> Result<(), Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::choose_language(&data, choice.as_ref())).await
}

/// Stops a plugin's report that is being read.
#[tauri::command]
async fn stop_plugin_report(command: String) -> Result<(), Failure> {
    blocking(move || plugins_page::stop(&command)).await
}

/// Opens a plugin's own page for its frame (0.135.0).
#[tauri::command]
async fn open_plugin_page(
    app: tauri::AppHandle,
    id: String,
    page: String,
) -> Result<plugins_page::OpenedPage, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::open_page(&data, &id, &page)).await
}

/// Closes a plugin's own page, and ends what runs for it.
#[tauri::command]
async fn close_plugin_page(name: String) -> Result<(), Failure> {
    blocking(move || {
        plugins_page::close_page(&name);
        Ok(())
    })
    .await
}

/// Runs a report of the open page's own plugin, for the page.
#[tauri::command]
async fn ask_for_plugin_page(
    name: String,
    asked: companion_core::plugin_tools::Asked,
    pressed: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    blocking(move || plugins_page::ask_for_page(&name, &asked, pressed, Some(&hearing(on_progress)))).await
}

/// Asks an installed plugin what one of its jobs would do (0.139.0). It changes nothing: the answer waits for the person.
#[tauri::command]
async fn plan_plugin_job(
    app: tauri::AppHandle,
    id: String,
    asked: companion_core::plugin_jobs::Asked,
    on_progress: Channel<kit::Progress>,
) -> Result<companion_core::plugin_jobs::Shown, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        companion_core::plugin_jobs::plan(&plugins_page::desk(&data)?, &id, &asked, Some(&hearing(on_progress)))
    })
    .await
}

/// The same for the plugin's own page that is open, only just after a press.
#[tauri::command]
async fn plan_for_plugin_page(
    app: tauri::AppHandle,
    name: String,
    asked: companion_core::plugin_jobs::Asked,
    pressed: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<companion_core::plugin_jobs::Shown, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::plan_for_page(&data, &name, &asked, pressed, Some(&hearing(on_progress)))).await
}

/// The person's answer to the plan they were shown: yes does exactly that, once.
#[tauri::command]
async fn answer_plugin_plan(
    app: tauri::AppHandle,
    token: String,
    yes: bool,
) -> Result<Vec<companion_core::plugin_jobs::Record>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::answer_plan(&data, &token, yes)).await
}

/// Every job plugins did or do now, the newest first.
#[tauri::command]
async fn plugin_jobs(app: tauri::AppHandle) -> Result<Vec<companion_core::plugin_jobs::Record>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::jobs(&plugins_page::desk(&data)?)).await
}

/// Hears how far a job is until it is over.
#[tauri::command]
async fn follow_plugin_job(
    app: tauri::AppHandle,
    id: String,
    on_progress: Channel<kit::Progress>,
) -> Result<Vec<companion_core::plugin_jobs::Record>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::follow(&data, &id, &hearing(on_progress))).await
}

/// Ends a job at work.
#[tauri::command]
async fn stop_plugin_job(app: tauri::AppHandle, id: String) -> Result<(), Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::plugin_jobs::stop(&plugins_page::desk(&data)?, &id)).await
}

/// Puts back what a job changed in repositories.
#[tauri::command]
async fn put_back_plugin_job(
    app: tauri::AppHandle,
    id: String,
) -> Result<Vec<companion_core::plugin_jobs::Record>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        let desk = plugins_page::desk(&data)?;
        companion_core::plugin_jobs::put_back(&desk, &id)?;
        plugins_page::jobs(&desk)
    })
    .await
}

/// The person has seen what a job made and could not offer them to pick (0.233.0): they are told of it no more.
#[tauri::command]
async fn seen_unoffered(
    app: tauri::AppHandle,
    id: String,
) -> Result<Vec<companion_core::plugin_jobs::Record>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::seen(&data, &id)).await
}

/// Shows one picture or sound of what a job could not offer in the file manager (0.233.0), by its places on the job's record.
#[tauri::command]
async fn show_unoffered(app: tauri::AppHandle, id: String, thing: usize, one: usize) -> Result<(), Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::show_unoffered(&data, &id, thing, one)).await
}

/// One picture a waiting plan's request goes by, raw, for the window to show it before the person answers (0.142.0).
#[tauri::command]
async fn plugin_plan_picture(
    app: tauri::AppHandle,
    token: String,
    request: usize,
    picture: usize,
) -> Result<tauri::ipc::Response, Failure> {
    let data = data_folder(&app)?;
    blocking(move || {
        companion_core::plugin_jobs::picture(&plugins_page::desk(&data)?, &token, request, picture)
            .map(tauri::ipc::Response::new)
    })
    .await
}

/// Shows again the plan of a job that did not end well, to be finished on what AI services had answered (0.211.0). It changes nothing.
#[tauri::command]
async fn plan_to_finish_plugin_job(
    app: tauri::AppHandle,
    id: String,
) -> Result<companion_core::plugin_jobs::Shown, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::plugin_jobs::plan_to_finish(&plugins_page::desk(&data)?, &id)).await
}

/// Shows what AI services answered for a job in the file manager (0.142.0).
#[tauri::command]
async fn show_plugin_answers(app: tauri::AppHandle, id: String) -> Result<(), Failure> {
    let data = data_folder(&app)?;
    blocking(move || plugins_page::show_answers(&data, &id)).await
}

/// Every game whose own tools came apart from this program (0.137.0), and how they stand; none where the kit is whole.
#[tauri::command]
async fn game_tools(app: tauri::AppHandle) -> Result<game_tools_page::Shown, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(game_tools_page::status(&data))).await
}

/// Fetches a game's own tools where they are wanted and missing, or newer on the public list; `again` tries once more what failed.
#[tauri::command]
async fn keep_game_tools(app: tauri::AppHandle, again: bool) -> Result<game_tools_page::Shown, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(game_tools_page::keep(&data, again))).await
}

/// Puts in a game's own tools from a file the person chooses, held to the same checks as fetched ones.
#[tauri::command]
async fn game_tools_from_file(app: tauri::AppHandle, title: String) -> Result<game_tools_page::Shown, Failure> {
    let data = data_folder(&app)?;
    blocking(move || game_tools_page::from_file(&app, &data, &title)).await
}

/// Keeps the person's choice for one plugin: found, on or off.
#[tauri::command]
async fn choose_plugin(
    app: tauri::AppHandle,
    plugin: String,
    choice: String,
) -> Result<Vec<companion_core::plugins::Status>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::plugins::choose(&companion_core::plugins::Looked::here(&data), &plugin, &choice))
        .await
}

/// Ours, theirs or unknown for each mod the Logs page names, with its repository on GitHub (0.65.0, report links).
#[tauri::command]
async fn report_places(game: String, mods: Vec<String>) -> Result<serde_json::Value, Failure> {
    blocking(move || report_links::places(&game, mods)).await
}

/// Opens one of our own repositories' new-issue form, filled in; a text too long for an address comes back for the clipboard.
#[tauri::command]
async fn report_ours(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    title: String,
    body: String,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || report_links::report_ours(&data, &game, &repository, &title, &body)).await
}

/// Opens another author's blank new-issue form.
#[tauri::command]
async fn report_their_form(game: String, repository: String) -> Result<(), Failure> {
    blocking(move || report_links::their_form(&game, &repository)).await
}

/// Opens one issue of a repository the Logs page named.
#[tauri::command]
async fn report_open_issue(game: String, repository: String, number: u64) -> Result<(), Failure> {
    blocking(move || report_links::open_issue(&game, &repository, number)).await
}

/// Another author's issues, those naming the fault's words first, on a press, while Their reports is on.
#[tauri::command]
async fn report_theirs(
    app: tauri::AppHandle,
    game: String,
    repository: String,
    words: String,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || report_links::their_reports(&data, &game, &repository, &words)).await
}

/// What the nightly watch found in the public source of mods a game's repositories patch, while the switch is on (0.63.0).
#[tauri::command]
async fn nightly_watch(
    app: tauri::AppHandle,
    game: String,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || nightly::read(&data, &game, Some(&hearing(on_progress)))).await
}

/// Which kinds of online call the program may make by itself, each with what it contacts (0.61.0, `docs/online.md`).
#[tauri::command]
async fn online_status(app: tauri::AppHandle) -> Result<companion_core::online::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(companion_core::online::status(&data))).await
}

/// Keeps the person's choice for one kind of online call: on or off.
#[tauri::command]
async fn choose_online(
    app: tauri::AppHandle,
    kind: String,
    on: bool,
) -> Result<companion_core::online::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || companion_core::online::choose(&data, &kind, on)).await
}

/// Home's gate lights: each of a game's repositories with its remote, and GitHub's checks while the switch is on. `pressed` is
/// Look now; Home's own look is automatic (0.61.0).
#[tauri::command]
async fn repo_status(
    app: tauri::AppHandle,
    game: String,
    pressed: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || repo_status::read(&data, &game, pressed, Some(&hearing(on_progress)))).await
}

/// Uses a theme on offer from now on, on the owner's press.
#[tauri::command]
async fn choose_theme(app: tauri::AppHandle, id: String) -> Result<companion_core::themes::Status, Failure> {
    let folder = themes_page::folder(&data_folder(&app)?);
    blocking(move || companion_core::themes::choose(&folder, &id)).await
}

/// The window opened, or the person came back to it: the theme changes by itself when it is time, as they chose (0.254.0).
#[tauri::command]
async fn look_at_theme(
    app: tauri::AppHandle,
    opening: bool,
) -> Result<Option<companion_core::themes::Status>, Failure> {
    let folder = themes_page::folder(&data_folder(&app)?);
    blocking(move || companion_core::theme_turns::look(&folder, opening)).await
}

/// Surprise me: another of the ticked themes, on the person's press; `not_again` unticks the one in use first.
#[tauri::command]
async fn surprise_theme(app: tauri::AppHandle, not_again: bool) -> Result<companion_core::themes::Status, Failure> {
    let folder = themes_page::folder(&data_folder(&app)?);
    blocking(move || companion_core::theme_turns::surprise(&folder, not_again)).await
}

/// Keeps when the theme changes by itself, and the hour a day starts at.
#[tauri::command]
async fn choose_theme_turning(
    app: tauri::AppHandle,
    when: companion_core::theme_turns::When,
    turns_at: u8,
) -> Result<companion_core::themes::Status, Failure> {
    let folder = themes_page::folder(&data_folder(&app)?);
    blocking(move || companion_core::theme_turns::choose(&folder, when, turns_at)).await
}

/// Ticks a theme that may come by itself, or takes its tick away.
#[tauri::command]
async fn tick_theme(app: tauri::AppHandle, id: String, on: bool) -> Result<companion_core::themes::Status, Failure> {
    let folder = themes_page::folder(&data_folder(&app)?);
    blocking(move || companion_core::theme_turns::tick(&folder, &id, on)).await
}

/// Brings in a theme file the owner chooses in Windows' Open dialog; checked, kept and used.
#[tauri::command]
async fn import_theme(app: tauri::AppHandle, title: String) -> Result<themes_page::Moved, Failure> {
    let data = data_folder(&app)?;
    blocking(move || themes_page::import(&app, &data, &title)).await
}

/// Saves a theme on offer where the owner chooses in Windows' Save dialog.
#[tauri::command]
async fn export_theme(app: tauri::AppHandle, id: String, title: String) -> Result<themes_page::Moved, Failure> {
    let data = data_folder(&app)?;
    blocking(move || themes_page::export(&app, &data, &id, &title)).await
}

/// Takes away a theme of the owner's, on their press; the program's own stay.
#[tauri::command]
async fn remove_theme(app: tauri::AppHandle, id: String) -> Result<companion_core::themes::Status, Failure> {
    let folder = themes_page::folder(&data_folder(&app)?);
    blocking(move || companion_core::themes::remove(&folder, &id)).await
}

/// Keeps a theme the owner made, and uses it, once every check passes.
#[tauri::command]
async fn keep_theme(app: tauri::AppHandle, text: String) -> Result<companion_core::themes::Status, Failure> {
    let folder = themes_page::folder(&data_folder(&app)?);
    blocking(move || companion_core::themes::keep(&folder, &text)).await
}

/// Saves a theme being made where the owner chooses, before every check passes.
#[tauri::command]
async fn export_theme_draft(app: tauri::AppHandle, text: String, title: String) -> Result<themes_page::Moved, Failure> {
    let data = data_folder(&app)?;
    blocking(move || themes_page::export_draft(&app, &data, &text, &title)).await
}

/// Code colours from VS Code (0.77.0): every set kept, and the one in use made readable on the theme in use. Only reads.
#[tauri::command]
async fn code_colours_status(app: tauri::AppHandle) -> Result<companion_core::code_colours::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || Ok(code_colours_page::status(&data))).await
}

/// Uses a kept set of code colours from now on, or the theme's own ("theme").
#[tauri::command]
async fn choose_code_colours(
    app: tauri::AppHandle,
    id: String,
) -> Result<companion_core::code_colours::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || code_colours_page::choose(&data, &id)).await
}

/// Takes away a kept set of code colours, on the person's second press.
#[tauri::command]
async fn remove_code_colours(
    app: tauri::AppHandle,
    id: String,
) -> Result<companion_core::code_colours::Status, Failure> {
    let data = data_folder(&app)?;
    blocking(move || code_colours_page::remove(&data, &id)).await
}

/// The colour themes VS Code and the editors built from it have on this computer. Only reads.
#[tauri::command]
async fn vscode_themes() -> Result<Vec<companion_core::code_colours::Installed>, Failure> {
    blocking(move || Ok(code_colours_page::installed())).await
}

/// Brings in one installed VS Code theme the last listing named, checked against a fresh listing; kept and used.
#[tauri::command]
async fn bring_in_vscode_theme(app: tauri::AppHandle, file: String) -> Result<code_colours_page::Moved, Failure> {
    let data = data_folder(&app)?;
    blocking(move || code_colours_page::bring_in_installed(&data, &file)).await
}

/// Brings in a VS Code theme file the person chooses in Windows' Open dialog; kept and used.
#[tauri::command]
async fn bring_in_code_colours_file(app: tauri::AppHandle, title: String) -> Result<code_colours_page::Moved, Failure> {
    let data = data_folder(&app)?;
    blocking(move || code_colours_page::bring_in_file(&app, &data, &title)).await
}

/// One listed screenshot's bytes, raw, for the window to draw small or whole (0.32.0).
#[tauri::command]
async fn screenshot(path: String) -> Result<tauri::ipc::Response, Failure> {
    blocking(move || game_files_page::shot(&path).map(tauri::ipc::Response::new)).await
}

/// The owner's keyboard shortcuts as saved; None before they change any.
#[tauri::command]
async fn read_shortcuts(app: tauri::AppHandle) -> Result<Option<serde_json::Value>, Failure> {
    let data = data_folder(&app)?;
    blocking(move || shortcuts::read(&data)).await
}

/// Saves the owner's keyboard shortcuts in this program's own folder, once their shape is checked.
#[tauri::command]
async fn save_shortcuts(app: tauri::AppHandle, shortcuts: serde_json::Value) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || shortcuts::save(&data, &shortcuts)).await
}

/// The game's memory watch as it stands: the running one, else the newest or the one named; says when the game has none.
#[tauri::command]
async fn memory_status(
    game: String,
    watch: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<memory_page::MemoryReading, Failure> {
    blocking(move || memory_page::status(&game, watch.as_deref(), Some(&hearing(on_progress)))).await
}

/// A kept memory watch's whole report.
#[tauri::command]
async fn memory_report(
    game: String,
    watch: String,
    on_progress: Channel<kit::Progress>,
) -> Result<memory_page::MemoryReading, Failure> {
    blocking(move || memory_page::report(&game, &watch, Some(&hearing(on_progress)))).await
}

/// Starts a memory watch on the owner's press and confirmation; answers with its report when it ends.
#[tauri::command]
async fn memory_start(
    game: String,
    minutes: u32,
    counters: bool,
    label: String,
    on_progress: Channel<kit::Progress>,
) -> Result<memory_page::MemoryReading, Failure> {
    blocking(move || memory_page::start(&game, minutes, counters, &label, Some(&hearing(on_progress)))).await
}

/// Asks the running memory watch to end early.
#[tauri::command]
async fn memory_stop(game: String, watch: Option<String>) -> Result<memory_page::StepResult, Failure> {
    blocking(move || memory_page::stop(&game, watch.as_deref())).await
}

/// Takes the key that marks a game's running watch from the game itself (0.98.0); a press is told through the channel.
#[tauri::command]
fn memory_take_game_key(
    app: tauri::AppHandle,
    game: String,
    key: String,
    words: String,
    on_marked: Channel<game_key::Marked>,
) -> Result<(), Failure> {
    game_key::take(&app, &game, &key, &words, on_marked)
}

/// Lets go of that key (0.98.0).
#[tauri::command]
fn memory_release_game_key(app: tauri::AppHandle) {
    game_key::release(&app);
}

/// Every performance recording kept for the game, each with its summary; says when the game's tools have none (0.118.0).
#[tauri::command]
async fn performance_list(
    game: String,
    on_progress: Channel<kit::Progress>,
) -> Result<performance_page::PerformanceReading, Failure> {
    blocking(move || performance_page::list(&game, Some(&hearing(on_progress)))).await
}

/// What each mod costs by the newest recording, and the busiest methods (0.119.0), for other pages' tags and badges.
#[tauri::command]
async fn performance_costs(
    game: String,
    on_progress: Channel<kit::Progress>,
) -> Result<performance_page::PerformanceReading, Failure> {
    blocking(move || performance_page::costs(&game, Some(&hearing(on_progress)))).await
}

/// One recording's whole report: its findings, its figures and every table, each row saying what it is about.
#[tauri::command]
async fn performance_report(
    game: String,
    recording: String,
    on_progress: Channel<kit::Progress>,
) -> Result<performance_page::PerformanceReading, Failure> {
    blocking(move || performance_page::report(&game, &recording, Some(&hearing(on_progress)))).await
}

/// A closer look at a recording: `callers` of a method, one `mod`, `compare` with another recording, or our own mods' `trend`.
#[tauri::command]
async fn performance_look(
    game: String,
    recording: String,
    kind: String,
    text: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<performance_page::PerformanceReading, Failure> {
    let text = text.unwrap_or_default();
    let look = match kind.as_str() {
        "callers" => performance_page::Look::Callers { method: text },
        "flame" => performance_page::Look::Flame { thread: text },
        "mod" => performance_page::Look::Mod { name: text },
        "compare" => performance_page::Look::Compare { other: text },
        "trend" => performance_page::Look::Trend,
        _ => return Err(Failure::refused("that is not a look the page offers")),
    };
    blocking(move || performance_page::look(&game, &recording, &look, Some(&hearing(on_progress)))).await
}

/// Records the running game on the owner's press and yes; answers with its report when it ends.
#[tauri::command]
async fn performance_record(
    game: String,
    seconds: u32,
    allocations: bool,
    label: String,
    on_progress: Channel<kit::Progress>,
) -> Result<performance_page::PerformanceReading, Failure> {
    blocking(move || performance_page::record(&game, seconds, allocations, &label, Some(&hearing(on_progress)))).await
}

/// Takes the key that records the chosen game from inside it (0.118.0); each press is told through the channel.
#[tauri::command]
fn performance_take_game_key(
    app: tauri::AppHandle,
    game: String,
    key: String,
    on_recorded: Channel<game_key::Recorded>,
) -> Result<(), Failure> {
    game_key::take_record(&app, &game, &key, on_recorded)
}

/// Lets go of that key (0.118.0).
#[tauri::command]
fn performance_release_game_key(app: tauri::AppHandle) {
    game_key::release_record(&app);
}

/// The Save explorer (0.121.0): one level of a save's parts, a search, or one thing in full; says when the game has none.
#[tauri::command]
async fn save_explorer_read(
    game: String,
    save: Option<String>,
    kind: String,
    text: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<save_explorer::SaveReading, Failure> {
    let ask = match kind.as_str() {
        "parts" => save_explorer::Ask::Parts { under: text.filter(|t| !t.is_empty()) },
        "search" => save_explorer::Ask::Search { text: text.unwrap_or_default() },
        "thing" => save_explorer::Ask::Thing { id: text.unwrap_or_default() },
        "mods" => save_explorer::Ask::Mods { name: text.filter(|t| !t.is_empty()) },
        "diff" => save_explorer::Ask::Diff { other: text.unwrap_or_default() },
        "sizes" => save_explorer::Ask::Sizes { under: text.filter(|t| !t.is_empty()) },
        _ => return Err(Failure::refused("that is not something the Save explorer reads")),
    };
    blocking(move || save_explorer::read(&game, save.as_deref(), &ask, Some(&hearing(on_progress)))).await
}

/// Puts the owner's words beside a memory watch's figures.
#[tauri::command]
async fn memory_mark(
    game: String,
    watch: Option<String>,
    text: String,
    at: Option<f64>,
) -> Result<memory_page::StepResult, Failure> {
    blocking(move || memory_page::mark(&game, watch.as_deref(), &text, at)).await
}

/// Whether this game's tools can look inside the running game; says so before anything is pressed. Only reads the manifest.
#[tauri::command]
async fn explorer_offer(game: String) -> Result<explorer_page::Offer, Failure> {
    blocking(move || explorer_page::offer(&game)).await
}

/// Takes a snapshot of the running game and holds it, on the person's press and confirmation; any held one is let go first.
#[tauri::command]
async fn explorer_start(
    game: String,
    label: String,
    on_progress: Channel<kit::Progress>,
) -> Result<explorer_page::Taken, Failure> {
    blocking(move || explorer_page::start(&game, &label, Some(&hearing(on_progress)))).await
}

/// Asks the held snapshot one question the host has checked; says when the snapshot named is no longer held.
#[tauri::command]
async fn explorer_ask(
    snapshot: u64,
    request: serde_json::Value,
    on_progress: Channel<kit::Progress>,
) -> Result<explorer_page::Answer, Failure> {
    blocking(move || explorer_page::ask(snapshot, &request, Some(&hearing(on_progress)))).await
}

/// Search (0.160.0): each source, whether it can be read for the game, and how old its index is.
#[tauri::command]
async fn search_sources(game: String, save: Option<String>) -> Result<search_page::SearchReading, Failure> {
    queued(None, move || search_page::sources(&game, save.as_deref())).await
}

/// Search: brings the indexes up to date, as the page opens and on Build again; they live in the tool kit's cache.
#[tauri::command]
async fn search_build(
    game: String,
    save: Option<String>,
    rebuild: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<search_page::SearchReading, Failure> {
    queued(None, move || search_page::build(&game, save.as_deref(), rebuild, Some(&hearing(on_progress)))).await
}

/// Search: counts by source and by mod, while the person types. In the Free lane, so typing never waits behind a slow reading.
#[tauri::command]
async fn search_overview(
    game: String,
    words: String,
    mode: String,
    context: String,
    save: Option<String>,
) -> Result<search_page::SearchReading, Failure> {
    blocking(move || search_page::overview(&game, &words, &mode, &context, save.as_deref())).await
}

/// Search: one group's matches, a page at a time.
#[tauri::command]
async fn search_group(
    game: String,
    words: String,
    mode: String,
    source: String,
    group: String,
    page: u32,
    save: Option<String>,
) -> Result<search_page::SearchReading, Failure> {
    blocking(move || search_page::group(&game, &words, &mode, &source, &group, page, save.as_deref())).await
}

/// Search: every match in the tool kit's sources, one ranked list.
#[tauri::command]
async fn search_all(
    game: String,
    words: String,
    mode: String,
    page: u32,
    save: Option<String>,
) -> Result<search_page::SearchReading, Failure> {
    blocking(move || search_page::all(&game, &words, &mode, page, save.as_deref())).await
}

/// Search (0.253.0): each of the person's own sources, whether it is on, and its index's age. Belongs to no game.
#[tauri::command]
async fn search_own_sources() -> Result<search_page::SearchReading, Failure> {
    blocking(search_page::own_sources).await
}

/// Search: brings the indexes of the person's own records up to date, reading only what changed; one that is off is not read.
#[tauri::command]
async fn search_own_build(
    rebuild: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<search_page::SearchReading, Failure> {
    queued(None, move || search_page::own_build(rebuild, Some(&hearing(on_progress)))).await
}

/// Search: counts in the person's own records, by source and by repository.
#[tauri::command]
async fn search_own_overview(words: String, mode: String) -> Result<search_page::SearchReading, Failure> {
    blocking(move || search_page::own_overview(&words, &mode)).await
}

/// Search: one repository's matches in the person's own records, a page at a time.
#[tauri::command]
async fn search_own_group(
    words: String,
    mode: String,
    source: String,
    group: String,
    page: u32,
) -> Result<search_page::SearchReading, Failure> {
    blocking(move || search_page::own_group(&words, &mode, &source, &group, page)).await
}

/// Search: every match in the person's own records, one ranked list.
#[tauri::command]
async fn search_own_all(words: String, mode: String, page: u32) -> Result<search_page::SearchReading, Failure> {
    blocking(move || search_page::own_all(&words, &mode, page)).await
}

/// Search: one match in the person's own records with what stands around it, from its index.
#[tauri::command]
async fn search_own_open(
    source: String,
    unit: String,
    spot: u64,
    before: u32,
    after: u32,
) -> Result<search_page::SearchReading, Failure> {
    blocking(move || search_page::own_open(&source, &unit, spot, before, after)).await
}

/// Settings: lets agents' notes or past conversations be read, or agent sessions search those that are on, on the person's press. Off
/// deletes that source's index.
#[tauri::command]
async fn search_own_switch(what: String, on: bool) -> Result<search_page::SearchReading, Failure> {
    blocking(move || search_page::own_switch(&what, on)).await
}

/// Search: the snapshot the Explorer holds, by kind names and descriptions already read; nothing is asked while none is held.
#[tauri::command]
async fn search_snapshot(words: String, mode: String) -> Result<explorer_page::Searched, Failure> {
    blocking(move || explorer_page::search_held(&words, &mode)).await
}

/// Runs the live checks with the game frozen (0.102.0), on the person's press and confirmation: no snapshot is taken or held.
#[tauri::command]
async fn explorer_frozen_checks(
    game: String,
    on_progress: Channel<kit::Progress>,
) -> Result<explorer_page::FrozenChecks, Failure> {
    blocking(move || explorer_page::frozen_checks(&game, Some(&hearing(on_progress)))).await
}

/// Answers one question with the game frozen (0.103.0): the overview, one kind's first page or the checks, each one frozen read.
#[tauri::command]
async fn explorer_frozen_ask(
    game: String,
    request: serde_json::Value,
    on_progress: Channel<kit::Progress>,
) -> Result<explorer_page::Answer, Failure> {
    blocking(move || explorer_page::frozen_ask(&game, &request, Some(&hearing(on_progress)))).await
}

/// Lets the held snapshot go: on Let it go, and when the page closes. True when one was held.
#[tauri::command]
async fn explorer_release(snapshot: Option<u64>) -> Result<bool, Failure> {
    blocking(move || Ok(explorer_page::release(snapshot))).await
}

/// Another author's code on the Code map: a name's source (`show`) or the assembly declaring it (`holder`). Only reads.
#[tauri::command]
async fn their_code(
    game: String,
    repository: String,
    kind: String,
    name: String,
    on_progress: Channel<kit::Progress>,
) -> Result<other_code_page::Answer, Failure> {
    blocking(move || other_code_page::their_code(&game, &repository, &kind, &name, Some(&hearing(on_progress)))).await
}

/// Decompiles an assembly the tools named as holding the code, on the owner's press, into the kit's cache.
#[tauri::command]
async fn decompile_assembly(
    game: String,
    repository: String,
    assembly: String,
    on_progress: Channel<kit::Progress>,
) -> Result<other_code_page::Answer, Failure> {
    blocking(move || other_code_page::decompile(&game, &repository, &assembly, Some(&hearing(on_progress)))).await
}

/// Keeps the new builds of the game and the mods a repository ties into, on the owner's press (0.28.0).
#[tauri::command]
async fn keep_builds(
    game: String,
    repository: String,
    on_progress: Channel<kit::Progress>,
) -> Result<other_code_page::Answer, Failure> {
    blocking(move || other_code_page::keep_builds(&game, &repository, Some(&hearing(on_progress)))).await
}

/// Marks a temporary patch's update as read, or takes the mark back, for a row this run's update check asked about (0.104.0).
#[tauri::command]
async fn mark_update_read(
    game: String,
    repository: String,
    row: String,
    build: String,
    clear: bool,
) -> Result<other_code_page::Answer, Failure> {
    blocking(move || other_code_page::mark_read(&game, &repository, &row, &build, clear)).await
}

/// What the updates mean for a repository's code: our targets, temporary patches, update sizes, our XML patches (0.35.0).
#[tauri::command]
async fn update_check(
    game: String,
    repository: String,
    since: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<other_code_page::Answer, Failure> {
    blocking(move || other_code_page::update_check(&game, &repository, since.as_deref(), Some(&hearing(on_progress))))
        .await
}

/// The builds the tools have kept, or what changed in one file's last update (and in one member of it).
#[tauri::command]
async fn updates(
    game: String,
    file: Option<String>,
    owner: Option<String>,
    member: Option<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<other_code_page::Answer, Failure> {
    blocking(move || {
        other_code_page::updates(
            &game,
            file.as_deref(),
            owner.as_deref(),
            member.as_deref(),
            Some(&hearing(on_progress)),
        )
    })
    .await
}

/// A game's mod list check: what is wrong with each list of active mods and why (0.45.0). Reads; with `online`, asks Steam's
/// public Workshop API too.
#[tauri::command]
async fn mod_list_check(
    app: tauri::AppHandle,
    game: String,
    online: bool,
    ahead: Option<bool>,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    let question = Question::new("mod_list_check", &[&game, if online { "online" } else { "offline" }]);
    reading(&app, question, Asked::by(ahead, fresh), move || {
        mod_list_page::read(&data, &game, online, Some(&hearing(on_progress)))
    })
    .await
}

/// One change the last check offered, after the owner's yes; the kit keeps a backup of the list first (0.45.0).
#[tauri::command]
async fn mod_list_change(
    game: String,
    list: String,
    action: String,
    id: String,
    on_progress: Channel<kit::Progress>,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_page::change(&game, &list, &action, &id, Some(&hearing(on_progress)))).await
}

/// Puts a list back as it was before the latest change the tools made to it (0.45.0).
#[tauri::command]
async fn mod_list_undo(
    game: String,
    list: String,
    on_progress: Channel<kit::Progress>,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_page::undo(&game, &list, Some(&hearing(on_progress)))).await
}

/// Every mod on this PC and each list in order, for Edit the list (0.46.0). Only reads.
#[tauri::command]
async fn mod_list_mods(game: String, on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    blocking(move || mod_list_page::mods(&game, Some(&hearing(on_progress)))).await
}

/// A list sorted from every rule, each move explained; written only on Use this order (0.47.0).
#[tauri::command]
async fn mod_list_sort(
    game: String,
    list: String,
    full: bool,
    apply: bool,
    ahead: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<mod_list_page::ChangeResult, Failure> {
    // Only a sort that writes nothing waits its turn: a press that applies one runs at once, as every change does. One the window
    // asks by itself (the page list's scan) waits with the readings ahead (0.157.0).
    let sort = move || mod_list_page::sort(&game, &list, full, apply, Some(&hearing(on_progress)));
    if apply { blocking(sort).await } else { queued(ahead, sort).await }
}

/// The owner's load-order rules and every rule set the sorter reads (0.47.0). Only reads.
#[tauri::command]
async fn mod_list_rules(game: String, on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    blocking(move || mod_list_page::rules(&game, Some(&hearing(on_progress)))).await
}

/// The Workshop items Steam has not brought up to date (0.114.0). Only reads.
#[tauri::command]
async fn mod_list_updates(game: String, on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    blocking(move || mod_list_steam::updates(&game, Some(&hearing(on_progress)))).await
}

/// Asks Steam to download Workshop items again now, on the owner's press (0.114.0).
#[tauri::command]
async fn mod_list_fetch_again(
    game: String,
    numbers: Vec<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_steam::fetch_again(&game, &numbers, Some(&hearing(on_progress)))).await
}

/// Starts the game, on the owner's press (0.113.0): its own program with its arguments line from 0.117.0.
#[tauri::command]
async fn mod_list_start(game: String) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_steam::start_game(&game)).await
}

/// The arguments line the game is started with (0.117.0). Only reads.
#[tauri::command]
async fn mod_list_launch(game: String) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_steam::launch_line(&game)).await
}

/// Keeps a new arguments line for the game, on the owner's press (0.117.0); an empty one keeps none.
#[tauri::command]
async fn mod_list_launch_keep(game: String, arguments: String) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_steam::keep_launch_line(&game, &arguments)).await
}

/// The community lists the sorter and the check read, and how old; with `fetch`, fetched first (0.112.0). The fetch goes online.
#[tauri::command]
async fn mod_list_databases(
    app: tauri::AppHandle,
    game: String,
    fetch: bool,
    stale: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    let data = data_folder(&app)?;
    blocking(move || mod_list_databases::databases(&data, &game, fetch, stale, Some(&hearing(on_progress)))).await
}

/// Brings the owner's RimSort rules into their own (0.112.0), on a press.
#[tauri::command]
async fn mod_list_import_rules(game: String) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_databases::import_rules(&game)).await
}

/// Keeps one of the owner's load-order rules (0.47.0).
#[tauri::command]
async fn mod_list_add_rule(
    game: String,
    id: String,
    kind: String,
    other: String,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_page::add_rule(&game, &id, &kind, &other)).await
}

/// Takes away one of the owner's load-order rules, by its number (0.47.0).
#[tauri::command]
async fn mod_list_drop_rule(game: String, number: u32) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_page::drop_rule(&game, number)).await
}

/// Every saved list of a game's mods, by source (0.48.0). Only reads.
#[tauri::command]
async fn mod_list_lists(game: String, on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    blocking(move || mod_list_lists::lists(&game, Some(&hearing(on_progress)))).await
}

/// What loading a saved list would change; with `apply` (the owner's press of Use this list), loads it after a backup (0.48.0).
#[tauri::command]
async fn mod_list_compare(
    game: String,
    list: String,
    source: String,
    reference: String,
    apply: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_lists::compare(&game, &list, &source, &reference, apply, Some(&hearing(on_progress))))
        .await
}

/// The Open dialog for a mod list file (0.48.0).
#[tauri::command]
async fn mod_list_open_file(app: tauri::AppHandle, game: String, title: String) -> Result<Option<String>, Failure> {
    blocking(move || mod_list_lists::open_file(&app, &game, &title)).await
}

/// Keeps the game's list as it stands, by name (0.48.0).
#[tauri::command]
async fn mod_list_save(
    game: String,
    list: String,
    name: String,
    replace: bool,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_lists::save(&game, &list, &name, replace)).await
}

/// Takes away a list saved by name (0.48.0).
#[tauri::command]
async fn mod_list_forget(game: String, reference: String) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_lists::forget(&game, &reference)).await
}

/// Writes a list as the game's own list file, where the owner chooses in the Save dialog (0.48.0).
#[tauri::command]
async fn mod_list_export(
    app: tauri::AppHandle,
    game: String,
    list: String,
    source: Option<String>,
    reference: Option<String>,
    label: String,
    title: String,
) -> Result<Option<mod_list_page::ChangeResult>, Failure> {
    let chosen = source.zip(reference);
    blocking(move || mod_list_lists::export(&app, &game, &list, chosen, &label, &title)).await
}

/// Opens the Steam client's Workshop search for a missing mod's name (0.48.0).
#[tauri::command]
async fn mod_list_find_on_workshop(game: String, name: String) -> Result<(), Failure> {
    blocking(move || mod_list_lists::find_on_workshop(&game, &name)).await
}

/// Subscribes to Workshop items through the running Steam client; with `wait`, answers once Steam has downloaded them (0.49.0).
#[tauri::command]
async fn mod_list_subscribe(
    game: String,
    numbers: Vec<String>,
    wait: bool,
    on_progress: Channel<kit::Progress>,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_steam::subscribe(&game, &numbers, wait, Some(&hearing(on_progress)))).await
}

/// Switches Workshop mods off, then unsubscribes through Steam, after the owner's yes (0.49.0).
#[tauri::command]
async fn mod_list_unsubscribe(
    game: String,
    list: String,
    numbers: Vec<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_steam::unsubscribe(&game, &list, &numbers, Some(&hearing(on_progress)))).await
}

/// Opens a mod's page on a press (0.219.0): its Workshop page in Steam or the browser, or its own; only what the tools named.
#[tauri::command]
async fn mod_link_open(kind: String, what: String) -> Result<(), Failure> {
    blocking(move || links::open(&kind, &what)).await
}

/// Saves the rebuilt Edit the list's draft whole, on the owner's press (0.108.0).
#[tauri::command]
async fn mod_list_write(
    game: String,
    list: String,
    ids: Vec<String>,
    was: Vec<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<mod_list_page::ChangeResult, Failure> {
    blocking(move || mod_list_page::write(&game, &list, &ids, &was, Some(&hearing(on_progress)))).await
}

/// What players say about a mod on its Workshop page, read on the owner's press (0.107.0). Only reads, keyless.
#[tauri::command]
async fn players_say(
    app: tauri::AppHandle,
    number: String,
    on_progress: Channel<kit::Progress>,
) -> Result<kit::Answer, Failure> {
    let data = data_folder(&app)?;
    blocking(move || mod_list_steam::players_say(&data, &number, Some(&hearing(on_progress)))).await
}

/// What players say about the game or one of its DLCs on Steam, read on the owner's press (0.111.0). Only reads, keyless.
#[tauri::command]
async fn game_reviews(
    app: tauri::AppHandle,
    game: String,
    name: String,
    on_progress: Channel<kit::Progress>,
) -> Result<kit::Answer, Failure> {
    let data = data_folder(&app)?;
    blocking(move || mod_list_steam::game_reviews(&data, &game, &name, Some(&hearing(on_progress)))).await
}

/// One definition looked up by name: who defines it, as written, or as patched (0.106.0). Only reads.
#[tauri::command]
async fn look_up(
    game: String,
    kind: String,
    name: String,
    on_progress: Channel<kit::Progress>,
) -> Result<kit::Answer, Failure> {
    blocking(move || lookup::look_up(&game, &kind, &name, Some(&hearing(on_progress)))).await
}

/// The plans of attack in a game's newest save, and what each side knows of the other (0.199.0, slice fa-s6). Only reads.
#[tauri::command]
async fn plans_read(
    app: tauri::AppHandle,
    game: String,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("plans_read", &[&game]), Asked::page(fresh), move || {
        plans_page::read(&game, Some(&hearing(on_progress)))
    })
    .await
}

/// What is built in stages in a game's newest save, what each waits for, and what wears (0.231.0, slice sub-yd-s8). Only reads.
#[tauri::command]
async fn works_read(
    app: tauri::AppHandle,
    game: String,
    fresh: Option<bool>,
    on_progress: Channel<kit::Progress>,
) -> Result<serde_json::Value, Failure> {
    reading(&app, Question::new("works_read", &[&game]), Asked::page(fresh), move || {
        works_page::read(&game, Some(&hearing(on_progress)))
    })
    .await
}

/// The crash dumps kept and whether a look for zero-filled files is due, for Home (0.105.0). Only reads.
#[tauri::command]
async fn crash_status() -> Result<crash_look::Status, Failure> {
    blocking(crash_look::status).await
}

/// Looks for files a crash left filled with zeros, by itself, only when a look is due (0.105.0). Only reads.
#[tauri::command]
async fn crash_look_now(on_progress: Channel<kit::Progress>) -> Result<crash_look::Look, Failure> {
    blocking(move || crash_look::look(Some(&hearing(on_progress)))).await
}

/// Puts back every zero-filled file git keeps, on the owner's press and yes on Home (0.123.0).
#[tauri::command]
async fn crash_put_back(days: u64, on_progress: Channel<kit::Progress>) -> Result<crash_look::PutBack, Failure> {
    blocking(move || crash_look::put_back(days, Some(&hearing(on_progress)))).await
}

#[tauri::command]
async fn crash_restore_workshop(
    game: String,
    on_progress: Channel<kit::Progress>,
) -> Result<crash_look::WorkshopBack, Failure> {
    blocking(move || crash_look::restore_workshop(&game, Some(&hearing(on_progress)))).await
}

/// Every drive of this PC, its room and when it was last looked at (0.247.0). Quick; only reads.
#[tauri::command]
async fn drive_space_drives() -> Result<serde_json::Value, Failure> {
    blocking(drive_space_page::drives).await
}

/// One folder's level from a drive's last look (0.247.0), or its top. Only reads what was kept.
#[tauri::command]
async fn drive_space_open(drive: String, at: String) -> Result<serde_json::Value, Failure> {
    blocking(move || drive_space_page::open(&drive, &at)).await
}

/// Reads a whole drive now, on the person's press (0.247.0). It only reads, and holds up no page: it takes no turn in the queue.
#[tauri::command]
async fn drive_space_look(drive: String, on_progress: Channel<kit::Progress>) -> Result<serde_json::Value, Failure> {
    blocking(move || drive_space_page::look(&drive, Some(&hearing(on_progress)))).await
}

/// Opens the file manager at a file or folder that Drive space listed (0.247.0).
#[tauri::command]
async fn drive_space_show(path: String) -> Result<(), Failure> {
    blocking(move || drive_space_page::show(&path)).await
}

/// What the tools, builds and tests left behind, by group. Only reads.
#[tauri::command]
async fn cleanup_list(on_progress: Channel<kit::Progress>) -> Result<cleanup_page::Listing, Failure> {
    blocking(move || cleanup_page::list(Some(&hearing(on_progress)))).await
}

/// Deletes the groups the owner chose, after their press and confirmation.
#[tauri::command]
async fn cleanup_apply(
    groups: Vec<String>,
    on_progress: Channel<kit::Progress>,
) -> Result<cleanup_page::Listing, Failure> {
    blocking(move || cleanup_page::apply(&groups, Some(&hearing(on_progress)))).await
}

/// The window's own files, settings and permissions; the break-out trial (`tests/frame_trial.rs`) uses the same.
pub fn context() -> tauri::Context<tauri::Wry> {
    tauri::generate_context!()
}

/// Starts the program.
pub fn run() {
    // The start is timed from here (0.246.0).
    page_times::window_wanted();
    let mut context = context();
    if tauri::is_dev() {
        // While the window is worked on it comes from a server on this computer, which the finished program's never needs. Windows
        // started differently can't share a folder, so this one has its own.
        for window in &mut context.config_mut().app.windows {
            window.additional_browser_args = window
                .additional_browser_args
                .as_ref()
                .map(|arguments| arguments.replace("~NOTFOUND", "~NOTFOUND, EXCLUDE 127.0.0.1"));
            window.data_directory = Some("development-window".into());
        }
    }
    let mut builder = tauri::Builder::default();
    if !tauri::is_dev() {
        // A second start opens the window of the one that runs (0.246.0); it must be the first plugin.
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, words, _| {
            if !words.iter().any(|word| word == by_the_clock::QUIET) {
                by_the_clock::open(app);
            }
        }));
    }
    plugin_frame::with_scheme(builder)
        .invoke_handler(tauri::generate_handler![
            about,
            open_giving,
            licences,
            licence_texts,
            kept_answer,
            let_answers_go,
            look_for_changes,
            pages_kept,
            choose_pages_kept,
            reading_ahead,
            choose_reading_ahead,
            ahead_at_once,
            choose_ahead_at_once,
            quiet_status,
            choose_quiet,
            stop_reading,
            editors_status,
            choose_editor,
            open_in_editor,
            editor_addons_status,
            install_editor_addon,
            watch_editors,
            editor_come_forward,
            follow_along_on,
            choose_follow_along,
            activity,
            updates_status,
            updates_check,
            updates_install,
            setup_status,
            setup_look_again,
            setup_fetching,
            setup_fetch,
            setup_stop,
            setup_set_aside,
            setup_open_page,
            setup_write_starters,
            setup_preview_starter,
            chat_try,
            cleanup_list,
            drive_space_drives,
            drive_space_open,
            drive_space_look,
            drive_space_show,
            crash_status,
            look_up,
            plans_read,
            works_read,
            players_say,
            game_reviews,
            mod_list_write,
            crash_look_now,
            crash_put_back,
            crash_restore_workshop,
            cleanup_apply,
            mod_list_check,
            mod_list_change,
            mod_list_undo,
            mod_link_open,
            mod_list_mods,
            mod_list_sort,
            mod_list_rules,
            mod_list_add_rule,
            mod_list_databases,
            mod_list_import_rules,
            play_settings,
            play_settings_one,
            play_settings_show,
            play_settings_changes,
            play_settings_between,
            play_settings_put_back,
            mod_list_start,
            mod_list_launch,
            mod_list_launch_keep,
            mod_list_updates,
            mod_list_fetch_again,
            mod_list_drop_rule,
            mod_list_lists,
            mod_list_compare,
            mod_list_open_file,
            mod_list_save,
            mod_list_forget,
            mod_list_export,
            mod_list_find_on_workshop,
            mod_list_subscribe,
            mod_list_unsubscribe,
            their_code,
            decompile_assembly,
            updates,
            keep_builds,
            update_check,
            mark_update_read,
            kit_status,
            home_status,
            report_catalogue,
            game_surfaces,
            run_report,
            test_lists,
            record_verdict,
            record_key_decision,
            mod_installs,
            move_install,
            committed_plan,
            install_committed,
            texture_status,
            encode_textures,
            changes_list,
            entry_code,
            changed_file,
            viewable_file,
            texture_pairs_offered,
            texture_pairs,
            repository_commits,
            save_changed_file,
            open_changed_file,
            timeline,
            as_it_stood,
            settings_list,
            set_setting,
            connections,
            read_log,
            test_code,
            known_lines,
            known_about,
            code_guards,
            code_repeats,
            texts_list,
            judge_text,
            patch_targets,
            kit_pins,
            makeup,
            mod_settings,
            mark_settings,
            save_picture,
            picture_of_view,
            show_picture,
            save_screen_note,
            note_session_way,
            note_session_start,
            note_session_words,
            screen_notes_list,
            show_screen_note,
            records_status,
            backup_records,
            install_copies,
            choose_folding,
            thin_install_copies,
            paid_originals,
            safe_copies_status,
            safe_copies_copy,
            safe_copies_check,
            safe_copies_restore,
            safe_copies_let_go,
            safe_copies_daily,
            safe_copies_packing,
            safe_copies_pack,
            safe_copies_small,
            safe_copies_keep_small,
            safe_copies_stop_small,
            safe_copies_set_daily,
            sessions_show,
            story_show,
            story_last_words,
            sessions_checkouts,
            sessions_clashes,
            sessions_setup,
            sessions_put_next,
            handoffs_waiting,
            handoffs_beside,
            next_work,
            next_work_mark,
            next_work_sort_check,
            next_work_sort_use,
            next_work_sort_plain,
            ideas_read,
            ideas_answered,
            ideas_settle,
            how_far,
            choose_how_far,
            notices_read,
            notices_not_now,
            notices_bring_back,
            notices_off,
            notices_choose,
            notice_open,
            sessions_family,
            handoff_write,
            handoff_open,
            handoff_not_needed,
            messages_list,
            message_leave,
            message_words,
            message_take_back,
            sessions_away,
            decisions_list,
            designs_list,
            designs_handoff,
            designs_plan,
            designs_queue_add,
            ai_programs_setup,
            ai_status,
            ai_choose_service,
            ai_choose_model,
            ai_choose_length,
            ai_keep_key,
            ai_forget_key,
            ai_models,
            ai_prepare_fault,
            ai_prepare_version,
            ai_prepare_update_check,
            ai_prepare_question,
            ai_prepare_proposal,
            ai_prepare_sort,
            ai_prepare_idea,
            ai_send,
            ai_answer_call,
            ai_choose_tools,
            ai_choose_mod_settings,
            chat_status,
            chat_switch,
            chat_choose,
            chat_start,
            chat_prompt,
            chat_cancel,
            chat_permission,
            chat_write,
            chat_commands,
            chat_notes,
            chat_command,
            chat_allow_for_chat,
            chat_end,
            picks_list,
            publish_read,
            publish_waiting,
            publish_show,
            publish_page_text,
            publish_page_picture,
            publish_check_page,
            publish_save_page,
            publish_prepare,
            publish_upload,
            publish_send_page,
            publish_batch_plan,
            publish_batch_run,
            publish_open_batch_logs,
            publish_pull,
            publish_on_steam,
            publish_start_over,
            publish_gallery_read,
            publish_gallery_plan,
            publish_gallery_discard,
            publish_gallery_send,
            publish_gallery_choose,
            publish_gallery_accepted,
            publish_pictures_read,
            publish_pictures_draw,
            publish_pictures_accept,
            publish_pictures_list,
            publish_pictures_offered,
            publish_pictures_save,
            publish_pictures_write_text,
            publish_pictures_night,
            publish_pictures_fill,
            publish_uploads_setting,
            publish_choose_uploads,
            publish_batch_checks,
            publish_choose_batch_checks,
            answer_pick,
            answer_decision,
            raise_question,
            game_files,
            game_extras,
            game_crashes,
            game_crash,
            show_game_file,
            memory_status,
            memory_report,
            memory_start,
            memory_stop,
            memory_mark,
            memory_take_game_key,
            report_home,
            report_preview,
            report_open,
            memory_release_game_key,
            performance_list,
            performance_costs,
            save_explorer_read,
            programs_running,
            page_opening,
            page_opened,
            page_put_aside,
            page_speed,
            performance_report,
            performance_look,
            performance_record,
            performance_take_game_key,
            performance_release_game_key,
            explorer_offer,
            explorer_start,
            explorer_ask,
            explorer_release,
            explorer_frozen_checks,
            explorer_frozen_ask,
            search_sources,
            search_build,
            search_overview,
            search_group,
            search_all,
            search_snapshot,
            search_own_sources,
            search_own_build,
            search_own_overview,
            search_own_group,
            search_own_all,
            search_own_open,
            search_own_switch,
            read_shortcuts,
            save_shortcuts,
            records_automatic,
            pick_path,
            steam_games,
            add_game,
            add_project_folder,
            game_screenshots,
            screenshot,
            theme_status,
            choose_theme,
            look_at_theme,
            surprise_theme,
            choose_theme_turning,
            tick_theme,
            import_theme,
            export_theme,
            remove_theme,
            keep_theme,
            export_theme_draft,
            code_colours_status,
            choose_code_colours,
            remove_code_colours,
            vscode_themes,
            bring_in_vscode_theme,
            bring_in_code_colours_file,
            start_games_list,
            plugins_status,
            choose_plugin,
            game_tools,
            keep_game_tools,
            game_tools_from_file,
            installed_plugins,
            look_at_plugin,
            install_plugin,
            allow_plugin,
            keep_plugins_new,
            plugin_list,
            look_at_listed_plugin,
            switch_plugin,
            go_back_plugin,
            remove_plugin,
            set_plugin_setting,
            pick_plugin_folder,
            let_plugin_by_itself,
            run_plugin_now,
            plugins_by_themselves,
            plugin_diary,
            stop_plugin_report,
            languages,
            words,
            choose_language,
            open_plugin_page,
            close_plugin_page,
            ask_for_plugin_page,
            plan_plugin_job,
            plan_for_plugin_page,
            answer_plugin_plan,
            plugin_jobs,
            follow_plugin_job,
            stop_plugin_job,
            put_back_plugin_job,
            seen_unoffered,
            show_unoffered,
            plugin_plan_picture,
            show_plugin_answers,
            plan_to_finish_plugin_job,
            online_status,
            choose_online,
            repo_status,
            nightly_watch,
            report_places,
            report_ours,
            report_their_form,
            report_open_issue,
            report_theirs,
            reopening_open,
            reopening_settled,
            reopening_at,
            unfinished_item,
            choose_reopening,
            closing_status,
            choose_closing,
            choose_with_system,
            watch_closing,
            answer_closing,
            note_mail_status,
            note_mail_set_up,
            note_mail_quiet,
            note_mail_send_now,
            note_mail_remove,
            note_mail_page
        ])
        .on_window_event(by_the_clock::window_event)
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        // The updater (0.85.0, `docs/releases.md`): the host alone uses it; the window has no permission to call it.
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            // Where the installer put its own Python and tool kit, and this person's data folder (0.35.0): used where the program
            // does not run beside the repository it was built from.
            // How many readings ahead run at once, as the person chose (0.158.0).
            if let Ok(data) = app.path().app_local_data_dir() {
                lanes::QUEUE.set_ahead(kept_answers::ahead_at_once(&data));
                // And whether it goes quietly while a game runs (0.253.0).
                companion_core::playing::begin(&data);
            }
            if let (Ok(resources), Ok(data)) = (app.path().resource_dir(), app.path().app_local_data_dir()) {
                // How long the program's own pages take to open is kept from here on (0.208.0).
                page_times::start(&data, env!("CARGO_PKG_VERSION"));
                companion_core::set_installed(
                    carried_runtime(app, &resources.join("runtime"), &data),
                    data,
                    env!("CARGO_PKG_VERSION"),
                );
                // A game's own tools that came apart from the installer (0.137.0): older ones go before anything reads them.
                game_tools_page::start();
                // The add-ons are told where this program's own Python and kit are (0.151.0), while Code editors is on.
                std::thread::spawn(|| {
                    if let Some(installed) = companion_core::installed()
                        && companion_core::plugins::is_on(companion_core::editor_addons::PLUGIN)
                        && let Err(problem) =
                            companion_core::editor_addons::tell(&installed.runtime, &installed.data, &installed.version)
                    {
                        eprintln!("The editors' add-ons could not be told where this program's Python is: {problem:?}");
                    }
                });
            }
            // The records copy themselves every few hours while the program is open (0.29.0).
            records_backup::start(app.path().app_local_data_dir().ok());
            // A drive looked at once is looked at again a day later (0.247.0).
            drive_space_page::start();
            // A newer published version is looked for once, a few seconds after the start (0.85.0).
            updates::start(app.handle(), before_exit);
            // The computer's activity, read once a second for the status bar (0.86.0).
            companion_core::activity::start();
            // A note by e-mail when something needs the person, once they set one up (0.246.0).
            note_by_mail::start(app.handle());
            // The window, unless the program starts by the clock (0.246.0).
            by_the_clock::start(app)?;
            Ok(())
        })
        .build(context)
        .expect("the desktop window could not start")
        .run(|app, event| {
            // The last window closed, and nobody asked the program to end: it stays by the clock (0.246.0).
            by_the_clock::goes_on(app, &event);
            // A snapshot of the running game is never left held when the program closes (owner's choice, 20 Nov 2026).
            if let tauri::RunEvent::Exit = event {
                before_exit();
                // An update fetched while the program ran installs now, and the program does not open again (0.85.0).
                updates::install_on_exit();
            }
        });
}
