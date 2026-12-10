// =============================================================================
// src/utils/supportModalStyles.js — CSKH Support Modal Stylesheet
// =============================================================================
export function injectSupportStylesOnce() {
  const old = document.getElementById("support-modal-styles");
  if (old) old.remove();
  const style = document.createElement("style");
  style.id = "support-modal-styles";
  style.textContent = `
    #support-modal-overlay {
      position: absolute;
      inset: 0;
      z-index: 9800;
      background: rgba(0, 0, 0, 0.46);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Signika', 'Segoe UI', system-ui, sans-serif;
      padding: 8px 16px 52px;
      box-sizing: border-box;
      animation: supFadeIn 0.18s ease-out;
    }
    @keyframes supFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes supPopIn { from { transform: scale(0.94) translateY(6px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }

    /* Shell bọc Folder Tabs + Khung kem đồng bộ 100% FriendPanel / Tủ Đồ / Cửa Hàng */
    .sup-shell {
      position: relative;
      width: 820px;
      max-width: 94%;
      height: 500px;
      max-height: 86%;
      display: flex;
      flex-direction: column;
      animation: supPopIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* Thanh 3 Folder Tab gắn phía trên mép panel giống D.S BẠN BÈ / Y.C KẾT BẠN / TÌM KIẾM */
    .sup-tabs {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      padding: 0 26px;
      margin-bottom: -3px;
      position: relative;
      z-index: 1;
      flex-shrink: 0;
    }
    .sup-tab-btn {
      position: relative;
      height: 40px;
      min-width: 158px;
      padding: 0 18px;
      border: 1.8px solid rgba(255, 248, 232, 0.72);
      border-bottom: none;
      border-radius: 13px 13px 0 0;
      background: linear-gradient(180deg, #e5cb9b 0%, #cfb078 58%, #be9c62 100%);
      color: #56300a;
      font-family: inherit;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.3px;
      text-transform: uppercase;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      box-shadow: inset 0 1.5px 0 rgba(255, 250, 236, 0.45);
      transition: filter 0.12s ease, height 0.14s ease;
      user-select: none;
    }
    .sup-tab-btn:hover { filter: brightness(1.04); }
    .sup-tab-btn.active {
      height: 46px;
      border: 3px solid #ffffff;
      border-bottom: none;
      border-radius: 14px 14px 0 0;
      background: linear-gradient(180deg, #fffdf4 0%, #fcf4dc 56%, #f4e4bc 100%);
      color: #4a2805;
      box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.14), inset 0 2px 0 rgba(255, 255, 255, 0.9);
      z-index: 2;
    }
    .sup-tier-tag {
      font-size: 9.5px;
      font-weight: 800;
      padding: 1.5px 6px;
      border-radius: 99px;
      background: rgba(86, 48, 10, 0.14);
      color: #5a340b;
      letter-spacing: 0.2px;
    }
    .sup-tab-btn.active .sup-tier-tag {
      background: rgba(154, 106, 26, 0.16);
      color: #6b3c08;
    }

    /* Khung kem ấm đồng bộ 100% FriendPanel (nền kem + vân lanh + viền trắng liền mạch + chỉ khâu đứt nét) */
    .sup-panel {
      position: relative;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      z-index: 2;
      background:
        repeating-linear-gradient(45deg, rgba(186, 160, 116, 0.045) 0px, rgba(186, 160, 116, 0.045) 1px, transparent 1px, transparent 8px),
        repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.06) 0px, rgba(255, 255, 255, 0.06) 1px, transparent 1px, transparent 8px),
        linear-gradient(180deg, #fcf4dc 0%, #f5e6be 58%, #ebd397 100%);
      border: 3px solid #ffffff;
      border-radius: 20px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.44), 0 0 0 1.8px rgba(154, 106, 26, 0.42);
      padding: 20px 24px 26px;
      box-sizing: border-box;
      color: #4a2400;
    }
    .sup-panel::before {
      content: "";
      position: absolute;
      inset: 8px;
      border: 1.35px dashed rgba(154, 120, 62, 0.52);
      border-radius: 13px;
      pointer-events: none;
    }

    .sup-close-btn {
      position: absolute;
      top: -15px;
      right: -15px;
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.14s ease;
      z-index: 6;
    }
    .sup-close-btn img { width: 44px; height: 44px; display: block; pointer-events: none; }
    .sup-close-btn:hover { transform: scale(1.1) rotate(6deg); }

    /* Nội dung đặt trực tiếp trên nền kem (bỏ hộp trắng thừa bên trong giống FriendPanel) */
    .sup-body {
      flex: 1;
      min-height: 0;
      position: relative;
      z-index: 2;
      background: transparent;
      border: none;
      padding: 2px 4px 0;
      display: flex;
      flex-direction: column;
      overflow: visible;
    }

    /* Banner mascot — rãnh lõm 3D mềm đồng bộ hàng FriendPanel */
    .sup-mascot-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 26%, #f4e8ca 72%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.48);
      border-radius: 13px;
      padding: 8px 12px;
      margin-bottom: 10px;
      flex-shrink: 0;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.2), 0 1.5px 0 rgba(255, 252, 240, 0.78);
    }
    .sup-mascot-bar img {
      width: 44px;
      height: 44px;
      object-fit: contain;
      flex-shrink: 0;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));
    }

    .sup-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 9px;
      flex-shrink: 0;
    }
    .sup-chip {
      border: 1.5px solid #cfa346;
      background: linear-gradient(180deg, #ffffff 0%, #fff3cf 100%);
      color: #5a2e04;
      font-family: inherit;
      font-size: 12px;
      font-weight: 800;
      padding: 5px 11px;
      border-radius: 999px;
      cursor: pointer;
      transition: all 0.13s;
      box-shadow: 0 2px 0 rgba(180, 130, 30, 0.25);
    }
    .sup-chip:hover {
      background: linear-gradient(180deg, #fff6d1 0%, #ffe08a 100%);
      border-color: #9e6a0e;
      transform: translateY(-1px);
    }

    /* Feed chat gọn sắc nét — flex-shrink:0 chống giãn bong bóng */
    .sup-chat-feed {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 4px 6px 6px 2px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .sup-chat-feed::-webkit-scrollbar { width: 7px; }
    .sup-chat-feed::-webkit-scrollbar-track { background: rgba(180,140,60,0.12); border-radius: 99px; }
    .sup-chat-feed::-webkit-scrollbar-thumb { background: #c9a152; border-radius: 99px; }

    .sup-msg-row {
      display: flex;
      align-items: flex-end;
      gap: 7px;
      flex-shrink: 0;
    }
    .sup-msg-row.user { justify-content: flex-end; }
    .sup-msg-row.system { justify-content: center; }

    .sup-avatar-mini {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: #fff4cf;
      border: 1.5px solid #c99a3a;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      overflow: hidden;
      font-size: 15px;
    }
    .sup-avatar-mini img { width: 28px; height: 28px; object-fit: contain; }

    .sup-msg {
      max-width: 78%;
      padding: 8px 12px;
      border-radius: 15px;
      font-size: 13.5px;
      line-height: 1.45;
      word-break: break-word;
      flex-shrink: 0;
    }
    .sup-msg-text { white-space: pre-wrap; }
    .sup-msg.ai {
      background: #ffffff;
      border: 1.8px solid #dfc88f;
      border-bottom-left-radius: 4px;
      color: #3d1f02;
      box-shadow: 0 2px 6px rgba(90, 60, 10, 0.08);
    }
    .sup-msg.user {
      background: linear-gradient(180deg, #38abf5 0%, #1977c2 100%);
      color: #ffffff;
      border: 1.8px solid #125690;
      border-bottom-right-radius: 4px;
      box-shadow: 0 2px 6px rgba(25, 119, 194, 0.28);
    }
    .sup-msg.admin {
      background: linear-gradient(180deg, #fffdf7 0%, #f8eed4 100%);
      border: 1.5px solid #d4b062;
      border-bottom-left-radius: 4px;
      color: #3d1f02;
      box-shadow: 0 2px 6px rgba(105, 68, 15, 0.10);
    }
    .sup-msg.admin .sup-msg-meta {
      color: #1f7a38;
      opacity: 0.92;
    }
    .sup-msg.system {
      max-width: 92%;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 28%, #f4e8ca 74%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.5);
      border-radius: 12px;
      color: #5c3808;
      font-size: 12px;
      text-align: center;
      padding: 8px 14px;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.18), 0 1.5px 0 rgba(255, 252, 240, 0.78);
    }
    .sup-msg.receipt {
      max-width: 92%;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 28%, #f4e8ca 74%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.55);
      border-radius: 12px;
      color: #4a2400;
      font-size: 12.5px;
      font-weight: 700;
      text-align: center;
      padding: 9px 15px;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.18), 0 1.5px 0 rgba(255, 252, 240, 0.8);
    }
    .sup-msg.receipt .sup-msg-meta {
      color: #8a5614;
      opacity: 0.95;
    }
    .sup-msg-meta {
      font-size: 10.5px;
      font-weight: 800;
      opacity: 0.72;
      margin-bottom: 2px;
    }

    /* Hiệu ứng đang nhập tin nhắn (...) */
    .sup-typing-dots {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 2px 2px;
    }
    .sup-typing-dots span {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #c68a1e;
      display: inline-block;
      animation: supBounceDot 1.2s infinite ease-in-out;
    }
    .sup-typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    .sup-typing-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes supBounceDot {
      0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
      40% { transform: translateY(-5px); opacity: 1; }
    }

    /* Nút Candy / Gel Pill 3D đồng bộ 100% candyButton.js ("TẠO PHÒNG" / "CHƠI NHANH") */
    .sup-btn {
      position: relative;
      overflow: hidden;
      border: none;
      background:
        radial-gradient(ellipse 14px 6px at 14px 7px, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0) 75%),
        radial-gradient(ellipse 14px 6px at calc(100% - 14px) 7px, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0) 75%),
        linear-gradient(180deg, #63dbff 0%, #1da1f2 52%, #0a68c7 100%);
      color: #f4f8fc;
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 900;
      letter-spacing: 0.2px;
      padding: 9px 20px;
      border-radius: 999px;
      cursor: pointer;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      box-shadow:
        0 4px 10px rgba(10, 80, 165, 0.32),
        inset 0 -3px 5px rgba(5, 65, 145, 0.45),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.78);
      paint-order: stroke fill;
      -webkit-text-stroke: 2.6px #343b42;
      text-shadow: 0 1.5px 2px rgba(0, 0, 0, 0.32);
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .sup-btn::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 12px;
      right: 12px;
      height: 44%;
      border-radius: 999px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.56) 0%, rgba(255, 255, 255, 0.06) 100%);
      pointer-events: none;
    }
    .sup-btn:hover { filter: brightness(1.07); transform: translateY(-1px) scale(1.02); }
    .sup-btn:active { transform: translateY(1px) scale(0.98); filter: brightness(0.97); }
    .sup-btn:disabled { opacity: 0.58; cursor: not-allowed; }

    .sup-btn-gold {
      background:
        radial-gradient(ellipse 14px 6px at 14px 7px, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0) 75%),
        radial-gradient(ellipse 14px 6px at calc(100% - 14px) 7px, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0) 75%),
        linear-gradient(180deg, #ffe047 0%, #ff9d00 52%, #e66a00 100%);
      color: #f4f8fc;
      box-shadow:
        0 4px 10px rgba(140, 62, 0, 0.34),
        inset 0 -3px 5px rgba(180, 70, 0, 0.42),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.8);
    }
    .sup-btn-green {
      background:
        radial-gradient(ellipse 14px 6px at 14px 7px, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0) 75%),
        radial-gradient(ellipse 14px 6px at calc(100% - 14px) 7px, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0) 75%),
        linear-gradient(180deg, #9cf03c 0%, #58c718 52%, #279407 100%);
      color: #f4f8fc;
      box-shadow:
        0 4px 10px rgba(25, 110, 0, 0.32),
        inset 0 -3px 5px rgba(20, 110, 0, 0.45),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.8);
    }
    .sup-btn-ghost {
      background:
        radial-gradient(ellipse 12px 5px at 12px 6px, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0) 75%),
        radial-gradient(ellipse 12px 5px at calc(100% - 12px) 6px, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0) 75%),
        linear-gradient(180deg, #f5ebd1 0%, #e4d2a6 52%, #d1b982 100%);
      color: #f4f8fc;
      box-shadow:
        0 3px 8px rgba(110, 76, 26, 0.22),
        inset 0 -3px 4px rgba(130, 92, 34, 0.28),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.85);
    }

    .sup-escalate-btn {
      margin-top: 7px;
      position: relative;
      overflow: hidden;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border: none;
      background:
        radial-gradient(ellipse 10px 4px at 11px 5px, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0) 75%),
        radial-gradient(ellipse 10px 4px at calc(100% - 11px) 5px, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0) 75%),
        linear-gradient(180deg, #ffe047 0%, #ff9d00 52%, #e66a00 100%);
      color: #f4f8fc;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 900;
      padding: 6px 14px;
      border-radius: 999px;
      cursor: pointer;
      paint-order: stroke fill;
      -webkit-text-stroke: 2.2px #343b42;
      box-shadow:
        0 3px 8px rgba(140, 62, 0, 0.28),
        inset 0 -2.5px 4px rgba(180, 70, 0, 0.42),
        inset 0 1.5px 1.5px rgba(255, 255, 255, 0.78);
    }
    .sup-escalate-btn:hover { filter: brightness(1.07); transform: translateY(-1px); }

    .sup-input-row {
      display: flex;
      gap: 8px;
      margin-top: 10px;
      margin-bottom: 6px;
      flex-shrink: 0;
    }
    .sup-input, .sup-select, .sup-textarea {
      font-family: inherit;
      font-size: 13.5px;
      color: #3c1f03;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 28%, #f5e9cd 74%, #faf2dc 100%);
      border: 1px solid rgba(176, 138, 76, 0.52);
      border-radius: 14px;
      padding: 8px 14px;
      outline: none;
      box-sizing: border-box;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.22), 0 1.5px 0 rgba(255, 252, 240, 0.8);
    }
    .sup-input-row .sup-input {
      flex: 1;
      border-radius: 999px;
      padding: 9px 16px;
    }
    .sup-input:focus, .sup-select:focus, .sup-textarea:focus {
      border-color: #1f82ce;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.16), 0 0 0 3px rgba(31, 130, 206, 0.18);
    }

    /* Stepper tiến trình Ticket 4 bước — tông kem vàng đồng bộ tuyệt đối với panel CSKH */
    .sup-stepper {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 7px;
      margin-bottom: 10px;
      flex-shrink: 0;
    }
    .sup-step {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      text-align: center;
      font-size: 11.5px;
      font-weight: 800;
      padding: 6px 8px;
      border-radius: 999px;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 40%, #f4e8ca 100%);
      border: 1px solid rgba(176, 138, 76, 0.45);
      color: #8a6632;
      box-shadow: inset 0 1.5px 3px rgba(132, 96, 44, 0.18), 0 1px 0 rgba(255, 252, 240, 0.72);
    }
    .sup-step.done {
      background: linear-gradient(180deg, #fffdf6 0%, #f5e6c0 100%);
      border: 1.2px solid #c9a252;
      color: #543106;
      box-shadow: 0 1.5px 4px rgba(110, 74, 18, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.85);
    }
    .sup-step.done::before {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #46a820;
      flex-shrink: 0;
    }
    .sup-step.current {
      background: linear-gradient(180deg, #fce5a6 0%, #e6bc60 100%);
      border: 1.2px solid #b58222;
      color: #4a2400;
      box-shadow: 0 2px 5px rgba(120, 76, 12, 0.18), inset 0 1px 0 rgba(255, 252, 232, 0.85);
    }
    .sup-step.current::before {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #1c85d6;
      flex-shrink: 0;
    }

    /* Badges trạng thái & ưu tiên dạng nhãn gradient phẳng (không 3D để phân biệt với nút bấm) */
    .sup-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.3px;
      padding: 3.5px 10px;
      border-radius: 999px;
      border: none;
      color: #ffffff;
      white-space: nowrap;
      text-shadow: 0 1px 1px rgba(0, 0, 0, 0.18);
    }
    .sup-badge.ok {
      background: linear-gradient(135deg, #5fd424 0%, #249610 100%);
    }
    .sup-badge.warn, .sup-badge.medium {
      background: linear-gradient(135deg, #ffb829 0%, #e07808 100%);
    }
    .sup-badge.error, .sup-badge.high {
      background: linear-gradient(135deg, #f45b50 0%, #c62020 100%);
    }
    .sup-badge.low {
      background: linear-gradient(135deg, #32b8f5 0%, #0d72c9 100%);
    }

    /* Tickets */
    .sup-ticket-split { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: visible; }
    .sup-ticket-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
      gap: 8px;
      flex-shrink: 0;
    }
    .sup-ticket-list { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 4px 6px 10px 4px; margin: -4px -6px -4px -4px; }
    .sup-ticket-item {
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 26%, #f4e8ca 72%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.48);
      border-radius: 12px;
      padding: 10px 14px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      transition: all 0.13s;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.2), 0 1.5px 0 rgba(255, 252, 240, 0.78);
    }
    .sup-ticket-item:hover { border-color: #1f82ce; filter: brightness(1.03); transform: translateY(-1px); }
    .sup-form { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 9px; padding: 4px 14px 18px 6px; margin: -4px -10px -10px -6px; }
    .sup-form label { font-size: 12.5px; font-weight: 800; color: #5c3104; display: block; margin-bottom: 3px; }
    .sup-telemetry-pill {
      font-size: 11.5px;
      background: #fff6d9;
      border: 1.5px dashed #c89d38;
      border-radius: 10px;
      padding: 8px 11px;
      color: #6b4306;
    }
    .sup-csat-box {
      margin-top: 8px;
      background: linear-gradient(90deg, #fff8db 0%, #ffefc0 100%);
      border: 2px solid #d9a73a;
      border-radius: 12px;
      padding: 9px 13px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      flex-shrink: 0;
    }
    .sup-stars { display: flex; gap: 4px; }
    .sup-star-btn {
      border: none;
      background: transparent;
      font-size: 23px;
      cursor: pointer;
      transition: transform 0.12s;
      padding: 0 2px;
    }
    .sup-star-btn:hover { transform: scale(1.24); }
  `;
  document.head.appendChild(style);
}

