// =============================================================================
// src/admin/modules/gameContent.module.js — Questions, Tarots & Characters
// =============================================================================
export function createGameContentModule(ctx) {
  const { $, esc, fmtMoney, showToast, api, openModal, closeModal, setTabHtml } = ctx;
  const loadTab = (...a) => ctx.loadTab(...a);

// ═══════════════════════════════════════════════════════════════
//  4. QUESTIONS (QUIZ)
// ═══════════════════════════════════════════════════════════════
async function renderQuestions(search = "") {
  const res = await api(`/questions?search=${encodeURIComponent(search)}`);
  ctx.state.cacheQuestions = res.questions || [];

  setTabHtml(`
    <div class="panel">
      <div class="panel-head">
        <div class="toolbar">
          <input id="qSearchInput" type="text" placeholder="tìm nội dung câu hỏi..." value="${esc(search)}" />
          <button id="qSearchBtn" class="btn btn-secondary btn-sm">TÌM</button>
        </div>
        <button id="addQuestionBtn" class="btn btn-primary btn-sm">+ THÊM CÂU HỎI</button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>CÂU HỎI</th>
              <th>CÁC ĐÁP ÁN</th>
              <th>ĐÚNG</th>
              <th>HÀNH ĐỘNG</th>
            </tr>
          </thead>
          <tbody>
            ${ctx.state.cacheQuestions.length === 0 ? `<tr><td colspan="5" class="empty-state">Chưa có câu hỏi nào</td></tr>` : ctx.state.cacheQuestions.map(q => `
              <tr>
                <td class="cyan-val">#${q.id}</td>
                <td style="max-width:300px"><strong>${esc(q.question)}</strong></td>
                <td class="muted">
                  A: ${esc(q.option_a)} | B: ${esc(q.option_b)}<br/>
                  C: ${esc(q.option_c)} | D: ${esc(q.option_d)}
                </td>
                <td><span class="badge badge-online">[${esc(q.correct_answer)}]</span></td>
                <td class="actions-cell">
                  <button class="btn btn-secondary btn-sm" data-act="edit-question" data-id="${q.id}">Sửa</button>
                  <button class="btn btn-danger btn-sm" data-act="delete-question" data-id="${q.id}">Xóa</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);

  $("qSearchBtn").onclick = () => renderQuestions($("qSearchInput").value);
  $("qSearchInput").onkeydown = (e) => { if (e.key === "Enter") $("qSearchBtn").click(); };
  $("addQuestionBtn").onclick = () => openQuestionModal(null);
}

function openQuestionModal(id) {
  const q = id ? ctx.state.cacheQuestions.find(x => Number(x.id) === Number(id)) : null;
  openModal(q ? `SỬA CÂU HỎI #${q.id}` : "THÊM CÂU HỎI QUIZ MỚI", `
    <form id="questionForm">
      <div class="field"><label>Nội dung câu hỏi</label><textarea name="question" required>${esc(q?.question || "")}</textarea></div>
      <div class="form-grid-2">
        <div class="field"><label>Đáp án A</label><input name="option_a" value="${esc(q?.option_a || "")}" required /></div>
        <div class="field"><label>Đáp án B</label><input name="option_b" value="${esc(q?.option_b || "")}" required /></div>
        <div class="field"><label>Đáp án C</label><input name="option_c" value="${esc(q?.option_c || "")}" required /></div>
        <div class="field"><label>Đáp án D</label><input name="option_d" value="${esc(q?.option_d || "")}" required /></div>
      </div>
      <div class="field">
        <label>Đáp án đúng</label>
        <select name="correct_answer">
          ${["A", "B", "C", "D"].map(opt => `<option value="${opt}" ${q?.correct_answer === opt ? "selected" : ""}>${opt}</option>`).join("")}
        </select>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-primary">${q ? "Lưu cập nhật" : "Thêm câu hỏi"}</button>
      </div>
    </form>
  `);
  $("questionForm").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    const res = await api(q ? `/questions/${q.id}` : "/questions", {
      method: q ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    renderQuestions($("qSearchInput")?.value || "");
  };
}

// ═══════════════════════════════════════════════════════════════
//  5. TAROTS
// ═══════════════════════════════════════════════════════════════
async function renderTarots() {
  const res = await api("/tarots");
  ctx.state.cacheTarots = res.tarots || [];

  setTabHtml(`
    <div class="panel">
      <div class="panel-head">
        <div class="muted">${ctx.state.cacheTarots.length} tarot cards</div>
        <button id="addTarotBtn" class="btn btn-primary btn-sm">+ THÊM THẺ TAROT</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>TÊN THẺ</th>
              <th>EFFECT TYPE</th>
              <th>HỒI CHIÊU</th>
              <th>MÔ TẢ</th>
              <th>HÀNH ĐỘNG</th>
            </tr>
          </thead>
          <tbody>
            ${ctx.state.cacheTarots.map(t => `
              <tr>
                <td class="cyan-val">#${t.id}</td>
                <td><strong>${esc(t.name)}</strong><div class="muted">${esc(t.icon || "")}</div></td>
                <td><code>${esc(t.effect_type || "")}</code></td>
                <td class="amber-val">${Number(t.cooldown_seconds || 0)} lượt</td>
                <td style="max-width:300px" class="muted">${esc(t.description || "")}</td>
                <td class="actions-cell">
                  <button class="btn btn-secondary btn-sm" data-act="edit-tarot" data-id="${t.id}">Sửa</button>
                  <button class="btn btn-danger btn-sm" data-act="delete-tarot" data-id="${t.id}">Xóa</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);
  $("addTarotBtn").onclick = () => openTarotModal(null);
}

function openTarotModal(id) {
  const t = id ? ctx.state.cacheTarots.find(x => Number(x.id) === Number(id)) : null;
  openModal(t ? `CHỈNH SỬA THẺ #${t.id}` : "THÊM THẺ TAROT MỚI", `
    <form id="tarotForm">
      <div class="form-grid-2">
        <div class="field"><label>Tên thẻ</label><input name="name" value="${esc(t?.name || "")}" required /></div>
        <div class="field"><label>Hồi chiêu (số lần tung)</label><input name="cooldown_seconds" type="number" min="0" value="${Number(t?.cooldown_seconds || 3)}" /></div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label>Effect Type</label><input name="effect_type" value="${esc(t?.effect_type || "")}" placeholder="vd: extra_roll, destroy_enemy_house..." /></div>
        <div class="field"><label>Đường dẫn Icon</label><input name="icon" value="${esc(t?.icon || "")}" placeholder="assets/..." /></div>
      </div>
      <div class="field"><label>Mô tả hiệu ứng</label><textarea name="description">${esc(t?.description || "")}</textarea></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu thẻ</button>
      </div>
    </form>
  `);
  $("tarotForm").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    const res = await api(t ? `/tarots/${t.id}` : "/tarots", {
      method: t ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    renderTarots();
  };
}

// ═══════════════════════════════════════════════════════════════
//  6. CHARACTERS & SKILLS
// ═══════════════════════════════════════════════════════════════
async function renderCharacters() {
  const res = await api("/characters");
  ctx.state.cacheCharacters = res.characters || [];

  setTabHtml(`
    <div class="panel">
      <div class="panel-head"><div class="muted">${ctx.state.cacheCharacters.length} characters</div></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>NHÂN VẬT</th>
              <th>GIÁ BÁN</th>
              <th>NỘI TẠI (PASSIVE)</th>
              <th>CHIÊU CUỐI (ACTIVE)</th>
              <th>HÀNH ĐỘNG</th>
            </tr>
          </thead>
          <tbody>
            ${ctx.state.cacheCharacters.map(c => `
              <tr>
                <td class="cyan-val">#${c.id}</td>
                <td><strong>${esc(c.name)}</strong></td>
                <td class="cyan-val">${fmtMoney(c.price)}</td>
                <td>
                  <div><strong>${esc(c.passive_name || "Chưa có")}</strong></div>
                  <div class="muted"><code>${esc(c.passive_type || "none")}</code> (${c.passive_value ?? 0})</div>
                </td>
                <td>
                  <div><strong>${esc(c.active_name || "Chưa có")}</strong> <span class="amber-val">[${c.energy_cost ?? 100}E]</span></div>
                  <div class="muted"><code>${esc(c.active_type || "none")}</code> • target: ${esc(c.target_mode || "none")}</div>
                </td>
                <td>
                  <button class="btn btn-secondary btn-sm" data-act="edit-char" data-id="${c.id}">Cấu hình</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);
}

function openCharacterModal(id) {
  const c = ctx.state.cacheCharacters.find(x => Number(x.id) === Number(id));
  if (!c) return;
  openModal(`CẤU HÌNH NHÂN VẬT: ${c.name}`, `
    <form id="charForm">
      <div class="form-grid-2">
        <div class="field"><label>Tên nhân vật</label><input name="name" value="${esc(c.name || "")}" required /></div>
        <div class="field"><label>Giá bán (Ecoin)</label><input name="price" type="number" min="0" value="${Number(c.price || 0)}" /></div>
      </div>
      <hr style="border:none;border-top:1px solid var(--border);margin:12px 0" />
      <div class="form-grid-2">
        <div class="field"><label>Tên Nội tại</label><input name="passive_name" value="${esc(c.passive_name || "")}" /></div>
        <div class="field"><label>Passive Type</label><input name="passive_type" value="${esc(c.passive_type || "")}" /></div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label>Giá trị Nội tại (%)</label><input name="passive_value" type="number" value="${Number(c.passive_value || 0)}" /></div>
        <div class="field"><label>Mô tả Nội tại</label><input name="passive_desc" value="${esc(c.passive_desc || "")}" /></div>
      </div>
      <hr style="border:none;border-top:1px solid var(--border);margin:12px 0" />
      <div class="form-grid-2">
        <div class="field"><label>Tên Chiêu cuối</label><input name="active_name" value="${esc(c.active_name || "")}" /></div>
        <div class="field"><label>Active Type</label><input name="active_type" value="${esc(c.active_type || "")}" /></div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label>Giá trị Active</label><input name="active_value" type="number" value="${Number(c.active_value || 0)}" /></div>
        <div class="field"><label>Năng lượng yêu cầu</label><input name="energy_cost" type="number" value="${Number(c.energy_cost || 100)}" /></div>
      </div>
      <div class="form-grid-2">
        <div class="field">
          <label>Target Mode</label>
          <select name="target_mode">
            ${["none", "self", "enemy", "enemy_cell", "any_cell"].map(m => `<option value="${m}" ${c.target_mode === m ? "selected" : ""}>${m}</option>`).join("")}
          </select>
        </div>
        <div class="field"><label>Hiệu ứng (fx_type)</label><input name="fx_type" value="${esc(c.fx_type || "fire_ball")}" /></div>
      </div>
      <div class="field"><label>Mô tả Chiêu cuối</label><textarea name="active_desc">${esc(c.active_desc || "")}</textarea></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu cấu hình</button>
      </div>
    </form>
  `);
  $("charForm").onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    const res = await api(`/characters/${c.id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    renderCharacters();
  };
}


  return {
    renderQuestions,
    openQuestionModal,
    renderTarots,
    openTarotModal,
    renderCharacters,
    openCharacterModal,
  };
}
