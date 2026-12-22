import { BET_TIERS, roomMode, ruleName } from "../shared/roomRules.js";
import { SERVER_URL } from "../config.js";
import { setupClickSound, playTabSound, playOutSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { createCandyPillButton, getCandyPillBgTexture } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle } from "../utils/creamPanel.js";
import { showGameAlertModal } from "../utils/gameNotice.js";
import { RoomListModalsMethods } from "./roomList/RoomListModals.js";
import { openForestDuel } from "./roomList/ForestDuelView.js";
import { preloadForestDuel } from "./roomList/ForestDuelArt.js";

import { createSeasonCountdown } from "../utils/seasonCountdown.js";

const ROOM_TYPES = ["pho_thong", "tan_thu", "cao_thu", "bac_thay"];

export default class RoomListScene extends Phaser.Scene {
  constructor() {
    super("RoomListScene");
    this.rooms        = [];
    this.currentTab   = 0;
    this.currentPage  = 0;
    this.roomsPerPage = 9;
    this.tabGraphics  = [];
    this.cardObjects  = [];
    this.pageLabel    = null;
  }

  preload() {
    preloadForestDuel(this);
    this.load.image("bg_room",     "assets/scenes/bg_common_frame.png");
    this.load.image("map1",        "assets/scenes/bg_room_preview.png");
    this.load.image("back",          "assets/ui/shared/return.png");
    this.load.image("coin",          "assets/ui/shared/coin.png");
    this.load.image("versus_forest", "assets/ui/shared/versus.png");
    this.load.image("user_fill",   "assets/ui/shared/user0.png");
    this.load.image("user_empty",  "assets/ui/shared/user1.png");
    this.load.image("versus",      "assets/ui/shared/versus2.png");
    this.load.image("arrow",       "assets/ui/shared/arrow.png");
    this.load.image("close",       "assets/ui/shared/close.png");
    if (!this.textures.exists("icon_question")) this.load.image("icon_question", "assets/ui/shared/question.png");
    if (!this.textures.exists("close_btn")) this.load.image("close_btn", "assets/ui/shared/close.png");
    if (!this.textures.exists("qd_icons_sheet")) this.load.image("qd_icons_sheet", "assets/ui/shared/icons_1.png");
  }

  _getRecommendedTabByEcoin() {
    const ecoin = this._getArenaBalance() ?? 0;
    if (ecoin >= 5000000) return 3; // BẬC THẦY (5M)
    if (ecoin >= 500000)  return 2; // CAO THỦ (500K - 1M)
    if (ecoin >= 50000)   return 1; // TÂN THỦ (50K - 200K)
    return 0;                       // PHỔ THÔNG (5K - 20K)
  }

  _getArenaBalance() {
    let playerData = this.registry.get("playerData");
    if (!playerData) {
      try { playerData = JSON.parse(localStorage.getItem("playerData") || "null"); } catch (e) {}
    }
    const ecoin = Number(playerData?.user?.ecoin ?? playerData?.ecoin ?? NaN);
    return Number.isFinite(ecoin) ? ecoin : null;
  }

  create() {
    const { width, height } = this.scale;
    setupClickSound(this);

    // Tự kiểm tra số tiền hiện có để ưu tiên chọn tab chế độ phù hợp
    this.currentTab  = this._getRecommendedTabByEcoin();
    this.currentPage = 0;
    this._arenaVisit = Symbol();
    this._quickRoomSearch = null;
    this._forestDuel = null;
    this._roomsLoaded = false;
    this._loadingText = null;

    // Khởi tạo rỗng, sẽ load từ API
    this.allRooms = [];

    const bg = this.add.image(width / 2, height / 2, "bg_room");
    bg.setScale(Math.max(width / bg.width, height / bg.height));

    // ── Loading overlay ──
    const loading = createLoadingOverlay(this);

    this._buildStarfield(width, height);
    this._buildBackBtn(width, height);
    this._buildTitle(width, height);
    createSeasonCountdown(this, { x: 113, y: 78, iconSheet: "qd_icons_sheet", depth: 18 });
    this._buildTabs(width, height);
    this._buildMainPanel(width, height);
    this._renderRooms(width, height);
    this._buildPaginationArrows(width, height);
    this._buildBottomButtons(width, height);

    // Tắt loading sau khi build UI xong
    this.time.delayedCall(100, () => loading.destroy());

    this.loadRoomsFromApi(width, height, ROOM_TYPES[this.currentTab]);

    this._stopRoomAutoRefresh();
    this._roomRefreshTimer = setInterval(() => {
      if (!this.scene?.isActive?.()) {
        this._stopRoomAutoRefresh();
        return;
      }
      // Tránh làm gián đoạn khi người chơi đang mở modal Tạo Phòng / Nhập mật khẩu
      if (this._modalGroup?.length || this._forestDuel || !this._roomsLoaded) return;
      this.loadRoomsFromApi(this.scale.width, this.scale.height, ROOM_TYPES[this.currentTab], { silent: true });
    }, 2500);

    this.events.once("shutdown", () => {
      this._arenaVisit = null;
      this._stopRoomAutoRefresh();
      this._forestDuel?.destroy();
    });
    this.events.once("destroy", () => this._stopRoomAutoRefresh());
  }

  _stopRoomAutoRefresh() {
    if (this._roomRefreshTimer) {
      clearInterval(this._roomRefreshTimer);
      this._roomRefreshTimer = null;
    }
  }

  showAlert(message, title = "Thông Báo") {
    showGameAlertModal(this, {
      title,
      message,
      variant: "orange",
      icon: "alert",
      okLabel: "Đã hiểu",
      okVariant: "orange",
      depth: 240,
    });
  }

  async _fetchListedRooms(roomType) {
    const query = new URLSearchParams({ _t: Date.now() });
    if (roomType) query.set("room_type", roomType);
    const response = await fetch(`${SERVER_URL}/rooms?${query}`, {
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    const data = await response.json();
    if (!response.ok || !data.success || !Array.isArray(data.rooms)) {
      throw new Error("Không tải được danh sách phòng");
    }
    return data.rooms.map(room => ({
      id: room.id,
      bet: Number(room.bet_ecoin) || 0,
      status: room.room_status,
      playing: room.room_status === "playing",
      players: Number(room.current_players) || 0,
      password: Number(room.is_private) === 1,
      match_mode: room.match_mode || "solo_4",
      roll_limit: Number(room.roll_limit) || 0,
      max_players: Number(room.max_players) || ({ solo_2: 2, solo_3: 3 }[room.match_mode] ?? 4),
      room_type: room.room_type,
    }));
  }

  async loadRoomsFromApi(width, height, roomType = null, { silent = false } = {}) {
    const visit = this._arenaVisit;
    const request = Symbol();
    this._latestRoomRequest = request;
    const isCurrent = () => Boolean(visit) && visit === this._arenaVisit
      && this._latestRoomRequest === request && ROOM_TYPES[this.currentTab] === roomType;
    try {
      const nextRooms = await this._fetchListedRooms(roomType);
      if (!isCurrent()) return;
      // Nếu là silent polling và danh sách không đổi -> không vẽ lại DOM/Canvas để tránh nhấp nháy
      if (silent && this._roomsLoaded && JSON.stringify(nextRooms) === JSON.stringify(this.allRooms)) {
        return;
      }
      this.allRooms = nextRooms;
      if (!silent) this.currentPage = 0;
      const totalPages = Math.max(1, Math.ceil(this.allRooms.length / (this.perPage || 6)));
      if (this.currentPage >= totalPages) this.currentPage = totalPages - 1;
      this._roomsLoaded = true;
      this._renderRooms(width, height);
      this._buildPaginationArrows(width, height);
    } catch (err) {
      if (!silent && isCurrent()) {
        console.error("Load rooms error:", err);
        this._roomsLoaded = true;
        this._renderRooms(width, height);
        this._buildPaginationArrows(width, height);
      }
    }
  }

  async createRoomRequest(roomConfig) {
    const playerData = this.registry.get("playerData")
      || JSON.parse(localStorage.getItem("playerData") || "null");
    if (!playerData?.token) { this.showAlert("Bạn chưa đăng nhập"); return; }

    const betValue = Number(roomConfig.bet) || 0;
    const roomType = BET_TIERS[betValue];

    const payload = {
      room_type: roomType,
      match_mode: roomMode(roomConfig.mode),
      roll_limit: roomConfig.roll_limit,
      bet_ecoin:    Number(roomConfig.bet),
      is_private:   roomConfig.type === "free" ? 0 : 1,
      room_password: roomConfig.password || null,
    };

    try {
      const res  = await fetch(`${SERVER_URL}/rooms/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${playerData.token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        this.scene.start("RoomScene", { roomData: data.room });
      } else {
        this.showAlert(data.message || "Tạo phòng thất bại");
      }
    } catch (err) {
      console.error(err);
      this.showAlert("Không thể kết nối server");
    }
  }

  _buildStarfield(width, height) {
    for (let i = 0; i < 28; i++) {
      const x  = Phaser.Math.Between(0, width);
      const y  = Phaser.Math.Between(0, height * 0.65);
      const sz = Phaser.Math.FloatBetween(1, 2.5);
      const g  = this.add.graphics();
      g.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.25, 0.7));
      g.fillCircle(x, y, sz);
      this.tweens.add({ targets: g, alpha: { from: g.alpha, to: 0.04 },
        duration: Phaser.Math.Between(900, 2200), yoyo: true, repeat: -1,
        delay: Phaser.Math.Between(0, 1800), ease: "Sine.easeInOut" });
    }
  }

  _buildBackBtn(width, height) {
    const backBtn = this.add.image(48, 48, "back").setScale(1).setInteractive({ cursor: "pointer" });
    backBtn.on("pointerdown", () => {
      playOutSound(this);
      this.tweens.add({ targets: backBtn, scale: 0.6, duration: 80, yoyo: true });
      this.time.delayedCall(160, () => this.scene.start("LobbyScene"));
    });
    this.add.text(105, 55, "ĐẤU TRƯỜNG", {
      fontFamily: "Signika", fontSize: "32px", color: "#ffffff", fontStyle: "bold",
      stroke: "#003388", strokeThickness: 6,
      shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
    }).setOrigin(0, 0.5).setPadding(8, 6, 8, 6);
  }

  _buildTitle(width, height) {
    [[230, 28], [310, 20], [350, 35]].forEach(([sx, sy]) => {
      this.add.text(sx, sy, "✦", { fontSize: "14px", color: "#ffffff" }).setOrigin(0.5).setAlpha(0.6);
    });
  }

  _buildTabs(width, height) {
    const labels = ["PHỔ THÔNG", "TÂN THỦ", "CAO THỦ", "BẬC THẦY"];
    const tabH = 48, gap = 7;
    const tabW = Math.min(137, Math.floor((width - 358 - gap * (labels.length - 1)) / labels.length));
    const totalW = labels.length * tabW + (labels.length - 1) * gap;
    const startX = width - 73 - totalW;
    const panelTopY = 118;
    const tabY   = panelTopY - tabH;
    this._tabGraphics = [];
    this._tabTexts    = [];
    labels.forEach((label, i) => {
      const tx  = startX + i * (tabW + gap);
      const img = this.add.image(tx + tabW / 2, tabY, "__DEFAULT").setOrigin(0.5, 0);
      this._tabGraphics.push(img);
      const txt = this.add.text(tx + tabW / 2, tabY + tabH / 2, label, {
        fontFamily: "Signika", fontSize: "17px", color: "#5a3308",
        fontStyle: "bold",
      }).setOrigin(0.5).setPadding(6, 4, 6, 4);
      this._tabTexts.push(txt);
      this.add.zone(tx + tabW / 2, tabY + tabH / 2, tabW, tabH)
        .setInteractive({ cursor: "pointer" }).setDepth(17)
        .on("pointerdown", () => {
          if (i === this.currentTab) return;
          playTabSound(this);
          this.currentTab = i;
          this.currentPage = 0;
          this.allRooms = [];
          this._roomsLoaded = false;
          this._latestRoomRequest = null;
          this._drawAllTabs(startX, panelTopY, tabW, tabH, gap);
          this._renderRooms(width, height);
          this._buildPaginationArrows(width, height);
          this._buildBottomButtons(width, height);
          this.loadRoomsFromApi(width, height, ROOM_TYPES[i]);
        });
    });
    this._drawAllTabs(startX, panelTopY, tabW, tabH, gap);
    this._tabMeta = { startX, tabY: panelTopY, tabW, tabH, gap };
  }

  _drawAllTabs(startX, panelTopY, tabW, tabH, gap) {
    this._tabGraphics.forEach((img, i) => {
      const tx = startX + i * (tabW + gap);
      const active = i === this.currentTab;
      applyFolderTabStyle(this, img, this._tabTexts[i], {
        x: tx,
        panelTopY,
        w: tabW,
        h: tabH,
        active,
        panelDepth: 2,
      });
    });
  }

  _buildMainPanel(width, height) {
    const panelX = 45, panelY = 118;
    const panelW = width - 90, panelH = height - 220;
    drawCreamBoxPanel(this, {
      left: panelX,
      top: panelY,
      width: panelW,
      height: panelH,
      radius: 18,
      depth: 2,
    });
    this._panelBounds = { x: panelX, y: panelY, w: panelW, h: panelH };
  }

  _renderRooms(width, height) {
    this.cardObjects.forEach(c => c.destroy());
    this.cardObjects = [];

    // Xóa loading text nếu có
    if (this._loadingText) {
      this._loadingText.destroy();
      this._loadingText = null;
    }

    const rooms = this.allRooms;
    const start = this.currentPage * this.roomsPerPage;
    const page  = rooms.slice(start, start + this.roomsPerPage);
    const cols = 3, rows = 3, pb = this._panelBounds;
    const padX = 18, padY = 16, gapX = 15, gapY = 13;
    const cardW = Math.floor((pb.w - padX * 2 - gapX * (cols - 1)) / cols);
    const cardH = Math.floor((pb.h - padY * 2 - gapY * (rows - 1)) / rows);

    // Hiện "Không có phòng" nếu đã load xong mà rỗng
    if (page.length === 0) {
      const pb = this._panelBounds;
      this._loadingText = this.add.text(
        pb.x + pb.w / 2, pb.y + pb.h / 2,
        this._roomsLoaded ? "Chưa có phòng nào." : "Đang tải danh sách phòng…", {
          fontFamily: "Signika", fontSize: "22px", color: "#b8922e",
          align: "center",
        }
      ).setOrigin(0.5).setDepth(10);
      return;
    }

    page.forEach((room, idx) => {
      const col = idx % cols, row = Math.floor(idx / cols);
      const cx  = pb.x + padX + col * (cardW + gapX) + cardW / 2;
      const cy  = pb.y + padY + row * (cardH + gapY) + cardH / 2;
      this.cardObjects.push(this._buildRoomCard(cx, cy, cardW, cardH, room));
    });
  }

  _buildRoomCard(cx, cy, cw, ch, room) {
    const container = this.add.container(cx, cy).setDepth(10);
    const hw = cw / 2, hh = ch / 2;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.18);
    bg.fillRoundedRect(-hw + 4, -hh + 4, cw, ch, 12);
    if (room.playing) {
      bg.fillGradientStyle(0xd8d8d8, 0xd8d8d8, 0xbfbfbf, 0xbfbfbf, 1);
      bg.fillRoundedRect(-hw, -hh, cw, ch, 12);
      bg.lineStyle(1.5, 0xe2e2e2, 1);
    } else {
      bg.fillGradientStyle(0xfffde8, 0xfffde8, 0xfff3c0, 0xfff3c0, 1);
      bg.fillRoundedRect(-hw, -hh, cw, ch, 12);
      bg.lineStyle(1.5, 0xc0b168, 1);
    }
    bg.strokeRoundedRect(-hw, -hh, cw, ch, 12);
    bg.fillStyle(0xffffff, 0.35);
    bg.fillRoundedRect(-hw + 4, -hh + 3, cw - 8, 12, 6);
    const thumbW = Math.floor(cw * 0.42);
    const thumbH = ch - 16;
    const thumbX = -hw + 8, thumbY = -hh + 8;
    const thumbBg = this.add.graphics();
    thumbBg.fillStyle(0x4d4e56, 1);
    thumbBg.fillRoundedRect(thumbX, thumbY, thumbW, thumbH, 8);
    const map = this.add.sprite(thumbX + thumbW / 2, thumbY + thumbH / 2, "map1");
    if (map.width > 0) map.setScale(Math.min(thumbW / map.width, thumbH / map.height));
    else map.setScale(0.55);
    const thumbLabelBg = this.add.graphics();
    thumbLabelBg.fillStyle(0x000000, 0.45);
    thumbLabelBg.fillRoundedRect(thumbX, thumbY + thumbH - 25, thumbW, 25, 6);
    const thumbLabel = this.add.text(thumbX + thumbW / 2, thumbY + thumbH - 11,
      (room.password ? "Nội bộ" : "Tự do") + (room.roll_limit ? " · " + ruleName(room.roll_limit) : ""), {
        fontFamily: "Signika", fontSize: Math.max(14, Math.round(ch * 0.14)) + "px",
        color: "#ffffff", fontStyle: "bold", stroke: "#000000", strokeThickness: 2,
      }).setOrigin(0.5);
    if (thumbLabel.width > thumbW - 6) thumbLabel.setScale((thumbW - 6) / thumbLabel.width);
    const rightX  = -hw + thumbW + 16, rightW = cw - thumbW - 24;
    const rightCX = rightX + rightW / 2;
    const coinR   = Math.round(ch * 0.155), topY = -ch * 0.20;
    const coin = this.add.image(0, 0, "coin").setDisplaySize(coinR * 2.5, coinR * 2.5);
    const betStr = room.bet >= 1000000
      ? (room.bet / 1000000).toFixed(room.bet % 1000000 === 0 ? 0 : 1) + "m"
      : (room.bet / 1000) + "k";
    const betText = this.add.text(0, 0, betStr, {
      fontFamily: "Signika", fontSize: Math.round(ch * 0.22) + "px",
      color: "#333333", fontStyle: "bold", stroke: "#ffffff", strokeThickness: 3,
    });
    const groupW = coinR * 2.5 + 6 + betText.width;
    const groupStartX = rightCX - groupW / 2;
    coin.setPosition(groupStartX + coinR * 1.25, topY);
    betText.setPosition(groupStartX + coinR * 2.5 + 6, topY - betText.height / 2);
    const botY = ch * 0.18, statusObjects = [];
    if (room.playing) {
      // ── Badge ĐANG CHƠI ─────────────────────────────────────────────────
      const playOverlay = this.add.graphics();
      playOverlay.fillStyle(0x000000, 0.18);
      playOverlay.fillRoundedRect(-hw, -hh, cw, ch, 12);
      statusObjects.push(playOverlay);

      // Tính size badge vừa khít trong vùng phải của card
      const badgeW = Math.round(rightW * 0.88);   // không tràn qua rightW
      const badgeH = Math.round(ch * 0.18);       // nhỏ gọn hơn
      const badgeX = rightCX - badgeW / 2;
      const badgeY = botY - badgeH / 2;
      const badgeR = 6;                           // bo góc vuông hơn, không pill

      const badgeG = this.add.graphics();
      // Shadow nhẹ
      badgeG.fillStyle(0x000000, 0.3);
      badgeG.fillRoundedRect(badgeX + 2, badgeY + 3, badgeW, badgeH, badgeR);
      // Thân badge
      badgeG.fillStyle(0xb84400, 1);
      badgeG.fillRoundedRect(badgeX, badgeY, badgeW, badgeH, badgeR);
      // Highlight strip trên cùng
      badgeG.fillStyle(0xff7733, 0.35);
      badgeG.fillRoundedRect(badgeX + 4, badgeY + 3, badgeW - 8, badgeH * 0.38, badgeR - 2);
      // Viền mỏng
      badgeG.lineStyle(0.8, 0xff9955, 0.9);
      badgeG.strokeRoundedRect(badgeX, badgeY, badgeW, badgeH, badgeR);
      statusObjects.push(badgeG);

      const badgeFs = Math.max(11, Math.round(ch * 0.12)) + "px";
      const badgeTxt = this.add.text(rightCX, botY, "ĐANG CHƠI", {
        fontFamily: "Signika",
        fontSize:   badgeFs,
        color:      "#ffe4d0",
        fontStyle:  "bold",
        stroke:     "#4a1500",
        strokeThickness: 2,
      }).setOrigin(0.5);
      statusObjects.push(badgeTxt);

    } else {
      // Xác định max players từ match_mode hoặc room.max_players
      const isTeam    = room.match_mode === "team_2v2" || room.mode === "team";
      const maxPlayer = room.max_players || (isTeam ? 4 : 4);
      const iconSize  = Math.round(ch * 0.20);
      const spacing   = iconSize + 4;

      if (isTeam) {
        // Mode team: 2 icon | VS | 2 icon
        const half    = maxPlayer / 2;   // 2
        const vsGap   = Math.round(iconSize * 0.9);
        const totalW  = half * spacing + vsGap + half * spacing - 4;
        let   startX  = rightCX - totalW / 2 + iconSize / 2;

        // Team A
        for (let i = 0; i < half; i++) {
          const icon = this.add.image(startX + i * spacing, botY,
            i < room.players ? "user_empty" : "user_fill");
          icon.setScale(iconSize / icon.height);
          statusObjects.push(icon);
        }

        // "VS" icon image giữa
        const vsX  = startX + half * spacing - spacing/2 + vsGap/2;
        const vsSize = Math.round(vsGap * 0.88);
        const vsImg = this.add.image(vsX, botY, "versus");
        vsImg.setDisplaySize(42, 42);
        statusObjects.push(vsImg);

        // Team B (bắt đầu sau VS)
        const teamBStartX = vsX + vsGap / 2 + spacing / 2;
        for (let i = 0; i < half; i++) {
          const pi = half + i;   // player index (tiếp theo sau team A)
          const icon = this.add.image(teamBStartX + i * spacing, botY,
            pi < room.players ? "user_empty" : "user_fill");
          icon.setScale(iconSize / icon.height);
          statusObjects.push(icon);
        }

      } else {
        // Mode thường: xếp icon theo maxPlayer
        const totalW      = maxPlayer * spacing - 4;
        const iconsStartX = rightCX - totalW / 2 + iconSize / 2;
        for (let i = 0; i < maxPlayer; i++) {
          const icon = this.add.image(iconsStartX + i * spacing, botY,
            i < room.players ? "user_empty" : "user_fill");
          icon.setScale(iconSize / icon.height);
          statusObjects.push(icon);
        }
      }
    }
    // ── Ruy-băng hồng 3D móc qua mép trên thẻ phòng (chuẩn ảnh mẫu CPVM) ──
    const idStr  = String(room.id);
    const ribW   = Math.max(46, idStr.length * 11 + 20);
    const ribH   = Math.max(44, Math.min(54, Math.round(ch * 0.48)));
    const notch  = 7;
    const ribX   = -hw + 14;
    const ribY   = -hh - 5; // Nhô nhẹ 5px lên trên mép thẻ để tạo hiệu ứng móc/kẹp

    const traceBookmark = (g, ox, oy) => {
      const x = ribX + ox, y = ribY + oy;
      const r = 5;
      g.beginPath();
      g.moveTo(x + r, y);
      g.lineTo(x + ribW - 2, y);
      g.lineTo(x + ribW, y + 3);
      g.lineTo(x + ribW, y + ribH);
      g.lineTo(x + ribW / 2, y + ribH - notch);
      g.lineTo(x, y + ribH);
      g.lineTo(x, y + r);
      g.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
      g.closePath();
    };

    const badge = this.add.graphics();
    // 1. Tai gấp đỏ sẫm ở góc trên-phải tạo chiều sâu 3D vắt qua mép trên thẻ
    badge.fillStyle(0x9c103b, 1);
    badge.beginPath();
    badge.moveTo(ribX + ribW - 2, ribY);
    badge.lineTo(ribX + ribW + 6, ribY + 5.5);
    badge.lineTo(ribX + ribW - 2, ribY + 5.5);
    badge.closePath();
    badge.fillPath();

    // 2. Bóng đổ mềm xuống góc bản đồ bên dưới
    badge.fillStyle(0x4d061c, 0.30);
    traceBookmark(badge, 2, 3);
    badge.fillPath();

    // 3. Thân ruy-băng hồng bóng (nền dưới đậm + nửa trên tươi sáng)
    badge.fillStyle(0xe31c5a, 1);
    traceBookmark(badge, 0, 0);
    badge.fillPath();

    badge.fillStyle(0xff4f84, 0.92);
    badge.fillRoundedRect(ribX + 0.5, ribY + 0.5, ribW - 1, ribH * 0.56, { tl: 5, tr: 3, bl: 0, br: 0 });

    // 4. Nếp gấp sáng bóng ở đỉnh ruy-băng & viền sáng mảnh cạnh trái
    badge.fillStyle(0xff9ec0, 0.62);
    badge.fillRoundedRect(ribX + 1.5, ribY + 1, ribW - 3, 7, { tl: 4, tr: 2, bl: 0, br: 0 });
    badge.lineStyle(1.2, 0xffb8d0, 0.50);
    badge.beginPath();
    badge.moveTo(ribX + 2, ribY + 8);
    badge.lineTo(ribX + 2, ribY + ribH - 3);
    badge.strokePath();

    // 5. Viền hồng đậm sắc nét bao quanh
    badge.lineStyle(1.3, 0xc8164d, 0.95);
    traceBookmark(badge, 0, 0);
    badge.strokePath();

    const badgeText = this.add.text(ribX + ribW / 2, ribY + (ribH - notch) / 2 + 2, idStr, {
      fontFamily: "Signika",
      fontSize: Math.max(14, Math.round(ch * 0.165)) + "px",
      color: "#ffffff",
      fontStyle: "bold",
      stroke: "#8f0e38",
      strokeThickness: 2.5,
      shadow: { offsetX: 0, offsetY: 1.5, color: "#5c0622", blur: 2, fill: true },
    }).setOrigin(0.5);
    container.add([bg, thumbBg, map, thumbLabelBg, thumbLabel, coin, betText, ...statusObjects, badge, badgeText]);
    container.setSize(cw, ch).setInteractive({ cursor: "pointer" });
    container.on("pointerover", () => {
      bg.clear();
      bg.fillStyle(0x000000, 0.20); bg.fillRoundedRect(-hw + 4, -hh + 4, cw, ch, 12);
      bg.fillGradientStyle(0xe8f6ff, 0xe8f6ff, 0xcfeeff, 0xcfeeff, 1);
      bg.fillRoundedRect(-hw, -hh, cw, ch, 12); bg.lineStyle(1.5, 0x82dcf2, 1);
      bg.strokeRoundedRect(-hw, -hh, cw, ch, 12);
      this.tweens.add({ targets: container, scaleX: 1.02, scaleY: 1.02, duration: 100 });
    });
    container.on("pointerout", () => {
      bg.clear();
      bg.fillStyle(0x000000, 0.18); bg.fillRoundedRect(-hw + 4, -hh + 4, cw, ch, 12);
      if (room.playing) {
        bg.fillGradientStyle(0xd8d8d8, 0xd8d8d8, 0xbfbfbf, 0xbfbfbf, 1);
        bg.fillRoundedRect(-hw, -hh, cw, ch, 12); bg.lineStyle(1.5, 0xe2e2e2, 1);
      } else {
        bg.fillGradientStyle(0xfffde8, 0xfffde8, 0xfff3c0, 0xfff3c0, 1);
        bg.fillRoundedRect(-hw, -hh, cw, ch, 12); bg.lineStyle(1.5, 0xc0b168, 1);
      }
      bg.strokeRoundedRect(-hw, -hh, cw, ch, 12);
      this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 });
    });
    container.on("pointerdown", () => {
      if (this._quickRoomSearch) return;
      // Phòng đang chơi → không thể vào
      if (room.playing) {
        this._showRoomLockedAlert("Phòng này đang trong trận đấu!");
        return;
      }
      this.tweens.add({ targets: container, scaleX: 0.95, scaleY: 0.95, duration: 80, yoyo: true });
      // Phòng có mật khẩu → hiện modal nhập mật khẩu
      if (room.password) {
        this._showPasswordModal(room);
        return;
      }
      // Phòng bình thường → vào thẳng
      this._enterRoom(room, null);
    });
    return container;
  }

  _buildPaginationArrows(width, height) {
    // Xóa arrows cũ nếu có
    if (this._arrowObjs) this._arrowObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._arrowObjs = [];

    const pb    = this._panelBounds;
    const midY  = pb.y + pb.h / 2;
    const total = Math.ceil(this.allRooms.length / this.roomsPerPage);
    if (total <= 1) return;

    [{ x: pb.x - 10, dir: -1, flipX: true },
     { x: pb.x + pb.w + 10, dir: +1, flipX: false }]
    .forEach(({ x, dir, flipX }) => {
      const atLimit = dir === -1 ? this.currentPage <= 0
                                 : this.currentPage >= total - 1;
      const R = 22;

      // Vòng tròn kính trắng mờ nhẹ thanh thoát chuẩn mẫu
      const circle = this.add.graphics().setDepth(12);
      const drawCircle = (hover = false) => {
        circle.clear();
        const a = atLimit ? 0.4 : 1;
        circle.fillStyle(0xeef4f8, (hover ? 0.36 : 0.24) * a);
        circle.fillCircle(x, midY, R);
        circle.fillStyle(0xffffff, (hover ? 0.28 : 0.18) * a);
        circle.fillCircle(x, midY - 2, R - 3);
        circle.lineStyle(2, 0xffffff, (hover ? 0.85 : 0.72) * a);
        circle.strokeCircle(x, midY, R);
      };
      drawCircle(false);
      this._arrowObjs.push(circle);

      // Ảnh mũi tên vàng phóng lớn đầy đặn vừa khít bên trong vòng tròn trắng
      const img = this.add.image(x, midY, "arrow")
        .setDisplaySize(56, 56)
        .setFlipX(flipX)
        .setAlpha(atLimit ? 0.32 : 0.96)
        .setTint(atLimit ? 0x777777 : 0xffffff)
        .setDepth(13);
      this._arrowObjs.push(img);

      if (atLimit) return; // không gắn event nếu hết trang

      const zone = this.add.zone(x, midY, 56, 56).setInteractive({ cursor: "pointer" }).setDepth(14);
      this._arrowObjs.push(zone);

      zone.on("pointerover",  () => { drawCircle(true); img.setAlpha(1); });
      zone.on("pointerout",   () => { drawCircle(false); img.setAlpha(0.96); });
      zone.on("pointerdown",  () => {
        img.setAlpha(0.7);
        this.time.delayedCall(100, () => {
          this.currentPage = Phaser.Math.Clamp(this.currentPage + dir, 0, Math.max(0, total - 1));
          this._renderRooms(width, height);
          this._buildPaginationArrows(width, height);
        });
      });
    });
  }

  _drawArrowBtn(g, x, y, color) {
    g.clear();
    g.fillStyle(color, 0.3); g.fillCircle(x, y, 30);
    g.fillStyle(color, 1);   g.fillCircle(x, y, 24);
    g.fillStyle(0xffffff, 0.22); g.fillEllipse(x, y - 7, 30, 14);
    g.lineStyle(2, 0xffffff, 0.5); g.strokeCircle(x, y, 24);
  }

  _buildBottomButtons(width, height) {
    for (const object of this._arenaButtons || []) if (object.scene) object.destroy();
    this._arenaButtons = [];
    const searching = Boolean(this._quickRoomSearch);
    const addButton = (offset, label, variant, onClick, disabled = false) => {
      const button = createCandyPillButton(this, {
        x: width / 2 + offset, y: height - 50, w: 208, h: 53,
        label, variant, onClick, disabled, depth: 12,
      });
      this._arenaButtons.push(...button.objects);
    };

    addButton(-229, "Tạo phòng", "orange", () => this._showCreateRoomModal(width, height), searching);
    addButton(0, searching ? "Đang tìm phòng…" : "Chơi Nhanh", "green", () => this._showCreateRoomModal(width, height, true), searching);
    addButton(229, "Thế Cờ Hôm Nay", "cyan", () => {
      if (!this._forestDuel) this._forestDuel = openForestDuel(this, () => { this._forestDuel = null; });
      if (!this._forestDuel) this.showAlert("Bạn chưa đăng nhập");
    }, searching);
  }
}

Object.assign(
  RoomListScene.prototype,
  RoomListModalsMethods
);
