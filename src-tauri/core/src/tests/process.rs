use super::*;

#[test]
fn a_program_started_from_an_appimage_gets_what_was_there_before_it() {
    let place = "/tmp/.mount_DthorgAbC";
    let given = [
        ("PATH", "/tmp/.mount_DthorgAbC/usr/bin:/usr/local/bin:/usr/bin"),
        ("XDG_DATA_DIRS", "/tmp/.mount_DthorgAbC/usr/share:/usr/share::/usr/local/share"),
        ("GTK_PATH", "/tmp/.mount_DthorgAbC//usr/lib/gtk-3.0"),
        ("LD_LIBRARY_PATH", "/tmp/.mount_DthorgAbC/usr/lib"),
        ("GDK_BACKEND", "x11"),
        ("APPIMAGE", "/home/a b/DthorgaCompanion_x86_64.AppImage"),
        ("APPDIR", "/tmp/.mount_DthorgAbC"),
        ("HOME", "/home/a b"),
        ("OTHER", "/tmp/.mount_DthorgAbCdef/kept"),
    ];
    let given = given.map(|(name, value)| (OsString::from(name), OsString::from(value)));
    let changed = without_appimage(given, place);
    let of = |name: &str| changed.iter().find(|(one, _)| one == name).map(|(_, value)| value.clone());
    assert_eq!(of("PATH"), Some(Some("/usr/local/bin:/usr/bin".into())));
    assert_eq!(of("XDG_DATA_DIRS"), Some(Some("/usr/share:/usr/local/share".into())));
    for gone in ["GTK_PATH", "LD_LIBRARY_PATH", "GDK_BACKEND", "APPIMAGE", "APPDIR"] {
        assert_eq!(of(gone), Some(None), "{gone}");
    }
    assert_eq!(of("HOME"), None, "nothing of the person's own is touched");
    assert_eq!(of("OTHER"), Some(Some("/tmp/.mount_DthorgAbCdef/kept".into())), "another place that begins alike");
}

/// What a program started goes with it, and nobody else's: the group beside it, and one whose number begins alike, are left alone.
#[test]
fn ending_a_program_ends_its_own_group_alone() {
    let start = |own: bool| {
        let mut command = Command::new("sh");
        command.args(["-c", "sleep 60 & echo $!; wait"]).stdout(std::process::Stdio::piped());
        if own {
            own_group(&mut command);
        }
        let mut child = command.spawn().unwrap();
        let mut said = String::new();
        std::io::BufRead::read_line(&mut std::io::BufReader::new(child.stdout.take().unwrap()), &mut said).unwrap();
        (child, said.trim().to_owned())
    };
    let runs = |id: &str| {
        // A process that has ended but is not yet let go of stands as Z.
        std::fs::read_to_string(format!("/proc/{id}/stat")).is_ok_and(|stat| !stat.contains(") Z "))
    };
    let (mut ours, helper) = start(true);
    let (mut theirs, other) = start(true);
    end_tree(&mut ours);
    let until = std::time::Instant::now() + std::time::Duration::from_secs(10);
    while cfg!(target_os = "linux") && runs(&helper) && std::time::Instant::now() < until {
        std::thread::sleep(std::time::Duration::from_millis(20));
    }
    assert!(!runs(&helper), "what it started went with it");
    assert!(theirs.try_wait().unwrap().is_none(), "another program goes on");
    assert!(!cfg!(target_os = "linux") || runs(&other));
    end_tree(&mut theirs);
    for system in [0, 1, u32::MAX] {
        end_tree_of(system);
    }
}
