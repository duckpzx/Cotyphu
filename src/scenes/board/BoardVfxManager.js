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

export const BoardVfxManagerMethods = {
  _playTarotActivationEffect(cardName) {
    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const D = 700;

    // Flash vàng full màn hình (setAlpha(0) thay vì fillAlpha=0 để visible thật)
    const flash = this.add.rectangle(width / 2, height / 2, width, height, 0xffcc44, 0.35)
      .setDepth(D).setAlpha(0);
    this.tweens.add({
      targets: flash, alpha: 1, duration: 110, yoyo: true,
      onComplete: () => { try { flash.destroy(); } catch {} }
    });

    // Banner tên thẻ
    const banner = this.add.text(width / 2, height * 0.24, `✨ ${cardName || "Thẻ"} ✨`, {
      fontFamily: "Signika",
      fontSize: Math.floor(38 * S) + "px",
      color: "#ffe566",
      fontStyle: "bold",
      stroke: "#3a1a00",
      strokeThickness: 6,
      shadow: { offsetX: 0, offsetY: 4, color: "#000000", blur: 16, fill: true }
    }).setOrigin(0.5).setDepth(D + 1).setAlpha(0).setScale(0.5);

    this.tweens.add({
      targets: banner, alpha: 1, scaleX: 1, scaleY: 1,
      duration: 260, ease: 'Back.easeOut',
      onComplete: () => {
        this.time.delayedCall(900, () => {
          this.tweens.add({
            targets: banner, alpha: 0, y: height * 0.20, duration: 320,
            onComplete: () => { try { banner.destroy(); } catch {} }
          });
        });
      }
    });

    // Particles
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const p = this.add.circle(
        width / 2 + Math.cos(angle) * 30 * S,
        height * 0.24 + Math.sin(angle) * 20 * S,
        Phaser.Math.Between(4, 8) * S,
        [0xffdd44, 0xff9900, 0xffffff, 0xffcc66][i % 4], 1
      ).setDepth(D + 2).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: p,
        x: width / 2 + Math.cos(angle) * (80 + Math.random() * 120) * S,
        y: height * 0.24 + Math.sin(angle) * (50 + Math.random() * 80) * S,
        alpha: 0, scaleX: 0.1, scaleY: 0.1,
        duration: 650 + Math.random() * 350, ease: 'Quad.easeOut',
        onComplete: () => { try { p.destroy(); } catch {} }
      });
    }
  },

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

  _playTarotPoliceFX(targetUid) {
    const pos = this._getPlayerPosByUid(targetUid);
    if (!pos) return;
    const S = this.minRatio || 1;
    const { x, y } = pos;

    // Nháy đèn xanh-đỏ trên đầu mục tiêu
    const sirenRed  = this.add.circle(x - 16 * S, y - 95 * S, 18 * S, 0xff2222, 0.75).setDepth(910).setBlendMode(Phaser.BlendModes.ADD);
    const sirenBlue = this.add.circle(x + 16 * S, y - 95 * S, 18 * S, 0x2288ff, 0.75).setDepth(910).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: sirenRed,  alpha: 0.15, scaleX: 1.5, scaleY: 1.5, duration: 150, yoyo: true, repeat: 6, onComplete: () => sirenRed.destroy() });
    this.tweens.add({ targets: sirenBlue, alpha: 0.15, scaleX: 1.5, scaleY: 1.5, duration: 150, delay: 150, yoyo: true, repeat: 6, onComplete: () => sirenBlue.destroy() });

    // Còng/Khóa rơi từ trên cao
    const lock = this.add.text(x, y - 220 * S, "🔒", { fontSize: Math.floor(42 * S) + "px" })
      .setOrigin(0.5).setDepth(915);
    this.tweens.add({
      targets: lock, y: y - 48 * S, duration: 360, ease: 'Cubic.easeIn',
      onComplete: () => {
        this.cameras.main.shake(180, 0.004);
        const ring = this.add.circle(x, y, 22 * S, 0xff3333, 0).setStrokeStyle(4 * S, 0xff3333, 0.9).setDepth(905);
        this.tweens.add({ targets: ring, scaleX: 3, scaleY: 3, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
        this._playFloatingBadge(x, y - 90 * S, "BỊ KHÓA LƯỢT!", "#ff6666");
        this.tweens.add({ targets: lock, alpha: 0, duration: 400, delay: 900, onComplete: () => lock.destroy() });
      }
    });
  },

  _playTarotExtraRollFX(uid) {
    const pos = this._getPlayerPosByUid(uid);
    if (!pos) return;
    const S = this.minRatio || 1;
    const { x, y } = pos;

    const beam = this.add.rectangle(x, y - 80 * S, 64 * S, 240 * S, 0xffcc44, 0.35)
      .setDepth(905).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: beam, scaleX: 1.5, alpha: 0, duration: 950, onComplete: () => beam.destroy() });

    const d1 = this.add.image(x - 42 * S, y - 35 * S, "dice_6").setScale(0.32 * S).setDepth(915);
    const d2 = this.add.image(x + 42 * S, y - 35 * S, "dice_6").setScale(0.32 * S).setDepth(915);
    this.tweens.add({
      targets: [d1, d2], y: y - 105 * S, angle: 720, duration: 950, ease: 'Cubic.easeOut',
      onComplete: () => {
        this.tweens.add({ targets: [d1, d2], alpha: 0, scaleX: 0.1, scaleY: 0.1, duration: 250, onComplete: () => { d1.destroy(); d2.destroy(); } });
      }
    });
    this._playFloatingBadge(x, y - 110 * S, "+1 LƯỢT TUNG!", "#ffdd44");
  },

  _playTarotStealFX(data) {
    const thiefPos = this._getPlayerPosByUid(data.user_id);
    if (!thiefPos) return;
    const S = this.minRatio || 1;
    const tex = this.textures.exists("coin") ? "coin" : null;
    const breakdown = data.breakdown || [];

    breakdown.forEach((b) => {
      const victimPos = this._getPlayerPosByUid(b.from_user_id);
      if (!victimPos) return;
      this._playFloatingBadge(victimPos.x, victimPos.y - 60 * S, `-${this._formatMoney(b.amount)}`, "#ff6666");
      for (let i = 0; i < 10; i++) {
        const c = tex
          ? this.add.image(victimPos.x, victimPos.y - 25 * S, tex).setScale(0.28 * S).setDepth(915)
          : this.add.circle(victimPos.x, victimPos.y - 25 * S, 8 * S, 0xffdd00, 1).setDepth(915);
        const midX = (victimPos.x + thiefPos.x) / 2 + (Math.random() - 0.5) * 60 * S;
        const midY = Math.min(victimPos.y, thiefPos.y) - (80 + Math.random() * 50) * S;
        this.tweens.add({
          targets: c, x: midX, y: midY, angle: 180, duration: 280, delay: i * 45, ease: 'Sine.easeOut',
          onComplete: () => {
            this.tweens.add({
              targets: c, x: thiefPos.x, y: thiefPos.y - 25 * S, angle: 360, duration: 320, ease: 'Sine.easeIn',
              onComplete: () => { try { c.destroy(); } catch {} }
            });
          }
        });
      }
    });
    if (data.total > 0) {
      this.time.delayedCall(550, () => {
        this._playFloatingBadge(thiefPos.x, thiefPos.y - 75 * S, `+${this._formatMoney(data.total)}`, "#ffdd44");
      });
    }
  },

  _playTarotSpeedAuraFX(uid) {
    const pos = this._getPlayerPosByUid(uid);
    if (!pos) return;
    const S = this.minRatio || 1;
    for (let i = 0; i < 3; i++) {
      const ring = this.add.ellipse(pos.x, pos.y + 4 * S, 44 * S, 18 * S, 0x00ffcc, 0)
        .setStrokeStyle(3.5 * S, 0x00ffcc, 0.9).setDepth(905);
      this.tweens.add({
        targets: ring, scaleX: 2.8, scaleY: 2.4, y: pos.y - 26 * S, alpha: 0,
        duration: 500, delay: i * 120, ease: 'Quad.easeOut',
        onComplete: () => ring.destroy()
      });
    }
    this._playFloatingBadge(pos.x, pos.y - 70 * S, "⚡ TĂNG TỐC!", "#00ffcc");
  },

  _playTarotShieldAuraFX(uid, color = 0x44ffcc, label = "🛡 KHIÊN THUẾ") {
    const pos = this._getPlayerPosByUid(uid);
    if (!pos) return;
    const S = this.minRatio || 1;
    const shield = this.add.circle(pos.x, pos.y - 24 * S, 42 * S, color, 0.22)
      .setStrokeStyle(4 * S, color, 0.95).setDepth(910);
    this.tweens.add({
      targets: shield, scaleX: 1.45, scaleY: 1.45, alpha: 0, duration: 1050, ease: 'Cubic.easeOut',
      onComplete: () => shield.destroy()
    });
    this._playFloatingBadge(pos.x, pos.y - 80 * S, label, "#88ffcc");
  },

  _playTarotDestroyCellFX(cellIdx) {
    const cell = this.boardPath?.[Number(cellIdx)];
    if (!cell) return;
    const S = this.minRatio || 1;
    const x = cell.x * this.scale.width;
    const y = cell.y * this.scale.height;

    if (this.textures.exists("fire_ball_01") && this.anims.exists("fx_fire_ball")) {
      const fb = this.add.sprite(x, y - 360 * S, "fire_ball_01")
        .setDepth(920).setScale(0.55 * S).setAngle(90).play("fx_fire_ball");
      this.tweens.add({
        targets: fb, y, duration: 480, ease: 'Cubic.easeIn',
        onComplete: () => {
          fb.destroy();
          this._createFireImpact(x, y);
          this.cameras.main.shake(240, 0.006);
          this._playFloatingBadge(x, y - 50 * S, "💥 GIẢI TỎA!", "#ff5533");
        }
      });
    } else {
      this._createFireImpact(x, y);
    }
  },

  _playTarotSwapFX(idxA, idxB) {
    const cellA = this.boardPath?.[Number(idxA)];
    const cellB = this.boardPath?.[Number(idxB)];
    if (!cellA || !cellB) return;
    const S = this.minRatio || 1;
    const ax = cellA.x * this.scale.width, ay = cellA.y * this.scale.height;
    const bx = cellB.x * this.scale.width, by = cellB.y * this.scale.height;

    [ { x: ax, y: ay, c: 0xaa66ff }, { x: bx, y: by, c: 0xffaa00 } ].forEach(p => {
      const portal = this.add.circle(p.x, p.y, 34 * S, p.c, 0.3)
        .setStrokeStyle(4 * S, p.c, 0.95).setDepth(905);
      this.tweens.add({ targets: portal, scaleX: 1.9, scaleY: 1.9, alpha: 0, duration: 850, onComplete: () => portal.destroy() });
    });

    const orbA = this.add.image(ax, ay, "orb_purple").setScale(0.32 * S).setDepth(915);
    const orbB = this.add.image(bx, by, "orb_orange").setScale(0.32 * S).setDepth(915);
    const midX = (ax + bx) / 2, midY = Math.min(ay, by) - 90 * S;

    this.tweens.add({
      targets: orbA, x: midX, y: midY, duration: 320, ease: 'Sine.easeOut',
      onComplete: () => this.tweens.add({
        targets: orbA, x: bx, y: by, duration: 340, ease: 'Sine.easeIn',
        onComplete: () => { orbA.destroy(); }
      })
    });
    this.tweens.add({
      targets: orbB, x: midX, y: midY - 30 * S, duration: 320, ease: 'Sine.easeOut',
      onComplete: () => this.tweens.add({
        targets: orbB, x: ax, y: ay, duration: 340, ease: 'Sine.easeIn',
        onComplete: () => {
          orbB.destroy();
          this._playFloatingBadge(ax, ay - 45 * S, "🔄 HOÁN ĐỔI!", "#dd99ff");
          this._playFloatingBadge(bx, by - 45 * S, "🔄 HOÁN ĐỔI!", "#ffdd77");
        }
      })
    });
  },

  _playTarotProtectCellFX(cellIdx, turns = 3) {
    const cell = this.boardPath?.[Number(cellIdx)];
    if (!cell) return;
    const S = this.minRatio || 1;
    const x = cell.x * this.scale.width;
    const y = cell.y * this.scale.height;

    const dome = this.add.circle(x, y, 42 * S, 0x33bbff, 0.35)
      .setStrokeStyle(4 * S, 0x88eeff, 1).setDepth(910);
    this.tweens.add({
      targets: dome, scaleX: 1.6, scaleY: 1.6, alpha: 0, duration: 950, ease: 'Cubic.easeOut',
      onComplete: () => dome.destroy()
    });
    this._playFloatingBadge(x, y - 55 * S, `🛡 BẢO VỆ ${turns} LƯỢT`, "#66ddff");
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
    const fallbackCell = this.boardPath?.[isTeacherEvent ? 18 : 9];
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
    this.time.addEvent({ delay:16, loop:true, callback: () => {
      g.clear();
      angle += (Math.PI*2)/(speed/16);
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
    this.time.addEvent({ delay:80, loop:true, callback: () => {
      const angle = Math.random()*Math.PI*2;
      const rx = (30+Math.random()*18)*S, ry = (18+Math.random()*10)*S;
      const fx = x+Math.cos(angle)*rx, fy = y-5*S+Math.sin(angle)*ry;
      const color = colors[Math.floor(Math.random()*colors.length)];
      this.spawnFlameParticle(fx, fy, S, color, fadeColor);
    }});
  },

  spawnFlameParticle(sourceX, sourceY, S, color, fadeColor=0x050816) {
    const size = (2.5+Math.random()*3.5)*S;
    const p = this.add.circle(sourceX+(Math.random()-0.5)*8*S, sourceY, size, color, 0.85)
      .setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    const angle = -Math.PI/2+(Math.random()-0.5)*1.2;
    const speed = (18+Math.random()*14)*S;
    this.tweens.add({
      targets:p, x:sourceX+Math.cos(angle)*speed, y:sourceY+Math.sin(angle)*speed,
      alpha:0, scaleX:0.05, scaleY:0.05,
      duration:900+Math.random()*600, ease:'Sine.easeOut',
      onUpdate: (tw) => { if(tw.progress>0.6) p.setFillStyle(fadeColor,1-tw.progress); },
      onComplete: () => p.destroy()
    });
  },

  _triggerCell28FireDestruction() {
      const sourceCell = this.boardPath[28];
      // Chọn 2-3 mục tiêu ngẫu nhiên (bỏ qua ô skill, không lấy cell 28)
      const candidates = this.boardPath.filter(c => c.type !== 'skill' && c.index !== 28);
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
    const { width, height } = this.scale;
    const S = this.minRatio;
    const D = 160;
    const x = targetCell.x * width;
    const y = targetCell.y * height - 38 * S;
    const ci = targetCell.index;
    const mult = Number(multiplier) || 1.2;

    if (!this._taxBadges) this._taxBadges = {};
    if (this._taxBadges[ci]) {
      this._taxBadges[ci].forEach(o => { try { o?.destroy(); } catch(e){} });
    }

    const label = `×${mult.toFixed(1)}`;

    // Chỉ text, không nền — màu cam đồng như ảnh tham khảo
    const txt = this.add.text(x, y, label, {
      fontFamily: "Signika",
      fontSize: Math.floor(26 * S) + "px",
      color: "#ed864fff",
      fontStyle: "bold",
      stroke: "#6c3414ff",
      strokeThickness: Math.floor(4 * S)
    }).setOrigin(0.5).setDepth(D + 1);

    // Pulse nhẹ
    this.tweens.add({
      targets: txt, alpha: { from: 1, to: 0.75 },
      duration: 1000, yoyo: true, repeat: -1, ease: "Sine.easeInOut"
    });

    this._taxBadges[ci] = [txt];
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
    const hurtKey = `${charName}_${skin}_hurt`;
    const idleKey = `${charName}_${skin}_idle`;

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

    // Lóe sáng xanh dương dịu toàn màn hình
    const flash = this.add.rectangle(width / 2, height / 2, width, height, 0x38bdf8, 1)
      .setDepth(D).setAlpha(0.24).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: flash, alpha: 0, duration: 420, ease: "Cubic.easeOut",
      onComplete: () => { try { flash.destroy(); } catch (e) {} }
    });

    // Chùm tia sét xanh cyan bung tỏa giống hiệu ứng chuyển cảnh
    const boltG = this.add.graphics().setDepth(D + 1).setBlendMode(Phaser.BlendModes.ADD);
    const drawBolts = () => {
      boltG.clear();
      for (let b = 0; b < 14; b++) {
        let bx = (width * 0.08) + Math.random() * (width * 0.84);
        let by = height * (0.48 + Math.random() * 0.45);
        boltG.lineStyle((2.5 + Math.random() * 2.5) * S, b % 2 === 0 ? 0x38bdf8 : 0xe0f2fe, 0.92);
        boltG.beginPath();
        boltG.moveTo(bx, by);
        const segs = 5;
        for (let s = 0; s < segs; s++) {
          bx += (Math.random() - 0.5) * 95 * S;
          by -= (28 + Math.random() * 48) * S;
          boltG.lineTo(bx, by);
        }
        boltG.strokePath();
      }
    };
    drawBolts();
    const ev = this.time.addEvent({ delay: 75, repeat: 4, callback: drawBolts });
    this.tweens.add({
      targets: boltG, alpha: 0, duration: 440, ease: "Sine.easeOut",
      onComplete: () => {
        try { ev?.destroy(); } catch (e) {}
        try { boltG.destroy(); } catch (e) {}
      }
    });
  },

  _playSpawnBeamAt(wx, wy, playSound = false) {
    const S = this.minRatio || 1;
    const D = 40;
    const beamH = wy + 40 * S;

    const beamG = this.add.graphics().setDepth(D).setBlendMode(Phaser.BlendModes.ADD);
    beamG.fillStyle(0xff4500, 0.28);
    beamG.fillRect(wx - 28 * S, 0, 56 * S, beamH);
    beamG.fillStyle(0xffaa33, 0.50);
    beamG.fillRect(wx - 15 * S, 0, 30 * S, beamH);
    beamG.fillStyle(0xffffff, 0.85);
    beamG.fillRect(wx - 5 * S, 0, 10 * S, beamH);

    // Điểm hội tụ sáng trên mặt ô START
    const footRing = this.add.ellipse(wx, wy + 2 * S, 54 * S, 24 * S, 0xffaa22, 0.35)
      .setStrokeStyle(3 * S, 0xfff3b0, 0.95).setDepth(D + 1).setBlendMode(Phaser.BlendModes.ADD);

    if (playSound) playBoardStartSound(this);

    this.tweens.add({
      targets: beamG,
      alpha: 0,
      duration: 460,
      delay: 140,
      ease: "Cubic.easeOut",
      onComplete: () => { try { beamG.destroy(); } catch (e) {} }
    });
    this.tweens.add({
      targets: footRing,
      scaleX: 2.1, scaleY: 2.1, alpha: 0,
      duration: 440,
      delay: 180,
      ease: "Quad.easeOut",
      onComplete: () => { try { footRing.destroy(); } catch (e) {} }
    });
  },

  _showFloatingMoney(x, y, text, color) {
    const S = this.minRatio || 1;
    const D = 300;

    const t = this.add.text(x, y, text, {
      fontFamily: "Signika",
      fontSize: Math.floor(28 * S) + "px",
      color,
      fontStyle: "bold",
      stroke: "#000000",
      strokeThickness: Math.floor(4 * S),
    }).setOrigin(0.5, 1).setDepth(D).setAlpha(0);

    // Scale up nhỏ rồi bay lên
    this.tweens.add({
      targets: t,
      alpha: { from: 0, to: 1 },
      scaleX: { from: 0.5, to: 1 },
      scaleY: { from: 0.5, to: 1 },
      duration: 200,
      ease: "Back.easeOut",
      onComplete: () => {
        this.tweens.add({
          targets: t,
          y: y - 80 * S,
          alpha: 0,
          duration: 900,
          ease: "Sine.easeIn",
          onComplete: () => { try { t.destroy(); } catch(e){} }
        });
      }
    });
  }

  /**
   * Bubble thông báo nhận tiền trên đầu owner (giống "Đổ xúc xắc" nhưng màu xanh)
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
    const pad = { x: 18 * S, y: 10 * S };
    const bR = 8 * S;
    const TIP_W = 9 * S, TIP_H = 9 * S;

    const t = push(this.add.text(0, 0, `💰 ${amountText}`, {
      fontFamily: "Signika",
      fontSize: fontSize + "px",
      color: "#004400",
      fontStyle: "bold",
    }).setOrigin(0.5, 0.5).setDepth(D + 2).setAlpha(0));

    const bW = t.width + pad.x * 2;
    const bH = t.height + pad.y * 2;
    const bX = sx - bW / 2;
    const bY = sy - bH - TIP_H;

    const g = push(this.add.graphics().setDepth(D + 1).setAlpha(0));

    // Nền xanh lá nhạt
    g.fillStyle(0xaaffcc, 0.95);
    g.fillRoundedRect(bX, bY, bW, bH, bR);
    // Viền xanh đậm
    g.lineStyle(2 * S, 0x00aa44, 1);
    g.strokeRoundedRect(bX, bY, bW, bH, bR);
    // Tam giác chỉ xuống
    const tipX = sx;
    const tipBaseY = bY + bH;
    g.fillStyle(0xaaffcc, 0.95);
    g.fillTriangle(tipX - TIP_W, tipBaseY, tipX + TIP_W, tipBaseY, tipX, tipBaseY + TIP_H);

    t.setPosition(bX + bW / 2, bY + bH / 2);

    // Fade in → hiện 1.5s → fade out
    this.tweens.add({
      targets: [g, t], alpha: 1, duration: 180, ease: "Back.easeOut",
      onComplete: () => {
        this.time.delayedCall(1500, () => {
          this.tweens.add({
            targets: [g, t], alpha: 0, duration: 300,
            onComplete: () => objs.forEach(o => { try { o?.destroy(); } catch(e){} })
          });
        });
      }
    });
  }

  /**
   * Hiệu ứng coin bay từ vị trí payer → panel của owner
   * Dùng ảnh coinm.png, kích thước + độ mờ random, bay theo bezier mượt mà
   */,

  _playCoinsFlying(fromX, fromY, toX, toY) {
    const S = this.minRatio || 1;
    const D = 295;
    const COIN_COUNT = 8;

    for (let i = 0; i < COIN_COUNT; i++) {
      this.time.delayedCall(i * 55, () => {
        // Kích thước random 18-38px, độ mờ random 0.55-1.0
        const size   = (Phaser.Math.Between(18, 31)) * S;
        const alpha0 = Phaser.Math.FloatBetween(0.55, 1.0);

        const coin = this.add.image(0, 0, "coinm")
          .setDisplaySize(size, size)
          .setDepth(D)
          .setAlpha(0);

        // Vị trí xuất phát: tán xạ nhẹ quanh payer
        const startX = fromX + Phaser.Math.Between(-24, 24) * S;
        const startY = fromY + Phaser.Math.Between(-24, 8)  * S;
        coin.setPosition(startX, startY);

        // Điểm kiểm soát bezier: vòng cung lên cao ngẫu nhiên
        const ctrlX = (startX + toX) / 2 + Phaser.Math.Between(-80, 80) * S;
        const ctrlY = Math.min(startY, toY) - Phaser.Math.Between(70, 140) * S;

        // Tổng thời gian bay: 600-850ms (mỗi coin lệch nhau)
        const duration = Phaser.Math.Between(600, 850);
        const steps    = Math.ceil(duration / 16);
        let   step     = 0;

        // Fade in nhanh
        this.tweens.add({ targets: coin, alpha: alpha0, duration: 120 });

        const timer = this.time.addEvent({
          delay: 16,
          repeat: steps,
          callback: () => {
            step++;
            const t = Math.min(step / steps, 1);

            // Ease: easeInOut cubic
            const e = t < 0.5
              ? 4 * t * t * t
              : 1 - Math.pow(-2 * t + 2, 3) / 2;

            // Quadratic bezier
            const bx = (1-e)*(1-e)*startX + 2*(1-e)*e*ctrlX + e*e*toX;
            const by = (1-e)*(1-e)*startY + 2*(1-e)*e*ctrlY + e*e*toY;

            coin.setPosition(bx, by);

            // Xoay nhẹ theo chiều bay
            coin.setAngle(coin.angle + 4);

            // Scale + fade out ở 70% cuối
            if (t > 0.7) {
              const fade = 1 - (t - 0.7) / 0.3;
              coin.setAlpha(alpha0 * fade);
              const sc = 0.5 + fade * 0.5;
              coin.setScale(sc);
            }

            if (t >= 1) {
              // Flash nhỏ tại đích
              const flash = this.add.graphics().setDepth(D + 1);
              flash.fillStyle(0xffee44, 0.7);
              flash.fillCircle(toX, toY, size * 0.8);
              this.tweens.add({
                targets: flash,
                alpha: 0, scaleX: 2.2, scaleY: 2.2,
                duration: 220, ease: "Sine.easeOut",
                onComplete: () => { try { flash.destroy(); } catch(e){} }
              });
              try { coin.destroy(); } catch(e){}
            }
          }
        });
      });
    }
  }
};
