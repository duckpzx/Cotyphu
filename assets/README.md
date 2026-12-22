# Quy Chuẩn Kiến Trúc Tài Nguyên (`assets/`)

Thư mục `assets/` là **kho tài nguyên runtime thuần túy** phục vụ trực tiếp qua HTTP static (`/assets/*`) và Service Worker (`sw.js`). Mọi tệp nguồn thiết kế gốc (`.psd`, `.ai`, `.eps`, `.scml`, `.kra`, gói tải thô `craftpix-net-*`, bản nháp preview) phải đặt ngoài `assets/` (tại `design/`, bị chặn static bởi `server.js` và bỏ qua bởi `.gitignore`).

## 1. Phân loại 9 nhóm miền chức năng (Domain Taxonomy)

| Thư mục | Vai trò Runtime | Quy ước cấu trúc |
| --- | --- | --- |
| `atlases/` | Spritesheet đã biên dịch (WebP + JSON) để tối ưu GPU/HTTP request | `characters/<Char>_<1..3>.{webp,json}`, `vfx/board_vfx.{webp,json}`, `wings/wing-cosmetics-v2.webp` |
| `audio/` | Nhạc nền & hiệu ứng âm thanh chuẩn hóa theo `src/shared/audioCatalog.js` | `bgm/`, `sfx/ui/`, `sfx/board/` |
| `branding/` | Biểu tượng ứng dụng & trang quản trị | `app_icon.png`, `admin_icon.png` |
| `characters/` | Chuỗi frame PNG nhân vật (preview sảnh/shop/hồ sơ) & NPC bản đồ | `<Char>/<Char>_<1..3>/PNG/PNG Sequences/{Idle,Idle Blinking,Hurt,Run Throwing}/` và NPC (`Fantasy_Monster`, `Fantasy_Teacher`, `Fantasy_Treasure`, `Wizard`) |
| `custom/` | Tài nguyên động do Admin Studio tải lên lúc vận hành | `lobby/`, `maps/`, `npcs/`, `scenes/`, `rank-seasons/` |
| `gameplay/` | Vật phẩm & tài nguyên theo chế độ chơi | `avatars/`, `books/`, `dice/`, `emojis/`, `gps/`, `orbs/`, `ruin_raid/{tiles,monsters}/`, `skills/`, `tarot/{lv1,lv2}/` |
| `scenes/` | Ảnh nền toàn màn hình các Scene chính | `bg_<scene>.{png,webp,jpg}` (VD: `bg_board_default.jpg`, `bg_forest_duel.png`, `bg_lab_default.png`) |
| `ui/` | Thành phần giao diện dùng chung & theo màn hình | `backgrounds/`, `lobby/`, `rating/`, `shared/` |
| `vfx/` | Hiệu ứng hình ảnh chuỗi khung hình độc lập | `flame/flame2/`, `magic_pack/`, `water/Water4/` |

## 2. Nguyên tắc kỹ thuật (Senior Guidelines)

1. **Tách biệt tuyệt đối Runtime vs Source**:
   - `assets/` chỉ chứa định dạng trình duyệt tải trực tiếp (`.webp`, `.png`, `.jpg`, `.svg`, `.mp3`, `.json`).
   - Gói vendor thô (`craftpix-net-*`) và ảnh nguồn biên dịch (`wing-source.png`) đặt tại `design/vendor_packs/` và `design/sources/`.
2. **Quy ước đặt tên (Naming Convention)**:
   - Thư mục và tệp mới bắt buộc dùng `lowercase snake_case`, không khoảng trắng, không ký tự có dấu (VD: `assets/gameplay/ruin_raid/tiles/ground_grass.png`, `assets/scenes/bg_forest_duel.png`).
   - Giữ ổn định đường dẫn các thực thể gắn với CSDL (`characters`, `tarot`, `audio`) để bảo đảm tương thích ngược.
3. **Quy trình thêm tài nguyên mới**:
   - **Nhân vật mới**: đặt gói nguồn tại `design/vendor_packs/<pack>/` rồi chạy `python scripts/build-craftpix-character-atlases.py` để xuất atlas vào `assets/atlases/characters/` và frame preview vào `assets/characters/`.
   - **Cánh mới**: cập nhật `design/sources/wings/wing-source.png` rồi chạy `python scripts/build-wing-atlas.py` để xuất `assets/atlases/wings/wing-cosmetics-v2.webp`.
   - **Bất kỳ thay đổi đường dẫn nào**: tăng phiên bản `CACHE_NAME` trong `sw.js` và chạy `npm run build`.
