// =============================================================================
// src/admin/modules/overviewUsers.module.js — Overview, Users & Rooms
// =============================================================================
import { buildDomGameIconHtml } from "../../utils/gameIcons.js";
import { DEFAULT_WORLD_ANNOUNCEMENT, normalizeAnnouncementBadge } from "../../shared/worldAnnouncement.js";
import { announcementPreviewMarkup, updateAnnouncementPreview } from "../opsPreview.js";
import { mountServerTopology } from "../serverTopology.js";
import { createPlayerOperationsView } from "./playerOperations.module.js";

export function createOverviewUsersModule(ctx) {
  const { $, esc, fmtMoney, fmtDate, showToast, api, openModal, closeModal, setTabHtml } = ctx;
  const loadTab = (...a) => ctx.loadTab(...a);
  const renderAuditTableHtml = (...a) => ctx.renderAuditTableHtml(...a);
  const fmtVnd = (...a) => ctx.fmtVnd(...a);

// ═══════════════════════════════════════════════════════════════
//  1. OVERVIEW
// ═══════════════════════════════════════════════════════════════
let overviewRequest = 0;
let telemetryController = null;
let telemetryRetry = null;
let topologyVisual = null;
const metrics = [
  {
    key: "socket_connections",
    channel: "CH-01 · SOCKET",
    unit: "CONN",
    scaleRef: 20,
    title: "Kết nối Socket.IO",
    desc: "Phiên WebSocket đang mở",
    color: "red",
    svgIcon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/><path d="M2 8.82a15 15 0 0 1 20 0" opacity="0.45"/></svg>`,
  },
  {
    key: "online_users",
    channel: "CH-02 · PRESENCE",
    unit: "USERS",
    scaleRef: 16,
    title: "Người chơi online",
    desc: "Tài khoản đang kết nối",
    color: "cyan",
    tab: "users",
    svgIcon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="8" r="3.4"/><path d="M3.5 19.2a6 6 0 0 1 12 0"/><path d="M16.5 6.8a3.2 3.2 0 0 1 0 5.4" opacity="0.7"/><path d="M19.5 18.8a4.6 4.6 0 0 0-2.6-4.2" opacity="0.7"/></svg>`,
  },
  {
    key: "active_matches",
    channel: "CH-03 · MATCH",
    unit: "ROOMS",
    scaleRef: 8,
    title: "Ván bàn cờ đang chạy",
    desc: "Bàn cờ đang xử lý thời gian thực",
    color: "gold",
    tab: "rooms",
    svgIcon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 20.5 7.7 12 12.4 3.5 7.7 12 3"/><polyline points="3.5 12.2 12 16.9 20.5 12.2" opacity="0.75"/><polyline points="3.5 16.4 12 21.1 20.5 16.4" opacity="0.45"/></svg>`,
  },
];

const SPARK_SAMPLES = 18;
const telemetryHistory = Object.fromEntries(metrics.map((m) => [m.key, []]));
const telemetryPeak = Object.fromEntries(metrics.map((m) => [m.key, 0]));

function buildSparklinePaths(samples) {
  const w = 180;
  const h = 22;
  const padX = 4;
  const padTop = 3;
  const baseY = h - 3;
  const usableW = w - padX * 2;
  const usableH = baseY - padTop;
  const maxVal = Math.max(1, ...samples);
  const pts = samples.map((v, idx) => {
    const x = padX + (samples.length > 1 ? (idx / (samples.length - 1)) * usableW : usableW);
    const y = v <= 0 ? baseY : baseY - Math.max(0.14, v / maxVal) * usableH;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });
  let lineD = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = Number(((x0 + x1) / 2).toFixed(1));
    lineD += ` C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
  }
  const last = pts[pts.length - 1];
  const areaD = `${lineD} L ${last[0]} ${baseY} L ${pts[0][0]} ${baseY} Z`;
  return { lineD, areaD, tipX: last[0], tipY: last[1] };
}

function statsMarkup(stats) {
  const n = key => fmtMoney(stats[key]);
  const links = [
    ["users", "", "Tài khoản", n("total_users"), `${n("total_admins")} quản trị viên`],
    ["rooms", "", "Ván đã lưu", n("total_matches"), `${n("active_bots")} lượt bot tiếp quản đang chạy`],
    ["payments", "", "Doanh thu nạp tiền", fmtVnd(stats.total_revenue_vnd || 0), `Hôm nay ${fmtVnd(stats.today_revenue_vnd || 0)} · ${n("paid_orders")} đơn đã thanh toán`],
    ["security", "", "Kiểm duyệt tài khoản", `${n("banned_users")} khóa · ${n("muted_users")} cấm chat`, "Quản lý ban / mute"],
    ["characters", "", "Nhân vật và trang phục", `${n("total_characters")} / ${n("total_skins")}`, "Danh mục cửa hàng"],
    ["sprites", "maps", "Bản đồ và sảnh", `${n("total_maps")} / ${n("total_lobbies")}`, `${n("total_scenes")} giao diện BXH và Phòng nghiên cứu`],
    ["sprites", "", "Avatar và biểu cảm", `${n("total_avatars")} / ${n("total_emojis")}`, "Kho hình ảnh"],
    ["tarots", "", "Thẻ bài và câu hỏi", `${n("total_tarots")} / ${n("total_questions")}`, "Tarot và Quiz"],
    ["sprites", "audio", "Âm thanh và NPC", `${fmtMoney(stats.total_audio_tracks ?? 19)} / ${n("total_npcs")}`, `${n("custom_audio_tracks")} âm thanh tùy chỉnh`],
  ];
  return links.map(([tab, sub, title, value, label]) => `
    <button type="button" class="ops-stat" data-jump-tab="${tab}" data-jump-sub="${sub}">
      <span>${title}</span><strong>${value}</strong><small>${label}</small>
    </button>
  `).join("");
}

function updateTelemetry(root, stats) {
  for (const metric of metrics) {
    const raw = stats[metric.key];
    const hasValue = raw !== null && raw !== undefined && Number.isFinite(Number(raw));
    const value = hasValue ? Math.max(0, Number(raw)) : 0;
    const card = root.querySelector(`[data-metric="${metric.key}"]`);
    if (!card) continue;

    // Cập nhật lịch sử sparkline & mức đỉnh phiên
    const hist = telemetryHistory[metric.key];
    if (hist.length === 0) {
      for (let i = 0; i < SPARK_SAMPLES - 1; i++) hist.push(0);
      hist.push(value);
    } else {
      hist.push(value);
      if (hist.length > SPARK_SAMPLES) hist.shift();
    }
    if (value > telemetryPeak[metric.key]) telemetryPeak[metric.key] = value;
    const peak = telemetryPeak[metric.key];

    card.classList.toggle("is-active", value > 0);

    const counter = card.querySelector(".ops-metric-val");
    const formatted = hasValue ? fmtMoney(value) : "—";
    if (counter && counter.textContent !== formatted) {
      counter.textContent = formatted;
      counter.classList.remove("is-bump");
      void counter.offsetWidth;
      counter.classList.add("is-bump");
    }

    const detail = card.querySelector(".ops-metric-sub");
    if (detail) detail.textContent = hasValue ? metric.desc : "Chờ số liệu từ máy chủ";

    const pill = card.querySelector(".ops-metric-pill");
    if (pill) pill.textContent = value > 0 ? "HOẠT ĐỘNG" : "CHỜ TẢI";

    const peakEl = card.querySelector(".ops-metric-peak");
    if (peakEl) peakEl.textContent = peak > 0 ? `ĐỈNH ${fmtMoney(peak)}` : "STANDBY";

    // Cập nhật đồ thị sparkline thời gian thực
    const { lineD, areaD, tipX, tipY } = buildSparklinePaths(hist);
    const sparkLine = card.querySelector(".ops-spark-line");
    const sparkArea = card.querySelector(".ops-spark-area");
    const sparkDot = card.querySelector(".ops-spark-dot");
    if (sparkLine) sparkLine.setAttribute("d", lineD);
    if (sparkArea) sparkArea.setAttribute("d", areaD);
    if (sparkDot) {
      sparkDot.setAttribute("cx", String(tipX));
      sparkDot.setAttribute("cy", String(tipY));
    }

    // Cập nhật thanh LED tín hiệu 6 mức
    const litBars = value <= 0
      ? 0
      : Math.min(6, Math.max(1, Math.ceil((value / Math.max(metric.scaleRef, peak || 1)) * 6)));
    card.querySelectorAll(".ops-metric-bars > i").forEach((bar, idx) => {
      bar.classList.toggle("is-on", idx < litBars);
    });
  }
  topologyVisual?.setMetrics(stats);
}

function setTelemetryMode(root, state) {
  if (!root?.isConnected || root.dataset.telemetry === state) return;
  root.dataset.telemetry = state;
  root.querySelector("#opsTelemetryStatus").textContent = {
    push: "[ TRỰC TIẾP ]", poll: "[ CẬP NHẬT ĐỊNH KỲ ]", paused: "[ TẠM DỪNG ]",
  }[state];
  topologyVisual?.setTelemetryState(state);
}

function stopOverviewTelemetry() {
  clearTimeout(telemetryRetry);
  telemetryRetry = null;
  const controller = telemetryController;
  telemetryController = null;
  controller?.abort();
  setTelemetryMode($("opsOverview"), "paused");
  if (!$("opsOverview")?.isConnected && topologyVisual) {
    topologyVisual.destroy();
    topologyVisual = null;
  }
}

async function startOverviewTelemetry() {
  if (telemetryController || telemetryRetry || !ctx.canStreamOverview()) return;
  const root = $("opsOverview");
  const token = localStorage.getItem(ctx.TOKEN_KEY);
  if (!root || !token) return;
  const controller = new AbortController();
  const { signal } = controller;
  telemetryController = controller;
  setTelemetryMode(root, "poll");
  let retryDelay = 3500;
  try {
    const response = await fetch("/api/admin/overview/stream", {
      headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" }, signal,
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/event-stream") || !response.body) {
      retryDelay = 15_000;
      await response.body?.cancel();
      return;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    try {
      let pending = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done || signal.aborted || !root.isConnected) break;
        pending += decoder.decode(value, { stream: true });
        let nextBreak;
        while ((nextBreak = pending.indexOf("\n\n")) !== -1) {
          const message = pending.slice(0, nextBreak);
          pending = pending.slice(nextBreak + 2);
          if (message.startsWith("data: ")) {
            updateTelemetry(root, JSON.parse(message.slice(6)));
            setTelemetryMode(root, "push");
          }
        }
      }
      if (root.dataset.telemetry === "push") retryDelay = 350;
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  } catch {
    // Keep the normal overview snapshots available if the stream drops.
  } finally {
    if (telemetryController === controller) {
      telemetryController = null;
      setTelemetryMode(root, "poll");
      if (ctx.canStreamOverview()) {
        telemetryRetry = setTimeout(() => {
          telemetryRetry = null;
          startOverviewTelemetry();
        }, retryDelay);
      }
    }
  }
}

function updateOverview(root, stats, logs) {
  if (root.dataset.telemetry !== "push") updateTelemetry(root, stats);
  const detail = root.querySelector("[data-ops-stats]");
  const html = statsMarkup(stats);
  if (detail.dataset.rendered !== html) {
    detail.innerHTML = html;
    detail.dataset.rendered = html;
  }
  const audit = root.querySelector("[data-ops-audit]");
  const auditHtml = renderAuditTableHtml(logs);
  if (audit.dataset.rendered !== auditHtml) {
    audit.innerHTML = auditHtml;
    audit.dataset.rendered = auditHtml;
  }
}

async function renderOverview() {
  const request = ++overviewRequest;
  const existing = $("opsOverview");
  const [res, announcement] = await Promise.all([
    api("/overview"),
    existing ? null : api("/world-announcement").catch(() => null),
  ]);
  if (request !== overviewRequest || ctx.state.currentTab !== "overview") return;
  if (!res?.success) throw new Error(res?.message || "Không tải được thống kê tổng quan");
  if (existing?.isConnected) {
    updateOverview(existing, res.stats || {}, res.recent_logs || []);
    return;
  }

  let icon = normalizeAnnouncementBadge(announcement?.icon);
  setTabHtml(`
    <div id="opsOverview" class="ops-overview" data-telemetry="paused">
      <section class="ops-panel ops-network-panel hud-box" aria-labelledby="opsNetworkHeading">
        <div class="ops-section-head">
          <h3 id="opsNetworkHeading">[ HOẠT ĐỘNG MÁY CHỦ ]</h3>
          <div class="ops-section-actions">
            <span id="opsTelemetryStatus" class="ops-telemetry-status">[ TẠM DỪNG ]</span>
            <button type="button" class="btn btn-ghost btn-sm" data-jump-tab="liveops">Điều phối máy chủ →</button>
          </div>
        </div>
        <div class="ops-network-layout">
          <div class="ops-topology" id="opsTopologyStage" aria-label="Sơ đồ lưu lượng máy chủ trực tiếp"></div>
          <div class="ops-metrics">
            ${metrics.map(({ key, channel, unit, title, desc, color, svgIcon, tab }) => `
              <div class="ops-metric ${color}" data-metric="${key}">
                <div class="ops-metric-top">
                  <span class="ops-metric-ch">${channel}</span>
                  <div class="ops-metric-badges">
                    <span class="ops-metric-peak">STANDBY</span>
                    <span class="ops-metric-pill">CHỜ TẢI</span>
                  </div>
                </div>
                <div class="ops-metric-main">
                  <span class="ops-metric-icon" aria-hidden="true">${svgIcon}</span>
                  <div class="ops-metric-info">
                    <span class="ops-metric-label">${title}</span>
                    ${tab
                      ? `<button type="button" class="ops-metric-link" data-jump-tab="${tab}">Xem chi tiết <span aria-hidden="true">→</span></button>`
                      : `<small class="ops-metric-sub">${desc}</small>`}
                  </div>
                  <div class="ops-metric-kpi">
                    <strong class="ops-metric-val">—</strong>
                    <span class="ops-metric-unit">${unit}</span>
                  </div>
                </div>
                <div class="ops-metric-foot">
                  <svg class="ops-spark" viewBox="0 0 180 22" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <linearGradient id="opsSparkGrad_${key}" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="currentColor" stop-opacity="0.34"/>
                        <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
                      </linearGradient>
                    </defs>
                    <line class="ops-spark-base" x1="4" y1="19" x2="176" y2="19"/>
                    <path class="ops-spark-area" d="M 4 19 L 176 19 L 176 19 L 4 19 Z" fill="url(#opsSparkGrad_${key})"/>
                    <path class="ops-spark-line" d="M 4 19 L 176 19"/>
                    <circle class="ops-spark-dot" cx="176" cy="19" r="2.6"/>
                  </svg>
                  <div class="ops-metric-bars" aria-hidden="true">
                    <i></i><i></i><i></i><i></i><i></i><i></i>
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
        <p class="ops-topology-note">Di chuột vào từng thẻ bên phải để làm nổi bật luồng dữ liệu tương ứng. Số kết nối Socket.IO và số tài khoản online được thống kê độc lập.</p>
      </section>

      <section class="ops-panel ops-announcement hud-box" aria-labelledby="opsAnnouncementHeading">
        <div class="ops-section-head"><div><h3 id="opsAnnouncementHeading">[ THÔNG BÁO CHAT THẾ GIỚI ]</h3><p>Soạn và xem trước khi phát tới người chơi.</p></div></div>
        <div class="ops-ann-layout">
          <div>
            <div class="ops-ann-icons" aria-label="Biểu tượng thông báo">
              ${[["HOT", "tag_hot"], ["NEW", "tag_new"], ["TOP", "tag_top"]].map(([badge, sprite]) => `
                <button type="button" class="btn btn-ghost btn-sm ov-ann-icon" data-ann-icon="${badge}">
                  ${buildDomGameIconHtml(sprite, 24, { pad: 0 })}<span>${badge}</span>
                </button>`).join("")}
            </div>
            <label class="ops-field-label" for="ovWorldAnnInput">Nội dung thông báo</label>
            <textarea id="ovWorldAnnInput" rows="2" maxlength="360" placeholder="Nhập thông báo…">${esc(announcement?.message || "")}</textarea>
          </div>
          <div class="ops-ann-preview">
            <div class="ops-preview-label">Xem trước trong chat</div>
            ${announcementPreviewMarkup()}
            <div class="ops-ann-actions">
              <button type="button" id="ovWorldAnnResetBtn" class="btn btn-ghost btn-sm">Dùng mẫu mặc định</button>
              <button type="button" id="ovWorldAnnSendBtn" class="btn btn-primary btn-sm">Phát thông báo</button>
            </div>
          </div>
        </div>
      </section>

      <details class="ops-panel ops-details hud-box">
        <summary>Chỉ số tài khoản, tài nguyên và doanh thu</summary>
        <div class="ops-stat-grid" data-ops-stats></div>
      </details>

      <details class="ops-panel ops-details hud-box" open>
        <summary>Hoạt động quản trị gần đây</summary>
        <div data-ops-audit></div>
      </details>
    </div>
  `);

  const root = $("opsOverview");
  topologyVisual?.destroy();
  topologyVisual = mountServerTopology($("opsTopologyStage"));
  topologyVisual?.setTelemetryState(root.dataset.telemetry || "paused");
  root.querySelectorAll(".ops-metric[data-metric]").forEach((card) => {
    card.addEventListener("mouseenter", () => topologyVisual?.setHighlight(card.dataset.metric));
    card.addEventListener("mouseleave", () => topologyVisual?.setHighlight(null));
  });
  updateOverview(root, res.stats || {}, res.recent_logs || []);
  const message = $("ovWorldAnnInput");
  const send = $("ovWorldAnnSendBtn");
  const badgeButtons = root.querySelectorAll("[data-ann-icon]");
  const renderPreview = () => {
    badgeButtons.forEach(button => {
      const active = button.dataset.annIcon === icon;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    updateAnnouncementPreview(root, message.value, icon);
  };
  badgeButtons.forEach(button => button.onclick = () => {
    icon = normalizeAnnouncementBadge(button.dataset.annIcon);
    renderPreview();
  });
  message.oninput = renderPreview;
  $("ovWorldAnnResetBtn").onclick = () => {
    message.value = DEFAULT_WORLD_ANNOUNCEMENT;
    icon = "HOT";
    renderPreview();
  };
  send.onclick = async () => {
    send.disabled = true;
    try {
      const response = await api("/world-announcement", {
        method: "PUT", body: JSON.stringify({ message: message.value.trim(), icon }),
      });
      showToast(response?.success ? "Đã phát thông báo tới Chat Thế Giới" : response?.message || "Không thể phát thông báo", response?.success ? "success" : "error");
    } catch (error) {
      showToast(error.message || "Không thể phát thông báo", "error");
    } finally {
      send.disabled = false;
    }
  };
  root.onclick = event => {
    const button = event.target.closest("[data-jump-tab]");
    if (!button) return;
    const { jumpTab, jumpSub } = button.dataset;
    if (jumpTab === "sprites" && jumpSub) ctx.state.studioSubTab = jumpSub;
    loadTab(jumpTab);
  };
  renderPreview();
}

// ═══════════════════════════════════════════════════════════════
//  2. USERS & BAN / MUTE
// ═══════════════════════════════════════════════════════════════
const renderUsers = createPlayerOperationsView(ctx);

function openEditUserModal(userId) {
  const u = ctx.state.cacheUsers.find(x => Number(x.id) === Number(userId));
  if (!u) return;
  openModal(`CHỈNH SỬA NGƯỜI CHƠI #${u.id}`, `
    <form id="editUserForm">
      <div class="field"><label>Tên hiển thị</label><input name="name" value="${esc(u.name || "")}" required /></div>
      <div class="form-grid-2">
        <div class="field"><label>Ecoin</label><input name="ecoin" type="number" min="0" value="${Number(u.ecoin || 0)}" required /></div>
        <div class="field">
          <label>Vai trò</label>
          <select name="role">
            <option value="user" ${u.role !== "admin" ? "selected" : ""}>User</option>
            <option value="admin" ${u.role === "admin" ? "selected" : ""}>Admin</option>
          </select>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label>Tích nạp (VND)</label><input name="total_topup_vnd" type="number" min="0" step="10000" value="${Number(u.total_topup_vnd || 0)}" /></div>
        <div class="field">
          <label>Cấp Đánh Giá (VIP)</label>
          <select name="vip_tier">
            <option value="" ${!u.vip_tier ? "selected" : ""}>Chưa có (tính theo VND)</option>
            <option value="F" ${u.vip_tier === "F" ? "selected" : ""}>F (20,000đ)</option>
            <option value="E" ${u.vip_tier === "E" ? "selected" : ""}>E (50,000đ)</option>
            <option value="D" ${u.vip_tier === "D" ? "selected" : ""}>D (150,000đ)</option>
            <option value="C" ${u.vip_tier === "C" ? "selected" : ""}>C (300,000đ)</option>
            <option value="SS" ${u.vip_tier === "SS" ? "selected" : ""}>SS (700,000đ)</option>
            <option value="VIP" ${u.vip_tier === "VIP" ? "selected" : ""}>VIP (1,500,000đ)</option>
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu thay đổi</button>
      </div>
    </form>
  `);
  $("editUserForm").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const vipVal = fd.get("vip_tier");
    const topupVal = Number(fd.get("total_topup_vnd") || 0);
    const payload = {
      name: fd.get("name"),
      role: fd.get("role"),
      total_topup_vnd: topupVal,
    };
    if (Number(fd.get("ecoin")) !== Number(u.ecoin || 0)) payload.ecoin = Number(fd.get("ecoin"));
    if (vipVal !== "") payload.vip_tier = vipVal;
    const res = await api(`/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    if (ctx.state.currentTab === "users") await renderUsers().catch(error => showToast(error.message, "error"));
  };
}

function openBanUserModal(userId) {
  const u = ctx.state.cacheUsers.find(x => Number(x.id) === Number(userId));
  if (!u) return;
  openModal(`KHÓA TÀI KHOẢN: ${u.name || u.username}`, `
    <form id="banUserForm">
      <div class="field">
        <label>Thời hạn khóa</label>
        <select name="duration_minutes">
          <option value="60">1 giờ</option>
          <option value="1440" selected>24 giờ (1 ngày)</option>
          <option value="10080">7 ngày</option>
          <option value="43200">30 ngày</option>
          <option value="">Vĩnh viễn</option>
        </select>
      </div>
      <div class="field">
        <label>Lý do khóa</label>
        <input name="reason" value="Vi phạm quy định cộng đồng" required />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-danger">Xác nhận khóa &amp; ngắt kết nối</button>
      </div>
    </form>
  `);
  $("banUserForm").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const dur = fd.get("duration_minutes");
    const res = await api(`/users/${u.id}/ban`, {
      method: "POST",
      body: JSON.stringify({ duration_minutes: dur ? Number(dur) : null, reason: fd.get("reason") }),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    if (ctx.state.currentTab === "users") await renderUsers().catch(error => showToast(error.message, "error"));
  };
}

function openMuteUserModal(userId) {
  const u = ctx.state.cacheUsers.find(x => Number(x.id) === Number(userId));
  if (!u) return;
  openModal(`CẤM CHAT (MUTE): ${u.name || u.username}`, `
    <form id="muteUserForm">
      <div class="field">
        <label>Thời hạn cấm chat</label>
        <select name="duration_minutes">
          <option value="15">15 phút</option>
          <option value="60" selected>1 giờ</option>
          <option value="360">6 giờ</option>
          <option value="1440">24 giờ</option>
          <option value="10080">7 ngày</option>
        </select>
      </div>
      <div class="field">
        <label>Lý do cấm chat</label>
        <input name="reason" value="Spam / ngôn từ không phù hợp" required />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-warning">Xác nhận cấm chat</button>
      </div>
    </form>
  `);
  $("muteUserForm").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = await api(`/users/${u.id}/mute`, {
      method: "POST",
      body: JSON.stringify({ duration_minutes: Number(fd.get("duration_minutes")), reason: fd.get("reason") }),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    if (ctx.state.currentTab === "users") await renderUsers().catch(error => showToast(error.message, "error"));
  };
}

// ═══════════════════════════════════════════════════════════════
//  3. ROOMS
// ═══════════════════════════════════════════════════════════════
async function renderRooms(status = "all") {
  const res = await api(`/rooms?status=${encodeURIComponent(status)}`);
  const rooms = res.rooms || [];

  setTabHtml(`
    <div class="panel">
      <div class="panel-head">
        <div class="toolbar">
          <select id="roomStatusSelect">
            <option value="all" ${status === "all" ? "selected" : ""}>Tất cả trạng thái</option>
            <option value="playing" ${status === "playing" ? "selected" : ""}>Đang chơi (playing)</option>
            <option value="waiting" ${status === "waiting" ? "selected" : ""}>Đang chờ (waiting)</option>
            <option value="finished" ${status === "finished" ? "selected" : ""}>Đã kết thúc (finished)</option>
          </select>
          <button id="roomFilterBtn" class="btn btn-primary btn-sm">LỌC</button>
        </div>
        <div class="muted">${rooms.length} rooms</div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>PHÒNG</th>
              <th>CHỦ PHÒNG</th>
              <th>CHẾ ĐỘ / CƯỢC</th>
              <th>TRẠNG THÁI</th>
              <th>TRỰC TIẾP (IN-MEMORY)</th>
              <th>HÀNH ĐỘNG</th>
            </tr>
          </thead>
          <tbody>
            ${rooms.length === 0 ? `<tr><td colspan="6" class="empty-state">Không có phòng nào</td></tr>` : rooms.map(r => `
              <tr>
                <td class="cyan-val"><strong>#${r.id}</strong> ${Number(r.is_private) === 1 ? "[LOCK]" : ""}</td>
                <td>${esc(r.host_name)}</td>
                <td>
                  <div>${esc(r.match_mode || "solo_4")} (${r.current_players}/${r.max_players})</div>
                  <div class="muted">cược: <span class="cyan-val">${fmtMoney(r.bet_ecoin)}</span></div>
                </td>
                <td><span class="badge badge-${esc(r.room_status)}">[${esc(r.room_status)}]</span></td>
                <td>
                  ${r.live_in_memory
                    ? `<div><span class="badge badge-online">[LIVE • T${r.live_turn} • ${esc(r.live_phase)}]</span></div>
                       <div class="muted">${(r.live_players || []).map(p => `${p.is_bot ? "[BOT] " : ""}${esc(p.name)} (${fmtMoney(p.cash)})`).join(" | ")}</div>`
                    : `<span class="muted">không có state live</span>`}
                </td>
                <td class="actions-cell">
                  ${r.room_status !== "finished" || r.live_in_memory
                    ? `<button class="btn btn-warning btn-sm" data-act="close-room" data-id="${r.id}">Buộc đóng</button>`
                    : ""}
                  <button class="btn btn-danger btn-sm" data-act="delete-room" data-id="${r.id}">Xóa</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);
  $("roomFilterBtn").onclick = () => renderRooms($("roomStatusSelect").value);
}


  return {
    renderOverview,
    startOverviewTelemetry,
    stopOverviewTelemetry,
    renderUsers,
    openEditUserModal,
    openBanUserModal,
    openMuteUserModal,
    renderRooms,
  };
}
