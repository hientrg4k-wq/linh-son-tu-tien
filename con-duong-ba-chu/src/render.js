// ===== Con Đường Bá Chủ 3D — vẽ: bầu trời, ánh sáng, bóng, mặt đất, nhân vật, hạt =====
// Dùng bộ vẽ WebGL2 của Linh Sơn (src/2-gl.js, src/2b-models.js). Không dùng địa hình và nước của Linh Sơn.

const SKY = {};
function skyTick() {
  const day = (GM.t / 900 + 0.3) % 1, sa = day * TAU, sy = Math.sin(sa), night = sstep(0.05, -0.2, sy);
  SKY.night = night; const sx = Math.cos(sa) * 0.75, sz = 0.45; const l = Math.hypot(sx, Math.max(sy, 0.15), sz);
  SKY.sun = [sx / l, Math.max(sy, 0.15) / l, sz / l]; if (night > 0.5) SKY.sun = [-SKY.sun[0], SKY.sun[1], -SKY.sun[2]];
  const gold = sstep(0.45, 0.05, Math.abs(sy)) * (1 - night);
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  SKY.sunCol = mix3(mix3([1.0, 0.96, 0.88], [1.0, 0.7, 0.45], gold), [0.25, 0.32, 0.5], night);
  SKY.zen = mix3(mix3([0.28, 0.5, 0.85], [0.35, 0.4, 0.7], gold), [0.02, 0.03, 0.08], night);
  SKY.hor = mix3(mix3([0.72, 0.84, 0.95], [1.0, 0.7, 0.5], gold), [0.06, 0.08, 0.15], night);
  SKY.fog = mix3(mix3([0.7, 0.8, 0.9], [0.9, 0.72, 0.6], gold), [0.05, 0.07, 0.12], night);
  SKY.amb = mix3([0.42, 0.48, 0.58], [0.1, 0.12, 0.2], night); SKY.gnd = mix3([0.3, 0.28, 0.24], [0.05, 0.05, 0.07], night);
  if (GM.flash > 0) { const f = GM.flash * 4; SKY.amb = SKY.amb.map(v => v + f); }
}

const _X = new Float32Array(12);
function actorMat(x, y, z, a, s) { mReset(x, y, z, a); mS(s); _X.set(ST[0]); return _X; }
function setLitUniforms(P_) {
  const u = P_.u; gl.uniformMatrix4fv(u.uVP, false, R.vp); gl.uniformMatrix4fv(u.uLVP, false, R.lvp); gl.uniform1f(u.uT, GM.t);
  if (u.uSun) { gl.uniform3fv(u.uSun, SKY.sun); gl.uniform3fv(u.uSunCol, SKY.sunCol); gl.uniform3fv(u.uSky, SKY.amb); gl.uniform3fv(u.uGnd, SKY.gnd); gl.uniform3fv(u.uFog, SKY.fog); gl.uniform3fv(u.uEye, R.eye);
    gl.uniform1f(u.uFogD, GFX.view * 0.7); gl.uniform1f(u.uShOn, R.shTex ? 1 : 0); gl.uniform1f(u.uShTx, 1 / (GFX.sh || 1024)); gl.uniform1f(u.uUseTex, 0); gl.uniform1f(u.uCut, 0); gl.uniform1f(u.uTerr, 0); }
  gl.uniform1f(u.uSkin, 0); gl.uniform1f(u.uSway, 0);
}
function sphereVis(x, y, z, r) { const d = R.frust; for (let i = 0; i < 6; i++) if (d[i * 4] * x + d[i * 4 + 1] * y + d[i * 4 + 2] * z + d[i * 4 + 3] < -r) return false; return true; }
function frustum() {
  const m = R.vp, d = R.frust || (R.frust = new Float32Array(24)); const row = i => [m[i], m[4 + i], m[8 + i], m[12 + i]], r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3);
  const pl = [[r3[0] + r0[0], r3[1] + r0[1], r3[2] + r0[2], r3[3] + r0[3]], [r3[0] - r0[0], r3[1] - r0[1], r3[2] - r0[2], r3[3] - r0[3]], [r3[0] + r1[0], r3[1] + r1[1], r3[2] + r1[2], r3[3] + r1[3]], [r3[0] - r1[0], r3[1] - r1[1], r3[2] - r1[2], r3[3] - r1[3]], [r3[0] + r2[0], r3[1] + r2[1], r3[2] + r2[2], r3[3] + r2[3]], [r3[0] - r2[0], r3[1] - r2[1], r3[2] - r2[2], r3[3] - r2[3]]];
  pl.forEach((p, i) => { const l = Math.hypot(p[0], p[1], p[2]); d.set([p[0] / l, p[1] / l, p[2] / l, p[3] / l], i * 4); });
}

// mô hình động (vật phẩm, cổng): mỗi khung hình đổ lại bộ đệm instance
const DYN = {};
function drawDyn(P_, name, items, shadow) {
  if (!items.length) return;
  const base = modelLoad(name); if (!base) return;
  let M = DYN[name]; if (!M) { M = DYN[name] = Object.assign({}, base); M.inst = gl.createBuffer(); M.vao = base.vao; }
  const data = new Float32Array(items.length * 16); items.forEach((d, i) => data.set(d, i * 16));
  gl.bindVertexArray(M.vao); gl.bindBuffer(gl.ARRAY_BUFFER, M.inst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, k * 16);
  gl.uniform1f(P_.u.uSkin, 0); drawParts(P_, M, items.length, shadow);
  gl.bindBuffer(gl.ARRAY_BUFFER, base.inst); for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, k * 16);
}

// hạt quanh cổng khi đã mở
function portalSpark() {
  const p = GM.portal, a = srr(0, TAU), r = 2.2;
  spark({ x: p.x + Math.cos(a) * r, y: 0.5 + srr(0, 3), z: p.z + Math.sin(a) * r, vx: 0, vy: 1.2, vz: 0, life: 1.1, size: 0.16, s1: 0.02, r: 0.4, g: 0.9, b: 1.0, grav: -0.2, drag: 0.6 });
}
// hạt khi trúng đòn
function burst(x, y, z, n, c) {
  for (let k = 0; k < n; k++) { const a = srr(0, TAU), s = srr(1.2, 3.2); spark({ x, y, z, vx: Math.cos(a) * s, vy: srr(1, 3), vz: Math.sin(a) * s, drag: 2.5, grav: 6, life: srr(0.4, 0.8), size: srr(0.08, 0.2), r: c[0], g: c[1], b: c[2] }); }
}

// nhân vật có xương: người chơi, đồng hành, người đối thoại, quái nhìn thấy được
function drawActors(P_, shadow) {
  const list = [];
  if (!PL.dead) {
    const hero = modelLoad('hero');
    list.push({ M: hero, A: PL.anim, X: actorMat(PL.x, 0, PL.z, PL.a + MODEL_YAW.hero, 1).slice(), tint: PL.hitT > 0 ? [1.6, 0.8, 0.8, 0.3] : [1, 1, 1, 0] });
  }
  if (GM.ally.on && GM.ally.anim) {
    const BM = modelLoad('bangho');
    list.push({ M: BM, A: GM.ally.anim, X: actorMat(GM.ally.x, 0, GM.ally.z, GM.ally.a + MODEL_YAW.bangho, 0.9).slice(), tint: [1.1, 1.0, 0.9, 0] });
  }
  if (GM.npc && GM.npc.anim && (!shadow || Math.hypot(GM.npc.x - PL.x, GM.npc.z - PL.z) < 90)) {
    list.push({ M: GM.npc.M, A: GM.npc.anim, X: actorMat(GM.npc.x, 0, GM.npc.z, GM.npc.a, 1).slice(), tint: [GM.npc.tint[0], GM.npc.tint[1], GM.npc.tint[2], 0] });
  }
  for (const m of GM.mons) {
    if (m.alive) { if (!seen(m.x, m.z)) continue; } else if (m.dieT > 2.2) continue;
    const f = m.hit > 0 ? 0.5 : 0, fade = !m.alive && m.dieT > 1.8 ? 1 - (m.dieT - 1.8) / 0.4 : 1;
    const lx = Math.sin(m.a) * m.lunge * 0.5, lz = Math.cos(m.a) * m.lunge * 0.5;
    list.push({ M: m.M, A: m.anim, X: actorMat(m.x + lx, 0, m.z + lz, m.a + (MODEL_YAW[m.kind] || 0), m.sc).slice(),
      tint: [m.tint[0] * fade + f, m.tint[1] * fade + f, m.tint[2] * fade + f, 0] });
  }
  for (const it of list) {
    poseUpload(it.M, { clip: it.A.clip, t: it.A.t, clip2: it.A.w2 > 0 ? it.A.clip2 : null, t2: it.A.t2, w2: it.A.w2 });
    drawSkinned(P_, it.M, it.X, it.tint, shadow);
  }
}

// mặt đất: một mô hình, một bản thể đơn vị (vẽ không cắt mặt sau)
function drawGround() {
  const M = GM.ground; if (!M) return;
  gl.disable(gl.CULL_FACE); gl.bindVertexArray(M.vao); gl.uniform1f(P_LIT.u.uSkin, 0); gl.uniform1f(P_LIT.u.uTerr, 0);
  gl.drawElementsInstanced(gl.TRIANGLES, M.n, M.it, 0, 1);
  gl.enable(gl.CULL_FACE);
}

function render() {
  const w = Math.round(innerWidth * GFX.dpr), h = Math.round(innerHeight * GFX.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  skyTick();
  M4.persp(R.proj, 1.0, w / h, 0.3, GFX.view * 1.3); M4.look(R.view, CAM.x, CAM.y, CAM.z, CAM.tx, CAM.ty, CAM.tz); M4.mul(R.vp, R.proj, R.view); M4.inv(R.ivp, R.vp);
  R.eye = [CAM.x, CAM.y, CAM.z]; const fl = Math.hypot(CAM.tx - CAM.x, CAM.tz - CAM.z) || 1; R.fwd = [(CAM.tx - CAM.x) / fl, 0, (CAM.tz - CAM.z) / fl];
  R.cosCull = Math.cos(1.0 * Math.max(1, w / h) * 0.75 + 0.35);
  R.right = [R.view[0], R.view[4], R.view[8]]; R.up = [R.view[1], R.view[5], R.view[9]]; frustum();
  const sun = SKY.sun, S = 95, sx = Math.round(PL.x / 4) * 4, sz = Math.round(PL.z / 4) * 4, sy = 0;
  const lv = new Float32Array(16), lp = new Float32Array(16); M4.look(lv, sx + sun[0] * 300, sy + sun[1] * 300, sz + sun[2] * 300, sx, sy, sz); M4.ortho(lp, -S, S, -S, S, 50, 700); M4.mul(R.lvp, lp, lv);

  // --- bóng ---
  if (R.shTex) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.shFb); gl.viewport(0, 0, GFX.sh, GFX.sh); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P_DEPTH.p); setLitUniforms(P_DEPTH); gl.uniform1i(P_DEPTH.u.uBT, 2);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const name of GM.decorNames) { const M = modelLoad(name); if (M && M.count) drawStatic(P_DEPTH, M, true, 130, PL.x, PL.z, true); }
    drawActors(P_DEPTH, true);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  gl.viewport(0, 0, w, h); gl.clearColor(SKY.fog[0], SKY.fog[1], SKY.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // --- trời ---
  gl.useProgram(P_SKY.p); gl.uniformMatrix4fv(P_SKY.u.uIVP, false, R.ivp); gl.uniform3fv(P_SKY.u.uSun, SKY.sun); gl.uniform3fv(P_SKY.u.uZen, SKY.zen); gl.uniform3fv(P_SKY.u.uHor, SKY.hor); gl.uniform3fv(P_SKY.u.uFog, SKY.fog); gl.uniform1f(P_SKY.u.uT, GM.t); gl.uniform1f(P_SKY.u.uNight, SKY.night);
  gl.depthMask(false); gl.bindVertexArray(R.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);

  // --- cảnh ---
  const L = P_LIT; gl.useProgram(L.p); setLitUniforms(L);
  gl.uniform1i(L.u.uSh, 0); gl.uniform1i(L.u.uTex, 1); gl.uniform1i(L.u.uBT, 2);
  ['uG0', 'uG1', 'uG2', 'uG3'].forEach((k, i) => { gl.uniform1i(L.u[k], 3 + i); gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, WHITE_TEX); });
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.shTex || R.shDummy);
  drawGround();
  gl.uniform1f(L.u.uSway, 0);
  for (const name of GM.decorNames) { const M = modelLoad(name); if (M && M.count) drawStatic(L, M, false, GFX.view, PL.x, PL.z, false); }
  // cổng và linh thảo
  const now = GM.t, cx = GM.portal.x, cz = GM.portal.z;
  const gateTint = GM.portal.active ? [1.0, 1.0, 1.0, 0.45] : [0.4, 0.4, 0.5, 0];
  drawDyn(L, 'gate', [instMat(cx, 0, cz, 0, 1.2, 1.2, gateTint[0], gateTint[1], gateTint[2], gateTint[3])], false);
  if (GM.herb && GM.herb.on) drawDyn(L, 'mush0', [instMat(GM.herb.x, 0, GM.herb.z, now, 1.6, 1.6, 0.6, 1.5, 0.7, 0.8)], false);
  drawActors(L, false);

  partDraw();
}
