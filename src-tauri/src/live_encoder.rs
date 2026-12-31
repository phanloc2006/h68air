use crate::constants::{HERO68_KEYS, KEY_COUNT, REPORT_LENGTH};
use crate::protocol::{build_report, RgbColor};
use std::collections::HashMap;

const MAX_GROUPS: usize = 32;

#[derive(Clone)]
pub struct EncodedLiveFrame {
    pub quantized: [RgbColor; KEY_COUNT],
    pub packets: Vec<[u8; REPORT_LENGTH]>,
    pub body: Vec<u8>,
    pub group_count: u8,
}

#[derive(Default)]
pub struct LiveFrameEncoder {
    previous_assignments: Option<[i16; KEY_COUNT]>,
    last_input: Option<[RgbColor; KEY_COUNT]>,
    last_encoded: Option<EncodedLiveFrame>,
}

struct ColorGroup {
    color: [f64; 3],
    members: Vec<usize>,
    black: bool,
    prior: i16,
}

#[inline]
fn sq_dist(a: &[f64; 3], b: &[f64; 3]) -> f64 {
    let dr = a[0] - b[0];
    let dg = a[1] - b[1];
    let db = a[2] - b[2];
    dr * dr + dg * dg + db * db
}

impl LiveFrameEncoder {
    pub fn reset(&mut self) {
        self.previous_assignments = None;
        self.last_input = None;
        self.last_encoded = None;
    }

    /// Concatenated OpenAula-spec CMD 0x08 (zone 1) encoder:
    /// <= 32 color groups, <= 196 bytes, <= 4 sequential 56-byte packets, zero Flash wear.
    pub fn prepare(&mut self, frame: &[RgbColor; KEY_COUNT]) -> EncodedLiveFrame {
        if let (Some(prev_in), Some(prev_enc)) = (&self.last_input, &self.last_encoded) {
            if prev_in == frame {
                return prev_enc.clone();
            }
        }

        let mut unique_idx: HashMap<RgbColor, usize> = HashMap::with_capacity(KEY_COUNT);
        let mut groups: Vec<ColorGroup> = Vec::with_capacity(KEY_COUNT);

        for (i, &c) in frame.iter().enumerate() {
            let prior = self.previous_assignments.map_or(-1, |a| a[i]);
            if let Some(&g_idx) = unique_idx.get(&c) {
                let g = &mut groups[g_idx];
                g.members.push(i);
                if g.prior != prior {
                    g.prior = -1;
                }
            } else {
                let g_idx = groups.len();
                unique_idx.insert(c, g_idx);
                groups.push(ColorGroup {
                    color: [c[0] as f64, c[1] as f64, c[2] as f64],
                    members: vec![i],
                    black: c[0] == 0 && c[1] == 0 && c[2] == 0,
                    prior,
                });
            }
        }

        let count = groups.len();
        let mut active = vec![true; count];

        if count > MAX_GROUPS {
            let mut costs = vec![f64::INFINITY; count * count];
            let pair_cost = |gs: &[ColorGroup], i: usize, j: usize| -> f64 {
                let a = &gs[i];
                let b = &gs[j];
                if a.black || b.black {
                    return f64::INFINITY;
                }
                let na = a.members.len() as f64;
                let nb = b.members.len() as f64;
                let mut val = sq_dist(&a.color, &b.color) * na * nb / (na + nb);
                if a.prior >= 0 && a.prior == b.prior {
                    val *= 0.6;
                }
                val
            };

            for i in 0..count {
                for j in (i + 1)..count {
                    costs[i * count + j] = pair_cost(&groups, i, j);
                }
            }

            let mut remaining = count;
            while remaining > MAX_GROUPS {
                let mut left = 0usize;
                let mut right = 1usize;
                let mut best = f64::INFINITY;
                for i in 0..count {
                    if !active[i] {
                        continue;
                    }
                    let row = i * count;
                    for j in (i + 1)..count {
                        if !active[j] {
                            continue;
                        }
                        let v = costs[row + j];
                        if v < best {
                            best = v;
                            left = i;
                            right = j;
                        }
                    }
                }
                if !best.is_finite() {
                    break;
                }

                let nb = groups[right].members.len();
                let b_color = groups[right].color;
                let b_prior = groups[right].prior;
                let b_members = std::mem::take(&mut groups[right].members);

                let a = &mut groups[left];
                let na = a.members.len();
                let tot = (na + nb) as f64;
                a.color = [
                    (a.color[0] * na as f64 + b_color[0] * nb as f64) / tot,
                    (a.color[1] * na as f64 + b_color[1] * nb as f64) / tot,
                    (a.color[2] * na as f64 + b_color[2] * nb as f64) / tot,
                ];
                if a.prior != b_prior && nb > na {
                    a.prior = b_prior;
                }
                a.members.extend(b_members);
                active[right] = false;
                remaining -= 1;

                for i in 0..count {
                    if active[i] && i != left {
                        let lo = i.min(left);
                        let hi = i.max(left);
                        costs[lo * count + hi] = pair_cost(&groups, lo, hi);
                    }
                }
            }
        }

        let mut assignments = [0i16; KEY_COUNT];
        let mut quantized = [[0u8; 3]; KEY_COUNT];
        let mut body = Vec::with_capacity(200);
        let mut group_count = 0u8;

        for (i, g) in groups.into_iter().enumerate() {
            if !active[i] {
                continue;
            }
            let g_idx = group_count as i16;
            group_count += 1;
            let rgb: RgbColor = [
                g.color[0].round().clamp(0.0, 255.0) as u8,
                g.color[1].round().clamp(0.0, 255.0) as u8,
                g.color[2].round().clamp(0.0, 255.0) as u8,
            ];
            body.push(rgb[0]);
            body.push(rgb[1]);
            body.push(rgb[2]);
            body.push(g.members.len() as u8);
            for key_idx in g.members {
                assignments[key_idx] = g_idx;
                quantized[key_idx] = rgb;
                body.push(HERO68_KEYS[key_idx].pos);
            }
        }

        let parts: Vec<&[u8]> = body.chunks(56).collect();
        let total = parts.len() as u8;
        let packets: Vec<[u8; REPORT_LENGTH]> = parts
            .into_iter()
            .enumerate()
            .map(|(seq, chunk)| build_report(0x08, 1, 0, total, seq as u8, chunk))
            .collect();

        let encoded = EncodedLiveFrame {
            quantized,
            packets,
            body,
            group_count,
        };
        self.previous_assignments = Some(assignments);
        self.last_input = Some(*frame);
        self.last_encoded = Some(encoded.clone());
        encoded
    }
}
