use super::*;
use std::env;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT: AtomicUsize = AtomicUsize::new(0);

fn scratch() -> PathBuf {
    let folder = env::temp_dir().join(format!(
        "companion-addons-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    ));
    fs::create_dir_all(&folder).unwrap();
    folder
}

fn write(path: &Path, text: &str) {
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, text).unwrap();
}

/// A runtime as the installer lays it out, carrying one add-on whose bytes are `body`.
fn runtime_with(folder: &Path, body: &[u8]) -> PathBuf {
    let runtime = folder.join("runtime");
    fs::create_dir_all(runtime.join(ADDONS_FOLDER)).unwrap();
    fs::write(runtime.join(ADDONS_FOLDER).join("made.vsix"), body).unwrap();
    let list = json!({"version": 1, "addons": [
        {"editor": "vscode", "label": "Visual Studio Code", "file": "made.vsix", "version": "1.198.0",
         "sha256": sha256(body), "bytes": body.len()},
        {"editor": "elsewhere", "label": "Bad", "file": "..\\outside.vsix", "version": "1", "sha256": "0", "bytes": 1}
    ]});
    fs::write(runtime.join(ADDONS_FOLDER).join(LIST), list.to_string()).unwrap();
    runtime
}

#[test]
fn the_editors_that_take_an_add_on_name_one_the_kit_builds() {
    let kinds: Vec<&str> =
        editors::editors().iter().filter_map(|e| e.addon.as_ref()).map(|a| a.kind.as_str()).collect();
    assert!(kinds.contains(&"vscode") && kinds.contains(&"visualstudio"));
    for kind in &kinds {
        assert!(["vscode", "visualstudio"].contains(kind), "{kind}: the kit's lsp runtime builds only these two");
    }
    for editor in editors::editors() {
        let Some(addon) = &editor.addon else { continue };
        for install in [&addon.windows, &addon.linux, &addon.macos].into_iter().flatten() {
            assert!(install.args.iter().any(|a| a.contains("{file}")), "{} never names the add-on's file", editor.id);
            for name in install.env.keys() {
                assert_eq!(
                    name, "ELECTRON_RUN_AS_NODE",
                    "{}: the one variable an editor's command line needs",
                    editor.id
                );
            }
        }
    }
}

#[test]
fn only_a_named_file_of_the_size_and_checksum_listed_is_handed_on() {
    let folder = scratch();
    let runtime = runtime_with(&folder, b"an add-on");
    let names: Vec<String> = carried(&runtime).into_iter().map(|a| a.file).collect();
    assert_eq!(names, ["made.vsix"], "a name that reaches another folder is left out");
    let (addon, file) = checked_file(&runtime, "vscode").unwrap();
    assert_eq!(addon.version, "1.198.0");
    assert!(file.ends_with("made.vsix"));
    fs::write(runtime.join(ADDONS_FOLDER).join("made.vsix"), b"an add-oN").unwrap();
    assert!(checked_file(&runtime, "vscode").is_err(), "a changed file is refused");
    assert!(checked_file(&runtime, "visualstudio").is_err(), "one not carried is refused");
    let _ = fs::remove_dir_all(folder);
}

#[test]
fn the_add_ons_are_told_once_and_only_when_the_runtime_carries_pygls() {
    let folder = scratch();
    let runtime = runtime_with(&folder, b"x");
    let data = folder.join("data");
    assert!(!tell(&runtime, &data, "0.151.0").unwrap(), "no pygls: nothing is said");
    fs::create_dir_all(runtime.join(SITE_FOLDER).join("pygls")).unwrap();
    write(&kit::own_python(&runtime), "");
    assert!(tell(&runtime, &data, "0.151.0").unwrap());
    assert!(!tell(&runtime, &data, "0.151.0").unwrap(), "written again only when it changes");
    let said = prefs::read_json(&data.join("editors").join(RUNTIME_FILE)).unwrap().unwrap();
    assert_eq!(said["version"], 1);
    assert!(said["kit"].as_str().unwrap().ends_with("kit"));
    assert!(tell(&runtime, &data, "0.152.0").unwrap(), "a new version says so");
    let _ = fs::remove_dir_all(folder);
}

#[test]
fn the_installer_is_planned_from_the_editors_folder() {
    let folder = scratch();
    let editor = folder.join("Code").join(if cfg!(windows) { "Code.exe" } else { "code" });
    write(&editor, "");
    write(&folder.join("Code").join("abc123").join("resources").join("app").join("out").join("cli.js"), "");
    let install = AddonInstall {
        program: None,
        env: [("ELECTRON_RUN_AS_NODE".to_owned(), "1".to_owned())].into(),
        beside: vec!["resources/app/out/cli.js".into(), "*/resources/app/out/cli.js".into()],
        args: vec!["{beside}".into(), "--install-extension".into(), "{file}".into(), "--force".into()],
        installed: None,
        waits: true,
    };
    let file = folder.join("my add-on.vsix");
    let (program, args) = plan(&install, &editor, &file, cfg!(windows)).unwrap();
    assert_eq!(program, editor);
    assert!(args[0].ends_with("cli.js") && args[0].contains("abc123"), "the newer layout's folder is found");
    assert_eq!(args[2], file.to_string_lossy(), "the file stays one argument, spaces and all");
    let elsewhere = AddonInstall { program: Some("VSIXInstaller.exe".into()), ..install.clone() };
    assert!(plan(&elsewhere, &editor, &file, cfg!(windows)).is_err(), "a program that isn't there is refused");
    let _ = fs::remove_dir_all(folder);
}

/// Visual Studio's installer refused `\\?\C:\...` ("Invalid URI", 27 Dec 2026), which is how Windows names the program's own folder.
#[test]
fn editors_are_given_paths_without_windows_own_mark() {
    let folder = scratch();
    let editor = folder.join("devenv.exe");
    write(&editor, "");
    write(&folder.join("VSIXInstaller.exe"), "");
    let install = AddonInstall {
        program: Some("VSIXInstaller.exe".into()),
        env: Default::default(),
        beside: vec![],
        args: vec!["{file}".into()],
        installed: None,
        waits: false,
    };
    let (_, args) = plan(&install, &editor, Path::new(r"\\?\C:\Companion\an add-on.vsix"), true).unwrap();
    assert_eq!(args, [r"C:\Companion\an add-on.vsix"]);
    let said = runtime_said(Path::new(r"\\?\C:\Companion\runtime"), "0.242.1");
    for key in ["python", "kit"] {
        assert!(said[key].as_str().unwrap().starts_with(r"C:\Companion\runtime"), "{key}: {}", said[key]);
    }
    let _ = fs::remove_dir_all(folder);
}

#[test]
fn on_windows_only_a_program_is_started() {
    let folder = scratch();
    let launcher = folder.join("code.cmd");
    write(&launcher, "");
    let install = AddonInstall {
        program: None,
        env: Default::default(),
        beside: vec![],
        args: vec!["--install-extension".into(), "{file}".into()],
        installed: None,
        waits: true,
    };
    assert!(plan(&install, &launcher, &folder.join("a.vsix"), true).is_err());
    let _ = fs::remove_dir_all(folder);
}

#[test]
fn the_newest_installed_copy_is_read_by_its_numbers() {
    let folder = scratch();
    for version in ["1.99.0", "1.198.0", "1.182.0"] {
        write(
            &folder.join(format!("phobosdthorga.dthorga-editor-link-{version}")).join("package.json"),
            &json!({"version": version}).to_string(),
        );
    }
    let variable = |name: &str| (name == "EXT").then(|| folder.to_string_lossy().into_owned());
    let vswhere = |_: &Path, _: &[String]| None;
    let computer = Computer { variable: &variable, search_path: None, windows: cfg!(windows), vswhere: &vswhere };
    let pattern = format!(
        "%EXT%{}phobosdthorga.dthorga-editor-link-*{}package.json",
        std::path::MAIN_SEPARATOR,
        std::path::MAIN_SEPARATOR
    );
    assert_eq!(installed_version(&pattern, &computer).as_deref(), Some("1.198.0"));
    let _ = fs::remove_dir_all(folder);
}
