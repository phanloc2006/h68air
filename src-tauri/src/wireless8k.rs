use crate::constants::{REPORT_ID, REPORT_LENGTH};
use crate::protocol::{decode_report, DecodedReport};
use hidapi::HidDevice;
use std::time::{Duration, Instant};

pub const W8K_REPORT_LEN: usize = 20;
const W8K_MAGIC: u8 = 0x66;
const W8K_MAX_CHUNK: usize = 14;
const W8K_LIVE_CHUNK: usize = 12;
const W8K_ACK_WAIT_MS: u64 = 120;
const W8K_MAX_RETRIES: usize = 6;

#[derive(Debug, Default)]
pub struct Wireless8KState {
    pub tx_sync: u8,
    pub last_rx_sync: Option<u8>,
    rx_buf: Vec<u8>,
    rx_expected: u8,
    rx_received: u8,
}

#[derive(Debug)]
struct ParsedW8KFrame {
    raw20: [u8; W8K_REPORT_LEN],
    total: u8,
    current: u8,
    sync: u8,
    len: usize,
}

#[inline]
fn low_sum(bytes: &[u8]) -> u8 {
    bytes.iter().fold(0u8, |acc, &b| acc.wrapping_add(b))
}

/// Builds a 20-byte KBWirelessTransportV3 (`0x66`) frame for 8K Wireless Receiver (`372E:106C`).
/// Layout: [0x09, 0x66, total|(sync2<<5), current|(sync1<<6), len|(sync0<<7), payload<=14, sum, 0..0]
pub fn build_w8k_frame(total: u8, current: u8, payload: &[u8], sync: u8) -> [u8; W8K_REPORT_LEN] {
    let mut f = [0u8; W8K_REPORT_LEN];
    let len = payload.len().min(W8K_MAX_CHUNK);
    f[0] = REPORT_ID;
    f[1] = W8K_MAGIC;
    f[2] = (total & 0x7F) | ((sync & 4) << 5);
    f[3] = (current & 0x7F) | ((sync & 2) << 6);
    f[4] = (len as u8 & 0x7F) | ((sync & 1) << 7);
    f[5..5 + len].copy_from_slice(&payload[..len]);
    f[5 + len] = low_sum(&f[1..5 + len]);
    f
}

/// Builds the 20-byte ACK frame matching a received `0x66` data frame (same header & sync bits, length = 0).
pub fn build_w8k_ack(raw20: &[u8; W8K_REPORT_LEN]) -> [u8; W8K_REPORT_LEN] {
    let mut ack = [0u8; W8K_REPORT_LEN];
    ack[0] = REPORT_ID;
    ack[1] = raw20[1];
    ack[2] = raw20[2];
    ack[3] = raw20[3];
    ack[4] = raw20[4] & 0x80;
    ack[5] = low_sum(&ack[1..5]);
    ack
}

fn parse_w8k_frame(input: &[u8]) -> Option<ParsedW8KFrame> {
    let mut raw20 = [0u8; W8K_REPORT_LEN];
    if input.len() >= 6 && input[0] == REPORT_ID && input[1] == W8K_MAGIC {
        let take = input.len().min(W8K_REPORT_LEN);
        raw20[..take].copy_from_slice(&input[..take]);
    } else if input.len() >= 5 && input[0] == W8K_MAGIC {
        raw20[0] = REPORT_ID;
        let take = input.len().min(W8K_REPORT_LEN - 1);
        raw20[1..1 + take].copy_from_slice(&input[..take]);
    } else {
        return None;
    }

    let len = (raw20[4] & 0x7F) as usize;
    if len > W8K_MAX_CHUNK || 5 + len >= W8K_REPORT_LEN {
        return None;
    }
    if raw20[5 + len] != low_sum(&raw20[1..5 + len]) {
        return None;
    }

    let total = raw20[2] & 0x7F;
    let current = raw20[3] & 0x7F;
    let sync = ((raw20[2] >> 5) & 4) | ((raw20[3] >> 6) & 2) | ((raw20[4] >> 7) & 1);
    Some(ParsedW8KFrame {
        raw20,
        total,
        current,
        sync,
        len,
    })
}

/// Builds a direct 20-byte CMD 0x08 Live RGB packet for 8K Wireless Receiver (`372E:106C`).
/// Layout: [0x09, 0x08, zone, 0x00, total, idx, len, ...chunk(<=12B), crc]
pub fn build_w8k_live_packet(zone: u8, total: u8, seq: u8, chunk: &[u8]) -> [u8; W8K_REPORT_LEN] {
    let mut f = [0u8; W8K_REPORT_LEN];
    let len = chunk.len().min(W8K_LIVE_CHUNK);
    f[0] = REPORT_ID;
    f[1] = 0x08;
    f[2] = zone;
    f[3] = 0x00;
    f[4] = total;
    f[5] = seq;
    f[6] = len as u8;
    f[7..7 + len].copy_from_slice(&chunk[..len]);
    let sum: u32 = f[0..19].iter().map(|&b| b as u32).sum();
    f[19] = ((0xFFu32.wrapping_sub(sum & 0xFF)) & 0xFF) as u8;
    f
}

pub fn build_w8k_live_packets(body: &[u8]) -> Vec<[u8; W8K_REPORT_LEN]> {
    if body.is_empty() {
        return Vec::new();
    }
    let parts: Vec<&[u8]> = body.chunks(W8K_LIVE_CHUNK).collect();
    let total = parts.len() as u8;
    parts
        .into_iter()
        .enumerate()
        .map(|(idx, chunk)| build_w8k_live_packet(1, total, idx as u8, chunk))
        .collect()
}

pub fn build_w8k_live_idle_packet() -> [u8; W8K_REPORT_LEN] {
    build_w8k_live_packet(2, 1, 0, &[0, 0, 0])
}

pub enum W8KEvent {
    Decoded(DecodedReport),
    BatteryBubble(u8, u8), // (percent, flags)
}

impl Wireless8KState {
    pub fn reset(&mut self) {
        self.tx_sync = 0;
        self.last_rx_sync = None;
        self.rx_buf.clear();
        self.rx_expected = 0;
        self.rx_received = 0;
    }

    fn ingest_data_frame(&mut self, dev: &HidDevice, frame: &ParsedW8KFrame) -> Result<Option<W8KEvent>, String> {
        // Always ACK incoming payload frames immediately so the 8K dongle never retransmits 10x
        let ack = build_w8k_ack(&frame.raw20);
        dev.write(&ack).map_err(|e| e.to_string())?;

        if self.last_rx_sync == Some(frame.sync) {
            return Ok(None);
        }
        self.last_rx_sync = Some(frame.sync);

        if frame.current <= 1 {
            self.rx_buf.clear();
            self.rx_expected = frame.total;
            self.rx_received = 0;
        }
        if frame.current == self.rx_received + 1 {
            self.rx_buf.extend_from_slice(&frame.raw20[5..5 + frame.len]);
            self.rx_received += 1;
        }

        if self.rx_expected > 0 && self.rx_received == self.rx_expected {
            let assembled = std::mem::take(&mut self.rx_buf);
            self.rx_expected = 0;
            self.rx_received = 0;

            // Async battery notice: FE 05 <level> <flags> (or 09 FE 05 <level> <flags>)
            if assembled.len() >= 4 && assembled[0] == 0xFE && assembled[1] == 0x05 {
                return Ok(Some(W8KEvent::BatteryBubble(assembled[2], assembled[3])));
            }
            if assembled.len() >= 5 && assembled[0] == REPORT_ID && assembled[1] == 0xFE && assembled[2] == 0x05 {
                return Ok(Some(W8KEvent::BatteryBubble(assembled[3], assembled[4])));
            }

            let mut raw64 = [0u8; REPORT_LENGTH];
            if assembled.first() == Some(&REPORT_ID) {
                let take = assembled.len().min(REPORT_LENGTH);
                raw64[..take].copy_from_slice(&assembled[..take]);
            } else {
                raw64[0] = REPORT_ID;
                let take = assembled.len().min(REPORT_LENGTH - 1);
                raw64[1..1 + take].copy_from_slice(&assembled[..take]);
            }
            if let Some(dec) = decode_report(&raw64) {
                return Ok(Some(W8KEvent::Decoded(dec)));
            }
        }
        Ok(None)
    }

    /// Drains any pending frames from the 8K dongle (ACKing payload frames to avoid FIFO overflow).
    pub fn drain_and_ack(&mut self, dev: &HidDevice, max_frames: usize) -> Option<(u8, u8)> {
        let mut buf = [0u8; W8K_REPORT_LEN];
        let mut latest_batt = None;
        for _ in 0..max_frames {
            match dev.read_timeout(&mut buf, 1) {
                Ok(n) if n > 0 => {
                    if let Some(frame) = parse_w8k_frame(&buf[..n]) {
                        if frame.len > 0 {
                            if let Ok(Some(W8KEvent::BatteryBubble(lv, fl))) = self.ingest_data_frame(dev, &frame) {
                                latest_batt = Some((lv, fl));
                            }
                        }
                    }
                }
                _ => break,
            }
        }
        latest_batt
    }

    /// Exchanges a standard 64-byte ByteTech command over the 20-byte KBWirelessTransportV3 (`0x66`) channel.
    pub fn exchange(
        &mut self,
        dev: &HidDevice,
        pkt64: &[u8; REPORT_LENGTH],
        expected_cmd: u8,
        expected_zone: Option<u8>,
        timeout_ms: u64,
    ) -> Result<(Option<DecodedReport>, Option<(u8, u8)>), String> {
        let mut latest_batt = self.drain_and_ack(dev, 8);
        let mut early_match: Option<DecodedReport> = None;

        // Split 64-byte ByteTech command into 5 sequential chunks (14 + 14 + 14 + 14 + 8 = 64)
        let chunks: Vec<&[u8]> = pkt64.chunks(W8K_MAX_CHUNK).collect();
        let total = chunks.len() as u8;
        let mut buf = [0u8; W8K_REPORT_LEN];

        for (i, chunk) in chunks.iter().enumerate() {
            self.tx_sync = (self.tx_sync + 1) & 7;
            let sync = self.tx_sync;
            let current = (i + 1) as u8;
            let frame20 = build_w8k_frame(total, current, chunk, sync);

            let mut acked = false;
            for _attempt in 0..W8K_MAX_RETRIES {
                dev.write(&frame20).map_err(|e| e.to_string())?;
                let ack_deadline = Instant::now() + Duration::from_millis(W8K_ACK_WAIT_MS);
                while Instant::now() < ack_deadline {
                    let rem = ack_deadline
                        .saturating_duration_since(Instant::now())
                        .as_millis()
                        .clamp(2, 40) as i32;
                    match dev.read_timeout(&mut buf, rem) {
                        Ok(n) if n > 0 => {
                            if let Some(rx) = parse_w8k_frame(&buf[..n]) {
                                if rx.len == 0 {
                                    if rx.sync == sync && rx.total == total && rx.current == current {
                                        acked = true;
                                        break;
                                    }
                                } else if let Some(ev) = self.ingest_data_frame(dev, &rx)? {
                                    match ev {
                                        W8KEvent::BatteryBubble(lv, fl) => latest_batt = Some((lv, fl)),
                                        W8KEvent::Decoded(dec) => {
                                            if dec.command == expected_cmd
                                                && expected_zone.map_or(true, |z| dec.zone == z)
                                            {
                                                early_match = Some(dec);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        Ok(_) => continue,
                        Err(e) => return Err(e.to_string()),
                    }
                }
                if acked {
                    break;
                }
            }
            if !acked {
                return Ok((None, latest_batt));
            }
        }

        if let Some(dec) = early_match {
            return Ok((Some(dec), latest_batt));
        }

        let deadline = Instant::now() + Duration::from_millis(timeout_ms.max(900));
        while Instant::now() < deadline {
            let rem = deadline
                .saturating_duration_since(Instant::now())
                .as_millis()
                .clamp(5, 80) as i32;
            match dev.read_timeout(&mut buf, rem) {
                Ok(n) if n > 0 => {
                    if let Some(rx) = parse_w8k_frame(&buf[..n]) {
                        if rx.len > 0 {
                            if let Some(ev) = self.ingest_data_frame(dev, &rx)? {
                                match ev {
                                    W8KEvent::BatteryBubble(lv, fl) => latest_batt = Some((lv, fl)),
                                    W8KEvent::Decoded(dec) => {
                                        if dec.command == expected_cmd
                                            && expected_zone.map_or(true, |z| dec.zone == z)
                                        {
                                            return Ok((Some(dec), latest_batt));
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                Ok(_) => continue,
                Err(e) => return Err(e.to_string()),
            }
        }

        Ok((None, latest_batt))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::protocol::build_report;

    #[test]
    fn w8k_frame_matches_real_hardware_capture() {
        // Real captured 372E:106C REV_0206 reply to 0x87 (battery = 0x5F = 95%)
        let sample: [u8; 20] = [
            0x09, 0x66, 0x85, 0x81, 0x0E, 0x87, 0x00, 0x00, 0x01, 0x00, 0x02, 0x5F, 0x00, 0x00,
            0x00, 0x00, 0x00, 0x00, 0x00, 0x63,
        ];
        let parsed = parse_w8k_frame(&sample).expect("must parse real 372E:106C frame");
        assert_eq!(parsed.total, 5);
        assert_eq!(parsed.current, 1);
        assert_eq!(parsed.sync, 6);
        assert_eq!(parsed.len, 14);

        let ack = build_w8k_ack(&parsed.raw20);
        assert_eq!(ack[0], 0x09);
        assert_eq!(ack[1], 0x66);
        assert_eq!(ack[2], 0x85);
        assert_eq!(ack[3], 0x81);
        assert_eq!(ack[4], 0x00);
        assert_eq!(ack[5], 0x66u8.wrapping_add(0x85).wrapping_add(0x81));
        assert!(parse_w8k_frame(&ack).is_some());

        // Verify TX battery frame 0 matches exact bytech-8k.js / hub.aulacn.com vector
        let batt64 = build_report(0x87, 0, 0, 1, 0, &[]);
        let tx0 = build_w8k_frame(5, 1, &batt64[0..14], 1);
        assert_eq!(tx0[0], 0x09);
        assert_eq!(tx0[1], 0x66);
        assert_eq!(tx0[2], 0x05);
        assert_eq!(tx0[3], 0x01);
        assert_eq!(tx0[4], 0x8E);
        assert_eq!(tx0[19], 0x8B);
    }

    #[test]
    fn w8k_live_20b_packet_crc_is_valid() {
        let idle = build_w8k_live_idle_packet();
        assert_eq!(idle[0], 0x09);
        assert_eq!(idle[1], 0x08);
        assert_eq!(idle[2], 0x02);
        assert_eq!(idle[4], 0x01);
        assert_eq!(idle[6], 0x03);
        let sum: u32 = idle[0..19].iter().map(|&b| b as u32).sum();
        assert_eq!(idle[19], ((0xFFu32.wrapping_sub(sum & 0xFF)) & 0xFF) as u8);
    }
}
