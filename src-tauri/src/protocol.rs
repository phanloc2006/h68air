use crate::constants::{
    key_id_by_pos, key_pos_by_id, MAX_DATA_LENGTH, PAYLOAD_LENGTH, REPORT_ID, REPORT_LENGTH,
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

pub type RgbColor = [u8; 3];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RgbZoneConfig {
    pub mode: u8,
    pub mix: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mix_value: Option<u8>,
    pub rgb: RgbColor,
    pub brightness: u8, // Keys: 0..20, Side: 0..4
    pub speed: u8,      // 0..4
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KeyActuationConfig {
    pub key_id: String,
    pub distance_mm: f64,
    pub global: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KeyRapidTriggerConfig {
    pub key_id: String,
    pub enabled: bool,
    pub press_mm: f64,
    pub release_mm: f64,
    pub global: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KeyDeadZoneConfig {
    pub key_id: String,
    pub top_mm: f64,
    pub bottom_mm: f64,
    pub enabled: bool,
    pub global: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceInfo {
    pub uuid_hex: String,
    pub fw_version: String,
    pub rt_precision_mm: f64,
    pub distance_precision_mm: f64,
    pub active_slot: u8,
    pub polling_rate: u32,
    pub battery_percent: u8,
    pub battery_status: u8,
    pub win_lock: bool,
    pub is_mac: bool,
    pub sleep_seconds: u16,
    pub hall_debounce: bool,
    pub auto_calibration: bool,
}

impl Default for DeviceInfo {
    fn default() -> Self {
        Self {
            uuid_hex: String::new(),
            fw_version: String::new(),
            rt_precision_mm: 0.005,
            distance_precision_mm: 0.005,
            active_slot: 0,
            polling_rate: 8000,
            battery_percent: 100,
            battery_status: 0,
            win_lock: false,
            is_mac: false,
            sleep_seconds: 120,
            hall_debounce: false,
            auto_calibration: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalibrationRangeRecord {
    pub key_id: String,
    pub max_adc: u16,
    pub min_adc: u16,
}

#[derive(Debug, Clone)]
pub struct DecodedReport {
    pub command: u8,
    pub zone: u8,
    pub data: Vec<u8>,
    pub raw: [u8; REPORT_LENGTH],
}

#[inline]
pub fn checksum(payload62: &[u8]) -> u8 {
    let mut sum: u32 = REPORT_ID as u32;
    for &b in payload62 {
        sum = sum.wrapping_add(b as u32);
    }
    ((0xFFu32.wrapping_sub(sum & 0xFF)) & 0xFF) as u8
}

pub fn build_report(
    command: u8,
    zone: u8,
    reserved: u8,
    total: u8,
    sequence: u8,
    data: &[u8],
) -> [u8; REPORT_LENGTH] {
    let mut buf = [0u8; REPORT_LENGTH];
    let len = data.len().min(MAX_DATA_LENGTH);
    buf[0] = REPORT_ID;
    buf[1] = command;
    buf[2] = zone;
    buf[3] = reserved;
    buf[4] = total;
    buf[5] = sequence;
    buf[6] = len as u8;
    buf[7..7 + len].copy_from_slice(&data[..len]);
    buf[63] = checksum(&buf[1..63]);
    buf
}

pub fn decode_report(input: &[u8]) -> Option<DecodedReport> {
    let mut raw = [0u8; REPORT_LENGTH];
    if input.len() == PAYLOAD_LENGTH {
        raw[0] = REPORT_ID;
        raw[1..64].copy_from_slice(input);
    } else if input.len() >= REPORT_LENGTH {
        raw.copy_from_slice(&input[..REPORT_LENGTH]);
    } else {
        return None;
    }
    if raw[0] != REPORT_ID {
        return None;
    }
    let command = raw[1];
    let zone = raw[2];
    let data_len = (raw[6] as usize).min(MAX_DATA_LENGTH);
    let effective_len = if command == 0x82 && data_len == 0 {
        match zone {
            0x01 => 6,
            0x02 => 2,
            0x03 => 26,
            0x04 => 56,
            0x06 => 1,
            0x08 => 1,
            0x09 => 18,
            _ => 0,
        }
    } else {
        data_len
    };
    Some(DecodedReport {
        command,
        zone,
        data: raw[7..7 + effective_len].to_vec(),
        raw,
    })
}

#[inline]
pub fn u16be(v: u16) -> [u8; 2] {
    [(v >> 8) as u8, (v & 0xFF) as u8]
}

#[inline]
pub fn u32be(v: u32) -> [u8; 4] {
    [
        ((v >> 24) & 0xFF) as u8,
        ((v >> 16) & 0xFF) as u8,
        ((v >> 8) & 0xFF) as u8,
        (v & 0xFF) as u8,
    ]
}

pub fn mm_to_units(mm: f64, precision_mm: f64) -> u16 {
    let p = if precision_mm > 0.0 { precision_mm } else { 0.01 };
    let units = ((mm * 1000.0).round() / (p * 1000.0).round()).round();
    units.clamp(0.0, 65535.0) as u16
}

pub fn units_to_mm(units: u16, precision_mm: f64) -> f64 {
    let p = if precision_mm > 0.0 { precision_mm } else { 0.01 };
    ((units as f64) * p * 1000.0).round() / 1000.0
}

// --- RGB Packet Builders ---
pub fn build_rgb_mode_packet(zone: u8, cfg: &RgbZoneConfig) -> [u8; REPORT_LENGTH] {
    let max_br = if zone == 6 { 4 } else { 20 };
    let br = cfg.brightness.min(max_br);
    let sp = cfg.speed.min(4);
    let mix_val = cfg.mix_value.unwrap_or(if cfg.mix { 7 } else { 0 });
    let mut pkt = build_report(
        0x04,
        zone,
        0,
        1,
        0,
        &[cfg.mode, mix_val, cfg.rgb[0], cfg.rgb[1], cfg.rgb[2], br, sp],
    );
    // Hardware quirk verified in OpenAula for HERO68 side lightbox MIX=7
    if zone == 6 && cfg.mix {
        pkt[6] = 4;
        pkt[63] = checksum(&pkt[1..63]);
    }
    pkt
}

pub fn build_per_key_packets(colors: &HashMap<String, RgbColor>) -> Vec<[u8; REPORT_LENGTH]> {
    let mut entries: Vec<(u8, RgbColor)> = colors
        .iter()
        .filter_map(|(id, &rgb)| key_pos_by_id(id).map(|pos| (pos, rgb)))
        .collect();
    entries.sort_by_key(|(pos, _)| *pos);
    let chunks: Vec<&[(u8, RgbColor)]> = entries.chunks(11).collect();
    let total = chunks.len() as u8;
    chunks
        .into_iter()
        .enumerate()
        .map(|(seq, grp)| {
            let mut data = Vec::with_capacity(grp.len() * 5);
            for &(pos, rgb) in grp {
                data.extend_from_slice(&u16be(pos as u16));
                data.extend_from_slice(&rgb);
            }
            build_report(0x06, 0, 0, total, seq as u8, &data)
        })
        .collect()
}

pub fn build_live_idle_packet() -> [u8; REPORT_LENGTH] {
    build_report(0x08, 2, 0, 1, 0, &[0, 0, 0])
}

// --- HE Magnetic Switch Builders ---
pub fn build_actuation_batches(
    configs: &[KeyActuationConfig],
    layer: u8,
    precision_mm: f64,
) -> Vec<[u8; REPORT_LENGTH]> {
    let valid: Vec<(u8, &KeyActuationConfig)> = configs
        .iter()
        .filter_map(|c| key_pos_by_id(&c.key_id).map(|pos| (pos, c)))
        .collect();
    valid
        .chunks(11)
        .map(|grp| {
            let mut data = Vec::with_capacity(grp.len() * 5);
            for &(pos, c) in grp {
                data.extend_from_slice(&u16be(pos as u16));
                data.extend_from_slice(&u16be(mm_to_units(c.distance_mm, precision_mm)));
                data.push(if c.global { 1 } else { 0 });
            }
            build_report(0x13, layer, 0, 1, 0, &data)
        })
        .collect()
}

pub fn build_rt_batches(
    configs: &[KeyRapidTriggerConfig],
    layer: u8,
    precision_mm: f64,
) -> Vec<[u8; REPORT_LENGTH]> {
    let valid: Vec<(u8, &KeyRapidTriggerConfig)> = configs
        .iter()
        .filter_map(|c| key_pos_by_id(&c.key_id).map(|pos| (pos, c)))
        .collect();
    valid
        .chunks(6)
        .map(|grp| {
            let mut data = Vec::with_capacity(grp.len() * 8);
            for &(pos, c) in grp {
                data.extend_from_slice(&u16be(pos as u16));
                data.push(if c.enabled { 1 } else { 0 });
                data.extend_from_slice(&u16be(mm_to_units(c.release_mm, precision_mm)));
                data.extend_from_slice(&u16be(mm_to_units(c.press_mm, precision_mm)));
                data.push(if c.global { 1 } else { 0 });
            }
            build_report(0x19, layer, 0, 1, 0, &data)
        })
        .collect()
}

pub fn build_deadzone_batches(
    configs: &[KeyDeadZoneConfig],
    layer: u8,
    precision_mm: f64,
) -> Vec<[u8; REPORT_LENGTH]> {
    let valid: Vec<(u8, &KeyDeadZoneConfig)> = configs
        .iter()
        .filter_map(|c| key_pos_by_id(&c.key_id).map(|pos| (pos, c)))
        .collect();
    valid
        .chunks(6)
        .map(|grp| {
            let mut data = Vec::with_capacity(grp.len() * 8);
            for &(pos, c) in grp {
                data.extend_from_slice(&u16be(pos as u16));
                data.extend_from_slice(&u16be(mm_to_units(c.top_mm, precision_mm)));
                data.extend_from_slice(&u16be(mm_to_units(c.bottom_mm, precision_mm)));
                data.push(if c.global { 1 } else { 0 });
                data.push(if c.enabled { 1 } else { 0 });
            }
            build_report(0x16, layer, 0, 1, 0, &data)
        })
        .collect()
}

pub fn build_socd_packet(layer: u8, key_a: &str, key_b: &str, mode: u8) -> Option<[u8; REPORT_LENGTH]> {
    let pa = key_pos_by_id(key_a)? as u16;
    let pb = key_pos_by_id(key_b)? as u16;
    let mut data = vec![2u8];
    data.extend_from_slice(&u16be(pa));
    data.extend_from_slice(&u16be(pb));
    data.push(mode);
    Some(build_report(0x12, layer, 4, 1, 0, &data))
}

pub fn build_mod_tap_packet(
    layer: u8,
    key_id: &str,
    tap_code: u32,
    hold_code: u32,
    delay_ms: u16,
) -> Option<[u8; REPORT_LENGTH]> {
    let pos = key_pos_by_id(key_id)? as u16;
    let mut data = Vec::with_capacity(12);
    data.extend_from_slice(&u16be(pos));
    data.extend_from_slice(&u32be(tap_code));
    data.extend_from_slice(&u32be(hold_code));
    data.extend_from_slice(&u16be(delay_ms));
    Some(build_report(0x12, layer, 2, 1, 0, &data))
}

pub fn build_toggle_packet(
    layer: u8,
    key_id: &str,
    keycode: u32,
    delay_ms: u16,
) -> Option<[u8; REPORT_LENGTH]> {
    let pos = key_pos_by_id(key_id)? as u16;
    let mut data = Vec::with_capacity(8);
    data.extend_from_slice(&u16be(pos));
    data.extend_from_slice(&u32be(keycode));
    data.extend_from_slice(&u16be(delay_ms));
    Some(build_report(0x12, layer, 1, 1, 0, &data))
}

pub fn build_delete_adv_packet(layer: u8, key_id: &str) -> Option<[u8; REPORT_LENGTH]> {
    let pos = key_pos_by_id(key_id)? as u16;
    let mut data = Vec::with_capacity(3);
    data.extend_from_slice(&u16be(pos));
    data.push(0);
    Some(build_report(0x12, layer, 0, 1, 0, &data))
}

pub fn build_remap_batches(layer: u8, mappings: &[(String, u32)]) -> Vec<[u8; REPORT_LENGTH]> {
    let valid: Vec<(u16, u32)> = mappings
        .iter()
        .filter_map(|(id, code)| key_pos_by_id(id).map(|p| (p as u16, *code)))
        .collect();
    valid
        .chunks(9)
        .map(|grp| {
            let mut data = Vec::with_capacity(grp.len() * 6);
            for &(pos, code) in grp {
                data.extend_from_slice(&u16be(pos));
                data.extend_from_slice(&u32be(code));
            }
            build_report(0x03, layer, 0, 1, 0, &data)
        })
        .collect()
}

pub fn build_slot_name_packet(slot: u8, name: &str) -> [u8; REPORT_LENGTH] {
    let bytes = name.as_bytes();
    let len = bytes.len().min(55);
    let mut data = [0u8; 56];
    data[0] = len as u8;
    data[1..1 + len].copy_from_slice(&bytes[..len]);
    build_report(0x1A, slot, 0, 1, 0, &data)
}

// --- Decoders ---
pub fn decode_rgb_colors(data: &[u8]) -> HashMap<String, RgbColor> {
    let mut out = HashMap::new();
    for chunk in data.chunks_exact(5) {
        let pos = ((chunk[0] as u16) << 8) | (chunk[1] as u16);
        if let Some(id) = key_id_by_pos(pos) {
            out.insert(id.to_string(), [chunk[2], chunk[3], chunk[4]]);
        }
    }
    out
}

pub fn decode_actuation_records(data: &[u8], precision_mm: f64) -> Vec<KeyActuationConfig> {
    let mut out = Vec::new();
    for chunk in data.chunks_exact(5) {
        let pos = ((chunk[0] as u16) << 8) | (chunk[1] as u16);
        if let Some(id) = key_id_by_pos(pos) {
            let units = ((chunk[2] as u16) << 8) | (chunk[3] as u16);
            out.push(KeyActuationConfig {
                key_id: id.to_string(),
                distance_mm: units_to_mm(units, precision_mm),
                global: chunk[4] != 0,
            });
        }
    }
    out
}

pub fn decode_rt_records(data: &[u8], precision_mm: f64) -> Vec<KeyRapidTriggerConfig> {
    let mut out = Vec::new();
    for chunk in data.chunks_exact(8) {
        let pos = ((chunk[0] as u16) << 8) | (chunk[1] as u16);
        if let Some(id) = key_id_by_pos(pos) {
            let release_u = ((chunk[3] as u16) << 8) | (chunk[4] as u16);
            let press_u = ((chunk[5] as u16) << 8) | (chunk[6] as u16);
            out.push(KeyRapidTriggerConfig {
                key_id: id.to_string(),
                enabled: chunk[2] != 0,
                release_mm: units_to_mm(release_u, precision_mm),
                press_mm: units_to_mm(press_u, precision_mm),
                global: chunk[7] != 0,
            });
        }
    }
    out
}

pub fn decode_deadzone_records(data: &[u8], precision_mm: f64) -> Vec<KeyDeadZoneConfig> {
    let mut out = Vec::new();
    for chunk in data.chunks_exact(8) {
        let pos = ((chunk[0] as u16) << 8) | (chunk[1] as u16);
        if let Some(id) = key_id_by_pos(pos) {
            let top_u = ((chunk[2] as u16) << 8) | (chunk[3] as u16);
            let bot_u = ((chunk[4] as u16) << 8) | (chunk[5] as u16);
            out.push(KeyDeadZoneConfig {
                key_id: id.to_string(),
                top_mm: units_to_mm(top_u, precision_mm),
                bottom_mm: units_to_mm(bot_u, precision_mm),
                global: chunk[6] != 0,
                enabled: chunk[7] != 0,
            });
        }
    }
    out
}
