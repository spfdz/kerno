//! Jotting something down from any program. A shortcut that works everywhere opens a small window, and what is
//! written there becomes a new note. It is off until the person turns it on in Settings. While this or the reminders
//! (remind.rs) are on, closing Kerno's window leaves it next to the clock, because both need Kerno running.
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

const ID: &str = "quick";
const TRAY: &str = "kerno";
const SIZE: (f64, f64) = (560.0, 236.0);
static ON: AtomicBool = AtomicBool::new(false);
static QUIT: AtomicBool = AtomicBool::new(false);

/// Whether closing the main window should only hide it.
pub fn stays() -> bool {
    ON.load(Ordering::SeqCst) && !QUIT.load(Ordering::SeqCst)
}

/// Started with the computer: it waits next to the clock, without a window.
pub fn from_startup() -> bool {
    std::env::args().any(|a| a == "--hidden")
}

/// Opened while it was already open. `--jot` shows the small window: under Wayland programs cannot have shortcuts of
/// their own, and the one the person makes in the settings of the system calls it this way.
pub fn again(app: &AppHandle, args: &[String]) {
    if args.iter().any(|a| a == "--jot") && app.get_webview_window(ID).is_some() {
        let app = app.clone();
        std::thread::spawn(move || toggle(&app));
    } else {
        open_main(app);
    }
}

fn wayland() -> bool {
    cfg!(target_os = "linux") && std::env::var_os("WAYLAND_DISPLAY").is_some()
}

/// On Linux the icon next to the clock needs a library that some systems do not bring, and asking for it without it
/// would close Kerno.
fn has_tray() -> bool {
    #[cfg(target_os = "linux")]
    return ["libayatana-appindicator3.so.1", "libappindicator3.so.1"]
        .iter()
        // SAFETY: it only finds out whether the library is there; it is the same one the icon opens afterwards.
        .any(|n| unsafe { libloading::Library::new(n) }.map(std::mem::forget).is_ok());
    #[cfg(not(target_os = "linux"))]
    true
}

pub fn open_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// Shows the small window near the top of the screen the mouse is on, or hides it if it is already in front.
fn toggle(app: &AppHandle) {
    let Some(w) = app.get_webview_window(ID) else { return };
    if w.is_visible().unwrap_or(false) && w.is_focused().unwrap_or(false) {
        let _ = w.hide();
        return;
    }
    let at = app.cursor_position().ok().and_then(|p| app.monitor_from_point(p.x, p.y).ok().flatten()).or_else(|| w.primary_monitor().ok().flatten());
    if let Some(m) = at {
        let (p, z) = (m.position(), m.size());
        // before it is shown for the first time, the system does not know how big it is
        let wide = (SIZE.0 * m.scale_factor()) as i32;
        let _ = w.set_position(PhysicalPosition::new(p.x + (z.width as i32 - wide) / 2, p.y + (z.height as f64 * 0.2) as i32));
    }
    let _ = w.show();
    let _ = w.set_focus();
    let _ = w.emit_to(ID, "quick-open", ());
}

/// `jot` is only there when the shortcut is on.
fn tray(app: &AppHandle, open: &str, jot: Option<&str>, quit: &str) -> tauri::Result<()> {
    let menu = Menu::new(app)?;
    if let Some(jot) = jot {
        menu.append(&MenuItem::with_id(app, "jot", jot, true, None::<&str>)?)?;
    }
    menu.append(&MenuItem::with_id(app, "open", open, true, None::<&str>)?)?;
    menu.append(&MenuItem::with_id(app, "quit", quit, true, None::<&str>)?)?;
    if let Some(t) = app.tray_by_id(TRAY) {
        return t.set_menu(Some(menu));
    }
    let mut b = TrayIconBuilder::with_id(TRAY).tooltip("Kerno").menu(&menu).show_menu_on_left_click(false);
    if let Some(i) = app.default_window_icon() {
        b = b.icon(i.clone());
    }
    b.on_menu_event(|app, e| match e.id().as_ref() {
        "jot" => {
            let app = app.clone();
            std::thread::spawn(move || toggle(&app));
        }
        "open" => open_main(app),
        "quit" => {
            // the page saves first, as when the window is closed
            QUIT.store(true, Ordering::SeqCst);
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.close();
            }
        }
        _ => {}
    })
    .on_tray_icon_event(|t, e| {
        if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
            open_main(t.app_handle());
        }
    })
    .build(app)?;
    Ok(())
}

/// Turns it on with a shortcut, or off. `look` is what the small window needs to look like the rest of Kerno.
#[tauri::command]
pub async fn quick_set(app: AppHandle, on: bool, keys: String, look: String) -> Result<(), String> {
    let gs = app.global_shortcut();
    let _ = gs.unregister_all();
    if !on {
        if let Some(w) = app.get_webview_window(ID) {
            let _ = w.destroy();
        }
        return Ok(());
    }
    let set = gs.on_shortcut(keys.as_str(), |app, _, e| {
        if e.state == ShortcutState::Pressed {
            // on another thread: here it would wait for the same loop that has to answer
            let app = app.clone();
            std::thread::spawn(move || toggle(&app));
        }
    });
    if !wayland() {
        set.map_err(|_| "taken".to_string())?;
    }
    match app.get_webview_window(ID) {
        Some(_) => {
            let _ = app.emit_to(ID, "quick-look", &look);
        }
        None => {
            WebviewWindowBuilder::new(&app, ID, WebviewUrl::App(format!("quick.html?{look}").into()))
                .title("Kerno")
                .inner_size(SIZE.0, SIZE.1)
                .resizable(false)
                .maximizable(false)
                .minimizable(false)
                .decorations(false)
                .always_on_top(true)
                .skip_taskbar(true)
                .visible(false)
                .build()
                .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

/// Whether Kerno keeps going next to the clock when its window is closed, and whether it starts with the computer.
#[tauri::command]
pub async fn background_set(app: AppHandle, on: bool, jot: bool, startup: bool, words: Vec<String>) -> Result<(), String> {
    let auto = app.autolaunch();
    if on {
        if !has_tray() {
            return Err("tray".into());
        }
        let w = |i: usize, d: &str| words.get(i).cloned().unwrap_or_else(|| d.to_string());
        let j = w(1, "Jot something down");
        tray(&app, &w(0, "Open Kerno"), jot.then_some(j.as_str()), &w(2, "Quit")).map_err(|e| e.to_string())?;
    } else {
        let _ = app.remove_tray_by_id(TRAY);
    }
    ON.store(on, Ordering::SeqCst);
    let startup = on && startup;
    if startup != auto.is_enabled().unwrap_or(false) {
        let _ = if startup { auto.enable() } else { auto.disable() };
    }
    Ok(())
}

/// What was written goes to the page, which makes the note.
#[tauri::command]
pub fn quick_send(app: AppHandle, text: String) -> Result<(), String> {
    app.emit_to("main", "kerno-quick", text).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn quick_hide(app: AppHandle) {
    if let Some(w) = app.get_webview_window(ID) {
        let _ = w.hide();
    }
}

#[tauri::command]
pub fn start_hidden() -> bool {
    from_startup()
}
