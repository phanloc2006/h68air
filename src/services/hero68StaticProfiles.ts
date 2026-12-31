import { HERO68_KEYS, hexToRgb } from '../data/hero68Layout';
import { RgbColor } from '../types';

export type StaticCategoryId =
  | 'special_art'
  | 'ide'
  | 'neon_dark'
  | 'heritage_art'
  | 'architecture'
  | 'gaming_focus'
  | 'retro_y2k'
  | 'nature_pastel';

export const STATIC_CATEGORIES: { id: StaticCategoryId; label: string }[] = [
  { id: 'special_art', label: '★ Đặc biệt • Nhân vật (10)' },
  { id: 'ide', label: '1. Editor & IDE' },
  { id: 'neon_dark', label: '2. Neon & Dark' },
  { id: 'heritage_art', label: '3. Di sản & Hội họa' },
  { id: 'architecture', label: '4. Kiến trúc & Vật liệu' },
  { id: 'gaming_focus', label: '5. Gaming & Tập trung' },
  { id: 'retro_y2k', label: '6. Retro Y2K' },
  { id: 'nature_pastel', label: '7. Thiên nhiên & Pastel' },
];

export interface StaticProfileDef {
  id: string;
  name: string;
  category: StaticCategoryId;
  isNew?: boolean;
  isSpecial?: boolean;
  desc: string;
  sideHex: string;
  sideAnimMode?: 1 | 2 | 4 | 5; // Mode used when sideSpeed > 0 (1=Flow, 2=Cycle, 4=Breath, 5=Bounce)
  sideGradient?: string;
  defaultKeyBrightness?: number; // 0..100 (defaults to 75)
  defaultSideBrightness?: number; // 0..4 (defaults to 2; Darth Vader = 4)
  swatches: string[];
  colors: Record<string, RgbColor>;
}

const ROW_KEY_IDS: readonly (readonly string[])[] = [
  ['Escape', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace', 'Insert'],
  ['Tab', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash', 'Delete'],
  ['CapsLock', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Enter', 'PageUp'],
  ['ShiftLeft', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', 'ShiftRight', 'ArrowUp', 'PageDown'],
  ['ControlLeft', 'MetaLeft', 'AltLeft', 'Space', 'AltRight', 'Fn', 'ControlRight', 'ArrowLeft', 'ArrowDown', 'ArrowRight'],
];

/** Exact 68-key per-row grid builder (15 + 15 + 14 + 14 + 10 keys) */
function buildKeyGrid(rows: [string, string, string, string, string], palette: Record<string, string>): Record<string, RgbColor> {
  const out: Record<string, RgbColor> = {};
  for (let r = 0; r < 5; r++) {
    const keys = ROW_KEY_IDS[r];
    const syms = rows[r].replace(/\s+/g, '');
    for (let c = 0; c < keys.length; c++) {
      const hex = palette[syms[c]] ?? '#000000';
      out[keys[c]] = hexToRgb(hex);
    }
  }
  return out;
}

const MOD_IDS = new Set([
  'Escape', 'Tab', 'CapsLock', 'ShiftLeft', 'ShiftRight',
  'ControlLeft', 'ControlRight', 'MetaLeft', 'AltLeft', 'AltRight',
  'Fn', 'Enter', 'Backspace',
]);
const WASD_ARROW_IDS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const NAV_IDS = new Set(['Insert', 'Delete', 'PageUp', 'PageDown']);
const DIGIT_IDS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0']);

function buildZoned(
  alphaHex: string,
  modHex: string,
  spaceHex: string,
  wasdHex: string,
  navHex: string,
  overrides?: Record<string, string>
): Record<string, RgbColor> {
  const a = hexToRgb(alphaHex);
  const m = hexToRgb(modHex);
  const s = hexToRgb(spaceHex);
  const w = hexToRgb(wasdHex);
  const n = hexToRgb(navHex);
  const out: Record<string, RgbColor> = {};
  for (const k of HERO68_KEYS) {
    if (overrides && overrides[k.id]) out[k.id] = hexToRgb(overrides[k.id]);
    else if (k.id === 'Space') out[k.id] = s;
    else if (NAV_IDS.has(k.id)) out[k.id] = n;
    else if (WASD_ARROW_IDS.has(k.id)) out[k.id] = w;
    else if (MOD_IDS.has(k.id)) out[k.id] = m;
    else out[k.id] = a;
  }
  return out;
}

function buildCustom(fn: (id: string, x: number, row: number, w: number) => string): Record<string, RgbColor> {
  const out: Record<string, RgbColor> = {};
  for (const k of HERO68_KEYS) {
    out[k.id] = hexToRgb(fn(k.id, k.x, k.row, k.w));
  }
  return out;
}

/** 55 Static RGB Profiles: 10 Special Character Art Maps + 45 Profiles across 7 styles */
export const HERO68_STATIC_PROFILES: StaticProfileDef[] = [
  // ==================== ★ 10 PROFILE ĐẶC BIỆT (NHÂN VẬT & HỌA TIẾT 68 PHÍM) ====================
  {
    id: 'special_iron_man',
    name: 'Iron Man — Mark LXXXV (Arc Reactor)',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Giáp đỏ titan – vàng kim loại, lõi Arc Reactor trắng–cyan tại G/H phóng Unibeam xuống Space.',
    sideHex: '#FFB81C',
    sideAnimMode: 4,
    sideGradient: 'linear-gradient(90deg, #C8102E 0%, #FFB81C 30%, #00E5FF 50%, #FFB81C 70%, #C8102E 100%)',
    swatches: ['#C8102E', '#FFB81C', '#D97706', '#00E5FF', '#FFFFFF'],
    colors: buildKeyGrid(
      [
        'RRRRYYYYYYRRRRY',
        'RRRRYCCYRRRROOY',
        'ROOYCWWCYOOORY',
        'RRRRYCCYRRRRYC',
        'RRRCRRRYYY',
      ],
      { R: '#C8102E', Y: '#FFB81C', O: '#D97706', C: '#00E5FF', W: '#FFFFFF' }
    ),
  },
  {
    id: 'special_cyberpunk_2077',
    name: 'Cyberpunk 2077 — Edgerunners',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Vàng Night City #FCEE0A cắt xiên mạch Netrunner cyan, điểm glitch hồng bất đối xứng & lóe trắng phím F.',
    sideHex: '#FCEE0A',
    sideAnimMode: 5,
    sideGradient: 'linear-gradient(90deg, #00F0FF 0%, #FCEE0A 25%, #FCEE0A 75%, #00F0FF 100%)',
    swatches: ['#FCEE0A', '#00F0FF', '#FF00A0', '#F4FAFF', '#12121A'],
    colors: buildKeyGrid(
      [
        'PYYYYYYYYYYYYCP',
        'CYYYKKKKKCCPPPC',
        'PCCCWKKKYYCCYC',
        'CKKPYCCPPKKYCP',
        'KKKYPCKCCC',
      ],
      { Y: '#FCEE0A', C: '#00F0FF', P: '#FF00A0', W: '#F4FAFF', K: '#12121A' }
    ),
  },
  {
    id: 'special_gojo_hollow_purple',
    name: 'Gojo Satoru — Hollow Purple',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Trái Blue (#0096FF), phải Red (#FF1744) ép tụ tại G/H nổ Hư Thức: Tử lõi trắng cùng biên Lục Nhãn băng.',
    sideHex: '#A855F7',
    sideAnimMode: 4,
    sideGradient: 'linear-gradient(90deg, #0096FF 0%, #A855F7 45%, #FFFFFF 50%, #A855F7 55%, #FF1744 100%)',
    swatches: ['#0096FF', '#5B00D6', '#A855F7', '#FFFFFF', '#FF1744'],
    colors: buildKeyGrid(
      [
        'IBBBBBDPDRRRRRI',
        'BBBBBDppDRRRRRI',
        'BBBBPWWPRRRRRI',
        'BBBBDPPD RRRRIK',
        'BBBD RRRIII',
      ],
      { B: '#0096FF', R: '#FF1744', D: '#5B00D6', P: '#A855F7', p: '#A855F7', W: '#FFFFFF', I: '#C4F1FF', K: '#090B18' }
    ),
  },
  {
    id: 'special_spider_man',
    name: 'Spider-Man — Classic Suit',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Đỏ–xanh kinh điển, hai mắt trắng ở R1 (3–4 & 8–9) và biểu tượng Nhện đen âm bản tắt LED chính giữa.',
    sideHex: '#E23636',
    sideAnimMode: 4,
    swatches: ['#E23636', '#0D47A1', '#000000', '#F5F9FF', '#B8C7D9'],
    colors: buildKeyGrid(
      [
        'SBBWWRRRWWBBBRS',
        'BRRKRRKRRKRRRRB',
        'BRRKRKKRKRRRBB',
        'BBBK RKKRKBBBRB',
        'BBBRBBBRRR',
      ],
      { R: '#E23636', B: '#0D47A1', K: '#000000', W: '#F5F9FF', S: '#B8C7D9' }
    ),
  },
  {
    id: 'special_evangelion_01',
    name: 'Evangelion Unit-01 — Berserk',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Tím giáp EVA-01, xanh lá huỳnh quang Core/sừng, cam vai giáp và đỏ cảnh báo MAGI tại Esc/Insert/Enter.',
    sideHex: '#7CFF00',
    sideAnimMode: 4,
    swatches: ['#6B21A8', '#3B0764', '#7CFF00', '#FF6D00', '#FF1744'],
    colors: buildKeyGrid(
      [
        'RPPPPGGGGPPPPOR',
        'OPPGDDDDDGPPPOG',
        'GPPDGGGGDPPPRO',
        'PDDDOOOODDDPGP',
        'DDDGDDDOOO',
      ],
      { P: '#6B21A8', D: '#3B0764', G: '#7CFF00', O: '#FF6D00', R: '#FF1744' }
    ),
  },
  {
    id: 'special_darth_vader',
    name: 'Star Wars — Darth Vader (Sith)',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Mặt nạ đen tắt LED, 3 đèn bảng ngực (Y/U/I), Lightsaber đỏ lõi trắng ngang R3 & Lightbar đỏ 100%.',
    sideHex: '#FF0022',
    sideAnimMode: 4,
    defaultSideBrightness: 4,
    swatches: ['#000000', '#3A3F4B', '#FF0022', '#FFE5E9', '#0099FF'],
    colors: buildKeyGrid(
      [
        'RKKKKKKKKKKKKKR',
        'KKKKKKBRGKKKKKK',
        'MMWRRRRRRRRRWR',
        'KKKKKKKKKKKMMK',
        'KKKKKKKMMM',
      ],
      { K: '#000000', M: '#3A3F4B', R: '#FF0022', W: '#FFE5E9', B: '#0099FF', G: '#00E676' }
    ),
  },
  {
    id: 'special_tanjiro_haori',
    name: 'Demon Slayer — Tanjiro (Haori & Hinokami)',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Họa tiết caro xanh ngọc–đen áo Haori ở R1–R3, đai lửa Hinokami R4–R5 & Hơi thở Nước ở Nav/mũi tên.',
    sideHex: '#00BFA5',
    sideAnimMode: 1,
    sideGradient: 'linear-gradient(90deg, #00B4D8 0%, #00BFA5 50%, #FF6D00 100%)',
    swatches: ['#00BFA5', '#0B1214', '#D50000', '#FF6D00', '#00B4D8'],
    colors: buildKeyGrid(
      [
        'GKGKGKGKGKGKGKB',
        'KGKGKGKGKGKGKGB',
        'GKGKGKGKGKGKRO',
        'ROOYYRRYYOORYO',
        'KGKORYRBBB',
      ],
      { G: '#00BFA5', K: '#0B1214', R: '#D50000', O: '#FF6D00', Y: '#FFD600', B: '#00B4D8' }
    ),
  },
  {
    id: 'special_batman_signal',
    name: 'Batman — Gotham Bat-Signal',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Đêm xanh than Gotham, chùm đèn pha vàng rọi hình nón từ Space lên R1 chừa bóng Cánh Dơi tắt LED giữa phím.',
    sideHex: '#FFD60A',
    sideAnimMode: 4,
    sideGradient: 'linear-gradient(90deg, #0B0F1A 0%, #FFD60A 50%, #0B0F1A 100%)',
    swatches: ['#0B0F1A', '#FFD60A', '#C99300', '#000000', '#2B3448'],
    colors: buildKeyGrid(
      [
        'MKKKOYYYYYOKKKM',
        'KKKKYBYBYYKKKKK',
        'MKKYBBBBYKKKKK',
        'MKKYYBBYKKKKYK',
        'KKKOKKKMMM',
      ],
      { K: '#0B0F1A', Y: '#FFD60A', O: '#C99300', B: '#000000', M: '#2B3448' }
    ),
  },
  {
    id: 'special_gundam_rx78',
    name: 'Gundam RX-78-2 — Amuro Cockpit',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Giáp trắng gốm tinh khiết, ngực xanh Federation, sừng vàng V-Fin đối xứng R1 và khiên/chân đỏ cổ điển.',
    sideHex: '#EAF2FF',
    sideAnimMode: 4,
    sideGradient: 'linear-gradient(90deg, #FFD000 0%, #EAF2FF 25%, #EAF2FF 75%, #FFD000 100%)',
    defaultKeyBrightness: 70,
    swatches: ['#EAF2FF', '#0052CC', '#D90429', '#FFD000', '#526075'],
    colors: buildKeyGrid(
      [
        'RWWWWYYRYYWWWBY',
        'MWWWBBBBBWWWWWM',
        'MWWYBBBBYWWWRM',
        'MWWWWRRWWWWMYR',
        'RRRWRRRBBB',
      ],
      { W: '#EAF2FF', B: '#0052CC', R: '#D90429', Y: '#FFD000', M: '#526075' }
    ),
  },
  {
    id: 'special_zelda_triforce',
    name: 'Zelda — Master Sword & Triforce',
    category: 'special_art',
    isNew: true,
    isSpecial: true,
    desc: 'Tam giác thánh Triforce rỗng tâm (Y/U → G,[H tắt],J → V/B/N/M) trên rừng Hyrule, Master Sword Space & tiên Navi Esc.',
    sideHex: '#FFD700',
    sideAnimMode: 4,
    swatches: ['#FFD700', '#1B7A43', '#0D2B1E', '#00E5C4', '#E8FFFF'],
    colors: buildKeyGrid(
      [
        'WKKKKKGGGKKKKKC',
        'KGGGGGYYGGGGGGK',
        'KGGGGY0YGGGGOK',
        'KGGGYYYYGGGKYK',
        'KKKCKKKGGG',
      ],
      { Y: '#FFD700', G: '#1B7A43', K: '#0D2B1E', '0': '#000000', C: '#00E5C4', W: '#E8FFFF', O: '#B8860B' }
    ),
  },

  // ==================== NHÓM 1 — EDITOR & IDE CLASSIC (8) ====================
  {
    id: 'nord_frost',
    name: 'Nord Frost',
    category: 'ide',
    desc: 'Tông băng tuyết Bắc Âu dịu mắt cho làm việc & viết code ban đêm.',
    sideHex: '#8FBCBB',
    sideAnimMode: 4,
    swatches: ['#88C0D0', '#2E3440', '#5E81AC', '#ECEFF4', '#81A1C1'],
    colors: buildZoned('#88C0D0', '#2E3440', '#5E81AC', '#ECEFF4', '#81A1C1'),
  },
  {
    id: 'dracula',
    name: 'Dracula',
    category: 'ide',
    desc: 'Tím huyền thoại, Space hồng neon và WASD xanh lá nổi bật.',
    sideHex: '#8BE9FD',
    sideAnimMode: 4,
    swatches: ['#BD93F9', '#44475A', '#FF79C6', '#50FA7B', '#FFB86C'],
    colors: buildZoned('#BD93F9', '#44475A', '#FF79C6', '#50FA7B', '#FFB86C'),
  },
  {
    id: 'gruvbox_warm',
    name: 'Gruvbox Warm',
    category: 'ide',
    desc: 'Bảng màu retro ấm áp vàng mù tạt, rêu và đỏ gạch cổ điển.',
    sideHex: '#FE8019',
    sideAnimMode: 4,
    swatches: ['#D79921', '#3C3836', '#B16286', '#98971A', '#CC241D'],
    colors: buildZoned('#D79921', '#3C3836', '#B16286', '#98971A', '#CC241D'),
  },
  {
    id: 'monokai_pro',
    name: 'Monokai Pro',
    category: 'ide',
    desc: 'Cam đào, vàng chanh, xanh lá pastel và cyan sắc nét.',
    sideHex: '#AB9DF2',
    sideAnimMode: 4,
    swatches: ['#FC9867', '#2D2A2E', '#FFD866', '#A9DC76', '#78DCE8'],
    colors: buildZoned('#FC9867', '#2D2A2E', '#FFD866', '#A9DC76', '#78DCE8'),
  },
  {
    id: 'solarized_dark',
    name: 'Solarized Dark',
    category: 'ide',
    desc: 'Xanh đại dương đậm, tương phản cân bằng chuẩn lập trình.',
    sideHex: '#859900',
    sideAnimMode: 4,
    swatches: ['#268BD2', '#073642', '#2AA198', '#B58900', '#CB4B16'],
    colors: buildZoned('#268BD2', '#073642', '#2AA198', '#B58900', '#CB4B16'),
  },
  {
    id: 'rose_pine',
    name: 'Rosé Pine',
    category: 'ide',
    desc: 'Tím lavender dịu cùng Space hồng phấn thanh lịch.',
    sideHex: '#EB6F92',
    sideAnimMode: 4,
    swatches: ['#C4A7E7', '#26233A', '#EBBCBA', '#F6C177', '#9CCFD8'],
    colors: buildZoned('#C4A7E7', '#26233A', '#EBBCBA', '#F6C177', '#9CCFD8'),
  },
  {
    id: 'catppuccin_mocha',
    name: 'Catppuccin Mocha',
    category: 'ide',
    desc: 'Pastel tím, hồng, xanh bạc hà và cam đào êm mắt.',
    sideHex: '#89B4FA',
    sideAnimMode: 4,
    swatches: ['#CBA6F7', '#313244', '#F5C2E7', '#A6E3A1', '#FAB387'],
    colors: buildZoned('#CBA6F7', '#313244', '#F5C2E7', '#A6E3A1', '#FAB387'),
  },
  {
    id: 'tokyo_night',
    name: 'Tokyo Night',
    category: 'ide',
    desc: 'Ánh đèn đêm Tokyo với xanh dương, tím và cyan sáng.',
    sideHex: '#9ECE6A',
    sideAnimMode: 1,
    swatches: ['#7AA2F7', '#1A1B26', '#BB9AF7', '#7DCFFF', '#FF9E64'],
    colors: buildZoned('#7AA2F7', '#1A1B26', '#BB9AF7', '#7DCFFF', '#FF9E64'),
  },

  // ==================== NHÓM 2 — NEON, DARK & ĐỐI LẬP MẠNH (8) ====================
  {
    id: 'midnight_ocean',
    name: 'Midnight Ocean',
    category: 'neon_dark',
    desc: 'Xanh biển sâu huyền bí, WASD cyan nổi bật và Lightbar xanh biển.',
    sideHex: '#00B4FF',
    sideAnimMode: 1,
    swatches: ['#0E4C92', '#082A52', '#1E7FD6', '#00E5FF', '#00B4FF'],
    colors: buildZoned('#0E4C92', '#082A52', '#1E7FD6', '#00E5FF', '#3AA0FF'),
  },
  {
    id: 'sunset_boulevard',
    name: 'Sunset Boulevard',
    category: 'neon_dark',
    desc: 'Dải màu hoàng hôn chuyển từ đỏ hồng R1 xuống vàng cam R4.',
    sideHex: '#FF9A3D',
    sideAnimMode: 1,
    swatches: ['#FF3D6E', '#FF6A4D', '#FF9A3D', '#FFC93D', '#FFE27A'],
    colors: buildCustom((id, _x, row) => {
      const rowHex = ['#FF3D6E', '#FF6A4D', '#FF9A3D', '#FFC93D', '#FFE27A'];
      if (id === 'Space') return '#FFE27A';
      if (NAV_IDS.has(id)) return '#FF3D6E';
      if (WASD_ARROW_IDS.has(id)) return '#FFFFFF';
      if (MOD_IDS.has(id)) return '#3A1020';
      return rowHex[row] ?? '#FF3D6E';
    }),
  },
  {
    id: 'ice_and_fire',
    name: 'Ice & Fire',
    category: 'neon_dark',
    desc: 'Trái băng giá #00D4FF, phải lửa rực #FF4A1C, Mod & WASD trắng.',
    sideHex: '#00D4FF',
    sideAnimMode: 5,
    sideGradient: 'linear-gradient(90deg, #00D4FF 0%, #FFFFFF 50%, #FF4A1C 100%)',
    swatches: ['#00D4FF', '#FFFFFF', '#FF4A1C', '#0099CC', '#FF8800'],
    colors: buildCustom((id, x, _row, w) => {
      if (id === 'Space') return '#7F8F8E';
      if (NAV_IDS.has(id)) return '#FF4A1C';
      if (WASD_ARROW_IDS.has(id) || MOD_IDS.has(id)) return '#FFFFFF';
      return x + w / 2 < 7.5 ? '#00D4FF' : '#FF4A1C';
    }),
  },
  {
    id: 'fps_tactical',
    name: 'FPS Tactical',
    category: 'neon_dark',
    desc: 'Nền tối tập trung, số 1–5 vàng chiến thuật, WASD đỏ Valorant.',
    sideHex: '#FF4655',
    sideAnimMode: 4,
    swatches: ['#1A1D29', '#FFB300', '#0F1119', '#3A3F55', '#FF4655'],
    colors: buildCustom((id) => {
      if (id === 'Space') return '#3A3F55';
      if (NAV_IDS.has(id)) return '#FFB300';
      if (WASD_ARROW_IDS.has(id)) return '#FF4655';
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(id)) return '#FFB300';
      if (MOD_IDS.has(id)) return '#0F1119';
      return '#1A1D29';
    }),
  },
  {
    id: 'terminal_green',
    name: 'Terminal Green',
    category: 'neon_dark',
    desc: 'Phong cách hacker/terminal xanh lục đậm và Space neon.',
    sideHex: '#00FF41',
    sideAnimMode: 1,
    swatches: ['#0FA83A', '#063D17', '#00FF41', '#B6FFB0', '#0B7A2B'],
    colors: buildZoned('#0FA83A', '#063D17', '#00FF41', '#B6FFB0', '#0B7A2B'),
  },
  {
    id: 'vaporwave_pastel',
    name: 'Vaporwave Pastel',
    category: 'neon_dark',
    desc: 'Hồng, cyan điện tử, tím và xanh mint thập niên 90.',
    sideHex: '#01CDFE',
    sideAnimMode: 2,
    swatches: ['#FF71CE', '#01CDFE', '#B967FF', '#05FFA1', '#FFFB96'],
    colors: buildZoned('#FF71CE', '#01CDFE', '#B967FF', '#05FFA1', '#FFFB96'),
  },
  {
    id: 'crimson_blood',
    name: 'Crimson Blood',
    category: 'neon_dark',
    desc: 'Đỏ thẫm mạnh mẽ, Space đỏ rực và WASD nổi bật.',
    sideHex: '#FF0000',
    sideAnimMode: 4,
    swatches: ['#8B0000', '#2B0000', '#FF1A1A', '#FF4D4D', '#C80000'],
    colors: buildZoned('#8B0000', '#2B0000', '#FF1A1A', '#FF4D4D', '#C80000'),
  },
  {
    id: 'carbon_lime',
    name: 'Carbon Lime',
    category: 'neon_dark',
    desc: 'Xám carbon tối giản điểm nhấn xanh chanh rực rỡ.',
    sideHex: '#B6FF00',
    sideAnimMode: 4,
    swatches: ['#4A4A4A', '#1F1F1F', '#9BE000', '#B6FF00', '#6A9A00'],
    colors: buildZoned('#4A4A4A', '#1F1F1F', '#9BE000', '#B6FF00', '#6A9A00'),
  },

  // ==================== NHÓM 3 — DI SẢN, HỘI HỌA & VĂN HÓA (5 MỚI) ====================
  {
    id: 'gom_chu_dau',
    name: 'Gốm Chu Đậu / Lam Huế',
    category: 'heritage_art',
    isNew: true,
    desc: 'Xanh lam men gốm truyền thống, điểm nhấn vàng kim và đỏ son.',
    sideHex: '#3B74B8',
    sideAnimMode: 4,
    swatches: ['#1B4D89', '#0F3057', '#2E6DA4', '#D4AF37', '#A62639'],
    colors: buildZoned('#1B4D89', '#0F3057', '#2E6DA4', '#D4AF37', '#A62639'),
  },
  {
    id: 'ukiyo_e_wave',
    name: 'Ukiyo-e Great Wave',
    category: 'heritage_art',
    isNew: true,
    desc: 'Sóng lừng Hokusai: xanh Phổ đậm, bọt trắng Space và triện đỏ Nav.',
    sideHex: '#A8DADC',
    sideAnimMode: 1,
    swatches: ['#1D3557', '#264653', '#F1FAEE', '#457B9D', '#E63946'],
    colors: buildZoned('#1D3557', '#264653', '#F1FAEE', '#457B9D', '#E63946'),
  },
  {
    id: 'starry_night_vangogh',
    name: 'Starry Night (Van Gogh)',
    category: 'heritage_art',
    isNew: true,
    desc: 'Bầu trời đêm cobalt điểm trăng sao vàng rực trên Space & WASD.',
    sideHex: '#FBBF24',
    sideAnimMode: 4,
    swatches: ['#1D4ED8', '#0F172A', '#FACC15', '#FEF08A', '#38BDF8'],
    colors: buildZoned('#1D4ED8', '#0F172A', '#FACC15', '#FEF08A', '#38BDF8'),
  },
  {
    id: 'kyoto_matcha',
    name: 'Kyoto Matcha',
    category: 'heritage_art',
    isNew: true,
    desc: 'Trà xanh matcha thanh tịnh, Mod gỗ tối và WASD trắng kem.',
    sideHex: '#8DB56E',
    sideAnimMode: 4,
    swatches: ['#658E4A', '#3E2C23', '#A3C585', '#F5F0DC', '#C84B31'],
    colors: buildZoned('#658E4A', '#3E2C23', '#A3C585', '#F5F0DC', '#C84B31'),
  },
  {
    id: 'hoi_an_silk',
    name: 'Hội An Silk',
    category: 'heritage_art',
    isNew: true,
    desc: 'Lụa vàng cam phố cổ, Space đỏ đèn lồng và Mod tím đêm.',
    sideHex: '#E76F51',
    sideAnimMode: 4,
    swatches: ['#F4A261', '#2B1B2E', '#E63946', '#FFD166', '#F28482'],
    colors: buildZoned('#F4A261', '#2B1B2E', '#E63946', '#FFD166', '#F28482'),
  },

  // ==================== NHÓM 4 — TỐI GIẢN KIẾN TRÚC & VẬT LIỆU (5 MỚI) ====================
  {
    id: 'titanium_brass',
    name: 'Titanium & Brass',
    category: 'architecture',
    isNew: true,
    desc: 'Xám titan lạnh phối đồng thau sang trọng trên Space & Nav.',
    sideHex: '#8C7248',
    sideAnimMode: 4,
    swatches: ['#B8C0CC', '#2F3542', '#C59B57', '#F4F1EA', '#A66E38'],
    colors: buildZoned('#B8C0CC', '#2F3542', '#C59B57', '#F4F1EA', '#A66E38'),
  },
  {
    id: 'slate_bauhaus',
    name: 'Slate Bauhaus',
    category: 'architecture',
    isNew: true,
    desc: 'Hình khối Bauhaus: Esc đỏ, Enter & WASD vàng, Space xanh đậm.',
    sideHex: '#2F3542',
    sideAnimMode: 4,
    swatches: ['#E5E5E5', '#1C1C1C', '#1D4E89', '#EAB308', '#D62828'],
    colors: buildZoned('#E5E5E5', '#1C1C1C', '#1D4E89', '#EAB308', '#D62828', {
      Escape: '#D62828',
      Enter: '#EAB308',
    }),
  },
  {
    id: 'mocha_cream_latte',
    name: 'Mocha Cream Latte',
    category: 'architecture',
    isNew: true,
    desc: 'Kem sữa ấm dịu, Mod espresso đậm và điểm nhấn caramel.',
    sideHex: '#D4A373',
    sideAnimMode: 4,
    swatches: ['#EEDEC5', '#3C2415', '#A46C44', '#FFF9F0', '#C88A5B'],
    colors: buildZoned('#EEDEC5', '#3C2415', '#A46C44', '#FFF9F0', '#C88A5B'),
  },
  {
    id: 'botanical_terracotta',
    name: 'Botanical Terracotta',
    category: 'architecture',
    isNew: true,
    desc: 'Xanh lá thực vật kết hợp đất nung terracotta ấm áp.',
    sideHex: '#BC6C25',
    sideAnimMode: 4,
    swatches: ['#5C7A52', '#8D493A', '#E0AFA0', '#A3B18A', '#DDA15E'],
    colors: buildZoned('#5C7A52', '#8D493A', '#E0AFA0', '#A3B18A', '#DDA15E'),
  },
  {
    id: 'wabi_sabi_mono',
    name: 'Wabi-Sabi Monochrome',
    category: 'architecture',
    isNew: true,
    desc: 'Đơn sắc đá & cát tối giản tuyệt đối, không gây mỏi mắt.',
    sideHex: '#5C5C58',
    sideAnimMode: 4,
    swatches: ['#8E8E8A', '#2C2C2A', '#C8C4BC', '#ECE8E0', '#6B705C'],
    colors: buildZoned('#8E8E8A', '#2C2C2A', '#C8C4BC', '#ECE8E0', '#6B705C'),
  },

  // ==================== NHÓM 5 — GAMING CHUYÊN BIỆT & LÀM VIỆC SÂU (5 MỚI) ====================
  {
    id: 'moba_lane_control',
    name: 'MOBA Lane Control',
    category: 'gaming_focus',
    isNew: true,
    desc: 'Nổi bật Q/W/E/R cyan, phép bổ trợ D/F vàng, đồ 1–6 lục, biến về B tím.',
    sideHex: '#00C8FF',
    sideAnimMode: 1,
    swatches: ['#111827', '#00F0FF', '#FFD60A', '#34D399', '#A78BFA'],
    colors: buildCustom((id) => {
      if (['KeyQ', 'KeyW', 'KeyE', 'KeyR'].includes(id)) return '#00F0FF';
      if (['KeyD', 'KeyF'].includes(id)) return '#FFD60A';
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(id)) return '#34D399';
      if (id === 'KeyB') return '#A78BFA';
      if (id === 'Space') return '#0EA5E9';
      if (NAV_IDS.has(id)) return '#334155';
      if (MOD_IDS.has(id)) return '#475569';
      return '#111827';
    }),
  },
  {
    id: 'rhythm_4k_osu',
    name: 'Rhythm 4K / osu!',
    category: 'gaming_focus',
    isNew: true,
    desc: 'Tắt nền tuyệt đối (#000000), chỉ bật D/F hồng, J/K cyan, Esc đỏ & Space tím.',
    sideHex: '#1E1B4B',
    sideAnimMode: 4,
    swatches: ['#000000', '#FF2E88', '#00E5FF', '#7C3AED', '#EF4444'],
    colors: buildCustom((id) => {
      if (id === 'KeyD' || id === 'KeyF') return '#FF2E88';
      if (id === 'KeyJ' || id === 'KeyK') return '#00E5FF';
      if (id === 'Escape') return '#EF4444';
      if (id === 'Space') return '#7C3AED';
      return '#000000';
    }),
  },
  {
    id: 'sim_racing_cockpit',
    name: 'Sim Racing Cockpit',
    category: 'gaming_focus',
    isNew: true,
    desc: 'Hàng số 1–0 làm dải vòng tua RPM (xanh→vàng→đỏ), Space phanh tay đỏ.',
    sideHex: '#EF4444',
    sideAnimMode: 5,
    swatches: ['#9B1C1C', '#22C55E', '#EAB308', '#EF4444', '#FF8800'],
    colors: buildCustom((id) => {
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(id)) return '#22C55E';
      if (['Digit5', 'Digit6', 'Digit7'].includes(id)) return '#EAB308';
      if (['Digit8', 'Digit9', 'Digit0'].includes(id)) return '#EF4444';
      if (id === 'Space') return '#FF0033';
      if (WASD_ARROW_IDS.has(id)) return '#FF8800';
      if (NAV_IDS.has(id)) return '#EAB308';
      if (MOD_IDS.has(id)) return '#141418';
      return '#9B1C1C';
    }),
  },
  {
    id: 'coding_vim_focus',
    name: 'Coding & Vim Focus',
    category: 'gaming_focus',
    isNew: true,
    desc: 'Chuyên Vim: H/J/K/L vàng, 1–0 xanh dương, Enter lục, Esc/Bksp đỏ.',
    sideHex: '#0F766E',
    sideAnimMode: 4,
    swatches: ['#475569', '#FBBF24', '#60A5FA', '#14B8A6', '#F43F5E'],
    colors: buildCustom((id) => {
      if (['KeyH', 'KeyJ', 'KeyK', 'KeyL'].includes(id)) return '#FBBF24';
      if (DIGIT_IDS.has(id) || NAV_IDS.has(id)) return '#60A5FA';
      if (id === 'Enter') return '#22C55E';
      if (id === 'Escape' || id === 'Backspace') return '#F43F5E';
      if (id === 'Space') return '#334155';
      if (MOD_IDS.has(id)) return '#14B8A6';
      return '#475569';
    }),
  },
  {
    id: 'tactical_agent_split',
    name: 'Tactical Agent Split',
    category: 'gaming_focus',
    isNew: true,
    desc: 'Chia đôi công/thủ: trái ngọc #00E5B0, phải đỏ #FF4655, 4/Shift vàng, WASD/Space trắng.',
    sideHex: '#00E5B0',
    sideAnimMode: 5,
    sideGradient: 'linear-gradient(90deg, #00E5B0 0%, #F8FAFC 50%, #FF4655 100%)',
    swatches: ['#00E5B0', '#FF4655', '#FDE047', '#F8FAFC', '#1F2937'],
    colors: buildCustom((id, x, _row, w) => {
      if (id === 'Digit4' || id === 'ShiftLeft' || id === 'ShiftRight') return '#FDE047';
      if (id === 'Space' || WASD_ARROW_IDS.has(id)) return '#F8FAFC';
      if (NAV_IDS.has(id)) return '#FF4655';
      if (MOD_IDS.has(id)) return '#1F2937';
      if (['Digit1', 'Digit2', 'Digit3', 'Digit5', 'Digit6', 'KeyQ', 'KeyE', 'KeyC', 'KeyX'].includes(id)) return '#00E5B0';
      return x + w / 2 < 7.5 ? '#00E5B0' : '#FF4655';
    }),
  },

  // ==================== NHÓM 6 — RETRO Y2K & MÁY TÍNH CỔ ĐIỂN (5 MỚI) ====================
  {
    id: 'gameboy_dmg',
    name: 'GameBoy Classic DMG',
    category: 'retro_y2k',
    isNew: true,
    desc: 'Màn LCD xanh lục GameBoy 1989 cùng cụm nút A/B tím đậm hoài niệm.',
    sideHex: '#9BBC0F',
    sideAnimMode: 4,
    swatches: ['#8BAC0F', '#6F726C', '#306230', '#8B1E5C', '#9BBC0F'],
    colors: buildZoned('#8BAC0F', '#6F726C', '#306230', '#8B1E5C', '#4A4D48'),
  },
  {
    id: 'windows_95_teal',
    name: 'Windows 95 Teal',
    category: 'retro_y2k',
    isNew: true,
    desc: 'Xám cửa sổ cổ điển, WASD xanh ngọc desktop Win95 và Space navy.',
    sideHex: '#008080',
    sideAnimMode: 4,
    swatches: ['#C0C0C0', '#808080', '#000080', '#008080', '#FFFF00'],
    colors: buildZoned('#C0C0C0', '#808080', '#000080', '#008080', '#FFFF00'),
  },
  {
    id: 'bondi_y2k_imac',
    name: 'Bondi Y2K iMac',
    category: 'retro_y2k',
    isNew: true,
    desc: 'Trắng nhựa trong suốt phối xanh Bondi Blue Y2K và WASD cam.',
    sideHex: '#00A8CC',
    sideAnimMode: 1,
    swatches: ['#EAF6FF', '#0099B8', '#33D1E8', '#FF8C42', '#9B5DE5'],
    colors: buildZoned('#EAF6FF', '#0099B8', '#33D1E8', '#FF8C42', '#9B5DE5'),
  },
  {
    id: 'cyber_amber_crt',
    name: 'Cyber Amber CRT',
    category: 'retro_y2k',
    isNew: true,
    desc: 'Màn hình CRT đơn sắc hổ phách ấm cổ điển cho dân gõ phím đêm.',
    sideHex: '#FF9900',
    sideAnimMode: 4,
    swatches: ['#FFB000', '#2A1800', '#FFD166', '#FFF0C2', '#CC6600'],
    colors: buildZoned('#FFB000', '#2A1800', '#FFD166', '#FFF0C2', '#CC6600'),
  },
  {
    id: 'synth_pop_arcade',
    name: 'Synth Pop Arcade',
    category: 'retro_y2k',
    isNew: true,
    desc: 'Sắc màu máy thùng arcade rực rỡ: xanh dương, vàng, đỏ và cyan.',
    sideHex: '#FFD600',
    sideAnimMode: 2,
    swatches: ['#2979FF', '#FFD600', '#FF1744', '#00E5FF', '#FF4081'],
    colors: buildZoned('#2979FF', '#FFD600', '#FF1744', '#00E5FF', '#FF4081'),
  },

  // ==================== NHÓM 7 — THIÊN NHIÊN, ẨM THỰC & PASTEL DỊU MẮT (9) ====================
  {
    id: 'mint_chocolate',
    name: 'Mint Chocolate',
    category: 'nature_pastel',
    desc: 'Bạc hà tươi mát kết hợp nâu sô-cô-la ấm áp.',
    sideHex: '#2BD9A0',
    sideAnimMode: 4,
    swatches: ['#2BD9A0', '#4A2C1A', '#7A4B2A', '#C8FFE9', '#8B5A3C'],
    colors: buildZoned('#2BD9A0', '#4A2C1A', '#7A4B2A', '#C8FFE9', '#8B5A3C'),
  },
  {
    id: 'cotton_candy',
    name: 'Cotton Candy',
    category: 'nature_pastel',
    desc: 'Hồng kẹo bông kết hợp xanh trời pastel và Space tím nhạt.',
    sideHex: '#FFC8DD',
    sideAnimMode: 4,
    swatches: ['#FFB3D9', '#B5E4FF', '#E8D4FF', '#FFFFFF', '#C7F9CC'],
    colors: buildZoned('#FFB3D9', '#B5E4FF', '#E8D4FF', '#FFFFFF', '#C7F9CC'),
  },
  {
    id: 'forest_cabin',
    name: 'Forest Cabin',
    category: 'nature_pastel',
    desc: 'Xanh rừng cây, nâu gỗ và điểm nhấn vàng chanh neon.',
    sideHex: '#66BB6A',
    sideAnimMode: 4,
    swatches: ['#2E7D32', '#3E2723', '#8D6E3F', '#C6FF00', '#A1887F'],
    colors: buildZoned('#2E7D32', '#3E2723', '#8D6E3F', '#C6FF00', '#A1887F'),
  },
  {
    id: 'warm_paper',
    name: 'Warm Paper',
    category: 'nature_pastel',
    desc: 'Trắng giấy ấm áp dịu mắt cho gõ văn bản và làm việc đêm.',
    sideHex: '#FFB347',
    sideAnimMode: 4,
    swatches: ['#FFF4E0', '#FFD9A0', '#FFE9C2', '#FFB347', '#E6B873'],
    colors: buildZoned('#FFF4E0', '#FFD9A0', '#FFE9C2', '#FFF4E0', '#FFD9A0'),
  },
  {
    id: 'strawberry_matcha',
    name: 'Strawberry Matcha',
    category: 'nature_pastel',
    isNew: true,
    desc: 'Dâu tây sữa hồng kết hợp tầng matcha xanh dịu và Space kem.',
    sideHex: '#FFB3C6',
    sideAnimMode: 4,
    swatches: ['#FFC2D1', '#A3C49A', '#FFF8F0', '#E65C7A', '#7CB342'],
    colors: buildZoned('#FFC2D1', '#A3C49A', '#FFF8F0', '#E65C7A', '#7CB342'),
  },
  {
    id: 'santorini_breeze',
    name: 'Santorini Breeze',
    category: 'nature_pastel',
    isNew: true,
    desc: 'Trắng mây Địa Trung Hải phối xanh mái vòm Hy Lạp và nắng vàng.',
    sideHex: '#0077C8',
    sideAnimMode: 1,
    swatches: ['#DCEEFB', '#0052A5', '#0077C8', '#FFD166', '#E84393'],
    colors: buildZoned('#DCEEFB', '#0052A5', '#0077C8', '#FFD166', '#E84393'),
  },
  {
    id: 'flamingo_palm',
    name: 'Flamingo Palm',
    category: 'nature_pastel',
    isNew: true,
    desc: 'Hồng hạc nhiệt đới, lá cọ xanh thẫm và WASD ngọc lam.',
    sideHex: '#FF758F',
    sideAnimMode: 1,
    swatches: ['#FF8FA3', '#1B4332', '#FFB3C1', '#40E0D0', '#FF9F1C'],
    colors: buildZoned('#FF8FA3', '#1B4332', '#FFB3C1', '#40E0D0', '#FF9F1C'),
  },
  {
    id: 'provence_lavender',
    name: 'Provence Lavender',
    category: 'nature_pastel',
    isNew: true,
    desc: 'Cánh đồng oải hương tím dịu, lá xô thơm xanh xám và nắng vàng.',
    sideHex: '#A78BFA',
    sideAnimMode: 4,
    swatches: ['#B8A1E3', '#4E4266', '#EFE9FA', '#9DC183', '#F4C95D'],
    colors: buildZoned('#B8A1E3', '#4E4266', '#EFE9FA', '#9DC183', '#F4C95D'),
  },
  {
    id: 'glacier_aurora',
    name: 'Glacier Aurora',
    category: 'nature_pastel',
    isNew: true,
    desc: 'Xanh băng ngọc cực quang, Mod đêm lạnh và Space tím cực quang.',
    sideHex: '#2EC4B6',
    sideAnimMode: 1,
    swatches: ['#2EC4B6', '#0B1E33', '#7B2CBF', '#F1F5F9', '#00F5D4'],
    colors: buildZoned('#2EC4B6', '#0B1E33', '#7B2CBF', '#F1F5F9', '#00F5D4'),
  },
];
