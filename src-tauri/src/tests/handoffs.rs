use super::*;
use std::env;
use std::path::PathBuf;

const BATCH: &str = "# Handoff, 8 Dec 2026: \"Send several at once\" stalls\n\nWritten for the session that takes this up.\n\n\
**Where it stands:** A, B and C are built (phobos-modkit 1.221.0). **F (a Stop button) is left**: see\n\
[the brief](brief.md).\n\n## The owner's report\n\nMore words.\n";

#[test]
fn reads_title_date_and_where_it_stands() {
    let handoff = read_one("phobos-companion", "handoff-2026-12-08-batch-stall.md", BATCH, Some(5));
    assert_eq!(handoff.file, "docs/handoff-2026-12-08-batch-stall.md");
    assert_eq!(handoff.title, "Handoff, 8 Dec 2026: \"Send several at once\" stalls");
    assert_eq!(handoff.written.as_deref(), Some("2026-12-08"));
    assert_eq!(
        handoff.stands.as_deref(),
        Some(
            "Where it stands: A, B and C are built (phobos-modkit 1.221.0). F (a Stop button) is left: see the brief."
        )
    );
}

#[test]
fn a_handoff_without_a_date_or_a_status_still_shows() {
    let handoff = read_one("phobos-scope", "handoff.md", "No heading here.\n", None);
    assert_eq!(handoff.title, "handoff");
    assert_eq!(handoff.written, None);
    assert_eq!(handoff.stands, None);
}

#[test]
fn a_long_status_is_cut_at_a_word() {
    let long = format!("**Status:** {}\n", "word ".repeat(200));
    let stands = stands(&long).unwrap();
    assert!(stands.ends_with("word…"), "{stands}");
    assert!(stands.chars().count() <= STANDS_CHARACTERS + 1);
}

#[test]
fn only_handoffs_in_docs_not_its_history() {
    let root: PathBuf = env::temp_dir().join(format!("companion-handoffs-{}", std::process::id()));
    let _ = fs::remove_dir_all(&root);
    fs::create_dir_all(root.join("docs/history")).unwrap();
    fs::write(root.join("docs/handoff-2026-12-08-batch-stall.md"), BATCH).unwrap();
    fs::write(root.join("docs/history/handoff-2026-12-06-save-sizes.md"), "# Done\n").unwrap();
    fs::write(root.join("docs/design.md"), "# Not a handoff\n").unwrap();
    let found = read_waiting("r", &root);
    assert_eq!(found.iter().map(|h| h.file.as_str()).collect::<Vec<_>>(), ["docs/handoff-2026-12-08-batch-stall.md"]);
    assert!(found[0].modified.is_some());
    assert!(read_waiting("r", &root.join("nowhere")).is_empty());
    fs::remove_dir_all(&root).unwrap();
}
