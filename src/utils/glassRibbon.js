/**
 * glassRibbon.js — Ruy-băng góc trên trái vẽ bằng Canvas 2D (phong cách kính mờ transparent + blur)
 * Dùng đồng bộ cho trạng thái "Đã dùng" và "Sở hữu" trong ShopScene, BagScene, TarotScene.
 */

const RIBBON_PALETTES = {
  used: {
    label: "Đã dùng",
    gradStart: "rgba(56, 189, 248, 0.88)",
    gradMid: "rgba(2, 132, 199, 0.84)",
    gradEnd: "rgba(29, 78, 216, 0.88)",
    border: "rgba(224, 242, 254, 0.92)",
    innerGlow: "rgba(255, 255, 255, 0.30)",
    textColor: "#ffffff",
    textShadow: "rgba(7, 29, 73, 0.88)",
  },
  owned: {
    label: "Sở hữu",
    gradStart: "rgba(74, 222, 128, 0.88)",
    gradMid: "rgba(22, 163, 74, 0.84)",
    gradEnd: "rgba(15, 118, 110, 0.88)",
    border: "rgba(220, 252, 231, 0.92)",
    innerGlow: "rgba(255, 255, 255, 0.28)",
    textColor: "#ffffff",
    textShadow: "rgba(5, 46, 22, 0.88)",
  },
};

const _dataUrlCache = new Map();

function _renderRibbonCanvas({ variant = "used", size = 72, cornerRadius = 11, label = null } = {}) {
  const pal = RIBBON_PALETTES[variant] || RIBBON_PALETTES.used;
  const text = label || pal.label;
  const sz = Math.max(48, Math.round(size));
  const r = Math.max(0, Math.round(cornerRadius));
  const cacheKey = `glass_ribbon_v2_${variant}_${sz}_${r}_${text}`;

  const DPR = 2;
  const cvs = document.createElement("canvas");
  cvs.width = sz * DPR;
  cvs.height = sz * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Clip theo góc bo tròn trên-trái của thẻ
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, r);
  ctx.arcTo(0, 0, r, 0, r);
  ctx.lineTo(sz, 0);
  ctx.lineTo(sz, sz);
  ctx.lineTo(0, sz);
  ctx.closePath();
  ctx.clip();

  const d1 = sz * 0.34;
  const d2 = sz * 0.76;

  // Bóng mờ mềm tạo chiều sâu kính nổi
  ctx.save();
  ctx.shadowColor = "rgba(4, 16, 40, 0.34)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;

  ctx.beginPath();
  ctx.moveTo(0, d1);
  ctx.lineTo(d1, 0);
  ctx.lineTo(d2, 0);
  ctx.lineTo(0, d2);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, d2, d2, 0);
  grad.addColorStop(0, pal.gradStart);
  grad.addColorStop(0.5, pal.gradMid);
  grad.addColorStop(1, pal.gradEnd);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // Lớp ánh sáng phản chiếu kính mờ nửa trên dải ruy-băng
  const dMid = (d1 + d2) * 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, d1);
  ctx.lineTo(d1, 0);
  ctx.lineTo(dMid, 0);
  ctx.lineTo(0, dMid);
  ctx.closePath();
  ctx.fillStyle = pal.innerGlow;
  ctx.fill();
  ctx.restore();

  // Hai đường viền sáng mảnh dọc mép chéo
  ctx.save();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, d1);
  ctx.lineTo(d1, 0);
  ctx.moveTo(0, d2);
  ctx.lineTo(d2, 0);
  ctx.stroke();
  ctx.restore();

  // Chữ nghiêng -45° sắc nét giữa dải ruy-băng
  const centerDist = (d1 + d2) * 0.25;
  const fontSize = Math.max(10.5, Math.min(13.5, Math.round(sz * 0.168)));
  ctx.save();
  ctx.translate(centerDist, centerDist);
  ctx.rotate(-Math.PI / 4);
  ctx.font = `800 ${fontSize}px Signika, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = pal.textShadow;
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = pal.textColor;
  ctx.fillText(text, 0, 0.5);
  ctx.restore();

  ctx.restore();
  return { cvs, cacheKey };
}

export function getGlassCornerRibbonTexture(scene, opts = {}) {
  const { cvs, cacheKey } = _renderRibbonCanvas(opts);
  if (scene.textures.exists(cacheKey)) return cacheKey;
  scene.textures.addCanvas(cacheKey, cvs);
  return cacheKey;
}

export function getGlassCornerRibbonDataURL(opts = {}) {
  const { cvs, cacheKey } = _renderRibbonCanvas(opts);
  if (_dataUrlCache.has(cacheKey)) return _dataUrlCache.get(cacheKey);
  const url = cvs.toDataURL("image/png");
  _dataUrlCache.set(cacheKey, url);
  return url;
}

export function createGlassCornerRibbon(scene, {
  variant = "used",
  size = 72,
  cornerRadius = 11,
  label = null,
  x = 0,
  y = 0,
  depth = null,
} = {}) {
  const key = getGlassCornerRibbonTexture(scene, { variant, size, cornerRadius, label });
  const img = scene.add.image(x, y, key)
    .setOrigin(0, 0)
    .setDisplaySize(Math.round(size), Math.round(size));
  if (depth !== null && depth !== undefined) img.setDepth(depth);
  return img;
}
