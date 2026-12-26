//! Reminders for tasks. The page decides what to say and when; here is what it cannot do by itself: a clock that keeps
//! going while the window is hidden, whether somebody is at the computer, and the system's own notifications with their
//! buttons. It is off until the person turns it on.
use std::sync::atomic::{AtomicU32, Ordering};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

/// Each time it is turned on or off this goes up, and the clock of before stops.
static TURN: AtomicU32 = AtomicU32::new(0);

#[derive(serde::Serialize, Clone)]
struct Tick {
    /// Seconds since the keyboard or the mouse were last used.
    idle: u64,
}

#[derive(serde::Serialize, Clone)]
struct Answer {
    id: String,
    /// `done`, `next`, or nothing when the notification itself was touched.
    act: String,
}

#[tauri::command]
pub fn remind_set(app: AppHandle, on: bool) {
    let mine = TURN.fetch_add(1, Ordering::SeqCst) + 1;
    if !on {
        return;
    }
    system::ready(&app);
    std::thread::spawn(move || {
        // the page needs a moment to read the notes
        std::thread::sleep(Duration::from_secs(3));
        while TURN.load(Ordering::SeqCst) == mine {
            let _ = app.emit_to("main", "kerno-tick", Tick { idle: system::idle() });
            // short steps, so that waking up from sleep does not leave a long wait behind
            for _ in 0..10 {
                std::thread::sleep(Duration::from_secs(2));
                if TURN.load(Ordering::SeqCst) != mine {
                    return;
                }
            }
        }
    });
}

/// Shows a notification. `buttons` are (what it is, what it says).
#[tauri::command]
pub async fn notice_show(app: AppHandle, id: String, title: String, body: String, buttons: Vec<(String, String)>) -> Result<(), String> {
    system::ready(&app);
    system::show(&app, id, title, body, buttons)
}

/// Whether the person lets programs, and Kerno, show notifications.
#[tauri::command]
pub fn notice_ok(app: AppHandle) -> bool {
    system::allowed(&app)
}

/// Somebody touched the notification: without a button, Kerno comes to the front.
fn answer(app: &AppHandle, id: &str, act: &str) {
    if act.is_empty() {
        crate::quick::open_main(app);
    }
    let _ = app.emit_to("main", "kerno-notice", Answer { id: id.into(), act: act.into() });
}

#[cfg(windows)]
mod system {
    use super::answer;
    use tauri::{AppHandle, Manager};
    use tauri_winrt_notification::{Duration, Scenario, Sound, Toast};
    use windows_sys::Win32::System::SystemInformation::GetTickCount;
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO};

    /// The name and the icon the notification carries. The installer gives them to the shortcut in the Start menu;
    /// written here too, they are right even without that shortcut.
    pub fn ready(app: &AppHandle) {
        static ONCE: std::sync::Once = std::sync::Once::new();
        ONCE.call_once(|| {
            let id = &app.config().identifier;
            let hkcu = winreg::RegKey::predef(winreg::enums::HKEY_CURRENT_USER);
            let Ok((key, _)) = hkcu.create_subkey(format!(r"Software\Classes\AppUserModelId\{id}")) else { return };
            let _ = key.set_value("DisplayName", &"Kerno");
            if let Ok(dir) = app.path().app_local_data_dir() {
                let icon = dir.join("notice.png");
                let _ = std::fs::create_dir_all(&dir);
                if std::fs::write(&icon, include_bytes!("../icons/128x128.png")).is_ok() {
                    let _ = key.set_value("IconUri", &icon.to_string_lossy().to_string());
                }
            }
        });
    }

    pub fn allowed(app: &AppHandle) -> bool {
        let hkcu = winreg::RegKey::predef(winreg::enums::HKEY_CURRENT_USER);
        let off = |path: String, name: &str| hkcu.open_subkey(path).and_then(|k| k.get_value::<u32, _>(name)).is_ok_and(|v| v == 0);
        let base = r"Software\Microsoft\Windows\CurrentVersion";
        !off(format!(r"{base}\PushNotifications"), "ToastEnabled") && !off(format!(r"{base}\Notifications\Settings\{}", app.config().identifier), "Enabled")
    }

    pub fn idle() -> u64 {
        let mut i = LASTINPUTINFO { cbSize: std::mem::size_of::<LASTINPUTINFO>() as u32, dwTime: 0 };
        // SAFETY: the structure is ours and says its own size; both calls only read the system's counters.
        let now = unsafe {
            if GetLastInputInfo(&mut i) == 0 {
                return 0;
            }
            GetTickCount()
        };
        u64::from(now.wrapping_sub(i.dwTime)) / 1000
    }

    pub fn show(app: &AppHandle, id: String, title: String, body: String, buttons: Vec<(String, String)>) -> Result<(), String> {
        let mut t = Toast::new(&app.config().identifier).title(&title).sound(Some(Sound::Reminder)).duration(Duration::Long);
        let mut lines = body.splitn(2, '\n');
        if let Some(a) = lines.next() {
            t = t.text1(a);
        }
        if let Some(b) = lines.next() {
            t = t.text2(b);
        }
        for (act, label) in &buttons {
            t = t.add_button(label, act);
        }
        // with buttons it stays on the screen until somebody answers, as the ones from the calendar do
        if !buttons.is_empty() {
            t = t.scenario(Scenario::Reminder);
        }
        let app = app.clone();
        t.on_activated(move |act| {
            answer(&app, &id, act.as_deref().unwrap_or(""));
            Ok(())
        })
        .show()
        .map_err(|e| e.to_string())
    }
}

#[cfg(not(windows))]
mod system {
    use super::answer;
    use tauri::AppHandle;

    pub fn ready(_: &AppHandle) {}

    pub fn allowed(_: &AppHandle) -> bool {
        true
    }

    pub fn idle() -> u64 {
        0
    }

    pub fn show(app: &AppHandle, id: String, title: String, body: String, buttons: Vec<(String, String)>) -> Result<(), String> {
        let mut n = notify_rust::Notification::new();
        n.appname("Kerno").summary(&title).body(&body).icon("kerno");
        #[cfg(target_os = "linux")]
        {
            n.action("default", "Kerno");
            for (act, label) in &buttons {
                n.action(act, label);
            }
            let h = n.show().map_err(|e| e.to_string())?;
            let app = app.clone();
            std::thread::spawn(move || {
                h.wait_for_action(|a| match a {
                    "__closed" => {}
                    "default" => answer(&app, &id, ""),
                    a => answer(&app, &id, a),
                })
            });
            Ok(())
        }
        #[cfg(not(target_os = "linux"))]
        {
            let _ = (app, id, buttons, answer as fn(&AppHandle, &str, &str));
            n.show().map(|_| ()).map_err(|e| e.to_string())
        }
    }
}
