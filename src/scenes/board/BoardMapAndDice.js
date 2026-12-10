// =============================================================================
// src/scenes/board/BoardMapAndDice.js — Extracted BoardScene Controller Module
// =============================================================================
import { getTarotLevel, tarotImagePath, prepareLevelTexture, markLevelTexture, tarotLevelKey, ensureTarotLevelTexture } from "../../utils/tarotLevel.js";
import {
  playBoardBuySound, playBoardErrSound, playBoardHunterSound,
  playBoardIncreaseSound, playBoardTeacherSound, playBoardSkillSound,
  playBoardBGM, playBoardAnswerSound, playBoardCoinSound, playBoardDiceSound,
  playBoardStartSound, startFootstepSound, stopFootstepSound,
  setupClickSound,
  isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled
} from "../../utils/clickSound.js";

export const BoardMapAndDiceMethods = {
  _myUserId() {
    try {
      return JSON.parse(localStorage.getItem("playerData"))?.user?.id ?? null;
    } catch { return null; }
  },

  _onPowerDiceRollRequested() {
    this._stopTurnRollTimer(true);
    if (this.gameRoomId && this.gamePlayers.length > 0) {
      // Phát âm thanh xúc xắc ngay khi tung — trước khi server trả về
      playBoardDiceSound(this);
      // Online: emit lên server — server sẽ trả game:dice_result
      this.socket.emit("game:roll", { room_id: this.gameRoomId });
      this.infoText.setText("🎲 Đang tung...").setColor("#ffffff");
    } else {
      // Offline fallback: tự tính kết quả 2 xúc xắc rồi phát event giả
      const dice1 = Phaser.Math.Between(1, 6);
      const dice2 = Phaser.Math.Between(1, 6);
      const dice  = dice1 + dice2;
      // Gọi thẳng handler với dữ liệu giả
      this.socket.emit("game:roll_offline_fake"); // no-op nếu không có server
      // Chờ một tick rồi xử lý như thể nhận từ server
      this.time.delayedCall(50, () => {
        const fakeData = {
          socket_id: this.socket.id,
          user_id:   this._myUserId(),
          dice,
          dice1,
          dice2,
          name:      this.playerName
        };
        // Trigger handler thủ công
        this._handleDiceResult(fakeData);
      });
    }
  },

  _handleDiceResult(data) {
    const myUid = this._myUserId();
    const isMe  = (data.socket_id === this.socket.id)
               || (data.user_id   === myUid && this.isMyTurn);

    if (isMe) {
      this.canRoll = false;
      const diceText = (data.dice1 && data.dice2)
        ? `${data.dice1} + ${data.dice2} = ${data.dice}`
        : `${data.dice}`;
      this.infoText.setText(`🎲 Bạn tung được ${diceText}!`);
      this.infoText.setColor("#ffdd00");

      if (this.powerDice?.rolling) {
        this.powerDice.playResultAnimation(data, () => {
          this._onDiceHandoff(data);
        });
      } else {
        this._onDiceHandoff(data);
      }
    }
  },

  _onDiceHandoff(diceResult) {
    const total = (typeof diceResult === "object" && diceResult !== null)
      ? Number(diceResult.dice || ((diceResult.dice1 || 1) + (diceResult.dice2 || 1)))
      : Number(diceResult || 2);

    // Ẩn hẳn xúc xắc 2D trắng cũ — chỉ dùng hệ thống xúc xắc 3D Hồng Ngọc mới
    if (this.diceSprite)  this.diceSprite.setVisible(false);
    if (this.diceShadow)  this.diceShadow.setVisible(false);
    if (this.diceSprite2) this.diceSprite2.setVisible(false);
    if (this.diceShadow2) this.diceShadow2.setVisible(false);

    // Di chuyển nhân vật ngay sau khi xúc xắc 3D dừng xong
    const target = (this.currentIndex + total) % this.boardPath.length;
    this.showTargetArrow(target);
    this._movePlayerSteps(total, () => {
      if (this.gameRoomId && this.gamePlayers.length > 0) {
        this.socket.emit("game:move_done", {
          room_id:    this.gameRoomId,
          cell_index: this.currentIndex
        });
      } else {
        this.canRoll = true;
        this._updateTurnInfo();
      }
    });
  },

  _showDiceSpriteResult(result, onDone) {
    const { width, height } = this.scale;
    const cx = width * 0.508, cy = height * 0.414;
    const gapX = 48 * this.minRatio;
    const gapY = 16 * this.minRatio;

    let d1, d2;
    if (typeof result === "object" && result !== null) {
      d1 = Number(result.dice1) || 1;
      d2 = Number(result.dice2) || 1;
    } else {
      const total = Math.max(2, Math.min(12, Number(result) || 2));
      d1 = Math.min(6, Math.max(1, Math.floor(total / 2)));
      d2 = Math.min(6, Math.max(1, total - d1));
    }

    this.diceSprite.setPosition(cx - gapX, cy - gapY);
    this.diceShadow.setPosition(cx - gapX - 8 * this.minRatio, cy - gapY + 30 * this.minRatio);
    this.diceSprite.setTexture(`dice_${d1}`).setAlpha(0).setAngle(-18).setScale(0.32 * this.minRatio);
    this.diceSprite.setVisible(true);
    this.diceShadow.setVisible(true);

    if (this.diceSprite2 && this.diceShadow2) {
      this.diceSprite2.setPosition(cx + gapX, cy + gapY);
      this.diceShadow2.setPosition(cx + gapX - 8 * this.minRatio, cy + gapY + 30 * this.minRatio);
      this.diceSprite2.setTexture(`dice_${d2}`).setAlpha(0).setAngle(20).setScale(0.32 * this.minRatio);
      this.diceSprite2.setVisible(true);
      this.diceShadow2.setVisible(true);
    }

    this.tweens.add({
      targets: this.diceSprite,
      alpha: 1, angle: -8, scaleX: 0.54 * this.minRatio, scaleY: 0.54 * this.minRatio,
      duration: 260, ease: 'Back.easeOut',
      onComplete: () => {
        if (!this.diceSprite2) {
          this.time.delayedCall(600, () => { if (onDone) onDone(); });
        }
      }
    });

    if (this.diceSprite2) {
      this.tweens.add({
        targets: this.diceSprite2,
        alpha: 1, angle: 9, scaleX: 0.54 * this.minRatio, scaleY: 0.54 * this.minRatio,
        duration: 260, delay: 75, ease: 'Back.easeOut',
        onComplete: () => {
          this.time.delayedCall(560, () => {
            if (onDone) onDone();
          });
        }
      });
    }
  },

  _applyTurnState() {
    if (this._isIntroRunning) {
      this.powerDice?.hide();
      this.tarotBtn?.hide();
      this._stopTurnRollTimer();
      return;
    }
    if (!this.mustAnswerNext && this.currentTurnUserId) {
      if (!this._turnRollTimerState || Number(this._turnRollTimerState.userId) !== Number(this.currentTurnUserId)) {
        this._startTurnRollTimer(this.currentTurnUserId, 15000);
      }
    } else if (this.mustAnswerNext) {
      this._stopTurnRollTimer();
    }
    if (!this.isMyTurn || this.mustAnswerNext) {
      this.powerDice?.hide();
      this.tarotBtn?.hide();
      return;
    }
    this.powerDice?.showForMyTurn();
    this.tarotBtn?.show();
  },

  createBloodyAnimation() {
    const mCfg = this._npcConfig?.monster;
    if (mCfg?.is_custom && Array.isArray(mCfg.idle_frames) && mCfg.idle_frames.length > 0) {
      const ver = mCfg.version || 0;
      const idleFrames = mCfg.idle_frames
        .map((_, i) => ({ key: `Fantasy_Monster_custom_${ver}_idle_${String(i).padStart(3, "0")}` }))
        .filter(f => this.textures.exists(f.key));
      if (idleFrames.length > 0) {
        if (this.anims.exists("Bloody_Alchemist_1_idle")) this.anims.remove("Bloody_Alchemist_1_idle");
        this.anims.create({ key: "Bloody_Alchemist_1_idle", frames: idleFrames, frameRate: Number(mCfg.fps) || 12, repeat: -1 });
      }
    } else if (!this.anims.exists("Bloody_Alchemist_1_idle")) {
      const idleFrames = [];
      for (let i = 0; i < 16; i++)
        idleFrames.push({ key: `Fantasy_Monster_1_idle_${String(i).padStart(3,"0")}` });
      this.anims.create({ key:"Bloody_Alchemist_1_idle", frames:idleFrames, frameRate:12, repeat:-1 });
    }

    const tCfg = this._npcConfig?.teacher;
    if (tCfg?.is_custom && Array.isArray(tCfg.idle_frames) && tCfg.idle_frames.length > 0) {
      const ver = tCfg.version || 0;
      const teacherFrames = tCfg.idle_frames
        .map((_, i) => ({ key: `Fantasy_Teacher_custom_${ver}_idle_${String(i).padStart(3, "0")}` }))
        .filter(f => this.textures.exists(f.key));
      if (teacherFrames.length > 0) {
        if (this.anims.exists("Fantasy_Teacher_idle")) this.anims.remove("Fantasy_Teacher_idle");
        this.anims.create({ key: "Fantasy_Teacher_idle", frames: teacherFrames, frameRate: Number(tCfg.fps) || 12, repeat: -1 });
      }
    } else if (!this.anims.exists("Fantasy_Teacher_idle")) {
      const teacherFrames = [];
      for (let i = 0; i < 18; i++)
        teacherFrames.push({ key: `Fantasy_Teacher_idle_${String(i).padStart(3,"0")}` });
      this.anims.create({ key:"Fantasy_Teacher_idle", frames:teacherFrames, frameRate:12, repeat:-1 });
    }

    const trCfg = this._npcConfig?.treasure;
    if (trCfg?.is_custom && Array.isArray(trCfg.idle_frames) && trCfg.idle_frames.length > 1) {
      const ver = trCfg.version || 0;
      const trFrames = trCfg.idle_frames
        .map((_, i) => ({ key: `Fantasy_Treasure_custom_${ver}_idle_${String(i).padStart(3, "0")}` }))
        .filter(f => this.textures.exists(f.key));
      if (trFrames.length > 1) {
        if (this.anims.exists("Fantasy_Treasure_custom_idle")) this.anims.remove("Fantasy_Treasure_custom_idle");
        this.anims.create({ key: "Fantasy_Treasure_custom_idle", frames: trFrames, frameRate: Number(trCfg.fps) || 10, repeat: -1 });
      }
    }
  },

  createAllAnimations() {
    this.characters.forEach(character => {
      for (let skin = 1; skin <= 3; skin++) {
        const idleKey = `${character}_${skin}_idle`;
        if (!this.anims.exists(idleKey)) {
          const idleFrames = [];
          for (let i = 0; i < 18; i++)
            idleFrames.push({ key: `${character}_${skin}_idle_${String(i).padStart(3,"0")}` });
          this.anims.create({ key: idleKey, frames: idleFrames, frameRate:12, repeat:-1 });
        }

        const runKey = `${character}_${skin}_run_throw`;
        if (!this.anims.exists(runKey)) {
          const runFrames = [];
          for (let i = 0; i < 12; i++)
            runFrames.push({ key: `${character}_${skin}_run_throw_${i}` });
          this.anims.create({ key: runKey, frames: runFrames, frameRate:18, repeat:-1 });
        }

        const hurtKey = `${character}_${skin}_hurt`;
        if (!this.anims.exists(hurtKey)) {
          const hurtFrames = [];
          for (let i = 0; i < 12; i++)
            hurtFrames.push({ key: `${character}_${skin}_hurt_${String(i).padStart(3,"0")}` });
          this.anims.create({ key: hurtKey, frames: hurtFrames, frameRate:18, repeat:0 });
        }
      }
    });

    // Fire arrow animation for skill cell 28
    if (!this.anims.exists("fire_arrow")) {
      const fireArrowFrames = [];
      for (let i = 1; i <= 8; i++) {
        const frame = String(i).padStart(2, "0");
        fireArrowFrames.push({ key: `fire_arrow_${frame}` });
      }
      this.anims.create({ key: "fire_arrow", frames: fireArrowFrames, frameRate:24, repeat: -1 });
    }

    // Water Ball animation for tax boost
    if (!this.anims.exists("water_ball")) {
      const waterBallFrames = [];
      for (let i = 1; i <= 12; i++) waterBallFrames.push({ key: `water_ball_${String(i).padStart(2,"0")}` });
      this.anims.create({ key: "water_ball", frames: waterBallFrames, frameRate: 20, repeat: -1 });
    }

    // Hunter greeting animation for cell 28 event (hỗ trợ custom attack frames từ Admin)
    const mCfg = this._npcConfig?.monster;
    if (mCfg?.is_custom && Array.isArray(mCfg.idle_frames) && mCfg.idle_frames.length > 0) {
      const ver = mCfg.version || 0;
      const atkList = (Array.isArray(mCfg.attack_frames) && mCfg.attack_frames.length > 0)
        ? mCfg.attack_frames
        : mCfg.idle_frames;
      const customGreet = atkList
        .map((_, i) => ({ key: `Hunter_Greeting_custom_${ver}_${String(i).padStart(3, "0")}` }))
        .filter(f => this.textures.exists(f.key));
      if (customGreet.length > 0) {
        if (this.anims.exists("Hunter_Greeting")) this.anims.remove("Hunter_Greeting");
        if (this.anims.exists("Hunter_Greeting_2")) this.anims.remove("Hunter_Greeting_2");
        const fps = Number(mCfg.fps) || 12;
        this.anims.create({ key: "Hunter_Greeting", frames: customGreet, frameRate: fps, repeat: 0 });
        this.anims.create({ key: "Hunter_Greeting_2", frames: customGreet, frameRate: fps, repeat: 0 });
      }
    } else if (!this.anims.exists("Hunter_Greeting")) {
      const greetingFrames = [];
      for (let i = 0; i < 10; i++) {
        greetingFrames.push({ key: `Hunter_Greeting_${String(i).padStart(3,"0")}` });
      }
      this.anims.create({ key: "Hunter_Greeting", frames: greetingFrames, frameRate:12, repeat:0 });
      this.anims.create({ key: "Hunter_Greeting_2", frames: greetingFrames, frameRate:12, repeat:0 });
    }
  },

updatePlayerTarotSlotsByUserId(userId, tarotIds = []) {
  if (!userId) return;

  const panel = this.playerPanels?.find(p => Number(p.userId) === Number(userId));
  if (!panel || !panel.tarotSlots) return;

  const ids = this._normalizeTarotIds(tarotIds);

  panel.tarotSlots.forEach((slot, index) => {
    const tarotId = Number(ids[index] || 0);
    const cardInfo = (this.tarotCardsByUserId?.[userId] || [])
      .find(c => Number(c.id ?? c.tarot_id) === tarotId);
    const tarotLv = Number(cardInfo?.level) >= 2 ? 2 : 1;
    const texKey = tarotLevelKey(tarotId, tarotLv, true);

    // luôn reset trước
    slot.tarotId = tarotId || null;

    if (tarotId && !this.textures.exists(texKey)) {
      // Load đúng cấp của người chơi này rồi vẽ lại
      ensureTarotLevelTexture(this, tarotId, tarotLv, true, (k) => {
        if (k && slot.tarotId === tarotId) this.updatePlayerTarotSlotsByUserId(userId, ids);
      });
    }

    if (tarotId && this.textures.exists(texKey)) {
      slot.icon.setTexture(texKey);
      slot.icon.setOrigin(0.5);
      slot.icon.setPosition(slot.x + slot.w / 2, slot.y + slot.h / 2);
      // Giữ đúng tỷ lệ ảnh, scale vừa khít slot
      const src = this.textures.get(texKey).getSourceImage();
      const scale = Math.min(slot.w / src.width, slot.h / src.height);
      slot.icon.setScale(scale);
      slot.icon.setAlpha(1);
      slot.icon.setVisible(true);
    } else {
      // clear slot cũ để khỏi giữ ảnh thẻ đã bỏ trang bị
      if (this.textures.exists("tarot_slot_empty")) {
        slot.icon.setTexture("tarot_slot_empty");
        slot.icon.setDisplaySize(slot.w, slot.h);
        slot.icon.setVisible(true);
      } else {
        slot.icon.setVisible(false);
      }
      slot.icon?.clearTint();
      slot.icon?.setAlpha(0.96);
      slot.cooldownText?.setVisible(false);
    }
  });
},

  updatePlayerTarotCooldownsByUserId(userId, cooldowns = []) {
    if (!userId) return;

    const panel = this.playerPanels?.find(p => p.userId === userId);
    if (!panel || !panel.tarotSlots) return;

    panel.tarotSlots.forEach((slot, index) => {
      const turnsLeft = Number(cooldowns[index] ?? 0);

      if (turnsLeft > 0) {
        slot.icon?.setTint(0x64748b);
        slot.icon?.setAlpha(0.55);
        slot.cooldownText?.setVisible(true);
        slot.cooldownText?.setText(String(turnsLeft));
        slot.text?.setVisible(false); // ẩn số thứ tự slot khi đang cooldown
      } else {
        slot.icon?.clearTint();
        slot.icon?.setAlpha(0.96);
        slot.cooldownText?.setVisible(false);
        slot.text?.setVisible(true); // hiện lại số thứ tự slot
      }
    });
  },

  createLandTiles(minRatio) {
    const { width, height } = this.scale;
    const FIXED_RX = 28*minRatio, FIXED_RY = 16*minRatio;
    this.boardPath.forEach(cell => {
      const cx = cell.x*width, cy = cell.y*height;
      const g = this.add.graphics().setDepth(1);
      if (cell.type==='skill') { cell.overlay=g; return; }
      g.lineStyle(1.2, 0xffffff, 0.15);
      g.strokeEllipse(cx, cy, FIXED_RX*2, FIXED_RY*2);
      cell.overlay = g; cell.rx = FIXED_RX; cell.ry = FIXED_RY;
    });
  },

  paintCellGlow(cell, hexColor, alpha=0.5) {
    if (!cell.overlay||cell.type==='skill') return;
    const { width, height } = this.scale;
    const minRatio = Math.min(width/this.originalWidth, height/this.originalHeight);
    const cx=cell.x*width, cy=cell.y*height;
    const rx=cell.rx||28*minRatio, ry=cell.ry||16*minRatio;
    cell.overlay.clear();
    const LAYERS=10;
    for (let i=LAYERS; i>=1; i--) {
      const expand=1+(i/LAYERS)*0.7, t=1-(i/LAYERS);
      cell.overlay.fillStyle(hexColor, Math.max(alpha*(t*t)*0.35, 0.005));
      cell.overlay.fillEllipse(cx, cy, rx*2*expand, ry*2*expand);
    }
    cell.overlay.fillStyle(hexColor, alpha*0.25);
    cell.overlay.fillEllipse(cx, cy, rx*0.8, ry*0.8);
    cell.overlay.lineStyle(1, hexColor, 0.15);
    cell.overlay.strokeEllipse(cx, cy, rx*2, ry*2);
  },

  paintCellGlowAnimated(cell, hexColor, level = null) {
    if (cell.type==='skill') return;
    const lv = Math.max(1, Math.min(2, Number(level ?? this.cellStates?.[cell.index]?.level ?? 1)));
    if (cell.glowTimer) { cell.glowTimer.destroy(); cell.glowTimer=null; }
    if (cell.orb) { cell.orb.destroy(); cell.orb=null; }
    if (cell.orbShadow) { cell.orbShadow.destroy(); cell.orbShadow=null; }
    if (cell.orbHalo) { cell.orbHalo.destroy(); cell.orbHalo=null; }
    if (cell.levelBadge) { cell.levelBadge.destroy(); cell.levelBadge=null; }
    if (cell.orbTween) { cell.orbTween.stop(); cell.orbTween=null; }
    if (cell.orbHaloTween) { cell.orbHaloTween.stop(); cell.orbHaloTween=null; }

    const baseAlpha = lv >= 2 ? 0.60 : 0.5;
    this.paintCellGlow(cell, hexColor, baseAlpha);
    let tick=0; cell.glowColor=hexColor; cell.level=lv;
    cell.glowTimer = this.time.addEvent({ delay:16, loop:true, callback: () => {
      tick+=0.03;
      this.paintCellGlow(cell, hexColor, baseAlpha+Math.sin(tick)*0.08);
    }});
    this.spawnCellOrb(cell, hexColor, lv);
  },

  spawnCellOrb(cell, hexColor, level = 1) {
    const lv = Math.max(1, Math.min(2, Number(level || 1)));
    const { width, height } = this.scale;
    const minRatio = Math.min(width/this.originalWidth, height/this.originalHeight);
    const cx=cell.x*width, cy=cell.y*height;
    const orbKey=this.getOrbKeyForColor(hexColor, lv);
    const texImg = this.textures.exists(orbKey) ? this.textures.get(orbKey).getSourceImage() : null;
    const srcW = texImg?.width || 80;
    const targetDisplayW = (lv >= 2 ? 102 : 52) * minRatio;
    const TARGET_SCALE = targetDisplayW / srcW;
    const orbY = cy - (lv >= 2 ? 25 : 18) * minRatio;

    const orbShadow = this.add.ellipse(cx, cy+4*minRatio, (lv>=2?50:35)*minRatio, (lv>=2?10:8)*minRatio, hexColor, 0.01)
      .setDepth(2).setAlpha(0);
    cell.orbShadow=orbShadow;

    const orb = this.add.image(cx, orbY, orbKey).setScale(0).setDepth(3).setAlpha(0);
    cell.orb=orb;

    this.tweens.add({ targets:[orb, orbShadow], alpha:{value:0.96,ease:'Power2'}, duration:450, ease:'Back.easeOut' });
    this.tweens.add({ targets:orb, scaleX:TARGET_SCALE, scaleY:TARGET_SCALE, duration:500, ease:'Back.easeOut',
      onComplete: () => {
        if (!orb.active) return;
        cell.orbTween = this.tweens.add({ targets:orb, y:orbY - 6*minRatio, duration:1400, yoyo:true, repeat:-1, ease:'Sine.easeInOut' });
        this.tweens.add({ targets:orbShadow, scaleX:0.7, scaleY:0.7, alpha:0.12, duration:1100, yoyo:true, repeat:-1, ease:'Sine.easeInOut' });
      }
    });
  },

  clearCell(cell) {
    if (cell.glowTimer) { cell.glowTimer.destroy(); cell.glowTimer=null; }
    if (cell.orbHaloTween) { cell.orbHaloTween.stop(); cell.orbHaloTween=null; }
    if (cell.comboBadge) { cell.comboBadge.destroy(); cell.comboBadge=null; }
    const toFade = [cell.orb, cell.orbShadow, cell.orbHalo, cell.levelBadge].filter(Boolean);
    if (toFade.length) {
      this.tweens.add({ targets: toFade, alpha:0, scaleX:0, scaleY:0, duration:250, ease:'Power2',
        onComplete: () => {
          cell.orb?.destroy(); cell.orb=null;
          cell.orbShadow?.destroy(); cell.orbShadow=null;
          cell.orbHalo?.destroy(); cell.orbHalo=null;
          cell.levelBadge?.destroy(); cell.levelBadge=null;
        }
      });
    }
    if (cell.orbTween) { cell.orbTween.stop(); cell.orbTween=null; }
    if (!cell.overlay||cell.type==='skill') return;
    const { width, height } = this.scale;
    const minRatio=Math.min(width/this.originalWidth,height/this.originalHeight);
    const cx=cell.x*width, cy=cell.y*height;
    const rx=cell.rx||28*minRatio, ry=cell.ry||16*minRatio;
    cell.overlay.clear();
    cell.overlay.lineStyle(1.2, 0xffffff, 0.05);
    cell.overlay.strokeEllipse(cx, cy, rx*2, ry*2);
  },

  getOrbKeyForColor(hexColor, level = 1) {
    const suffix = Number(level) >= 2 ? "2" : "";
    const base = { 0xff7700:"orb_orange", 0xff2233:"orb_red", 0x2266ff:"orb_blue", 0x9933ff:"orb_purple" }[hexColor]||"orb_blue";
    const key = base + suffix;
    return this.textures.exists(key) ? key : base;
  },

  _playCellLevelUpFX(cell, hexColor, newLevel = 2) {
    if (!cell) return;
    const { width, height } = this.scale;
    const S = Math.min(width / this.originalWidth, height / this.originalHeight);
    const cx = cell.x * width, cy = cell.y * height;
    const ringColor = newLevel >= 2 ? 0xffd700 : hexColor;

    const ring = this.add.circle(cx, cy - 12 * S, 24 * S, ringColor, 0.35)
      .setStrokeStyle(3.5 * S, 0xffffff, 0.95).setDepth(35);
    this.tweens.add({
      targets: ring, scaleX: 2.3, scaleY: 2.3, alpha: 0, duration: 700, ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy()
    });

    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10;
      const dot = this.add.circle(cx, cy - 16 * S, 3.5 * S, newLevel >= 2 ? 0xffe44d : hexColor, 1)
        .setDepth(36).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: dot,
        x: cx + Math.cos(ang) * 42 * S,
        y: (cy - 22 * S) + Math.sin(ang) * 28 * S - 18 * S,
        alpha: 0, scaleX: 0.2, scaleY: 0.2,
        duration: 600, ease: 'Sine.easeOut',
        onComplete: () => dot.destroy()
      });
    }

    const label = newLevel >= 2 ? "🪽 LÊN CẤP 2!" : "✨ CHIẾM LĨNH!";
    this._playFloatingBadge?.(cx, cy - 52 * S, label, newLevel >= 2 ? "#ffe066" : "#7dd3fc");
  },

  _refreshAllCellComboBadges() {
    if (!this.boardPath || !this.cellStates) return;
    const { width, height } = this.scale;
    const S = Math.min(width / this.originalWidth, height / this.originalHeight);
    const total = this.boardPath.length;

    // Xóa comboBadge cũ trước
    this.boardPath.forEach(cell => {
      if (cell?.comboBadge) { cell.comboBadge.destroy(); cell.comboBadge = null; }
    });

    Object.entries(this.cellStates).forEach(([idxStr, cs]) => {
      const idx = Number(idxStr);
      const cell = this.boardPath[idx];
      if (!cell || cell.type === 'skill' || !cs?.owner_user_id) return;
      const uid = Number(cs.owner_user_id);

      let left = 0;
      for (let step = 1; step < total; step++) {
        const ni = (idx - step + total) % total;
        const nc = this.boardPath[ni];
        if (!nc || nc.type === 'skill') break;
        const ncs = this.cellStates[ni];
        if (!ncs || Number(ncs.owner_user_id) !== uid) break;
        left++;
      }
      let right = 0;
      for (let step = 1; step < total; step++) {
        const ni = (idx + step) % total;
        const nc = this.boardPath[ni];
        if (!nc || nc.type === 'skill') break;
        const ncs = this.cellStates[ni];
        if (!ncs || Number(ncs.owner_user_id) !== uid) break;
        right++;
      }

      const chainLen = 1 + left + right;
      if (chainLen >= 2) {
        const cx = cell.x * width, cy = cell.y * height;
        const txt = chainLen >= 3 ? "🔗+35%" : "🔗+20%";
        cell.comboBadge = this.add.text(cx, cy - 42 * S, txt, {
          fontFamily: "Signika",
          fontSize: Math.max(8, Math.floor(9.5 * S)) + "px",
          color: chainLen >= 3 ? "#fde047" : "#86efac",
          fontStyle: "bold",
          backgroundColor: "#00000099",
          padding: { left: 3, right: 3, top: 1, bottom: 1 },
          stroke: "#000000",
          strokeThickness: 2,
        }).setOrigin(0.5).setDepth(4.8);
      }
    });
  },

  debugAllCells(minRatio) {
    const FOUR_COLORS=[0x9933ff,0x2266ff,0xff2233,0xff7700];
    this.boardPath.forEach(cell => {
      if (cell.type==='skill') return;
      this.paintCellGlowAnimated(cell, FOUR_COLORS[cell.index%4]);
    });
  },

  createDiceAnimations() {
    if (this.anims.exists("dice_blur_spin")) return;
    const blurFrames = [];
    for (let i=1;i<=6;i++) blurFrames.push({key:`dice_blur_${i}`});
    this.anims.create({ key:"dice_blur_spin", frames:blurFrames, frameRate:18, repeat:-1 });
  },

  createDiceSprite(minRatio) {
    const { width, height } = this.scale;
    const cx=0.508*width, cy=0.414*height;
    const gapX = 48 * minRatio;
    const gapY = 16 * minRatio;

    this.diceShadow = this.add.ellipse(cx-gapX-8*minRatio, cy-gapY+30*minRatio, 56*minRatio, 26*minRatio, 0x000000, 0.42)
      .setOrigin(0.5).setDepth(29).setVisible(false);

    this.diceSprite = this.add.sprite(cx-gapX, cy-gapY, "dice_1")
      .setDepth(30).setScale(0.54*minRatio).setVisible(false);

    this.diceShadow2 = this.add.ellipse(cx+gapX-8*minRatio, cy+gapY+30*minRatio, 56*minRatio, 26*minRatio, 0x000000, 0.42)
      .setOrigin(0.5).setDepth(29).setVisible(false);

    this.diceSprite2 = this.add.sprite(cx+gapX, cy+gapY, "dice_1")
      .setDepth(30).setScale(0.54*minRatio).setVisible(false);

    this.diceTween = null;
    // Gentle idle float — hữu ích khi diceSprite hiện trong scene
    this.tweens.add({ targets:[this.diceSprite, this.diceSprite2], y:"-=10", duration:1000, yoyo:true, repeat:-1, ease:"Sine.easeInOut" });
  },

  startDiceRollAnimation(result, onResultReady) {
    const { width, height } = this.scale;
    const cx=width/2, cy=height*0.4;
    this.diceSprite.setPosition(cx,cy);
    this.diceShadow.setPosition(cx,cy+30);
    this.diceSprite.setTexture("dice_blur_1").setVisible(true).setAlpha(1).setAngle(0);
    this.diceShadow.setVisible(true);
    this.diceSprite.play("dice_blur_spin");
    if (this.diceTween) this.diceTween.stop();
    this.diceTween = this.tweens.add({ targets:this.diceSprite, angle:360, duration:250, repeat:4, ease:"Cubic.easeOut" });
    this.time.delayedCall(1000, () => {
      this.diceSprite.anims.stop();
      if (this.diceTween) this.diceTween.stop();
      this.diceSprite.setAngle(0).setTexture(`dice_${result}`);
      this.time.delayedCall(1000, () => { if (onResultReady) onResultReady(); });
    });
  },

  addOtherPlayer(playerData) {
    if (!playerData || playerData.id === this.socket.id) return;
    const myUid = this._myUserId();
    if (playerData.user_id && myUid && Number(playerData.user_id) === Number(myUid)) return;

    // Xóa sprite cũ nếu trùng socket_id hoặc user_id để không bao giờ bị nhân đôi
    Object.keys(this.otherPlayers).forEach((k) => {
      const existing = this.otherPlayers[k];
      const sameSid = k === playerData.id;
      const sameUid = playerData.user_id && existing?.user_id && Number(existing.user_id) === Number(playerData.user_id);
      if (sameSid || sameUid) {
        existing?.shadow?.destroy();
        existing?.nameText?.destroy();
        existing?.destroy();
        delete this.otherPlayers[k];
      }
    });

    const { width, height } = this.scale;
    const minRatio = Math.min(width/this.originalWidth, height/this.originalHeight);
    const cell = this.boardPath[playerData.index||0];
    if (!cell) return;
    const x=cell.x*width, y=cell.y*height;
    const skin=playerData.skin||1, character=playerData.characterName||'Dark_Oracle';
    if (!this.anims.exists(`${character}_${skin}_idle`)) this.createAllAnimations();

    const op = this.add.sprite(x,y,`${character}_${skin}_idle_000`)
      .setScale(0.24*minRatio).setOrigin(0.5,0.8).setDepth(5);
    op.play(`${character}_${skin}_idle`);
    op.index = playerData.index||0;

    const shadow = this.add.ellipse(x,y+5,35*minRatio,14*minRatio,0x000000,0.35)
      .setOrigin(0.5).setDepth(4);
    op.shadow = shadow;

    const displayName = playerData.name || "Player";

    let planetColor = playerData.planet_color;
    if (!planetColor && this.gamePlayers?.length) {
      const gp = this.gamePlayers.find(p => p.socket_id === playerData.id || p.user_id === playerData.user_id);
      planetColor = gp?.planet_color;
    }

    const nameColor = this._getPlayerColor(planetColor);

    const nameText = this.add.text(x, y - 140 * minRatio, displayName, {
        fontSize: Math.floor(28 * minRatio) + "px", // Tăng từ 20px lên 28px
        fontFamily: "Signika",
        color: nameColor, // Áp dụng màu ở đây
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 5, // Tăng độ dày viền cho rõ
        shadow: { offsetX: 1, offsetY: 2, color: "#000000", blur: 3, fill: true }
    })
    .setOrigin(0.5)
    .setDepth(11); // Đảm bảo luôn hiện trên đầu nhân vật
    
    op.nameText = nameText;
    op.user_id = playerData.user_id || null;
    op.planet_color = planetColor || null;
    if (this._isIntroRunning) {
      op.setAlpha(0);
      shadow.setAlpha(0);
      nameText.setAlpha(0);
    }
    this.otherPlayers[playerData.id] = op;
  },

  showTargetArrow(cellIndex) {
    const cell = this.boardPath[cellIndex];
    const { width, height } = this.scale;
    const x=cell.x*width, y=cell.y*height;
    if (this.targetArrowTween) this.targetArrowTween.stop();
    this.targetArrow.setPosition(x, y-1).setVisible(true).setAlpha(1);
    this.targetArrowTween = this.tweens.add({ targets:this.targetArrow, y:y-15, duration:500, yoyo:true, repeat:-1, ease:"Sine.easeInOut" });
  },

  hideTargetArrow() {
    if (this.targetArrowTween) { this.targetArrowTween.stop(); this.targetArrowTween=null; }
    this.targetArrow.setVisible(false);
  },

  initPlayer(minRatio) {
    const { width, height } = this.scale;
    this.isMoving = false;
    const startCell = this.boardPath[this.currentIndex||0];
    const px=startCell.x*width, py=startCell.y*height;
    const skin=this.mySkin||1, character=this.characterName||'Dark_Oracle';

    this.player = this.add.sprite(px,py,`${character}_${skin}_idle_000`)
      .setScale(0.24*minRatio).setOrigin(0.5,0.8).setDepth(10);
    this.playerBaseScale = 0.24*minRatio;
    this.player.play(`${character}_${skin}_idle`);

    this.shadow = this.add.ellipse(px, py+5, 35*minRatio, 14*minRatio, 0x000000, 0.35)
      .setOrigin(0.5).setDepth(9);

    this.playerNameText = this.add.text(px, py - 140 * minRatio, this.playerName, {
        fontSize: Math.floor(28 * minRatio) + "px", // Tăng kích thước
        fontFamily: "Signika",
        color: "#ffffff", 
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 5,
        shadow: { offsetX: 1, offsetY: 2, color: "#000000", blur: 3, fill: true }
    }).setOrigin(0.5).setDepth(11);
  },

  handleSpacePress() {
    if (!this.isMyTurn) {
      playBoardErrSound(this);
      this.infoText.setText("⏸ Chưa tới lượt của bạn").setColor("#ff8800");
      return;
    }
    if (!this.canRoll) {
      playBoardErrSound(this);
      this.infoText.setText("⏳ Đang xử lý...").setColor("#ff8800");
      return;
    }
    this.powerDice?._onPressDown();
  },

  handleSpaceRelease() {
    if (!this.isMyTurn || !this.canRoll) return;
    this.powerDice?._onPressUp();
  },

  enableCoordinateDebug() {
    this.input.on("pointerdown", (pointer) => {
      const xPct=(pointer.x/this.scale.width).toFixed(3);
      const yPct=(pointer.y/this.scale.height).toFixed(3);
      console.log(`x: ${xPct}, y: ${yPct}`);
      let nearest=null, minDist=Infinity;
      this.boardPath.forEach(cell => {
        const d=Phaser.Math.Distance.Between(pointer.x,pointer.y,cell.x*this.scale.width,cell.y*this.scale.height);
        if (d<minDist) { minDist=d; nearest=cell; }
      });
      if (nearest&&minDist<50) console.log(`Ô gần nhất: ${nearest.index}`);
      const marker=this.add.circle(pointer.x,pointer.y,8,0xff0000,0.7);
      const txt=this.add.text(pointer.x+10,pointer.y-10,`${xPct}, ${yPct}`,{fontSize:"12px",color:"#ffffff",backgroundColor:"#000000"});
      this.time.delayedCall(2000,()=>{ marker.destroy(); txt.destroy(); });
    });
  },

  resetPlayer() {
    if (this.isMoving) { this.tweens.killAll(); this.isMoving=false; this.canRoll=true; }
    this.currentIndex=0;
    const startCell=this.boardPath[0];
    this.player.x=startCell.x*this.scale.width;
    this.player.y=startCell.y*this.scale.height;
    this.shadow.x=this.player.x;
    this.shadow.y=this.player.y+5;
    this.player.play(`${this.characterName||"Dark_Oracle"}_${this.mySkin}_idle`);
    this.onPlayerStop();
  },

  _movePlayerSteps(steps, onDone) {
    if (this.isMoving) return;
    this.isMoving = true;
    // Tắt bubble "Đổ xúc xắc" ngay khi bắt đầu di chuyển
    if (this._diceBubbleObjs) {
      this._diceBubbleObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this._diceBubbleObjs = null;
    }
    // Bắt đầu tiếng bước chân — phát trước animation một chút
    startFootstepSound(this);

    const { width, height } = this.scale;
    const totalCells = this.boardPath.length;
    let stepsLeft = steps;

    const moveOneStep = () => {
      if (stepsLeft <= 0) {
        this.isMoving = false;
        // Dừng tiếng bước chân sau khi animation kết thúc
        this.time.delayedCall(100, () => stopFootstepSound(this));
        this.player.play(`${this.characterName||"Dark_Oracle"}_${this.mySkin}_idle`);
        this.onPlayerStop();
        if (onDone) onDone();
        return;
      }
      const nextIndex=(this.currentIndex+1)%totalCells;
      const nextCell=this.boardPath[nextIndex];
      const tx=nextCell.x*width, ty=nextCell.y*height;
      this.player.rotation=0;
      if (tx<this.player.x) this.player.setFlipX(true);
      else if (tx>this.player.x) this.player.setFlipX(false);
      this.player.play(`${this.characterName||"Dark_Oracle"}_${this.mySkin}_run_throw`);
      this.tweens.add({
        targets:this.player, x:tx, y:ty, duration:350, ease:"Sine.easeInOut",
        onUpdate: () => { 
            this.shadow.x = this.player.x; 
            this.shadow.y = this.player.y + 5; 
            this.playerNameText.x = this.player.x;
            this.playerNameText.y = this.player.y - 140 * this.minRatio;
        },
        onComplete: ()=>{ this.currentIndex=nextIndex; stepsLeft--; this.highlightCurrentCell(); moveOneStep(); }
      });
    };
    moveOneStep();
  },

  _moveOtherPlayerSteps(sprite, steps, destIndex, charName) {
    if (!sprite || steps <= 0) return;
    const { width, height } = this.scale;
    const totalCells = this.boardPath.length;

    // Tìm index hiện tại của sprite dựa trên vị trí gần nhất
    let currentIdx = destIndex - steps;
    if (currentIdx < 0) currentIdx += totalCells;

    let stepsLeft = steps;
    const moveOne = () => {
      if (stepsLeft <= 0) {
        const runKey = `${charName||"Dark_Oracle"}_1_idle`;
        if (this.anims.exists(runKey)) sprite.play(runKey);
        return;
      }
      currentIdx = (currentIdx + 1) % totalCells;
      const cell = this.boardPath[currentIdx];
      const tx = cell.x * width, ty = cell.y * height;
      if (tx < sprite.x) sprite.setFlipX(true);
      else if (tx > sprite.x) sprite.setFlipX(false);
      const runKey = `${charName||"Dark_Oracle"}_1_run_throw`;
      if (this.anims.exists(runKey)) sprite.play(runKey);
      this.tweens.add({
        targets: sprite, x: tx, y: ty, duration: 350, ease: "Sine.easeInOut",
        onComplete: () => { stepsLeft--; moveOne(); }
      });
    };
    moveOne();
  },

  highlightCurrentCell() {
    this.boardPath.forEach(cell => {
      if (cell.circle) cell.circle.setFillStyle(cell.color||0x0f172a, 0.5);
    });
    const cur=this.boardPath[this.currentIndex];
    if (cur.circle) cur.circle.setFillStyle(0xffd700, 0.7);
  },

  onPlayerStop() {
    const cell=this.boardPath[this.currentIndex];
    this.cellInfoText.setText(`Ô hiện tại: ${cell.index} (${cell.name})`);
    this.socket.emit("move", { index:this.currentIndex });
    this.hideTargetArrow();
    this.highlightCurrentCell();

    // Âm thanh theo ô đặc biệt
    if (cell.index === 28) playBoardHunterSound(this);
    else if (cell.index === 18) playBoardTeacherSound(this);
    else if (cell.index === 9) playBoardSkillSound(this);
  },

  saveGameState() {
    localStorage.setItem("gameState", JSON.stringify({ scene:"BoardScene", currentIndex:this.currentIndex }));
  },

  _renderAllCells(cellStates) {
    if (!cellStates) return;
    Object.entries(cellStates).forEach(([idx, data]) => {
      const cell = this.boardPath[Number(idx)];
      if (cell && cell.type !== 'skill') {
        const hex = this._planetColorToHex(data.planet_color);
        const lv  = Math.max(1, Math.min(2, Number(data.level || 1)));
        this.paintCellGlowAnimated(cell, hex, lv);
      }
    });
    this._refreshAllCellComboBadges();
  },

  _planetColorToHex(color) {
    return { red: 0xff2233, blue: 0x2266ff, purple: 0x9933ff, orange: 0xff7700 }[color] || 0x2266ff;
  },

  _hexToOrbKey(hex, level = 1) {
    const suffix = Number(level) >= 2 ? "2" : "";
    const base = { 0xff7700: "orb_orange", 0xff2233: "orb_red", 0x2266ff: "orb_blue", 0x9933ff: "orb_purple" }[hex] || "orb_blue";
    const key = base + suffix;
    return this.textures.exists(key) ? key : base;
  },

  _formatMoney(amount) {
    if (!amount) return "0";
    if (amount >= 1000000) return (amount / 1000000).toFixed(amount % 1000000 === 0 ? 0 : 1) + "M";
    if (amount >= 1000)    return Math.floor(amount / 1000) + "K";
    return String(amount);
  },

  _getPlayerColor(planetColor) {
      if (!planetColor) return "#ffffff";
      const key = planetColor.toString().trim().toLowerCase();
      const colors = {
          purple: "#c084fc", // Tím (Khớp với P1)
          red:    "#ff4444", // Đỏ (Khớp với P2)
          blue:   "#60a5fa", // Xanh dương
          orange: "#fb923c"  // Cam
      };
      return colors[key] || "#ffffff";
  }
};
