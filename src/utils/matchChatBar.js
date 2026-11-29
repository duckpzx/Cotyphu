/**
 * matchChatBar.js — Thanh Chat Trong Trận đặt giữa mép dưới màn hình (phong cách CPVM chuẩn)
 * Đồng bộ hoàn toàn với Socket.IO channel "game" (chat:game:send / chat:game:message / chat:game:history)
 * Hỗ trợ:
 *  - Khung tối bo góc đặt giữa đáy màn hình (giữa 2 thẻ HUD người chơi)
 *  - Ô nhập chat trực tiếp (gõ Tiếng Việt mượt, Enter để gửi) + tự hiển thị tin mới nhất
 *  - Nút Mặt Cười xanh cyan bóng: mở bảng 50 Emoji PNG (/assets/resources/Emoji/PNG/thumbs_40/1..50.png)
 *  - Nút Bong Bóng Chat xanh cyan bóng: gửi tin đang nhập hoặc mở danh sách Câu Chat Nhanh
 *  - Mũi tên ▲/▼ góc trên phải: mở rộng xem toàn bộ lịch sử chat trong trận / thu gọn
 */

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
      width: clamp(300px, 34%, 420px);
      z-index: 620;
      font-family: 'Signika', 'Segoe UI', system-ui, sans-serif;
      pointer-events: auto;
      user-select: none;
    }

    /* Khung lịch sử mở rộng phía trên */
    .mcb-history {
      display: none;
      max-height: 168px;
      overflow-y: auto;
      margin: 0 2px 4px;
      padding: 8px 10px;
      background: rgba(10, 14, 22, 0.86);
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

    /* Thanh dock chính giống hệt ảnh mẫu */
    .mcb-bar {
      position: relative;
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 7px 10px 6px;
      background: linear-gradient(180deg, rgba(16, 20, 28, 0.80) 0%, rgba(8, 10, 16, 0.90) 100%);
      border: 1.5px solid rgba(255, 255, 255, 0.14);
      border-bottom: none;
      border-radius: 14px 14px 0 0;
      box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      box-sizing: border-box;
    }

    /* Mũi tên nhỏ góc trên phải giống ảnh mẫu */
    .mcb-expand-btn {
      position: absolute;
      top: 2px;
      right: 6px;
      width: 18px;
      height: 12px;
      border: none;
      background: transparent;
      color: #9be7ff;
      font-size: 9px;
      line-height: 1;
      padding: 0;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0.88;
      transition: transform 0.15s ease, opacity 0.15s ease;
      z-index: 3;
    }
    .mcb-expand-btn:hover {
      opacity: 1;
      transform: translateY(-1px);
    }
    .mcb-expand-dot {
      position: absolute;
      top: -1px;
      right: -2px;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ef4444;
      border: 1px solid #ffffff;
      display: none;
    }
    .mcb-expand-dot.show {
      display: block;
    }

    /* Ô khung tối bo góc chứa tin mới nhất / nhập chữ */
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

    /* 2 nút tròn xanh cyan bóng chuẩn ảnh mẫu */
    .mcb-orb-btn {
      position: relative;
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1.8px solid #d9f7ff;
      background: linear-gradient(180deg, #7beaff 0%, #1bc0f2 50%, #007ec4 100%);
      box-shadow:
        0 2px 6px rgba(0, 0, 0, 0.45),
        inset 0 2px 2px rgba(255, 255, 255, 0.72),
        inset 0 -2px 3px rgba(0, 64, 120, 0.45);
      padding: 0;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .mcb-orb-btn::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 5px;
      right: 5px;
      height: 10px;
      border-radius: 99px;
      background: linear-gradient(180deg, rgba(255,255,255,0.58), rgba(255,255,255,0));
      pointer-events: none;
    }
    .mcb-orb-btn:hover {
      filter: brightness(1.1);
      transform: translateY(-1px);
    }
    .mcb-orb-btn:active {
      transform: scale(0.94);
    }
    .mcb-orb-btn.active {
      border-color: #fde047;
      box-shadow: 0 0 10px rgba(56, 189, 248, 0.75), inset 0 2px 2px rgba(255, 255, 255, 0.75);
    }

    /* Popup Emoji & Câu Chat Nhanh nổi ngay trên thanh chat */
    .mcb-popup {
      display: none;
      position: absolute;
      bottom: calc(100% + 6px);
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

function formatMessageHtml(text) {
  const safe = escapeHtml(text);
  return safe.replace(/\[e:(\d{1,2})\]/g, (_, id) => {
    const n = Number(id);
    if (n < 1 || n > 50) return `[e:${id}]`;
    return `<img class="mcb-msg-emoji" src="/assets/resources/Emoji/PNG/thumbs_40/${n}.png" alt="e${n}" />`;
  });
}

const SMILEY_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
  <circle cx="12" cy="12" r="9" fill="#ffffff" stroke="#026aa7" stroke-width="1.4"/>
  <circle cx="9" cy="10" r="1.4" fill="#026aa7"/>
  <circle cx="15" cy="10" r="1.4" fill="#026aa7"/>
  <path d="M8.2 14.2C9.2 16 14.8 16 15.8 14.2" stroke="#026aa7" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

const BUBBLE_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none">
  <path d="M12 4C6.9 4 3 7.3 3 11.4C3 13.4 3.9 15.2 5.4 16.5L4.3 20.2L8.4 18.4C9.5 18.7 10.7 18.9 12 18.9C17.1 18.9 21 15.6 21 11.4C21 7.3 17.1 4 12 4Z" fill="#ffffff" stroke="#026aa7" stroke-width="1.3" stroke-linejoin="round"/>
  <circle cx="8.6" cy="11.4" r="1.35" fill="#0284c7"/>
  <circle cx="12" cy="11.4" r="1.35" fill="#0284c7"/>
  <circle cx="15.4" cy="11.4" r="1.35" fill="#0284c7"/>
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
      return `<div class="mcb-msg-line"><span class="mcb-msg-name ${isMe ? "me" : ""}">${escapeHtml(who)}:</span><span>${formatMessageHtml(m.message)}</span></div>`;
    }).join("");
    historyEl.scrollTop = historyEl.scrollHeight;

    const last = messages[messages.length - 1];
    const lastIsMe = myUid && Number(last.user_id) === myUid;
    const lastWho = lastIsMe ? "Bạn" : (last.name || "Người chơi");
    previewEl.innerHTML = `<span class="mcb-msg-name ${lastIsMe ? "me" : ""}">${escapeHtml(lastWho)}:</span><span>${formatMessageHtml(last.message)}</span>`;
    syncPreviewVisibility();
  }

  // Tạo 50 nút Emoji
  for (let id = 1; id <= 50; id++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mcb-emoji-item";
    btn.title = `Emoji #${id}`;
    btn.innerHTML = `<img src="/assets/resources/Emoji/PNG/thumbs_40/${id}.png" alt="e${id}" loading="lazy" />`;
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
      document.removeEventListener("pointerdown", onOutsideClick);
      dock.remove();
    },
  };
}
