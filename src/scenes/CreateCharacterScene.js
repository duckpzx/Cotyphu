// =============================================================================
// src/scenes/CreateCharacterScene.js — Starter Character Selection & Creation
// =============================================================================
import { isBoardDemo, prepareBoardDemo } from "../utils/boardDemoEntry.js";
import { SERVER_URL } from "../config.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { getCharacterDisplayName } from "../shared/characterCatalog.js";
import { createJellyBadge } from "../utils/jellyBadge.js";
import { setupClickSound } from "../utils/clickSound.js";

const STARTER_ARCHETYPES = {
  Dark_Oracle: {
    role: "Chiến Thuật",
    jellyPalette: "purple",
    accentNum: 0xa855f7,
    glowNum: 0xd8b4fe,
  },
  Forest_Ranger: {
    role: "Kinh Tế",
    jellyPalette: "green",
    accentNum: 0x22c55e,
    glowNum: 0x86efac,
  },
  Golem: {
    role: "Phòng Thủ",
    jellyPalette: "blue",
    accentNum: 0x0ea5e9,
    glowNum: 0x7dd3fc,
  },
  Minotaur: {
    role: "Tấn Công",
    jellyPalette: "gold",
    accentNum: 0xf97316,
    glowNum: 0xfde047,
  },
};

const DEFAULT_ARCHETYPE = {
  role: "Tân Thủ",
  jellyPalette: "amber",
  accentNum: 0xf59e0b,
  glowNum: 0xfde68a,
};

export default class CreateCharacterScene extends Phaser.Scene {
  constructor() {
    super("CreateCharacterScene");
    this.characters = [];
    this.selectedCharacter = null;
    this.selectedIndex = 0;
    this.characterSprites = [];
    this.pedestals = [];
    this.nameLabels = [];
    this.roleBadges = [];
    this.nameInput = null;
    this._inputWrapper = null;
    this._spotlight = null;
    this._activeRing = null;
    this._ringTween = null;
    this._ambientTimer = null;
    this._skillCard = null;
    this._cardRoleBadge = null;
    this._bgObj = null;
  }

  preload() {
    this.load.image("create_bg", "./assets/scenes/bg_create_char.png");
    this.load.image("podium", "assets/ui/shared/podium.png");
    this.load.image("banner", "assets/ui/shared/banner_cr_ch.png");
  }

  async create() {
    const { width, height } = this.scale;
    setupClickSound(this);

    // ── Background ──────────────────────────────────────────────────────────
    const bg = this.add.image(width / 2, height / 2, "create_bg");
    bg.setScale(Math.max(width / bg.width, height / bg.height)).setDepth(0);
    this._bgObj = bg;

    // ── Rotating light rays (mềm, xoay chậm tạo chiều sâu) ──────────────────
    const rayContainer = this.add.container(width / 2, height * 0.40).setDepth(1);
    const rays = this.add.graphics();
    const rayCount = 16;
    const radius = Math.max(width, height) * 0.78;
    for (let i = 0; i < rayCount; i++) {
      const a0 = (i / rayCount) * Math.PI * 2;
      const a1 = a0 + (Math.PI / rayCount) * 0.65;
      rays.fillStyle(0xffffff, 0.06);
      rays.beginPath();
      rays.moveTo(0, 0);
      rays.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
      rays.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      rays.closePath();
      rays.fillPath();
    }
    rayContainer.add(rays);
    this.tweens.add({
      targets: rayContainer,
      angle: 360,
      duration: 54000,
      repeat: -1,
      ease: "Linear",
    });

    // ── Floating ambient sparkles ───────────────────────────────────────────
    this._startAmbientSparkles(width, height);

    // ── Title banner ────────────────────────────────────────────────────────
    this._buildTitleBanner(width);

    // ── Spotlight beam & active magic ring ──────────────────────────────────
    this._spotlight = this.add.graphics().setDepth(3).setBlendMode(Phaser.BlendModes.ADD);
    this._activeRing = this.add.graphics().setDepth(5).setBlendMode(Phaser.BlendModes.ADD);

    // ── Transparent Frosted-Glass Skill Info Bar ────────────────────────────
    this._buildFrostedSkillCard(width, height);

    // ── Load starter characters ─────────────────────────────────────────────
    await this.loadCharacters();

    // ── Name input + 3D Candy Pill "VÀO GAME" button ────────────────────────
    this.createNameInput(width, height);

    // ── Cleanup on shutdown ─────────────────────────────────────────────────
    this.events.once("shutdown", () => {
      if (this._ambientTimer) { this._ambientTimer.remove(false); this._ambientTimer = null; }
      if (this._ringTween) { this._ringTween.stop(); this._ringTween = null; }
      if (this._resizeHandler) { window.removeEventListener("resize", this._resizeHandler); this._resizeHandler = null; }
      if (this._inputWrapper) { this._inputWrapper.remove(); this._inputWrapper = null; }
      if (this.nameInput) { this.nameInput.remove(); this.nameInput = null; }
    });
  }

  _startAmbientSparkles(width, height) {
    this._ambientTimer = this.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        const sx = Phaser.Math.Between(Math.round(width * 0.08), Math.round(width * 0.92));
        const sy = Phaser.Math.Between(Math.round(height * 0.34), Math.round(height * 0.80));
        const r = Phaser.Math.FloatBetween(1.8, 3.6);
        const dot = this.add.circle(sx, sy, r, 0xfff8d6, 0)
          .setDepth(2)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
          targets: dot,
          y: sy - Phaser.Math.Between(45, 105),
          x: sx + Phaser.Math.Between(-22, 22),
          alpha: { from: 0, to: 0.72 },
          duration: 1200,
          yoyo: true,
          ease: "Sine.easeInOut",
          onComplete: () => dot.destroy(),
        });
      },
    });
  }

  _buildTitleBanner(width) {
    const bx = width / 2;
    const by = 58;
    const bannerImg = this.add.image(bx, by, "banner").setOrigin(0.5).setScale(0.70).setDepth(10);
    this.tweens.add({
      targets: bannerImg,
      y: by - 3,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  /**
   * Vẽ thanh thông tin kỹ năng dạng kính mờ trong suốt (Frosted Glass transparent + blur thật từ nền phía sau)
   * đồng bộ hoàn toàn với phong cách Bảng Xếp Hạng (RatingScene).
   */
  _createFrostedGlassTexture(key, x, y, w, h, radius = 18) {
    const DPR = 2;
    if (this.textures.exists(key)) this.textures.remove(key);
    const tex = this.textures.createCanvas(key, Math.round(w * DPR), Math.round(h * DPR));
    const ctx = tex.getContext();
    ctx.scale(DPR, DPR);

    const drawRoundRect = (rx, ry, rw, rh, rr) => {
      const r = Math.min(rr, rw / 2, rh / 2);
      ctx.beginPath();
      ctx.moveTo(rx + r, ry);
      ctx.lineTo(rx + rw - r, ry);
      ctx.arcTo(rx + rw, ry, rx + rw, ry + r, r);
      ctx.lineTo(rx + rw, ry + rh - r);
      ctx.arcTo(rx + rw, ry + rh, rx + rw - r, ry + rh, r);
      ctx.lineTo(rx + r, ry + rh);
      ctx.arcTo(rx, ry + rh, rx, ry + rh - r, r);
      ctx.lineTo(rx, ry + r);
      ctx.arcTo(rx, ry, rx + r, ry, r);
      ctx.closePath();
    };

    ctx.save();
    drawRoundRect(0.5, 0.5, w - 1, h - 1, radius);
    ctx.clip();

    // Sample đúng vùng nền phía sau với blur(10px) để tạo kính mờ thật
    const bgSrc = this.textures.exists("create_bg") ? this.textures.get("create_bg").getSourceImage() : null;
    if (bgSrc && this._bgObj) {
      const dispW = this._bgObj.displayWidth;
      const dispH = this._bgObj.displayHeight;
      const bgLeft = this._bgObj.x - dispW / 2;
      const bgTop = this._bgObj.y - dispH / 2;
      ctx.save();
      ctx.filter = "blur(10px)";
      ctx.drawImage(bgSrc, bgLeft - x, bgTop - y, dispW, dispH);
      ctx.restore();
    }

    // Lớp phủ kính trong suốt tối nhẹ giúp chữ trắng/vàng nổi bật tuyệt đối trên nền trời sáng
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(18, 42, 78, 0.42)");
    grad.addColorStop(0.5, "rgba(15, 34, 66, 0.54)");
    grad.addColorStop(1, "rgba(11, 24, 50, 0.64)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Ánh phản chiếu sáng nhẹ mép trên của kính
    const topSheen = ctx.createLinearGradient(0, 0, 0, h * 0.42);
    topSheen.addColorStop(0, "rgba(255, 255, 255, 0.24)");
    topSheen.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = topSheen;
    ctx.fillRect(0, 0, w, h * 0.42);
    ctx.restore();

    // Viền kính sáng tinh tế
    ctx.save();
    drawRoundRect(1, 1, w - 2, h - 2, radius - 0.5);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    drawRoundRect(2.5, 2.5, w - 5, h - 5, radius - 2);
    ctx.strokeStyle = "rgba(186, 230, 253, 0.22)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    tex.refresh();
    return key;
  }

  _buildFrostedSkillCard(width, height) {
    const cardW = Math.min(780, width - 96);
    const cardH = 100;
    const cx = width / 2;
    const cy = height * 0.695;

    const container = this.add.container(cx, cy).setDepth(16).setAlpha(0);
    const glassKey = this._createFrostedGlassTexture(
      `cc_frosted_skill_${Math.round(cardW)}x${cardH}`,
      cx - cardW / 2,
      cy - cardH / 2,
      cardW,
      cardH,
      18
    );
    const glassImg = this.add.image(0, 0, glassKey).setDisplaySize(cardW, cardH).setOrigin(0.5);
    container.add(glassImg);

    const nameText = this.add.text(-cardW / 2 + 128, -cardH / 2 + 23, "", {
      fontFamily: "Signika",
      fontSize: "20px",
      fontStyle: "bold",
      color: "#ffffff",
      stroke: "#0f2342",
      strokeThickness: 3,
      shadow: { offsetX: 0, offsetY: 2, color: "#00000066", blur: 4, fill: true },
    }).setOrigin(0, 0.5);
    container.add(nameText);

    const hintText = this.add.text(cardW / 2 - 20, -cardH / 2 + 23, "Chọn 1 nhân vật khởi đầu • 6 nhân vật khác mở thêm trong Cửa Hàng", {
      fontFamily: "Signika",
      fontSize: "12px",
      color: "#dbeafe",
    }).setOrigin(1, 0.5).setAlpha(0.88);
    container.add(hintText);

    const divider = this.add.graphics();
    divider.lineStyle(1, 0xffffff, 0.24);
    divider.beginPath();
    divider.moveTo(-cardW / 2 + 18, -cardH / 2 + 42);
    divider.lineTo(cardW / 2 - 18, -cardH / 2 + 42);
    divider.strokePath();
    container.add(divider);

    const colW = (cardW - 58) / 2;
    const activeTitle = this.add.text(-cardW / 2 + 22, -cardH / 2 + 57, "", {
      fontFamily: "Signika",
      fontSize: "13.5px",
      fontStyle: "bold",
      color: "#fde047",
      stroke: "#0c1b33",
      strokeThickness: 2,
    }).setOrigin(0, 0.5);
    container.add(activeTitle);

    const activeDesc = this.add.text(-cardW / 2 + 22, -cardH / 2 + 70, "", {
      fontFamily: "Signika",
      fontSize: "13px",
      color: "#f1f5f9",
      wordWrap: { width: colW, useAdvancedWrap: true },
    }).setOrigin(0, 0);
    container.add(activeDesc);

    const vDiv = this.add.graphics();
    vDiv.lineStyle(1, 0xffffff, 0.22);
    vDiv.beginPath();
    vDiv.moveTo(0, -cardH / 2 + 49);
    vDiv.lineTo(0, cardH / 2 - 12);
    vDiv.strokePath();
    container.add(vDiv);

    const passiveTitle = this.add.text(18, -cardH / 2 + 57, "", {
      fontFamily: "Signika",
      fontSize: "13.5px",
      fontStyle: "bold",
      color: "#7dd3fc",
      stroke: "#0c1b33",
      strokeThickness: 2,
    }).setOrigin(0, 0.5);
    container.add(passiveTitle);

    const passiveDesc = this.add.text(18, -cardH / 2 + 70, "", {
      fontFamily: "Signika",
      fontSize: "13px",
      color: "#f1f5f9",
      wordWrap: { width: colW, useAdvancedWrap: true },
    }).setOrigin(0, 0);
    container.add(passiveDesc);

    this._skillCard = {
      container,
      cardW,
      cardH,
      baseY: cy,
      nameText,
      activeTitle,
      activeDesc,
      passiveTitle,
      passiveDesc,
    };
  }

  _updateSkillCard(char) {
    if (!this._skillCard || !char) return;
    const sc = this._skillCard;
    const arch = STARTER_ARCHETYPES[char.name] || DEFAULT_ARCHETYPE;
    const displayName = getCharacterDisplayName(char.name);

    // Tạo lại Jelly Badge 3D đồng bộ 100% với Túi Đồ
    if (this._cardRoleBadge?.img) {
      this._cardRoleBadge.img.destroy();
      this._cardRoleBadge = null;
    }
    const roleBadge = createJellyBadge(this, {
      text: arch.role,
      palette: arch.jellyPalette,
      height: 24,
      fontSize: 12,
      radius: 8,
      padX: 13,
      x: -sc.cardW / 2 + 18,
      y: -sc.cardH / 2 + 22,
      originX: 0,
      originY: 0.5,
      depth: 17,
    });
    sc.container.add(roleBadge.img);
    this._cardRoleBadge = roleBadge;

    const badgeW = roleBadge.width || roleBadge.img.displayWidth || 86;
    sc.nameText.setText(displayName).setPosition(-sc.cardW / 2 + 28 + badgeW, -sc.cardH / 2 + 22);
    sc.activeTitle.setText(`Chủ động · ${char.active_name || "Kỹ năng đặc biệt"}`);
    sc.activeDesc.setText(char.active_desc || char.description || "Kỹ năng chủ động kích hoạt trong lượt đấu.");
    sc.passiveTitle.setText(`Nội tại · ${char.passive_name || "Hiệu ứng bị động"}`);
    sc.passiveDesc.setText(char.passive_desc || "Hiệu ứng hỗ trợ xuyên suốt trận đấu.");

    this.tweens.killTweensOf(sc.container);
    sc.container.setAlpha(0.4).setY(sc.baseY + 7);
    this.tweens.add({
      targets: sc.container,
      alpha: 1,
      y: sc.baseY,
      duration: 210,
      ease: "Cubic.easeOut",
    });
  }

  async loadCharacters() {
    const loading = createLoadingOverlay(this, "Đang tải nhân vật...");
    const destroyLoader = () => { loading.destroy(); };

    try {
      const res = await fetch(`${SERVER_URL}/characters`);
      const data = await res.json();
      this.characters = data.characters || [];

      if (this.characters.length === 0) {
        destroyLoader();
        return;
      }

      this.characters.forEach(char => this.loadIdleFrames(char));

      this.load.once("complete", () => {
        destroyLoader();
        this.createAnimations();
        this.renderCharacters();
      });
      this.load.start();
    } catch (err) {
      destroyLoader();
      console.error("Load characters lỗi:", err);
    }
  }

  loadIdleFrames(char) {
    const { name, image, skin_number } = char;
    for (let i = 0; i < 18; i++) {
      const num = String(i).padStart(3, "0");
      const key = `${name}_${skin_number}_idle_${num}`;
      if (!this.textures.exists(key)) {
        this.load.image(
          key,
          `assets/characters/${name}/${image}/PNG/PNG Sequences/Idle/0_${name}_Idle_${num}.png`
        );
      }
    }
  }

  createAnimations() {
    this.characters.forEach(({ name, skin_number }) => {
      const animKey = `${name}_${skin_number}_idle`;
      if (this.anims.exists(animKey)) return;
      const frames = [];
      for (let i = 0; i < 18; i++) {
        frames.push({ key: `${name}_${skin_number}_idle_${String(i).padStart(3, "0")}` });
      }
      this.anims.create({ key: animKey, frames, frameRate: 11, repeat: -1 });
    });
  }

  renderCharacters() {
    const { width, height } = this.scale;
    const total = this.characters.length;
    const spacing = total <= 4 ? 236 : Math.min(200, Math.floor((width - 140) / Math.max(1, total - 1)));
    const startX = width / 2 - ((total - 1) * spacing) / 2;

    const charY = height * 0.345;
    const pedestalY = height * 0.465;

    this.characters.forEach((char, index) => {
      const x = startX + index * spacing;
      const arch = STARTER_ARCHETYPES[char.name] || DEFAULT_ARCHETYPE;
      const displayName = getCharacterDisplayName(char.name);

      // ── Pedestal ──────────────────────────────────────────────────────────
      const pedestal = this.add.image(x, pedestalY + 12, "podium")
        .setOrigin(0.5, 0.5)
        .setScale(0.72)
        .setDepth(4)
        .setInteractive({ cursor: "pointer" });
      pedestal.baseY = pedestalY + 12;
      this.pedestals.push(pedestal);

      // ── Soft ground shadow ────────────────────────────────────────────────
      const shadow = this.add.graphics().setDepth(5);
      shadow.fillStyle(0x000000, 0.28);
      shadow.fillEllipse(x, pedestalY - 6, 84, 17);

      // ── Character sprite ──────────────────────────────────────────────────
      const sprite = this.add.sprite(x, charY, `${char.name}_${char.skin_number}_idle_000`)
        .setScale(0.26)
        .setDepth(8)
        .setInteractive({ cursor: "pointer" });
      sprite.baseY = charY;
      sprite.play(`${char.name}_${char.skin_number}_idle`);
      sprite.setTint(0x7c8698);
      sprite.setAlpha(0.84);
      this.characterSprites.push(sprite);

      // ── Full Vietnamese name label ────────────────────────────────────────
      const label = this.add.text(x, pedestalY + 13, displayName, {
        fontFamily: "Signika",
        fontSize: "16px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#1f1206",
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(11);
      this.nameLabels.push(label);

      // ── 3D Jelly Badge giống hệt Túi Đồ (giữ đúng baseScale HiDPI!) ──────
      const roleBadge = createJellyBadge(this, {
        text: arch.role,
        palette: arch.jellyPalette,
        height: 22,
        fontSize: 11,
        radius: 7.5,
        padX: 11,
        x,
        y: pedestalY + 41,
        originX: 0.5,
        originY: 0.5,
        depth: 11,
      });
      roleBadge.img.baseScale = roleBadge.img.scaleX || 0.5;
      roleBadge.img.setAlpha(0.75).setInteractive({ cursor: "pointer" });
      this.roleBadges.push(roleBadge.img);

      // ── Hover & Click interaction ─────────────────────────────────────────
      const onHover = () => {
        if (this.selectedCharacter !== char) {
          sprite.setAlpha(0.96);
          this.tweens.add({ targets: sprite, scaleX: 0.29, scaleY: 0.29, duration: 120, ease: "Quad.easeOut" });
        }
      };
      const onOut = () => {
        if (this.selectedCharacter !== char) {
          sprite.setAlpha(0.84);
          this.tweens.add({ targets: sprite, scaleX: 0.27, scaleY: 0.27, duration: 120, ease: "Quad.easeOut" });
        }
      };
      const onClick = () => {
        this._selectCharacter(index, char);
      };

      sprite.on("pointerover", onHover);
      sprite.on("pointerout", onOut);
      sprite.on("pointerdown", onClick);
      pedestal.on("pointerover", onHover);
      pedestal.on("pointerout", onOut);
      pedestal.on("pointerdown", onClick);
      roleBadge.img.on("pointerdown", onClick);
    });

    const defaultIdx = 0;
    this.time.delayedCall(80, () => {
      if (this.characters[defaultIdx]) {
        this._selectCharacter(defaultIdx, this.characters[defaultIdx], { silentBurst: true });
      }
    });
  }

  _spawnSelectBurst(x, y, colorNum, glowNum) {
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.2, 0.2);
      const rx = Phaser.Math.FloatBetween(26, 56);
      const px = x + Math.cos(ang) * rx;
      const py = y + Math.sin(ang) * (rx * 0.30);
      const size = Phaser.Math.FloatBetween(2.2, 4.4);
      const p = this.add.circle(px, py, size, i % 2 === 0 ? glowNum : colorNum, 0.95)
        .setDepth(12)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: p,
        y: py - Phaser.Math.Between(36, 86),
        x: px + Math.cos(ang) * Phaser.Math.Between(8, 22),
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: Phaser.Math.Between(480, 780),
        ease: "Cubic.easeOut",
        onComplete: () => p.destroy(),
      });
    }
  }

  _drawActiveSpotlightAndRing(x, pedY, arch) {
    this._spotlight.clear();
    this._spotlight.fillStyle(arch.glowNum, 0.13);
    this._spotlight.beginPath();
    this._spotlight.moveTo(x - 42, 0);
    this._spotlight.lineTo(x + 42, 0);
    this._spotlight.lineTo(x + 92, pedY + 8);
    this._spotlight.lineTo(x - 92, pedY + 8);
    this._spotlight.closePath();
    this._spotlight.fillPath();

    this._spotlight.fillStyle(arch.accentNum, 0.08);
    this._spotlight.beginPath();
    this._spotlight.moveTo(x - 22, 0);
    this._spotlight.lineTo(x + 22, 0);
    this._spotlight.lineTo(x + 58, pedY + 4);
    this._spotlight.lineTo(x - 58, pedY + 4);
    this._spotlight.closePath();
    this._spotlight.fillPath();

    this._activeRing.clear();
    this._activeRing.lineStyle(3.5, arch.glowNum, 0.85);
    this._activeRing.strokeEllipse(x, pedY - 6, 128, 32);
    this._activeRing.lineStyle(1.8, arch.accentNum, 0.65);
    this._activeRing.strokeEllipse(x, pedY - 6, 148, 38);
    this._activeRing.fillStyle(arch.accentNum, 0.22);
    this._activeRing.fillEllipse(x, pedY - 6, 112, 26);

    if (this._ringTween) {
      this._ringTween.stop();
      this._ringTween = null;
    }
    this._activeRing.setAlpha(0.75);
    this._ringTween = this.tweens.add({
      targets: [this._activeRing, this._spotlight],
      alpha: { from: 0.62, to: 1.0 },
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  _selectCharacter(index, char, { silentBurst = false } = {}) {
    if (!char) return;
    this.selectedCharacter = char;
    this.selectedIndex = index;
    const arch = STARTER_ARCHETYPES[char.name] || DEFAULT_ARCHETYPE;

    this.characterSprites.forEach((s, i) => {
      this.tweens.killTweensOf(s);
      if (i === index) {
        try { s.resetPipeline(); } catch {}
        s.clearTint();
        s.setAlpha(1).setDepth(10);
        this.tweens.add({
          targets: s,
          scaleX: 0.31,
          scaleY: 0.31,
          y: s.baseY - 12,
          duration: 240,
          ease: "Back.easeOut",
          onComplete: () => {
            if (this.selectedIndex !== i || !s.active) return;
            this.tweens.add({
              targets: s,
              y: s.baseY - 17,
              duration: 1150,
              yoyo: true,
              repeat: -1,
              ease: "Sine.easeInOut",
            });
          },
        });
      } else {
        try { s.resetPipeline(); } catch {}
        s.setTint(0x7c8698);
        s.setAlpha(0.82).setDepth(8);
        this.tweens.add({
          targets: s,
          scaleX: 0.26,
          scaleY: 0.26,
          y: s.baseY,
          duration: 180,
          ease: "Quad.easeOut",
        });
      }
    });

    this.pedestals.forEach((ped, i) => {
      this.tweens.killTweensOf(ped);
      if (i === index) {
        ped.setAlpha(1);
        this.tweens.add({ targets: ped, scaleX: 0.80, scaleY: 0.80, duration: 200, ease: "Back.easeOut" });
      } else {
        ped.setAlpha(0.62);
        this.tweens.add({ targets: ped, scaleX: 0.72, scaleY: 0.72, duration: 160, ease: "Quad.easeOut" });
      }
    });

    this.nameLabels.forEach((lbl, i) => {
      lbl.setColor(i === index ? "#fff7cc" : "#d8dee9");
      lbl.setScale(i === index ? 1.06 : 0.96);
    });

    this.roleBadges.forEach((rb, i) => {
      const base = rb.baseScale || 0.5;
      rb.setAlpha(i === index ? 1 : 0.72);
      rb.setScale(base * (i === index ? 1.06 : 0.96));
    });

    const activePed = this.pedestals[index];
    if (activePed) {
      this._drawActiveSpotlightAndRing(activePed.x, activePed.baseY - 12, arch);
      if (!silentBurst) {
        this._spawnSelectBurst(activePed.x, activePed.baseY - 14, arch.accentNum, arch.glowNum);
      }
    }

    this._updateSkillCard(char);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // HTML Name Input + nút đỏ cam "VÀO GAME" nối liền 1 thanh
  // ────────────────────────────────────────────────────────────────────────────
  createNameInput(width, height) {
    const INP_W = 280, BTN_W = 160, H = 48;
    const totalW = INP_W + BTN_W;
    const rowY = height * 0.875;
    const rowX = width / 2 - totalW / 2;

    const wrapper = document.createElement("div");
    this.nameInput = document.createElement("input");
    this.nameInput.placeholder = "Nhập tên nhân vật của bạn...";
    this.nameInput.maxLength = 20;

    const positionInput = () => {
      const canvas = this.game.canvas;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = rect.width / width;
      const sy = rect.height / height;
      Object.assign(wrapper.style, {
        position: "fixed",
        left: `${rect.left + rowX * sx}px`,
        top: `${rect.top + (rowY - H / 2) * sy}px`,
        width: `${INP_W * sx}px`,
        height: `${H * sy}px`,
        pointerEvents: "all",
        zIndex: "10",
      });
      Object.assign(this.nameInput.style, {
        width: "100%",
        height: "100%",
        padding: `0 ${20 * sx}px`,
        boxSizing: "border-box",
        borderRadius: `${(H / 2) * sy}px 0 0 ${(H / 2) * sy}px`,
        border: `${2 * sy}px solid rgba(255, 101, 50, 0.55)`,
        borderRight: "none",
        background: "rgba(255, 255, 255, 0.88)",
        fontSize: `${16.5 * sy}px`,
        color: "#3a1800",
        outline: "none",
        fontFamily: "Signika, sans-serif",
        fontWeight: "700",
        boxShadow: "inset 0 2px 4px rgba(0,0,0,0.12), 0 4px 0 rgba(150,40,0,0.5), 0 0 0 4px rgba(255,100,50,0.16)",
      });
    };
    positionInput();

    this._resizeHandler = () => positionInput();
    window.addEventListener("resize", this._resizeHandler);

    this.nameInput.addEventListener("focus", () => {
      this.nameInput.style.background = "rgba(255, 255, 255, 0.96)";
      this.nameInput.style.borderColor = "rgba(255, 80, 20, 1)";
    });
    this.nameInput.addEventListener("blur", () => {
      this.nameInput.style.background = "rgba(255, 255, 255, 0.88)";
      this.nameInput.style.borderColor = "rgba(255, 101, 50, 0.55)";
    });
    this.nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this._submitCreate();
      }
    });

    if (!document.getElementById("cp-create-char-style")) {
      const style = document.createElement("style");
      style.id = "cp-create-char-style";
      style.textContent = `input::placeholder { color: rgba(180, 100, 60, 0.65); font-weight: 600; }`;
      document.head.appendChild(style);
    }

    wrapper.appendChild(this.nameInput);
    document.body.appendChild(wrapper);
    this._inputWrapper = wrapper;

    // ── Button Phaser màu đỏ cam nối liền sát phải input ───────────────────
    const bx = rowX + INP_W + BTN_W / 2;
    const by = rowY;
    const bw = BTN_W, bh = H, br = bh / 2;

    const g = this.add.graphics().setDepth(20);
    const draw = (hover = false) => {
      g.clear();
      g.fillStyle(0xee4400, 0.18);
      g.fillRoundedRect(bx - bw / 2 - 4, by - bh / 2 - 4, bw + 8, bh + 8, { tl: 0, tr: br + 3, bl: 0, br: br + 3 });
      g.fillStyle(0x880000, 1);
      g.fillRoundedRect(bx - bw / 2, by - bh / 2 + 4, bw, bh, { tl: 0, tr: br, bl: 0, br });
      g.fillGradientStyle(0xff5500, 0xff5500, 0xcc2200, 0xcc2200, 1);
      g.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, { tl: 0, tr: br, bl: 0, br });
      g.fillStyle(0xffffff, hover ? 0.40 : 0.22);
      g.fillRoundedRect(bx - bw / 2 + 6, by - bh / 2 + 5, bw - 12, bh / 3, { tl: 0, tr: br - 4, bl: 0, br: br - 4 });
      g.lineStyle(2, 0xff6432, 0.7);
      g.beginPath();
      g.moveTo(bx - bw / 2, by - bh / 2);
      g.lineTo(bx - bw / 2, by + bh / 2);
      g.strokePath();
      g.lineStyle(2, 0xffffff, hover ? 0.7 : 0.5);
      g.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, { tl: 0, tr: br, bl: 0, br });
    };
    draw(false);

    this.add.text(bx, by, "VÀO GAME", {
      fontFamily: "Signika",
      fontSize: "18px",
      color: "#ffffff",
      fontStyle: "bold",
      stroke: "#000000",
      strokeThickness: 3,
      shadow: { offsetX: 1, offsetY: 2, color: "#000", blur: 3, fill: true },
    }).setOrigin(0.5).setDepth(21);

    this.tweens.add({ targets: g, alpha: { from: 1, to: 0.88 }, duration: 1000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    const zone = this.add.zone(bx, by, bw, bh).setInteractive({ cursor: "pointer" }).setDepth(22);
    zone.on("pointerover", () => draw(true));
    zone.on("pointerout", () => draw(false));
    zone.on("pointerdown", () => {
      this.tweens.add({ targets: g, alpha: 0.65, duration: 60, yoyo: true });
      this._submitCreate();
    });
  }

  _submitCreate() {
    const name = this.nameInput ? this.nameInput.value.trim() : "";
    if (!name) {
      this.showAlert("Vui lòng nhập tên nhân vật");
      return;
    }
    if (!this.selectedCharacter) {
      this.showAlert("Vui lòng chọn nhân vật");
      return;
    }
    this.createCharacter(name);
  }

  async createCharacter(name) {
    try {
      const user = JSON.parse(localStorage.getItem("playerData"));
      const userId = user.user.id;
      const res = await fetch(`${SERVER_URL}/create-character`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, character_id: this.selectedCharacter.id, name }),
      });
      const data = await res.json();

      if (data.success) {
        const playerData = JSON.parse(localStorage.getItem("playerData")) || {};
        if (playerData.user) {
          playerData.user.active_character_id = this.selectedCharacter.id;
          playerData.user.name = name;
          playerData.user.is_new_player = 0;
        }
        const createdChar = {
          id: this.selectedCharacter.id,
          name: this.selectedCharacter.name,
          active_skin_number: Number(this.selectedCharacter.skin_number || 1),
          image: this.selectedCharacter.image || null,
        };
        const prevChars = Array.isArray(playerData.characters) ? playerData.characters : [];
        const hasChar = prevChars.some(c => Number(c.id) === Number(createdChar.id));
        playerData.characters = hasChar ? prevChars : [...prevChars, createdChar];
        playerData.active = {
          characterId: this.selectedCharacter.id,
          characterName: this.selectedCharacter.name,
          playerName: name,
          skin: createdChar.active_skin_number,
          active_skin_id: createdChar.active_skin_number,
        };
        localStorage.setItem("playerData", JSON.stringify(playerData));
        this.registry.remove("playerData");

        if (this.nameInput) this.nameInput.remove();
        if (this._inputWrapper) this._inputWrapper.remove();
        if (isBoardDemo()) {
          const demo = await prepareBoardDemo(playerData, this.registry);
          if (demo.success) return this.scene.start("BoardScene", demo.data);
          window.alert(demo.message || "Không thể mở trận thử.");
        }
        this.scene.start("LobbyScene");
      } else {
        this.showAlert(data.message);
      }
    } catch (err) {
      console.error("createCharacter lỗi:", err);
      this.showAlert("Lỗi kết nối server");
    }
  }

  showAlert(message, color = "#fff6d7", duration = 2200) {
    const { width, height } = this.scale;
    const t = this.add.text(width / 2, height - 88, message, {
      fontFamily: "Signika",
      fontSize: "17px",
      color,
      fontStyle: "bold",
      stroke: "#000000",
      strokeThickness: 3,
      backgroundColor: "#000000aa",
      padding: { x: 16, y: 9 },
    }).setOrigin(0.5).setDepth(300).setAlpha(0);
    this.tweens.add({
      targets: t,
      alpha: 1,
      y: height - 108,
      duration: 200,
      ease: "Back.easeOut",
      onComplete: () => {
        this.time.delayedCall(duration, () => {
          this.tweens.add({ targets: t, alpha: 0, duration: 280, onComplete: () => t.destroy() });
        });
      },
    });
  }
}
