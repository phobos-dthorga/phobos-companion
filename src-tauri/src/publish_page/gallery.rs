//! Workshop gallery plans, pictures and owner-pressed sends. The kit owns the plan and Steam calls.
use super::*;
use crate::{game_files_page, pick};

static SHOWN: Mutex<BTreeMap<(PathBuf, String), String>> = Mutex::new(BTreeMap::new());
const MAX_ENTRIES: usize = 500;
const FILTER: pick::Filter =
    pick::Filter { name: "Pictures", extensions: &["png", "jpg", "jpeg", "gif", "bmp", "webp"] };

pub fn arguments(root: &Path, mod_: &str, action: &str, extra: &[&str]) -> Vec<String> {
    base(root, "gallery")
        .extend([action.to_owned(), mod_.to_owned()])
        .extend(extra.iter().map(|s| (*s).to_owned()))
        .flag("--no-redact")
        .json()
}

fn remember(root: &Path, mod_: &str, state: &Value) {
    if let Ok(mut shown) = SHOWN.lock() {
        let key = (root.to_path_buf(), mod_.to_owned());
        shown.remove(&key);
        if let Some(value) = state["fingerprint"].as_str() {
            shown.insert(key, value.to_owned());
        }
    }
    let files = ["base", "wanted"]
        .into_iter()
        .flat_map(|key| {
            state[key].as_array().into_iter().flatten().flat_map(|entry| {
                ["picture", "prepared"].into_iter().filter_map(|key| entry[key].as_str().map(PathBuf::from))
            })
        })
        .collect();
    game_files_page::remember_shots(files, Vec::new());
}

fn online(data: &Path) -> Result<(), Failure> {
    if !online::is_on(data, STEAM_KIND) {
        return Err(Failure::refused(
            "Workshop pages are switched off in Settings; gallery downloads and refresh are held",
        ));
    }
    Ok(())
}

/// A local reading, or a fresh Steam reading after the person's yes.
pub fn read(
    game: &str,
    name: &str,
    mod_: &str,
    refresh: bool,
    data: &Path,
    listener: Option<kit::Listener>,
) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, "gallery").map_err(Failure::refused)?;
    if refresh {
        online(data)?;
    }
    let extra = if refresh { vec!["--refresh"] } else { Vec::new() };
    let answer = kit::run_hearing(TOOL, &arguments(&root, mod_, "show", &extra), listener)?;
    Outcome::required(&answer)?;
    remember(&root, mod_, &answer["data"]);
    Ok(answer["data"].clone())
}

/// Only an index or a picture the host listed/picked; never a path typed by the window.
pub fn checked_entries(entries: &Value, known: impl Fn(&Path) -> bool) -> Result<(), Failure> {
    let entries = entries
        .as_array()
        .filter(|rows| rows.len() <= MAX_ENTRIES)
        .ok_or_else(|| Failure::refused("that is not a gallery order"))?;
    for entry in entries {
        let object = entry
            .as_object()
            .filter(|o| o.len() == 1)
            .ok_or_else(|| Failure::refused("each picture needs an index or source"))?;
        if let Some(index) = object.get("index") {
            if index.as_u64().is_none_or(|i| i > MAX_ENTRIES as u64) {
                return Err(Failure::refused("that is not an existing gallery index"));
            }
        } else if let Some(path) = object.get("source").and_then(Value::as_str) {
            if path.len() > 32768 || !known(Path::new(path)) {
                return Err(Failure::refused("choose a picture from the listed sources or the file picker first"));
            }
        } else {
            return Err(Failure::refused("each picture needs an index or source"));
        }
    }
    Ok(())
}

pub fn plan(
    game: &str,
    name: &str,
    mod_: &str,
    entries: Value,
    data: &Path,
    listener: Option<kit::Listener>,
) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    checked_entries(&entries, game_files_page::known_shot)?;
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, "gallery").map_err(Failure::refused)?;
    // Retained previews may need downloading to rebuild the tail.
    if entries.as_array().is_some_and(|rows| rows.iter().any(|r| r.get("index").is_some())) {
        online(data)?;
    }
    let text = serde_json::to_vec(&entries).map_err(|e| Failure::refused(e.to_string()))?;
    let answer = kit::run_with_input(TOOL, &arguments(&root, mod_, "plan", &["--stdin"]), listener, Some(&text))?;
    Outcome::required(&answer)?;
    remember(&root, mod_, &answer["data"]);
    Ok(answer["data"].clone())
}

pub fn discard(game: &str, name: &str, mod_: &str) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, "gallery").map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &arguments(&root, mod_, "discard", &[]))?;
    Outcome::required(&answer)?;
    remember(&root, mod_, &answer["data"]);
    Ok(answer["data"].clone())
}

pub fn send(
    game: &str,
    name: &str,
    mod_: &str,
    data: &Path,
    listener: Option<kit::Listener>,
) -> Result<PressResult, Failure> {
    let root = known_mod(game, name, mod_)?;
    may_upload(data, "gallery")?;
    let fingerprint = SHOWN
        .lock()
        .ok()
        .and_then(|mut shown| shown.remove(&(root.clone(), mod_.to_owned())))
        .ok_or_else(|| Failure::refused("read and prepare the gallery before sending it"))?;
    Ok(PressResult::of(&kit::run_hearing(
        TOOL,
        &arguments(&root, mod_, "send", &["--expect", &fingerprint]),
        listener,
    )?))
}

/// The Open dialog owns file selection, then the existing screenshot viewer may read it.
pub fn choose(
    app: &tauri::AppHandle,
    game: &str,
    name: &str,
    mod_: &str,
    title: &str,
) -> Result<Option<String>, Failure> {
    known_mod(game, name, mod_)?;
    let Some(path) = pick::open_file(app, title, &FILTER)? else {
        return Ok(None);
    };
    if !game_files_page::is_picture(&path) || !path.is_file() {
        return Err(Failure::refused("choose a picture file"));
    }
    game_files_page::remember_shots(vec![path.clone()], Vec::new());
    Ok(Some(path.to_string_lossy().into_owned()))
}

/// Accepted screen pictures are the game-free game-runs report's data; no launch, recording or save write.
pub fn accepted(game: &str, name: &str, mod_: &str) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    if !root.join("config/game-runs.json").is_file() {
        return Ok(json!({"list": [], "available": false}));
    }
    kit::reads_only(&*kit::read_manifest()?, "game-runs", "screens").map_err(Failure::refused)?;
    let answer = kit::run("game-runs", &Args::new("game-runs", "screens").root(&root).flag("--no-redact").json())?;
    if !Outcome::of(&answer).ok {
        return Ok(json!({"list": [], "available": false, "why": Outcome::of(&answer).refusal}));
    }
    let list: Vec<Value> = answer["data"]["screens"].as_array().into_iter().flatten().filter_map(|row| {
        let path = row["accepted"].as_str().filter(|p| !p.is_empty())?;
        let metadata = std::fs::metadata(path).ok()?;
        Some(json!({"path": path, "name": row["key"], "source": "accepted", "bytes": metadata.len(),
            "taken": metadata.modified().ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()).map(|t| t.as_secs()).unwrap_or(0)}))
    }).collect();
    game_files_page::remember_shots(game_files_page::listed_shots(&json!(list)), Vec::new());
    Ok(json!({"list": list, "available": true}))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn a_window_cannot_choose_its_own_files_or_options() {
        assert!(
            checked_entries(&json!([{"index": 0}, {"source": "chosen.png"}]), |p| p == Path::new("chosen.png")).is_ok()
        );
        for value in [
            json!([{"source": "secret.txt"}]),
            json!([{"index": -1}]),
            json!([{"index": 0, "source": "chosen.png"}]),
            json!([{"option": "--create"}]),
        ] {
            assert!(checked_entries(&value, |_| false).is_err());
        }
        let args = arguments(Path::new("repo"), "Base", "send", &["--expect", "0123"]);
        assert_eq!(args[0], TOOL);
        assert!(args.windows(2).any(|a| a == ["--expect", "0123"]));
        assert!(!args.contains(&"--visibility".to_owned()));
    }
}
