// =============================================================================
// src/admin/modules/securitySoc.module.js — Audit Logs, Security SOC, Blacklist & System Console
// =============================================================================
export function createSecuritySocModule(ctx) {
  const { TOKEN_KEY, $, esc, fmtMoney, fmtDate, showToast, api, openModal, closeModal, setTabHtml } = ctx;
  const loadTab = (...a) => ctx.loadTab(...a);

// ═══════════════════════════════════════════════════════════════
//  7. AUDIT LOGS
// ═══════════════════════════════════════════════════════════════
function renderAuditTableHtml(logs) {
  if (!logs || logs.length === 0) {
    return `<div class="empty-state">Chưa có nhật ký quản trị nào</div>`;
  }
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>THỜI GIAN</th>
            <th>QUẢN TRỊ VIÊN</th>
            <th>HÀNH ĐỘNG</th>
            <th>ĐỐI TƯỢNG</th>
            <th>CHI TIẾT</th>
          </tr>
        </thead>
        <tbody>
          ${logs.map(l => `
            <tr>
              <td class="muted">${fmtDate(l.created_at)}</td>
              <td><strong>${esc(l.admin_name)}</strong></td>
              <td><span class="badge badge-playing">[${esc(l.action)}]</span></td>
              <td class="cyan-val">${esc(l.target_type)} ${l.target_id ? `#${esc(l.target_id)}` : ""}</td>
              <td class="muted" style="max-width:340px;word-break:break-word">${esc(l.detail || "—")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

async function renderAuditLogs() {
  const res = await api("/audit-logs?limit=100");
  setTabHtml(`
    <div class="panel">
      <div class="panel-head">
        <h3>[ AUDIT ARCHIVE ]</h3>
        <span class="muted">${(res.logs || []).length} entries</span>
      </div>
      ${renderAuditTableHtml(res.logs || [])}
    </div>
  `);
}

// ═══════════════════════════════════════════════════════════════
//  8. SECURITY TELEMETRY & ANTI-CHEAT SOC
// ═══════════════════════════════════════════════════════════════
async function renderSecurity(severity = "all", eventType = "all", search = "") {
  const qs = new URLSearchParams({ severity, event_type: eventType, search, limit: 120 }).toString();
  const [sumRes, evRes] = await Promise.all([
    api("/security/summary"),
    api(`/security/events?${qs}`),
  ]);
  const s = sumRes.summary || {};
  const events = evRes.events || [];
  const topIps = s.top_ips || [];
  const topUsers = s.top_users || [];
  const maxIpRisk = Math.max(1, ...topIps.map(x => Number(x.total_risk || 0)));
  const maxUserRisk = Math.max(1, ...topUsers.map(x => Number(x.total_risk || 0)));

  setTabHtml(`
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">SỰ KIỆN • 24H</div>
        <div class="kpi-value cyan-val">${fmtMoney(s.total_24h)}</div>
        <div class="kpi-sub">khả nghi: <span class="amber-val">${fmtMoney(s.suspicious_24h)}</span></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">HIGH / CRITICAL • 24H</div>
        <div class="kpi-value red-val">${fmtMoney(s.high_critical_24h)}</div>
        <div class="kpi-sub">cảnh báo mức cao</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">IP KHẢ NGHI • 24H</div>
        <div class="kpi-value amber-val">${fmtMoney(s.suspect_ips_24h)}</div>
        <div class="kpi-sub">có phát sinh risk score</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">IP ĐANG CHẶN</div>
        <div class="kpi-value red-val">${fmtMoney(s.active_blacklist)}</div>
        <div class="kpi-sub">fail2ban active rules</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">MULTI-ACCOUNT IP</div>
        <div class="kpi-value amber-val">${fmtMoney(s.multi_account_ip_count)}</div>
        <div class="kpi-sub">cùng IP ≥ 2 tài khoản (7d)</div>
      </div>
    </div>

    <div class="split-grid-2">
      <div class="panel">
        <div class="panel-head">
          <h3>[ HALL OF SHAME — TOP IP KHẢ NGHI ]</h3>
          <span class="muted">7 ngày gần nhất</span>
        </div>
        ${topIps.length === 0 ? `<div class="empty-state">Chưa ghi nhận IP khả nghi</div>` : topIps.map((row, idx) => {
          const pct = Math.round((Number(row.total_risk || 0) / maxIpRisk) * 100);
          return `
            <div class="risk-row">
              <div class="risk-bar-wrap">
                <div>
                  <span class="muted">${String(idx + 1).padStart(2, "0")}</span>
                  <strong class="cyan-val" style="margin-left:6px">${esc(row.ip_address)}</strong>
                  <span class="muted" style="margin-left:8px">${esc(row.event_types || "")}</span>
                </div>
                <div class="risk-bar-track"><div class="risk-bar-fill" style="width:${pct}%"></div></div>
              </div>
              <div style="text-align:right;flex-shrink:0">
                <div class="red-val"><strong>${Number(row.total_risk || 0)} pts</strong></div>
                <div class="muted">${row.event_count} hits</div>
              </div>
              <button class="btn btn-danger btn-sm" data-act="quick-block-ip" data-ip="${esc(row.ip_address)}">Chặn IP</button>
            </div>
          `;
        }).join("")}
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>[ TÀI KHOẢN RỦI RO CAO ]</h3>
          <span class="muted">theo điểm rủi ro 7d</span>
        </div>
        ${topUsers.length === 0 ? `<div class="empty-state">Chưa ghi nhận tài khoản rủi ro</div>` : topUsers.map((row, idx) => {
          const pct = Math.round((Number(row.total_risk || 0) / maxUserRisk) * 100);
          return `
            <div class="risk-row">
              <div class="risk-bar-wrap">
                <div>
                  <span class="muted">${String(idx + 1).padStart(2, "0")}</span>
                  <strong style="margin-left:6px">${esc(row.display_name)}</strong>
                  <span class="muted" style="margin-left:6px">(#${row.user_id} • ${esc(row.last_ip)})</span>
                </div>
                <div class="risk-bar-track"><div class="risk-bar-fill" style="width:${pct}%;background:var(--amber)"></div></div>
              </div>
              <div style="text-align:right;flex-shrink:0">
                <div class="amber-val"><strong>${Number(row.total_risk || 0)} pts</strong></div>
                <div class="muted">${row.event_count} events</div>
              </div>
              <button class="btn btn-danger btn-sm" data-act="quick-ban-uid" data-id="${row.user_id}">Khóa TK</button>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ LIVE SECURITY TAIL ]</h3>
        <div class="toolbar">
          <input id="secSearchInput" type="text" placeholder="IP, user, UA, payload..." value="${esc(search)}" />
          <select id="secSevSelect">
            ${["all", "CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"].map(lv => `<option value="${lv}" ${severity === lv ? "selected" : ""}>${lv === "all" ? "Tất cả mức độ" : lv}</option>`).join("")}
          </select>
          <select id="secTypeSelect">
            <option value="all" ${eventType === "all" ? "selected" : ""}>Tất cả loại sự kiện</option>
            ${["DEVTOOLS_OPEN", "DEVTOOLS_SHORTCUT", "FETCH_TAMPER", "STORAGE_TAMPER", "CHEAT_TURN_SPOOF", "SOCKET_FLOOD", "LOGIN_FAIL", "LOGIN_SUCCESS", "ADMIN_AUTH_FAIL", "IP_BLOCKED"].map(tp => `<option value="${tp}" ${eventType === tp ? "selected" : ""}>${tp}</option>`).join("")}
          </select>
          <button id="secFilterBtn" class="btn btn-primary btn-sm">LỌC</button>
          <button id="secExportCsvBtn" class="btn btn-secondary btn-sm">⬇ CSV</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>THỜI GIAN</th>
              <th>IP / FINGERPRINT</th>
              <th>NGƯỜI CHƠI</th>
              <th>SỰ KIỆN</th>
              <th>MỨC / RISK</th>
              <th>USER-AGENT</th>
              <th>CHI TIẾT</th>
              <th>HÀNH ĐỘNG</th>
            </tr>
          </thead>
          <tbody>
            ${events.length === 0 ? `<tr><td colspan="8" class="empty-state">Chưa có sự kiện nào phù hợp bộ lọc</td></tr>` : events.map(ev => `
              <tr>
                <td class="muted">${fmtDate(ev.created_at)}</td>
                <td>
                  <div class="cyan-val"><strong>${esc(ev.ip_address)}</strong></div>
                  <div class="muted">${esc(ev.device_fingerprint || "—")}</div>
                </td>
                <td>${ev.user_id ? `<strong>${esc(ev.username || `#${ev.user_id}`)}</strong> <span class="muted">#${ev.user_id}</span>` : `<span class="muted">${esc(ev.username || "guest")}</span>`}</td>
                <td>
                  <code>${esc(ev.event_type)}</code>
                  <div class="muted">${esc(ev.endpoint || "")}</div>
                </td>
                <td>
                  <span class="badge badge-sev-${esc(ev.severity)}">[${esc(ev.severity)}]</span>
                  ${Number(ev.risk_score) > 0 ? `<span class="red-val" style="margin-left:4px">+${ev.risk_score}</span>` : ""}
                </td>
                <td class="ua-cell muted" title="${esc(ev.user_agent || "")}">${esc(ev.user_agent || "—")}</td>
                <td class="muted" style="max-width:240px;word-break:break-word">${esc(ev.payload_summary || "—")}</td>
                <td>
                  <button class="btn btn-danger btn-sm" data-act="quick-block-ip" data-ip="${esc(ev.ip_address)}">Chặn IP</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);

  $("secFilterBtn").onclick = () => renderSecurity($("secSevSelect").value, $("secTypeSelect").value, $("secSearchInput").value);
  $("secSearchInput").onkeydown = (e) => { if (e.key === "Enter") $("secFilterBtn").click(); };
  $("secExportCsvBtn").onclick = async () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const exportQs = new URLSearchParams({
        severity: $("secSevSelect").value,
        event_type: $("secTypeSelect").value,
        search: $("secSearchInput").value,
      }).toString();
      const resp = await fetch(`/api/admin/security/events/export?${exportQs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error("Không thể xuất CSV");
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `security_events_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Đã tải file CSV nhật ký an ninh");
    } catch (err) {
      showToast(err.message, "error");
    }
  };
}

function openBlockIpModal(prefillIp = "") {
  openModal(`CHẶN ĐỊA CHỈ IP (BLACKLIST)`, `
    <form id="blockIpForm">
      <div class="field"><label>Địa chỉ IP</label><input name="ip_address" value="${esc(prefillIp)}" placeholder="vd: 192.168.1.55" required /></div>
      <div class="field">
        <label>Thời hạn chặn</label>
        <select name="duration_minutes">
          <option value="60">1 giờ</option>
          <option value="1440" selected>24 giờ</option>
          <option value="10080">7 ngày</option>
          <option value="">Vĩnh viễn</option>
        </select>
      </div>
      <div class="field"><label>Lý do chặn</label><input name="reason" value="Hành vi gian lận / tấn công API" required /></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-danger">Xác nhận chặn IP</button>
      </div>
    </form>
  `);
  $("blockIpForm").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const dur = fd.get("duration_minutes");
    const res = await api("/security/blacklist", {
      method: "POST",
      body: JSON.stringify({
        ip_address: fd.get("ip_address"),
        reason: fd.get("reason"),
        duration_minutes: dur ? Number(dur) : null,
      }),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    if (ctx.state.currentTab === "blacklist") renderBlacklistAndSessions();
    else renderSecurity();
  };
}

// ═══════════════════════════════════════════════════════════════
//  9. IP BLACKLIST & SESSIONS (MULTI-ACCOUNT DETECTION)
// ═══════════════════════════════════════════════════════════════
async function renderBlacklistAndSessions() {
  const [blRes, sessRes, sumRes] = await Promise.all([
    api("/security/blacklist"),
    api("/security/sessions?limit=80"),
    api("/security/summary"),
  ]);
  const blacklist = blRes.blacklist || [];
  const sessions = sessRes.sessions || [];
  const multiIps = sumRes.summary?.multi_account_ips || [];

  setTabHtml(`
    <div class="panel">
      <div class="panel-head">
        <h3>[ DANH SÁCH IP ĐANG BỊ CHẶN — FAIL2BAN ]</h3>
        <button id="addBlacklistIpBtn" class="btn btn-danger btn-sm">+ CHẶN IP MỚI</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>IP ADDRESS</th>
              <th>LÝ DO</th>
              <th>NGƯỜI CHẶN</th>
              <th>HẾT HẠN</th>
              <th>LƯỢT CHẶN</th>
              <th>HÀNH ĐỘNG</th>
            </tr>
          </thead>
          <tbody>
            ${blacklist.length === 0 ? `<tr><td colspan="6" class="empty-state">Chưa có IP nào trong danh sách chặn</td></tr>` : blacklist.map(b => `
              <tr>
                <td class="red-val"><strong>${esc(b.ip_address)}</strong></td>
                <td>${esc(b.reason)}</td>
                <td class="muted">${esc(b.banned_by_name)}</td>
                <td class="muted">${b.expires_at ? fmtDate(b.expires_at) : `<span class="badge badge-ban">[VĨNH VIỄN]</span>`}</td>
                <td class="amber-val"><strong>${Number(b.hit_count || 0)}</strong></td>
                <td><button class="btn btn-success btn-sm" data-act="unblock-ip" data-id="${b.id}">Gỡ chặn</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ PHÁT HIỆN MULTI-ACCOUNT — CÙNG IP ĐĂNG NHẬP NHIỀU TÀI KHOẢN ]</h3>
        <span class="muted">${multiIps.length} IP đáng chú ý (7 ngày)</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>IP ADDRESS</th>
              <th>SỐ TÀI KHOẢN</th>
              <th>DANH SÁCH TÀI KHOẢN</th>
              <th>HOẠT ĐỘNG CUỐI</th>
              <th>HÀNH ĐỘNG</th>
            </tr>
          </thead>
          <tbody>
            ${multiIps.length === 0 ? `<tr><td colspan="5" class="empty-state">Không phát hiện IP nào dùng chung nhiều tài khoản</td></tr>` : multiIps.map(m => `
              <tr>
                <td class="cyan-val"><strong>${esc(m.ip_address)}</strong></td>
                <td><span class="badge badge-mute">[${m.account_count} ACCOUNTS]</span></td>
                <td>${esc(m.accounts)}</td>
                <td class="muted">${fmtDate(m.last_seen)}</td>
                <td><button class="btn btn-danger btn-sm" data-act="quick-block-ip" data-ip="${esc(m.ip_address)}">Chặn IP</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ NHẬT KÝ PHIÊN ĐĂNG NHẬP — IP &amp; USER-AGENT ]</h3>
        <span class="muted">${sessions.length} phiên gần nhất</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>THỜI GIAN</th>
              <th>NGƯỜI CHƠI</th>
              <th>IP ADDRESS</th>
              <th>USER-AGENT</th>
            </tr>
          </thead>
          <tbody>
            ${sessions.length === 0 ? `<tr><td colspan="4" class="empty-state">Chưa có lịch sử phiên</td></tr>` : sessions.map(ss => `
              <tr>
                <td class="muted">${fmtDate(ss.last_seen_at || ss.login_at)}</td>
                <td><strong>${esc(ss.display_name || `#${ss.user_id}`)}</strong> <span class="muted">#${ss.user_id}</span></td>
                <td class="cyan-val">${esc(ss.ip_address)}</td>
                <td class="ua-cell muted" title="${esc(ss.user_agent || "")}">${esc(ss.user_agent || "—")}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);

  $("addBlacklistIpBtn").onclick = () => openBlockIpModal("");
}


// ═══════════════════════════════════════════════════════════════
//  11. SYSTEM CONSOLE (LIVE TAIL MỌI TÁC ĐỘNG TOÀN HỆ THỐNG)
// ═══════════════════════════════════════════════════════════════
let cacheConsoleLogs = [];

async function renderSystemConsole(category = ctx.state.consoleCategory, search = "") {
  ctx.state.consoleCategory = category || "ALL";
  const qs = new URLSearchParams({ category: ctx.state.consoleCategory, search, limit: 250 }).toString();
  const res = await api(`/console/logs?${qs}`);
  cacheConsoleLogs = res.logs || [];

  const cats = ["ALL", "CHAT", "GAME", "ROOM", "SHOP", "PAYMENT", "AUTH", "SECURITY", "ADMIN"];
  const fmtTime = (ts) => new Date(ts).toLocaleTimeString("en-GB", { hour12: false });

  setTabHtml(`
    <div class="panel">
      <div class="panel-head">
        <h3>[ $ tail -f /var/log/cotyphu-system.log ]</h3>
        <div class="toolbar">
          <span class="muted">buffered: <b class="cyan-val">${res.total_buffered || 0}</b> / 1000</span>
          <button id="consoleExportBtn" class="btn btn-secondary btn-sm">⬇ Xuất .log</button>
          <button id="consoleClearBtn" class="btn btn-danger btn-sm">Xóa đệm</button>
        </div>
      </div>

      <div class="toolbar" style="margin-bottom:10px;justify-content:space-between">
        <div class="toolbar">
          ${cats.map(c => `
            <button class="btn ${ctx.state.consoleCategory === c ? "btn-primary" : "btn-ghost"} btn-sm" data-act="console-cat" data-cat="${c}">
              ${c}
            </button>
          `).join("")}
        </div>
        <div class="toolbar">
          <input id="consoleSearchInput" type="text" placeholder="lọc user, IP, chat, action..." value="${esc(search)}" />
          <button id="consoleSearchBtn" class="btn btn-secondary btn-sm">LỌC</button>
        </div>
      </div>

      <div id="consoleTerminalBox" class="console-terminal">
        ${cacheConsoleLogs.length === 0
          ? `<div class="empty-state">&gt; Chưa có sự kiện nào trong bộ đệm. Hãy thử chat, mua đồ, tung xúc xắc hoặc đăng nhập ở trang game...</div>`
          : [...cacheConsoleLogs].reverse().map(l => `
            <div class="console-line">
              <span class="console-ts">${fmtTime(l.ts)}</span>
              <span class="console-cat cat-${esc(l.category)}">[${esc(l.category)}]</span>
              <span class="cyan-val">${esc(l.ip)}</span>
              <span>${l.user_id ? `<strong>${esc(l.username || `u#${l.user_id}`)}</strong> <span class="muted">#${l.user_id}</span>` : `<span class="muted">${esc(l.username || "system")}</span>`}</span>
              <div>
                <span style="color:${l.level === "ERR" ? "var(--red)" : l.level === "WARN" ? "var(--amber)" : "var(--text)"}"><strong>${esc(l.action)}</strong></span>
                ${l.detail ? ` <span class="console-detail">→ ${esc(l.detail)}</span>` : ""}
              </div>
            </div>
          `).join("")}
      </div>
    </div>
  `);

  $("consoleSearchBtn").onclick = () => renderSystemConsole(ctx.state.consoleCategory, $("consoleSearchInput").value);
  $("consoleSearchInput").onkeydown = (e) => { if (e.key === "Enter") $("consoleSearchBtn").click(); };
  $("consoleClearBtn").onclick = async () => {
    const r = await api("/console/clear", { method: "POST" });
    showToast(r.message || "Đã xóa đệm Console");
    renderSystemConsole(ctx.state.consoleCategory, $("consoleSearchInput")?.value || "");
  };
  $("consoleExportBtn").onclick = () => {
    const lines = cacheConsoleLogs.map(l =>
      `${new Date(l.ts).toISOString()} [${l.category}] [${l.level}] ip=${l.ip} user=${l.user_id || "-"} ${l.action} ${l.detail ? "-> " + l.detail : ""}`
    );
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cotyphu_system_${Date.now()}.log`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("⬇ Đã tải file nhật ký .log!");
  };
}


  return {
    renderAuditTableHtml,
    renderAuditLogs,
    renderSecurity,
    openBlockIpModal,
    renderBlacklistAndSessions,
    renderSystemConsole,
  };
}
