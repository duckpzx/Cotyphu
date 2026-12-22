// =============================================================================
// src/scenes/board/BoardQuizAndBuildModals.js — Extracted BoardScene Controller Module
// =============================================================================
import { drawCreamModalPanel, drawCreamBoxPanel } from "../../utils/creamPanel.js";
import { createCandyPillButton } from "../../utils/candyButton.js";

function traceBuyoutRR(ctx, x, y, w, h, r) {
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

/** Dải tiêu đề cam vàng viền chỉ khâu ("MUA LẠI TINH CẦU") HiDPI 2x */
function buildBuyoutHeaderBannerTex(scene, width, height) {
  const w = Math.max(200, Math.round(width));
  const h = Math.max(44, Math.round(height));
  const pad = 10;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const key = `buyout_hdr_v1_${w}x${h}`;
  if (scene.textures.exists(key)) return { key, w: cw, h: ch, pad };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const x = pad;
  const y = pad;
  const rad = Math.min(18, h * 0.28);

  // 1. Đổ bóng mềm ấm phía dưới
  ctx.save();
  ctx.shadowColor = "rgba(136, 56, 0, 0.34)";
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3.5;
  traceBuyoutRR(ctx, x, y, w, h, rad);
  ctx.fillStyle = "#e57004";
  ctx.fill();
  ctx.restore();

  // 2. Thân gradient vàng cam rực 3D
  ctx.save();
  traceBuyoutRR(ctx, x, y, w, h, rad);
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0.0, "#ffd43b");
  bg.addColorStop(0.48, "#ffa20e");
  bg.addColorStop(1.0, "#eb7604");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Ánh bóng kính mềm nửa trên
  const gloss = ctx.createLinearGradient(0, y + 2, 0, y + h * 0.52);
  gloss.addColorStop(0.0, "rgba(255, 255, 255, 0.42)");
  gloss.addColorStop(0.7, "rgba(255, 255, 255, 0.08)");
  gloss.addColorStop(1.0, "rgba(255, 255, 255, 0)");
  traceBuyoutRR(ctx, x + 5, y + 3, w - 10, h * 0.44, Math.max(6, rad - 4));
  ctx.fillStyle = gloss;
  ctx.fill();

  // Độ sâu nhẹ sát mép dưới
  const botShade = ctx.createLinearGradient(0, y + h - 10, 0, y + h);
  botShade.addColorStop(0, "rgba(155, 58, 0, 0)");
  botShade.addColorStop(1, "rgba(155, 58, 0, 0.24)");
  ctx.fillStyle = botShade;
  ctx.fillRect(x, y + h - 10, w, 10);
  ctx.restore();

  // 3. Đường chỉ khâu nét đứt bên trong giống ảnh mẫu
  const ins = 5.5;
  ctx.save();
  traceBuyoutRR(ctx, x + ins, y + ins, w - ins * 2, h - ins * 2, Math.max(6, rad - 4));
  ctx.strokeStyle = "rgba(156, 62, 0, 0.48)";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5.5, 3.8]);
  ctx.stroke();
  ctx.restore();

  // 4. Viền sáng nội vi + viền cam đậm sắc nét ngoài cùng
  traceBuyoutRR(ctx, x + 1.5, y + 1.5, w - 3, h - 3, Math.max(6, rad - 1));
  ctx.strokeStyle = "rgba(255, 245, 196, 0.55)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  traceBuyoutRR(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, rad);
  ctx.strokeStyle = "#c96102";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch, pad };
}

/** Thẻ Tinh Cầu màu xanh dương + đầu xanh lá mạ HiDPI 2x cho modal Mua Lại Tinh Cầu */
function buildBuyoutPlanetCardTex(scene, width, height, headerH, disabled = false) {
  const w = Math.max(160, Math.round(width));
  const h = Math.max(190, Math.round(height));
  const hh = Math.max(32, Math.round(headerH));
  const pad = 12;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const key = `buyout_card_v1_${w}x${h}_${hh}_${disabled ? 1 : 0}`;
  if (scene.textures.exists(key)) return { key, w: cw, h: ch, pad };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const x = pad;
  const y = pad;
  const rad = Math.min(18, Math.round(w * 0.068));

  // 1. Đổ bóng mềm xuống nền kem
  ctx.save();
  ctx.shadowColor = "rgba(24, 52, 92, 0.28)";
  ctx.shadowBlur = 13;
  ctx.shadowOffsetY = 5;
  traceBuyoutRR(ctx, x, y, w, h, rad);
  ctx.fillStyle = disabled ? "#94a3b8" : "#278ae0";
  ctx.fill();
  ctx.restore();

  // 2. Nội dung thẻ cắt gọn theo góc bo
  ctx.save();
  traceBuyoutRR(ctx, x, y, w, h, rad);
  ctx.clip();

  // Thân xanh dương da trời tươi (hoặc xám nhẹ khi thiếu tiền)
  const bodyG = ctx.createLinearGradient(0, y + hh, 0, y + h);
  if (disabled) {
    bodyG.addColorStop(0.0, "#8d99a8");
    bodyG.addColorStop(0.55, "#a6b1be");
    bodyG.addColorStop(1.0, "#7c8898");
  } else {
    bodyG.addColorStop(0.0, "#2489de");
    bodyG.addColorStop(0.56, "#43a9f4");
    bodyG.addColorStop(1.0, "#5ec0fb");
  }
  ctx.fillStyle = bodyG;
  ctx.fillRect(x, y, w, h);

  // Hào quang sáng dịu sau lưng Tinh Cầu để quả cầu nổi bật có chiều sâu
  if (!disabled) {
    const glowCY = y + hh + (h - hh - 46) * 0.50;
    const halo = ctx.createRadialGradient(x + w / 2, glowCY, 6, x + w / 2, glowCY, w * 0.48);
    halo.addColorStop(0.0, "rgba(220, 246, 255, 0.42)");
    halo.addColorStop(0.55, "rgba(180, 232, 255, 0.14)");
    halo.addColorStop(1.0, "rgba(180, 232, 255, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x, y + hh, w, h - hh);
  }

  // Dải xanh dịu sát đáy giúp giá vàng & đồng Ecoin nổi bật rõ nét
  const footH = Math.round(h * 0.21);
  const footG = ctx.createLinearGradient(0, y + h - footH, 0, y + h);
  footG.addColorStop(0.0, "rgba(8, 60, 122, 0)");
  footG.addColorStop(1.0, disabled ? "rgba(30, 41, 59, 0.24)" : "rgba(8, 62, 126, 0.24)");
  ctx.fillStyle = footG;
  ctx.fillRect(x, y + h - footH, w, footH);

  // Đầu thẻ màu xanh lá mạ bóng bẩy ("Tinh cầu cấp X")
  const hdrG = ctx.createLinearGradient(0, y, 0, y + hh);
  if (disabled) {
    hdrG.addColorStop(0.0, "#9fb886");
    hdrG.addColorStop(0.55, "#7b9464");
    hdrG.addColorStop(1.0, "#62794e");
  } else {
    hdrG.addColorStop(0.0, "#b2f230");
    hdrG.addColorStop(0.52, "#7bd014");
    hdrG.addColorStop(1.0, "#57a308");
  }
  ctx.fillStyle = hdrG;
  ctx.fillRect(x, y, w, hh);

  // Ánh bóng kính mềm đầu xanh lá
  const hdrGloss = ctx.createLinearGradient(0, y + 2, 0, y + hh * 0.56);
  hdrGloss.addColorStop(0.0, "rgba(255, 255, 255, 0.44)");
  hdrGloss.addColorStop(1.0, "rgba(255, 255, 255, 0)");
  traceBuyoutRR(ctx, x + 6, y + 3, w - 12, hh * 0.44, 8);
  ctx.fillStyle = hdrGloss;
  ctx.fill();

  // Ranh giới sắc nét giữa nắp xanh lá và thân xanh dương
  ctx.fillStyle = "rgba(35, 84, 6, 0.42)";
  ctx.fillRect(x, y + hh - 1.6, w, 1.6);
  ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
  ctx.fillRect(x, y + hh, w, 1.2);
  ctx.restore();

  // 3. Viền thẻ ngoài gọn gàng sắc nét
  traceBuyoutRR(ctx, x + 0.8, y + 0.8, w - 1.6, h - 1.6, rad);
  ctx.strokeStyle = disabled ? "#64748b" : "#1c76c2";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch, pad };
}

/** Nút Jelly 3D bóng bẩy bo tròn ("Mua ngay" xanh lá / "Hủy" cam vàng) HiDPI 2x */
function buildBuyoutJellyBtnTex(scene, width, height, variant = "green", hovered = false) {
  const w = Math.max(100, Math.round(width));
  const h = Math.max(40, Math.round(height));
  const pad = 12;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const key = `buyout_jbtn_v1_${variant}_${w}x${h}_${hovered ? 1 : 0}`;
  if (scene.textures.exists(key)) return { key, w: cw, h: ch, pad };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const palettes = {
    green: {
      stops: hovered ? ["#bcf95a", "#78dc24", "#46ae0d"] : ["#a6f236", "#66cc16", "#3d9b07"],
      border: "#368607",
      shadow: "rgba(36, 112, 4, 0.36)",
      innerBot: "rgba(24, 96, 0, 0.40)",
    },
    orange: {
      stops: hovered ? ["#ffe066", "#ffae24", "#f27e0a"] : ["#ffd13c", "#ff9b0e", "#e86e04"],
      border: "#c85b02",
      shadow: "rgba(156, 66, 0, 0.36)",
      innerBot: "rgba(165, 62, 0, 0.40)",
    },
    gray: {
      stops: ["#d6dee8", "#9aa6b5", "#687689"],
      border: "#4b5563",
      shadow: "rgba(45, 55, 72, 0.24)",
      innerBot: "rgba(45, 55, 72, 0.35)",
    },
  };
  const pal = palettes[variant] || palettes.green;
  const x = pad;
  const y = pad - 1;
  const r = h / 2;

  // 1. Đổ bóng mềm
  ctx.save();
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = hovered ? 5 : 4;
  traceBuyoutRR(ctx, x, y, w, h, r);
  ctx.fillStyle = pal.stops[2];
  ctx.fill();
  ctx.restore();

  // 2. Thân nút 3D căng bóng
  ctx.save();
  traceBuyoutRR(ctx, x, y, w, h, r);
  ctx.clip();

  const bodyG = ctx.createLinearGradient(0, y, 0, y + h);
  bodyG.addColorStop(0.0, pal.stops[0]);
  bodyG.addColorStop(0.55, pal.stops[1]);
  bodyG.addColorStop(1.0, pal.stops[2]);
  ctx.fillStyle = bodyG;
  ctx.fillRect(x, y, w, h);

  // Độ sâu mép dưới
  const botG = ctx.createLinearGradient(0, y + h - 10, 0, y + h);
  botG.addColorStop(0, "rgba(0, 0, 0, 0)");
  botG.addColorStop(1, pal.innerBot);
  ctx.fillStyle = botG;
  ctx.fillRect(x, y + h - 10, w, 10);

  // Phản quang gel dịu sát đáy
  const bounceG = ctx.createLinearGradient(0, y + h - h * 0.24, 0, y + h - 2);
  bounceG.addColorStop(0, "rgba(255, 255, 255, 0)");
  bounceG.addColorStop(1, "rgba(255, 255, 255, 0.24)");
  ctx.fillStyle = bounceG;
  traceBuyoutRR(ctx, x + 14, y + h - h * 0.23, Math.max(10, w - 28), h * 0.20, h * 0.1);
  ctx.fill();

  // Dải bóng kính trắng lớn uốn cong sát mép trên giống nút mẫu
  const glossX = x + Math.max(8, h * 0.18);
  const glossW = Math.max(12, w - Math.max(16, h * 0.36));
  const glossH = h * 0.46;
  const glossG = ctx.createLinearGradient(0, y + 2, 0, y + 2 + glossH);
  glossG.addColorStop(0.0, hovered ? "rgba(255, 255, 255, 0.72)" : "rgba(255, 255, 255, 0.62)");
  glossG.addColorStop(0.55, "rgba(255, 255, 255, 0.18)");
  glossG.addColorStop(1.0, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glossG;
  traceBuyoutRR(ctx, glossX, y + 2.5, glossW, glossH, glossH / 2);
  ctx.fill();

  // Đốm sáng bóng oval hai vai trên
  const drawSpot = (sx, sy, ang) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    const rx = Math.max(6, h * 0.16);
    const ry = Math.max(2.8, h * 0.072);
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    rg.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    rg.addColorStop(0.55, "rgba(255, 255, 255, 0.42)");
    rg.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.scale(1, ry / rx);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const insetX = Math.max(14, r * 0.56);
  const insetY = Math.max(7, h * 0.21);
  drawSpot(x + insetX, y + insetY, -0.44);
  drawSpot(x + w - insetX, y + insetY, 0.44);

  // Viền sáng mảnh nội vi
  traceBuyoutRR(ctx, x + 1.2, y + 1.2, w - 2.4, h - 2.4, Math.max(4, r - 1.2));
  ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // 3. Viền ngoài mảnh đồng màu
  traceBuyoutRR(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, r);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch, pad };
}

function buildQuizVerdictIconTex(scene, kind = "check", size = 60) {
  const s = Math.max(36, Math.round(size));
  const pad = 10;
  const full = s + pad * 2;
  const key = `quiz_verdict_v1_${kind}_${s}`;
  if (scene.textures.exists(key)) return { key, size: full };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = full * dpr;
  cvs.height = full * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const ox = pad;
  const oy = pad;

  const traceShape = (dy = 0) => {
    ctx.beginPath();
    if (kind === "check") {
      ctx.moveTo(ox + s * 0.16, oy + s * 0.54 + dy);
      ctx.lineTo(ox + s * 0.39, oy + s * 0.77 + dy);
      ctx.lineTo(ox + s * 0.85, oy + s * 0.23 + dy);
    } else {
      ctx.moveTo(ox + s * 0.22, oy + s * 0.22 + dy);
      ctx.lineTo(ox + s * 0.78, oy + s * 0.78 + dy);
      ctx.moveTo(ox + s * 0.78, oy + s * 0.22 + dy);
      ctx.lineTo(ox + s * 0.22, oy + s * 0.78 + dy);
    }
  };

  const isCheck = kind === "check";
  const outerCol = isCheck ? "#2c5e06" : "#6b0a0a";
  const shadowCol = isCheck ? "rgba(18, 52, 4, 0.36)" : "rgba(72, 6, 6, 0.36)";

  // 1. Đổ bóng mềm + viền đậm 3D ngoài cùng
  ctx.save();
  ctx.shadowColor = shadowCol;
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  traceShape(0.8);
  ctx.strokeStyle = outerCol;
  ctx.lineWidth = s * 0.255;
  ctx.stroke();
  ctx.restore();

  // 2. Thân dấu tích xanh / X đỏ chuyển sắc 3D căng bóng
  const bodyGrad = ctx.createLinearGradient(0, oy + s * 0.14, 0, oy + s * 0.86);
  if (isCheck) {
    bodyGrad.addColorStop(0.0, "#b9f738");
    bodyGrad.addColorStop(0.48, "#72d214");
    bodyGrad.addColorStop(1.0, "#3f9c05");
  } else {
    bodyGrad.addColorStop(0.0, "#ff877d");
    bodyGrad.addColorStop(0.48, "#ef3228");
    bodyGrad.addColorStop(1.0, "#b51010");
  }
  traceShape(0);
  ctx.strokeStyle = bodyGrad;
  ctx.lineWidth = s * 0.185;
  ctx.stroke();

  // 3. Ánh sáng bóng kính mảnh phía mép trên tạo độ nổi 3D sắc nét
  ctx.save();
  ctx.globalAlpha = 0.42;
  traceShape(-s * 0.032);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = s * 0.056;
  ctx.stroke();
  ctx.restore();

  scene.textures.addCanvas(key, cvs);
  return { key, size: full };
}

/** Dải tiêu đề đỏ ruby viền chỉ khâu 3D HiDPI 2x cho thông báo Thầy Giáo thất bại */
function buildPenaltyHeaderBannerTex(scene, width, height) {
  const w = Math.max(220, Math.round(width));
  const h = Math.max(40, Math.round(height));
  const pad = 10;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const key = `teacher_pen_hdr_v1_${w}x${h}`;
  if (scene.textures.exists(key)) return { key, w: cw, h: ch, pad };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const x = pad, y = pad;
  const rad = Math.min(18, h * 0.34);

  ctx.save();
  ctx.shadowColor = "rgba(110, 12, 18, 0.38)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3.5;
  traceBuyoutRR(ctx, x, y, w, h, rad);
  ctx.fillStyle = "#b91c1c";
  ctx.fill();
  ctx.restore();

  ctx.save();
  traceBuyoutRR(ctx, x, y, w, h, rad);
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0.0, "#ff7870");
  bg.addColorStop(0.48, "#e6322e");
  bg.addColorStop(1.0, "#b11218");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  const gloss = ctx.createLinearGradient(0, y + 2, 0, y + h * 0.52);
  gloss.addColorStop(0.0, "rgba(255, 255, 255, 0.44)");
  gloss.addColorStop(0.65, "rgba(255, 255, 255, 0.08)");
  gloss.addColorStop(1.0, "rgba(255, 255, 255, 0)");
  traceBuyoutRR(ctx, x + 5, y + 3, w - 10, h * 0.44, Math.max(6, rad - 4));
  ctx.fillStyle = gloss;
  ctx.fill();
  ctx.restore();

  // Đường chỉ khâu nét đứt đồng bộ tiêu đề Mua Lại Tinh Cầu
  const ins = 5;
  ctx.save();
  traceBuyoutRR(ctx, x + ins, y + ins, w - ins * 2, h - ins * 2, Math.max(6, rad - 4));
  ctx.strokeStyle = "rgba(105, 8, 12, 0.42)";
  ctx.lineWidth = 1.3;
  ctx.setLineDash([5, 3.5]);
  ctx.stroke();
  ctx.restore();

  traceBuyoutRR(ctx, x + 1.2, y + 1.2, w - 2.4, h - 2.4, Math.max(6, rad - 1));
  ctx.strokeStyle = "rgba(255, 224, 222, 0.48)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  traceBuyoutRR(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, rad);
  ctx.strokeStyle = "#8a0e14";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch, pad };
}

/** Huy chương tròn viền vàng ánh kim + lòng đỏ trầm hiển thị Thầy Giáo (HiDPI 2x) */
function buildTeacherPenaltyMedallionTex(scene, diameter) {
  const d = Math.max(88, Math.round(diameter));
  const pad = 12;
  const size = d + pad * 2;
  const key = `teacher_pen_med_v1_${d}`;
  if (scene.textures.exists(key)) return { key, size };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = size * dpr;
  cvs.height = size * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const cx = size / 2, cy = size / 2, R = d / 2;
  const ringW = Math.max(5.5, R * 0.095);
  const innerR = R - ringW;

  ctx.save();
  ctx.shadowColor = "rgba(72, 24, 10, 0.34)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = "#b9790e";
  ctx.fill();
  ctx.restore();

  const rimG = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
  rimG.addColorStop(0.0, "#fff8c4");
  rimG.addColorStop(0.35, "#f8c94b");
  rimG.addColorStop(0.70, "#d48d16");
  rimG.addColorStop(1.0, "#8f5406");
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = rimG;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();
  const bgG = ctx.createRadialGradient(cx, cy - innerR * 0.2, innerR * 0.08, cx, cy, innerR * 1.05);
  bgG.addColorStop(0.0, "#7c2334");
  bgG.addColorStop(0.55, "#421122");
  bgG.addColorStop(1.0, "#1f0713");
  ctx.fillStyle = bgG;
  ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  const domeG = ctx.createLinearGradient(cx, cy - innerR, cx, cy + innerR * 0.1);
  domeG.addColorStop(0, "rgba(255, 224, 210, 0.24)");
  domeG.addColorStop(1, "rgba(255, 224, 210, 0)");
  ctx.fillStyle = domeG;
  ctx.beginPath();
  ctx.ellipse(cx, cy - innerR * 0.42, innerR * 0.78, innerR * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 245, 195, 0.68)";
  ctx.lineWidth = 1.3;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, size };
}

/** Khay pill kem lõm đồng bộ Thông Tin Ô Đất cho 2 dòng Hình Phạt / Lưu Ý */
function buildPenaltyRowPillTex(scene, width, height) {
  const w = Math.max(160, Math.round(width));
  const h = Math.max(34, Math.round(height));
  const key = `teacher_pen_pill_v1_${w}x${h}`;
  if (scene.textures.exists(key)) return { key, w, h };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = w * dpr;
  cvs.height = h * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const rad = Math.min(13, h * 0.34);
  ctx.save();
  traceBuyoutRR(ctx, 1, 1, w - 2, h - 2, rad);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, "#e9d7aa");
  bg.addColorStop(0.55, "#f4e6c0");
  bg.addColorStop(1.0, "#ecd9a8");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  const inSh = ctx.createLinearGradient(0, 0, 0, 8);
  inSh.addColorStop(0, "rgba(128, 92, 34, 0.20)");
  inSh.addColorStop(1, "rgba(128, 92, 34, 0)");
  ctx.fillStyle = inSh;
  ctx.fillRect(0, 0, w, 8);
  ctx.restore();

  traceBuyoutRR(ctx, 1, 1, w - 2, h - 2, rad);
  ctx.strokeStyle = "#caa96b";
  ctx.lineWidth = 1.3;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w, h };
}

export const BoardQuizAndBuildModalsMethods = {
  drawNiceDashedRoundedRect(g, x, y, w, h, r, color = 0xc8a060, lw = 2, dash = 12, gap = 7) {
    g.lineStyle(lw, color, 0.9);

    const drawSeg = (x1, y1, x2, y2) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len <= 0) return;

      const dx = (x2 - x1) / len;
      const dy = (y2 - y1) / len;

      for (let d = 0; d < len; d += dash + gap) {
        const end = Math.min(d + dash, len);
        g.beginPath();
        g.moveTo(x1 + dx * d, y1 + dy * d);
        g.lineTo(x1 + dx * end, y1 + dy * end);
        g.strokePath();
      }
    };

    const drawArcDashed = (cx, cy, radius, startDeg, endDeg) => {
      const start = Phaser.Math.DegToRad(startDeg);
      const end = Phaser.Math.DegToRad(endDeg);
      const arcLen = radius * Math.abs(end - start);
      const step = (dash + gap) / Math.max(radius, 1);

      for (let a = start; a < end; a += step) {
        const a2 = Math.min(a + dash / Math.max(radius, 1), end);
        g.beginPath();
        g.arc(cx, cy, radius, a, a2);
        g.strokePath();
      }
    };

    // cạnh trên
    drawSeg(x + r, y, x + w - r, y);
    // cạnh phải
    drawSeg(x + w, y + r, x + w, y + h - r);
    // cạnh dưới
    drawSeg(x + w - r, y + h, x + r, y + h);
    // cạnh trái
    drawSeg(x, y + h - r, x, y + r);

    // 4 góc bo
    drawArcDashed(x + r,     y + r,     r, 180, 270);
    drawArcDashed(x + w - r, y + r,     r, 270, 360);
    drawArcDashed(x + w - r, y + h - r, r,   0,  90);
    drawArcDashed(x + r,     y + h - r, r,  90, 180);
  },

  _showQuizPanel(q, { depth = 170, seconds = 30, title = "TRẢ LỜI ĐÚNG ĐỂ ĐI TIẾP", onAnswer, onExpire } = {}) {
    const { width, height } = this.scale;
    const baseS = this.minRatio || 1;
    // Phóng to cân đối toàn bộ bảng câu hỏi theo màn hình game (tối đa 78% rộng × 72% cao)
    const S = Math.min(
      baseS * 1.24,
      (width * 0.78) / 1080,
      (height * 0.72) / 580
    );
    const D = depth;
    const close = () => BoardQuizAndBuildModalsMethods._closeQuizPanel.call(this);

    this._closeCellInfoModal?.();
    BoardQuizAndBuildModalsMethods._closeQuizPanel.call(this, { skipApplyTurn: true });
    this._quizPanelOpen = true;
    this._quizObjs = [];
    const push = (o) => { this._quizObjs.push(o); return o; };

    // =========================================================
    // 1) Nền tối nhẹ phía sau (hiện từ từ mềm mượt)
    // =========================================================
    const backdrop = push(
      this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.44)
        .setDepth(D).setInteractive().setAlpha(0)
    );
    const panelNodes = [];
    const pushPanel = (o) => { panelNodes.push(o); return push(o); };

    // =========================================================
    // 2) Khung ngoài kem sáng (#f3ebd3) + đường chỉ khâu nét đứt sát mép trong
    // =========================================================
    const panelW = 1080 * S;
    const panelH = 580 * S;
    const panelX = width / 2;
    const panelY = height / 2;

    const left = panelX - panelW / 2;
    const top  = panelY - panelH / 2;
    const radius = 20 * S;

    const panelG = push(this.add.graphics().setDepth(D + 1));

    // Bóng đổ mềm phía dưới
    panelG.fillStyle(0x000000, 0.28);
    panelG.fillRoundedRect(left + 4 * S, top + 8 * S, panelW, panelH, radius);

    // Nền kem sáng (#f3ebd3)
    panelG.fillStyle(0xf3ebd3, 1);
    panelG.fillRoundedRect(left, top, panelW, panelH, radius);

    // Ánh sáng nhẹ cạnh trên
    panelG.fillStyle(0xffffff, 0.28);
    panelG.fillRoundedRect(left + 3 * S, top + 3 * S, panelW - 6 * S, 18 * S, radius);

    // Viền ngoài mảnh tinh gọn
    panelG.lineStyle(3 * S, 0xc9b58e, 1);
    panelG.strokeRoundedRect(left, top, panelW, panelH, radius);

    // Đường chỉ khâu nét đứt (2px dashed #b59b78) chạy dọc sát mép trong
    const inset = 10 * S;
    BoardQuizAndBuildModalsMethods.drawNiceDashedRoundedRect(
      panelG,
      left + inset,
      top + inset,
      panelW - inset * 2,
      panelH - inset * 2,
      radius - 6 * S,
      0xb59b78,
      2 * S,
      8 * S,
      5 * S
    );

    // Helper vẽ đinh ghim tròn 3D (đỏ khi sáng, xám bạc khi đáp án bị làm mờ lúc chốt kết quả)
    const drawPin = (g, px, py, r, muted = false) => {
      g.fillStyle(0x000000, muted ? 0.18 : 0.28);
      g.fillCircle(px + r * 0.32, py + r * 0.42, r * 1.02);
      g.fillStyle(muted ? 0x5c636e : 0x8e1915, 1);
      g.fillCircle(px, py, r);
      g.fillStyle(muted ? 0x9aa1ab : 0xdf3b2b, 1);
      g.fillCircle(px - r * 0.1, py - r * 0.12, r * 0.84);
      g.fillStyle(0xffffff, muted ? 0.56 : 0.82);
      g.fillCircle(px - r * 0.32, py - r * 0.34, r * 0.3);
    };
    const drawRedPin = (g, px, py, r) => drawPin(g, px, py, r, false);

    // =========================================================
    // 3) Khung câu hỏi bên trái — Xấp giấy ghi chú trắng nhiều lớp + 2 ghim đỏ 3D
    // =========================================================
    const qBoxX = left + 36 * S;
    const qBoxY = top + 28 * S;
    const qBoxW = 490 * S;
    const qBoxH = panelH - 64 * S;

    const qG = push(this.add.graphics().setDepth(D + 3));

    // Lớp bóng đáy dưới cùng
    qG.fillStyle(0x000000, 0.16);
    qG.fillRoundedRect(qBoxX - 9 * S, qBoxY + 11 * S, qBoxW + 10 * S, qBoxH + 2 * S, 3 * S);

    // Lớp giấy thứ 3 (dưới cùng, lệch nhẹ sang trái & dưới)
    qG.fillStyle(0xe5e0d3, 1);
    qG.fillRoundedRect(qBoxX - 9 * S, qBoxY + 7 * S, qBoxW, qBoxH, 2 * S);
    qG.lineStyle(1 * S, 0xc9c2b2, 0.9);
    qG.strokeRoundedRect(qBoxX - 9 * S, qBoxY + 7 * S, qBoxW, qBoxH, 2 * S);

    // Lớp giấy thứ 2 (giữa, lệch nhẹ sang trái & dưới)
    qG.fillStyle(0x000000, 0.10);
    qG.fillRoundedRect(qBoxX - 5 * S, qBoxY + 6 * S, qBoxW + 2 * S, qBoxH + 1 * S, 2 * S);
    qG.fillStyle(0xf1eee6, 1);
    qG.fillRoundedRect(qBoxX - 4.5 * S, qBoxY + 3.5 * S, qBoxW, qBoxH, 2 * S);
    qG.lineStyle(1 * S, 0xd5cfc0, 0.9);
    qG.strokeRoundedRect(qBoxX - 4.5 * S, qBoxY + 3.5 * S, qBoxW, qBoxH, 2 * S);

    // Bóng đổ của tờ giấy chính trên cùng
    qG.fillStyle(0x000000, 0.12);
    qG.fillRoundedRect(qBoxX + 2 * S, qBoxY + 4 * S, qBoxW, qBoxH, 2 * S);

    // Tờ giấy chính trên cùng (trắng chuyển nhẹ xuống trắng ngà)
    qG.fillGradientStyle(0xffffff, 0xffffff, 0xf3f1ea, 0xf3f1ea, 1);
    qG.fillRoundedRect(qBoxX, qBoxY, qBoxW, qBoxH, 2 * S);
    qG.lineStyle(1.2 * S, 0xd8d2c3, 1);
    qG.strokeRoundedRect(qBoxX, qBoxY, qBoxW, qBoxH, 2 * S);

    // 2 đinh ghim tròn màu đỏ 3D ở góc trên trái và góc trên phải
    drawRedPin(qG, qBoxX + 18 * S, qBoxY + 18 * S, 5.2 * S);
    drawRedPin(qG, qBoxX + qBoxW - 18 * S, qBoxY + 18 * S, 5.2 * S);

    // Nội dung câu hỏi
    push(this.add.text(qBoxX + 26 * S, qBoxY + 40 * S, q.question || "", {
      fontFamily: "'Signika',sans-serif",
      fontSize: Math.floor(24 * S) + "px",
      color: "#1c1710",
      fontStyle: "bold",
      wordWrap: { width: qBoxW - 52 * S },
      lineSpacing: 10,
      align: "left"
    }).setOrigin(0, 0).setDepth(D + 5));

    // =========================================================
    // 4) Khu đáp án bên phải — Thanh tiêu đề xanh cyan bóng bẩy 3D
    // =========================================================
    const ansX = qBoxX + qBoxW + 28 * S;
    const ansW = (left + panelW - 28 * S) - ansX;
    const headerY = qBoxY;
    const headerH = 54 * S;
    const headerR = 6 * S;

    const hG = push(this.add.graphics().setDepth(D + 3));
    // Đổ bóng 3D
    hG.fillStyle(0x000000, 0.22);
    hG.fillRoundedRect(ansX + 2 * S, headerY + 4 * S, ansW, headerH, headerR);
    // Gradient xanh cyan 3D (#18d2e8 -> #0097b2)
    hG.fillGradientStyle(0x18d2e8, 0x18d2e8, 0x0097b2, 0x0097b2, 1);
    hG.fillRoundedRect(ansX, headerY, ansW, headerH, headerR);
    // Vệt bóng sáng bóng bẩy phía trên
    hG.fillStyle(0xffffff, 0.24);
    hG.fillRoundedRect(ansX + 3 * S, headerY + 3 * S, ansW - 6 * S, headerH * 0.42, headerR - 1 * S);
    // Viền sáng cạnh trên
    hG.lineStyle(1.5 * S, 0x8ef3ff, 0.85);
    hG.beginPath();
    hG.moveTo(ansX + headerR, headerY + 1.5 * S);
    hG.lineTo(ansX + ansW - headerR, headerY + 1.5 * S);
    hG.strokePath();
    // Viền ngoài mảnh đậm
    hG.lineStyle(1.8 * S, 0x007c92, 1);
    hG.strokeRoundedRect(ansX, headerY, ansW, headerH, headerR);

    push(this.add.text(ansX + ansW / 2, headerY + headerH / 2, title, {
      fontFamily: "'Signika',sans-serif",
      fontSize: Math.floor(20 * S) + "px",
      color: "#ffffff",
      fontStyle: "bold",
      shadow: { offsetX: 0, offsetY: 1.5 * S, color: "#005c6d", blur: 2 * S, fill: true }
    }).setOrigin(0.5).setDepth(D + 4));

    // =========================================================
    // 5) 4 thanh đáp án (A, B, C, D) vuông vức + đinh ghim đỏ 3D
    // =========================================================
    const keys = ["A", "B", "C", "D"];
    const colorMap = {
      A: { top: 0x3b9cf0, bot: 0x1565c0, edge: 0x0d47a1 }, // #1e88e5
      B: { top: 0xffa726, bot: 0xe65100, edge: 0xbf360c }, // #fb8c00
      C: { top: 0x5cb860, bot: 0x2e7d32, edge: 0x1b5e20 }, // #43a047
      D: { top: 0xef5350, bot: 0xc62828, edge: 0x8e0000 }  // #e53935
    };

    const btnH = 88 * S;
    const btnGap = 14 * S;
    const btnR = 4 * S;
    const badgeW = 54 * S;
    const startY = headerY + headerH + 16 * S;

    const mutedCol   = { top: 0xa1a7b0, bot: 0x6b7280, edge: 0x4b5563 };
    const correctCol = { top: 0x7ee324, bot: 0x3b9d08, edge: 0x226303 };
    const wrongCol   = { top: 0xff5e55, bot: 0xc61a1a, edge: 0x7c0b0b };

    const answerRows = {};
    let answered = false;
    let revealed = false;
    let selectedKey = null;
    let pendingTimeout = null;
    let revealCloseTimer = null;

    keys.forEach((key, idx) => {
      const y = startY + idx * (btnH + btnGap);
      if (q.eliminated?.includes(key)) {
        push(this.add.text(ansX + ansW / 2, y + btnH / 2, key + "  ·  Đã loại bằng Bùa 50/50", {
          fontFamily: "Signika", fontSize: Math.floor(20 * S) + "px", color: "#766345",
        }).setOrigin(0.5).setDepth(D + 4));
        return;
      }
      const c = colorMap[key];
      const g = push(this.add.graphics().setDepth(D + 3));

      const letterTxt = push(this.add.text(ansX + badgeW / 2, y + btnH / 2, key, {
        fontFamily: "'Signika',sans-serif",
        fontSize: Math.floor(30 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        shadow: { offsetX: 0, offsetY: 1.5 * S, color: "#000000", blur: 2 * S, fill: true }
      }).setOrigin(0.5).setDepth(D + 5));

      const labelTxt = push(this.add.text(ansX + badgeW + 16 * S, y + btnH / 2, String(q[key] ?? ""), {
        fontFamily: "'Signika',sans-serif",
        fontSize: Math.floor(23 * S) + "px",
        color: "#1c1710",
        fontStyle: "bold",
        wordWrap: { width: ansW - badgeW - 88 * S }
      }).setOrigin(0, 0.5).setDepth(D + 5));

      const drawBtn = (mode = "normal") => {
        if (!g?.active) return;
        g.clear();
        const isMuted   = mode === "muted";
        const isHover   = mode === "hover";
        const isCorrect = mode === "correct";
        const isWrong   = mode === "wrong";
        const col = isMuted ? mutedCol : isCorrect ? correctCol : isWrong ? wrongCol : c;

        // Đổ bóng dưới tạo độ dày tờ giấy
        g.fillStyle(0x000000, isMuted ? 0.11 : isHover ? 0.26 : 0.18);
        g.fillRoundedRect(ansX + 2 * S, y + 5 * S, ansW, btnH, btnR);

        // Lớp cạnh đáy tạo cảm giác xấp giấy dày
        g.fillStyle(isMuted ? 0xc4c0b6 : isCorrect ? 0xb4d69c : isWrong ? 0xdcb4b4 : 0xcbc4b2, 1);
        g.fillRoundedRect(ansX, y + 2.5 * S, ansW, btnH, btnR);

        // Nền chuyển sắc nhẹ trắng -> xám kem (hoặc ánh xanh/đỏ siêu dịu khi chốt kết quả)
        if (isHover) {
          g.fillGradientStyle(0xffffff, 0xffffff, 0xf8eed2, 0xf8eed2, 1);
        } else if (isCorrect) {
          g.fillGradientStyle(0xffffff, 0xffffff, 0xedf9e0, 0xedf9e0, 1);
        } else if (isWrong) {
          g.fillGradientStyle(0xfff9f9, 0xfff9f9, 0xf7e0e0, 0xf7e0e0, 1);
        } else if (isMuted) {
          g.fillGradientStyle(0xf5f4f0, 0xf5f4f0, 0xe0ddd5, 0xe0ddd5, 1);
        } else {
          g.fillGradientStyle(0xffffff, 0xffffff, 0xe8e4d8, 0xe8e4d8, 1);
        }
        g.fillRoundedRect(ansX, y, ansW, btnH, btnR);

        // Viền mảnh quanh thẻ đáp án
        const strokeCol = isCorrect ? 0x52bd14 : isWrong ? 0xe53935 : isHover ? 0xd9a74a : (isMuted ? 0xc6c3ba : 0xd2cbb8);
        g.lineStyle((isCorrect || isWrong ? 2.2 : 1.5) * S, strokeCol, 1);
        g.strokeRoundedRect(ansX, y, ansW, btnH, btnR);

        // Cột chữ cái màu đậm nổi khối, vuông vức sát mép trái
        g.fillGradientStyle(col.top, col.top, col.bot, col.bot, 1);
        g.fillRoundedRect(ansX, y, badgeW, btnH, { tl: btnR, tr: 0, bl: btnR, br: 0 });

        // Ánh sáng nổi khối trên đầu cột chữ cái
        g.fillStyle(0xffffff, isMuted ? 0.14 : 0.24);
        g.fillRoundedRect(ansX + 2 * S, y + 2 * S, badgeW - 4 * S, btnH * 0.42, { tl: btnR - 1, tr: 0, bl: 0, br: 0 });

        // Viền đậm bao quanh cột chữ cái
        g.lineStyle(1.4 * S, col.edge, 0.85);
        g.strokeRoundedRect(ansX, y, badgeW, btnH, { tl: btnR, tr: 0, bl: btnR, br: 0 });

        // Đinh ghim tròn nhỏ 3D góc trên bên phải (xám cho ô không chọn, đỏ nổi cho ô đã chọn)
        drawPin(g, ansX + ansW - 14 * S, y + 13 * S, 4.2 * S, isMuted);

        if (labelTxt?.active) {
          labelTxt.setColor(isMuted ? "#4b4a45" : "#1c1710");
        }
      };

      drawBtn("normal");

      const zone = push(
        this.add.zone(ansX + ansW / 2, y + btnH / 2, ansW, btnH)
          .setInteractive({ cursor: "pointer" })
          .setDepth(D + 6)
      );

      answerRows[key] = { key, y, g, letterTxt, labelTxt, zone, drawBtn };

      zone.on("pointerover", () => { if (!answered) drawBtn("hover"); });
      zone.on("pointerout", () => { if (!answered) drawBtn("normal"); });

      zone.on("pointerdown", () => {
        if (answered) return;
        answered = true;
        selectedKey = key;
        if (timerEvent) timerEvent.paused = true;

        // Khóa tương tác tất cả đáp án & làm xám 3 phương án còn lại ngay lập tức
        Object.values(answerRows).forEach((row) => {
          row.zone?.disableInteractive?.();
          row.drawBtn(row.key === key ? "selected" : "muted");
        });

        // Failsafe phòng rớt mạng không nhận được phản hồi
        pendingTimeout = this.time.delayedCall(4500, () => {
          if (!revealed && this._quizPanelOpen) close();
        });

        if (onAnswer) {
          onAnswer(key);
          return;
        }
        this.socket.emit("game:quiz_answer", {
          room_id: this.gameRoomId,
          answer: key,
          turn_number: this.currentTurnNumber
        });
      });
    });

    // =========================================================
    // 6) Thanh đếm ngược thu gọn sát mép dưới cho tổng thể cân đối
    // =========================================================
    const timerY = top + panelH - 34 * S;
    const timerX = ansX;
    const timerW = ansW - 44 * S;
    const timerH = 8 * S;

    const timerBg = push(this.add.graphics().setDepth(D + 4));
    timerBg.fillStyle(0xd8ceb5, 1);
    timerBg.fillRoundedRect(timerX, timerY, timerW, timerH, 4 * S);
    timerBg.lineStyle(1 * S, 0xb59b78, 0.7);
    timerBg.strokeRoundedRect(timerX, timerY, timerW, timerH, 4 * S);

    const timerBar = push(this.add.graphics().setDepth(D + 5));

    let timeLeft = seconds;
    const totalTime = seconds;

    const drawTimer = (pct) => {
      timerBar.clear();
      if (pct <= 0) return;

      let color = 0x18b9d0;
      if (pct <= 0.5) color = 0xf0a024;
      if (pct <= 0.25) color = 0xe53935;

      timerBar.fillStyle(color, 1);
      timerBar.fillRoundedRect(timerX, timerY, Math.max(4 * S, timerW * pct), timerH, 4 * S);
    };

    drawTimer(1);

    const timerLabel = push(this.add.text(ansX + ansW, timerY + timerH / 2, `${seconds}s`, {
      fontFamily: "'Signika',sans-serif",
      fontSize: Math.floor(15 * S) + "px",
      color: "#7a684d",
      fontStyle: "bold"
    }).setOrigin(1, 0.5).setDepth(D + 5));

    const timerEvent = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        timeLeft--;
        drawTimer(Math.max(0, timeLeft / totalTime));
        timerLabel.setText(timeLeft + "s");

        if (timeLeft <= 0) {
          timerEvent.destroy();
          close();
          onExpire?.();
        }
      }
    });

    // =========================================================
    // 5) Hiệu ứng bảng câu hỏi hiện từ từ lên (mờ -> rõ + trượt nhẹ từ dưới lên)
    // =========================================================
    const riseOffset = Math.round(52 * S);
    const animTargets = this._quizObjs.filter(o => o && o !== backdrop && typeof o.setAlpha === "function" && o.y !== undefined);
    animTargets.forEach((o) => {
      o.setAlpha(0);
      o.y += riseOffset;
    });

    this.tweens.add({
      targets: backdrop,
      alpha: 1,
      duration: 360,
      ease: "Sine.easeOut",
    });
    this.tweens.add({
      targets: animTargets,
      alpha: 1,
      y: `-=${riseOffset}`,
      duration: 480,
      ease: "Cubic.easeOut",
    });

    const controller = {
      reveal: ({ answer = null, correct = false, holdMs = 1100, onDone = null } = {}) => {
        if (revealed || !this._quizPanelOpen) {
          onDone?.();
          return;
        }
        revealed = true;
        answered = true;
        if (timerEvent) timerEvent.paused = true;
        if (pendingTimeout) {
          try { pendingTimeout.remove(false); } catch {}
          pendingTimeout = null;
        }

        const chosenKey = answer || selectedKey;
        const chosenRow = chosenKey ? answerRows[chosenKey] : null;

        Object.values(answerRows).forEach((row) => {
          row.zone?.disableInteractive?.();
          if (row.key === chosenKey) {
            row.drawBtn(correct ? "correct" : "wrong");
          } else {
            row.drawBtn("muted");
          }
        });

        // Hiện dấu tích xanh 3D (đúng) hoặc dấu X đỏ 3D (sai) bên phải thanh đáp án đã chọn
        if (chosenRow) {
          const iconSize = Math.round(56 * S);
          const iconX = ansX + ansW - 44 * S;
          const iconY = chosenRow.y + btnH / 2;
          const spec = buildQuizVerdictIconTex(this, correct ? "check" : "cross", iconSize);

          const iconImg = push(
            this.add.image(iconX, iconY, spec.key)
              .setDisplaySize(spec.size, spec.size)
              .setDepth(D + 7)
              .setAlpha(0)
          );
          const baseSx = iconImg.scaleX;
          const baseSy = iconImg.scaleY;
          iconImg.setScale(baseSx * 0.22, baseSy * 0.22);

          this.tweens.add({
            targets: iconImg,
            alpha: 1,
            scaleX: baseSx,
            scaleY: baseSy,
            duration: 240,
            ease: "Back.easeOut",
          });

          if (correct) {
            // 4 điểm sao lấp lánh xanh-vàng quanh dấu tích xanh
            const offsets = [[-22, -18], [22, -16], [-18, 20], [20, 18]];
            offsets.forEach(([ox, oy], idx) => {
              const starG = push(this.add.graphics().setPosition(iconX + ox * S, iconY + oy * S).setDepth(D + 8).setAlpha(0).setScale(0.3));
              const sr = (idx % 2 === 0 ? 7.5 : 5.5) * S;
              starG.fillStyle(idx % 2 === 0 ? 0xfef08a : 0xb9f738, 1);
              starG.fillTriangle(0, -sr, sr * 0.24, 0, -sr * 0.24, 0);
              starG.fillTriangle(0, sr, sr * 0.24, 0, -sr * 0.24, 0);
              starG.fillTriangle(-sr, 0, 0, sr * 0.24, 0, -sr * 0.24);
              starG.fillTriangle(sr, 0, 0, sr * 0.24, 0, -sr * 0.24);
              this.tweens.add({
                targets: starG,
                alpha: 1,
                scaleX: 1,
                scaleY: 1,
                angle: 60,
                duration: 260,
                delay: 60 + idx * 45,
                yoyo: true,
                ease: "Sine.easeInOut",
              });
            });
          } else {
            // Nhịp rung nhẹ rõ ràng khi trả lời sai
            const shakeTargets = [chosenRow.g, chosenRow.letterTxt, chosenRow.labelTxt, iconImg].filter(o => o?.active);
            this.tweens.add({
              targets: shakeTargets,
              x: `+=${6 * S}`,
              duration: 55,
              yoyo: true,
              repeat: 2,
              ease: "Sine.easeInOut",
            });
          }
        }

        // Giữ rõ kết quả ~1.1s rồi mới thu bảng mượt mà
        revealCloseTimer = this.time.delayedCall(Math.max(450, holdMs), () => {
          revealCloseTimer = null;
          if (!this._quizPanelOpen) {
            onDone?.();
            return;
          }
          const fadeTargets = (this._quizObjs || []).filter(o => o?.active && typeof o.setAlpha === "function");
          if (fadeTargets.length) {
            this.tweens.add({
              targets: fadeTargets,
              alpha: 0,
              duration: 210,
              ease: "Quad.easeIn",
              onComplete: () => {
                close();
                onDone?.();
              },
            });
          } else {
            close();
            onDone?.();
          }
        });
      },
    };
    this._quizController = controller;

    this._quizObjs.push({
      destroy: () => {
        try { timerEvent?.destroy?.(); } catch {}
        try { pendingTimeout?.remove?.(false); } catch {}
        try { revealCloseTimer?.remove?.(false); } catch {}
      },
    });
  },

  _revealQuizResult(opts = {}) {
    if (this._quizController?.reveal) {
      this._quizController.reveal(opts);
      return true;
    }
    opts?.onDone?.();
    return false;
  },

  _closeQuizPanel({ skipApplyTurn = false } = {}) {
    if (this._quizOpenDelayTimer) {
      try { this._quizOpenDelayTimer.remove(false); } catch {}
      this._quizOpenDelayTimer = null;
    }
    const wasOpen = Boolean(this._quizPanelOpen);
    this._quizPanelOpen = false;
    this._quizController = null;
    if (this._quizObjs) {
      this._quizObjs.forEach(o => {
        try {
          this.tweens?.killTweensOf?.(o);
          o?.destroy();
        } catch (e) {}
      });
      this._quizObjs = [];
    }
    if (wasOpen && !skipApplyTurn && typeof this._applyTurnState === "function") {
      this._applyTurnState();
    }
  },

  /**
   * Hiệu ứng nhân vật buồn khi bước vào Ô Thầy Giáo hoặc trả lời sai:
   * - Phát animation `hurt` của nhân vật rồi quay lại `idle`
   * - Đám mây u ám + 4 giọt mưa/lệ xanh rơi + nét buồn anime trên đầu nhân vật
   */
  _playCharacterSadEffect(userId) {
    const uid = Number(userId || 0);
    const myUid = Number(this._myUserId?.() || 0);
    const isMe = uid > 0 && uid === myUid;

    let sprite = null;
    let charName = this.characterName || "Dark_Oracle";
    let skin = this.mySkin || 1;

    if (isMe) {
      sprite = this.player;
    } else {
      const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === uid);
      if (gp) {
        sprite = this.otherPlayers?.[gp.socket_id] || null;
        charName = gp.character_name || sprite?.wingCharacter || "Dark_Oracle";
        skin = gp.skin_id || sprite?.wingSkin || 1;
      }
    }
    if (!sprite || !sprite.active) return;

    const S = this.minRatio || 1;
    const hurtKey = `board_${charName}_${skin}_hurt`;
    const idleKey = `board_${charName}_${skin}_idle`;
    if (this.anims.exists(hurtKey)) {
      sprite.play(hurtKey);
      sprite.once("animationcomplete", () => {
        if (sprite?.active && this.anims.exists(idleKey) && !this.isMoving) {
          sprite.play(idleKey);
        }
      });
    }

    // Nhịp rũ người nhẹ thể hiện sự thất vọng
    const baseSY = sprite.scaleY;
    this.tweens.add({
      targets: sprite,
      scaleY: baseSY * 0.93,
      duration: 240,
      yoyo: true,
      repeat: 1,
      ease: "Sine.easeInOut",
    });

    // Đám mây xám xanh + giọt lệ/mưa rơi + vạch buồn trên đầu nhân vật
    const headX = sprite.x;
    const headY = sprite.y - sprite.displayHeight * 0.78;
    const D = 165;
    const fxObjs = [];
    const track = (o) => { fxObjs.push(o); return o; };

    // 1) Đám mây u ám nhỏ phía trên đầu
    const cloud = track(this.add.graphics().setPosition(headX, headY - 10 * S).setDepth(D + 2).setAlpha(0));
    cloud.fillStyle(0x334155, 0.92);
    cloud.fillCircle(-12 * S, 2 * S, 9 * S);
    cloud.fillCircle(0, -3 * S, 12 * S);
    cloud.fillCircle(12 * S, 2 * S, 9 * S);
    cloud.fillRoundedRect(-17 * S, 0, 34 * S, 11 * S, 5 * S);
    cloud.fillStyle(0x64748b, 0.72);
    cloud.fillCircle(-5 * S, -5 * S, 6.5 * S);
    cloud.fillCircle(6 * S, -3 * S, 5.5 * S);

    // 2) 3 vạch dọc nét buồn anime cạnh đầu nhân vật
    const gloomLines = track(this.add.graphics().setPosition(headX + 22 * S, headY + 12 * S).setDepth(D + 1).setAlpha(0));
    gloomLines.lineStyle(2.2 * S, 0x38bdf8, 0.9);
    [-6, 0, 6].forEach((ox, idx) => {
      const len = (idx === 1 ? 16 : 12) * S;
      gloomLines.lineBetween(ox * S, 0, ox * S, len);
    });

    this.tweens.add({ targets: [cloud, gloomLines], alpha: 1, duration: 220, ease: "Quad.easeOut" });
    this.tweens.add({
      targets: cloud,
      y: headY - 14 * S,
      duration: 460,
      yoyo: true,
      repeat: 1,
      ease: "Sine.easeInOut",
    });

    // 3) 4 giọt mưa / giọt lệ xanh rơi xuống từ đám mây
    const dropOffsets = [-11, -3, 5, 12];
    dropOffsets.forEach((dx, i) => {
      const drop = track(this.add.graphics().setPosition(headX + dx * S, headY + 2 * S).setDepth(D + 1).setAlpha(0));
      drop.fillStyle(0x7dd3fc, 0.95);
      drop.fillCircle(0, 3 * S, 2.8 * S);
      drop.fillTriangle(-2.6 * S, 2.5 * S, 2.6 * S, 2.5 * S, 0, -4.5 * S);
      this.tweens.add({
        targets: drop,
        y: headY + 30 * S,
        alpha: { from: 0.95, to: 0 },
        delay: 120 + i * 150,
        duration: 540,
        repeat: 1,
        ease: "Quad.easeIn",
      });
    });

    this.time.delayedCall(1350, () => {
      this.tweens.add({
        targets: fxObjs.filter(o => o?.active),
        alpha: 0,
        duration: 240,
        onComplete: () => fxObjs.forEach(o => { try { o?.destroy(); } catch {} }),
      });
    });
  },

  /**
   * Thông báo hình phạt rõ ràng, dễ hiểu khi trả lời sai 2 lần liên tiếp ở Ô Thầy Giáo:
   * - Đẩy lùi về Ô Bắt Đầu
   * - KHÔNG được nhận tiền hỗ trợ
   */
  _showTeacherPenaltyNotice({ isMe = true, playerName = "Người chơi", timedOut = false } = {}) {
    if (this._teacherPenaltyTimer) {
      try { this._teacherPenaltyTimer.remove(false); } catch {}
      this._teacherPenaltyTimer = null;
    }
    if (this._teacherPenaltyObjs) {
      this._teacherPenaltyObjs.forEach(o => {
        try { this.tweens?.killTweensOf?.(o); o?.destroy(); } catch {}
      });
      this._teacherPenaltyObjs = null;
    }

    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const D = 3120;
    const objs = [];
    const panelNodes = [];
    const push = (o) => { objs.push(o); return o; };
    const pushPanel = (o) => { objs.push(o); panelNodes.push(o); return o; };
    this._teacherPenaltyObjs = objs;

    const PW = Math.round(Math.min(width * 0.64, 670 * S));
    const PH = Math.round(Math.min(height * 0.44, 286 * S));
    const PCX = Math.round(width / 2);
    const PCY = Math.round(Math.min(height - PH / 2 - 92 * S, height * 0.50));
    const LEFT = Math.round(PCX - PW / 2);
    const TOP = Math.round(PCY - PH / 2);
    const RAD = Math.round(22 * S);

    const dismiss = () => {
      if (this._teacherPenaltyTimer) {
        try { this._teacherPenaltyTimer.remove(false); } catch {}
        this._teacherPenaltyTimer = null;
      }
      if (!this._teacherPenaltyObjs) return;
      const toClose = this._teacherPenaltyObjs;
      this._teacherPenaltyObjs = null;
      this.tweens.add({
        targets: toClose.filter(o => o?.active),
        alpha: 0,
        duration: 190,
        ease: "Quad.easeIn",
        onComplete: () => toClose.forEach(o => {
          try { this.tweens?.killTweensOf?.(o); } catch {}
          try { o?.destroy(); } catch {}
        }),
      });
    };

    // Lớp nền tối dịu tách nổi thông báo khỏi mặt bàn tuyết sáng (bấm ra ngoài để đóng nhanh)
    const backdrop = push(
      this.add.rectangle(width / 2, height / 2, width, height, 0x040a16, 0.42)
        .setDepth(D - 1)
        .setAlpha(0)
        .setInteractive()
    );
    backdrop.on("pointerdown", dismiss);
    this.tweens.add({ targets: backdrop, alpha: 1, duration: 160, ease: "Quad.easeOut" });

    // Chặn click xuyên qua thân bảng
    push(
      this.add.zone(PCX, PCY, PW, PH)
        .setDepth(D - 0.2)
        .setInteractive()
    );

    // 1. Khung giấy kem vân vải lanh đồng bộ toàn game + nút X đỏ bóng
    drawCreamModalPanel(this, {
      left: LEFT,
      top: TOP,
      width: PW,
      height: PH,
      radius: RAD,
      depth: D,
      title: null,
      onClose: dismiss,
      push: pushPanel,
    });

    // 2. Thanh đếm ngược tự đóng gọn gàng nằm trên mép bảng (đồng bộ Mua Lại Tinh Cầu)
    const AUTO_MS = 4200;
    const TBAR_W = Math.round(PW * 0.66);
    const TBAR_H = Math.max(8, Math.round(10 * S));
    const TBAR_X = Math.round(PCX - TBAR_W / 2);
    const TBAR_Y = Math.round(TOP - TBAR_H - 10 * S);
    const tBarBg = pushPanel(this.add.graphics().setPosition(TBAR_X, TBAR_Y).setDepth(D + 2));
    tBarBg.fillStyle(0x1b0b10, 0.76);
    tBarBg.fillRoundedRect(0, 0, TBAR_W, TBAR_H, TBAR_H / 2);
    tBarBg.lineStyle(1.5 * S, 0x0a0406, 0.78);
    tBarBg.strokeRoundedRect(0, 0, TBAR_W, TBAR_H, TBAR_H / 2);

    const tBarFill = pushPanel(
      this.add.rectangle(TBAR_X + 2 * S, TBAR_Y + TBAR_H / 2, TBAR_W - 4 * S, Math.max(4, TBAR_H - 4 * S), 0xf43f5e, 1)
        .setOrigin(0, 0.5)
        .setDepth(D + 3)
    );

    // 3. Dải tiêu đề đỏ ruby 3D viền chỉ khâu ở đỉnh bảng
    const HDR_W = Math.round(Math.min(PW - 78 * S, 444 * S));
    const HDR_H = Math.round(52 * S);
    const HDR_Y = Math.round(TOP + 46 * S);
    const hdrSpec = buildPenaltyHeaderBannerTex(this, HDR_W, HDR_H);
    pushPanel(
      this.add.image(PCX, HDR_Y, hdrSpec.key)
        .setDisplaySize(hdrSpec.w, hdrSpec.h)
        .setDepth(D + 2)
    );
    pushPanel(
      this.add.text(PCX, HDR_Y, "THỬ THÁCH THẦY GIÁO THẤT BẠI", {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: `${Math.max(15, Math.round(22 * S))}px`,
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#5c0b10",
        strokeThickness: Math.max(3, Math.round(4 * S)),
        padding: { top: 8, bottom: 6, left: 6, right: 6 },
        resolution: 2,
      }).setOrigin(0.5).setDepth(D + 3)
    );

    // 4. BỐ CỤC 2 CỘT THOÁNG MẮT: Huy chương Thầy Giáo + dấu X 3D (trái) | Tiêu đề & 2 khay pill kem rõ ràng (phải)
    const bodyTop = TOP + 88 * S;
    const bodyBot = TOP + PH - 24 * S;
    const bodyCY = Math.round((bodyTop + bodyBot) / 2);

    // 4a. Huy chương tròn viền vàng bên trái chứa sprite Thầy Giáo + dấu X đỏ 3D
    const medDia = Math.round(132 * S);
    const medCX = Math.round(LEFT + 34 * S + medDia / 2);
    const medCY = bodyCY;
    const medSpec = buildTeacherPenaltyMedallionTex(this, medDia);
    pushPanel(
      this.add.image(medCX, medCY, medSpec.key)
        .setDisplaySize(medSpec.size, medSpec.size)
        .setDepth(D + 2)
    );

    const tCfg = this._npcConfig?.teacher;
    const customTKey = tCfg?.is_custom ? `Fantasy_Teacher_custom_${tCfg.version || 0}_idle_000` : null;
    const teacherKey = (customTKey && this.textures.exists(customTKey))
      ? customTKey
      : (this.textures.exists("Fantasy_Teacher_idle_000") ? "Fantasy_Teacher_idle_000" : null);
    if (teacherKey) {
      const tSrc = this.textures.get(teacherKey).getSourceImage();
      const maxTW = medDia * 0.78;
      const maxTH = medDia * 0.78;
      const sc = Math.min(maxTW / Math.max(1, tSrc?.width || 128), maxTH / Math.max(1, tSrc?.height || 128));
      pushPanel(
        this.add.image(medCX, medCY + 4 * S, teacherKey)
          .setDisplaySize(Math.round((tSrc?.width || 128) * sc), Math.round((tSrc?.height || 128) * sc))
          .setDepth(D + 3)
      );
    }

    const crossSpec = buildQuizVerdictIconTex(this, "cross", Math.round(36 * S));
    pushPanel(
      this.add.image(medCX + medDia * 0.36, medCY + medDia * 0.34, crossSpec.key)
        .setDisplaySize(crossSpec.size, crossSpec.size)
        .setDepth(D + 4)
    );

    // 4b. Cột phải: dòng lý do ngắn gọn + 2 khay pill kem lõm (HÌNH PHẠT | LƯU Ý)
    const rightX = Math.round(medCX + medDia / 2 + 22 * S);
    const rightW = Math.round(LEFT + PW - 30 * S - rightX);

    const reasonTitle = isMe
      ? (timedOut ? "Bạn đã hết giờ trả lời 2 lần liên tiếp!" : "Bạn đã trả lời sai 2 lần liên tiếp!")
      : `${playerName} trả lời sai 2 lần liên tiếp!`;
    const reasonTxt = pushPanel(
      this.add.text(rightX + 4 * S, Math.round(bodyTop + 24 * S), reasonTitle, {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: `${Math.max(15, Math.round(20.5 * S))}px`,
        color: "#b91c1c",
        fontStyle: "bold",
        resolution: 2,
      }).setOrigin(0, 0.5).setDepth(D + 3)
    );
    if (reasonTxt.width > rightW - 8 * S) {
      reasonTxt.setScale((rightW - 8 * S) / Math.max(1, reasonTxt.width));
    }

    const rowH = Math.round(44 * S);
    const rowGap = Math.round(12 * S);
    const row1CY = Math.round(bodyTop + 70 * S);
    const row2CY = row1CY + rowH + rowGap;
    const rowPillSpec = buildPenaltyRowPillTex(this, rightW, rowH);

    const drawPenaltyRow = (ry, tagText, tagFill, tagBorder, descText, descColor) => {
      pushPanel(
        this.add.image(rightX + rightW / 2, ry, rowPillSpec.key)
          .setDisplaySize(rowPillSpec.w, rowPillSpec.h)
          .setDepth(D + 2)
      );

      // Nhãn pill nhỏ sắc nét đầu dòng ("HÌNH PHẠT" / "LƯU Ý")
      const tagW = Math.round(92 * S);
      const tagH = Math.round(26 * S);
      const tagX = rightX + 10 * S;
      const tg = pushPanel(this.add.graphics().setDepth(D + 3));
      tg.fillStyle(tagFill, 1);
      tg.fillRoundedRect(tagX, ry - tagH / 2, tagW, tagH, 8 * S);
      tg.lineStyle(1.4 * S, tagBorder, 1);
      tg.strokeRoundedRect(tagX, ry - tagH / 2, tagW, tagH, 8 * S);
      pushPanel(
        this.add.text(tagX + tagW / 2, ry, tagText, {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: `${Math.max(10.5, Math.round(12.5 * S))}px`,
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#4a0a0a",
          strokeThickness: Math.max(2, Math.round(2.5 * S)),
          resolution: 2,
        }).setOrigin(0.5).setDepth(D + 4)
      );

      const descX = tagX + tagW + 12 * S;
      const descMaxW = Math.max(120 * S, (rightX + rightW - 14 * S) - descX);
      const descTxt = pushPanel(
        this.add.text(descX, ry, descText, {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: `${Math.max(13, Math.round(16.5 * S))}px`,
          color: descColor,
          fontStyle: "bold",
          resolution: 2,
        }).setOrigin(0, 0.5).setDepth(D + 3)
      );
      if (descTxt.width > descMaxW) {
        descTxt.setScale(descMaxW / Math.max(1, descTxt.width));
      }
    };

    const penaltyText = isMe
      ? "Bị đẩy lùi ngay về Ô Bắt Đầu"
      : `${playerName} bị đẩy lùi về Ô Bắt Đầu`;
    drawPenaltyRow(row1CY, "HÌNH PHẠT", 0xdc2626, 0x991b1b, penaltyText, "#432206");
    drawPenaltyRow(row2CY, "LƯU Ý", 0xd97706, 0x92400e, "Không nhận tiền hỗ trợ khi về Ô Bắt Đầu", "#9a3412");

    // Hiệu ứng bật lên mượt mắt
    const rise = Math.round(22 * S);
    panelNodes.forEach(o => {
      if (o && typeof o.setAlpha === "function" && o.y !== undefined) {
        const targetY = o.y;
        const targetA = o.alpha ?? 1;
        o.setAlpha(0);
        o.y = targetY + rise;
        this.tweens.add({
          targets: o,
          alpha: targetA,
          y: targetY,
          duration: 240,
          ease: "Back.easeOut",
        });
      }
    });

    this.tweens.add({
      targets: tBarFill,
      scaleX: 0,
      duration: AUTO_MS,
      ease: "Linear",
    });
    this._teacherPenaltyTimer = this.time.delayedCall(AUTO_MS, dismiss);
  },

  _getMysteryCubeTexture(size) {
    const s = Math.max(36, Math.round(size));
    const key = `board_mystery_cube_v1_${s}`;
    if (this.textures.exists(key)) return key;

    const pad = 12;
    const cw = s + pad * 2;
    const tex = this.textures.createCanvas(key, cw * 2, cw * 2);
    const ctx = tex.getContext();
    ctx.scale(2, 2);

    const x = pad;
    const y = pad;
    const r = Math.max(8, s * 0.22);

    ctx.save();
    ctx.shadowColor = "rgba(251, 146, 60, 0.85)";
    ctx.shadowBlur = 12;
    const grad = ctx.createLinearGradient(x, y, x + s, y + s);
    grad.addColorStop(0, "#fbbf24");
    grad.addColorStop(0.45, "#ef4444");
    grad.addColorStop(1, "#991b1b");
    ctx.beginPath();
    ctx.roundRect(x, y, s, s, r);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#fef08a";
    ctx.beginPath();
    ctx.roundRect(x, y, s, s, r);
    ctx.stroke();

    // Ánh bóng trên mặt hộp
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, s - 4, s * 0.44, [r - 2, r - 2, 4, 4]);
    ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
    ctx.fill();
    ctx.restore();

    // Dấu ? vàng nổi bật ở giữa
    ctx.font = `700 ${Math.round(s * 0.64)}px Signika, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = Math.max(3, s * 0.08);
    ctx.strokeStyle = "#450a0a";
    ctx.strokeText("?", x + s / 2, y + s / 2 + 2);
    ctx.fillStyle = "#fef08a";
    ctx.fillText("?", x + s / 2, y + s / 2 + 2);

    tex.refresh();
    return key;
  },

  _getChanceCardShellTexture(w, h, accent = "blue") {
    const cw = Math.max(180, Math.round(w));
    const ch = Math.max(200, Math.round(h));
    const key = `board_chance_card_v1_${cw}x${ch}_${accent}`;
    if (this.textures.exists(key)) return key;

    const pad = 18;
    const tw = cw + pad * 2;
    const th = ch + pad * 2;
    const tex = this.textures.createCanvas(key, tw * 2, th * 2);
    const ctx = tex.getContext();
    ctx.scale(2, 2);

    const x = pad;
    const y = pad;
    const r = Math.round(cw * 0.065);
    const headerH = Math.round(ch * 0.205);

    const headerColors = {
      blue:   ["#38bdf8", "#0284c7"],
      gold:   ["#fbbf24", "#d97706"],
      red:    ["#f87171", "#dc2626"],
      purple: ["#c084fc", "#7c3aed"],
      green:  ["#4ade80", "#16a34a"],
    }[accent] || ["#38bdf8", "#0284c7"];

    // Thân thẻ trắng kem sạch đẹp có bóng đổ sâu & hào quang nhẹ
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.48)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, r);
    const bodyGrad = ctx.createLinearGradient(x, y, x, y + ch);
    bodyGrad.addColorStop(0, "#ffffff");
    bodyGrad.addColorStop(1, "#f4f8fc");
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.restore();

    // Dải tiêu đề màu bóng ở trên cùng (giống hệt "Thưởng tiền" trong video mẫu)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, r);
    ctx.clip();

    const hGrad = ctx.createLinearGradient(x, y, x, y + headerH);
    hGrad.addColorStop(0, headerColors[0]);
    hGrad.addColorStop(1, headerColors[1]);
    ctx.fillStyle = hGrad;
    ctx.fillRect(x, y, cw, headerH);

    // Ánh bóng dịu nửa trên tiêu đề
    const gloss = ctx.createLinearGradient(x, y, x, y + headerH * 0.48);
    gloss.addColorStop(0, "rgba(255, 255, 255, 0.32)");
    gloss.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gloss;
    ctx.fillRect(x, y, cw, headerH * 0.48);

    // Quầng sáng dịu chính giữa phía sau icon
    const cx = x + cw / 2;
    const cy = y + headerH + (ch - headerH) * 0.40;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, cw * 0.38);
    glow.addColorStop(0, "rgba(253, 224, 71, 0.28)");
    glow.addColorStop(0.6, "rgba(56, 189, 248, 0.08)");
    glow.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x, y + headerH, cw, ch - headerH);

    // Hộp nền xám xanh dịu phía dưới cho dòng mô tả
    const capPad = Math.round(cw * 0.06);
    const capH = Math.round(ch * 0.195);
    const capY = y + ch - capH - Math.round(ch * 0.055);
    ctx.beginPath();
    ctx.roundRect(x + capPad, capY, cw - capPad * 2, capH, 10);
    ctx.fillStyle = "#e8eff7";
    ctx.fill();
    ctx.restore();

    // Viền trắng sáng nhẹ ôm ngoài thẻ
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, r);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.stroke();

    tex.refresh();
    return key;
  },

  _showSkillPanel({ title, text, icon, iconFrame, accent = "blue", onComplete = null }) {
    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const D = 250;

    // Ghi nhật ký góc trái gọn sạch
    this._pushMiniEventLog?.(title, text);

    // Dọn animation cũ nếu có (và hoàn tất callback cũ để không treo lượt)
    if (this._skillPendingComplete) {
      const prevCb = this._skillPendingComplete;
      this._skillPendingComplete = null;
      try { prevCb(); } catch {}
    }
    if (this._skillHideTimer) {
      try { this._skillHideTimer.remove(false); } catch {}
      this._skillHideTimer = null;
    }
    if (this._skillObjs) {
      this._skillObjs.forEach(o => { try { this.tweens.killTweensOf(o); o?.destroy(); } catch {} });
    }
    this._skillObjs = [];
    this._skillPendingComplete = typeof onComplete === "function" ? onComplete : null;

    const objs = [];
    const push = (o) => { objs.push(o); this._skillObjs.push(o); return o; };

    // Tọa độ xuất phát tại ô Kỹ năng (ô 9)
    const skillCell = this.boardPath?.[this.mapLayout.chest];
    const ox = skillCell ? skillCell.x * width : width * 0.5;
    const oy = skillCell ? skillCell.y * height : height * 0.45;
    const cx = width / 2;
    const cy = height / 2 - 12 * S;

    // ── PHA 1: Làm tối nền nhẹ + Hộp bí ẩn (?) nảy sáng ngay trên ô Kỹ năng ──
    const dim = push(this.add.rectangle(width / 2, height / 2, width, height, 0x050b16, 0.46)
      .setDepth(D).setAlpha(0));
    this.tweens.add({ targets: dim, alpha: 1, duration: 200, ease: "Quad.easeOut" });

    const cubeSize = Math.round(58 * S);
    const cubeKey = this._getMysteryCubeTexture(cubeSize);
    const cubeHalo = push(this.add.circle(ox, oy - 16 * S, cubeSize * 0.85, 0xfbbf24, 0.65)
      .setDepth(D + 1).setBlendMode(Phaser.BlendModes.ADD).setScale(0.25));
    const cube = push(this.add.image(ox, oy - 16 * S, cubeKey)
      .setOrigin(0.5).setDepth(D + 2).setScale(0.15));
    const cubeFullSX = cube.scaleX / 0.15;
    const cubeFullSY = cube.scaleY / 0.15;
    cube.setDisplaySize(cubeSize + 24, cubeSize + 24);
    const cubeTargetSX = cube.scaleX;
    const cubeTargetSY = cube.scaleY;
    cube.setScale(cubeTargetSX * 0.2, cubeTargetSY * 0.2);

    this.tweens.add({
      targets: cubeHalo,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0.9,
      duration: 260,
      ease: "Back.easeOut",
    });
    this.tweens.add({
      targets: cube,
      scaleX: cubeTargetSX * 1.15,
      scaleY: cubeTargetSY * 1.15,
      angle: 12,
      duration: 240,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!cube.active) return;
        // Bắn hạt sao vàng từ hộp bí ẩn
        for (let k = 0; k < 8; k++) {
          const ang = (Math.PI * 2 * k) / 8;
          const sp = push(this.add.circle(ox, oy - 16 * S, 4 * S, k % 2 === 0 ? 0xfef08a : 0xfb923c, 0.95)
            .setDepth(D + 3).setBlendMode(Phaser.BlendModes.ADD));
          this.tweens.add({
            targets: sp,
            x: ox + Math.cos(ang) * 56 * S,
            y: oy - 16 * S + Math.sin(ang) * 44 * S,
            alpha: 0,
            scaleX: 0.2,
            scaleY: 0.2,
            duration: 380,
            ease: "Cubic.easeOut",
            onComplete: () => { try { sp.destroy(); } catch {} },
          });
        }

        // ── PHA 2: Thẻ trắng phát sáng xoay phóng từ ô Kỹ năng ra giữa màn hình ──
        const cardW = Math.round(284 * S);
        const cardH = Math.round(320 * S);
        const flashCard = push(this.add.rectangle(ox, oy - 16 * S, cardW, cardH, 0xfffef0, 0.98)
          .setStrokeStyle(3 * S, 0xfde047, 1)
          .setDepth(D + 4)
          .setScale(0.16)
          .setAngle(-28));

        this.tweens.add({ targets: [cube, cubeHalo], alpha: 0, scaleX: 0.1, scaleY: 0.1, duration: 160 });

        this.tweens.add({
          targets: flashCard,
          x: cx,
          y: cy,
          scaleX: 1.05,
          scaleY: 1.05,
          angle: 0,
          duration: 330,
          ease: "Cubic.easeOut",
          onComplete: () => {
            if (!flashCard.active) return;

            // ── PHA 3: Lật mở Thẻ Sự Kiện sắc nét ngay chính giữa màn hình ──
            const cardContainer = push(this.add.container(cx, cy).setDepth(D + 5));
            const shellKey = this._getChanceCardShellTexture(cardW, cardH, accent);
            const shellImg = this.add.image(0, 0, shellKey)
              .setOrigin(0.5)
              .setDisplaySize(cardW + 36, cardH + 36);
            cardContainer.add(shellImg);

            // Tiêu đề trên dải màu xanh/vàng/đỏ
            const headerH = Math.round(cardH * 0.205);
            const titleTxt = this.add.text(0, -cardH / 2 + headerH / 2, title || "Sự kiện", {
              fontFamily: "Signika",
              fontSize: Math.max(18, Math.round(26 * S)) + "px",
              fontStyle: "bold",
              color: "#ffffff",
              stroke: "rgba(0, 0, 0, 0.35)",
              strokeThickness: Math.max(2, Math.round(2.5 * S)),
              shadow: { offsetX: 0, offsetY: 1.5, color: "rgba(0, 0, 0, 0.45)", blur: 3, fill: true },
            }).setOrigin(0.5);
            if (titleTxt.width > cardW - 24 * S) {
              titleTxt.setScale((cardW - 24 * S) / titleTxt.width);
            }
            cardContainer.add(titleTxt);

            // Biểu tượng lớn chính giữa thẻ
            const iconY = -cardH / 2 + headerH + (cardH - headerH) * 0.39;
            const iconBox = Math.round(108 * S);
            let centerIcon = null;
            if (iconFrame && this.textures.exists("board_game_icons") && this.textures.get("board_game_icons").has(iconFrame)) {
              centerIcon = this.add.image(0, iconY, "board_game_icons", iconFrame).setOrigin(0.5);
            } else if (icon && this.textures.exists(icon)) {
              centerIcon = this.add.image(0, iconY, icon).setOrigin(0.5);
            } else if (this.textures.exists("coin")) {
              centerIcon = this.add.image(0, iconY, "coin").setOrigin(0.5);
            }
            if (centerIcon) {
              const sc = Math.min(iconBox / Math.max(1, centerIcon.width), iconBox / Math.max(1, centerIcon.height));
              centerIcon.setScale(sc);
              cardContainer.add(centerIcon);
            }

            // Nội dung mô tả trong hộp xám dịu phía dưới thẻ
            const capH = Math.round(cardH * 0.195);
            const capY = cardH / 2 - capH / 2 - Math.round(cardH * 0.055);
            const bodyTxt = this.add.text(0, capY, text || "", {
              fontFamily: "Signika",
              fontSize: Math.max(14, Math.round(17.5 * S)) + "px",
              fontStyle: "bold",
              color: "#1e293b",
              align: "center",
              wordWrap: { width: cardW - Math.round(44 * S) },
            }).setOrigin(0.5);
            if (bodyTxt.height > capH - 8 * S) {
              bodyTxt.setScale((capH - 8 * S) / bodyTxt.height);
            }
            cardContainer.add(bodyTxt);

            // Chớp sáng trắng-vàng tan ra để lộ thẻ
            flashCard.setDepth(D + 6);
            this.tweens.add({
              targets: flashCard,
              alpha: 0,
              scaleX: 1.18,
              scaleY: 1.18,
              duration: 240,
              ease: "Quad.easeOut",
              onComplete: () => { try { flashCard.destroy(); } catch {} },
            });

            // Nhịp nảy nhẹ khi thẻ lộ diện
            cardContainer.setScale(1.06);
            this.tweens.add({
              targets: cardContainer,
              scaleX: 1,
              scaleY: 1,
              duration: 200,
              ease: "Sine.easeOut",
            });

            // ── PHA 4: Giữ 1.45s để người chơi đọc rõ → Thu thẻ & thực hiện hiệu ứng ──
            this._skillHideTimer = this.time.delayedCall(1450, () => {
              this._skillHideTimer = null;
              this.tweens.add({
                targets: cardContainer,
                scaleX: 0.2,
                scaleY: 0.2,
                angle: 14,
                alpha: 0,
                duration: 230,
                ease: "Back.easeIn",
              });
              this.tweens.add({
                targets: dim,
                alpha: 0,
                duration: 230,
                ease: "Quad.easeIn",
                onComplete: () => {
                  objs.forEach(o => { try { o?.destroy(); } catch {} });
                  if (this._skillObjs === objs) this._skillObjs = [];
                  const cb = this._skillPendingComplete;
                  this._skillPendingComplete = null;
                  if (typeof cb === "function") cb();
                },
              });
            });
          },
        });
      },
    });
  },

  _closeBuildPanel() {
    if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }
    if (this._buildPanelObjs) {
      this._buildPanelObjs.forEach(o => {
        try { this.tweens.killTweensOf(o); } catch (e) {}
        try { o?.destroy(); } catch (e) {}
      });
      this._buildPanelObjs = [];
    }
    this._stopDarkMapEffect?.();
  },

  drawDashedBorder(g, x, y, w, h, radius, color = 0xc8a060, lineWidth = 2) {
  const dash = 10;
  const gap  = 6;

  g.lineStyle(lineWidth, color, 1);

  const drawDashedLine = (x1, y1, x2, y2) => {
    const len = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    const dx = (x2 - x1) / len;
    const dy = (y2 - y1) / len;
    let dist = 0;
    while (dist < len) {
      const sx = x1 + dx * dist;
      const sy = y1 + dy * dist;
      const ex = x1 + dx * Math.min(dist + dash, len);
      const ey = y1 + dy * Math.min(dist + dash, len);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(ex, ey);
      g.strokePath();
      dist += dash + gap;
    }
  };

  // 4 cạnh thẳng
  drawDashedLine(x + radius, y, x + w - radius, y);
  drawDashedLine(x + w, y + radius, x + w, y + h - radius);
  drawDashedLine(x + w - radius, y + h, x + radius, y + h);
  drawDashedLine(x, y + h - radius, x, y + radius);
},

  createStyledPanel(x, y, w, h, radius) {
    const g = this.add.graphics().setDepth(2);
    const left = x - w / 2;
    const top  = y - h / 2;

    g.fillStyle(0x000000, 0.22);
    g.fillRoundedRect(left + 5, top + 7, w, h, radius);

    g.fillStyle(0xfff0d0, 1);
    g.fillRoundedRect(left, top, w, h, radius);

    g.fillStyle(0xffffff, 0.4);
    g.fillRoundedRect(left + 4, top + 4, w - 8, h * 0.18, radius);

    g.lineStyle(4, 0x8b5e1a, 1);
    g.strokeRoundedRect(left, top, w, h, radius);

    const inset = 10;
    const r2 = radius - 4;
    this.drawDashedBorder(
      g,
      left + inset, top + inset,
      w - inset * 2, h - inset * 2,
      r2, 0xc8a060, 2
    );

    return g;
  },

  _showBuyoutPanel(data) {
    const { width, height } = this.scale;
    const S = this.minRatio;
    const D = 3050;

    this._closeCellInfoModal?.();
    if (this._buildPanelObjs) {
      this._buildPanelObjs.forEach(o => {
        try { this.tweens.killTweensOf(o); } catch (e) {}
        try { o?.destroy(); } catch (e) {}
      });
    }
    this._buildPanelObjs = [];
    if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }

    this._startDarkMapEffect?.();

    const panelNodes = [];
    const push = (o) => { this._buildPanelObjs.push(o); return o; };
    const pushPanel = (o) => { this._buildPanelObjs.push(o); panelNodes.push(o); return o; };

    const myPlayer    = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(this._myUserId?.()));
    const playerCash  = Number(data.player_cash ?? myPlayer?.cash ?? 0);
    const buyoutCost  = Number(data.build_cost || 0);
    const canAfford   = data.can_afford !== false && playerCash >= buyoutCost;
    const buyoutLv    = Math.max(1, Number(data.current_level || data.target_level || 1));

    // Ưu tiên hiển thị màu Tinh Cầu hiện tại của chủ cũ trên ô (đúng ảnh mẫu)
    const displayHex  = this._planetColorToHex(data.owner_planet_color || data.planet_color);
    const buyoutOrbKey = this._hexToOrbKey(displayHex, buyoutLv >= 2 ? 2 : 1);

    // ── Kích thước khung kem vuông đứng gọn gàng chuẩn ảnh mẫu ────────
    const PW   = Math.min(width * 0.44, 592 * S);
    const PH   = Math.min(height * 0.64, 588 * S);
    const PCX  = width / 2;
    const PCY  = Math.min(height - PH / 2 - 96 * S, height * 0.505);
    const LEFT = PCX - PW / 2;
    const TOP  = PCY - PH / 2;
    const RAD  = Math.round(28 * S);

    // ── Overlay tối mờ toàn bàn cờ + chặn click xuyên xuống bàn ───────
    const overlay = push(
      this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.42)
        .setDepth(D)
        .setInteractive()
    );
    overlay.setAlpha(0);
    this.tweens.add({ targets: overlay, alpha: 0.42, duration: 160, ease: "Quad.easeOut" });

    let decided = false;
    const sendDecline = () => {
      if (decided) return;
      decided = true;
      if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }
      this.socket.emit("game:build_response", {
        room_id: this.gameRoomId,
        cell_index: data.cell_index,
        accept: false,
        turn_number: this.currentTurnNumber,
      });
      this._closeBuildPanel();
    };

    const sendAccept = () => {
      if (decided) return;
      if (!canAfford) {
        this._showToast("❌ Không đủ tiền mặt!", "#ff5555", 1600);
        return;
      }
      decided = true;
      if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }
      this.socket.emit("game:build_response", {
        room_id: this.gameRoomId,
        cell_index: data.cell_index,
        accept: true,
        level: buyoutLv,
        turn_number: this.currentTurnNumber,
      });
      this._closeBuildPanel();
    };

    // ── Khung Panel giấy kem vàng + vân lanh + viền trắng + nét đứt (không nút X góc) ──
    drawCreamBoxPanel(this, {
      left: LEFT,
      top: TOP,
      width: PW,
      height: PH,
      radius: RAD,
      depth: D + 1,
      push: pushPanel,
    });

    // ── Thanh đếm ngược xanh lá mượt nằm ngay phía trên khung ─────────
    const TBAR_W = Math.round(PW * 0.78);
    const TBAR_H = Math.max(10, Math.round(14 * S));
    const TBAR_X = Math.round(PCX - TBAR_W / 2);
    const TBAR_Y = Math.round(TOP - TBAR_H - 12 * S);

    const timerBg = pushPanel(this.add.graphics().setPosition(TBAR_X, TBAR_Y).setDepth(D + 3));
    timerBg.fillStyle(0x162110, 0.80);
    timerBg.fillRoundedRect(0, 0, TBAR_W, TBAR_H, TBAR_H / 2);
    timerBg.lineStyle(2 * S, 0x0b1207, 0.82);
    timerBg.strokeRoundedRect(0, 0, TBAR_W, TBAR_H, TBAR_H / 2);

    const timerFill = pushPanel(this.add.graphics().setPosition(TBAR_X, TBAR_Y).setDepth(D + 4));
    const drawTimerBar = (frac) => {
      timerFill.clear();
      const clamped = Math.max(0, Math.min(1, frac));
      if (clamped <= 0.005) return;
      const padBar = 2 * S;
      const innerH = Math.max(4, TBAR_H - padBar * 2);
      const innerW = Math.max(innerH, (TBAR_W - padBar * 2) * clamped);
      const baseCol = clamped > 0.42 ? 0x89df1c : clamped > 0.20 ? 0xfacc15 : 0xef4444;
      const hiCol   = clamped > 0.42 ? 0xd9ff7a : clamped > 0.20 ? 0xfef08a : 0xfca5a5;
      timerFill.fillStyle(baseCol, 1);
      timerFill.fillRoundedRect(padBar, padBar, innerW, innerH, innerH / 2);
      timerFill.fillStyle(hiCol, 0.52);
      timerFill.fillRoundedRect(padBar + 3 * S, padBar + 1, Math.max(0, innerW - 6 * S), innerH * 0.40, innerH / 3);
    };

    const totalMs = data.deadline_at
      ? Math.max(1500, Number(data.deadline_at) - Date.now())
      : Math.max(3000, Number(data.time_limit || 15) * 1000);
    const startMs = Date.now();
    drawTimerBar(1);

    this._buildTimer = this.time.addEvent({
      delay: 60,
      loop: true,
      callback: () => {
        if (decided) return;
        const remain = Math.max(0, totalMs - (Date.now() - startMs));
        drawTimerBar(remain / totalMs);
        if (remain <= 0) sendDecline();
      },
    });

    // ── Thanh tiêu đề vàng cam viền chỉ khâu: "MUA LẠI TINH CẦU" ────
    const HDR_W  = Math.round(PW - 58 * S);
    const HDR_H  = Math.round(74 * S);
    const HDR_CY = Math.round(TOP + 30 * S + HDR_H / 2);
    const hdrTex = buildBuyoutHeaderBannerTex(this, HDR_W, HDR_H);
    pushPanel(
      this.add.image(PCX, HDR_CY, hdrTex.key)
        .setDisplaySize(hdrTex.w, hdrTex.h)
        .setDepth(D + 3)
    );
    pushPanel(
      this.add.text(PCX, HDR_CY, "MUA LẠI TINH CẦU", {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: Math.floor(32 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#a24700",
        strokeThickness: Math.max(3, Math.round(4.2 * S)),
        shadow: { offsetX: 0, offsetY: 2, color: "rgba(110, 40, 0, 0.45)", blur: 2, fill: true },
        padding: { top: 8, bottom: 8, left: 6, right: 6 },
        resolution: 2,
      }).setOrigin(0.5).setDepth(D + 4)
    );

    // ── Thẻ Tinh Cầu màu xanh dương + nắp xanh lá chính giữa ─────────
    const BTN_GAP = Math.round(22 * S);
    const BTN_W   = Math.round((PW - 64 * S - BTN_GAP) / 2);
    const BTN_H   = Math.round(74 * S);
    const CARD_W  = Math.round(Math.min(PW * 0.50, 294 * S));
    const CARD_TOP = Math.round(TOP + 30 * S + HDR_H + 22 * S);
    const CARD_H  = Math.max(Math.round(210 * S), Math.round(PH - 30 * S - HDR_H - 22 * S - 24 * S - BTN_H - 32 * S));
    const CHDR_H  = Math.round(52 * S);
    const CARD_CY = Math.round(CARD_TOP + CARD_H / 2);
    const CARD_L  = Math.round(PCX - CARD_W / 2);
    const CARD_R  = CARD_L + CARD_W;

    const cardTex = buildBuyoutPlanetCardTex(this, CARD_W, CARD_H, CHDR_H, !canAfford);
    const cardImg = pushPanel(
      this.add.image(PCX, CARD_CY, cardTex.key)
        .setDisplaySize(cardTex.w, cardTex.h)
        .setDepth(D + 3)
    );
    const cardBaseSX = cardImg.scaleX;
    const cardBaseSY = cardImg.scaleY;

    // Dòng "Tinh cầu cấp X" trên nắp xanh lá
    pushPanel(
      this.add.text(PCX, CARD_TOP + CHDR_H / 2, `Tinh cầu cấp ${buyoutLv}`, {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: Math.floor(26 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#2b5206",
        strokeThickness: Math.max(3, Math.round(4 * S)),
        padding: { top: 6, bottom: 6, left: 4, right: 4 },
        resolution: 2,
      }).setOrigin(0.5).setDepth(D + 5)
    );

    // Quả Tinh Cầu sắc nét giữa thân thẻ xanh dương
    const PRICE_ROW_H = 58 * S;
    const orbAreaTop  = CARD_TOP + CHDR_H;
    const orbAreaH    = CARD_H - CHDR_H - PRICE_ROW_H;
    const orbBaseY    = Math.round(orbAreaTop + orbAreaH * 0.52);

    const orbTexSrc = this.textures.exists(buyoutOrbKey)
      ? this.textures.get(buyoutOrbKey).getSourceImage()
      : null;
    const srcW = orbTexSrc?.width || 128;
    const srcH = orbTexSrc?.height || 128;
    const maxOrbW = buyoutLv >= 2 ? CARD_W * 0.80 : CARD_W * 0.56;
    const maxOrbH = orbAreaH * 0.78;
    const orbScale = Math.min(maxOrbW / srcW, maxOrbH / srcH);
    const orbDispW = Math.round(srcW * orbScale);
    const orbDispH = Math.round(srcH * orbScale);

    // Vòng bóng sáng mịn sau quả cầu giúp tách nền sắc nét giống ảnh mẫu
    const orbShadow = pushPanel(
      this.add.ellipse(PCX, orbBaseY + orbDispH * 0.44, orbDispW * 0.62, Math.max(10 * S, orbDispH * 0.14), 0x06366b, 0.30)
        .setDepth(D + 4)
    );
    const orbImg = pushPanel(
      this.add.image(PCX, orbBaseY, buyoutOrbKey)
        .setDisplaySize(orbDispW, orbDispH)
        .setDepth(D + 5)
    );
    if (!canAfford) {
      orbImg.setTint(0x9ca3af).setAlpha(0.86);
    }

    // Hàng giá mua lại (trái: số vàng rực viền nâu đậm, phải: icon đồng tiền Ecoin)
    const priceY   = Math.round(CARD_TOP + CARD_H - 31 * S);
    const hasCoin  = this.textures.exists("coin");
    const coinSz   = Math.round(44 * S);
    const coinX    = Math.round(CARD_R - 14 * S - coinSz / 2);

    if (hasCoin) {
      pushPanel(
        this.add.image(coinX, priceY, "coin")
          .setDisplaySize(coinSz, coinSz)
          .setDepth(D + 5)
      );
    }

    const priceLeftX = CARD_L + 16 * S;
    const maxPriceW  = Math.max(90 * S, (hasCoin ? (coinX - coinSz / 2 - 10 * S) : (CARD_R - 16 * S)) - priceLeftX);
    const priceTxt = pushPanel(
      this.add.text(priceLeftX, priceY, buyoutCost.toLocaleString("en-US"), {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: Math.floor(31 * S) + "px",
        color: canAfford ? "#ffe438" : "#fca5a5",
        fontStyle: "bold",
        stroke: "#3c1c00",
        strokeThickness: Math.max(3.5, Math.round(5 * S)),
        shadow: { offsetX: 0, offsetY: 2, color: "rgba(32, 12, 0, 0.45)", blur: 2, fill: true },
        resolution: 2,
      }).setOrigin(0, 0.5).setDepth(D + 5)
    );
    if (priceTxt.width > maxPriceW) {
      priceTxt.setScale(maxPriceW / Math.max(1, priceTxt.width));
    }

    // Click nhanh vào thẻ Tinh Cầu cũng kích hoạt Mua ngay
    const cardZone = pushPanel(
      this.add.zone(PCX, CARD_CY, CARD_W, CARD_H)
        .setDepth(D + 7)
        .setInteractive({ useHandCursor: canAfford })
    );
    cardZone.on("pointerover", () => {
      if (!canAfford || !cardImg.active) return;
      cardImg.setScale(cardBaseSX * 1.015, cardBaseSY * 1.015);
    });
    cardZone.on("pointerout", () => {
      if (!cardImg.active) return;
      cardImg.setScale(cardBaseSX, cardBaseSY);
    });
    cardZone.on("pointerup", () => sendAccept());

    // ── Hai nút Jelly 3D bóng ở đáy: "Mua ngay" (xanh lá) & "Hủy" (cam vàng) ──
    const BTN_Y   = Math.round(CARD_TOP + CARD_H + 24 * S + BTN_H / 2);
    const buyBtnX = Math.round(PCX - BTN_GAP / 2 - BTN_W / 2);
    const canBtnX = Math.round(PCX + BTN_GAP / 2 + BTN_W / 2);

    const makeJellyActionBtn = ({ bx, label, variant, disabled = false, onClick }) => {
      const baseTex  = buildBuyoutJellyBtnTex(this, BTN_W, BTN_H, disabled ? "gray" : variant, false);
      const hoverTex = disabled ? baseTex : buildBuyoutJellyBtnTex(this, BTN_W, BTN_H, variant, true);

      const bImg = pushPanel(
        this.add.image(bx, BTN_Y, baseTex.key)
          .setDisplaySize(baseTex.w, baseTex.h)
          .setDepth(D + 5)
          .setAlpha(disabled ? 0.8 : 1)
      );
      const baseSX = bImg.scaleX;
      const baseSY = bImg.scaleY;

      const strokeCol = disabled ? "#374151" : (variant === "green" ? "#286e04" : "#ad4d00");
      const bTxt = pushPanel(
        this.add.text(bx, BTN_Y - 1 * S, label, {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: Math.floor(32 * S) + "px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: strokeCol,
          strokeThickness: Math.max(3, Math.round(4 * S)),
          shadow: { offsetX: 0, offsetY: 2, color: "rgba(0, 0, 0, 0.28)", blur: 2, fill: true },
          padding: { top: 6, bottom: 6, left: 6, right: 6 },
          resolution: 2,
        }).setOrigin(0.5).setDepth(D + 6)
      );

      const zone = pushPanel(
        this.add.zone(bx, BTN_Y, BTN_W, BTN_H)
          .setDepth(D + 8)
          .setInteractive({ useHandCursor: !disabled })
      );

      zone.on("pointerover", () => {
        if (disabled || decided || !bImg.active) return;
        bImg.setTexture(hoverTex.key);
        this.tweens.add({ targets: bImg, y: BTN_Y - 2 * S, duration: 85, ease: "Sine.easeOut" });
        this.tweens.add({ targets: bTxt, y: BTN_Y - 3 * S, duration: 85, ease: "Sine.easeOut" });
      });
      zone.on("pointerout", () => {
        if (disabled || !bImg.active) return;
        bImg.setTexture(baseTex.key);
        this.tweens.add({ targets: bImg, y: BTN_Y, scaleX: baseSX, scaleY: baseSY, duration: 85, ease: "Sine.easeOut" });
        this.tweens.add({ targets: bTxt, y: BTN_Y - 1 * S, scaleX: 1, scaleY: 1, duration: 85, ease: "Sine.easeOut" });
      });
      zone.on("pointerdown", () => {
        if (decided || !bImg.active) return;
        if (disabled) {
          this.tweens.add({ targets: [bImg, bTxt], x: bx + 6 * S, duration: 45, yoyo: true, repeat: 2 });
          onClick();
          return;
        }
        this.tweens.add({
          targets: bImg,
          y: BTN_Y + 2 * S,
          scaleX: baseSX * 0.96,
          scaleY: baseSY * 0.96,
          duration: 55,
          yoyo: true,
          ease: "Sine.easeInOut",
        });
        this.tweens.add({
          targets: bTxt,
          y: BTN_Y + 1 * S,
          scaleX: 0.96,
          scaleY: 0.96,
          duration: 55,
          yoyo: true,
          ease: "Sine.easeInOut",
          onComplete: () => onClick(),
        });
      });
    };

    makeJellyActionBtn({
      bx: buyBtnX,
      label: "Mua ngay",
      variant: "green",
      disabled: !canAfford,
      onClick: sendAccept,
    });
    makeJellyActionBtn({
      bx: canBtnX,
      label: "Hủy",
      variant: "orange",
      disabled: false,
      onClick: sendDecline,
    });

    // ── Hiệu ứng bật lên nhẹ nhàng + Tinh Cầu lơ lửng dịu ────────────
    const shiftY = Math.round(24 * S);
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
          onComplete: o === orbImg ? () => {
            if (!orbImg?.active || !this._buildPanelObjs?.length) return;
            this.tweens.add({
              targets: orbImg,
              y: orbBaseY - 4.5 * S,
              duration: 1300,
              yoyo: true,
              repeat: -1,
              ease: "Sine.easeInOut",
            });
            if (orbShadow?.active) {
              this.tweens.add({
                targets: orbShadow,
                scaleX: 0.90,
                alpha: 0.20,
                duration: 1300,
                yoyo: true,
                repeat: -1,
                ease: "Sine.easeInOut",
              });
            }
          } : undefined,
        });
      }
    });
  },

  _showBuildPanel(data) {
    if ((data?.mode || "build") === "buyout") {
      return this._showBuyoutPanel(data);
    }

    const { width, height } = this.scale;
    const S = this.minRatio;
    const D = 3050;

    this._closeCellInfoModal?.();
    if (this._buildPanelObjs) {
      this._buildPanelObjs.forEach(o => {
        try { this.tweens.killTweensOf(o); } catch (e) {}
        try { o?.destroy(); } catch (e) {}
      });
    }
    this._buildPanelObjs = [];
    if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }

    this._startDarkMapEffect?.();

    const shell = { D, addObj: (o) => { this._buildPanelObjs.push(o); return o; } };
    const push  = (o) => shell.addObj(o);

    const mode        = data.mode || "build"; // "build" | "upgrade" | "buyout"
    const curLv       = Number(data.current_level || 0);
    const orbHex      = this._planetColorToHex(data.planet_color);
    const orbKey1     = this._hexToOrbKey(orbHex, 1);
    const orbKey2     = this._hexToOrbKey(orbHex, 2);
    const myPlayer    = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(this._myUserId?.()));
    const playerCash  = Number(data.player_cash ?? myPlayer?.cash ?? 0);

    const lv1Cost     = Number(data.lv1_cost ?? data.build_cost ?? 0);
    const lv2Cost     = Number(data.lv2_cost ?? data.build_cost ?? 0);
    const lv1Rent     = Number(data.lv1_rent ?? data.current_rent ?? data.next_rent ?? 0);
    const lv2Rent     = Number(data.lv2_rent ?? data.next_rent ?? 0);
    const lv2Unlocked = mode === "upgrade" ? true : Boolean(data.lv2_unlocked);
    const unlockHint  = data.lv2_unlock_reason || "Qua vòng 1 hoặc sở hữu 2 ô";

    // ── Kích thước & vị trí Panel giấy kem vàng (đồng bộ 100% giữa Đặt / Nâng cấp / Thâu tóm, nằm gọn trên thanh chat) ──
    const isTwoCards = mode === "build" || mode === "upgrade";
    const PW   = Math.min(width * 0.72, 900 * S);
    const PH   = Math.min(height * 0.56, 505 * S);
    const PCX  = width / 2;
    const PCY  = Math.min(height - PH / 2 - 92 * S, height * 0.60);
    const LEFT = PCX - PW / 2;
    const TOP  = PCY - PH / 2;
    const RAD  = Math.round(24 * S);

    // ── Overlay tối mờ toàn bàn cờ ───────────────────────────────────
    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.42).setDepth(D));

    const sendDecline = () => {
      if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }
      this.socket.emit("game:build_response", { room_id: this.gameRoomId, cell_index: data.cell_index, accept: false, turn_number: this.currentTurnNumber });
      this._closeBuildPanel();
    };

    const sendAccept = (chosenLevel = 1) => {
      if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }
      this.socket.emit("game:build_response", {
        room_id: this.gameRoomId,
        cell_index: data.cell_index,
        accept: true,
        level: chosenLevel,
        turn_number: this.currentTurnNumber,
      });
      this._closeBuildPanel();
    };

    // ── Khung Panel giấy kem vàng + viền trắng + nét đứt + nút X đỏ bóng ──
    drawCreamModalPanel(this, {
      left: LEFT,
      top: TOP,
      width: PW,
      height: PH,
      radius: RAD,
      depth: D + 1,
      title: null,
      onClose: sendDecline,
      push,
    });

    // ── Thanh đếm ngược xanh lá phía trên-trái ngoài mép bảng (giống ảnh mẫu) ──
    const TIMER_SECS = Number(data.time_limit || 15);
    const TBAR_W = PW * 0.42;
    const TBAR_H = 12 * S;
    const TBAR_X = LEFT + 18 * S;
    const TBAR_Y = TOP - 22 * S;

    const timerBg = push(this.add.graphics().setDepth(D + 3));
    timerBg.fillStyle(0x111827, 0.68);
    timerBg.fillRoundedRect(TBAR_X, TBAR_Y, TBAR_W, TBAR_H, TBAR_H / 2);
    timerBg.lineStyle(1.8 * S, 0x000000, 0.6);
    timerBg.strokeRoundedRect(TBAR_X, TBAR_Y, TBAR_W, TBAR_H, TBAR_H / 2);

    const timerFill = push(this.add.graphics().setDepth(D + 4));
    const drawTimerBar = (frac) => {
      timerFill.clear();
      const col = frac > 0.45 ? 0x84cc16 : frac > 0.2 ? 0xfacc15 : 0xef4444;
      timerFill.fillStyle(col, 1);
      timerFill.fillRoundedRect(TBAR_X + 1.5, TBAR_Y + 1.5, Math.max(TBAR_H, (TBAR_W - 3) * frac), TBAR_H - 3, TBAR_H / 2);
    };
    drawTimerBar(1);

    let secsLeft = TIMER_SECS;
    this._buildTimer = this.time.addEvent({
      delay: 1000,
      repeat: TIMER_SECS - 1,
      callback: () => {
        secsLeft--;
        drawTimerBar(Math.max(0, secsLeft / TIMER_SECS));
        if (secsLeft <= 0) sendDecline();
      },
    });

    // ── Hàng trên: Tiền mặt trong hộp kem (trái) + Thanh pill xanh dương "ĐẶT TINH CẦU" (giữa) ──
    const HEADER_Y = TOP + 58 * S;

    // Tiền mặt bên trái (nền pill kem giống ảnh mẫu)
    const COIN_SZ  = 46 * S;
    const cashX    = LEFT + 34 * S;
    const cashText = Number(playerCash).toLocaleString("en-US");
    const cashPillW = Math.max(210 * S, COIN_SZ + cashText.length * 19 * S + 34 * S);
    const cashPillH = 52 * S;
    const cashBg = push(this.add.graphics().setDepth(D + 3));
    cashBg.fillStyle(0xdccda4, 0.72);
    cashBg.fillRoundedRect(cashX, HEADER_Y - cashPillH / 2, cashPillW, cashPillH, 14 * S);
    cashBg.lineStyle(1.5 * S, 0xc4b07e, 0.75);
    cashBg.strokeRoundedRect(cashX, HEADER_Y - cashPillH / 2, cashPillW, cashPillH, 14 * S);

    if (this.textures.exists("coin")) {
      push(this.add.image(cashX + 12 * S + COIN_SZ / 2, HEADER_Y, "coin")
        .setDisplaySize(COIN_SZ, COIN_SZ).setDepth(D + 4));
    }
    push(this.add.text(cashX + 12 * S + COIN_SZ + 10 * S, HEADER_Y, cashText, {
      fontFamily: "Signika",
      fontSize: Math.floor(32 * S) + "px",
      color: "#ffffff",
      fontStyle: "bold",
      stroke: "#4a2400",
      strokeThickness: 5 * S,
    }).setOrigin(0, 0.5).setDepth(D + 4));

    // Tiêu đề pill xanh dương bóng (cao hơn + padding dấu tiếng Việt không bị cắt)
    const titleStr = mode === "upgrade"
      ? "NÂNG CẤP TINH CẦU"
      : mode === "buyout"
        ? "THÂU TÓM TINH CẦU"
        : "ĐẶT TINH CẦU";
    const PILL_W = Math.min(PW * 0.44, 370 * S);
    const PILL_H = 66 * S;
    const PILL_R = 16 * S;
    const pillG = push(this.add.graphics().setDepth(D + 3));
    pillG.fillStyle(0x035388, 0.38);
    pillG.fillRoundedRect(PCX - PILL_W / 2 + 2 * S, HEADER_Y - PILL_H / 2 + 5 * S, PILL_W, PILL_H, PILL_R);
    pillG.fillGradientStyle(0x2cc6fb, 0x2cc6fb, 0x0584c7, 0x0584c7, 1);
    pillG.fillRoundedRect(PCX - PILL_W / 2, HEADER_Y - PILL_H / 2, PILL_W, PILL_H, PILL_R);
    pillG.fillStyle(0xffffff, 0.28);
    pillG.fillRoundedRect(PCX - PILL_W / 2 + 8 * S, HEADER_Y - PILL_H / 2 + 5 * S, PILL_W - 16 * S, PILL_H * 0.38, PILL_R - 4 * S);
    pillG.lineStyle(2.5 * S, 0x026aa7, 1);
    pillG.strokeRoundedRect(PCX - PILL_W / 2, HEADER_Y - PILL_H / 2, PILL_W, PILL_H, PILL_R);

    push(this.add.text(PCX, HEADER_Y, titleStr, {
      fontFamily: "Signika",
      fontSize: Math.floor(29 * S) + "px",
      color: "#ffffff",
      fontStyle: "bold",
      stroke: "#034572",
      strokeThickness: 4 * S,
      padding: { top: 10, bottom: 8, left: 6, right: 6 },
    }).setOrigin(0.5).setDepth(D + 4));

    // Helper vẽ ổ khóa vàng 3D lớn, rõ nét giống ảnh mẫu
    const drawPadlock = (lx, ly, rScale) => {
      const g = push(this.add.graphics().setDepth(D + 7));
      const bw = 54 * rScale, bh = 46 * rScale;
      g.lineStyle(9 * rScale, 0x4b5563, 1);
      g.beginPath();
      g.arc(lx, ly - bh * 0.42, bw * 0.31, Math.PI, 0, false);
      g.strokePath();
      g.lineStyle(4.5 * rScale, 0xe5e7eb, 1);
      g.beginPath();
      g.arc(lx, ly - bh * 0.42, bw * 0.31, Math.PI, 0, false);
      g.strokePath();
      g.fillStyle(0x000000, 0.32);
      g.fillRoundedRect(lx - bw / 2 + 2.5 * rScale, ly - bh * 0.32 + 4 * rScale, bw, bh, 9 * rScale);
      g.fillGradientStyle(0xfef08a, 0xfef08a, 0xd97706, 0xd97706, 1);
      g.fillRoundedRect(lx - bw / 2, ly - bh * 0.32, bw, bh, 9 * rScale);
      g.lineStyle(2.8 * rScale, 0x92400e, 1);
      g.strokeRoundedRect(lx - bw / 2, ly - bh * 0.32, bw, bh, 9 * rScale);
      g.fillStyle(0x78350f, 1);
      g.fillCircle(lx, ly + bh * 0.08, 5.5 * rScale);
      g.fillTriangle(lx, ly + bh * 0.08, lx - 4.2 * rScale, ly + bh * 0.42, lx + 4.2 * rScale, ly + bh * 0.42);
      return g;
    };

    if (isTwoCards) {
      // ── 2 THẺ TINH CẦU GỌN NGANG (CẤP 1 & CẤP 2) ĐÚNG TỶ LỆ ẢNH MẪU ──
      const CARD_GAP = 36 * S;
      const CARD_W   = Math.min(350 * S, (PW - 90 * S - CARD_GAP) / 2);
      const CARD_H   = PH - 146 * S;
      const CARD_Y   = TOP + 112 * S;
      const CARD_R   = 16 * S;
      const HDR_H    = 52 * S;
      const FOOT_H   = 44 * S;

      const cardsSpec = [
        {
          lv: 1,
          title: "Tinh cầu cấp 1",
          orbKey: orbKey1,
          cost: lv1Cost,
          rent: lv1Rent,
          unlocked: true,
          owned: mode === "upgrade",
          canAfford: playerCash >= lv1Cost,
          subHint: mode === "upgrade" ? "✓ Đang sở hữu" : `Thuê: ${this._formatMoney(lv1Rent)} / lượt`,
        },
        {
          lv: 2,
          title: "Tinh cầu cấp 2",
          orbKey: orbKey2,
          cost: lv2Cost,
          rent: lv2Rent,
          unlocked: lv2Unlocked,
          owned: false,
          canAfford: lv2Unlocked && playerCash >= lv2Cost,
          subHint: lv2Unlocked ? `🪽 Miễn thâu tóm • Thuê: ${this._formatMoney(lv2Rent)}` : `🔒 ${unlockHint}`,
        },
      ];

      const totalW = CARD_W * 2 + CARD_GAP;
      const startX = PCX - totalW / 2;

      cardsSpec.forEach((c, idx) => {
        const cx = startX + idx * (CARD_W + CARD_GAP);
        const midX = cx + CARD_W / 2;
        const isGray = !c.unlocked || c.owned;
        const cardG = push(this.add.graphics().setDepth(D + 3));

        const drawCard = (hover = false) => {
          cardG.clear();
          // Bóng thẻ
          cardG.fillStyle(0x000000, 0.18);
          cardG.fillRoundedRect(cx + 3 * S, CARD_Y + 5 * S, CARD_W, CARD_H, CARD_R);

          // Thân thẻ chính (xanh dương sáng khi mở khóa, xám bạc khi khóa/đang sở hữu)
          if (isGray) {
            cardG.fillGradientStyle(0x9ca3af, 0x9ca3af, 0xb6bec8, 0xb6bec8, 1);
            cardG.fillRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
          } else {
            cardG.fillGradientStyle(hover ? 0x3ba6ec : 0x2992dc, hover ? 0x3ba6ec : 0x2992dc, hover ? 0x7ad0ff : 0x56bcf7, hover ? 0x7ad0ff : 0x56bcf7, 1);
            cardG.fillRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
          }

          // Dải xanh dương đậm đáy thẻ (giống dải xanh dưới cùng trong ảnh mẫu)
          cardG.fillGradientStyle(isGray ? 0x3b93d1 : 0x1a7cc4, isGray ? 0x3b93d1 : 0x1a7cc4, isGray ? 0x2574b0 : 0x1262a3, isGray ? 0x2574b0 : 0x1262a3, 1);
          cardG.fillRoundedRect(cx, CARD_Y + CARD_H - FOOT_H, CARD_W, FOOT_H, { tl: 0, tr: 0, bl: CARD_R, br: CARD_R });

          // Thanh tiêu đề xanh lá mạ đầu thẻ (giống hệt ảnh mẫu)
          cardG.fillGradientStyle(0xa5e028, 0xa5e028, 0x5fa60b, 0x5fa60b, 1);
          cardG.fillRoundedRect(cx, CARD_Y, CARD_W, HDR_H, { tl: CARD_R, tr: CARD_R, bl: 0, br: 0 });
          cardG.fillStyle(0xffffff, 0.25);
          cardG.fillRoundedRect(cx + 8 * S, CARD_Y + 4 * S, CARD_W - 16 * S, HDR_H * 0.36, 7 * S);

          // Viền thẻ ngoài
          cardG.lineStyle(hover ? 3.5 * S : 2.5 * S, hover ? 0xffe066 : (isGray ? 0x64748b : 0x1778bc), 1);
          cardG.strokeRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
        };
        drawCard(false);

        // Chữ tiêu đề thẻ: "Tinh cầu cấp 1" / "Tinh cầu cấp 2" (lớn, rõ nét)
        push(this.add.text(midX, CARD_Y + HDR_H / 2, c.title, {
          fontFamily: "Signika",
          fontSize: Math.floor(28 * S) + "px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#2d4c0e",
          strokeThickness: 4.5 * S,
        }).setOrigin(0.5).setDepth(D + 5));

        // Ảnh Tinh Cầu lớn chính giữa thẻ
        const bodyTop = CARD_Y + HDR_H;
        const bodyH   = CARD_H - HDR_H - FOOT_H;
        const orbY    = bodyTop + bodyH * 0.42;
        const texSrc  = this.textures.exists(c.orbKey) ? this.textures.get(c.orbKey).getSourceImage() : null;
        const dispW   = (c.lv >= 2 ? 195 : 128) * S;
        const aspect  = texSrc ? (texSrc.height / texSrc.width) : 1;
        const orbImg  = push(this.add.image(midX, orbY, c.orbKey)
          .setDisplaySize(dispW, dispW * aspect).setDepth(D + 5));
        if (isGray) {
          orbImg.setTint(0x9ca3af).setAlpha(0.88);
        }

        // Ổ khóa vàng 3D khi Tinh cầu cấp 2 chưa mở khóa
        if (!c.unlocked) {
          drawPadlock(midX + 30 * S, orbY + 6 * S, S);
        }

        // Hàng "Giá gốc:    25,000" nằm ngay trên dải xanh đáy thẻ (lớn, chuẩn ảnh mẫu)
        const priceY = CARD_Y + CARD_H - FOOT_H - 24 * S;
        push(this.add.text(cx + 22 * S, priceY, "Giá gốc:", {
          fontFamily: "Signika",
          fontSize: Math.floor(25 * S) + "px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#0f172a",
          strokeThickness: 4 * S,
        }).setOrigin(0, 0.5).setDepth(D + 5));

        const costColor = !c.unlocked
          ? "#f1f5f9"
          : c.owned
            ? "#d1fae5"
            : c.canAfford
              ? "#ffe63b"
              : "#ff7b7b";
        push(this.add.text(cx + CARD_W - 22 * S, priceY, Number(c.cost).toLocaleString("en-US"), {
          fontFamily: "Signika",
          fontSize: Math.floor(28 * S) + "px",
          color: costColor,
          fontStyle: "bold",
          stroke: "#3a1a00",
          strokeThickness: 4.5 * S,
        }).setOrigin(1, 0.5).setDepth(D + 5));

        // Dòng thông tin tiền thuê / điều kiện mở khóa nằm gọn giữa dải xanh đáy thẻ
        push(this.add.text(midX, CARD_Y + CARD_H - FOOT_H / 2, c.subHint, {
          fontFamily: "Signika",
          fontSize: Math.floor(19 * S) + "px",
          color: !c.unlocked ? "#fef08a" : "#ffffff",
          fontStyle: "bold",
          stroke: "#0c2238",
          strokeThickness: 3 * S,
        }).setOrigin(0.5).setDepth(D + 5));

        // Click trực tiếp vào thẻ để chọn xây / nâng cấp
        const zone = push(this.add.zone(midX, CARD_Y + CARD_H / 2, CARD_W, CARD_H)
          .setDepth(D + 8).setInteractive({ useHandCursor: !isGray }));
        zone.on("pointerover", () => { if (!isGray) drawCard(true); });
        zone.on("pointerout",  () => { if (!isGray) drawCard(false); });
        zone.on("pointerup", () => {
          if (c.owned) return;
          if (!c.unlocked) {
            this._showToast(`🔒 ${unlockHint} để mở Tinh cầu cấp 2!`, "#fde047", 2000);
            this.tweens.add({ targets: orbImg, x: midX + 6 * S, duration: 50, yoyo: true, repeat: 2 });
            return;
          }
          if (!c.canAfford) {
            this._showToast("❌ Không đủ tiền mặt!", "#ff6666", 1700);
            return;
          }
          sendAccept(c.lv);
        });
      });
    } else {
      // ── MODE BUYOUT (THÂU TÓM TINH CẦU) — DÙNG CHUNG THIẾT KẾ THẺ Y HỆT ĐẶT TINH CẦU ──
      const buyoutCost = Number(data.build_cost || 0);
      const canAfford  = data.can_afford !== false && playerCash >= buyoutCost;
      const buyoutLv   = Math.max(1, curLv || 1);
      const buyoutOrbKey = buyoutLv >= 2 ? orbKey2 : orbKey1;
      const ownerLabel = String(data.owner_name || "đối thủ").slice(0, 18);
      const nextRent   = Number(data.next_rent ?? data.current_rent ?? 0);

      const CARD_W = Math.min(430 * S, PW - 140 * S);
      const CARD_H = PH - 146 * S;
      const CARD_Y = TOP + 112 * S;
      const CARD_R = 16 * S;
      const HDR_H  = 52 * S;
      const FOOT_H = 44 * S;
      const cx     = PCX - CARD_W / 2;
      const midX   = PCX;
      const isGray = !canAfford;

      const cardG = push(this.add.graphics().setDepth(D + 3));
      const drawBuyoutCard = (hover = false) => {
        cardG.clear();
        // Bóng thẻ
        cardG.fillStyle(0x000000, 0.18);
        cardG.fillRoundedRect(cx + 3 * S, CARD_Y + 5 * S, CARD_W, CARD_H, CARD_R);

        // Thân thẻ chính (xanh dương sáng giống thẻ Đặt Tinh Cầu)
        if (isGray) {
          cardG.fillGradientStyle(0x9ca3af, 0x9ca3af, 0xb6bec8, 0xb6bec8, 1);
          cardG.fillRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
        } else {
          cardG.fillGradientStyle(hover ? 0x3ba6ec : 0x2992dc, hover ? 0x3ba6ec : 0x2992dc, hover ? 0x7ad0ff : 0x56bcf7, hover ? 0x7ad0ff : 0x56bcf7, 1);
          cardG.fillRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
        }

        // Dải xanh dương đậm đáy thẻ
        cardG.fillGradientStyle(isGray ? 0x3b93d1 : 0x1a7cc4, isGray ? 0x3b93d1 : 0x1a7cc4, isGray ? 0x2574b0 : 0x1262a3, isGray ? 0x2574b0 : 0x1262a3, 1);
        cardG.fillRoundedRect(cx, CARD_Y + CARD_H - FOOT_H, CARD_W, FOOT_H, { tl: 0, tr: 0, bl: CARD_R, br: CARD_R });

        // Thanh tiêu đề xanh lá mạ đầu thẻ (giống hệt Đặt Tinh Cầu)
        cardG.fillGradientStyle(0xa5e028, 0xa5e028, 0x5fa60b, 0x5fa60b, 1);
        cardG.fillRoundedRect(cx, CARD_Y, CARD_W, HDR_H, { tl: CARD_R, tr: CARD_R, bl: 0, br: 0 });
        cardG.fillStyle(0xffffff, 0.25);
        cardG.fillRoundedRect(cx + 8 * S, CARD_Y + 4 * S, CARD_W - 16 * S, HDR_H * 0.36, 7 * S);

        // Viền thẻ ngoài
        cardG.lineStyle(hover ? 3.5 * S : 2.5 * S, hover ? 0xffe066 : (isGray ? 0x64748b : 0x1778bc), 1);
        cardG.strokeRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
      };
      drawBuyoutCard(false);

      // Tiêu đề thẻ: "Tinh cầu cấp X • <Tên chủ cũ>"
      push(this.add.text(midX, CARD_Y + HDR_H / 2, `Tinh cầu cấp ${buyoutLv} • ${ownerLabel}`, {
        fontFamily: "Signika",
        fontSize: Math.floor(24 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#2d4c0e",
        strokeThickness: 4 * S,
      }).setOrigin(0.5).setDepth(D + 5));

      // Ảnh Tinh Cầu lớn chính giữa thẻ (giữ nguyên tỷ lệ, không xung đột tween slide-in)
      const bodyTop = CARD_Y + HDR_H;
      const bodyH   = CARD_H - HDR_H - FOOT_H;
      const orbY    = bodyTop + bodyH * 0.42;
      const texSrc  = this.textures.exists(buyoutOrbKey) ? this.textures.get(buyoutOrbKey).getSourceImage() : null;
      const dispW   = (buyoutLv >= 2 ? 195 : 132) * S;
      const aspect  = texSrc ? (texSrc.height / texSrc.width) : 1;
      const orbImg  = push(this.add.image(midX, orbY, buyoutOrbKey)
        .setDisplaySize(dispW, dispW * aspect).setDepth(D + 5));
      if (isGray) orbImg.setTint(0x9ca3af).setAlpha(0.88);

      // Hàng "Giá thâu tóm:   35,000" ngay trên dải xanh đáy thẻ
      const priceY = CARD_Y + CARD_H - FOOT_H - 24 * S;
      push(this.add.text(cx + 24 * S, priceY, "Giá thâu tóm:", {
        fontFamily: "Signika",
        fontSize: Math.floor(24 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#0f172a",
        strokeThickness: 4 * S,
      }).setOrigin(0, 0.5).setDepth(D + 5));

      push(this.add.text(cx + CARD_W - 24 * S, priceY, buyoutCost.toLocaleString("en-US"), {
        fontFamily: "Signika",
        fontSize: Math.floor(28 * S) + "px",
        color: canAfford ? "#ffe63b" : "#ff7b7b",
        fontStyle: "bold",
        stroke: "#3a1a00",
        strokeThickness: 4.5 * S,
      }).setOrigin(1, 0.5).setDepth(D + 5));

      // Dải xanh đáy thẻ hiển thị tiền thuê sau khi thâu tóm & hướng dẫn bấm
      const subHint = canAfford
        ? (nextRent > 0 ? `Thuê mới: ${this._formatMoney(nextRent)} / lượt • Bấm để thâu tóm` : "Bấm vào thẻ để thâu tóm")
        : "Không đủ tiền mặt để thâu tóm";
      push(this.add.text(midX, CARD_Y + CARD_H - FOOT_H / 2, subHint, {
        fontFamily: "Signika",
        fontSize: Math.floor(18 * S) + "px",
        color: canAfford ? "#ffffff" : "#fecaca",
        fontStyle: "bold",
        stroke: "#0c2238",
        strokeThickness: 3 * S,
      }).setOrigin(0.5).setDepth(D + 5));

      // Click trực tiếp vào thẻ để thâu tóm (đồng bộ thao tác bấm thẻ như Đặt Tinh Cầu)
      const zone = push(this.add.zone(midX, CARD_Y + CARD_H / 2, CARD_W, CARD_H)
        .setDepth(D + 8).setInteractive({ useHandCursor: canAfford }));
      zone.on("pointerover", () => { if (canAfford) drawBuyoutCard(true); });
      zone.on("pointerout",  () => { if (canAfford) drawBuyoutCard(false); });
      zone.on("pointerup", () => {
        if (!canAfford) {
          this._showToast("❌ Không đủ tiền mặt!", "#ff5555", 1600);
          return;
        }
        sendAccept(buyoutLv);
      });
    }

    // ── Slide-in mượt từ dưới lên ────────────────────────────────────
    this._buildPanelObjs.forEach(o => { if (o?.y !== undefined) o.y += PH * 0.55; });
    this.tweens.add({
      targets: this._buildPanelObjs.filter(o => o?.y !== undefined),
      y: `-=${PH * 0.55}`,
      duration: 280,
      ease: "Back.easeOut",
    });
  },

  _buildModalBtn(shell, bx, by, bw, bh, c1, c2, label, cb) {
    const { D } = shell;
    const btn = createCandyPillButton(this, {
      x: bx, y: by, w: bw, h: bh,
      label,
      colorHint: c1,
      depth: D + 5,
      zoneDepth: D + 7,
      onClick: cb,
    });
    shell.addObj(btn.img);
    shell.addObj(btn.zone);
  },

  _getBoardBannerRibbonTexture(totalW, barH) {
    const w = Math.max(160, Math.round(totalW));
    const h = Math.max(36, Math.round(barH));
    const key = `board_banner_ribbon_v2_${w}x${h}`;
    if (this.textures.exists(key)) return key;

    const tex = this.textures.createCanvas(key, w * 2, h * 2);
    const ctx = tex.getContext();
    ctx.scale(2, 2);

    // Dải nền kính khói mờ mịn tan dần hai đầu giống mẫu "Thuế tăng vù vù"
    const bgGrad = ctx.createLinearGradient(0, 0, w, 0);
    bgGrad.addColorStop(0,    "rgba(12, 20, 32, 0)");
    bgGrad.addColorStop(0.18, "rgba(12, 20, 32, 0.56)");
    bgGrad.addColorStop(0.50, "rgba(12, 20, 32, 0.68)");
    bgGrad.addColorStop(0.82, "rgba(12, 20, 32, 0.56)");
    bgGrad.addColorStop(1,    "rgba(12, 20, 32, 0)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Đường ánh sáng mảnh dịu trên & dưới (mờ dần 2 đầu, không gắt)
    const lineGrad = ctx.createLinearGradient(0, 0, w, 0);
    lineGrad.addColorStop(0,    "rgba(186, 230, 253, 0)");
    lineGrad.addColorStop(0.22, "rgba(186, 230, 253, 0.42)");
    lineGrad.addColorStop(0.50, "rgba(224, 242, 254, 0.58)");
    lineGrad.addColorStop(0.78, "rgba(186, 230, 253, 0.42)");
    lineGrad.addColorStop(1,    "rgba(186, 230, 253, 0)");
    ctx.fillStyle = lineGrad;
    ctx.fillRect(0, 0, w, 1.4);
    ctx.fillRect(0, h - 1.4, w, 1.4);

    tex.refresh();
    return key;
  },

  _showToast(message, color = "#ffffff", duration = 2200) {
    // Loại bỏ emoji thừa đầu dòng để thông báo gọn gàng, đồng bộ chuẩn game
    const cleanMsg = String(message || "")
      .replace(/^[\s\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F⚡⏳⏸✨❌✅⚠️🔄💰🏠💨🛡️🏳️🚨🌀☄💸🤝💵🔒🎲]+/u, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleanMsg) return;

    const { width, height } = this.scale;
    const S = Math.min(width / this.originalWidth, height / this.originalHeight);

    // Thay thế mượt thông báo cũ — không bao giờ chồng đè nhiều thông báo lên nhau
    if (this._activeBannerTimer) {
      try { this._activeBannerTimer.remove(false); } catch {}
      this._activeBannerTimer = null;
    }
    if (this._activeBannerObjs) {
      this._activeBannerObjs.forEach(o => {
        try { this.tweens.killTweensOf(o); o?.destroy(); } catch {}
      });
      this._activeBannerObjs = null;
    }

    const bannerY = height - 168 * S;
    const maxTextW = Math.min(Math.round(640 * S), width * 0.70);
    const baseFontPx = Math.max(17, Math.round(21 * S));

    const txt = this.add.text(width / 2, bannerY, cleanMsg, {
      fontFamily: "Signika",
      fontSize: baseFontPx + "px",
      color: color || "#ffffff",
      fontStyle: "bold",
      stroke: "#09111c",
      strokeThickness: Math.max(2.2, Math.round(3.0 * S)),
      shadow: { offsetX: 0, offsetY: 2, color: "rgba(0, 0, 0, 0.85)", blur: 4, fill: true },
    }).setOrigin(0.5).setDepth(211).setAlpha(0);

    // Nếu câu hơi dài thì tự co nhẹ cho gọn 1 dòng thoáng mắt
    if (txt.width > maxTextW) {
      const sc = Math.max(0.80, maxTextW / txt.width);
      txt.setScale(sc);
    }

    const ribbonW = Math.min(width * 0.82, Math.max(Math.round(480 * S), txt.displayWidth + Math.round(200 * S)));
    const ribbonH = Math.max(Math.round(48 * S), Math.round(txt.displayHeight + 20 * S));
    const ribbonKey = this._getBoardBannerRibbonTexture(ribbonW, ribbonH);

    const bg = this.add.image(width / 2, bannerY, ribbonKey)
      .setOrigin(0.5)
      .setDisplaySize(ribbonW, ribbonH)
      .setDepth(210)
      .setAlpha(0);

    const objs = [bg, txt];
    this._activeBannerObjs = objs;

    const targetScaleX = txt.scaleX;
    const targetScaleY = txt.scaleY;
    txt.setScale(targetScaleX * 0.92, targetScaleY * 0.92);

    this.tweens.add({ targets: bg, alpha: 1, duration: 170, ease: "Quad.easeOut" });
    this.tweens.add({
      targets: txt,
      alpha: 1,
      scaleX: targetScaleX,
      scaleY: targetScaleY,
      duration: 190,
      ease: "Back.easeOut",
    });

    this._activeBannerTimer = this.time.delayedCall(Math.max(1200, Number(duration) || 2200), () => {
      this._activeBannerTimer = null;
      this.tweens.add({
        targets: objs,
        alpha: 0,
        duration: 260,
        ease: "Quad.easeIn",
        onComplete: () => {
          objs.forEach(o => { try { o?.destroy(); } catch {} });
          if (this._activeBannerObjs === objs) this._activeBannerObjs = null;
        },
      });
    });
  },

  _showAlert(message, color = "#fde047", duration = 2600) {
    this._showToast(message, color, duration);
  }
};
