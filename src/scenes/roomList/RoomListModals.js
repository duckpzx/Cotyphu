// =============================================================================
// src/scenes/roomList/RoomListModals.js — Extracted RoomListScene Module
// =============================================================================
import { ROLL_LIMITS, roomMode, ruleName } from "../../shared/roomRules.js";
import { SERVER_URL } from "../../config.js";
import { setupClickSound, playTabSound, playOutSound } from "../../utils/clickSound.js";
import { createLoadingOverlay } from "../../utils/loadingOverlay.js";
import { createCandyPillButton, getCandyPillBgTexture } from "../../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle } from "../../utils/creamPanel.js";
import {
  getModalHeaderBarTexture,
  getModalTitleTextTexture,
  getNoticeIconTexture,
  drawRecessedBeigeTray,
  showGameToast,
  showGameAlertModal,
} from "../../utils/gameNotice.js";

export const RoomListModalsMethods = {
  _getGreenModalHeaderTexture(w, h, r) {
    return getModalHeaderBarTexture(this, w, h, r, "green");
  },

  _getModalTitleTexture(text) {
    return getModalTitleTextTexture(this, text, 25);
  },

  _getModalFieldLabelTexture(text) {
    const key = `modal_field_lbl_v1_${text}`;
    const DPR = 2;
    const fs = 18;
    const padX = 8, padY = 6;
    if (!this.textures.exists(key)) {
      const tmp = document.createElement("canvas").getContext("2d");
      tmp.font = `900 ${fs}px "Signika", sans-serif`;
      const tw = Math.ceil(tmp.measureText(text).width);
      const cw = tw + padX * 2;
      const ch = fs + padY * 2;

      const cvs = document.createElement("canvas");
      cvs.width = cw * DPR;
      cvs.height = ch * DPR;
      const ctx = cvs.getContext("2d");
      ctx.scale(DPR, DPR);

      ctx.font = `900 ${fs}px "Signika", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      const tx = padX, ty = ch / 2 + 0.5;
      // Bóng mềm cực nhẹ + viền xám than chuẩn mẫu "Loại phòng / Kiểu chơi / Mức cược"
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.16)";
      ctx.shadowBlur = 1.5;
      ctx.shadowOffsetY = 1.2;
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = "#3a3d42";
      ctx.strokeText(text, tx, ty);
      ctx.restore();

      ctx.lineWidth = 3.6;
      ctx.strokeStyle = "#3a3d42";
      ctx.strokeText(text, tx, ty);

      // Lòng chữ trắng sáng chuyển bạc nhẹ ở nửa dưới
      const fg = ctx.createLinearGradient(0, ty - fs * 0.45, 0, ty + fs * 0.45);
      fg.addColorStop(0.0, "#ffffff");
      fg.addColorStop(0.52, "#f0f3f6");
      fg.addColorStop(1.0, "#cfd6de");
      ctx.fillStyle = fg;
      ctx.fillText(text, tx, ty);

      this.textures.addCanvas(key, cvs);
      this._modalTxtSizes = this._modalTxtSizes || {};
      this._modalTxtSizes[key] = { w: cw, h: ch };
    }
    const sz = this._modalTxtSizes?.[key] || { w: 120, h: 30 };
    return { key, w: sz.w, h: sz.h };
  },

  _buildModalShell(width, height, title, modalW, modalH) {
    const cx = width / 2, cy = height / 2;
    const px = cx - modalW / 2, py = cy - modalH / 2;
    const R = 18, D = 100;
    const HDR_H = 54;

    // Dimmer — graphics only, không dùng zone
    const dimmer = this.add.graphics().setDepth(D);
    dimmer.fillStyle(0x000000, 0.62);
    dimmer.fillRect(0, 0, width, height);
    dimmer.setAlpha(0);
    this.tweens.add({ targets: dimmer, alpha: 1, duration: 200 });

    const allObjects = [dimmer];
    const addObj = (o) => { allObjects.push(o); return o; };

    // Bộ khung Panel kem lanh chuẩn FriendPanel / CSKH (vân lanh, viền trắng, chỉ khâu đứt nét)
    const panelImg = drawCreamBoxPanel(this, {
      left: px,
      top: py,
      width: modalW,
      height: modalH,
      radius: R,
      depth: D + 1,
      push: addObj,
    });

    // Thanh tiêu đề xanh lá caro dịu bóng chuẩn ảnh mẫu — phủ kín hoàn toàn viền trên & 2 góc
    const hdr = this._getGreenModalHeaderTexture(modalW, HDR_H, R);
    const hdrImg = addObj(
      this.add.image(cx, py - hdr.bleed, hdr.key)
        .setOrigin(0.5, 0)
        .setDisplaySize(hdr.w, hdr.h)
        .setDepth(D + 2)
    );

    // Tiêu đề căn giữa thanh xanh lá — chữ kem ấm viền nâu ô-liu chuẩn mẫu
    const titleTex = this._getModalTitleTexture(title);
    const titleTxt = addObj(
      this.add.image(cx, py + HDR_H / 2, titleTex.key)
        .setOrigin(0.5)
        .setDisplaySize(titleTex.w, titleTex.h)
        .setDepth(D + 5)
    );

    // Close button — góc phải trên ôm sát thanh header xanh
    const closeR = 22;
    const closeX = px + modalW - 4, closeY = py + 4;
    const closeImg = addObj(
      this.add.image(closeX, closeY, "close")
        .setDisplaySize(closeR * 2.15, closeR * 2.15)
        .setDepth(D + 6)
    );

    const closeZone = addObj(
      this.add.zone(closeX, closeY, closeR * 2.4, closeR * 2.4)
        .setInteractive({ cursor: "pointer" }).setDepth(D + 7)
    );
    closeZone.on("pointerover",  () => closeImg.setScale(closeImg.scaleX * 1.06, closeImg.scaleY * 1.06));
    closeZone.on("pointerout",   () => closeImg.setDisplaySize(closeR * 2.15, closeR * 2.15));

    let closing = false;
    const cleanup = () => {
      this.events.off("shutdown", cleanup);
      if (this._modalGroup === allObjects) this._modalGroup = null;
      allObjects.splice(0).forEach(o => { try { o?.destroy?.(); } catch {} });
    };
    this._modalGroup = allObjects;
    this.events.once("shutdown", cleanup);
    const destroy = () => {
      if (closing) return;
      closing = true;
      allObjects.forEach(o => o.disableInteractive?.());
      this.tweens.add({
        targets: dimmer, alpha: 0, duration: 150,
        onComplete: cleanup
      });
      const fadeTargets = allObjects.filter(o => o && o !== dimmer && typeof o.setAlpha === "function");
      this.tweens.add({ targets: fadeTargets,
        alpha: 0, duration: 120, ease: 'Quad.easeIn' });
    };

    closeZone.on("pointerdown", destroy);

    const outsideZone = addObj(
      this.add.zone(cx, cy, width, height)
        .setInteractive().setDepth(99)
    );
    outsideZone.on("pointerdown", (p) => {
      const inside = p.x >= px && p.x <= px + modalW && p.y >= py && p.y <= py + modalH;
      if (!inside) destroy();
    });

    return {
      px, py, cx, cy, modalW, modalH, HDR_H, D,
      labelX: px + 34,
      trayX: px + 162,
      trayW: modalW - 194,
      allObjects, destroy, addObj, get closing() { return closing; }
    };
  },

  _drawModalRecessedTray(shell, topY, trayH, labelTxt = "") {
    const { trayX, trayW, labelX, D } = shell;
    const trayBg = this.add.graphics().setDepth(D + 3);
    // Bóng sáng mỏng bên dưới khay lõm
    trayBg.fillStyle(0xfffdf2, 0.72);
    trayBg.fillRoundedRect(trayX, topY + 2, trayW, trayH, 10);
    // Nền khay lõm 3D màu be ấm
    trayBg.fillGradientStyle(0xd9c293, 0xd9c293, 0xe8d7b2, 0xe8d7b2, 1);
    trayBg.fillRoundedRect(trayX, topY, trayW, trayH, 10);
    // Bóng đổ trên đỉnh bên trong tạo cảm giác lõm 3D
    trayBg.fillStyle(0x8a6124, 0.14);
    trayBg.fillRoundedRect(trayX + 1, topY + 1, trayW - 2, 7, { tl: 9, tr: 9, bl: 0, br: 0 });
    // Viền nâu mềm của khay
    trayBg.lineStyle(1.5, 0xb59155, 0.85);
    trayBg.strokeRoundedRect(trayX, topY, trayW, trayH, 10);
    shell.addObj(trayBg);

    if (labelTxt) {
      const lblTex = this._getModalFieldLabelTexture(labelTxt);
      const lbl = this.add.image(labelX - 8, topY + trayH / 2, lblTex.key)
        .setOrigin(0, 0.5)
        .setDisplaySize(lblTex.w, lblTex.h)
        .setDepth(D + 4);
      shell.addObj(lbl);
    }
    return trayBg;
  },

  _modalDash(g, left, top, w, h, r, color) {
    g.lineStyle(1.8, color, 0.65);
    const dash = 9, skip = 7;
    const seg = (x1, y1, x2, y2) => {
      const len = Math.hypot(x2-x1, y2-y1), ax = (x2-x1)/len, ay = (y2-y1)/len;
      for (let d = 0; d < len; d += dash+skip) {
        const e = Math.min(d+dash, len);
        g.beginPath(); g.moveTo(x1+ax*d, y1+ay*d); g.lineTo(x1+ax*e, y1+ay*e); g.strokePath();
      }
    };
    seg(left+r, top, left+w-r, top); seg(left+w, top+r, left+w, top+h-r);
    seg(left+w-r, top+h, left+r, top+h); seg(left, top+h-r, left, top+r);
    [{ a:180,b:270,cx:left+r,cy:top+r }, { a:270,b:360,cx:left+w-r,cy:top+r },
     { a:0,b:90,cx:left+w-r,cy:top+h-r }, { a:90,b:180,cx:left+r,cy:top+h-r }]
    .forEach(c => {
      g.beginPath(); g.arc(c.cx, c.cy, r, Phaser.Math.DegToRad(c.a), Phaser.Math.DegToRad(c.b)); g.strokePath();
    });
  },

  _buildOptionRow(shell, rowY, labelTxt, options, isMulti, defaultSel, linkedRow = null, skipTray = false) {
    const { trayX, D } = shell;
    const ROW_H  = 54;

    if (!skipTray) {
      this._drawModalRecessedTray(shell, rowY - ROW_H / 2, ROW_H, labelTxt);
    }

    const BTN_START_X = trayX + 14;
    const btnH = 38, btnGap = 11;

    let selected = new Set(
      Array.isArray(defaultSel) ? defaultSel : defaultSel != null ? [defaultSel] : []
    );
    const btnRefs = [];

    const redraw = () => {
      btnRefs.forEach(({ img, txt, val, bw }) => {
        const on = selected.has(val);
        const bgTex = getCandyPillBgTexture(this, bw, btnH, on ? "cyan" : "tan", false);
        img.setTexture(bgTex.key).setDisplaySize(bgTex.displayW, bgTex.displayH);
        if (on) {
          txt.setColor("#f4f8fb").setStroke("#343b42", 2.8);
          txt.setShadow(0, 1.5, "rgba(0,0,0,0.45)", 1, false, true);
        } else {
          txt.setColor("#5c3508").setStroke("#fff9e6", 1.5);
          txt.setShadow(0, 0, "transparent", 0, false, false);
        }
      });
    };

    let curX = BTN_START_X;
    options.forEach(opt => {
      const bw    = opt.w || 72;
      const btnCX = curX + bw / 2;
      const initTex = getCandyPillBgTexture(this, bw, btnH, "tan", false);
      const img = this.add.image(btnCX, rowY, initTex.key)
        .setDisplaySize(initTex.displayW, initTex.displayH)
        .setDepth(D + 4);

      let txt, iconImg = null;
      if (opt.icon) {
        const iconSize = opt.icon === "versus" ? 35 : 25;
        // Tạo text tạm để đo width
        const tmpTxt = this.add.text(0, -9999, opt.label, { fontFamily: "Signika", fontSize: "14px", fontStyle: "bold" });
        const textW  = tmpTxt.width;
        tmpTxt.destroy();
        const cw = iconSize + 4 + textW;
        const startIconX = btnCX - cw / 2 + iconSize / 2;
        iconImg = this.add.image(startIconX, rowY, opt.icon)
          .setDisplaySize(iconSize, iconSize).setDepth(D + 5);
        txt = this.add.text(startIconX + iconSize / 2 + 4, rowY, opt.label, {
          fontFamily: "Signika", fontSize: "14px", color: "#5c3508", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(D + 5);
        shell.addObj(iconImg);
      } else {
        txt = this.add.text(btnCX, rowY, opt.label, {
          fontFamily: "Signika", fontSize: "14.5px", color: "#5c3508", fontStyle: "bold",
        }).setOrigin(0.5).setDepth(D + 5);
      }

      const zone = this.add.zone(btnCX, rowY, bw, btnH)
        .setInteractive({ cursor: "pointer" }).setDepth(D + 6);

      zone.on("pointerover", () => {
        const on = selected.has(opt.val);
        const hTex = getCandyPillBgTexture(this, bw, btnH, on ? "cyan" : "tan", true);
        img.setTexture(hTex.key);
      });
      zone.on("pointerout", () => {
        const on = selected.has(opt.val);
        const nTex = getCandyPillBgTexture(this, bw, btnH, on ? "cyan" : "tan", false);
        img.setTexture(nTex.key);
      });
      zone.on("pointerdown", () => {
        if (isMulti) {
          if (selected.has(opt.val)) selected.delete(opt.val);
          else selected.add(opt.val);
        } else {
          selected = new Set([opt.val]);
          // Nếu có linkedRow thì clear selection của row đó
          if (linkedRow) linkedRow.clearSelection();
        }
        redraw();
        rowApi.onChange?.();
        this.tweens.add({ targets: img, y: rowY + 1.5, duration: 55, yoyo: true });
      });

      btnRefs.push({ img, txt, iconImg, val: opt.val, bxRef: btnCX, bw });
      shell.addObj(img); shell.addObj(txt); shell.addObj(zone);
      curX += bw + btnGap;
    });

    redraw();
    const rowApi = {
      getValue:       () => isMulti ? [...selected] : ([...selected][0] ?? null),
      clearSelection: () => { selected = new Set(); redraw(); },
      setLinked:      (other) => { linkedRow = other; },
      setValue:       (val) => { selected = new Set([val]); redraw(); },
    };
    return rowApi;
  },


  _showCreateRoomModal(width, height, quick = false) {
    if (this._modalGroup?.length) return;
    const modalW = 686;
    const modalH = quick ? 438 : 542;
    const shell = this._buildModalShell(width, height, quick ? "Chơi nhanh" : "Tạo Phòng", modalW, modalH);
    const { py, cx, D } = shell;
    const R1 = py + 96;
    const R2 = quick ? R1 : R1 + 62;
    const RULE_Y = R2 + 62;
    const BET_TOP = RULE_Y + 36;
    const BET_H = 104;
    const R3       = BET_TOP + 28;
    const R4       = BET_TOP + 76;
    const PW_TOP   = BET_TOP + BET_H + 12;
    const PW_H     = 54;
    const PW_Y     = PW_TOP + PW_H / 2;
    const BTN_Y    = py + modalH - 46;

    const roomRow = quick ? null : this._buildOptionRow(shell, R1, "Loại phòng", [
      { label: "Tự do",  val: "free",    w: 145 },
      { label: "Nội bộ", val: "private", w: 145 },
    ], false, "free");

    const modeRow = this._buildOptionRow(shell, R2, "Người chơi", [
      { label: "2",     val: 2,      w: 82 },
      { label: "3",     val: 3,      w: 82 },
      { label: "4",     val: 4,      w: 82 },
      { label: "Team",  val: "team", w: 132, icon: "versus" },
    ], false, quick ? 2 : 4);

    const ruleRow = this._buildOptionRow(shell, RULE_Y, "Chế độ", ROLL_LIMITS.map(val => ({
      label: ruleName(val), val, w: val ? 108 : 98,
    })), false, 0);

    // 1 khay lõm 3D thống nhất chứa cả 2 hàng Mức cược
    this._drawModalRecessedTray(shell, BET_TOP, BET_H, "Mức cược");

    const betRow1 = this._buildOptionRow(shell, R3, "", [
      { label: "5K",   val: 5000,   w: 102, icon: "coin" },
      { label: "20K",  val: 20000,  w: 102, icon: "coin" },
      { label: "50K",  val: 50000,  w: 102, icon: "coin" },
      { label: "200K", val: 200000, w: 108, icon: "coin" },
    ], quick, 5000, null, true);

    // betRow2 dùng chung selectedBet với betRow1
    const betRow2 = this._buildOptionRow(shell, R4, "", [
      { label: "500K", val: 500000,  w: 102, icon: "coin" },
      { label: "1M",   val: 1000000, w: 102, icon: "coin" },
      { label: "5M",   val: 5000000, w: 102, icon: "coin" },
    ], quick, null, betRow1, true);
    betRow1.setLinked(betRow2);


    const hint = shell.addObj(this.add.text(cx, quick ? py + 320 : py + 448, "", {
      fontFamily: "Signika", fontSize: "16px", fontStyle: "bold", color: "#12633e",
    }).setOrigin(0.5).setDepth(D + 5));
    const refreshHint = () => {
      const limit = ruleRow.getValue();
      const side = modeRow.getValue() === "team" ? "đội" : "người";
      hint.setColor("#12633e").setText(limit
        ? "Cả bàn tung " + limit + " lần, kể cả lượt thêm. So tiền mặt + vốn Tinh Cầu theo " + side + "."
        : "Luật thường · Không giới hạn số lần tung" + (modeRow.getValue() === 2 ? " · Solo tối đa 15 phút" : ""));
    };
    ruleRow.onChange = modeRow.onChange = betRow1.onChange = betRow2.onChange = refreshHint;
    refreshHint();
    if (quick) shell.addObj(this.add.text(cx, py + 344, "Chỉ ghép phòng tự do · Có thể chọn nhiều mức cược", {
      fontFamily: "Signika", fontSize: "15px", color: "#75501f",
    }).setOrigin(0.5).setDepth(D + 5));

    const getPassword = quick ? null : this._buildRoomPassword(shell, PW_TOP, PW_H, PW_Y, roomRow);
    let submitting = false;
    this._buildModalBtn(shell, cx, BTN_Y, 230, 54, quick ? 0x48ad09 : 0xe07800, 0xffaa22,
      quick ? "Bắt đầu" : "Tạo Phòng", async () => {
        if (shell.closing || submitting) return;
        const bets = [betRow1.getValue(), betRow2.getValue()].flat().filter(Boolean);
        const error = text => hint.setText(text).setColor("#ad2d16");
        if (!bets.length) return error("Chọn ít nhất một mức cược.");
        const balance = this._getArenaBalance();
        if (balance !== null && bets.some(b => b > balance)) return error("Không đủ Ecoin. Hãy bỏ mức cược vượt số dư.");
        const mode = modeRow.getValue();
        const roll_limit = ruleRow.getValue();
        if (quick) {
          const player = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
          if (!player?.token) return error("Bạn chưa đăng nhập.");
          shell.destroy();
          this._startRoomSearch(player.token, { match_mode: roomMode(mode), roll_limit, bets });
          return;
        }
        const type = roomRow.getValue();
        const password = type === "private" ? getPassword() : null;
        if (type === "private" && !password) return error("Hãy nhập mật khẩu cho phòng nội bộ.");
        submitting = true;
        await this.createRoomRequest({ type, mode, roll_limit, bet: bets[0], password });
        if (!shell.closing && shell.allObjects.length) shell.destroy();
      });
  },

  _startRoomSearch(token, filter) {
    const { width, height } = this.scale;
    const shell = this._buildModalShell(width, height, "Ghép trận", 514, 328);
    const { cx, py, D, addObj } = shell;
    const socket = io(SERVER_URL, { auth: { token }, autoConnect: false, reconnection: false, timeout: 8000 });
    this._quickRoomSearch = socket;
    let done = false;
    const label = (x, y, value, size, color, origin = 0.5) => addObj(this.add.text(x, py + y, value, {
      fontFamily: "Signika", fontSize: size + "px", fontStyle: "bold", color,
    }).setOrigin(origin, 0.5).setDepth(D + 5));
    this._drawModalRecessedTray({ ...shell, trayX: cx - 224, trayW: 448 }, py + 72, 112);
    const seat = filter.match_mode === "team_2v2" ? "Team 2v2" : "Solo " + filter.match_mode.slice(-1) + " người";
    const fmt = bet => bet >= 1000000 ? bet / 1000000 + "M" : bet / 1000 + "K";
    label(cx - 196, 94, "Phòng tự do", 17, "#715125", 0);
    label(cx - 196, 128, "Chế độ", 17, "#715125", 0);
    label(cx - 196, 162, "Mức cược", 17, "#715125", 0);
    label(cx + 196, 94, seat, 18, "#006375", 1);
    label(cx + 196, 128, ruleName(filter.roll_limit), 18, "#006375", 1);
    const betText = label(cx + 196, 162, filter.bets.map(fmt).join(" · "), 17, "#006375", 1);
    if (betText.width > 278) betText.setScale(278 / betText.width);
    const status = label(cx, 219, "Đang kết nối…", 20, "#764217");
    const cancel = createCandyPillButton(this, {
      x: cx, y: py + 275, w: 196, h: 48, label: "Hủy tìm", variant: "orange",
      depth: D + 5, zoneDepth: D + 7, onClick: shell.destroy,
    });
    addObj(cancel.img);
    addObj(cancel.zone);
    const start = Date.now();
    let accepted = false;
    let handshake;
    const clock = this.time.addEvent({ delay: 500, loop: true, callback: () => {
      if (!done && accepted) {
        const secs = Math.floor((Date.now() - start) / 1000);
        status.setText("Đang tìm đối thủ  ·  " + Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0"));
      }
    } });
    const stop = () => {
      handshake?.remove();
      clock.remove();
      if (this._quickRoomSearch === socket) this._quickRoomSearch = null;
      if (!done && socket.connected) socket.emit("room:search_cancel");
      socket.removeAllListeners();
      socket.disconnect();
    };
    addObj({ destroy: stop });
    const fail = message => {
      if (done || shell.closing) return;
      done = true;
      shell.destroy();
      this.showAlert(message);
    };
    socket.once("connect", () => {
      handshake = this.time.delayedCall(8000, () => fail("Máy chủ chưa xác nhận ghép trận. Kiểm tra kết nối hoặc phiên bản máy chủ."));
      socket.emit("room:search", filter);
    });
    socket.once("room:search_ready", () => {
      accepted = true;
      handshake?.remove();
    });
    socket.on("connect_error", () => fail("Không kết nối được máy chủ."));
    socket.on("disconnect", () => fail("Mất kết nối khi đang tìm phòng."));
    socket.on("room:search_error", data => fail(data.message));
    socket.once("room:found", ({ room }) => {
      if (done || shell.closing) return;
      done = true;
      shell.allObjects.forEach(o => { if (o.depth > D) o.disableInteractive?.(); });
      cancel.img.setVisible(false);
      betText.setText(fmt(Number(room.bet_ecoin)) + " Ecoin").setScale(1);
      status.setText("Đã tìm thấy đối thủ!").setColor("#147041");
      label(cx, 268, "Đang vào phòng #" + room.id + "…", 18, "#764217");
      this.time.delayedCall(850, () => this._enterRoom(room, null));
    });
    socket.connect();
  },

  _buildRoomPassword(shell, PW_TOP, PW_H, PW_Y, roomRow) {
    const { trayX, trayW, D } = shell;
    this._drawModalRecessedTray(shell, PW_TOP, PW_H, "Mật khẩu");

    const INP_X = trayX + 12, INP_W = trayW - 24, INP_H = 38;
    const INP_Y = PW_Y - INP_H / 2;
    const inpBg = this.add.graphics().setDepth(D + 4);
    inpBg.fillStyle(0xffffff, 1);
    inpBg.fillRoundedRect(INP_X, INP_Y, INP_W, INP_H, 10);
    inpBg.lineStyle(2, 0xb89040, 0.75);
    inpBg.strokeRoundedRect(INP_X, INP_Y, INP_W, INP_H, 10);
    shell.addObj(inpBg);

    // Fake input bằng Phaser Text + keyboard (tránh DOM issues)
    let pwValue = "";
    const PLACEHOLDER = "Để trống nếu không cần mật khẩu";
    let inputActive = false;

    const pwText = this.add.text(INP_X + 12, PW_Y, PLACEHOLDER, {
      fontFamily: "Signika", fontSize: "14px",
      color: "#b09060",
    }).setOrigin(0, 0.5).setDepth(D + 5);
    shell.addObj(pwText);

    // Cursor blink
    const cursor = this.add.text(0, PW_Y, "|", {
      fontFamily: "Signika", fontSize: "15px", color: "#5a2d00",
    }).setOrigin(0, 0.5).setDepth(D + 5).setVisible(false);
    shell.addObj(cursor);
    let cursorTween = this.tweens.add({
      targets: cursor, alpha: 0, duration: 500, yoyo: true, repeat: -1, paused: true,
    });
    shell.addObj({ destroy: () => cursorTween.stop() });

    const updateDisplay = () => {
      const display = pwValue || (inputActive ? "" : PLACEHOLDER);
      const color   = pwValue ? "#5a2d00" : (inputActive ? "#5a2d00" : "#b09060");
      pwText.setText(display).setColor(color);
      // Update cursor position
      const textW = pwText.width < INP_W - 20 ? pwText.width : INP_W - 20;
      cursor.setPosition(INP_X + 12 + Math.min(textW, INP_W - 28), PW_Y);
    };

    // Click vào ô input → activate
    const inpZone = this.add.zone(INP_X + INP_W/2, PW_Y, INP_W, INP_H)
      .setInteractive({ cursor: "text" }).setDepth(D + 6);
    inpZone.on("pointerdown", () => {
      inputActive = true;
      cursor.setVisible(true);
      cursorTween.resume();
      // Viền sáng khi active
      inpBg.clear();
      inpBg.fillStyle(0xffffff, 1);
      inpBg.fillRoundedRect(INP_X, INP_Y, INP_W, INP_H, 10);
      inpBg.lineStyle(2.5, 0x00aacc, 1);
      inpBg.strokeRoundedRect(INP_X, INP_Y, INP_W, INP_H, 10);
      updateDisplay();
    });
    shell.addObj(inpZone);

    // Keyboard input
    const onKey = (evt) => {
      if (!inputActive) return;
      const k = evt.key;
      if (k === "Backspace") {
        pwValue = pwValue.slice(0, -1);
      } else if (k === "Enter" || k === "Escape") {
        inputActive = false;
        cursor.setVisible(false);
        cursorTween.pause();
        inpBg.clear();
        inpBg.fillStyle(0xffffff, 1);
        inpBg.fillRoundedRect(INP_X, INP_Y, INP_W, INP_H, 10);
        inpBg.lineStyle(2, 0xb89040, 0.75);
        inpBg.strokeRoundedRect(INP_X, INP_Y, INP_W, INP_H, 10);
      } else if (k.length === 1 && pwValue.length < 20) {
        pwValue += k;
      }
      // Auto-select "Nội bộ" khi có mật khẩu, "Tự do" khi xóa hết
      if (pwValue.length > 0) roomRow.setValue("private");
      else roomRow.setValue("free");
      updateDisplay();
    };
    window.addEventListener("keydown", onKey);
    // Cleanup keyboard listener khi destroy
    shell.addObj({ destroy: () => window.removeEventListener("keydown", onKey) });

    return () => pwValue.trim();
  },

  _buildModalBtn(shell, bx, by, bw, bh, c1, c2, label, cb) {
    const { D } = shell;
    const btn = createCandyPillButton(this, {
      x: bx, y: by, w: bw, h: bh,
      label,
      colorHint: c1,
      depth: D + 5,
      zoneDepth: D + 7,
      onClick: cb,
    });
    shell.addObj(btn.img);
    shell.addObj(btn.zone);
  },

  _buildPillBtn(bx, by, bw, bh, c1, c2, label, cb) {
    createCandyPillButton(this, {
      x: bx, y: by, w: bw, h: bh,
      label,
      colorHint: c1,
      depth: 5,
      zoneDepth: 7,
      onClick: cb,
    });
  },

  _enterRoom(room, enteredPassword) {
    this.cameras.main.fadeOut(200);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("RoomScene", {
        roomData: { ...room, enteredPassword }
      });
    });
  },

  _showRoomLockedAlert(msg) {
    showGameAlertModal(this, {
      title: "Phòng Đang Chơi",
      message: msg || "Phòng này đang trong trận đấu!",
      variant: "orange",
      icon: "lock",
      okLabel: "Đã hiểu",
      okVariant: "orange",
      depth: 220,
    });
  },

  _showPasswordModal(room) {
    if (this._modalGroup?.length) return;
    const { width, height } = this.scale;
    const modalW = 476;
    const modalH = 304;
    const shell = this._buildModalShell(width, height, "Nhập Mật Khẩu", modalW, modalH);
    const { px, py, cx, D, addObj } = shell;

    // ── Pill thông tin phòng (Số phòng + Mức cược) ──────────────────────────
    const infoY = py + 78;
    const betVal = Number(room?.bet ?? room?.bet_ecoin ?? 0);
    const betStr = betVal >= 1000000
      ? `${(betVal / 1000000).toFixed(betVal % 1000000 === 0 ? 0 : 1)}M`
      : betVal >= 1000 ? `${Math.round(betVal / 1000)}K` : String(betVal);
    const hasCoin = this.textures.exists("coin");
    const roomInfoLeft = `Phòng #${room?.id ?? "?"}  ·  Nội bộ`;
    const roomInfoRight = betVal > 0 ? `${betStr} Ecoin` : "";

    const infoStyle = { fontFamily: "Signika", fontSize: "13.5px", color: "#6a3d0d", fontStyle: "bold" };
    const infoLeftTxt = addObj(this.add.text(0, infoY, roomInfoLeft, infoStyle).setOrigin(0, 0.5).setDepth(D + 5));
    let infoCoin = null;
    let infoRightTxt = null;
    let contentW = infoLeftTxt.width;
    if (roomInfoRight) {
      contentW += 12 + (hasCoin ? 20 : 0);
      infoRightTxt = addObj(
        this.add.text(0, infoY, roomInfoRight, {
          fontFamily: "Signika", fontSize: "13.5px", color: "#156d3d", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(D + 5)
      );
      contentW += infoRightTxt.width;
    }
    const pillW = Math.min(modalW - 56, Math.ceil(contentW + 30));
    const pillH = 27;
    const infoPillG = addObj(this.add.graphics().setDepth(D + 4));
    infoPillG.fillStyle(0xf2e0b2, 0.92);
    infoPillG.fillRoundedRect(cx - pillW / 2, infoY - pillH / 2, pillW, pillH, pillH / 2);
    infoPillG.lineStyle(1.3, 0xc79e52, 0.85);
    infoPillG.strokeRoundedRect(cx - pillW / 2, infoY - pillH / 2, pillW, pillH, pillH / 2);

    let cursorX = cx - contentW / 2;
    infoLeftTxt.setX(cursorX);
    cursorX += infoLeftTxt.width + 10;
    if (roomInfoRight) {
      if (hasCoin) {
        infoCoin = addObj(
          this.add.image(cursorX + 9, infoY, "coin").setDisplaySize(18, 18).setDepth(D + 5)
        );
        cursorX += 20;
      }
      infoRightTxt.setX(cursorX);
    }

    // ── Khay lõm 3D màu be ấm chứa ô nhập mật khẩu ─────────────────────────
    const TRAY_X = px + 26;
    const TRAY_W = modalW - 52;
    const TRAY_Y = py + 101;
    const TRAY_H = 66;
    const INP_W = TRAY_W - 22;
    const INP_H = 44;
    const INP_CY = TRAY_Y + TRAY_H / 2;

    drawRecessedBeigeTray(this, {
      x: TRAY_X,
      y: TRAY_Y,
      w: TRAY_W,
      h: TRAY_H,
      radius: 12,
      depth: D + 3,
      push: addObj,
    });

    // Container ôm toàn bộ cụm ô input để rung mượt khi sai mật khẩu
    const inpContainer = addObj(this.add.container(cx, INP_CY).setDepth(D + 5));
    const inpBg = this.add.graphics();
    inpContainer.add(inpBg);

    let inputState = "focus"; // "idle" | "focus" | "error"
    const drawInpBg = (state = inputState) => {
      inputState = state;
      const x = -INP_W / 2;
      const y = -INP_H / 2;
      inpBg.clear();
      if (state === "focus") {
        inpBg.lineStyle(5, 0x26b5e8, 0.22);
        inpBg.strokeRoundedRect(x - 1, y - 1, INP_W + 2, INP_H + 2, 11);
      } else if (state === "error") {
        inpBg.lineStyle(5, 0xe53935, 0.24);
        inpBg.strokeRoundedRect(x - 1, y - 1, INP_W + 2, INP_H + 2, 11);
      }
      inpBg.fillStyle(0xfffef8, 1);
      inpBg.fillRoundedRect(x, y, INP_W, INP_H, 10);
      // Bóng lõm siêu nhẹ bên trong đỉnh input
      inpBg.fillStyle(0x8a6124, 0.08);
      inpBg.fillRoundedRect(x + 2, y + 1, INP_W - 4, 5, { tl: 8, tr: 8, bl: 0, br: 0 });
      const borderColor = state === "error" ? 0xd92e26 : (state === "focus" ? 0x189ed6 : 0xb89040);
      const borderWidth = state === "idle" ? 1.8 : 2.3;
      inpBg.lineStyle(borderWidth, borderColor, state === "idle" ? 0.82 : 1);
      inpBg.strokeRoundedRect(x, y, INP_W, INP_H, 10);
    };
    drawInpBg("focus");

    // Icon ổ khóa 3D bên trái input
    const lockIcTex = getNoticeIconTexture(this, "lock", 26);
    const lockIc = this.add.image(-INP_W / 2 + 22, 0, lockIcTex.key).setDisplaySize(24, 24);
    inpContainer.add(lockIc);

    // Trạng thái nhập liệu (auto-focus ngay khi mở để gõ liền)
    let pwVal = "";
    let active = true;
    let showPw = false;
    let submitting = false;
    const HOLDER = "Nhập mật khẩu phòng...";
    const textStartX = -INP_W / 2 + 42;
    const maxTextW = INP_W - 88;

    const pwTxt = this.add.text(textStartX, 0, HOLDER, {
      fontFamily: "Signika",
      fontSize: "15px",
      color: "#ad8c58",
    }).setOrigin(0, 0.5);
    inpContainer.add(pwTxt);

    const cur = this.add.text(textStartX, 0, "|", {
      fontFamily: "Signika",
      fontSize: "17px",
      color: "#4d2700",
      fontStyle: "bold",
    }).setOrigin(0, 0.5).setVisible(true);
    inpContainer.add(cur);

    const curTween = this.tweens.add({
      targets: cur,
      alpha: 0,
      duration: 480,
      yoyo: true,
      repeat: -1,
    });
    addObj({ destroy: () => curTween.stop() });

    // Nút con mắt ẩn/hiện mật khẩu bên phải input
    const eyeOpenTex = getNoticeIconTexture(this, "eye_open", 24);
    const eyeClosedTex = getNoticeIconTexture(this, "eye_closed", 24);
    const eyeImg = this.add.image(INP_W / 2 - 22, 0, eyeClosedTex.key)
      .setDisplaySize(22, 22)
      .setAlpha(0.82);
    inpContainer.add(eyeImg);

    const refreshDisplay = () => {
      if (pwVal.length > 0) {
        const displayStr = showPw ? pwVal : "• ".repeat(pwVal.length).trim();
        pwTxt.setFontSize(showPw ? "16px" : "18px");
        pwTxt.setFontStyle("bold");
        pwTxt.setColor("#4a2500");
        pwTxt.setText(displayStr);
        // Co nhẹ nếu chuỗi hiển thị quá dài so với chiều ngang ô nhập
        if (pwTxt.width > maxTextW) {
          pwTxt.setScale(maxTextW / pwTxt.width, 1);
        } else {
          pwTxt.setScale(1, 1);
        }
        cur.setX(textStartX + Math.min(pwTxt.displayWidth, maxTextW) + 2);
      } else {
        pwTxt.setScale(1, 1);
        pwTxt.setFontSize("15px");
        pwTxt.setFontStyle("normal");
        pwTxt.setColor("#ad8c58");
        pwTxt.setText(active ? "" : HOLDER);
        cur.setX(textStartX);
      }
      cur.setVisible(active);
      if (active) curTween.resume();
      else { curTween.pause(); cur.setAlpha(1); }
    };
    refreshDisplay();

    // ── Pill thông báo trạng thái / báo lỗi nội bộ (đồng bộ đẹp, không chữ đỏ thô) ──
    const statusY = py + 193;
    const statusPillBg = addObj(this.add.graphics().setDepth(D + 4).setVisible(false));
    const statusTxt = addObj(
      this.add.text(cx, statusY, "", {
        fontFamily: "Signika",
        fontSize: "13.5px",
        color: "#b81d13",
        fontStyle: "bold",
      }).setOrigin(0.5).setDepth(D + 5).setVisible(false)
    );

    const setStatusPill = (text, kind = "error") => {
      if (!text) {
        statusPillBg.setVisible(false);
        statusTxt.setVisible(false);
        return;
      }
      const isErr = kind === "error";
      statusTxt.setText(text).setColor(isErr ? "#b51c12" : "#0d5b91").setVisible(true);
      const sw = Math.min(modalW - 54, Math.max(180, Math.ceil(statusTxt.width + 38)));
      const sh = 28;
      statusPillBg.clear();
      statusPillBg.fillStyle(isErr ? 0xfde4e1 : 0xe2f4ff, 0.96);
      statusPillBg.fillRoundedRect(cx - sw / 2, statusY - sh / 2, sw, sh, sh / 2);
      statusPillBg.lineStyle(1.4, isErr ? 0xe05246 : 0x3ba6df, 0.9);
      statusPillBg.strokeRoundedRect(cx - sw / 2, statusY - sh / 2, sw, sh, sh / 2);
      // Chấm biểu tượng nhỏ bên trái pill
      statusPillBg.fillStyle(isErr ? 0xd92e26 : 0x188ed6, 1);
      statusPillBg.fillCircle(cx - sw / 2 + 13, statusY, 4.2);
      statusPillBg.setVisible(true);
      statusTxt.setX(cx + 5);
    };

    const shakeInput = () => {
      this.tweens.killTweensOf(inpContainer);
      inpContainer.setX(cx);
      const state = { t: 0 };
      this.tweens.add({
        targets: state,
        t: 1,
        duration: 240,
        ease: "Linear",
        onUpdate: () => {
          if (!inpContainer.scene) return;
          const damp = 1 - state.t;
          inpContainer.setX(cx + Math.sin(state.t * Math.PI * 5) * 7.5 * damp);
        },
        onComplete: () => {
          if (inpContainer.scene) inpContainer.setX(cx);
        },
      });
    };

    // Hit zone cho ô nhập (trừ phần nút mắt bên phải)
    const inpZoneW = INP_W - 44;
    const inpZone = addObj(
      this.add.zone(cx - 22, INP_CY, inpZoneW, INP_H)
        .setInteractive({ cursor: "text" })
        .setDepth(D + 7)
    );
    inpZone.on("pointerdown", () => {
      active = true;
      drawInpBg(inputState === "error" ? "error" : "focus");
      refreshDisplay();
    });

    // Hit zone cho nút ẩn/hiện mật khẩu
    const eyeZone = addObj(
      this.add.zone(cx + INP_W / 2 - 22, INP_CY, 40, INP_H)
        .setInteractive({ cursor: "pointer" })
        .setDepth(D + 8)
    );
    eyeZone.on("pointerover", () => eyeImg.setAlpha(1).setDisplaySize(24, 24));
    eyeZone.on("pointerout",  () => eyeImg.setAlpha(0.82).setDisplaySize(22, 22));
    eyeZone.on("pointerdown", () => {
      showPw = !showPw;
      eyeImg.setTexture(showPw ? eyeOpenTex.key : eyeClosedTex.key).setDisplaySize(22, 22);
      refreshDisplay();
    });

    const doJoin = async () => {
      if (shell.closing || submitting) return;
      const trimmed = pwVal.trim();
      if (!trimmed) {
        const msg = "Vui lòng nhập mật khẩu phòng!";
        drawInpBg("error");
        setStatusPill(msg, "error");
        shakeInput();
        return;
      }

      submitting = true;
      drawInpBg("focus");
      setStatusPill("Đang kiểm tra mật khẩu...", "loading");

      try {
        const pd = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
        const res = await fetch(`${SERVER_URL}/rooms/${room.id}/verify-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${pd?.token}` },
          body: JSON.stringify({ password: trimmed }),
        });
        const data = await res.json();
        if (shell.closing) return;

        if (data.success) {
          shell.destroy();
          this._enterRoom(room, trimmed);
        } else {
          submitting = false;
          const msg = data.message || "Bạn đã nhập sai mật khẩu";
          drawInpBg("error");
          setStatusPill(msg, "error");
          shakeInput();
          showGameToast(this, msg, { variant: "error", duration: 2400, depth: 400 });
        }
      } catch {
        if (shell.closing) return;
        submitting = false;
        const msg = "Không thể kết nối máy chủ!";
        drawInpBg("error");
        setStatusPill(msg, "error");
        shakeInput();
        showGameToast(this, msg, { variant: "error", duration: 2400, depth: 400 });
      }
    };

    // Keyboard & Paste
    const onKey = (e) => {
      if (shell.closing) return;
      if (e.key === "Escape") {
        e.preventDefault();
        shell.destroy();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        doJoin();
        return;
      }
      if (!active || submitting) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === "Backspace") {
        e.preventDefault();
        pwVal = pwVal.slice(0, -1);
      } else if (k.length === 1 && pwVal.length < 20) {
        pwVal += k;
      } else {
        return;
      }
      if (inputState === "error") {
        drawInpBg("focus");
        setStatusPill("");
      }
      refreshDisplay();
    };
    const onPaste = (e) => {
      if (shell.closing || !active || submitting) return;
      const pasted = (e.clipboardData?.getData("text") || "").replace(/[\r\n]/g, "");
      if (!pasted) return;
      e.preventDefault();
      pwVal = (pwVal + pasted).slice(0, 20);
      if (inputState === "error") {
        drawInpBg("focus");
        setStatusPill("");
      }
      refreshDisplay();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    addObj({
      destroy: () => {
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("paste", onPaste);
      },
    });

    // ── 2 nút 3D Candy Pill cân đối: Vào Phòng (Xanh lá) & Hủy (Cam) ───────
    const btnY = py + modalH - 48;
    const joinBtn = createCandyPillButton(this, {
      x: cx - 86,
      y: btnY,
      w: 170,
      h: 46,
      label: "Vào Phòng",
      variant: "green",
      depth: D + 5,
      zoneDepth: D + 7,
      onClick: doJoin,
    });
    joinBtn.objects.forEach(addObj);

    const cancelBtn = createCandyPillButton(this, {
      x: cx + 88,
      y: btnY,
      w: 146,
      h: 46,
      label: "Hủy",
      variant: "orange",
      depth: D + 5,
      zoneDepth: D + 7,
      onClick: shell.destroy,
    });
    cancelBtn.objects.forEach(addObj);
  }
};
