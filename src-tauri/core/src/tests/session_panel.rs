use super::*;
use std::path::Path;

fn panel() -> &'static SessionPanel {
    editors::editors().iter().find(|editor| editor.id == "vscode").unwrap().session.as_ref().unwrap()
}

/// What a browser's `decodeURIComponent` makes of a text, for reading a link back as the editor and then the panel do.
fn decoded(text: &str) -> String {
    let bytes = text.as_bytes();
    let (mut out, mut at) = (Vec::new(), 0);
    while at < bytes.len() {
        if bytes[at] == b'%' {
            out.push(u8::from_str_radix(&text[at + 1..at + 3], 16).unwrap());
            at += 3;
        } else {
            out.push(bytes[at]);
            at += 1;
        }
    }
    String::from_utf8(out).unwrap()
}

#[test]
fn the_link_opens_the_panel_and_never_names_a_session() {
    let words = "Fix the page: 100% of it, 50%41 & more\n\"quoted\" café &session=1 and &windowId=2";
    let made = link(panel(), words);
    assert!(made.starts_with("vscode://anthropic.claude-code/open?prompt=Fix%20the%20page%3A"), "{made}");
    let sent = made.split_once("prompt=").unwrap().1;
    assert!(sent.bytes().all(|b| b.is_ascii_alphanumeric() || b"%-_.!~*'()".contains(&b)), "one plain argument");
    // The editor's reading, then the panel's own of what it was given.
    let first = decoded(sent);
    assert!(!first.contains("&session=") && !first.contains("&windowId="));
    let second = first.replace("%25", "%").replace("%26", "&");
    assert_eq!(second, words);
}

#[test]
fn a_session_that_is_there_is_opened_by_its_id_alone() {
    assert_eq!(resuming(panel(), "0f3a-11").unwrap(), "vscode://anthropic.claude-code/open?session=0f3a-11");
    let mut without = panel().clone();
    without.resume = None;
    assert!(resuming(&without, "0f3a-11").unwrap_err().detail.contains("by its name"));
}

#[test]
fn the_way_says_what_is_missing() {
    let home = std::env::temp_dir().join(format!("companion-panel-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&home);
    let place = home.to_string_lossy().into_owned();
    let variable = |name: &str| ["LOCALAPPDATA", "USERPROFILE", "HOME"].contains(&name).then(|| place.clone());
    let vswhere = |_: &Path, _: &[String]| None;
    let folder = home.join("on-path");
    std::fs::create_dir_all(&folder).unwrap();
    let computer = Computer {
        variable: &variable,
        search_path: Some(folder.as_os_str()),
        windows: cfg!(windows),
        vswhere: &vswhere,
    };
    // A computer that has no VS Code where the table looks; one on Linux or macOS may hold it at its whole path.
    if cfg!(windows) {
        assert_eq!(way_on(&computer), Way::NoEditor);
        let code = home.join("Programs").join("Microsoft VS Code");
        std::fs::create_dir_all(&code).unwrap();
        std::fs::write(code.join("Code.exe"), b"").unwrap();
    } else {
        std::fs::write(folder.join("code"), b"").unwrap();
    }
    let (panel, editor) = ("Claude Code".to_owned(), "Visual Studio Code".to_owned());
    assert_eq!(way_on(&computer), Way::NoPanel { panel: panel.clone(), editor: editor.clone() });
    let extension = home.join(".vscode").join("extensions").join("anthropic.claude-code-2.1.358");
    std::fs::create_dir_all(&extension).unwrap();
    std::fs::write(extension.join("package.json"), b"{}").unwrap();
    assert_eq!(way_on(&computer), Way::Ready { panel, editor });
    std::fs::remove_dir_all(&home).unwrap();
}

#[test]
fn words_too_long_for_a_link_go_as_the_short_ones() {
    let long = "x".repeat(MAX_LINK);
    assert!(fitting(panel(), "short enough", Some("the short ones")).unwrap().ends_with("short%20enough"));
    assert!(fitting(panel(), &long, Some("the short ones")).unwrap().ends_with("the%20short%20ones"));
    assert!(fitting(panel(), &long, None).is_err() && fitting(panel(), &long, Some(&long)).is_err());
}

#[test]
fn only_a_whole_folder_that_is_here_is_opened_first() {
    let here = std::env::temp_dir();
    assert_eq!(folder_arguments(panel(), &here).unwrap(), [here.to_string_lossy()]);
    for wrong in [Path::new("--new-window"), Path::new("."), &here.join("no-such-folder-here")] {
        assert!(folder_arguments(panel(), wrong).is_err(), "{}", wrong.display());
    }
}

#[test]
fn every_row_hands_the_link_over_as_one_argument() {
    for editor in editors::editors() {
        let Some(panel) = &editor.session else { continue };
        assert_eq!(panel.args.iter().filter(|part| part.contains("{link}")).count(), 1, "{}", editor.id);
        assert!(panel.link.ends_with("prompt=") && panel.link.contains("://"), "{}", editor.id);
        assert!(panel.here().is_some(), "{}", editor.id);
        assert_eq!(panel.folder.iter().filter(|part| part.contains("{folder}")).count(), 1, "{}", editor.id);
    }
}
