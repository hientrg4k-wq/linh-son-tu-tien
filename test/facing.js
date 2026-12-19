// Chụp từng mô hình nhìn ngang (hướng tiến = sang phải ảnh). node test/facing.js <thư mục>
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 480, height: 320 } }); pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto('file://' + path.join(__dirname, '../dist/index.html'));
  await pg.waitForFunction(() => document.getElementById('startbtn').style.display === 'inline-block', null, { timeout: 120000 });
  const CLIP = process.argv[3] || 'walk';
  const names = ['hero', 'tho', 'huou', 'soi', 'heo', 'bangho', 'lambao', 'tuyetbao', 'hoaho', 'gau', 'langvuong', 'rong', 'cachep'];
  await pg.evaluate(() => { startGame(false); document.getElementById('hudwrap').style.display = 'none'; spawnTick = () => { }; monUpdate = (m, dt) => animTick(m.anim, m.M, dt); P.x = 0; P.z = 138; document.getElementById('toast').style.display = 'none'; document.getElementById('big').style.display = 'none'; });
  for (const n of names) {
    await pg.evaluate(([n, CLIP]) => { G.mons.length = 0; const x = 0, z = 156, y = groundY(x, z); MON['_' + n] = { n, m: n, hp: 1, atk: 1, spd: 0, passive: true };
      const m = monMake('_' + n, x, z, 1, { x, z }); m.a = 0; m.sc = 1; const R0 = Math.max(modelLoad(n).h, modelLoad(n).r * 2) * 1.6; m.y = y; if (CLIP === 'rest') m.anim.clip = '_'; else animSet(m.anim, 'walk' in m.M.clips ? 'walk' : Object.keys(m.M.clips)[0]); m.anim.w2 = 0; G.mons.push(m); for (let k = 0; k < 30; k++) spark({ x, y: y + 0.1, z: z + k * 0.25, vx: 0, vy: 0, vz: 0, life: 99, size: 0.12, r: 1, g: 0.1, b: 0.1 });
      camTick = () => { Object.assign(CAM, { x: x - R0 * 0.8, y: y + R0 * 1.1, z, tx: x, ty: y + 0.3, tz: z }); }; }, [n, CLIP]);
    await pg.waitForTimeout(700); await pg.screenshot({ path: process.argv[2] + '/f-' + CLIP + '-' + n + '.png' });
  }
  await b.close();
})();
