// =============================================================================
// src/scenes/room/RoomSlotRenderer.js — Extracted RoomScene Module
// =============================================================================
import { getActiveProfile } from "../../server/utils/playerData.js";
import { setCharacterWing } from "../../utils/wingAnimation.js";
import { SERVER_URL } from "../../config.js";
import ChatWidget from "../components/ChatWidget.js";
import { showCharacterEmojiBubble } from "../../utils/emojiBubble.js";
import PlayerProfilePanel from "../components/PlayerProfilePanel.js";
import voiceChat from "../../utils/voiceChatManager.js";
import { setupClickSound, playOutSound, isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled } from "../../utils/clickSound.js";
import { createCandyPillButton } from "../../utils/candyButton.js";
import { drawCreamBoxPanel, drawCreamModalPanel, applyFolderTabStyle } from "../../utils/creamPanel.js";
import { getGrayscaleTexture } from "../../utils/settingsBar.js";

export const RoomSlotRendererMethods = {
  _preloadPlayerSkins(players, onDone) {
    const toLoad = [];

    players.forEach(p => {
      if (!p?.character_name || p.character_name === "Unknown" || !p.skin_id) return;
      const name       = p.character_name;
      const skinNumber = p.skin_id;
      const image      = name + "_" + skinNumber;
      const frameKey0  = `${name}_${skinNumber}_idle_000`;

      if (!this.textures.exists(frameKey0)) {
        for (let i = 0; i < 18; i++) {
          const num  = String(i).padStart(3, "0");
          const key  = `${name}_${skinNumber}_idle_${num}`;
          const path = `assets/characters/${name}/${image}/PNG/PNG Sequences/Idle Blinking/0_${name}_Idle Blinking_${num}.png`;
          toLoad.push({ key, path });
        }
      }

      // Preload background nếu có active_bg_id
      if (p.active_bg_id && p.active_bg_path) {
        const bgKey = `bg_${p.active_bg_id}`;
        if (!this.textures.exists(bgKey)) {
          // Đảm bảo path đầy đủ (DB lưu chỉ tên file)
          const bgPath = p.active_bg_path.startsWith("assets/")
            ? p.active_bg_path
            : `assets/ui/backgrounds/${p.active_bg_path}`;
          toLoad.push({ key: bgKey, path: bgPath });
        }
      }
    });

    // Dedupe theo key trước khi load
    const uniqueLoad = [];
    const seenKeys = new Set();
    toLoad.forEach(item => {
      if (!seenKeys.has(item.key)) { seenKeys.add(item.key); uniqueLoad.push(item); }
    });

    if (uniqueLoad.length === 0) { onDone(); return; }

    const pendingKeys = new Set(uniqueLoad.map(t => t.key));
    const onComplete = (key) => {
      if (!pendingKeys.has(key)) return;
      pendingKeys.delete(key);
      if (pendingKeys.size === 0) {
        this.load.off("filecomplete", onComplete);
        this.load.off("loaderror",    onError);
        onDone();
      }
    };
    const onError = (fileObj) => {
      onComplete(fileObj?.key || fileObj);
    };
    this.load.on("filecomplete", onComplete);
    this.load.on("loaderror",    onError);
    uniqueLoad.forEach(({ key, path }) => this.load.image(key, path));
    this.load.start();
  }

  /** Tạo animation key idle nếu chưa có */,

  _ensureIdleAnim(name, skinNumber) {
    const animKey = `${name}_${skinNumber}_idle`;
    if (this.anims.exists(animKey)) return animKey;

    const frames = [];
    for (let i = 0; i < 18; i++) {
      const num = String(i).padStart(3, "0");
      const key = `${name}_${skinNumber}_idle_${num}`;
      if (this.textures.exists(key)) frames.push({ key });
    }
    if (frames.length === 0) return null;

    this.anims.create({
      key:       animKey,
      frames,
      frameRate: 12,
      repeat:    -1,
    });
    return animKey;
  },

  _rebuildPlayerSlots() {
    this._slots.forEach(slot => { try { slot?.destroy(); } catch(e){} });
    this._slots = [];
    this._slotAnchors = {};

    const { width, height } = this.scale;
    const slotH = Math.floor(height * 0.37);
    const topY  = this._isTeam ? 132 : 118;
    const cy    = topY + slotH / 2;

    const safeW = width - 56;
    const gap   = 16;
    let slotW;
    let positions = [];

    if (this._isTeam) {
      const midGap = 54;
      const gapInTeam = 14;
      slotW = Math.floor((safeW - midGap - gapInTeam * 2) / 4);

      const leftRightEdge = width / 2 - midGap / 2;
      const left2 = leftRightEdge - slotW / 2;
      const left1 = leftRightEdge - slotW - gapInTeam - slotW / 2;

      const rightLeftEdge = width / 2 + midGap / 2;
      const right1 = rightLeftEdge + slotW / 2;
      const right2 = rightLeftEdge + slotW + gapInTeam + slotW / 2;

      positions = [left1, left2, right1, right2];

      // Header ĐỘI XANH (trái) & ĐỘI ĐỎ (phải) + biểu tượng VS ở giữa
      const blueHeader = createCandyPillButton(this, {
        x: (left1 + left2) / 2, y: topY - 48, w: 148, h: 30,
        label: "ĐỘI XANH", variant: "blue", depth: 6, fontSize: 13.5,
      });
      const redHeader = createCandyPillButton(this, {
        x: (right1 + right2) / 2, y: topY - 48, w: 148, h: 30,
        label: "ĐỘI ĐỎ", variant: "red", depth: 6, fontSize: 13.5,
      });
      const vsTxt = this.add.text(width / 2, cy, "VS", {
        fontFamily: "Signika", fontSize: "28px", fontStyle: "bold",
        color: "#ffe46b", stroke: "#3d1e04", strokeThickness: 6,
        shadow: { offsetX: 0, offsetY: 3, color: "rgba(0,0,0,0.45)", blur: 6, fill: true },
      }).setOrigin(0.5).setDepth(8);
      this._slots.push(...blueHeader.objects, ...redHeader.objects, vsTxt);
    } else {
      const FIXED_SLOTS = 4;
      slotW = Math.floor((safeW - gap * (FIXED_SLOTS - 1)) / FIXED_SLOTS);
      const totalW = slotW * FIXED_SLOTS + gap * (FIXED_SLOTS - 1);
      const startX = width / 2 - totalW / 2 + slotW / 2;
      for (let i = 0; i < FIXED_SLOTS; i++) {
        positions.push(startX + i * (slotW + gap));
      }
    }

    for (let i = 0; i < 4; i++) {
      if (i >= this._maxPlayers) {
        this._slots.push(this._buildLockedSlot(positions[i], cy, slotW, slotH));
        continue;
      }
      const player = this.players[i];
      this._slots.push(
        player
          ? this._buildSlot(positions[i], cy, slotW, slotH, player, i)
          : this._buildEmptySlot(positions[i], cy, slotW, slotH, i)
      );
    }

    this._syncSlotChatBubbles();
  },

  _rebuildChatWidget() {
    this._chatWidget?.destroy();
    const playerData = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const myId = playerData?.user?.id || playerData?.id;
    const myName = playerData?.user?.name || playerData?.name || "Player";
    this._chatWidget = new ChatWidget(this, {
      channel: "room",
      socket: this.socket,
      myId,
      enableMic: true,
      onEmojiMessage: (uid, eid) => this._showSlotEmoji(uid, eid),
      onTextMessage:  (uid, text) => this._showSlotChatBubble(uid, text),
    });
    this._chatWidget.build(0, this._chatPanelY, this._chatW, this._chatPanelH);
    this._chatWidget.addSystemMessage("Chào mừng vào phòng chờ!");
    this._chatWidget.addSystemMessage("Nhấn Sẵn Sàng khi đã chuẩn bị.");

    if (this.roomData?.id && this.socket) {
      voiceChat.join(this.socket, this.roomData.id, myId, myName);
    }
    if (this._unsubVoiceErr) { try { this._unsubVoiceErr(); } catch {} }
    this._unsubVoiceErr = voiceChat.onError((msg) => this._showNotice?.(msg));
    if (!this._shutdownHooked) {
      this._shutdownHooked = true;
      this.events.once("shutdown", () => this.shutdown());
    }
  },

  _showSlotEmoji(userId, emojiId) {
    const anchor = this._slotAnchors?.[Number(userId)];
    if (!anchor) return;
    showCharacterEmojiBubble(this, {
      userId,
      emojiId,
      x: anchor.x,
      y: anchor.y + 12,
      offsetX: 44,
      depth: 320,
      size: 44,
    });
  },

  _showSlotChatBubble(userId, message) {
    const uid = Number(userId);
    const anchor = this._slotAnchors?.[uid];
    const canvas = this.game?.canvas;
    if (!anchor || !canvas || !message) return;

    this._slotChatBubbles = this._slotChatBubbles || new Map();

    // Hủy bong bóng cũ của cùng người chơi nếu đang hiển thị
    const prev = this._slotChatBubbles.get(uid);
    if (prev) {
      clearTimeout(prev.hideTimer);
      clearTimeout(prev.removeTimer);
      try { prev.el?.remove(); } catch {}
      this._slotChatBubbles.delete(uid);
    }

    // Bảo đảm CSS animation chỉ inject 1 lần
    if (!document.getElementById("room-chat-bubble-style")) {
      const style = document.createElement("style");
      style.id = "room-chat-bubble-style";
      style.textContent = `
        .room-glass-bubble {
          position: fixed;
          z-index: 9500;
          pointer-events: none;
          transform: translate(-50%, -100%) scale(0.84);
          opacity: 0;
          transition: transform 220ms cubic-bezier(0.22, 1.25, 0.36, 1), opacity 220ms ease, left 180ms cubic-bezier(0.22, 1, 0.36, 1), top 180ms cubic-bezier(0.22, 1, 0.36, 1);
          background: rgba(14, 38, 72, 0.42);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1.5px solid rgba(190, 232, 255, 0.58);
          border-radius: 14px;
          padding: 7px 14px;
          color: #ffffff;
          font-family: Signika, 'Segoe UI', sans-serif;
          font-size: 14px;
          font-weight: 700;
          line-height: 1.3;
          text-align: center;
          white-space: normal;
          overflow-wrap: anywhere;
          word-break: break-word;
          box-shadow: 0 8px 22px rgba(4, 16, 40, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.32);
          text-shadow: 0 1px 3px rgba(0, 10, 28, 0.72);
        }
        .room-glass-bubble.show {
          transform: translate(-50%, -100%) scale(1);
          opacity: 1;
        }
        .room-glass-bubble.hide {
          transform: translate(-50%, calc(-100% - 8px)) scale(0.95);
          opacity: 0;
        }
        /* Mũi nhọn tam giác đặt hoàn toàn bên ngoài mép dưới -> KHÔNG đè màu tạo hình thoi bên trong */
        .room-glass-bubble::before {
          content: '';
          position: absolute;
          left: 50%;
          top: 100%;
          width: 16px;
          height: 9px;
          transform: translateX(-50%);
          clip-path: polygon(0 0, 100% 0, 50% 100%);
          background: rgba(190, 232, 255, 0.58);
        }
        .room-glass-bubble::after {
          content: '';
          position: absolute;
          left: 50%;
          top: calc(100% - 1.5px);
          width: 13px;
          height: 8px;
          transform: translateX(-50%);
          clip-path: polygon(0 0, 100% 0, 50% 100%);
          background: rgba(14, 38, 72, 0.42);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
      `;
      document.head.appendChild(style);
    }

    const coords = this._computeSlotBubbleCoords(anchor, canvas);
    const el = document.createElement("div");
    el.className = "room-glass-bubble";
    el.style.left = `${coords.left}px`;
    el.style.top  = `${coords.top}px`;
    el.style.minWidth = `${coords.minW}px`;
    el.style.maxWidth = `${coords.maxW}px`;
    el.textContent = String(message).slice(0, 90);
    document.body.appendChild(el);

    requestAnimationFrame(() => el.classList.add("show"));

    const hideTimer = setTimeout(() => {
      el.classList.remove("show");
      el.classList.add("hide");
    }, 4400);

    const removeTimer = setTimeout(() => {
      try { el.remove(); } catch {}
      if (this._slotChatBubbles?.get(uid)?.el === el) {
        this._slotChatBubbles.delete(uid);
      }
    }, 4700);

    this._slotChatBubbles.set(uid, { el, hideTimer, removeTimer });
  },

  _computeSlotBubbleCoords(anchor, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / this.scale.width;
    const scaleY = rect.height / this.scale.height;
    const screenX = rect.left + anchor.x * scaleX;
    const topYPhaser = (anchor.cardTopY != null ? anchor.cardTopY : anchor.y) - 8;
    const screenY = rect.top + topYPhaser * scaleY;
    const maxW = Math.max(150, Math.min(260, Math.round((anchor.cardW || 220) * scaleX)));
    return {
      left: Math.round(screenX),
      top: Math.round(screenY),
      minW: Math.min(120, maxW),
      maxW,
    };
  },

  _syncSlotChatBubbles() {
    if (!this._slotChatBubbles || this._slotChatBubbles.size === 0) return;
    const canvas = this.game?.canvas;
    for (const [uid, entry] of [...this._slotChatBubbles.entries()]) {
      const anchor = this._slotAnchors?.[uid];
      if (!anchor || !canvas) {
        clearTimeout(entry.hideTimer);
        clearTimeout(entry.removeTimer);
        try { entry.el?.remove(); } catch {}
        this._slotChatBubbles.delete(uid);
        continue;
      }
      const coords = this._computeSlotBubbleCoords(anchor, canvas);
      entry.el.style.left = `${coords.left}px`;
      entry.el.style.top  = `${coords.top}px`;
      entry.el.style.minWidth = `${coords.minW}px`;
      entry.el.style.maxWidth = `${coords.maxW}px`;
    }
  },

  _clearAllSlotChatBubbles() {
    if (!this._slotChatBubbles) return;
    this._slotChatBubbles.forEach((entry) => {
      clearTimeout(entry.hideTimer);
      clearTimeout(entry.removeTimer);
      try { entry.el?.remove(); } catch {}
    });
    this._slotChatBubbles.clear();
  },

  _rebuildBottomPanel() {
    if (this._bottomPanelGroup) {
      this._bottomPanelGroup.forEach(o => { try { o?.destroy(); } catch(e){} });
    }
    this._bottomPanelGroup = [];

    const { width, height } = this.scale;
    const panelH = 120;
    const panelY = height - panelH - 8;
    const panelW = width - 16;
    const panelX = 8;
    const midY   = panelY + panelH / 2;

    const myPlayer = this._getMyPlayer();

    if (this.isHost) {
      // Nút Bắt Đầu
      const st         = this._allReadyStatus;
      const minP       = this.roomData.roll_limit ? this._maxPlayers : (this._isTeam ? 4 : 2);
      const totalNow   = this.players.filter(p => p !== null).length;
      const hasMin     = totalNow >= minP;
      const allReady   = st.total > 0 && st.ready_count === st.total;
      const canStart   = hasMin && allReady;

      // Label nút thay đổi theo trạng thái
      let btnLabel = "Bắt Đầu";
      if (!hasMin) {
        const needed = minP - totalNow;
        btnLabel = this._isTeam
          ? `Cần ${needed} người nữa`
          : `Cần thêm ${needed} người`;
      } else if (!allReady && st.total > 0) {
        btnLabel = `Chờ sẵn sàng (${st.ready_count}/${st.total})`;
      }

      this._buildActionBtn(
        this._bottomPanelCol1CX ?? panelX + 160, midY, 160, 44,
        canStart ? 0xff7700 : 0x555566,
        canStart ? 0xffaa00 : 0x777788,
        btnLabel,
        canStart,
        () => {
          if (canStart) this.socket.emit("room:start");
          else if (!hasMin) this._showAlert(this._isTeam ? `Team 2v2 cần đủ 4 người!` : `Cần ít nhất ${minP} người để bắt đầu!`);
          else this._showAlert("Vẫn còn người chưa sẵn sàng!");
        },
        true // lưu tham chiếu
      );
    } else {
      // Nút Sẵn Sàng / Hủy
      const isReady = myPlayer?.is_ready || false;
      this._buildActionBtn(
        this._bottomPanelCol1CX ?? panelX + 160, midY, 160, 44,
        isReady ? 0x22cc55 : 0x1155cc,
        isReady ? 0x55ff88 : 0x3388ff,
        isReady ? "Hủy Sẵn Sàng" : "Sẵn Sàng",
        true,
        () => {
          this.socket.emit("room:ready", { is_ready: !isReady });
        }
      );
    }
  },

  _updateStartButton() {
    // Chỉ rebuild nút khi là host
    if (!this.isHost) return;
    this._rebuildBottomPanel();
  },

  _rrPath(ctx, x, y, w, h, r) {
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
  },

  _getEmptySlotTexture(sw, sh, teamColor = "blue", hovered = false) {
    const key = `room_empty_slot_v2_${Math.round(sw)}x${Math.round(sh)}_${teamColor}_${hovered ? "h" : "n"}`;
    if (this.textures.exists(key)) return { key, pad: 12 };
    const PAD = 12, DPR = 2, r = 16, bw = 5;
    const cw = Math.round(sw) + PAD * 2, ch = Math.round(sh) + PAD * 2;
    const cvs = document.createElement("canvas");
    cvs.width = cw * DPR; cvs.height = ch * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);

    const x = PAD, y = PAD;
    const stripe = teamColor === "red" ? "#ff7b8a" : "#4ec9f7";
    const bgTop  = teamColor === "red" ? (hovered ? "#c9445b" : "#b83b52") : (hovered ? "#1e8ed9" : "#187ec4");
    const bgBot  = teamColor === "red" ? (hovered ? "#ec7889" : "#df6a7c") : (hovered ? "#4cc0f2" : "#3bb0e8");

    // Soft drop shadow
    ctx.save();
    ctx.shadowColor = "rgba(0, 26, 62, 0.38)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    this._rrPath(ctx, x, y, sw, sh, r);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    // Candy-striped outer frame
    ctx.save();
    this._rrPath(ctx, x, y, sw, sh, r);
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, sw, sh);
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 7.5;
    for (let d = -sh; d < sw + sh; d += 22) {
      ctx.beginPath();
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d + sh, y + sh);
      ctx.stroke();
    }
    ctx.restore();

    // Inner bright gradient + diagonal glass sheen + character silhouette
    const ix = x + bw, iy = y + bw, iw = sw - bw * 2, ih = sh - bw * 2;
    ctx.save();
    this._rrPath(ctx, ix, iy, iw, ih, r - 4);
    ctx.clip();
    const bg = ctx.createLinearGradient(ix, iy, ix, iy + ih);
    bg.addColorStop(0, bgTop);
    bg.addColorStop(1, bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(ix, iy, iw, ih);

    // Diagonal glass shine
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    ctx.beginPath();
    ctx.moveTo(ix + iw * 0.54, iy);
    ctx.lineTo(ix + iw, iy);
    ctx.lineTo(ix + iw, iy + ih);
    ctx.lineTo(ix + iw * 0.16, iy + ih);
    ctx.closePath();
    ctx.fill();

    // Harmonious character silhouette from shadow.png
    this._drawSlotShadowSilhouette(ctx, ix, iy, iw, ih, teamColor, hovered, DPR);
    ctx.restore();

    this.textures.addCanvas(key, cvs);
    return { key, pad: PAD };
  },

  _drawSlotShadowSilhouette(ctx, ix, iy, iw, ih, teamColor, hovered, dpr = 2) {
    const shadowImg = this.textures.exists("slot_shadow")
      ? this.textures.get("slot_shadow").getSourceImage()
      : null;

    if (shadowImg && shadowImg.width > 0 && shadowImg.height > 0) {
      const targetH = Math.min(ih * 0.80, iw * 0.96 * (shadowImg.height / shadowImg.width));
      const targetW = targetH * (shadowImg.width / shadowImg.height);
      const dx = ix + (iw - targetW) / 2;
      const dy = iy + (ih - targetH) / 2 + 4;

      const tw = Math.max(1, Math.round(targetW * dpr));
      const th = Math.max(1, Math.round(targetH * dpr));
      const tmp = document.createElement("canvas");
      tmp.width = tw;
      tmp.height = th;
      const tCtx = tmp.getContext("2d");
      tCtx.drawImage(shadowImg, 0, 0, tw, th);
      tCtx.globalCompositeOperation = "source-in";
      tCtx.fillStyle = teamColor === "red" ? "#541024" : "#082d56";
      tCtx.fillRect(0, 0, tw, th);

      ctx.save();
      ctx.globalAlpha = hovered ? 0.24 : 0.19;
      ctx.drawImage(tmp, dx, dy, targetW, targetH);
      ctx.restore();
      return;
    }

    // Fallback silhouette if texture is not loaded
    const cx = ix + iw / 2, cy = iy + ih * 0.56;
    const sc = Math.min(iw / 160, ih / 170);
    ctx.fillStyle = teamColor === "red" ? "rgba(84, 16, 36, 0.19)" : "rgba(8, 45, 86, 0.19)";
    ctx.beginPath(); ctx.arc(cx, cy - 34 * sc, 25 * sc, 0, Math.PI * 2); ctx.fill();
    this._rrPath(ctx, cx - 23 * sc, cy - 8 * sc, 46 * sc, 54 * sc, 14 * sc); ctx.fill();
    this._rrPath(ctx, cx - 16 * sc, cy + 42 * sc, 12 * sc, 28 * sc, 5 * sc); ctx.fill();
    this._rrPath(ctx, cx + 4 * sc, cy + 42 * sc, 12 * sc, 28 * sc, 5 * sc); ctx.fill();
  },

  _getOccupiedFrameTexture(sw, sh, theme = "gold", hovered = false) {
    const key = `room_occ_frame_v1_${Math.round(sw)}x${Math.round(sh)}_${theme}_${hovered ? "h" : "n"}`;
    if (this.textures.exists(key)) return { key, pad: 12 };
    const PAD = 12, DPR = 2, r = 16, bw = 4.6;
    const cw = Math.round(sw) + PAD * 2, ch = Math.round(sh) + PAD * 2;
    const cvs = document.createElement("canvas");
    cvs.width = cw * DPR; cvs.height = ch * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);

    const x = PAD, y = PAD;
    ctx.save();
    ctx.shadowColor = hovered ? "rgba(56, 189, 248, 0.55)" : "rgba(0, 20, 52, 0.45)";
    ctx.shadowBlur = hovered ? 14 : 11;
    ctx.shadowOffsetY = 4;
    this._rrPath(ctx, x, y, sw, sh, r);
    const bGrad = ctx.createLinearGradient(x, y, x + sw, y + sh);
    if (theme === "blue") {
      bGrad.addColorStop(0, "#86ecff"); bGrad.addColorStop(0.5, "#1ea3f5"); bGrad.addColorStop(1, "#005ec4");
    } else if (theme === "red") {
      bGrad.addColorStop(0, "#ffa3ad"); bGrad.addColorStop(0.5, "#f43f5e"); bGrad.addColorStop(1, "#9f1239");
    } else {
      bGrad.addColorStop(0, "#fff2a6"); bGrad.addColorStop(0.5, "#f59e0b"); bGrad.addColorStop(1, "#b45309");
    }
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.restore();

    // Inner cutout (transparent interior so bg image & sprite show cleanly underneath)
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    this._rrPath(ctx, x + bw, y + bw, sw - bw * 2, sh - bw * 2, r - 4);
    ctx.fill();
    ctx.restore();

    // Subtle crisp inner light rim
    this._rrPath(ctx, x + bw - 0.5, y + bw - 0.5, sw - (bw - 0.5) * 2, sh - (bw - 0.5) * 2, r - 3.5);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.stroke();

    this.textures.addCanvas(key, cvs);
    return { key, pad: PAD };
  },

  _getEloBadgeTexture(eloVal) {
    const label = String(eloVal ?? 1000);
    const hasCup = this.textures.exists("icon_cup");
    const key = `room_elo_badge_v6_${hasCup ? "img" : "fb"}_${label}`;
    const W = 140, H = 56, DPR = 2;
    if (this.textures.exists(key)) return { key, w: W, h: H };
    const cvs = document.createElement("canvas");
    cvs.width = W * DPR; cvs.height = H * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const mcx = 27, mcy = H / 2;
    const pillX = 20, pillW = 112, pillH = 28, pillY = mcy - pillH / 2, pillR = pillH / 2;

    // Nền pill transparent glass giống bong bóng chat (.room-glass-bubble)
    ctx.save();
    ctx.shadowColor = "rgba(4, 16, 40, 0.42)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2;
    this._rrPath(ctx, pillX, pillY, pillW, pillH, pillR);
    const pillG = ctx.createLinearGradient(0, pillY, 0, pillY + pillH);
    pillG.addColorStop(0, "rgba(24, 58, 104, 0.50)");
    pillG.addColorStop(1, "rgba(10, 28, 56, 0.44)");
    ctx.fillStyle = pillG;
    ctx.fill();
    ctx.restore();

    // Highlight sáng nhẹ mép trên bên trong
    ctx.save();
    this._rrPath(ctx, pillX + 1, pillY + 1, pillW - 2, pillH - 2, pillR - 1);
    ctx.clip();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pillX + pillR, pillY + 1.2);
    ctx.lineTo(pillX + pillW - pillR, pillY + 1.2);
    ctx.stroke();
    ctx.restore();

    // Viền xanh băng mảnh đồng bộ chat bubble
    this._rrPath(ctx, pillX, pillY, pillW, pillH, pillR);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(190, 232, 255, 0.60)";
    ctx.stroke();

    // Icon cúp giữ đúng tỷ lệ gốc 60:65, kích thước cân đối (~44 x 48)
    if (hasCup) {
      const cupSrc = this.textures.get("icon_cup").getSourceImage();
      const natW = cupSrc?.width || 60;
      const natH = cupSrc?.height || 65;
      const maxDim = 48;
      const scale = Math.min(maxDim / natW, maxDim / natH);
      const dw = natW * scale;
      const dh = natH * scale;
      ctx.save();
      ctx.shadowColor = "rgba(4, 16, 40, 0.45)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1.5;
      ctx.drawImage(cupSrc, mcx - dw / 2, mcy - dh / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.beginPath(); ctx.arc(mcx, mcy, 15, 0, Math.PI * 2);
      const tg = ctx.createRadialGradient(mcx - 4, mcy - 4, 1, mcx, mcy, 15);
      tg.addColorStop(0, "#38bdf8"); tg.addColorStop(1, "#0369a1");
      ctx.fillStyle = tg; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = "#fde047"; ctx.stroke();
      ctx.restore();
    }

    // Số lượng cúp màu trắng sắc nét giống chữ chat bubble
    ctx.save();
    ctx.font = "900 15.5px Signika, Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 10, 28, 0.72)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, 90, mcy + 0.5);
    ctx.restore();

    this.textures.addCanvas(key, cvs);
    return { key, w: W, h: H };
  },

  _buildLockedSlot(cx, cy, sw, sh) {
    const container = this.add.container(cx, cy);
    const hw = sw / 2, hh = sh / 2;
    const bg = this.add.graphics();
    bg.fillStyle(0x0b1f40, 0.72);
    bg.fillRoundedRect(-hw, -hh, sw, sh, 16);
    bg.lineStyle(2, 0x6ba6e6, 0.35);
    bg.strokeRoundedRect(-hw, -hh, sw, sh, 16);

    const items = [bg];
    if (this.textures.exists("icon_lock")) {
      items.push(this.add.image(0, -10, "icon_lock").setDisplaySize(44, 44).setAlpha(0.88));
    }
    items.push(this.add.text(0, 28, "Đã khóa", {
      fontFamily: "Signika", fontSize: "14px", color: "#bcd8f6", fontStyle: "bold",
    }).setOrigin(0.5));
    container.add(items);
    return container;
  },

  _buildEmptySlot(cx, cy, sw, sh, slotIndex) {
    const container = this.add.container(cx, cy);
    const teamColor = (this._isTeam && slotIndex >= 2) ? "red" : "blue";
    const normTex   = this._getEmptySlotTexture(sw, sh, teamColor, false);
    const hoverTex  = this._getEmptySlotTexture(sw, sh, teamColor, true);

    const bgImg = this.add.image(0, 0, normTex.key)
      .setDisplaySize(sw + normTex.pad * 2, sh + normTex.pad * 2);

    // 2 nút Candy Pill 3D: Mời bạn + Đổi chỗ
    const btnW = Math.min(166, sw - 54), btnH = 36;
    const gap  = 12;
    const btn1Y = -(btnH / 2 + gap / 2);
    const btn2Y = +(btnH / 2 + gap / 2);

    const btn1 = createCandyPillButton(this, {
      x: 0, y: btn1Y, w: btnW, h: btnH,
      label: "Mời bạn",
      variant: "green",
      depth: 2,
      zoneDepth: 3,
      onClick: () => this._openInviteFriendModal(),
    });

    const btn2 = createCandyPillButton(this, {
      x: 0, y: btn2Y, w: btnW, h: btnH,
      label: "Đổi chỗ",
      variant: "orange",
      depth: 2,
      zoneDepth: 3,
      onClick: () => {
        const myPlayer = this._getMyPlayer();
        if (!myPlayer || myPlayer.slot_index === slotIndex) return;
        this.socket.emit("room:swap_slot", { target_slot: slotIndex });
      },
    });

    container.add([bgImg, btn1.img, btn2.img, btn1.zone, btn2.zone]);
    container.setSize(sw, sh).setInteractive();
    container.on("pointerover", () => bgImg.setTexture(hoverTex.key));
    container.on("pointerout",  () => bgImg.setTexture(normTex.key));

    return container;
  },

  _buildSlot(cx, cy, sw, sh, player, idx) {
    const container = this.add.container(cx, cy);
    const hw = sw / 2, hh = sh / 2;
    const isMe = player.socket_id === this.socket?.id;

    const frameTheme = this._isTeam ? (idx < 2 ? "blue" : "red") : "gold";
    const normFrame  = this._getOccupiedFrameTexture(sw, sh, frameTheme, false);
    const hoverFrame = this._getOccupiedFrameTexture(sw, sh, frameTheme, true);

    const pad    = 5;
    const innerW = sw - pad * 2;
    const innerH = sh - pad * 2;

    // Nền mặc định bên trong khung
    const innerBg = this.add.graphics();
    innerBg.fillGradientStyle(0x1b4d82, 0x1b4d82, 0x0d2746, 0x0d2746, 1);
    innerBg.fillRoundedRect(-hw + pad, -hh + pad, innerW, innerH, 12);

    // Mask bo góc cho ảnh nền + nhân vật
    const maskG = this.make.graphics({ add: false });
    maskG.fillStyle(0xffffff);
    maskG.fillRoundedRect(cx - hw + pad, cy - hh + pad, innerW, innerH, 12);
    const geomMask = maskG.createGeometryMask();
    container.once("destroy", () => { try { maskG.destroy(); } catch (e) {} });

    // Background trang bị tràn khung
    let bgImgObj = null;
    if (player.active_bg_id) {
      const bgKey = `bg_${player.active_bg_id}`;
      if (this.textures.exists(bgKey)) {
        bgImgObj = this.add.image(0, 0, bgKey);
        const wRatio = innerW / bgImgObj.width;
        const hRatio = innerH / bgImgObj.height;
        bgImgObj.setScale(Math.max(wRatio, hRatio)).setMask(geomMask);
      }
    }

    // Nhân vật chính đứng giữa khung (tỷ lệ gọn chuẩn Túi Đồ)
    const hasChar = player.character_name && player.character_name !== "Unknown" && player.skin_id;
    let avatar;
    let hasCharacterSprite = false;
    let avatarSize = Math.min(innerW, innerH) * 0.88;
    const avatarCY = Math.round(innerH * 0.02);

    if (hasChar) {
      const name       = player.character_name;
      const skinNumber = player.skin_id;
      const frame0Key  = `${name}_${skinNumber}_idle_000`;
      if (this.textures.exists(frame0Key)) {
        const animKey = this._ensureIdleAnim(name, skinNumber);
        const srcImg  = this.textures.get(frame0Key).getSourceImage();
        const sc      = Math.min((innerW - 14) / srcImg.width, (innerH - 14) / srcImg.height) * 0.92;
        avatar = this.add.sprite(0, avatarCY, frame0Key).setScale(sc).setMask(geomMask);
        hasCharacterSprite = true;
        avatarSize = srcImg.height * sc;
        if (animKey) avatar.play(animKey);
      } else {
        avatar = this.add.image(0, avatarCY, "avatar_default")
          .setDisplaySize(avatarSize * 0.68, avatarSize * 0.68).setAlpha(0.65).setMask(geomMask);
      }
    } else {
      avatar = this.add.image(0, avatarCY, "avatar_default")
        .setDisplaySize(avatarSize * 0.68, avatarSize * 0.68).setAlpha(0.65).setMask(geomMask);
    }

    // Viền kim loại 3D nằm trên ảnh nền & nhân vật
    const frameImg = this.add.image(0, 0, normFrame.key)
      .setDisplaySize(sw + normFrame.pad * 2, sh + normFrame.pad * 2);

    // Tên người chơi PHÍA TRÊN khung (chữ trắng đậm nổi bật)
    const vipItems = this._makeVipBadge(0, -hh - 17, sw, player.name, isMe);

    // Huy hiệu cúp Kinh Nghiệm (EXP) đè ngay chính giữa mép dưới khung
    const eloInfo  = this._getEloBadgeTexture(player.exp ?? 0);
    const eloBadge = this.add.image(0, hh - 1, eloInfo.key).setDisplaySize(eloInfo.w, eloInfo.h);

    // Nút Info "i" sát mép phải khung (dịch lên trên chút & cân đường kính bằng icon cờ chủ phòng / kick)
    const infoIcon = this.add.image(hw - 2, hh - 74, "icon_info")
      .setDisplaySize(42, 42)
      .setInteractive({ cursor: "pointer" });
    const infoBaseSX = infoIcon.scaleX, infoBaseSY = infoIcon.scaleY;
    infoIcon.on("pointerover", () => infoIcon.setScale(infoBaseSX * 1.08, infoBaseSY * 1.08));
    infoIcon.on("pointerout",  () => infoIcon.setScale(infoBaseSX, infoBaseSY));
    infoIcon.on("pointerdown", (_p, _lx, _ly, ev) => {
      ev?.stopPropagation?.();
      const { width, height } = this.scale;
      if (this._profilePanel) this._profilePanel.destroy();
      this._profilePanel = new PlayerProfilePanel(this, {
        socket: this.socket,
        depth: 500,
      });
      const myUserId = this._getMyPlayer()?.user_id;
      this._profilePanel.open(width, height, player, myUserId);
    });

    // Icon dưới nút "i": Cờ Chủ Phòng (author) HOẶC nút Đuổi (kick.png)
    const rightBotItems = [];
    if (player.is_host) {
      const hostFlag = this.add.image(hw - 2, hh - 30, "author")
        .setDisplaySize(38, 38).setOrigin(0.5);
      rightBotItems.push(hostFlag);
    } else if (!isMe && this.textures.exists("icon_kick")) {
      const canKick = !!this.isHost;
      const kickIcon = this.add.image(hw - 2, hh - 30, "icon_kick")
        .setDisplaySize(38, 38).setOrigin(0.5)
        .setAlpha(canKick ? 1 : 0.48);
      if (canKick) {
        const kSX = kickIcon.scaleX, kSY = kickIcon.scaleY;
        kickIcon.setInteractive({ cursor: "pointer" });
        kickIcon.on("pointerover", () => kickIcon.setScale(kSX * 1.1, kSY * 1.1));
        kickIcon.on("pointerout",  () => kickIcon.setScale(kSX, kSY));
        kickIcon.on("pointerdown", (_p, _lx, _ly, ev) => {
          ev?.stopPropagation?.();
          this._showConfirm(`Đuổi ${player.name || "người chơi"} khỏi phòng?`, () => {
            this.socket?.emit("room:kick", { target_user_id: player.user_id });
          });
        });
      }
      rightBotItems.push(kickIcon);
    }

    // Pill trạng thái PHÍA DƯỚI khung (CHỦ PHÒNG / SẴN SÀNG / CHỜ SẴN SÀNG)
    const readyItems = this._makeReadyBadge(0, hh + 35, sw, player, idx);

    container.add([
      innerBg,
      ...(bgImgObj ? [bgImgObj] : []),
      avatar,
      frameImg,
      eloBadge,
      ...vipItems,
      ...readyItems,
      infoIcon,
      ...rightBotItems,
    ]);
    if (hasCharacterSprite) {
      setCharacterWing(this, avatar, player.character_name, player.skin_id, player.active_wing_id, player.user_id);
    }

    // Lưu tọa độ ngay phía trên đầu nhân vật & mép trên thẻ để bật Emoji / bong bóng tin nhắn
    this._slotAnchors = this._slotAnchors || {};
    this._slotAnchors[Number(player.user_id)] = {
      x: container.x,
      y: container.y + avatarCY - avatarSize * 0.44,
      cardTopY: container.y - hh - 28,
      cardW: sw,
    };

    // Bấm vào nhân vật của mình -> mở nhanh bảng chọn 50 Emoji
    if (isMe && avatar) {
      avatar.setInteractive({ cursor: "pointer" });
      avatar.on("pointerdown", (_p, _lx, _ly, ev) => {
        ev?.stopPropagation?.();
        this._chatWidget?._toggleEmojiPicker();
      });
    }

    // Hover / click để đổi chỗ
    container.setSize(sw, sh).setInteractive({ cursor: "pointer" });
    container.on("pointerover", () => frameImg.setTexture(hoverFrame.key));
    container.on("pointerout",  () => frameImg.setTexture(normFrame.key));
    container.on("pointerdown", () => {
      const myPlayer = this._getMyPlayer();
      if (!myPlayer || myPlayer.slot_index === idx) return;
      this.socket.emit("room:swap_slot", { target_slot: idx });
    });

    return container;
  },

  _makeVipBadge(cx, cy, sw, name, isMe = false) {
    const shortName = name?.length > 16 ? name.slice(0, 16) + "..." : (name || "...");
    const t = this.add.text(cx, cy, shortName, {
      fontFamily: "Signika",
      fontSize:   "18px",
      color:      isMe ? "#fff8b8" : "#ffffff",
      fontStyle:  "bold",
      stroke:     "#072a59",
      strokeThickness: 4,
      shadow: { offsetX: 0, offsetY: 2, color: "rgba(0,0,0,0.48)", blur: 4, fill: true },
    }).setOrigin(0.5);
    return [t];
  },

  _makeReadyBadge(x, y, sw, player, idx) {
    const bw = 114, bh = 28;
    if (player.is_host) {
      return [];
    }
    if (player.is_ready) {
      const b = createCandyPillButton(this, {
        x, y, w: bw, h: bh, label: "Sẵn sàng", variant: "green", depth: 3, fontSize: 12.5,
      });
      this.tweens.add({
        targets: b.img, alpha: { from: 1, to: 0.78 },
        duration: 850, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
        delay: idx * 140,
      });
      return [b.img];
    }
    const b = createCandyPillButton(this, {
      x, y, w: bw, h: bh, label: "Chờ sẵn sàng", variant: "gray", depth: 3, fontSize: 11.5,
    });
    return [b.img];
  },

  _buildStarfield(width, height) {
    for (let i = 0; i < 30; i++) {
      const x  = Phaser.Math.Between(0, width);
      const y  = Phaser.Math.Between(0, height * 0.7);
      const sz = Phaser.Math.FloatBetween(1, 3);
      const g  = this.add.graphics();
      g.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.3, 0.8));
      g.fillCircle(x, y, sz);
      this.tweens.add({
        targets: g, alpha: { from: g.alpha, to: 0.05 },
        duration: Phaser.Math.Between(800, 2000),
        yoyo: true, repeat: -1,
        delay: Phaser.Math.Between(0, 1600),
        ease: "Sine.easeInOut"
      });
    }
  }
};
