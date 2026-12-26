//! Tells speech from silence and noise. This is the Silero VAD v6 network
//! (MIT licence) written out by hand: it is so small that it needs no
//! engine, and listens to a whole second of audio in a few milliseconds.

const DATA: &[u8] = include_bytes!("../assets/silero-vad.bin");

/// Samples per step (32 ms at 16 kHz).
pub const STEP: usize = 512;
const CONTEXT: usize = 64;
const HIDDEN: usize = 128;
const BINS: usize = 129;

struct Conv {
    w: Vec<f32>,
    b: Vec<f32>,
    inp: usize,
    out: usize,
    stride: usize,
}

impl Conv {
    /// Kernel 3, one zero of padding at each side, followed by a ReLU.
    fn run(&self, x: &[f32], len: usize) -> (Vec<f32>, usize) {
        let n = (len + 2 - 3) / self.stride + 1;
        let mut y = vec![0f32; self.out * n];
        for o in 0..self.out {
            for t in 0..n {
                let at = (t * self.stride) as isize - 1;
                let mut s = self.b[o];
                for i in 0..self.inp {
                    let k = &self.w[(o * self.inp + i) * 3..][..3];
                    for (j, w) in k.iter().enumerate() {
                        let p = at + j as isize;
                        if p >= 0 && (p as usize) < len {
                            s += w * x[i * len + p as usize];
                        }
                    }
                }
                y[o * n + t] = s.max(0.0);
            }
        }
        (y, n)
    }
}

struct Net {
    basis: Vec<f32>,
    enc: [Conv; 4],
    ih: Vec<f32>,
    hh: Vec<f32>,
    bih: Vec<f32>,
    bhh: Vec<f32>,
    fw: Vec<f32>,
    fb: f32,
}

fn half(h: u16) -> f32 {
    let (s, e, m) = ((h >> 15) as u32, ((h >> 10) & 31) as i32, (h & 1023) as f32);
    let v = match e {
        0 => m * 2f32.powi(-24),
        _ => (1.0 + m / 1024.0) * 2f32.powi(e - 15),
    };
    if s == 1 { -v } else { v }
}

fn load() -> Net {
    let int = |p: &mut usize| {
        let v = i32::from_le_bytes(DATA[*p..*p + 4].try_into().unwrap());
        *p += 4;
        v as usize
    };
    let mut p = 4;
    let name = int(&mut p);
    p += name + 4 * 5;
    let layers = int(&mut p);
    p += 4 * (3 * layers + 4);
    let mut t: std::collections::HashMap<String, Vec<f32>> = Default::default();
    while p + 12 <= DATA.len() {
        let (dims, len, kind) = (int(&mut p), int(&mut p), int(&mut p));
        let n: usize = (0..dims).map(|_| int(&mut p)).product();
        let name = String::from_utf8_lossy(&DATA[p..p + len]).into_owned();
        p += len;
        let size = if kind == 1 { 2 } else { 4 };
        let v = DATA[p..p + n * size]
            .chunks_exact(size)
            .map(|c| if kind == 1 { half(u16::from_le_bytes([c[0], c[1]])) } else { f32::from_le_bytes([c[0], c[1], c[2], c[3]]) })
            .collect();
        p += n * size;
        t.insert(name, v);
    }
    let mut take = |k: &str| t.remove(&format!("_model.{k}")).expect("voice detector");
    let mut conv = |i: usize, inp, out, stride| Conv {
        w: take(&format!("encoder.{i}.reparam_conv.weight")),
        b: take(&format!("encoder.{i}.reparam_conv.bias")),
        inp,
        out,
        stride,
    };
    let enc = [conv(0, BINS, 128, 1), conv(1, 128, 64, 2), conv(2, 64, 64, 2), conv(3, 64, 128, 1)];
    Net {
        enc,
        basis: take("stft.forward_basis_buffer"),
        ih: take("decoder.rnn.weight_ih"),
        hh: take("decoder.rnn.weight_hh"),
        bih: take("decoder.rnn.bias_ih"),
        bhh: take("decoder.rnn.bias_hh"),
        fw: take("decoder.decoder.2.weight"),
        fb: take("decoder.decoder.2.bias")[0],
    }
}

fn net() -> &'static Net {
    static N: std::sync::OnceLock<Net> = std::sync::OnceLock::new();
    N.get_or_init(load)
}

fn dot(a: &[f32], b: &[f32]) -> f32 {
    a.iter().zip(b).map(|(x, y)| x * y).sum()
}

fn sigmoid(x: f32) -> f32 {
    1.0 / (1.0 + (-x).exp())
}

pub struct Vad {
    h: [f32; HIDDEN],
    c: [f32; HIDDEN],
    ctx: [f32; CONTEXT],
}

impl Default for Vad {
    fn default() -> Self {
        Vad { h: [0.0; HIDDEN], c: [0.0; HIDDEN], ctx: [0.0; CONTEXT] }
    }
}

impl Vad {
    /// How likely it is (0 to 1) that someone speaks in these 512 samples.
    pub fn step(&mut self, x: &[f32]) -> f32 {
        debug_assert_eq!(x.len(), STEP);
        let n = net();
        // the end of the previous step, this one, and a mirrored tail
        let mut f = [0f32; CONTEXT + STEP + CONTEXT];
        f[..CONTEXT].copy_from_slice(&self.ctx);
        f[CONTEXT..CONTEXT + STEP].copy_from_slice(x);
        let end = CONTEXT + STEP;
        for i in 0..CONTEXT {
            f[end + i] = f[end - 2 - i];
        }
        self.ctx.copy_from_slice(&x[STEP - CONTEXT..]);
        // spectrum: 4 frames of 129 bands
        let mut spec = vec![0f32; BINS * 4];
        for t in 0..4 {
            let w = &f[t * 128..t * 128 + 256];
            for b in 0..BINS {
                let re = dot(&n.basis[b * 256..(b + 1) * 256], w);
                let im = dot(&n.basis[(b + BINS) * 256..(b + BINS + 1) * 256], w);
                spec[b * 4 + t] = (re * re + im * im).sqrt();
            }
        }
        let (mut y, mut len) = (spec, 4);
        for c in &n.enc {
            (y, len) = c.run(&y, len);
        }
        let v: Vec<f32> = (0..HIDDEN).map(|i| y[i * len]).collect();
        // memory of what was heard before
        let gate = |k: usize| dot(&n.ih[k * HIDDEN..(k + 1) * HIDDEN], &v) + n.bih[k] + dot(&n.hh[k * HIDDEN..(k + 1) * HIDDEN], &self.h) + n.bhh[k];
        let g: Vec<f32> = (0..4 * HIDDEN).map(gate).collect();
        let mut out = n.fb;
        for i in 0..HIDDEN {
            let (inp, forget, cell, o) = (sigmoid(g[i]), sigmoid(g[HIDDEN + i]), g[2 * HIDDEN + i].tanh(), sigmoid(g[3 * HIDDEN + i]));
            self.c[i] = forget * self.c[i] + inp * cell;
            self.h[i] = o * self.c[i].tanh();
            out += n.fw[i] * self.h[i].max(0.0);
        }
        sigmoid(out)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn silence_and_noise_are_not_speech() {
        let mut v = Vad::default();
        for _ in 0..40 {
            assert!(v.step(&[0.0; STEP]) < 0.2);
        }
        // steady noise and a hum
        let (mut seed, mut v) = (7u32, Vad::default());
        let mut worst = 0f32;
        for k in 0..90 {
            let x: Vec<f32> = (0..STEP)
                .map(|i| {
                    seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
                    let r = (seed >> 16) as f32 / 65_536.0 - 0.5;
                    0.02 * r + 0.02 * (((k * STEP + i) as f32) * 0.0196).sin()
                })
                .collect();
            worst = worst.max(v.step(&x));
        }
        assert!(worst < 0.5, "{worst}");
    }
}
