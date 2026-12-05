use super::*;

fn request(at: &str, seq: u64) -> OpenRequest {
    OpenRequest { at: at.to_owned(), seq, address: "dthorga://codemap/sample".to_owned() }
}

#[test]
fn only_a_request_new_since_the_last_is_acted_on() {
    let last = Some(("2026-12-05T10:00:03Z".to_owned(), 18));
    assert_eq!(
        new_request(&last, Some(request("2026-12-05T10:00:03Z", 18))),
        None,
        "the same request is not acted on twice"
    );
    assert!(new_request(&last, Some(request("2026-12-05T10:00:09Z", 19))).is_some());
    // A server started again counts from the start, so a new time with an old number is still new.
    assert!(new_request(&last, Some(request("2026-12-05T11:00:00Z", 1))).is_some());
    assert!(new_request(&None, Some(request("2026-12-05T10:00:03Z", 18))).is_some());
    assert_eq!(new_request(&last, None), None);
}

#[test]
fn the_window_is_told_in_the_shape_it_reads() {
    let news = serde_json::to_value(News::Open { address: "dthorga://codemap/sample".to_owned() }).unwrap();
    assert_eq!(news, serde_json::json!({"kind": "open", "address": "dthorga://codemap/sample"}));
    let none = serde_json::to_value(News::Following { place: None }).unwrap();
    assert_eq!(none, serde_json::json!({"kind": "following", "place": null}));
}
