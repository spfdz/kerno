//! Device-to-device sync on the local network, with no server and no
//! account.
//!
//! Pairing: one device shows a code (and a QR for the phone apps). The code
//! holds the last part of its local IP and an 80-bit secret. The other
//! device proves it knows the secret with an HMAC, and gets back, encrypted
//! with a key derived from the secret, a fresh 256-bit key that both keep.
//!
//! Sync: every message is AES-256-GCM encrypted with that pair key and bound
//! to the sender's id; stale or replayed messages are refused. The Rust side
//! only moves and encrypts bytes; merging notes is done by the app.

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use hkdf::Hkdf;
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::Sha256;
use std::collections::{HashMap, VecDeque};
use std::io::Read;
use std::net::{IpAddr, Ipv4Addr, SocketAddr, UdpSocket};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU16, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter};

pub const PORT: u16 = 47913;
const DISC_PORT: u16 = 47914;
const PAIR_WINDOW: Duration = Duration::from_secs(300);
const MAX_SKEW_MS: i64 = 10 * 60 * 1000;
const MAX_BODY: u64 = 96 * 1024 * 1024;
const ALPHABET: &[u8; 32] = b"0123456789ABCDEFGHJKMNPQRSTVWXYZ";

#[derive(Serialize, Deserialize, Clone)]
pub struct Peer {
    pub id: String,
    pub name: String,
    pub key: String,
    #[serde(default)]
    pub addr: Option<String>,
    #[serde(default)]
    pub last: i64,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct Cfg {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub peers: Vec<Peer>,
}

struct Pairing {
    secret: [u8; 10],
    started: Instant,
    tries: u32,
}

pub struct Sync {
    path: PathBuf,
    pub cfg: Mutex<Cfg>,
    pairing: Mutex<Option<Pairing>>,
    pending: Mutex<HashMap<String, mpsc::Sender<Value>>>,
    online: Mutex<HashMap<String, (String, Instant)>>,
    pairing_hosts: Mutex<HashMap<String, (String, Instant)>>,
    seen: Mutex<VecDeque<String>>,
    port: AtomicU16,
    running: AtomicBool,
    server: Mutex<Option<Arc<tiny_http::Server>>>,
}

fn now_ms() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

fn rand_bytes<const N: usize>() -> [u8; N] {
    let mut b = [0u8; N];
    for x in b.iter_mut() {
        *x = rand::random();
    }
    b
}

fn hex(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02x}")).collect()
}

pub fn b32(bytes: &[u8]) -> String {
    let mut out = String::new();
    let (mut buf, mut bits) = (0u32, 0u32);
    for &b in bytes {
        buf = (buf << 8) | b as u32;
        bits += 8;
        while bits >= 5 {
            bits -= 5;
            out.push(ALPHABET[((buf >> bits) & 31) as usize] as char);
        }
    }
    if bits > 0 {
        out.push(ALPHABET[((buf << (5 - bits)) & 31) as usize] as char);
    }
    out
}

pub fn unb32(s: &str) -> Option<Vec<u8>> {
    let (mut buf, mut bits, mut out) = (0u32, 0u32, Vec::new());
    for c in s.chars() {
        let c = match c.to_ascii_uppercase() {
            'O' => '0',
            'I' | 'L' => '1',
            c => c,
        };
        let v = ALPHABET.iter().position(|&a| a as char == c)? as u32;
        buf = (buf << 5) | v;
        bits += 5;
        if bits >= 8 {
            bits -= 8;
            out.push(((buf >> bits) & 0xff) as u8);
        }
    }
    Some(out)
}

fn pair_key(secret: &[u8]) -> [u8; 32] {
    let hk = Hkdf::<Sha256>::new(Some(b"kerno-pair-v1"), secret);
    let mut k = [0u8; 32];
    hk.expand(b"key", &mut k).unwrap();
    k
}

fn mac(key: &[u8], msg: &str) -> Vec<u8> {
    let mut m = <Hmac<Sha256> as Mac>::new_from_slice(key).unwrap();
    m.update(msg.as_bytes());
    m.finalize().into_bytes().to_vec()
}

pub fn seal(key: &[u8], aad: &str, plain: &[u8]) -> Value {
    let iv: [u8; 12] = rand_bytes();
    let c = Aes256Gcm::new_from_slice(key).unwrap();
    let ct = c.encrypt(Nonce::from_slice(&iv), Payload { msg: plain, aad: aad.as_bytes() }).unwrap();
    json!({"iv": B64.encode(iv), "ct": B64.encode(ct)})
}

pub fn open(key: &[u8], aad: &str, v: &Value) -> Result<(Vec<u8>, String), String> {
    let iv = B64.decode(v["iv"].as_str().ok_or("iv")?).map_err(|_| "iv")?;
    let ct = B64.decode(v["ct"].as_str().ok_or("ct")?).map_err(|_| "ct")?;
    if iv.len() != 12 {
        return Err("iv".into());
    }
    let c = Aes256Gcm::new_from_slice(key).map_err(|_| "key")?;
    let pt = c
        .decrypt(Nonce::from_slice(&iv), Payload { msg: &ct, aad: aad.as_bytes() })
        .map_err(|_| "No se pudo descifrar".to_string())?;
    Ok((pt, B64.encode(iv)))
}

/// The display code: last IP octet, then 16 characters of secret, and the
/// port only when it is not the usual one.
pub fn make_code(octet: u8, secret: &[u8], port: u16) -> String {
    let s = b32(secret);
    let g: Vec<String> = s.as_bytes().chunks(4).map(|c| String::from_utf8_lossy(c).into_owned()).collect();
    let mut code = format!("{:03}-{}", octet, g.join("-"));
    if port != PORT {
        code.push_str(&format!("-{port}"));
    }
    code
}

pub fn parse_code(code: &str) -> Option<(u8, Vec<u8>, u16)> {
    let clean: String = code.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == ' ').collect();
    let parts: Vec<&str> = clean.split(|c| c == '-' || c == ' ').filter(|p| !p.is_empty()).collect();
    if parts.len() < 5 {
        return None;
    }
    let octet: u8 = parts[0].parse().ok()?;
    let secret = unb32(&parts[1..5].concat())?;
    if secret.len() != 10 {
        return None;
    }
    let port = parts.get(5).and_then(|p| p.parse().ok()).unwrap_or(PORT);
    Some((octet, secret, port))
}

/// The address of the adapter that reaches the internet (wifi or cable).
/// Connecting a UDP socket sends nothing; it only asks the system for a route.
fn route_ipv4() -> Option<Ipv4Addr> {
    let s = UdpSocket::bind(("0.0.0.0", 0)).ok()?;
    s.connect(("8.8.8.8", 80)).ok()?;
    match s.local_addr().ok()?.ip() {
        IpAddr::V4(a) if !a.is_loopback() && !a.is_unspecified() => Some(a),
        _ => None,
    }
}

/// Virtual adapters (VirtualBox, Hyper-V, WSL, VMware, Docker, VPNs) go last:
/// another device on the wifi cannot reach those addresses.
fn is_virtual(name: &str) -> bool {
    let n = name.to_lowercase();
    ["virtualbox", "vbox", "vethernet", "hyper-v", "wsl", "vmware", "vmnet", "docker", "loopback", "tailscale", "zerotier", "hamachi", "vpn", "tap-", "tun"]
        .iter()
        .any(|k| n.contains(k))
}

pub fn local_ipv4s() -> Vec<Ipv4Addr> {
    let mut list: Vec<(bool, Ipv4Addr)> = local_ip_address::list_afinet_netifas()
        .unwrap_or_default()
        .into_iter()
        .filter_map(|(name, ip)| match ip {
            IpAddr::V4(a) if !a.is_loopback() && !a.is_link_local() && !a.is_unspecified() && !a.is_broadcast() && !a.is_multicast() => Some((is_virtual(&name), a)),
            _ => None,
        })
        .collect();
    list.sort_by_key(|(v, _)| *v);
    let mut v: Vec<Ipv4Addr> = list.into_iter().map(|(_, a)| a).collect();
    let primary = route_ipv4().or_else(|| match local_ip_address::local_ip() {
        Ok(IpAddr::V4(a)) => Some(a),
        _ => None,
    });
    if let Some(primary) = primary {
        v.retain(|a| *a != primary);
        v.insert(0, primary);
    }
    v
}

fn http() -> reqwest::Client {
    reqwest::Client::builder()
        .no_proxy()
        .connect_timeout(Duration::from_secs(3))
        .timeout(Duration::from_secs(120))
        .build()
        .unwrap()
}

impl Sync {
    pub fn new(path: PathBuf) -> Arc<Self> {
        let cfg = std::fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str::<Cfg>(&s).ok())
            .unwrap_or_else(|| Cfg {
                id: hex(&rand_bytes::<16>()),
                name: hostname(),
                enabled: false,
                peers: vec![],
            });
        let s = Arc::new(Sync {
            path,
            cfg: Mutex::new(cfg),
            pairing: Mutex::new(None),
            pending: Mutex::new(HashMap::new()),
            online: Mutex::new(HashMap::new()),
            pairing_hosts: Mutex::new(HashMap::new()),
            seen: Mutex::new(VecDeque::new()),
            port: AtomicU16::new(0),
            running: AtomicBool::new(false),
            server: Mutex::new(None),
        });
        let _ = s.save();
        s
    }

    fn save(&self) -> Result<(), String> {
        let c = self.cfg.lock().unwrap().clone();
        crate::store::write_atomic(&self.path, serde_json::to_string_pretty(&c).unwrap().as_bytes())
    }

    pub fn peer(&self, id: &str) -> Option<Peer> {
        self.cfg.lock().unwrap().peers.iter().find(|p| p.id == id).cloned()
    }

    pub fn status(&self) -> Value {
        let c = self.cfg.lock().unwrap().clone();
        let online = self.online.lock().unwrap();
        let peers: Vec<Value> = c
            .peers
            .iter()
            .map(|p| {
                let on = online.get(&p.id).map(|(_, t)| t.elapsed() < Duration::from_secs(25)).unwrap_or(false);
                json!({"id": p.id, "name": p.name, "last": p.last, "online": on})
            })
            .collect();
        json!({
            "enabled": c.enabled,
            "running": self.running.load(Ordering::SeqCst),
            "id": c.id,
            "name": c.name,
            "port": self.port.load(Ordering::SeqCst),
            "ips": local_ipv4s().iter().map(|i| i.to_string()).collect::<Vec<_>>(),
            "peers": peers,
            "pairing": self.pairing.lock().unwrap().as_ref().map(|p| p.started.elapsed() < PAIR_WINDOW).unwrap_or(false),
        })
    }

    pub fn set_enabled(self: &Arc<Self>, app: &AppHandle, on: bool) -> Result<(), String> {
        self.cfg.lock().unwrap().enabled = on;
        self.save()?;
        if on {
            self.start(app)
        } else {
            self.stop();
            Ok(())
        }
    }

    pub fn set_name(&self, name: &str) -> Result<(), String> {
        let n: String = name.trim().chars().take(40).collect();
        if n.is_empty() {
            return Err("Nombre vacío".into());
        }
        self.cfg.lock().unwrap().name = n;
        self.save()
    }

    pub fn forget(&self, id: &str) -> Result<(), String> {
        self.cfg.lock().unwrap().peers.retain(|p| p.id != id);
        self.online.lock().unwrap().remove(id);
        self.save()
    }

    pub fn forget_all(&self) -> Result<(), String> {
        self.cfg.lock().unwrap().peers.clear();
        self.online.lock().unwrap().clear();
        self.save()
    }

    pub fn mark(&self, id: &str, t: i64) -> Result<(), String> {
        if let Some(p) = self.cfg.lock().unwrap().peers.iter_mut().find(|p| p.id == id) {
            p.last = t;
        }
        self.save()
    }

    /// Starts the encrypted sync server and LAN discovery.
    pub fn start(self: &Arc<Self>, app: &AppHandle) -> Result<(), String> {
        if self.running.swap(true, Ordering::SeqCst) {
            return Ok(());
        }
        let server = tiny_http::Server::http(("0.0.0.0", PORT))
            .or_else(|_| tiny_http::Server::http(("0.0.0.0", 0)))
            .map_err(|e| {
                self.running.store(false, Ordering::SeqCst);
                e.to_string()
            })?;
        let port = server.server_addr().to_ip().map(|a| a.port()).unwrap_or(PORT);
        self.port.store(port, Ordering::SeqCst);
        let server = Arc::new(server);
        *self.server.lock().unwrap() = Some(server.clone());
        for _ in 0..3 {
            let (srv, me, app) = (server.clone(), self.clone(), app.clone());
            std::thread::spawn(move || {
                while let Ok(rq) = srv.recv() {
                    me.handle(&app, rq);
                }
            });
        }
        let me = self.clone();
        let app2 = app.clone();
        std::thread::spawn(move || me.discovery(app2));
        Ok(())
    }

    pub fn stop(&self) {
        self.running.store(false, Ordering::SeqCst);
        if let Some(s) = self.server.lock().unwrap().take() {
            s.unblock();
            s.unblock();
            s.unblock();
        }
        self.port.store(0, Ordering::SeqCst);
    }

    fn discovery(self: Arc<Self>, app: AppHandle) {
        let Ok(sock) = UdpSocket::bind(("0.0.0.0", DISC_PORT)).or_else(|_| UdpSocket::bind(("0.0.0.0", 0))) else {
            return;
        };
        let _ = sock.set_broadcast(true);
        let _ = sock.set_read_timeout(Some(Duration::from_millis(500)));
        let mut last_beacon = Instant::now() - Duration::from_secs(60);
        let mut buf = [0u8; 512];
        while self.running.load(Ordering::SeqCst) {
            if last_beacon.elapsed() > Duration::from_secs(4) {
                last_beacon = Instant::now();
                let id = self.cfg.lock().unwrap().id.clone();
                let pairing = self.pairing.lock().unwrap().as_ref().map(|p| p.started.elapsed() < PAIR_WINDOW).unwrap_or(false);
                let msg = json!({"k": "kerno", "v": 1, "id": id, "p": self.port.load(Ordering::SeqCst), "pair": pairing}).to_string();
                let _ = sock.send_to(msg.as_bytes(), (Ipv4Addr::BROADCAST, DISC_PORT));
                for ip in local_ipv4s() {
                    let o = ip.octets();
                    let _ = sock.send_to(msg.as_bytes(), (Ipv4Addr::new(o[0], o[1], o[2], 255), DISC_PORT));
                }
            }
            let Ok((n, from)) = sock.recv_from(&mut buf) else { continue };
            let Ok(v) = serde_json::from_slice::<Value>(&buf[..n]) else { continue };
            if v["k"] != "kerno" {
                continue;
            }
            let (Some(id), Some(port)) = (v["id"].as_str(), v["p"].as_u64()) else { continue };
            if id == self.cfg.lock().unwrap().id || port == 0 || port > 65535 {
                continue;
            }
            let addr = SocketAddr::new(from.ip(), port as u16).to_string();
            if v["pair"] == true {
                self.pairing_hosts.lock().unwrap().insert(id.to_string(), (addr.clone(), Instant::now()));
            }
            if self.peer(id).is_some() {
                let was = self
                    .online
                    .lock()
                    .unwrap()
                    .insert(id.to_string(), (addr.clone(), Instant::now()))
                    .map(|(_, t)| t.elapsed() < Duration::from_secs(25))
                    .unwrap_or(false);
                if !was {
                    let _ = app.emit("sync-online", json!({"id": id}));
                }
                let mut c = self.cfg.lock().unwrap();
                if let Some(p) = c.peers.iter_mut().find(|p| p.id == id) {
                    if p.addr.as_deref() != Some(&addr) {
                        p.addr = Some(addr);
                        drop(c);
                        let _ = self.save();
                    }
                }
            }
        }
    }

    // ---------------- pairing ----------------

    pub fn pair_start(self: &Arc<Self>, app: &AppHandle) -> Result<Value, String> {
        if !self.running.load(Ordering::SeqCst) {
            self.set_enabled(app, true)?;
        }
        let secret: [u8; 10] = rand_bytes();
        *self.pairing.lock().unwrap() = Some(Pairing { secret, started: Instant::now(), tries: 0 });
        let ip = local_ipv4s().first().copied().ok_or("No estás conectado a ninguna red")?;
        let port = self.port.load(Ordering::SeqCst);
        let code = make_code(ip.octets()[3], &secret, port);
        let c = self.cfg.lock().unwrap().clone();
        let name: String = c.name.chars().filter(|ch| ch.is_ascii_alphanumeric()).take(16).collect();
        let qr = format!("kerno:pair?h={ip}&p={port}&s={}&n={name}", b32(&secret));
        Ok(json!({"code": code, "qr": qr, "ip": ip.to_string(), "port": port, "expires": PAIR_WINDOW.as_secs()}))
    }

    pub fn pair_cancel(&self) {
        *self.pairing.lock().unwrap() = None;
    }

    /// Joins a device that is showing a code.
    pub async fn pair_join(self: &Arc<Self>, app: &AppHandle, code: &str) -> Result<Value, String> {
        // read from the QR code, it also says where the other device is
        let (code, place) = code.split_once('@').map_or((code, None), |(c, ip)| (c, ip.trim().parse::<std::net::Ipv4Addr>().ok()));
        let (octet, secret, port) = parse_code(code).ok_or("El código no es válido. Revisa que esté completo.")?;
        if !self.running.load(Ordering::SeqCst) {
            self.set_enabled(app, true)?;
        }
        // never outside the home network, whatever the code says
        let mut hosts: Vec<String> = place.filter(|ip| ip.is_private() || ip.is_link_local()).map(|ip| format!("{ip}:{port}")).into_iter().collect();
        {
            let ph = self.pairing_hosts.lock().unwrap();
            for (addr, t) in ph.values() {
                if t.elapsed() < Duration::from_secs(30) {
                    if let Ok(sa) = addr.parse::<SocketAddr>() {
                        if let IpAddr::V4(a) = sa.ip() {
                            if a.octets()[3] == octet && !hosts.contains(addr) {
                                hosts.push(addr.clone());
                            }
                        }
                    }
                }
            }
        }
        for ip in local_ipv4s() {
            let o = ip.octets();
            let h = format!("{}.{}.{}.{}:{}", o[0], o[1], o[2], octet, port);
            if !hosts.contains(&h) {
                hosts.push(h);
            }
        }
        if hosts.is_empty() {
            return Err("No estás conectado a ninguna red".into());
        }
        // Probe every candidate at once and keep the ones that answer, in order.
        let mut probes = tokio::task::JoinSet::new();
        for (i, h) in hosts.iter().enumerate() {
            let h = h.clone();
            probes.spawn(async move {
                let ok = tokio::time::timeout(Duration::from_millis(1800), tokio::net::TcpStream::connect(h.clone()))
                    .await
                    .map(|r| r.is_ok())
                    .unwrap_or(false);
                (i, h, ok)
            });
        }
        let mut reach: Vec<(usize, String)> = Vec::new();
        while let Some(Ok((i, h, ok))) = probes.join_next().await {
            if ok {
                reach.push((i, h));
            }
        }
        if reach.is_empty() {
            return Err("NET|No encuentro el otro dispositivo. Comprueba que los dos estáis en la misma wifi (no en la de invitados) y que el otro ordenador permite Kerno en su firewall.".into());
        }
        reach.sort();
        let hosts: Vec<String> = reach.into_iter().map(|(_, h)| h).collect();
        let kp = pair_key(&secret);
        let (my_id, my_name) = {
            let c = self.cfg.lock().unwrap();
            (c.id.clone(), c.name.clone())
        };
        let nonce = B64.encode(rand_bytes::<16>());
        let body = json!({"id": my_id, "name": my_name, "nonce": nonce,
            "mac": B64.encode(mac(&kp, &format!("pair|{my_id}|{nonce}")))});
        let client = http();
        let mut last_err = String::from("No se encontró el otro dispositivo. Comprueba que los dos estáis en la misma red wifi.");
        for h in hosts {
            let r = client.post(format!("http://{h}/pair")).json(&body).timeout(Duration::from_secs(8)).send().await;
            let Ok(r) = r else { continue };
            if r.status().as_u16() == 403 {
                last_err = "El código no coincide o ha caducado. Genera uno nuevo.".into();
                continue;
            }
            if r.status().as_u16() == 429 {
                last_err = "Demasiados intentos. Genera un código nuevo en el otro dispositivo.".into();
                continue;
            }
            let Ok(v) = r.json::<Value>().await else { continue };
            let Ok((pt, _)) = open(&kp, &format!("pair-ok|{my_id}"), &v) else {
                last_err = "La respuesta no era válida".into();
                continue;
            };
            let info: Value = serde_json::from_slice(&pt).map_err(|e| e.to_string())?;
            let (Some(id), Some(name), Some(key)) = (info["id"].as_str(), info["name"].as_str(), info["key"].as_str()) else {
                continue;
            };
            let peer = Peer { id: id.into(), name: name.into(), key: key.into(), addr: Some(h.clone()), last: 0 };
            {
                let mut c = self.cfg.lock().unwrap();
                c.peers.retain(|p| p.id != id);
                c.peers.push(peer);
            }
            self.save()?;
            self.online.lock().unwrap().insert(id.into(), (h, Instant::now()));
            let _ = app.emit("sync-paired", json!({"id": id, "name": name}));
            return Ok(json!({"id": id, "name": name}));
        }
        Err(last_err)
    }

    fn handle_pair(&self, app: &AppHandle, body: &[u8]) -> (u16, Value) {
        let mut g = self.pairing.lock().unwrap();
        let Some(p) = g.as_mut() else { return (403, json!({"error": "no pairing"})) };
        if p.started.elapsed() > PAIR_WINDOW {
            *g = None;
            return (403, json!({"error": "expired"}));
        }
        p.tries += 1;
        if p.tries > 5 {
            *g = None;
            return (429, json!({"error": "too many tries"}));
        }
        let Ok(v) = serde_json::from_slice::<Value>(body) else { return (400, json!({})) };
        let (Some(id), Some(name), Some(nonce), Some(m)) =
            (v["id"].as_str(), v["name"].as_str(), v["nonce"].as_str(), v["mac"].as_str())
        else {
            return (400, json!({}));
        };
        if id.len() != 32 || !id.chars().all(|c| c.is_ascii_hexdigit()) {
            return (400, json!({}));
        }
        let kp = pair_key(&p.secret);
        let mut verifier = <Hmac<Sha256> as Mac>::new_from_slice(&kp).unwrap();
        verifier.update(format!("pair|{id}|{nonce}").as_bytes());
        let Ok(given) = B64.decode(m) else { return (403, json!({})) };
        if verifier.verify_slice(&given).is_err() {
            return (403, json!({"error": "bad code"}));
        }
        *g = None;
        drop(g);
        let key: [u8; 32] = rand_bytes();
        let name: String = name.chars().take(40).collect();
        let (my_id, my_name) = {
            let mut c = self.cfg.lock().unwrap();
            c.peers.retain(|x| x.id != id);
            c.peers.push(Peer { id: id.into(), name: name.clone(), key: B64.encode(key), addr: None, last: 0 });
            (c.id.clone(), c.name.clone())
        };
        let _ = self.save();
        let _ = app.emit("sync-paired", json!({"id": id, "name": name}));
        let reply = json!({"id": my_id, "name": my_name, "key": B64.encode(key)}).to_string();
        (200, seal(&kp, &format!("pair-ok|{id}"), reply.as_bytes()))
    }

    // ---------------- sync messages ----------------

    fn fresh(&self, iv: String, ts: i64) -> bool {
        if (now_ms() - ts).abs() > MAX_SKEW_MS {
            return false;
        }
        let mut s = self.seen.lock().unwrap();
        if s.contains(&iv) {
            return false;
        }
        s.push_back(iv);
        while s.len() > 4096 {
            s.pop_front();
        }
        true
    }

    fn handle_sync(&self, app: &AppHandle, peer_id: &str, body: &[u8]) -> (u16, Value) {
        let Some(peer) = self.peer(peer_id) else { return (403, json!({"error": "unknown device"})) };
        let Ok(key) = B64.decode(&peer.key) else { return (500, json!({})) };
        let Ok(env) = serde_json::from_slice::<Value>(body) else { return (400, json!({})) };
        let Ok((pt, iv)) = open(&key, &format!("sync|{peer_id}"), &env) else { return (403, json!({})) };
        let Ok(msg) = serde_json::from_slice::<Value>(&pt) else { return (400, json!({})) };
        if !self.fresh(iv, msg["ts"].as_i64().unwrap_or(0)) {
            return (403, json!({"error": "stale"}));
        }
        let rid = hex(&rand_bytes::<8>());
        let (tx, rx) = mpsc::channel();
        self.pending.lock().unwrap().insert(rid.clone(), tx);
        let _ = app.emit(
            "sync-request",
            json!({"rid": rid, "peer": peer_id, "name": peer.name, "op": msg["op"], "data": msg["data"]}),
        );
        let reply = rx.recv_timeout(Duration::from_secs(60));
        self.pending.lock().unwrap().remove(&rid);
        let Ok(data) = reply else { return (504, json!({"error": "app busy"})) };
        let my_id = self.cfg.lock().unwrap().id.clone();
        let out = json!({"ts": now_ms(), "data": data}).to_string();
        (200, seal(&key, &format!("sync-reply|{my_id}"), out.as_bytes()))
    }

    pub fn reply(&self, rid: &str, data: Value) {
        if let Some(tx) = self.pending.lock().unwrap().remove(rid) {
            let _ = tx.send(data);
        }
    }

    fn handle(&self, app: &AppHandle, mut rq: tiny_http::Request) {
        let url = rq.url().to_string();
        let method = rq.method().clone();
        let peer = rq
            .headers()
            .iter()
            .find(|h| h.field.equiv("X-Kerno-Peer"))
            .map(|h| h.value.as_str().to_string())
            .unwrap_or_default();
        let len = rq.body_length().unwrap_or(0) as u64;
        let (code, body) = if method != tiny_http::Method::Post {
            (404, json!({}))
        } else if len > MAX_BODY {
            (413, json!({}))
        } else {
            let mut buf = Vec::new();
            let _ = rq.as_reader().take(MAX_BODY).read_to_end(&mut buf);
            match url.as_str() {
                "/pair" => self.handle_pair(app, &buf),
                "/sync" => self.handle_sync(app, &peer, &buf),
                _ => (404, json!({})),
            }
        };
        let hdr = tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap();
        let _ = rq.respond(tiny_http::Response::from_string(body.to_string()).with_status_code(code).with_header(hdr));
    }

    /// Sends one encrypted message to a paired device and returns its reply.
    pub async fn call(&self, peer_id: &str, op: &str, data: Value) -> Result<Value, String> {
        let peer = self.peer(peer_id).ok_or("Dispositivo desconocido")?;
        let key = B64.decode(&peer.key).map_err(|e| e.to_string())?;
        let addr = self
            .online
            .lock()
            .unwrap()
            .get(peer_id)
            .map(|(a, _)| a.clone())
            .or(peer.addr.clone())
            .ok_or("El otro dispositivo no está conectado")?;
        let my_id = self.cfg.lock().unwrap().id.clone();
        let msg = json!({"ts": now_ms(), "op": op, "data": data}).to_string();
        let env = seal(&key, &format!("sync|{my_id}"), msg.as_bytes());
        let r = http()
            .post(format!("http://{addr}/sync"))
            .header("X-Kerno-Peer", my_id)
            .json(&env)
            .send()
            .await
            .map_err(|_| format!("No se pudo conectar con {}", peer.name))?;
        match r.status().as_u16() {
            200 => {}
            403 => return Err(format!("{} no reconoce este dispositivo. Vuelve a emparejarlos.", peer.name)),
            s => return Err(format!("{} respondió con un error ({s})", peer.name)),
        }
        let env: Value = r.json().await.map_err(|e| e.to_string())?;
        let (pt, iv) = open(&key, &format!("sync-reply|{peer_id}"), &env)?;
        let v: Value = serde_json::from_slice(&pt).map_err(|e| e.to_string())?;
        if !self.fresh(iv, v["ts"].as_i64().unwrap_or(0)) {
            return Err("Respuesta caducada".into());
        }
        self.online.lock().unwrap().insert(peer_id.into(), (addr, Instant::now()));
        Ok(v["data"].clone())
    }
}

fn hostname() -> String {
    std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .ok()
        .filter(|s| !s.is_empty())
        .or_else(|| std::fs::read_to_string("/etc/hostname").ok().map(|s| s.trim().to_string()))
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Mi ordenador".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base32_roundtrip() {
        let s: [u8; 10] = rand_bytes();
        let e = b32(&s);
        assert_eq!(e.len(), 16);
        assert_eq!(unb32(&e).unwrap(), s.to_vec());
        assert_eq!(unb32(&e.to_lowercase()).unwrap(), s.to_vec());
    }

    #[test]
    fn code_roundtrip() {
        let s: [u8; 10] = rand_bytes();
        let c = make_code(42, &s, PORT);
        assert!(c.starts_with("042-"));
        assert_eq!(c.len(), 3 + 4 * 5);
        let (o, sec, p) = parse_code(&c).unwrap();
        assert_eq!((o, sec, p), (42, s.to_vec(), PORT));
        let c2 = make_code(7, &s, 50000);
        assert_eq!(parse_code(&c2.to_lowercase().replace('-', " ")).unwrap(), (7, s.to_vec(), 50000));
        assert!(parse_code("042-ABCD").is_none());
    }

    #[test]
    fn seal_open_bound_to_aad() {
        let k: [u8; 32] = rand_bytes();
        let v = seal(&k, "sync|a", b"hola");
        assert_eq!(open(&k, "sync|a", &v).unwrap().0, b"hola");
        assert!(open(&k, "sync|b", &v).is_err());
        let k2: [u8; 32] = rand_bytes();
        assert!(open(&k2, "sync|a", &v).is_err());
    }
}
