// =============================================================================
// src/admin/modules/liveOps.module.js
// LiveOps Command Center (Zero-Emoji Visual Edition):
//   - Subtab 01: Server Mode (ONLINE / DRAINING / MAINTENANCE) & Player Radar
//   - Subtab 02: Atomic Release Bundles with Real Image Transparent-Gradient Cards
// =============================================================================
import { createWeatherEngine } from "../../utils/snowEffect.js";
import { announcementPreviewMarkup, updateAnnouncementPreview } from "../opsPreview.js";

export function createLiveOpsModule(ctx) {
  const { $, esc, fmtMoney, fmtDate, showToast, api, openModal, closeModal, setTabHtml } = ctx;

  let _lastOverview = null;

  const DICE_SKIN_COLORS = {
    ruby:     { light: "#ff9b70", mid: "#ef233c", dark: "#800f2f", pip: "#fff8f0" },
    gold:     { light: "#fde68a", mid: "#f59e0b", dark: "#92400e", pip: "#fffbeb" },
    emerald:  { light: "#6ee7b7", mid: "#10b981", dark: "#065f46", pip: "#ecfdf5" },
    sapphire: { light: "#93c5fd", mid: "#2563eb", dark: "#1e3a8a", pip: "#eff6ff" },
    obsidian: { light: "#64748b", mid: "#1e293b", dark: "#020617", pip: "#38bdf8" },
    ivory:    { light: "#ffffff", mid: "#e7e5e4", dark: "#a8a29e", pip: "#1c1917" },
  };

  const WEATHER_TINTS = {
    none:      "linear-gradient(110deg, rgba(15,23,42,0.92), rgba(30,41,59,0.72))",
    snow:      "linear-gradient(110deg, rgba(12,25,48,0.92), rgba(56,189,248,0.34))",
    peach:     "linear-gradient(110deg, rgba(45,15,32,0.90), rgba(244,114,182,0.36))",
    both:      "linear-gradient(110deg, rgba(24,24,52,0.90), rgba(167,139,250,0.36))",
    tet:       "linear-gradient(110deg, rgba(55,14,14,0.92), rgba(245,158,11,0.38))",
    midautumn: "linear-gradient(110deg, rgba(38,20,10,0.92), rgba(251,146,60,0.38))",
    national:  "linear-gradient(110deg, rgba(58,12,16,0.92), rgba(239,68,68,0.35))",
    womens:    "linear-gradient(110deg, rgba(46,16,42,0.90), rgba(232,121,249,0.34))",
    lotus:     "linear-gradient(110deg, rgba(10,40,36,0.90), rgba(52,211,153,0.32))",
    teachers:  "linear-gradient(110deg, rgba(20,30,52,0.92), rgba(250,204,21,0.30))",
  };

  function fmtDuration(sec) {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m > 0 ? `${m}p ${String(r).padStart(2, "0")}s` : `${r}s`;
  }

  function fmtEtaRemain(etaIso) {
    if (!etaIso) return "Chưa đặt mốc giờ";
    const diff = new Date(etaIso).getTime() - Date.now();
    if (diff <= 0) return "Đã đến mốc dự kiến";
    const mins = Math.ceil(diff / 60000);
    return `Còn ~${mins} phút (${new Date(etaIso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })})`;
  }

  function updateSidebarServerBadge(state) {
    const statusEl = document.querySelector(".sidebar-meta .meta-row:last-child span:last-child");
    if (!statusEl || !state) return;
    if (state.mode === "MAINTENANCE") {
      statusEl.className = "err-txt";
      statusEl.textContent = "[MAINTENANCE]";
    } else if (state.mode === "DRAINING") {
      statusEl.className = "warn-txt";
      statusEl.textContent = "[DRAINING]";
    } else {
      statusEl.className = "ok-txt";
      statusEl.textContent = "[ONLINE]";
    }
  }

  function lookupLabel(list, id, fallback = "Mặc định") {
    const found = (list || []).find(item => String(item.id) === String(id));
    return found ? (found.name || found.label || found.id) : (id || fallback);
  }

  function lookupThumb(list, id, field = "image_url") {
    const found = (list || []).find(item => String(item.id) === String(id));
    if (!found) return "";
    const url = found[field] || found.day_url || found.image_url || "";
    if (!url) return "";
    return found.version ? `${url}${url.includes("?") ? "&" : "?"}v=${found.version}` : url;
  }

  function resolveDiceSwatch(diceCfg = {}) {
    const skin = String(diceCfg?.dice_skin || "ruby");
    if (skin === "custom") {
      return {
        light: diceCfg.dice_custom_light || "#ff9b70",
        mid: diceCfg.dice_custom_mid || "#ef233c",
        dark: diceCfg.dice_custom_dark || "#800f2f",
        pip: diceCfg.dice_custom_pip || "#fff8f0",
      };
    }
    return DICE_SKIN_COLORS[skin] || DICE_SKIN_COLORS.ruby;
  }

  function renderVisualTile({ label, value, sub = "", bgUrl = "", tint = "", badgeHtml = "" }) {
    const safeUrl = bgUrl ? esc(bgUrl) : "";
    const bgStyle = safeUrl
      ? `background-image: linear-gradient(95deg, rgba(2,6,23,0.92) 0%, rgba(2,6,23,0.72) 52%, rgba(2,6,23,0.22) 100%), url('${safeUrl}');`
      : `background: ${tint || "linear-gradient(110deg, rgba(15,23,42,0.88), rgba(30,41,59,0.62))"};`;
    return `
      <div class="lo-visual-tile" style="${bgStyle}">
        <div class="lo-visual-body">
          <div class="lo-visual-label">${esc(label)}</div>
          <div class="lo-visual-val">${esc(value)}</div>
          ${sub ? `<div class="lo-visual-sub">${esc(sub)}</div>` : ""}
        </div>
        ${badgeHtml ? `<div class="lo-visual-right">${badgeHtml}</div>` : ""}
      </div>
    `;
  }

  async function renderLiveOps() {
    const res = await api("/liveops/overview");
    if (!res?.success) {
      setTabHtml(`<div class="error-box">[ERR] ${esc(res?.message || "Không tải được dữ liệu LiveOps")}</div>`);
      return;
    }
    _lastOverview = res;
    const state = res.state || {};
    const radar = res.radar || {};
    const releases = res.releases || [];
    const catalogs = res.catalogs || {};
    const sub = ctx.state.liveOpsSubTab || "radar";

    updateSidebarServerBadge(state);

    const modeBadgeClass =
      state.mode === "MAINTENANCE" ? "lo-mode-maint" :
      state.mode === "DRAINING" ? "lo-mode-drain" : "lo-mode-online";
    const modeLabel =
      state.mode === "MAINTENANCE" ? "ĐANG BẢO TRÌ (MAINTENANCE)" :
      state.mode === "DRAINING" ? "CHỜ RÚT TRẬN (DRAINING)" : "HOẠT ĐỘNG BÌNH THƯỜNG (ONLINE)";

    const pendingRel = state.pending_release_id
      ? releases.find(r => r.id === state.pending_release_id)
      : null;

    const topCommandBar = `
      <div class="panel hud-box lo-banner ${modeBadgeClass}">
        <div class="lo-banner-left">
          <div class="lo-mode-row">
            <span class="lo-dot"></span>
            <strong class="lo-mode-title">${modeLabel}</strong>
            <span class="badge badge-cyan">PHIÊN BẢN LIVE: ${esc(state.active_release_code || "v1.0")}</span>
            ${state.allow_admin_bypass ? `<span class="badge badge-ok">ADMIN BYPASS: BẬT</span>` : ""}
          </div>
          <div class="lo-mode-sub">
            ${state.mode === "ONLINE"
              ? `Đang chạy gói <b>${esc(state.active_release_title || "Phiên bản hiện tại")}</b> • Đang đấu: <b>${radar.active_matches_count || 0}</b> trận • Online: <b>${radar.total_online_users || 0}</b> người.`
              : `${esc(state.title || "")}${state.message ? ` — ${esc(state.message)}` : ""} • Dự kiến: <b>${esc(fmtEtaRemain(state.eta_at))}</b>${
                  state.mode === "DRAINING"
                    ? ` • Khi hết trận sẽ: <b>${state.drain_auto_action === "PUBLISH_RELEASE" ? `Tự đồng bộ ${esc(pendingRel?.version_code || "phiên mới")}` : "Tự chuyển sang BẢO TRÌ"}</b>`
                    : ""
                }`
            }
          </div>
        </div>
        <div class="lo-banner-actions">
          <button class="btn ${state.mode === "ONLINE" ? "btn-primary" : "btn-ghost"} btn-sm lo-btn-dot" data-lo-act="quick-online">
            <span class="lo-mini-dot lo-mini-green"></span>MỞ ONLINE
          </button>
          <button class="btn ${state.mode === "DRAINING" ? "btn-warn" : "btn-ghost"} btn-sm lo-btn-dot" data-lo-act="open-drain-modal">
            <span class="lo-mini-dot lo-mini-amber"></span>CHỜ RÚT TRẬN
          </button>
          <button class="btn ${state.mode === "MAINTENANCE" ? "btn-danger" : "btn-ghost"} btn-sm lo-btn-dot" data-lo-act="open-maint-modal">
            <span class="lo-mini-dot lo-mini-red"></span>BẢO TRÌ NGAY
          </button>
        </div>
      </div>

      <div class="subtab-bar" style="margin:14px 0">
        <button class="btn ${sub === "radar" ? "btn-primary" : "btn-ghost"} btn-sm" data-lo-sub="radar">
          01. Radar Người Chơi &amp; Bảo Trì (${radar.active_matches_count || 0} trận đang đấu)
        </button>
        <button class="btn ${sub === "releases" ? "btn-primary" : "btn-ghost"} btn-sm" data-lo-sub="releases">
          02. Phiên Phát Hành — Đồng Bộ 1 Lần (${releases.length} phiên)
        </button>
      </div>
    `;

    let bodyHtml = "";

    if (sub === "radar") {
      const readyText = radar.ready_for_maintenance
        ? `<span class="ok-txt">Sẵn sàng nâng cấp ngay (0 trận đang đánh)</span>`
        : `<span class="warn-txt">Còn ${radar.active_matches_count} trận đang đánh — nên bật Chờ Rút Trận</span>`;

      const activeMatchesHtml = (radar.active_matches || []).length === 0
        ? `<div class="empty-state">&gt; Không có trận đấu nào đang diễn ra. Máy chủ hoàn toàn sạch để bảo trì hoặc đồng bộ bản cập nhật.</div>`
        : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>PHÒNG</th>
                  <th>CHẾ ĐỘ</th>
                  <th>BẢN ĐỒ (SNAPSHOT)</th>
                  <th>VÒNG / PHA</th>
                  <th>NGƯỜI CHƠI TRONG TRẬN</th>
                  <th>THỜI GIAN</th>
                  <th>THAO TÁC</th>
                </tr>
              </thead>
              <tbody>
                ${radar.active_matches.map(m => `
                  <tr>
                    <td><b class="cyan-val">#${m.room_id}</b></td>
                    <td><span class="badge">${esc(m.match_mode)}</span></td>
                    <td>${esc(m.map_name)} <span class="muted">(v${m.release_version})</span></td>
                    <td>Vòng <b>${m.turn_number}</b> • <span class="muted">${esc(m.phase)}</span></td>
                    <td>
                      <div class="lo-player-chips">
                        ${(m.players || []).map(p => `
                          <span class="lo-chip ${p.is_bot_controlled ? "lo-chip-bot" : (p.is_connected ? "lo-chip-on" : "lo-chip-off")}">
                            ${p.is_bot_controlled ? "[BOT]" : (p.is_connected ? "[ON]" : "[OFF]")} ${esc(p.name)}
                          </span>
                        `).join("")}
                      </div>
                    </td>
                    <td>${fmtDuration(m.elapsed_sec)}</td>
                    <td>
                      <button class="btn btn-danger btn-xs" data-lo-act="abort-match" data-room-id="${m.room_id}">
                        Đóng an toàn
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;

      const waitingRoomsHtml = (radar.waiting_rooms || []).length === 0
        ? `<div class="empty-state">&gt; Không có phòng chờ nào đang mở.</div>`
        : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>PHÒNG</th>
                  <th>KHU VỰC</th>
                  <th>CHẾ ĐỘ</th>
                  <th>MỨC CƯỢC</th>
                  <th>CHỦ PHÒNG</th>
                  <th>SĨ SỐ</th>
                  <th>TRẠNG THÁI MỞ TRẬN</th>
                </tr>
              </thead>
              <tbody>
                ${radar.waiting_rooms.map(r => `
                  <tr>
                    <td><b>#${r.id}</b></td>
                    <td>${esc(r.room_type)}</td>
                    <td>${esc(r.match_mode)}</td>
                    <td class="accent-green">${fmtMoney(r.bet_ecoin)}</td>
                    <td>${esc(r.host_name)}</td>
                    <td>${r.live_players}/${r.max_players}</td>
                    <td>
                      ${state.mode === "ONLINE"
                        ? `<span class="badge badge-ok">Cho phép bắt đầu</span>`
                        : `<span class="badge badge-warn">ĐÃ KHÓA BẮT ĐẦU</span>`}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;

      bodyHtml = `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">TỔNG NGƯỜI CHƠI ONLINE</div>
            <div class="kpi-value cyan-val">${radar.total_online_users || 0}</div>
            <div class="kpi-sub">theo kết nối Socket thời gian thực</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">ĐANG ĐÁNH TRẬN (CẦN BẢO VỆ)</div>
            <div class="kpi-value ${(radar.active_matches_count || 0) > 0 ? "warn-txt" : "accent-green"}">
              ${radar.active_matches_count || 0} <span class="muted">trận</span>
            </div>
            <div class="kpi-sub">${radar.in_match_users || 0} người đang trong ván • ${readyText}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">ĐANG NGỒI PHÒNG CHỜ</div>
            <div class="kpi-value">${radar.waiting_room_users || 0}</div>
            <div class="kpi-sub">${radar.waiting_rooms_count || 0} phòng đang ở trạng thái waiting</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">ĐANG RẢNH (SẢNH / SHOP / TÚI)</div>
            <div class="kpi-value accent-green">${radar.idle_lobby_users || 0}</div>
            <div class="kpi-sub">sẽ nhận đồng bộ hoặc màn bảo trì ngay lập tức</div>
          </div>
        </div>

        <div class="panel hud-box" style="margin-top:14px">
          <div class="panel-head">
            <h3>[ RADAR TRẬN ĐẤU ĐANG DIỄN RA (${radar.active_matches_count || 0}) ]</h3>
            <div style="display:flex;gap:8px;align-items:center">
              <span class="muted">Người đang đánh sẽ chơi hết ván bằng snapshot cũ</span>
              ${(radar.active_matches_count || 0) > 0 ? `
                <button class="btn btn-danger btn-xs" data-lo-act="abort-all-matches">
                  Đóng toàn bộ trận an toàn (khẩn cấp)
                </button>
              ` : ""}
            </div>
          </div>
          ${activeMatchesHtml}
        </div>

        <div class="panel hud-box" style="margin-top:14px">
          <div class="panel-head">
            <h3>[ PHÒNG ĐANG CHỜ (${radar.waiting_rooms_count || 0}) ]</h3>
            <span class="muted">Khi bật Chờ rút trận hoặc Bảo trì, toàn bộ phòng chờ bị khóa nút Bắt đầu</span>
          </div>
          ${waitingRoomsHtml}
        </div>
      `;
    } else {
      // ── SUBTAB 02: PHIÊN PHÁT HÀNH (VISUAL IMAGE CARDS, ZERO EMOJI) ─
      const releaseCards = releases.map(rel => {
        const b = rel.bundle || {};
        const isLive = rel.status === "LIVE";
        const isDraft = rel.status === "DRAFT";
        const isSched = rel.status === "SCHEDULED";
        const statusBadge = isLive
          ? `<span class="badge badge-ok">ĐANG CHẠY (LIVE)</span>`
          : isSched
            ? `<span class="badge badge-cyan">ĐÃ HẸN GIỜ: ${esc(fmtDate(rel.scheduled_at))}</span>`
            : isDraft
              ? `<span class="badge badge-warn">BẢN NHÁP (DRAFT)</span>`
              : `<span class="badge">LỊCH SỬ (ARCHIVED)</span>`;

        const mapName = lookupLabel(catalogs.maps, b.map_id);
        const mapImg = lookupThumb(catalogs.maps, b.map_id, "image_url");

        const lobbyName = lookupLabel(catalogs.lobbies, b.lobby_id);
        const isFixedNight = b.lobby_time_mode === "fixed" && (Number(b.lobby_fixed_hour) < 6 || Number(b.lobby_fixed_hour) >= 18);
        const lobbyImg = lookupThumb(catalogs.lobbies, b.lobby_id, isFixedNight ? "night_url" : "day_url");
        const timeStr = b.lobby_time_mode === "fixed" ? `Cố định ${b.lobby_fixed_hour}h` : "Tự động 24h";

        const ratingName = lookupLabel(catalogs.scenes_rating, b.scene_rating_id);
        const ratingImg = lookupThumb(catalogs.scenes_rating, b.scene_rating_id, "image_url");

        const labName = lookupLabel(catalogs.scenes_lab, b.scene_lab_id);
        const labImg = lookupThumb(catalogs.scenes_lab, b.scene_lab_id, "image_url");

        const weatherMode = b.weather?.mode || "snow";
        const weatherName = lookupLabel(catalogs.weather_modes, weatherMode, "Mặc định");
        const weatherTint = WEATHER_TINTS[weatherMode] || WEATHER_TINTS.snow;

        const diceName = lookupLabel(catalogs.dice_skins, b.dice?.dice_skin, "Ruby");
        const swatch = resolveDiceSwatch(b.dice);
        const diceBadgeHtml = `
          <div class="lo-dice-cube" style="background:linear-gradient(145deg, ${esc(swatch.light)}, ${esc(swatch.mid)} 58%, ${esc(swatch.dark)});">
            <span class="lo-dice-pip" style="background:${esc(swatch.pip)};"></span>
          </div>
        `;

        const annIcon = b.world_announcement?.icon || "HOT";
        const annMsg = b.world_announcement?.message || "";
        const annBadgeHtml = `<img class="lo-tile-icon" src="/assets/ui/shared/speaker.png" alt="Thông báo" />`;

        const diffs = rel.diffs_vs_live || [];
        const diffHtml = isLive
          ? `<div class="lo-diff-box lo-diff-live">Phiên bản này đang đồng bộ trên máy chủ.</div>`
          : diffs.length === 0
            ? `<div class="lo-diff-box">Chưa có thay đổi nào so với bản đang chạy.</div>`
            : `
              <div class="lo-diff-box lo-diff-changes">
                <div class="lo-diff-title">Thay đổi sẽ được ĐỒNG BỘ 1 LẦN (${diffs.length} mục):</div>
                <ul>
                  ${diffs.map(d => `<li><b>${esc(d.field)}:</b> <span class="muted">${esc(d.from)}</span> → <span class="accent-green">${esc(d.to)}</span></li>`).join("")}
                </ul>
              </div>
            `;

        return `
          <div class="panel hud-box lo-release-card ${isLive ? "lo-rel-live" : isSched ? "lo-rel-sched" : isDraft ? "lo-rel-draft" : ""}">
            <div class="lo-rel-head">
              <div>
                <div class="lo-rel-title-row">
                  <span class="lo-ver-tag">${esc(rel.version_code)}</span>
                  <h4 style="margin:0;font-size:15px">${esc(rel.title)}</h4>
                  ${statusBadge}
                  ${isSched ? `<span class="badge">${rel.scheduled_strategy === "drain" ? "Chờ hết trận" : "Đồng bộ ngay"}</span>` : ""}
                  ${state.pending_release_id === rel.id ? `<span class="badge badge-cyan">ĐANG CHỜ RÚT TRẬN ĐỂ TỰ ĐỒNG BỘ</span>` : ""}
                </div>
                <div class="muted" style="font-size:11px;margin-top:4px">
                  Tạo bởi <b>${esc(rel.created_by_name)}</b> • Cập nhật: ${fmtDate(rel.updated_at)}
                  ${rel.published_at ? ` • Phát hành: <b>${fmtDate(rel.published_at)}</b> (${esc(rel.published_by_name || "Auto")})` : ""}
                </div>
              </div>
              <div class="lo-rel-actions">
                ${(isDraft || isSched) ? `
                  <button class="btn btn-ghost btn-sm" data-lo-act="preview-release" data-id="${rel.id}" title="Mở tab mới xem trực tiếp bản nháp trong game (chỉ Admin thấy)">XEM TRƯỚC</button>
                  <button class="btn btn-ghost btn-sm" data-lo-act="edit-release" data-id="${rel.id}">CHỈNH GÓI</button>
                  ${isSched
                    ? `<button class="btn btn-warn btn-sm" data-lo-act="cancel-schedule" data-id="${rel.id}">HỦY HẸN GIỜ</button>`
                    : `<button class="btn btn-ghost btn-sm" data-lo-act="schedule-release" data-id="${rel.id}">HẸN GIỜ</button>`
                  }
                  <button class="btn btn-primary btn-sm" data-lo-act="publish-now" data-id="${rel.id}">ĐỒNG BỘ NGAY</button>
                  <button class="btn btn-warn btn-sm" data-lo-act="publish-drain" data-id="${rel.id}" title="Khóa mở trận mới, đợi hết trận hiện tại rồi tự động đồng bộ 1 lần">CHỜ HẾT TRẬN</button>
                  <button class="btn btn-danger btn-xs" data-lo-act="delete-release" data-id="${rel.id}">XÓA</button>
                ` : isLive ? `
                  <button class="btn btn-primary btn-sm" data-lo-act="clone-release" data-id="${rel.id}">+ TẠO NHÁP TỪ BẢN NÀY</button>
                ` : `
                  <button class="btn btn-ghost btn-sm" data-lo-act="preview-release" data-id="${rel.id}">XEM TRƯỚC</button>
                  <button class="btn btn-warn btn-sm" data-lo-act="rollback-release" data-id="${rel.id}">KHÔI PHỤC 1-CLICK</button>
                  <button class="btn btn-ghost btn-sm" data-lo-act="clone-release" data-id="${rel.id}">NHÂN BẢN THÀNH NHÁP</button>
                `}
              </div>
            </div>

            ${rel.notes ? `<div class="lo-rel-notes"><b>Ghi chú cập nhật:</b> ${esc(rel.notes)}</div>` : ""}

            <div class="lo-visual-grid">
              ${renderVisualTile({ label: "BẢN ĐỒ BÀN CỜ", value: mapName, bgUrl: mapImg })}
              ${renderVisualTile({ label: "SẢNH CHỜ", value: lobbyName, sub: timeStr, bgUrl: lobbyImg })}
              ${renderVisualTile({ label: "BẢNG XẾP HẠNG", value: ratingName, bgUrl: ratingImg })}
              ${renderVisualTile({ label: "PHÒNG NGHIÊN CỨU", value: labName, bgUrl: labImg })}
              ${renderVisualTile({
                label: "THỜI TIẾT",
                value: weatherName,
                sub: `Mật độ hạt: ${b.weather?.density || 72}`,
                tint: weatherTint,
              })}
              ${renderVisualTile({
                label: "XÚC XẮC 3D",
                value: diceName,
                sub: `Skin: ${b.dice?.dice_skin || "ruby"}`,
                tint: `linear-gradient(110deg, rgba(2,6,23,0.92) 0%, ${swatch.dark}cc 100%)`,
                badgeHtml: diceBadgeHtml,
              })}
              ${renderVisualTile({
                label: "THÔNG BÁO THẾ GIỚI",
                value: `[${annIcon}] ${annMsg.slice(0, 64)}${annMsg.length > 64 ? "…" : ""}`,
                tint: "linear-gradient(110deg, rgba(15,23,42,0.92) 0%, rgba(180,83,9,0.34) 100%)",
                badgeHtml: annBadgeHtml,
              })}
            </div>

            ${diffHtml}
          </div>
        `;
      }).join("");

      bodyHtml = `
        <div class="panel hud-box" style="margin-bottom:14px">
          <div class="panel-head" style="margin-bottom:0">
            <div>
              <h3>[ QUẢN LÝ PHIÊN PHÁT HÀNH — ĐỒNG BỘ 1 LẦN ]</h3>
              <div class="muted" style="font-size:12px;margin-top:4px">
                Quy trình chuẩn: <b>1. Tạo Phiên Nháp</b> → <b>2. Chọn đủ Map, Sảnh, BXH, Lab, Thời tiết, Xúc xắc, Thông báo</b> → <b>3. Xem trước</b> → <b>4. Bấm Đồng bộ 1 lần</b> (hỗ trợ hẹn giờ &amp; khôi phục 1-Click).
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-primary btn-sm" data-lo-act="create-release">+ TẠO PHIÊN NHÁP MỚI</button>
            </div>
          </div>
        </div>
        <div class="lo-release-list">${releaseCards || `<div class="empty-state">Chưa có phiên phát hành nào.</div>`}</div>
      `;
    }

    setTabHtml(topCommandBar + bodyHtml);
    bindLiveOpsEvents();
  }

  function openModeModal(targetMode) {
    const state = _lastOverview?.state || {};
    const radar = _lastOverview?.radar || {};
    const drafts = (_lastOverview?.releases || []).filter(r => r.status === "DRAFT" || r.status === "SCHEDULED");
    const isDrain = targetMode === "DRAINING";

    openModal(
      isDrain ? "BẬT CHẾ ĐỘ CHỜ RÚT TRẬN (DRAIN MODE)" : "CHUYỂN SANG BẢO TRÌ NGAY (MAINTENANCE)",
      `
        <form id="loModeForm" class="lo-form">
          <div class="lo-info-callout">
            ${isDrain
              ? `Hiện có <b>${radar.active_matches_count || 0} trận đang đấu</b> và <b>${radar.idle_lobby_users || 0} người đang ở sảnh</b>. Chế độ này sẽ <b>khóa tạo/bắt đầu trận mới</b>, để các trận đang đấu hoàn tất bình thường rồi tự động thực thi hành động đích.`
              : `Chế độ <b>BẢO TRÌ</b> sẽ khóa ngay màn hình người đang ở sảnh &amp; chặn đăng nhập mới (tài khoản Admin vẫn vào test được nếu bật Bypass). ${radar.active_matches_count > 0 ? `<b class="warn-txt">Lưu ý: ${radar.active_matches_count} trận đang đánh vẫn được chơi nốt ván rồi mới khóa màn hình.</b>` : "Hiện có 0 trận đang đấu."}`
            }
          </div>

          <div class="field">
            <label>TIÊU ĐỀ HIỂN THỊ CHO NGƯỜI CHƠI</label>
            <input id="loModeTitle" type="text" required value="${esc(
              isDrain ? "Máy chủ chuẩn bị nâng cấp phiên bản mới" : "Máy chủ đang bảo trì & nâng cấp"
            )}" />
          </div>

          <div class="field">
            <label>NỘI DUNG THÔNG BÁO / LÝ DO</label>
            <textarea id="loModeMsg" rows="3" placeholder="VD: Cập nhật sự kiện Giáng Sinh, tối ưu tốc độ mạng...">${esc(state.message || "Hệ thống đang đồng bộ bản đồ, sự kiện mới và tối ưu máy chủ. Cảm ơn bạn đã chờ đợi!")}</textarea>
          </div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>${isDrain ? "DỰ KIẾN HOÀN TẤT RÚT TRẬN (PHÚT)" : "DỰ KIẾN MỞ LẠI SAU (PHÚT)"}</label>
              <input id="loModeEta" type="number" min="0" max="720" value="${isDrain ? 10 : 15}" />
            </div>
            ${isDrain ? `
              <div class="field">
                <label>KHI CÒN 0 TRẬN SẼ TỰ ĐỘNG LÀM GÌ?</label>
                <select id="loDrainAction">
                  <option value="MAINTENANCE">Chuyển sang màn hình BẢO TRÌ</option>
                  ${drafts.length > 0 ? `<option value="PUBLISH_RELEASE">Tự động ĐỒNG BỘ 1 Phiên Nháp &amp; mở lại ONLINE</option>` : ""}
                </select>
              </div>
            ` : `
              <div class="field">
                <label>QUYỀN ADMIN TEST KHI BẢO TRÌ</label>
                <select id="loAdminBypass">
                  <option value="1" selected>Cho phép Admin vào game test bình thường</option>
                  <option value="0">Khóa cả Admin</option>
                </select>
              </div>
            `}
          </div>

          ${isDrain && drafts.length > 0 ? `
            <div class="field hidden" id="loPendingRelWrap">
              <label>CHỌN PHIÊN NHÁP SẼ TỰ ĐỘNG ĐỒNG BỘ KHI HẾT TRẬN</label>
              <select id="loPendingRelId">
                ${drafts.map(d => `<option value="${d.id}">${esc(d.version_code)} — ${esc(d.title)}</option>`).join("")}
              </select>
            </div>
          ` : ""}

          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
            <button type="button" class="btn btn-ghost" id="loCancelBtn">Hủy</button>
            <button type="submit" class="btn ${isDrain ? "btn-warn" : "btn-danger"}">
              ${isDrain ? "Xác nhận bật Chờ Rút Trận" : "Xác nhận BẢO TRÌ"}
            </button>
          </div>
        </form>
      `
    );

    $("loCancelBtn").onclick = closeModal;
    const actionSel = $("loDrainAction");
    if (actionSel) {
      actionSel.onchange = () => {
        $("loPendingRelWrap")?.classList.toggle("hidden", actionSel.value !== "PUBLISH_RELEASE");
      };
    }

    $("loModeForm").onsubmit = async (e) => {
      e.preventDefault();
      const drainAutoAction = $("loDrainAction")?.value || "MAINTENANCE";
      const pendingReleaseId = drainAutoAction === "PUBLISH_RELEASE" ? Number($("loPendingRelId")?.value || 0) : null;
      const allowAdminBypass = $("loAdminBypass") ? $("loAdminBypass").value === "1" : true;
      const r = await api("/liveops/mode", {
        method: "POST",
        body: JSON.stringify({
          mode: targetMode,
          title: $("loModeTitle").value.trim(),
          message: $("loModeMsg").value.trim(),
          etaMinutes: Number($("loModeEta").value || 0),
          drainAutoAction,
          pendingReleaseId,
          allowAdminBypass,
        }),
      });
      showToast(r.message || "Đã cập nhật", r.success ? "success" : "error");
      if (r.success) {
        closeModal();
        renderLiveOps();
      }
    };
  }

  function openReleaseEditorModal(existingRel = null, cloneSource = null) {
    const catalogs = _lastOverview?.catalogs || {};
    const liveBundle = _lastOverview?.current_live_bundle || {};
    const src = existingRel || cloneSource;
    const b = src?.bundle || liveBundle;
    const isEdit = Boolean(existingRel);
    const nextNum = Number(_lastOverview?.state?.active_release_version || 1) + 1;
    let stopPreview = null;

    const makeOpts = (list, selectedId, labelField = "name") =>
      (list || []).map(item => `<option value="${esc(item.id)}" ${String(item.id) === String(selectedId) ? "selected" : ""}>${esc(item[labelField] || item.label || item.id)}</option>`).join("");

    openModal(
      isEdit ? `CHỈNH SỬA PHIÊN NHÁP ${existingRel.version_code}` : "TẠO PHIÊN PHÁT HÀNH NHÁP (ĐỒNG BỘ 1 LẦN)",
      `
        <div class="ops-release-editor">
        <form id="loRelForm" class="lo-form">
          <div class="lo-form-grid-2">
            <div class="field">
              <label>MÃ PHIÊN BẢN</label>
              <input id="loRelCode" type="text" required placeholder="VD: v2.0-noel" value="${esc(isEdit ? existingRel.version_code : `v1.${nextNum}`)}" />
            </div>
            <div class="field">
              <label>TÊN PHIÊN / SỰ KIỆN</label>
              <input id="loRelTitle" type="text" required placeholder="VD: Sự kiện Giáng Sinh 2026" value="${esc(isEdit ? existingRel.title : (cloneSource ? `${cloneSource.title} (Bản mới)` : `Bản cập nhật v1.${nextNum}`))}" />
            </div>
          </div>

          <div class="field">
            <label>GHI CHÚ CẬP NHẬT (HIỆN CHO NGƯỜI CHƠI KHI ĐỒNG BỘ)</label>
            <textarea id="loRelNotes" rows="2" placeholder="VD: Ra mắt bản đồ mùa đông mới, xúc xắc băng lam & tuyết rơi...">${esc(isEdit ? existingRel.notes : "")}</textarea>
          </div>

          <div class="lo-section-sep">GÓI TÀI NGUYÊN &amp; CẤU HÌNH ĐỒNG BỘ CÙNG LÚC</div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>BẢN ĐỒ BÀN CỜ</label>
              <select id="loMapId">${makeOpts(catalogs.maps, b.map_id || "default")}</select>
            </div>
            <div class="field">
              <label>SẢNH CHỜ (LOBBY)</label>
              <select id="loLobbyId">${makeOpts(catalogs.lobbies, b.lobby_id || "default")}</select>
            </div>
          </div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>GIAO DIỆN BẢNG XẾP HẠNG</label>
              <select id="loSceneRatingId">${makeOpts(catalogs.scenes_rating, b.scene_rating_id || "default")}</select>
            </div>
            <div class="field">
              <label>GIAO DIỆN PHÒNG NGHIÊN CỨU</label>
              <select id="loSceneLabId">${makeOpts(catalogs.scenes_lab, b.scene_lab_id || "default")}</select>
            </div>
          </div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>KHUNG GIỜ SẢNH 24H</label>
              <div style="display:flex;gap:8px">
                <select id="loLobbyTimeMode" style="flex:1">
                  <option value="auto" ${b.lobby_time_mode !== "fixed" ? "selected" : ""}>Theo giờ Việt Nam</option>
                  <option value="fixed" ${b.lobby_time_mode === "fixed" ? "selected" : ""}>Giờ cố định</option>
                </select>
                <input id="loLobbyFixedHour" type="number" min="0" max="23" value="${Number(b.lobby_fixed_hour ?? 12)}" style="width:76px" title="Giờ (0-23)" />
              </div>
            </div>
            <div class="field">
              <label>HIỆU ỨNG THỜI TIẾT &amp; MẬT ĐỘ</label>
              <div style="display:flex;gap:8px">
                <select id="loWeatherMode" style="flex:1">${makeOpts(catalogs.weather_modes, b.weather?.mode || "snow", "label")}</select>
                <input id="loWeatherDensity" type="number" min="25" max="115" value="${Number(b.weather?.density ?? 72)}" style="width:76px" title="Mật độ 25-115" />
              </div>
            </div>
          </div>

          <div class="lo-form-grid-2">
            <div class="field">
              <label>GIAO DIỆN XÚC XẮC 3D</label>
              <select id="loDiceSkin">${makeOpts(catalogs.dice_skins, b.dice?.dice_skin || "ruby", "label")}</select>
            </div>
            <div class="field">
              <label>NHÃN THÔNG BÁO THẾ GIỚI</label>
              <select id="loAnnIcon">
                ${["HOT", "NEW", "TOP"].map(ic => `<option value="${ic}" ${(b.world_announcement?.icon || "HOT") === ic ? "selected" : ""}>${ic}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="field">
            <label>NỘI DUNG THÔNG BÁO THẾ GIỚI</label>
            <input id="loAnnMsg" type="text" maxlength="340" value="${esc(b.world_announcement?.message || "")}" placeholder="Nhập thông báo chạy ở Chat Thế Giới..." />
          </div>

          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
            <button type="button" class="btn btn-ghost" id="loRelCancelBtn">Hủy</button>
            <button type="submit" class="btn btn-primary">${isEdit ? "Lưu thay đổi Nháp" : "Tạo Phiên Nháp"}</button>
          </div>
        </form>
        <aside id="loDraftPreview" class="ops-release-preview">
          <h4>Xem trước bản nháp</h4>
          <p class="ops-preview-label">Cập nhật theo các lựa chọn trong form.</p>
          <div class="ops-preview-tabs" aria-label="Chọn cảnh xem trước">
            ${[["map", "Bàn cờ"], ["lobby", "Sảnh"], ["rating", "Bảng xếp hạng"], ["lab", "Nghiên cứu"]].map(([key, title]) => `<button class="btn btn-ghost btn-sm" type="button" data-surface="${key}">${title}</button>`).join("")}
          </div>
          <div class="ops-release-stage">
            <img hidden alt="" /><span>Chưa có ảnh xem trước</span><canvas aria-hidden="true"></canvas>
          </div>
          <p class="ops-preview-caption" id="loDraftSceneCaption"></p>
          <div class="ops-preview-extra">
            <span class="ops-die" aria-hidden="true">::</span>
            <p class="ops-preview-caption" id="loDraftConfigCaption"></p>
          </div>
          <div class="ops-preview-label">Thông báo Chat Thế Giới</div>
          ${announcementPreviewMarkup()}
        </aside>
        </div>
      `,
      { wide: true, onClose: () => stopPreview?.() },
    );

    $("loRelCancelBtn").onclick = closeModal;
    stopPreview = bindReleasePreview(catalogs, b.dice);

    $("loRelForm").onsubmit = async (e) => {
      e.preventDefault();
      const payload = {
        version_code: $("loRelCode").value.trim(),
        title: $("loRelTitle").value.trim(),
        notes: $("loRelNotes").value.trim(),
        bundle: {
          ...b,
          map_id: $("loMapId").value,
          lobby_id: $("loLobbyId").value,
          lobby_time_mode: $("loLobbyTimeMode").value,
          lobby_fixed_hour: Number($("loLobbyFixedHour").value || 12),
          scene_rating_id: $("loSceneRatingId").value,
          scene_lab_id: $("loSceneLabId").value,
          weather: {
            mode: $("loWeatherMode").value,
            density: Number($("loWeatherDensity").value || 72),
          },
          dice: {
            ...(b.dice || {}),
            dice_skin: $("loDiceSkin").value,
          },
          world_announcement: {
            icon: $("loAnnIcon").value,
            message: $("loAnnMsg").value.trim(),
          },
        },
      };

      const r = isEdit
        ? await api(`/liveops/releases/${existingRel.id}`, { method: "PUT", body: JSON.stringify(payload) })
        : await api("/liveops/releases", { method: "POST", body: JSON.stringify(payload) });

      showToast(r.message || "Đã lưu phiên nháp", r.success ? "success" : "error");
      if (r.success) {
        closeModal();
        ctx.state.liveOpsSubTab = "releases";
        renderLiveOps();
      }
    };
  }

  function bindReleasePreview(catalogs, currentDice) {
    const form = $("loRelForm");
    const preview = $("loDraftPreview");
    const stage = preview.querySelector(".ops-release-stage");
    const image = stage.querySelector("img");
    const placeholder = stage.querySelector("span");
    const die = preview.querySelector(".ops-die");
    const engine = createWeatherEngine(stage.querySelector("canvas"), { initialMode: "none" });
    const observer = new ResizeObserver(() => {
      engine.resize(Math.max(1, stage.clientWidth), Math.max(1, stage.clientHeight));
      updateAnnouncementPreview(preview, $("loAnnMsg").value, $("loAnnIcon").value);
    });
    observer.observe(stage);
    const surfaces = {
      map: ["loMapId", catalogs.maps], lobby: ["loLobbyId", catalogs.lobbies],
      rating: ["loSceneRatingId", catalogs.scenes_rating], lab: ["loSceneLabId", catalogs.scenes_lab],
    };
    const tabs = [...preview.querySelectorAll("[data-surface]")];
    let selected = "map";
    let cachedUrl = null;
    let cachedWeather = "";
    function update() {
      const [field, catalog] = surfaces[selected];
      const id = $(field).value;
      const fixed = $("loLobbyTimeMode").value === "fixed";
      const hour = fixed ? Math.min(23, Math.max(0, Number($("loLobbyFixedHour").value || 0)))
        : Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", hourCycle: "h23" }).format());
      const night = hour < 6 || hour >= 18;
      const fieldName = selected === "lobby" ? (night ? "night_url" : "day_url") : "image_url";
      const url = lookupThumb(catalog, id, fieldName);
      if (url !== cachedUrl) {
        cachedUrl = url;
        image.hidden = !url;
        placeholder.hidden = Boolean(url);
        if (url) image.src = url;
        else image.removeAttribute("src");
      }
      const selectedName = lookupLabel(catalog, id);
      $("loDraftSceneCaption").textContent = selected === "lobby"
        ? `${selectedName} · ${String(hour).padStart(2, "0")}:00 · ${night ? "Ban đêm" : "Ban ngày"}` : selectedName;

      const mode = $("loWeatherMode").value || "none";
      const density = Math.min(115, Math.max(25, Number($("loWeatherDensity").value || 72)));
      const weather = `${mode}:${density}`;
      if (weather !== cachedWeather) {
        cachedWeather = weather;
        engine.applyConfig({ mode, density }, mode !== engine.getConfig().mode);
        engine.setEnabled(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      }
      const skin = $("loDiceSkin").value;
      const colors = resolveDiceSwatch({ ...currentDice, dice_skin: skin });
      for (const name of ["light", "mid", "dark", "pip"]) die.style.setProperty(`--die-${name}`, colors[name]);
      $("loDraftConfigCaption").textContent = `${lookupLabel(catalogs.dice_skins, skin)} · ${lookupLabel(catalogs.weather_modes, mode)}${mode === "none" ? "" : ` · ${density}%`}`;
      updateAnnouncementPreview(preview, $("loAnnMsg").value, $("loAnnIcon").value);
      tabs.forEach(tab => {
        const current = tab.dataset.surface === selected;
        tab.classList.toggle("btn-primary", current);
        tab.classList.toggle("btn-ghost", !current);
        tab.setAttribute("aria-pressed", current);
      });
    }
    image.onerror = () => { image.hidden = true; placeholder.hidden = false; };
    tabs.forEach(tab => tab.onclick = () => { selected = tab.dataset.surface; update(); });
    form.addEventListener("input", event => {
      const field = event.target.id;
      const matching = Object.keys(surfaces).find(key => surfaces[key][0] === field);
      if (matching) selected = matching;
      else if (field === "loLobbyTimeMode" || field === "loLobbyFixedHour") selected = "lobby";
      update();
    });
    update();
    return () => { observer.disconnect(); engine.destroy(); };
  }

  function openScheduleModal(rel) {
    const pad2 = (n) => String(n).padStart(2, "0");
    const toLocalInput = (d) =>
      `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    const defDt = new Date(Date.now() + 15 * 60 * 1000);

    openModal(
      `HẸN GIỜ TỰ ĐỘNG PHÁT HÀNH ${rel.version_code}`,
      `
        <form id="loSchedForm" class="lo-form">
          <div class="lo-info-callout">
            Hệ thống sẽ tự động kích hoạt đồng bộ gói <b>${esc(rel.version_code)} — ${esc(rel.title)}</b> đúng mốc giờ đã cài, không cần Admin mở máy canh bấm nút.
          </div>

          <div class="field">
            <label>CHỌN NHANH MỐC THỜI GIAN</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
              <button type="button" class="btn btn-ghost btn-xs" data-sched-preset="15m">+15 phút</button>
              <button type="button" class="btn btn-ghost btn-xs" data-sched-preset="1h">+1 giờ</button>
              <button type="button" class="btn btn-ghost btn-xs" data-sched-preset="midnight">00:00 đêm nay</button>
            </div>
            <input id="loSchedDt" type="datetime-local" required value="${toLocalInput(defDt)}" />
          </div>

          <div class="field">
            <label>CÁCH ĐỒNG BỘ KHI ĐẾN GIỜ</label>
            <select id="loSchedStrategy">
              <option value="immediate">Đồng bộ nóng ngay lập tức (trận đang đấu giữ snapshot cũ)</option>
              <option value="drain">Tự bật Chờ rút trận (khóa trận mới, đợi hết trận rồi tự đồng bộ)</option>
            </select>
          </div>

          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
            <button type="button" class="btn btn-ghost" id="loSchedCancel">Hủy</button>
            <button type="submit" class="btn btn-primary">Lưu lịch hẹn phát hành</button>
          </div>
        </form>
      `
    );

    $("loSchedCancel").onclick = closeModal;
    document.querySelectorAll("[data-sched-preset]").forEach(b => {
      b.onclick = () => {
        const p = b.dataset.schedPreset;
        const d = new Date();
        if (p === "15m") d.setMinutes(d.getMinutes() + 15);
        else if (p === "1h") d.setHours(d.getHours() + 1);
        else if (p === "midnight") {
          d.setDate(d.getDate() + 1);
          d.setHours(0, 0, 0, 0);
        }
        $("loSchedDt").value = toLocalInput(d);
      };
    });

    $("loSchedForm").onsubmit = async (e) => {
      e.preventDefault();
      const rawVal = $("loSchedDt").value;
      const dt = new Date(rawVal);
      if (Number.isNaN(dt.getTime())) {
        showToast("Thời gian không hợp lệ", "error");
        return;
      }
      const r = await api(`/liveops/releases/${rel.id}/schedule`, {
        method: "POST",
        body: JSON.stringify({
          scheduledAt: dt.toISOString(),
          strategy: $("loSchedStrategy").value,
        }),
      });
      showToast(r.message || "Đã lưu lịch hẹn", r.success ? "success" : "error");
      if (r.success) {
        closeModal();
        renderLiveOps();
      }
    };
  }

  function bindLiveOpsEvents() {
    document.querySelectorAll("[data-lo-sub]").forEach(btn => {
      btn.onclick = () => {
        ctx.state.liveOpsSubTab = btn.dataset.loSub;
        renderLiveOps();
      };
    });

    document.querySelectorAll("[data-lo-act]").forEach(btn => {
      btn.onclick = async () => {
        const act = btn.dataset.loAct;
        const id = Number(btn.dataset.id || 0);
        const releases = _lastOverview?.releases || [];
        const rel = releases.find(r => r.id === id);

        if (act === "quick-online") {
          const r = await api("/liveops/mode", {
            method: "POST",
            body: JSON.stringify({ mode: "ONLINE", title: "Hệ thống hoạt động bình thường", message: "" }),
          });
          showToast(r.message, r.success ? "success" : "error");
          if (r.success) renderLiveOps();
        } else if (act === "open-drain-modal") {
          openModeModal("DRAINING");
        } else if (act === "open-maint-modal") {
          openModeModal("MAINTENANCE");
        } else if (act === "abort-match") {
          const roomId = Number(btn.dataset.roomId || 0);
          if (!confirm(`Đóng an toàn trận #${roomId}? Trận sẽ kết thúc ngay và không trừ Ecoin cược.`)) return;
          const r = await api(`/liveops/matches/${roomId}/abort`, { method: "POST", body: JSON.stringify({}) });
          showToast(r.message, r.success ? "success" : "error");
          if (r.success) renderLiveOps();
        } else if (act === "abort-all-matches") {
          if (!confirm("Đóng an toàn TOÀN BỘ trận đấu đang chạy? Các trận sẽ kết thúc ngay mà không trừ Ecoin cược.")) return;
          const r = await api("/liveops/matches/abort-all", { method: "POST", body: JSON.stringify({}) });
          showToast(r.message, r.success ? "success" : "error");
          if (r.success) renderLiveOps();
        } else if (act === "create-release") {
          openReleaseEditorModal(null, null);
        } else if (act === "edit-release" && rel) {
          openReleaseEditorModal(rel, null);
        } else if (act === "clone-release" && rel) {
          openReleaseEditorModal(null, rel);
        } else if (act === "delete-release" && rel) {
          if (!confirm(`Xóa bản nháp ${rel.version_code} (${rel.title})?`)) return;
          const r = await api(`/liveops/releases/${rel.id}`, { method: "DELETE" });
          showToast(r.message, r.success ? "success" : "error");
          if (r.success) renderLiveOps();
        } else if (act === "publish-now" && rel) {
          const activeCnt = _lastOverview?.radar?.active_matches_count || 0;
          const ok = confirm(
            `ĐỒNG BỘ 1 LẦN phiên bản ${rel.version_code} (${rel.title}) ngay bây giờ?\n\n` +
            `• Map, Sảnh, BXH, Lab, Thời tiết, Xúc xắc 3D & Thông báo sẽ đổi khớp nhau cùng lúc.\n` +
            (activeCnt > 0 ? `• ${activeCnt} trận đang đánh tiếp tục dùng bản cũ đến hết ván để không bị lỗi.` : "• Hiện có 0 trận đang đấu — đồng bộ sạch 100%.")
          );
          if (!ok) return;
          const r = await api(`/liveops/releases/${rel.id}/publish`, {
            method: "POST",
            body: JSON.stringify({ strategy: "immediate" }),
          });
          showToast(r.message, r.success ? "success" : "error");
          if (r.success) renderLiveOps();
        } else if (act === "publish-drain" && rel) {
          const activeCnt = _lastOverview?.radar?.active_matches_count || 0;
          const ok = confirm(
            activeCnt > 0
              ? `Bật CHỜ RÚT TRẬN và tự động ĐỒNG BỘ 1 LẦN phiên ${rel.version_code} ngay khi ${activeCnt} trận đang đấu kết thúc?\n\nHệ thống sẽ tạm khóa mở trận mới cho tới khi đồng bộ xong.`
              : `Hiện có 0 trận đang đấu — hệ thống sẽ ĐỒNG BỘ 1 LẦN phiên ${rel.version_code} ngay lập tức!`
          );
          if (!ok) return;
          const r = await api(`/liveops/releases/${rel.id}/publish`, {
            method: "POST",
            body: JSON.stringify({ strategy: "drain", drainMinutes: 5 }),
          });
          showToast(r.message, r.success ? "success" : "error");
          if (r.success) renderLiveOps();
        } else if (act === "rollback-release" && rel) {
          if (!confirm(`Khôi phục 1-Click toàn bộ game quay về phiên ${rel.version_code} (${rel.title})?`)) return;
          const r = await api(`/liveops/releases/${rel.id}/rollback`, { method: "POST" });
          showToast(r.message, r.success ? "success" : "error");
          if (r.success) renderLiveOps();
        } else if (act === "preview-release" && rel) {
          window.open(`/?preview_release=${rel.id}`, "_blank", "noopener");
          showToast(`Đã mở tab Xem trước bản ${rel.version_code} (chỉ hiển thị trên tab Admin của bạn).`, "success");
        } else if (act === "schedule-release" && rel) {
          openScheduleModal(rel);
        } else if (act === "cancel-schedule" && rel) {
          if (!confirm(`Hủy lịch hẹn phát hành của phiên ${rel.version_code}?`)) return;
          const r = await api(`/liveops/releases/${rel.id}/cancel-schedule`, { method: "POST" });
          showToast(r.message, r.success ? "success" : "error");
          if (r.success) renderLiveOps();
        }
      };
    });
  }

  return { renderLiveOps, updateSidebarServerBadge };
}
