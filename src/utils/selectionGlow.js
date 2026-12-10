/**
 * selectionGlow.js — Hiệu ứng viền chọn thẻ Mẫu 3 (Viền Kép Trắng–Xanh Mờ + 2 Sao Lóe Góc Đối Diện)
 * Dùng chung cho Cửa Hàng (ShopScene), Túi Đồ (BagScene), v.v.
 * Render Canvas2D 2x cached + progressive downsample cho sao chống mờ WebGL.
 */

function rrPath(ctx, x, y, w, h, r) {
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

function ensureFrameTexture(scene, w, h, r, isPulse) {
  const PAD = 18;
  const DPR = 2;
  const key = `card_sel_m3_${isPulse ? "pulse" : "base"}_${Math.round(w)}x${Math.round(h)}_r${Math.round(r)}`;
  if (scene.textures.exists(key)) return { key, pad: PAD };

  const cw = Math.round(w) + PAD * 2;
  const ch = Math.round(h) + PAD * 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * DPR;
  cvs.height = ch * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);

  const gx = PAD - 2;
  const gy = PAD - 2;
  const gw = w + 4;
  const gh = h + 4;
  const gr = r + 1.5;

  if (isPulse) {
    // Quầng sáng xanh băng mềm thở nhịp dịu nhẹ
    ctx.save();
    ctx.shadowColor = "rgba(56, 189, 248, 0.78)";
    ctx.shadowBlur = 15;
    rrPath(ctx, gx - 0.5, gy - 0.5, gw + 1, gh + 1, gr + 0.5);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = "rgba(125, 224, 255, 0.55)";
    ctx.stroke();
    ctx.restore();
  } else {
    // 1. Lớp ngoài: viền xanh dương gradient mỏng mờ + glow mềm
    ctx.save();
    ctx.shadowColor = "rgba(14, 165, 233, 0.62)";
    ctx.shadowBlur = 11;
    const g1 = ctx.createLinearGradient(gx, gy, gx, gy + gh);
    g1.addColorStop(0, "#84ecff");
    g1.addColorStop(0.5, "#1ea3f5");
    g1.addColorStop(1, "#005ec4");
    rrPath(ctx, gx - 0.8, gy - 0.8, gw + 1.6, gh + 1.6, gr + 0.8);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = g1;
    ctx.stroke();
    ctx.restore();

    // 2. Lớp trong: viền trắng băng mảnh sắc nét (viền kép)
    ctx.save();
    rrPath(ctx, gx + 1.5, gy + 1.5, gw - 3, gh - 3, Math.max(4, gr - 1.2));
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.86)";
    ctx.stroke();
    ctx.restore();
  }

  scene.textures.addCanvas(key, cvs);
  return { key, pad: PAD };
}

function ensureSparkleTexture(scene) {
  const key = "card_sel_m3_sparkle_v1";
  if (scene.textures.exists(key)) return key;

  const S = 28;
  const DPR = 4;
  const big = document.createElement("canvas");
  big.width = S * DPR;
  big.height = S * DPR;
  const ctx = big.getContext("2d");
  ctx.scale(DPR, DPR);

  const cx = S / 2;
  const cy = S / 2;
  const size = 8.2;

  // Quầng sáng xanh băng tròn mềm
  const rg = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, size * 1.55);
  rg.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  rg.addColorStop(0.38, "rgba(125, 211, 252, 0.58)");
  rg.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 1.55, 0, Math.PI * 2);
  ctx.fill();

  // Ngôi sao 4 cánh trắng thanh mảnh
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.closePath();
  ctx.fill();

  // Progressive downsample 112 -> 56 -> 28 để WebGL sắc nét
  const mid = document.createElement("canvas");
  mid.width = 56;
  mid.height = 56;
  const mctx = mid.getContext("2d");
  mctx.imageSmoothingQuality = "high";
  mctx.drawImage(big, 0, 0, 56, 56);

  const out = document.createElement("canvas");
  out.width = S;
  out.height = S;
  const octx = out.getContext("2d");
  octx.imageSmoothingQuality = "high";
  octx.drawImage(mid, 0, 0, S, S);

  scene.textures.addCanvas(key, out);
  return key;
}

/**
 * Tạo hiệu ứng viền chọn Mẫu 3 cho 1 thẻ có tọa độ local (0, 0) -> (w, h) trong container.
 * Trả về mảng Phaser GameObjects để caller add vào container.
 */
export function createCardSelectionGlow(scene, { w, h, r = 16 } = {}) {
  const base  = ensureFrameTexture(scene, w, h, r, false);
  const pulse = ensureFrameTexture(scene, w, h, r, true);
  const starKey = ensureSparkleTexture(scene);

  const dispW = w + base.pad * 2;
  const dispH = h + base.pad * 2;

  const pulseImg = scene.add.image(w / 2, h / 2, pulse.key)
    .setDisplaySize(dispW, dispH)
    .setAlpha(0.35);

  const baseImg = scene.add.image(w / 2, h / 2, base.key)
    .setDisplaySize(dispW, dispH);

  // 2 ngôi sao lóe nhẹ ở 2 góc đối diện (trên-phải & dưới-trái)
  const starTR = scene.add.image(w - 5, 5, starKey)
    .setDisplaySize(22, 22)
    .setAlpha(0.95);
  const starBL = scene.add.image(5, h - 5, starKey)
    .setDisplaySize(19, 19)
    .setAlpha(0.45);

  // Nhịp thở hào quang dịu nhẹ
  scene.tweens?.add({
    targets: pulseImg,
    alpha: { from: 0.3, to: 0.9 },
    duration: 1350,
    yoyo: true,
    repeat: -1,
    ease: "Sine.easeInOut",
  });

  // 2 sao lấp lánh lệch pha nhau
  const trSX = starTR.scaleX, trSY = starTR.scaleY;
  scene.tweens?.add({
    targets: starTR,
    alpha: { from: 0.32, to: 1 },
    scaleX: { from: trSX * 0.72, to: trSX * 1.12 },
    scaleY: { from: trSY * 0.72, to: trSY * 1.12 },
    duration: 1150,
    yoyo: true,
    repeat: -1,
    ease: "Sine.easeInOut",
  });

  const blSX = starBL.scaleX, blSY = starBL.scaleY;
  scene.tweens?.add({
    targets: starBL,
    alpha: { from: 1, to: 0.32 },
    scaleX: { from: blSX * 1.1, to: blSX * 0.72 },
    scaleY: { from: blSY * 1.1, to: blSY * 0.72 },
    duration: 1150,
    yoyo: true,
    repeat: -1,
    ease: "Sine.easeInOut",
  });

  return [pulseImg, baseImg, starTR, starBL];
}

const ORBIT_TIER_PALETTES = {
  "S+": {
    baseStroke: "rgba(255, 174, 36, 0.68)",
    baseGlow:   "rgba(255, 145, 0, 0.50)",
    beamMid:    "rgba(255, 212, 96, 0.90)",
    beamGlow:   "rgba(255, 180, 40, 0.92)",
  },
  "S": {
    baseStroke: "rgba(192, 108, 255, 0.68)",
    baseGlow:   "rgba(168, 85, 247, 0.50)",
    beamMid:    "rgba(232, 150, 255, 0.90)",
    beamGlow:   "rgba(192, 100, 255, 0.92)",
  },
  "A": {
    baseStroke: "rgba(56, 189, 248, 0.68)",
    baseGlow:   "rgba(29, 161, 242, 0.50)",
    beamMid:    "rgba(125, 224, 255, 0.90)",
    beamGlow:   "rgba(80, 215, 255, 0.92)",
  },
  "B": {
    baseStroke: "rgba(74, 222, 128, 0.68)",
    baseGlow:   "rgba(34, 197, 94, 0.50)",
    beamMid:    "rgba(134, 245, 172, 0.90)",
    beamGlow:   "rgba(74, 222, 128, 0.92)",
  },
};

/**
 * Tạo viền Mẫu 2 (Vệt sáng chạy quanh viền) đổi màu theo hạng rarity (S+ cam, S tím, A xanh dương, B xanh lá).
 * Dùng cho khung ngoài Avatar preview trong ShopScene.
 */
export function createOrbitingBorderGlow(scene, {
  cx,
  cy,
  w,
  h,
  r = 18,
  tier = "A",
  depth = 8,
  push = null,
} = {}) {
  const pal = ORBIT_TIER_PALETTES[tier] || ORBIT_TIER_PALETTES.A;
  const PAD = 18;
  const DPR = 2;
  const dispW = Math.round(w) + PAD * 2;
  const dispH = Math.round(h) + PAD * 2;

  // Dùng 1 CanvasTexture động duy nhất cho preview đang hiển thị
  const texKey = `orbit_border_live_${Math.round(w)}x${Math.round(h)}_${tier}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const cTex = scene.textures.createCanvas(texKey, dispW * DPR, dispH * DPR);
  const ctx = cTex.getContext();

  const drawFrame = (ang) => {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, dispW, dispH);

    // 1. Viền nền mỏng mờ theo màu hạng
    ctx.save();
    ctx.shadowColor = pal.baseGlow;
    ctx.shadowBlur = 9;
    rrPath(ctx, PAD, PAD, w, h, r);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = pal.baseStroke;
    ctx.stroke();
    ctx.restore();

    // 2. Vệt sáng trắng → màu hạng lướt xoay mượt quanh viền bo góc
    ctx.save();
    ctx.shadowColor = pal.beamGlow;
    ctx.shadowBlur = 13;
    const midX = PAD + w / 2;
    const midY = PAD + h / 2;
    if (typeof ctx.createConicGradient === "function") {
      const cg = ctx.createConicGradient(ang, midX, midY);
      cg.addColorStop(0.0,  "rgba(255, 255, 255, 0)");
      cg.addColorStop(0.74, "rgba(255, 255, 255, 0)");
      cg.addColorStop(0.89, pal.beamMid);
      cg.addColorStop(0.97, "rgba(255, 255, 255, 1)");
      cg.addColorStop(1.0,  "rgba(255, 255, 255, 0)");
      ctx.strokeStyle = cg;
    } else {
      ctx.strokeStyle = pal.beamMid;
    }
    rrPath(ctx, PAD, PAD, w, h, r);
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.restore();

    cTex.refresh();
  };

  drawFrame(0);
  const img = scene.add.image(cx, cy, texKey)
    .setDisplaySize(dispW, dispH)
    .setDepth(depth);
  if (typeof push === "function") push(img);

  const state = { ang: 0 };
  const tw = scene.tweens?.add({
    targets: state,
    ang: Math.PI * 2,
    duration: 2400,
    repeat: -1,
    ease: "Linear",
    onUpdate: () => {
      if (!img.active || !scene.textures.exists(texKey)) return;
      drawFrame(state.ang);
    },
  });

  img.once("destroy", () => {
    try { tw?.stop(); tw?.remove(); } catch (e) {}
    try { if (scene.textures.exists(texKey)) scene.textures.remove(texKey); } catch (e) {}
  });

  return img;
}

