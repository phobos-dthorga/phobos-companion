use super::*;

/// The page is one for the whole program, so what touches it is one test.
#[test]
fn an_open_page_is_served_its_own_files_only_with_the_locks_on_every_answer() {
    let ask = |method: Method, address: &str| {
        answer(&Request::builder().method(method).uri(address).body(Vec::new()).unwrap())
    };
    let files = BTreeMap::from([("index.html".to_owned(), b"<p>".to_vec()), ("a/b.js".to_owned(), b"1".to_vec())]);
    let name = serve("org.example.sizes", "1.0.0", files);
    assert_eq!(name.len(), 32);
    let first = ask(Method::GET, &address(&name, "index.html"));
    assert_eq!(first.status(), StatusCode::OK);
    assert_eq!(ask(Method::GET, &address(&name, "a/b.js")).body().as_ref(), b"1");
    for served in companion_core::plugin_file::DOOR_FILES {
        assert!(!ask(Method::GET, &address(&name, served)).body().is_empty(), "{served}");
    }
    for (method, asked) in [
        (Method::GET, address(&name, "missing.js")),
        (Method::GET, address(&name, "../index.html")),
        (Method::GET, address("0", "index.html")),
        (Method::POST, address(&name, "index.html")),
    ] {
        let refused = ask(method, &asked);
        assert_eq!(refused.status(), StatusCode::NOT_FOUND, "{asked}");
        // Even an answer that says no is a document in the frame, so it is held like any other.
        let policy = refused.headers()[header::CONTENT_SECURITY_POLICY].to_str().unwrap();
        assert!(policy.contains("default-src 'none'") && policy.ends_with("sandbox allow-scripts"), "{policy}");
    }
    // At most so many of its reports at once, and each gives its place back.
    let open = opened(&name).unwrap();
    let asking: Vec<_> = (0..ASKING_AT_ONCE).map(|_| Asking::begin(&open).unwrap()).collect();
    assert!(Asking::begin(&open).is_none());
    drop(asking);
    assert!(Asking::begin(&open).is_some());
    // Opening another closes it, and closing the old one then leaves the new one be.
    let second = serve("org.example.other", "1.0.0", BTreeMap::from([("index.html".to_owned(), b"2".to_vec())]));
    assert!(opened(&name).is_none() && close(&name).is_none());
    assert_eq!(close(&second).unwrap().plugin, "org.example.other");
    assert_eq!(ask(Method::GET, &address(&second, "index.html")).status(), StatusCode::NOT_FOUND);
}

#[test]
fn the_window_lets_in_no_frame_but_a_plugins_and_never_goes_online_itself() {
    let config: serde_json::Value = serde_json::from_str(include_str!("../../tauri.conf.json")).unwrap();
    let policy = config["app"]["security"]["csp"].as_str().unwrap();
    assert!(policy.contains(&format!("frame-src http://{SCHEME}.localhost;")), "{policy}");
    let arguments = config["app"]["windows"][0]["additionalBrowserArgs"].as_str().unwrap();
    assert!(
        arguments.contains("--host-resolver-rules=\"MAP * ~NOTFOUND\"")
            && arguments.contains("disable_non_proxied_udp")
    );
    // Linux has the same rules (0.255.0), but for how its engine writes the address of a plugin's page. What holds the window off the
    // network there is `by_the_clock::offline`, which `tests/frame_trial.rs` attacks.
    let linux: serde_json::Value = serde_json::from_str(include_str!("../../tauri.linux.conf.json")).unwrap();
    assert_eq!(
        linux["app"]["security"]["csp"].as_str().unwrap(),
        policy.replace(&format!("http://{SCHEME}.localhost"), &format!("{SCHEME}://localhost"))
    );
}
