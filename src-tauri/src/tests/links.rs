use serde_json::json;

use super::*;

#[test]
fn only_what_a_listing_named_opens_and_each_copy_counts() {
    remember_listing(&json!({"mods": [
        {"workshop_id": "", "copies": [{"workshop_id": ""}, {"workshop_id": "3111111111"}],
         "links": [{"kind": "own", "url": "https://example.org/mod?x=1"}, {"kind": "workshop", "url": "https://example.org/other"},
                   {"kind": "own", "url": "file:///c:/windows"}]},
        {"workshop_id": "evil"},
    ]}));
    assert_eq!(address_of("steam", "3111111111").unwrap(), "steam://url/CommunityFilePage/3111111111");
    assert_eq!(
        address_of("browser", "3111111111").unwrap(),
        "https://steamcommunity.com/sharedfiles/filedetails/?id=3111111111"
    );
    assert_eq!(address_of("own", "https://example.org/mod?x=1").unwrap(), "https://example.org/mod?x=1");
    for (kind, what) in [
        ("steam", "3999999998"),
        ("steam", "evil"),
        ("browser", "https://example.org/mod?x=1"),
        ("own", "https://example.org/other"),
        ("own", "file:///c:/windows"),
        ("run", "3111111111"),
    ] {
        assert!(address_of(kind, what).is_err(), "{kind} {what}");
    }
    assert!(items_known(&["3111111111".to_owned()]));
    assert!(!items_known(&["3111111111".to_owned(), "3999999998".to_owned()]));
}

#[test]
fn a_web_address_is_one_and_nothing_else() {
    for good in ["https://github.com/a/b", "http://example.org/?id=3&x=%20"] {
        assert!(web_address(good), "{good}");
    }
    for bad in
        ["", "steam://x", "https://", "https:// a", "https://a\"b", "https://a\nb", "javascript:alert(1)", "https://-x"]
    {
        assert!(!web_address(bad), "{bad}");
    }
    assert!(!web_address(&format!("https://{}", "a".repeat(MAX_ADDRESS))));
}
