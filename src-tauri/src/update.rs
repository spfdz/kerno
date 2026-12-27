//! New versions: asks GitHub which is the latest, downloads its installer,
//! checks that it is exactly the published file and hands over to it.
//! Nothing about the person or their notes is ever sent.

use serde::Deserialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager, State};

const API: &str = "https://api.github.com/repos/spfdz/kerno/releases/latest";
const FILES: &str = "https://github.com/spfdz/kerno/releases/download/";
const NEWS: &str = "https://raw.githubusercontent.com/spfdz/kerno/";
/// Installers are around 30 MB: anything beyond this is not one.
const MOST: u64 = 400 * 1024 * 1024;

#[derive(Deserialize)]
struct Release {
    tag_name: String,
    #[serde(default)]
    assets: Vec<Asset>,
}

#[derive(Deserialize)]
struct Asset {
    name: String,
    browser_download_url: String,
    #[serde(default)]
    size: u64,
    #[serde(default)]
    digest: Option<String>,
}

/// What there is to install, once GitHub has answered.
#[derive(Clone, Debug, PartialEq)]
struct Found {
    version: String,
    url: String,
    size: u64,
    sum: String,
}

#[derive(Default)]
pub struct Update {
    found: Mutex<Option<Found>>,
    file: Mutex<Option<PathBuf>>,
    busy: AtomicBool,
    cancel: AtomicBool,
}

fn web() -> reqwest::ClientBuilder {
    reqwest::Client::builder()
        .user_agent(concat!("Kerno/", env!("CARGO_PKG_VERSION")))
        .connect_timeout(Duration::from_secs(15))
        .read_timeout(Duration::from_secs(30))
}

/// "v0.5.14" → (0, 5, 14). Anything else is not one of our versions.
fn parts(v: &str) -> Option<(u32, u32, u32)> {
    let mut p = v.trim().trim_start_matches('v').split('.').map(|x| x.parse::<u32>().ok());
    let r = (p.next()??, p.next()??, p.next()??);
    p.next().is_none().then_some(r)
}

fn newer(a: &str, than: &str) -> bool {
    matches!((parts(a), parts(than)), (Some(a), Some(b)) if a > b)
}

/// What each system installs. On Linux, only the AppImage updates itself: the other packages belong to the system.
fn file_of(version: &str) -> String {
    if cfg!(target_os = "android") {
        format!("Kerno_{version}_android.apk")
    } else if cfg!(target_os = "linux") {
        format!("Kerno_{version}_amd64.AppImage")
    } else {
        format!("Kerno_{version}_x64-setup.exe")
    }
}

/// The AppImage that is running, if Kerno can replace it.
#[cfg(target_os = "linux")]
fn appimage() -> Option<PathBuf> {
    let p = PathBuf::from(std::env::var_os("APPIMAGE")?);
    let dir = p.parent()?.to_path_buf();
    let probe = dir.join(".kerno-can-write");
    std::fs::write(&probe, b"").ok()?;
    let _ = std::fs::remove_file(probe);
    p.is_file().then_some(p)
}

/// Whether Kerno installs it by itself; if not, it takes the person to the download.
fn can() -> bool {
    #[cfg(target_os = "linux")]
    return appimage().is_some();
    #[cfg(not(target_os = "linux"))]
    cfg!(any(windows, target_os = "android"))
}

/// The installer of a release, only if it is newer and can be checked.
fn pick(r: &Release, now: &str, files: &str) -> Option<Found> {
    if !newer(&r.tag_name, now) {
        return None;
    }
    let version = r.tag_name.trim_start_matches('v').to_string();
    let name = file_of(&version);
    let a = r.assets.iter().find(|a| a.name == name)?;
    let sum = a.digest.as_deref()?.strip_prefix("sha256:")?.to_lowercase();
    let ok = sum.len() == 64
        && sum.bytes().all(|b| b.is_ascii_hexdigit())
        && a.size > 0
        && a.size < MOST
        && a.browser_download_url.to_lowercase().starts_with(files);
    ok.then(|| Found { version, url: a.browser_download_url.clone(), size: a.size, sum })
}

async fn latest(api: &str) -> Result<Release, String> {
    let r = web()
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| e.to_string())?
        .get(api)
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|_| "offline".to_string())?;
    if !r.status().is_success() {
        return Err("offline".into());
    }
    r.json().await.map_err(|_| "offline".into())
}

/// What is new, in the two languages: { "0.5.15": { "es": [..], "en": [..] } }.
async fn news(version: &str) -> Value {
    let get = async {
        let r = web().timeout(Duration::from_secs(12)).build().ok()?.get(format!("{NEWS}v{version}/src/news.json")).send().await.ok()?;
        if !r.status().is_success() || r.content_length().unwrap_or(0) > 200_000 {
            return None;
        }
        r.json::<Value>().await.ok()
    };
    get.await.unwrap_or(Value::Null)
}

fn sum_of(p: &Path) -> Option<String> {
    use std::io::Read;
    let (mut f, mut h, mut buf) = (std::fs::File::open(p).ok()?, Sha256::new(), vec![0u8; 1 << 20]);
    loop {
        match f.read(&mut buf).ok()? {
            0 => return Some(h.finalize().iter().map(|b| format!("{b:02x}")).collect()),
            n => h.update(&buf[..n]),
        }
    }
}

/// Downloads the installer to `dir` and gives back its path only if it is,
/// byte for byte, the one that was published.
async fn fetch(f: &Found, dir: &Path, cancel: &AtomicBool, tell: &(dyn Fn(u64, u64) + Send + Sync)) -> Result<PathBuf, String> {
    use std::io::Write;
    let _ = std::fs::remove_dir_all(dir); // what an earlier one left
    std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let (part, out) = (dir.join("kerno.part"), dir.join(file_of(&f.version)));
    let mut r = web().build().map_err(|e| e.to_string())?.get(&f.url).send().await.map_err(|_| "offline".to_string())?;
    if !r.status().is_success() {
        return Err("offline".into());
    }
    let mut file = std::fs::File::create(&part).map_err(|e| e.to_string())?;
    let (mut done, mut told) = (0u64, 0u64);
    tell(0, f.size);
    while let Some(c) = r.chunk().await.map_err(|_| "offline".to_string())? {
        if cancel.load(Ordering::SeqCst) {
            drop(file);
            let _ = std::fs::remove_dir_all(dir);
            return Err("cancelled".into());
        }
        done += c.len() as u64;
        if done > f.size {
            break;
        }
        file.write_all(&c).map_err(|e| if e.kind() == std::io::ErrorKind::StorageFull { "nospace".into() } else { e.to_string() })?;
        if done - told > f.size / 100 {
            told = done;
            tell(done, f.size);
        }
    }
    file.sync_all().map_err(|e| e.to_string())?;
    drop(file);
    let p = part.clone();
    let sum = tokio::task::spawn_blocking(move || sum_of(&p)).await.ok().flatten();
    if done != f.size || sum.as_deref() != Some(f.sum.as_str()) {
        let _ = std::fs::remove_dir_all(dir);
        return Err("damaged".into());
    }
    std::fs::rename(&part, &out).map_err(|e| e.to_string())?;
    tell(f.size, f.size);
    Ok(out)
}

/// The copy of the Microsoft Store is updated by the Store.
fn from_store() -> bool {
    std::env::current_exe().map(|p| p.to_string_lossy().contains("\\WindowsApps\\")).unwrap_or(false)
}

fn folder(st: &State<crate::App>) -> PathBuf {
    st.data_dir.join("update")
}

#[tauri::command]
pub async fn update_check(app: AppHandle) -> Result<Value, String> {
    if from_store() {
        return Ok(json!({ "store": true }));
    }
    let now = app.package_info().version.to_string();
    let r = latest(API).await?;
    let f = pick(&r, &now, FILES);
    let up = app.state::<Update>();
    *up.found.lock().unwrap() = f.clone();
    Ok(match f {
        Some(f) => json!({ "version": f.version, "size": f.size, "news": news(&f.version).await, "can": can() }),
        None => json!({}),
    })
}

#[tauri::command]
pub async fn update_get(app: AppHandle, st: State<'_, crate::App>, up: State<'_, Update>) -> Result<(), String> {
    let f = up.found.lock().unwrap().clone().ok_or("offline")?;
    if up.busy.swap(true, Ordering::SeqCst) {
        return Err("busy".into());
    }
    up.cancel.store(false, Ordering::SeqCst);
    let tell = |done: u64, total: u64| {
        let _ = app.emit("update-progress", json!({ "done": done, "total": total }));
    };
    let r = fetch(&f, &folder(&st), &up.cancel, &tell).await;
    up.busy.store(false, Ordering::SeqCst);
    *up.file.lock().unwrap() = Some(r?);
    Ok(())
}

#[tauri::command]
pub fn update_cancel(up: State<Update>) {
    up.cancel.store(true, Ordering::SeqCst);
}

/// Everything is saved by now: closes Kerno, installs and opens it again.
#[tauri::command(async)]
pub fn update_install(app: AppHandle, st: State<crate::App>, up: State<Update>) -> Result<(), String> {
    let (p, f) = (up.file.lock().unwrap().clone().ok_or("damaged")?, up.found.lock().unwrap().clone().ok_or("damaged")?);
    // someone could have touched it since it was downloaded
    if sum_of(&p).as_deref() != Some(f.sum.as_str()) {
        return Err("damaged".into());
    }
    #[cfg(target_os = "android")]
    {
        let _ = &st;
        // Android asks the person, closes Kerno by itself and says when it has finished
        crate::phone::call(&app, "install", json!({ "path": p.to_string_lossy() })).map(|_| ())
    }
    #[cfg(not(target_os = "android"))]
    {
        // the engines keep their files open, and the installer has to replace them
        st.ai.stop();
        st.voice.stop();
        launch(&p)?;
        app.exit(0);
        Ok(())
    }
}

#[cfg(windows)]
fn launch(p: &Path) -> Result<(), String> {
    std::process::Command::new(p).args(["/P", "/UPDATE", "/R"]).spawn().map(|_| ()).map_err(|e| e.to_string())
}

/// The new AppImage takes the place of the one that is running, which Linux allows, and opens when this one has gone.
#[cfg(target_os = "linux")]
fn launch(p: &Path) -> Result<(), String> {
    use std::os::unix::fs::PermissionsExt;
    let at = appimage().ok_or("system")?;
    let new = at.with_extension("new");
    let put = || -> std::io::Result<()> {
        std::fs::copy(p, &new)?;
        std::fs::set_permissions(&new, std::fs::Permissions::from_mode(0o755))?;
        std::fs::rename(&new, &at)
    };
    put().map_err(|e| {
        let _ = std::fs::remove_file(&new);
        e.to_string()
    })?;
    std::process::Command::new("sh")
        .args(["-c", "sleep 1; exec \"$0\""])
        .arg(&at)
        // what the AppImage of before set for itself must not reach the new one
        .env_remove("APPDIR")
        .env_remove("APPIMAGE")
        .env_remove("LD_LIBRARY_PATH")
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[cfg(not(any(windows, target_os = "linux", target_os = "android")))]
fn launch(_: &Path) -> Result<(), String> {
    Err("system".into())
}

/// The installer that was used is no longer needed.
pub fn tidy(dir: &Path) {
    let _ = std::fs::remove_dir_all(dir.join("update"));
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};

    fn release(tag: &str, name: &str, url: &str, digest: Option<&str>) -> Release {
        Release {
            tag_name: tag.into(),
            assets: vec![Asset { name: name.into(), browser_download_url: url.into(), size: 10, digest: digest.map(Into::into) }],
        }
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn the_new_appimage_takes_the_place_of_the_old_one_and_opens() {
        let d = std::env::temp_dir().join(format!("kerno-ai-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        let (at, new, said) = (d.join("My Kerno.AppImage"), d.join("downloaded"), d.join("said"));
        std::fs::write(&at, "old").unwrap();
        std::fs::write(&new, format!("#!/bin/sh\necho \"new[$APPIMAGE]\" > '{}'\n", said.display())).unwrap();
        std::env::set_var("APPIMAGE", &at);
        launch(&new).unwrap();
        std::env::remove_var("APPIMAGE");
        assert!(std::fs::read_to_string(&at).unwrap().contains("new["));
        for _ in 0..50 {
            std::thread::sleep(Duration::from_millis(100));
            if said.exists() {
                break;
            }
        }
        assert_eq!(std::fs::read_to_string(&said).unwrap(), "new[]\n");
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn only_a_newer_version_that_can_be_checked_is_offered() {
        let sum = format!("sha256:{}", "a".repeat(64));
        let n = file_of("0.5.10");
        let (n, u) = (n.as_str(), format!("{FILES}v0.5.10/{n}"));
        let ok = |r: Release, now: &str| pick(&r, now, FILES).is_some();
        assert!(ok(release("v0.5.10", n, &u, Some(&sum)), "0.5.9")); // ten is more than nine
        assert!(!ok(release("v0.5.10", n, &u, Some(&sum)), "0.5.10"));
        assert!(!ok(release("v0.5.10", n, &u, Some(&sum)), "0.6.0"));
        assert!(!ok(release("nightly", n, &u, Some(&sum)), "0.5.9"));
        assert!(!ok(release("v0.5.10", "other.exe", &u, Some(&sum)), "0.5.9"));
        assert!(!ok(release("v0.5.10", n, &u, None), "0.5.9"));
        assert!(!ok(release("v0.5.10", n, &u, Some("sha256:zz")), "0.5.9"));
        assert!(!ok(release("v0.5.10", n, "https://github.com.evil.example/x.exe", Some(&sum)), "0.5.9"));
    }

    fn serve(body: Vec<u8>) -> String {
        let l = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/k.exe", l.local_addr().unwrap());
        std::thread::spawn(move || {
            for s in l.incoming().flatten() {
                let mut s = s;
                let _ = s.read(&mut [0u8; 2048]);
                let _ = s.write_all(format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", body.len()).as_bytes());
                let _ = s.write_all(&body);
            }
        });
        url
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn the_installer_is_kept_only_if_it_is_the_published_one() {
        let dir = std::env::temp_dir().join(format!("kerno-up-{}", std::process::id()));
        let body: Vec<u8> = (0..300_000u32).map(|x| x as u8).collect();
        let sum: String = Sha256::digest(&body).iter().map(|b| format!("{b:02x}")).collect();
        let (go, last) = (AtomicBool::new(false), Mutex::new((0, 0)));
        let tell = |a: u64, b: u64| *last.lock().unwrap() = (a, b);
        let f = |body: &[u8], sum: &str, size: u64| Found { version: "9.9.9".into(), url: serve(body.to_vec()), size, sum: sum.into() };
        let p = fetch(&f(&body, &sum, 300_000), &dir, &go, &tell).await.unwrap();
        assert_eq!(std::fs::read(&p).unwrap(), body);
        assert_eq!(*last.lock().unwrap(), (300_000, 300_000));
        // changed on the way, cut or longer than it should be: nothing stays on disk
        let mut bad = body.clone();
        bad[1234] ^= 1;
        assert_eq!(fetch(&f(&bad, &sum, 300_000), &dir, &go, &tell).await.unwrap_err(), "damaged");
        assert!(!dir.exists());
        assert_eq!(fetch(&f(&body[..1000], &sum, 300_000), &dir, &go, &tell).await.unwrap_err(), "damaged");
        assert_eq!(fetch(&f(&body, &sum, 200_000), &dir, &go, &tell).await.unwrap_err(), "damaged");
        go.store(true, Ordering::SeqCst);
        assert_eq!(fetch(&f(&body, &sum, 300_000), &dir, &go, &tell).await.unwrap_err(), "cancelled");
        assert!(!dir.exists());
    }
}
