//! What quick.rs does on computers has no place on a phone: there is no other window and nothing waits in the background.
use tauri::AppHandle;

pub fn stays() -> bool {
    false
}

#[tauri::command]
pub fn quick_set() {}

#[tauri::command]
pub fn background_set() {}

#[tauri::command]
pub fn quick_send(_app: AppHandle) {}

#[tauri::command]
pub fn quick_hide() {}

#[tauri::command]
pub fn start_hidden() -> bool {
    false
}
