// =============================================================================
// src/scenes/room/RoomModalsAndHud.js — Extracted RoomScene Module
// =============================================================================
import { getActiveProfile } from "../../server/utils/playerData.js";
import { SERVER_URL } from "../../config.js";
import ChatWidget from "../components/ChatWidget.js";
import { showCharacterEmojiBubble } from "../../utils/emojiBubble.js";
import PlayerProfilePanel from "../components/PlayerProfilePanel.js";
import voiceChat from "../../utils/voiceChatManager.js";
import { setupClickSound, playOutSound, isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled } from "../../utils/clickSound.js";
import { createCandyPillButton } from "../../utils/candyButton.js";
import { drawCreamBoxPanel, drawCreamModalPanel, applyFolderTabStyle } from "../../utils/creamPanel.js";
import { getGrayscaleTexture } from "../../utils/settingsBar.js";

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
    const btnY     = y + h - 26;

    const makeBtn = (cx, label, c1, c2, cb) => {
      const g = this.add.graphics().setDepth(D + 1);
      g.fillGradientStyle(c1, c1, c2, c2, 1);
      g.fillRoundedRect(cx - 48, btnY - 16, 96, 32, 16);
      g.fillStyle(0xffffff, 0.20);
      g.fillRoundedRect(cx - 42, btnY - 12, 84, 10, 8);
      g.lineStyle(1.5, 0xffffff, 0.35);
      g.strokeRoundedRect(cx - 48, btnY - 16, 96, 32, 16);

      const t = this.add.text(cx, btnY, label, {
        fontFamily: "Signika",
        fontSize: "15px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#001122",
        strokeThickness: 2
      }).setOrigin(0.5).setDepth(D + 2);

      const z = this.add.zone(cx, btnY, 96, 32)
        .setInteractive({ cursor: "pointer" })
        .setDepth(D + 3);

      z.on("pointerdown", () => {
        this._destroySwapPromptMini();
        cb();
      });

      ui.push(g, t, z);
    };

    makeBtn(acceptX, "Đồng ý", 0x18a84a, 0x24d166, onAccept);
    makeBtn(declineX, "Từ chối", 0xc63a4a, 0xef5b6a, onDecline);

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
            }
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

    const roomType  = rd.is_private ? "NỘI BỘ" : "TỰ DO";
    const titleStr  = `PHÒNG ${roomType} SỐ ${rd.id}`;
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
    const { width, height } = this.scale;
    const toast = this.add.text(width / 2, height - 160, message, {
      fontFamily: "Signika", fontSize: "15px",
      color: "#ffffff",
      backgroundColor: "#00000099",
      padding: { x: 18, y: 10 },
      stroke: "#002244",
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(300).setAlpha(0);
    this.tweens.add({
      targets: toast, alpha: 1, y: height - 170,
      duration: 200,
      onComplete: () => {
        this.time.delayedCall(duration, () => {
          this.tweens.add({ targets: toast, alpha: 0, duration: 300,
            onComplete: () => toast.destroy() });
        });
      }
    });
  },

  _showAlert(message, onOk = null) {
    const { width, height } = this.scale;
    const D = 200;
    const bw = 360, bh = 160;
    const bx = width / 2 - bw / 2, by = height / 2 - bh / 2;
    const allObjs = [];
    const dismiss = () => {
      allObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      if (onOk) onOk();
    };

    const dim = this.add.graphics().setDepth(D);
    dim.fillStyle(0x000000, 0.55);
    dim.fillRect(0, 0, width, height);
    allObjs.push(dim);

    const box = this.add.graphics().setDepth(D + 1);
    box.fillStyle(0x000000, 0.25);
    box.fillRoundedRect(bx + 4, by + 6, bw, bh, 16);
    box.fillGradientStyle(0xfff9e8, 0xfff9e8, 0xf2e098, 0xf2e098, 1);
    box.fillRoundedRect(bx, by, bw, bh, 16);
    box.lineStyle(3, 0x8b5e1a, 1);
    box.strokeRoundedRect(bx, by, bw, bh, 16);
    allObjs.push(box);

    const txt = this.add.text(width / 2, by + 55, message, {
      fontFamily: "Signika", fontSize: "16px", color: "#5a2d00",
      fontStyle: "bold", align: "center", lineSpacing: 6,
      wordWrap: { width: bw - 40 }
    }).setOrigin(0.5).setDepth(D + 2);
    allObjs.push(txt);

    const okG = this.add.graphics().setDepth(D + 2);
    const okX = width / 2, okY = by + bh - 28;
    const okW = 110, okH = 38;
    okG.fillGradientStyle(0xff6600, 0xff6600, 0xff9900, 0xff9900, 1);
    okG.fillRoundedRect(okX - okW/2, okY - okH/2, okW, okH, okH/2);
    okG.fillStyle(0xffffff, 0.25);
    okG.fillRoundedRect(okX - okW/2 + 6, okY - okH/2 + 5, okW - 12, okH * 0.36, okH/2 - 3);
    allObjs.push(okG);

    const okTxt = this.add.text(okX, okY, "OK", {
      fontFamily: "Signika", fontSize: "18px", color: "#ffffff",
      fontStyle: "bold", stroke: "#662200", strokeThickness: 2,
    }).setOrigin(0.5).setDepth(D + 3);
    allObjs.push(okTxt);

    const okZone = this.add.zone(okX, okY, okW, okH)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 4);
    okZone.on("pointerdown", dismiss);
    allObjs.push(okZone);
  },

  _showConfirm(message, onConfirm, onCancel = null) {
    if (this._activeConfirmDismiss) {
      this._activeConfirmDismiss();
    }
    const { width, height } = this.scale;
    const D = 520;
    const bw = 360, bh = 176;
    const bx = Math.round(width / 2 - bw / 2), by = Math.round(height / 2 - bh / 2);
    const allObjs = [];
    const push = (o) => { allObjs.push(o); return o; };
    const dismiss = () => {
      if (this._activeConfirmDismiss === dismiss) this._activeConfirmDismiss = null;
      allObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    };
    this._activeConfirmDismiss = dismiss;

    // Lớp phủ chặn hoàn toàn click xuống các nút phía sau
    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.55)
      .setDepth(D)
      .setInteractive());

    // Panel kem lanh bo tròn 3D chuẩn CSKH / Bạn Bè
    drawCreamBoxPanel(this, { left: bx, top: by, width: bw, height: bh, radius: 22, depth: D + 1, push });

    push(this.add.text(width / 2, by + 58, message, {
      fontFamily: "Signika", fontSize: "17px", color: "#4a2400",
      fontStyle: "bold", align: "center", lineSpacing: 5,
      wordWrap: { width: bw - 56 }
    }).setOrigin(0.5).setDepth(D + 2));

    // 2 nút Candy Pill 3D
    const btnW = 124, btnH = 38;
    const btnY = by + bh - 42;
    const mk = (cx, label, variant, cb) => {
      const b = createCandyPillButton(this, {
        x: cx, y: btnY, w: btnW, h: btnH, label, variant, depth: D + 2, zoneDepth: D + 5,
        onClick: () => { dismiss(); cb?.(); },
      });
      b.objects.forEach(push);
    };
    mk(width / 2 - 74, "Xác nhận", "red",  onConfirm);
    mk(width / 2 + 74, "Hủy",      "blue", onCancel);
  },

  _showNotice(msg) {
    const { width } = this.scale;
    const t = this.add.text(width / 2, 100, msg, {
      fontFamily: "Signika", fontSize: "16px", color: "#ffe066", fontStyle: "bold",
      stroke: "#000000", strokeThickness: 4, backgroundColor: "#000000aa", padding: { x: 14, y: 8 },
    }).setOrigin(0.5).setDepth(700);
    this.time.delayedCall(2200, () => { try { t.destroy(); } catch (e) {} });
  },

  _openInviteFriendModal() {
    if (this._inviteModalObjs?.length) return;
    const { width, height } = this.scale;
    const D = 500;
    const objs = [];
    this._inviteModalObjs = objs;
    const push = (o) => { objs.push(o); return o; };
    const close = () => {
      objs.forEach(o => { try { o.destroy(); } catch (e) {} });
      this._inviteModalObjs = [];
      this.socket?.off("friend:list", onList);
    };

    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.52).setDepth(D).setInteractive());
    const PW = 520, PH = 400;
    const px = Math.round(width / 2 - PW / 2);
    const py = Math.round(height / 2 - PH / 2 + 16);

    // Folder Tab gắn mép trên đồng bộ CSKH / FriendPanel / BagScene
    const tabImg = push(this.add.image(0, 0, "__MISSING"));
    const tabTxt = push(this.add.text(0, 0, "MỜI BẠN BÈ VÀO PHÒNG", {
      fontFamily: "Signika", fontSize: "14px", fontStyle: "bold", color: "#4a2805",
    }));
    applyFolderTabStyle(this, tabImg, tabTxt, {
      x: px + 26,
      panelTopY: py,
      w: 224,
      h: 42,
      active: true,
      depth: D,
    });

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

    const statusTxt = push(this.add.text(width / 2, py + PH / 2, "Đang tải danh sách bạn bè...", {
      fontFamily: "Signika", fontSize: "15px", color: "#7a5422", fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 2));

    const onList = (res) => {
      if (!this._inviteModalObjs?.length) return;
      const arr = Array.isArray(res) ? res : (res?.friends || []);
      const list = arr.filter(f => f.online && !f.in_game && !f.in_room);
      if (!list.length) {
        statusTxt.setText("Không có bạn bè nào đang rảnh trực tuyến.");
        return;
      }
      statusTxt.setVisible(false);
      list.slice(0, 5).forEach((f, i) => {
        const ry = py + 56 + i * 64;
        const rowX = px + 24, rowW = PW - 48, rowH = 54;
        const rowG = push(this.add.graphics().setDepth(D + 2));
        rowG.fillGradientStyle(0xead8b2, 0xead8b2, 0xf7ebd0, 0xf7ebd0, 1);
        rowG.fillRoundedRect(rowX, ry - rowH / 2, rowW, rowH, 12);
        rowG.lineStyle(1.2, 0xb08a4c, 0.52);
        rowG.strokeRoundedRect(rowX, ry - rowH / 2, rowW, rowH, 12);

        push(this.add.text(rowX + 16, ry, f.name || f.username || "Bạn", {
          fontFamily: "Signika", fontSize: "16px", color: "#4a2400", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(D + 3));

        const bx = px + PW - 78;
        const inviteBtn = createCandyPillButton(this, {
          x: bx, y: ry, w: 92, h: 34,
          label: "Mời",
          variant: "green",
          depth: D + 3,
          zoneDepth: D + 5,
          onClick: () => {
            this.socket.emit("room:invite", { to_id: f.friend_uid ?? f.id, room_id: this.roomData.id });
            inviteBtn.txt?.setText("Đã mời");
            inviteBtn.zone?.disableInteractive();
            inviteBtn.img?.setAlpha(0.65);
          },
        });
        inviteBtn.objects.forEach(push);
      });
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
