//! The Markdown folder: every note is also a real .md file in a folder the
//! person chooses. The folder is picked in a native dialog on the Rust side,
//! so the page can only ever read and write inside that one folder.

use crate::store::write_atomic;
use base64::Engine;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;
use std::time::UNIX_EPOCH;

#[derive(Default, Serialize, Deserialize, Clone)]
pub struct Config {
    pub md_root: Option<String>,
}

pub struct Files {
    pub cfg_path: PathBuf,
    pub cfg: Mutex<Config>,
}

#[derive(Serialize)]
pub struct Entry {
    pub rel: String,
    pub mtime: u64,
    pub size: u64,
}

impl Files {
    pub fn new(dir: &Path) -> Self {
        let cfg_path = dir.join("config.json");
        let cfg = fs::read_to_string(&cfg_path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default();
        Files { cfg_path, cfg: Mutex::new(cfg) }
    }

    pub fn save_cfg(&self) -> Result<(), String> {
        let c = self.cfg.lock().unwrap().clone();
        write_atomic(&self.cfg_path, serde_json::to_string_pretty(&c).unwrap().as_bytes())
    }

    pub fn root(&self) -> Option<PathBuf> {
        self.cfg.lock().unwrap().md_root.as_ref().map(PathBuf::from)
    }

    pub fn set_root(&self, p: Option<PathBuf>) -> Result<(), String> {
        self.cfg.lock().unwrap().md_root = p.map(|p| p.to_string_lossy().into_owned());
        self.save_cfg()
    }

    /// Resolves a path relative to the chosen folder, refusing anything that
    /// could step outside it.
    pub fn resolve(&self, rel: &str) -> Result<PathBuf, String> {
        let root = self.root().ok_or("No hay carpeta elegida")?;
        safe_join(&root, rel)
    }
}

pub fn safe_join(root: &Path, rel: &str) -> Result<PathBuf, String> {
    let rel = rel.replace('\\', "/");
    if rel.is_empty() || rel.len() > 600 {
        return Err("Ruta no válida".into());
    }
    let p = Path::new(&rel);
    let mut out = root.to_path_buf();
    for c in p.components() {
        match c {
            Component::Normal(s) => {
                let s = s.to_string_lossy();
                if s.contains(':') {
                    return Err("Ruta no válida".into());
                }
                out.push(&*s)
            }
            _ => return Err("Ruta no válida".into()),
        }
    }
    Ok(out)
}

fn mtime(p: &Path) -> u64 {
    fs::metadata(p)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Never recreates the chosen folder: if it was moved or its drive is not
/// plugged in, writing "somewhere" would later look like a mass deletion.
fn ready(f: &Files) -> Result<(), String> {
    match f.root() {
        Some(r) if r.is_dir() => Ok(()),
        _ => Err("no-folder".into()),
    }
}

/// `expect` is the date the file had when Kerno last read or wrote it (0 for
/// "this file should not exist yet"). If somebody else touched it since then,
/// nothing is written and the page decides what to do.
pub fn write_text(f: &Files, rel: &str, content: &str, expect: Option<u64>) -> Result<u64, String> {
    ready(f)?;
    let p = f.resolve(rel)?;
    if let Some(want) = expect {
        if p.exists() {
            if want == 0 {
                return Err("exists".into());
            }
            if mtime(&p) != want {
                return Err("changed".into());
            }
        }
    }
    write_atomic(&p, content.as_bytes())?;
    Ok(mtime(&p))
}

/// Renames or moves a note's file. Returns false if the source is gone.
pub fn rename(f: &Files, from: &str, to: &str) -> Result<bool, String> {
    ready(f)?;
    let (a, b) = (f.resolve(from)?, f.resolve(to)?);
    if !a.exists() {
        return Ok(false);
    }
    // "nota.md" and "Nota.md" are the same file on Windows and macOS.
    if b.exists() && from.to_lowercase() != to.to_lowercase() {
        return Err("exists".into());
    }
    if let Some(d) = b.parent() {
        fs::create_dir_all(d).map_err(|e| e.to_string())?;
    }
    fs::rename(&a, &b).map_err(|e| e.to_string())?;
    drop_empty(f, &a);
    Ok(true)
}

/// Removes the folders a moved file left empty, up to the chosen one.
fn drop_empty(f: &Files, p: &Path) {
    let Some(root) = f.root() else { return };
    let mut dir = p.parent().map(Path::to_path_buf);
    while let Some(d) = dir {
        if d == root || !d.starts_with(&root) || fs::remove_dir(&d).is_err() {
            break;
        }
        dir = d.parent().map(Path::to_path_buf);
    }
}

pub fn write_b64(f: &Files, rel: &str, b64: &str) -> Result<u64, String> {
    ready(f)?;
    let p = f.resolve(rel)?;
    if p.exists() {
        return Ok(mtime(&p));
    }
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(b64)
        .map_err(|e| e.to_string())?;
    write_atomic(&p, &bytes)?;
    Ok(mtime(&p))
}

pub fn read_text(f: &Files, rel: &str) -> Result<String, String> {
    fs::read_to_string(f.resolve(rel)?).map_err(|e| e.to_string())
}

pub fn read_b64(f: &Files, rel: &str) -> Result<String, String> {
    let bytes = fs::read(f.resolve(rel)?).map_err(|e| e.to_string())?;
    if bytes.len() > 40 * 1024 * 1024 {
        return Err("Archivo demasiado grande".into());
    }
    Ok(base64::engine::general_purpose::STANDARD.encode(bytes))
}

/// Moves a file into a ".papelera" folder instead of deleting it, so a
/// mistake in sync can always be undone by hand.
pub fn remove(f: &Files, rel: &str) -> Result<(), String> {
    ready(f)?;
    let p = f.resolve(rel)?;
    if !p.exists() {
        return Ok(());
    }
    let bin = f.resolve(".papelera")?;
    fs::create_dir_all(&bin).map_err(|e| e.to_string())?;
    let name = p.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
    let mut dest = bin.join(&name);
    let mut k = 1;
    while dest.exists() {
        dest = bin.join(format!("{k} {name}"));
        k += 1;
    }
    fs::rename(&p, &dest).map_err(|e| e.to_string())?;
    drop_empty(f, &p);
    Ok(())
}

/// Deletes a file without keeping it in `.papelera`.
pub fn wipe(f: &Files, rel: &str) -> Result<(), String> {
    ready(f)?;
    let p = f.resolve(rel)?;
    if !p.exists() {
        return Ok(());
    }
    fs::remove_file(&p).map_err(|e| e.to_string())?;
    drop_empty(f, &p);
    Ok(())
}

#[derive(Serialize)]
pub struct Scan {
    pub files: Vec<Entry>,
    /// False if some folder could not be read: then "missing" proves nothing.
    pub complete: bool,
}

pub fn scan(f: &Files) -> Result<Scan, String> {
    ready(f)?;
    let root = f.root().ok_or("no-folder")?;
    let mut out = Scan { files: Vec::new(), complete: true };
    walk(&root, &root, 0, &mut out);
    Ok(out)
}

fn walk(root: &Path, dir: &Path, depth: usize, out: &mut Scan) {
    if depth > 12 || out.files.len() > 50_000 {
        out.complete = false;
        return;
    }
    let Ok(rd) = fs::read_dir(dir) else {
        out.complete = false;
        return;
    };
    for e in rd {
        let Ok(e) = e else {
            out.complete = false;
            continue;
        };
        let p = e.path();
        let name = e.file_name().to_string_lossy().into_owned();
        if name.starts_with('.') {
            continue;
        }
        let Ok(ft) = e.file_type() else {
            out.complete = false;
            continue;
        };
        if ft.is_dir() {
            walk(root, &p, depth + 1, out);
        } else if ft.is_file() && name.to_lowercase().ends_with(".md") {
            let rel = p.strip_prefix(root).unwrap().to_string_lossy().replace('\\', "/");
            let size = e.metadata().map(|m| m.len()).unwrap_or(0);
            out.files.push(Entry { rel, mtime: mtime(&p), size });
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_escapes() {
        let root = Path::new("/tmp/kroot");
        assert!(safe_join(root, "../x.md").is_err());
        assert!(safe_join(root, "/etc/passwd").is_err());
        assert!(safe_join(root, "a/../../x").is_err());
        assert!(safe_join(root, "C:/x").is_err());
        assert!(safe_join(root, "").is_err());
        assert_eq!(safe_join(root, "Clase/Tema 1.md").unwrap(), root.join("Clase").join("Tema 1.md"));
        assert_eq!(safe_join(root, "Clase\\Tema.md").unwrap(), root.join("Clase").join("Tema.md"));
    }

    #[test]
    fn write_scan_remove() {
        let dir = std::env::temp_dir().join(format!("kerno-files-{}", rand::random::<u32>()));
        fs::create_dir_all(&dir).unwrap();
        let f = Files::new(&dir);
        let root = dir.join("notas");
        fs::create_dir_all(&root).unwrap();
        f.set_root(Some(root.clone())).unwrap();
        write_text(&f, "A/Uno.md", "# Uno\n", None).unwrap();
        write_text(&f, "Dos.md", "# Dos\n", Some(0)).unwrap();
        let names = || {
            let mut s: Vec<String> = scan(&f).unwrap().files.into_iter().map(|e| e.rel).collect();
            s.sort();
            s
        };
        assert_eq!(names(), vec!["A/Uno.md", "Dos.md"]);
        remove(&f, "A/Uno.md").unwrap();
        assert!(!root.join("A").exists());
        assert!(root.join(".papelera/Uno.md").exists());
        assert_eq!(names(), vec!["Dos.md"]);
        let f2 = Files::new(&dir);
        assert_eq!(f2.root().unwrap(), root);
        let _ = fs::remove_dir_all(dir);
    }

    fn setup() -> (PathBuf, PathBuf, Files) {
        let dir = std::env::temp_dir().join(format!("kerno-files-{}", rand::random::<u32>()));
        let root = dir.join("notas");
        fs::create_dir_all(&root).unwrap();
        let f = Files::new(&dir);
        f.set_root(Some(root.clone())).unwrap();
        (dir, root, f)
    }

    #[test]
    fn never_overwrites_what_somebody_else_wrote() {
        let (dir, root, f) = setup();
        let m = write_text(&f, "Uno.md", "a", Some(0)).unwrap();
        assert_eq!(write_text(&f, "Uno.md", "b", Some(0)).unwrap_err(), "exists");
        assert_eq!(write_text(&f, "Uno.md", "b", Some(m + 5)).unwrap_err(), "changed");
        assert_eq!(fs::read_to_string(root.join("Uno.md")).unwrap(), "a");
        write_text(&f, "Uno.md", "c", Some(m)).unwrap();
        assert_eq!(fs::read_to_string(root.join("Uno.md")).unwrap(), "c");
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn renames_without_losing_anything() {
        let (dir, root, f) = setup();
        write_text(&f, "A/Uno.md", "1", None).unwrap();
        write_text(&f, "Dos.md", "2", None).unwrap();
        assert_eq!(rename(&f, "A/Uno.md", "Dos.md").unwrap_err(), "exists");
        assert!(rename(&f, "A/Uno.md", "B/Uno.md").unwrap());
        assert!(!root.join("A").exists());
        assert!(rename(&f, "B/Uno.md", "B/UNO.md").unwrap());
        assert_eq!(fs::read_to_string(root.join("B/UNO.md")).unwrap(), "1");
        assert!(!rename(&f, "nada.md", "x.md").unwrap());
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn a_missing_folder_is_never_recreated() {
        let (dir, root, f) = setup();
        fs::remove_dir_all(&root).unwrap();
        assert_eq!(write_text(&f, "Uno.md", "a", None).unwrap_err(), "no-folder");
        assert_eq!(write_b64(&f, "adjuntos/x.png", "AAAA").unwrap_err(), "no-folder");
        assert_eq!(remove(&f, "Uno.md").unwrap_err(), "no-folder");
        assert_eq!(scan(&f).err().unwrap(), "no-folder");
        assert!(!root.exists());
        let _ = fs::remove_dir_all(dir);
    }
}
