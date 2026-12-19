#!/usr/bin/env python3
"""Biến các mô hình miễn phí (.glb tải từ Sketchfab, ở assets/sf/<uid>/m.glb) thành src/5-models.js.

  python3 -I tools/make-models.py

Mỗi mẫu trong CFG:
  kind 'anim'  : có hoạt cảnh (xương hoặc khối con chuyển động). Giữ khung xương rút gọn + các clip lấy mẫu 15 hình/giây.
  kind 'static': mô hình đứng yên (cây, đá, chùa). Gộp hết các khối, đặt chân ở y=0, giữa ở x=z=0.
Đỉnh: vị trí, pháp tuyến, uv, màu (màu vật liệu x màu đỉnh), xương + trọng số (mẫu 'anim').
Ảnh texture thu nhỏ (JPEG, PNG nếu có trong suốt) và nhúng base64.
Không sửa tay file sinh ra.
"""
import json, struct, sys, os, re, io, base64, math
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SF = os.path.join(ROOT, 'assets', 'sf')
NAT = '26f3a37829f74e4a964e35aa4a2d1195'
FPS = 15

CFG = [
  # ---- nhân vật, yêu thú (có hoạt cảnh) ----
  dict(name='hero', uid='e49c999cc7ce4668a7fdeff328ad0b93', kind='anim', h=1.85, tex=512, drop=r'Hand(Thumb|Index|Middle|Ring|Pinky)|_end_|HeadTop|Toe_End',
       clips={'idle': r'\|Idle$', 'run': r'\|Run$', 'walk': r'\|Walk$', 'attack': r'\|Attack$'},
       credit='Animated Stylized Character - Rogue Warrior — Karthiknaidu97 (CC BY 4.0)'),
  dict(name='tho', uid='7ee252b816f54bd1bfd0ab11f5ab60c0', kind='anim', h=0.75, tex=64, clips={'idle': 'idle', 'walk': 'walk', 'look': 'lookaround', 'eat': 'eat', 'death': 'death'}, credit='Animated Holland Lop | Blockbench — samirdevuz (CC BY 4.0)'),
  dict(name='huou', uid='87f34d47561448429c5dbc5ce5e09cbe', kind='anim', h=2.2, tex=64, clips={'idle': '^idle$', 'walk': 'walk', 'run': 'running', 'attack': 'attack', 'death': 'death', 'warn': 'warning'}, credit='Animated Deer | Blockbench — samirdevuz (CC BY 4.0)'),
  dict(name='soi', uid='c1a03510732d4f7dbecaa43bf361e72b', kind='anim', h=1.3, tex=64, clips=None, credit='Animated Evilwolf | Blockbench — samirdevuz (CC BY 4.0)'),
  dict(name='heo', uid='bc5bb0eeebc846c4aaea6f8421a13be9', kind='anim', h=1.2, tex=64, clips=None, credit='Animated Boar | Blockbench — samirdevuz (CC BY 4.0)'),
  dict(name='bangho', uid='74666d7e5f0644dd929264e4d2a70227', kind='anim', h=1.0, tex=256, clips={'idle': 'idle', 'walk': 'walkReg', 'run': '^run$', 'sit': 'sits', 'jump': 'jumpHor'}, credit='fox-ish - arctic - animated — nolanfa (CC BY 4.0)'),
  dict(name='lambao', uid='59a67c581a11429581036740b44f6e02', kind='anim', h=1.2, tex=256, clips={'idle': 'idle', 'walk': 'walk regular', 'run': '^run$', 'sit': 'sits', 'jump': 'jump regular'}, credit='Panther - blue - animated — nolanfa (CC BY 4.0)'),
  dict(name='tuyetbao', uid='bd4f79d7e18f42588a4f048a0bc03fc0', kind='anim', h=1.2, tex=256, clips={'idle': 'idle', 'walk': 'walk regular', 'run': '^run$', 'sit': 'sits', 'jump': 'jump regular'}, credit='panther - black and white - animated — nolanfa (CC BY 4.0)'),
  dict(name='hoaho', uid='832a54d3ba134e1ca2d60d035a06b3e7', kind='anim', h=1.6, tex=64, clips={'idle': 'idle', 'walk': 'walk', 'attack': 'attack', 'death': 'death', 'hurt': 'hurt', 'run': 'dash'}, credit='tiger monster - animated — nolanfa (CC BY 4.0)'),
  dict(name='langvuong', uid='043c1c55d5c046749bee1c9173ad61ef', kind='anim', h=3.2, tex=256, clips={'idle': '^idle$', 'walk': '^walk$', 'run': '^run$', 'roar': '^roar$', 'jump': '^jump$'}, credit='Whulvk Werewolf Lycan - Blockbench — drageondb (CC BY 4.0)'),
  dict(name='rong', uid='021865367838492a9839c64c6f3cb984', kind='anim', h=3.0, tex=256, clips={'idle': '^idle$', 'walk': '^walk$', 'run': '^run$', 'fly': 'walkonair', 'hover': 'stayonair', 'fire': '^breathfire$', 'fall': '^fall$'}, credit='Leathern Drake - Blockbench — drageondb (CC BY 4.0)'),
  dict(name='gau', uid='ee35b05e40ac463da7c8ae92f701cf78', kind='anim', h=2.2, tex=512, clips={'idle': 'idle', 'walk': 'walk'}, credit='Armoured Spirit Bear — borisvdb (CC BY 4.0)'),
  dict(name='cachep', uid='62ea29193ca14f7fb65c5876bfc2ea66', kind='anim', h=0.9, tex=128, clips={'swim': 'Fish_Swim', 'jump': 'Fish_Jumping'}, credit='Free Low Poly Cartoon Koi Fish — MarkoJantti (CC BY 4.0)'),
  # ---- cây cỏ, đá (Low Poly Nature Pack — Mister-Cheese, CC BY 4.0) ----
  *[dict(name=f'oak{i}', uid=NAT, kind='static', node=f'tree_oak_{n:02d}_', h=9) for i, n in enumerate([1, 9])],
  *[dict(name=f'sakura{i}', uid=NAT, kind='static', node=f'tree_sakura_{n:02d}_', h=7.5) for i, n in enumerate([1, 12])],
  *[dict(name=f'spruce{i}', uid=NAT, kind='static', node=f'tree_spruce_{n:02d}_', h=12) for i, n in enumerate([1, 20, 33])],
  *[dict(name=f'rock{i}', uid=NAT, kind='static', node=f'rock_{k}_{n:02d}_', h=1.6) for i, (k, n) in enumerate([('granite', 1), ('granite', 7), ('slate', 3), ('slate', 12), ('river', 2), ('sandstone', 5)])],
  *[dict(name=f'shrub{i}', uid=NAT, kind='static', node=f'shrub_{k}_{n:02d}_', h=1.4) for i, (k, n) in enumerate([('azalea', 1), ('boxwood', 2), ('juniper', 3)])],
  *[dict(name=f'grass{i}', uid=NAT, kind='static', node=f'grass_{k}_{n:02d}_', h=0.7) for i, (k, n) in enumerate([('meadow', 1), ('meadow', 4), ('dry', 2), ('reed', 3)])],
  *[dict(name=f'flower{i}', uid=NAT, kind='static', node=f'flower_{k}_{n:02d}_', h=0.55) for i, (k, n) in enumerate([('daisy', 1), ('tulip', 3)])],
  *[dict(name=f'fern{i}', uid=NAT, kind='static', node=f'foliage_fern_{n:02d}_', h=0.9) for i, n in enumerate([1, 5])],
  *[dict(name=f'mush{i}', uid=NAT, kind='static', node=f'mushroom_{k}_{n:02d}_', h=0.45) for i, (k, n) in enumerate([('fly_agaric', 1), ('forest', 2), ('lavender', 3)])],
  dict(name='bamboo', uid='d0d5eb345ff7420bb7f5c5239fcec637', kind='static', h=9, tex=256, credit='Bamboo Bush — sujirour (CC BY 4.0)'),
  # ---- kiến trúc ----
  dict(name='gate', uid='055535f0f5244ae5bc12971cc75d1ad1', kind='static', h=11, credit='Stylized Red Temple Gate — varunpatel899 (CC BY 4.0)'),
  dict(name='pagoda', uid='475f79eccf254927aae096719432902a', kind='static', h=20, credit='Stylized Japanese Pagoda Temple — varunpatel899 (CC BY 4.0)'),
  dict(name='lantern', uid='1c4d1c9fe41246afb374031b300b17f5', kind='static', h=2.2, tex=128, credit='Low-Poly Japanese Lantern — duncansoneill (CC BY 4.0)'),
  dict(name='chest', uid='ca63751326084866b8df9a6b4c196b3d', kind='static', h=1.0, tex=128, credit='Low poly treasure chest — cattleya (CC BY 4.0)'),
  dict(name='crystal', uid='6747200d4b844367a04a75b5c5665775', kind='static', h=3.0, tex=128, credit='Low Poly Purple Crystal Cluster — shinypeach69 (CC BY 4.0)'),
  dict(name='sword', uid='d21a8c50aed94dbab18f104ecdd6e5e2', kind='static', h=1.2, tex=256, credit='Chinese Sword — svein (CC BY 4.0)'),
]
NAT_CREDIT = 'Low Poly Nature Pack | 1,000+ Game Assets — Mister-Cheese (CC BY 4.0)'

# ---------------- đọc GLB ----------------
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class GLB:
    def __init__(s, path):
        f = open(path, 'rb').read(); l = struct.unpack('<I', f[12:16])[0]
        s.j = json.loads(f[20:20 + l]); o = 20 + l; bl = struct.unpack('<I', f[o:o + 4])[0]; s.bin = f[o + 8:o + 8 + bl]
        s.par = {}
        for i, n in enumerate(s.j['nodes']):
            for c in n.get('children', []): s.par[c] = i
        s.local = [s.trs(n) for n in s.j['nodes']]
        s.G = [None] * len(s.j['nodes'])
        for i in range(len(s.j['nodes'])): s.glob(i)
    def acc(s, i):
        a = s.j['accessors'][i]; dt = CT[a['componentType']]; nc = NC[a['type']]; n = a['count']
        if 'bufferView' not in a: return np.zeros((n, nc), np.float32)
        bv = s.j['bufferViews'][a['bufferView']]; off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        isz = np.dtype(dt).itemsize; stride = bv.get('byteStride', isz * nc)
        raw = np.frombuffer(s.bin, np.uint8, count=stride * (n - 1) + isz * nc, offset=off)
        if stride == isz * nc: out = raw.view(dt).reshape(n, nc)
        else: out = np.stack([raw[k * stride:k * stride + isz * nc].view(dt) for k in range(n)])
        out = out.astype(np.float32) if dt != np.float32 else out.copy()
        if a.get('normalized') and dt != np.float32: out /= float(np.iinfo(dt).max)
        return out
    def img(s, i):
        im = s.j['images'][i]; bv = s.j['bufferViews'][im['bufferView']]
        return Image.open(io.BytesIO(s.bin[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]))
    @staticmethod
    def trs(n):
        if 'matrix' in n: return np.array(n['matrix'], np.float64).reshape(4, 4).T
        return mtrs(n.get('translation', [0, 0, 0]), n.get('rotation', [0, 0, 0, 1]), n.get('scale', [1, 1, 1]))
    def glob(s, i):
        if s.G[i] is None: p = s.par.get(i); s.G[i] = s.local[i] if p is None else s.glob(p) @ s.local[i]
        return s.G[i]
    def ancestors(s, i):
        out = []
        while i in s.par: i = s.par[i]; out.append(i)
        return out

def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def mtrs(t, q, sc):
    M = np.eye(4); M[:3, :3] = qmat(q) * np.array(sc); M[:3, 3] = t; return M
def slerp(a, b, t):
    d = float(np.dot(a, b))
    if d < 0: b = -b; d = -d
    if d > 0.9995: r = a + (b - a) * t; return r / np.linalg.norm(r)
    th = math.acos(d); return (math.sin((1 - t) * th) * a + math.sin(t * th) * b) / math.sin(th)

def sample(g, smp, t, path):
    tm = g.acc(smp['input'])[:, 0]; v = g.acc(smp['output']); interp = smp.get('interpolation', 'LINEAR')
    if interp == 'CUBICSPLINE': v = v.reshape(len(tm), 3, -1)[:, 1, :]
    if t <= tm[0]: return v[0]
    if t >= tm[-1]: return v[-1]
    k = int(np.searchsorted(tm, t)) - 1; k = max(0, min(k, len(tm) - 2)); u = (t - tm[k]) / max(1e-9, tm[k + 1] - tm[k])
    if interp == 'STEP': return v[k]
    if path == 'rotation': return slerp(v[k] / np.linalg.norm(v[k]), v[k + 1] / np.linalg.norm(v[k + 1]), u)
    return v[k] + (v[k + 1] - v[k]) * u

# ---------------- texture ----------------
TEX = []; TEXKEY = {}
def tex_of(g, uid, mat, maxs):
    pb = mat.get('pbrMetallicRoughness', {}); ti = pb.get('baseColorTexture')
    if not ti: return -1
    src = g.j['textures'][ti['index']].get('source')
    if src is None: return -1
    key = (uid, src, maxs)
    if key in TEXKEY: return TEXKEY[key]
    im = g.img(src); alpha = im.mode in ('RGBA', 'LA', 'P') and im.convert('RGBA').getextrema()[3][0] < 250
    im = im.convert('RGBA' if alpha else 'RGB'); pix = max(im.size) <= 64
    if max(im.size) > maxs: im.thumbnail((maxs, maxs), Image.LANCZOS)
    b = io.BytesIO()
    if alpha or pix: im.save(b, 'PNG', optimize=True); mime = 'png'
    else: im.save(b, 'JPEG', quality=82, optimize=True); mime = 'jpeg'
    TEX.append({'d': 'data:image/%s;base64,' % mime + base64.b64encode(b.getvalue()).decode(), 'pix': pix, 'a': alpha})
    TEXKEY[key] = len(TEX) - 1; return TEXKEY[key]

def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()

def collect_meshes(g, roots):
    """mọi nút có lưới bên dưới các gốc (hoặc cả cảnh)"""
    out = []; stack = list(roots)
    while stack:
        n = stack.pop(); nd = g.j['nodes'][n]
        if 'mesh' in nd: out.append(n)
        stack += nd.get('children', [])
    return out

def build(c):
    g = GLB(os.path.join(SF, c['uid'], 'm.glb')); J = g.j
    if c.get('node'):
        roots = [i for i, n in enumerate(J['nodes']) if (n.get('name') or '').startswith(c['node'])]
        roots = [r for r in roots if not any(a in roots for a in g.ancestors(r))][:1]
        if not roots: raise SystemExit('không thấy nút ' + c['node'])
    else: roots = J['scenes'][J.get('scene', 0)]['nodes']
    mnodes = collect_meshes(g, roots)
    anim = c['kind'] == 'anim'
    # ---- chọn clip ----
    clips = []
    if anim:
        A = J.get('animations', [])
        if c.get('clips'):
            for k, pat in c['clips'].items():
                m = [a for a in A if re.search(pat, a.get('name', ''))]
                if m: clips.append((k, m[0]))
        else:
            for a in A: clips.append((re.sub(r'.*\|', '', a.get('name', 'clip')).lower(), a))
    # ---- khung xương rút gọn ----
    drop = re.compile(c['drop']) if c.get('drop') else None
    animated = set()
    for _, a in clips:
        for ch in a['channels']:
            if 'node' in ch['target']: animated.add(ch['target']['node'])
    skinj = set()
    for n in mnodes:
        if 'skin' in J['nodes'][n]: skinj |= set(J['skins'][J['nodes'][n]['skin']]['joints'])
    keep = sorted(n for n in (animated | skinj) if not (drop and drop.search(J['nodes'][n].get('name') or '')))
    if anim:   # bỏ các nút không lưới/không xương chỉ chuyển động mà không ảnh hưởng gì: giữ hết cho đơn giản
        pass
    kset = set(keep)
    def kept_anc(n, self_ok=True):
        if self_ok and n in kset: return n
        for a in g.ancestors(n):
            if a in kset: return a
        return -1
    # sắp xếp xương: cha trước con
    order = []; seen = set()
    def add(n):
        if n in seen or n < 0: return
        p = kept_anc(n, False); add(p); seen.add(n); order.append(n)
    for n in keep: add(n)
    jidx = {n: i + 1 for i, n in enumerate(order)}   # 0 = gốc ảo
    # tư thế bọc da (bind) của từng xương: B = nghịch đảo IBM; xương không có IBM dùng tư thế nghỉ
    IBMg = {}
    for n in mnodes:
        nd = J['nodes'][n]
        if 'skin' in nd and anim:
            sk = J['skins'][nd['skin']]
            if 'inverseBindMatrices' in sk:
                ib = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
                for k, jn in enumerate(sk['joints']): IBMg.setdefault(jn, ib[k])
    def Bk(k): return np.linalg.inv(IBMg[k]) if k in IBMg else g.G[k]
    def Tk(k): return Bk(k) @ np.linalg.inv(g.G[k]) if k >= 0 else np.eye(4)
    # ---- đỉnh ----
    P = []; PR = []; Nn = []; UV = []; COL = []; JO = []; WE = []; parts = {}
    base = 0
    for n in mnodes:
        nd = J['nodes'][n]; mesh = J['meshes'][nd['mesh']]; skin = J['skins'][nd['skin']] if 'skin' in nd and anim else None
        if skin:
            ibm = g.acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1) if 'inverseBindMatrices' in skin else np.tile(np.eye(4), (len(skin['joints']), 1, 1))
            SM = np.array([Tk(kept_anc(jn)) @ g.G[jn] @ ibm[k] for k, jn in enumerate(skin['joints'])]); SMr = np.array([g.G[jn] @ ibm[k] for k, jn in enumerate(skin['joints'])])
        for pr in mesh['primitives']:
            if pr.get('mode', 4) != 4: continue
            at = pr['attributes']; pos = g.acc(at['POSITION']); nv = len(pos)
            nor = g.acc(at['NORMAL']) if 'NORMAL' in at else None
            uv = g.acc(at['TEXCOORD_0']) if 'TEXCOORD_0' in at else np.zeros((nv, 2), np.float32)
            vc = g.acc(at['COLOR_0'])[:, :4] if 'COLOR_0' in at else None
            if vc is not None and vc.shape[1] == 3: vc = np.hstack([vc, np.ones((nv, 1), np.float32)])
            idx = g.acc(pr['indices'])[:, 0].astype(np.int64) if 'indices' in pr else np.arange(nv)
            if nor is None:
                nor = np.zeros((nv, 3)); tri = idx.reshape(-1, 3); fn = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]])
                for k in range(3): np.add.at(nor, tri[:, k], fn)
                nor /= np.maximum(1e-9, np.linalg.norm(nor, axis=1, keepdims=True))
            ph = np.hstack([pos, np.ones((nv, 1))])
            jo = np.zeros((nv, 4), np.int32); we = np.zeros((nv, 4), np.float32); we[:, 0] = 1
            if skin and 'JOINTS_0' in at:
                sj = g.acc(at['JOINTS_0']).astype(np.int64); sw = g.acc(at['WEIGHTS_0'])
                sw = sw / np.maximum(1e-9, sw.sum(1, keepdims=True))
                Mv = np.einsum('vk,vkij->vij', sw, SM[sj])         # ma trận trộn theo trọng số
                wp = np.einsum('vij,vj->vi', Mv, ph)[:, :3]; wpr = np.einsum('vij,vj->vi', np.einsum('vk,vkij->vij', sw, SMr[sj]), ph)[:, :3]
                wn = np.einsum('vij,vj->vi', Mv[:, :3, :3], nor)
                for v in range(nv):
                    acc = {}
                    for k in range(4):
                        if sw[v, k] <= 0: continue
                        kj = jidx.get(kept_anc(skin['joints'][sj[v, k]]), 0); acc[kj] = acc.get(kj, 0) + sw[v, k]
                    it = sorted(acc.items(), key=lambda x: -x[1])[:4]; s = sum(w for _, w in it)
                    for k, (jj, ww) in enumerate(it): jo[v, k] = jj; we[v, k] = ww / s
            else:
                M = (Tk(kept_anc(n)) if anim else np.eye(4)) @ g.G[n]; wp = (ph @ M.T)[:, :3]; wpr = (ph @ g.G[n].T)[:, :3]; Ninv = np.linalg.inv(M[:3, :3]).T; wn = nor @ Ninv.T
                jo[:, 0] = jidx.get(kept_anc(n), 0) if anim else 0
            wn /= np.maximum(1e-9, np.linalg.norm(wn, axis=1, keepdims=True))
            mi = pr.get('material', -1); mat = J['materials'][mi] if mi >= 0 else {}
            pb = mat.get('pbrMetallicRoughness', {}); bc = np.array(pb.get('baseColorFactor', [1, 1, 1, 1]), np.float32)
            em = mat.get('emissiveFactor', [0, 0, 0])
            col = np.tile(bc, (nv, 1)) * (vc if vc is not None else 1)
            ti = tex_of(g, c['uid'], mat, c.get('tex', 256)) if mat else -1
            key = (ti, mat.get('alphaMode', 'OPAQUE'), bool(mat.get('doubleSided')))
            parts.setdefault(key, []).append(idx + base)
            P.append(wp); PR.append(wpr); Nn.append(wn); UV.append(uv); COL.append(col); JO.append(jo); WE.append(we); base += nv
    P = np.vstack(P); Nn = np.vstack(Nn); UV = np.vstack(UV); COL = np.vstack(COL); JO = np.vstack(JO); WE = np.vstack(WE)
    # ---- chuẩn hóa: chân ở y=0, giữa x=z=0, cao h ----
    used = np.unique(np.concatenate([np.concatenate(v) for v in parts.values()]))
    PR = np.vstack(PR); mn = PR[used].min(0); mx = PR[used].max(0); s = c['h'] / max(1e-6, mx[1] - mn[1])
    M0 = np.eye(4); M0[:3, :3] *= s; M0[:3, 3] = -np.array([(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]) * s
    P = (np.hstack([P, np.ones((len(P), 1))]) @ M0.T)[:, :3]
    # gộp đỉnh trùng, nén: vị trí uint16 trong hộp bao, pháp tuyến int8, màu uint8, uv float16
    lo = P.min(0); hi = P.max(0); span = np.maximum(hi - lo, 1e-6)
    Q = np.round((P - lo) / span * 65535).astype(np.uint16)
    NQ = np.clip(np.round(Nn * 127), -127, 127).astype(np.int8); CQ = np.clip(np.round(COL * 255), 0, 255).astype(np.uint8)
    hasuv = any(k[0] >= 0 for k in parts); UQ = UV.astype(np.float16)
    rows = np.hstack([Q.view(np.uint8).reshape(len(P), -1), NQ.view(np.uint8), CQ, UQ.view(np.uint8).reshape(len(P), -1) if hasuv else np.zeros((len(P), 0), np.uint8), JO.astype(np.uint8), np.clip(np.round(WE * 255), 0, 255).astype(np.uint8)])
    _, first, inv = np.unique(rows, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    Q, NQ, CQ, UQ, JO, WE = Q[first], NQ[first], CQ[first], UQ[first], JO[first], WE[first]
    parts = {k: [inv[np.concatenate(v)]] for k, v in parts.items()}; P = P[first]
    out = {'h': c['h'], 'r': float(max(mx[0] - mn[0], mx[2] - mn[2]) * s / 2), 'lo': [float(x) for x in lo], 'sp': [float(x) for x in span],
           'v': b64(Q), 'n': b64(NQ), 'c': b64(CQ), 'nv': len(P)}
    if hasuv: out['uv'] = b64(UQ)
    big = len(P) > 65535
    out['parts'] = [{'t': k[0], 'a': k[1], 'ds': k[2], 'i': b64(np.concatenate(v).astype(np.uint32 if big else np.uint16)), 'ni': int(sum(len(x) for x in v))} for k, v in parts.items()]
    out['big'] = big
    if anim:
        out['j'] = b64(JO.astype(np.uint8)); out['w'] = b64(np.clip(np.round(WE * 255), 0, 255).astype(np.uint8))
        # xương: cha, ma trận "pre" (từ cha giữ lại tới cha thật), TRS nghỉ
        bones = []
        for n in order:
            p = kept_anc(n, False); tp = g.par.get(n)
            Gp = M0 @ g.G[p] if p >= 0 else np.eye(4)
            Gtp = M0 @ (g.G[tp] if tp is not None else np.eye(4))
            pre = np.linalg.inv(Gp) @ Gtp
            nd = J['nodes'][n]
            bones.append({'p': jidx.get(p, 0), 'pre': [round(float(x), 6) for x in pre[:3].reshape(-1)], 'ib': [round(float(x), 6) for x in np.linalg.inv(M0 @ Bk(n))[:3].reshape(-1)], 'name': nd.get('name', '')})
        out['bones'] = bones
        out['clips'] = {}
        for k, a in clips:
            ch = {}
            for cc in a['channels']:
                if cc['target'].get('node') in jidx: ch[(cc['target']['node'], cc['target']['path'])] = a['samplers'][cc['sampler']]
            dur = max([float(g.acc(sm['input'])[-1, 0]) for sm in a['samplers']] + [0.05])
            nf = max(2, int(round(dur * FPS)) + 1); data = np.zeros((nf, len(order), 10), np.float32)
            for f in range(nf):
                t = min(dur, f / FPS)
                for bi, n in enumerate(order):
                    nd = J['nodes'][n]
                    if 'matrix' in nd:
                        M = g.local[n]; tt = M[:3, 3]; sc = np.linalg.norm(M[:3, :3], axis=0); R = M[:3, :3] / sc
                        qw = math.sqrt(max(0, 1 + R[0, 0] + R[1, 1] + R[2, 2])) / 2; q = [(R[2, 1] - R[1, 2]) / (4 * qw), (R[0, 2] - R[2, 0]) / (4 * qw), (R[1, 0] - R[0, 1]) / (4 * qw), qw]
                    else: tt = nd.get('translation', [0, 0, 0]); q = nd.get('rotation', [0, 0, 0, 1]); sc = nd.get('scale', [1, 1, 1])
                    if (n, 'translation') in ch: tt = sample(g, ch[(n, 'translation')], t, 'translation')
                    if (n, 'rotation') in ch: q = sample(g, ch[(n, 'rotation')], t, 'rotation')
                    if (n, 'scale') in ch: sc = sample(g, ch[(n, 'scale')], t, 'scale')
                    data[f, bi] = list(tt) + list(q) + list(sc)
            # chỉ lưu phần thay đổi theo thời gian (float16); phần đứng yên lưu một lần
            c0 = data[0].copy(); vg = []; cols = []
            for bi in range(len(order)):
                for gi, (a0, a1) in enumerate(((0, 3), (3, 7), (7, 10))):
                    blk = data[:, bi, a0:a1]
                    if np.abs(blk - blk[0]).max() > 1e-4: vg.append(bi * 3 + gi); cols.append(blk)
            dv = np.hstack(cols).astype(np.float16) if cols else np.zeros((nf, 0), np.float16)
            out['clips'][k] = {'nf': nf, 'd': round(dur, 3), 'c0': b64(c0.astype(np.float32)), 'vg': vg, 'k': b64(dv)}
        # tư thế nghỉ = hình đầu của clip idle (hoặc TRS gốc)
        rest = np.zeros((len(order), 10), np.float32)
        for bi, n in enumerate(order):
            nd = J['nodes'][n]; M = g.local[n]; tt = M[:3, 3]; sc = np.linalg.norm(M[:3, :3], axis=0); R = M[:3, :3] / sc
            tr = R[0, 0] + R[1, 1] + R[2, 2]
            if tr > -0.99: qw = math.sqrt(1 + tr) / 2; q = [(R[2, 1] - R[1, 2]) / (4 * qw), (R[0, 2] - R[2, 0]) / (4 * qw), (R[1, 0] - R[0, 1]) / (4 * qw), qw]
            else: q = [1, 0, 0, 0]
            rest[bi] = list(tt) + list(q) + list(sc)
        out['rest'] = b64(rest)
    return out

def main():
    models = {}; credits = []
    for c in CFG:
        p = os.path.join(SF, c['uid'], 'm.glb')
        if not os.path.exists(p): print('THIẾU', c['name'], c['uid']); continue
        models[c['name']] = build(c)
        if c.get('credit') and c['credit'] not in credits: credits.append(c['credit'])
        if c['uid'] == NAT and NAT_CREDIT not in credits: credits.append(NAT_CREDIT)
        m = models[c['name']]
        print('%-10s v=%6d parts=%d bones=%s clips=%s' % (c['name'], m['nv'], len(m['parts']), len(m.get('bones', [])), list(m.get('clips', {}).keys())))
    txt = '// SINH TỰ ĐỘNG bởi tools/make-models.py — không sửa tay\nconst MODELS = ' + json.dumps(models, separators=(',', ':'), ensure_ascii=False) + ';\nconst MODEL_TEX = ' + json.dumps(TEX, separators=(',', ':')) + ';\nconst CREDITS = ' + json.dumps(credits, ensure_ascii=False) + ';\n'
    open(os.path.join(ROOT, 'src', '5-models.js'), 'w', encoding='utf8').write(txt)
    print('5-models.js %.1f MB, %d texture' % (len(txt) / 1e6, len(TEX)))

main()
