//! Local AI. A small open model (Qwen3, Apache 2.0) runs inside the
//! computer through llama.cpp's server, which Kerno starts on demand on
//! 127.0.0.1 with a random key and stops after a few idle minutes to give
//! the memory back. No note ever leaves the device.

use futures_util::StreamExt;
use serde::Serialize;
use serde_json::{json, Value};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};
use tokio::io::AsyncWriteExt;

pub struct Model {
    pub id: &'static str,
    pub name: &'static str,
    pub file: &'static str,
    pub url: &'static str,
    pub bytes: u64,
    pub min_ram_gb: u64,
    pub ctx: u32,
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
    },
    Model {
        id: "avanzado",
        name: "Qwen3 4B Instruct",
        file: "Qwen3-4B-Instruct-2507-Q4_K_M.gguf",
        url: "https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf",
        bytes: 2_500_000_000,
        min_ram_gb: 8,
        ctx: 8192,
    },
];

const IDLE: Duration = Duration::from_secs(300);

pub fn model(id: &str) -> Option<&'static Model> {
    MODELS.iter().find(|m| m.id == id)
}

struct Server {
    child: Child,
    port: u16,
    key: String,
    model: String,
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
    safe_mode: AtomicBool,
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

fn cores() -> usize {
    sysinfo::System::new()
        .physical_core_count()
        .unwrap_or_else(|| std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4))
        .max(1)
}

/// The best model this computer can run comfortably.
pub fn recommended(ram: u64) -> &'static str {
    if ram >= 8 {
        "avanzado"
    } else {
        "ligero"
    }
}

impl Ai {
    pub fn new(models_dir: PathBuf, server_bin: PathBuf) -> Arc<Self> {
        let _ = std::fs::create_dir_all(&models_dir);
        let ai = Arc::new(Ai {
            models_dir,
            server_bin,
            server: Mutex::new(None),
            last_used: Mutex::new(Instant::now()),
            downloading: Mutex::new(None),
            cancel_dl: AtomicBool::new(false),
            stops: Mutex::new(HashSet::new()),
            start_lock: tokio::sync::Mutex::new(()),
            safe_mode: AtomicBool::new(false),
        });
        ai.reap_orphan();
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
        self.models_dir.join(m.file)
    }

    pub fn installed(&self, m: &Model) -> bool {
        is_gguf(&self.path_of(m))
    }

    pub fn status(&self) -> Status {
        let ram = ram_gb();
        let rec = recommended(ram);
        Status {
            ram_gb: ram,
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
    /// holding memory: stop it, but only if it really is our engine.
    pub fn reap_orphan(&self) {
        use sysinfo::{Pid, ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};
        let Ok(s) = std::fs::read_to_string(self.pid_file()) else { return };
        let _ = std::fs::remove_file(self.pid_file());
        let Ok(pid) = s.trim().parse::<u32>() else { return };
        let pid = Pid::from_u32(pid);
        let mut sys = System::new();
        sys.refresh_processes_specifics(
            ProcessesToUpdate::Some(&[pid]),
            true,
            ProcessRefreshKind::nothing().with_exe(UpdateKind::Always),
        );
        if let Some(p) = sys.process(pid) {
            let ours = match (p.exe(), self.server_bin.canonicalize().ok()) {
                (Some(exe), Some(bin)) => exe.canonicalize().map(|e| e == bin).unwrap_or(false),
                _ => false,
            };
            if ours {
                p.kill();
            }
        }
    }

    pub fn delete(&self, id: &str) -> Result<(), String> {
        let m = model(id).ok_or("Modelo desconocido")?;
        if self.server.lock().unwrap().as_ref().map(|s| s.model == id).unwrap_or(false) {
            self.stop();
        }
        for p in [self.path_of(m), self.path_of(m).with_extension("part")] {
            if p.exists() {
                std::fs::remove_file(p).map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    pub fn cancel_download(&self) {
        self.cancel_dl.store(true, Ordering::SeqCst);
    }

    /// Downloads a model with resume support, reporting progress as
    /// `ai-progress` events: { id, done, total }.
    pub async fn download(&self, app: &AppHandle, id: &str) -> Result<(), String> {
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
        let r = self.download_inner(app, m).await;
        *self.downloading.lock().unwrap() = None;
        r
    }

    async fn download_inner(&self, app: &AppHandle, m: &Model) -> Result<(), String> {
        let part = self.path_of(m).with_extension("part");
        let have = std::fs::metadata(&part).map(|x| x.len()).unwrap_or(0);
        let client = reqwest::Client::builder()
            .user_agent(concat!("Kerno/", env!("CARGO_PKG_VERSION")))
            .connect_timeout(Duration::from_secs(20))
            .build()
            .map_err(|e| e.to_string())?;
        let mut req = client.get(m.url);
        if have > 0 {
            req = req.header("Range", format!("bytes={have}-"));
        }
        let resp = req.send().await.map_err(|_| "No hay conexión a internet".to_string())?;
        let status = resp.status();
        if !status.is_success() {
            return Err(format!("El servidor respondió {status}"));
        }
        let resumed = status.as_u16() == 206;
        let mut done = if resumed { have } else { 0 };
        let total = resp.content_length().map(|l| l + done).unwrap_or(m.bytes);
        let mut file = tokio::fs::OpenOptions::new()
            .create(true)
            .write(true)
            .append(resumed)
            .truncate(!resumed)
            .open(&part)
            .await
            .map_err(|e| e.to_string())?;
        let mut stream = resp.bytes_stream();
        let mut last = Instant::now() - Duration::from_secs(1);
        while let Some(chunk) = stream.next().await {
            if self.cancel_dl.load(Ordering::SeqCst) {
                file.flush().await.ok();
                let _ = app.emit("ai-progress", json!({"id": m.id, "done": done, "total": total, "cancelled": true}));
                return Err("cancelled".into());
            }
            let chunk = chunk.map_err(|_| "Se cortó la conexión. Vuelve a intentarlo y seguirá donde lo dejó.".to_string())?;
            file.write_all(&chunk).await.map_err(|e| e.to_string())?;
            done += chunk.len() as u64;
            if last.elapsed() > Duration::from_millis(200) {
                last = Instant::now();
                let _ = app.emit("ai-progress", json!({"id": m.id, "done": done, "total": total}));
            }
        }
        file.flush().await.map_err(|e| e.to_string())?;
        drop(file);
        if !is_gguf(&part) || done < total.saturating_sub(1024) {
            return Err("La descarga no se completó. Vuelve a intentarlo.".into());
        }
        std::fs::rename(&part, self.path_of(m)).map_err(|e| e.to_string())?;
        let _ = app.emit("ai-progress", json!({"id": m.id, "done": total, "total": total, "finished": true}));
        Ok(())
    }

    /// Starts llama-server with the model if it is not already running.
    /// If the engine crashes while loading, it tries once more in a safe
    /// mode (no memory mapping, no weight repacking, no auto-fit, fewer
    /// threads), and keeps using that mode for the rest of the session.
    async fn ensure(&self, id: &str) -> Result<(u16, String), String> {
        let _guard = self.start_lock.lock().await;
        let safe = self.safe_mode.load(Ordering::Relaxed);
        match self.start(id, safe).await {
            Ok(v) => Ok(v),
            Err((msg, true)) if !safe => match self.start(id, true).await {
                Ok(v) => {
                    self.safe_mode.store(true, Ordering::Relaxed);
                    Ok(v)
                }
                Err((m2, _)) => Err(if m2.is_empty() { msg } else { m2 }),
            },
            Err((m, _)) => Err(m),
        }
    }

    async fn start(&self, id: &str, safe: bool) -> Result<(u16, String), (String, bool)> {
        {
            let mut g = self.server.lock().unwrap();
            if let Some(s) = g.as_mut() {
                let alive = matches!(s.child.try_wait(), Ok(None));
                if alive && s.model == id {
                    return Ok((s.port, s.key.clone()));
                }
            }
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
        let threads = if safe { cores().min(4) } else { cores() }.to_string();
        let mut cmd = Command::new(&self.server_bin);
        cmd.arg("-m")
            .arg(self.path_of(m))
            .args(["--host", "127.0.0.1", "--port", &port.to_string()])
            .args(["--api-key", &key])
            .args(["-c", &m.ctx.to_string(), "-t", &threads, "-ngl", "0"])
            .args(["--no-webui", "--jinja", "--reasoning", "off"])
            .args(["--parallel", "1"])
            .args(if safe { &["--fit", "off", "--load-mode", "none", "--no-repack", "--no-warmup"][..] } else { &[][..] })
            .stdin(Stdio::null());
        // The engine's own messages go to a log file, to explain any failure.
        if safe {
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
        if let Some(dir) = self.server_bin.parent() {
            cmd.current_dir(dir);
        }
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        let child = cmd.spawn().map_err(|e| (format!("No se pudo iniciar la IA: {e}"), false))?;
        let _ = std::fs::write(self.pid_file(), child.id().to_string());
        *self.server.lock().unwrap() = Some(Server { child, port, key: key.clone(), model: id.to_string() });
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
                *self.last_used.lock().unwrap() = Instant::now();
                return Ok((port, key));
            }
            if t0.elapsed() > Duration::from_secs(180) {
                self.stop();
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

    /// Runs one chat request, streaming the text as `ai-token` events
    /// { req, t } and returning the whole answer.
    pub async fn chat(
        &self,
        app: &AppHandle,
        id: &str,
        req: &str,
        messages: Value,
        max_tokens: u32,
        temperature: f32,
        json_mode: bool,
        schema: Option<Value>,
    ) -> Result<String, String> {
        let (port, key) = self.ensure(id).await?;
        self.stops.lock().unwrap().remove(req);
        *self.last_used.lock().unwrap() = Instant::now();
        let mut body = json!({
            "messages": messages,
            "stream": true,
            "max_tokens": max_tokens.clamp(16, 4096),
            "temperature": temperature,
            "top_p": 0.8,
            "top_k": 20,
            "chat_template_kwargs": {"enable_thinking": false},
        });
        if json_mode {
            // a schema constrains decoding, so even a small model returns valid JSON
            match schema {
                Some(sc) if sc.is_object() => body["response_format"] = json!({"type": "json_object", "schema": sc}),
                _ => body["response_format"] = json!({"type": "json_object"}),
            }
        }
        body["repeat_penalty"] = json!(1.05);
        let resp = reqwest::Client::builder()
            .no_proxy()
            .build()
            .map_err(|e| e.to_string())?
            .post(format!("http://127.0.0.1:{port}/v1/chat/completions"))
            .bearer_auth(key)
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("La IA no responde: {e}"))?;
        if !resp.status().is_success() {
            let t = resp.text().await.unwrap_or_default();
            return Err(format!("La IA devolvió un error: {}", t.chars().take(200).collect::<String>()));
        }
        let mut out = String::new();
        let mut buf = String::new();
        let mut stream = resp.bytes_stream();
        'read: while let Some(chunk) = stream.next().await {
            if self.stops.lock().unwrap().remove(req) {
                break;
            }
            let chunk = chunk.map_err(|e| e.to_string())?;
            buf.push_str(&String::from_utf8_lossy(&chunk));
            while let Some(nl) = buf.find('\n') {
                let line: String = buf.drain(..=nl).collect();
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
                            let _ = app.emit("ai-token", json!({"req": req, "t": t}));
                        }
                    }
                }
            }
        }
        *self.last_used.lock().unwrap() = Instant::now();
        Ok(strip_think(&out))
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

fn is_gguf(p: &Path) -> bool {
    use std::io::Read;
    let Ok(mut f) = std::fs::File::open(p) else { return false };
    let mut magic = [0u8; 4];
    f.read_exact(&mut magic).is_ok() && &magic == b"GGUF"
}

fn free_port() -> Result<u16, String> {
    let l = std::net::TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    Ok(l.local_addr().map_err(|e| e.to_string())?.port())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn think_is_removed() {
        assert_eq!(strip_think("<think>\n\n</think>\n\nHola"), "Hola");
        assert_eq!(strip_think("Sin bloque"), "Sin bloque");
    }

    #[test]
    fn recommendation_follows_ram() {
        assert_eq!(recommended(4), "ligero");
        assert_eq!(recommended(6), "ligero");
        assert_eq!(recommended(8), "avanzado");
        assert_eq!(recommended(32), "avanzado");
    }
}
