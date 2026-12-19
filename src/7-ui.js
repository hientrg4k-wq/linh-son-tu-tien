// ===== Điều khiển, máy quay, vẽ khung hình, giao diện, lưu game, vòng lặp =====
const CAM = { yaw: Math.PI, pitch: 0.32, dist: 7, x: 0, y: 0, z: 0 };
const KEY = {}; let LOCKED = false;
const $ = id => document.getElementById(id);

// ---------- di chuyển người chơi ----------
function playerTick(dt) {
  const st = pStats(), M = modelLoad('hero');
  for (const k in P.cd) P.cd[k] = Math.max(0, P.cd[k] - dt);
  P.shield = Math.max(0, P.shield - dt); P.hitFlash = Math.max(0, P.hitFlash - dt);
  if (P.dead) { P.dead -= dt; if (P.dead <= 0) playerRespawn(); return; }
  P.mp = Math.min(st.mp, P.mp + st.mp * 0.012 * dt); if (!G.target || G.target.state === 'dead') P.hp = Math.min(st.hp, P.hp + st.hp * 0.006 * dt);
  let ix = 0, iz = 0; if (KEY.KeyW) iz += 1; if (KEY.KeyS) iz -= 1; if (KEY.KeyA) ix += 1; if (KEY.KeyD) ix -= 1;
  const moving = (ix || iz) && !G.panel && !G.map;
  if (moving && P.med) P.med = false;
  let spd = 0;
  if (moving && !P.med) {
    const a = CAM.yaw + Math.atan2(ix, iz); spd = st.spd * (KEY.ShiftLeft || KEY.ShiftRight ? 1.75 : 1) * (P.atkT > 0 ? 0.35 : 1);
    if (P.atkT <= 0) P.a += wrapA(a - P.a) * Math.min(1, dt * 12);
    const nx = P.x + Math.sin(a) * spd * dt, nz = P.z + Math.cos(a) * spd * dt, gy = groundY(nx, nz);
    if (inWorld(nx, nz) && (gy - P.y < 1.2 || !P.ground)) { P.x = nx; P.z = nz; }
    collide(P, 0.45, P.y);
  }
  const gy = groundY(P.x, P.z), floor = Math.max(gy, WATER - 1.1);
  const swim = gy < WATER - 1.1;
  if (KEY.Space && P.ground && !P.med) { P.vy = 9 + TIERS[P.tier].ri * 0.6; P.ground = false; }
  P.vy -= 24 * dt; P.y += P.vy * dt;
  if (P.y <= floor) { P.y = floor; P.vy = 0; P.ground = true; } else if (P.y > floor + 0.05) P.ground = false;
  P.speed = spd;
  // hoạt cảnh
  if (P.atkT > 0) animSet(P.anim, 'attack', true);
  else if (P.med) animSet(P.anim, 'idle', true);
  else animSet(P.anim, spd > st.spd * 1.2 ? 'run' : spd > 0 ? (swim ? 'walk' : 'run') : 'idle', true);
  animTick(P.anim, M, dt, P.anim.clip === 'run' ? clamp(spd / 9, 0.7, 1.6) : 1);
  if (P.shield > 0 && Math.random() < dt * 20) { const a = rr(0, TAU); spark({ x: P.x + Math.cos(a) * 1.1, y: P.y + rr(0, 2), z: P.z + Math.sin(a) * 1.1, vx: 0, vy: 0.5, vz: 0, life: 0.6, size: 0.25, r: 1, g: 0.85, b: 0.35 }); }
}
function camTick(dt) {
  const tx = P.x, ty = P.y + 1.6, tz = P.z, d = CAM.dist;
  let cx = tx - Math.sin(CAM.yaw) * Math.cos(CAM.pitch) * d, cy = ty + Math.sin(CAM.pitch) * d, cz = tz - Math.cos(CAM.yaw) * Math.cos(CAM.pitch) * d;
  const gy = groundY(cx, cz) + 0.6; if (cy < gy) cy = gy;
  CAM.x = cx; CAM.y = cy; CAM.z = cz; CAM.tx = tx; CAM.ty = ty; CAM.tz = tz;
}

// ---------- ánh sáng theo giờ ----------
const SKY = {};
function skyTick() {
  const day = (G.t / 900 + 0.3) % 1, sa = day * TAU, sy = Math.sin(sa), night = sstep(0.05, -0.2, sy);
  SKY.night = night; const sx = Math.cos(sa) * 0.75, sz = 0.45; const l = Math.hypot(sx, Math.max(sy, 0.15), sz);
  SKY.sun = [sx / l, Math.max(sy, 0.15) / l, sz / l]; if (night > 0.5) SKY.sun = [-SKY.sun[0], SKY.sun[1], -SKY.sun[2]];
  const gold = sstep(0.45, 0.05, Math.abs(sy)) * (1 - night);
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  SKY.sunCol = mix3(mix3([1.0, 0.96, 0.88], [1.0, 0.7, 0.45], gold), [0.25, 0.32, 0.5], night);
  SKY.zen = mix3(mix3([0.28, 0.5, 0.85], [0.35, 0.4, 0.7], gold), [0.02, 0.03, 0.08], night);
  SKY.hor = mix3(mix3([0.72, 0.84, 0.95], [1.0, 0.7, 0.5], gold), [0.06, 0.08, 0.15], night);
  SKY.fog = mix3(mix3([0.7, 0.8, 0.9], [0.9, 0.72, 0.6], gold), [0.05, 0.07, 0.12], night);
  SKY.amb = mix3([0.42, 0.48, 0.58], [0.1, 0.12, 0.2], night); SKY.gnd = mix3([0.3, 0.28, 0.24], [0.05, 0.05, 0.07], night);
  if (G.kiep) { SKY.zen = mix3(SKY.zen, [0.12, 0.1, 0.2], 0.8); SKY.hor = mix3(SKY.hor, [0.2, 0.18, 0.3], 0.7); SKY.fog = mix3(SKY.fog, [0.2, 0.18, 0.28], 0.7); SKY.sunCol = mix3(SKY.sunCol, [0.3, 0.3, 0.45], 0.7); }
  if (G.flash > 0) { const f = G.flash * 4; SKY.amb = SKY.amb.map(v => v + f); }
}

// ---------- vẽ ----------
const _X = new Float32Array(12);
function actorMat(x, y, z, a, s, tip) { mReset(x, y, z, a); if (tip) mRZ(tip * Math.PI / 2); mS(s); _X.set(ST[0]); return _X; }
function setLitUniforms(P_) {
  const u = P_.u; gl.uniformMatrix4fv(u.uVP, false, R.vp); gl.uniformMatrix4fv(u.uLVP, false, R.lvp); gl.uniform1f(u.uT, G.t);
  if (u.uSun) { gl.uniform3fv(u.uSun, SKY.sun); gl.uniform3fv(u.uSunCol, SKY.sunCol); gl.uniform3fv(u.uSky, SKY.amb); gl.uniform3fv(u.uGnd, SKY.gnd); gl.uniform3fv(u.uFog, SKY.fog); gl.uniform3fv(u.uEye, R.eye);
    gl.uniform1f(u.uFogD, GFX.view * 0.7); gl.uniform1f(u.uShOn, R.shTex ? 1 : 0); gl.uniform1f(u.uShTx, 1 / (GFX.sh || 1024)); gl.uniform1f(u.uUseTex, 0); gl.uniform1f(u.uCut, 0); gl.uniform1f(u.uTerr, 0); }
  gl.uniform1f(u.uSkin, 0); gl.uniform1f(u.uSway, 0);
}
function drawActors(P_, shadow) {
  const hero = modelLoad('hero');
  const list = [];
  if (!P.dead || P.dead > 2) list.push({ M: hero, A: P.anim, X: actorMat(P.x, P.y - (P.med ? 0.5 : 0), P.z, P.a + MODEL_YAW.hero, 1, P.dead ? 1 : 0).slice(), tint: P.hitFlash > 0 ? [1.6, 0.8, 0.8, 0.3] : P.shield > 0 ? [1.25, 1.15, 0.8, 0.12] : P.sect ? FACS[P.sect].tint.map(v => lerp(1, v, 0.35)).concat(0) : [1, 1, 1, 0], med: P.med });
  for (const n of G.npcs) if (Math.hypot(n.x - P.x, n.z - P.z) < 160) list.push({ M: n.M, A: n.anim, X: actorMat(n.x, n.y, n.z, n.a, 1, 0).slice(), tint: n.tint });
  for (const m of G.mons) { const d = Math.hypot(m.x - P.x, m.z - P.z); if (d > GFX.view * 0.6 || (shadow && d > 90)) continue;
    if (!shadow && d > 30 && !sphereVis(m.x, m.y + 1, m.z, 4 * m.sc)) continue;
    const t = m.D.tint || [1, 1, 1], f = m.hit > 0 ? 0.6 : m.D.glow || 0, fade = m.state === 'dead' && m.dieT > 2 ? 1 - (m.dieT - 2) : 1;
    const ly = m.lunge ? m.lunge : 0, lx = Math.sin(m.a) * ly, lz = Math.cos(m.a) * ly;
    list.push({ M: m.M, A: m.anim, X: actorMat(m.x + lx, m.y - (m.state === 'dead' ? Math.max(0, m.dieT - 2) * 0.8 : 0), m.z + lz, m.a + (MODEL_YAW[m.D.m] || 0), m.sc, m.tip || 0).slice(), tint: [t[0] * fade + (m.hit > 0 ? 0.5 : 0), t[1] * fade + (m.hit > 0 ? 0.5 : 0), t[2] * fade + (m.hit > 0 ? 0.5 : 0), f] }); }
  for (const it of list) {
    poseUpload(it.M, { clip: it.A.clip, t: it.A.t, clip2: it.A.w2 > 0 ? it.A.clip2 : null, t2: it.A.t2, w2: it.A.w2, over: it.med ? medPose : null });
    drawSkinned(P_, it.M, it.X, it.tint, shadow);
  }
}
// tư thế ngồi thiền: gập chân, hạ hông (xoay xương đùi/gối)
const _qa = [0, 0, 0, 1];
function qMulAxis(q, ax, ay, az, ang) { const s = Math.sin(ang / 2), c = Math.cos(ang / 2), bx = ax * s, by = ay * s, bz = az * s, bw = c, x = q[0], y = q[1], z = q[2], w = q[3];
  q[0] = w * bx + x * bw + y * bz - z * by; q[1] = w * by - x * bz + y * bw + z * bx; q[2] = w * bz + x * by - y * bx + z * bw; q[3] = w * bw - x * bx - y * by - z * bz; }
function medPose(M, b, t, q, s) {
  const n = M.boneNames || (M.boneNames = Object.keys(M.bix).reduce((o, k) => { o[M.bix[k]] = k; return o; }, [])), name = n[b] || '';
  if (/UpLeg/.test(name)) { qMulAxis(q, 1, 0, 0, -1.5); qMulAxis(q, 0, 0, 1, /Left/.test(name) ? -0.6 : 0.6); }
  if (/Leg_/.test(name) && !/UpLeg/.test(name)) qMulAxis(q, 1, 0, 0, 2.3);
  if (/ForeArm/.test(name)) qMulAxis(q, 1, 0, 0, -0.4);
}
function sphereVis(x, y, z, r) { const d = R.frust; for (let i = 0; i < 6; i++) if (d[i * 4] * x + d[i * 4 + 1] * y + d[i * 4 + 2] * z + d[i * 4 + 3] < -r) return false; return true; }
function frustum() { const m = R.vp, d = R.frust || (R.frust = new Float32Array(24)); const row = i => [m[i], m[4 + i], m[8 + i], m[12 + i]], r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3);
  const pl = [[r3[0] + r0[0], r3[1] + r0[1], r3[2] + r0[2], r3[3] + r0[3]], [r3[0] - r0[0], r3[1] - r0[1], r3[2] - r0[2], r3[3] - r0[3]], [r3[0] + r1[0], r3[1] + r1[1], r3[2] + r1[2], r3[3] + r1[3]], [r3[0] - r1[0], r3[1] - r1[1], r3[2] - r1[2], r3[3] - r1[3]], [r3[0] + r2[0], r3[1] + r2[1], r3[2] + r2[2], r3[3] + r2[3]], [r3[0] - r2[0], r3[1] - r2[1], r3[2] - r2[2], r3[3] - r2[3]]];
  pl.forEach((p, i) => { const l = Math.hypot(p[0], p[1], p[2]); d.set([p[0] / l, p[1] / l, p[2] / l, p[3] / l], i * 4); }); }
const DYN = {};
function drawDyn(P_, name, items, shadow) { // items: [Float32Array(16)]
  if (!items.length) return; let M = DYN[name]; if (!M) { const base = modelLoad(name); if (!base) return; M = DYN[name] = Object.assign({}, base); M.inst = gl.createBuffer(); M.vao2 = gl.createVertexArray();
    // VAO riêng dùng chung bộ đỉnh: chép trạng thái bằng cách tạo lại thuộc tính
    M.vao = base.vao; }
  const data = new Float32Array(items.length * 16); items.forEach((d, i) => data.set(d, i * 16));
  gl.bindVertexArray(M.vao); gl.bindBuffer(gl.ARRAY_BUFFER, M.inst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, k * 16);
  gl.uniform1f(P_.u.uSkin, 0); drawParts(P_, M, items.length, shadow);
  const base = MDL[name]; gl.bindBuffer(gl.ARRAY_BUFFER, base.inst); for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, k * 16);
}
function dynItems() {
  const out = { chest: [], sword: [], flower0: [], mush0: [], flower1: [] }, now = Date.now();
  WORLD.chests.forEach((c, i) => { if (!P.chests.includes(i) && Math.hypot(c.x - P.x, c.z - P.z) < 220) out.chest.push(instMat(c.x, c.y - 0.05, c.z, i, 1.2, 1.2, 1, 1, 1, 0.15)); });
  WORLD.herbs.forEach((h, i) => { if ((P.herbT[i] || 0) > now || Math.hypot(h.x - P.x, h.z - P.z) > 120) return; const c = HERBS[h.kind].col, k = h.kind === 'linhchi' || h.kind === 'huyetsam' ? 'mush0' : (i % 2 ? 'flower0' : 'flower1');
    out[k].push(instMat(h.x, h.y, h.z, i, 1.8, 1.8, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, 0.55)); });
  for (const p of G.proj) if (p.k === 'kiem' || p.k === 'roi' || p.k === 'fk') out.sword.push(instMat(p.x, p.y, p.z, p.k === 'kiem' ? p.a : p.a, p.k === 'kiem' ? 1.6 : 2.2, p.k === 'kiem' ? 1.6 : 2.2, 0.7, 0.95, 1.2, 0.8, p.k === 'kiem' ? Math.PI / 2 : Math.PI));
  if (P.med || G.t - (P.flyT || -9) < 0) {}
  return out;
}
function render() {
  const w = Math.round(innerWidth * GFX.dpr), h = Math.round(innerHeight * GFX.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  skyTick();
  M4.persp(R.proj, 1.0, w / h, 0.3, GFX.view * 1.3); M4.look(R.view, CAM.x, CAM.y, CAM.z, CAM.tx, CAM.ty, CAM.tz); M4.mul(R.vp, R.proj, R.view); M4.inv(R.ivp, R.vp);
  R.eye = [CAM.x, CAM.y, CAM.z]; const fl = Math.hypot(CAM.tx - CAM.x, CAM.tz - CAM.z) || 1; R.fwd = [(CAM.tx - CAM.x) / fl, 0, (CAM.tz - CAM.z) / fl]; R.cosCull = Math.cos(1.0 * Math.max(1, w / h) * 0.75 + 0.35);
  R.right = [R.view[0], R.view[4], R.view[8]]; R.up = [R.view[1], R.view[5], R.view[9]]; frustum();
  const sun = SKY.sun, S = 95, sx = Math.round(P.x / 4) * 4, sz = Math.round(P.z / 4) * 4, sy = P.y;
  const lv = new Float32Array(16), lp = new Float32Array(16); M4.look(lv, sx + sun[0] * 300, sy + sun[1] * 300, sz + sun[2] * 300, sx, sy, sz); M4.ortho(lp, -S, S, -S, S, 50, 700); M4.mul(R.lvp, lp, lv);
  const items = dynItems();
  // --- bóng ---
  if (R.shTex) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.shFb); gl.viewport(0, 0, GFX.sh, GFX.sh); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P_DEPTH.p); setLitUniforms(P_DEPTH); gl.uniform1i(P_DEPTH.u.uBT, 2);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const m of WORLD.statics) if (!m.small) { gl.uniform1f(P_DEPTH.u.uSway, m.sway ? 1 : 0); drawStatic(P_DEPTH, m, true, 130, P.x, P.z, true); }
    gl.uniform1f(P_DEPTH.u.uSway, 0); drawActors(P_DEPTH, true);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  gl.viewport(0, 0, w, h); gl.clearColor(SKY.fog[0], SKY.fog[1], SKY.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  // --- trời ---
  gl.useProgram(P_SKY.p); gl.uniformMatrix4fv(P_SKY.u.uIVP, false, R.ivp); gl.uniform3fv(P_SKY.u.uSun, SKY.sun); gl.uniform3fv(P_SKY.u.uZen, SKY.zen); gl.uniform3fv(P_SKY.u.uHor, SKY.hor); gl.uniform3fv(P_SKY.u.uFog, SKY.fog); gl.uniform1f(P_SKY.u.uT, G.t); gl.uniform1f(P_SKY.u.uNight, SKY.night);
  gl.depthMask(false); gl.bindVertexArray(R.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
  // --- cảnh ---
  const L = P_LIT; gl.useProgram(L.p); setLitUniforms(L);
  gl.uniform1i(L.u.uSh, 0); gl.uniform1i(L.u.uTex, 1); gl.uniform1i(L.u.uBT, 2); ['uG0', 'uG1', 'uG2', 'uG3'].forEach((k, i) => { gl.uniform1i(L.u[k], 3 + i); gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, R.ground[i]); });
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.shTex || R.shDummy);
  gl.uniform1f(L.u.uTerr, 1); drawMesh(WORLD.meshes.terrain); gl.uniform1f(L.u.uTerr, 0);
  for (const m of WORLD.statics) { gl.uniform1f(L.u.uSway, m.sway ? 1 : 0); drawStatic(L, m, false, m.small ? 95 : GFX.view, P.x, P.z, false); }
  gl.uniform1f(L.u.uSway, 0);
  for (const k in items) drawDyn(L, k, items[k], false);
  drawActors(L, false);
  // --- nước ---
  gl.useProgram(P_WATER.p); const W = P_WATER.u; gl.uniformMatrix4fv(W.uVP, false, R.vp); gl.uniform3fv(W.uEye, R.eye); gl.uniform3fv(W.uSun, SKY.sun); gl.uniform3fv(W.uSky, SKY.hor); gl.uniform3fv(W.uFog, SKY.fog); gl.uniform3fv(W.uSunCol, SKY.sunCol); gl.uniform1f(W.uT, G.t); gl.uniform1f(W.uFogD, GFX.view * 0.7);
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, WORLD.hTex); gl.uniform1i(W.uDepthH, 7);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.bindVertexArray(WORLD.water); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
  partDraw();
}

// ---------- giao diện ----------
let toastT = 0, bigT = 0;
function toast(html) { const e = $('toast'); e.innerHTML = html; e.style.opacity = 1; toastT = 5; }
function bigMsg(t, col) { const e = $('big'); e.textContent = t; e.style.color = col || '#ffe9a8'; e.style.opacity = 1; bigT = 2.6; }
const DMG = [];
function dmgText(x, y, z, txt, col, big) { if (typeof z !== 'number') { big = col; col = txt; txt = z; z = y; y = arguments[1]; }
  let e = DMG.find(d => d.t <= 0); if (!e) { if (DMG.length > 40) return; const el = document.createElement('div'); el.className = 'dmg'; document.body.appendChild(el); e = { el }; DMG.push(e); }
  e.x = x + rr(-0.4, 0.4); e.y = y; e.z = z + rr(-0.4, 0.4); e.t = 1.1; e.el.textContent = txt; e.el.style.color = col; e.el.style.fontSize = big ? '26px' : '18px'; }
function dmgTick(dt) {
  const v = [0, 0, 0, 0];
  for (const d of DMG) { if (d.t <= 0) { d.el.style.display = 'none'; continue; } d.t -= dt; d.y += dt * 1.2;
    const m = R.vp, x = d.x, y = d.y, z = d.z; const cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw <= 0) { d.el.style.display = 'none'; continue; }
    const sx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / cw, sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw;
    d.el.style.display = 'block'; d.el.style.left = ((sx * 0.5 + 0.5) * innerWidth) + 'px'; d.el.style.top = ((0.5 - sy * 0.5) * innerHeight) + 'px'; d.el.style.opacity = Math.min(1, d.t * 2); }
}
function hud(dt) {
  const st = pStats(), need = tuviNeed(P.tier);
  $('realm').textContent = tierName(P.tier); $('realm').style.color = 'rgb(' + realmOf(P.tier).col.map(c => Math.round(c * 255)).join(',') + ')';
  const bar = (id, v, m, txt) => { $(id).firstElementChild.style.width = clamp(v / m * 100, 0, 100) + '%'; $(id).lastElementChild.textContent = txt; };
  bar('hpB', P.hp, st.hp, 'Máu ' + Math.ceil(P.hp) + ' / ' + st.hp); bar('mpB', P.mp, st.mp, 'Linh lực ' + Math.floor(P.mp) + ' / ' + st.mp);
  bar('tvB', P.tuvi, need, 'Tu vi ' + Math.floor(P.tuvi) + ' / ' + need + (isRealmTop(P.tier) && P.tuvi >= need ? '  —  bấm B đột phá' : ''));
  $('stones').textContent = '💎 ' + P.stones + ' linh thạch' + (P.med ? (G.vein ? '   🧘 Thiền ở linh mạch ×4' : '   🧘 Đang thiền') : '');
  SKILLS.forEach((s, i) => { const e = $('sk' + i); e.classList.toggle('lock', P.tier < s.tier); const cd = P.cd[s.id] || 0; e.querySelector('.cd').style.height = (cd / s.cd * 100) + '%'; });
  { const e = $('sks'), F = P.sect && FACS[P.sect]; e.style.display = F ? '' : 'none'; if (F) { if (e.dataset.s !== P.sect) { e.dataset.s = P.sect; $('sksI').textContent = F.sk.icon; $('sksN').textContent = F.sk.n; } e.querySelector('.cd').style.height = ((P.cd.sect || 0) / F.sk.cd * 100) + '%'; } }
  ['hoixuan', 'hoilinh'].forEach((k, i) => { $('it' + i).querySelector('.c').textContent = P.items[k]; });
  // mục tiêu
  const T = G.target && G.target.state !== 'dead' && Math.hypot(G.target.x - P.x, G.target.z - P.z) < 50 ? G.target : null;
  $('target').style.display = T ? 'block' : 'none';
  if (T) { $('tname').textContent = T.D.n + ' · ' + tierName(T.lv); $('tname').style.color = T.lv > P.tier + 3 ? '#ff7a6a' : T.lv < P.tier - 3 ? '#9fd3a0' : '#ffe9a8'; $('tB').firstElementChild.style.width = (T.hp / T.max * 100) + '%'; $('tB').lastElementChild.textContent = Math.ceil(T.hp) + ' / ' + T.max; }
  // nhiệm vụ
  const Q = P.quest; $('quest').style.display = Q ? 'block' : 'none'; if (Q) $('quest').innerHTML = '<b>Nhiệm vụ tông môn</b><br>Diệt ' + MON[Q.kind].n + ': ' + Q.n + '/' + Q.need + (Q.n >= Q.need ? '<br><span style="color:#9fe39f">Về gặp Trưởng Lão</span>' : '');
  const S = P.squest; if (S) { $('quest').style.display = 'block'; $('quest').innerHTML = (Q ? $('quest').innerHTML + '<br>' : '') + '<b>' + FACS[S.fac].n + '</b><br>Diệt Tán Tu: ' + S.n + '/' + S.need + (S.n >= S.need ? '<br><span style="color:#9fe39f">Về gặp Chấp Sự</span>' : ''); }
  // gợi ý tương tác
  const N = G.near; let hint = '';
  if (N && N.k === 'herb') hint = 'E — hái ' + HERBS[N.h.kind].n; if (N && N.k === 'chest') hint = 'E — mở rương báu'; if (N && N.k === 'npc') hint = 'E — nói chuyện với ' + N.n.name;
  if (!hint && G.vein && !P.med) hint = 'C — ngồi thiền ở linh mạch (×4 tu vi)';
  if (G.kiep) hint = '⚡ Lôi kiếp: còn ' + G.kiep.left + ' đạo';
  if (P.dead) hint = 'Đang được đưa về tông môn...';
  $('hint').style.display = hint ? 'block' : 'none'; $('hint').textContent = hint;
  toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; bigT -= dt; if (bigT <= 0) $('big').style.opacity = 0;
  $('flash').style.opacity = clamp(P.hitFlash * 1.5 + (G.flash || 0) * 2, 0, 0.7); $('flash').style.background = G.flash > 0 ? '#e8e4ff' : '#b01010';
  if ((G.miniT = (G.miniT || 0) - dt) <= 0) { G.miniT = 0.25; drawMini(); }
}
// ---------- bản đồ ----------
let MAPIMG = null;
function mapImage() {
  if (MAPIMG) return MAPIMG; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const wx = (i / n) * 2 * HALF - HALF, wz = (j / n) * 2 * HALF - HALF, h = groundY(wx, wz), nn = groundN(wx, wz);
    let col = h < WATER ? [40, 95, 120] : terrainCol(wx, wz, h, nn[1]).map(v => v * 255); const sh = clamp(0.75 + (nn[0] * -0.6 + nn[2] * -0.4) * 1.2, 0.5, 1.25);
    const o = (j * n + i) * 4; im.data[o] = col[0] * sh; im.data[o + 1] = col[1] * sh; im.data[o + 2] = col[2] * sh; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); return MAPIMG = c;
}
function w2m(x, z, S, cx, cz, sc) { return [(x - cx) * sc + S / 2, (z - cz) * sc + S / 2]; }
function drawMini() {
  const c = $('mini'), x = c.getContext('2d'), S = c.width, sc = S / 360; x.save(); x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  x.translate(S / 2, S / 2); x.rotate(-(CAM.yaw + Math.PI)); x.translate(-S / 2, -S / 2);
  const img = mapImage(), k = img.width / (2 * HALF); x.drawImage(img, (P.x + HALF) * k - 180 * k, (P.z + HALF) * k - 180 * k, 360 * k, 360 * k, 0, 0, S, S);
  const dot = (wx, wz, col, r) => { const p = w2m(wx, wz, S, P.x, P.z, sc); x.fillStyle = col; x.beginPath(); x.arc(p[0], p[1], r, 0, TAU); x.fill(); };
  for (const m of G.mons) if (m.state !== 'dead') dot(m.x, m.z, m.ally ? '#7dff9a' : m.fac ? FACS[m.fac].mc : m.boss ? '#ff3b3b' : m.D.passive ? '#e8e8e8' : '#ff9a5a', m.boss ? 4 : 2);
  for (const n of G.npcs) dot(n.x, n.z, '#ffe36a', 3);
  WORLD.chests.forEach((c2, i) => { if (!P.chests.includes(i) && Math.hypot(c2.x - P.x, c2.z - P.z) < 180) dot(c2.x, c2.z, '#ffcc33', 3); });
  for (const v of WORLD.veins) dot(v.x, v.z, '#5ff3ff', 3);
  x.restore();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(S / 2, S / 2 - 7); x.lineTo(S / 2 - 5, S / 2 + 5); x.lineTo(S / 2 + 5, S / 2 + 5); x.fill();
}
function drawBigMap() {
  const c = $('bigmap'), x = c.getContext('2d'), S = c.width = c.height = Math.min(innerWidth, innerHeight) * 0.86 | 0, sc = S / (2 * HALF);
  x.drawImage(mapImage(), 0, 0, S, S);
  const p = (wx, wz) => [(wx + HALF) * sc, (wz + HALF) * sc];
  x.font = 'bold 14px sans-serif'; x.textAlign = 'center';
  for (const q of WORLD.pois) { if (q.sect) continue; const [a, b] = p(q.x, q.z); x.fillStyle = P.disc[q.n] ? '#fff6d0' : 'rgba(255,255,255,.35)'; x.fillText(P.disc[q.n] ? q.n : '???', a, b); }
  for (const v of WORLD.veins) { const [a, b] = p(v.x, v.z); x.fillStyle = '#5ff3ff'; x.beginPath(); x.arc(a, b, 4, 0, TAU); x.fill(); }
  for (const B of SECT_BASES) { const F = FACS[B.id], [a, b] = p(B.x, B.z); x.fillStyle = F.mc; x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); x.fillText((B.id === 'tt' ? '⚑ Tán Tu Trại' : '⛩ ' + F.n), a, b - 8); }
  for (const B of BOSSES) { const [a, b] = p(B.x, B.z); x.fillStyle = '#ff4a4a'; x.fillText('☠ ' + MON[B.k].n, a, b - 8); }
  const [a, b] = p(P.x, P.z); x.save(); x.translate(a, b); x.rotate(-P.a + Math.PI); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.beginPath(); x.moveTo(0, -9); x.lineTo(-6, 7); x.lineTo(6, 7); x.closePath(); x.fill(); x.stroke(); x.restore();
}
function toggleMap() { G.map = !G.map; $('mapwrap').style.display = G.map ? 'flex' : 'none'; if (G.map) { drawBigMap(); unlock(); } }

// ---------- bảng ----------
function panel(title, html) { G.panel = true; $('ptitle').textContent = title; $('pbody').innerHTML = html; $('panel').style.display = 'block'; unlock(); }
function closePanel() { G.panel = false; $('panel').style.display = 'none'; }
function shopPanel() {
  const rows = Object.entries(ITEMS).map(([k, it]) => { const pr = itemPrice(k, P.tier); return '<tr><td>' + it.icon + ' <b>' + it.n + '</b><br><small>' + it.desc + '</small></td><td>có ' + (P.items[k] || 0) + '</td><td><button onclick="buy(\'' + k + '\')"' + (P.stones < pr ? ' disabled' : '') + '>Mua ' + pr + ' 💎</button></td></tr>'; }).join('');
  panel('Đan Các', '<p>"Đan dược tốt, giá phải chăng." — Bạn có <b>' + P.stones + '</b> linh thạch.</p><table class="tb">' + rows + '</table>');
}
function buy(k) { const pr = itemPrice(k, P.tier); if (P.stones < pr) return; P.stones -= pr; P.items[k] = (P.items[k] || 0) + 1; sfx('coin'); shopPanel(); save(); }
function bagPanel() {
  const rows = Object.entries(ITEMS).map(([k, it]) => '<tr><td>' + it.icon + ' <b>' + it.n + '</b><br><small>' + it.desc + '</small></td><td>×' + (P.items[k] || 0) + '</td><td>' + (P.items[k] && (k === 'hoixuan' || k === 'hoilinh' || k === 'daihoi' || k === 'tukhi') ? '<button onclick="useItem(\'' + k + '\');bagPanel()">Dùng</button>' : '') + '</td></tr>').join('');
  const st = pStats();
  panel('Túi đồ', '<p><b>' + tierName(P.tier) + '</b> · Công ' + Math.round(st.atk) + ' · Thủ ' + Math.round(st.def) + ' · 💎 ' + P.stones + '</p><table class="tb">' + rows + '</table><p>Địa danh đã khám phá: ' + Object.keys(P.disc).length + '/' + WORLD.pois.length + ' · Rương đã mở: ' + P.chests.length + '/' + WORLD.chests.length + '</p>');
}
function helpPanel() {
  panel('Hướng dẫn', '<table class="tb keys">' + [['W A S D', 'Đi'], ['Shift', 'Chạy nhanh'], ['Space', 'Nhảy'], ['Chuột', 'Xoay góc nhìn (bấm vào màn hình trước)'], ['Cuộn chuột', 'Gần / xa'], ['Chuột trái', 'Chém kiếm (3 nhát liên hoàn)'], ['1 2 3 4', 'Chiêu thức (mở dần theo cảnh giới)'], ['5 / 6', 'Hồi Xuân Đan / Hồi Linh Đan'], ['R', 'Chiêu riêng của tông môn đã gia nhập'], ['C', 'Ngồi thiền: hồi máu, linh lực, tăng tu vi'], ['B', 'Đột phá cảnh giới'], ['E', 'Nói chuyện, hái linh thảo, mở rương'], ['M', 'Bản đồ'], ['I', 'Túi đồ'], ['G', 'Đổi mức đồ họa'], ['H', 'Hướng dẫn'], ['Esc', 'Nhả chuột / đóng bảng']].map(r => '<tr><td><kbd>' + r[0] + '</kbd></td><td>' + r[1] + '</td></tr>').join('') + '</table>' +
    '<p><b>Cách chơi:</b> đánh yêu thú, hái linh thảo, mở rương báu, khám phá địa danh và ngồi thiền ở linh mạch để tích <b>tu vi</b>. Đầy tu vi thì lên tầng. Tầng cuối mỗi cảnh giới phải <b>đột phá</b> (B); từ Kim Đan trở lên phải vượt <b>lôi kiếp</b>. Càng xa tông môn yêu thú càng mạnh; bốn phương có bốn yêu vương.</p>' +
    '<p><b>Tông môn:</b> bốn phương có bốn tông môn đối thủ (Kim Hổ Tông, Lục Xà Môn, Hắc Long Tông, Bạch Ưng Cốc), mỗi nơi có đệ tử tuần tra và chưởng môn. Không chọc thì họ để yên; đánh họ thì cả nhóm xông vào, giết nhiều sẽ bị truy sát — đến Chấp Sự nộp linh thạch để giảng hòa. Chấp Sự còn giao việc diệt <b>Tán Tu</b>. Quan hệ từ Hữu hảo (10) thì <b>gia nhập</b> được một tông: nhận pháp bảo tăng chỉ số, chiêu riêng (R) và 2–3 đồng môn đi theo đánh cùng.</p>' +
    '<p><b>Tán Tu:</b> ban ngày tụ ở Tán Tu Trại (tây bắc), ban đêm kéo nhau đi gây sự, đánh cả người chơi lẫn tông môn, hạ được ngươi thì cướp linh thạch.</p>' +
    '<p><small>Mô hình 3D: ' + CREDITS.join(' · ') + '. Ảnh mặt đất: Poly Haven (CC0).</small></p>');
}

// ---------- lưu ----------
function save() { try { localStorage.setItem('lst-save', JSON.stringify({ v: 1, x: P.x, z: P.z, tier: P.tier, tuvi: P.tuvi, stones: P.stones, items: P.items, quest: P.quest, disc: P.disc, chests: P.chests, herbT: P.herbT, bossT: P.bossT, kills: P.kills, rep: P.rep, squest: P.squest, sect: P.sect || null, t: G.t })); } catch (e) { } }
function load() { try { const d = JSON.parse(localStorage.getItem('lst-save') || 'null'); if (!d) return false; Object.assign(P, { x: d.x, z: d.z, tier: d.tier, tuvi: d.tuvi, stones: d.stones, items: Object.assign(P.items, d.items), quest: d.quest, disc: d.disc || {}, chests: d.chests || [], herbT: d.herbT || {}, bossT: d.bossT || {}, kills: d.kills || {}, rep: Object.assign(P.rep || {}, d.rep || {}), squest: d.squest || null, sect: d.sect || null }); G.t = d.t || 0; P.y = groundY(P.x, P.z); const st = pStats(); P.hp = st.hp; P.mp = st.mp; return true; } catch (e) { return false; } }

// ---------- nhập liệu ----------
function lock() { if (!LOCKED && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } } }
function unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
document.addEventListener('pointerlockchange', () => { LOCKED = document.pointerLockElement === cv; });
addEventListener('mousemove', e => { if (!LOCKED) return; CAM.yaw -= e.movementX * 0.0032; CAM.pitch = clamp(CAM.pitch + e.movementY * 0.0028, -0.35, 1.3); });
cv.addEventListener('mousedown', e => { sndInit(); if (!G.started) return; if (!LOCKED) { lock(); return; } if (e.button === 0) attack(); });
addEventListener('wheel', e => { CAM.dist = clamp(CAM.dist + Math.sign(e.deltaY) * 0.8, 3, 16); });
addEventListener('keydown', e => {
  KEY[e.code] = true; if (!G.started) return; sndInit();
  if (e.code === 'Escape') { if (G.panel) closePanel(); else if (G.map) toggleMap(); return; }
  if (e.code === 'KeyM') { toggleMap(); return; }
  if (e.code === 'KeyH') { G.panel ? closePanel() : helpPanel(); return; }
  if (e.code === 'KeyI') { G.panel ? closePanel() : bagPanel(); return; }
  if (G.panel || G.map) return;
  if (e.code.startsWith('Digit')) { const n = +e.code.slice(5); if (n >= 1 && n <= 4) castSkill(n - 1); if (n === 5) useItem('hoixuan'); if (n === 6) useItem('hoilinh'); }
  if (e.code === 'KeyC') { P.med = !P.med && !P.dead && P.atkT <= 0; if (P.med) toast(G.vein ? 'Thiền ở linh mạch: tu vi tăng gấp 4.' : 'Ngồi thiền: hồi máu, linh lực, tích tu vi chậm.'); }
  if (e.code === 'KeyB') tryBreakthrough();
  if (e.code === 'KeyR') castSect();
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyG') { GFX.lvl = (GFX.lvl + 2) % 3; gfxApply(); toast('Đồ họa: <b>' + GFX_NAMES[GFX.lvl] + '</b>'); }
  if (e.code === 'KeyF' && e.ctrlKey) e.preventDefault();
});
addEventListener('keyup', e => { KEY[e.code] = false; });
addEventListener('blur', () => { for (const k in KEY) KEY[k] = false; });

// ---------- vòng lặp ----------
let LAST = 0, ERRS = 0, SAVE_T = 0;
function update(dt) {
  G.t += dt; G.flash = Math.max(0, (G.flash || 0) - dt);
  playerTick(dt); attackTick(dt); meditateTick(dt); kiepTick(dt);
  spawnTick(dt); facTick(dt); allyTick(dt); for (const m of G.mons) monUpdate(m, dt); G.mons = G.mons.filter(m => !m.gone);
  for (const n of G.npcs) { animTick(n.anim, n.M, dt); n.a += wrapA(Math.atan2(P.x - n.x, P.z - n.z) - n.a) * Math.min(1, dt * 2) * (Math.hypot(P.x - n.x, P.z - n.z) < 10 ? 1 : 0); }
  projTick(dt); worldTick(dt); partUpdate(dt); camTick(dt);
  if ((SAVE_T += dt) > 15) { SAVE_T = 0; save(); }
  // khói lò đan, đom đóm đêm
  if (Math.random() < dt * 4 && Math.hypot(P.x, P.z) < 200) spark({ x: rr(-30, 30), y: 18 + rr(0, 6), z: rr(-30, 60), vx: 0, vy: 0.4, vz: 0, life: 4, size: 0.12, r: 1, g: 0.85, b: 0.5 });
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - LAST) / 1000 || 0.016); LAST = now;
  try { if (G.started) update(dt); render(); if (G.started) { hud(dt); dmgTick(dt); } }
  catch (e) { ERRS++; if (ERRS < 4) console.error(e); }
}
function boot() {
  $('loadmsg').textContent = 'Đang dựng thế giới...';
  setTimeout(() => {
    try {
      gfxApply(); glInit(); partInit(); modelTexInit(); worldInit(); npcInit(); facInit();
      const had = load(); if (!had) { P.y = groundY(P.x, P.z); }
      $('loadmsg').textContent = ''; $('startbtn').style.display = 'inline-block'; $('startbtn').textContent = had ? 'Tiếp tục tu luyện' : 'Bắt đầu tu tiên';
      if (had) $('newbtn').style.display = 'inline-block';
      camTick(0); requestAnimationFrame(loop);
    } catch (e) { $('loadmsg').textContent = 'Lỗi: ' + e.message; console.error(e); }
  }, 30);
}
function startGame(fresh) {
  if (fresh) { localStorage.removeItem('lst-save'); location.reload(); return; }
  G.started = true; $('menu').style.display = 'none'; $('hudwrap').style.display = 'block'; sndInit(); lock();
  CAM.yaw = P.a; toast(P.tier === 0 && !P.quest ? 'Chào mừng tới <b>Linh Sơn Tông</b>. Gặp <b>Trưởng Lão</b> trước chính điện (E) để nhận nhiệm vụ. Bấm <b>H</b> xem hướng dẫn.' : 'Chào mừng trở lại, ' + tierName(P.tier) + '.');
}
window.addEventListener('load', boot);
