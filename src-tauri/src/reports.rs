//! Which of the kit's reports the window may offer for a game, and running them. The rule lives here, not in the window:
//! a report runs only if the manifest says it only reads, has a plain question, and needs nothing typed.
//!
//! **Reports that read the whole PC** (0.105.0; kit 1.139.0's `scope: machine`, such as "Why did this program crash?") are offered
//! beside every game's own: they need no repository, so running them with none reads the right thing. Other game-free reports stay
//! off this page, since with no repository named they would read the kit's own folder.
//!
//! **Reports of plugins the person installed** (0.134.0, `docs/plugins.md`) stand beside the rest, each named with its plugin. One
//! that goes online is offered too, unlike the kit's: its addresses were allowed one by one, and the plugin runner holds it to
//! Going online's own switch for plugins.
//!
//! A report whose manifest names `waits` (0.101.0; kit 1.129.0) says which count in its data is what waits on the person, such
//! as a save check's faults: the result carries that count, so the window's scans show it without reading the report's words.
//!
//! **A plugin's chart** (0.141.0, `plugin_adds`) is listed the same way, and is worked out by the tool kit from one of its own reports,
//! which must be one this page may run for the same game. Nothing of the plugin's runs.
//!
//! A plugin's report whose `surface` is `atlas` (0.140.0) gives places and lines for that page beside its answer, read strictly here.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::plugin_store::Store;
use companion_core::{kit, plugin_adds, plugin_facts, plugin_tools};
use serde::Serialize;
use serde_json::Value;

const READS: &str = "reads";
const READS_ONLINE: &str = "reads-online";
/// A report's `scope` when it reads this PC as a whole (phobos-modkit 1.139.0).
const MACHINE: &str = "machine";
const TOP_OPTION: &str = "--top";
const JSON_OPTION: &str = "--json";
const JSON_TO_STANDARD_OUTPUT: &str = "-";
const FLAG_KIND: &str = "flag";
const MAX_TOP: u32 = 5000;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct ReportEntry {
    pub command: String,
    pub report: Option<String>,
    pub question: String,
    /// What the report mostly is when the window should give it a page of its own, such as `globe`.
    pub surface: Option<String>,
    /// The name of the count in the report's data that waits on the person, when it has one (0.101.0).
    pub waits: Option<String>,
    /// The installed plugin that answers it, by name (0.134.0); none for the tool kit's own.
    pub plugin: Option<String>,
    /// Answering it goes online.
    pub online: bool,
    /// The tool kit works it out from a report of its own, so nothing of the plugin's runs (0.141.0).
    pub works_out: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct ReportResult {
    pub report: Value,
    /// The same as a person would run it; empty for a plugin's, which only the Companion can run.
    pub command_line: String,
    /// The count the manifest's `waits` names, read from the report's data; none when it names none or the data lacks it.
    pub waiting: Option<u64>,
    /// What a plugin's report has for the Atlas (0.140.0); none for any other.
    pub atlas: Option<plugin_facts::Atlas>,
}

/// The reports on offer for one game.
pub fn catalogue(game: &str) -> Result<Vec<ReportEntry>, Failure> {
    Ok(entries(&*kit::read_manifest()?, game))
}

/// The surfaces this game's commands carry, each once, in order: whatever they are for, since this only says which pages have something.
pub fn surfaces(game: &str) -> Result<Vec<String>, Failure> {
    Ok(surfaces_of(&*kit::read_manifest()?, game))
}

pub(crate) fn surfaces_of(manifest: &Value, game: &str) -> Vec<String> {
    let found: std::collections::BTreeSet<&str> = commands_of(manifest)
        .iter()
        .filter(|command| for_game(command, game))
        .flat_map(reports_of)
        .filter_map(|report| report["surface"].as_str())
        .collect();
    found.into_iter().map(str::to_owned).collect()
}

/// Runs one report, after checking again that it is one the window may run.
pub fn run(
    game: &str,
    command: &str,
    report: Option<&str>,
    top: u32,
    listener: Option<kit::Listener>,
) -> Result<ReportResult, Failure> {
    let manifest = kit::read_manifest()?;
    let options = find_runnable(&manifest, game, command, report)?;
    if plugin_adds::is_chart(command) {
        let store = Store::here().ok_or_else(|| Failure::refused("no plugins are read here"))?;
        return worked_out(&manifest, game, &store.chart(command)?, listener);
    }
    let arguments = arguments(command, report, options, top);
    let answer = kit::run_hearing(command, &arguments, listener)?;
    crate::viewable::remember(crate::viewable::in_globes(&answer["report"]));
    let waiting = waits_of(&manifest, game, command, report).and_then(|name| answer["data"][name.as_str()].as_u64());
    let atlas = atlas_of(&manifest, game, command, report, &answer["data"])?;
    Ok(ReportResult {
        report: answer["report"].clone(),
        command_line: command_line(command, report, options, top),
        waiting,
        atlas,
    })
}

/// A plugin's chart, worked out by the tool kit from one of its own reports: one this page may run for the game itself.
fn worked_out(
    manifest: &Value,
    game: &str,
    chart: &plugin_adds::Chart,
    listener: Option<kit::Listener>,
) -> Result<ReportResult, Failure> {
    let arguments = chart_arguments(manifest, game, chart)?;
    let answer = kit::run_hearing(&arguments[0], &arguments, listener)?;
    kit::Outcome::required(&answer)?;
    Ok(ReportResult { report: answer["report"].clone(), command_line: String::new(), waiting: None, atlas: None })
}

pub(crate) fn chart_arguments(
    manifest: &Value,
    game: &str,
    chart: &plugin_adds::Chart,
) -> Result<Vec<String>, Failure> {
    const TOOL: &str = "plugins";
    const CHART: &str = "chart";
    let reads = &chart.charts.reads;
    find_runnable(manifest, game, &reads.command, reads.report.as_deref()).map_err(|_| {
        Failure::refused(format!(
            "it is worked out from the report {} {}, which the tools here don't have for this game",
            reads.command,
            reads.report.as_deref().unwrap_or_default()
        ))
    })?;
    kit::reads_only(manifest, TOOL, CHART).map_err(Failure::refused)?;
    Ok(Args::new(TOOL, CHART).extend([chart.file.display().to_string()]).json())
}

/// What a plugin's report gives for the Atlas, when it is for that page.
pub(crate) fn atlas_of(
    manifest: &Value,
    game: &str,
    command: &str,
    report: Option<&str>,
    data: &Value,
) -> Result<Option<plugin_facts::Atlas>, Failure> {
    let its =
        |entry: &ReportEntry| entry.command == command && entry.report.as_deref() == report && entry.plugin.is_some();
    let surface = entries(manifest, game).into_iter().find(its).and_then(|entry| entry.surface);
    if surface.as_deref() != Some(plugin_facts::ATLAS) {
        return Ok(None);
    }
    plugin_facts::atlas(data).map(Some).map_err(|why| Failure::refused(format!("{command}: {why}")))
}

/// The name of the count a report's data holds of what waits on the person, as its manifest says.
pub(crate) fn waits_of(manifest: &Value, game: &str, command: &str, report: Option<&str>) -> Option<String> {
    commands_of(manifest)
        .iter()
        .find(|c| c["name"].as_str() == Some(command) && for_game(c, game))
        .and_then(|c| reports_of(c).iter().find(|r| r["name"].as_str() == report))
        .and_then(|r| r["waits"].as_str())
        .map(str::to_owned)
}

/// Whether a command's reports may be offered for this game: its own, or a game-free command (whose reports are then held to
/// `offered_here`).
fn for_game(command: &Value, game: &str) -> bool {
    command["game"].as_str() == Some(game) || command["game"].is_null()
}

/// A report of a command `for_game` passed may be offered here: a game's own always, a game-free one only when it reads the whole PC.
fn offered_here(command: &Value, report: &Value) -> bool {
    !command["game"].is_null() || report["scope"].as_str() == Some(MACHINE)
}

fn commands_of(manifest: &Value) -> &[Value] {
    manifest["data"]["commands"].as_array().map_or(&[], Vec::as_slice)
}

fn reports_of(command: &Value) -> &[Value] {
    command["reports"].as_array().map_or(&[], Vec::as_slice)
}

fn options_of(report: &Value) -> &[Value] {
    report["options"].as_array().map_or(&[], Vec::as_slice)
}

fn runnable(command: &Value, report: &Value) -> bool {
    let effect = report["effect"].as_str();
    (effect == Some(READS) || (effect == Some(READS_ONLINE) && command["plugin"].is_string()))
        && report["question"].is_string()
        && !options_of(report).iter().any(|option| option["required"].as_bool().unwrap_or(true))
}

pub(crate) fn entries(manifest: &Value, game: &str) -> Vec<ReportEntry> {
    commands_of(manifest)
        .iter()
        .filter(|command| for_game(command, game))
        .flat_map(|command| {
            reports_of(command).iter().filter(|report| runnable(command, report) && offered_here(command, report)).map(
                |report| ReportEntry {
                    command: command["name"].as_str().unwrap_or_default().to_owned(),
                    report: report["name"].as_str().map(str::to_owned),
                    question: report["question"].as_str().unwrap_or_default().to_owned(),
                    surface: report["surface"].as_str().map(str::to_owned),
                    waits: report["waits"].as_str().map(str::to_owned),
                    plugin: command["plugin"].as_str().map(str::to_owned),
                    online: report["effect"].as_str() == Some(READS_ONLINE),
                    works_out: command["works_out"] == Value::Bool(true),
                },
            )
        })
        .collect()
}

pub(crate) fn find_runnable<'a>(
    manifest: &'a Value,
    game: &str,
    command: &str,
    report: Option<&str>,
) -> Result<&'a [Value], Failure> {
    let refused = || Failure::refused(format!("{command} {}", report.unwrap_or_default()));
    let entry = commands_of(manifest)
        .iter()
        .find(|c| c["name"].as_str() == Some(command) && for_game(c, game))
        .ok_or_else(refused)?;
    let found = reports_of(entry).iter().find(|r| r["name"].as_str() == report).ok_or_else(refused)?;
    if runnable(entry, found) && offered_here(entry, found) { Ok(options_of(found)) } else { Err(refused()) }
}

pub(crate) fn option<'a>(options: &'a [Value], name: &str) -> Option<&'a Value> {
    options.iter().find(|option| option["name"].as_str() == Some(name))
}

fn base(command: &str, report: Option<&str>) -> Vec<String> {
    let mut arguments = vec![command.to_owned()];
    arguments.extend(report.map(str::to_owned));
    arguments
}

pub(crate) fn arguments(command: &str, report: Option<&str>, options: &[Value], top: u32) -> Vec<String> {
    let mut arguments = base(command, report);
    arguments.push(JSON_OPTION.to_owned());
    if option(options, JSON_OPTION).is_some_and(|json| json["kind"].as_str() != Some(FLAG_KIND)) {
        arguments.push(JSON_TO_STANDARD_OUTPUT.to_owned());
    }
    arguments.extend(top_arguments(options, top));
    arguments
}

fn top_arguments(options: &[Value], top: u32) -> Vec<String> {
    if option(options, TOP_OPTION).is_some() {
        vec![TOP_OPTION.to_owned(), top.clamp(1, MAX_TOP).to_string()]
    } else {
        Vec::new()
    }
}

/// The same report as a person would run it, for pasting into a console or a session.
pub(crate) fn command_line(command: &str, report: Option<&str>, options: &[Value], top: u32) -> String {
    if plugin_tools::named(command).is_some() {
        return String::new();
    }
    let mut words = vec!["python".to_owned(), "-m".to_owned(), "phobos_modkit".to_owned()];
    words.extend(base(command, report));
    words.extend(top_arguments(options, top));
    words.join(" ")
}

#[cfg(test)]
#[path = "tests/reports.rs"]
mod tests;
