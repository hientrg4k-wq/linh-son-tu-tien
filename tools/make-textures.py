#!/usr/bin/env python3
"""Ảnh bề mặt đất (Poly Haven, CC0) -> src/5b-tex.js.  python3 -I tools/make-textures.py
Tải ảnh 1k về assets/ph/, thu nhỏ 512, cân sáng (trung bình mỗi kênh = 128) để game nhân với màu vùng."""
import os, io, base64, subprocess, json
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TEX = {'grass': 'aerial_grass_rock', 'rock': 'rocky_terrain_02', 'snow': 'snow_02', 'forest': 'forest_ground_04'}
out = {}
for k, pid in TEX.items():
    p = os.path.join(ROOT, 'assets', 'ph', pid + '.jpg')
    if not os.path.exists(p):
        url = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/%s/%s_diff_1k.jpg' % (pid, pid)
        subprocess.run(['curl', '-s', '-o', p, url], check=True)
    im = Image.open(p).convert('RGB').resize((512, 512), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32); a = a / a.reshape(-1, 3).mean(0) * 128
    b = io.BytesIO(); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(b, 'JPEG', quality=80)
    out[k] = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
open(os.path.join(ROOT, 'src', '5b-tex.js'), 'w').write('// SINH TỰ ĐỘNG bởi tools/make-textures.py (Poly Haven, CC0)\nconst GROUND_TEX = ' + json.dumps(out) + ';\n')
print('ok', sum(len(v) for v in out.values()) // 1000, 'KB')
