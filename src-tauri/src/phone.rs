//! The phone app: what Android has to do (KernoPlugin.kt, in gen/android) and where things are in an Android app.
use serde_json::{json, Value};
use std::path::PathBuf;
use tauri::plugin::{Builder, PluginHandle, TauriPlugin};
use tauri::{AppHandle, Manager, Wry};

struct Android(PluginHandle<Wry>);

pub fn init() -> TauriPlugin<Wry> {
    Builder::<Wry>::new("kerno")
        .setup(|app, api| {
            app.manage(Android(api.register_android_plugin("app.kerno", "KernoPlugin")?));
            Ok(())
        })
        .build()
}

/// Asks Android for something and waits for the answer. Never from the main thread, which is the one that answers.
pub fn call(app: &AppHandle, what: &str, args: Value) -> Result<Value, String> {
    app.state::<Android>().0.run_mobile_plugin::<Value>(what, args).map_err(|e| e.to_string())
}

/// What the page can ask Android for.
const OPEN: [&str; 14] =
    ["buzz", "health", "about", "bars", "plan", "notices", "share", "taken", "bioReady", "bioSave", "bioOpen", "bioClear", "copy", "awake"];

#[tauri::command]
pub async fn phone(app: AppHandle, what: String, args: Option<Value>) -> Result<Value, String> {
    if !OPEN.contains(&what.as_str()) {
        return Err("?".into());
    }
    tokio::task::spawn_blocking(move || call(&app, &what, args.unwrap_or_else(|| json!({})))).await.map_err(|e| e.to_string())?
}

/// "Save as": Android asks where, and the file goes there. It passes through our own cache, which is emptied after.
pub async fn save(app: &AppHandle, name: &str, bytes: &[u8]) -> Result<bool, String> {
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("out");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file = dir.join("file");
    std::fs::write(&file, bytes).map_err(|e| e.to_string())?;
    let (app, args) = (app.clone(), json!({ "name": name, "path": file.to_string_lossy() }));
    let r = tokio::task::spawn_blocking(move || call(&app, "save", args)).await.map_err(|e| e.to_string())?;
    let _ = std::fs::remove_file(file);
    Ok(r?["ok"].as_bool().unwrap_or(false))
}

/// The engines travel in the package as native libraries, the only files of an app that Android lets it run. They are
/// next to the library of Kerno itself, whose place the system says in the memory map.
pub fn engine(name: &str) -> PathBuf {
    std::fs::read_to_string("/proc/self/maps")
        .ok()
        .and_then(|m| m.lines().find_map(|l| l.find('/').map(|i| PathBuf::from(&l[i..])).filter(|p| p.ends_with("libkerno_lib.so"))))
        .and_then(|p| p.parent().map(|d| d.join(format!("lib{name}.so"))))
        .unwrap_or_else(|| PathBuf::from("none"))
}
