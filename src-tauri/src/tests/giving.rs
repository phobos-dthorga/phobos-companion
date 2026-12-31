use super::*;

fn with(address: &str) -> Vec<Way> {
    shown(&format!(
        r#"{{"ways": [
            {{"id": "a", "name": "A", "begins": "https://example.org/give/", "address": {address}}},
            {{"id": "b", "name": "B", "begins": "https://example.com/", "address": null}}
        ]}}"#
    ))
}

#[test]
fn a_way_shows_only_with_an_address_of_its_own_service() {
    assert_eq!(with("null"), []);
    let one = with(r#""https://example.org/give/some-one""#);
    assert_eq!(one.len(), 1);
    assert_eq!(one[0].address, "https://example.org/give/some-one");
    for wrong in [
        "https://example.org/give/",
        "https://example.org/give/a/b",
        "https://example.org/give/a?b=c",
        "https://example.net/give/a",
        "http://example.org/give/a",
    ] {
        assert_eq!(with(&format!("{wrong:?}")), [], "{wrong}");
    }
}

#[test]
fn every_address_the_file_holds_is_sound_and_an_unknown_way_opens_nothing() {
    let rows = serde_json::from_str::<Ways>(WAYS).expect("config/giving.json reads").ways;
    assert_eq!(rows.iter().filter(|r| r.address.is_some()).count(), ways().len());
    assert!(open("nobody").is_err());
}
