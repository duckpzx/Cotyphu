export const PLAYER_PANEL_COLORS = {
  blue: {
    color: 0x168be8,
    light: 0x5cc4ff,
    dark: 0x0a5eb5,
    rim: 0x93d5ff,
    innerBg: 0x072447,
    barDark: "#07478c",
    barMid: "#0e74cb",
    barBright: "#26a0f5",
    ringLight: "#5cc4ff",
    ringMid: "#168be8",
    ringDark: "#0a5eb5",
  },
  red: {
    color: 0xe53e3e,
    light: 0xf87171,
    dark: 0xb91c1c,
    rim: 0xfca5a5,
    innerBg: 0x3a0c12,
    barDark: "#8b1318",
    barMid: "#d6282e",
    barBright: "#f04444",
    ringLight: "#f87171",
    ringMid: "#e53e3e",
    ringDark: "#b91c1c",
  },
  orange: {
    color: 0xeb8c15,
    light: 0xffd166,
    dark: 0xa84b06,
    rim: 0xffe099,
    innerBg: 0x3b1b06,
    barDark: "#803604",
    barMid: "#c7680b",
    barBright: "#f7a628",
    ringLight: "#ffd166",
    ringMid: "#eb8c15",
    ringDark: "#a84b06",
  },
  purple: {
    color: 0x9b3ae6,
    light: 0xd896ff,
    dark: 0x6114a3,
    rim: 0xe9c4ff,
    innerBg: 0x260942,
    barDark: "#4c1182",
    barMid: "#7e25c7",
    barBright: "#b557f5",
    ringLight: "#d896ff",
    ringMid: "#9b3ae6",
    ringDark: "#6114a3",
  },
};

export const PLAYER_RANK_STYLES = {
  1: {
    light: "#fcd34d",
    mid: "#d97706",
    dark: "#78350f",
    rim: "#451a03",
    numColor: "#ffffff",
    supColor: "#fef3c7",
    stroke: "#451a03",
  },
  2: {
    light: "#8c662e",
    mid: "#3f2b10",
    dark: "#170f05",
    rim: "#c89d54",
    numColor: "#fde68a",
    supColor: "#f3cf7a",
    stroke: "#090704",
  },
  3: {
    light: "#e2e8f0",
    mid: "#64748b",
    dark: "#1e293b",
    rim: "#334155",
    numColor: "#ffffff",
    supColor: "#e2e8f0",
    stroke: "#0f172a",
  },
  4: {
    light: "#64748b",
    mid: "#334155",
    dark: "#0f172a",
    rim: "#475569",
    numColor: "#cbd5e1",
    supColor: "#94a3b8",
    stroke: "#090d16",
  },
};

export function playerPanelBodyCorners(radius, isLeft, isTop) {
  return [!isLeft && !isTop, isLeft && !isTop, isLeft && isTop, !isLeft && isTop].map(rounded => rounded ? radius : 0);
}

/**
 * Generates HiDPI (2x) panel textures for the corner HUD:
 * - "body": Pure borderless translucent smoky charcoal glass (Bản A reference)
 * - "ribbon": Seamless directional horizontal gradient name bar (no hard outer stroke)
 */
export function playerPanelTexture(scene, kind, width, height, palette, isLeft, isTop) {
  const w = Math.max(4, Math.round(width));
  const h = Math.max(4, Math.round(height));
  const key = `board_player_v2_${kind}_${w}x${h}_${palette.color}_${Number(isLeft)}${Number(isTop)}`;
  if (scene.textures.exists(key)) return key;

  const texture = scene.textures.createCanvas(key, w * 2, h * 2);
  const ctx = texture.getContext();
  const isBody = kind === "body";
  const r = isBody ? Math.min(10, h * 0.22) : Math.min(9, h * 0.28);
  const corners = isBody
    ? playerPanelBodyCorners(r, isLeft, isTop)
    : (isLeft ? [0, r, r, 0] : [r, 0, 0, r]);

  ctx.scale(2, 2);
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, corners);

  if (isBody) {
    // Borderless smoky charcoal translucent glass — blends naturally into the map
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(34, 38, 44, 0.78)");
    grad.addColorStop(0.55, "rgba(46, 51, 58, 0.68)");
    grad.addColorStop(1, "rgba(58, 63, 70, 0.56)");
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft cast shadow from the adjacent name ribbon onto the smoky glass body
    ctx.save();
    ctx.clip();
    const shadowH = Math.min(8, h * 0.14);
    if (isTop) {
      const sh = ctx.createLinearGradient(0, 0, 0, shadowH);
      sh.addColorStop(0, "rgba(0, 0, 0, 0.26)");
      sh.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = sh;
      ctx.fillRect(0, 0, w, shadowH);
    } else {
      const sh = ctx.createLinearGradient(0, h - shadowH, 0, h);
      sh.addColorStop(0, "rgba(0, 0, 0, 0)");
      sh.addColorStop(1, "rgba(0, 0, 0, 0.26)");
      ctx.fillStyle = sh;
      ctx.fillRect(0, h - shadowH, w, shadowH);
    }
    ctx.restore();
  } else {
    // Seamless directional horizontal gradient: darkened behind avatar → bright outward
    const grad = isLeft
      ? ctx.createLinearGradient(0, 0, w, 0)
      : ctx.createLinearGradient(w, 0, 0, 0);
    grad.addColorStop(0, palette.barDark);
    grad.addColorStop(0.28, palette.barMid);
    grad.addColorStop(0.72, palette.barBright);
    grad.addColorStop(1, palette.barBright);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Subtle top gloss sheen
    const gloss = ctx.createLinearGradient(0, 0, 0, h * 0.50);
    gloss.addColorStop(0, "rgba(255, 255, 255, 0.28)");
    gloss.addColorStop(1, "rgba(255, 255, 255, 0.02)");
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, w, h * 0.50);

    // Subtle bottom edge depth
    const bottomShade = ctx.createLinearGradient(0, h * 0.76, 0, h);
    bottomShade.addColorStop(0, "rgba(0, 0, 0, 0)");
    bottomShade.addColorStop(1, "rgba(0, 0, 0, 0.20)");
    ctx.fillStyle = bottomShade;
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    ctx.restore();
  }

  texture.refresh();
  return key;
}

/**
 * Chunky, smooth, 1-piece matte-3D colored avatar ring (no white concentric rings).
 */
export function playerAvatarRingTexture(scene, outerR, innerR, palette) {
  const oR = Math.max(8, Math.round(outerR));
  const iR = Math.max(4, Math.round(innerR));
  const pad = 10;
  const size = (oR + pad) * 2;
  const key = `board_player_v2_ring_${oR}_${iR}_${palette.color}`;
  if (scene.textures.exists(key)) return { key, size };

  const texture = scene.textures.createCanvas(key, size * 2, size * 2);
  const ctx = texture.getContext();
  const cx = size / 2;
  const cy = size / 2;

  ctx.scale(2, 2);

  // Soft outer drop shadow + chunky smooth matte-3D colored body
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.44)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  const ringGrad = ctx.createRadialGradient(
    cx - oR * 0.34,
    cy - oR * 0.36,
    oR * 0.10,
    cx,
    cy,
    oR
  );
  ringGrad.addColorStop(0, palette.ringLight);
  ringGrad.addColorStop(0.56, palette.ringMid);
  ringGrad.addColorStop(1, palette.ringDark);
  ctx.beginPath();
  ctx.arc(cx, cy, oR, 0, Math.PI * 2);
  ctx.fillStyle = ringGrad;
  ctx.fill();
  ctx.restore();

  // Gentle upper specular highlight blended into the colored ring (not a hard white stroke)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, oR, 0, Math.PI * 2);
  ctx.clip();
  const specGrad = ctx.createLinearGradient(cx, cy - oR, cx, cy);
  specGrad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
  specGrad.addColorStop(0.6, "rgba(255, 255, 255, 0.04)");
  specGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = specGrad;
  ctx.fillRect(cx - oR, cy - oR, oR * 2, oR);
  ctx.restore();

  // Smooth inner shadow lip right around the avatar cavity
  const colorHex = `#${palette.innerBg.toString(16).padStart(6, "0")}`;
  ctx.beginPath();
  ctx.arc(cx, cy, iR, 0, Math.PI * 2);
  ctx.fillStyle = colorHex;
  ctx.fill();

  // Inset shadow inside avatar cavity so avatar sits flush inside the chunky ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, iR, 0, Math.PI * 2);
  ctx.clip();
  const insetGrad = ctx.createRadialGradient(cx, cy + 1, Math.max(1, iR - 5), cx, cy, iR + 1);
  insetGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
  insetGrad.addColorStop(1, "rgba(0, 0, 0, 0.56)");
  ctx.fillStyle = insetGrad;
  ctx.fillRect(cx - iR, cy - iR, iR * 2, iR * 2);
  ctx.restore();

  texture.refresh();
  return { key, size };
}

/**
 * 3D metallic rank medallion coin (1st copper-gold, 2nd dark-bronze, 3rd silver, 4th slate).
 */
export function playerRankCoinTexture(scene, radius, rank = 1) {
  const r = Math.max(8, Math.round(radius));
  const rk = Math.max(1, Math.min(4, Number(rank) || 1));
  const pad = 6;
  const size = (r + pad) * 2;
  const key = `board_player_v2_rank_${r}_${rk}`;
  if (scene.textures.exists(key)) return { key, size };

  const st = PLAYER_RANK_STYLES[rk] || PLAYER_RANK_STYLES[4];
  const texture = scene.textures.createCanvas(key, size * 2, size * 2);
  const ctx = texture.getContext();
  const cx = size / 2;
  const cy = size / 2;

  ctx.scale(2, 2);

  // Drop shadow + radial metallic coin fill
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  const coinGrad = ctx.createRadialGradient(
    cx - r * 0.34,
    cy - r * 0.36,
    r * 0.08,
    cx,
    cy,
    r
  );
  coinGrad.addColorStop(0, st.light);
  coinGrad.addColorStop(0.58, st.mid);
  coinGrad.addColorStop(1, st.dark);
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.fillStyle = coinGrad;
  ctx.fill();
  ctx.restore();

  // Crisp metallic outer rim
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = st.rim;
  ctx.stroke();

  // Subtle upper inner sheen
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2.2, 0, Math.PI * 2);
  ctx.clip();
  const shine = ctx.createLinearGradient(cx, cy - r, cx, cy);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.30)");
  shine.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = shine;
  ctx.fillRect(cx - r, cy - r, r * 2, r);
  ctx.restore();

  texture.refresh();
  return { key, size };
}

/**
 * Clean borderless smoky glass placeholder for an empty mini tarot slot.
 */
export function playerEmptyTarotSlotTexture(scene, width, height) {
  const w = Math.max(8, Math.round(width));
  const h = Math.max(8, Math.round(height));
  const key = `board_player_v2_empty_tarot_${w}x${h}`;
  if (scene.textures.exists(key)) return key;

  const texture = scene.textures.createCanvas(key, w * 2, h * 2);
  const ctx = texture.getContext();
  const r = Math.min(6, w * 0.15);

  ctx.scale(2, 2);
  ctx.beginPath();
  ctx.roundRect(0.5, 0.5, w - 1, h - 1, r);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "rgba(24, 30, 38, 0.58)");
  grad.addColorStop(1, "rgba(38, 44, 52, 0.44)");
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();

  texture.refresh();
  return key;
}
