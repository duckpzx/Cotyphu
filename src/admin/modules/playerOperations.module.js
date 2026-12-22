import { SEASON_RANKS, seasonRankIcon } from "../../shared/seasonRanks.js";
import { tarotImagePath } from "../../utils/tarotLevel.js";

const tabs = { overview: "Tổng quan", matches: "Trận đấu", assets: "Tài sản", economy: "Ecoin & VIP", support: "Hỗ trợ & kiểm duyệt" };
const scopes = { all: "Tất cả", online: "Đang online", playing: "Trong trận", new: "Mới trong 7 ngày", restricted: "Bị hạn chế", inactive: "Vắng 7 ngày", top: "Top 20 mùa" };
const stages = { "": "Mọi tiến độ", character: "Đã chọn nhân vật", match: "Đã hoàn thành trận" };
const modes = { solo_2: "Solo 2", solo_3: "Solo 3", solo_4: "Solo 4", team_2v2: "Team 2v2" };
const initial = { search: "", scope: "all", vip: "", rank: "", sort: "id", day: "", stage: "", page: 1 };

export function createPlayerOperationsView(ctx) {
  const { $, esc, fmtMoney, fmtDate, api, setTabHtml, openModal, closeModal, showToast } = ctx;
  const filter = { ...initial };
  let listRequest = 0;
  let detailRequest = 0;
  let selected = null;
  let tab = "overview";
  const storageKey = "cotyphu_player_saved_filters";
  const num = value => Number(value) || 0;
  const avatar = id => `/assets/gameplay/avatars/PNG/avatar_${String(num(id) || 1).padStart(2, "0")}.png`;
  const empty = message => `<p class="empty-state">${esc(message)}</p>`;
  const options = (values, selectedValue) => Object.entries(values).map(([key, label]) =>
    `<option value="${esc(key)}" ${String(selectedValue) === key ? "selected" : ""}>${esc(label)}</option>`).join("");
  const fmt = x => fmtMoney(num(x));
  const stageName = key => modes[key] || key || "Bàn cờ";
  const asArray = value => {
    try {
      const parsed = typeof value === "string" ? JSON.parse(value) : value;
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  };

  async function request(path, body) {
    const result = await api(path, body === undefined ? {} : { method: "POST", body: JSON.stringify(body) });
    if (!result.success) throw new Error(result.message || "Không tải được dữ liệu.");
    return result;
  }

  function savedFilters() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  }

  function updateFilter(fields) {
    Object.assign(filter, fields, { page: fields.page || 1 });
    $("playersFilters").innerHTML = filterMarkup();
    displayList().catch(error => showToast(error.message, "error"));
  }

  function filterMarkup() {
    const saved = savedFilters();
    const hasCustom = Boolean(filter.search || filter.scope !== "all" || filter.vip || filter.rank || filter.sort !== "id" || filter.day || filter.stage);
    return `<div class="players-filter-bar">
      <form class="players-filters" id="playersFilterForm">
        <label class="players-field-search"><span>Tìm người chơi</span><input id="userSearchInput" name="search" placeholder="UID, tên hoặc username..." value="${esc(filter.search)}"></label>
        <label><span>Nhóm</span><select id="userStatusSelect" name="scope">${options(scopes, filter.scope)}</select></label>
        <label><span>VIP</span><select name="vip">${options({ "": "Mọi cấp", none: "Chưa có", F: "F", E: "E", D: "D", C: "C", SS: "SS", VIP: "VIP" }, filter.vip)}</select></label>
        <label><span>Hạng mùa</span><select name="rank">${options({ "": "Mọi hạng", ...Object.fromEntries(SEASON_RANKS.map(rank => [rank.id, rank.name])) }, filter.rank)}</select></label>
        <label><span>Sắp xếp</span><select name="sort">${options({ id: "UID tăng dần", new: "Mới nhất", active: "Phiên gần nhất" }, filter.sort)}</select></label>
      </form>
      <div class="players-filter-foot">
        <div class="players-filter-btns">
          <button class="btn btn-primary btn-sm" id="userFilterBtn" type="submit" form="playersFilterForm">Lọc</button>
          <button class="btn btn-ghost btn-sm" type="button" data-player-ui="reset"${hasCustom ? "" : " disabled"}>Xóa lọc</button>
          ${filter.day || filter.stage ? `<button class="players-chip-clear" type="button" data-player-ui="clear-drill" title="Bỏ lọc theo biểu đồ">${esc([filter.day, filter.stage && stages[filter.stage]].filter(Boolean).join(" · "))} <span>×</span></button>` : ""}
        </div>
        <div class="players-saved">
          <span class="players-saved-lbl">Bộ lọc đã lưu</span>
          <select data-player-saved aria-label="Bộ lọc đã lưu">${options({ "": saved.length ? "Chọn bộ lọc…" : "Chưa có bộ lọc", ...Object.fromEntries(saved.map((item, i) => [String(i), item.name])) }, "")}</select>
          <button class="btn btn-secondary btn-sm" type="button" data-player-ui="save">Lưu bộ lọc</button>
          ${saved.length ? `<button class="btn btn-ghost btn-sm" type="button" data-player-ui="manage-saved" title="Quản lý bộ lọc đã lưu">Quản lý</button>` : ""}
        </div>
      </div>
    </div>`;
  }

  function vipPill(tier) {
    if (!tier) return "";
    const t = String(tier).toUpperCase();
    const cls = t === "VIP" ? "is-vip" : t === "SS" ? "is-ss" : "is-std";
    return `<span class="players-vip-pill ${cls}">VIP ${esc(tier)}</span>`;
  }

  function badge(user) {
    return `<div class="players-badges">${user.room ? `<span class="badge badge-admin">Trận #${num(user.room)}</span>` : user.is_online ? `<span class="badge badge-online">Online</span>` : `<span class="badge badge-offline">Offline</span>`}
      ${user.is_banned_active ? `<span class="badge badge-ban">Đã khóa</span>` : ""}
      ${user.is_muted_active ? `<span class="badge badge-mute">Cấm chat</span>` : ""}</div>`;
  }

  function accountActions(user) {
    const id = num(user.id);
    return `<details class="players-actions"><summary aria-label="Thao tác với người chơi #${id}" title="Thao tác khác">⋯</summary><div class="players-actions-menu">
      <button type="button" data-act="edit-user" data-id="${id}">Sửa hồ sơ</button>
      <button type="button" data-player-ui="credit" data-player-id="${id}">Bù Ecoin</button>
      <button type="button" class="${user.is_banned_active ? "is-ok" : "is-danger"}" data-act="${user.is_banned_active ? "unban-user" : "ban-user"}" data-id="${id}">${user.is_banned_active ? "Mở khóa tài khoản" : "Khóa tài khoản"}</button>
      <button type="button" class="${user.is_muted_active ? "is-ok" : "is-warn"}" data-act="${user.is_muted_active ? "unmute-user" : "mute-user"}" data-id="${id}">${user.is_muted_active ? "Gỡ cấm chat" : "Cấm chat"}</button>
    </div></details>`;
  }

  function row(user) {
    const id = num(user.id);
    const roleTag = user.role === "admin" ? ` <span class="players-role-tag">Admin</span>` : "";
    return `<tr class="${selected === id ? "players-selected" : ""}" data-player-row="${id}">
      <td><button class="players-identity" type="button" data-player-ui="profile" data-player-id="${id}">
        <img src="${avatar(user.active_avatar_id)}" loading="lazy" alt=""><span><strong>${esc(user.name || user.username)}${roleTag}</strong>
        <small>#${id} · @${esc(user.username)}</small></span></button></td>
      <td class="players-col-status">${badge(user)}<small class="players-subline" title="Phiên gần nhất">${esc(fmtDate(user.last_seen))}</small></td>
      <td class="players-col-rank"><span class="players-rank"><img src="${seasonRankIcon(user.rank.id)}" alt=""><span>${esc(user.rank.name)}</span></span><small class="players-subline">${fmt(user.season_exp)} EXP</small></td>
      <td class="players-col-eco"><strong class="cyan-val">${fmt(user.ecoin)}</strong>${user.vip_tier ? `<div class="players-subline-vip">${vipPill(user.vip_tier)}</div>` : ""}</td>
      <td class="players-col-act"><div class="players-row-actions"><button class="btn btn-secondary btn-sm" type="button" data-player-ui="profile" data-player-id="${id}">Hồ sơ</button>${accountActions(user)}</div></td>
    </tr>`;
  }

  function patchHtml(target, html) {
    if (target.dataset.rendered === html) return;
    target.innerHTML = html;
    target.dataset.rendered = html;
  }

  async function displayList() {
    let root = $("playerOps");
    if (!root) {
      selected = null;
      setTabHtml(`<div id="playerOps" class="players-workspace">
        <section class="panel players-directory">
          <header class="players-head">
            <div class="players-title-wrap">
              <h2>Quản lý người chơi</h2>
              <span class="players-head-hint">Tra cứu, kiểm duyệt &amp; cấp quà theo nhóm</span>
            </div>
            <div class="players-head-btns">
              <button class="btn btn-secondary btn-sm" type="button" data-player-ui="analytics">Hoạt động</button>
              <button class="btn btn-primary btn-sm" type="button" data-player-ui="rewards">Gửi quà theo nhóm</button>
            </div>
          </header>
          <div class="players-metrics" data-player-metrics></div>
          <div id="playersFilters">${filterMarkup()}</div>
          <div class="players-list-meta">
            <p class="players-list-status muted" data-player-count role="status"></p>
            <span class="players-table-hint muted">Bấm vào một dòng để mở hồ sơ nhanh</span>
          </div>
          <div class="table-wrap players-table-wrap"><table>
            <thead><tr><th>Người chơi</th><th>Trạng thái</th><th>Hạng mùa</th><th>Ecoin / VIP</th><th class="players-th-act">Thao tác</th></tr></thead>
            <tbody data-player-rows></tbody></table></div>
          <nav class="players-pages" data-player-pages aria-label="Trang người chơi"></nav>
        </section>
        <aside class="panel players-drawer" aria-label="Hồ sơ người chơi" hidden></aside>
        </div>`);
      root = $("playerOps");
      root.addEventListener("click", handleClick);
      const onDocClick = (e) => {
        if (!root.isConnected) {
          document.removeEventListener("click", onDocClick);
          return;
        }
        if (!e.target.closest(".players-actions")) {
          root.querySelectorAll(".players-actions[open]").forEach(d => { d.open = false; });
        }
      };
      document.addEventListener("click", onDocClick);
      root.addEventListener("submit", event => {
        if (event.target.id !== "playersFilterForm") return;
        event.preventDefault();
        updateFilter(Object.fromEntries(new FormData(event.target)));
      });
      root.addEventListener("change", event => {
        if (event.target.matches("[data-player-saved]")) {
          if (event.target.value !== "") updateFilter(savedFilters()[Number(event.target.value)]?.query || {});
        } else if (event.target.matches("#playersFilterForm select")) {
          updateFilter(Object.fromEntries(new FormData(event.target.form)));
        }
      });
    }
    const version = ++listRequest;
    const result = await request(`/players?${new URLSearchParams(filter)}`);
    if (version !== listRequest || !root.isConnected || ctx.state.currentTab !== "users") return;
    ctx.state.cacheUsers = result.users;
    const count = $("playerOps").querySelector("[data-player-count]");
    count.textContent = `${fmt(result.total)} tài khoản phù hợp · ${result.season}`;
    patchHtml(root.querySelector("[data-player-metrics]"), [
      ["all", "Tổng tài khoản", result.totals.total, "cyan"], ["online", "Đang online", result.totals.online_count, "green"],
      ["playing", "Trong trận", result.totals.playing_count, "blue"], ["new", "Mới trong 7 ngày", result.totals.new_count, "violet"],
      ["restricted", "Đang bị hạn chế", result.totals.restricted_count, "amber"],
    ].map(([scope, label, value, color]) => `<button class="players-metric ${color}" data-player-ui="scope" data-scope="${scope}" aria-pressed="${filter.scope === scope}">
      <strong>${fmt(value)}</strong><span>${esc(label)}</span></button>`).join(""));
    const rows = root.querySelector("[data-player-rows]");
    if (!rows.querySelector("details[open]") && !rows.contains(document.activeElement)) {
      patchHtml(rows, result.users.length ? result.users.map(row).join("") : `<tr><td colspan="5">${empty("Không có tài khoản phù hợp.")}</td></tr>`);
    }
    filter.page = result.page;
    const pages = Math.max(1, Math.ceil(result.total / result.page_size));
    patchHtml(root.querySelector("[data-player-pages]"), `<span class="players-page-info muted">Trang <strong>${result.page}</strong> / ${pages}</span>
      <div class="players-page-btns">
        <button class="btn btn-secondary btn-sm" type="button" data-player-ui="page" data-page="${result.page - 1}" ${result.page <= 1 ? "disabled" : ""}>← Trước</button>
        <button class="btn btn-secondary btn-sm" type="button" data-player-ui="page" data-page="${result.page + 1}" ${result.page >= pages ? "disabled" : ""}>Sau →</button>
      </div>`);
    if (selected && tab === "overview") void updateProfile(false);
  }

  function detailRows(list, render, none) {
    return list.length ? `<div class="players-activity">${list.map(render).join("")}</div>` : empty(none);
  }

  function info(label, value) {
    return `<div><dt>${esc(label)}</dt><dd>${esc(value ?? "—")}</dd></div>`;
  }

  function body(data) {
    const u = data.user;
    if (tab === "matches") return detailRows(data.matches, match => {
      const winners = asArray(match.winner_team_ids).map(Number);
      if (!winners.length && num(match.winner_id)) winners.push(num(match.winner_id));
      const won = winners.includes(selected);
      const result = winners.length ? won ? "Thắng" : "Thua" : "Hòa / chưa có người thắng";
      const outcome = match.player_outcome;
      return `<details class="players-item"><summary><strong>#${num(match.id)} · ${esc(stageName(match.match_mode))}</strong>
        <span class="badge ${won ? "badge-online" : "badge-offline"}">${result}</span><small>${esc(fmtDate(match.played_at))}</small></summary>
        <dl>${info("Phòng", `#${match.room_id}`)}${info("Mức cược", `${fmt(match.bet_ecoin)} Ecoin`)}
        ${info("Thưởng ghi theo ván", `${fmt(match.win_amount)} Ecoin`)}${info("Người thắng", match.winner_name || "—")}
        ${info("UID tham gia", asArray(match.all_player_ids).join(", "))}
        ${outcome ? `${info("EXP nhận", outcome.exp ?? "—")}${info("EXP mùa", outcome.season_exp ?? "—")}
          ${info("Ecoin quyết toán", outcome.ecoin == null ? "—" : `${outcome.ecoin > 0 ? "+" : ""}${fmt(outcome.ecoin)}`)}
          ${outcome.surrendered ? info("Trạng thái", "Đã đầu hàng") : ""}` : ""}</dl></details>`;
    }, "Chưa có trận đấu được ghi nhận.");
    if (tab === "assets") {
      const bg = data.backgrounds.find(b => b.background_id === data.equipped.bg);
      const safeAsset = value => /^(\/)?assets\/[\w./ -]+$/i.test(value || "") && !value.includes("..") ? `/${esc(value.replace(/^\//, ""))}` : "";
      const character = String(data.active?.characterName || "").replace(/ /g, "_");
      const skin = num(data.active?.active_skin_number) || 1;
      const idle = /^\w+$/.test(character) ? `/assets/characters/${character}/${character}_${skin}/PNG/PNG%20Sequences/Idle/0_${character}_Idle_000.png` : "";
      return `<div class="players-preview">${safeAsset(bg?.image_path) ? `<img class="players-preview-bg" alt="" src="${safeAsset(bg.image_path)}">` : ""}
        ${idle ? `<img class="players-preview-hero" alt="" src="${idle}">` : ""}<strong>${esc(data.active?.characterName || "Chưa chọn nhân vật")}</strong></div>
        <h3>Tarot đang dùng</h3><div class="players-tarots">${data.tarots.map(tarot => {
          const level = num(data.levels?.[tarot.id]) >= 2 ? 2 : 1;
          return `<figure><img src="/${esc(tarotImagePath(num(tarot.id), level, true, tarot))}" alt=""><figcaption>${esc(tarot.name)} · LV${level}</figcaption></figure>`;
        }).join("") || empty("Chưa trang bị Tarot.")}</div>
        <dl>${info("Nhân vật sở hữu", data.characters.map(item => item.name).join(", ") || "—")}
        ${info("Trang phục / avatar / cánh", `${data.skins.length} / ${data.avatars.length} / ${data.wings.length}`)}
        ${info("Phông nền", data.backgrounds.map(item => item.name).join(", ") || "—")}
        ${info("Bùa đang có", data.buffs.buffs.filter(buff => buff.charges).map(buff => `${buff.name || buff.label || buff.key} ×${buff.charges}`).join(", ") || "—")}
        ${info("Huy hiệu mùa", data.locker.cosmetics.map(item => `#${item.rank_position} ${item.name} · ${item.season_name}`).join(", ") || "—")}</dl>`;
    }
    if (tab === "economy") return `<dl>${info("Số dư", `${fmt(u.ecoin)} Ecoin`)}${info("Cấp VIP", u.vip_tier || "Chưa có")}
      ${info("Tích nạp", `${fmt(u.total_topup_vnd)} đ`)}</dl><button class="btn btn-primary btn-sm" type="button" data-player-ui="credit" data-player-id="${selected}">+ Bù Ecoin có nhật ký</button>
      <h3>Đơn nạp gần đây</h3>${detailRows(data.payments, p => `<article class="players-item"><strong>#${esc(p.order_code)} · ${esc(p.status)}</strong>
      <span>${fmt(p.paid_amount_vnd ?? p.amount_vnd)} đ · ${fmt(p.ecoin_amount)} Ecoin</span><small>${esc(fmtDate(p.paid_at || p.created_at))}${p.exception_reason ? ` · ${esc(p.exception_reason)}` : ""}</small></article>`, "Chưa có đơn nạp.")}
      <h3>Nhật ký quà và bù Ecoin</h3>${detailRows(data.ledger, entry => `<article class="players-item"><strong>${esc(entry.title)} · +${fmt(entry.amount)}</strong>
      <span>${fmt(entry.balance_before)} → ${fmt(entry.balance_after)} Ecoin</span><small>Admin #${num(entry.admin_id)} · ${esc(fmtDate(entry.sent_at))}</small></article>`, "Chưa có bản ghi từ công cụ này.")}`;
    if (tab === "support") return `<dl>${info("Khóa tài khoản", u.is_banned && (!u.banned_until || new Date(u.banned_until) > new Date()) ? `${u.ban_reason || "Đã khóa"} · ${u.banned_until ? fmtDate(u.banned_until) : "Vĩnh viễn"}` : "Không có hiệu lực")}
      ${info("Cấm chat", u.muted_until && new Date(u.muted_until) > new Date() ? `${u.mute_reason || "Đang bị cấm"} · ${fmtDate(u.muted_until)}` : "Không có hiệu lực")}</dl>
      <h3>Ticket hỗ trợ</h3>${detailRows(data.tickets, ticket => `<article class="players-item"><strong>${esc(ticket.ticket_code)} · ${esc(ticket.subject)}</strong>
        <small>${esc(ticket.status)} · ${esc(fmtDate(ticket.created_at))}</small><button class="btn btn-secondary btn-sm" type="button" data-player-ui="ticket" data-player-id="${num(ticket.id)}">Mở ticket</button></article>`, "Chưa có ticket.")}
      <h3>Nhật ký quản trị</h3>${detailRows(data.audit, entry => `<article class="players-item"><strong>${esc(entry.action)}</strong><small>${esc(entry.operator || `Admin #${entry.admin_id}`)} · ${esc(fmtDate(entry.created_at))}</small></article>`, "Chưa có thao tác được ghi nhận.")}`;
    return `<dl>${info("Hoạt động", data.room ? `Trong trận #${data.room.id}` : data.is_online ? "Online" : "Offline")}
      ${info("Phiên gần nhất", fmtDate(u.last_seen))}${info("Ngày tham gia", fmtDate(u.created_at))}${info("Email", u.email || "—")}</dl>
      <h3>${esc(data.season.season.name)}</h3><div class="players-season"><img src="${seasonRankIcon(data.season.progress.tier.id)}" alt="">
      <div><strong>${esc(data.season.progress.tier.name)} · ${fmt(data.season.progress.exp)} EXP</strong>
      <progress max="100" value="${num(data.season.progress.percent)}"></progress><small>${data.season.progress.next ? `Còn ${fmt(data.season.progress.remaining)} EXP lên ${esc(data.season.progress.next.name)}` : "Đã đạt cấp cao nhất"}</small></div></div>
      ${data.room ? `<details class="players-item"><summary>Xem phòng #${num(data.room.id)}</summary><p>${esc(stageName(data.room.mode))} · Lượt ${num(data.room.turn)}</p><p>${data.room.players.map(p => esc(p.name) + (p.bot ? " [Bot]" : "")).join(" · ")}</p></details>` : ""}`;
  }

  async function updateProfile(showLoading = true) {
    const drawer = $("playerOps")?.querySelector(".players-drawer");
    if (!drawer || !selected) return;
    const version = ++detailRequest;
    const content = drawer.querySelector("[data-player-detail]");
    if (showLoading) patchHtml(content, empty("Đang tải hồ sơ…"));
    try {
      const data = await request(`/players/${selected}?tab=${tab}`);
      if (version === detailRequest && drawer.isConnected) {
        if (showLoading || !content.querySelector("details[open]")) patchHtml(content, body(data));
      }
    } catch (error) {
      if (version === detailRequest && drawer.isConnected) patchHtml(content, empty(error.message));
    }
  }

  function openProfile(id) {
    const user = ctx.state.cacheUsers.find(item => num(item.id) === id);
    if (!user) return;
    selected = id;
    tab = "overview";
    const root = $("playerOps");
    root.querySelectorAll("[data-player-row]").forEach(tr => tr.classList.toggle("players-selected", num(tr.dataset.playerRow) === id));
    const drawer = root.querySelector(".players-drawer");
    drawer.hidden = false;
    drawer.innerHTML = `<header class="players-profile-head">
        <img src="${avatar(user.active_avatar_id)}" alt="">
        <div class="players-profile-id">
          <h2>${esc(user.name || user.username)}${user.role === "admin" ? ` <span class="players-role-tag">Admin</span>` : ""}</h2>
          <small>#${id} · @${esc(user.username)}</small>
        </div>
        <button class="players-close-btn" type="button" aria-label="Đóng hồ sơ" title="Đóng hồ sơ" data-player-ui="close">×</button>
      </header>
      <div class="players-quick-actions" aria-label="Thao tác nhanh">
        <button class="btn btn-secondary btn-sm" type="button" data-act="edit-user" data-id="${id}">Sửa hồ sơ</button>
        <button class="btn btn-success btn-sm" type="button" data-player-ui="credit" data-player-id="${id}">Bù Ecoin</button>
        <button class="btn ${user.is_banned_active ? "btn-success" : "btn-danger"} btn-sm" type="button" data-act="${user.is_banned_active ? "unban-user" : "ban-user"}" data-id="${id}">${user.is_banned_active ? "Mở khóa" : "Khóa"}</button>
        <button class="btn ${user.is_muted_active ? "btn-success" : "btn-warning"} btn-sm" type="button" data-act="${user.is_muted_active ? "unmute-user" : "mute-user"}" data-id="${id}">${user.is_muted_active ? "Gỡ chat" : "Cấm chat"}</button>
      </div>
      <nav class="players-profile-tabs" aria-label="Nội dung hồ sơ">${Object.entries(tabs).map(([key, label]) =>
        `<button class="players-tab-btn" type="button" data-player-ui="tab" data-tab-key="${key}" aria-pressed="${key === tab}">${esc(label)}</button>`).join("")}</nav>
      <div class="players-profile-content" data-player-detail></div>`;
    drawer.querySelector('[data-player-ui="close"]').focus({ preventScroll: true });
    void updateProfile();
  }

  function addSavedFilter() {
    const active = { ...filter, ...Object.fromEntries(new FormData($("playersFilterForm"))), page: 1 };
    openModal("Lưu bộ lọc người chơi", `<form id="savePlayerFilter"><div class="field"><label for="savedFilterName">Tên bộ lọc</label>
      <input id="savedFilterName" name="name" maxlength="40" required></div><button class="btn btn-primary">Lưu</button></form>`);
    $("savePlayerFilter").onsubmit = event => {
      event.preventDefault();
      const name = $("savedFilterName").value.trim();
      if (!name) return;
      const saved = savedFilters().filter(item => item.name !== name);
      try { localStorage.setItem(storageKey, JSON.stringify([...saved.slice(-14), { name, query: active }])); }
      catch { showToast("Không lưu được bộ lọc trên trình duyệt này.", "error"); return; }
      closeModal();
      updateFilter(active);
    };
  }

  async function showAnalytics() {
    openModal("Hoạt động người chơi", empty("Đang tổng hợp…"), { wide: true });
    const target = $("modalBody");
    const marker = target.firstElementChild;
    try {
      const data = await request("/players/analytics");
      if (!marker.isConnected) return;
      const bars = (items, action, unit = "") => {
        const max = Math.max(1, ...items.map(item => num(item.total)));
        return items.length ? `<div class="players-chart">${items.map(item => `<${action ? "button type=button" : "div"} class="players-bar" ${action ? `data-chart-value="${esc(item.key)}"` : ""}>
          <span>${esc(item.label)}</span><progress max="${unit === "%" ? 100 : max}" value="${num(item.total)}"></progress><b>${fmt(item.total)}${unit}</b></${action ? "button" : "div"}>`).join("")}</div>` : empty("Chưa có dữ liệu.");
      };
      const funnel = [["", "Đăng ký", data.funnel.registered], ["character", "Đã chọn nhân vật", data.funnel.character_count], ["match", "Đã hoàn thành trận đầu", data.funnel.match_count]];
      const maxOnline = Math.max(1, ...data.online.map(item => num(item.total)));
      const firstBucket = num(data.online[0]?.bucket);
      const span = Math.max(15, num(data.online.at(-1)?.bucket) - firstBucket);
      const points = data.online.map(item => ({ x: 14 + (num(item.bucket) - firstBucket) * 292 / span, y: 100 - num(item.total) * 80 / maxOnline, ...item }));
      const onlineLine = points.length ? `<svg class="players-online-chart" viewBox="0 0 320 112" role="img" aria-label="Số người online cao nhất trong mỗi khoảng 15 phút">
        <path d="M14 20H306M14 60H306M14 100H306" fill="none" stroke="#2b4551"/>
        ${points.map((p, i) => i > 0 && num(p.bucket) - num(points[i - 1].bucket) === 15 ? `<line x1="${points[i-1].x}" y1="${points[i-1].y}" x2="${p.x}" y2="${p.y}" stroke="#00d8ff" stroke-width="2"/>` : "").join("")}
        ${points.map(p => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#00d8ff"><title>${esc(fmtDate(num(p.bucket) * 60000))} · ${fmt(p.total)} online</title></circle>`).join("")}</svg>
        <small>Đỉnh ${fmt(Math.max(...data.online.map(item => num(item.total))))} người · mẫu 15 phút</small>` : empty("Chưa có mẫu. Máy chủ ghi nhận từ khi chạy bản mới.");
      target.innerHTML = `<div class="players-charts"><section><h3>Người chơi online · 24 giờ</h3>${onlineLine}</section>
        <section><h3>Đăng ký theo ngày · 14 ngày</h3><div id="playerSignupChart">${bars(data.registrations.map(r => ({ label: r.day, key: r.day, total: r.total })), true)}</div></section>
        <section><h3>Tiến độ nhóm mới · 7 ngày</h3><div id="playerFunnel">${bars(funnel.map(([key, label, total]) => ({ key, label, total })), true)}</div></section>
        <section><h3>Ván đã ghi nhận · 7 ngày</h3>${bars(data.modes.map(r => ({ label: stageName(r.match_mode), total: r.total })))}</section>
        <section><h3>Ván có người đầu hàng theo chế độ</h3>${data.surrenders.length ? bars(data.surrenders.map(r => ({ label: `${stageName(r.match_mode)} (${r.total}/${r.tracked})`, total: Math.round(100 * r.total / r.tracked) })), false, "%") : empty("Tính từ các ván có dữ liệu sau cập nhật.")}</section></div>`;
      $("playerSignupChart").onclick = event => {
        const bar = event.target.closest("[data-chart-value]");
        if (bar) { closeModal(); updateFilter({ ...initial, day: bar.dataset.chartValue }); }
      };
      $("playerFunnel").onclick = event => {
        const bar = event.target.closest("[data-chart-value]");
        if (bar) { closeModal(); updateFilter({ ...initial, scope: "new", stage: bar.dataset.chartValue }); }
      };
    } catch (error) { if (marker.isConnected) target.innerHTML = empty(error.message); }
  }

  async function showRewards(playerId = 0) {
    const user = ctx.state.cacheUsers.find(item => num(item.id) === playerId);
    openModal(playerId ? `Bù Ecoin · #${playerId} ${user?.name || ""}` : "Gửi quà theo nhóm", `<form id="playerRewardForm">
      ${playerId ? "" : `<div class="field"><label for="rewardScope">Nhóm người nhận</label><select id="rewardScope" name="scope">${options({ new: scopes.new, inactive: scopes.inactive, top: scopes.top }, "new")}</select><small class="muted">Tối đa 500 tài khoản người chơi đủ điều kiện mỗi đợt.</small></div>`}
      <div class="field"><label for="rewardTitle">Tiêu đề thư</label><input id="rewardTitle" name="title" maxlength="100" required></div>
      <div class="field"><label for="rewardMessage">${playerId ? "Lý do bù Ecoin" : "Lời nhắn"}</label><textarea id="rewardMessage" name="message" maxlength="500" required></textarea></div>
      <div class="field"><label for="rewardAmount">Ecoin mỗi người</label><input id="rewardAmount" name="amount" type="number" min="1" max="1000000" required></div>
      <button class="btn btn-primary">Xem trước</button></form><div id="playerRewardPreview" aria-live="polite"></div>
      ${playerId ? "" : '<h3>Lịch sử gửi</h3><div id="playerRewardHistory"></div>'}`, { wide: true });
    const form = $("playerRewardForm");
    const previewBox = $("playerRewardPreview");
    form.oninput = () => { previewBox.innerHTML = ""; };
    form.onsubmit = async event => {
      event.preventDefault();
      const input = Object.fromEntries(new FormData(form));
      if (playerId) Object.assign(input, { scope: "single", user_id: playerId });
      const button = form.querySelector('button');
      button.disabled = true;
      previewBox.innerHTML = empty("Đang chốt danh sách xem trước…");
      try {
        const draft = await request("/players/rewards/preview", input);
        if (!form.isConnected || [...new FormData(form)].some(([key, value]) => input[key] !== value)) return;
        previewBox.innerHTML = `<div class="players-reward-preview"><h3>${esc(draft.title)}</h3><p>${esc(draft.message)}</p>
          <strong>${fmt(draft.count)} người · ${fmt(draft.amount)} Ecoin/người · Tổng ${fmt(draft.total)} Ecoin</strong>
          <p>${draft.sample.map(person => `#${num(person.id)} ${esc(person.name || "")}`).join(" · ")}${draft.count > draft.sample.length ? " …" : ""}</p>
          ${playerId ? `<p>Số dư ${fmt(draft.sample[0].ecoin)} → ${fmt(draft.balance_after)} Ecoin</p>` : ""}
          <button type="button" class="btn btn-primary" id="playerRewardSend">Xác nhận gửi</button></div>`;
        $("playerRewardSend").onclick = async ({ currentTarget }) => {
          currentTarget.disabled = true;
          try {
            const result = await request(`/players/rewards/${encodeURIComponent(draft.id)}/send`, {});
            showToast(`Đã ghi nhận quà cho ${fmt(result.count)} người chơi.`);
            if (form.isConnected) closeModal();
            if (ctx.state.currentTab === "users" && $("playerOps")) {
              void displayList().catch(error => showToast(error.message, "error"));
              if (selected && tab === "economy") void updateProfile();
            }
          } catch (error) {
            showToast(error.message, "error");
            currentTarget.disabled = false;
          }
        };
      } catch (error) { if (form.isConnected) previewBox.innerHTML = empty(error.message); }
      finally { button.disabled = false; }
    };
    const history = $("playerRewardHistory");
    if (!history) return;
    try {
      const result = await request("/players/rewards");
      if (history.isConnected) history.innerHTML = detailRows(result.history, item => `<details class="players-item" data-reward-batch="${esc(item.id)}">
        <summary><strong>${esc(item.title)}</strong><small>${fmt(item.recipients)} người · ${fmt(item.amount)} Ecoin/người · ${esc(fmtDate(item.sent_at))} · Admin #${num(item.admin_id)}</small></summary><div data-reward-recipients></div></details>`, "Chưa có đợt gửi.");
      history.querySelectorAll("[data-reward-batch]").forEach(batch => batch.addEventListener("toggle", async () => {
        if (!batch.open || batch.dataset.loaded) return;
        const target = batch.querySelector("[data-reward-recipients]");
        batch.dataset.loaded = "pending";
        target.innerHTML = empty("Đang tải người nhận…");
        try {
          const result = await request(`/players/rewards/${encodeURIComponent(batch.dataset.rewardBatch)}`);
          target.innerHTML = detailRows(result.recipients, recipient => `<div class="players-item"><strong>#${num(recipient.user_id)} ${esc(recipient.name || recipient.username || "")}</strong>
            <small>${fmt(recipient.balance_before)} → ${fmt(recipient.balance_after)} Ecoin · ${recipient.read_at ? `Đã đọc ${esc(fmtDate(recipient.read_at))}` : "Chưa đọc"}</small></div>`, "Không có người nhận.");
          batch.dataset.loaded = "yes";
        } catch (error) { delete batch.dataset.loaded; target.innerHTML = empty(error.message); }
      }));
    } catch (error) { if (history.isConnected) history.innerHTML = empty(error.message); }
  }

  function manageSavedFilters() {
    const saved = savedFilters();
    if (!saved.length) return;
    openModal("Quản lý bộ lọc đã lưu", `<div class="players-activity" id="savedFiltersList">${saved.map((item, i) => `
      <div class="players-item players-saved-row">
        <div><strong>${esc(item.name)}</strong><small>${esc([item.query?.search, scopes[item.query?.scope] || "Tất cả", item.query?.vip && `VIP ${item.query.vip}`, item.query?.rank].filter(Boolean).join(" · "))}</small></div>
        <button class="btn btn-danger btn-sm" type="button" data-del-filter="${i}">Xóa</button>
      </div>`).join("")}</div>`);
    $("savedFiltersList").onclick = e => {
      const btn = e.target.closest("[data-del-filter]");
      if (!btn) return;
      const idx = Number(btn.dataset.delFilter);
      const next = savedFilters().filter((_, i) => i !== idx);
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
      closeModal();
      $("playersFilters").innerHTML = filterMarkup();
      showToast("Đã xóa bộ lọc đã lưu.");
    };
  }

  function handleClick(event) {
    const button = event.target.closest("[data-player-ui]");
    if (!button) {
      if (event.target.closest(".players-actions button")) {
        event.target.closest("details").open = false;
        return;
      }
      if (!event.target.closest(".players-actions") && !event.target.closest("button, a, summary")) {
        const tr = event.target.closest("[data-player-row]");
        if (tr) openProfile(num(tr.dataset.playerRow));
      }
      return;
    }
    const id = num(button.dataset.playerId);
    switch (button.dataset.playerUi) {
      case "profile": openProfile(id); break;
      case "close":
        selected = null;
        detailRequest++;
        button.closest(".players-drawer").hidden = true;
        $("playerOps").querySelector(".players-selected")?.classList.remove("players-selected");
        break;
      case "tab":
        tab = button.dataset.tabKey;
        button.parentElement.querySelectorAll("button").forEach(item => item.setAttribute("aria-pressed", item === button));
        void updateProfile();
        break;
      case "scope": updateFilter({ scope: button.dataset.scope, day: "", stage: "" }); break;
      case "page": updateFilter({ page: num(button.dataset.page) }); break;
      case "reset": updateFilter(initial); break;
      case "clear-drill": updateFilter({ day: "", stage: "" }); break;
      case "save": addSavedFilter(); break;
      case "manage-saved": manageSavedFilters(); break;
      case "analytics": void showAnalytics(); break;
      case "rewards": void showRewards(); break;
      case "credit": button.closest("details")?.removeAttribute("open"); void showRewards(id); break;
      case "ticket": void ctx.openSupportTicketModal(id).catch(error => showToast(error.message, "error")); break;
    }
  }

  return displayList;
}
