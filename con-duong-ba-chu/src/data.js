// ===== Con Đường Bá Chủ 3D — dữ liệu chương, nhân vật, hằng số =====
// Mỗi chương là một đấu trường. decor: [tên mô hình, số lượng, tỉ lệ, màu nhân].
// Map 2–3 là khung thiết kế, chưa đối chiếu với chương truyện.

const ARENA = 58;                     // đấu trường vuông từ -ARENA đến +ARENA
const VIEW_R = 11;                    // tầm nhận biết bình thường (người mù chỉ thấy gần)
const SCAN_R = 40;                    // tầm nhìn khi quét Hệ Thống
const SCAN_T = 2.5, SCAN_CD = 8;      // thời gian quét và hồi chiêu (giây)
const START_P = { x: -46, z: 0 }, PORTAL_P = { x: 46, z: 0 }, NPC_P = { x: 6, z: -12 };
const REALMS = [['Luyện Khí', 0], ['Trúc Cơ', 50], ['Kim Đan', 150], ['Nguyên Anh', 300]];
const MODEL_YAW = { hero: 0, soi: Math.PI, huou: Math.PI, heo: Math.PI, tho: Math.PI, bangho: -Math.PI / 2, lambao: -Math.PI / 2, tuyetbao: -Math.PI / 2, hoaho: 0, langvuong: Math.PI, rong: Math.PI, gau: 0 };
const MON_NAME = { soi: 'Lang yêu', heo: 'Dã trư', huou: 'Lộc yêu', tho: 'Thỏ quái', bangho: 'Hồ ly', lambao: 'Báo đen', tuyetbao: 'Báo tuyết', hoaho: 'Hổ yêu', gau: 'Gấu yêu', langvuong: 'Lang vương', rong: 'Long thú' };

const LEVELS = [
  { id: 'lac', name: 'Lạc Gia Tàn Tích', range: 'Chương 1–94', map: 1, pin: [42, 38], seed: 20240601,
    ground: [0.42, 0.39, 0.31],
    decor: [['rock0', 10, 1.1], ['rock2', 8, 1], ['oak0', 5, 1.2], ['shrub0', 8, 1], ['grass0', 30, 0.9], ['pagoda', 1, 0.45], ['lantern', 6, 1]],
    mons: { kinds: ['soi', 'heo', 'huou'], n: 8, hp: [4, 8], atk: 5 },
    boss: { name: 'Trưởng Lão Lạc gia', m: 'gau', s: 1.5, tint: [0.95, 0.85, 0.8], hp: 40, atk: 8 },
    npc: { name: 'Lạc Vô Trần', line: 'Cựu hộ vệ: "Lạc gia không còn chỗ cho ngươi. Đi đi, và đừng quay lại khi chưa đủ sức."', reward: 20, tint: [1.1, 1, 0.8] },
    goal: 'Hạ trưởng lão Lạc gia, rồi gặp Lạc Vô Trần.',
    story: 'Lạc Nam bị gia tộc ruồng bỏ và mất đôi mắt. Hắn thức tỉnh Bá Chủ Hệ Thống, rời Lạc gia và cứu một nữ nhân trọng thương.',
    unlock: 'Tân Thủ Lễ Bao, Bất Hủ Diễn Sinh Kinh, Tứ Linh Vệ Hồn, Linh Giới Châu' },

  { id: 'unguyen', name: 'U Nguyên Đại Lục', range: 'Chương 95–110', map: 1, pin: [15, 40], seed: 20240602,
    ground: [0.25, 0.23, 0.28],
    decor: [['spruce0', 8, 1.0], ['spruce1', 4, 1.0], ['rock1', 12, 1.2], ['rock4', 6, 1.0], ['fern0', 10, 1], ['mush0', 8, 1.2], ['crystal', 4, 0.8]],
    mons: { kinds: ['lambao', 'tuyetbao', 'soi'], n: 10, hp: [5, 9], atk: 6 },
    boss: { name: 'Tà Tu Sát Thủ U Nguyên', m: 'lambao', s: 1.4, tint: [0.6, 0.5, 0.65], hp: 35, atk: 9 },
    npc: { name: 'U Ảnh Cổ Tu', line: '"Sát khí không phải để giữ, mà để hóa thành lực."', reward: 20, tint: [0.7, 0.7, 0.9] },
    goal: 'Hạ tà tu U Nguyên, rồi gặp U Ảnh Cổ Tu.',
    story: 'Núi đá tối và sương tím xám, từng là chiến trường cổ. Lạc Nam rèn thực chiến giữa tà tu và sát thủ.',
    unlock: 'Tích Sát Khí (hạ địch tăng sức công)' },

  { id: 'hoc', name: 'Thánh Linh Học Phủ', range: 'Chương 111–161', map: 1, pin: [55, 42], seed: 20240603,
    ground: [0.52, 0.6, 0.44],
    decor: [['sakura0', 6, 1.0], ['sakura1', 6, 1.0], ['lantern', 8, 1], ['flower0', 20, 1], ['grass1', 20, 1], ['shrub1', 6, 1], ['gate', 1, 0.5]],
    mons: { kinds: ['bangho', 'tho', 'huou'], n: 9, hp: [6, 10], atk: 6 },
    boss: { name: 'Thiên Kiêu Học Phủ', m: 'hoaho', s: 1.3, tint: [1.1, 1.0, 0.9], hp: 45, atk: 9 },
    npc: { name: 'Viện Trưởng Linh Hà', line: '"Kỷ Nguyên Trống đã được ghi trên bảng đá kia. Đọc đi."', reward: 25, tint: [1.0, 0.9, 1.2] },
    goal: 'Thắng thiên kiêu trong đấu trường, rồi gặp Viện Trưởng Linh Hà.',
    story: 'Trung tâm học thuật lớn nhất lục địa trung tâm. Lạc Nam thi đấu xếp hạng và tìm hiểu về Kỷ Nguyên Trống.',
    unlock: 'Đấu trường 1v1, kỹ năng phái sinh, danh vọng' },

  { id: 'haichau', name: 'Hải Châu Đại Lục', range: 'Chương 162–268', map: 1, pin: [75, 45], seed: 20240604,
    ground: [0.8, 0.74, 0.55],
    decor: [['shrub2', 10, 1.1], ['rock5', 8, 1], ['bamboo', 4, 0.5], ['grass2', 16, 1], ['chest', 2, 1.2]],
    mons: { kinds: ['bangho', 'gau', 'heo'], n: 9, hp: [7, 11], atk: 7 },
    boss: { name: 'Hộ Pháp Hải Châu', m: 'heo', s: 1.9, tint: [0.9, 1.0, 1.1], hp: 55, atk: 10 },
    npc: { name: 'Hải Các Chủ', line: '"Linh khí quần đảo này, ngươi cứ lấy."', reward: 25, tint: [0.8, 1.0, 1.2] },
    goal: 'Hạ hộ pháp Hải Châu, rồi gặp Hải Các Chủ.',
    story: 'Quần đảo với hải trình linh mạch. Các tông môn ven biển tranh đoạt bí cảnh. Lạc Nam đột phá Kim Đan Kỳ.',
    unlock: 'Kim Đan Kỳ, nền tảng Thể Tu' },

  { id: 'hoangsa', name: 'Hoàng Sa Đại Lục', range: 'Chương 269–340', map: 1, pin: [40, 78], seed: 20240605,
    ground: [0.88, 0.74, 0.44],
    decor: [['rock3', 14, 1.2], ['rock0', 6, 0.9], ['shrub0', 4, 1], ['chest', 2, 1.1], ['sword', 4, 1.0]],
    mons: { kinds: ['soi', 'heo', 'gau'], n: 9, hp: [7, 12], atk: 8 },
    boss: { name: 'Cường Giả Du Mục', m: 'huou', s: 1.5, tint: [1.0, 0.85, 0.6], hp: 60, atk: 11 },
    npc: { name: 'Sa Hải Lữ Nhân', line: '"Cổ ấn dưới cát vàng, đào lên mà dùng."', reward: 25, tint: [1.2, 1.0, 0.7] },
    goal: 'Hạ cường giả du mục, rồi gặp Sa Hải Lữ Nhân.',
    story: 'Sa mạc vàng cam, cồn cát, hẻm vực và tàn tích cổ điện. Lữ đoàn du mục mai phục đoàn lữ hành.',
    unlock: 'Dị thuộc tính, tăng thân pháp' },

  { id: 'bangthien', name: 'Băng Thiên Đại Lục', range: 'Chương 341–390', map: 1, pin: [45, 12], seed: 20240606,
    ground: [0.86, 0.91, 0.95],
    decor: [['spruce2', 12, 1.1], ['rock2', 10, 1.1, [1.1, 1.15, 1.25]], ['crystal', 6, 0.9, [0.8, 1.1, 1.3]], ['bamboo', 0, 0.5]],
    mons: { kinds: ['tuyetbao', 'gau', 'soi'], n: 9, hp: [8, 12], atk: 9 },
    boss: { name: 'Băng Nguyên Lãnh Chủ', m: 'tuyetbao', s: 1.7, tint: [0.8, 1.0, 1.3], hp: 70, atk: 12 },
    npc: { name: 'Hàn Băng Tiên Linh', line: '"Tẩy tủy trong hàn băng, đạo tâm sẽ vững."', reward: 30, tint: [0.7, 1.0, 1.3] },
    goal: 'Hạ lãnh chủ băng nguyên, rồi gặp Hàn Băng Tiên Linh.',
    story: 'Băng nguyên lạnh vĩnh cửu, còn dấu vết lôi kiếp của cường giả tiền sử. Lạc Nam tẩy tủy và làm chủ Bạch Nguyệt Đoạt Hồn Nhãn.',
    unlock: 'Bạch Nguyệt Đoạt Hồn Nhãn đầy đủ' },

  { id: 'manghoang', name: 'Man Hoang & Huyết Giới', range: 'Chương 391–540', map: 1, pin: [87, 35], seed: 20240607,
    ground: [0.26, 0.42, 0.24], ally: true,
    decor: [['oak1', 10, 1.2], ['bamboo', 16, 0.5], ['fern1', 20, 1], ['shrub0', 12, 1.1], ['spruce0', 6, 1.1], ['mush1', 10, 1.1]],
    mons: { kinds: ['hoaho', 'lambao', 'soi', 'heo'], n: 10, hp: [8, 14], atk: 9 },
    boss: { name: 'Huyết Dị Yêu Hoàng', m: 'rong', s: 0.8, tint: [1.2, 0.7, 0.6], hp: 90, atk: 13 },
    npc: { name: 'Tiểu Tinh', line: '"Ngươi mạnh hơn bọn Yêu Hoàng. Ta theo ngươi."', reward: 30, tint: [1.2, 1.1, 0.8] },
    goal: 'Hạ Huyết Dị Yêu Hoàng, rồi gặp Tiểu Tinh để khế ước.',
    story: 'Hoang dã với núi lửa dung nham và rừng nguyên sinh. Lạc Nam thí luyện sinh tử và lập khế ước chiến thú.',
    unlock: 'Chiến Thú Khế Ước (Tiểu Tinh), đồng hành qua các chương sau' },

  { id: 'dokiep', name: 'Cổ Trận Độ Kiếp', range: 'Chương 541–603', map: 1, pin: [50, 60], seed: 20240608,
    ground: [0.3, 0.2, 0.36],
    decor: [['crystal', 10, 1.1, [0.9, 0.7, 1.3]], ['rock1', 12, 1.2], ['spruce1', 6, 1.0], ['lantern', 6, 1], ['sword', 4, 1.0]],
    mons: { kinds: ['hoaho', 'soi', 'tuyetbao'], n: 10, hp: [8, 14], atk: 10 },
    boss: { name: 'Lạc Gia Trưởng Lão & Yêu Hoàng', m: 'langvuong', s: 0.9, tint: [1.0, 0.85, 0.75], hp: 100, atk: 13 },
    boss2: { name: 'Độ Kiếp Lôi Linh (Tâm Ma)', m: 'rong', s: 1.0, tint: [0.7, 0.8, 1.25], hp: 80, atk: 15 },
    npc: { name: 'Tiểu Tinh', line: '"Cộng hưởng khế ước. Ta sẽ đứng cạnh ngươi."', reward: 0, tint: [1.2, 1.1, 0.8] },
    goal: 'Hạ trưởng lão và Yêu Hoàng, rồi vượt Độ Kiếp Lôi Linh.',
    story: 'Lạc Nam thanh toán ân oán với Lạc gia và yêu tộc, rồi vượt Cổ Trận Độ Kiếp để mở cổng phi thăng sang Map 2.',
    unlock: 'Hoàn tất Độ Kiếp Kỳ, mở cổng sang Map 2' },

  // ----- Map 2 (khung thiết kế) -----
  { id: 'bienTM', name: 'Vùng biên Tiên – Ma', range: 'Map 2', map: 2, pin: null, seed: 20240609, note: 'khung thiết kế', ground: [0.36, 0.3, 0.42],
    decor: [['rock4', 10, 1.2], ['shrub1', 8, 1], ['spruce2', 6, 1]], mons: { kinds: ['hoaho', 'soi', 'gau'], n: 10, hp: [10, 14], atk: 10 },
    boss: { name: 'Đội Tiên Phong Tiên/Ma', m: 'langvuong', s: 1.0, tint: [1.2, 1.1, 1.3], hp: 100, atk: 14 },
    npc: { name: 'Tuế Nguyệt Nữ Đế', line: '"Cổng này mở cho ngươi. Bên kia rất nguy hiểm."', reward: 30, tint: [1.3, 1.2, 1.4] },
    goal: 'Dựng cứ điểm, hạ đội tiên phong.', story: 'Dải địa hình kẹp giữa Tiên và Ma, nơi phục kích và chiếm cứ điểm.', unlock: 'Mở tuyến tiếp tế' },
  { id: 'vayham', name: 'Vây hãm Nhất Thế Cung', range: 'Map 2', map: 2, pin: null, seed: 20240610, note: 'khung thiết kế', ground: [0.3, 0.28, 0.28],
    decor: [['rock1', 12, 1.2], ['lantern', 6, 1], ['gate', 1, 0.5]], mons: { kinds: ['lambao', 'hoaho', 'heo'], n: 12, hp: [10, 15], atk: 11 },
    boss: { name: 'Long Ngạo Thiên', m: 'rong', s: 1.0, tint: [1.2, 0.9, 0.5], hp: 130, atk: 16 },
    boss2: { name: 'Ma Long Tộc Trưởng', m: 'langvuong', s: 1.1, tint: [0.8, 0.6, 1.0], hp: 120, atk: 16 },
    npc: { name: 'Nhất Thế Cung Chủ Sự', line: '"Thủ thành đến cùng, bên ngoài đang chờ."', reward: 30, tint: [1.0, 1.0, 1.2] },
    goal: 'Thủ thành, hạ Long Ngạo Thiên và Ma Long Tộc Trưởng.', story: 'Liên minh vây hãm Nhất Thế Cung.', unlock: 'Phá thế vây hãm' },
  { id: 'tranhdoat', name: 'Tranh đoạt Tinh hệ', range: 'Map 2', map: 2, pin: null, seed: 20240611, note: 'khung thiết kế', ground: [0.42, 0.4, 0.5],
    decor: [['crystal', 8, 1.0], ['rock0', 10, 1.1], ['shrub2', 6, 1]], mons: { kinds: ['gau', 'hoaho', 'tuyetbao'], n: 11, hp: [11, 16], atk: 12 },
    boss: { name: 'Thiên Kiêu / Tộc Trưởng cấp cao', m: 'langvuong', s: 1.2, tint: [1.0, 0.9, 1.2], hp: 110, atk: 15 },
    npc: { name: 'Thương Hội Tinh Không', line: '"Tin tình báo đổi lấy tài nguyên, ngươi có muốn không?"', reward: 30, tint: [1.1, 1.0, 0.8] },
    goal: 'Chiếm bí cảnh, hạ thiên kiêu cấp cao.', story: 'Tranh đoạt tài nguyên và bí cảnh giữa các tinh hệ.', unlock: 'Giữ danh sách chư hầu' },
  { id: 'quyetchien', name: 'Quyết chiến Nhất Thế', range: 'Map 2', map: 2, pin: null, seed: 20240612, note: 'khung thiết kế', ground: [0.5, 0.45, 0.42],
    decor: [['rock3', 10, 1.2], ['lantern', 8, 1], ['sword', 6, 1.1]], mons: { kinds: ['soi', 'hoaho'], n: 8, hp: [12, 16], atk: 12 },
    boss: { name: 'Thiên Đế', m: 'rong', s: 1.3, tint: [1.3, 1.2, 0.6], hp: 160, atk: 18 },
    boss2: { name: 'Ma Đế', m: 'rong', s: 1.3, tint: [0.6, 0.4, 0.9], hp: 160, atk: 18 },
    npc: { name: 'Thê tử Nhất Thế Cung', line: '"Chàng làm được. Chúng ta đứng cạnh nhau."', reward: 40, tint: [1.2, 1.0, 1.1] },
    goal: 'Hạ Thiên Đế và Ma Đế, chốt Nhất Thế Chi Chủ.', story: 'Trận quyết chiến cuối Map 2.', unlock: 'Mở cổng sang Map 3' },

  // ----- Map 3 (khung thiết kế) -----
  { id: 'thanhcanh', name: 'Tầng Thánh Cảnh', range: 'Map 3', map: 3, pin: null, seed: 20240613, note: 'khung thiết kế', ground: [0.8, 0.8, 0.86],
    decor: [['pagoda', 1, 0.4], ['rock5', 10, 1.2], ['lantern', 8, 1]], mons: { kinds: ['tuyetbao', 'bangho'], n: 8, hp: [14, 18], atk: 14 },
    boss: { name: 'Thánh Nhân / Cổ Thần Thủ Hộ', m: 'langvuong', s: 1.3, tint: [1.3, 1.3, 1.1], hp: 180, atk: 18 },
    npc: { name: 'Hậu Thế Ấn Ký', line: '"Phá quy tắc không phải dùng sức, mà dùng hiểu biết."', reward: 40, tint: [1.2, 1.2, 1.3] },
    goal: 'Đúc Pháp Tướng, hạ Thánh Nhân.', story: 'Vùng Pháp Tướng, đạt mức nhất niệm sinh thế giới.', unlock: 'Chí Tôn Pháp Tướng' },
  { id: 'hanhlang', name: 'Hành lang Đạo Phân', range: 'Map 3', map: 3, pin: null, seed: 20240614, note: 'khung thiết kế', ground: [0.5, 0.5, 0.55],
    decor: [['rock2', 14, 1.1], ['crystal', 8, 1.0, [0.9, 0.9, 1.2]]], mons: { kinds: ['hoaho', 'bangho'], n: 8, hp: [14, 18], atk: 15 },
    boss: { name: 'Đạo Tâm Ma Ảnh', m: 'rong', s: 1.1, tint: [0.9, 0.9, 1.2], hp: 200, atk: 19 },
    npc: { name: 'Quy Tắc Người Giữ', line: '"Bốn tầng quy tắc, bốn lần thử thách."', reward: 40, tint: [1.0, 1.0, 1.1] },
    goal: 'Phá bốn tầng quy tắc, hạ Đạo Tâm Ma Ảnh.', story: 'Bốn tầng quy tắc áp lên vạn vật.', unlock: 'Đạo Phân Tứ Cảnh' },
  { id: 'phamket', name: 'Ký ức Phàm Kết', range: 'Map 3', map: 3, pin: null, seed: 20240615, note: 'khung thiết kế', ground: [0.45, 0.35, 0.3],
    decor: [['rock0', 12, 1.1], ['shrub0', 8, 1], ['grass3', 20, 1]], mons: { kinds: ['gau', 'heo'], n: 8, hp: [14, 18], atk: 15 },
    boss: { name: 'Chấp Niệm Cổ Đại', m: 'langvuong', s: 1.2, tint: [0.7, 0.65, 0.6], hp: 210, atk: 20 },
    npc: { name: 'Bóng Lạc gia', line: '"Ngươi có còn nhớ cha nuôi không?"', reward: 40, tint: [0.9, 0.9, 0.9] },
    goal: 'Đối diện chấp niệm, hạ Chấp Niệm Cổ Đại.', story: 'Khảo nghiệm tâm cảnh và Phàm kết.', unlock: 'Hoàn thiện đạo tâm' },
  { id: 'truyenky', name: 'Đỉnh Truyền Kỳ', range: 'Map 3', map: 3, pin: null, seed: 20240616, note: 'khung thiết kế', ground: [0.15, 0.12, 0.2],
    decor: [['crystal', 12, 1.2, [0.7, 0.8, 1.3]], ['lantern', 8, 1], ['sword', 4, 1.1]], mons: { kinds: ['hoaho', 'soi'], n: 8, hp: [16, 20], atk: 18 },
    boss: { name: 'Phong Đô', m: 'rong', s: 1.5, tint: [0.4, 0.5, 0.9], hp: 240, atk: 22 },
    boss2: { name: 'Vệ Âm', m: 'langvuong', s: 1.5, tint: [0.9, 0.4, 0.9], hp: 240, atk: 22 },
    npc: { name: 'Âm Dương Thủ Hộ', line: '"Âm Dương đã dung hợp. Đại Đạo đỉnh phong."', reward: 50, tint: [1.0, 1.0, 1.2] },
    goal: 'Hạ Phong Đô và Vệ Âm trong cấm vực Âm Dương.', story: 'Đối đầu tối cao của chính truyện.', unlock: 'Truyền Kỳ Nhị Cảnh' }
];

const ROSTER = [
  ['Lạc Nam', 'nhân vật chính, thân xác Lạc gia, mù hai mắt', 'đã đọc'],
  ['Kim Nhi', 'khí linh của Bá Chủ Hệ Thống', 'đã đọc'],
  ['Lạc Phá Lôi', 'cha ruột, gia chủ Lạc gia', 'đã đọc'],
  ['Lạc Vũ', 'em trai cùng cha khác mẹ, thiếu chủ', 'đã đọc'],
  ['Lạc Thanh Liệt', 'đại trưởng lão Lạc gia', 'đã đọc'],
  ['Yên Nhược Tuyết', 'nữ tu trọng thương, đồng minh đầu tiên', 'đã đọc (chương 7–9)'],
  ['Hắc Sơn Hùng', 'yêu thú Tam Giai (vợ chồng gấu đen)', 'đã đọc'],
  ['Lạc Vô Trần', 'cựu hộ vệ, chọn nhánh nhiệm vụ', 'tóm tắt'],
  ['Liễu Ngọc', 'mẫu thân Lạc Nam (theo tóm tắt)', 'tóm tắt'],
  ['U Ảnh Cổ Tu', 'hướng dẫn giữ nhịp né hấp thu sát khí', 'tóm tắt'],
  ['Viện Trưởng Linh Hà', 'viện trưởng Học Phủ, ban Linh Tuyền', 'tóm tắt'],
  ['Hải Các Chủ', 'chủ đảo, ban linh khí quần đảo', 'tóm tắt'],
  ['Sa Hải Lữ Nhân', 'lữ nhân sa mạc, cấp cổ ấn', 'tóm tắt'],
  ['Hàn Băng Tiên Linh', 'thực thể băng nguyên, tẩy luyện hàn tủy', 'tóm tắt'],
  ['Tiểu Tinh', 'chiến thú khế ước, đồng hành đến trận cuối', 'tóm tắt'],
  ['Yêu Hoàng Tàn Hồn', 'tàn hồn yêu tộc, thôn phệ huyết tinh', 'tóm tắt']
];

// Bán kính cản theo loại vật thể (nhân với tỉ lệ)
const BLOCK_R = { rock: 1.3, oak: 1.2, spruce: 1.1, sakura: 1.0, pagoda: 4, gate: 2.5, crystal: 0.9, bamboo: 0.7, lantern: 0.5, chest: 0.6, sword: 0.3 };
