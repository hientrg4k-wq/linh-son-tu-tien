// Kiểm tra nội dung mới: linh thảo, Đại Hồi Đan (mua, dùng, hiện trong túi). node test/content.js
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 800, height: 500 } }); const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + path.join(__dirname, '../dist/index.html'));
  await pg.waitForFunction(() => document.getElementById('startbtn').style.display === 'inline-block', null, { timeout: 120000 });
  let fail = 0; const check = (name, ok, info) => { console.log(ok ? 'OK  ' : 'FAIL', name, info === undefined ? '' : JSON.stringify(info)); if (!ok) fail++; };
  await pg.evaluate(() => { startGame(false); });
  // 1. Mọi loại linh thảo sinh ra trong thế giới đều có dữ liệu, và 2 loại mới xuất hiện trong danh sách sinh
  const herbs = await pg.evaluate(() => ({ known: Object.keys(HERBS), used: WORLD.herbs.map(h => h.kind) }));
  check('mọi linh thảo đang sinh trong thế giới đều có trong HERBS', herbs.used.length > 0 && herbs.used.every(k => herbs.known.includes(k)), herbs.used.filter(k => !herbs.known.includes(k)));
  // herbKinds là biến cục bộ trong 3-world.js nên kiểm tra bằng mã nguồn
  const src = require('fs').readFileSync(path.join(__dirname, '../src/3-world.js'), 'utf8');
  check('linh thảo mới có trong danh sách sinh theo vùng (mã nguồn)', src.includes("'thienlong'") && src.includes("'amhuong'"));
  // 2. Đại Hồi Đan: có trong shop, mua được, dùng hồi đủ máu, không có sẵn thì báo hết
  const shop = await pg.evaluate(() => ({ inShop: Object.keys(ITEMS).includes('daihoi'), price: itemPrice('daihoi', P.tier) }));
  check('Đại Hồi Đan có trong ITEMS và có giá', shop.inShop && shop.price > 0, shop);
  const use = await pg.evaluate(() => {
    const st = pStats(); P.items.daihoi = 1; P.hp = 1; useItem('daihoi');
    const healed = P.hp === st.hp, consumed = P.items.daihoi === 0;
    const none = (() => { P.items.daihoi = 0; const before = P.hp; P.hp = 5; useItem('daihoi'); const r = P.hp === 5; P.hp = before; return r; })();
    return { healed, consumed, noStockNoHeal: none };
  });
  check('dùng Đại Hồi Đan hồi đủ máu và trừ 1 viên', use.healed && use.consumed, use);
  check('không có Đại Hồi Đan thì không hồi máu', use.noStockNoHeal, use);
  // 3. Mua: trừ tiền, tăng số lượng
  const buyRes = await pg.evaluate(() => { P.stones = 1e6; const before = P.items.daihoi, s0 = P.stones; buy('daihoi'); return { gained: P.items.daihoi - before, paid: s0 - P.stones }; });
  check('mua Đại Hồi Đan: +1 viên, trừ linh thạch', buyRes.gained === 1 && buyRes.paid > 0, buyRes);
  // 4. Dữ liệu cũ (chưa có daihoi trong túi) vẫn hiện được trong bảng túi
  const bagOk = await pg.evaluate(() => { delete P.items.daihoi; try { bagPanel(); const t = document.getElementById('pbody').innerHTML; closePanel(); return !t.includes('undefined'); } catch (e) { return e.message; } });
  check('túi đồ cũ không hiện "undefined"', bagOk === true, bagOk);
  check('không có lỗi trang', errs.length === 0, errs.slice(0, 3));
  await b.close();
  console.log(fail ? `\n${fail} kiểm tra lỗi` : '\nTất cả kiểm tra qua');
  process.exit(fail ? 1 : 0);
})();
