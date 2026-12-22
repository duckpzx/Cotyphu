// =============================================================================
// src/scenes/board/BoardBankruptcyModals.js — Extracted BoardScene Controller Module
// =============================================================================
import { showMatchResultOverlay } from "../../utils/matchResultOverlay.js";
import { drawCreamModalPanel } from "../../utils/creamPanel.js";
import { createCandyPillButton } from "../../utils/candyButton.js";
import { createEliminationStamp } from "../../utils/boardEliminationStamp.js";
import { showQuickDuelResult } from "../quickDuelView.js";

export const BoardBankruptcyModalsMethods = {
  _startBankruptcyResolution(rentData) {
    this._bankruptcyRentData = rentData;
    this.canRoll = false;
    this.isMyTurn = false;
    this._showDebtPanel();
  },

  _showDebtPanel() {
    this._clearBankruptcyUI();
    this._selectedSellCells = new Map();
    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const D = 3050;
    const cx = width / 2;
    const push = object => { this._bankruptcyObjs.push(object); return object; };

    const rent = this._bankruptcyRentData;
    const requiredRent = Number(rent.required_rent || 0);
    const myUid = Number(this._myUserId());
    const me = this.gamePlayers?.find(player => Number(player.user_id) === myUid);
    const cash = Number(rent.current_cash ?? me?.cash ?? 0);
    const cells = Object.entries(this.cellStates || {})
      .filter(([, data]) => Number(data.owner_user_id) === myUid)
      .map(([index, data]) => ({
        index: Number(index), data,
        sellPrice: Math.floor(Number(data.total_invested ?? data.build_cost ?? 0) * 0.6),
      }));
    const sellable = cells.reduce((total, cell) => total + cell.sellPrice, 0);
    const canRecover = cash + sellable >= requiredRent && cells.length > 0;
    const cols = 4;
    const pageSize = 8;
    const pageCount = Math.ceil(cells.length / pageSize);
    const rows = Math.min(2, Math.ceil(cells.length / cols));
    const gridHeight = rows * 88 - 12;
    const summaryOffset = 212 + gridHeight + (pageCount > 1 ? 64 : 34);
    const pw = 740 * S;
    const ph = (canRecover ? summaryOffset + 105 : 358) * S;
    const left = cx - pw / 2;
    const top = (height - ph) / 2;
    const bottom = top + ph;
    const text = (reg, x, y, label, font, color) => reg(this.add.text(x, y, label, {
      fontFamily: "Signika, sans-serif", fontStyle: "bold",
      fontSize: `${Math.max(10, Math.round(font * S))}px`, color, resolution: 2,
    }).setOrigin(0.5).setDepth(D + 4));

    // One scrim behind the card, with its own input shield.
    push(this.add.rectangle(cx, height / 2, width, height, 0x070c18, 0.53)
      .setDepth(D).setInteractive());
    drawCreamModalPanel(this, { left, top, width: pw, height: ph, radius: 23 * S, depth: D, push });

    text(push, cx, top + 39 * S, canRecover ? "KHÔNG ĐỦ TIỀN MẶT" : "KHÔNG ĐỦ TÀI SẢN", 34, "#67311b");
    const caption = `Tiền thuê tinh cầu ô ${rent.cell_index ?? "—"}`;
    const countdown = text(push, cx, top + 72 * S, caption, 18, "#795531");
    if (rent.deadline_at) {
      const update = () => {
        const left = Math.max(0, Math.ceil((rent.deadline_at - Date.now() - (this.serverClockOffsetMs || 0)) / 1000));
        countdown.setText(left ? `${caption} · Còn ${left}s để chọn` : `${caption} · Đang xử lý`);
      };
      update();
      this._debtClockTimer = this.time.addEvent({ delay: 200, loop: true, callback: update });
    }

    const metrics = [
      { title: "TIỀN THUÊ", value: requiredRent, color: "#a23527", fill: 0xffe9dd },
      { title: "TIỀN MẶT", value: cash, color: "#235776", fill: 0xe7f4fa },
      { title: "CÒN THIẾU", value: Math.max(0, requiredRent - cash), color: "#985018", fill: 0xfff3d8 },
    ];
    const tileW = 208 * S;
    metrics.forEach((metric, i) => {
      const x = cx + (i - 1) * 222 * S;
      const y = top + 124 * S;
      const box = push(this.add.graphics().setDepth(D + 3));
      box.fillStyle(metric.fill, 1).fillRoundedRect(x - tileW / 2, y - 30 * S, tileW, 60 * S, 10 * S);
      box.lineStyle(1.2 * S, 0xc7a379, 0.7).strokeRoundedRect(x - tileW / 2, y - 30 * S, tileW, 60 * S, 10 * S);
      text(push, x, y - 12 * S, metric.title, 16, metric.color);
      text(push, x, y + 10 * S, this._formatMoney(metric.value), 25, metric.color);
    });

    const leave = action => {
      if (!this._bankruptcyObjs.length || this._bankruptcyRentData !== rent) return;
      this._clearBankruptcyUI();
      action();
    };
    if (!canRecover) {
      text(push, cx, top + 208 * S, `Bán hết tinh cầu thu được ${this._formatMoney(sellable)}`, 22, "#624025");
      text(push, cx, top + 244 * S, "Tiền mặt và tài sản bán được vẫn không đủ trả tiền thuê.", 18, "#a23527");
      this._debtButton(push, cx - 124 * S, bottom - 55 * S, 226 * S, S, D, "Xác nhận phá sản", "red",
        () => leave(() => this._triggerBankruptcy()));
      this._debtButton(push, cx + 124 * S, bottom - 55 * S, 226 * S, S, D, "Đầu hàng", "orange",
        () => leave(() => this._triggerSurrender()));
      return;
    }

    text(push, cx, top + 185 * S, "Chọn tinh cầu để bán · Thu lại 60% giá trị đầu tư", 20, "#5a3d22");
    const drawSummary = () => {
      for (const object of this._debtSummaryObjs || []) object.destroy();
      this._debtSummaryObjs = [];
      const addSummary = object => { this._debtSummaryObjs.push(object); return object; };
      const selected = [...this._selectedSellCells.values()];
      const proceeds = selected.reduce((total, cell) => total + cell.sellPrice, 0);
      const available = cash + proceeds;
      const ready = selected.length > 0 && available >= requiredRent;
      const remaining = Math.max(0, requiredRent - available);
      const y = top + summaryOffset * S;
      const summary = addSummary(this.add.graphics().setDepth(D + 3));
      summary.fillStyle(ready ? 0xe1f4db : 0xfff8e5, 1)
        .fillRoundedRect(cx - 324 * S, y - 20 * S, 648 * S, 40 * S, 10 * S);
      text(addSummary, cx, y,
        ready ? `Đủ tiền thuê · Còn lại ${this._formatMoney(available - requiredRent)}`
          : `Bán được +${this._formatMoney(proceeds)} · Còn thiếu ${this._formatMoney(remaining)}`,
        21, ready ? "#286329" : "#8b412a");
      this._debtButton(addSummary, cx - 111 * S, bottom - 40 * S, 280 * S, S, D,
        "Bán & trả tiền thuê", "green", ready ? () => leave(() => {
          this.socket.emit("game:sell_and_pay_rent", {
            room_id: this.gameRoomId,
            seller_user_id: myUid,
            buyer_user_id: rent.owner_user_id,
            cells_to_sell: selected.map(cell => ({ cell_index: cell.index, sell_price: cell.sellPrice })),
            total_sell_price: proceeds,
            required_rent: requiredRent,
            cash_before: cash,
            turn_number: rent.turn_number ?? this.currentTurnNumber,
          });
        }) : null);
      this._debtButton(addSummary, cx + 155 * S, bottom - 40 * S, 202 * S, S, D, "Đầu hàng", "orange",
        () => leave(() => this._triggerSurrender()));
    };

    const drawPage = page => {
      for (const object of this._debtPageObjs || []) object.destroy();
      this._debtPageObjs = [];
      const addPage = object => { this._debtPageObjs.push(object); return object; };
      const gridTop = top + 212 * S;
      const cardW = 154 * S;
      const cardH = 76 * S;
      const pageCells = cells.slice(page * pageSize, (page + 1) * pageSize);
      pageCells.forEach((cell, index) => {
        const x = cx + (index % cols - 1.5) * 166 * S;
        const y = gridTop + (Math.floor(index / cols) * 88 + 38) * S;
        const lv = Math.max(1, Math.min(2, Number(cell.data.level || 1)));
        const color = this._planetColorToHex(cell.data.planet_color);
        const orb = this._hexToOrbKey(color, lv);
        const card = addPage(this.add.graphics().setDepth(D + 3));
        const tick = text(addPage, x + 59 * S, y - 19 * S, "✓", 18, "#237246");
        const redraw = () => {
          const picked = this._selectedSellCells.has(cell.index);
          card.clear().fillStyle(picked ? 0xe0f6de : 0xfffbef, 1);
          card.fillRoundedRect(x - cardW / 2, y - cardH / 2, cardW, cardH, 11 * S);
          card.lineStyle((picked ? 2.8 : 1.5) * S, picked ? 0x449657 : 0xc89d6c, 0.9);
          card.strokeRoundedRect(x - cardW / 2, y - cardH / 2, cardW, cardH, 11 * S);
          tick.setVisible(picked);
        };
        if (this.textures.exists(orb)) {
          const icon = addPage(this.add.image(x - 45 * S, y, orb).setDepth(D + 4));
          icon.setScale(42 * S / Math.max(icon.width, icon.height));
        }
        text(addPage, x + 12 * S, y - 12 * S, `Ô ${cell.index} · Cấp ${lv}`, 18, "#5a412a");
        text(addPage, x + 12 * S, y + 13 * S, `+${this._formatMoney(cell.sellPrice)}`, 21, "#2b6931");
        redraw();
        addPage(this.add.zone(x, y, cardW, cardH).setDepth(D + 5).setInteractive({ useHandCursor: true }))
          .on("pointerup", () => {
            if (this._selectedSellCells.has(cell.index)) this._selectedSellCells.delete(cell.index);
            else this._selectedSellCells.set(cell.index, cell);
            redraw();
            drawSummary();
          });
      });
      if (pageCount > 1) {
        const y = gridTop + (gridHeight + 24) * S;
        text(addPage, cx, y, `${page + 1} / ${pageCount}`, 19, "#5a412a");
        const turnPage = (step, label) => {
          const next = page + step;
          const button = createCandyPillButton(this, {
            x: cx + step * 67 * S, y, w: 52 * S, h: 29 * S, label, variant: "blue",
            depth: D + 4, zoneDepth: D + 5, disabled: next < 0 || next >= pageCount,
            onClick: () => drawPage(next),
          });
          addPage(button.img);
          addPage(button.zone);
        };
        turnPage(-1, "‹");
        turnPage(1, "›");
      }
    };

    drawPage(0);
    drawSummary();
  },

  _debtButton(push, x, y, w, S, D, label, variant, onClick) {
    const button = createCandyPillButton(this, {
      x, y, w, h: 46 * S, label, variant,
      depth: D + 5, zoneDepth: D + 6, fontSize: 20 * S,
      disabled: !onClick, onClick,
    });
    push(button.img);
    push(button.zone);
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
      if (!this._isDemoMode) try { localStorage.removeItem("activeGame"); } catch(e) {}
      this.socket.emit("game:surrender", {
        room_id: this.gameRoomId,
        user_id: this._myUserId()
      });
    }
  },

  _clearBankruptcyUI() {
    this._debtClockTimer?.remove();
    this._debtClockTimer = null;
    for (const key of ["_bankruptcyObjs", "_debtPageObjs", "_debtSummaryObjs"]) {
      for (const object of this[key] || []) {
        if (object.scene) object.destroy();
      }
      this[key] = [];
    }
    this._selectedSellCells = null;
  },

  _showOtherPlayerBankrupt(name) {
    this._showToast(`${name} đã phá sản!`, "#ff6b57", 3000);
  },

  _clearBankruptcyResult() {
    this._bankruptcyExitTimer?.remove(false);
    this._bankruptcyExitTimer = null;
    for (const object of this._bankruptcyResultObjs || []) {
      if (object.scene) object.destroy();
    }
    this._bankruptcyResultObjs = [];
  },

  _showBankruptcyLoseScreen() {
    this._clearBankruptcyResult();
    const { width, height } = this.scale;
    const S = this.minRatio || 1;
    const D = 300;
    const cx = width / 2;
    const cy = height / 2;
    const pw = 510 * S;
    const ph = 265 * S;
    const push = object => { this._bankruptcyResultObjs.push(object); return object; };
    push(this.add.rectangle(cx, cy, width, height, 0x100916, 0.42).setDepth(D).setInteractive());
    drawCreamModalPanel(this, {
      left: cx - pw / 2, top: cy - ph / 2, width: pw, height: ph, radius: 21 * S, depth: D, push,
    });
    push(createEliminationStamp(this, {
      x: cx, y: cy - 57 * S, width: 252 * S, height: 68 * S, depth: D + 4, animate: true,
    }));
    push(this.add.text(cx, cy + 11 * S, "Bạn đã bị loại khỏi ván đấu", {
      fontFamily: "Signika, sans-serif", fontSize: `${Math.round(25 * S)}px`,
      color: "#703b2b", fontStyle: "bold", resolution: 2,
    }).setOrigin(0.5).setDepth(D + 4));
    const exit = () => {
      if (!this._bankruptcyResultObjs.length) return;
      this._clearBankruptcyResult();
      this.scene.start("RoomListScene");
    };
    this._debtButton(push, cx, cy + 76 * S, 245 * S, S, D, "Về danh sách phòng", "blue", exit);
    this._bankruptcyExitTimer = this.time.delayedCall(4500, exit);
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
    this._closeQuickGuide?.();
    if (data.quick_duel) {
      this._matchResultOverlay?.destroy?.();
      this._matchResultOverlay = showQuickDuelResult(this, data, isWinner);
      return;
    }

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
