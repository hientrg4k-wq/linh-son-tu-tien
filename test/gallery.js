// Chụp tất cả mô hình có xương thành hàng để kiểm tra hướng, kích cỡ, xương. node test/gallery.js <ảnh>
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 700 } }); pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto('file://' + path.join(__dirname, '../dist/index.html'));
  await pg.waitForFunction(() => document.getElementById('startbtn').style.display === 'inline-block', null, { timeout: 120000 });
  const clip = process.argv[3] || '';
  await pg.evaluate((clip) => { startGame(false); G.mons.length = 0; spawnTick = () => { };
    const names = ['hero', 'tho', 'huou', 'soi', 'heo', 'bangho', 'lambao', 'tuyetbao', 'hoaho', 'gau', 'langvuong', 'rong'];
    P.x = 0; P.z = 146; P.y = groundY(0, 146); P.a = Math.PI; CAM.yaw = 0; CAM.pitch = 0.12; CAM.dist = 9;
    names.forEach((n, i) => { if (n === 'hero') return; const D = { n, m: n, hp: 1, atk: 1, spd: 0, passive: true }; MON['_' + n] = Object.assign({}, D);
      const m = monMake('_' + n, -24.75 + i * 4.5, 156, 1, { x: 0, z: 156 }); if (!m) return; m.state = 'idle'; m.a = Math.PI; m.sc = 2.6 / modelLoad(n).h; m.y = groundY(m.x, m.z); m.update = false; m.frozen = true; if (clip) animSet(m.anim, clip); G.mons.push(m); });
    monUpdate = (m, dt) => { animTick(m.anim, m.M, dt); };
  }, clip);
  await pg.waitForTimeout(3000); await pg.screenshot({ path: process.argv[2] });
  await b.close();
})();
