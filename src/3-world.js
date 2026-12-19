// ===== Thế giới: địa hình, các vùng, cây cối, tông môn, đảo bay, linh mạch, linh thảo, rương báu =====
const HALF = 1200, N = 240, CELL = 10, WATER = 2;
const LAKE = { x: 330, z: 250, r: 150 };
const RIVER = [[880, -560], [720, -330], [540, -70], [420, 130], [350, 220]];
const PATHS = [[[0, 110], [0, 260], [30, 420], [0, 600], [0, 640]], [[0, -110], [-20, -300], [0, -520], [0, -570]], [[80, 0], [300, -40], [600, 0], [630, 0]], [[-80, 0], [-300, 30], [-600, 0], [-630, 0]], [[-60, -80], [-200, -210], [-318, -308]]];
// đất của các tông môn khác + trại tán tu (san phẳng, không mọc cây)
const SECT_BASES = [{ id: 'kh', x: 650, z: 0 }, { id: 'lx', x: 0, z: 660 }, { id: 'hl', x: -650, z: 0 }, { id: 'bu', x: 0, z: -590 }, { id: 'tt', x: -330, z: -320 }];
function nearBase(x, z, r) { for (const b of SECT_BASES) if (Math.hypot(x - b.x, z - b.z) < r) return b; return null; }
const BIOMES = [
  { id: 'e', name: 'Phong Diệp Cốc', a: 0, col: [0.55, 0.5, 0.22] },
  { id: 's', name: 'Trúc Lâm', a: Math.PI / 2, col: [0.3, 0.55, 0.24] },
  { id: 'w', name: 'Hắc Phong Lâm', a: Math.PI, col: [0.26, 0.33, 0.24] },
  { id: 'n', name: 'Tuyết Vực', a: -Math.PI / 2, col: [0.42, 0.5, 0.38] }
];
function distSeg(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
function distPoly(x, z, P) { let d = 1e9; for (let i = 0; i < P.length - 1; i++) d = Math.min(d, distSeg(x, z, P[i], P[i + 1])); return d; }
function pathDist(x, z) { let d = 1e9; for (const p of PATHS) d = Math.min(d, distPoly(x, z, p)); return d; }
// trọng số 4 vùng theo hướng; gần tông môn thì trung tính
function biomeW(x, z) {
  const th = Math.atan2(z, x) + fbm(x * 0.002, z * 0.002, 2) * 0.6, out = {}; let s = 0;
  for (const b of BIOMES) { const w = Math.pow(Math.max(0, Math.cos(th - b.a)), 3); out[b.id] = w; s += w; }
  const k = sstep(200, 480, Math.hypot(x, z)); for (const b of BIOMES) out[b.id] = out[b.id] / s * k;
  out.c = 1 - k; return out;
}
function mainBiome(x, z) { const w = biomeW(x, z); let best = 'c', bv = w.c; for (const b of BIOMES) if (w[b.id] > bv) { bv = w[b.id]; best = b.id; } return best; }
function hRaw(x, z) {
  let h = hBase(x, z);
  for (const B of SECT_BASES) { const d = Math.hypot(x - B.x, z - B.z); if (d > 100) continue; if (B.h0 == null) B.h0 = clamp(hBase(B.x, B.z), WATER + 8, 120); h = lerp(h, B.h0, 1 - sstep(48, 100, d)); }
  return h;
}
function hBase(x, z) {
  const r = Math.hypot(x, z), b = biomeW(x, z);
  let h = 12 + fbm(x * 0.0035, z * 0.0035, 4) * 30 + fbm(x * 0.013, z * 0.013, 3) * 6;
  const mt = sstep(170, 760, r), rg = ridge(x * 0.0024 + 11, z * 0.0024 - 7, 5);
  h += Math.pow(rg, 2.1) * 250 * mt * (0.55 + b.n * 0.95 + b.e * 0.35 + b.s * 0.15 + b.c * 0.4);
  h -= b.w * 10 * mt;
  h += Math.pow(sstep(940, 1190, r), 1.5) * 300;
  h = lerp(h, 16, 1 - sstep(110, 210, r));
  const pd = pathDist(x, z); if (pd < 14 && r > 100) h = lerp(h, Math.max(h * 0.85, Math.min(h, 60)), (1 - pd / 14) * 0.3);
  const ld = Math.hypot(x - LAKE.x, z - LAKE.z); h = lerp(h, -14, 1 - sstep(LAKE.r * 0.45, LAKE.r, ld));
  const rd = distPoly(x, z, RIVER); h = lerp(h, Math.min(h, -5), 1 - sstep(9, 30, rd));
  return h;
}
const H = new Float32Array((N + 1) * (N + 1));
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = hRaw(i * CELL - HALF, j * CELL - HALF);
function groundY(x, z) {
  const fx = (x + HALF) / CELL, fz = (z + HALF) / CELL, i = clamp(Math.floor(fx), 0, N - 1), j = clamp(Math.floor(fz), 0, N - 1);
  const u = clamp(fx - i, 0, 1), v = clamp(fz - j, 0, 1), W = N + 1;
  const h00 = H[j * W + i], h10 = H[j * W + i + 1], h01 = H[(j + 1) * W + i], h11 = H[(j + 1) * W + i + 1];
  return u > v ? h00 + (h10 - h00) * u + (h11 - h10) * v : h00 + (h01 - h00) * v + (h11 - h01) * u;
}
function groundN(x, z) { const e = 3, hx = groundY(x + e, z) - groundY(x - e, z), hz = groundY(x, z + e) - groundY(x, z - e); const l = Math.hypot(hx, 2 * e, hz); return [-hx / l, 2 * e / l, -hz / l]; }
const inWorld = (x, z) => Math.abs(x) < HALF - 20 && Math.abs(z) < HALF - 20;

// ----- va chạm: vòng tròn (cây, đá) + hộp (nhà) trong lưới ô -----
const COL = { g: new Map(), boxes: [] }, COLS = 16;
function colAdd(x, z, r) { const k = Math.floor(x / COLS) + ',' + Math.floor(z / COLS); let a = COL.g.get(k); if (!a) COL.g.set(k, a = []); a.push({ x, z, r }); }
function colBox(x0, z0, x1, z1, top) { COL.boxes.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), top: top || 1e9 }); }
function collide(o, rad, y) { // đẩy o.x/o.z ra khỏi vật cản
  const cx = Math.floor(o.x / COLS), cz = Math.floor(o.z / COLS);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = COL.g.get((cx + a) + ',' + (cz + b)); if (!L) continue;
    for (const c of L) { const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4) { o.x = c.x + dx / d * m; o.z = c.z + dz / d * m; } } }
  for (const B of COL.boxes) { if (y != null && y > B.top) continue;
    if (o.x > B.x0 - rad && o.x < B.x1 + rad && o.z > B.z0 - rad && o.z < B.z1 + rad) {
      const l = o.x - (B.x0 - rad), r = (B.x1 + rad) - o.x, t = o.z - (B.z0 - rad), bt = (B.z1 + rad) - o.z, m = Math.min(l, r, t, bt);
      if (m === l) o.x = B.x0 - rad; else if (m === r) o.x = B.x1 + rad; else if (m === t) o.z = B.z0 - rad; else o.z = B.z1 + rad; } }
}

// ----- màu đất -----
function terrainCol(x, z, h, ny) {
  const b = biomeW(x, z), n1 = fbm(x * 0.02, z * 0.02, 2) * 0.5 + 0.5, n2 = vnoise(x * 0.09, z * 0.09) * 0.5 + 0.5;
  let c = [0.34 + n1 * 0.06, 0.56 + n1 * 0.08, 0.24];
  for (const B of BIOMES) { const w = b[B.id]; c = [lerp(c[0], B.col[0] * (0.9 + n1 * 0.2), w), lerp(c[1], B.col[1] * (0.9 + n1 * 0.2), w), lerp(c[2], B.col[2], w)]; }
  if (b.e > 0.3) { c[0] = lerp(c[0], 0.62, n2 * 0.25 * b.e); c[1] = lerp(c[1], 0.38, n2 * 0.25 * b.e); }
  const pd = pathDist(x, z), r = Math.hypot(x, z);
  if (pd < 7 && r > 95) { const k = (1 - sstep(3, 7, pd)) * 0.85; c = [lerp(c[0], 0.55, k), lerp(c[1], 0.47, k), lerp(c[2], 0.33, k)]; }
  if (r < 52) { const k = 1 - sstep(44, 52, r); c = [lerp(c[0], 0.5, k), lerp(c[1], 0.48, k), lerp(c[2], 0.45, k)]; }
  const rock = 1 - sstep(0.62, 0.8, ny); c = [lerp(c[0], 0.44 + n2 * 0.06, rock), lerp(c[1], 0.42 + n2 * 0.05, rock), lerp(c[2], 0.4 + n2 * 0.05, rock)];
  const snowH = 175 - b.n * 80 + n1 * 20; const snow = sstep(snowH, snowH + 25, h) * (ny > 0.55 ? 1 : 0.4);
  c = [lerp(c[0], 0.93, snow), lerp(c[1], 0.95, snow), lerp(c[2], 0.98, snow)];
  const sand = 1 - sstep(WATER + 0.5, WATER + 3, h); c = [lerp(c[0], 0.74, sand), lerp(c[1], 0.68, sand), lerp(c[2], 0.5, sand)];
  if (h < WATER - 1) { const k = sstep(WATER - 1, -10, h); c = [lerp(c[0], 0.3, k), lerp(c[1], 0.34, k), lerp(c[2], 0.3, k)]; }
  return c;
}
function buildTerrain() {
  const W = N + 1, p = new Float32Array(W * W * 3), n = new Float32Array(W * W * 3), c = new Float32Array(W * W * 4), uv = new Float32Array(W * W * 2), idx = new Uint32Array(N * N * 6);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = i * CELL - HALF, z = j * CELL - HALF, h = H[k];
    const hl = H[j * W + Math.max(0, i - 1)], hr = H[j * W + Math.min(N, i + 1)], hd = H[Math.max(0, j - 1) * W + i], hu = H[Math.min(N, j + 1) * W + i];
    let nx = hl - hr, ny = 2 * CELL, nz = hd - hu; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    p.set([x, h, z], k * 3); n.set([nx, ny, nz], k * 3); const col = terrainCol(x, z, h, ny), bw = biomeW(x, z), n1 = fbm(x * 0.02, z * 0.02, 2) * 0.5 + 0.5, snowH = 175 - bw.n * 80 + n1 * 20;
    c.set([col[0], col[1], col[2], clamp(bw.w + bw.s * 0.6 + bw.e * 0.4, 0, 1)], k * 4);
    uv.set([1 - sstep(0.62, 0.8, ny), sstep(snowH, snowH + 25, h) * (ny > 0.55 ? 1 : 0.4)], k * 2);
  }
  let o = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * W + i, b = a + 1, d = a + W, cc = d + 1; idx[o++] = a; idx[o++] = cc; idx[o++] = b; idx[o++] = a; idx[o++] = d; idx[o++] = cc; }
  const m = mesh({ p: Array.from(p), n: Array.from(n), c: Array.from(c), uv: Array.from(uv), i: Array.from(idx) });
  gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, instMat(0, 0, 0, 0, 1, 1, 1, 1, 1, 0), gl.STATIC_DRAW); m.count = 1;
  // ảnh độ cao cho mặt nước (bờ nông, sóng bọt)
  const t = gl.createTexture(), d8 = new Uint8Array(W * W); for (let k = 0; k < W * W; k++) d8[k] = clamp((H[k] + 20) / 40 * 255, 0, 255);
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, W, W, 0, gl.RED, gl.UNSIGNED_BYTE, d8);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  WORLD.hTex = t;
  return m;
}

const WORLD = { statics: [], meshes: {}, lists: {}, herbs: [], chests: [], veins: [], pois: [], islands: [], lanterns: [], npcSpots: {} };
function scatterAdd(kind, x, y, z, yaw, s, tint, e, sy, pitch) {
  const L = WORLD.lists[kind] || (WORLD.lists[kind] = []); const t = tint || 1;
  L.push({ x, z, d: instMat(x, y, z, yaw, s, sy || s, t, t, t, e || 0, pitch) });
}
function scatterAddT(kind, x, y, z, yaw, s, t, e, pitch) { const L = WORLD.lists[kind] || (WORLD.lists[kind] = []); L.push({ x, z, d: instMat(x, y, z, yaw, s, s, t[0], t[1], t[2], e || 0, pitch) }); }
function okGround(x, z, minR) { if (!inWorld(x, z)) return false; const r = Math.hypot(x, z); if (r < (minR || 0) || nearBase(x, z, 60)) return false; return groundY(x, z) > WATER + 0.8; }
function buildScenery() {
  srand(2024);
  const step = 9;
  for (let gx = -HALF + 20; gx < HALF - 20; gx += step) for (let gz = -HALF + 20; gz < HALF - 20; gz += step) {
    const x = gx + srr(-4, 4), z = gz + srr(-4, 4), r = Math.hypot(x, z), u = rnd(), u2 = rnd(), u3 = rnd();
    if (r < 175 || nearBase(x, z, 72)) continue; const h = groundY(x, z); if (h < WATER + 1) continue;
    const ny = groundN(x, z)[1], bm = mainBiome(x, z), bw = biomeW(x, z), pd = pathDist(x, z);
    if (pd < 7) continue;
    const dens = fbm(x * 0.006 + 40, z * 0.006, 3) * 0.5 + 0.5 + (bm === 'w' ? 0.15 : bm === 's' ? 0.1 : 0);
    if (ny < 0.7) { if (u < 0.08) { const s = srr(1.5, 4.5); scatterAddT(pick2(['rock0', 'rock2', 'rock3']), x, h - 0.4 * s, z, u2 * TAU, s, [0.9, 0.9, 0.9]); colAdd(x, z, s); } continue; }
        if (u > dens * 0.42) { if (u3 < 0.05) scatterAddT(pick2(['shrub0', 'shrub1', 'shrub2']), x, h - 0.1, z, u2 * TAU, srr(0.7, 1.3), [1, 1, 1]); continue; }
    const snowy = h > 150 - bw.n * 70; if (h > 230) continue;
    const s = srr(0.8, 1.35), t = 0.88 + u * 0.24, yaw = u3 * TAU, k2 = rnd();
    let kind, tint = [t, t, t];
    if (bm === 'n' || snowy) { kind = pick2(['spruce0', 'spruce1', 'spruce2']); if (snowy) tint = [1.35 * t, 1.45 * t, 1.55 * t]; }
    else if (bm === 'e') { kind = u2 < 0.75 ? pick2(['oak0', 'oak1']) : 'spruce1'; if (u2 < 0.75) tint = [1.45 * t, 0.8 * t, 0.42 * t]; }
    else if (bm === 's') kind = u2 < 0.65 ? 'bamboo' : pick2(['oak0', 'oak1']);
    else if (bm === 'w') { kind = u2 < 0.7 ? pick2(['spruce0', 'spruce2']) : 'oak1'; tint = [0.62 * t, 0.55 * t, 0.78 * t]; }
    else kind = u2 < 0.45 ? pick2(['oak0', 'oak1']) : u2 < 0.8 ? pick2(['spruce0', 'spruce1', 'spruce2']) : pick2(['sakura0', 'sakura1']);
    scatterAddT(kind, x, h - 0.2, z, yaw, s, tint);
    colAdd(x, z, kind === 'bamboo' ? 1.2 : 0.7 * s);
    if (k2 < 0.35) { const a2 = rnd() * TAU, d2 = srr(3, 6), x2 = x + Math.cos(a2) * d2, z2 = z + Math.sin(a2) * d2; scatterAddT(pick2(['shrub0', 'shrub1', 'shrub2', 'fern0']), x2, groundY(x2, z2) - 0.1, z2, rnd() * TAU, srr(0.7, 1.3), tint); }
  }
  // cỏ, hoa, nấm (vẽ gần thôi)
  for (let gx = -HALF + 20; gx < HALF - 20; gx += 7) for (let gz = -HALF + 20; gz < HALF - 20; gz += 7) {
    const x = gx + srr(-3, 3), z = gz + srr(-3, 3), u = rnd(), u2 = rnd(); if (u > 0.2) continue;
    const r = Math.hypot(x, z); if (r < 56 || nearBase(x, z, 40)) continue; const h = groundY(x, z); if (h < WATER + 0.6 || h > 170) continue; if (groundN(x, z)[1] < 0.8) continue;
    const bm = mainBiome(x, z), kind = u2 < 0.55 ? pick2(['grass0', 'grass1', 'grass2']) : u2 < 0.75 ? pick2(['flower0', 'flower1']) : u2 < 0.88 ? 'fern0' : pick2(['mush0', 'mush1', 'mush2']);
    const tint = bm === 'e' ? [1.25, 0.95, 0.6] : bm === 'w' ? [0.75, 0.7, 0.85] : bm === 'n' ? [1.1, 1.15, 1.2] : [1, 1, 1];
    scatterAddT(kind, x, h - 0.05, z, rnd() * TAU, srr(0.8, 1.4), tint);
  }
  for (let t = 0; t < 900; t++) { const x = srr(-HALF + 30, HALF - 30), z = srr(-HALF + 30, HALF - 30); if (!okGround(x, z, 175)) continue; const s = srr(0.6, 3.2); scatterAddT(pick2(['rock0', 'rock1', 'rock2', 'rock3', 'rock4', 'rock5']), x, groundY(x, z) - 0.3 * s, z, rnd() * TAU, s, [1, 1, 1]); colAdd(x, z, s * 0.9); }
  // hoa anh đào quanh tông môn
  for (let k = 0; k < 40; k++) { const a = rnd() * TAU, r = srr(120, 175), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 14 && z > 0) continue; scatterAddT(pick2(['sakura0', 'sakura1']), x, groundY(x, z) - 0.2, z, rnd() * TAU, srr(0.9, 1.3), [1, 1, 1]); colAdd(x, z, 0.6); }
  // đảo bay
  const isl = [[0.6, 330, 150], [1.9, 420, 175], [3.2, 300, 140], [4.3, 520, 200], [5.4, 380, 165], [2.6, 640, 230], [-0.4, 600, 215]];
  isl.forEach(([a, r, hh], i) => { const x = Math.cos(a) * r, z = Math.sin(a) * r, y = Math.max(groundY(x, z), WATER) + hh, s = srr(0.8, 1.4); WORLD.islands.push({ x, y, z, s, i });
    scatterAddT('rock1', x, y + 0.5, z, rnd() * TAU, 14 * s, [0.95, 0.92, 0.9], 0, Math.PI);
    for (let k = 0; k < 6; k++) { const aa = rnd() * TAU, rr2 = rnd() * 8 * s; scatterAddT(k < 2 ? 'sakura0' : k < 4 ? 'spruce2' : 'shrub0', x + Math.cos(aa) * rr2, y + 0.2, z + Math.sin(aa) * rr2, rnd() * TAU, srr(0.7, 1.0), [1, 1, 1]); } });
  // linh mạch (ngồi thiền ở đây tu luyện nhanh gấp 4)
  const veinAt = [[260, -180], [-320, 260], [520, 420], [-560, -380], [700, -120], [-150, 700], [180, -720], [-820, 120], [880, 520], [-700, -760], [40, 1000], [-1000, -300]];
  for (const [vx, vz] of veinAt) { let x = vx, z = vz; for (let t = 0; t < 30 && !okGround(x, z); t++) { x = vx + srr(-60, 60); z = vz + srr(-60, 60); }
    const y = groundY(x, z); WORLD.veins.push({ x, y, z }); scatterAddT('crystal', x, y - 0.2, z, rnd() * TAU, 1.6, [0.5, 1.1, 1.3], 0.7);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, cx = x + Math.cos(a) * 6, cz = z + Math.sin(a) * 6; scatterAddT('crystal', cx, groundY(cx, cz) - 0.2, cz, rnd() * TAU, srr(0.5, 0.8), [0.5, 1.1, 1.3], 0.7); } colAdd(x, z, 2.2); }
  // linh thảo
  const herbKinds = { c: ['linhchi', 'nhansam'], e: ['hoalien', 'linhchi'], s: ['nhansam', 'trucdiep'], w: ['huyetsam', 'linhchi', 'amhuong'], n: ['tuyetlien', 'nhansam', 'thienlong'] };
  for (let k = 0, t = 0; k < 170 && t < 4000; t++) { const x = srr(-HALF + 60, HALF - 60), z = srr(-HALF + 60, HALF - 60); if (!okGround(x, z, 160)) continue; if (groundN(x, z)[1] < 0.75) continue;
    const r = Math.hypot(x, z); WORLD.herbs.push({ x, z, y: groundY(x, z), kind: pick2(herbKinds[mainBiome(x, z)]), lv: zoneLv(x, z), t: 0 }); k++; }
  // rương báu ở nơi khó tới: đỉnh cao, góc khuất
  const cand = []; for (let t = 0; t < 5000; t++) { const x = srr(-HALF + 80, HALF - 80), z = srr(-HALF + 80, HALF - 80); if (!okGround(x, z, 220)) continue; cand.push({ x, z, h: groundY(x, z) }); }
  const sectors = 24; for (let s = 0; s < sectors; s++) { let best = null; for (const c of cand) { const a = (Math.atan2(c.z, c.x) + Math.PI) / TAU * sectors | 0; if (a !== s) continue; const sc = c.h + (s % 2 ? Math.hypot(c.x, c.z) * 0.08 : -c.h * 0.6 + rndH(c.x, c.z) * 80); if (!best || sc > best.sc) best = { x: c.x, z: c.z, sc }; } if (best) WORLD.chests.push({ x: best.x, z: best.z, y: groundY(best.x, best.z), lv: zoneLv(best.x, best.z), open: false }); }
  // địa danh
  let peak = { h: -1 }; for (let t = 0; t < 4000; t++) { const x = srr(-1000, 1000), z = srr(-1000, 1000); const h = groundY(x, z); if (h > peak.h && Math.hypot(x, z) < 1000) peak = { x, z, h }; }
  WORLD.pois = [
    { n: 'Linh Sơn Tông', x: 0, z: 0, r: 160 }, { n: 'Bích Thủy Hồ', x: LAKE.x, z: LAKE.z, r: 190 },
    { n: 'Phong Diệp Cốc', x: 620, z: 10, r: 230 }, { n: 'Trúc Lâm', x: 0, z: 620, r: 230 }, { n: 'Hắc Phong Lâm', x: -620, z: 0, r: 230 }, { n: 'Tuyết Vực', x: 0, z: -640, r: 230 },
    { n: 'Vọng Nguyệt Phong', x: peak.x, z: peak.z, r: 90 }, { n: 'Ngân Hà Khê', x: RIVER[2][0], z: RIVER[2][1], r: 120 }
  ];
}
function pick2(a) { return a[rnd() * a.length | 0]; }
function rndH(x, z) { return hash2(x | 0, z | 0); }
// cấp quái/đồ theo khoảng cách tới tông môn
function zoneLv(x, z) { const r = Math.hypot(x, z); return clamp(Math.floor((r - 150) / 36 + fbm(x * 0.004, z * 0.004, 2) * 2), 0, 34); }

// ----- tông môn Linh Sơn: tháp chính, cổng, hai lầu nhỏ, đèn đá -----
function buildSect() {
  const y0 = 16, hz = -62;
  scatterAddT('pagoda', 0, y0 - 0.3, hz, 0, 1.25, [1, 1, 1]);
  scatterAddT('pagoda', -62, y0 - 0.3, 6, Math.PI / 2, 0.75, [1, 1, 1]); scatterAddT('pagoda', 62, y0 - 0.3, 6, -Math.PI / 2, 0.75, [1, 1, 1]);
  scatterAddT('gate', 0, y0 - 0.2, 108, 0, 1.15, [1, 1, 1]); scatterAddT('gate', 0, y0 - 0.2, 48, 0, 0.8, [1, 1, 1]);
  for (let z = 56; z < 104; z += 12) for (const sx of [-6, 6]) WORLD.lanterns.push([sx, y0, z]);
  for (let a = 0; a < 8; a++) WORLD.lanterns.push([Math.cos(a / 8 * TAU + 0.39) * 40, y0, Math.sin(a / 8 * TAU + 0.39) * 40]);
  for (const [x, y, z] of WORLD.lanterns) { scatterAddT('lantern', x, y, z, 0, 1, [1, 1, 1], 0.12); colAdd(x, z, 0.6); }
  for (let a = 0; a < TAU; a += TAU / 36) { const x = Math.cos(a) * 96, z = Math.sin(a) * 96; if (Math.abs(x) < 16 && z > 0) continue; scatterAddT(pick2(['shrub1', 'shrub2']), x, groundY(x, z) - 0.1, z, a, 1.6, [1, 1, 1]); colAdd(x, z, 1.4); }
  const pr = (MODELS.pagoda ? MODELS.pagoda.r : 8);
  colAdd(0, hz, pr * 1.25 * 0.8); colAdd(-62, 6, pr * 0.75 * 0.8); colAdd(62, 6, pr * 0.75 * 0.8);
  for (const sx of [-1, 1]) { colAdd(sx * 5.5 * 1.15, 108, 1.0); colAdd(sx * 5.5 * 0.8, 48, 0.8); }
  WORLD.npcSpots = { elder: { x: 0, z: hz + 16, a: 0 }, alch: { x: -50, z: 10, a: Math.PI / 2 }, lib: { x: 50, z: 10, a: -Math.PI / 2 } };
}
function worldInit() {
  const M = WORLD.meshes;
  M.terrain = buildTerrain();
  buildScenery(); buildSect(); if (typeof buildRivals === 'function') buildRivals();
  for (const [k, L] of Object.entries(WORLD.lists)) { const m = modelLoad(k); if (!m) { console.warn('thiếu mô hình', k); continue; } meshSetStatic(m, L); WORLD.statics.push(m); m.small = /^(grass|flower|fern|mush)/.test(k); m.sway = /^(oak|sakura|spruce|bamboo|shrub|grass|flower|fern)/.test(k) ? 1 : 0; }
  // mặt nước
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  const S = HALF; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-S, WATER, -S, -S, WATER, S, S, WATER, S, -S, WATER, -S, S, WATER, S, S, WATER, -S]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); WORLD.water = vao;
}
