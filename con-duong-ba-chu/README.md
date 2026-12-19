# Con Đường Bá Chủ 3D

Bản game 3D của truyện "Con Đường Bá Chủ". Dùng chung engine WebGL2 tự viết và tài nguyên mô hình của Linh Sơn Tu Tiên (`src/`), nhưng là một game riêng, có thư mục riêng.

## Chơi

Mở `dist/index.html` bằng trình duyệt trên máy tính. File này tự chứa đủ: engine, mô hình, texture và ảnh bản đồ.

## Phím

| Phím | Tác dụng |
|---|---|
| W A S D / mũi tên | Di chuyển theo hướng camera |
| Chuột trái / J | Đánh gần (cung 120°) |
| Space | Hệ Thống quét: mở tầm nhìn trong 2,5 giây, hồi 8 giây |
| E | Nói chuyện với nhân vật, đi qua cổng |
| Q / R | Xoay camera |
| M | Bản đồ Việt Long Tinh và danh sách chương |
| H | Hướng dẫn |

Người chơi mù: quái ở xa không hiện, chỉ nhận ra khi đến gần. Quét bằng Space để thấy xa hơn trong vài giây.

## Chương

- **Map 1 (8 chương)**: Lạc Gia Tàn Tích, U Nguyên, Học Phủ, Hải Châu, Hoàng Sa, Băng Thiên, Man Hoang & Huyết Giới, Cổ Trận Độ Kiếp. Mỗi chương có quái, thủ lĩnh, nhân vật và cổng sang chương sau. Chương cuối có hai giai đoạn thủ lĩnh.
- **Map 2–3 (8 chương)**: khung thiết kế, chưa đối chiếu với chương truyện. Ghi rõ trong game.

Tiến độ (các chương đã hạ, điểm) lưu trong trình duyệt. Nút "Chơi lại từ đầu" xóa tiến trình.

## Cấu trúc

```
con-duong-ba-chu/
  build.js          ghép engine (src/1-core, 2-gl, 2b-models, 5-models, 5b-tex) với mã game
  page.html         khung trang và giao diện
  src/data.js       chương, nhân vật, hằng số
  src/game.js       trạng thái, đấu trường, quái, nhân vật, tiến độ
  src/render.js     bầu trời, ánh sáng, bóng, mặt đất, nhân vật, hạt
  src/ui.js         HUD, hộp thoại, bản đồ, phím, vòng lặp
  assets/world-map.jpg   ảnh bản đồ Việt Long Tinh (nén từ ảnh gốc)
  test/content.js   kiểm tra dữ liệu (không cần trình duyệt)
  test/smoke.js     kiểm tra trên trình duyệt (tải, đánh, hạ thủ lĩnh, qua cổng, bản đồ)
  dist/index.html   bản đã build, commit cùng repo như Linh Sơn
```

## Lệnh

```
node con-duong-ba-chu/build.js     # build lại dist/index.html
npm run test:cdbc                  # kiểm tra dữ liệu và chạy thử trên trình duyệt
```

Lần đầu cần `npm install` và có Chromium cho Playwright (như Linh Sơn).

## Ghi công

Mô hình và texture lấy từ `src/5-models.js` và `src/5b-tex.js`, giống Linh Sơn Tu Tiên. Danh sách tác giả và giấy phép nằm trong `CREDITS.md` ở thư mục gốc. Game này không thêm tài sản mới.

## Hạn chế hiện tại

- Mỗi chương là đấu trường sinh ngẫu nhiên theo hạt giống cố định, không theo địa hình trong ảnh bản đồ.
- Map 2–3 chỉ là khung chơi thử với thủ lĩnh và nhân vật theo thiết kế, chưa khớp với truyện.
- Nhân vật Map 1 dựa trên bản tóm tắt; một số tên chưa đối chiếu với chương gốc.
- Chỉ kiểm thử trên Chromium máy tính.
