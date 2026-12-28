//! Keeps the AI from choking the phone it runs on. While it works, this looks at the memory that is left and at how fast the
//! answer comes; when it is going badly, the engine is closed at once and the page explains why (src/guard.js).
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::time::Duration;

/// What the page gets instead of an answer: "guard:" and the reason.
pub const MEMORY: &str = "guard:memory";
pub const SLOW: &str = "guard:slow";
pub const CRASH: &str = "guard:crash";

/// Looked at once a second: three in a row, so that a passing dip is not taken for a phone that cannot.
pub const EVERY: Duration = Duration::from_secs(1);
const DIPS: u32 = 3;

/// Below this Android starts closing apps, and Kerno would be one of them.
pub fn short_of_memory(free_mb: u64, total_mb: u64) -> bool {
    free_mb < (total_mb / 16).clamp(180, 400)
}

/// `waiting`: seconds since it was asked. `writing`: seconds since the first word, if there is one.
pub fn too_slow(waiting: f32, writing: Option<f32>, words: u32) -> bool {
    match writing {
        None => waiting > 240.0,
        Some(s) => s > 25.0 && (words as f32) < s * 0.8,
    }
}

/// (free, total) in MB, as the kernel counts them.
pub fn memory(meminfo: &str) -> Option<(u64, u64)> {
    let of = |k: &str| meminfo.lines().find_map(|l| l.strip_prefix(k)?.trim().strip_suffix("kB")?.trim().parse::<u64>().ok());
    Some((of("MemAvailable:")? / 1024, of("MemTotal:")? / 1024))
}

#[derive(Default)]
pub struct Dips(u32);

impl Dips {
    /// One more look; true when it has been short for too long.
    pub fn look(&mut self, short: bool) -> bool {
        self.0 = if short { self.0 + 1 } else { 0 };
        self.0 >= DIPS
    }
}

/// A file that is only there while the AI works. If it is found when Kerno opens, Kerno was closed in the middle.
pub struct Mark {
    file: PathBuf,
    on: bool,
    working: AtomicU32,
}

impl Mark {
    pub fn new(dir: &Path, on: bool) -> Self {
        Mark { file: dir.join("engine.busy"), on, working: AtomicU32::new(0) }
    }

    /// The model that was working when Kerno was closed, once.
    pub fn left(&self) -> Option<String> {
        let id = std::fs::read_to_string(&self.file).ok()?;
        let _ = std::fs::remove_file(&self.file);
        Some(id.trim().to_string())
    }

    /// The mark lasts as long as what this returns.
    pub fn work(&self, id: &str) -> Working<'_> {
        if self.working.fetch_add(1, Ordering::SeqCst) == 0 && self.on {
            let _ = std::fs::write(&self.file, id);
        }
        Working(self)
    }

    /// Only one thing is being asked, so that a long wait is not the turn of somebody else.
    pub fn alone(&self) -> bool {
        self.working.load(Ordering::SeqCst) <= 1
    }
}

pub struct Working<'a>(&'a Mark);

impl Drop for Working<'_> {
    fn drop(&mut self) {
        if self.0.working.fetch_sub(1, Ordering::SeqCst) == 1 && self.0.on {
            let _ = std::fs::remove_file(&self.0.file);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_knows_when_a_phone_is_about_to_choke() {
        // a phone with 4 GB, and one with 8
        assert!(!short_of_memory(900, 3800));
        assert!(short_of_memory(200, 3800));
        assert!(!short_of_memory(2600, 7500));
        assert!(short_of_memory(390, 7500));
        // a passing dip does not count
        let mut d = Dips::default();
        assert_eq!([true, true, false, true, true, true].map(|s| d.look(s)), [false, false, false, false, false, true]);
    }

    #[test]
    fn slow_is_less_than_a_word_a_second_and_not_a_long_read() {
        assert!(!too_slow(200.0, None, 0));
        assert!(too_slow(241.0, None, 0));
        assert!(!too_slow(300.0, Some(10.0), 2)); // it has only just started
        assert!(too_slow(60.0, Some(30.0), 12));
        assert!(!too_slow(60.0, Some(30.0), 90));
    }

    #[test]
    fn memory_is_read_as_the_kernel_writes_it() {
        assert_eq!(memory("MemTotal:        7654321 kB\nMemFree:          123456 kB\nMemAvailable:    2097152 kB\n"), Some((2048, 7474)));
        assert_eq!(memory("nothing"), None);
    }

    #[test]
    fn the_mark_is_only_left_when_kerno_dies_halfway() {
        let d = std::env::temp_dir().join(format!("kerno-guard-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        let m = Mark::new(&d, true);
        {
            let _a = m.work("ligero");
            assert!(m.alone());
            let _b = m.work("ligero");
            assert!(!m.alone());
            drop(_b);
            assert!(d.join("engine.busy").exists());
        }
        assert_eq!(m.left(), None);
        std::mem::forget(m.work("avanzado")); // closed in the middle
        let again = Mark::new(&d, true);
        assert_eq!(again.left().as_deref(), Some("avanzado"));
        assert_eq!(again.left(), None);
        let _ = std::fs::remove_dir_all(d);
    }
}
