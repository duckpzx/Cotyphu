// =============================================================================
// src/admin/modules/assetStudio.module.js — Asset & Sprite Studio (NPCs, Skins, Tarots, BGs, Orbs, Maps, Lobby, Scenes)
// =============================================================================
import { tarotImagePath } from "../../utils/tarotLevel.js";
import { BOARD_LIMITS, BOARD_ROLES, CHEST_EFFECTS, boardCellRole, validateBoardPath, validateChestWeights } from "../../shared/boardLayout.js";
import { createMapDraft, isMapCellCount, isMapCellPlaced, resizeMapDraft } from "./mapLayoutDraft.js";

export function createAssetStudioModule(ctx) {
  const { $, esc, fmtMoney, fmtDate, showToast, api, openModal, closeModal, setTabHtml } = ctx;
  const loadTab = (...a) => ctx.loadTab(...a);
  const renderStudioAudio = (...a) => ctx.renderStudioAudio(...a);
  const renderStudioWeather = (...a) => ctx.renderStudioWeather(...a);
  const renderStudioDice = (...a) => ctx.renderStudioDice(...a);

// ═══════════════════════════════════════════════════════════════
//  10. ASSET & SPRITE STUDIO (NPC / SKINS / TAROTS / BACKGROUNDS)
// ═══════════════════════════════════════════════════════════════

let spritePreviewTimer = null;
// npcs | skins | tarots | backgrounds | orbs | maps
let cacheSkins = [];
let cacheBackgrounds = [];
let cacheOrbs = [];
const MAP_BACKUP_KEY = "cotyphu_map_coords_backup";
const MAP_MANUAL_BACKUP_KEY = "cotyphu_map_coords_manual_backup";
let mapEditorState = {
  editingId: null,
  sourceMapId: null,
  name: "",
  imageUrl: "/assets/scenes/bg_board_default.jpg",
  pickedImageDataUrl: null,
  boardPath: [],
  defaultBoardPath: [],
  selectedCell: 0,
  autoAdvance: false,
  maps: [],
  activeMapId: "default",
  chestWeights: validateChestWeights(),
  undoStack: [],
  redoStack: [],
};

function clonePath(arr) {
  return (arr || []).map((c, index) => ({ ...c, index, role: boardCellRole({ ...c, index }, arr.length) }));
}

function mapCellOptions() {
  return mapEditorState.boardPath.map(c => `<option value="${c.index}">Ô #${c.index}${c.role !== "land" ? ` · ${BOARD_ROLES[c.role]}` : ""}${isMapCellPlaced(c) ? "" : " · Chưa đặt"}</option>`).join("");
}

function pushMapUndoSnapshot(reason = "") {
  if (!mapEditorState.boardPath?.length) return;
  mapEditorState.undoStack.push({
    boardPath: clonePath(mapEditorState.boardPath),
    chestWeights: { ...mapEditorState.chestWeights },
    selectedCell: mapEditorState.selectedCell,
    reason,
  });
  if (mapEditorState.undoStack.length > 60) mapEditorState.undoStack.shift();
  mapEditorState.redoStack = [];
  updateMapHistoryButtons();
}

function autoBackupMapCoords(key = MAP_BACKUP_KEY) {
  try {
    if (!mapEditorState.boardPath?.length) return;
    localStorage.setItem(key, JSON.stringify({
      saved_at: new Date().toISOString(),
      name: $("mapNameInput")?.value?.trim() || mapEditorState.name || "Auto-backup",
      board_path: clonePath(mapEditorState.boardPath),
      selected_cell: mapEditorState.selectedCell,
      chest_weights: mapEditorState.chestWeights,
    }));
  } catch (_) {}
}

function updateMapHistoryButtons() {
  if ($("mapUndoBtn")) {
    $("mapUndoBtn").disabled = mapEditorState.undoStack.length === 0;
    $("mapUndoBtn").textContent = `↶ Hoàn tác (${mapEditorState.undoStack.length})`;
  }
  if ($("mapRedoBtn")) {
    $("mapRedoBtn").disabled = mapEditorState.redoStack.length === 0;
    $("mapRedoBtn").textContent = `↷ Làm lại (${mapEditorState.redoStack.length})`;
  }
}

function performMapUndo() {
  if (!mapEditorState.undoStack.length) return showToast("Không có bước nào để hoàn tác", "error");
  mapEditorState.redoStack.push({
    boardPath: clonePath(mapEditorState.boardPath),
    chestWeights: { ...mapEditorState.chestWeights },
    selectedCell: mapEditorState.selectedCell,
  });
  const snap = mapEditorState.undoStack.pop();
  mapEditorState.boardPath = snap.boardPath;
  mapEditorState.chestWeights = snap.chestWeights || mapEditorState.chestWeights;
  mapEditorState.selectedCell = snap.selectedCell;
  syncSelectedCellInputs();
  drawMapPinsAndPath();
  autoBackupMapCoords();
  updateMapHistoryButtons();
  showToast(`↶ Đã hoàn tác (Ctrl+Z) — còn ${mapEditorState.undoStack.length} bước`);
}

function performMapRedo() {
  if (!mapEditorState.redoStack.length) return;
  mapEditorState.undoStack.push({
    boardPath: clonePath(mapEditorState.boardPath),
    chestWeights: { ...mapEditorState.chestWeights },
    selectedCell: mapEditorState.selectedCell,
  });
  const snap = mapEditorState.redoStack.pop();
  mapEditorState.boardPath = snap.boardPath;
  mapEditorState.chestWeights = snap.chestWeights || mapEditorState.chestWeights;
  mapEditorState.selectedCell = snap.selectedCell;
  syncSelectedCellInputs();
  drawMapPinsAndPath();
  autoBackupMapCoords();
  updateMapHistoryButtons();
  showToast("↷ Đã làm lại (Ctrl+Y)");
}
let lobbyStudioState = {
  presets: [],
  activeId: "default",
  previewId: null,
  editingId: null,
  editingName: "",
  timeMode: "auto",
  fixedHour: 12,
  simHour: new Date().getHours() + new Date().getMinutes() / 60,
  previewDayUrl: "/assets/ui/lobby/background_light.png",
  previewNightUrl: "/assets/ui/lobby/background_dark.png",
  pickedDayDataUrl: null,
  pickedNightDataUrl: null,
  islands: [],
  defaultIslands: [],
  selectedIslandKey: "play",
};
let sceneEditorState = {
  sceneType: "rating", // rating | lab
  editingId: null,
  name: "",
  imageUrl: "/assets/scenes/bg_rating_default.png",
  pickedImageDataUrl: null,
  spots: [],
  defaultSpots: [],
  selectedSpotIdx: 0,
  presets: [],
  activeId: "default",
};

let spriteStudioState = {
  slot: "monster",
  mode: "idle", // idle | attack
  idleDataUrls: [],
  attackDataUrls: [],
  fps: 12,
  scale: 1,
  frameIdx: 0,
  playing: true,
};

let skinStudioState = {
  skinId: null,
  mode: "idle", // idle | run | hurt
  idleDataUrls: [],
  runDataUrls: [],
  hurtDataUrls: [],
  fps: 12,
  frameIdx: 0,
  playing: true,
};

function stopSpritePreview() {
  if (spritePreviewTimer) {
    clearInterval(spritePreviewTimer);
    spritePreviewTimer = null;
  }
  if (ctx.state.weatherPreviewEngine) {
    ctx.state.weatherPreviewEngine.destroy();
    ctx.state.weatherPreviewEngine = null;
  }
  if (ctx.state.dicePreviewEngine) {
    ctx.state.dicePreviewEngine.destroy();
    ctx.state.dicePreviewEngine = null;
  }
}

function naturalSortFiles(files) {
  return [...files].sort((a, b) =>
    (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, undefined, {
      numeric: true,
      sensitivity: "base",
    })
  );
}

function readFilesAsDataUrls(files) {
  return Promise.all(
    files.map(file => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error(`Không đọc được file ${file.name}`));
      reader.readAsDataURL(file);
    }))
  );
}

function startStudioAnimLoop(stateObj, getFramesFn, imgId = "studioPreviewImg", hudId = "studioFrameHud", useScale = true) {
  stopSpritePreview();
  const renderFrame = () => {
    const imgEl = $(imgId);
    const hudEl = $(hudId);
    if (!imgEl || !hudEl) return stopSpritePreview();

    const list = getFramesFn();
    if (!list || !list.length) {
      hudEl.textContent = "CHƯA CÓ ẢNH";
      return;
    }

    const idx = stateObj.frameIdx % list.length;
    imgEl.src = list[idx];
    if (useScale) imgEl.style.transform = `scale(${stateObj.scale || 1})`;
    hudEl.textContent = `${stateObj.mode.toUpperCase()} • ${String(idx + 1).padStart(2, "0")}/${String(list.length).padStart(2, "0")} • ${stateObj.fps} FPS`;

    if (stateObj.playing) {
      stateObj.frameIdx = (idx + 1) % list.length;
    }
  };

  renderFrame();
  const intervalMs = Math.max(33, Math.round(1000 / (stateObj.fps || 12)));
  spritePreviewTimer = setInterval(renderFrame, intervalMs);
}

function studioSubTabsHtml() {
  const tabs = [
    { key: "npcs", label: "01. NPC & Rương Kho Báu" },
    { key: "skins", label: "02. Nhân vật & Trang phục" },
    { key: "tarots", label: "03. Ảnh Thẻ bài Tarot" },
    { key: "backgrounds", label: "04. Phông nền" },
    { key: "orbs", label: "05. Tinh Cầu (Orbs)" },
    { key: "maps", label: "06. Bản đồ Game" },
    { key: "lobby", label: "07. Sảnh Chờ Ngày/Đêm" },
    { key: "scenes", label: "08. BXH & Nghiên Cứu" },
    { key: "audio", label: "09. Âm Thanh & Nhạc Nền" },
    { key: "weather", label: "10. Thời Tiết & Sự Kiện VN" },
    { key: "dice", label: "11. Xúc Xắc 3D & Nút Tung" },
  ];
  return `
    <div class="subtab-bar">
      ${tabs.map(t => `
        <button class="btn ${ctx.state.studioSubTab === t.key ? "btn-primary" : "btn-secondary"} btn-sm" data-act="studio-subtab" data-sub="${t.key}">
          ${t.label}
        </button>
      `).join("")}
    </div>
  `;
}

async function renderSpriteStudio() {
  stopSpritePreview();
  if (ctx.state.studioSubTab === "npcs") return renderStudioNpcs();
  if (ctx.state.studioSubTab === "skins") return renderStudioSkins();
  if (ctx.state.studioSubTab === "tarots") return renderStudioTarots();
  if (ctx.state.studioSubTab === "backgrounds") return renderStudioBackgrounds();
  if (ctx.state.studioSubTab === "orbs") return renderStudioOrbs();
  if (ctx.state.studioSubTab === "maps") return renderStudioMaps();
  if (ctx.state.studioSubTab === "lobby") return renderStudioLobby();
  if (ctx.state.studioSubTab === "scenes") return renderStudioScenes();
  if (ctx.state.studioSubTab === "audio") return renderStudioAudio();
  if (ctx.state.studioSubTab === "weather") return renderStudioWeather();
  if (ctx.state.studioSubTab === "dice") return renderStudioDice();
}

// ── SUB-TAB 1: NPC (QUÁI VẬT & THẦY GIÁO) ───────────────────────
async function renderStudioNpcs() {
  const res = await api("/assets/npcs");
  const npcs = res.npcs || {};
  const activeNpc = npcs[spriteStudioState.slot] || npcs.monster;

  // Luôn nạp đủ toàn bộ frame (cả mặc định 16-18 frames lẫn custom) để Demo chạy hoạt ảnh mượt ngay!
  if (spriteStudioState.idleDataUrls.length === 0 && activeNpc) {
    spriteStudioState.fps = Number(activeNpc.fps || 12);
    spriteStudioState.scale = Number(activeNpc.scale || 1);
    spriteStudioState.idleDataUrls = [...(activeNpc.preview_idle_frames || [])];
    spriteStudioState.attackDataUrls = [...(activeNpc.preview_attack_frames || [])];
    spriteStudioState.frameIdx = 0;
  }

  const slotCardsHtml = ["monster", "teacher", "treasure"].map(slotKey => {
    const npc = npcs[slotKey];
    if (!npc) return "";
    const isSelected = spriteStudioState.slot === slotKey;
    return `
      <div class="panel" style="margin-bottom:0;${isSelected ? "border-color:var(--green)" : ""}">
        <div class="panel-head">
          <h3>[ ${esc(npc.label)} ]</h3>
          ${npc.is_custom
            ? `<span class="badge badge-online">[CUSTOM • ${npc.preview_idle_frames.length} IDLE${npc.preview_attack_frames.length ? ` / ${npc.preview_attack_frames.length} ATK` : ""}]</span>`
            : `<span class="badge badge-offline">[DEFAULT • ${npc.preview_idle_frames.length} FRAMES]</span>`}
        </div>
        <div style="display:flex;gap:14px;align-items:center">
          <div class="sprite-stage" style="width:92px;height:92px">
            <img src="${esc(npc.preview_url)}" alt="${esc(npc.name)}" />
          </div>
          <div style="flex:1;min-width:0">
            <div><strong>${esc(npc.name)}</strong></div>
            <div class="muted">FPS: ${npc.fps} • Scale: ${npc.scale}x</div>
            <div class="muted" style="margin-top:4px;word-break:break-all">${npc.is_custom ? `${esc(npc.disk_folder)}/` : "Đang dùng asset mặc định"}</div>
            <div class="actions-cell" style="margin-top:10px">
              <button class="btn ${isSelected ? "btn-primary" : "btn-secondary"} btn-sm" data-act="select-npc-slot" data-slot="${slotKey}">
                ${isSelected ? "ĐANG CHỈNH SỬA" : "CHỌN THAY ẢNH"}
              </button>
              ${npc.is_custom ? `<button class="btn btn-danger btn-sm" data-act="reset-npc-slot" data-slot="${slotKey}">Khôi phục gốc</button>` : ""}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  const hasAttackSlot = activeNpc?.animations?.includes("attack");

  setTabHtml(`
    ${studioSubTabsHtml()}
    <div class="sprite-card-grid">${slotCardsHtml}</div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ LIVE DEMO &amp; UPLOAD: ${esc(activeNpc?.label || spriteStudioState.slot)} ]</h3>
        <span class="muted">Tự nhận diện folder Idle / Attack và ghi file thật vào ổ cứng</span>
      </div>

      <div class="studio-layout">
        <div>
          <div class="sprite-stage">
            <img id="studioPreviewImg" src="${esc(activeNpc?.preview_url || "")}" alt="Live Demo" />
            <div class="sprite-stage-hud"><span id="studioFrameHud">LOADING...</span></div>
          </div>
          <div class="toolbar" style="margin-top:8px;justify-content:center">
            <button id="studioModeIdleBtn" class="btn ${spriteStudioState.mode === "idle" ? "btn-primary" : "btn-secondary"} btn-sm">IDLE (${spriteStudioState.idleDataUrls.length})</button>
            ${hasAttackSlot ? `<button id="studioModeAtkBtn" class="btn ${spriteStudioState.mode === "attack" ? "btn-primary" : "btn-secondary"} btn-sm">ATTACK (${spriteStudioState.attackDataUrls.length})</button>` : ""}
            <button id="studioPlayToggleBtn" class="btn btn-ghost btn-sm">${spriteStudioState.playing ? "" : "▶"}</button>
          </div>
        </div>

        <div class="studio-controls">
          <div class="drop-zone">
            <div style="font-weight:700;color:var(--green);margin-bottom:6px">CÁCH 1: CHỌN CẢ THƯ MỤC NHÂN VẬT</div>
            <div class="muted" style="margin-bottom:8px">Chọn thư mục chứa <code>Idle</code> / <code>Attacking</code> (hoặc chứa toàn ảnh Idle). Tự động tách và sắp xếp đúng thứ tự frame.</div>
            <input id="studioFolderInput" type="file" webkitdirectory directory multiple accept="image/png,image/webp,image/jpeg" />
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label>CÁCH 2: CHỌN NHIỀU ẢNH IDLE (.PNG)</label>
              <input id="studioIdleFilesInput" type="file" multiple accept="image/png,image/webp,image/jpeg" />
            </div>
            ${hasAttackSlot ? `
              <div class="field">
                <label>CHỌN NHIỀU ẢNH ATTACK (.PNG)</label>
                <input id="studioAttackFilesInput" type="file" multiple accept="image/png,image/webp,image/jpeg" />
              </div>
            ` : `<div></div>`}
          </div>

          <div class="field">
            <label>TÊN HIỂN THỊ NPC</label>
            <input id="studioNpcNameInput" value="${esc(activeNpc?.name || "")}" />
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label>TỐC ĐỘ FPS (<span id="studioFpsVal">${spriteStudioState.fps}</span>)</label>
              <input id="studioFpsRange" type="range" min="6" max="24" step="1" value="${spriteStudioState.fps}" />
            </div>
            <div class="field">
              <label>TỈ LỆ SCALE (<span id="studioScaleVal">${spriteStudioState.scale}</span>x)</label>
              <input id="studioScaleRange" type="range" min="0.4" max="2.0" step="0.05" value="${spriteStudioState.scale}" />
            </div>
          </div>

          <div class="toolbar">
            <button id="studioSaveBtn" class="btn btn-primary">LƯU &amp; GHI VÀO Ổ CỨNG DỰ ÁN</button>
            <span class="muted">Lưu vào <code>assets/custom/npcs/${esc(spriteStudioState.slot)}/</code></span>
          </div>
        </div>
      </div>
    </div>
  `);

  const getNpcFrames = () =>
    spriteStudioState.mode === "attack" && spriteStudioState.attackDataUrls.length > 0
      ? spriteStudioState.attackDataUrls
      : spriteStudioState.idleDataUrls;

  const refreshNpcBtns = () => {
    if ($("studioModeIdleBtn")) {
      $("studioModeIdleBtn").textContent = `IDLE (${spriteStudioState.idleDataUrls.length})`;
      $("studioModeIdleBtn").className = `btn ${spriteStudioState.mode === "idle" ? "btn-primary" : "btn-secondary"} btn-sm`;
    }
    if ($("studioModeAtkBtn")) {
      $("studioModeAtkBtn").textContent = `ATTACK (${spriteStudioState.attackDataUrls.length})`;
      $("studioModeAtkBtn").className = `btn ${spriteStudioState.mode === "attack" ? "btn-primary" : "btn-secondary"} btn-sm`;
    }
  };

  $("studioFolderInput").onchange = async (e) => {
    const allImages = naturalSortFiles([...(e.target.files || [])].filter(f => /\.(png|webp|jpe?g)$/i.test(f.name)));
    if (!allImages.length) return showToast("Không tìm thấy ảnh PNG/WebP/JPG trong thư mục!", "error");
    const idleFiles = [], atkFiles = [], fallbackFiles = [];
    for (const f of allImages) {
      const rel = (f.webkitRelativePath || f.name).toLowerCase();
      if (/attack|shoot|slash|cast|throw|greet/i.test(rel)) atkFiles.push(f);
      else if (/idle|stand|blink|breath/i.test(rel)) idleFiles.push(f);
      else fallbackFiles.push(f);
    }
    const finalIdle = idleFiles.length > 0 ? idleFiles.slice(0, 60) : fallbackFiles.slice(0, 60);
    const finalAtk = hasAttackSlot ? atkFiles.slice(0, 60) : [];
    spriteStudioState.idleDataUrls = await readFilesAsDataUrls(finalIdle);
    spriteStudioState.attackDataUrls = finalAtk.length ? await readFilesAsDataUrls(finalAtk) : [];
    spriteStudioState.frameIdx = 0;
    spriteStudioState.mode = "idle";
    refreshNpcBtns();
    startStudioAnimLoop(spriteStudioState, getNpcFrames);
    showToast(`Đã nạp Demo: ${spriteStudioState.idleDataUrls.length} Idle${finalAtk.length ? ` + ${spriteStudioState.attackDataUrls.length} Attack` : ""}`);
  };

  $("studioIdleFilesInput").onchange = async (e) => {
    const files = naturalSortFiles([...(e.target.files || [])]).slice(0, 60);
    if (!files.length) return;
    spriteStudioState.idleDataUrls = await readFilesAsDataUrls(files);
    spriteStudioState.frameIdx = 0;
    spriteStudioState.mode = "idle";
    refreshNpcBtns();
    startStudioAnimLoop(spriteStudioState, getNpcFrames);
  };

  if ($("studioAttackFilesInput")) {
    $("studioAttackFilesInput").onchange = async (e) => {
      const files = naturalSortFiles([...(e.target.files || [])]).slice(0, 60);
      if (!files.length) return;
      spriteStudioState.attackDataUrls = await readFilesAsDataUrls(files);
      spriteStudioState.frameIdx = 0;
      spriteStudioState.mode = "attack";
      refreshNpcBtns();
      startStudioAnimLoop(spriteStudioState, getNpcFrames);
    };
  }

  $("studioModeIdleBtn").onclick = () => {
    spriteStudioState.mode = "idle"; spriteStudioState.frameIdx = 0;
    refreshNpcBtns(); startStudioAnimLoop(spriteStudioState, getNpcFrames);
  };
  if ($("studioModeAtkBtn")) {
    $("studioModeAtkBtn").onclick = () => {
      spriteStudioState.mode = "attack"; spriteStudioState.frameIdx = 0;
      refreshNpcBtns(); startStudioAnimLoop(spriteStudioState, getNpcFrames);
    };
  }
  $("studioPlayToggleBtn").onclick = () => {
    spriteStudioState.playing = !spriteStudioState.playing;
    $("studioPlayToggleBtn").textContent = spriteStudioState.playing ? "" : "▶";
  };
  $("studioFpsRange").oninput = (e) => {
    spriteStudioState.fps = Number(e.target.value);
    $("studioFpsVal").textContent = spriteStudioState.fps;
    startStudioAnimLoop(spriteStudioState, getNpcFrames);
  };
  $("studioScaleRange").oninput = (e) => {
    spriteStudioState.scale = Number(e.target.value);
    $("studioScaleVal").textContent = spriteStudioState.scale;
    if ($("studioPreviewImg")) $("studioPreviewImg").style.transform = `scale(${spriteStudioState.scale})`;
  };

  $("studioSaveBtn").onclick = async () => {
    const idlePayload = spriteStudioState.idleDataUrls.filter(u => String(u).startsWith("data:image/"));
    const atkPayload = spriteStudioState.attackDataUrls.filter(u => String(u).startsWith("data:image/"));
    if (!idlePayload.length && !atkPayload.length) {
      return showToast("Hãy chọn thư mục hoặc ảnh PNG mới trước khi bấm Lưu!", "error");
    }
    const btn = $("studioSaveBtn");
    btn.disabled = true; btn.textContent = "ĐANG GHI FILE...";
    try {
      const saveRes = await api(`/assets/npcs/${spriteStudioState.slot}/upload`, {
        method: "POST",
        body: JSON.stringify({
          name: $("studioNpcNameInput").value.trim(),
          fps: spriteStudioState.fps,
          scale: spriteStudioState.scale,
          idle_frames: idlePayload,
          attack_frames: atkPayload,
        }),
      });
      if (!saveRes.success) return showToast(saveRes.message, "error");
      showToast(saveRes.message);
      spriteStudioState.idleDataUrls = [];
      spriteStudioState.attackDataUrls = [];
      renderStudioNpcs();
    } finally {
      btn.disabled = false; btn.textContent = "LƯU & GHI VÀO Ổ CỨNG DỰ ÁN";
    }
  };

  startStudioAnimLoop(spriteStudioState, getNpcFrames);
}

// ── SUB-TAB 2: NHÂN VẬT & TRANG PHỤC (SKINS 1-3) ────────────────
async function renderStudioSkins() {
  const res = await api("/assets/skins");
  cacheSkins = res.skins || [];
  if (!skinStudioState.skinId && cacheSkins.length) {
    skinStudioState.skinId = cacheSkins[0].skin_id;
  }
  const activeSkin = cacheSkins.find(s => s.skin_id === Number(skinStudioState.skinId)) || cacheSkins[0];

  if (activeSkin && skinStudioState.idleDataUrls.length === 0) {
    skinStudioState.idleDataUrls = [...(activeSkin.preview_idle_frames || [])];
    skinStudioState.runDataUrls = [...(activeSkin.preview_run_frames || [])];
    skinStudioState.hurtDataUrls = [...(activeSkin.preview_hurt_frames || [])];
    skinStudioState.frameIdx = 0;
  }

  setTabHtml(`
    ${studioSubTabsHtml()}

    ${activeSkin ? `
      <div class="panel">
        <div class="panel-head">
          <h3>[ LIVE DEMO &amp; THAY TRANG PHỤC: ${esc(activeSkin.character_name)} — SKIN ${activeSkin.skin_number} ]</h3>
          <div class="actions-cell">
            ${activeSkin.has_backup ? `<button class="btn btn-danger btn-sm" data-act="reset-skin-slot" data-id="${activeSkin.skin_id}">↩ Khôi phục ảnh gốc</button>` : ""}
          </div>
        </div>

        <div class="studio-layout">
          <div>
            <div class="sprite-stage">
              <img id="skinPreviewImg" src="${esc(activeSkin.preview_url)}" alt="${esc(activeSkin.character_name)}" />
              <div class="sprite-stage-hud"><span id="skinFrameHud">LOADING...</span></div>
            </div>
            <div class="toolbar" style="margin-top:8px;justify-content:center">
              <button id="skinModeIdleBtn" class="btn ${skinStudioState.mode === "idle" ? "btn-primary" : "btn-secondary"} btn-sm">IDLE (${skinStudioState.idleDataUrls.length})</button>
              <button id="skinModeRunBtn" class="btn ${skinStudioState.mode === "run" ? "btn-primary" : "btn-secondary"} btn-sm">RUN (${skinStudioState.runDataUrls.length})</button>
              <button id="skinModeHurtBtn" class="btn ${skinStudioState.mode === "hurt" ? "btn-primary" : "btn-secondary"} btn-sm">HURT (${skinStudioState.hurtDataUrls.length})</button>
              <button id="skinPlayBtn" class="btn btn-ghost btn-sm">${skinStudioState.playing ? "" : "▶"}</button>
            </div>
          </div>

          <div class="studio-controls">
            <div class="drop-zone">
              <div style="font-weight:700;color:var(--green);margin-bottom:6px">CHỌN CẢ THƯ MỤC SKIN (TỰ TÁCH IDLE / RUN / HURT)</div>
              <div class="muted" style="margin-bottom:8px">Chọn thư mục <code>PNG Sequences</code> của nhân vật bất kỳ — hệ thống tự nhận diện <code>Idle</code>, <code>Run Throwing</code>/<code>Running</code>, <code>Hurt</code> và tự sao lưu bản gốc trước khi ghi đè!</div>
              <input id="skinFolderInput" type="file" webkitdirectory directory multiple accept="image/png,image/webp,image/jpeg" />
            </div>

            <div class="form-grid-2">
              <div class="field"><label>HOẶC CHỌN ẢNH IDLE</label><input id="skinIdleInput" type="file" multiple accept="image/png,image/webp,image/jpeg" /></div>
              <div class="field"><label>HOẶC CHỌN ẢNH RUN</label><input id="skinRunInput" type="file" multiple accept="image/png,image/webp,image/jpeg" /></div>
            </div>
            <div class="form-grid-2">
              <div class="field"><label>HOẶC CHỌN ẢNH HURT</label><input id="skinHurtInput" type="file" multiple accept="image/png,image/webp,image/jpeg" /></div>
              <div class="field"><label>GIÁ BÁN SKIN (ECOIN)</label><input id="skinPriceInput" type="number" min="0" value="${activeSkin.price}" /></div>
            </div>

            <div class="toolbar">
              <button id="skinSaveBtn" class="btn btn-primary">LƯU TRANG PHỤC &amp; GIÁ VÀO GAME</button>
              <span class="muted"><code>${esc(activeSkin.disk_folder)}</code></span>
            </div>
          </div>
        </div>
      </div>
    ` : ""}

    <div class="panel">
      <div class="panel-head">
        <h3>[ DANH SÁCH TẤT CẢ NHÂN VẬT &amp; TRANG PHỤC (${cacheSkins.length}) ]</h3>
        <span class="muted">Bấm vào bất kỳ trang phục nào để xem hoạt ảnh &amp; thay hình</span>
      </div>
      <div class="asset-card-grid">
        ${cacheSkins.map(s => `
          <div class="asset-item-card ${s.skin_id === activeSkin?.skin_id ? "selected" : ""}">
            <div style="display:flex;gap:10px;align-items:center;min-width:0">
              <div class="sprite-stage" style="width:68px;height:68px;flex-shrink:0">
                <img src="${esc(s.preview_url)}" alt="${esc(s.character_name)}" />
              </div>
              <div style="flex:1;min-width:0;overflow:hidden">
                <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(s.character_name)}"><strong>${esc(s.character_name)}</strong></div>
                <div class="cyan-val" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Skin #${s.skin_number} ${s.is_default ? "(Gốc)" : ""}</div>
                <div class="muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Giá: ${fmtMoney(s.price)} Ecoin</div>
              </div>
            </div>
            <div class="actions-cell">
              <button class="btn ${s.skin_id === activeSkin?.skin_id ? "btn-primary" : "btn-secondary"} btn-sm" data-act="select-skin-slot" data-id="${s.skin_id}">
                ${s.skin_id === activeSkin?.skin_id ? "ĐANG CHỌN" : "DEMO / THAY ẢNH"}
              </button>
              ${s.has_backup ? `<span class="badge badge-online">[EDITED]</span>` : ""}
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `);

  if (!activeSkin) return;

  const getSkinFrames = () => {
    if (skinStudioState.mode === "run" && skinStudioState.runDataUrls.length) return skinStudioState.runDataUrls;
    if (skinStudioState.mode === "hurt" && skinStudioState.hurtDataUrls.length) return skinStudioState.hurtDataUrls;
    return skinStudioState.idleDataUrls;
  };
  const refreshSkinBtns = () => {
    $("skinModeIdleBtn").textContent = `IDLE (${skinStudioState.idleDataUrls.length})`;
    $("skinModeRunBtn").textContent = `RUN (${skinStudioState.runDataUrls.length})`;
    $("skinModeHurtBtn").textContent = `HURT (${skinStudioState.hurtDataUrls.length})`;
    $("skinModeIdleBtn").className = `btn ${skinStudioState.mode === "idle" ? "btn-primary" : "btn-secondary"} btn-sm`;
    $("skinModeRunBtn").className = `btn ${skinStudioState.mode === "run" ? "btn-primary" : "btn-secondary"} btn-sm`;
    $("skinModeHurtBtn").className = `btn ${skinStudioState.mode === "hurt" ? "btn-primary" : "btn-secondary"} btn-sm`;
  };

  $("skinFolderInput").onchange = async (e) => {
    const allImgs = naturalSortFiles([...(e.target.files || [])].filter(f => /\.(png|webp|jpe?g)$/i.test(f.name)));
    if (!allImgs.length) return showToast("Không tìm thấy ảnh trong thư mục!", "error");
    const idleF = [], runF = [], hurtF = [], otherF = [];
    for (const f of allImgs) {
      const rel = (f.webkitRelativePath || f.name).toLowerCase();
      if (/hurt|hit|damage/i.test(rel)) hurtF.push(f);
      else if (/run|walk/i.test(rel)) runF.push(f);
      else if (/idle|stand/i.test(rel)) idleF.push(f);
      else otherF.push(f);
    }
    if (idleF.length || otherF.length) skinStudioState.idleDataUrls = await readFilesAsDataUrls((idleF.length ? idleF : otherF).slice(0, 60));
    if (runF.length) skinStudioState.runDataUrls = await readFilesAsDataUrls(runF.slice(0, 60));
    if (hurtF.length) skinStudioState.hurtDataUrls = await readFilesAsDataUrls(hurtF.slice(0, 60));
    skinStudioState.frameIdx = 0; skinStudioState.mode = "idle";
    refreshSkinBtns();
    startStudioAnimLoop(skinStudioState, getSkinFrames, "skinPreviewImg", "skinFrameHud", false);
    showToast(`Đã nạp Demo Skin: Idle=${idleF.length || otherF.length}, Run=${runF.length}, Hurt=${hurtF.length}`);
  };

  $("skinIdleInput").onchange = async (e) => {
    const files = naturalSortFiles([...(e.target.files || [])]).slice(0, 60);
    if (!files.length) return;
    skinStudioState.idleDataUrls = await readFilesAsDataUrls(files);
    skinStudioState.mode = "idle"; skinStudioState.frameIdx = 0;
    refreshSkinBtns(); startStudioAnimLoop(skinStudioState, getSkinFrames, "skinPreviewImg", "skinFrameHud", false);
  };
  $("skinRunInput").onchange = async (e) => {
    const files = naturalSortFiles([...(e.target.files || [])]).slice(0, 60);
    if (!files.length) return;
    skinStudioState.runDataUrls = await readFilesAsDataUrls(files);
    skinStudioState.mode = "run"; skinStudioState.frameIdx = 0;
    refreshSkinBtns(); startStudioAnimLoop(skinStudioState, getSkinFrames, "skinPreviewImg", "skinFrameHud", false);
  };
  $("skinHurtInput").onchange = async (e) => {
    const files = naturalSortFiles([...(e.target.files || [])]).slice(0, 60);
    if (!files.length) return;
    skinStudioState.hurtDataUrls = await readFilesAsDataUrls(files);
    skinStudioState.mode = "hurt"; skinStudioState.frameIdx = 0;
    refreshSkinBtns(); startStudioAnimLoop(skinStudioState, getSkinFrames, "skinPreviewImg", "skinFrameHud", false);
  };

  $("skinModeIdleBtn").onclick = () => { skinStudioState.mode = "idle"; skinStudioState.frameIdx = 0; refreshSkinBtns(); startStudioAnimLoop(skinStudioState, getSkinFrames, "skinPreviewImg", "skinFrameHud", false); };
  $("skinModeRunBtn").onclick  = () => { skinStudioState.mode = "run";  skinStudioState.frameIdx = 0; refreshSkinBtns(); startStudioAnimLoop(skinStudioState, getSkinFrames, "skinPreviewImg", "skinFrameHud", false); };
  $("skinModeHurtBtn").onclick = () => { skinStudioState.mode = "hurt"; skinStudioState.frameIdx = 0; refreshSkinBtns(); startStudioAnimLoop(skinStudioState, getSkinFrames, "skinPreviewImg", "skinFrameHud", false); };
  $("skinPlayBtn").onclick = () => {
    skinStudioState.playing = !skinStudioState.playing;
    $("skinPlayBtn").textContent = skinStudioState.playing ? "" : "▶";
  };

  $("skinSaveBtn").onclick = async () => {
    const btn = $("skinSaveBtn");
    btn.disabled = true; btn.textContent = "ĐANG GHI FILE...";
    try {
      const saveRes = await api(`/assets/skins/${activeSkin.skin_id}/upload`, {
        method: "POST",
        body: JSON.stringify({
          price: Number($("skinPriceInput").value || 0),
          idle_frames: skinStudioState.idleDataUrls.filter(u => String(u).startsWith("data:image/")),
          run_frames: skinStudioState.runDataUrls.filter(u => String(u).startsWith("data:image/")),
          hurt_frames: skinStudioState.hurtDataUrls.filter(u => String(u).startsWith("data:image/")),
        }),
      });
      if (!saveRes.success) return showToast(saveRes.message, "error");
      showToast(saveRes.message);
      skinStudioState.idleDataUrls = []; skinStudioState.runDataUrls = []; skinStudioState.hurtDataUrls = [];
      renderStudioSkins();
    } finally {
      btn.disabled = false; btn.textContent = "LƯU TRANG PHỤC & GIÁ VÀO GAME";
    }
  };

  startStudioAnimLoop(skinStudioState, getSkinFrames, "skinPreviewImg", "skinFrameHud", false);
}

// ── SUB-TAB 3: ẢNH THẺ BÀI TAROT ────────────────────────────────
async function renderStudioTarots() {
  const res = await api("/tarots");
  ctx.state.tarotStudioReady = res.studio_version === 1;
  ctx.state.tarotVfxReady = res.ability_vfx_version === 1;
  ctx.state.cacheTarots = res.tarots || [];
  setTabHtml(`
    ${studioSubTabsHtml()}
    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO ẢNH THẺ BÀI TAROT (${ctx.state.cacheTarots.length}) ]</h3>
        <span class="muted">Ảnh mới được lưu trong bản nháp Tarot</span>
      </div>
      <div class="asset-card-grid">
        ${ctx.state.cacheTarots.map(t => {
          const card = t.draft || t;
          const lv1Url = "/" + tarotImagePath(t.id, 1, true, card);
          const lv2Url = "/" + tarotImagePath(t.id, 2, true, card);
          return `
            <div class="asset-item-card">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                <div style="text-align:center">
                  <img class="tarot-thumb" style="height:120px" src="${lv1Url}" alt="${esc(t.name)} Lv1" onerror="this.style.opacity='0.2'" />
                  <div class="muted">LV.1</div>
                </div>
                <div style="text-align:center">
                  <img class="tarot-thumb" style="height:120px" src="${lv2Url}" alt="${esc(t.name)} Lv2" onerror="this.style.opacity='0.2'" />
                  <div class="amber-val" style="font-size:11px">LV.2</div>
                </div>
              </div>
              <div><strong>#${t.id} ${esc(t.name)}</strong></div>
              <div class="muted">CD: ${Number(card.cooldown_lv1)} / ${Number(card.cooldown_lv2)} lượt • <code>${esc(t.effect_type || "")}</code></div>
              <button class="btn btn-primary btn-sm" data-act="edit-tarot" data-id="${t.id}">THAY ẢNH &amp; SỬA</button>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `);
}



// ── SUB-TAB 4: PHÔNG NỀN (BACKGROUNDS) ──────────────────────────
async function renderStudioBackgrounds() {
  const res = await api("/assets/backgrounds");
  cacheBackgrounds = res.backgrounds || [];

  setTabHtml(`
    ${studioSubTabsHtml()}
    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO PHÔNG NỀN (BACKGROUNDS — ${cacheBackgrounds.length}) ]</h3>
        <button id="addNewBgBtn" class="btn btn-primary btn-sm">+ THÊM PHÔNG NỀN MỚI</button>
      </div>
      <div class="asset-card-grid">
        ${cacheBackgrounds.length === 0 ? `<div class="empty-state">Chưa có phông nền nào</div>` : cacheBackgrounds.map(bg => `
          <div class="asset-item-card">
            <img class="bg-thumb" src="${esc(bg.preview_url)}" alt="${esc(bg.name)}" onerror="this.style.opacity='0.25'" />
            <div><strong>#${bg.id} ${esc(bg.name)}</strong></div>
            <div class="cyan-val">Giá: ${fmtMoney(bg.price_ecoin)} Ecoin</div>
            <div class="muted" style="word-break:break-all">${esc(bg.image_path)}</div>
            <button class="btn btn-secondary btn-sm" data-act="edit-bg-asset" data-id="${bg.id}">Thay ảnh &amp; Sửa</button>
          </div>
        `).join("")}
      </div>
    </div>
  `);

  $("addNewBgBtn").onclick = () => openBackgroundModal(null);
}

function openBackgroundModal(bgId) {
  const bg = bgId ? cacheBackgrounds.find(x => Number(x.id) === Number(bgId)) : null;
  let pickedDataUrl = null;

  openModal(bg ? `SỬA PHÔNG NỀN #${bg.id}` : "THÊM PHÔNG NỀN MỚI", `
    <form id="bgAssetForm">
      <div style="margin-bottom:12px">
        <img id="bgModalPreview" class="bg-thumb" src="${esc(bg?.preview_url || "")}" />
      </div>
      <div class="field"><label>CHỌN ẢNH PHÔNG NỀN (PNG/WEBP/JPG)</label><input id="bgFileInput" type="file" accept="image/png,image/webp,image/jpeg" ${bg ? "" : "required"} /></div>
      <div class="form-grid-2">
        <div class="field"><label>Tên phông nền</label><input name="name" value="${esc(bg?.name || "")}" required /></div>
        <div class="field"><label>Giá bán (Ecoin)</label><input name="price_ecoin" type="number" min="0" value="${Number(bg?.price_ecoin || 10000)}" /></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu phông nền</button>
      </div>
    </form>
  `);

  $("bgFileInput").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    pickedDataUrl = (await readFilesAsDataUrls([f]))[0];
    $("bgModalPreview").src = pickedDataUrl;
  };

  $("bgAssetForm").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = await api(bg ? `/assets/backgrounds/${bg.id}/upload` : "/assets/backgrounds", {
      method: "POST",
      body: JSON.stringify({
        name: fd.get("name"),
        price_ecoin: Number(fd.get("price_ecoin") || 0),
        image_data_url: pickedDataUrl,
      }),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    renderStudioBackgrounds();
  };
}

// ── SUB-TAB 5: TINH CẦU (ORBS LV.1 → LV.2 NHÓM THEO TỪNG MÀU) ────
async function renderStudioOrbs() {
  const res = await api("/assets/orbs");
  cacheOrbs = res.orbs || [];

  const colorMeta = [
    { color: "red",    label: "TINH CẦU ĐỎ",         accent: "#FF4D4F" },
    { color: "blue",   label: "TINH CẦU XANH DƯƠNG", accent: "#00D8FF" },
    { color: "purple", label: "TINH CẦU TÍM",        accent: "#C084FC" },
    { color: "orange", label: "TINH CẦU CAM",        accent: "#F59E0B" },
  ];

  const renderOrbSlot = (o, lvTitle) => {
    if (!o) return "";
    return `
      <div class="orb-slot-box">
        <div class="sprite-stage" style="width:100%;height:126px">
          <img src="${esc(o.preview_url)}" alt="${esc(o.color_label)} Lv.${o.level}" style="max-height:96px" />
          <div class="sprite-stage-hud">
            <span>${lvTitle}</span>
            <span>${o.has_backup ? "[EDITED]" : "[DEFAULT]"}</span>
          </div>
        </div>
        <div class="actions-cell" style="justify-content:center">
          <button class="btn btn-primary btn-sm" data-act="upload-orb-img" data-key="${esc(o.key)}">Thay Lv.${o.level}</button>
          ${o.has_backup ? `<button class="btn btn-danger btn-sm" data-act="reset-orb-img" data-key="${esc(o.key)}">Gốc</button>` : ""}
        </div>
      </div>
    `;
  };

  setTabHtml(`
    ${studioSubTabsHtml()}
    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO ẢNH TINH CẦU — NHÓM CẶP TIẾN HÓA LV.1 → LV.2 ]</h3>
        <span class="muted">4 nhóm màu tinh cầu • mỗi nhóm liên kết trực tiếp Cấp 1 → Cấp 2 (Có Cánh)</span>
      </div>
      <div class="orb-pair-grid">
        ${colorMeta.map(cm => {
          const lv1 = cacheOrbs.find(o => o.color === cm.color && o.level === 1);
          const lv2 = cacheOrbs.find(o => o.color === cm.color && o.level === 2);
          return `
            <div class="orb-pair-card" style="border-top:2px solid ${cm.accent}">
              <div class="orb-pair-head">
                <strong style="color:${cm.accent}">[ ${cm.label} ]</strong>
                <span class="muted">${cm.color.toUpperCase()} • LV.1 → LV.2</span>
              </div>
              <div class="orb-pair-body">
                ${renderOrbSlot(lv1, "LV.1 CƠ BẢN")}
                <div class="orb-pair-arrow" title="Nâng cấp lên Lv.2"></div>
                ${renderOrbSlot(lv2, "LV.2 CÓ CÁNH")}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `);
}

function openOrbUploadModal(orbKey) {
  const o = cacheOrbs.find(x => x.key === orbKey);
  if (!o) return;
  let pickedDataUrl = null;

  openModal(`THAY ẢNH ${o.color_label.toUpperCase()} (LV.${o.level})`, `
    <form id="orbImgForm">
      <div style="display:flex;justify-content:center;margin-bottom:12px">
        <div class="sprite-stage" style="width:180px;height:180px">
          <img id="orbModalPreview" src="${esc(o.preview_url)}" />
        </div>
      </div>
      <div class="field">
        <label>CHỌN ẢNH TINH CẦU MỚI (PNG NỀN TRONG SUỐT KHUYẾN NGHỊ)</label>
        <input id="orbFileInput" type="file" accept="image/png,image/webp,image/jpeg" required />
      </div>
      <div class="muted">Đường dẫn ghi đè: <code>${esc(o.rel_path)}</code> (tự sao lưu bản gốc trước khi ghi).</div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="document.getElementById('modalCloseBtn').click()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu ảnh tinh cầu</button>
      </div>
    </form>
  `);

  $("orbFileInput").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    pickedDataUrl = (await readFilesAsDataUrls([f]))[0];
    $("orbModalPreview").src = pickedDataUrl;
  };

  $("orbImgForm").onsubmit = async (e) => {
    e.preventDefault();
    if (!pickedDataUrl) return showToast("Vui lòng chọn ảnh trước!", "error");
    const res = await api(`/assets/orbs/${o.key}/upload`, {
      method: "POST",
      body: JSON.stringify({ image_data_url: pickedDataUrl }),
    });
    if (!res.success) return showToast(res.message, "error");
    showToast(res.message);
    closeModal();
    renderStudioOrbs();
  };
}

// ── SUB-TAB 6: BẢN ĐỒ GAME THEO MÙA ────
function drawMapRoute(movingCell, point) {
  const path = point ? mapEditorState.boardPath.map(cell => cell === movingCell ? point : cell)
    : mapEditorState.boardPath;
  const allPlaced = path.every(isMapCellPlaced);
  const segments = path.flatMap((from, i) => {
    const to = path[i + 1] ?? (allPlaced ? path[0] : null);
    if (!to || !isMapCellPlaced(from) || !isMapCellPlaced(to)) return [];
    const x = from.x * 100, y = from.y * 100;
    const endX = to.x * 100, endY = to.y * 100;
    return `M${x},${y} L${(x + endX) / 2},${(y + endY) / 2} L${endX},${endY}`;
  }).join(" ");
  $("mapRouteShadow").setAttribute("d", segments);
  $("mapRoute").setAttribute("d", segments);
}

function mapPoint(event, stage) {
  const rect = stage.getBoundingClientRect();
  const coordinate = value => Number(Math.max(.02, Math.min(.98, value)).toFixed(4));
  return {
    x: coordinate((event.clientX - rect.left - stage.clientLeft) / stage.clientWidth),
    y: coordinate((event.clientY - rect.top - stage.clientTop) / stage.clientHeight),
  };
}

function mapPointTaken(point, cell) {
  return mapEditorState.boardPath.some(other => other !== cell && other.x === point.x && other.y === point.y);
}

function selectMapCell(index) {
  mapEditorState.selectedCell = index;
  syncSelectedCellInputs();
  $("mapEditorStage").querySelectorAll(".map-pin").forEach(pin => {
    pin.classList.toggle("pin-selected", Number(pin.dataset.cellIndex) === index);
  });
}

function positionMapPin(pin, cell) {
  pin.style.left = `${cell.x * 100}%`;
  pin.style.top = `${cell.y * 100}%`;
}

function drawMapPinsAndPath() {
  const stage = $("mapEditorStage");
  if (!stage) return;
  drawMapRoute();
  stage.querySelectorAll(".map-pin").forEach(el => el.remove());
  const pins = document.createDocumentFragment();
  for (const cell of mapEditorState.boardPath) {
    if (!isMapCellPlaced(cell)) continue;
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = `map-pin pin-${cell.role}`;
    pin.classList.toggle("pin-selected", cell.index === mapEditorState.selectedCell);
    pin.textContent = cell.index;
    pin.title = `#${cell.index} · ${BOARD_ROLES[cell.role]}`;
    pin.dataset.cellIndex = cell.index;
    positionMapPin(pin, cell);
    pin.onclick = event => {
      event.stopPropagation();
      selectMapCell(cell.index);
    };
    pin.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      selectMapCell(cell.index);
      pin.setPointerCapture(event.pointerId);
      const { clientX, clientY, pointerId } = event;
      let point;
      pin.onpointermove = move => {
        if (move.pointerId !== pointerId || !pin.hasPointerCapture(pointerId)) return;
        if (!point && Math.hypot(move.clientX - clientX, move.clientY - clientY) < 4) return;
        point = mapPoint(move, stage);
        positionMapPin(pin, point);
        drawMapRoute(cell, point);
      };
      const reset = () => {
        pin.onpointermove = pin.onpointerup = pin.onpointercancel = pin.onlostpointercapture = null;
        positionMapPin(pin, cell);
        drawMapRoute();
      };
      pin.onpointercancel = pin.onlostpointercapture = reset;
      pin.onpointerup = up => {
        if (up.pointerId !== pointerId) return;
        if (point && mapPointTaken(point, cell)) showToast("Vị trí này đã có ô khác.", "error");
        else if (point && (cell.x !== point.x || cell.y !== point.y)) {
          pushMapUndoSnapshot(`drag #${cell.index}`);
          Object.assign(cell, point);
          syncSelectedCellInputs();
          autoBackupMapCoords();
        }
        reset();
      };
    };
    pins.append(pin);
  }
  stage.append(pins);
}

function syncSelectedCellInputs() {
  mapEditorState.selectedCell = Math.min(mapEditorState.selectedCell, mapEditorState.boardPath.length - 1);
  const c = mapEditorState.boardPath?.[mapEditorState.selectedCell];
  if (!c) return;
  if ($("mapCellSelect")) {
    const options = mapCellOptions();
    if ($("mapCellSelect").dataset.list !== options) {
      $("mapCellSelect").innerHTML = options;
      $("mapCellSelect").dataset.list = options;
    }
    $("mapCellSelect").value = String(c.index);
  }
  const path = mapEditorState.boardPath;
  const missing = path.filter(cell => !isMapCellPlaced(cell)).length;
  const totalInput = $("mapTotalCells");
  if (totalInput && Number(totalInput.dataset.count) !== path.length) {
    totalInput.dataset.count = totalInput.value = path.length;
  }
  if ($("mapPlacedProgress")) {
    $("mapPlacedProgress").max = path.length;
    $("mapPlacedProgress").value = path.length - missing;
    $("mapPlacedCount").textContent = `${path.length - missing}/${path.length} ô đã đặt`;
    $("mapPlacementPrompt").textContent = isMapCellPlaced(c)
      ? `Ô #${c.index} · ${BOARD_ROLES[c.role]} · Kéo ghim hoặc bấm vào vị trí mới.`
      : `Bấm vào tâm ô #${c.index} · ${BOARD_ROLES[c.role]}`;
    $("mapEditorStage").classList.toggle("is-placing", missing > 0);
    for (const id of ["mapSaveOnlyBtn", "mapSaveActivateBtn", "mapUpdateExistingBtn"]) {
      if ($(id)) $(id).disabled = missing > 0;
    }
    $("mapRoleSummary").querySelectorAll("button").forEach(button => {
      const cell = path.find(item => item.role === button.dataset.role);
      button.textContent = `#${cell.index} ${BOARD_ROLES[cell.role]}`;
      button.dataset.placed = isMapCellPlaced(cell);
      button.setAttribute("aria-pressed", String(cell.index === c.index));
    });
  }
  if ($("mapCellXInput")) {
    $("mapCellXInput").value = c.x ?? "";
    $("mapCellXInput").disabled = !isMapCellPlaced(c);
    $("mapCellYInput").disabled = !isMapCellPlaced(c);
  }
  if ($("mapCellYInput")) $("mapCellYInput").value = c.y ?? "";
  if ($("mapCellCount")) $("mapCellCount").textContent = `${mapEditorState.boardPath.length} ô (0–${mapEditorState.boardPath.length - 1})`;
  if ($("mapRoleSelect")) {
    $("mapRoleSelect").value = c.role;
    $("mapRoleSelect").disabled = c.index === 0;
  }
  if ($("mapRemoveCell")) $("mapRemoveCell").disabled = c.role !== "land" || mapEditorState.boardPath.length <= BOARD_LIMITS.min;
  if ($("mapChestTitle")) {
    $("mapChestTitle").textContent = `Rương cơ hội · Ô #${mapEditorState.boardPath.find(cell => cell.role === "chest")?.index ?? "?"}`;
    const total = Object.values(mapEditorState.chestWeights).reduce((sum, value) => sum + value, 0);
    $("mapChestTitle").closest("details").querySelectorAll("[data-chest-weight]").forEach(input => {
      const value = mapEditorState.chestWeights[input.dataset.chestWeight];
      input.value = value;
      input.nextElementSibling.textContent = total ? `${(100 * value / total).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%` : "0%";
    });
  }
}

async function renderStudioMaps() {
  const res = await api("/assets/maps");
  mapEditorState.maps = res.maps || [];
  mapEditorState.activeMapId = res.active_map_id || "default";
  mapEditorState.defaultBoardPath = res.default_board_path || [];

  if (!mapEditorState.boardPath.length) {
    const activeObj = mapEditorState.maps.find(m => m.id === mapEditorState.activeMapId) || mapEditorState.maps[0];
    if (activeObj) {
      mapEditorState.editingId = null; // Luôn mặc định ở chế độ thêm map mới, tránh ghi đè map cũ
      mapEditorState.sourceMapId = activeObj.id;
      mapEditorState.name = `Bản sao · ${activeObj.name}`;
      mapEditorState.imageUrl = activeObj.image_url + (activeObj.version ? `?v=${activeObj.version}` : "");
      mapEditorState.boardPath = clonePath(activeObj.board_path || mapEditorState.defaultBoardPath);
      mapEditorState.chestWeights = validateChestWeights(activeObj.chest_weights);
    }
  }

  setTabHtml(`
    ${studioSubTabsHtml()}

    <div class="panel">
      <div class="panel-head">
        <h3>[ TRÌNH CHỈNH BẢN ĐỒ ]</h3>
        <span id="mapCellCount" class="badge badge-online"></span>
      </div>

      <div class="form-grid-2" style="margin-bottom:12px">
        <div class="field" style="margin-bottom:0">
          <label>TÊN BẢN ĐỒ (VD: GIÁNG SINH 2026, TẾT NGUYÊN ĐÁN...)</label>
          <input id="mapNameInput" value="${esc(mapEditorState.name)}" placeholder="Nhập tên bản đồ..." />
        </div>
        <div class="field" style="margin-bottom:0">
          <label>ẢNH BẢN ĐỒ MỚI (16:9 · PNG/JPG/WEBP)</label>
          <input id="mapImageFileInput" type="file" accept="image/png,image/webp,image/jpeg" />
          <small class="muted">Có thể lưu bằng ảnh đang xem nếu chỉ chỉnh đường đi hoặc Rương.</small>
        </div>
      </div>

      <section class="map-workflow">
        <div class="map-workflow-setup">
          <h4>1 · Chọn số ô</h4>
          <div class="map-control-row">
            <label for="mapTotalCells">Tổng số ô</label>
            <input id="mapTotalCells" type="number" min="${BOARD_LIMITS.min}" max="${BOARD_LIMITS.max}"
              step="1" value="${mapEditorState.boardPath.length}" aria-describedby="mapCountHelp">
            <button id="mapNewPath" class="btn btn-primary btn-sm" type="button">Tạo đường mới</button>
            <button id="mapResizePath" class="btn btn-secondary btn-sm" type="button">Đổi số ô đường hiện tại</button>
          </div>
          <p id="mapCountHelp">Nhập ${BOARD_LIMITS.min}–${BOARD_LIMITS.max} ô, tính cả Xuất phát.
            Khi tăng, ô mới nằm sau ô đang chọn. Khi giảm, ưu tiên bỏ ô chưa đặt, sau đó bỏ ô thường từ cuối đường.</p>
        </div>
        <div class="map-workflow-status">
          <h4>2 · Chấm ô theo chiều di chuyển</h4>
          <div class="map-control-row">
            <progress id="mapPlacedProgress" aria-label="Tiến độ đặt ô"></progress>
            <strong id="mapPlacedCount"></strong>
          </div>
          <p>Bắt đầu từ ô #0. Đường sẽ tự nối và khép vòng khi đủ ô.</p>
        </div>
      </section>

      <section class="map-tools" aria-label="Chỉnh từng ô">
        <div class="map-control-row">
          <label for="mapCellSelect">Ô đang chọn</label>
          <select id="mapCellSelect">${mapCellOptions()}</select>
          <label for="mapRoleSelect">Loại ô</label>
          <select id="mapRoleSelect">${Object.entries(BOARD_ROLES).map(([role, label]) =>
            `<option value="${role}" ${role === "start" ? "disabled" : ""}>${label}</option>`).join("")}</select>
          <label class="map-check"><input id="mapAutoAdvanceChk" type="checkbox" ${mapEditorState.autoAdvance ? "checked" : ""}> Tự chuyển sang ô tiếp theo</label>
          <button id="mapRemoveCell" class="btn btn-ghost btn-sm" type="button">Bỏ ô đang chọn</button>
        </div>
        <div class="map-control-row" id="mapRoleSummary" aria-label="Chọn nhanh ô đặc biệt">
          ${Object.keys(BOARD_ROLES).filter(role => role !== "land").map(role =>
            `<button type="button" class="map-role" data-role="${role}">${BOARD_ROLES[role]}</button>`).join("")}
        </div>
        <div class="map-control-row map-placement-row">
          <strong id="mapPlacementPrompt" role="status"></strong>
          <button id="mapUndoBtn" class="btn btn-secondary btn-sm" type="button" title="Ctrl+Z">↶ Hoàn tác</button>
          <button id="mapRedoBtn" class="btn btn-secondary btn-sm" type="button" title="Ctrl+Y">↷ Làm lại</button>
        </div>
      </section>

      <div id="mapEditorStage" class="map-stage-wrap">
        <img id="mapStageImg" class="map-stage-img" src="${esc(mapEditorState.pickedImageDataUrl || mapEditorState.imageUrl)}" alt="Ảnh bản đồ để đặt ô">
        <svg class="map-stage-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="mapRouteArrow" viewBox="0 0 8 8" markerWidth="3" markerHeight="3" refX="4" refY="4" orient="auto">
              <path d="M1,1 L7,4 L1,7 Z" fill="#7cecff" stroke="#103246" stroke-width="1"/>
            </marker>
          </defs>
          <path id="mapRouteShadow" fill="none" stroke="#082432" stroke-width="4" vector-effect="non-scaling-stroke" opacity=".77"/>
          <path id="mapRoute" fill="none" stroke="#71e6ff" stroke-width="2" marker-mid="url(#mapRouteArrow)" vector-effect="non-scaling-stroke"/>
        </svg>
      </div>
      <details class="map-chest-editor map-advanced">
        <summary>Tọa độ và sao lưu</summary>
        <div class="map-control-row">
          <label for="mapCellXInput">X</label>
          <input id="mapCellXInput" type="number" step="0.0001" min="0.02" max="0.98">
          <label for="mapCellYInput">Y</label>
          <input id="mapCellYInput" type="number" step="0.0001" min="0.02" max="0.98">
          <button id="mapSaveBackupBtn" class="btn btn-ghost btn-sm" type="button">Lưu sao lưu</button>
          <button id="mapRestoreBackupBtn" class="btn btn-secondary btn-sm" type="button">Khôi phục sao lưu</button>
          <button id="mapExportJsonBtn" class="btn btn-ghost btn-sm" type="button">Xuất JSON</button>
          <button id="mapImportJsonBtn" class="btn btn-ghost btn-sm" type="button">Nhập JSON</button>
          <input id="mapImportJsonFile" type="file" accept=".json,application/json" class="hidden">
          <button id="mapResetCoordsBtn" class="btn btn-ghost btn-sm" type="button">Nạp đường đi mặc định</button>
        </div>
      </details>
      <details class="map-chest-editor">
        <summary id="mapChestTitle"></summary>
        <p class="muted">Đặt 0 để tắt hiệu ứng. Tỷ lệ bằng trọng số chia cho tổng trọng số đang bật. Cấu hình được lưu theo bản đồ.</p>
        <div class="map-chest-grid">${Object.entries(CHEST_EFFECTS).map(([key, label]) => `
          <label>${label}<input type="number" min="0" max="100" step="1" data-chest-weight="${key}" aria-label="Trọng số: ${label}"><output></output></label>`).join("")}
        </div>
        <button id="mapResetChest" class="btn btn-ghost btn-sm" type="button">Khôi phục tỷ lệ đều</button>
      </details>

      <div class="toolbar" style="margin-top:12px;justify-content:space-between">
        <div class="muted">&gt; ${mapEditorState.editingId ? `Đang chỉnh sửa map ID: <b class="cyan-val">${esc(mapEditorState.editingId)}</b>` : `Chế độ: <b class="accent-green">THÊM MAP MỚI</b> (giữ nguyên toàn bộ map cũ)`}</div>
        <div class="toolbar">
          ${mapEditorState.editingId ? `<button id="mapUpdateExistingBtn" class="btn btn-secondary btn-sm">Cập nhật map này</button>` : ""}
          <button id="mapSaveOnlyBtn" class="btn btn-secondary btn-sm">+ Thêm vào kho</button>
          <button id="mapSaveActivateBtn" class="btn btn-primary btn-sm">THÊM MAP MỚI &amp; ÁP DỤNG</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO BẢN ĐỒ THEO MÙA (${mapEditorState.maps.length}) ]</h3>
        <span class="muted">Đang áp dụng: <b class="accent-green">${esc(mapEditorState.activeMapId)}</b></span>
      </div>
      <div class="asset-card-grid">
        ${mapEditorState.maps.map(m => {
          const isActive = m.id === mapEditorState.activeMapId;
          const isEditing = m.id === mapEditorState.editingId;
          const thumb = m.image_url + (m.version ? `?v=${m.version}` : "");
          return `
            <div class="asset-item-card ${isActive || isEditing ? "selected" : ""}" style="cursor:pointer" data-act="load-map-editor" data-id="${esc(m.id)}" title="Bấm vào thẻ để mở lên khung kéo thả tọa độ">
              <img class="bg-thumb" src="${esc(thumb)}" alt="${esc(m.name)}" />
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong>${esc(m.name)}</strong>
                ${isActive ? `<span class="badge badge-online">[ĐANG DÙNG]</span>` : `<span class="badge badge-offline">[SẴN SÀNG]</span>`}
              </div>
              <div class="actions-cell">
                ${!isActive ? `<button class="btn btn-primary btn-sm" data-act="activate-map" data-id="${esc(m.id)}">Áp dụng</button>` : ""}
                ${m.is_custom ? `<button class="btn btn-danger btn-sm" data-act="delete-map" data-id="${esc(m.id)}">Xóa</button>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `);

  drawMapPinsAndPath();

  // Click trực tiếp lên ảnh bản đồ để đặt tọa độ cho ô đang chọn
  const afterLayoutEdit = () => {
    syncSelectedCellInputs();
    drawMapPinsAndPath();
    autoBackupMapCoords();
  };
  syncSelectedCellInputs();
  const applyCellCount = asNew => {
    const count = Number($("mapTotalCells").value);
    if (!isMapCellCount(count)) {
      $("mapTotalCells").reportValidity();
      return showToast(`Nhập số nguyên từ ${BOARD_LIMITS.min} đến ${BOARD_LIMITS.max}.`, "error");
    }
    const { boardPath: path, selectedCell: selected } = mapEditorState;
    if (!asNew && count === path.length) return;
    pushMapUndoSnapshot(asNew ? "new_path" : "resize_path");
    const next = asNew ? createMapDraft(count) : resizeMapDraft(path, count, selected);
    mapEditorState.boardPath = clonePath(next);
    const unplaced = next.findIndex(cell => !isMapCellPlaced(cell));
    mapEditorState.selectedCell = unplaced === -1 ? Math.min(selected, count - 1) : unplaced;
    if (unplaced >= 0) {
      mapEditorState.autoAdvance = true;
      $("mapAutoAdvanceChk").checked = true;
    }
    afterLayoutEdit();
  };
  $("mapNewPath").onclick = () => applyCellCount(true);
  $("mapResizePath").onclick = () => applyCellCount(false);
  $("mapRoleSummary").onclick = event => {
    const role = event.target.closest("button")?.dataset.role;
    const cell = mapEditorState.boardPath.find(item => item.role === role);
    if (cell) selectMapCell(cell.index);
  };
  $("mapRemoveCell").onclick = () => {
    const path = mapEditorState.boardPath;
    if (path.length <= BOARD_LIMITS.min || path[mapEditorState.selectedCell]?.role !== "land") return;
    pushMapUndoSnapshot("remove_cell");
    path.splice(mapEditorState.selectedCell, 1);
    mapEditorState.boardPath = clonePath(path);
    afterLayoutEdit();
  };
  $("mapRoleSelect").onchange = event => {
    const cell = mapEditorState.boardPath[mapEditorState.selectedCell];
    const role = event.target.value;
    if (!cell?.index || role === "start" || cell.role === role) return;
    if (role === "land" && cell.role !== "land") {
      syncSelectedCellInputs();
      return showToast("Để dời ô đặc biệt, chọn ô đích rồi gán loại ô vào đó.", "error");
    }
    pushMapUndoSnapshot("change_role");
    const other = role !== "land" && mapEditorState.boardPath.find(item => item.role === role);
    if (other) { other.role = cell.role; other.type = other.role === "land" ? "land" : "skill"; }
    cell.role = role;
    cell.type = role === "land" ? "land" : "skill";
    afterLayoutEdit();
  };
  $("mapChestTitle").closest("details").onchange = event => {
    const key = event.target.dataset.chestWeight;
    if (!key) return;
    try {
      const next = validateChestWeights({ ...mapEditorState.chestWeights, [key]: Number(event.target.value) });
      pushMapUndoSnapshot("chest_weight");
      mapEditorState.chestWeights = next;
      afterLayoutEdit();
    } catch (error) {
      showToast(error.message, "error");
      syncSelectedCellInputs();
    }
  };
  $("mapResetChest").onclick = () => {
    pushMapUndoSnapshot("reset_chest");
    mapEditorState.chestWeights = validateChestWeights();
    afterLayoutEdit();
  };

  $("mapEditorStage").onclick = event => {
    if (event.target.closest(".map-pin")) return;
    const path = mapEditorState.boardPath;
    const cell = path[mapEditorState.selectedCell];
    if (!cell) return;
    const point = mapPoint(event, $("mapEditorStage"));
    if (mapPointTaken(point, cell)) return showToast("Vị trí này đã có ô khác.", "error");

    const wasLastUnplaced = !isMapCellPlaced(cell);
    pushMapUndoSnapshot(`click #${cell.index}`);
    Object.assign(cell, point);
    if (mapEditorState.autoAdvance) {
      const ordered = [...path.slice(cell.index + 1), ...path.slice(0, cell.index)];
      const next = ordered.find(item => !isMapCellPlaced(item));
      if (next) mapEditorState.selectedCell = next.index;
      else if (!wasLastUnplaced) mapEditorState.selectedCell = (cell.index + 1) % path.length;
    }
    afterLayoutEdit();
  };

  $("mapUndoBtn").onclick = performMapUndo;
  $("mapRedoBtn").onclick = performMapRedo;
  updateMapHistoryButtons();

  $("mapSaveBackupBtn").onclick = () => {
    autoBackupMapCoords(MAP_MANUAL_BACKUP_KEY);
    showToast("Đã lưu tọa độ và cấu hình Rương.");
  };

  $("mapRestoreBackupBtn").onclick = () => {
    try {
      const raw = localStorage.getItem(MAP_MANUAL_BACKUP_KEY) || localStorage.getItem(MAP_BACKUP_KEY);
      if (!raw) return showToast("Chưa có bản Backup tọa độ nào!", "error");
      const bkp = JSON.parse(raw);
      const path = validateBoardPath(bkp?.board_path, { allowUnplaced: true });
      const weights = validateChestWeights(bkp?.chest_weights);
      pushMapUndoSnapshot("restore_backup");
      mapEditorState.boardPath = path;
      mapEditorState.chestWeights = weights;
      const pending = path.find(cell => !isMapCellPlaced(cell));
      mapEditorState.selectedCell = path[bkp.selected_cell]?.index ?? pending?.index ?? 0;
      if (pending) $("mapAutoAdvanceChk").checked = mapEditorState.autoAdvance = true;
      syncSelectedCellInputs();
      drawMapPinsAndPath();
      showToast(`↺ Đã khôi phục Backup (${fmtDate(bkp.saved_at)})`);
    } catch {
      showToast("Lỗi đọc bản Backup tọa độ", "error");
    }
  };

  $("mapExportJsonBtn").onclick = () => {
    const data = {
      name: $("mapNameInput")?.value?.trim() || mapEditorState.name || "map_coords",
      exported_at: new Date().toISOString(),
      board_path: clonePath(mapEditorState.boardPath),
      chest_weights: mapEditorState.chestWeights,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `map_coords_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã xuất JSON bản đồ.");
  };

  $("mapImportJsonBtn").onclick = () => $("mapImportJsonFile").click();
  $("mapImportJsonFile").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      const path = validateBoardPath(Array.isArray(parsed) ? parsed : parsed?.board_path, { allowUnplaced: true });
      const weights = validateChestWeights(parsed?.chest_weights);
      pushMapUndoSnapshot("import_json");
      mapEditorState.boardPath = path;
      mapEditorState.chestWeights = weights;
      syncSelectedCellInputs();
      drawMapPinsAndPath();
      autoBackupMapCoords();
      showToast(`Đã nạp ${path.length} ô từ ${f.name}.`);
    } catch (error) {
      showToast(error.message, "error");
    }
    e.target.value = "";
  };

  $("mapAutoAdvanceChk").onchange = (e) => { mapEditorState.autoAdvance = e.target.checked; };
  $("mapCellSelect").onchange = (e) => {
    selectMapCell(Number(e.target.value));
  };
  for (const axis of ["x", "y"]) {
    const input = $(axis === "x" ? "mapCellXInput" : "mapCellYInput");
    input.onchange = () => {
      const cell = mapEditorState.boardPath[mapEditorState.selectedCell];
      const value = input.valueAsNumber;
      const point = { ...cell, [axis]: Number(value.toFixed(4)) };
      if (!input.value || !input.validity.valid || mapPointTaken(point, cell)) {
        showToast("Tọa độ cần nằm trong khoảng 0,02 đến 0,98 và không trùng ô khác.", "error");
        syncSelectedCellInputs();
        return;
      }
      if (cell[axis] === point[axis]) return;
      pushMapUndoSnapshot(`edit_${axis} #${cell.index}`);
      cell[axis] = point[axis];
      afterLayoutEdit();
    };
  }
  $("mapResetCoordsBtn").onclick = () => {
    pushMapUndoSnapshot("reset_default");
    mapEditorState.boardPath = clonePath(mapEditorState.defaultBoardPath);
    syncSelectedCellInputs();
    drawMapPinsAndPath();
    autoBackupMapCoords();
    showToast(`Đã nạp đường mặc định gồm ${mapEditorState.boardPath.length} ô.`);
  };
  $("mapImageFileInput").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    mapEditorState.pickedImageDataUrl = (await readFilesAsDataUrls([f]))[0];
    $("mapStageImg").src = mapEditorState.pickedImageDataUrl;
    showToast("Đã nạp ảnh bản đồ mới — bấm 'Thêm map mới & Áp dụng' để lưu mà không mất map cũ!");
  };

  const doSaveMap = async ({ asNew = true, activate = true }) => {
    const name = $("mapNameInput").value.trim();
    if (!name) return showToast("Vui lòng nhập tên bản đồ!", "error");
    let path;
    try { path = validateBoardPath(mapEditorState.boardPath); }
    catch (error) { return showToast(error.message, "error"); }
    const resSave = await api("/assets/maps/save", {
      method: "POST",
      body: JSON.stringify({
        id: asNew ? null : mapEditorState.editingId,
        name,
        source_map_id: mapEditorState.sourceMapId,
        image_data_url: mapEditorState.pickedImageDataUrl,
        board_path: path,
        chest_weights: mapEditorState.chestWeights,
        activate,
      }),
    });
    if (!resSave.success) return showToast(resSave.message, "error");
    showToast(resSave.message);
    mapEditorState.editingId = resSave.map.id;
    mapEditorState.sourceMapId = resSave.map.id;
    mapEditorState.name = resSave.map.name;
    mapEditorState.pickedImageDataUrl = null;
    mapEditorState.imageUrl = resSave.map?.image_url + (resSave.map?.version ? `?v=${resSave.map.version}` : "");
    renderStudioMaps();
  };

  if ($("mapUpdateExistingBtn")) {
    $("mapUpdateExistingBtn").onclick = () => doSaveMap({
      asNew: false, activate: mapEditorState.editingId === mapEditorState.activeMapId,
    });
  }
  $("mapSaveOnlyBtn").onclick = () => doSaveMap({ asNew: true, activate: false });
  $("mapSaveActivateBtn").onclick = () => doSaveMap({ asNew: true, activate: true });
}

// ── SUB-TAB 7: SẢNH CHỜ NGÀY/ĐÊM + MÔ PHỎNG KHÍ QUYỂN 24H ───────
function computeLobbyAtmosphereCss(hourFloat) {
  const h = ((hourFloat % 24) + 24) % 24;
  if (h >= 5 && h < 7.5) {
    const t = (h - 5) / 2.5, bell = Math.sin(t * Math.PI);
    return { nightAlpha: 0.85 * (1 - t), tintCss: `rgba(255, 170, 85, ${(0.18 * bell).toFixed(3)})`, blend: "normal", label: "BÌNH MINH (NẮNG SỚM DỊU)" };
  }
  if (h >= 7.5 && h < 10.5) {
    const t = (h - 7.5) / 3.0;
    return { nightAlpha: 0, tintCss: `rgba(255, 243, 204, ${(0.08 * (1 - t * 0.5)).toFixed(3)})`, blend: "screen", label: "BUỔI SÁNG (NẮNG NHẸ)" };
  }
  if (h >= 10.5 && h < 15.5) {
    const t = (h - 10.5) / 5.0, bell = Math.sin(t * Math.PI);
    return { nightAlpha: 0, tintCss: `rgba(255, 255, 255, ${(0.03 + 0.07 * bell).toFixed(3)})`, blend: "screen", label: "BUỔI TRƯA (SÁNG RỰC RỠ)" };
  }
  if (h >= 15.5 && h < 18.5) {
    const t = (h - 15.5) / 3.0, bell = Math.sin(t * Math.PI);
    return { nightAlpha: 0.55 * t, tintCss: `rgba(255, 107, 53, ${(0.24 * bell).toFixed(3)})`, blend: "normal", label: "HOÀNG HÔN (CHUYỂN TỐI DẦN)" };
  }
  if (h >= 18.5 && h < 20.5) {
    const t = (h - 18.5) / 2.0;
    return { nightAlpha: 0.55 + 0.45 * t, tintCss: `rgba(43, 30, 90, ${(0.16 * (1 - t * 0.4)).toFixed(3)})`, blend: "normal", label: "CHẠNG VẠNG (TỐI DẦN)" };
  }
  return { nightAlpha: 1, tintCss: "rgba(10, 25, 54, 0.10)", blend: "normal", label: "BAN ĐÊM" };
}

function fmtHourFloat(h) {
  const hh = Math.floor(h) % 24;
  const mm = Math.round((h - Math.floor(h)) * 60) % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function syncLobbyIslandInputs() {
  const item = (lobbyStudioState.islands || []).find(i => i.key === lobbyStudioState.selectedIslandKey) || lobbyStudioState.islands?.[0];
  if (!item) return;
  if ($("lobbyIslandSelect")) $("lobbyIslandSelect").value = item.key;
  if ($("lobbyIslandLabelInput")) $("lobbyIslandLabelInput").value = item.label || "";
  if ($("lobbyIslandXInput")) $("lobbyIslandXInput").value = item.x;
  if ($("lobbyIslandYInput")) $("lobbyIslandYInput").value = item.y;
}

function drawLobbyIslandPins() {
  const stage = $("lobbySimStage");
  if (!stage) return;
  stage.querySelectorAll(".lobby-island-pin").forEach(el => el.remove());

  (lobbyStudioState.islands || []).forEach((item) => {
    const pin = document.createElement("div");
    pin.className = "lobby-island-pin" + (item.key === lobbyStudioState.selectedIslandKey ? " pin-selected" : "");
    pin.style.left = `${(item.x * 100).toFixed(3)}%`;
    pin.style.top = `${(item.y * 100).toFixed(3)}%`;
    pin.style.whiteSpace = "pre-line";
    pin.style.textAlign = "center";
    const fmtPinLabel = (raw) => {
      const norm = String(raw || "").trim().replace(/\\n/g, "\n").replace(/\s*\|\s*/g, "\n");
      if (!norm || norm.includes("\n")) return norm;
      const w = norm.split(/\s+/);
      if (w.length >= 4) {
        const mid = Math.ceil(w.length / 2);
        return `${w.slice(0, mid).join(" ")}\n${w.slice(mid).join(" ")}`;
      }
      return norm;
    };
    pin.textContent = fmtPinLabel(item.label);
    pin.title = `${item.label} (X=${item.x}, Y=${item.y}) — Kéo thả để di chuyển`;

    pin.onmousedown = (ev) => {
      ev.stopPropagation();
      lobbyStudioState.selectedIslandKey = item.key;
      syncLobbyIslandInputs();
      drawLobbyIslandPins();
      const rect = stage.getBoundingClientRect();
      const onMove = (me) => {
        item.x = Number(Math.min(0.96, Math.max(0.04, (me.clientX - rect.left) / rect.width)).toFixed(4));
        item.y = Number(Math.min(0.96, Math.max(0.04, (me.clientY - rect.top) / rect.height)).toFixed(4));
        syncLobbyIslandInputs();
        drawLobbyIslandPins();
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    };

    stage.appendChild(pin);
  });
}

async function renderStudioLobby() {
  const res = await api("/assets/lobby");
  lobbyStudioState.presets = res.presets || [];
  lobbyStudioState.activeId = res.active_lobby_id || "default";
  lobbyStudioState.timeMode = res.time_mode || "auto";
  lobbyStudioState.fixedHour = Number(res.fixed_hour ?? 12);
  lobbyStudioState.defaultIslands = res.default_islands || [
    { key: "play", label: "ĐẤU TRƯỜNG TRÍ TUỆ", x: 0.50, y: 0.5393 },
    { key: "shop", label: "CỬA HÀNG", x: 0.31, y: 0.23 },
    { key: "rank", label: "XẾP HẠNG", x: 0.12, y: 0.42 },
    { key: "lab",  label: "NGHIÊN CỨU", x: 0.84, y: 0.44 },
  ];

  const targetId = lobbyStudioState.previewId || lobbyStudioState.activeId;
  const previewObj = lobbyStudioState.presets.find(p => p.id === targetId)
    || lobbyStudioState.presets.find(p => p.id === lobbyStudioState.activeId)
    || lobbyStudioState.presets[0];

  if (previewObj) {
    lobbyStudioState.previewId = previewObj.id;
    if (!lobbyStudioState.pickedDayDataUrl && !lobbyStudioState.pickedNightDataUrl) {
      const ver = previewObj.version ? `?v=${previewObj.version}` : "";
      lobbyStudioState.previewDayUrl = previewObj.day_url + ver;
      lobbyStudioState.previewNightUrl = previewObj.night_url + ver;
    }
    if (!lobbyStudioState.islands.length) {
      lobbyStudioState.islands = (previewObj.islands || lobbyStudioState.defaultIslands).map(i => ({ ...i }));
    }
  }

  const curIsland = lobbyStudioState.islands.find(i => i.key === lobbyStudioState.selectedIslandKey)
    || lobbyStudioState.islands[0]
    || { key: "play", label: "ĐẤU TRƯỜNG TRÍ TUỆ", x: 0.5, y: 0.5393 };

  setTabHtml(`
    ${studioSubTabsHtml()}

    <div class="panel">
      <div class="panel-head">
        <h3>[ MÔ PHỎNG SẢNH 24H &amp; KÉO THẢ VỊ TRÍ 4 KHU VỰC ]</h3>
        <span class="badge ${lobbyStudioState.timeMode === "auto" ? "badge-online" : "badge-mute"}">
          ${lobbyStudioState.timeMode === "auto" ? "[CHẾ ĐỘ: TỰ ĐỘNG 24H]" : `[CỐ ĐỊNH DEMO: ${fmtHourFloat(lobbyStudioState.fixedHour)}]`}
        </span>
      </div>

      <div class="toolbar" style="margin-bottom:10px;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <div class="toolbar" style="flex-wrap:wrap;gap:6px">
          <select id="lobbyIslandSelect" style="min-width:170px">
            ${lobbyStudioState.islands.map(it => `<option value="${esc(it.key)}" ${it.key === curIsland.key ? "selected" : ""}>${esc(it.label)}</option>`).join("")}
          </select>
          <span class="muted">Chữ:</span>
          <input id="lobbyIslandLabelInput" type="text" maxlength="48" placeholder="Nội dung chữ (dùng | để xuống dòng)" value="${esc(curIsland.label)}" style="width:200px;min-width:160px" />
          <span class="muted">X:</span>
          <input id="lobbyIslandXInput" type="number" step="0.001" min="0.04" max="0.96" value="${curIsland.x}" style="width:82px;min-width:82px" />
          <span class="muted">Y:</span>
          <input id="lobbyIslandYInput" type="number" step="0.001" min="0.04" max="0.96" value="${curIsland.y}" style="width:82px;min-width:82px" />
        </div>
        <div class="toolbar">
          <button id="lobbyResetIslandsBtn" class="btn btn-ghost btn-sm">↺ Mặc định gốc</button>
          <button id="lobbySaveIslandsBtn" class="btn btn-primary btn-sm">Lưu chữ &amp; vị trí (${esc(previewObj?.name || "Sảnh này")})</button>
        </div>
      </div>

      <div id="lobbySimStage" class="map-stage-wrap" style="max-width:680px;margin:0 auto;aspect-ratio:16/9">
        <img id="lobbySimDayImg" class="map-stage-img" style="object-fit:cover" src="${esc(lobbyStudioState.pickedDayDataUrl || lobbyStudioState.previewDayUrl)}" alt="Lobby Day" />
        <img id="lobbySimNightImg" class="map-stage-img" style="position:absolute;inset:0;object-fit:cover;transition:opacity 0.15s linear;pointer-events:none" src="${esc(lobbyStudioState.pickedNightDataUrl || lobbyStudioState.previewNightUrl)}" alt="Lobby Night" />
        <div id="lobbySimTint" style="position:absolute;inset:0;pointer-events:none;transition:background 0.15s linear"></div>
        <div class="sprite-stage-hud" style="font-size:11px;padding:4px 10px">
          <span id="lobbySimTimeLabel">--:--</span>
          <span id="lobbySimPhaseLabel">READY</span>
        </div>
      </div>

      <div style="margin-top:12px">
        <input id="lobbyHourSlider" type="range" min="0" max="23.75" step="0.25" value="${lobbyStudioState.simHour.toFixed(2)}" />
        <div class="toolbar" style="margin-top:8px;justify-content:space-between">
          <div class="toolbar">
            <button class="btn btn-ghost btn-sm" data-sim-hour="6.25">06:15 Bình minh</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="9">09:00 Sáng</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="12.5">12:30 Trưa</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="17.25">17:15 Hoàng hôn</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="19.5">19:30 Chạng vạng</button>
            <button class="btn btn-ghost btn-sm" data-sim-hour="22.5">22:30 Đêm</button>
          </div>
          <div class="toolbar">
            <button id="lobbyApplyAutoTimeBtn" class="btn ${lobbyStudioState.timeMode === "auto" ? "btn-primary" : "btn-secondary"} btn-sm">Bật Tự động 24h</button>
            <button id="lobbyApplyFixedTimeBtn" class="btn ${lobbyStudioState.timeMode === "fixed" ? "btn-warning" : "btn-secondary"} btn-sm">Ép giờ này để Demo</button>
          </div>
        </div>
      </div>
    </div>

    <div class="panel" id="lobbyEditFormPanel">
      <div class="panel-head">
        <h3>${lobbyStudioState.editingId
          ? `[ SỬA BỘ SẢNH ĐÃ UPLOAD: ${esc(lobbyStudioState.editingName)} ]`
          : `[ THÊM BỘ SẢNH NGÀY / ĐÊM MỚI (GIÁNG SINH, TẾT, MÙA HÈ...) ]`}</h3>
        <span class="muted">${lobbyStudioState.editingId
          ? "Bỏ trống ảnh nếu muốn giữ nguyên ảnh cũ — tự lưu kèm vị trí 4 chữ ở khung trên"
          : "Lưu kèm luôn vị trí 4 chữ khu vực đang kéo ở khung trên"}</span>
      </div>
      <div class="field">
        <label>TÊN BỘ SẢNH CHỜ</label>
        <input id="lobbyPresetNameInput" value="${esc(lobbyStudioState.editingName || "")}" placeholder="vd: Sảnh Giáng Sinh 2026, Sảnh Tết..." />
      </div>
      <div class="form-grid-2">
        <div class="field">
          <label>ẢNH BAN NGÀY (05:00 → 18:30) ${lobbyStudioState.editingId ? "<span class='muted'>(chọn để thay ảnh cũ)</span>" : ""}</label>
          <input id="lobbyDayFileInput" type="file" accept="image/png,image/webp,image/jpeg" />
        </div>
        <div class="field">
          <label>ẢNH BAN ĐÊM (18:30 → 05:00) ${lobbyStudioState.editingId ? "<span class='muted'>(chọn để thay ảnh cũ)</span>" : ""}</label>
          <input id="lobbyNightFileInput" type="file" accept="image/png,image/webp,image/jpeg" />
        </div>
      </div>
      <div class="toolbar">
        ${lobbyStudioState.editingId ? `
          <button id="lobbyUpdateExistingBtn" class="btn btn-primary btn-sm">CẬP NHẬT BỘ SẢNH NÀY</button>
          <button id="lobbyCancelEditBtn" class="btn btn-ghost btn-sm">✖ Hủy sửa</button>
        ` : `
          <button id="lobbySaveNewBtn" class="btn btn-primary btn-sm">THÊM BỘ SẢNH MỚI &amp; ÁP DỤNG</button>
          <button id="lobbySaveStockBtn" class="btn btn-secondary btn-sm">+ Lưu vào kho</button>
        `}
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO BỘ SẢNH NGÀY / ĐÊM (${lobbyStudioState.presets.length}) ]</h3>
        <span class="muted">Đang dùng: <b class="accent-green">${esc(lobbyStudioState.activeId)}</b></span>
      </div>
      <div class="orb-pair-grid">
        ${lobbyStudioState.presets.map(p => {
          const isActive = p.id === lobbyStudioState.activeId;
          const isEditing = p.id === lobbyStudioState.editingId;
          const isPreview = p.id === lobbyStudioState.previewId;
          const v = p.version ? `?v=${p.version}` : "";
          return `
            <div class="orb-pair-card ${isActive || isEditing || isPreview ? "selected" : ""}" style="cursor:pointer" data-act="preview-lobby" data-id="${esc(p.id)}" title="Bấm vào thẻ để xem demo 24h & kéo thả vị trí chữ">
              <div class="orb-pair-head">
                <strong>${esc(p.name)}</strong>
                ${isActive ? `<span class="badge badge-online">[ĐANG DÙNG]</span>` : `<span class="badge badge-offline">[SẴN SÀNG]</span>`}
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <div>
                  <img class="bg-thumb" src="${esc(p.day_url + v)}" alt="Day" />
                  <div class="muted" style="text-align:center;margin-top:3px">BAN NGÀY</div>
                </div>
                <div>
                  <img class="bg-thumb" src="${esc(p.night_url + v)}" alt="Night" />
                  <div class="muted" style="text-align:center;margin-top:3px">BAN ĐÊM</div>
                </div>
              </div>
              <div class="actions-cell">
                ${!isActive ? `<button class="btn btn-primary btn-sm" data-act="activate-lobby" data-id="${esc(p.id)}">Áp dụng</button>` : ""}
                <button class="btn ${isEditing ? "btn-warning" : "btn-secondary"} btn-sm" data-act="edit-lobby" data-id="${esc(p.id)}">Sửa giao diện</button>
                ${p.id === "default" && p.has_override ? `<button class="btn btn-ghost btn-sm" data-act="reset-default-lobby">↩ Khôi phục gốc</button>` : ""}
                ${p.is_custom ? `<button class="btn btn-danger btn-sm" data-act="delete-lobby" data-id="${esc(p.id)}">Xóa</button>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `);

  drawLobbyIslandPins();

  $("lobbySimStage").onclick = (ev) => {
    if (ev.target.classList.contains("lobby-island-pin")) return;
    const rect = $("lobbySimStage").getBoundingClientRect();
    const item = lobbyStudioState.islands.find(i => i.key === lobbyStudioState.selectedIslandKey);
    if (!item) return;
    item.x = Number(Math.min(0.96, Math.max(0.04, (ev.clientX - rect.left) / rect.width)).toFixed(4));
    item.y = Number(Math.min(0.96, Math.max(0.04, (ev.clientY - rect.top) / rect.height)).toFixed(4));
    syncLobbyIslandInputs();
    drawLobbyIslandPins();
  };

  $("lobbyIslandSelect").onchange = (e) => {
    lobbyStudioState.selectedIslandKey = e.target.value;
    syncLobbyIslandInputs();
    drawLobbyIslandPins();
  };
  $("lobbyIslandLabelInput").oninput = (e) => {
    const item = lobbyStudioState.islands.find(i => i.key === lobbyStudioState.selectedIslandKey);
    if (!item) return;
    item.label = String(e.target.value || "").slice(0, 48);
    const opt = $("lobbyIslandSelect")?.querySelector(`option[value="${item.key}"]`);
    if (opt) opt.textContent = item.label || item.key;
    drawLobbyIslandPins();
  };
  $("lobbyIslandXInput").oninput = (e) => {
    const v = Number(e.target.value);
    const item = lobbyStudioState.islands.find(i => i.key === lobbyStudioState.selectedIslandKey);
    if (Number.isFinite(v) && item) {
      item.x = Number(Math.min(0.96, Math.max(0.04, v)).toFixed(4));
      drawLobbyIslandPins();
    }
  };
  $("lobbyIslandYInput").oninput = (e) => {
    const v = Number(e.target.value);
    const item = lobbyStudioState.islands.find(i => i.key === lobbyStudioState.selectedIslandKey);
    if (Number.isFinite(v) && item) {
      item.y = Number(Math.min(0.96, Math.max(0.04, v)).toFixed(4));
      drawLobbyIslandPins();
    }
  };
  $("lobbyResetIslandsBtn").onclick = () => {
    lobbyStudioState.islands = lobbyStudioState.defaultIslands.map(i => ({ ...i }));
    syncLobbyIslandInputs();
    drawLobbyIslandPins();
    showToast("Đã đặt lại vị trí 4 khu vực về mặc định");
  };
  $("lobbySaveIslandsBtn").onclick = async () => {
    const pid = lobbyStudioState.previewId || lobbyStudioState.activeId || "default";
    const r = await api(`/assets/lobby/${encodeURIComponent(pid)}/islands`, {
      method: "POST",
      body: JSON.stringify({ islands: lobbyStudioState.islands }),
    });
    showToast(r.message, r.success ? "success" : "error");
    if (r.success) {
      lobbyStudioState.islands = [];
      renderStudioLobby();
    }
  };

  const updateSimVisual = (hourVal) => {
    lobbyStudioState.simHour = Number(hourVal);
    const atm = computeLobbyAtmosphereCss(lobbyStudioState.simHour);
    if ($("lobbySimNightImg")) $("lobbySimNightImg").style.opacity = atm.nightAlpha;
    if ($("lobbySimTint")) {
      $("lobbySimTint").style.background = atm.tintCss;
      $("lobbySimTint").style.mixBlendMode = atm.blend;
    }
    if ($("lobbySimTimeLabel")) $("lobbySimTimeLabel").textContent = `GIỜ MÔ PHỎNG: ${fmtHourFloat(lobbyStudioState.simHour)} (night=${Math.round(atm.nightAlpha * 100)}%)`;
    if ($("lobbySimPhaseLabel")) $("lobbySimPhaseLabel").textContent = atm.label;
  };
  updateSimVisual(lobbyStudioState.simHour);

  $("lobbyHourSlider").oninput = (e) => updateSimVisual(e.target.value);
  document.querySelectorAll("[data-sim-hour]").forEach(btn => {
    btn.onclick = () => {
      const h = Number(btn.dataset.simHour);
      $("lobbyHourSlider").value = h;
      updateSimVisual(h);
    };
  });

  $("lobbyApplyAutoTimeBtn").onclick = async () => {
    const r = await api("/assets/lobby/time-mode", { method: "POST", body: JSON.stringify({ time_mode: "auto" }) });
    showToast(r.message, r.success ? "success" : "error");
    renderStudioLobby();
  };
  $("lobbyApplyFixedTimeBtn").onclick = async () => {
    const r = await api("/assets/lobby/time-mode", {
      method: "POST",
      body: JSON.stringify({ time_mode: "fixed", fixed_hour: lobbyStudioState.simHour }),
    });
    showToast(r.message, r.success ? "success" : "error");
    renderStudioLobby();
  };

  $("lobbyDayFileInput").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    lobbyStudioState.pickedDayDataUrl = (await readFilesAsDataUrls([f]))[0];
    if ($("lobbySimDayImg")) $("lobbySimDayImg").src = lobbyStudioState.pickedDayDataUrl;
    showToast("Đã nạp ảnh Sảnh Ban Ngày lên khung mô phỏng 24h!");
  };
  $("lobbyNightFileInput").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    lobbyStudioState.pickedNightDataUrl = (await readFilesAsDataUrls([f]))[0];
    if ($("lobbySimNightImg")) $("lobbySimNightImg").src = lobbyStudioState.pickedNightDataUrl;
    showToast("Đã nạp ảnh Sảnh Ban Đêm lên khung mô phỏng 24h!");
  };

  const doSaveLobby = async ({ asNew = true, activate = true }) => {
    const name = $("lobbyPresetNameInput").value.trim();
    if (!name) return showToast("Vui lòng nhập tên bộ sảnh chờ!", "error");
    if (asNew && (!lobbyStudioState.pickedDayDataUrl || !lobbyStudioState.pickedNightDataUrl)) {
      return showToast("Vui lòng chọn đủ cả 2 ảnh Ban Ngày và Ban Đêm!", "error");
    }
    const r = await api("/assets/lobby/save", {
      method: "POST",
      body: JSON.stringify({
        id: asNew ? null : lobbyStudioState.editingId,
        name,
        day_data_url: lobbyStudioState.pickedDayDataUrl,
        night_data_url: lobbyStudioState.pickedNightDataUrl,
        islands: lobbyStudioState.islands,
        activate,
      }),
    });
    if (!r.success) return showToast(r.message, "error");
    showToast(r.message);
    lobbyStudioState.pickedDayDataUrl = null;
    lobbyStudioState.pickedNightDataUrl = null;
    lobbyStudioState.editingId = null;
    lobbyStudioState.editingName = "";
    lobbyStudioState.previewId = r.preset?.id || null;
    lobbyStudioState.islands = [];
    renderStudioLobby();
  };

  if ($("lobbyUpdateExistingBtn")) {
    $("lobbyUpdateExistingBtn").onclick = () => doSaveLobby({ asNew: false, activate: true });
  }
  if ($("lobbyCancelEditBtn")) {
    $("lobbyCancelEditBtn").onclick = () => {
      lobbyStudioState.editingId = null;
      lobbyStudioState.editingName = "";
      lobbyStudioState.pickedDayDataUrl = null;
      lobbyStudioState.pickedNightDataUrl = null;
      renderStudioLobby();
    };
  }
  if ($("lobbySaveNewBtn")) $("lobbySaveNewBtn").onclick = () => doSaveLobby({ asNew: true, activate: true });
  if ($("lobbySaveStockBtn")) $("lobbySaveStockBtn").onclick = () => doSaveLobby({ asNew: true, activate: false });
}

// ── SUB-TAB 8: BẢNG XẾP HẠNG (3 BỤC) & PHÒNG NGHIÊN CỨU (6 SPOT) ─
function drawSceneEditorPins() {
  const stage = $("sceneEditorStage");
  if (!stage) return;
  stage.querySelectorAll(".map-pin").forEach(el => el.remove());

  (sceneEditorState.spots || []).forEach((s, idx) => {
    const pin = document.createElement("div");
    let cls = "map-pin";
    if (sceneEditorState.sceneType === "rating") {
      if (s.id === 1) cls += " pin-start";
      else if (s.id === 2) cls += " pin-teacher";
      else cls += " pin-chest";
    } else {
      if (s.id === 3) cls += " pin-monster"; // Phù Thủy
      else cls += " pin-teacher";
    }
    if (idx === sceneEditorState.selectedSpotIdx) cls += " pin-selected";
    pin.className = cls;
    pin.style.width = "28px";
    pin.style.height = "28px";
    pin.style.marginLeft = "-14px";
    pin.style.marginTop = "-14px";
    pin.style.left = `${(s.x * 100).toFixed(3)}%`;
    pin.style.top = `${(s.y * 100).toFixed(3)}%`;
    pin.textContent = sceneEditorState.sceneType === "lab" && s.id === 3 ? "W" : String(s.id);
    pin.title = `${s.label} (${s.x}, ${s.y})`;

    pin.onmousedown = (ev) => {
      ev.stopPropagation();
      sceneEditorState.selectedSpotIdx = idx;
      syncSceneSpotInputs();
      drawSceneEditorPins();
      const rect = stage.getBoundingClientRect();
      const onMove = (me) => {
        s.x = Number(Math.min(0.98, Math.max(0.02, (me.clientX - rect.left) / rect.width)).toFixed(4));
        s.y = Number(Math.min(0.98, Math.max(0.02, (me.clientY - rect.top) / rect.height)).toFixed(4));
        syncSceneSpotInputs();
        drawSceneEditorPins();
      };
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    };

    stage.appendChild(pin);
  });
}

function syncSceneSpotInputs() {
  const s = sceneEditorState.spots?.[sceneEditorState.selectedSpotIdx];
  if (!s) return;
  if ($("sceneSpotSelect")) $("sceneSpotSelect").value = String(sceneEditorState.selectedSpotIdx);
  if ($("sceneSpotXInput")) $("sceneSpotXInput").value = s.x;
  if ($("sceneSpotYInput")) $("sceneSpotYInput").value = s.y;
}

async function renderStudioScenes() {
  const st = sceneEditorState.sceneType || "rating";
  const res = await api(`/assets/scenes/${st}`);
  if (!res || res.success === false || !Array.isArray(res.presets)) {
    showToast("Server chưa nạp API mới — hãy khởi động lại `node server.js` rồi tải lại trang!", "error");
    return;
  }
  sceneEditorState.presets = res.presets || [];
  sceneEditorState.activeId = res.active_id || "default";
  sceneEditorState.defaultSpots = res.default_spots || [];

  if (!sceneEditorState.spots.length) {
    const activeObj = sceneEditorState.presets.find(p => p.id === sceneEditorState.activeId) || sceneEditorState.presets[0];
    if (activeObj) {
      sceneEditorState.editingId = null;
      sceneEditorState.name = "";
      sceneEditorState.imageUrl = activeObj.image_url + (activeObj.version ? `?v=${activeObj.version}` : "");
      sceneEditorState.spots = (activeObj.spots || sceneEditorState.defaultSpots).map(s => ({ ...s }));
      sceneEditorState.selectedSpotIdx = 0;
    }
  }

  const curSpot = sceneEditorState.spots[sceneEditorState.selectedSpotIdx] || { id: 1, x: 0.5, y: 0.6, label: "Spot" };

  setTabHtml(`
    ${studioSubTabsHtml()}

    <div class="toolbar" style="margin-bottom:4px">
      <button class="btn ${st === "rating" ? "btn-primary" : "btn-secondary"} btn-sm" data-act="switch-scene-type" data-type="rating">Bảng Vàng Xếp Hạng (3 bục)</button>
      <button class="btn ${st === "lab" ? "btn-primary" : "btn-secondary"} btn-sm" data-act="switch-scene-type" data-type="lab">Phòng Nghiên Cứu (6 vị trí + Phù Thủy)</button>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ TRÌNH CHỈNH NỀN &amp; TỌA ĐỘ: ${esc(res.label || st)} ]</h3>
        <span class="muted">${st === "rating" ? "Kéo thả 3 chốt #1 (Quán Quân), #2, #3 vào đúng tâm mặt bục" : "Kéo thả chốt W (Phù Thủy) và các chốt 1,2,4,5,6 vào đúng tảng đá"}</span>
      </div>

      <div class="form-grid-2" style="margin-bottom:12px">
        <div class="field" style="margin-bottom:0">
          <label>TÊN GIAO DIỆN MỚI</label>
          <input id="scenePresetNameInput" value="${esc(sceneEditorState.name)}" placeholder="vd: BXH Giáng Sinh, Nghiên Cứu Tết..." />
        </div>
        <div class="field" style="margin-bottom:0">
          <label>UPLOAD ẢNH NỀN MỚI (16:9 — PNG/JPG/WEBP)</label>
          <input id="sceneBgFileInput" type="file" accept="image/png,image/webp,image/jpeg" />
        </div>
      </div>

      <div class="toolbar" style="margin-bottom:10px;justify-content:space-between">
        <div class="toolbar">
          <select id="sceneSpotSelect" style="min-width:170px">
            ${sceneEditorState.spots.map((s, idx) => `<option value="${idx}" ${idx === sceneEditorState.selectedSpotIdx ? "selected" : ""}>${esc(s.label)}</option>`).join("")}
          </select>
          <span class="muted">X:</span>
          <input id="sceneSpotXInput" type="number" step="0.001" min="0.02" max="0.98" value="${curSpot.x}" style="width:86px;min-width:86px" />
          <span class="muted">Y:</span>
          <input id="sceneSpotYInput" type="number" step="0.001" min="0.02" max="0.98" value="${curSpot.y}" style="width:86px;min-width:86px" />
        </div>
        <button id="sceneResetSpotsBtn" class="btn btn-ghost btn-sm">↺ Tọa độ gốc</button>
      </div>

      <div id="sceneEditorStage" class="map-stage-wrap" style="max-width:760px;margin:0 auto">
        <img id="sceneStageImg" class="map-stage-img" style="object-fit:cover" src="${esc(sceneEditorState.pickedImageDataUrl || sceneEditorState.imageUrl)}" alt="Scene Preview" />
      </div>

      <div class="toolbar" style="margin-top:12px;justify-content:space-between">
        <div class="muted">&gt; ${sceneEditorState.editingId ? `Đang sửa preset: <b class="cyan-val">${esc(sceneEditorState.editingId)}</b>` : `Chế độ: <b class="accent-green">THÊM MỚI</b> (giữ nguyên toàn bộ preset cũ)`}</div>
        <div class="toolbar">
          ${sceneEditorState.editingId ? `<button id="sceneUpdateBtn" class="btn btn-secondary btn-sm">Cập nhật preset này</button>` : ""}
          <button id="sceneSaveStockBtn" class="btn btn-secondary btn-sm">+ Thêm vào kho</button>
          <button id="sceneSaveActivateBtn" class="btn btn-primary btn-sm">THÊM MỚI &amp; ÁP DỤNG</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h3>[ KHO GIAO DIỆN ${esc((res.label || "").toUpperCase())} (${sceneEditorState.presets.length}) ]</h3>
        <span class="muted">Đang dùng: <b class="accent-green">${esc(sceneEditorState.activeId)}</b></span>
      </div>
      <div class="asset-card-grid">
        ${sceneEditorState.presets.map(p => {
          const isActive = p.id === sceneEditorState.activeId;
          const isEditing = p.id === sceneEditorState.editingId;
          const thumb = p.image_url + (p.version ? `?v=${p.version}` : "");
          return `
            <div class="asset-item-card ${isActive || isEditing ? "selected" : ""}" style="cursor:pointer" data-act="edit-scene-preset" data-id="${esc(p.id)}" title="Bấm vào thẻ để mở lên khung kéo thả vị trí">
              <img class="bg-thumb" src="${esc(thumb)}" alt="${esc(p.name)}" />
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong>${esc(p.name)}</strong>
                ${isActive ? `<span class="badge badge-online">[ĐANG DÙNG]</span>` : `<span class="badge badge-offline">[SẴN SÀNG]</span>`}
              </div>
              <div class="actions-cell">
                ${!isActive ? `<button class="btn btn-primary btn-sm" data-act="activate-scene-preset" data-id="${esc(p.id)}">Áp dụng</button>` : ""}
                ${p.is_custom ? `<button class="btn btn-danger btn-sm" data-act="delete-scene-preset" data-id="${esc(p.id)}">Xóa</button>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `);

  drawSceneEditorPins();

  $("sceneEditorStage").onclick = (ev) => {
    if (ev.target.classList.contains("map-pin")) return;
    const rect = $("sceneEditorStage").getBoundingClientRect();
    const s = sceneEditorState.spots[sceneEditorState.selectedSpotIdx];
    if (!s) return;
    s.x = Number(Math.min(0.98, Math.max(0.02, (ev.clientX - rect.left) / rect.width)).toFixed(4));
    s.y = Number(Math.min(0.98, Math.max(0.02, (ev.clientY - rect.top) / rect.height)).toFixed(4));
    syncSceneSpotInputs();
    drawSceneEditorPins();
  };

  $("sceneSpotSelect").onchange = (e) => {
    sceneEditorState.selectedSpotIdx = Number(e.target.value);
    syncSceneSpotInputs();
    drawSceneEditorPins();
  };
  $("sceneSpotXInput").oninput = (e) => {
    const v = Number(e.target.value);
    if (Number.isFinite(v) && sceneEditorState.spots[sceneEditorState.selectedSpotIdx]) {
      sceneEditorState.spots[sceneEditorState.selectedSpotIdx].x = Number(Math.min(0.98, Math.max(0.02, v)).toFixed(4));
      drawSceneEditorPins();
    }
  };
  $("sceneSpotYInput").oninput = (e) => {
    const v = Number(e.target.value);
    if (Number.isFinite(v) && sceneEditorState.spots[sceneEditorState.selectedSpotIdx]) {
      sceneEditorState.spots[sceneEditorState.selectedSpotIdx].y = Number(Math.min(0.98, Math.max(0.02, v)).toFixed(4));
      drawSceneEditorPins();
    }
  };
  $("sceneResetSpotsBtn").onclick = () => {
    sceneEditorState.spots = sceneEditorState.defaultSpots.map(s => ({ ...s }));
    syncSceneSpotInputs();
    drawSceneEditorPins();
    showToast("Đã đặt lại tọa độ gốc");
  };
  $("sceneBgFileInput").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    sceneEditorState.pickedImageDataUrl = (await readFilesAsDataUrls([f]))[0];
    $("sceneStageImg").src = sceneEditorState.pickedImageDataUrl;
    showToast("Đã nạp ảnh nền mới — kéo các chốt vào đúng vị trí rồi bấm Lưu!");
  };

  const doSaveScene = async ({ asNew = true, activate = true }) => {
    const name = $("scenePresetNameInput").value.trim();
    if (!name) return showToast("Vui lòng nhập tên giao diện!", "error");
    if (asNew && !sceneEditorState.pickedImageDataUrl) {
      return showToast("Hãy chọn ảnh nền mới!", "error");
    }
    const r = await api(`/assets/scenes/${st}/save`, {
      method: "POST",
      body: JSON.stringify({
        id: asNew ? null : sceneEditorState.editingId,
        name,
        image_data_url: sceneEditorState.pickedImageDataUrl,
        spots: sceneEditorState.spots,
        activate,
      }),
    });
    if (!r.success) return showToast(r.message, "error");
    showToast(r.message);
    sceneEditorState.editingId = null;
    sceneEditorState.name = "";
    sceneEditorState.pickedImageDataUrl = null;
    sceneEditorState.spots = [];
    renderStudioScenes();
  };

  if ($("sceneUpdateBtn")) $("sceneUpdateBtn").onclick = () => doSaveScene({ asNew: false, activate: true });
  $("sceneSaveStockBtn").onclick = () => doSaveScene({ asNew: true, activate: false });
  $("sceneSaveActivateBtn").onclick = () => doSaveScene({ asNew: true, activate: true });
}


  return {
    mapEditorState,
    performMapUndo,
    performMapRedo,
    lobbyStudioState,
    sceneEditorState,
    spriteStudioState,
    skinStudioState,
    stopSpritePreview,
    studioSubTabsHtml,
    renderSpriteStudio,
    renderStudioSkins,
    openBackgroundModal,
    renderStudioOrbs,
    openOrbUploadModal,
    renderStudioMaps,
    renderStudioLobby,
    renderStudioScenes,
  };
}
