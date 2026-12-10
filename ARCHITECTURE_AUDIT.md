# Đánh Giá Kiến Trúc & Lộ Trình Tái Cấu Trúc Chuẩn Thương Mại — Cờ Tỷ Phú Online

> **Ngày kiểm toán:** 10/12/2026  
> **Phạm vi:** Toàn bộ mã nguồn (`src/`, `server.js`, root) và kho tài nguyên (`assets/`) của dự án `d:\cotyphu`  
> **Mục tiêu:** Chuyển đổi dự án từ cấu trúc phát triển nhanh (monolithic prototype) sang **kiến trúc mô-đun chuẩn Senior cấp sản phẩm thương mại** — dễ bảo trì, tối ưu băng thông/RAM, an toàn khi deploy lên Linux Production, và dễ mở rộng tính năng nhiều người phát triển song song.

---

## 1. Tóm Tắt Sức Khỏe Dự Án (Executive Summary)

Qua đo đạc trực tiếp toàn bộ mã nguồn và `14.476` tệp tài nguyên trong dự án hiện tại, có **4 nút thắt kiến trúc nghiêm trọng nhất**:

| Hạng mục | Thực trạng đo được | Mức độ rủi ro | Mục tiêu chuẩn thương mại |
| :--- | :--- | :---: | :--- |
| **God Files (Tệp quá lớn)** | Top 3 tệp (`BoardScene.js`, `server.js`, `admin.js`) chiếm **18.378 dòng** (~856 KB); có **20 tệp vượt 1.000 dòng** | **RẤT CAO** | Không tệp nghiệp vụ nào vượt **400–600 dòng**; mỗi tệp 1 trách nhiệm (SRP) |
| **Kho Assets phình to** | **2.384,56 MB** (`14.476` tệp), trong đó **>1.250 MB (52,4%) là file thiết kế gốc & rác hệ điều hành** (`.eps`, `.psd`, `.kra`, `.ai`, `.unitypackage`, `__MACOSX`, `.DS_Store`) | **RẤT CAO** | **< 120 MB** bằng cách loại bỏ file nguồn thiết kế + đóng gói Texture Atlas (WebP/PNG) |
| **Hoạt ảnh (Animations)** | Load rời từng khung hình PNG (`PNG/PNG Sequences/...`), kèm tên thư mục gốc từ stock (`craftpix-net-381552-...`) và **sai lệch hoa/thường** (`Image`/`image`/`Png`/`png`) | **CAO** (vỡ trên Linux) | Đóng gói Spritesheet/Atlas theo chuẩn `kebab-case`, chỉ giữ đúng 4 clip đang dùng |
| **Âm thanh (`.mp3`)** | **23 tệp `.mp3`**, trong đó **4 tệp thừa (0 tham chiếu)**, trộn lẫn nhạc nền (BGM) và hiệu ứng (SFX), đặt tên thiếu chuẩn (`coin2`, `dice2`, `footstep3`, `buy_1`), `clickSound.js` kiêm Audio Manager | **TRUNG BÌNH** | Tách rõ `assets/audio/bgm/` và `assets/audio/sfx/`, chuẩn hóa `snake_case`, quản lý 100% qua `AudioManager` |

---

## 2. Kiểm Toán Chi Tiết Các Tệp Quá Lớn (God Files) & Giải Pháp Tách Mô-Đun

### 2.1. Bảng xếp hạng các tệp vượt ngưỡng cần ưu tiên xử lý

> **Quy chuẩn Senior:**
> - **Mức ĐỎ (Khẩn cấp — > 2.000 dòng):** Bắt buộc tách ngay; mọi thay đổi đều dễ gây lỗi dây chuyền và xung đột Git.
> - **Mức CAM (Ưu tiên 2 — 1.000–2.000 dòng):** Cần tách phần View/UI, State và API thành mô-đun con.
> - **Mức VÀNG (Theo dõi — 600–1.000 dòng):** Tách phần CSS/Template/Config ra khỏi logic điều khiển.

| STT | Tệp hiện tại | Số dòng | Dung lượng | Mức độ | Vấn đề cốt lõi |
| :---: | :--- | :---: | :---: | :---: | :--- |
| 1 | `src/scenes/BoardScene.js` | **7.196** | 319,7 KB | **ĐỎ** | Ôm trọn 478 khối hàm: render bản đồ, di chuyển, xúc xắc, kỹ năng, Tarot, Quiz, nhà/thuế, socket, VFX, âm thanh, HUD, modal |
| 2 | `server.js` | **5.790** | 255,4 KB | **ĐỎ** | Chứa >107 route HTTP + toàn bộ Socket.IO game loop, luật chơi, Tarot, Bot AI, thanh toán, phòng chơi dù đã có thư mục `src/server/` |
| 3 | `src/admin/admin.js` | **5.392** | 280,6 KB | **ĐỎ** | Toàn bộ Dashboard Admin (83+ hàm toàn cục) nằm trong 1 tệp script phẳng, không tách ES Module theo tab nghiệp vụ |
| 4 | `src/scenes/LobbyScene.js` | **2.231** | 100,1 KB | **ĐỎ** | Trộn lẫn sảnh chính, hồ sơ, đổi avatar, top rank, modal cài đặt, hiệu ứng nền, nhạc nền |
| 5 | `src/scenes/RoomScene.js` | **1.984** | 89,3 KB | **CAM** | Chứa cả slot người chơi, chat DOM, mời bạn bè, đổi chỗ, sẵn sàng, đồng bộ socket |
| 6 | `src/scenes/ShopScene.js` | **1.693** | 85,3 KB | **CAM** | 4 tab (Nhân vật, Trang phục, Phông nền, Avatar) + mua hàng + nạp Ecoin nằm chung 1 class |
| 7 | `src/scenes/components/PowerDiceSystem.js` | **1.615** | 69,3 KB | **CAM** | Gộp cả render xúc xắc 3D Canvas, vật lý nảy/lăn, skin palette và thanh lực tung |
| 8 | `src/scenes/RoomListScene.js` | **1.550** | 69,4 KB | **CAM** | Chứa danh sách phòng, lọc bậc, modal Tạo Phòng, modal Chơi Nhanh, hệ thống dựng modal Phaser |
| 9 | `src/scenes/TarotScene.js` | **1.456** | 70,6 KB | **CAM** | Chứa cả lưới phân trang 4×2, render texture LV/sao/xúc xắc 3D, nút ruy-băng tím, 2 slot trang bị |
| 10 | `src/utils/tarotShowcaseModal.js` | **1.386** | 52,1 KB | **CAM** | Trộn CSS nội tuyến + dữ liệu mô tả 10 thẻ + 10 kịch bản hoạt hình Canvas 2D trong 1 tệp |
| 11 | `src/scenes/RatingScene.js` | **1.379** | 57,7 KB | **CAM** | Xếp hạng + bảng đấu + phần thưởng gộp chung |
| 12 | `src/scenes/components/TarotUpgradeModal.js` | **1.201** | 46,1 KB | **CAM** | Trộn CSS lớn + VFX nâng cấp + Canvas badge helper + logic gọi API |
| 13 | `src/scenes/BagScene.js` | **1.191** | 62,7 KB | **CAM** | Lặp nhiều code dựng lưới thẻ & preview nhân vật tương tự `ShopScene.js` |
| 14 | `src/server/services/assetUpload.service.js` | **1.176** | 55,6 KB | **CAM** | Xử lý quá nhiều loại tài nguyên (map, lobby, NPC, scene, bg, icon) chung 1 service |
| 15 | `src/utils/supportModal.js` | **1.080** | 44,4 KB | **CAM** | Trộn CSS dài (~600 dòng) + Chat AI + Ticket list + Ticket detail + CSAT |
| 16 | `src/utils/matchResultOverlay.js` | **1.040** | 45,3 KB | **CAM** | Gộp bảng kết quả trận + hệ thống mở 3 hộp quà + popup phần thưởng |
| 17 | `src/server/services/payos.service.js` | **1.038** | 45,0 KB | **CAM** | Gộp gọi API PayOS, webhook ký số, cộng Ecoin, lịch sử giao dịch |
| 18 | `src/server/routes/admin.routes.js` | **1.032** | 48,0 KB | **CAM** | Tất cả route quản trị nhồi chung 1 router thay vì chia theo domain |
| 19 | `src/scenes/components/FriendPanel.js` | **1.011** | 46,6 KB | **CAM** | Gộp cả 3 tab bạn bè, tìm kiếm, lời mời và khung vẽ UI |
| 20 | `src/scenes/components/TarotModalSystem.js` | **944** | 46,7 KB | **VÀNG** | Gộp UI chọn thẻ trong ván + 4 chế độ chọn mục tiêu (đối thủ, phá nhà, hoán đổi, bảo vệ) |

---

### 2.2. Bản Thiết Kế Tách 4 "Siêu Tệp" (God Files)

#### A. Tách `src/scenes/BoardScene.js` (7.196 dòng → Scene điều phối ~450 dòng + 8 Controller chuyên biệt)

```mermaid
flowchart TD
    BS["BoardScene.js (~450 dòng)<br/>Lifecycle: preload / create / shutdown"]
    BS --> NET["board/BoardSocketController.js<br/>Lắng nghe & phát sự kiện Socket.IO"]
    BS --> MAP["board/BoardMapRenderer.js<br/>Vẽ ô đất, nhà cấp 1-3, tinh cầu, bảng giá"]
    BS --> MOV["board/BoardMovementController.js<br/>Hoạt ảnh nhân vật nhảy từng ô, tele, xoay hướng"]
    BS --> VFX["board/BoardVfxManager.js<br/>Hiệu ứng xu bay, phá nhà, khiên, bão lửa/nước, floating text"]
    BS --> HUD["board/BoardHudManager.js<br/>Thẻ người chơi 4 góc, đồng hồ lượt, tiền, ELO"]
    BS --> ACT["board/BoardActionModals.js<br/>Popup mua đất, nâng nhà, trả thuế, Quiz, Cơ hội"]
    BS --> SKL["board/BoardSkillOrchestrator.js<br/>Kết nối CharSkillWidget + TarotModalSystem"]
    BS --> AST["board/BoardAssetLoader.js<br/>Nạp động đúng skin & animation của 2-4 người trong ván"]
```

- **Nguyên tắc giao tiếp:** Các controller không gọi chéo lung tung mà giao tiếp qua **`BoardStateStore`** (trạng thái bất biến/tập trung của ván đấu) và **`scene.events`** (Event Bus có sẵn của Phaser).

#### B. Tách `server.js` (5.790 dòng → Entry point ~120 dòng)

Hiện tại dự án **đã có sẵn** thư mục `src/server/routes/`, `src/server/services/`, `src/server/repositories/`, `src/server/handlers/`, `src/server/socket/`, nhưng phần lớn logic cốt lõi vẫn nằm nguyên trong `server.js`. Cần đưa toàn bộ về đúng tầng kiến trúc **Layered Architecture**:

```text
server.js                          (~120 dòng: khởi tạo Express, Socket.IO, đăng ký routes/sockets, graceful shutdown)
src/server/
├── game/                          (MỚI — Tách toàn bộ Game Engine khỏi server.js)
│   ├── GameStateManager.js        (Quản lý Map<roomId, GameState>, vòng đời trận)
│   ├── TurnEngine.js              (Lượt chơi, tung xúc xắc, bước đi, ô đặc biệt, phá sản)
│   ├── PropertyEngine.js          (Mua đất, nâng cấp nhà, tính thuế, thế chấp, độc quyền)
│   ├── TarotEffectEngine.js       (Strategy Pattern cho 10 thẻ Tarot — 1 file hoặc 1 map handler gọn)
│   ├── CharacterSkillEngine.js    (Xử lý nội tại & chủ động của nhân vật)
│   ├── RewardSettlement.js        (Tính thắng/thua, ELO, Ecoin, hộp quà cuối trận)
│   └── BotTurnRunner.js           (Kết nối src/server/ai/ chạy bot tự động)
├── socket/
│   ├── index.js                   (Khởi tạo & xác thực JWT cho Socket.IO)
│   ├── lobby.socket.js            (Online status, chat sảnh, lời mời phòng)
│   ├── room.socket.js             (Tạo phòng, vào/ra phòng, đổi chỗ, sẵn sàng, bắt đầu)
│   └── game.socket.js             (Tung xúc xắc, mua đất, dùng Tarot, dùng skill, đầu hàng)
├── routes/
│   ├── index.js                   (Gom và mount toàn bộ router con)
│   ├── auth.routes.js
│   ├── user.routes.js             (Hồ sơ, túi đồ, trang bị nhân vật/skin/bg/avatar)
│   ├── shop.routes.js             (Mua vật phẩm)
│   ├── tarot.routes.js            (Danh sách thẻ, trang bị, nâng cấp Lv1 -> Lv2)
│   ├── room.routes.js
│   ├── payos.routes.js
│   ├── support.routes.js
│   └── admin/                     (Tách admin.routes.js 1.032 dòng thành 5 file con)
│       ├── users.admin.routes.js
│       ├── economy.admin.routes.js
│       ├── assets.admin.routes.js
│       ├── gameConfig.admin.routes.js
│       └── support.admin.routes.js
```

#### C. Tách `src/admin/admin.js` (5.392 dòng) & `admin.css` (1.296 dòng)

Chuyển `<script src="src/admin/admin.js">` sang `<script type="module" src="src/admin/main.js">` và tách theo từng phân hệ quản trị:

```text
src/admin/
├── main.js                        (Router tab, auth guard, khởi tạo)
├── core/
│   ├── apiClient.js               (Fetch wrapper tự gắn token, xử lý 401/403, toast)
│   └── uiHelpers.js               (Table, modal, badge, format tiền/ngày)
├── modules/
│   ├── dashboard.module.js        (Tổng quan KPI, biểu đồ)
│   ├── users.module.js            (Quản lý tài khoản, ban/mute, cộng/trừ Ecoin)
│   ├── transactions.module.js     (Đơn nạp PayOS, đối soát)
│   ├── gameConfig.module.js       (Cấu hình xúc xắc, kỹ năng, Tarot, Quiz)
│   ├── assets.module.js           (Quản lý Map, Lobby, NPC, Phông nền)
│   └── support.module.js          (Xử lý Ticket CSKH & SLA)
└── styles/                        (Tách admin.css thành tokens.css, layout.css, components.css)
```

#### D. Loại bỏ trùng lặp UI & gom Design System dùng chung

Hiện tại nhiều file (`LobbyScene`, `ShopScene`, `BagScene`, `TarotScene`, `RoomListScene`, `TarotUpgradeModal`, `tarotShowcaseModal`, `supportModal`, `vipBadge`) đang **copy-paste lại cùng một đoạn CSS** (khung kem lanh, thanh tiêu đề xanh lá caro, nút Candy 3D, huy hiệu Jelly 3D, badge chữ LV nghiêng, ngôi sao 3D):

- **Tạo `src/ui/styles/game-modals.css`** (nhúng 1 lần trong `index.html`): Chứa toàn bộ class chuẩn dùng chung (`.gm-overlay`, `.gm-panel-cream`, `.gm-header-green`, `.gm-teal-well`, `.gm-recessed-tray`, `.gm-btn-candy`, `.gm-jelly-badge`, `.gm-close-btn`).
  - Lập tức cắt giảm **~1.500–2.000 dòng CSS trùng lặp** trong `supportModal.js`, `tarotShowcaseModal.js`, `TarotUpgradeModal.js`, `payosModal.js`, `vipBadge.js`, `rankingModal.js`, `matchResultOverlay.js`!
- **Tạo `src/ui/canvas/tarotCardRenderer.js`**: Dùng chung 1 nguồn duy nhất cho `getLvBadgeInfo`, `getGoldenStarUrl`, `getMiniGameDiceTexture` giữa `TarotScene`, `TarotUpgradeModal` và `tarotShowcaseModal`.
- **Tạo `src/scenes/shared/BaseCatalogScene.js`**: Tách phần dùng chung (lưới item phân trang, thanh tab thư mục, hộp preview nhân vật + kỹ năng Style 4) giữa `ShopScene.js` (1.693 dòng) và `BagScene.js` (1.191 dòng) → giảm hơn **40% code lặp**.

---

## 3. Kiểm Toán Kho Tài Nguyên & Hoạt Ảnh (`assets/` — 2,38 GB)

### 3.1. Phân tích dung lượng thực tế (14.476 tệp = 2.384,56 MB)

| Định dạng | Số tệp | Dung lượng | Dùng khi chạy game? | Đánh giá Senior |
| :--- | :---: | :---: | :---: | :--- |
| `.png` | 12.848 | **1.124,01 MB** | Một phần (~25%) | Quá nặng vì lưu rời từng frame sequence chưa nén & chứa ~75% animation không dùng |
| `.eps` | 923 | **440,48 MB** | **KHÔNG** | File vector Adobe Illustrator gốc — **xóa khỏi repo runtime ngay** |
| `.psd` | 34 | **362,69 MB** | **KHÔNG** | File Photoshop gốc — **xóa khỏi repo runtime ngay** |
| `.kra` | 12 | **258,87 MB** | **KHÔNG** | File Krita gốc — **xóa khỏi repo runtime ngay** |
| `.ai` | 68 | **138,25 MB** | **KHÔNG** | File Illustrator gốc — **xóa khỏi repo runtime ngay** |
| `.gif` | 32 | **26,27 MB** | **KHÔNG** | Ảnh preview của gói stock — **xóa khỏi repo runtime** |
| `.scml` | 50 | **14,73 MB** | **KHÔNG** | File project Spriter — **xóa khỏi repo runtime** |
| `.unitypackage` | 27 | **6,85 MB** | **KHÔNG** | Gói Unity không liên quan Phaser — **xóa ngay** |
| `.db` / `.DS_Store` / `._*` / `__MACOSX` | >200 | **2,64 MB** | **KHÔNG** | Rác macOS & Windows `Thumbs.db` — **xóa + chặn trong `.gitignore`** |
| `.spine` / `.moho` / `.txt` / `.url` | 140 | **0,41 MB** | **KHÔNG** | File nguồn Spine/Moho & link quảng cáo stock — **xóa** |
| `.jpg` | 5 | **6,48 MB** | Một phần | Cần tối ưu sang WebP (< 300 KB/ảnh) |
| `.mp3` | 23 | **1,92 MB** | 19/23 tệp | Nhẹ, nhưng cần chuẩn hóa thư mục & tên tệp (xem Mục 4) |

> **Kết luận chấn động:** Chỉ riêng việc **di dời file thiết kế gốc (`.eps`, `.psd`, `.kra`, `.ai`, `.scml`, `.unitypackage`, `__MACOSX`, `Vector Parts`) sang kho lưu trữ thiết kế riêng** (Google Drive / NAS / repo `art-source` tách biệt) đã giảm ngay **~1,25 GB** mà **không ảnh hưởng 1 dòng code nào**!

---

### 3.2. Các lỗi nghiêm trọng về tổ chức Hoạt Ảnh (Animations)

1. **Lãng phí 75% dung lượng PNG Sequences trong `assets/characters/` (1.591,93 MB / 12.032 tệp):**
   - Mỗi bộ skin nhân vật đang chứa tới **17–18 thư mục hoạt ảnh** (`Dying`, `Falling Down`, `Hurt`, `Idle`, `Idle Blinking`, `Jump Loop`, `Jump Start`, `Kicking`, `Run Slashing`, `Run Throwing`, `Running`, `Slashing`, `Slashing in The Air`, `Sliding`, `Throwing`, `Throwing in The Air`, `Walking`, `Vector Parts`).
   - Kiểm tra trực tiếp trong `BoardScene.js`, `RoomScene.js`, `BagScene.js`, `ShopScene.js`: Game **chỉ sử dụng đúng 4 bộ hoạt ảnh**:
     - `Idle` (Bàn cờ)
     - `Idle Blinking` (Phòng chờ, Túi đồ, Cửa hàng, Thầy giáo)
     - `Run Throwing` (Di chuyển trên bàn cờ)
     - `Hurt` (Trúng bẫy/trừ tiền)
   - Ngoài ra còn có **18–20 bộ hiệu ứng** trong `assets/resources/Effect/Flame/flame1..9` và `Water/Water1..10` (~600+ MB), nhưng `BoardScene.js` chỉ thực sự nạp **`Water4/Png`** và **`Flame/flame2/png`**!
2. **Đường dẫn chứa khoảng trắng, viết hoa/thường lộn xộn và tên gốc từ trang tải stock — NGUY CƠ VỠ 100% KHI DEPLOY LINUX:**
   - Ví dụ thực tế đang nằm trong `BoardScene.js`:
     - `./assets/characters/craftpix-net-381552-free-water-and-fire-magic-sprite-vector-pack/...`
     - `./assets/characters/Fantasy_Monster/Devil Leader/PNG/PNG Sequences/Front - Idle Blinking/...`
     - `Effect/Water/Water1/Image` vs `Water2` (`water2/image`) vs `Water4/Images` vs `Flame/flame7/IMAGES1` vs `Spine`/`spine` vs `Png`/`png`!
   - Trên Windows (case-insensitive) vẫn chạy được, nhưng khi đưa lên máy chủ **Linux / Docker / Nginx / CDN (case-sensitive)** sẽ báo lỗi **404 hàng loạt**.
3. **Hiệu năng mạng & GPU bị nghẽn khi load từng khung hình lẻ:**
   - Nạp 4 nhân vật × 3 hoạt ảnh × 12–18 khung hình = **~150–200 HTTP request PNG lẻ** mỗi lần vào ván đấu, đồng thời làm phân mảnh bộ nhớ WebGL texture (tăng draw calls).
4. **File gốc thừa nằm rải rác ngay thư mục gốc (`d:\cotyphu\`):**
   - `phaser.js` (**7,67 MB** bản development chưa nén — production chỉ cần `phaser.min.js` ~1,2 MB hoặc import qua bundler!).
   - Hàng loạt ảnh nền chưa rõ mục đích ở `assets/` (`nen_1.png` 2 MB, `nen_2.png` 5,6 MB, `nen_23.png` 2,35 MB, `nen_234.png` 2,25 MB, `nen_24.png` 2,44 MB, `nen_game.png` 3,1 MB, `nen_trochoi2.jpg` 2,9 MB) — cần kiểm tra tham chiếu và chuyển đổi sang `.webp` (< 250 KB mỗi ảnh).

---

### 3.3. Giải pháp chuẩn hóa Hoạt Ảnh & Tài Nguyên (Commercial Asset Pipeline)

1. **Tách biệt 2 kho (Repo Boundary):**
   - `art-source/` (ngoài repo chạy web, không deploy lên server): lưu `.psd`, `.ai`, `.eps`, `.kra`, `.spine`, `.unitypackage`, toàn bộ PNG gốc độ phân giải cao.
   - `assets/` (chỉ chứa runtime assets đã tối ưu, đặt tên `lowercase_snake_case` hoặc `kebab-case`, **không khoảng trắng, không ký tự đặc biệt, không dấu tiếng Việt**).
2. **Đóng gói hoạt ảnh thành Texture Atlas (Spritesheet JSON + WebP/PNG):**
   - Dùng `free-tex-packer-core` hoặc script Node (`sharp` + packer) tự động gộp mỗi skin nhân vật thành **1 file `.webp` + 1 file `.json`** (chỉ gom đúng 4 animation: `idle`, `blink`, `run`, `hurt`, resize về đúng kích thước hiển thị tối đa ~`256×256`px/frame).
   - **Hiệu quả:** Giảm từ **~180 HTTP requests → 4 HTTP requests**, dung lượng nhân vật giảm từ **1.591 MB → ~25–35 MB** (giảm **98%**!), tốc độ vào ván tăng 5–10 lần!
3. **Đổi tên sạch các thư mục hoạt ảnh hiệu ứng:**
   - Thay `assets/characters/craftpix-net-381552-free-water-and-fire-magic-sprite-vector-pack/...` → `assets/vfx/magic/fire_arrow.webp` (+ `.json`), `assets/vfx/magic/water_ball.webp` (+ `.json`).
   - Thay `assets/resources/Effect/Water/Water4/Png/` → `assets/vfx/water_burst/` (atlas).
   - Thay `assets/resources/Effect/Flame/flame2/png/` → `assets/vfx/flame_burst/` (atlas).
4. **Quản lý tập trung qua `src/shared/assetManifest.js`:**
   - Không hardcode chuỗi đường dẫn rải rác trong 10 Scene khác nhau; mọi Scene chỉ gọi theo key chuẩn (`ASSETS.vfx.fireArrow`, `ASSETS.characters.golem(skinId)`).

---

## 4. Kiểm Toán Toàn Diện Hệ Thống Âm Thanh (`.mp3`) — Có Cần Đổi Tên & Tổ Chức Lại Không?

### 4.1. Câu trả lời ngắn gọn: **CÓ — NÊN DỌN DẸP, TÁCH BGM/SFX VÀ CHUẨN HÓA TÊN**

Hiện tại dự án có **23 tệp `.mp3` (tổng 1,92 MB)** nằm trong `assets/music/`. Tin rất vui là hệ thống của bạn **đã có sẵn `src/server/services/audioConfig.service.js` và `src/utils/clickSound.js`** làm cầu nối — nên việc đổi tên & tái tổ chức âm thanh **rất an toàn và ít rủi ro** nếu đi qua 1 bảng ánh xạ tập trung!

### 4.2. Các bất cập hiện tại của hệ thống âm thanh

1. **4 tệp `.mp3` chết (0 tham chiếu trong toàn bộ code):**
   - `assets/music/board/buy_2.mp3` (30,0 KB)
   - `assets/music/board/coin.mp3` (32,9 KB)
   - `assets/music/board/dice.mp3` (14,0 KB)
   - `assets/music/board/footstep1.mp3` (40,9 KB)
2. **Trộn lẫn Nhạc nền (BGM) và Hiệu ứng (SFX):**
   - `assets/music/board/game.mp3` (1.255,7 KB — nhạc nền dài) nằm chung thư mục với 16 file SFX ngắn vài KB.
   - Tên thư mục gốc là `assets/music/` trong khi 21/23 file bên trong là **hiệu ứng âm thanh (SFX)** chứ không phải nhạc (music)!
3. **Đặt tên đánh số phiên bản lỗi thời, gây nhầm lẫn cho lập trình viên:**
   - Dùng `coin2.mp3`, `dice2.mp3`, `footstep3.mp3`, `buy_1.mp3`, `click2.mp3` — nhìn tên không biết đâu là bản chính, đâu là bản cũ; thậm chí trùng khái niệm giữa `board/buy_1.mp3` và `shared/buy.mp3`.
   - `lobbyscene.mp3` viết dính không phân cách từ, lại bị **hardcode ở 3 Scene** (`SplashScene.js`, `LoginScene.js`, `LobbyScene.js`) ngoài `audioConfig.service.js`.
4. **Tên mô-đun điều khiển chưa đúng vai trò:**
   - `src/utils/clickSound.js` thực tế đang quản lý **toàn bộ âm thanh toàn game** (nhạc nền + 18 hiệu ứng ván đấu + UI) → nên nâng cấp/đổi tên thành **`src/services/AudioManager.js`** (giữ file wrapper re-export ngắn ở `clickSound.js` trong giai đoạn chuyển tiếp để không vỡ import cũ).

---

### 4.3. Bảng Chuyển Đổi & Đổi Tên Từng Tệp `.mp3` (Chuẩn Thương Mại)

Quy ước đặt tên mới: **`assets/audio/<nhóm>/<tiền_tố>_<hành_động>.mp3`** (100% chữ thường `snake_case`, không số phiên bản thừa như `2`, `3`, `_1`):

| # | Đường dẫn hiện tại | Dung lượng | Trạng thái | Đường dẫn & Tên mới đề xuất | Key chuẩn trong `AudioManager` |
| :---: | :--- | :---: | :---: | :--- | :--- |
| 1 | `assets/music/lobby/lobbyscene.mp3` | 259,5 KB | Đang dùng | `assets/audio/bgm/bgm_lobby.mp3` | `bgm.lobby` |
| 2 | `assets/music/board/game.mp3` | 1.255,7 KB | Đang dùng | `assets/audio/bgm/bgm_board.mp3` *(nén ~128kbps còn ~500 KB)* | `bgm.board` |
| 3 | `assets/music/shared/click.mp3` | 3,9 KB | Đang dùng | `assets/audio/sfx/ui/sfx_ui_click.mp3` | `sfx.ui.click` |
| 4 | `assets/music/shared/click2.mp3` | 2,2 KB | Đang dùng | `assets/audio/sfx/ui/sfx_ui_tab.mp3` *(hoặc `sfx_ui_select.mp3`)* | `sfx.ui.select` |
| 5 | `assets/music/shared/out.mp3` | 3,1 KB | Đang dùng | `assets/audio/sfx/ui/sfx_ui_back.mp3` | `sfx.ui.back` |
| 6 | `assets/music/shared/buy.mp3` | 30,0 KB | Đang dùng | `assets/audio/sfx/ui/sfx_shop_buy.mp3` | `sfx.shop.buy` |
| 7 | `assets/music/shared/use.mp3` | 31,3 KB | Đang dùng | `assets/audio/sfx/ui/sfx_item_equip.mp3` | `sfx.item.equip` |
| 8 | `assets/music/board/start.mp3` | 13,1 KB | Đang dùng | `assets/audio/sfx/board/sfx_match_start.mp3` | `sfx.board.matchStart` |
| 9 | `assets/music/board/dice2.mp3` | 25,7 KB | Đang dùng | `assets/audio/sfx/board/sfx_dice_roll.mp3` | `sfx.board.diceRoll` |
| 10 | `assets/music/board/footstep3.mp3` | 7,2 KB | Đang dùng | `assets/audio/sfx/board/sfx_step.mp3` | `sfx.board.step` |
| 11 | `assets/music/board/buy_1.mp3` | 17,3 KB | Đang dùng | `assets/audio/sfx/board/sfx_property_buy.mp3` | `sfx.board.propertyBuy` |
| 12 | `assets/music/board/coin2.mp3` | 14,3 KB | Đang dùng | `assets/audio/sfx/board/sfx_coin_gain.mp3` | `sfx.board.coinGain` |
| 13 | `assets/music/board/increase.mp3` | 52,1 KB | Đang dùng | `assets/audio/sfx/board/sfx_upgrade_success.mp3` | `sfx.board.upgrade` |
| 14 | `assets/music/board/skill.mp3` | 20,3 KB | Đang dùng | `assets/audio/sfx/board/sfx_char_skill.mp3` | `sfx.board.charSkill` |
| 15 | `assets/music/board/tarot.mp3` | 6,1 KB | Đang dùng | `assets/audio/sfx/board/sfx_tarot_cast.mp3` | `sfx.board.tarotCast` |
| 16 | `assets/music/board/teacher.mp3` | 14,9 KB | Đang dùng | `assets/audio/sfx/board/sfx_npc_teacher.mp3` | `sfx.board.npcTeacher` |
| 17 | `assets/music/board/hunter.mp3` | 54,5 KB | Đang dùng | `assets/audio/sfx/board/sfx_npc_monster.mp3` | `sfx.board.npcMonster` |
| 18 | `assets/music/board/answer.mp3` | 15,9 KB | Đang dùng | `assets/audio/sfx/board/sfx_quiz_correct.mp3` | `sfx.board.quizCorrect` |
| 19 | `assets/music/board/err.mp3` | 20,2 KB | Đang dùng | `assets/audio/sfx/board/sfx_error.mp3` | `sfx.board.error` |
| 20 | `assets/music/board/buy_2.mp3` | 30,0 KB | **KHÔNG DÙNG** | **Xóa** (hoặc lưu vào `art-source/audio-archive/`) | — |
| 21 | `assets/music/board/coin.mp3` | 32,9 KB | **KHÔNG DÙNG** | **Xóa** | — |
| 22 | `assets/music/board/dice.mp3` | 14,0 KB | **KHÔNG DÙNG** | **Xóa** | — |
| 23 | `assets/music/board/footstep1.mp3` | 40,9 KB | **KHÔNG DÙNG** | **Xóa** | — |

> **Lưu ý khi chuyển đổi âm thanh:** Cập nhật đồng bộ `src/server/services/audioConfig.service.js` (và bảng cấu hình âm thanh trong DB nếu Admin có lưu đường dẫn custom) + thay 3 chỗ hardcode `lobbyscene.mp3` trong `SplashScene.js`, `LoginScene.js`, `LobbyScene.js` sang gọi chung `AudioManager.playBgm("bgm.lobby")`.

---

## 5. Kiến Trúc Thư Mục Đích Chuẩn Senior (Target Commercial Structure)

```text
cotyphu/
├── index.html
├── admin.html
├── package.json
├── server.js                          # Entry point gọn (~120 dòng)
├── scripts/                           # Script tự động hóa (pack atlas, migrate DB, check assets)
│   ├── pack-character-atlases.mjs
│   ├── audit-assets.mjs
│   └── migrate.mjs
├── assets/                            # CHỈ CHỨA RUNTIME ASSETS (< 120 MB, 100% lowercase)
│   ├── audio/
│   │   ├── bgm/                       # bgm_lobby.mp3, bgm_board.mp3
│   │   └── sfx/
│   │       ├── ui/                    # sfx_ui_click, sfx_ui_back, sfx_shop_buy...
│   │       └── board/                 # sfx_dice_roll, sfx_step, sfx_tarot_cast...
│   ├── characters/                    # Texture Atlas (1 .webp + 1 .json / skin)
│   │   ├── golem/                     # skin_1.webp, skin_1.json, ...
│   │   └── npcs/                      # teacher.webp, monster.webp, treasure.webp
│   ├── vfx/                           # fire_arrow, water_ball, flame_burst, water_burst (atlas)
│   ├── tarot/                         # lv1/thebai_1..10.webp, lv2/thebai_1..10.webp
│   ├── ui/                            # shared/, lobby/, backgrounds/, avatars/, emoji/
│   └── uploads/                       # Gom custom_maps, custom_lobby, custom_npcs, custom_scenes
└── src/
    ├── shared/                        # Dùng chung Client + Server (Single Source of Truth)
    │   ├── constants/                 # characterCatalog.js, vipTiers.js, tarotMeta.js
    │   ├── assetManifest.js           # Danh mục tập trung toàn bộ đường dẫn ảnh/atlas/audio
    │   └── audioKeys.js               # Khóa âm thanh chuẩn (bgm.*, sfx.*)
    ├── client/                        # (hoặc giữ src/scenes + src/ui)
    │   ├── config.js
    │   ├── main.js
    │   ├── core/                      # AudioManager.js, SocketClient.js, ApiClient.js, Store.js
    │   ├── ui/                        # Design System dùng chung (CSS + Phaser helpers)
    │   │   ├── styles/game-modals.css
    │   │   ├── canvas/                # creamPanel.js, jellyBadge.js, candyButton.js, glassRibbon.js, tarotCardRenderer.js
    │   │   └── modals/                # supportModal/, tarotShowcase/, tarotUpgrade/, payosModal/, matchResult/
    │   └── scenes/
    │       ├── shared/BaseCatalogScene.js
    │       ├── board/                 # BoardScene.js + 8 controllers (Map, Movement, Socket, VFX, HUD...)
    │       ├── lobby/
    │       ├── room/
    │       ├── shop/
    │       ├── bag/
    │       └── tarot/
    ├── admin/                         # Tách ES Modules theo domain (users, economy, assets, support...)
    └── server/
        ├── config/                    # db.js, env.js, logger.js
        ├── middleware/                # auth, rateLimit, errorHandler
        ├── routes/                    # Chia theo từng domain (không nhồi vào server.js)
        ├── socket/                    # lobby.socket.js, room.socket.js, game.socket.js
        ├── game/                      # GameStateManager, TurnEngine, PropertyEngine, TarotEffectEngine...
        ├── services/                  # Business logic thuần túy
        ├── repositories/              # Truy vấn SQL thuần túy (parameterized queries)
        ├── ai/                        # Bot AI
        └── migrations/                # Quản lý schema DB có phiên bản
```

---

## 6. Lộ Trình Thực Hiện An Toàn (5 Giai Đoạn — Không Làm Vỡ Game Đang Chạy)

Nguyên tắc vàng của kỹ sư Senior khi tái cấu trúc dự án đang hoạt động: **Strangler Fig Pattern** (tách từng phần, kiểm thử `node --check` + smoke test từng bước, **không bao giờ đập bỏ viết lại toàn bộ một lúc**).

| Giai đoạn | Nội dung thực hiện | Độ rủi ro | Lợi ích tức thì |
| :---: | :--- | :---: | :--- |
| **Phase 1**<br>*(Dọn dẹp & Giảm 55% dung lượng)* | 1. Sao lưu và di dời toàn bộ `.eps`, `.psd`, `.kra`, `.ai`, `.scml`, `.unitypackage`, `.gif`, `__MACOSX`, `.DS_Store`, `Thumbs.db` ra ngoài repo.<br>2. Cập nhật `.gitignore` chặn vĩnh viễn file thiết kế & log.<br>3. Đổi `phaser.js` (7,67 MB) sang `phaser.min.js` (~1,2 MB).<br>4. Dọn 4 file `.mp3` không dùng và chuyển log sang thư mục `logs/`. | **RẤT THẤP** | Repo nhẹ đi ngay **~1,25 GB**, tải trang nhanh hơn rõ rệt, git nhanh gấp 10 lần |
| **Phase 2**<br>*(Chuẩn hóa Âm thanh & UI Design System)* | 1. Tổ chức `assets/audio/bgm/` & `assets/audio/sfx/`, đổi tên 19 file `.mp3` theo bảng Mục 4.3, cập nhật `audioConfig.service.js` + `AudioManager.js`.<br>2. Gom CSS modal dùng chung vào `src/ui/styles/game-modals.css` và `tarotCardRenderer.js`.<br>3. Tách `tarotShowcaseModal.js` thành `meta.js` + `simulator.js` + `modal.js`. | **THẤP** | Xóa ~1.500 dòng CSS lặp, hết hardcode âm thanh, âm thanh chuẩn hóa 100% |
| **Phase 3**<br>*(Tách `server.js` — 5.790 dòng)* | 1. Rút toàn bộ HTTP routes còn lại trong `server.js` sang `src/server/routes/*`.<br>2. Rút `TarotEffectEngine.js`, `TurnEngine.js`, `PropertyEngine.js` sang `src/server/game/`.<br>3. Rút Socket.IO handlers sang `src/server/socket/{lobby,room,game}.socket.js`.<br>4. Tách `admin.routes.js` và `assetUpload.service.js` theo domain. | **TRUNG BÌNH** | `server.js` từ **5.790 dòng → ~120 dòng**; dễ viết unit test cho luật chơi & thanh toán |
| **Phase 4**<br>*(Tách `BoardScene.js` & `admin.js`)* | 1. Tách `BoardScene.js` (7.196 dòng) theo sơ đồ 8 Controller (`Socket`, `Map`, `Movement`, `VFX`, `HUD`, `Modals`, `Skill`, `AssetLoader`).<br>2. Chuyển `src/admin/admin.js` (5.392 dòng) sang ES Modules theo từng tab.<br>3. Tách `BaseCatalogScene.js` cho `ShopScene` & `BagScene`. | **TRUNG BÌNH** | Xóa bỏ hoàn toàn mọi God File trên Client & Admin; sửa 1 màn không sợ vỡ màn khác |
| **Phase 5**<br>*(Đóng gói Atlas Hoạt Ảnh & Tối ưu Deploy Linux)* | 1. Viết script đóng gói 4 sequence đang dùng (`idle`, `blink`, `run`, `hurt`) của từng nhân vật thành Texture Atlas (`.webp` + `.json`), xóa 14 sequence thừa.<br>2. Đổi tên toàn bộ thư mục hiệu ứng (`craftpix-net-...`, `Water4`, `flame2`) sang `lowercase_snake_case` qua `assetManifest.js`.<br>3. Bật nén gzip/brotli + cache header `immutable` cho `assets/` trên server. | **TRUNG BÌNH** | Kho `assets/` giảm từ **2,38 GB → < 120 MB**, giảm ~90% số HTTP request vào trận, chạy an toàn 100% trên Linux |

---

## 7. Checklist Chuẩn Thương Mại Trước Khi Go-Live Production

- [ ] **Không còn file nào > 600–800 dòng** ở tầng nghiệp vụ chính (`server.js`, `BoardScene.js`, `admin.js`).
- [ ] **Không còn đường dẫn chứa khoảng trắng hoặc viết hoa/thường lẫn lộn** trong `assets/` (kiểm tra bằng script CI chạy kiểm chứng phân biệt hoa/thường như Linux).
- [ ] **Không chứa file thiết kế gốc** (`.psd`, `.ai`, `.eps`, `.kra`, `.unitypackage`, `__MACOSX`) trong thư mục deploy.
- [ ] **Dùng `phaser.min.js`** (hoặc bundle bằng Vite/esbuild) thay vì `phaser.js` 7,67 MB bản dev.
- [ ] **Tất cả âm thanh & hình ảnh đi qua Manifest tập trung** (`audioConfig.service.js`, `assetManifest.js`), không hardcode đường dẫn rải rác trong Scene.
- [ ] **Bổ sung bộ kiểm thử tự động (Unit/Integration Test)** cho các luồng nhạy cảm tiền tệ & luật chơi: đăng nhập/ban, nạp PayOS, mua đồ Shop, nâng cấp Tarot, tính thuế & phá sản trong `TurnEngine`.
