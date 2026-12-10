/**
 * TRUNG TÂM HỖ TRỢ ĐA TẦNG (Tier 0 AI • Tier 1 Tự Chẩn Đoán • Tier 2 Ticket SLA & CSAT)
 * Thiết kế đồng bộ 100% phong cách game Cờ Tỷ Phú (giấy kem vàng, nút 3D bóng bẩy, mascot sp.png, thanh tiến trình 4 bước).
 */

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtTime(d) {
  if (!d) return "";
  try {
    return new Date(d).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      hour12: false,
    });
  } catch {
    return String(d);
  }
}

function getAuthToken(scene = null) {
  if (scene?.player?.token) return scene.player.token;
  try {
    const reg = scene?.registry?.get?.("playerData");
    if (reg?.token) return reg.token;
  } catch {}
  try {
    const pd = JSON.parse(localStorage.getItem("playerData") || "null");
    if (pd?.token) return pd.token;
  } catch {}
  return localStorage.getItem("token") || localStorage.getItem("auth_token") || "";
}

function injectSupportStylesOnce() {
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

export function openSupportModal(opts = {}) {
  injectSupportStylesOnce();

  const existing = document.getElementById("support-modal-overlay");
  if (existing) existing.remove();

  const scene = opts.scene || null;
  const token = opts.token || getAuthToken(scene);
  const onEcoinSync = typeof opts.onEcoinSync === "function" ? opts.onEcoinSync : null;

  const state = {
    activeTab: opts.initialTab || "ai",
    ticketView: "list",
    activeTicketId: null,
    prefillTicket: null,
    lastPingMs: null,
    aiMessages: [
      {
        role: "ai",
        meta: "Trợ lý AI • Tra cứu dữ liệu thật & Kho tri thức",
        text: "Xin chào! Mình là Trợ lý CSKH của Cờ Tỷ Phú.\nHãy bấm nhanh câu hỏi gợi ý hoặc gõ vấn đề bạn đang gặp (nạp tiền, Ecoin, bị cấm chat, Tinh cầu Lv2, thẻ Tarot...) để mình tra cứu ngay nhé!",
      },
    ],
  };

  async function apiSupport(path, fetchOpts = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(fetchOpts.headers || {}),
    };
    const res = await fetch(`/api/support${path}`, { ...fetchOpts, headers });
    return res.json().catch(() => ({ success: false, message: "Lỗi kết nối máy chủ" }));
  }

  const overlay = document.createElement("div");
  overlay.id = "support-modal-overlay";
  overlay.innerHTML = `
    <div class="sup-shell" role="dialog" aria-modal="true" aria-label="Trung tâm hỗ trợ">
      <div class="sup-tabs">
        <button class="sup-tab-btn active" data-tab="ai">
          <span>Trợ Lý AI</span>
        </button>
        <button class="sup-tab-btn" data-tab="tickets">
          <span>Phiếu Hỗ Trợ</span>
        </button>
      </div>

      <div class="sup-panel">
        <button class="sup-close-btn" id="supCloseBtn" title="Đóng">
          <img src="assets/ui/shared/close.png" alt="Đóng" />
        </button>
        <div class="sup-body" id="supBody"></div>
      </div>
    </div>
  `;
  const mountHost = document.getElementById("root-game") || document.body;
  if (mountHost === document.body) {
    overlay.style.position = "fixed";
  }
  mountHost.appendChild(overlay);

  // Chặn hoàn toàn click xuyên xuống Phaser Canvas phía sau
  const prevInputEnabled = scene?.input ? scene.input.enabled : true;
  if (scene?.input) scene.input.enabled = false;
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "wheel"].forEach((evName) => {
    overlay.addEventListener(evName, (e) => e.stopPropagation());
  });

  const bodyEl = overlay.querySelector("#supBody");
  const closeBtn = overlay.querySelector("#supCloseBtn");

  const worldSock = scene?._worldSocket || null;
  const onAdminReply = (payload) => {
    if (payload?.new_ecoin !== undefined && onEcoinSync) {
      onEcoinSync(Number(payload.new_ecoin));
    }
    if (state.activeTab === "tickets" && state.ticketView === "detail" && Number(payload?.ticket_id) === Number(state.activeTicketId)) {
      renderTicketDetail(state.activeTicketId);
    }
  };
  const onTicketResolved = (payload) => {
    if (state.activeTab === "tickets" && state.ticketView === "detail" && Number(payload?.ticket_id) === Number(state.activeTicketId)) {
      renderTicketDetail(state.activeTicketId);
    }
  };
  if (worldSock) {
    worldSock.on("support:admin_reply", onAdminReply);
    worldSock.on("support:ticket_resolved", onTicketResolved);
  }

  const cleanup = () => {
    if (worldSock) {
      worldSock.off("support:admin_reply", onAdminReply);
      worldSock.off("support:ticket_resolved", onTicketResolved);
    }
    overlay.remove();
    if (scene?.input) {
      setTimeout(() => {
        try { if (scene?.input) scene.input.enabled = prevInputEnabled; } catch {}
      }, 60);
    }
  };

  closeBtn.addEventListener("click", cleanup);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) cleanup();
  });

  function switchTab(tab) {
    state.activeTab = tab;
    overlay.querySelectorAll(".sup-tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    if (tab === "ai") renderAITab();
    else renderTicketsTab();
  }

  overlay.querySelectorAll(".sup-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  function escalateToTicket(prefill) {
    state.prefillTicket = prefill || null;
    state.ticketView = "create";
    switchTab("tickets");
  }

  // ═══════════════════════════════════════════════════════════════
  // TAB 1: TIER 0 — TRỢ LÝ AI TRA CỨU MYSQL + KHO TRI THỨC
  // ═══════════════════════════════════════════════════════════════
  function renderAITab() {
    let isAsking = false;

    bodyEl.innerHTML = `
      <div class="sup-mascot-bar">
        <div style="font-size:12.5px;line-height:1.38;">
          <b style="color:#4a2000;font-size:13.5px;">Trợ Lý Hỗ Trợ AI 24/7 — Cờ Tỷ Phú Online</b><br/>
          <span style="color:#784d18;">Chỉ hỗ trợ các câu hỏi về <b>game Cờ Tỷ Phú</b> (luật chơi, Tinh cầu, Tarot, nạp Ecoin, tài khoản &amp; báo lỗi).</span>
        </div>
      </div>
      <div class="sup-chat-feed" id="supAiFeed"></div>
      <form class="sup-input-row" id="supAiForm">
        <input class="sup-input" id="supAiInput" type="text" placeholder="Nhập câu hỏi về game Cờ Tỷ Phú (VD: Cách chơi, nạp tiền, nâng cấp Tarot)..." maxlength="280" autocomplete="off" />
        <button class="sup-btn" type="submit" id="supAiSend">Gửi</button>
      </form>
    `;

    const feedEl = bodyEl.querySelector("#supAiFeed");
    const inputEl = bodyEl.querySelector("#supAiInput");
    const sendBtn = bodyEl.querySelector("#supAiSend");

    const drawFeed = () => {
      const msgsHtml = state.aiMessages
        .map((m, idx) => {
          const actionBtn = m.action
            ? `<div style="margin-top:6px"><button class="sup-escalate-btn" data-act-idx="${idx}">${escHtml(m.action.label || "Gửi phiếu cho Admin")}</button></div>`
            : "";
          if (m.role === "user") {
            return `<div class="sup-msg-row user"><div class="sup-msg user"><div class="sup-msg-meta">${escHtml(m.meta || "Bạn")}</div><div class="sup-msg-text">${escHtml(m.text)}</div></div></div>`;
          }
          return `<div class="sup-msg-row ai"><div class="sup-avatar-mini"><img src="assets/ui/shared/sp.png" alt="AI" /></div><div class="sup-msg ai"><div class="sup-msg-meta">${escHtml(m.meta || "Trợ lý AI")}</div><div class="sup-msg-text">${escHtml(m.text)}</div>${actionBtn}</div></div>`;
        })
        .join("");

      const typingHtml = isAsking
        ? `<div class="sup-msg-row ai" id="supTypingBubble"><div class="sup-avatar-mini"><img src="assets/ui/shared/sp.png" alt="AI" /></div><div class="sup-msg ai"><div class="sup-msg-meta">Trợ lý AI đang nhập...</div><div class="sup-typing-dots"><span></span><span></span><span></span></div></div></div>`
        : "";

      feedEl.innerHTML = msgsHtml + typingHtml;
      feedEl.querySelectorAll(".sup-escalate-btn").forEach((b) => {
        b.addEventListener("click", () => {
          const act = state.aiMessages[Number(b.dataset.actIdx)]?.action;
          if (act) escalateToTicket(act);
        });
      });
      feedEl.scrollTop = feedEl.scrollHeight;
    };
    drawFeed();

    const ask = async (q) => {
      if (isAsking) return;
      const text = String(q || "").trim();
      if (!text) return;
      isAsking = true;
      state.aiMessages.push({ role: "user", meta: "Bạn", text });
      inputEl.value = "";
      inputEl.disabled = true;
      sendBtn.disabled = true;
      sendBtn.textContent = "Đang nhập...";
      drawFeed();

      try {
        const res = await apiSupport("/ai-ask", {
          method: "POST",
          body: JSON.stringify({ question: text }),
        });
        if (res?.success) {
          const engineTag =
            String(res.ai_engine || "").startsWith("gemini") ? `Trợ lý AI • ${res.ai_engine}`
            : res.ai_engine === "policy-guard" ? "Hệ thống Kiểm duyệt CSKH"
            : res.ai_engine === "admin-knowledge-base" ? "Trợ lý AI • Kho Tri Thức CSKH"
            : "Trợ lý AI • Tra cứu MySQL";
          state.aiMessages.push({
            role: "ai",
            meta: engineTag,
            text: res.reply,
            action: res.suggested_action || null,
          });
        } else {
          state.aiMessages.push({
            role: "ai",
            meta: "Trợ lý AI",
            text: res?.message || "Xin lỗi, mình chưa thể tra cứu lúc này. Bạn có thể tạo Phiếu Hỗ Trợ ở tab bên cạnh nhé!",
          });
        }
      } catch {
        state.aiMessages.push({ role: "ai", meta: "Hệ thống", text: "Mất kết nối tới máy chủ hỗ trợ." });
      } finally {
        isAsking = false;
        inputEl.disabled = false;
        sendBtn.disabled = false;
        sendBtn.textContent = "Gửi";
        drawFeed();
        inputEl.focus();
      }
    };

    bodyEl.querySelector("#supAiForm").addEventListener("submit", (e) => {
      e.preventDefault();
      ask(inputEl.value);
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // TAB 2: PHIẾU HỖ TRỢ THÔNG MINH + AUTO-TELEMETRY + CSAT
  // ═══════════════════════════════════════════════════════════════
  function collectClientTelemetry() {
    return {
      scene: scene?.scene?.key || "LobbyScene",
      ping_ms: state.lastPingMs,
      socket_connected: Boolean(worldSock?.connected),
      resolution: `${window.innerWidth}x${window.innerHeight}`,
      user_agent: navigator.userAgent.slice(0, 140),
      url: window.location.pathname + window.location.search,
      captured_at: new Date().toISOString(),
    };
  }

  async function renderTicketsTab() {
    if (state.ticketView === "create") return renderCreateTicketForm();
    if (state.ticketView === "detail" && state.activeTicketId) return renderTicketDetail(state.activeTicketId);

    bodyEl.innerHTML = `
      <div class="sup-ticket-split">
        <div class="sup-ticket-bar">
          <div style="font-size:15px;font-weight:900;color:#4a2400;">Phiếu hỗ trợ của bạn</div>
          <button class="sup-btn sup-btn-gold" id="supNewTicketBtn">+ Tạo phiếu mới</button>
        </div>
        <div class="sup-ticket-list" id="supTicketList">
          <div style="padding:18px;text-align:center;">Đang tải danh sách phiếu...</div>
        </div>
      </div>
    `;

    bodyEl.querySelector("#supNewTicketBtn").addEventListener("click", () => {
      state.prefillTicket = null;
      state.ticketView = "create";
      renderCreateTicketForm();
    });

    const listEl = bodyEl.querySelector("#supTicketList");
    const res = await apiSupport("/tickets");
    if (!res?.success) {
      listEl.innerHTML = `<div style="padding:18px;text-align:center;color:#a31b26;font-weight:700;">${escHtml(res?.message || "Không tải được danh sách phiếu")}</div>`;
      return;
    }

    const tickets = res.tickets || [];
    if (!tickets.length) {
      listEl.innerHTML = `
        <div style="padding:28px;text-align:center;color:#7a5422;">
          <img src="assets/ui/shared/sp.png" alt="" style="width:62px;height:62px;margin-bottom:6px;opacity:0.9;" />
          <div style="font-weight:900;font-size:15px;">Bạn chưa có phiếu hỗ trợ nào</div>
          <div style="font-size:12.5px;margin-top:4px;">Bấm <b>"+ Tạo phiếu mới"</b> nếu cần gặp CSKH Admin (tự động đính kèm thông số chẩn đoán &amp; cam kết SLA).</div>
        </div>
      `;
      return;
    }

    const statusLabel = { OPEN: "MỚI TIẾP NHẬN", IN_PROGRESS: "ĐANG XỬ LÝ", RESOLVED: "ĐÃ GIẢI QUYẾT", CLOSED: "ĐÃ ĐÓNG" };
    const statusCls = { OPEN: "warn", IN_PROGRESS: "low", RESOLVED: "ok", CLOSED: "ok" };

    listEl.innerHTML = tickets
      .map((t) => `
        <div class="sup-ticket-item" data-tid="${t.id}">
          <div style="min-width:0;">
            <div style="font-weight:800;font-size:13.5px;color:#3d1f02;">
              <span style="color:#1c7bc4;">${escHtml(t.ticket_code)}</span> • ${escHtml(t.subject)}
            </div>
            <div style="font-size:11.5px;color:#7a5422;margin-top:2px;">
              Loại: <b>${escHtml(t.category)}</b> • SLA: ${t.sla_minutes} phút • ${fmtTime(t.created_at)}
              ${t.csat_rating ? ` • ${"⭐".repeat(t.csat_rating)}` : ""}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
            <span class="sup-badge ${String(t.priority || "MEDIUM").toLowerCase()}">${escHtml(t.priority)}</span>
            <span class="sup-badge ${statusCls[t.status] || "warn"}">${statusLabel[t.status] || t.status}</span>
          </div>
        </div>
      `)
      .join("");

    listEl.querySelectorAll(".sup-ticket-item").forEach((row) => {
      row.addEventListener("click", () => {
        state.activeTicketId = Number(row.dataset.tid);
        state.ticketView = "detail";
        renderTicketDetail(state.activeTicketId);
      });
    });
  }

  function renderCreateTicketForm() {
    const pf = state.prefillTicket || {};
    const tel = collectClientTelemetry();

    bodyEl.innerHTML = `
      <div class="sup-ticket-bar">
        <div style="font-size:14.5px;font-weight:900;">Tạo Phiếu Hỗ Trợ Mới (Auto-Triage &amp; SLA)</div>
        <button class="sup-btn sup-btn-ghost" id="supBackListBtn">Quay lại</button>
      </div>
      <form class="sup-form" id="supCreateForm">
        <div>
          <label>Phân loại vấn đề (tự động áp dụng cam kết SLA)</label>
          <select class="sup-select" id="supCat" style="width:100%;">
            <option value="PAYMENT" ${pf.category === "PAYMENT" ? "selected" : ""}>Nạp tiền &amp; Giao dịch (Ưu tiên HIGH)</option>
            <option value="ACCOUNT" ${pf.category === "ACCOUNT" ? "selected" : ""}>Tài khoản / Ban / Mute (Ưu tiên HIGH)</option>
            <option value="BUG" ${pf.category === "BUG" ? "selected" : ""}>Lỗi kỹ thuật / Game (Ưu tiên MEDIUM)</option>
            <option value="REPORT" ${pf.category === "REPORT" ? "selected" : ""}>Tố cáo gian lận (Ưu tiên MEDIUM)</option>
            <option value="OTHER" ${!pf.category || pf.category === "OTHER" ? "selected" : ""}>Góp ý &amp; Khác (Ưu tiên LOW)</option>
          </select>
        </div>
        <div>
          <label>Tiêu đề ngắn gọn</label>
          <input class="sup-input" id="supSub" style="width:100%;" maxlength="160" placeholder="VD: Chưa nhận được Ecoin đơn nạp 50K..." value="${escHtml(pf.subject || "")}" required />
        </div>
        <div>
          <label>Mô tả chi tiết</label>
          <textarea class="sup-textarea" id="supMsg" rows="4" style="width:100%;resize:vertical;" maxlength="1800" placeholder="Mô tả chi tiết vấn đề bạn gặp phải..." required>${escHtml(pf.message || "")}</textarea>
        </div>
        <div class="sup-telemetry-pill">
          <b>Auto-Telemetry sẽ tự đính kèm:</b> Scene <code>${escHtml(tel.scene)}</code> • Màn hình <code>${escHtml(tel.resolution)}</code> • Socket <code>${tel.socket_connected ? "OK" : "OFF"}</code> • Số dư &amp; đơn nạp gần nhất.
        </div>
        <div id="supCreateErr" style="color:#a31b26;font-size:12.5px;font-weight:700;"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button class="sup-btn sup-btn-gold" type="submit" id="supCreateSubmit">Gửi phiếu hỗ trợ</button>
        </div>
      </form>
    `;

    bodyEl.querySelector("#supBackListBtn").addEventListener("click", () => {
      state.ticketView = "list";
      renderTicketsTab();
    });

    bodyEl.querySelector("#supCreateForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = bodyEl.querySelector("#supCreateSubmit");
      const errEl = bodyEl.querySelector("#supCreateErr");
      errEl.textContent = "";
      submitBtn.disabled = true;
      submitBtn.textContent = "Đang gửi...";

      const res = await apiSupport("/tickets", {
        method: "POST",
        body: JSON.stringify({
          category: bodyEl.querySelector("#supCat").value,
          subject: bodyEl.querySelector("#supSub").value.trim(),
          message: bodyEl.querySelector("#supMsg").value.trim(),
          telemetry: collectClientTelemetry(),
        }),
      });

      if (res?.success && res.ticket?.id) {
        state.prefillTicket = null;
        state.activeTicketId = res.ticket.id;
        state.ticketView = "detail";
        renderTicketDetail(res.ticket.id);
      } else {
        errEl.textContent = res?.message || "Không thể gửi phiếu hỗ trợ!";
        submitBtn.disabled = false;
        submitBtn.textContent = "Gửi phiếu hỗ trợ";
      }
    });
  }

  async function renderTicketDetail(ticketId) {
    bodyEl.innerHTML = `<div style="padding:20px;text-align:center;">Đang tải chi tiết phiếu...</div>`;
    const res = await apiSupport(`/tickets/${ticketId}`);
    if (!res?.success || !res.ticket) {
      state.ticketView = "list";
      return renderTicketsTab();
    }
    const t = res.ticket;
    const msgs = res.messages || [];

    const stepIdx = t.status === "OPEN" ? 0 : t.status === "IN_PROGRESS" ? 1 : t.status === "RESOLVED" ? 2 : 3;
    const stepCls = (i) => (i < stepIdx ? "done" : i === stepIdx ? "current" : "");

    const canRate = t.status === "RESOLVED" && !t.csat_rating;
    const isClosed = t.status === "CLOSED";

    bodyEl.innerHTML = `
      <div class="sup-ticket-bar">
        <div style="min-width:0;">
          <div style="font-size:14px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            <span style="color:#1c7bc4;">${escHtml(t.ticket_code)}</span> — ${escHtml(t.subject)}
          </div>
          <div style="font-size:11.5px;color:#7a5422;">
            Ưu tiên: <b>${escHtml(t.priority)}</b> • SLA: ${t.sla_minutes} phút
            ${t.csat_rating ? ` • Đánh giá: ${"⭐".repeat(t.csat_rating)}` : ""}
          </div>
        </div>
        <button class="sup-btn sup-btn-ghost" id="supDetailBack">Danh sách</button>
      </div>

      <div class="sup-stepper">
        <div class="sup-step ${stepCls(0)}">1. Tiếp nhận</div>
        <div class="sup-step ${stepCls(1)}">2. CSKH Xử lý</div>
        <div class="sup-step ${stepCls(2)}">3. Đã giải quyết</div>
        <div class="sup-step ${stepCls(3)}">4. Đánh giá</div>
      </div>

      <div class="sup-chat-feed" id="supTicketFeed">
        ${msgs
          .map((m) => {
            const cleanMsg = String(m.message || "").replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\s]+/u, "");
            if (m.sender_role === "USER") {
              return `<div class="sup-msg-row user"><div class="sup-msg user"><div class="sup-msg-meta">${escHtml(m.sender_name || "Bạn")} • ${fmtTime(m.created_at)}</div><div class="sup-msg-text">${escHtml(cleanMsg)}</div></div></div>`;
            }
            if (m.sender_role === "ADMIN") {
              return `<div class="sup-msg-row admin"><div class="sup-avatar-mini"><img src="assets/ui/shared/sp.png" alt="CSKH" /></div><div class="sup-msg admin"><div class="sup-msg-meta">${escHtml(m.sender_name || "CSKH Admin")} • ${fmtTime(m.created_at)}</div><div class="sup-msg-text">${escHtml(cleanMsg)}</div></div></div>`;
            }
            const isReceipt = cleanMsg.includes("[BIÊN LAI CSKH]");
            return `<div class="sup-msg-row system"><div class="sup-msg ${isReceipt ? "receipt" : "system"}"><div class="sup-msg-meta">${escHtml(m.sender_name || "Hệ thống")} • ${fmtTime(m.created_at)}</div><div class="sup-msg-text">${escHtml(cleanMsg)}</div></div></div>`;
          })
          .join("")}
      </div>

      ${canRate ? `
        <div class="sup-csat-box" id="supCsatBox">
          <div style="font-size:13px;font-weight:800;color:#5c3104;">Bạn hài lòng với chất lượng hỗ trợ này chứ?</div>
          <div class="sup-stars">
            ${[1, 2, 3, 4, 5].map((s) => `<button class="sup-star-btn" data-star="${s}" title="${s} sao">★</button>`).join("")}
          </div>
        </div>
      ` : ""}

      ${!isClosed ? `
        <form class="sup-input-row" id="supReplyForm">
          <input class="sup-input" id="supReplyInput" type="text" placeholder="Nhập phản hồi thêm cho CSKH..." maxlength="1500" autocomplete="off" />
          <button class="sup-btn" type="submit" id="supReplySend">Gửi</button>
        </form>
      ` : `<div style="text-align:center;font-size:12px;color:#5c3808;margin-top:8px;padding:6px 12px;border-radius:999px;background:rgba(176,138,76,0.14);font-weight:800;">Phiếu đã hoàn tất &amp; đóng. Cảm ơn bạn đã đánh giá!</div>`}
    `;

    const feed = bodyEl.querySelector("#supTicketFeed");
    feed.scrollTop = feed.scrollHeight;

    bodyEl.querySelector("#supDetailBack").addEventListener("click", () => {
      state.ticketView = "list";
      state.activeTicketId = null;
      renderTicketsTab();
    });

    bodyEl.querySelectorAll(".sup-star-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const star = Number(btn.dataset.star);
        const r = await apiSupport(`/tickets/${t.id}/rate`, {
          method: "POST",
          body: JSON.stringify({ rating: star }),
        });
        if (r?.success) renderTicketDetail(t.id);
      });
    });

    bodyEl.querySelector("#supReplyForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const inp = bodyEl.querySelector("#supReplyInput");
      const msg = inp.value.trim();
      if (!msg) return;
      const btn = bodyEl.querySelector("#supReplySend");
      btn.disabled = true;
      const r = await apiSupport(`/tickets/${t.id}/reply`, {
        method: "POST",
        body: JSON.stringify({ message: msg }),
      });
      if (r?.success) renderTicketDetail(t.id);
      else btn.disabled = false;
    });
  }

  switchTab(state.activeTab);
}
