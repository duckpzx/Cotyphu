// =============================================================================
// src/scenes/room/RoomModalsAndHud.js — Extracted RoomScene Module
// =============================================================================
import { getActiveProfile } from "../../server/utils/playerData.js";
import { SERVER_URL } from "../../config.js";
import ChatWidget from "../components/ChatWidget.js";
import { showCharacterEmojiBubble } from "../../utils/emojiBubble.js";
import PlayerProfilePanel from "../components/PlayerProfilePanel.js";
import { renderAvatarBadge } from "../../utils/avatarBadge.js";
import voiceChat from "../../utils/voiceChatManager.js";
import { setupClickSound, playOutSound, isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled } from "../../utils/clickSound.js";
import { createCandyPillButton } from "../../utils/candyButton.js";
import { drawCreamBoxPanel, drawCreamModalPanel, applyFolderTabStyle } from "../../utils/creamPanel.js";
import { showGameToast, showGameAlertModal } from "../../utils/gameNotice.js";
import { getGrayscaleTexture } from "../../utils/settingsBar.js";
import { openForestDuel } from "../roomList/ForestDuelView.js";

export const RoomModalsAndHudMethods = {
  _showSwapPromptMini(message, onAccept, onDecline) {
    this._destroySwapPromptMini();

    const { width } = this.scale;
    const D = 500;
    const w = 300;
    const h = 110;
    const x = width - w - 18;
    const y = 78;

    const ui = [];

    const box = this.add.graphics().setDepth(D);
    box.fillStyle(0x0b1f3a, 0.96);
    box.fillRoundedRect(x, y, w, h, 14);
    box.lineStyle(2, 0x5bc0ff, 0.9);
    box.strokeRoundedRect(x, y, w, h, 14);
    box.fillStyle(0xffffff, 0.08);
    box.fillRoundedRect(x + 6, y + 6, w - 12, 18, 8);
    ui.push(box);

    const txt = this.add.text(x + w / 2, y + h / 2 - 22, message, {
      fontFamily: "Signika",
      fontSize: "15px",
      color: "#ffffff",
      fontStyle: "bold",
      align: "center",
      wordWrap: { width: w - 28 }
    }).setOrigin(0.5, 0).setDepth(D + 1);
    ui.push(txt);

    const acceptX  = x + w / 2 - 64;
    const declineX = x + w / 2 + 64;
    const btnY     = y + h - 28;
    const btnW     = 112;
    const btnH     = 34;

    const makeBtn = (cx, label, variant, cb) => {
      const b = createCandyPillButton(this, {
        x: cx,
        y: btnY,
        w: btnW,
        h: btnH,
        label,
        variant,
        fontSize: 14,
        depth: D + 1,
        zoneDepth: D + 4,
        onClick: () => {
          this._destroySwapPromptMini();
          cb();
        },
      });
      ui.push(...b.objects);
    };

    makeBtn(acceptX, "Đồng ý", "green", onAccept);
    makeBtn(declineX, "Từ chối", "red", onDecline);

    this._swapPromptUi = ui;
  },

  _buildTopBar(width, height) {
    const rd = this.roomData;

    const backBtn = this.add.image(48, 48, "back").setScale(1).setInteractive({ cursor: "pointer" });
    backBtn.on("pointerdown", () => {
      if (this._activeConfirmDismiss || this._backBtnBusy) return;
      this._backBtnBusy = true;
      playOutSound(this);
      this.tweens.add({ targets: backBtn, scale: 0.6, duration: 80, yoyo: true });
      this.time.delayedCall(160, () => {
        this._backBtnBusy = false;
        if (this.isHost) {
          this._showConfirm(
            "Bạn là chủ phòng.\nRời phòng sẽ XÓA phòng này.\nBạn có chắc chắn muốn rời?",
            () => {
              voiceChat.leave();
              this.socket?.emit("room:leave");
              this.time.delayedCall(300, () => this.scene.start("RoomListScene"));
            },
            null,
            { iconTexture: "room_host_leave_question" }
          );
        } else {
          this._showConfirm("Bạn có muốn rời phòng không?", () => {
            voiceChat.leave();
            this.socket?.emit("room:leave");
            this.time.delayedCall(300, () => this.scene.start("RoomListScene"));
          });
        }
      });
    });

    const roomType  = (rd.is_private || rd.password) ? "NỘI BỘ" : "TỰ DO";
    const titleStr  = `PHÒNG ${roomType} SỐ ${rd.id}` + (rd.roll_limit ? "  ·  " + rd.roll_limit + " LẦN TUNG" : "");
    this.add.text(105, 55, titleStr, {
      fontFamily: "Signika",
      fontSize:   "30px",
      color:      "#ffffff",
      fontStyle:  "bold",
      stroke:     "#003388",
      strokeThickness: 6,
      shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
    }).setOrigin(0, 0.5).setPadding(8, 6, 8, 6);

    const gearIcon = this.add.image(width - 48, 48, "icon_setting")
      .setDisplaySize(60, 60)
      .setDepth(499)
      .setInteractive({ cursor: "pointer" });

    gearIcon.on("pointerdown",  () => {
      this._toggleSettingsBar(width - 48, 48);
    });
  },

  _toggleSettingsBar(gearX, gearY) {
    if (this._settingsBar) {
      this._settingsBar.forEach(o => { try { o?.destroy(); } catch(e){} });
      this._settingsBar = null;
      return;
    }

    const ICON_SIZE = 55;
    const GAP       = 12;
    const PAD_X     = 6;
    const PAD_Y     = 3;
    const icons     = [
      { key: "icon_sound" },
      { key: "icon_music" },
    ];
    // Bar bao luôn gear: kéo dài đến hết gear bên phải
    const barW = PAD_X + icons.length * ICON_SIZE + (icons.length - 1) * GAP + GAP + ICON_SIZE + PAD_X / 2;
    const barH = PAD_Y * 2 + ICON_SIZE;
    const barX = gearX + ICON_SIZE / 2 - barW;
    const barY = gearY - barH / 2;
    const D    = 498;
    const objs = [];
    const push = o => { objs.push(o); return o; };

    // Nền pill tối xanh đậm, không viền
    const bg = push(this.add.graphics().setDepth(D));
    bg.fillStyle(0x041428, 0.35);
    bg.fillRoundedRect(barX, barY, barW, barH, barH / 2);

    // Zone cursor pointer bao toàn bar
    push(this.add.zone(barX + barW/2, barY + barH/2, barW, barH)
      .setInteractive({ useHandCursor: true, cursor: "pointer" }).setDepth(D + 0.5));

    // Sound + Music icons
    icons.forEach((item, i) => {
      const ix = barX + PAD_X + i * (ICON_SIZE + GAP) + ICON_SIZE / 2;
      const iy = barY + barH / 2;
      const isMusicBtn = item.key === "icon_music";
      const img = push(this.add.image(ix, iy, item.key)
        .setDisplaySize(ICON_SIZE, ICON_SIZE).setDepth(D + 1)
        .setInteractive({ useHandCursor: true, cursor: "pointer" }));

      const drawState = () => {
        const active = isMusicBtn ? isMusicEnabled() : isSoundEnabled();
        const texKey = active ? item.key : getGrayscaleTexture(this, item.key);
        img.setTexture(texKey).setDisplaySize(ICON_SIZE, ICON_SIZE);
        img.clearTint();
        img.setAlpha(1);
      };
      drawState();

      img.on("pointerover",  () => img.setAlpha(0.85));
      img.on("pointerout",   () => drawState());
      img.on("pointerdown",  () => {
        if (isMusicBtn) {
          setMusicEnabled(this, !isMusicEnabled());
        } else {
          setSoundEnabled(this, !isSoundEnabled());
        }
        drawState();
        this.tweens.add({ targets: img, alpha: 0.5, duration: 60, yoyo: true });
      });
    });

    this._settingsBar = objs;

    // Slide in từ phải
    objs.forEach(o => { if (o?.x !== undefined) o.x += barW * 0.6; });
    this.tweens.add({
      targets: objs.filter(o => o?.x !== undefined),
      x: `-=${barW * 0.6}`, duration: 200, ease: "Back.easeOut"
    });

    // Đóng khi click ngoài — delay để tránh trigger ngay
    this.time.delayedCall(250, () => {
      if (!this._settingsBar) return;
      const onDown = (p) => {
        const inBar = p.x >= barX - 4 && p.x <= barX + barW + 4 && p.y >= barY - 4 && p.y <= barY + barH + 4;
        if (!inBar) {
          this._settingsBar?.forEach(o => { try { o?.destroy(); } catch(e){} });
          this._settingsBar = null;
          this.input.off("pointerdown", onDown);
        }
      };
      this.input.on("pointerdown", onDown);
    });
  },

  _buildVsBanner(cx, cy) {
    if (!this._isTeam) return;
    this.add.image(cx, cy - 110, "versus2").setOrigin(0.5).setDisplaySize(150, 150).setDepth(2);
  },

  _buildHostStatus(width, height) {
    const cx = width / 2;
    const cy = height - 148;

    const minP      = this._isTeam ? 4 : 2;
    const statusMsg = this._isTeam
      ? "Team 2v2: cần đủ 4 người\nvà tất cả sẵn sàng"
      : `Solo: cần ít nhất ${minP} người\nvà tất cả sẵn sàng`;

    this._hostStatusText = this.add.text(cx, cy, statusMsg, {
        fontFamily: "Signika",
        fontSize:   "17px",
        color:      "#ffffff",
        fontStyle:  "bold",
        stroke:     "#0022666a",
        strokeThickness: 3,
        align:      "center",
        wordWrap:   { width: 260 }
      }).setOrigin(0.5);
  },

  _buildBottomPanel(width, height) {
    const panelH = 170;
    const panelY = height - panelH;
    const panelW = width - 16;
    const panelX = 8;
    const midY   = panelY + panelH / 2;
    const chatW  = Math.floor(width * 0.32);

    // ── CHAT WIDGET (room channel) ────────────────────────────────
    // ChatWidget được build lần đầu không có socket (socket chưa sẵn sàng).
    // Sau khi room:players về, gọi _rebuildChatWidget() để gắn socket thật.
    this._chatW = chatW;
    this._chatPanelY = panelY;
    this._chatPanelH = panelH;
    this._chatWidget?.destroy();
    this._chatWidget = null;

    // ── DIVIDER chat | action ─────────────────────────────────────
    const dg = this.add.graphics();
    dg.lineStyle(1, 0x55aadd, 0.35);
    dg.lineBetween(chatW + 8, panelY + 14, chatW + 8, panelY + panelH - 14);

    // ── ACTION BUTTON — giữa ─────────────────────────────────────
    this._bottomPanelMidY   = midY;
    this._bottomPanelX      = panelX;
    this._bottomPanelCol1CX = width / 2;

    // ── ROOM INFO — khung viền đứt bên phải ──────────────────────
    const rd      = this.roomData;
    const betAmt  = Number(rd.bet ?? rd.bet_ecoin ?? 0);
    const betStr  = betAmt >= 1000000
      ? (betAmt / 1000000).toFixed(betAmt % 1000000 === 0 ? 0 : 1) + "M"
      : betAmt >= 1000 ? (betAmt / 1000) + "K" : betAmt + "";

    const riW  = Math.floor(panelW * 0.26);
    const riH  = panelH - 50;
    const riX  = panelX + panelW - riW - 12;
    const riY  = panelY + 25;
    const riR  = 12;

    const riG = this.add.graphics();
    riG.fillStyle(0x000000, 0.1);
    riG.fillRoundedRect(riX, riY, riW, riH, riR);

    // --- CẤU HÌNH NÉT ĐỨT ---
    const dashLen = 3, dashGap = 3;
    riG.lineStyle(1.2, 0x1e4a8d, 0.6);

    const drawDash = (x1, y1, x2, y2) => {
      const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
      const ang  = Phaser.Math.Angle.Between(x1, y1, x2, y2);
      for (let d = 0; d < dist; d += dashLen + dashGap) {
        const e = Math.min(d + dashLen, dist);
        riG.beginPath();
        riG.moveTo(x1 + Math.cos(ang) * d, y1 + Math.sin(ang) * d);
        riG.lineTo(x1 + Math.cos(ang) * e, y1 + Math.sin(ang) * e);
        riG.strokePath();
      }
    };
    const drawArc = (cx, cy, r, startA, endA) => {
      const arcLen = r * Math.abs(endA - startA);
      const steps  = Math.ceil(arcLen / (dashLen + dashGap));
      for (let i = 0; i < steps; i++) {
        const t1 = i / steps;
        const t2 = Math.min((i + 0.4) / steps, 1); // 0.4 giúp khe hở góc đều hơn
        const a1 = startA + (endA - startA) * t1;
        const a2 = startA + (endA - startA) * t2;
        riG.beginPath();
        riG.arc(cx, cy, r, a1, a2);
        riG.strokePath();
      }
    };

    drawDash(riX + riR, riY, riX + riW - riR, riY);
    drawDash(riX + riW, riY + riR, riX + riW, riY + riH - riR);
    drawDash(riX + riW - riR, riY + riH, riX + riR, riY + riH);
    drawDash(riX, riY + riH - riR, riX, riY + riR);
    drawArc(riX + riR, riY + riR, riR, Math.PI, Math.PI * 1.5);
    drawArc(riX + riW - riR, riY + riR, riR, Math.PI * 1.5, Math.PI * 2);
    drawArc(riX + riW - riR, riY + riH - riR, riR, 0, Math.PI * 0.5);
    drawArc(riX + riR, riY + riH - riR, riR, Math.PI * 0.5, Math.PI);

    // --- MAP VỚI VIỀN TRẮNG VÀ ẢNH ĐƯỢC BO GÓC ---
    const mapTexture = this.textures.get("map1").getSourceImage();
    const maxMapArea = riH - 16; 
    const radius = 6; // Độ bo góc

    const scale = Math.min(maxMapArea / mapTexture.width, maxMapArea / mapTexture.height);
    const finalMapW = mapTexture.width * scale;
    const finalMapH = mapTexture.height * scale;

    const mapX = riX + 18; 
    const mapY = riY + (riH - finalMapH) / 2; 
    
    // 1. Vẽ viền trắng (Graphics)
    const mapBg = this.add.graphics();
    mapBg.lineStyle(2.5, 0xffffff, 1.5); 
    mapBg.strokeRoundedRect(mapX, mapY, finalMapW, finalMapH, radius);
    mapBg.setDepth(2); // Cho viền nằm trên ảnh cho sắc nét

    // 2. Thêm ảnh map
    const mapImg = this.add.image(mapX + finalMapW/2, mapY + finalMapH/2, "map1");
    mapImg.setScale(scale);
    mapImg.setDepth(1);

    // 3. Tạo MASK để bo góc ảnh (Đây là phần quan trọng nhất)
    const maskShape = this.add.graphics();
    maskShape.fillStyle(0xffffff);
    // Vẽ một hình tương tự như ảnh nhưng dùng fill để làm mặt nạ
    maskShape.fillRoundedRect(mapX, mapY, finalMapW, finalMapH, radius);
    
    // Áp mặt nạ vào ảnh
    const mask = maskShape.createGeometryMask();
    mapImg.setMask(mask);

    // --- MỨC CƯỢC ---
    const betStartX = mapX + finalMapW + 6;
    const betCX = betStartX + (riX + riW - betStartX) / 2;
    const betLabelY = riY + riH / 2 - 18;
    const betValueY = riY + riH / 2 + 16;

    const betLabel = this.add.text(betCX, betLabelY, "Mức cược", {
      fontFamily:"Signika", fontSize:"22px", color:"#ffffff", fontStyle:"bold"
    }).setOrigin(0.5);

    const coinSize = 28;
    const betTextObj = this.add.text(0, betValueY, betStr, {
      fontFamily:"Signika", fontSize:"26px", color:"#ffffff", fontStyle:"bold"
    }).setOrigin(0, 0.5);
    
    // Căn trái với "Mức cược"
    const betLeftX = betLabel.x - betLabel.width / 2;
    const coin = this.add.image(betLeftX + coinSize / 2, betValueY, "coin").setDisplaySize(coinSize, coinSize).setOrigin(0.5);
    betTextObj.setX(coin.x + coinSize / 2 + 6);
  },

  _appendChatLine(text) {
    if (!this._chatBox) return;
    const cb = this._chatBox;
    const maxLines = Math.floor(cb.h / cb.lineH);

    // Xóa dòng cũ nếu quá
    if (cb.lines.length >= maxLines) {
      const old = cb.lines.shift();
      try { old?.destroy(); } catch(e) {}
      // Dịch các dòng còn lại lên
      cb.lines.forEach((t, i) => { t.y = cb.y + i * cb.lineH; });
    }

    const y = cb.y + cb.lines.length * cb.lineH;
    const t = this.add.text(cb.x, y, text, {
      fontFamily: "Signika", fontSize: "12px",
      color: "#cce8ff", stroke: "#001133", strokeThickness: 2,
      wordWrap: { width: cb.w }
    });
    cb.lines.push(t);
  },

  _buildActionBtn(bx, by, bw, bh, c1, c2, label, enabled, cb) {
    const btn = createCandyPillButton(this, {
      x: bx, y: by, w: bw, h: bh,
      label,
      colorHint: c1,
      depth: 5,
      zoneDepth: 7,
      disabled: !enabled,
      onClick: enabled ? cb : null,
    });

    if (this._bottomPanelGroup) {
      this._bottomPanelGroup.push(btn.img, btn.zone);
    }
  },

  _buildChatLog(width, height) {
    // Chat log đã được tích hợp vào _buildBottomPanel
  },

  _triggerStartCountdown(width, height) {
    this._hostStatusText?.destroy();
    this._countdownTimer?.destroy();

    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.6);
    overlay.fillRect(0, 0, width, height);

    let n = 3;
    const cTxt = this.add.text(width / 2, height / 2, String(n), {
      fontFamily: "Signika",
      fontSize:   "130px",
      color:      "#ffd700",
      fontStyle:  "bold",
      stroke:     "#553300",
      strokeThickness: 8,
      shadow: { offsetX: 4, offsetY: 5, color: "#220000", blur: 8, fill: true }
    }).setOrigin(0.5);

    const tick = () => {
      // Tween chỉ visual — không ảnh hưởng logic
      if (this.tweens) {
        this.tweens.add({ targets: cTxt, scaleX: 1.4, scaleY: 1.4, duration: 250, yoyo: true });
      }
      n--;
      // Dùng setTimeout native — không bị throttle khi tab ẩn
      setTimeout(() => {
        if (!cTxt?.active) return;
        if (n > 0) {
          cTxt.setText(String(n));
          tick();
        } else {
          cTxt.setText("BẮT ĐẦU!");
          cTxt.setStyle({ color: "#00ff88", stroke: "#005522" });
          setTimeout(() => {
            this._transitioningToBoard = true;
            voiceChat.detachForSceneTransition();
            if (this.socket) {
              this.socket.current_room_id = null;
              this.registry.set("gameSocket", this.socket);
            }
            const boardData = {
              roomData: this.roomData,
              players:  this.players.filter(Boolean).map(p => ({
                user_id:        p.user_id,
                name:           p.name,
                character_name: p.character_name,
                skin_id:        p.skin_id,
                active_bg_path: p.active_bg_path || null,
                active_wing_id: p.active_wing_id,
              }))
            };
            this.scene.launch("BoardScene", boardData);
            setTimeout(() => {
              this.game.canvas.style.filter = "";
              this.scene.stop("RoomScene");
            }, 200);
          }, 550);
        }
      }, 1000);
    };
    tick();
  },

  _buildPillBtn(bx, by, bw, bh, c1, c2, label, cb) {
    const br = bh / 2;
    const g  = this.add.graphics();
    const draw = (hover = false) => {
      g.clear();
      g.fillStyle(c1, 0.22);
      g.fillRoundedRect(bx - bw/2 - 7, by - bh/2 - 7, bw + 14, bh + 14, br + 5);
      g.fillStyle(0x000000, 0.28);
      g.fillRoundedRect(bx - bw/2 + 4, by - bh/2 + 6, bw, bh, br);
      g.fillGradientStyle(c1, c1, c2, c2, 1);
      g.fillRoundedRect(bx - bw/2, by - bh/2, bw, bh, br);
      g.fillStyle(0xffffff, hover ? 0.32 : 0.20);
      g.fillRoundedRect(bx - bw/2 + 8, by - bh/2 + 5, bw - 16, bh / 3, br - 4);
      g.lineStyle(2, 0xffffff, 0.45);
      g.strokeRoundedRect(bx - bw/2, by - bh/2, bw, bh, br);
    };
    draw(false);
    const txt = this.add.text(bx, by, label, {
      fontFamily: "Signika",
      fontSize:   Math.round(bh * 0.42) + "px",
      color:      "#ffffff",
      fontStyle:  "bold",
      stroke:     "#000000",
      strokeThickness: 3,
    }).setOrigin(0.5);
    this.tweens.add({
      targets: g, alpha: { from: 1, to: 0.82 },
      duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut"
    });
    const zone = this.add.zone(bx, by, bw, bh).setInteractive({ cursor: "pointer" });
    zone.on("pointerover",  () => { draw(true); });
    zone.on("pointerout",   () => { draw(false); });
    zone.on("pointerdown",  () => {
      this.tweens.add({ targets: [g, txt], scaleX: 0.96, scaleY: 0.96, duration: 60, yoyo: true });
      cb();
    });
  },

  _buildCircleIconBtn(bx, by, iconKey, cb) {
    const icon = this.add.image(bx, by, iconKey).setInteractive({ cursor: "pointer" });
    icon.on("pointerover",  () => this.tweens.add({ targets: icon, scale: 1.08, duration: 100 }));
    icon.on("pointerout",   () => this.tweens.add({ targets: icon, scale: 1,    duration: 100 }));
    icon.on("pointerdown",  () => {
      this.tweens.add({ targets: icon, scale: 0.88, duration: 80, yoyo: true });
      cb();
    });
  },

  _showToast(message, duration = 2200) {
    const { height } = this.scale;
    showGameToast(this, message, {
      variant: "info",
      duration,
      y: height - 156,
      depth: 320,
    });
  },

  _showAlert(message, onOk = null) {
    showGameAlertModal(this, {
      title: "Thông Báo",
      message,
      variant: "orange",
      icon: "alert",
      okLabel: "Đã hiểu",
      okVariant: "orange",
      onOk,
      depth: 240,
    });
  },

  _showConfirm(message, onConfirm, onCancel = null, { iconTexture = null } = {}) {
    showGameAlertModal(this, {
      title: "Xác Nhận",
      message,
      variant: "orange",
      icon: "question",
      iconTexture,
      okLabel: "Xác nhận",
      okVariant: "red",
      cancelLabel: "Hủy",
      cancelVariant: "blue",
      onOk: onConfirm,
      onCancel,
      depth: 520,
      closeOnOutside: false,
    });
  },

  _showNotice(msg) {
    showGameToast(this, msg, {
      variant: "warning",
      duration: 2400,
      y: 96,
      depth: 700,
    });
  },

  _drawInviteFriendRowBg(L, topY, W, H, depth, push) {
    const w = Math.round(W);
    const h = Math.round(H);
    const r = 12;
    const PAD = 4;
    const DPR = 2;
    const key = `invite_friend_row_v1_${w}x${h}`;

    if (!this.textures.exists(key)) {
      const cvs = document.createElement("canvas");
      cvs.width = (w + PAD * 2) * DPR;
      cvs.height = (h + PAD * 2) * DPR;
      const ctx = cvs.getContext("2d");
      ctx.scale(DPR, DPR);

      const x = PAD;
      const y = PAD;
      const traceRR = (rx, ry, rw, rh, rad) => {
        const cr = Math.min(rad, rw / 2, rh / 2);
        ctx.beginPath();
        ctx.moveTo(rx + cr, ry);
        ctx.lineTo(rx + rw - cr, ry);
        ctx.arcTo(rx + rw, ry, rx + rw, ry + cr, cr);
        ctx.arcTo(rx + rw, ry + rh, rx + rw - cr, ry + rh, cr);
        ctx.lineTo(rx + cr, ry + rh);
        ctx.arcTo(rx, ry + rh, rx, ry + rh - cr, cr);
        ctx.arcTo(rx, ry, rx + cr, ry, cr);
        ctx.closePath();
      };

      // Gờ sáng trắng kem ở mép dưới ngoài tạo cảm giác khắc lõm 3D dịu (chuẩn FriendPanel)
      traceRR(x, y + 1.4, w, h, r);
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.fill();

      ctx.save();
      traceRR(x, y, w, h, r);
      ctx.clip();
      const grad = ctx.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, "#e5d2a7");
      grad.addColorStop(0.38, "#efe1c0");
      grad.addColorStop(1, "#f6ecd3");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      const topShade = ctx.createLinearGradient(0, y, 0, y + 10);
      topShade.addColorStop(0, "rgba(110, 72, 18, 0.22)");
      topShade.addColorStop(0.5, "rgba(110, 72, 18, 0.08)");
      topShade.addColorStop(1, "rgba(110, 72, 18, 0)");
      ctx.fillStyle = topShade;
      ctx.fillRect(x, y, w, 10);

      const leftShade = ctx.createLinearGradient(x, 0, x + 5, 0);
      leftShade.addColorStop(0, "rgba(110, 72, 18, 0.10)");
      leftShade.addColorStop(1, "rgba(110, 72, 18, 0)");
      ctx.fillStyle = leftShade;
      ctx.fillRect(x, y, 5, h);

      const rightShade = ctx.createLinearGradient(x + w - 5, 0, x + w, 0);
      rightShade.addColorStop(0, "rgba(110, 72, 18, 0)");
      rightShade.addColorStop(1, "rgba(110, 72, 18, 0.09)");
      ctx.fillStyle = rightShade;
      ctx.fillRect(x + w - 5, y, 5, h);
      ctx.restore();

      traceRR(x + 0.5, y + 0.5, w - 1, h - 1, r);
      const borderGrad = ctx.createLinearGradient(0, y, 0, y + h);
      borderGrad.addColorStop(0, "rgba(150, 110, 48, 0.68)");
      borderGrad.addColorStop(0.55, "rgba(176, 138, 76, 0.50)");
      borderGrad.addColorStop(1, "rgba(196, 160, 98, 0.38)");
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      this.textures.addCanvas(key, cvs);
    }

    return push(
      this.add.image(Math.round(L + w / 2), Math.round(topY + h / 2), key)
        .setDisplaySize(w + PAD * 2, h + PAD * 2)
        .setDepth(depth)
    );
  },

  _openInviteFriendModal() {
    if (this._inviteModalObjs?.length) return;
    const { width, height } = this.scale;
    const D = 500;
    const objs = [];
    this._inviteModalObjs = objs;
    const push = (o) => { objs.push(o); return o; };

    let wheelHandler = null;
    let maskShape = null;
    let inviteProfilePanel = null;

    const close = () => {
      window.removeEventListener("keydown", onKey);
      this.events.off("shutdown", close);
      if (wheelHandler) {
        this.input.off("wheel", wheelHandler);
        wheelHandler = null;
      }
      if (inviteProfilePanel) {
        try { inviteProfilePanel.destroy(); } catch {}
        inviteProfilePanel = null;
      }
      if (maskShape) {
        try { maskShape.destroy(); } catch {}
        maskShape = null;
      }
      objs.splice(0).forEach(o => { try { o?.destroy?.(); } catch {} });
      this._inviteModalObjs = [];
      this.socket?.off("friend:list", onList);
    };

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    this.events.once("shutdown", close);

    const PW = 544, PH = 418;
    const px = Math.round(width / 2 - PW / 2);
    const py = Math.round(height / 2 - PH / 2 + 18);

    // Dimmer đặt ở D - 1 để Folder Tab (D) nổi sáng rõ phía trên nền tối (chuẩn FriendPanel)
    const dimmer = push(
      this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.56)
        .setDepth(D - 1)
        .setInteractive()
    );
    dimmer.on("pointerdown", (p) => {
      const inside = p.x >= px && p.x <= px + PW && p.y >= py - 46 && p.y <= py + PH;
      if (!inside) close();
    });

    // Folder Tab gắn mép trên đồng bộ CSKH / FriendPanel / BagScene
    const tabImg = push(this.add.image(0, 0, "__DEFAULT").setOrigin(0.5, 0));
    const tabTxt = push(this.add.text(0, 0, "MỜI BẠN BÈ VÀO PHÒNG", {
      fontFamily: "Signika", fontSize: "16px", fontStyle: "bold", color: "#4a2805",
    }).setOrigin(0.5));
    applyFolderTabStyle(this, tabImg, tabTxt, {
      x: px + 26,
      panelTopY: py,
      w: 248,
      h: 44,
      active: true,
      panelDepth: D + 1,
    });
    tabTxt.setDepth(D + 2);

    // Khung giấy kem ấm + viền trắng + chỉ khâu đứt nét + nút X close.png nhô góc
    drawCreamModalPanel(this, {
      left: px,
      top: py,
      width: PW,
      height: PH,
      radius: 20,
      depth: D,
      title: null,
      onClose: close,
      push,
    });

    // Chặn click xuyên qua thân modal xuống nền
    push(this.add.zone(px + PW / 2, py + PH / 2, PW, PH).setInteractive().setDepth(D + 1));

    const statusTxt = push(this.add.text(width / 2, py + PH / 2 - 12, "Đang tải danh sách bạn bè...", {
      fontFamily: "Signika", fontSize: "15.5px", color: "#7a5422", fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 2));

    // Chân modal: gợi ý xem hồ sơ + tổng số bạn online
    push(this.add.text(px + 24, py + PH - 16, "Nhấn vào ảnh hoặc tên để xem thông tin", {
      fontFamily: "Signika", fontSize: "12px", color: "#8c6129", fontStyle: "bold",
    }).setOrigin(0, 1).setDepth(D + 3));

    const footerCountTxt = push(this.add.text(px + PW - 24, py + PH - 16, "", {
      fontFamily: "Signika", fontSize: "12.5px", color: "#6d400e", fontStyle: "bold",
    }).setOrigin(1, 1).setDepth(D + 3));

    const myUserId = Number(getActiveProfile(this)?.user?.id || 0) || null;
    const inThisRoomIds = new Set(
      (this.players || []).filter(Boolean).map(p => Number(p.user_id || p.id)).filter(Boolean)
    );

    const onList = (res) => {
      if (!this._inviteModalObjs?.length) return;
      const arr = Array.isArray(res) ? res : (res?.friends || []);
      if (!arr.length) {
        statusTxt.setText("Bạn chưa có bạn bè nào. Hãy kết bạn ở sảnh nhé!");
        footerCountTxt.setText("Bạn bè: 0");
        return;
      }

      // Sắp xếp ưu tiên: Online rảnh -> Trong phòng này -> Trong phòng khác -> Trong trận -> Offline
      const rankOf = (f) => {
        const fid = Number(f.friend_uid ?? f.id);
        if (inThisRoomIds.has(fid)) return 1;
        if (f.online && !f.in_game && !f.in_room) return 0;
        if (f.online && f.in_room && !f.in_game) return 2;
        if (f.in_game) return 3;
        return 4;
      };
      const sorted = [...arr].sort((a, b) => {
        const diff = rankOf(a) - rankOf(b);
        if (diff !== 0) return diff;
        return String(a.name || "").localeCompare(String(b.name || ""), "vi");
      });

      const freeCount = sorted.filter(f => {
        const fid = Number(f.friend_uid ?? f.id);
        return f.online && !f.in_game && !f.in_room && !inThisRoomIds.has(fid);
      }).length;
      footerCountTxt.setText(`Đang rảnh: ${freeCount}  ·  Tổng: ${sorted.length} bạn`);
      statusTxt.setVisible(false);

      const listLeft = px + 22;
      const listTop = py + 22;
      const listW = PW - 44;
      const visibleH = PH - 60;
      const rowH = 60;
      const rowGap = 9;

      // Geometry mask để cuộn mượt không tràn viền khung kem
      maskShape = this.make.graphics({ add: false });
      maskShape.fillStyle(0xffffff);
      maskShape.fillRect(listLeft - 4, listTop - 2, listW + 8, visibleH + 4);
      const geomMask = maskShape.createGeometryMask();

      let scrollY = 0;
      const scrollItems = [];
      const pushRow = (o) => {
        push(o);
        if (o && typeof o === "object") {
          try { o.setMask?.(geomMask); } catch {}
          if (typeof o.y === "number") {
            o._scrollBaseY = o.y;
            o.y = o._scrollBaseY - scrollY;
            scrollItems.push(o);
          }
        }
        return o;
      };

      const totalContentH = sorted.length * (rowH + rowGap) - rowGap;
      const hasScroll = totalContentH > visibleH;
      const rowW = hasScroll ? listW - 12 : listW;

      sorted.forEach((f, i) => {
        const fid = Number(f.friend_uid ?? f.id);
        const inThisRoom = inThisRoomIds.has(fid);
        const canInvite = Boolean(f.online && !f.in_game && !f.in_room && !inThisRoom);

        const rowTop = listTop + i * (rowH + rowGap);
        const ry = rowTop + rowH / 2;

        // Nền rãnh lõm 3D chuẩn FriendPanel
        this._drawInviteFriendRowBg(listLeft, rowTop, rowW, rowH, D + 2, pushRow);

        // Avatar bo tròn phát sáng + chấm trạng thái góc dưới phải (đồng bộ 100% FriendPanel)
        const avR = 21;
        const avX = listLeft + 12 + avR;
        const avHandle = renderAvatarBadge(this, {
          x: avX,
          y: ry,
          size: avR * 2,
          avatarId: f.active_avatar_id || 1,
          depth: D + 3,
          push: pushRow,
          glow: true,
        });
        push(avHandle);

        const dotColor = inThisRoom ? 0x0ea5e9
                       : f.in_game  ? 0xe05030
                       : f.in_room  ? 0xe8a020
                       : f.online   ? 0x22c55e
                       : 0x8f7d62;
        const dotG = pushRow(this.add.graphics().setDepth(D + 6));
        dotG.fillStyle(dotColor, 1);
        dotG.fillCircle(avX + avR - 3, ry + avR - 3, 5.2);
        dotG.lineStyle(1.6, 0xfff8e6, 1);
        dotG.strokeCircle(avX + avR - 3, ry + avR - 3, 5.2);

        // Tên trắng viền nâu đậm nổi bật chuẩn FriendPanel
        const infoX = avX + avR + 13;
        const btnW = inThisRoom ? 108 : 96;
        const bx = listLeft + rowW - 12 - btnW / 2;
        const maxNameW = Math.max(110, bx - btnW / 2 - infoX - 10);

        const nameTxt = pushRow(this.add.text(infoX, ry - 9, f.name || f.username || "Bạn", {
          fontFamily: "Signika",
          fontSize: "16px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#4a2a06",
          strokeThickness: 3,
        }).setOrigin(0, 0.5).setDepth(D + 4));
        if (nameTxt.width > maxNameW) nameTxt.setScale(maxNameW / nameTxt.width);

        // Trạng thái Online / Trong phòng / Trong trận / Offline + tên nhân vật (nếu có)
        const statusLabel = inThisRoom ? "Trong phòng này"
                          : f.in_game  ? "Trong trận"
                          : f.in_room  ? "Trong phòng"
                          : f.online   ? "Online"
                          : "Offline";
        const statusColor = inThisRoom ? "#0369a1"
                          : f.in_game  ? "#c81e1e"
                          : f.in_room  ? "#b45309"
                          : f.online   ? "#15803d"
                          : "#9c3322";

        const stTxt = pushRow(this.add.text(infoX, ry + 11, statusLabel, {
          fontFamily: "Signika",
          fontSize: "12.5px",
          fontStyle: "bold",
          color: statusColor,
        }).setOrigin(0, 0.5).setDepth(D + 4));

        if (f.character_name) {
          const charX = infoX + stTxt.width + 8;
          const remainW = bx - btnW / 2 - charX - 10;
          if (remainW > 54) {
            const charTxt = pushRow(this.add.text(charX, ry + 11, `·  ${f.character_name}`, {
              fontFamily: "Signika",
              fontSize: "12px",
              fontStyle: "bold",
              color: "#7a4e18",
            }).setOrigin(0, 0.5).setDepth(D + 4));
            if (charTxt.width > remainW) charTxt.setScale(remainW / charTxt.width);
          }
        }

        // Bấm vào ảnh / tên bạn bè -> mở bảng thông tin hồ sơ PlayerProfilePanel
        const clickW = Math.max(120, bx - btnW / 2 - listLeft - 14);
        const infoZone = pushRow(
          this.add.zone(listLeft + 8 + clickW / 2, ry, clickW, rowH - 8)
            .setInteractive({ cursor: "pointer" })
            .setDepth(D + 6)
        );
        infoZone.on("pointerdown", (p) => {
          if (p.y < listTop || p.y > listTop + visibleH) return;
          if (inviteProfilePanel) { try { inviteProfilePanel.destroy(); } catch {} }
          inviteProfilePanel = new PlayerProfilePanel(this, {
            socket: this.socket,
            depth: D + 50,
          });
          inviteProfilePanel.open(width, height, {
            user_id:          fid,
            name:             f.name || f.username || "Bạn",
            active_avatar_id: f.active_avatar_id || 1,
            character_name:   f.character_name || "Unknown",
            skin_id:          f.skin_id || 1,
          }, myUserId);
        });

        // Nút hành động bên phải
        if (canInvite) {
          let invited = false;
          const inviteBtn = createCandyPillButton(this, {
            x: bx, y: ry, w: btnW, h: 34,
            label: "Mời",
            variant: "green",
            depth: D + 4,
            zoneDepth: D + 6,
            onClick: () => {
              if (invited) return;
              if (inviteBtn.img.y < listTop || inviteBtn.img.y > listTop + visibleH) return;
              invited = true;
              this.socket.emit("room:invite", { to_id: fid, room_id: this.roomData.id });
              inviteBtn.objects.forEach((o) => { try { o?.destroy?.(); } catch {} });
              const doneBtn = createCandyPillButton(this, {
                x: bx, y: ry, w: btnW, h: 34,
                label: "Đã mời",
                variant: "gray",
                disabled: true,
                depth: D + 4,
                zoneDepth: D + 6,
              });
              doneBtn.objects.forEach(pushRow);
            },
          });
          inviteBtn.objects.forEach(pushRow);
        } else {
          const disabledLabel = inThisRoom ? "Trong phòng"
                              : (f.in_game || f.in_room) ? "Đang bận"
                              : "Offline";
          const mutedBtn = createCandyPillButton(this, {
            x: bx, y: ry, w: btnW, h: 34,
            label: disabledLabel,
            variant: "gray",
            disabled: true,
            depth: D + 4,
            zoneDepth: D + 6,
          });
          mutedBtn.objects.forEach(pushRow);
        }
      });

      // Cuộn mượt + thanh scrollbar mảnh khi có nhiều hơn 5 bạn bè
      if (hasScroll) {
        const maxScroll = totalContentH - visibleH;
        const sbW = 6;
        const sbX = listLeft + listW - sbW;
        const trackG = push(this.add.graphics().setDepth(D + 4));
        trackG.fillStyle(0x9d7d48, 0.24);
        trackG.fillRoundedRect(sbX, listTop, sbW, visibleH, 3);

        const thumbH = Math.max(32, (visibleH / totalContentH) * visibleH);
        const thumbG = push(this.add.graphics().setDepth(D + 5));
        const drawThumb = () => {
          thumbG.clear();
          const ratio = maxScroll > 0 ? scrollY / maxScroll : 0;
          const thumbY = listTop + ratio * (visibleH - thumbH);
          thumbG.fillStyle(0x9d7d48, 0.85);
          thumbG.fillRoundedRect(sbX, thumbY, sbW, thumbH, 3);
        };
        drawThumb();

        wheelHandler = (pointer, _objs, _dx, deltaY) => {
          if (!this._inviteModalObjs?.length) return;
          if (pointer.x < listLeft || pointer.x > listLeft + listW || pointer.y < listTop || pointer.y > listTop + visibleH) return;
          scrollY = Phaser.Math.Clamp(scrollY + deltaY * 0.48, 0, maxScroll);
          scrollItems.forEach((o) => {
            if (!o?.scene || o._scrollBaseY === undefined) return;
            try { o.y = o._scrollBaseY - scrollY; } catch {}
          });
          drawThumb();
        };
        this.input.on("wheel", wheelHandler);
      }
    };

    this.socket?.once("friend:list", onList);
    this.socket?.emit("friend:list");
  },

  shutdown() {
    this.registry.set("currentRoomId", null);
    if (this._unsubVoiceErr) {
      try { this._unsubVoiceErr(); } catch {}
      this._unsubVoiceErr = null;
    }
    if (!this._transitioningToBoard) {
      voiceChat.leave();
    }
    this._transitioningToBoard = false;
    this._shutdownHooked = false;
    this._chatWidget?.destroy();
    this._chatWidget = null;
    this._clearAllSlotChatBubbles();
    this._profilePanel?.destroy();
    this._profilePanel = null;
  }
};
