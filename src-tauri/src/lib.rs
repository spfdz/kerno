//! Kerno desktop: the Kerno app in a native window, with real files on disk,
//! a Markdown folder, local AI and device-to-device sync.

mod ai;
mod files;
mod guard;
#[cfg(target_os = "linux")]
mod linux;
#[cfg(mobile)]
mod phone;
#[cfg(desktop)]
mod quick;
#[cfg(mobile)]
#[path = "phone_quick.rs"]
mod quick;
#[cfg(desktop)]
mod remind;
#[cfg(mobile)]
#[path = "phone_remind.rs"]
mod remind;
mod store;
mod sync;
mod update;
mod vad;
mod voice;

use base64::Engine;
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU8, Ordering};
use tauri::{AppHandle, Emitter, Manager, State};
#[cfg(desktop)]
use tauri_plugin_dialog::DialogExt;
#[cfg(desktop)]
use tauri_plugin_opener::OpenerExt;

struct App {
    store: store::Store,
    files: files::Files,
    ai: Arc<ai::Ai>,
    voice: Arc<voice::Voice>,
    sync: Arc<sync::Sync>,
    data_dir: PathBuf,
    page_ready: AtomicBool,
    closing: AtomicU8,
    close_since: std::sync::Mutex<std::time::Instant>,
}

type S<'a> = State<'a, App>;

// ---------- app ----------

/// Opens Windows' "Allow an app through the firewall" screen.
#[tauri::command]
fn open_firewall() -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("control.exe")
            .args(["/name", "Microsoft.WindowsFirewall", "/page", "pageConfigureApps"])
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn app_info(app: AppHandle, st: S) -> Value {
    json!({
        "version": app.package_info().version.to_string(),
        "os": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "ram": ai::ram_gb(),
        "wayland": cfg!(target_os = "linux") && std::env::var_os("WAYLAND_DISPLAY").is_some(),
        // how to call Kerno from the settings of the system
        "order": std::env::var("APPIMAGE").unwrap_or_else(|_| "kerno".into()),
        "dataDir": st.data_dir.to_string_lossy(),
        "mdRoot": st.files.root().map(|p| p.to_string_lossy().into_owned()),
    })
}

#[tauri::command(async)]
fn open_external(app: AppHandle, url: String) -> Result<(), String> {
    let ok = url.starts_with("https://") || url.starts_with("http://") || url.starts_with("mailto:");
    if !ok {
        return Err("Enlace no permitido".into());
    }
    #[cfg(mobile)]
    return phone::call(&app, "open", json!({ "url": url })).map(|_| ());
    #[cfg(desktop)]
    app.opener().open_url(url, None::<&str>).map_err(|e| e.to_string())
}

/// Opens one of Kerno's own folders in the file explorer.
#[tauri::command]
fn reveal(app: AppHandle, st: S, what: String) -> Result<(), String> {
    let p = match what.as_str() {
        "data" => st.data_dir.clone(),
        "backups" => st.store.backups_dir(),
        "models" => st.ai.models_dir.clone(),
        "md" => st.files.root().ok_or("No hay carpeta elegida")?,
        _ => return Err("?".into()),
    };
    let _ = std::fs::create_dir_all(&p);
    #[cfg(mobile)]
    return Err(app.package_info().name.clone());
    #[cfg(desktop)]
    app.opener().open_path(p.to_string_lossy(), None::<&str>).map_err(|e| e.to_string())
}

/// Native "Save as" for exports. Data comes base64-encoded.
#[tauri::command]
async fn save_as(app: AppHandle, name: String, b64: String) -> Result<bool, String> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(b64).map_err(|e| e.to_string())?;
    #[cfg(mobile)]
    return phone::save(&app, &name, &bytes).await;
    #[cfg(desktop)]
    save_dialog(&app, &name, &bytes)
}

#[cfg(desktop)]
fn save_dialog(app: &AppHandle, name: &str, bytes: &[u8]) -> Result<bool, String> {
    let ext = name.rsplit('.').next().unwrap_or("").to_string();
    let mut d = app.dialog().file().set_file_name(name);
    if !ext.is_empty() && ext.len() <= 6 {
        d = d.add_filter(ext.to_uppercase(), &[ext.as_str()]);
    }
    let Some(path) = d.blocking_save_file() else { return Ok(false) };
    let path = path.into_path().map_err(|e| e.to_string())?;
    std::fs::write(path, bytes).map_err(|e| e.to_string())?;
    Ok(true)
}

/// Picks a PDF and returns its text, for turning class notes into cards.
#[cfg(desktop)]
#[tauri::command]
async fn pdf_pick_text(app: AppHandle) -> Result<Option<Value>, String> {
    let Some(p) = app
        .dialog()
        .file()
        .set_title("PDF con tus apuntes")
        .add_filter("PDF", &["pdf"])
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = p.into_path().map_err(|e| e.to_string())?;
    let meta = std::fs::metadata(&path).map_err(|e| e.to_string())?;
    if meta.len() > PDF_MOST {
        return Err("El PDF es demasiado grande (máximo 80 MB)".into());
    }
    let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
    let name = path
        .file_stem()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_else(|| "PDF".into());
    Ok(Some(json!({"name": name, "text": pdf_words(bytes).await?})))
}

/// The same on the phone, where the page picks the file.
#[cfg(mobile)]
#[tauri::command]
async fn pdf_pick_text(name: String, b64: String) -> Result<Option<Value>, String> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(b64).map_err(|e| e.to_string())?;
    if bytes.len() as u64 > PDF_MOST {
        return Err("El PDF es demasiado grande (máximo 80 MB)".into());
    }
    Ok(Some(json!({"name": name, "text": pdf_words(bytes).await?})))
}

const PDF_MOST: u64 = 80 * 1024 * 1024;

async fn pdf_words(bytes: Vec<u8>) -> Result<String, String> {
    // pdf-extract can panic on unusual files: keep the app alive.
    tokio::task::spawn_blocking(move || std::panic::catch_unwind(|| pdf_extract::extract_text_from_mem(&bytes)))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|_| "No se pudo leer este PDF".to_string())?
        .map_err(|_| "No se pudo leer el texto de este PDF".to_string())
}

// ---------- storage ----------

// These run on worker threads ("async"), so a slow disk never freezes the
// window. The page sends one write at a time and waits for it.

#[tauri::command(async)]
fn kv_load(st: S, key: String) -> Result<store::Loaded, String> {
    st.store.load(&key)
}

#[tauri::command(async)]
fn kv_set(st: S, key: String, value: String) -> Result<(), String> {
    st.store.set(&key, &value)
}

#[tauri::command(async)]
fn kv_del(st: S, key: String) -> Result<(), String> {
    st.store.del(&key)
}

/// "Erase everything": notes, backups, linked devices and the link to the
/// Markdown folder (the files in that folder belong to the person and stay).
#[tauri::command(async)]
fn kv_wipe(st: S) -> Result<(), String> {
    st.store.wipe()?;
    st.files.set_root(None)?;
    st.sync.forget_all()
}

#[tauri::command(async)]
fn asset_set(st: S, id: String, value: String, enc: bool) -> Result<(), String> {
    st.store.asset_set(&id, &value, enc)
}

#[tauri::command(async)]
fn asset_del(st: S, id: String, enc: bool) -> Result<(), String> {
    st.store.asset_del(&id, enc)
}

#[tauri::command(async)]
fn assets_clear(st: S, enc: bool) -> Result<(), String> {
    st.store.assets_clear(enc)
}

#[tauri::command(async)]
fn assets_load(st: S, enc: bool) -> Result<store::Assets, String> {
    st.store.assets_load(enc)
}

#[tauri::command(async)]
fn backup_list(st: S) -> Vec<store::Backup> {
    st.store.backups()
}

#[tauri::command(async)]
fn backup_read(st: S, name: String) -> Result<String, String> {
    st.store.backup_read(&name)
}

#[tauri::command(async)]
fn backup_now(st: S) -> Result<(), String> {
    st.store.backup_now()
}

// ---------- closing ----------
// Clicking the X first asks the page to save. The window closes when the page
// says so, or after a few seconds if the page does not answer.

const OPEN: u8 = 0;
/// Waiting for the page to answer.
const ASKED: u8 = 1;
/// The page answered and is saving.
const SAVING: u8 = 2;
/// It could not save and is asking the person what to do.
const TALKING: u8 = 3;

/// The page is up and will answer "kerno-close".
#[tauri::command]
fn close_ready(st: S) {
    st.page_ready.store(true, Ordering::SeqCst);
}

#[tauri::command]
fn close_hold(st: S, talking: bool) {
    st.closing.store(if talking { TALKING } else { SAVING }, Ordering::SeqCst);
}

#[tauri::command]
fn close_cancel(st: S) {
    st.closing.store(OPEN, Ordering::SeqCst);
}

#[tauri::command]
fn close_now(app: AppHandle, st: S) {
    // with the shortcut for jotting things down or the reminders on, Kerno stays next to the clock
    if quick::stays() {
        st.closing.store(OPEN, Ordering::SeqCst);
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.hide();
        }
        return;
    }
    for id in ["quick", "main"] {
        if let Some(w) = app.get_webview_window(id) {
            let _ = w.destroy();
        }
    }
}

fn on_close(w: &tauri::Window, api: &tauri::CloseRequestApi) {
    if w.label() != "main" {
        api.prevent_close();
        let _ = w.hide();
        return;
    }
    let Some(st) = w.try_state::<App>() else { return };
    if !st.page_ready.load(Ordering::SeqCst) {
        return;
    }
    let was = st.closing.load(Ordering::SeqCst);
    let mut since = st.close_since.lock().unwrap();
    // A second click on the X after a long wait: the page is stuck, let it go.
    if was == SAVING && since.elapsed().as_secs() > 20 {
        return;
    }
    api.prevent_close();
    if was == OPEN {
        *since = std::time::Instant::now();
        st.closing.store(ASKED, Ordering::SeqCst);
        let w = w.clone();
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_secs(5));
            if w.state::<App>().closing.load(Ordering::SeqCst) == ASKED {
                let _ = w.destroy();
            }
        });
    }
    let _ = w.emit("kerno-close", ());
}

// ---------- Markdown folder ----------

#[cfg(mobile)]
#[tauri::command]
async fn md_choose() -> Result<Option<String>, String> {
    Ok(None)
}

#[cfg(desktop)]
#[tauri::command]
async fn md_choose(app: AppHandle) -> Result<Option<String>, String> {
    let Some(p) = app.dialog().file().set_title("Carpeta para tus notas").blocking_pick_folder() else {
        return Ok(None);
    };
    let p = p.into_path().map_err(|e| e.to_string())?;
    let st = app.state::<App>();
    st.files.set_root(Some(p.clone()))?;
    Ok(Some(p.to_string_lossy().into_owned()))
}

#[tauri::command]
fn md_clear(st: S) -> Result<(), String> {
    st.files.set_root(None)
}

#[tauri::command(async)]
fn md_write(st: S, rel: String, content: String, expect: Option<u64>) -> Result<u64, String> {
    files::write_text(&st.files, &rel, &content, expect)
}

#[tauri::command(async)]
fn md_rename(st: S, from: String, to: String) -> Result<bool, String> {
    files::rename(&st.files, &from, &to)
}

#[tauri::command(async)]
fn md_write_b64(st: S, rel: String, b64: String) -> Result<u64, String> {
    files::write_b64(&st.files, &rel, &b64)
}

#[tauri::command(async)]
fn md_read(st: S, rel: String) -> Result<String, String> {
    files::read_text(&st.files, &rel)
}

#[tauri::command(async)]
fn md_read_b64(st: S, rel: String) -> Result<String, String> {
    files::read_b64(&st.files, &rel)
}

#[tauri::command(async)]
fn md_remove(st: S, rel: String) -> Result<(), String> {
    files::remove(&st.files, &rel)
}

/// Removes a file of the notes folder for good: its note is protected now.
#[tauri::command(async)]
fn md_wipe(st: S, rel: String) -> Result<(), String> {
    files::wipe(&st.files, &rel)
}

#[tauri::command(async)]
fn md_scan(st: S) -> Result<files::Scan, String> {
    files::scan(&st.files)
}

// ---------- local AI ----------

#[tauri::command]
fn ai_status(st: S) -> ai::Status {
    st.ai.status()
}

#[tauri::command]
async fn ai_download(app: AppHandle, id: String) -> Result<(), String> {
    let a = app.state::<App>().ai.clone();
    a.download(&move |e, v| { let _ = app.emit(e, v); }, &id).await
}

#[tauri::command]
fn ai_cancel(st: S) {
    st.ai.cancel_download()
}

#[tauri::command]
fn ai_delete(st: S, id: String) -> Result<(), String> {
    st.ai.delete(&id)
}

/// The model picked in the installer, if it still has to be set up.
#[tauri::command]
fn ai_pending(st: S) -> Option<String> {
    let p = st.ai.models_dir.join("choice.txt");
    let id = std::fs::read_to_string(p).ok()?.trim().to_string();
    ai::model(&id).map(|m| m.id.to_string())
}

#[tauri::command]
fn ai_pending_clear(st: S) {
    let _ = std::fs::remove_file(st.ai.models_dir.join("choice.txt"));
}

#[tauri::command]
fn ai_unload(st: S) {
    st.ai.stop()
}

/// The model that was working when Kerno was closed the last time, if it was in the middle of something.
#[tauri::command]
fn ai_fell(st: S) -> Option<String> {
    st.ai.fell()
}

#[tauri::command]
fn ai_stop(st: S, req: String) {
    st.ai.request_stop(&req)
}

#[allow(clippy::too_many_arguments)]
#[tauri::command]
async fn ai_chat(
    app: AppHandle,
    model: String,
    req: String,
    messages: Value,
    max_tokens: Option<u32>,
    temperature: Option<f32>,
    json: Option<bool>,
    schema: Option<Value>,
    think: Option<bool>,
) -> Result<String, String> {
    let a = app.state::<App>().ai.clone();
    a.chat(&move |e, v| { let _ = app.emit(e, v); }, &model, &req, messages, max_tokens.unwrap_or(800), temperature.unwrap_or(0.3), json.unwrap_or(false), schema, think.unwrap_or(false))
        .await
}

// ---------- dictation ----------

#[tauri::command(async)]
fn voice_status(st: S) -> Value {
    st.voice.status()
}

/// Loads the voice engine while the microphone is being opened. With little
/// memory in the graphics card, the AI makes room for it.
#[tauri::command]
fn voice_warm(app: AppHandle) {
    let st = app.state::<App>();
    if st.ai.gpu_known().is_some_and(|g| g.vram_mb < 5500) {
        st.ai.stop();
    }
    let v = st.voice.clone();
    tauri::async_runtime::spawn(async move { v.warm().await });
}

fn style(lang: Option<String>, usual: Option<String>, before: Option<String>, before_lang: Option<String>) -> voice::Style {
    voice::Style {
        lang: lang.filter(|l| l != "auto"),
        usual: usual.unwrap_or_default(),
        before: before.unwrap_or_default(),
        before_lang: before_lang.unwrap_or_default(),
    }
}

#[tauri::command]
async fn dictate_start(app: AppHandle, id: String, lang: Option<String>, usual: Option<String>, before: Option<String>, before_lang: Option<String>) -> Result<(), String> {
    let v = app.state::<App>().voice.clone();
    let emit: Arc<ai::Emit> = Arc::new(move |e: &str, d: Value| { let _ = app.emit(e, d); });
    v.open(emit, id, style(lang, usual, before, before_lang))
}

/// Audio from the page: raw bytes, or a list of numbers when the page has to
/// use the slower channel.
fn audio(body: &tauri::ipc::InvokeBody) -> Result<Vec<u8>, String> {
    match body {
        tauri::ipc::InvokeBody::Raw(b) => Ok(b.clone()),
        tauri::ipc::InvokeBody::Json(Value::Array(v)) => Ok(v.iter().map(|x| x.as_u64().unwrap_or(0) as u8).collect()),
        _ => Err("?".into()),
    }
}

/// A piece of audio: they arrive several times per second.
#[tauri::command]
fn dictate_push(st: S, req: tauri::ipc::Request<'_>) -> Result<bool, String> {
    let id = req.headers().get("x-id").and_then(|h| h.to_str().ok()).unwrap_or("");
    st.voice.push(id, &audio(req.body())?)
}

#[tauri::command]
async fn dictate_stop(app: AppHandle, id: String) -> Result<String, String> {
    let v = app.state::<App>().voice.clone();
    v.close(&id).await
}

#[tauri::command]
fn dictate_cancel(st: S, id: String) {
    st.voice.cancel(&id)
}

/// Writes a whole recording: raw audio in the body, options in the headers.
#[tauri::command]
async fn voice_file(app: AppHandle, req: tauri::ipc::Request<'_>) -> Result<Value, String> {
    let h = |k: &str| req.headers().get(k).and_then(|h| h.to_str().ok()).map(str::to_string);
    let (id, how) = (h("x-id").unwrap_or_default(), style(h("x-lang"), h("x-usual"), None, None));
    let (b, v, a) = (audio(req.body())?, app.state::<App>().voice.clone(), app.clone());
    v.file(&move |e, d| { let _ = a.emit(e, d); }, &id, &b, how).await
}

/// The voice model picked in the installer, if it still has to arrive.
#[tauri::command]
fn voice_pending(st: S) -> Option<String> {
    let p = st.ai.models_dir.join("voice-choice.txt");
    let id = std::fs::read_to_string(p).ok()?.trim().to_string();
    ai::VOICES.iter().find(|m| m.id == id).map(|m| m.id.to_string())
}

#[tauri::command]
fn voice_pending_clear(st: S) {
    let _ = std::fs::remove_file(st.ai.models_dir.join("voice-choice.txt"));
}

#[tauri::command]
fn ai_warm(app: AppHandle, model: String) {
    let a = app.state::<App>().ai.clone();
    tauri::async_runtime::spawn(async move { a.warm(&model).await });
}

// ---------- sync ----------

#[tauri::command]
fn sync_status(st: S) -> Value {
    st.sync.status()
}

#[tauri::command]
fn sync_enable(app: AppHandle, st: S, on: bool) -> Result<Value, String> {
    st.sync.set_enabled(&app, on)?;
    Ok(st.sync.status())
}

#[tauri::command]
fn sync_rename(st: S, name: String) -> Result<(), String> {
    st.sync.set_name(&name)
}

#[tauri::command]
fn sync_pair_start(app: AppHandle, st: S) -> Result<Value, String> {
    st.sync.pair_start(&app)
}

#[tauri::command]
fn sync_pair_cancel(st: S) {
    st.sync.pair_cancel()
}

#[tauri::command]
async fn sync_pair_join(app: AppHandle, code: String) -> Result<Value, String> {
    let s = app.state::<App>().sync.clone();
    s.pair_join(&app, &code).await
}

#[tauri::command]
fn sync_forget(st: S, id: String) -> Result<(), String> {
    st.sync.forget(&id)
}

#[tauri::command]
fn sync_mark(st: S, id: String, t: i64) -> Result<(), String> {
    st.sync.mark(&id, t)
}

#[tauri::command]
async fn sync_call(app: AppHandle, peer: String, op: String, data: Value) -> Result<Value, String> {
    let s = app.state::<App>().sync.clone();
    s.call(&peer, &op, data).await
}

#[tauri::command]
fn sync_reply(st: S, rid: String, data: Value) {
    st.sync.reply(&rid, data)
}

/// The voice engine: next to the AI, whose libraries it shares, or in its
/// own folder when a release had to ship the complete one.
#[cfg(mobile)]
fn voice_engines(_: &AppHandle) -> [PathBuf; 2] {
    [phone::engine("whisper-server"), PathBuf::from("none")]
}

#[cfg(mobile)]
fn llama_server(_: &AppHandle) -> PathBuf {
    phone::engine("llama-server")
}

#[cfg(desktop)]
fn voice_engines(app: &AppHandle) -> [PathBuf; 2] {
    let exe = if cfg!(windows) { "whisper-server.exe" } else { "whisper-server" };
    if let Ok(p) = std::env::var("KERNO_WHISPER") {
        return [PathBuf::from(p), PathBuf::from("none")];
    }
    let own = app.path().resource_dir().map(|d| d.join("resources").join("whisper").join(exe)).unwrap_or_else(|_| PathBuf::from("none"));
    [llama_server(app).with_file_name(exe), own]
}

#[cfg(desktop)]
fn llama_server(app: &AppHandle) -> PathBuf {
    let exe = if cfg!(windows) { "llama-server.exe" } else { "llama-server" };
    if let Ok(p) = std::env::var("KERNO_LLAMA_SERVER") {
        return PathBuf::from(p);
    }
    app.path()
        .resource_dir()
        .map(|d| d.join("resources").join("llama").join(exe))
        .unwrap_or_else(|_| PathBuf::from(exe))
}

#[cfg(desktop)]
fn plugins(mut builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    // KERNO_MULTI lets the tests run two copies side by side.
    if std::env::var_os("KERNO_MULTI").is_none() {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, args, _cwd| quick::again(app, &args)));
    }
    builder
        // the page shows the window when it is ready, or leaves it hidden when Kerno starts with the computer
        .plugin(
            tauri_plugin_window_state::Builder::default()
                // DECORATIONS out too: with it, a window saved by an older version got the bar of Windows back over ours
                .with_state_flags({
                    use tauri_plugin_window_state::StateFlags as F;
                    F::SIZE | F::POSITION | F::MAXIMIZED | F::FULLSCREEN
                })
                .with_denylist(&["quick"])
                .build(),
        )
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, Some(vec!["--hidden"])))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
}

#[cfg(mobile)]
fn plugins(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    builder.plugin(phone::init())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    plugins(tauri::Builder::default())
        .on_window_event(|w, e| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = e {
                on_close(w, api);
            }
        })
        .setup(|app| {
            let handle = app.handle().clone();
            let data_dir = std::env::var("KERNO_DATA_DIR")
                .map(PathBuf::from)
                .or_else(|_| app.path().app_data_dir())
                .expect("no data dir");
            std::fs::create_dir_all(&data_dir)?;
            let sync = sync::Sync::new(data_dir.join("sync.json"));
            if sync.cfg.lock().unwrap().enabled {
                let _ = sync.start(&handle);
            }
            #[cfg(target_os = "linux")]
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.with_webview(|v| linux::microphone(&v.inner()));
            }
            #[cfg(desktop)]
            if let Some(w) = app.get_webview_window("main").filter(|_| !quick::from_startup()) {
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(4));
                    let _ = w.show();
                });
            }
            // Models are big: they live in the local (non-roaming) data folder,
            // where the installer also downloads the ones chosen during setup.
            let ai = ai::Ai::new(
                std::env::var("KERNO_DATA_DIR")
                    .map(|d| PathBuf::from(d).join("models"))
                    .or_else(|_| app.path().app_local_data_dir().map(|d| d.join("models")))
                    .unwrap_or_else(|_| data_dir.join("models")),
                llama_server(&handle),
            );
            update::tidy(&data_dir);
            app.manage(update::Update::default());
            app.manage(App {
                store: store::Store::new(data_dir.join("notes")),
                files: files::Files::new(&data_dir),
                voice: voice::Voice::new(ai.clone(), voice_engines(&handle)),
                ai,
                sync,
                data_dir,
                page_ready: AtomicBool::new(false),
                closing: AtomicU8::new(OPEN),
                close_since: std::sync::Mutex::new(std::time::Instant::now()),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            open_firewall,
            app_info,
            open_external,
            reveal,
            save_as,
            pdf_pick_text,
            kv_load,
            kv_set,
            kv_del,
            kv_wipe,
            asset_set,
            asset_del,
            assets_clear,
            assets_load,
            backup_list,
            backup_read,
            backup_now,
            close_ready,
            close_hold,
            close_cancel,
            close_now,
            md_choose,
            md_clear,
            md_write,
            md_rename,
            md_write_b64,
            md_read,
            md_read_b64,
            md_remove,
            md_wipe,
            md_scan,
            ai_status,
            ai_download,
            ai_cancel,
            ai_delete,
            ai_unload,
            ai_warm,
            voice_status,
            voice_warm,
            voice_file,
            voice_pending,
            voice_pending_clear,
            dictate_start,
            dictate_push,
            dictate_stop,
            dictate_cancel,
            ai_pending,
            ai_pending_clear,
            ai_stop,
            ai_fell,
            ai_chat,
            sync_status,
            sync_enable,
            sync_rename,
            sync_pair_start,
            sync_pair_cancel,
            sync_pair_join,
            sync_forget,
            sync_mark,
            sync_call,
            sync_reply,
            quick::quick_set,
            quick::background_set,
            remind::remind_set,
            remind::notice_show,
            remind::notice_ok,
            quick::quick_send,
            quick::quick_hide,
            quick::start_hidden,
            update::update_check,
            update::update_get,
            update::update_cancel,
            update::update_install,
            #[cfg(mobile)]
            phone::phone
        ])
        .build(tauri::generate_context!())
        .expect("error while running Kerno")
        .run(|app, event| {
            if let tauri::RunEvent::Exit = event {
                let st = app.state::<App>();
                st.ai.stop();
                st.voice.stop();
                st.sync.stop();
            }
        });
}

#[cfg(test)]
mod tests {
    #[test]
    fn pdf_text_is_extracted() {
        let Ok(bytes) = std::fs::read("/tmp/kerno-test.pdf") else { return };
        let t = pdf_extract::extract_text_from_mem(&bytes).unwrap();
        assert!(t.contains("mitocondria"), "{t}");
    }
}
