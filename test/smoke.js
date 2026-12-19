// Kiểm tra nhanh: mở game, bắt đầu, đi lại, đánh, chụp ảnh. node test/smoke.js [thư mục ảnh]
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); }); pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await pg.goto('file://' + path.join(__dirname, '../dist/index.html'));
  await pg.waitForFunction(() => document.getElementById('startbtn').style.display === 'inline-block' || /Lỗi/.test(document.getElementById('loadmsg').textContent), null, { timeout: 120000 });
  console.log('load:', await pg.evaluate(() => document.getElementById('loadmsg').textContent));
  await pg.evaluate(() => { GFX.lvl = 1; gfxApply(); startGame(false); });
  await pg.waitForTimeout(2500); await pg.screenshot({ path: OUT + '/s1.png' });
  await pg.evaluate(() => { CAM.yaw = P.a + Math.PI; });
  await pg.waitForTimeout(800); await pg.screenshot({ path: OUT + '/s2-front.png' });
  await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1500); await pg.screenshot({ path: OUT + '/s3-run.png' }); await pg.keyboard.up('KeyW');
  // đến chỗ có quái
  const r = await pg.evaluate(() => { P.x = 300; P.z = 380; P.y = groundY(P.x, P.z); for (let i = 0; i < 40; i++) spawnTick(1); return { mons: G.mons.length, names: [...new Set(G.mons.map(m => m.D.m))] }; });
  console.log('mons', JSON.stringify(r));
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { const m = G.mons.filter(m => m.state !== 'dead').sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (m) { P.x = m.x + 4; P.z = m.z + 4; P.y = groundY(P.x, P.z); P.a = Math.atan2(m.x - P.x, m.z - P.z); CAM.yaw = P.a + 0.6; } attack(); });
  await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '/s4-fight.png' });
  for (let i = 0; i < 6; i++) { await pg.evaluate(() => attack()); await pg.waitForTimeout(350); }
  await pg.evaluate(() => { P.tier = 8; castSkill(0); }); await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + '/s5-skill.png' });
  await pg.evaluate(() => { P.x = 0; P.z = 20; P.y = groundY(0, 20); P.a = Math.PI; CAM.yaw = Math.PI; CAM.pitch = 0.2; CAM.dist = 14; P.med = true; });
  await pg.waitForTimeout(1500); await pg.screenshot({ path: OUT + '/s6-sect.png' });
  const fps = await pg.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); })(); }));
  console.log('fps', fps, 'tier', await pg.evaluate(() => tierName(P.tier)));
  console.log('errors:', errs.slice(0, 15).join('\n'));
  await b.close();
})();
