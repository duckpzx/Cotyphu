/**
 * Rarity Card Generator (8 bậc vật phẩm hàng trên: S+, S, A, B, C, D, E, F)
 * Dùng trực tiếp ảnh huy hiệu cắt theo tọa độ X/Y từ assets/ui/shared/item.png (256x171).
 * 2 huy hiệu hàng dưới (SS, VIP) được lưu sẵn tọa độ cho tính năng VIP sau này.
 */

export const RARITY_BADGE_SHEET_KEY = "rarity_badge_sheet";
export const RARITY_BADGE_SHEET_PATH = "assets/ui/shared/item.png";

// Tọa độ X, Y, W, H đo chính xác từng huy hiệu trong assets/ui/shared/item.png (308x188, có padding an toàn)
export const RARITY_BADGE_FRAMES = {
  // 8 huy hiệu hàng trên dành cho đồ / nhân vật / trang phục / phông nền / avatar
  "S+": { x: 6,   y: 6,   w: 66, h: 46 },
  "A":  { x: 84,  y: 6,   w: 64, h: 46 },
  "B":  { x: 160, y: 6,   w: 64, h: 46 },
  "S":  { x: 236, y: 6,   w: 65, h: 46 },
  "C":  { x: 6,   y: 64,  w: 65, h: 46 },
  "D":  { x: 83,  y: 64,  w: 64, h: 46 },
  "E":  { x: 159, y: 64,  w: 64, h: 46 },
  "F":  { x: 235, y: 64,  w: 65, h: 46 },
  // 2 huy hiệu hàng dưới dành cho tính năng VIP sau này
  "SS":  { x: 6,  y: 122, w: 73, h: 48 },
  "VIP": { x: 91, y: 122, w: 77, h: 60 },
};

export function preloadRarityBadges(scene) {
  if (!scene?.load || scene.textures?.exists(RARITY_BADGE_SHEET_KEY)) return;
  scene.load.image(RARITY_BADGE_SHEET_KEY, `${RARITY_BADGE_SHEET_PATH}?v=2`);
}

export const RARITY_THEMES = {
  "S+": {
    label: "S+",
    hdrTop: "#ffd54f",
    hdrMid: "#ff9800",
    hdrBot: "#e65100",
    hdrLine: "#b84a00",
    bodyTop: "#fffdf7",
    bodyBot: "#f6dfbe",
    beamStart: "rgba(255, 160, 32, 0.34)",
    beamEnd:   "rgba(255, 196, 84, 0.04)",
    glowCenter:"rgba(255, 193, 7, 0.26)",
    baseShade: "rgba(217, 138, 43, 0.24)",
    border:    "#c27a22",
    badgeTop:  "#ffe066",
    badgeMid:  "#f59e0b",
    badgeBot:  "#b45309",
    badgeLip:  "#6b2600",
    badgeRim:  "#fff7cc",
    txtTop:    "#ffffff",
    txtMid:    "#ffe66d",
    txtBot:    "#ffb703",
    txtStroke: "#5c1900",
  },
  "S": {
    label: "S",
    hdrTop: "#f062ff",
    hdrMid: "#b522ef",
    hdrBot: "#7e12c2",
    hdrLine: "#5e0d94",
    bodyTop: "#fdfaff",
    bodyBot: "#ead4fb",
    beamStart: "rgba(182, 56, 245, 0.30)",
    beamEnd:   "rgba(216, 132, 255, 0.04)",
    glowCenter:"rgba(192, 84, 255, 0.24)",
    baseShade: "rgba(148, 62, 204, 0.20)",
    border:    "#9539c4",
    badgeTop:  "#f5a3ff",
    badgeMid:  "#a855f7",
    badgeBot:  "#6b21a8",
    badgeLip:  "#3b0764",
    badgeRim:  "#fae8ff",
    txtTop:    "#ffffff",
    txtMid:    "#f5d0fe",
    txtBot:    "#e879f9",
    txtStroke: "#3b0764",
  },
  "A": {
    label: "A",
    hdrTop: "#4ae0ff",
    hdrMid: "#0ea5e9",
    hdrBot: "#0369a1",
    hdrLine: "#075985",
    bodyTop: "#f6fcff",
    bodyBot: "#ceeefe",
    beamStart: "rgba(24, 174, 245, 0.30)",
    beamEnd:   "rgba(125, 211, 252, 0.04)",
    glowCenter:"rgba(56, 189, 248, 0.24)",
    baseShade: "rgba(2, 132, 199, 0.18)",
    border:    "#1e80b8",
    badgeTop:  "#7dd3fc",
    badgeMid:  "#0284c7",
    badgeBot:  "#075985",
    badgeLip:  "#082f49",
    badgeRim:  "#e0f2fe",
    txtTop:    "#ffffff",
    txtMid:    "#bae6fd",
    txtBot:    "#38bdf8",
    txtStroke: "#082f49",
  },
  "B": {
    label: "B",
    hdrTop: "#b8f22c",
    hdrMid: "#72bf0e",
    hdrBot: "#4d8806",
    hdrLine: "#3b6b04",
    bodyTop: "#f9fff2",
    bodyBot: "#d9f0be",
    beamStart: "rgba(114, 191, 14, 0.28)",
    beamEnd:   "rgba(163, 230, 53, 0.04)",
    glowCenter:"rgba(132, 204, 22, 0.22)",
    baseShade: "rgba(77, 136, 6, 0.18)",
    border:    "#5c911a",
    badgeTop:  "#bef264",
    badgeMid:  "#65a30d",
    badgeBot:  "#3f6212",
    badgeLip:  "#1a2e05",
    badgeRim:  "#ecfccb",
    txtTop:    "#ffffff",
    txtMid:    "#d9f99d",
    txtBot:    "#a3e635",
    txtStroke: "#1a2e05",
  },
  "C": {
    label: "C",
    hdrTop: "#e2e8f0",
    hdrMid: "#94a3b8",
    hdrBot: "#64748b",
    hdrLine: "#475569",
    bodyTop: "#f8fafc",
    bodyBot: "#dde5ee",
    beamStart: "rgba(148, 163, 184, 0.28)",
    beamEnd:   "rgba(203, 213, 225, 0.04)",
    glowCenter:"rgba(148, 163, 184, 0.22)",
    baseShade: "rgba(100, 116, 139, 0.18)",
    border:    "#64748b",
    badgeTop:  "#f1f5f9",
    badgeMid:  "#94a3b8",
    badgeBot:  "#475569",
    badgeLip:  "#1e293b",
    badgeRim:  "#ffffff",
    txtTop:    "#ffffff",
    txtMid:    "#e2e8f0",
    txtBot:    "#cbd5e1",
    txtStroke: "#1e293b",
  },
  "D": {
    label: "D",
    hdrTop: "#60a5fa",
    hdrMid: "#2563eb",
    hdrBot: "#1d4ed8",
    hdrLine: "#1e40af",
    bodyTop: "#f4f8ff",
    bodyBot: "#d4e4ff",
    beamStart: "rgba(37, 99, 235, 0.28)",
    beamEnd:   "rgba(96, 165, 250, 0.04)",
    glowCenter:"rgba(59, 130, 246, 0.22)",
    baseShade: "rgba(29, 78, 216, 0.18)",
    border:    "#2563eb",
    badgeTop:  "#93c5fd",
    badgeMid:  "#2563eb",
    badgeBot:  "#1e3a8a",
    badgeLip:  "#172554",
    badgeRim:  "#dbeafe",
    txtTop:    "#ffffff",
    txtMid:    "#bfdbfe",
    txtBot:    "#60a5fa",
    txtStroke: "#172554",
  },
  "E": {
    label: "E",
    hdrTop: "#5eead4",
    hdrMid: "#14b8a6",
    hdrBot: "#0f766e",
    hdrLine: "#115e59",
    bodyTop: "#f2fffd",
    bodyBot: "#ccf5ee",
    beamStart: "rgba(20, 184, 166, 0.28)",
    beamEnd:   "rgba(94, 234, 212, 0.04)",
    glowCenter:"rgba(45, 212, 191, 0.22)",
    baseShade: "rgba(15, 118, 110, 0.18)",
    border:    "#0d9488",
    badgeTop:  "#99f6e4",
    badgeMid:  "#14b8a6",
    badgeBot:  "#115e59",
    badgeLip:  "#042f2e",
    badgeRim:  "#ccfbf1",
    txtTop:    "#ffffff",
    txtMid:    "#99f6e4",
    txtBot:    "#2dd4bf",
    txtStroke: "#042f2e",
  },
  "F": {
    label: "F",
    hdrTop: "#fdba74",
    hdrMid: "#ea580c",
    hdrBot: "#9a3412",
    hdrLine: "#7c2d12",
    bodyTop: "#fff8f2",
    bodyBot: "#f5dec8",
    beamStart: "rgba(234, 88, 12, 0.26)",
    beamEnd:   "rgba(251, 146, 60, 0.04)",
    glowCenter:"rgba(249, 115, 22, 0.20)",
    baseShade: "rgba(154, 52, 18, 0.18)",
    border:    "#b45309",
    badgeTop:  "#fed7aa",
    badgeMid:  "#c2410c",
    badgeBot:  "#7c2d12",
    badgeLip:  "#431407",
    badgeRim:  "#ffedd5",
    txtTop:    "#ffffff",
    txtMid:    "#fed7aa",
    txtBot:    "#fb923c",
    txtStroke: "#431407",
  },
};

/**
 * Xác định cấp độ (S+ | S | A | B) dựa trên loại vật phẩm và giá Ecoin.
 */
export function getItemRarityTier(item) {
  if (!item) return "B";
  const price = Number(item.price ?? item.price_ecoin ?? 0);
  const type = item.type || "character";

  if (type === "character") {
    if (price >= 180000) return "S+";
    if (price >= 170000) return "S";
    if (price >= 160000) return "A";
    return "B";
  }
  if (type === "skin") {
    const skinNum = Number(item.skinNum || item.skin_number || 0);
    if (price >= 135000 || (price === 0 && skinNum >= 3)) return "S+";
    if (price >= 125000 || (price === 0 && skinNum === 2)) return "S";
    if (price >= 115000) return "A";
    return "B";
  }
  if (type === "avatar" || type === "wing") {
    if (price >= 60000) return "S+";
    if (price >= 40000) return "S";
    if (price >= 25000) return "A";
    return "B";
  }
  if (type === "background") {
    if (price >= 100000) return "S+";
    if (price >= 60000) return "S";
    if (price >= 30000) return "A";
    return "B";
  }
  // Fallback chung theo giá
  if (price >= 150000) return "S+";
  if (price >= 80000) return "S";
  if (price >= 30000) return "A";
  return "B";
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/**
 * Tạo (hoặc lấy từ cache) CanvasTexture thẻ vật phẩm theo tier & kích thước.
 */
export function ensureRarityCardTexture(scene, tier, w, h, opts = {}) {
  const safeTier = RARITY_THEMES[tier] ? tier : "B";
  const theme = RARITY_THEMES[safeTier];
  const iw = Math.max(60, Math.round(w));
  const ih = Math.max(60, Math.round(h));
  const drawBadge = opts.drawBadge !== false;
  const hasSheet = !!(scene.textures?.exists(RARITY_BADGE_SHEET_KEY) && RARITY_BADGE_FRAMES[safeTier]);
  const key = `rarity_card_${safeTier}_${iw}x${ih}${drawBadge ? (hasSheet ? "_sp" : "_vc") : "_nb"}`;
  if (scene.textures.exists(key)) return key;

  const DPR = 2;
  const cw = iw * DPR;
  const ch = ih * DPR;
  const cTex = scene.textures.createCanvas(key, cw, ch);
  const ctx = cTex.getContext();
  ctx.save();
  ctx.scale(DPR, DPR);

  const pad = 2;
  const x = pad;
  const y = pad;
  const bw = iw - pad * 2;
  const bh = ih - pad * 2;
  const r = 14;
  const hdrH = Math.round(bh * 0.25);

  // 1. Bóng đổ mềm phía dưới card
  ctx.save();
  ctx.shadowColor = "rgba(70, 42, 10, 0.22)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  roundRectPath(ctx, x, y, bw, bh, r);
  ctx.fillStyle = theme.bodyTop;
  ctx.fill();
  ctx.restore();

  // 2. Clip toàn bộ bên trong bo góc card
  ctx.save();
  roundRectPath(ctx, x, y, bw, bh, r);
  ctx.clip();

  // 2a. Nền body gradient sáng dịu theo tông màu tier
  const bodyGrad = ctx.createLinearGradient(x, y + hdrH, x, y + bh);
  bodyGrad.addColorStop(0, theme.bodyTop);
  bodyGrad.addColorStop(0.75, theme.bodyBot);
  bodyGrad.addColorStop(1, theme.bodyBot);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(x, y, bw, bh);

  // 2b. Quầng sáng tỏa mềm ở tâm phía sau vật phẩm
  const glowGrad = ctx.createRadialGradient(
    x + bw * 0.5, y + hdrH + (bh - hdrH) * 0.45, 4,
    x + bw * 0.5, y + hdrH + (bh - hdrH) * 0.45, bw * 0.65
  );
  glowGrad.addColorStop(0, theme.glowCenter);
  glowGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glowGrad;
  ctx.fillRect(x, y + hdrH, bw, bh - hdrH);

  // 2c. Vệt ánh sáng chéo đặc trưng (góc phải trên → phải dưới)
  const beamGrad = ctx.createLinearGradient(x + bw * 0.55, y + hdrH, x + bw, y + bh);
  beamGrad.addColorStop(0, theme.beamStart);
  beamGrad.addColorStop(0.65, theme.beamStart);
  beamGrad.addColorStop(1, theme.beamEnd);
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(x + bw * 0.72, y + hdrH);
  ctx.lineTo(x + bw, y + hdrH);
  ctx.lineTo(x + bw, y + bh);
  ctx.lineTo(x + bw * 0.44, y + bh);
  ctx.closePath();
  ctx.fill();

  // Vệt sáng chéo mảnh phụ tạo chiều sâu ánh kính
  ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
  ctx.beginPath();
  ctx.moveTo(x + bw * 0.62, y + hdrH);
  ctx.lineTo(x + bw * 0.71, y + hdrH);
  ctx.lineTo(x + bw * 0.43, y + bh);
  ctx.lineTo(x + bw * 0.34, y + bh);
  ctx.closePath();
  ctx.fill();

  // 2d. Dải nền dịu phía đáy card
  const botGrad = ctx.createLinearGradient(x, y + bh - 22, x, y + bh);
  botGrad.addColorStop(0, "rgba(255,255,255,0)");
  botGrad.addColorStop(1, theme.baseShade);
  ctx.fillStyle = botGrad;
  ctx.fillRect(x, y + bh - 22, bw, 22);

  // 2e. Thanh Header màu bóng (S+ Vàng, S Tím, A Xanh dương, B Xanh lá)
  const hdrGrad = ctx.createLinearGradient(x, y, x, y + hdrH);
  hdrGrad.addColorStop(0, theme.hdrTop);
  hdrGrad.addColorStop(0.52, theme.hdrMid);
  hdrGrad.addColorStop(1, theme.hdrBot);
  ctx.fillStyle = hdrGrad;
  ctx.fillRect(x, y, bw, hdrH);

  // Gloss trắng bóng nửa trên header
  const glossGrad = ctx.createLinearGradient(x, y, x, y + hdrH * 0.55);
  glossGrad.addColorStop(0, "rgba(255,255,255,0.48)");
  glossGrad.addColorStop(1, "rgba(255,255,255,0.06)");
  ctx.fillStyle = glossGrad;
  ctx.fillRect(x + 2, y + 1, bw - 4, hdrH * 0.48);

  // Đường ngăn cách dưới header
  ctx.fillStyle = theme.hdrLine;
  ctx.fillRect(x, y + hdrH - 1.5, bw, 1.5);

  // 2f. Huy hiệu cấp độ góc trên phải phần body (nếu drawBadge = true)
  if (drawBadge) {
    const badgeFrame = RARITY_BADGE_FRAMES[safeTier];
    const badgeSheetImg = hasSheet
      ? scene.textures.get(RARITY_BADGE_SHEET_KEY).getSourceImage()
      : null;

    if (badgeSheetImg && badgeFrame) {
      const badgeH = 25;
      const badgeW = Math.round(badgeH * (badgeFrame.w / badgeFrame.h));
      const px = x + bw - badgeW - 4;
      const py = y + hdrH + 4;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.shadowColor = "rgba(0, 0, 0, 0.32)";
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1.5;
      ctx.drawImage(
        badgeSheetImg,
        badgeFrame.x, badgeFrame.y, badgeFrame.w, badgeFrame.h,
        px, py, badgeW, badgeH
      );
      ctx.restore();
    } else {
      // Fallback vector nếu sprite sheet chưa được nạp
      const pillW = safeTier.length > 1 ? 34 : 26;
      const pillH = 20;
      const px = x + bw - pillW - 5;
      const py = y + hdrH + 5;
      const pr = 7;

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.38)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2.5;
      roundRectPath(ctx, px, py + 2, pillW, pillH, pr);
      ctx.fillStyle = theme.badgeLip;
      ctx.fill();
      ctx.restore();

      roundRectPath(ctx, px, py + 2, pillW, pillH, pr);
      ctx.fillStyle = theme.badgeLip;
      ctx.fill();

      const badgeGrad = ctx.createLinearGradient(px, py, px, py + pillH);
      badgeGrad.addColorStop(0, theme.badgeTop);
      badgeGrad.addColorStop(0.52, theme.badgeMid);
      badgeGrad.addColorStop(1, theme.badgeBot);
      roundRectPath(ctx, px, py, pillW, pillH, pr);
      ctx.fillStyle = badgeGrad;
      ctx.fill();

      ctx.save();
      roundRectPath(ctx, px, py, pillW, pillH, pr);
      ctx.clip();
      const bGloss = ctx.createLinearGradient(px, py, px, py + pillH * 0.52);
      bGloss.addColorStop(0, "rgba(255,255,255,0.62)");
      bGloss.addColorStop(1, "rgba(255,255,255,0.05)");
      ctx.fillStyle = bGloss;
      ctx.fillRect(px + 1.5, py + 1, pillW - 3, pillH * 0.48);
      ctx.restore();

      roundRectPath(ctx, px, py, pillW, pillH, pr);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = theme.badgeRim;
      ctx.stroke();

      const tcx = px + pillW / 2 - 0.5;
      const tcy = py + pillH / 2 + 0.5;
      ctx.font = `italic 900 ${safeTier.length > 1 ? 12.5 : 13.5}px "Signika", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";

      ctx.lineWidth = 3.2;
      ctx.strokeStyle = theme.txtStroke;
      ctx.strokeText(theme.label, tcx + 0.6, tcy + 1.3);

      ctx.lineWidth = 2.6;
      ctx.strokeStyle = theme.txtStroke;
      ctx.strokeText(theme.label, tcx, tcy);

      const txtGrad = ctx.createLinearGradient(tcx, py + 3, tcx, py + pillH - 3);
      txtGrad.addColorStop(0, theme.txtTop);
      txtGrad.addColorStop(0.55, theme.txtMid);
      txtGrad.addColorStop(1, theme.txtBot);
      ctx.fillStyle = txtGrad;
      ctx.fillText(theme.label, tcx, tcy);
    }
  }

  ctx.restore();

  // 3. Viền ngoài bo tròn gọn gàng
  roundRectPath(ctx, x, y, bw, bh, r);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  // Viền sáng mảnh bên trong
  roundRectPath(ctx, x + 1.2, y + 1.2, bw - 2.4, bh - 2.4, r - 1);
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.stroke();

  ctx.restore();
  cTex.refresh();
  return key;
}

/**
 * Cắt riêng 1 huy hiệu từ assets/ui/shared/item.png thành CanvasTexture có bóng đổ nhẹ
 * và đặt ở góc trên phải phần body card (nằm TRÊN ảnh nhân vật / phông nền / avatar).
 */
export function createRarityBadgeImage(scene, tier, cardW, cardH, opts = {}) {
  const safeTier = RARITY_BADGE_FRAMES[tier] ? tier : "B";
  const frame = RARITY_BADGE_FRAMES[safeTier];
  if (!scene.textures?.exists(RARITY_BADGE_SHEET_KEY) || !frame) return null;

  const badgeH = opts.badgeH || 25;
  const badgeW = Math.round(badgeH * (frame.w / frame.h));
  const shadowPad = 5;
  const texKey = `rarity_badge_crop_v2_${safeTier}_${badgeW}x${badgeH}`;

  if (!scene.textures.exists(texKey)) {
    const DPR = 2;
    const cw = (badgeW + shadowPad * 2) * DPR;
    const ch = (badgeH + shadowPad * 2) * DPR;
    const cTex = scene.textures.createCanvas(texKey, cw, ch);
    const ctx = cTex.getContext();
    const sheetImg = scene.textures.get(RARITY_BADGE_SHEET_KEY).getSourceImage();
    ctx.save();
    ctx.scale(DPR, DPR);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
    ctx.shadowBlur = 3.5;
    ctx.shadowOffsetY = 1.5;
    ctx.drawImage(
      sheetImg,
      frame.x, frame.y, frame.w, frame.h,
      shadowPad, shadowPad, badgeW, badgeH
    );
    ctx.restore();
    cTex.refresh();
  }

  const pad = 2;
  const bw = Math.max(60, Math.round(cardW)) - pad * 2;
  const bh = Math.max(60, Math.round(cardH)) - pad * 2;
  const hdrH = Math.round(bh * 0.25);
  const px = pad + bw - badgeW - 4 - shadowPad;
  const py = pad + hdrH + 4 - shadowPad;

  return scene.add.image(px, py, texKey)
    .setOrigin(0, 0)
    .setDisplaySize(badgeW + shadowPad * 2, badgeH + shadowPad * 2);
}
