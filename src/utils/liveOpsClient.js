// =============================================================================
// src/utils/liveOpsClient.js
// Client-side LiveOps Guard:
//   - Banner thông báo khi Server ở trạng thái DRAINING (chờ rút trận)
//   - Màn hình Bảo Trì (MAINTENANCE) tự động mở cho người ở sảnh/login,
//     KHÔNG cắt ngang người đang đấu trong BoardScene (chờ đánh xong ván mới hiện),
//     và hỗ trợ Admin Bypass để Admin vào test trực tiếp.
//   - Popup Đồng Bộ Phiên Bản Mới (system:release_sync) với Patch Notes.
// =============================================================================
import { SERVER_URL } from "../config.js";

let _gameRef = null;
let _state = null;
let _initialReleaseVersion = null;
let _pendingSync = null;
let _pollTimer = null;
let _countdownTimer = null;
let _sceneWatcherTimer = null;
let _lastWasInMatch = false;
let _wasBlockedMaint = false;
let _styleInjected = false;
let _previewPatched = false;
let _previewReleaseMeta = null;

const PREVIEW_CONFIG_PATHS = [
  "/api/assets/map-config",
  "/api/assets/lobby-config",
  "/api/assets/scene-config/",
  "/api/weather-config",
  "/api/dice-config",
  "/api/world-announcement",
];

function getActivePreviewReleaseId() {
  try {
    const qp = new URLSearchParams(window.location.search).get("preview_release");
    if (qp && Number(qp) > 0) return Number(qp);
    const ss = sessionStorage.getItem("cp_preview_release_id");
    if (ss && Number(ss) > 0) return Number(ss);
  } catch {}
  return null;
}

function getAdminPreviewToken() {
  try {
    return localStorage.getItem("cotyphu_admin_token") || getStoredToken() || "";
  } catch {
    return getStoredToken() || "";
  }
}

function isPreviewConfigUrl(rawUrl) {
  const s = String(rawUrl || "");
  return PREVIEW_CONFIG_PATHS.some(p => s.includes(p));
}

function appendPreviewQuery(rawUrl, previewId) {
  const s = String(rawUrl || "");
  if (s.includes("preview_release=")) return s;
  return `${s}${s.includes("?") ? "&" : "?"}preview_release=${encodeURIComponent(previewId)}`;
}

function renderPreviewPill(meta) {
  ensureStyles();
  let el = document.getElementById("cp-liveops-preview-pill");
  if (!el) {
    el = document.createElement("div");
    el.id = "cp-liveops-preview-pill";
    el.className = "cp-lo-preview-pill";
    getHostContainer().appendChild(el);
  }
  const label = meta
    ? `ADMIN PREVIEW · ${escHtml(meta.version_code)} (${escHtml(meta.title)})`
    : `ADMIN PREVIEW · Phiên #${getActivePreviewReleaseId()}`;
  el.innerHTML = `
    <span class="cp-lo-dot-cyan"></span>
    <span>${label}</span>
    <button type="button" id="cp-lo-exit-preview">Thoát xem trước</button>
  `;
  const btn = document.getElementById("cp-lo-exit-preview");
  if (btn) {
    btn.onclick = () => {
      try { sessionStorage.removeItem("cp_preview_release_id"); } catch {}
      const cleanUrl = window.location.origin + window.location.pathname;
      window.location.href = cleanUrl;
    };
  }
}

export function bootstrapAdminPreviewMode() {
  const previewId = getActivePreviewReleaseId();
  if (!previewId) return;

  if (!_previewPatched) {
    _previewPatched = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      const pid = getActivePreviewReleaseId();
      const urlStr = typeof input === "string" ? input : input?.url;
      if (pid && urlStr && isPreviewConfigUrl(urlStr)) {
        const nextUrl = appendPreviewQuery(urlStr, pid);
        const tok = getAdminPreviewToken();
        const headers = new Headers(init?.headers || (typeof input !== "string" ? input?.headers : undefined) || {});
        if (tok && !headers.has("X-Admin-Preview-Token")) {
          headers.set("X-Admin-Preview-Token", tok);
        }
        const nextInit = { ...(init || {}), headers };
        return origFetch(typeof input === "string" ? nextUrl : new Request(nextUrl, input), nextInit);
      }
      return origFetch(input, init);
    };

    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      const pid = getActivePreviewReleaseId();
      if (pid && url && isPreviewConfigUrl(url)) {
        this._cpPreviewInject = true;
        return origOpen.call(this, method, appendPreviewQuery(url, pid), ...rest);
      }
      this._cpPreviewInject = false;
      return origOpen.call(this, method, url, ...rest);
    };
    XMLHttpRequest.prototype.send = function (...args) {
      if (this._cpPreviewInject) {
        const tok = getAdminPreviewToken();
        if (tok) {
          try { this.setRequestHeader("X-Admin-Preview-Token", tok); } catch {}
        }
      }
      return origSend.apply(this, args);
    };
  }

  // Xác thực quyền Admin & lấy thông tin bản Nháp để hiển thị badge
  const tok = getAdminPreviewToken();
  fetch(`${SERVER_URL}/api/liveops/preview/${previewId}?t=${Date.now()}`, {
    headers: tok ? { "X-Admin-Preview-Token": tok } : {},
  })
    .then(r => r.json())
    .then(data => {
      if (data?.success && data.release) {
        _previewReleaseMeta = data.release;
        renderPreviewPill(_previewReleaseMeta);
      } else {
        try { sessionStorage.removeItem("cp_preview_release_id"); } catch {}
      }
    })
    .catch(() => {});
}

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem("playerData");
    if (!raw) return null;
    const pd = JSON.parse(raw);
    return pd?.user || null;
  } catch {
    return null;
  }
}

function getStoredToken() {
  try {
    const raw = localStorage.getItem("playerData");
    if (!raw) return localStorage.getItem("token") || null;
    const pd = JSON.parse(raw);
    return pd?.token || localStorage.getItem("token") || null;
  } catch {
    return null;
  }
}

function isPlayerInActiveMatch() {
  try {
    if (_gameRef?.scene?.isActive?.("BoardScene")) return true;
  } catch {}
  return false;
}

function isCurrentUserAdmin() {
  const u = getStoredUser();
  return String(u?.role || "").toLowerCase() === "admin";
}

function getHostContainer() {
  return document.getElementById("root-game") || document.body;
}

function ensureStyles() {
  if (_styleInjected || document.getElementById("cp-liveops-style")) return;
  _styleInjected = true;
  const st = document.createElement("style");
  st.id = "cp-liveops-style";
  st.textContent = `
    .cp-lo-banner {
      position: fixed;
      top: 10px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 99980;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 16px;
      border-radius: 999px;
      font-family: 'Signika', sans-serif;
      font-size: 13px;
      font-weight: 700;
      color: #fff8e7;
      background: linear-gradient(180deg, rgba(180,83,9,0.94), rgba(120,53,15,0.96));
      border: 2px solid #fde68a;
      box-shadow: 0 6px 20px rgba(0,0,0,0.45);
      max-width: min(92vw, 760px);
      pointer-events: auto;
      animation: cpLoDrop 0.25s ease-out;
    }
    .cp-lo-banner.cp-lo-admin {
      top: 8px;
      left: auto;
      right: 12px;
      transform: none;
      background: linear-gradient(180deg, rgba(29,78,216,0.92), rgba(30,58,138,0.95));
      border-color: #93c5fd;
      font-size: 12px;
      padding: 5px 12px;
    }
    .cp-lo-overlay {
      position: fixed;
      inset: 0;
      z-index: 99990;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background:
        linear-gradient(180deg, rgba(8,18,38,0.78) 0%, rgba(4,10,24,0.92) 100%),
        url('/assets/scenes/bg_splash.png') center/cover no-repeat;
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      font-family: 'Signika', sans-serif;
    }
    .cp-lo-emblem {
      width: 68px;
      height: 68px;
      object-fit: contain;
      margin: 0 auto 10px;
      display: block;
      filter: drop-shadow(0 4px 10px rgba(0,0,0,0.28));
    }
    .cp-lo-dot-cyan {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #67e8f9;
      box-shadow: 0 0 8px #67e8f9;
      flex-shrink: 0;
    }
    .cp-lo-card {
      width: min(92vw, 480px);
      border-radius: 22px;
      padding: 24px 26px 22px;
      background: linear-gradient(180deg, #fffdf4 0%, #f6ebd1 100%);
      border: 3px solid #d4a657;
      box-shadow: 0 18px 48px rgba(0,0,0,0.55), inset 0 2px 0 rgba(255,255,255,0.9);
      color: #4a2e12;
      text-align: center;
      animation: cpLoPop 0.26s cubic-bezier(.22,1,.36,1);
    }
    .cp-lo-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.4px;
      background: linear-gradient(180deg, #ef4444, #b91c1c);
      color: #fff;
      box-shadow: 0 3px 0 #7f1d1d;
      margin-bottom: 12px;
    }
    .cp-lo-badge.cp-lo-badge-sync {
      background: linear-gradient(180deg, #2563eb, #1d4ed8);
      box-shadow: 0 3px 0 #1e3a8a;
    }
    .cp-lo-title {
      margin: 0 0 8px;
      font-size: 22px;
      font-weight: 700;
      color: #3f2208;
      line-height: 1.25;
    }
    .cp-lo-msg {
      margin: 0 0 14px;
      font-size: 14.5px;
      line-height: 1.5;
      color: #6b4423;
      white-space: pre-line;
    }
    .cp-lo-eta {
      display: inline-block;
      margin: 0 auto 16px;
      padding: 7px 16px;
      border-radius: 12px;
      background: rgba(180, 130, 60, 0.14);
      border: 1.5px dashed rgba(161, 98, 7, 0.4);
      font-size: 14px;
      font-weight: 700;
      color: #92400e;
    }
    .cp-lo-btn-row {
      display: flex;
      gap: 10px;
      justify-content: center;
      flex-wrap: wrap;
    }
    .cp-lo-btn {
      font-family: 'Signika', sans-serif;
      font-size: 15px;
      font-weight: 700;
      border: none;
      border-radius: 999px;
      padding: 10px 24px;
      cursor: pointer;
      color: #fff;
      background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
      box-shadow: 0 4px 0 #075985, inset 0 2px 0 rgba(255,255,255,0.45);
      transition: filter 0.14s ease, transform 0.1s ease;
    }
    .cp-lo-btn:hover { filter: brightness(1.08); }
    .cp-lo-btn:active { transform: translateY(2px); }
    .cp-lo-btn.cp-lo-btn-gold {
      background: linear-gradient(180deg, #fbbf24 0%, #d97706 100%);
      box-shadow: 0 4px 0 #92400e, inset 0 2px 0 rgba(255,255,255,0.5);
    }
    .cp-lo-btn.cp-lo-btn-ghost {
      background: linear-gradient(180deg, #e5e7eb, #cbd5e1);
      color: #334155;
      box-shadow: 0 4px 0 #94a3b8;
    }
    .cp-lo-preview-pill {
      position: fixed;
      bottom: 12px;
      left: 12px;
      z-index: 99985;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 7px 12px 7px 14px;
      border-radius: 999px;
      font-family: 'Signika', sans-serif;
      font-size: 12.5px;
      font-weight: 700;
      color: #ecfeff;
      background: linear-gradient(180deg, rgba(14,116,144,0.95), rgba(21,94,117,0.98));
      border: 2px solid #67e8f9;
      box-shadow: 0 6px 20px rgba(0,0,0,0.45);
    }
    .cp-lo-preview-pill button {
      font-family: 'Signika', sans-serif;
      font-size: 11.5px;
      font-weight: 700;
      border: none;
      border-radius: 999px;
      padding: 4px 10px;
      cursor: pointer;
      color: #083344;
      background: #a5f3fc;
    }
    .cp-lo-preview-pill button:hover { filter: brightness(1.08); }
    @keyframes cpLoDrop { from { opacity: 0; transform: translate(-50%, -10px); } to { opacity: 1; transform: translate(-50%, 0); } }
    @keyframes cpLoPop  { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
  `;
  document.head.appendChild(st);
}

function fmtCountdown(etaIso) {
  if (!etaIso) return "";
  const diff = new Date(etaIso).getTime() - Date.now();
  if (diff <= 0) return "Sắp hoàn tất...";
  const totalSec = Math.ceil(diff / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function removeEl(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function renderBanner(text, { isAdminPill = false } = {}) {
  ensureStyles();
  let el = document.getElementById("cp-liveops-banner");
  if (!el) {
    el = document.createElement("div");
    el.id = "cp-liveops-banner";
    getHostContainer().appendChild(el);
  }
  el.className = isAdminPill ? "cp-lo-banner cp-lo-admin" : "cp-lo-banner";
  el.innerHTML = text;
}

function renderMaintenanceOverlay(state) {
  ensureStyles();
  let ov = document.getElementById("cp-liveops-maint");
  if (!ov) {
    ov = document.createElement("div");
    ov.id = "cp-liveops-maint";
    ov.className = "cp-lo-overlay";
    getHostContainer().appendChild(ov);
  }
  const etaStr = state.eta_at ? fmtCountdown(state.eta_at) : "";
  ov.innerHTML = `
    <div class="cp-lo-card">
      <img class="cp-lo-emblem" src="/assets/ui/shared/setting.png" alt="Bảo trì" />
      <div class="cp-lo-badge">ĐANG BẢO TRÌ HỆ THỐNG</div>
      <h2 class="cp-lo-title">${escHtml(state.title || "Máy chủ đang bảo trì nâng cấp")}</h2>
      <p class="cp-lo-msg">${escHtml(state.message || "Hệ thống đang cập nhật bản đồ, sự kiện mới và tối ưu trải nghiệm. Vui lòng quay lại sau ít phút!")}</p>
      ${etaStr ? `<div class="cp-lo-eta" id="cp-lo-eta-val">Dự kiến mở lại sau: ${escHtml(etaStr)}</div>` : ""}
      <div class="cp-lo-btn-row">
        <button type="button" class="cp-lo-btn" id="cp-lo-retry-btn">Kiểm tra lại ngay</button>
      </div>
    </div>
  `;
  const retryBtn = document.getElementById("cp-lo-retry-btn");
  if (retryBtn) {
    retryBtn.onclick = () => fetchLiveOpsStatus({ manual: true });
  }
}

function renderReleaseSyncModal(sync) {
  if (!sync) return;
  ensureStyles();
  removeEl("cp-liveops-sync");
  const ov = document.createElement("div");
  ov.id = "cp-liveops-sync";
  ov.className = "cp-lo-overlay";
  ov.innerHTML = `
    <div class="cp-lo-card">
      <img class="cp-lo-emblem" src="/assets/branding/app_icon.png" alt="Cập nhật mới" />
      <div class="cp-lo-badge cp-lo-badge-sync">CẬP NHẬT ĐỒNG BỘ ${escHtml(sync.version_code || "")}</div>
      <h2 class="cp-lo-title">${escHtml(sync.title || "Phiên bản mới đã sẵn sàng!")}</h2>
      <p class="cp-lo-msg">${escHtml(sync.notes || "Bản đồ, sảnh chờ, xúc xắc, thời tiết và sự kiện mới đã được đồng bộ toàn hệ thống. Tải lại để trải nghiệm đầy đủ!")}</p>
      <div class="cp-lo-btn-row">
        <button type="button" class="cp-lo-btn cp-lo-btn-gold" id="cp-lo-reload-btn">Cập nhật &amp; Tải lại ngay</button>
        <button type="button" class="cp-lo-btn cp-lo-btn-ghost" id="cp-lo-later-btn">Để sau</button>
      </div>
    </div>
  `;
  getHostContainer().appendChild(ov);
  document.getElementById("cp-lo-reload-btn").onclick = () => {
    window.location.reload();
  };
  document.getElementById("cp-lo-later-btn").onclick = () => {
    _pendingSync = null;
    ov.remove();
  };
}

function refreshUi() {
  if (!_state) return;
  const inMatch = isPlayerInActiveMatch();
  const isAdminBypass = Boolean(_state.is_admin_bypass || (isCurrentUserAdmin() && _state.allow_admin_bypass !== false));

  // Nếu máy chủ vừa mở lại ONLINE từ MAINTENANCE -> tự động tải lại trang để người chơi vào game ngay!
  if (_wasBlockedMaint && _state.mode === "ONLINE") {
    _wasBlockedMaint = false;
    removeEl("cp-liveops-maint");
    window.location.reload();
    return;
  }

  if (_state.mode === "MAINTENANCE") {
    if (isAdminBypass) {
      removeEl("cp-liveops-maint");
      renderBanner("ADMIN BYPASS · Server đang Bảo Trì (bạn vẫn có thể test)", { isAdminPill: true });
    } else if (inMatch) {
      // Đang trong trận: KHÔNG khóa màn hình, chỉ báo nhẹ
      removeEl("cp-liveops-maint");
      renderBanner("Hệ thống đang bảo trì — Bạn vẫn tiếp tục chơi hết ván này bình thường.");
    } else {
      _wasBlockedMaint = true;
      removeEl("cp-liveops-banner");
      renderMaintenanceOverlay(_state);
    }
  } else if (_state.mode === "DRAINING") {
    removeEl("cp-liveops-maint");
    const cd = _state.eta_at ? ` (${fmtCountdown(_state.eta_at)})` : "";
    renderBanner(`${escHtml(_state.title || "Máy chủ chuẩn bị nâng cấp/bảo trì")}${cd} — Các trận đang đấu vẫn chơi hết ván bình thường.`);
  } else {
    removeEl("cp-liveops-maint");
    removeEl("cp-liveops-banner");
  }

  // Nếu có bản đồng bộ đang chờ và người chơi vừa rời BoardScene -> hiện ngay!
  if (_pendingSync && !inMatch && !document.getElementById("cp-liveops-maint")) {
    renderReleaseSyncModal(_pendingSync);
  }
}

export function applyLiveOpsState(nextState) {
  if (!nextState || typeof nextState !== "object") return;
  const prevVer = _initialReleaseVersion;
  _state = nextState;

  if (_initialReleaseVersion === null && nextState.active_release_version) {
    _initialReleaseVersion = Number(nextState.active_release_version);
  } else if (
    prevVer !== null &&
    nextState.active_release_version &&
    Number(nextState.active_release_version) > prevVer &&
    !_pendingSync
  ) {
    _initialReleaseVersion = Number(nextState.active_release_version);
    _pendingSync = {
      version_code: nextState.active_release_code || `v${nextState.active_release_version}`,
      title: nextState.active_release_title || "Phiên bản mới đã được đồng bộ!",
      notes: nextState.active_release_notes || "",
    };
  }

  refreshUi();
  reschedulePoll();
}

export function handleReleaseSyncEvent(syncPayload) {
  if (!syncPayload) return;
  if (syncPayload.release_version) {
    _initialReleaseVersion = Number(syncPayload.release_version);
  }
  _pendingSync = syncPayload;
  refreshUi();
}

export function handleMaintenanceAbortedEvent(payload = {}) {
  try { localStorage.removeItem("activeGame"); } catch {}
  try {
    if (_gameRef?.scene?.isActive?.("BoardScene")) {
      _gameRef.scene.stop("BoardScene");
      _gameRef.scene.start("LobbyScene");
    }
  } catch {}
  if (payload.state) {
    applyLiveOpsState(payload.state);
  } else {
    fetchLiveOpsStatus();
  }
  if (payload.reason) {
    renderBanner(`${escHtml(payload.reason)}`);
  }
}

export function attachLiveOpsSocket(socket) {
  if (!socket || socket._liveOpsAttached) return;
  socket._liveOpsAttached = true;
  socket.on("system:liveops_state", (st) => applyLiveOpsState(st));
  socket.on("system:release_sync", (sync) => handleReleaseSyncEvent(sync));
  socket.on("game:maintenance_aborted", (payload) => handleMaintenanceAbortedEvent(payload));
}

export async function fetchLiveOpsStatus({ manual = false } = {}) {
  try {
    const token = getStoredToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(`${SERVER_URL}/api/liveops/status?t=${Date.now()}`, { headers });
    const data = await res.json();
    if (data?.success) {
      applyLiveOpsState(data);
      if (manual && data.mode === "ONLINE") {
        window.location.reload();
      }
    }
  } catch {}
}

function reschedulePoll() {
  if (_pollTimer) clearTimeout(_pollTimer);
  const ms = (_state?.mode === "MAINTENANCE" || _state?.mode === "DRAINING") ? 5000 : 20000;
  _pollTimer = setTimeout(() => fetchLiveOpsStatus(), ms);
}

export function initLiveOpsClient(game) {
  _gameRef = game || _gameRef;
  fetchLiveOpsStatus();

  if (!_countdownTimer) {
    _countdownTimer = setInterval(() => {
      if (!_state || _state.mode === "ONLINE") return;
      const etaEl = document.getElementById("cp-lo-eta-val");
      if (etaEl && _state.eta_at) {
        etaEl.textContent = `Dự kiến mở lại sau: ${fmtCountdown(_state.eta_at)}`;
      }
      if (_state.mode === "DRAINING") {
        refreshUi();
      }
    }, 1000);
  }

  // Theo dõi chuyển cảnh từ BoardScene -> LobbyScene để hiện màn Bảo trì / Popup đồng bộ ngay khi hết ván
  if (!_sceneWatcherTimer) {
    _sceneWatcherTimer = setInterval(() => {
      const inMatch = isPlayerInActiveMatch();
      if (_lastWasInMatch !== inMatch) {
        _lastWasInMatch = inMatch;
        refreshUi();
      }
    }, 800);
  }
}
