use super::*;

#[test]
fn only_a_session_s_own_id_and_a_message_s_own_reach_the_command() {
    for right in ["5aa1b0e2-3c4d-4e5f-8a9b-0c1d2e3f4a5b", "thread_01:x.y"] {
        assert!(well_formed_session(right), "{right}");
    }
    for wrong in ["", "--to", "a b", "../x", "a/b", "a\nb", &"a".repeat(201)] {
        assert!(!well_formed_session(wrong), "{wrong}");
        assert!(leave(wrong, "words").is_err());
    }
    for right in ["20261231-101500", "20261231-101500-2"] {
        assert!(well_formed_message(right), "{right}");
    }
    for wrong in ["", "--json", "20261231-1015", "20261231-101500-own", "-20261231-101500"] {
        assert!(!well_formed_message(wrong), "{wrong}");
        assert!(words(wrong).is_err() && take_back(wrong).is_err());
    }
}

#[test]
fn the_words_are_no_part_of_the_command() {
    assert_eq!(leave_arguments("s-1"), ["messages", "leave", "--to", "s-1", "--json"]);
    assert_eq!(
        id_arguments(WORDS, "20261231-101500"),
        ["messages", "words", "20261231-101500", "--no-redact", "--json"]
    );
}
