// =============================================================================
// src/scenes/board/BoardHudAndChat.js — Extracted BoardScene Controller Module
// =============================================================================
import ChatWidget from "../components/ChatWidget.js";
import PlayerProfilePanel from "../components/PlayerProfilePanel.js";
import { getActiveProfile, getPlayerData } from "../../server/utils/playerData.js";
import voiceChat from "../../utils/voiceChatManager.js";
import { extractEmojiId, showCharacterEmojiBubble } from "../../utils/emojiBubble.js";
import { renderAvatarBadge } from "../../utils/avatarBadge.js";
import { getGrayscaleTexture } from "../../utils/settingsBar.js";
import { GAME_ICON_FRAMES, registerPhaserGameIconFrames } from "../../utils/gameIcons.js";
import { createMatchChatBar } from "../../utils/matchChatBar.js";
import { createEliminationStamp } from "../../utils/boardEliminationStamp.js";
import {
  PLAYER_PANEL_COLORS,
  PLAYER_RANK_STYLES,
  playerPanelBodyCorners,
  playerPanelTexture,
  playerAvatarRingTexture,
  playerRankCoinTexture,
  playerEmptyTarotSlotTexture,
} from "./BoardPlayerPanelArt.js";
import {
  playBoardBuySound, playBoardErrSound, playBoardHunterSound,
  playBoardIncreaseSound, playBoardTeacherSound, playBoardSkillSound,
  playBoardBGM, playBoardAnswerSound, playBoardCoinSound, playBoardDiceSound,
  playBoardStartSound, startFootstepSound, stopFootstepSound,
  setupClickSound,
  isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled
} from "../../utils/clickSound.js";

const PANEL_NUMBER_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function fitPanelText(node, value, width) {
  if (!node?.active) return;
  node.setText(value);
  node.setScale(Math.min(1, width / Math.max(1, node.width)), 1);
}

export const BoardHudAndChatMethods = {
  _pushMiniEventLog(title, text) {
    if (!title && !text) return;
    if (!this._miniEventLogs) this._miniEventLogs = [];

    // Làm sạch câu thông báo cho ngắn gọn, tự nhiên, dễ hiểu (bỏ tiêu đề IN HOA thừa và thẻ [BOT])
    let clean = String(text || title || "")
      .replace(/\s*\[BOT\]/gi, "")
      .replace(/di chuyển tới ô 28!?/gi, "gặp Quái Vật!")
      .replace(/di chuyển tới ô 18!?/gi, "gặp Thầy Giáo!")
      .replace(/\bnhận:\s*/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return;

    this._miniEventLogs.unshift(clean);
    if (this._miniEventLogs.length > 2) this._miniEventLogs.length = 2;
    this._renderMiniEventLog();
  },

  _renderMiniEventLog() {
    if (this._miniEventLogTimer) {
      try { this._miniEventLogTimer.remove(false); } catch {}
      this._miniEventLogTimer = null;
    }
    this._miniEventLogObjs?.forEach(o => { try { this.tweens.killTweensOf(o); o?.destroy(); } catch (e) {} });
    this._miniEventLogObjs = [];
    if (!this._miniEventLogs?.length) return;

    const S = this.minRatio || 1;
    const D = 52;
    const lx = Math.round(30 * S);
    const ly = Math.round(166 * S);
    const lw = Math.round(268 * S);
    const padX = Math.round(11 * S);
    const padY = Math.round(7 * S);

    const objs = [];
    const push = (o) => { objs.push(o); return o; };

    const lines = this._miniEventLogs;
    const txtNodes = [];
    let curY = ly + padY;

    lines.forEach((msg, idx) => {
      const t = push(this.add.text(lx + padX + 4 * S, curY, msg, {
        fontFamily: "Signika",
        fontSize: Math.max(11, Math.round((idx === 0 ? 13 : 11.5) * S)) + "px",
        fontStyle: idx === 0 ? "bold" : "normal",
        color: idx === 0 ? "#f8fafc" : "#cbd5e1",
        lineSpacing: 2,
        wordWrap: { width: lw - padX * 2 - 6 * S },
      }).setOrigin(0, 0).setDepth(D + 1));
      txtNodes.push(t);
      curY += t.height + (idx === 0 && lines.length > 1 ? Math.round(4 * S) : 0);
    });

    const lh = Math.ceil((curY - ly) + padY);
    const bg = push(this.add.graphics().setDepth(D));
    // Nền kính khói không viền đồng bộ hoàn toàn với thẻ HUD góc
    bg.fillStyle(0x1b2028, 0.70);
    bg.fillRoundedRect(lx, ly, lw, lh, 9 * S);
    // Thanh nhấn mảnh xanh dịu bên trái
    bg.fillStyle(0x38bdf8, 0.85);
    bg.fillRoundedRect(lx + 2 * S, ly + 6 * S, 3 * S, Math.max(8, lh - 12 * S), 2 * S);

    this._miniEventLogObjs = objs;

    // Tự làm mờ nhẹ sau 9 giây không có sự kiện mới để góc bàn cờ luôn thoáng
    this._miniEventLogTimer = this.time.delayedCall(9000, () => {
      this._miniEventLogTimer = null;
      this.tweens.add({
        targets: objs,
        alpha: 0,
        duration: 400,
        onComplete: () => {
          objs.forEach(o => { try { o?.destroy(); } catch {} });
          if (this._miniEventLogObjs === objs) this._miniEventLogObjs = [];
        },
      });
    });
  },

  _refreshPlayerPanelsFromGameState() {
    if (!this.playerPanels || !this.gamePlayers) return;

    const activePlayers = new Map(this.gamePlayers.map(p => [Number(p.user_id), p]));
    this.playerPanels.forEach((panel, i) => {
      const gp = activePlayers.get(Number(panel.userId));
      if (gp) this._syncPlayerPanelStats(panel, gp, i, true);
    });
    this._updatePlayerRankBadges();
  },

  _stampEliminatedPlayer(panel, status, animate = false) {
    if (!panel?.eliminationAnchor || panel._ui.eliminationStamp) return;
    if (panel._cashDeltaTimer) { try { panel._cashDeltaTimer.remove(); } catch {} panel._cashDeltaTimer = null; }
    if (panel._cashRollTween) { try { panel._cashRollTween.stop(); } catch {} panel._cashRollTween = null; }
    panel._cashDeltaActive = false;
    panel._cashDeltaAccum = 0;
    panel._ui.cashDelta?.destroy();
    panel._ui.cashDelta = null;
    panel._ui.avaOrb?.getMainImage()?.setAlpha(0.75);
    for (const stat of [panel._ui.faceLabel, panel._ui.assetLabel, panel.statVal1, panel.statVal2]) {
      if (stat?.active) {
        this.tweens.killTweensOf(stat);
        stat.setAlpha(0.19);
      }
    }
    panel.glowG?.setAlpha(0);
    panel.timerBarG?.setVisible(false);
    panel.statusBadgeBg?.setVisible(false);
    panel.statusBadgeTxt?.setVisible(false);
    panel.pingTxt?.setVisible(false);
    panel._ui.eliminationStamp = createEliminationStamp(this, { ...panel.eliminationAnchor, status, animate });
  },

  _syncPlayerPanelStats(panel, gp, index = 0, animateCashDelta = true) {
    const cash = Number(gp.cash || 0);
    const invested = this._calculateInvestedAmount(gp.user_id);
    const asset = cash + invested;
    const prevCash = Number(panel._lastCash);
    const prevAsset = Number.isFinite(Number(panel._lastAsset)) ? Number(panel._lastAsset) : asset;

    const baseName = gp.name || `Player ${index + 1}`;
    fitPanelText(panel.nameText, baseName, panel.nameWidth);

    const hasCashDelta = animateCashDelta && Number.isFinite(prevCash) && cash !== prevCash && !panel._ui?.eliminationStamp;
    panel._lastCash = cash;
    panel._lastAsset = asset;

    if (hasCashDelta) {
      this._showPlayerCashDelta(panel, cash - prevCash, {
        fromCash: prevCash,
        toCash: cash,
        fromAsset: prevAsset,
        toAsset: asset,
      });
    } else if (!panel._cashDeltaActive) {
      this._setPlayerPanelAmounts(panel, cash, asset);
    }
  },

  _showPlayerCashDelta(panel, delta, rollInfo = null) {
    if (!delta || !panel?.cashDeltaBox || panel._ui?.eliminationStamp) return;

    const S = this.minRatio || 1;
    const box = panel.cashDeltaBox;
    const statNodes = [panel._ui?.faceLabel, panel._ui?.assetLabel, panel.statVal1, panel.statVal2].filter(n => n?.active);

    // Nếu đang có hiệu ứng +/- chạy dở trên chính thẻ này → cộng dồn số tiền mượt mà
    const effectiveDelta = panel._cashDeltaActive ? (Number(panel._cashDeltaAccum || 0) + delta) : delta;
    if (!effectiveDelta) {
      this._restorePanelStatLabels(panel, rollInfo);
      return;
    }

    const fromCash = panel._cashDeltaActive && Number.isFinite(panel._cashRollFromCash)
      ? panel._cashRollFromCash
      : (rollInfo?.fromCash ?? panel._lastCash ?? 0);
    const fromAsset = panel._cashDeltaActive && Number.isFinite(panel._cashRollFromAsset)
      ? panel._cashRollFromAsset
      : (rollInfo?.fromAsset ?? panel._lastAsset ?? 0);
    const toCash = rollInfo?.toCash ?? panel._lastCash ?? 0;
    const toAsset = rollInfo?.toAsset ?? panel._lastAsset ?? 0;

    if (panel._cashDeltaTimer) { try { panel._cashDeltaTimer.remove(); } catch {} panel._cashDeltaTimer = null; }
    if (panel._cashRollTween) { try { panel._cashRollTween.stop(); } catch {} panel._cashRollTween = null; }
    if (panel._ui.cashDelta) { try { panel._ui.cashDelta.destroy(); } catch {} panel._ui.cashDelta = null; }

    panel._cashDeltaActive = true;
    panel._cashDeltaAccum = effectiveDelta;
    panel._cashRollFromCash = fromCash;
    panel._cashRollFromAsset = fromAsset;

    // 1. Ẩn mượt T.mặt / T.sản để nhường toàn bộ phần thân thẻ cho hiệu ứng +/- (đồng bộ ảnh mẫu)
    statNodes.forEach((node) => {
      this.tweens.killTweensOf(node);
      this.tweens.add({ targets: node, alpha: 0, duration: 110, ease: "Quad.easeOut" });
    });

    const isGain = effectiveDelta > 0;
    const arrowName = isGain ? "arrow_up" : "arrow_down";
    registerPhaserGameIconFrames(this, "board_game_icons");
    const hasArrowTex = this.textures.exists("board_game_icons") && this.textures.get("board_game_icons").has(arrowName);
    const hasEcoinTex = this.textures.exists("coin");

    const { bodyX, bodyY, bodyW, bodyH, zoneLeft, zoneRight, zoneCenterX, zoneCenterY, isLeft, isTop, cornerR, depth, washDepth } = box;
    const zoneW = Math.max(80 * S, zoneRight - zoneLeft);

    // Helper bo góc trùng khớp 100% khung thân HUD
    const drawBodyPath = (g, inset = 0) => {
      const x = bodyX + inset;
      const y = bodyY + inset;
      const w = bodyW - inset * 2;
      const h = bodyH - inset * 2;
      const r = Math.max(0, cornerR - inset);
      const [tl, tr, br, bl] = playerPanelBodyCorners(r, isLeft, isTop);
      g.beginPath();
      g.moveTo(x + tl, y);
      g.lineTo(x + w - tr, y);
      if (tr > 0) g.arc(x + w - tr, y + tr, tr, -Math.PI / 2, 0);
      g.lineTo(x + w, y + h - br);
      if (br > 0) g.arc(x + w - br, y + h - br, br, 0, Math.PI / 2);
      g.lineTo(x + bl, y + h);
      if (bl > 0) g.arc(x + bl, y + h - bl, bl, Math.PI / 2, Math.PI);
      g.lineTo(x, y + tl);
      if (tl > 0) g.arc(x + tl, y + tl, tl, Math.PI, Math.PI * 1.5);
      g.closePath();
    };

    // 2. Lớp nền sáng ánh màu theo mũi tên (nằm DƯỚI Avatar & Dải tên để bo cong tự nhiên giống ảnh mẫu!)
    const washG = this.add.graphics().setDepth(washDepth).setAlpha(0);
    washG.fillStyle(isGain ? 0x0b3d1e : 0x450b12, 0.78);
    drawBodyPath(washG, 1 * S);
    washG.fillPath();

    // Lớp bóng kính nhẹ
    washG.fillStyle(isGain ? 0x4ade80 : 0xff5e6c, 0.16);
    drawBodyPath(washG, 2 * S);
    washG.fillPath();

    // Viền phát sáng sắc nét ôm theo khung thân thẻ
    washG.lineStyle(2.2 * S, isGain ? 0x4eff7a : 0xff5866, 0.92);
    drawBodyPath(washG, 1 * S);
    washG.strokePath();

    // 3. Cụm nội dung chính nằm trong vùng hiển thị tiền: Ecoin xanh + Số tiền màu đồng bộ + Mũi tên 3D xanh/đỏ
    const contentGroup = this.add.container(zoneCenterX, zoneCenterY).setDepth(depth).setAlpha(0);
    const deltaHandle = {
      active: true,
      destroy: () => {
        deltaHandle.active = false;
        try { washG.destroy(); } catch {}
        try { contentGroup.destroy(); } catch {}
      },
    };
    panel._ui.cashDelta = deltaHandle;

    const amountStr = `${isGain ? "+" : "-"}${this._formatMoney(Math.abs(effectiveDelta))}`;
    const fontSize = Math.max(18, Math.round(28 * S));
    const ecoinSize = Math.max(24, Math.round(33 * S));
    const arrowH = Math.max(22, Math.round(31 * S));
    const arrowFrame = GAME_ICON_FRAMES[arrowName] || { w: 46, h: 44 };
    const arrowW = Math.round(arrowH * (arrowFrame.w / arrowFrame.h));
    const gap = Math.max(4, Math.round(6 * S));

    const amountTxt = this.add.text(0, 0, amountStr, {
      fontFamily: "Signika",
      fontSize: `${fontSize}px`,
      fontStyle: "900",
      color: isGain ? "#5eff80" : "#ff5b69",
      stroke: isGain ? "#062912" : "#3a060c",
      strokeThickness: Math.max(3.5, Math.round(4.8 * S)),
      shadow: {
        offsetX: 0,
        offsetY: Math.max(1.5, Math.round(2 * S)),
        color: isGain ? "#052e12" : "#2e0409",
        blur: 6,
        fill: true,
      },
    }).setOrigin(0.5, 0.5);

    const ecoinImg = hasEcoinTex
      ? this.add.image(0, 0, "coin").setDisplaySize(ecoinSize, ecoinSize).setOrigin(0.5, 0.5)
      : null;

    const arrowImg = hasArrowTex
      ? this.add.image(0, 0, "board_game_icons", arrowName).setDisplaySize(arrowW, arrowH).setOrigin(0.5, 0.5)
      : this.add.text(0, 0, isGain ? "▲" : "▼", {
          fontFamily: "Signika",
          fontSize: `${Math.round(24 * S)}px`,
          fontStyle: "bold",
          color: isGain ? "#4ade80" : "#ff4d5a",
          stroke: "#09131a",
          strokeThickness: 3,
        }).setOrigin(0.5, 0.5);

    // Sắp xếp đối xứng giống ảnh mẫu:
    // - Thẻ bên TRÁI (Avatar ở trái):  [Ecoin] [±Số tiền] [Mũi tên xanh/đỏ]
    // - Thẻ bên PHẢI (Avatar ở phải):  [Mũi tên xanh/đỏ] [±Số tiền] [Ecoin]
    const parts = [];
    if (isLeft) {
      if (ecoinImg) parts.push({ obj: ecoinImg, w: ecoinSize });
      parts.push({ obj: amountTxt, w: amountTxt.width });
      parts.push({ obj: arrowImg, w: arrowW });
    } else {
      parts.push({ obj: arrowImg, w: arrowW });
      parts.push({ obj: amountTxt, w: amountTxt.width });
      if (ecoinImg) parts.push({ obj: ecoinImg, w: ecoinSize });
    }

    const totalW = parts.reduce((sum, p) => sum + p.w, 0) + gap * (parts.length - 1);
    let cursorX = -totalW / 2;
    parts.forEach((p) => {
      p.obj.setPosition(cursorX + p.w / 2, 0);
      contentGroup.add(p.obj);
      cursorX += p.w + gap;
    });

    // Tự co tỷ lệ gọn nếu số tiền quá dài (vd +1.25M) để không bao giờ tràn khung
    const maxContentW = zoneW - 8 * S;
    const baseContentScale = totalW > maxContentW ? Math.max(0.66, maxContentW / totalW) : 1;

    // 4. Hoạt ảnh xuất hiện mượt + nhịp mũi tên + hạt Ecoin lấp lánh khi cộng tiền
    const slideOffset = (isGain ? 11 : -11) * S;
    contentGroup.setPosition(zoneCenterX, zoneCenterY + slideOffset).setScale(baseContentScale * 0.78);

    this.tweens.add({
      targets: [washG, contentGroup],
      alpha: 1,
      duration: 160,
      ease: "Quad.easeOut",
    });

    this.tweens.add({
      targets: contentGroup,
      y: zoneCenterY,
      scaleX: baseContentScale,
      scaleY: baseContentScale,
      duration: 280,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!contentGroup.active) return;
        // Nhịp rung ngang nhẹ nếu trừ tiền để tạo cảm giác trực quan
        if (!isGain) {
          this.tweens.add({
            targets: contentGroup,
            x: { from: zoneCenterX - 3.5 * S, to: zoneCenterX + 3.5 * S },
            duration: 55,
            yoyo: true,
            repeat: 2,
            onComplete: () => { if (contentGroup.active) contentGroup.x = zoneCenterX; },
          });
        }
      },
    });

    // Nhịp mũi tên nảy theo hướng tăng/giảm (2 nhịp mượt)
    if (arrowImg?.active) {
      const baseArrowY = arrowImg.y;
      this.tweens.add({
        targets: arrowImg,
        y: baseArrowY + (isGain ? -4.5 : 4.5) * S,
        duration: 260,
        delay: 140,
        yoyo: true,
        repeat: 2,
        ease: "Sine.easeInOut",
      });
    }

    // Hiệu ứng Ecoin nhỏ bung tỏa nhẹ quanh góc thẻ khi nhận tiền (+)
    if (isGain && hasEcoinTex) {
      const sparkCount = 4;
      for (let i = 0; i < sparkCount; i++) {
        const spSize = Phaser.Math.Between(11, 16) * S;
        const sx = zoneCenterX + Phaser.Math.Between(-Math.round(zoneW * 0.3), Math.round(zoneW * 0.3));
        const sy = zoneCenterY + Phaser.Math.Between(-8, 8) * S;
        const sp = this.add.image(sx, sy, "coin")
          .setDisplaySize(spSize, spSize)
          .setDepth(depth + 2)
          .setAlpha(0);
        this.tweens.add({
          targets: sp,
          alpha: { from: 0.95, to: 0 },
          x: sx + Phaser.Math.Between(-24, 24) * S,
          y: sy - Phaser.Math.Between(20, 42) * S,
          angle: Phaser.Math.Between(-120, 120),
          duration: 560 + i * 70,
          delay: 90 + i * 55,
          ease: "Cubic.easeOut",
          onComplete: () => { try { sp.destroy(); } catch {} },
        });
      }
    }

    // 5. Giữ hiển thị 1.45s rồi chuyển mượt về T.mặt / T.sản kèm chạy số cuộn mượt
    panel._cashDeltaTimer = this.time.delayedCall(1450, () => {
      panel._cashDeltaTimer = null;
      if (!deltaHandle.active) return;

      this.tweens.add({
        targets: contentGroup,
        y: zoneCenterY + (isGain ? -8 : 8) * S,
        alpha: 0,
        duration: 240,
        ease: "Sine.easeIn",
      });
      this.tweens.add({
        targets: washG,
        alpha: 0,
        duration: 260,
        ease: "Sine.easeIn",
        onComplete: () => {
          deltaHandle.destroy();
          if (panel._ui.cashDelta === deltaHandle) panel._ui.cashDelta = null;
          this._restorePanelStatLabels(panel, { fromCash, toCash, fromAsset, toAsset, isGain });
        },
      });
    });
  },

  _restorePanelStatLabels(panel, rollInfo = null) {
    if (!panel || panel._ui?.eliminationStamp) return;
    panel._cashDeltaActive = false;
    panel._cashDeltaAccum = 0;
    panel._cashRollFromCash = null;
    panel._cashRollFromAsset = null;

    const statNodes = [panel._ui?.faceLabel, panel._ui?.assetLabel, panel.statVal1, panel.statVal2].filter(n => n?.active);
    statNodes.forEach((node) => {
      this.tweens.killTweensOf(node);
      this.tweens.add({ targets: node, alpha: 1, duration: 220, ease: "Quad.easeOut" });
    });

    const toCash = Number(rollInfo?.toCash ?? panel._lastCash ?? 0);
    const toAsset = Number(rollInfo?.toAsset ?? panel._lastAsset ?? 0);
    const fromCash = Number.isFinite(Number(rollInfo?.fromCash)) ? Number(rollInfo.fromCash) : toCash;
    const fromAsset = Number.isFinite(Number(rollInfo?.fromAsset)) ? Number(rollInfo.fromAsset) : toAsset;

    if (fromCash === toCash && fromAsset === toAsset) {
      this._setPlayerPanelAmounts(panel, toCash, toAsset);
      return;
    }

    // Hiệu ứng chạy số cuộn mượt khi cập nhật số dư T.mặt & T.sản
    const counter = { cash: fromCash, asset: fromAsset };
    panel._cashRollTween = this.tweens.add({
      targets: counter,
      cash: toCash,
      asset: toAsset,
      duration: 380,
      ease: "Cubic.easeOut",
      onUpdate: () => {
        this._setPlayerPanelAmounts(panel, counter.cash, counter.asset);
      },
      onComplete: () => {
        panel._cashRollTween = null;
        this._setPlayerPanelAmounts(panel, toCash, toAsset);
      },
    });
  },

  createPlayerPanels(minRatio) {
    const { width, height } = this.scale;

    const hudPlayers = [...(this.gamePlayers || []), ...(this._boardEliminations?.values() || [])]
      .sort((a, b) => Number(a.turn_order || 0) - Number(b.turn_order || 0));
    const playerCount = Math.max(2, Math.min(4, hudPlayers.length || 4));

    const layouts = {
      2: [
        { id: "p1", corner: "top-left" },
        { id: "p2", corner: "bottom-right" }
      ],
      3: [
        { id: "p1", corner: "top-left" },
        { id: "p2", corner: "top-right" },
        { id: "p3", corner: "bottom-right" }
      ],
      4: [
        { id: "p1", corner: "top-left" },
        { id: "p2", corner: "bottom-left" },
        { id: "p3", corner: "top-right" },
        { id: "p4", corner: "bottom-right" }
      ]
    };

    const PLAYERS = layouts[playerCount];

    const PAD       = 30 * minRatio; // Giữ nguyên khoảng cách tới lề màn hình
    const U         = minRatio * 1.12; // Phóng lớn thẻ HUD và toàn bộ nội dung bên trong thêm 12%
    const H         = 110 * U;
    const AVA_R     = 55 * U;
    const RIBBON_H  = 34 * U;
    const BODY_H    = H - RIBBON_H + 2 * U;
    const TEXT_W    = 247 * U;
    const RIBBON_OV = 6 * U; // Dải tên nhô nhẹ ra ngoài thân thẻ giống mẫu
    const W         = AVA_R * 2 + TEXT_W + 8 * U;
    const DEPTH     = 50;

    // Kích thước 2 slot thẻ bài mini
    const CARD_W    = 42 * U;
    const CARD_H    = 57 * U;
    const CARD_GAP  = 7 * U;
    const CARD_SEP  = 15 * U;

    if (this.playerPanels) {
      this.playerPanels.forEach((p) => {
        p._cashDeltaTimer?.remove();
        p._cashRollTween?.stop();
        Object.values(p._ui || {}).forEach((o) => {
          try { o?.destroy?.(); } catch (e) {}
        });

        if (Array.isArray(p.tarotSlots)) {
          p.tarotSlots.forEach((slot) => {
            Object.values(slot || {}).forEach((o) => {
              try { o?.destroy?.(); } catch (e) {}
            });
          });
        }
      });
    }

    this.playerPanels = [];

    PLAYERS.forEach((p, idx) => {
      const gmPlayer = hudPlayers[idx];
      const planetColor = gmPlayer?.planet_color || "purple";
      const pc = PLAYER_PANEL_COLORS[planetColor] || PLAYER_PANEL_COLORS.purple;
      const orbKey = `orb_${planetColor}`;

      const isLeft = p.corner.includes("left");
      const isTop  = p.corner.includes("top");

      const px_ = isLeft ? PAD : width - PAD - W;
      const py_ = isTop ? PAD : height - PAD - H;

      const avaCX = isLeft ? px_ + AVA_R : px_ + W - AVA_R;
      const avaCY = py_ + H / 2;

      // Vùng thân tối (charcoal) nằm nối từ tâm Avatar về phía cạnh trong
      const bodyW = TEXT_W + AVA_R * 0.62;
      const bodyX = isLeft ? avaCX : (avaCX - bodyW);
      const bodyY = isTop ? (py_ + RIBBON_H - 2 * U) : py_;

      // Dải tên màu bóng (ribbon): Top players ở MÉP TRÊN, Bottom players ở MÉP DƯỚI
      const ribbonW = bodyW + RIBBON_OV;
      const ribbonX = isLeft ? avaCX : (avaCX - ribbonW);
      const ribbonY = isTop ? py_ : (py_ + H - RIBBON_H);

      const cornerR = Math.min(9, BODY_H * 0.24);
      const bgKey = playerPanelTexture(this, "body", bodyW, BODY_H, pc, isLeft, isTop);
      const nameKey = playerPanelTexture(this, "ribbon", ribbonW, RIBBON_H, pc, isLeft, isTop);
      const bodyPanel = this.add.image(bodyX, bodyY, bgKey).setOrigin(0).setDisplaySize(bodyW, BODY_H).setDepth(DEPTH);
      const nameBar = this.add.image(ribbonX, ribbonY, nameKey).setOrigin(0).setDisplaySize(ribbonW, RIBBON_H).setDepth(DEPTH + 1);

      // ===== 3. Vòng Avatar tròn 1 khối màu mượt 3D (chuẩn bản mẫu) =====
      // Hào quang lượt đang hoạt động (chỉ sáng rõ khi tới lượt người chơi này)
      const glowG = this.add.graphics().setDepth(DEPTH + 1.5);
      glowG.fillStyle(pc.light, 0.28);
      glowG.fillCircle(avaCX, avaCY, AVA_R + 9 * U);
      glowG.fillStyle(0xffe066, 0.16);
      glowG.fillCircle(avaCX, avaCY, AVA_R + 15 * U);
      glowG.setAlpha(0.16);

      const innerR = AVA_R * 0.785;
      const avaRing = playerAvatarRingTexture(this, AVA_R, innerR, pc);
      const avaBg = this.add.image(avaCX, avaCY, avaRing.key)
        .setOrigin(0.5)
        .setDisplaySize(avaRing.size, avaRing.size)
        .setDepth(DEPTH + 2);

      // ===== Avatar người chơi đang trang bị =====
      let fallbackMyAvatar = 1;
      try {
        if (Number(gmPlayer?.user_id) === Number(this._myUserId?.())) {
          const pdLocal = getPlayerData(this);
          const profLocal = getActiveProfile(this);
          fallbackMyAvatar = Number(pdLocal?.user?.active_avatar_id || profLocal?.active_avatar_id || 1);
        }
      } catch (_) {}
      const avatarId = Number(gmPlayer?.active_avatar_id || fallbackMyAvatar || 1);
      const avaOrb = renderAvatarBadge(this, {
        x: avaCX,
        y: avaCY,
        size: Math.round(innerR * 1.98),
        avatarId,
        depth: DEPTH + 2.5,
        glow: false,
        shape: "circle",
      });

      // ===== Zone click vào icon/avatar người chơi để xem Profile & Kết bạn =====
      const avaZoneSize = Math.max(68, Math.floor(AVA_R * 2.05));
      const avaZone = this.add.zone(avaCX, avaCY, avaZoneSize, avaZoneSize)
        .setInteractive({ useHandCursor: true })
        .setDepth(DEPTH + 6);
      avaZone.on("pointerover", () => {
        const img = avaOrb?.getMainImage?.();
        if (img?.active) img.setAlpha(0.88);
      });
      avaZone.on("pointerout", () => {
        const img = avaOrb?.getMainImage?.();
        if (img?.active) img.setAlpha(1);
      });
      avaZone.on("pointerdown", () => {
        const target = this.gamePlayers?.find(player => Number(player.user_id) === Number(gmPlayer?.user_id)) || gmPlayer;
        if (!target?.user_id) return;
        const myUid = this._myUserId();
        if (this._profilePanel) this._profilePanel.destroy();
        this._profilePanel = new PlayerProfilePanel(this, {
          socket: this.socket,
          depth: 500,
        });
        this._profilePanel.open(width, height, {
          user_id:          target.user_id,
          name:             target.name,
          active_avatar_id: target.active_avatar_id || avatarId,
          active_wing_id:   target.wing_id,
          character_name:   target.characterName,
          skin_id:          target.skin,
          active_tarot_ids: target.active_tarot_ids || [],
        }, myUid);
      });

      // ===== 4. Huy hiệu hạng tròn 3D ánh kim (1st đồng-vàng, 2nd nâu-vàng, 3rd bạc, 4th xám) =====
      // Top cards: góc ngoài TRÊN; Bottom cards: góc ngoài DƯỚI (chuẩn mẫu CPVM)
      const badgeR = 19.5 * U;
      const badgeX = isLeft ? (avaCX - AVA_R * 0.74) : (avaCX + AVA_R * 0.74);
      const badgeY = isTop  ? (avaCY - AVA_R * 0.66) : (avaCY + AVA_R * 0.66);

      const ordinalSuffix = (n) => (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
      const initRank = Math.max(1, Math.min(4, idx + 1));
      const initRankStyle = PLAYER_RANK_STYLES[initRank] || PLAYER_RANK_STYLES[4];
      const initRankCoin = playerRankCoinTexture(this, badgeR, initRank);

      const badge = this.add.image(badgeX, badgeY, initRankCoin.key)
        .setOrigin(0.5)
        .setDisplaySize(initRankCoin.size, initRankCoin.size)
        .setDepth(DEPTH + 4);

      const badgeText = this.add.text(badgeX - 5 * U, badgeY, `${initRank}`, {
        fontSize: Math.floor(22 * U) + "px",
        fontFamily: "Signika",
        color: initRankStyle.numColor,
        fontStyle: "bold",
        stroke: initRankStyle.stroke,
        strokeThickness: Math.max(2, Math.floor(2.6 * U))
      }).setOrigin(0.5, 0.5).setDepth(DEPTH + 5);

      const badgeSup = this.add.text(badgeX + 8 * U, badgeY + 2 * U, ordinalSuffix(initRank), {
        fontSize: Math.floor(11 * U) + "px",
        fontFamily: "Signika",
        color: initRankStyle.supColor,
        fontStyle: "bold",
        stroke: initRankStyle.stroke,
        strokeThickness: Math.max(1.5, Math.floor(1.8 * U))
      }).setOrigin(0.5, 0.5).setDepth(DEPTH + 5);

      // ===== 5. Nội dung chữ: Tên trong dải màu + T.mặt & T.sản trong thân khói không viền =====
      const textStartX = isLeft ? (avaCX + AVA_R + 10 * U) : (bodyX + 14 * U);
      const pingRoom = 67 * U;
      const nameLeft = isLeft ? avaCX + AVA_R + 8 * U : ribbonX + pingRoom;
      const nameRight = isLeft ? ribbonX + ribbonW - pingRoom : avaCX - AVA_R - 8 * U;
      const ribbonCenterX = (nameLeft + nameRight) / 2;

      const initCash = Number(gmPlayer?.cash ?? 0);
      const invested = this._calculateInvestedAmount(gmPlayer?.user_id);
      const initAsset = initCash + invested;

      const nameText = this.add.text(
        ribbonCenterX,
        ribbonY + RIBBON_H / 2,
        gmPlayer?.name || `Player ${idx + 1}`,
        {
          fontSize: Math.floor(22 * U) + "px",
          fontFamily: "Signika",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#10141c",
          strokeThickness: Math.max(2, Math.floor(2.8 * U)),
          shadow: { offsetX: 0, offsetY: 1.5, color: "rgba(0,0,0,0.8)", blur: 2, fill: true }
        }
      ).setOrigin(0.5, 0.5).setDepth(DEPTH + 3);

      const s1Y = bodyY + BODY_H * 0.27;
      const s2Y = bodyY + BODY_H * 0.74;
      const valOffsetX = 74 * U;

      const faceLabel = this.add.text(textStartX, s1Y, "T.mặt:", {
        fontSize: Math.floor(20 * U) + "px",
        fontFamily: "Signika",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#10141c",
        strokeThickness: Math.max(2, Math.floor(2.5 * U)),
        shadow: { offsetX: 0, offsetY: 1.2, color: "rgba(0,0,0,0.85)", blur: 2, fill: true }
      }).setOrigin(0, 0.5).setDepth(DEPTH + 3);

      const statVal1 = this.add.text(textStartX + valOffsetX, s1Y, "", {
        fontSize: Math.floor(21 * U) + "px",
        fontFamily: "Signika",
        color: "#fde047",
        fontStyle: "bold",
        stroke: "#10141c",
        strokeThickness: Math.max(2, Math.floor(2.6 * U)),
        shadow: { offsetX: 0, offsetY: 1.2, color: "rgba(0,0,0,0.85)", blur: 2, fill: true }
      }).setOrigin(0, 0.5).setDepth(DEPTH + 3);

      const assetLabel = this.add.text(textStartX, s2Y, "T.sản:", {
        fontSize: Math.floor(20 * U) + "px",
        fontFamily: "Signika",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#10141c",
        strokeThickness: Math.max(2, Math.floor(2.5 * U)),
        shadow: { offsetX: 0, offsetY: 1.2, color: "rgba(0,0,0,0.85)", blur: 2, fill: true }
      }).setOrigin(0, 0.5).setDepth(DEPTH + 3);

      const statVal2 = this.add.text(textStartX + valOffsetX, s2Y, "", {
        fontSize: Math.floor(21 * U) + "px",
        fontFamily: "Signika",
        color: "#d9f99d",
        fontStyle: "bold",
        stroke: "#10141c",
        strokeThickness: Math.max(2, Math.floor(2.6 * U)),
        shadow: { offsetX: 0, offsetY: 1.2, color: "rgba(0,0,0,0.85)", blur: 2, fill: true }
      }).setOrigin(0, 0.5).setDepth(DEPTH + 3);

      // ===== 6. Thanh đếm ngược thời gian tung xúc xắc (DƯỚI cho 2 thẻ trên, TRÊN cho 2 thẻ dưới) =====
      const timerBarH = Math.max(4, Math.round(6.5 * U));
      const timerBarW = bodyW - AVA_R - 19 * U;
      const timerBarX = textStartX;
      const timerBarY = isTop ? (py_ + H + 9 * U) : (py_ - timerBarH - 9 * U);

      const timerBarG = this.add.graphics().setDepth(DEPTH + 4);
      timerBarG.setVisible(false);

      // ===== 7. 2 slot thẻ bài mini trên nền bóng mờ mềm (Gaussian blur backdrop) =====
      const outerInnerEdgeX = isLeft ? (ribbonX + ribbonW) : ribbonX;
      const cardX = isLeft ? (outerInnerEdgeX + CARD_SEP) : (outerInnerEdgeX - CARD_SEP - CARD_W);
      const cardTotalH = CARD_H * 2 + CARD_GAP;
      const card1Y = py_ + (H - cardTotalH) / 2;
      const emptySlotKey = playerEmptyTarotSlotTexture(this, CARD_W, CARD_H);

      // Tạo nền bóng mờ mềm (blurred shadow tray) bao bọc mượt phía dưới 2 thẻ bài
      const trayPadX = Math.round(7 * U);
      const trayPadY = Math.round(7 * U);
      const trayBlurPad = Math.round(16 * U);
      const trayInnerW = Math.round(CARD_W + trayPadX * 2);
      const trayInnerH = Math.round(cardTotalH + trayPadY * 2);
      const trayW = trayInnerW + trayBlurPad * 2;
      const trayH = trayInnerH + trayBlurPad * 2;
      const trayKey = `hud_tarot_blur_tray_v1_${trayInnerW}x${trayInnerH}`;
      if (!this.textures.exists(trayKey)) {
        const dpr = 2;
        const cvs = document.createElement("canvas");
        cvs.width = trayW * dpr;
        cvs.height = trayH * dpr;
        const ctx = cvs.getContext("2d");
        ctx.scale(dpr, dpr);

        const rx = trayBlurPad;
        const ry = trayBlurPad;
        const rr = Math.max(8, Math.round(10 * U));
        const traceRR = (x, y, w, h, r) => {
          const k = Math.min(r, w / 2, h / 2);
          ctx.beginPath();
          ctx.moveTo(x + k, y);
          ctx.lineTo(x + w - k, y);
          ctx.arcTo(x + w, y, x + w, y + k, k);
          ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
          ctx.lineTo(x + k, y + h);
          ctx.arcTo(x, y + h, x, y + h - k, k);
          ctx.arcTo(x, y, x + k, y, k);
          ctx.closePath();
        };

        // Lớp bóng mờ tỏa mềm rộng phía dưới
        ctx.save();
        ctx.shadowColor = "rgba(4, 10, 22, 0.72)";
        ctx.shadowBlur = Math.round(14 * U);
        ctx.shadowOffsetY = Math.round(3 * U);
        traceRR(rx, ry, trayInnerW, trayInnerH, rr);
        ctx.fillStyle = "rgba(12, 18, 30, 0.42)";
        ctx.fill();
        ctx.restore();

        // Lớp mờ kính tối dịu ở tâm để 2 thẻ bài nổi khối hẳn lên
        const grad = ctx.createLinearGradient(0, ry, 0, ry + trayInnerH);
        grad.addColorStop(0, "rgba(18, 26, 40, 0.36)");
        grad.addColorStop(0.5, "rgba(10, 16, 28, 0.48)");
        grad.addColorStop(1, "rgba(6, 10, 20, 0.56)");
        traceRR(rx, ry, trayInnerW, trayInnerH, rr);
        ctx.fillStyle = grad;
        ctx.fill();

        // Viền sáng cực mờ tạo cảm giác kính mờ mềm
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
        ctx.stroke();

        this.textures.addCanvas(trayKey, cvs);
      }
      const tarotBackdrop = this.add.image(
        cardX + CARD_W / 2,
        card1Y + cardTotalH / 2,
        trayKey
      ).setOrigin(0.5).setDisplaySize(trayW, trayH).setDepth(DEPTH + 0.4);

      // Texture bóng đổ mềm cho từng lá bài mini
      const shBlurPad = Math.round(9 * U);
      const shCW = Math.round(CARD_W);
      const shCH = Math.round(CARD_H);
      const shW = shCW + shBlurPad * 2;
      const shH = shCH + shBlurPad * 2;
      const cardShadowKey = `hud_tarot_card_soft_shadow_v1_${shCW}x${shCH}`;
      if (!this.textures.exists(cardShadowKey)) {
        const dpr = 2;
        const cvs = document.createElement("canvas");
        cvs.width = shW * dpr;
        cvs.height = shH * dpr;
        const ctx = cvs.getContext("2d");
        ctx.scale(dpr, dpr);
        ctx.shadowColor = "rgba(0, 0, 0, 0.62)";
        ctx.shadowBlur = Math.round(8 * U);
        ctx.shadowOffsetY = Math.round(2.5 * U);
        const r = Math.max(4, Math.round(5 * U));
        const x = shBlurPad, y = shBlurPad;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + shCW - r, y);
        ctx.arcTo(x + shCW, y, x + shCW, y + r, r);
        ctx.arcTo(x + shCW, y + shCH, x + shCW - r, y + shCH, r);
        ctx.lineTo(x + r, y + shCH);
        ctx.arcTo(x, y + shCH, x, y + shCH - r, r);
        ctx.arcTo(x, y, x + r, y, r);
        ctx.closePath();
        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fill();
        this.textures.addCanvas(cardShadowKey, cvs);
      }

      p.tarotSlots = [];

      [0, 1].forEach((ci) => {
        const cY = card1Y + ci * (CARD_H + CARD_GAP);

        const cardShadow = this.add.image(
          cardX + CARD_W / 2,
          cY + CARD_H / 2 + 1.5 * U,
          cardShadowKey
        ).setOrigin(0.5).setDisplaySize(shW, shH).setDepth(DEPTH + 1).setVisible(false);

        const cardBg = this.add.image(cardX + CARD_W / 2, cY + CARD_H / 2, emptySlotKey)
          .setOrigin(0.5)
          .setDisplaySize(CARD_W, CARD_H)
          .setDepth(DEPTH + 2);

        const slotText = this.add.text(
          cardX + CARD_W / 2,
          cY + CARD_H / 2,
          `${ci + 1}`,
          {
            fontSize: Math.floor(15 * U) + "px",
            fontFamily: "Signika",
            color: "rgba(255, 255, 255, 0.44)",
            fontStyle: "bold"
          }
        ).setOrigin(0.5, 0.5).setDepth(DEPTH + 3);

        const icon = this.add.image(
          cardX + CARD_W / 2,
          cY + CARD_H / 2,
          orbKey
        ).setDepth(DEPTH + 4).setVisible(false);

        const slotRadius = 5 * U;
        const cooldownText = this.add.text(
          cardX + CARD_W / 2,
          cY + CARD_H / 2,
          "0",
          {
            fontFamily: "Signika",
            fontSize: Math.floor(27 * U) + "px",
            color: "#38e8ff",
            fontStyle: "bold",
            stroke: "#04101d",
            strokeThickness: Math.max(3, Math.floor(4.5 * U)),
            shadow: { offsetX: 0, offsetY: 1.5, color: "#000000", blur: 4, fill: true }
          }
        ).setOrigin(0.5, 0.5).setDepth(DEPTH + 8);

        cooldownText.setVisible(false);

        const slotZone = this.add.zone(
          cardX + CARD_W / 2,
          cY + CARD_H / 2,
          CARD_W + 6 * U,
          CARD_H + 6 * U
        ).setDepth(DEPTH + 9);

        p.tarotSlots.push({
          shadow: cardShadow,
          bg: cardBg,
          text: slotText,
          icon,
          cooldownText,
          zone: slotZone,
          x: cardX,
          y: cY,
          w: CARD_W,
          h: CARD_H,
          radius: slotRadius
        });
      });

      // ===== Huy hiệu trạng thái Mạng / AFK / BOT (nền trong mịn không viền, chữ sạch không viền dày) =====
      const statusBadgeBg = this.add.graphics().setDepth(DEPTH + 6).setVisible(false);
      const statusBadgeX = isLeft ? ribbonX + ribbonW - 7 * U : ribbonX + 7 * U;
      const statusBadgeY = ribbonY + RIBBON_H / 2;
      const statusBadgeTxt = this.add.text(statusBadgeX, statusBadgeY, "", {
        fontFamily: "Signika",
        fontSize: Math.max(10.5, Math.floor(11.5 * U)) + "px",
        fontStyle: "bold",
        color: "#ffffff",
        shadow: { offsetX: 0, offsetY: 1, color: "rgba(0,0,0,0.55)", blur: 2, fill: true },
      }).setOrigin(isLeft ? 1 : 0, 0.5).setDepth(DEPTH + 7).setVisible(false);

      // ===== Chỉ báo Ping (ms) gọn sạch, không viền chữ =====
      const pingTxt = this.add.text(
        isLeft ? (ribbonX + ribbonW - 8 * U) : (ribbonX + 8 * U),
        ribbonY + RIBBON_H / 2,
        "",
        {
          fontFamily: "Signika",
          fontSize: Math.max(10, Math.floor(11 * U)) + "px",
          fontStyle: "bold",
          color: "#4ade80",
          shadow: { offsetX: 0, offsetY: 1, color: "rgba(0,0,0,0.45)", blur: 1.5, fill: true },
        }
      ).setOrigin(isLeft ? 1 : 0, 0.5).setDepth(DEPTH + 6).setVisible(false);

      // ===== Lưu refs =====
      p.nameText = nameText;
      p.nameWidth = nameRight - nameLeft;
      p.statVal1 = statVal1;
      p.statVal2 = statVal2;
      p.valueWidth = (isLeft ? bodyX + bodyW : avaCX - AVA_R) - statVal1.x - 8 * U;
      fitPanelText(nameText, nameText.text, p.nameWidth);
      this._setPlayerPanelAmounts(p, initCash, initAsset);
      p.badgeImg = badge;
      p.badgeR = badgeR;
      p.badgeText = badgeText;
      p.badgeSup = badgeSup;
      p.glowG = glowG;
      p.timerBarG = timerBarG;
      p.timerBarRect = { x: timerBarX, y: timerBarY, w: timerBarW, h: timerBarH, isLeft, isTop };
      p.statusBadgeBg = statusBadgeBg;
      p.statusBadgeTxt = statusBadgeTxt;
      p.statusBadgeAnchor = { x: statusBadgeX, y: statusBadgeY, isLeft, S: U };
      p.pingTxt = pingTxt;
      p.userId = gmPlayer?.user_id;
      p.color = pc.color;
      p.timerShine = pc.light;
      p.orbKey = orbKey;
      p._lastCash = initCash;
      p._lastAsset = initAsset;
      p.cashDeltaAnchor = {
        x: ribbonCenterX,
        y: s1Y,
      };
      const deltaZoneLeft = isLeft ? (avaCX + AVA_R + 6 * U) : (bodyX + 8 * U);
      const deltaZoneRight = isLeft ? (bodyX + bodyW - 8 * U) : (avaCX - AVA_R - 6 * U);
      p.cashDeltaBox = {
        bodyX,
        bodyY,
        bodyW,
        bodyH: BODY_H,
        zoneLeft: deltaZoneLeft,
        zoneRight: deltaZoneRight,
        zoneCenterX: (deltaZoneLeft + deltaZoneRight) / 2,
        zoneCenterY: bodyY + BODY_H / 2,
        isLeft,
        isTop,
        cornerR,
        washDepth: DEPTH + 0.7,
        depth: DEPTH + 3.6,
      };
      p.eliminationAnchor = {
        x: bodyX + (bodyW + (isLeft ? AVA_R : -AVA_R)) / 2,
        y: bodyY + BODY_H / 2,
        width: 181 * U,
        height: 44 * U,
        depth: DEPTH + 6,
      };
      p.chatBubbleAnchor = {
        x: isLeft ? (cardX + CARD_W + 12 * U) : (cardX - 12 * U),
        y: py_ + H / 2,
        isLeft,
      };

      p._ui = {
        bodyPanel, tarotBackdrop,
        glowG, avaBg, avaOrb, avaZone,
        badge, badgeText, badgeSup,
        nameBar, nameText,
        faceLabel, assetLabel,
        statVal1, statVal2,
        timerBarG, statusBadgeBg, statusBadgeTxt, pingTxt
      };

      this.playerPanels.push(p);
      if (gmPlayer?.status && this._boardEliminations?.has(Number(gmPlayer.user_id))) {
        this._stampEliminatedPlayer(p, gmPlayer.status);
      }
    });

    this._updatePlayerRankBadges();
    this._syncAllPlayerConnectionBadges();
  },

  _syncAllPlayerConnectionBadges() {
    if (!this.playerPanels?.length || !this.gamePlayers?.length) return;
    let hasDisconnecting = false;

    this.playerPanels.forEach((panel) => {
      const gp = this.gamePlayers.find(p => Number(p.user_id) === Number(panel.userId));
      if (!gp || !panel.statusBadgeBg || !panel.statusBadgeTxt) return;

      const isBot = !!gp.is_bot_controlled;
      const isDisconnected = gp.is_connected === false;
      const isAfk = !!gp.afk_takeover;
      const { x, y, isLeft, S } = panel.statusBadgeAnchor || { x: 0, y: 0, isLeft: true, S: 1 };

      // Làm xám mờ avatar nhẹ khi mất mạng
      panel._ui?.avaOrb?.getMainImage()?.setAlpha(isDisconnected ? 0.45 : 1);

      if (isBot) {
        const label = isAfk ? "BOT AFK" : "BOT";
        const bgColor = isAfk ? 0x6d28d9 : 0xb45309;
        panel.statusBadgeTxt.setText(label).setColor("#ffffff").setVisible(true);
        const bw = panel.statusBadgeTxt.width + 12 * S;
        const bh = 18 * S;
        const bx = isLeft ? x - bw : x;
        panel.statusBadgeBg.clear();
        panel.statusBadgeBg.fillStyle(bgColor, 0.78);
        panel.statusBadgeBg.fillRoundedRect(bx, y - bh / 2, bw, bh, 9 * S);
        panel.statusBadgeBg.setVisible(true);
        panel.statusBadgeTxt.setX(isLeft ? x - 6 * S : x + 6 * S);
        panel.pingTxt?.setVisible(false);
      } else if (isDisconnected) {
        hasDisconnecting = true;
        const graceSec = Number(gp.disconnect_grace_sec || 15);
        const elapsedSec = gp.disconnected_at ? Math.floor((Date.now() - Number(gp.disconnected_at)) / 1000) : 0;
        const remain = Math.max(0, graceSec - elapsedSec);
        const label = remain > 0 ? `Mạng ${remain}s` : "Mất mạng";
        panel.statusBadgeTxt.setText(label).setColor("#fee2e2").setVisible(true);
        const bw = panel.statusBadgeTxt.width + 12 * S;
        const bh = 18 * S;
        const bx = isLeft ? x - bw : x;
        panel.statusBadgeBg.clear();
        panel.statusBadgeBg.fillStyle(0xb91c1c, 0.82);
        panel.statusBadgeBg.fillRoundedRect(bx, y - bh / 2, bw, bh, 9 * S);
        panel.statusBadgeBg.setVisible(true);
        panel.statusBadgeTxt.setX(isLeft ? x - 6 * S : x + 6 * S);
        if (panel.pingTxt) panel.pingTxt.setVisible(false);
      } else {
        panel.statusBadgeBg.clear().setVisible(false);
        panel.statusBadgeTxt.setVisible(false);
      }
    });

    if (hasDisconnecting && !this._disconnectTicker) {
      this._disconnectTicker = setInterval(() => {
        if (!this.scene?.isActive?.()) {
          clearInterval(this._disconnectTicker);
          this._disconnectTicker = null;
          return;
        }
        this._syncAllPlayerConnectionBadges();
      }, 1000);
    } else if (!hasDisconnecting && this._disconnectTicker) {
      clearInterval(this._disconnectTicker);
      this._disconnectTicker = null;
    }
  },

  _updateAllPlayerPings(pings = {}) {
    if (!this.playerPanels?.length) return;
    this.playerPanels.forEach((panel) => {
      if (!panel.pingTxt || panel._ui.eliminationStamp) return;
      const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(panel.userId));
      if (gp && (gp.is_connected === false || gp.is_bot_controlled)) {
        panel.pingTxt.setVisible(false);
        return;
      }
      const ms = pings[panel.userId];
      if (ms == null || !Number.isFinite(Number(ms))) return;
      const v = Math.round(Number(ms));
      const color = v < 80 ? "#4ade80" : (v <= 200 ? "#facc15" : "#f87171");
      panel.pingTxt.setText(`● ${v}ms`).setColor(color).setVisible(true);
    });
  },

  _startPingMonitor() {
    this._stopPingMonitor();
    const sendPing = () => {
      if (!this.socket?.connected) return;
      this.socket.emit("net:ping", {
        sent_at: Date.now(),
        room_id: this.gameRoomId,
        last_rtt_ms: this._lastPingRttMs,
      });
    };
    sendPing();
    this._pingInterval = setInterval(sendPing, 3000);
  },

  _stopPingMonitor() {
    if (this._pingInterval) {
      clearInterval(this._pingInterval);
      this._pingInterval = null;
    }
    if (this._myPingPillBg) { try { this._myPingPillBg.destroy(); } catch {} this._myPingPillBg = null; }
    if (this._myPingPillTxt) { try { this._myPingPillTxt.destroy(); } catch {} this._myPingPillTxt = null; }
  },

  _updateMyPingIndicator(rttMs) {
    const v = Math.max(1, Math.min(9999, Math.round(Number(rttMs) || 0)));
    this._lastPingRttMs = v;
    const myUid = this._myUserId?.();
    if (myUid) this._updateAllPlayerPings({ [myUid]: v });
    // Chỉ hiển thị ping trên góc thẻ thông tin người chơi, không vẽ pill trùng cạnh "X LƯỢT"
    if (this._myPingPillBg) { try { this._myPingPillBg.destroy(); } catch {} this._myPingPillBg = null; }
    if (this._myPingPillTxt) { try { this._myPingPillTxt.destroy(); } catch {} this._myPingPillTxt = null; }
  },

  _updatePlayerRankBadges() {
    if (!this.playerPanels?.length || !this.gamePlayers?.length) return;
    const ordinalSuffix = (n) => (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");

    const scored = this.playerPanels.map((panel, idx) => {
      const gp = this.gamePlayers.find(player => Number(player.user_id) === Number(panel.userId));
      const cash = Number(gp?.cash || 0);
      const invested = gp ? this._calculateInvestedAmount(gp.user_id) : 0;
      const eliminated = !gp || !!gp.eliminated;
      return { panel, idx, asset: cash + invested, eliminated };
    });

    scored.sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (b.asset !== a.asset) return b.asset - a.asset;
      return a.idx - b.idx;
    });

    scored.forEach((item, rankIdx) => {
      const rank = Math.max(1, Math.min(4, rankIdx + 1));
      const st = PLAYER_RANK_STYLES[rank] || PLAYER_RANK_STYLES[4];
      if (item.panel.badgeImg?.active && item.panel.badgeR) {
        const coin = playerRankCoinTexture(this, item.panel.badgeR, rank);
        item.panel.badgeImg.setTexture(coin.key).setDisplaySize(coin.size, coin.size);
      }
      item.panel.badgeText?.setText(`${rank}`).setColor(st.numColor).setStroke(st.stroke, item.panel.badgeText.style?.strokeThickness || 2);
      item.panel.badgeSup?.setText(ordinalSuffix(rank)).setColor(st.supColor).setStroke(st.stroke, item.panel.badgeSup.style?.strokeThickness || 1.5);
    });
  },

  _startTurnRollTimer(userId, durationMs = 15000) {
    this._stopTurnRollTimer();
    if (!this.playerPanels?.length) return;

    const uid = Number(userId);
    const activePanel = this.playerPanels.find(p => Number(p.userId) === uid);
    if (!activePanel) return;

    this._turnRollTimerState = {
      userId: uid,
      panel: activePanel,
      startedAt: performance.now(),
      durationMs: Math.max(3000, Number(durationMs) || 15000),
    };

    // Bật hào quang cho thẻ người đang tới lượt, làm dịu các thẻ khác
    this.playerPanels.forEach((p) => {
      const isActive = Number(p.userId) === uid;
      p.glowG?.setAlpha(p._ui.eliminationStamp ? 0 : (isActive ? 0.95 : 0.14));
      p.timerBarG?.setVisible(isActive);
      if (!isActive) p.timerBarG?.clear();
    });

    this._renderTurnRollTimerBar(activePanel, 1, 0);

    if (!this._onTurnRollTimerUpdate) {
      this._onTurnRollTimerUpdate = () => {
        const st = this._turnRollTimerState;
        if (!st || !st.panel?.timerBarG?.scene) return;
        const elapsed = performance.now() - st.startedAt;
        const ratio = Math.max(0, Math.min(1, 1 - elapsed / st.durationMs));
        this._renderTurnRollTimerBar(st.panel, ratio, elapsed);
      };
      this.events.on("update", this._onTurnRollTimerUpdate);
    }
  },

  _stopTurnRollTimer(keepGlow = false) {
    this._turnRollTimerState = null;
    if (this._onTurnRollTimerUpdate) {
      this.events.off("update", this._onTurnRollTimerUpdate);
      this._onTurnRollTimerUpdate = null;
    }
    (this.playerPanels || []).forEach((p) => {
      if (p.timerBarG?.scene) {
        p.timerBarG.clear();
        p.timerBarG.setVisible(false);
      }
      if (!keepGlow) p.glowG?.setAlpha(p._ui.eliminationStamp ? 0 : 0.18);
    });
  },

  _renderTurnRollTimerBar(panel, ratio, elapsedMs) {
    const g = panel?.timerBarG;
    const rect = panel?.timerBarRect;
    if (!g || !rect) return;

    const { x, y, w, h } = rect;
    const r = h / 2;

    g.clear();
    g.setVisible(true);

    // Track nền tối trong mờ
    g.fillStyle(0x0b1017, 0.88);
    g.fillRoundedRect(x, y, w, h, r);

    // Phần thời gian còn lại
    const clamped = Math.max(0, Math.min(1, ratio));
    const fillW = Math.max(0, (w - 2) * clamped);
    if (fillW > 1.5) {
      let fillColor = panel.color;
      let shineColor = panel.timerShine;
      let alpha = 0.96;

      if (clamped <= 0.5 && clamped > 0.25) {
        fillColor = 0xf5b31a;
        shineColor = 0xfff08a;
      } else if (clamped <= 0.25) {
        // Dưới 25% thời gian: đỏ cảnh báo nhấp nháy nhẹ
        fillColor = 0xff3b30;
        shineColor = 0xff9e8a;
        alpha = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(elapsedMs * 0.015));
      }

      const drawR = Math.min(r, fillW / 2);
      g.fillStyle(fillColor, alpha);
      g.fillRoundedRect(x + 1, y + 1, fillW, Math.max(2, h - 2), drawR);

      // Dải sáng bóng mỏng phía trên thanh fill
      g.fillStyle(shineColor, alpha * 0.55);
      g.fillRoundedRect(x + 1.5, y + 1.2, Math.max(1, fillW - 1), Math.max(1, (h - 2) * 0.42), drawR);
    }

    // Viền mảnh ánh kim bao ngoài track (giống ảnh mẫu CPVM)
    g.lineStyle(1.3, 0xe2e8f0, 0.65);
    g.strokeRoundedRect(x, y, w, h, r);
  },

  _setPlayerPanelAmounts(panel, cash, assets) {
    if (cash != null) fitPanelText(panel.statVal1, PANEL_NUMBER_FORMAT.format(cash), panel.valueWidth);
    if (assets != null) fitPanelText(panel.statVal2, PANEL_NUMBER_FORMAT.format(assets), panel.valueWidth);
  },

  updatePlayerPanel(playerId, name, stat1, stat2) {
    const p=this.playerPanels?.find(pp=>pp.id===playerId);
    if (!p) return;
    if (name != null) fitPanelText(p.nameText, name, p.nameWidth);
    this._setPlayerPanelAmounts(p, stat1, stat2);
  },

  createUI(minRatio) {
    const { width, height } = this.scale;
    const S = minRatio;

    // ── Turn counter — top center ──────────────────────────────────
    this._turnCounterText = this.add.text(width/2, 32*S, "—", {
      fontFamily: "Signika",
      fontSize: Math.floor(52*S) + "px",
      color: "#e8f4ff",
      fontStyle: "bold",
      stroke: "#001339ff",
      strokeThickness: Math.floor(6.5*S),
      shadow: { offsetX: 0, offsetY: 1, color: "#001339ff", blur: 7, fill: true }
    }).setOrigin(0.5, 0.5).setDepth(63);

    this._turnLabelText = this.add.text(width/2, 32*S+2, "LƯỢT", {
      fontFamily: "Signika",
      fontSize: Math.floor(42*S) + "px",
      color: "#e8f4ff",
      fontStyle: "bold",
      stroke: "#001339ff",
      strokeThickness: Math.floor(6*S),
      shadow: { offsetX: 0, offsetY: 1, color: "#001339ff", blur: 6, fill: true }
    }).setOrigin(0, 0.5).setDepth(63);

    this._turnCounterShadow = null; // không dùng nữa

    // ── Không đặt thanh cố định đè sát khung chat; mọi thông báo gom vào 1 dải banner nổi thoáng phía trên ──
    this._infoBarGfx = null;
    this._drawInfoBar = () => {};
    // Shim tương thích cho các lệnh gọi cũ (this.infoText.setText(...).setColor(...))
    this.infoText = {
      _color: "#ffffff",
      setText: (msg) => {
        const clean = String(msg || "").trim();
        if (clean && clean !== "⏳") {
          this._showToast?.(clean, this.infoText._color || "#ffffff", 1800);
        }
        return this.infoText;
      },
      setColor: (c) => {
        this.infoText._color = c || "#ffffff";
        return this.infoText;
      },
      setVisible: () => this.infoText,
    };

    // ── cellInfoText — ẩn ─────────────────────────────────────────
    this.cellInfoText = this.add.text(0, 0, "", {
      fontSize: "1px", color: "#00000000"
    }).setOrigin(0.5).setDepth(-1).setAlpha(0);
  },

  _syncSoloClock(clock) {
    if (!clock) return;
    this._soloDuel = { deadline: performance.now() + clock.remaining_ms };
    if (this._soloClockTimer) { try { this._soloClockTimer.remove(false); } catch {} this._soloClockTimer = null; }
    if (this._soloClockText) { try { this._soloClockText.destroy(); } catch {} this._soloClockText = null; }
  },

  _renderSoloClock() {
    // Đã bỏ hộp đếm giờ dưới "X LƯỢT" cho gọn mặt bàn
  },

  _updateTurnCounter(turnNumber) {
    if (!this._turnCounterText) return;
    const { width } = this.scale;
    const S   = this.minRatio || 1;
    const GAP = 6 * S;

    this._turnCounterText.setText(this._rollLimit ? this._rollCount + "/" + this._rollLimit : String(turnNumber));
    this._turnLabelText?.setText(this._rollLimit ? "LẦN TUNG" : "LƯỢT");
    if (this._quickDuel?.turnsPerPlayer) {
      const maxRounds = this._quickDuel.turnsPerPlayer;
      const round = Math.min(maxRounds, Math.ceil(turnNumber / 2));
      if (!this._quickRoundsText) {
        this._quickRoundsText = this.add.text(width / 2, 133 * S, "", {
          fontFamily: "Signika", fontSize: `${Math.max(12, Math.round(19 * S))}px`,
          fontStyle: "bold", color: "#dbf5ff", backgroundColor: "#102d54",
          padding: { x: 8, y: 3 },
        }).setOrigin(0.5).setDepth(65);
      }
      this._quickRoundsText.setText(`ĐẤU NHANH · VÒNG ${round}/${maxRounds} · CÒN ${maxRounds - round} SAU VÒNG NÀY`);
    }

    // Căn giữa cụm "số LƯỢT" theo width
    // Tổng width = số.width + gap + LƯỢT.width
    const numW   = this._turnCounterText.width;
    const lblW   = this._turnLabelText?.width || 0;
    const totalW = numW + GAP + lblW;
    const startX = width / 2 - totalW / 2;

    this._turnCounterText.setX(startX + numW / 2);
    if (this._turnLabelText) {
      this._turnLabelText.setX(startX + numW + GAP);
    }
  },

  _updateTurnInfo() {
    if (!this.gamePlayers || this.gamePlayers.length === 0) {
      return;
    }
    if (this.isMyTurn) {
      if (!this._isIntroRunning && !this.mustAnswerNext) {
        this._showToast?.("Lượt của bạn — Nhấn SPACE tung xúc xắc", "#fde047", 1700);
      }
      this._showQuickTurnTip();
    }
    this._updateDiceBubble();
  },

  _updateDiceBubble() {
    if (this._diceBubbleObjs) {
      this._diceBubbleObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this._diceBubbleObjs = null;
    }
    if (!this.currentTurnSocketId) return;

    const { width, height } = this.scale;
    const minRatio = Math.min(width / this.originalWidth, height / this.originalHeight);

    let sprite = null;
    if (this.socket?.id === this.currentTurnSocketId) {
      sprite = this.player;
    } else {
      sprite = this.otherPlayers[this.currentTurnSocketId];
    }
    if (!sprite) return;

    const sx = sprite.x;
    const sy = sprite.y - sprite.displayHeight * 0.7;

    const D = 50;
    const objs = [];
    const push = o => { objs.push(o); return o; };

    const txt = "Đổ xúc xắc";
    const fontSize = Math.floor(20 * minRatio);
    const pad = { x: 18, y: 10 };
    const bR = 8;
    const TIP_W = 9;
    const TIP_H = 9;

    const t = push(this.add.text(0, 0, txt, {
      fontFamily: "Signika", fontSize: fontSize + "px",
      color: "#111111", fontStyle: "bold",
    }).setOrigin(0.5, 0.5).setDepth(D + 2));

    const bW = t.width + pad.x * 2;
    const bH = t.height + pad.y * 2;
    const bX = sx - bW / 2;
    const bY = sy - bH - TIP_H;

    const g = push(this.add.graphics().setDepth(D + 1));

    // Nền trắng đậm, không border
    g.fillStyle(0xffffff, 0.9);
    g.fillRoundedRect(bX, bY, bW, bH, bR);

    // Tam giác chỉ xuống ở giữa đáy — cùng màu nền, liền mạch
    const tipX = sx;
    const tipBaseY = bY + bH;
    g.fillStyle(0xffffff, 0.95);
    g.fillTriangle(
      tipX - TIP_W, tipBaseY,
      tipX + TIP_W, tipBaseY,
      tipX,         tipBaseY + TIP_H
    );

    t.setPosition(bX + bW / 2, bY + bH / 2);

    this._diceBubbleObjs = objs;
  },

  _fadeOutDiceBubble(duration = 280) {
    if (!this._diceBubbleObjs) return;
    const objs = this._diceBubbleObjs;
    this._diceBubbleObjs = null;
    this.tweens.add({
      targets: objs.filter(o => o?.active),
      alpha: 0,
      y: "-=8",
      duration,
      ease: "Quad.easeOut",
      onComplete: () => {
        objs.forEach(o => { try { o?.destroy(); } catch (e) {} });
      },
    });
  }

  /**
   * Bubble tiền thuê — copy y chang _updateDiceBubble
   * Chỉ đổi: text content + màu chữ
   * owner → xanh #2a9444 | payer → đỏ #e05030
   */,

  _showRentMoneyBubble(sprite, amountText, role = "owner") {
    const { width, height } = this.scale;
    const minRatio = Math.min(width / this.originalWidth, height / this.originalHeight);

    if (!sprite) return;

    const sx = sprite.x;
    const sy = sprite.y - sprite.displayHeight * 0.7;

    const D = 290;
    const objs = [];
    const push = o => { objs.push(o); return o; };

    // ── Chỉ đổi màu chữ, giữ nguyên mọi thứ khác ────────────────
    const txtColor = role === "owner" ? "#2a9444" : "#e05030";

    // === Copy y chang _updateDiceBubble từ đây ===
    const fontSize = Math.floor(20 * minRatio);
    const pad = { x: 18, y: 10 };
    const bR = 8;
    const TIP_W = 9;
    const TIP_H = 9;

    const t = push(this.add.text(0, 0, amountText, {
      fontFamily: "Signika", fontSize: fontSize + "px",
      color: txtColor, fontStyle: "bold",
    }).setOrigin(0.5, 0.5).setDepth(D + 2));

    const bW = t.width + pad.x * 2;
    const bH = t.height + pad.y * 2;
    const bX = sx - bW / 2;
    const bY = sy - bH - TIP_H;

    const g = push(this.add.graphics().setDepth(D + 1));

    // Nền trắng đậm, không border — y chang _updateDiceBubble
    g.fillStyle(0xffffff, 0.9);
    g.fillRoundedRect(bX, bY, bW, bH, bR);

    // Tam giác chỉ xuống ở giữa đáy — y chang _updateDiceBubble
    const tipX     = sx;
    const tipBaseY = bY + bH;
    g.fillStyle(0xffffff, 0.95);
    g.fillTriangle(
      tipX - TIP_W, tipBaseY,
      tipX + TIP_W, tipBaseY,
      tipX,         tipBaseY + TIP_H
    );

    t.setPosition(bX + bW / 2, bY + bH / 2);
    // === Hết phần copy ===

    // Tự destroy sau 2s + bay lên nhẹ
    this.time.delayedCall(2000, () => {
      this.tweens.add({
        targets: [g, t],
        alpha: 0,
        y: `-=${18 * minRatio}`,
        duration: 300,
        ease: "Sine.easeIn",
        onComplete: () => objs.forEach(o => { try { o?.destroy(); } catch(e){} })
      });
    });
  },

  _showTurnBanner(message, color="#ffffff") {
    const { width, height } = this.scale;
    const minRatio=Math.min(width/this.originalWidth, height/this.originalHeight);
    if (this._turnBanner) { try{this._turnBanner.destroy();}catch(e){} this._turnBanner=null; }
    const banner=this.add.text(width/2, height*0.42, message, {
      fontFamily:"Signika", fontSize:Math.floor(36*minRatio)+"px",
      color, fontStyle:"bold", stroke:"#000000", strokeThickness:5,
      shadow:{offsetX:2,offsetY:3,color:"#000000",blur:6,fill:true}
    }).setOrigin(0.5).setDepth(100).setAlpha(0);
    this._turnBanner=banner;
    this.tweens.add({
      targets:banner, alpha:{from:0,to:1}, y:{from:height*0.46,to:height*0.42}, duration:350,
      onComplete: () => {
        this.time.delayedCall(2200, () => {
          if (!banner?.active) return;
          this.tweens.add({ targets:banner, alpha:0, duration:400, onComplete:()=>{try{banner.destroy();}catch(e){}} });
        });
      }
    });
  },

  _calculateInvestedAmount(userId) {
    if (!userId || !this.cellStates) return 0;
    let invested = 0;
    Object.values(this.cellStates).forEach(cell => {
      if (cell.owner_user_id === userId) {
        invested += (cell.total_invested ?? cell.build_cost ?? 0);
      }
    });
    return invested;
  },

  _updatePlayerStatsInUI() {
    this._refreshPlayerPanelsFromGameState();
  },

  _showBoardHudChatBubble(userId, text) {
    const uid = Number(userId);
    const panel = (this.playerPanels || []).find(p => Number(p.userId) === uid);
    const anchor = panel?.chatBubbleAnchor;
    if (!anchor) return;

    this._hudChatBubbles = this._hudChatBubbles || new Map();
    const prev = this._hudChatBubbles.get(uid);
    if (prev) {
      try { prev.timer?.remove(false); } catch (_) {}
      try { prev.container?.destroy(); } catch (_) {}
      this._hudChatBubbles.delete(uid);
    }

    const r = this.minRatio || 1;
    const maxTextW = Math.round(280 * r);
    const padX = Math.round(22 * r);
    const padY = Math.round(13 * r);
    const arrowW = Math.round(11 * r);
    const arrowH = Math.round(16 * r);

    const displayMsg = String(text || "").trim().slice(0, 90);
    if (!displayMsg) return;

    const txt = this.add.text(0, 0, displayMsg, {
      fontFamily: "Signika",
      fontSize: Math.max(17, Math.round(23 * r)) + "px",
      fontStyle: "bold",
      color: "#ffffff",
      stroke: "#061529",
      strokeThickness: 3,
      align: "center",
      wordWrap: { width: maxTextW, useAdvancedWrap: true },
    }).setOrigin(0.5);

    const bw = Math.max(Math.round(130 * r), Math.ceil(txt.width) + padX * 2);
    const bh = Math.max(Math.round(54 * r), Math.ceil(txt.height) + padY * 2);
    const rad = Math.round(12 * r);

    // Đặt tâm bong bóng bên phải (nếu player góc trái) hoặc bên trái (nếu player góc phải)
    const cx = anchor.isLeft ? (anchor.x + arrowW + bw / 2) : (anchor.x - arrowW - bw / 2);
    const cy = anchor.y;

    const g = this.add.graphics();
    // Nền xanh dương trong suốt giống ảnh mẫu
    g.fillStyle(0x0b2545, 0.76);
    g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, rad);
    g.lineStyle(1.4, 0x62b0f5, 0.55);
    g.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, rad);

    // Mũi tên nhỏ chỉ về phía thẻ avatar của người chat
    g.fillStyle(0x0b2545, 0.88);
    if (anchor.isLeft) {
      g.fillTriangle(-bw / 2, -arrowH / 2, -bw / 2, arrowH / 2, -bw / 2 - arrowW, 0);
    } else {
      g.fillTriangle(bw / 2, -arrowH / 2, bw / 2, arrowH / 2, bw / 2 + arrowW, 0);
    }

    const container = this.add.container(cx, cy, [g, txt])
      .setDepth(245)
      .setAlpha(0)
      .setScale(0.86);

    this.tweens.add({
      targets: container,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 180,
      ease: "Back.easeOut",
    });

    const timer = this.time.delayedCall(4200, () => {
      if (!container?.active) return;
      this.tweens.add({
        targets: container,
        alpha: 0,
        duration: 320,
        onComplete: () => {
          try { container.destroy(); } catch (_) {}
          if (this._hudChatBubbles?.get(uid)?.container === container) {
            this._hudChatBubbles.delete(uid);
          }
        },
      });
    });

    this._hudChatBubbles.set(uid, { container, timer });
  },

  _showBoardCharacterEmoji(userId, emojiId, sticker) {
    const uid = Number(userId);
    const myUid = Number(this._myUserId());
    let targetSprite = null;
    if (uid === myUid && this.player?.active) {
      targetSprite = this.player;
    } else {
      const opKey = Object.keys(this.otherPlayers || {}).find(
        k => Number(this.otherPlayers[k]?.user_id) === uid
      );
      if (opKey && this.otherPlayers[opKey]?.active) {
        targetSprite = this.otherPlayers[opKey];
      }
    }
    if (!targetSprite) return;
    showCharacterEmojiBubble(this, {
      userId: uid,
      emojiId,
      sticker,
      targetSprite,
      offsetX: 0,
      offsetY: -178 * (this.minRatio || 1),
      depth: 245,
      size: Math.max(58, Math.round(74 * (this.minRatio || 1))),
    });
  },

  _buildGameChat(width, height) {
    const BTN_SIZE  = 80;
    const LABEL_H   = 18;
    const GAP       = 0;
    const TOTAL_H   = BTN_SIZE + GAP + LABEL_H;
    const PAD_V     = 8;
    const PAD_R     = 7  ;
    const D         = 55;

    const centerY   = height / 2;
    const iconY     = centerY - (LABEL_H + GAP) / 2;
    const labelY    = iconY + BTN_SIZE / 2 + GAP;

    // Icon căn giữa theo chiều ngang của nền
    // Nền bắt đầu từ x=0, rộng đủ bao icon
    const bgH   = TOTAL_H + PAD_V * 2;
    const bgW   = BTN_SIZE + PAD_R;  // đủ bao toàn bộ icon
    const btnX  = bgW / 2;           // icon căn giữa nền

    // ── Nền — bám viền trái, bo góc phải ──────────────────────────
    const bgG = this.add.graphics().setDepth(D - 1);
    bgG.fillStyle(0x2a363d, 0.9);
    bgG.fillRoundedRect(0, centerY - bgH / 2, bgW, bgH, { tl: 0, tr: 14, bl: 0, br: 14 });

    // ── Icon ──────────────────────────────────────────────────────
    const icon = this.add.image(btnX, iconY, "chat_btn")
      .setDisplaySize(BTN_SIZE, BTN_SIZE)
      .setDepth(D)
      .setInteractive({ cursor: "pointer" });

    // ── Label sát icon ────────────────────────────────────────────
    const label = this.add.text(btnX, labelY, "Chat", {
      fontFamily: "Signika", fontSize: "14px", color: "#dff8ff",
      fontStyle: "bold", stroke: "#111111", strokeThickness: 3,
    }).setOrigin(0.5, 0.5).setDepth(D + 1);

    icon.on("pointerover",  () => icon.setTint(0xddddff));
    icon.on("pointerout",   () => icon.clearTint());
    icon.on("pointerdown",  () => this._toggleGameChatPanel(width, height));

    // ── Badge số lượng tin nhắn chưa đọc trên icon Chat ──────────────
    const badgeX = btnX + BTN_SIZE / 2 - 8;
    const badgeY = iconY - BTN_SIZE / 2 + 10;
    const badgeG = this.add.graphics().setDepth(D + 3).setVisible(false);
    const badgeTxt = this.add.text(badgeX, badgeY, "0", {
      fontFamily: "Signika", fontSize: "12px", color: "#ffffff", fontStyle: "bold",
      stroke: "#7f1d1d", strokeThickness: 2,
    }).setOrigin(0.5, 0.5).setDepth(D + 4).setVisible(false);
    this._gameChatBadgeG = badgeG;
    this._gameChatBadgeTxt = badgeTxt;
    this._gameChatBadgePos = { x: badgeX, y: badgeY };

    this._gameChatBtnObjs = [bgG, icon, label, badgeG, badgeTxt];

    // ── Thanh Chat Dưới Giữa Màn Hình (chuẩn phong cách CPVM) ──────
    this._matchChatBar?.destroy();
    this._matchChatBar = createMatchChatBar({
      socket: this.socket,
      myUserId: this._myUserId(),
      containerId: "root-game",
    });

    // ── Lắng nghe chat:game:message liên tục ngay cả khi chưa mở hộp chat ──
    this._gameChatHistory = [];
    this._gameChatUnread = 0;
    this._gameChatHistoryFetched = false;

    if (this._onGameChatMsg) this.socket?.off("chat:game:message", this._onGameChatMsg);
    if (this._onGameChatHist) this.socket?.off("chat:game:history", this._onGameChatHist);

    this._onGameChatMsg = (data) => {
      if (!data) return;
      this._gameChatHistory.push({
        user_id: data.user_id,
        name: data.name,
        message: data.message,
        sticker: data.sticker,
        time: data.time,
      });
      if (this._gameChatHistory.length > 200) this._gameChatHistory.shift();
      this._matchChatBar?.appendMessage(data);

      if (!this._gameChatPanelOpen && Number(data.user_id) !== Number(this._myUserId())) {
        this._gameChatUnread = (this._gameChatUnread || 0) + 1;
        this._updateGameChatBadge(true);
      }

      // Nếu tin nhắn có mã Emoji [e:1..50] -> hiện bong bóng cảm xúc trên đầu & bám theo nhân vật trên bàn cờ
      const eid = extractEmojiId(data.message);
      if (eid || data.sticker) {
        this._showBoardCharacterEmoji(data.user_id, eid, data.sticker);
      }

      // Nếu tin nhắn có nội dung chữ -> hiện bong bóng chat cạnh thẻ avatar/HUD của người đó
      const cleanText = data.sticker ? "" : String(data.message || "").replace(/\[e:\d{1,2}\]/g, "").trim();
      if (cleanText) {
        this._showBoardHudChatBubble(data.user_id, cleanText);
      }
    };

    this._onGameChatHist = (history) => {
      if (!Array.isArray(history)) return;
      if (!this._gameChatHistory?.length) {
        this._gameChatHistory = history.slice(-200);
        this._matchChatBar?.setHistory(this._gameChatHistory);
      }
    };

    this.socket?.on("chat:game:message", this._onGameChatMsg);
    this.socket?.on("chat:game:history", this._onGameChatHist);

    // ── Nút Cài Đặt Âm Thanh / Nhạc Nền ngay phía trên nút Chat ──────────
    if (this.textures.exists("icon_setting")) {
      const gearX = 36;
      const gearY = centerY - bgH / 2 - 36;
      const gearBtn = this.add.image(gearX, gearY, "icon_setting")
        .setDisplaySize(50, 50)
        .setDepth(D + 2)
        .setInteractive({ useHandCursor: true });
      gearBtn.on("pointerover", () => gearBtn.setTint(0xddddff));
      gearBtn.on("pointerout",  () => gearBtn.clearTint());
      gearBtn.on("pointerdown", () => this._toggleBoardSettingsBar(gearX, gearY));
      this._gameChatBtnObjs.push(gearBtn);
    }

    // ── Nút Micro nhanh ngay phía dưới nút Chat (đồng bộ chuẩn với nút mic trong Chat) ──
    const micX = 36;
    const micY = centerY + bgH / 2 + 36;
    const micR = 24;
    const micG = this.add.graphics().setDepth(D + 2);
    const micImg = this.add.image(micX, micY, "icon_mic")
      .setDisplaySize(46, 46).setDepth(D + 3);
    let micHover = false;

    const drawQuickMic = (snap = voiceChat.getSnapshot()) => {
      if (!micG?.active) return;
      const on = !!snap?.micEnabled;
      const speaking = on && !!snap?.isSpeaking;
      micG.clear();

      if (micImg?.active) {
        const sc = (micHover ? 1.1 : 1) * (speaking ? 1.06 : 1);
        const targetKey = on ? "icon_mic" : getGrayscaleTexture(this, "icon_mic");
        if (micImg.texture?.key !== targetKey) micImg.setTexture(targetKey);
        micImg.setDisplaySize(46 * sc, 46 * sc);
        micImg.clearTint();
        micImg.setAlpha(on ? 1 : 0.92);
      }
    };

    const micZone = this.add.zone(micX, micY, micR * 2.2, micR * 2.2)
      .setDepth(D + 5).setInteractive({ useHandCursor: true });
    micZone.on("pointerover", () => { micHover = true; drawQuickMic(); });
    micZone.on("pointerout",  () => { micHover = false; drawQuickMic(); });
    micZone.on("pointerdown", () => { voiceChat.toggleMic(); });

    if (this._unsubVoiceHud) { try { this._unsubVoiceHud(); } catch {} }
    this._unsubVoiceHud = voiceChat.onStateChange((snap) => drawQuickMic(snap));
    drawQuickMic();
    this._gameChatBtnObjs.push(micG, micImg, micZone);

    this._gameChatPanelOpen = false;
  },

  _updateGameChatBadge(animate = false) {
    const g = this._gameChatBadgeG;
    const txt = this._gameChatBadgeTxt;
    const pos = this._gameChatBadgePos;
    if (!g || !txt || !pos) return;

    const count = Number(this._gameChatUnread || 0);
    g.clear();
    if (count <= 0) {
      g.setVisible(false);
      txt.setVisible(false);
      return;
    }

    const label = count > 99 ? "99+" : String(count);
    const rx = label.length >= 3 ? 14 : label.length === 2 ? 12 : 10.5;
    const ry = 10.5;
    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(pos.x + 1, pos.y + 2, rx * 2, ry * 2);
    g.fillStyle(0xef4444, 1);
    g.fillEllipse(pos.x, pos.y, rx * 2, ry * 2);
    g.lineStyle(2, 0xffffff, 0.96);
    g.strokeEllipse(pos.x, pos.y, rx * 2, ry * 2);
    g.setVisible(true);

    txt.setText(label).setPosition(pos.x, pos.y - 0.5).setVisible(true);
    if (animate) {
      txt.setScale(1.35);
      this.tweens.add({
        targets: txt,
        scaleX: 1,
        scaleY: 1,
        duration: 200,
        ease: "Back.easeOut",
      });
    }
  },

  _showQuickTurnTip() {
    const guide = this._quickGuide;
    if (!guide || this._isIntroRunning || this.mustAnswerNext || this._quickGuideTip) return;
    let hint;
    if (!guide.shown.has("roll")) {
      guide.shown.add("roll");
      hint = "Bấm xúc xắc hoặc phím Space để tung. Mỗi bên có 8 lượt.";
      try { localStorage.setItem(guide.key, "1"); } catch {}
    } else if (!guide.shown.has("rent")) {
      const uid = Number(this._myUserId());
      const boardLength = this.boardPath.length;
      const me = this.gamePlayers.find(player => Number(player.user_id) === uid);
      const ahead = Array.from({ length: 11 }, (_, i) => (Number(this.currentIndex || 0) + i + 2) % boardLength);
      const risky = ahead.some(index => {
        const cell = this.cellStates?.[index];
        return cell?.owner_user_id && Number(cell.owner_user_id) !== uid
          && (Number(cell.level) >= 2 || Number(me?.cash || 0) < 35000);
      });
      if (risky) {
        guide.shown.add("rent");
        hint = "Có tinh cầu của đối thủ phía trước. Hãy xem Tarot phòng thủ trước khi tung.";
      }
    }
    if (!hint) return;
    const { width, height } = this.scale;
    this._quickGuideTip = this.add.text(width / 2, height - 110, `${hint}  ×`, {
      fontFamily: "Signika", fontSize: "15px", color: "#fff5d5", backgroundColor: "#183657",
      padding: { x: 13, y: 7 }, align: "center", wordWrap: { width: 410 },
    }).setOrigin(0.5).setDepth(75).setInteractive({ useHandCursor: true });
    this._quickGuideTip.once("pointerup", () => this._closeQuickGuide());
    this._quickGuideTimer = this.time.delayedCall(6500, () => this._closeQuickGuide());
  },

  _closeQuickGuide() {
    this._quickGuideTimer?.remove(false);
    this._quickGuideTimer = null;
    this._quickGuideTip?.destroy();
    this._quickGuideTip = null;
  },

  _toggleBoardSettingsBar(gearX, gearY) {
    if (this._boardSettingsBar) {
      this._boardSettingsBar.forEach(o => { try { o?.destroy(); } catch (e) {} });
      this._boardSettingsBar = null;
      return;
    }

    const ICON_SIZE = 44;
    const GAP = 10;
    const PAD = 8;
    const D = 250;
    const barW = PAD * 2 + ICON_SIZE * 2 + GAP;
    const barH = ICON_SIZE + PAD * 2;
    const barX = gearX + 32;
    const barY = gearY - barH / 2;

    const objs = [];
    const push = (o) => { objs.push(o); return o; };

    const bg = push(this.add.graphics().setDepth(D));
    bg.fillStyle(0x0b172e, 0.92);
    bg.fillRoundedRect(barX, barY, barW, barH, barH / 2);
    bg.lineStyle(1.5, 0x38bdf8, 0.75);
    bg.strokeRoundedRect(barX, barY, barW, barH, barH / 2);

    ["icon_sound", "icon_music"].forEach((key, i) => {
      const ix = barX + PAD + ICON_SIZE / 2 + i * (ICON_SIZE + GAP);
      const iy = gearY;
      const isMusicBtn = key === "icon_music";
      const img = push(this.add.image(ix, iy, key)
        .setDisplaySize(ICON_SIZE, ICON_SIZE)
        .setDepth(D + 1)
        .setInteractive({ useHandCursor: true }));

      const drawState = () => {
        const active = isMusicBtn ? isMusicEnabled() : isSoundEnabled();
        const texKey = active ? key : getGrayscaleTexture(this, key);
        img.setTexture(texKey).setDisplaySize(ICON_SIZE, ICON_SIZE);
        img.clearTint();
        img.setAlpha(1);
      };
      drawState();

      img.on("pointerdown", () => {
        if (isMusicBtn) setMusicEnabled(this, !isMusicEnabled());
        else setSoundEnabled(this, !isSoundEnabled());
        drawState();
      });
    });

    this._boardSettingsBar = objs;
  },

  _toggleGameChatPanel(width, height) {
    if (this._gameChatPanelOpen) {
      this._destroyGameChatPanel();
    } else {
      this._openGameChatPanel(width, height);
    }
  },

  _openGameChatPanel(width, height) {
    this._gameChatPanelOpen = true;
    this._gameChatUnread = 0;
    this._updateGameChatBadge(false);

    const PANEL_W = Math.min(320, Math.floor(width * 0.26));
    const PANEL_H = 320;
    const PANEL_X = 14 + 72 + 10; // bên phải nút chat
    const PANEL_Y = height / 2 - PANEL_H / 2;
    const D       = 60;

    const objs = [];
    const push  = o => { objs.push(o); return o; };

    // ── Nền panel ─────────────────────────────────────────────────
    const bg = push(this.add.graphics().setDepth(D));
    bg.fillStyle(0x041428, 0.92);
    bg.fillRoundedRect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 10);
    bg.lineStyle(1.5, 0x2255aa, 0.7);
    bg.strokeRoundedRect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 10);

    // ── Tiêu đề ───────────────────────────────────────────────────
    const TAB_H = 32;
    const tabBg = push(this.add.graphics().setDepth(D + 1));
    tabBg.fillStyle(0x0a2040, 1);
    tabBg.fillRoundedRect(PANEL_X, PANEL_Y, PANEL_W, TAB_H, { tl: 10, tr: 10, bl: 0, br: 0 });
    tabBg.lineStyle(1, 0x2255aa, 0.5);
    tabBg.strokeRoundedRect(PANEL_X, PANEL_Y, PANEL_W, TAB_H, { tl: 10, tr: 10, bl: 0, br: 0 });

    push(this.add.text(PANEL_X + PANEL_W / 2, PANEL_Y + TAB_H / 2, "Chat Trong Trận", {
      fontFamily: "Signika", fontSize: "14px", color: "#aaddff", fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 2));

    // ── Nút đóng X — nhô ra góc trên phải giống LobbyScene ────────
    const closeR  = 18;
    const closeX  = PANEL_X + PANEL_W;
    const closeY  = PANEL_Y;
    const closeBtn = push(this.add.image(closeX, closeY, "close_btn")
      .setDisplaySize(closeR * 2.2, closeR * 2.2).setDepth(D + 5)
      .setInteractive({ cursor: "pointer" }));
    const closeZone = push(this.add.zone(closeX, closeY, closeR * 2.6, closeR * 2.6)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 6));
    closeBtn.on("pointerover",  () => closeBtn.setAlpha(0.8));
    closeBtn.on("pointerout",   () => closeBtn.setAlpha(1));
    closeZone.on("pointerdown", () => this._destroyGameChatPanel());

    // ── ChatWidget channel "game" ──────────────────────────────────
    this._gameChat?.destroy();
    this._gameChat = new ChatWidget(this, {
      channel:   "game",
      socket:    this.socket,
      depth:     D + 1,
      myId:      this._myUserId(),
      enableMic: true,
    });
    this._gameChat.build(PANEL_X, PANEL_Y + TAB_H, PANEL_W, PANEL_H - TAB_H);
    this._gameChat.addSystemMessage("Chat trong trận — Chúc vui!");

    // Hiển thị lại các tin nhắn đã nhận trước đó (kể cả lúc đóng chat)
    const myUid = Number(this._myUserId());
    (this._gameChatHistory || []).forEach(d => {
      const isMe = myUid && Number(d.user_id) === myUid;
      const message = d.sticker ? `✦ ${d.sticker.name}` : d.message;
      const label = isMe ? `[Bạn] ${message}` : `[${d.name}] ${message}`;
      this._gameChat._appendLine(label, isMe ? "#aaddff" : "#ffffff", d.time);
    });

    this._gameChatPanelObjs = objs;
  },

  _destroyGameChatPanel() {
    this._gameChatPanelOpen = false;
    this._gameChat?.destroy();
    this._gameChat = null;
    this._gameChatPanelObjs?.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._gameChatPanelObjs = [];
  },

  _toggleDemoPanel() {
    if (this._demoPanelObjs && this._demoPanelObjs.length > 0) {
      this._closeDemoPanel();
    } else {
      this._openDemoPanel();
    }
  },

  _closeDemoPanel() {
    if (!this._demoPanelObjs) return;
    this._demoPanelObjs.forEach(o => { try { o?.destroy(); } catch (e) {} });
    this._demoPanelObjs = [];
  },

  _demoRollToCell(targetCell) {
    if (!this._isDemoMode || !this.socket?.connected) return;
    if (!this.isMyTurn || !this.canRoll) {
      this._showToast("⏳ Chỉ dùng được khi đang tới lượt tung xúc xắc của bạn!", "#ffaa44", 2200);
      return;
    }
    const idx = Number(targetCell);
    if (!Number.isInteger(idx) || idx < 0 || idx >= (this.boardPath?.length || 37)) {
      this._showToast("❌ Số ô không hợp lệ trên bản đồ này!", "#ff5555", 2000);
      return;
    }
    this.canRoll = false;
    this.powerDice?.hide();
    playBoardDiceSound(this);
    this.socket.emit("game:demo_roll_to", {
      room_id: this.gameRoomId,
      target_cell: idx,
    });
  },

  _openDemoPanel() {
    if (!this._isDemoMode) return;
    this._closeDemoPanel();
    const { width } = this.scale;
    const S = this.minRatio || 1;
    const D = 500;
    this._demoPanelObjs = [];
    const push = (o) => { this._demoPanelObjs.push(o); return o; };

    const { monster, teacher, chest, size } = this.mapLayout;
    const items = [
      { label: `👹 Ô ${monster} Quái Vật`, color: 0xdc2626, fn: () => this._demoRollToCell(monster) },
      { label: `👨‍🏫 Ô ${teacher} Thầy Giáo`, color: 0x2563eb, fn: () => this._demoRollToCell(teacher) },
      { label: `💎 Ô ${chest} Kho Báu`, color: 0xd97706, fn: () => this._demoRollToCell(chest) },
      { label: "🏁 Ô 0 START", color: 0x16a34a, fn: () => this._demoRollToCell(0) },
      { label: "🎯 Ô Bất Kỳ...",    color: 0x7c3aed, fn: () => {
        const val = window.prompt(`Nhập số ô muốn đi tới (0 - ${size - 1})`, String(monster));
        if (val !== null && val.trim() !== "") this._demoRollToCell(Number(val.trim()));
      }},
      { label: "⚡ Đầy 100 Nộ",     color: 0x0891b2, fn: () => {
        if (!this.socket?.connected) return;
        this.socket.emit("game:demo_fill_energy", { room_id: this.gameRoomId });
        this._showToast("⚡ Đã nạp đầy 100 Nộ!", "#38bdf8", 1600);
      }},
      { label: "✕ Đóng (F9)",       color: 0x475569, fn: () => this._closeDemoPanel() },
    ];

    const BTN_W = 122 * S, BTN_H = 34 * S, GAP = 8 * S, PAD = 12 * S;
    const PW = items.length * BTN_W + (items.length - 1) * GAP + PAD * 2;
    const PH = 72 * S;
    const PCX = width / 2;
    const PCY = 58 * S;

    const bg = push(this.add.graphics().setDepth(D));
    bg.fillStyle(0x0b1222, 0.92);
    bg.fillRoundedRect(PCX - PW / 2, PCY - PH / 2, PW, PH, 14 * S);
    bg.lineStyle(2 * S, 0x38bdf8, 0.85);
    bg.strokeRoundedRect(PCX - PW / 2, PCY - PH / 2, PW, PH, 14 * S);

    push(this.add.text(PCX, PCY - PH / 2 + 12 * S, "🎛 CHẾ ĐỘ DEMO BÁO CÁO (Phím F9 để bật/tắt)", {
      fontFamily: "Signika", fontSize: Math.max(10, Math.floor(11.5 * S)) + "px",
      color: "#7dd3fc", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D + 1));

    const startX = PCX - PW / 2 + PAD + BTN_W / 2;
    const btnY = PCY + 11 * S;
    items.forEach((it, i) => {
      const bx = startX + i * (BTN_W + GAP);
      const g = push(this.add.graphics().setDepth(D + 1));
      g.fillStyle(it.color, 1);
      g.fillRoundedRect(bx - BTN_W / 2, btnY - BTN_H / 2, BTN_W, BTN_H, 8 * S);
      g.lineStyle(1.5 * S, 0xffffff, 0.55);
      g.strokeRoundedRect(bx - BTN_W / 2, btnY - BTN_H / 2, BTN_W, BTN_H, 8 * S);

      push(this.add.text(bx, btnY, it.label, {
        fontFamily: "Signika", fontSize: Math.max(10, Math.floor(11.5 * S)) + "px",
        color: "#ffffff", fontStyle: "bold", stroke: "#000000", strokeThickness: 2
      }).setOrigin(0.5).setDepth(D + 2));

      const z = push(this.add.zone(bx, btnY, BTN_W, BTN_H).setDepth(D + 3).setInteractive({ useHandCursor: true }));
      z.on("pointerdown", () => it.fn());
    });
  },

  _getSpriteByUserId(userId) {
    const uid = Number(userId);
    if (Number(this._myUserId()) === uid) return this.player;
    const sid = Object.keys(this.otherPlayers || {}).find(s => {
      const op = this.otherPlayers[s];
      return Number(op?._userId) === uid || Number(op?.user_id) === uid;
    });
    return sid ? this.otherPlayers[sid] : null;
  }

  /** Lấy vị trí trung tâm panel của player theo userId */,

  _getPlayerPanelPos(userId) {
    if (!this.playerPanels) return null;
    const panel = this.playerPanels.find(p => p.userId === userId);
    if (!panel) return null;
    // statVal1 là text tiền mặt trong panel
    const ref = panel.statVal1 || panel._ui?.statVal1;
    if (ref) return { x: ref.x, y: ref.y };
    return null;
  }

  /**
   * Số tiền nổi lên trên đầu nhân vật rồi bay lên mờ dần
   * @param {number} x - vị trí x
   * @param {number} y - vị trí y bắt đầu
   * @param {string} text - "+500K" hoặc "-500K"
   * @param {string} color - "#ff3333" hoặc "#44ff88"
   */
};
