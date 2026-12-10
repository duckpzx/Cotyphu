// =============================================================================
// src/admin/modules/overviewUsers.module.js — Overview, Users & Rooms
// =============================================================================
export function createOverviewUsersModule(ctx) {
  const { $, esc, fmtMoney, fmtDate, showToast, api, openModal, closeModal, setTabHtml } = ctx;
  const loadTab = (...a) => ctx.loadTab(...a);
  const renderAuditTableHtml = (...a) => ctx.renderAuditTableHtml(...a);
  const fmtVnd = (...a) => ctx.fmtVnd(...a);

// ═══════════════════════════════════════════════════════════════
//  1. OVERVIEW
// ═══════════════════════════════════════════════════════════════
async function renderOverview() {
  const [res, annRes] = await Promise.all([
    api("/overview"),
    api("/world-announcement").catch(() => ({ message: "" })),
  ]);
  const s = res.stats || {};
  const logs = res.recent_logs || [];
  const worldAnnMsg = annRes?.message || "";
  const onlinePct = s.total_users > 0 ? Math.min(100, Math.round((s.online_users / s.total_users) * 100)) : 0;

  setTabHtml(`
    <div class="kpi-grid">
      <div class="kpi-card" data-jump-tab="users" style="cursor:pointer" title="Xem quản lý người chơi">
        <div class="kpi-label">TỔNG NGƯỜI CHƠI</div>
        <div class="kpi-value">${fmtMoney(s.total_users)}</div>
        <div class="kpi-sub">admin: <span class="cyan-val">${s.total_admins || 0}</span></div>
      </div>
      <div class="kpi-card" data-jump-tab="rooms" style="cursor:pointer" title="Xem phòng đấu">
        <div class="kpi-label">ĐANG ONLINE</div>
        <div class="kpi-value accent-green">${s.online_users || 0}</div>
        <div class="kpi-sub">socket kết nối (${onlinePct}%)</div>
        <div class="kpi-bar-track"><div class="kpi-bar-fill" style="width:${onlinePct}%"></div></div>
      </div>
      <div class="kpi-card" data-jump-tab="rooms" style="cursor:pointer" title="Xem phòng đấu">
        <div class="kpi-label">TRẬN ĐANG ĐẤU / ĐÃ LƯU</div>
        <div class="kpi-value cyan-val">${s.active_matches || 0} <span class="muted">/</span> ${fmtMoney(s.total_matches || 0)}</div>
        <div class="kpi-sub">bot ai tiếp quản: <span class="amber-val">${s.active_bots || 0}</span></div>
      </div>
      <div class="kpi-card" data-jump-tab="payments" style="cursor:pointer" title="Xem quản lý nạp tiền & doanh thu">
        <div class="kpi-label">DOANH THU NẠP TIỀN</div>
        <div class="kpi-value accent-green" style="font-size:22px">${fmtVnd(s.total_revenue_vnd || 0)}</div>
        <div class="kpi-sub">hôm nay: <span class="cyan-val">${fmtVnd(s.today_revenue_vnd || 0)}</span> • ${s.paid_orders || 0} đơn</div>
      </div>
      <div class="kpi-card" data-jump-tab="security" style="cursor:pointer" title="Xem an ninh & ban/mute">
        <div class="kpi-label">BAN / MUTE</div>
        <div class="kpi-value red-val">${s.banned_users || 0} <span class="muted">/</span> <span class="amber-val">${s.muted_users || 0}</span></div>
        <div class="kpi-sub">đang khóa / cấm chat</div>
      </div>

      <div class="kpi-card" data-jump-tab="characters" style="cursor:pointer" title="Xem nhân vật & trang phục">
        <div class="kpi-label">NHÂN VẬT / TRANG PHỤC</div>
        <div class="kpi-value">${s.total_characters || 0} <span class="muted">/</span> <span class="cyan-val">${s.total_skins || 0}</span></div>
        <div class="kpi-sub">nhân vật &amp; skin ngoại trang</div>
      </div>
      <div class="kpi-card" data-jump-tab="sprites" data-jump-sub="maps" style="cursor:pointer" title="Xem bản đồ & sảnh chờ">
        <div class="kpi-label">BẢN ĐỒ / SẢNH CHỜ</div>
        <div class="kpi-value">${s.total_maps || 0} <span class="muted">/</span> <span class="cyan-val">${s.total_lobbies || 0}</span></div>
        <div class="kpi-sub">giao diện BXH &amp; Lab: <span class="ok-txt">${s.total_scenes || 0}</span></div>
      </div>
      <div class="kpi-card" data-jump-tab="sprites" style="cursor:pointer" title="Kho ảnh đại diện & biểu cảm">
        <div class="kpi-label">AVATAR / EMOJI</div>
        <div class="kpi-value">${s.total_avatars || 0} <span class="muted">/</span> <span class="cyan-val">${s.total_emojis || 0}</span></div>
        <div class="kpi-sub">khung đại diện &amp; biểu cảm chat</div>
      </div>
      <div class="kpi-card" data-jump-tab="tarots" style="cursor:pointer" title="Xem thẻ Tarot & câu hỏi Quiz">
        <div class="kpi-label">TAROT / CÂU HỎI QUIZ</div>
        <div class="kpi-value">${s.total_tarots || 0} <span class="muted">/</span> <span class="cyan-val">${s.total_questions || 0}</span></div>
        <div class="kpi-sub">thẻ bài &amp; ngân hàng ô 18</div>
      </div>
      <div class="kpi-card" data-jump-tab="sprites" data-jump-sub="audio" style="cursor:pointer" title="Xem cấu hình âm thanh & NPC">
        <div class="kpi-label">ÂM THANH / NPC</div>
        <div class="kpi-value">${s.total_audio_tracks || 19} <span class="muted">/</span> <span class="cyan-val">${s.total_npcs || 0}</span></div>
        <div class="kpi-sub">tùy chỉnh: <span class="ok-txt">${s.custom_audio_tracks || 0}</span> • NPC &amp; Rương</div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-head" style="flex-wrap:wrap;gap:8px">
        <h3>[ THÔNG BÁO CHẠY CHỮ GRADIENT — CHAT THẾ GIỚI ]</h3>
        <span class="muted">phát real-time tới tất cả người chơi đang online</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <input id="ovWorldAnnInput" class="input-sm" style="flex:1;min-width:260px" maxlength="360" placeholder="Nhập thông báo sự kiện / bảo trì / chúc mừng..." value="${esc(worldAnnMsg)}" />
        <button type="button" id="ovWorldAnnSendBtn" class="btn btn-primary btn-sm">PHÁT NGAY</button>
        <button type="button" id="ovWorldAnnResetBtn" class="btn btn-ghost btn-sm">↩ MẶC ĐỊNH</button>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ LIVE AUDIT TAIL ]</h3>
        <span class="muted">$ tail -n 15 admin_audit_logs</span>
      </div>
      ${renderAuditTableHtml(logs)}
    </div>
  `);

  $("ovWorldAnnSendBtn")?.addEventListener("click", async () => {
    const msg = ($("ovWorldAnnInput")?.value || "").trim();
    const r = await api("/world-announcement", { method: "PUT", body: JSON.stringify({ message: msg }) });
    if (r?.success) showToast("Đã phát thông báo chạy chữ lên Chat Thế Giới!");
    else showToast(r?.message || "Lỗi phát thông báo", "error");
  });
  $("ovWorldAnnResetBtn")?.addEventListener("click", async () => {
    const r = await api("/world-announcement", { method: "PUT", body: JSON.stringify({ message: "" }) });
    if (r?.success) {
      if ($("ovWorldAnnInput")) $("ovWorldAnnInput").value = r.message || "";
      showToast("Đã khôi phục dòng chào mừng mặc định!");
    }
  });

  document.querySelectorAll("[data-jump-tab]").forEach(card => {
    card.addEventListener("click", () => {
      const targetTab = card.dataset.jumpTab;
      const targetSub = card.dataset.jumpSub;
      if (targetTab === "sprites" && targetSub) ctx.state.studioSubTab = targetSub;
      if (targetTab) loadTab(targetTab);
    });
  });
}

// ═══════════════════════════════════════════════════════════════
//  2. USERS & BAN / MUTE
// ═══════════════════════════════════════════════════════════════
async function renderUsers(search = "", status = "all") {
  const qs = new URLSearchParams({ search, status, limit: 80 }).toString();
  const res = await api(`/users?${qs}`);
  ctx.state.cacheUsers = res.users || [];

  setTabHtml(`
    <div class="panel">
      <div class="panel-head">
        <div class="toolbar">
          <input id="userSearchInput" type="text" placeholder="tìm ID, username, tên, email..." value="${esc(search)}" />
          <select id="userStatusSelect">
            <option value="all" ${status === "all" ? "selected" : ""}>Tất cả trạng thái</option>
            <option value="banned" ${status === "banned" ? "selected" : ""}>Đang bị khóa (Ban)</option>
            <option value="muted" ${status === "muted" ? "selected" : ""}>Đang cấm chat (Mute)</option>
            <option value="admin" ${status === "admin" ? "selected" : ""}>Quản trị viên (Admin)</option>
          </select>
          <button id="userFilterBtn" class="btn btn-primary btn-sm">LỌC</button>
        </div>
        <div class="muted">${res.total || ctx.state.cacheUsers.length} entries</div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>NGƯỜI CHƠI</th>
              <th>ECOIN</th>
              <th>CẤP VIP / TÍCH NẠP</th>
              <th>VAI TRÒ</th>
              <th>TRẠNG THÁI</th>
              <th>HÀNH ĐỘNG</th>
            </tr>
          </thead>
          <tbody>
            ${ctx.state.cacheUsers.length === 0 ? `<tr><td colspan="7" class="empty-state">Không tìm thấy người chơi</td></tr>` : ctx.state.cacheUsers.map(u => `
              <tr>
                <td class="cyan-val">#${u.id}</td>
                <td>
                  <div><strong>${esc(u.name || u.username)}</strong> <span class="muted">@${esc(u.username)}</span></div>
                  <div class="muted">${esc(u.email || "")}</div>
                </td>
                <td class="cyan-val"><strong>${fmtMoney(u.ecoin)}</strong></td>
                <td>
                  <div>${u.vip_tier ? `<span class="badge badge-admin">[${esc(u.vip_tier)}]</span>` : `<span class="muted">Chưa có</span>`}</div>
                  <div class="muted">${Number(u.total_topup_vnd || 0).toLocaleString("vi-VN")}đ</div>
                </td>
                <td>${u.role === "admin" ? `<span class="badge badge-admin">[ADMIN]</span>` : `<span class="badge badge-offline">[USER]</span>`}</td>
                <td>
                  ${u.is_online ? `<span class="badge badge-online">[ONLINE]</span>` : `<span class="badge badge-offline">[OFFLINE]</span>`}
                  ${u.is_banned_active ? `<span class="badge badge-ban" title="${esc(u.ban_reason)}">[BAN${u.banned_until ? "" : ":PERM"}]</span>` : ""}
                  ${u.is_muted_active ? `<span class="badge badge-mute" title="${esc(u.mute_reason)}">[MUTE]</span>` : ""}
                </td>
                <td class="actions-cell">
                  <button class="btn btn-secondary btn-sm" data-act="edit-user" data-id="${u.id}">Sửa</button>
                  ${u.is_banned_active
                    ? `<button class="btn btn-success btn-sm" data-act="unban-user" data-id="${u.id}">Mở khóa</button>`
                    : `<button class="btn btn-danger btn-sm" data-act="ban-user" data-id="${u.id}">Khóa</button>`}
                  ${u.is_muted_active
                    ? `<button class="btn btn-success btn-sm" data-act="unmute-user" data-id="${u.id}">Gỡ mute</button>`
                    : `<button class="btn btn-warning btn-sm" data-act="mute-user" data-id="${u.id}">Cấm chat</button>`}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);

  $("userFilterBtn").onclick = () => renderUsers($("userSearchInput").value, $("userStatusSelect").value);
  $("userSearchInput").onkeydown = (e) => { if (e.key === "Enter") $("userFilterBtn").click(); };
}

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
      ecoin: Number(fd.get("ecoin")),
      role: fd.get("role"),
      total_topup_vnd: topupVal,
    };
    if (vipVal !== "") payload.vip_tier = vipVal;
    const res = await api(`/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    renderUsers($("userSearchInput")?.value || "", $("userStatusSelect")?.value || "all");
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
    renderUsers($("userSearchInput")?.value || "", $("userStatusSelect")?.value || "all");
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
    renderUsers($("userSearchInput")?.value || "", $("userStatusSelect")?.value || "all");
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
    renderUsers,
    openEditUserModal,
    openBanUserModal,
    openMuteUserModal,
    renderRooms,
  };
}
