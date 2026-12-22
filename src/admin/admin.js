// =============================================================================
// src/admin/admin.js — Admin Dashboard Core, Tab Router, Event Delegation & Bootstrap
// =============================================================================
import { createOverviewUsersModule } from "./modules/overviewUsers.module.js";
import { createGameContentModule } from "./modules/gameContent.module.js";
import { createSecuritySocModule } from "./modules/securitySoc.module.js";
import { createAssetStudioModule } from "./modules/assetStudio.module.js";
import { createAssetStudioMediaModule } from "./modules/assetStudioMedia.module.js";
import { createPaymentsModule } from "./modules/payments.module.js";
import { createSupportCskhModule } from "./modules/supportCskh.module.js";
import { createLiveOpsModule } from "./modules/liveOps.module.js";
import { installAdminNavIcons } from "./navIcons.js";
import { renderRankSeasons } from "./modules/rankSeasons.module.js";
import { boardCellRole, validateChestWeights } from "../shared/boardLayout.js";

const ctx = {
  state: {
    currentTab: "overview",
    studioSubTab: "npcs",
    consoleCategory: "ALL",
    paymentSubTab: "history",
    supportSubTab: "queue",
    liveOpsSubTab: "radar",
    cacheUsers: [],
    cacheQuestions: [],
    cacheTarots: [],
    cacheCharacters: [],
    weatherPreviewEngine: null,
    dicePreviewEngine: null,
  },
};

const TOKEN_KEY = "cotyphu_admin_token";
let currentAdmin = null;
let autoRefreshEnabled = true;
let autoRefreshTimer = null;
let isTabFetching = false;

const TAB_POLL_MS = {
  overview: 3000,
  security: 3000,
  rooms: 3000,
  blacklist: 4000,
  audit: 4000,
  users: 5000,
  questions: 12000,
  tarots: 12000,
  characters: 12000,
  sprites: 60000,
  console: 2000,
  payments: 5000,
  support: 4000,
  liveops: 3000,
  rankSeasons: 60000,
};

// Cache dữ liệu hiện tại để mở modal nhanh
const $ = (id) => document.getElementById(id);

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtMoney(n) {
  return Number(n || 0).toLocaleString("vi-VN");
}

function fmtDate(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleString("vi-VN");
  } catch {
    return String(d);
  }
}

function startHudClock() {
  const tick = () => {
    const el = $("hudClock");
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleTimeString("en-GB", { hour12: false });
  };
  tick();
  setInterval(tick, 1000);
}

function showToast(message, type = "success") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = `${type === "error" ? "[ERR] " : "[OK] "}${message}`;
  $("toastContainer").appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

async function api(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api/admin${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({ success: false, message: "Phản hồi không hợp lệ" }));

  if (res.status === 401 && path !== "/login") {
    if (token === localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      showLogin(data.message || "Phiên đăng nhập hết hạn");
    }
    throw new Error(data.message || "Phiên đăng nhập hết hạn");
  }
  return data;
}

let disposeModal = null;

function openModal(title, html, { wide = false, onClose = null } = {}) {
  disposeModal?.();
  disposeModal = onClose;
  $("modalOverlay").classList.toggle("ops-wide-modal", wide);
  $("modalTitle").textContent = `[ ${title} ]`;
  $("modalBody").innerHTML = html;
  $("modalOverlay").classList.remove("hidden");
}

function closeModal() {
  disposeModal?.();
  disposeModal = null;
  $("modalOverlay").classList.add("hidden");
  $("modalOverlay").classList.remove("ops-wide-modal");
  $("modalBody").innerHTML = "";
}

function showLogin(message = "") {
  currentAdmin = null;
  stopAutoRefresh();
  ctx.stopOverviewTelemetry?.();
  closeModal();
  $("appView").classList.add("hidden");
  $("loginView").classList.remove("hidden");
  $("loginError").textContent = message;
  $("loginError").classList.toggle("hidden", !message);
}

function showApp() {
  $("loginView").classList.add("hidden");
  $("appView").classList.remove("hidden");
  $("adminProfile").textContent = `ADMIN: ${currentAdmin?.name || currentAdmin?.username || "ROOT"}`;
  syncLoginLockoutButton();
  api("/liveops/overview").then(r => { if (r?.success && r.state) updateSidebarServerBadge(r.state); }).catch(() => {});
  loadTab(ctx.state.currentTab);
  scheduleAutoRefresh();
}

let loginLockoutEnabled = false;
function renderLoginLockoutButton() {
  const btn = $("loginLockoutToggleBtn");
  if (!btn) return;
  btn.textContent = loginLockoutEnabled ? "KHÓA ĐN SAI: BẬT" : "KHÓA ĐN SAI: TẮT";
  btn.style.borderColor = loginLockoutEnabled ? "#00ff88" : "rgba(255, 193, 7, 0.55)";
  btn.style.color = loginLockoutEnabled ? "#00ff88" : "#ffd166";
}
async function syncLoginLockoutButton() {
  try {
    const res = await api("/security/login-lockout");
    if (res?.success) {
      loginLockoutEnabled = Boolean(res.enabled);
      renderLoginLockoutButton();
    }
  } catch (_) {}
}

function stopAutoRefresh() {
  if (autoRefreshTimer) {
    clearTimeout(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}

function updateLiveIndicator() {
  const intervalSec = Math.round((TAB_POLL_MS[ctx.state.currentTab] || 3000) / 1000);
  const label = $("liveToggleLabel");
  const btn = $("liveToggleBtn");
  if (label) {
    const liveLabel = ctx.state.currentTab === "overview" ? "LIVE" : `LIVE ${intervalSec}s`;
    label.textContent = autoRefreshEnabled ? liveLabel : "PAUSED";
  }
  if (btn) {
    btn.style.opacity = autoRefreshEnabled ? "1" : "0.55";
    btn.setAttribute("aria-pressed", String(autoRefreshEnabled));
  }
}

function markSyncedNow() {
  const el = $("syncStatusText");
  if (!el) return;
  const sec = Math.round((TAB_POLL_MS[ctx.state.currentTab] || 3000) / 1000);
  const t = new Date().toLocaleTimeString("en-GB", { hour12: false });
  el.textContent = autoRefreshEnabled
    ? `auto-sync: ${sec}s • synced ${t}`
    : `auto-sync: paused • synced ${t}`;
}

function isUserEditingFilter() {
  const active = document.activeElement;
  if (!active || !$("tabContent")?.contains(active)) return false;
  return ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName);
}

function scheduleAutoRefresh() {
  stopAutoRefresh();
  updateLiveIndicator();
  if (!autoRefreshEnabled || !currentAdmin) return;

  const ms = TAB_POLL_MS[ctx.state.currentTab] || 3000;
  autoRefreshTimer = setTimeout(async () => {
    const modalOpen = !$("modalOverlay")?.classList.contains("hidden");
    const editingFilter = ctx.state.currentTab !== "overview" && isUserEditingFilter();
    if (!document.hidden && !modalOpen && !editingFilter && !isTabFetching) {
      await loadTab(ctx.state.currentTab, { silent: true });
    }
    scheduleAutoRefresh();
  }, ms);
}

const TAB_TITLES = {
  overview: "[ TỔNG QUAN VẬN HÀNH ]",
  users: "[ QUẢN LÝ NGƯỜI CHƠI ]",
  rooms: "[ GIÁM SÁT PHÒNG ĐẤU — LIVE & DB ]",
  questions: "[ NGÂN HÀNG CÂU HỎI QUIZ ]",
  tarots: "[ KHO THẺ TAROT ]",
  characters: "[ NHÂN VẬT & KỸ NĂNG ]",
  audit: "[ NHẬT KÝ QUẢN TRỊ — AUDIT LOG ]",
  security: "[ GIÁM SÁT AN NINH & CHỐNG GIAN LẬN — SOC ]",
  blacklist: "[ IP BLACKLIST & PHIÊN ĐĂNG NHẬP ]",
  sprites: "[ ASSET & SPRITE STUDIO — NPC / SKIN / TAROT / PHÔNG NỀN / TINH CẦU ]",
  console: "[ SYSTEM CONSOLE — LIVE TAIL TOÀN HỆ THỐNG ]",
  payments: "[ QUẢN LÝ NẠP TIỀN, TÀI KHOẢN GỐC & DOANH THU ]",
  support: "[ TRUNG TÂM HỖ TRỢ NGƯỜI CHƠI — AI / SLA / CSAT ]",
  liveops: "[ PHÁT HÀNH ĐỒNG BỘ 1 LẦN & BẢO TRÌ MÁY CHỦ — LIVEOPS ]",
  rankSeasons: "[ MÙA GIẢI & LINH VẬT ]",
};

function getMainScroller() {
  return document.querySelector(".main-content");
}

function setTabHtml(html, silent = _silentRender) {
  const el = $("tabContent");
  const scroller = getMainScroller();
  const prevMainScroll = scroller ? scroller.scrollTop : 0;
  const prevWinScroll = window.scrollY;
  if (silent) {
    el.innerHTML = html;
    if (scroller) scroller.scrollTop = prevMainScroll;
    if (prevWinScroll) window.scrollTo(0, prevWinScroll);
    return;
  }
  el.classList.remove("hud-enter");
  void el.offsetWidth;
  el.innerHTML = html;
  el.classList.add("hud-enter");
}

let _silentRender = false;

async function loadTab(tab, { silent = false } = {}) {
  if (silent && tab !== ctx.state.currentTab) return;
  const prevTab = ctx.state.currentTab;
  if (tab !== "overview" && prevTab === "overview") ctx.stopOverviewTelemetry();
  ctx.state.currentTab = tab;
  $("pageTitle").textContent = TAB_TITLES[tab] || "[ ADMIN ]";
  document.querySelectorAll(".nav-item").forEach(btn => {
    const selected = btn.dataset.tab === tab;
    btn.classList.toggle("active", selected);
    if (selected) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });

  // Giữ nguyên bộ lọc hiện tại nếu đang silent refresh trên cùng 1 tab
  const keepFilters = silent && prevTab === tab;
  const roomStatus = keepFilters ? ($("roomStatusSelect")?.value || "all") : "all";
  const qSearch    = keepFilters ? ($("qSearchInput")?.value || "") : "";
  const secSev     = keepFilters ? ($("secSevSelect")?.value || "all") : "all";
  const secType    = keepFilters ? ($("secTypeSelect")?.value || "all") : "all";
  const secSearch  = keepFilters ? ($("secSearchInput")?.value || "") : "";
  const conSearch  = keepFilters ? ($("consoleSearchInput")?.value || "") : "";
  const payStatus  = keepFilters ? ($("payStatusSelect")?.value || "all") : "all";
  const paySearch  = keepFilters ? ($("paySearchInput")?.value || "") : "";
  const supStatus  = keepFilters ? ($("supStatusSelect")?.value || "all") : "all";
  const supCat     = keepFilters ? ($("supCatSelect")?.value || "all") : "all";
  const supSearch  = keepFilters ? ($("supSearchInput")?.value || "") : "";

  // Không tự ghi đè DOM khi admin đang chỉnh cấu hình ngân hàng / gói nạp / tri thức AI / SLA
  if (silent && tab === "payments" && ctx.state.paymentSubTab !== "history") {
    return;
  }
  if (silent && tab === "support" && ctx.state.supportSubTab !== "queue") {
    return;
  }
  if (silent && tab === "liveops" && ctx.state.liveOpsSubTab !== "radar") {
    return;
  }
  if (silent && tab === "rankSeasons") return;

  if (prevTab !== tab) stopSpritePreview();
  if (!silent) {
    const scroller = getMainScroller();
    if (scroller && prevTab !== tab) scroller.scrollTop = 0;
    $("tabContent").innerHTML = `<div class="empty-state">&gt; đang tải telemetry...</div>`;
  }

  isTabFetching = true;
  _silentRender = silent;
  try {
    if (tab === "overview") {
      await renderOverview();
      ctx.startOverviewTelemetry();
    }
    else if (tab === "users") await renderUsers();
    else if (tab === "rooms") await renderRooms(roomStatus);
    else if (tab === "questions") await renderQuestions(qSearch);
    else if (tab === "tarots") await renderTarots();
    else if (tab === "characters") await renderCharacters();
    else if (tab === "audit") await renderAuditLogs();
    else if (tab === "security") await renderSecurity(secSev, secType, secSearch);
    else if (tab === "blacklist") await renderBlacklistAndSessions();
    else if (tab === "sprites") await renderSpriteStudio();
    else if (tab === "console") await renderSystemConsole(ctx.state.consoleCategory, conSearch);
    else if (tab === "payments") await renderPayments(payStatus, paySearch);
    else if (tab === "support") await renderSupport(supStatus, supCat, supSearch);
    else if (tab === "liveops") await renderLiveOps();
    else if (tab === "rankSeasons") await renderRankSeasons(ctx);
    markSyncedNow();
  } catch (err) {
    if (!silent) {
      setTabHtml(`<div class="error-box">[ERR] ${esc(err.message)}</div>`);
    }
  } finally {
    _silentRender = false;
    isTabFetching = false;
    if (!silent) scheduleAutoRefresh();
  }
}


Object.assign(ctx, {
  TOKEN_KEY,
  $,
  esc,
  fmtMoney,
  fmtDate,
  showToast,
  api,
  openModal,
  closeModal,
  setTabHtml,
  loadTab,
  canStreamOverview: () => Boolean(currentAdmin && autoRefreshEnabled && !document.hidden && ctx.state.currentTab === "overview"),
});

Object.assign(ctx, createOverviewUsersModule(ctx));
Object.assign(ctx, createGameContentModule(ctx));
Object.assign(ctx, createSecuritySocModule(ctx));
Object.assign(ctx, createAssetStudioModule(ctx));
Object.assign(ctx, createAssetStudioMediaModule(ctx));
Object.assign(ctx, createPaymentsModule(ctx));
Object.assign(ctx, createSupportCskhModule(ctx));
Object.assign(ctx, createLiveOpsModule(ctx));

const {
  renderOverview,
  renderUsers,
  openEditUserModal,
  openBanUserModal,
  openMuteUserModal,
  renderRooms,
  renderQuestions,
  openQuestionModal,
  renderTarots,
  openTarotModal,
  renderCharacters,
  openCharacterModal,
  renderAuditLogs,
  renderSecurity,
  openBlockIpModal,
  renderBlacklistAndSessions,
  renderSystemConsole,
  mapEditorState,
  performMapUndo,
  performMapRedo,
  lobbyStudioState,
  sceneEditorState,
  spriteStudioState,
  skinStudioState,
  stopSpritePreview,
  renderSpriteStudio,
  renderStudioSkins,
  openBackgroundModal,
  renderStudioOrbs,
  openOrbUploadModal,
  renderStudioMaps,
  renderStudioLobby,
  renderStudioScenes,
  renderStudioAudio,
  renderStudioWeather,
  renderStudioDice,
  renderPayments,
  renderSupport,
  renderLiveOps,
  updateSidebarServerBadge,
} = ctx;

// ═══════════════════════════════════════════════════════════════
//  GLOBAL EVENT DELEGATION & BOOTSTRAP
// ═══════════════════════════════════════════════════════════════
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const act = btn.dataset.act;
  const id = Number(btn.dataset.id);

  try {
    if (act === "edit-user") openEditUserModal(id);
    else if (act === "ban-user") openBanUserModal(id);
    else if (act === "mute-user") openMuteUserModal(id);
    else if (act === "unban-user") {
      const res = await api(`/users/${id}/unban`, { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      if (ctx.state.currentTab === "users") await renderUsers();
    } else if (act === "unmute-user") {
      const res = await api(`/users/${id}/unmute`, { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      if (ctx.state.currentTab === "users") await renderUsers();
    } else if (act === "close-room") {
      if (!confirm(`Buộc đóng phòng #${id}?`)) return;
      const res = await api(`/rooms/${id}/close`, { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      renderRooms($("roomStatusSelect")?.value || "all");
    } else if (act === "delete-room") {
      if (!confirm(`Xóa vĩnh viễn phòng #${id}?`)) return;
      const res = await api(`/rooms/${id}`, { method: "DELETE" });
      showToast(res.message, res.success ? "success" : "error");
      renderRooms($("roomStatusSelect")?.value || "all");
    } else if (act === "edit-question") openQuestionModal(id);
    else if (act === "delete-question") {
      if (!confirm(`Xóa câu hỏi #${id}?`)) return;
      const res = await api(`/questions/${id}`, { method: "DELETE" });
      showToast(res.message, res.success ? "success" : "error");
      renderQuestions($("qSearchInput")?.value || "");
    } else if (act === "edit-tarot") openTarotModal(id);
    else if (act === "edit-char") openCharacterModal(id);
    else if (act === "quick-block-ip") openBlockIpModal(btn.dataset.ip || "");
    else if (act === "unblock-ip") {
      if (!confirm("Gỡ chặn địa chỉ IP này?")) return;
      const res = await api(`/security/blacklist/${id}`, { method: "DELETE" });
      showToast(res.message, res.success ? "success" : "error");
      renderBlacklistAndSessions();
    } else if (act === "quick-ban-uid") {
      if (!confirm(`Khóa tài khoản #${id} trong 24 giờ vì hành vi khả nghi?`)) return;
      const res = await api(`/users/${id}/ban`, {
        method: "POST",
        body: JSON.stringify({ duration_minutes: 1440, reason: "Phát hiện hành vi gian lận từ hệ thống SOC" }),
      });
      showToast(res.message, res.success ? "success" : "error");
      renderSecurity();
    } else if (act === "select-npc-slot") {
      spriteStudioState.slot = btn.dataset.slot || "monster";
      spriteStudioState.mode = "idle";
      spriteStudioState.idleDataUrls = [];
      spriteStudioState.attackDataUrls = [];
      spriteStudioState.frameIdx = 0;
      renderSpriteStudio();
    } else if (act === "reset-npc-slot") {
      const slot = btn.dataset.slot || "monster";
      if (!confirm(`Khôi phục ${slot} về sprite mặc định và xóa ảnh custom trên ổ cứng?`)) return;
      const res = await api(`/assets/npcs/${slot}/reset`, { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      spriteStudioState.idleDataUrls = [];
      spriteStudioState.attackDataUrls = [];
      renderSpriteStudio();
    } else if (act === "studio-subtab") {
      ctx.state.studioSubTab = btn.dataset.sub || "npcs";
      renderSpriteStudio();
    } else if (act === "select-skin-slot") {
      skinStudioState.skinId = id;
      skinStudioState.mode = "idle";
      skinStudioState.idleDataUrls = [];
      skinStudioState.runDataUrls = [];
      skinStudioState.hurtDataUrls = [];
      skinStudioState.frameIdx = 0;
      renderStudioSkins();
    } else if (act === "reset-skin-slot") {
      if (!confirm("Khôi phục ảnh gốc cho trang phục này?")) return;
      const res = await api(`/assets/skins/${id}/reset`, { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      skinStudioState.idleDataUrls = []; skinStudioState.runDataUrls = []; skinStudioState.hurtDataUrls = [];
      renderStudioSkins();
    } else if (act === "edit-bg-asset") {
      openBackgroundModal(id);
    } else if (act === "upload-orb-img") {
      openOrbUploadModal(btn.dataset.key);
    } else if (act === "reset-orb-img") {
      const k = btn.dataset.key;
      if (!confirm(`Khôi phục ảnh gốc cho tinh cầu ${k}?`)) return;
      const res = await api(`/assets/orbs/${k}/reset`, { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      renderStudioOrbs();
    } else if (act === "activate-map") {
      const mapId = btn.dataset.id;
      const res = await api(`/assets/maps/${encodeURIComponent(mapId)}/activate`, { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      renderStudioMaps();
    } else if (act === "load-map-editor") {
      const mapId = btn.dataset.id;
      const found = mapEditorState.maps.find(m => m.id === mapId);
      if (found) {
        mapEditorState.editingId = found.is_custom ? found.id : null;
        mapEditorState.sourceMapId = found.id;
        mapEditorState.name = found.is_custom ? found.name : "Bản sao từ Mặc định";
        mapEditorState.imageUrl = found.image_url + (found.version ? `?v=${found.version}` : "");
        mapEditorState.pickedImageDataUrl = null;
        const path = found.board_path || mapEditorState.defaultBoardPath;
        mapEditorState.boardPath = path.map((c, index) => ({ ...c, index, role: boardCellRole({ ...c, index }, path.length) }));
        mapEditorState.chestWeights = validateChestWeights(found.chest_weights);
        mapEditorState.selectedCell = 0;
        mapEditorState.undoStack = [];
        mapEditorState.redoStack = [];
        renderStudioMaps();
      }
    } else if (act === "delete-map") {
      const mapId = btn.dataset.id;
      if (!confirm("Xóa vĩnh viễn bản đồ này?")) return;
      const res = await api(`/assets/maps/${encodeURIComponent(mapId)}`, { method: "DELETE" });
      showToast(res.message, res.success ? "success" : "error");
      if (mapEditorState.editingId === mapId) mapEditorState.editingId = null;
      if (mapEditorState.sourceMapId === mapId) mapEditorState.sourceMapId = null;
      renderStudioMaps();
    } else if (act === "activate-lobby") {
      const lid = btn.dataset.id;
      const res = await api(`/assets/lobby/${encodeURIComponent(lid)}/activate`, { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      lobbyStudioState.pickedDayDataUrl = null;
      lobbyStudioState.pickedNightDataUrl = null;
      lobbyStudioState.previewId = btn.dataset.id;
      lobbyStudioState.islands = [];
      renderStudioLobby();
    } else if (act === "preview-lobby") {
      const lid = btn.dataset.id;
      const found = lobbyStudioState.presets.find(p => p.id === lid);
      if (found) {
        const v = found.version ? `?v=${found.version}` : "";
        lobbyStudioState.previewId = found.id;
        lobbyStudioState.pickedDayDataUrl = null;
        lobbyStudioState.pickedNightDataUrl = null;
        lobbyStudioState.previewDayUrl = found.day_url + v;
        lobbyStudioState.previewNightUrl = found.night_url + v;
        lobbyStudioState.islands = (found.islands || lobbyStudioState.defaultIslands).map(i => ({ ...i }));
        await renderStudioLobby();
        $("lobbySimStage")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } else if (act === "edit-lobby") {
      const lid = btn.dataset.id;
      const found = lobbyStudioState.presets.find(p => p.id === lid);
      if (found) {
        const v = found.version ? `?v=${found.version}` : "";
        lobbyStudioState.editingId = found.id;
        lobbyStudioState.editingName = found.name;
        lobbyStudioState.previewId = found.id;
        lobbyStudioState.pickedDayDataUrl = null;
        lobbyStudioState.pickedNightDataUrl = null;
        lobbyStudioState.previewDayUrl = found.day_url + v;
        lobbyStudioState.previewNightUrl = found.night_url + v;
        lobbyStudioState.islands = (found.islands || lobbyStudioState.defaultIslands).map(i => ({ ...i }));
        await renderStudioLobby();
        $("lobbyEditFormPanel")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } else if (act === "reset-default-lobby") {
      if (!confirm("Khôi phục Sảnh Mặc Định về ảnh và vị trí gốc ban đầu?")) return;
      const res = await api("/assets/lobby/default/reset", { method: "POST" });
      showToast(res.message, res.success ? "success" : "error");
      lobbyStudioState.editingId = null;
      lobbyStudioState.editingName = "";
      lobbyStudioState.previewId = "default";
      lobbyStudioState.islands = [];
      renderStudioLobby();
    } else if (act === "delete-lobby") {
      const lid = btn.dataset.id;
      if (!confirm("Xóa vĩnh viễn bộ sảnh chờ này?")) return;
      const res = await api(`/assets/lobby/${encodeURIComponent(lid)}`, { method: "DELETE" });
      showToast(res.message, res.success ? "success" : "error");
      if (lobbyStudioState.editingId === lid) {
        lobbyStudioState.editingId = null;
        lobbyStudioState.editingName = "";
      }
      lobbyStudioState.previewId = null;
      lobbyStudioState.islands = [];
      renderStudioLobby();
    } else if (act === "console-cat") {
      ctx.state.consoleCategory = btn.dataset.cat || "ALL";
      renderSystemConsole(ctx.state.consoleCategory, $("consoleSearchInput")?.value || "");
    } else if (act === "switch-scene-type") {
      sceneEditorState.sceneType = btn.dataset.type || "rating";
      sceneEditorState.editingId = null;
      sceneEditorState.name = "";
      sceneEditorState.imageUrl = sceneEditorState.sceneType === "lab" ? "/assets/scenes/bg_lab_default.png" : "/assets/scenes/bg_rating_default.png";
      sceneEditorState.pickedImageDataUrl = null;
      sceneEditorState.spots = [];
      sceneEditorState.selectedSpotIdx = 0;
      renderStudioScenes();
    } else if (act === "activate-scene-preset") {
      const pid = btn.dataset.id;
      const r = await api(`/assets/scenes/${sceneEditorState.sceneType}/${encodeURIComponent(pid)}/activate`, { method: "POST" });
      showToast(r.message, r.success ? "success" : "error");
      sceneEditorState.spots = [];
      renderStudioScenes();
    } else if (act === "edit-scene-preset") {
      const pid = btn.dataset.id;
      const found = sceneEditorState.presets.find(p => p.id === pid);
      if (found) {
        sceneEditorState.editingId = found.is_custom ? found.id : null;
        sceneEditorState.name = found.is_custom ? found.name : "";
        sceneEditorState.imageUrl = found.image_url + (found.version ? `?v=${found.version}` : "");
        sceneEditorState.pickedImageDataUrl = null;
        sceneEditorState.spots = (found.spots || sceneEditorState.defaultSpots).map(s => ({ ...s }));
        sceneEditorState.selectedSpotIdx = 0;
        await renderStudioScenes();
        $("sceneEditorStage")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } else if (act === "delete-scene-preset") {
      const pid = btn.dataset.id;
      if (!confirm("Xóa vĩnh viễn giao diện này?")) return;
      const r = await api(`/assets/scenes/${sceneEditorState.sceneType}/${encodeURIComponent(pid)}`, { method: "DELETE" });
      showToast(r.message, r.success ? "success" : "error");
      sceneEditorState.spots = [];
      renderStudioScenes();
    }
  } catch (err) {
    showToast(err.message || "Có lỗi xảy ra", "error");
  }
});

installAdminNavIcons();
document.querySelectorAll(".nav-item").forEach(btn => {
  // Ngăn trình duyệt tự động focus-scroll làm giật thanh sidebar khi click chuột
  btn.addEventListener("mousedown", (e) => {
    e.preventDefault();
  });
  btn.addEventListener("click", () => {
    if (btn.dataset.tab !== ctx.state.currentTab) loadTab(btn.dataset.tab);
  });
});

$("liveToggleBtn").onclick = () => {
  autoRefreshEnabled = !autoRefreshEnabled;
  updateLiveIndicator();
  markSyncedNow();
  if (autoRefreshEnabled) {
    loadTab(ctx.state.currentTab, { silent: true });
    scheduleAutoRefresh();
  } else {
    stopAutoRefresh();
    ctx.stopOverviewTelemetry();
  }
};

if ($("loginLockoutToggleBtn")) {
  $("loginLockoutToggleBtn").onclick = async () => {
    const btn = $("loginLockoutToggleBtn");
    btn.disabled = true;
    try {
      const res = await api("/security/login-lockout", {
        method: "POST",
        body: JSON.stringify({ enabled: !loginLockoutEnabled }),
      });
      if (res?.success) {
        loginLockoutEnabled = Boolean(res.enabled);
        renderLoginLockoutButton();
        showToast(res.message || (loginLockoutEnabled ? "Đã bật khóa đăng nhập sai" : "Đã tắt khóa đăng nhập sai"));
      }
    } catch (e) {
      showToast(e.message || "Không thể đổi trạng thái khóa đăng nhập", "error");
    } finally {
      btn.disabled = false;
    }
  };
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) ctx.stopOverviewTelemetry();
  else if (autoRefreshEnabled && currentAdmin && !isTabFetching) loadTab(ctx.state.currentTab, { silent: true });
});
$("modalCloseBtn").onclick = closeModal;
$("modalOverlay").onclick = (e) => { if (e.target === $("modalOverlay")) closeModal(); };
$("logoutBtn").onclick = () => {
  localStorage.removeItem(TOKEN_KEY);
  currentAdmin = null;
  showLogin();
};

$("loginForm").onsubmit = async (e) => {
  e.preventDefault();
  $("loginError").classList.add("hidden");
  try {
    const res = await api("/login", {
      method: "POST",
      body: JSON.stringify({
        username: $("loginUsername").value.trim(),
        password: $("loginPassword").value,
      }),
    });
    if (!res.success) {
      $("loginError").textContent = res.message || "Đăng nhập thất bại";
      $("loginError").classList.remove("hidden");
      return;
    }
    localStorage.setItem(TOKEN_KEY, res.token);
    currentAdmin = res.admin;
    showApp();
  } catch (err) {
    $("loginError").textContent = err.message || "Không thể kết nối server";
    $("loginError").classList.remove("hidden");
  }
};

// Phím tắt toàn cục Ctrl+Z (Undo) và Ctrl+Y / Ctrl+Shift+Z (Redo) cho Visual Map Editor
document.addEventListener("keydown", (e) => {
  if (ctx.state.currentTab !== "sprites" || ctx.state.studioSubTab !== "maps") return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  const isMod = e.ctrlKey || e.metaKey;
  if (!isMod) return;
  const key = (e.key || "").toLowerCase();
  if (key === "z" && !e.shiftKey) {
    e.preventDefault();
    performMapUndo();
  } else if (key === "y" || (key === "z" && e.shiftKey)) {
    e.preventDefault();
    performMapRedo();
  }
});


// Khởi động đồng hồ HUD & khôi phục phiên đăng nhập
startHudClock();
(async function init() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return showLogin();
  try {
    const res = await api("/me");
    if (res.success && res.admin) {
      currentAdmin = res.admin;
      showApp();
    } else {
      showLogin(res.message || "Phiên Admin không còn hiệu lực");
    }
  } catch (err) {
    showLogin(err.message || "Không thể kết nối server");
  }
})();
