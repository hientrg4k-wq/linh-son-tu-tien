'use strict';
// ===== Toán học, số ngẫu nhiên, nhiễu, ma trận, âm thanh =====
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rr = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const wrapA = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

// số ngẫu nhiên có hạt giống: thế giới lần nào cũng giống nhau
let _seed = 1;
function srand(s) { _seed = (s >>> 0) || 1; }
function rnd() { _seed ^= _seed << 13; _seed >>>= 0; _seed ^= _seed >>> 17; _seed ^= _seed << 5; _seed >>>= 0; return _seed / 4294967296; }
const srr = (a, b) => a + rnd() * (b - a);

// nhiễu giá trị 2D
const PERM = new Uint8Array(512);
(function () { srand(7); const p = []; for (let i = 0; i < 256; i++) p.push(i); for (let i = 255; i > 0; i--) { const j = rnd() * (i + 1) | 0; const t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; })();
const hash2 = (x, y) => PERM[(PERM[x & 255] + (y & 255)) & 511] / 255;
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v) * 2 - 1;
}
function fbm(x, y, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, y * f - i * 9.1); f *= 2.03; a *= 0.5; } return s; }
function ridge(x, y, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(vnoise(x * f + i * 3.7, y * f + i * 5.3)); n *= n; s += a * n; f *= 2.1; a *= 0.5; } return s; }

// ma trận 4x4 (cột trước, như WebGL)
const _m4t = new Float32Array(16);
const M4 = {
  persp(o, fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  ortho(o, l, r, b, t, n, f) { o.fill(0); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  look(o, ex, ey, ez, cx, cy, cz) {
    let zx = ex - cx, zy = ey - cy, zz = ez - cz, l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xy = 0, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l; // cross(up(0,1,0), z)
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1; return o;
  },
  mul(o, a, b) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; _m4t[i * 4 + j] = s; } o.set(_m4t); return o; },
  inv(o, m) {
    const a = m, b = _m4t;
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7], a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; d = 1 / d;
    b[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; b[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; b[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; b[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    b[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; b[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; b[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; b[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    b[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; b[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; b[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; b[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    b[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; b[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; b[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; b[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
    o.set(b); return o;
  }
};

// ngăn xếp biến đổi 3x4 (hàng trước) để dựng người/quái bằng khối
const ST = []; for (let i = 0; i < 24; i++) ST.push(new Float32Array(12));
let sp = 0;
function mReset(x, y, z, yaw) { const m = ST[0]; sp = 0; const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); m[0] = c; m[1] = 0; m[2] = s; m[3] = x; m[4] = 0; m[5] = 1; m[6] = 0; m[7] = y; m[8] = -s; m[9] = 0; m[10] = c; m[11] = z; }
function mPush() { ST[sp + 1].set(ST[sp]); sp++; }
function mPop() { sp--; }
function mT(x, y, z) { const m = ST[sp]; m[3] += m[0] * x + m[1] * y + m[2] * z; m[7] += m[4] * x + m[5] * y + m[6] * z; m[11] += m[8] * x + m[9] * y + m[10] * z; }
function mRY(a) { if (!a) return; const c = Math.cos(a), s = Math.sin(a), m = ST[sp]; for (let r = 0; r < 12; r += 4) { const x = m[r], z = m[r + 2]; m[r] = x * c - z * s; m[r + 2] = x * s + z * c; } }
function mRX(a) { if (!a) return; const c = Math.cos(a), s = Math.sin(a), m = ST[sp]; for (let r = 0; r < 12; r += 4) { const y = m[r + 1], z = m[r + 2]; m[r + 1] = y * c + z * s; m[r + 2] = -y * s + z * c; } }
function mRZ(a) { if (!a) return; const c = Math.cos(a), s = Math.sin(a), m = ST[sp]; for (let r = 0; r < 12; r += 4) { const x = m[r], y = m[r + 1]; m[r] = x * c + y * s; m[r + 1] = -x * s + y * c; } }
function mS(s) { const m = ST[sp]; for (let r = 0; r < 12; r += 4) { m[r] *= s; m[r + 1] *= s; m[r + 2] *= s; } }

// ===== Âm thanh tổng hợp (không cần file) =====
const SND = { ctx: null, vol: 0.5, on: true };
function sndInit() { if (SND.ctx) return; try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); SND.master = SND.ctx.createGain(); SND.master.gain.value = SND.vol; SND.master.connect(SND.ctx.destination); } catch (e) { SND.ctx = null; } }
function _noiseBuf() { if (SND.nb) return SND.nb; const c = SND.ctx, b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return SND.nb = b; }
function sfx(kind, vol) {
  const c = SND.ctx; if (!c || !SND.on) return; const t = c.currentTime, g = c.createGain(); g.connect(SND.master); vol = vol == null ? 1 : vol;
  const env = (a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const noise = (f0, f1, q, dur) => { const s = c.createBufferSource(); s.buffer = _noiseBuf(); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); s.connect(f); f.connect(g); s.start(t); s.stop(t + dur + 0.05); };
  const tone = (type, f0, f1, dur) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); o.start(t); o.stop(t + dur + 0.05); };
  switch (kind) {
    case 'swing': env(0.01, 0.16, 0.35); noise(2400, 700, 1.2, 0.18); break;
    case 'hit': env(0.005, 0.14, 0.6); noise(900, 200, 0.8, 0.15); tone('triangle', 180, 60, 0.12); break;
    case 'hurt': env(0.005, 0.2, 0.5); tone('sawtooth', 220, 90, 0.2); break;
    case 'qi': env(0.02, 0.3, 0.3); tone('sine', 600, 1400, 0.3); noise(3000, 1200, 2, 0.3); break;
    case 'fire': env(0.02, 0.5, 0.5); noise(600, 120, 0.6, 0.5); break;
    case 'boom': env(0.01, 0.8, 0.8); noise(400, 40, 0.5, 0.8); tone('sine', 90, 30, 0.6); break;
    case 'shield': env(0.05, 0.6, 0.3); tone('sine', 300, 600, 0.6); tone('sine', 450, 900, 0.6); break;
    case 'level': env(0.02, 1.2, 0.35); [523, 659, 784, 1046].forEach((f, i) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t + i * 0.09); gg.gain.exponentialRampToValueAtTime(0.4 * vol, t + i * 0.09 + 0.02); gg.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.9); o.connect(gg); gg.connect(SND.master); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 1); }); break;
    case 'thunder': env(0.005, 2.2, 1); noise(1800, 60, 0.4, 2.2); break;
    case 'pick': env(0.01, 0.25, 0.3); tone('sine', 880, 1320, 0.2); break;
    case 'coin': env(0.005, 0.2, 0.25); tone('square', 1200, 1800, 0.12); break;
    case 'die': env(0.01, 0.5, 0.4); tone('triangle', 300, 70, 0.5); break;
    case 'fail': env(0.02, 0.9, 0.4); tone('sawtooth', 300, 80, 0.9); break;
  }
}
