// =============================================================================
// src/scenes/board/BoardLoadingScreen.js — Extracted BoardScene Controller Module
// =============================================================================


export const BoardLoadingScreenMethods = {
  _buildLoadingScreen(width, height, sceneData) {
    const D = 900;
    const S = this.minRatio || 1;
    const objs = [];
    // Gán _loadingObjs ngay từ đầu để renderChar / renderBg đồng bộ không bị return sớm
    this._loadingObjs = objs;
    const push = o => { objs.push(o); return o; };

    // ── Overlay tối vừa đủ để làm nổi bật 4 thẻ & huy hiệu 1st..4th sắc nét ──
    try {
      this.game.canvas.style.transition = "";
      this.game.canvas.style.filter = "";
    } catch (e) {}

    const overlayRect = push(
      this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 1)
        .setDepth(D)
        .setAlpha(0.62)
    );
    this._loadingOverlayRect = overlayRect;

    const players = sceneData?.players || [];
    const myUid   = this._myUserId();

    // Tỉ lệ thẻ chuẩn giống phòng chờ (không bị méo nền) + chừa chỗ huy hiệu 1st..4th ở dưới
    const CARD_W = Math.floor(Math.min(230 * S, (width - 100) / Math.max(players.length, 1) - 24));
    const CARD_H = Math.floor(CARD_W * 1.12);
    const GAP    = Math.floor(24 * S);
    const count  = Math.max(players.length, 1);
    const totalW = count * CARD_W + (count - 1) * GAP;
    const startX = width / 2 - totalW / 2;
    const cardY  = height * 0.36;

    this._loadingStatusTexts = {};
    this._loadingCardGroups = [];

    players.forEach((p, i) => {
      const cx = startX + i * (CARD_W + GAP) + CARD_W / 2;
      const left = cx - CARD_W / 2;
      const top  = cardY - CARD_H / 2;
      const bR   = 14 * S;
      const innerW = CARD_W - 8 * S;
      const innerH = CARD_H - 8 * S;
      const cardObjs = [];
      const pushCard = (o) => { push(o); cardObjs.push(o); return o; };

      // ── Khung card viền sáng nổi bật ──────────────────────────
      const cardG = pushCard(this.add.graphics().setDepth(D + 1));
      cardG.fillStyle(0x000000, 0.35);
      cardG.fillRoundedRect(left + 4 * S, top + 6 * S, CARD_W, CARD_H, bR);
      cardG.fillStyle(0x1e6ea8, 0.94);
      cardG.fillRoundedRect(left, top, CARD_W, CARD_H, bR);
      cardG.lineStyle(3 * S, 0xffffff, 0.95);
      cardG.strokeRoundedRect(left, top, CARD_W, CARD_H, bR);
      cardG.fillStyle(0xffffff, 0.16);
      cardG.fillRoundedRect(left + 4 * S, top + 4 * S, innerW, CARD_H * 0.28, bR - 2 * S);

      // ── Phông nền nhân vật (scale kiểu cover giữ nguyên tỉ lệ, không méo) ──
      const bgPath = p.active_bg_path;
      if (bgPath) {
        const bgKey = `ls_bg_${p.user_id}`;
        const fullPath = bgPath.startsWith("assets/") ? bgPath : `assets/ui/backgrounds/${bgPath}`;
        const renderBg = () => {
          if (!this.textures.exists(bgKey) || !this._loadingObjs) return;
          const bgImg = pushCard(this.add.image(cx, cardY, bgKey).setDepth(D + 2));
          const wRatio = innerW / Math.max(1, bgImg.width);
          const hRatio = innerH / Math.max(1, bgImg.height);
          bgImg.setScale(Math.max(wRatio, hRatio));

          const maskG = this.make.graphics({ add: false });
          maskG.fillStyle(0xffffff);
          maskG.fillRoundedRect(left + 4 * S, top + 4 * S, innerW, innerH, bR - 3 * S);
          bgImg.setMask(maskG.createGeometryMask());
          push(maskG);
        };
        if (!this.textures.exists(bgKey)) {
          this.load.image(bgKey, fullPath);
          this.load.once(`filecomplete-image-${bgKey}`, renderBg);
          this.load.start();
        } else {
          renderBg();
        }
      }

      // ── Avatar nhân vật đứng giữa thẻ ────────────────────────
      const charName = p.character_name || p.characterName || "Dark_Oracle";
      const skinId   = p.skin_id || p.skin || 1;
      const frameKey = `${charName}_${skinId}_idle_000`;
      const idleAnim = `${charName}_${skinId}_idle`;
      const renderChar = () => {
        if (!this.textures.exists(frameKey) || !this._loadingObjs) return;
        const sp = pushCard(this.add.sprite(cx, cardY + CARD_H * 0.05, frameKey)
          .setOrigin(0.5, 0.5).setDepth(D + 3));
        const maxH = innerH * 0.88;
        const maxW = innerW * 0.88;
        const sc = Math.min(maxW / Math.max(1, sp.width), maxH / Math.max(1, sp.height));
        sp.setScale(sc);
        if (this.anims.exists(idleAnim)) sp.play(idleAnim);
      };
      if (this.textures.exists(frameKey)) {
        renderChar();
      } else {
        const imgPath = `assets/characters/${charName}/${charName}_${skinId}/PNG/PNG Sequences/Idle Blinking/0_${charName}_Idle Blinking_000.png`;
        this.load.image(frameKey, imgPath);
        this.load.once(`filecomplete-image-${frameKey}`, renderChar);
        this.load.start();
      }

      // ── Tên người chơi ───────────────────────────────────────
      pushCard(this.add.text(cx, top - 12 * S, p.name || "Player", {
        fontFamily: "Signika", fontSize: Math.floor(17 * S) + "px",
        color: "#ffffff", fontStyle: "bold",
        stroke: "#000000", strokeThickness: 4
      }).setOrigin(0.5, 1).setDepth(D + 3));

      // ── Trạng thái ("Hoàn thành" / "Đang tải...") ────────────
      const isMe = Number(p.user_id) === Number(myUid);
      const BADGE_H = Math.floor(28 * S);
      const badgeY  = top + CARD_H + 8 * S;

      const statusG   = pushCard(this.add.graphics().setDepth(D + 3));
      const statusTxt = pushCard(this.add.text(cx, badgeY + BADGE_H / 2, "", {
        fontFamily: "Signika", fontSize: Math.floor(15 * S) + "px",
        color: "#ffffff", fontStyle: "bold", stroke: "#000000", strokeThickness: 3,
      }).setOrigin(0.5, 0.5).setDepth(D + 4));

      const drawStatus = (label, color) => {
        if (!statusTxt?.active) return;
        statusTxt.setText(label);
        this.time.delayedCall(16, () => {
          if (!statusG?.active) return;
          statusG.clear();
          const sw = statusTxt.width + 26 * S;
          statusG.fillStyle(color, 0.90);
          statusG.fillRoundedRect(cx - sw / 2, badgeY, sw, BADGE_H, BADGE_H / 2);
        });
      };

      drawStatus(isMe ? "Hoàn thành" : "Đang tải...", isMe ? 0x16a34a : 0xd97706);

      // ── Huy hiệu tròn thứ tự lượt 1st / 2nd / 3rd / 4th ──────
      const rankY = badgeY + BADGE_H + 56 * S;
      const rankR = 34 * S;
      let rankBuilt = false;
      const drawRankBadge = (orderNum) => {
        if (rankBuilt || !this._loadingObjs) return;
        rankBuilt = true;
        const ord = Math.max(1, Math.min(4, Number(orderNum || (i + 1))));
        const suffix = ord === 1 ? "st" : ord === 2 ? "nd" : ord === 3 ? "rd" : "th";
        const palette = {
          1: { c1: 0xfacc15, c2: 0xb45309, rim: 0xfff3b0, txt: "#fffbeb" },
          2: { c1: 0xd97706, c2: 0x78350f, rim: 0xfde68a, txt: "#fef3c7" },
          3: { c1: 0xc26d27, c2: 0x6b320b, rim: 0xfcd34d, txt: "#fef3c7" },
          4: { c1: 0xa16207, c2: 0x5c3409, rim: 0xfbbf24, txt: "#fef3c7" },
        }[ord];

        const rg = pushCard(this.add.graphics().setDepth(D + 5));
        rg.fillStyle(0x000000, 0.45);
        rg.fillCircle(cx + 2 * S, rankY + 4 * S, rankR);
        rg.fillGradientStyle(palette.c1, palette.c1, palette.c2, palette.c2, 1);
        rg.fillCircle(cx, rankY, rankR);
        rg.lineStyle(3.5 * S, palette.rim, 1);
        rg.strokeCircle(cx, rankY, rankR);
        rg.lineStyle(1.5 * S, 0x000000, 0.45);
        rg.strokeCircle(cx, rankY, rankR - 4 * S);
        rg.fillStyle(0xffffff, 0.25);
        rg.fillEllipse(cx, rankY - rankR * 0.42, rankR * 1.15, rankR * 0.48);

        const numTxt = pushCard(this.add.text(cx - 8 * S, rankY, `${ord}`, {
          fontFamily: "Signika", fontSize: Math.floor(34 * S) + "px",
          color: palette.txt, fontStyle: "bold", stroke: "#2d1400", strokeThickness: 5,
        }).setOrigin(0.5).setDepth(D + 6));
        const supTxt = pushCard(this.add.text(cx + 12 * S, rankY + 6 * S, suffix, {
          fontFamily: "Signika", fontSize: Math.floor(16 * S) + "px",
          color: palette.txt, fontStyle: "bold", stroke: "#2d1400", strokeThickness: 3,
        }).setOrigin(0.5).setDepth(D + 6));

        [rg, numTxt, supTxt].forEach(o => o.setAlpha(0));
        this.tweens.add({
          targets: [rg, numTxt, supTxt],
          alpha: 1,
          duration: 240,
          delay: i * 70,
          ease: "Back.easeOut"
        });
      };

      this._loadingStatusTexts[p.user_id] = { drawStatus, drawRankBadge };
      this._loadingCardGroups.push({ objs: cardObjs, userId: p.user_id });

      if (!isMe) {
        this.time.delayedCall(30000, () => {
          if (this._loadingObjs && !this._isIntroRunning) drawStatus("Kết nối thất bại", 0xcc2222);
        });
      }
    });

    if (!players.length) {
      push(this.add.text(width/2, height/2, "⏳ Đang kết nối...", {
        fontFamily: "Signika", fontSize: Math.floor(24 * S) + "px",
        color: "#ffe28a", fontStyle: "bold", stroke: "#000000", strokeThickness: 4
      }).setOrigin(0.5).setDepth(D + 1));
    }

    this._loadingObjs = objs;
  },

  _hideLoadingScreen() {
    // Luôn xóa blur ngay lập tức
    try {
      this.game.canvas.style.filter = "";
      this.game.canvas.style.transition = "";
    } catch(e) {}
    this._loadingOverlayRect = null;
    this._loadingCardGroups = null;
    if (!this._loadingObjs) return;
    const objs = this._loadingObjs;
    this._loadingObjs = null;
    this._loadingStatusTexts = null;
    objs.forEach(o => { try { o?.destroy(); } catch(e){} });
  }

  // ═══════════════════════════════════════════════════════════════
  //  RENT PAYMENT EFFECTS
  // ═══════════════════════════════════════════════════════════════

  /** Lấy sprite của player theo userId */
};
