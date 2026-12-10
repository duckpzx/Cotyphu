import { SERVER_URL } from "../config.js";
import { setupClickSound, playTabSound, playOutSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { createCandyPillButton, getCandyPillBgTexture } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle } from "../utils/creamPanel.js";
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
    this.load.image("bg_room",     "assets/ui/nen_chung.png");
    this.load.image("room-card",   "assets/ui/room/card.png");
    this.load.image("map1",        "assets/nen_game_mini.png");
    this.load.image("back",        "assets/ui/shared/return.png");
    this.load.image("coin",        "assets/ui/shared/coin.png");
    this.load.image("user_fill",   "assets/ui/shared/user0.png");
    this.load.image("user_empty",  "assets/ui/shared/user1.png");
    this.load.image("versus",      "assets/ui/shared/versus2.png");
    this.load.image("arrow",       "assets/ui/shared/arrow.png");
    this.load.image("close",       "assets/ui/shared/close.png");
  }

  _getRecommendedTabByEcoin() {
    let playerData = this.registry.get("playerData");
    if (!playerData) {
      try { playerData = JSON.parse(localStorage.getItem("playerData") || "null"); } catch (e) {}
    }
    const ecoin = Number(playerData?.user?.ecoin ?? playerData?.ecoin ?? 0);
    if (ecoin >= 5000000) return 3; // BẬC THẦY (5M)
    if (ecoin >= 500000)  return 2; // CAO THỦ (500K - 1M)
    if (ecoin >= 50000)   return 1; // TÂN THỦ (50K - 200K)
    return 0;                       // PHỔ THÔNG (5K - 20K)
  }

  create() {
    const { width, height } = this.scale;
    setupClickSound(this);

    // Tự kiểm tra số tiền hiện có để ưu tiên chọn tab chế độ phù hợp
    this.currentTab  = this._getRecommendedTabByEcoin();
    this.currentPage = 0;

    // Khởi tạo rỗng, sẽ load từ API
    this.allRooms = [];

    const bg = this.add.image(width / 2, height / 2, "bg_room");
    bg.setScale(Math.max(width / bg.width, height / bg.height));

    // ── Loading overlay ──
    const loading = createLoadingOverlay(this);

    this._buildStarfield(width, height);
    this._buildBackBtn(width, height);
    this._buildTitle(width, height);
    this._buildTabs(width, height);
    this._buildMainPanel(width, height);
    this._renderRooms(width, height);
    this._buildPaginationArrows(width, height);
    this._buildBottomButtons(width, height);

    // Tắt loading sau khi build UI xong
    this.time.delayedCall(100, () => loading.destroy());

    // Hiện loading text trong panel trong khi chờ API
    const pb = this._panelBounds;
    this._loadingText = this.add.text(
      pb.x + pb.w / 2, pb.y + pb.h / 2,
      "Đang tải danh sách phòng...", {
        fontFamily: "Signika", fontSize: "22px", color: "#b8922e",
        align: "center",
      }
    ).setOrigin(0.5).setDepth(10);
    this._roomsLoaded = false;

    // Load rooms từ server
    const roomTypes = ["pho_thong", "tan_thu", "cao_thu", "bac_thay"];
    this.loadRoomsFromApi(width, height, roomTypes[this.currentTab]).catch(err => {
      console.error("Error loading rooms:", err);
    });
  }

  showAlert(message) {
    const { width, height } = this.scale;
    const container = this.add.container(width / 2, height / 2);
    const bg = this.add.rectangle(0, 0, 320, 150, 0x000000, 0.75)
      .setStrokeStyle(4, 0xffc66d).setOrigin(0.5);
    const text = this.add.text(0, -10, message, {
      fontFamily: "Signika", fontSize: "20px", color: "#fff6d7",
      align: "center", wordWrap: { width: 260 }
    }).setOrigin(0.5);
    const btn = this.add.text(0, 45, "OK", {
      fontFamily: "Signika", fontSize: "22px", color: "#3b1b00",
      backgroundColor: "#ffa63c", padding: { x: 20, y: 8 }
    }).setOrigin(0.5).setInteractive();
    btn.on("pointerdown", () => container.destroy());
    container.add([bg, text, btn]);
    container.setDepth(200);
  }

  async loadRoomsFromApi(width, height, roomType = null) {
    try {
      const url = roomType ? `${SERVER_URL}/rooms?room_type=${roomType}` : `${SERVER_URL}/rooms`;
      const res  = await fetch(url);
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); }
      catch (e) {
        console.error("Rooms API không trả JSON:", text);
        this._roomsLoaded = true;
        this._renderRooms(width, height);
        this._buildPaginationArrows(width, height);
        return;
      }
      if (!data.success || !Array.isArray(data.rooms)) {
        console.error("Rooms API lỗi:", data);
        this._roomsLoaded = true;
        this._renderRooms(width, height);
        this._buildPaginationArrows(width, height);
        return;
      }
      this.allRooms = data.rooms.map(room => ({
        id:          room.id,
        bet:         Number(room.bet_ecoin) || 0,
        playing:     room.room_status === "playing",
        players:     Number(room.current_players) || 0,
        password:    Number(room.is_private) === 1,
        match_mode:  room.match_mode || "solo_4",
        max_players: Number(room.max_players) || (
          room.match_mode === "solo_2"   ? 2 :
          room.match_mode === "solo_3"   ? 3 :
          room.match_mode === "team_2v2" ? 4 : 4
        ),
        room_type:   room.room_type
      }));
      this.currentPage = 0;
      this._roomsLoaded = true;
      this._renderRooms(width, height);
      this._buildPaginationArrows(width, height); // Rebuild arrows với total mới
    } catch (err) {
      console.error("Load rooms error:", err);
      this._roomsLoaded = true;
      this._renderRooms(width, height);
      this._buildPaginationArrows(width, height); // Rebuild arrows ngay cả khi lỗi
    }
  }

  _getRoomTypeByBet(bet) {
    const value = Number(bet) || 0;

    if (value === 5000 || value === 20000) {
      return "pho_thong";
    }

    if (value === 50000 || value === 200000) {
      return "tan_thu";
    }

    if (value === 500000 || value === 1000000) {
      return "cao_thu";
    }

    if (value === 5000000) {
      return "bac_thay";
    }

    return "pho_thong";
  }

  async createRoomRequest(roomConfig) {
    const playerData = this.registry.get("playerData")
      || JSON.parse(localStorage.getItem("playerData") || "null");
    if (!playerData?.token) { this.showAlert("Bạn chưa đăng nhập"); return; }

    const betValue = Number(roomConfig.bet) || 0;
    const roomType = this._getRoomTypeByBet(betValue);

    const payload = {
      room_type: roomType,
      match_mode:   roomConfig.mode === 2    ? "solo_2"   :
                    roomConfig.mode === 3    ? "solo_3"   :
                    roomConfig.mode === 4    ? "solo_4"   :
                    roomConfig.mode === "team" ? "team_2v2" : "solo_4",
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
    const tabW = 158, tabH = 48, gap = 7;
    const totalW = labels.length * tabW + (labels.length - 1) * gap;
    const startX = width / 2 - totalW / 2 + 160;
    const panelTopY = 118;
    const tabY   = panelTopY - tabH;
    this._tabGraphics = [];
    this._tabTexts    = [];
    labels.forEach((label, i) => {
      const tx  = startX + i * (tabW + gap);
      const img = this.add.image(tx + tabW / 2, tabY, "__DEFAULT").setOrigin(0.5, 0);
      this._tabGraphics.push(img);
      const txt = this.add.text(tx + tabW / 2, tabY + tabH / 2, label, {
        fontFamily: "Signika", fontSize: "18px", color: "#5a3308",
        fontStyle: "bold",
      }).setOrigin(0.5).setPadding(6, 4, 6, 4);
      this._tabTexts.push(txt);
      this.add.zone(tx + tabW / 2, tabY + tabH / 2, tabW, tabH)
        .setInteractive({ cursor: "pointer" }).setDepth(17)
        .on("pointerdown", () => {
          playTabSound(this);
          this.currentTab  = i; this.currentPage = 0;
          this._drawAllTabs(startX, panelTopY, tabW, tabH, gap);
          const roomTypes = ["pho_thong", "tan_thu", "cao_thu", "bac_thay"];
          // Hiện loading text khi đổi tab
          if (this._loadingText) this._loadingText.destroy();
          const pb = this._panelBounds;
          this._loadingText = this.add.text(
            pb.x + pb.w / 2, pb.y + pb.h / 2,
            "Đang tải danh sách phòng...", {
              fontFamily: "Signika", fontSize: "22px", color: "#b8922e",
              align: "center",
            }
          ).setOrigin(0.5).setDepth(10);
          this._roomsLoaded = false;
          this.loadRoomsFromApi(width, height, roomTypes[i]);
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
    if (page.length === 0 && this._roomsLoaded) {
      const pb = this._panelBounds;
      this._loadingText = this.add.text(
        pb.x + pb.w / 2, pb.y + pb.h / 2,
        "Chưa có phòng nào.", {
          fontFamily: "Signika", fontSize: "22px", color: "#b8922e",
          align: "center",
        }
      ).setOrigin(0.5).setDepth(10);
      this.cardObjects.push(this._loadingText);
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
    const container = this.add.container(cx, cy);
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
      room.password ? "Nội bộ" : "Tự do", {
        fontFamily: "Signika", fontSize: Math.max(14, Math.round(ch * 0.14)) + "px",
        color: "#ffffff", fontStyle: "bold", stroke: "#000000", strokeThickness: 2,
      }).setOrigin(0.5);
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
    const by = height - 50;

    const btnW = 200;
    const btnH = 56;
    const gap  = 40; // khoảng cách giữa 2 nút

    const totalW = btnW * 2 + gap;

    const startX = width / 2 - totalW / 2;

    // Nút 1
    this._buildPillBtn(
      startX + btnW / 2,
      by,
      btnW,
      btnH,
      0xff8800,
      0xffaa00,
      "Tạo Phòng",
      () => this._showCreateRoomModal(width, height)
    );

    // Nút 2
    this._buildPillBtn(
      startX + btnW + gap + btnW / 2,
      by,
      btnW,
      btnH,
      0x22aa44,
      0x44cc66,
      "Chơi Nhanh",
      () => this._showQuickPlayModal(width, height)
    );
  }
  // ══════════════════════════════════════════════════════════════════════
  // MODAL SHELL
  // DEPTH layers:
  //   100 = dimmer (graphics, no interaction blocking needed)
  //   101 = panel body
  //   103 = row bg
  //   104 = labels, input bg graphics  
  //   105 = btn graphics, pill title, close graphics
  //   106 = btn text, close text, DOM input (z-index:9999 in CSS)
  //   107 = btn zones, close zone  ← highest → always clickable
  //   outsideZone = depth 99 ← BELOW everything, only catches truly outside clicks
  // ══════════════════════════════════════════════════════════════════════
  _getGreenModalHeaderTexture(w, h, r) {
    // Mở rộng thêm 3px trái/phải/trên để che kín 100% viền trắng + viền nâu của drawCreamBoxPanel
    const bleed = 3;
    const W = Math.round(w + bleed * 2);
    const H = Math.round(h + bleed);
    const R = Math.round(r + 2);
    const key = `modal_green_hdr_v3_${W}x${H}_r${R}`;
    if (this.textures.exists(key)) return { key, w: W, h: H + 5, bleed };

    const DPR = 2;
    const padB = 5;
    const cvs = document.createElement("canvas");
    cvs.width = W * DPR;
    cvs.height = (H + padB) * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);

    const traceTopRounded = (x, y, bw, bh, br) => {
      ctx.beginPath();
      ctx.moveTo(x + br, y);
      ctx.lineTo(x + bw - br, y);
      ctx.quadraticCurveTo(x + bw, y, x + bw, y + br);
      ctx.lineTo(x + bw, y + bh);
      ctx.lineTo(x, y + bh);
      ctx.lineTo(x, y + br);
      ctx.quadraticCurveTo(x, y, x + br, y);
      ctx.closePath();
    };

    // Bóng đổ rất dịu xuống nền kem bên dưới
    ctx.save();
    ctx.shadowColor = "rgba(60, 42, 10, 0.22)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    traceTopRounded(0.5, 0.5, W - 1, H - 1, R);
    ctx.fillStyle = "#2b8d1d";
    ctx.fill();
    ctx.restore();

    // Thân xanh lá bầu 3D chuẩn mẫu "Chơi nhanh"
    ctx.save();
    traceTopRounded(0.5, 0.5, W - 1, H - 1, R);
    const vg = ctx.createLinearGradient(0, 0.5, 0, H - 0.5);
    vg.addColorStop(0.0, "#a8f660");
    vg.addColorStop(0.11, "#74dd44");
    vg.addColorStop(0.45, "#51c232");
    vg.addColorStop(0.85, "#3cab26");
    vg.addColorStop(1.0, "#2f941d");
    ctx.fillStyle = vg;
    ctx.fill();
    ctx.clip();

    // Họa tiết caro dệt mềm cực nhẹ (rộng 22px, alpha siêu thấp tạo cảm giác vải mượt)
    const band = 22;
    ctx.fillStyle = "rgba(255, 255, 255, 0.038)";
    for (let gx = 0; gx < W; gx += band * 2) {
      ctx.fillRect(gx, 0, band, H);
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.028)";
    for (let gy = 0; gy < H; gy += band * 2) {
      ctx.fillRect(0, gy, W, band);
    }

    // Bo khối 3D tối dần êm ở 2 mép trái/phải giống gối phồng của mẫu
    const sideL = ctx.createLinearGradient(0, 0, 18, 0);
    sideL.addColorStop(0, "rgba(18, 96, 10, 0.52)");
    sideL.addColorStop(0.45, "rgba(24, 114, 14, 0.18)");
    sideL.addColorStop(1, "rgba(24, 114, 14, 0)");
    ctx.fillStyle = sideL;
    ctx.fillRect(0, 0, 18, H);

    const sideR = ctx.createLinearGradient(W - 18, 0, W, 0);
    sideR.addColorStop(0, "rgba(24, 114, 14, 0)");
    sideR.addColorStop(0.55, "rgba(24, 114, 14, 0.18)");
    sideR.addColorStop(1, "rgba(18, 96, 10, 0.52)");
    ctx.fillStyle = sideR;
    ctx.fillRect(W - 18, 0, 18, H);

    // Dải sáng vàng-xanh mềm chạy dọc đỉnh trên cùng
    const topGlow = ctx.createLinearGradient(0, 1, 0, 15);
    topGlow.addColorStop(0, "rgba(235, 255, 175, 0.55)");
    topGlow.addColorStop(0.55, "rgba(210, 255, 155, 0.16)");
    topGlow.addColorStop(1, "rgba(210, 255, 155, 0)");
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 1, W, 15);
    ctx.restore();

    // Đường chân xanh đậm gọn gàng ở đáy thanh tiêu đề (ngăn sạch với nền kem)
    ctx.beginPath();
    ctx.moveTo(0.5, H - 0.8);
    ctx.lineTo(W - 0.5, H - 0.8);
    ctx.strokeStyle = "#247c18";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Viền xanh bao nhẹ bên ngoài (mảnh và hòa vào khối bo 3D)
    traceTopRounded(0.8, 0.8, W - 1.6, H - 1.6, R - 0.5);
    ctx.strokeStyle = "rgba(32, 118, 20, 0.72)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    this.textures.addCanvas(key, cvs);
    return { key, w: W, h: H + padB, bleed };
  }

  _getModalTitleTexture(text) {
    const key = `modal_title_cream_v1_${text}`;
    const DPR = 2;
    const fs = 25;
    const padX = 10, padY = 8;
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
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      const cx = cw / 2, cy = ch / 2 + 1;
      // Viền nâu ô-liu đậm gọn gàng giống mẫu "Chơi nhanh"
      ctx.lineWidth = 4.6;
      ctx.strokeStyle = "#2d2207";
      ctx.strokeText(text, cx, cy);

      // Lòng chữ trắng kem ấm (vàng nhạt dịu ở chân chữ)
      const fg = ctx.createLinearGradient(0, cy - fs * 0.48, 0, cy + fs * 0.46);
      fg.addColorStop(0.0, "#fffef5");
      fg.addColorStop(0.55, "#fff4ca");
      fg.addColorStop(1.0, "#ffe49c");
      ctx.fillStyle = fg;
      ctx.fillText(text, cx, cy);

      this.textures.addCanvas(key, cvs);
      this._modalTxtSizes = this._modalTxtSizes || {};
      this._modalTxtSizes[key] = { w: cw, h: ch };
    }
    const sz = this._modalTxtSizes?.[key] || { w: 160, h: 42 };
    return { key, w: sz.w, h: sz.h };
  }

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
  }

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

    const destroy = () => {
      this.tweens.add({
        targets: dimmer, alpha: 0, duration: 150,
        onComplete: () => {
          allObjects.forEach(o => { try { o?.destroy?.(); } catch(e){} });
        }
      });
      this.tweens.add({ targets: [panelImg, hdrImg, titleTxt, closeImg],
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
      allObjects, destroy, addObj
    };
  }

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
  }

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
  }

  // ══════════════════════════════════════════════════════════════════════
  // OPTION ROW — nhãn trái nằm ngoài khay, các nút pill nằm trong khay lõm 3D
  // ══════════════════════════════════════════════════════════════════════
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
  }

  // ══════════════════════════════════════════════════════════════════════
  // MODAL: CHƠI NHANH
  // ══════════════════════════════════════════════════════════════════════
  _showQuickPlayModal(width, height) {
    const modalW = 680;
    const modalH = Math.min(436, height - 36);

    const shell = this._buildModalShell(width, height, "Chơi nhanh", modalW, modalH, "green");
    const { py, cx, HDR_H, D } = shell;

    const R1       = py + HDR_H + 45;
    const R2       = R1 + 66;
    const BET_TOP  = R2 + 39;
    const BET_H    = 104;
    const R3       = BET_TOP + 28;
    const R4       = BET_TOP + 76;
    const HINT_Y   = BET_TOP + BET_H + 18;
    const BTN_Y    = py + modalH - 46;

    this._buildOptionRow(shell, R1, "Loại phòng", [
      { label: "Tự do",     val: "free",      w: 140 },
      { label: "Thách đấu", val: "challenge", w: 150 },
    ], false, "free");

    const modeRow = this._buildOptionRow(shell, R2, "Kiểu chơi", [
      { label: "2",     val: 2,      w: 82 },
      { label: "3",     val: 3,      w: 82 },
      { label: "4",     val: 4,      w: 82 },
      { label: "Team",  val: "team", w: 132, icon: "versus" },
    ], true, [2, 3, 4]);

    this._drawModalRecessedTray(shell, BET_TOP, BET_H, "Mức cược");

    const betRow1 = this._buildOptionRow(shell, R3, "", [
      { label: "5K",  val: 5000,  w: 112, icon: "coin" },
      { label: "20K", val: 20000, w: 112, icon: "coin" },
      { label: "50K", val: 50000, w: 112, icon: "coin" },
    ], true, [5000, 20000], null, true);

    const betRow2 = this._buildOptionRow(shell, R4, "", [
      { label: "200K", val: 200000,  w: 112, icon: "coin" },
      { label: "500K", val: 500000,  w: 112, icon: "coin" },
      { label: "1M",   val: 1000000, w: 112, icon: "coin" },
    ], true, [], null, true);

    const hint = this.add.text(cx, HINT_Y,
      "Tick nhiều tùy chọn thời gian tìm đối thủ sẽ nhanh hơn!", {
        fontFamily: "Signika", fontSize: "13px", color: "#5a2d00", fontStyle: "bold",
      }).setOrigin(0.5).setDepth(D + 4);
    shell.addObj(hint);

    this._buildModalBtn(shell, cx, BTN_Y, 220, 50, 0x1ea84b, 0x55dd70, "Bắt đầu", () => {
      shell.destroy();
    });
  }

  // ══════════════════════════════════════════════════════════════════════
  // MODAL: TẠO PHÒNG
  // ══════════════════════════════════════════════════════════════════════
  _showCreateRoomModal(width, height) {
    const modalW = 680;
    const modalH = Math.min(484, height - 32);

    const shell = this._buildModalShell(width, height, "Tạo Phòng", modalW, modalH, "gold");
    const { py, cx, HDR_H, trayX, trayW, D } = shell;

    const R1       = py + HDR_H + 44;
    const R2       = R1 + 66;
    const BET_TOP  = R2 + 39;
    const BET_H    = 104;
    const R3       = BET_TOP + 28;
    const R4       = BET_TOP + 76;
    const PW_TOP   = BET_TOP + BET_H + 12;
    const PW_H     = 54;
    const PW_Y     = PW_TOP + PW_H / 2;
    const BTN_Y    = py + modalH - 46;

    const roomRow = this._buildOptionRow(shell, R1, "Loại phòng", [
      { label: "Tự do",  val: "free",    w: 145 },
      { label: "Nội bộ", val: "private", w: 145 },
    ], false, "free");

    const modeRow = this._buildOptionRow(shell, R2, "Kiểu chơi", [
      { label: "2",     val: 2,      w: 82 },
      { label: "3",     val: 3,      w: 82 },
      { label: "4",     val: 4,      w: 82 },
      { label: "Team",  val: "team", w: 132, icon: "versus" },
    ], false, 4);

    // 1 khay lõm 3D thống nhất chứa cả 2 hàng Mức cược
    this._drawModalRecessedTray(shell, BET_TOP, BET_H, "Mức cược");

    const betRow1 = this._buildOptionRow(shell, R3, "", [
      { label: "5K",   val: 5000,   w: 102, icon: "coin" },
      { label: "20K",  val: 20000,  w: 102, icon: "coin" },
      { label: "50K",  val: 50000,  w: 102, icon: "coin" },
      { label: "200K", val: 200000, w: 108, icon: "coin" },
    ], false, 5000, null, true);

    // betRow2 dùng chung selectedBet với betRow1
    const betRow2 = this._buildOptionRow(shell, R4, "", [
      { label: "500K", val: 500000,  w: 102, icon: "coin" },
      { label: "1M",   val: 1000000, w: 102, icon: "coin" },
      { label: "5M",   val: 5000000, w: 102, icon: "coin" },
    ], false, null, betRow1, true);
    betRow1.setLinked(betRow2);

    // ── Mật khẩu (khay lõm đồng bộ bên phải, nhãn trắng viền nâu bên trái) ──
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

    // Dùng pwValue thay inputEl.value
    const getPassword = () => pwValue.trim();

    // ── Nút Tạo Phòng ─────────────────────────────────────────────────
    this._buildModalBtn(shell, cx, BTN_Y, 230, 54, 0xe07800, 0xffaa22, "Tạo Phòng", async () => {
      const pw = getPassword();

      const bet = betRow2.getValue() !== null
        ? betRow2.getValue()
        : betRow1.getValue() !== null
        ? betRow1.getValue()
        : 5000;

      // ── Kiểm tra tiền cược ────────────────────────────────────
      const playerData = this.registry.get("playerData")
        || JSON.parse(localStorage.getItem("playerData") || "null");
      const ecoin = Number(
        playerData?.user?.ecoin ?? playerData?.ecoin ?? 0
      );

      if (!bet || bet <= 0) {
        this.showAlert("Vui lòng chọn mức cược!");
        return;
      }
      if (ecoin < bet) {
        const fmt = (v) => v >= 1000000
          ? (v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1) + "M"
          : v >= 1000 ? (v / 1000) + "K" : String(v);
        this.showAlert(
          `Không đủ Ecoin!\nCần: ${fmt(bet)} — Hiện có: ${fmt(ecoin)}`
        );
        return;
      }
      // ─────────────────────────────────────────────────────────

      const roomConfig = {
        type: roomRow.getValue(),
        mode: modeRow.getValue(),
        bet,
        password: pw || null,
      };

      console.log("Tạo phòng config:", roomConfig);

      await this.createRoomRequest(roomConfig);
      shell.destroy();
    });
  }

  // ══════════════════════════════════════════════════════════════════════
  // MODAL BUTTON — depth D+7 (cao nhất → luôn clickable)
  // ══════════════════════════════════════════════════════════════════════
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
  }

  _buildPillBtn(bx, by, bw, bh, c1, c2, label, cb) {
    createCandyPillButton(this, {
      x: bx, y: by, w: bw, h: bh,
      label,
      colorHint: c1,
      depth: 5,
      zoneDepth: 7,
      onClick: cb,
    });
  }
  // ══════════════════════════════════════════════════════════════════════
  // ENTER ROOM (sau khi đã xác thực)
  // ══════════════════════════════════════════════════════════════════════
  _enterRoom(room, enteredPassword) {
    this.cameras.main.fadeOut(200);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("RoomScene", {
        roomData: { ...room, enteredPassword }
      });
    });
  }

  // ══════════════════════════════════════════════════════════════════════
  // ALERT: Phòng đang chơi
  // ══════════════════════════════════════════════════════════════════════
  _showRoomLockedAlert(msg) {
    const { width, height } = this.scale;
    const D  = 150;
    const bw = 300, bh = 140;
    const bx = width / 2 - bw / 2, by = height / 2 - bh / 2;

    const allObjs = [];
    const dismiss = () => allObjs.forEach(o => { try { o?.destroy?.(); } catch(e){} });

    // Dimmer nhẹ
    const dim = this.add.graphics().setDepth(D);
    dim.fillStyle(0x000000, 0.45);
    dim.fillRect(0, 0, width, height);
    allObjs.push(dim);

    // Box
    const box = this.add.graphics().setDepth(D + 1);
    box.fillStyle(0x000000, 0.25);
    box.fillRoundedRect(bx + 4, by + 6, bw, bh, 16);
    box.fillGradientStyle(0xfff9e8, 0xfff9e8, 0xf2e098, 0xf2e098, 1);
    box.fillRoundedRect(bx, by, bw, bh, 16);
    box.lineStyle(3, 0xcc4400, 1);
    box.strokeRoundedRect(bx, by, bw, bh, 16);
    allObjs.push(box);

    // Icon khoá
    const icon = this.add.text(width / 2, by + 34, "🔒", { fontSize: "28px" })
      .setOrigin(0.5).setDepth(D + 2);
    allObjs.push(icon);

    // Text
    const txt = this.add.text(width / 2, by + 68, msg, {
      fontFamily: "Signika", fontSize: "16px", color: "#5a2d00",
      fontStyle: "bold", align: "center", lineSpacing: 4,
    }).setOrigin(0.5).setDepth(D + 2);
    allObjs.push(txt);

    // Nút OK
    const okG = this.add.graphics().setDepth(D + 2);
    const okX = width / 2, okY = by + bh - 24;
    const okW = 100, okH = 34;
    okG.fillGradientStyle(0xff6600, 0xff6600, 0xff9900, 0xff9900, 1);
    okG.fillRoundedRect(okX - okW/2, okY - okH/2, okW, okH, okH/2);
    okG.fillStyle(0xffffff, 0.25);
    okG.fillRoundedRect(okX - okW/2 + 6, okY - okH/2 + 4, okW - 12, okH * 0.36, okH/2 - 3);
    allObjs.push(okG);

    const okTxt = this.add.text(okX, okY, "OK", {
      fontFamily: "Signika", fontSize: "17px", color: "#ffffff",
      fontStyle: "bold", stroke: "#662200", strokeThickness: 2,
    }).setOrigin(0.5).setDepth(D + 3);
    allObjs.push(okTxt);

    const okZone = this.add.zone(okX, okY, okW, okH)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 4);
    okZone.on("pointerdown", dismiss);
    allObjs.push(okZone);

    // Click ngoài cũng đóng
    const bg = this.add.zone(width/2, height/2, width, height)
      .setInteractive().setDepth(D);
    bg.on("pointerdown", (p) => {
      const inside = p.x >= bx && p.x <= bx + bw && p.y >= by && p.y <= by + bh;
      if (!inside) dismiss();
    });
    allObjs.push(bg);
  }

  // ══════════════════════════════════════════════════════════════════════
  // MODAL: NHẬP MẬT KHẨU PHÒNG
  // ══════════════════════════════════════════════════════════════════════
  _showPasswordModal(room) {
    const { width, height } = this.scale;
    const D   = 150;
    const mW  = 440, mH = 220;
    const px  = width / 2 - mW / 2, py = height / 2 - mH / 2;

    const allObjs = [];
    const dismiss = () => allObjs.forEach(o => { try { o?.destroy?.(); } catch(e){} });

    // Dimmer
    const dim = this.add.graphics().setDepth(D);
    dim.fillStyle(0x000000, 0.55);
    dim.fillRect(0, 0, width, height);
    dim.setAlpha(0);
    this.tweens.add({ targets: dim, alpha: 1, duration: 180 });
    allObjs.push(dim);

    // Panel
    const panel = this.add.graphics().setDepth(D + 1);
    panel.fillStyle(0x000000, 0.30);
    panel.fillRoundedRect(px + 5, py + 7, mW, mH, 16);
    panel.fillGradientStyle(0xfffae8, 0xfffae8, 0xf2e098, 0xf2e098, 1);
    panel.fillRoundedRect(px, py, mW, mH, 16);
    panel.fillStyle(0xffffff, 0.30);
    panel.fillRoundedRect(px + 5, py + 5, mW - 10, mH * 0.12, 12);
    panel.lineStyle(3.5, 0x8b5e1a, 1);
    panel.strokeRoundedRect(px, py, mW, mH, 16);
    allObjs.push(panel);

    // Title
    const titleTxt = this.add.text(width / 2, py + 28, "Nhập Mật Khẩu Phòng", {
      fontFamily: "Signika", fontSize: "18px", color: "#5a2d00", fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 2);
    allObjs.push(titleTxt);

    // Input box
    const INP_X = px + 50, INP_Y = py + 60, INP_W = mW - 100, INP_H = 42;
    const inpBg = this.add.graphics().setDepth(D + 2);
    const drawInpBg = (active) => {
      inpBg.clear();
      inpBg.fillStyle(0xffffff, 1);
      inpBg.fillRoundedRect(INP_X, INP_Y, INP_W, INP_H, 10);
      inpBg.lineStyle(active ? 2.5 : 1.8, active ? 0x00aacc : 0xb89040, active ? 1 : 0.75);
      inpBg.strokeRoundedRect(INP_X, INP_Y, INP_W, INP_H, 10);
    };
    drawInpBg(false);
    allObjs.push(inpBg);

    // Fake input state
    let pwVal = "";
    let active = false;
    const HOLDER = "Nhập mật khẩu...";
    const inpCY  = INP_Y + INP_H / 2;

    const pwTxt = this.add.text(INP_X + 12, inpCY, HOLDER, {
      fontFamily: "Signika", fontSize: "15px", color: "#b09060", fixedWidth: INP_W - 24,
    }).setOrigin(0, 0.5).setDepth(D + 3);
    allObjs.push(pwTxt);

    const cur = this.add.text(INP_X + 12, inpCY, "|", {
      fontFamily: "Signika", fontSize: "16px", color: "#5a2d00",
    }).setOrigin(0, 0.5).setDepth(D + 3).setVisible(false);
    allObjs.push(cur);

    const curTween = this.tweens.add({
      targets: cur, alpha: 0, duration: 500, yoyo: true, repeat: -1, paused: true,
    });
    allObjs.push({ destroy: () => curTween.stop() });

    const refreshDisplay = () => {
      const show = pwVal ? "•".repeat(pwVal.length) : (active ? "" : HOLDER);
      pwTxt.setText(show).setColor(pwVal ? "#5a2d00" : (active ? "#5a2d00" : "#b09060"));
      const tw = Math.min(pwTxt.width, INP_W - 28);
      cur.setPosition(INP_X + 12 + tw, inpCY);
    };

    // Click input
    const inpZone = this.add.zone(INP_X + INP_W/2, inpCY, INP_W, INP_H)
      .setInteractive({ cursor: "text" }).setDepth(D + 4);
    inpZone.on("pointerdown", () => {
      active = true;
      cur.setVisible(true);
      curTween.resume();
      drawInpBg(true);
      refreshDisplay();
    });
    allObjs.push(inpZone);

    // Error text (ẩn ban đầu)
    const errTxt = this.add.text(width / 2, INP_Y + INP_H + 14, "", {
      fontFamily: "Signika", fontSize: "13px", color: "#cc2200",
    }).setOrigin(0.5).setDepth(D + 3);
    allObjs.push(errTxt);

    // Keyboard
    const onKey = (e) => {
      if (!active) return;
      const k = e.key;
      if (k === "Backspace") pwVal = pwVal.slice(0, -1);
      else if (k === "Escape") { active = false; cur.setVisible(false); curTween.pause(); drawInpBg(false); }
      else if (k === "Enter") doJoin();
      else if (k.length === 1 && pwVal.length < 20) pwVal += k;
      refreshDisplay();
    };
    window.addEventListener("keydown", onKey);
    allObjs.push({ destroy: () => window.removeEventListener("keydown", onKey) });

    // Nút Vào Phòng + Huỷ — căn giữa cả hai
    const btnY   = py + mH - 58;
    const btnW   = 140, btnH2 = 42;
    const canW   = 60; // ước tính width chữ Huỷ
    const gap    = 35;
    const totalW = btnW + gap + canW;
    const groupX = width / 2 - totalW / 2; // điểm bắt đầu nhóm
    const btnCX  = groupX + btnW / 2;
    const canX   = groupX + btnW + gap;
    const btnG  = this.add.graphics().setDepth(D + 3);
    const drawBtn = (hover) => {
      btnG.clear();
      btnG.fillStyle(0x000000, 0.28);
      btnG.fillRoundedRect(btnCX - btnW/2 + 3, btnY - btnH2/2 + 5, btnW, btnH2, btnH2/2);
      btnG.fillGradientStyle(0x1ea84b, 0x1ea84b, 0x55dd70, 0x55dd70, 1);
      btnG.fillRoundedRect(btnCX - btnW/2, btnY - btnH2/2, btnW, btnH2, btnH2/2);
      btnG.fillStyle(0xffffff, hover ? 0.38 : 0.22);
      btnG.fillRoundedRect(btnCX - btnW/2 + 8, btnY - btnH2/2 + 5, btnW - 16, btnH2 * 0.36, btnH2/2 - 3);
      btnG.lineStyle(2, 0xffffff, hover ? 0.7 : 0.5);
      btnG.strokeRoundedRect(btnCX - btnW/2, btnY - btnH2/2, btnW, btnH2, btnH2/2);
    };
    drawBtn(false);
    allObjs.push(btnG);

    const btnTxt = this.add.text(btnCX, btnY, "Vào Phòng", {
      fontFamily: "Signika", fontSize: "18px", color: "#ffffff",
      fontStyle: "bold", stroke: "#004422", strokeThickness: 3,
      shadow: { offsetX: 1, offsetY: 2, color: "#000", blur: 3, fill: true },
    }).setOrigin(0.5).setDepth(D + 4);
    allObjs.push(btnTxt);

    // Pulse animation
    this.tweens.add({ targets: btnG, alpha: { from: 1, to: 0.85 }, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    allObjs.push({ destroy: () => this.tweens.killTweensOf(btnG) });

    const doJoin = async () => {
      if (!pwVal.trim()) {
        errTxt.setText("Vui lòng nhập mật khẩu!"); return;
      }
      btnTxt.setText("Đang kiểm tra...");

      try {
        const pd = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
        const res = await fetch(`${SERVER_URL}/rooms/${room.id}/verify-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${pd?.token}` },
          body: JSON.stringify({ password: pwVal.trim() }),
        });
        const data = await res.json();
        if (data.success) {
          dismiss();
          this._enterRoom(room, pwVal.trim());
        } else {
          errTxt.setText(data.message || "Sai mật khẩu!");
          btnTxt.setText("Vào Phòng");
          // Toast đỏ giống LoginScene
          const { width: w, height: h } = this.scale;
          const toast = this.add.text(w / 2, h - 80, data.message || "Bạn đã nhập sai mật khẩu", {
            fontFamily: "Signika", fontSize: "17px", color: "#ff4444", fontStyle: "bold",
            stroke: "#000000", strokeThickness: 3,
            backgroundColor: "#00000099", padding: { x: 16, y: 9 },
          }).setOrigin(0.5).setDepth(400).setAlpha(0);
          this.tweens.add({
            targets: toast, alpha: 1, y: h - 100, duration: 200, ease: "Back.easeOut",
            onComplete: () => this.time.delayedCall(2200, () => {
              this.tweens.add({ targets: toast, alpha: 0, duration: 300, onComplete: () => toast.destroy() });
            })
          });
        }
      } catch {
        errTxt.setText("Lỗi kết nối server!");
        btnTxt.setText("Vào Phòng");
      }
    };

    const btnZone = this.add.zone(btnCX, btnY, btnW, btnH2)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 5);
    btnZone.on("pointerover",  () => { drawBtn(true); });
    btnZone.on("pointerout",   () => { drawBtn(false); });
    btnZone.on("pointerdown",  () => {
      this.tweens.add({ targets: btnG, alpha: 0.65, duration: 60, yoyo: true });
      doJoin();
    });
    allObjs.push(btnZone);

    const canTxt = this.add.text(canX, btnY, "Huỷ", {
      fontFamily: "Signika", fontSize: "15px", color: "#886633",
      fontStyle: "bold",
    }).setOrigin(0, 0.5).setDepth(D + 4).setInteractive({ cursor: "pointer" });
    canTxt.on("pointerdown", dismiss);
    canTxt.on("pointerover",  () => canTxt.setColor("#cc4400"));
    canTxt.on("pointerout",   () => canTxt.setColor("#886633"));
    allObjs.push(canTxt);

    // Bounce in
    panel.setAlpha(0); panel.setScale(0.88);
    this.tweens.add({ targets: panel, alpha: 1, scaleX: 1, scaleY: 1, duration: 200, ease: "Back.easeOut" });
  }
}