import { HERO68_KEYS, hexToRgb } from '../data/hero68Layout';
import { RgbColor } from '../types';

export type DynamicCategoryId =
  | 'cyberpunk'
  | 'cosmos'
  | 'elements'
  | 'seasons'
  | 'heritage'
  | 'bio_pulse'
  | 'retro_optics'
  | 'arcade_life'
  | 'interactive_zen';

export const DYNAMIC_CATEGORIES: { id: DynamicCategoryId; label: string }[] = [
  { id: 'cyberpunk', label: 'A. Cyberpunk & Glitch' },
  { id: 'cosmos', label: 'B. Vũ trụ & Hố đen' },
  { id: 'elements', label: 'C. Đại dương & Lửa' },
  { id: 'seasons', label: 'D. Bốn mùa & Mộng mơ' },
  { id: 'heritage', label: 'E. Á Đông & Di sản' },
  { id: 'bio_pulse', label: 'F. Nhịp tim & Sinh học' },
  { id: 'retro_optics', label: 'G. Retro & Quang học' },
  { id: 'arcade_life', label: 'H. Arcade & Tế bào' },
  { id: 'interactive_zen', label: 'I. Tương tác HE & Zen' },
];

export interface DynamicEffectDef {
  id: string;
  name: string;
  category: DynamicCategoryId;
  tag?: 'new' | 'upgraded';
  desc: string;
  sideHex: string;
  sideAnimMode: 1 | 2 | 4 | 5; // 1=Flow, 2=ColorCycle, 4=Breath, 5=Bounce
  sideMix?: boolean;
  defaultSideBrightness?: number; // 0..4 (defaults to 2)
  defaultSideSpeed?: number; // 0..4 (0 = static, defaults to 2)
  swatches: string[];
  reactive?: boolean;
}

/** 64 Dynamic RGB Effects across 9 styles from aula-hero-68-he-rgb-profiles-v2.md (34 classic/upgraded + 30 new) */
export const HERO68_DYNAMIC_EFFECTS: DynamicEffectDef[] = [
  // ==================== A. CYBERPUNK, GLITCH & NEON (8) ====================
  { id: 'cyberpunk_megacity', name: 'Cyberpunk Megacity', category: 'cyberpunk', desc: 'Cyan & hồng chạy ngược chiều theo hàng; Space tím ổn định, cột Nav nhấp biển hiệu.', sideHex: '#00E5FF', sideAnimMode: 2, sideMix: true, swatches: ['#0A1AFF', '#00E5FF', '#FF2D95'] },
  { id: 'quantum_glitch_matrix', name: 'Quantum Glitch Matrix', category: 'cyberpunk', desc: 'Dải magenta/tím/cyan giật ngang mỗi 0.2s kiểu xé hình, định kỳ lóe trắng 1 hàng.', sideHex: '#FF00FF', sideAnimMode: 5, swatches: ['#FF00FF', '#9B30FF', '#00E5FF', '#FFFFFF'] },
  { id: 'cyber_scanner', name: 'Cyber Scanner', category: 'cyberpunk', desc: 'Tia cyan quét trái→phải 2.7s, tia hồng quét ngược lệch pha; giao nhau chớp trắng.', sideHex: '#00E5FF', sideAnimMode: 5, swatches: ['#0A2A33', '#00E5FF', '#FF2D95', '#FFFFFF'] },
  { id: 'cyberpunk_neon_wave', name: 'Cyberpunk Neon Wave', category: 'cyberpunk', desc: 'Hai sóng sin & cos tím-cyan đan chéo cả trục x và y tạo nút giao thoa neon.', sideHex: '#7A2BFF', sideAnimMode: 1, swatches: ['#7A2BFF', '#00E5FF', '#FF2D95'] },
  { id: 'matrix_overdrive', name: 'Matrix Overdrive', category: 'cyberpunk', desc: 'Cột mã rơi R1→R5 đầu trắng xanh đuôi lục ngắn, kèm ~5% gói lỗi đỏ neon.', sideHex: '#005522', sideAnimMode: 4, defaultSideSpeed: 0, swatches: ['#002B0F', '#00FF66', '#E8FFE8', '#FF2A4D'] },
  { id: 'matrix_amber_rain', name: 'Matrix Amber Rain (Golden Ratio)', category: 'cyberpunk', tag: 'upgraded', desc: 'Tốc độ cột lệch tỉ lệ vàng 1.618, rơi chậm đuôi dài 4–5 hàng kiểu CRT hổ phách.', sideHex: '#FFB000', sideAnimMode: 4, defaultSideSpeed: 0, swatches: ['#1F1100', '#FFB000', '#FFE5A3'] },
  { id: 'tokyo_drift_lights', name: 'Tokyo Drift Tail-Lights', category: 'cyberpunk', desc: 'Đèn hậu đỏ & pha xenon lao ngược chiều từng hàng; mỗi 6s chớp đỏ kiểu đạp phanh.', sideHex: '#FF1A1A', sideAnimMode: 5, swatches: ['#2A2A2A', '#FF1A1A', '#F2F8FF'] },
  { id: 'vhs_tracking_noise', name: 'VHS Tracking Noise', category: 'cyberpunk', tag: 'new', desc: 'Nền than điểm lệch màu R–G–B; định kỳ vạch nhiễu trắng xám trượt R5→R1.', sideHex: '#CFCFCF', sideAnimMode: 5, swatches: ['#0E0E14', '#FF2A2A', '#2AFF5A', '#2A6BFF', '#CFCFCF'] },

  // ==================== B. VŨ TRỤ, THIÊN VĂN & HỐ ĐEN (8) ====================
  { id: 'starfield_twinkle', name: 'Starfield Twinkle', category: 'cosmos', desc: 'Hai tầng sao xa xanh lam chậm & sao gần trắng nhanh trên nền tím đêm, Space ngân hà.', sideHex: '#6EA8FF', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#0B0B2A', '#6EA8FF', '#FFFFFF'] },
  { id: 'hyperspace_hyperdrive', name: 'Hyperspace Hyperdrive', category: 'cosmos', desc: 'Vệt trắng xanh từ G|H giãn ra 2 cạnh tăng tốc dần 4s rồi bùng trắng nhảy bước nhảy.', sideHex: '#FFFFFF', sideAnimMode: 5, swatches: ['#0A2A8A', '#00B4FF', '#FFFFFF'] },
  { id: 'void_galaxy_black_hole', name: 'Void Galaxy Black Hole', category: 'cosmos', desc: 'Tâm đen tuyệt đối quanh B|N, vành sáng vàng-trắng mảnh và dải tím-cyan xoáy hút vào.', sideHex: '#7A2BFF', sideAnimMode: 1, swatches: ['#7A2BFF', '#00E5FF', '#2B4BFF', '#FFE5B4'] },
  { id: 'blood_moon_eclipse', name: 'Blood Moon Eclipse', category: 'cosmos', desc: 'Quầng đỏ cam R1–R3 bị đĩa bóng tối trượt trái→phải che khuất chừa hào quang cam.', sideHex: '#8B0000', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#1A0000', '#8B0000', '#FF5A3C', '#FF9B54'] },
  { id: 'solar_flare_prominence', name: 'Solar Flare & Prominence', category: 'cosmos', desc: 'Lõi vàng trắng phía phải (P/Enter/Nav), cung lửa cam bốc cong R5→R1 vươn sang trái.', sideHex: '#FF8A00', sideAnimMode: 4, swatches: ['#FF1A00', '#FF8A00', '#FFF2A0'] },
  { id: 'meteor_shower_sky', name: 'Meteor Shower', category: 'cosmos', desc: '2–4 sao băng mảnh chéo 45° từ góc trên trái xuống dưới phải, đầu trắng đuôi cyan.', sideHex: '#00B4FF', sideAnimMode: 1, swatches: ['#0B2E6B', '#FFFFFF', '#00B4FF'] },
  { id: 'halleys_twin_comet', name: "Halley's Twin Comet", category: 'cosmos', tag: 'upgraded', desc: 'Sao chổi lớn bay rất chậm chéo Esc→→ lõi trắng chói đuôi cyan-tím rộng 2 hàng, đảo chiều.', sideHex: '#9D4EDD', sideAnimMode: 1, defaultSideSpeed: 1, swatches: ['#090F2E', '#FFFFFF', '#00E5FF', '#9D4EDD'] },
  { id: 'supernova_cosmic_burst', name: 'Supernova Cosmic Burst', category: 'cosmos', desc: 'Xung tròn nổ từ G|H: lõi vàng→vòng cam→mép tím, nghỉ nền đêm 2s rồi lặp lại.', sideHex: '#FFE066', sideAnimMode: 4, swatches: ['#FFE066', '#FF8A3D', '#6A00FF'] },

  // ==================== C. ĐẠI DƯƠNG, LỬA & NGUYÊN TỐ (7) ====================
  { id: 'thunderstorm_lightning', name: 'Thunderstorm Lightning', category: 'elements', desc: 'Tia sét trắng xanh zích zắc phân nhánh R1→R5 chớp kép kèm dội sáng xám xanh.', sideHex: '#B8D4FF', sideAnimMode: 5, swatches: ['#1A1A5E', '#B8D4FF', '#FFFFFF'] },
  { id: 'toxic_biohazard', name: 'Toxic Biohazard', category: 'elements', desc: 'Bong bóng vàng chanh nổi lắc lư R5→R1 trên nền xanh độc, vỡ nhẹ sang 2 phím kề ở R1.', sideHex: '#CCFF00', sideAnimMode: 4, swatches: ['#0B3A00', '#39FF14', '#CCFF00'] },
  { id: 'volcanic_magma_fire', name: 'Volcanic Magma & Fire', category: 'elements', desc: 'Mạch dung nham vàng len từ R5 trên nền đỏ cam sẫm, bắn tia lửa lên R1–R2.', sideHex: '#FF6A00', sideAnimMode: 4, swatches: ['#B81C00', '#FF6A00', '#FFD21F'] },
  { id: 'deep_ocean_abyss', name: 'Deep Ocean Abyss', category: 'elements', desc: 'Gradient biển sâu R1→R5, đốm sinh học cyan nổi chậm kèm gợn nắng mặt nước R1–R2.', sideHex: '#003A70', sideAnimMode: 4, defaultSideSpeed: 0, swatches: ['#0090C8', '#003A70', '#00E5FF'] },
  { id: 'golden_hour_tide', name: 'Golden Hour Tide', category: 'elements', tag: 'new', desc: 'Trời đào-hồng cố định R1–R2; sóng bọt trắng xanh từ R5 dâng lên R3 rồi rút chu kỳ 6s.', sideHex: '#FF9F68', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#FF9F68', '#F48498', '#CAF0F8', '#0077B6'] },
  { id: 'bioluminescent_reef_tide', name: 'Bioluminescent Reef Tide', category: 'elements', tag: 'new', desc: 'Sóng biển đêm cuộn từ Nav sang trái kéo bụi xanh điện & tím, vỡ lấp lánh ở mép trái.', sideHex: '#00F5D4', sideAnimMode: 1, swatches: ['#020B18', '#00F5D4', '#5A189A'] },
  { id: 'coral_daylight_aquarium', name: 'Coral Daylight Aquarium', category: 'elements', tag: 'new', desc: 'Nước ngọc trong sáng ban ngày với 4 cá nhiệt đới bơi ngang & bọt khí nổi từ Space.', sideHex: '#00B4D8', sideAnimMode: 1, defaultSideSpeed: 1, swatches: ['#0096C7', '#00B4D8', '#FF6D00', '#FFD60A', '#C77DFF'] },

  // ==================== D. BỐN MÙA, BẦU TRỜI & MỘNG MƠ (7) ====================
  { id: 'sakura_blossom_drift', name: 'Sakura Blossom Drift', category: 'seasons', desc: 'Cánh anh đào rơi chéo trên phải→dưới trái; mỗi 8s có cơn gió nhẹ thổi nhanh 1.5s.', sideHex: '#FFB3D1', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#4A2A6A', '#FFB3D1', '#FF6FA8'] },
  { id: 'enchanted_fireflies', name: 'Enchanted Fireflies', category: 'seasons', desc: 'Đốm đom đóm vàng và xanh chanh sáng lên rồi trôi chậm trên nền rừng đêm.', sideHex: '#0B3A12', sideAnimMode: 4, defaultSideSpeed: 0, swatches: ['#0B3A12', '#E8FF5A', '#9DFF3C'] },
  { id: 'aurora_borealis', name: 'Aurora Borealis', category: 'seasons', desc: 'Dải lụa cực quang lục, ngọc, tím uốn sóng rèm ánh sáng; R1–R2 rực nhất.', sideHex: '#00C2B8', sideAnimMode: 1, defaultSideSpeed: 1, swatches: ['#00FF9C', '#00C2B8', '#7A52FF'] },
  { id: 'komorebi_sunlight', name: 'Komorebi (Nắng xuyên tán lá)', category: 'seasons', tag: 'new', desc: 'Phong cách ban ngày siêu dịu: nền xanh lá rêu điểm mảng nắng vàng kem đung đưa chậm.', sideHex: '#52B788', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#2D6A4F', '#52B788', '#FFF3B0', '#FFE066'] },
  { id: 'autumn_maple_gust', name: 'Autumn Maple Gust', category: 'seasons', tag: 'new', desc: 'Nền gỗ ấm; đợt lá phong đỏ, cam cháy, vàng mật quét xiên trái→phải theo gió biến thiên.', sideHex: '#E85D04', sideAnimMode: 1, defaultSideSpeed: 1, swatches: ['#2B1B12', '#B22222', '#E85D04', '#FAA307'] },
  { id: 'arctic_iceberg_crack', name: 'Arctic Iceberg Crack', category: 'seasons', tag: 'new', desc: 'Nền băng trắng xanh, đáy R5 biển sâu; đường nứt cyan tách từ Space/G rồi hàn băng lại.', sideHex: '#00F5FF', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#E0F4F8', '#A8DADC', '#1D3557', '#00F5FF'] },
  { id: 'soap_bubble_iridescence', name: 'Soap Bubble Iridescence', category: 'seasons', tag: 'new', desc: 'Nền trời sữa nhạt, 3 quầng màng dầu pastel hồng đào, ngọc, lavender giao thoa cực êm.', sideHex: '#FFD6E0', sideAnimMode: 1, defaultSideSpeed: 1, swatches: ['#DCEEFB', '#FFD6E0', '#B8F2E6', '#DEC9FF', '#FFF3B0'] },

  // ==================== E. NGHỆ THUẬT Á ĐÔNG, DI SẢN & VĂN HÓA (6 MỚI) ====================
  { id: 'kintsugi_porcelain_crack', name: 'Kintsugi Porcelain Crack', category: 'heritage', tag: 'new', desc: 'Sứ trắng ngà tĩnh; vết nứt vàng kim bò zích zắc 4→R→F→G→B→Space, lóe ấm rồi phai dần.', sideHex: '#D4AF37', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#EDE6DA', '#D4AF37', '#FFE699'] },
  { id: 'sumi_e_ink_wash', name: 'Sumi-e Ink Wash', category: 'heritage', tag: 'new', desc: 'Giấy dó trắng ấm; giọt mực tàu xanh đen loang thấm nước (hỗ trợ gõ phím), Esc/Enter đỏ son.', sideHex: '#3A4350', sideAnimMode: 4, defaultSideBrightness: 1, defaultSideSpeed: 0, swatches: ['#E8E2D5', '#1B2028', '#3A4350', '#C83E37'], reactive: true },
  { id: 'hoi_an_lantern_river', name: 'Hội An Lantern River', category: 'heritage', tag: 'new', desc: 'Sông đêm xanh chàm; cụm đèn lồng màu trôi cực chậm phải→trái R2–R4, R5 phản chiếu sóng.', sideHex: '#FFB703', sideAnimMode: 1, defaultSideSpeed: 1, swatches: ['#0B162C', '#FFB703', '#E63946', '#FB8500', '#FF70A6'] },
  { id: 'dragon_dance_ribbon', name: 'Dragon Dance Ribbon', category: 'heritage', tag: 'new', desc: 'Thân rồng 10 phím đầu vàng thân đỏ vảy cam uốn lượn R1–R4, chạm biên bùng pháo vàng.', sideHex: '#FFE066', sideAnimMode: 5, swatches: ['#1C0909', '#FFE066', '#D90429', '#F77F00'] },
  { id: 'stained_glass_cathedral', name: 'Stained Glass Cathedral', category: 'heritage', tag: 'new', desc: '5 mảng kính màu ruby, sapphire, hổ phách, lục bảo, tím bừng sáng khi vệt nắng quét qua.', sideHex: '#E6A817', sideAnimMode: 1, defaultSideSpeed: 1, swatches: ['#9B111E', '#0F52BA', '#E6A817', '#006B3C', '#5D3A9B'] },
  { id: 'midnight_lotus_rain', name: 'Midnight Lotus Rain', category: 'heritage', tag: 'new', desc: 'Ao đêm xanh rêu; giọt mưa bạc tạo 2 vòng sóng mảnh đồng tâm, thoảng lá sen ngọc & nụ hồng.', sideHex: '#2A9D8F', sideAnimMode: 4, defaultSideSpeed: 0, swatches: ['#062121', '#B8F2E6', '#2A9D8F', '#F4A2B8'] },

  // ==================== F. NHỊP TIM, SINH HỌC & QUANG PHỔ (6) ====================
  { id: 'love_heartbeat', name: 'Love Heartbeat', category: 'bio_pulse', desc: 'Đập nhịp đôi lub-dub ~72 BPM lan tròn từ G|H (nhịp 2 mạnh sáng hơn nhịp 1 rồi nghỉ).', sideHex: '#FF2D95', sideAnimMode: 4, swatches: ['#FF2D95', '#FF8AC0', '#FFFFFF'] },
  { id: 'cyber_ecg_monitor', name: 'Cyber ECG Monitor', category: 'bio_pulse', tag: 'upgraded', desc: 'Màn hình điện tim y tế tối; 1 tia ECG mảnh quét R2–R4 với đỉnh nhọn QRS trắng tại G/H.', sideHex: '#00FFAA', sideAnimMode: 5, swatches: ['#05131A', '#00FFAA', '#FF1060', '#FFFFFF'] },
  { id: 'shift_to_heart', name: 'Shift to Heart', category: 'bio_pulse', tag: 'upgraded', desc: 'Chuẩn hóa hình tim đối xứng 68 phím: nửa trái Shift→G rồi bung nửa phải H→Shift phải.', sideHex: '#FF2D95', sideAnimMode: 4, swatches: ['#1A0A1A', '#FF69B4', '#FF2D95'], reactive: true },
  { id: 'dna_neon_helix', name: 'DNA Neon Helix', category: 'bio_pulse', desc: 'Hai sóng sin cyan & magenta xoắn chéo 5 hàng; điểm giao sáng trắng như liên kết bazơ.', sideHex: '#00E5FF', sideAnimMode: 1, swatches: ['#00E5FF', '#FF1493', '#FFFFFF'] },
  { id: 'phoenix_feather_rebirth', name: 'Phoenix Feather Rebirth', category: 'bio_pulse', desc: 'Tro đỏ âm ỉ ở R5; hai cánh lửa bung chữ V đối xứng từ tâm Space quét lên Esc/Insert.', sideHex: '#FFB300', sideAnimMode: 5, swatches: ['#2B0A00', '#FF3B00', '#FFB300'] },
  { id: 'submarine_sonar_radar', name: 'Submarine Sonar Radar', category: 'bio_pulse', desc: 'Tia radar quay 360° quanh G|H mờ hàm mũ kèm mục tiêu ẩn (blip) chớp hổ phách 2 nhịp.', sideHex: '#00FF7F', sideAnimMode: 1, defaultSideSpeed: 1, swatches: ['#002B1A', '#00FF7F', '#FF9F1C'] },

  // ==================== G. RETRO ANALOG, CƠ KHÍ & QUANG HỌC (7) ====================
  { id: 'synthwave_80s_sunset', name: 'Synthwave 80s Sunset', category: 'retro_optics', desc: 'R1 tím, R2–R3 hồng, R4–R5 cam vàng kèm vạch lưới cyan chạy phối cảnh R5→R3.', sideHex: '#FF3CAC', sideAnimMode: 1, swatches: ['#7A00FF', '#FF3CAC', '#FFB300', '#00E5FF'] },
  { id: 'prism_rainbow', name: 'Prism Rainbow', category: 'retro_optics', desc: 'Dải cầu vồng HSV 360° mượt mà chạy chéo từ góc trên trái xuống dưới phải.', sideHex: '#00E5FF', sideAnimMode: 2, sideMix: true, swatches: ['#FF3B3B', '#FFD21F', '#22E03A', '#00E5FF', '#9B30FF'] },
  { id: 'rgb_chroma_plasma', name: 'RGB Chroma Plasma', category: 'retro_optics', desc: '3 dao động ghép theo x, y và bán kính từ G|H xoay sắc HSV liên tục như chất lỏng màu.', sideHex: '#FF00FF', sideAnimMode: 2, sideMix: true, swatches: ['#FF0080', '#00FF80', '#0080FF', '#FFD700'] },
  { id: 'nixie_tube_counter', name: 'Nixie Tube Warm Counter', category: 'retro_optics', tag: 'new', desc: 'Đồng đen cổ điển; hàng số 1–0 cháy sợi đốt cam đếm từng giây có độ nguội dây tóc.', sideHex: '#FF6B00', sideAnimMode: 4, defaultSideBrightness: 1, defaultSideSpeed: 0, swatches: ['#140B06', '#FF6B00', '#FFD8A8', '#4A2511'] },
  { id: 'oscilloscope_lissajous', name: 'Oscilloscope Lissajous', category: 'retro_optics', tag: 'new', desc: 'Chấm phốt pho xanh lục vẽ quỹ đạo số 8 (tỉ lệ 3:2) quanh G|H để lại đuôi lưu ảnh 8 phím.', sideHex: '#39FF9C', sideAnimMode: 4, defaultSideSpeed: 0, swatches: ['#03120D', '#39FF9C', '#0B6E4F'] },
  { id: 'noir_film_projector', name: 'Noir 16mm Film Projector', category: 'retro_optics', tag: 'new', desc: 'Tông sepia cổ điển rung nhẹ 24fps kèm vệt xước dọc 1 cột và hạt bụi sáng ngẫu nhiên.', sideHex: '#B8A890', sideAnimMode: 4, defaultSideBrightness: 1, defaultSideSpeed: 1, swatches: ['#1C1814', '#B8A890', '#FFF8E7'] },
  { id: 'prism_refraction_beam', name: 'Prism Refraction Beam', category: 'retro_optics', tag: 'new', desc: 'Tia trắng từ Tab chạm lăng kính T/Y/F/G/H/V/B tách thành 5 tia quang phổ đung đưa sang Nav.', sideHex: '#FFFFFF', sideAnimMode: 2, sideMix: true, defaultSideSpeed: 1, swatches: ['#FFFFFF', '#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF'] },

  // ==================== H. ARCADE, GAME CỔ ĐIỂN & TỰ ĐỘNG TẾ BÀO (5) ====================
  { id: 'arcade_pixel_equalizer', name: 'Arcade Pixel Equalizer', category: 'arcade_life', tag: 'upgraded', desc: '14 cột VU meter nhảy xanh→vàng→đỏ; cột C15 (Nav) đo mức năng lượng trung bình toàn phím.', sideHex: '#FFD21F', sideAnimMode: 5, swatches: ['#22E03A', '#FFD21F', '#FF3B3B'] },
  { id: 'pinball_multiball', name: 'Pinball Arcade Multiball', category: 'arcade_life', tag: 'new', desc: '2 flipper hất 3 bi bạc nảy quanh bàn phím, chớp màu bumper và tăng vạch điểm cột Nav.', sideHex: '#FF2A85', sideAnimMode: 5, swatches: ['#FFFFFF', '#FF2A85', '#00E5FF', '#FFD60A'] },
  { id: 'tetris_line_clear', name: 'Tetris Line Clear', category: 'arcade_life', tag: 'new', desc: 'Khối T/L/I/O rơi từ R1→R5 lấp đầy hàng dưới, chớp trắng 2 nhịp khi ăn dòng rồi dồn xuống.', sideHex: '#00F0F0', sideAnimMode: 1, swatches: ['#00F0F0', '#F0F000', '#A000F0', '#00F000', '#F00000'] },
  { id: 'snake_classic_lcd', name: 'Snake Classic LCD', category: 'arcade_life', tag: 'new', desc: 'Màn LCD xanh Nokia; con rắn xanh tự bò săn mồi đỏ nhấp nháy khắp bàn phím.', sideHex: '#9EF01A', sideAnimMode: 4, defaultSideSpeed: 0, swatches: ['#0E2410', '#9EF01A', '#FF3B3B'] },
  { id: 'conway_game_of_life', name: "Conway's Game of Life", category: 'arcade_life', tag: 'new', desc: 'Tự động tế bào Conway trên lưới 68 phím: tế bào mới ngọc, già sang tím, tự thả glider ở Q/W/A.', sideHex: '#7209B7', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#080B14', '#06D6A0', '#7209B7'] },

  // ==================== I. TƯƠNG TÁC GÕ PHÍM, RAPID TRIGGER (HE) & ZEN (10) ====================
  { id: 'ripple_touch', name: 'Ripple Touch', category: 'interactive_zen', desc: 'Bấm sơ đồ hoặc gõ để tạo tới 12 gợn sóng cyan; 2 sóng giao thoa sáng trắng ngọc.', sideHex: '#00B4FF', sideAnimMode: 1, swatches: ['#001040', '#00B4FF', '#DDFBFF'], reactive: true },
  { id: 'neon_breath', name: 'Neon Breath', category: 'interactive_zen', desc: 'Toàn bàn phím thở êm chu kỳ 3.8s giữa tím neon và xanh cyan.', sideHex: '#A100FF', sideAnimMode: 4, defaultSideSpeed: 1, swatches: ['#A100FF', '#00F0FF', '#5577FF'] },
  { id: 'rapid_trigger_thermal', name: 'Rapid Trigger Thermal Gauge', category: 'interactive_zen', tag: 'new', desc: 'Gõ phím làm nóng dần xanh ngọc→vàng→đỏ nóng chảy; cột Nav (PgDn→Ins) đo tốc độ APM.', sideHex: '#00F5D4', sideAnimMode: 4, swatches: ['#0D1117', '#00F5D4', '#FFD60A', '#FF3B00'], reactive: true },
  { id: 'typewriter_stamp', name: 'Typewriter Mechanical Stamp', category: 'interactive_zen', tag: 'new', desc: 'Nền đèn bàn ấm; gõ phím bùng trắng hổ phách, chạy con trỏ R1; Enter giật về Esc chớp ding Nav.', sideHex: '#FFB74D', sideAnimMode: 4, defaultSideBrightness: 1, defaultSideSpeed: 0, swatches: ['#1A140F', '#FFF3D6', '#FFB74D'], reactive: true },
  { id: 'domino_chain_reaction', name: 'Domino Chain Reaction', category: 'interactive_zen', tag: 'new', desc: 'Gõ phím tạo hiệu ứng đổ domino cam→vàng lan 2 hướng cùng hàng (~45ms/phím) rồi dựng lại.', sideHex: '#FFD166', sideAnimMode: 5, swatches: ['#18121E', '#FF6B00', '#FFD166'], reactive: true },
  { id: 'dual_side_fighting_vs', name: 'Dual-Side Fighting VS', category: 'interactive_zen', tag: 'new', desc: 'Chia đôi tại G|H: trái xanh băng, phải đỏ lửa; gõ bên nào bắn chưởng tóe trắng đẩy ranh giới.', sideHex: '#00B4D8', sideAnimMode: 5, swatches: ['#00B4D8', '#FF4500', '#FFFFFF'], reactive: true },
  { id: 'candlelight_cozy_study', name: 'Candlelight Cozy Study', category: 'interactive_zen', tag: 'new', desc: 'Nâu ấm cực tối, tâm F/G/H/J tỏa ánh nến vàng rung nhẹ theo gió — hoàn hảo gõ đêm.', sideHex: '#FFB74D', sideAnimMode: 4, defaultSideBrightness: 1, defaultSideSpeed: 1, swatches: ['#2A170B', '#FFB74D', '#FFE0B2'], reactive: true },
  { id: 'japanese_zen_sand', name: 'Japanese Zen Sand Garden', category: 'interactive_zen', tag: 'new', desc: 'Cát xám dịu với rãnh bóng uốn sóng cực chậm quanh 2 hòn đá rêu cố định (E/R/D/F & J/K/N/M).', sideHex: '#7F7970', sideAnimMode: 4, defaultSideBrightness: 1, defaultSideSpeed: 0, swatches: ['#C9C2B6', '#7F7970', '#4A5D4E'] },
  { id: 'breathing_pomodoro', name: 'Breathing Pomodoro 25/5', category: 'interactive_zen', tag: 'new', desc: '25p tập trung chàm dịu (Nav đo tiến trình 4 nấc) → 5p nghỉ xanh bạc hà thở nhịp 4–7–8.', sideHex: '#52B788', sideAnimMode: 4, defaultSideBrightness: 1, defaultSideSpeed: 1, swatches: ['#0E1A2B', '#52B788', '#95D5B2'] },
  { id: 'bpm_metronome_sync', name: 'BPM Metronome & Tap Sync', category: 'interactive_zen', tag: 'new', desc: 'Nhịp 120 BPM (chỉnh bằng thanh Tốc độ): phách 1 bùng vàng trắng, phách 2–4 xanh, Nav đếm 4/4.', sideHex: '#FFE066', sideAnimMode: 4, swatches: ['#0B1020', '#FFE066', '#FFFFFF', '#1D4ED8'] },
];

const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const mix = (a: RgbColor, b: RgbColor, t: number): RgbColor => {
  const u = Math.max(0, Math.min(1, t));
  return [clamp(a[0] + (b[0] - a[0]) * u), clamp(a[1] + (b[1] - a[1]) * u), clamp(a[2] + (b[2] - a[2]) * u)];
};
const scale = (c: RgbColor, f: number): RgbColor => [clamp(c[0] * f), clamp(c[1] * f), clamp(c[2] * f)];

function hsv(h: number, s: number, v: number): RgbColor {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] =
    hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] : hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x];
  return [clamp((r + m) * 255), clamp((g + m) * 255), clamp((b + m) * 255)];
}

function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const NAV_IDS_ORDER = ['PageDown', 'PageUp', 'Delete', 'Insert']; // bottom -> top 4-step meter
const NAV_SET = new Set(NAV_IDS_ORDER);
const R1_CARRIAGE = ['Escape', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace'];
const DIGIT_ROW = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];

const HEART_LEFT = ['ShiftLeft', 'KeyZ', 'KeyA', 'KeyW', 'Digit3', 'Digit4', 'KeyR', 'KeyF', 'KeyG'];
const HEART_RIGHT = ['KeyH', 'KeyJ', 'KeyU', 'Digit8', 'Digit9', 'KeyI', 'KeyK', 'KeyM', 'ShiftRight'];
const KINTSUGI_PATH = ['Digit4', 'KeyR', 'KeyF', 'KeyG', 'KeyB', 'Space'];
const PRISM_KEYS = new Set(['KeyT', 'KeyY', 'KeyF', 'KeyG', 'KeyH', 'KeyV', 'KeyB']);
const ZEN_STONES = new Set(['KeyE', 'KeyR', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyN', 'KeyM']);

// Precomputed 5x15 grid mapping for Snake, Tetris, Conway's Game of Life
const GRID_W = 15;
const GRID_H = 5;

interface KeyPulse { keyId: string; cx: number; row: number; birth: number; side: 'L' | 'R' }

export class Hero68DynamicEngine {
  private pulses: KeyPulse[] = [];
  private keyHeat = new Map<string, number>();
  private pressTimestamps: number[] = [];
  private activeId: string | null = null;
  private elapsed = 0;

  // Interactive states
  private carriagePos = 1;
  private enterDingAt = -10;
  private vsDivider = 6.75;

  // Conway's Game of Life state (5x15)
  private lifeGrid: number[] = [];
  private lifeAge: number[] = [];
  private lifeLastStep = -1;

  // Snake state (5x15)
  private snakeBody: [number, number][] = [];
  private snakeFood: [number, number] = [10, 2];
  private snakeLastStep = -1;

  constructor() {
    this.resetAutomata();
  }

  private resetAutomata() {
    this.lifeGrid = new Array(GRID_W * GRID_H).fill(0);
    this.lifeAge = new Array(GRID_W * GRID_H).fill(0);
    // Initial glider + blinker seed
    for (const [gx, gy] of [[2, 0], [3, 1], [1, 2], [2, 2], [3, 2], [9, 1], [10, 1], [11, 1], [7, 3], [8, 3], [8, 4]]) {
      this.lifeGrid[gy * GRID_W + gx] = 1;
      this.lifeAge[gy * GRID_W + gx] = 1;
    }
    this.lifeLastStep = -1;

    this.snakeBody = [[5, 2], [4, 2], [3, 2], [2, 2], [1, 2]];
    this.snakeFood = [11, 1];
    this.snakeLastStep = -1;
  }

  public setEffect(id: string | null) {
    this.activeId = id;
    this.pulses = [];
    this.keyHeat.clear();
    this.pressTimestamps = [];
    this.carriagePos = 1;
    this.enterDingAt = -10;
    this.vsDivider = 6.75;
    this.resetAutomata();
  }

  public triggerKey(keyId: string) {
    const k = HERO68_KEYS.find((x) => x.id === keyId);
    if (!k) return;
    const cx = k.x + k.w / 2;
    const side: 'L' | 'R' = cx < 6.75 ? 'L' : 'R';
    this.pulses.push({ keyId, cx, row: k.row, birth: this.elapsed, side });
    if (this.pulses.length > 16) this.pulses.shift();

    // Thermal heat & APM tracking
    const prevHeat = this.keyHeat.get(keyId) ?? 0;
    this.keyHeat.set(keyId, Math.min(1, prevHeat + 0.45));
    this.pressTimestamps.push(this.elapsed);
    if (this.pressTimestamps.length > 40) this.pressTimestamps.shift();

    // Typewriter carriage
    if (keyId === 'Enter') {
      this.carriagePos = 0;
      this.enterDingAt = this.elapsed;
    } else {
      this.carriagePos = (this.carriagePos + 1) % R1_CARRIAGE.length;
    }

    // Fighting VS divider tug-of-war
    this.vsDivider = Math.max(2.5, Math.min(12.5, this.vsDivider + (side === 'L' ? 0.55 : -0.55)));
  }

  private stepLife(stepIdx: number) {
    if (stepIdx <= this.lifeLastStep) return;
    const steps = Math.min(4, stepIdx - this.lifeLastStep);
    for (let s = 0; s < steps; s++) {
      const next = new Array(GRID_W * GRID_H).fill(0);
      let aliveCount = 0;
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          let nb = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = (x + dx + GRID_W) % GRID_W;
              const ny = (y + dy + GRID_H) % GRID_H;
              nb += this.lifeGrid[ny * GRID_W + nx];
            }
          }
          const cur = this.lifeGrid[y * GRID_W + x];
          const alive = cur ? nb === 2 || nb === 3 : nb === 3;
          next[y * GRID_W + x] = alive ? 1 : 0;
          this.lifeAge[y * GRID_W + x] = alive ? Math.min(10, this.lifeAge[y * GRID_W + x] + 1) : 0;
          if (alive) aliveCount++;
        }
      }
      this.lifeGrid = next;
      // Auto-spawn glider at Q/W/A if stagnant
      if (aliveCount < 5 || (stepIdx + s) % 24 === 0) {
        const ox = Math.floor(hash01(stepIdx + s * 3.1) * 8) + 1;
        for (const [dx, dy] of [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]) {
          const idx = dy * GRID_W + ((ox + dx) % GRID_W);
          this.lifeGrid[idx] = 1;
          this.lifeAge[idx] = 1;
        }
      }
    }
    this.lifeLastStep = stepIdx;
  }

  private stepSnake(stepIdx: number) {
    if (stepIdx <= this.snakeLastStep) return;
    const steps = Math.min(3, stepIdx - this.snakeLastStep);
    for (let s = 0; s < steps; s++) {
      const [hx, hy] = this.snakeBody[0];
      const [fx, fy] = this.snakeFood;
      const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const occ = new Set(this.snakeBody.slice(0, -1).map(([x, y]) => `${x},${y}`));
      let best: [number, number] = [(hx + 1) % GRID_W, hy];
      let bestDist = Infinity;
      for (const [dx, dy] of dirs) {
        const nx = (hx + dx + GRID_W) % GRID_W;
        const ny = (hy + dy + GRID_H) % GRID_H;
        if (occ.has(`${nx},${ny}`)) continue;
        const dist = Math.abs(nx - fx) + Math.abs(ny - fy);
        if (dist < bestDist) {
          bestDist = dist;
          best = [nx, ny];
        }
      }
      this.snakeBody.unshift(best);
      if (best[0] === fx && best[1] === fy) {
        if (this.snakeBody.length > 9) this.snakeBody.pop();
        const seed = stepIdx * 13 + s * 7;
        this.snakeFood = [Math.floor(hash01(seed) * GRID_W), Math.floor(hash01(seed + 1.7) * GRID_H)];
      } else {
        this.snakeBody.pop();
      }
    }
    this.snakeLastStep = stepIdx;
  }

  /**
   * Renders one 68-key RGB frame.
   * - `simTime`: already speed-accumulated simulation clock (seconds), so speed=0 freezes smoothly!
   * - `brightness`: 0..1 (0 returns all pure [0,0,0] = LED keys OFF!)
   */
  public renderFrame(id: string, simTime: number, brightness: number, speedMultiplier = 1.0): Record<string, RgbColor> {
    const ts = simTime * (speedMultiplier === 1.0 ? 1.0 : Math.max(0, speedMultiplier));
    const dt = Math.max(0, Math.min(0.2, ts - this.elapsed));
    this.elapsed = ts;
    const br = Math.max(0, Math.min(1, brightness));
    const out: Record<string, RgbColor> = {};

    // Key LED Brightness = 0 -> ALL 68 keys completely OFF [0,0,0]!
    if (br <= 0.001) {
      for (const k of HERO68_KEYS) out[k.id] = [0, 0, 0];
      return out;
    }

    // Decay per-key thermal heat & trim expired pulses
    if (dt > 0) {
      for (const [kId, h] of this.keyHeat.entries()) {
        const nh = h - dt * 0.42;
        if (nh <= 0.01) this.keyHeat.delete(kId);
        else this.keyHeat.set(kId, nh);
      }
      this.pulses = this.pulses.filter((p) => ts - p.birth < 2.2);
      this.pressTimestamps = this.pressTimestamps.filter((pt) => ts - pt < 3.0);
      this.vsDivider += (6.75 - this.vsDivider) * Math.min(1, dt * 0.28);
    }

    // Step automata only when active
    if (id === 'conway_game_of_life') this.stepLife(Math.floor(ts / 0.35));
    if (id === 'snake_classic_lcd') this.stepSnake(Math.floor(ts / 0.16));

    // Precompute equalizer average for C15 Nav column
    let eqAvg = 0;
    if (id === 'arcade_pixel_equalizer') {
      for (let col = 0; col < 14; col++) eqAvg += Math.sin(ts * 3.8 + col * 0.9) * 0.5 + 0.5;
      eqAvg /= 14;
    }

    // Precompute Pinball 3 balls
    const balls =
      id === 'pinball_multiball'
        ? [0, 1, 2].map((b) => {
            const bx = Math.abs((((ts * (4.8 + b * 1.3) + b * 5.1) % 28) - 14));
            const by = Math.abs((((ts * (2.6 + b * 0.8) + b * 2.3) % 8) - 4));
            return { x: bx, y: by };
          })
        : [];

    const white: RgbColor = [255, 255, 255];

    for (let i = 0; i < HERO68_KEYS.length; i++) {
      const k = HERO68_KEYS[i];
      const cx = k.x + k.w / 2;
      const gx = Math.min(GRID_W - 1, Math.floor(cx));
      const nx = cx / 16;
      const ny = k.row / 4;
      let c: RgbColor = [0, 0, 0];

      switch (id) {
        // ==================== A. CYBERPUNK, GLITCH & NEON ====================
        case 'cyberpunk_megacity': {
          if (k.id === 'Space') {
            c = hexToRgb('#7A2BFF');
          } else if (NAV_SET.has(k.id)) {
            const blink = Math.sin(ts * 5.2 + k.row * 1.6) > 0;
            c = blink ? hexToRgb('#FF2D95') : hexToRgb('#00E5FF');
          } else {
            const dir = k.row % 2 === 0 ? 1 : -1;
            const p = (((nx * 2.2 - dir * ts * 0.7) % 1) + 1) % 1;
            c = p < 0.5 ? mix(hexToRgb('#0A1AFF'), hexToRgb('#00E5FF'), p * 2) : mix(hexToRgb('#00E5FF'), hexToRgb('#FF2D95'), (p - 0.5) * 2);
          }
          break;
        }
        case 'quantum_glitch_matrix': {
          const step = Math.floor(ts * 5);
          const tear = ((step * 3 + k.row * 5) % 3) - 1;
          const pick = (step * 7 + k.row * 3 + Math.floor(Math.max(0, cx + tear) / 3)) % 4;
          const flashRow = step % 20 === 0 && k.row === (step / 20) % 5;
          c = flashRow ? white : [hexToRgb('#FF00FF'), hexToRgb('#9B30FF'), hexToRgb('#00E5FF'), hexToRgb('#280A44')][pick];
          break;
        }
        case 'cyber_scanner': {
          const x1 = (Math.sin(ts * ((Math.PI * 2) / 2.7)) * 0.5 + 0.5) * 16;
          const x2 = (Math.sin(ts * ((Math.PI * 2) / 2.7) + Math.PI) * 0.5 + 0.5) * 16;
          const d1 = Math.exp(-Math.pow((cx - x1) * 0.9, 2));
          const d2 = Math.exp(-Math.pow((cx - x2) * 0.9, 2));
          if (d1 > 0.55 && d2 > 0.55) {
            c = white;
          } else {
            c = mix(hexToRgb('#0A2A33'), hexToRgb('#00E5FF'), d1);
            c = mix(c, hexToRgb('#FF2D95'), d2);
          }
          break;
        }
        case 'cyberpunk_neon_wave': {
          const w = Math.sin(nx * 5 + ny * 3 - ts * 1.6) * Math.cos(nx * 3 - ny * 4 + ts * 1.2);
          const p = w * 0.5 + 0.5;
          c = p < 0.5 ? mix(hexToRgb('#7A2BFF'), hexToRgb('#00E5FF'), p * 2) : mix(hexToRgb('#00E5FF'), hexToRgb('#FF2D95'), (p - 0.5) * 2);
          break;
        }
        case 'matrix_overdrive': {
          const col = Math.round(cx);
          const colSpeed = 1.4 + ((col * 37) % 10) * 0.16;
          const cycle = Math.floor((ts * colSpeed + col * 1.7) / 7);
          const head = (ts * colSpeed + col * 1.7) % 7;
          const dist = head - k.row;
          const isError = hash01(col * 17 + cycle * 23) < 0.06;
          if (dist >= 0 && dist < 0.8) c = isError ? hexToRgb('#FF2A4D') : hexToRgb('#E8FFE8');
          else if (dist >= 0.8 && dist < 3.8) c = mix(isError ? hexToRgb('#FF2A4D') : hexToRgb('#00FF66'), hexToRgb('#002B0F'), (dist - 0.8) / 3.0);
          else c = hexToRgb('#002B0F');
          break;
        }
        case 'matrix_amber_rain': {
          const col = Math.round(cx);
          const colSpeed = 0.55 + ((col * 1.6180339) % 1) * 0.65;
          const head = (ts * colSpeed + col * 2.1) % 9.5;
          const dist = head - k.row;
          if (dist >= 0 && dist < 0.75) c = hexToRgb('#FFE5A3');
          else if (dist >= 0.75 && dist < 5.8) c = mix(hexToRgb('#FFB000'), hexToRgb('#1F1100'), (dist - 0.75) / 5.05);
          else c = hexToRgb('#1F1100');
          break;
        }
        case 'tokyo_drift_lights': {
          const brake = (ts % 6) > 5.55;
          if (brake) {
            c = hexToRgb('#FF1A1A');
          } else {
            const dir = k.row % 2 === 0 ? 1 : -1;
            const p = (((nx - dir * ts * 1.15 + k.row * 0.27) % 1) + 1) % 1;
            if (p < 0.14) c = hexToRgb('#F2F8FF');
            else if (p < 0.32) c = hexToRgb('#FF1A1A');
            else c = hexToRgb('#2A2A2A');
          }
          break;
        }
        case 'vhs_tracking_noise': {
          const trackCycle = ts % 4.5;
          const barRow = trackCycle < 1.1 ? 4 - (trackCycle / 1.1) * 4.5 : -10;
          const onBar = Math.abs(k.row - barRow) < 0.65;
          if (onBar) {
            const ch = (Math.floor(cx) + Math.floor(ts * 18)) % 4;
            c = [hexToRgb('#CFCFCF'), hexToRgb('#FF2A2A'), hexToRgb('#2AFF5A'), hexToRgb('#2A6BFF')][ch];
          } else {
            const glitch = hash01(Math.floor(ts * 10) * 19 + i * 7);
            if (glitch > 0.94) c = [hexToRgb('#FF2A2A'), hexToRgb('#2AFF5A'), hexToRgb('#2A6BFF')][i % 3];
            else c = hexToRgb('#0E0E14');
          }
          break;
        }

        // ==================== B. VŨ TRỤ, THIÊN VĂN & HỐ ĐEN ====================
        case 'starfield_twinkle': {
          const bg = hexToRgb('#0B0B2A');
          const farStar = Math.max(0, Math.sin(ts * 1.1 + i * 5.7) - 0.68) / 0.32;
          const nearStar = Math.max(0, Math.sin(ts * 3.1 + i * 11.3) * Math.sin(ts * 1.7 + i * 2.9) - 0.72) / 0.28;
          c = mix(bg, hexToRgb('#6EA8FF'), farStar * 0.85);
          if (nearStar > 0) c = mix(c, white, nearStar);
          if (k.id === 'Space') c = mix(c, hexToRgb('#2B3E80'), 0.35);
          break;
        }
        case 'hyperspace_hyperdrive': {
          const cyc = ts % 4.4;
          const d = Math.abs(cx - 6.75) / 8.25;
          if (cyc > 4.0) {
            c = mix(hexToRgb('#00B4FF'), white, 1 - (cyc - 4.0) / 0.4);
          } else {
            const accel = 1 + cyc * 1.4;
            const wave = Math.pow(Math.max(0, Math.sin(d * 6.5 - ts * 2.6 * accel)), 4);
            c = NAV_SET.has(k.id) ? mix(hexToRgb('#0A2A8A'), white, wave * 0.5) : mix(hexToRgb('#0A2A8A'), mix(hexToRgb('#00B4FF'), white, d), wave);
          }
          break;
        }
        case 'void_galaxy_black_hole': {
          const dx = cx - 7.0;
          const dy = (k.row - 3.0) * 1.65;
          const r = Math.hypot(dx, dy);
          if (r < 1.15) {
            c = [4, 4, 12];
          } else if (r < 1.85) {
            c = hexToRgb('#FFE5B4');
          } else {
            const ang = Math.atan2(dy, dx) + r * 0.7 - ts * 1.5;
            const p = Math.sin(ang * 2) * 0.5 + 0.5;
            c = p < 0.5 ? mix(hexToRgb('#2B4BFF'), hexToRgb('#7A2BFF'), p * 2) : mix(hexToRgb('#7A2BFF'), hexToRgb('#00E5FF'), (p - 0.5) * 2);
          }
          break;
        }
        case 'blood_moon_eclipse': {
          if (k.row <= 2) {
            const discX = (((ts * 0.18) % 1.4) - 0.2) * 16;
            const moonD = Math.abs(cx - 7.5);
            const discD = Math.abs(cx - discX);
            if (discD < 2.2) c = hexToRgb('#1A0000');
            else if (discD < 3.1 && moonD < 4.5) c = hexToRgb('#FF9B54');
            else c = mix(hexToRgb('#8B0000'), hexToRgb('#FF5A3C'), Math.max(0, 1 - moonD / 6));
          } else {
            c = hexToRgb('#3D0000');
          }
          break;
        }
        case 'solar_flare_prominence': {
          const dRight = Math.hypot((cx - 14) / 5.5, (k.row - 2) / 3);
          const core = Math.exp(-dRight * dRight * 1.5);
          const arc = Math.max(0, Math.sin(ny * 5 + ts * 2.2 - nx * 2.2));
          c = core > 0.52 ? mix(hexToRgb('#FF8A00'), hexToRgb('#FFF2A0'), (core - 0.52) / 0.48) : mix(hexToRgb('#FF1A00'), hexToRgb('#FF8A00'), arc);
          break;
        }
        case 'meteor_shower_sky': {
          const bg = hexToRgb('#0B2E6B');
          const tail = hexToRgb('#00B4FF');
          let hit = 0;
          for (let m = 0; m < 3; m++) {
            const p = (ts * (0.68 + m * 0.17) + m * 0.37) % 1.5;
            const d = p - (nx + ny) * 0.5;
            if (d >= 0 && d < 0.24) hit = Math.max(hit, 1 - d / 0.24);
          }
          c = hit > 0.72 ? mix(tail, white, (hit - 0.72) / 0.28) : mix(bg, tail, hit);
          break;
        }
        case 'halleys_twin_comet': {
          const bg = hexToRgb('#090F2E');
          const cycle = Math.floor(ts * 0.22);
          const prog = (ts * 0.22) % 1;
          const reverse = cycle % 2 === 1;
          const headX = reverse ? 16 - prog * 20 : -2 + prog * 20;
          const headY = prog * 5;
          const dx = reverse ? cx - headX : headX - cx;
          const dy = headY - k.row;
          if (Math.hypot(cx - headX, (k.row - headY) * 1.3) < 1.2) {
            c = white;
          } else if (dx >= 0 && dx < 9.5 && Math.abs(dy - dx * 0.25) < 1.15) {
            const u = dx / 9.5;
            c = u < 0.45 ? mix(hexToRgb('#00E5FF'), hexToRgb('#9D4EDD'), u / 0.45) : mix(hexToRgb('#9D4EDD'), bg, (u - 0.45) / 0.55);
          } else {
            c = bg;
          }
          break;
        }
        case 'supernova_cosmic_burst': {
          const cyc = ts % 4.5;
          if (cyc > 2.5) {
            c = hexToRgb('#0C061C');
          } else {
            const d = Math.hypot((cx - 6.75) / 8, (k.row - 2) / 3);
            const wave = (cyc / 2.5) * 1.45;
            const delta = d - wave;
            if (Math.abs(delta) < 0.22) c = hexToRgb('#FFE066');
            else if (delta < 0 && delta > -0.55) c = mix(hexToRgb('#FF8A3D'), hexToRgb('#6A00FF'), -delta / 0.55);
            else c = hexToRgb('#1A0836');
          }
          break;
        }

        // ==================== C. ĐẠI DƯƠNG, LỬA & NGUYÊN TỐ ====================
        case 'thunderstorm_lightning': {
          const bg = hexToRgb('#1A1A5E');
          const cyc = Math.floor(ts * 0.85);
          const win = (ts * 0.85) % 1;
          const baseCol = 2 + ((cyc * 5) % 11);
          const zigCol = baseCol + ((k.row % 2 === 0 ? 1 : -1) * (cyc % 2 === 0 ? 0.8 : -0.8));
          const isMain = Math.abs(cx - zigCol) < 1.1;
          const isBranch = k.row >= 2 && Math.abs(cx - (zigCol + 2.2)) < 0.9;
          const doubleFlash = win < 0.08 || (win > 0.13 && win < 0.2);
          if ((isMain || isBranch) && doubleFlash) c = white;
          else if (win >= 0.2 && win < 0.36) c = mix(bg, hexToRgb('#B8D4FF'), 0.45 * (1 - (win - 0.2) / 0.16));
          else c = bg;
          break;
        }
        case 'toxic_biohazard': {
          const bg = hexToRgb('#0B3A00');
          const wobble = Math.sin(ts * 2.5 + k.row * 1.4) * 0.6;
          const bubble = Math.sin((ny + ts * 0.55) * 6 + (cx + wobble) * 1.2) * 0.5 + 0.5;
          const pop = k.row === 0 && bubble > 0.65 ? 1 : 0;
          c = pop ? hexToRgb('#CCFF00') : bubble > 0.72 ? mix(hexToRgb('#39FF14'), hexToRgb('#CCFF00'), (bubble - 0.72) / 0.28) : mix(bg, hexToRgb('#39FF14'), bubble * 0.7);
          break;
        }
        case 'volcanic_magma_fire': {
          const rise = Math.sin((ny + ts * 0.55) * 5 + Math.sin(nx * 6 + ts)) * 0.5 + 0.5;
          const spark = k.row <= 1 && hash01(Math.floor(ts * 4) * 31 + i) > 0.94 ? 1 : 0;
          const heat = Math.min(1, (1 - ny * 0.55) * rise + (k.row === 4 ? 0.35 : 0));
          c = spark ? hexToRgb('#FFD21F') : heat > 0.66 ? mix(hexToRgb('#FF6A00'), hexToRgb('#FFD21F'), (heat - 0.66) / 0.34) : mix(hexToRgb('#B81C00'), hexToRgb('#FF6A00'), heat / 0.66);
          break;
        }
        case 'deep_ocean_abyss': {
          const base = mix(hexToRgb('#0090C8'), hexToRgb('#003A70'), ny);
          const bio = Math.max(0, Math.sin(ny * 4 + ts * 0.7 + cx * 1.1) - 0.65) / 0.35;
          const caustic = k.row <= 1 ? Math.max(0, Math.sin(cx * 1.6 + ts * 2.1 + k.row) - 0.65) * 0.55 : 0;
          c = mix(mix(base, hexToRgb('#00E5FF'), bio), white, caustic);
          break;
        }
        case 'golden_hour_tide': {
          if (k.row === 0) c = hexToRgb('#FF9F68');
          else if (k.row === 1) c = hexToRgb('#F48498');
          else {
            const tideRow = 4.2 - (Math.sin(ts * ((Math.PI * 2) / 6)) * 0.5 + 0.5) * 2.1;
            const d = k.row - tideRow;
            if (Math.abs(d) < 0.55) c = hexToRgb('#CAF0F8');
            else if (d > 0) c = hexToRgb('#0077B6');
            else c = mix(hexToRgb('#F48498'), hexToRgb('#0077B6'), 0.45);
          }
          break;
        }
        case 'bioluminescent_reef_tide': {
          const bg = hexToRgb('#020B18');
          const waveX = 17 - ((ts * 4.2) % 20);
          const d = cx - waveX;
          if (waveX < 2.2 && cx < 2.8) {
            const sparkle = hash01(Math.floor(ts * 12) * 13 + i) > 0.45 ? 1 : 0.3;
            c = mix(bg, hexToRgb('#00F5D4'), sparkle);
          } else if (d >= 0 && d < 4.5) {
            c = d < 1.5 ? mix(hexToRgb('#00F5D4'), hexToRgb('#5A189A'), d / 1.5) : mix(hexToRgb('#5A189A'), bg, (d - 1.5) / 3.0);
          } else {
            c = bg;
          }
          break;
        }
        case 'coral_daylight_aquarium': {
          c = mix(hexToRgb('#00B4D8'), hexToRgb('#0096C7'), ny);
          // Bubbles rising from Space to 6/7
          const bubY = 4 - ((ts * 1.4) % 4.6);
          if (Math.abs(cx - 6.8) < 1.1 && Math.abs(k.row - bubY) < 0.55) {
            c = white;
          } else {
            // 3 colorful tropical fish swimming back & forth
            const fishes: { x: number; row: number; hex: string }[] = [
              { x: Math.abs(((ts * 2.2) % 30) - 15), row: 1, hex: '#FF6D00' },
              { x: Math.abs(((ts * 1.7 + 9) % 30) - 15), row: 2, hex: '#FFD60A' },
              { x: Math.abs(((ts * 2.6 + 19) % 30) - 15), row: 3, hex: '#C77DFF' },
            ];
            for (const f of fishes) {
              if (k.row === f.row && Math.abs(cx - f.x) < 1.15) {
                c = hexToRgb(f.hex);
                break;
              }
            }
          }
          break;
        }

        // ==================== D. BỐN MÙA, BẦU TRỜI & MỘNG MƠ ====================
        case 'sakura_blossom_drift': {
          const bg = hexToRgb('#4A2A6A');
          const gust = (ts % 8) < 1.5 ? 2.1 : 1.0;
          const diag = (((nx * 2 + ny * 1.4 + ts * 0.42 * gust + k.row * 0.22) % 1) + 1) % 1;
          const p = Math.exp(-Math.pow((diag - 0.5) * 5, 2));
          c = mix(bg, mix(hexToRgb('#FF6FA8'), hexToRgb('#FFB3D1'), p), p);
          break;
        }
        case 'enchanted_fireflies': {
          const bg = hexToRgb('#0B3A12');
          const w = Math.sin(ts * 1.2 + cx * 0.9) * Math.cos(ts * 0.95 + k.row * 1.8);
          const p = Math.max(0, (w - 0.35) / 0.65);
          c = mix(bg, i % 2 === 0 ? hexToRgb('#E8FF5A') : hexToRgb('#9DFF3C'), p);
          break;
        }
        case 'aurora_borealis': {
          const p = Math.sin(nx * 4.5 + ts * 0.65 + ny * 0.8) * 0.5 + 0.5;
          const topBoost = Math.max(0.35, 1 - ny * 0.55);
          const col = p < 0.5 ? mix(hexToRgb('#00FF9C'), hexToRgb('#00C2B8'), p * 2) : mix(hexToRgb('#00C2B8'), hexToRgb('#7A52FF'), (p - 0.5) * 2);
          c = scale(col, topBoost);
          break;
        }
        case 'komorebi_sunlight': {
          const bg = mix(hexToRgb('#2D6A4F'), hexToRgb('#52B788'), Math.sin(nx * 3 + ny * 2) * 0.5 + 0.5);
          const sun = Math.sin(nx * 3.5 - ny * 1.8 + Math.sin(ts * 0.55) * 1.8) * Math.cos(nx * 2 + ts * 0.35);
          const p = Math.max(0, (sun - 0.25) / 0.75);
          c = mix(bg, p > 0.6 ? hexToRgb('#FFF3B0') : hexToRgb('#FFE066'), p * 0.85);
          break;
        }
        case 'autumn_maple_gust': {
          const bg = hexToRgb('#2B1B12');
          const wind = ts * 0.55 + Math.sin(ts * 0.4) * 0.6;
          const wave = (((nx * 1.8 - wind + ny * 0.55) % 1) + 1) % 1;
          const leaf = Math.exp(-Math.pow((wave - 0.5) * 4.5, 2));
          const col = i % 3 === 0 ? hexToRgb('#B22222') : i % 3 === 1 ? hexToRgb('#E85D04') : hexToRgb('#FAA307');
          c = mix(bg, col, leaf);
          break;
        }
        case 'arctic_iceberg_crack': {
          if (k.row === 4) {
            c = hexToRgb('#1D3557');
          } else {
            const bg = mix(hexToRgb('#E0F4F8'), hexToRgb('#A8DADC'), ny);
            const prog = Math.sin(ts * 0.55) * 0.5 + 0.5;
            const dFromCenter = Math.hypot((cx - 6.75) / 8, (k.row - 3.2) / 3.5);
            const onCrack = Math.abs(Math.abs(cx - 6.75) - (3.5 - k.row) * 2.1) < 1.05 && dFromCenter < prog * 1.15;
            c = onCrack ? hexToRgb('#00F5FF') : bg;
          }
          break;
        }
        case 'soap_bubble_iridescence': {
          const base = hexToRgb('#DCEEFB');
          const p1 = Math.sin(nx * 3.2 + ts * 0.35 + ny * 1.5) * 0.5 + 0.5;
          const p2 = Math.cos(nx * 2.4 - ts * 0.28 + ny * 2.8) * 0.5 + 0.5;
          const ringA = mix(hexToRgb('#FFD6E0'), hexToRgb('#B8F2E6'), p1);
          const ringB = mix(hexToRgb('#DEC9FF'), hexToRgb('#FFF3B0'), p2);
          c = mix(base, mix(ringA, ringB, 0.5), 0.72);
          break;
        }

        // ==================== E. NGHỆ THUẬT Á ĐÔNG, DI SẢN & VĂN HÓA ====================
        case 'kintsugi_porcelain_crack': {
          const porcelain = hexToRgb('#EDE6DA');
          const idx = KINTSUGI_PATH.indexOf(k.id);
          if (idx >= 0) {
            const cyc = (ts * 0.35) % 2.4;
            if (cyc < 1.2) {
              const reach = (cyc / 1.2) * (KINTSUGI_PATH.length + 0.5);
              c = idx <= reach ? mix(hexToRgb('#D4AF37'), hexToRgb('#FFE699'), Math.max(0, 1 - Math.abs(reach - idx))) : porcelain;
            } else {
              const fade = 1 - (cyc - 1.2) / 1.2;
              c = mix(porcelain, hexToRgb('#D4AF37'), fade);
            }
          } else {
            c = porcelain;
          }
          break;
        }
        case 'sumi_e_ink_wash': {
          if (k.id === 'Escape' || k.id === 'Enter') {
            c = hexToRgb('#C83E37');
          } else {
            const paper = hexToRgb('#E8E2D5');
            let ink = 0;
            // Auto slow ink drop every 3s
            const autoAge = ts % 3.2;
            const autoX = 3 + ((Math.floor(ts / 3.2) * 5) % 10);
            const autoY = (Math.floor(ts / 3.2) * 2) % 4;
            const ad = Math.hypot(cx - autoX, (k.row - autoY) * 1.4);
            if (ad < autoAge * 2.2) ink = Math.max(ink, (1 - autoAge / 3.2) * Math.max(0, 1 - ad / 4.2));
            for (const p of this.pulses) {
              const age = ts - p.birth;
              const pd = Math.hypot(cx - p.cx, (k.row - p.row) * 1.4);
              if (pd < age * 3.5 + 1) ink = Math.max(ink, (1 - age / 2.2) * Math.max(0, 1 - pd / 4.5));
            }
            c = ink > 0.55 ? mix(hexToRgb('#3A4350'), hexToRgb('#1B2028'), (ink - 0.55) / 0.45) : mix(paper, hexToRgb('#3A4350'), ink / 0.55);
          }
          break;
        }
        case 'hoi_an_lantern_river': {
          const river = hexToRgb('#0B162C');
          const lanternColors = ['#FFB703', '#E63946', '#FB8500', '#FF70A6'].map(hexToRgb);
          c = river;
          for (let l = 0; l < 4; l++) {
            const lx = 17 - (((ts * 0.85 + l * 4.5) % 18));
            const ly = 1 + (l % 3);
            if (k.row === ly && Math.abs(cx - lx) < 1.2) {
              c = lanternColors[l];
              break;
            }
            if (k.row === 4 && Math.abs(cx - lx) < 1.5) {
              const shimmer = 0.28 + 0.16 * Math.sin(ts * 4 + l);
              c = mix(river, lanternColors[l], shimmer);
            }
          }
          break;
        }
        case 'dragon_dance_ribbon': {
          const bg = hexToRgb('#1C0909');
          const headT = ts * 2.4;
          const pingPong = Math.abs(((headT % 28) - 14)) + 1;
          const turning = pingPong < 2.2 || pingPong > 13.8;
          c = bg;
          for (let seg = 0; seg < 10; seg++) {
            const st = headT - seg * 0.35;
            const sx = Math.abs(((st % 28) - 14)) + 1;
            const sy = 1.6 + Math.sin(st * 0.9) * 1.3;
            if (Math.hypot(cx - sx, (k.row - sy) * 1.2) < 1.0) {
              c = seg === 0 ? hexToRgb('#FFE066') : seg < 7 ? hexToRgb('#D90429') : hexToRgb('#F77F00');
              break;
            }
          }
          if (turning && Math.hypot(cx - pingPong, k.row - 1.5) < 2.4 && hash01(Math.floor(ts * 12) + i) > 0.5) {
            c = hexToRgb('#FFE066');
          }
          break;
        }
        case 'stained_glass_cathedral': {
          const panes = ['#9B111E', '#0F52BA', '#E6A817', '#006B3C', '#5D3A9B'].map(hexToRgb);
          const paneIdx = Math.min(4, Math.floor((cx / 16) * 5));
          const isSeam = Math.abs(((cx / 16) * 5) - Math.round((cx / 16) * 5)) < 0.08;
          const sunProg = ((ts * 0.22) % 1.4) - 0.2;
          const beam = Math.exp(-Math.pow(((nx * 0.75 + ny * 0.25) - sunProg) * 5, 2));
          c = isSeam ? [10, 10, 14] : mix(scale(panes[paneIdx], 0.45), mix(panes[paneIdx], hexToRgb('#FFF4D2'), 0.45), beam);
          break;
        }
        case 'midnight_lotus_rain': {
          const pond = hexToRgb('#062121');
          c = pond;
          // Static subtle lotus pads & pink bud
          if (k.id === 'KeyE' || k.id === 'KeyR' || k.id === 'KeyJ' || k.id === 'KeyK') c = mix(pond, hexToRgb('#2A9D8F'), 0.45);
          if (k.id === 'KeyF' || k.id === 'KeyL') c = mix(pond, hexToRgb('#F4A2B8'), 0.35 + 0.25 * Math.sin(ts * 0.8));
          // 2 concentric silver raindrop ripples
          for (let r = 0; r < 2; r++) {
            const age = (ts * 0.65 + r * 0.5) % 1.2;
            const cyc = Math.floor((ts * 0.65 + r * 0.5) / 1.2);
            const rx = 2 + hash01(cyc * 13 + r * 5) * 12;
            const ry = hash01(cyc * 19 + r * 9) * 4;
            const d = Math.hypot(cx - rx, (k.row - ry) * 1.4);
            const ring1 = Math.exp(-Math.pow((d - age * 5.2) * 2.2, 2));
            const ring2 = Math.exp(-Math.pow((d - Math.max(0, age - 0.22) * 5.2) * 2.2, 2)) * 0.55;
            const glow = Math.max(ring1, ring2) * (1 - age / 1.2);
            c = mix(c, hexToRgb('#B8F2E6'), glow);
          }
          break;
        }

        // ==================== F. NHỊP TIM, SINH HỌC & QUANG PHỔ ====================
        case 'love_heartbeat': {
          const d = Math.hypot((cx - 6.75) / 8, (k.row - 2) / 3);
          const cyc = (ts * 1.2) % 1.5;
          const beat1 = Math.exp(-Math.pow((cyc - 0.16 - d * 0.22) * 11, 2)) * 0.72;
          const beat2 = Math.exp(-Math.pow((cyc - 0.44 - d * 0.22) * 10, 2));
          const b = Math.min(1, beat1 + beat2);
          c = mix(hexToRgb('#FF2D95'), b > 0.72 ? white : hexToRgb('#FF8AC0'), b);
          break;
        }
        case 'cyber_ecg_monitor': {
          const bg = hexToRgb('#05131A');
          const scanX = ((ts * 5.5) % 18) - 1;
          const trail = scanX - cx;
          // Sharp QRS waveform centered at G/H (x=6.75)
          const qrs = cx > 5.8 && cx < 7.8 ? (cx < 6.8 ? 1 : 3) : 2;
          if (trail >= 0 && trail < 6.5 && k.row === qrs) {
            const fade = 1 - trail / 6.5;
            const isPeak = Math.abs(cx - 6.75) < 1.0 && trail < 1.5;
            c = isPeak ? white : mix(bg, hexToRgb('#00FFAA'), fade);
          } else {
            c = bg;
          }
          break;
        }
        case 'shift_to_heart': {
          const bg = hexToRgb('#1A0A1A');
          const phase = (ts * 5.2) % (HEART_LEFT.length + HEART_RIGHT.length + 5);
          const li = HEART_LEFT.indexOf(k.id);
          const ri = HEART_RIGHT.indexOf(k.id);
          if (phase >= HEART_LEFT.length + HEART_RIGHT.length) {
            c = li >= 0 || ri >= 0 ? hexToRgb('#FF2D95') : bg;
          } else if (li >= 0 && phase >= li) {
            c = Math.abs(phase - li) < 1.4 ? hexToRgb('#FF69B4') : hexToRgb('#FF2D95');
          } else if (ri >= 0 && phase >= HEART_LEFT.length + ri) {
            const rStep = phase - HEART_LEFT.length;
            c = Math.abs(rStep - ri) < 1.4 ? hexToRgb('#FF69B4') : hexToRgb('#FF2D95');
          } else {
            c = bg;
          }
          break;
        }
        case 'dna_neon_helix': {
          const y1 = 2 + Math.sin(nx * Math.PI * 2 + ts * 1.8) * 1.8;
          const y2 = 2 - Math.sin(nx * Math.PI * 2 + ts * 1.8) * 1.8;
          const d1 = Math.exp(-Math.pow((k.row - y1) * 1.4, 2));
          const d2 = Math.exp(-Math.pow((k.row - y2) * 1.4, 2));
          if (d1 > 0.55 && d2 > 0.55) c = white;
          else if (d1 >= d2) c = mix([8, 12, 24], hexToRgb('#00E5FF'), d1);
          else c = mix([8, 12, 24], hexToRgb('#FF1493'), d2);
          break;
        }
        case 'phoenix_feather_rebirth': {
          const distCenter = Math.abs(cx - 6.875) / 8.5;
          const wingY = 4 - distCenter * 3.8 + Math.sin(ts * 2.5 - distCenter * 2) * 0.45;
          const d = Math.exp(-Math.pow((k.row - wingY) * 1.2, 2));
          c = k.row === 4 && distCenter < 0.3 ? hexToRgb('#FF3B00') : mix(hexToRgb('#2B0A00'), mix(hexToRgb('#FF3B00'), hexToRgb('#FFB300'), d), d);
          break;
        }
        case 'submarine_sonar_radar': {
          const ang = (Math.atan2((k.row - 2) * 1.5, cx - 6.75) + Math.PI) / (Math.PI * 2);
          const sweep = (ts * 0.35) % 1;
          const diff = (((sweep - ang) % 1) + 1) % 1;
          c = diff < 0.55 ? mix(hexToRgb('#00FF7F'), hexToRgb('#002B1A'), diff / 0.55) : hexToRgb('#002B1A');
          // Amber radar blip pulsing twice after sweep passes
          if ((k.id === 'KeyE' || k.id === 'KeyL') && diff < 0.25 && Math.sin(diff * 28) > 0) {
            c = hexToRgb('#FF9F1C');
          }
          break;
        }

        // ==================== G. RETRO ANALOG, CƠ KHÍ & QUANG HỌC ====================
        case 'synthwave_80s_sunset': {
          const persp = Math.pow(((ny + ts * 0.45) % 0.6) / 0.6, 1.8);
          const grid = persp < 0.14 && k.row >= 2;
          if (grid) c = hexToRgb('#00E5FF');
          else if (k.row === 0) c = hexToRgb('#7A00FF');
          else if (k.row <= 2) c = hexToRgb('#FF3CAC');
          else c = hexToRgb('#FFB300');
          break;
        }
        case 'prism_rainbow': {
          c = hsv(nx * 240 + ny * 120 - ts * 90, 1, 1);
          break;
        }
        case 'rgb_chroma_plasma': {
          const r = Math.hypot((cx - 6.75) / 16, (k.row - 2) / 4);
          const v = Math.sin(nx * 6 + ts) + Math.sin(ny * 6 - ts * 1.2) + Math.sin(r * 9 + ts * 1.5);
          c = hsv(v * 60 + ts * 45, 1, 1);
          break;
        }
        case 'nixie_tube_counter': {
          const bg = hexToRgb('#140B06');
          const dIdx = DIGIT_ROW.indexOf(k.id);
          if (dIdx >= 0) {
            const cur = ts % 10;
            const delta = ((cur - dIdx) + 10) % 10;
            if (delta < 0.9) c = mix(hexToRgb('#FFD8A8'), hexToRgb('#FF6B00'), delta / 0.9);
            else if (delta < 2.4) c = mix(hexToRgb('#FF6B00'), bg, (delta - 0.9) / 1.5);
            else c = bg;
          } else if (k.id === 'Enter' || k.id === 'Backspace') {
            c = hexToRgb('#4A2511');
          } else {
            c = bg;
          }
          break;
        }
        case 'oscilloscope_lissajous': {
          const bg = hexToRgb('#03120D');
          c = bg;
          for (let seg = 0; seg < 10; seg++) {
            const lt = ts * 2.2 - seg * 0.08;
            const lx = 6.75 + Math.sin(lt * 3) * 6.2;
            const ly = 2.0 + Math.sin(lt * 2) * 1.85;
            if (Math.hypot(cx - lx, (k.row - ly) * 1.3) < 0.95) {
              c = seg === 0 ? hexToRgb('#39FF9C') : mix(hexToRgb('#39FF9C'), hexToRgb('#0B6E4F'), seg / 9);
              break;
            }
          }
          break;
        }
        case 'noir_film_projector': {
          const flicker = 0.85 + 0.15 * Math.sin(Math.floor(ts * 24) * 3.7);
          const scratchCol = Math.floor(ts * 1.8) % 15;
          const isScratch = Math.abs(cx - scratchCol) < 0.55 && hash01(Math.floor(ts * 6)) > 0.65;
          const dust = hash01(Math.floor(ts * 16) * 29 + i) > 0.985;
          if (dust || isScratch) c = hexToRgb('#FFF8E7');
          else c = scale(mix(hexToRgb('#1C1814'), hexToRgb('#B8A890'), 0.3 + 0.25 * (1 - ny)), flicker);
          break;
        }
        case 'prism_refraction_beam': {
          if (PRISM_KEYS.has(k.id)) {
            c = [190, 215, 255];
          } else if (cx < 5.5) {
            c = k.row === 1 || k.row === 2 ? (Math.abs(k.row - 1.5) < 0.6 ? white : [12, 14, 18]) : [10, 12, 16];
          } else {
            const sway = Math.sin(ts * 0.7) * 0.55;
            const spectrum = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF'].map(hexToRgb);
            const band = Math.max(0, Math.min(4, Math.round(k.row + sway)));
            c = spectrum[band];
          }
          break;
        }

        // ==================== H. ARCADE, GAME CỔ ĐIỂN & TỰ ĐỘNG TẾ BÀO ====================
        case 'arcade_pixel_equalizer': {
          if (NAV_SET.has(k.id)) {
            const navIdx = NAV_IDS_ORDER.indexOf(k.id);
            const activeLevels = Math.round(eqAvg * 4);
            c = navIdx < activeLevels ? (navIdx >= 3 ? hexToRgb('#FF3B3B') : navIdx >= 2 ? hexToRgb('#FFD21F') : hexToRgb('#22E03A')) : [10, 12, 16];
          } else {
            const col = Math.min(13, Math.floor(cx));
            const level = 1.0 + (Math.sin(ts * 3.8 + col * 0.9) * 0.5 + 0.5) * 4.0;
            const rowFromBot = 4 - k.row;
            if (rowFromBot > level) c = [10, 12, 16];
            else if (rowFromBot <= 1) c = hexToRgb('#22E03A');
            else if (rowFromBot <= 2) c = hexToRgb('#FFD21F');
            else c = hexToRgb('#FF3B3B');
          }
          break;
        }
        case 'pinball_multiball': {
          const bg = [12, 10, 22] as RgbColor;
          if (NAV_SET.has(k.id)) {
            const scoreStep = Math.floor(ts * 1.4) % 5;
            c = NAV_IDS_ORDER.indexOf(k.id) < scoreStep ? hexToRgb('#FFD60A') : bg;
          } else if (k.id === 'ShiftLeft' || k.id === 'AltLeft' || k.id === 'ShiftRight' || k.id === 'ControlRight') {
            c = hexToRgb('#00E5FF');
          } else {
            c = bg;
            for (const b of balls) {
              const d = Math.hypot(cx - b.x, (k.row - b.y) * 1.25);
              if (d < 0.95) { c = white; break; }
              if (d < 1.8) { c = [hexToRgb('#FF2A85'), hexToRgb('#00E5FF'), hexToRgb('#FFD60A')][i % 3]; }
            }
          }
          break;
        }
        case 'tetris_line_clear': {
          const bg = [10, 12, 18] as RgbColor;
          const colors = ['#00F0F0', '#F0F000', '#A000F0', '#00F000', '#F00000'].map(hexToRgb);
          const cyc = ts % 5.0;
          if (cyc > 4.2 && k.row >= 3) {
            c = Math.floor(cyc * 12) % 2 === 0 ? white : bg;
          } else if (k.row === 4 && cx < cyc * 4.2) {
            c = colors[Math.floor(cx / 3) % colors.length];
          } else {
            // Falling tetromino piece
            const pieceIdx = Math.floor(ts / 1.4) % 4;
            const px = 2 + pieceIdx * 3;
            const py = ((ts % 1.4) / 1.4) * 4;
            const inPiece = (Math.abs(cx - px) < 1.2 && Math.abs(k.row - py) < 0.7) || (Math.abs(cx - px) < 0.6 && Math.abs(k.row - (py - 1)) < 0.6);
            c = inPiece ? colors[pieceIdx] : bg;
          }
          break;
        }
        case 'snake_classic_lcd': {
          const bg = hexToRgb('#0E2410');
          if (gx === this.snakeFood[0] && k.row === this.snakeFood[1]) {
            c = Math.sin(ts * 10) > 0 ? hexToRgb('#FF3B3B') : bg;
          } else {
            const onSnake = this.snakeBody.some(([sx, sy]) => sx === gx && sy === k.row);
            c = onSnake ? hexToRgb('#9EF01A') : bg;
          }
          break;
        }
        case 'conway_game_of_life': {
          const idx = k.row * GRID_W + gx;
          const alive = this.lifeGrid[idx] === 1;
          const age = this.lifeAge[idx] ?? 0;
          c = alive ? mix(hexToRgb('#06D6A0'), hexToRgb('#7209B7'), Math.min(1, (age - 1) / 5)) : hexToRgb('#080B14');
          break;
        }

        // ==================== I. TƯƠNG TÁC GÕ PHÍM, RAPID TRIGGER (HE) & ZEN ====================
        case 'ripple_touch': {
          const bg = hexToRgb('#001040');
          let energy = 0;
          let hits = 0;
          for (const p of this.pulses) {
            const age = ts - p.birth;
            if (age > 1.7) continue;
            const d = Math.hypot(cx - p.cx, (k.row - p.row) * 1.4);
            const ring = Math.exp(-Math.pow((d - age * 7.5) * 1.15, 2)) * (1 - age / 1.7);
            if (ring > 0.32) hits++;
            energy = Math.max(energy, ring);
          }
          if (this.pulses.length === 0) {
            const d0 = Math.hypot(cx - 6.75, (k.row - 2) * 1.4);
            energy = Math.exp(-Math.pow((d0 - ((ts * 4) % 9)) * 1.1, 2)) * 0.85;
          }
          c = hits >= 2 ? mix(hexToRgb('#00B4FF'), hexToRgb('#DDFBFF'), 0.85) : mix(bg, hexToRgb('#00B4FF'), energy);
          break;
        }
        case 'neon_breath': {
          const p = Math.sin(ts * ((Math.PI * 2) / 3.8)) * 0.5 + 0.5;
          c = mix(hexToRgb('#A100FF'), hexToRgb('#00F0FF'), p);
          break;
        }
        case 'rapid_trigger_thermal': {
          const bg = hexToRgb('#0D1117');
          if (NAV_SET.has(k.id)) {
            const apmLevel = Math.min(4, Math.ceil((this.pressTimestamps.length / 10) * 4));
            const navIdx = NAV_IDS_ORDER.indexOf(k.id);
            c = navIdx < apmLevel ? (navIdx >= 3 ? hexToRgb('#FF3B00') : navIdx >= 2 ? hexToRgb('#FFD60A') : hexToRgb('#00F5D4')) : bg;
          } else {
            let h = this.keyHeat.get(k.id) ?? 0;
            if (this.keyHeat.size === 0 && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(k.id)) {
              h = Math.sin(ts * 2.5 + i) * 0.5 + 0.5;
            }
            if (h <= 0.02) c = bg;
            else if (h < 0.5) c = mix(hexToRgb('#00F5D4'), hexToRgb('#FFD60A'), h * 2);
            else c = mix(hexToRgb('#FFD60A'), hexToRgb('#FF3B00'), (h - 0.5) * 2);
          }
          break;
        }
        case 'typewriter_stamp': {
          const bg = hexToRgb('#1A140F');
          const ding = ts - this.enterDingAt < 0.45;
          if (ding && NAV_SET.has(k.id)) {
            c = hexToRgb('#FFB74D');
          } else if (R1_CARRIAGE[this.carriagePos] === k.id) {
            c = hexToRgb('#FFB74D');
          } else {
            const h = this.keyHeat.get(k.id) ?? 0;
            c = h > 0.02 ? mix(hexToRgb('#FFB74D'), hexToRgb('#FFF3D6'), h) : bg;
          }
          break;
        }
        case 'domino_chain_reaction': {
          const bg = hexToRgb('#18121E');
          let glow = 0;
          for (const p of this.pulses) {
            if (p.row !== k.row) continue;
            const dist = Math.abs(cx - p.cx);
            const age = ts - p.birth;
            const delay = dist * 0.045;
            if (age >= delay && age < delay + 0.65) {
              glow = Math.max(glow, 1 - (age - delay) / 0.65);
            }
          }
          if (this.pulses.length === 0 && k.row === 2) {
            const waveX = (ts * 6.5) % 16;
            glow = Math.exp(-Math.pow((cx - waveX) * 0.85, 2));
          }
          c = glow > 0.5 ? mix(hexToRgb('#FF6B00'), hexToRgb('#FFD166'), (glow - 0.5) * 2) : mix(bg, hexToRgb('#FF6B00'), glow * 2);
          break;
        }
        case 'dual_side_fighting_vs': {
          const ice = hexToRgb('#00B4D8');
          const fire = hexToRgb('#FF4500');
          const clash = Math.abs(cx - this.vsDivider) < 0.85;
          if (clash) {
            c = white;
          } else {
            c = cx < this.vsDivider ? scale(ice, 0.55) : scale(fire, 0.55);
            for (const p of this.pulses) {
              const age = ts - p.birth;
              if (age > 0.8 || p.row !== k.row) continue;
              const boltX = p.side === 'L' ? p.cx + age * 14 : p.cx - age * 14;
              if (Math.abs(cx - boltX) < 1.1) {
                c = white;
                break;
              }
            }
          }
          break;
        }
        case 'candlelight_cozy_study': {
          const bg = hexToRgb('#2A170B');
          const swayX = 6.75 + Math.sin(ts * 2.1) * 0.45;
          const flick = 0.82 + 0.18 * Math.sin(ts * 7.3) * Math.cos(ts * 4.1);
          const d = Math.hypot((cx - swayX) / 4.2, (k.row - 2) / 2.2);
          const warm = Math.exp(-d * d * 1.1) * flick;
          const pressGlow = this.keyHeat.get(k.id) ?? 0;
          const total = Math.min(1, warm + pressGlow * 0.55);
          c = total > 0.65 ? mix(hexToRgb('#FFB74D'), hexToRgb('#FFE0B2'), (total - 0.65) / 0.35) : mix(bg, hexToRgb('#FFB74D'), total / 0.65);
          break;
        }
        case 'japanese_zen_sand': {
          if (ZEN_STONES.has(k.id)) {
            c = hexToRgb('#4A5D4E');
          } else {
            const d1 = Math.hypot(cx - 4.0, (k.row - 1.5) * 1.3);
            const d2 = Math.hypot(cx - 8.2, (k.row - 2.5) * 1.3);
            const ripple = Math.sin(Math.min(d1, d2) * 2.6 - ts * 0.45) * 0.5 + 0.5;
            c = mix(hexToRgb('#7F7970'), hexToRgb('#C9C2B6'), ripple);
          }
          break;
        }
        case 'breathing_pomodoro': {
          // 30-min real cycle (25m focus / 5m 4-7-8 breath)
          const cycleSec = ts % 1800;
          const inBreak = cycleSec >= 1500;
          if (!inBreak) {
            if (NAV_SET.has(k.id)) {
              const doneSteps = Math.floor((cycleSec / 1500) * 4) + 1;
              c = NAV_IDS_ORDER.indexOf(k.id) < doneSteps ? hexToRgb('#52B788') : hexToRgb('#0E1A2B');
            } else {
              const breathe = 0.75 + 0.25 * Math.sin(ts * 0.6);
              c = scale(hexToRgb('#0E1A2B'), breathe * 1.4);
            }
          } else {
            // 4s inhale, 7s hold, 8s exhale (19s)
            const b = cycleSec % 19;
            const lv = b < 4 ? b / 4 : b < 11 ? 1.0 : Math.max(0.12, 1 - (b - 11) / 8);
            c = scale(hexToRgb('#52B788'), lv);
          }
          break;
        }
        case 'bpm_metronome_sync': {
          const bg = hexToRgb('#0B1020');
          // 120 BPM = 2 beats / sec (controlled smoothly by Speed slider!)
          const beatFloat = ts * 2.0;
          const beatIdx = Math.floor(beatFloat) % 4;
          const beatFrac = beatFloat % 1;
          const flash = Math.exp(-beatFrac * 7.5);
          if (NAV_SET.has(k.id)) {
            c = NAV_IDS_ORDER.indexOf(k.id) === beatIdx ? (beatIdx === 0 ? hexToRgb('#FFE066') : hexToRgb('#1D4ED8')) : bg;
          } else if (beatIdx === 0 && (k.row === 1 || k.row === 2)) {
            c = mix(bg, flash > 0.55 ? white : hexToRgb('#FFE066'), flash);
          } else {
            c = mix(bg, beatIdx === 0 ? hexToRgb('#FFE066') : hexToRgb('#1D4ED8'), flash * 0.8);
          }
          break;
        }
        default:
          c = [34, 197, 94];
      }

      out[k.id] = scale(c, br);
    }

    return out;
  }

  public getActive() {
    return this.activeId;
  }
}
