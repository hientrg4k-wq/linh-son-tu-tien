// ===== Con Đường Bá Chủ 3D — giao diện, nhập liệu, vòng lặp =====

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let toastT = 0, bigT = 0, fogKey = '';

function toast(html) { const e = $('toast'); e.innerHTML = html; e.style.opacity = 1; toastT = 5; }
const say = (t) => toast(esc(t));
function bigMsg(t, col) { const e = $('big'); e.textContent = t; e.style.color = col || '#ffe9a8'; e.style.opacity = 1; bigT = 2.6; }
function setDmgFx() { fogKey = ''; }
function showDialog(name, line) { $('dlgName').textContent = name; $('dlgLine').textContent = line; $('dlg').style.display = 'block'; GM.dlgOpen = true; GM.dlgT = 9; }
function hideDialog() { $('dlg').style.display = 'none'; GM.dlgOpen = false; }

// số sát thương / thông báo nổi trên đầu mục tiêu
function floatText(x, y, z, txt, col) {
  const p = R.vp; if (!p || !p[0]) return;
  const cx = p[0] * x + p[4] * y + p[8] * z + p[12], cy = p[1] * x + p[5] * y + p[9] * z + p[13], cw = p[3] * x + p[7] * y + p[11] * z + p[15];
  if (cw <= 0.1) return;
  const sx = (cx / cw * 0.5 + 0.5) * innerWidth, sy = (1 - (cy / cw * 0.5 + 0.5)) * innerHeight;
  const el = document.createElement('div'); el.className = 'dmg'; el.textContent = txt; el.style.left = sx + 'px'; el.style.top = sy + 'px'; el.style.color = col || '#fff'; document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function goalText() {
  if (GM.boss && GM.boss.alive) return 'Hạ ' + GM.boss.name;
  if (GM.npc && !GM.npc.talked) return 'Gặp ' + GM.npc.name;
  if (!GM.portal.active) return 'Chờ thủ lĩnh chương này';
  return GM.lvIdx + 1 < LEVELS.length ? 'Đi qua cổng (E)' : 'Đã hoàn thành các chương hiện có';
}
function hud() {
  const L = LEVELS[GM.lvIdx], ri = realmIdx();
  $('realm').textContent = REALMS[ri][0];
  $('hpFill').style.width = clamp(PL.hp / PL.maxhp, 0, 1) * 100 + '%';
  $('hpText').textContent = Math.max(0, Math.round(PL.hp)) + ' / ' + PL.maxhp;
  $('pts').textContent = 'Điểm ' + PL.pts + ' · Diệt ' + PL.kills + ' · Đồng hành: ' + (GM.ally.on ? 'Tiểu Tinh' : 'chưa có');
  $('scan').textContent = PL.scanCd > 0 ? 'Quét: ' + Math.ceil(PL.scanCd) + 's' : 'Quét: sẵn sàng (Space)';
  $('region').textContent = L.name + ' · ' + L.range + (L.note ? ' · ' + L.note : '') + ' · Map ' + L.map;
  $('goal').textContent = 'Mục tiêu: ' + goalText();
  $('cnt').textContent = 'Chương đã hạ: ' + GM.cleared.length + ' / ' + LEVELS.length;
  let hint = '';
  if (PL.dead) hint = '';
  else if (GM.npc && dNear(GM.npc, 3.8)) hint = 'E: nói chuyện với ' + GM.npc.name;
  else if (GM.portal && dNear(GM.portal, 4.2)) hint = GM.portal.active ? 'E: đi qua cổng' : 'Cổng chưa mở';
  $('hint').textContent = hint; $('hint').style.display = hint ? 'block' : 'none';
  $('deadMask').style.opacity = PL.dead ? 1 : 0;
  // mức mờ tầm nhìn: người mù chỉ thấy gần, quét mở rộng ra
  const key = GM.scanT > 0 ? 'scan' : 'blind';
  if (key !== fogKey) { fogKey = key; $('fog').style.background = 'radial-gradient(ellipse at center, transparent ' + (key === 'scan' ? '72%' : '34%') + ', rgba(0,0,0,0.85) 100%)'; }
  if (toastT > 0) { toastT -= 1 / 60; if (toastT <= 0) $('toast').style.opacity = 0; }
  if (bigT > 0) { bigT -= 1 / 60; if (bigT <= 0) $('big').style.opacity = 0; }
}

// ----- bản đồ chương -----
function buildPins() {
  const wrap = $('wm-map');
  LEVELS.forEach((L, i) => {
    if (!L.pin) return;
    const b = document.createElement('div');
    b.className = 'pin'; b.style.left = L.pin[0] + '%'; b.style.top = L.pin[1] + '%'; b.textContent = i + 1; b.title = L.name;
    b.addEventListener('click', () => showInfo(i));
    wrap.appendChild(b);
  });
}
const unlocked = (i) => i <= firstOpen();
function listHtml() {
  return '<h3>Các chương</h3><ul>' + LEVELS.map((L, i) => {
    const st = isCleared(L.id) ? 'đã hạ' : (unlocked(i) ? 'mở' : 'khóa');
    const link = unlocked(i) ? '<a href="#" data-i="' + i + '">' + (i + 1) + '. ' + esc(L.name) + '</a>' : (i + 1) + '. ' + esc(L.name);
    return '<li>' + link + ' — ' + esc(L.range) + ' [' + st + ']' + (L.note ? ' <span class="sub">' + esc(L.note) + '</span>' : '') + '</li>';
  }).join('') + '</ul>';
}
function rosterHtml() {
  return '<h3>Nhân vật Map 1</h3><ul>' + ROSTER.map(c => '<li><b>' + esc(c[0]) + '</b> — ' + esc(c[1]) + ' <span class="sub">[' + esc(c[2]) + ']</span></li>').join('') + '</ul>';
}
function showList() { $('wm-side').innerHTML = '<h2>Việt Long Tinh</h2><div class="sub">Bấm một điểm trên bản đồ, hoặc tên chương đã mở, để đi tới.</div>' + listHtml() + rosterHtml(); }
function showInfo(i) {
  const L = LEVELS[i];
  $('wm-side').innerHTML = '<h2>' + esc(L.name) + '</h2><div class="sub">' + esc(L.range) + (L.note ? ' · ' + esc(L.note) : '') + '</div>' +
    '<p>' + esc(L.story) + '</p>' +
    '<h3>Thủ lĩnh</h3><ul><li>' + esc(L.boss.name) + '</li>' + (L.boss2 ? '<li>' + esc(L.boss2.name) + '</li>' : '') + '</ul>' +
    '<h3>Nhân vật</h3><p>' + esc(L.npc.name) + '</p>' +
    '<h3>Mở khóa</h3><p>' + esc(L.unlock) + '</p>' +
    (unlocked(i) ? '<a class="go" href="#" data-i="' + i + '">Đi tới chương này</a>' : '<div class="sub">Chương này chưa mở.</div>') +
    '<p><a href="#" id="back">← Danh sách</a></p>';
}
function toggleMap(on) {
  const open = (on === undefined) ? !GM.map : on;
  GM.map = open; $('wm').classList.toggle('open', open);
  if (open) { showList(); for (const k in KEY) KEY[k] = false; }
}
function helpPanel() {
  $('ptitle').textContent = 'Hướng dẫn';
  $('pbody').innerHTML = '<table class="tb">' +
    '<tr><td><kbd>W A S D</kbd> / mũi tên</td><td>Di chuyển theo hướng camera</td></tr>' +
    '<tr><td><kbd>Chuột trái</kbd> / <kbd>J</kbd></td><td>Đánh gần (cung 120°)</td></tr>' +
    '<tr><td><kbd>Space</kbd></td><td>Hệ Thống quét: mở tầm nhìn tạm thời</td></tr>' +
    '<tr><td><kbd>E</kbd></td><td>Nói chuyện với nhân vật, đi qua cổng</td></tr>' +
    '<tr><td><kbd>Q</kbd> / <kbd>R</kbd></td><td>Xoay camera</td></tr>' +
    '<tr><td><kbd>M</kbd></td><td>Bản đồ và danh sách chương</td></tr>' +
    '<tr><td><kbd>H</kbd> / <kbd>Esc</kbd></td><td>Hướng dẫn / đóng bảng</td></tr>' +
    '</table><p class="sub">Người chơi mù: quái ở xa không hiện. Quét bằng Space để thấy xa hơn trong vài giây.</p>';
  $('panel').style.display = 'block'; GM.panel = true;
}
function closePanel() { $('panel').style.display = 'none'; GM.panel = false; }

// ----- khởi động và vòng lặp -----
function startGame() {
  GM.started = true; $('menu').style.display = 'none'; $('hudwrap').style.display = 'block'; sndInit(); lock();
  toast(GM.cleared.length ? 'Chào mừng trở lại. Bấm <b>M</b> để chọn chương.' : 'Chào mừng tới <b>Con Đường Bá Chủ</b>. Bấm <b>H</b> xem phím điều khiển.');
}
function resetGame() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } location.reload(); }
let LAST = 0, ERRS = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - LAST) / 1000 || 0.016); LAST = now;
  try {
    if (GM.started && !GM.map) { update(dt); }
    if (GM.started) { if (KEY.KeyQ) CAM.yaw -= 2.2 * dt; if (KEY.KeyR) CAM.yaw += 2.2 * dt; }
    camUpdate(dt); render(); if (GM.started) hud();
  } catch (e) { ERRS++; if (ERRS < 4) console.error(e); }
}
function boot() {
  $('loadmsg').textContent = 'Đang dựng thế giới...';
  setTimeout(() => {
    try {
      GFX.lvl = 1; gfxApply(); glInit(); partInit(); modelTexInit();
      buildPins(); toggleMap(false);
      const had = loadGame();
      buildArena(firstOpen());
      $('loadmsg').textContent = '';
      $('startbtn').style.display = 'inline-block'; $('startbtn').textContent = had && GM.cleared.length ? 'Tiếp tục' : 'Bắt đầu';
      if (had && GM.cleared.length) $('newbtn').style.display = 'inline-block';
      camUpdate(0); requestAnimationFrame(loop);
    } catch (e) { $('loadmsg').textContent = 'Lỗi: ' + e.message; console.error(e); }
  }, 30);
}

// ----- lối vào: chuột, phím -----
let LOCKED = false;
function lock() { if (!LOCKED && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } } }
document.addEventListener('pointerlockchange', () => { LOCKED = document.pointerLockElement === cv; });
addEventListener('mousemove', e => { if (!LOCKED) return; CAM.yaw -= e.movementX * 0.0032; CAM.pitch = clamp(CAM.pitch + e.movementY * 0.0028, 0.1, 1.1); });
cv.addEventListener('mousedown', e => {
  sndInit(); if (!GM.started || GM.map) return;
  if (!LOCKED) lock();
  if (e.button === 0) attack();
});
addEventListener('wheel', e => { CAM.dist = clamp(CAM.dist + Math.sign(e.deltaY) * 0.8, 4, 18); });
addEventListener('keydown', e => {
  KEY[e.code] = true; sndInit();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && GM.started) e.preventDefault();
  if (e.code === 'Escape') { hideDialog(); closePanel(); toggleMap(false); return; }
  if (!GM.started) return;
  if (GM.map) { if (e.code === 'KeyM') toggleMap(false); return; }
  if (e.code === 'KeyJ') attack();
  else if (e.code === 'Space') scan();
  else if (e.code === 'KeyE') { if (GM.dlgOpen && !PL.dead && !(GM.npc && dNear(GM.npc, 3.8))) hideDialog(); else interact(); }
  else if (e.code === 'KeyM') toggleMap(true);
  else if (e.code === 'KeyH') { if (GM.panel) closePanel(); else helpPanel(); }
});
addEventListener('keyup', e => { KEY[e.code] = false; });
addEventListener('blur', () => { for (const k in KEY) KEY[k] = false; });
$('wm-close').addEventListener('click', () => toggleMap(false));
$('wm-side').addEventListener('click', (e) => {
  if (e.target.id === 'back') { e.preventDefault(); showList(); return; }
  const a = e.target.closest('a[data-i]'); if (!a) return;
  e.preventDefault();
  const i = +a.dataset.i; if (!unlocked(i)) return;
  toggleMap(false); goTo(i);
});
$('dlgClose').addEventListener('click', hideDialog);
window.addEventListener('load', boot);
window.__game = { PL, GM, CAM, LEVELS, get mons() { return GM.mons; }, get boss() { return GM.boss; }, get portal() { return GM.portal; }, get npc() { return GM.npc; }, buildArena, attack, scan, interact, goTo, toggleMap, isCleared, firstOpen, get lvIdx() { return GM.lvIdx; }, get cleared() { return GM.cleared; } };
