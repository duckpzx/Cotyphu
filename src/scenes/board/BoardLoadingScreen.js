// =============================================================================
// src/scenes/board/BoardLoadingScreen.js — Match Start & Turn-Order Showcase
// =============================================================================

import { setCharacterWing } from "../../utils/wingAnimation.js";
import { getJellyBadgeTexture } from "../../utils/jellyBadge.js";

const DEFAULT_STAGE_BG_PATH = "assets/ui/backgrounds/bg_00.png";
const VERSUS_ASSET_PATH = "assets/ui/shared/versus3.png";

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

function drawSparkle4(ctx, cx, cy, r, color, alpha = 0.9) {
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

function buildBackdropTex(scene, width, height) {
  const w = Math.max(320, Math.round(width * 0.5));
  const h = Math.max(180, Math.round(height * 0.5));
  const key = `ls_backdrop_v3_${w}x${h}`;
  if (scene.textures.exists(key)) return key;

  const cvs = document.createElement("canvas");
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext("2d");

  // Royal twilight radial vignette — giữ rõ mặt bàn mờ phía sau mà vẫn làm bật thẻ đấu
  const rg = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
  rg.addColorStop(0.0, "rgba(10, 30, 68, 0.54)");
  rg.addColorStop(0.48, "rgba(6, 18, 44, 0.72)");
  rg.addColorStop(1.0, "rgba(2, 7, 20, 0.88)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  // Luồng sáng băng nhẹ rọi từ đỉnh xuống giữa đấu trường
  const topGlow = ctx.createRadialGradient(w * 0.5, h * 0.12, 4, w * 0.5, h * 0.16, w * 0.42);
  topGlow.addColorStop(0.0, "rgba(56, 189, 248, 0.22)");
  topGlow.addColorStop(0.55, "rgba(29, 78, 216, 0.08)");
  topGlow.addColorStop(1.0, "rgba(10, 30, 68, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, w, h);

  // Ánh vàng ấm nhẹ ở vùng trung tâm hàng thẻ
  const midWarm = ctx.createRadialGradient(w * 0.5, h * 0.46, 8, w * 0.5, h * 0.46, w * 0.34);
  midWarm.addColorStop(0.0, "rgba(255, 212, 102, 0.12)");
  midWarm.addColorStop(0.65, "rgba(56, 189, 248, 0.05)");
  midWarm.addColorStop(1.0, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = midWarm;
  ctx.fillRect(0, 0, w, h);

  scene.textures.addCanvas(key, cvs);
  return key;
}

function buildStageSweepTex(scene, width, height) {
  const w = Math.max(240, Math.round(width));
  const h = Math.max(80, Math.round(height));
  const key = `ls_stage_sweep_v3_${w}x${h}`;
  if (scene.textures.exists(key)) return key;

  const cvs = document.createElement("canvas");
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext("2d");

  const hg = ctx.createLinearGradient(0, 0, w, 0);
  hg.addColorStop(0.0, "rgba(56, 189, 248, 0)");
  hg.addColorStop(0.22, "rgba(56, 189, 248, 0.22)");
  hg.addColorStop(0.50, "rgba(255, 224, 130, 0.28)");
  hg.addColorStop(0.78, "rgba(56, 189, 248, 0.22)");
  hg.addColorStop(1.0, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, w, h);

  // Làm mềm mép trên & dưới theo trục dọc
  ctx.globalCompositeOperation = "destination-in";
  const vg = ctx.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0.0, "rgba(255,255,255,0)");
  vg.addColorStop(0.32, "rgba(255,255,255,0.85)");
  vg.addColorStop(0.50, "rgba(255,255,255,1)");
  vg.addColorStop(0.68, "rgba(255,255,255,0.85)");
  vg.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  scene.textures.addCanvas(key, cvs);
  return key;
}

function buildHeaderRibbonTex(scene, width, height) {
  const w = Math.max(260, Math.round(width));
  const h = Math.max(54, Math.round(height));
  const key = `ls_hdr_ribbon_v3_${w}x${h}`;
  if (scene.textures.exists(key)) return { key, w, h };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = w * dpr;
  cvs.height = h * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const padY = 6;
  const bh = h - padY * 2;

  // Dải ruy-băng nền xanh hoàng gia chuyển mờ hoàn toàn về 2 đầu (không đóng hộp thô)
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.00, "rgba(8, 28, 68, 0)");
  bg.addColorStop(0.18, "rgba(10, 38, 90, 0.58)");
  bg.addColorStop(0.38, "rgba(14, 54, 118, 0.88)");
  bg.addColorStop(0.50, "rgba(20, 68, 142, 0.92)");
  bg.addColorStop(0.62, "rgba(14, 54, 118, 0.88)");
  bg.addColorStop(0.82, "rgba(10, 38, 90, 0.58)");
  bg.addColorStop(1.00, "rgba(8, 28, 68, 0)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, padY, w, bh);

  // Vầng sáng trung tâm dịu làm nổi tiêu đề
  const cg = ctx.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.5, w * 0.32);
  cg.addColorStop(0.0, "rgba(125, 224, 255, 0.24)");
  cg.addColorStop(0.6, "rgba(56, 189, 248, 0.08)");
  cg.addColorStop(1.0, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = cg;
  ctx.fillRect(0, padY, w, bh);

  // Đường viền ánh kim trên (vàng hoàng gia) thuôn mờ về hai đầu
  const topLine = ctx.createLinearGradient(0, 0, w, 0);
  topLine.addColorStop(0.00, "rgba(255, 224, 125, 0)");
  topLine.addColorStop(0.22, "rgba(255, 210, 92, 0.72)");
  topLine.addColorStop(0.50, "rgba(255, 249, 214, 1)");
  topLine.addColorStop(0.78, "rgba(255, 210, 92, 0.72)");
  topLine.addColorStop(1.00, "rgba(255, 224, 125, 0)");
  ctx.fillStyle = topLine;
  ctx.fillRect(0, padY, w, 2);

  // Đường viền ánh lam dưới thuôn mờ về hai đầu
  const botLine = ctx.createLinearGradient(0, 0, w, 0);
  botLine.addColorStop(0.00, "rgba(125, 211, 252, 0)");
  botLine.addColorStop(0.24, "rgba(96, 200, 255, 0.65)");
  botLine.addColorStop(0.50, "rgba(224, 247, 255, 0.95)");
  botLine.addColorStop(0.76, "rgba(96, 200, 255, 0.65)");
  botLine.addColorStop(1.00, "rgba(125, 211, 252, 0)");
  ctx.fillStyle = botLine;
  ctx.fillRect(0, h - padY - 1.6, w, 1.6);

  // Kim cương sáng nhỏ ngay đỉnh & đáy trục giữa
  const drawDiamond = (x, y, rx, ry, col) => {
    ctx.save();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - ry);
    ctx.lineTo(x + rx, y);
    ctx.lineTo(x, y + ry);
    ctx.lineTo(x - rx, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawDiamond(w * 0.5, padY + 1, 7, 3.6, "#fff7cc");
  drawDiamond(w * 0.5, h - padY - 0.8, 5.5, 2.8, "#c7f2ff");

  // Tia sao 4 cánh tinh tế cân xứng hai bên
  drawSparkle4(ctx, w * 0.21, h * 0.44, 6.2, "#ffe58f", 0.82);
  drawSparkle4(ctx, w * 0.245, h * 0.64, 3.4, "#9be8ff", 0.68);
  drawSparkle4(ctx, w * 0.79, h * 0.44, 6.2, "#ffe58f", 0.82);
  drawSparkle4(ctx, w * 0.755, h * 0.64, 3.4, "#9be8ff", 0.68);

  scene.textures.addCanvas(key, cvs);
  return { key, w, h };
}

function buildCardAuraTex(scene, w, h, r, variant = "sky") {
  const cw = Math.round(w);
  const ch = Math.round(h);
  const pad = 28;
  const tw = cw + pad * 2;
  const th = ch + pad * 2;
  const key = `ls_card_aura_v3_${cw}x${ch}_r${Math.round(r)}_${variant}`;
  if (scene.textures.exists(key)) return { key, w: tw, h: th };

  const pal = {
    gold: { glow: "rgba(255, 206, 68, 0.72)", edge: "rgba(255, 245, 190, 0.55)" },
    red:  { glow: "rgba(251, 113, 133, 0.66)", edge: "rgba(255, 205, 214, 0.46)" },
    sky:  { glow: "rgba(56, 189, 248, 0.64)", edge: "rgba(186, 236, 255, 0.46)" },
  }[variant] || { glow: "rgba(56, 189, 248, 0.64)", edge: "rgba(186, 236, 255, 0.46)" };

  const cvs = document.createElement("canvas");
  cvs.width = tw;
  cvs.height = th;
  const ctx = cvs.getContext("2d");

  ctx.save();
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 22;
  traceRR(ctx, pad, pad, cw, ch, r);
  ctx.fillStyle = pal.glow;
  ctx.fill();
  ctx.restore();

  ctx.save();
  traceRR(ctx, pad, pad, cw, ch, r);
  ctx.lineWidth = 3;
  ctx.strokeStyle = pal.edge;
  ctx.stroke();
  ctx.restore();

  scene.textures.addCanvas(key, cvs);
  return { key, w: tw, h: th };
}

/**
 * Khung viền sọc chéo ống tròn 3D chuẩn phong cách Cờ Tỷ Phú (đồng bộ Tủ đồ / Hồ sơ),
 * hỗ trợ 3 biến thể: sky (xanh trời-trắng), gold (vàng hoàng gia cho bản thân), red (đỏ đội 2v2).
 */
function buildCardFrameTex(scene, width, height, radius, borderWidth, variant = "sky") {
  const w = Math.round(width);
  const h = Math.round(height);
  const r = Math.round(radius);
  const bw = Number(borderWidth) || 6;
  const PAD = 16;
  const dpr = 2;
  const cw = w + PAD * 2;
  const ch = h + PAD * 2;
  const key = `ls_candy_frame_v3_${w}x${h}_r${r}_b${Math.round(bw * 10)}_${variant}`;
  if (scene.textures.exists(key)) return { key, w: cw, h: ch };

  const pal = {
    gold: {
      base: "#fffdf4",
      stripeA: "#ffd966",
      stripeB: "#f59e0b",
      outerStroke: "rgba(180, 108, 12, 0.65)",
      innerStroke: "rgba(110, 58, 4, 0.62)",
      sparkle: "#fff7cc",
    },
    red: {
      base: "#fff7f8",
      stripeA: "#ff8596",
      stripeB: "#e11d48",
      outerStroke: "rgba(159, 18, 57, 0.62)",
      innerStroke: "rgba(95, 10, 32, 0.60)",
      sparkle: "#ffe4e8",
    },
    sky: {
      base: "#ffffff",
      stripeA: "#72dcff",
      stripeB: "#36b9ee",
      outerStroke: "rgba(32, 114, 172, 0.52)",
      innerStroke: "rgba(8, 66, 122, 0.56)",
      sparkle: "#e8fbff",
    },
  }[variant] || {
    base: "#ffffff",
    stripeA: "#72dcff",
    stripeB: "#36b9ee",
    outerStroke: "rgba(32, 114, 172, 0.52)",
    innerStroke: "rgba(8, 66, 122, 0.56)",
    sparkle: "#e8fbff",
  };

  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const x = PAD;
  const y = PAD;
  const ix = x + bw;
  const iy = y + bw;
  const iw = w - bw * 2;
  const ih = h - bw * 2;
  const innerR = Math.max(7, r - bw * 0.72);

  // 1. Bóng đổ mềm ngoài khung
  ctx.save();
  ctx.shadowColor = "rgba(2, 10, 28, 0.56)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  traceRR(ctx, x, y, w, h, r);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // 2. Đục rỗng lõi giữa
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  traceRR(ctx, ix, iy, iw, ih, innerR);
  ctx.fill();
  ctx.restore();

  // 3. Vẽ vành ống sọc chéo 3D
  const rimCvs = document.createElement("canvas");
  rimCvs.width = cw * dpr;
  rimCvs.height = ch * dpr;
  const rctx = rimCvs.getContext("2d");
  rctx.scale(dpr, dpr);

  rctx.save();
  traceRR(rctx, x, y, w, h, r);
  rctx.clip();

  rctx.fillStyle = pal.base;
  rctx.fillRect(x, y, w, h);

  const sGrad = rctx.createLinearGradient(0, y, 0, y + h);
  sGrad.addColorStop(0, pal.stripeA);
  sGrad.addColorStop(1, pal.stripeB);
  rctx.fillStyle = sGrad;

  const period = 30;
  const stripeW = 12;
  for (let d = -h - period; d < w + h + period; d += period) {
    rctx.beginPath();
    rctx.moveTo(x + d, y);
    rctx.lineTo(x + d + stripeW, y);
    rctx.lineTo(x + d + stripeW + h, y + h);
    rctx.lineTo(x + d + h, y + h);
    rctx.closePath();
    rctx.fill();
  }

  // Ánh sáng ống tròn 3D cạnh trên & cạnh đáy
  const topG = rctx.createLinearGradient(0, y, 0, y + bw + 3);
  topG.addColorStop(0, "rgba(255,255,255,0.68)");
  topG.addColorStop(0.5, "rgba(255,255,255,0.16)");
  topG.addColorStop(1, "rgba(0,30,65,0.20)");
  rctx.fillStyle = topG;
  rctx.fillRect(x, y, w, bw + 3);

  const botG = rctx.createLinearGradient(0, y + h - bw - 3, 0, y + h);
  botG.addColorStop(0, "rgba(255,255,255,0.22)");
  botG.addColorStop(0.6, "rgba(0,25,60,0.16)");
  botG.addColorStop(1, "rgba(0,20,55,0.38)");
  rctx.fillStyle = botG;
  rctx.fillRect(x, y + h - bw - 3, w, bw + 3);
  rctx.restore();

  rctx.save();
  rctx.globalCompositeOperation = "destination-out";
  traceRR(rctx, ix, iy, iw, ih, innerR);
  rctx.fill();
  rctx.restore();

  ctx.drawImage(rimCvs, 0, 0, cw, ch);

  // 4. Bóng lõm 4 cạnh bên trong khung tạo chiều sâu sân khấu
  ctx.save();
  traceRR(ctx, ix, iy, iw, ih, innerR);
  ctx.clip();

  const tSh = ctx.createLinearGradient(0, iy, 0, iy + 16);
  tSh.addColorStop(0, "rgba(0, 14, 36, 0.50)");
  tSh.addColorStop(1, "rgba(0, 14, 36, 0)");
  ctx.fillStyle = tSh;
  ctx.fillRect(ix, iy, iw, 16);

  const bSh = ctx.createLinearGradient(0, iy + ih - 12, 0, iy + ih);
  bSh.addColorStop(0, "rgba(0, 14, 36, 0)");
  bSh.addColorStop(1, "rgba(0, 14, 36, 0.36)");
  ctx.fillStyle = bSh;
  ctx.fillRect(ix, iy + ih - 12, iw, 12);

  const lSh = ctx.createLinearGradient(ix, 0, ix + 11, 0);
  lSh.addColorStop(0, "rgba(0, 14, 36, 0.34)");
  lSh.addColorStop(1, "rgba(0, 14, 36, 0)");
  ctx.fillStyle = lSh;
  ctx.fillRect(ix, iy, 11, ih);

  const rSh = ctx.createLinearGradient(ix + iw - 11, 0, ix + iw, 0);
  rSh.addColorStop(0, "rgba(0, 14, 36, 0)");
  rSh.addColorStop(1, "rgba(0, 14, 36, 0.34)");
  ctx.fillStyle = rSh;
  ctx.fillRect(ix + iw - 11, iy, 11, ih);
  ctx.restore();

  // 5. Viền sắc mép ngoài & mép trong
  ctx.save();
  traceRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
  ctx.strokeStyle = pal.outerStroke;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  traceRR(ctx, ix + 0.5, iy + 0.5, iw - 1, ih - 1, innerR);
  ctx.strokeStyle = pal.innerStroke;
  ctx.lineWidth = 1.45;
  ctx.stroke();
  ctx.restore();

  // Điểm sao nhỏ tinh tế ở góc trên trái & dưới phải viền
  drawSparkle4(ctx, x + bw + 4, y + bw * 0.5, 4.6, pal.sparkle, 0.90);
  drawSparkle4(ctx, x + w - bw - 4, y + h - bw * 0.5, 4.0, pal.sparkle, 0.80);

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch };
}

/**
 * Vẽ nền sân khấu bo góc siêu mịn (anti-aliased Canvas2D, không dùng GeometryMask răng cưa),
 * tự phủ đầy cover giữ tỉ lệ + lớp chuyển tối đáy giúp bảng tên & chân nhân vật nổi bật.
 */
function buildCardStageTex(scene, texKey, srcImg, w, h, r) {
  const cw = Math.max(40, Math.round(w));
  const ch = Math.max(40, Math.round(h));
  const dpr = 2;

  if (scene.textures.exists(texKey)) {
    scene.textures.remove(texKey);
  }

  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  ctx.save();
  traceRR(ctx, 0, 0, cw, ch, r);
  ctx.clip();

  // Nền dự phòng hoàng gia sâu có ánh spotlight (tránh tuyệt đối màu xanh bẹt)
  const fallbackG = ctx.createLinearGradient(0, 0, 0, ch);
  fallbackG.addColorStop(0.0, "#0b2452");
  fallbackG.addColorStop(0.62, "#133f7d");
  fallbackG.addColorStop(1.0, "#081c3f");
  ctx.fillStyle = fallbackG;
  ctx.fillRect(0, 0, cw, ch);

  if (srcImg && (srcImg.naturalWidth || srcImg.width) > 0) {
    const iw = srcImg.naturalWidth || srcImg.width;
    const ih = srcImg.naturalHeight || srcImg.height;
    const sc = Math.max(cw / iw, ch / ih);
    const dw = iw * sc;
    const dh = ih * sc;
    ctx.drawImage(srcImg, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
  } else {
    const spot = ctx.createRadialGradient(cw * 0.5, ch * 0.72, 6, cw * 0.5, ch * 0.72, cw * 0.56);
    spot.addColorStop(0.0, "rgba(110, 224, 255, 0.36)");
    spot.addColorStop(0.6, "rgba(42, 138, 224, 0.14)");
    spot.addColorStop(1.0, "rgba(8, 28, 63, 0)");
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Lớp bóng kính dịu cạnh trên
  const topVignette = ctx.createLinearGradient(0, 0, 0, ch * 0.24);
  topVignette.addColorStop(0, "rgba(4, 14, 34, 0.32)");
  topVignette.addColorStop(1, "rgba(4, 14, 34, 0)");
  ctx.fillStyle = topVignette;
  ctx.fillRect(0, 0, cw, ch * 0.24);

  // Lớp chuyển tối mềm 34% dưới cùng giúp bảng tên luôn đọc cực rõ trên mọi phông nền
  const botScrim = ctx.createLinearGradient(0, ch * 0.56, 0, ch);
  botScrim.addColorStop(0.0, "rgba(4, 13, 32, 0)");
  botScrim.addColorStop(0.55, "rgba(5, 16, 40, 0.56)");
  botScrim.addColorStop(1.0, "rgba(4, 12, 32, 0.88)");
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, ch * 0.56, cw, ch * 0.44);

  ctx.restore();
  scene.textures.addCanvas(texKey, cvs);
  return { key: texKey, w: cw, h: ch };
}

function buildNameplateTex(scene, width, height, radius, variant = "sky") {
  const w = Math.max(80, Math.round(width));
  const h = Math.max(24, Math.round(height));
  const r = Math.round(radius);
  const key = `ls_nameplate_v3_${w}x${h}_r${r}_${variant}`;
  if (scene.textures.exists(key)) return { key, w, h };

  const pal = {
    gold: { top: "rgba(38, 24, 6, 0.86)", bot: "rgba(18, 12, 4, 0.94)", rim: "#ffd866", sheen: "rgba(255, 232, 150, 0.26)" },
    red:  { top: "rgba(48, 12, 24, 0.86)", bot: "rgba(24, 6, 14, 0.94)", rim: "#fda4af", sheen: "rgba(255, 180, 195, 0.22)" },
    sky:  { top: "rgba(10, 28, 62, 0.86)", bot: "rgba(6, 16, 40, 0.94)", rim: "#7dd3fc", sheen: "rgba(160, 232, 255, 0.22)" },
  }[variant] || { top: "rgba(10, 28, 62, 0.86)", bot: "rgba(6, 16, 40, 0.94)", rim: "#7dd3fc", sheen: "rgba(160, 232, 255, 0.22)" };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = w * dpr;
  cvs.height = h * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  ctx.save();
  traceRR(ctx, 1, 1, w - 2, h - 2, r);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, pal.top);
  bg.addColorStop(1, pal.bot);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Ánh sáng kính mỏng trên đỉnh bảng tên
  const topGloss = ctx.createLinearGradient(0, 0, 0, h * 0.45);
  topGloss.addColorStop(0, pal.sheen);
  topGloss.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = topGloss;
  ctx.fillRect(0, 0, w, h * 0.45);
  ctx.restore();

  traceRR(ctx, 1, 1, w - 2, h - 2, r);
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w, h };
}

function buildRadialBurstTex(scene, size, rgb = [255, 214, 96], rays = 12) {
  const s = Math.max(64, Math.round(size));
  const key = `ls_burst_v3_${s}_${rgb.join("_")}_${rays}`;
  if (scene.textures.exists(key)) return key;

  const cvs = document.createElement("canvas");
  cvs.width = s;
  cvs.height = s;
  const ctx = cvs.getContext("2d");
  const c = s / 2;
  const [r, g, b] = rgb;

  const rg = ctx.createRadialGradient(c, c, 2, c, c, c);
  rg.addColorStop(0.00, "rgba(255, 254, 240, 0.88)");
  rg.addColorStop(0.26, `rgba(${r}, ${g}, ${b}, 0.56)`);
  rg.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.18)`);
  rg.addColorStop(1.00, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < rays; i++) {
    ctx.rotate((Math.PI * 2) / rays);
    const lg = ctx.createLinearGradient(0, 0, c, 0);
    lg.addColorStop(0.0, "rgba(255, 255, 240, 0.42)");
    lg.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.16)`);
    lg.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(c, -c * 0.085);
    ctx.lineTo(c, c * 0.085);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  scene.textures.addCanvas(key, cvs);
  return key;
}

function buildShockRingTex(scene, size, rgb = [255, 224, 112]) {
  const s = Math.max(64, Math.round(size));
  const key = `ls_ring_v3_${s}_${rgb.join("_")}`;
  if (scene.textures.exists(key)) return key;

  const cvs = document.createElement("canvas");
  cvs.width = s;
  cvs.height = s;
  const ctx = cvs.getContext("2d");
  const c = s / 2;
  const [r, g, b] = rgb;

  const rg = ctx.createRadialGradient(c, c, c * 0.55, c, c, c);
  rg.addColorStop(0.00, `rgba(${r}, ${g}, ${b}, 0)`);
  rg.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.55)`);
  rg.addColorStop(0.76, "rgba(255, 255, 245, 0.95)");
  rg.addColorStop(0.88, `rgba(${r}, ${g}, ${b}, 0.45)`);
  rg.addColorStop(1.00, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  scene.textures.addCanvas(key, cvs);
  return key;
}

/**
 * Huy chương kim loại 3D khắc nổi HiDPI 2x cho thứ tự lượt 1st / 2nd / 3rd / 4th
 */
function buildTurnMedalTex(scene, ord, diameter) {
  const d = Math.max(58, Math.round(diameter));
  const pad = 12;
  const size = d + pad * 2;
  const fontReady = (typeof document !== "undefined" && document.fonts?.check?.("700 18px Signika")) ? "1" : "0";
  const key = `ls_medal_v3_ord${ord}_d${d}_f${fontReady}`;
  if (scene.textures.exists(key)) return { key, w: size, h: size };

  const themes = {
    1: {
      rimTop: "#fff8c2", rimMid: "#f5b014", rimBot: "#8c3d00",
      coreTop: "#fff49c", coreMid: "#f59e0b", coreBot: "#9a3f00",
      innerStroke: "#5e2400", rivet: "#fffbe6",
      txtTop: "#ffffff", txtBot: "#ffeb99", txtStroke: "#471c00",
      crown: true,
    },
    2: {
      rimTop: "#ffffff", rimMid: "#93c5fd", rimBot: "#1e40af",
      coreTop: "#eef7ff", coreMid: "#3b9eff", coreBot: "#153d91",
      innerStroke: "#0d255e", rivet: "#f0f9ff",
      txtTop: "#ffffff", txtBot: "#dbeeff", txtStroke: "#0b2152",
      crown: false,
    },
    3: {
      rimTop: "#ffedd5", rimMid: "#d97736", rimBot: "#6b280e",
      coreTop: "#ffd8ad", coreMid: "#c96624", coreBot: "#69260d",
      innerStroke: "#471605", rivet: "#fff4e6",
      txtTop: "#ffffff", txtBot: "#ffe0ba", txtStroke: "#3b1404",
      crown: false,
    },
    4: {
      rimTop: "#f3e8ff", rimMid: "#a876fa", rimBot: "#4c1d95",
      coreTop: "#e9d5ff", coreMid: "#7c3aed", coreBot: "#3b0d7a",
      innerStroke: "#24064f", rivet: "#f8f0ff",
      txtTop: "#ffffff", txtBot: "#e9d5ff", txtStroke: "#21054a",
      crown: false,
    },
  };
  const pal = themes[ord] || themes[4];
  const suffix = ord === 1 ? "st" : ord === 2 ? "nd" : ord === 3 ? "rd" : "th";

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = size * dpr;
  cvs.height = size * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const cx = size / 2;
  const cy = size / 2;
  const R = d / 2;
  const innerR = R * 0.82;

  // 1. Bóng đổ mềm dưới huy chương
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.56)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = pal.rimBot;
  ctx.fill();
  ctx.restore();

  // 2. Vành ngoài kim loại vát 3D
  const rimG = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
  rimG.addColorStop(0.0, pal.rimTop);
  rimG.addColorStop(0.48, pal.rimMid);
  rimG.addColorStop(1.0, pal.rimBot);
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = rimG;
  ctx.fill();

  // Viền ngoài siêu sắc
  ctx.beginPath();
  ctx.arc(cx, cy, R - 0.8, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 4 đinh tán kim cương tinh tế trên vành kim loại
  const studDist = (R + innerR) / 2;
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((ang) => {
    const sx = cx + Math.cos(ang) * studDist;
    const sy = cy + Math.sin(ang) * studDist;
    ctx.save();
    ctx.fillStyle = pal.rivet;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.8, R * 0.055), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 3. Rãnh sâu tách vành và lõi
  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 1.4, 0, Math.PI * 2);
  ctx.fillStyle = pal.innerStroke;
  ctx.fill();

  // 4. Lõi cầu kim loại sáng bóng
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  const coreG = ctx.createRadialGradient(cx - innerR * 0.18, cy - innerR * 0.35, innerR * 0.06, cx, cy, innerR * 1.15);
  coreG.addColorStop(0.00, pal.coreTop);
  coreG.addColorStop(0.46, pal.coreMid);
  coreG.addColorStop(1.00, pal.coreBot);
  ctx.fillStyle = coreG;
  ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  // Vòm bóng kính nửa trên sắc nét
  const glossG = ctx.createLinearGradient(cx, cy - innerR, cx, cy);
  glossG.addColorStop(0, "rgba(255,255,255,0.62)");
  glossG.addColorStop(0.65, "rgba(255,255,255,0.16)");
  glossG.addColorStop(1, "rgba(255,255,255,0)");
  ctx.beginPath();
  ctx.ellipse(cx, cy - innerR * 0.44, innerR * 0.78, innerR * 0.44, 0, 0, Math.PI * 2);
  ctx.fillStyle = glossG;
  ctx.fill();

  // Viền phát sáng đáy tạo hiệu ứng cầu 3D
  const botRef = ctx.createRadialGradient(cx, cy + innerR * 0.85, 2, cx, cy + innerR * 0.85, innerR * 0.75);
  botRef.addColorStop(0, "rgba(255,255,255,0.34)");
  botRef.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = botRef;
  ctx.fillRect(cx - innerR, cy, innerR * 2, innerR);
  ctx.restore();

  // 5. Biểu tượng vương miện kim loại thanh mảnh ở đỉnh huy chương 1st
  if (pal.crown) {
    const crY = cy - innerR * 0.62;
    const cw = innerR * 0.44;
    const ch = innerR * 0.25;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - cw * 0.44, crY + ch * 0.5);
    ctx.lineTo(cx - cw * 0.55, crY - ch * 0.35);
    ctx.lineTo(cx - cw * 0.18, crY + ch * 0.02);
    ctx.lineTo(cx, crY - ch * 0.58);
    ctx.lineTo(cx + cw * 0.18, crY + ch * 0.02);
    ctx.lineTo(cx + cw * 0.55, crY - ch * 0.35);
    ctx.lineTo(cx + cw * 0.44, crY + ch * 0.5);
    ctx.closePath();
    ctx.fillStyle = "#fff9d6";
    ctx.strokeStyle = "#6e3000";
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  // 6. Chữ số thứ tự 1st / 2nd / 3rd / 4th khắc nổi 3D
  const numFs = Math.round(d * 0.44);
  const supFs = Math.round(d * 0.21);
  const numY = cy + (pal.crown ? d * 0.08 : d * 0.03);

  ctx.save();
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  ctx.font = `900 ${numFs}px Signika, 'Segoe UI', Arial, sans-serif`;
  const numW = ctx.measureText(String(ord)).width;
  ctx.font = `900 ${supFs}px Signika, 'Segoe UI', Arial, sans-serif`;
  const supW = ctx.measureText(suffix).width;

  const totalTextW = numW + supW - 1;
  const numX = cx - totalTextW / 2 + numW / 2;
  const supX = cx - totalTextW / 2 + numW + supW / 2 - 1;
  const supY = numY + numFs * 0.14;

  const txtG = ctx.createLinearGradient(cx, numY - numFs * 0.45, cx, numY + numFs * 0.45);
  txtG.addColorStop(0, pal.txtTop);
  txtG.addColorStop(1, pal.txtBot);

  // Số chính
  ctx.font = `900 ${numFs}px Signika, 'Segoe UI', Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = Math.max(4, d * 0.068);
  ctx.strokeStyle = pal.txtStroke;
  ctx.strokeText(String(ord), numX, numY + 1.8);
  ctx.strokeText(String(ord), numX, numY);
  ctx.fillStyle = txtG;
  ctx.fillText(String(ord), numX, numY);

  // Hậu tố st/nd/rd/th
  ctx.font = `900 ${supFs}px Signika, 'Segoe UI', Arial, sans-serif`;
  ctx.lineWidth = Math.max(3, d * 0.045);
  ctx.strokeStyle = pal.txtStroke;
  ctx.strokeText(suffix, supX, supY + 1.4);
  ctx.strokeText(suffix, supX, supY);
  ctx.fillStyle = txtG;
  ctx.fillText(suffix, supX, supY);
  ctx.restore();

  scene.textures.addCanvas(key, cvs);
  return { key, w: size, h: size };
}

function resolveStatusPalette(color) {
  if (typeof color === "string") return color;
  if (color === 0x16a34a || color === 0x22c55e) return "green";
  if (color === 0xcc2222 || color === 0xef4444 || color === 0xdc2626) return "red";
  if (color === 0x0284c7 || color === 0x38bdf8) return "blue";
  return "amber";
}

function resolvePlayerName(p, fallback = "Người chơi") {
  const raw = p?.name || p?.player_name || p?.username;
  return (raw && String(raw).trim()) ? String(raw).trim() : fallback;
}

export const BoardLoadingScreenMethods = {
  _buildLoadingScreen(width, height, sceneData) {
    const D = 900;
    const S = this.minRatio || 1;
    const objs = [];
    const decorObjs = [];
    const tempTexKeys = [];

    // Gán _loadingObjs ngay từ đầu để các callback bất đồng bộ không return sớm
    this._loadingObjs = objs;
    this._loadingDecorObjs = decorObjs;
    this._loadingTempTexKeys = tempTexKeys;

    const push = (o) => { objs.push(o); return o; };
    const pushDecor = (o) => { objs.push(o); decorObjs.push(o); return o; };

    try {
      this.game.canvas.style.transition = "";
      this.game.canvas.style.filter = "";
    } catch {}

    // ── 1. Nền phủ chuyển sắc hoàng gia + ánh sáng đấu trường ──
    const backdropKey = buildBackdropTex(this, width, height);
    const overlayRect = push(
      this.add.image(width / 2, height / 2, backdropKey)
        .setDisplaySize(width, height)
        .setDepth(D)
    );
    this._loadingOverlayRect = overlayRect;

    const players = Array.isArray(sceneData?.players) ? sceneData.players.filter(Boolean) : [];
    const myUid = Number(this._myUserId());
    const matchMode = String(sceneData?.roomData?.match_mode || "");
    const isQuickDuel = Boolean(sceneData?.roomData?.quick_duel);
    const isTeam2v2 = matchMode === "team_2v2" && players.length === 4;

    // ── 2. Ruy-băng tiêu đề đầu trận (gradient trong suốt 2 đầu, đồng bộ phong cách game) ──
    const hdrW = Math.min(width * 0.72, 760 * S);
    const hdrH = Math.round(86 * S);
    const hdrY = Math.round(height * 0.135);
    const hdrTex = buildHeaderRibbonTex(this, hdrW, hdrH);
    const hdrRibbon = pushDecor(
      this.add.image(width / 2, hdrY, hdrTex.key)
        .setDisplaySize(hdrTex.w, hdrTex.h)
        .setDepth(D + 2)
        .setAlpha(0)
    );

    const headerTitle = isQuickDuel
      ? "ĐẤU NHANH 1v1"
      : isTeam2v2
        ? "ĐẤU ĐỘI 2v2"
        : "BẮT ĐẦU TRẬN ĐẤU";

    const hdrTitleTxt = pushDecor(
      this.add.text(width / 2, hdrY - 11 * S, headerTitle, {
        fontFamily: "Signika, sans-serif",
        fontSize: Math.floor(30 * S) + "px",
        color: "#fff7cc",
        fontStyle: "bold",
        stroke: "#2b1402",
        strokeThickness: Math.max(4, Math.round(6 * S)),
        shadow: { offsetX: 0, offsetY: 3, color: "rgba(0, 12, 34, 0.75)", blur: 8, fill: true },
        resolution: 2,
      }).setOrigin(0.5).setDepth(D + 3).setAlpha(0)
    );

    const hdrSubTxt = pushDecor(
      this.add.text(width / 2, hdrY + 19 * S, "ĐANG CHUẨN BỊ ĐẤU TRƯỜNG...", {
        fontFamily: "Signika, sans-serif",
        fontSize: Math.floor(14.5 * S) + "px",
        color: "#9ee8ff",
        fontStyle: "bold",
        stroke: "#071b3b",
        strokeThickness: Math.max(2, Math.round(3 * S)),
        resolution: 2,
      }).setOrigin(0.5).setDepth(D + 3).setAlpha(0)
    );

    this.tweens.add({
      targets: [hdrRibbon, hdrTitleTxt, hdrSubTxt],
      alpha: 1,
      duration: 240,
      ease: "Quad.easeOut",
    });

    // Trường hợp reconnect không có sẵn danh sách players
    if (!players.length) {
      hdrTitleTxt.setText("ĐANG VÀO TRẬN ĐẤU");
      hdrSubTxt.setText("ĐANG ĐỒNG BỘ DỮ LIỆU BÀN CỜ...");
      const ringKey = buildShockRingTex(this, Math.round(120 * S), [96, 210, 255]);
      const pulseRing = pushDecor(
        this.add.image(width / 2, height * 0.48, ringKey)
          .setDisplaySize(96 * S, 96 * S)
          .setDepth(D + 2)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.75)
      );
      this.tweens.add({
        targets: pulseRing,
        scaleX: pulseRing.scaleX * 1.28,
        scaleY: pulseRing.scaleY * 1.28,
        alpha: 0.22,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
      this._loadingStatusTexts = {};
      this._loadingCardGroups = [];
      return;
    }

    // ── 3. Tính toán bố cục thẻ cân đối cho 2, 3, 4 người chơi & 2v2 ──
    const count = players.length;
    const hasVsCenter = count === 2 || isTeam2v2;
    const cardY = Math.round(height * 0.455);

    let CARD_W;
    let CARD_H;
    const cardCentersX = [];

    if (count === 2) {
      const VS_GAP = Math.round(108 * S);
      CARD_W = Math.floor(Math.min(254 * S, (width - 140 * S - VS_GAP) / 2));
      CARD_H = Math.floor(CARD_W * 1.18);
      cardCentersX.push(width / 2 - VS_GAP / 2 - CARD_W / 2);
      cardCentersX.push(width / 2 + VS_GAP / 2 + CARD_W / 2);
    } else if (isTeam2v2) {
      const VS_GAP = Math.round(92 * S);
      const TEAM_GAP = Math.round(18 * S);
      CARD_W = Math.floor(Math.min(210 * S, (width - 120 * S - VS_GAP - TEAM_GAP * 2) / 4));
      CARD_H = Math.floor(CARD_W * 1.18);
      const leftInner = width / 2 - VS_GAP / 2 - CARD_W / 2;
      const leftOuter = leftInner - CARD_W - TEAM_GAP;
      const rightInner = width / 2 + VS_GAP / 2 + CARD_W / 2;
      const rightOuter = rightInner + CARD_W + TEAM_GAP;
      cardCentersX.push(leftOuter, leftInner, rightInner, rightOuter);
    } else {
      const GAP = Math.round(26 * S);
      CARD_W = Math.floor(Math.min(224 * S, (width - 120 * S - (count - 1) * GAP) / count));
      CARD_H = Math.floor(CARD_W * 1.18);
      const totalW = count * CARD_W + (count - 1) * GAP;
      const startX = width / 2 - totalW / 2 + CARD_W / 2;
      for (let idx = 0; idx < count; idx++) {
        cardCentersX.push(startX + idx * (CARD_W + GAP));
      }
    }

    // Dải hào quang sân khấu nằm ngang chạy sau hàng thẻ
    const sweepW = Math.min(width * 0.94, (cardCentersX[count - 1] - cardCentersX[0]) + CARD_W + 240 * S);
    const sweepH = Math.round(CARD_H * 0.88);
    const sweepKey = buildStageSweepTex(this, sweepW, sweepH);
    pushDecor(
      this.add.image(width / 2, cardY, sweepKey)
        .setDisplaySize(sweepW, sweepH)
        .setDepth(D + 0.5)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.72)
    );

    // Đảm bảo ảnh nền sân khấu mặc định bg_00.png sẵn sàng ngay lập tức
    const ensureDefaultBg = (cb) => {
      if (this.textures.exists("ls_bg_default")) {
        cb();
        return;
      }
      if (!this._lsDefaultBgWaiters) this._lsDefaultBgWaiters = [];
      this._lsDefaultBgWaiters.push(cb);
      if (!this._lsDefaultBgLoading) {
        this._lsDefaultBgLoading = true;
        this.load.once("filecomplete-image-ls_bg_default", () => {
          this._lsDefaultBgLoading = false;
          const q = this._lsDefaultBgWaiters || [];
          this._lsDefaultBgWaiters = [];
          q.forEach((fn) => { try { fn(); } catch {} });
        });
        this.load.image("ls_bg_default", `./${DEFAULT_STAGE_BG_PATH}`);
        if (!this.load.isLoading()) this.load.start();
      }
    };

    this._loadingStatusTexts = {};
    this._loadingCardGroups = [];

    let headerUpdatedForRank = false;
    const bw = Math.max(4.5, Math.round(6 * S * 10) / 10);
    const bR = Math.round(16 * S);
    const innerW = Math.round(CARD_W - bw * 2);
    const innerH = Math.round(CARD_H - bw * 2);
    const innerR = Math.max(7, Math.round(bR - bw * 0.72));

    // ── 4. Render từng thẻ đấu thủ ──
    players.forEach((p, i) => {
      const cx = Math.round(cardCentersX[i]);
      const top = Math.round(cardY - CARD_H / 2);
      const isMe = Number(p.user_id) === myUid;
      let isBot = Boolean(p.is_bot || p.is_bot_controlled || Number(p.user_id) < 0);
      const teamSide = isTeam2v2 ? (i < 2 ? "blue" : "red") : null;
      const frameVariant = isTeam2v2
        ? (teamSide === "red" ? "red" : (isMe ? "gold" : "sky"))
        : (isMe ? "gold" : "sky");

      const cardObjs = [];
      const pushCard = (o) => { push(o); cardObjs.push(o); return o; };

      // 4a. Vầng hào quang tỏa sau thẻ (ADD)
      const auraSpec = buildCardAuraTex(this, CARD_W, CARD_H, bR, frameVariant);
      const auraImg = pushCard(
        this.add.image(cx, cardY, auraSpec.key)
          .setDisplaySize(auraSpec.w, auraSpec.h)
          .setDepth(D + 1)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(isMe ? 0.62 : 0.42)
      );
      this.tweens.add({
        targets: auraImg,
        alpha: isMe ? 0.86 : 0.56,
        duration: 1150,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
        delay: i * 160,
      });

      // 4b. Nền sân khấu bo góc anti-aliased (luôn dùng bg_00.png mặc định nếu chưa có phông nền riêng)
      const stageTexKey = `ls_stage_rt_${p.user_id}_${i}_${Date.now()}`;
      tempTexKeys.push(stageTexKey);

      const getSourceImg = (key) => {
        if (!key || !this.textures.exists(key)) return null;
        return this.textures.get(key)?.getSourceImage?.() || null;
      };

      const initialSpec = buildCardStageTex(this, stageTexKey, getSourceImg("ls_bg_default"), innerW, innerH, innerR);
      const stageBgImg = pushCard(
        this.add.image(cx, cardY, initialSpec.key)
          .setDisplaySize(innerW, innerH)
          .setDepth(D + 2)
      );

      const applyStageImgKey = (sourceKey) => {
        if (!stageBgImg?.active || !this._loadingObjs) return;
        const src = getSourceImg(sourceKey);
        if (!src) return;
        const rebuilt = buildCardStageTex(this, stageTexKey, src, innerW, innerH, innerR);
        stageBgImg.setTexture(rebuilt.key).setDisplaySize(innerW, innerH);
      };

      const bgPath = p.active_bg_path;
      if (bgPath) {
        const bgKey = `ls_bg_${p.user_id}_${String(bgPath).replace(/[^a-zA-Z0-9_]/g, "_")}`;
        const fullPath = bgPath.startsWith("assets/") ? bgPath : `assets/ui/backgrounds/${bgPath}`;
        if (this.textures.exists(bgKey)) {
          applyStageImgKey(bgKey);
        } else {
          if (!this.textures.exists("ls_bg_default")) {
            ensureDefaultBg(() => {
              if (!this.textures.exists(bgKey)) applyStageImgKey("ls_bg_default");
            });
          }
          this.load.once(`filecomplete-image-${bgKey}`, () => applyStageImgKey(bgKey));
          this.load.image(bgKey, `./${fullPath.replace(/^\.?\//, "")}`);
          if (!this.load.isLoading()) this.load.start();
        }
      } else if (!this.textures.exists("ls_bg_default")) {
        ensureDefaultBg(() => applyStageImgKey("ls_bg_default"));
      }

      // 4c. Bóng tiếp đất mềm dưới chân nhân vật
      const footY = Math.round(cardY + CARD_H * 0.245);
      pushCard(
        this.add.ellipse(cx, footY, CARD_W * 0.44, CARD_H * 0.085, 0x030c1f, 0.54)
          .setDepth(D + 3)
      );

      // 4d. Nhân vật + đôi cánh động giữa sân khấu
      const charName = p.character_name || p.characterName || "Dark_Oracle";
      const skinId = p.skin_id || p.skin || 1;
      const frameKey = `${charName}_${skinId}_idle_000`;
      const idleAnim = `${charName}_${skinId}_idle`;
      const charY = Math.round(cardY - CARD_H * 0.045);

      const renderChar = () => {
        if (!this.textures.exists(frameKey) || !this._loadingObjs) return;
        const sp = pushCard(
          this.add.sprite(cx, charY, frameKey)
            .setOrigin(0.5, 0.5)
            .setDepth(D + 4)
        );
        const maxH = innerH * 0.72;
        const maxW = innerW * 0.84;
        const sc = Math.min(maxW / Math.max(1, sp.width), maxH / Math.max(1, sp.height));
        sp.setScale(sc);
        if (this.anims.exists(idleAnim)) sp.play(idleAnim);
        setCharacterWing(this, sp, charName, skinId, p.active_wing_id ?? p.wing_id, p.user_id);
      };

      if (this.textures.exists(frameKey)) {
        renderChar();
      } else {
        const imgPath = `assets/characters/${charName}/${charName}_${skinId}/PNG/PNG Sequences/Idle Blinking/0_${charName}_Idle Blinking_000.png`;
        this.load.once(`filecomplete-image-${frameKey}`, renderChar);
        this.load.image(frameKey, `./${imgPath}`);
        if (!this.load.isLoading()) this.load.start();
      }

      // 4e. Khung sọc chéo ống tròn 3D đặc trưng của game
      const frameSpec = buildCardFrameTex(this, CARD_W, CARD_H, bR, bw, frameVariant);
      pushCard(
        this.add.image(cx, cardY, frameSpec.key)
          .setDisplaySize(frameSpec.w, frameSpec.h)
          .setDepth(D + 5)
      );

      // 4f. Bảng tên kính mờ tích hợp gọn ở đáy thẻ
      const plateW = Math.round(innerW - 14 * S);
      const plateH = Math.round(35 * S);
      const plateY = Math.round(top + CARD_H - bw - plateH / 2 - 7 * S);
      const plateSpec = buildNameplateTex(this, plateW, plateH, Math.round(9 * S), frameVariant);
      pushCard(
        this.add.image(cx, plateY, plateSpec.key)
          .setDisplaySize(plateSpec.w, plateSpec.h)
          .setDepth(D + 6)
      );

      const baseNameFs = Math.floor(16.5 * S);
      const nameTxt = pushCard(
        this.add.text(cx, plateY, "", {
          fontFamily: "Signika, sans-serif",
          fontSize: `${baseNameFs}px`,
          color: isMe ? "#fff4b8" : "#f8fbff",
          fontStyle: "bold",
          stroke: "#041029",
          strokeThickness: Math.max(3, Math.round(3.5 * S)),
          resolution: 2,
        }).setOrigin(0.5).setDepth(D + 7)
      );

      // Tag vai trò nhỏ đặt cân giữa trên viền đỉnh thẻ (BẠN / BOT / ĐỘI XANH / ĐỘI ĐỎ)
      let roleTagImg = null;
      const updateRoleTag = (botFlag) => {
        let tagLabel = null;
        let tagPal = "gold";
        if (isTeam2v2) {
          tagLabel = isMe
            ? (teamSide === "blue" ? "BẠN • XANH" : "BẠN • ĐỎ")
            : (teamSide === "blue" ? "ĐỘI XANH" : "ĐỘI ĐỎ");
          tagPal = isMe ? "gold" : (teamSide === "red" ? "red" : "blue");
        } else if (isMe) {
          tagLabel = "BẠN";
          tagPal = "gold";
        } else if (botFlag) {
          tagLabel = "BOT";
          tagPal = "red";
        }
        if (!tagLabel) {
          if (roleTagImg?.active) roleTagImg.setVisible(false);
          return;
        }
        const tagTex = getJellyBadgeTexture(this, {
          text: tagLabel,
          palette: tagPal,
          height: Math.round(23 * S),
          fontSize: Math.max(10.5, Math.round(11.5 * S)),
          radius: Math.round(8 * S),
          padX: Math.round(10 * S),
          minWidth: Math.round(52 * S),
          maxWidth: Math.round(CARD_W - 24 * S),
        });
        if (!roleTagImg) {
          roleTagImg = pushCard(
            this.add.image(cx, Math.round(top + 2 * S), tagTex.key)
              .setDisplaySize(tagTex.w, tagTex.h)
              .setDepth(D + 7)
          );
        } else if (roleTagImg.active) {
          roleTagImg.setTexture(tagTex.key).setDisplaySize(tagTex.w, tagTex.h).setVisible(true);
        }
      };

      const setName = (rawName, botFlag = null) => {
        if (typeof botFlag === "boolean") {
          isBot = botFlag;
          updateRoleTag(isBot);
        }
        if (!nameTxt?.active) return;
        const clean = (rawName && String(rawName).trim()) ? String(rawName).trim() : resolvePlayerName(p);
        nameTxt.setFontSize(baseNameFs);
        nameTxt.setText(clean);
        const maxTextW = plateW - 16 * S;
        let fs = baseNameFs;
        while (nameTxt.width > maxTextW && fs > 11) {
          fs -= 1;
          nameTxt.setFontSize(fs);
        }
        if (nameTxt.width > maxTextW) {
          let trimmed = clean;
          while (trimmed.length > 3 && nameTxt.width > maxTextW) {
            trimmed = trimmed.slice(0, -1);
            nameTxt.setText(`${trimmed}…`);
          }
        }
      };

      updateRoleTag(isBot);
      setName(resolvePlayerName(p));

      // 4g. Nhãn trạng thái 3D Jelly sắc nét ("Hoàn thành" / "Đang tải...")
      const statusY = Math.round(top + CARD_H + 22 * S);
      const statusImg = pushCard(
        this.add.image(cx, statusY, "__DEFAULT")
          .setOrigin(0.5)
          .setDepth(D + 6)
          .setVisible(false)
      );

      const drawStatus = (label, color) => {
        if (!statusImg?.active || !this._loadingObjs) return;
        const pal = resolveStatusPalette(color);
        const tex = getJellyBadgeTexture(this, {
          text: String(label || ""),
          palette: pal,
          height: Math.round(27 * S),
          fontSize: Math.max(11.5, Math.round(13.5 * S)),
          radius: Math.round(13 * S),
          padX: Math.round(15 * S),
          minWidth: Math.round(92 * S),
          maxWidth: Math.round(CARD_W + 12 * S),
        });
        statusImg.setTexture(tex.key).setDisplaySize(tex.w, tex.h).setVisible(true);
      };

      drawStatus(isMe ? "Hoàn thành" : "Đang tải...", isMe ? 0x16a34a : 0xd97706);

      // 4h. Huy chương thứ tự lượt kim loại 3D 1st / 2nd / 3rd / 4th + VFX lóe sáng
      const rankY = Math.round(statusY + 62 * S);
      let rankBuilt = false;

      const drawRankBadge = (orderNum) => {
        if (rankBuilt || !this._loadingObjs) return;
        rankBuilt = true;
        const ord = Math.max(1, Math.min(4, Number(orderNum || (i + 1))));
        const isFirst = ord === 1;
        const medalDia = Math.round((isFirst ? 82 : 74) * S);
        const medalSpec = buildTurnMedalTex(this, ord, medalDia);

        if (!headerUpdatedForRank && hdrSubTxt?.active) {
          headerUpdatedForRank = true;
          hdrSubTxt.setText("THỨ TỰ LƯỢT ĐI ĐÃ SẴN SÀNG!");
          hdrSubTxt.setColor("#ffe680");
        }

        const burstRgb = isFirst
          ? [255, 208, 72]
          : ord === 2
            ? [110, 205, 255]
            : ord === 3
              ? [235, 140, 74]
              : [176, 128, 255];

        const delayMs = i * 85;

        // Vầng hào quang tỏa sau huy chương (1st sáng nổi bật nhất)
        const burstSize = Math.round((isFirst ? 156 : 118) * S);
        const burstKey = buildRadialBurstTex(this, burstSize, burstRgb, isFirst ? 14 : 10);
        const medalGlow = pushCard(
          this.add.image(cx, rankY, burstKey)
            .setDisplaySize(burstSize, burstSize)
            .setDepth(D + 5)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0)
        );
        const glowBaseSx = medalGlow.scaleX;
        const glowBaseSy = medalGlow.scaleY;
        medalGlow.setScale(glowBaseSx * 0.4, glowBaseSy * 0.4);

        // Vòng sóng xung kích bung mở lúc hiện huy chương
        const ringSize = Math.round((isFirst ? 132 : 106) * S);
        const ringKey = buildShockRingTex(this, ringSize, burstRgb);
        const shockRing = pushCard(
          this.add.image(cx, rankY, ringKey)
            .setDisplaySize(ringSize, ringSize)
            .setDepth(D + 6.5)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0)
        );
        const ringBaseSx = shockRing.scaleX;
        const ringBaseSy = shockRing.scaleY;
        shockRing.setScale(ringBaseSx * 0.35, ringBaseSy * 0.35);

        // Huy chương kim loại 3D HiDPI
        const medalImg = pushCard(
          this.add.image(cx, rankY, medalSpec.key)
            .setDisplaySize(medalSpec.w, medalSpec.h)
            .setDepth(D + 7)
            .setAlpha(0)
        );
        const medalBaseSx = medalImg.scaleX;
        const medalBaseSy = medalImg.scaleY;
        medalImg.setScale(medalBaseSx * 0.25, medalBaseSy * 0.25);

        // Nhãn phụ "ĐI TRƯỚC" tinh tế dưới huy chương 1st
        let firstCap = null;
        if (isFirst) {
          firstCap = pushCard(
            this.add.text(cx, Math.round(rankY + medalDia * 0.58), "ĐI TRƯỚC", {
              fontFamily: "Signika, sans-serif",
              fontSize: Math.floor(13 * S) + "px",
              color: "#ffe98a",
              fontStyle: "bold",
              stroke: "#361800",
              strokeThickness: Math.max(2, Math.round(3 * S)),
              resolution: 2,
            }).setOrigin(0.5).setDepth(D + 7).setAlpha(0)
          );
        }

        // Hiệu ứng bật nảy vào sân khấu
        this.tweens.add({
          targets: medalImg,
          alpha: 1,
          scaleX: medalBaseSx,
          scaleY: medalBaseSy,
          duration: 320,
          delay: delayMs,
          ease: "Back.easeOut",
        });

        this.tweens.add({
          targets: medalGlow,
          alpha: isFirst ? 0.85 : 0.48,
          scaleX: glowBaseSx,
          scaleY: glowBaseSy,
          duration: 360,
          delay: delayMs,
          ease: "Cubic.easeOut",
          onComplete: () => {
            if (!medalGlow?.active || !isFirst) return;
            this.tweens.add({
              targets: medalGlow,
              angle: 360,
              duration: 9000,
              repeat: -1,
              ease: "Linear",
            });
          },
        });

        this.tweens.add({
          targets: shockRing,
          alpha: { from: 0.92, to: 0 },
          scaleX: ringBaseSx * 1.55,
          scaleY: ringBaseSy * 1.55,
          duration: 460,
          delay: delayMs + 40,
          ease: "Cubic.easeOut",
        });

        if (firstCap) {
          this.tweens.add({
            targets: firstCap,
            alpha: 1,
            duration: 240,
            delay: delayMs + 140,
            ease: "Quad.easeOut",
          });
        }

        // Bừng sáng nhẹ vầng hào quang của thẻ đi trước
        if (isFirst && auraImg?.active) {
          const goldAura = buildCardAuraTex(this, CARD_W, CARD_H, bR, "gold");
          auraImg.setTexture(goldAura.key).setDisplaySize(goldAura.w, goldAura.h);
        }
      };

      // Hiệu ứng lướt lên mềm mượt lúc mở màn hình
      const enterShift = Math.round(18 * S);
      cardObjs.forEach((o) => {
        if (!o || o === statusImg) return;
        const origY = o.y;
        const origA = o.alpha;
        o.setY(origY + enterShift).setAlpha(0);
        this.tweens.add({
          targets: o,
          y: origY,
          alpha: origA,
          duration: 260,
          delay: i * 65,
          ease: "Cubic.easeOut",
        });
      });

      this._loadingStatusTexts[p.user_id] = { drawStatus, drawRankBadge, setName };
      this._loadingCardGroups.push({ objs: cardObjs, userId: p.user_id });

      if (!isMe) {
        this.time.delayedCall(30000, () => {
          if (this._loadingObjs && !this._isIntroRunning) drawStatus("Kết nối thất bại", 0xcc2222);
        });
      }
    });

    // ── 5. Biểu tượng VS 3D chính thức của game ở chính giữa (1v1 & 2v2) ──
    if (hasVsCenter) {
      const vsX = Math.round(width / 2);
      const vsY = cardY;
      const vsBurstSize = Math.round(156 * S);
      const vsBurstKey = buildRadialBurstTex(this, vsBurstSize, [255, 206, 86], 12);
      const vsGlow = pushDecor(
        this.add.image(vsX, vsY, vsBurstKey)
          .setDisplaySize(vsBurstSize, vsBurstSize)
          .setDepth(D + 6.4)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0)
      );
      this.tweens.add({
        targets: vsGlow,
        alpha: 0.72,
        duration: 300,
        delay: 90,
        ease: "Quad.easeOut",
      });
      this.tweens.add({
        targets: vsGlow,
        angle: 360,
        duration: 12000,
        repeat: -1,
        ease: "Linear",
      });

      const spawnVsImg = () => {
        if (!this._loadingObjs || !this.textures.exists("ls_versus")) return;
        const vsTargetSize = Math.round(92 * S);
        const vsImg = pushDecor(
          this.add.image(vsX, vsY, "ls_versus")
            .setDepth(D + 7.5)
            .setAlpha(0)
        );
        const maxDim = Math.max(1, vsImg.width, vsImg.height);
        const baseScale = vsTargetSize / maxDim;
        vsImg.setScale(baseScale * 1.65);

        this.tweens.add({
          targets: vsImg,
          alpha: 1,
          scaleX: baseScale,
          scaleY: baseScale,
          duration: 320,
          delay: 90,
          ease: "Back.easeOut",
          onComplete: () => {
            if (!vsImg?.active) return;
            this.tweens.add({
              targets: vsImg,
              scaleX: baseScale * 1.07,
              scaleY: baseScale * 1.07,
              duration: 950,
              yoyo: true,
              repeat: -1,
              ease: "Sine.easeInOut",
            });
          },
        });
      };

      if (this.textures.exists("ls_versus")) {
        spawnVsImg();
      } else {
        this.load.once("filecomplete-image-ls_versus", spawnVsImg);
        this.load.image("ls_versus", `./${VERSUS_ASSET_PATH}`);
        if (!this.load.isLoading()) this.load.start();
      }
    }

    this._loadingObjs = objs;
  },

  _updateLoadingStatus(payload) {
    if (!payload || !Array.isArray(payload.players) || !this._loadingStatusTexts) return;
    payload.players.forEach((st) => {
      const entry = this._loadingStatusTexts[st.user_id];
      if (!entry?.drawStatus) return;
      if (st.ready) {
        entry.drawStatus("Hoàn thành", 0x16a34a);
      } else {
        const pct = Math.max(0, Math.min(99, Number(st.progress || 0)));
        entry.drawStatus(pct > 0 ? `Đang tải ${pct}%` : "Đang tải...", 0xd97706);
      }
    });
  },

  _hideLoadingScreen() {
    try {
      this.game.canvas.style.filter = "";
      this.game.canvas.style.transition = "";
    } catch {}
    this._loadingOverlayRect = null;
    this._loadingDecorObjs = null;
    this._loadingCardGroups = null;
    const tempKeys = this._loadingTempTexKeys;
    this._loadingTempTexKeys = null;
    if (this._loadingObjs) {
      const objs = this._loadingObjs;
      this._loadingObjs = null;
      this._loadingStatusTexts = null;
      objs.forEach((o) => { try { o?.destroy(); } catch {} });
    }
    if (Array.isArray(tempKeys)) {
      tempKeys.forEach((k) => {
        try {
          if (this.textures?.exists?.(k)) this.textures.remove(k);
        } catch {}
      });
    }
  },
};
