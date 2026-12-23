use super::*;
use serde_json::json;

#[test]
fn an_answer_is_given_again_only_while_its_print_holds() {
    let held = HeldAnswers::new(100);
    held.put("code_guards/a", "one".to_owned(), &json!([1]), 10);
    assert_eq!(held.get("code_guards/a", "one"), Some(json!([1])));
    assert_eq!(held.get("code_guards/b", "one"), None);
    assert_eq!(held.get("code_guards/a", "two"), None);
    assert_eq!(held.get("code_guards/a", "one"), None, "one that no longer held was let go");
}

#[test]
fn the_least_recently_used_goes_first_and_one_too_large_is_never_held() {
    let held = HeldAnswers::new(100);
    held.put("a", String::new(), &json!("a"), 40);
    held.put("b", String::new(), &json!("b"), 40);
    assert!(held.get("a", "").is_some());
    held.put("c", String::new(), &json!("c"), 40);
    assert!(held.get("b", "").is_none(), "b was used longest ago");
    assert!(held.get("a", "").is_some() && held.get("c", "").is_some());
    held.put("d", String::new(), &json!("d"), 101);
    assert!(held.get("d", "").is_none());
    assert!(held.get("a", "").is_some(), "one too large pushes nothing out");
}

#[test]
fn an_answer_held_again_counts_once_and_all_can_be_let_go() {
    let held = HeldAnswers::new(100);
    for _ in 0..5 {
        held.put("a", String::new(), &json!("a"), 60);
    }
    held.put("b", String::new(), &json!("b"), 40);
    assert!(held.get("a", "").is_some() && held.get("b", "").is_some());
    held.clear();
    assert!(held.get("a", "").is_none() && held.get("b", "").is_none());
}
