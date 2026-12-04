use super::*;

fn picture(width: u32, height: u32, quality: Option<Quality>, pictures: usize) -> Wanted<'static> {
    Wanted::Picture { prompt: "A kettle.", width, height, quality, pictures }
}

fn sound(seconds: f64) -> Wanted<'static> {
    Wanted::Sound { prompt: "A kettle.", seconds, looped: false }
}

#[test]
fn the_table_the_program_came_with_is_one_it_can_use() {
    let table = checked_table(TABLE).unwrap();
    assert!(table.words.len() > 30 && table.makers.len() >= 7);
    assert_eq!(table.prices_read.len(), 10);
    let wrong = |from: &str, to: &str| checked_table(&TABLE.replacen(from, to, 1)).is_err();
    assert!(wrong("\"input\": 8,", "\"input\": 0,"), "a price of nothing");
    assert!(wrong("\"id\": \"openai/gpt-image-2\"", "\"id\": \"openai/gpt-image-2.6-flare\""), "one maker twice");
    assert!(wrong("\"service\": \"elevenlabs\"", "\"service\": \"ollama\""), "a service that is asked another way");
    assert!(wrong("\"version\": 1", "\"version\": 2"));
}

#[test]
fn a_model_has_a_price_by_its_name_with_or_without_a_date_and_no_other_way() {
    let price = word_price("anthropic", "claude-opus-5-5").unwrap();
    assert_eq!(price.cost(1_000_000, 1_000_000), 24_000_000, "4 and 20 dollars for a million tokens each");
    assert!(std::ptr::eq(price, word_price("anthropic", "claude-opus-5-5-20261001").unwrap()));
    assert!(word_price("openai", "gpt-5-2025-08-07").is_some());
    assert!(word_price("gemini", "models/gemini-4-neon").is_some());
    for (service, model) in
        [("openai", "claude-opus-5-5"), ("openai", "gpt-5-pro"), ("openai", "gpt-5-12"), ("ollama", "gpt-5")]
    {
        assert!(word_price(service, model).is_none(), "{service} {model}");
    }
    // A part of a millionth is a whole one, so a price shown is never under the price charged.
    assert_eq!(word_price("openai", "gpt-5-nano").unwrap().cost(1, 1), 1);
    assert_eq!(spent("anthropic", "claude-haiku-5-5", Some(100), Some(20)), Some(20));
    assert_eq!((spent("ollama", "llama", Some(1), Some(1)), spent("openai", "gpt-5", None, Some(1))), (None, None));
    assert!(price.most(1_000, 500) >= price.cost(1_000, 500), "no model counts more tokens than there are bytes");
}

#[test]
fn an_openai_picture_is_priced_as_openai_counts_one() {
    let maker = maker("openai/gpt-image-2").unwrap();
    let read = (9 + AROUND as u64) * 5;
    // What the owner's own records of real pictures say they took: 1,756 tokens at medium and 7,024 at high.
    for (quality, tokens) in [(None, 1_756), (Some(Quality::Medium), 1_756), (Some(Quality::High), 7_024)] {
        assert_eq!(maker.most(&picture(1024, 1024, quality, 0)), Ok(read + tokens * 30));
    }
    let with_two = maker.most(&picture(1024, 1024, None, 2)).unwrap();
    assert_eq!(with_two, read + 1_756 * 30 + 2 * 1_536 * 8);
    assert_eq!(maker.openai_cost(100, 1_000, 1_756), Some(500 + 8_000 + 52_680));
    for (width, height) in [(1000, 1024), (512, 512), (3856, 1024), (2048, 512), (4096, 4096)] {
        let refused = maker.most(&picture(width, height, None, 0)).unwrap_err();
        assert!(refused.contains("is none of those"), "{width}x{height}: {refused}");
    }
    assert!(maker.most(&picture(1024, 1024, None, 17)).unwrap_err().contains("at most 16"));
    // One nobody measured is priced as its dearest quality, whatever is asked.
    let unmeasured = super::maker("openai/gpt-image-2.6-flare").unwrap();
    assert!(!unmeasured.measured);
    assert_eq!(unmeasured.most(&picture(1024, 1024, Some(Quality::Low), 0)), Ok(read + 7_024 * 30));
}

#[test]
fn a_fal_picture_is_the_smallest_size_that_holds_it_in_a_shape_it_offers() {
    let maker = maker("fal/nano-banana-2").unwrap();
    for (width, height, size, shape, most) in
        [(512, 512, "0.5K", "1:1", 60_000), (1024, 683, "1K", "3:2", 80_000), (1152, 2048, "2K", "9:16", 120_000)]
    {
        let (found, as_shape) = maker.fal_size(width, height, 0).unwrap();
        assert_eq!((found.name.as_str(), as_shape), (size, shape));
        assert_eq!(maker.most(&picture(width, height, None, 0)), Ok(most));
    }
    assert!(maker.most(&picture(1000, 900, None, 0)).unwrap_err().contains("the nearest shape it offers is"));
    assert!(maker.most(&picture(4100, 4100, None, 0)).unwrap_err().contains("no picture 4100 pixels long"));
    assert!(maker.most(&picture(512, 512, Some(Quality::Low), 0)).unwrap_err().contains("no qualities"));
    let needs = super::maker("fal/flux-3-edit").unwrap();
    assert!(needs.most(&picture(1024, 1024, None, 0)).unwrap_err().contains("needs a picture"));
    assert!(needs.most(&picture(1024, 1024, None, 1)).is_ok());
}

#[test]
fn a_sound_is_priced_by_its_length_and_nobody_makes_the_other_kind() {
    let ears = maker("elevenlabs/sound-effects").unwrap();
    assert_eq!((ears.most(&sound(1.0)), ears.most(&sound(30.0))), (Ok(2_500), Ok(75_000)));
    assert!(ears.most(&picture(1024, 1024, None, 0)).unwrap_err().contains("makes sounds"));
    assert!(maker("openai/gpt-image-2").unwrap().most(&sound(1.0)).unwrap_err().contains("makes pictures"));
    assert!(maker("openai/dall-e").unwrap_err().contains("it knows openai/"));
}
