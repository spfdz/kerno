//! Local AI. A small open model (Qwen3, Apache 2.0) runs inside the
//! computer through llama.cpp's server, which Kerno starts on demand on
//! 127.0.0.1 with a random key and stops after a few idle minutes to give
//! the memory back. No note ever leaves the device.

use crate::guard;
use futures_util::StreamExt;
use serde::Serialize;
use serde_json::{json, Value};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tokio::io::AsyncWriteExt;

/// How this module talks to the window: an event name and its data.
pub type Emit = dyn Fn(&str, Value) + Send + Sync;

/// Why a download stopped.
enum Halt {
    Cancelled,
    /// The connection failed or went silent: worth trying again.
    Net,
    Fatal(String),
}

pub struct Model {
    pub id: &'static str,
    pub name: &'static str,
    pub file: &'static str,
    pub url: &'static str,
    pub bytes: u64,
    pub min_ram_gb: u64,
    pub ctx: u32,
    /// Older files of the same model that still count as installed.
    pub alt: &'static [&'static str],
}

pub const MODELS: [Model; 2] = [
    Model {
        id: "ligero",
        name: "Qwen3 1.7B",
        file: "Qwen3-1.7B-Q4_K_M.gguf",
        url: "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf",
        bytes: 1_110_000_000,
        min_ram_gb: 4,
        ctx: 8192,
        alt: &[],
    },
    Model {
        id: "avanzado",
        name: "Qwen3 4B Instruct",
        // IQ4_XS: almost the same quality as Q4_K_M, 230 MB smaller.
        file: "Qwen3-4B-Instruct-2507-IQ4_XS.gguf",
        url: "https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-IQ4_XS.gguf",
        bytes: 2_270_000_000,
        min_ram_gb: 8,
        ctx: 8192,
        alt: &["Qwen3-4B-Instruct-2507-Q4_K_M.gguf"],
    },
];

/// A graphics card the engine can use, as the engine itself reports it.
#[derive(Clone, Serialize)]
pub struct Gpu {
    pub name: String,
    pub vram_mb: u64,
}

/// Parses the output of `llama-server --list-devices`.
pub fn parse_devices(out: &str) -> Option<Gpu> {
    let mut best: Option<Gpu> = None;
    for l in out.lines() {
        let l = l.trim();
        let Some((_, rest)) = l.split_once(": ") else { continue };
        let Some(open) = rest.rfind(" (") else { continue };
        let name = rest[..open].trim().to_string();
        let total: u64 = rest[open + 2..].split(" MiB").next().and_then(|n| n.trim().parse().ok()).unwrap_or(0);
        let low = name.to_lowercase();
        // software renderers and small integrated Intel graphics are slower than the processor
        let weak = low.contains("llvmpipe") || low.contains("basic render") || low.contains("swiftshader")
            || low.contains("uhd graphics") || low.contains("hd graphics") || (low.contains("iris") && !low.contains("max"));
        if weak || total < 2000 {
            continue;
        }
        if best.as_ref().map(|b| total > b.vram_mb).unwrap_or(true) {
            best = Some(Gpu { name, vram_mb: total });
        }
    }
    best
}

const IDLE: Duration = Duration::from_secs(900);

/// The voice models, best first. Both write any of Whisper's 99 languages.
/// `ctx` is the least of the engine's window (1500) they need to work well
/// on the processor: with less, the large one starts to repeat itself.
pub const VOICES: [Model; 2] = [
    Model {
        id: "voz",
        name: "Whisper large-v3 turbo",
        file: "ggml-large-v3-turbo-q5_0.bin",
        url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin",
        bytes: 574_041_195,
        min_ram_gb: 8,
        ctx: 768,
        alt: &[],
    },
    Model {
        id: "voz-ligera",
        name: "Whisper small",
        file: "ggml-small-q5_1.bin",
        url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin",
        bytes: 190_085_487,
        min_ram_gb: 4,
        ctx: 400,
        alt: &[],
    },
];

/// The voice model of versions up to 0.5.5, which nothing uses any more.
const OLD_VOICE: &str = "ggml-base-q5_1.bin";

pub fn model(id: &str) -> Option<&'static Model> {
    MODELS.iter().chain(VOICES.iter()).find(|m| m.id == id)
}

/// The large voice model needs a graphics card, or a very strong processor,
/// to write while someone is still speaking.
pub fn recommended_voice(ram: u64, vram_mb: u64, logical: usize) -> &'static str {
    if ram >= 8 && vram_mb >= 3000 || ram >= 16 && logical >= 20 {
        "voz"
    } else {
        "voz-ligera"
    }
}

struct Server {
    child: Child,
    port: u16,
    key: String,
    model: String,
    /// It has answered at least once, so it can take requests.
    ready: bool,
}

pub struct Ai {
    pub models_dir: PathBuf,
    pub server_bin: PathBuf,
    server: Mutex<Option<Server>>,
    last_used: Mutex<Instant>,
    downloading: Mutex<Option<String>>,
    cancel_dl: AtomicBool,
    stops: Mutex<HashSet<String>>,
    start_lock: tokio::sync::Mutex<()>,
    level: std::sync::atomic::AtomicU8,
    gpu: std::sync::OnceLock<Option<Gpu>>,
    mark: guard::Mark,
    fell: Mutex<Option<String>>,
    /// The last engine that closed by itself was closed by the system.
    killed: AtomicBool,
    /// Only on a phone: watch over how it goes.
    guarded: AtomicBool,
}

#[derive(Serialize)]
pub struct ModelInfo {
    id: &'static str,
    name: &'static str,
    bytes: u64,
    min_ram_gb: u64,
    installed: bool,
    recommended: bool,
}

#[derive(Serialize)]
pub struct Status {
    ram_gb: u64,
    gpu: Option<Gpu>,
    cores: usize,
    models: Vec<ModelInfo>,
    running: Option<String>,
    downloading: Option<String>,
    engine: bool,
}

pub fn ram_gb() -> u64 {
    use sysinfo::{MemoryRefreshKind, RefreshKind, System};
    let s = System::new_with_specifics(RefreshKind::nothing().with_memory(MemoryRefreshKind::everything()));
    // Round to the nearest GB, so a "16 GB" laptop that reports 15.8 counts as 16.
    ((s.total_memory() as f64) / 1_073_741_824.0).round() as u64
}

pub fn logical_cores() -> usize {
    std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4)
}

/// One of the engines, ready to be given its options. On Android its libraries are not found by themselves: the system
/// only looks in its own folders.
pub fn engine(bin: &std::path::Path) -> Command {
    let mut cmd = Command::new(bin);
    if let Some(dir) = bin.parent() {
        cmd.current_dir(dir);
        #[cfg(target_os = "android")]
        cmd.env("LD_LIBRARY_PATH", dir);
    }
    cmd
}

/// The fast cores of a phone. With the small ones too it goes slower: the rest wait for them at every step.
#[cfg(target_os = "android")]
pub fn cores() -> usize {
    let top: Vec<u64> = (0..logical_cores())
        .filter_map(|i| std::fs::read_to_string(format!("/sys/devices/system/cpu/cpu{i}/cpufreq/cpuinfo_max_freq")).ok()?.trim().parse().ok())
        .collect();
    fast_cores(&top, logical_cores())
}

/// Those that reach at least three quarters of the speed of the fastest one.
#[cfg(any(test, target_os = "android"))]
fn fast_cores(speeds: &[u64], all: usize) -> usize {
    match speeds.iter().max() {
        Some(best) => speeds.iter().filter(|s| **s * 4 >= *best * 3).count().clamp(2, 6),
        None => (all / 2).clamp(1, 4),
    }
}

#[cfg(not(target_os = "android"))]
pub fn cores() -> usize {
    sysinfo::System::new()
        .physical_core_count()
        .unwrap_or_else(|| std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4))
        .max(1)
}

/// The best model this computer can run comfortably.
pub fn recommended(ram: u64, _vram_mb: u64) -> &'static str {
    // a phone shares its memory with everything else, and Android closes whoever takes too much
    if ram >= 8 && !cfg!(target_os = "android") {
        "avanzado"
    } else {
        "ligero"
    }
}

/// A phone, where the AI shares its memory with everything else and nobody can add more.
const PHONE: bool = cfg!(target_os = "android");

/// How an answer is coming along, for `trouble`.
struct Beat(Mutex<Beating>);

struct Beating {
    asked: Instant,
    first: Option<Instant>,
    words: u32,
}

impl Beat {
    fn new() -> Self {
        Beat(Mutex::new(Beating { asked: Instant::now(), first: None, words: 0 }))
    }

    fn word(&self) {
        let mut b = self.0.lock().unwrap();
        b.first.get_or_insert_with(Instant::now);
        b.words += 1;
    }
}

/// The system closed it: on Android, because it needs its memory.
fn killed(st: &std::process::ExitStatus) -> bool {
    #[cfg(unix)]
    {
        use std::os::unix::process::ExitStatusExt;
        st.signal() == Some(9)
    }
    #[cfg(not(unix))]
    {
        let _ = st;
        false
    }
}

impl Ai {
    pub fn new(models_dir: PathBuf, server_bin: PathBuf) -> Arc<Self> {
        let _ = std::fs::create_dir_all(&models_dir);
        let mark = guard::Mark::new(&models_dir, PHONE);
        let ai = Arc::new(Ai {
            models_dir,
            server_bin,
            server: Mutex::new(None),
            last_used: Mutex::new(Instant::now()),
            downloading: Mutex::new(None),
            cancel_dl: AtomicBool::new(false),
            stops: Mutex::new(HashSet::new()),
            start_lock: tokio::sync::Mutex::new(()),
            level: std::sync::atomic::AtomicU8::new(0),
            gpu: std::sync::OnceLock::new(),
            killed: AtomicBool::new(false),
            fell: Mutex::new(mark.left()),
            mark,
            guarded: AtomicBool::new(PHONE),
        });
        ai.reap_orphan();
        let _ = std::fs::remove_file(ai.models_dir.join(OLD_VOICE));
        {
            let w = Arc::downgrade(&ai);
            std::thread::spawn(move || {
                if let Some(ai) = w.upgrade() {
                    let _ = ai.gpu();
                }
            });
        }
        // Frees the memory when the AI has not been used for a while.
        let w = Arc::downgrade(&ai);
        std::thread::spawn(move || loop {
            std::thread::sleep(Duration::from_secs(20));
            let Some(ai) = w.upgrade() else { break };
            let idle = ai.last_used.lock().unwrap().elapsed() > IDLE;
            if idle && ai.server.lock().unwrap().is_some() {
                ai.stop();
            }
        });
        ai
    }

    pub fn path_of(&self, m: &Model) -> PathBuf {
        let main = self.models_dir.join(m.file);
        if !main.exists() {
            for a in m.alt {
                let p = self.models_dir.join(a);
                if is_gguf(&p) {
                    return p;
                }
            }
        }
        main
    }

    pub fn installed(&self, m: &Model) -> bool {
        is_gguf(&self.path_of(m))
    }

    pub fn status(&self) -> Status {
        let ram = ram_gb();
        // never wait for the graphics check here: it runs in the background at start
        let gpu = self.gpu.get().cloned().flatten();
        let rec = recommended(ram, gpu.as_ref().map(|g| g.vram_mb).unwrap_or(0));
        Status {
            ram_gb: ram,
            gpu,
            cores: cores(),
            models: MODELS
                .iter()
                .map(|m| ModelInfo {
                    id: m.id,
                    name: m.name,
                    bytes: m.bytes,
                    min_ram_gb: m.min_ram_gb,
                    installed: self.installed(m),
                    recommended: m.id == rec,
                })
                .collect(),
            running: self.server.lock().unwrap().as_ref().map(|s| s.model.clone()),
            downloading: self.downloading.lock().unwrap().clone(),
            engine: self.server_bin.exists(),
        }
    }

    /// The graphics card the engine would use, asked once per session.
    pub fn gpu(&self) -> Option<Gpu> {
        self.gpu
            .get_or_init(|| {
                if !self.server_bin.exists() {
                    return None;
                }
                let out_path = self.models_dir.join("devices.txt");
                let f = std::fs::File::create(&out_path).ok()?;
                let f2 = f.try_clone().ok()?;
                let mut cmd = engine(&self.server_bin);
                cmd.arg("--list-devices").stdin(Stdio::null()).stdout(Stdio::from(f)).stderr(Stdio::from(f2));
                #[cfg(windows)]
                {
                    use std::os::windows::process::CommandExt;
                    cmd.creation_flags(0x0800_0000);
                }
                // a broken graphics driver must never block Kerno: give it a few seconds
                let mut child = cmd.spawn().ok()?;
                let t0 = Instant::now();
                loop {
                    match child.try_wait() {
                        Ok(Some(_)) => break,
                        Ok(None) if t0.elapsed() < Duration::from_secs(8) => std::thread::sleep(Duration::from_millis(50)),
                        _ => {
                            let _ = child.kill();
                            let _ = child.wait();
                            return None;
                        }
                    }
                }
                parse_devices(&std::fs::read_to_string(&out_path).unwrap_or_default())
            })
            .clone()
    }

    /// The same, without waiting for the check that runs at start.
    pub fn gpu_known(&self) -> Option<Gpu> {
        self.gpu.get().cloned().flatten()
    }

    /// What a model takes on disk, or will take once downloaded.
    pub fn size_of(&self, m: &Model) -> u64 {
        std::fs::metadata(self.path_of(m)).map(|x| x.len()).unwrap_or(m.bytes)
    }

    pub fn stop(&self) {
        if let Some(mut s) = self.server.lock().unwrap().take() {
            let _ = s.child.kill();
            let _ = s.child.wait();
        }
        let _ = std::fs::remove_file(self.pid_file());
    }

    fn pid_file(&self) -> PathBuf {
        self.models_dir.join("engine.pid")
    }

    /// If Kerno was closed abruptly, the AI engine it started may still be
    /// holding memory.
    pub fn reap_orphan(&self) {
        reap(&self.pid_file(), std::slice::from_ref(&self.server_bin));
    }

    pub fn delete(&self, id: &str) -> Result<(), String> {
        let m = model(id).ok_or("Modelo desconocido")?;
        if self.server.lock().unwrap().as_ref().map(|s| s.model == id).unwrap_or(false) {
            self.stop();
        }
        let main = self.models_dir.join(m.file);
        let mut files = vec![main.with_extension("part"), main];
        files.extend(m.alt.iter().map(|a| self.models_dir.join(a)));
        for p in files {
            if p.exists() {
                std::fs::remove_file(p).map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    pub fn cancel_download(&self) {
        self.cancel_dl.store(true, Ordering::SeqCst);
    }

    /// Downloads a model, reporting progress as `ai-progress` events:
    /// { id, done, total }. It picks up where it left off, tries again by
    /// itself when the connection drops, checks that there is room for the
    /// file and that what arrived is exactly what was published.
    pub async fn download(&self, emit: &Emit, id: &str) -> Result<(), String> {
        let m = model(id).ok_or("Modelo desconocido")?;
        if self.installed(m) {
            return Ok(());
        }
        {
            let mut d = self.downloading.lock().unwrap();
            if d.is_some() {
                return Err("Ya hay una descarga en curso".into());
            }
            *d = Some(id.to_string());
        }
        self.cancel_dl.store(false, Ordering::SeqCst);
        let r = self.download_from(emit, m, m.url, Duration::from_secs(30)).await;
        *self.downloading.lock().unwrap() = None;
        r
    }

    async fn download_from(&self, emit: &Emit, m: &Model, url: &str, silence: Duration) -> Result<(), String> {
        let part = self.models_dir.join(m.file).with_extension("part");
        let len = || std::fs::metadata(&part).map(|x| x.len()).unwrap_or(0);
        let sum = tokio::select! {
            _ = self.cancelled() => return Err("cancelled".into()),
            s = published_sum(url) => s,
        };
        let (mut tries, mut connected, mut fresh) = (0u32, sum.is_some(), false);
        loop {
            let before = len();
            match self.fetch(emit, m, url, &part, silence, &mut connected).await {
                Ok(total) => {
                    emit("ai-progress", json!({"id": m.id, "done": total, "total": total, "checking": true}));
                    let (p, want) = (part.clone(), sum.clone());
                    let good = tokio::task::spawn_blocking(move || {
                        is_gguf(&p) && want.map(|w| file_sum(&p).is_some_and(|g| g == w)).unwrap_or(true)
                    })
                    .await
                    .unwrap_or(false);
                    if good {
                        break;
                    }
                    // damaged: once, start again from nothing
                    let _ = std::fs::remove_file(&part);
                    if fresh {
                        return Err("El archivo descargado no es correcto. Vuelve a intentarlo.".into());
                    }
                    fresh = true;
                }
                Err(Halt::Cancelled) => {
                    emit("ai-progress", json!({"id": m.id, "done": len(), "total": m.bytes, "cancelled": true}));
                    return Err("cancelled".into());
                }
                Err(Halt::Fatal(e)) => return Err(e),
                Err(Halt::Net) => {
                    tries = if len() > before { 1 } else { tries + 1 };
                    if tries > if connected { 6 } else { 1 } {
                        return Err(if connected {
                            "Se cortó la conexión. Vuelve a intentarlo y seguirá donde lo dejó.".into()
                        } else {
                            "No hay conexión a internet".to_string()
                        });
                    }
                    emit("ai-progress", json!({"id": m.id, "done": len(), "total": m.bytes, "waiting": true}));
                    tokio::select! {
                        _ = self.cancelled() => {}
                        _ = tokio::time::sleep(silence.min(Duration::from_secs(1 << tries.min(4)))) => {}
                    }
                }
            }
        }
        std::fs::rename(&part, self.models_dir.join(m.file)).map_err(|e| disk_error(&e))?;
        emit("ai-progress", json!({"id": m.id, "done": m.bytes, "total": m.bytes, "finished": true}));
        Ok(())
    }

    /// Resolves as soon as someone presses Cancel.
    async fn cancelled(&self) {
        while !self.cancel_dl.load(Ordering::SeqCst) {
            tokio::time::sleep(Duration::from_millis(80)).await;
        }
    }

    /// One attempt: asks for what is missing and appends it to `part`.
    /// Returns the size of the complete file.
    async fn fetch(&self, emit: &Emit, m: &Model, url: &str, part: &Path, silence: Duration, connected: &mut bool) -> Result<u64, Halt> {
        let have = std::fs::metadata(part).map(|x| x.len()).unwrap_or(0);
        let client = web().build().map_err(|e| Halt::Fatal(e.to_string()))?;
        let mut req = client.get(url);
        if have > 0 {
            req = req.header("Range", format!("bytes={have}-"));
        }
        let resp = tokio::select! {
            _ = self.cancelled() => return Err(Halt::Cancelled),
            x = tokio::time::timeout(silence, req.send()) => x.map_err(|_| Halt::Net)?.map_err(|_| Halt::Net)?,
        };
        *connected = true;
        let status = resp.status();
        if status.as_u16() == 416 {
            // nothing is missing: the file was already complete
            return Ok(have);
        }
        if status.is_server_error() || status.as_u16() == 429 {
            return Err(Halt::Net);
        }
        if !status.is_success() {
            return Err(Halt::Fatal(format!("El servidor respondió {}", status.as_u16())));
        }
        let resumed = status.as_u16() == 206;
        let mut done = if resumed { have } else { 0 };
        let total = resp.content_length().map(|l| l + done).unwrap_or(m.bytes);
        if let Some(free) = free_bytes(part) {
            let need = total.saturating_sub(have) + 300_000_000;
            if free < need {
                return Err(Halt::Fatal(format!("nospace|{need}|{free}")));
            }
        }
        let mut file = tokio::fs::OpenOptions::new()
            .create(true)
            .write(true)
            .append(resumed)
            .truncate(!resumed)
            .open(part)
            .await
            .map_err(|e| Halt::Fatal(disk_error(&e)))?;
        let mut stream = resp.bytes_stream();
        let mut last = Instant::now() - Duration::from_secs(1);
        let end = loop {
            let chunk = tokio::select! {
                biased;
                _ = self.cancelled() => break Err(Halt::Cancelled),
                x = tokio::time::timeout(silence, stream.next()) => match x {
                    Ok(Some(Ok(c))) => c,
                    Ok(None) => break Ok(total),
                    _ => break Err(Halt::Net),
                },
            };
            if let Err(e) = file.write_all(&chunk).await {
                break Err(Halt::Fatal(disk_error(&e)));
            }
            done += chunk.len() as u64;
            if last.elapsed() > Duration::from_millis(200) {
                last = Instant::now();
                emit("ai-progress", json!({"id": m.id, "done": done, "total": total}));
            }
        };
        if let Err(e) = file.flush().await {
            return Err(Halt::Fatal(disk_error(&e)));
        }
        let _ = file.sync_all().await;
        match end {
            Ok(_) if done < total => Err(Halt::Net),
            x => x,
        }
    }

    /// Starts llama-server with the model if it is not already running.
    /// If the engine crashes while loading, it tries once more in a safe
    /// mode (no memory mapping, no weight repacking, no auto-fit, fewer
    /// threads), and keeps using that mode for the rest of the session.
    async fn ensure(&self, id: &str) -> Result<(u16, String), String> {
        let _guard = self.start_lock.lock().await;
        // Processor levels: 2 everything (8-bit conversation memory, all
        // threads for reading the prompt, prompt reuse and n-gram speculative
        // decoding, which speeds up edits that copy most of the text); 3 the
        // same with normal memory; 4 without speculative decoding; 5 plain
        // options, for engines that do not know those flags; 6 safe mode.
        // Levels 0-1 use the graphics card (if there is a usable one);
        // levels 2-6 are the processor-only ones described below.
        let has_gpu = self.gpu().is_some();
        let first = self.level.load(Ordering::Relaxed).max(if has_gpu { 0 } else { 2 });
        let mut last = String::new();
        for level in first..7 {
            match self.start(id, level).await {
                Ok(v) => {
                    self.level.store(level, Ordering::Relaxed);
                    return Ok(v);
                }
                Err((m, true)) => last = m,
                Err((m, false)) => return Err(m),
            }
        }
        // on a phone there is no other version of the engine to try: it cannot with it
        Err(if self.guarded() { guard::CRASH.into() } else { last })
    }

    fn guarded(&self) -> bool {
        self.guarded.load(Ordering::Relaxed)
    }

    /// The model that was working when Kerno was closed the last time, if it was. It is said once.
    pub fn fell(&self) -> Option<String> {
        self.fell.lock().unwrap().take()
    }

    /// Resolves only when the AI is going badly on this phone. On a computer, never.
    async fn trouble(&self, beat: &Beat) -> &'static str {
        if !self.guarded() {
            return std::future::pending().await;
        }
        let mut dips = guard::Dips::default();
        loop {
            tokio::time::sleep(guard::EVERY).await;
            let short = std::fs::read_to_string("/proc/meminfo").ok().and_then(|m| guard::memory(&m)).is_some_and(|(free, all)| guard::short_of_memory(free, all));
            if dips.look(short) {
                return guard::MEMORY;
            }
            let slow = {
                let mut b = beat.0.lock().unwrap();
                if b.words == 0 && !self.mark.alone() {
                    b.asked = Instant::now(); // waiting for its turn
                }
                guard::too_slow(b.asked.elapsed().as_secs_f32(), b.first.map(|t| t.elapsed().as_secs_f32()), b.words)
            };
            if slow {
                return guard::SLOW;
            }
        }
    }

    /// Starts the engine in the background, so the first request does not
    /// wait for the model to load.
    pub async fn warm(&self, id: &str) {
        let _work = self.mark.work(id);
        let beat = Beat::new();
        tokio::select! {
            _ = self.ensure(id) => {}
            _ = self.trouble(&beat) => self.stop(),
        }
        *self.last_used.lock().unwrap() = Instant::now();
    }

    async fn start(&self, id: &str, level: u8) -> Result<(u16, String), (String, bool)> {
        let mut starting = None;
        {
            let mut g = self.server.lock().unwrap();
            if let Some(s) = g.as_mut() {
                let alive = matches!(s.child.try_wait(), Ok(None));
                if alive && s.model == id {
                    if s.ready {
                        return Ok((s.port, s.key.clone()));
                    }
                    // someone gave up waiting while it was loading: go on from there
                    starting = Some((s.port, s.key.clone()));
                }
            }
        }
        if let Some((port, key)) = starting {
            return self.wait_ready(port, key, level >= 6).await;
        }
        self.stop();
        let m = model(id).ok_or(("Modelo desconocido".to_string(), false))?;
        if !self.installed(m) {
            return Err(("El modelo no está descargado".into(), false));
        }
        if !self.server_bin.exists() {
            return Err(("Falta el motor de IA en esta instalación".into(), false));
        }
        let port = free_port().map_err(|e| (e, false))?;
        let key: String = (0..32).map(|_| format!("{:x}", rand::random::<u8>() % 16)).collect();
        let safe = level >= 6;
        let threads = if safe { cores().min(4) } else { cores() }.to_string();
        let logical = if cfg!(target_os = "android") { cores() } else { logical_cores().max(cores()) }.to_string();
        // half the conversation memory on a phone: the page asks for less there too (roomy, in src/desktop.js)
        let ctx = if cfg!(target_os = "android") { m.ctx.min(4096) } else { m.ctx };
        let mut cmd = engine(&self.server_bin);
        cmd.arg("-m")
            .arg(self.path_of(m))
            .args(["--host", "127.0.0.1", "--port", &port.to_string()])
            .args(["--api-key", &key])
            .args(["-c", &ctx.to_string(), "-t", &threads, "-ngl", match level { 0 => "auto", 1 => "99", _ => "0" }])
            .args(["--no-webui", "--jinja", "--reasoning", "off"])
            .args(["--parallel", "1"])
            .args(if safe { &["--fit", "off", "--load-mode", "none", "--no-repack", "--no-warmup"][..] } else { &[][..] })
            .args(match level { 0 | 2 | 3 => vec!["-tb", logical.as_str(), "--cache-reuse", "256", "--spec-type", "ngram-simple"], 1 | 4 => vec!["-tb", logical.as_str(), "--cache-reuse", "256"], _ => vec![] })
            // On the processor, the conversation memory is kept in 8 bits: half
            // the RAM (about 600 MB less with the 4B model) for the same answers.
            .args(if level == 2 { vec!["-fa", "on", "-ctk", "q8_0", "-ctv", "q8_0"] } else { vec![] })
            .stdin(Stdio::null());
        // The engine's own messages go to a log file, to explain any failure.
        if level > 0 {
            let _ = std::fs::rename(self.models_dir.join("engine.log"), self.models_dir.join("engine-first-try.log"));
        }
        match std::fs::File::create(self.models_dir.join("engine.log")) {
            Ok(f) => {
                let f2 = f.try_clone().ok();
                cmd.stderr(Stdio::from(f));
                cmd.stdout(f2.map(Stdio::from).unwrap_or_else(Stdio::null));
            }
            Err(_) => {
                cmd.stdout(Stdio::null()).stderr(Stdio::null());
            }
        }
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        let child = cmd.spawn().map_err(|e| (format!("No se pudo iniciar la IA: {e}"), false))?;
        let _ = std::fs::write(self.pid_file(), child.id().to_string());
        *self.server.lock().unwrap() = Some(Server { child, port, key: key.clone(), model: id.to_string(), ready: false });
        self.wait_ready(port, key, safe).await
    }

    /// Waits until the engine has loaded the model and answers.
    async fn wait_ready(&self, port: u16, key: String, safe: bool) -> Result<(u16, String), (String, bool)> {
        let client = reqwest::Client::builder().no_proxy().build().map_err(|e| (e.to_string(), false))?;
        let t0 = Instant::now();
        loop {
            tokio::time::sleep(Duration::from_millis(300)).await;
            {
                let mut g = self.server.lock().unwrap();
                match g.as_mut().map(|s| s.child.try_wait()) {
                    Some(Ok(None)) => {}
                    other => {
                        let code = match other {
                            Some(Ok(Some(st))) if self.guarded() && killed(&st) => {
                                g.take();
                                return Err((guard::MEMORY.into(), false));
                            }
                            Some(Ok(Some(st))) => st.code().map(|c| format!(" (código 0x{:08X})", c as u32)).unwrap_or_default(),
                            _ => String::new(),
                        };
                        g.take();
                        let _ = std::fs::OpenOptions::new()
                            .append(true)
                            .open(self.models_dir.join("engine.log"))
                            .and_then(|mut f| std::io::Write::write_all(&mut f, format!("\n[kerno] el motor se cerró{code}{}\n", if safe { " en modo seguro" } else { "" }).as_bytes()));
                        return Err((
                            format!("La IA se cerró al arrancar{code}. Puede que falte memoria: prueba el modelo ligero.{}", self.log_tail()),
                            true,
                        ));
                    }
                }
            }
            let ok = client
                .get(format!("http://127.0.0.1:{port}/health"))
                .timeout(Duration::from_secs(2))
                .send()
                .await
                .map(|r| r.status().is_success())
                .unwrap_or(false);
            if ok {
                if let Some(s) = self.server.lock().unwrap().as_mut() {
                    s.ready = true;
                }
                *self.last_used.lock().unwrap() = Instant::now();
                return Ok((port, key));
            }
            if t0.elapsed() > Duration::from_secs(180) {
                self.stop();
                if self.guarded() {
                    return Err((guard::SLOW.into(), false));
                }
                return Err((format!("La IA tardó demasiado en arrancar.{}", self.log_tail()), false));
            }
        }
    }

    /// The last useful lines of the engine log, for error messages.
    fn log_tail(&self) -> String {
        let Ok(t) = std::fs::read_to_string(self.models_dir.join("engine.log")) else { return String::new() };
        let lines: Vec<&str> = t.lines().filter(|l| !l.trim().is_empty()).collect();
        let tail = lines[lines.len().saturating_sub(4)..].join("\n");
        if tail.is_empty() {
            String::new()
        } else {
            format!("\n\nDetalle: {}", tail.chars().take(400).collect::<String>())
        }
    }

    pub fn request_stop(&self, req: &str) {
        self.stops.lock().unwrap().insert(req.to_string());
    }

    /// Resolves as soon as someone presses Stop on this request, also while
    /// the model loads or reads a long text and has not said a word yet.
    async fn stopped(&self, req: &str) {
        while !self.stops.lock().unwrap().contains(req) {
            tokio::time::sleep(Duration::from_millis(60)).await;
        }
    }

    /// Runs one chat request, streaming the text as `ai-token` events
    /// { req, t } and returning the whole answer.
    #[allow(clippy::too_many_arguments)]
    pub async fn chat(
        &self,
        emit: &Emit,
        id: &str,
        req: &str,
        messages: Value,
        max_tokens: u32,
        temperature: f32,
        json_mode: bool,
        schema: Option<Value>,
        think: bool,
    ) -> Result<String, String> {
        let _work = self.mark.work(id);
        let beat = Beat::new();
        let r = tokio::select! {
            biased;
            r = self.chat_retry(emit, id, req, messages, max_tokens, temperature, json_mode, schema, think, &beat) => r,
            why = self.trouble(&beat) => {
                self.stop();
                Err(why.to_string())
            }
        };
        self.stops.lock().unwrap().remove(req);
        r
    }

    #[allow(clippy::too_many_arguments)]
    async fn chat_retry(
        &self,
        emit: &Emit,
        id: &str,
        req: &str,
        messages: Value,
        max_tokens: u32,
        temperature: f32,
        json_mode: bool,
        schema: Option<Value>,
        think: bool,
        beat: &Beat,
    ) -> Result<String, String> {
        match self.chat_once(emit, id, req, messages.clone(), max_tokens, temperature, json_mode, schema.clone(), think, beat).await {
            Err(e) if self.engine_died() && !self.stops.lock().unwrap().contains(req) => {
                if self.guarded() && self.killed.swap(false, Ordering::SeqCst) {
                    return Err(guard::MEMORY.into());
                }
                // The engine fell over in the middle of an answer (usually a
                // graphics driver): continue on the processor and try again.
                let lv = self.level.load(Ordering::Relaxed);
                self.level.store(if lv < 2 { 2 } else { (lv + 1).min(6) }, Ordering::Relaxed);
                let _ = e;
                match self.chat_once(emit, id, req, messages, max_tokens, temperature, json_mode, schema, think, beat).await {
                    Err(_) if self.guarded() && self.engine_died() => Err(guard::CRASH.into()),
                    r => r,
                }
            }
            r => r,
        }
    }

    fn engine_died(&self) -> bool {
        let mut g = self.server.lock().unwrap();
        let dead = match g.as_mut().map(|s| s.child.try_wait()) {
            Some(Ok(None)) | None => false,
            Some(Ok(Some(st))) => {
                self.killed.store(killed(&st), Ordering::SeqCst);
                true
            }
            Some(Err(_)) => true,
        };
        if dead {
            g.take();
        }
        dead
    }

    #[allow(clippy::too_many_arguments)]
    async fn chat_once(
        &self,
        emit: &Emit,
        id: &str,
        req: &str,
        messages: Value,
        max_tokens: u32,
        temperature: f32,
        json_mode: bool,
        schema: Option<Value>,
        think: bool,
        beat: &Beat,
    ) -> Result<String, String> {
        let (port, key) = tokio::select! {
            biased;
            _ = self.stopped(req) => return Ok(String::new()),
            r = self.ensure(id) => r?,
        };
        *self.last_used.lock().unwrap() = Instant::now();
        let mut body = json!({
            "messages": messages,
            "stream": true,
            "max_tokens": (max_tokens + if think { 1500 } else { 0 }).clamp(16, 6000),
            "temperature": temperature,
            "top_p": 0.8,
            "top_k": 20,
            "chat_template_kwargs": {"enable_thinking": think},
            "cache_prompt": true,
        });
        if json_mode {
            // a schema constrains decoding, so even a small model returns valid JSON
            match schema {
                Some(sc) if sc.is_object() => body["response_format"] = json!({"type": "json_object", "schema": sc}),
                _ => body["response_format"] = json!({"type": "json_object"}),
            }
        }
        let send = reqwest::Client::builder()
            .no_proxy()
            .build()
            .map_err(|e| e.to_string())?
            .post(format!("http://127.0.0.1:{port}/v1/chat/completions"))
            .bearer_auth(key)
            .json(&body)
            .send();
        // leaving early closes the connection, and the engine stops working on it
        let resp = tokio::select! {
            biased;
            _ = self.stopped(req) => return Ok(String::new()),
            r = send => r.map_err(|e| format!("La IA no responde.\n\nDetalle: {e}"))?,
        };
        if !resp.status().is_success() {
            let t = resp.text().await.unwrap_or_default();
            return Err(format!("La IA no ha podido responder.\n\nDetalle: {}", t.chars().take(400).collect::<String>()));
        }
        let mut out = String::new();
        let mut buf: Vec<u8> = Vec::new();
        let mut stream = resp.bytes_stream();
        'read: loop {
            let chunk = tokio::select! {
                biased;
                _ = self.stopped(req) => break,
                c = stream.next() => match c {
                    Some(c) => c.map_err(|e| format!("La IA no responde.\n\nDetalle: {e}"))?,
                    None => break,
                },
            };
            // whole lines only, so an accent split between two pieces is never broken
            buf.extend_from_slice(&chunk);
            while let Some(nl) = buf.iter().position(|b| *b == b'\n') {
                let line = String::from_utf8_lossy(&buf.drain(..=nl).collect::<Vec<u8>>()).into_owned();
                let line = line.trim();
                let Some(data) = line.strip_prefix("data:") else { continue };
                let data = data.trim();
                if data == "[DONE]" {
                    break 'read;
                }
                if let Ok(v) = serde_json::from_str::<Value>(data) {
                    if let Some(t) = v["choices"][0]["delta"]["content"].as_str() {
                        if !t.is_empty() {
                            out.push_str(t);
                            beat.word();
                            emit("ai-token", json!({"req": req, "t": t}));
                        }
                    }
                }
            }
        }
        *self.last_used.lock().unwrap() = Instant::now();
        Ok(strip_think(&out))
    }
}

/// Stops the program this file points to, but only if it really is one of
/// our engines.
pub fn reap(pid_file: &Path, bins: &[PathBuf]) {
    use sysinfo::{Pid, ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};
    let Ok(s) = std::fs::read_to_string(pid_file) else { return };
    let _ = std::fs::remove_file(pid_file);
    let Ok(pid) = s.trim().parse::<u32>() else { return };
    let pid = Pid::from_u32(pid);
    let mut sys = System::new();
    sys.refresh_processes_specifics(ProcessesToUpdate::Some(&[pid]), true, ProcessRefreshKind::nothing().with_exe(UpdateKind::Always));
    let Some(p) = sys.process(pid) else { return };
    let Some(exe) = p.exe().and_then(|e| e.canonicalize().ok()) else { return };
    if bins.iter().any(|b| b.canonicalize().is_ok_and(|b| b == exe)) {
        p.kill();
    }
}

/// Qwen3 may still open an empty thinking block; it is never shown.
pub fn strip_think(s: &str) -> String {
    let mut s = s.to_string();
    while let (Some(a), Some(b)) = (s.find("<think>"), s.find("</think>")) {
        if b < a {
            break;
        }
        s.replace_range(a..b + "</think>".len(), "");
    }
    s.trim().to_string()
}

/// A model file is complete when it starts with its format's signature:
/// GGUF for the language models, "lmgg" for Whisper.
fn is_gguf(p: &Path) -> bool {
    use std::io::Read;
    let Ok(mut f) = std::fs::File::open(p) else { return false };
    let mut magic = [0u8; 4];
    f.read_exact(&mut magic).is_ok() && (&magic == b"GGUF" || &magic == b"lmgg")
}

fn web() -> reqwest::ClientBuilder {
    reqwest::Client::builder()
        .user_agent(concat!("Kerno/", env!("CARGO_PKG_VERSION")))
        .connect_timeout(Duration::from_secs(20))
}

/// The SHA-256 that Hugging Face publishes for the file, if it says so.
async fn published_sum(url: &str) -> Option<String> {
    let c = web().redirect(reqwest::redirect::Policy::none()).timeout(Duration::from_secs(20)).build().ok()?;
    let r = c.head(url).send().await.ok()?;
    let v = r.headers().get("x-linked-etag")?.to_str().ok()?.trim_matches('"').to_lowercase();
    (v.len() == 64 && v.bytes().all(|b| b.is_ascii_hexdigit())).then_some(v)
}

fn file_sum(p: &Path) -> Option<String> {
    use sha2::{Digest, Sha256};
    use std::io::Read;
    let mut f = std::fs::File::open(p).ok()?;
    let mut h = Sha256::new();
    let mut buf = vec![0u8; 1 << 20];
    loop {
        match f.read(&mut buf).ok()? {
            0 => break,
            n => h.update(&buf[..n]),
        }
    }
    Some(h.finalize().iter().map(|b| format!("{b:02x}")).collect())
}

/// Free space in the disk where this file lives.
fn free_bytes(p: &Path) -> Option<u64> {
    let disks = sysinfo::Disks::new_with_refreshed_list();
    disks
        .iter()
        .filter(|d| p.starts_with(d.mount_point()))
        .max_by_key(|d| d.mount_point().as_os_str().len())
        .map(|d| d.available_space())
        .filter(|f| *f > 0)
}

fn disk_error(e: &std::io::Error) -> String {
    // 112 and 39: disk full in Windows; 28: in Linux and macOS
    match e.raw_os_error() {
        Some(112) | Some(39) | Some(28) => "nospace".into(),
        _ => format!("No se ha podido guardar el archivo.\n\nDetalle: {e}"),
    }
}

pub fn free_port() -> Result<u16, String> {
    let l = std::net::TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    Ok(l.local_addr().map_err(|e| e.to_string())?.port())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};
    use std::net::{TcpListener, TcpStream};
    use std::sync::atomic::AtomicUsize;

    fn lab(name: &str) -> (Arc<Ai>, PathBuf) {
        let d = std::env::temp_dir().join(format!("kerno-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        (Ai::new(d.clone(), PathBuf::from("none")), d)
    }

    /// A tiny web server: `f(attempt, request, socket)` answers each GET.
    fn serve(sum: Option<String>, f: impl Fn(usize, &str, &mut TcpStream) + Send + Sync + 'static) -> String {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/m.gguf", l.local_addr().unwrap());
        std::thread::spawn(move || {
            let all = Arc::new((AtomicUsize::new(0), f, sum));
            for s in l.incoming() {
                let (Ok(mut s), all) = (s, all.clone()) else { continue };
                std::thread::spawn(move || {
                let (n, f, sum) = &*all;
                let (mut buf, mut got) = ([0u8; 4096], Vec::new());
                while !got.windows(4).any(|w| w == b"\r\n\r\n") {
                    match s.read(&mut buf) {
                        Ok(0) | Err(_) => break,
                        Ok(k) => got.extend_from_slice(&buf[..k]),
                    }
                }
                let head = String::from_utf8_lossy(&got).to_string();
                if head.starts_with("HEAD") {
                    let tag = sum.as_ref().map(|x| format!("X-Linked-Etag: \"{x}\"\r\n")).unwrap_or_default();
                    let _ = s.write_all(format!("HTTP/1.1 200 OK\r\n{tag}Content-Length: 0\r\nConnection: close\r\n\r\n").as_bytes());
                } else {
                    f(n.fetch_add(1, Ordering::SeqCst), &head, &mut s);
                }
                });
            }
        });
        url
    }

    fn body() -> Vec<u8> {
        let mut b = b"GGUF".to_vec();
        b.extend((0..200_000u32).map(|i| (i % 251) as u8));
        b
    }

    fn from(head: &str) -> usize {
        let h = head.to_lowercase();
        h.split("range: bytes=").nth(1).and_then(|r| r.split('-').next()).and_then(|n| n.trim().parse().ok()).unwrap_or(0)
    }

    fn reply(s: &mut TcpStream, b: &[u8], at: usize, cut: Option<usize>) {
        let left = &b[at.min(b.len())..];
        let st = if at > 0 { "206 Partial Content" } else { "200 OK" };
        let _ = s.write_all(format!("HTTP/1.1 {st}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", left.len()).as_bytes());
        let _ = s.write_all(&left[..cut.unwrap_or(left.len()).min(left.len())]);
    }

    fn sum_of(b: &[u8]) -> String {
        use sha2::{Digest, Sha256};
        Sha256::digest(b).iter().map(|x| format!("{x:02x}")).collect()
    }

    const QUICK: Duration = Duration::from_millis(400);
    fn quiet(_: &str, _: Value) {}

    #[tokio::test(flavor = "multi_thread")]
    async fn a_download_survives_cuts_and_is_verified() {
        let (ai, d) = lab("cut");
        let b = body();
        let url = serve(Some(sum_of(&b)), move |n, h, s| reply(s, &body(), from(h), (n < 3).then_some(40_000)));
        ai.download_from(&quiet, &MODELS[0], &url, QUICK).await.unwrap();
        assert_eq!(std::fs::read(d.join(MODELS[0].file)).unwrap(), b);
        let _ = std::fs::remove_dir_all(d);
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn a_damaged_file_is_downloaded_again() {
        let (ai, d) = lab("bad");
        let b = body();
        let part = d.join(MODELS[0].file).with_extension("part");
        std::fs::write(&part, vec![7u8; 5000]).unwrap(); // left over from another file
        let url = serve(Some(sum_of(&b)), move |_, h, s| reply(s, &body(), from(h), None));
        ai.download_from(&quiet, &MODELS[0], &url, QUICK).await.unwrap();
        assert_eq!(std::fs::read(d.join(MODELS[0].file)).unwrap(), b);
        let _ = std::fs::remove_dir_all(d);
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn a_complete_file_is_not_asked_again() {
        let (ai, d) = lab("done");
        std::fs::write(d.join(MODELS[0].file).with_extension("part"), body()).unwrap();
        let url = serve(None, |_, _, s| {
            let _ = s.write_all(b"HTTP/1.1 416 Range Not Satisfiable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
        });
        ai.download_from(&quiet, &MODELS[0], &url, QUICK).await.unwrap();
        assert!(ai.installed(&MODELS[0]));
        let _ = std::fs::remove_dir_all(d);
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn a_silent_connection_can_be_cancelled_and_says_so_when_there_is_none() {
        let (ai, d) = lab("quiet");
        let url = serve(None, |_, _, s| {
            let _ = s.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 900000\r\n\r\nGGUF");
            std::thread::sleep(Duration::from_secs(20));
        });
        let a = ai.clone();
        let h = tokio::spawn(async move { a.download_from(&quiet, &MODELS[0], &url, Duration::from_secs(15)).await });
        tokio::time::sleep(Duration::from_millis(500)).await;
        let t = Instant::now();
        ai.cancel_download();
        assert_eq!(h.await.unwrap().unwrap_err(), "cancelled");
        assert!(t.elapsed() < Duration::from_secs(1));
        ai.cancel_dl.store(false, Ordering::SeqCst);
        let e = ai.download_from(&quiet, &MODELS[0], "http://127.0.0.1:9/m.gguf", QUICK).await.unwrap_err();
        assert_eq!(e, "No hay conexión a internet");
        let _ = std::fs::remove_dir_all(d);
    }

    fn sleeper() -> Child {
        let (c, a) = if cfg!(windows) { ("ping", vec!["-n", "30", "127.0.0.1"]) } else { ("sleep", vec!["30"]) };
        Command::new(c).args(a).stdout(Stdio::null()).stdin(Stdio::null()).spawn().unwrap()
    }

    /// Stop must work while the engine is still reading, before any word.
    #[tokio::test(flavor = "multi_thread")]
    async fn stop_works_before_the_first_word_and_accents_survive() {
        let (ai, d) = lab("stop");
        let url = serve(None, |n, _, s| {
            if n == 0 {
                std::thread::sleep(Duration::from_secs(20));
            } else {
                let _ = s.write_all(b"HTTP/1.1 200 OK\r\nConnection: close\r\n\r\n");
                for b in "data: {\"choices\":[{\"delta\":{\"content\":\"canción\"}}]}\n\ndata: [DONE]\n".bytes() {
                    let _ = s.write_all(&[b]);
                    let _ = s.flush();
                    std::thread::sleep(Duration::from_millis(1));
                }
            }
        });
        let port = url.split(':').nth(2).unwrap().split('/').next().unwrap().parse().unwrap();
        *ai.server.lock().unwrap() = Some(Server { child: sleeper(), port, key: "k".into(), model: "ligero".into(), ready: true });
        let a = ai.clone();
        let h = tokio::spawn(async move { a.chat(&quiet, "ligero", "r1", json!([]), 50, 0.1, false, None, false).await });
        tokio::time::sleep(Duration::from_millis(400)).await;
        let t = Instant::now();
        ai.request_stop("r1");
        assert_eq!(h.await.unwrap().unwrap(), "");
        assert!(t.elapsed() < Duration::from_secs(1));
        assert_eq!(ai.chat(&quiet, "ligero", "r2", json!([]), 50, 0.1, false, None, false).await.unwrap(), "canción");
        ai.stop();
        let _ = std::fs::remove_dir_all(d);
    }

    /// On a phone, the system closing the engine in the middle of an answer is the end of it: it is not tried again.
    #[cfg(unix)]
    #[tokio::test(flavor = "multi_thread")]
    async fn on_a_phone_an_engine_closed_by_the_system_is_not_started_again() {
        for (guarded, says) in [(true, guard::MEMORY), (false, "El modelo no está descargado")] {
            let (ai, d) = lab(if guarded { "killed" } else { "killed-pc" });
            ai.guarded.store(guarded, Ordering::SeqCst);
            let child = sleeper();
            let pid = child.id();
            let url = serve(None, move |_, _, s| {
                let _ = s.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 90000\r\n\r\ndata: {\"choices\":[{\"delta\":{\"content\":\"uno\"}}]}\n\n");
                let _ = Command::new("kill").args(["-9", &pid.to_string()]).status();
                std::thread::sleep(Duration::from_millis(200));
            });
            let port = url.split(':').nth(2).unwrap().split('/').next().unwrap().parse().unwrap();
            *ai.server.lock().unwrap() = Some(Server { child, port, key: "k".into(), model: "ligero".into(), ready: true });
            let e = ai.chat(&quiet, "ligero", "r1", json!([]), 50, 0.1, false, None, false).await.unwrap_err();
            assert_eq!(e, says);
            assert!(!d.join("engine.busy").exists());
            let _ = std::fs::remove_dir_all(d);
        }
    }

    #[test]
    fn a_phone_works_with_its_fast_cores() {
        // a Galaxy S22: one at 3.0 GHz, three at 2.5 and four small ones
        assert_eq!(fast_cores(&[1785600, 1785600, 1785600, 1785600, 2515200, 2515200, 2515200, 2995200], 8), 4);
        assert_eq!(fast_cores(&[2000000; 8], 8), 6);
        assert_eq!(fast_cores(&[], 8), 4);
    }

    #[test]
    fn free_space_is_known() {
        assert!(free_bytes(&std::env::temp_dir().join("x")).unwrap_or(1) > 0);
    }

    #[test]
    fn think_is_removed() {
        assert_eq!(strip_think("<think>\n\n</think>\n\nHola"), "Hola");
        assert_eq!(strip_think("Sin bloque"), "Sin bloque");
    }

    #[test]
    fn recommendation_follows_ram() {
        assert_eq!(recommended(4, 0), "ligero");
        assert_eq!(recommended(6, 0), "ligero");
        assert_eq!(recommended(8, 0), "avanzado");
        assert_eq!(recommended(32, 0), "avanzado");
        assert_eq!(recommended(16, 8192), "avanzado");
    }

    #[test]
    fn devices() {
        let out = "ggml_vulkan: Found 2 Vulkan devices:\nAvailable devices:\n  Vulkan0: Intel(R) UHD Graphics 770 (16000 MiB, 15000 MiB free)\n  Vulkan1: NVIDIA GeForce RTX 3060 (12288 MiB, 11455 MiB free)\n";
        let g = parse_devices(out).unwrap();
        assert_eq!(g.name, "NVIDIA GeForce RTX 3060");
        assert_eq!(g.vram_mb, 12288);
        assert!(parse_devices("Available devices:\n  (none)\n").is_none());
        assert!(parse_devices("Available devices:\n  Vulkan0: llvmpipe (LLVM 15) (8000 MiB, 8000 MiB free)\n").is_none());
    }
}
