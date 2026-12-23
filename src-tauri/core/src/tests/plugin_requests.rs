use super::*;
use crate::plugin_store::tests::scratch;
use std::cell::{Cell, RefCell};
use std::collections::VecDeque;
use std::sync::{Mutex, MutexGuard};

const PNG: &[u8] = b"\x89PNG\r\n\x1a\nthe picture";

/// Stands in for the AI services: nobody is asked, and nothing is spent. Answers in turn, then with the same plain answer.
#[derive(Debug)]
pub struct Pretend {
    pub chosen: Mutex<(&'static str, &'static str)>,
    pub off: Mutex<Option<String>>,
    pub answers: Mutex<VecDeque<Result<Got, Trouble>>>,
    /// What was asked, by its request's id, with how many pictures went with it.
    pub asked: Mutex<Vec<(String, usize)>>,
    pub counted: Mutex<Vec<u64>>,
    pub rested: Mutex<Duration>,
}

impl Pretend {
    pub fn new() -> Self {
        Self {
            chosen: Mutex::new(("ollama", "llama3.2")),
            off: Mutex::default(),
            answers: Mutex::default(),
            asked: Mutex::default(),
            counted: Mutex::default(),
            rested: Mutex::default(),
        }
    }
}

pub fn of<T>(held: &Mutex<T>) -> MutexGuard<'_, T> {
    held.lock().unwrap()
}

pub fn got(bytes: &[u8], ending: &'static str, spent: Option<u64>) -> Got {
    Got { bytes: bytes.to_vec(), ending, cut: false, spent, tokens: (None, None) }
}

impl Services for Pretend {
    fn chosen(&self) -> Result<(&'static Service, String), String> {
        let (service, model) = *of(&self.chosen);
        let service = ai::service(service).unwrap();
        self.may(service).map(|()| (service, model.to_owned()))
    }

    fn may(&self, _: &'static Service) -> Result<(), String> {
        of(&self.off).clone().map_or(Ok(()), Err)
    }

    fn ask(&self, asked: &ToAsk) -> Result<Got, Trouble> {
        of(&self.asked).push((asked.request.id().to_owned(), asked.pictures.len()));
        let plain = match asked.request {
            Request::Words { .. } => got(b"Whistler", "txt", None),
            Request::Picture { .. } => got(PNG, "png", None),
            Request::Sound { .. } => got(b"ID3", "mp3", None),
        };
        of(&self.answers).pop_front().unwrap_or(Ok(plain))
    }

    fn count(&self, _: &ToAsk, _: &str, _: Tokens, spent: u64) {
        of(&self.counted).push(spent);
    }

    fn month(&self) -> u64 {
        of(&self.counted).iter().sum()
    }

    fn rest(&self, time: Duration) {
        *of(&self.rested) += time;
    }
}

fn requests(all: Value) -> Vec<Request> {
    serde_json::from_value(all).unwrap()
}

fn three() -> Vec<Request> {
    requests(json!([
        {"id": "name", "makes": "words", "instruction": "One name.", "prompt": "Name a kettle.", "most_tokens": 100},
        {"id": "kettle", "makes": "picture", "with": "openai/gpt-image-2", "prompt": "A kettle.", "width": 1024, "height": 1024,
         "go_by": [{"repository": "mods", "path": "pot.png"}], "tries": 2},
        {"id": "whistle", "makes": "sound", "with": "elevenlabs/sound-effects", "prompt": "It whistles.", "seconds": 2}]))
}

struct Here {
    data: PathBuf,
    services: Pretend,
}

impl Here {
    fn new() -> Self {
        let data = scratch();
        fs::create_dir_all(data.join("mods")).unwrap();
        fs::write(data.join("mods/pot.png"), PNG).unwrap();
        Self { data, services: Pretend::new() }
    }

    fn prepare(&self, requests: &[Request]) -> Result<Vec<Prepared>, String> {
        let repository =
            |name: &str| if name == "mods" { Ok(self.data.join("mods")) } else { Err("no such repository".into()) };
        prepare(&self.services, requests, &Places { repository: &repository, own: self.data.join("own") })
    }

    /// Asks it all, and gives what the program would be told, how each came out and what progress was heard.
    fn ask(
        &self,
        requests: &[Request],
        ended: &dyn Fn() -> bool,
    ) -> (Result<Vec<Value>, String>, Vec<Came>, Vec<String>) {
        let prepared = self.prepare(requests).unwrap();
        let (came, heard) = (RefCell::new(Vec::new()), RefCell::new(Vec::new()));
        let told = ask_all(&Round {
            services: &self.services,
            plugin: "org.example.kettles",
            requests,
            prepared: &prepared,
            folder: &self.data.join("answers"),
            ended,
            hear: &|progress| {
                let Progress { label, step, of, .. } = progress;
                heard.borrow_mut().push(format!("{} {}/{}", label.unwrap(), step.unwrap(), of.unwrap()));
            },
            note: &|now, _| *came.borrow_mut() = now.to_vec(),
        });
        (told, came.into_inner(), heard.into_inner())
    }
}

impl Drop for Here {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.data);
    }
}

#[test]
fn each_request_has_its_service_its_price_and_its_pictures_before_anyone_is_asked() {
    let here = Here::new();
    let prepared = here.prepare(&three()).unwrap();
    let with: Vec<_> = prepared.iter().map(|one| (one.service.id.as_str(), one.with())).collect();
    assert_eq!(with, [("ollama", "llama3.2"), ("openai", "GPT Image 2"), ("elevenlabs", "Sound effects (ElevenLabs)")]);
    assert_eq!(prepared[0].price, Price::Free);
    assert!(matches!(prepared[1].price, Price::Most { each, measured: true } if each > 1_756 * 30));
    assert_eq!(prepared[2].price, Price::Most { each: 5_000, measured: false });
    assert_eq!(prepared[1].pictures[0].hash, crate::plugin_file::sha256(PNG));
    let waiting = waiting(&three(), &prepared);
    assert_eq!((waiting[1].most, waiting[1].got), (2 * prepared[1].price.each(), 0), "for both of its tries");

    *of(&here.services.chosen) = ("anthropic", "claude-opus-5-5");
    let dear = here.prepare(&three()[..1]).unwrap();
    assert_eq!(dear[0].price, Price::Most { each: (14 + 9 + 200) * 4 + 100 * 20, measured: true });
    *of(&here.services.chosen) = ("claude-code", "default");
    assert_eq!(here.prepare(&three()[..1]).unwrap()[0].price, Price::Plan);
    assert!(of(&here.services.asked).is_empty());
}

#[test]
fn what_has_no_price_no_service_or_no_picture_is_refused_before_there_is_a_yes() {
    let here = Here::new();
    let refused = |requests: &[Request]| here.prepare(requests).unwrap_err();
    *of(&here.services.chosen) = ("openai", "gpt-from-tomorrow");
    let why = refused(&three());
    assert!(why.contains("its request name: the Companion doesn't know what gpt-from-tomorrow costs"), "{why}");
    let picture = |go_by: Value| {
        requests(
            json!([{"id": "kettle", "makes": "picture", "with": "openai/gpt-image-2", "prompt": "x", "width": 1024,
                         "height": 1024, "go_by": go_by}]),
        )
    };
    assert!(refused(&picture(json!([{"repository": "other", "path": "pot.png"}]))).contains("no such repository"));
    assert!(refused(&picture(json!([{"repository": "mods", "path": "none.png"}]))).contains("none.png"));
    assert!(refused(&picture(json!([{"own": "x.png"}]))).contains("x.png"));
    fs::write(here.data.join("mods/words.png"), "no picture").unwrap();
    assert!(refused(&picture(json!([{"repository": "mods", "path": "words.png"}]))).contains("no PNG"));
    let large = fs::File::create(here.data.join("mods/large.png")).unwrap();
    large.set_len(MAX_SENT + 1).unwrap();
    assert!(refused(&picture(json!([{"repository": "mods", "path": "large.png"}]))).contains("larger than 20 MB"));
    *of(&here.services.off) = Some("AI services is switched off".into());
    assert!(refused(&three()[2..]).contains("switched off"));
}

#[test]
fn every_answer_is_a_file_at_once_with_what_it_cost() {
    let here = Here::new();
    of(&here.services.answers).extend([Ok(got(b"Whistler", "txt", None)), Ok(got(PNG, "png", Some(61_000)))]);
    let (told, came, heard) = here.ask(&three(), &|| false);
    let told = told.unwrap();
    assert_eq!(told.iter().map(|one| one["try"].as_u64().unwrap()).collect::<Vec<_>>(), [1, 1, 2, 1]);
    assert_eq!(
        (&told[0]["text"], &told[0]["cut"], &told[1]["text"]),
        (&json!("Whistler"), &json!(false), &Value::Null)
    );
    assert_eq!(fs::read(told[2]["path"].as_str().unwrap()).unwrap(), PNG);
    assert!(told[3]["path"].as_str().unwrap().ends_with("whistle-1.mp3"));
    let most = here.prepare(&three()).unwrap()[1].price.each();
    assert_eq!(
        came.iter().map(|one| (one.got, one.spent)).collect::<Vec<_>>(),
        [(1, 0), (2, 61_000 + most), (1, 5_000)]
    );
    assert_eq!(*of(&here.services.counted), [0, 61_000, most, 5_000], "what wasn't said is counted as the most");
    assert_eq!(
        heard,
        [
            "Asking Ollama: name 1/4",
            "Asking OpenAI: kettle 2/4",
            "Asking OpenAI: kettle 3/4",
            "Asking ElevenLabs: whistle 4/4"
        ]
    );
    assert_eq!(of(&here.services.asked)[1], ("kettle".to_owned(), 1), "its picture went with it");
}

#[test]
fn a_busy_service_is_asked_again_and_one_that_is_over_is_not() {
    let here = Here::new();
    let busy = || Err(Trouble { again: true, ..Trouble::new("too many at once") });
    of(&here.services.answers).extend([busy(), busy(), Ok(got(b"Whistler", "txt", None))]);
    let (told, _, _) = here.ask(&three()[..1], &|| false);
    assert_eq!(
        (told.unwrap()[0]["text"].as_str(), *of(&here.services.rested)),
        (Some("Whistler"), WAITS[0] + WAITS[1])
    );

    of(&here.services.asked).clear();
    of(&here.services.answers).extend([
        Ok(got(b"Whistler", "txt", None)),
        Err(Trouble { over: true, ..Trouble::new("the key\nwas refused") }),
    ]);
    let (told, came, _) = here.ask(&three(), &|| false);
    let told = told.unwrap();
    assert_eq!(told[1]["problem"], "the key was refused");
    assert_eq!(
        (&told[2]["problem"], told[3]["path"].is_string()),
        (&told[1]["problem"], true),
        "the others are still asked"
    );
    let asked: Vec<String> = of(&here.services.asked).iter().map(|(id, _)| id.clone()).collect();
    assert_eq!(asked, ["name", "kettle", "whistle"], "its second try is not asked of a service that refused the key");
    assert_eq!((came[1].got, came[1].spent, came[1].trouble.as_deref()), (0, 0, Some("the key was refused")));
}

#[test]
fn what_may_have_cost_is_counted_and_never_asked_twice() {
    let here = Here::new();
    of(&here.services.answers).push_back(Err(Trouble { charged: true, ..Trouble::new("it took too long") }));
    let (told, came, _) = here.ask(&three()[2..], &|| false);
    assert!(told.unwrap_err().contains("the job itself was not started: it took too long"));
    assert_eq!(
        (came[0].spent, of(&here.services.asked).len(), &of(&here.services.counted)[..]),
        (5_000, 1, &[5_000][..])
    );
}

#[test]
fn a_stop_asks_nothing_more_and_keeps_what_came() {
    let here = Here::new();
    let stopped = Cell::new(0);
    let ended = || {
        stopped.set(stopped.get() + 1);
        stopped.get() > 2
    };
    let (told, came, _) = here.ask(&three(), &ended);
    assert_eq!(told.unwrap_err(), "it was stopped");
    assert_eq!(came.iter().map(|one| one.got).collect::<Vec<_>>(), [1, 1, 0]);
    assert!(here.data.join("answers/kettle-1.png").is_file());
}

#[test]
fn a_picture_changed_since_the_plan_is_not_sent() {
    let here = Here::new();
    let asked = three();
    let prepared = here.prepare(&asked).unwrap();
    fs::write(here.data.join("mods/pot.png"), [PNG, b"!"].concat()).unwrap();
    assert_ne!(here.prepare(&asked).unwrap(), prepared, "so the yes is refused when it changed before that");
    let told = ask_all(&Round {
        services: &here.services,
        plugin: "org.example.kettles",
        requests: &asked[1..2],
        prepared: &prepared[1..2],
        folder: &here.data.join("answers"),
        ended: &|| false,
        hear: &|_| {},
        note: &|_, _| {},
    });
    assert!(told.unwrap_err().contains("pot.png changed since the plan was made"));
    assert!(of(&here.services.asked).is_empty());
}

#[test]
fn an_answer_in_words_says_whether_it_was_cut_and_what_it_cost() {
    let claude = ai::service("anthropic").unwrap();
    let answer = |text: &str, stop, status| ai_client::Answer {
        text: text.into(),
        stop,
        status,
        input_tokens: Some(100),
        output_tokens: Some(10),
        ..ai_client::Answer::new()
    };
    let opus = |one| answered(claude, "claude-opus-5-5", one);
    let cut = opus(answer("Whist", Stop::Cut, None)).unwrap();
    assert_eq!((cut.cut, cut.spent, cut.ending), (true, Some(600), "txt"));
    assert!(opus(answer(" ", Stop::Cut, None)).unwrap_err().charged, "thinking is paid for too");
    assert!(opus(answer("", Stop::Refused, None)).unwrap_err().words.contains("declined"));
    let busy = opus(answer("", Stop::Failed, Some(429))).unwrap_err();
    assert_eq!((busy.again, busy.charged), (true, false));
    assert!(opus(answer("Half", Stop::Failed, None)).unwrap_err().charged, "it broke off, and what came was written");
}
