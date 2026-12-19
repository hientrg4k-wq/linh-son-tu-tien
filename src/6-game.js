// ===== Lối chơi: người chơi, yêu thú, đánh nhau, chiêu thức, tu vi, nhiệm vụ, linh thảo, rương =====
// hướng mặt trước của từng mô hình (độ) — chỉnh theo mẫu tải về
const MODEL_YAW = { hero: 0, tho: Math.PI, huou: Math.PI, soi: Math.PI, heo: Math.PI, bangho: -Math.PI / 2, lambao: -Math.PI / 2, tuyetbao: -Math.PI / 2, hoaho: 0, langvuong: Math.PI, rong: Math.PI, gau: 0, cachep: 0 };
const MON = {
  tho: { n: 'Linh Thỏ', m: 'tho', hp: 0.6, atk: 0.4, spd: 5.5, passive: true, exp: 0.6, r: 0.5, idle: 'idle', walk: 'walk', run: 'walk', atkC: null, die: 'death' },
  huou: { n: 'Linh Lộc', m: 'huou', hp: 1.0, atk: 0.8, spd: 7, passive: true, exp: 0.9, r: 0.8, idle: 'idle', walk: 'walk', run: 'run', atkC: 'attack', die: 'death' },
  heo: { n: 'Dã Trư', m: 'heo', hp: 1.3, atk: 1.0, spd: 6, exp: 1.0, r: 0.8, aggro: 9, idle: 'idle', walk: 'idle', run: 'idle', atkC: null, die: 'death' },
  soi: { n: 'Thanh Lang', m: 'soi', hp: 1.0, atk: 1.2, spd: 8.5, exp: 1.1, r: 0.7, aggro: 15, idle: 'idle', walk: 'walk', run: 'walk2', atkC: 'attack', die: 'death' },
  huyetlang: { n: 'Huyết Lang', m: 'soi', tint: [1.4, 0.55, 0.5], hp: 1.2, atk: 1.4, spd: 9, exp: 1.3, r: 0.7, aggro: 18, idle: 'idle', walk: 'walk', run: 'walk2', atkC: 'attack', die: 'death' },
  hoaho: { n: 'Hỏa Hổ Yêu', m: 'hoaho', hp: 1.4, atk: 1.4, spd: 8, exp: 1.4, r: 0.9, aggro: 16, idle: 'idle', walk: 'walk', run: 'run', atkC: 'attack', die: 'death', hurt: 'hurt' },
  lambao: { n: 'Lam Ảnh Báo', m: 'lambao', hp: 1.0, atk: 1.5, spd: 10, exp: 1.3, r: 0.7, aggro: 16, idle: 'idle', walk: 'walk', run: 'run', atkC: 'jump', die: null, glow: 0.15 },
  bangho: { n: 'Băng Hồ', m: 'bangho', hp: 0.9, atk: 1.2, spd: 9, exp: 1.1, r: 0.6, aggro: 13, idle: 'idle', walk: 'walk', run: 'run', atkC: 'jump', die: null, glow: 0.1 },
  tuyetbao: { n: 'Tuyết Báo', m: 'tuyetbao', hp: 1.2, atk: 1.5, spd: 10, exp: 1.4, r: 0.7, aggro: 16, idle: 'idle', walk: 'walk', run: 'run', atkC: 'jump', die: null },
  gau: { n: 'Thiết Giáp Hùng', m: 'gau', hp: 2.2, atk: 1.6, spd: 5.5, exp: 1.8, r: 1.2, aggro: 12, idle: 'idle', walk: 'walk', run: 'walk', atkC: null, die: null },
  // vương (boss)
  b_ho: { n: 'Xích Diễm Hổ Vương', m: 'hoaho', boss: true, sc: 2.3, tint: [1.3, 0.9, 0.7], hp: 14, atk: 2.2, spd: 8, exp: 12, r: 2, aggro: 24, idle: 'idle', walk: 'walk', run: 'run', atkC: 'attack', die: 'death' },
  b_hung: { n: 'Thiết Giáp Hùng Vương', m: 'gau', boss: true, sc: 1.7, tint: [1.2, 1.1, 1.3], hp: 18, atk: 2.0, spd: 6, exp: 13, r: 2.2, aggro: 22, idle: 'idle', walk: 'walk', run: 'walk', atkC: null, die: null },
  b_lang: { n: 'Huyết Nguyệt Lang Vương', m: 'langvuong', boss: true, sc: 1.15, tint: [1.2, 0.75, 0.75], hp: 16, atk: 2.4, spd: 9, exp: 14, r: 1.6, aggro: 26, idle: 'idle', walk: 'walk', run: 'run', atkC: 'roar', die: null },
  b_long: { n: 'Băng Long', m: 'rong', boss: true, sc: 2.2, tint: [0.75, 1.05, 1.4], hp: 22, atk: 2.6, spd: 9, exp: 18, r: 2.6, aggro: 28, idle: 'hover', walk: 'fly', run: 'fly', atkC: 'fire', die: 'fall', fly: 4 }
};
const BIOME_MON = { c: ['tho', 'huou', 'heo', 'soi'], e: ['hoaho', 'lambao', 'heo'], s: ['soi', 'gau', 'huou'], w: ['huyetlang', 'soi', 'tuyetbao'], n: ['bangho', 'tuyetbao', 'soi'] };
const BOSSES = [{ k: 'b_ho', x: 760, z: 160 }, { k: 'b_hung', x: -120, z: 780 }, { k: 'b_lang', x: -780, z: -160 }, { k: 'b_long', x: 140, z: -800 }];

const G = { t: 0, mons: [], proj: [], fx: [], drops: [], npcs: [], dmgs: [], paused: false, started: false, spawnT: 0, kiep: null };
const P = {
  x: 0, y: 16, z: 70, a: Math.PI, vy: 0, ground: true, hp: 120, mp: 60, tier: 0, tuvi: 0, stones: 30,
  items: { hoixuan: 3, hoilinh: 2, daihoi: 0, tukhi: 0, trucco: 0, phacanh: 0 }, cd: {}, atkT: 0, combo: 0, comboT: 0, shield: 0, med: false, dead: 0,
  anim: { clip: 'idle', t: 0 }, kills: {}, quest: null, disc: {}, chests: [], herbT: {}, bossT: {}, hintStep: 0, speed: 0, hitFlash: 0
};
const pStats = () => sectPerk(statsAt(P.tier));

// ---------- hoạt cảnh ----------
function animSet(A, clip, keep) { if (!clip || A.clip === clip) return; A.clip2 = A.clip; A.t2 = A.t; A.w2 = 1; A.clip = clip; if (!keep) A.t = 0; }
function animTick(A, M, dt, speed) {
  const C = M && M.clips[A.clip]; A.t += dt * (speed || 1); if (C) { if (A.once) { if (A.t >= C.d) { A.t = C.d; A.done = true; } } else A.t %= C.d; }
  if (A.w2 > 0) { A.w2 = Math.max(0, A.w2 - dt * 6); const C2 = M && M.clips[A.clip2]; if (C2) A.t2 = (A.t2 + dt) % C2.d; }
}

// ---------- yêu thú ----------
function monMake(kind, x, z, lv, home) {
  const D = MON[kind], M = modelLoad(D.m); if (!M) return null;
  const st = statsAt(lv), hp = Math.round(st.hp * 0.55 * D.hp);
  const m = { kind, D, M, x, z, y: groundY(x, z), a: rr(0, TAU), lv, hp, max: hp, atk: st.atk * 0.55 * D.atk, def: st.def * 0.5, state: 'idle', t: rr(1, 4), home: home || { x, z },
    anim: { clip: D.idle, t: rr(0, 1) }, hit: 0, cd: 0, sc: (D.sc || 1) * rr(0.92, 1.08), boss: !!D.boss, dieT: 0, flyY: D.fly || 0 };
  G.mons.push(m); return m;
}
function spawnTick(dt) {
  G.spawnT -= dt; if (G.spawnT > 0) return; G.spawnT = 1.2;
  const want = GFX.lvl === 0 ? 14 : 24;
  // bỏ con ở quá xa
  G.mons = G.mons.filter(m => m.boss || Math.hypot(m.x - P.x, m.z - P.z) < 260 || m.state === 'chase');
  // vương: hồi sinh sau 5 phút
  for (const B of BOSSES) { if (G.mons.some(m => m.bossK === B.k)) continue; if ((P.bossT[B.k] || 0) > Date.now()) continue; if (Math.hypot(B.x - P.x, B.z - P.z) > 320) continue;
    const m = monMake(B.k, B.x, B.z, Math.max(3, zoneLv(B.x, B.z) + 3)); if (m) m.bossK = B.k; }
  const normal = G.mons.filter(m => !m.boss && !m.fac).length; if (normal >= want) return;
  for (let t = 0; t < 8; t++) {
    const a = rr(0, TAU), d = rr(60, 170), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
    if (!okGround(x, z, 150) || groundN(x, z)[1] < 0.72 || groundY(x, z) > 200) continue;
    const list = BIOME_MON[mainBiome(x, z)], lv = zoneLv(x, z), kind = list[Math.floor(Math.random() * list.length)];
    const n = MON[kind].passive ? 1 + (Math.random() * 2 | 0) : 1 + (Math.random() * 3 | 0);
    for (let k = 0; k < n; k++) monMake(kind, x + rr(-6, 6), z + rr(-6, 6), clamp(lv + (Math.random() * 3 | 0) - 1, 0, MAX_TIER));
    return;
  }
}
function monUpdate(m, dt) {
  if (m.fac) return facUpdate(m, dt);
  const D = m.D; m.hit = Math.max(0, m.hit - dt); m.cd -= dt;
  if (m.state === 'dead') { m.dieT += dt; if (!D.die || !m.M.clips[D.die]) m.tip = Math.min(1, m.dieT * 2.5); animTick(m.anim, m.M, dt); if (m.dieT > 3) m.gone = true; return; }
  const dP = Math.hypot(P.x - m.x, P.z - m.z), reach = m.D.r * m.sc + 1.6, aggro = (D.aggro || 0) * (m.boss ? 1 : 1);
  if (m.state !== 'chase' && m.state !== 'atk' && !P.dead && !D.passive && dP < aggro && !inSect(P.x, P.z)) { m.state = 'chase'; }
  let spd = 0, ta = m.a;
  if (m.state === 'idle') { m.t -= dt; if (m.t < 0) { m.state = 'wander'; const a = rr(0, TAU), d = rr(5, 18); m.tx = m.home.x + Math.cos(a) * d; m.tz = m.home.z + Math.sin(a) * d; m.t = rr(4, 9); } }
  else if (m.state === 'wander') { const dx = m.tx - m.x, dz = m.tz - m.z; m.t -= dt; if (Math.hypot(dx, dz) < 1.5 || m.t < 0) { m.state = 'idle'; m.t = rr(2, 6); } else { ta = Math.atan2(dx, dz); spd = D.spd * 0.3; } }
  else if (m.state === 'flee') { ta = Math.atan2(m.x - P.x, m.z - P.z); spd = D.spd; m.t -= dt; if (m.t < 0) m.state = 'idle'; }
  else if (m.state === 'chase') {
    const dh = Math.hypot(m.x - m.home.x, m.z - m.home.z);
    if (P.dead || dh > (m.boss ? 60 : 45) || inSect(P.x, P.z)) { m.state = 'return'; }
    else if (dP < reach) { if (m.cd <= 0) { m.state = 'atk'; m.t = 0; m.hitDone = false; if (D.atkC && m.M.clips[D.atkC]) { animSet(m.anim, D.atkC); m.anim.once = true; m.anim.done = false; } } ta = Math.atan2(P.x - m.x, P.z - m.z); }
    else { ta = Math.atan2(P.x - m.x, P.z - m.z); spd = D.spd; }
  } else if (m.state === 'return') { const dx = m.home.x - m.x, dz = m.home.z - m.z; if (Math.hypot(dx, dz) < 3) { m.state = 'idle'; m.hp = Math.min(m.max, m.hp + m.max * 0.5); } else { ta = Math.atan2(dx, dz); spd = D.spd * 0.8; m.hp = Math.min(m.max, m.hp + m.max * 0.1 * dt); } }
  else if (m.state === 'atk') {
    m.t += dt; ta = Math.atan2(P.x - m.x, P.z - m.z);
    const hitAt = m.boss ? 0.55 : 0.4, end = m.boss ? 1.2 : 0.9;
    if (!D.atkC) m.lunge = Math.sin(clamp(m.t / end, 0, 1) * Math.PI) * 0.8;
    if (!m.hitDone && m.t >= hitAt) { m.hitDone = true; if (Math.hypot(P.x - m.x, P.z - m.z) < reach + 0.8 && !P.dead) playerHurt(m.atk * (m.boss ? 1.3 : 1), m.lv, m); if (m.kind === 'b_long') fireBreath(m); }
    if (m.t >= end) { m.state = 'chase'; m.cd = m.boss ? rr(1, 2) : rr(0.8, 1.6); m.anim.once = false; m.lunge = 0; }
  }
  m.a += wrapA(ta - m.a) * Math.min(1, dt * 6);
  if (spd > 0) {
    const nx = m.x + Math.sin(m.a) * spd * dt, nz = m.z + Math.cos(m.a) * spd * dt;
    if (groundY(nx, nz) > WATER + 0.3 && inWorld(nx, nz) && !(inSect(nx, nz) && !inSect(m.x, m.z))) { m.x = nx; m.z = nz; collide(m, D.r * m.sc * 0.6); }
    else if (m.state === 'wander') m.state = 'idle';
  }
  // đẩy nhau ra
  for (const o of G.mons) { if (o === m || o.state === 'dead') continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), mn = (m.D.r * m.sc + o.D.r * o.sc) * 0.8; if (d < mn && d > 0.01) { m.x += dx / d * (mn - d) * 0.5; m.z += dz / d * (mn - d) * 0.5; } }
  const gy = groundY(m.x, m.z); m.y = lerp(m.y, gy + (m.flyY ? m.flyY + Math.sin(G.t * 1.5 + m.x) * 0.6 : 0), Math.min(1, dt * 10));
  if (m.state !== 'atk') animSet(m.anim, spd > D.spd * 0.6 ? D.run : spd > 0 ? D.walk : D.idle, true);
  animTick(m.anim, m.M, dt, spd > 0 && D.walk === D.idle ? 2.2 : 1);
}
const inSect = (x, z) => Math.hypot(x, z) < 100;
function monHurt(m, dmg, crit, from) {
  if (m.state === 'dead' || m.ally && (!from || from === P)) return;
  if (m.fac) facOnHurt(m, from || P);
  m.hp -= dmg; m.hit = 0.15; dmgText(m.x, m.y + m.M.h * m.sc + 0.4, dmg, crit ? '#ffd34a' : '#ffffff', crit);
  burst(m.x, m.y + m.M.h * m.sc * 0.5, m.z, 10, [1, 0.8, 0.5], 6, 0.3);
  if (m.D.passive && m.hp > 0) { if (m.D.atkC && Math.random() < 0.5) m.state = 'chase'; else { m.state = 'flee'; m.t = 4; } }
  else if (m.state !== 'atk') m.state = 'chase';
  const ks = from && from !== P ? from : P, ka = Math.atan2(m.x - ks.x, m.z - ks.z); if (!m.boss) { m.x += Math.sin(ka) * 0.5; m.z += Math.cos(ka) * 0.5; }
  if (m.D.hurt && m.state !== 'atk' && Math.random() < 0.3) { animSet(m.anim, m.D.hurt); }
  if (m.hp <= 0) monDie(m);
}
function monDie(m) {
  m.state = 'dead'; m.hp = 0; m.dieT = 0; sfx('die', 0.6);
  if (m.D.die && m.M.clips[m.D.die]) { animSet(m.anim, m.D.die); m.anim.once = true; }
  if (m.fac && !facOnDie(m)) { if (G.target === m) G.target = null; return; }
  const gap = m.lv - P.tier, exp = Math.round(22 * Math.pow(1.24, m.lv) * m.D.exp * clamp(1 + gap * 0.15, 0.1, 2.5));
  gainTuvi(exp, m.x, m.y + 1.5, m.z);
  const st = Math.max(1, Math.round((3 + m.lv * 1.5) * (m.boss ? 12 : 1) * rr(0.6, 1.4)));
  G.drops.push({ x: m.x, y: m.y + 0.5, z: m.z, t: 0, stones: st, item: m.boss ? (Math.random() < 0.6 ? 'phacanh' : 'tukhi') : Math.random() < 0.08 ? pick(['hoixuan', 'hoilinh', 'tukhi']) : null });
  if (m.boss && m.fac) bigMsg('Đã hạ ' + m.D.n + '!', '#ffcf5a');
  else if (m.boss) { P.bossT[m.bossK] = Date.now() + 300000; bigMsg('Đã hạ ' + m.D.n + '!', '#ffcf5a'); }
  P.kills[m.kind] = (P.kills[m.kind] || 0) + 1;
  if (P.quest && P.quest.kind === m.kind && P.quest.n < P.quest.need) { P.quest.n++; if (P.quest.n >= P.quest.need) toast('Nhiệm vụ xong! Về gặp Trưởng Lão nhận thưởng.'); }
  if (G.target === m) G.target = null;
}

// ---------- người chơi ----------
function playerHurt(atk, lv, src) {
  if (P.dead) return; const st = pStats();
  let { d } = dmgCalc(atk, 1, st.def, lv, P.tier); if (P.shield > 0) d = Math.round(d * 0.4); if (P.med) { P.med = false; }
  P.hp -= d; P.hitFlash = 0.3; sfx('hurt', 0.5); dmgText(P.x, P.y + 2.2, d, '#ff5d5d');
  if (P.hp <= 0) playerDie();
}
function playerDie() {
  P.hp = 0; P.dead = 3.5; P.med = false; G.kiep = null; animSet(P.anim, 'idle'); sfx('fail');
  const loss = Math.round(P.tuvi * 0.1); P.tuvi -= loss; bigMsg('Trọng thương!', '#ff6a5a'); toast('Mất ' + loss + ' tu vi. Đưa về Linh Sơn Tông dưỡng thương...');
}
function playerRespawn() { const st = pStats(); P.dead = 0; P.x = 0; P.z = 60; P.y = groundY(0, 60); P.hp = st.hp; P.mp = st.mp; save(); }
function gainTuvi(n, x, y, z) {
  if (P.tier >= MAX_TIER && P.tuvi >= tuviNeed(P.tier)) return;
  P.tuvi += n; if (x != null) { dmgText(x, y, '+' + n + ' tu vi', '#9fe6ff'); for (let k = 0; k < 8; k++) spark({ x: x + rr(-0.5, 0.5), y: y + rr(-0.5, 0.5), z: z + rr(-0.5, 0.5), vx: 0, vy: 0, vz: 0, tx: P.x, ty: P.y + 1.2, tz: P.z, pull: 2.5, life: 1.1, size: 0.25, r: 0.5, g: 0.9, b: 1 }); }
  // tầng nhỏ: tự lên; tầng cuối cảnh giới: phải đột phá
  while (P.tuvi >= tuviNeed(P.tier) && P.tier < MAX_TIER && !isRealmTop(P.tier)) { P.tuvi -= tuviNeed(P.tier); P.tier++; levelUpFx(false); }
  if (isRealmTop(P.tier) && P.tuvi >= tuviNeed(P.tier)) { P.tuvi = tuviNeed(P.tier); if (!P.btHint) { P.btHint = 1; toast('Tu vi đã đầy! Bấm <b>B</b> để đột phá lên ' + REALMS[TIERS[P.tier].ri + 1].n + '.'); } }
}
function levelUpFx(major) {
  const st = pStats(); P.hp = st.hp; P.mp = st.mp; sfx('level');
  const c = realmOf(P.tier).col;
  for (let k = 0; k < (major ? 160 : 60); k++) { const a = rr(0, TAU), r = rr(0.3, major ? 3 : 1.6); spark({ x: P.x + Math.cos(a) * r, y: P.y + rr(0, 0.5), z: P.z + Math.sin(a) * r, vx: 0, vy: rr(3, major ? 14 : 7), vz: 0, drag: 0.8, life: rr(1, 2.2), size: rr(0.15, 0.4), r: c[0], g: c[1], b: c[2] }); }
  bigMsg((major ? 'Đột phá! ' : '') + tierName(P.tier), major ? '#fff2a8' : '#cdeeff');
  const sk = SKILLS.find(s => s.tier === P.tier); if (sk) toast('Lĩnh ngộ chiêu mới: <b>' + sk.name + '</b> (phím ' + sk.key + ')');
  save();
}
function tryBreakthrough() {
  if (P.dead || G.kiep) return;
  if (!isRealmTop(P.tier)) { toast(P.tier >= MAX_TIER ? 'Đã tới đỉnh tu tiên.' : 'Chưa tới bình cảnh. Đột phá được khi ở tầng cuối của cảnh giới và đầy tu vi.'); return; }
  if (P.tuvi < tuviNeed(P.tier)) { toast('Tu vi chưa đầy (' + Math.floor(P.tuvi) + '/' + tuviNeed(P.tier) + ').'); return; }
  const next = REALMS[TIERS[P.tier].ri + 1];
  if (next.kiep) { // lôi kiếp
    const soft = P.items.phacanh > 0; if (soft) P.items.phacanh--;
    G.kiep = { n: next.kiep, left: next.kiep, t: 2.5, soft }; bigMsg('Thiên kiếp giáng xuống!', '#c8b6ff'); toast('Chịu được ' + next.kiep + ' đạo lôi kiếp sẽ đột phá. Bật <b>Kim Cang Hộ Thể</b> (phím 3) để đỡ.'); sfx('thunder', 0.5); return;
  }
  let ch = next.chance; if (P.items.trucco > 0 && next.n === 'Trúc Cơ') { P.items.trucco--; ch += 0.3; } if (P.items.phacanh > 0) { P.items.phacanh--; ch += 0.2; }
  for (let k = 0; k < 40; k++) spark({ x: P.x + rr(-3, 3), y: P.y + rr(0, 3), z: P.z + rr(-3, 3), vx: 0, vy: 0, vz: 0, tx: P.x, ty: P.y + 1, tz: P.z, pull: 3, life: 1.2, size: 0.3, r: 1, g: 0.9, b: 0.5 });
  if (Math.random() < ch) { P.tuvi = 0; P.tier++; levelUpFx(true); }
  else { P.tuvi = Math.round(P.tuvi * 0.7); P.hp = Math.max(1, P.hp - pStats().hp * 0.3); sfx('fail'); bigMsg('Đột phá thất bại', '#ff8a7a'); toast('Kinh mạch bị chấn thương, mất 30% tu vi. Tỉ lệ thành công: ' + Math.round(ch * 100) + '%. Mua <b>Trúc Cơ Đan</b> / <b>Phá Cảnh Đan</b> ở Đan Các để dễ hơn.'); save(); }
}
function kiepTick(dt) {
  const K = G.kiep; if (!K) return;
  K.t -= dt;
  if (Math.random() < dt * 6) spark({ x: P.x + rr(-30, 30), y: P.y + rr(40, 60), z: P.z + rr(-30, 30), vx: 0, vy: 0, vz: 0, life: 2, size: rr(4, 9), r: 0.25, g: 0.22, b: 0.4, a: 0.6 });
  if (K.t <= 0) {
    K.left--; K.t = rr(1.6, 2.6); lightning(P.x, P.y, P.z);
    const st = pStats(); let d = st.hp * (0.16 + (REALMS.findIndex(r => r.kiep === K.n)) * 0.01) * (K.soft ? 0.7 : 1); if (P.shield > 0) d *= 0.4;
    P.hp -= Math.round(d); P.hitFlash = 0.4; dmgText(P.x, P.y + 2.4, Math.round(d), '#c9b8ff'); sfx('thunder');
    if (P.hp <= 0) { G.kiep = null; P.tuvi = Math.round(P.tuvi * 0.7); playerDie(); bigMsg('Độ kiếp thất bại', '#ff8a7a'); return; }
    if (K.left <= 0) { G.kiep = null; P.tuvi = 0; P.tier++; levelUpFx(true); }
  }
}
function lightning(x, y, z) {
  let px = x + rr(-8, 8), py = y + 60, pz = z + rr(-8, 8);
  for (let i = 0; i < 24; i++) { const k = (i + 1) / 24, nx = lerp(px, x, 0.25) + rr(-1.5, 1.5) * (1 - k), ny = lerp(y + 60, y + 1, k), nz = lerp(pz, z, 0.25) + rr(-1.5, 1.5) * (1 - k);
    for (let j = 0; j < 4; j++) { const t = j / 4; spark({ x: lerp(px, nx, t), y: lerp(py, ny, t), z: lerp(pz, nz, t), vx: 0, vy: 0, vz: 0, life: 0.35, size: 0.7, r: 0.75, g: 0.7, b: 1 }); }
    px = nx; py = ny; pz = nz; }
  G.flash = 0.25; burst(x, y + 0.5, z, 40, [0.8, 0.75, 1], 12, 0.6);
}

// ---------- đánh, chiêu thức ----------
function nearestEnemy(range, cone) {
  let best = null, bd = 1e9; const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw);
  for (const m of G.mons) { if (m.state === 'dead' || facFriendly(m)) continue; const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz) - m.D.r * m.sc; if (d > range) continue; if (cone && d > 2 && (dx * fx + dz * fz) / Math.hypot(dx, dz) < cone) continue; if (d < bd) { bd = d; best = m; } }
  return best;
}
function attack() {
  if (P.dead || P.atkT > 0 || G.kiep && false) return; P.med = false;
  P.combo = G.t - P.comboT < 1.1 ? (P.combo + 1) % 3 : 0; P.comboT = G.t; P.atkT = 0.55; P.atkHit = false;
  const e = nearestEnemy(7, 0.2); P.a = e ? Math.atan2(e.x - P.x, e.z - P.z) : CAM.yaw;
  animSet(P.anim, 'attack'); P.anim.t = [0.35, 1.25, 2.1][P.combo]; P.anim.once = false; sfx('swing', 0.5);
}
function attackTick(dt) {
  if (P.atkT <= 0) return; P.atkT -= dt;
  if (!P.atkHit && P.atkT < 0.32) { P.atkHit = true; const st = pStats(), mult = [1, 1.1, 1.5][P.combo];
    const hitL = []; for (const m of G.mons) { if (m.state === 'dead' || m.ally) continue; const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz); if (d > 3.4 + m.D.r * m.sc) continue;
      if (d > 1 && Math.abs(wrapA(Math.atan2(dx, dz) - P.a)) > 1.3) continue; hitL.push(m); }
    // người của tông môn thân thiện chỉ bị chém khi không còn kẻ địch nào trong tầm
    const anyFoe = hitL.some(m => !facFriendly(m));
    for (const m of hitL) { if (anyFoe && facFriendly(m)) continue; const r = dmgCalc(st.atk, mult, m.def, P.tier, m.lv); monHurt(m, r.d, r.crit); sfx('hit', 0.6); G.target = m; }
    const fx = Math.sin(P.a), fz = Math.cos(P.a);
    for (let k = 0; k < 14; k++) { const a = P.a + (k / 13 - 0.5) * 2.2, r = 2.2; spark({ x: P.x + Math.sin(a) * r, y: P.y + 1.1 + (k / 13 - 0.5) * (P.combo === 1 ? 1 : -0.3), z: P.z + Math.cos(a) * r, vx: fx * 2, vy: 0, vz: fz * 2, life: 0.25, size: 0.35, r: 0.75, g: 0.9, b: 1 }); }
  }
}
function castSkill(i) {
  const S = SKILLS[i]; if (!S || P.dead) return;
  if (P.tier < S.tier) { toast('Cần đạt <b>' + tierName(S.tier) + '</b> để dùng ' + S.name + '.'); return; }
  if ((P.cd[S.id] || 0) > 0) return; if (P.mp < S.mp) { toast('Không đủ linh lực.'); return; }
  P.mp -= S.mp; P.cd[S.id] = S.cd; P.med = false; const st = pStats();
  const e = nearestEnemy(30, 0.5); const a = e ? Math.atan2(e.x - P.x, e.z - P.z) : CAM.yaw; P.a = a;
  const fx = Math.sin(a), fz = Math.cos(a);
  if (S.id === 'kiemkhi') { G.proj.push({ k: 'kiem', x: P.x + fx, y: P.y + 1.2, z: P.z + fz, vx: fx * 34, vz: fz * 34, vy: e ? clamp((e.y + 0.8 - P.y - 1.2) / Math.max(1, Math.hypot(e.x - P.x, e.z - P.z)) * 34, -10, 10) : 0, a, life: 1.1, dmg: st.atk * S.mult, hits: new Set() }); sfx('qi'); animSet(P.anim, 'attack'); P.anim.t = 1.25; P.atkT = 0.35; P.atkHit = true; }
  if (S.id === 'hoacau') { G.proj.push({ k: 'hoa', x: P.x + fx, y: P.y + 1.4, z: P.z + fz, vx: fx * 24, vz: fz * 24, vy: e ? clamp((e.y + 0.6 - P.y - 1.4) / Math.max(1, Math.hypot(e.x - P.x, e.z - P.z)) * 24, -8, 8) + 2 : 2, life: 1.6, dmg: st.atk * S.mult, grav: 4 }); sfx('fire'); }
  if (S.id === 'hothe') { P.shield = 8; sfx('shield'); toast('Kim Cang Hộ Thể: giảm 60% sát thương trong 8 giây.'); }
  if (S.id === 'vankiem') { let n = 0; for (const m of G.mons) { if (m.state === 'dead' || facFriendly(m) || Math.hypot(m.x - P.x, m.z - P.z) > 20) continue; for (let k = 0; k < 3; k++) G.proj.push({ k: 'roi', x: m.x + rr(-1, 1), y: m.y + 22 + k * 5, z: m.z + rr(-1, 1), vx: 0, vz: 0, vy: -45, life: 1.5, dmg: st.atk * S.mult, tgt: m, a: rr(0, TAU) }); n++; }
    for (let k = 0; k < 10; k++) { const a2 = rr(0, TAU), d = rr(4, 16); G.proj.push({ k: 'roi', x: P.x + Math.cos(a2) * d, y: P.y + 25 + rr(0, 8), z: P.z + Math.sin(a2) * d, vx: 0, vz: 0, vy: -45, life: 1.5, dmg: st.atk * S.mult, a: rr(0, TAU) }); }
    sfx('qi', 1); bigMsg('Vạn Kiếm Quy Tông!', '#bfe8ff'); }
}
function projTick(dt) {
  const L = G.proj; let w = 0;
  for (const p of L) {
    p.life -= dt; if (p.grav) p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    let dead = p.life <= 0;
    if (p.k === 'kiem') { spark({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, life: 0.35, size: 0.5, r: 0.5, g: 0.85, b: 1 });
      for (const m of G.mons) { if (m.state === 'dead' || p.hits.has(m) || facFriendly(m)) continue; if (Math.hypot(m.x - p.x, m.z - p.z) < m.D.r * m.sc + 1 && Math.abs(m.y + m.M.h * m.sc * 0.5 - p.y) < m.M.h * m.sc * 0.6 + 1) { p.hits.add(m); const r = dmgCalc(p.dmg, 1, m.def, P.tier, m.lv); monHurt(m, r.d, r.crit); G.target = m; } } }
    if (p.k === 'hoa') { for (let k = 0; k < 3; k++) spark({ x: p.x + rr(-0.2, 0.2), y: p.y + rr(-0.2, 0.2), z: p.z + rr(-0.2, 0.2), vx: rr(-1, 1), vy: rr(0, 2), vz: rr(-1, 1), life: 0.5, size: rr(0.4, 0.8), s1: 0.1, r: 1, g: rr(0.35, 0.6), b: 0.1 });
      let boom = dead || p.y < groundY(p.x, p.z) + 0.3; for (const m of G.mons) if (m.state !== 'dead' && !facFriendly(m) && Math.hypot(m.x - p.x, m.z - p.z) < m.D.r * m.sc + 0.8 && Math.abs(m.y + 0.8 - p.y) < 2.5) boom = true;
      if (boom) { dead = true; sfx('boom', 0.7); burst(p.x, p.y, p.z, 70, [1, 0.5, 0.15], 14, 0.8); for (const m of G.mons) { if (m.state === 'dead' || facFriendly(m)) continue; const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < 6 + m.D.r * m.sc) { const r = dmgCalc(p.dmg, d < 2 ? 1 : 0.7, m.def, P.tier, m.lv); monHurt(m, r.d, r.crit); G.target = m; } } } }
    if (p.k === 'roi') { spark({ x: p.x, y: p.y + 1, z: p.z, vx: 0, vy: 0, vz: 0, life: 0.25, size: 0.45, r: 0.7, g: 0.9, b: 1 });
      const gy = p.tgt && p.tgt.state !== 'dead' ? p.tgt.y + 0.6 : groundY(p.x, p.z);
      if (p.tgt && p.tgt.state !== 'dead') { p.x = lerp(p.x, p.tgt.x, dt * 4); p.z = lerp(p.z, p.tgt.z, dt * 4); }
      if (p.y <= gy) { dead = true; burst(p.x, gy + 0.3, p.z, 12, [0.7, 0.9, 1], 8, 0.4); for (const m of G.mons) { if (m.state === 'dead' || facFriendly(m)) continue; if (Math.hypot(m.x - p.x, m.z - p.z) < m.D.r * m.sc + 1.5) { const r = dmgCalc(p.dmg, 1, m.def, P.tier, m.lv); monHurt(m, r.d, r.crit); } } sfx('hit', 0.3); } }
    if (p.k === 'fk' && facProj(p, dt)) dead = true;
    if (p.k === 'xa' && sectProj(p)) dead = true;
    if (p.k === 'lua') { spark({ x: p.x, y: p.y, z: p.z, vx: rr(-1, 1), vy: rr(-1, 1), vz: rr(-1, 1), life: 0.5, size: 0.9, s1: 0.2, r: 0.6, g: 0.85, b: 1 });
      if (!p.done && Math.hypot(P.x - p.x, P.z - p.z) < 2 && Math.abs(P.y + 1 - p.y) < 2.5) { p.done = true; playerHurt(p.dmg, p.lv); dead = true; } }
    if (!dead) L[w++] = p;
  }
  L.length = w;
}
function fireBreath(m) { const a = Math.atan2(P.x - m.x, P.z - m.z); for (let k = 0; k < 3; k++) G.proj.push({ k: 'lua', x: m.x + Math.sin(a) * 3, y: m.y + 3, z: m.z + Math.cos(a) * 3, vx: Math.sin(a + rr(-0.15, 0.15)) * 20, vz: Math.cos(a + rr(-0.15, 0.15)) * 20, vy: (P.y + 1 - m.y - 3) / 4, life: 1.4, dmg: m.atk * 0.6, lv: m.lv }); }
function burst(x, y, z, n, c, sp, life) { for (let k = 0; k < n; k++) { const a = rr(0, TAU), e = rr(-0.3, 1), s = rr(0.3, 1) * sp; spark({ x, y, z, vx: Math.cos(a) * s * Math.cos(e), vy: Math.sin(e) * s + 1, vz: Math.sin(a) * s * Math.cos(e), drag: 2.5, grav: 4, life: rr(0.5, 1) * life * 1.5, size: rr(0.1, 0.28), r: c[0], g: c[1], b: c[2] }); } }

// ---------- vật rơi, linh thảo, rương, linh mạch, địa danh ----------
function worldTick(dt) {
  for (const d of G.drops) { d.t += dt; const dd = Math.hypot(P.x - d.x, P.z - d.z); if (d.t > 0.6 && dd < 7) { d.x = lerp(d.x, P.x, dt * 8); d.z = lerp(d.z, P.z, dt * 8); d.y = lerp(d.y, P.y + 1, dt * 8); }
    if (d.t > 0.6 && dd < 1.2) { d.got = true; P.stones += d.stones; sfx('coin', 0.5); dmgText(P.x, P.y + 2, '+' + d.stones + ' linh thạch', '#b6f5ff'); if (d.item) { P.items[d.item]++; toast('Nhặt được <b>' + ITEMS[d.item].n + '</b>'); } }
    if (Math.random() < dt * 8) spark({ x: d.x + rr(-0.2, 0.2), y: d.y, z: d.z + rr(-0.2, 0.2), vx: 0, vy: 1.5, vz: 0, life: 0.6, size: 0.18, r: 0.4, g: 0.95, b: 1 }); }
  G.drops = G.drops.filter(d => !d.got && d.t < 60);
  // linh thảo / rương: hiện gợi ý khi đứng gần
  G.near = null; const now = Date.now();
  for (let i = 0; i < WORLD.herbs.length; i++) { const h = WORLD.herbs[i]; if ((P.herbT[i] || 0) > now) continue; const d = Math.hypot(P.x - h.x, P.z - h.z);
    if (d < 40 && Math.random() < dt * 3) spark({ x: h.x + rr(-0.4, 0.4), y: h.y + rr(0.2, 0.8), z: h.z + rr(-0.4, 0.4), vx: 0, vy: 0.8, vz: 0, life: 1, size: 0.12, r: HERBS[h.kind].col[0], g: HERBS[h.kind].col[1], b: HERBS[h.kind].col[2] });
    if (d < 2.6) G.near = { k: 'herb', i, h }; }
  WORLD.chests.forEach((c, i) => { if (P.chests.includes(i)) return; const d = Math.hypot(P.x - c.x, P.z - c.z);
    if (d < 260 && Math.random() < dt * 4) spark({ x: c.x + rr(-0.3, 0.3), y: c.y + 1 + rr(0, 14), z: c.z + rr(-0.3, 0.3), vx: 0, vy: 2, vz: 0, life: 1.4, size: 0.35, r: 1, g: 0.85, b: 0.35 });
    if (d < 2.8) G.near = { k: 'chest', i, c }; });
  for (const n of G.npcs) if (Math.hypot(P.x - n.x, P.z - n.z) < 4) G.near = { k: 'npc', n };
  G.vein = WORLD.veins.find(v => Math.hypot(P.x - v.x, P.z - v.z) < 14);
  for (const v of WORLD.veins) if (Math.hypot(P.x - v.x, P.z - v.z) < 90 && Math.random() < dt * 5) spark({ x: v.x + rr(-6, 6), y: v.y + rr(0, 1), z: v.z + rr(-6, 6), vx: 0, vy: rr(1, 3), vz: 0, life: 2, size: 0.2, r: 0.4, g: 0.95, b: 1 });
  for (const p of WORLD.pois) if (!P.disc[p.n] && Math.hypot(P.x - p.x, P.z - p.z) < p.r) { P.disc[p.n] = 1; const rw = Math.round(tuviNeed(P.tier) * 0.15) + 10; bigMsg('Khám phá: ' + p.n, '#d8f0ff'); gainTuvi(rw); toast('Phát hiện địa danh mới, +' + rw + ' tu vi.'); save(); }
}
function interact() {
  const N = G.near; if (!N || P.dead) return;
  if (N.k === 'herb') { const H = HERBS[N.h.kind], rw = Math.round(tuviNeed(P.tier) * H.tv * clamp(1 + (N.h.lv - P.tier) * 0.08, 0.3, 2)); P.herbT[N.i] = Date.now() + 180000; sfx('pick'); gainTuvi(rw, N.h.x, N.h.y + 1, N.h.z); toast('Hái được <b>' + H.n + '</b>: +' + rw + ' tu vi'); }
  if (N.k === 'chest') { P.chests.push(N.i); const c = N.c, st = Math.round((40 + c.lv * 18) * rr(0.8, 1.3)); P.stones += st; const it = pick(['hoixuan', 'hoilinh', 'tukhi', 'tukhi', c.lv > 6 ? 'phacanh' : 'trucco']); P.items[it]++;
    const rw = Math.round(tuviNeed(P.tier) * 0.35); gainTuvi(rw); sfx('level', 0.6); burst(c.x, c.y + 1, c.z, 50, [1, 0.85, 0.3], 8, 0.8); bigMsg('Rương báu!', '#ffd76a'); toast('+' + st + ' linh thạch, <b>' + ITEMS[it].n + '</b>, +' + rw + ' tu vi'); save(); }
  if (N.k === 'npc') npcTalk(N.n);
}
function npcTalk(n) {
  if (n.role === 'elder') {
    const Q = P.quest;
    if (Q && Q.n >= Q.need) { const rw = Math.round(tuviNeed(P.tier) * 0.45), st = 25 + P.tier * 12; gainTuvi(rw); P.stones += st; P.quest = null; sfx('level', 0.6); panel('Trưởng Lão', '<p>"Làm tốt lắm. Đây là phần thưởng của tông môn."</p><p>+' + rw + ' tu vi, +' + st + ' linh thạch.</p>'); save(); return; }
    if (Q) { panel('Trưởng Lão', '<p>"Nhiệm vụ của ngươi: diệt <b>' + Q.need + ' ' + MON[Q.kind].n + '</b> (' + Q.n + '/' + Q.need + ').<br>Chúng ở vùng ' + Q.where + '."</p><p><button onclick="P.quest=null;closePanel();toast(\'Đã hủy nhiệm vụ.\')">Hủy nhiệm vụ</button></p>'); return; }
    // chọn loài hợp cảnh giới
    const opts = []; for (const [b, L] of Object.entries(BIOME_MON)) for (const k of L) opts.push({ k, b });
    const lvAt = b => b === 'c' ? 2 : 0, want = P.tier;
    const ring = clamp(150 + want * 36 + 20, 200, 1050), B = BIOMES.find(x => x.id !== 'c') || BIOMES[0];
    const pick1 = P.tier < 4 ? pick(BIOME_MON.c.filter(k => !MON[k].passive || P.tier < 2)) : pick(opts.filter(o => o.b !== 'c')).k;
    const where = P.tier < 4 ? 'quanh Linh Sơn Tông (cách cổng vài trăm bước)' : BIOMES.filter(b => BIOME_MON[b.id].includes(pick1)).map(b => b.name).join(' / ') + ' (cách tông môn khoảng ' + Math.round(ring) + ' bước)';
    P.quest = { kind: pick1, need: 5 + (Math.random() * 4 | 0), n: 0, where };
    panel('Trưởng Lão', '<p>"Đệ tử ' + tierName(P.tier) + ', tông môn giao cho ngươi việc này:<br>Diệt <b>' + P.quest.need + ' ' + MON[pick1].n + '</b> ở ' + where + '."</p><p>Thưởng: tu vi + linh thạch.</p>');
    save(); return;
  }
  if (n.role === 'alch') { shopPanel(); return; }
  if (n.role === 'sect') { sectTalk(n); return; }
  if (n.role === 'lib') { panel('Tàng Kinh Các', '<p>"Cảnh giới tu tiên:"</p><p>' + REALMS.map((r, i) => '<b>' + r.n + '</b>' + (r.kiep ? ' (lôi kiếp ' + r.kiep + ' đạo)' : '')).join(' → ') + '</p><p>Chiêu thức:<br>' + SKILLS.map(s => s.icon + ' <b>' + s.name + '</b> — mở ở ' + tierName(s.tier) + ': ' + s.desc).join('<br>') + '</p><p>Mẹo: ngồi thiền (C) ở <b>linh mạch</b> (pha lê phát sáng) tu luyện nhanh gấp 4. Linh thảo, rương báu và địa danh mới đều cho tu vi.</p>'); }
}
function meditateTick(dt) {
  if (!P.med) return; const st = pStats(), k = G.vein ? 4 : 1;
  gainTuvi(tuviNeed(P.tier) * 0.004 * k * dt * (1 + (P.tier < 9 ? 0.5 : 0)));
  P.hp = Math.min(st.hp, P.hp + st.hp * 0.04 * dt); P.mp = Math.min(st.mp, P.mp + st.mp * 0.08 * dt);
  const c = realmOf(P.tier).col; if (Math.random() < dt * (G.vein ? 30 : 10)) { const a = rr(0, TAU), r = rr(2, 5); spark({ x: P.x + Math.cos(a) * r, y: P.y + rr(0, 3), z: P.z + Math.sin(a) * r, vx: 0, vy: 0, vz: 0, tx: P.x, ty: P.y + 0.9, tz: P.z, pull: 1.6, life: 1.6, size: 0.18, r: c[0], g: c[1], b: c[2] }); }
}
function useItem(id) {
  if (!P.items[id]) { toast('Hết ' + ITEMS[id].n + '. Mua ở Đan Các trong tông môn.'); return; }
  const st = pStats(); P.items[id]--; sfx('pick');
  if (id === 'hoixuan') P.hp = Math.min(st.hp, P.hp + st.hp * 0.5);
  if (id === 'hoilinh') P.mp = Math.min(st.mp, P.mp + st.mp * 0.6);
  if (id === 'daihoi') P.hp = st.hp;
  if (id === 'tukhi') gainTuvi(Math.round(tuviNeed(P.tier) * 0.3), P.x, P.y + 2, P.z);
  if (id === 'trucco' || id === 'phacanh') { P.items[id]++; toast(ITEMS[id].n + ' tự dùng khi đột phá (phím B).'); }
}
function npcInit() {
  const S = WORLD.npcSpots, M = modelLoad('hero');
  G.npcs = [
    { role: 'elder', name: 'Trưởng Lão', x: S.elder.x, z: S.elder.z, a: S.elder.a, tint: [1.5, 1.45, 1.35, 0], M, anim: { clip: 'idle', t: 0 } },
    { role: 'alch', name: 'Đan Sư', x: S.alch.x, z: S.alch.z, a: S.alch.a, tint: [1.3, 0.85, 0.6, 0], M, anim: { clip: 'idle', t: 0.7 } },
    { role: 'lib', name: 'Thủ Các', x: S.lib.x, z: S.lib.z, a: S.lib.a, tint: [0.7, 0.9, 1.3, 0], M, anim: { clip: 'idle', t: 1.4 } }
  ];
  for (const n of G.npcs) { n.y = groundY(n.x, n.z); colAdd(n.x, n.z, 0.6); }
}
