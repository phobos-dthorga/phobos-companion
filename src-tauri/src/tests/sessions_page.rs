use super::*;

#[test]
fn a_place_is_twelve_small_hexadecimal_signs_and_nothing_else() {
    assert!(well_formed_place("e18c01f5c9f6"));
    for wrong in ["", "e18c01f5c9f", "e18c01f5c9f66", "E18C01F5C9F6", "--json123456", "e18c01f5c9g6", "a name of 12"] {
        assert!(!well_formed_place(wrong), "{wrong}");
    }
    assert!(put_next("--what").is_err());
}

#[test]
fn each_press_runs_its_own_report() {
    assert_eq!(next_arguments("e18c01f5c9f6"), ["claims", "next", "e18c01f5c9f6", "--json"]);
    assert_eq!(away_arguments(true), ["away", "sleep", "--json"]);
    assert_eq!(away_arguments(false), ["away", "here", "--json"]);
}
