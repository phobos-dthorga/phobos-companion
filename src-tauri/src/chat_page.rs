//! The Chat page (0.74.0; `docs/ai.md`, A3; the owner, 23 Nov 2026: "go ahead with A3", and of its switch starting off: "a very
//! good choice"). A whole agent (Claude, Codex, Gemini CLI and others, from `config/chat-agents.json`) runs as its own program in a
//! repository from the games list, and the page talks to it through the Agent Client Protocol (`companion_core::acp`).
//!
//! **Its switch starts off** (risk graded high: an agent can change or delete files in the repository by itself, at once), kept with
//! the chosen agent in `chat.json`. The program starts only the command the agents file names, found by name on the search path,
//! **never installs one and never passes a login**. Through the Companion the agent may read text files inside the repository, ask
//! the person's permission, and since 0.75.0 (slice 5) write a text file there **only after the person saw exactly what would
//! change and said yes**. It is handed the tool kit's MCP server (the reports that read). One agent runs at a time; leaving the
//! page, starting another or closing the program ends its whole process tree.
//!
//! **Commands** (0.84.0; the owner's choices by card, 25 Nov 2026): Settings → AI keeps how they are handled, **starting on Ask**:
//! Refused (no terminal), Ask (each shown and run on a press), or Automatic (reading, tests and the kit's reports that read run by
//! themselves). `companion_core::commands` sorts each, and the agent's own permission questions too; what the shared rules forbid
//! agents is refused in every mode. The kit's manifest is read at each start, so its reports are judged by what it says they do.

use crate::ai_programs;
use companion_core::acp::{self, Client, CommandAnswer, OnEvent, Policy};
use companion_core::commands::{self, Mode};
use companion_core::failure::Failure;
use companion_core::{games, kit, prefs, process};
use serde::Serialize;
use serde_json::{Value, json};
use std::io::{BufRead, BufReader};
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::Duration;

const FILE: &str = "chat.json";
const VERSION: u64 = 1;
/// How long an agent may take to start and open a conversation.
const START: Duration = Duration::from_secs(120);
/// How long Try it (0.90.0) waits for an agent to answer the handshake.
const TRY: Duration = Duration::from_secs(60);
/// How long one turn may run.
const TURN: Duration = Duration::from_secs(60 * 60);
const MAX_MESSAGE: usize = 20_000;
const KEPT_SAID: usize = 2_000;

struct Running {
    client: Arc<Client>,
    child: Child,
    agent: String,
    repository: String,
}

static RUNNING: Mutex<Option<Running>> = Mutex::new(None);

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentStatus {
    pub id: String,
    pub name: String,
    /// Whether its command is on this computer's search path.
    pub found: bool,
    pub get: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    /// Whether the Chat page is switched on (it starts off).
    pub on: bool,
    pub chosen: Option<String>,
    pub agents: Vec<AgentStatus>,
    /// The agent running now, and where.
    pub running: Option<RunningStatus>,
    /// How its commands are handled (0.84.0); it starts on Ask. A change reaches the next agent started.
    pub commands: Mode,
    /// Whether a saved screen note offers to open here with its words filled in (0.225.0, phobos-rimworld's CG37); it starts off.
    pub notes: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct RunningStatus {
    pub agent: String,
    pub repository: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Started {
    pub agent: String,
    pub repository: String,
    /// Whether the agent was handed the tool kit's reports.
    pub kit_reports: bool,
}

/// What `chat.json` keeps: the switch, the agent, and how commands are handled (Ask when it says nothing, as before 0.84.0).
struct Kept {
    on: bool,
    chosen: Option<String>,
    commands: Mode,
    notes: bool,
}

fn kept(data: &Path) -> Kept {
    let file = prefs::read_json(&data.join(FILE)).ok().flatten().unwrap_or(Value::Null);
    Kept {
        on: file["on"].as_bool() == Some(true),
        chosen: file["agent"].as_str().filter(|id| acp::agent(id).is_ok()).map(str::to_owned),
        commands: file["commands"].as_str().and_then(Mode::parse).unwrap_or_default(),
        notes: file["notes"].as_bool() == Some(true),
    }
}

fn keep(data: &Path, kept: &Kept) -> Result<(), Failure> {
    prefs::write_json(
        &data.join(FILE),
        &json!({"version": VERSION, "on": kept.on, "agent": kept.chosen, "commands": kept.commands, "notes": kept.notes}),
    )
}

/// The switch, the agents with whether each is on this computer, and the one running.
pub fn status(data: &Path) -> Status {
    let Kept { on, chosen, commands, notes } = kept(data);
    let agents = acp::agents()
        .iter()
        .map(|a| AgentStatus {
            id: a.id.clone(),
            name: a.name.clone(),
            found: acp::find_on_path(&a.command).is_some(),
            get: a.get.clone(),
        })
        .collect();
    let running = RUNNING
        .lock()
        .ok()
        .and_then(|r| r.as_ref().map(|r| RunningStatus { agent: r.agent.clone(), repository: r.repository.clone() }));
    Status { on, chosen, agents, running, commands, notes }
}

/// Switches the Chat page on or off; off also ends an agent that is running.
pub fn switch(data: &Path, on: bool) -> Result<Status, Failure> {
    keep(data, &Kept { on, ..kept(data) })?;
    if !on {
        end()?;
    }
    Ok(status(data))
}

/// Keeps the chosen agent.
pub fn choose(data: &Path, agent: &str) -> Result<Status, Failure> {
    acp::agent(agent)?;
    keep(data, &Kept { chosen: Some(agent.to_owned()), ..kept(data) })?;
    Ok(status(data))
}

/// Keeps how the agent's commands are handled (0.84.0): `refused`, `ask` or `automatic`. It reaches the next agent started.
pub fn choose_commands(data: &Path, mode: &str) -> Result<Status, Failure> {
    let commands =
        Mode::parse(mode).ok_or_else(|| Failure::refused(format!("{mode:?} is not a way commands are handled")))?;
    keep(data, &Kept { commands, ..kept(data) })?;
    Ok(status(data))
}

/// Keeps whether a saved screen note offers to open here (0.225.0).
pub fn choose_notes(data: &Path, on: bool) -> Result<Status, Failure> {
    keep(data, &Kept { notes: on, ..kept(data) })?;
    Ok(status(data))
}

/// The tool kit's MCP server, as the protocol hands one to an agent: the kit's own `mcp setup` lines, with an absolute command.
fn kit_server(data: &Path) -> Option<Value> {
    let setup = ai_programs::read(data).ok()?;
    let command = setup["command"].as_str().filter(|c| Path::new(c).is_absolute())?;
    let env: Vec<Value> = setup["env"]
        .as_object()
        .map(|e| e.iter().map(|(name, value)| json!({"name": name, "value": value})).collect())
        .unwrap_or_default();
    Some(json!({"name": setup["name"], "command": command, "args": setup["args"], "env": env}))
}

fn said_tail(said: &Arc<Mutex<String>>) -> String {
    let said = said.lock().map(|s| s.trim().to_owned()).unwrap_or_default();
    if said.is_empty() { String::new() } else { format!(" It said: {said}") }
}

/// An agent's program, started: the process, its input and output, and the end of what it said on its errors.
struct Spawned {
    child: Child,
    input: std::process::ChildStdin,
    output: std::process::ChildStdout,
    said: Arc<Mutex<String>>,
}

/// An agent's program started in a folder, its errors kept as it says them: the one way the Chat page and Try it start one.
fn spawn(agent: &acp::Agent, program: &Path, cwd: &Path) -> Result<Spawned, Failure> {
    let mut command = Command::new(program);
    command.args(&agent.args).current_dir(cwd).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    process::hide_console(&mut command);
    process::own_group(&mut command);
    let mut child =
        command.spawn().map_err(|e| Failure::refused(format!("{} could not be started: {e}", agent.name)))?;
    let (Some(input), Some(output), Some(errors)) = (child.stdin.take(), child.stdout.take(), child.stderr.take())
    else {
        process::end_tree(&mut child);
        return Err(Failure::refused(format!("{} could not be started", agent.name)));
    };
    let said = Arc::new(Mutex::new(String::new()));
    let keep_said = Arc::clone(&said);
    std::thread::spawn(move || {
        for line in BufReader::new(errors).lines().map_while(Result::ok) {
            if let Ok(mut said) = keep_said.lock() {
                said.push_str(&line);
                said.push('\n');
                let over = said.len().saturating_sub(KEPT_SAID);
                if over > 0 {
                    let cut = said.char_indices().map(|(i, _)| i).find(|&i| i >= over).unwrap_or(0);
                    said.drain(..cut);
                }
            }
        }
    });
    Ok(Spawned { child, input, output, said })
}

/// The program an agent's command names, found on the search path, or why it can't be started.
fn program_of(agent: &acp::Agent) -> Result<std::path::PathBuf, Failure> {
    acp::find_on_path(&agent.command).ok_or_else(|| {
        Failure::refused(format!(
            "{} is not on this computer (no {} on the search path). {}",
            agent.name, agent.command, agent.get
        ))
    })
}

/// What Try it heard (0.90.0): the agent's own name and version, where it says them, and the ways it may ask you to sign in.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Tried {
    pub agent: String,
    pub said_name: Option<String>,
    pub version: Option<String>,
    pub sign_in: Vec<String>,
}

/// What an agent's answer to the handshake says about it.
pub fn tried_from(agent: &str, answer: &Value) -> Tried {
    let text =
        |value: &Value| value.as_str().map(str::trim).filter(|s| !s.is_empty()).map(|s| s.chars().take(120).collect());
    let info = &answer["agentInfo"];
    Tried {
        agent: agent.to_owned(),
        said_name: text(&info["title"]).or_else(|| text(&info["name"])),
        version: text(&info["version"]),
        sign_in: answer["authMethods"]
            .as_array()
            .map(|methods| methods.iter().filter_map(|m| text(&m["name"]).or_else(|| text(&m["id"]))).take(6).collect())
            .unwrap_or_default(),
    }
}

/// Tries an agent on the person's press (0.90.0; the owner's choice by card, 25 Nov 2026: an AI helper with "a 'try it'
/// button that you press"): starts it in this program's own folder, shakes hands, and ends it with everything it started. It
/// opens no conversation and is given no repository, no terminal and no reports.
pub fn try_agent(data: &Path, id: &str) -> Result<Tried, Failure> {
    let agent = acp::agent(id)?;
    let program = program_of(agent)?;
    std::fs::create_dir_all(data).map_err(|e| Failure::refused(format!("{}: {e}", data.display())))?;
    let Spawned { mut child, input, output, said } = spawn(agent, &program, data)?;
    let quiet: OnEvent = Arc::new(|_| {});
    let policy = Policy { mode: Mode::Refused, kit: commands::KitEffects::new() };
    let client = Client::start_with(BufReader::new(output), input, data, quiet, policy);
    let answer = client.initialize(env!("CARGO_PKG_VERSION"), TRY);
    process::end_tree(&mut child);
    answer
        .map(|answer| tried_from(&agent.name, &answer))
        .map_err(|problem| Failure::refused(format!("{} did not answer: {problem}.{}", agent.name, said_tail(&said))))
}

/// Starts the chosen agent in a repository of the game, and opens a conversation; ends any agent running first.
pub fn start(data: &Path, game: &str, repository: &str, on_event: OnEvent) -> Result<Started, Failure> {
    let Kept { on, chosen, commands: mode, .. } = kept(data);
    if !on {
        return Err(Failure::refused("the Chat page is switched off in Settings → AI"));
    }
    let agent =
        acp::agent(&chosen.ok_or_else(|| Failure::refused("no agent is chosen yet: choose one in Settings → AI"))?)?;
    let program = program_of(agent)?;
    let found = games::named_repository(game, repository)?;
    end()?;
    let Spawned { mut child, input, output, said } = spawn(agent, &program, &found.path)?;
    // What each of the kit's reports does, so a report that only reads is told from one that changes something; without the
    // manifest every kit command asks.
    let kit = if mode == Mode::Refused {
        commands::KitEffects::new()
    } else {
        kit::read_manifest().map(|m| commands::kit_effects(&m)).unwrap_or_default()
    };
    let client = Client::start_with(BufReader::new(output), input, &found.path, on_event, Policy { mode, kit });
    let failed = |child: &mut Child, problem: String| {
        process::end_tree(child);
        Failure::refused(format!("{} did not start: {problem}.{}", agent.name, said_tail(&said)))
    };
    if let Err(problem) = client.initialize(env!("CARGO_PKG_VERSION"), START) {
        return Err(failed(&mut child, problem));
    }
    let server = kit_server(data);
    let kit_reports = server.is_some();
    if let Err(problem) = client.new_session(&found.path, server.into_iter().collect(), START) {
        return Err(failed(&mut child, problem));
    }
    *RUNNING.lock().map_err(|_| Failure::refused("the agent could not be kept"))? =
        Some(Running { client, child, agent: agent.name.clone(), repository: found.name.clone() });
    Ok(Started { agent: agent.name.clone(), repository: found.name, kit_reports })
}

fn client() -> Result<Arc<Client>, Failure> {
    RUNNING
        .lock()
        .ok()
        .and_then(|r| r.as_ref().map(|r| Arc::clone(&r.client)))
        .ok_or_else(|| Failure::refused("no agent is running: start one first"))
}

/// One message from the person; returns when the agent's turn ends, with why it ended.
pub fn prompt(text: &str) -> Result<String, Failure> {
    let text = text.trim();
    if text.is_empty() || text.chars().count() > MAX_MESSAGE {
        return Err(Failure::refused(format!("a message is some words, at most {MAX_MESSAGE} characters")));
    }
    client()?.prompt(text, TURN).map_err(|problem| Failure::refused(format!("The agent did not answer: {problem}.")))
}

/// Asks the agent to stop its turn; every permission still waiting is answered as cancelled.
pub fn cancel() -> Result<(), Failure> {
    client()?.cancel();
    Ok(())
}

/// The person's answer to a permission the agent asked: one of the options it offered, or none.
pub fn answer_permission(request: &str, option: Option<&str>) -> Result<(), Failure> {
    client()?.answer_permission(request, option).map_err(Failure::refused)
}

/// The person's answer to a change the agent asked to make through the Companion (0.75.0): written on a yes, declined on a no.
pub fn answer_write(request: &str, allow: bool) -> Result<(), Failure> {
    client()?.answer_write(request, allow).map_err(Failure::refused)
}

/// The person's answer to a command the agent asked to run through the Companion (0.84.0): `run`, `no` or `for-chat`.
pub fn answer_command(request: &str, answer: &str) -> Result<(), Failure> {
    let answer = match answer {
        "run" => CommandAnswer::Run,
        "no" => CommandAnswer::No,
        "for-chat" => CommandAnswer::ForChat,
        other => return Err(Failure::refused(format!("{other:?} is not an answer to a command"))),
    };
    client()?.answer_command(request, answer).map_err(Failure::refused)
}

/// The person allows the command a permission question names for the rest of this chat (0.84.0).
pub fn allow_for_chat(request: &str) -> Result<(), Failure> {
    client()?.allow_for_chat(request).map_err(Failure::refused)
}

/// Ends the agent running, with every process it started. Ending none is not an error.
pub fn end() -> Result<(), Failure> {
    let running = RUNNING.lock().ok().and_then(|mut r| r.take());
    if let Some(mut running) = running {
        running.client.cancel();
        process::end_tree(&mut running.child);
    }
    Ok(())
}

#[cfg(test)]
#[path = "tests/chat_page.rs"]
mod tests;
