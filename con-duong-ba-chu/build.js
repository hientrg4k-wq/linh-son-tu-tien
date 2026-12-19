// Build Con Đường Bá Chủ 3D: ghép engine WebGL của Linh Sơn (src/) với mã game (con-duong-ba-chu/src/)
// thành một trang HTML duy nhất. Dùng: node con-duong-ba-chu/build.js
//   con-duong-ba-chu/dist/index.html   mở bằng trình duyệt để chơi
const fs = require('fs'), path = require('path'), vm = require('vm');
const HERE = __dirname, ROOT = path.join(HERE, '..'), SRC = path.join(ROOT, 'src'), DIST = path.join(HERE, 'dist');
// Engine dùng chung với Linh Sơn: shader, lưới, mô hình, texture (không lấy địa hình/nước/hệ thống nhiệm vụ)
const ENGINE = ['1-core.js', '2-gl.js', '2b-models.js', '5-models.js', '5b-tex.js'];
const GAME = ['data.js', 'game.js', 'render.js', 'ui.js'];
const parts = [
  ...ENGINE.map(f => ({ rel: 'src/' + f, file: path.join(SRC, f) })),
  ...GAME.map(f => ({ rel: 'con-duong-ba-chu/src/' + f, file: path.join(HERE, 'src', f) })),
].map(p => ({ rel: p.rel, text: fs.readFileSync(p.file, 'utf8') + '\n' }));
const js = parts.map(p => p.text).join('');

try { new vm.Script(js, { filename: 'game.js' }); } catch (e) {
  const m = /game\.js:(\d+)/.exec(e.stack || ''); let where = '';
  if (m) { let line = +m[1]; for (const p of parts) { const n = p.text.split('\n').length - 1; if (line <= n) { where = `${p.rel}:${line}`; break; } line -= n; } }
  console.error(`Lỗi cú pháp${where ? ' ở ' + where : ''}: ${e.message}`); process.exit(1);
}

const mapB64 = fs.readFileSync(path.join(HERE, 'assets', 'world-map.jpg')).toString('base64');
const page = fs.readFileSync(path.join(HERE, 'page.html'), 'utf8')
  .replace('__MAP_B64__', () => mapB64)
  .replace('/*GAME*/', () => js.replace(/<\/script/g, '<\\/script'));
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), '<!DOCTYPE html>\n<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Con Đường Bá Chủ</title></head><body>\n' + page + '\n</body></html>\n');
console.log('OK', (page.length / 1e6).toFixed(2) + ' MB');
