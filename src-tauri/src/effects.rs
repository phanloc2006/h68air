use crate::constants::{HERO68_KEYS, KEY_COUNT};
use crate::protocol::RgbColor;
use std::f32::consts::PI;

const GRID_W: usize = 15;
const GRID_H: usize = 5;

const NAV_INDICES: [usize; 4] = [57, 43, 29, 14]; // PageDown, PageUp, Delete, Insert (bottom->top)
const R1_CARRIAGE: [usize; 14] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const DIGIT_ROW: [usize; 10] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const HEART_LEFT: [usize; 9] = [44, 45, 31, 17, 3, 4, 19, 34, 35];
const HEART_RIGHT: [usize; 9] = [36, 37, 22, 8, 9, 23, 38, 51, 55];
const KINTSUGI_PATH: [usize; 6] = [4, 19, 34, 35, 49, 61];
const PRISM_INDICES: [usize; 7] = [20, 21, 34, 35, 36, 48, 49];
const ZEN_STONES: [usize; 8] = [18, 19, 33, 34, 37, 38, 50, 51];

#[inline]
const fn hex(v: u32) -> RgbColor {
    [((v >> 16) & 0xFF) as u8, ((v >> 8) & 0xFF) as u8, (v & 0xFF) as u8]
}

#[inline]
fn clamp_u8(v: f32) -> u8 {
    v.round().clamp(0.0, 255.0) as u8
}

#[inline]
fn mix(a: RgbColor, b: RgbColor, t: f32) -> RgbColor {
    let u = t.clamp(0.0, 1.0);
    [
        clamp_u8(a[0] as f32 + (b[0] as f32 - a[0] as f32) * u),
        clamp_u8(a[1] as f32 + (b[1] as f32 - a[1] as f32) * u),
        clamp_u8(a[2] as f32 + (b[2] as f32 - a[2] as f32) * u),
    ]
}

#[inline]
fn scale_rgb(c: RgbColor, f: f32) -> RgbColor {
    [
        clamp_u8(c[0] as f32 * f),
        clamp_u8(c[1] as f32 * f),
        clamp_u8(c[2] as f32 * f),
    ]
}

#[inline]
fn hsv(h: f32, s: f32, v: f32) -> RgbColor {
    let hh = ((h % 360.0) + 360.0) % 360.0;
    let c = v * s;
    let x = c * (1.0 - (((hh / 60.0) % 2.0) - 1.0).abs());
    let m = v - c;
    let (r, g, b) = if hh < 60.0 {
        (c, x, 0.0)
    } else if hh < 120.0 {
        (x, c, 0.0)
    } else if hh < 180.0 {
        (0.0, c, x)
    } else if hh < 240.0 {
        (0.0, x, c)
    } else if hh < 300.0 {
        (x, 0.0, c)
    } else {
        (c, 0.0, x)
    };
    [
        clamp_u8((r + m) * 255.0),
        clamp_u8((g + m) * 255.0),
        clamp_u8((b + m) * 255.0),
    ]
}

#[inline]
fn hash01(n: f32) -> f32 {
    let x = (n * 127.1 + 311.7).sin() * 43758.5453;
    x - x.floor()
}

#[inline]
fn pos_mod(v: f32, m: f32) -> f32 {
    ((v % m) + m) % m
}

#[derive(Clone, Copy)]
struct KeyPulse {
    cx: f32,
    row: u8,
    birth: f32,
    left_side: bool,
}

pub struct Hero68EffectEngine {
    pulses: Vec<KeyPulse>,
    key_heat: [f32; KEY_COUNT],
    press_timestamps: Vec<f32>,
    elapsed: f32,
    carriage_pos: usize,
    enter_ding_at: f32,
    vs_divider: f32,
    life_grid: [u8; GRID_W * GRID_H],
    life_age: [u8; GRID_W * GRID_H],
    life_last_step: i32,
    snake_body: Vec<(usize, usize)>,
    snake_food: (usize, usize),
    snake_last_step: i32,
}

impl Default for Hero68EffectEngine {
    fn default() -> Self {
        let mut eng = Self {
            pulses: Vec::with_capacity(20),
            key_heat: [0.0; KEY_COUNT],
            press_timestamps: Vec::with_capacity(48),
            elapsed: 0.0,
            carriage_pos: 1,
            enter_ding_at: -10.0,
            vs_divider: 6.75,
            life_grid: [0; GRID_W * GRID_H],
            life_age: [0; GRID_W * GRID_H],
            life_last_step: -1,
            snake_body: Vec::with_capacity(12),
            snake_food: (11, 1),
            snake_last_step: -1,
        };
        eng.reset_automata();
        eng
    }
}

impl Hero68EffectEngine {
    fn reset_automata(&mut self) {
        self.life_grid = [0; GRID_W * GRID_H];
        self.life_age = [0; GRID_W * GRID_H];
        for (gx, gy) in [
            (2, 0), (3, 1), (1, 2), (2, 2), (3, 2),
            (9, 1), (10, 1), (11, 1), (7, 3), (8, 3), (8, 4),
        ] {
            self.life_grid[gy * GRID_W + gx] = 1;
            self.life_age[gy * GRID_W + gx] = 1;
        }
        self.life_last_step = -1;

        self.snake_body.clear();
        self.snake_body.extend_from_slice(&[(5, 2), (4, 2), (3, 2), (2, 2), (1, 2)]);
        self.snake_food = (11, 1);
        self.snake_last_step = -1;
    }

    pub fn reset(&mut self) {
        self.pulses.clear();
        self.key_heat = [0.0; KEY_COUNT];
        self.press_timestamps.clear();
        self.elapsed = 0.0;
        self.carriage_pos = 1;
        self.enter_ding_at = -10.0;
        self.vs_divider = 6.75;
        self.reset_automata();
    }

    pub fn trigger_key(&mut self, key_idx: usize) {
        if key_idx >= KEY_COUNT {
            return;
        }
        let k = HERO68_KEYS[key_idx];
        let cx = k.x + k.w * 0.5;
        let left_side = cx < 6.75;
        self.pulses.push(KeyPulse {
            cx,
            row: k.row,
            birth: self.elapsed,
            left_side,
        });
        if self.pulses.len() > 16 {
            self.pulses.remove(0);
        }

        self.key_heat[key_idx] = (self.key_heat[key_idx] + 0.45).min(1.0);
        self.press_timestamps.push(self.elapsed);
        if self.press_timestamps.len() > 40 {
            self.press_timestamps.remove(0);
        }

        // Typewriter carriage (Enter = idx 42)
        if key_idx == 42 {
            self.carriage_pos = 0;
            self.enter_ding_at = self.elapsed;
        } else {
            self.carriage_pos = (self.carriage_pos + 1) % R1_CARRIAGE.len();
        }

        // Fighting VS tug-of-war
        self.vs_divider = (self.vs_divider + if left_side { 0.55 } else { -0.55 }).clamp(2.5, 12.5);
    }

    fn step_life(&mut self, step_idx: i32) {
        if step_idx <= self.life_last_step {
            return;
        }
        let steps = (step_idx - self.life_last_step).min(4);
        for s in 0..steps {
            let mut next = [0u8; GRID_W * GRID_H];
            let mut alive_count = 0usize;
            for y in 0..GRID_H {
                for x in 0..GRID_W {
                    let mut nb = 0u8;
                    for dy in -1i32..=1 {
                        for dx in -1i32..=1 {
                            if dx == 0 && dy == 0 {
                                continue;
                            }
                            let nx = (x as i32 + dx + GRID_W as i32) as usize % GRID_W;
                            let ny = (y as i32 + dy + GRID_H as i32) as usize % GRID_H;
                            nb += self.life_grid[ny * GRID_W + nx];
                        }
                    }
                    let idx = y * GRID_W + x;
                    let cur = self.life_grid[idx] != 0;
                    let alive = if cur { nb == 2 || nb == 3 } else { nb == 3 };
                    next[idx] = u8::from(alive);
                    self.life_age[idx] = if alive { (self.life_age[idx] + 1).min(10) } else { 0 };
                    if alive {
                        alive_count += 1;
                    }
                }
            }
            self.life_grid = next;
            if alive_count < 5 || (step_idx + s) % 24 == 0 {
                let ox = (hash01((step_idx + s) as f32 * 3.1) * 8.0) as usize + 1;
                for (dx, dy) in [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)] {
                    let idx = dy * GRID_W + ((ox + dx) % GRID_W);
                    self.life_grid[idx] = 1;
                    self.life_age[idx] = 1;
                }
            }
        }
        self.life_last_step = step_idx;
    }

    fn step_snake(&mut self, step_idx: i32) {
        if step_idx <= self.snake_last_step {
            return;
        }
        let steps = (step_idx - self.snake_last_step).min(3);
        for s in 0..steps {
            let (hx, hy) = self.snake_body[0];
            let (fx, fy) = self.snake_food;
            let dirs: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
            let mut best = ((hx + 1) % GRID_W, hy);
            let mut best_dist = i32::MAX;
            let body_len = self.snake_body.len().saturating_sub(1);
            for (dx, dy) in dirs {
                let nx = (hx as i32 + dx + GRID_W as i32) as usize % GRID_W;
                let ny = (hy as i32 + dy + GRID_H as i32) as usize % GRID_H;
                if self.snake_body[..body_len].contains(&(nx, ny)) {
                    continue;
                }
                let dist = (nx as i32 - fx as i32).abs() + (ny as i32 - fy as i32).abs();
                if dist < best_dist {
                    best_dist = dist;
                    best = (nx, ny);
                }
            }
            self.snake_body.insert(0, best);
            if best == (fx, fy) {
                if self.snake_body.len() > 9 {
                    self.snake_body.pop();
                }
                let seed = (step_idx * 13 + s * 7) as f32;
                self.snake_food = (
                    (hash01(seed) * GRID_W as f32) as usize % GRID_W,
                    (hash01(seed + 1.7) * GRID_H as f32) as usize % GRID_H,
                );
            } else {
                self.snake_body.pop();
            }
        }
        self.snake_last_step = step_idx;
    }

    pub fn render_frame(&mut self, id: &str, ts: f32, brightness: f32) -> [RgbColor; KEY_COUNT] {
        let dt = (ts - self.elapsed).clamp(0.0, 0.2);
        self.elapsed = ts;
        let br = brightness.clamp(0.0, 1.0);
        let mut out = [[0u8; 3]; KEY_COUNT];

        if br <= 0.001 {
            return out;
        }

        if dt > 0.0 {
            for h in &mut self.key_heat {
                if *h > 0.0 {
                    *h = (*h - dt * 0.42).max(0.0);
                }
            }
            self.pulses.retain(|p| ts - p.birth < 2.2);
            self.press_timestamps.retain(|&pt| ts - pt < 3.0);
            self.vs_divider += (6.75 - self.vs_divider) * (dt * 0.28).min(1.0);
        }

        if id == "conway_game_of_life" {
            self.step_life((ts / 0.35).floor() as i32);
        } else if id == "snake_classic_lcd" {
            self.step_snake((ts / 0.16).floor() as i32);
        }

        let mut eq_avg = 0.0f32;
        if id == "arcade_pixel_equalizer" {
            for col in 0..14 {
                eq_avg += (ts * 3.8 + col as f32 * 0.9).sin() * 0.5 + 0.5;
            }
            eq_avg /= 14.0;
        }

        let balls: [(f32, f32); 3] = if id == "pinball_multiball" {
            [0, 1, 2].map(|b| {
                let bf = b as f32;
                let bx = (pos_mod(ts * (4.8 + bf * 1.3) + bf * 5.1, 28.0) - 14.0).abs();
                let by = (pos_mod(ts * (2.6 + bf * 0.8) + bf * 2.3, 8.0) - 4.0).abs();
                (bx, by)
            })
        } else {
            [(0.0, 0.0); 3]
        };

        let any_heat = self.key_heat.iter().any(|&h| h > 0.01);
        let white: RgbColor = [255, 255, 255];

        for i in 0..KEY_COUNT {
            let k = HERO68_KEYS[i];
            let cx = k.x + k.w * 0.5;
            let row_f = k.row as f32;
            let gx = (cx.floor() as usize).min(GRID_W - 1);
            let nx = cx / 16.0;
            let ny = row_f / 4.0;
            let is_nav = NAV_INDICES.contains(&i);
            let mut c: RgbColor;

            match id {
                // ==================== A. CYBERPUNK, GLITCH & NEON ====================
                "cyberpunk_megacity" => {
                    if i == 61 {
                        c = hex(0x7A2BFF);
                    } else if is_nav {
                        c = if (ts * 5.2 + row_f * 1.6).sin() > 0.0 { hex(0xFF2D95) } else { hex(0x00E5FF) };
                    } else {
                        let dir = if k.row % 2 == 0 { 1.0 } else { -1.0 };
                        let p = pos_mod(nx * 2.2 - dir * ts * 0.7, 1.0);
                        c = if p < 0.5 {
                            mix(hex(0x0A1AFF), hex(0x00E5FF), p * 2.0)
                        } else {
                            mix(hex(0x00E5FF), hex(0xFF2D95), (p - 0.5) * 2.0)
                        };
                    }
                }
                "quantum_glitch_matrix" => {
                    let step = (ts * 5.0).floor() as i32;
                    let tear = ((step * 3 + k.row as i32 * 5).rem_euclid(3)) - 1;
                    let pick = (step * 7 + k.row as i32 * 3 + ((cx + tear as f32).max(0.0) / 3.0) as i32).rem_euclid(4) as usize;
                    let flash_row = step % 20 == 0 && k.row as i32 == (step / 20).rem_euclid(5);
                    let pal = [hex(0xFF00FF), hex(0x9B30FF), hex(0x00E5FF), hex(0x280A44)];
                    c = if flash_row { white } else { pal[pick] };
                }
                "cyber_scanner" => {
                    let x1 = ((ts * (PI * 2.0 / 2.7)).sin() * 0.5 + 0.5) * 16.0;
                    let x2 = ((ts * (PI * 2.0 / 2.7) + PI).sin() * 0.5 + 0.5) * 16.0;
                    let d1 = (-((cx - x1) * 0.9).powi(2)).exp();
                    let d2 = (-((cx - x2) * 0.9).powi(2)).exp();
                    if d1 > 0.55 && d2 > 0.55 {
                        c = white;
                    } else {
                        c = mix(mix(hex(0x0A2A33), hex(0x00E5FF), d1), hex(0xFF2D95), d2);
                    }
                }
                "cyberpunk_neon_wave" => {
                    let w = (nx * 5.0 + ny * 3.0 - ts * 1.6).sin() * (nx * 3.0 - ny * 4.0 + ts * 1.2).cos();
                    let p = w * 0.5 + 0.5;
                    c = if p < 0.5 {
                        mix(hex(0x7A2BFF), hex(0x00E5FF), p * 2.0)
                    } else {
                        mix(hex(0x00E5FF), hex(0xFF2D95), (p - 0.5) * 2.0)
                    };
                }
                "matrix_overdrive" => {
                    let col = cx.round() as i32;
                    let col_speed = 1.4 + ((col * 37).rem_euclid(10)) as f32 * 0.16;
                    let val = ts * col_speed + col as f32 * 1.7;
                    let cycle = (val / 7.0).floor();
                    let head = pos_mod(val, 7.0);
                    let dist = head - row_f;
                    let is_err = hash01(col as f32 * 17.0 + cycle * 23.0) < 0.06;
                    if (0.0..0.8).contains(&dist) {
                        c = if is_err { hex(0xFF2A4D) } else { hex(0xE8FFE8) };
                    } else if (0.8..3.8).contains(&dist) {
                        c = mix(if is_err { hex(0xFF2A4D) } else { hex(0x00FF66) }, hex(0x002B0F), (dist - 0.8) / 3.0);
                    } else {
                        c = hex(0x002B0F);
                    }
                }
                "matrix_amber_rain" => {
                    let col = cx.round();
                    let col_speed = 0.55 + pos_mod(col * 1.618_034, 1.0) * 0.65;
                    let head = pos_mod(ts * col_speed + col * 2.1, 9.5);
                    let dist = head - row_f;
                    if (0.0..0.75).contains(&dist) {
                        c = hex(0xFFE5A3);
                    } else if (0.75..5.8).contains(&dist) {
                        c = mix(hex(0xFFB000), hex(0x1F1100), (dist - 0.75) / 5.05);
                    } else {
                        c = hex(0x1F1100);
                    }
                }
                "tokyo_drift_lights" => {
                    if pos_mod(ts, 6.0) > 5.55 {
                        c = hex(0xFF1A1A);
                    } else {
                        let dir = if k.row % 2 == 0 { 1.0 } else { -1.0 };
                        let p = pos_mod(nx - dir * ts * 1.15 + row_f * 0.27, 1.0);
                        c = if p < 0.14 { hex(0xF2F8FF) } else if p < 0.32 { hex(0xFF1A1A) } else { hex(0x2A2A2A) };
                    }
                }
                "vhs_tracking_noise" => {
                    let track_cyc = pos_mod(ts, 4.5);
                    let bar_row = if track_cyc < 1.1 { 4.0 - (track_cyc / 1.1) * 4.5 } else { -10.0 };
                    if (row_f - bar_row).abs() < 0.65 {
                        let ch = ((cx.floor() as i32 + (ts * 18.0).floor() as i32).rem_euclid(4)) as usize;
                        c = [hex(0xCFCFCF), hex(0xFF2A2A), hex(0x2AFF5A), hex(0x2A6BFF)][ch];
                    } else if hash01((ts * 10.0).floor() * 19.0 + i as f32 * 7.0) > 0.94 {
                        c = [hex(0xFF2A2A), hex(0x2AFF5A), hex(0x2A6BFF)][i % 3];
                    } else {
                        c = hex(0x0E0E14);
                    }
                }

                // ==================== B. VŨ TRỤ, THIÊN VĂN & HỐ ĐEN ====================
                "starfield_twinkle" => {
                    let bg = hex(0x0B0B2A);
                    let far_s = ((ts * 1.1 + i as f32 * 5.7).sin() - 0.68).max(0.0) / 0.32;
                    let near_s = (((ts * 3.1 + i as f32 * 11.3).sin() * (ts * 1.7 + i as f32 * 2.9).sin()) - 0.72).max(0.0) / 0.28;
                    c = mix(bg, hex(0x6EA8FF), far_s * 0.85);
                    if near_s > 0.0 {
                        c = mix(c, white, near_s);
                    }
                    if i == 61 {
                        c = mix(c, hex(0x2B3E80), 0.35);
                    }
                }
                "hyperspace_hyperdrive" => {
                    let cyc = pos_mod(ts, 4.4);
                    let d = (cx - 6.75).abs() / 8.25;
                    if cyc > 4.0 {
                        c = mix(hex(0x00B4FF), white, 1.0 - (cyc - 4.0) / 0.4);
                    } else {
                        let accel = 1.0 + cyc * 1.4;
                        let wave = (d * 6.5 - ts * 2.6 * accel).sin().max(0.0).powi(4);
                        c = if is_nav {
                            mix(hex(0x0A2A8A), white, wave * 0.5)
                        } else {
                            mix(hex(0x0A2A8A), mix(hex(0x00B4FF), white, d), wave)
                        };
                    }
                }
                "void_galaxy_black_hole" => {
                    let dx = cx - 7.0;
                    let dy = (row_f - 3.0) * 1.65;
                    let r = dx.hypot(dy);
                    if r < 1.15 {
                        c = [4, 4, 12];
                    } else if r < 1.85 {
                        c = hex(0xFFE5B4);
                    } else {
                        let ang = dy.atan2(dx) + r * 0.7 - ts * 1.5;
                        let p = (ang * 2.0).sin() * 0.5 + 0.5;
                        c = if p < 0.5 {
                            mix(hex(0x2B4BFF), hex(0x7A2BFF), p * 2.0)
                        } else {
                            mix(hex(0x7A2BFF), hex(0x00E5FF), (p - 0.5) * 2.0)
                        };
                    }
                }
                "blood_moon_eclipse" => {
                    if k.row <= 2 {
                        let disc_x = (pos_mod(ts * 0.18, 1.4) - 0.2) * 16.0;
                        let moon_d = (cx - 7.5).abs();
                        let disc_d = (cx - disc_x).abs();
                        if disc_d < 2.2 {
                            c = hex(0x1A0000);
                        } else if disc_d < 3.1 && moon_d < 4.5 {
                            c = hex(0xFF9B54);
                        } else {
                            c = mix(hex(0x8B0000), hex(0xFF5A3C), (1.0 - moon_d / 6.0).max(0.0));
                        }
                    } else {
                        c = hex(0x3D0000);
                    }
                }
                "solar_flare_prominence" => {
                    let dr = ((cx - 14.0) / 5.5).hypot((row_f - 2.0) / 3.0);
                    let core = (-dr * dr * 1.5).exp();
                    let arc = (ny * 5.0 + ts * 2.2 - nx * 2.2).sin().max(0.0);
                    c = if core > 0.52 {
                        mix(hex(0xFF8A00), hex(0xFFF2A0), (core - 0.52) / 0.48)
                    } else {
                        mix(hex(0xFF1A00), hex(0xFF8A00), arc)
                    };
                }
                "meteor_shower_sky" => {
                    let bg = hex(0x0B2E6B);
                    let tail = hex(0x00B4FF);
                    let mut hit = 0.0f32;
                    for m in 0..3 {
                        let mf = m as f32;
                        let p = pos_mod(ts * (0.68 + mf * 0.17) + mf * 0.37, 1.5);
                        let d = p - (nx + ny) * 0.5;
                        if (0.0..0.24).contains(&d) {
                            hit = hit.max(1.0 - d / 0.24);
                        }
                    }
                    c = if hit > 0.72 {
                        mix(tail, white, (hit - 0.72) / 0.28)
                    } else {
                        mix(bg, tail, hit)
                    };
                }
                "halleys_twin_comet" => {
                    let bg = hex(0x090F2E);
                    let cycle = (ts * 0.22).floor() as i32;
                    let prog = pos_mod(ts * 0.22, 1.0);
                    let rev = cycle % 2 == 1;
                    let head_x = if rev { 16.0 - prog * 20.0 } else { -2.0 + prog * 20.0 };
                    let head_y = prog * 5.0;
                    let dx = if rev { cx - head_x } else { head_x - cx };
                    let dy = head_y - row_f;
                    if (cx - head_x).hypot((row_f - head_y) * 1.3) < 1.2 {
                        c = white;
                    } else if (0.0..9.5).contains(&dx) && (dy - dx * 0.25).abs() < 1.15 {
                        let u = dx / 9.5;
                        c = if u < 0.45 {
                            mix(hex(0x00E5FF), hex(0x9D4EDD), u / 0.45)
                        } else {
                            mix(hex(0x9D4EDD), bg, (u - 0.45) / 0.55)
                        };
                    } else {
                        c = bg;
                    }
                }
                "supernova_cosmic_burst" => {
                    let cyc = pos_mod(ts, 4.5);
                    if cyc > 2.5 {
                        c = hex(0x0C061C);
                    } else {
                        let d = ((cx - 6.75) / 8.0).hypot((row_f - 2.0) / 3.0);
                        let delta = d - (cyc / 2.5) * 1.45;
                        if delta.abs() < 0.22 {
                            c = hex(0xFFE066);
                        } else if delta < 0.0 && delta > -0.55 {
                            c = mix(hex(0xFF8A3D), hex(0x6A00FF), -delta / 0.55);
                        } else {
                            c = hex(0x1A0836);
                        }
                    }
                }

                // ==================== C. ĐẠI DƯƠNG, LỬA & NGUYÊN TỐ ====================
                "thunderstorm_lightning" => {
                    let bg = hex(0x1A1A5E);
                    let cyc = (ts * 0.85).floor() as i32;
                    let win = pos_mod(ts * 0.85, 1.0);
                    let base_col = 2.0 + (cyc * 5).rem_euclid(11) as f32;
                    let zig = base_col + (if k.row % 2 == 0 { 1.0 } else { -1.0 }) * (if cyc % 2 == 0 { 0.8 } else { -0.8 });
                    let is_bolt = (cx - zig).abs() < 1.1 || (k.row >= 2 && (cx - (zig + 2.2)).abs() < 0.9);
                    let dbl = win < 0.08 || (win > 0.13 && win < 0.20);
                    c = if is_bolt && dbl {
                        white
                    } else if (0.20..0.36).contains(&win) {
                        mix(bg, hex(0xB8D4FF), 0.45 * (1.0 - (win - 0.20) / 0.16))
                    } else {
                        bg
                    };
                }
                "toxic_biohazard" => {
                    let bg = hex(0x0B3A00);
                    let wob = (ts * 2.5 + row_f * 1.4).sin() * 0.6;
                    let bub = ((ny + ts * 0.55) * 6.0 + (cx + wob) * 1.2).sin() * 0.5 + 0.5;
                    c = if k.row == 0 && bub > 0.65 {
                        hex(0xCCFF00)
                    } else if bub > 0.72 {
                        mix(hex(0x39FF14), hex(0xCCFF00), (bub - 0.72) / 0.28)
                    } else {
                        mix(bg, hex(0x39FF14), bub * 0.7)
                    };
                }
                "volcanic_magma_fire" => {
                    let rise = ((ny + ts * 0.55) * 5.0 + (nx * 6.0 + ts).sin()).sin() * 0.5 + 0.5;
                    let spark = k.row <= 1 && hash01((ts * 4.0).floor() * 31.0 + i as f32) > 0.94;
                    let heat = ((1.0 - ny * 0.55) * rise + if k.row == 4 { 0.35 } else { 0.0 }).min(1.0);
                    c = if spark {
                        hex(0xFFD21F)
                    } else if heat > 0.66 {
                        mix(hex(0xFF6A00), hex(0xFFD21F), (heat - 0.66) / 0.34)
                    } else {
                        mix(hex(0xB81C00), hex(0xFF6A00), heat / 0.66)
                    };
                }
                "deep_ocean_abyss" => {
                    let base = mix(hex(0x0090C8), hex(0x003A70), ny);
                    let bio = ((ny * 4.0 + ts * 0.7 + cx * 1.1).sin() - 0.65).max(0.0) / 0.35;
                    let caust = if k.row <= 1 {
                        ((cx * 1.6 + ts * 2.1 + row_f).sin() - 0.65).max(0.0) * 0.55
                    } else {
                        0.0
                    };
                    c = mix(mix(base, hex(0x00E5FF), bio), white, caust);
                }
                "golden_hour_tide" => {
                    if k.row == 0 {
                        c = hex(0xFF9F68);
                    } else if k.row == 1 {
                        c = hex(0xF48498);
                    } else {
                        let tide_r = 4.2 - ((ts * (PI * 2.0 / 6.0)).sin() * 0.5 + 0.5) * 2.1;
                        let d = row_f - tide_r;
                        c = if d.abs() < 0.55 {
                            hex(0xCAF0F8)
                        } else if d > 0.0 {
                            hex(0x0077B6)
                        } else {
                            mix(hex(0xF48498), hex(0x0077B6), 0.45)
                        };
                    }
                }
                "bioluminescent_reef_tide" => {
                    let bg = hex(0x020B18);
                    let wave_x = 17.0 - pos_mod(ts * 4.2, 20.0);
                    let d = cx - wave_x;
                    if wave_x < 2.2 && cx < 2.8 {
                        let sp = if hash01((ts * 12.0).floor() * 13.0 + i as f32) > 0.45 { 1.0 } else { 0.3 };
                        c = mix(bg, hex(0x00F5D4), sp);
                    } else if (0.0..4.5).contains(&d) {
                        c = if d < 1.5 {
                            mix(hex(0x00F5D4), hex(0x5A189A), d / 1.5)
                        } else {
                            mix(hex(0x5A189A), bg, (d - 1.5) / 3.0)
                        };
                    } else {
                        c = bg;
                    }
                }
                "coral_daylight_aquarium" => {
                    c = mix(hex(0x00B4D8), hex(0x0096C7), ny);
                    let bub_y = 4.0 - pos_mod(ts * 1.4, 4.6);
                    if (cx - 6.8).abs() < 1.1 && (row_f - bub_y).abs() < 0.55 {
                        c = white;
                    } else {
                        let fishes = [
                            ((pos_mod(ts * 2.2, 30.0) - 15.0).abs(), 1u8, hex(0xFF6D00)),
                            ((pos_mod(ts * 1.7 + 9.0, 30.0) - 15.0).abs(), 2u8, hex(0xFFD60A)),
                            ((pos_mod(ts * 2.6 + 19.0, 30.0) - 15.0).abs(), 3u8, hex(0xC77DFF)),
                        ];
                        for (fx, frow, fcol) in fishes {
                            if k.row == frow && (cx - fx).abs() < 1.15 {
                                c = fcol;
                                break;
                            }
                        }
                    }
                }

                // ==================== D. BỐN MÙA, BẦU TRỜI & MỘNG MƠ ====================
                "sakura_blossom_drift" => {
                    let bg = hex(0x4A2A6A);
                    let gust = if pos_mod(ts, 8.0) < 1.5 { 2.1 } else { 1.0 };
                    let diag = pos_mod(nx * 2.0 + ny * 1.4 + ts * 0.42 * gust + row_f * 0.22, 1.0);
                    let p = (-((diag - 0.5) * 5.0).powi(2)).exp();
                    c = mix(bg, mix(hex(0xFF6FA8), hex(0xFFB3D1), p), p);
                }
                "enchanted_fireflies" => {
                    let bg = hex(0x0B3A12);
                    let w = (ts * 1.2 + cx * 0.9).sin() * (ts * 0.95 + row_f * 1.8).cos();
                    let p = (w - 0.35).max(0.0) / 0.65;
                    c = mix(bg, if i % 2 == 0 { hex(0xE8FF5A) } else { hex(0x9DFF3C) }, p);
                }
                "aurora_borealis" => {
                    let p = (nx * 4.5 + ts * 0.65 + ny * 0.8).sin() * 0.5 + 0.5;
                    let boost = (1.0 - ny * 0.55).max(0.35);
                    let col = if p < 0.5 {
                        mix(hex(0x00FF9C), hex(0x00C2B8), p * 2.0)
                    } else {
                        mix(hex(0x00C2B8), hex(0x7A52FF), (p - 0.5) * 2.0)
                    };
                    c = scale_rgb(col, boost);
                }
                "komorebi_sunlight" => {
                    let bg = mix(hex(0x2D6A4F), hex(0x52B788), (nx * 3.0 + ny * 2.0).sin() * 0.5 + 0.5);
                    let sun = (nx * 3.5 - ny * 1.8 + (ts * 0.55).sin() * 1.8).sin() * (nx * 2.0 + ts * 0.35).cos();
                    let p = (sun - 0.25).max(0.0) / 0.75;
                    c = mix(bg, if p > 0.6 { hex(0xFFF3B0) } else { hex(0xFFE066) }, p * 0.85);
                }
                "autumn_maple_gust" => {
                    let bg = hex(0x2B1B12);
                    let wind = ts * 0.55 + (ts * 0.4).sin() * 0.6;
                    let wave = pos_mod(nx * 1.8 - wind + ny * 0.55, 1.0);
                    let leaf = (-((wave - 0.5) * 4.5).powi(2)).exp();
                    let col = [hex(0xB22222), hex(0xE85D04), hex(0xFAA307)][i % 3];
                    c = mix(bg, col, leaf);
                }
                "arctic_iceberg_crack" => {
                    if k.row == 4 {
                        c = hex(0x1D3557);
                    } else {
                        let bg = mix(hex(0xE0F4F8), hex(0xA8DADC), ny);
                        let prog = (ts * 0.55).sin() * 0.5 + 0.5;
                        let dfc = ((cx - 6.75) / 8.0).hypot((row_f - 3.2) / 3.5);
                        let crack = ((cx - 6.75).abs() - (3.5 - row_f) * 2.1).abs() < 1.05 && dfc < prog * 1.15;
                        c = if crack { hex(0x00F5FF) } else { bg };
                    }
                }
                "soap_bubble_iridescence" => {
                    let base = hex(0xDCEEFB);
                    let p1 = (nx * 3.2 + ts * 0.35 + ny * 1.5).sin() * 0.5 + 0.5;
                    let p2 = (nx * 2.4 - ts * 0.28 + ny * 2.8).cos() * 0.5 + 0.5;
                    let ra = mix(hex(0xFFD6E0), hex(0xB8F2E6), p1);
                    let rb = mix(hex(0xDEC9FF), hex(0xFFF3B0), p2);
                    c = mix(base, mix(ra, rb, 0.5), 0.72);
                }

                // ==================== E. NGHỆ THUẬT Á ĐÔNG, DI SẢN & VĂN HÓA ====================
                "kintsugi_porcelain_crack" => {
                    let porcelain = hex(0xEDE6DA);
                    if let Some(pos_idx) = KINTSUGI_PATH.iter().position(|&k_i| k_i == i) {
                        let cyc = pos_mod(ts * 0.35, 2.4);
                        if cyc < 1.2 {
                            let reach = (cyc / 1.2) * (KINTSUGI_PATH.len() as f32 + 0.5);
                            c = if (pos_idx as f32) <= reach {
                                mix(hex(0xD4AF37), hex(0xFFE699), (1.0 - (reach - pos_idx as f32).abs()).max(0.0))
                            } else {
                                porcelain
                            };
                        } else {
                            c = mix(porcelain, hex(0xD4AF37), 1.0 - (cyc - 1.2) / 1.2);
                        }
                    } else {
                        c = porcelain;
                    }
                }
                "sumi_e_ink_wash" => {
                    if i == 0 || i == 42 {
                        c = hex(0xC83E37);
                    } else {
                        let paper = hex(0xE8E2D5);
                        let mut ink = 0.0f32;
                        let auto_age = pos_mod(ts, 3.2);
                        let auto_step = (ts / 3.2).floor() as i32;
                        let auto_x = 3.0 + (auto_step * 5).rem_euclid(10) as f32;
                        let auto_y = (auto_step * 2).rem_euclid(4) as f32;
                        let ad = (cx - auto_x).hypot((row_f - auto_y) * 1.4);
                        if ad < auto_age * 2.2 {
                            ink = ink.max((1.0 - auto_age / 3.2) * (1.0 - ad / 4.2).max(0.0));
                        }
                        for p in &self.pulses {
                            let age = ts - p.birth;
                            let pd = (cx - p.cx).hypot((row_f - p.row as f32) * 1.4);
                            if pd < age * 3.5 + 1.0 {
                                ink = ink.max((1.0 - age / 2.2) * (1.0 - pd / 4.5).max(0.0));
                            }
                        }
                        c = if ink > 0.55 {
                            mix(hex(0x3A4350), hex(0x1B2028), (ink - 0.55) / 0.45)
                        } else {
                            mix(paper, hex(0x3A4350), ink / 0.55)
                        };
                    }
                }
                "hoi_an_lantern_river" => {
                    let river = hex(0x0B162C);
                    let lcols = [hex(0xFFB703), hex(0xE63946), hex(0xFB8500), hex(0xFF70A6)];
                    c = river;
                    for l in 0..4 {
                        let lx = 17.0 - pos_mod(ts * 0.85 + l as f32 * 4.5, 18.0);
                        let ly = 1 + (l % 3) as u8;
                        if k.row == ly && (cx - lx).abs() < 1.2 {
                            c = lcols[l];
                            break;
                        }
                        if k.row == 4 && (cx - lx).abs() < 1.5 {
                            let shimmer = 0.28 + 0.16 * (ts * 4.0 + l as f32).sin();
                            c = mix(river, lcols[l], shimmer);
                        }
                    }
                }
                "dragon_dance_ribbon" => {
                    let bg = hex(0x1C0909);
                    let head_t = ts * 2.4;
                    let ping_pong = (pos_mod(head_t, 28.0) - 14.0).abs() + 1.0;
                    let turning = ping_pong < 2.2 || ping_pong > 13.8;
                    c = bg;
                    for seg in 0..10 {
                        let st = head_t - seg as f32 * 0.35;
                        let sx = (pos_mod(st, 28.0) - 14.0).abs() + 1.0;
                        let sy = 1.6 + (st * 0.9).sin() * 1.3;
                        if (cx - sx).hypot((row_f - sy) * 1.2) < 1.0 {
                            c = if seg == 0 { hex(0xFFE066) } else if seg < 7 { hex(0xD90429) } else { hex(0xF77F00) };
                            break;
                        }
                    }
                    if turning && (cx - ping_pong).hypot(row_f - 1.5) < 2.4 && hash01((ts * 12.0).floor() + i as f32) > 0.5 {
                        c = hex(0xFFE066);
                    }
                }
                "stained_glass_cathedral" => {
                    let panes = [hex(0x9B111E), hex(0x0F52BA), hex(0xE6A817), hex(0x006B3C), hex(0x5D3A9B)];
                    let p_idx = ((cx / 16.0) * 5.0).floor().clamp(0.0, 4.0) as usize;
                    let is_seam = ((cx / 16.0) * 5.0 - ((cx / 16.0) * 5.0).round()).abs() < 0.08;
                    let sun_prog = pos_mod(ts * 0.22, 1.4) - 0.2;
                    let beam = (-(((nx * 0.75 + ny * 0.25) - sun_prog) * 5.0).powi(2)).exp();
                    c = if is_seam {
                        [10, 10, 14]
                    } else {
                        mix(scale_rgb(panes[p_idx], 0.45), mix(panes[p_idx], hex(0xFFF4D2), 0.45), beam)
                    };
                }
                "midnight_lotus_rain" => {
                    let pond = hex(0x062121);
                    c = pond;
                    if matches!(i, 18 | 19 | 37 | 38) {
                        c = mix(pond, hex(0x2A9D8F), 0.45);
                    } else if matches!(i, 34 | 39) {
                        c = mix(pond, hex(0xF4A2B8), 0.35 + 0.25 * (ts * 0.8).sin());
                    }
                    for r in 0..2 {
                        let v = ts * 0.65 + r as f32 * 0.5;
                        let age = pos_mod(v, 1.2);
                        let cyc = (v / 1.2).floor();
                        let rx = 2.0 + hash01(cyc * 13.0 + r as f32 * 5.0) * 12.0;
                        let ry = hash01(cyc * 19.0 + r as f32 * 9.0) * 4.0;
                        let d = (cx - rx).hypot((row_f - ry) * 1.4);
                        let r1 = (-((d - age * 5.2) * 2.2).powi(2)).exp();
                        let r2 = (-((d - (age - 0.22).max(0.0) * 5.2) * 2.2).powi(2)).exp() * 0.55;
                        c = mix(c, hex(0xB8F2E6), r1.max(r2) * (1.0 - age / 1.2));
                    }
                }

                // ==================== F. NHỊP TIM, SINH HỌC & QUANG PHỔ ====================
                "love_heartbeat" => {
                    let d = ((cx - 6.75) / 8.0).hypot((row_f - 2.0) / 3.0);
                    let cyc = pos_mod(ts * 1.2, 1.5);
                    let b1 = (-((cyc - 0.16 - d * 0.22) * 11.0).powi(2)).exp() * 0.72;
                    let b2 = (-((cyc - 0.44 - d * 0.22) * 10.0).powi(2)).exp();
                    let b = (b1 + b2).min(1.0);
                    c = mix(hex(0xFF2D95), if b > 0.72 { white } else { hex(0xFF8AC0) }, b);
                }
                "cyber_ecg_monitor" => {
                    let bg = hex(0x05131A);
                    let scan_x = pos_mod(ts * 5.5, 18.0) - 1.0;
                    let trail = scan_x - cx;
                    let qrs = if cx > 5.8 && cx < 7.8 { if cx < 6.8 { 1 } else { 3 } } else { 2 };
                    if (0.0..6.5).contains(&trail) && k.row == qrs {
                        let is_peak = (cx - 6.75).abs() < 1.0 && trail < 1.5;
                        c = if is_peak { white } else { mix(bg, hex(0x00FFAA), 1.0 - trail / 6.5) };
                    } else {
                        c = bg;
                    }
                }
                "shift_to_heart" => {
                    let bg = hex(0x1A0A1A);
                    let tot_len = (HEART_LEFT.len() + HEART_RIGHT.len()) as f32;
                    let phase = pos_mod(ts * 5.2, tot_len + 5.0);
                    let li = HEART_LEFT.iter().position(|&k_i| k_i == i);
                    let ri = HEART_RIGHT.iter().position(|&k_i| k_i == i);
                    if phase >= tot_len {
                        c = if li.is_some() || ri.is_some() { hex(0xFF2D95) } else { bg };
                    } else if let Some(idx) = li {
                        c = if phase >= idx as f32 {
                            if (phase - idx as f32).abs() < 1.4 { hex(0xFF69B4) } else { hex(0xFF2D95) }
                        } else { bg };
                    } else if let Some(idx) = ri {
                        let r_step = phase - HEART_LEFT.len() as f32;
                        c = if r_step >= idx as f32 {
                            if (r_step - idx as f32).abs() < 1.4 { hex(0xFF69B4) } else { hex(0xFF2D95) }
                        } else { bg };
                    } else {
                        c = bg;
                    }
                }
                "dna_neon_helix" => {
                    let y1 = 2.0 + (nx * PI * 2.0 + ts * 1.8).sin() * 1.8;
                    let y2 = 2.0 - (nx * PI * 2.0 + ts * 1.8).sin() * 1.8;
                    let d1 = (-((row_f - y1) * 1.4).powi(2)).exp();
                    let d2 = (-((row_f - y2) * 1.4).powi(2)).exp();
                    c = if d1 > 0.55 && d2 > 0.55 {
                        white
                    } else if d1 >= d2 {
                        mix([8, 12, 24], hex(0x00E5FF), d1)
                    } else {
                        mix([8, 12, 24], hex(0xFF1493), d2)
                    };
                }
                "phoenix_feather_rebirth" => {
                    let dc = (cx - 6.875).abs() / 8.5;
                    let wing_y = 4.0 - dc * 3.8 + (ts * 2.5 - dc * 2.0).sin() * 0.45;
                    let d = (-((row_f - wing_y) * 1.2).powi(2)).exp();
                    c = if k.row == 4 && dc < 0.3 {
                        hex(0xFF3B00)
                    } else {
                        mix(hex(0x2B0A00), mix(hex(0xFF3B00), hex(0xFFB300), d), d)
                    };
                }
                "submarine_sonar_radar" => {
                    let ang = (((row_f - 2.0) * 1.5).atan2(cx - 6.75) + PI) / (PI * 2.0);
                    let sweep = pos_mod(ts * 0.35, 1.0);
                    let diff = pos_mod(sweep - ang, 1.0);
                    c = if diff < 0.55 {
                        mix(hex(0x00FF7F), hex(0x002B1A), diff / 0.55)
                    } else {
                        hex(0x002B1A)
                    };
                    if matches!(i, 18 | 39) && diff < 0.25 && (diff * 28.0).sin() > 0.0 {
                        c = hex(0xFF9F1C);
                    }
                }

                // ==================== G. RETRO ANALOG, CƠ KHÍ & QUANG HỌC ====================
                "synthwave_80s_sunset" => {
                    let persp = (pos_mod(ny + ts * 0.45, 0.6) / 0.6).powf(1.8);
                    c = if persp < 0.14 && k.row >= 2 {
                        hex(0x00E5FF)
                    } else if k.row == 0 {
                        hex(0x7A00FF)
                    } else if k.row <= 2 {
                        hex(0xFF3CAC)
                    } else {
                        hex(0xFFB300)
                    };
                }
                "prism_rainbow" => {
                    c = hsv(nx * 240.0 + ny * 120.0 - ts * 90.0, 1.0, 1.0);
                }
                "rgb_chroma_plasma" => {
                    let r = ((cx - 6.75) / 16.0).hypot((row_f - 2.0) / 4.0);
                    let v = (nx * 6.0 + ts).sin() + (ny * 6.0 - ts * 1.2).sin() + (r * 9.0 + ts * 1.5).sin();
                    c = hsv(v * 60.0 + ts * 45.0, 1.0, 1.0);
                }
                "nixie_tube_counter" => {
                    let bg = hex(0x140B06);
                    if let Some(d_idx) = DIGIT_ROW.iter().position(|&k_i| k_i == i) {
                        let cur = pos_mod(ts, 10.0);
                        let delta = pos_mod(cur - d_idx as f32, 10.0);
                        c = if delta < 0.9 {
                            mix(hex(0xFFD8A8), hex(0xFF6B00), delta / 0.9)
                        } else if delta < 2.4 {
                            mix(hex(0xFF6B00), bg, (delta - 0.9) / 1.5)
                        } else {
                            bg
                        };
                    } else if i == 42 || i == 13 {
                        c = hex(0x4A2511);
                    } else {
                        c = bg;
                    }
                }
                "oscilloscope_lissajous" => {
                    c = hex(0x03120D);
                    for seg in 0..10 {
                        let lt = ts * 2.2 - seg as f32 * 0.08;
                        let lx = 6.75 + (lt * 3.0).sin() * 6.2;
                        let ly = 2.0 + (lt * 2.0).sin() * 1.85;
                        if (cx - lx).hypot((row_f - ly) * 1.3) < 0.95 {
                            c = if seg == 0 {
                                hex(0x39FF9C)
                            } else {
                                mix(hex(0x39FF9C), hex(0x0B6E4F), seg as f32 / 9.0)
                            };
                            break;
                        }
                    }
                }
                "noir_film_projector" => {
                    let fl = 0.85 + 0.15 * ((ts * 24.0).floor() * 3.7).sin();
                    let scratch_col = ((ts * 1.8).floor() as i32).rem_euclid(15) as f32;
                    let is_scratch = (cx - scratch_col).abs() < 0.55 && hash01((ts * 6.0).floor()) > 0.65;
                    let dust = hash01((ts * 16.0).floor() * 29.0 + i as f32) > 0.985;
                    c = if dust || is_scratch {
                        hex(0xFFF8E7)
                    } else {
                        scale_rgb(mix(hex(0x1C1814), hex(0xB8A890), 0.3 + 0.25 * (1.0 - ny)), fl)
                    };
                }
                "prism_refraction_beam" => {
                    if PRISM_INDICES.contains(&i) {
                        c = [190, 215, 255];
                    } else if cx < 5.5 {
                        c = if (row_f - 1.5).abs() < 0.6 { white } else { [10, 12, 16] };
                    } else {
                        let sway = (ts * 0.7).sin() * 0.55;
                        let spec = [hex(0xFF3B30), hex(0xFF9500), hex(0xFFCC00), hex(0x34C759), hex(0x007AFF)];
                        let band = (row_f + sway).round().clamp(0.0, 4.0) as usize;
                        c = spec[band];
                    }
                }

                // ==================== H. ARCADE, GAME CỔ ĐIỂN & TỰ ĐỘNG TẾ BÀO ====================
                "arcade_pixel_equalizer" => {
                    if let Some(nav_idx) = NAV_INDICES.iter().position(|&k_i| k_i == i) {
                        let lv = (eq_avg * 4.0).round() as usize;
                        c = if nav_idx < lv {
                            if nav_idx >= 3 { hex(0xFF3B3B) } else if nav_idx >= 2 { hex(0xFFD21F) } else { hex(0x22E03A) }
                        } else {
                            [10, 12, 16]
                        };
                    } else {
                        let col = (cx.floor() as usize).min(13);
                        let level = 1.0 + ((ts * 3.8 + col as f32 * 0.9).sin() * 0.5 + 0.5) * 4.0;
                        let rfb = (4 - k.row) as f32;
                        c = if rfb > level {
                            [10, 12, 16]
                        } else if rfb <= 1.0 {
                            hex(0x22E03A)
                        } else if rfb <= 2.0 {
                            hex(0xFFD21F)
                        } else {
                            hex(0xFF3B3B)
                        };
                    }
                }
                "pinball_multiball" => {
                    let bg = [12, 10, 22];
                    if let Some(nav_idx) = NAV_INDICES.iter().position(|&k_i| k_i == i) {
                        let sc = ((ts * 1.4).floor() as usize) % 5;
                        c = if nav_idx < sc { hex(0xFFD60A) } else { bg };
                    } else if matches!(i, 44 | 60 | 55 | 64) {
                        c = hex(0x00E5FF);
                    } else {
                        c = bg;
                        for (bx, by) in balls {
                            let d = (cx - bx).hypot((row_f - by) * 1.25);
                            if d < 0.95 {
                                c = white;
                                break;
                            }
                            if d < 1.8 {
                                c = [hex(0xFF2A85), hex(0x00E5FF), hex(0xFFD60A)][i % 3];
                            }
                        }
                    }
                }
                "tetris_line_clear" => {
                    let bg = [10, 12, 18];
                    let cols = [hex(0x00F0F0), hex(0xF0F000), hex(0xA000F0), hex(0x00F000), hex(0xF00000)];
                    let cyc = pos_mod(ts, 5.0);
                    if cyc > 4.2 && k.row >= 3 {
                        c = if ((cyc * 12.0).floor() as i32) % 2 == 0 { white } else { bg };
                    } else if k.row == 4 && cx < cyc * 4.2 {
                        c = cols[(cx / 3.0).floor() as usize % cols.len()];
                    } else {
                        let p_idx = ((ts / 1.4).floor() as usize) % 4;
                        let px = 2.0 + p_idx as f32 * 3.0;
                        let py = (pos_mod(ts, 1.4) / 1.4) * 4.0;
                        let in_p = ((cx - px).abs() < 1.2 && (row_f - py).abs() < 0.7)
                            || ((cx - px).abs() < 0.6 && (row_f - (py - 1.0)).abs() < 0.6);
                        c = if in_p { cols[p_idx] } else { bg };
                    }
                }
                "snake_classic_lcd" => {
                    let bg = hex(0x0E2410);
                    if (gx, k.row as usize) == self.snake_food {
                        c = if (ts * 10.0).sin() > 0.0 { hex(0xFF3B3B) } else { bg };
                    } else if self.snake_body.contains(&(gx, k.row as usize)) {
                        c = hex(0x9EF01A);
                    } else {
                        c = bg;
                    }
                }
                "conway_game_of_life" => {
                    let idx = k.row as usize * GRID_W + gx;
                    if self.life_grid[idx] == 1 {
                        let age = (self.life_age[idx].saturating_sub(1)) as f32 / 5.0;
                        c = mix(hex(0x06D6A0), hex(0x7209B7), age.min(1.0));
                    } else {
                        c = hex(0x080B14);
                    }
                }

                // ==================== I. TƯƠNG TÁC GÕ PHÍM, RAPID TRIGGER (HE) & ZEN ====================
                "ripple_touch" => {
                    let bg = hex(0x001040);
                    let mut energy = 0.0f32;
                    let mut hits = 0u8;
                    for p in &self.pulses {
                        let age = ts - p.birth;
                        if age > 1.7 {
                            continue;
                        }
                        let d = (cx - p.cx).hypot((row_f - p.row as f32) * 1.4);
                        let ring = (-((d - age * 7.5) * 1.15).powi(2)).exp() * (1.0 - age / 1.7);
                        if ring > 0.32 {
                            hits += 1;
                        }
                        energy = energy.max(ring);
                    }
                    if self.pulses.is_empty() {
                        let d0 = (cx - 6.75).hypot((row_f - 2.0) * 1.4);
                        energy = (-((d0 - pos_mod(ts * 4.0, 9.0)) * 1.1).powi(2)).exp() * 0.85;
                    }
                    c = if hits >= 2 {
                        mix(hex(0x00B4FF), hex(0xDDFBFF), 0.85)
                    } else {
                        mix(bg, hex(0x00B4FF), energy)
                    };
                }
                "neon_breath" => {
                    let p = (ts * (PI * 2.0 / 3.8)).sin() * 0.5 + 0.5;
                    c = mix(hex(0xA100FF), hex(0x00F0FF), p);
                }
                "rapid_trigger_thermal" => {
                    let bg = hex(0x0D1117);
                    if let Some(nav_idx) = NAV_INDICES.iter().position(|&k_i| k_i == i) {
                        let apm_lv = (((self.press_timestamps.len() as f32 / 10.0) * 4.0).ceil() as usize).min(4);
                        c = if nav_idx < apm_lv {
                            if nav_idx >= 3 { hex(0xFF3B00) } else if nav_idx >= 2 { hex(0xFFD60A) } else { hex(0x00F5D4) }
                        } else { bg };
                    } else {
                        let mut h = self.key_heat[i];
                        if !any_heat && matches!(i, 17 | 31 | 32 | 33) {
                            h = (ts * 2.5 + i as f32).sin() * 0.5 + 0.5;
                        }
                        c = if h <= 0.02 {
                            bg
                        } else if h < 0.5 {
                            mix(hex(0x00F5D4), hex(0xFFD60A), h * 2.0)
                        } else {
                            mix(hex(0xFFD60A), hex(0xFF3B00), (h - 0.5) * 2.0)
                        };
                    }
                }
                "typewriter_stamp" => {
                    let bg = hex(0x1A140F);
                    if ts - self.enter_ding_at < 0.45 && is_nav {
                        c = hex(0xFFB74D);
                    } else if R1_CARRIAGE[self.carriage_pos] == i {
                        c = hex(0xFFB74D);
                    } else {
                        let h = self.key_heat[i];
                        c = if h > 0.02 { mix(hex(0xFFB74D), hex(0xFFF3D6), h) } else { bg };
                    }
                }
                "domino_chain_reaction" => {
                    let bg = hex(0x18121E);
                    let mut glow = 0.0f32;
                    for p in &self.pulses {
                        if p.row != k.row {
                            continue;
                        }
                        let delay = (cx - p.cx).abs() * 0.045;
                        let age = ts - p.birth;
                        if age >= delay && age < delay + 0.65 {
                            glow = glow.max(1.0 - (age - delay) / 0.65);
                        }
                    }
                    if self.pulses.is_empty() && k.row == 2 {
                        let wx = pos_mod(ts * 6.5, 16.0);
                        glow = (-((cx - wx) * 0.85).powi(2)).exp();
                    }
                    c = if glow > 0.5 {
                        mix(hex(0xFF6B00), hex(0xFFD166), (glow - 0.5) * 2.0)
                    } else {
                        mix(bg, hex(0xFF6B00), glow * 2.0)
                    };
                }
                "dual_side_fighting_vs" => {
                    let ice = hex(0x00B4D8);
                    let fire = hex(0xFF4500);
                    if (cx - self.vs_divider).abs() < 0.85 {
                        c = white;
                    } else {
                        c = if cx < self.vs_divider { scale_rgb(ice, 0.55) } else { scale_rgb(fire, 0.55) };
                        for p in &self.pulses {
                            let age = ts - p.birth;
                            if age > 0.8 || p.row != k.row {
                                continue;
                            }
                            let bx = if p.left_side { p.cx + age * 14.0 } else { p.cx - age * 14.0 };
                            if (cx - bx).abs() < 1.1 {
                                c = white;
                                break;
                            }
                        }
                    }
                }
                "candlelight_cozy_study" => {
                    let bg = hex(0x2A170B);
                    let sway = 6.75 + (ts * 2.1).sin() * 0.45;
                    let flick = 0.82 + 0.18 * (ts * 7.3).sin() * (ts * 4.1).cos();
                    let d = ((cx - sway) / 4.2).hypot((row_f - 2.0) / 2.2);
                    let total = ((-d * d * 1.1).exp() * flick + self.key_heat[i] * 0.55).min(1.0);
                    c = if total > 0.65 {
                        mix(hex(0xFFB74D), hex(0xFFE0B2), (total - 0.65) / 0.35)
                    } else {
                        mix(bg, hex(0xFFB74D), total / 0.65)
                    };
                }
                "japanese_zen_sand" => {
                    if ZEN_STONES.contains(&i) {
                        c = hex(0x4A5D4E);
                    } else {
                        let d1 = (cx - 4.0).hypot((row_f - 1.5) * 1.3);
                        let d2 = (cx - 8.2).hypot((row_f - 2.5) * 1.3);
                        let rip = (d1.min(d2) * 2.6 - ts * 0.45).sin() * 0.5 + 0.5;
                        c = mix(hex(0x7F7970), hex(0xC9C2B6), rip);
                    }
                }
                "breathing_pomodoro" => {
                    let cyc = pos_mod(ts, 1800.0);
                    if cyc < 1500.0 {
                        if let Some(nav_idx) = NAV_INDICES.iter().position(|&k_i| k_i == i) {
                            let done = ((cyc / 1500.0) * 4.0).floor() as usize + 1;
                            c = if nav_idx < done { hex(0x52B788) } else { hex(0x0E1A2B) };
                        } else {
                            c = scale_rgb(hex(0x0E1A2B), (0.75 + 0.25 * (ts * 0.6).sin()) * 1.4);
                        }
                    } else {
                        let b = pos_mod(cyc, 19.0);
                        let lv = if b < 4.0 { b / 4.0 } else if b < 11.0 { 1.0 } else { (1.0 - (b - 11.0) / 8.0).max(0.12) };
                        c = scale_rgb(hex(0x52B788), lv);
                    }
                }
                "bpm_metronome_sync" => {
                    let bg = hex(0x0B1020);
                    let bf = ts * 2.0;
                    let b_idx = (bf.floor() as usize) % 4;
                    let flash = (-(bf.fract() * 7.5)).exp();
                    if let Some(nav_idx) = NAV_INDICES.iter().position(|&k_i| k_i == i) {
                        c = if nav_idx == b_idx {
                            if b_idx == 0 { hex(0xFFE066) } else { hex(0x1D4ED8) }
                        } else { bg };
                    } else if b_idx == 0 && (k.row == 1 || k.row == 2) {
                        c = mix(bg, if flash > 0.55 { white } else { hex(0xFFE066) }, flash);
                    } else {
                        c = mix(bg, if b_idx == 0 { hex(0xFFE066) } else { hex(0x1D4ED8) }, flash * 0.8);
                    }
                }
                _ => {
                    c = [34, 197, 94];
                }
            }

            out[i] = scale_rgb(c, br);
        }

        out
    }
}
