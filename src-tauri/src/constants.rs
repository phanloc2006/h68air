pub const REPORT_ID: u8 = 0x09;
pub const REPORT_LENGTH: usize = 64;
pub const PAYLOAD_LENGTH: usize = 63;
pub const MAX_DATA_LENGTH: usize = 56;
pub const POLLING_RATES: [u32; 7] = [125, 250, 500, 1000, 2000, 4000, 8000];

#[derive(Debug, Clone, Copy)]
pub struct DeviceSpec {
    pub vid: u16,
    pub pid: u16,
    pub usage_page: u16,
    pub usage: u16,
    pub mode: &'static str,
    pub name: &'static str,
}

pub const HERO68_DEVICES: [DeviceSpec; 4] = [
    DeviceSpec {
        vid: 0x372E,
        pid: 0x103E,
        usage_page: 0xFF60,
        usage: 0x0061,
        mode: "usb",
        name: "AULA HERO 68 HE Air (USB-C)",
    },
    DeviceSpec {
        vid: 0x372E,
        pid: 0x106C,
        usage_page: 0xFF60,
        usage: 0x0061,
        mode: "2.4g",
        name: "AULA HERO 68 HE Air (8K Wireless)",
    },
    DeviceSpec {
        vid: 0x372E,
        pid: 0x1000,
        usage_page: 0xFF60,
        usage: 0x0061,
        mode: "2.4g",
        name: "AULA HERO 68 HE Air (2.4G)",
    },
    DeviceSpec {
        vid: 0x372E,
        pid: 0x102F,
        usage_page: 0xFF60,
        usage: 0x0061,
        mode: "2.4g",
        name: "AULA HERO 68 HE Air (2.4G)",
    },
];

#[derive(Debug, Clone, Copy)]
pub struct KeyMeta {
    pub id: &'static str,
    pub pos: u8,
    pub row: u8,
    pub x: f32,
    pub w: f32,
}

pub const KEY_COUNT: usize = 68;

/// Exact 68-key AULA HERO 68 Air 65% layout (16.0u x 5 rows, ByteTech 0x09 POS table)
pub const HERO68_KEYS: [KeyMeta; KEY_COUNT] = [
    // Row 0 (15 keys)
    KeyMeta { id: "Escape", pos: 1, row: 0, x: 0.0, w: 1.0 },
    KeyMeta { id: "Digit1", pos: 15, row: 0, x: 1.0, w: 1.0 },
    KeyMeta { id: "Digit2", pos: 16, row: 0, x: 2.0, w: 1.0 },
    KeyMeta { id: "Digit3", pos: 17, row: 0, x: 3.0, w: 1.0 },
    KeyMeta { id: "Digit4", pos: 18, row: 0, x: 4.0, w: 1.0 },
    KeyMeta { id: "Digit5", pos: 19, row: 0, x: 5.0, w: 1.0 },
    KeyMeta { id: "Digit6", pos: 20, row: 0, x: 6.0, w: 1.0 },
    KeyMeta { id: "Digit7", pos: 21, row: 0, x: 7.0, w: 1.0 },
    KeyMeta { id: "Digit8", pos: 22, row: 0, x: 8.0, w: 1.0 },
    KeyMeta { id: "Digit9", pos: 23, row: 0, x: 9.0, w: 1.0 },
    KeyMeta { id: "Digit0", pos: 24, row: 0, x: 10.0, w: 1.0 },
    KeyMeta { id: "Minus", pos: 25, row: 0, x: 11.0, w: 1.0 },
    KeyMeta { id: "Equal", pos: 26, row: 0, x: 12.0, w: 1.0 },
    KeyMeta { id: "Backspace", pos: 27, row: 0, x: 13.0, w: 2.0 },
    KeyMeta { id: "Insert", pos: 98, row: 0, x: 15.0, w: 1.0 },
    // Row 1 (15 keys)
    KeyMeta { id: "Tab", pos: 28, row: 1, x: 0.0, w: 1.5 },
    KeyMeta { id: "KeyQ", pos: 29, row: 1, x: 1.5, w: 1.0 },
    KeyMeta { id: "KeyW", pos: 30, row: 1, x: 2.5, w: 1.0 },
    KeyMeta { id: "KeyE", pos: 31, row: 1, x: 3.5, w: 1.0 },
    KeyMeta { id: "KeyR", pos: 32, row: 1, x: 4.5, w: 1.0 },
    KeyMeta { id: "KeyT", pos: 33, row: 1, x: 5.5, w: 1.0 },
    KeyMeta { id: "KeyY", pos: 34, row: 1, x: 6.5, w: 1.0 },
    KeyMeta { id: "KeyU", pos: 35, row: 1, x: 7.5, w: 1.0 },
    KeyMeta { id: "KeyI", pos: 36, row: 1, x: 8.5, w: 1.0 },
    KeyMeta { id: "KeyO", pos: 37, row: 1, x: 9.5, w: 1.0 },
    KeyMeta { id: "KeyP", pos: 38, row: 1, x: 10.5, w: 1.0 },
    KeyMeta { id: "BracketLeft", pos: 39, row: 1, x: 11.5, w: 1.0 },
    KeyMeta { id: "BracketRight", pos: 40, row: 1, x: 12.5, w: 1.0 },
    KeyMeta { id: "Backslash", pos: 41, row: 1, x: 13.5, w: 1.5 },
    KeyMeta { id: "Delete", pos: 99, row: 1, x: 15.0, w: 1.0 },
    // Row 2 (14 keys)
    KeyMeta { id: "CapsLock", pos: 42, row: 2, x: 0.0, w: 1.75 },
    KeyMeta { id: "KeyA", pos: 43, row: 2, x: 1.75, w: 1.0 },
    KeyMeta { id: "KeyS", pos: 44, row: 2, x: 2.75, w: 1.0 },
    KeyMeta { id: "KeyD", pos: 45, row: 2, x: 3.75, w: 1.0 },
    KeyMeta { id: "KeyF", pos: 46, row: 2, x: 4.75, w: 1.0 },
    KeyMeta { id: "KeyG", pos: 47, row: 2, x: 5.75, w: 1.0 },
    KeyMeta { id: "KeyH", pos: 48, row: 2, x: 6.75, w: 1.0 },
    KeyMeta { id: "KeyJ", pos: 49, row: 2, x: 7.75, w: 1.0 },
    KeyMeta { id: "KeyK", pos: 50, row: 2, x: 8.75, w: 1.0 },
    KeyMeta { id: "KeyL", pos: 51, row: 2, x: 9.75, w: 1.0 },
    KeyMeta { id: "Semicolon", pos: 52, row: 2, x: 10.75, w: 1.0 },
    KeyMeta { id: "Quote", pos: 53, row: 2, x: 11.75, w: 1.0 },
    KeyMeta { id: "Enter", pos: 54, row: 2, x: 12.75, w: 2.25 },
    KeyMeta { id: "PageUp", pos: 102, row: 2, x: 15.0, w: 1.0 },
    // Row 3 (14 keys)
    KeyMeta { id: "ShiftLeft", pos: 55, row: 3, x: 0.0, w: 2.25 },
    KeyMeta { id: "KeyZ", pos: 56, row: 3, x: 2.25, w: 1.0 },
    KeyMeta { id: "KeyX", pos: 57, row: 3, x: 3.25, w: 1.0 },
    KeyMeta { id: "KeyC", pos: 58, row: 3, x: 4.25, w: 1.0 },
    KeyMeta { id: "KeyV", pos: 59, row: 3, x: 5.25, w: 1.0 },
    KeyMeta { id: "KeyB", pos: 60, row: 3, x: 6.25, w: 1.0 },
    KeyMeta { id: "KeyN", pos: 61, row: 3, x: 7.25, w: 1.0 },
    KeyMeta { id: "KeyM", pos: 62, row: 3, x: 8.25, w: 1.0 },
    KeyMeta { id: "Comma", pos: 63, row: 3, x: 9.25, w: 1.0 },
    KeyMeta { id: "Period", pos: 64, row: 3, x: 10.25, w: 1.0 },
    KeyMeta { id: "Slash", pos: 65, row: 3, x: 11.25, w: 1.0 },
    KeyMeta { id: "ShiftRight", pos: 66, row: 3, x: 12.25, w: 1.75 },
    KeyMeta { id: "ArrowUp", pos: 74, row: 3, x: 14.0, w: 1.0 },
    KeyMeta { id: "PageDown", pos: 103, row: 3, x: 15.0, w: 1.0 },
    // Row 4 (10 keys)
    KeyMeta { id: "ControlLeft", pos: 67, row: 4, x: 0.0, w: 1.25 },
    KeyMeta { id: "MetaLeft", pos: 68, row: 4, x: 1.25, w: 1.25 },
    KeyMeta { id: "AltLeft", pos: 69, row: 4, x: 2.5, w: 1.25 },
    KeyMeta { id: "Space", pos: 70, row: 4, x: 3.75, w: 6.25 },
    KeyMeta { id: "AltRight", pos: 71, row: 4, x: 10.0, w: 1.0 },
    KeyMeta { id: "Fn", pos: 72, row: 4, x: 11.0, w: 1.0 },
    KeyMeta { id: "ControlRight", pos: 73, row: 4, x: 12.0, w: 1.0 },
    KeyMeta { id: "ArrowLeft", pos: 76, row: 4, x: 13.0, w: 1.0 },
    KeyMeta { id: "ArrowDown", pos: 75, row: 4, x: 14.0, w: 1.0 },
    KeyMeta { id: "ArrowRight", pos: 77, row: 4, x: 15.0, w: 1.0 },
];

pub fn key_index_by_id(id: &str) -> Option<usize> {
    HERO68_KEYS.iter().position(|k| k.id == id)
}

pub fn key_pos_by_id(id: &str) -> Option<u8> {
    HERO68_KEYS.iter().find(|k| k.id == id).map(|k| k.pos)
}

pub fn key_id_by_pos(pos: u16) -> Option<&'static str> {
    HERO68_KEYS.iter().find(|k| k.pos as u16 == pos).map(|k| k.id)
}
