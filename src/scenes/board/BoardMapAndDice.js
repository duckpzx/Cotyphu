// =============================================================================
// src/scenes/board/BoardMapAndDice.js — Extracted BoardScene Controller Module
// =============================================================================
import { getTarotLevel, tarotImagePath, prepareLevelTexture, markLevelTexture, tarotLevelKey, ensureTarotLevelTexture } from "../../utils/tarotLevel.js";
import { setCharacterWing } from "../../utils/wingAnimation.js";
import { boardStepDuration } from "../../shared/boardLayout.js";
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

    if (diceResult?.fate_choice) {
      this.socket.emit("game:fate_ready", { room_id: this.gameRoomId, turn_number: diceResult.turn_number });
      return;
    }

    this._walkDiceResult(total, (this.currentIndex + total) % this.boardPath.length, diceResult?.turn_number);
  },

  _walkDiceResult(total, target, turnNumber = this.currentTurnNumber) {
    this.showTargetArrow(target);
    this._movePlayerSteps(total, () => {
      if (this.gameRoomId && this.gamePlayers.length > 0) {
        this.socket.emit("game:move_done", {
          room_id:     this.gameRoomId,
          cell_index:  this.currentIndex,
          turn_number: turnNumber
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
    if (this._isIntroRunning || this._fatePending || this._quizPanelOpen) {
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
    this.characterSkins.forEach((skins, character) => {
      for (const skin of skins) {
        const atlasKey = `${character}_${skin}_atlas`;
        const useAtlas = this.textures.exists(atlasKey);

        const idleKey = `board_${character}_${skin}_idle`;
        if (this.anims.exists(idleKey)) this.anims.remove(idleKey);
        const idleFrames = [];
        for (let i = 0; i < 18; i++) {
          const num = String(i).padStart(3, "0");
          idleFrames.push(useAtlas
            ? { key: atlasKey, frame: `idle_${num}` }
            : { key: `${character}_${skin}_idle_${num}` });
        }
        this.anims.create({ key: idleKey, frames: idleFrames, frameRate:12, repeat:-1 });

        const runKey = `board_${character}_${skin}_run_throw`;
        if (this.anims.exists(runKey)) this.anims.remove(runKey);
        const runFrames = [];
        for (let i = 0; i < 12; i++) {
          runFrames.push(useAtlas
            ? { key: atlasKey, frame: `run_throw_${i}` }
            : { key: `${character}_${skin}_run_throw_${i}` });
        }
        this.anims.create({ key: runKey, frames: runFrames, frameRate:18, repeat:-1 });

        const hurtKey = `board_${character}_${skin}_hurt`;
        if (this.anims.exists(hurtKey)) this.anims.remove(hurtKey);
        const hurtFrames = [];
        for (let i = 0; i < 12; i++) {
          const num = String(i).padStart(3, "0");
          hurtFrames.push(useAtlas
            ? { key: atlasKey, frame: `hurt_${num}` }
            : { key: `${character}_${skin}_hurt_${num}` });
        }
        this.anims.create({ key: hurtKey, frames: hurtFrames, frameRate:18, repeat:0 });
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
    const texKey = tarotLevelKey(tarotId, tarotLv, true, cardInfo);

    // luôn reset trước
    slot.tarotId = tarotId || null;

    if (tarotId && !this.textures.exists(texKey)) {
      // Load đúng cấp của người chơi này rồi vẽ lại
      ensureTarotLevelTexture(this, tarotId, tarotLv, true, (k) => {
        if (k && slot.tarotId === tarotId) this.updatePlayerTarotSlotsByUserId(userId, ids);
      }, cardInfo);
    }

    if (tarotId && this.textures.exists(texKey)) {
      slot.icon.setTexture(texKey);
      slot.icon.setOrigin(0.5);
      slot.icon.setPosition(slot.x + slot.w / 2, slot.y + slot.h / 2);
      // Giữ đúng tỷ lệ ảnh, scale vừa khít slot không viền thừa
      const src = this.textures.get(texKey).getSourceImage();
      const scale = Math.min(slot.w / src.width, slot.h / src.height);
      slot._baseScale = scale;
      slot.icon.setScale(scale);
      slot.icon.setAlpha(1);
      slot.icon.setVisible(true);
      slot.shadow?.setVisible(true);
      slot.bg?.setVisible(false);
      slot.text?.setVisible(false);
    } else {
      // Slot trống dạng kính khói trong suốt gọn gàng
      slot.icon?.setVisible(false);
      slot.icon?.clearTint();
      slot.shadow?.setVisible(false);
      slot.bg?.setVisible(true);
      slot.text?.setVisible(true);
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

      if (turnsLeft > 0 && slot.tarotId) {
        slot.icon?.setTint(0x94a3b8);
        slot.icon?.setAlpha(0.80);
        slot.cooldownText?.setVisible(true);
        slot.cooldownText?.setText(String(turnsLeft));
        slot.text?.setVisible(false);
      } else {
        slot.icon?.clearTint();
        slot.icon?.setAlpha(1);
        slot.cooldownText?.setVisible(false);
        slot.text?.setVisible(!slot.tarotId);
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

  paintCellGlowAnimated(cell, hexColor, level = null, animateEntrance = true) {
    if (cell.type==='skill') return;
    const lv = Math.max(1, Math.min(2, Number(level ?? this.cellStates?.[cell.index]?.level ?? 1)));
    if (cell.orb?.active && cell.glowColor === hexColor && cell.level === lv) return;
    if (cell.glowTimer) { cell.glowTimer.destroy(); cell.glowTimer=null; }
    if (cell.glowTween) { cell.glowTween.stop(); cell.glowTween=null; }
    this._removeCellOrbVisuals(cell, false);

    const baseAlpha = lv >= 2 ? 0.62 : 0.52;
    this.paintCellGlow(cell, hexColor, baseAlpha);
    cell.glowColor = hexColor;
    cell.level = lv;
    if (cell.overlay) {
      cell.overlay.setAlpha(1);
      // Tween alpha trực tiếp trên Graphics đã vẽ sẵn thay vì vẽ lại 12 ellipse 60fps
      cell.glowTween = this.tweens.add({
        targets: cell.overlay,
        alpha: { from: 0.76, to: 1.0 },
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
    this.spawnCellOrb(cell, hexColor, lv, animateEntrance);
  },

  spawnCellOrb(cell, hexColor, level = 1, animateEntrance = true) {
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

    const orbShadow = this.add.ellipse(cx, cy+4*minRatio, (lv>=2?50:35)*minRatio, (lv>=2?10:8)*minRatio, hexColor, 0.15)
      .setDepth(2).setAlpha(animateEntrance ? 0 : 0.8);
    cell.orbShadow=orbShadow;

    const orb = this.add.image(cx, orbY, orbKey).setScale(animateEntrance ? 0 : TARGET_SCALE)
      .setDepth(3).setAlpha(animateEntrance ? 0 : 0.96);
    cell.orb=orb;
    cell._orbTargetScale = TARGET_SCALE;
    this._bindBoardCellInspectZone?.(cell, lv);

    const floatOrb = () => {
      if (!orb.active || cell.orb !== orb) return;
      cell.orbTween = this.tweens.add({ targets:orb, y:orbY - 6*minRatio, duration:1400, yoyo:true, repeat:-1, ease:'Sine.easeInOut' });
      cell.orbShadowTween = this.tweens.add({ targets:orbShadow, scaleX:0.7, scaleY:0.7, alpha:0.48, duration:1100, yoyo:true, repeat:-1, ease:'Sine.easeInOut' });
    };
    if (!animateEntrance) {
      floatOrb();
      return;
    }
    this.tweens.add({ targets:[orb, orbShadow], alpha:{value:0.96,ease:'Power2'}, duration:450, ease:'Back.easeOut' });
    this.tweens.add({ targets:orb, scaleX:TARGET_SCALE, scaleY:TARGET_SCALE, duration:500, ease:'Back.easeOut',
      onComplete: floatOrb,
    });
  },

  _removeCellOrbVisuals(cell, animate) {
    this._clearBoardCellInspectZone?.(cell);
    cell._orbTargetScale = null;
    const visuals = [cell.orb, cell.orbShadow, cell.orbHalo, cell.levelBadge].filter(Boolean);
    cell.orb = cell.orbShadow = cell.orbHalo = cell.levelBadge = null;
    cell.orbTween = cell.orbShadowTween = cell.orbHaloTween = null;
    if (!visuals.length) return;
    visuals.forEach(visual => this.tweens.killTweensOf(visual));
    const destroy = () => visuals.forEach(visual => visual.destroy());
    if (animate) this.tweens.add({ targets: visuals, alpha: 0, scaleX: 0, scaleY: 0, duration: 250, ease: "Power2", onComplete: destroy });
    else destroy();
  },

  clearCell(cell, animate = true) {
    if (cell.glowTimer) { cell.glowTimer.destroy(); cell.glowTimer=null; }
    if (cell.glowTween) { cell.glowTween.stop(); cell.glowTween=null; }
    if (cell.overlay) { cell.overlay.setAlpha(1); }
    if (cell.comboBadge) { cell.comboBadge.destroy(); cell.comboBadge=null; }
    this._removeCellOrbVisuals(cell, animate);
    cell.glowColor = null;
    cell.level = null;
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

  _getCellMultiplierStampTexture(label, tier, fontPx) {
    const px = Math.max(15, Math.round(fontPx));
    const key = `cell_mult_stamp_v2_${label}_${tier}_${px}`;
    if (this.textures.exists(key)) return { key, w: this.textures.get(key).getSourceImage().width / 2, h: this.textures.get(key).getSourceImage().height / 2 };

    const estW = Math.ceil(px * (label.length * 0.68 + 0.9));
    const estH = Math.ceil(px * 1.55);
    const tex = this.textures.createCanvas(key, estW * 2, estH * 2);
    const ctx = tex.getContext();
    ctx.scale(2, 2);

    const cx = estW / 2;
    const cy = estH / 2 + 1;
    ctx.font = `700 ${px}px Signika, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Bảng màu cam-vàng 3D chuẩn mẫu bàn cờ (tăng độ rực theo bậc x1.5 / x2 / x3+)
    const palette = tier >= 3
      ? { top: "#fff59d", mid: "#ff981a", bot: "#dc2626", stroke: "#450a0a", extrude: "#2b0505", glow: "rgba(255, 175, 40, 0.55)" }
      : tier === 2
        ? { top: "#ffe57a", mid: "#ff881a", bot: "#d9480f", stroke: "#521c06", extrude: "#330e02", glow: "rgba(255, 150, 35, 0.40)" }
        : { top: "#ffd685", mid: "#ff9233", bot: "#e05a14", stroke: "#5c2208", extrude: "#381203", glow: "rgba(255, 160, 60, 0.30)" };

    const strokeW = Math.max(2.0, px * 0.14);

    // 1. Khối bóng 3D mảnh gọn phía dưới chữ
    ctx.save();
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 4;
    ctx.lineWidth = strokeW + 0.4;
    ctx.strokeStyle = palette.extrude;
    ctx.strokeText(label, cx, cy + 1.4);
    ctx.fillStyle = palette.extrude;
    ctx.fillText(label, cx, cy + 1.4);
    ctx.restore();

    // 2. Viền nâu cam mảnh sắc nét bao quanh chữ
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = palette.stroke;
    ctx.strokeText(label, cx, cy);

    // 3. Thân chữ gradient cam-vàng sáng nổi
    const grad = ctx.createLinearGradient(0, cy - px * 0.48, 0, cy + px * 0.48);
    grad.addColorStop(0, palette.top);
    grad.addColorStop(0.52, palette.mid);
    grad.addColorStop(1, palette.bot);
    ctx.fillStyle = grad;
    ctx.fillText(label, cx, cy);

    // 4. Ánh sáng bóng nhẹ phía trên đỉnh chữ
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, estW, cy - px * 0.04);
    ctx.clip();
    ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
    ctx.fillText(label, cx, cy);
    ctx.restore();

    tex.refresh();
    return { key, w: estW, h: estH };
  },

  _refreshAllCellComboBadges() {
    if (!this.boardPath || !this.cellStates) return;
    const { width, height } = this.scale;
    const S = Math.min(width / this.originalWidth, height / this.originalHeight);
    const total = this.boardPath.length;
    const hasBadge = new Set();

    Object.entries(this.cellStates).forEach(([idxStr, cs]) => {
      const idx = Number(idxStr);
      const cell = this.boardPath[idx];
      if (!cell || cell.type === "skill" || !cs?.owner_user_id) return;
      const uid = Number(cs.owner_user_id);

      // 1. Tính chuỗi tinh cầu liền kề cùng chủ (đồng bộ 100% với server propertyMath.js)
      let left = 0;
      for (let step = 1; step < total; step++) {
        const ni = (idx - step + total) % total;
        const nc = this.boardPath[ni];
        if (!nc || nc.type === "skill") break;
        const ncs = this.cellStates[ni];
        if (!ncs || Number(ncs.owner_user_id) !== uid) break;
        left++;
      }
      let right = 0;
      for (let step = 1; step < total; step++) {
        const ni = (idx + step) % total;
        const nc = this.boardPath[ni];
        if (!nc || nc.type === "skill") break;
        const ncs = this.cellStates[ni];
        if (!ncs || Number(ncs.owner_user_id) !== uid) break;
        right++;
      }

      const chainLen = 1 + left + right;
      const comboMult = chainLen >= 4 ? 3.0 : chainLen === 3 ? 2.0 : chainLen === 2 ? 1.5 : 1.0;

      // 2. Nhân gộp tất cả hệ số thuế của ô: Chuỗi liền kề × Bóng nước tăng thuế × Thẻ Tài Phiệt × Cường hóa
      const rentMult = Number(cs.rent_multiplier) || 1;
      const tarotTaxMult = (cs.tax_multiplier_active && cs.tax_multiplier) ? Number(cs.tax_multiplier) : 1;
      const valueBonusMult = Number(cs.value_bonus_mult) || 1;
      const totalMult = Math.round(comboMult * rentMult * tarotTaxMult * valueBonusMult * 10) / 10;

      if (totalMult <= 1.05) return;

      hasBadge.add(cell);
      const numStr = Number.isInteger(totalMult) ? String(totalMult) : totalMult.toFixed(1).replace(/\.0$/, "");
      const label = `x${numStr}`;
      const tier = totalMult >= 3 ? 3 : totalMult >= 2 ? 2 : 1;
      const fontPx = Math.max(16, Math.round((tier >= 3 ? 25 : tier === 2 ? 23 : 21) * S));
      const stamp = this._getCellMultiplierStampTexture(label, tier, fontPx);
      const cx = cell.x * width;
      const cy = cell.y * height + 5 * S;

      if (cell.comboBadge?.active) {
        const prevLabel = cell.comboBadge.getData("multLabel");
        cell.comboBadge.setPosition(cx, cy);
        if (prevLabel !== label) {
          cell.comboBadge.setTexture(stamp.key).setDisplaySize(stamp.w, stamp.h);
          cell.comboBadge.setData("multLabel", label);
          const baseSX = cell.comboBadge.scaleX;
          const baseSY = cell.comboBadge.scaleY;
          this.tweens.killTweensOf(cell.comboBadge);
          cell.comboBadge.setScale(baseSX * 0.4, baseSY * 0.4);
          this.tweens.add({
            targets: cell.comboBadge,
            scaleX: baseSX,
            scaleY: baseSY,
            duration: 320,
            ease: "Back.easeOut",
          });
        }
        return;
      }

      const img = this.add.image(cx, cy, stamp.key)
        .setOrigin(0.5)
        .setDisplaySize(stamp.w, stamp.h)
        .setDepth(6.5);
      img.setData("multLabel", label);

      const baseSX = img.scaleX;
      const baseSY = img.scaleY;
      img.setScale(baseSX * 0.35, baseSY * 0.35);
      this.tweens.add({
        targets: img,
        scaleX: baseSX,
        scaleY: baseSY,
        duration: 320,
        ease: "Back.easeOut",
      });

      cell.comboBadge = img;
    });

    for (const cell of this.boardPath) {
      if (!cell.comboBadge || hasBadge.has(cell)) continue;
      this.tweens.killTweensOf(cell.comboBadge);
      cell.comboBadge.destroy();
      cell.comboBadge = null;
    }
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
    if (this._boardEliminations?.has(Number(playerData.user_id))) return;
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
    if (!this.anims.exists(`board_${character}_${skin}_idle`)) this.createAllAnimations();

    const atlasKey = `${character}_${skin}_atlas`;
    const useAtlas = this.textures.exists(atlasKey);
    const charScale = (useAtlas ? 0.24 * (900 / 224) : 0.24) * minRatio;
    const op = (useAtlas
      ? this.add.sprite(x, y, atlasKey, "idle_000")
      : this.add.sprite(x, y, `${character}_${skin}_idle_000`)
    ).setScale(charScale).setOrigin(0.5, 0.8).setDepth(5);
    op.play(`board_${character}_${skin}_idle`);
    op.index = playerData.index||0;
    op.wingCharacter = character;
    op.wingSkin = skin;
    op.user_id = playerData.user_id || null;
    const gamePlayer = this.gamePlayers?.find(p => Number(p.user_id) === Number(op.user_id));
    this._setSpriteWing(op, gamePlayer?.wing_id ?? playerData.wing_id ?? playerData.active_wing_id);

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

    const atlasKey = `${character}_${skin}_atlas`;
    const useAtlas = this.textures.exists(atlasKey);
    const charScale = (useAtlas ? 0.24 * (900 / 224) : 0.24) * minRatio;
    this.player = (useAtlas
      ? this.add.sprite(px, py, atlasKey, "idle_000")
      : this.add.sprite(px, py, `${character}_${skin}_idle_000`)
    ).setScale(charScale).setOrigin(0.5, 0.8).setDepth(10);
    this.playerBaseScale = charScale;
    this.player.play(`board_${character}_${skin}_idle`);
    this.player.wingCharacter = character;
    this.player.wingSkin = skin;
    this._setSpriteWing(this.player, this.myWingId);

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

  _setSpriteWing(characterSprite, wingId) {
    if (!characterSprite) return;
    setCharacterWing(this, characterSprite, characterSprite.wingCharacter, characterSprite.wingSkin, wingId, characterSprite.user_id);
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
    this.player.play(`board_${this.characterName||"Dark_Oracle"}_${this.mySkin}_idle`);
    this.onPlayerStop();
  },

  _movePlayerSteps(steps, onDone, { direction = 1, notifyServer = true } = {}) {
    if (this.isMoving) return;
    this.isMoving = true;
    // Ẩn dần bubble "Đổ xúc xắc" ngay khi bắt đầu di chuyển
    this._fadeOutDiceBubble?.(260);
    // Bắt đầu tiếng bước chân — phát trước animation một chút
    startFootstepSound(this);

    const { width, height } = this.scale;
    const totalCells = this.boardPath.length;
    const duration = boardStepDuration(steps);
    let stepsLeft = steps;

    const moveOneStep = () => {
      if (stepsLeft <= 0) {
        this.isMoving = false;
        // Dừng tiếng bước chân sau khi animation kết thúc
        this.time.delayedCall(100, () => stopFootstepSound(this));
        this.player.play(`board_${this.characterName||"Dark_Oracle"}_${this.mySkin}_idle`);
        if (notifyServer) this.onPlayerStop();
        if (onDone) onDone();
        return;
      }
      const nextIndex = (this.currentIndex + direction + totalCells) % totalCells;
      const nextCell=this.boardPath[nextIndex];
      const tx=nextCell.x*width, ty=nextCell.y*height;
      this.player.rotation=0;
      if (tx<this.player.x) this.player.setFlipX(true);
      else if (tx>this.player.x) this.player.setFlipX(false);
      this.player.play(`board_${this.characterName||"Dark_Oracle"}_${this.mySkin}_run_throw`);
      this.tweens.add({
        targets:this.player, x:tx, y:ty, duration, ease:"Sine.easeInOut",
        onUpdate: () => { 
            this.shadow.x = this.player.x; 
            this.shadow.y = this.player.y + 5; 
            this.playerNameText.x = this.player.x;
            this.playerNameText.y = this.player.y - 140 * this.minRatio;
        },
        onComplete: ()=>{
          this.currentIndex = nextIndex;
          stepsLeft--;
          this.highlightCurrentCell();
          if (nextIndex === 0 && direction === 1) {
            this._triggerPassStartVfxOnce?.(this._myUserId?.());
          }
          moveOneStep();
        }
      });
    };
    moveOneStep();
  },

  _moveOtherPlayerSteps(sprite, steps, destIndex) {
    if (!sprite || steps <= 0) return;
    // Ẩn dần bubble "Đổ xúc xắc" ngay khi đối thủ / BOT bắt đầu chạy
    this._fadeOutDiceBubble?.(260);
    const { width, height } = this.scale;
    const totalCells = this.boardPath.length;
    const duration = boardStepDuration(steps);
    const animPrefix = `board_${sprite.wingCharacter || "Dark_Oracle"}_${sprite.wingSkin || 1}`;
    sprite.specialMoveTarget = destIndex;

    // Tìm index hiện tại của sprite dựa trên vị trí gần nhất
    let currentIdx = destIndex - steps;
    if (currentIdx < 0) currentIdx += totalCells;

    let stepsLeft = steps;
    const moveOne = () => {
      if (stepsLeft <= 0) {
        sprite.index = destIndex;
        sprite.specialMoveTarget = null;
        const idleKey = `${animPrefix}_idle`;
        if (this.anims.exists(idleKey)) sprite.play(idleKey);
        return;
      }
      currentIdx = (currentIdx + 1) % totalCells;
      const cell = this.boardPath[currentIdx];
      const tx = cell.x * width, ty = cell.y * height;
      if (tx < sprite.x) sprite.setFlipX(true);
      else if (tx > sprite.x) sprite.setFlipX(false);
      const runKey = `${animPrefix}_run_throw`;
      if (this.anims.exists(runKey)) sprite.play(runKey, true);
      this.tweens.add({
        targets: sprite, x: tx, y: ty, duration, ease: "Sine.easeInOut",
        onUpdate: () => {
          if (sprite.shadow) { sprite.shadow.x = sprite.x; sprite.shadow.y = sprite.y + 5; }
          if (sprite.nameText) { sprite.nameText.x = sprite.x; sprite.nameText.y = sprite.y - 140 * this.minRatio; }
        },
        onComplete: () => {
          if (currentIdx === 0 && sprite?.user_id) {
            this._triggerPassStartVfxOnce?.(sprite.user_id);
          }
          stepsLeft--;
          moveOne();
        }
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
    if (cell.index === this.mapLayout.monster) playBoardHunterSound(this);
    else if (cell.index === this.mapLayout.teacher) playBoardTeacherSound(this);
    else if (cell.index === this.mapLayout.chest) playBoardSkillSound(this);
  },

  saveGameState() {
    if (this._isDemoMode) return;
    localStorage.setItem("gameState", JSON.stringify({ scene:"BoardScene", currentIndex:this.currentIndex }));
  },

  _renderAllCells(cellStates) {
    if (!cellStates || !this.boardPath) return;
    for (const cell of this.boardPath) {
      if (cell.type === "skill") continue;
      const data = cellStates[cell.index];
      if (data?.owner_user_id) {
        this.paintCellGlowAnimated(cell, this._planetColorToHex(data.planet_color), data.level || 1, false);
      } else if (cell.orb || cell.glowColor != null) {
        this.clearCell(cell, false);
      }
    }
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
