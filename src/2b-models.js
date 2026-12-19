// ===== Mô hình tải về (Sketchfab, CC BY 4.0 — ghi công trong CREDITS): giải mã, texture, xương, hoạt cảnh =====
const MDL = {}, MTEX = [];
let WHITE_TEX = null, BONE_TEX = null;
const BONE_BUF = new Float32Array(512 * 4);
function b64u8(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function half2f(h) { const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * Math.pow(2, -14) * (f / 1024) : e === 31 ? (f ? NaN : s * Infinity) : s * Math.pow(2, e - 15) * (1 + f / 1024); }
function glTexFromImage(src, pix, cb) {
  const im = new Image(); im.onload = () => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    if (pix) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
    else { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext && !pix) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    cb(t);
  }; im.src = src;
}
function modelTexInit() {
  WHITE_TEX = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, WHITE_TEX); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  BONE_TEX = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, BONE_TEX); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 512, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  MODEL_TEX.forEach((t, i) => { const o = MTEX[i] = { gl: WHITE_TEX, ok: false }; glTexFromImage(t.d, t.pix, g => { o.gl = g; o.ok = true; }); });
  R.ground = []; ['grass', 'rock', 'snow', 'forest'].forEach((k, i) => { R.ground[i] = WHITE_TEX; glTexFromImage(GROUND_TEX[k], false, g => { R.ground[i] = g; }); });
}

// ---- ma trận affine 3x4 (hàng trước) ----
function aTRS(o, t, q, s) {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  o[0] = (1 - 2 * (y * y + z * z)) * s[0]; o[1] = 2 * (x * y - z * w) * s[1]; o[2] = 2 * (x * z + y * w) * s[2]; o[3] = t[0];
  o[4] = 2 * (x * y + z * w) * s[0]; o[5] = (1 - 2 * (x * x + z * z)) * s[1]; o[6] = 2 * (y * z - x * w) * s[2]; o[7] = t[1];
  o[8] = 2 * (x * z - y * w) * s[0]; o[9] = 2 * (y * z + x * w) * s[1]; o[10] = (1 - 2 * (x * x + y * y)) * s[2]; o[11] = t[2]; return o;
}
const _am = new Float32Array(12);
function aMul(o, A, B) {
  for (let r = 0; r < 12; r += 4) { const a0 = A[r], a1 = A[r + 1], a2 = A[r + 2], a3 = A[r + 3];
    _am[r] = a0 * B[0] + a1 * B[4] + a2 * B[8]; _am[r + 1] = a0 * B[1] + a1 * B[5] + a2 * B[9]; _am[r + 2] = a0 * B[2] + a1 * B[6] + a2 * B[10]; _am[r + 3] = a0 * B[3] + a1 * B[7] + a2 * B[11] + a3; }
  o.set(_am); return o;
}
function aInv(o, A) {
  const a = A[0], b = A[1], c = A[2], d = A[4], e = A[5], f = A[6], g = A[8], h = A[9], i = A[10];
  const A0 = e * i - f * h, B0 = -(d * i - f * g), C0 = d * h - e * g, det = a * A0 + b * B0 + c * C0, k = 1 / det;
  const m = [A0 * k, -(b * i - c * h) * k, (b * f - c * e) * k, B0 * k, (a * i - c * g) * k, -(a * f - c * d) * k, C0 * k, -(a * h - b * g) * k, (a * e - b * d) * k];
  const tx = A[3], ty = A[7], tz = A[11];
  o[0] = m[0]; o[1] = m[1]; o[2] = m[2]; o[3] = -(m[0] * tx + m[1] * ty + m[2] * tz);
  o[4] = m[3]; o[5] = m[4]; o[6] = m[5]; o[7] = -(m[3] * tx + m[4] * ty + m[5] * tz);
  o[8] = m[6]; o[9] = m[7]; o[10] = m[8]; o[11] = -(m[6] * tx + m[7] * ty + m[8] * tz); return o;
}

function modelLoad(name) {
  if (MDL[name]) return MDL[name];
  const m = MODELS[name]; if (!m) return null;
  const nv = m.nv, q = new Uint16Array(b64u8(m.v).buffer), Pp = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) { const k = i % 3; Pp[i] = m.lo[k] + q[i] / 65535 * m.sp[k]; }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = (loc, data, n, type, norm) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, 0, 0); };
  vb(0, Pp, 3, gl.FLOAT, false); vb(1, new Int8Array(b64u8(m.n).buffer), 3, gl.BYTE, true); vb(2, b64u8(m.c), 4, gl.UNSIGNED_BYTE, true);
  if (m.uv) vb(7, b64u8(m.uv), 2, gl.HALF_FLOAT, false);
  const skin = !!m.bones;
  if (skin) { vb(8, b64u8(m.j), 4, gl.UNSIGNED_BYTE, false); vb(9, b64u8(m.w), 4, gl.UNSIGNED_BYTE, true); }
  // các phần (theo vật liệu) nối thành một bộ chỉ số
  const parts = []; let tot = 0; for (const p of m.parts) tot += p.ni;
  const idx = m.big ? new Uint32Array(tot) : new Uint16Array(tot); let o = 0;
  for (const p of m.parts) { const a = m.big ? new Uint32Array(b64u8(p.i).buffer) : new Uint16Array(b64u8(p.i).buffer); idx.set(a, o); parts.push({ o, n: p.ni, t: p.t, cut: p.a !== 'OPAQUE' || (p.t >= 0 && MODEL_TEX[p.t].a) ? 0.5 : 0, ds: p.ds }); o += p.ni; }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const inst = gl.createBuffer();
  if (!skin) { gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, k * 16); gl.vertexAttribDivisor(3 + k, 1); } }
  gl.bindVertexArray(null);
  const M = MDL[name] = { name, vao, inst, parts, it: m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, ib: m.big ? 4 : 2, n: tot, count: 0, chunks: null, h: m.h, r: m.r, skin };
  if (skin) {
    const nb = m.bones.length; M.nb = nb; M.par = m.bones.map(b => b.p); M.pre = m.bones.map(b => Float32Array.from(b.pre));
    M.bix = {}; m.bones.forEach((b, i) => { M.bix[b.name] = i; });
    const rest = new Float32Array(b64u8(m.rest).buffer);
    M.clips = {}; for (const [k, c] of Object.entries(m.clips)) {
      const c0 = new Float32Array(b64u8(c.c0).buffer), hv = new Uint16Array(b64u8(c.k).buffer), full = new Float32Array(c.nf * nb * 10);
      for (let f = 0; f < c.nf; f++) full.set(c0, f * nb * 10);
      let col = 0; const ncol = hv.length / c.nf;
      for (const g of c.vg) { const bi = (g / 3) | 0, gi = g % 3, a0 = gi === 0 ? 0 : gi === 1 ? 3 : 7, len = gi === 1 ? 4 : 3;
        for (let f = 0; f < c.nf; f++) for (let e = 0; e < len; e++) full[(f * nb + bi) * 10 + a0 + e] = half2f(hv[f * ncol + col + e]); col += len; }
      M.clips[k] = { nf: c.nf, d: c.d, k: full };
    }
    // tư thế nghỉ -> ma trận nghịch
    M.G = []; M.inv = []; M.L = []; for (let b = 0; b <= nb; b++) { M.G.push(new Float32Array(12)); M.inv.push(new Float32Array(12)); M.L.push(new Float32Array(12)); }
    aTRS(M.G[0], [0, 0, 0], [0, 0, 0, 1], [1, 1, 1]); aTRS(M.inv[0], [0, 0, 0], [0, 0, 0, 1], [1, 1, 1]);
    const t = new Float32Array(12);
    for (let b = 0; b < nb; b++) { const r = rest.subarray(b * 10, b * 10 + 10); aTRS(t, r.subarray(0, 3), r.subarray(3, 7), r.subarray(7, 10)); aMul(M.L[b + 1], M.pre[b], t); aMul(M.G[b + 1], M.G[M.par[b]], M.L[b + 1]); if (m.bones[b].ib) M.inv[b + 1].set(m.bones[b].ib); else aInv(M.inv[b + 1], M.G[b + 1]); }
  }
  return M;
}
// tư thế từ 1–2 clip (trộn): ghi vào BONE_BUF
const _tq = [0, 0, 0], _qq = [0, 0, 0, 1], _sq = [1, 1, 1], _tm = new Float32Array(12), _sk = new Float32Array(12);
function clipSample(M, c, t, b, out, w) {
  const C = M.clips[c]; if (!C) return false; const nb = M.nb;
  const ft = (C.nf - 1) * clamp(t / C.d, 0, 1), f0 = Math.floor(ft), f1 = Math.min(C.nf - 1, f0 + 1), u = ft - f0, K = C.k, a = (f0 * nb + b) * 10, bb = (f1 * nb + b) * 10;
  let dq = K[a + 3] * K[bb + 3] + K[a + 4] * K[bb + 4] + K[a + 5] * K[bb + 5] + K[a + 6] * K[bb + 6], sg = dq < 0 ? -1 : 1;
  for (let e = 0; e < 10; e++) { let v = e >= 3 && e < 7 ? lerp(K[a + e], K[bb + e] * sg, u) : lerp(K[a + e], K[bb + e], u);
    if (w < 1) { if (e >= 3 && e < 7 && out[3] * v + out[4] * 0 < -9) v = -v; out[e] = lerp(out[e], v, w); } else out[e] = v; }
  return true;
}
const _bv = new Float32Array(10);
function poseUpload(M, A) { // A: {clip, t, clip2, t2, w2, over: fn(M,b,trs)}
  const nb = M.nb;
  for (let b = 0; b < nb; b++) {
    if (!clipSample(M, A.clip, A.t, b, _bv, 1)) { const L = M.L[b + 1]; aMul(M.G[b + 1], M.G[M.par[b]], L); }
    else {
      if (A.clip2 && A.w2 > 0) { const v2 = new Float32Array(10); if (clipSample(M, A.clip2, A.t2, b, v2, 1)) { const d = _bv[3] * v2[3] + _bv[4] * v2[4] + _bv[5] * v2[5] + _bv[6] * v2[6], sg = d < 0 ? -1 : 1; for (let e = 0; e < 10; e++) _bv[e] = lerp(_bv[e], e >= 3 && e < 7 ? v2[e] * sg : v2[e], A.w2); } }
      const ql = Math.hypot(_bv[3], _bv[4], _bv[5], _bv[6]) || 1;
      _tq[0] = _bv[0]; _tq[1] = _bv[1]; _tq[2] = _bv[2]; _qq[0] = _bv[3] / ql; _qq[1] = _bv[4] / ql; _qq[2] = _bv[5] / ql; _qq[3] = _bv[6] / ql; _sq[0] = _bv[7]; _sq[1] = _bv[8]; _sq[2] = _bv[9];
      if (A.over) A.over(M, b, _tq, _qq, _sq);
      aTRS(_tm, _tq, _qq, _sq); aMul(_sk, M.pre[b], _tm); aMul(M.G[b + 1], M.G[M.par[b]], _sk);
    }
  }
  for (let b = 0; b <= nb; b++) { aMul(_sk, M.G[b], M.inv[b]); BONE_BUF.set(_sk, b * 12); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, BONE_TEX);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, (nb + 1) * 3, 1, gl.RGBA, gl.FLOAT, BONE_BUF.subarray(0, (nb + 1) * 12));
}
// vị trí (thế giới) của một xương sau poseUpload — gắn kiếm, hiệu ứng tay
function boneWorld(M, name, X, out) { const b = M.bix[name]; if (b == null) return null; const G = M.G[b + 1]; const x = G[3], y = G[7], z = G[11];
  out[0] = X[0] * x + X[1] * y + X[2] * z + X[3]; out[1] = X[4] * x + X[5] * y + X[6] * z + X[7]; out[2] = X[8] * x + X[9] * y + X[10] * z + X[11]; return out; }

function drawParts(P, M, count, shadowPass) {
  for (const p of M.parts) {
    const T = p.t >= 0 ? MTEX[p.t] : null;
    if (!shadowPass) { gl.uniform1f(P.u.uUseTex, T ? 1 : 0); gl.uniform1f(P.u.uCut, p.cut); if (T) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.gl); } }
    if (p.ds) gl.disable(gl.CULL_FACE);
    gl.drawElementsInstanced(gl.TRIANGLES, p.n, M.it || gl.UNSIGNED_SHORT, p.o * (M.ib || 2), count);
    if (p.ds) gl.enable(gl.CULL_FACE);
  }
}
// mô hình tĩnh: danh sách instance theo ô (như cây) — dùng meshSetStatic
function drawStatic(P, M, near, far, px, pz, shadowPass) {
  if (!M.count) return; gl.bindVertexArray(M.vao); gl.uniform1f(P.u.uSkin, 0);
  if (!M.chunks) { drawParts(P, M, M.count, shadowPass); return; }
  gl.bindBuffer(gl.ARRAY_BUFFER, M.inst);
  const fx = R.fwd[0], fz = R.fwd[2], lim = far + CHUNK * 0.75;
  for (const c of M.chunks) {
    const dx = c.x - px, dz = c.z - pz, dd = Math.hypot(dx, dz); if (dd > lim) continue;
    if (!near && dd > CHUNK * 1.2 && (dx * fx + dz * fz) / dd < R.cosCull) continue;
    for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, c.s * 64 + k * 16);
    drawParts(P, M, c.n, shadowPass);
  }
  for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, k * 16);
}
// mô hình có xương: một con, ma trận X (3x4), màu nhân + phát sáng
function drawSkinned(P, M, X, tint, shadowPass) {
  gl.bindVertexArray(M.vao); gl.uniform1f(P.u.uSkin, 1);
  gl.vertexAttrib4f(3, X[0], X[1], X[2], X[3]); gl.vertexAttrib4f(4, X[4], X[5], X[6], X[7]); gl.vertexAttrib4f(5, X[8], X[9], X[10], X[11]);
  gl.vertexAttrib4f(6, tint ? tint[0] : 1, tint ? tint[1] : 1, tint ? tint[2] : 1, tint ? tint[3] : 0);
  drawParts(P, M, 1, shadowPass);
}
