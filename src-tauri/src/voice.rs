//! Dictation. The voice engine (whisper.cpp) runs inside the computer, next
//! to the AI and with the same rules: started on demand on 127.0.0.1 behind a
//! random address, and stopped after a few idle minutes.
//!
//! While someone speaks, the audio arrives in small pieces. `Segmenter`
//! finds where the voice starts, pauses and ends; the text of the current
//! passage is written again and again as it grows, each time with more
//! context, and becomes final at a long pause.

use crate::ai::{self, Ai, Emit};
use crate::vad::{Vad, STEP};
use serde_json::{json, Value};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicU8, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

pub const RATE: usize = 16_000;
const MS: usize = 32; // each step of the voice detector

// ---------- where the voice starts and ends ----------

/// A finished passage: its audio and how long the silence before it was.
pub struct Passage {
    pub pcm: Vec<f32>,
    pub gap_ms: usize,
    pub voice: usize,
    /// It ended in a pause, and not because it had been too long.
    pub paused: bool,
}

pub struct Segmenter {
    vad: Vad,
    rest: Vec<f32>,
    buf: Vec<f32>,
    probs: Vec<f32>,
    started: bool,
    quiet: usize,
    run: usize,
    gap: usize,
    /// Steps with voice in the current passage.
    voice: usize,
}

const PRE: usize = 10; // audio kept before the first sound: 320 ms
const TAIL: usize = 8; // and after the last one: 256 ms

impl Segmenter {
    pub fn new() -> Self {
        Segmenter { vad: Vad::default(), rest: vec![], buf: vec![], probs: vec![], started: false, quiet: 0, run: 0, gap: 0, voice: 0 }
    }

    pub fn push(&mut self, pcm: &[f32]) {
        self.rest.extend_from_slice(pcm);
        let whole = self.rest.len() / STEP * STEP;
        let ready: Vec<f32> = self.rest.drain(..whole).collect();
        for x in ready.chunks_exact(STEP) {
            let p = self.vad.step(x);
            self.buf.extend_from_slice(x);
            self.probs.push(p);
            self.gap += 1;
            // it takes a clear sound to start, and a clear silence to stop
            if p >= if self.started && self.quiet == 0 { 0.35 } else { 0.5 } {
                self.run += 1;
                if self.started || self.run >= 3 {
                    if !self.started {
                        self.started = true;
                        self.voice = self.run - 1;
                        self.gap = self.gap.saturating_sub(self.run);
                    }
                    self.quiet = 0;
                    self.voice += 1;
                } 
            } else {
                self.run = 0;
                if self.started {
                    self.quiet += 1;
                }
            }
            if !self.started && self.probs.len() > PRE + 3 {
                let extra = self.probs.len() - PRE - 3;
                self.probs.drain(..extra);
                self.buf.drain(..extra * STEP);
            }
        }
    }

    pub fn speaking(&self) -> bool {
        self.started && self.quiet < 6
    }
    pub fn started(&self) -> bool {
        self.started
    }
    pub fn quiet_ms(&self) -> usize {
        self.quiet * MS
    }
    pub fn len_ms(&self) -> usize {
        self.probs.len() * MS
    }
    pub fn voice(&self) -> usize {
        self.voice
    }

    /// The passage so far, without the silence at its end.
    pub fn now(&self) -> Vec<f32> {
        let end = self.probs.len() - self.quiet.saturating_sub(TAIL);
        self.buf[..end * STEP].to_vec()
    }

    /// Ends the passage if this is a good moment: a long pause, a short one
    /// when there is a lot said already, or no pause for too long.
    pub fn cut(&mut self, room: usize, over: bool) -> Option<Passage> {
        let (len, quiet) = (self.len_ms(), self.quiet_ms());
        if over || quiet >= 1_300 || (len >= room && quiet >= 250) {
            self.take(false)
        } else if len >= room + 4_000 {
            self.take(true)
        } else {
            None
        }
    }

    /// Ends the passage. `split` cuts at the quietest moment of the last
    /// seconds, for people who do not pause.
    pub fn take(&mut self, split: bool) -> Option<Passage> {
        if !self.started {
            return None;
        }
        let total = self.probs.len();
        let gap_ms = self.gap_before();
        if split {
            let from = total.saturating_sub(4_000 / MS).max(total / 2);
            let score = |i: usize| self.probs[i.saturating_sub(1)..(i + 2).min(total)].iter().sum::<f32>();
            let cut = (from..total.saturating_sub(6)).min_by(|a, b| score(*a).total_cmp(&score(*b))).unwrap_or(total);
            let pcm = self.buf.drain(..cut * STEP).collect();
            self.probs.drain(..cut);
            let voice = self.voice;
            self.voice = self.probs.iter().filter(|p| **p >= 0.5).count();
            self.gap = self.probs.len();
            return Some(Passage { pcm, gap_ms, voice, paused: false });
        }
        let pcm = self.now();
        let voice = std::mem::take(&mut self.voice);
        self.gap = self.quiet;
        self.started = false;
        self.run = 0;
        self.quiet = 0;
        let keep = total.min(PRE + 3);
        self.buf.drain(..(total - keep) * STEP);
        self.probs.drain(..total - keep);
        Some(Passage { pcm, gap_ms, voice, paused: true })
    }

    pub fn gap_before(&self) -> usize {
        // `gap` counts from the last voice of the previous passage to now
        self.gap.saturating_sub(self.probs.len().saturating_sub(PRE)) * MS
    }
}

// ---------- languages ----------

/// Whisper's languages: code and the English name the engine answers with.
const LANGS: &str = "en english,zh chinese,de german,es spanish,ru russian,ko korean,fr french,ja japanese,pt portuguese,tr turkish,pl polish,ca catalan,nl dutch,ar arabic,sv swedish,it italian,id indonesian,hi hindi,fi finnish,vi vietnamese,he hebrew,uk ukrainian,el greek,ms malay,cs czech,ro romanian,da danish,hu hungarian,ta tamil,no norwegian,th thai,ur urdu,hr croatian,bg bulgarian,lt lithuanian,la latin,mi maori,ml malayalam,cy welsh,sk slovak,te telugu,fa persian,lv latvian,bn bengali,sr serbian,az azerbaijani,sl slovenian,kn kannada,et estonian,mk macedonian,br breton,eu basque,is icelandic,hy armenian,ne nepali,mn mongolian,bs bosnian,kk kazakh,sq albanian,sw swahili,gl galician,mr marathi,pa punjabi,si sinhala,km khmer,sn shona,yo yoruba,so somali,af afrikaans,oc occitan,ka georgian,be belarusian,tg tajik,sd sindhi,gu gujarati,am amharic,yi yiddish,lo lao,uz uzbek,fo faroese,ht haitian creole,ps pashto,tk turkmen,nn nynorsk,mt maltese,sa sanskrit,lb luxembourgish,my myanmar,bo tibetan,tl tagalog,mg malagasy,as assamese,tt tatar,haw hawaiian,ln lingala,ha hausa,ba bashkir,jw javanese,su sundanese,yue cantonese";

fn known(code: &str) -> Option<&'static str> {
    LANGS.split(',').filter_map(|l| l.split(' ').next()).find(|c| *c == code)
}

fn code_of(name: &str) -> Option<&'static str> {
    LANGS.split(',').filter_map(|l| l.split_once(' ')).find(|(c, n)| *n == name || *c == name).map(|(c, _)| c)
}

/// The language someone is speaking. The one they usually speak wins when it
/// is plausible: a short sentence in Spanish can look Galician or Catalan.
pub fn choose(probs: &[(String, f32)], usual: &str) -> Option<&'static str> {
    let of = |c: &str| probs.iter().find(|(k, _)| k == c).map(|(_, p)| *p).unwrap_or(0.0);
    if of(usual) >= 0.3 {
        return known(usual);
    }
    let best = probs.iter().max_by(|a, b| a.1.total_cmp(&b.1))?;
    if best.1 >= 0.5 { known(&best.0) } else { known(usual).or_else(|| known(&best.0)) }
}

// ---------- cleaning what the engine writes ----------

/// Sentences Whisper learnt from film subtitles and writes over noise.
const GHOSTS: &[&str] = &[
    "amara.org", "subtítulos realizados por", "subtítulos por la comunidad", "subtítulos creados por", "gracias por ver el video", "gracias por ver el vídeo", "suscríbete al canal",
    "subtítols per", "subtítols realitzats", "sous-titrage", "sous-titres réalisés", "merci d'avoir regardé", "untertitel der", "untertitel im auftrag", "untertitel von", "vielen dank für's zuschauen",
    "sottotitoli creati", "sottotitoli e revisione", "legendas pela comunidade", "obrigado por assistir", "thanks for watching", "thank you for watching", "subtitles by the", "please subscribe",
    "редактор субтитров", "субтитры сделал", "продолжение следует", "字幕由", "请不吝点赞", "ご視聴ありがとうございました", "시청해주셔서 감사합니다",
];

/// Hesitations, by language: "um" is one in English and a word in German.
fn fillers(lang: &str) -> &'static [&'static str] {
    match lang {
        "es" | "ca" | "gl" => &["eh", "ehh", "ehm", "em", "emm", "mm", "mmm", "hmm", "ehmm"],
        "en" => &["um", "umm", "uh", "uhh", "uhm", "er", "erm", "mm", "mmm", "hmm"],
        "fr" => &["euh", "euhm", "heu", "hum", "mmm", "hmm"],
        "de" => &["äh", "ähm", "öh", "öhm", "hm", "hmm", "mmm"],
        "it" => &["ehm", "eh", "mmm", "hmm"],
        "pt" => &["hum", "ahn", "hã", "ehm", "mmm", "hmm"],
        _ => &["mmm", "hmm"],
    }
}

fn drop_fillers(s: &str, lang: &str) -> String {
    let list = fillers(lang);
    let mut out: Vec<String> = vec![];
    let mut capital = false;
    for w in s.split(' ') {
        // "¿eh?" at the end of a question is not a hesitation
        let bare = w.trim_end_matches(|c| matches!(c, ',' | '.' | '…')).trim_start_matches('…');
        if !bare.is_empty() && list.contains(&bare.to_lowercase().as_str()) {
            let start = out.last().map(|p| p.ends_with(['.', '?', '!', '…'])).unwrap_or(true);
            capital = capital || start && bare.chars().next().is_some_and(char::is_uppercase);
            if w.ends_with('.') {
                if let Some(p) = out.last_mut() {
                    let t = p.trim_end_matches(',').to_string();
                    *p = if t.ends_with(['.', '?', '!', '…']) { t } else { t + "." };
                }
            }
            continue;
        }
        out.push(if std::mem::take(&mut capital) { upper(w) } else { w.to_string() });
    }
    out.join(" ").trim().to_string()
}

pub fn upper(s: &str) -> String {
    let mut done = false;
    s.chars()
        .flat_map(|c| {
            if !done && c.is_alphabetic() {
                done = true;
                c.to_uppercase().collect::<Vec<_>>()
            } else {
                vec![c]
            }
        })
        .collect()
}

/// The engine sometimes gets stuck and says the same thing over and over.
fn unloop(s: &str) -> String {
    let w: Vec<&str> = s.split_whitespace().collect();
    let key = |x: &str| x.trim_matches(|c: char| !c.is_alphanumeric()).to_lowercase();
    let k: Vec<String> = w.iter().map(|x| key(x)).collect();
    let mut i = 0;
    let mut out: Vec<&str> = vec![];
    while i < w.len() {
        let mut jumped = false;
        for n in (1..=((w.len() - i) / 2).min(40)).rev() {
            let mut times = 1;
            while i + n * (times + 1) <= w.len() && k[i..i + n] == k[i + n * times..i + n * (times + 1)] {
                times += 1;
            }
            // people do repeat a word or two ("muy, muy"), but not whole phrases
            if times >= if n >= 5 { 2 } else { 4 } {
                out.extend(&w[i..i + n]);
                i += n * times;
                jumped = true;
                break;
            }
        }
        if !jumped {
            out.push(w[i]);
            i += 1;
        }
    }
    out.join(" ")
}

pub fn tidy(raw: &str, lang: &str) -> String {
    let mut s = raw.replace(['\n', '\r'], " ");
    // sounds in brackets: [Música], (risas), ♪
    for (a, b) in [('[', ']'), ('(', ')'), ('*', '*')] {
        while let Some(i) = s.find(a) {
            let Some(j) = s[i + a.len_utf8()..].find(b) else { break };
            let inside = &s[i + a.len_utf8()..i + a.len_utf8() + j];
            if a == '(' && (inside.split_whitespace().count() > 3 || inside.chars().any(|c| c.is_ascii_digit())) {
                break;
            }
            s.replace_range(i..i + a.len_utf8() + j + b.len_utf8(), " ");
        }
    }
    let s = s.replace(['♪', '♫', '♬'], " ").split_whitespace().collect::<Vec<_>>().join(" ");
    let low = s.to_lowercase();
    if s.chars().count() < 120 && GHOSTS.iter().any(|g| low.contains(g)) {
        return String::new();
    }
    let s = drop_fillers(&unloop(&s), lang);
    if s.chars().any(char::is_alphanumeric) { s } else { String::new() }
}

/// The end of a text, from a whole word.
/// Words a sentence never ends with: after them, the speaker was thinking.
const GOES_ON: &str = " a al ante con contra de del desde durante e el en entre es hacia hasta la las lo los mas mi mis muy o para pero por porque que se segun si sin sobre su sus tu tus u un una unas uno unos y the an and are as at because but by for from his her if in into is my of on or our so that their to was we with your i amb els les una unes i dels als per pels ses do da dos das ao os as no na nos nas um uma com e le les des du et un une dans pour sur avec au aux der die das den dem ein eine einen und oder mit von zu im am auf il lo gli della dei di che con per ";

/// A pause ends a sentence, unless its last word asks for more.
fn close(t: &str, lang: &str) -> String {
    let Some(last) = t.chars().next_back() else { return String::new() };
    if !last.is_alphanumeric() || matches!(lang, "th" | "lo" | "my" | "km" | "bo") {
        return t.to_string();
    }
    let word: String = t.rsplit(|c: char| !c.is_alphanumeric()).next().unwrap_or("").to_lowercase();
    let word: String = word.chars().map(|c| match c { 'á' => 'a', 'é' => 'e', 'ó' => 'o', 'ú' => 'u', c => c }).collect();
    if GOES_ON.contains(&format!(" {word} ")) {
        return t.to_string();
    }
    format!("{t}{}", match lang { "zh" | "ja" | "yue" => "。", "hi" | "bn" | "ne" | "mr" | "sa" | "as" => "।", "ur" => "۔", "hy" => "։", _ => "." })
}

fn tail(s: &str, max: usize) -> String {
    let n = s.chars().count();
    if n <= max {
        return s.trim().to_string();
    }
    // one more, to know if the cut falls between two words
    let t: String = s.chars().skip(n - max - 1).collect();
    t.split_once(' ').map(|(_, r)| r).unwrap_or(&t).trim().to_string()
}

// ---------- the engine ----------

struct Srv {
    child: Child,
    port: u16,
    key: String,
    model: &'static str,
    ready: bool,
}

pub struct Voice {
    ai: Arc<Ai>,
    /// The engine that shares its libraries with the AI, and the stand-alone
    /// one some releases ship instead.
    bins: [PathBuf; 2],
    srv: Mutex<Option<Srv>>,
    used: Mutex<Instant>,
    lock: tokio::sync::Mutex<()>,
    level: AtomicU8,
    session: Mutex<Option<Arc<Session>>>,
}

/// What someone is dictating right now.
struct Session {
    id: String,
    live: Mutex<Live>,
    bell: tokio::sync::Notify,
    done: tokio::sync::Notify,
}

struct Live {
    seg: Segmenter,
    /// Finished passages waiting for the engine. They are cut as the audio
    /// arrives, so a slow computer finds the same pauses as a fast one.
    queue: std::collections::VecDeque<Passage>,
    /// How long a passage may grow, in milliseconds.
    room: usize,
    closed: bool,
    cancelled: bool,
    finished: Option<Result<String, String>>,
}

/// How to write a dictation.
#[derive(Clone, Default)]
pub struct Style {
    /// A fixed language, or none to recognise it.
    pub lang: Option<String>,
    /// The language this person usually speaks.
    pub usual: String,
    /// What the note says just before, and its language.
    pub before: String,
    pub before_lang: String,
}

struct Heard {
    text: String,
    took: Duration,
}

const IDLE: Duration = Duration::from_secs(240);

impl Voice {
    pub fn new(ai: Arc<Ai>, bins: [PathBuf; 2]) -> Arc<Self> {
        let v = Arc::new(Voice {
            ai,
            bins,
            srv: Mutex::new(None),
            used: Mutex::new(Instant::now()),
            lock: Default::default(),
            level: AtomicU8::new(0),
            session: Mutex::new(None),
        });
        ai::reap(&v.pid_file(), &v.bins);
        let w = Arc::downgrade(&v);
        std::thread::spawn(move || loop {
            std::thread::sleep(Duration::from_secs(20));
            let Some(v) = w.upgrade() else { break };
            let idle = v.used.lock().unwrap().elapsed() > IDLE && v.session.lock().unwrap().is_none();
            if idle && v.srv.lock().unwrap().is_some() {
                v.stop();
            }
        });
        v
    }

    fn pid_file(&self) -> PathBuf {
        self.ai.models_dir.join("voice.pid")
    }

    pub fn engine(&self) -> bool {
        self.bins.iter().any(|b| b.exists())
    }

    /// The best voice model already in the computer.
    pub fn model(&self) -> Option<&'static ai::Model> {
        ai::VOICES.iter().find(|m| self.ai.installed(m))
    }

    pub fn status(&self) -> Value {
        let gpu = self.ai.gpu_known().map(|g| g.vram_mb).unwrap_or(0);
        let rec = ai::recommended_voice(ai::ram_gb(), gpu, ai::logical_cores());
        json!({
            "engine": self.engine(),
            "model": self.model().map(|m| m.id),
            "recommended": rec,
            "models": ai::VOICES.iter().map(|m| json!({
                "id": m.id, "name": m.name, "bytes": self.ai.size_of(m), "installed": self.ai.installed(m), "recommended": m.id == rec,
            })).collect::<Vec<_>>(),
            "running": self.srv.lock().unwrap().is_some(),
            "gpu": self.level.load(Ordering::Relaxed) == 0 && self.ai.gpu_known().is_some(),
        })
    }

    pub fn stop(&self) {
        if let Some(mut s) = self.srv.lock().unwrap().take() {
            let _ = s.child.kill();
            let _ = s.child.wait();
        }
        let _ = std::fs::remove_file(self.pid_file());
    }

    /// Ways of starting the engine, best first: with the graphics card, only
    /// with the processor, and the stand-alone engine.
    fn ways(&self) -> Vec<(PathBuf, bool)> {
        let mut w = vec![];
        if self.bins[0].exists() {
            if self.ai.gpu().is_some() {
                w.push((self.bins[0].clone(), true));
            }
            w.push((self.bins[0].clone(), false));
        }
        if self.bins[1].exists() {
            w.push((self.bins[1].clone(), false));
        }
        w
    }

    pub async fn warm(&self) -> Result<(), String> {
        self.ensure().await.map(|_| ())
    }

    async fn ensure(&self) -> Result<(u16, String), String> {
        let _one = self.lock.lock().await;
        let m = self.model().ok_or("voice-model")?;
        {
            let mut g = self.srv.lock().unwrap();
            if let Some(s) = g.as_mut() {
                if s.ready && s.model == m.id && matches!(s.child.try_wait(), Ok(None)) {
                    return Ok((s.port, s.key.clone()));
                }
            }
        }
        self.stop();
        let ways = self.ways();
        if ways.is_empty() {
            return Err("voice-engine".into());
        }
        let first = (self.level.load(Ordering::Relaxed) as usize).min(ways.len() - 1);
        let mut last = String::new();
        for (i, (bin, gpu)) in ways.iter().enumerate().skip(first) {
            match self.start(bin, *gpu, m).await {
                Ok(v) => {
                    self.level.store(i as u8, Ordering::Relaxed);
                    return Ok(v);
                }
                Err(e) => last = e,
            }
        }
        Err(last)
    }

    async fn start(&self, bin: &PathBuf, gpu: bool, m: &'static ai::Model) -> Result<(u16, String), String> {
        let port = ai::free_port()?;
        let key: String = (0..32).map(|_| format!("{:x}", rand::random::<u8>() % 16)).collect();
        let threads = ai::cores().clamp(1, 12).to_string();
        let mut cmd = Command::new(bin);
        cmd.arg("-m")
            .arg(self.ai.path_of(m))
            .args(["--host", "127.0.0.1", "--port", &port.to_string(), "--request-path", &format!("/{key}")])
            .args(["-t", &threads, "-nt", "-nlp", "-sns", "-l", "auto"])
            .args(if gpu { &[][..] } else { &["-ng"][..] })
            .stdin(Stdio::null());
        match std::fs::File::create(self.ai.models_dir.join("voice.log")) {
            Ok(f) => {
                cmd.stdout(Stdio::null()).stderr(Stdio::from(f));
            }
            Err(_) => {
                cmd.stdout(Stdio::null()).stderr(Stdio::null());
            }
        }
        if let Some(d) = bin.parent() {
            cmd.current_dir(d);
        }
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        let child = cmd.spawn().map_err(|e| format!("No se pudo iniciar el motor de voz: {e}"))?;
        let _ = std::fs::write(self.pid_file(), child.id().to_string());
        *self.srv.lock().unwrap() = Some(Srv { child, port, key: key.clone(), model: m.id, ready: false });
        let web = local()?;
        let t0 = Instant::now();
        loop {
            tokio::time::sleep(Duration::from_millis(80)).await;
            let alive = matches!(self.srv.lock().unwrap().as_mut().map(|s| s.child.try_wait()), Some(Ok(None)));
            if !alive || t0.elapsed() > Duration::from_secs(90) {
                self.stop();
                return Err("El motor de voz no ha podido arrancar".into());
            }
            let up = web.get(format!("http://127.0.0.1:{port}/{key}/health")).timeout(Duration::from_secs(2)).send().await.map(|r| r.status().is_success()).unwrap_or(false);
            if up {
                break;
            }
        }
        *self.used.lock().unwrap() = Instant::now();
        if gpu {
            // the first run prepares the graphics card and shows that it works
            let hum: Vec<f32> = (0..RATE).map(|i| (i as f32 * 0.05).sin() * 0.001).collect();
            if let Err(e) = self.ask(port, &key, &hum, &[("language", "en"), ("temperature_inc", "0")], Duration::from_secs(40)).await {
                self.stop();
                return Err(e);
            }
        }
        if let Some(s) = self.srv.lock().unwrap().as_mut() {
            s.ready = true;
        }
        Ok((port, key))
    }

    async fn ask(&self, port: u16, key: &str, pcm: &[f32], fields: &[(&str, &str)], limit: Duration) -> Result<Value, String> {
        let edge = format!("kerno{:016x}", rand::random::<u64>());
        let mut body: Vec<u8> = Vec::with_capacity(pcm.len() * 2 + 2048);
        for (k, v) in fields.iter().chain([("response_format", "verbose_json"), ("temperature", "0")].iter()) {
            body.extend(format!("--{edge}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n").bytes());
        }
        body.extend(format!("--{edge}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"voice.wav\"\r\nContent-Type: audio/wav\r\n\r\n").bytes());
        body.extend(wav(pcm));
        body.extend(format!("\r\n--{edge}--\r\n").bytes());
        let r = local()?
            .post(format!("http://127.0.0.1:{port}/{key}/inference"))
            .header("Content-Type", format!("multipart/form-data; boundary={edge}"))
            .timeout(limit)
            .body(body)
            .send()
            .await
            .map_err(|_| "El motor de voz no responde".to_string())?;
        if !r.status().is_success() {
            return Err("El motor de voz no ha podido escribir esto".into());
        }
        r.json().await.map_err(|e| e.to_string())
    }

    /// One request; if the engine has fallen over, once more in a safer way.
    async fn run(&self, pcm: &[f32], fields: &[(&str, &str)]) -> Result<Value, String> {
        let limit = Duration::from_secs(45 + 6 * (pcm.len() / RATE) as u64);
        let mut last = String::new();
        for _ in 0..3 {
            let (port, key) = self.ensure().await?;
            *self.used.lock().unwrap() = Instant::now();
            match self.ask(port, &key, pcm, fields, limit).await {
                Ok(v) => {
                    *self.used.lock().unwrap() = Instant::now();
                    return Ok(v);
                }
                Err(e) => {
                    last = e;
                    self.stop();
                    let lv = self.level.load(Ordering::Relaxed);
                    if (lv as usize) + 1 < self.ways().len() {
                        self.level.store(lv + 1, Ordering::Relaxed);
                    }
                }
            }
        }
        Err(last)
    }

    /// Which language is spoken, looking only at the first seconds.
    async fn language(&self, pcm: &[f32], usual: &str) -> Option<&'static str> {
        let part = &pcm[..pcm.len().min(4 * RATE)];
        let v = self.run(part, &[("detect_language", "true"), ("no_language_probabilities", "false"), ("audio_ctx", &span(part, 500)[..])]).await.ok()?;
        let probs: Vec<(String, f32)> = v["language_probabilities"].as_object()?.iter().map(|(k, p)| (k.clone(), p.as_f64().unwrap_or(0.0) as f32)).collect();
        choose(&probs, usual).or_else(|| code_of(v["detected_language"].as_str()?))
    }

    async fn write(&self, pcm: &[f32], lang: &str, before: &str, last: bool, fast: bool) -> Result<Heard, String> {
        let t0 = Instant::now();
        // a graphics card reads the whole window at no cost, and that is what works best
        let fast_card = self.level.load(Ordering::Relaxed) == 0 && self.ai.gpu_known().is_some();
        let ctx = span(pcm, if fast_card { 0 } else { self.model().map(|m| m.ctx as usize).unwrap_or(0) });
        // Chinese: the script of the text before decides the script of the answer
        let before = if lang == "zh" && before.is_empty() { "以下是普通话的句子。" } else { before };
        let (beam, retry) = (if last && fast { "5" } else { "1" }, if last { "0.2" } else { "0" });
        let v = self
            .run(pcm, &[("language", lang), ("prompt", before), ("audio_ctx", &ctx), ("beam_size", beam), ("best_of", if last { "3" } else { "1" }), ("temperature_inc", retry), ("no_language_probabilities", "true")])
            .await?;
        let text = v["segments"]
            .as_array()
            .map(|s| {
                s.iter()
                    // what the engine itself takes for noise is left out
                    .filter(|x| !(x["no_speech_prob"].as_f64().unwrap_or(0.0) > 0.85 && x["avg_logprob"].as_f64().unwrap_or(0.0) < -0.8))
                    .filter_map(|x| x["text"].as_str())
                    .collect::<String>()
            })
            .unwrap_or_else(|| v["text"].as_str().unwrap_or("").to_string());
        Ok(Heard { text: tidy(&text, lang), took: t0.elapsed() })
    }

    // ---------- live dictation ----------

    pub fn open(self: &Arc<Self>, emit: Arc<Emit>, id: String, style: Style) -> Result<(), String> {
        if !self.engine() {
            return Err("voice-engine".into());
        }
        if self.model().is_none() {
            return Err("voice-model".into());
        }
        let s = Arc::new(Session {
            id,
            live: Mutex::new(Live { seg: Segmenter::new(), queue: Default::default(), room: 24_000, closed: false, cancelled: false, finished: None }),
            bell: Default::default(),
            done: Default::default(),
        });
        if let Some(old) = self.session.lock().unwrap().replace(s.clone()) {
            old.live.lock().unwrap().cancelled = true;
            old.bell.notify_one();
        }
        let v = self.clone();
        tokio::spawn(async move {
            let r = v.follow(&emit, &s, style).await;
            if let Err(e) = &r {
                emit("dictation", json!({"id": s.id, "error": e}));
            }
            s.live.lock().unwrap().finished = Some(r);
            s.done.notify_one();
            let mut cur = v.session.lock().unwrap();
            if cur.as_ref().is_some_and(|c| Arc::ptr_eq(c, &s)) {
                *cur = None;
            }
            *v.used.lock().unwrap() = Instant::now();
        });
        Ok(())
    }

    fn current(&self, id: &str) -> Option<Arc<Session>> {
        self.session.lock().unwrap().clone().filter(|s| s.id == id)
    }

    /// More audio: 16-bit samples, 16 kHz, one channel. Says if someone speaks.
    pub fn push(&self, id: &str, bytes: &[u8]) -> Result<bool, String> {
        let s = self.current(id).ok_or("closed")?;
        let pcm: Vec<f32> = bytes.chunks_exact(2).map(|b| i16::from_le_bytes([b[0], b[1]]) as f32 / 32_768.0).collect();
        let mut l = s.live.lock().unwrap();
        l.seg.push(&pcm);
        let room = l.room;
        if let Some(p) = l.seg.cut(room, false) {
            l.queue.push_back(p);
        }
        let speaking = l.seg.speaking();
        drop(l);
        s.bell.notify_one();
        Ok(speaking)
    }

    /// Ends the dictation and waits for its last words.
    pub async fn close(&self, id: &str) -> Result<String, String> {
        let Some(s) = self.current(id) else { return Ok(String::new()) };
        {
            let mut l = s.live.lock().unwrap();
            if let Some(p) = l.seg.cut(0, true) {
                l.queue.push_back(p);
            }
            l.closed = true;
        }
        s.bell.notify_one();
        loop {
            if let Some(r) = s.live.lock().unwrap().finished.clone() {
                return r;
            }
            s.done.notified().await;
        }
    }

    pub fn cancel(&self, id: &str) {
        if let Some(s) = self.current(id) {
            s.live.lock().unwrap().cancelled = true;
            s.bell.notify_one();
        }
    }

    async fn follow(&self, emit: &Arc<Emit>, s: &Session, style: Style) -> Result<String, String> {
        self.warm().await?;
        emit("dictation", json!({"id": s.id, "ready": true}));
        let mut w = Writer::new(style);
        let mut partial = (0usize, String::new()); // voice heard and text of the last draft
        let mut cost = Duration::from_millis(600);
        let mut next = Instant::now();
        loop {
            enum Do {
                Wait,
                Draft(Vec<f32>, usize, usize),
                End(Passage),
                Over,
            }
            let job = {
                let mut l = s.live.lock().unwrap();
                if l.cancelled {
                    return Ok(String::new());
                }
                // a slower computer gets shorter passages, so it never falls behind
                l.room = if cost < Duration::from_millis(1500) { 24_000 } else { 14_000 };
                if let Some(p) = l.queue.pop_front() {
                    Do::End(p)
                } else if l.closed {
                    Do::Over
                } else {
                    let heard = l.seg.voice();
                    let news = heard.saturating_sub(partial.0);
                    let pause = l.seg.quiet_ms() >= 320 && news > 0;
                    if l.seg.started() && Instant::now() >= next && (pause || news >= 18 && cost < Duration::from_secs(4)) {
                        Do::Draft(l.seg.now(), heard, l.seg.gap_before())
                    } else {
                        Do::Wait
                    }
                }
            };
            match job {
                Do::Wait => {
                    let _ = tokio::time::timeout(Duration::from_millis(120), s.bell.notified()).await;
                }
                Do::Draft(pcm, heard, gap) => {
                    let h = w.draft(self, &pcm).await?;
                    cost = (cost + h.took) / 2;
                    next = Instant::now() + (h.took / 2).max(Duration::from_millis(200));
                    partial = (heard, h.text.clone());
                    if s.live.lock().unwrap().cancelled {
                        return Ok(String::new());
                    }
                    let e = w.shape(h.text, gap);
                    emit("dictation", json!({"id": s.id, "n": e.n, "text": e.text, "line": e.line, "join": e.join, "lang": w.lang}));
                }
                Do::End(p) => {
                    // nothing new since the last draft: on a slow computer, it stands
                    let ready = (partial.0 == p.voice && cost > Duration::from_millis(1200)).then(|| std::mem::take(&mut partial.1));
                    let e = w.end(self, p, ready, cost < Duration::from_millis(1500)).await?;
                    partial = (0, String::new());
                    if s.live.lock().unwrap().cancelled {
                        return Ok(String::new());
                    }
                    emit("dictation", json!({"id": s.id, "n": e.n, "text": e.text, "final": true, "line": e.line, "join": e.join, "lang": w.lang}));
                }
                Do::Over => return Ok(w.all),
            }
        }
    }

    // ---------- a whole recording ----------

    /// Writes a finished recording, reporting how much of it is done.
    pub async fn file(&self, emit: &Emit, id: &str, bytes: &[u8], style: Style) -> Result<Value, String> {
        self.warm().await?;
        let total = (bytes.len() / 2).max(1);
        let mut seg = Segmenter::new();
        let mut w = Writer::new(style);
        let mut fast = true;
        let mut text = String::new();
        for (i, part) in bytes.chunks(STEP * 2 * 8).enumerate() {
            seg.push(&part.chunks_exact(2).map(|b| i16::from_le_bytes([b[0], b[1]]) as f32 / 32_768.0).collect::<Vec<_>>());
            let at = ((i + 1) * STEP * 8).min(total);
            if let Some(p) = seg.cut(22_000, at == total) {
                let secs = p.pcm.len() as f32 / RATE as f32;
                let t0 = Instant::now();
                let e = w.end(self, p, None, fast).await?;
                fast = t0.elapsed().as_secs_f32() < (secs * 0.3).max(1.0);
                e.add_to(&mut text);
                emit("voice-progress", json!({"id": id, "done": at, "total": total, "text": text}));
            }
        }
        Ok(json!({"text": text, "lang": w.lang}))
    }
}

struct End {
    n: usize,
    text: String,
    /// Starts on a new line.
    line: bool,
    /// Goes on with the previous sentence, which was not over.
    join: bool,
}

impl End {
    fn add_to(&self, all: &mut String) {
        if self.text.is_empty() {
            return;
        }
        if self.join {
            while all.ends_with(['.', '…']) {
                all.pop();
            }
        }
        if !all.is_empty() {
            all.push_str(if self.line { "\n" } else { " " });
        }
        all.push_str(&self.text);
    }
}

/// Keeps the thread between one passage and the next.
struct Writer {
    style: Style,
    lang: String,
    /// The language of this passage has been recognised.
    sure: bool,
    all: String,
    all_lang: String,
    count: usize,
}

impl Writer {
    fn new(style: Style) -> Self {
        let lang = style.lang.clone().filter(|l| known(l).is_some()).unwrap_or_else(|| known(&style.usual).unwrap_or("en").to_string());
        Writer { style, lang, sure: false, all: String::new(), all_lang: String::new(), count: 0 }
    }

    async fn listen(&mut self, v: &Voice, pcm: &[f32]) {
        if self.style.lang.is_none() && !self.sure && pcm.len() >= RATE * 2 {
            if let Some(l) = v.language(pcm, &self.lang).await {
                self.lang = l.to_string();
            }
            self.sure = true;
        }
    }

    /// The text before this passage. Without its last full stop, the engine
    /// decides by itself whether the sentence was really over.
    /// Text in another language would make it translate instead of write.
    fn before(&self) -> String {
        let same = if self.all.is_empty() { self.style.before_lang.is_empty() || self.style.before_lang == self.lang } else { self.all_lang == self.lang };
        if !same {
            return String::new();
        }
        let t = if self.all.is_empty() { tail(&self.style.before, 220) } else { tail(&self.all.replace('\n', " "), 220) };
        // the engine copies the style of this text: without punctuation in it,
        // it would write without punctuation
        let open = t.trim_end_matches(['.', '…']);
        if open.contains([',', '.', ';', ':', '?', '!']) {
            open.to_string()
        } else if t.ends_with(['.', '?', '!', '…']) || t.is_empty() {
            t
        } else {
            t + "."
        }
    }

    async fn draft(&mut self, v: &Voice, pcm: &[f32]) -> Result<Heard, String> {
        self.listen(v, pcm).await;
        v.write(pcm, &self.lang, &self.before(), false, false).await
    }

    /// How a passage continues what was said before: after a long silence it
    /// starts a new line, and in lower case it goes on with the same sentence.
    fn shape(&self, text: String, gap_ms: usize) -> End {
        let first = self.all.is_empty();
        let line = !first && gap_ms >= 3_000 && self.all.ends_with(['.', '?', '!', '…', '。', '？', '！']);
        let goes_on = text.chars().find(|c| c.is_alphabetic()).is_some_and(char::is_lowercase);
        let alone = line || first && self.style.before.trim().is_empty();
        End { n: self.count, line, join: !line && !first && goes_on, text: if alone { upper(&text) } else { text } }
    }

    async fn end(&mut self, v: &Voice, p: Passage, ready: Option<String>, fast: bool) -> Result<End, String> {
        self.listen(v, &p.pcm).await;
        let text = match ready {
            Some(t) => t,
            None => v.write(&p.pcm, &self.lang, &self.before(), true, fast).await?.text,
        };
        self.sure = false;
        let text = if p.paused { close(&text, &self.lang) } else { text };
        let e = self.shape(text, p.gap_ms);
        e.add_to(&mut self.all);
        if !e.text.is_empty() {
            self.all_lang = self.lang.clone();
        }
        self.count += 1;
        Ok(e)
    }
}

/// How much of the engine's 30-second window this audio needs. `least` is
/// the smallest the model works well with; zero always uses it whole.
fn span(pcm: &[f32], least: usize) -> String {
    if least == 0 {
        return "0".into();
    }
    (pcm.len() * 50 / RATE + 128).max(least).min(1500).to_string()
}

fn local() -> Result<reqwest::Client, String> {
    reqwest::Client::builder().no_proxy().build().map_err(|e| e.to_string())
}

fn wav(pcm: &[f32]) -> Vec<u8> {
    let n = (pcm.len() * 2) as u32;
    let mut o = Vec::with_capacity(44 + pcm.len() * 2);
    o.extend(b"RIFF");
    o.extend((36 + n).to_le_bytes());
    o.extend(b"WAVEfmt ");
    o.extend(16u32.to_le_bytes());
    o.extend(1u16.to_le_bytes());
    o.extend(1u16.to_le_bytes());
    o.extend((RATE as u32).to_le_bytes());
    o.extend((RATE as u32 * 2).to_le_bytes());
    o.extend(2u16.to_le_bytes());
    o.extend(16u16.to_le_bytes());
    o.extend(b"data");
    o.extend(n.to_le_bytes());
    o.extend(pcm.iter().flat_map(|v| ((v.clamp(-1.0, 1.0) * 32_767.0) as i16).to_le_bytes()));
    o
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_usual_language_wins_when_it_is_plausible() {
        let p = |v: &[(&str, f32)]| v.iter().map(|(a, b)| (a.to_string(), *b)).collect::<Vec<_>>();
        assert_eq!(choose(&p(&[("gl", 0.5), ("es", 0.4)]), "es"), Some("es"));
        assert_eq!(choose(&p(&[("ca", 0.93), ("es", 0.05)]), "es"), Some("ca"));
        assert_eq!(choose(&p(&[("en", 0.98)]), "es"), Some("en"));
        assert_eq!(choose(&p(&[("nn", 0.2), ("da", 0.2)]), "es"), Some("es"));
        assert_eq!(code_of("spanish"), Some("es"));
        assert_eq!(code_of("haitian creole"), Some("ht"));
    }

    #[test]
    fn what_the_engine_writes_is_cleaned() {
        assert_eq!(tidy(" Eh, mañana tengo, eh, una reunión.", "es"), "Mañana tengo, una reunión.");
        assert_eq!(tidy("Tengo que llamar a Marta, mmm.", "es"), "Tengo que llamar a Marta.");
        assert_eq!(tidy("Está bien, ¿eh?", "es"), "Está bien, ¿eh?");
        assert_eq!(tidy("Um das zu tun, ähm, brauche ich Zeit.", "de"), "Um das zu tun, brauche ich Zeit.");
        assert_eq!(tidy("Um, I think so.", "en"), "I think so.");
        assert_eq!(tidy("Preciso de um carro.", "pt"), "Preciso de um carro.");
        assert_eq!(tidy("[Música] ♪", "es"), "");
        assert_eq!(tidy("(risas) Vale, sigo.", "es"), "Vale, sigo.");
        assert_eq!(tidy("El plazo (del 3 al 5) no cambia.", "es"), "El plazo (del 3 al 5) no cambia.");
        assert_eq!(tidy("Subtítulos realizados por la comunidad de Amara.org", "es"), "");
        assert_eq!(tidy(" ... ", "es"), "");
        let once = "La fotosíntesis convierte la luz en energía.";
        assert_eq!(tidy(&format!("{once} {once} {once}"), "es"), once);
        assert_eq!(tidy("Es muy, muy importante.", "es"), "Es muy, muy importante.");
    }

    #[test]
    fn a_pause_ends_the_sentence() {
        assert_eq!(close("Hoy hemos hablado del lanzamiento", "es"), "Hoy hemos hablado del lanzamiento.");
        assert_eq!(close("Voy a llamar a", "es"), "Voy a llamar a");
        assert_eq!(close("Creo que sí", "es"), "Creo que sí.");
        assert_eq!(close("¿Qué tal?", "es"), "¿Qué tal?");
        assert_eq!(close("We need to talk to the", "en"), "We need to talk to the");
        assert_eq!(close("会議は三時です", "ja"), "会議は三時です。");
        assert_eq!(close("", "es"), "");
    }

    #[test]
    fn passages_are_put_together() {
        let e = |t: &str, line, join| End { n: 0, text: t.into(), line, join };
        let mut s = String::new();
        e("Mañana tengo que.", false, false).add_to(&mut s);
        e("llamar a Marta.", false, true).add_to(&mut s);
        e("Comprar pan.", true, false).add_to(&mut s);
        e("", false, false).add_to(&mut s);
        e("Y leche.", false, false).add_to(&mut s);
        assert_eq!(s, "Mañana tengo que llamar a Marta.\nComprar pan. Y leche.");
        assert_eq!(tail("uno dos tres cuatro", 11), "tres cuatro");
        assert_eq!(upper("¿qué tal?"), "¿Qué tal?");
    }

    #[test]
    fn silence_never_starts_a_passage() {
        let mut s = Segmenter::new();
        for _ in 0..200 {
            s.push(&[0.0; 1000]);
        }
        assert!(!s.started() && s.take(false).is_none() && s.len_ms() < 1000);
    }

    // ----- with the real engine: KERNO_WHISPER, KERNO_VOICE_MODELS and a
    // recording in KERNO_VOICE_WAV. `cargo test lab -- --ignored --nocapture`

    fn lab() -> (Arc<Voice>, Vec<u8>) {
        let dir = PathBuf::from(std::env::var("KERNO_VOICE_MODELS").unwrap());
        let ai = Ai::new(dir, PathBuf::from("none"));
        let v = Voice::new(ai, [PathBuf::from(std::env::var("KERNO_WHISPER").unwrap()), PathBuf::from("none")]);
        let f = std::fs::read(std::env::var("KERNO_VOICE_WAV").unwrap()).unwrap();
        (v, f[44..].to_vec())
    }
    fn style() -> Style {
        let e = |k: &str| std::env::var(k).ok();
        Style { lang: e("LAB_LANG"), usual: e("LAB_USUAL").unwrap_or("es".into()), before: e("LAB_BEFORE").unwrap_or_default(), before_lang: "es".into() }
    }

    #[tokio::test(flavor = "multi_thread")]
    #[ignore]
    async fn lab_live() {
        let (v, b) = lab();
        v.warm().await.unwrap();
        let t0 = Instant::now();
        let emit: Arc<Emit> = Arc::new(move |_: &str, d: Value| println!("{:6.2}  {d}", t0.elapsed().as_secs_f32()));
        v.open(emit, "x".into(), style()).unwrap();
        for p in b.chunks(3200) {
            v.push("x", p).unwrap();
            tokio::time::sleep(Duration::from_millis(100)).await;
        }
        println!("{:6.2}  stop", t0.elapsed().as_secs_f32());
        println!("{:?}", v.close("x").await);
        println!("{:6.2}  end", t0.elapsed().as_secs_f32());
        v.stop();
    }

    #[tokio::test(flavor = "multi_thread")]
    #[ignore]
    async fn lab_file() {
        let (v, b) = lab();
        let t0 = Instant::now();
        println!("Ok {:?}", v.file(&|_, _| (), "x", &b, style()).await);
        println!("{:6.2}  end", t0.elapsed().as_secs_f32());
        v.stop();
    }

    #[test]
    #[ignore]
    fn lab_passages() {
        let (_, b) = lab();
        let mut s = Segmenter::new();
        let mut at = 0;
        for p in b.chunks(1024) {
            s.push(&p.chunks_exact(2).map(|b| i16::from_le_bytes([b[0], b[1]]) as f32 / 32768.0).collect::<Vec<_>>());
            at += p.len() / 2;
            if s.quiet_ms() >= 700 || at * 2 >= b.len() {
                if let Some(p) = s.take(false) {
                    println!("{:6.2}s  {:5.2}s of audio, {} ms with voice, {} ms of silence before", at as f32 / 16000.0, p.pcm.len() as f32 / 16000.0, p.voice * MS, p.gap_ms);
                }
            }
        }
    }
}
