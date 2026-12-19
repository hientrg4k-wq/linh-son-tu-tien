// Kiểm tra Con Đường Bá Chủ 3D trên trình duyệt: tải, bắt đầu, đi lại, đánh, hạ thủ lĩnh, nói chuyện, qua cổng, bản đồ.
// Dùng: node con-duong-ba-chu/test/smoke.js [thư mục ảnh]
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.argv[2] || '/tmp';
let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) failed++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await pg.goto('file://' + path.join(__dirname, '../dist/index.html'));
  await pg.waitForFunction(() => document.getElementById('startbtn').style.display === 'inline-block' || /Lỗi/.test(document.getElementById('loadmsg').textContent), null, { timeout: 120000 });
  const load = await pg.evaluate(() => document.getElementById('loadmsg').textContent);
  check('tải xong không lỗi', !/Lỗi/.test(load), load);
  await pg.screenshot({ path: OUT + '/cdbc-0-menu.png' });

  await pg.evaluate(() => { startGame(); });
  await pg.waitForTimeout(1500);
  const st = await pg.evaluate(() => ({ started: __game.GM.started, lv: __game.lvIdx, name: __game.LEVELS[__game.lvIdx].name, mons: __game.mons.length, boss: __game.boss && __game.boss.name, npc: __game.npc.name }));
  check('bắt đầu chương 1', st.started && st.lv === 0, st);
  await pg.screenshot({ path: OUT + '/cdbc-1-start.png' });

  // đi về phía trước vài bước (hướng camera)
  await pg.keyboard.down('KeyW'); await pg.waitForTimeout(900); await pg.keyboard.up('KeyW');
  const moved = await pg.evaluate(() => ({ x: __game.PL.x, z: __game.PL.z }));
  check('di chuyển được', Math.hypot(moved.x + 46, moved.z) > 0.5, moved);
  await pg.screenshot({ path: OUT + '/cdbc-2-walk.png' });

  // đánh boss: đưa boss sát bên cạnh và đánh
  const hit = await pg.evaluate(() => {
    const G = __game, b = G.boss; G.PL.x = b.x - 1.5; G.PL.z = b.z; G.PL.a = Math.PI / 2;
    b.hp = 1; b.think = 99; G.attack(); return { alive: b.alive };
  });
  await pg.waitForTimeout(200);
  check('hạ được thủ lĩnh chương 1', hit.alive === false, hit);
  const cl = await pg.evaluate(() => ({ cleared: __game.cleared.slice(), portal: __game.portal.active }));
  check('chương 1 được ghi là đã hạ, cổng mở', cl.cleared.includes('lac') && cl.portal === true, cl);

  // đánh một quái gần: đảm bảo quái bị diệt có thưởng (chờ hết hồi chiêu)
  await pg.waitForTimeout(600);
  const kill = await pg.evaluate(() => {
    const G = __game; const m = G.mons.find(m => m.alive && !m.boss);
    if (!m) return { none: true };
    G.PL.x = m.x - 1; G.PL.z = m.z; G.PL.a = Math.PI / 2; G.PL.atkCd = 0; const p0 = G.PL.pts; m.hp = 1; m.think = 99; G.attack(); return { pts: G.PL.pts - p0, alive: m.alive };
  });
  check('diệt quái thường được điểm', kill.none || (kill.alive === false && kill.pts >= 10), kill);

  // nói chuyện với người đối thoại: nhận thưởng
  const talk = await pg.evaluate(() => { const G = __game; G.PL.x = G.npc.x - 2; G.PL.z = G.npc.z; const p0 = G.PL.pts; G.interact(); return { talked: G.npc.talked, gain: G.PL.pts - p0 }; });
  check('nói chuyện nhận thưởng', talk.talked && talk.gain >= 20, talk);
  await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + '/cdbc-3-npc.png' });

  // qua cổng sang chương 2
  await pg.evaluate(() => { const G = __game; G.PL.x = G.portal.x - 2; G.PL.z = G.portal.z; G.interact(); });
  await pg.waitForTimeout(900);
  const nx = await pg.evaluate(() => ({ lv: __game.lvIdx, name: __game.LEVELS[__game.lvIdx].name }));
  check('qua cổng sang chương 2', nx.lv === 1, nx);

  // bản đồ: mở, đóng bằng M
  await pg.keyboard.press('KeyM');
  const mapOpen = await pg.evaluate(() => document.getElementById('wm').classList.contains('open'));
  check('mở bản đồ bằng M', mapOpen === true);
  await pg.screenshot({ path: OUT + '/cdbc-4-map.png' });
  await pg.keyboard.press('KeyM');
  const mapClosed = await pg.evaluate(() => !document.getElementById('wm').classList.contains('open'));
  check('đóng bản đồ bằng M', mapClosed === true);

  // quét Hệ Thống
  await pg.keyboard.press('Space');
  const scanOn = await pg.evaluate(() => __game.GM.scanT > 0);
  check('quét Hệ Thống hoạt động', scanOn === true);

  // mọi chương (kể cả khung thiết kế) dựng được và có thủ lĩnh
  const all = await pg.evaluate(() => {
    const G = __game, out = [];
    for (let i = 0; i < G.LEVELS.length; i++) {
      G.buildArena(i); const b = G.boss;
      out.push({ i, boss: !!b, mons: G.mons.length, npc: !!G.npc });
    }
    G.buildArena(0); return out;
  });
  check('dựng được cả 16 chương', all.length === 16 && all.every(x => x.boss && x.mons > 0 && x.npc), all.length);

  // Map 1 cuối có hai thủ lĩnh (phase 2)
  const p2 = await pg.evaluate(() => {
    const G = __game; G.buildArena(7); const b = G.boss; b.x = G.PL.x + 1.5; b.z = G.PL.z; b.hp = 1; b.think = 99; G.attack();
    return { phase: G.GM.phase, next: G.boss && G.boss.name };
  });
  await pg.waitForTimeout(200);
  check('chương cuối có thủ lĩnh giai đoạn 2', p2.phase === 2 && p2.next && p2.next.indexOf('Độ Kiếp') >= 0, p2);

  // FPS
  const fps = await pg.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); })(); }));
  console.log('fps ~', fps);
  check('có khung hình', fps > 1);
  const real = errs.filter(e => !/GPU stall|GL Driver|swiftshader|WebGL: INVALID_OPERATION: drawElementsInstanced: Vertex attribute 6 out-of-bounds/i.test(e));
  check('không có lỗi trình duyệt', real.length === 0, real.slice(0, 8));
  await b.close();
  if (failed) { console.log(failed + ' kiểm tra lỗi'); process.exit(1); }
  console.log('tất cả kiểm tra qua');
})().catch(e => { console.error(e); process.exit(1); });
