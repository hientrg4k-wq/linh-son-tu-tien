// ===== Tông môn đối thủ (Kim Hổ, Lục Xà, Hắc Long, Bạch Ưng) và Tán Tu =====
// Mỗi tông môn có sơn môn riêng, đệ tử canh giữ + tuần tra địa bàn, một chưởng môn.
// Các tông môn ít đánh nhau; Tán Tu ban ngày tụ ở trại, ban đêm đi lượn gây sự với mọi người.
const FACS = {
  kh: { n: 'Kim Hổ Tông', tint: [1.45, 1.15, 0.45], mc: '#ffcf3a', style: 'swarm', master: 'Kim Hổ Tôn Giả', group: [4, 6], hp: 0.85, atk: 0.9, spd: 7.5, pag: [1.2, 1.0, 0.6], talk: 'Kim Hổ Tông người đông thế mạnh, đi đâu cũng thành bầy.',
    gear: 'Kim Hổ Bào', perk: { hp: 1.25, def: 1.1 }, pd: 'máu +25%, thủ +10%', sk: { id: 'ho', n: 'Hổ Khiếu', icon: '🐯', mp: 20, cd: 10, desc: 'Gầm vang đánh mọi kẻ địch trong 8 bước, hồi 35% máu cho đồng môn.' } },
  lx: { n: 'Lục Xà Môn', tint: [0.55, 1.25, 0.6], mc: '#5be38a', style: 'range', master: 'Lục Xà Bà Bà', group: [3, 4], hp: 0.8, atk: 1.0, spd: 7, pag: [0.7, 1.05, 0.75], talk: 'Lục Xà Môn đánh từ xa, kẻ nào lại gần thì ăn độc kiếm.',
    gear: 'Xà Lân Giáp', perk: { mp: 1.25, atk: 1.08 }, pd: 'linh lực +25%, công +8%', sk: { id: 'xa', n: 'Độc Xà Tiễn', icon: '🐍', mp: 18, cd: 7, desc: 'Bắn 5 mũi độc tiễn hình quạt; trúng thì nhiễm độc mất máu 5 giây.' } },
  hl: { n: 'Hắc Long Tông', tint: [0.5, 0.42, 0.5], mc: '#ff4b5c', style: 'melee', master: 'Hắc Long Lão Tổ', group: [3, 5], hp: 1.15, atk: 1.1, spd: 8, pag: [0.55, 0.5, 0.6], talk: 'Hắc Long Tông chỉ tin vào thanh kiếm trong tay.',
    gear: 'Hắc Long Kiếm', perk: { atk: 1.18 }, pd: 'công +18%', sk: { id: 'long', n: 'Hắc Long Trảm', icon: '🐉', mp: 22, cd: 8, desc: 'Chém một vệt kiếm khí đen hình quạt phía trước, sát thương rất lớn.' } },
  bu: { n: 'Bạch Ưng Cốc', tint: [1.45, 1.5, 1.65], mc: '#8fd3ff', style: 'ambush', master: 'Bạch Ưng Tiên Tử', group: [3, 5], hp: 0.95, atk: 1.15, spd: 9.5, pag: [1.25, 1.25, 1.35], talk: 'Bạch Ưng Cốc ra tay nhanh như chim ưng vồ mồi.',
    gear: 'Ưng Vũ Y', perk: { spd: 1.15, def: 1.12, atk: 1.05 }, pd: 'tốc độ +15%, thủ +12%, công +5%', sk: { id: 'ung', n: 'Ưng Kích', icon: '🦅', mp: 16, cd: 6, desc: 'Lao vút tới kẻ địch gần nhất (tới 22 bước) và chém một nhát mạnh.' } },
  tt: { n: 'Tán Tu', tint: [1.0, 0.72, 0.55], mc: '#ff9a3c', style: 'rogue', master: 'Tán Tu Đầu Lĩnh', group: [3, 5], hp: 0.9, atk: 1.0, spd: 9 }
};
for (const [id, F] of Object.entries(FACS)) {
  const base = { m: 'hero', fac: id, human: true, r: 0.5, idle: 'idle', walk: 'walk', run: 'run', atkC: 'attack', die: null, aggro: 0 };
  MON['de_' + id] = Object.assign({}, base, { n: id === 'tt' ? 'Tán Tu' : 'Đệ tử ' + F.n, tint: F.tint, hp: F.hp, atk: F.atk, spd: F.spd, exp: 1.3 });
  MON['al_' + id] = Object.assign({}, base, { n: 'Đồng môn ' + F.n, tint: F.tint.map(v => v * 1.04), hp: F.hp * 1.6, atk: F.atk * 1.1, spd: F.spd * 1.1, exp: 0 });
  MON['ma_' + id] = Object.assign({}, base, { n: F.master, tint: F.tint.map(v => v * 1.08), hp: 9, atk: 1.8, spd: F.spd * 1.05, exp: 9, sc: 1.15, glow: 0.2, master: true, boss: true });
}
const TAUNTS = ['Đứng lại! Giao hết linh thạch ra đây!', 'Đệ tử Linh Sơn à? Đêm nay ngươi xui rồi!', 'Tu tiên mà nghèo thế này sao? Để bọn ta lục túi xem!', 'Đường này bọn ta mở, muốn qua phải nộp phí!', 'Anh em, có con mồi béo kìa!'];
const FT = { t: 0, roamT: 20, repT: 60, grp: 0 };
const isNight = () => (SKY.night || 0) > 0.5;
const baseOf = id => SECT_BASES.find(b => b.id === id);
const facFriendly = m => !!m.fac && !facHostile(m);
function repName(r) { return r >= 40 ? ['Thân thiết', '#7dff9a'] : r >= 10 ? ['Hữu hảo', '#b8f0a0'] : r > -30 ? ['Bình thường', '#f3ecd8'] : ['Thù địch', '#ff6a5a']; }
function facHostile(m) {
  if (m.ally) return false;
  if (m.prov > 0) return true;
  if (m.fac === 'tt') return m.roam || isNight() || (P.rep.tt || 0) <= -30;
  return (P.rep[m.fac] || 0) <= -30;
}
const facEnemies = (a, b) => a !== b && (a === 'tt' || b === 'tt');

// ---------- sơn môn ----------
function buildRivals() {
  for (const B of SECT_BASES) {
    const F = FACS[B.id], l = Math.hypot(B.x, B.z), dx = B.x / l, dz = B.z / l, y = groundY(B.x, B.z), face = Math.atan2(-dx, -dz);
    Object.assign(B, { dx, dz, y, lv: clamp(zoneLv(B.x, B.z) + 1, 2, 30) });
    if (B.id === 'tt') {   // trại tán tu: vòng đá, đèn, đống lửa
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, x = B.x + Math.cos(a) * 24, z = B.z + Math.sin(a) * 24; if (k === 3) continue; scatterAddT(pick2(['rock0', 'rock2', 'rock3']), x, groundY(x, z) - 0.8, z, a, srr(1.8, 2.8), [0.85, 0.8, 0.75]); colAdd(x, z, 2); }
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3, x = B.x + Math.cos(a) * 10, z = B.z + Math.sin(a) * 10; scatterAddT('lantern', x, groundY(x, z), z, a, 0.8, [1, 0.8, 0.6], 0.2); colAdd(x, z, 0.5); }
      for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, x = B.x + Math.cos(a) * 1.6, z = B.z + Math.sin(a) * 1.6; scatterAddT('rock3', x, y - 0.3, z, a, 0.5, [0.4, 0.35, 0.3]); }
      colAdd(B.x, B.z, 1.6);
      WORLD.pois.push({ n: 'Tán Tu Trại', x: B.x, z: B.z, r: 60, sect: 1 });
      continue;
    }
    const pr = MODELS.pagoda ? MODELS.pagoda.r : 8, px = B.x + dx * 18, pz = B.z + dz * 18;
    scatterAddT('pagoda', px, groundY(px, pz) - 0.3, pz, face, 0.95, F.pag); colAdd(px, pz, pr * 0.95 * 0.8);
    const gx = B.x - dx * 40, gz = B.z - dz * 40, gs = 0.95;
    scatterAddT('gate', gx, groundY(gx, gz) - 0.2, gz, Math.atan2(dx, dz), gs, F.pag);
    for (const s of [-1, 1]) colAdd(gx + dz * s * 5.5 * gs, gz - dx * s * 5.5 * gs, 0.9);
    for (let t = -30; t <= 0; t += 10) for (const s of [-1, 1]) { const x = B.x + dx * t + dz * s * 6, z = B.z + dz * t - dx * s * 6; scatterAddT('lantern', x, groundY(x, z), z, face, 1, [1, 1, 1], 0.12); colAdd(x, z, 0.6); }
    for (let a = 0; a < TAU; a += TAU / 30) { const x = B.x + Math.cos(a) * 52, z = B.z + Math.sin(a) * 52; if (Math.cos(a) * -dx + Math.sin(a) * -dz > 0.93) continue; scatterAddT(pick2(['shrub1', 'shrub2']), x, groundY(x, z) - 0.1, z, a, 1.6, F.pag); colAdd(x, z, 1.4); }
    B.npc = { x: B.x + dx * 4, z: B.z + dz * 4, a: face };
    WORLD.pois.push({ n: F.n, x: B.x, z: B.z, r: 70, sect: 1 });
  }
}
function facInit() {
  if (!P.rep) P.rep = {}; for (const id in FACS) if (P.rep[id] == null) P.rep[id] = 0;
  const M = modelLoad('hero');
  for (const B of SECT_BASES) { if (!B.npc) continue; const F = FACS[B.id];
    const n = { role: 'sect', fac: B.id, name: 'Chấp Sự ' + F.n, x: B.npc.x, z: B.npc.z, a: B.npc.a, tint: F.tint.map(v => v * 1.05).concat(0), M, anim: { clip: 'idle', t: rr(0, 2) } };
    n.y = groundY(n.x, n.z); colAdd(n.x, n.z, 0.6); G.npcs.push(n); }
}

// ---------- sinh ra người ----------
function facSpawn(id, B, n, opt, at) {
  const out = [], F = FACS[id];
  for (let k = 0; k < n; k++) {
    let x, z, lv;
    if (opt.master) { x = B.x + B.dz * 8; z = B.z - B.dx * 8; lv = B.lv + 4; }
    else if (at) { x = at.x + rr(-5, 5); z = at.z + rr(-5, 5); lv = opt.ally ? Math.max(1, P.tier - 1) : opt.roam ? clamp(P.tier + (Math.random() * 3 | 0) - 1, 1, MAX_TIER) : B.lv + (Math.random() * 3 | 0) - 1; }
    else { const a = rr(0, TAU), d = rr(6, 30); x = B.x + Math.cos(a) * d; z = B.z + Math.sin(a) * d; lv = B.lv + (Math.random() * 3 | 0) - 1; }
    const m = monMake((opt.master ? 'ma_' : opt.ally ? 'al_' : 'de_') + id, x, z, clamp(lv, 0, MAX_TIER), { x, z }); if (!m) continue;
    Object.assign(m, opt, { fac: id, side: Math.random() < 0.5 ? -1 : 1, prov: 0 }); if (opt.master) m.bossK = 'ma_' + id;
    out.push(m);
  }
  return out;
}
function facTick(dt) {
  // lửa trại tán tu
  const C = baseOf('tt'); if (C && Math.hypot(P.x - C.x, P.z - C.z) < 160 && Math.random() < dt * 25) spark({ x: C.x + rr(-0.6, 0.6), y: C.y + 0.3, z: C.z + rr(-0.6, 0.6), vx: rr(-0.3, 0.3), vy: rr(1.5, 3), vz: rr(-0.3, 0.3), life: rr(0.6, 1.2), size: rr(0.35, 0.7), s1: 0.1, r: 1, g: rr(0.4, 0.65), b: 0.12 });
  // quan hệ dịu dần theo thời gian
  if ((FT.repT -= dt) <= 0) { FT.repT = 60; for (const id in P.rep) if (P.rep[id] < 0) P.rep[id]++; }
  if ((FT.t -= dt) > 0) return; FT.t = 2;
  const night = isNight();
  for (const B of SECT_BASES) {
    const d = Math.hypot(P.x - B.x, P.z - B.z); if (d > 320) continue;
    const mine = G.mons.filter(m => m.fac === B.id && m.state !== 'dead');
    if (B.id === 'tt') { if (!night && mine.filter(m => m.camp).length < 5) facSpawn('tt', B, 5 - mine.filter(m => m.camp).length, { camp: true }); continue; }
    const guards = mine.filter(m => m.guard).length; if (guards < 6) facSpawn(B.id, B, 6 - guards, { guard: true });
    if (!mine.some(m => m.D.master) && (P.bossT['ma_' + B.id] || 0) < Date.now()) facSpawn(B.id, B, 1, { master: true });
    if (d < 280 && !mine.some(m => m.lead !== undefined) && Math.random() < 0.35) {   // nhóm tuần tra địa bàn
      for (let t = 0; t < 10; t++) { const a = rr(0, TAU), r = rr(90, 150), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
        if (!okGround(x, z, 150) || Math.hypot(x - B.x, z - B.z) > 260) continue;
        const F = FACS[B.id], n = F.group[0] + (Math.random() * (F.group[1] - F.group[0] + 1) | 0), g = facSpawn(B.id, B, n, {}, { x, z });
        g.forEach((m, i) => { m.lead = i ? g[0] : null; m.off = [(i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.8, -Math.ceil(i / 2) * 1.6]; }); break; }
    }
  }
  // tán tu đi lượn ban đêm, tìm người gây sự
  const roam = G.mons.filter(m => m.fac === 'tt' && m.roam && m.state !== 'dead');
  FT.roamT -= 2;
  if (night && !roam.length && FT.roamT <= 0 && Math.hypot(P.x, P.z) > 130 && !nearBase(P.x, P.z, 110) && !P.dead) {
    for (let t = 0; t < 12; t++) { const a = rr(0, TAU), r = rr(90, 130), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!okGround(x, z, 140)) continue;
      const n = 3 + (Math.random() * 3 | 0), g = facSpawn('tt', C, n, { roam: true, grp: ++FT.grp }, { x, z });
      if (P.tier >= 6 && Math.random() < 0.5) { const L = facSpawn('tt', C, 1, { roam: true, grp: FT.grp }, { x, z }); for (const m of L) { m.D = MON.ma_tt; m.max = m.hp = Math.round(statsAt(m.lv).hp * 0.55 * 6); m.atk *= 1.6; m.sc = 1.12; } g.push(...L); }
      g.forEach((m, i) => { m.lead = i ? g[0] : null; m.off = [(i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.7, -Math.ceil(i / 2) * 1.4]; });
      FT.roamT = rr(60, 110); break; }
  }
  if (!night) for (const m of roam) { m.roam = false; m.goHome = true; m.home = { x: C.x + rr(-8, 8), z: C.z + rr(-8, 8) }; }
}

// ---------- trí khôn ----------
function facPickTarget(m) {
  if (m.ally) return allyPick(m);
  const F = FACS[m.fac], cur = m.tgt, dP = Math.hypot(P.x - m.x, P.z - m.z);
  if (cur === P && !P.dead && dP < 45 && facHostile(m) && !inSect(P.x, P.z)) return P;
  if (cur && cur !== P && cur.state !== 'dead' && !cur.gone && Math.hypot(cur.x - m.x, cur.z - m.z) < 30) return cur;
  if (!P.dead && facHostile(m) && !inSect(P.x, P.z)) {
    const B = baseOf(m.fac), inBase = B && Math.hypot(P.x - B.x, P.z - B.z) < 60;
    const range = m.roam ? 70 : inBase && m.fac !== 'tt' ? 75 : F.style === 'ambush' ? 12 : 18;
    if (dP < range) return P;
  }
  let best = null, bd = 22;
  for (const o of G.mons) { if (!o.fac || o.state === 'dead' || !facEnemies(m.fac, o.fac)) continue; const d = Math.hypot(o.x - m.x, o.z - m.z); if (d < bd) { bd = d; best = o; } }
  return best;
}
function facUpdate(m, dt) {
  const D = m.D, F = FACS[m.fac];
  m.hit = Math.max(0, m.hit - dt); m.cd -= dt; m.prov = Math.max(0, m.prov - dt); m.dash = Math.max(0, (m.dash || 0) - dt);
  if (m.state === 'dead') { m.dieT += dt; m.tip = Math.min(1, m.dieT * 2.5); animTick(m.anim, m.M, dt); if (m.dieT > 3) m.gone = true; return; }
  if ((m.scanT = (m.scanT || 0) - dt) <= 0) { m.scanT = 0.4; const T0 = m.tgt; m.tgt = facPickTarget(m);
    if (m.tgt && !T0) { if (F.style === 'ambush') m.dash = 1.6; if (m.tgt === P && m.roam && FT.taunted !== m.grp) { FT.taunted = m.grp; toast('<b>Tán Tu:</b> "' + pick(TAUNTS) + '"'); sfx('fail', 0.4); } } }
  const T = m.tgt; let spd = 0, ta = m.a;
  if (m.state === 'atk') {
    m.t += dt; if (T) ta = Math.atan2(T.x - m.x, T.z - m.z);
    if (!m.hitDone && m.t >= 0.35) { m.hitDone = true; if (T && Math.hypot(T.x - m.x, T.z - m.z) < 2.9 + (T === P ? 0 : T.D.r * T.sc)) facHit(m, T, D.master ? 1.2 : 1); }
    if (m.t >= 0.75) { m.state = 'chase'; m.cd = rr(0.7, 1.5) * (D.master ? 0.8 : 1); }
  } else if (m.state === 'cast') { m.t -= dt; if (T) ta = Math.atan2(T.x - m.x, T.z - m.z); if (m.t <= 0) m.state = 'chase'; }
  else if (T) {
    m.state = 'chase';
    const d = Math.hypot(T.x - m.x, T.z - m.z), reach = 1.9 + (T === P ? 0 : T.D.r * T.sc), leash = m.roam ? 220 : D.master ? 60 : m.guard ? 80 : 160;
    ta = Math.atan2(T.x - m.x, T.z - m.z);
    if (m.ally) { if (Math.hypot(m.x - P.x, m.z - P.z) > 35) { m.tgt = null; m.state = 'idle'; } }
    else if (!m.roam && Math.hypot(m.x - m.home.x, m.z - m.home.z) > leash) { m.tgt = null; m.prov = 0; m.state = 'return'; }
    else if ((F.style === 'range' || D.master || m.fac === 'tt' && m.lead === null) && m.cd <= 0 && d > 5 && d < 18) {
      facShoot(m, T); m.cd = D.master ? rr(2.5, 3.5) : rr(1.8, 3); m.state = 'cast'; m.t = 0.5; animSet(m.anim, 'attack'); m.anim.t = 1.25;
    } else if (F.style === 'range' && !D.master && d < 9 && d > reach) { ta += m.side * 1.9; spd = D.spd * 0.55; }
    else if (d < reach) { if (m.cd <= 0) { m.state = 'atk'; m.t = 0; m.hitDone = false; animSet(m.anim, 'attack'); m.anim.t = pick([0.35, 1.25, 2.1]); } }
    else { spd = D.spd * (m.dash > 0 ? 1.8 : 1); if (F.style === 'swarm' || m.fac === 'tt') ta += m.side * 0.5 * clamp((d - 3) / 10, 0, 1); }
  } else if (m.ally) {   // đồng môn: đi theo người chơi, hồi máu khi rảnh
    const c = Math.cos(P.a), s = Math.sin(P.a), tx = P.x + m.off[0] * c + m.off[1] * s, tz = P.z - m.off[0] * s + m.off[1] * c, d = Math.hypot(tx - m.x, tz - m.z);
    m.hp = Math.min(m.max, m.hp + m.max * 0.05 * dt); m.state = 'follow';
    if (d > 1) { ta = Math.atan2(tx - m.x, tz - m.z); spd = Math.min(D.spd * 1.4, d * 1.6); } else ta = P.a;
  } else if (m.state === 'return' || m.goHome) {
    const dx = m.home.x - m.x, dz = m.home.z - m.z;
    if (Math.hypot(dx, dz) < 3) { m.state = 'idle'; m.t = rr(2, 5); m.hp = Math.min(m.max, m.hp + m.max * 0.5); if (m.goHome) { m.goHome = false; m.camp = true; } }
    else { ta = Math.atan2(dx, dz); spd = D.spd * 0.6; m.hp = Math.min(m.max, m.hp + m.max * 0.08 * dt); }
  } else if (m.lead) {   // đi theo trưởng nhóm
    const L = m.lead; if (L.state === 'dead' || L.gone) { m.lead = null; }
    else { const c = Math.cos(L.a), s = Math.sin(L.a), tx = L.x + m.off[0] * c + m.off[1] * s, tz = L.z - m.off[0] * s + m.off[1] * c, d = Math.hypot(tx - m.x, tz - m.z);
      if (L.tgt && !m.tgt) m.tgt = L.tgt;
      if (d > 0.8) { ta = Math.atan2(tx - m.x, tz - m.z); spd = Math.min(D.spd, d * 1.5 + (L.speed || 0)); } else ta = L.a; }
  } else if (m.lead === null) {   // trưởng nhóm: tuần tra / đi lượn
    if (m.roam) { const d = Math.hypot(P.x - m.x, P.z - m.z); ta = Math.atan2(P.x - m.x, P.z - m.z); spd = d > 12 ? D.spd * 0.45 : 0; }
    else { const B = baseOf(m.fac); if (!m.wp || Math.hypot(m.wp.x - m.x, m.wp.z - m.z) < 3 || (m.t -= dt) < 0) { for (let t = 0; t < 8; t++) { const a = rr(0, TAU), r = rr(60, 230), x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r; if (okGround(x, z, 140)) { m.wp = { x, z }; break; } } m.t = 40; }
      if (m.wp) { ta = Math.atan2(m.wp.x - m.x, m.wp.z - m.z); spd = D.spd * 0.32; } }
  } else if (m.state === 'idle') { m.t -= dt; if (m.t < 0 && !D.master) { m.state = 'wander'; const a = rr(0, TAU), d = rr(3, 12); m.tx = m.home.x + Math.cos(a) * d; m.tz = m.home.z + Math.sin(a) * d; m.t = rr(4, 9); } }
  else if (m.state === 'wander') { const dx = m.tx - m.x, dz = m.tz - m.z; m.t -= dt; if (Math.hypot(dx, dz) < 1.2 || m.t < 0) { m.state = 'idle'; m.t = rr(3, 8); } else { ta = Math.atan2(dx, dz); spd = D.spd * 0.25; } }
  else m.state = 'idle';
  m.a += wrapA(ta - m.a) * Math.min(1, dt * 7); m.speed = spd;
  if (spd > 0) {
    const nx = m.x + Math.sin(ta) * spd * dt, nz = m.z + Math.cos(ta) * spd * dt;
    if (groundY(nx, nz) > WATER + 0.3 && inWorld(nx, nz) && !(inSect(nx, nz) && !inSect(m.x, m.z))) { m.x = nx; m.z = nz; collide(m, 0.45); }
    else if (m.state === 'wander') m.state = 'idle';
  }
  for (const o of G.mons) { if (o === m || o.state === 'dead') continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), mn = (m.D.r * m.sc + o.D.r * o.sc) * 0.9; if (d < mn && d > 0.01) { m.x += dx / d * (mn - d) * 0.5; m.z += dz / d * (mn - d) * 0.5; } }
  { const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz); if (d < 0.9 && d > 0.01) { m.x += dx / d * (0.9 - d); m.z += dz / d * (0.9 - d); } }
  m.y = lerp(m.y, groundY(m.x, m.z), Math.min(1, dt * 10));
  if (m.state !== 'atk' && m.state !== 'cast') animSet(m.anim, spd > 6 ? 'run' : spd > 0.3 ? 'walk' : 'idle', true);
  animTick(m.anim, m.M, dt, m.anim.clip === 'run' ? clamp(spd / 9, 0.7, 1.5) : m.anim.clip === 'walk' ? clamp(spd / 3, 0.6, 1.6) : 1);
}
function facHit(m, T, mult) {
  if (T === P) { const had = P.stones; playerHurt(m.atk * mult, m.lv, m);
    if (P.dead && m.fac === 'tt') { const lost = Math.round(had * 0.15); P.stones -= lost; if (lost) toast('Tán tu cướp mất <b>' + lost + '</b> linh thạch!'); } }
  else { const r = dmgCalc(m.atk, mult, T.def, m.lv, T.lv); monHurt(T, r.d, false, m); }
  sfx('hit', 0.3);
}
function facShoot(m, T) {
  const F = FACS[m.fac], c = F.mc, col = [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];
  const n = m.D.master ? 3 : 1, ty = (T === P ? P.y + 1 : T.y + T.M.h * T.sc * 0.5);
  for (let k = 0; k < n; k++) { const a = Math.atan2(T.x - m.x, T.z - m.z) + (k - (n - 1) / 2) * 0.18, d = Math.max(1, Math.hypot(T.x - m.x, T.z - m.z));
    G.proj.push({ k: 'fk', x: m.x + Math.sin(a), y: m.y + 1.3, z: m.z + Math.cos(a), vx: Math.sin(a) * 26, vz: Math.cos(a) * 26, vy: (ty - m.y - 1.3) / d * 26, a, life: 1.2, dmg: m.atk * 0.85, lv: m.lv, src: m, tgt: T, col }); }
  sfx('qi', 0.35);
}
function facProj(p, dt) {   // trả về true nếu đạn biến mất
  spark({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, life: 0.3, size: 0.45, r: p.col[0], g: p.col[1], b: p.col[2] });
  if (p.y < groundY(p.x, p.z)) return true;
  const T = p.tgt;
  if (T === P) { if (!P.dead && Math.hypot(P.x - p.x, P.z - p.z) < 1.3 && Math.abs(P.y + 1 - p.y) < 1.6) { playerHurt(p.dmg, p.lv, p.src); return true; } return false; }
  if (T && T.state !== 'dead' && Math.hypot(T.x - p.x, T.z - p.z) < T.D.r * T.sc + 0.8) { const r = dmgCalc(p.dmg, 1, T.def, p.lv, T.lv); monHurt(T, r.d, false, p.src); return true; }
  return false;
}
function facOnHurt(m, src) {
  m.lastHit = src;
  if (src === P) {
    const F = FACS[m.fac], was = facHostile(m);
    for (const o of G.mons) if (o.fac === m.fac && o.state !== 'dead' && Math.hypot(o.x - m.x, o.z - m.z) < 30) { o.prov = 40; o.tgt = P; }
    if (!was && m.fac !== 'tt') toast('<b>' + F.n + '</b> nổi giận! Đệ tử xung quanh lao vào ngươi.');
  } else if (src && src.fac) m.tgt = src;
}
// trả về true nếu người chơi được thưởng
function facOnDie(m) {
  if (m.ally) { FT.allyT = Date.now() + 60000; toast('Đồng môn đã ngã xuống. Một phút nữa sẽ có người khác tới.'); return false; }
  const byP = !m.lastHit || m.lastHit === P, id = m.fac;
  if (m.D.master) P.bossT['ma_' + id] = Date.now() + 600000;
  if (!byP) return false;
  if (id === 'tt') {
    for (const k in P.rep) if (k !== 'tt') P.rep[k] = Math.min(100, P.rep[k] + 2);
    P.rep.tt -= 4; G.drops.push({ x: m.x + 0.5, y: m.y + 0.5, z: m.z, t: 0, stones: Math.round((6 + m.lv * 3) * rr(0.8, 1.6)), item: null });
    const Q = P.squest; if (Q && Q.n < Q.need) { Q.n++; if (Q.n >= Q.need) toast('Đã diệt đủ Tán Tu! Về gặp <b>Chấp Sự ' + FACS[Q.fac].n + '</b> nhận thưởng.'); }
  } else {
    const before = P.rep[id]; P.rep[id] = Math.max(-100, P.rep[id] - (m.D.master ? 60 : 12));
    if (P.sect === id && P.rep[id] < 10) { sectLeave(true); return true; }
    if (before > -30 && P.rep[id] <= -30) { bigMsg(FACS[id].n + ' truy sát!', '#ff6a5a'); toast('<b>' + FACS[id].n + '</b> coi ngươi là kẻ thù. Đến Chấp Sự của họ nộp linh thạch để giảng hòa.'); }
  }
  return true;
}

// ---------- chấp sự ----------
function sectTalk(n) {
  const id = n.fac, F = FACS[id], rep = P.rep[id] || 0, cost = 60 + P.tier * 25, [rn, rc] = repName(rep);
  let h = '<p>"' + F.talk + '"</p><p>Quan hệ với ' + F.n + ': <b style="color:' + rc + '">' + rn + '</b> (' + rep + ')</p>';
  if (P.sect === id) { const N = allyN(); h += '<p>Ngươi là <b>đệ tử ký danh</b> của bổn môn. Pháp bảo <b>' + F.gear + '</b> (' + F.pd + '), chiêu riêng <b>' + F.sk.icon + ' ' + F.sk.n + '</b> (phím R), ' + N + ' đồng môn đi theo' + (N < 3 ? ' (quan hệ từ 70 được 3 người)' : '') + '.</p><p><button onclick="FT.allyT=0;closePanel();toast(\'Đồng môn đang tới.\')">Gọi đồng môn</button> <button onclick="sectLeave()">Rời tông môn</button></p>'; }
  else if (!P.sect && rep >= 10) h += '<p>"Ngươi đã giúp bổn môn nhiều. Muốn làm <b>đệ tử ký danh</b> của ' + F.n + ' không?"</p><p>Được nhận: pháp bảo <b>' + F.gear + '</b> (' + F.pd + '), chiêu riêng <b>' + F.sk.icon + ' ' + F.sk.n + '</b>: ' + F.sk.desc + ' Và đồng môn đi theo đánh cùng. Mỗi lúc chỉ ở được một tông.</p><p><button onclick="sectJoin(\'' + id + '\')">Gia nhập ' + F.n + '</button></p>';
  else if (!P.sect && rep > -30) h += '<p><small>Muốn gia nhập bổn môn, quan hệ phải từ <b>Hữu hảo</b> (10) trở lên — diệt Tán Tu giúp bổn môn.</small></p>';
  else if (P.sect && rep > -30) h += '<p><small>Ngươi đang là người của ' + FACS[P.sect].n + '.</small></p>';
  if (rep <= -30) h += '<p>"Ngươi đã giết người của bổn môn. Muốn giảng hòa thì nộp <b>' + cost + '</b> linh thạch."</p><p><button onclick="sectPeace(\'' + id + '\')"' + (P.stones < cost ? ' disabled' : '') + '>Nộp ' + cost + ' 💎</button></p>';
  else {
    const Q = P.squest;
    if (Q && Q.fac === id && Q.n >= Q.need) { const st = 80 + P.tier * 30, tv = Math.round(tuviNeed(P.tier) * 0.5); P.stones += st; gainTuvi(tv); P.rep[id] = Math.min(100, rep + 15); P.squest = null; sfx('level', 0.6);
      h += '<p>"Làm tốt lắm! Bổn môn ghi nhận công lao của ngươi."</p><p>Thưởng: <b>' + st + '</b> linh thạch, <b>' + tv + '</b> tu vi, quan hệ +15.</p>'; }
    else if (Q) h += '<p>Nhiệm vụ đang làm: diệt Tán Tu <b>' + Q.n + '/' + Q.need + '</b>' + (Q.fac !== id ? ' (cho ' + FACS[Q.fac].n + ')' : '') + '.</p><p><button onclick="P.squest=null;closePanel();toast(\'Đã bỏ nhiệm vụ.\')">Bỏ nhiệm vụ</button></p>';
    else { const need = 4 + (Math.random() * 3 | 0); P.squest = { fac: id, need, n: 0 };
      h += '<p>"Đám Tán Tu đêm nào cũng kéo nhau đi gây sự. Diệt giúp bổn môn <b>' + need + '</b> tên, ta sẽ hậu tạ."</p><p>Tán Tu ban đêm đi lượn khắp nơi, ban ngày tụ ở <b>Tán Tu Trại</b> (phía tây bắc).</p>'; }
  }
  h += '<p><small>Các tông môn khác: ' + Object.keys(FACS).filter(k => k !== 'tt').map(k => '<span style="color:' + FACS[k].mc + '">' + FACS[k].n + '</span> ' + repName(P.rep[k])[0]).join(' · ') + '</small></p>';
  panel(F.n, h); save();
}
function sectPeace(id) { const cost = 60 + P.tier * 25; if (P.stones < cost) return; P.stones -= cost; P.rep[id] = 0; for (const m of G.mons) if (m.fac === id) { m.prov = 0; if (m.tgt === P) m.tgt = null; } sfx('coin'); closePanel(); toast('Đã giảng hòa với <b>' + FACS[id].n + '</b>.'); save(); }

// ---------- gia nhập tông môn: pháp bảo, chiêu riêng, đồng môn ----------
const ALLY_NAMES = ['Lâm Phong', 'Tô Vân', 'Hàn Lập', 'Mộc Thanh', 'Lý Hạo', 'Vân Nhi', 'Trần Mặc', 'Diệp Linh'];
const allyN = () => (P.rep[P.sect] || 0) >= 70 ? 3 : 2;
function sectPerk(st) {
  const F = P.sect && FACS[P.sect]; if (!F) return st; const k = F.perk;
  if (k.hp) st.hp = Math.round(st.hp * k.hp); if (k.mp) st.mp = Math.round(st.mp * k.mp);
  if (k.atk) st.atk *= k.atk; if (k.def) st.def *= k.def; if (k.spd) st.spd *= k.spd; return st;
}
function sectJoin(id) {
  if (P.sect) return; const F = FACS[id]; P.sect = id; P.rep[id] = Math.max(P.rep[id], 40); FT.allyT = 0;
  closePanel(); sfx('level', 0.8); bigMsg('Gia nhập ' + F.n + '!', F.mc);
  toast('Nhận pháp bảo <b>' + F.gear + '</b> (' + F.pd + ') và chiêu <b>' + F.sk.icon + ' ' + F.sk.n + '</b> — bấm <b>R</b>.'); save();
}
function sectLeave(kicked) {
  const id = P.sect; if (!id) return; const F = FACS[id]; P.sect = null;
  for (const m of G.mons) if (m.ally) { m.gone = true; burst(m.x, m.y + 1, m.z, 20, [1, 1, 1], 5, 0.5); }
  if (kicked) { bigMsg('Bị trục xuất khỏi ' + F.n + '!', '#ff6a5a'); }
  else { P.rep[id] = Math.min(P.rep[id], 0); closePanel(); toast('Đã rời <b>' + F.n + '</b>. Trả lại pháp bảo và chiêu thức.'); }
  save();
}
function allyPick(m) {
  const cur = m.tgt, near = o => Math.hypot(o.x - P.x, o.z - P.z);
  if (cur && cur !== P && cur.state !== 'dead' && !cur.gone && near(cur) < 30) return cur;
  const T = G.target; if (T && T.state !== 'dead' && !T.ally && !facFriendly(T) && near(T) < 25) return T;
  let best = null, bd = 1e9;
  for (const o of G.mons) { if (o === m || o.ally || o.state === 'dead' || near(o) > 20) continue;
    const threat = o.fac ? facHostile(o) || o.tgt === m : !o.D.passive && (o.state === 'chase' || o.state === 'atk');
    if (!threat) continue; const d = Math.hypot(o.x - m.x, o.z - m.z); if (d < bd) { bd = d; best = o; } }
  return best;
}
function allyTick(dt) {
  for (const m of G.mons) { if (m.poison && m.state !== 'dead') { const q = m.poison; q.t -= dt; q.acc += dt;
      if (Math.random() < dt * 10) spark({ x: m.x + rr(-0.4, 0.4), y: m.y + rr(0.3, 1.6), z: m.z + rr(-0.4, 0.4), vx: 0, vy: 1, vz: 0, life: 0.5, size: 0.2, r: 0.3, g: 1, b: 0.35 });
      if (q.acc >= 1) { q.acc -= 1; monHurt(m, Math.max(1, Math.round(q.d)), false); } if (q.t <= 0) m.poison = null; } }
  if (!P.sect) return;
  const al = G.mons.filter(m => m.ally && m.state !== 'dead');
  for (const m of al) if (Math.hypot(m.x - P.x, m.z - P.z) > 70 && !inSect(P.x, P.z)) { const a = P.a + Math.PI + rr(-0.6, 0.6); m.x = P.x + Math.sin(a) * 6; m.z = P.z + Math.cos(a) * 6; m.y = groundY(m.x, m.z); m.tgt = null; }
  if (al.length < allyN() && Date.now() > (FT.allyT || 0) && !P.dead && !inSect(P.x, P.z)) {
    const a = P.a + Math.PI + rr(-0.8, 0.8), x = P.x + Math.sin(a) * 7, z = P.z + Math.cos(a) * 7;
    if (groundY(x, z) > WATER + 0.3) { const [m] = facSpawn(P.sect, baseOf(P.sect), 1, { ally: true }, { x, z });
      if (m) { const i = al.length; m.x = x; m.z = z; m.y = groundY(x, z); m.lead = undefined; m.off = [i === 0 ? -2 : i === 1 ? 2 : 0, i === 2 ? -3.2 : -1.8]; m.nm = pick(ALLY_NAMES);
        burst(x, m.y + 1, z, 24, [1, 1, 1], 5, 0.5); if (!al.length || FT.allyT) toast('Đồng môn <b>' + m.nm + '</b> tới hỗ trợ.'); FT.allyT = al.length + 1 < allyN() ? Date.now() + 1500 : 0; } }
  }
}
function castSect() {
  if (!P.sect || P.dead) return; const F = FACS[P.sect], S = F.sk;
  if ((P.cd.sect || 0) > 0) return; if (P.mp < S.mp) { toast('Không đủ linh lực.'); return; }
  P.mp -= S.mp; P.cd.sect = S.cd; P.med = false; const st = pStats();
  const e = nearestEnemy(S.id === 'ung' ? 22 : 30, 0.3), a = e ? Math.atan2(e.x - P.x, e.z - P.z) : CAM.yaw, fx = Math.sin(a), fz = Math.cos(a); P.a = a;
  const hitR = (x, z, r, mult, ok) => { for (const m of G.mons) { if (m.state === 'dead' || m.ally || facFriendly(m)) continue;
    if (Math.hypot(m.x - x, m.z - z) < r + m.D.r * m.sc && (!ok || ok(m))) { const q = dmgCalc(st.atk, mult, m.def, P.tier, m.lv); monHurt(m, q.d, q.crit); G.target = m; } } };
  animSet(P.anim, 'attack'); P.anim.t = 1.25; P.atkT = 0.35; P.atkHit = true;
  if (S.id === 'ho') {
    hitR(P.x, P.z, 8, 1.8); sfx('boom', 0.5);
    for (let k = 0; k < 60; k++) { const b = k / 60 * TAU; spark({ x: P.x + Math.sin(b) * 1.5, y: P.y + 0.8, z: P.z + Math.cos(b) * 1.5, vx: Math.sin(b) * 14, vy: 0.5, vz: Math.cos(b) * 14, drag: 2, life: 0.6, size: 0.6, s1: 0.2, r: 1, g: 0.8, b: 0.25 }); }
    for (const m of G.mons) if (m.ally && m.state !== 'dead') { m.hp = Math.min(m.max, m.hp + m.max * 0.35); burst(m.x, m.y + 1, m.z, 10, [0.5, 1, 0.5], 3, 0.4); }
  }
  if (S.id === 'xa') { for (let k = -2; k <= 2; k++) { const b = a + k * 0.16; G.proj.push({ k: 'xa', x: P.x + Math.sin(b), y: P.y + 1.2, z: P.z + Math.cos(b), vx: Math.sin(b) * 30, vz: Math.cos(b) * 30, vy: e ? clamp((e.y + 0.8 - P.y - 1.2) / Math.max(1, Math.hypot(e.x - P.x, e.z - P.z)) * 30, -8, 8) : 0, life: 1, dmg: st.atk * 1.1, poison: st.atk * 0.35, hits: new Set() }); } sfx('qi', 0.7); }
  if (S.id === 'long') {
    hitR(P.x, P.z, 7, 3.2, m => Math.abs(wrapA(Math.atan2(m.x - P.x, m.z - P.z) - a)) < 0.8 || Math.hypot(m.x - P.x, m.z - P.z) < 1.5); sfx('boom', 0.6);
    for (let k = 0; k < 50; k++) { const b = a + (k / 49 - 0.5) * 1.6, r = rr(2, 7); spark({ x: P.x + Math.sin(b) * r, y: P.y + rr(0.6, 1.6), z: P.z + Math.cos(b) * r, vx: fx * 4, vy: 0.5, vz: fz * 4, life: 0.5, size: rr(0.4, 0.8), s1: 0.1, r: 0.55, g: 0.08, b: 0.15 }); }
  }
  if (S.id === 'ung') {
    let tx, tz; if (e) { tx = e.x - fx * (1.4 + e.D.r * e.sc); tz = e.z - fz * (1.4 + e.D.r * e.sc); } else { tx = P.x + fx * 10; tz = P.z + fz * 10; }
    for (let k = 0; k <= 20; k++) { const t = k / 20; spark({ x: lerp(P.x, tx, t), y: lerp(P.y, groundY(tx, tz), t) + 1, z: lerp(P.z, tz, t), vx: 0, vy: 0.5, vz: 0, life: 0.5, size: 0.5, r: 0.85, g: 0.95, b: 1 }); }
    if (groundY(tx, tz) > WATER + 0.3 && inWorld(tx, tz)) { P.x = tx; P.z = tz; P.y = groundY(tx, tz); collide(P, 0.45); }
    if (e) hitR(e.x, e.z, 2.5, 2.6); sfx('qi', 0.8);
  }
}
function sectProj(p) {   // độc tiễn; trả về true nếu biến mất
  spark({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, life: 0.3, size: 0.4, r: 0.35, g: 1, b: 0.4 });
  if (p.y < groundY(p.x, p.z)) return true;
  for (const m of G.mons) { if (m.state === 'dead' || m.ally || p.hits.has(m) || facFriendly(m)) continue;
    if (Math.hypot(m.x - p.x, m.z - p.z) < m.D.r * m.sc + 0.9 && Math.abs(m.y + m.M.h * m.sc * 0.5 - p.y) < m.M.h * m.sc * 0.6 + 1) {
      p.hits.add(m); const q = dmgCalc(p.dmg, 1, m.def, P.tier, m.lv); monHurt(m, q.d, q.crit); G.target = m;
      if (m.state !== 'dead') m.poison = { t: 5, acc: 0, d: dmgCalc(p.poison, 1, m.def, P.tier, m.lv).d }; return true; } }
  return false;
}
