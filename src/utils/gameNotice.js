/**
 * gameNotice.js — Bộ UI Thông Báo, Toast Pill & Modal Header 3D dùng chung toàn game.
 * Đồng bộ 100% phong cách giấy kem vân vải lanh (drawCreamBoxPanel) + Candy Pill 3D +
 * thanh tiêu đề caro bóng 3D của "Tạo Phòng" / "Chơi Nhanh" / "Đấu Trường".
 */
import { drawCreamBoxPanel } from "./creamPanel.js";
import { createCandyPillButton } from "./candyButton.js";

const HEADER_PALETTES = {
  green: {
    stops: ["#a8f660", "#74dd44", "#51c232", "#3cab26", "#2f941d"],
    base: "#2b8d1d",
    checkerV: "rgba(227, 255, 182, 0.095)",
    checkerH: "rgba(228, 255, 195, 0.07)",
    sideDark: "rgba(18, 96, 10, 0.52)",
    sideMid: "rgba(24, 114, 14, 0.18)",
    sideZero: "rgba(24, 114, 14, 0)",
    topGlow0: "rgba(235, 255, 175, 0.55)",
    topGlow1: "rgba(210, 255, 155, 0.16)",
    topGlow2: "rgba(210, 255, 155, 0)",
    botLine: "#247c18",
    border: "rgba(32, 118, 20, 0.72)",
  },
  orange: {
    stops: ["#ffe26a", "#ffae24", "#f07e10", "#d45d06", "#b54603"],
    base: "#a63f03",
    checkerV: "rgba(255, 246, 196, 0.115)",
    checkerH: "rgba(255, 244, 196, 0.08)",
    sideDark: "rgba(130, 46, 0, 0.48)",
    sideMid: "rgba(145, 58, 4, 0.18)",
    sideZero: "rgba(145, 58, 4, 0)",
    topGlow0: "rgba(255, 248, 206, 0.62)",
    topGlow1: "rgba(255, 232, 165, 0.20)",
    topGlow2: "rgba(255, 232, 165, 0)",
    botLine: "#963902",
    border: "rgba(154, 62, 6, 0.74)",
  },
  red: {
    stops: ["#ff9c90", "#f25548", "#d93026", "#bc1c18", "#94110e"],
    base: "#8a100c",
    checkerV: "rgba(255, 228, 224, 0.11)",
    checkerH: "rgba(255, 228, 224, 0.075)",
    sideDark: "rgba(108, 10, 10, 0.52)",
    sideMid: "rgba(128, 18, 18, 0.18)",
    sideZero: "rgba(128, 18, 18, 0)",
    topGlow0: "rgba(255, 230, 224, 0.56)",
    topGlow1: "rgba(255, 200, 195, 0.18)",
    topGlow2: "rgba(255, 200, 195, 0)",
    botLine: "#7a0d0a",
    border: "rgba(132, 18, 16, 0.76)",
  },
  blue: {
    stops: ["#8be6ff", "#3cb8f5", "#1c8ee0", "#126eb8", "#0c5694"],
    base: "#0b4e87",
    checkerV: "rgba(226, 248, 255, 0.11)",
    checkerH: "rgba(226, 248, 255, 0.075)",
    sideDark: "rgba(6, 48, 104, 0.52)",
    sideMid: "rgba(12, 68, 134, 0.18)",
    sideZero: "rgba(12, 68, 134, 0)",
    topGlow0: "rgba(226, 248, 255, 0.60)",
    topGlow1: "rgba(186, 234, 255, 0.18)",
    topGlow2: "rgba(186, 234, 255, 0)",
    botLine: "#094478",
    border: "rgba(12, 76, 130, 0.75)",
  },
};

const TOAST_PALETTES = {
  error: {
    body: ["#d6332c", "#a8181b", "#780b10"],
    rim: "#fff3da",
    outerRim: "rgba(84, 8, 10, 0.78)",
    shadow: "rgba(38, 4, 6, 0.48)",
    badgeBg: ["#fff9e8", "#ffe0b2"],
    badgeRing: "#ff8c7a",
    badgeGlyph: "#c4161c",
    textColor: "#ffffff",
    textStroke: "#52070a",
    glyph: "!",
  },
  warning: {
    body: ["#ea9215", "#c46208", "#8f3d04"],
    rim: "#fff6d6",
    outerRim: "rgba(86, 36, 2, 0.76)",
    shadow: "rgba(42, 18, 2, 0.45)",
    badgeBg: ["#fffef4", "#ffe79e"],
    badgeRing: "#ffd466",
    badgeGlyph: "#9e4302",
    textColor: "#fffdf4",
    textStroke: "#4f2002",
    glyph: "!",
  },
  info: {
    body: ["#2898eb", "#146ec2", "#0b488c"],
    rim: "#f0faff",
    outerRim: "rgba(6, 36, 78, 0.78)",
    shadow: "rgba(4, 22, 52, 0.46)",
    badgeBg: ["#ffffff", "#d9f3ff"],
    badgeRing: "#8ae2ff",
    badgeGlyph: "#0c569e",
    textColor: "#ffffff",
    textStroke: "#062a57",
    glyph: "i",
  },
  success: {
    body: ["#48c426", "#239113", "#126309"],
    rim: "#f4ffea",
    outerRim: "rgba(10, 62, 6, 0.78)",
    shadow: "rgba(6, 38, 4, 0.46)",
    badgeBg: ["#ffffff", "#d9ffc9"],
    badgeRing: "#9eff78",
    badgeGlyph: "#157a0b",
    textColor: "#ffffff",
    textStroke: "#0a3d05",
    glyph: "✓",
  },
};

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

/**
 * Tạo (và cache) thanh tiêu đề caro 3D bóng chuẩn modal "Tạo Phòng" / "Chơi Nhanh".
 * Hỗ trợ variant: "green" | "orange" | "red" | "blue".
 */
export function getModalHeaderBarTexture(scene, w, h, r, variant = "green") {
  const pal = HEADER_PALETTES[variant] || HEADER_PALETTES.green;
  const bleed = 3;
  const W = Math.round(w + bleed * 2);
  const H = Math.round(h + bleed);
  const R = Math.round(r + 2);
  const padB = 5;
  const key = `modal_hdr_v5_${variant}_${W}x${H}_r${R}`;
  if (scene.textures.exists(key)) return { key, w: W, h: H + padB, bleed };

  const DPR = 2;
  const cvs = document.createElement("canvas");
  cvs.width = W * DPR;
  cvs.height = (H + padB) * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);

  const traceTopRounded = (x, y, bw, bh, br) => {
    ctx.beginPath();
    ctx.moveTo(x + br, y);
    ctx.lineTo(x + bw - br, y);
    ctx.quadraticCurveTo(x + bw, y, x + bw, y + br);
    ctx.lineTo(x + bw, y + bh);
    ctx.lineTo(x, y + bh);
    ctx.lineTo(x, y + br);
    ctx.quadraticCurveTo(x, y, x + br, y);
    ctx.closePath();
  };

  // Bóng đổ dịu xuống nền kem bên dưới
  ctx.save();
  ctx.shadowColor = "rgba(60, 42, 10, 0.22)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1.5;
  traceTopRounded(0.5, 0.5, W - 1, H - 1, R);
  ctx.fillStyle = pal.base;
  ctx.fill();
  ctx.restore();

  // Thân bầu 3D + họa tiết caro nhẹ + viền tối bo 2 mép
  ctx.save();
  traceTopRounded(0.5, 0.5, W - 1, H - 1, R);
  const vg = ctx.createLinearGradient(0, 0.5, 0, H - 0.5);
  vg.addColorStop(0.0, pal.stops[0]);
  vg.addColorStop(0.11, pal.stops[1]);
  vg.addColorStop(0.45, pal.stops[2]);
  vg.addColorStop(0.85, pal.stops[3]);
  vg.addColorStop(1.0, pal.stops[4]);
  ctx.fillStyle = vg;
  ctx.fill();
  ctx.clip();

  const band = 23;
  ctx.fillStyle = pal.checkerV;
  for (let gx = band; gx < W; gx += band * 2) ctx.fillRect(gx, 0, band, H);
  ctx.fillStyle = pal.checkerH;
  for (let gy = band; gy < H; gy += band * 2) ctx.fillRect(0, gy, W, band);

  const sideL = ctx.createLinearGradient(0, 0, 18, 0);
  sideL.addColorStop(0, pal.sideDark);
  sideL.addColorStop(0.45, pal.sideMid);
  sideL.addColorStop(1, pal.sideZero);
  ctx.fillStyle = sideL;
  ctx.fillRect(0, 0, 18, H);

  const sideR = ctx.createLinearGradient(W - 18, 0, W, 0);
  sideR.addColorStop(0, pal.sideZero);
  sideR.addColorStop(0.55, pal.sideMid);
  sideR.addColorStop(1, pal.sideDark);
  ctx.fillStyle = sideR;
  ctx.fillRect(W - 18, 0, 18, H);

  const topGlow = ctx.createLinearGradient(0, 1, 0, 15);
  topGlow.addColorStop(0, pal.topGlow0);
  topGlow.addColorStop(0.55, pal.topGlow1);
  topGlow.addColorStop(1, pal.topGlow2);
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 1, W, 15);
  ctx.restore();

  // Đường chân dưới gọn gàng ngăn cách sạch với nền kem
  ctx.beginPath();
  ctx.moveTo(0.5, H - 0.8);
  ctx.lineTo(W - 0.5, H - 0.8);
  ctx.strokeStyle = pal.botLine;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Viền bao mảnh ngoài
  traceTopRounded(0.8, 0.8, W - 1.6, H - 1.6, R - 0.5);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, w: W, h: H + padB, bleed };
}

/**
 * Tạo (và cache) chữ tiêu đề modal kem ấm viền nâu ô-liu HiDPI 2x.
 */
export function getModalTitleTextTexture(scene, text, fontSize = 24) {
  const fs = Math.round(fontSize);
  const label = String(text || "");
  const key = `modal_title_cream_v2_${fs}_${label}`;
  const DPR = 2;
  const padX = 10;
  const padY = 8;

  if (!scene.textures.exists(key)) {
    const tmp = document.createElement("canvas").getContext("2d");
    tmp.font = `900 ${fs}px "Signika", sans-serif`;
    const tw = Math.ceil(tmp.measureText(label).width);
    const cw = tw + padX * 2;
    const ch = fs + padY * 2;

    const cvs = document.createElement("canvas");
    cvs.width = cw * DPR;
    cvs.height = ch * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);

    ctx.font = `900 ${fs}px "Signika", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    const cx = cw / 2;
    const cy = ch / 2 + 1;
    ctx.lineWidth = Math.max(3.6, fs * 0.185);
    ctx.strokeStyle = "#2d2207";
    ctx.strokeText(label, cx, cy);

    const fg = ctx.createLinearGradient(0, cy - fs * 0.48, 0, cy + fs * 0.46);
    fg.addColorStop(0.0, "#fffef5");
    fg.addColorStop(0.55, "#fff4ca");
    fg.addColorStop(1.0, "#ffe49c");
    ctx.fillStyle = fg;
    ctx.fillText(label, cx, cy);

    scene.textures.addCanvas(key, cvs);
    scene._modalTxtSizes = scene._modalTxtSizes || {};
    scene._modalTxtSizes[key] = { w: cw, h: ch };
  }

  const sz = scene._modalTxtSizes?.[key] || { w: 160, h: fs + padY * 2 };
  return { key, w: sz.w, h: sz.h };
}

/**
 * Vẽ icon 3D vector HiDPI 2x dùng trong modal mật khẩu / thông báo / xác nhận (không dùng emoji thô).
 * iconType: "lock" | "alert" | "error" | "info" | "question" | "eye_open" | "eye_closed"
 */
export function getNoticeIconTexture(scene, iconType = "alert", size = 48) {
  const sz = Math.round(size);
  const key = `notice_icon_v1_${iconType}_${sz}`;
  if (scene.textures.exists(key)) return { key, size: sz };

  const DPR = 2;
  const cvs = document.createElement("canvas");
  cvs.width = sz * DPR;
  cvs.height = sz * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const cx = sz / 2;
  const cy = sz / 2;

  if (iconType === "lock") {
    const s = sz / 48;
    ctx.save();
    ctx.scale(s, s);

    // Đổ bóng mềm
    ctx.save();
    ctx.shadowColor = "rgba(74, 38, 0, 0.30)";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2.5;

    // Gọng khóa thép bóng 3D
    ctx.beginPath();
    ctx.arc(24, 18.5, 9.5, Math.PI, 0, false);
    ctx.lineTo(33.5, 24);
    ctx.lineTo(29.5, 24);
    ctx.lineTo(29.5, 18.5);
    ctx.arc(24, 18.5, 5.5, 0, Math.PI, true);
    ctx.lineTo(18.5, 24);
    ctx.lineTo(14.5, 24);
    ctx.closePath();
    const shackleGrad = ctx.createLinearGradient(14, 9, 34, 24);
    shackleGrad.addColorStop(0, "#ffffff");
    shackleGrad.addColorStop(0.45, "#cfdce8");
    shackleGrad.addColorStop(1, "#7b8fa6");
    ctx.fillStyle = shackleGrad;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#48596e";
    ctx.stroke();

    // Thân ổ khóa vàng 3D bầu
    traceRR(ctx, 10, 21.5, 28, 21, 6.5);
    const bodyGrad = ctx.createLinearGradient(10, 21, 10, 42.5);
    bodyGrad.addColorStop(0, "#fff28a");
    bodyGrad.addColorStop(0.35, "#ffbd26");
    bodyGrad.addColorStop(0.85, "#e07b08");
    bodyGrad.addColorStop(1, "#ad5202");
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.restore();

    // Vệt sáng bóng trên thân ổ khóa
    ctx.save();
    traceRR(ctx, 11.5, 22.8, 25, 8.5, 4.5);
    const gl = ctx.createLinearGradient(0, 22.8, 0, 31.3);
    gl.addColorStop(0, "rgba(255, 255, 240, 0.65)");
    gl.addColorStop(1, "rgba(255, 255, 240, 0)");
    ctx.fillStyle = gl;
    ctx.fill();
    ctx.restore();

    // Viền nâu đồng đậm
    traceRR(ctx, 10, 21.5, 28, 21, 6.5);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#7a3b04";
    ctx.stroke();

    // Lỗ khóa nâu đậm
    ctx.fillStyle = "#5c2700";
    ctx.beginPath();
    ctx.arc(24, 30.2, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22.4, 31.4);
    ctx.lineTo(25.6, 31.4);
    ctx.lineTo(26.4, 37.2);
    ctx.lineTo(21.6, 37.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  } else if (iconType === "eye_open" || iconType === "eye_closed") {
    const s = sz / 24;
    ctx.save();
    ctx.scale(s, s);
    ctx.strokeStyle = "#7d511c";
    ctx.fillStyle = "#7d511c";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(2.5, 12);
    ctx.quadraticCurveTo(12, 4.5, 21.5, 12);
    ctx.quadraticCurveTo(12, 19.5, 2.5, 12);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(12, 12, 3.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff8e8";
    ctx.beginPath();
    ctx.arc(11, 11, 1.0, 0, Math.PI * 2);
    ctx.fill();

    if (iconType === "eye_closed") {
      ctx.strokeStyle = "#fffdf6";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(4.2, 19.2);
      ctx.lineTo(19.8, 4.8);
      ctx.stroke();

      ctx.strokeStyle = "#b5401a";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(4.2, 19.2);
      ctx.lineTo(19.8, 4.8);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Medallion 3D tròn cho alert / error / info / question
    const palettes = {
      alert: {
        stops: ["#ffea78", "#ff9e1c", "#d65d04"],
        ring: "#7d3202",
        glyph: "!",
        glyphStroke: "#6b2900",
      },
      error: {
        stops: ["#ff998c", "#ea3830", "#a61010"],
        ring: "#630808",
        glyph: "✕",
        glyphStroke: "#590606",
      },
      info: {
        stops: ["#8ce8ff", "#259af0", "#0b57a8"],
        ring: "#06356b",
        glyph: "i",
        glyphStroke: "#062c5c",
      },
      question: {
        stops: ["#ffe575", "#ff9d1c", "#cf5d06"],
        ring: "#733002",
        glyph: "?",
        glyphStroke: "#662800",
      },
    };
    const p = palettes[iconType] || palettes.alert;
    const R = sz * 0.41;

    ctx.save();
    ctx.shadowColor = "rgba(56, 30, 0, 0.30)";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    const g = ctx.createLinearGradient(0, cy - R, 0, cy + R);
    g.addColorStop(0, p.stops[0]);
    g.addColorStop(0.52, p.stops[1]);
    g.addColorStop(1, p.stops[2]);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    // Viền trắng sáng bên trong + viền đậm bên ngoài
    ctx.beginPath();
    ctx.arc(cx, cy, R - 1.8, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = p.ring;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Đốm bóng thủy tinh trên đỉnh
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy - R * 0.42, R * 0.56, R * 0.28, 0, 0, Math.PI * 2);
    const hl = ctx.createLinearGradient(0, cy - R * 0.72, 0, cy - R * 0.14);
    hl.addColorStop(0, "rgba(255, 255, 255, 0.62)");
    hl.addColorStop(1, "rgba(255, 255, 255, 0.04)");
    ctx.fillStyle = hl;
    ctx.fill();
    ctx.restore();

    // Biểu tượng chữ ở tâm
    const fs = Math.round(sz * 0.50);
    ctx.font = `900 ${fs}px "Signika", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = p.glyphStroke;
    ctx.strokeText(p.glyph, cx, cy + 1);
    ctx.fillStyle = "#fffef8";
    ctx.fillText(p.glyph, cx, cy + 1);
  }

  scene.textures.addCanvas(key, cvs);
  return { key, size: sz };
}

/**
 * Vẽ khay lõm 3D màu be ấm (giống hệt khay của "Tạo Phòng" / "Ghép Trận").
 */
export function drawRecessedBeigeTray(scene, { x, y, w, h, radius = 11, depth = 203, push = null }) {
  const g = scene.add.graphics().setDepth(depth);
  // Bóng sáng mỏng dưới đáy khay
  g.fillStyle(0xfffdf2, 0.74);
  g.fillRoundedRect(x, y + 2, w, h, radius);
  // Nền khay lõm be ấm
  g.fillGradientStyle(0xd9c293, 0xd9c293, 0xe8d7b2, 0xe8d7b2, 1);
  g.fillRoundedRect(x, y, w, h, radius);
  // Bóng đổ đỉnh bên trong tạo độ lõm 3D
  g.fillStyle(0x8a6124, 0.14);
  g.fillRoundedRect(x + 1, y + 1, w - 2, 7, { tl: Math.max(4, radius - 1), tr: Math.max(4, radius - 1), bl: 0, br: 0 });
  // Viền nâu ấm
  g.lineStyle(1.5, 0xb59155, 0.85);
  g.strokeRoundedRect(x, y, w, h, radius);
  if (typeof push === "function") push(g);
  return g;
}

/**
 * Hiển thị thanh Toast thông báo 3D đồng bộ phong cách game (thay hoàn toàn hộp đen #00000099).
 * variant: "info" | "warning" | "error" | "success"
 */
export function showGameToast(scene, message, {
  variant = "info",
  duration = 2300,
  y = null,
  depth = 650,
  onComplete = null,
} = {}) {
  if (!scene?.sys?.isActive?.()) {
    onComplete?.();
    return null;
  }

  // Gỡ toast cũ nếu đang hiện để tránh đè chữ
  if (scene._activeGameToast) {
    try { scene._activeGameToast.destroyNow?.(); } catch {}
    scene._activeGameToast = null;
  }

  const pal = TOAST_PALETTES[variant] || TOAST_PALETTES.info;
  const { width, height } = scene.scale;
  const targetY = y != null ? y : Math.round(height - 76);
  const text = String(message || "").replace(/\s+/g, " ").trim();

  const DPR = 2;
  const PAD_X = 16;
  const PAD_Y = 14;
  const MAX_W = Math.min(width - 48, 560);
  const BADGE_D = 24;
  const GAP = 10;

  // Đo kích thước chữ và co nhẹ nếu câu dài
  const mCtx = document.createElement("canvas").getContext("2d");
  let fs = 15.5;
  mCtx.font = `800 ${fs}px "Signika", sans-serif`;
  let tw = Math.ceil(mCtx.measureText(text).width);
  const innerFixed = 16 + BADGE_D + GAP + 20;
  if (tw + innerFixed > MAX_W) {
    fs = Math.max(12.5, fs * ((MAX_W - innerFixed) / Math.max(1, tw)));
    mCtx.font = `800 ${fs}px "Signika", sans-serif`;
    tw = Math.min(MAX_W - innerFixed, Math.ceil(mCtx.measureText(text).width));
  }

  const pillW = Math.max(210, Math.min(MAX_W, Math.ceil(tw + innerFixed)));
  const pillH = 42;
  const cw = pillW + PAD_X * 2;
  const ch = pillH + PAD_Y * 2;

  const key = `game_toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const cvs = document.createElement("canvas");
  cvs.width = cw * DPR;
  cvs.height = ch * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const px = PAD_X;
  const py = PAD_Y;
  const r = pillH / 2;

  // 1. Đổ bóng mềm
  ctx.save();
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = 13;
  ctx.shadowOffsetY = 5;
  traceRR(ctx, px, py, pillW, pillH, r);
  ctx.fillStyle = pal.body[2];
  ctx.fill();
  ctx.restore();

  // 2. Thân pill 3D bóng + ánh kính phía trên
  ctx.save();
  traceRR(ctx, px, py, pillW, pillH, r);
  ctx.clip();
  const bgGrad = ctx.createLinearGradient(0, py, 0, py + pillH);
  bgGrad.addColorStop(0.0, pal.body[0]);
  bgGrad.addColorStop(0.55, pal.body[1]);
  bgGrad.addColorStop(1.0, pal.body[2]);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(px, py, pillW, pillH);

  // Dải sáng kính uốn cong nửa trên
  const gloss = ctx.createLinearGradient(0, py + 1.5, 0, py + pillH * 0.50);
  gloss.addColorStop(0, "rgba(255, 255, 255, 0.36)");
  gloss.addColorStop(1, "rgba(255, 255, 255, 0.02)");
  ctx.fillStyle = gloss;
  traceRR(ctx, px + 6, py + 2.5, pillW - 12, pillH * 0.44, r - 4);
  ctx.fill();
  ctx.restore();

  // 3. Viền đôi sắc nét: viền ngoài tối + viền kem sáng chuẩn UI game
  traceRR(ctx, px - 0.6, py - 0.6, pillW + 1.2, pillH + 1.2, r + 0.6);
  ctx.strokeStyle = pal.outerRim;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  traceRR(ctx, px + 1.2, py + 1.2, pillW - 2.4, pillH - 2.4, r - 1.2);
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // 4. Huy hiệu tròn bên trái
  const bx = px + 14 + BADGE_D / 2;
  const by = py + pillH / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, BADGE_D / 2, 0, Math.PI * 2);
  const bGrad = ctx.createLinearGradient(0, by - BADGE_D / 2, 0, by + BADGE_D / 2);
  bGrad.addColorStop(0, pal.badgeBg[0]);
  bGrad.addColorStop(1, pal.badgeBg[1]);
  ctx.fillStyle = bGrad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = pal.badgeRing;
  ctx.stroke();

  ctx.font = `900 15px "Signika", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = pal.badgeGlyph;
  ctx.fillText(pal.glyph, bx, by + 0.8);
  ctx.restore();

  // 5. Nội dung thông báo
  const tx = bx + BADGE_D / 2 + GAP;
  ctx.save();
  ctx.font = `800 ${fs}px "Signika", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = pal.textStroke;
  ctx.strokeText(text, tx, by + 0.5, pillW - (tx - px) - 16);
  ctx.fillStyle = pal.textColor;
  ctx.fillText(text, tx, by + 0.5, pillW - (tx - px) - 16);
  ctx.restore();

  scene.textures.addCanvas(key, cvs);

  const baseScale = 1 / DPR;
  const img = scene.add.image(width / 2, targetY + 16, key)
    .setDepth(depth)
    .setAlpha(0)
    .setScale(baseScale * 0.92);

  let destroyed = false;
  let timer = null;

  const cleanup = (invokeCb = false) => {
    if (destroyed) return;
    destroyed = true;
    scene.events.off("shutdown", onShutdown);
    if (timer) { try { timer.remove(false); } catch {} timer = null; }
    if (scene._activeGameToast === handle) scene._activeGameToast = null;
    try { scene.tweens.killTweensOf(img); } catch {}
    try { img.destroy(); } catch {}
    try { if (scene.textures.exists(key)) scene.textures.remove(key); } catch {}
    if (invokeCb) onComplete?.();
  };
  const onShutdown = () => cleanup(false);
  scene.events.once("shutdown", onShutdown);

  const handle = { img, destroyNow: () => cleanup(false) };
  scene._activeGameToast = handle;

  scene.tweens.add({
    targets: img,
    alpha: 1,
    y: targetY,
    scaleX: baseScale,
    scaleY: baseScale,
    duration: 210,
    ease: "Back.easeOut",
    onComplete: () => {
      if (destroyed) return;
      timer = scene.time.delayedCall(duration, () => {
        if (destroyed) return;
        scene.tweens.add({
          targets: img,
          alpha: 0,
          y: targetY - 10,
          duration: 260,
          ease: "Quad.easeIn",
          onComplete: () => cleanup(true),
        });
      });
    },
  });

  return handle;
}

/**
 * Hộp thoại Thông Báo / Xác Nhận kem lanh 3D đồng bộ toàn game.
 * Không ghi đè scene._modalGroup nên xếp tầng an toàn phía trên mọi modal đang mở.
 */
export function showGameAlertModal(scene, {
  title = "Thông Báo",
  message = "",
  variant = "orange",
  icon = "alert",
  iconTexture = null,
  okLabel = "Đã hiểu",
  okVariant = "orange",
  cancelLabel = null,
  cancelVariant = "blue",
  onOk = null,
  onCancel = null,
  depth = 240,
  closeOnOutside = true,
  width: customW = null,
} = {}) {
  if (!scene?.sys?.isActive?.()) return null;

  // Đóng thông báo cũ nếu đang mở để tránh chồng 2 lớp alert
  if (scene._activeNoticeDismiss) {
    try { scene._activeNoticeDismiss(false); } catch {}
    scene._activeNoticeDismiss = null;
  }

  const { width, height } = scene.scale;
  const D = depth;
  const hasCancel = Boolean(cancelLabel);
  const customIcon = iconTexture && scene.textures.exists(iconTexture) ? iconTexture : null;
  const hasIcon = Boolean(customIcon || icon);
  const modalW = customW || (hasCancel ? 372 : 356);
  const HDR_H = 42;
  const R = 18;
  const trayPadX = 20;
  const trayW = modalW - trayPadX * 2;
  const iconColW = hasIcon ? 50 : 0;
  const wrapW = trayW - 26 - iconColW;

  // Đo chiều cao message trước để khung luôn cân đối, không bị chật chữ
  const msgStyle = {
    fontFamily: "Signika",
    fontSize: "14.5px",
    color: "#522a06",
    fontStyle: "bold",
    align: hasIcon ? "left" : "center",
    lineSpacing: 4,
    wordWrap: { width: wrapW, useAdvancedWrap: true },
  };
  const probe = scene.add.text(-9999, -9999, String(message || ""), msgStyle);
  const msgH = Math.max(32, Math.ceil(probe.height));
  probe.destroy();

  const trayH = Math.max(64, msgH + 22);
  const modalH = HDR_H + 14 + trayH + 14 + 38 + 20;
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2);
  const px = Math.round(cx - modalW / 2);
  const py = Math.round(cy - modalH / 2);

  const allObjs = [];
  const addObj = (o) => { allObjs.push(o); return o; };

  // Dimmer + chặn click xuyên xuống dưới
  const dim = addObj(scene.add.graphics().setDepth(D));
  dim.fillStyle(0x000000, 0.56);
  dim.fillRect(0, 0, width, height);
  dim.setAlpha(0);
  scene.tweens.add({ targets: dim, alpha: 1, duration: 170 });

  const blocker = addObj(
    scene.add.zone(cx, cy, width, height).setInteractive().setDepth(D)
  );

  // Panel kem vân lanh chuẩn UI game
  const panelImg = drawCreamBoxPanel(scene, {
    left: px,
    top: py,
    width: modalW,
    height: modalH,
    radius: R,
    depth: D + 1,
    push: addObj,
  });

  // Thanh tiêu đề 3D caro bóng
  const hdr = getModalHeaderBarTexture(scene, modalW, HDR_H, R, variant);
  const hdrImg = addObj(
    scene.add.image(cx, py - hdr.bleed, hdr.key)
      .setOrigin(0.5, 0)
      .setDisplaySize(hdr.w, hdr.h)
      .setDepth(D + 2)
  );

  // Chữ tiêu đề kem ấm viền nâu ô-liu
  const titleTex = getModalTitleTextTexture(scene, title, 20);
  const titleImg = addObj(
    scene.add.image(cx, py + HDR_H / 2, titleTex.key)
      .setOrigin(0.5)
      .setDisplaySize(titleTex.w, titleTex.h)
      .setDepth(D + 5)
  );

  // Khay lõm 3D màu be ấm chứa nội dung thông báo
  const trayX = px + trayPadX;
  const trayY = py + HDR_H + 14;
  const trayCY = trayY + trayH / 2;
  drawRecessedBeigeTray(scene, {
    x: trayX,
    y: trayY,
    w: trayW,
    h: trayH,
    radius: 11,
    depth: D + 3,
    push: addObj,
  });

  if (hasIcon) {
    const iconKey = customIcon || getNoticeIconTexture(scene, icon, 38).key;
    addObj(
      scene.add.image(trayX + 32, trayCY, iconKey)
        .setDisplaySize(38, 38)
        .setDepth(D + 4)
    );
  }

  addObj(
    scene.add.text(
      hasIcon ? trayX + 60 : cx,
      trayCY,
      String(message || ""),
      msgStyle
    )
      .setOrigin(hasIcon ? 0 : 0.5, 0.5)
      .setDepth(D + 4)
  );

  let closed = false;
  const cleanup = () => {
    window.removeEventListener("keydown", onKey);
    scene.events.off("shutdown", onShutdown);
    if (scene._activeNoticeDismiss === dismiss) scene._activeNoticeDismiss = null;
    allObjs.splice(0).forEach((o) => { try { o?.destroy?.(); } catch {} });
  };
  const onShutdown = () => {
    closed = true;
    cleanup();
  };

  const dismiss = (cb = null) => {
    if (closed) return;
    closed = true;
    window.removeEventListener("keydown", onKey);
    allObjs.forEach((o) => o?.disableInteractive?.());
    scene.tweens.add({
      targets: dim,
      alpha: 0,
      duration: 130,
      onComplete: () => {
        cleanup();
        if (typeof cb === "function") cb();
      },
    });
    const fadeTargets = allObjs.filter((o) => o && o !== dim && typeof o.setAlpha === "function");
    scene.tweens.add({
      targets: fadeTargets,
      alpha: 0,
      duration: 110,
      ease: "Quad.easeIn",
    });
  };

  const onKey = (e) => {
    if (closed) return;
    if (e.key === "Escape") {
      e.preventDefault();
      dismiss(hasCancel ? onCancel : onOk);
    } else if (e.key === "Enter" && !hasCancel) {
      e.preventDefault();
      dismiss(onOk);
    }
  };
  window.addEventListener("keydown", onKey);
  scene.events.once("shutdown", onShutdown);
  scene._activeNoticeDismiss = dismiss;

  // Nút đóng X đỏ bóng ở góc trên phải
  const closeKey = scene.textures.exists("close_btn")
    ? "close_btn"
    : (scene.textures.exists("close") ? "close" : null);
  if (closeKey) {
    const closeR = 17;
    const closeX = px + modalW - 3;
    const closeY = py + 3;
    const closeImg = addObj(
      scene.add.image(closeX, closeY, closeKey)
        .setDisplaySize(closeR * 2.15, closeR * 2.15)
        .setDepth(D + 6)
    );
    const closeZone = addObj(
      scene.add.zone(closeX, closeY, closeR * 2.4, closeR * 2.4)
        .setInteractive({ cursor: "pointer" })
        .setDepth(D + 7)
    );
    closeZone.on("pointerover", () => closeImg.setDisplaySize(closeR * 2.28, closeR * 2.28));
    closeZone.on("pointerout", () => closeImg.setDisplaySize(closeR * 2.15, closeR * 2.15));
    closeZone.on("pointerdown", () => dismiss(hasCancel ? onCancel : onOk));
  }

  if (closeOnOutside) {
    blocker.on("pointerdown", (p) => {
      const inside = p.x >= px && p.x <= px + modalW && p.y >= py && p.y <= py + modalH;
      if (!inside) dismiss(hasCancel ? onCancel : onOk);
    });
  }

  // Nút hành động 3D Candy Pill
  const btnY = py + modalH - 36;
  if (hasCancel) {
    const okBtn = createCandyPillButton(scene, {
      x: cx - 68,
      y: btnY,
      w: 124,
      h: 38,
      label: okLabel,
      variant: okVariant,
      depth: D + 5,
      zoneDepth: D + 7,
      onClick: () => dismiss(onOk),
    });
    okBtn.objects.forEach(addObj);

    const cancelBtn = createCandyPillButton(scene, {
      x: cx + 68,
      y: btnY,
      w: 118,
      h: 38,
      label: cancelLabel,
      variant: cancelVariant,
      depth: D + 5,
      zoneDepth: D + 7,
      onClick: () => dismiss(onCancel),
    });
    cancelBtn.objects.forEach(addObj);
  } else {
    const okBtn = createCandyPillButton(scene, {
      x: cx,
      y: btnY,
      w: 138,
      h: 38,
      label: okLabel,
      variant: okVariant,
      depth: D + 5,
      zoneDepth: D + 7,
      onClick: () => dismiss(onOk),
    });
    okBtn.objects.forEach(addObj);
  }

  return { dismiss };
}
