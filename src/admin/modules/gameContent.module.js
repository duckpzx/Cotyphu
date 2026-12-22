// =============================================================================
// src/admin/modules/gameContent.module.js — Questions, Tarots & Characters
// =============================================================================
import { tarotImagePath } from "../../utils/tarotLevel.js";
import { getCharacterSkillIcon } from "../../shared/characterSkillIcons.js";
import { ABILITY_VISUALS, ACTIVE_TEMPLATES, PASSIVE_TEMPLATES, TAROT_TEMPLATES } from "../../shared/contentTemplates.js";

import { ABILITY_IMPACTS, ABILITY_VFX_LIMITS, normalizeAbilityVfx } from "../../shared/abilityVfx.js";
import { createAbilityVfxPreview } from "./abilityVfxPreview.js";

export function createGameContentModule(ctx) {
  const { $, esc, fmtMoney, showToast, api, openModal, closeModal, setTabHtml } = ctx;
  const loadTab = (...a) => ctx.loadTab(...a);
  const skillIcon = (name, type, slot) => {
    if (!name) return "";
    const id = getCharacterSkillIcon(type, slot);
    return `<img src="/assets/gameplay/skills/${id}.png" width="24" height="24" alt="" style="vertical-align:middle;border-radius:4px;margin-right:6px">`;
  };
  const templateSelect = (name, templates, selected) =>
    `<select name="${name}">${Object.entries(templates).map(([id, template]) =>
      `<option value="${id}" ${selected === id ? "selected" : ""}>${esc(template.label)}</option>`).join("")}</select>`;
  function bindTemplate(form, typeName, valueName, templates, current) {
    const select = form.elements[typeName];
    const input = form.elements[valueName];
    const field = input.closest(".field");
    const preview = form.querySelector(`[data-effect-preview="${typeName}"]`);
    const update = (initial = false) => {
      const template = templates[select.value];
      const parameter = template.parameter;
      field.hidden = !parameter;
      input.disabled = !parameter;
      if (parameter) {
        field.querySelector("label").textContent = parameter.label;
        input.min = parameter.min;
        input.max = parameter.max;
        input.value = initial && current != null ? current : parameter.initial;
      }
      preview.textContent = [template.target && `Mục tiêu: ${template.target}`, template.detail].filter(Boolean).join(" · ");
      preview.hidden = !preview.textContent;
    };
    update(true);
    select.addEventListener("change", () => update());
  }

  function visualField(card = {}, advanced = false) {
    const settings = normalizeAbilityVfx(card.fx_config) || {};
    const chosen = card.fx_type || "auto";
    const choices = Object.entries(ABILITY_VISUALS).filter(([id]) => advanced || ["auto", "flame", "aqua"].includes(id));
    if (["fire_ball", "water_ball"].includes(chosen)) choices.push([chosen, "Theo kỹ năng (cấu hình cũ)"]);
    const preset = `<select name="fx_type" aria-label="Mẫu VFX">${choices.map(([id, name]) =>
      `<option value="${id}" ${id === chosen ? "selected" : ""}>${esc(name)}</option>`).join("")}</select>`;
    if (!advanced) return `<div class="field"><label>Mẫu VFX</label>${preset}
      <small class="muted">Khởi động lại máy chủ để dùng trình chỉnh và xem thử VFX.</small></div>`;

    const slider = (key, label, suffix) => {
      const { min, max, initial } = ABILITY_VFX_LIMITS[key];
      const value = settings[key] ?? initial;
      return `<label class="ability-vfx-slider">
        <span>${label}</span><output>${value}${suffix}</output>
        <input data-vfx-number="${key}" type="range" min="${min}" max="${max}" value="${value}" data-suffix="${suffix}">
      </label>`;
    };

    return `<section class="ability-vfx-editor field" aria-label="Hiệu ứng dùng trong trận">
      <div class="content-form-section">HIỆU ỨNG TRONG TRẬN</div>
      <div class="form-grid-2">
        <label>Mẫu VFX${preset}</label>
        <label>Dạng tác động<select data-vfx-impact>${Object.entries(ABILITY_IMPACTS).map(([id, name]) =>
          `<option value="${id}" ${id === (settings.impact || "auto") ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>
      </div>
      <div class="ability-vfx-color">
        <label><input data-vfx-custom-color type="checkbox" ${settings.color ? "checked" : ""}> Dùng màu riêng</label>
        <input data-vfx-color type="color" aria-label="Màu hiệu ứng" value="${settings.color || "#ffca58"}" ${settings.color ? "" : "disabled"}>
      </div>
      <div class="ability-vfx-sliders">
        ${slider("scale", "Kích thước", "%")}
        ${slider("duration", "Thời lượng", "%")}
        ${slider("particles", "Số tia", "")}
      </div>
      <div class="ability-vfx-stage" hidden></div>
      <p class="muted" data-vfx-status role="status"></p>
      <div class="ability-vfx-buttons">
        <button type="button" class="btn btn-secondary btn-sm" data-vfx-preview>Chạy thử VFX</button>
        <button type="button" class="btn btn-ghost btn-sm" data-vfx-reset>Đặt lại</button>
      </div>
    </section>`;
  }

  function readVisual(form) {
    const panel = form.querySelector(".ability-vfx-editor");
    if (!panel) return undefined;
    const settings = {
      impact: panel.querySelector("[data-vfx-impact]").value,
      ...Object.fromEntries([...panel.querySelectorAll("[data-vfx-number]")].map(input => [input.dataset.vfxNumber, Number(input.value)])),
    };
    if (panel.querySelector("[data-vfx-custom-color]").checked) settings.color = panel.querySelector("[data-vfx-color]").value;
    return normalizeAbilityVfx(settings);
  }

  function bindVisual(form, kind) {
    const panel = form.querySelector(".ability-vfx-editor");
    if (!panel) return null;
    const colorCheck = panel.querySelector("[data-vfx-custom-color]");
    const color = panel.querySelector("[data-vfx-color]");
    const sliders = panel.querySelectorAll("[data-vfx-number]");
    const update = () => {
      color.disabled = !colorCheck.checked;
      for (const input of sliders) input.previousElementSibling.value = input.value + input.dataset.suffix;
    };
    panel.addEventListener("input", update);
    panel.querySelector("[data-vfx-reset]").onclick = () => {
      form.elements.fx_type.value = "auto";
      panel.querySelector("[data-vfx-impact]").value = "auto";
      colorCheck.checked = false;
      color.value = "#ffca58";
      for (const input of sliders) input.value = ABILITY_VFX_LIMITS[input.dataset.vfxNumber].initial;
      update();
    };
    return createAbilityVfxPreview(panel, () => ({
      kind,
      type: form.elements[kind === "tarot" ? "effect_type" : "active_type"].value,
      variant: form.elements.fx_type.value,
      config: readVisual(form),
    }));
  }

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
  if (!res.success) return showToast(res.message, "error");
  ctx.state.tarotStudioReady = res.studio_version === 1;
  ctx.state.tarotVfxReady = res.ability_vfx_version === 1;
  if (!ctx.state.tarotStudioReady) {
    setTabHtml('<div class="panel"><h3>[ XƯỞNG THẺ TAROT ]</h3><p class="content-effect-preview">Cần khởi động lại máy chủ để dùng luồng bản nháp Tarot.</p></div>');
    return;
  }
  ctx.state.cacheTarots = res.tarots || [];
  const total = ctx.state.cacheTarots.length;
  const draftCount = ctx.state.cacheTarots.filter(card => card.draft).length;

  setTabHtml(`
    <div class="panel tarot-studio">
      <div class="panel-head">
        <div>
          <h3>[ XƯỞNG THẺ TAROT ]</h3>
          <div class="muted">${total} thẻ · ${draftCount} bản nháp</div>
        </div>
        <button id="addTarotBtn" class="btn btn-primary btn-sm">+ TẠO THẺ</button>
      </div>
      <p class="content-effect-preview">Lưu nháp → Thử LV1 hoặc LV2 với bot → Phát hành cho các ván mới.</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>THẺ</th><th>TÁC ĐỘNG</th><th>HỒI CHIÊU</th><th>TRẠNG THÁI</th><th>HÀNH ĐỘNG</th></tr></thead>
          <tbody>
            ${ctx.state.cacheTarots.map(t => {
              const card = t.draft || t;
              const status = t.draft ? (t.is_published ? "Có bản nháp" : "Chưa phát hành") : "Đang dùng";
              const preview = t.draft || t.is_published ? "/" + tarotImagePath(t.id, 1, true, card) : "";
              return `<tr>
                <td><div class="tarot-studio-card">
                  ${preview ? `<img src="${preview}" alt="" loading="lazy">` : ""}
                  <div><strong>${esc(card.name)}</strong><div class="muted">#${t.id}</div></div>
                </div></td>
                <td>${esc(TAROT_TEMPLATES[card.effect_type]?.label || card.effect_type || "")}</td>
                <td class="amber-val">LV1 ${Number(card.cooldown_lv1)} · LV2 ${Number(card.cooldown_lv2)}</td>
                <td><span class="badge ${t.draft ? "badge-waiting" : "badge-online"}">${status}</span></td>
                <td class="actions-cell">
                  <button class="btn btn-secondary btn-sm" data-act="edit-tarot" data-id="${t.id}">${t.draft ? "Sửa nháp" : "Chỉnh sửa"}</button>
                  ${t.draft ? `
                    <button class="btn btn-primary btn-sm" data-tarot-action="publish" data-id="${t.id}">Phát hành</button>
                    <button class="btn btn-ghost btn-sm" data-tarot-action="discard" data-id="${t.id}">Bỏ nháp</button>`
                    : t.has_previous ? `<button class="btn btn-ghost btn-sm" data-tarot-action="rollback" data-id="${t.id}">Khôi phục</button>` : ""}
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);
  $("addTarotBtn").onclick = () => openTarotModal(null);
  document.querySelectorAll("[data-tarot-action]").forEach(button => {
    button.onclick = async () => {
      const entry = ctx.state.cacheTarots.find(t => Number(t.id) === Number(button.dataset.id));
      const action = button.dataset.tarotAction;
      const label = { publish: "Phát hành bản nháp cho ván mới", rollback: "Khôi phục bản phát hành trước", discard: "Bỏ bản nháp" }[action];
      if (!entry || !window.confirm(`${label} của thẻ #${entry.id}?`)) return;
      button.disabled = true;
      try {
        const response = await api(`/tarots/${entry.id}${action === "discard" ? "" : "/" + action}`, {
          method: action === "discard" ? "DELETE" : "POST",
          body: JSON.stringify({ editor_revision: entry.editor_revision }),
        });
        showToast(response.message, response.success ? "success" : "error");
        if (response.success) await renderTarots();
      } catch (error) {
        showToast(error.message, "error");
      } finally {
        button.disabled = false;
      }
    };
  });
}

function openTarotModal(id) {
  if (!ctx.state.tarotStudioReady) return showToast("Cần khởi động lại máy chủ để chỉnh Tarot.", "error");
  const entry = id ? ctx.state.cacheTarots.find(t => Number(t.id) === Number(id)) : null;
  const card = entry?.draft || entry;
  let disposeVisual;
  const hasArt = level => Boolean(entry?.is_published || card?.[`art_lv${level}`]);
  const artField = level => `<div class="field tarot-studio-art">
    <label for="tarotArt${level}">Ảnh LV${level}</label>
    <img id="tarotArtPreview${level}" class="content-tarot-art" alt="Xem trước LV${level}" ${hasArt(level)
      ? `src="/${tarotImagePath(entry.id, level, false, card)}"` : "hidden"}>
    <input id="tarotArt${level}" type="file" accept="image/png" ${hasArt(level) ? "" : "required"}>
    <input aria-label="Hồi chiêu LV${level} theo số lần tung" name="cooldown_lv${level}" type="number"
      min="0" max="30" value="${Number(card?.[`cooldown_lv${level}`] ?? (level === 1 ? 5 : 3))}" required>
    <small class="muted">Hồi chiêu theo số lần tung</small>
  </div>`;

  openModal(entry ? `THẺ TAROT #${entry.id}` : "TẠO BẢN NHÁP TAROT", `
    <form id="tarotForm" class="tarot-studio-form">
      <div class="content-effect-preview">${entry?.draft ? "Đang chỉnh bản nháp." : "Lưu để tạo bản nháp."} Ván thử dùng tài khoản Admin đã có nhân vật.</div>
      <div class="tarot-studio-layout">
        <div>
          <div class="field"><label>Tên thẻ<input name="name" value="${esc(card?.name || "")}" maxlength="100" required></label></div>
          <div class="form-grid-2">
            <div class="field"><label>Tác động trong trận</label>${templateSelect("effect_type", TAROT_TEMPLATES, card?.effect_type || "extra_roll")}</div>
            <div class="field"><label>Giá trị</label><input name="effect_value" type="number" required></div>
          </div>
          <p class="content-effect-preview" data-effect-preview="effect_type"></p>
          ${visualField(card || {}, ctx.state.tarotVfxReady)}
          <div class="field"><label>Mô tả trong game<textarea name="description" maxlength="1000">${esc(card?.description || "")}</textarea></label></div>
        </div>
        <section class="tarot-studio-levels" aria-label="Hai cấp thẻ">
          ${artField(1)}${artField(2)}
          <p class="muted">PNG gần tỷ lệ 2:3 · tối đa 6 MB mỗi ảnh. Hệ thống tự xuất ảnh thu nhỏ.</p>
        </section>
      </div>
      <div class="modal-footer">
        ${entry?.draft ? [1, 2].map(level => `<a class="btn btn-secondary" href="/?demo=board&amp;tarot_draft=${entry.id}&amp;tarot_level=${level}&amp;tarot_revision=${entry.editor_revision}" target="_blank" rel="noopener">Thử với bot LV${level}</a>`).join("") : ""}
        <button type="button" class="btn btn-ghost" id="tarotCloseForm">Đóng</button>
        <button type="submit" class="btn btn-primary">Lưu bản nháp</button>
      </div>
    </form>
  `, { wide: true, onClose: () => disposeVisual?.() });
  const form = $("tarotForm");
  $("tarotCloseForm").onclick = closeModal;
  bindTemplate(form, "effect_type", "effect_value", TAROT_TEMPLATES, card?.effect_value);
  disposeVisual = bindVisual(form, "tarot");

  const resizePreview = new Map();
  const readImage = file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Không đọc được ảnh đã chọn."));
    reader.readAsDataURL(file);
  });
  for (const level of [1, 2]) {
    const input = $("tarotArt" + level);
    const preview = $("tarotArtPreview" + level);
    const current = preview.getAttribute("src");
    input.onchange = () => {
      const file = input.files[0];
      preview.hidden = !current;
      if (current) preview.src = current;
      else preview.removeAttribute("src");
      resizePreview.delete(level);
      if (!file) return;
      if (file.type !== "image/png" || file.size > 6 * 1024 * 1024) {
        input.value = "";
        return showToast("Chọn ảnh PNG tối đa 6 MB.", "error");
      }
      const pending = readImage(file).then(url => {
        if (form.isConnected && input.files[0] === file) {
          preview.src = url;
          preview.hidden = false;
        }
        return url;
      }).catch(error => {
        if (input.files[0] === file) input.value = "";
        showToast(error.message, "error");
        return "";
      });
      resizePreview.set(level, pending);
    };
  }
  let busy = false;
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.fx_config = readVisual(form);
    if (entry) payload.editor_revision = entry.editor_revision;
    try {
      for (const [level, pending] of resizePreview) {
        const image = await pending;
        if (!image) return;
        payload[`image_lv${level}`] = image;
      }
      const result = await api(entry ? `/tarots/${entry.id}` : "/tarots", {
        method: entry ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      if (!result.success) return showToast(result.message, "error");
      showToast(result.message);
      if (!form.isConnected) return;
      closeModal();
      if (ctx.state.currentTab === "sprites") await loadTab("tarots");
      else await renderTarots();
      openTarotModal(result.id);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      busy = false;
      submit.disabled = false;
    }
  };
}
// ═══════════════════════════════════════════════════════════════
//  6. CHARACTERS & SKILLS
// ═══════════════════════════════════════════════════════════════
async function renderCharacters() {
  const res = await api("/characters");
  ctx.state.characterVfxReady = res.ability_vfx_version === 1;
  ctx.state.cacheCharacters = res.characters || [];

  setTabHtml(`
    <div class="panel">
      <div class="panel-head">
        <div class="muted">${ctx.state.cacheCharacters.length} nhân vật · Chọn mẫu kỹ năng, thông số và VFX</div>
        <button id="addCharacterBtn" class="btn btn-primary btn-sm">+ ĐĂNG KÝ NHÂN VẬT</button>
      </div>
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
                  <div>${skillIcon(c.passive_name, c.passive_type, "passive")}<strong>${esc(c.passive_name || "Chưa có")}</strong></div>
                  <div class="muted">${esc(PASSIVE_TEMPLATES[c.passive_type]?.label || "Không có nội tại")}</div>
                </td>
                <td>
                  <div>${skillIcon(c.active_name, c.active_type, "active")}<strong>${esc(c.active_name || "Chưa có")}</strong> <span class="amber-val">[${c.energy_cost ?? 100} Nộ]</span></div>
                  <div class="muted">${esc(ACTIVE_TEMPLATES[c.active_type]?.target || "Không có mục tiêu")}</div>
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
  $("addCharacterBtn").onclick = () => openCharacterModal(null);
}

function openCharacterModal(id) {
  const c = id ? ctx.state.cacheCharacters.find(x => Number(x.id) === Number(id)) : null;
  const data = c || {};
  let disposeVisual;
  openModal(c ? `CẤU HÌNH NHÂN VẬT: ${c.name}` : "ĐĂNG KÝ NHÂN VẬT VÀO CỬA HÀNG", `
    <form id="charForm">
      <div class="form-grid-2">
        <div class="field"><label>Mã nhân vật theo thư mục sprite</label><input name="name" value="${esc(data.name || "")}" ${c ? "readonly" : 'pattern="[A-Za-z][A-Za-z0-9_]{1,47}"'} required /></div>
        <div class="field"><label>Giá bán (Ecoin)</label><input name="price" type="number" min="0" max="1000000000" value="${Number(data.price ?? 100000)}" required /></div>
      </div>
      ${c ? "" : `<p class="content-effect-preview">Chuẩn bị atlas WebP + JSON trong assets/atlases/characters và bộ Idle PNG trong thư mục nhân vật. Mỗi trang phục có hậu tố _1, _2 hoặc _3.</p>
        <div class="form-grid-2">
          <div class="field"><label>Số trang phục đăng ký</label><select name="skin_count"><option value="1">1 · Nguyên bản</option><option value="2">2 trang phục</option><option value="3">3 trang phục</option></select></div>
          <div class="field"><label>Giới thiệu nhân vật</label><input name="description" maxlength="1000" /></div>
          ${[2, 3].map(skin => `<div class="field" hidden><label>Giá trang phục ${skin} (Ecoin)</label><input type="number" name="skin_price_${skin}" value="100000" min="0" max="1000000000" required disabled /></div>`).join("")}
        </div>`}
      <div class="content-form-section">NỘI TẠI</div>
      <div class="form-grid-2">
        <div class="field"><label>Mẫu nội tại</label>${templateSelect("passive_type", PASSIVE_TEMPLATES, data.passive_type || "none")}</div>
        <div class="field"><label>Tên nội tại</label><input name="passive_name" maxlength="100" value="${esc(data.passive_name || "")}" /></div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label>Giá trị</label><input name="passive_value" type="number" required /></div>
        <div class="field"><label>Mô tả nội tại</label><input name="passive_desc" maxlength="1000" value="${esc(data.passive_desc || "")}" /></div>
      </div>
      <p class="content-effect-preview" data-effect-preview="passive_type"></p>
      <div class="content-form-section">CHIÊU NỘ</div>
      <div class="form-grid-2">
        <div class="field"><label>Mẫu chiêu Nộ</label>${templateSelect("active_type", ACTIVE_TEMPLATES, data.active_type || "none")}</div>
        <div class="field"><label>Tên chiêu Nộ</label><input name="active_name" maxlength="100" value="${esc(data.active_name || "")}" /></div>
      </div>
      <p class="content-effect-preview" data-effect-preview="active_type"></p>
      <div class="form-grid-2">
        <div class="field"><label>Giá trị</label><input name="active_value" type="number" required /></div>
        <div class="field"><label>Nộ cần để kích hoạt</label><input name="energy_cost" type="number" min="1" max="200" value="${Number(data.energy_cost ?? 100)}" required /></div>
      </div>
      <div class="form-grid-2">
        ${visualField(data, ctx.state.characterVfxReady)}
        <div class="field"><label>Mô tả chiêu Nộ</label><textarea name="active_desc" maxlength="1000">${esc(data.active_desc || "")}</textarea></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu cấu hình</button>
      </div>
    </form>
  `, { wide: ctx.state.characterVfxReady, onClose: () => disposeVisual?.() });
  const form = $("charForm");
  bindTemplate(form, "passive_type", "passive_value", PASSIVE_TEMPLATES, data.passive_value);
  bindTemplate(form, "active_type", "active_value", ACTIVE_TEMPLATES, data.active_value);
  disposeVisual = bindVisual(form, "active");
  const skins = form.elements.skin_count;
  if (skins) skins.onchange = () => {
    for (const skin of [2, 3]) {
      const input = form.elements[`skin_price_${skin}`];
      input.disabled = Number(skins.value) < skin;
      input.closest(".field").hidden = input.disabled;
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.fx_config = readVisual(form);
    const res = await api(c ? `/characters/${c.id}` : "/characters", {
      method: c ? "PUT" : "POST",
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
