// =============================================================================
// src/scenes/components/PowerDiceSystem.js — v5.0 Modular 3D Dice Controller
// =============================================================================
import {
  DICE_SKINS,
  PIP_COORDS,
  CORE_VERTS,
  CUBE_FACES,
  FACE_TARGET_ROT,
  rotPoint,
  convexHull,
  DICE_BTN_PRESETS,
  DICE_ARC_PRESETS,
  DICE_THROW_DIRS,
  DEFAULT_DICE_CONFIG,
  darkenHex,
  resolveDiceSkinPalette,
  buildDiceFaceTextures,
} from "./dice/dicePresetsAndMath.js";
import { diceCanvasRendererMethods } from "./dice/diceCanvasRenderer.js";
import { createDiceStudioPreviewFactory } from "./dice/diceStudioPreview.js";

export {
  DICE_SKINS,
  DICE_BTN_PRESETS,
  DICE_ARC_PRESETS,
  DICE_THROW_DIRS,
  DEFAULT_DICE_CONFIG,
  resolveDiceSkinPalette,
};

export default class PowerDiceSystem {
  constructor(scene, { singleDie = false, onRoll = null, inputDepth = 215 } = {}) {
    this.scene        = scene;
    this.singleDie    = singleDie;
    this.onRoll       = onRoll;
    this.inputDepth   = inputDepth;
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
    const canvasId = this.singleDie ? "power-dice-forest-canvas" : "power-dice-3d-canvas";
    const prev = document.getElementById(canvasId);
    if (prev) prev.remove();

    const cv = document.createElement("canvas");
    cv.id = canvasId;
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
      .setDepth(this.inputDepth)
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
    sc.events.once("shutdown", this.destroy, this);
    sc.events.once("destroy", this.destroy, this);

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

    if (this.onRoll) {
      this._phase = "idle";
      this.onRoll();
      return;
    }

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
        endX: this.singleDie ? cx : cx + d1dx * S,
        endY: this.singleDie ? cy : cy + d1dy * S,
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
    this._dice = (this.singleDie ? configs.slice(0, 1) : configs).map((cfg) => {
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
    if (this.singleDie) {
      total = Math.min(6, Math.max(1, Number(resultData) || 1));
      d1 = total;
      d2 = null;
    } else if (typeof resultData === "object" && resultData !== null) {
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
    this._isDouble = !this.singleDie && d1 === d2;
    this._orbPop = 0;

    // Nếu xúc xắc chưa bay (ví dụ chế độ Auto) -> tung ngay từ trên-phải sang
    if (this._phase !== "flying" || this._dice.length !== (this.singleDie ? 1 : 2)) {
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
    const targetDim = !this.singleDie && (this._phase === "ready" || this._phase === "charging") ? 0.44 : 0;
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
        this._phaseTimer = this.singleDie ? 0.48 : 2.25;
        this._orbPop = 0;
        // Nổ thêm hào quang nếu ra Đôi
        if (this._isDouble) {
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
    if (sc?.events) {
      sc.events.off("update", this._update, this);
      sc.events.off("shutdown", this.destroy, this);
      sc.events.off("destroy", this.destroy, this);
    }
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

Object.assign(PowerDiceSystem.prototype, diceCanvasRendererMethods);

export const createDiceStudioPreview = createDiceStudioPreviewFactory(PowerDiceSystem);
