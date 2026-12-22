// =============================================================================
// src/scenes/board/BoardVfxManager.js — Extracted BoardScene Controller Module
// =============================================================================
import {
  playBoardBuySound, playBoardErrSound, playBoardHunterSound,
  playBoardIncreaseSound, playBoardTeacherSound, playBoardSkillSound,
  playBoardBGM, playBoardAnswerSound, playBoardCoinSound, playBoardDiceSound,
  playBoardStartSound, startFootstepSound, stopFootstepSound,
  setupClickSound,
  isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled
} from "../../utils/clickSound.js";
import {
  getVfxStar4Tex,
  getVfxSoftOrbTex,
  getVfxShockRingTex,
  getVfxVolumetricPillarTex,
  getVfxMagicRuneTex,
  drawForkedLightning,
} from "./boardVfxTextures.js";

export const BoardVfxManagerMethods = {
  _getPlayerPosByUid(uid) {
    const myUid = Number(this._myUserId?.());
    if (Number(uid) === myUid && this.player) {
      return { x: this.player.x, y: this.player.y };
    }
    const op = Object.values(this.otherPlayers || {}).find(o => Number(o?.user_id) === Number(uid));
    if (op) return { x: op.x, y: op.y };
    const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(uid));
    const cell = gp ? this.boardPath?.[Number(gp.index || 0)] : null;
    if (cell) return { x: cell.x * this.scale.width, y: cell.y * this.scale.height };
    return null;
  },

  _playFloatingBadge(x, y, text, color = "#ffee44") {
    const S = this.minRatio || 1;
    const t = this.add.text(x, y, text, {
      fontFamily: "Signika", fontSize: Math.floor(24 * S) + "px",
      color, fontStyle: "bold", stroke: "#000000", strokeThickness: 5,
      shadow: { offsetX: 0, offsetY: 3, color: "#000000", blur: 8, fill: true }
    }).setOrigin(0.5).setDepth(920).setAlpha(0).setScale(0.6);
    this.tweens.add({
      targets: t, alpha: 1, scaleX: 1, scaleY: 1, y: y - 16 * S,
      duration: 240, ease: 'Back.easeOut',
      onComplete: () => {
        this.time.delayedCall(900, () => {
          this.tweens.add({
            targets: t, alpha: 0, y: y - 55 * S, duration: 400,
            onComplete: () => { try { t.destroy(); } catch {} }
          });
        });
      }
    });
  },

  _playCoinShowerAt(x, y, count = 14) {
    const S = this.minRatio || 1;
    const tex = this.textures.exists("coin") ? "coin" : null;
    for (let i = 0; i < count; i++) {
      const startX = x + (Math.random() - 0.5) * 90 * S;
      const startY = y - (140 + Math.random() * 90) * S;
      const obj = tex
        ? this.add.image(startX, startY, tex).setScale(0.26 * S).setDepth(910).setAlpha(0)
        : this.add.circle(startX, startY, 7 * S, 0xffdd00, 1).setDepth(910).setAlpha(0);
      this.tweens.add({
        targets: obj,
        alpha: 1,
        x: x + (Math.random() - 0.5) * 45 * S,
        y: y - (10 + Math.random() * 20) * S,
        angle: (Math.random() - 0.5) * 180,
        duration: 480 + Math.random() * 250,
        delay: i * 35,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: obj, alpha: 0, duration: 250, delay: 120,
            onComplete: () => { try { obj.destroy(); } catch {} }
          });
        }
      });
    }
  },

  _startDarkMapEffect() {
    const { width, height } = this.scale;
    if (this._darkOverlay) this._darkOverlay.destroy();

    // Dùng fillAlpha = 1 kết hợp setAlpha(0) rồi tween alpha để Phaser render đúng độ tối
    this._darkOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 1)
      .setDepth(3000)
      .setAlpha(0);

    this.tweens.add({
      targets: this._darkOverlay,
      alpha: 0.62,
      duration: 450,
      ease: 'Power2'
    });
  },

  _playChanceCellFX(userId, eventType) {
    const S = this.minRatio || 1;
    const isTeacherEvent = ["downgrade_enemy_cell", "send_enemy_back", "swap_positions"].includes(eventType);
    const fallbackCell = this.boardPath?.[isTeacherEvent ? this.mapLayout.teacher : this.mapLayout.chest];
    const pos = this._getPlayerPosByUid?.(userId) || (fallbackCell ? {
      x: fallbackCell.x * this.scale.width,
      y: fallbackCell.y * this.scale.height
    } : null);
    if (!pos) return;

    const mainCol = isTeacherEvent ? 0x38bdf8 : 0xfacc15;
    const subCol  = isTeacherEvent ? 0x818cf8 : 0xfb923c;

    // 2 vòng tròn ma thuật đồng tâm nở bung dưới chân
    [0, 140].forEach((delay, idx) => {
      const ring = this.add.ellipse(pos.x, pos.y + 4 * S, 46 * S, 22 * S, mainCol, idx === 0 ? 0.22 : 0.12)
        .setStrokeStyle(3.5 * S, idx === 0 ? 0xfff3b0 : subCol, 0.95)
        .setDepth(35)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: ring,
        scaleX: idx === 0 ? 2.6 : 3.2,
        scaleY: idx === 0 ? 2.6 : 3.2,
        alpha: 0,
        duration: 680,
        delay,
        ease: "Cubic.easeOut",
        onComplete: () => { try { ring.destroy(); } catch (e) {} }
      });
    });

    // Chùm hạt sao ánh sáng vàng/xanh bay lên từ vòng tròn
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14;
      const dist = (26 + Math.random() * 24) * S;
      const px = pos.x + Math.cos(ang) * 14 * S;
      const py = pos.y + Math.sin(ang) * 7 * S;
      const dot = this.add.circle(px, py, (2.5 + Math.random() * 2.5) * S, i % 2 === 0 ? 0xfff3b0 : mainCol, 0.95)
        .setDepth(36)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: dot,
        x: pos.x + Math.cos(ang) * dist,
        y: py - (45 + Math.random() * 45) * S,
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: 650 + Math.random() * 250,
        ease: "Sine.easeOut",
        onComplete: () => { try { dot.destroy(); } catch (e) {} }
      });
    }

    // Nhún nhẹ rương kho báu (Ô 9) nếu đứng ở ô cơ hội
    if (!isTeacherEvent && this.treasure?.active) {
      this.tweens.add({
        targets: this.treasure,
        scaleX: this.treasure.scaleX * 1.18,
        scaleY: this.treasure.scaleY * 1.18,
        duration: 180,
        yoyo: true,
        ease: "Back.easeOut"
      });
    }

    this._playFloatingBadge?.(
      pos.x,
      pos.y - 72 * S,
      isTeacherEvent ? "🎓 KỸ NĂNG THẦY GIÁO!" : "🎁 BỐC THĂM CƠ HỘI!",
      isTeacherEvent ? "#7dd3fc" : "#fde047"
    );
  },

  _stopDarkMapEffect() {
    if (!this._darkOverlay) return;
    this.tweens.add({
      targets: this._darkOverlay,
      alpha: 0,
      duration: 350,
      onComplete: () => {
        this._darkOverlay?.destroy();
        this._darkOverlay = null;
      }
    });
  },

  createLightningAura(x, y, minRatio) {
    const S = minRatio, NUM_BOLTS = 3, RX = 42*S, RY = 14*S, SPEED = 2200;
    for (let i = 0; i < NUM_BOLTS; i++)
      this.spawnLightningBolt(x, y, S, RX, RY, SPEED, (i/NUM_BOLTS)*Math.PI*2);
  },

  spawnLightningBolt(cx, cy, S, rx, ry, speed, startAngle,
    colorOuter=0x44aaff, colorMid=0x99ddff, colorHead=0x88ccff) {
    const g = this.add.graphics().setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    let angle = startAngle;
    const ARC_LENGTH = Math.PI * 0.55, SEGMENTS = 10;
    this.time.addEvent({ delay:50, loop:true, callback: () => {
      if (!g.active) return;
      g.clear();
      angle += (Math.PI*2)/(speed/50);
      const pts = [];
      for (let i = 0; i <= SEGMENTS; i++) {
        const a = angle + (i/SEGMENTS)*ARC_LENGTH;
        const noise = (Math.random()-0.5)*7*S;
        pts.push({ x: cx+Math.cos(a)*(rx+noise), y: cy+Math.sin(a)*(ry+noise*0.4) });
      }
      [[3*S,colorOuter,0.25],[1.5*S,colorMid,0.65],[0.6*S,0xffffff,0.9]].forEach(([w,c,a]) => {
        g.lineStyle(w,c,a); g.beginPath(); g.moveTo(pts[0].x,pts[0].y);
        pts.slice(1).forEach(p => g.lineTo(p.x,p.y)); g.strokePath();
      });
      g.fillStyle(0xffffff,0.9); g.fillCircle(pts[0].x,pts[0].y,2*S);
      g.fillStyle(colorHead,0.5); g.fillCircle(pts[0].x,pts[0].y,4*S);
    }});
  },

  createCharacterAura(x, y, minRatio, colors, fadeColor) {
    const S = minRatio;
    this.time.addEvent({ delay:160, loop:true, callback: () => {
      const angle = Math.random()*Math.PI*2;
      const rx = (30+Math.random()*18)*S, ry = (18+Math.random()*10)*S;
      const fx = x+Math.cos(angle)*rx, fy = y-5*S+Math.sin(angle)*ry;
      const color = colors[Math.floor(Math.random()*colors.length)];
      this.spawnFlameParticle(fx, fy, S, color, fadeColor);
    }});
  },

  spawnFlameParticle(sourceX, sourceY, S, color) {
    const size = (2.5+Math.random()*3.5)*S;
    const p = this.add.circle(sourceX+(Math.random()-0.5)*8*S, sourceY, size, color, 0.85)
      .setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    const angle = -Math.PI/2+(Math.random()-0.5)*1.2;
    const speed = (18+Math.random()*14)*S;
    this.tweens.add({
      targets:p, x:sourceX+Math.cos(angle)*speed, y:sourceY+Math.sin(angle)*speed,
      alpha:0, scaleX:0.05, scaleY:0.05,
      duration:900+Math.random()*600, ease:'Sine.easeOut',
      onComplete: () => p.destroy()
    });
  },

  _triggerCell28FireDestruction() {
      const sourceCell = this.boardPath[this.mapLayout.monster];
      // Chọn 2-3 mục tiêu ngẫu nhiên (bỏ qua ô skill, không lấy cell 28)
      const candidates = this.boardPath.filter(c => c.type !== 'skill');
      Phaser.Utils.Array.Shuffle(candidates);
      const targets = candidates.slice(0, Phaser.Math.Between(2, 3));

      if (targets.length === 0) return;

      // BƯỚC 1: Làm tối bản đồ
      this._startDarkMapEffect();

      // BƯỚC 2: NPC Hunter (ô 28) thực hiện động tác vận nội công/chào (Greeting_2)
      if (this.bloody) {
          this._setHunter28Mode(true);
          this.bloody.play("Hunter_Greeting_2");
      }

      // BƯỚC 3: Chạy chuỗi hiệu ứng cho từng mục tiêu
      targets.forEach((target, index) => {
          // Delay để người chơi kịp thấy bản đồ tối đi
          this.time.delayedCall(800, () => {
              
              // A. Tinh cầu mục tiêu sáng rực lên (Planet lights up)
              this._highlightTargetCell(target);

              // B. Sau khi sáng lên 1.5s, ngọn lửa từ trên trời bay xuống (Fire fly in)
              this.time.delayedCall(1500, () => {
                  this._fireArrowFromAbove(sourceCell, target, true); 
              });
          });
      });
  },

  _highlightTargetCell(targetCell) {
      const { width, height } = this.scale;
      const cx = targetCell.x * width;
      const cy = targetCell.y * height;

      if (targetCell.orb) {
        targetCell.orb.setDepth(3100);
        if (targetCell.orbShadow) targetCell.orbShadow.setDepth(150);
      }

      const highlight = this.add.circle(cx, cy, 50 * this.minRatio, 0xff0000, 0.6)
          .setDepth(3050)
          .setBlendMode(Phaser.BlendModes.ADD);

      this.tweens.add({
          targets: highlight,
          scale: 2,
          alpha: 0,
          duration: 1000,
          repeat: 1,
          onComplete: () => highlight.destroy()
      });

      if (targetCell.orb) {
          this.tweens.add({
              targets: targetCell.orb,
              x: cx + 5,
              duration: 50,
              yoyo: true,
              repeat: 20
          });
      }
  },

  _fireArrowFromAbove(sourceCell, targetCell, isLast) {
      const { width, height } = this.scale;
      const endX = targetCell.x * width;
      const endY = targetCell.y * height;

      const arrow = this.add.sprite(endX, endY - 400 * this.minRatio, "fire_arrow_01")
          .setDepth(3100)
          .setScale(0.5 * this.minRatio) 
          .setAngle(270) 
          .play("fire_arrow");

      this.tweens.add({
          targets: arrow,
          y: endY,
          duration: 800,
          ease: "Cubic.easeIn",
          onComplete: () => {
              arrow.destroy();

              // Hiệu ứng nổ lửa tại điểm chạm
              this._createFireImpact(endX, endY);
              // KHÔNG tự xóa cellStates ở đây — game:cell_destroyed sẽ đồng bộ cho tất cả

              if (isLast) {
                  this.time.delayedCall(800, () => {
                      this._stopDarkMapEffect();
                      this._setHunter28Mode(false);
                  });
              }
          }
      });
  },

  _waterBallDrop(targetCell, multiplier) {
    const { width, height } = this.scale;
    const S = this.minRatio;
    const endX = targetCell.x * width;
    const endY = targetCell.y * height;
    const mult = Number(multiplier) || 1.2; // đảm bảo là number

    // Water ball rơi từ trên cao — scale nhỏ cố định
    const ball = this.add.sprite(endX, endY - 400 * S, "water_ball_01")
      .setDepth(3100)
      .setScale(0.08)   // nhỏ hơn nữa
      .play("water_ball");

    this.tweens.add({
      targets: ball,
      y: endY,
      duration: 700,
      ease: "Cubic.easeIn",
      onComplete: () => {
        ball.destroy();

        // Ripple impact nhỏ
        for (let i = 0; i < 2; i++) {
          const ring = this.add.circle(endX, endY, (18 + i * 14) * S, 0x44ccff, 0.45 - i * 0.1)
            .setDepth(3140).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({
            targets: ring, scaleX: 2.2, scaleY: 2.2, alpha: 0,
            duration: 500 + i * 120, ease: "Quad.easeOut",
            onComplete: () => ring.destroy()
          });
        }

        this._placeTaxBadge(targetCell, mult);
      }
    });
  },

  _placeTaxBadge(targetCell, multiplier) {
    if (!targetCell) return;
    const ci = targetCell.index;
    // Dọn badge rời cũ nếu còn sót để không bao giờ bị đè 2 chữ nhân thuế trên cùng 1 ô
    if (this._taxBadges?.[ci]) {
      this._taxBadges[ci].forEach(o => { try { o?.destroy(); } catch (e) {} });
      delete this._taxBadges[ci];
    }
    // Đồng bộ trực tiếp vào hệ thống tem x1.5 / x2 / x3 / x4 thống nhất trên mặt ô
    if (this.cellStates?.[ci] && Number(multiplier) > 1 && !(this.cellStates[ci].rent_multiplier > 1) && !this.cellStates[ci].tax_multiplier_active) {
      this.cellStates[ci].rent_multiplier = Number(multiplier);
    }
    this._refreshAllCellComboBadges?.();
  },

  _setHunter28Mode(enable) {
    if (!this.bloody) return;
    if (enable) {
      this.bloody.setScale((this.bloodyBaseScale || 0.13) * 1.2);
      this.bloody.setDepth(3100);
      this.bloody.setTint(0xffcc99);
    } else {
      this.bloody.setScale(this.bloodyBaseScale || 0.13);
      this.bloody.setDepth(this.bloodyBaseDepth || 6);
      this.bloody.clearTint();
      this.bloody.play("Bloody_Alchemist_1_idle");
    }
  },

  _createFireImpact(x, y) {
    const S = this.minRatio;

    const mainBoom = this.add.circle(x, y, 35 * S, 0xffaa22, 0.95)
      .setDepth(3150)
      .setBlendMode(Phaser.BlendModes.ADD);

    const outerGlow = this.add.circle(x, y, 20 * S, 0xff6600, 0.4)
      .setDepth(3140)
      .setBlendMode(Phaser.BlendModes.ADD);

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const spark = this.add.circle(x, y, 3 * S, 0xffdd44, 0.9)
        .setDepth(3155)
        .setBlendMode(Phaser.BlendModes.ADD);

      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * 60 * S,
        y: y + Math.sin(angle) * 60 * S,
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: 600,
        ease: "Quad.easeOut",
        onComplete: () => spark.destroy()
      });
    }

    this.tweens.add({
      targets: [mainBoom, outerGlow],
      alpha: 0,
      scaleX: 2.5,
      scaleY: 2.5,
      duration: 500,
      ease: "Quad.easeOut",
      onComplete: () => {
        mainBoom.destroy();
        outerGlow.destroy();
      }
    });
  },

  _createArrowExplosion(x, y) {
    const S = this.minRatio;

    // Main explosion circle
    const mainBoom = this.add.circle(x, y, 35 * S, 0xffaa22, 0.95)
      .setDepth(165)
      .setBlendMode(Phaser.BlendModes.ADD);

    // Outer glow ring
    const outerGlow = this.add.circle(x, y, 20 * S, 0xff6600, 0.4)
      .setDepth(164)
      .setBlendMode(Phaser.BlendModes.ADD);

    // Spark particles
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const sparkX = x + Math.cos(angle) * 25 * S;
      const sparkY = y + Math.sin(angle) * 25 * S;

      const spark = this.add.circle(sparkX, sparkY, 3 * S, 0xffdd44, 0.9)
        .setDepth(166)
        .setBlendMode(Phaser.BlendModes.ADD);

      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * 60 * S,
        y: y + Math.sin(angle) * 60 * S,
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: 600,
        ease: "Quad.easeOut",
        onComplete: () => spark.destroy()
      });
    }

    // Animate main explosion
    this.tweens.add({
      targets: [mainBoom, outerGlow],
      alpha: 0,
      scaleX: 2.5,
      scaleY: 2.5,
      duration: 500,
      ease: "Quad.easeOut",
      onComplete: () => {
        mainBoom.destroy();
        outerGlow.destroy();
      }
    });
  },

  _playHurtEffect(sprite) {
    if (!sprite) return;
    const origX = sprite.x;
    const charName = this.characterName || "Dark_Oracle";
    const skin = this.mySkin || 1;
    const hurtKey = `board_${charName}_${skin}_hurt`;
    const idleKey = `board_${charName}_${skin}_idle`;

    // Phát animation Hurt nếu tồn tại
    if (this.anims.exists(hurtKey)) {
      sprite.play(hurtKey);
      sprite.once("animationcomplete", () => {
        if (this.anims.exists(idleKey)) sprite.play(idleKey);
      });
    }

    // Tint đỏ mờ (alpha thấp hơn lần trước)
    let count = 0;
    const flash = () => {
      if (count >= 6) { sprite.clearTint(); return; }
      sprite.setTint(count % 2 === 0 ? 0xff6666 : 0xffffff);
      count++;
      this.time.delayedCall(90, flash);
    };
    flash();

    // Shake nhẹ
    this.tweens.add({
      targets: sprite,
      x: origX + 6,
      duration: 55,
      yoyo: true,
      repeat: 3,
      ease: "Sine.easeInOut",
      onComplete: () => { sprite.x = origX; }
    });
  },

  _playMatchStartIntro(players = []) {
    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const myUid = Number(this._myUserId());

    const pushTimer = (fn, ms) => {
      const id = setTimeout(fn, ms);
      this._introTimers = this._introTimers || [];
      this._introTimers.push(id);
      return id;
    };

    // Ẩn tạm nhân vật & nút điều khiển ở ô START trước khi giáng thế từ cột sáng
    this.powerDice?.hide();
    this.tarotBtn?.hide();
    if (this.player) this.player.setAlpha(0);
    if (this.shadow) this.shadow.setAlpha(0);
    if (this.playerNameText) this.playerNameText.setAlpha(0);
    Object.values(this.otherPlayers || {}).forEach(op => {
      op?.setAlpha?.(0);
      op?.shadow?.setAlpha?.(0);
      op?.nameText?.setAlpha?.(0);
    });

    const sorted = [...(players || [])].sort((a, b) => Number(a.turn_order || 99) - Number(b.turn_order || 99));

    const finishIntro = () => {
      if (!this.scene?.isActive?.()) return;
      this._isIntroRunning = false;
      this._hideLoadingScreen();

      // Đảm bảo tất cả nhân vật đều hiện đầy đủ ở đúng vị trí
      const cell0 = this.boardPath?.[0];
      sorted.forEach(p => {
        const sp = this._getSpriteByUserId(p.user_id);
        const c = this.boardPath?.[Number(p.index || 0)] || cell0;
        if (!sp || !c) return;
        const wx = c.x * width, wy = c.y * height;
        sp.setPosition(wx, wy).setAlpha(1).setVisible(true);
        sp.setScale(this.playerBaseScale || 0.24 * S);
        if (Number(p.user_id) === myUid) {
          this.shadow?.setPosition(wx, wy + 5).setAlpha(1).setVisible(true);
          this.playerNameText?.setPosition(wx, wy - 140 * S).setAlpha(1).setVisible(true);
        } else {
          sp.shadow?.setPosition(wx, wy + 5).setAlpha(1).setVisible(true);
          sp.nameText?.setPosition(wx, wy - 140 * S).setAlpha(1).setVisible(true);
        }
      });

      this._applyTurnState();
      this._updateTurnInfo();
      const firstPlayer = sorted[0];
      if (firstPlayer) {
        const isFirstMe = Number(firstPlayer.user_id) === myUid;
        this._showTurnBanner?.(
          isFirstMe ? "🎲 Lượt đầu tiên của bạn! Nhấn SPACE" : `🎲 Lượt đầu tiên: ${firstPlayer.name}`,
          isFirstMe ? "#ffdd00" : "#38bdf8"
        );
      }
    };

    // Fail-safe bảo đảm luôn mở khóa lượt dù tab bị ẩn
    pushTimer(() => {
      if (this._isIntroRunning) finishIntro();
    }, 5400);

    // Bước 1 (2400ms — giữ rõ thẻ + huy hiệu 1st..4th ~2.4 giây):
    // Chạy sóng sét xanh dương + thu dọn các thẻ Card & mờ lớp tối
    pushTimer(() => {
      if (!this.scene?.isActive?.()) return;
      this._playIntroBlueLightningWave();

      try { this.game.canvas.style.filter = ""; } catch (e) {}
      if (this._loadingOverlayRect?.active) {
        this.tweens.add({ targets: this._loadingOverlayRect, alpha: 0, duration: 400, ease: "Power2" });
      }
      const decorTargets = (this._loadingDecorObjs || []).filter(o => o?.active);
      if (decorTargets.length) {
        this.tweens.add({
          targets: decorTargets,
          alpha: 0,
          duration: 340,
          ease: "Power2.easeIn"
        });
      }
      (this._loadingCardGroups || []).forEach((grp) => {
        this.tweens.add({
          targets: grp.objs.filter(o => o?.active),
          y: `-=${70 * S}`,
          alpha: 0,
          duration: 360,
          ease: "Power2.easeIn"
        });
      });

      pushTimer(() => this._hideLoadingScreen(), 420);
    }, 2400);

    // Bước 2 (2850ms): Từng nhân vật giáng thế từ cột tia sáng đỏ-vàng xuống ô START
    const startDropMs = 2850;
    const dropGapMs = 190;
    sorted.forEach((p, idx) => {
      pushTimer(() => {
        if (!this.scene?.isActive?.()) return;
        const c = this.boardPath?.[Number(p.index || 0)] || this.boardPath?.[0];
        if (!c) return;
        const wx = c.x * width, wy = c.y * height;
        const sp = this._getSpriteByUserId(p.user_id);
        const isMe = Number(p.user_id) === myUid;
        const shadowObj = isMe ? this.shadow : sp?.shadow;
        const nameObj   = isMe ? this.playerNameText : sp?.nameText;

        this._playSpawnBeamAt(wx, wy, idx === 0);

        if (sp?.active) {
          const baseScale = this.playerBaseScale || (0.24 * S);
          sp.setPosition(wx, wy - 200 * S).setAlpha(0.35).setScale(baseScale).setVisible(true);
          this.tweens.add({
            targets: sp,
            y: wy,
            alpha: 1,
            duration: 240,
            ease: "Cubic.easeIn",
            onComplete: () => {
              if (!sp.active) return;
              sp.setScale(baseScale * 1.12, baseScale * 0.88);
              this.tweens.add({
                targets: sp, scaleX: baseScale, scaleY: baseScale, duration: 180, ease: "Back.easeOut"
              });
              if (shadowObj?.active) {
                shadowObj.setPosition(wx, wy + 5).setVisible(true);
                this.tweens.add({ targets: shadowObj, alpha: 1, duration: 180 });
              }
              if (nameObj?.active) {
                nameObj.setPosition(wx, wy - 140 * S).setVisible(true);
                this.tweens.add({ targets: nameObj, alpha: 1, duration: 200 });
              }
            }
          });
        }
      }, startDropMs + idx * dropGapMs);
    });

    const totalMs = startDropMs + Math.max(sorted.length - 1, 0) * dropGapMs + 520;
    pushTimer(() => finishIntro(), totalMs);
  },

  _playIntroBlueLightningWave() {
    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const D = 930;
    const cx = width * 0.5;
    const cy = height * 0.46;

    const orbKey = getVfxSoftOrbTex(this);
    const ringKey = getVfxShockRingTex(this);
    const starKey = getVfxStar4Tex(this);

    // Rung nhẹ camera tạo cảm giác uy lực lúc mở trận
    try { this.cameras?.main?.shake?.(220, 0.0032); } catch {}

    // 1. Quầng sáng chớp lam-trắng trung tâm lan mềm toàn màn hình (không còn hộp màu bẹt)
    const skyFlash = this.add.image(cx, cy, orbKey)
      .setDisplaySize(width * 1.15, height * 1.15)
      .setTint(0x56d8ff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(D)
      .setAlpha(0.46);
    this.tweens.add({
      targets: skyFlash,
      alpha: 0,
      scaleX: skyFlash.scaleX * 1.18,
      scaleY: skyFlash.scaleY * 1.18,
      duration: 460,
      ease: "Cubic.easeOut",
      onComplete: () => { try { skyFlash.destroy(); } catch {} },
    });

    // 2. Vòng sóng xung kích bão điện bung tỏa quét mở mặt bàn cờ
    const stormRing = this.add.image(cx, cy, ringKey)
      .setDisplaySize(220 * S, 220 * S)
      .setTint(0x7ee6ff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(D + 0.5)
      .setAlpha(0.92);
    const srBaseX = stormRing.scaleX, srBaseY = stormRing.scaleY;
    stormRing.setScale(srBaseX * 0.25, srBaseY * 0.25);
    this.tweens.add({
      targets: stormRing,
      scaleX: srBaseX * 5.2,
      scaleY: srBaseY * 5.2,
      alpha: 0,
      duration: 540,
      ease: "Cubic.easeOut",
      onComplete: () => { try { stormRing.destroy(); } catch {} },
    });

    // 3. Chùm tia sét phân nhánh 3 lớp ánh sáng (2 tia giáng từ trời + 4 tia hồ quang tỏa ngang)
    const boltG = this.add.graphics().setDepth(D + 1.5).setBlendMode(Phaser.BlendModes.ADD);
    let flickerFrame = 0;
    const drawStormBolts = () => {
      if (!boltG.active) return;
      boltG.clear();
      const fade = Math.max(0.35, 1 - flickerFrame * 0.16);
      flickerFrame++;

      // 2 tia sét lớn đánh chéo từ 2 phía bầu trời xuống tâm đấu trường
      drawForkedLightning(boltG, width * 0.24 + (Math.random() - 0.5) * 80 * S, 0,
        cx - 40 * S + (Math.random() - 0.5) * 60 * S, cy + 40 * S, {
          S, spread: 58, steps: 5, outerColor: 0x1d7df2, midColor: 0x5ce1ff, coreColor: 0xf4fdff,
          thickness: 1.15, branches: 3, alpha: fade,
        });
      drawForkedLightning(boltG, width * 0.76 + (Math.random() - 0.5) * 80 * S, 0,
        cx + 40 * S + (Math.random() - 0.5) * 60 * S, cy + 30 * S, {
          S, spread: 58, steps: 5, outerColor: 0x2563eb, midColor: 0x7ae8ff, coreColor: 0xfffdf2,
          thickness: 1.12, branches: 3, alpha: fade,
        });

      // 4 tia hồ quang điện tỏa rộng ra 4 góc bàn cờ
      const arcs = [
        [cx - 30 * S, cy, width * 0.08, height * 0.72],
        [cx + 30 * S, cy, width * 0.92, height * 0.72],
        [cx - 20 * S, cy - 20 * S, width * 0.12, height * 0.28],
        [cx + 20 * S, cy - 20 * S, width * 0.88, height * 0.28],
      ];
      arcs.forEach(([x1, y1, x2, y2], idx) => {
        const isGoldAccent = idx % 2 === 1 && flickerFrame <= 2;
        drawForkedLightning(boltG, x1, y1, x2, y2, {
          S, spread: 44, steps: 4,
          outerColor: isGoldAccent ? 0xf59e0b : 0x1d8cf8,
          midColor: isGoldAccent ? 0xffdf78 : 0x67e8f9,
          coreColor: 0xffffff,
          thickness: 0.85,
          branches: 2,
          alpha: fade * 0.88,
        });
      });
    };

    drawStormBolts();
    const ev = this.time.addEvent({ delay: 68, repeat: 4, callback: drawStormBolts });
    this.tweens.add({
      targets: boltG,
      alpha: 0,
      duration: 500,
      delay: 70,
      ease: "Sine.easeOut",
      onComplete: () => {
        try { ev?.destroy(); } catch {}
        try { boltG.destroy(); } catch {}
      },
    });

    // 4. 18 tia sao điện bắn tỏa đều khắp đấu trường
    for (let i = 0; i < 18; i++) {
      const ang = (i * Math.PI * 2) / 18 + (Math.random() - 0.5) * 0.25;
      const startR = Phaser.Math.FloatBetween(18, 90) * S;
      const dist = Phaser.Math.FloatBetween(170, 420) * S;
      const sx = cx + Math.cos(ang) * startR;
      const sy = cy + Math.sin(ang) * startR * 0.65;
      const sz = Phaser.Math.FloatBetween(14, 28) * S;
      const mote = this.add.image(sx, sy, starKey)
        .setDisplaySize(sz, sz)
        .setTint(i % 3 === 0 ? 0xffe58f : 0x8beeff)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(D + 2)
        .setAlpha(0.95);
      this.tweens.add({
        targets: mote,
        x: sx + Math.cos(ang) * dist,
        y: sy + Math.sin(ang) * dist * 0.62,
        angle: Phaser.Math.Between(90, 210),
        alpha: 0,
        duration: Phaser.Math.Between(400, 620),
        ease: "Cubic.easeOut",
        onComplete: () => { try { mote.destroy(); } catch {} },
      });
    }
  },

  _playSpawnBeamAt(wx, wy, isFirst = false) {
    const S = this.minRatio || 1;
    const D = 40;
    const pillarH = Math.max(320 * S, wy + 72 * S);
    const pillarW = (isFirst ? 156 : 134) * S;

    const variant = isFirst ? "gold" : "cyan";
    const accentColor = isFirst ? 0xffcb47 : 0x4dd6ff;
    const sparkAlt = isFirst ? 0xfff3b0 : 0xc7f4ff;

    const pillarKey = getVfxVolumetricPillarTex(this, variant);
    const runeKey = getVfxMagicRuneTex(this);
    const ringKey = getVfxShockRingTex(this);
    const orbKey = getVfxSoftOrbTex(this);
    const starKey = getVfxStar4Tex(this);

    if (isFirst) playBoardStartSound(this);

    // 1. Cột ánh sáng khối mềm từ bầu trời rọi xuống ô START (vàng hoàng gia cho người đi trước, băng lam cho người sau)
    const pillar = this.add.image(wx, wy + 18 * S, pillarKey)
      .setOrigin(0.5, 1)
      .setDisplaySize(pillarW, pillarH)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(D)
      .setAlpha(0);
    const pBaseSx = pillar.scaleX, pBaseSy = pillar.scaleY;
    pillar.setScale(pBaseSx * 0.24, pBaseSy);

    const coreBeam = this.add.image(wx, wy + 14 * S, getVfxVolumetricPillarTex(this, "white"))
      .setOrigin(0.5, 1)
      .setDisplaySize(pillarW * 0.36, pillarH * 0.98)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(D + 0.4)
      .setAlpha(0);
    const cBaseSx = coreBeam.scaleX, cBaseSy = coreBeam.scaleY;
    coreBeam.setScale(cBaseSx * 0.2, cBaseSy);

    this.tweens.add({
      targets: pillar,
      alpha: 0.96,
      scaleX: pBaseSx * 1.18,
      duration: 130,
      ease: "Cubic.easeOut",
      onComplete: () => {
        if (!pillar.active) return;
        this.tweens.add({
          targets: pillar,
          alpha: 0,
          scaleX: pBaseSx * 0.36,
          duration: 540,
          delay: 140,
          ease: "Sine.easeIn",
          onComplete: () => { try { pillar.destroy(); } catch {} },
        });
      },
    });

    this.tweens.add({
      targets: coreBeam,
      alpha: 0.92,
      scaleX: cBaseSx * 1.08,
      duration: 110,
      ease: "Cubic.easeOut",
      onComplete: () => {
        if (!coreBeam.active) return;
        this.tweens.add({
          targets: coreBeam,
          alpha: 0,
          scaleX: cBaseSx * 0.2,
          duration: 420,
          delay: 110,
          ease: "Sine.easeIn",
          onComplete: () => { try { coreBeam.destroy(); } catch {} },
        });
      },
    });

    // 2. Vòng ma pháp triệu hồi đồng tâm trên mặt ô START (isometric)
    const runeW = (isFirst ? 132 : 114) * S;
    const rune = this.add.image(wx, wy + 4 * S, runeKey)
      .setDisplaySize(runeW, runeW * 0.50)
      .setTint(accentColor)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(D + 0.8)
      .setAlpha(0);
    const rBaseSx = rune.scaleX, rBaseSy = rune.scaleY;
    rune.setScale(rBaseSx * 0.3, rBaseSy * 0.3);

    this.tweens.add({
      targets: rune,
      alpha: 0.96,
      scaleX: rBaseSx * 1.05,
      scaleY: rBaseSy * 1.05,
      duration: 210,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!rune.active) return;
        this.tweens.add({
          targets: rune,
          scaleX: rBaseSx * 1.38,
          scaleY: rBaseSy * 1.38,
          alpha: 0,
          duration: 460,
          delay: 150,
          ease: "Quad.easeOut",
          onComplete: () => { try { rune.destroy(); } catch {} },
        });
      },
    });

    // 3. Điểm lóe sáng & vòng sóng xung kích bung ra đúng lúc nhân vật chạm đất (~210ms)
    this.time.delayedCall(190, () => {
      if (!this.scene?.isActive?.()) return;
      const contactFlash = this.add.image(wx, wy + 2 * S, orbKey)
        .setDisplaySize(128 * S, 68 * S)
        .setTint(accentColor)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(D + 1.2)
        .setAlpha(0.95);
      this.tweens.add({
        targets: contactFlash,
        scaleX: contactFlash.scaleX * 1.45,
        scaleY: contactFlash.scaleY * 1.45,
        alpha: 0,
        duration: 420,
        ease: "Cubic.easeOut",
        onComplete: () => { try { contactFlash.destroy(); } catch {} },
      });

      const shock = this.add.image(wx, wy + 4 * S, ringKey)
        .setDisplaySize(136 * S, 68 * S)
        .setTint(sparkAlt)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(D + 1.5)
        .setAlpha(0.95);
      const sBaseX = shock.scaleX, sBaseY = shock.scaleY;
      shock.setScale(sBaseX * 0.28, sBaseY * 0.28);
      this.tweens.add({
        targets: shock,
        scaleX: sBaseX * 1.78,
        scaleY: sBaseY * 1.78,
        alpha: 0,
        duration: 460,
        ease: "Cubic.easeOut",
        onComplete: () => { try { shock.destroy(); } catch {} },
      });
    });

    // 4. 10 tia sao sáng bay dâng lên dọc thân cột ánh sáng
    for (let i = 0; i < 10; i++) {
      this.time.delayedCall(i * 36, () => {
        if (!this.scene?.isActive?.()) return;
        const px = wx + Phaser.Math.FloatBetween(-30, 30) * S;
        const py = wy + Phaser.Math.FloatBetween(-12, 8) * S;
        const sz = Phaser.Math.FloatBetween(12, 22) * S;
        const mote = this.add.image(px, py, starKey)
          .setDisplaySize(sz, sz)
          .setTint(i % 2 === 0 ? 0xffffff : accentColor)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(D + 2)
          .setAlpha(0.96);
        this.tweens.add({
          targets: mote,
          y: py - Phaser.Math.FloatBetween(120, 260) * S,
          x: px + Phaser.Math.FloatBetween(-18, 18) * S,
          angle: Phaser.Math.Between(90, 180),
          alpha: 0,
          duration: Phaser.Math.Between(480, 740),
          ease: "Cubic.easeOut",
          onComplete: () => { try { mote.destroy(); } catch {} },
        });
      });
    }
  },

  _showFloatingMoney(x, y, text, color) {
    const S = this.minRatio || 1;
    const D = 300;
    const str = String(text ?? "");
    const isMinus = str.trim().startsWith("-") || str.trim().startsWith("−");
    const resolvedColor = color || (isMinus ? "#ff5b69" : "#5eff80");
    const strokeColor = isMinus ? "#3a060c" : "#062912";

    const container = this.add.container(x, y).setDepth(D).setAlpha(0).setScale(0.62);
    const t = this.add.text(0, 0, str, {
      fontFamily: "Signika",
      fontSize: Math.floor(26 * S) + "px",
      color: resolvedColor,
      fontStyle: "900",
      stroke: strokeColor,
      strokeThickness: Math.max(3.5, Math.floor(4.5 * S)),
      shadow: { offsetX: 0, offsetY: 2, color: "#000000", blur: 5, fill: true },
    }).setOrigin(0.5, 0.5);

    if (this.textures.exists("coin")) {
      const iconSz = Math.max(18, Math.round(24 * S));
      const gap = Math.round(5 * S);
      const totalW = iconSz + gap + t.width;
      const ecoin = this.add.image(-totalW / 2 + iconSz / 2, 0, "coin").setDisplaySize(iconSz, iconSz);
      t.setPosition(-totalW / 2 + iconSz + gap + t.width / 2, 0);
      container.add([ecoin, t]);
    } else {
      container.add(t);
    }

    // Bật nảy mượt rồi bay nhẹ lên trên
    this.tweens.add({
      targets: container,
      alpha: { from: 0, to: 1 },
      scaleX: { from: 0.62, to: 1 },
      scaleY: { from: 0.62, to: 1 },
      y: y - 16 * S,
      duration: 230,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!container.active) return;
        this.tweens.add({
          targets: container,
          y: y - 82 * S,
          alpha: 0,
          delay: 240,
          duration: 780,
          ease: "Sine.easeIn",
          onComplete: () => { try { container.destroy(); } catch {} }
        });
      }
    });
  }

  /**
   * Bubble thông báo nhận tiền trên đầu owner (dùng icon Ecoin xanh sắc nét)
   * @param {Phaser.GameObjects.Sprite} sprite
   * @param {string} amountText - "+500K"
   */,

  _showRentBubble(sprite, amountText) {
    const S = this.minRatio || 1;
    const D = 290;

    const sx = sprite.x;
    const sy = sprite.y - sprite.displayHeight * 0.75;

    const objs = [];
    const push = o => { objs.push(o); return o; };

    const fontSize = Math.floor(20 * S);
    const pad = { x: 14 * S, y: 8 * S };
    const bR = 10 * S;
    const TIP_W = 8 * S, TIP_H = 8 * S;
    const hasEcoin = this.textures.exists("coin");
    const iconSz = hasEcoin ? Math.max(18, Math.round(22 * S)) : 0;
    const gap = hasEcoin ? Math.round(6 * S) : 0;

    const t = push(this.add.text(0, 0, `${amountText}`, {
      fontFamily: "Signika",
      fontSize: fontSize + "px",
      color: "#0b4f21",
      fontStyle: "900",
    }).setOrigin(0, 0.5).setDepth(D + 2).setAlpha(0));

    const contentW = iconSz + gap + t.width;
    const bW = contentW + pad.x * 2;
    const bH = Math.max(iconSz, t.height) + pad.y * 2;
    const bX = sx - bW / 2;
    const bY = sy - bH - TIP_H;

    const g = push(this.add.graphics().setDepth(D + 1).setAlpha(0));

    // Nền xanh lá ngọc sáng
    g.fillStyle(0xc8ffd8, 0.96);
    g.fillRoundedRect(bX, bY, bW, bH, bR);
    // Viền xanh ngọc đậm
    g.lineStyle(2 * S, 0x16a34a, 1);
    g.strokeRoundedRect(bX, bY, bW, bH, bR);
    // Tam giác chỉ xuống
    const tipX = sx;
    const tipBaseY = bY + bH;
    g.fillStyle(0xc8ffd8, 0.96);
    g.fillTriangle(tipX - TIP_W, tipBaseY, tipX + TIP_W, tipBaseY, tipX, tipBaseY + TIP_H);

    const startX = bX + pad.x;
    const centerY = bY + bH / 2;
    const targets = [g, t];
    if (hasEcoin) {
      const ecoin = push(this.add.image(startX + iconSz / 2, centerY, "coin")
        .setDisplaySize(iconSz, iconSz)
        .setDepth(D + 2)
        .setAlpha(0));
      targets.push(ecoin);
    }
    t.setPosition(startX + iconSz + gap, centerY);

    // Fade in → hiện 1.5s → fade out
    this.tweens.add({
      targets, alpha: 1, duration: 180, ease: "Back.easeOut",
      onComplete: () => {
        this.time.delayedCall(1500, () => {
          this.tweens.add({
            targets, alpha: 0, duration: 300,
            onComplete: () => objs.forEach(o => { try { o?.destroy(); } catch {} })
          });
        });
      }
    });
  }

  /**
   * Hiệu ứng Ecoin xanh bay từ vị trí payer → panel của owner
   * Dùng ảnh coin.png sắc nét, bay theo vòng cung bezier mượt mà kèm tia sáng xanh
   */,

  _playCoinsFlying(fromX, fromY, toX, toY) {
    const S = this.minRatio || 1;
    const D = 295;
    const COIN_COUNT = 9;
    const coinTex = this.textures.exists("coin") ? "coin" : "coinm";

    for (let i = 0; i < COIN_COUNT; i++) {
      this.time.delayedCall(i * 48, () => {
        const size   = Phaser.Math.Between(18, 28) * S;
        const alpha0 = Phaser.Math.FloatBetween(0.75, 1.0);

        const coin = this.add.image(0, 0, coinTex)
          .setDisplaySize(size, size)
          .setDepth(D)
          .setAlpha(0);
        const baseScaleX = coin.scaleX;
        const baseScaleY = coin.scaleY;

        // Vị trí xuất phát: tán xạ nhẹ quanh payer
        const startX = fromX + Phaser.Math.Between(-24, 24) * S;
        const startY = fromY + Phaser.Math.Between(-24, 8)  * S;
        coin.setPosition(startX, startY);

        // Điểm kiểm soát bezier: vòng cung lên cao ngẫu nhiên
        const ctrlX = (startX + toX) / 2 + Phaser.Math.Between(-80, 80) * S;
        const ctrlY = Math.min(startY, toY) - Phaser.Math.Between(70, 140) * S;

        const duration = Phaser.Math.Between(560, 780);
        const steps    = Math.ceil(duration / 16);
        let   step     = 0;

        this.tweens.add({ targets: coin, alpha: alpha0, duration: 110 });

        this.time.addEvent({
          delay: 16,
          repeat: steps,
          callback: () => {
            if (!coin.active) return;
            step++;
            const t = Math.min(step / steps, 1);

            const e = t < 0.5
              ? 4 * t * t * t
              : 1 - Math.pow(-2 * t + 2, 3) / 2;

            const bx = (1-e)*(1-e)*startX + 2*(1-e)*e*ctrlX + e*e*toX;
            const by = (1-e)*(1-e)*startY + 2*(1-e)*e*ctrlY + e*e*toY;

            coin.setPosition(bx, by);
            coin.setAngle(coin.angle + 5);

            // Giữ đúng tỷ lệ Ecoin (không bị phóng to vỡ hình ở 30% cuối)
            if (t > 0.72) {
              const fade = 1 - (t - 0.72) / 0.28;
              coin.setAlpha(alpha0 * fade);
              const mult = 0.55 + fade * 0.45;
              coin.setScale(baseScaleX * mult, baseScaleY * mult);
            }

            if (t >= 1) {
              const flash = this.add.circle(toX, toY, size * 0.52, 0x66ff88, 0.7)
                .setDepth(D + 1)
                .setBlendMode(Phaser.BlendModes.ADD);
              this.tweens.add({
                targets: flash,
                alpha: 0, scaleX: 2.1, scaleY: 2.1,
                duration: 220, ease: "Sine.easeOut",
                onComplete: () => { try { flash.destroy(); } catch {} }
              });
              try { coin.destroy(); } catch {}
            }
          }
        });
      });
    }
  },

  /**
   * Tránh bắn trùng VFX khi nhân vật vừa bước ngang ô START rồi 1-2s sau server mới gửi game:start_bonus.
   */
  _triggerPassStartVfxOnce(userId, bonusAmount = null, { fromServer = false } = {}) {
    const uid = Number(userId);
    if (!uid) return false;
    if (!this._recentStartBonusVfx) this._recentStartBonusVfx = new Map();
    const now = Date.now();
    const last = this._recentStartBonusVfx.get(uid) || 0;
    if (now - last < 4500) return false;

    this._recentStartBonusVfx.set(uid, now);
    this._playPassStartBonusVfx(uid, bonusAmount);
    if (!fromServer && uid === Number(this._myUserId?.())) {
      playBoardStartSound(this);
    }
    return true;
  },

  /**
   * Hiệu ứng Ecoin phát sáng bay lên từ ô Bắt đầu (START) + nhãn +tiền nổi mượt mà
   */
  _playPassStartBonusVfx(userId, bonusAmount = null) {
    const startCell = this.boardPath?.[0];
    if (!startCell) return;

    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const D = 290;
    const sx = startCell.x * width;
    const sy = startCell.y * height;

    // Tính đúng số tiền thưởng qua ô Bắt đầu (đồng bộ với server gameplayMovement.socket.js)
    let amount = Number(bonusAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(userId));
      const bet = Number(this.betEcoin || 5000);
      const isSoloDuel = Boolean(this._soloDuelActive || gp?.solo_duel || this.charSkillWidget?.myState?.solo_duel);
      amount = Math.floor(bet * (isSoloDuel ? 2 : 4));
      if (gp?.skill?.passive_type === "start_bonus_percent") {
        amount = Math.floor(amount * (1 + (Number(gp.skill.passive_value) || 15) / 100));
      }
    }

    // Hiển thị đúng số tiền thực nhận (vd: +20,000 thay vì rút gọn lỗi mất số 0 thành +2K)
    const formatBonus = (val) => `+${Math.round(Number(val) || 0).toLocaleString("en-US")}`;

    const coinTex = this.textures.exists("coin") ? "coin" : (this.textures.exists("coinm") ? "coinm" : null);
    const panel = this.playerPanels?.find(p => Number(p.userId) === Number(userId));
    const targetX = panel?.cashDeltaAnchor?.x ?? sx;
    const targetY = panel?.cashDeltaAnchor?.y ?? (sy - 140 * S);

    // ── 1. Vầng sáng lan tỏa & cột sáng ấm ngay tại ô Bắt đầu ─────────
    const groundGlow = this.add.ellipse(sx, sy, 86 * S, 46 * S, 0xffe45e, 0.72)
      .setDepth(D - 2)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.35);
    this.tweens.add({
      targets: groundGlow,
      scaleX: 1.9,
      scaleY: 1.9,
      alpha: 0,
      duration: 620,
      ease: "Cubic.easeOut",
      onComplete: () => { try { groundGlow.destroy(); } catch {} },
    });

    const ringG = this.add.graphics().setDepth(D - 1).setBlendMode(Phaser.BlendModes.ADD);
    const ringState = { r: 18 * S, a: 0.92 };
    this.tweens.add({
      targets: ringState,
      r: 72 * S,
      a: 0,
      duration: 560,
      ease: "Cubic.easeOut",
      onUpdate: () => {
        if (!ringG.active) return;
        ringG.clear();
        ringG.lineStyle(3.2 * S, 0x86efac, ringState.a);
        ringG.strokeEllipse(sx, sy, ringState.r * 2, ringState.r * 1.08);
      },
      onComplete: () => { try { ringG.destroy(); } catch {} },
    });

    const pillar = this.add.ellipse(sx, sy - 42 * S, 54 * S, 120 * S, 0xfef08a, 0)
      .setDepth(D - 1)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: pillar,
      alpha: 0.44,
      scaleY: 1.25,
      duration: 180,
      ease: "Sine.easeOut",
      onComplete: () => {
        this.tweens.add({
          targets: pillar,
          alpha: 0,
          y: sy - 76 * S,
          scaleX: 1.35,
          duration: 620,
          ease: "Sine.easeIn",
          onComplete: () => { try { pillar.destroy(); } catch {} },
        });
      },
    });

    // ── 2. Cụm 5 đồng Ecoin lớn phát sáng bay vọt lên từ ô Bắt đầu ────
    const coinSpecs = [
      { dx: -26, dy: -116, size: 50, delay: 0,   flyToHud: true  },
      { dx: 12,  dy: -104, size: 46, delay: 65,  flyToHud: false },
      { dx: -4,  dy: -84,  size: 54, delay: 120, flyToHud: true  },
      { dx: 24,  dy: -92,  size: 44, delay: 175, flyToHud: false },
      { dx: -14, dy: -66,  size: 42, delay: 225, flyToHud: true  },
    ];

    if (coinTex) {
      coinSpecs.forEach((spec, i) => {
        this.time.delayedCall(spec.delay, () => {
          if (!this.scene?.isActive?.()) return;
          const coinSize = spec.size * S;
          const peakX = sx + spec.dx * S;
          const peakY = sy + spec.dy * S;

          const halo = this.add.circle(sx, sy - 8 * S, coinSize * 0.68, i % 2 === 0 ? 0xfde047 : 0x86efac, 0.56)
            .setDepth(D + i * 0.1)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(0.25);

          const coin = this.add.image(sx, sy - 8 * S, coinTex)
            .setDisplaySize(coinSize, coinSize)
            .setDepth(D + 1 + i * 0.1)
            .setAlpha(0);
          const fullSX = coin.scaleX;
          const fullSY = coin.scaleY;
          coin.setScale(fullSX * 0.22, fullSY * 0.22);

          // Tia sao lấp lánh ngay trên mặt đồng Ecoin
          const glint = this.add.graphics()
            .setPosition(peakX + coinSize * 0.14, peakY - coinSize * 0.16)
            .setDepth(D + 3)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0);
          const gr = 10 * S;
          glint.fillStyle(0xffffff, 1);
          glint.fillTriangle(0, -gr, gr * 0.24, 0, -gr * 0.24, 0);
          glint.fillTriangle(0, gr, gr * 0.24, 0, -gr * 0.24, 0);
          glint.fillTriangle(-gr, 0, 0, gr * 0.24, 0, -gr * 0.24);
          glint.fillTriangle(gr, 0, 0, gr * 0.24, 0, -gr * 0.24);

          // Phóng lên và bung to mềm mại
          this.tweens.add({
            targets: coin,
            x: peakX,
            y: peakY,
            scaleX: fullSX * 1.06,
            scaleY: fullSY * 1.06,
            alpha: 1,
            angle: Phaser.Math.Between(-12, 12),
            duration: 420,
            ease: "Back.easeOut",
            onUpdate: () => {
              if (halo.active) halo.setPosition(coin.x, coin.y);
            },
            onComplete: () => {
              if (!coin.active) return;
              // Lấp lánh nhẹ trên mặt đồng tiền khi lên tới đỉnh
              this.tweens.add({
                targets: glint,
                alpha: 0.95,
                scaleX: 1.25,
                scaleY: 1.25,
                angle: 45,
                duration: 180,
                yoyo: true,
                ease: "Sine.easeInOut",
                onComplete: () => { try { glint.destroy(); } catch {} },
              });

              // Dừng lơ lửng ngắn để người chơi thấy rõ cụm Ecoin rồi bay vào HUD / tan sáng
              this.time.delayedCall(260 + i * 35, () => {
                if (!coin.active) return;
                if (spec.flyToHud && panel?.cashDeltaAnchor) {
                  const startX = coin.x;
                  const startY = coin.y;
                  const ctrlX = (startX + targetX) / 2 + Phaser.Math.Between(-45, 45) * S;
                  const ctrlY = Math.min(startY, targetY) - 65 * S;
                  const flight = { t: 0 };
                  this.tweens.add({
                    targets: flight,
                    t: 1,
                    duration: 500,
                    ease: "Cubic.easeInOut",
                    onUpdate: () => {
                      if (!coin.active) return;
                      const t = flight.t;
                      const u = 1 - t;
                      const bx = u * u * startX + 2 * u * t * ctrlX + t * t * targetX;
                      const by = u * u * startY + 2 * u * t * ctrlY + t * t * targetY;
                      coin.setPosition(bx, by);
                      coin.setAngle(coin.angle + 7);
                      const sc = 1 - t * 0.52;
                      coin.setScale(fullSX * sc, fullSY * sc);
                      coin.setAlpha(t > 0.78 ? (1 - (t - 0.78) / 0.22) : 1);
                      if (halo.active) {
                        halo.setPosition(bx, by);
                        halo.setAlpha(0.45 * (1 - t));
                      }
                    },
                    onComplete: () => {
                      const pop = this.add.circle(targetX, targetY, 18 * S, 0x86efac, 0.75)
                        .setDepth(D + 5)
                        .setBlendMode(Phaser.BlendModes.ADD);
                      this.tweens.add({
                        targets: pop,
                        scaleX: 2.2,
                        scaleY: 2.2,
                        alpha: 0,
                        duration: 240,
                        ease: "Sine.easeOut",
                        onComplete: () => { try { pop.destroy(); } catch {} },
                      });
                      try { coin.destroy(); } catch {}
                      try { halo.destroy(); } catch {}
                    },
                  });
                } else {
                  this.tweens.add({
                    targets: [coin, halo],
                    y: peakY - 34 * S,
                    alpha: 0,
                    duration: 380,
                    ease: "Cubic.easeIn",
                    onComplete: () => {
                      try { coin.destroy(); } catch {}
                      try { halo.destroy(); } catch {}
                    },
                  });
                }
              });
            },
          });

          this.tweens.add({
            targets: halo,
            scaleX: 1.05,
            scaleY: 1.05,
            duration: 420,
            ease: "Back.easeOut",
          });
        });
      });
    }

    // ── 3. Hạt ánh sáng lấp lánh bay quanh ô Bắt đầu ───────────────────
    for (let k = 0; k < 9; k++) {
      this.time.delayedCall(k * 45, () => {
        if (!this.scene?.isActive?.()) return;
        const px = sx + Phaser.Math.Between(-42, 42) * S;
        const py = sy + Phaser.Math.Between(-16, 12) * S;
        const dot = this.add.circle(
          px,
          py,
          Phaser.Math.FloatBetween(2.6, 5.2) * S,
          k % 2 === 0 ? 0xfef08a : 0x86efac,
          0.92
        ).setDepth(D + 2).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
          targets: dot,
          x: px + Phaser.Math.Between(-24, 24) * S,
          y: py - Phaser.Math.Between(65, 130) * S,
          alpha: 0,
          scaleX: 0.25,
          scaleY: 0.25,
          duration: Phaser.Math.Between(560, 880),
          ease: "Sine.easeOut",
          onComplete: () => { try { dot.destroy(); } catch {} },
        });
      });
    }

    // ── 4. Nhãn "+Tiền" nền kính trắng mờ + chữ xanh lá nổi bật ────────
    const labelStr = formatBonus(amount);
    const badgeX = Phaser.Math.Clamp(sx + 68 * S, 96 * S, width - 96 * S);
    const badgeY = Phaser.Math.Clamp(sy - 52 * S, 72 * S, height - 72 * S);

    const badgeContainer = this.add.container(badgeX, badgeY)
      .setDepth(D + 6)
      .setScale(0.35)
      .setAlpha(0);

    const txt = this.add.text(0, 0, labelStr, {
      fontFamily: "Signika",
      fontSize: Math.max(20, Math.round(28 * S)) + "px",
      fontStyle: "bold",
      color: "#2f7a18",
      stroke: "#ffffff",
      strokeThickness: Math.max(2, Math.round(3 * S)),
      shadow: { offsetX: 0, offsetY: 1.5, color: "rgba(20, 83, 45, 0.35)", blur: 3, fill: true },
    }).setOrigin(0.5);

    const pillW = txt.width + 28 * S;
    const pillH = Math.max(36 * S, txt.height + 12 * S);
    const pillR = pillH / 2;

    const pillBg = this.add.graphics();
    // Vầng sáng xanh vàng nhẹ bao ngoài pill
    pillBg.fillStyle(0x86efac, 0.28);
    pillBg.fillRoundedRect(-pillW / 2 - 4 * S, -pillH / 2 - 3 * S, pillW + 8 * S, pillH + 6 * S, pillR + 3 * S);
    // Nền kính mờ trắng sữa giống ảnh mẫu
    pillBg.fillStyle(0xf8faf8, 0.86);
    pillBg.fillRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, pillR);
    pillBg.lineStyle(1.4 * S, 0xffffff, 0.92);
    pillBg.strokeRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, pillR);

    badgeContainer.add([pillBg, txt]);

    this.tweens.add({
      targets: badgeContainer,
      scaleX: 1.08,
      scaleY: 1.08,
      alpha: 1,
      y: badgeY - 12 * S,
      duration: 260,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!badgeContainer.active) return;
        this.tweens.add({
          targets: badgeContainer,
          scaleX: 1,
          scaleY: 1,
          y: badgeY - 38 * S,
          duration: 980,
          ease: "Sine.easeOut",
          onComplete: () => {
            if (!badgeContainer.active) return;
            this.tweens.add({
              targets: badgeContainer,
              y: badgeY - 54 * S,
              alpha: 0,
              duration: 280,
              ease: "Sine.easeIn",
              onComplete: () => { try { badgeContainer.destroy(true); } catch {} },
            });
          },
        });
      },
    });
  }
};
