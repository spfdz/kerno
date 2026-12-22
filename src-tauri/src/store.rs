//! Kerno's data on disk. Every key is a real file in the app data folder:
//!
//!   data.json      notes, folders, review progress and settings
//!   versions.json  the version history of the notes (big, changes rarely)
//!   assets/<id>    one file per image, recording or attachment
//!   vault*.json    the same three things, encrypted, when a password is set
//!   backups/       copies of the notes: every half hour of use for a day,
//!                  then one per day for two weeks
//!   damaged/       files that could not be read, kept instead of deleted
//!
//! The rules that keep notes safe:
//!   1. a file is never edited in place: it is written aside, flushed to disk
//!      and then renamed, keeping the previous one as <key>.prev.json;
//!   2. a damaged file is never overwritten: it is moved to damaged/ and the
//!      newest good copy takes its place, and the page is told about it;
//!   3. a file that exists but cannot be read is an error, never "no notes".

use chrono::{Local, NaiveDateTime, TimeZone};
use serde::de::IgnoredAny;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::Duration;

const KEYS: [&str; 7] = ["data", "versions", "assets", "vault", "vaultV", "vaultA", "lang"];
/// Backups newer than this are all kept…
const KEEP_ALL_HOURS: i64 = 24;
/// …and older ones are thinned to one per day, for this many days.
const KEEP_DAYS: usize = 14;
/// Minutes of use between backups (longer for very big note files).
const EVERY_MIN: i64 = 30;
const EVERY_MIN_BIG: i64 = 120;
const BIG: usize = 8_000_000;

pub struct Store {
    pub dir: PathBuf,
    /// One disk operation at a time, whatever thread asks for it.
    lock: Mutex<()>,
}

/// What `load` found. `from` is set when the file itself was missing or
/// damaged and an older copy was used instead.
#[derive(Serialize, Default, Debug)]
pub struct Loaded {
    pub value: Option<String>,
    pub from: Option<String>,
    pub when: Option<i64>,
    /// The damaged file, moved aside.
    pub damaged: Option<String>,
}

#[derive(Serialize, Debug)]
pub struct Backup {
    pub name: String,
    pub time: i64,
    pub bytes: u64,
    pub encrypted: bool,
    pub notes: Option<usize>,
}

#[derive(Serialize, Default, Debug)]
pub struct Assets {
    /// A JSON object: id -> asset.
    pub json: String,
    pub damaged: usize,
}

fn check_key(key: &str) -> Result<(), String> {
    if KEYS.contains(&key) {
        Ok(())
    } else {
        Err(format!("unknown key {key}"))
    }
}

fn check_id(id: &str) -> Result<(), String> {
    let ok = !id.is_empty() && id.len() <= 64 && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    if ok {
        Ok(())
    } else {
        Err("bad asset id".into())
    }
}

/// Explains a write error in a way the page can show ("disk-full|…").
fn explain(e: std::io::Error) -> String {
    let full = matches!(e.raw_os_error(), Some(c) if (cfg!(unix) && c == 28) || (cfg!(windows) && (c == 112 || c == 39)));
    let code = if full {
        "disk-full"
    } else if e.kind() == ErrorKind::PermissionDenied {
        "no-permission"
    } else {
        "io"
    };
    format!("{code}|{e}")
}

/// Antivirus and cloud-sync programs often hold a file open for a moment.
/// Retries the operations that fail because of that.
fn patient<T>(mut f: impl FnMut() -> std::io::Result<T>) -> std::io::Result<T> {
    let mut wait = 20;
    loop {
        match f() {
            Err(e) if wait <= 640 && e.kind() != ErrorKind::NotFound && e.raw_os_error() != Some(28) && e.raw_os_error() != Some(112) => {
                std::thread::sleep(Duration::from_millis(wait));
                wait *= 2;
            }
            r => return r,
        }
    }
}

fn write_aside(path: &Path, bytes: &[u8]) -> std::io::Result<PathBuf> {
    if let Some(p) = path.parent() {
        fs::create_dir_all(p)?;
    }
    let mut name = path.file_name().unwrap_or_default().to_os_string();
    name.push(".tmp");
    let tmp = path.with_file_name(name);
    let r = (|| {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()
    })();
    if let Err(e) = r {
        let _ = fs::remove_file(&tmp);
        return Err(e);
    }
    Ok(tmp)
}

/// Writes to a temporary file and renames it over the target, so a crash or
/// power cut never leaves a half-written file behind.
pub fn write_atomic(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let tmp = write_aside(path, bytes).map_err(explain)?;
    patient(|| fs::rename(&tmp, path)).map_err(explain)
}

/// Is this really the content of that key? Checks the whole file, because a
/// power cut can leave the right length full of zeros.
fn valid(key: &str, text: &str) -> bool {
    #[derive(Deserialize)]
    struct Data {
        #[serde(rename = "notes")]
        _notes: std::collections::HashMap<String, IgnoredAny>,
    }
    #[derive(Deserialize)]
    struct Sealed {
        ct: String,
        iv: String,
    }
    match key {
        "data" => serde_json::from_str::<Data>(text).is_ok(),
        "vault" | "vaultV" | "vaultA" => serde_json::from_str::<Sealed>(text).map(|s| !s.ct.is_empty() && !s.iv.is_empty()).unwrap_or(false),
        "lang" => serde_json::from_str::<String>(text).is_ok(),
        _ => serde_json::from_str::<std::collections::HashMap<String, IgnoredAny>>(text).is_ok(),
    }
}

fn read_text(p: &Path) -> std::io::Result<Option<String>> {
    match patient(|| fs::read(p)) {
        // Not UTF-8 means damaged, which `valid` will notice.
        Ok(b) => Ok(Some(String::from_utf8_lossy(&b).into_owned())),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e),
    }
}

fn count_notes(text: &str) -> Option<usize> {
    #[derive(Deserialize)]
    struct Block {
        #[serde(default)]
        text: String,
    }
    #[derive(Deserialize)]
    struct Note {
        #[serde(default)]
        blocks: Vec<Block>,
    }
    #[derive(Deserialize)]
    struct Data {
        notes: std::collections::HashMap<String, Note>,
    }
    let d: Data = serde_json::from_str(text).ok()?;
    Some(d.notes.values().filter(|n| n.blocks.iter().any(|b| !b.text.trim().is_empty())).count())
}

/// "kerno-2026-12-22-183000.json", "…-cifrado.json", and the daily names of
/// versions before 0.5.1 ("kerno-2026-12-22.json").
fn parse_backup(name: &str) -> Option<(NaiveDateTime, bool)> {
    let s = name.strip_prefix("kerno-")?.strip_suffix(".json")?;
    let (s, enc) = match s.strip_suffix("-cifrado") {
        Some(r) => (r, true),
        None => (s, false),
    };
    let s = if s.len() == 10 { format!("{s}-235959") } else { s.to_string() };
    NaiveDateTime::parse_from_str(&s, "%Y-%m-%d-%H%M%S").ok().map(|t| (t, enc))
}

fn millis(t: NaiveDateTime) -> i64 {
    Local.from_local_datetime(&t).earliest().map(|d| d.timestamp_millis()).unwrap_or_else(|| t.and_utc().timestamp_millis())
}

fn file_millis(p: &Path) -> Option<i64> {
    let t = fs::metadata(p).ok()?.modified().ok()?;
    t.duration_since(std::time::UNIX_EPOCH).ok().map(|d| d.as_millis() as i64)
}

impl Store {
    pub fn new(dir: PathBuf) -> Self {
        let _ = fs::create_dir_all(&dir);
        Store { dir, lock: Mutex::new(()) }
    }

    fn guard(&self) -> std::sync::MutexGuard<'_, ()> {
        self.lock.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn path(&self, key: &str) -> PathBuf {
        self.dir.join(format!("{key}.json"))
    }

    fn prev(&self, key: &str) -> PathBuf {
        self.dir.join(format!("{key}.prev.json"))
    }

    pub fn backups_dir(&self) -> PathBuf {
        self.dir.join("backups")
    }

    fn damaged_dir(&self) -> PathBuf {
        self.dir.join("damaged")
    }

    fn quarantine(&self, p: &Path) -> Option<String> {
        let dir = self.damaged_dir();
        fs::create_dir_all(&dir).ok()?;
        let base = p.file_name()?.to_string_lossy().replace(".json", "");
        let stamp = Local::now().format("%Y-%m-%d-%H%M%S").to_string();
        let to = (1..).map(|k| dir.join(format!("{base}-{stamp}-{k}.json"))).find(|p| !p.exists())?;
        patient(|| fs::rename(p, &to)).or_else(|_| fs::copy(p, &to).map(|_| ())).ok()?;
        Some(to.to_string_lossy().into_owned())
    }

    /// Reads a key. Falls back to the previous file and then to the newest
    /// backup, but only when the file is missing or damaged; a file that
    /// cannot be read (permissions, disk errors) is returned as an error.
    pub fn load(&self, key: &str) -> Result<Loaded, String> {
        check_key(key)?;
        let _g = self.guard();
        let mut out = Loaded::default();
        let main = self.path(key);
        if let Some(t) = read_text(&main).map_err(explain)? {
            if valid(key, &t) {
                out.value = Some(t);
                return Ok(out);
            }
            out.damaged = Some(self.quarantine(&main).unwrap_or_else(|| main.to_string_lossy().into_owned()));
        }
        let prev = self.prev(key);
        if let Ok(Some(t)) = read_text(&prev) {
            if valid(key, &t) {
                out.when = file_millis(&prev);
                out.from = Some("prev".into());
                out.value = Some(t);
                return Ok(out);
            }
        }
        if key == "data" || key == "vault" {
            for (_, name, enc, time) in self.snapshots().into_iter().rev() {
                if enc != (key == "vault") {
                    continue;
                }
                if let Ok(Some(t)) = read_text(&self.backups_dir().join(&name)) {
                    // An encrypted backup alone does not mean the notes are
                    // encrypted now: only use it if the vault was damaged.
                    if valid(key, &t) && (key == "data" || out.damaged.is_some()) {
                        out.when = Some(time);
                        out.from = Some(name);
                        out.value = Some(t);
                        return Ok(out);
                    }
                }
            }
        }
        Ok(out)
    }

    pub fn set(&self, key: &str, value: &str) -> Result<(), String> {
        check_key(key)?;
        // Refuse anything that does not look like that key, so a bug can
        // never overwrite the notes with garbage.
        if !valid(key, value) {
            return Err(format!("io|{key} is not valid"));
        }
        let _g = self.guard();
        let main = self.path(key);
        let notes = key == "data" || key == "vault";
        let old = fs::metadata(&main).map(|m| m.len() as usize).unwrap_or(0);
        // Losing a big part of the notes at once is either a clean-up or an
        // accident. Keep what there was, just in case.
        if notes && old > 4096 && value.len() * 10 < old * 6 {
            self.snapshot_file(&main, key);
        }
        let tmp = write_aside(&main, value.as_bytes()).map_err(explain)?;
        if old > 0 && key != "lang" {
            let _ = patient(|| fs::rename(&main, self.prev(key)));
        }
        if let Err(e) = patient(|| fs::rename(&tmp, &main)) {
            let _ = fs::rename(self.prev(key), &main);
            return Err(explain(e));
        }
        if notes {
            let every = if value.len() > BIG { EVERY_MIN_BIG } else { EVERY_MIN };
            let enc = key == "vault";
            let now = Local::now().naive_local();
            let due = match self.snapshots().iter().filter(|s| s.2 == enc).map(|s| s.0).max() {
                // `last > now` happens when the clock is moved back
                Some(last) => (last - now).num_minutes() > 2 || (now - last).num_minutes() >= every,
                None => true,
            };
            if due {
                let _ = self.snapshot(value, enc);
            }
        }
        Ok(())
    }

    /// Deletes a key and every plain copy of it. Turning encryption on
    /// deletes "data", and no readable copy of the notes may stay behind.
    pub fn del(&self, key: &str) -> Result<(), String> {
        check_key(key)?;
        let _g = self.guard();
        for p in [self.path(key), self.prev(key)] {
            match patient(|| fs::remove_file(&p)) {
                Ok(_) => {}
                Err(e) if e.kind() == ErrorKind::NotFound => {}
                Err(e) => return Err(explain(e)),
            }
        }
        if key == "data" {
            for (_, name, enc, _) in self.snapshots() {
                if !enc {
                    let _ = fs::remove_file(self.backups_dir().join(name));
                }
            }
            self.clear_damaged(&["data", "versions", "assets"]);
        }
        Ok(())
    }

    fn clear_damaged(&self, kinds: &[&str]) {
        if let Ok(rd) = fs::read_dir(self.damaged_dir()) {
            for e in rd.flatten() {
                let n = e.file_name().to_string_lossy().into_owned();
                if kinds.iter().any(|k| n.starts_with(k)) {
                    let _ = fs::remove_file(e.path());
                }
            }
        }
    }

    /// "Erase everything": the notes and every copy Kerno made of them.
    pub fn wipe(&self) -> Result<(), String> {
        let _g = self.guard();
        for d in ["backups", "damaged", "assets", "vaultA"] {
            let p = self.dir.join(d);
            if p.exists() {
                patient(|| fs::remove_dir_all(&p)).map_err(explain)?;
            }
        }
        for k in KEYS {
            for p in [self.path(k), self.prev(k)] {
                if p.exists() {
                    patient(|| fs::remove_file(&p)).map_err(explain)?;
                }
            }
        }
        Ok(())
    }

    // ---------- images, recordings and attachments ----------

    fn assets_dir(&self, enc: bool) -> PathBuf {
        self.dir.join(if enc { "vaultA" } else { "assets" })
    }

    pub fn asset_set(&self, id: &str, value: &str, enc: bool) -> Result<(), String> {
        check_id(id)?;
        if !valid(if enc { "vaultA" } else { "assets" }, value) {
            return Err("io|asset is not valid".into());
        }
        let _g = self.guard();
        write_atomic(&self.assets_dir(enc).join(format!("{id}.json")), value.as_bytes())
    }

    pub fn asset_del(&self, id: &str, enc: bool) -> Result<(), String> {
        check_id(id)?;
        let _g = self.guard();
        match patient(|| fs::remove_file(self.assets_dir(enc).join(format!("{id}.json")))) {
            Err(e) if e.kind() != ErrorKind::NotFound => Err(explain(e)),
            _ => Ok(()),
        }
    }

    pub fn assets_clear(&self, enc: bool) -> Result<(), String> {
        let _g = self.guard();
        match patient(|| fs::remove_dir_all(self.assets_dir(enc))) {
            Err(e) if e.kind() != ErrorKind::NotFound => Err(explain(e)),
            _ => Ok(()),
        }
    }

    /// All of them in one JSON object. One damaged file only costs itself.
    pub fn assets_load(&self, enc: bool) -> Result<Assets, String> {
        let _g = self.guard();
        let kind = if enc { "vaultA" } else { "assets" };
        let mut out = Assets { json: String::from("{"), damaged: 0 };
        let rd = match fs::read_dir(self.assets_dir(enc)) {
            Ok(r) => r,
            Err(e) if e.kind() == ErrorKind::NotFound => {
                out.json.push('}');
                return Ok(out);
            }
            Err(e) => return Err(explain(e)),
        };
        for e in rd.flatten() {
            let name = e.file_name().to_string_lossy().into_owned();
            let Some(id) = name.strip_suffix(".json") else { continue };
            if check_id(id).is_err() {
                continue;
            }
            let Some(t) = read_text(&e.path()).map_err(explain)? else { continue };
            if !valid(kind, &t) {
                self.quarantine(&e.path());
                out.damaged += 1;
                continue;
            }
            if out.json.len() > 1 {
                out.json.push(',');
            }
            out.json.push('"');
            out.json.push_str(id);
            out.json.push_str("\":");
            out.json.push_str(&t);
        }
        out.json.push('}');
        Ok(out)
    }

    // ---------- backups ----------

    /// (time, file name, encrypted, milliseconds), oldest first.
    fn snapshots(&self) -> Vec<(NaiveDateTime, String, bool, i64)> {
        let mut v: Vec<_> = fs::read_dir(self.backups_dir())
            .map(|rd| {
                rd.flatten()
                    .filter_map(|e| {
                        let n = e.file_name().to_string_lossy().into_owned();
                        parse_backup(&n).map(|(t, enc)| (t, n, enc, millis(t)))
                    })
                    .collect()
            })
            .unwrap_or_default();
        v.sort();
        v
    }

    fn snapshot_name(&self, enc: bool) -> PathBuf {
        let mut t = Local::now();
        loop {
            let p = self.backups_dir().join(format!("kerno-{}{}.json", t.format("%Y-%m-%d-%H%M%S"), if enc { "-cifrado" } else { "" }));
            if !p.exists() {
                return p;
            }
            t += chrono::Duration::seconds(1);
        }
    }

    fn snapshot(&self, value: &str, enc: bool) -> Result<(), String> {
        write_atomic(&self.snapshot_name(enc), value.as_bytes())?;
        self.prune();
        Ok(())
    }

    fn snapshot_file(&self, p: &Path, key: &str) {
        if let Ok(Some(t)) = read_text(p) {
            if valid(key, &t) {
                let _ = self.snapshot(&t, key == "vault");
            }
        }
    }

    fn prune(&self) {
        let now = Local::now().naive_local();
        let all = self.snapshots();
        let mut days: Vec<chrono::NaiveDate> = Vec::new();
        for (t, name, _, _) in all.iter().rev() {
            if *t > now || (now - *t).num_hours() < KEEP_ALL_HOURS {
                continue;
            }
            let day = t.date();
            if !days.contains(&day) && days.len() < KEEP_DAYS {
                days.push(day);
                continue;
            }
            let _ = fs::remove_file(self.backups_dir().join(name));
        }
    }

    /// Takes a backup right now, before something that is hard to undo.
    pub fn backup_now(&self) -> Result<(), String> {
        let _g = self.guard();
        for key in ["vault", "data"] {
            if let Some(t) = read_text(&self.path(key)).map_err(explain)? {
                if valid(key, &t) {
                    return self.snapshot(&t, key == "vault");
                }
            }
        }
        Ok(())
    }

    pub fn backups(&self) -> Vec<Backup> {
        let _g = self.guard();
        self.snapshots()
            .into_iter()
            .rev()
            .filter_map(|(_, name, encrypted, time)| {
                let t = read_text(&self.backups_dir().join(&name)).ok()??;
                if !valid(if encrypted { "vault" } else { "data" }, &t) {
                    return None;
                }
                Some(Backup { name, time, bytes: t.len() as u64, encrypted, notes: if encrypted { None } else { count_notes(&t) } })
            })
            .collect()
    }

    pub fn backup_read(&self, name: &str) -> Result<String, String> {
        parse_backup(name).ok_or("bad name")?;
        let _g = self.guard();
        read_text(&self.backups_dir().join(name)).map_err(explain)?.ok_or_else(|| "io|not found".into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const A: &str = r#"{"notes":{"a":{"blocks":[{"text":"uno"}]}}}"#;
    const B: &str = r#"{"notes":{"a":{"blocks":[{"text":"dos"}]},"b":{"blocks":[{"text":"  "}]}}}"#;
    const V: &str = r#"{"ct":"abc","iv":"def"}"#;

    fn tmp() -> Store {
        Store::new(std::env::temp_dir().join(format!("kerno-store-{}", rand::random::<u64>())))
    }
    fn done(s: Store) {
        let _ = fs::remove_dir_all(&s.dir);
    }
    fn files(p: PathBuf) -> usize {
        fs::read_dir(p).map(|r| r.count()).unwrap_or(0)
    }

    #[test]
    fn roundtrip_and_guards() {
        let s = tmp();
        assert!(s.load("data").unwrap().value.is_none());
        s.set("data", A).unwrap();
        assert_eq!(s.load("data").unwrap().value.unwrap(), A);
        for bad in ["not json", "{}", "null", "[]", r#"{"notes":[]}"#, ""] {
            assert!(s.set("data", bad).is_err(), "{bad}");
        }
        assert!(s.set("../evil", "{}").is_err());
        assert!(s.asset_set("../evil", "{}", false).is_err());
        assert!(s.backup_read("../data.json").is_err());
        assert_eq!(s.load("data").unwrap().value.unwrap(), A);
        s.set("lang", "\"en\"").unwrap();
        assert_eq!(s.load("lang").unwrap().value.unwrap(), "\"en\"");
        s.del("data").unwrap();
        let l = s.load("data").unwrap();
        assert!(l.value.is_none() && l.damaged.is_none());
        done(s);
    }

    #[test]
    fn damaged_file_is_kept_aside_and_replaced_by_the_previous_one() {
        let s = tmp();
        s.set("data", A).unwrap();
        s.set("data", B).unwrap();
        for garbage in [&b"\0\0\0\0\0\0"[..], &B.as_bytes()[..20], b"", b"\xff\xfe\x00"] {
            fs::write(s.path("data"), garbage).unwrap();
            let l = s.load("data").unwrap();
            assert_eq!(l.value.as_deref(), Some(A));
            assert_eq!(l.from.as_deref(), Some("prev"));
            assert_eq!(fs::read(l.damaged.unwrap()).unwrap(), garbage);
        }
        assert_eq!(files(s.damaged_dir()), 4);
        done(s);
    }

    #[test]
    fn falls_back_to_the_newest_good_backup() {
        let s = tmp();
        s.set("data", A).unwrap();
        fs::write(s.backups_dir().join("kerno-2020-01-01.json"), B).unwrap();
        fs::write(s.backups_dir().join("kerno-2099-01-01-000000.json"), "broken").unwrap();
        fs::write(s.path("data"), "x").unwrap();
        fs::write(s.prev("data"), "x").unwrap();
        let l = s.load("data").unwrap();
        assert_eq!(l.value.as_deref(), Some(A));
        assert!(l.from.unwrap().starts_with("kerno-20") && l.when.unwrap() > 0);
        done(s);
    }

    #[test]
    fn nothing_to_recover_is_not_the_same_as_empty() {
        let s = tmp();
        fs::write(s.path("data"), "x").unwrap();
        let l = s.load("data").unwrap();
        assert!(l.value.is_none() && l.damaged.is_some());
        done(s);
    }

    #[test]
    fn unreadable_is_an_error() {
        let s = tmp();
        fs::create_dir_all(s.path("data")).unwrap(); // reading a folder fails
        assert!(s.load("data").is_err());
        done(s);
    }

    #[test]
    fn crash_between_the_two_renames() {
        let s = tmp();
        s.set("data", A).unwrap();
        fs::rename(s.path("data"), s.prev("data")).unwrap();
        fs::write(s.dir.join("data.json.tmp"), B).unwrap();
        assert_eq!(s.load("data").unwrap().value.unwrap(), A);
        s.set("data", B).unwrap();
        assert_eq!(s.load("data").unwrap().value.unwrap(), B);
        done(s);
    }

    #[test]
    fn encryption_leaves_no_readable_copy() {
        let s = tmp();
        s.set("data", A).unwrap();
        s.set("data", B).unwrap();
        s.asset_set("i1", r#"{"d":"x"}"#, false).unwrap();
        fs::write(s.path("versions"), "x").unwrap();
        let _ = s.load("versions");
        s.set("vault", V).unwrap();
        for k in ["data", "versions", "assets"] {
            s.del(k).unwrap();
        }
        s.assets_clear(false).unwrap();
        fn walk(p: &Path, out: &mut Vec<PathBuf>) {
            for e in fs::read_dir(p).unwrap().flatten() {
                if e.path().is_dir() {
                    walk(&e.path(), out)
                } else {
                    out.push(e.path())
                }
            }
        }
        let mut all = Vec::new();
        walk(&s.dir, &mut all);
        for f in &all {
            assert_eq!(fs::read_to_string(f).unwrap(), V, "{f:?}");
        }
        assert_eq!(all.len(), 2); // the vault and its first backup
        done(s);
    }

    #[test]
    fn an_old_encrypted_backup_does_not_lock_plain_notes() {
        let s = tmp();
        s.set("vault", V).unwrap();
        s.set("data", A).unwrap();
        s.del("vault").unwrap();
        assert!(s.load("vault").unwrap().value.is_none());
        assert_eq!(s.load("data").unwrap().value.unwrap(), A);
        done(s);
    }

    #[test]
    fn sudden_loss_keeps_a_copy() {
        let s = tmp();
        let big = format!(r#"{{"notes":{{"a":{{"blocks":[{{"text":"{}"}}]}}}}}}"#, "x".repeat(9000));
        s.set("data", &big).unwrap();
        s.set("data", &big.replace("xx", "xy")).unwrap();
        assert_eq!(files(s.backups_dir()), 1);
        s.set("data", A).unwrap();
        let b = s.backups();
        assert_eq!(b.len(), 2);
        assert!(b[0].bytes > 9000);
        assert_eq!(b[0].notes, Some(1));
        done(s);
    }

    #[test]
    fn backups_are_thinned() {
        let s = tmp();
        fs::create_dir_all(s.backups_dir()).unwrap();
        let now = Local::now();
        for h in 0..24 * 20 {
            let t = now - chrono::Duration::hours(h);
            fs::write(s.backups_dir().join(format!("kerno-{}.json", t.format("%Y-%m-%d-%H%M%S"))), A).unwrap();
        }
        s.backup_now().unwrap(); // nothing to copy yet
        s.set("data", A).unwrap();
        s.backup_now().unwrap();
        let left = s.snapshots();
        let recent = left.iter().filter(|x| (now.naive_local() - x.0).num_hours() < 24).count();
        assert!((24..=26).contains(&recent), "{recent}");
        assert_eq!(left.len() - recent, KEEP_DAYS);
        done(s);
    }

    #[test]
    fn assets_one_by_one() {
        let s = tmp();
        s.asset_set("a1", r#"{"d":"1"}"#, false).unwrap();
        s.asset_set("a2", r#"{"d":"2"}"#, false).unwrap();
        fs::write(s.dir.join("assets").join("a3.json"), "{\"d\":").unwrap();
        let a = s.assets_load(false).unwrap();
        assert_eq!(a.damaged, 1);
        let v: serde_json::Value = serde_json::from_str(&a.json).unwrap();
        assert_eq!(v["a1"]["d"], "1");
        assert_eq!(v["a2"]["d"], "2");
        s.asset_del("a1", false).unwrap();
        s.asset_del("a1", false).unwrap();
        assert!(!s.assets_load(false).unwrap().json.contains("a1"));
        assert_eq!(s.assets_load(true).unwrap().json, "{}");
        done(s);
    }

    #[test]
    fn wipe_leaves_nothing() {
        let s = tmp();
        s.set("data", A).unwrap();
        s.set("data", B).unwrap();
        s.asset_set("a1", "{}", false).unwrap();
        fs::write(s.path("versions"), "x").unwrap();
        let _ = s.load("versions");
        s.wipe().unwrap();
        assert_eq!(files(s.dir.clone()), 0);
        s.set("data", A).unwrap();
        done(s);
    }

    #[test]
    fn many_threads_never_mix_their_writes() {
        let s = std::sync::Arc::new(tmp());
        let hs: Vec<_> = (0..8)
            .map(|i| {
                let s = s.clone();
                std::thread::spawn(move || {
                    let v = format!(r#"{{"notes":{{"n{i}":{{"blocks":[{{"text":"{}"}}]}}}}}}"#, i.to_string().repeat(20_000));
                    for _ in 0..15 {
                        s.set("data", &v).unwrap();
                        assert!(s.load("data").unwrap().from.is_none());
                    }
                })
            })
            .collect();
        for h in hs {
            h.join().unwrap();
        }
        assert!(!s.dir.join("damaged").exists());
        let _ = fs::remove_dir_all(&s.dir);
    }
}
