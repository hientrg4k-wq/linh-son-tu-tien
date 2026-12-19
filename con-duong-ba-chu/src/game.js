// ===== Con Đường Bá Chủ 3D — trạng thái, đấu trường, quái, nhân vật, tiến độ =====

const PL = { x: 0, z: 0, a: 0, hp: 100, maxhp: 100, atk: 10, pts: 0, dead: 0, hitT: 0, atkT: 0, atkCd: 0, scanCd: 0, kills: 0, moving: false, anim: null };
PL.anim = newAnim('idle');
const GM = {
  t: 0, flash: 0, started: false, lvIdx: 0, cleared: [], mons: [], blockers: [], scanT: 0, boss: null, phase: 1,
  npc: null, herb: null, portal: { x: 0, z: 0, active: false }, ally: { on: false, x: 0, z: 0, a: 0, cd: 0, anim: newAnim('idle') },
  dlgT: 0, dlgOpen: false, decorNames: [], grounds: [], ground: null, lastSave: 0, portalFx: 0
};
const KEY = {};
const CAM = { yaw: 0, pitch: 0.42, dist: 10, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };

// ----- animation -----
function newAnim(clip) { return { clip: clip || 'idle', t: 0, clip2: null, t2: 0, w2: 0, once: false, done: false }; }
function animSet(A, clip) { if (!clip || A.clip === clip) return; A.clip2 = A.clip; A.t2 = A.t; A.w2 = 1; A.clip = clip; A.t = 0; A.done = false; }
function animTick(A, M, dt) {
  const C = M && M.clips[A.clip]; A.t += dt;
  if (C) { if (A.once) { if (A.t >= C.d) { A.t = C.d; A.done = true; } } else A.t %= C.d; }
  if (A.w2 > 0) { A.w2 = Math.max(0, A.w2 - dt * 6); const C2 = M && M.clips[A.clip2]; if (C2) A.t2 = (A.t2 + dt) % C2.d; }
}
function clipOf(M, prefs) { for (const c of prefs) if (M.clips[c]) return c; return 'idle'; }

// ----- vật cản và va chạm -----
function blockAt(x, z, rad) { // đẩy (x,z) ra khỏi các vật cản
  for (const b of GM.blockers) {
    const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), min = b.r + rad;
    if (d < min && d > 1e-4) { x = b.x + dx / d * min; z = b.z + dz / d * min; }
  }
  const lim = ARENA - 1.5; return [clamp(x, -lim, lim), clamp(z, -lim, lim)];
}
function freePos(avoid) {
  for (let t = 0; t < 300; t++) {
    const x = srr(-ARENA + 6, ARENA - 6), z = srr(-ARENA + 6, ARENA - 6);
    if (avoid.some(a => Math.hypot(x - a.x, z - a.z) < a.r)) continue;
    if (GM.blockers.some(b => Math.hypot(x - b.x, z - b.z) < b.r + 1.5)) continue;
    return { x, z };
  }
  return { x: 0, z: 0 };
}
const AVOID_BASE = () => [{ x: START_P.x, z: START_P.z, r: 9 }, { x: PORTAL_P.x, z: PORTAL_P.z, r: 9 }, { x: NPC_P.x, z: NPC_P.z, r: 6 }];

// ----- đấu trường -----
function groundMesh(col, seed) {
  const N = 28, S = ARENA + 10, g = { p: [], n: [], c: [], i: [] };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -S + 2 * S * i / N, z = -S + 2 * S * j / N;
    const k = 0.82 + 0.3 * vnoise(x * 0.07 + seed * 0.0001, z * 0.07);
    g.p.push(x, 0, z); g.n.push(0, 1, 0); g.c.push(col[0] * k, col[1] * k, col[2] * k, 1);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; g.i.push(a, c, b, b, c, d);
  }
  const m = mesh(g);
  // một bản thể đơn vị (ma trận đồng nhất, màu nhân 1) để vẽ mặt đất
  gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, instMat(0, 0, 0, 0, 1, 1, 1, 1, 1, 0), gl.STATIC_DRAW);
  return m;
}
function buildArena(i) {
  const L = LEVELS[i]; GM.lvIdx = i; srand(L.seed);
  if (!GM.grounds[i]) GM.grounds[i] = groundMesh(L.ground, L.seed);
  GM.ground = GM.grounds[i];
  GM.blockers = [];
  const lists = {};
  const put = (name, x, z, yaw, s, tint) => {
    (lists[name] || (lists[name] = [])).push({ x, z, d: instMat(x, 0, z, yaw, s, s, tint[0], tint[1], tint[2], 0) });
    const key = name.replace(/[0-9]+$/, '');
    if (BLOCK_R[key]) GM.blockers.push({ x, z, r: BLOCK_R[key] * s });
  };
  const avoid = AVOID_BASE();
  for (const [name, n, s, tint] of L.decor) {
    for (let k = 0; k < n; k++) {
      const p = freePos(avoid); put(name, p.x, p.z, srr(0, TAU), s * srr(0.85, 1.15), tint || [1, 1, 1]);
    }
  }
  // tường đá quanh đấu trường
  for (let t = -ARENA; t <= ARENA; t += 7) {
    put('rock3', t, -ARENA - 1, srr(0, TAU), 1.6, [1, 1, 1]); put('rock3', t, ARENA + 1, srr(0, TAU), 1.6, [1, 1, 1]);
    put('rock3', -ARENA - 1, t, srr(0, TAU), 1.6, [1, 1, 1]); put('rock3', ARENA + 1, t, srr(0, TAU), 1.6, [1, 1, 1]);
  }
  // cổng cố định vẫn cần cản nhẹ để không đi xuyên
  GM.decorNames = [...new Set([...DECOR_ALL, 'rock3'])];
  for (const name of GM.decorNames) meshSetStatic(modelLoad(name), lists[name] || []);

  // quái và thủ lĩnh
  GM.mons = [];
  for (let k = 0; k < L.mons.n; k++) {
    const p = freePos(avoid.concat([{ x: START_P.x, z: START_P.z, r: 16 }]));
    GM.mons.push(monMake(pick(L.mons.kinds), p.x, p.z, { hp: srr(L.mons.hp[0], L.mons.hp[1]) | 0, atk: L.mons.atk }));
  }
  const bp = freePos(avoid.concat([{ x: START_P.x, z: START_P.z, r: 30 }]));
  GM.boss = monMake(L.boss.m, bp.x, bp.z, { hp: L.boss.hp, atk: L.boss.atk, boss: true, s: L.boss.s, tint: L.boss.tint, name: L.boss.name });
  GM.phase = 1; GM.mons.push(GM.boss);

  // linh thảo
  const hp = freePos(avoid.concat([{ x: START_P.x, z: START_P.z, r: 20 }]));
  GM.herb = { x: hp.x, z: hp.z, on: true };
  // người đối thoại
  GM.npc = { name: L.npc.name, line: L.npc.line, reward: L.npc.reward, tint: L.npc.tint, talked: false, x: NPC_P.x, z: NPC_P.z, a: Math.PI, M: modelLoad('hero'), anim: newAnim('idle') };
  // cổng sang chương sau
  GM.portal = { x: PORTAL_P.x, z: PORTAL_P.z, active: isCleared(L.id) };
  // Tiểu Tinh đi cùng
  if (GM.ally.on) { GM.ally.x = START_P.x + 2; GM.ally.z = START_P.z; }

  PL.x = START_P.x; PL.z = START_P.z; PL.a = Math.PI / 2; PL.hp = PL.maxhp; PL.dead = 0; PL.hitT = 0; PL.atkT = 0; PL.atkCd = 0;
  CAM.yaw = PL.a; GM.scanT = 0;
  GM.dlgOpen = false; hideDialog();
  for (const m of GM.mons) m.aggro = false;
  setDmgFx();
  say('Vào ' + L.name + ' (' + L.range + '). ' + L.goal);
  saveGame();
}
const DECOR_ALL = (() => { const s = new Set(); for (const L of LEVELS) for (const d of L.decor) s.add(d[0]); return [...s]; })();

// ----- quái -----
function monMake(kind, x, z, o) {
  const M = modelLoad(kind);
  return {
    kind, M, x, z, a: srr(0, TAU), hp: o.hp, max: o.hp, dmg: o.atk, boss: !!o.boss, sc: o.s || 1,
    tint: o.tint || [1, 1, 1], name: o.name || MON_NAME[kind] || 'dị thú', home: { x, z }, wx: x, wz: z,
    alive: true, dieT: 0, cd: 0, think: srr(0, 2), hit: 0, lunge: 0, aggro: false, spd: o.boss ? 2.2 : srr(2.4, 3.1),
    anim: newAnim('idle')
  };
}
function seen(x, z) { const d = Math.hypot(x - PL.x, z - PL.z); return d <= VIEW_R || (GM.scanT > 0 && d <= SCAN_R); }
function stepMon(m, dx, dz, dt) {
  const d = Math.hypot(dx, dz); if (d < 1e-4) return false;
  const nx = m.x + dx / d * Math.min(d, m.spd * dt), nz = m.z + dz / d * Math.min(d, m.spd * dt);
  const [px, pz] = blockAt(nx, nz, 0.9 * m.sc);
  m.x = px; m.z = pz; return true;
}
function monUpdate(m, dt) {
  if (!m.alive) { m.dieT += dt; animSet(m.anim, clipOf(m.M, ['death'])); m.anim.once = true; animTick(m.anim, m.M, dt); return; }
  m.hit = Math.max(0, m.hit - dt); m.cd -= dt; m.lunge = Math.max(0, m.lunge - dt * 4);
  const dx = PL.x - m.x, dz = PL.z - m.z, d = Math.hypot(dx, dz);
  const aggroR = m.boss ? 15 : (GM.scanT > 0 ? 24 : 11);
  if (!m.aggro && d < aggroR && !PL.dead) m.aggro = true;
  if (m.aggro && (d > aggroR * 2.2 || PL.dead)) m.aggro = false;
  let moving = false, mvx = 0, mvz = 0;
  if (m.aggro) {
    if (d > 1.9 * m.sc) { stepMon(m, dx, dz, dt); moving = true; mvx = dx; mvz = dz; }
    else {
      m.a = Math.atan2(dx, dz);
      if (m.cd <= 0) { m.cd = m.boss ? 1.5 : 1.1; m.lunge = 0.5; damagePlayer(m.dmg * srr(0.85, 1.15), m.name); }
    }
  } else {
    m.think -= dt;
    if (m.think <= 0) { m.think = srr(2, 4); const ang = srr(0, TAU), r = srr(1, 5); m.wx = m.home.x + Math.cos(ang) * r; m.wz = m.home.z + Math.sin(ang) * r; }
    const wx = m.wx - m.x, wz = m.wz - m.z;
    if (Math.hypot(wx, wz) > 0.3) { stepMon(m, wx, wz, dt * 0.45); moving = true; mvx = wx; mvz = wz; }
  }
  if (moving && (mvx || mvz)) { const target = Math.atan2(mvx, mvz); m.a += wrapA(target - m.a) * Math.min(1, dt * 8); }
  let clip = 'idle';
  if (m.lunge > 0) clip = clipOf(m.M, ['attack', 'roar', 'walk', 'idle']);
  else if (moving) clip = clipOf(m.M, m.aggro ? ['run', 'walk', 'idle'] : ['walk', 'idle']);
  animSet(m.anim, clip); animTick(m.anim, m.M, dt);
}
function damagePlayer(dmg, from) {
  if (PL.dead) return;
  PL.hp -= dmg; PL.hitT = 0.25; sfx('hurt');
  if (PL.hp <= 0) playerDie(from);
}
function playerDie(from) {
  PL.dead = 1.6; PL.hp = 0; sfx('die');
  toast('Ngươi bị ' + esc(from) + ' hạ gục. Hệ Thống đưa ngươi về đầu chương, mất 30 điểm.');
}
function respawn() {
  PL.x = START_P.x; PL.z = START_P.z; PL.hp = PL.maxhp; PL.dead = 0;
  PL.pts = Math.max(0, PL.pts - 30); for (const m of GM.mons) if (m.alive) m.aggro = false;
  saveGame(); toast('Ngươi tỉnh lại ở đầu chương.');
}
function killMon(m) {
  m.alive = false; m.dieT = 0; PL.kills++;
  if (m.boss) { gainPts(50); sfx('boom'); bigMsg(m.name + ' gục xuống', '#ffd76a'); onBossDown(m); }
  else { gainPts(10); sfx('hit'); }
  floatText(m.x, 2.2 * m.sc, m.z, m.boss ? 'HẠ!' : '+10', m.boss ? '#ffd76a' : '#fff');
}
function onBossDown(m) {
  const L = LEVELS[GM.lvIdx];
  if (L.boss2 && GM.phase === 1) {
    GM.phase = 2;
    const b2 = monMake(L.boss2.m, m.x, m.z, { hp: L.boss2.hp, atk: L.boss2.atk, boss: true, s: L.boss2.s, tint: L.boss2.tint, name: L.boss2.name });
    b2.lunge = 0; GM.mons.push(b2); GM.boss = b2;
    bigMsg('Phase 2', '#ff9a6a'); toast(esc(L.boss2.name) + ' xuất hiện!'); return;
  }
  if (!isCleared(L.id)) { GM.cleared.push(L.id); }
  GM.portal.active = true; saveGame();
  toast('Đã hạ <b>' + esc(L.name) + '</b>. Cổng sang chương tiếp đã mở. Đến cổng và bấm <b>E</b>.');
}
function gainPts(n) {
  const before = realmIdx(); PL.pts += n; const after = realmIdx();
  if (after > before) { PL.maxhp = 100 + 20 * after; PL.atk = 10 + 3 * after; PL.hp = PL.maxhp; bigMsg('Đột phá: ' + REALMS[after][0], '#9ff0ff'); sfx('level'); }
}
function realmIdx() { let r = 0; REALMS.forEach((x, i) => { if (PL.pts >= x[1]) r = i; }); return r; }

// ----- người chơi -----
function playerMove(dt) {
  let mx = 0, mz = 0;
  const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw), rx = -fz, rz = fx;
  if (KEY.KeyW || KEY.ArrowUp) { mx += fx; mz += fz; }
  if (KEY.KeyS || KEY.ArrowDown) { mx -= fx; mz -= fz; }
  if (KEY.KeyD || KEY.ArrowRight) { mx += rx; mz += rz; }
  if (KEY.KeyA || KEY.ArrowLeft) { mx -= rx; mz -= rz; }
  const l = Math.hypot(mx, mz); PL.moving = l > 0.01;
  if (PL.moving) {
    mx /= l; mz /= l; const sp = 6.4 * dt;
    const [nx, nz] = blockAt(PL.x + mx * sp, PL.z + mz * sp, 0.6);
    PL.x = nx; PL.z = nz;
    const target = Math.atan2(mx, mz); PL.a += wrapA(target - PL.a) * Math.min(1, dt * 12);
  }
}
function attack() {
  if (!GM.started || PL.dead || PL.atkCd > 0) return;
  PL.atkCd = 0.45; PL.atkT = 0.35; sfx('swing');
  const fx = Math.sin(PL.a), fz = Math.cos(PL.a);
  for (const m of GM.mons) {
    if (!m.alive) continue;
    const dx = m.x - PL.x, dz = m.z - PL.z, d = Math.hypot(dx, dz);
    if (d > 3.4) continue;
    if (d > 0.01 && (dx * fx + dz * fz) / d < 0.5) continue; // nằm trong cung 120 độ
    const dmg = Math.round(PL.atk * (1 + realmIdx() * 0.25) * srr(0.9, 1.1));
    m.hp -= dmg; m.hit = 0.25; m.lunge = 0.2;
    floatText(m.x, 2.0 * m.sc, m.z, '-' + dmg, m.boss ? '#ffd76a' : '#ffb3a6');
    if (m.hp <= 0) killMon(m);
  }
}
function scan() {
  if (PL.dead || PL.scanCd > 0) return;
  GM.scanT = SCAN_T; PL.scanCd = SCAN_CD; sfx('qi');
  toast('Hệ Thống quét: tầm nhìn mở rộng trong ' + SCAN_T + ' giây.');
}

// ----- tương tác -----
const dNear = (o, r) => Math.hypot(o.x - PL.x, o.z - PL.z) < r;
function interact() {
  if (PL.dead) return;
  if (GM.npc && dNear(GM.npc, 3.8)) { talkNpc(); return; }
  if (GM.portal && dNear(GM.portal, 4.2)) {
    if (!GM.portal.active) { toast('Cổng chưa mở. Hạ thủ lĩnh chương này trước.'); return; }
    const next = GM.lvIdx + 1;
    if (next < LEVELS.length) goTo(next);
    else toast('Ngươi đã đi hết các chương hiện có.');
  }
}
function talkNpc() {
  const n = GM.npc;
  if (!n.talked) {
    n.talked = true;
    if (n.reward) gainPts(n.reward);
    if (LEVELS[GM.lvIdx].ally) { GM.ally.on = true; GM.ally.x = PL.x + 2; GM.ally.z = PL.z; toast('Tiểu Tinh nhận ngươi làm chủ và sẽ đi cùng.'); }
    saveGame();
  }
  showDialog(n.name, n.line);
}
function herbTick() {
  const h = GM.herb; if (!h || !h.on) return;
  if (dNear(h, 2.2)) {
    h.on = false; PL.hp = Math.min(PL.maxhp, PL.hp + 30); gainPts(30); sfx('pick');
    floatText(h.x, 1.5, h.z, '+30 máu', '#9dff9d'); toast('Ngươi hái được Linh Thảo: hồi 30 máu, +30 điểm.');
  }
}
function goTo(i) {
  $('fade').classList.add('on'); setTimeout(() => { buildArena(i); $('fade').classList.remove('on'); }, 380);
}

// ----- đồng hành -----
function allyUpdate(dt) {
  const A = GM.ally; if (!A.on) return;
  A.cd -= dt; if (!A.anim) A.anim = newAnim('idle'); const ax = PL.x - A.x, az = PL.z - A.z, d = Math.hypot(ax, az); let mv = false;
  if (d > 2.6) { const [nx, nz] = blockAt(A.x + ax / d * 5.2 * dt, A.z + az / d * 5.2 * dt, 0.5); A.x = nx; A.z = nz; A.a = Math.atan2(ax, az); mv = true; }
  if (A.cd <= 0) {
    let best = null, bd = 4.5;
    for (const m of GM.mons) { if (!m.alive) continue; const dd = Math.hypot(m.x - A.x, m.z - A.z); if (dd < bd) { bd = dd; best = m; } }
    if (best) { A.cd = 0.9; const dmg = Math.round(6 * (1 + realmIdx() * 0.1)); best.hp -= dmg; best.hit = 0.25; floatText(best.x, 1.8, best.z, '-' + dmg, '#ffe9a8'); if (best.hp <= 0) killMon(best); }
  }
  const BM = modelLoad('bangho');
  animSet(A.anim, mv ? clipOf(BM, ['walk', 'run', 'idle']) : 'idle'); animTick(A.anim, BM, dt);
}

// ----- cập nhật theo khung hình -----
function update(dt) {
  GM.t += dt; GM.flash = Math.max(0, GM.flash - dt);
  GM.scanT = Math.max(0, GM.scanT - dt); PL.scanCd = Math.max(0, PL.scanCd - dt);
  PL.hitT = Math.max(0, PL.hitT - dt); PL.atkT = Math.max(0, PL.atkT - dt); PL.atkCd = Math.max(0, PL.atkCd - dt);
  if (PL.dead > 0) { PL.dead -= dt; if (PL.dead <= 0) respawn(); }
  if (!PL.dead) playerMove(dt);
  const hero = modelLoad('hero'); PL.anim = PL.anim || newAnim('idle');
  let clip = 'idle'; if (PL.atkT > 0) clip = 'attack'; else if (PL.moving) clip = 'run';
  animSet(PL.anim, clip); animTick(PL.anim, hero, dt);
  for (const m of GM.mons) monUpdate(m, dt);
  GM.mons = GM.mons.filter(m => m.alive || m.dieT < 2.5);
  GM.npc.anim = GM.npc.anim || newAnim('idle'); animTick(GM.npc.anim, GM.npc.M, dt);
  if (dNear(GM.npc, 9)) GM.npc.a += wrapA(Math.atan2(PL.x - GM.npc.x, PL.z - GM.npc.z) - GM.npc.a) * Math.min(1, dt * 3);
  allyUpdate(dt); herbTick();
  GM.portalFx -= dt; if (GM.portal.active && GM.portalFx <= 0) { GM.portalFx = 0.05; for (let k = 0; k < 2; k++) portalSpark(); }
  partUpdate(dt); camUpdate(dt);
  if (GM.dlgOpen) { GM.dlgT -= dt; if (GM.dlgT <= 0) hideDialog(); }
  if ((GM.lastSave += dt) > 15) { GM.lastSave = 0; saveGame(); }
}
function camUpdate(dt) {
  const tx = PL.x, ty = 1.6, tz = PL.z, d = CAM.dist, cp = Math.cos(CAM.pitch);
  let cx = tx - Math.sin(CAM.yaw) * cp * d, cy = ty + Math.sin(CAM.pitch) * d, cz = tz - Math.cos(CAM.yaw) * cp * d;
  if (cy < 0.6) cy = 0.6;
  CAM.x = cx; CAM.y = cy; CAM.z = cz; CAM.tx = tx; CAM.ty = ty; CAM.tz = tz;
}

// ----- lưu tiến độ -----
const SAVE_KEY = 'cdbc3d-save';
function isCleared(id) { return GM.cleared.includes(id); }
function firstOpen() { const i = LEVELS.findIndex(l => !isCleared(l.id)); return i < 0 ? LEVELS.length - 1 : i; }
function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 2, cleared: GM.cleared, pts: PL.pts, ally: GM.ally.on, kills: PL.kills })); } catch (e) { }
}
function loadGame() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (!d) return false;
    GM.cleared = Array.isArray(d.cleared) ? d.cleared.filter(id => LEVELS.some(l => l.id === id)) : [];
    PL.pts = d.pts | 0; PL.kills = d.kills | 0; GM.ally.on = !!d.ally;
    PL.maxhp = 100 + 20 * realmIdx(); PL.atk = 10 + 3 * realmIdx(); PL.hp = PL.maxhp;
    return true;
  } catch (e) { return false; }
}
function resetGame() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } location.reload(); }
