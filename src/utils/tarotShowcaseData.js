// =============================================================================
// src/utils/tarotShowcaseData.js — Effect Metadata & Modal Stylesheet
// =============================================================================
export const MODAL_ID = "tarotShowcaseModalOverlay";
const STYLE_ID = "tarotShowcaseModalStyles";

export const EFFECT_META = {
  tarot_build_coupon: {
    badge: "Đầu tư", palette: "green",
    trigger: "Dùng trước khi tung trong lượt của bạn.",
    tip: "Ưu tiên khi có nhiều ô trống hoặc Tinh Cầu Lv.1 ở trước mặt.",
    phases: ["Dùng phiếu", "Đặt hoặc nâng", "Giảm 15% phí"],
  },
  tarot_safety_ward: {
    badge: "Phòng thủ", palette: "blue",
    trigger: "Dùng trước khi tung. Khiên còn đến đầu lượt sau của bạn.",
    tip: "Dùng khi đường đi có Bẫy Độc hoặc đối thủ sắp đến ô Quái Vật.",
    phases: ["Tạo khiên", "Gặp nguy hiểm", "Chặn một lần"],
  },
  tarot_liquidation: {
    badge: "Kinh tế", palette: "amber",
    trigger: "Chọn một Tinh Cầu của bạn để bán ngay.",
    tip: "Bán ô lẻ để lấy tiền dự phòng. Bán một ô trong chuỗi sẽ mất lợi thế liền kề.",
    phases: ["Chọn Tinh Cầu", "Trả lại ô trống", "Thu 60% vốn"],
  },
  tarot_balanced_dice: {
    badge: "Kiểm soát di chuyển", palette: "purple",
    trigger: "Dùng ngay trước lần tung bạn muốn giới hạn.",
    tip: "Có thể loại các ô cách 2, 3, 11 hoặc 12 bước khỏi tầm tung cơ bản.",
    phases: ["Dùng thẻ", "Giới hạn hai viên", "Tổng từ 4 đến 10"],
  },
  tarot_scholarship: {
    badge: "Kiến thức", palette: "gold",
    trigger: "Dùng trước khi tung. Đáp đúng tại ô Thầy Giáo trong lượt này.",
    tip: "Giá trị nhất khi ô Thầy Giáo nằm gần giữa tầm tung.",
    phases: ["Dùng thẻ", "Trả lời đúng", "Thưởng thêm"],
  },
  tarot_start_ticket: {
    badge: "Kinh tế", palette: "green",
    trigger: "Dùng trước khi tung. Đi tới hoặc qua ô Xuất Phát trong lượt này.",
    tip: "Canh dùng khi đã gần hết vòng để tăng khả năng nhận thưởng.",
    phases: ["Dùng vé", "Qua Xuất Phát", "Thưởng thêm"],
  },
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


export function injectStyles() {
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
      font-family: "Signika", sans-serif;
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
      font-family: "Signika", sans-serif;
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
      font-family: "Signika", sans-serif;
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
