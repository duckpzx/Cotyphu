// =============================================================================
// src/scenes/board/BoardBankruptcyModals.js — Extracted BoardScene Controller Module
// =============================================================================
import { showMatchResultOverlay, closeMatchResultOverlay } from "../../utils/matchResultOverlay.js";

export const BoardBankruptcyModalsMethods = {
  _startBankruptcyResolution(rentData) {
    this._bankruptcyRentData = rentData; // lưu lại để dùng khi bán
    this._startDarkMapEffect();
    this.canRoll = false;
    this.isMyTurn = false;
    this._showDebtPanel();
  },

  _calcTotalSellable() {
    if (!this.cellStates) return 0;
    const myUid = this._myUserId();
    return Object.values(this.cellStates)
      .filter(c => c.owner_user_id === myUid)
      .reduce((sum, c) => sum + Math.floor((c.total_invested ?? c.build_cost ?? 0) * 0.6), 0);
  },

  _showDebtPanel() {
    this._clearBankruptcyUI();
    if (!this._bankruptcyObjs) this._bankruptcyObjs = [];
    this._selectedSellCells = {}; // reset mỗi lần mở panel
    const { width, height } = this.scale;
    const S = this.minRatio;
    const D = 170;
    const push = (o) => { this._bankruptcyObjs.push(o); return o; };

    const rentData = this._bankruptcyRentData;
    const requiredRent = rentData.required_rent;
    const myUid = this._myUserId();
    const me = this.gamePlayers?.find(p => p.user_id === myUid);
    const myCash = me?.cash || 0;
    const totalSellable = this._calcTotalSellable();
    const canSurvive = (myCash + totalSellable) >= requiredRent;

    // Overlay
    push(this.add.rectangle(width/2, height/2, width, height, 0x000000, 0.72).setDepth(D));

    // Panel
    const PW = 580 * S, PH = canSurvive ? 480 * S : 360 * S;
    const panel = push(this.createStyledPanel(width/2, height/2, PW, PH, 22*S));
    panel.setDepth(D+1);

    // Tiêu đề
    push(this.add.text(width/2, height/2 - PH/2 + 38*S,
      canSurvive ? "⚠️ KHÔNG ĐỦ TIỀN MẶT" : "💀 PHÁ SẢN",
      { fontFamily:"Signika", fontSize:Math.floor(28*S)+"px",
        color: canSurvive ? "#ffcc00" : "#ff4444", fontStyle:"bold" }
    ).setOrigin(0.5).setDepth(D+2));

    // Thông tin nợ
    push(this.add.text(width/2, height/2 - PH/2 + 90*S,
      `Tiền thuê cần trả: ${this._formatMoney(requiredRent)}\nTiền mặt hiện tại: ${this._formatMoney(myCash)}`,
      { fontFamily:"Signika", fontSize:Math.floor(17*S)+"px",
        color:"#ffe566", align:"center" }
    ).setOrigin(0.5).setDepth(D+2));

    if (!canSurvive) {
      // Không thể sống sót dù bán hết
      push(this.add.text(width/2, height/2,
        `Tổng tài sản có thể bán: ${this._formatMoney(totalSellable)}\nVẫn không đủ trả nợ → Phá sản!`,
        { fontFamily:"Signika", fontSize:Math.floor(17*S)+"px",
          color:"#ff8888", align:"center" }
      ).setOrigin(0.5).setDepth(D+2));

      // 2 nút ngang: Phá sản | Đầu Hàng
      const btnW = 200*S, btnH = 48*S, btnGap = 18*S;
      this._makePanelBtn(push,
        width/2 - btnW/2 - btnGap/2, height/2 + PH/2 - 55*S, btnW, btnH, D,
        0xcc2222, 0x881111, "💀 Phá sản", () => {
          this._clearBankruptcyUI();
          this._stopDarkMapEffect();
          this._triggerBankruptcy();
        });
      this._makePanelBtn(push,
        width/2 + btnW/2 + btnGap/2, height/2 + PH/2 - 55*S, btnW, btnH, D,
        0x886600, 0x554400, "🏳️ Đầu Hàng", () => {
          this._clearBankruptcyUI();
          this._stopDarkMapEffect();
          this._triggerSurrender();
        });
      return;
    }

    // Hướng dẫn
    push(this.add.text(width/2, height/2 - PH/2 + 148*S,
      "Chọn tinh cầu của bạn để bán (60% giá trị)\nCó thể chọn nhiều ô cùng lúc",
      { fontFamily:"Signika", fontSize:Math.floor(15*S)+"px",
        color:"#cccccc", align:"center" }
    ).setOrigin(0.5).setDepth(D+2));

    // Danh sách tinh cầu của mình
    const myCells = Object.entries(this.cellStates || {})
      .filter(([, c]) => c.owner_user_id === myUid);

    const COLS = 4, ITEM_W = 110*S, ITEM_H = 72*S, GAP = 12*S;
    const gridW = COLS * ITEM_W + (COLS-1) * GAP;
    const startX = width/2 - gridW/2 + ITEM_W/2;
    const startY = height/2 - PH/2 + 200*S;

    myCells.forEach(([cellIndex, cellData], idx) => {
      const col = idx % COLS, row = Math.floor(idx / COLS);
      const cx = startX + col * (ITEM_W + GAP);
      const cy = startY + row * (ITEM_H + GAP);
      const lv = Math.max(1, Math.min(2, Number(cellData.level || 1)));
      const investedVal = Number(cellData.total_invested ?? cellData.build_cost ?? 0);
      const sellPrice = Math.floor(investedVal * 0.6);
      const hex = this._planetColorToHex(cellData.planet_color);
      const orbKey = this._hexToOrbKey(hex, lv);
      const isSelected = !!this._selectedSellCells[cellIndex];

      // Card nền
      const cardG = push(this.add.graphics().setDepth(D+2));
      const drawCard = (selected) => {
        cardG.clear();
        cardG.fillStyle(selected ? 0x1a5c1a : 0x0d2a4a, 1);
        cardG.fillRoundedRect(cx - ITEM_W/2, cy - ITEM_H/2, ITEM_W, ITEM_H, 10*S);
        cardG.lineStyle(2*S, selected ? 0x44ff44 : hex, 0.9);
        cardG.strokeRoundedRect(cx - ITEM_W/2, cy - ITEM_H/2, ITEM_W, ITEM_H, 10*S);
      };
      drawCard(isSelected);

      // Orb icon (giữ đúng tỷ lệ cho orb có cánh Lv2)
      const orbSrc = this.textures.exists(orbKey) ? this.textures.get(orbKey).getSourceImage() : null;
      const maxBox = lv >= 2 ? 38 * S : 32 * S;
      const orbScale = orbSrc ? Math.min(maxBox / orbSrc.width, maxBox / orbSrc.height) : 0.4 * S;
      push(this.add.image(cx - ITEM_W/2 + 22*S, cy, orbKey)
        .setScale(orbScale).setDepth(D+3));

      // Ô số + Cấp + Giá bán
      push(this.add.text(cx + 8*S, cy - 15*S, `Ô ${cellIndex} • Lv.${lv}`,
        { fontFamily:"Signika", fontSize:Math.floor(12*S)+"px", color: lv >= 2 ? "#ffe066" : "#ffffff" }
      ).setOrigin(0.5).setDepth(D+3));
      push(this.add.text(cx + 8*S, cy + 9*S, `+${this._formatMoney(sellPrice)}`,
        { fontFamily:"Signika", fontSize:Math.floor(13*S)+"px", color:"#ffdd44", fontStyle:"bold" }
      ).setOrigin(0.5).setDepth(D+3));

      // Zone click
      const zone = push(this.add.zone(cx, cy, ITEM_W, ITEM_H)
        .setInteractive({ useHandCursor: true }).setDepth(D+4));
      zone.on("pointerdown", () => {
        if (this._selectedSellCells[cellIndex]) {
          delete this._selectedSellCells[cellIndex];
          drawCard(false);
        } else {
          this._selectedSellCells[cellIndex] = { cellData, sellPrice };
          drawCard(true);
        }
        this._updateDebtSummary(requiredRent, myCash, D, width, height, S, PH);
      });
    });

    // Summary + nút xác nhận
    this._debtSummaryDepth = D;
    this._updateDebtSummary(requiredRent, myCash, D, width, height, S, PH);
  },

  _updateDebtSummary(requiredRent, myCash, D, width, height, S, PH) {
    // Xóa summary cũ
    if (this._debtSummaryObjs) {
      this._debtSummaryObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    }
    this._debtSummaryObjs = [];
    const push = (o) => { this._debtSummaryObjs.push(o); return o; };

    const totalSell = Object.values(this._selectedSellCells || {})
      .reduce((s, v) => s + v.sellPrice, 0);
    const totalAfter = myCash + totalSell;
    const canPay = totalAfter >= requiredRent;
    const color = canPay ? "#44ff88" : "#ff8888";

    push(this.add.text(width/2, height/2 + PH/2 - 110*S,
      `Bán được: +${this._formatMoney(totalSell)}  →  Tổng: ${this._formatMoney(totalAfter)} / ${this._formatMoney(requiredRent)}`,
      { fontFamily:"Signika", fontSize:Math.floor(15*S)+"px", color, align:"center" }
    ).setOrigin(0.5).setDepth(D+3));

    // Nút xác nhận bán (trái) + Đầu Hàng (phải)
    const mainBtnW = canPay ? 240*S : 240*S;
    const surrBtnW = 170*S;
    const btnGap   = 14*S;
    const mainBtnX = canPay
      ? width/2 - surrBtnW/2 - btnGap/2   // dịch sang trái để nhường chỗ nút Đầu Hàng
      : width/2;                            // giữa khi không chọn được

    this._makePanelBtn(push, mainBtnX, height/2 + PH/2 - 55*S, mainBtnW, 48*S, D,
      canPay ? 0x22aa44 : 0x555555, canPay ? 0x116622 : 0x333333,
      canPay ? "✅ Xác nhận bán & trả nợ" : "Chọn thêm tinh cầu...",
      canPay ? () => {
        const cellsToSell = Object.entries(this._selectedSellCells || {});
        if (cellsToSell.length === 0) return;
        this._clearBankruptcyUI();
        this._stopDarkMapEffect();

        const myUid = this._myUserId();
        const me = this.gamePlayers?.find(p => p.user_id === myUid);
        const myCash = me?.cash || 0;
        const totalSellPrice = cellsToSell.reduce((s, [, v]) => s + v.sellPrice, 0);
        const requiredRentVal = this._bankruptcyRentData.required_rent;

        this.socket.emit("game:sell_and_pay_rent", {
          room_id: this.gameRoomId,
          seller_user_id: myUid,
          buyer_user_id: this._bankruptcyRentData.owner_user_id,
          cells_to_sell: cellsToSell.map(([cellIndex, { sellPrice }]) => ({
            cell_index: Number(cellIndex),
            sell_price: sellPrice
          })),
          total_sell_price: totalSellPrice,
          required_rent: requiredRentVal,
          cash_before: myCash
        });
        this._selectedSellCells = {};
      } : null
    );

    // Nút Đầu Hàng — luôn hiện dù có/không thể trả nợ
    const surrX = canPay
      ? mainBtnX + mainBtnW/2 + btnGap + surrBtnW/2
      : width/2 + mainBtnW/2 + btnGap + surrBtnW/2;
    this._makePanelBtn(push, surrX, height/2 + PH/2 - 55*S, surrBtnW, 48*S, D,
      0x886600, 0x554400, "🏳️ Đầu Hàng", () => {
        this._clearBankruptcyUI();
        this._stopDarkMapEffect();
        this._triggerSurrender();
      });
  },  // ← đóng _updateDebtSummary

  _makePanelBtn(push, cx, cy, bw, bh, D, colorTop, colorBot, label, onClick) {
    const S = this.minRatio;
    const bg = push(this.add.graphics().setDepth(D+3));
    bg.fillStyle(colorTop, 1);
    bg.fillRoundedRect(cx - bw/2, cy - bh/2, bw, bh, 12*S);
    bg.lineStyle(2*S, 0xffffff, 0.18);
    bg.strokeRoundedRect(cx - bw/2, cy - bh/2, bw, bh, 12*S);

    const txt = push(this.add.text(cx, cy, label,
      { fontFamily:"Signika", fontSize:Math.floor(16*S)+"px", color:"#ffffff", fontStyle:"bold" }
    ).setOrigin(0.5).setDepth(D+4));

    if (onClick) {
      const zone = push(this.add.zone(cx, cy, bw, bh)
        .setInteractive({ useHandCursor: true }).setDepth(D+5));
      zone.on("pointerover", () => { bg.setAlpha(0.8); });
      zone.on("pointerout",  () => { bg.setAlpha(1); });
      zone.on("pointerdown", onClick);
    }
  },

  _triggerBankruptcy() {
    if (this.gameRoomId && this.socket) {
      this.socket.emit("game:bankruptcy", {
        room_id: this.gameRoomId,
        user_id: this._myUserId()
      });
    }
  },

  _triggerSurrender() {
    if (this.gameRoomId && this.socket) {
      this._intentionalExit = true;
      try { localStorage.removeItem("activeGame"); } catch(e) {}
      this.socket.emit("game:surrender", {
        room_id: this.gameRoomId,
        user_id: this._myUserId()
      });
    }
  },

  _clearBankruptcyUI() {
    if (this._bankruptcyObjs) {
      this._bankruptcyObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    }
    this._bankruptcyObjs = [];
    if (this._debtSummaryObjs) {
      this._debtSummaryObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    }
    this._debtSummaryObjs = [];
  },

  _showOtherPlayerBankrupt(name) {
    this._showToast(`💀 ${name} đã phá sản!`, "#ff4444", 3500);
  },

  _showBankruptcyLoseScreen(name) {
    const { width, height } = this.scale;
    const S = this.minRatio;
    const D = 300;
    const objs = [];
    const push = o => { objs.push(o); return o; };

    // Overlay đỏ tối dần
    const overlay = push(this.add.rectangle(width/2, height/2, width, height, 0x220000, 0).setDepth(D));
    this.tweens.add({ targets: overlay, fillAlpha: 0.88, duration: 800 });

    // Skull icon
    push(this.add.text(width/2, height/2 - 120*S, "💀",
      { fontSize: Math.floor(72*S)+"px" }
    ).setOrigin(0.5).setDepth(D+1).setAlpha(0));
    this.tweens.add({ targets: objs[objs.length-1], alpha: 1, y: height/2 - 130*S, duration: 600, delay: 400 });

    // Text PHÁ SẢN
    const loseText = push(this.add.text(width/2, height/2 - 20*S, "BẠN ĐÃ PHÁ SẢN",
      { fontFamily:"Signika", fontSize:Math.floor(42*S)+"px",
        color:"#ff3333", fontStyle:"bold",
        stroke:"#000000", strokeThickness: Math.floor(5*S) }
    ).setOrigin(0.5).setDepth(D+1).setAlpha(0).setScale(0.4));
    this.tweens.add({ targets: loseText, alpha: 1, scaleX: 1, scaleY: 1, duration: 500, delay: 700, ease:"Back.easeOut" });

    push(this.add.text(width/2, height/2 + 50*S, "Không đủ tài sản để trả nợ",
      { fontFamily:"Signika", fontSize:Math.floor(20*S)+"px", color:"#ffaaaa" }
    ).setOrigin(0.5).setDepth(D+1).setAlpha(0));
    this.tweens.add({ targets: objs[objs.length-1], alpha: 1, duration: 400, delay: 1000 });

    // Particles đỏ rơi
    for (let i = 0; i < 18; i++) {
      const px = Phaser.Math.Between(0, width);
      const py = Phaser.Math.Between(-50, height/2);
      const dot = push(this.add.circle(px, py, Phaser.Math.Between(3,8)*S, 0xff2222, 0.7).setDepth(D+1));
      this.tweens.add({
        targets: dot, y: py + Phaser.Math.Between(200, 500),
        alpha: 0, duration: Phaser.Math.Between(1200, 2400),
        delay: Phaser.Math.Between(0, 800), ease:"Cubic.easeIn"
      });
    }

    this.time.delayedCall(4500, () => {
      objs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this.scene.start("RoomListScene");
    });
  },

  _showSurrenderLoseScreen(name) {
    const { width, height } = this.scale;
    const S = this.minRatio;
    const D = 300;
    const objs = [];
    const push = o => { objs.push(o); return o; };

    const overlay = push(this.add.rectangle(width/2, height/2, width, height, 0x1a1200, 0).setDepth(D));
    this.tweens.add({ targets: overlay, fillAlpha: 0.88, duration: 800 });

    push(this.add.text(width/2, height/2 - 120*S, "🏳️",
      { fontSize: Math.floor(72*S)+"px" }
    ).setOrigin(0.5).setDepth(D+1).setAlpha(0));
    this.tweens.add({ targets: objs[objs.length-1], alpha: 1, y: height/2 - 130*S, duration: 600, delay: 300 });

    const txt = push(this.add.text(width/2, height/2 - 20*S, "BẠN ĐÃ ĐẦU HÀNG",
      { fontFamily:"Signika", fontSize:Math.floor(42*S)+"px",
        color:"#ffaa00", fontStyle:"bold",
        stroke:"#000000", strokeThickness: Math.floor(5*S) }
    ).setOrigin(0.5).setDepth(D+1).setAlpha(0).setScale(0.4));
    this.tweens.add({ targets: txt, alpha: 1, scaleX: 1, scaleY: 1, duration: 500, delay: 600, ease:"Back.easeOut" });

    push(this.add.text(width/2, height/2 + 50*S, "Bạn đã chọn rút khỏi ván đấu",
      { fontFamily:"Signika", fontSize:Math.floor(20*S)+"px", color:"#ffddaa" }
    ).setOrigin(0.5).setDepth(D+1).setAlpha(0));
    this.tweens.add({ targets: objs[objs.length-1], alpha: 1, duration: 400, delay: 900 });

    this.time.delayedCall(4000, () => {
      objs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this.scene.start("RoomListScene");
    });
  },

  _showSurrenderWaitScreen() {
    const { width, height } = this.scale;
    const S = this.minRatio;
    const D = 290;
    const objs = [];
    const push = o => { objs.push(o); return o; };

    const overlay = push(this.add.rectangle(width/2, height/2, width, height, 0x000a1a, 0.75).setDepth(D));

    push(this.add.text(width/2, height/2 - 60*S, "🏳️ Bạn đã đầu hàng",
      { fontFamily:"Signika", fontSize:Math.floor(28*S)+"px",
        color:"#ffaa44", fontStyle:"bold", stroke:"#000", strokeThickness:4*S }
    ).setOrigin(0.5).setDepth(D+1));

    push(this.add.text(width/2, height/2 + 10*S, "Đồng đội vẫn đang chiến đấu...\nĐang chờ kết thúc ván đấu",
      { fontFamily:"Signika", fontSize:Math.floor(18*S)+"px",
        color:"#aaccff", align:"center" }
    ).setOrigin(0.5).setDepth(D+1));

    // Nút về lobby
    const btnG = push(this.add.graphics().setDepth(D+2));
    const btnW = 200*S, btnH = 46*S;
    const btnX = width/2 - btnW/2, btnY = height/2 + 100*S - btnH/2;
    btnG.fillStyle(0x1a4a8a, 1);
    btnG.fillRoundedRect(btnX, btnY, btnW, btnH, 12*S);
    push(this.add.text(width/2, height/2 + 100*S, "▶ Về Sảnh",
      { fontFamily:"Signika", fontSize:Math.floor(17*S)+"px", color:"#ffffff", fontStyle:"bold" }
    ).setOrigin(0.5).setDepth(D+3));
    const zone = push(this.add.zone(width/2, height/2 + 100*S, btnW, btnH)
      .setInteractive({ useHandCursor: true }).setDepth(D+4));
    zone.on("pointerover",  () => btnG.setAlpha(0.7));
    zone.on("pointerout",   () => btnG.setAlpha(1));
    zone.on("pointerdown",  () => {
      objs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this.scene.start("RoomListScene");
    });

    this._surrenderWaitObjs = objs;
  },

  _showAfkReclaimBanner() {
    this._hideAfkReclaimBanner();
    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const D = 260;
    const bw = Math.round(350 * S);
    const bh = Math.round(44 * S);
    const bx = width / 2;
    const by = height - Math.round(135 * S);

    const bg = this.add.graphics().setDepth(D);
    bg.fillStyle(0x0b2545, 0.92);
    bg.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, bh / 2);
    bg.lineStyle(2 * S, 0x38e8ff, 0.95);
    bg.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, bh / 2);

    const txt = this.add.text(bx, by, "🤖 Bot đang đánh thay (AFK) — Bấm nhận lại điều khiển", {
      fontFamily: "Signika",
      fontSize: `${Math.max(12, Math.floor(15 * S))}px`,
      color: "#ffffff",
      fontStyle: "bold",
      stroke: "#041224",
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(D + 1);

    const zone = this.add.zone(bx, by, bw, bh)
      .setInteractive({ useHandCursor: true })
      .setDepth(D + 2);
    zone.on("pointerdown", () => {
      this.socket?.emit("game:take_control", { room_id: this.gameRoomId });
      this._hideAfkReclaimBanner();
    });

    this._afkReclaimObjs = [bg, txt, zone];
  },

  _hideAfkReclaimBanner() {
    (this._afkReclaimObjs || []).forEach(o => { try { o?.destroy?.(); } catch (_) {} });
    this._afkReclaimObjs = [];
  },

  _showGameOverScreen(isWinner, data, isTeam = false, winnerIds = []) {
    this._stopTurnRollTimer?.();
    this.powerDice?.hide?.();
    this.tarotBtn?.hide?.();

    const myUid = this._myUserId();
    this._matchResultOverlay = showMatchResultOverlay(this, {
      isWinner,
      data: {
        ...data,
        is_team: isTeam,
        winner_ids: winnerIds?.length ? winnerIds : (data?.winner_ids || [data?.winner_user_id]),
      },
      gamePlayers: this.gamePlayers || [],
      myUserId: myUid,
      onClose: () => {
        this._matchResultOverlay = null;
        this.scene.start("RoomListScene");
      },
    });
  },

  _showReconnectingIndicator() {
    if (this._reconnectIndicator) return; // Already showing

    const { width, height } = this.scale;
    
    // Backdrop
    const backdrop = this.add.rectangle(
      width / 2, 
      height / 2, 
      width, 
      height, 
      0x000000, 
      0.5
    ).setDepth(9999).setOrigin(0.5);

    // Panel
    const panelW = 300;
    const panelH = 100;
    const panel = this.add.rectangle(
      width / 2,
      height / 2,
      panelW,
      panelH,
      0x1a1a1a,
      0.95
    ).setDepth(10000).setOrigin(0.5);

    // Text
    const text = this.add.text(
      width / 2,
      height / 2,
      "🔄 Đang kết nối lại...",
      {
        fontFamily: "Signika",
        fontSize: "18px",
        color: "#ffcc00",
        fontStyle: "bold"
      }
    ).setOrigin(0.5).setDepth(10001);

    // Pulse animation
    this.tweens.add({
      targets: text,
      alpha: 0.5,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });

    this._reconnectIndicator = { backdrop, panel, text };
  },

  _hideReconnectingIndicator() {
    if (!this._reconnectIndicator) return;

    try {
      this._reconnectIndicator.backdrop?.destroy();
      this._reconnectIndicator.panel?.destroy();
      this._reconnectIndicator.text?.destroy();
    } catch (e) {
      console.error("Error hiding reconnect indicator:", e);
    }

    this._reconnectIndicator = null;
  }
};
