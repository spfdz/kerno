//! Kerno's data on disk. The app keeps the same four keys it used in the
//! browser (data, assets, vault, vaultA), but as real files in the app data
//! folder, written atomically, with a daily backup of the notes.

use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

const KEYS: [&str; 4] = ["data", "assets", "vault", "vaultA"];
const KEEP_BACKUPS: usize = 14;

pub struct Store {
    pub dir: PathBuf,
}

fn check_key(key: &str) -> Result<(), String> {
    if KEYS.contains(&key) {
        Ok(())
    } else {
        Err(format!("unknown key {key}"))
    }
}

/// Writes to a temporary file and renames it over the target, so a crash or
/// power cut never leaves a half-written file behind.
pub fn write_atomic(path: &Path, bytes: &[u8]) -> Result<(), String> {
    if let Some(p) = path.parent() {
        fs::create_dir_all(p).map_err(|e| e.to_string())?;
    }
    let tmp = path.with_extension("tmp");
    {
        let mut f = fs::File::create(&tmp).map_err(|e| e.to_string())?;
        f.write_all(bytes).map_err(|e| e.to_string())?;
        f.sync_all().map_err(|e| e.to_string())?;
    }
    fs::rename(&tmp, path).map_err(|e| e.to_string())
}

pub fn today() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0) as i64;
    // Civil date from days since 1970 (Howard Hinnant's algorithm), UTC.
    let z = secs.div_euclid(86_400) + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + if m <= 2 { 1 } else { 0 };
    format!("{y:04}-{m:02}-{d:02}")
}

impl Store {
    pub fn new(dir: PathBuf) -> Self {
        let _ = fs::create_dir_all(&dir);
        Store { dir }
    }

    fn path(&self, key: &str) -> PathBuf {
        self.dir.join(format!("{key}.json"))
    }

    pub fn get(&self, key: &str) -> Result<Option<String>, String> {
        check_key(key)?;
        match fs::read_to_string(self.path(key)) {
            Ok(s) => Ok(Some(s)),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(e.to_string()),
        }
    }

    pub fn set(&self, key: &str, value: &str) -> Result<(), String> {
        check_key(key)?;
        // Refuse anything that is not JSON, so a bug can never overwrite the
        // notes with garbage.
        serde_json::from_str::<serde_json::Value>(value).map_err(|e| e.to_string())?;
        write_atomic(&self.path(key), value.as_bytes())?;
        if key == "data" || key == "vault" {
            self.backup(key, value);
        }
        Ok(())
    }

    pub fn del(&self, key: &str) -> Result<(), String> {
        check_key(key)?;
        match fs::remove_file(self.path(key)) {
            Ok(_) => Ok(()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
            Err(e) => Err(e.to_string()),
        }
    }

    pub fn backups_dir(&self) -> PathBuf {
        self.dir.join("backups")
    }

    /// One copy per day, the last 14 days. An encrypted vault stays encrypted.
    fn backup(&self, key: &str, value: &str) {
        let dir = self.backups_dir();
        let name = format!("kerno-{}{}.json", today(), if key == "vault" { "-cifrado" } else { "" });
        let _ = write_atomic(&dir.join(name), value.as_bytes());
        if let Ok(rd) = fs::read_dir(&dir) {
            let mut files: Vec<PathBuf> = rd
                .filter_map(|e| e.ok().map(|e| e.path()))
                .filter(|p| p.extension().map(|x| x == "json").unwrap_or(false))
                .collect();
            files.sort();
            while files.len() > KEEP_BACKUPS {
                let _ = fs::remove_file(files.remove(0));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip_and_guards() {
        let dir = std::env::temp_dir().join(format!("kerno-store-{}", rand::random::<u32>()));
        let s = Store::new(dir.clone());
        assert_eq!(s.get("data").unwrap(), None);
        s.set("data", r#"{"notes":{}}"#).unwrap();
        assert_eq!(s.get("data").unwrap().unwrap(), r#"{"notes":{}}"#);
        assert!(s.set("data", "not json").is_err());
        assert!(s.set("../evil", "{}").is_err());
        assert!(s.backups_dir().read_dir().unwrap().count() == 1);
        s.del("data").unwrap();
        assert_eq!(s.get("data").unwrap(), None);
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn date_format() {
        let t = today();
        assert_eq!(t.len(), 10);
        assert!(t.starts_with("20"));
    }
}
