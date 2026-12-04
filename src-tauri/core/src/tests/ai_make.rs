use super::*;
use crate::ai;
use crate::ai_makers::maker;
use std::cell::RefCell;
use std::collections::VecDeque;

const PNG: &[u8] = b"\x89PNG\r\n\x1a\nthe picture";
const KEY: &str = "sample-key-0123456789";

type Answered = Result<(u16, Vec<u8>), (String, bool)>;

/// Stands in for the internet: gives its answers in turn, and keeps what was sent.
struct Wires {
    answers: RefCell<VecDeque<Answered>>,
    sent: RefCell<Vec<Call>>,
    rested: RefCell<u64>,
}

impl Wires {
    fn new(answers: Vec<Answered>) -> Self {
        Self { answers: RefCell::new(answers.into()), sent: RefCell::default(), rested: RefCell::default() }
    }

    fn make(&self, id: &str, wanted: &Wanted, pictures: &[Picture]) -> Result<Made, Trouble> {
        let maker = maker(id).unwrap();
        make(self, ai::service(&maker.service).unwrap(), KEY, maker, wanted, pictures)
    }

    fn sent(&self, which: usize) -> Call {
        self.sent.borrow()[which].clone()
    }

    fn body(&self, which: usize) -> Value {
        serde_json::from_slice(&self.sent(which).body.unwrap()).unwrap()
    }
}

impl Web for Wires {
    fn send(&self, call: &Call) -> Answered {
        self.sent.borrow_mut().push(call.clone());
        self.answers.borrow_mut().pop_front().unwrap_or_else(|| Err(("nothing more was to be asked".into(), false)))
    }

    fn rest(&self, time: Duration) {
        *self.rested.borrow_mut() += time.as_secs();
    }
}

fn ok(value: &Value) -> Answered {
    Ok((200, value.to_string().into_bytes()))
}

fn picture(pictures: usize) -> Wanted<'static> {
    Wanted::Picture { prompt: "A kettle.", width: 1024, height: 1024, quality: None, pictures }
}

fn pot() -> Picture {
    Picture { name: "pot.png".into(), bytes: PNG.into() }
}

#[test]
fn an_openai_picture_is_asked_for_and_its_cost_is_what_openai_counted() {
    let answer = json!({"data": [{"b64_json": STANDARD.encode(PNG)}],
        "usage": {"input_tokens": 1_010, "output_tokens": 1_756, "input_tokens_details": {"text_tokens": 10, "image_tokens": 1_000}}});
    let wires = Wires::new(vec![ok(&answer)]);
    let made = wires.make("openai/gpt-image-2", &picture(0), &[]).unwrap();
    assert_eq!((made.bytes.as_slice(), made.ending, made.spent), (PNG, "png", Some(50 + 8_000 + 52_680)));
    let sent = wires.sent(0);
    assert_eq!(sent.address, "https://api.openai.com/v1/images/generations");
    assert!(sent.headers.contains(&("authorization", format!("Bearer {KEY}"))));
    assert_eq!(
        wires.body(0),
        json!({"model": "gpt-image-2", "prompt": "A kettle.", "size": "1024x1024", "quality": "medium", "output_format": "png", "n": 1})
    );
    // With no word on which were pictures, all that was read counts as the dearer kind.
    let mut answer = answer;
    answer["usage"]["input_tokens_details"] = Value::Null;
    let made = Wires::new(vec![ok(&answer)]).make("openai/gpt-image-2", &picture(0), &[]).unwrap();
    assert_eq!(made.spent, Some(1_010 * 8 + 52_680));
}

#[test]
fn pictures_to_go_by_are_sent_whole_in_a_form_they_cannot_add_to() {
    let answer = json!({"data": [{"b64_json": STANDARD.encode(PNG)}]});
    let wires = Wires::new(vec![ok(&answer)]);
    let made = wires.make("openai/gpt-image-2", &picture(2), &[pot(), pot()]).unwrap();
    assert_eq!(made.spent, None, "it didn't say");
    let sent = wires.sent(0);
    assert_eq!(sent.address, "https://api.openai.com/v1/images/edits");
    let kind = sent.headers.iter().find(|(name, _)| *name == "content-type").unwrap().1.clone();
    let boundary = kind.strip_prefix("multipart/form-data; boundary=").unwrap();
    let body = String::from_utf8_lossy(&sent.body.unwrap()).into_owned();
    assert_eq!(body.matches(boundary).count(), 5 + 2 + 1, "five fields, two pictures and the end");
    assert!(body.contains("name=\"image[]\"; filename=\"pot.png\"\r\nContent-Type: image/png\r\n\r\n"));
    assert!(body.contains("name=\"prompt\"\r\n\r\nA kettle.\r\n"));
    let (other, _) = form(&[("prompt", "A pot.".into())], &[pot()]);
    assert!(!other.contains(boundary), "each has a line of its own to part it");
}

#[test]
fn a_fal_picture_is_queued_waited_for_and_fetched_without_the_key() {
    let queue = "https://queue.fal.run/fal-ai/nano-banana-2/requests/7";
    let wires = Wires::new(vec![
        ok(&json!({"status": "IN_QUEUE", "status_url": format!("{queue}/status"), "response_url": queue})),
        ok(&json!({"status": "IN_PROGRESS"})),
        Err(("a look was missed".into(), true)),
        ok(&json!({"status": "COMPLETED"})),
        ok(&json!({"images": [{"url": "https://v3.fal.media/files/x.png"}]})),
        Ok((200, PNG.into())),
    ]);
    let made = wires.make("fal/nano-banana-2", &picture(1), &[pot()]).unwrap();
    assert_eq!((made.bytes.as_slice(), made.spent, *wires.rested.borrow()), (PNG, None, 9));
    assert_eq!(
        wires.sent(0).address,
        "https://queue.fal.run/fal-ai/nano-banana-2/edit",
        "with a picture, its other model"
    );
    let body = wires.body(0);
    assert_eq!(
        (&body["resolution"], &body["aspect_ratio"], &body["num_images"]),
        (&json!("1K"), &json!("1:1"), &json!(1))
    );
    assert!(body["image_urls"][0].as_str().unwrap().starts_with("data:image/png;base64,"));
    let sent = wires.sent.borrow();
    assert!(sent[..5].iter().all(|call| call.headers.contains(&("authorization", format!("Key {KEY}")))));
    assert_eq!((sent[5].address.as_str(), sent[5].headers.len()), ("https://v3.fal.media/files/x.png", 0));
}

#[test]
fn the_key_never_goes_anywhere_but_the_services_own_address() {
    for address in ["https://example.org/status", "https://queue.fal.run.example.org/x", "http://queue.fal.run/x"] {
        let queued = json!({"status": "IN_QUEUE", "status_url": address, "response_url": address});
        let wires = Wires::new(vec![ok(&queued)]);
        let trouble = wires.make("fal/nano-banana-2", &picture(0), &[]).unwrap_err();
        assert!(trouble.charged && wires.sent.borrow().len() == 1, "{address}: {trouble:?}");
    }
    let echoed = json!({"error": {"message": format!("Incorrect API key provided: {KEY}")}});
    let wires = Wires::new(vec![Ok((401, echoed.to_string().into_bytes()))]);
    let trouble = wires.make("openai/gpt-image-2", &picture(0), &[]).unwrap_err();
    assert!(trouble.over && !trouble.words.contains(KEY) && trouble.words.contains("(the key)"), "{trouble:?}");
}

#[test]
fn a_sound_is_asked_for_by_its_length_and_must_be_one() {
    let wanted = Wanted::Sound { prompt: "A kettle whistles.", seconds: 1.5, looped: true };
    let wires = Wires::new(vec![Ok((200, b"ID3 the sound".into()))]);
    let made = wires.make("elevenlabs/sound-effects", &wanted, &[]).unwrap();
    assert_eq!((made.ending, made.spent), ("mp3", None));
    let sent = wires.sent(0);
    assert_eq!(sent.address, "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128");
    assert!(sent.headers.contains(&("xi-api-key", KEY.into())));
    assert_eq!(
        wires.body(0),
        json!({"text": "A kettle whistles.", "model_id": "eleven_text_to_sound_v2", "duration_seconds": 1.5, "loop": true})
    );
    let wires = Wires::new(vec![Ok((200, b"<html>".into()))]);
    let trouble = wires.make("elevenlabs/sound-effects", &wanted, &[]).unwrap_err();
    assert!(trouble.charged && trouble.words.contains("can't be read"));
}

#[test]
fn a_refusal_says_whether_to_ask_again_whether_to_go_on_and_whether_it_cost() {
    let refused = |status: u16, body: &str| {
        let wires = Wires::new(vec![Ok((status, body.into()))]);
        wires.make("openai/gpt-image-2", &picture(0), &[]).unwrap_err()
    };
    let busy = refused(429, r#"{"error": {"message": "Rate limit reached"}}"#);
    assert_eq!((busy.again, busy.over, busy.charged), (true, false, false));
    let poor = refused(429, r#"{"error": {"message": "You exceeded your current quota"}}"#);
    assert_eq!((poor.again, poor.over), (false, true));
    let bad = refused(400, r#"{"detail": [{"msg": "no such size", "type": "x"}]}"#);
    assert_eq!((bad.again, bad.over, bad.words.as_str()), (false, false, "OpenAI answered 400: no such size"));
    for (problem, arrived) in [("no such host", false), ("it took too long", true)] {
        let trouble =
            Wires::new(vec![Err((problem.into(), arrived))]).make("openai/gpt-image-2", &picture(0), &[]).unwrap_err();
        assert_eq!((trouble.charged, trouble.again), (arrived, false), "what may have arrived is never asked twice");
    }
    let none = Wires::new(Vec::new());
    assert!(none.make("openai/gpt-image-2", &picture(17), &[]).is_err());
    assert!(none.sent.borrow().is_empty(), "what it can't make is never sent");
}

#[test]
fn a_picture_is_known_by_its_first_bytes() {
    let kinds: [(&[u8], Option<&str>); 6] = [
        (PNG, Some("png")),
        (&[0xFF, 0xD8, 0xFF, 0xE0], Some("jpg")),
        (b"RIFF\0\0\0\0WEBPVP8 ", Some("webp")),
        (b"GIF89a", None),
        (b"<svg/>", None),
        (b"", None),
    ];
    for (bytes, kind) in kinds {
        assert_eq!(picture_ending(bytes), kind);
    }
}
