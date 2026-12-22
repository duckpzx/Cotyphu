// =============================================================================
// src/scenes/board/BoardCellInfoModal.js — Modal "THÔNG TIN Ô ĐẤT" khi ấn vào ô Tinh Cầu
// =============================================================================
import { drawCreamModalPanel } from "../../utils/creamPanel.js";
import { renderAvatarBadge } from "../../utils/avatarBadge.js";
import { getJellyBadgeTexture } from "../../utils/jellyBadge.js";
import { getActiveProfile, getPlayerData } from "../../server/utils/playerData.js";
import { SOLO_DUEL } from "../../shared/soloDuelRules.js";

function traceRR(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function drawStar4(ctx, cx, cy, r, color = "#ffffff", alpha = 0.85) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Thanh tiêu đề xanh cyan bóng 3D HiDPI 2x ("THÔNG TIN Ô ĐẤT") */
function getCyanHeaderPillTex(scene, width, height) {
  const w = Math.max(180, Math.round(width));
  const h = Math.max(40, Math.round(height));
  const pad = 10;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const key = `ci_hdr_cyan_v1_${w}x${h}`;
  if (scene.textures.exists(key)) return { key, w: cw, h: ch };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const x = pad, y = pad;
  const rad = Math.min(18, h * 0.36);

  // Bóng đổ mềm
  ctx.save();
  ctx.shadowColor = "rgba(3, 62, 108, 0.38)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  traceRR(ctx, x, y, w, h, rad);
  ctx.fillStyle = "#0482c8";
  ctx.fill();
  ctx.restore();

  // Thân gradient xanh cyan 3D
  ctx.save();
  traceRR(ctx, x, y, w, h, rad);
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0.0, "#4ce1ff");
  bg.addColorStop(0.45, "#15b8ea");
  bg.addColorStop(1.0, "#037ab8");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Vệt bóng kính sáng nửa trên
  const gloss = ctx.createLinearGradient(0, y + 2, 0, y + h * 0.52);
  gloss.addColorStop(0, "rgba(255,255,255,0.52)");
  gloss.addColorStop(1, "rgba(255,255,255,0)");
  traceRR(ctx, x + 5, y + 3, w - 10, h * 0.44, Math.max(6, rad - 4));
  ctx.fillStyle = gloss;
  ctx.fill();

  // Điểm sao nhỏ 2 bên tạo nét đồng bộ thanh tiêu đề game
  drawStar4(ctx, x + 24, y + h * 0.48, 5.5, "#e0fcff", 0.65);
  drawStar4(ctx, x + w - 24, y + h * 0.48, 5.5, "#e0fcff", 0.65);
  ctx.restore();

  // Viền xanh đậm & viền sáng nội vi
  traceRR(ctx, x + 1, y + 1, w - 2, h - 2, rad);
  ctx.strokeStyle = "rgba(255,255,255,0.48)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  traceRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, rad);
  ctx.strokeStyle = "#036399";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch };
}

/** Bệ tròn trưng bày Tinh Cầu viền vàng ánh kim + nền đại dương sâu HiDPI 2x */
function getOrbPedestalTex(scene, diameter) {
  const d = Math.max(100, Math.round(diameter));
  const pad = 14;
  const size = d + pad * 2;
  const key = `ci_pedestal_v1_${d}`;
  if (scene.textures.exists(key)) return { key, w: size, h: size };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = size * dpr;
  cvs.height = size * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const cx = size / 2;
  const cy = size / 2;
  const R = d / 2;
  const ringW = Math.max(6, R * 0.085);
  const innerR = R - ringW;

  // 1. Đổ bóng mềm xuống nền kem
  ctx.save();
  ctx.shadowColor = "rgba(58, 36, 8, 0.34)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = "#b9790e";
  ctx.fill();
  ctx.restore();

  // 2. Vành vàng kim loại 3D
  const rimG = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
  rimG.addColorStop(0.0, "#fff8c4");
  rimG.addColorStop(0.32, "#f8c94b");
  rimG.addColorStop(0.68, "#d48d16");
  rimG.addColorStop(1.0, "#8f5406");
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = rimG;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, R - 0.8, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(110, 62, 6, 0.65)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 3. Lòng đại dương sâu bóng 3D
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  const bgG = ctx.createRadialGradient(cx, cy - innerR * 0.22, innerR * 0.06, cx, cy, innerR * 1.05);
  bgG.addColorStop(0.00, "#1f7cd1");
  bgG.addColorStop(0.48, "#0e4d8f");
  bgG.addColorStop(0.84, "#062a54");
  bgG.addColorStop(1.00, "#031833");
  ctx.fillStyle = bgG;
  ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  // Vòm ánh sáng kính dịu phía trên
  const domeGloss = ctx.createLinearGradient(cx, cy - innerR, cx, cy + innerR * 0.1);
  domeGloss.addColorStop(0.0, "rgba(186, 236, 255, 0.28)");
  domeGloss.addColorStop(0.6, "rgba(186, 236, 255, 0.05)");
  domeGloss.addColorStop(1.0, "rgba(186, 236, 255, 0)");
  ctx.fillStyle = domeGloss;
  ctx.beginPath();
  ctx.ellipse(cx, cy - innerR * 0.44, innerR * 0.78, innerR * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vòng ánh sáng sao nhỏ tinh tế trong lòng bệ
  drawStar4(ctx, cx - innerR * 0.56, cy - innerR * 0.46, 5.2, "#bfefff", 0.65);
  drawStar4(ctx, cx + innerR * 0.54, cy - innerR * 0.34, 4.0, "#fff2b2", 0.55);
  drawStar4(ctx, cx - innerR * 0.42, cy + innerR * 0.54, 3.6, "#9be8ff", 0.48);

  // Bóng lõm mép trong
  ctx.beginPath();
  ctx.arc(cx, cy, innerR - 1, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(2, 12, 30, 0.62)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Viền ánh kim nội vi sắc nét
  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 0.6, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 245, 195, 0.72)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: size, h: size };
}

/** Thanh pill kem lõm (dùng cho Chủ sở hữu / Giá / Thuế bên phải) */
function getInfoRowPillTex(scene, width, height) {
  const w = Math.max(120, Math.round(width));
  const h = Math.max(32, Math.round(height));
  const key = `ci_info_pill_v1_${w}x${h}`;
  if (scene.textures.exists(key)) return { key, w, h };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = w * dpr;
  cvs.height = h * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const rad = h / 2;

  ctx.save();
  traceRR(ctx, 1, 1, w - 2, h - 2, rad);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, "#e9d8ac");
  bg.addColorStop(0.55, "#f3e5be");
  bg.addColorStop(1.0, "#ebd8a6");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Bóng lõm nhẹ cạnh trên tạo cảm giác khay chìm mượt
  const inSh = ctx.createLinearGradient(0, 0, 0, 9);
  inSh.addColorStop(0, "rgba(128, 92, 34, 0.22)");
  inSh.addColorStop(1, "rgba(128, 92, 34, 0)");
  ctx.fillStyle = inSh;
  ctx.fillRect(0, 0, w, 9);

  // Vệt sáng mảnh mép dưới
  ctx.fillStyle = "rgba(255, 253, 242, 0.62)";
  ctx.fillRect(rad * 0.5, h - 2.6, w - rad, 1.4);
  ctx.restore();

  traceRR(ctx, 1, 1, w - 2, h - 2, rad);
  ctx.strokeStyle = "#c9ae74";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w, h };
}

/** Tab nhãn màu hồng san hô gắn sát viền trái panel ("Giá" / "Thuế") chuẩn ảnh mẫu */
function getLeftRowTabTex(scene, width, height) {
  const w = Math.max(44, Math.round(width));
  const h = Math.max(26, Math.round(height));
  const key = `ci_row_tab_v2_${w}x${h}`;
  if (scene.textures.exists(key)) return { key, w, h };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = w * dpr;
  cvs.height = h * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const r = Math.min(11, h * 0.36);
  const traceTab = () => {
    ctx.beginPath();
    ctx.moveTo(1, 1);
    ctx.lineTo(w - r, 1);
    ctx.arcTo(w - 1, 1, w - 1, r, r);
    ctx.lineTo(w - 1, h - r);
    ctx.arcTo(w - 1, h - 1, w - r, h - 1, r);
    ctx.lineTo(1, h - 1);
    ctx.closePath();
  };

  ctx.save();
  traceTab();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, "#ff99ab");
  bg.addColorStop(0.48, "#f06582");
  bg.addColorStop(1.0, "#d13f60");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  const gloss = ctx.createLinearGradient(0, 1, 0, h * 0.48);
  gloss.addColorStop(0, "rgba(255,255,255,0.44)");
  gloss.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gloss;
  ctx.fillRect(2, 2, w - 4, h * 0.44);
  ctx.restore();

  traceTab();
  ctx.strokeStyle = "#a82947";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w, h };
}

/** Thẻ cấp Tinh Cầu xanh dương bóng 3D gọn gàng chuẩn ảnh mẫu (kèm ruy-băng chéo "ĐÃ ĐẶT" sắc nét không cắt chữ) */
function getTierCardTex(scene, width, height, { active = false, passed = false, showRibbon = false } = {}) {
  const w = Math.max(130, Math.round(width));
  const h = Math.max(150, Math.round(height));
  const pad = 10;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const key = `ci_tier_card_v2_${w}x${h}_a${active ? 1 : 0}_p${passed ? 1 : 0}_r${showRibbon ? 1 : 0}`;
  if (scene.textures.exists(key)) return { key, w: cw, h: ch, pad };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const x = pad, y = pad;
  const rad = 14;

  // 1. Bóng đổ mềm
  ctx.save();
  ctx.shadowColor = active ? "rgba(24, 96, 178, 0.34)" : "rgba(15, 52, 96, 0.24)";
  ctx.shadowBlur = active ? 12 : 8;
  ctx.shadowOffsetY = 4;
  traceRR(ctx, x, y, w, h, rad);
  ctx.fillStyle = "#1972c4";
  ctx.fill();
  ctx.restore();

  // 2. Thân thẻ xanh dương bóng 3D thoáng mắt
  ctx.save();
  traceRR(ctx, x, y, w, h, rad);
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  if (passed) {
    bg.addColorStop(0.0, "#7ab8e6");
    bg.addColorStop(0.55, "#4d91c7");
    bg.addColorStop(1.0, "#2f6ea6");
  } else {
    bg.addColorStop(0.0, "#62c7ff");
    bg.addColorStop(0.46, "#2c92e4");
    bg.addColorStop(1.0, "#1260ae");
  }
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Ánh sáng kính tỏa mềm nửa trên làm nổi Tinh Cầu
  const topSheen = ctx.createRadialGradient(x + w * 0.5, y + h * 0.24, 6, x + w * 0.5, y + h * 0.28, w * 0.58);
  topSheen.addColorStop(0, "rgba(255, 255, 255, 0.34)");
  topSheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = topSheen;
  ctx.fillRect(x, y, w, h * 0.56);

  // 2 khay lõm xanh đậm chứa giá trị Giá & Thuế (canh khớp 100% 2 tab hồng trái)
  const slotPadX = 11;
  const slotW = w - slotPadX * 2;
  const slotH = Math.round(h * 0.175);
  const slotGap = Math.max(7, Math.round(h * 0.042));
  const slot1Y = Math.round(y + h * 0.555);
  const slot2Y = Math.round(slot1Y + slotH + slotGap);
  [slot1Y, slot2Y].forEach((sy) => {
    traceRR(ctx, x + slotPadX, sy, slotW, slotH, 9);
    const sg = ctx.createLinearGradient(0, sy, 0, sy + slotH);
    sg.addColorStop(0, "rgba(7, 56, 118, 0.88)");
    sg.addColorStop(1, "rgba(13, 82, 154, 0.84)");
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 222, 255, 0.34)";
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Dải ruy-băng chéo "ĐÃ ĐẶT" góc trên-trái (căn tâm đúng trục chéo u = 0 để chữ hiện trọn 100%)
  if (showRibbon) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 4);
    const ribW = 140;
    const ribH = 24;
    const ribX = -ribW / 2;
    const ribY = 22;
    ctx.shadowColor = "rgba(80, 8, 28, 0.42)";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    const rg = ctx.createLinearGradient(0, ribY, 0, ribY + ribH);
    rg.addColorStop(0, "#ff9db0");
    rg.addColorStop(0.48, "#f25778");
    rg.addColorStop(1, "#cc2c50");
    ctx.fillStyle = rg;
    ctx.fillRect(ribX, ribY, ribW, ribH);
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "rgba(255, 232, 238, 0.65)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(ribX, ribY + 1.2);
    ctx.lineTo(ribX + ribW, ribY + 1.2);
    ctx.moveTo(ribX, ribY + ribH - 1.2);
    ctx.lineTo(ribX + ribW, ribY + ribH - 1.2);
    ctx.stroke();

    ctx.font = "900 12px Signika, 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#7a142d";
    ctx.strokeText("ĐÃ ĐẶT", 0, ribY + ribH / 2 + 0.5);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("ĐÃ ĐẶT", 0, ribY + ribH / 2 + 0.5);
    ctx.restore();
  }

  ctx.restore();

  // 3. Viền thẻ gọn gàng
  traceRR(ctx, x + 0.8, y + 0.8, w - 1.6, h - 1.6, rad);
  ctx.strokeStyle = active ? "#ffe066" : "rgba(186, 230, 253, 0.58)";
  ctx.lineWidth = active ? 2.4 : 1.5;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch, pad };
}

export const BoardCellInfoModalMethods = {
  /** Kiểm tra trạng thái an toàn để mở bảng Thông Tin Ô Đất (không xung đột modal / targeting / quay xúc xắc) */
  _canInspectBoardCell() {
    if (this._isIntroRunning || this._loadingObjs) return false;
    if (this.tarotModal?.isOpen?.() || this.tarotModal?._targetingMode) return false;
    if (this._buildPanelObjs?.length || this._quizObjs?.length) return false;
    if (this._bankruptcyObjs?.length || this._cellInfoModalObjs?.length) return false;
    if (this._profilePanel?._open) return false;
    if (this.charSkillWidget?._modalObjs?.length || this.charSkillWidget?._fateObjs?.length) return false;
    if (this._boardSettingsBar?.length || this._gameChatPanelOpen) return false;
    if (this._fatePending) return false;
    if (this.powerDice?.isHolding || this.powerDice?.rolling) return false;
    return true;
  },

  /** Gắn vùng bấm tương tác lên ô đất có tinh cầu (bao trọn cả ô đất & quả cầu nổi phía trên) */
  _bindBoardCellInspectZone(cell, level = 1) {
    if (!cell || cell.type === "skill") return;
    this._clearBoardCellInspectZone(cell);

    const { width, height } = this.scale;
    const S = Math.min(width / this.originalWidth, height / this.originalHeight);
    const lv = Math.max(1, Math.min(2, Number(level || 1)));
    const cx = cell.x * width;
    const cy = cell.y * height;
    const hitW = (lv >= 2 ? 90 : 70) * S;
    const hitH = (lv >= 2 ? 84 : 70) * S;

    const zone = this.add.zone(cx, cy - 14 * S, hitW, hitH)
      .setDepth(4.5)
      .setInteractive({ useHandCursor: true });

    zone.on("pointerover", () => {
      if (!this._canInspectBoardCell()) return;
      if (cell.orb?.active && cell._orbTargetScale) {
        cell.orb.setScale(cell._orbTargetScale * 1.09);
      }
    });

    zone.on("pointerout", () => {
      if (cell.orb?.active && cell._orbTargetScale) {
        cell.orb.setScale(cell._orbTargetScale);
      }
    });

    zone.on("pointerdown", () => {
      if (!this._canInspectBoardCell()) return;
      const cs = this.cellStates?.[cell.index];
      if (!cs?.owner_user_id) return;
      this._openCellInfoModal(cell.index);
    });

    cell.inspectZone = zone;
  },

  _clearBoardCellInspectZone(cell) {
    if (!cell) return;
    if (cell.inspectZone) {
      try { cell.inspectZone.destroy(); } catch {}
      cell.inspectZone = null;
    }
    cell._orbOrigScale = null;
  },

  /** Tính đầy đủ thông số ô đất khớp 100% với server propertyMath.js */
  _computeBoardCellInspectInfo(cellIndex) {
    const idx = Number(cellIndex);
    const cellState = this.cellStates?.[idx];
    if (!cellState?.owner_user_id) return null;

    const ownerUid = Number(cellState.owner_user_id);
    const myUid = Number(this._myUserId?.());
    const ownerPlayer = (this.gamePlayers || []).find(p => Number(p.user_id) === ownerUid) || null;
    const myPlayer = (this.gamePlayers || []).find(p => Number(p.user_id) === myUid) || null;

    const isOwnerMe = ownerUid === myUid;
    const isOwnerBot = Boolean(ownerPlayer?.is_bot || ownerPlayer?.is_bot_controlled || ownerUid < 0);
    const isOwnerTeammate = !isOwnerMe &&
      this._matchMode === "team_2v2" &&
      myPlayer?.team_id != null &&
      ownerPlayer?.team_id === myPlayer.team_id;

    let fallbackMyAvatar = 1;
    if (isOwnerMe) {
      try {
        const pdLocal = getPlayerData(this);
        const profLocal = getActiveProfile(this);
        fallbackMyAvatar = Number(pdLocal?.user?.active_avatar_id || profLocal?.active_avatar_id || 1);
      } catch {}
    }
    const ownerAvatarId = Number(ownerPlayer?.active_avatar_id || fallbackMyAvatar || 1);
    const ownerName = ownerPlayer?.name || (isOwnerMe ? (this.playerName || "Bạn") : "Người chơi");

    const isSoloDuel = Boolean(
      this._soloDuel ||
      (this.gamePlayers || []).some(p => p?.solo_duel) ||
      this.charSkillWidget?.myState?.solo_duel
    );
    const bet = Number(this.betEcoin || 5000);
    const curLv = Math.max(1, Math.min(2, Number(cellState.level || 1)));

    const baseLv1Cost = Math.floor(bet * (isSoloDuel ? SOLO_DUEL.buildFactor : 5));
    const upgradeCost = Math.floor(isSoloDuel ? bet * SOLO_DUEL.upgradeFactor : baseLv1Cost * 0.8);
    const lv2FullCost = baseLv1Cost + upgradeCost;
    const currentInvested = Number(cellState.total_invested ?? cellState.build_cost ?? (curLv >= 2 ? lv2FullCost : baseLv1Cost));

    // Tính chuỗi liền kề cùng chủ (khớp propertyMath.js)
    const totalCells = this.boardPath?.length || 37;
    let left = 0;
    for (let step = 1; step < totalCells; step++) {
      const ni = (idx - step + totalCells) % totalCells;
      const nc = this.boardPath?.[ni];
      if (!nc || nc.type === "skill") break;
      const ncs = this.cellStates?.[ni];
      if (!ncs || Number(ncs.owner_user_id) !== ownerUid) break;
      left++;
    }
    let right = 0;
    for (let step = 1; step < totalCells; step++) {
      const ni = (idx + step) % totalCells;
      const nc = this.boardPath?.[ni];
      if (!nc || nc.type === "skill") break;
      const ncs = this.cellStates?.[ni];
      if (!ncs || Number(ncs.owner_user_id) !== ownerUid) break;
      right++;
    }
    const chainLen = 1 + left + right;
    const chainTable = isSoloDuel ? [1, 1.25, 1.5, 2] : [1, 1.5, 2, 3];
    const comboMult = chainTable[Math.min(chainLen, 4) - 1];

    const rentMult = Number(cellState.rent_multiplier) || 1;
    const tarotTaxMult = (cellState.tax_multiplier_active && cellState.tax_multiplier)
      ? Number(cellState.tax_multiplier)
      : 1;
    const valueBonusMult = Number(cellState.value_bonus_mult) || 1;
    const taxMult = rentMult * tarotTaxMult * valueBonusMult;
    const totalMult = Math.round(comboMult * taxMult * 100) / 100;

    const baseRent = Math.floor(bet * 3);
    const capRent = (amt) => (isSoloDuel ? Math.floor(Math.min(amt, bet * SOLO_DUEL.rentCapFactor)) : Math.floor(amt));

    const weakenTurns = Math.max(0, Number(cellState.weaken_turns || 0));
    const weakenPct = weakenTurns > 0 ? Number(cellState.weaken_percent || 40) : 0;

    const calcRentForLevel = (lv, applyWeaken = true) => {
      const lvMult = lv >= 2 ? 2.0 : 1.0;
      let r = capRent(Math.floor(baseRent * lvMult * comboMult * taxMult));
      if (applyWeaken && weakenPct > 0) {
        r = Math.max(0, Math.floor(r * (1 - weakenPct / 100)));
      }
      return r;
    };

    const lv1Rent = calcRentForLevel(1, true);
    const lv2Rent = calcRentForLevel(2, true);
    const currentRent = curLv >= 2 ? lv2Rent : lv1Rent;

    const protectedTurns = Math.max(0, Number(cellState.protected_turns || 0));
    const hasTrap = Boolean(this.abilityVfx?.traps?.[idx]);
    const buyoutCost = Math.floor(currentInvested * 1.4);
    const canBeBoughtOut = curLv < 2 && protectedTurns <= 0;
    const sellValue = Math.floor(currentInvested * 0.6);

    const planetColor = cellState.planet_color || ownerPlayer?.planet_color || "blue";
    const planetHex = this._planetColorToHex(planetColor);

    return {
      cellIndex: idx,
      ownerUid,
      ownerName,
      ownerAvatarId,
      isOwnerMe,
      isOwnerBot,
      isOwnerTeammate,
      planetColor,
      planetHex,
      curLv,
      baseLv1Cost,
      upgradeCost,
      lv2FullCost,
      currentInvested,
      lv1Rent,
      lv2Rent,
      currentRent,
      chainLen,
      comboMult,
      taxMult,
      totalMult,
      protectedTurns,
      weakenTurns,
      weakenPct,
      hasTrap,
      buyoutCost,
      canBeBoughtOut,
      sellValue,
    };
  },

  _openCellInfoModal(cellIndex) {
    const info = this._computeBoardCellInspectInfo(cellIndex);
    if (!info) return;

    this._closeCellInfoModal();

    // Tạm ẩn PowerDice nếu đang tới lượt để bảng thông tin ô đất sạch sẽ không bị đè
    if (this.powerDice?.active && !this.powerDice?.rolling) {
      this._cellInfoHidPowerDice = true;
      this.powerDice.hide();
    } else {
      this._cellInfoHidPowerDice = false;
    }

    const { width, height } = this.scale;
    const S = Math.min(width / this.originalWidth, height / this.originalHeight);
    const D = 3020;

    const objs = [];
    this._cellInfoModalObjs = objs;
    const push = (o) => { objs.push(o); return o; };
    const close = () => this._closeCellInfoModal();

    // Nền tối dịu toàn màn hình — bấm ra ngoài để đóng
    const backdrop = push(
      this.add.rectangle(width / 2, height / 2, width, height, 0x040b18, 0.50)
        .setDepth(D)
        .setAlpha(0)
        .setInteractive()
    );
    backdrop.on("pointerdown", close);
    this.tweens.add({ targets: backdrop, alpha: 1, duration: 170, ease: "Quad.easeOut" });

    // Kích thước khung kem gọn gàng, thoáng mắt đúng tỷ lệ ảnh mẫu
    const PW = Math.round(Math.min(width * 0.58, 730 * S));
    const PH = Math.round(Math.min(height * 0.72, 548 * S));
    const PCX = Math.round(width / 2);
    const PCY = Math.round(Math.min(height - PH / 2 - 78 * S, height * 0.485));
    const LEFT = Math.round(PCX - PW / 2);
    const TOP = Math.round(PCY - PH / 2);
    const RAD = Math.round(22 * S);

    // Chặn bấm xuyên qua thân bảng xuống backdrop
    push(
      this.add.zone(PCX, PCY, PW, PH)
        .setDepth(D + 0.5)
        .setInteractive()
    );

    const panelNodes = [];
    const pushPanel = (o) => { push(o); panelNodes.push(o); return o; };

    // 1. Khung giấy kem vàng chuẩn game + viền trắng + đường chỉ đứt + nút X đỏ bóng
    drawCreamModalPanel(this, {
      left: LEFT,
      top: TOP,
      width: PW,
      height: PH,
      radius: RAD,
      depth: D + 1,
      title: null,
      onClose: close,
      push: pushPanel,
    });

    // 2. Thanh tiêu đề xanh cyan bóng 3D ("THÔNG TIN Ô ĐẤT") — sạch thoáng không có nhãn phụ thừa
    const HDR_W = Math.round(Math.min(PW * 0.52, 356 * S));
    const HDR_H = Math.round(54 * S);
    const HDR_Y = Math.round(TOP + 48 * S);
    const hdrSpec = getCyanHeaderPillTex(this, HDR_W, HDR_H);
    pushPanel(
      this.add.image(PCX, HDR_Y, hdrSpec.key)
        .setDisplaySize(hdrSpec.w, hdrSpec.h)
        .setDepth(D + 3)
    );
    pushPanel(
      this.add.text(PCX, HDR_Y, "THÔNG TIN Ô ĐẤT", {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: Math.floor(25 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#034572",
        strokeThickness: Math.max(3, Math.round(4 * S)),
        padding: { top: 8, bottom: 6, left: 4, right: 4 },
        resolution: 2,
      }).setOrigin(0.5).setDepth(D + 4)
    );

    // 3. HÀNG TRÊN (2 cột thoáng: Bệ Tinh Cầu tròn bên trái | 3 thanh pill kem sạch bên phải)
    const TOP_SEC_Y = TOP + 100 * S;
    const pedDia = Math.round(168 * S);
    const pedCX = Math.round(LEFT + PW * 0.275);
    const pedCY = Math.round(TOP_SEC_Y + 86 * S);

    // 3a. Bệ tròn đại dương viền vàng ánh kim
    const pedSpec = getOrbPedestalTex(this, pedDia);
    pushPanel(
      this.add.image(pedCX, pedCY, pedSpec.key)
        .setDisplaySize(pedSpec.w, pedSpec.h)
        .setDepth(D + 3)
    );

    // Hào quang dịu sau quả cầu
    pushPanel(
      this.add.circle(pedCX, pedCY, pedDia * 0.30, info.planetHex, 0.22)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(D + 3.5)
    );

    const orbKeyCur = this._hexToOrbKey(info.planetHex, info.curLv);
    const orbSrcCur = this.textures.exists(orbKeyCur) ? this.textures.get(orbKeyCur).getSourceImage() : null;
    const orbDispW = (info.curLv >= 2 ? 138 : 96) * S;
    const orbAspect = orbSrcCur ? (orbSrcCur.height / Math.max(1, orbSrcCur.width)) : 1;
    const curOrbBaseY = pedCY - (info.curLv >= 2 ? 3 : 2) * S;
    const curOrbImg = pushPanel(
      this.add.image(pedCX, curOrbBaseY, orbKeyCur)
        .setDisplaySize(orbDispW, orbDispW * orbAspect)
        .setDepth(D + 4)
    );

    // 3b. Cột phải: 3 thanh pill kem xếp dọc thoáng rộng (Chủ sở hữu | Giá | Thuế)
    const rightX = Math.round(LEFT + PW * 0.47);
    const rightW = Math.round(LEFT + PW - 44 * S - rightX);
    const rowH = Math.round(44 * S);
    const rowGap = Math.round(16 * S);
    const row2Y = pedCY;
    const row1Y = row2Y - rowH - rowGap;
    const row3Y = row2Y + rowH + rowGap;

    const pillSpec = getInfoRowPillTex(this, rightW, rowH);
    const hasCoin = this.textures.exists("coin");
    const coinSz = Math.round(28 * S);

    // Thanh 1: Chủ sở hữu (Avatar tròn viền vàng + Tên gọn gàng đúng ảnh mẫu)
    pushPanel(
      this.add.image(rightX + rightW / 2, row1Y, pillSpec.key)
        .setDisplaySize(pillSpec.w, pillSpec.h)
        .setDepth(D + 3)
    );
    const avaSize = Math.round(rowH * 1.10);
    const avaX = Math.round(rightX + avaSize * 0.44);
    const avaRing = pushPanel(this.add.graphics().setDepth(D + 4));
    avaRing.fillStyle(0x7c4505, 0.32).fillCircle(avaX, row1Y + 2 * S, avaSize * 0.54);
    avaRing.fillStyle(0xf8c94b, 1).fillCircle(avaX, row1Y, avaSize * 0.53);
    avaRing.lineStyle(2 * S, info.planetHex, 1).strokeCircle(avaX, row1Y, avaSize * 0.53);

    const avaObj = renderAvatarBadge(this, {
      x: avaX,
      y: row1Y,
      size: Math.round(avaSize * 0.90),
      avatarId: info.ownerAvatarId,
      depth: D + 4.5,
      push: pushPanel,
      glow: false,
      shape: "circle",
    });
    this._cellInfoAvatarRef = avaObj;

    const ownerNameX = avaX + avaSize * 0.66;
    const ownerMaxW = Math.max(100 * S, (rightX + rightW - 18 * S) - ownerNameX);
    const ownerTxt = pushPanel(
      this.add.text(ownerNameX, row1Y, info.ownerName, {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: Math.floor(22 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#573208",
        strokeThickness: Math.max(3, Math.round(4 * S)),
        resolution: 2,
      }).setOrigin(0, 0.5).setDepth(D + 4.5)
    );
    if (ownerTxt.width > ownerMaxW) {
      ownerTxt.setScale(ownerMaxW / Math.max(1, ownerTxt.width), 1);
    }

    // Helper vẽ thanh Giá & Thuế chuẩn ảnh mẫu (nhãn bên trái, số + icon Ecoin bên phải)
    const drawStatRow = (ry, label, valueNum, { extraTag = null, extraPal = "amber", valColor = "#ffffff" } = {}) => {
      pushPanel(
        this.add.image(rightX + rightW / 2, ry, pillSpec.key)
          .setDisplaySize(pillSpec.w, pillSpec.h)
          .setDepth(D + 3)
      );
      const lbl = pushPanel(
        this.add.text(rightX + 20 * S, ry, label, {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: Math.floor(20 * S) + "px",
          color: "#6e4612",
          fontStyle: "bold",
          resolution: 2,
        }).setOrigin(0, 0.5).setDepth(D + 4)
      );

      if (extraTag) {
        const tagTex = getJellyBadgeTexture(this, {
          text: extraTag,
          palette: extraPal,
          height: Math.round(21 * S),
          fontSize: Math.max(10, Math.round(11 * S)),
          radius: Math.round(8 * S),
          padX: Math.round(8 * S),
          minWidth: Math.round(38 * S),
        });
        pushPanel(
          this.add.image(lbl.x + lbl.width + 10 * S + tagTex.bodyW / 2, ry, tagTex.key)
            .setDisplaySize(tagTex.w, tagTex.h)
            .setDepth(D + 4.5)
        );
      }

      const coinRightX = rightX + rightW - 14 * S - coinSz / 2;
      if (hasCoin) {
        pushPanel(
          this.add.image(coinRightX, ry, "coin")
            .setDisplaySize(coinSz, coinSz)
            .setDepth(D + 4.5)
        );
      }
      const valX = hasCoin ? (coinRightX - coinSz / 2 - 9 * S) : (rightX + rightW - 18 * S);
      pushPanel(
        this.add.text(valX, ry, Math.round(valueNum).toLocaleString("en-US"), {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: Math.floor(23 * S) + "px",
          color: valColor,
          fontStyle: "bold",
          stroke: "#4a2400",
          strokeThickness: Math.max(3, Math.round(4 * S)),
          resolution: 2,
        }).setOrigin(1, 0.5).setDepth(D + 4.5)
      );
    };

    drawStatRow(row2Y, "Giá", info.currentInvested);

    const rentExtraTag = info.weakenPct > 0
      ? `−${info.weakenPct}%`
      : info.totalMult > 1.05
        ? `×${Number.isInteger(info.totalMult) ? info.totalMult : info.totalMult.toFixed(1).replace(/\.0$/, "")}`
        : null;
    const rentExtraPal = info.weakenPct > 0 ? "blue" : info.totalMult >= 2 ? "red" : "amber";
    drawStatRow(row3Y, "Thuế", info.currentRent, {
      extraTag: rentExtraTag,
      extraPal: rentExtraPal,
      valColor: info.weakenPct > 0 ? "#bae6fd" : (info.totalMult > 1.05 ? "#fef08a" : "#ffffff"),
    });

    // 4. HÀNG DƯỚI: Tab hồng "Giá" / "Thuế" sát mép trái + 2 Thẻ Cấp Tinh Cầu gọn cân đối (Cấp 1 & Cấp 2)
    const BOT_TOP = Math.round(TOP + 294 * S);
    const CARD_H = Math.round(TOP + PH - 30 * S - BOT_TOP);
    const TAB_W = Math.round(66 * S);
    const CARD_W = Math.round(220 * S);
    const CARD_GAP = Math.round(38 * S);
    const totalCardsW = CARD_W * 2 + CARD_GAP;
    const cardsAreaLeft = Math.round(LEFT + TAB_W + (PW - TAB_W - totalCardsW) / 2);

    // Canh vị trí 2 hàng Giá & Thuế khớp tuyệt đối giữa Tab hồng trái và 2 khay lõm trong thẻ xanh!
    const slotH = Math.round(CARD_H * 0.175);
    const slotGap = Math.max(7, Math.round(CARD_H * 0.042));
    const slot1Top = Math.round(BOT_TOP + CARD_H * 0.555);
    const slot2Top = Math.round(slot1Top + slotH + slotGap);
    const slot1CY = Math.round(slot1Top + slotH / 2);
    const slot2CY = Math.round(slot2Top + slotH / 2);

    // 4a. Hai tab hồng san hô "Giá" & "Thuế" đặt gọn sát viền trái panel giống ảnh mẫu
    const tabSpec = getLeftRowTabTex(this, TAB_W, slotH);
    const tabCX = Math.round(LEFT + 11 * S + TAB_W / 2);
    [
      { cy: slot1CY, label: "Giá" },
      { cy: slot2CY, label: "Thuế" },
    ].forEach(({ cy, label }) => {
      pushPanel(
        this.add.image(tabCX, cy, tabSpec.key)
          .setDisplaySize(tabSpec.w, tabSpec.h)
          .setDepth(D + 3)
      );
      pushPanel(
        this.add.text(tabCX, cy, label, {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: Math.floor(17.5 * S) + "px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#7c1832",
          strokeThickness: Math.max(2.5, Math.round(3.2 * S)),
          resolution: 2,
        }).setOrigin(0.5).setDepth(D + 4)
      );
    });

    // 4b. Hai thẻ cấp Tinh Cầu (Cấp 1 & Cấp 2) thoáng sạch, không chữ thừa chồng chéo
    const tiers = [
      {
        lv: 1,
        orbKey: this._hexToOrbKey(info.planetHex, 1),
        price: info.curLv === 1 ? info.currentInvested : info.baseLv1Cost,
        rent: info.lv1Rent,
      },
      {
        lv: 2,
        orbKey: this._hexToOrbKey(info.planetHex, 2),
        price: info.curLv >= 2 ? info.currentInvested : info.lv2FullCost,
        rent: info.lv2Rent,
      },
    ];

    const miniCoinSz = Math.round(24 * S);

    tiers.forEach((tier, idx) => {
      const cardX = Math.round(cardsAreaLeft + idx * (CARD_W + CARD_GAP));
      const cardCX = Math.round(cardX + CARD_W / 2);
      const cardCY = Math.round(BOT_TOP + CARD_H / 2);
      const isActive = info.curLv === tier.lv;
      const isPassed = info.curLv > tier.lv;

      const cSpec = getTierCardTex(this, CARD_W, CARD_H, {
        active: isActive,
        passed: isPassed,
        showRibbon: isActive,
      });
      pushPanel(
        this.add.image(cardCX, cardCY, cSpec.key)
          .setDisplaySize(cSpec.w, cSpec.h)
          .setDepth(D + 3)
      );

      // Hình Tinh Cầu Cấp 1 / Cấp 2 (có cánh) lớn thoáng giữa phần trên thẻ
      const orbZoneCY = Math.round(BOT_TOP + CARD_H * 0.285);
      const tSrc = this.textures.exists(tier.orbKey) ? this.textures.get(tier.orbKey).getSourceImage() : null;
      const tDispW = (tier.lv >= 2 ? 128 : 80) * S;
      const tAsp = tSrc ? (tSrc.height / Math.max(1, tSrc.width)) : 1;
      const tImg = pushPanel(
        this.add.image(cardCX, orbZoneCY, tier.orbKey)
          .setDisplaySize(tDispW, tDispW * tAsp)
          .setDepth(D + 4.2)
      );
      if (isPassed) tImg.setAlpha(0.76);

      // Hàng 1 (Giá) & Hàng 2 (Thuế): số trắng đậm + icon Ecoin căn gọn đẹp trong khay
      const coinX = Math.round(cardX + CARD_W - 22 * S - miniCoinSz / 2);
      const numRightX = hasCoin ? (coinX - miniCoinSz / 2 - 10 * S) : (cardX + CARD_W - 22 * S);

      if (hasCoin) {
        pushPanel(this.add.image(coinX, slot1CY, "coin").setDisplaySize(miniCoinSz, miniCoinSz).setDepth(D + 4.5));
        pushPanel(this.add.image(coinX, slot2CY, "coin").setDisplaySize(miniCoinSz, miniCoinSz).setDepth(D + 4.5));
      }

      pushPanel(
        this.add.text(numRightX, slot1CY, Math.round(tier.price).toLocaleString("en-US"), {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: Math.floor(22 * S) + "px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#052042",
          strokeThickness: Math.max(2.5, Math.round(3.5 * S)),
          resolution: 2,
        }).setOrigin(1, 0.5).setDepth(D + 4.5)
      );

      pushPanel(
        this.add.text(numRightX, slot2CY, Math.round(tier.rent).toLocaleString("en-US"), {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: Math.floor(22 * S) + "px",
          color: info.weakenPct > 0 ? "#bae6fd" : (info.totalMult > 1.05 ? "#fde047" : "#ffffff"),
          fontStyle: "bold",
          stroke: "#052042",
          strokeThickness: Math.max(2.5, Math.round(3.5 * S)),
          resolution: 2,
        }).setOrigin(1, 0.5).setDepth(D + 4.5)
      );
    });

    // Hiệu ứng bật nảy vào nhẹ nhàng mượt mắt + sau đó quả cầu lơ lửng dịu nhẹ
    const shiftY = Math.round(22 * S);
    panelNodes.forEach((o) => {
      if (o?.y !== undefined) {
        const targetY = o.y;
        const targetA = o.alpha ?? 1;
        o.y = targetY + shiftY;
        o.setAlpha(0);
        this.tweens.add({
          targets: o,
          y: targetY,
          alpha: targetA,
          duration: 210,
          ease: "Back.easeOut",
          onComplete: o === curOrbImg ? () => {
            if (!curOrbImg?.active || !this._cellInfoModalObjs) return;
            this.tweens.add({
              targets: curOrbImg,
              y: curOrbBaseY - 5 * S,
              duration: 1350,
              yoyo: true,
              repeat: -1,
              ease: "Sine.easeInOut",
            });
          } : undefined,
        });
      }
    });

    // Đóng nhanh bằng phím ESC
    this._cellInfoEscHandler = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", this._cellInfoEscHandler);
  },

  _closeCellInfoModal() {
    if (this._cellInfoEscHandler) {
      window.removeEventListener("keydown", this._cellInfoEscHandler);
      this._cellInfoEscHandler = null;
    }
    if (this._cellInfoAvatarRef) {
      try { this._cellInfoAvatarRef.destroy?.(); } catch {}
      this._cellInfoAvatarRef = null;
    }
    if (this._cellInfoModalObjs) {
      const list = this._cellInfoModalObjs;
      this._cellInfoModalObjs = null;
      list.forEach((o) => {
        try { this.tweens.killTweensOf(o); } catch {}
        try { o?.destroy?.(); } catch {}
      });
    }
    if (this._cellInfoHidPowerDice) {
      this._cellInfoHidPowerDice = false;
      if (this.isMyTurn && this.canRoll && !this.mustAnswerNext && this.powerDice && !this.powerDice.rolling) {
        this.powerDice.showForMyTurn();
      }
    }
  },
};
