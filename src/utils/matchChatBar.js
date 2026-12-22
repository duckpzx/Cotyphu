/**
 * matchChatBar.js — Thanh Chat Trong Trận đặt giữa mép dưới màn hình (phong cách CPVM chuẩn)
 * Đồng bộ hoàn toàn với Socket.IO channel "game" (chat:game:send / chat:game:message / chat:game:history)
 * Hỗ trợ:
 *  - Khung tối bo góc đặt giữa đáy màn hình (giữa 2 thẻ HUD người chơi)
 *  - Ô nhập chat trực tiếp (gõ Tiếng Việt mượt, Enter để gửi) + tự hiển thị tin mới nhất
 *  - Nút Mặt Cười xanh cyan bóng: mở bảng 50 Emoji PNG (/assets/gameplay/emojis/PNG/thumbs_40/1..50.png)
 *  - Nút Bong Bóng Chat xanh cyan bóng: gửi tin đang nhập hoặc mở danh sách Câu Chat Nhanh
 *  - Mũi tên ▲/▼ góc trên phải: mở rộng xem toàn bộ lịch sử chat trong trận / thu gọn
 */

import { rankSeasonLocker } from "./rankSeasonClient.js";
import { seasonImageUrl, seasonStickerId } from "../shared/rankSeasonCosmetics.js";
import voiceChat from "./voiceChatManager.js";

const QUICK_PHRASES = [
  "Nhanh lên bạn ơi!",
  "Haha hên quá!",
  "Chơi hay lắm!",
  "Tha cho mình đi mà!",
  "Đừng xây nhà ở đây!",
  "Tới công chuyện luôn!",
  "Chờ chút nhé!",
  "Lật kèo nào!",
];

function injectMatchChatStyles() {
  if (document.getElementById("match-chat-bar-styles")) return;
  const style = document.createElement("style");
  style.id = "match-chat-bar-styles";
  style.textContent = `
    #match-chat-dock {
      position: absolute;
      left: 50%;
      bottom: 0;
      transform: translateX(-50%);
      width: clamp(330px, 35%, 440px);
      z-index: 620;
      font-family: "Signika", sans-serif;
      pointer-events: auto;
      user-select: none;
    }

    /* Khung lịch sử mở rộng phía trên (giữ nền đen tối cũ) */
    .mcb-history {
      display: none;
      max-height: 168px;
      overflow-y: auto;
      margin: 0 2px 15px;
      padding: 8px 10px;
      background: rgba(10, 14, 22, 0.88);
      border: 1.5px solid rgba(255, 255, 255, 0.16);
      border-radius: 12px;
      box-shadow: 0 -6px 22px rgba(0, 0, 0, 0.5);
      box-sizing: border-box;
      scrollbar-width: thin;
      scrollbar-color: rgba(120, 200, 255, 0.45) transparent;
    }
    .mcb-history.open {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .mcb-history::-webkit-scrollbar { width: 5px; }
    .mcb-history::-webkit-scrollbar-thumb {
      background: rgba(120, 200, 255, 0.45);
      border-radius: 99px;
    }
    .mcb-msg-line {
      font-size: 12.5px;
      line-height: 1.35;
      color: #f1f5f9;
      word-break: break-word;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
    }
    .mcb-msg-name {
      font-weight: 700;
      color: #7dd3fc;
      flex-shrink: 0;
    }
    .mcb-msg-name.me {
      color: #fde047;
    }
    .mcb-msg-emoji {
      width: 24px;
      height: 24px;
      object-fit: contain;
      vertical-align: middle;
      display: inline-block;
    }
    .mcb-empty {
      font-size: 12px;
      color: rgba(203, 213, 225, 0.65);
      text-align: center;
      padding: 6px 0;
    }

    /* Thanh dock chính — giữ nguyên màu nền đen tối cũ */
    .mcb-bar {
      position: relative;
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 7px 10px 6px;
      background: linear-gradient(180deg, rgba(16, 20, 28, 0.82) 0%, rgba(8, 10, 16, 0.92) 100%);
      border: 1.5px solid rgba(255, 255, 255, 0.14);
      border-bottom: none;
      border-radius: 14px 14px 0 0;
      box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      box-sizing: border-box;
    }

    /* Tai kéo mở rộng lịch sử đồng màu đen tối gọn gàng phía trên (không đè lên nút tròn) */
    .mcb-expand-btn {
      position: absolute;
      top: -13px;
      left: 50%;
      transform: translateX(-50%);
      width: 40px;
      height: 13px;
      border: 1.5px solid rgba(255, 255, 255, 0.16);
      border-bottom: none;
      border-radius: 8px 8px 0 0;
      background: rgba(14, 18, 26, 0.90);
      box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.36);
      color: #9be7ff;
      font-size: 8.5px;
      line-height: 1;
      padding: 1px 0 0;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: filter 0.15s ease, color 0.15s ease;
      z-index: 3;
    }
    .mcb-expand-btn:hover {
      filter: brightness(1.25);
      color: #ffffff;
    }
    .mcb-expand-dot {
      position: absolute;
      top: -3px;
      right: 4px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #ef4444;
      border: 1px solid #ffffff;
      box-shadow: 0 0 6px rgba(239, 68, 68, 0.85);
      display: none;
    }
    .mcb-expand-dot.show {
      display: block;
    }

    /* Ô khung tối bo góc cũ chứa tin mới nhất / nhập chữ */
    .mcb-input-wrap {
      position: relative;
      flex: 1;
      min-width: 0;
      height: 34px;
      background: rgba(4, 6, 10, 0.62);
      border: 1.5px solid rgba(255, 255, 255, 0.24);
      border-radius: 9px;
      box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.55);
      display: flex;
      align-items: center;
      padding: 0 10px;
      box-sizing: border-box;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .mcb-input-wrap:focus-within {
      border-color: #38bdf8;
      box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.55), 0 0 0 2px rgba(56, 189, 248, 0.25);
    }
    .mcb-input {
      width: 100%;
      height: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: #ffffff;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      padding: 0;
      margin: 0;
    }
    .mcb-input::placeholder {
      color: rgba(203, 213, 225, 0.55);
      font-weight: 500;
    }

    /* Preview dòng tin mới nhất khi chưa gõ */
    .mcb-latest-preview {
      position: absolute;
      inset: 0 10px;
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12.5px;
      color: #e2e8f0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      pointer-events: none;
    }
    .mcb-latest-preview.hidden {
      display: none;
    }

    /* Bộ 3 nút cầu thủy tinh 3D xanh dương hoàng gia (Emoji / Chat / Micro) đồng bộ ChatWidget.js */
    .mcb-orb-btn {
      position: relative;
      flex-shrink: 0;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1.8px solid transparent;
      background:
        radial-gradient(circle at 38% 30%, #3fd2ff 0%, #0b82f5 42%, #0249cb 82%, #002e96 100%) padding-box,
        linear-gradient(180deg, #9cf0ff 0%, #18a8ff 46%, #0046c7 100%) border-box;
      box-shadow:
        0 2px 6px rgba(2, 16, 44, 0.56),
        inset 0 -4px 7px rgba(115, 238, 255, 0.36),
        inset 0 0 0 1px rgba(180, 246, 255, 0.34);
      padding: 0;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      transition: transform 0.12s ease, box-shadow 0.14s ease, filter 0.12s ease;
    }
    .mcb-orb-btn::before {
      content: "";
      position: absolute;
      top: 1px;
      left: 4px;
      right: 4px;
      height: 13px;
      border-radius: 50%;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.44) 0%, rgba(255, 255, 255, 0) 100%);
      pointer-events: none;
    }
    .mcb-orb-btn::after {
      content: "";
      position: absolute;
      top: 4px;
      left: 6px;
      width: 7px;
      height: 3.5px;
      border-radius: 50%;
      transform: rotate(-36deg);
      background: rgba(255, 255, 255, 0.82);
      pointer-events: none;
    }
    .mcb-orb-btn svg {
      position: relative;
      z-index: 1;
      filter: drop-shadow(0 1px 1.8px rgba(0, 38, 128, 0.62));
    }
    .mcb-orb-btn:hover {
      background:
        radial-gradient(circle at 38% 30%, #6be4ff 0%, #1aa2ff 42%, #0249cb 82%, #002e96 100%) padding-box,
        linear-gradient(180deg, #d9fbff 0%, #38c6ff 46%, #0046c7 100%) border-box;
      box-shadow:
        0 0 10px rgba(64, 200, 255, 0.56),
        inset 0 -4px 7px rgba(135, 244, 255, 0.44),
        inset 0 0 0 1px rgba(210, 250, 255, 0.45);
      transform: scale(1.07);
    }
    .mcb-orb-btn:active {
      transform: scale(0.94);
    }
    .mcb-orb-btn.active {
      background:
        radial-gradient(circle at 38% 30%, #7be8ff 0%, #1da8ff 42%, #0354db 82%, #0035a8 100%) padding-box,
        linear-gradient(180deg, #fef08a 0%, #38bdf8 52%, #0284c7 100%) border-box;
      box-shadow:
        0 0 12px rgba(56, 189, 248, 0.78),
        inset 0 -4px 7px rgba(135, 244, 255, 0.46);
    }

    /* Trạng thái Micro tắt (xanh thép trầm + gạch đỏ) và đang nói (ngọc lục bảo phát sáng) */
    .mcb-orb-btn.mic-muted {
      background:
        radial-gradient(circle at 38% 30%, #3a6e9e 0%, #1f4b7a 48%, #123259 86%, #0b2240 100%) padding-box,
        linear-gradient(180deg, #89b7db 0%, #376796 50%, #173458 100%) border-box;
      box-shadow:
        0 2px 5px rgba(2, 16, 44, 0.52),
        inset 0 -3px 6px rgba(145, 202, 245, 0.24),
        inset 0 0 0 1px rgba(186, 224, 255, 0.24);
    }
    .mcb-orb-btn.mic-muted::after {
      background: rgba(255, 255, 255, 0.48);
    }
    .mcb-orb-btn.mic-muted:hover {
      background:
        radial-gradient(circle at 38% 30%, #4c89c2 0%, #26598f 48%, #123259 86%, #0b2240 100%) padding-box,
        linear-gradient(180deg, #a9d5f5 0%, #4682b8 50%, #173458 100%) border-box;
      box-shadow: 0 0 8px rgba(64, 178, 240, 0.42);
    }
    .mcb-orb-btn.mic-speaking {
      background:
        radial-gradient(circle at 38% 30%, #75ffd2 0%, #15c798 42%, #067d70 82%, #034b4d 100%) padding-box,
        linear-gradient(180deg, #d6fff2 0%, #2de5a8 50%, #057a62 100%) border-box;
      box-shadow:
        0 0 11px rgba(44, 245, 178, 0.82),
        inset 0 -4px 7px rgba(155, 255, 225, 0.42);
      transform: scale(1.05);
    }

    /* Popup Emoji & Câu Chat Nhanh nổi ngay trên thanh chat */
    .mcb-popup {
      display: none;
      position: absolute;
      bottom: calc(100% + 15px);
      right: 0;
      background: rgba(8, 18, 36, 0.96);
      border: 1.5px solid #38bdf8;
      border-radius: 12px;
      padding: 8px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.62);
      box-sizing: border-box;
      z-index: 630;
    }
    .mcb-popup.open {
      display: block;
    }
    .mcb-emoji-grid {
      width: 244px;
      max-height: 210px;
      overflow-y: auto;
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 4px;
      scrollbar-width: thin;
      scrollbar-color: rgba(56, 189, 248, 0.45) transparent;
    }
    .mcb-guardian-title {
      grid-column: 1 / -1;
      padding: 2px 4px;
      color: #ffe4a2;
      font-size: 12px;
      font-weight: 800;
    }
    .mcb-emoji-item.mcb-guardian {
      background: radial-gradient(circle at center, #3c3b67, #17243d 74%);
    }
    .mcb-emoji-item {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid transparent;
      border-radius: 7px;
      padding: 3px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.12s ease, background 0.12s ease, border-color 0.12s ease;
    }
    .mcb-emoji-item:hover {
      background: rgba(56, 189, 248, 0.22);
      border-color: rgba(56, 189, 248, 0.65);
      transform: scale(1.12);
    }
    .mcb-emoji-item img {
      width: 34px;
      height: 34px;
      object-fit: contain;
      display: block;
    }

    .mcb-quick-list {
      width: 230px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .mcb-quick-title {
      font-size: 11px;
      font-weight: 700;
      color: #7dd3fc;
      padding: 2px 4px 4px;
      border-bottom: 1px dashed rgba(125, 211, 252, 0.28);
      margin-bottom: 2px;
    }
    .mcb-quick-btn {
      text-align: left;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(125, 211, 252, 0.18);
      border-radius: 7px;
      padding: 6px 9px;
      color: #f1f5f9;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.12s ease, border-color 0.12s ease;
    }
    .mcb-quick-btn:hover {
      background: rgba(56, 189, 248, 0.22);
      border-color: rgba(56, 189, 248, 0.65);
      color: #ffffff;
    }
  `;
  document.head.appendChild(style);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMessageHtml(message) {
  const sticker = seasonImageUrl(message.sticker?.icon_url);
  if (sticker) return `<img class="mcb-msg-emoji" src="${sticker}" alt="${escapeHtml(message.sticker.name)}" />`;
  const safe = escapeHtml(message.message);
  return safe.replace(/\[e:(\d{1,2})\]/g, (_, id) => {
    const n = Number(id);
    if (n < 1 || n > 50) return `[e:${id}]`;
    return `<img class="mcb-msg-emoji" src="/assets/gameplay/emojis/PNG/thumbs_40/${n}.png" alt="e${n}" />`;
  });
}

const SMILEY_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
  <defs>
    <linearGradient id="mcbIceSmile" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#bcefff"/>
    </linearGradient>
  </defs>
  <circle cx="12" cy="12" r="8.6" fill="url(#mcbIceSmile)"/>
  <circle cx="9.1" cy="10.3" r="1.45" fill="#0353b8"/>
  <circle cx="14.9" cy="10.3" r="1.45" fill="#0353b8"/>
  <path d="M8.3 14.1C9.4 16 14.6 16 15.7 14.1" stroke="#0353b8" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

const BUBBLE_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
  <defs>
    <linearGradient id="mcbIceBubble" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#bcefff"/>
    </linearGradient>
  </defs>
  <ellipse cx="12" cy="11.2" rx="8.6" ry="6.4" fill="url(#mcbIceBubble)"/>
  <path d="M6.8 15.2L10.8 16.4L5.4 19.6Z" fill="url(#mcbIceBubble)"/>
  <circle cx="8.4" cy="11.2" r="1.35" fill="#0353b8"/>
  <circle cx="12" cy="11.2" r="1.35" fill="#0353b8"/>
  <circle cx="15.6" cy="11.2" r="1.35" fill="#0353b8"/>
</svg>`;

const MIC_ON_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
  <defs>
    <linearGradient id="mcbIceMic" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#bcefff"/>
    </linearGradient>
  </defs>
  <rect x="9.1" y="4.2" width="5.8" height="9.6" rx="2.9" fill="url(#mcbIceMic)"/>
  <path d="M6.6 11.1A5.4 5.4 0 0 0 17.4 11.1" stroke="url(#mcbIceMic)" stroke-width="1.9" stroke-linecap="round"/>
  <path d="M12 16.5V19.6M8.5 19.6H15.5" stroke="url(#mcbIceMic)" stroke-width="1.9" stroke-linecap="round"/>
</svg>`;

const MIC_MUTED_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
  <defs>
    <linearGradient id="mcbMutedMic" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#eef6ff"/>
      <stop offset="100%" stop-color="#9dc0df"/>
    </linearGradient>
  </defs>
  <rect x="9.1" y="4.2" width="5.8" height="9.6" rx="2.9" fill="url(#mcbMutedMic)"/>
  <path d="M6.6 11.1A5.4 5.4 0 0 0 17.4 11.1" stroke="url(#mcbMutedMic)" stroke-width="1.9" stroke-linecap="round"/>
  <path d="M12 16.5V19.6M8.5 19.6H15.5" stroke="url(#mcbMutedMic)" stroke-width="1.9" stroke-linecap="round"/>
  <line x1="5.4" y1="5.4" x2="18.6" y2="18.6" stroke="#fca5a5" stroke-width="2.1" stroke-linecap="round"/>
</svg>`;

export function createMatchChatBar({ socket, myUserId, containerId = "root-game" } = {}) {
  injectMatchChatStyles();

  const existing = document.getElementById("match-chat-dock");
  if (existing) existing.remove();

  const host = document.getElementById(containerId) || document.body;
  const dock = document.createElement("div");
  dock.id = "match-chat-dock";
  dock.innerHTML = `
    <div class="mcb-history" id="mcb-history">
      <div class="mcb-empty">Chat trong trận — Nhấn Enter hoặc chọn Emoji</div>
    </div>

    <div class="mcb-popup" id="mcb-emoji-popup">
      <div class="mcb-emoji-grid" id="mcb-emoji-grid"></div>
    </div>

    <div class="mcb-popup" id="mcb-quick-popup">
      <div class="mcb-quick-list" id="mcb-quick-list">
        <div class="mcb-quick-title">CHAT NHANH TRONG TRẬN</div>
      </div>
    </div>

    <div class="mcb-bar">
      <button type="button" class="mcb-expand-btn" id="mcb-expand-btn" title="Mở rộng / Thu gọn lịch sử chat">
        <span id="mcb-expand-arrow">▲</span>
        <span class="mcb-expand-dot" id="mcb-unread-dot"></span>
      </button>

      <div class="mcb-input-wrap" id="mcb-input-wrap">
        <div class="mcb-latest-preview" id="mcb-latest-preview"></div>
        <input type="text" class="mcb-input" id="mcb-input" maxlength="160" autocomplete="off" placeholder="Nhấn để chat..." />
      </div>

      <button type="button" class="mcb-orb-btn" id="mcb-emoji-btn" title="Gửi biểu cảm (Emoji)">
        ${SMILEY_SVG}
      </button>
      <button type="button" class="mcb-orb-btn" id="mcb-chat-btn" title="Gửi tin nhắn / Chat nhanh">
        ${BUBBLE_SVG}
      </button>
      <button type="button" class="mcb-orb-btn mic-muted" id="mcb-mic-btn" title="Bật / Tắt Micro">
        ${MIC_MUTED_SVG}
      </button>
    </div>
  `;

  // Ngăn click trên thanh chat truyền xuống canvas Phaser bên dưới
  ["pointerdown", "mousedown", "click", "wheel"].forEach(evt => {
    dock.addEventListener(evt, (e) => e.stopPropagation());
  });

  host.appendChild(dock);

  const historyEl = dock.querySelector("#mcb-history");
  const inputEl = dock.querySelector("#mcb-input");
  const previewEl = dock.querySelector("#mcb-latest-preview");
  const expandBtn = dock.querySelector("#mcb-expand-btn");
  const expandArrow = dock.querySelector("#mcb-expand-arrow");
  const unreadDot = dock.querySelector("#mcb-unread-dot");
  const emojiBtn = dock.querySelector("#mcb-emoji-btn");
  const chatBtn = dock.querySelector("#mcb-chat-btn");
  const micBtn = dock.querySelector("#mcb-mic-btn");
  const emojiPopup = dock.querySelector("#mcb-emoji-popup");
  const emojiGrid = dock.querySelector("#mcb-emoji-grid");
  const quickPopup = dock.querySelector("#mcb-quick-popup");
  const quickList = dock.querySelector("#mcb-quick-list");

  let historyOpen = false;
  let activePopup = null; // "emoji" | "quick" | null
  let messages = [];

  function sendMessage(raw) {
    const text = String(raw || "").trim().slice(0, 160);
    if (!text) return;
    socket?.emit("chat:game:send", { message: text });
  }

  function closePopups() {
    activePopup = null;
    emojiPopup.classList.remove("open");
    quickPopup.classList.remove("open");
    emojiBtn.classList.remove("active");
    chatBtn.classList.remove("active");
  }

  function togglePopup(which) {
    if (activePopup === which) {
      closePopups();
      return;
    }
    closePopups();
    activePopup = which;
    if (which === "emoji") {
      emojiPopup.classList.add("open");
      emojiBtn.classList.add("active");
      void loadGuardians();
    } else if (which === "quick") {
      quickPopup.classList.add("open");
      chatBtn.classList.add("active");
    }
  }

  function syncPreviewVisibility() {
    const hasInput = inputEl.value.length > 0 || document.activeElement === inputEl;
    if (hasInput || !messages.length) {
      previewEl.classList.add("hidden");
      inputEl.placeholder = "Nhấn để chat...";
    } else {
      previewEl.classList.remove("hidden");
      inputEl.placeholder = "";
    }
  }

  function renderHistory() {
    if (!messages.length) {
      historyEl.innerHTML = `<div class="mcb-empty">Chat trong trận — Nhấn Enter hoặc chọn Emoji</div>`;
      previewEl.innerHTML = "";
      syncPreviewVisibility();
      return;
    }

    const myUid = Number(myUserId || 0);
    historyEl.innerHTML = messages.map(m => {
      const isMe = myUid && Number(m.user_id) === myUid;
      const who = isMe ? "Bạn" : (m.name || "Người chơi");
      return `<div class="mcb-msg-line"><span class="mcb-msg-name ${isMe ? "me" : ""}">${escapeHtml(who)}:</span><span>${formatMessageHtml(m)}</span></div>`;
    }).join("");
    historyEl.scrollTop = historyEl.scrollHeight;

    const last = messages[messages.length - 1];
    const lastIsMe = myUid && Number(last.user_id) === myUid;
    const lastWho = lastIsMe ? "Bạn" : (last.name || "Người chơi");
    previewEl.innerHTML = `<span class="mcb-msg-name ${lastIsMe ? "me" : ""}">${escapeHtml(lastWho)}:</span><span>${formatMessageHtml(last)}</span>`;
    syncPreviewVisibility();
  }

  let guardianRequest;
  function loadGuardians() {
    guardianRequest ??= rankSeasonLocker().then(result => {
      if (!dock.isConnected) return;
      emojiGrid.querySelectorAll(".mcb-guardian-title, .mcb-guardian").forEach(node => node.remove());
      const owned = new Map((result?.cosmetics || []).map(item => [item.guardian_id, item]));
      const buttons = [];
      for (const [id, item] of owned) {
        const token = `[linhvat:${id}]`;
        const image = seasonImageUrl(item.icon_url);
        if (!image || !seasonStickerId(token)) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "mcb-emoji-item mcb-guardian";
        button.title = item.name;
        button.innerHTML = `<img src="${image}" alt="${escapeHtml(item.name)}" />`;
        button.onclick = () => { sendMessage(token); closePopups(); };
        buttons.push(button);
      }
      if (!buttons.length) return;
      const title = document.createElement("div");
      title.className = "mcb-guardian-title";
      title.textContent = "Linh vật xếp hạng";
      emojiGrid.prepend(title, ...buttons);
    }).catch(() => {}).finally(() => { guardianRequest = null; });
    return guardianRequest;
  }

  // Tạo 50 nút Emoji
  for (let id = 1; id <= 50; id++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mcb-emoji-item";
    btn.title = `Emoji #${id}`;
    btn.innerHTML = `<img src="/assets/gameplay/emojis/PNG/thumbs_40/${id}.png" alt="e${id}" loading="lazy" />`;
    btn.addEventListener("click", () => {
      sendMessage(`[e:${id}]`);
      closePopups();
    });
    emojiGrid.appendChild(btn);
  }

  // Tạo danh sách Chat Nhanh
  QUICK_PHRASES.forEach(phrase => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mcb-quick-btn";
    btn.textContent = phrase;
    btn.addEventListener("click", () => {
      sendMessage(phrase);
      closePopups();
    });
    quickList.appendChild(btn);
  });

  // Sự kiện input
  inputEl.addEventListener("focus", () => {
    closePopups();
    syncPreviewVisibility();
  });
  inputEl.addEventListener("blur", syncPreviewVisibility);
  inputEl.addEventListener("input", syncPreviewVisibility);
  inputEl.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      if (inputEl.value.trim()) {
        sendMessage(inputEl.value);
        inputEl.value = "";
        syncPreviewVisibility();
      }
      inputEl.blur();
    } else if (e.key === "Escape") {
      inputEl.blur();
    }
  });

  // Nút mở rộng / thu gọn lịch sử
  expandBtn.addEventListener("click", () => {
    historyOpen = !historyOpen;
    historyEl.classList.toggle("open", historyOpen);
    expandArrow.textContent = historyOpen ? "▼" : "▲";
    if (historyOpen) {
      unreadDot.classList.remove("show");
      historyEl.scrollTop = historyEl.scrollHeight;
    }
  });

  emojiBtn.addEventListener("click", () => togglePopup("emoji"));
  chatBtn.addEventListener("click", () => {
    if (inputEl.value.trim()) {
      sendMessage(inputEl.value);
      inputEl.value = "";
      syncPreviewVisibility();
      inputEl.blur();
      return;
    }
    togglePopup("quick");
  });

  const syncMicButton = (snap = voiceChat.getSnapshot()) => {
    if (!micBtn) return;
    const on = !!snap?.micEnabled;
    const speaking = on && !!snap?.isSpeaking;
    micBtn.classList.toggle("mic-muted", !on);
    micBtn.classList.toggle("mic-speaking", speaking);
    micBtn.innerHTML = on ? MIC_ON_SVG : MIC_MUTED_SVG;
    micBtn.title = on ? (speaking ? "Đang nói (Bấm để tắt Micro)" : "Đang bật Micro (Bấm để tắt)") : "Bật Micro";
  };
  const unsubVoice = voiceChat.onStateChange(syncMicButton);
  micBtn?.addEventListener("click", () => {
    voiceChat.toggleMic();
  });

  const onOutsideClick = (e) => {
    if (!dock.contains(e.target)) {
      closePopups();
    }
  };
  document.addEventListener("pointerdown", onOutsideClick);

  return {
    appendMessage(msg) {
      if (!msg) return;
      messages.push({
        user_id: msg.user_id,
        name: msg.name,
        message: msg.message,
        time: msg.time || Date.now(),
        sticker: msg.sticker,
      });
      if (messages.length > 100) messages.shift();
      renderHistory();
      const myUid = Number(myUserId || 0);
      if (!historyOpen && myUid && Number(msg.user_id) !== myUid) {
        unreadDot.classList.add("show");
      }
    },
    setHistory(list) {
      if (!Array.isArray(list)) return;
      messages = list.slice(-100);
      renderHistory();
    },
    destroy() {
      try { unsubVoice?.(); } catch {}
      document.removeEventListener("pointerdown", onOutsideClick);
      dock.remove();
    },
  };
}
