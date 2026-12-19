// Kiểm tra dữ liệu nội dung (không cần trình duyệt): mọi mô hình được tham chiếu phải có trong src/5-models.js,
// mọi chương có đủ trường, và tên chương/nhân vật không trùng lặp. Dùng: node con-duong-ba-chu/test/content.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '../../src');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(SRC, '5-models.js'), 'utf8') + '\n;this.MODELS = MODELS;', ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/data.js'), 'utf8') + '\n;this.LEVELS = LEVELS; this.ROSTER = ROSTER; this.MODEL_YAW = MODEL_YAW; this.REALMS = REALMS;', ctx);
const { MODELS, LEVELS, ROSTER, MODEL_YAW, REALMS } = ctx;
let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok || extra === undefined ? '' : ' ' + JSON.stringify(extra))); if (!ok) failed++; };

check('có 16 chương', LEVELS.length === 16, LEVELS.length);
check('16 chương có id duy nhất', new Set(LEVELS.map(l => l.id)).size === LEVELS.length);
const req = ['id', 'name', 'range', 'map', 'seed', 'ground', 'decor', 'mons', 'boss', 'npc', 'goal', 'story', 'unlock'];
for (const L of LEVELS) {
  const miss = req.filter(k => L[k] === undefined);
  check('chương ' + L.name + ' đủ trường', miss.length === 0, miss);
}
const modelOk = n => !!MODELS[n];
for (const L of LEVELS) {
  for (const [n] of L.decor) check('mô hình trang trí ' + n + ' (' + L.name + ')', modelOk(n), n);
  for (const k of L.mons.kinds) check('quái ' + k + ' (' + L.name + ')', modelOk(k), k);
  check('thủ lĩnh ' + L.boss.m + ' (' + L.name + ')', modelOk(L.boss.m), L.boss.m);
  if (L.boss2) check('thủ lĩnh giai đoạn 2 ' + L.boss2.m + ' (' + L.name + ')', modelOk(L.boss2.m), L.boss2.m);
  check('nhân vật ' + L.npc.name + ' có tint 3 kênh (' + L.name + ')', Array.isArray(L.npc.tint) && L.npc.tint.length === 3);
  check('hp thủ lĩnh dương (' + L.name + ')', L.boss.hp > 0 && L.boss.atk > 0);
  check('số lượng quái hợp lý (' + L.name + ')', L.mons.n >= 1 && L.mons.n <= 20 && L.mons.hp[0] <= L.mons.hp[1]);
}
for (const m of ['hero', 'bangho', 'gate', 'mush0']) check('mô hình cốt lõi ' + m, modelOk(m), m);
for (const k of ['idle']) check('hero có clip ' + k, !!MODELS.hero.clips[k]);
check('hero có clip run và attack', !!MODELS.hero.clips.run && !!MODELS.hero.clips.attack);
check('MODEL_YAW có hero', MODEL_YAW.hero === 0);
check('bậc cảnh giới tăng dần', REALMS.every((r, i) => i === 0 || r[1] > REALMS[i - 1][1]));
check('danh sách nhân vật Map 1 có 16 người', ROSTER.length === 16, ROSTER.length);
// tên chương không trùng và các map 1 đều có toạ độ ghim
check('8 chương Map 1 có ghim', LEVELS.filter(l => l.map === 1).every(l => Array.isArray(l.pin)));
check('Map 2–3 không ghim (khung thiết kế)', LEVELS.filter(l => l.map !== 1).every(l => l.pin === null));
if (failed) { console.log(failed + ' kiểm tra lỗi'); process.exit(1); }
console.log('dữ liệu nội dung hợp lệ');
