//! The Publish page's host (0.69.0): names, arguments and refusals only. Nothing here runs the uploader or reaches Steam.
use super::*;
use serde_json::json;

#[test]
fn mods_and_items_have_the_kits_shape() {
    assert!(mod_name("PhobosFramework"));
    assert!(mod_name("my_mod.v2-b"));
    assert!(!mod_name(""));
    assert!(!mod_name("--create"));
    assert!(!mod_name("two words"));
    assert!(!mod_name(&"a".repeat(MAX_MOD_NAME + 1)));
    assert!(item_number("3900000001"));
    assert!(!item_number("0123"));
    assert!(!item_number("12a"));
    assert!(!item_number(""));
}

#[test]
fn readings_and_the_page_are_asked_as_arguments_of_their_own() {
    let root = Path::new("repo");
    assert_eq!(status_arguments(root), ["steam-publish", "status", "--root", "repo", "--no-redact", "--json"]);
    assert_eq!(
        show_arguments(root, "Base"),
        ["steam-publish", "show", "--root", "repo", "Base", "--no-redact", "--json"]
    );
    assert_eq!(page_arguments(root, "Base", None), ["steam-publish", "page", "--root", "repo", "Base", "--json"]);
    assert_eq!(
        page_arguments(root, "Base", Some("--check")),
        ["steam-publish", "page", "--root", "repo", "Base", "--check", "--stdin", "--json"]
    );
    assert_eq!(
        save_arguments(root, "Base", Some("0123456789abcdef")).unwrap(),
        [
            "steam-publish",
            "page",
            "--root",
            "repo",
            "Base",
            "--write",
            "--stdin",
            "--json",
            "--expect",
            "0123456789abcdef"
        ]
    );
    assert!(!save_arguments(root, "Base", None).unwrap().contains(&"--expect".to_owned()));
    assert!(save_arguments(root, "Base", Some("--force")).is_err());
    assert_eq!(
        notes_arguments(root, "Base"),
        ["steam-publish", "notes", "--root", "repo", "Base", "--write", "--json"]
    );
    assert_eq!(
        prepare_arguments(root, "Base", true),
        ["steam-publish", "prepare", "--root", "repo", "Base", "--build", "--json"]
    );
    assert_eq!(
        pull_arguments(root),
        ["steam-publish", "pull", "--root", "repo", "--visibility", "--changelog", "--write", "--json"]
    );
}

#[test]
fn an_upload_is_private_unless_the_owner_made_it_public_and_steamcmd_gets_its_own_window() {
    let root = Path::new("repo");
    let create = upload_arguments(root, "Base", "create", "steam", false).unwrap();
    assert_eq!(
        create,
        ["steam-publish", "upload", "--root", "repo", "Base", "--create", "--via", "steam", "--no-redact", "--json"]
    );
    assert!(!create.iter().any(|a| a.contains("public")));
    let public = upload_arguments(root, "Base", "public", "steamcmd", false).unwrap();
    assert_eq!(
        public,
        [
            "steam-publish",
            "upload",
            "--root",
            "repo",
            "Base",
            "--update",
            "--visibility",
            "public",
            "--confirm-public",
            "--via",
            "steamcmd",
            "--new-console",
            "--no-redact",
            "--json"
        ]
    );
    assert!(upload_arguments(root, "Base", "delete", "steam", false).is_err());
    assert!(upload_arguments(root, "Base", "create", "carrier", false).is_err());
    let checks = BatchChecks { installed: true, verdicts: false };
    assert_eq!(
        batch_plan_arguments(root, &["Base".to_owned(), "Content".to_owned()], false, checks),
        [
            "steam-publish",
            "batch-plan",
            "--root",
            "repo",
            "Base",
            "Content",
            "--acknowledge-hold",
            "--check-installed",
            "--no-check-verdicts",
            "--no-redact",
            "--json"
        ]
    );
    let run = batch_run_arguments(root, &["Base".to_owned()], true, checks, "steamcmd", "abc123").unwrap();
    assert_eq!(
        run,
        [
            "steam-publish",
            "batch-run",
            "--root",
            "repo",
            "Base",
            "--acknowledge-hold",
            "--public",
            "--check-installed",
            "--no-check-verdicts",
            "--expect",
            "abc123",
            "--via",
            "steamcmd",
            "--new-console",
            "--no-redact",
            "--json"
        ]
    );
    assert!(batch_run_arguments(root, &[], false, checks, "carrier", "abc").is_err());
}

#[test]
fn a_yes_past_a_hold_goes_along_for_a_private_upload_and_never_for_making_it_public() {
    let root = Path::new("repo");
    let says = |arguments: Vec<String>| arguments.iter().any(|a| a == "--acknowledge-hold");
    assert!(says(upload_arguments(root, "Base", "create", "steam", true).unwrap()));
    assert!(says(upload_arguments(root, "Base", "update", "steam", true).unwrap()));
    assert!(!says(upload_arguments(root, "Base", "public", "steam", true).unwrap()));
    assert!(!says(upload_arguments(root, "Base", "create", "steam", false).unwrap()));
}

#[test]
fn a_page_goes_alone_only_with_the_fingerprint_the_card_showed() {
    let root = Path::new("repo");
    let page = "0123456789abcdef";
    assert_eq!(
        send_page_arguments(root, "Base", "steam", page, false).unwrap(),
        [
            "steam-publish",
            "send-page",
            "--root",
            "repo",
            "Base",
            "--expect",
            page,
            "--via",
            "steam",
            "--no-redact",
            "--json"
        ]
    );
    let held = send_page_arguments(root, "Base", "steamcmd", page, true).unwrap();
    assert!(held.iter().any(|a| a == "--acknowledge-hold") && held.iter().any(|a| a == "--new-console"));
    for odd in ["", "f00d", "0123456789ABCDEF", "--force"] {
        assert!(send_page_arguments(root, "Base", "steam", odd, false).is_err(), "{odd}");
    }
    assert!(send_page_arguments(root, "Base", "carrier", page, false).is_err());
}

#[test]
fn a_page_alone_waits_only_when_the_kit_says_so() {
    assert!(page_waits(&json!({"mod": "Base", "page": {"waiting": true}})));
    assert!(!page_waits(&json!({"mod": "Base", "page": {"waiting": false}})));
    assert!(!page_waits(&json!({"mod": "Base"})));
}

#[test]
fn a_card_names_its_item_and_its_required_items() {
    let show = json!({"itemId": "3900000001", "requiredItems": [
        {"name": "Base", "itemId": "3900000002"}, {"name": "Later", "itemId": null}, {"name": "Odd", "itemId": "-1"}]});
    assert_eq!(items_named(&show), ["3900000001", "3900000002"]);
    assert!(items_named(&json!({})).is_empty());
}

#[test]
fn a_page_names_only_plain_picture_files_inside_its_repository() {
    let data = json!({"pictures": [
        {"address": "https://x/a.png", "path": "workshop/M/images/a.png"},
        {"address": "https://y/b.png", "path": null},
        {"address": "https://x/c.png", "path": "../outside.png"},
        {"address": "https://x/d.png", "path": "/etc/d.png"},
        {"address": "https://x/e.png", "path": "C:/e.png"},
        {"address": "https://x/g.png", "path": "workshop\\..\\g.png"},
        {"address": "https://x/f.png", "path": ""}
    ]});
    assert_eq!(pictures_named(&data), vec!["workshop/M/images/a.png".to_owned()]);
    assert!(pictures_named(&json!({})).is_empty());
}

#[test]
fn a_picture_no_reading_named_is_never_handed_over() {
    assert!(page_picture("nogame", "norepo", "M", "workshop/M/images/a.png").is_err());
}

#[test]
fn the_uploads_setting_starts_on_and_keeps_the_owners_choice() {
    let folder = std::env::temp_dir().join(format!("companion-publishing-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&folder);
    assert!(uploads_on(&folder));
    assert!(!choose_uploads(&folder, false).unwrap());
    assert!(!uploads_on(&folder));
    assert!(choose_uploads(&folder, true).unwrap());
    let _ = std::fs::remove_dir_all(&folder);
}

#[test]
fn the_batch_checks_start_installed_on_and_verdicts_off_and_keep_the_uploads_setting() {
    let folder = std::env::temp_dir().join(format!("companion-publishing-batch-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&folder);
    assert_eq!(batch_checks(&folder), BatchChecks { installed: true, verdicts: false });
    choose_uploads(&folder, false).unwrap();
    let chosen = choose_batch_checks(&folder, BatchChecks { installed: false, verdicts: true }).unwrap();
    assert_eq!(chosen, BatchChecks { installed: false, verdicts: true });
    assert!(!uploads_on(&folder));
    choose_uploads(&folder, true).unwrap();
    assert_eq!(batch_checks(&folder), BatchChecks { installed: false, verdicts: true });
    let _ = std::fs::remove_dir_all(&folder);
}

#[test]
fn a_yes_is_only_for_the_plan_shown() {
    let plan = json!({"fingerprint": "f00d", "mods": [
        {"mod": "Base", "chosen": true}, {"mod": "Content", "chosen": true}, {"mod": "Other", "chosen": false}]});
    let shown = shown_of(&plan, false).unwrap();
    assert_eq!(shown.fingerprint, "f00d");
    assert!(yes_is_for(&shown, &["Content".to_owned(), "Base".to_owned()], false));
    assert!(!yes_is_for(&shown, &["Base".to_owned()], false));
    assert!(!yes_is_for(&shown, &["Base".to_owned(), "Content".to_owned()], true));
    assert!(!yes_is_for(&shown, &["Base".to_owned(), "Content".to_owned(), "Other".to_owned()], false));
    assert!(shown_of(&json!({"mods": []}), false).is_none());
}

#[test]
fn an_upload_is_refused_while_the_setting_is_off_before_the_kit_is_asked() {
    let folder = std::env::temp_dir().join(format!("companion-publishing-off-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&folder);
    choose_uploads(&folder, false).unwrap();
    let refused = may_upload(&folder, "upload").unwrap_err();
    assert!(refused.detail.contains("switched off"), "{refused:?}");
    let refused = may_upload(&folder, "batch-run").unwrap_err();
    assert!(refused.detail.contains("switched off"), "{refused:?}");
    let refused = may_upload(&folder, "send-page").unwrap_err();
    assert!(refused.detail.contains("switched off"), "{refused:?}");
    let _ = std::fs::remove_dir_all(&folder);
}

#[test]
fn a_mod_the_last_reading_did_not_name_is_refused() {
    let root = PathBuf::from("somewhere");
    remember_mods(&root, &json!({"mods": [{"mod": "Base"}, {"mod": "--bad"}]}));
    let known = KNOWN_MODS.lock().unwrap().clone();
    assert!(known.contains(&(root.clone(), "Base".to_owned())));
    assert!(!known.iter().any(|(_, m)| m == "--bad"));
}

#[test]
fn asking_steam_and_starting_over_have_arguments_of_their_own() {
    let root = Path::new("repo");
    assert_eq!(
        on_steam_arguments(root, true),
        ["steam-publish", "on-steam", "--root", "repo", "--client", "--no-redact", "--json"]
    );
    assert_eq!(
        on_steam_arguments(root, false),
        ["steam-publish", "on-steam", "--root", "repo", "--no-redact", "--json"]
    );
    assert_eq!(
        start_over_arguments(root, &["Base".to_owned(), "Content".to_owned()]),
        ["steam-publish", "start-over", "--root", "repo", "Base", "Content", "--apply", "--no-redact", "--json"]
    );
}

#[test]
fn only_a_client_answer_names_an_item_gone() {
    let client = json!({"via": "client", "items": {
        "Base": {"state": "gone"}, "Content": {"state": "live"}, "--all-gone": {"state": "gone"}}});
    assert_eq!(gone_in(&client), ["Base"]);
    let public = json!({"via": "public", "items": {"Base": {"state": "hidden"}}});
    assert!(gone_in(&public).is_empty());
    assert!(gone_in(&json!({"via": "public", "items": {"Base": {"state": "gone"}}})).is_empty());
}

#[test]
fn start_over_takes_only_mods_the_client_named_gone_in_this_run() {
    let root = PathBuf::from("gone-somewhere");
    let base = vec!["Base".to_owned()];
    assert!(named_gone(&root, &base).unwrap_err().detail.contains("check Steam as you first"));
    GONE_NAMED.lock().unwrap().insert((root.clone(), "Base".to_owned()));
    assert!(named_gone(&root, &base).is_ok());
    assert!(named_gone(&root, &["Base".to_owned(), "Content".to_owned()]).is_err());
    assert!(named_gone(&root, &["Base".to_owned(), "Base".to_owned()]).is_err());
    assert!(named_gone(&root, &[]).is_err());
    assert!(named_gone(Path::new("elsewhere"), &base).is_err());
}

#[test]
fn the_batch_logs_folder_is_found_as_the_kit_finds_it() {
    let named = |pairs: &'static [(&'static str, &'static str)]| {
        move |name: &str| pairs.iter().find(|(key, _)| *key == name).map(|(_, value)| (*value).to_owned())
    };
    assert_eq!(
        batch_logs_folder(named(&[("PHOBOS_BATCH_LOGS", "L"), ("LOCALAPPDATA", "A")])),
        Some(PathBuf::from("L"))
    );
    assert_eq!(
        batch_logs_folder(named(&[("LOCALAPPDATA", "A")])),
        Some(PathBuf::from("A").join("phobos-modkit").join("batch-runs"))
    );
    assert_eq!(
        batch_logs_folder(named(&[("XDG_DATA_HOME", "X")])),
        Some(PathBuf::from("X").join("phobos-modkit").join("batch-runs"))
    );
    assert_eq!(batch_logs_folder(named(&[])), None);
}

#[test]
fn the_pictures_tab_asks_the_kit_for_one_card_list() {
    let root = Path::new("repo");
    let list = "workshop/Base/cards.json";
    assert_eq!(
        pictures::check_arguments(root, list),
        ["workshop-cards", "check", "--root", "repo", "--list", list, "--no-redact", "--json"]
    );
    assert_eq!(
        pictures::draw_arguments(root, list),
        ["workshop-cards", "draw", "--root", "repo", "--list", list, "--preview", "--no-redact", "--json"]
    );
    assert_eq!(
        pictures::accept_arguments(root, list, &["header".to_owned(), "facts".to_owned()]),
        [
            "workshop-cards",
            "accept",
            "--root",
            "repo",
            "--list",
            list,
            "--card",
            "header",
            "--card",
            "facts",
            "--no-redact",
            "--json"
        ]
    );
}

#[test]
fn a_card_list_and_a_card_name_have_the_kits_shape() {
    assert!(pictures::plain_list("workshop/Base/cards.json"));
    assert!(!pictures::plain_list("../cards.json"));
    assert!(!pictures::plain_list("C:/cards.json"));
    assert!(!pictures::plain_list("workshop\\Base\\cards.json"));
    assert!(!pictures::plain_list("workshop/Base/page.bbcode"));
    assert!(pictures::card_name("radio-facts"));
    assert!(!pictures::card_name("--list"));
    assert!(!pictures::card_name("two words"));
}

#[test]
fn the_pictures_a_check_names_are_the_only_ones_shown() {
    let root = Path::new("repo");
    let data = json!({"lists": [{"cards": [
        {"card": "a", "file": "workshop/Base/images/a.png", "preview": "K:/cache/a.png"},
        {"card": "b", "file": "../outside.png", "preview": null},
    ]}]});
    assert_eq!(
        pictures::files_named(root, &data),
        [root.join("workshop/Base/images/a.png"), PathBuf::from("K:/cache/a.png")]
    );
}

#[test]
fn the_text_under_each_picture_is_written_by_the_kit() {
    let root = Path::new("repo");
    let list = "workshop/Base/cards.json";
    assert_eq!(
        pictures::write_text_arguments(root, list, &["facts".to_owned()]),
        ["workshop-cards", "write-text", "--root", "repo", "--list", list, "--card", "facts", "--no-redact", "--json"]
    );
    assert_eq!(
        pictures::write_text_arguments(root, list, &[]),
        ["workshop-cards", "write-text", "--root", "repo", "--list", list, "--no-redact", "--json"]
    );
}

#[test]
fn the_card_form_saves_and_offers_through_the_kit() {
    let root = Path::new("repo");
    let list = "workshop/Base/cards.json";
    assert_eq!(
        pictures::save_arguments(root, list),
        ["workshop-cards", "save", "--root", "repo", "--list", list, "--stdin", "--no-redact", "--json"]
    );
    assert_eq!(
        pictures::pictures_arguments(root, list),
        ["workshop-cards", "pictures", "--root", "repo", "--list", list, "--no-redact", "--json"]
    );
    let (data, files) = pictures::with_whole(
        root,
        json!({"pictures": [{"path": "mods/Base/Textures/a.png"}, {"path": "../outside.png"}]}),
    );
    assert_eq!(files, [root.join("mods/Base/Textures/a.png")]);
    assert_eq!(data["pictures"][1]["whole"], json!(null));
}

#[test]
fn the_night_queue_asks_the_kit_and_sends_only_gaps_the_reading_named() {
    let root = Path::new("repo");
    let list = "workshop/Base/cards.json";
    assert_eq!(
        pictures::gaps_arguments(root, list),
        ["workshop-cards", "gaps", "--root", "repo", "--list", list, "--no-redact", "--json"]
    );
    assert_eq!(
        pictures::request_arguments(root, list),
        ["workshop-cards", "request", "--root", "repo", "--list", list, "--stdin", "--no-redact", "--json"]
    );
    assert_eq!(
        pictures::fill_arguments(root, list),
        ["workshop-cards", "fill", "--root", "repo", "--list", list, "--no-redact", "--json"]
    );
    let gaps = pictures::gap_keys(&json!({"tiles": [
        {"card": "grid", "label": "Coast station", "state": "gap"},
        {"card": "grid", "label": "Mulch", "state": "waiting"},
        {"card": "grid", "label": "Chart", "state": "declined"},
        {"card": "grid", "label": "Towns", "state": "tried"},
        {"card": "--list", "label": "Odd", "state": "gap"}]}));
    assert_eq!(gaps.len(), 2, "a gap and a declined tile may be sent; waiting, tried and odd cards never");
    let tile = |label: &str, subject: &str| pictures::NightTile {
        card: "grid".to_owned(),
        label: label.to_owned(),
        subject: subject.to_owned(),
    };
    assert!(pictures::sendable(&[tile("Coast station", "a small white hut")], &gaps).is_ok());
    assert!(pictures::sendable(&[], &gaps).is_err());
    assert!(pictures::sendable(&[tile("Mulch", "a heap of wood chips")], &gaps).is_err());
    assert!(pictures::sendable(&[tile("Coast station", "a hut"), tile("Coast station", "a hut")], &gaps).is_err());
    assert!(pictures::sendable(&[tile("Coast station", " ")], &gaps).is_err());
    assert!(pictures::sendable(&[tile("Coast station", &"x".repeat(301))], &gaps).is_err());
}

#[test]
fn a_tiles_tries_are_named_only_inside_the_repository() {
    let root = std::env::temp_dir().join("companion-tries-test");
    std::fs::create_dir_all(root.join("art")).unwrap();
    std::fs::write(root.join("art/n1-a-11.png"), b"x").unwrap();
    let (gaps, files) = pictures::with_tries(
        &root,
        json!({"tiles": [{"tryFiles": ["art/n1-a-11.png", "../outside.png", "art/missing.png", "C:/x.png"]}]}),
    );
    assert_eq!(files, [root.join("art/n1-a-11.png")]);
    assert_eq!(gaps["tiles"][0]["tryWhole"].as_array().unwrap().len(), 1);
    let _ = std::fs::remove_dir_all(&root);
}

#[test]
fn a_pages_files_are_the_page_and_the_card_list_beside_it_where_there_is_one() {
    let root = std::env::temp_dir().join(format!("companion-page-files-{}", std::process::id()));
    std::fs::create_dir_all(root.join("workshop/Base")).unwrap();
    std::fs::write(root.join("workshop/Base/cards.json"), "{}").unwrap();
    let files = |path: &str| page_files(&root, &json!({"path": path}));
    assert_eq!(files("workshop/Base/page.bbcode"), ["workshop/Base/page.bbcode", "workshop/Base/cards.json"]);
    assert_eq!(files("workshop/Other/page.bbcode"), ["workshop/Other/page.bbcode"]);
    assert!(files("../elsewhere.bbcode").is_empty() && page_files(&root, &json!({})).is_empty());
    std::fs::remove_dir_all(&root).unwrap();
}
