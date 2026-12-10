// =============================================================================
// src/utils/tarotShowcaseModal.js
// Popup mô phỏng trực quan hiệu ứng Thẻ Bài Tarot — Mẫu B:
// Khung FriendPanel kem lanh + Thanh tiêu đề xanh lá caro + Khay 10 thẻ 2 cột bên trái
// =============================================================================
import { tarotImagePath } from "./tarotLevel.js";

const MODAL_ID = "tarotShowcaseModalOverlay";
const STYLE_ID = "tarotShowcaseModalStyles";

const JELLY_PALETTES = {
  amber:  { top: "#ffedb3", mid: "#d98e24", bot: "#964f06", glowBot: "#ffd97d", lip: "#572a02", border: "#4d2402", stroke: "#3d1a00" },
  gold:   { top: "#fff366", mid: "#ff9900", bot: "#de4500", glowBot: "#ffd95c", lip: "#852200", border: "#731e00", stroke: "#591600" },
  purple: { top: "#f8a8ff", mid: "#aa22f5", bot: "#6d00cc", glowBot: "#ec99ff", lip: "#410080", border: "#390070", stroke: "#2c0059" },
  blue:   { top: "#8ceeff", mid: "#199cf2", bot: "#065ec4", glowBot: "#85ebff", lip: "#04387d", border: "#033373", stroke: "#022659" },
  green:  { top: "#b6ff4d", mid: "#28c90a", bot: "#0c8f04", glowBot: "#8eff66", lip: "#085c02", border: "#0a4f03", stroke: "#083d02" },
  red:    { top: "#ffadc0", mid: "#e82b4d", bot: "#a60b28", glowBot: "#ff8ca3", lip: "#5e0415", border: "#4d0311", stroke: "#3b020c" },
};

const EFFECT_META = {
  skip_turn_enemy: {
    badge: "Khống chế • Chọn đối thủ",
    palette: "red",
    trigger: "Trong lượt của bạn → Chọn 1 đối thủ trên bàn cờ.",
    tip: "Dùng khi đối thủ sắp tới ô Cơ Hội hoặc đang dẫn đầu chuỗi mua đất.",
    phases: ["Chọn đối thủ", "Khóa lượt", "Đối thủ mất lượt kế"],
  },
  extra_roll: {
    badge: "Tăng tốc • Kích hoạt ngay",
    palette: "gold",
    trigger: "Kích hoạt trong lượt để nhận thêm ngay 1 lượt tung xúc xắc.",
    tip: "Kết hợp để bứt tốc mua chuỗi đất cùng màu hoặc thoát nhanh khỏi vùng thuế cao.",
    phases: ["Tung lần 1", "Kích hoạt +1 lượt", "Tung tiếp lần 2"],
  },
  steal_cash_percent: {
    badge: "Kinh tế • Chọn đối thủ",
    palette: "amber",
    trigger: "Chọn 1 đối thủ muốn lấy 20% vàng hiện có (nếu solo 1v1 sẽ tự động lấy luôn không cần chọn).",
    tip: "Trong phòng 3–4 người, hãy chọn người đang giữ nhiều vàng nhất để tối đa hóa lợi ích.",
    phases: ["Chọn mục tiêu (Solo tự lấy)", "Trích 20% vàng đối thủ", "Cộng vào ví bạn"],
  },
  move_forward_range: {
    badge: "Di chuyển • Tiến nhanh",
    palette: "blue",
    trigger: "Kích hoạt để tăng tốc tiến thẳng về phía trước nhiều ô.",
    tip: "Dùng để nhảy qua cụm nhà đắt tiền của địch hoặc về nhanh ô Xuất Phát.",
    phases: ["Tăng tốc", "Lướt qua ô nguy hiểm", "Đáp ô an toàn"],
  },
  tax_multiplier: {
    badge: "Bẫy thuế • Nhân tiền phạt",
    palette: "purple",
    trigger: "Kích hoạt để tăng mạnh tiền thuê khi đối thủ bước vào đất của bạn.",
    tip: "Bật trước khi đối thủ đi vào khu vực có nhiều tinh cầu cấp cao của bạn.",
    phases: ["Địch dẫm đất bạn", "Nhân thuế ×2", "Thu tiền gấp đôi"],
  },
  recover_house_money: {
    badge: "Phòng thủ • Hoàn tiền thuế",
    palette: "green",
    trigger: "Kích hoạt khiên hoàn 100% tiền thuế nếu bạn dẫm vào nhà đối thủ lượt này.",
    tip: "Cứu nguy cực tốt khi sắp bước vào khu phố đắt đỏ của đối phương.",
    phases: ["Kích hoạt khiên", "Dẫm nhà đối thủ", "Hoàn 100% tiền thuế"],
  },
  destroy_enemy_house: {
    badge: "Phá hủy • Chọn nhà đối thủ",
    palette: "red",
    trigger: "Trong lượt của bạn → Bấm trực tiếp vào 1 ô nhà của đối thủ.",
    tip: "Nhắm vào ô nhà đắt giá nhất của đối thủ để xóa sạch công trình và bẻ gãy thế độc quyền.",
    phases: ["Chọn nhà địch", "Giáng búa giải tỏa", "Phá sạch công trình"],
  },
  swap_planet: {
    badge: "Đột biến • Chọn 2 tinh cầu",
    palette: "purple",
    trigger: "Chọn 1 ô đất của bạn và 1 ô đất của đối thủ để hoán đổi chủ sở hữu.",
    tip: "Đổi ô đất cấp thấp của bạn lấy công trình đắt giá nhất của đối thủ!",
    phases: ["Chọn 2 ô đất", "Hoán đổi chủ nhân", "Chiếm đất giá trị"],
  },
  bonus_starting_cash_percent: {
    badge: "Trợ cấp • Hệ thống cấp vàng",
    palette: "amber",
    trigger: "Kích hoạt trong lượt để nhận ngay +30% vàng khởi đầu (mức cố định theo bàn) trực tiếp từ hệ thống, không trừ tiền đối thủ.",
    tip: "Dùng đều đặn mỗi khi hồi chiêu để gom vốn an toàn mà vẫn giữ cân bằng trận đấu.",
    phases: ["Kích hoạt thẻ", "Hệ thống cấp vàng", "Nhận +30% vàng cố định"],
  },
  protect_planet_turns: {
    badge: "Khiên bảo vệ • Chọn đất bạn",
    palette: "blue",
    trigger: "Chọn 1 tinh cầu của bạn để bọc khiên miễn nhiễm phá hủy & hoán đổi.",
    tip: "Bọc khiên ngay cho ô đất đắt nhất khi thấy đối thủ mang thẻ Giải Tỏa / Hoán Đổi.",
    phases: ["Chọn đất của bạn", "Bọc khiên năng lượng", "Chặn mọi phá hoại"],
  },
};

function injectStyles() {
  const prev = document.getElementById(STYLE_ID);
  if (prev) prev.remove();
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    #${MODAL_ID} {
      position: absolute;
      inset: 0;
      z-index: 100020;
      background: rgba(8, 16, 36, 0.72);
      backdrop-filter: blur(3px);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: "Signika", "Nunito", "Segoe UI", sans-serif;
      padding: 16px 20px;
      box-sizing: border-box;
      animation: tsFadeIn 0.16s ease-out;
    }
    @keyframes tsFadeIn { from { opacity: 0; } to { opacity: 1; } }

    /* Khung FriendPanel kem lanh chuẩn hệ thống */
    .ts-panel {
      position: relative;
      width: min(940px, 100%);
      height: min(566px, 100%);
      display: flex;
      flex-direction: column;
      background:
        repeating-linear-gradient(45deg, rgba(186, 160, 116, 0.048) 0px, rgba(186, 160, 116, 0.048) 1px, transparent 1px, transparent 8px),
        repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.065) 0px, rgba(255, 255, 255, 0.065) 1px, transparent 1px, transparent 8px),
        linear-gradient(180deg, #fcf4dc 0%, #f5e6be 58%, #ebd397 100%);
      border: 3px solid #ffffff;
      border-radius: 20px;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.48), 0 0 0 2px rgba(154, 106, 26, 0.42);
      box-sizing: border-box;
      color: #4a2400;
    }
    .ts-panel::before {
      content: "";
      position: absolute;
      inset: 52px 8px 8px 8px;
      border: 1.35px dashed rgba(154, 120, 62, 0.50);
      border-top: none;
      border-radius: 0 0 13px 13px;
      pointer-events: none;
      z-index: 1;
    }

    /* Thanh tiêu đề xanh lá caro dịu đồng bộ Tạo Phòng / Chơi nhanh */
    .ts-green-hdr {
      position: relative;
      z-index: 4;
      margin: -3px -3px 0 -3px;
      height: 50px;
      flex-shrink: 0;
      border-radius: 19px 19px 0 0;
      background:
        repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.038) 0 22px, transparent 22px 44px),
        repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.028) 0 22px, transparent 22px 44px),
        linear-gradient(90deg, rgba(18, 96, 10, 0.46) 0%, rgba(24, 114, 14, 0.14) 2.2%, transparent 4.5%, transparent 95.5%, rgba(24, 114, 14, 0.14) 97.8%, rgba(18, 96, 10, 0.46) 100%),
        linear-gradient(180deg, #a8f660 0%, #74dd44 12%, #51c232 48%, #3cab26 85%, #2f941d 100%);
      border: 1.4px solid rgba(32, 118, 20, 0.75);
      border-bottom: 1.8px solid #247c18;
      box-shadow: 0 2px 5px rgba(60, 42, 10, 0.22), inset 0 2px 8px rgba(235, 255, 175, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .ts-green-title {
      font-size: 22px;
      font-weight: 900;
      color: #fff5c8;
      paint-order: stroke fill;
      -webkit-text-stroke: 4px #2d2207;
      letter-spacing: 0.2px;
      user-select: none;
    }

    .ts-close-btn {
      position: absolute;
      top: -15px;
      right: -15px;
      width: 44px;
      height: 44px;
      border: none;
      background: transparent;
      padding: 0;
      cursor: pointer;
      z-index: 10;
      transition: transform 0.14s ease;
    }
    .ts-close-btn img { width: 44px; height: 44px; display: block; pointer-events: none; }
    .ts-close-btn:hover { transform: scale(1.08) rotate(6deg); }

    /* Nội dung 2 cột: Trái = Khay xanh 2 cột 10 thẻ bài trần | Phải = Sân khấu + 1 Khay lõm 3D */
    .ts-body {
      position: relative;
      z-index: 2;
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 248px 1fr;
      gap: 14px;
      padding: 13px 16px 15px;
      box-sizing: border-box;
    }

    /* Cột trái: Khung xanh biển sâu lõm đồng bộ 100% khung trang bị 2 thẻ bài trong TarotScene */
    .ts-card-well-wrap {
      position: relative;
      display: flex;
      min-height: 0;
      border-radius: 15px;
      background: linear-gradient(180deg, #0d4a63 0%, #176c8c 100%);
      border: 2px solid rgba(108, 224, 255, 0.78);
      box-shadow:
        0 1.5px 0 rgba(255, 255, 255, 0.58),
        inset 0 7px 14px rgba(2, 19, 28, 0.62),
        inset 0 0 0 3px rgba(3, 24, 36, 0.36);
      overflow: hidden;
    }
    .ts-card-well-wrap::before {
      content: "";
      position: absolute;
      inset: 5px;
      border: 1.1px dashed rgba(182, 239, 255, 0.28);
      border-radius: 10px;
      pointer-events: none;
      z-index: 3;
    }
    .ts-card-well {
      position: relative;
      z-index: 2;
      flex: 1;
      padding: 10px 8px;
      overflow-y: auto;
      overflow-x: hidden;
      min-height: 0;
      scrollbar-width: thin;
      scrollbar-color: rgba(120, 226, 255, 0.55) transparent;
    }
    .ts-card-well::-webkit-scrollbar { width: 6px; }
    .ts-card-well::-webkit-scrollbar-thumb { background: rgba(120, 226, 255, 0.52); border-radius: 99px; }

    .ts-card-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px 8px;
      justify-items: center;
      padding: 3px 2px 6px;
    }

    /* Thẻ bài trần full-art (tỷ lệ khớp 100% ảnh gốc ngoài TarotScene, không lòi thanh đáy) */
    .ts-bare-card {
      position: relative;
      width: var(--ts-card-w, 98px);
      height: var(--ts-card-h, 144px);
      border: none;
      padding: 0;
      background: transparent;
      border-radius: 8px;
      font-family: "Signika", "Nunito", sans-serif;
      cursor: pointer;
      transition: transform 0.13s ease, filter 0.13s ease;
      filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.38));
    }
    .ts-bare-card:hover { transform: translateY(-2px); filter: brightness(1.06) drop-shadow(0 4px 7px rgba(0, 0, 0, 0.42)); }
    .ts-bare-card.active {
      box-shadow: 0 0 0 2.4px #ffffff, 0 0 0 4.6px #28c5ff, 0 0 14px rgba(40, 197, 255, 0.88);
      transform: translateY(-2px);
      z-index: 2;
    }
    .ts-bare-card > img {
      width: 100%;
      height: 100%;
      object-fit: fill;
      display: block;
      border-radius: 8px;
      pointer-events: none;
    }
    .ts-bare-lv-img {
      position: absolute;
      bottom: 20px;
      left: 3px;
      display: block;
      pointer-events: none;
    }
    .ts-bare-lv {
      position: absolute;
      bottom: 24px;
      left: 7px;
      display: inline-flex;
      align-items: baseline;
      gap: 1.5px;
      font-family: 'Baloo 2', 'Signika', sans-serif;
      font-weight: 800;
      font-style: italic;
      line-height: 1;
      color: #ffe675;
      paint-order: stroke fill;
      -webkit-text-stroke: 2.1px #2f1604;
      text-shadow: 0 1.2px 2px rgba(0, 0, 0, 0.48);
      transform: skewX(-7deg);
      pointer-events: none;
    }
    .ts-bare-lv .p { font-size: 10.5px; -webkit-text-stroke: 1.7px #2f1604; }
    .ts-bare-lv .n { font-size: 20px; }

    .ts-bare-foot {
      position: absolute;
      left: 5px;
      right: 5px;
      bottom: 5px;
      height: 18px;
      border-radius: 0 0 4px 4px;
      background: rgba(12, 8, 5, 0.85);
      border-top: 1px solid rgba(255, 220, 125, 0.55);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 5px;
      font-family: "Signika", sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      color: #ffffff;
      paint-order: stroke fill;
      -webkit-text-stroke: 1.6px #090502;
      pointer-events: none;
    }
    .ts-bare-stars {
      display: inline-flex;
      align-items: center;
      gap: 1px;
      color: #ffd84d;
      font-size: 9.5px;
    }
    .ts-bare-star-img {
      width: 10px;
      height: 10px;
      object-fit: contain;
      display: block;
    }

    /* Cột phải: Tiêu đề thẻ + Sân khấu lớn + 1 Khay lõm 3D chia 2 cột */
    .ts-right-col {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
      min-height: 0;
    }
    .ts-top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }
    .ts-title-group {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }
    .ts-card-name {
      font-size: 20px;
      font-weight: 900;
      color: #4a2400;
      line-height: 1.1;
      white-space: nowrap;
    }
    /* Huy hiệu 3D Jelly chuẩn jellyBadge.js ("Người Đá Golem" / "Dung Nham Cổ" trong Túi Đồ) */
    .ts-jelly-badge {
      position: relative;
      overflow: hidden;
      display: inline-flex;
      align-items: center;
      padding: 4px 12px 4.5px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 900;
      color: #ffffff;
      background: linear-gradient(180deg, var(--jb-top, #ffedb3) 0%, var(--jb-mid, #d98e24) 45%, var(--jb-bot, #964f06) 88%, var(--jb-glow, #ffd97d) 100%);
      border: 1.2px solid var(--jb-border, #4d2402);
      box-shadow:
        0 2px 0 var(--jb-lip, #572a02),
        0 3.5px 6px rgba(40, 18, 0, 0.28);
      paint-order: stroke fill;
      -webkit-text-stroke: 2.2px var(--jb-stroke, #3d1a00);
      text-shadow: 0 1px 1px rgba(0, 0, 0, 0.35);
      white-space: nowrap;
      line-height: 1.15;
    }
    .ts-jelly-badge::before {
      content: "";
      position: absolute;
      top: 1.5px;
      left: 2px;
      right: 2px;
      height: 48%;
      border-radius: 7px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.18) 58%, rgba(255, 255, 255, 0) 100%);
      pointer-events: none;
    }
    .ts-jelly-badge > span { position: relative; z-index: 1; }

    .ts-controls {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .ts-lv-switch {
      height: 30px;
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      background: linear-gradient(180deg, #dcc597 0%, #ead8b2 55%, #f4e8ca 100%);
      border: 1px solid rgba(176, 138, 76, 0.6);
      border-radius: 999px;
      padding: 2.5px;
      gap: 3px;
      box-shadow: inset 0 1.5px 3px rgba(120, 84, 30, 0.22);
    }
    .ts-lv-btn {
      height: 100%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: transparent;
      color: #6b4312;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 900;
      padding: 0 12px;
      border-radius: 999px;
      cursor: pointer;
      transition: all 0.14s;
    }
    .ts-lv-btn.active {
      background: linear-gradient(180deg, #d080ff 0%, #962ee6 55%, #6a14b8 100%);
      color: #ffffff;
      box-shadow: 0 2px 6px rgba(102, 23, 181, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.6);
    }

    .ts-replay-btn {
      height: 30px;
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      border: 1px solid rgba(176, 138, 76, 0.6);
      background: linear-gradient(180deg, #ffffff 0%, #faf3e4 54%, #e9dcc2 100%);
      color: #542d06;
      font-family: "Signika", sans-serif;
      font-size: 12px;
      font-weight: 800;
      padding: 0 12px 0 5px;
      border-radius: 999px;
      cursor: pointer;
      box-shadow:
        0 2px 5px rgba(105, 76, 30, 0.20),
        inset 0 -2px 3.5px rgba(176, 146, 98, 0.28),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.96);
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.85);
      transition: transform 0.12s, filter 0.12s;
    }
    .ts-replay-btn .ts-play-ic {
      width: 20px;
      height: 20px;
      object-fit: contain;
      display: block;
      flex-shrink: 0;
      pointer-events: none;
    }
    .ts-replay-btn:hover { filter: brightness(1.03); transform: translateY(-1px); }
    .ts-replay-btn:active { transform: translateY(1px) scale(0.98); }

    /* Sân khấu mô phỏng lớn + thanh 3 bước phủ gọn mép đáy */
    .ts-stage-frame {
      position: relative;
      flex: 1;
      min-height: 218px;
      border-radius: 14px;
      background: linear-gradient(180deg, #104068 0%, #082038 100%);
      border: 2.5px solid #2b82bf;
      box-shadow: inset 0 0 22px rgba(0, 0, 0, 0.45), 0 4px 10px rgba(20, 48, 86, 0.22);
      overflow: hidden;
    }
    .ts-stage-canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .ts-phase-overlay {
      position: absolute;
      left: 10px;
      right: 10px;
      bottom: 10px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      pointer-events: none;
    }
    /* 3 nút bước dùng đúng style 3D Jelly ("Dung Nham Cổ" khi active, xanh biển đậm khi chờ) */
    .ts-phase-step {
      position: relative;
      overflow: hidden;
      text-align: center;
      font-size: 11px;
      font-weight: 900;
      color: #d6efff;
      background: linear-gradient(180deg, #1b5c82 0%, #0f3d5c 52%, #08273e 90%, #154e73 100%);
      border: 1.2px solid #061d2e;
      border-radius: 9px;
      box-shadow: 0 2px 0 #051624, 0 3px 5px rgba(0, 0, 0, 0.30);
      paint-order: stroke fill;
      -webkit-text-stroke: 1.9px #051624;
      padding: 5px 7px 5.5px;
      transition: all 0.2s;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ts-phase-step::before {
      content: "";
      position: absolute;
      top: 1.5px;
      left: 2px;
      right: 2px;
      height: 46%;
      border-radius: 7px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.34) 0%, rgba(255, 255, 255, 0.08) 60%, rgba(255, 255, 255, 0) 100%);
      pointer-events: none;
    }
    .ts-phase-step.active {
      background: linear-gradient(180deg, #f8a8ff 0%, #aa22f5 45%, #6d00cc 88%, #ec99ff 100%);
      color: #ffffff;
      border-color: #390070;
      box-shadow: 0 2px 0 #410080, 0 3.5px 8px rgba(45, 0, 96, 0.45);
      -webkit-text-stroke: 2.2px #2c0059;
      transform: translateY(-1px);
    }
    .ts-phase-step.active::before {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.18) 58%, rgba(255, 255, 255, 0) 100%);
    }

    /* 1 Khay lõm 3D duy nhất chia 2 cột thông tin gọn (viên ngọc 3D đồng bộ Túi Đồ/Shop) */
    .ts-info-tray {
      flex-shrink: 0;
      background: linear-gradient(180deg, #dcc597 0%, #e7d5ae 30%, #f2e5c6 100%);
      border: 1.3px solid rgba(168, 128, 66, 0.62);
      border-radius: 13px;
      box-shadow: inset 0 2px 5px rgba(120, 84, 30, 0.20), 0 1.5px 0 rgba(255, 252, 240, 0.78);
      padding: 11px 13px;
      display: grid;
      grid-template-columns: 1.08fr 0.92fr;
      gap: 12px;
    }
    .ts-info-col-left {
      display: flex;
      flex-direction: column;
      gap: 9px;
      justify-content: center;
    }
    .ts-info-col-right {
      border-left: 1.2px dashed rgba(154, 114, 52, 0.48);
      padding-left: 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
    }
    .ts-info-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }
    .ts-orb {
      width: 13px;
      height: 13px;
      border-radius: 50%;
      flex-shrink: 0;
      margin-top: 2px;
      border: 1.5px solid #ffffff;
      box-shadow: 0 1.5px 3px rgba(60, 30, 5, 0.36);
    }
    .ts-orb.green { background: radial-gradient(circle at 32% 30%, #b4ff9f, #2dc956 60%, #117a2c 100%); }
    .ts-orb.blue  { background: radial-gradient(circle at 32% 30%, #b5ecff, #1ca6f2 60%, #0956a8 100%); }
    .ts-orb.amber { background: radial-gradient(circle at 32% 30%, #fff4a3, #f5a623 60%, #b55b00 100%); }

    .ts-lbl {
      font-size: 10.5px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.35px;
      line-height: 1.1;
    }
    .ts-lbl.green { color: #1b7834; }
    .ts-lbl.blue  { color: #0f62b0; }
    .ts-lbl.amber { color: #9c5600; }

    .ts-txt {
      font-size: 12.2px;
      font-weight: 700;
      color: #3f1f04;
      line-height: 1.34;
      margin-top: 2px;
    }

    .ts-cd-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: rgba(255, 249, 226, 0.84);
      border: 1px solid rgba(182, 140, 66, 0.45);
      border-radius: 9px;
      padding: 5.5px 9px;
      font-size: 11.2px;
      font-weight: 900;
    }
    .ts-cd-now {
      color: #a81a28;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .ts-cd-dice-ic {
      width: 16px;
      height: 16px;
      object-fit: contain;
      display: block;
      flex-shrink: 0;
    }
    .ts-cd-up  { color: #691bb8; }
  `;
  document.head.appendChild(style);
}

// =============================================================================
// CANVAS MINI-BOARD DIORAMA ENGINE (10 hiệu ứng hoạt hình trực quan 60fps)
// =============================================================================
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBadge(ctx, x, y, text, bg, border = "#ffffff", scale = 1) {
  if (scale <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = '900 13px "Signika", sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 22;
  const ph = 26;
  roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 13);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = border;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawToken(ctx, x, y, color, label, ringAlpha = 0) {
  ctx.save();
  if (ringAlpha > 0) {
    ctx.beginPath();
    ctx.arc(x, y, 22 + (1 - ringAlpha) * 10, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(110, 232, 255, ${ringAlpha})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 15, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fill();
  const g = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, 17);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.28, color);
  g.addColorStop(1, "#182338");
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = '900 10.5px "Signika", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y + 1);
  ctx.restore();
}

function drawHouse(ctx, x, y, level, color, damaged = 0) {
  ctx.save();
  ctx.translate(x, y);
  const w = 34 + level * 6;
  const h = 24 + level * 9;
  const scaleY = 1 - damaged * 0.45;
  ctx.scale(1 + damaged * 0.18, Math.max(0.25, scaleY));

  roundRectPath(ctx, -w / 2, -h, w, h, 5);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-w / 2 - 5, -h + 2);
  ctx.lineTo(0, -h - 15);
  ctx.lineTo(w / 2 + 5, -h + 2);
  ctx.closePath();
  ctx.fillStyle = "#ffe066";
  ctx.fill();
  ctx.strokeStyle = "#8a4b00";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = "#fff8c4";
  ctx.font = '900 10px "Signika", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("★".repeat(Math.max(1, level)), 0, -h / 2 + 4);
  ctx.restore();
}

function drawCoin(ctx, x, y, r = 9) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  g.addColorStop(0, "#fff8b8");
  g.addColorStop(0.5, "#ffd028");
  g.addColorStop(1, "#c97400");
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#fff4a8";
  ctx.stroke();
  ctx.fillStyle = "#7a3d00";
  ctx.font = `900 ${Math.round(r * 1.15)}px "Signika", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("$", x, y + 0.5);
  ctx.restore();
}

function drawBoardTiles(ctx, W, H, count = 6, highlightIdx = -1, dangerIdx = -1) {
  const tileW = Math.min(72, Math.floor((W - 76 - (count - 1) * 8) / count));
  const tileH = 42;
  const gap = 8;
  const totalW = count * tileW + (count - 1) * gap;
  const startX = (W - totalW) / 2;
  const y = H * 0.56;
  const centers = [];

  for (let i = 0; i < count; i++) {
    const x = startX + i * (tileW + gap);
    roundRectPath(ctx, x, y, tileW, tileH, 9);
    if (i === highlightIdx) {
      ctx.fillStyle = "rgba(56, 206, 255, 0.34)";
      ctx.strokeStyle = "#6be2ff";
    } else if (i === dangerIdx) {
      ctx.fillStyle = "rgba(235, 68, 90, 0.30)";
      ctx.strokeStyle = "#ff7688";
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.11)";
      ctx.strokeStyle = "rgba(155, 212, 255, 0.42)";
    }
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "rgba(220, 240, 255, 0.58)";
    ctx.font = '800 10px "Signika", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(`Ô ${i + 1}`, x + tileW / 2, y + tileH - 8);
    centers.push({ x: x + tileW / 2, y: y + tileH / 2 - 4 });
  }
  return centers;
}

function drawStageBackdrop(ctx, W, H, t) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#104068");
  bg.addColorStop(1, "#082038");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(180, 230, 255, 0.22)";
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 89 + 27) % W);
    const sy = ((i * 47 + 19) % (H * 0.65));
    const r = 1.2 + Math.sin(t * 4 + i) * 0.7;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(0.6, r), 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderSimulationFrame(ctx, W, H, effectType, p, elapsed) {
  drawStageBackdrop(ctx, W, H, elapsed);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);

  switch (effectType) {
    case "skip_turn_enemy": {
      const tiles = drawBoardTiles(ctx, W, H, 5, 1, p > 0.32 ? 3 : -1);
      const pPos = tiles[1];
      const ePos = tiles[3];
      drawToken(ctx, pPos.x, pPos.y - 10, "#24a8ff", "BẠN", p > 0.66 ? 0.85 : 0.25);

      const shake = p > 0.34 && p < 0.56 ? Math.sin(elapsed * 55) * 4 : 0;
      drawToken(ctx, ePos.x + shake, ePos.y - 10, p > 0.42 ? "#6f7b8a" : "#ff4d6d", "ĐỊCH");

      if (p > 0.14 && p < 0.52) {
        const bp = easeOut((p - 0.14) / 0.22);
        const bx = pPos.x + (ePos.x - pPos.x) * bp;
        const by = pPos.y - 45 - Math.sin(bp * Math.PI) * 32;
        ctx.save();
        ctx.strokeStyle = "#ffd54f";
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(pPos.x, pPos.y - 26);
        ctx.quadraticCurveTo((pPos.x + ePos.x) / 2, pPos.y - 95, bx, by);
        ctx.stroke();
        ctx.restore();
      }
      if (p > 0.34) {
        drawBadge(ctx, ePos.x, ePos.y - 54, "KHÓA 1 LƯỢT!", "#d93654", "#fff0f3", easeOut((p - 0.34) / 0.14));
      }
      if (p > 0.66) {
        drawBadge(ctx, pPos.x, pPos.y - 54, "ĐẾN LƯỢT BẠN!", "#1b9e4b", "#e8fff0", easeOut((p - 0.66) / 0.14));
      }
      break;
    }

    case "extra_roll": {
      const tiles = drawBoardTiles(ctx, W, H, 6, p > 0.68 ? 5 : p > 0.32 ? 3 : 0);
      let idx = 0;
      if (p < 0.34) idx = easeOut(p / 0.34) * 3;
      else if (p < 0.56) idx = 3;
      else idx = 3 + easeOut((p - 0.56) / 0.32) * 2;
      const i0 = Math.min(5, Math.floor(idx));
      const i1 = Math.min(5, i0 + 1);
      const frac = idx - i0;
      const tx = tiles[i0].x + (tiles[i1].x - tiles[i0].x) * frac;
      const hop = Math.abs(Math.sin(frac * Math.PI)) * 22;
      drawToken(ctx, tx, tiles[0].y - 10 - hop, "#24a8ff", "BẠN", p > 0.36 && p < 0.62 ? 0.9 : 0.2);

      const spin = (p < 0.22 || (p > 0.48 && p < 0.68)) ? elapsed * 14 : 0;
      ctx.save();
      ctx.translate(W / 2, H * 0.24);
      ctx.rotate(Math.sin(spin) * 0.35);
      roundRectPath(ctx, -19, -19, 38, 38, 8);
      ctx.fillStyle = "#e63946";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p > 0.34 && p < 0.72) {
        drawBadge(ctx, W / 2, H * 0.42, "+1 LƯỢT TUNG NGAY!", "#f08c00", "#fff4c2", easeOut((p - 0.34) / 0.12));
      } else if (p >= 0.72) {
        drawBadge(ctx, tiles[5].x - 24, tiles[5].y - 54, "ĐI THÊM LẦN 2!", "#1b9e4b", "#e8fff0", easeOut((p - 0.72) / 0.14));
      }
      break;
    }

    case "steal_cash_percent": {
      const leftX = W * 0.24, rightX = W * 0.76, baseY = H * 0.50;
      drawToken(ctx, leftX, baseY, "#24a8ff", "BẠN", p > 0.55 ? 0.85 : 0.2);
      drawToken(ctx, rightX, baseY, "#ff4d6d", "ĐỊCH");

      const transfer = p > 0.22 ? easeOut((p - 0.22) / 0.52) : 0;
      const drawBar = (cx, ratio, col, lbl) => {
        roundRectPath(ctx, cx - 54, baseY + 26, 108, 13, 7);
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.fill();
        roundRectPath(ctx, cx - 52, baseY + 28, Math.max(8, 104 * ratio), 9, 5);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.fillStyle = "#e8f6ff";
        ctx.font = '800 11px "Signika", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(lbl, cx, baseY + 53);
      };
      drawBar(leftX, 0.48 + transfer * 0.34, "#38d969", `VÍ BẠN (+${Math.round(transfer * 20)}%)`);
      drawBar(rightX, 0.82 - transfer * 0.34, "#ff5c72", `MỤC TIÊU (-${Math.round(transfer * 20)}%)`);

      if (p < 0.36) {
        drawBadge(ctx, rightX, baseY - 46, "CHỌN ĐỐI THỦ (20%)", "#e66a00", "#fff0d6", easeOut(p / 0.16));
      }
      if (p > 0.18 && p < 0.82) {
        for (let i = 0; i < 6; i++) {
          const cp = clamp((p - 0.18 - i * 0.055) / 0.36);
          if (cp > 0 && cp < 1) {
            const cx = rightX + (leftX - rightX) * cp;
            const cy = baseY - 12 - Math.sin(cp * Math.PI) * 58;
            drawCoin(ctx, cx, cy, 9);
          }
        }
      }
      if (p > 0.58) {
        drawBadge(ctx, leftX, baseY - 46, "+LẤY 20% THÀNH CÔNG!", "#1b9e4b", "#e8fff0", easeOut((p - 0.58) / 0.14));
      }
      break;
    }

    case "move_forward_range": {
      const tiles = drawBoardTiles(ctx, W, H, 6, p > 0.62 ? 5 : -1, 2);
      drawHouse(ctx, tiles[2].x, tiles[2].y - 12, 3, "#e63946", 0);

      const moveP = p > 0.16 ? easeOut((p - 0.16) / 0.52) : 0;
      const tx = tiles[0].x + (tiles[5].x - tiles[0].x) * moveP;
      const arcY = Math.sin(moveP * Math.PI) * 56;

      if (moveP > 0.04 && moveP < 0.96) {
        ctx.save();
        for (let i = 1; i <= 4; i++) {
          ctx.strokeStyle = `rgba(92, 225, 255, ${0.7 - i * 0.14})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(tx - i * 16, tiles[0].y - 12 - arcY + (i - 2) * 5);
          ctx.lineTo(tx - i * 16 - 24, tiles[0].y - 12 - arcY + (i - 2) * 5);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawToken(ctx, tx, tiles[0].y - 10 - arcY, "#24a8ff", "BẠN", 0.7);
      if (p > 0.25 && p < 0.65) {
        drawBadge(ctx, W / 2, H * 0.19, "LƯỚT VƯỢT Ô ĐỊCH!", "#1488e0", "#dcf4ff", easeOut((p - 0.25) / 0.12));
      } else if (p >= 0.65) {
        drawBadge(ctx, tiles[5].x - 28, tiles[5].y - 54, "ĐÁP Ô AN TOÀN!", "#1b9e4b", "#e8fff0", easeOut((p - 0.65) / 0.12));
      }
      break;
    }

    case "tax_multiplier": {
      const tiles = drawBoardTiles(ctx, W, H, 5, 2, -1);
      const mid = tiles[2];
      drawHouse(ctx, mid.x, mid.y - 14, 3, "#24a8ff", 0);

      const ep = clamp(p / 0.34);
      const ex = tiles[0].x + (mid.x - tiles[0].x) * easeOut(ep);
      drawToken(ctx, ex, mid.y + 4, "#ff4d6d", "ĐỊCH");
      drawToken(ctx, tiles[4].x, tiles[4].y - 10, "#24a8ff", "BẠN", p > 0.55 ? 0.85 : 0.2);

      if (p > 0.34) {
        drawBadge(ctx, mid.x, mid.y - 78, "THUẾ ×2 KÍCH HOẠT!", "#8c32e6", "#f2dcff", easeOut((p - 0.34) / 0.14));
      }
      if (p > 0.44) {
        for (let i = 0; i < 6; i++) {
          const cp = clamp((p - 0.44 - i * 0.05) / 0.34);
          if (cp > 0 && cp < 1) {
            const cx = mid.x + (tiles[4].x - mid.x) * cp;
            const cy = mid.y - 16 - Math.sin(cp * Math.PI) * 54;
            drawCoin(ctx, cx, cy, 9);
          }
        }
      }
      break;
    }

    case "recover_house_money": {
      const tiles = drawBoardTiles(ctx, W, H, 5, 2, -1);
      const mid = tiles[2];
      drawHouse(ctx, mid.x, mid.y - 12, 2, "#22b866", 0);
      drawToken(ctx, tiles[4].x, tiles[4].y - 10, "#24a8ff", "BẠN", p > 0.4 ? 0.85 : 0.2);

      if (p > 0.2) {
        const pulse = (Math.sin(elapsed * 8) + 1) * 0.5;
        ctx.beginPath();
        ctx.arc(mid.x, mid.y - 26, 30 + pulse * 8, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(88, 240, 145, 0.72)";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (p > 0.32) {
        for (let i = 0; i < 6; i++) {
          const cp = clamp((p - 0.32 - i * 0.06) / 0.38);
          if (cp > 0 && cp < 1) {
            const cx = mid.x + (tiles[4].x - mid.x) * cp;
            const cy = mid.y - 24 - Math.sin(cp * Math.PI) * 52;
            drawCoin(ctx, cx, cy, 9);
          }
        }
        drawBadge(ctx, W * 0.54, H * 0.20, "HOÀN 100% TIỀN THUẾ!", "#1d9e54", "#e4ffef", easeOut((p - 0.32) / 0.14));
      }
      break;
    }

    case "destroy_enemy_house": {
      const tiles = drawBoardTiles(ctx, W, H, 5, -1, p < 0.55 ? 2 : -1);
      const mid = tiles[2];
      const hitP = p > 0.42 ? easeOut((p - 0.42) / 0.16) : 0;
      const shake = p > 0.40 && p < 0.52 ? Math.sin(elapsed * 75) * 6 : 0;

      // Trước khi búa giáng xuống -> nhà địch nguyên vẹn; sau khi búa chạm -> nổ tan biến hoàn toàn (trả đất trống!)
      if (p < 0.56) {
        ctx.save();
        if (p > 0.42) ctx.globalAlpha = Math.max(0, 1 - hitP * 1.15);
        drawHouse(ctx, mid.x + shake, mid.y - 10, 3, "#ff4d6d", hitP * 0.85);
        ctx.restore();
      }

      // Mảnh vỡ bay tung tóe khi phá sạch nhà
      if (p > 0.42 && p < 0.78) {
        const dp = (p - 0.42) / 0.36;
        const shards = [
          [-38, -46, "#ff4d6d"], [40, -42, "#ffe066"], [-26, -68, "#ffd042"],
          [28, -64, "#ff6b81"], [-50, -22, "#ffe066"], [48, -24, "#ff4d6d"],
        ];
        shards.forEach(([vx, vy, col], idx) => {
          const sx = mid.x + vx * dp;
          const sy = mid.y - 22 + vy * dp + dp * dp * 52;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - dp);
          ctx.translate(sx, sy);
          ctx.rotate(dp * 6 + idx);
          ctx.fillStyle = col;
          ctx.fillRect(-4.5, -4.5, 9, 9);
          ctx.restore();
        });
      }

      if (p > 0.12 && p < 0.60) {
        const swing = p < 0.42 ? -0.9 + easeOut((p - 0.12) / 0.3) * 1.45 : 0.55;
        ctx.save();
        ctx.translate(mid.x + 36, mid.y - 44);
        ctx.rotate(swing);
        roundRectPath(ctx, -4, -36, 8, 42, 4);
        ctx.fillStyle = "#8c4a14";
        ctx.fill();
        roundRectPath(ctx, -20, -48, 40, 20, 6);
        ctx.fillStyle = "#ffc424";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#fff5b8";
        ctx.stroke();
        ctx.restore();
      }
      if (p > 0.42 && p < 0.72) {
        const rp = (p - 0.42) / 0.3;
        ctx.beginPath();
        ctx.arc(mid.x, mid.y - 24, 14 + rp * 48, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 200, 64, ${1 - rp})`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      if (p > 0.50) {
        drawBadge(ctx, mid.x, mid.y - 72, "PHÁ SẠCH NHÀ ĐỊCH!", "#d92b4c", "#ffe6eb", easeOut((p - 0.50) / 0.14));
      }
      break;
    }

    case "swap_planet": {
      const leftX = W * 0.25, rightX = W * 0.75, baseY = H * 0.56;
      const swapP = p > 0.28 ? easeOut((p - 0.28) / 0.42) : 0;
      const x1 = leftX + (rightX - leftX) * swapP;
      const y1 = baseY - Math.sin(swapP * Math.PI) * 48;
      const x2 = rightX + (leftX - rightX) * swapP;
      const y2 = baseY + Math.sin(swapP * Math.PI) * 30;

      ctx.fillStyle = "#7cd4ff";
      ctx.font = '900 11.5px "Signika", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("ĐẤT CỦA BẠN", leftX, baseY + 26);
      ctx.fillStyle = "#ff8599";
      ctx.fillText("ĐẤT ĐỐI THỦ", rightX, baseY + 26);

      drawHouse(ctx, x1, y1, 1, swapP > 0.5 ? "#ff4d6d" : "#24a8ff", 0);
      drawHouse(ctx, x2, y2, 3, swapP > 0.5 ? "#24a8ff" : "#ff4d6d", 0);

      if (p > 0.24 && p < 0.76) {
        drawBadge(ctx, W / 2, H * 0.18, "HOÁN ĐỔI CHỦ SỞ HỮU!", "#7842eb", "#efe0ff", easeOut((p - 0.24) / 0.14));
      } else if (p >= 0.76) {
        drawBadge(ctx, leftX, baseY - 72, "CHIẾM NHÀ 3★!", "#1b9e4b", "#e8fff0", easeOut((p - 0.76) / 0.14));
      }
      break;
    }

    case "bonus_starting_cash_percent": {
      const vaultX = W * 0.24, playerX = W * 0.76, baseY = H * 0.50;
      const transfer = p > 0.2 ? easeOut((p - 0.2) / 0.52) : 0;

      ctx.save();
      roundRectPath(ctx, vaultX - 46, baseY - 32, 92, 54, 12);
      const vg = ctx.createLinearGradient(0, baseY - 32, 0, baseY + 22);
      vg.addColorStop(0, "#ffe46b");
      vg.addColorStop(1, "#c77800");
      ctx.fillStyle = vg;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#fff6c2";
      ctx.stroke();
      ctx.fillStyle = "#5c2e00";
      ctx.font = '900 11px "Signika", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("KHO HỆ THỐNG", vaultX, baseY - 9);
      ctx.fillStyle = "#ffffff";
      ctx.font = '900 13px "Signika", sans-serif';
      ctx.fillText("+30% VÀNG", vaultX, baseY + 10);
      ctx.restore();

      drawToken(ctx, playerX, baseY, "#24a8ff", "BẠN", p > 0.45 ? 0.9 : 0.2);

      roundRectPath(ctx, playerX - 54, baseY + 26, 108, 13, 7);
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.fill();
      roundRectPath(ctx, playerX - 52, baseY + 28, Math.max(10, 104 * (0.45 + transfer * 0.45)), 9, 5);
      ctx.fillStyle = "#ffd028";
      ctx.fill();
      ctx.fillStyle = "#ffe680";
      ctx.font = '800 11px "Signika", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(`VÍ BẠN (+${Math.round(transfer * 30)}%)`, playerX, baseY + 53);

      if (p > 0.16 && p < 0.84) {
        for (let i = 0; i < 7; i++) {
          const cp = clamp((p - 0.16 - i * 0.05) / 0.36);
          if (cp > 0 && cp < 1) {
            const cx = vaultX + 38 + (playerX - vaultX - 38) * cp;
            const cy = baseY - 12 - Math.sin(cp * Math.PI) * 58;
            drawCoin(ctx, cx, cy, 9);
          }
        }
      }
      if (p > 0.42) {
        drawBadge(ctx, W / 2, H * 0.18, "+30% VÀNG TỪ HỆ THỐNG!", "#d98200", "#fff4c2", easeOut((p - 0.42) / 0.14));
      }
      break;
    }

    case "protect_planet_turns":
    default: {
      const tiles = drawBoardTiles(ctx, W, H, 5, 2, -1);
      const mid = tiles[2];
      drawHouse(ctx, mid.x, mid.y - 10, 3, "#24a8ff", 0);

      if (p > 0.14) {
        const dp = easeOut((p - 0.14) / 0.2);
        ctx.save();
        ctx.beginPath();
        ctx.arc(mid.x, mid.y - 24, 44 * dp, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(72, 224, 255, 0.22)";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#7ceeff";
        ctx.stroke();
        ctx.restore();
      }
      if (p > 0.38 && p < 0.78) {
        const ap = (p - 0.38) / 0.4;
        const ax = ap < 0.5
          ? W * 0.84 + (mid.x + 46 - W * 0.84) * (ap * 2)
          : mid.x + 46 + (W * 0.88 - (mid.x + 46)) * ((ap - 0.5) * 2);
        const ay = ap < 0.5
          ? mid.y - 40
          : mid.y - 40 - Math.sin((ap - 0.5) * Math.PI * 2) * 32;
        ctx.beginPath();
        ctx.arc(ax, ay, 10, 0, Math.PI * 2);
        ctx.fillStyle = "#ff4d6d";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (p > 0.56) {
        drawBadge(ctx, mid.x, mid.y - 80, "MIỄN NHIỄM PHÁ HOẠI!", "#1488e0", "#dcf4ff", easeOut((p - 0.56) / 0.14));
      }
      break;
    }
  }
}

export function closeTarotShowcaseModal() {
  const existing = document.getElementById(MODAL_ID);
  if (existing) {
    if (typeof existing._cleanup === "function") existing._cleanup();
    existing.remove();
  }
}

export function openTarotShowcaseModal({
  cards = [],
  activeCardId = null,
  diceIconUrl = null,
  starIconUrl = null,
  lvIcons = null,
  cardRatio = 0.68,
} = {}) {
  closeTarotShowcaseModal();
  if (!cards.length) return;
  injectStyles();

  const cardH = 144;
  const cardW = Math.max(88, Math.min(104, Math.round(cardH * (cardRatio || 0.68))));

  let currentIdx = Math.max(0, cards.findIndex((c) => Number(c.id) === Number(activeCardId)));
  let viewLevel = Number(cards[currentIdx]?.level) >= 2 ? 2 : 1;

  const overlay = document.createElement("div");
  overlay.id = MODAL_ID;
  overlay.style.setProperty("--ts-card-w", `${cardW}px`);
  overlay.style.setProperty("--ts-card-h", `${cardH}px`);
  overlay.innerHTML = `
    <div class="ts-panel" role="dialog" aria-modal="true">
      <button class="ts-close-btn" id="tsCloseBtn" title="Đóng">
        <img src="assets/ui/shared/close.png" alt="Đóng" />
      </button>

      <div class="ts-green-hdr">
        <span class="ts-green-title">Xem Hiệu Ứng Thẻ Bài</span>
      </div>

      <div class="ts-body">
        <!-- Cột trái: Khung xanh biển sâu lõm đồng bộ khung trang bị 2 thẻ bài -->
        <div class="ts-card-well-wrap">
          <div class="ts-card-well" id="tsCardWell">
            <div class="ts-card-grid" id="tsCardGrid"></div>
          </div>
        </div>

        <!-- Cột phải: Tiêu đề + Sân khấu lớn + 1 Khay lõm 3D gọn -->
        <div class="ts-right-col">
          <div class="ts-top-bar">
            <div class="ts-title-group">
              <div class="ts-card-name" id="tsCardName"></div>
              <span class="ts-jelly-badge" id="tsTypePill"><span></span></span>
            </div>
            <div class="ts-controls">
              <div class="ts-lv-switch">
                <button class="ts-lv-btn" id="tsLv1Btn" type="button">LV.1</button>
                <button class="ts-lv-btn" id="tsLv2Btn" type="button">LV.2</button>
              </div>
              <button class="ts-replay-btn" id="tsReplayBtn" type="button">
                <img class="ts-play-ic" src="assets/ui/shared/play.png" alt="" />
                <span>Phát lại</span>
              </button>
            </div>
          </div>

          <div class="ts-stage-frame">
            <canvas class="ts-stage-canvas" id="tsStageCanvas"></canvas>
            <div class="ts-phase-overlay" id="tsPhaseBar">
              <div class="ts-phase-step" data-step="0"></div>
              <div class="ts-phase-step" data-step="1"></div>
              <div class="ts-phase-step" data-step="2"></div>
            </div>
          </div>

          <div class="ts-info-tray">
            <div class="ts-info-col-left">
              <div class="ts-info-row">
                <span class="ts-orb green"></span>
                <div>
                  <div class="ts-lbl green">Cách kích hoạt</div>
                  <div class="ts-txt" id="tsTriggerText"></div>
                </div>
              </div>
              <div class="ts-info-row">
                <span class="ts-orb blue"></span>
                <div>
                  <div class="ts-lbl blue">Hiệu ứng trong trận</div>
                  <div class="ts-txt" id="tsEffectText"></div>
                </div>
              </div>
            </div>

            <div class="ts-info-col-right">
              <div class="ts-info-row">
                <span class="ts-orb amber"></span>
                <div>
                  <div class="ts-lbl amber">Mẹo chiến thuật</div>
                  <div class="ts-txt" id="tsTipText"></div>
                </div>
              </div>
              <div class="ts-cd-bar">
                <span class="ts-cd-now" id="tsCooldownNow"></span>
                <span class="ts-cd-up" id="tsCooldownCmp"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const mountRoot = document.getElementById("root-game") || document.body;
  if (mountRoot === document.body) overlay.style.position = "fixed";
  mountRoot.appendChild(overlay);

  const nameEl = overlay.querySelector("#tsCardName");
  const pillEl = overlay.querySelector("#tsTypePill");
  const lv1Btn = overlay.querySelector("#tsLv1Btn");
  const lv2Btn = overlay.querySelector("#tsLv2Btn");
  const replayBtn = overlay.querySelector("#tsReplayBtn");
  const cdNowEl = overlay.querySelector("#tsCooldownNow");
  const cdCmpEl = overlay.querySelector("#tsCooldownCmp");
  const triggerEl = overlay.querySelector("#tsTriggerText");
  const effectEl = overlay.querySelector("#tsEffectText");
  const tipEl = overlay.querySelector("#tsTipText");
  const gridEl = overlay.querySelector("#tsCardGrid");
  const canvas = overlay.querySelector("#tsStageCanvas");
  const phaseEls = Array.from(overlay.querySelectorAll(".ts-phase-step"));

  let loopStart = performance.now();
  let rafId = 0;

  function getCurrentCard() {
    return cards[currentIdx] || cards[0];
  }

  function renderCardGrid() {
    gridEl.innerHTML = cards
      .map((c, i) => {
        const isSel = i === currentIdx;
        const lv = isSel ? viewLevel : (Number(c.level) >= 2 ? 2 : 1);
        const cd1 = c.lv1_cooldown ?? c.cooldown_seconds ?? 0;
        const cd2 = c.lv2_cooldown ?? Math.max(1, cd1 - 2);
        const cd = lv >= 2 ? cd2 : cd1;
        const starCount = lv >= 2 ? 3 : 2;
        const starsHtml = starIconUrl
          ? Array.from({ length: starCount }, () => `<img class="ts-bare-star-img" src="${starIconUrl}" alt="" />`).join("")
          : "★".repeat(starCount);
        const lvInfo = lvIcons?.[lv >= 2 ? 2 : 1];
        const lvHtml = lvInfo?.url
          ? `<img class="ts-bare-lv-img" src="${lvInfo.url}" style="width:${lvInfo.w}px;height:${lvInfo.h}px;" alt="LV${lv}" />`
          : `<span class="ts-bare-lv"><span class="p">LV</span><span class="n">${lv}</span></span>`;
        return `
          <button class="ts-bare-card ${isSel ? "active" : ""}" data-idx="${i}" type="button" title="${c.name || `Thẻ ${c.id}`}">
            <img src="${tarotImagePath(c.id, lv)}" alt="${c.name || ""}" />
            ${lvHtml}
            <span class="ts-bare-foot">
              <span>${cd > 0 ? `${cd} lượt` : "Sẵn sàng"}</span>
              <span class="ts-bare-stars">${starsHtml}</span>
            </span>
          </button>
        `;
      })
      .join("");

    gridEl.querySelectorAll(".ts-bare-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentIdx = Number(btn.dataset.idx);
        viewLevel = Number(cards[currentIdx]?.level) >= 2 ? 2 : 1;
        renderCardDetails(false);
      });
    });
  }

  function renderCardDetails(scrollActive = false) {
    const card = getCurrentCard();
    const meta = EFFECT_META[card.effect_type] || {
      badge: "Thẻ bài Tarot",
      palette: "purple",
      trigger: "Kích hoạt trong lượt của bạn.",
      tip: "Canh thời điểm thích hợp để tạo lợi thế lớn nhất.",
      phases: ["Kích hoạt", "Hiệu ứng", "Kết quả"],
    };

    const pal = JELLY_PALETTES[meta.palette] || JELLY_PALETTES.amber;
    nameEl.textContent = card.name || `Thẻ #${card.id}`;
    const pillSpan = pillEl.querySelector("span") || pillEl;
    pillSpan.textContent = meta.badge;
    pillEl.style.setProperty("--jb-top", pal.top);
    pillEl.style.setProperty("--jb-mid", pal.mid);
    pillEl.style.setProperty("--jb-bot", pal.bot);
    pillEl.style.setProperty("--jb-glow", pal.glowBot);
    pillEl.style.setProperty("--jb-lip", pal.lip);
    pillEl.style.setProperty("--jb-border", pal.border);
    pillEl.style.setProperty("--jb-stroke", pal.stroke);

    lv1Btn.classList.toggle("active", viewLevel === 1);
    lv2Btn.classList.toggle("active", viewLevel === 2);

    const cdLv1 = card.lv1_cooldown ?? card.cooldown_seconds ?? 0;
    const cdLv2 = card.lv2_cooldown ?? Math.max(1, cdLv1 - 2);
    const activeCd = viewLevel >= 2 ? cdLv2 : cdLv1;
    const diceHtml = diceIconUrl
      ? `<img class="ts-cd-dice-ic" src="${diceIconUrl}" alt="" />`
      : "🎲";
    cdNowEl.innerHTML = `${diceHtml}<span>${activeCd > 0 ? `Hồi chiêu: ${activeCd} lượt` : "Dùng ngay"}</span>`;
    cdCmpEl.textContent = cdLv1 > 0 && cdLv1 !== cdLv2 ? `LV.1 (${cdLv1}) → LV.2 (${cdLv2})` : `Cấp ${viewLevel}`;

    triggerEl.textContent = meta.trigger;
    effectEl.textContent = card.effect || card.description || "Chưa có mô tả";
    tipEl.textContent = meta.tip;

    meta.phases.forEach((label, idx) => {
      if (phaseEls[idx]) phaseEls[idx].textContent = `${idx + 1}. ${label}`;
    });

    renderCardGrid();
    if (scrollActive) {
      const activeBtn = gridEl.querySelector(".ts-bare-card.active");
      activeBtn?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    }

    loopStart = performance.now();
  }

  lv1Btn.addEventListener("click", () => {
    viewLevel = 1;
    renderCardDetails(false);
  });
  lv2Btn.addEventListener("click", () => {
    viewLevel = 2;
    renderCardDetails(false);
  });
  replayBtn.addEventListener("click", () => {
    loopStart = performance.now();
  });

  const onKeyDown = (e) => {
    if (e.key === "Escape") closeTarotShowcaseModal();
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      currentIdx = (currentIdx + 1) % cards.length;
      viewLevel = Number(cards[currentIdx]?.level) >= 2 ? 2 : 1;
      renderCardDetails(true);
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      currentIdx = (currentIdx - 1 + cards.length) % cards.length;
      viewLevel = Number(cards[currentIdx]?.level) >= 2 ? 2 : 1;
      renderCardDetails(true);
    }
  };
  window.addEventListener("keydown", onKeyDown);

  overlay.querySelector("#tsCloseBtn").addEventListener("click", closeTarotShowcaseModal);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeTarotShowcaseModal();
  });

  const LOOP_MS = 3600;
  function tick(now) {
    if (!document.body.contains(overlay)) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(320, Math.round(rect.width || 560));
    const H = Math.max(180, Math.round(rect.height || 240));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);

    const elapsedMs = now - loopStart;
    const p = (elapsedMs % LOOP_MS) / LOOP_MS;
    const activePhase = p < 0.33 ? 0 : p < 0.66 ? 1 : 2;
    phaseEls.forEach((el, idx) => el.classList.toggle("active", idx === activePhase));

    renderSimulationFrame(ctx, W, H, getCurrentCard().effect_type, p, elapsedMs / 1000);
    ctx.restore();

    rafId = requestAnimationFrame(tick);
  }

  overlay._cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("keydown", onKeyDown);
  };

  renderCardDetails(true);
  rafId = requestAnimationFrame(tick);
}
