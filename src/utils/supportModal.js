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

import { injectSupportStylesOnce } from "./supportModalStyles.js";
import { buildDomJellyBadgeHtml } from "./jellyBadge.js";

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

  // Tự động co giãn tỷ lệ .sup-shell khớp với khung game (#root-game) khi mở trên điện thoại hoặc zoom trình duyệt
  const shellEl = overlay.querySelector(".sup-shell");
  const syncModalScale = () => {
    if (!shellEl) return;
    const rect = mountHost.getBoundingClientRect();
    const hostW = rect.width || window.innerWidth;
    const hostH = rect.height || window.innerHeight;
    const scale = Math.min(1, (hostW * 0.90) / 820, (hostH * 0.84) / 500);
    shellEl.style.transform = scale < 0.998 ? `scale(${scale.toFixed(4)})` : "";
  };
  syncModalScale();
  window.addEventListener("resize", syncModalScale);
  const hostResizeObs = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncModalScale) : null;
  if (hostResizeObs) hostResizeObs.observe(mountHost);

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
    window.removeEventListener("resize", syncModalScale);
    if (hostResizeObs) { try { hostResizeObs.disconnect(); } catch {} }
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
    const statusPalette = { OPEN: "amber", IN_PROGRESS: "blue", RESOLVED: "green", CLOSED: "green" };
    const priorityPalette = { URGENT: "red", HIGH: "red", MEDIUM: "amber", LOW: "blue" };

    listEl.innerHTML = tickets
      .map((t) => {
        const prioText = String(t.priority || "MEDIUM").toUpperCase();
        const prioPal = priorityPalette[prioText] || "amber";
        const stText = statusLabel[t.status] || String(t.status || "");
        const stPal = statusPalette[t.status] || "amber";
        return `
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
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            ${buildDomJellyBadgeHtml({ text: prioText, palette: prioPal, height: 25, fontSize: 11.5, radius: 8.5, padX: 12, minWidth: 58 })}
            ${buildDomJellyBadgeHtml({ text: stText, palette: stPal, height: 25, fontSize: 11.5, radius: 8.5, padX: 12, minWidth: 74 })}
          </div>
        </div>
      `;
      })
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

