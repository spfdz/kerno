//! Reminders on the phone: Android keeps the clock, even with Kerno closed. The page gives it what comes next (`plan`, in
//! phone.rs), so here there is no clock to run.
use serde_json::json;
use tauri::AppHandle;

#[tauri::command]
pub fn remind_set() {}

#[tauri::command]
pub async fn notice_show(app: AppHandle, id: String, title: String, body: String) -> Result<(), String> {
    tokio::task::spawn_blocking(move || crate::phone::call(&app, "notice", json!({ "id": id, "title": title, "body": body })).map(|_| ()))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn notice_ok(app: AppHandle) -> bool {
    tokio::task::spawn_blocking(move || crate::phone::call(&app, "notices", json!({ "ask": false }))).await.ok().and_then(|r| r.ok()).is_some_and(|v| v["ok"] == true)
}
