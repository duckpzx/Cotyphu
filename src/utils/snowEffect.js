/**
 * snowEffect.js — Hệ thống hiệu ứng Thời Tiết & Sự Kiện Việt Nam toàn game (mọi Scene trong #root-game)
 * Đồng bộ real-time qua /api/weather-config & Socket.IO "weather:updated":
 *  - Cơ bản: "none", "snow", "peach", "both"
 *  - Sự kiện Việt Nam: "tet", "national", "midautumn", "womens", "lotus", "teachers"
 */

const SNOW_LS_KEY = "setting_snow_enabled";

export const WEATHER_MODES = [
  { id: "none",      group: "basic", label: "Tắt hiệu ứng",                desc: "Không hiển thị hạt rơi trên mọi Scene" },
  { id: "snow",      group: "basic", label: "Tuyết Rơi (Giáng Sinh)",      desc: "Tinh thể tuyết 6 cánh xoay nhẹ + hạt tuyết bokeh 3 tầng" },
  { id: "peach",     group: "basic", label: "Hoa Đào (Xuân Miền Bắc)",     desc: "Cánh hoa đào lật 3D mềm + bông đào 5 cánh nhụy vàng" },
  { id: "both",      group: "basic", label: "Kết Hợp Tuyết & Hoa Đào",     desc: "Tuyết rơi lung linh hòa quyện cùng cánh hoa đào" },
  { id: "tet",       group: "event", label: "Tết Nguyên Đán",              desc: "Hoa mai vàng 5 cánh + Bao lì xì đỏ viền vàng + Pháo hoa kim tuyến" },
  { id: "national",  group: "event", label: "Giải Phóng 30/4 & Quốc Khánh 2/9", desc: "Cờ đỏ sao vàng mini bay phấp phới + Sao vàng + Pháo hoa lễ hội" },
  { id: "midautumn", group: "event", label: "Tết Trung Thu (Rằm Tháng 8)", desc: "Đèn lồng đỏ vàng thả bay lên trời + Đèn ông sao + Hạt ánh trăng" },
  { id: "womens",    group: "event", label: "Phụ Nữ 8/3 & 20/10",          desc: "Cánh hoa hồng đỏ & hồng phấn xoay theo gió + Trái tim ánh kim" },
  { id: "lotus",     group: "event", label: "Hoa Sen & Mùa Thu Hà Nội",    desc: "Cánh hoa sen hồng thanh tao + Lá vàng mùa thu chao lượn" },
  { id: "teachers",  group: "event", label: "Ngày Nhà Giáo Việt Nam 20/11", desc: "Hoa hướng dương tri ân + Trang sách mở + Hạt ánh sáng tri thức" },
];

const VALID_MODE_SET = new Set(WEATHER_MODES.map(m => m.id));

// ── OFFSCREEN SPRITE GENERATORS (vẽ 1 lần, render 30fps siêu nhẹ GPU) ──

function drawStarPath(g, cx, cy, spikes, outerR, innerR) {
  g.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
}

function createCrystalSprite(size) {
  const c = document.createElement("canvas");
  const pad = Math.ceil(size * 0.45);
  const full = size + pad * 2;
  c.width = full; c.height = full;
  const g = c.getContext("2d");
  const cx = full / 2;
  const r = size * 0.48;

  g.save();
  g.translate(cx, cx);
  g.strokeStyle = "rgba(255, 255, 255, 0.96)";
  g.fillStyle = "rgba(255, 255, 255, 0.96)";
  g.shadowColor = "rgba(186, 232, 255, 0.95)";
  g.shadowBlur = Math.max(4, size * 0.35);
  g.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i * Math.PI) / 3);
    g.lineWidth = Math.max(1.1, size * 0.08);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.stroke();
    g.lineWidth = Math.max(0.85, size * 0.055);
    const b1 = -r * 0.46, b2 = -r * 0.74, w1 = r * 0.25, w2 = r * 0.18;
    g.beginPath();
    g.moveTo(0, b1); g.lineTo(-w1, b1 - w1 * 0.85);
    g.moveTo(0, b1); g.lineTo( w1, b1 - w1 * 0.85);
    g.moveTo(0, b2); g.lineTo(-w2, b2 - w2 * 0.85);
    g.moveTo(0, b2); g.lineTo( w2, b2 - w2 * 0.85);
    g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, Math.max(1.2, size * 0.11), 0, Math.PI * 2); g.fill();
  g.restore();
  return c;
}

function createSoftFlakeSprite(size) {
  const c = document.createElement("canvas");
  const full = Math.max(12, Math.ceil(size * 2.2));
  c.width = full; c.height = full;
  const g = c.getContext("2d");
  const cx = full / 2;
  const grad = g.createRadialGradient(cx, cx, 0, cx, cx, cx);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
  grad.addColorStop(0.4, "rgba(232, 246, 255, 0.78)");
  grad.addColorStop(0.75, "rgba(190, 228, 255, 0.24)");
  grad.addColorStop(1, "rgba(190, 228, 255, 0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, full, full);
  return c;
}

function createPetalSprite(palette) {
  const c = document.createElement("canvas");
  c.width = 48; c.height = 48;
  const g = c.getContext("2d");
  g.translate(24, 24);
  g.shadowColor = palette.glow;
  g.shadowBlur = 7;

  const grad = g.createRadialGradient(-2, -4, 1, 0, 2, 18);
  grad.addColorStop(0, palette.light);
  grad.addColorStop(0.55, palette.mid);
  grad.addColorStop(1, palette.deep);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, 14);
  g.bezierCurveTo(-13, 6, -14, -10, -4, -15);
  g.quadraticCurveTo(0, -11, 0, -9);
  g.quadraticCurveTo(0, -11, 4, -15);
  g.bezierCurveTo(14, -10, 13, 6, 0, 14);
  g.closePath();
  g.fill();

  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, 11); g.quadraticCurveTo(-1, 0, 0, -7);
  g.stroke();
  return c;
}

function createBlossomSprite() {
  const c = document.createElement("canvas");
  c.width = 56; c.height = 56;
  const g = c.getContext("2d");
  g.translate(28, 28);
  g.shadowColor = "rgba(255, 130, 175, 0.75)";
  g.shadowBlur = 8;
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate((i * Math.PI * 2) / 5);
    const grad = g.createRadialGradient(0, -4, 1, 0, -10, 12);
    grad.addColorStop(0, "#fff0f5"); grad.addColorStop(0.5, "#ff8fb8"); grad.addColorStop(1, "#e84a86");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, -1);
    g.bezierCurveTo(-8, -5, -8, -16, -2, -18);
    g.quadraticCurveTo(0, -15, 2, -18);
    g.bezierCurveTo(8, -16, 8, -5, 0, -1);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.shadowBlur = 0;
  g.fillStyle = "#fde047";
  g.beginPath(); g.arc(0, 0, 3.2, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    g.fillStyle = "#fff7ed";
    g.beginPath(); g.arc(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 1.1, 0, Math.PI * 2); g.fill();
  }
  return c;
}

function createGlowSprite(inner, mid, outer) {
  const c = document.createElement("canvas");
  c.width = 28; c.height = 28;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(14, 14, 0, 14, 14, 14);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.45, mid);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 28, 28);
  return c;
}

// ── TẾT NGUYÊN ĐÁN: Hoa Mai vàng + Bao Lì Xì ──
function createMaiSprite() {
  const c = document.createElement("canvas");
  c.width = 56; c.height = 56;
  const g = c.getContext("2d");
  g.translate(28, 28);
  g.shadowColor = "rgba(250, 204, 21, 0.75)";
  g.shadowBlur = 8;
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate((i * Math.PI * 2) / 5);
    const grad = g.createRadialGradient(0, -5, 1, 0, -11, 13);
    grad.addColorStop(0, "#fef9c3");
    grad.addColorStop(0.5, "#fde047");
    grad.addColorStop(1, "#eab308");
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(0, -11, 7.2, 10.2, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.shadowBlur = 0;
  g.fillStyle = "#ea580c";
  g.beginPath(); g.arc(0, 0, 4.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fef08a";
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    g.beginPath(); g.arc(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 1.3, 0, Math.PI * 2); g.fill();
  }
  return c;
}

function createLixiSprite() {
  const c = document.createElement("canvas");
  c.width = 52; c.height = 60;
  const g = c.getContext("2d");
  g.translate(26, 30);
  g.shadowColor = "rgba(220, 38, 38, 0.65)";
  g.shadowBlur = 7;
  const w = 28, h = 40;
  g.fillStyle = "#dc2626";
  g.strokeStyle = "#facc15";
  g.lineWidth = 2;
  g.beginPath();
  if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, 4);
  else g.rect(-w / 2, -h / 2, w, h);
  g.fill();
  g.stroke();
  g.shadowBlur = 0;
  g.beginPath();
  g.moveTo(-w / 2, -h * 0.16);
  g.quadraticCurveTo(0, h * 0.12, w / 2, -h * 0.16);
  g.stroke();
  g.fillStyle = "#fde047";
  g.beginPath(); g.arc(0, 0, 5.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#dc2626";
  g.fillRect(-1.8, -1.8, 3.6, 3.6);
  return c;
}

// ── 30/4 & 2/9: Cờ Đỏ Sao Vàng + Sao Vàng + Confetti ──
function createFlagSprite() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 48;
  const g = c.getContext("2d");
  g.translate(32, 24);
  g.shadowColor = "rgba(218, 37, 29, 0.55)";
  g.shadowBlur = 7;
  const w = 44, h = 29;
  g.fillStyle = "#da251d";
  g.beginPath();
  g.moveTo(-w / 2, -h / 2);
  g.quadraticCurveTo(0, -h / 2 - 4, w / 2, -h / 2 + 2);
  g.lineTo(w / 2, h / 2 + 2);
  g.quadraticCurveTo(0, h / 2 - 4, -w / 2, h / 2);
  g.closePath();
  g.fill();
  g.shadowColor = "rgba(255, 255, 0, 0.7)";
  g.shadowBlur = 5;
  drawStarPath(g, 0, 0, 5, 9.5, 3.9);
  g.fillStyle = "#ffff00";
  g.fill();
  return c;
}

function createGoldStarSprite() {
  const c = document.createElement("canvas");
  c.width = 48; c.height = 48;
  const g = c.getContext("2d");
  g.translate(24, 24);
  g.shadowColor = "rgba(253, 224, 71, 0.85)";
  g.shadowBlur = 9;
  drawStarPath(g, 0, 0, 5, 16, 6.8);
  g.fillStyle = "#fde047";
  g.fill();
  return c;
}

function createConfettiSprite(color) {
  const c = document.createElement("canvas");
  c.width = 32; c.height = 20;
  const g = c.getContext("2d");
  g.fillStyle = color;
  g.fillRect(4, 5, 24, 10);
  return c;
}

// ── TRUNG THU: Đèn Lồng bay lên + Đèn Ông Sao ──
function createLanternSprite() {
  const c = document.createElement("canvas");
  c.width = 56; c.height = 68;
  const g = c.getContext("2d");
  g.translate(28, 30);
  const grad = g.createRadialGradient(0, -2, 2, 0, 0, 22);
  grad.addColorStop(0, "#fff7c2");
  grad.addColorStop(0.45, "#ff8c00");
  grad.addColorStop(1, "#dc2626");
  g.shadowColor = "rgba(255, 165, 0, 0.9)";
  g.shadowBlur = 12;
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2); g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = "rgba(254, 240, 138, 0.45)";
  g.lineWidth = 1;
  g.beginPath(); g.ellipse(0, 0, 7, 19, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#facc15";
  g.fillRect(-7, -21, 14, 3.5);
  g.fillRect(-6, 18, 12, 3.2);
  g.strokeStyle = "#fde047";
  g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(0, 21); g.lineTo(0, 32); g.stroke();
  return c;
}

function createStarLanternSprite() {
  const c = document.createElement("canvas");
  c.width = 56; c.height = 56;
  const g = c.getContext("2d");
  g.translate(28, 28);
  g.shadowColor = "rgba(255, 200, 60, 0.85)";
  g.shadowBlur = 10;
  drawStarPath(g, 0, 0, 5, 18, 7.6);
  g.fillStyle = "#ff595e";
  g.fill();
  g.strokeStyle = "#fde047";
  g.lineWidth = 2;
  g.stroke();
  g.beginPath(); g.arc(0, 0, 18, 0, Math.PI * 2); g.stroke();
  return c;
}

// ── 8/3 & 20/10: Hoa Hồng + Trái Tim ──
function createRosePetalSprite(colorA, colorB) {
  const c = document.createElement("canvas");
  c.width = 48; c.height = 48;
  const g = c.getContext("2d");
  g.translate(24, 24);
  g.shadowColor = "rgba(244, 63, 94, 0.5)";
  g.shadowBlur = 6;
  const grad = g.createRadialGradient(-3, -4, 1, 0, 2, 18);
  grad.addColorStop(0, colorA);
  grad.addColorStop(1, colorB);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, -15);
  g.bezierCurveTo(17, -12, 15, 12, 0, 16);
  g.bezierCurveTo(-15, 12, -17, -12, 0, -15);
  g.fill();
  return c;
}

function createHeartSprite() {
  const c = document.createElement("canvas");
  c.width = 48; c.height = 48;
  const g = c.getContext("2d");
  g.translate(24, 25);
  g.shadowColor = "rgba(244, 114, 182, 0.75)";
  g.shadowBlur = 9;
  g.fillStyle = "#f472b6";
  g.beginPath();
  g.moveTo(0, 12);
  g.bezierCurveTo(-22, -4, -14, -22, 0, -8);
  g.bezierCurveTo(14, -22, 22, -4, 0, 12);
  g.fill();
  return c;
}

// ── HOA SEN & MÙA THU: Cánh Sen hồng + Lá Vàng ──
function createLotusPetalSprite() {
  const c = document.createElement("canvas");
  c.width = 48; c.height = 56;
  const g = c.getContext("2d");
  g.translate(24, 28);
  g.shadowColor = "rgba(244, 114, 182, 0.55)";
  g.shadowBlur = 7;
  const grad = g.createLinearGradient(0, -18, 0, 18);
  grad.addColorStop(0, "#ec4899");
  grad.addColorStop(0.55, "#fbcfe8");
  grad.addColorStop(1, "#fff1f2");
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, -19);
  g.quadraticCurveTo(15, 0, 0, 19);
  g.quadraticCurveTo(-15, 0, 0, -19);
  g.fill();
  return c;
}

function createAutumnLeafSprite(colorA, colorB) {
  const c = document.createElement("canvas");
  c.width = 48; c.height = 56;
  const g = c.getContext("2d");
  g.translate(24, 28);
  const grad = g.createLinearGradient(0, -18, 0, 18);
  grad.addColorStop(0, colorA);
  grad.addColorStop(1, colorB);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, -19);
  g.quadraticCurveTo(15, -3, 0, 19);
  g.quadraticCurveTo(-15, -3, 0, -19);
  g.fill();
  g.strokeStyle = "rgba(254, 243, 199, 0.65)";
  g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(0, -15); g.lineTo(0, 16); g.stroke();
  return c;
}

// ── 20/11: Hoa Hướng Dương + Trang Sách Tri Thức ──
function createSunflowerSprite() {
  const c = document.createElement("canvas");
  c.width = 56; c.height = 56;
  const g = c.getContext("2d");
  g.translate(28, 28);
  g.shadowColor = "rgba(250, 204, 21, 0.65)";
  g.shadowBlur = 7;
  for (let i = 0; i < 10; i++) {
    g.save();
    g.rotate((i * Math.PI * 2) / 10);
    g.fillStyle = i % 2 === 0 ? "#facc15" : "#fbbf24";
    g.beginPath();
    g.ellipse(0, -12, 4.8, 9.5, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.shadowBlur = 0;
  g.fillStyle = "#78350f";
  g.beginPath(); g.arc(0, 0, 7.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#b45309";
  g.beginPath(); g.arc(0, 0, 4.2, 0, Math.PI * 2); g.fill();
  return c;
}

function createBookSprite() {
  const c = document.createElement("canvas");
  c.width = 56; c.height = 44;
  const g = c.getContext("2d");
  g.translate(28, 22);
  g.shadowColor = "rgba(253, 224, 71, 0.65)";
  g.shadowBlur = 7;
  const w = 36, h = 24;
  g.fillStyle = "#fef3c7";
  g.strokeStyle = "#d97706";
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(0, -h * 0.35);
  g.quadraticCurveTo(-w * 0.35, -h * 0.58, -w * 0.52, -h * 0.2);
  g.lineTo(-w * 0.52, h * 0.45);
  g.quadraticCurveTo(-w * 0.25, h * 0.24, 0, h * 0.45);
  g.quadraticCurveTo(w * 0.25, h * 0.24, w * 0.52, h * 0.45);
  g.lineTo(w * 0.52, -h * 0.2);
  g.quadraticCurveTo(w * 0.35, -h * 0.58, 0, -h * 0.35);
  g.fill();
  g.stroke();
  g.beginPath(); g.moveTo(0, -h * 0.35); g.lineTo(0, h * 0.45); g.stroke();
  return c;
}

let _sharedSprites = null;
function getWeatherSprites() {
  if (_sharedSprites) return _sharedSprites;
  _sharedSprites = {
    crystalSm: createCrystalSprite(14),
    crystalLg: createCrystalSprite(22),
    softFlake: createSoftFlakeSprite(12),
    petalLight: createPetalSprite({ light: "#fff1f5", mid: "#ffa6c9", deep: "#f4689c", glow: "rgba(255,150,190,0.7)" }),
    petalDeep: createPetalSprite({ light: "#ffe4ee", mid: "#ff79ad", deep: "#db3274", glow: "rgba(235,80,145,0.65)" }),
    blossom: createBlossomSprite(),
    pinkBokeh: createGlowSprite("rgba(255,232,242,0.95)", "rgba(255,158,198,0.55)", "rgba(255,130,180,0)"),
    goldBokeh: createGlowSprite("rgba(255,250,205,0.95)", "rgba(253,224,71,0.55)", "rgba(250,204,21,0)"),
    mai: createMaiSprite(),
    lixi: createLixiSprite(),
    flag: createFlagSprite(),
    goldStar: createGoldStarSprite(),
    confettiRed: createConfettiSprite("#ef4444"),
    confettiGold: createConfettiSprite("#facc15"),
    lantern: createLanternSprite(),
    starLantern: createStarLanternSprite(),
    roseRed: createRosePetalSprite("#fb7185", "#be123c"),
    rosePink: createRosePetalSprite("#ffe4e6", "#f43f5e"),
    heart: createHeartSprite(),
    lotusPetal: createLotusPetalSprite(),
    leafGold: createAutumnLeafSprite("#fde047", "#d97706"),
    leafOrange: createAutumnLeafSprite("#fb923c", "#c2410c"),
    sunflower: createSunflowerSprite(),
    book: createBookSprite(),
  };
  return _sharedSprites;
}

/**
 * Core 30fps Weather & Event Canvas Engine — dùng chung cho cả In-Game và Admin Live Preview.
 */
export function createWeatherEngine(canvas, { initialMode = "snow", initialDensity = 46 } = {}) {
  const ctx = canvas.getContext("2d");
  const spr = getWeatherSprites();

  let width = 1128;
  let height = 636;
  let mode = VALID_MODE_SET.has(initialMode) ? initialMode : "snow";
  let densitySetting = Math.max(20, Math.min(115, Number(initialDensity || 46)));
  let targetCount = 46;
  let enabled = true;
  let destroyed = false;
  let rafId = null;

  const flakes = [];
  const fireworks = [];
  let fwCooldown = 1.4;

  function recalcTargetCount() {
    const scale = Math.max(0.55, Math.min(1.0, (width * height) / (1128 * 636)));
    targetCount = Math.max(16, Math.min(82, Math.round(densitySetting * scale)));
  }

  function resize(w, h) {
    width = Math.max(320, Math.round(w || 1128));
    height = Math.max(180, Math.round(h || 636));
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    recalcTargetCount();
  }

  function spawnFireworkBurst() {
    if (mode !== "tet" && mode !== "national") return;
    const palette = mode === "tet"
      ? ["#ffd700", "#ff4d4f", "#ff9f1a", "#fff3b0"]
      : ["#ef4444", "#fde047", "#ff6b6b", "#fff176"];
    const cx = width * (0.14 + Math.random() * 0.72);
    const cy = height * (0.14 + Math.random() * 0.45);
    const color = palette[Math.floor(Math.random() * palette.length)];
    const count = 16;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
      const spd = 48 + Math.random() * 88;
      fireworks.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        decay: 0.65 + Math.random() * 0.45,
        color,
        r: 1.8 + Math.random() * 1.6,
      });
    }
  }

  function pickSubType() {
    const r = Math.random();
    if (mode === "snow") return r < 0.35 ? "snow_crystal" : "snow_soft";
    if (mode === "peach") return r < 0.42 ? "petal_light" : r < 0.74 ? "petal_deep" : r < 0.90 ? "blossom" : "pink_bokeh";
    if (mode === "both") {
      if (r < 0.44) return Math.random() < 0.35 ? "snow_crystal" : "snow_soft";
      const rp = Math.random();
      return rp < 0.44 ? "petal_light" : rp < 0.78 ? "petal_deep" : rp < 0.92 ? "blossom" : "pink_bokeh";
    }
    if (mode === "tet") return r < 0.58 ? "mai" : r < 0.84 ? "lixi" : "gold_bokeh";
    if (mode === "national") return r < 0.30 ? "flag" : r < 0.62 ? "gold_star" : r < 0.82 ? "confetti_red" : "confetti_gold";
    if (mode === "midautumn") return r < 0.48 ? "lantern" : r < 0.74 ? "star_lantern" : "gold_bokeh";
    if (mode === "womens") return r < 0.40 ? "rose_red" : r < 0.74 ? "rose_pink" : r < 0.91 ? "heart" : "pink_bokeh";
    if (mode === "lotus") return r < 0.48 ? "lotus_petal" : r < 0.74 ? "leaf_gold" : r < 0.92 ? "leaf_orange" : "gold_bokeh";
    if (mode === "teachers") return r < 0.50 ? "sunflower" : r < 0.78 ? "book" : "gold_bokeh";
    return "snow_soft";
  }

  function spawnFlake(initialScatter = false) {
    const subType = pickSubType();
    const isRising = mode === "midautumn";
    const depthRoll = Math.random();
    const layer = depthRoll < 0.40 ? 0 : depthRoll < 0.78 ? 1 : 2;
    const lifeRoll = Math.random();
    const lifeMode = isRising
      ? "rise"
      : (lifeRoll < 0.25 ? "settle" : lifeRoll < 0.52 ? "fade_mid" : "fall_through");

    const isSnow = subType === "snow_crystal" || subType === "snow_soft";
    const isLargeIcon = subType === "lixi" || subType === "flag" || subType === "lantern" || subType === "star_lantern" || subType === "book";
    const baseSize = isSnow
      ? (layer === 0 ? 3.2 + Math.random() * 3.4 : layer === 1 ? 6.2 + Math.random() * 5.2 : 10.5 + Math.random() * 7.5)
      : isLargeIcon
        ? (layer === 0 ? 15 + Math.random() * 5 : layer === 1 ? 21 + Math.random() * 6 : 27 + Math.random() * 7)
        : (layer === 0 ? 9 + Math.random() * 4.5 : layer === 1 ? 14 + Math.random() * 5.5 : 19 + Math.random() * 7);

    const speedBase = (layer === 0 ? 22 : layer === 1 ? 35 : 48) + Math.random() * 15;
    const vy = isRising ? -speedBase * 0.78 : speedBase;
    const vx = isRising
      ? (Math.random() - 0.5) * 14
      : speedBase * (mode === "lotus" ? (0.45 + Math.random() * 0.3) : (0.24 + Math.random() * 0.24));

    let x, y;
    if (initialScatter) {
      x = Math.random() * width;
      y = Math.random() * height;
    } else if (isRising) {
      x = Math.random() * width;
      y = height + 20 + Math.random() * 45;
    } else if (Math.random() < 0.76) {
      x = -width * 0.22 + Math.random() * (width * 1.15);
      y = -20 - Math.random() * 44;
    } else {
      x = -20 - Math.random() * 24;
      y = Math.random() * height * 0.55;
    }

    const baseAlpha = isSnow
      ? (layer === 0 ? 0.38 + Math.random() * 0.24 : layer === 1 ? 0.58 + Math.random() * 0.26 : 0.74 + Math.random() * 0.22)
      : (layer === 0 ? 0.56 + Math.random() * 0.22 : layer === 1 ? 0.76 + Math.random() * 0.16 : 0.88 + Math.random() * 0.12);

    const keepUpright = subType === "lantern" || subType === "flag" || subType === "lixi";

    return {
      x, y, vx, vy,
      size: baseSize,
      layer,
      subType,
      lifeMode,
      isRising,
      keepUpright,
      baseAlpha,
      alpha: initialScatter ? baseAlpha : 0,
      fadeInDone: initialScatter,
      swayAmp: (layer === 0 ? 7 : layer === 1 ? 14 : 20) + Math.random() * 8,
      swayFreq: 0.65 + Math.random() * 0.95,
      swayPhase: Math.random() * Math.PI * 2,
      rot: keepUpright ? (Math.random() - 0.5) * 0.22 : Math.random() * Math.PI * 2,
      rotSpeed: keepUpright ? (Math.random() - 0.5) * 0.18 : (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 1.05),
      flipPhase: Math.random() * Math.PI * 2,
      flipFreq: 1.3 + Math.random() * 1.6,
      fadeStartY: height * (0.48 + Math.random() * 0.34),
      fadeDist: height * (0.16 + Math.random() * 0.14),
      settleY: height - (4 + Math.random() * 12),
      settled: false,
      settleTimer: 0,
      settleHold: 2.2 + Math.random() * 3.5,
      meltDuration: 1.4 + Math.random() * 1.1,
    };
  }

  function applyConfig({ mode: nextMode, density: nextDensity } = {}, forceReset = false) {
    const prevMode = mode;
    if (nextMode && VALID_MODE_SET.has(String(nextMode))) {
      mode = String(nextMode);
    }
    if (nextDensity !== undefined && !Number.isNaN(Number(nextDensity))) {
      densitySetting = Math.max(20, Math.min(115, Number(nextDensity)));
      recalcTargetCount();
    }
    const visible = enabled && mode !== "none";
    canvas.style.display = visible ? "block" : "none";
    if (!visible) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    if (forceReset || prevMode !== mode) {
      flakes.length = 0;
      fireworks.length = 0;
      for (let i = 0; i < targetCount; i++) flakes.push(spawnFlake(true));
      if (mode === "tet" || mode === "national") spawnFireworkBurst();
    }
  }

  function drawFlake(f, elapsed) {
    ctx.save();
    ctx.globalAlpha = f.alpha;
    ctx.translate(f.x, f.y);
    if (f.keepUpright) {
      ctx.rotate(Math.sin(elapsed * 1.4 + f.swayPhase) * 0.14);
    } else {
      ctx.rotate(f.rot);
    }

    const flippable =
      f.subType === "petal_light" || f.subType === "petal_deep" ||
      f.subType === "rose_red" || f.subType === "rose_pink" ||
      f.subType === "lotus_petal" || f.subType === "leaf_gold" || f.subType === "leaf_orange" ||
      f.subType === "confetti_red" || f.subType === "confetti_gold";

    if (flippable) {
      const flipY = f.settled ? 0.55 : (0.38 + 0.62 * Math.abs(Math.sin(elapsed * f.flipFreq + f.flipPhase)));
      ctx.scale(1, flipY);
    }

    let img = spr.softFlake;
    let w = f.size * 1.4;
    let h = w;

    switch (f.subType) {
      case "petal_light":   img = spr.petalLight;   w = h = f.size * 1.25; break;
      case "petal_deep":    img = spr.petalDeep;    w = h = f.size * 1.25; break;
      case "blossom":       img = spr.blossom;      w = h = f.size * 1.35; break;
      case "pink_bokeh":    img = spr.pinkBokeh;    w = h = f.size * 1.1;  break;
      case "gold_bokeh":    img = spr.goldBokeh;    w = h = f.size * 1.05; break;
      case "snow_crystal":  img = f.size >= 14 ? spr.crystalLg : spr.crystalSm; w = h = f.size * 1.75; break;
      case "snow_soft":     img = spr.softFlake;    w = h = f.size * 2.1;  break;
      case "mai":           img = spr.mai;          w = h = f.size * 1.35; break;
      case "lixi":          img = spr.lixi;         w = f.size * 0.95; h = f.size * 1.12; break;
      case "flag":          img = spr.flag;         w = f.size * 1.35; h = f.size * 1.0;  break;
      case "gold_star":     img = spr.goldStar;     w = h = f.size * 1.2;  break;
      case "confetti_red":  img = spr.confettiRed;  w = f.size * 1.0;  h = f.size * 0.62; break;
      case "confetti_gold": img = spr.confettiGold; w = f.size * 1.0;  h = f.size * 0.62; break;
      case "lantern":       img = spr.lantern;      w = f.size * 1.05; h = f.size * 1.28; break;
      case "star_lantern":  img = spr.starLantern;  w = h = f.size * 1.18; break;
      case "rose_red":      img = spr.roseRed;      w = h = f.size * 1.25; break;
      case "rose_pink":     img = spr.rosePink;     w = h = f.size * 1.25; break;
      case "heart":         img = spr.heart;        w = h = f.size * 1.15; break;
      case "lotus_petal":   img = spr.lotusPetal;   w = f.size * 1.15; h = f.size * 1.35; break;
      case "leaf_gold":     img = spr.leafGold;     w = f.size * 1.15; h = f.size * 1.35; break;
      case "leaf_orange":   img = spr.leafOrange;   w = f.size * 1.15; h = f.size * 1.35; break;
      case "sunflower":     img = spr.sunflower;    w = h = f.size * 1.35; break;
      case "book":          img = spr.book;         w = f.size * 1.25; h = f.size * 0.98; break;
    }

    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  let elapsed = 0;
  let lastTs = performance.now();

  function tick(ts) {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);
    if (!enabled || mode === "none" || document.hidden) {
      lastTs = ts;
      return;
    }

    const rawDt = (ts - lastTs) / 1000;
    if (rawDt < 0.032) return; // ~30 FPS mượt & nhẹ GPU
    const dt = Math.min(0.06, Math.max(0.001, rawDt));
    lastTs = ts;
    elapsed += dt;

    while (flakes.length < targetCount) flakes.push(spawnFlake(false));
    if (flakes.length > targetCount + 12) flakes.length = targetCount;

    const gust = Math.sin(elapsed * 0.45) * 9 + Math.sin(elapsed * 0.19) * 5;
    ctx.clearRect(0, 0, width, height);

    // Pháo hoa nhẹ cho Tết & 30/4 - 2/9
    if (mode === "tet" || mode === "national") {
      fwCooldown -= dt;
      if (fwCooldown <= 0) {
        spawnFireworkBurst();
        fwCooldown = 1.6 + Math.random() * 1.6;
      }
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];
        fw.x += fw.vx * dt;
        fw.y += fw.vy * dt;
        fw.vy += 42 * dt;
        fw.vx *= 0.97;
        fw.life -= fw.decay * dt;
        if (fw.life <= 0) { fireworks.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = fw.life;
        ctx.fillStyle = fw.color;
        ctx.shadowColor = fw.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(fw.x, fw.y, fw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];

      if (f.settled) {
        f.settleTimer += dt;
        if (f.settleTimer > f.settleHold) {
          const meltProgress = (f.settleTimer - f.settleHold) / f.meltDuration;
          f.alpha = f.baseAlpha * Math.max(0, 1 - meltProgress);
          if (meltProgress >= 1) {
            flakes[i] = spawnFlake(false);
            continue;
          }
        }
      } else {
        const swayVel = Math.cos(elapsed * f.swayFreq + f.swayPhase) * f.swayAmp;
        f.x += (f.vx + swayVel + (f.isRising ? gust * 0.18 : gust * (0.35 + f.layer * 0.3))) * dt;
        f.y += f.vy * dt;
        f.rot += f.rotSpeed * dt;

        if (!f.fadeInDone) {
          f.alpha = Math.min(f.baseAlpha, f.alpha + dt * 1.45);
          if (f.alpha >= f.baseAlpha) f.fadeInDone = true;
        }

        if (f.isRising) {
          if (f.y < height * 0.14) {
            f.alpha = f.baseAlpha * Math.max(0, f.y / (height * 0.14));
          }
          if (f.y < -36 || f.x < -50 || f.x > width + 50) {
            flakes[i] = spawnFlake(false);
            continue;
          }
        } else if (f.lifeMode === "fade_mid" && f.y >= f.fadeStartY) {
          const t = (f.y - f.fadeStartY) / f.fadeDist;
          f.alpha = f.baseAlpha * Math.max(0, 1 - t);
          if (t >= 1) { flakes[i] = spawnFlake(false); continue; }
        } else if (f.lifeMode === "settle" && f.y >= f.settleY && f.x >= 8 && f.x <= width - 8) {
          f.y = f.settleY;
          f.settled = true;
          f.settleTimer = 0;
          f.alpha = Math.min(f.baseAlpha, 0.86);
        } else if (f.lifeMode === "fall_through") {
          if (f.y > height * 0.90) {
            const t = (f.y - height * 0.90) / (height * 0.14);
            f.alpha = f.baseAlpha * Math.max(0, 1 - t);
          }
          if (f.y > height + 32 || f.x > width + 48) { flakes[i] = spawnFlake(false); continue; }
        } else if (f.y > height + 32 || f.x > width + 48) {
          flakes[i] = spawnFlake(false); continue;
        }
      }

      if (f.alpha <= 0.01) continue;
      drawFlake(f, elapsed);
    }
  }

  recalcTargetCount();
  for (let i = 0; i < targetCount; i++) flakes.push(spawnFlake(true));
  rafId = requestAnimationFrame(tick);

  return {
    resize,
    applyConfig,
    setEnabled(val) {
      enabled = Boolean(val);
      const visible = enabled && mode !== "none";
      canvas.style.display = visible ? "block" : "none";
      if (!visible) ctx.clearRect(0, 0, width, height);
    },
    isEnabled: () => enabled && mode !== "none",
    getConfig: () => ({ mode, density: densitySetting }),
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    },
  };
}

export function initSnowEffect(containerId = "root-game") {
  if (window.__snowEffectInstance) return window.__snowEffectInstance;
  const host = document.getElementById(containerId) || document.body;

  const canvas = document.createElement("canvas");
  canvas.id = "snow-overlay-canvas";
  canvas.style.cssText = [
    "position: absolute",
    "inset: 0",
    "width: 100%",
    "height: 100%",
    "pointer-events: none",
    "z-index: 500",
    "display: block",
  ].join(";");
  host.appendChild(canvas);

  let userEnabled = (() => {
    try { return localStorage.getItem(SNOW_LS_KEY) !== "0"; } catch { return true; }
  })();

  const engine = createWeatherEngine(canvas, { initialMode: "snow", initialDensity: 46 });
  engine.setEnabled(userEnabled);

  function syncSize() {
    const rect = host.getBoundingClientRect();
    engine.resize(rect.width || window.innerWidth, rect.height || window.innerHeight);
  }
  syncSize();

  async function syncFromServer() {
    try {
      const res = await fetch(`/api/weather-config?t=${Date.now()}`);
      if (!res.ok) return;
      const json = await res.json().catch(() => null);
      if (json?.success) {
        engine.applyConfig({ mode: json.mode, density: json.density });
      }
    } catch {}
  }

  syncFromServer();
  setInterval(() => { if (!document.hidden) syncFromServer(); }, 15000);

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(syncSize).observe(host);
  }
  window.addEventListener("resize", syncSize);

  const api = {
    isEnabled: () => engine.isEnabled(),
    getConfig: () => engine.getConfig(),
    setConfig: (cfg) => engine.applyConfig(cfg, true),
    setEnabled: (val) => {
      userEnabled = Boolean(val);
      try { localStorage.setItem(SNOW_LS_KEY, userEnabled ? "1" : "0"); } catch {}
      engine.setEnabled(userEnabled);
    },
    destroy: () => {
      engine.destroy();
      canvas.remove();
      window.__snowEffectInstance = null;
    },
  };

  window.__snowEffectInstance = api;
  return api;
}
