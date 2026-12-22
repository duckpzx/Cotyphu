// =============================================================================
// src/utils/tarotCardVisuals.js
// Single Source of Truth cho texture Canvas & helper dùng chung trên Thẻ Bài Tarot:
//  - Badge "LV 1 / LV 2" nghiêng vàng kem viền mảnh (2x Retina Canvas)
//  - Ngôi sao vàng 3D bầu tròn (3x Retina Canvas)
//  - Bảng màu 3D Jelly đồng bộ Túi Đồ / Shop / Tarot
//  - Pure formatting helpers (escapeHtml, formatShortNumber)
// =============================================================================

export const LUCK_BOOK_URL = "assets/gameplay/books/10.png";

export const JELLY_PALETTES = Object.freeze({
  amber:  { top: "#ffedb3", mid: "#d98e24", bot: "#964f06", glowBot: "#ffd97d", lip: "#572a02", border: "#4d2402", stroke: "#3d1a00" },
  gold:   { top: "#fff366", mid: "#ff9900", bot: "#de4500", glowBot: "#ffd95c", lip: "#852200", border: "#731e00", stroke: "#591600" },
  purple: { top: "#f8a8ff", mid: "#aa22f5", bot: "#6d00cc", glowBot: "#ec99ff", lip: "#410080", border: "#390070", stroke: "#2c0059" },
  blue:   { top: "#8ceeff", mid: "#199cf2", bot: "#065ec4", glowBot: "#85ebff", lip: "#04387d", border: "#033373", stroke: "#022659" },
  green:  { top: "#b6ff4d", mid: "#28c90a", bot: "#0c8f04", glowBot: "#8eff66", lip: "#085c02", border: "#0a4f03", stroke: "#083d02" },
  red:    { top: "#ffadc0", mid: "#e82b4d", bot: "#a60b28", glowBot: "#ff8ca3", lip: "#5e0415", border: "#4d0311", stroke: "#3b020c" },
});

export function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatShortNumber(n) {
  const v = Number(n || 0);
  if (v >= 1000000) return `${(v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1)}M`;
  if (v >= 1000) return `${Math.round(v / 1000)}K`;
  return String(v);
}

const _lvBadgeCache = new Map();

/**
 * Tạo texture chữ "LV 1 / LV 2" nghiêng vàng kem viền mảnh đồng bộ 100% TarotScene.
 * Kết quả được cache theo (lv, cardW) để tránh render lại Canvas.
 */
export function getLvBadgeInfo(lv, cardW = 104) {
  const level = Number(lv) >= 2 ? 2 : 1;
  const key = `${level}_${cardW}`;
  if (_lvBadgeCache.has(key)) return _lvBadgeCache.get(key);

  const prefixSize = Math.max(13, Math.round(cardW * 0.105));
  const numSize = Math.max(24, Math.round(cardW * 0.215));
  const DPR = 2;
  const padX = 8, padY = 6, gap = 3;

  const tmp = document.createElement("canvas").getContext("2d");
  tmp.font = `italic 800 ${prefixSize}px Signika, sans-serif`;
  const wPref = Math.ceil(tmp.measureText("LV").width);
  tmp.font = `italic 800 ${numSize}px Signika, sans-serif`;
  const wNum = Math.ceil(tmp.measureText(String(level)).width);

  const cw = wPref + gap + wNum + padX * 2 + 4;
  const ch = numSize + padY * 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * DPR;
  cvs.height = ch * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);

  const baseY = padY + numSize * 0.84;
  const drawGoldPart = (text, px, py, fs, strokeW) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.transform(1, 0, -0.14, 1, 0, 0);
    ctx.font = `800 ${fs}px Signika, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 2.0;
    ctx.shadowOffsetY = 1.4;
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = "#2f1604";
    ctx.strokeText(text, 0, 0);
    ctx.restore();

    ctx.lineWidth = strokeW;
    ctx.strokeStyle = "#2f1604";
    ctx.strokeText(text, 0, 0);

    const g = ctx.createLinearGradient(0, -fs * 0.80, 0, fs * 0.06);
    g.addColorStop(0, "#fffef0");
    g.addColorStop(0.52, "#ffe169");
    g.addColorStop(1, "#e29a20");
    ctx.fillStyle = g;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  drawGoldPart("LV", padX, baseY - 1, prefixSize, Math.max(2.1, prefixSize * 0.16));
  drawGoldPart(String(level), padX + wPref + gap, baseY, numSize, Math.max(2.9, numSize * 0.125));

  const info = { url: cvs.toDataURL(), w: cw, h: ch };
  _lvBadgeCache.set(key, info);
  return info;
}

let _goldenStarUrl = null;

/**
 * Tạo ngôi sao vàng 3D bầu tròn (3x Retina Canvas) đồng bộ TarotScene.
 */
export function getGoldenStarUrl() {
  if (_goldenStarUrl) return _goldenStarUrl;
  const DPR = 3, S = 16;
  const cvs = document.createElement("canvas");
  cvs.width = S * DPR;
  cvs.height = S * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);

  const cx = S / 2, cy = S / 2 + 0.3, outerR = 6.3, innerR = 3.1;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push({ x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad });
  }
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const rF = 0.30;
    const p1x = curr.x + (prev.x - curr.x) * rF;
    const p1y = curr.y + (prev.y - curr.y) * rF;
    const p2x = curr.x + (next.x - curr.x) * rF;
    const p2y = curr.y + (next.y - curr.y) * rF;
    if (i === 0) ctx.moveTo(p1x, p1y);
    else ctx.lineTo(p1x, p1y);
    ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
  }
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = 2.0;
  ctx.strokeStyle = "#522204";
  ctx.stroke();

  const g = ctx.createLinearGradient(0, cy - outerR, 0, cy + outerR);
  g.addColorStop(0.0, "#fffce0");
  g.addColorStop(0.45, "#ffd43b");
  g.addColorStop(1.0, "#e07b00");
  ctx.fillStyle = g;
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.ellipse(cx - 1.3, cy - 2.3, 2.0, 1.2, -0.4, 0, Math.PI * 2);
  ctx.fill();

  _goldenStarUrl = cvs.toDataURL();
  return _goldenStarUrl;
}
