// ===== Tu luyện: cảnh giới, chỉ số, chiêu thức, đan dược =====
const REALMS = [
  { n: 'Luyện Khí', k: 9, col: [0.75, 0.9, 1.0], chance: 1 },
  { n: 'Trúc Cơ', k: 4, col: [0.5, 1.0, 0.6], chance: 0.6 },
  { n: 'Kim Đan', k: 4, col: [1.0, 0.85, 0.3], chance: 0.55, kiep: 3 },
  { n: 'Nguyên Anh', k: 4, col: [0.7, 0.55, 1.0], chance: 0.5, kiep: 4 },
  { n: 'Hóa Thần', k: 4, col: [1.0, 0.45, 0.35], chance: 0.45, kiep: 5 },
  { n: 'Luyện Hư', k: 4, col: [0.45, 0.85, 1.0], chance: 0.42, kiep: 6 },
  { n: 'Hợp Thể', k: 4, col: [1.0, 0.6, 0.9], chance: 0.4, kiep: 7 },
  { n: 'Đại Thừa', k: 4, col: [1.0, 1.0, 0.75], chance: 0.38, kiep: 8 },
  { n: 'Độ Kiếp', k: 4, col: [1.0, 1.0, 1.0], chance: 0.35, kiep: 9 }
];
const STAGES = ['Sơ Kỳ', 'Trung Kỳ', 'Hậu Kỳ', 'Đại Viên Mãn'];
const TIERS = []; REALMS.forEach((r, ri) => { for (let s = 0; s < r.k; s++) TIERS.push({ ri, s, name: r.k === 9 ? r.n + ' tầng ' + (s + 1) : r.n + ' ' + STAGES[s] }); });
const MAX_TIER = TIERS.length - 1;
const tierName = t => TIERS[clamp(t, 0, MAX_TIER)].name;
const realmOf = t => REALMS[TIERS[clamp(t, 0, MAX_TIER)].ri];
const isRealmTop = t => t < MAX_TIER && TIERS[t + 1].ri !== TIERS[t].ri;   // tầng cuối: cần đột phá
const tuviNeed = t => Math.round(60 * Math.pow(1.24, t) * (1 + TIERS[clamp(t, 0, MAX_TIER)].ri * 0.15));
// chỉ số theo tầng; mỗi đại cảnh giới nhảy vọt
function statsAt(t) {
  const ri = TIERS[clamp(t, 0, MAX_TIER)].ri, jump = Math.pow(1.35, ri);
  return { hp: Math.round(120 * Math.pow(1.15, t) * jump), mp: Math.round(60 * Math.pow(1.1, t) * Math.pow(1.2, ri)), atk: 12 * Math.pow(1.14, t) * jump, def: 4 * Math.pow(1.14, t) * jump, spd: 8.5 + ri * 0.6 };
}
// sát thương: chênh cảnh giới lớn thì đánh rất khó
function dmgCalc(atk, mult, def, tierA, tierB) {
  const gap = clamp((tierA - tierB) / 4, -2.5, 2.5), crit = Math.random() < 0.12;
  let d = atk * mult * (crit ? 1.8 : 1) * rr(0.9, 1.1) * 100 / (100 + def * 1.4) * Math.pow(1.25, gap);
  return { d: Math.max(1, Math.round(d)), crit };
}

const SKILLS = [
  { id: 'kiemkhi', name: 'Kiếm Khí', icon: '🗡', key: '1', tier: 2, mp: 10, cd: 1.1, mult: 1.6, desc: 'Phóng một luồng kiếm khí bay thẳng, xuyên qua kẻ địch.' },
  { id: 'hoacau', name: 'Hỏa Cầu Thuật', icon: '🔥', key: '2', tier: 6, mp: 24, cd: 5, mult: 2.6, desc: 'Ném cầu lửa nổ tung, đốt cháy kẻ địch quanh chỗ nổ.' },
  { id: 'hothe', name: 'Kim Cang Hộ Thể', icon: '🛡', key: '3', tier: 9, mp: 30, cd: 22, mult: 0, desc: 'Kim quang bao thân 8 giây: giảm 60% sát thương phải chịu, kể cả lôi kiếp.' },
  { id: 'vankiem', name: 'Vạn Kiếm Quy Tông', icon: '✨', key: '4', tier: 13, mp: 60, cd: 24, mult: 1.4, desc: 'Gọi mưa phi kiếm từ trời rơi xuống mọi kẻ địch xung quanh.' }
];
const ITEMS = {
  hoixuan: { n: 'Hồi Xuân Đan', icon: '❤', price: 15, desc: 'Hồi 50% máu.', key: '5' },
  hoilinh: { n: 'Hồi Linh Đan', icon: '💧', price: 15, desc: 'Hồi 60% linh lực.', key: '6' },
  daihoi: { n: 'Đại Hồi Đan', icon: '💖', price: 40, desc: 'Hồi toàn bộ máu.' },
  tukhi: { n: 'Tụ Khí Đan', icon: '🟡', price: 60, desc: 'Tăng ngay 30% tu vi của tầng hiện tại.' },
  trucco: { n: 'Trúc Cơ Đan', icon: '🟢', price: 260, desc: 'Đột phá lên Trúc Cơ: +30% tỉ lệ thành công.' },
  phacanh: { n: 'Phá Cảnh Đan', icon: '🟣', price: 700, desc: 'Đột phá mọi cảnh giới: +20% tỉ lệ, lôi kiếp nhẹ đi 30%.' }
};
const itemPrice = (id, t) => Math.round(ITEMS[id].price * (1 + t * 0.3));
const HERBS = {
  linhchi: { n: 'Linh Chi', col: [0.85, 0.2, 0.15], tv: 0.12 }, nhansam: { n: 'Nhân Sâm', col: [0.95, 0.8, 0.5], tv: 0.15 },
  hoalien: { n: 'Hỏa Liên', col: [1.0, 0.45, 0.1], tv: 0.2 }, trucdiep: { n: 'Trúc Diệp Thảo', col: [0.5, 1.0, 0.4], tv: 0.14 },
  huyetsam: { n: 'Huyết Sâm', col: [0.8, 0.05, 0.2], tv: 0.2 }, tuyetlien: { n: 'Tuyết Liên', col: [0.85, 0.95, 1.0], tv: 0.25 },
  thienlong: { n: 'Thiên Long Thảo', col: [0.4, 0.95, 1.0], tv: 0.3 }, amhuong: { n: 'Ám Hương Hoa', col: [0.6, 0.3, 0.9], tv: 0.22 }
};
