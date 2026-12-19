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

pub fn write_text(f: &Files, rel: &str, content: &str) -> Result<u64, String> {
    let p = f.resolve(rel)?;
    write_atomic(&p, content.as_bytes())?;
    Ok(mtime(&p))
}

pub fn write_b64(f: &Files, rel: &str, b64: &str) -> Result<u64, String> {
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
    // Remove folders left empty.
    let root = f.root().unwrap();
    let mut dir = p.parent().map(Path::to_path_buf);
    while let Some(d) = dir {
        if d == root || fs::remove_dir(&d).is_err() {
            break;
        }
        dir = d.parent().map(Path::to_path_buf);
    }
    Ok(())
}

pub fn scan(f: &Files) -> Result<Vec<Entry>, String> {
    let root = f.root().ok_or("No hay carpeta elegida")?;
    if !root.is_dir() {
        return Err("La carpeta de notas no está disponible".into());
    }
    let mut out = Vec::new();
    walk(&root, &root, 0, &mut out);
    Ok(out)
}

fn walk(root: &Path, dir: &Path, depth: usize, out: &mut Vec<Entry>) {
    if depth > 8 || out.len() > 20_000 {
        return;
    }
    let Ok(rd) = fs::read_dir(dir) else { return };
    for e in rd.flatten() {
        let p = e.path();
        let name = e.file_name().to_string_lossy().into_owned();
        if name.starts_with('.') {
            continue;
        }
        let Ok(ft) = e.file_type() else { continue };
        if ft.is_dir() {
            walk(root, &p, depth + 1, out);
        } else if ft.is_file() && name.to_lowercase().ends_with(".md") {
            let rel = p.strip_prefix(root).unwrap().to_string_lossy().replace('\\', "/");
            let size = e.metadata().map(|m| m.len()).unwrap_or(0);
            out.push(Entry { rel, mtime: mtime(&p), size });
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
        write_text(&f, "A/Uno.md", "# Uno\n").unwrap();
        write_text(&f, "Dos.md", "# Dos\n").unwrap();
        let mut s: Vec<String> = scan(&f).unwrap().into_iter().map(|e| e.rel).collect();
        s.sort();
        assert_eq!(s, vec!["A/Uno.md", "Dos.md"]);
        remove(&f, "A/Uno.md").unwrap();
        assert!(!root.join("A").exists());
        assert!(root.join(".papelera/Uno.md").exists());
        assert_eq!(scan(&f).unwrap().len(), 1);
        let f2 = Files::new(&dir);
        assert_eq!(f2.root().unwrap(), root);
        let _ = fs::remove_dir_all(dir);
    }
}
