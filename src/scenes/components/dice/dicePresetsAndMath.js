// =============================================================================
// src/scenes/components/dice/dicePresetsAndMath.js — 3D Dice Geometry, Palettes & Face Textures
// =============================================================================
export const DICE_SKINS = {
  ruby: {
    label: "Hồng Ngọc",
    outline: "#580614",
    bodyLight: "#ff9b70", bodyMid: "#ef233c", bodyDark: "#800f2f",
    swirlA: "rgba(255,214,153,0.36)", swirlB: "rgba(89,13,34,0.38)",
    pipFill: "#fff8f0", pipStroke: "#590d22", pipOne: "#fef08a",
  },
  jade: {
    label: "Ngọc Bích",
    outline: "#073b32",
    bodyLight: "#8ef7d8", bodyMid: "#14b89a", bodyDark: "#065f52",
    swirlA: "rgba(180,255,232,0.34)", swirlB: "rgba(4,78,66,0.34)",
    pipFill: "#f8fffd", pipStroke: "#064e43", pipOne: "#fef08a",
  },
  ocean: {
    label: "Đại Dương",
    outline: "#082552",
    bodyLight: "#93e5ff", bodyMid: "#0ea5e9", bodyDark: "#1d3a8a",
    swirlA: "rgba(210,245,255,0.36)", swirlB: "rgba(15,35,105,0.35)",
    pipFill: "#ffffff", pipStroke: "#0c2d5e", pipOne: "#fde047",
  },
  amber: {
    label: "Hổ Phách",
    outline: "#6b2900",
    bodyLight: "#fff08a", bodyMid: "#f59e0b", bodyDark: "#c2410c",
    swirlA: "rgba(255,250,200,0.40)", swirlB: "rgba(154,52,18,0.34)",
    pipFill: "#fffdf5", pipStroke: "#7c2d12", pipOne: "#ffffff",
  },
  ivory: {
    label: "Ngà Trắng",
    outline: "#6e6a63",
    bodyLight: "#ffffff", bodyMid: "#eceae4", bodyDark: "#bab6ad",
    swirlA: "rgba(255,255,255,0.55)", swirlB: "rgba(160,155,146,0.18)",
    pipFill: "#1a1a1a", pipStroke: "#44403c", pipOne: "#dc2626",
  },
};

export const PIP_COORDS = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
  6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
};

export const CORE_VERTS = [
  [-1, -1, -1], [ 1, -1, -1], [ 1,  1, -1], [-1,  1, -1],
  [-1, -1,  1], [ 1, -1,  1], [ 1,  1,  1], [-1,  1,  1],
];

export const CUBE_FACES = [
  { num: 1, verts: [[-1, -1,  1], [ 1, -1,  1], [ 1,  1,  1], [-1,  1,  1]] },
  { num: 6, verts: [[ 1, -1, -1], [-1, -1, -1], [-1,  1, -1], [ 1,  1, -1]] },
  { num: 2, verts: [[-1,  1,  1], [ 1,  1,  1], [ 1,  1, -1], [-1,  1, -1]] },
  { num: 5, verts: [[-1, -1, -1], [ 1, -1, -1], [ 1, -1,  1], [-1, -1,  1]] },
  { num: 3, verts: [[ 1, -1,  1], [ 1, -1, -1], [ 1,  1, -1], [ 1,  1,  1]] },
  { num: 4, verts: [[-1, -1, -1], [-1, -1,  1], [-1,  1,  1], [-1,  1, -1]] },
];

export const FACE_TARGET_ROT = {
  1: { rx: 0,           ry: 0 },
  6: { rx: Math.PI,     ry: 0 },
  2: { rx: Math.PI / 2, ry: 0 },
  5: { rx: -Math.PI/2,  ry: 0 },
  3: { rx: 0,           ry: -Math.PI / 2 },
  4: { rx: 0,           ry: Math.PI / 2 },
};

export function rotPoint(v, rx, ry, rz) {
  let [x, y, z] = v;
  const cy = Math.cos(rx), sy = Math.sin(rx);
  let y1 = y * cy - z * sy, z1 = y * sy + z * cy;
  y = y1; z = z1;
  const cx = Math.cos(ry), sx = Math.sin(ry);
  let x1 = x * cx + z * sx, z2 = -x * sx + z * cx;
  x = x1; z = z2;
  const cz = Math.cos(rz), sz = Math.sin(rz);
  return [x * cz - y * sz, x * sz + y * cz, z];
}

export function convexHull(points) {
  const pts = points.slice().sort((a, b) => a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]);
  if (pts.length <= 2) return pts;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

export const DICE_BTN_PRESETS = [
  { id: "gold",   label: "Vàng Hoàng Kim",  top: "#fff799", mid: "#ffd426", bot: "#cc7400" },
  { id: "cyan",   label: "Xanh Ngọc Cyan",  top: "#a5f3fc", mid: "#22d3ee", bot: "#0369a1" },
  { id: "ruby",   label: "Đỏ Hồng Ngọc",    top: "#fecaca", mid: "#ef4444", bot: "#991b1b" },
  { id: "violet", label: "Tím Vũ Trụ",      top: "#e9d5ff", mid: "#a855f7", bot: "#581c87" },
  { id: "jade",   label: "Xanh Ngọc Bích",  top: "#a7f3d0", mid: "#10b981", bot: "#065f46" },
];

export const DICE_ARC_PRESETS = [
  { id: "classic", label: "Chuẩn (Xanh → Vàng → Đỏ)", start: "#34d399", mid: "#facc15", end: "#f43f5e" },
  { id: "frost",   label: "Băng Tuyết (Cyan → Tím)",  start: "#67e8f9", mid: "#3b82f6", end: "#a855f7" },
  { id: "flame",   label: "Hỏa Long (Vàng → Cam → Đỏ)", start: "#fde047", mid: "#fb923c", end: "#dc2626" },
  { id: "neon",    label: "Neon (Hồng → Tím → Cyan)", start: "#f472b6", mid: "#a855f7", end: "#22d3ee" },
];

export const DICE_THROW_DIRS = [
  { id: "top_right",     label: "Trên-Phải → Giữa",   s1: [0.88, 0.12], s2: [0.94, 0.20] },
  { id: "top_left",      label: "Trên-Trái → Giữa",   s1: [0.12, 0.12], s2: [0.06, 0.20] },
  { id: "bottom_right",  label: "Dưới-Phải → Giữa",   s1: [0.88, 0.84], s2: [0.94, 0.76] },
  { id: "bottom_left",   label: "Dưới-Trái → Giữa",   s1: [0.12, 0.84], s2: [0.06, 0.76] },
  { id: "bottom_center", label: "Từ Dưới Bay Lên",     s1: [0.45, 0.88], s2: [0.55, 0.88] },
];

export const DEFAULT_DICE_CONFIG = {
  dice_skin: "ruby",
  dice_custom_light: "#ff9b70",
  dice_custom_mid: "#ef233c",
  dice_custom_dark: "#800f2f",
  dice_custom_pip: "#fff8f0",
  btn_color_top: "#fff799",
  btn_color_mid: "#ffd426",
  btn_color_bot: "#cc7400",
  arc_color_start: "#34d399",
  arc_color_mid: "#facc15",
  arc_color_end: "#f43f5e",
  throw_dir: "top_right",
  land_x: 0.508,
  land_y: 0.435,
  land_spread: 36,
  die1_dx: -36,
  die1_dy: -18,
  die2_dx: 36,
  die2_dy: 18,
  dice_scale: 1.0,
};

export function darkenHex(hex, factor = 0.65) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!m) return "#553300";
  const n = parseInt(m[1], 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function resolveDiceSkinPalette(cfg = {}) {
  const key = cfg.dice_skin || "ruby";
  if (key !== "custom" && DICE_SKINS[key]) return DICE_SKINS[key];
  const dark = cfg.dice_custom_dark || "#800f2f";
  return {
    label: "Tùy chỉnh",
    outline: darkenHex(dark, 0.58),
    bodyLight: cfg.dice_custom_light || "#ff9b70",
    bodyMid:   cfg.dice_custom_mid   || "#ef233c",
    bodyDark:  dark,
    swirlA: "rgba(255,255,255,0.34)",
    swirlB: "rgba(0,0,0,0.28)",
    pipFill:   cfg.dice_custom_pip || "#fff8f0",
    pipStroke: darkenHex(dark, 0.52),
    pipOne:    "#fef08a",
  };
}

export function buildDiceFaceTextures(skinKeyOrPalette) {
  const s = typeof skinKeyOrPalette === "string"
    ? (DICE_SKINS[skinKeyOrPalette] || DICE_SKINS.ruby)
    : (skinKeyOrPalette || DICE_SKINS.ruby);
  const isIvory = skinKeyOrPalette === "ivory";
  const map = {};
  for (let n = 1; n <= 6; n++) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const g = c.getContext("2d");

    const bg = g.createLinearGradient(8, 8, 120, 120);
    bg.addColorStop(0, s.bodyLight);
    bg.addColorStop(0.48, s.bodyMid);
    bg.addColorStop(1, s.bodyDark);
    g.fillStyle = bg;
    g.beginPath();
    if (g.roundRect) g.roundRect(4, 4, 120, 120, 26);
    else g.rect(4, 4, 120, 120);
    g.fill();

    // Marble swirls & glossy sheen
    g.save();
    g.beginPath();
    if (g.roundRect) g.roundRect(4, 4, 120, 120, 26);
    else g.rect(4, 4, 120, 120);
    g.clip();
    g.fillStyle = s.swirlA;
    g.beginPath(); g.ellipse(38, 28, 56, 22, -0.45, 0, Math.PI * 2); g.fill();
    g.fillStyle = s.swirlB;
    g.beginPath(); g.ellipse(92, 98, 54, 24, -0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = s.swirlA;
    g.beginPath(); g.ellipse(98, 34, 34, 14, 0.55, 0, Math.PI * 2); g.fill();

    const gloss = g.createLinearGradient(0, 4, 0, 56);
    gloss.addColorStop(0, "rgba(255,255,255,0.45)");
    gloss.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gloss;
    g.beginPath(); g.ellipse(64, 22, 48, 18, 0, 0, Math.PI * 2); g.fill();
    g.restore();

    // Carved 3D pips
    const pips = PIP_COORDS[n];
    const pipR = n === 1 ? 15.5 : 11.2;
    for (const [px, py] of pips) {
      const cx = 14 + px * 100;
      const cy = 14 + py * 100;
      g.beginPath();
      g.arc(cx, cy + 1.2, pipR + 1.4, 0, Math.PI * 2);
      g.fillStyle = "rgba(255,255,255,0.32)";
      g.fill();

      g.beginPath();
      g.arc(cx, cy, pipR, 0, Math.PI * 2);
      g.fillStyle = n === 1 ? s.pipOne : s.pipFill;
      g.fill();
      g.lineWidth = 2.6;
      g.strokeStyle = s.pipStroke;
      g.stroke();

      g.beginPath();
      g.arc(cx - pipR * 0.26, cy - pipR * 0.26, pipR * 0.24, 0, Math.PI * 2);
      g.fillStyle = isIvory && n !== 1 ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.62)";
      g.fill();
    }

    map[n] = c;
  }
  return map;
}

