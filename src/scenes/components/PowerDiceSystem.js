// ============================================================
//  PowerDiceSystem.js — v5.0 (3D Rounded Marble Dice & CPVM Arcade Button)
//
//  - Nút tròn arcade vàng kim loại viền bạc Chrome + xúc xắc khắc chìm
//    (nổi cao 3D lúc chờ, tụt lún xuống ngang vành bạc khi nhấn giữ)
//  - Thanh lực cánh cung chạy gradient xanh → vàng → cam → đỏ
//  - 2 khối xúc xắc 3D bo tròn góc cạnh mềm (mặc định skin Hồng Ngọc "ruby",
//    sẵn sàng 5 skin cho Admin mở rộng sau: ruby, jade, ocean, amber, ivory)
//  - Bay vồng parabol từ trên-phải màn hình tung sang giữa bàn cờ,
//    nảy 2 nhịp vật lý + vòng sóng chạm đất + tia bụi sáng + rung nhẹ
// ============================================================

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

const PIP_COORDS = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
  6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
};

const CORE_VERTS = [
  [-1, -1, -1], [ 1, -1, -1], [ 1,  1, -1], [-1,  1, -1],
  [-1, -1,  1], [ 1, -1,  1], [ 1,  1,  1], [-1,  1,  1],
];

const CUBE_FACES = [
  { num: 1, verts: [[-1, -1,  1], [ 1, -1,  1], [ 1,  1,  1], [-1,  1,  1]] },
  { num: 6, verts: [[ 1, -1, -1], [-1, -1, -1], [-1,  1, -1], [ 1,  1, -1]] },
  { num: 2, verts: [[-1,  1,  1], [ 1,  1,  1], [ 1,  1, -1], [-1,  1, -1]] },
  { num: 5, verts: [[-1, -1, -1], [ 1, -1, -1], [ 1, -1,  1], [-1, -1,  1]] },
  { num: 3, verts: [[ 1, -1,  1], [ 1, -1, -1], [ 1,  1, -1], [ 1,  1,  1]] },
  { num: 4, verts: [[-1, -1, -1], [-1, -1,  1], [-1,  1,  1], [-1,  1, -1]] },
];

const FACE_TARGET_ROT = {
  1: { rx: 0,           ry: 0 },
  6: { rx: Math.PI,     ry: 0 },
  2: { rx: Math.PI / 2, ry: 0 },
  5: { rx: -Math.PI/2,  ry: 0 },
  3: { rx: 0,           ry: -Math.PI / 2 },
  4: { rx: 0,           ry: Math.PI / 2 },
};

function rotPoint(v, rx, ry, rz) {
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

function convexHull(points) {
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

function darkenHex(hex, factor = 0.65) {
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

function buildDiceFaceTextures(skinKeyOrPalette) {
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

export default class PowerDiceSystem {
  constructor(scene) {
    this.scene        = scene;
    this.isHolding    = false;
    this.chargeLevel  = 0;
    this.chargeDir    = 1;
    this.chargeSpeed  = 1.45;
    this.active       = false;
    this.rolling      = false;
    this.minRatio     = 1;

    this.themeConfig  = { ...DEFAULT_DICE_CONFIG };
    this.skinKey      = this.themeConfig.dice_skin;
    this._skinPalette = resolveDiceSkinPalette(this.themeConfig);
    this._faceTex     = buildDiceFaceTextures(this._skinPalette);
    this._onDiceCfgSocket = null;

    this._canvas      = null;
    this._ctx         = null;
    this._host        = null;
    this._resizeObs   = null;
    this._cw          = 1128;
    this._ch          = 636;

    this._hitZone      = null;
    this._boardDimRect = null; // Lớp tối Phaser đặt ở depth 50: tối map, giữ sáng Thẻ Bài / Nội tại / Kỹ năng / HUD / Chat
    this._btnHover     = false;
    this._btnAlpha    = 0;
    this._dimAlpha    = 0; // Làm tối map dịu khi hiện nút tung xúc xắc
    this._pushAnim    = 1; // 1 = nổi cao, 0 = nhấn lún xuống

    // 3D Dice flight state
    this._dice        = [];
    this._rings       = [];
    this._dust        = [];
    this._sparks      = [];
    this._resultData  = null;
    this._onHandoff   = null;
    this._phase       = "idle"; // "idle" | "ready" | "charging" | "flying" | "settled" | "fadeout"
    this._phaseTimer  = 0;
    this._diceAlpha   = 1;
    this._orbPop      = 0;
    this._isDouble    = false;
    this._destroyed   = false;
  }

  setSkin(skinKey) {
    if (!DICE_SKINS[skinKey] && skinKey !== "custom") return;
    this.applyDiceConfig({ ...this.themeConfig, dice_skin: skinKey });
  }

  applyDiceConfig(cfg = {}) {
    if (!cfg || typeof cfg !== "object") return;
    this.themeConfig = { ...this.themeConfig, ...cfg };
    this.skinKey = this.themeConfig.dice_skin || "ruby";
    this._skinPalette = resolveDiceSkinPalette(this.themeConfig);
    this._faceTex = buildDiceFaceTextures(this._skinPalette);
  }

  async _syncConfigFromServer() {
    try {
      const res = await fetch(`/api/dice-config?t=${Date.now()}`);
      if (!res.ok) return;
      const json = await res.json().catch(() => null);
      if (json?.success && !this._destroyed) {
        this.applyDiceConfig(json);
      }
    } catch {}
  }

  // ─────────────────────────────────────────────
  //  CREATE
  // ─────────────────────────────────────────────
  create(minRatio) {
    this.minRatio = minRatio;
    const sc = this.scene;
    const { width, height } = sc.scale;
    const S = minRatio;

    this.btnX = width * 0.50;
    this.btnY = height * 0.50;

    // Overlay Canvas 2D siêu nhẹ trong #root-game để vẽ khối 3D bo tròn 60fps
    this._host = document.getElementById("root-game") || document.body;
    const prev = document.getElementById("power-dice-3d-canvas");
    if (prev) prev.remove();

    const cv = document.createElement("canvas");
    cv.id = "power-dice-3d-canvas";
    cv.style.cssText = [
      "position: absolute",
      "inset: 0",
      "width: 100%",
      "height: 100%",
      "pointer-events: none",
      "z-index: 420",
      "display: block",
    ].join(";");
    this._host.appendChild(cv);
    this._canvas = cv;
    this._ctx = cv.getContext("2d");

    this._syncCanvasSize = () => {
      if (!this._canvas || !this._host) return;
      const rect = this._host.getBoundingClientRect();
      this._cw = Math.max(320, Math.round(rect.width || window.innerWidth));
      this._ch = Math.max(240, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this._canvas.width = Math.round(this._cw * dpr);
      this._canvas.height = Math.round(this._ch * dpr);
      this._ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    this._syncCanvasSize();

    if (typeof ResizeObserver !== "undefined") {
      this._resizeObs = new ResizeObserver(() => this._syncCanvasSize());
      this._resizeObs.observe(this._host);
    }
    window.addEventListener("resize", this._syncCanvasSize);

    // Lớp tối Phaser ở depth 48: làm tối bàn cờ & nhân vật, giữ SÁNG & BẤM ĐƯỢC HUD (50+), Thẻ Bài (55+), Nội tại/Kỹ năng (120+), Chat
    // Lưu ý: fillAlpha phải là 1 để .setAlpha(this._dimAlpha) hiển thị đúng (nếu fillAlpha = 0 thì 0 * alpha = 0!)
    this._boardDimRect = sc.add.rectangle(width / 2, height / 2, width, height, 0x060c18, 1)
      .setDepth(48)
      .setAlpha(0)
      .setVisible(false);

    // Phaser interactive hit zone đặt khớp ngay trên nút tròn vàng trung tâm
    this._hitZone = sc.add.circle(this.btnX, this.btnY, 64 * S, 0x000000, 0)
      .setDepth(215)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });

    this._hitZone.on("pointerover", () => { this._btnHover = true; });
    this._hitZone.on("pointerout", () => {
      this._btnHover = false;
      if (this.isHolding) this._onPressUp();
    });
    this._hitZone.on("pointerdown", () => this._onPressDown());
    this._hitZone.on("pointerup", () => this._onPressUp());

    // Phím Space giữ để sạc, thả để tung
    this._kbDown = () => this._onPressDown();
    this._kbUp   = () => this._onPressUp();
    sc.input.keyboard.on("keydown-SPACE", this._kbDown);
    sc.input.keyboard.on("keyup-SPACE", this._kbUp);

    sc.events.on("update", this._update, this);
    sc.events.once("shutdown", () => this.destroy());
    sc.events.once("destroy", () => this.destroy());

    // Tải cấu hình Xúc Xắc & Nút Bấm từ Admin + nghe cập nhật real-time qua Socket.IO
    this._syncConfigFromServer();
    if (sc.socket) {
      this._onDiceCfgSocket = (cfg) => this.applyDiceConfig(cfg);
      sc.socket.on("dice:config_updated", this._onDiceCfgSocket);
    }
  }

  // ─────────────────────────────────────────────
  //  SHOW / HIDE
  // ─────────────────────────────────────────────
  showForMyTurn() {
    if (this._destroyed) return;
    this.active = true;
    this.rolling = false;
    this.isHolding = false;
    this.chargeLevel = 0;
    this.chargeDir = 1;
    this._dice = [];
    this._rings = [];
    this._dust = [];
    this._sparks = [];
    this._resultData = null;
    this._onHandoff = null;
    this._orbPop = 0;
    this._isDouble = false;
    this._diceAlpha = 1;
    this._btnAlpha = 0;
    this._dimAlpha = 0;
    this._pushAnim = 1;
    this._phase = "ready";
    if (this._hitZone) {
      this._hitZone.setVisible(true);
      this._hitZone.setInteractive({ useHandCursor: true });
    }
  }

  hide() {
    this.active = false;
    this.rolling = false;
    this.isHolding = false;
    this.chargeLevel = 0;
    this._phase = "idle";
    this._dice = [];
    this._rings = [];
    this._dust = [];
    this._sparks = [];
    this._resultData = null;
    this._onHandoff = null;
    this._orbPop = 0;
    this._isDouble = false;
    this._dimAlpha = 0;
    if (this._hitZone) {
      this._hitZone.setVisible(false);
    }
    if (this._boardDimRect) {
      this._boardDimRect.setAlpha(0).setVisible(false);
    }
    if (this._ctx) {
      this._ctx.clearRect(0, 0, this._cw, this._ch);
    }
  }

  // ─────────────────────────────────────────────
  //  INPUT: PRESS & RELEASE
  // ─────────────────────────────────────────────
  _onPressDown() {
    if (!this.active || this.rolling || this.isHolding) return;
    // Không sạc khi đang gõ trong ô chat DOM
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    this.isHolding = true;
    this.chargeLevel = 0.08;
    this.chargeDir = 1;
    this._phase = "charging";
  }

  _onPressUp() {
    if (!this.isHolding || !this.active || this.rolling) return;
    this.isHolding = false;
    this.active = false;
    this.rolling = true;
    if (this._hitZone) this._hitZone.setVisible(false);

    const power = Math.max(0.2, Math.min(1, this.chargeLevel || 0.5));
    this._launchDiceFromTopRight(power, null, null);

    // Yêu cầu BoardScene emit game:roll lên server
    if (typeof this.scene._onPowerDiceRollRequested === "function") {
      this.scene._onPowerDiceRollRequested();
    }
  }

  // ─────────────────────────────────────────────
  //  LAUNCH 2 RUBY 3D DICE: TOP-RIGHT → CENTER BOARD
  // ─────────────────────────────────────────────
  _launchDiceFromTopRight(power, targetD1 = null, targetD2 = null) {
    const W = this._cw;
    const H = this._ch;
    const d1 = targetD1 || (1 + Math.floor(Math.random() * 6));
    const d2 = targetD2 || (1 + Math.floor(Math.random() * 6));

    const tc = this.themeConfig || DEFAULT_DICE_CONFIG;
    const S = Math.max(0.7, Math.min(1.2, Math.min(W / 1128, H / 636)));
    const landXRatio = Math.max(0.18, Math.min(0.82, Number(tc.land_x ?? 0.508)));
    const landYRatio = Math.max(0.22, Math.min(0.78, Number(tc.land_y ?? 0.435)));
    const cx = W * landXRatio;
    const cy = H * landYRatio;
    const d1dx = Number.isFinite(Number(tc.die1_dx)) ? Number(tc.die1_dx) : -36;
    const d1dy = Number.isFinite(Number(tc.die1_dy)) ? Number(tc.die1_dy) : -18;
    const d2dx = Number.isFinite(Number(tc.die2_dx)) ? Number(tc.die2_dx) : 36;
    const d2dy = Number.isFinite(Number(tc.die2_dy)) ? Number(tc.die2_dy) : 18;
    const durBase = 0.86 + power * 0.16;

    const dirDef = DICE_THROW_DIRS.find(x => x.id === tc.throw_dir) || DICE_THROW_DIRS[0];
    const fromLeft = dirDef.id === "top_left" || dirDef.id === "bottom_left";

    // Tung theo hướng Admin đã chọn về đúng vị trí chung (land_x, land_y) + lệch từng viên (die1_dx/dy, die2_dx/dy)
    const configs = [
      {
        val: d1,
        delay: 0,
        startX: W * dirDef.s1[0],
        startY: H * dirDef.s1[1],
        endX: cx + d1dx * S,
        endY: cy + d1dy * S,
        isoRx: 0.92,
        isoRy: 0.34,
        isoRz: -0.22,
        spinDir: fromLeft ? 1 : -1,
      },
      {
        val: d2,
        delay: 0.085,
        startX: W * dirDef.s2[0],
        startY: H * dirDef.s2[1],
        endX: cx + d2dx * S,
        endY: cy + d2dy * S,
        isoRx: 0.90,
        isoRy: 0.26,
        isoRz: -0.16,
        spinDir: fromLeft ? -1 : 1,
      },
    ];

    const spins = 2 + Math.round(power * 2);
    this._dice = configs.map((cfg) => {
      const tgt = FACE_TARGET_ROT[cfg.val] || FACE_TARGET_ROT[1];
      return {
        ...cfg,
        t: 0,
        dur: durBase,
        peakZ: Math.min(155, H * 0.22) + power * 45,
        // faceRx/faceRy xoay mặt kết quả về +Z; spinX/spinY/spinZ là phần xoay lăn giảm dần về 0
        faceRx: tgt.rx,
        faceRy: tgt.ry,
        spinStartX: cfg.spinDir * spins * Math.PI * 2,
        spinStartY: -cfg.spinDir * spins * Math.PI * 2,
        spinStartZ: cfg.spinDir * Math.PI * 2,
        curSpinX: 0, curSpinY: 0, curSpinZ: 0,
        bounced1: false,
        bounced2: false,
        x: cfg.startX,
        y: cfg.startY,
        z: 85,
        scaleSquash: 1,
      };
    });

    this._diceAlpha = 1;
    this._phase = "flying";
    this._phaseTimer = 0;
  }

  _lockDiceTargetFaces(d1, d2) {
    const vals = [d1, d2];
    this._dice.forEach((d, idx) => {
      const v = vals[idx] || 1;
      const tgt = FACE_TARGET_ROT[v] || FACE_TARGET_ROT[1];
      d.val = v;
      d.faceRx = tgt.rx;
      d.faceRy = tgt.ry;
    });
  }

  // ─────────────────────────────────────────────
  //  RECEIVE SERVER RESULT
  // ─────────────────────────────────────────────
  playResultAnimation(resultData, onHandoff) {
    if (this._destroyed) {
      if (onHandoff) onHandoff();
      return;
    }

    let d1, d2, total;
    if (typeof resultData === "object" && resultData !== null) {
      d1 = Number(resultData.dice1) || 1;
      d2 = Number(resultData.dice2) || 1;
      total = Number(resultData.dice) || (d1 + d2);
    } else {
      total = Math.max(2, Math.min(12, Number(resultData) || 2));
      d1 = Math.min(6, Math.max(1, Math.floor(total / 2)));
      d2 = Math.min(6, Math.max(1, total - d1));
    }

    this._resultData = { d1, d2, total };
    this._onHandoff = onHandoff || null;
    this._isDouble = (d1 === d2);
    this._orbPop = 0;

    // Nếu xúc xắc chưa bay (ví dụ chế độ Auto) -> tung ngay từ trên-phải sang
    if (this._phase !== "flying" || this._dice.length < 2) {
      this.rolling = true;
      this.active = false;
      if (this._hitZone) this._hitZone.setVisible(false);
      this._launchDiceFromTopRight(0.6, d1, d2);
    } else {
      // Đang bay giữa không trung -> khóa góc đích đúng (d1, d2) cực mượt!
      this._lockDiceTargetFaces(d1, d2);
    }
  }

  // ─────────────────────────────────────────────
  //  GROUND IMPACT EFFECTS (Dust puffs + Double Ripple + Sparks + Shake)
  // ─────────────────────────────────────────────
  _spawnGroundImpact(x, y, strong) {
    // 1) Vòng sóng chạm đất kép (sáng rõ ngay mặt phẳng tiếp xúc)
    this._rings.push({
      x, y,
      r: strong ? 14 : 10,
      maxR: strong ? 68 : 42,
      life: 1,
      lw: strong ? 3.5 : 2.2,
      color: strong ? "rgba(255, 250, 220," : "rgba(255, 235, 190,",
    });
    if (strong) {
      this._rings.push({
        x, y,
        r: 8,
        maxR: 46,
        life: 0.92,
        lw: 2.6,
        color: "rgba(255, 150, 120,",
      });
      try {
        this.scene?.cameras?.main?.shake(110, 0.0034);
      } catch {}
    }

    // 2) Cụm khói/bụi tuyết bung sang 2 bên ngay chỗ chạm đất
    const dustCount = strong ? 9 : 5;
    for (let i = 0; i < dustCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = 0.2 + Math.random() * 0.9;
      this._dust.push({
        x: x + side * (6 + Math.random() * 10),
        y: y + (Math.random() - 0.5) * 6,
        vx: side * (32 + Math.random() * 58) * spread - (strong ? 18 : 6),
        vy: -(8 + Math.random() * 22),
        r: strong ? 7 + Math.random() * 7 : 4.5 + Math.random() * 4.5,
        grow: strong ? 18 : 10,
        life: 1,
        decay: strong ? 1.85 : 2.3,
      });
    }

    // 3) Tia sáng văng ra
    const count = strong ? 16 : 8;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = strong ? 75 + Math.random() * 95 : 35 + Math.random() * 48;
      this._sparks.push({
        x, y,
        vx: Math.cos(a) * spd - (strong ? 26 : 10),
        vy: Math.sin(a) * spd * 0.5 - (strong ? 44 : 20),
        life: 1,
        r: strong ? 2.6 + Math.random() * 2.4 : 1.8 + Math.random() * 1.4,
        color: i % 3 === 0 ? "#ff9b70" : "#fff08a",
      });
    }
  }

  // ─────────────────────────────────────────────
  //  UPDATE & RENDER LOOP (60 FPS)
  // ─────────────────────────────────────────────
  _update(time, delta) {
    if (this._destroyed || !this._ctx) return;
    const dt = Math.min(0.05, (delta || 16) / 1000);
    const ctx = this._ctx;
    const W = this._cw;
    const H = this._ch;

    ctx.clearRect(0, 0, W, H);
    if (this._phase === "idle") return;

    // Làm tối nền map mượt mà bằng Phaser depth 50 (chỉ tối bàn cờ, giữ SÁNG Thẻ Bài / Nội tại / Kỹ năng / Chat / HUD)
    const targetDim = (this._phase === "ready" || this._phase === "charging") ? 0.44 : 0;
    this._dimAlpha += (targetDim - this._dimAlpha) * Math.min(1, dt * 8);
    if (this._boardDimRect) {
      if (this._dimAlpha > 0.005) {
        this._boardDimRect.setVisible(true).setAlpha(this._dimAlpha);
      } else {
        this._boardDimRect.setVisible(false).setAlpha(0);
      }
    }

    // 1) Sạc lực khi nhấn giữ
    if (this._phase === "charging") {
      this.chargeLevel += this.chargeDir * dt * this.chargeSpeed;
      if (this.chargeLevel >= 1) { this.chargeLevel = 1; this.chargeDir = -1; }
      if (this.chargeLevel <= 0.06) { this.chargeLevel = 0.06; this.chargeDir = 1; }
    }

    // 2) Vẽ nút tròn Arcade vàng kim loại + thanh cánh cung kính mờ
    if (this._phase === "ready" || this._phase === "charging") {
      this._btnAlpha = Math.min(1, this._btnAlpha + dt * 5);
      const targetPush = this._phase === "charging" ? 0 : 1;
      this._pushAnim += (targetPush - this._pushAnim) * Math.min(1, dt * 18);
      ctx.save();
      ctx.globalAlpha = this._btnAlpha;
      this._drawArcadeButtonAndArc(ctx, W * 0.5, H * 0.50);
      ctx.restore();
      return;
    }

    // 3) Giai đoạn bay & nảy 2 nhịp vật lý
    if (this._phase === "flying" || this._phase === "settled" || this._phase === "fadeout") {
      let allLanded = true;
      for (const d of this._dice) {
        if (d.delay > 0) {
          d.delay -= dt;
          allLanded = false;
          continue;
        }
        if (d.t < d.dur) {
          d.t = Math.min(d.dur, d.t + dt);
          allLanded = false;
        }
        const p = d.t / d.dur;
        // Quỹ đạo từ trên-phải sang giữa bàn cờ + trượt quán tính nhẹ sau chạm đất
        const easePos = 1 - Math.pow(1 - p, 2.35);
        d.x = d.startX + (d.endX - d.startX) * easePos;
        d.y = d.startY + (d.endY - d.startY) * easePos;

        // Độ cao parabol + 2 nhịp chạm đất nảy vật lý rõ rệt
        const diceScale = Math.max(0.65, Math.min(1.6, Number(this.themeConfig?.dice_scale ?? 1.0)));
        const baseR = Math.max(17, Math.min(23, Math.round(Math.min(W, H) * 0.034))) * diceScale;
        const impactY = d.y + baseR * 1.24;
        if (p < 0.56) {
          const u = p / 0.56;
          d.z = (1 - u) * 85 + Math.sin(u * Math.PI) * d.peakZ;
        } else if (p < 0.81) {
          if (!d.bounced1) {
            d.bounced1 = true;
            d.scaleSquash = 0.78;
            this._spawnGroundImpact(d.x, impactY, true);
          }
          const u = (p - 0.56) / 0.25;
          d.z = Math.sin(u * Math.PI) * (d.peakZ * 0.36);
        } else {
          if (!d.bounced2) {
            d.bounced2 = true;
            d.scaleSquash = 0.89;
            this._spawnGroundImpact(d.x, impactY, false);
          }
          const u = (p - 0.81) / 0.19;
          d.z = Math.sin(u * Math.PI) * (d.peakZ * 0.13);
        }

        // Hồi phục squash-and-stretch đàn hồi
        d.scaleSquash += (1 - d.scaleSquash) * Math.min(1, dt * 14);

        const easeRot = 1 - Math.pow(1 - p, 2.9);
        const remain = 1 - easeRot;
        d.curSpinX = d.spinStartX * remain;
        d.curSpinY = d.spinStartY * remain;
        d.curSpinZ = d.spinStartZ * remain;
      }

      if (this._phase === "flying" && allLanded && this._resultData) {
        this._phase = "settled";
        this._phaseTimer = 2.25; // Giữ mặt xúc xắc + cầu số + THÊM LƯỢT lâu hơn (~2.25s)
        this._orbPop = 0;
        // Nổ thêm hào quang nếu ra Đôi
        if (this._resultData.d1 === this._resultData.d2) {
          this._dice.forEach(d => this._spawnGroundImpact(d.x, d.y + 20, true));
        }
      } else if (this._phase === "settled") {
        this._orbPop = Math.min(1, this._orbPop + dt * 3.4);
        this._phaseTimer -= dt;
        if (this._phaseTimer <= 0) {
          this._phase = "fadeout";
          this._phaseTimer = 0.30;
        }
      } else if (this._phase === "fadeout") {
        this._phaseTimer -= dt;
        this._diceAlpha = Math.max(0, this._phaseTimer / 0.30);
        if (this._phaseTimer <= 0) {
          const cb = this._onHandoff;
          this.hide();
          if (cb) cb();
          return;
        }
      }

      // Vẽ bóng đổ mặt bàn + sóng chạm đất + 2 khối Hồng Ngọc 3D + tia sáng + chữ kết quả
      ctx.save();
      ctx.globalAlpha = this._diceAlpha;
      this._renderDiceScene(ctx, dt);
      ctx.restore();
    }
  }

  _renderDiceScene(ctx, dt) {
    const diceScale = Math.max(0.65, Math.min(1.6, Number(this.themeConfig?.dice_scale ?? 1.0)));
    const baseRadius = Math.max(17, Math.min(23, Math.round(Math.min(this._cw, this._ch) * 0.034))) * diceScale;

    // 1) Bóng đổ 2 lớp rõ nét dưới chân xúc xắc (bóng lan mềm + bóng tiếp xúc đậm ghim xuống mặt đất)
    for (const d of this._dice) {
      if (d.delay > 0) continue;
      const hf = Math.min(1, d.z / 170);
      const sx = d.x + 5 + hf * 18;
      const sy = d.y + baseRadius * 1.24;
      const outerRx = baseRadius * 1.68 * (1 - hf * 0.28);
      const outerRy = baseRadius * 0.62 * (1 - hf * 0.28);

      // Lớp bóng lan mềm (radial gradient)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, outerRy / outerRx);
      const shGrad = ctx.createRadialGradient(0, 0, outerRx * 0.12, 0, 0, outerRx);
      shGrad.addColorStop(0, `rgba(10, 14, 28, ${(0.62 * (1 - hf * 0.58)).toFixed(2)})`);
      shGrad.addColorStop(0.62, `rgba(10, 14, 28, ${(0.34 * (1 - hf * 0.62)).toFixed(2)})`);
      shGrad.addColorStop(1, "rgba(10, 14, 28, 0)");
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.arc(0, 0, outerRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Lớp bóng tiếp xúc (contact ambient occlusion) đậm ngay sát đáy khi gần mặt đất
      if (hf < 0.35) {
        const contactAlpha = (1 - hf / 0.35) * 0.52;
        ctx.save();
        ctx.fillStyle = `rgba(6, 8, 18, ${contactAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(d.x + 2, sy - 1, baseRadius * 1.08, baseRadius * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2) Vòng sóng chạm đất
    for (let i = this._rings.length - 1; i >= 0; i--) {
      const r = this._rings[i];
      r.life -= dt * 2.2;
      if (r.life <= 0) { this._rings.splice(i, 1); continue; }
      const curR = r.r + (r.maxR - r.r) * (1 - r.life);
      ctx.save();
      ctx.strokeStyle = `${r.color}${(r.life * 0.88).toFixed(2)})`;
      ctx.lineWidth = (r.lw || 2.8) * (0.5 + r.life * 0.5);
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, curR, curR * 0.40, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2.5) Bụi / tuyết bung ra khi chạm đất
    for (let i = this._dust.length - 1; i >= 0; i--) {
      const du = this._dust[i];
      du.x += du.vx * dt;
      du.y += du.vy * dt;
      du.vx *= 0.94;
      du.vy *= 0.94;
      du.r += du.grow * dt;
      du.life -= du.decay * dt;
      if (du.life <= 0) { this._dust.splice(i, 1); continue; }
      ctx.save();
      const dg = ctx.createRadialGradient(du.x, du.y, 0, du.x, du.y, du.r);
      dg.addColorStop(0, `rgba(255, 252, 240, ${(du.life * 0.62).toFixed(2)})`);
      dg.addColorStop(1, "rgba(255, 252, 240, 0)");
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(du.x, du.y, du.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3) 2 khối xúc xắc 3D bo tròn (sort theo Y để viên gần hơn luôn đè lên trên tự nhiên)
    const sorted = this._dice.filter(d => d.delay <= 0).sort((a, b) => a.y - b.y);
    for (const d of sorted) {
      const airScale = 1 + (d.z / 200) * 0.36;
      const rxScale = 1 + (1 - d.scaleSquash) * 0.42;
      const ryScale = d.scaleSquash;
      ctx.save();
      ctx.translate(d.x, d.y - d.z);
      ctx.scale(rxScale, ryScale);
      this._drawRounded3DDie(ctx, 0, 0, baseRadius * airScale, d);
      ctx.restore();
    }

    // 4) Tia bụi / ánh sáng văng khi tiếp đất
    for (let i = this._sparks.length - 1; i >= 0; i--) {
      const sp = this._sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 155 * dt;
      sp.life -= dt * 2.3;
      if (sp.life <= 0) { this._sparks.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = sp.life * this._diceAlpha;
      ctx.fillStyle = sp.color;
      ctx.shadowColor = sp.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5) Quả cầu trắng bóng 3D hiện tổng điểm + chữ "THÊM LƯỢT" vàng nổi (mẫu CPVM)
    if ((this._phase === "settled" || this._phase === "fadeout") && this._resultData && this._orbPop > 0.01) {
      const t = Math.min(1, this._orbPop);
      const c1 = 1.70158, c3 = c1 + 1;
      const popScale = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      const S = Math.max(0.75, Math.min(1.18, Math.min(this._cw / 1128, this._ch / 636)));
      const tcOrb = this.themeConfig || DEFAULT_DICE_CONFIG;
      const cx = this._cw * Math.max(0.22, Math.min(0.78, Number(tcOrb.land_x ?? 0.508)));
      const orbY = Math.max(58 * S, this._ch * Math.max(0.22, Math.min(0.78, Number(tcOrb.land_y ?? 0.435))) - 115 * S);
      const orbR = 38 * S;

      ctx.save();
      ctx.globalAlpha = Math.min(1, this._orbPop * 2.5) * this._diceAlpha;
      ctx.translate(cx, orbY);
      ctx.scale(popScale, popScale);

      // Bóng mềm dưới quả cầu trắng
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
      ctx.shadowBlur = 14 * S;
      ctx.shadowOffsetY = 5 * S;
      const orbG = ctx.createRadialGradient(-10 * S, -14 * S, 4 * S, 0, 4 * S, orbR * 1.15);
      orbG.addColorStop(0,    "#ffffff");
      orbG.addColorStop(0.55, "#f4f6f9");
      orbG.addColorStop(0.86, "#d4dce6");
      orbG.addColorStop(1,    "#9aa6b5");
      ctx.fillStyle = orbG;
      ctx.beginPath(); ctx.arc(0, 0, orbR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Viền xám bạc mảnh
      ctx.strokeStyle = "rgba(130, 145, 165, 0.78)";
      ctx.lineWidth = 2 * S;
      ctx.beginPath(); ctx.arc(0, 0, orbR, 0, Math.PI * 2); ctx.stroke();

      // Vệt bóng kính cong trắng ở nửa trên quả cầu
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, orbR - 2 * S, 0, Math.PI * 2); ctx.clip();
      const gl = ctx.createRadialGradient(-6 * S, -orbR * 0.7, 2 * S, 0, -orbR * 0.2, orbR * 0.9);
      gl.addColorStop(0, "rgba(255,255,255,0.92)");
      gl.addColorStop(0.5, "rgba(255,255,255,0.35)");
      gl.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.ellipse(0, -orbR * 0.36, orbR * 0.88, orbR * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Số tổng điểm xám than đậm sắc nét
      ctx.font = `700 ${Math.round(42 * S)}px 'Signika', 'Segoe UI', Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#262b33";
      ctx.fillText(String(this._resultData.total), 0, 2 * S);
      ctx.restore();

      // Chữ "THÊM LƯỢT" vàng kem nổi 3D khi ra Đôi
      if (this._isDouble) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this._orbPop * 2.2) * this._diceAlpha;
        ctx.translate(cx, orbY + 56 * S);
        ctx.scale(popScale, popScale);
        ctx.transform(1, 0, -0.10, 1, 0, 0);

        ctx.font = `700 ${Math.round(40 * S)}px 'Signika', 'Segoe UI', Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";

        ctx.lineWidth = 10 * S;
        ctx.strokeStyle = "rgba(62, 34, 0, 0.85)";
        ctx.strokeText("THÊM LƯỢT", 0, 3 * S);

        ctx.lineWidth = 7 * S;
        ctx.strokeStyle = "#7a4a00";
        ctx.strokeText("THÊM LƯỢT", 0, 0);

        const tg = ctx.createLinearGradient(0, -22 * S, 0, 20 * S);
        tg.addColorStop(0,    "#ffffff");
        tg.addColorStop(0.32, "#fff7a8");
        tg.addColorStop(0.68, "#ffd426");
        tg.addColorStop(1,    "#f59e0b");
        ctx.fillStyle = tg;
        ctx.fillText("THÊM LƯỢT", 0, 0);
        ctx.restore();
      }
    }
  }

  // ─────────────────────────────────────────────
  //  DRAW 3D ROUNDED MARBLE DIE (Isometric Top-Down Aligned)
  // ─────────────────────────────────────────────
  _drawRounded3DDie(ctx, cx, cy, radius, d) {
    const s = this._skinPalette || DICE_SKINS[this.skinKey] || DICE_SKINS.ruby;
    const fov = 5.4;
    const coreR = radius * 0.78;
    const bevelW = radius * 0.48;

    // Xoay 2 bước: (1) Đưa mặt kết quả về +Z -> (2) Xoay lăn + nghiêng góc nhìn Isometric từ trên xuống
    const transformVert = (v) => {
      const aligned = rotPoint(v, d.faceRx, d.faceRy, 0);
      return rotPoint(aligned, d.isoRx + d.curSpinX, d.isoRy + d.curSpinY, d.isoRz + d.curSpinZ);
    };

    const project = (v, rad) => {
      const [x, y, z] = transformVert(v);
      const persp = fov / (fov - z * 0.4);
      return [cx + x * rad * persp, cy + y * rad * persp, z];
    };

    const hullPts = convexHull(CORE_VERTS.map(v => project(v, coreR)));
    const traceHull = () => {
      ctx.beginPath();
      hullPts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
      ctx.closePath();
    };

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    traceHull();
    ctx.strokeStyle = s.outline;
    ctx.lineWidth = bevelW + 3.6;
    ctx.stroke();

    const bodyGrad = ctx.createRadialGradient(
      cx - radius * 0.35, cy - radius * 0.42, radius * 0.1,
      cx, cy, radius * 1.35
    );
    bodyGrad.addColorStop(0, s.bodyLight);
    bodyGrad.addColorStop(0.52, s.bodyMid);
    bodyGrad.addColorStop(1, s.bodyDark);
    traceHull();
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = bodyGrad;
    ctx.lineWidth = bevelW;
    ctx.stroke();
    ctx.restore();

    const facesToDraw = [];
    for (const f of CUBE_FACES) {
      const tv = f.verts.map(v => transformVert(v));
      const ux = tv[1][0] - tv[0][0], uy = tv[1][1] - tv[0][1], uz = tv[1][2] - tv[0][2];
      const vx = tv[3][0] - tv[0][0], vy = tv[3][1] - tv[0][1], vz = tv[3][2] - tv[0][2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      if (nz <= 0.06) continue;

      const avgZ = (tv[0][2] + tv[1][2] + tv[2][2] + tv[3][2]) * 0.25;
      const faceR = radius * 0.88;
      const pts = tv.map(([x, y, z]) => {
        const persp = fov / (fov - z * 0.4);
        return [cx + x * faceR * persp, cy + y * faceR * persp];
      });
      const len = Math.hypot(nx, ny, nz) || 1;
      const light = Math.max(0.48, Math.min(1.12, (nx * -0.3 + ny * -0.45 + nz * 0.84) / len + 0.18));
      facesToDraw.push({ num: f.num, pts, avgZ, light });
    }

    facesToDraw.sort((a, b) => a.avgZ - b.avgZ);

    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (const face of facesToDraw) {
      const [p0, p1, p2, p3] = face.pts;
      const tex = this._faceTex[face.num];

      const traceRoundedQuad = () => {
        const pts = [p0, p1, p2, p3];
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const prev = pts[(i + 3) % 4];
          const curr = pts[i];
          const next = pts[(i + 1) % 4];
          const a = lerp(curr, prev, 0.22);
          const b = lerp(curr, next, 0.22);
          if (i === 0) ctx.moveTo(a[0], a[1]); else ctx.lineTo(a[0], a[1]);
          ctx.quadraticCurveTo(curr[0], curr[1], b[0], b[1]);
        }
        ctx.closePath();
      };

      ctx.save();
      traceRoundedQuad();
      ctx.clip();
      ctx.transform(
        (p1[0] - p0[0]) / 128, (p1[1] - p0[1]) / 128,
        (p3[0] - p0[0]) / 128, (p3[1] - p0[1]) / 128,
        p0[0], p0[1]
      );
      ctx.drawImage(tex, 0, 0);
      ctx.restore();

      if (face.light < 0.96) {
        ctx.save();
        traceRoundedQuad();
        ctx.fillStyle = `rgba(10, 12, 24, ${(1 - face.light) * 0.45})`;
        ctx.fill();
        ctx.restore();
      }
      if (face.light > 0.85) {
        ctx.save();
        traceRoundedQuad();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // ─────────────────────────────────────────────
  //  DRAW CPVM 3D GOLDEN ARCADE BUTTON + FROSTED GLASS CURVED GAUGE
  // ─────────────────────────────────────────────
  _drawArcadeButtonAndArc(ctx, bx, by) {
    const S = Math.max(0.72, Math.min(1.18, Math.min(this._cw / 1128, this._ch / 636)));
    const isPressed = this._phase === "charging";
    const pushDepth = (2.2 + this._pushAnim * 10.8) * S;
    const shakeX = isPressed ? (Math.random() - 0.5) * this.chargeLevel * 2.2 * S : 0;
    const shakeY = isPressed ? (Math.random() - 0.5) * this.chargeLevel * 2.2 * S : 0;

    const traceCurvedCapsule = (cx, cy, radius, halfThick, a0, a1) => {
      const rOut = radius + halfThick;
      const rIn  = radius - halfThick;
      const c0x = cx + Math.cos(a0) * radius;
      const c0y = cy + Math.sin(a0) * radius;
      const c1x = cx + Math.cos(a1) * radius;
      const c1y = cy + Math.sin(a1) * radius;
      ctx.beginPath();
      ctx.arc(cx, cy, rOut, a0, a1, false);
      ctx.arc(c1x, c1y, halfThick, a1, a1 + Math.PI, false);
      ctx.arc(cx, cy, rIn, a1, a0, true);
      ctx.arc(c0x, c0y, halfThick, a0 + Math.PI, a0, false);
      ctx.closePath();
    };

    const traceRoundedPoly = (pts, cornerRatio = 0.24) => {
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const prev = pts[(i + pts.length - 1) % pts.length];
        const curr = pts[i];
        const next = pts[(i + 1) % pts.length];
        const pA = lerp(curr, prev, cornerRatio);
        const pB = lerp(curr, next, cornerRatio);
        if (i === 0) ctx.moveTo(pA[0], pA[1]); else ctx.lineTo(pA[0], pA[1]);
        ctx.quadraticCurveTo(curr[0], curr[1], pB[0], pB[1]);
      }
      ctx.closePath();
    };

    // ── 1) THANH TỤ LỰC KÍNH TỐI BÁN TRONG SUỐT (KHÔNG ĐƯỜNG KẺ GIỮA) ──
    const arcCy = by + 6 * S;
    const arcR = 94 * S;
    const halfT = 10.5 * S;
    const startA = Math.PI * 1.18;
    const endA = Math.PI * 1.82;

    ctx.save();
    traceCurvedCapsule(bx, arcCy, arcR, halfT, startA, endA);
    ctx.fillStyle = "rgba(15, 25, 30, 0.45)";
    ctx.fill();

    ctx.save();
    ctx.clip();
    traceCurvedCapsule(bx, arcCy + 1.8 * S, arcR, halfT, startA, endA);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
    ctx.lineWidth = 2.5 * S;
    ctx.stroke();

    const tc = this.themeConfig || DEFAULT_DICE_CONFIG;
    if (this.chargeLevel > 0.01) {
      const fillEnd = startA + (endA - startA) * this.chargeLevel;
      const fillGrad = ctx.createLinearGradient(bx - arcR, arcCy - arcR, bx + arcR, arcCy - arcR);
      fillGrad.addColorStop(0,    tc.arc_color_start || "#34d399");
      fillGrad.addColorStop(0.50, tc.arc_color_mid   || "#facc15");
      fillGrad.addColorStop(1,    tc.arc_color_end   || "#f43f5e");

      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(bx, arcCy, arcR, startA, fillEnd);
      ctx.strokeStyle = fillGrad;
      ctx.lineWidth = (halfT * 2) - 1.4 * S;
      ctx.shadowColor = this.chargeLevel > 0.72 ? (tc.arc_color_end || "#f43f5e") : (tc.arc_color_start || "#34d399");
      ctx.shadowBlur = 8 * S;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(bx, arcCy, arcR + 3.6 * S, startA, fillEnd);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.34)";
      ctx.lineWidth = 3.2 * S;
      ctx.stroke();
      ctx.restore();
    }

    [0.33, 0.66].forEach(frac => {
      const a = startA + (endA - startA) * frac;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a) * (arcR - halfT + 1.5 * S), arcCy + Math.sin(a) * (arcR - halfT + 1.5 * S));
      ctx.lineTo(bx + Math.cos(a) * (arcR + halfT - 1.5 * S), arcCy + Math.sin(a) * (arcR + halfT - 1.5 * S));
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.1 * S;
      ctx.stroke();
    });
    ctx.restore();

    traceCurvedCapsule(bx, arcCy, arcR, halfT, startA, endA);
    ctx.shadowColor = "rgba(175, 240, 255, 0.28)";
    ctx.shadowBlur = 4 * S;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1.2 * S;
    ctx.stroke();
    ctx.restore();

    // ── 2) CỤM NÚT XÚC XẮC 3D — CHẤT LIỆU KIM LOẠI + BÓNG KÍNH MỀM + AO ──
    ctx.save();
    ctx.translate(bx + shakeX, by + shakeY);

    const baseRx = 58 * S, baseRy = 50 * S;
    const capRx  = 44 * S, capRy  = 37 * S;

    // Bóng đổ mềm xuống bàn cờ
    ctx.save();
    const groundSh = ctx.createRadialGradient(0, 8 * S, baseRx * 0.4, 0, 8 * S, baseRx * 1.25);
    groundSh.addColorStop(0, "rgba(0, 0, 0, 0.48)");
    groundSh.addColorStop(0.7, "rgba(0, 0, 0, 0.18)");
    groundSh.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = groundSh;
    ctx.beginPath(); ctx.ellipse(0, 8 * S, baseRx * 1.22, baseRy * 1.15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Hào quang dịu quanh đế bạc
    ctx.save();
    ctx.shadowColor = isPressed ? "rgba(255, 248, 170, 0.92)" : (this._btnHover ? "rgba(255, 248, 195, 0.85)" : "rgba(255, 245, 195, 0.55)");
    ctx.shadowBlur = (isPressed ? 24 : this._btnHover ? 18 : 13) * S;
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.beginPath(); ctx.ellipse(0, 2 * S, baseRx + 1 * S, baseRy + 1 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Đế kim loại bạc Chrome 3D
    const chromeG = ctx.createLinearGradient(-baseRx, -baseRy, baseRx, baseRy);
    chromeG.addColorStop(0,    "#f8fafc");
    chromeG.addColorStop(0.22, "#cbd5e1");
    chromeG.addColorStop(0.48, "#64748b");
    chromeG.addColorStop(0.76, "#e2e8f0");
    chromeG.addColorStop(1,    "#475569");
    ctx.fillStyle = chromeG;
    ctx.beginPath(); ctx.ellipse(0, 2 * S, baseRx, baseRy, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = 1.5 * S;
    ctx.stroke();

    // Hốc lõm kim loại tối bên trong đế bạc
    const wellG = ctx.createLinearGradient(0, -capRy, 0, capRy);
    wellG.addColorStop(0, "#1e293b");
    wellG.addColorStop(0.55, "#334155");
    wellG.addColorStop(1, "#94a3b8");
    ctx.fillStyle = wellG;
    ctx.beginPath(); ctx.ellipse(0, 1.5 * S, capRx + 4 * S, capRy + 4 * S, 0, 0, Math.PI * 2); ctx.fill();

    // Ambient Occlusion tiếp xúc giữa thân nút vàng và đế bạc
    ctx.save();
    const aoGrad = ctx.createRadialGradient(0, 3 * S, capRx * 0.65, 0, 3 * S, capRx + 9 * S);
    aoGrad.addColorStop(0, "rgba(18, 12, 4, 0.68)");
    aoGrad.addColorStop(0.65, "rgba(18, 12, 4, 0.36)");
    aoGrad.addColorStop(1, "rgba(18, 12, 4, 0)");
    ctx.fillStyle = aoGrad;
    ctx.beginPath(); ctx.ellipse(0, 3.5 * S, capRx + 9 * S, capRy + 8 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Thân trụ nút 3D theo bảng màu Admin tùy chỉnh
    const btnTop = tc.btn_color_top || "#fff799";
    const btnMid = tc.btn_color_mid || "#ffd426";
    const btnBot = tc.btn_color_bot || "#cc7400";
    const btnDeep = darkenHex(btnBot, 0.72);
    const btnEmboss = darkenHex(btnBot, 0.85);

    const capY = 1.5 * S - pushDepth;
    const sideG = ctx.createLinearGradient(-capRx, 0, capRx, 0);
    sideG.addColorStop(0,    btnDeep);
    sideG.addColorStop(0.18, btnBot);
    sideG.addColorStop(0.45, btnMid);
    sideG.addColorStop(0.72, btnBot);
    sideG.addColorStop(0.90, btnMid);
    sideG.addColorStop(1,    btnDeep);
    ctx.fillStyle = sideG;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * S, capRx, capRy, 0, 0, Math.PI);
    ctx.lineTo(-capRx, capY);
    ctx.ellipse(0, capY, capRx, capRy, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = "rgba(35, 18, 0, 0.50)";
    ctx.lineWidth = 2.2 * S;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * S, capRx, capRy, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Mặt trên nút 3D
    const topG = ctx.createRadialGradient(-8 * S, capY - 14 * S, 4 * S, 0, capY + 2 * S, capRx * 1.12);
    topG.addColorStop(0,    btnTop);
    topG.addColorStop(0.45, btnMid);
    topG.addColorStop(0.86, btnBot);
    topG.addColorStop(1,    btnDeep);
    ctx.fillStyle = topG;
    ctx.beginPath(); ctx.ellipse(0, capY, capRx, capRy, 0, 0, Math.PI * 2); ctx.fill();

    // Rãnh tròn khắc chìm tinh tế
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.2 * S;
    ctx.beginPath(); ctx.ellipse(0, capY + 1.4 * S, capRx * 0.80, capRy * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = btnEmboss;
    ctx.globalAlpha *= 0.45;
    ctx.lineWidth = 1.3 * S;
    ctx.beginPath(); ctx.ellipse(0, capY + 0.2 * S, capRx * 0.80, capRy * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = this._btnAlpha || 1;

    // Lớp phủ bóng kính mềm (soft glossy reflection) nửa trên + phản sáng ấm mép dưới
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, capY, capRx - 1.5 * S, capRy - 1.5 * S, 0, 0, Math.PI * 2); ctx.clip();
    const glossG = ctx.createRadialGradient(-4 * S, capY - capRy * 0.78, 2 * S, 0, capY - capRy * 0.28, capRx * 0.92);
    glossG.addColorStop(0,    "rgba(255, 255, 255, 0.68)");
    glossG.addColorStop(0.48, "rgba(255, 255, 255, 0.22)");
    glossG.addColorStop(1,    "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glossG;
    ctx.beginPath(); ctx.ellipse(0, capY - capRy * 0.36, capRx * 0.92, capRy * 0.56, 0, 0, Math.PI * 2); ctx.fill();

    const rimGlow = ctx.createRadialGradient(0, capY + capRy * 0.9, 2 * S, 0, capY + capRy * 0.65, capRx * 0.75);
    rimGlow.addColorStop(0, "rgba(255, 248, 190, 0.35)");
    rimGlow.addColorStop(1, "rgba(255, 248, 190, 0)");
    ctx.fillStyle = rimGlow;
    ctx.beginPath(); ctx.ellipse(0, capY + capRy * 0.5, capRx * 0.78, capRy * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ── 3) ICON XÚC XẮC KHẮC NỔI LIỀN KHỐI BO GÓC MỀM ──
    ctx.save();
    ctx.translate(0, capY + 1.5 * S);

    const vTop = [0,       -19.5 * S];
    const vTR  = [19 * S,  -10.2 * S];
    const vBR  = [19.6 * S,  6.8 * S];
    const vBot = [3.2 * S,  16.8 * S];
    const vBL  = [-14.8 * S, 8.6 * S];
    const vTL  = [-18.4 * S, -9.6 * S];
    const vC   = [1.4 * S,  -0.8 * S];
    const outerHex = [vTop, vTR, vBR, vBot, vBL, vTL];

    ctx.save();
    ctx.translate(0, 1.5 * S);
    traceRoundedPoly(outerHex, 0.24);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 2.0 * S;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();

    ctx.save();
    traceRoundedPoly(outerHex, 0.24);
    ctx.clip();

    const fillTriFace = (pts, fill) => {
      ctx.beginPath();
      pts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    fillTriFace([vTop, vTR, vC, vTL],   "rgba(255, 255, 255, 0.48)");
    fillTriFace([vTL,  vC,  vBot, vBL], "rgba(255, 255, 255, 0.16)");
    fillTriFace([vC,   vTR, vBR, vBot], "rgba(0, 0, 0, 0.12)");

    const strokeYCrease = (offsetY, color, lw) => {
      ctx.save();
      ctx.translate(0, offsetY);
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(vTL[0], vTL[1]); ctx.lineTo(vC[0], vC[1]); ctx.lineTo(vTR[0], vTR[1]);
      ctx.moveTo(vC[0],  vC[1]);  ctx.lineTo(vBot[0], vBot[1]);
      ctx.stroke();
      ctx.restore();
    };
    strokeYCrease(1.2 * S, "rgba(255, 255, 255, 0.52)", 1.6 * S);
    strokeYCrease(0,       btnEmboss,                   1.55 * S);
    ctx.restore();

    traceRoundedPoly(outerHex, 0.24);
    ctx.strokeStyle = btnEmboss;
    ctx.lineWidth = 1.75 * S;
    ctx.lineJoin = "round";
    ctx.stroke();

    const drawEmbossedPip = (px, py, rx, ry, rot) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
      ctx.beginPath(); ctx.ellipse(px * S, (py + 1.2) * S, rx * S, ry * S, rot, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = btnEmboss;
      ctx.beginPath(); ctx.ellipse(px * S, py * S, rx * S, ry * S, rot, 0, Math.PI * 2); ctx.fill();
    };

    [[-5.8, -10.5], [3.8, -13.5], [1.2, -6.8], [9.8, -9.8]].forEach(([px, py]) => drawEmbossedPip(px, py, 2.2, 1.35, -0.2));
    drawEmbossedPip(-6.8, 3.8, 2.2, 2.5, 0.28);
    drawEmbossedPip(9.6, 2.8, 1.85, 2.35, -0.28);
    drawEmbossedPip(15.0, 6.6, 1.85, 2.35, -0.28);

    ctx.restore();
    ctx.restore();
  }

  // ─────────────────────────────────────────────
  //  DESTROY
  // ─────────────────────────────────────────────
  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    this.active = false;
    this.rolling = false;
    this.isHolding = false;

    const sc = this.scene;
    if (sc?.events) sc.events.off("update", this._update, this);
    if (sc?.socket && this._onDiceCfgSocket) {
      sc.socket.off("dice:config_updated", this._onDiceCfgSocket);
      this._onDiceCfgSocket = null;
    }
    if (sc?.input?.keyboard) {
      if (this._kbDown) sc.input.keyboard.off("keydown-SPACE", this._kbDown);
      if (this._kbUp) sc.input.keyboard.off("keyup-SPACE", this._kbUp);
    }
    if (this._hitZone) {
      try { this._hitZone.destroy(); } catch {}
      this._hitZone = null;
    }
    if (this._boardDimRect) {
      try { this._boardDimRect.destroy(); } catch {}
      this._boardDimRect = null;
    }
    if (this._resizeObs) {
      try { this._resizeObs.disconnect(); } catch {}
      this._resizeObs = null;
    }
    if (this._syncCanvasSize) {
      window.removeEventListener("resize", this._syncCanvasSize);
    }
    if (this._canvas) {
      try { this._canvas.remove(); } catch {}
      this._canvas = null;
      this._ctx = null;
    }
  }
}

/**
 * Live Interactive Preview Engine cho Admin Studio (Sub-tab 11: Xúc Xắc 3D & Nút Tung)
 * Dùng chung 100% hàm vẽ khối 3D & nút bấm với PowerDiceSystem trong trận thật.
 */
export function createDiceStudioPreview(canvas, initialConfig = {}, { onPickLanding = null } = {}) {
  const ctx = canvas.getContext("2d");
  const dummy = new PowerDiceSystem(null);
  dummy.applyDiceConfig({ ...DEFAULT_DICE_CONFIG, ...initialConfig });
  dummy._btnAlpha = 1;
  dummy._pushAnim = 1;
  dummy._phase = "ready";

  let W = 720, H = 405;
  let rafId = null;
  let destroyed = false;
  let holding = false;
  let editPlacement = false;
  let dragMode = null; // "center" | "v1" | "v2" | null
  let lastTs = performance.now();

  function resize(w, h) {
    W = Math.max(320, Math.round(w || 720));
    H = Math.max(180, Math.round(h || 405));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dummy._cw = W;
    dummy._ch = H;
  }

  function getLayoutPoints() {
    const tc = dummy.themeConfig || DEFAULT_DICE_CONFIG;
    const S = Math.max(0.7, Math.min(1.2, Math.min(W / 1128, H / 636)));
    const lx = W * Math.max(0.18, Math.min(0.82, Number(tc.land_x ?? 0.508)));
    const ly = H * Math.max(0.22, Math.min(0.78, Number(tc.land_y ?? 0.435)));
    const d1dx = Number.isFinite(Number(tc.die1_dx)) ? Number(tc.die1_dx) : -36;
    const d1dy = Number.isFinite(Number(tc.die1_dy)) ? Number(tc.die1_dy) : -18;
    const d2dx = Number.isFinite(Number(tc.die2_dx)) ? Number(tc.die2_dx) : 36;
    const d2dy = Number.isFinite(Number(tc.die2_dy)) ? Number(tc.die2_dy) : 18;
    return {
      S, lx, ly,
      v1x: lx + d1dx * S, v1y: ly + d1dy * S,
      v2x: lx + d2dx * S, v2y: ly + d2dy * S,
    };
  }

  function updateDragFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) * (W / rect.width);
    const py = (e.clientY - rect.top) * (H / rect.height);
    const { S, lx, ly } = getLayoutPoints();

    if (dragMode === "v1") {
      const die1_dx = Math.max(-180, Math.min(180, Math.round((px - lx) / S)));
      const die1_dy = Math.max(-140, Math.min(140, Math.round((py - ly) / S)));
      dummy.applyDiceConfig({ ...dummy.themeConfig, die1_dx, die1_dy });
      onPickLanding?.({ die1_dx, die1_dy });
    } else if (dragMode === "v2") {
      const die2_dx = Math.max(-180, Math.min(180, Math.round((px - lx) / S)));
      const die2_dy = Math.max(-140, Math.min(140, Math.round((py - ly) / S)));
      dummy.applyDiceConfig({ ...dummy.themeConfig, die2_dx, die2_dy });
      onPickLanding?.({ die2_dx, die2_dy });
    } else {
      const land_x = Number(Math.max(0.18, Math.min(0.82, px / W)).toFixed(3));
      const land_y = Number(Math.max(0.22, Math.min(0.78, py / H)).toFixed(3));
      dummy.applyDiceConfig({ ...dummy.themeConfig, land_x, land_y });
      onPickLanding?.({ land_x, land_y });
    }
  }

  function testRoll(forceDouble = false) {
    holding = false;
    dragMode = null;
    const d1 = forceDouble ? 6 : (1 + Math.floor(Math.random() * 6));
    const d2 = forceDouble ? 6 : (1 + Math.floor(Math.random() * 6));
    dummy._launchDiceFromTopRight(Math.max(0.45, dummy.chargeLevel || 0.7), d1, d2);
    dummy._resultData = { d1, d2, total: d1 + d2 };
    dummy._isDouble = (d1 === d2);
    dummy._orbPop = 0;
  }

  const onDown = (e) => {
    e.preventDefault();
    if (editPlacement) {
      const rect = canvas.getBoundingClientRect();
      const px = (e.clientX - rect.left) * (W / rect.width);
      const py = (e.clientY - rect.top) * (H / rect.height);
      const { v1x, v1y, v2x, v2y } = getLayoutPoints();
      const distV1 = Math.hypot(px - v1x, py - v1y);
      const distV2 = Math.hypot(px - v2x, py - v2y);
      if (distV1 <= 26 && distV1 <= distV2) dragMode = "v1";
      else if (distV2 <= 26) dragMode = "v2";
      else dragMode = "center";
      updateDragFromEvent(e);
      return;
    }
    if (dummy._phase === "ready") {
      holding = true;
      dummy._phase = "charging";
      dummy.chargeLevel = 0.08;
      dummy.chargeDir = 1;
    }
  };
  const onMove = (e) => {
    if (editPlacement && dragMode) {
      updateDragFromEvent(e);
    }
  };
  const onUp = () => {
    if (dragMode) {
      dragMode = null;
      return;
    }
    if (holding && dummy._phase === "charging") {
      holding = false;
      testRoll(false);
    }
  };

  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);

  function drawPlacementOverlay(ts) {
    const tc = dummy.themeConfig || DEFAULT_DICE_CONFIG;
    const { S, lx, ly, v1x, v1y, v2x, v2y } = getLayoutPoints();

    const dirDef = DICE_THROW_DIRS.find(x => x.id === tc.throw_dir) || DICE_THROW_DIRS[0];
    const sx = W * ((dirDef.s1[0] + dirDef.s2[0]) * 0.5);
    const sy = H * ((dirDef.s1[1] + dirDef.s2[1]) * 0.5);
    const ctrlX = (sx + lx) * 0.5;
    const ctrlY = Math.min(sy, ly) - 55 * S;

    ctx.save();
    // 1) Mũi tên đường bay cong nét đứt từ hướng tung -> điểm rơi chung
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -(ts * 0.035);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.92)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(ctrlX, ctrlY, lx, ly);
    ctx.stroke();
    ctx.setLineDash([]);

    // Điểm xuất phát
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.font = "700 11px 'Signika', sans-serif";
    ctx.textAlign = sx > W * 0.5 ? "right" : "left";
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText(`Hướng: ${dirDef.label}`, sx + (sx > W * 0.5 ? -10 : 10), sy + 4);

    // Đường nối mảnh từ tâm chung tới V1 & V2
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx, ly); ctx.lineTo(v1x, v1y);
    ctx.moveTo(lx, ly); ctx.lineTo(v2x, v2y);
    ctx.stroke();

    // 2) Vẽ trực tiếp 2 viên xúc xắc 3D đúng kích thước thật (dice_scale) tại V1 & V2 để căn chỉnh siêu trực quan!
    const diceScale = Math.max(0.65, Math.min(1.6, Number(tc.dice_scale ?? 1.0)));
    const previewR = Math.max(17, Math.min(23, Math.round(Math.min(W, H) * 0.034))) * diceScale;
    const drawDieHandle = (x, y, tag, strokeCol, active, faceRx, faceRy, isoRx, isoRy, isoRz) => {
      ctx.save();
      ctx.globalAlpha = active ? 0.96 : 0.85;
      dummy._drawRounded3DDie(ctx, x, y, previewR, { faceRx, faceRy, isoRx, isoRy, isoRz, curSpinX: 0, curSpinY: 0, curSpinZ: 0 });
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = active ? 2.6 : 1.6;
      ctx.setLineDash(active ? [] : [4, 3]);
      ctx.beginPath(); ctx.arc(x, y, previewR * 1.38, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Badge V1 / V2 nhỏ phía trên
      ctx.fillStyle = "rgba(6, 14, 28, 0.85)";
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - 13, y - previewR * 1.38 - 17, 26, 16, 4);
      else ctx.rect(x - 13, y - previewR * 1.38 - 17, 26, 16);
      ctx.fill(); ctx.stroke();
      ctx.font = "700 10.5px 'Signika', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = strokeCol;
      ctx.fillText(tag, x, y - previewR * 1.38 - 9);
      ctx.restore();
    };
    drawDieHandle(v1x, v1y, "V1", "#fde047", dragMode === "v1", Math.PI, 0, 0.92, 0.34, -0.22);
    drawDieHandle(v2x, v2y, "V2", "#38bdf8", dragMode === "v2", 0, 0, 0.90, 0.26, -0.16);

    // 3) Tâm chung (+) để kéo cả 2 viên cùng lúc
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(lx - 11, ly); ctx.lineTo(lx + 11, ly);
    ctx.moveTo(lx, ly - 11); ctx.lineTo(lx, ly + 11);
    ctx.stroke();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();

    // Nhãn hướng dẫn ngắn gọn góc trên trái
    const coordLabel = `Kéo V1 / V2 để chỉnh từng viên • Kéo nền/tâm (+) để dời cả 2 viên`;
    ctx.font = "700 11.5px 'Signika', sans-serif";
    const tw = ctx.measureText(coordLabel).width + 18;
    ctx.fillStyle = "rgba(6, 14, 28, 0.86)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(10, 10, tw, 24, 6); else ctx.rect(10, 10, tw, 24);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(coordLabel, 19, 22);
    ctx.restore();
  }

  function loop(ts) {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    ctx.clearRect(0, 0, W, H);

    // Chế độ chỉnh điểm rơi trên bản đồ -> hiển thị map sáng rõ + tâm ngắm & mũi tên đường bay
    if (editPlacement && (dummy._phase === "ready" || dummy._phase === "charging")) {
      drawPlacementOverlay(ts);
      return;
    }

    // Nền tối dịu giống trong trận khi hiện nút
    const targetDim = (dummy._phase === "ready" || dummy._phase === "charging") ? 0.36 : 0;
    dummy._dimAlpha += (targetDim - dummy._dimAlpha) * Math.min(1, dt * 8);
    if (dummy._dimAlpha > 0.005) {
      ctx.fillStyle = `rgba(6, 12, 24, ${dummy._dimAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (dummy._phase === "ready" || dummy._phase === "charging") {
      const targetPush = dummy._phase === "charging" ? 0 : 1;
      dummy._pushAnim += (targetPush - dummy._pushAnim) * Math.min(1, dt * 18);
      if (dummy._phase === "charging") {
        dummy.chargeLevel += dummy.chargeDir * dt * 1.35;
        if (dummy.chargeLevel >= 1) { dummy.chargeLevel = 1; dummy.chargeDir = -1; }
        if (dummy.chargeLevel <= 0.06) { dummy.chargeLevel = 0.06; dummy.chargeDir = 1; }
      } else {
        dummy.chargeLevel += (0.62 - dummy.chargeLevel) * Math.min(1, dt * 4);
      }

      const diceScale = Math.max(0.65, Math.min(1.6, Number(dummy.themeConfig?.dice_scale ?? 1.0)));
      const idleR = Math.max(18, Math.min(26, Math.round(Math.min(W, H) * 0.056))) * diceScale;
      const dLeft = { faceRx: 0, faceRy: 0, isoRx: 0.72, isoRy: 0.45, isoRz: -0.15, curSpinX: Math.sin(ts * 0.0012) * 0.25, curSpinY: ts * 0.0007, curSpinZ: 0 };
      const dRight = { faceRx: Math.PI / 2, faceRy: 0, isoRx: 0.72, isoRy: -0.45, isoRz: 0.15, curSpinX: Math.cos(ts * 0.0012) * 0.25, curSpinY: -ts * 0.0007, curSpinZ: 0 };
      dummy._drawRounded3DDie(ctx, W * 0.20, H * 0.56, idleR, dLeft);
      dummy._drawRounded3DDie(ctx, W * 0.80, H * 0.56, idleR, dRight);

      dummy._drawArcadeButtonAndArc(ctx, W * 0.5, H * 0.58);
      return;
    }

    dummy._ctx = ctx;
    dummy._update(ts, dt * 1000);
    if (dummy._phase === "idle") {
      dummy._phase = "ready";
      dummy._btnAlpha = 1;
      dummy._pushAnim = 1;
      dummy.chargeLevel = 0.62;
    }
  }

  resize(canvas.clientWidth || 720, canvas.clientHeight || 405);
  rafId = requestAnimationFrame(loop);

  return {
    resize,
    setConfig(cfg) {
      dummy.applyDiceConfig(cfg);
    },
    setEditPlacement(on) {
      editPlacement = Boolean(on);
      canvas.style.cursor = editPlacement ? "crosshair" : "pointer";
    },
    testRoll,
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    },
  };
}
