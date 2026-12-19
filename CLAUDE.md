# Linh Sơn Tu Tiên (tu-tien-3d)

Game 3D tu tiên một file HTML, WebGL2 tự viết, không thư viện. Chủ đề: tu tiên, mạo hiểm, khám phá, cày cấp.
Người dùng là người mới: trả lời tiếng Việt, gọi "anh", ngắn gọn. Chữ trong game bằng tiếng Việt.

## Quy tắc
- **Không tự vẽ đồ họa bằng code**: mô hình và ảnh lấy từ trang miễn phí (Sketchfab CC-BY/CC0, Poly Haven CC0), ghi công trong `CREDITS`.
  Không dùng nhân vật/thương hiệu của game hay phim có thật.
- Ghi công mô hình và ảnh nằm trong `CREDITS.md`. Khi thêm tài sản mới thì cập nhật file này cùng với `credit=` trong `tools/make-models.py`.
- Sửa `src/`, `tools/`, `test/`, tài liệu. `dist/` do `node build.js` tạo (có commit).
- Đổi phím thì sửa cả `HUONG-DAN.md` và `helpPanel()` trong `src/7-ui.js`.
- Sau mỗi thay đổi: build, test, commit, push; đăng lên link chơi khi test qua.

## Cấu trúc
- `src/1-core.js` toán, nhiễu, ma trận, âm thanh. `src/2-gl.js` shader, bóng, hạt. `src/2b-models.js` nạp mô hình, xương, vẽ.
- `src/3-world.js` địa hình, biome, cây cỏ, tông môn, linh thảo, rương, địa danh.
- `src/4-cult.js` cảnh giới, chỉ số, chiêu, đan dược. `src/6-game.js` yêu thú, đánh nhau, đột phá, lôi kiếp, NPC.
- `src/6b-sects.js` 4 tông môn đối thủ + Tán Tu (FACS, tuần tra, quan hệ `P.rep`, Chấp Sự, nhiệm vụ `P.squest`, gia nhập `P.sect`: pháp bảo `sectPerk`, chiêu R `castSect`, đồng môn `allyTick`). Căn cứ ở `SECT_BASES` (3-world.js).
- `src/7-ui.js` máy quay, phím, vẽ khung hình, HUD, bản đồ, lưu game, vòng lặp. `src/page.html` khung trang.
- `src/5-models.js`, `src/5b-tex.js`: tạo bởi `python3 tools/make-models.py` / `tools/make-textures.py` từ `assets/` (không commit, tải lại từ Sketchfab/Poly Haven).
- `MODEL_YAW` (6-game.js): xoay mô hình cho mặt nhìn hướng đi; kiểm tra bằng `node test/facing.js <thư mục> walk`.

## Test
- `npm test`: build rồi chạy smoke, func, sects, content. Có thể chạy riêng: `npm run test:content`, `npm run test:sects`, v.v. Cần lần đầu `npm install` và `npx playwright install chromium`.
- `node test/smoke.js <thư mục ảnh>`: chạy, chụp ảnh. `node test/func.js`: NPC, cửa hàng, đột phá, lưu. `node test/sects.js <thư mục ảnh>`: tông môn, tán tu, giảng hòa. `node test/content.js`: linh thảo mới, Đại Hồi Đan.

## Kho GitHub
- `hientrg4k-wq/linh-son-tu-tien`, nhánh `main`. Đẩy bằng `git -c push.negotiate=true push origin main`.

## Link chơi
- Artifact slug `2f8606a2-e813-443d-8879-3e3d297a43a8`, https://claude.ai/artifact/6sNL3uDXUsCNEYq6VbhkoH — cập nhật bằng publish_files với `dist/index.html` làm `index.html`.
