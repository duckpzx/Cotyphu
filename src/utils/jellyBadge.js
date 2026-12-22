/**
 * jellyBadge.js — Tạo nhãn 3D Jelly / Candy sắc nét (chuẩn khối nổi 3D kiểu icon S+ / S / B)
 * Tự co cỡ chữ trước khi vẽ để hiển thị đúng tỷ lệ 1:1 trên WebGL, không bị mờ do scale.
 */

const JELLY_PALETTES = {
  green:  { top: "#b6ff4d", mid: "#28c90a", bot: "#0c8f04", lip: "#085c02", glowBot: "#8eff66", border: "#0a4f03", textTop: "#ffffff", textBot: "#e6ffcc", stroke: "#083d02" },
  blue:   { top: "#8ceeff", mid: "#199cf2", bot: "#065ec4", lip: "#04387d", glowBot: "#85ebff", border: "#033373", textTop: "#ffffff", textBot: "#d9f3ff", stroke: "#022659" },
  purple: { top: "#f8a8ff", mid: "#aa22f5", bot: "#6d00cc", lip: "#410080", glowBot: "#ec99ff", border: "#390070", textTop: "#ffffff", textBot: "#f6dbff", stroke: "#2c0059" },
  gold:   { top: "#fff366", mid: "#ff9900", bot: "#de4500", lip: "#852200", glowBot: "#ffd95c", border: "#731e00", textTop: "#fffef5", textBot: "#ffe880", stroke: "#591600" },
  amber:  { top: "#ffedb3", mid: "#d98e24", bot: "#964f06", lip: "#572a02", glowBot: "#ffd97d", border: "#4d2402", textTop: "#ffffff", textBot: "#fff4d1", stroke: "#3d1a00" },
  red:    { top: "#ff9e96", mid: "#f0382e", bot: "#b81010", lip: "#6e0606", glowBot: "#ff8c82", border: "#5c0404", textTop: "#ffffff", textBot: "#ffe0dd", stroke: "#470303" },
  cyan:   { top: "#b8ffff", mid: "#17c8de", bot: "#067da6", lip: "#044c69", glowBot: "#9ef7ff", border: "#034059", textTop: "#ffffff", textBot: "#e0fcff", stroke: "#022d40" },
  silver: { top: "#ffffff", mid: "#aebfd4", bot: "#6d8099", lip: "#415063", glowBot: "#e6eef7", border: "#334052", textTop: "#ffffff", textBot: "#eef4fa", stroke: "#222c38" },
  slate:  { top: "#dce5f0", mid: "#8b9cb0", bot: "#59687a", lip: "#374250", glowBot: "#c7d4e3", border: "#2c3642", textTop: "#f5f8fc", textBot: "#d8e2ed", stroke: "#1f2730" },
};

export const VIP_TIER_JELLY_PALETTE = {
  F: "amber",
  E: "cyan",
  D: "blue",
  C: "silver",
  SS: "gold",
  VIP: "purple",
};

const _domJellyCache = new Map();

function ensureDomJellyStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById("cpvm-dom-jelly-css")) return;
  const style = document.createElement("style");
  style.id = "cpvm-dom-jelly-css";
  style.textContent = `
    .cpvm-dom-jelly {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
      line-height: 0;
      user-select: none;
      flex-shrink: 0;
    }
    .cpvm-dom-jelly-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      margin: 0;
      border: none;
      background: transparent;
      line-height: 0;
      cursor: pointer;
      user-select: none;
      flex-shrink: 0;
      transition: filter 0.12s ease, transform 0.12s ease;
    }
    .cpvm-dom-jelly-btn:hover:not(:disabled) {
      filter: brightness(1.07);
      transform: translateY(-1px);
    }
    .cpvm-dom-jelly-btn:active:not(:disabled) {
      transform: translateY(1px);
    }
    .cpvm-dom-jelly-btn:disabled {
      cursor: default;
      opacity: 0.94;
    }
  `;
  document.head.appendChild(style);
}

function escapeHtmlAttr(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function traceRR(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.arcTo(x + w, y, x + w, y + k, k);
  ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
  ctx.lineTo(x + k, y + h);
  ctx.arcTo(x, y + h, x, y + h - k, k);
  ctx.arcTo(x, y, x + k, y, k);
  ctx.closePath();
}

function renderJellyBadgeCanvas({
  text = "",
  palette = "gold",
  height = 28,
  fontSize = 12.5,
  radius = 9,
  padX = 11,
  minWidth = 56,
  maxWidth = null,
} = {}) {
  const label = String(text ?? "");
  const palKey = JELLY_PALETTES[palette] ? palette : "gold";
  const pal = JELLY_PALETTES[palKey];
  const h = Math.round(height);
  const depth3d = h < 22 ? 1.45 : 1.6;
  const pad = 4;

  // Đo và tự co cỡ chữ TRƯỚC khi vẽ để không bao giờ phải scale-down texture trên WebGL (tránh mờ)
  const measureCvs = document.createElement("canvas");
  const mCtx = measureCvs.getContext("2d");
  let fs = fontSize;
  let px = padX;
  const measureW = (f, p) => {
    mCtx.font = `900 ${f}px Signika, 'Segoe UI', Arial, sans-serif`;
    return Math.max(minWidth, Math.ceil(mCtx.measureText(label).width) + p * 2);
  };
  let w = measureW(fs, px);
  if (maxWidth && w > maxWidth) {
    px = Math.max(6, padX - 2);
    w = measureW(fs, px);
    while (w > maxWidth && fs > 8.0) {
      fs = Math.round((fs - 0.4) * 10) / 10;
      w = measureW(fs, px);
    }
    w = Math.min(Math.round(maxWidth), w);
  }

  const cw = w + pad * 2;
  const ch = Math.ceil(h + depth3d) + pad * 2;
  const fontReady = (typeof document !== "undefined" && document.fonts?.check?.("700 12px Signika")) ? "1" : "0";
  const key = `jelly_badge_v4_${palKey}_${w}x${h}_r${radius}_f${fs}_fr${fontReady}_${label}`;

  return {
    key,
    w: cw,
    h: ch,
    bodyW: w,
    bodyH: h + depth3d,
    pad,
    draw() {
      const DPR = 2;
      const cvs = document.createElement("canvas");
      cvs.width = cw * DPR;
      cvs.height = ch * DPR;
      const ctx = cvs.getContext("2d");
      ctx.scale(DPR, DPR);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const x = pad, y = pad;

      // 1) Đổ bóng mềm xuống nền giấy
      ctx.save();
      ctx.shadowColor = "rgba(40, 18, 0, 0.24)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1.5;
      traceRR(ctx, x, y + depth3d, w, h, radius);
      ctx.fillStyle = pal.lip;
      ctx.fill();
      ctx.restore();

      // 2) Đế nổi 3D mảnh mềm mại
      traceRR(ctx, x, y + depth3d, w, h, radius);
      ctx.fillStyle = pal.lip;
      ctx.fill();

      // 3) Thân trên 3D Jelly gradient
      ctx.save();
      traceRR(ctx, x, y, w, h, radius);
      ctx.clip();

      const bodyG = ctx.createLinearGradient(0, y, 0, y + h);
      bodyG.addColorStop(0.0, pal.top);
      bodyG.addColorStop(0.45, pal.mid);
      bodyG.addColorStop(0.88, pal.bot);
      bodyG.addColorStop(1.0, pal.glowBot);
      ctx.fillStyle = bodyG;
      ctx.fillRect(x, y, w, h);

      // 4) Vòm bóng kính sắc nét nửa trên
      const glossG = ctx.createLinearGradient(0, y + 1, 0, y + h * 0.54);
      glossG.addColorStop(0, "rgba(255,255,255,0.72)");
      glossG.addColorStop(0.55, "rgba(255,255,255,0.18)");
      glossG.addColorStop(1, "rgba(255,255,255,0)");
      traceRR(ctx, x + 2, y + 1.5, w - 4, h * 0.48, Math.max(3, radius - 2));
      ctx.fillStyle = glossG;
      ctx.fill();

      // 5) Điểm sáng bầu dục góc trên trái (tự co tỷ lệ cho badge cỡ nhỏ)
      const shineScale = Math.min(1, h / 26);
      ctx.save();
      ctx.translate(x + Math.max(6, 9 * shineScale), y + Math.max(4.2, 6 * shineScale));
      ctx.rotate(-0.5);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.8 * shineScale, 1.5 * shineScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 6) Viền sáng nội vi (inner bevel rim)
      ctx.strokeStyle = "rgba(255,255,255,0.48)";
      ctx.lineWidth = 1.2;
      traceRR(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
      ctx.stroke();
      ctx.restore();

      // 7) Viền ngoài mảnh mềm mại
      traceRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
      ctx.lineWidth = 0.95;
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      // 8) Chữ nổi 3D (đổ khối xuống + viền sắc co theo cỡ chữ để dấu tiếng Việt luôn rõ nét)
      const textX = x + w / 2;
      const textY = y + h / 2 + 0.5;
      const strokeW = fs < 11.5 ? Math.max(1.8, fs * 0.21) : 2.6;
      const dropY = fs < 11.5 ? 0.85 : 1.1;
      const tgPad = Math.max(2.5, Math.min(5, h * 0.18));
      ctx.save();
      ctx.font = `900 ${fs}px Signika, 'Segoe UI', Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";

      // Bóng khối 3D của chữ
      ctx.lineWidth = strokeW;
      ctx.strokeStyle = pal.stroke;
      ctx.strokeText(label, textX, textY + dropY);
      ctx.strokeText(label, textX, textY);

      const tg = ctx.createLinearGradient(0, y + tgPad, 0, y + h - tgPad);
      tg.addColorStop(0, pal.textTop);
      tg.addColorStop(1, pal.textBot);
      ctx.fillStyle = tg;
      ctx.fillText(label, textX, textY);
      ctx.restore();

      return cvs;
    },
  };
}

export function getJellyBadgeTexture(scene, opts = {}) {
  const spec = renderJellyBadgeCanvas(opts);
  if (!scene.textures.exists(spec.key)) {
    scene.textures.addCanvas(spec.key, spec.draw());
  }
  return { key: spec.key, w: spec.w, h: spec.h, bodyW: spec.bodyW, bodyH: spec.bodyH, pad: spec.pad };
}

/**
 * Tạo chỉ phần thân nhãn 3D Jelly (không có chữ) ở 2x HiDPI để ghép icon / nội dung tùy biến
 * (VD: [icon Ecoin] 185,000 hoặc giá gốc gạch ngang + giá giảm VIP).
 */
export function getJellyBadgeBgTexture(scene, {
  width = 120,
  height = 28,
  palette = "amber",
  radius = 9,
} = {}) {
  const w = Math.max(24, Math.round(width));
  const h = Math.max(16, Math.round(height));
  const palKey = JELLY_PALETTES[palette] ? palette : "amber";
  const pal = JELLY_PALETTES[palKey];
  const depth3d = 1.6;
  const pad = 4;
  const cw = w + pad * 2;
  const ch = Math.ceil(h + depth3d) + pad * 2;
  const key = `jelly_badge_bg_v3_${palKey}_${w}x${h}_r${radius}`;

  if (!scene.textures.exists(key)) {
    const DPR = 2;
    const cvs = document.createElement("canvas");
    cvs.width = cw * DPR;
    cvs.height = ch * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const x = pad, y = pad;

    ctx.save();
    ctx.shadowColor = "rgba(40, 18, 0, 0.28)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    traceRR(ctx, x, y + depth3d, w, h, radius);
    ctx.fillStyle = pal.lip;
    ctx.fill();
    ctx.restore();

    traceRR(ctx, x, y + depth3d, w, h, radius);
    ctx.fillStyle = pal.lip;
    ctx.fill();

    ctx.save();
    traceRR(ctx, x, y, w, h, radius);
    ctx.clip();

    const bodyG = ctx.createLinearGradient(0, y, 0, y + h);
    bodyG.addColorStop(0.0, pal.top);
    bodyG.addColorStop(0.45, pal.mid);
    bodyG.addColorStop(0.88, pal.bot);
    bodyG.addColorStop(1.0, pal.glowBot);
    ctx.fillStyle = bodyG;
    ctx.fillRect(x, y, w, h);

    const glossG = ctx.createLinearGradient(0, y + 1, 0, y + h * 0.54);
    glossG.addColorStop(0, "rgba(255,255,255,0.72)");
    glossG.addColorStop(0.55, "rgba(255,255,255,0.18)");
    glossG.addColorStop(1, "rgba(255,255,255,0)");
    traceRR(ctx, x + 2, y + 1.5, w - 4, h * 0.48, Math.max(3, radius - 2));
    ctx.fillStyle = glossG;
    ctx.fill();

    ctx.save();
    ctx.translate(x + 9, y + 6);
    ctx.rotate(-0.5);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.8, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "rgba(255,255,255,0.48)";
    ctx.lineWidth = 1.2;
    traceRR(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
    ctx.stroke();
    ctx.restore();

    traceRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
    ctx.lineWidth = 0.95;
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    scene.textures.addCanvas(key, cvs);
  }

  return { key, w: cw, h: ch, bodyW: w, bodyH: h + depth3d, pad };
}

/**
 * Tạo DataURL 2x sắc nét cho nhãn 3D Jelly (dùng tái sử dụng trên mọi DOM Modal / HTML UI,
 * đồng bộ 100% pixel-for-pixel với createJellyBadge trong Túi Đồ).
 */
export function getJellyBadgeDataURL(opts = {}) {
  const spec = renderJellyBadgeCanvas(opts);
  let cached = _domJellyCache.get(spec.key);
  if (!cached) {
    const cvs = spec.draw();
    cached = {
      dataUrl: cvs.toDataURL("image/png"),
      width: spec.w,
      height: spec.h,
      bodyW: spec.bodyW,
      bodyH: spec.bodyH,
      pad: spec.pad,
    };
    _domJellyCache.set(spec.key, cached);
  }
  return cached;
}

/**
 * Tạo HTML nhãn hoặc nút 3D Jelly sắc nét tái sử dụng cho DOM (tương đương createJellyBadge của Phaser).
 */
export function buildDomJellyBadgeHtml({
  text = "",
  palette = "gold",
  height = 28,
  fontSize = 12.5,
  radius = 9,
  padX = 12,
  minWidth = 56,
  maxWidth = null,
  asButton = false,
  id = "",
  disabled = false,
  className = "",
  title = "",
} = {}) {
  ensureDomJellyStyles();
  const info = getJellyBadgeDataURL({ text, palette, height, fontSize, radius, padX, minWidth, maxWidth });
  const alt = escapeHtmlAttr(text);
  const titleAttr = title ? ` title="${escapeHtmlAttr(title)}"` : "";
  const idAttr = id ? ` id="${escapeHtmlAttr(id)}"` : "";
  const cls = `${asButton ? "cpvm-dom-jelly-btn" : "cpvm-dom-jelly"}${className ? ` ${escapeHtmlAttr(className)}` : ""}`;
  const img = `<img src="${info.dataUrl}" alt="${alt}" draggable="false" style="display:block;width:${info.width}px;height:${info.height}px;pointer-events:none;user-select:none;" />`;
  if (asButton) {
    return `<button type="button"${idAttr} class="${cls}"${titleAttr}${disabled ? " disabled" : ""} style="margin:-3px;">${img}</button>`;
  }
  return `<span${idAttr} class="${cls}"${titleAttr} style="margin:-3px;">${img}</span>`;
}

export function createJellyBadge(scene, {
  text = "",
  palette = "gold",
  height = 28,
  fontSize = 12.5,
  radius = 9,
  padX = 11,
  minWidth = 56,
  maxWidth = null,
  x = 0,
  y = 0,
  originX = 0.5,
  originY = 0.5,
  depth = 6,
} = {}) {
  const info = getJellyBadgeTexture(scene, { text, palette, height, fontSize, radius, padX, minWidth, maxWidth });
  const img = scene.add.image(Math.round(x), Math.round(y), info.key)
    .setOrigin(originX, originY)
    .setDisplaySize(info.w, info.h)
    .setDepth(depth);
  return { img, width: info.w, height: info.h, info };
}
