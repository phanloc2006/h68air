import { RgbColor } from '../types';

export interface Hero68KeyDef {
  id: string;
  label: string;
  pos: number;
  row: number;
  x: number;
  y: number;
  w: number;
}

/** Exact 68-key AULA HERO 68 Air 65% layout (ByteTech 0x09 protocol positions) */
export const HERO68_KEYS: Hero68KeyDef[] = [
  // Row 0
  { id: 'Escape', label: 'ESC', pos: 1, row: 0, x: 0, y: 0, w: 1 },
  { id: 'Digit1', label: '1', pos: 15, row: 0, x: 1, y: 0, w: 1 },
  { id: 'Digit2', label: '2', pos: 16, row: 0, x: 2, y: 0, w: 1 },
  { id: 'Digit3', label: '3', pos: 17, row: 0, x: 3, y: 0, w: 1 },
  { id: 'Digit4', label: '4', pos: 18, row: 0, x: 4, y: 0, w: 1 },
  { id: 'Digit5', label: '5', pos: 19, row: 0, x: 5, y: 0, w: 1 },
  { id: 'Digit6', label: '6', pos: 20, row: 0, x: 6, y: 0, w: 1 },
  { id: 'Digit7', label: '7', pos: 21, row: 0, x: 7, y: 0, w: 1 },
  { id: 'Digit8', label: '8', pos: 22, row: 0, x: 8, y: 0, w: 1 },
  { id: 'Digit9', label: '9', pos: 23, row: 0, x: 9, y: 0, w: 1 },
  { id: 'Digit0', label: '0', pos: 24, row: 0, x: 10, y: 0, w: 1 },
  { id: 'Minus', label: '-', pos: 25, row: 0, x: 11, y: 0, w: 1 },
  { id: 'Equal', label: '=', pos: 26, row: 0, x: 12, y: 0, w: 1 },
  { id: 'Backspace', label: 'BKSP', pos: 27, row: 0, x: 13, y: 0, w: 2 },
  { id: 'Insert', label: 'INS', pos: 98, row: 0, x: 15, y: 0, w: 1 },
  // Row 1
  { id: 'Tab', label: 'TAB', pos: 28, row: 1, x: 0, y: 1, w: 1.5 },
  { id: 'KeyQ', label: 'Q', pos: 29, row: 1, x: 1.5, y: 1, w: 1 },
  { id: 'KeyW', label: 'W', pos: 30, row: 1, x: 2.5, y: 1, w: 1 },
  { id: 'KeyE', label: 'E', pos: 31, row: 1, x: 3.5, y: 1, w: 1 },
  { id: 'KeyR', label: 'R', pos: 32, row: 1, x: 4.5, y: 1, w: 1 },
  { id: 'KeyT', label: 'T', pos: 33, row: 1, x: 5.5, y: 1, w: 1 },
  { id: 'KeyY', label: 'Y', pos: 34, row: 1, x: 6.5, y: 1, w: 1 },
  { id: 'KeyU', label: 'U', pos: 35, row: 1, x: 7.5, y: 1, w: 1 },
  { id: 'KeyI', label: 'I', pos: 36, row: 1, x: 8.5, y: 1, w: 1 },
  { id: 'KeyO', label: 'O', pos: 37, row: 1, x: 9.5, y: 1, w: 1 },
  { id: 'KeyP', label: 'P', pos: 38, row: 1, x: 10.5, y: 1, w: 1 },
  { id: 'BracketLeft', label: '[', pos: 39, row: 1, x: 11.5, y: 1, w: 1 },
  { id: 'BracketRight', label: ']', pos: 40, row: 1, x: 12.5, y: 1, w: 1 },
  { id: 'Backslash', label: '\\', pos: 41, row: 1, x: 13.5, y: 1, w: 1.5 },
  { id: 'Delete', label: 'DEL', pos: 99, row: 1, x: 15, y: 1, w: 1 },
  // Row 2
  { id: 'CapsLock', label: 'CAPS', pos: 42, row: 2, x: 0, y: 2, w: 1.75 },
  { id: 'KeyA', label: 'A', pos: 43, row: 2, x: 1.75, y: 2, w: 1 },
  { id: 'KeyS', label: 'S', pos: 44, row: 2, x: 2.75, y: 2, w: 1 },
  { id: 'KeyD', label: 'D', pos: 45, row: 2, x: 3.75, y: 2, w: 1 },
  { id: 'KeyF', label: 'F', pos: 46, row: 2, x: 4.75, y: 2, w: 1 },
  { id: 'KeyG', label: 'G', pos: 47, row: 2, x: 5.75, y: 2, w: 1 },
  { id: 'KeyH', label: 'H', pos: 48, row: 2, x: 6.75, y: 2, w: 1 },
  { id: 'KeyJ', label: 'J', pos: 49, row: 2, x: 7.75, y: 2, w: 1 },
  { id: 'KeyK', label: 'K', pos: 50, row: 2, x: 8.75, y: 2, w: 1 },
  { id: 'KeyL', label: 'L', pos: 51, row: 2, x: 9.75, y: 2, w: 1 },
  { id: 'Semicolon', label: ';', pos: 52, row: 2, x: 10.75, y: 2, w: 1 },
  { id: 'Quote', label: "'", pos: 53, row: 2, x: 11.75, y: 2, w: 1 },
  { id: 'Enter', label: 'ENTER', pos: 54, row: 2, x: 12.75, y: 2, w: 2.25 },
  { id: 'PageUp', label: 'PGUP', pos: 102, row: 2, x: 15, y: 2, w: 1 },
  // Row 3
  { id: 'ShiftLeft', label: 'SHIFT', pos: 55, row: 3, x: 0, y: 3, w: 2.25 },
  { id: 'KeyZ', label: 'Z', pos: 56, row: 3, x: 2.25, y: 3, w: 1 },
  { id: 'KeyX', label: 'X', pos: 57, row: 3, x: 3.25, y: 3, w: 1 },
  { id: 'KeyC', label: 'C', pos: 58, row: 3, x: 4.25, y: 3, w: 1 },
  { id: 'KeyV', label: 'V', pos: 59, row: 3, x: 5.25, y: 3, w: 1 },
  { id: 'KeyB', label: 'B', pos: 60, row: 3, x: 6.25, y: 3, w: 1 },
  { id: 'KeyN', label: 'N', pos: 61, row: 3, x: 7.25, y: 3, w: 1 },
  { id: 'KeyM', label: 'M', pos: 62, row: 3, x: 8.25, y: 3, w: 1 },
  { id: 'Comma', label: ',', pos: 63, row: 3, x: 9.25, y: 3, w: 1 },
  { id: 'Period', label: '.', pos: 64, row: 3, x: 10.25, y: 3, w: 1 },
  { id: 'Slash', label: '/', pos: 65, row: 3, x: 11.25, y: 3, w: 1 },
  { id: 'ShiftRight', label: 'SHIFT', pos: 66, row: 3, x: 12.25, y: 3, w: 1.75 },
  { id: 'ArrowUp', label: '↑', pos: 74, row: 3, x: 14, y: 3, w: 1 },
  { id: 'PageDown', label: 'PGDN', pos: 103, row: 3, x: 15, y: 3, w: 1 },
  // Row 4
  { id: 'ControlLeft', label: 'CTRL', pos: 67, row: 4, x: 0, y: 4, w: 1.25 },
  { id: 'MetaLeft', label: 'WIN', pos: 68, row: 4, x: 1.25, y: 4, w: 1.25 },
  { id: 'AltLeft', label: 'ALT', pos: 69, row: 4, x: 2.5, y: 4, w: 1.25 },
  { id: 'Space', label: 'SPACE', pos: 70, row: 4, x: 3.75, y: 4, w: 6.25 },
  { id: 'AltRight', label: 'ALT', pos: 71, row: 4, x: 10, y: 4, w: 1 },
  { id: 'Fn', label: 'FN', pos: 72, row: 4, x: 11, y: 4, w: 1 },
  { id: 'ControlRight', label: 'CTRL', pos: 73, row: 4, x: 12, y: 4, w: 1 },
  { id: 'ArrowLeft', label: '←', pos: 76, row: 4, x: 13, y: 4, w: 1 },
  { id: 'ArrowDown', label: '↓', pos: 75, row: 4, x: 14, y: 4, w: 1 },
  { id: 'ArrowRight', label: '→', pos: 77, row: 4, x: 15, y: 4, w: 1 },
];

export const HERO68_KEY_RGB_MODES = [
  { id: 0, vi: 'Tắt đèn nền', supportsColor: false, supportsSpeed: false },
  { id: 1, vi: 'Đứng yên', supportsColor: true, supportsSpeed: false },
  { id: 2, vi: 'Nhịp thở', supportsColor: true, supportsSpeed: true },
  { id: 3, vi: 'Cầu vồng', supportsColor: false, supportsSpeed: true },
  { id: 4, vi: 'Nhấn sáng', supportsColor: true, supportsSpeed: true },
  { id: 5, vi: 'Bầu trời sao', supportsColor: true, supportsSpeed: true },
  { id: 6, vi: 'Gợn sóng tự động', supportsColor: true, supportsSpeed: true },
  { id: 7, vi: 'Gợn sóng khi nhấn', supportsColor: true, supportsSpeed: true },
  { id: 8, vi: 'Mưa rơi', supportsColor: true, supportsSpeed: true },
  { id: 9, vi: 'Bông tuyết', supportsColor: true, supportsSpeed: true },
  { id: 10, vi: 'Dòng chảy liên tục', supportsColor: true, supportsSpeed: true },
  { id: 11, vi: 'Cối xay gió', supportsColor: true, supportsSpeed: true },
  { id: 12, vi: 'Bóng theo sau', supportsColor: true, supportsSpeed: true },
  { id: 13, vi: 'Sóng ánh sáng', supportsColor: true, supportsSpeed: true },
  { id: 14, vi: 'Quét tia', supportsColor: true, supportsSpeed: true },
  { id: 15, vi: 'Vòng xoay đa sắc', supportsColor: false, supportsSpeed: true },
  { id: 16, vi: 'Thác nước đa sắc', supportsColor: false, supportsSpeed: true },
  { id: 17, vi: 'Nở hoa', supportsColor: true, supportsSpeed: true },
  { id: 18, vi: 'Cơn bão xoay', supportsColor: true, supportsSpeed: true },
  { id: 19, vi: 'Màu tùy chỉnh từng phím', supportsColor: false, supportsSpeed: false },
] as const;

export const HERO68_SIDE_RGB_MODES = [
  { id: 0, vi: 'Tắt Lightbox', supportsColor: false, supportsSpeed: false },
  { id: 1, vi: 'Dòng chảy mượt', supportsColor: true, supportsSpeed: true },
  { id: 2, vi: 'Đổi màu theo vòng', supportsColor: false, supportsSpeed: true },
  { id: 3, vi: 'Sáng tĩnh', supportsColor: true, supportsSpeed: false },
  { id: 4, vi: 'Nhịp thở', supportsColor: true, supportsSpeed: true },
  { id: 5, vi: 'Nảy sóng qua lại', supportsColor: true, supportsSpeed: true },
] as const;

export const POLLING_RATES = [125, 250, 500, 1000, 2000, 4000, 8000] as const;

export const STATIC_COLOR_PRESETS: { id: string; name: string; desc: string; build: () => Record<string, RgbColor> }[] = [
  {
    id: 'pure_white',
    name: 'Trắng tinh khiết',
    desc: 'Toàn bộ 68 phím sáng trắng đồng nhất',
    build: () => Object.fromEntries(HERO68_KEYS.map((k) => [k.id, [255, 255, 255]])),
  },
  {
    id: 'fps_wasd',
    name: 'FPS Esports WASD',
    desc: 'WASD + Space đỏ rực, nền xanh lạnh dịu mắt',
    build: () =>
      Object.fromEntries(
        HERO68_KEYS.map((k) => {
          if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(k.id)) return [k.id, [255, 35, 35]];
          if (['Escape', 'Enter', 'ShiftLeft', 'ControlLeft'].includes(k.id)) return [k.id, [255, 196, 0]];
          return [k.id, [36, 120, 220]];
        })
      ),
  },
  {
    id: 'iron_man',
    name: 'Iron Man',
    desc: 'Dãy số xanh hồ quang, WASD/Space đỏ, Esc/Enter vàng',
    build: () =>
      Object.fromEntries(
        HERO68_KEYS.map((k) => {
          if (['Escape', 'Enter'].includes(k.id)) return [k.id, [255, 220, 0]];
          if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(k.id)) return [k.id, [255, 25, 25]];
          if (k.id.startsWith('Digit')) return [k.id, [0, 160, 255]];
          return [k.id, [235, 244, 255]];
        })
      ),
  },
  {
    id: 'cyber_grad',
    name: 'Cyberpunk Cyan–Hồng',
    desc: 'Chuyển sắc ngang từ xanh cyan sang hồng neon',
    build: () =>
      Object.fromEntries(
        HERO68_KEYS.map((k) => {
          const t = (k.x + k.w / 2) / 16;
          return [k.id, [Math.round(6 + (236 - 6) * t), Math.round(182 + (72 - 182) * t), Math.round(212 + (153 - 212) * t)]];
        })
      ),
  },
  {
    id: 'emerald_matrix',
    name: 'Xanh ngọc Matrix',
    desc: 'Tông xanh lá công nghệ dịu mắt khi gõ đêm',
    build: () =>
      Object.fromEntries(
        HERO68_KEYS.map((k) => {
          const isMod = k.row === 0 || k.row === 4 || k.x === 0 || k.x >= 13;
          return [k.id, isMod ? [16, 185, 129] : [34, 197, 94]];
        })
      ),
  },
  {
    id: 'warm_white',
    name: 'Trắng ấm dịu mắt',
    desc: 'Giảm xanh lam để gõ văn bản lâu không mỏi mắt',
    build: () => Object.fromEntries(HERO68_KEYS.map((k) => [k.id, [255, 240, 200]])),
  },
];

export const REMAP_KEY_OPTIONS: { label: string; code: number }[] = [
  { label: 'Mặc định / Tắt (None)', code: 0x00000000 },
  { label: 'A', code: 0x00040000 }, { label: 'B', code: 0x00050000 }, { label: 'C', code: 0x00060000 },
  { label: 'D', code: 0x00070000 }, { label: 'E', code: 0x00080000 }, { label: 'F', code: 0x00090000 },
  { label: 'G', code: 0x000a0000 }, { label: 'H', code: 0x000b0000 }, { label: 'I', code: 0x000c0000 },
  { label: 'J', code: 0x000d0000 }, { label: 'K', code: 0x000e0000 }, { label: 'L', code: 0x000f0000 },
  { label: 'M', code: 0x00100000 }, { label: 'N', code: 0x00110000 }, { label: 'O', code: 0x00120000 },
  { label: 'P', code: 0x00130000 }, { label: 'Q', code: 0x00140000 }, { label: 'R', code: 0x00150000 },
  { label: 'S', code: 0x00160000 }, { label: 'T', code: 0x00170000 }, { label: 'U', code: 0x00180000 },
  { label: 'V', code: 0x00190000 }, { label: 'W', code: 0x001a0000 }, { label: 'X', code: 0x001b0000 },
  { label: 'Y', code: 0x001c0000 }, { label: 'Z', code: 0x001d0000 },
  { label: 'Enter', code: 0x00280000 }, { label: 'Esc', code: 0x00290000 },
  { label: 'Backspace', code: 0x002a0000 }, { label: 'Tab', code: 0x002b0000 },
  { label: 'Space', code: 0x002c0000 }, { label: 'CapsLock', code: 0x00390000 },
  { label: 'F1', code: 0x003a0000 }, { label: 'F2', code: 0x003b0000 }, { label: 'F3', code: 0x003c0000 },
  { label: 'F4', code: 0x003d0000 }, { label: 'F5', code: 0x003e0000 }, { label: 'F6', code: 0x003f0000 },
  { label: 'F7', code: 0x00400000 }, { label: 'F8', code: 0x00410000 }, { label: 'F9', code: 0x00420000 },
  { label: 'F10', code: 0x00430000 }, { label: 'F11', code: 0x00440000 }, { label: 'F12', code: 0x00450000 },
  { label: 'PrintScreen', code: 0x00460000 }, { label: 'Home', code: 0x004a0000 }, { label: 'End', code: 0x004d0000 },
  { label: 'Delete', code: 0x004c0000 }, { label: 'PageUp', code: 0x004b0000 }, { label: 'PageDown', code: 0x004e0000 },
  { label: '↑ Lên', code: 0x00520000 }, { label: '↓ Xuống', code: 0x00510000 },
  { label: '← Trái', code: 0x00500000 }, { label: '→ Phải', code: 0x004f0000 },
  { label: 'Tắt âm (Mute)', code: 0x030000e2 }, { label: 'Tăng âm (Vol+)', code: 0x030000e9 },
  { label: 'Giảm âm (Vol-)', code: 0x030000ea }, { label: 'Phát / Dừng nhạc', code: 0x030000cd },
  { label: 'Bài tiếp (Next)', code: 0x030000b5 }, { label: 'Bài trước (Prev)', code: 0x030000b6 },
];

export function rgbToHex([r, g, b]: RgbColor): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function hexToRgb(hex: string): RgbColor {
  const n = parseInt(hex.replace('#', ''), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
