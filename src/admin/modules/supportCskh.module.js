// =============================================================================
// src/admin/modules/supportCskh.module.js — Trung Tâm Hỗ Trợ Người Chơi (CSKH / AI / SLA)
// =============================================================================
export function createSupportCskhModule(ctx) {
  const { $, esc, fmtMoney, fmtDate, showToast, api, openModal, closeModal, setTabHtml } = ctx;
  const loadTab = (...a) => ctx.loadTab(...a);

// ═══════════════════════════════════════════════════════════════
//  13. TRUNG TÂM HỖ TRỢ NGƯỜI CHƠI (CSKH — AI / KB / SLA / COPILOT / ANALYTICS)
// ═══════════════════════════════════════════════════════════════
// "queue" | "kb" | "sla" | "analytics"
let _cachedSupportMacros = [];

function supportSubTabsHtml() {
  const tabs = [
    { key: "queue",     label: "01. Hàng đợi Ticket & Xử lý 1-Click" },
    { key: "kb",        label: "02. Kho Tri Thức AI & Mẫu Phản Hồi (Macros)" },
    { key: "sla",       label: "03. Luật SLA & Tự động Phân loại" },
    { key: "analytics", label: "04. Phân Tích AI & Chất Lượng CSKH" },
  ];
  return `
    <div class="subtab-bar" style="margin-bottom:14px;">
      ${tabs.map(t => `
        <button class="btn ${ctx.state.supportSubTab === t.key ? "btn-primary" : "btn-secondary"} btn-sm" data-sup-sub="${t.key}">
          ${t.label}
        </button>
      `).join("")}
    </div>
  `;
}

function bindSupportSubTabs(statusFilter, categoryFilter, searchQuery) {
  document.querySelectorAll("[data-sup-sub]").forEach(btn => {
    btn.addEventListener("click", () => {
      ctx.state.supportSubTab = btn.dataset.supSub;
      renderSupport(statusFilter, categoryFilter, searchQuery);
    });
  });
}

function fmtSlaBadge(ticket) {
  if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
    return `<span class="badge ok">HOÀN TẤT</span>`;
  }
  const dueMs = new Date(ticket.sla_due_at).getTime();
  if (!Number.isFinite(dueMs)) return `<span class="badge">—</span>`;
  const diffMin = Math.round((dueMs - Date.now()) / 60000);
  if (diffMin < 0) return `<span class="badge danger">QUÁ HẠN ${Math.abs(diffMin)}p</span>`;
  if (diffMin <= 10) return `<span class="badge warn">CÒN ${diffMin}p</span>`;
  return `<span class="badge info">CÒN ${diffMin}p</span>`;
}

async function renderSupport(statusFilter = "all", categoryFilter = "all", searchQuery = "") {
  if (ctx.state.supportSubTab === "kb") return renderSupportKnowledgeBase(statusFilter, categoryFilter, searchQuery);
  if (ctx.state.supportSubTab === "sla") return renderSupportSlaRules(statusFilter, categoryFilter, searchQuery);

  const qs = new URLSearchParams({ status: statusFilter, category: categoryFilter, search: searchQuery });
  const res = await api(`/support/summary?${qs.toString()}`);
  const s = res.stats || {};
  const tickets = res.tickets || [];
  const analytics = res.analytics || { top_intents: [], csat_distribution: [] };
  _cachedSupportMacros = res.macros || [];

  if (ctx.state.supportSubTab === "analytics") {
    return renderSupportAnalytics(s, analytics, statusFilter, categoryFilter, searchQuery);
  }

  const prioBadge = (p) => {
    if (p === "HIGH") return `<span class="badge danger">HIGH</span>`;
    if (p === "MEDIUM") return `<span class="badge warn">MEDIUM</span>`;
    return `<span class="badge info">LOW</span>`;
  };
  const statusBadge = (st) => {
    if (st === "OPEN") return `<span class="badge warn">OPEN</span>`;
    if (st === "IN_PROGRESS") return `<span class="badge info">IN_PROGRESS</span>`;
    if (st === "RESOLVED") return `<span class="badge ok">RESOLVED</span>`;
    return `<span class="badge">CLOSED</span>`;
  };

  setTabHtml(`
    ${supportSubTabsHtml()}

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">AI DEFLECTION RATE (TIER 0)</div>
        <div class="kpi-value accent-green">${s.deflection_rate || 0}%</div>
        <div class="kpi-sub">AI tự giải quyết: <span class="cyan-val">${s.ai_resolved || 0}/${s.total_ai_queries || 0}</span> lượt hỏi</div>
        <div class="kpi-bar-track"><div class="kpi-bar-fill" style="width:${Math.min(100, s.deflection_rate || 0)}%"></div></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">TỶ LỆ ĐẠT CAM KẾT SLA</div>
        <div class="kpi-value cyan-val">${s.sla_compliance ?? 100}%</div>
        <div class="kpi-sub">đang mở: <b>${s.active_tickets || 0}</b> • quá hạn: <b class="${s.sla_breached > 0 ? "danger-txt" : ""}">${s.sla_breached || 0}</b></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">ĐIỂM HÀI LÒNG CSAT</div>
        <div class="kpi-value" style="color:#f5c542">${s.avg_csat ? `${s.avg_csat} ★` : "—"}</div>
        <div class="kpi-sub">trên ${s.csat_count || 0} lượt đánh giá (thang 5.0)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">MTTR (PHẢN HỒI ĐẦU TB)</div>
        <div class="kpi-value">${s.avg_mttr_min || 0} <span style="font-size:15px">phút</span></div>
        <div class="kpi-sub">tổng ${s.total_tickets || 0} phiếu • đã xong ${s.resolved_tickets || 0}</div>
      </div>
    </div>

    <div class="hud-box panel-pad" style="margin-top:14px;">
      <div class="toolbar">
        <select id="supStatusSelect" class="input-sm">
          <option value="all" ${statusFilter === "all" ? "selected" : ""}>Tất cả trạng thái</option>
          <option value="OPEN" ${statusFilter === "OPEN" ? "selected" : ""}>OPEN (Mới)</option>
          <option value="IN_PROGRESS" ${statusFilter === "IN_PROGRESS" ? "selected" : ""}>IN_PROGRESS (Đang xử lý)</option>
          <option value="RESOLVED" ${statusFilter === "RESOLVED" ? "selected" : ""}>RESOLVED (Đã giải quyết)</option>
          <option value="CLOSED" ${statusFilter === "CLOSED" ? "selected" : ""}>CLOSED (Đã đóng)</option>
        </select>
        <select id="supCatSelect" class="input-sm">
          <option value="all" ${categoryFilter === "all" ? "selected" : ""}>Tất cả phân loại</option>
          <option value="PAYMENT" ${categoryFilter === "PAYMENT" ? "selected" : ""}>PAYMENT (Nạp tiền)</option>
          <option value="ACCOUNT" ${categoryFilter === "ACCOUNT" ? "selected" : ""}>ACCOUNT (Tài khoản)</option>
          <option value="BUG" ${categoryFilter === "BUG" ? "selected" : ""}>BUG (Lỗi kỹ thuật)</option>
          <option value="REPORT" ${categoryFilter === "REPORT" ? "selected" : ""}>REPORT (Tố cáo)</option>
          <option value="OTHER" ${categoryFilter === "OTHER" ? "selected" : ""}>OTHER (Khác)</option>
        </select>
        <input id="supSearchInput" class="input-sm" style="min-width:220px" placeholder="Tìm mã SUP-..., tiêu đề, người chơi..." value="${esc(searchQuery)}" />
        <button id="supFilterBtn" class="btn btn-primary btn-sm">LỌC</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>MÃ PHIẾU</th>
              <th>NGƯỜI CHƠI</th>
              <th>PHÂN LOẠI / TIÊU ĐỀ</th>
              <th>ƯU TIÊN</th>
              <th>SLA</th>
              <th>TRẠNG THÁI</th>
              <th>CSAT</th>
              <th>TẠO LÚC</th>
              <th>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            ${tickets.length ? tickets.map(t => `
              <tr>
                <td><b class="cyan-val">${esc(t.ticket_code)}</b><div class="muted" style="font-size:11px">${t.msg_count || 0} tin nhắn</div></td>
                <td><b>${esc(t.user_name || t.username || ("UID #" + t.user_id))}</b><div class="muted" style="font-size:11px">@${esc(t.username || "—")}</div></td>
                <td style="max-width:260px">
                  <span class="badge">${esc(t.category)}</span>
                  <div style="margin-top:3px;font-weight:600">${esc(t.subject)}</div>
                </td>
                <td>${prioBadge(t.priority)}</td>
                <td>${fmtSlaBadge(t)}</td>
                <td>${statusBadge(t.status)}</td>
                <td>${t.csat_rating ? `<span style="color:#f5c542">${"★".repeat(t.csat_rating)}</span>` : `<span class="muted">—</span>`}</td>
                <td style="font-size:12px">${fmtDate(t.created_at)}</td>
                <td>
                  <button class="btn btn-primary btn-sm sup-open-btn" data-id="${t.id}">XỬ LÝ</button>
                </td>
              </tr>
            `).join("") : `<tr><td colspan="9" class="empty-state">&gt; chưa có phiếu hỗ trợ nào phù hợp bộ lọc.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `);

  bindSupportSubTabs(statusFilter, categoryFilter, searchQuery);
  const reload = () => renderSupport(
    $("supStatusSelect")?.value || "all",
    $("supCatSelect")?.value || "all",
    $("supSearchInput")?.value || ""
  );
  $("supFilterBtn")?.addEventListener("click", reload);
  $("supStatusSelect")?.addEventListener("change", reload);
  $("supCatSelect")?.addEventListener("change", reload);
  $("supSearchInput")?.addEventListener("keydown", (e) => { if (e.key === "Enter") reload(); });
  document.querySelectorAll(".sup-open-btn").forEach(btn => {
    btn.addEventListener("click", () => openSupportTicketModal(Number(btn.dataset.id)));
  });
}

// ── SUB-TAB 02: KHO TRI THỨC AI (KNOWLEDGE BASE) & MẪU PHẢN HỒI NHANH (MACROS) ──
async function renderSupportKnowledgeBase(statusFilter, categoryFilter, searchQuery) {
  const [kbRes, macRes] = await Promise.all([api("/support/kb"), api("/support/macros")]);
  const articles = kbRes.articles || [];
  const macros = macRes.macros || [];
  _cachedSupportMacros = macros;

  setTabHtml(`
    ${supportSubTabsHtml()}

    <div class="panel" style="margin-bottom:14px;">
      <div class="panel-head" style="flex-wrap:wrap;gap:8px;">
        <h3>[ KHO TRI THỨC AI TIER 0 (ADMIN DẠY TRỢ LÝ AI KHÔNG CẦN SỬA CODE) ]</h3>
        <button id="supAddKbBtn" class="btn btn-primary btn-sm">+ DẠY TRI THỨC MỚI CHO AI</button>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:10px;">
        Khi người chơi hỏi trong game, Trợ lý AI tự động đối khớp từ khóa tại đây và trả lời tức thì (ghi nhận lượt dùng <code>hit_count</code> để đo hiệu quả).
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>TIÊU ĐỀ / DANH MỤC</th>
              <th>TỪ KHÓA KÍCH HOẠT</th>
              <th>CÂU TRẢ LỜI CỦA AI</th>
              <th>LƯỢT DÙNG</th>
              <th>TRẠNG THÁI</th>
              <th>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            ${articles.map(a => `
              <tr>
                <td><b>${esc(a.title)}</b><div><span class="badge">${esc(a.category)}</span></div></td>
                <td style="max-width:190px;font-size:12px;color:var(--cyan)">${esc(a.keywords)}</td>
                <td style="max-width:300px;font-size:12px">${esc(a.answer.slice(0, 140))}${a.answer.length > 140 ? "…" : ""}</td>
                <td><b class="accent-green">${a.hit_count || 0}</b></td>
                <td>${a.is_active ? `<span class="badge ok">BẬT</span>` : `<span class="badge">TẮT</span>`}</td>
                <td class="actions-cell">
                  <button class="btn btn-ghost btn-sm kb-edit-btn" data-id="${a.id}">SỬA</button>
                  <button class="btn btn-danger btn-sm kb-del-btn" data-id="${a.id}">XÓA</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head" style="flex-wrap:wrap;gap:8px;">
        <h3>[ MẪU PHẢN HỒI NHANH (MACROS) CHO NHÂN VIÊN CSKH ]</h3>
        <button id="supAddMacroBtn" class="btn btn-primary btn-sm">+ THÊM MẪU PHẢN HỒI</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>TÊN MẪU</th>
              <th>PHÂN LOẠI</th>
              <th>NỘI DUNG CHÈN 1-CLICK</th>
              <th>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            ${macros.map(m => `
              <tr>
                <td><b>${esc(m.title)}</b></td>
                <td><span class="badge">${esc(m.category)}</span></td>
                <td style="font-size:12px">${esc(m.content)}</td>
                <td class="actions-cell">
                  <button class="btn btn-ghost btn-sm mac-edit-btn" data-id="${m.id}">SỬA</button>
                  <button class="btn btn-danger btn-sm mac-del-btn" data-id="${m.id}">XÓA</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);

  bindSupportSubTabs(statusFilter, categoryFilter, searchQuery);

  const openKbForm = (art = null) => {
    openModal(art ? "SỬA TRI THỨC AI" : "DẠY TRI THỨC MỚI CHO TRỢ LÝ AI", `
      <form id="kbForm">
        <div class="form-grid-2">
          <div class="field"><label>TIÊU ĐỀ BÀI TRI THỨC</label><input id="kbTitle" value="${esc(art?.title || "")}" required /></div>
          <div class="field"><label>DANH MỤC</label>
            <select id="kbCat">
              ${["GENERAL", "PAYMENT", "GAMEPLAY", "ACCOUNT", "TECH"].map(c => `<option value="${c}" ${art?.category === c ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field"><label>TỪ KHÓA KÍCH HOẠT (cách nhau bằng dấu phẩy, không cần dấu)</label>
          <input id="kbKeywords" value="${esc(art?.keywords || "")}" placeholder="VD: tinh cau, cap 2, lv2, xay nha" required />
        </div>
        <div class="field"><label>NỘI DUNG AI SẼ TRẢ LỜI NGƯỜI CHƠI</label>
          <textarea id="kbAnswer" rows="4" required>${esc(art?.answer || "")}</textarea>
        </div>
        <div style="display:flex;gap:16px;margin-bottom:12px;font-size:12.5px;">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input id="kbActive" type="checkbox" style="width:auto" ${art ? (art.is_active ? "checked" : "") : "checked"} /> Kích hoạt bài tri thức này</label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input id="kbEsc" type="checkbox" style="width:auto" ${art?.escalate_allowed ? "checked" : ""} /> Hiện thêm nút chuyển phiếu Admin</label>
        </div>
        <button type="submit" class="btn btn-primary btn-block">LƯU VÀO KHO TRI THỨC AI</button>
      </form>
    `);
    $("kbForm").onsubmit = async (e) => {
      e.preventDefault();
      const r = await api("/support/kb", {
        method: "POST",
        body: JSON.stringify({
          id: art?.id || null,
          title: $("kbTitle").value,
          category: $("kbCat").value,
          keywords: $("kbKeywords").value,
          answer: $("kbAnswer").value,
          is_active: $("kbActive").checked ? 1 : 0,
          escalate_allowed: $("kbEsc").checked ? 1 : 0,
        }),
      });
      if (r.success) {
        showToast("Đã cập nhật Kho Tri Thức AI! Trợ lý trong game đã áp dụng ngay.");
        closeModal();
        renderSupportKnowledgeBase(statusFilter, categoryFilter, searchQuery);
      } else showToast(r.message || "Lỗi lưu", "error");
    };
  };

  const openMacroForm = (mac = null) => {
    openModal(mac ? "SỬA MẪU PHẢN HỒI NHANH" : "THÊM MẪU PHẢN HỒI NHANH (MACRO)", `
      <form id="macForm">
        <div class="form-grid-2">
          <div class="field"><label>TÊN MẪU</label><input id="macTitle" value="${esc(mac?.title || "")}" required /></div>
          <div class="field"><label>PHÂN LOẠI</label>
            <select id="macCat">
              ${["PAYMENT", "ACCOUNT", "BUG", "REPORT", "GENERAL"].map(c => `<option value="${c}" ${mac?.category === c ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field"><label>NỘI DUNG MẪU</label><textarea id="macContent" rows="4" required>${esc(mac?.content || "")}</textarea></div>
        <button type="submit" class="btn btn-primary btn-block">LƯU MẪU PHẢN HỒI</button>
      </form>
    `);
    $("macForm").onsubmit = async (e) => {
      e.preventDefault();
      const r = await api("/support/macros", {
        method: "POST",
        body: JSON.stringify({ id: mac?.id || null, title: $("macTitle").value, category: $("macCat").value, content: $("macContent").value }),
      });
      if (r.success) {
        showToast("Đã lưu mẫu phản hồi nhanh!");
        closeModal();
        renderSupportKnowledgeBase(statusFilter, categoryFilter, searchQuery);
      } else showToast(r.message || "Lỗi lưu", "error");
    };
  };

  $("supAddKbBtn")?.addEventListener("click", () => openKbForm(null));
  document.querySelectorAll(".kb-edit-btn").forEach(b => b.addEventListener("click", () => openKbForm(articles.find(x => x.id === Number(b.dataset.id)))));
  document.querySelectorAll(".kb-del-btn").forEach(b => b.addEventListener("click", async () => {
    if (!confirm("Xóa bài tri thức AI này?")) return;
    await api(`/support/kb/${b.dataset.id}`, { method: "DELETE" });
    showToast("Đã xóa bài tri thức AI!");
    renderSupportKnowledgeBase(statusFilter, categoryFilter, searchQuery);
  }));

  $("supAddMacroBtn")?.addEventListener("click", () => openMacroForm(null));
  document.querySelectorAll(".mac-edit-btn").forEach(b => b.addEventListener("click", () => openMacroForm(macros.find(x => x.id === Number(b.dataset.id)))));
  document.querySelectorAll(".mac-del-btn").forEach(b => b.addEventListener("click", async () => {
    if (!confirm("Xóa mẫu phản hồi nhanh này?")) return;
    await api(`/support/macros/${b.dataset.id}`, { method: "DELETE" });
    showToast("Đã xóa mẫu phản hồi!");
    renderSupportKnowledgeBase(statusFilter, categoryFilter, searchQuery);
  }));
}

// ── SUB-TAB 03: CẤU HÌNH LUẬT SLA & TỰ ĐỘNG PHÂN LOẠI (AUTO-TRIAGE) ──
async function renderSupportSlaRules(statusFilter, categoryFilter, searchQuery) {
  const res = await api("/support/sla-rules");
  const rules = res.rules || [];

  setTabHtml(`
    ${supportSubTabsHtml()}

    <div class="panel">
      <div class="panel-head" style="flex-wrap:wrap;gap:8px;">
        <h3>[ CẤU HÌNH LUẬT SLA &amp; TỰ ĐỘNG ĐỊNH TUYẾN ƯU TIÊN (AUTO-TRIAGE) ]</h3>
        <button id="saveSlaRulesBtn" class="btn btn-primary btn-sm">LƯU CẤU HÌNH SLA</button>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:12px;">
        Khi người chơi tạo phiếu mới, hệ thống tự động gán Mức Ưu Tiên, đếm ngược thời hạn SLA (phút) và gửi Tin nhắn xác nhận tự động theo bảng dưới đây.
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>MÃ LOẠI</th>
              <th>TÊN HIỂN THỊ</th>
              <th>MỨC ƯU TIÊN</th>
              <th>CAM KẾT SLA (PHÚT)</th>
              <th>TIN NHẮN XÁC NHẬN TỰ ĐỘNG</th>
            </tr>
          </thead>
          <tbody id="slaRulesBody">
            ${rules.map(r => `
              <tr data-cat="${esc(r.category)}">
                <td><b class="cyan-val">${esc(r.category)}</b></td>
                <td><input class="input-sm sla-label" value="${esc(r.label)}" style="width:170px" /></td>
                <td>
                  <select class="input-sm sla-prio">
                    <option value="HIGH" ${r.priority === "HIGH" ? "selected" : ""}>HIGH (Khẩn cấp)</option>
                    <option value="MEDIUM" ${r.priority === "MEDIUM" ? "selected" : ""}>MEDIUM (Trung bình)</option>
                    <option value="LOW" ${r.priority === "LOW" ? "selected" : ""}>LOW (Thấp)</option>
                  </select>
                </td>
                <td><input class="input-sm sla-min" type="number" min="5" max="1440" value="${Number(r.sla_minutes || 60)}" style="width:90px" /></td>
                <td><input class="input-sm sla-auto" value="${esc(r.auto_reply || "")}" style="width:100%;min-width:240px" /></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);

  bindSupportSubTabs(statusFilter, categoryFilter, searchQuery);
  $("saveSlaRulesBtn")?.addEventListener("click", async () => {
    const payload = [];
    document.querySelectorAll("#slaRulesBody tr").forEach(tr => {
      payload.push({
        category: tr.dataset.cat,
        label: tr.querySelector(".sla-label").value,
        priority: tr.querySelector(".sla-prio").value,
        sla_minutes: Number(tr.querySelector(".sla-min").value || 60),
        auto_reply: tr.querySelector(".sla-auto").value,
      });
    });
    const r = await api("/support/sla-rules", { method: "PUT", body: JSON.stringify({ rules: payload }) });
    if (r.success) showToast("Đã lưu luật SLA & Auto-Triage! Áp dụng ngay cho các phiếu mới.");
    else showToast(r.message || "Lỗi lưu SLA", "error");
  });
}

// ── SUB-TAB 04: PHÂN TÍCH AI & CHẤT LƯỢNG CSKH (ANALYTICS) ───────
function renderSupportAnalytics(s, analytics, statusFilter, categoryFilter, searchQuery) {
  const intents = analytics.top_intents || [];
  const maxIntent = Math.max(1, ...intents.map(i => Number(i.cnt || 0)));
  const csatMap = new Map((analytics.csat_distribution || []).map(c => [Number(c.star), Number(c.cnt)]));
  const totalCsat = Math.max(1, Number(s.csat_count || 0));

  setTabHtml(`
    ${supportSubTabsHtml()}

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;">
      <div class="panel">
        <div class="panel-head">
          <h3>[ TOP CHỦ ĐỀ NGƯỜI CHƠI HỎI TRỢ LÝ AI ]</h3>
          <span class="muted">từ support_ai_logs</span>
        </div>
        ${intents.length ? intents.map(it => {
          const pct = Math.round((Number(it.cnt) / maxIntent) * 100);
          const aiRate = Number(it.cnt) > 0 ? Math.round((Number(it.resolved_cnt) / Number(it.cnt)) * 100) : 0;
          return `
            <div style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                <b class="cyan-val">${esc(it.intent)}</b>
                <span><b>${it.cnt}</b> lượt • AI tự xử lý: <b class="accent-green">${aiRate}%</b></span>
              </div>
              <div class="kpi-bar-track"><div class="kpi-bar-fill" style="width:${pct}%"></div></div>
            </div>
          `;
        }).join("") : `<div class="empty-state">&gt; chưa có dữ liệu câu hỏi AI.</div>`}
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>[ PHÂN BỔ ĐÁNH GIÁ HÀI LÒNG CSAT (1–5 ★) ]</h3>
          <span class="cyan-val">TB: ${s.avg_csat ? `${s.avg_csat} ★` : "—"}</span>
        </div>
        ${[5, 4, 3, 2, 1].map(star => {
          const cnt = csatMap.get(star) || 0;
          const pct = s.csat_count ? Math.round((cnt / totalCsat) * 100) : 0;
          return `
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;font-size:12.5px;">
              <span style="width:58px;color:#f5c542;font-weight:700">${star} ★</span>
              <div class="kpi-bar-track" style="flex:1;margin:0"><div class="kpi-bar-fill" style="width:${pct}%;background:${star >= 4 ? "var(--green)" : star === 3 ? "#f5c542" : "var(--red)"}"></div></div>
              <span style="width:74px;text-align:right">${cnt} (${pct}%)</span>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `);

  bindSupportSubTabs(statusFilter, categoryFilter, searchQuery);
}

// ── MODAL XỬ LÝ TICKET: TELEMETRY + AI COPILOT + 1-CLICK ACTIONS + MACROS ──
async function openSupportTicketModal(ticketId) {
  openModal("ĐANG TẢI PHIẾU HỖ TRỢ...", `<div class="empty-state">&gt; đang đọc telemetry &amp; lịch sử hội thoại...</div>`);
  const res = await api(`/support/tickets/${ticketId}`);
  if (!res?.success || !res.ticket) {
    openModal("LỖI", `<div class="error-box">${esc(res?.message || "Không tìm thấy phiếu!")}</div>`);
    return;
  }
  const t = res.ticket;
  const msgs = res.messages || [];
  const tel = t.telemetry || {};

  const telHtml = `
    <div style="background:#081018;border:1px solid #1e3a52;border-radius:6px;padding:10px 12px;margin-bottom:10px;font-size:12px;">
      <div style="color:#38bdf8;font-weight:700;margin-bottom:6px;">[ AUTO-TELEMETRY SNAPSHOT ]</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 14px;">
        <div>Người chơi: <b>${esc(t.user_name || t.username)}</b> (ID #${t.user_id})</div>
        <div>Ecoin hiện tại: <b class="accent-green">${fmtMoney(t.user_ecoin ?? tel.server_ecoin)}</b></div>
        <div>Scene / Màn hình: <span class="cyan-val">${esc(tel.scene || "—")}</span> (${esc(tel.resolution || "—")})</div>
        <div>Ping / Socket: <span class="cyan-val">${tel.ping_ms ?? "—"} ms</span> • ${tel.socket_connected ? "OK" : "OFF"}</div>
        <div style="grid-column:1 / -1;">Đơn nạp gần nhất: ${tel.latest_order ? `<b>#${esc(tel.latest_order.order_code)}</b> (${esc(tel.latest_order.transfer_code)}) — <span class="cyan-val">${esc(tel.latest_order.status)}</span>${tel.latest_order.exception_reason ? ` <span class="badge danger">${esc(tel.latest_order.exception_reason)}</span>` : ""}` : `<span class="muted">Không có</span>`}</div>
      </div>
    </div>
  `;

  const actionBarHtml = `
    <div style="background:#0c1926;border:1px solid #224461;border-radius:6px;padding:8px 10px;margin-bottom:10px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;">
      <span style="color:#f5c542;font-weight:700;">XỬ LÝ 1-CLICK:</span>
      <input id="supCompAmount" class="input-sm" type="number" min="1000" step="1000" placeholder="Số Ecoin bù..." style="width:125px" />
      <button type="button" id="supCompBtn" class="btn btn-primary btn-sm">CỘNG BÙ ECOIN + GỬI BIÊN LAI</button>
      <button type="button" id="supUnmuteBtn" class="btn btn-ghost btn-sm">GỠ CẤM CHAT</button>
      <button type="button" id="supCopilotBtn" class="btn btn-secondary btn-sm" style="margin-left:auto;">AI COPILOT SOẠN TRẢ LỜI</button>
    </div>
  `;

  const msgsHtml = msgs.map(m => {
    const color = m.sender_role === "ADMIN" ? "#22c55e" : m.sender_role === "USER" ? "#38bdf8" : "#f5c542";
    const bg = m.sender_role === "ADMIN" ? "rgba(34,197,94,0.08)" : m.sender_role === "USER" ? "rgba(56,189,248,0.08)" : "rgba(245,197,66,0.08)";
    return `
      <div style="border-left:3px solid ${color};background:${bg};padding:7px 10px;border-radius:4px;margin-bottom:7px;">
        <div style="font-size:11px;color:${color};font-weight:700;margin-bottom:2px;">
          [${esc(m.sender_role)}] ${esc(m.sender_name || "")} • ${fmtDate(m.created_at)}
        </div>
        <div style="white-space:pre-wrap;font-size:12.5px;line-height:1.45;">${esc(m.message)}</div>
      </div>
    `;
  }).join("");

  openModal(`PHIẾU ${t.ticket_code} • ${t.priority} • ${t.status}`, `
    <div style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
      <div>
        <div style="font-weight:700;font-size:14px;">${esc(t.subject)}</div>
        <div class="muted" style="font-size:11.5px;">Phân loại: ${esc(t.category)} • SLA: ${t.sla_minutes}p • ${t.csat_rating ? `CSAT: ${"★".repeat(t.csat_rating)}` : "Chưa đánh giá"}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="btn btn-ghost btn-sm sup-st-btn" data-st="IN_PROGRESS">ĐANG XỬ LÝ</button>
        <button class="btn btn-primary btn-sm sup-st-btn" data-st="RESOLVED">✓ ĐÃ GIẢI QUYẾT (MỜI CSAT)</button>
        <button class="btn btn-danger btn-sm sup-st-btn" data-st="CLOSED">ĐÓNG PHIẾU</button>
      </div>
    </div>

    ${telHtml}
    ${actionBarHtml}

    <div id="adminSupMsgList" style="max-height:210px;overflow-y:auto;padding-right:4px;margin-bottom:10px;">
      ${msgsHtml}
    </div>

    ${_cachedSupportMacros.length ? `
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
        <select id="adminSupMacroSel" class="input-sm" style="flex:1;font-size:12px;">
          <option value="">-- Chèn nhanh Mẫu Phản Hồi (Macro) --</option>
          ${_cachedSupportMacros.map(m => `<option value="${esc(m.content)}">[${esc(m.category)}] ${esc(m.title)}</option>`).join("")}
        </select>
      </div>
    ` : ""}

    <form id="adminSupReplyForm" style="display:flex;gap:8px;">
      <textarea id="adminSupReplyInput" class="input-sm" rows="2" style="flex:1;resize:vertical;" placeholder="Nhập câu trả lời hoặc bấm 'AI Copilot Soạn Trả Lời'..." required></textarea>
      <button type="submit" class="btn btn-primary btn-sm">GỬI PHẢN HỒI</button>
    </form>
  `);

  const list = $("adminSupMsgList");
  if (list) list.scrollTop = list.scrollHeight;

  $("adminSupMacroSel")?.addEventListener("change", (e) => {
    if (e.target.value && $("adminSupReplyInput")) {
      $("adminSupReplyInput").value = e.target.value;
      e.target.value = "";
    }
  });

  $("supCopilotBtn")?.addEventListener("click", async () => {
    const btn = $("supCopilotBtn");
    btn.disabled = true;
    btn.textContent = "AI đang soạn...";
    const r = await api(`/support/tickets/${ticketId}/copilot-draft`, { method: "POST" });
    if (r?.success && r.draft && $("adminSupReplyInput")) {
      $("adminSupReplyInput").value = r.draft;
      showToast("AI Copilot đã soạn xong gợi ý dựa trên dữ liệu thật của người chơi!");
    } else {
      showToast(r?.message || "Lỗi AI Copilot", "error");
    }
    btn.disabled = false;
    btn.textContent = "AI COPILOT SOẠN TRẢ LỜI";
  });

  $("supCompBtn")?.addEventListener("click", async () => {
    const amount = Number($("supCompAmount")?.value || 0);
    if (!amount || amount <= 0) return showToast("Nhập số Ecoin cần cộng bù!", "error");
    if (!confirm(`Xác nhận cộng bù +${amount.toLocaleString("vi-VN")} Ecoin cho ${t.user_name || t.username} và gửi biên lai vào phiếu?`)) return;
    const r = await api(`/support/tickets/${ticketId}/action`, {
      method: "POST",
      body: JSON.stringify({ action: "compensate_ecoin", amount, reason: `Đối soát phiếu ${t.ticket_code}` }),
    });
    if (r?.success) {
      showToast(r.message);
      openSupportTicketModal(ticketId);
      loadTab("support", { silent: true });
    } else showToast(r?.message || "Lỗi cộng bù Ecoin", "error");
  });

  $("supUnmuteBtn")?.addEventListener("click", async () => {
    if (!confirm(`Gỡ trạng thái cấm chat cho ${t.user_name || t.username}?`)) return;
    const r = await api(`/support/tickets/${ticketId}/action`, {
      method: "POST",
      body: JSON.stringify({ action: "unmute_user" }),
    });
    if (r?.success) {
      showToast(r.message);
      openSupportTicketModal(ticketId);
    } else showToast(r?.message || "Lỗi gỡ cấm chat", "error");
  });

  document.querySelectorAll(".sup-st-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const nextStatus = btn.dataset.st;
      const r = await api(`/support/tickets/${ticketId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      if (r?.success) {
        showToast(`Đã chuyển phiếu ${t.ticket_code} sang ${nextStatus}`);
        openSupportTicketModal(ticketId);
        loadTab("support", { silent: true });
      } else showToast(r?.message || "Lỗi cập nhật trạng thái", "error");
    });
  });

  $("adminSupReplyForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = $("adminSupReplyInput");
    const message = (inp?.value || "").trim();
    if (!message) return;
    const r = await api(`/support/tickets/${ticketId}/reply`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
    if (r?.success) {
      showToast(`Đã gửi phản hồi tới ${t.user_name || t.username}!`);
      openSupportTicketModal(ticketId);
      loadTab("support", { silent: true });
    } else showToast(r?.message || "Không thể gửi phản hồi", "error");
  });
}

  return {
    renderSupport,
    openSupportTicketModal,
  };
}
