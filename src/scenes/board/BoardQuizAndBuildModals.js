// =============================================================================
// src/scenes/board/BoardQuizAndBuildModals.js — Extracted BoardScene Controller Module
// =============================================================================
import { drawCreamModalPanel } from "../../utils/creamPanel.js";
import { createCandyPillButton } from "../../utils/candyButton.js";

export const BoardQuizAndBuildModalsMethods = {
  drawNiceDashedRoundedRect(g, x, y, w, h, r, color = 0xc8a060, lw = 2, dash = 12, gap = 7) {
    g.lineStyle(lw, color, 0.9);

    const drawSeg = (x1, y1, x2, y2) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len <= 0) return;

      const dx = (x2 - x1) / len;
      const dy = (y2 - y1) / len;

      for (let d = 0; d < len; d += dash + gap) {
        const end = Math.min(d + dash, len);
        g.beginPath();
        g.moveTo(x1 + dx * d, y1 + dy * d);
        g.lineTo(x1 + dx * end, y1 + dy * end);
        g.strokePath();
      }
    };

    const drawArcDashed = (cx, cy, radius, startDeg, endDeg) => {
      const start = Phaser.Math.DegToRad(startDeg);
      const end = Phaser.Math.DegToRad(endDeg);
      const arcLen = radius * Math.abs(end - start);
      const step = (dash + gap) / Math.max(radius, 1);

      for (let a = start; a < end; a += step) {
        const a2 = Math.min(a + dash / Math.max(radius, 1), end);
        g.beginPath();
        g.arc(cx, cy, radius, a, a2);
        g.strokePath();
      }
    };

    // cạnh trên
    drawSeg(x + r, y, x + w - r, y);
    // cạnh phải
    drawSeg(x + w, y + r, x + w, y + h - r);
    // cạnh dưới
    drawSeg(x + w - r, y + h, x + r, y + h);
    // cạnh trái
    drawSeg(x, y + h - r, x, y + r);

    // 4 góc bo
    drawArcDashed(x + r,     y + r,     r, 180, 270);
    drawArcDashed(x + w - r, y + r,     r, 270, 360);
    drawArcDashed(x + w - r, y + h - r, r,   0,  90);
    drawArcDashed(x + r,     y + h - r, r,  90, 180);
  },

  _showQuizPanel(q) {
    const { width, height } = this.scale;
    const baseS = this.minRatio || 1;
    // Phóng to cân đối toàn bộ bảng câu hỏi theo màn hình game (tối đa 78% rộng × 72% cao)
    const S = Math.min(
      baseS * 1.24,
      (width * 0.78) / 1080,
      (height * 0.72) / 580
    );
    const D = 170;

    if (this._quizObjs) {
      this._quizObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
    }
    this._quizObjs = [];
    const push = (o) => { this._quizObjs.push(o); return o; };

    // =========================================================
    // 1) Nền tối nhẹ phía sau (giữ nền game sắc nét, không blur)
    // =========================================================
    push(
      this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.44)
        .setDepth(D)
    );

    // =========================================================
    // 2) Khung ngoài kem sáng (#f3ebd3) + đường chỉ khâu nét đứt sát mép trong
    // =========================================================
    const panelW = 1080 * S;
    const panelH = 580 * S;
    const panelX = width / 2;
    const panelY = height / 2;

    const left = panelX - panelW / 2;
    const top  = panelY - panelH / 2;
    const radius = 20 * S;

    const panelG = push(this.add.graphics().setDepth(D + 1));

    // Bóng đổ mềm phía dưới
    panelG.fillStyle(0x000000, 0.28);
    panelG.fillRoundedRect(left + 4 * S, top + 8 * S, panelW, panelH, radius);

    // Nền kem sáng (#f3ebd3)
    panelG.fillStyle(0xf3ebd3, 1);
    panelG.fillRoundedRect(left, top, panelW, panelH, radius);

    // Ánh sáng nhẹ cạnh trên
    panelG.fillStyle(0xffffff, 0.28);
    panelG.fillRoundedRect(left + 3 * S, top + 3 * S, panelW - 6 * S, 18 * S, radius);

    // Viền ngoài mảnh tinh gọn
    panelG.lineStyle(3 * S, 0xc9b58e, 1);
    panelG.strokeRoundedRect(left, top, panelW, panelH, radius);

    // Đường chỉ khâu nét đứt (2px dashed #b59b78) chạy dọc sát mép trong
    const inset = 10 * S;
    this.drawNiceDashedRoundedRect(
      panelG,
      left + inset,
      top + inset,
      panelW - inset * 2,
      panelH - inset * 2,
      radius - 6 * S,
      0xb59b78,
      2 * S,
      8 * S,
      5 * S
    );

    // Helper vẽ đinh ghim tròn màu đỏ 3D (dùng chung cho giấy câu hỏi & 4 thanh đáp án)
    const drawRedPin = (g, px, py, r) => {
      // Bóng ghim lệch xuống dưới-phải
      g.fillStyle(0x000000, 0.28);
      g.fillCircle(px + r * 0.32, py + r * 0.42, r * 1.02);
      // Viền đế đỏ sậm
      g.fillStyle(0x8e1915, 1);
      g.fillCircle(px, py, r);
      // Thân ghim đỏ nổi khối
      g.fillStyle(0xdf3b2b, 1);
      g.fillCircle(px - r * 0.1, py - r * 0.12, r * 0.84);
      // Điểm sáng bóng 3D
      g.fillStyle(0xffffff, 0.82);
      g.fillCircle(px - r * 0.32, py - r * 0.34, r * 0.3);
    };

    // =========================================================
    // 3) Khung câu hỏi bên trái — Xấp giấy ghi chú trắng nhiều lớp + 2 ghim đỏ 3D
    // =========================================================
    const qBoxX = left + 36 * S;
    const qBoxY = top + 28 * S;
    const qBoxW = 490 * S;
    const qBoxH = panelH - 64 * S;

    const qG = push(this.add.graphics().setDepth(D + 3));

    // Lớp bóng đáy dưới cùng
    qG.fillStyle(0x000000, 0.16);
    qG.fillRoundedRect(qBoxX - 9 * S, qBoxY + 11 * S, qBoxW + 10 * S, qBoxH + 2 * S, 3 * S);

    // Lớp giấy thứ 3 (dưới cùng, lệch nhẹ sang trái & dưới)
    qG.fillStyle(0xe5e0d3, 1);
    qG.fillRoundedRect(qBoxX - 9 * S, qBoxY + 7 * S, qBoxW, qBoxH, 2 * S);
    qG.lineStyle(1 * S, 0xc9c2b2, 0.9);
    qG.strokeRoundedRect(qBoxX - 9 * S, qBoxY + 7 * S, qBoxW, qBoxH, 2 * S);

    // Lớp giấy thứ 2 (giữa, lệch nhẹ sang trái & dưới)
    qG.fillStyle(0x000000, 0.10);
    qG.fillRoundedRect(qBoxX - 5 * S, qBoxY + 6 * S, qBoxW + 2 * S, qBoxH + 1 * S, 2 * S);
    qG.fillStyle(0xf1eee6, 1);
    qG.fillRoundedRect(qBoxX - 4.5 * S, qBoxY + 3.5 * S, qBoxW, qBoxH, 2 * S);
    qG.lineStyle(1 * S, 0xd5cfc0, 0.9);
    qG.strokeRoundedRect(qBoxX - 4.5 * S, qBoxY + 3.5 * S, qBoxW, qBoxH, 2 * S);

    // Bóng đổ của tờ giấy chính trên cùng
    qG.fillStyle(0x000000, 0.12);
    qG.fillRoundedRect(qBoxX + 2 * S, qBoxY + 4 * S, qBoxW, qBoxH, 2 * S);

    // Tờ giấy chính trên cùng (trắng chuyển nhẹ xuống trắng ngà)
    qG.fillGradientStyle(0xffffff, 0xffffff, 0xf3f1ea, 0xf3f1ea, 1);
    qG.fillRoundedRect(qBoxX, qBoxY, qBoxW, qBoxH, 2 * S);
    qG.lineStyle(1.2 * S, 0xd8d2c3, 1);
    qG.strokeRoundedRect(qBoxX, qBoxY, qBoxW, qBoxH, 2 * S);

    // 2 đinh ghim tròn màu đỏ 3D ở góc trên trái và góc trên phải
    drawRedPin(qG, qBoxX + 18 * S, qBoxY + 18 * S, 5.2 * S);
    drawRedPin(qG, qBoxX + qBoxW - 18 * S, qBoxY + 18 * S, 5.2 * S);

    // Nội dung câu hỏi
    push(this.add.text(qBoxX + 26 * S, qBoxY + 40 * S, q.question || "", {
      fontFamily: "'Baloo 2','Signika',sans-serif",
      fontSize: Math.floor(24 * S) + "px",
      color: "#1c1710",
      fontStyle: "bold",
      wordWrap: { width: qBoxW - 52 * S },
      lineSpacing: 10,
      align: "left"
    }).setOrigin(0, 0).setDepth(D + 5));

    // =========================================================
    // 4) Khu đáp án bên phải — Thanh tiêu đề xanh cyan bóng bẩy 3D
    // =========================================================
    const ansX = qBoxX + qBoxW + 28 * S;
    const ansW = (left + panelW - 28 * S) - ansX;
    const headerY = qBoxY;
    const headerH = 54 * S;
    const headerR = 6 * S;

    const hG = push(this.add.graphics().setDepth(D + 3));
    // Đổ bóng 3D
    hG.fillStyle(0x000000, 0.22);
    hG.fillRoundedRect(ansX + 2 * S, headerY + 4 * S, ansW, headerH, headerR);
    // Gradient xanh cyan 3D (#18d2e8 -> #0097b2)
    hG.fillGradientStyle(0x18d2e8, 0x18d2e8, 0x0097b2, 0x0097b2, 1);
    hG.fillRoundedRect(ansX, headerY, ansW, headerH, headerR);
    // Vệt bóng sáng bóng bẩy phía trên
    hG.fillStyle(0xffffff, 0.24);
    hG.fillRoundedRect(ansX + 3 * S, headerY + 3 * S, ansW - 6 * S, headerH * 0.42, headerR - 1 * S);
    // Viền sáng cạnh trên
    hG.lineStyle(1.5 * S, 0x8ef3ff, 0.85);
    hG.beginPath();
    hG.moveTo(ansX + headerR, headerY + 1.5 * S);
    hG.lineTo(ansX + ansW - headerR, headerY + 1.5 * S);
    hG.strokePath();
    // Viền ngoài mảnh đậm
    hG.lineStyle(1.8 * S, 0x007c92, 1);
    hG.strokeRoundedRect(ansX, headerY, ansW, headerH, headerR);

    push(this.add.text(ansX + ansW / 2, headerY + headerH / 2, "TRẢ LỜI ĐÚNG ĐỂ ĐI TIẾP", {
      fontFamily: "'Baloo 2','Signika',sans-serif",
      fontSize: Math.floor(20 * S) + "px",
      color: "#ffffff",
      fontStyle: "bold",
      shadow: { offsetX: 0, offsetY: 1.5 * S, color: "#005c6d", blur: 2 * S, fill: true }
    }).setOrigin(0.5).setDepth(D + 4));

    // =========================================================
    // 5) 4 thanh đáp án (A, B, C, D) vuông vức + đinh ghim đỏ 3D
    // =========================================================
    const keys = ["A", "B", "C", "D"];
    const colorMap = {
      A: { top: 0x3b9cf0, bot: 0x1565c0, edge: 0x0d47a1 }, // #1e88e5
      B: { top: 0xffa726, bot: 0xe65100, edge: 0xbf360c }, // #fb8c00
      C: { top: 0x5cb860, bot: 0x2e7d32, edge: 0x1b5e20 }, // #43a047
      D: { top: 0xef5350, bot: 0xc62828, edge: 0x8e0000 }  // #e53935
    };

    const btnH = 88 * S;
    const btnGap = 14 * S;
    const btnR = 4 * S;
    const badgeW = 54 * S;
    const startY = headerY + headerH + 16 * S;

    keys.forEach((key, idx) => {
      const y = startY + idx * (btnH + btnGap);
      const c = colorMap[key];

      const g = push(this.add.graphics().setDepth(D + 3));

      const drawBtn = (hovered = false) => {
        g.clear();

        // Đổ bóng dưới tạo độ dày tờ giấy
        g.fillStyle(0x000000, hovered ? 0.26 : 0.18);
        g.fillRoundedRect(ansX + 2 * S, y + 5 * S, ansW, btnH, btnR);

        // Lớp cạnh đáy tạo cảm giác xấp giấy dày
        g.fillStyle(0xcbc4b2, 1);
        g.fillRoundedRect(ansX, y + 2.5 * S, ansW, btnH, btnR);

        // Nền chuyển sắc nhẹ trắng -> xám kem (#ffffff -> #e8e4d8)
        if (hovered) {
          g.fillGradientStyle(0xffffff, 0xffffff, 0xf8eed2, 0xf8eed2, 1);
        } else {
          g.fillGradientStyle(0xffffff, 0xffffff, 0xe8e4d8, 0xe8e4d8, 1);
        }
        g.fillRoundedRect(ansX, y, ansW, btnH, btnR);

        // Viền mảnh quanh thẻ đáp án
        g.lineStyle(1.5 * S, hovered ? 0xd9a74a : 0xd2cbb8, 1);
        g.strokeRoundedRect(ansX, y, ansW, btnH, btnR);

        // Cột chữ cái màu đậm nổi khối, vuông vức sát mép trái
        g.fillGradientStyle(c.top, c.top, c.bot, c.bot, 1);
        g.fillRoundedRect(ansX, y, badgeW, btnH, { tl: btnR, tr: 0, bl: btnR, br: 0 });

        // Ánh sáng nổi khối trên đầu cột chữ cái
        g.fillStyle(0xffffff, 0.22);
        g.fillRoundedRect(ansX + 2 * S, y + 2 * S, badgeW - 4 * S, btnH * 0.42, { tl: btnR - 1, tr: 0, bl: 0, br: 0 });

        // Viền đậm bao quanh cột chữ cái
        g.lineStyle(1.4 * S, c.edge, 0.85);
        g.strokeRoundedRect(ansX, y, badgeW, btnH, { tl: btnR, tr: 0, bl: btnR, br: 0 });

        // Đinh ghim tròn nhỏ màu đỏ 3D góc trên bên phải đồng bộ tờ câu hỏi
        drawRedPin(g, ansX + ansW - 14 * S, y + 13 * S, 4.2 * S);
      };

      drawBtn(false);

      push(this.add.text(ansX + badgeW / 2, y + btnH / 2, key, {
        fontFamily: "'Baloo 2','Signika',sans-serif",
        fontSize: Math.floor(30 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        shadow: { offsetX: 0, offsetY: 1.5 * S, color: "#000000", blur: 2 * S, fill: true }
      }).setOrigin(0.5).setDepth(D + 5));

      push(this.add.text(ansX + badgeW + 16 * S, y + btnH / 2, String(q[key] ?? ""), {
        fontFamily: "'Baloo 2','Signika',sans-serif",
        fontSize: Math.floor(23 * S) + "px",
        color: "#1c1710",
        fontStyle: "bold",
        wordWrap: { width: ansW - badgeW - 44 * S }
      }).setOrigin(0, 0.5).setDepth(D + 5));

      const zone = push(
        this.add.zone(ansX + ansW / 2, y + btnH / 2, ansW, btnH)
          .setInteractive({ cursor: "pointer" })
          .setDepth(D + 6)
      );

      zone.on("pointerover", () => drawBtn(true));
      zone.on("pointerout", () => drawBtn(false));

      zone.on("pointerdown", () => {
        this.socket.emit("game:quiz_answer", {
          room_id: this.gameRoomId,
          answer: key
        });
        this._closeQuizPanel();
      });
    });

    // =========================================================
    // 6) Thanh đếm ngược thu gọn sát mép dưới cho tổng thể cân đối
    // =========================================================
    const timerY = top + panelH - 34 * S;
    const timerX = ansX;
    const timerW = ansW - 44 * S;
    const timerH = 8 * S;

    const timerBg = push(this.add.graphics().setDepth(D + 4));
    timerBg.fillStyle(0xd8ceb5, 1);
    timerBg.fillRoundedRect(timerX, timerY, timerW, timerH, 4 * S);
    timerBg.lineStyle(1 * S, 0xb59b78, 0.7);
    timerBg.strokeRoundedRect(timerX, timerY, timerW, timerH, 4 * S);

    const timerBar = push(this.add.graphics().setDepth(D + 5));

    let timeLeft = 30;
    const totalTime = 30;

    const drawTimer = (pct) => {
      timerBar.clear();
      if (pct <= 0) return;

      let color = 0x18b9d0;
      if (pct <= 0.5) color = 0xf0a024;
      if (pct <= 0.25) color = 0xe53935;

      timerBar.fillStyle(color, 1);
      timerBar.fillRoundedRect(timerX, timerY, Math.max(4 * S, timerW * pct), timerH, 4 * S);
    };

    drawTimer(1);

    const timerLabel = push(this.add.text(ansX + ansW, timerY + timerH / 2, "30s", {
      fontFamily: "'Signika',sans-serif",
      fontSize: Math.floor(15 * S) + "px",
      color: "#7a684d",
      fontStyle: "bold"
    }).setOrigin(1, 0.5).setDepth(D + 5));

    const timerEvent = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        timeLeft--;
        drawTimer(Math.max(0, timeLeft / totalTime));
        timerLabel.setText(timeLeft + "s");

        if (timeLeft <= 0) {
          timerEvent.destroy();
          this._closeQuizPanel();
        }
      }
    });

    this._quizObjs.push({ destroy: () => timerEvent?.destroy?.() });
  },

  _closeQuizPanel() {
    if (!this._quizObjs) return;
    this._quizObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._quizObjs = [];
  },

  _showSkillPanel({ title, text, icon }) {
    const { width } = this.scale;
    const S = this.minRatio || 1;
    const D = 175;

    if (this._skillHideTimer) {
      try { this._skillHideTimer.remove(false); } catch (e) {}
      this._skillHideTimer = null;
    }
    if (this._skillObjs) {
      this._skillObjs.forEach(o => { try { o?.destroy(); } catch (e) {} });
    }
    this._skillObjs = [];
    const push = (o) => { this._skillObjs.push(o); return o; };

    const bw = Math.min(Math.round(520 * S), width - Math.round(40 * S));
    const bh = Math.round(64 * S);
    const bx = width / 2;
    const by = Math.round(104 * S);

    const g = push(this.add.graphics().setDepth(D));
    g.fillStyle(0x000000, 0.35);
    g.fillRoundedRect(bx - bw / 2 + 2, by - bh / 2 + 4, bw, bh, 14 * S);
    g.fillGradientStyle(0x0b1f3f, 0x0b1f3f, 0x051024, 0x051024, 0.94);
    g.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 14 * S);
    g.lineStyle(2 * S, 0x38bdf8, 0.9);
    g.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 14 * S);

    let textCenterX = bx;
    if (icon && this.textures.exists(icon)) {
      const ico = push(this.add.image(bx - bw / 2 + 34 * S, by, icon)
        .setDisplaySize(38 * S, 38 * S).setOrigin(0.5).setDepth(D + 1));
      ico.setAlpha(0.98);
      textCenterX = bx + 16 * S;
    }

    const titleObj = push(this.add.text(textCenterX, by - 13 * S, title || "SỰ KIỆN", {
      fontFamily: "Signika",
      fontSize: Math.max(13, Math.floor(17 * S)) + "px",
      color: "#fde047",
      fontStyle: "bold",
      stroke: "#020617",
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(D + 2));

    const bodyObj = push(this.add.text(textCenterX, by + 12 * S, text || "", {
      fontFamily: "Signika",
      fontSize: Math.max(11, Math.floor(14 * S)) + "px",
      color: "#f1f5f9",
      align: "center",
      stroke: "#020617",
      strokeThickness: 2,
      wordWrap: { width: bw - 84 * S },
    }).setOrigin(0.5).setDepth(D + 2));

    // Slide nhẹ từ trên xuống
    [g, titleObj, bodyObj].forEach(o => o.setAlpha(0));
    this._skillObjs.forEach(o => {
      this.tweens.add({ targets: o, alpha: 1, y: o.y + 4 * S, duration: 180, ease: "Quad.easeOut" });
    });

    this._pushMiniEventLog(title, text);

    this._skillHideTimer = this.time.delayedCall(2200, () => {
      const objs = this._skillObjs || [];
      this.tweens.add({
        targets: objs,
        alpha: 0,
        duration: 240,
        onComplete: () => {
          objs.forEach(o => { try { o?.destroy(); } catch (e) {} });
          if (this._skillObjs === objs) this._skillObjs = [];
        },
      });
    });
  },

  _closeBuildPanel() {
    if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }
    if (this._buildPanelObjs) {
      this._buildPanelObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this._buildPanelObjs = [];
    }
    this._stopDarkMapEffect?.();
  },

  drawDashedBorder(g, x, y, w, h, radius, color = 0xc8a060, lineWidth = 2) {
  const dash = 10;
  const gap  = 6;

  g.lineStyle(lineWidth, color, 1);

  const drawDashedLine = (x1, y1, x2, y2) => {
    const len = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    const dx = (x2 - x1) / len;
    const dy = (y2 - y1) / len;
    let dist = 0;
    while (dist < len) {
      const sx = x1 + dx * dist;
      const sy = y1 + dy * dist;
      const ex = x1 + dx * Math.min(dist + dash, len);
      const ey = y1 + dy * Math.min(dist + dash, len);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(ex, ey);
      g.strokePath();
      dist += dash + gap;
    }
  };

  // 4 cạnh thẳng
  drawDashedLine(x + radius, y, x + w - radius, y);
  drawDashedLine(x + w, y + radius, x + w, y + h - radius);
  drawDashedLine(x + w - radius, y + h, x + radius, y + h);
  drawDashedLine(x, y + h - radius, x, y + radius);
},

  createStyledPanel(x, y, w, h, radius) {
    const g = this.add.graphics().setDepth(2);
    const left = x - w / 2;
    const top  = y - h / 2;

    g.fillStyle(0x000000, 0.22);
    g.fillRoundedRect(left + 5, top + 7, w, h, radius);

    g.fillStyle(0xfff0d0, 1);
    g.fillRoundedRect(left, top, w, h, radius);

    g.fillStyle(0xffffff, 0.4);
    g.fillRoundedRect(left + 4, top + 4, w - 8, h * 0.18, radius);

    g.lineStyle(4, 0x8b5e1a, 1);
    g.strokeRoundedRect(left, top, w, h, radius);

    const inset = 10;
    const r2 = radius - 4;
    this.drawDashedBorder(
      g,
      left + inset, top + inset,
      w - inset * 2, h - inset * 2,
      r2, 0xc8a060, 2
    );

    return g;
  },

  _showBuildPanel(data) {
    const { width, height } = this.scale;
    const S = this.minRatio;
    const D = 3050;

    if (this._buildPanelObjs) {
      this._buildPanelObjs.forEach(o => { try { o?.destroy(); } catch (e) {} });
    }
    this._buildPanelObjs = [];
    if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }

    this._startDarkMapEffect?.();

    const shell = { D, addObj: (o) => { this._buildPanelObjs.push(o); return o; } };
    const push  = (o) => shell.addObj(o);

    const mode        = data.mode || "build"; // "build" | "upgrade" | "buyout"
    const curLv       = Number(data.current_level || 0);
    const orbHex      = this._planetColorToHex(data.planet_color);
    const orbKey1     = this._hexToOrbKey(orbHex, 1);
    const orbKey2     = this._hexToOrbKey(orbHex, 2);
    const myPlayer    = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(this._myUserId?.()));
    const playerCash  = Number(data.player_cash ?? myPlayer?.cash ?? 0);

    const lv1Cost     = Number(data.lv1_cost ?? data.build_cost ?? 0);
    const lv2Cost     = Number(data.lv2_cost ?? data.build_cost ?? 0);
    const lv1Rent     = Number(data.lv1_rent ?? data.current_rent ?? data.next_rent ?? 0);
    const lv2Rent     = Number(data.lv2_rent ?? data.next_rent ?? 0);
    const lv2Unlocked = mode === "upgrade" ? true : Boolean(data.lv2_unlocked);
    const unlockHint  = data.lv2_unlock_reason || "Qua vòng 1 hoặc sở hữu 2 ô";

    // ── Kích thước & vị trí Panel giấy kem vàng (gọn ngang, tỷ lệ thẻ cân đối chuẩn mẫu) ──
    const isTwoCards = mode === "build" || mode === "upgrade";
    const PW   = Math.min(width * 0.72, (isTwoCards ? 900 : 720) * S);
    const PH   = Math.min(height * 0.58, (isTwoCards ? 515 : 450) * S);
    const PCX  = width / 2;
    const PCY  = height - PH / 2 - 26 * S;
    const LEFT = PCX - PW / 2;
    const TOP  = PCY - PH / 2;
    const RAD  = Math.round(24 * S);

    // ── Overlay tối mờ toàn bàn cờ ───────────────────────────────────
    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.42).setDepth(D));

    const sendDecline = () => {
      if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }
      this.socket.emit("game:build_response", { room_id: this.gameRoomId, cell_index: data.cell_index, accept: false });
      this._closeBuildPanel();
    };

    const sendAccept = (chosenLevel = 1) => {
      if (this._buildTimer) { this._buildTimer.destroy(); this._buildTimer = null; }
      this.socket.emit("game:build_response", {
        room_id: this.gameRoomId,
        cell_index: data.cell_index,
        accept: true,
        level: chosenLevel,
      });
      this._closeBuildPanel();
    };

    // ── Khung Panel giấy kem vàng + viền trắng + nét đứt + nút X đỏ bóng ──
    drawCreamModalPanel(this, {
      left: LEFT,
      top: TOP,
      width: PW,
      height: PH,
      radius: RAD,
      depth: D + 1,
      title: null,
      onClose: sendDecline,
      push,
    });

    // ── Thanh đếm ngược xanh lá phía trên-trái ngoài mép bảng (giống ảnh mẫu) ──
    const TIMER_SECS = Number(data.time_limit || 15);
    const TBAR_W = PW * 0.42;
    const TBAR_H = 12 * S;
    const TBAR_X = LEFT + 18 * S;
    const TBAR_Y = TOP - 22 * S;

    const timerBg = push(this.add.graphics().setDepth(D + 3));
    timerBg.fillStyle(0x111827, 0.68);
    timerBg.fillRoundedRect(TBAR_X, TBAR_Y, TBAR_W, TBAR_H, TBAR_H / 2);
    timerBg.lineStyle(1.8 * S, 0x000000, 0.6);
    timerBg.strokeRoundedRect(TBAR_X, TBAR_Y, TBAR_W, TBAR_H, TBAR_H / 2);

    const timerFill = push(this.add.graphics().setDepth(D + 4));
    const drawTimerBar = (frac) => {
      timerFill.clear();
      const col = frac > 0.45 ? 0x84cc16 : frac > 0.2 ? 0xfacc15 : 0xef4444;
      timerFill.fillStyle(col, 1);
      timerFill.fillRoundedRect(TBAR_X + 1.5, TBAR_Y + 1.5, Math.max(TBAR_H, (TBAR_W - 3) * frac), TBAR_H - 3, TBAR_H / 2);
    };
    drawTimerBar(1);

    let secsLeft = TIMER_SECS;
    this._buildTimer = this.time.addEvent({
      delay: 1000,
      repeat: TIMER_SECS - 1,
      callback: () => {
        secsLeft--;
        drawTimerBar(Math.max(0, secsLeft / TIMER_SECS));
        if (secsLeft <= 0) sendDecline();
      },
    });

    // ── Hàng trên: Tiền mặt trong hộp kem (trái) + Thanh pill xanh dương "ĐẶT TINH CẦU" (giữa) ──
    const HEADER_Y = TOP + 58 * S;

    // Tiền mặt bên trái (nền pill kem giống ảnh mẫu)
    const COIN_SZ  = 46 * S;
    const cashX    = LEFT + 34 * S;
    const cashText = Number(playerCash).toLocaleString("en-US");
    const cashPillW = Math.max(210 * S, COIN_SZ + cashText.length * 19 * S + 34 * S);
    const cashPillH = 52 * S;
    const cashBg = push(this.add.graphics().setDepth(D + 3));
    cashBg.fillStyle(0xdccda4, 0.72);
    cashBg.fillRoundedRect(cashX, HEADER_Y - cashPillH / 2, cashPillW, cashPillH, 14 * S);
    cashBg.lineStyle(1.5 * S, 0xc4b07e, 0.75);
    cashBg.strokeRoundedRect(cashX, HEADER_Y - cashPillH / 2, cashPillW, cashPillH, 14 * S);

    if (this.textures.exists("coin")) {
      push(this.add.image(cashX + 12 * S + COIN_SZ / 2, HEADER_Y, "coin")
        .setDisplaySize(COIN_SZ, COIN_SZ).setDepth(D + 4));
    }
    push(this.add.text(cashX + 12 * S + COIN_SZ + 10 * S, HEADER_Y, cashText, {
      fontFamily: "Signika",
      fontSize: Math.floor(32 * S) + "px",
      color: "#ffffff",
      fontStyle: "bold",
      stroke: "#4a2400",
      strokeThickness: 5 * S,
    }).setOrigin(0, 0.5).setDepth(D + 4));

    // Tiêu đề pill xanh dương bóng (cao hơn + padding dấu tiếng Việt không bị cắt)
    const titleStr = mode === "upgrade"
      ? "NÂNG CẤP TINH CẦU"
      : mode === "buyout"
        ? `THÂU TÓM NHÀ • LV.${curLv}`
        : "ĐẶT TINH CẦU";
    const PILL_W = Math.min(PW * 0.44, 370 * S);
    const PILL_H = 66 * S;
    const PILL_R = 16 * S;
    const pillG = push(this.add.graphics().setDepth(D + 3));
    pillG.fillStyle(0x035388, 0.38);
    pillG.fillRoundedRect(PCX - PILL_W / 2 + 2 * S, HEADER_Y - PILL_H / 2 + 5 * S, PILL_W, PILL_H, PILL_R);
    pillG.fillGradientStyle(0x2cc6fb, 0x2cc6fb, 0x0584c7, 0x0584c7, 1);
    pillG.fillRoundedRect(PCX - PILL_W / 2, HEADER_Y - PILL_H / 2, PILL_W, PILL_H, PILL_R);
    pillG.fillStyle(0xffffff, 0.28);
    pillG.fillRoundedRect(PCX - PILL_W / 2 + 8 * S, HEADER_Y - PILL_H / 2 + 5 * S, PILL_W - 16 * S, PILL_H * 0.38, PILL_R - 4 * S);
    pillG.lineStyle(2.5 * S, 0x026aa7, 1);
    pillG.strokeRoundedRect(PCX - PILL_W / 2, HEADER_Y - PILL_H / 2, PILL_W, PILL_H, PILL_R);

    push(this.add.text(PCX, HEADER_Y, titleStr, {
      fontFamily: "Signika",
      fontSize: Math.floor(29 * S) + "px",
      color: "#ffffff",
      fontStyle: "bold",
      stroke: "#034572",
      strokeThickness: 4 * S,
      padding: { top: 10, bottom: 8, left: 6, right: 6 },
    }).setOrigin(0.5).setDepth(D + 4));

    // Helper vẽ ổ khóa vàng 3D lớn, rõ nét giống ảnh mẫu
    const drawPadlock = (lx, ly, rScale) => {
      const g = push(this.add.graphics().setDepth(D + 7));
      const bw = 54 * rScale, bh = 46 * rScale;
      g.lineStyle(9 * rScale, 0x4b5563, 1);
      g.beginPath();
      g.arc(lx, ly - bh * 0.42, bw * 0.31, Math.PI, 0, false);
      g.strokePath();
      g.lineStyle(4.5 * rScale, 0xe5e7eb, 1);
      g.beginPath();
      g.arc(lx, ly - bh * 0.42, bw * 0.31, Math.PI, 0, false);
      g.strokePath();
      g.fillStyle(0x000000, 0.32);
      g.fillRoundedRect(lx - bw / 2 + 2.5 * rScale, ly - bh * 0.32 + 4 * rScale, bw, bh, 9 * rScale);
      g.fillGradientStyle(0xfef08a, 0xfef08a, 0xd97706, 0xd97706, 1);
      g.fillRoundedRect(lx - bw / 2, ly - bh * 0.32, bw, bh, 9 * rScale);
      g.lineStyle(2.8 * rScale, 0x92400e, 1);
      g.strokeRoundedRect(lx - bw / 2, ly - bh * 0.32, bw, bh, 9 * rScale);
      g.fillStyle(0x78350f, 1);
      g.fillCircle(lx, ly + bh * 0.08, 5.5 * rScale);
      g.fillTriangle(lx, ly + bh * 0.08, lx - 4.2 * rScale, ly + bh * 0.42, lx + 4.2 * rScale, ly + bh * 0.42);
      return g;
    };

    if (isTwoCards) {
      // ── 2 THẺ TINH CẦU GỌN NGANG (CẤP 1 & CẤP 2) ĐÚNG TỶ LỆ ẢNH MẪU ──
      const CARD_GAP = 36 * S;
      const CARD_W   = Math.min(350 * S, (PW - 90 * S - CARD_GAP) / 2);
      const CARD_H   = PH - 146 * S;
      const CARD_Y   = TOP + 112 * S;
      const CARD_R   = 16 * S;
      const HDR_H    = 52 * S;
      const FOOT_H   = 44 * S;

      const cardsSpec = [
        {
          lv: 1,
          title: "Tinh cầu cấp 1",
          orbKey: orbKey1,
          cost: lv1Cost,
          rent: lv1Rent,
          unlocked: true,
          owned: mode === "upgrade",
          canAfford: playerCash >= lv1Cost,
          subHint: mode === "upgrade" ? "✓ Đang sở hữu" : `Thuê: ${this._formatMoney(lv1Rent)} / lượt`,
        },
        {
          lv: 2,
          title: "Tinh cầu cấp 2",
          orbKey: orbKey2,
          cost: lv2Cost,
          rent: lv2Rent,
          unlocked: lv2Unlocked,
          owned: false,
          canAfford: lv2Unlocked && playerCash >= lv2Cost,
          subHint: lv2Unlocked ? `🪽 Miễn thâu tóm • Thuê: ${this._formatMoney(lv2Rent)}` : `🔒 ${unlockHint}`,
        },
      ];

      const totalW = CARD_W * 2 + CARD_GAP;
      const startX = PCX - totalW / 2;

      cardsSpec.forEach((c, idx) => {
        const cx = startX + idx * (CARD_W + CARD_GAP);
        const midX = cx + CARD_W / 2;
        const isGray = !c.unlocked || c.owned;
        const cardG = push(this.add.graphics().setDepth(D + 3));

        const drawCard = (hover = false) => {
          cardG.clear();
          // Bóng thẻ
          cardG.fillStyle(0x000000, 0.18);
          cardG.fillRoundedRect(cx + 3 * S, CARD_Y + 5 * S, CARD_W, CARD_H, CARD_R);

          // Thân thẻ chính (xanh dương sáng khi mở khóa, xám bạc khi khóa/đang sở hữu)
          if (isGray) {
            cardG.fillGradientStyle(0x9ca3af, 0x9ca3af, 0xb6bec8, 0xb6bec8, 1);
            cardG.fillRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
          } else {
            cardG.fillGradientStyle(hover ? 0x3ba6ec : 0x2992dc, hover ? 0x3ba6ec : 0x2992dc, hover ? 0x7ad0ff : 0x56bcf7, hover ? 0x7ad0ff : 0x56bcf7, 1);
            cardG.fillRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
          }

          // Dải xanh dương đậm đáy thẻ (giống dải xanh dưới cùng trong ảnh mẫu)
          cardG.fillGradientStyle(isGray ? 0x3b93d1 : 0x1a7cc4, isGray ? 0x3b93d1 : 0x1a7cc4, isGray ? 0x2574b0 : 0x1262a3, isGray ? 0x2574b0 : 0x1262a3, 1);
          cardG.fillRoundedRect(cx, CARD_Y + CARD_H - FOOT_H, CARD_W, FOOT_H, { tl: 0, tr: 0, bl: CARD_R, br: CARD_R });

          // Thanh tiêu đề xanh lá mạ đầu thẻ (giống hệt ảnh mẫu)
          cardG.fillGradientStyle(0xa5e028, 0xa5e028, 0x5fa60b, 0x5fa60b, 1);
          cardG.fillRoundedRect(cx, CARD_Y, CARD_W, HDR_H, { tl: CARD_R, tr: CARD_R, bl: 0, br: 0 });
          cardG.fillStyle(0xffffff, 0.25);
          cardG.fillRoundedRect(cx + 8 * S, CARD_Y + 4 * S, CARD_W - 16 * S, HDR_H * 0.36, 7 * S);

          // Viền thẻ ngoài
          cardG.lineStyle(hover ? 3.5 * S : 2.5 * S, hover ? 0xffe066 : (isGray ? 0x64748b : 0x1778bc), 1);
          cardG.strokeRoundedRect(cx, CARD_Y, CARD_W, CARD_H, CARD_R);
        };
        drawCard(false);

        // Chữ tiêu đề thẻ: "Tinh cầu cấp 1" / "Tinh cầu cấp 2" (lớn, rõ nét)
        push(this.add.text(midX, CARD_Y + HDR_H / 2, c.title, {
          fontFamily: "Signika",
          fontSize: Math.floor(28 * S) + "px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#2d4c0e",
          strokeThickness: 4.5 * S,
        }).setOrigin(0.5).setDepth(D + 5));

        // Ảnh Tinh Cầu lớn chính giữa thẻ
        const bodyTop = CARD_Y + HDR_H;
        const bodyH   = CARD_H - HDR_H - FOOT_H;
        const orbY    = bodyTop + bodyH * 0.42;
        const texSrc  = this.textures.exists(c.orbKey) ? this.textures.get(c.orbKey).getSourceImage() : null;
        const dispW   = (c.lv >= 2 ? 195 : 128) * S;
        const aspect  = texSrc ? (texSrc.height / texSrc.width) : 1;
        const orbImg  = push(this.add.image(midX, orbY, c.orbKey)
          .setDisplaySize(dispW, dispW * aspect).setDepth(D + 5));
        if (isGray) {
          orbImg.setTint(0x9ca3af).setAlpha(0.88);
        }

        // Ổ khóa vàng 3D khi Tinh cầu cấp 2 chưa mở khóa
        if (!c.unlocked) {
          drawPadlock(midX + 30 * S, orbY + 6 * S, S);
        }

        // Hàng "Giá gốc:    25,000" nằm ngay trên dải xanh đáy thẻ (lớn, chuẩn ảnh mẫu)
        const priceY = CARD_Y + CARD_H - FOOT_H - 24 * S;
        push(this.add.text(cx + 22 * S, priceY, "Giá gốc:", {
          fontFamily: "Signika",
          fontSize: Math.floor(25 * S) + "px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#0f172a",
          strokeThickness: 4 * S,
        }).setOrigin(0, 0.5).setDepth(D + 5));

        const costColor = !c.unlocked
          ? "#f1f5f9"
          : c.owned
            ? "#d1fae5"
            : c.canAfford
              ? "#ffe63b"
              : "#ff7b7b";
        push(this.add.text(cx + CARD_W - 22 * S, priceY, Number(c.cost).toLocaleString("en-US"), {
          fontFamily: "Signika",
          fontSize: Math.floor(28 * S) + "px",
          color: costColor,
          fontStyle: "bold",
          stroke: "#3a1a00",
          strokeThickness: 4.5 * S,
        }).setOrigin(1, 0.5).setDepth(D + 5));

        // Dòng thông tin tiền thuê / điều kiện mở khóa nằm gọn giữa dải xanh đáy thẻ
        push(this.add.text(midX, CARD_Y + CARD_H - FOOT_H / 2, c.subHint, {
          fontFamily: "Signika",
          fontSize: Math.floor(19 * S) + "px",
          color: !c.unlocked ? "#fef08a" : "#ffffff",
          fontStyle: "bold",
          stroke: "#0c2238",
          strokeThickness: 3 * S,
        }).setOrigin(0.5).setDepth(D + 5));

        // Click trực tiếp vào thẻ để chọn xây / nâng cấp
        const zone = push(this.add.zone(midX, CARD_Y + CARD_H / 2, CARD_W, CARD_H)
          .setDepth(D + 8).setInteractive({ useHandCursor: !isGray }));
        zone.on("pointerover", () => { if (!isGray) drawCard(true); });
        zone.on("pointerout",  () => { if (!isGray) drawCard(false); });
        zone.on("pointerup", () => {
          if (c.owned) return;
          if (!c.unlocked) {
            this._showToast(`🔒 ${unlockHint} để mở Tinh cầu cấp 2!`, "#fde047", 2000);
            this.tweens.add({ targets: orbImg, x: midX + 6 * S, duration: 50, yoyo: true, repeat: 2 });
            return;
          }
          if (!c.canAfford) {
            this._showToast("❌ Không đủ tiền mặt!", "#ff6666", 1700);
            return;
          }
          sendAccept(c.lv);
        });
      });
    } else {
      // ── MODE BUYOUT (THÂU TÓM NHÀ ĐỐI THỦ) — ĐỒNG BỘ GIẤY KEM VÀNG ──
      const canAfford = data.can_afford !== false;
      const orbY = TOP + PH * 0.44;
      const orbImg = push(this.add.image(PCX, orbY, orbKey1)
        .setDisplaySize(90 * S, 90 * S).setDepth(D + 4));
      push(this.add.text(PCX, TOP + PH * 0.68,
        `Mua lại từ ${data.owner_name || "đối thủ"} • Giá: ${Number(data.build_cost || 0).toLocaleString("en-US")}`, {
          fontFamily: "Signika", fontSize: Math.floor(18 * S) + "px",
          color: "#4a2000", fontStyle: "bold",
        }).setOrigin(0.5).setDepth(D + 4));

      const BTN_W = 150 * S, BTN_H = 42 * S, BTN_Y = TOP + PH - 42 * S;
      this._buildModalBtn(shell, PCX - BTN_W / 2 - 12 * S, BTN_Y, BTN_W, BTN_H,
        canAfford ? 0x9333ea : 0x6b7280, canAfford ? 0x6b21a8 : 0x4b5563,
        canAfford ? "THÂU TÓM" : "KHÔNG ĐỦ TIỀN", () => {
          if (!canAfford) { this._showToast("❌ Không đủ tiền mặt!", "#ff5555", 1600); return; }
          sendAccept(1);
        });
      this._buildModalBtn(shell, PCX + BTN_W / 2 + 12 * S, BTN_Y, BTN_W, BTN_H,
        0xcc3322, 0x881111, "BỎ QUA", sendDecline);
      this.tweens.add({ targets: orbImg, y: orbY - 5 * S, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }

    // ── Slide-in mượt từ dưới lên ────────────────────────────────────
    this._buildPanelObjs.forEach(o => { if (o?.y !== undefined) o.y += PH * 0.55; });
    this.tweens.add({
      targets: this._buildPanelObjs.filter(o => o?.y !== undefined),
      y: `-=${PH * 0.55}`,
      duration: 280,
      ease: "Back.easeOut",
    });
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

  _showToast(message, color = "#ffffff", duration = 2500) {
    const { width, height } = this.scale;
    const S = Math.min(width / this.originalWidth, height / this.originalHeight);
    const toastY = height - 150 * S;
    const BAR_W  = Math.min(Math.floor(560 * S), width * 0.75);
    const BAR_H  = Math.floor(42 * S);
    const GRAD_W = 70;
    const BORDER_C = 0x0088ff;

    // Nền gradient
    const g = this.add.graphics().setDepth(200).setAlpha(0);
    const bx = width / 2 - BAR_W / 2;
    const by = toastY - BAR_H / 2;

    g.fillStyle(0x000000, 0.60);
    g.fillRect(bx, by, BAR_W, BAR_H);
    for (let i = 0; i < GRAD_W; i++) {
      g.fillStyle(0x000000, (i / GRAD_W) * 0.60);
      g.fillRect(bx - GRAD_W + i, by, 1, BAR_H);
      g.fillStyle(0x000000, (1 - i / GRAD_W) * 0.60);
      g.fillRect(bx + BAR_W + i, by, 1, BAR_H);
    }
    // Border trên + dưới
    g.lineStyle(Math.max(1, Math.floor(1.5 * S)), BORDER_C, 0.9);
    g.beginPath(); g.moveTo(bx - GRAD_W, by); g.lineTo(bx + BAR_W + GRAD_W, by); g.strokePath();
    g.beginPath(); g.moveTo(bx - GRAD_W, by + BAR_H); g.lineTo(bx + BAR_W + GRAD_W, by + BAR_H); g.strokePath();

    const toast = this.add.text(width / 2, toastY, message, {
      fontFamily: "Signika", fontSize: Math.floor(16 * S) + "px", color,
      fontStyle: "bold", stroke: "#000000", strokeThickness: Math.floor(3 * S),
    }).setOrigin(0.5).setDepth(201).setAlpha(0);

    this.tweens.add({
      targets: [g, toast], alpha: 1, duration: 200,
      onComplete: () => this.time.delayedCall(duration, () => {
        this.tweens.add({ targets: [g, toast], alpha: 0, duration: 300,
          onComplete: () => { try { g.destroy(); toast.destroy(); } catch(e){} } });
      })
    });
  },

  _showAlert(message, color = "#ffcc00", duration = 3000) {
    const { width, height } = this.scale;
    
    const text = this.add.text(width / 2, height - 100, message, {
      fontFamily: "Signika",
      fontSize: "16px",
      color: color,
      fontStyle: "bold",
      backgroundColor: "#00000099",
      padding: { x: 16, y: 10 }
    }).setOrigin(0.5).setDepth(10000).setAlpha(0);

    this.tweens.add({
      targets: text,
      alpha: 1,
      y: height - 120,
      duration: 200,
      ease: "Back.easeOut",
      onComplete: () => {
        this.time.delayedCall(duration, () => {
          this.tweens.add({
            targets: text,
            alpha: 0,
            duration: 300,
            onComplete: () => text.destroy()
          });
        });
      }
    });
  }
};
