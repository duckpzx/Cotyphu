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

function buildDiceFaceTextures(skinKey) {
  const s = DICE_SKINS[skinKey] || DICE_SKINS.ruby;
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
      g.fillStyle = skinKey === "ivory" && n !== 1 ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.62)";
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

    this.skinKey      = "ruby"; // Mặc định Hồng Ngọc — sẵn sàng mở rộng Admin chọn skin sau
    this._faceTex     = buildDiceFaceTextures(this.skinKey);

    this._canvas      = null;
    this._ctx         = null;
    this._host        = null;
    this._resizeObs   = null;
    this._cw          = 1128;
    this._ch          = 636;

    this._hitZone     = null;
    this._btnHover    = false;
    this._btnAlpha    = 0;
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
    this._bannerText  = "";
    this._bannerColor = "#ffe84d";
    this._bannerAlpha = 0;
    this._destroyed   = false;
  }

  setSkin(skinKey) {
    if (!DICE_SKINS[skinKey]) return;
    this.skinKey = skinKey;
    this._faceTex = buildDiceFaceTextures(skinKey);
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
    this._bannerText = "";
    this._bannerAlpha = 0;
    this._diceAlpha = 1;
    this._btnAlpha = 0;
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
    this._bannerText = "";
    this._bannerAlpha = 0;
    if (this._hitZone) {
      this._hitZone.setVisible(false);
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

    const S = Math.max(0.7, Math.min(1.2, Math.min(W / 1128, H / 636)));
    const cx = W * 0.508;
    const cy = H * 0.414;
    const gapX = 46 * S;
    const gapY = 15 * S;
    const durBase = 0.86 + power * 0.16;

    // Tung từ góc trên-phải màn hình chéo xuống đúng vị trí 2 viên xúc xắc chuẩn trên sân bàn cờ
    // Góc nghỉ Isometric nhìn từ trên xuống (mặt kết quả nằm ở MẶT TRÊN, lộ 2 mặt cạnh bên dưới giống map)
    const configs = [
      {
        val: d1,
        delay: 0,
        startX: W * 0.88,
        startY: H * 0.12,
        endX: cx - gapX,
        endY: cy - gapY,
        isoRx: 0.56,   // nghiêng mặt kết quả lên trên (nhìn từ trên xuống cùng chiều map)
        isoRy: -0.34,
        isoRz: -0.18,
        spinDir: -1,
      },
      {
        val: d2,
        delay: 0.085,
        startX: W * 0.94,
        startY: H * 0.20,
        endX: cx + gapX,
        endY: cy + gapY,
        isoRx: 0.54,
        isoRy: 0.36,
        isoRz: 0.16,
        spinDir: 1,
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

    const isLuckyDouble = (d1 === 1 && d2 === 1) || (d1 === 6 && d2 === 6);
    if (isLuckyDouble) {
      this._bannerText = `${total} • ĐÔI ${d1}! ĐI TIẾP!`;
      this._bannerColor = "#5eead4";
    } else if (d1 === d2) {
      this._bannerText = `${total} (ĐÔI ${d1}!)`;
      this._bannerColor = "#fde047";
    } else {
      this._bannerText = `${total}`;
      this._bannerColor = "#fff066";
    }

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
        const baseR = Math.max(17, Math.min(23, Math.round(Math.min(W, H) * 0.034)));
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
        this._phaseTimer = 0.85;
        // Nổ thêm hào quang nếu ra Đôi
        if (this._resultData.d1 === this._resultData.d2) {
          this._dice.forEach(d => this._spawnGroundImpact(d.x, d.y + 20, true));
        }
      } else if (this._phase === "settled") {
        this._bannerAlpha = Math.min(1, this._bannerAlpha + dt * 5);
        this._phaseTimer -= dt;
        if (this._phaseTimer <= 0) {
          this._phase = "fadeout";
          this._phaseTimer = 0.26;
        }
      } else if (this._phase === "fadeout") {
        this._phaseTimer -= dt;
        this._diceAlpha = Math.max(0, this._phaseTimer / 0.26);
        this._bannerAlpha = this._diceAlpha;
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
    const baseRadius = Math.max(17, Math.min(23, Math.round(Math.min(this._cw, this._ch) * 0.034)));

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

    // 5) Nhãn tổng điểm / Đôi nổi phía trên 2 viên xúc xắc
    if (this._bannerText && this._bannerAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this._bannerAlpha;
      const fontSize = Math.round(Math.max(28, Math.min(48, this._ch * 0.068)));
      ctx.font = `700 ${fontSize}px 'Signika', 'Segoe UI', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const ty = this._ch * 0.31;
      ctx.lineWidth = 7;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#4a1e00";
      ctx.strokeText(this._bannerText, this._cw * 0.5, ty);
      ctx.fillStyle = this._bannerColor;
      ctx.fillText(this._bannerText, this._cw * 0.5, ty);
      ctx.restore();
    }
  }

  // ─────────────────────────────────────────────
  //  DRAW 3D ROUNDED MARBLE DIE (Isometric Top-Down Aligned)
  // ─────────────────────────────────────────────
  _drawRounded3DDie(ctx, cx, cy, radius, d) {
    const s = DICE_SKINS[this.skinKey] || DICE_SKINS.ruby;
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

    if (this.chargeLevel > 0.01) {
      const fillEnd = startA + (endA - startA) * this.chargeLevel;
      const fillGrad = ctx.createLinearGradient(bx - arcR, arcCy - arcR, bx + arcR, arcCy - arcR);
      fillGrad.addColorStop(0, "#34d399");
      fillGrad.addColorStop(0.45, "#facc15");
      fillGrad.addColorStop(0.80, "#fb923c");
      fillGrad.addColorStop(1, "#f43f5e");

      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(bx, arcCy, arcR, startA, fillEnd);
      ctx.strokeStyle = fillGrad;
      ctx.lineWidth = (halfT * 2) - 1.4 * S;
      ctx.shadowColor = this.chargeLevel > 0.72 ? "rgba(244,63,94,0.55)" : "rgba(52,211,153,0.45)";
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

    // Thân trụ nút vàng 3D
    const capY = 1.5 * S - pushDepth;
    const sideG = ctx.createLinearGradient(-capRx, 0, capRx, 0);
    sideG.addColorStop(0,    "#a14d00");
    sideG.addColorStop(0.18, "#f59e0b");
    sideG.addColorStop(0.45, "#fbbf24");
    sideG.addColorStop(0.72, "#d97706");
    sideG.addColorStop(0.90, "#f59e0b");
    sideG.addColorStop(1,    "#8c3f00");
    ctx.fillStyle = sideG;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * S, capRx, capRy, 0, 0, Math.PI);
    ctx.lineTo(-capRx, capY);
    ctx.ellipse(0, capY, capRx, capRy, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = "rgba(65, 28, 0, 0.55)";
    ctx.lineWidth = 2.2 * S;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * S, capRx, capRy, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Mặt trên nút vàng 3D
    const topG = ctx.createRadialGradient(-8 * S, capY - 14 * S, 4 * S, 0, capY + 2 * S, capRx * 1.12);
    topG.addColorStop(0,    "#fff799");
    topG.addColorStop(0.42, "#ffd426");
    topG.addColorStop(0.82, "#f5a000");
    topG.addColorStop(1,    "#cc7400");
    ctx.fillStyle = topG;
    ctx.beginPath(); ctx.ellipse(0, capY, capRx, capRy, 0, 0, Math.PI * 2); ctx.fill();

    // Rãnh tròn khắc chìm tinh tế
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.2 * S;
    ctx.beginPath(); ctx.ellipse(0, capY + 1.4 * S, capRx * 0.80, capRy * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(160, 88, 0, 0.42)";
    ctx.lineWidth = 1.3 * S;
    ctx.beginPath(); ctx.ellipse(0, capY + 0.2 * S, capRx * 0.80, capRy * 0.78, 0, 0, Math.PI * 2); ctx.stroke();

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
    fillTriFace([vTop, vTR, vC, vTL],   "rgba(255, 249, 175, 0.72)");
    fillTriFace([vTL,  vC,  vBot, vBL], "rgba(245, 190, 32, 0.48)");
    fillTriFace([vC,   vTR, vBR, vBot], "rgba(218, 146, 8, 0.45)");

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
    strokeYCrease(0,       "rgba(184, 107, 0, 0.78)",   1.55 * S);
    ctx.restore();

    traceRoundedPoly(outerHex, 0.24);
    ctx.strokeStyle = "rgba(184, 107, 0, 0.84)";
    ctx.lineWidth = 1.75 * S;
    ctx.lineJoin = "round";
    ctx.stroke();

    const drawEmbossedPip = (px, py, rx, ry, rot) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
      ctx.beginPath(); ctx.ellipse(px * S, (py + 1.2) * S, rx * S, ry * S, rot, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#b86b00";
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
    if (sc?.input?.keyboard) {
      if (this._kbDown) sc.input.keyboard.off("keydown-SPACE", this._kbDown);
      if (this._kbUp) sc.input.keyboard.off("keyup-SPACE", this._kbUp);
    }
    if (this._hitZone) {
      try { this._hitZone.destroy(); } catch {}
      this._hitZone = null;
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
