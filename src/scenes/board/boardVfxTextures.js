// =============================================================================
// src/scenes/board/boardVfxTextures.js — Unified HiDPI Canvas2D VFX Textures
// Dùng chung cho Intro Sấm Sét, Cột Sáng Giáng Thế, Chiêu Nộ & Thẻ Bài Tarot
// =============================================================================

function hexToRgb(hex) {
  const n = Number(hex) || 0x38bdf8;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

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

export function drawSparkle4(ctx, cx, cy, r, color = "#ffffff", alpha = 1) {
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

/** Tia sao 4 cánh trắng (có thể setTint sang mọi màu với ADD blend) */
export function getVfxStar4Tex(scene) {
  const key = "bvfx_star4_v2";
  if (scene.textures.exists(key)) return key;
  const s = 64, c = s / 2;
  const cvs = document.createElement("canvas");
  cvs.width = s; cvs.height = s;
  const ctx = cvs.getContext("2d");

  const rg = ctx.createRadialGradient(c, c, 1, c, c, c * 0.85);
  rg.addColorStop(0.0, "rgba(255,255,255,0.95)");
  rg.addColorStop(0.35, "rgba(255,255,255,0.42)");
  rg.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  drawSparkle4(ctx, c, c, c * 0.86, "#ffffff", 1);
  scene.textures.addCanvas(key, cvs);
  return key;
}

/** Quầng sáng tròn mềm (tintable, ADD) */
export function getVfxSoftOrbTex(scene) {
  const key = "bvfx_soft_orb_v2";
  if (scene.textures.exists(key)) return key;
  const s = 128, c = s / 2;
  const cvs = document.createElement("canvas");
  cvs.width = s; cvs.height = s;
  const ctx = cvs.getContext("2d");

  const rg = ctx.createRadialGradient(c, c, 2, c, c, c);
  rg.addColorStop(0.00, "rgba(255,255,255,0.98)");
  rg.addColorStop(0.28, "rgba(255,255,255,0.62)");
  rg.addColorStop(0.62, "rgba(255,255,255,0.20)");
  rg.addColorStop(1.00, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  scene.textures.addCanvas(key, cvs);
  return key;
}

/** Vòng sóng xung kích mượt (tintable, ADD) */
export function getVfxShockRingTex(scene) {
  const key = "bvfx_shock_ring_v2";
  if (scene.textures.exists(key)) return key;
  const s = 192, c = s / 2;
  const cvs = document.createElement("canvas");
  cvs.width = s; cvs.height = s;
  const ctx = cvs.getContext("2d");

  const rg = ctx.createRadialGradient(c, c, c * 0.48, c, c, c);
  rg.addColorStop(0.00, "rgba(255,255,255,0)");
  rg.addColorStop(0.56, "rgba(255,255,255,0.28)");
  rg.addColorStop(0.75, "rgba(255,255,255,0.96)");
  rg.addColorStop(0.87, "rgba(255,255,255,0.42)");
  rg.addColorStop(1.00, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  scene.textures.addCanvas(key, cvs);
  return key;
}

/**
 * Cột ánh sáng khối mềm từ trên cao rọi xuống (không còn hình chữ nhật cứng!).
 * variant: "gold" (người đi trước), "cyan" (người chơi khác), "white" (tintable cho mọi kỹ năng/tarot)
 */
export function getVfxVolumetricPillarTex(scene, variant = "white") {
  const key = `bvfx_pillar_v2_${variant}`;
  if (scene.textures.exists(key)) return key;

  const w = 180;
  const h = 420;
  const cvs = document.createElement("canvas");
  cvs.width = w; cvs.height = h;
  const ctx = cvs.getContext("2d");

  const pal = {
    gold: {
      outer: "rgba(245, 158, 11, 0.34)",
      mid:   "rgba(255, 214, 72, 0.72)",
      core:  "rgba(255, 253, 232, 0.98)",
      base:  "rgba(255, 236, 153, 0.85)",
    },
    cyan: {
      outer: "rgba(29, 132, 240, 0.34)",
      mid:   "rgba(56, 200, 255, 0.74)",
      core:  "rgba(242, 253, 255, 0.98)",
      base:  "rgba(165, 240, 255, 0.85)",
    },
    white: {
      outer: "rgba(255, 255, 255, 0.28)",
      mid:   "rgba(255, 255, 255, 0.68)",
      core:  "rgba(255, 255, 255, 0.98)",
      base:  "rgba(255, 255, 255, 0.85)",
    },
  }[variant] || {
    outer: "rgba(255, 255, 255, 0.28)",
    mid:   "rgba(255, 255, 255, 0.68)",
    core:  "rgba(255, 255, 255, 0.98)",
    base:  "rgba(255, 255, 255, 0.85)",
  };

  // 1. Thân cột ánh sáng phân bố Gaussian mềm ngang
  const hg = ctx.createLinearGradient(0, 0, w, 0);
  hg.addColorStop(0.00, "rgba(255,255,255,0)");
  hg.addColorStop(0.18, pal.outer);
  hg.addColorStop(0.37, pal.mid);
  hg.addColorStop(0.50, pal.core);
  hg.addColorStop(0.63, pal.mid);
  hg.addColorStop(0.82, pal.outer);
  hg.addColorStop(1.00, "rgba(255,255,255,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, w, h);

  // 2. Hai tia sáng mảnh uốn nhẹ dọc thân cột tạo cảm giác luồng năng lượng sống động
  ctx.save();
  ctx.strokeStyle = pal.core;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.43, 0);
  ctx.bezierCurveTo(w * 0.36, h * 0.32, w * 0.56, h * 0.66, w * 0.47, h);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(w * 0.57, 0);
  ctx.bezierCurveTo(w * 0.64, h * 0.36, w * 0.44, h * 0.68, w * 0.53, h);
  ctx.stroke();
  ctx.restore();

  // 3. Điểm hội tụ sáng rực ở chân cột (vị trí nhân vật chạm đất)
  const baseGlow = ctx.createRadialGradient(w * 0.5, h * 0.93, 4, w * 0.5, h * 0.93, w * 0.46);
  baseGlow.addColorStop(0.0, pal.core);
  baseGlow.addColorStop(0.42, pal.base);
  baseGlow.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = baseGlow;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);

  // 4. Mặt nạ mềm ở đỉnh và đáy để cột sáng hòa quyện tự nhiên, không cắt ngang đột ngột
  ctx.globalCompositeOperation = "destination-in";
  const vg = ctx.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0.00, "rgba(255,255,255,0)");
  vg.addColorStop(0.14, "rgba(255,255,255,0.72)");
  vg.addColorStop(0.84, "rgba(255,255,255,1)");
  vg.addColorStop(0.96, "rgba(255,255,255,0.92)");
  vg.addColorStop(1.00, "rgba(255,255,255,0)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  scene.textures.addCanvas(key, cvs);
  return key;
}

/** Vòng ma pháp đồng tâm tinh xảo (dùng isometric scaleY = scaleX * 0.5, tintable, ADD) */
export function getVfxMagicRuneTex(scene) {
  const key = "bvfx_magic_rune_v2";
  if (scene.textures.exists(key)) return key;

  const s = 220, c = s / 2;
  const cvs = document.createElement("canvas");
  cvs.width = s; cvs.height = s;
  const ctx = cvs.getContext("2d");

  // Quầng sáng nền
  const rg = ctx.createRadialGradient(c, c, 8, c, c, c * 0.96);
  rg.addColorStop(0.00, "rgba(255,255,255,0.52)");
  rg.addColorStop(0.48, "rgba(255,255,255,0.18)");
  rg.addColorStop(0.82, "rgba(255,255,255,0.28)");
  rg.addColorStop(1.00, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  // Vòng ngoài sáng đậm
  ctx.strokeStyle = "rgba(255,255,255,0.96)";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  // Vòng nét đứt xoay ma thuật
  ctx.save();
  ctx.setLineDash([12, 8]);
  ctx.strokeStyle = "rgba(255,255,255,0.78)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Vòng lõi mảnh
  ctx.strokeStyle = "rgba(255,255,255,0.88)";
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.50, 0, Math.PI * 2);
  ctx.stroke();

  // 6 vạch định vị ma pháp & 4 viên kim cương 4 hướng
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const isCardinal = i % 3 === 0;
    const r1 = c * (isCardinal ? 0.50 : 0.72);
    const r2 = c * 0.84;
    ctx.strokeStyle = isCardinal ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.55)";
    ctx.lineWidth = isCardinal ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
    ctx.stroke();

    if (isCardinal) {
      drawSparkle4(ctx, c + Math.cos(a) * c * 0.84, c + Math.sin(a) * c * 0.84, 9.5, "#ffffff", 1);
    }
  }

  scene.textures.addCanvas(key, cvs);
  return key;
}

/** Vòng khóa mục tiêu sắc nét 4 góc (giúp nhìn rõ kỹ năng/thẻ bài đang tác động vào ai / ô nào) */
export function getVfxReticleTex(scene) {
  const key = "bvfx_reticle_v2";
  if (scene.textures.exists(key)) return key;

  const s = 180, c = s / 2;
  const cvs = document.createElement("canvas");
  cvs.width = s; cvs.height = s;
  const ctx = cvs.getContext("2d");

  const rg = ctx.createRadialGradient(c, c, c * 0.35, c, c, c * 0.92);
  rg.addColorStop(0.0, "rgba(255,255,255,0)");
  rg.addColorStop(0.68, "rgba(255,255,255,0.28)");
  rg.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  // 4 cung khóa mục tiêu đối xứng + 4 mũi nhọn chỉ tâm
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4.2;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(c, c, c * 0.74, a - 0.36, a + 0.36);
    ctx.stroke();

    // Mũi tên nhỏ hướng vào tâm mục tiêu
    const ca = i * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(ca) * c * 0.88, c + Math.sin(ca) * c * 0.88);
    ctx.lineTo(c + Math.cos(ca) * c * 0.62, c + Math.sin(ca) * c * 0.62);
    ctx.stroke();
  }

  scene.textures.addCanvas(key, cvs);
  return key;
}

/** Vòm khiên năng lượng pha lê 3D (dùng cho Khiên Hộ Tống / Bảo Vệ Tinh Cầu / Khiên Giảm Thuê) */
export function getVfxCrystalDomeTex(scene) {
  const key = "bvfx_crystal_dome_v2";
  if (scene.textures.exists(key)) return key;

  const s = 192, c = s / 2;
  const cvs = document.createElement("canvas");
  cvs.width = s; cvs.height = s;
  const ctx = cvs.getContext("2d");

  // Thân vòm pha lê trong suốt sáng dần ra viền (Fresnel rim effect)
  const rg = ctx.createRadialGradient(c, c - 8, c * 0.14, c, c, c * 0.86);
  rg.addColorStop(0.00, "rgba(255,255,255,0.06)");
  rg.addColorStop(0.58, "rgba(255,255,255,0.18)");
  rg.addColorStop(0.84, "rgba(255,255,255,0.72)");
  rg.addColorStop(0.95, "rgba(255,255,255,0.96)");
  rg.addColorStop(1.00, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.86, 0, Math.PI * 2);
  ctx.fill();

  // Ánh sáng kính phản chiếu đỉnh vòm
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, c * 0.80, 0, Math.PI * 2);
  ctx.clip();
  const gloss = ctx.createLinearGradient(c, c - c * 0.85, c, c);
  gloss.addColorStop(0.0, "rgba(255,255,255,0.68)");
  gloss.addColorStop(0.55, "rgba(255,255,255,0.12)");
  gloss.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.ellipse(c, c - c * 0.36, c * 0.62, c * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lưới giác pha lê nhẹ bên trong vòm
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(c, c, c * 0.42, c * 0.78, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(c, c, c * 0.78, c * 0.28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Viền sắc tinh thể
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return key;
}

/** Ruy-băng thông báo kỹ năng / thẻ bài mờ đều 2 đầu (đồng bộ màn hình bắt đầu trận) */
export function getVfxRibbonBannerTex(scene, width, height, accentHex = 0xffca65) {
  const w = Math.max(220, Math.round(width));
  const h = Math.max(46, Math.round(height));
  const hexTag = Number(accentHex || 0xffca65).toString(16).padStart(6, "0");
  const key = `bvfx_ribbon_v2_${w}x${h}_${hexTag}`;
  if (scene.textures.exists(key)) return { key, w, h };

  const [r, g, b] = hexToRgb(accentHex);
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = w * dpr; cvs.height = h * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const py = 4;
  const bh = h - py * 2;

  // Nền lam hoàng gia sâu tan mờ hoàn toàn về 2 mép
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.00, "rgba(6, 20, 48, 0)");
  bg.addColorStop(0.14, "rgba(8, 26, 62, 0.74)");
  bg.addColorStop(0.32, "rgba(10, 34, 78, 0.92)");
  bg.addColorStop(0.50, "rgba(14, 44, 96, 0.95)");
  bg.addColorStop(0.68, "rgba(10, 34, 78, 0.92)");
  bg.addColorStop(0.86, "rgba(8, 26, 62, 0.74)");
  bg.addColorStop(1.00, "rgba(6, 20, 48, 0)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, py, w, bh);

  // Ánh sáng màu nguyên tố nhẹ từ giữa lan ra
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.42);
  glow.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0.24)`);
  glow.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, 0.08)`);
  glow.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, py, w, bh);

  // Đường sáng trên & dưới theo màu nguyên tố thuôn mờ 2 đầu
  const lineGrad = ctx.createLinearGradient(0, 0, w, 0);
  lineGrad.addColorStop(0.00, `rgba(${r}, ${g}, ${b}, 0)`);
  lineGrad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, 0.78)`);
  lineGrad.addColorStop(0.50, "rgba(255, 252, 230, 0.98)");
  lineGrad.addColorStop(0.82, `rgba(${r}, ${g}, ${b}, 0.78)`);
  lineGrad.addColorStop(1.00, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = lineGrad;
  ctx.fillRect(0, py, w, 2);
  ctx.fillRect(0, h - py - 1.6, w, 1.6);

  // 2 tia sao 4 cánh tinh tế cân đối hai bên
  drawSparkle4(ctx, w * 0.11, h * 0.5, 4.5, "#ffffff", 0.78);
  drawSparkle4(ctx, w * 0.89, h * 0.5, 4.5, "#ffffff", 0.78);

  scene.textures.addCanvas(key, cvs);
  return { key, w, h };
}

/** Nhãn tác động nổi HiDPI kính mờ hoàng gia + thanh điểm nhấn màu nguyên tố */
export function getVfxPillBadgeTex(scene, width, height, accentHex = 0x64ddff) {
  const w = Math.max(64, Math.round(width));
  const h = Math.max(28, Math.round(height));
  const hexTag = Number(accentHex || 0x64ddff).toString(16).padStart(6, "0");
  const key = `bvfx_pill_v2_${w}x${h}_${hexTag}`;
  if (scene.textures.exists(key)) return { key, w, h };

  const [r, g, b] = hexToRgb(accentHex);
  const dpr = 2;
  const pad = 6;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const rad = Math.min(12, h * 0.44);

  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr; cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const x = pad, y = pad;

  // Bóng đổ mềm
  ctx.save();
  ctx.shadowColor = "rgba(2, 10, 26, 0.65)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2.5;
  traceRR(ctx, x, y, w, h, rad);
  ctx.fillStyle = "#08172e";
  ctx.fill();
  ctx.restore();

  // Thân kính mờ xanh đậm + vệt màu nguyên tố từ trái sang
  ctx.save();
  traceRR(ctx, x, y, w, h, rad);
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, "rgba(13, 36, 74, 0.96)");
  bg.addColorStop(1, "rgba(6, 18, 40, 0.96)");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  const wash = ctx.createLinearGradient(x, y, x + w * 0.55, y);
  wash.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0.34)`);
  wash.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = wash;
  ctx.fillRect(x, y, w, h);

  // Vệt bóng kính đỉnh mảnh
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(x + 4, y + 1, w - 8, 1.5);

  // Thanh điểm nhấn ánh sáng bên trái
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.fillRect(x, y, 4.2, h);
  ctx.restore();

  // Viền phát sáng sắc nét
  traceRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, rad);
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.92)`;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch };
}

/**
 * Vẽ tia sét phân nhánh thực tế bằng thuật toán midpoint-displacement với 3 lớp ánh sáng ADD
 * (Hào quang xanh rộng → Plasma sáng vừa → Lõi trắng chói + nhánh sét phụ tách tự nhiên).
 */
export function drawForkedLightning(g, x1, y1, x2, y2, {
  S = 1,
  spread = 46,
  steps = 5,
  outerColor = 0x1d8cf8,
  midColor = 0x5ee0ff,
  coreColor = 0xf4fcff,
  thickness = 1,
  branches = 2,
  alpha = 1,
} = {}) {
  const buildChain = (ax, ay, bx, by, disp, depth) => {
    let pts = [{ x: ax, y: ay }, { x: bx, y: by }];
    let curDisp = disp;
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1];
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        const dx = p1.x - p0.x, dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const offset = (Math.random() - 0.5) * curDisp;
        next.push({ x: mx + nx * offset, y: my + ny * offset });
        next.push(p1);
      }
      pts = next;
      curDisp *= 0.54;
    }
    return pts;
  };

  const strokeChain = (pts, widthScale, alphaScale) => {
    const drawLayer = (lw, col, a) => {
      g.lineStyle(lw * S * thickness * widthScale, col, a * alpha * alphaScale);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.strokePath();
    };
    drawLayer(10.5, outerColor, 0.24);
    drawLayer(4.8, midColor, 0.68);
    drawLayer(1.9, coreColor, 0.96);
  };

  const mainPts = buildChain(x1, y1, x2, y2, spread * S, Math.max(2, Math.min(5, steps)));
  strokeChain(mainPts, 1, 1);

  // Vẽ các nhánh sét phụ tách ra ở thân tia chính
  if (branches > 0 && mainPts.length >= 6) {
    for (let b = 0; b < branches; b++) {
      const idx = Math.floor(mainPts.length * (0.28 + (b + Math.random() * 0.65) * (0.46 / Math.max(1, branches))));
      const origin = mainPts[Math.min(mainPts.length - 2, Math.max(1, idx))];
      const nextPt = mainPts[Math.min(mainPts.length - 1, idx + 1)];
      const baseAng = Math.atan2(nextPt.y - origin.y, nextPt.x - origin.x);
      const forkAng = baseAng + (Math.random() < 0.5 ? -1 : 1) * (0.38 + Math.random() * 0.48);
      const forkLen = Math.hypot(x2 - x1, y2 - y1) * (0.20 + Math.random() * 0.18);
      const fx = origin.x + Math.cos(forkAng) * forkLen;
      const fy = origin.y + Math.sin(forkAng) * forkLen;
      const branchPts = buildChain(origin.x, origin.y, fx, fy, spread * 0.45 * S, 3);
      strokeChain(branchPts, 0.55, 0.78);
    }
  }
}
