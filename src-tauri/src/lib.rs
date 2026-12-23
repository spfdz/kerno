//! Kerno desktop: the Kerno app in a native window, with real files on disk,
//! a Markdown folder, local AI and device-to-device sync.

mod ai;
mod files;
mod store;
mod sync;

use base64::Engine;
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU8, Ordering};
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

struct App {
    store: store::Store,
    files: files::Files,
    ai: Arc<ai::Ai>,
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
        "dataDir": st.data_dir.to_string_lossy(),
        "mdRoot": st.files.root().map(|p| p.to_string_lossy().into_owned()),
    })
}

#[tauri::command]
fn open_external(app: AppHandle, url: String) -> Result<(), String> {
    let ok = url.starts_with("https://") || url.starts_with("http://") || url.starts_with("mailto:");
    if !ok {
        return Err("Enlace no permitido".into());
    }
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
    app.opener().open_path(p.to_string_lossy(), None::<&str>).map_err(|e| e.to_string())
}

/// Native "Save as" for exports. Data comes base64-encoded.
#[tauri::command]
async fn save_as(app: AppHandle, name: String, b64: String) -> Result<bool, String> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(b64).map_err(|e| e.to_string())?;
    let ext = name.rsplit('.').next().unwrap_or("").to_string();
    let mut d = app.dialog().file().set_file_name(&name);
    if !ext.is_empty() && ext.len() <= 6 {
        d = d.add_filter(ext.to_uppercase(), &[ext.as_str()]);
    }
    let Some(path) = d.blocking_save_file() else { return Ok(false) };
    let path = path.into_path().map_err(|e| e.to_string())?;
    std::fs::write(path, bytes).map_err(|e| e.to_string())?;
    Ok(true)
}

/// Picks a PDF and returns its text, for turning class notes into cards.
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
    if meta.len() > 80 * 1024 * 1024 {
        return Err("El PDF es demasiado grande (máximo 80 MB)".into());
    }
    let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
    let name = path
        .file_stem()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_else(|| "PDF".into());
    // pdf-extract can panic on unusual files: keep the app alive.
    let text = tokio::task::spawn_blocking(move || {
        std::panic::catch_unwind(|| pdf_extract::extract_text_from_mem(&bytes))
    })
    .await
    .map_err(|e| e.to_string())?
    .map_err(|_| "No se pudo leer este PDF".to_string())?
    .map_err(|_| "No se pudo leer el texto de este PDF".to_string())?;
    Ok(Some(json!({"name": name, "text": text})))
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
fn close_now(app: AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.destroy();
    }
}

fn on_close(w: &tauri::Window, api: &tauri::CloseRequestApi) {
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

#[tauri::command]
fn voice_status(st: S) -> Value {
    st.ai.voice_status()
}

#[tauri::command]
async fn voice_transcribe(app: AppHandle, wav: String, lang: Option<String>) -> Result<String, String> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD.decode(wav.as_bytes()).map_err(|e| e.to_string())?;
    let a = app.state::<App>().ai.clone();
    a.transcribe(bytes, lang.unwrap_or_else(|| "auto".into())).await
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

fn whisper_cli(app: &AppHandle) -> PathBuf {
    let exe = if cfg!(windows) { "whisper-cli.exe" } else { "whisper-cli" };
    if let Ok(p) = std::env::var("KERNO_WHISPER") {
        return PathBuf::from(p);
    }
    app.path()
        .resource_dir()
        .map(|d| d.join("resources").join("whisper").join(exe))
        .unwrap_or_else(|_| PathBuf::from(exe))
}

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

pub fn run() {
    let mut builder = tauri::Builder::default();
    // KERNO_MULTI lets the tests run two copies side by side.
    if std::env::var_os("KERNO_MULTI").is_none() {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }));
    }
    builder
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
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
            if let Some(w) = app.get_webview_window("main") {
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(4));
                    let _ = w.show();
                });
            }
            app.manage(App {
                store: store::Store::new(data_dir.join("notes")),
                files: files::Files::new(&data_dir),
                // Models are big: they live in the local (non-roaming) data folder,
                // where the installer also downloads the one chosen during setup.
                ai: ai::Ai::new(
                    std::env::var("KERNO_DATA_DIR")
                        .map(|d| PathBuf::from(d).join("models"))
                        .or_else(|_| app.path().app_local_data_dir().map(|d| d.join("models")))
                        .unwrap_or_else(|_| data_dir.join("models")),
                    llama_server(&handle),
                    whisper_cli(&handle),
                ),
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
            md_scan,
            ai_status,
            ai_download,
            ai_cancel,
            ai_delete,
            ai_unload,
            ai_warm,
            voice_status,
            voice_transcribe,
            ai_pending,
            ai_pending_clear,
            ai_stop,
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
            sync_reply
        ])
        .build(tauri::generate_context!())
        .expect("error while running Kerno")
        .run(|app, event| {
            if let tauri::RunEvent::Exit = event {
                let st = app.state::<App>();
                st.ai.stop();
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
