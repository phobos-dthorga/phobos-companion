use super::*;
use std::env;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT: AtomicUsize = AtomicUsize::new(0);

fn scratch() -> PathBuf {
    let folder = env::temp_dir().join(format!(
        "companion-editors-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    ));
    fs::create_dir_all(&folder).unwrap();
    folder
}

fn touch(path: &Path) {
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, "").unwrap();
}

fn no_vswhere(_: &Path, _: &[String]) -> Option<String> {
    None
}

#[test]
fn the_table_reads_and_every_row_is_whole() {
    let ids: Vec<&str> = editors().iter().map(|e| e.id.as_str()).collect();
    assert_eq!(ids.first(), Some(&"vscode"), "VS Code is found first until one is chosen");
    assert_eq!(ids.last(), Some(&"system"), "the system's own choice is the last resort");
    let mut seen = std::collections::BTreeSet::new();
    for editor in editors() {
        assert!(seen.insert(editor.id.clone()), "{} is listed twice", editor.id);
        assert!(!editor.label.is_empty());
        if editor.system {
            assert!(editor.args.is_empty());
            continue;
        }
        assert!(editor.args.iter().any(|a| a.contains("{file}")), "{} never names the file", editor.id);
        assert_eq!(
            editor.goes_to_line,
            editor.args.iter().any(|a| a.contains("{line}")),
            "{} says it goes to the line only when its arguments name it",
            editor.id
        );
        assert!(editor.windows.is_some() || editor.linux.is_some() || editor.macos.is_some());
    }
    assert!(
        !text_kinds()
            .iter()
            .any(|k| ["exe", "bat", "cmd", "ps1", "js", "vbs", "py", "lua", "sh"].contains(&k.as_str()))
    );
}

#[test]
fn variables_are_put_in_and_a_missing_one_finds_nothing() {
    let variable = |name: &str| (name == "LOCALAPPDATA").then(|| r"C:\Users\Someone\AppData\Local".to_owned());
    assert_eq!(
        expand(r"%LOCALAPPDATA%\Programs\Code.exe", &variable).as_deref(),
        Some(r"C:\Users\Someone\AppData\Local\Programs\Code.exe")
    );
    assert_eq!(expand(r"%ProgramFiles%\Code.exe", &variable), None);
    assert_eq!(expand("/usr/bin/code", &variable).as_deref(), Some("/usr/bin/code"));
    assert_eq!(expand("%unclosed", &variable), None);
}

#[test]
fn the_arguments_put_the_place_in_each_as_one_argument() {
    let template = vec!["--reuse-window".to_owned(), "--goto".to_owned(), "{file}:{line}:{column}".to_owned()];
    let file = Path::new("/home/someone/mods/A file -n.cs");
    assert_eq!(
        arguments(&template, file, 42, 5),
        vec!["--reuse-window", "--goto", "/home/someone/mods/A file -n.cs:42:5"]
    );
    let notepad = vec!["-n{line}".to_owned(), "-c{column}".to_owned(), "{file}".to_owned()];
    assert_eq!(arguments(&notepad, file, 7, 1), vec!["-n7", "-c1", "/home/someone/mods/A file -n.cs"]);
}

#[test]
fn a_resolved_windows_path_is_written_plainly() {
    assert_eq!(plain(PathBuf::from(r"\\?\C:\mods\a.cs")), PathBuf::from(r"C:\mods\a.cs"));
    assert_eq!(plain(PathBuf::from(r"\\?\UNC\server\share\a.cs")), PathBuf::from(r"\\server\share\a.cs"));
    assert_eq!(plain(PathBuf::from("/mods/a.cs")), PathBuf::from("/mods/a.cs"));
}

#[test]
fn only_a_file_inside_the_repository_is_opened() {
    let folder = scratch();
    let root = folder.join("mods");
    touch(&root.join("src").join("Thing.cs"));
    touch(&folder.join("secret.txt"));
    fs::create_dir_all(root.join("empty")).unwrap();
    let found = inside(&root, "src/Thing.cs").unwrap();
    assert!(found.ends_with(Path::new("src").join("Thing.cs")));
    assert!(!found.to_string_lossy().starts_with(r"\\?\"));
    for refused in
        ["../secret.txt", "/etc/passwd", "C:/Windows/win.ini", "src\\Thing.cs", "-n.cs", "", "src/../../secret.txt"]
    {
        assert!(inside(&root, refused).is_err(), "{refused} should be refused");
    }
    assert!(inside(&root, "src/Gone.cs").is_err(), "a file not on this computer is not opened");
    assert!(inside(&root, "empty").is_err(), "a folder is not a file");
    fs::remove_dir_all(&folder).unwrap();
}

#[cfg(unix)]
#[test]
fn a_link_leading_outside_the_repository_is_refused() {
    let folder = scratch();
    let root = folder.join("mods");
    fs::create_dir_all(&root).unwrap();
    touch(&folder.join("secret.txt"));
    std::os::unix::fs::symlink(folder.join("secret.txt"), root.join("link.txt")).unwrap();
    assert!(inside(&root, "link.txt").is_err());
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn a_whole_path_is_found_first_and_a_version_folder_newest_first() {
    let folder = scratch();
    touch(&folder.join("JetBrains Rider 2025.3").join("bin").join("rider64.exe"));
    touch(&folder.join("JetBrains Rider 2026.2").join("bin").join("rider64.exe"));
    let base = folder.to_string_lossy().into_owned();
    let variable = move |name: &str| (name == "BASE").then(|| base.clone());
    let finding = Finding {
        programs: vec!["%MISSING%/x.exe".to_owned(), "%BASE%/JetBrains Rider */bin/rider64.exe".to_owned()],
        path: Vec::new(),
        vswhere: None,
    };
    let computer = Computer { variable: &variable, search_path: None, windows: true, vswhere: &no_vswhere };
    let found = find(&finding, &computer).unwrap();
    assert!(found.to_string_lossy().contains("2026.2"), "{}", found.display());
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn on_windows_a_launcher_on_the_search_path_leads_to_its_program_and_never_starts_itself() {
    let folder = scratch();
    let install = folder.join("Microsoft VS Code");
    touch(&install.join("bin").join("code.cmd"));
    let variable = |_: &str| None;
    let search = env::join_paths([install.join("bin")]).unwrap();
    let launcher_only = Finding {
        programs: Vec::new(),
        path: vec![OnPath { name: "code.cmd".to_owned(), program: None }],
        vswhere: None,
    };
    let computer = Computer { variable: &variable, search_path: Some(&search), windows: true, vswhere: &no_vswhere };
    assert_eq!(find(&launcher_only, &computer), None, "a .cmd is never started on Windows");
    let followed = Finding {
        programs: Vec::new(),
        path: vec![OnPath { name: "code.cmd".to_owned(), program: Some(r"..\Code.exe".to_owned()) }],
        vswhere: None,
    };
    assert_eq!(find(&followed, &computer), None, "the program it names is not there yet");
    touch(&install.join("Code.exe"));
    assert_eq!(find(&followed, &computer), Some(install.join("Code.exe")));
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn visual_studio_is_found_by_its_own_finder() {
    let folder = scratch();
    let finder = folder.join("vswhere.exe");
    let devenv = folder.join("Common7").join("IDE").join("devenv.exe");
    touch(&finder);
    touch(&devenv);
    let base = folder.to_string_lossy().into_owned();
    let variable = move |name: &str| (name == "BASE").then(|| base.clone());
    let answer = format!("\r\n{}\r\n", devenv.display());
    let vswhere = move |program: &Path, args: &[String]| {
        assert!(program.ends_with("vswhere.exe"));
        assert!(args.contains(&"productPath".to_owned()));
        Some(answer.clone())
    };
    let finding = Finding {
        programs: Vec::new(),
        path: Vec::new(),
        vswhere: Some(VsWhere {
            program: "%BASE%/vswhere.exe".to_owned(),
            args: vec!["-latest".to_owned(), "-property".to_owned(), "productPath".to_owned()],
        }),
    };
    let computer = Computer { variable: &variable, search_path: None, windows: true, vswhere: &vswhere };
    assert_eq!(find(&finding, &computer), Some(devenv));
    fs::remove_dir_all(&folder).unwrap();
}

// Windows only: there every row's whole paths start from a variable, so a stand-in with none finds nothing whatever is installed.
#[cfg(windows)]
#[test]
fn the_choice_is_used_when_here_and_the_first_found_otherwise() {
    let variable = |_: &str| None;
    let nothing = Computer { variable: &variable, search_path: None, windows: cfg!(windows), vswhere: &no_vswhere };
    // With no editor on this stand-in computer, the system's own choice is what is used, chosen or not.
    let status = status_on(Some("vscode".to_owned()), &nothing);
    assert_eq!(status.chosen.as_deref(), Some("vscode"));
    assert_eq!(status.in_use.as_deref(), Some("system"));
    assert!(status.editors.iter().any(|row| row.id == "vscode" && row.found.is_none()));
    let (editor, _) = in_use(Some("vscode"), &nothing).unwrap();
    assert_eq!(editor.id, "system");
}

#[test]
fn the_choice_is_kept_whole_and_an_unknown_one_refused() {
    let folder = scratch();
    assert_eq!(chosen(&folder), None);
    choose(&folder, Some("rider")).unwrap();
    assert_eq!(chosen(&folder).as_deref(), Some("rider"));
    assert!(choose(&folder, Some("../evil")).is_err());
    assert_eq!(chosen(&folder).as_deref(), Some("rider"), "a refused choice changes nothing");
    choose(&folder, None).unwrap();
    assert_eq!(chosen(&folder), None);
    fs::remove_dir_all(&folder).unwrap();
}

#[test]
fn the_system_opens_only_text() {
    assert!(system_may_open(Path::new("/mods/Defs/Things.XML")));
    assert!(system_may_open(Path::new("/mods/src/Thing.cs")));
    for refused in ["/mods/run.bat", "/mods/tool.exe", "/mods/script.ps1", "/mods/a.js", "/mods/README"] {
        assert!(!system_may_open(Path::new(refused)), "{refused}");
    }
}

#[test]
fn a_line_from_nought_is_refused_before_anything_is_read() {
    let folder = scratch();
    assert!(open(&folder, "any", "any", "a.cs", 0, 1).is_err());
    assert!(open(&folder, "any", "any", "a.cs", 1, MAX_COLUMN + 1).is_err());
    fs::remove_dir_all(&folder).unwrap();
}
