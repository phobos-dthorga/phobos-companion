use super::*;
use crate::plugin_file::tests::shared_cases;
use serde_json::json;

/// The tool kit's `plugins try` answers the same cases for a plugin's author (its `tests/test_plugins.py`).
#[test]
fn the_tool_kit_and_the_companion_agree_on_what_a_plan_may_say() {
    let shared = include_str!("../../../../external/phobos-modkit/fixtures/plugins/plans.json");
    let shared: Value = serde_json::from_str(shared).unwrap();
    let cases = shared_cases(&json!({"asks": shared["asks"], "plan": shared["plan"]}), &shared["cases"]);
    assert!(cases.len() > 30);
    for (name, both, may) in cases {
        let asks: Asks = serde_json::from_value(both["asks"].clone()).unwrap();
        let answer = read(&both["plan"], &asks);
        assert_eq!(answer.is_ok(), may, "{name}: {:?}", answer.err());
    }
}
