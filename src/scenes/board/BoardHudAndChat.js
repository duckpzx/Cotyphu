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
import { createMatchChatBar } from "../../utils/matchChatBar.js";
import {
  playBoardBuySound, playBoardErrSound, playBoardHunterSound,
  playBoardIncreaseSound, playBoardTeacherSound, playBoardSkillSound,
  playBoardBGM, playBoardAnswerSound, playBoardCoinSound, playBoardDiceSound,
  playBoardStartSound, startFootstepSound, stopFootstepSound,
  setupClickSound,
  isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled
} from "../../utils/clickSound.js";

export const BoardHudAndChatMethods = {
  _pushMiniEventLog(title, text) {
    if (!title && !text) return;
    if (!this._miniEventLogs) this._miniEventLogs = [];
    const cleanText = String(text || "").replace(/\s+/g, " ").trim();
    const entry = cleanText ? `${title}: ${cleanText}` : String(title);
    this._miniEventLogs.unshift(entry);
    if (this._miniEventLogs.length > 3) this._miniEventLogs.length = 3;
    this._renderMiniEventLog();
  },

  _renderMiniEventLog() {
    this._miniEventLogObjs?.forEach(o => { try { o?.destroy(); } catch (e) {} });
    this._miniEventLogObjs = [];
    if (!this._miniEventLogs?.length) return;

    const S = this.minRatio || 1;
    const D = 52;
    const lx = Math.round(16 * S);
    const ly = Math.round(182 * S);
    const lw = Math.round(290 * S);
    const pad = Math.round(8 * S);

    const objs = [];
    const push = (o) => { objs.push(o); return o; };

    const content = this._miniEventLogs.map((m, idx) => `${idx === 0 ? "▸" : "•"} ${m}`).join("\n");
    const txt = push(this.add.text(lx + pad, ly + pad, content, {
      fontFamily: "Signika",
      fontSize: Math.max(10, Math.floor(11.5 * S)) + "px",
      color: "#cbd5e1",
      lineSpacing: 3,
      wordWrap: { width: lw - pad * 2 },
    }).setOrigin(0, 0).setDepth(D + 1));

    const lh = Math.ceil(txt.height + pad * 2);
    const bg = push(this.add.graphics().setDepth(D));
    bg.fillStyle(0x041428, 0.72);
    bg.fillRoundedRect(lx, ly, lw, lh, 10 * S);
    bg.lineStyle(1 * S, 0x38bdf8, 0.4);
    bg.strokeRoundedRect(lx, ly, lw, lh, 10 * S);

    this._miniEventLogObjs = objs;
  },

  _refreshPlayerPanelsFromGameState() {
    if (!this.playerPanels || !this.gamePlayers) return;

    this.playerPanels.forEach((panel, i) => {
      const gp = this.gamePlayers[i];
      if (!gp) return;

      const cash = Number(gp.cash || 0);
      const invested = this._calculateInvestedAmount(gp.user_id);
      const asset = cash + invested;

      const baseName = gp.name || `Player ${i+1}`;
      panel.nameText?.setText(gp.is_bot_controlled ? `🤖 ${baseName}` : baseName);
      panel.statVal1?.setText(this._formatMoney(cash));
      panel.statVal2?.setText(this._formatMoney(asset));
    });
    this._updatePlayerRankBadges();
  },

  createPlayerPanels(minRatio) {
    const { width, height } = this.scale;

    const playerCount = Math.max(2, Math.min(4, this.gamePlayers?.length || 4));

    // Bộ màu CPVM tươi sáng, bóng bẩy cho dải tên & vòng Avatar
    const planetColors = {
      purple: { color: 0xb038eb, light: 0xe078ff, dark: 0x6b1499, rim: 0xf4c7ff, innerBg: 0x2b0b42 },
      red:    { color: 0xe62e2e, light: 0xff6e6e, dark: 0x991212, rim: 0xffbaba, innerBg: 0x450a0a },
      blue:   { color: 0x1688eb, light: 0x5cc8ff, dark: 0x0a539c, rim: 0xb8e8ff, innerBg: 0x0c2147 },
      orange: { color: 0xf27114, light: 0xffac42, dark: 0xb84300, rim: 0xffd79e, innerBg: 0x471a05 }
    };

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

    const PAD       = 30 * minRatio;
    const H         = 112 * minRatio;
    const AVA_R     = 56 * minRatio;
    const RIBBON_H  = 37 * minRatio;
    const BODY_H    = H - RIBBON_H + 2 * minRatio;
    const TEXT_W    = 230 * minRatio;
    const RIBBON_OV = 6 * minRatio; // Dải tên nhô nhẹ ra ngoài thân thẻ giống mẫu
    const W         = AVA_R * 2 + TEXT_W + 8 * minRatio;
    const DEPTH     = 50;

    // Kích thước 2 slot thẻ bài mini
    const CARD_W    = 46 * minRatio;
    const CARD_H    = 62 * minRatio;
    const CARD_GAP  = 8 * minRatio;
    const CARD_SEP  = 12 * minRatio;

    if (this.playerPanels) {
      this.playerPanels.forEach((p) => {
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

    // Helper vẽ hình chữ nhật bo riêng từng góc (top-left, top-right, bottom-right, bottom-left)
    const drawCornerRect = (g, x, y, w, h, tl, tr, br, bl) => {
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

    PLAYERS.forEach((p, idx) => {
      const gmPlayer = this.gamePlayers?.[idx];
      const planetColor = gmPlayer?.planet_color || "purple";
      const pc = planetColors[planetColor] || planetColors.purple;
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
      const bodyY = isTop ? (py_ + RIBBON_H - 2 * minRatio) : py_;

      // Dải tên màu bóng (ribbon): Top players ở MÉP TRÊN, Bottom players ở MÉP DƯỚI
      const ribbonW = bodyW + RIBBON_OV;
      const ribbonX = isLeft ? avaCX : (avaCX - ribbonW);
      const ribbonY = isTop ? py_ : (py_ + H - RIBBON_H);

      const cornerR = 11 * minRatio;
      const ribbonR = 9 * minRatio;

      // ===== 1. Thân thẻ tối trong mờ (Charcoal Slate chuẩn CPVM) =====
      const bg1 = this.add.graphics().setDepth(DEPTH);
      // Bóng đổ mềm phía dưới thân thẻ
      bg1.fillStyle(0x000000, 0.34);
      drawCornerRect(
        bg1,
        bodyX + (isLeft ? 2 : -2) * minRatio,
        bodyY + 3 * minRatio,
        bodyW,
        BODY_H,
        (!isLeft && !isTop) ? cornerR : 0,
        (isLeft && !isTop) ? cornerR : 0,
        (isLeft && isTop) ? cornerR : 0,
        (!isLeft && isTop) ? cornerR : 0
      );
      bg1.fillPath();

      // Nền xám than tối trong mờ
      bg1.fillStyle(0x1a222c, 0.86);
      drawCornerRect(
        bg1,
        bodyX,
        bodyY,
        bodyW,
        BODY_H,
        (!isLeft && !isTop) ? cornerR : 0,
        (isLeft && !isTop) ? cornerR : 0,
        (isLeft && isTop) ? cornerR : 0,
        (!isLeft && isTop) ? cornerR : 0
      );
      bg1.fillPath();

      // Lớp ánh sáng chuyển sắc nhẹ ở nửa dưới thân tối (tạo chiều sâu kính mờ)
      const bg2 = this.add.graphics().setDepth(DEPTH);
      bg2.fillStyle(0x3a4958, 0.34);
      drawCornerRect(
        bg2,
        bodyX,
        bodyY + BODY_H * 0.48,
        bodyW,
        BODY_H * 0.52,
        0,
        0,
        (isLeft && isTop) ? cornerR : 0,
        (!isLeft && isTop) ? cornerR : 0
      );
      bg2.fillPath();

      // Viền mảnh ánh kim quanh thân tối (giống viền xám bạc/hồng nhạt trên ảnh mẫu)
      const border = this.add.graphics().setDepth(DEPTH + 0.5);
      border.lineStyle(2.2 * minRatio, isTop ? 0xd4dfe8 : pc.rim, 0.68);
      drawCornerRect(
        border,
        bodyX,
        bodyY,
        bodyW,
        BODY_H,
        (!isLeft && !isTop) ? cornerR : 0,
        (isLeft && !isTop) ? cornerR : 0,
        (isLeft && isTop) ? cornerR : 0,
        (!isLeft && isTop) ? cornerR : 0
      );
      border.strokePath();

      // ===== 2. Dải tên màu bóng (Top ribbon cho 2 thẻ trên, Bottom ribbon cho 2 thẻ dưới) =====
      const nameBar = this.add.graphics().setDepth(DEPTH + 1);
      // Lớp nền đậm
      nameBar.fillStyle(pc.dark, 0.98);
      drawCornerRect(
        nameBar,
        ribbonX,
        ribbonY,
        ribbonW,
        RIBBON_H,
        isLeft ? 0 : ribbonR,
        isLeft ? ribbonR : 0,
        isLeft ? ribbonR : 0,
        isLeft ? 0 : ribbonR
      );
      nameBar.fillPath();

      // Lớp màu chính rực rỡ
      nameBar.fillStyle(pc.color, 1);
      drawCornerRect(
        nameBar,
        ribbonX,
        ribbonY,
        ribbonW,
        RIBBON_H * 0.84,
        isLeft ? 0 : ribbonR,
        isLeft ? ribbonR : 0,
        isLeft ? 4 * minRatio : 0,
        isLeft ? 0 : 4 * minRatio
      );
      nameBar.fillPath();

      // Dải highlight bóng gương nửa trên
      nameBar.fillStyle(pc.light, 0.48);
      drawCornerRect(
        nameBar,
        ribbonX,
        ribbonY + 1.5 * minRatio,
        ribbonW - 2 * minRatio,
        RIBBON_H * 0.42,
        isLeft ? 0 : ribbonR,
        isLeft ? ribbonR : 0,
        0,
        0
      );
      nameBar.fillPath();

      // Viền sáng mảnh ôm dải tên
      nameBar.lineStyle(1.6 * minRatio, pc.rim, 0.85);
      drawCornerRect(
        nameBar,
        ribbonX,
        ribbonY,
        ribbonW,
        RIBBON_H,
        isLeft ? 0 : ribbonR,
        isLeft ? ribbonR : 0,
        isLeft ? ribbonR : 0,
        isLeft ? 0 : ribbonR
      );
      nameBar.strokePath();

      // ===== 3. Vòng Avatar bóng 3D nổi bật =====
      // Hào quang lượt đang hoạt động (chỉ sáng rõ khi tới lượt người chơi này)
      const glowG = this.add.graphics().setDepth(DEPTH + 1.5);
      glowG.fillStyle(pc.light, 0.28);
      glowG.fillCircle(avaCX, avaCY, AVA_R + 10 * minRatio);
      glowG.fillStyle(0xffe066, 0.14);
      glowG.fillCircle(avaCX, avaCY, AVA_R + 17 * minRatio);
      glowG.setAlpha(0.18);

      const avaBg = this.add.graphics().setDepth(DEPTH + 2);
      // Bóng đổ sau vòng tròn avatar
      avaBg.fillStyle(0x000000, 0.46);
      avaBg.fillCircle(avaCX, avaCY + 3 * minRatio, AVA_R + 2 * minRatio);
      // Vòng màu ngoài đậm
      avaBg.fillStyle(pc.dark, 1);
      avaBg.fillCircle(avaCX, avaCY, AVA_R);
      // Vòng màu chính
      avaBg.fillStyle(pc.color, 1);
      avaBg.fillCircle(avaCX, avaCY - 1 * minRatio, AVA_R - 2.5 * minRatio);
      // Ánh bóng nửa trên vòng avatar
      avaBg.lineStyle(3.2 * minRatio, pc.light, 0.72);
      avaBg.beginPath();
      avaBg.arc(avaCX, avaCY, AVA_R - 3.5 * minRatio, Math.PI * 1.12, Math.PI * 1.88);
      avaBg.strokePath();
      // Viền ngoài mảnh sáng bóng
      avaBg.lineStyle(2 * minRatio, pc.rim, 0.92);
      avaBg.strokeCircle(avaCX, avaCY, AVA_R);
      // Lõi tối chứa hình avatar
      const innerR = AVA_R - 8.5 * minRatio;
      avaBg.fillStyle(pc.innerBg, 1);
      avaBg.fillCircle(avaCX, avaCY, innerR);
      avaBg.lineStyle(1.6 * minRatio, 0x000000, 0.55);
      avaBg.strokeCircle(avaCX, avaCY, innerR);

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
        size: Math.round(innerR * 1.94),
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
        const target = this.gamePlayers?.[idx];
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
          character_name:   target.characterName,
          skin_id:          target.skin,
          active_tarot_ids: target.active_tarot_ids || [],
        }, myUid);
      });

      // ===== 4. Huy hiệu hạng tròn tối viền vàng (1st, 2nd, 3rd, 4th) =====
      // Top cards: góc ngoài TRÊN; Bottom cards: góc ngoài DƯỚI (chuẩn mẫu CPVM)
      const badgeR = 20 * minRatio;
      const badgeX = isLeft ? (avaCX - AVA_R * 0.72) : (avaCX + AVA_R * 0.72);
      const badgeY = isTop  ? (avaCY - AVA_R * 0.66) : (avaCY + AVA_R * 0.66);

      const badge = this.add.graphics().setDepth(DEPTH + 4);
      badge.fillStyle(0x000000, 0.55);
      badge.fillCircle(badgeX, badgeY + 2 * minRatio, badgeR + 1.5 * minRatio);
      badge.fillStyle(0x1b150e, 0.96);
      badge.fillCircle(badgeX, badgeY, badgeR);
      badge.fillStyle(0x4a3b22, 0.45);
      badge.fillCircle(badgeX - 3 * minRatio, badgeY - 4 * minRatio, badgeR * 0.58);
      badge.lineStyle(2.4 * minRatio, 0xdcb65a, 1);
      badge.strokeCircle(badgeX, badgeY, badgeR);

      const ordinalSuffix = (n) => (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
      const initRank = idx + 1;

      const badgeText = this.add.text(badgeX - 5 * minRatio, badgeY, `${initRank}`, {
        fontSize: Math.floor(23 * minRatio) + "px",
        fontFamily: "Signika",
        color: "#ffe47a",
        fontStyle: "bold",
        stroke: "#090704",
        strokeThickness: Math.max(2, Math.floor(3 * minRatio))
      }).setOrigin(0.5, 0.5).setDepth(DEPTH + 5);

      const badgeSup = this.add.text(badgeX + 8.5 * minRatio, badgeY + 2 * minRatio, ordinalSuffix(initRank), {
        fontSize: Math.floor(11.5 * minRatio) + "px",
        fontFamily: "Signika",
        color: "#f2ca63",
        fontStyle: "bold",
        stroke: "#090704",
        strokeThickness: Math.max(1.5, Math.floor(2 * minRatio))
      }).setOrigin(0.5, 0.5).setDepth(DEPTH + 5);

      // ===== 5. Nội dung chữ: Tên trong dải màu + T.mặt & T.sản trong thân tối =====
      const textStartX = isLeft ? (avaCX + AVA_R + 10 * minRatio) : (bodyX + 14 * minRatio);
      const ribbonCenterX = isLeft
        ? (avaCX + AVA_R + (ribbonX + ribbonW - (avaCX + AVA_R)) / 2)
        : (ribbonX + ((avaCX - AVA_R) - ribbonX) / 2);

      const initCash = Number(gmPlayer?.cash ?? 0);
      const invested = this._calculateInvestedAmount(gmPlayer?.user_id);
      const initAsset = initCash + invested;

      const nameText = this.add.text(
        ribbonCenterX,
        ribbonY + RIBBON_H / 2,
        gmPlayer?.name || `Player ${idx + 1}`,
        {
          fontSize: Math.floor(22 * minRatio) + "px",
          fontFamily: "Signika",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#0d121a",
          strokeThickness: Math.max(3, Math.floor(4 * minRatio)),
          shadow: { offsetX: 0, offsetY: 1.5, color: "#000000", blur: 2, fill: true }
        }
      ).setOrigin(0.5, 0.5).setDepth(DEPTH + 3);

      const s1Y = bodyY + BODY_H * 0.28;
      const s2Y = bodyY + BODY_H * 0.72;
      const valOffsetX = 72 * minRatio;

      const faceLabel = this.add.text(textStartX, s1Y, "T.mặt:", {
        fontSize: Math.floor(20.5 * minRatio) + "px",
        fontFamily: "Signika",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#0c121a",
        strokeThickness: Math.max(2.5, Math.floor(3.5 * minRatio))
      }).setOrigin(0, 0.5).setDepth(DEPTH + 3);

      const statVal1 = this.add.text(textStartX + valOffsetX, s1Y, this._formatMoney(initCash), {
        fontSize: Math.floor(21 * minRatio) + "px",
        fontFamily: "Signika",
        color: "#ffe23b",
        fontStyle: "bold",
        stroke: "#0c121a",
        strokeThickness: Math.max(2.5, Math.floor(3.5 * minRatio))
      }).setOrigin(0, 0.5).setDepth(DEPTH + 3);

      const assetLabel = this.add.text(textStartX, s2Y, "T.sản:", {
        fontSize: Math.floor(20.5 * minRatio) + "px",
        fontFamily: "Signika",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#0c121a",
        strokeThickness: Math.max(2.5, Math.floor(3.5 * minRatio))
      }).setOrigin(0, 0.5).setDepth(DEPTH + 3);

      const statVal2 = this.add.text(textStartX + valOffsetX, s2Y, this._formatMoney(initAsset), {
        fontSize: Math.floor(21 * minRatio) + "px",
        fontFamily: "Signika",
        color: "#c8f052",
        fontStyle: "bold",
        stroke: "#0c121a",
        strokeThickness: Math.max(2.5, Math.floor(3.5 * minRatio))
      }).setOrigin(0, 0.5).setDepth(DEPTH + 3);

      // ===== 6. Thanh đếm ngược thời gian tung xúc xắc (DƯỚI cho 2 thẻ trên, TRÊN cho 2 thẻ dưới) =====
      const timerBarH = Math.max(6, Math.round(7.5 * minRatio));
      const timerBarW = Math.max(120 * minRatio, bodyW - 14 * minRatio);
      const timerBarX = isLeft ? (bodyX + 10 * minRatio) : (bodyX + 4 * minRatio);
      const timerBarY = isTop ? (py_ + H + 9 * minRatio) : (py_ - timerBarH - 9 * minRatio);

      const timerBarG = this.add.graphics().setDepth(DEPTH + 4);
      timerBarG.setVisible(false);

      // ===== 7. 2 slot thẻ bài mini sát cạnh trong =====
      const outerInnerEdgeX = isLeft ? (ribbonX + ribbonW) : ribbonX;
      const cardX = isLeft ? (outerInnerEdgeX + CARD_SEP) : (outerInnerEdgeX - CARD_SEP - CARD_W);
      const cardTotalH = CARD_H * 2 + CARD_GAP;
      const card1Y = py_ + (H - cardTotalH) / 2;

      p.tarotSlots = [];

      [0, 1].forEach((ci) => {
        const cY = card1Y + ci * (CARD_H + CARD_GAP);

        const cardShadow = this.add.graphics().setDepth(DEPTH + 1);
        cardShadow.fillStyle(0x000000, 0.01);
        cardShadow.fillRoundedRect(
          cardX + 2 * minRatio,
          cY + 3 * minRatio,
          CARD_W,
          CARD_H,
          6 * minRatio
        );

        const cardBg = this.add.graphics().setDepth(DEPTH + 2);
        cardBg.fillStyle(0x12182c, 0.58);
        cardBg.fillRoundedRect(cardX, cY, CARD_W, CARD_H, 6 * minRatio);

        const slotText = this.add.text(
          cardX + CARD_W / 2,
          cY + 6 * minRatio,
          `${ci + 1}`,
          {
            fontSize: Math.floor(15 * minRatio) + "px",
            fontFamily: "Signika",
            color: "#ffe6a3",
            fontStyle: "bold"
          }
        ).setOrigin(0.5, 0).setDepth(DEPTH + 4);

        const icon = this.add.image(
          cardX + CARD_W / 2,
          cY + CARD_H * 0.56,
          orbKey
        ).setDepth(DEPTH + 4);

        icon.setDisplaySize(CARD_W * 0.54, CARD_W * 0.54);
        icon.setAlpha(0.96);

        const footer = this.add.graphics().setDepth(DEPTH + 3);
        footer.fillStyle(pc.color, 0.22);
        footer.fillRoundedRect(
          cardX + 5 * minRatio,
          cY + CARD_H - 13 * minRatio,
          CARD_W - 10 * minRatio,
          8 * minRatio,
          4 * minRatio
        );

        const slotRadius = 6 * minRatio;
        const cooldownText = this.add.text(
          cardX + CARD_W / 2,
          cY + CARD_H * 0.50,
          "0",
          {
            fontFamily: "Signika",
            fontSize: Math.floor(36 * minRatio) + "px",
            color: "#38e8ff",
            fontStyle: "bold",
            stroke: "#020617",
            strokeThickness: Math.floor(5 * minRatio),
            shadow: { offsetX: 0, offsetY: 2, color: "#000000", blur: 8, fill: true }
          }
        ).setOrigin(0.5, 0.5).setDepth(DEPTH + 8);

        cooldownText.setVisible(false);

        p.tarotSlots.push({
          shadow: cardShadow,
          bg: cardBg,
          text: slotText,
          icon,
          footer,
          cooldownText,
          x: cardX,
          y: cY,
          w: CARD_W,
          h: CARD_H,
          radius: slotRadius
        });
      });

      // ===== Lưu refs =====
      p.nameText = nameText;
      p.statVal1 = statVal1;
      p.statVal2 = statVal2;
      p.badgeText = badgeText;
      p.badgeSup = badgeSup;
      p.glowG = glowG;
      p.timerBarG = timerBarG;
      p.timerBarRect = { x: timerBarX, y: timerBarY, w: timerBarW, h: timerBarH, isLeft, isTop };
      p.userId = gmPlayer?.user_id;
      p.color = pc.color;
      p.orbKey = orbKey;
      p.chatBubbleAnchor = {
        x: isLeft ? (cardX + CARD_W + 12 * minRatio) : (cardX - 12 * minRatio),
        y: py_ + H / 2,
        isLeft,
      };

      p._ui = {
        bg1, bg2, border,
        glowG, avaBg, avaOrb, avaZone,
        badge, badgeText, badgeSup,
        nameBar, nameText,
        faceLabel, assetLabel,
        statVal1, statVal2,
        timerBarG
      };

      this.playerPanels.push(p);
    });

    this._updatePlayerRankBadges();
  },

  _updatePlayerRankBadges() {
    if (!this.playerPanels?.length || !this.gamePlayers?.length) return;
    const ordinalSuffix = (n) => (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");

    const scored = this.playerPanels.map((panel, idx) => {
      const gp = this.gamePlayers[idx];
      const cash = Number(gp?.cash || 0);
      const invested = gp ? this._calculateInvestedAmount(gp.user_id) : 0;
      const eliminated = !!gp?.eliminated;
      return { panel, idx, asset: cash + invested, eliminated };
    });

    scored.sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (b.asset !== a.asset) return b.asset - a.asset;
      return a.idx - b.idx;
    });

    scored.forEach((item, rankIdx) => {
      const rank = rankIdx + 1;
      item.panel.badgeText?.setText(`${rank}`);
      item.panel.badgeSup?.setText(ordinalSuffix(rank));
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
      p.glowG?.setAlpha(isActive ? 0.95 : 0.14);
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
      if (!keepGlow) p.glowG?.setAlpha(0.18);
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
      let fillColor = 0x4ade80;
      let shineColor = 0xbbf7d0;
      let alpha = 0.96;

      if (clamped > 0.5) {
        fillColor = 0x38d964;
        shineColor = 0xc5ff95;
      } else if (clamped > 0.25) {
        fillColor = 0xf5b31a;
        shineColor = 0xfff08a;
      } else {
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

  updatePlayerPanel(playerId, name, stat1, stat2) {
    const p=this.playerPanels?.find(pp=>pp.id===playerId);
    if (!p) return;
    if (name  != null) p.nameText.setText(name);
    if (stat1 != null) p.statVal1.setText(Number(stat1).toLocaleString());
    if (stat2 != null) p.statVal2.setText(Number(stat2).toLocaleString());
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

    // ── infoText — bottom center, gradient bar style ──────────────
    const INFO_Y = height - 100 * S;
    const INFO_W = Math.floor(520 * S);
    const INFO_H = Math.floor(46 * S);
    const GRAD_W = 80; // độ rộng gradient 2 bên
    const BORDER_C = 0x0088ff; // xanh dương đậm

    // Nền: gradient fade 2 bên, đen transparent ở giữa + border trên/dưới
    this._infoBarGfx = this.add.graphics().setDepth(59);
    const _drawInfoBar = () => {
      const g = this._infoBarGfx;
      g.clear();
      const bx = width / 2 - INFO_W / 2;
      const by = INFO_Y - INFO_H / 2;

      // Nền giữa đen transparent
      g.fillStyle(0x000000, 0.60);
      g.fillRect(bx, by, INFO_W, INFO_H);

      // Gradient trái: fade từ transparent → đen
      for (let i = 0; i < GRAD_W; i++) {
        const alpha = (i / GRAD_W) * 0.60;
        g.fillStyle(0x000000, alpha);
        g.fillRect(bx - GRAD_W + i, by, 1, INFO_H);
      }
      // Gradient phải: fade từ đen → transparent
      for (let i = 0; i < GRAD_W; i++) {
        const alpha = (1 - i / GRAD_W) * 0.60;
        g.fillStyle(0x000000, alpha);
        g.fillRect(bx + INFO_W + i, by, 1, INFO_H);
      }

      // Border trên + dưới xanh dương đậm
      g.lineStyle(Math.max(1, Math.floor(1.5 * S)), BORDER_C, 0.9);
      g.beginPath();
      g.moveTo(bx - GRAD_W, by);
      g.lineTo(bx + INFO_W + GRAD_W, by);
      g.strokePath();
      g.beginPath();
      g.moveTo(bx - GRAD_W, by + INFO_H);
      g.lineTo(bx + INFO_W + GRAD_W, by + INFO_H);
      g.strokePath();
    };
    _drawInfoBar();
    this._drawInfoBar = _drawInfoBar;

    this.infoText = this.add.text(width / 2, INFO_Y, "⏳", {
      fontFamily: "Signika",
      fontSize: Math.floor(20 * S) + "px",
      color: "#facc15",
      fontStyle: "bold",
      stroke: "#000000",
      strokeThickness: Math.floor(3 * S),
    }).setOrigin(0.5).setDepth(60);

    // ── cellInfoText — ẩn ─────────────────────────────────────────
    this.cellInfoText = this.add.text(0, 0, "", {
      fontSize: "1px", color: "#00000000"
    }).setOrigin(0.5).setDepth(-1).setAlpha(0);
  },

  _updateTurnCounter(turnNumber) {
    if (!this._turnCounterText) return;
    const { width } = this.scale;
    const S   = this.minRatio || 1;
    const GAP = 6 * S;

    this._turnCounterText.setText(`${turnNumber}`);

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
    if (!this.infoText) return;
    if (!this.gamePlayers || this.gamePlayers.length === 0) {
      this.infoText.setText("Nhấn SPACE để tung").setColor("#facc15");
      return;
    }
    if (this.isMyTurn) {
      this.infoText.setText("🎲 Lượt của bạn! Nhấn SPACE").setColor("#ffdd00");
    } else {
      const cur = this.gamePlayers.find(p => p.socket_id === this.currentTurnSocketId);
      const name = cur?.name || "...";
      this.infoText.setText(`⏸ Lượt của ${name}...`).setColor("#aaaaaa");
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
    if (!this.playerPanels || !this.gamePlayers) return;
    this.playerPanels.forEach((panel, idx) => {
      const gmPlayer = this.gamePlayers[idx];
      if (!gmPlayer || !panel.userId) return;
      const cash = gmPlayer.cash ?? 0;
      const invested = this._calculateInvestedAmount(gmPlayer.user_id);
      const asset = cash + invested;
      if (panel.statVal1) panel.statVal1.setText(this._formatMoney(cash));
      if (panel.statVal2) panel.statVal2.setText(this._formatMoney(asset));
    });
    this._updatePlayerRankBadges();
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

  _showBoardCharacterEmoji(userId, emojiId) {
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
      if (eid) {
        this._showBoardCharacterEmoji(data.user_id, eid);
      }

      // Nếu tin nhắn có nội dung chữ -> hiện bong bóng chat cạnh thẻ avatar/HUD của người đó
      const cleanText = String(data.message || "").replace(/\[e:\d{1,2}\]/g, "").trim();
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
    const micBadgeTxt = this.add.text(micX + 16, micY + 15, "×", {
      fontFamily: "Signika", fontSize: "13px", color: "#ffffff", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D + 4).setVisible(false);
    const micImg = this.add.image(micX, micY, "icon_mic")
      .setDisplaySize(46, 46).setDepth(D + 3);
    let micHover = false;

    const drawQuickMic = (snap = voiceChat.getSnapshot()) => {
      if (!micG?.active) return;
      const on = !!snap?.micEnabled;
      const speaking = on && !!snap?.isSpeaking;
      micG.clear();
      const R = 23;

      // Bóng đổ nhẹ (không còn nền tròn/vuông)
      micG.fillStyle(0x000000, 0.32);
      micG.fillCircle(micX + 1.5, micY + 3, R - 1);

      if (speaking) {
        micG.lineStyle(7, 0x4ade80, 0.28);
        micG.strokeCircle(micX, micY, R + 4);
        micG.lineStyle(3, 0x86efac, 1);
        micG.strokeCircle(micX, micY, R + 1.5);
      } else if (on) {
        micG.lineStyle(2, 0x93e6ff, 0.6);
        micG.strokeCircle(micX, micY, R + 1.5);
      }

      if (micImg?.active) {
        const sc = (micHover ? 1.1 : 1) * (speaking ? 1.06 : 1);
        micImg.setDisplaySize(46 * sc, 46 * sc);
        if (on) { micImg.clearTint(); micImg.setAlpha(1); }
        else    { micImg.setTint(0x9aa8bb); micImg.setAlpha(0.85); }
      }

      if (!on) {
        const bx = micX + 16, by = micY + 15, br = 8;
        micG.fillStyle(0x000000, 0.38);
        micG.fillCircle(bx + 1, by + 1.5, br);
        micG.fillStyle(0xef4444, 1);
        micG.fillCircle(bx, by, br);
        micG.lineStyle(1.6, 0xffffff, 0.95);
        micG.strokeCircle(bx, by, br);
        micBadgeTxt.setPosition(bx, by - 0.5).setVisible(true);
      } else {
        micBadgeTxt.setVisible(false);
      }
    };

    const micZone = this.add.zone(micX, micY, micR * 2.2, micR * 2.2)
      .setDepth(D + 5).setInteractive({ useHandCursor: true });
    micZone.on("pointerover", () => { micHover = true; drawQuickMic(); });
    micZone.on("pointerout",  () => { micHover = false; drawQuickMic(); });
    micZone.on("pointerdown", () => { voiceChat.toggleMic(); });

    if (this._unsubVoiceHud) { try { this._unsubVoiceHud(); } catch {} }
    this._unsubVoiceHud = voiceChat.onStateChange((snap) => drawQuickMic(snap));
    this._gameChatBtnObjs.push(micG, micImg, micBadgeTxt, micZone);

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
      const label = isMe ? `[Bạn] ${d.message}` : `[${d.name}] ${d.message}`;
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
    if (!this.isMyTurn || !this.canRoll) {
      this._showToast("⏳ Chỉ dùng được khi đang tới lượt tung xúc xắc của bạn!", "#ffaa44", 2200);
      return;
    }
    const idx = Number(targetCell);
    if (!Number.isInteger(idx) || idx < 0 || idx >= (this.boardPath?.length || 37)) {
      this._showToast("❌ Số ô không hợp lệ (0 - 36)!", "#ff5555", 2000);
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
    this._closeDemoPanel();
    const { width } = this.scale;
    const S = this.minRatio || 1;
    const D = 500;
    this._demoPanelObjs = [];
    const push = (o) => { this._demoPanelObjs.push(o); return o; };

    const items = [
      { label: "👹 Ô 28 Quái Vật",  color: 0xdc2626, fn: () => this._demoRollToCell(28) },
      { label: "👨‍🏫 Ô 18 Thầy Giáo", color: 0x2563eb, fn: () => this._demoRollToCell(18) },
      { label: "💎 Ô 9 Kho Báu",    color: 0xd97706, fn: () => this._demoRollToCell(9) },
      { label: "🏁 Ô 0 START",      color: 0x16a34a, fn: () => this._demoRollToCell(0) },
      { label: "🎯 Ô Bất Kỳ...",    color: 0x7c3aed, fn: () => {
        const val = window.prompt("Nhập số ô muốn đi tới (0 - 36):", "28");
        if (val !== null && val.trim() !== "") this._demoRollToCell(Number(val.trim()));
      }},
      { label: "⚡ Đầy 100 Nộ",     color: 0x0891b2, fn: () => {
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
