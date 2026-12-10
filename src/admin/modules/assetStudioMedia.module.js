// =============================================================================
// src/admin/modules/assetStudioMedia.module.js — Studio Audio, Weather Effects & 3D Dice Config
// =============================================================================
import { WEATHER_MODES, createWeatherEngine } from "../../utils/snowEffect.js";
import {
  DICE_SKINS,
  DICE_BTN_PRESETS,
  DICE_ARC_PRESETS,
  DICE_THROW_DIRS,
  DEFAULT_DICE_CONFIG,
  createDiceStudioPreview,
} from "../../scenes/components/PowerDiceSystem.js";

export function createAssetStudioMediaModule(ctx) {
  const { $, esc, fmtMoney, fmtDate, showToast, api, openModal, closeModal, setTabHtml } = ctx;
  const studioSubTabsHtml = (...a) => ctx.studioSubTabsHtml(...a);

// ── SUB-TAB 9: ÂM THANH & NHẠC NỀN (AUDIO STUDIO) ────────────────
let audioCategoryFilter = "all"; // all | bgm | shared | board

function fmtFileSize(bytes) {
  const b = Number(bytes || 0);
  if (!b) return "—";
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.round(b / 1024)} KB`;
}

async function renderStudioAudio() {
  const res = await api("/assets/audio");
  const tracks = res.tracks || [];
  const filtered = audioCategoryFilter === "all"
    ? tracks
    : tracks.filter(t => t.category === audioCategoryFilter);

  const countBgm = tracks.filter(t => t.category === "bgm").length;
  const countShared = tracks.filter(t => t.category === "shared").length;
  const countBoard = tracks.filter(t => t.category === "board").length;
  const customCount = tracks.filter(t => t.is_custom).length;

  const catLabel = {
    bgm: "NHẠC NỀN (BGM)",
    shared: "GIAO DIỆN",
    board: "TRONG TRẬN",
  };

  setTabHtml(`
    ${studioSubTabsHtml()}
    <div class="panel hud-box" style="margin-top:12px">
      <div class="panel-head" style="flex-wrap:wrap;gap:10px">
        <h3>[ QUẢN LÝ FILE ÂM THANH &amp; NHẠC NỀN GAME ]</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn ${audioCategoryFilter === "all" ? "btn-primary" : "btn-ghost"} btn-sm" data-audio-cat="all">Tất cả (${tracks.length})</button>
          <button class="btn ${audioCategoryFilter === "bgm" ? "btn-primary" : "btn-ghost"} btn-sm" data-audio-cat="bgm">Nhạc nền (${countBgm})</button>
          <button class="btn ${audioCategoryFilter === "shared" ? "btn-primary" : "btn-ghost"} btn-sm" data-audio-cat="shared">Giao diện (${countShared})</button>
          <button class="btn ${audioCategoryFilter === "board" ? "btn-primary" : "btn-ghost"} btn-sm" data-audio-cat="board">Trong trận (${countBoard})</button>
          <span class="badge ${customCount > 0 ? "badge-ok" : "badge-warn"}">ĐÃ TÙY CHỈNH: ${customCount}/${tracks.length}</span>
        </div>
      </div>
      <p class="muted" style="font-size:12px;margin:0 0 14px">
        &gt; Tải file <code>.mp3</code> / <code>.wav</code> / <code>.ogg</code> / <code>.m4a</code> (≤ 12MB) để thay thế trực tiếp nhạc nền hoặc hiệu ứng âm thanh trong game. Có thể chỉnh âm lượng mặc định, tắt riêng từng âm thanh và khôi phục bản gốc bất cứ lúc nào.
      </p>

      <div class="audio-studio-grid">
        ${filtered.map(t => {
          const volPct = Math.round((t.volume ?? 1) * 100);
          const audioSrc = `/${t.active_url}?v=${t.version || 1}`;
          return `
            <div class="audio-track-card ${t.is_custom ? "selected" : ""}" data-track-card="${esc(t.id)}">
              <div class="audio-card-head">
                <div>
                  <div class="audio-card-title">${esc(t.label)}</div>
                  <div class="muted" style="font-size:11px">
                    <code class="cyan-val">${esc(t.id)}</code> • ${catLabel[t.category] || t.category} • ${fmtFileSize(t.file_size)}
                  </div>
                </div>
                <span class="badge ${t.is_custom ? "badge-ok" : "badge-warn"}">
                  ${t.is_custom ? "TÙY CHỈNH" : "MẶC ĐỊNH"}
                </span>
              </div>

              <div class="muted" style="font-size:11.5px;line-height:1.4">${esc(t.desc)}</div>
              ${t.custom_name ? `<div style="font-size:11px"><span class="muted">File đang dùng:</span> <span class="ok-txt">${esc(t.custom_name)}</span></div>` : ""}

              <audio class="audio-preview-player" controls preload="none" src="${esc(audioSrc)}"></audio>

              <div class="audio-controls-row">
                <label class="audio-vol-wrap">
                  <span class="muted" style="font-size:11px">Âm lượng: <b class="cyan-val audio-vol-val">${volPct}%</b></span>
                  <input type="range" class="audio-vol-slider" min="0" max="100" value="${volPct}" />
                </label>
                <label class="audio-enable-wrap">
                  <input type="checkbox" class="audio-enable-chk" ${t.enabled ? "checked" : ""} />
                  <span>Bật</span>
                </label>
                <button type="button" class="btn btn-primary btn-sm audio-save-cfg-btn">LƯU</button>
              </div>

              <div class="audio-upload-row">
                <input type="file" class="audio-file-input" accept="audio/*,.mp3,.wav,.ogg,.m4a" />
                <button type="button" class="btn btn-ghost btn-sm audio-upload-btn">TẢI LÊN &amp; ÁP DỤNG</button>
                ${t.is_custom ? `<button type="button" class="btn btn-danger btn-sm audio-reset-btn">KHÔI PHỤC GỐC</button>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `);

  // Filter category buttons
  document.querySelectorAll("[data-audio-cat]").forEach(btn => {
    btn.addEventListener("click", () => {
      audioCategoryFilter = btn.dataset.audioCat || "all";
      renderStudioAudio();
    });
  });

  // Bind từng thẻ âm thanh
  document.querySelectorAll("[data-track-card]").forEach(card => {
    const trackId = card.dataset.trackCard;
    const slider = card.querySelector(".audio-vol-slider");
    const volVal = card.querySelector(".audio-vol-val");
    const chk = card.querySelector(".audio-enable-chk");
    const player = card.querySelector(".audio-preview-player");
    const fileInput = card.querySelector(".audio-file-input");

    if (player && slider) {
      player.volume = Number(slider.value) / 100;
      slider.addEventListener("input", () => {
        if (volVal) volVal.textContent = `${slider.value}%`;
        player.volume = Number(slider.value) / 100;
      });
    }

    card.querySelector(".audio-save-cfg-btn")?.addEventListener("click", async () => {
      try {
        const r = await api(`/assets/audio/${encodeURIComponent(trackId)}`, {
          method: "POST",
          body: JSON.stringify({
            volume: Number(slider?.value || 100) / 100,
            enabled: Boolean(chk?.checked),
          }),
        });
        showToast(r.message || "Đã lưu cấu hình âm thanh!");
      } catch (err) {
        showToast(err.message || "Lỗi lưu cấu hình âm thanh", "error");
      }
    });

    card.querySelector(".audio-upload-btn")?.addEventListener("click", async () => {
      const file = fileInput?.files?.[0];
      if (!file) {
        showToast("Vui lòng chọn file âm thanh (.mp3, .wav, .ogg, .m4a) trước!", "error");
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        showToast("File âm thanh vượt quá giới hạn 12MB!", "error");
        return;
      }
      try {
        const dataUrl = await new Promise((resolve, reject) => {
          const fr = new FileReader();
          fr.onload = () => resolve(fr.result);
          fr.onerror = () => reject(new Error("Không đọc được file"));
          fr.readAsDataURL(file);
        });
        const r = await api(`/assets/audio/${encodeURIComponent(trackId)}`, {
          method: "POST",
          body: JSON.stringify({
            data_url: dataUrl,
            file_name: file.name,
            volume: Number(slider?.value || 100) / 100,
            enabled: Boolean(chk?.checked),
          }),
        });
        showToast(r.message || "Đã thay file âm thanh thành công!");
        renderStudioAudio();
      } catch (err) {
        showToast(err.message || "Lỗi tải file âm thanh", "error");
      }
    });

    card.querySelector(".audio-reset-btn")?.addEventListener("click", async () => {
      if (!confirm("Khôi phục âm thanh này về bản gốc mặc định?")) return;
      try {
        const r = await api(`/assets/audio/${encodeURIComponent(trackId)}`, { method: "DELETE" });
        showToast(r.message || "Đã khôi phục âm thanh gốc!");
        renderStudioAudio();
      } catch (err) {
        showToast(err.message || "Lỗi khôi phục âm thanh", "error");
      }
    });
  });
}

// ── SUB-TAB 10: HIỆU ỨNG THỜI TIẾT & SỰ KIỆN VIỆT NAM + LIVE PREVIEW ─────
let _weatherPreviewBg = "board"; // "board" | "day" | "night"

async function renderStudioWeather() {
  stopSpritePreview();
  const [res, lobbyRes, mapRes] = await Promise.all([
    api("/weather"),
    api("/assets/lobby").catch(() => null),
    api("/assets/maps").catch(() => null),
  ]);
  const savedMode = res.mode || "snow";
  const savedDensity = Number(res.density || 46);

  const activeLobby = (lobbyRes?.presets || []).find(p => p.id === lobbyRes?.active_lobby_id) || lobbyRes?.presets?.[0] || null;
  const lobbyVer = activeLobby?.version ? `?v=${activeLobby.version}` : "";
  const activeDayUrl = activeLobby?.day_url ? `${activeLobby.day_url}${lobbyVer}` : "/assets/ui/lobby/background_light.png";
  const activeNightUrl = activeLobby?.night_url ? `${activeLobby.night_url}${lobbyVer}` : "/assets/ui/lobby/background_dark.png";

  const activeMap = (mapRes?.maps || []).find(m => m.id === mapRes?.active_map_id) || mapRes?.maps?.[0] || null;
  const mapVer = activeMap?.version ? `?v=${activeMap.version}` : "";
  const activeMapUrl = activeMap?.image_url ? `${activeMap.image_url}${mapVer}` : "/assets/ui/backgrounds/bg_00.png";
  const activeMapName = activeMap?.name || "Bàn Cờ";

  let previewMode = savedMode;
  let previewDensity = savedDensity;

  const basicModes = WEATHER_MODES.filter(m => m.group === "basic");
  const eventModes = WEATHER_MODES.filter(m => m.group === "event");
  const getModeLabel = (id) => WEATHER_MODES.find(x => x.id === id)?.label || id;

  const bgOptions = [
    { id: "board", label: `${activeMapName}`, url: activeMapUrl },
    { id: "day",   label: "Sảnh Ngày (Đang dùng)", url: activeDayUrl },
    { id: "night", label: "Sảnh Đêm (Đang dùng)",  url: activeNightUrl },
  ];

  const renderModeBtn = (m) => `
    <button type="button" class="btn ${previewMode === m.id ? "btn-primary" : "btn-ghost"}" data-sw-mode="${m.id}" style="text-align:left;padding:8px 11px;display:flex;flex-direction:column;gap:2px;">
      <span style="font-weight:700;font-size:12px;">${m.label}</span>
      <span style="font-size:10.5px;opacity:0.78;font-weight:400;line-height:1.3;">${m.desc}</span>
    </button>
  `;

  setTabHtml(`
    ${studioSubTabsHtml()}

    <div class="panel">
      <div class="panel-head" style="flex-wrap:wrap;gap:10px">
        <h3>[ HIỆU ỨNG THỜI TIẾT &amp; SỰ KIỆN LỚN VIỆT NAM — LIVE PREVIEW ]</h3>
        <span class="muted">đồng bộ tự động mọi Scene cho tất cả người chơi (MySQL weather_settings)</span>
      </div>

      <div style="display:grid;grid-template-columns:minmax(300px, 370px) 1fr;gap:18px;align-items:start;">
        <!-- Cột trái: Điều khiển -->
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="max-height:420px;overflow-y:auto;padding-right:4px;display:flex;flex-direction:column;gap:10px;" id="studioWeatherModeList">
            <div style="font-size:11px;font-weight:700;color:var(--cyan);letter-spacing:0.5px;">I. THỜI TIẾT CƠ BẢN</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${basicModes.map(renderModeBtn).join("")}
            </div>
            <div style="font-size:11px;font-weight:700;color:#f5c542;letter-spacing:0.5px;margin-top:4px;">II. SỰ KIỆN LỚN TRONG NĂM CỦA VIỆT NAM</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${eventModes.map(renderModeBtn).join("")}
            </div>
          </div>

          <div class="hud-box" style="padding:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;">
              <span class="muted">MẬT ĐỘ HẠT HIỆU ỨNG</span>
              <b id="swDensityVal" class="cyan-val">${previewDensity}</b>
            </div>
            <input id="swDensityRange" type="range" min="20" max="115" value="${previewDensity}" style="width:100%;accent-color:var(--cyan)" />
            <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted);margin-top:4px;">
              <span>Nhẹ (20)</span><span>Tối ưu FPS (46)</span><span>Dày (115)</span>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="swSaveBtn" class="btn btn-primary" style="flex:1">LƯU &amp; ÁP DỤNG TOÀN GAME</button>
          </div>
          <div id="swStatusHint" style="font-size:11.5px;color:var(--green);">
            ✓ Đang đồng bộ trên Server: ${esc(getModeLabel(savedMode))} • mật độ ${savedDensity}
          </div>
        </div>

        <!-- Cột phải: Bản Xem Trước Trực Tiếp -->
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <span style="font-size:12px;font-weight:700;color:var(--cyan)">[ LIVE PREVIEW ENGINE — 30 FPS ]</span>
            <div style="display:flex;gap:6px;" id="swBgSwitcher">
              ${bgOptions.map(b => `
                <button type="button" class="btn ${_weatherPreviewBg === b.id ? "btn-primary" : "btn-ghost"} btn-sm" data-sw-bg="${b.id}">
                  ${b.label}
                </button>
              `).join("")}
            </div>
          </div>

          <div id="swPreviewStage" style="position:relative;width:100%;aspect-ratio:16/9;border-radius:10px;overflow:hidden;border:1px solid #1e3a52;background:#09131f url('${(bgOptions.find(b => b.id === _weatherPreviewBg) || bgOptions[0]).url}') center/cover no-repeat;box-shadow:0 8px 28px rgba(0,0,0,0.45);">
            <canvas id="swPreviewCanvas" style="position:absolute;inset:0;width:100%;height:100%;display:block;"></canvas>
            <div id="swPreviewHud" style="position:absolute;left:10px;bottom:10px;background:rgba(6,12,20,0.78);border:1px solid rgba(56,189,248,0.35);padding:5px 11px;border-radius:6px;font-size:11px;color:#dff8ff;">
              Hiệu ứng: <b>${esc(getModeLabel(previewMode))}</b> • Mật độ: <b>${previewDensity}</b>
            </div>
          </div>
        </div>
      </div>
    </div>
  `);

  const canvas = $("swPreviewCanvas");
  const stage = $("swPreviewStage");
  const hud = $("swPreviewHud");
  const statusHint = $("swStatusHint");

  ctx.state.weatherPreviewEngine = createWeatherEngine(canvas, {
    initialMode: previewMode,
    initialDensity: previewDensity,
  });

  const syncStageSize = () => {
    if (!stage || !ctx.state.weatherPreviewEngine) return;
    const rect = stage.getBoundingClientRect();
    ctx.state.weatherPreviewEngine.resize(rect.width || 720, rect.height || 405);
  };
  syncStageSize();
  ctx.state.weatherPreviewEngine.applyConfig({ mode: previewMode, density: previewDensity }, true);

  const updateHudAndHint = () => {
    if (hud) hud.innerHTML = `Hiệu ứng: <b>${esc(getModeLabel(previewMode))}</b> • Mật độ: <b>${previewDensity}</b>`;
    if (statusHint) {
      const dirty = previewMode !== savedMode || previewDensity !== savedDensity;
      statusHint.style.color = dirty ? "#f5c542" : "var(--green)";
      statusHint.textContent = dirty
        ? "● Đang xem trước thay đổi — bấm 'LƯU & ÁP DỤNG TOÀN GAME' để phát tới người chơi."
        : `✓ Đang đồng bộ trên Server: ${getModeLabel(savedMode)} • mật độ ${savedDensity}`;
    }
  };

  document.querySelectorAll("[data-sw-mode]").forEach(btn => {
    btn.addEventListener("click", () => {
      previewMode = btn.dataset.swMode;
      document.querySelectorAll("[data-sw-mode]").forEach(b => {
        b.classList.toggle("btn-primary", b.dataset.swMode === previewMode);
        b.classList.toggle("btn-ghost", b.dataset.swMode !== previewMode);
      });
      ctx.state.weatherPreviewEngine?.applyConfig({ mode: previewMode, density: previewDensity }, true);
      updateHudAndHint();
    });
  });

  $("swDensityRange")?.addEventListener("input", (e) => {
    previewDensity = Number(e.target.value);
    if ($("swDensityVal")) $("swDensityVal").textContent = previewDensity;
    ctx.state.weatherPreviewEngine?.applyConfig({ mode: previewMode, density: previewDensity }, false);
    updateHudAndHint();
  });

  document.querySelectorAll("[data-sw-bg]").forEach(btn => {
    btn.addEventListener("click", () => {
      _weatherPreviewBg = btn.dataset.swBg;
      const found = bgOptions.find(b => b.id === _weatherPreviewBg) || bgOptions[0];
      if (stage) stage.style.backgroundImage = `url('${found.url}')`;
      document.querySelectorAll("[data-sw-bg]").forEach(b => {
        b.classList.toggle("btn-primary", b.dataset.swBg === _weatherPreviewBg);
        b.classList.toggle("btn-ghost", b.dataset.swBg !== _weatherPreviewBg);
      });
    });
  });

  $("swSaveBtn")?.addEventListener("click", async () => {
    const btn = $("swSaveBtn");
    btn.disabled = true;
    btn.textContent = "ĐANG LƯU...";
    try {
      const r = await api("/weather", {
        method: "PUT",
        body: JSON.stringify({ mode: previewMode, density: previewDensity }),
      });
      if (r.success) {
        showToast(`Đã áp dụng hiệu ứng toàn game: ${getModeLabel(r.mode)} (mật độ ${r.density})`);
        renderStudioWeather();
      } else {
        showToast(r.message || "Lỗi lưu hiệu ứng thời tiết", "error");
        btn.disabled = false;
        btn.textContent = "LƯU & ÁP DỤNG TOÀN GAME";
      }
    } catch (err) {
      showToast(err.message || "Lỗi lưu hiệu ứng thời tiết", "error");
      btn.disabled = false;
      btn.textContent = "LƯU & ÁP DỤNG TOÀN GAME";
    }
  });
}

// ── SUB-TAB 11: XÚC XẮC 3D & NÚT TUNG + THANH LỰC STUDIO ─────────
async function renderStudioDice() {
  stopSpritePreview();
  const [res, mapRes] = await Promise.all([
    api("/dice-config").catch(() => null),
    api("/assets/maps").catch(() => null),
  ]);

  const saved = { ...DEFAULT_DICE_CONFIG, ...(res?.success ? res : {}) };
  const draft = { ...saved };

  const activeMap = (mapRes?.maps || []).find(m => m.id === mapRes?.active_map_id) || mapRes?.maps?.[0] || null;
  const mapVer = activeMap?.version ? `?v=${activeMap.version}` : "";
  const activeMapUrl = activeMap?.image_url ? `${activeMap.image_url}${mapVer}` : "/assets/ui/backgrounds/bg_00.png";

  const skinList = [
    ...Object.entries(DICE_SKINS).map(([id, s]) => ({ id, label: s.label, swatch: `linear-gradient(135deg,${s.bodyLight},${s.bodyMid},${s.bodyDark})` })),
    { id: "custom", label: "Tự chọn màu", swatch: `linear-gradient(135deg,${draft.dice_custom_light},${draft.dice_custom_mid},${draft.dice_custom_dark})` },
  ];

  setTabHtml(`
    ${studioSubTabsHtml()}

    <div class="panel">
      <div class="panel-head" style="flex-wrap:wrap;gap:10px">
        <h3>[ STUDIO XÚC XẮC 3D &amp; NÚT TUNG — LIVE INTERACTIVE PREVIEW ]</h3>
        <span class="muted">lưu MySQL dice_settings • đồng bộ real-time tới mọi trận đang chơi</span>
      </div>

      <div style="display:grid;grid-template-columns:minmax(310px, 390px) 1fr;gap:18px;align-items:start;">
        <!-- Cột trái: Tùy chỉnh màu sắc (cuộn độc lập để không trôi mất Preview bên phải) -->
        <div style="display:flex;flex-direction:column;gap:12px;max-height:calc(100vh - 210px);overflow-y:auto;padding-right:6px;">

          <!-- I. SKIN XÚC XẮC 3D -->
          <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:9px;">
            <div style="font-size:11.5px;font-weight:700;color:var(--cyan);">I. MÀU SẮC / SKIN CỤC XÚC XẮC 3D</div>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;" id="diceSkinGrid">
              ${skinList.map(s => `
                <button type="button" class="btn ${draft.dice_skin === s.id ? "btn-primary" : "btn-ghost"} btn-sm" data-dice-skin="${s.id}" style="display:flex;align-items:center;gap:7px;justify-content:flex-start;padding:7px 9px;">
                  <span style="width:16px;height:16px;border-radius:4px;background:${s.swatch};border:1px solid rgba(255,255,255,0.45);flex-shrink:0;"></span>
                  <span>${esc(s.label)}</span>
                </button>
              `).join("")}
            </div>

            <div id="diceCustomColors" style="display:${draft.dice_skin === "custom" ? "grid" : "none"};grid-template-columns:repeat(4,1fr);gap:6px;padding-top:4px;border-top:1px dashed rgba(56,189,248,0.25);">
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Sáng
                <input type="color" id="dcLight" value="${draft.dice_custom_light}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Giữa
                <input type="color" id="dcMid" value="${draft.dice_custom_mid}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Tối
                <input type="color" id="dcDark" value="${draft.dice_custom_dark}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Chấm
                <input type="color" id="dcPip" value="${draft.dice_custom_pip}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
            </div>
          </div>

          <!-- II. GRADIENT NÚT BẤM 3D -->
          <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:11.5px;font-weight:700;color:#f5c542;">II. MÀU GRADIENT NÚT BẤM TUNG 3D</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;">
              ${DICE_BTN_PRESETS.map(p => `
                <button type="button" class="btn btn-ghost btn-sm" data-btn-preset="${p.id}" style="display:inline-flex;align-items:center;gap:5px;padding:5px 8px;font-size:11px;">
                  <span style="width:12px;height:12px;border-radius:50%;background:linear-gradient(180deg,${p.top},${p.mid},${p.bot});border:1px solid rgba(255,255,255,0.5);"></span>
                  ${esc(p.label)}
                </button>
              `).join("")}
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Đỉnh sáng
                <input type="color" id="btnColTop" value="${draft.btn_color_top}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Thân giữa
                <input type="color" id="btnColMid" value="${draft.btn_color_mid}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Đáy trụ
                <input type="color" id="btnColBot" value="${draft.btn_color_bot}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
            </div>
          </div>

          <!-- III. GRADIENT THANH TỤ LỰC -->
          <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:11.5px;font-weight:700;color:#34d399;">III. MÀU GRADIENT THANH TỤ LỰC CÁNH CUNG</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;">
              ${DICE_ARC_PRESETS.map(p => `
                <button type="button" class="btn btn-ghost btn-sm" data-arc-preset="${p.id}" style="display:inline-flex;align-items:center;gap:5px;padding:5px 8px;font-size:11px;">
                  <span style="width:22px;height:8px;border-radius:99px;background:linear-gradient(90deg,${p.start},${p.mid},${p.end});"></span>
                  ${esc(p.label)}
                </button>
              `).join("")}
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Lực thấp
                <input type="color" id="arcColStart" value="${draft.arc_color_start}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Lực giữa
                <input type="color" id="arcColMid" value="${draft.arc_color_mid}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
              <label style="font-size:10.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px;">Lực mạnh
                <input type="color" id="arcColEnd" value="${draft.arc_color_end}" style="width:100%;height:28px;border:none;background:none;cursor:pointer;" />
              </label>
            </div>
          </div>

          <!-- IV. HƯỚNG TUNG & VỊ TRÍ RƠI XÚC XẮC -->
          <div class="hud-box" style="padding:12px;display:flex;flex-direction:column;gap:9px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="font-size:11.5px;font-weight:700;color:#38bdf8;">IV. HƯỚNG TUNG &amp; ĐIỂM RƠI TRÊN BẢN ĐỒ</span>
              <button type="button" id="diceEditPlaceBtn" class="btn btn-ghost btn-sm" style="font-size:10.5px;padding:4px 8px;">Kéo Trên Map: TẮT</button>
            </div>

            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:5px;">
              ${DICE_THROW_DIRS.map(d => `
                <button type="button" class="btn ${draft.throw_dir === d.id ? "btn-primary" : "btn-ghost"} btn-sm" data-throw-dir="${d.id}" style="font-size:11px;padding:6px 8px;text-align:left;">
                  ${esc(d.label)}
                </button>
              `).join("")}
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;padding-top:4px;border-top:1px dashed rgba(56,189,248,0.22);">
              <label style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:2px;">
                <span style="display:flex;justify-content:space-between;"><span>Vị trí rơi ngang (X)</span><b id="diceLandXVal" class="cyan-val">${(draft.land_x * 100).toFixed(1)}%</b></span>
                <input type="range" id="diceLandXRange" min="18" max="82" step="0.5" value="${(draft.land_x * 100).toFixed(1)}" style="width:100%;accent-color:var(--cyan)" />
              </label>
              <label style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:2px;">
                <span style="display:flex;justify-content:space-between;"><span>Vị trí rơi dọc (Y)</span><b id="diceLandYVal" class="cyan-val">${(draft.land_y * 100).toFixed(1)}%</b></span>
                <input type="range" id="diceLandYRange" min="22" max="78" step="0.5" value="${(draft.land_y * 100).toFixed(1)}" style="width:100%;accent-color:var(--cyan)" />
              </label>
              <label style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:2px;">
                <span style="display:flex;justify-content:space-between;"><span>Kích thước xúc xắc</span><b id="diceScaleVal" class="cyan-val">${Math.round((draft.dice_scale || 1) * 100)}%</b></span>
                <input type="range" id="diceScaleRange" min="65" max="160" step="5" value="${Math.round((draft.dice_scale || 1) * 100)}" style="width:100%;accent-color:var(--cyan)" />
              </label>
              <div style="display:flex;gap:5px;">
                <button type="button" class="btn btn-ghost btn-sm" data-dice-scale="0.85" style="flex:1;padding:3px 6px;font-size:10.5px;">Nhỏ (85%)</button>
                <button type="button" class="btn btn-ghost btn-sm" data-dice-scale="1.0"  style="flex:1;padding:3px 6px;font-size:10.5px;">Chuẩn (100%)</button>
                <button type="button" class="btn btn-ghost btn-sm" data-dice-scale="1.25" style="flex:1;padding:3px 6px;font-size:10.5px;">Lớn (125%)</button>
              </div>
              <label style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:2px;">
                <span style="display:flex;justify-content:space-between;"><span>Khoảng cách 2 viên</span><b id="diceSpreadVal" class="cyan-val">${draft.land_spread}px</b></span>
                <input type="range" id="diceSpreadRange" min="22" max="80" step="1" value="${draft.land_spread}" style="width:100%;accent-color:var(--cyan)" />
              </label>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10.5px;color:#cbd5e1;background:rgba(15,23,42,0.6);padding:5px 8px;border-radius:6px;">
                <span id="dicePerDieReadout">V1 (${draft.die1_dx}, ${draft.die1_dy}) • V2 (${draft.die2_dx}, ${draft.die2_dy})</span>
                <button type="button" id="diceSymBtn" class="btn btn-ghost btn-sm" style="padding:2px 7px;font-size:10px;">Cân đối V1-V2</button>
              </div>
            </div>
          </div>

          <div style="display:flex;gap:8px;">
            <button type="button" id="diceSaveBtn" class="btn btn-primary" style="flex:1">LƯU &amp; ÁP DỤNG TOÀN GAME</button>
            <button type="button" id="diceResetBtn" class="btn btn-ghost btn-sm">Mặc định</button>
          </div>
          <div id="diceStatusHint" style="font-size:11.5px;color:var(--green);">
            ✓ Đang đồng bộ với cấu hình trực tiếp trên Server (Skin: ${esc(saved.dice_skin)})
          </div>
        </div>

        <!-- Cột phải: Live Interactive 3D Preview (luôn cố định sticky khi cuộn cột trái) -->
        <div style="position:sticky;top:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <span style="font-size:12px;font-weight:700;color:var(--cyan)">[ LIVE 3D PREVIEW — NHẤN GIỮ NÚT ĐỂ TỤ LỰC &amp; TUNG THỬ ]</span>
            <div style="display:flex;gap:6px;">
              <button type="button" id="diceTestNormalBtn" class="btn btn-secondary btn-sm">Tung Thử Thường</button>
              <button type="button" id="diceTestDoubleBtn" class="btn btn-primary btn-sm">Tung Thử Đôi 12</button>
            </div>
          </div>

          <div id="dicePreviewStage" style="position:relative;width:100%;aspect-ratio:16/9;border-radius:10px;overflow:hidden;border:1px solid #1e3a52;background:#09131f url('${activeMapUrl}') center/cover no-repeat;box-shadow:0 8px 28px rgba(0,0,0,0.45);">
            <canvas id="dicePreviewCanvas" style="position:absolute;inset:0;width:100%;height:100%;display:block;cursor:pointer;"></canvas>
          </div>
        </div>
      </div>
    </div>
  `);

  const canvas = $("dicePreviewCanvas");
  const stage = $("dicePreviewStage");
  const statusHint = $("diceStatusHint");

  const updatePerDieReadout = () => {
    if ($("dicePerDieReadout")) {
      $("dicePerDieReadout").textContent = `V1 (${draft.die1_dx}, ${draft.die1_dy}) • V2 (${draft.die2_dx}, ${draft.die2_dy})`;
    }
  };

  ctx.state.dicePreviewEngine = createDiceStudioPreview(canvas, draft, {
    onPickLanding: (patch) => {
      Object.assign(draft, patch);
      if (patch.land_x !== undefined) {
        const xp = (draft.land_x * 100).toFixed(1);
        if ($("diceLandXRange")) $("diceLandXRange").value = xp;
        if ($("diceLandXVal")) $("diceLandXVal").textContent = `${xp}%`;
      }
      if (patch.land_y !== undefined) {
        const yp = (draft.land_y * 100).toFixed(1);
        if ($("diceLandYRange")) $("diceLandYRange").value = yp;
        if ($("diceLandYVal")) $("diceLandYVal").textContent = `${yp}%`;
      }
      updatePerDieReadout();
      if (statusHint) {
        statusHint.style.color = "#f5c542";
        statusHint.textContent = "● Đã kéo chỉnh vị trí trên Map — bấm 'Tung Thử' hoặc 'LƯU & ÁP DỤNG TOÀN GAME'.";
      }
    },
  });
  if (stage) {
    const rect = stage.getBoundingClientRect();
    ctx.state.dicePreviewEngine.resize(rect.width || 720, rect.height || 405);
  }

  let editPlaceOn = false;
  const setEditPlace = (on) => {
    editPlaceOn = Boolean(on);
    ctx.state.dicePreviewEngine?.setEditPlacement(editPlaceOn);
    const btn = $("diceEditPlaceBtn");
    if (btn) {
      btn.textContent = editPlaceOn ? "Kéo Trên Map: BẬT" : "Kéo Trên Map: TẮT";
      btn.classList.toggle("btn-primary", editPlaceOn);
      btn.classList.toggle("btn-ghost", !editPlaceOn);
    }
  };
  $("diceEditPlaceBtn")?.addEventListener("click", () => setEditPlace(!editPlaceOn));

  document.querySelectorAll("[data-throw-dir]").forEach(btn => {
    btn.addEventListener("click", () => {
      draft.throw_dir = btn.dataset.throwDir;
      document.querySelectorAll("[data-throw-dir]").forEach(b => {
        b.classList.toggle("btn-primary", b.dataset.throwDir === draft.throw_dir);
        b.classList.toggle("btn-ghost", b.dataset.throwDir !== draft.throw_dir);
      });
      if (!editPlaceOn) setEditPlace(true);
      syncDraft();
    });
  });

  $("diceLandXRange")?.addEventListener("input", (e) => {
    draft.land_x = Number((Number(e.target.value) / 100).toFixed(3));
    if ($("diceLandXVal")) $("diceLandXVal").textContent = `${Number(e.target.value).toFixed(1)}%`;
    if (!editPlaceOn) setEditPlace(true);
    syncDraft();
  });
  $("diceLandYRange")?.addEventListener("input", (e) => {
    draft.land_y = Number((Number(e.target.value) / 100).toFixed(3));
    if ($("diceLandYVal")) $("diceLandYVal").textContent = `${Number(e.target.value).toFixed(1)}%`;
    if (!editPlaceOn) setEditPlace(true);
    syncDraft();
  });
  const applyScaleVal = (scaleNum) => {
    draft.dice_scale = Number(Math.max(0.65, Math.min(1.6, scaleNum)).toFixed(2));
    const pct = Math.round(draft.dice_scale * 100);
    if ($("diceScaleRange")) $("diceScaleRange").value = pct;
    if ($("diceScaleVal")) $("diceScaleVal").textContent = `${pct}%`;
    if (!editPlaceOn) setEditPlace(true);
    syncDraft();
  };
  $("diceScaleRange")?.addEventListener("input", (e) => applyScaleVal(Number(e.target.value) / 100));
  document.querySelectorAll("[data-dice-scale]").forEach(btn => {
    btn.addEventListener("click", () => applyScaleVal(Number(btn.dataset.diceScale)));
  });

  $("diceSpreadRange")?.addEventListener("input", (e) => {
    draft.land_spread = Number(e.target.value);
    draft.die1_dx = -draft.land_spread;
    draft.die1_dy = -Math.round(draft.land_spread * 0.48);
    draft.die2_dx = draft.land_spread;
    draft.die2_dy = Math.round(draft.land_spread * 0.48);
    if ($("diceSpreadVal")) $("diceSpreadVal").textContent = `${draft.land_spread}px`;
    updatePerDieReadout();
    if (!editPlaceOn) setEditPlace(true);
    syncDraft();
  });

  $("diceSymBtn")?.addEventListener("click", () => {
    const sp = Number(draft.land_spread || 36);
    draft.die1_dx = -sp;
    draft.die1_dy = -Math.round(sp * 0.48);
    draft.die2_dx = sp;
    draft.die2_dy = Math.round(sp * 0.48);
    updatePerDieReadout();
    if (!editPlaceOn) setEditPlace(true);
    syncDraft();
  });

  const syncDraft = () => {
    ctx.state.dicePreviewEngine?.setConfig(draft);
    if (statusHint) {
      statusHint.style.color = "#f5c542";
      statusHint.textContent = "● Đang xem trước thay đổi — bấm 'LƯU & ÁP DỤNG TOÀN GAME' để phát tới người chơi.";
    }
  };

  document.querySelectorAll("[data-dice-skin]").forEach(btn => {
    btn.addEventListener("click", () => {
      draft.dice_skin = btn.dataset.diceSkin;
      document.querySelectorAll("[data-dice-skin]").forEach(b => {
        b.classList.toggle("btn-primary", b.dataset.diceSkin === draft.dice_skin);
        b.classList.toggle("btn-ghost", b.dataset.diceSkin !== draft.dice_skin);
      });
      if ($("diceCustomColors")) {
        $("diceCustomColors").style.display = draft.dice_skin === "custom" ? "grid" : "none";
      }
      syncDraft();
    });
  });

  const bindColor = (id, key) => {
    $(id)?.addEventListener("input", (e) => {
      draft[key] = e.target.value;
      syncDraft();
    });
  };
  bindColor("dcLight", "dice_custom_light");
  bindColor("dcMid",   "dice_custom_mid");
  bindColor("dcDark",  "dice_custom_dark");
  bindColor("dcPip",   "dice_custom_pip");
  bindColor("btnColTop", "btn_color_top");
  bindColor("btnColMid", "btn_color_mid");
  bindColor("btnColBot", "btn_color_bot");
  bindColor("arcColStart", "arc_color_start");
  bindColor("arcColMid",   "arc_color_mid");
  bindColor("arcColEnd",   "arc_color_end");

  document.querySelectorAll("[data-btn-preset]").forEach(btn => {
    btn.addEventListener("click", () => {
      const p = DICE_BTN_PRESETS.find(x => x.id === btn.dataset.btnPreset);
      if (!p) return;
      draft.btn_color_top = p.top;
      draft.btn_color_mid = p.mid;
      draft.btn_color_bot = p.bot;
      if ($("btnColTop")) $("btnColTop").value = p.top;
      if ($("btnColMid")) $("btnColMid").value = p.mid;
      if ($("btnColBot")) $("btnColBot").value = p.bot;
      syncDraft();
    });
  });

  document.querySelectorAll("[data-arc-preset]").forEach(btn => {
    btn.addEventListener("click", () => {
      const p = DICE_ARC_PRESETS.find(x => x.id === btn.dataset.arcPreset);
      if (!p) return;
      draft.arc_color_start = p.start;
      draft.arc_color_mid   = p.mid;
      draft.arc_color_end   = p.end;
      if ($("arcColStart")) $("arcColStart").value = p.start;
      if ($("arcColMid"))   $("arcColMid").value   = p.mid;
      if ($("arcColEnd"))   $("arcColEnd").value   = p.end;
      syncDraft();
    });
  });

  $("diceTestNormalBtn")?.addEventListener("click", () => {
    setEditPlace(false);
    ctx.state.dicePreviewEngine?.testRoll(false);
  });
  $("diceTestDoubleBtn")?.addEventListener("click", () => {
    setEditPlace(false);
    ctx.state.dicePreviewEngine?.testRoll(true);
  });

  $("diceResetBtn")?.addEventListener("click", () => {
    Object.assign(draft, DEFAULT_DICE_CONFIG);
    renderStudioDice();
  });

  $("diceSaveBtn")?.addEventListener("click", async () => {
    const btn = $("diceSaveBtn");
    btn.disabled = true;
    btn.textContent = "ĐANG LƯU...";
    try {
      const r = await api("/dice-config", {
        method: "PUT",
        body: JSON.stringify(draft),
      });
      if (r.success) {
        showToast("Đã lưu & đồng bộ Xúc Xắc 3D + Nút Tung tới toàn bộ người chơi!");
        renderStudioDice();
      } else {
        showToast(r.message || "Lỗi lưu cấu hình xúc xắc", "error");
        btn.disabled = false;
        btn.textContent = "LƯU & ÁP DỤNG TOÀN GAME";
      }
    } catch (err) {
      showToast(err.message || "Lỗi lưu cấu hình xúc xắc", "error");
      btn.disabled = false;
      btn.textContent = "LƯU & ÁP DỤNG TOÀN GAME";
    }
  });
}

  return {
    renderStudioAudio,
    renderStudioWeather,
    renderStudioDice,
  };
}
