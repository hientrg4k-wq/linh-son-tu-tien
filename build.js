// Build: ghép src/ thành một trang HTML duy nhất (không thư viện).
//   dist/index.html          mở bằng trình duyệt để chơi
//   dist/linh-son.html       bản rút gọn để đăng lên Claude artifact
// Dùng: node build.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, 'src'), DIST = path.join(__dirname, 'dist');
const ORDER = ['1-core.js', '2-gl.js', '2b-models.js', '3-world.js', '4-cult.js', '5-models.js', '5b-tex.js', '6-game.js', '6b-sects.js', '7-ui.js'];
const parts = ORDER.map(f => ({ f, text: fs.readFileSync(path.join(SRC, f), 'utf8') + '\n' }));
const js = parts.map(p => p.text).join('');
try { new vm.Script(js, { filename: 'game.js' }); } catch (e) {
  const m = /game\.js:(\d+)/.exec(e.stack || ''); let where = '';
  if (m) { let line = +m[1]; for (const p of parts) { const n = p.text.split('\n').length - 1; if (line <= n) { where = `src/${p.f}:${line}`; break; } line -= n; } }
  console.error(`Lỗi cú pháp${where ? ' ở ' + where : ''}: ${e.message}`); process.exit(1);
}
const page = fs.readFileSync(path.join(SRC, 'page.html'), 'utf8');
const body = page.replace('/*GAME*/', () => js.replace(/<\/script/g, '<\\/script'));
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), '<!DOCTYPE html>\n<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Linh Sơn Tu Tiên</title></head><body>\n' + body + '\n</body></html>\n');
fs.writeFileSync(path.join(DIST, 'linh-son.html'), body);
console.log('OK', (body.length / 1e6).toFixed(2) + ' MB');
