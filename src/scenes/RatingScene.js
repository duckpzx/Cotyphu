import { setupClickSound, playOutSound, playTabSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { SERVER_URL } from "../config.js";
import { getPlayerData } from "../server/utils/playerData.js";
import EcoinManager from "../server/utils/ecoinManager.js";
import { openRankingTop20Modal, openPlayerProfileModal, openRankRewardsModal } from "../utils/rankingModal.js";

const LEADERBOARD_TABS = [
  {
    key: "season",
    label: "🏆 Cao Thủ",
    title: "CAO THỦ MÙA GIẢI",
    tintColor: 0xffc83d,
    tintAlpha: 0.08,
    btnTop: 0xffd65c,
    btnBot: 0xd9820b,
    btnStroke: 0x7c4304,
    textColor: "#4a1f00",
    ambient: "season",
  },
  {
    key: "wealth",
    label: "💰 Đại Gia",
    title: "ĐẠI GIA TỶ PHÚ",
    tintColor: 0x22c55e,
    tintAlpha: 0.08,
    btnTop: 0x4ade80,
    btnBot: 0x15803d,
    btnStroke: 0x0f5132,
    textColor: "#ffffff",
    ambient: "wealth",
  },
  {
    key: "scholar",
    label: "🎓 Trạng Nguyên",
    title: "TRẠNG NGUYÊN TRÍ TUỆ",
    tintColor: 0xa855f7,
    tintAlpha: 0.11,
    btnTop: 0xc084fc,
    btnBot: 0x6d28d9,
    btnStroke: 0x3b0764,
    textColor: "#ffffff",
    ambient: "scholar",
  },
  {
    key: "streak",
    label: "🔥 Chuỗi Thắng",
    title: "CHUỖI THẮNG BẤT BẠI",
    tintColor: 0xef4444,
    tintAlpha: 0.11,
    btnTop: 0xf87171,
    btnBot: 0xb91c1c,
    btnStroke: 0x6b0f0f,
    textColor: "#ffffff",
    ambient: "streak",
  },
];

// ─────────────────────────────────────────────────────────────────
//  RatingScene — Canvas 1128×636
//  Podium bục 1, 2, 3 căn chuẩn tâm mặt đĩa bục từ ảnh nen_23.png:
//    - Rank 2 (Trái): X = 272, podiumY = 412
//    - Rank 1 (Giữa): X = 564, podiumY = 385
//    - Rank 3 (Phải): X = 856, podiumY = 422
// ─────────────────────────────────────────────────────────────────
export default class RatingScene extends Phaser.Scene {
  constructor() {
    super("RatingScene");
  }

  preload() {
    this.load.image("rating-bg", "assets/nen_23.png");
    this.load.image("out", "assets/ui/shared/return.png");
    this.load.image("coin", "assets/ui/shared/coin.png");

    this._ratingSceneConfig = null;
    if (this.cache.json.exists("rating_scene_cfg")) {
      this.cache.json.remove("rating_scene_cfg");
    }
    this.load.json("rating_scene_cfg", `/api/assets/scene-config/rating?t=${Date.now()}`);
    this.load.once("filecomplete-json-rating_scene_cfg", (_k, _t, payload) => {
      const sc = payload?.scene;
      if (sc) {
        this._ratingSceneConfig = sc;
        if (sc.is_custom && sc.image_url) {
          const tk = `rating-bg-custom-${sc.version || 0}`;
          if (!this.textures.exists(tk)) this.load.image(tk, `${sc.image_url}?v=${sc.version || 0}`);
        }
      }
    });
  }

  async create() {
    const { width, height } = this.scale;
    setupClickSound(this);

    this._playerData = getPlayerData(this);
    this._myUserId = this._playerData?.user?.id || null;
    this._activeTab = "season";
    this._tabSeq = 0;
    this._stageObjects = [];
    this._stageTimers = [];
    this._currentRanking = [];
    this._currentMe = null;

    // ── Nền bục đá (hỗ trợ nền tùy biến từ Admin Studio) ──
    const rVer = this._ratingSceneConfig?.version || 0;
    const customBgKey = this._ratingSceneConfig?.is_custom ? `rating-bg-custom-${rVer}` : null;
    const bgKey = (customBgKey && this.textures.exists(customBgKey)) ? customBgKey : "rating-bg";
    const bg = this.add.image(width / 2, height / 2, bgKey);
    bg.setScale(Math.max(width / bg.width, height / bg.height));

    // Lớp phủ ánh sáng khí quyển đổi màu mượt theo từng Bảng Xếp Hạng
    this._themeOverlay = this.add
      .rectangle(width / 2, height / 2, width, height, 0xffc83d, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(2);

    // ── Nút Quay lại ──
    const backBtn = this.add
      .image(44, 44, "out")
      .setScale(0.95)
      .setDepth(200)
      .setInteractive({ cursor: "pointer" });

    backBtn.on("pointerdown", () => {
      playOutSound(this);
      this.tweens.add({ targets: backBtn, scale: 0.7, duration: 80, yoyo: true });
      this.time.delayedCall(160, () => {
        this._clearStage();
        this.cameras.main.fadeOut(200);
        this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("LobbyScene"));
      });
    });

    // ── Tiêu đề động theo BXH ──
    this._titleText = this.add
      .text(92, 44, "CAO THỦ MÙA GIẢI", {
        fontFamily: "Signika",
        fontSize: "25px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#003388",
        strokeThickness: 6,
        shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
      })
      .setOrigin(0, 0.5)
      .setPadding(6, 5, 6, 5)
      .setDepth(200);

    // ── 4 Nút Tab Chuyển BXH Phong Cách 3D Game (góc trên phải) ──
    this._buildTabBar(width);

    // ── Thanh Hạng Cá Nhân + Nút Xem Top 20 ở đáy màn hình ──
    this._buildBottomBar(width, height);

    // Tải BXH mặc định (Cao Thủ Mùa Giải)
    await this._switchTab("season");
  }

  _trackObj(obj) {
    if (obj) this._stageObjects.push(obj);
    return obj;
  }

  _trackTimer(ev) {
    if (ev) this._stageTimers.push(ev);
    return ev;
  }

  _clearStage() {
    this._stageTimers.forEach(t => { try { t.remove(false); } catch {} });
    this._stageTimers = [];
    this._stageObjects.forEach(o => { try { o?.destroy(); } catch {} });
    this._stageObjects = [];
  }

  _buildTabBar(width) {
    const tabW = 148;
    const tabH = 38;
    const gap = 8;
    const totalW = LEADERBOARD_TABS.length * tabW + (LEADERBOARD_TABS.length - 1) * gap;
    const startX = width - totalW - 18 + tabW / 2;
    const tabY = 44;

    this._tabButtons = [];
    LEADERBOARD_TABS.forEach((t, idx) => {
      const tx = startX + idx * (tabW + gap);
      const container = this.add.container(tx, tabY).setDepth(210);
      const g = this.add.graphics();
      const txt = this.add
        .text(0, 0, t.label, {
          fontFamily: "Signika",
          fontSize: "14px",
          fontStyle: "bold",
          color: "#5c3104",
        })
        .setOrigin(0.5);

      const drawPill = (active, hover = false) => {
        g.clear();
        const hw = tabW / 2, hh = tabH / 2;
        if (active) {
          g.fillStyle(0x000000, 0.32);
          g.fillRoundedRect(-hw, -hh + 3, tabW, tabH, 14);
          g.fillGradientStyle(t.btnTop, t.btnTop, t.btnBot, t.btnBot, 1);
          g.fillRoundedRect(-hw, -hh, tabW, tabH, 14);
          g.fillStyle(0xffffff, 0.32);
          g.fillRoundedRect(-hw + 6, -hh + 3, tabW - 12, hh - 4, 8);
          g.lineStyle(2.2, t.btnStroke, 1);
          g.strokeRoundedRect(-hw, -hh, tabW, tabH, 14);
          txt.setColor(t.textColor);
        } else {
          g.fillStyle(0x0b172a, hover ? 0.88 : 0.72);
          g.fillRoundedRect(-hw, -hh, tabW, tabH, 14);
          g.lineStyle(1.6, hover ? 0xffd65c : 0x5d8db8, hover ? 0.95 : 0.6);
          g.strokeRoundedRect(-hw, -hh, tabW, tabH, 14);
          txt.setColor(hover ? "#fff4cc" : "#cbd5e1");
        }
      };

      const zone = this.add.zone(0, 0, tabW, tabH).setInteractive({ cursor: "pointer" });
      zone.on("pointerover", () => { if (this._activeTab !== t.key) drawPill(false, true); });
      zone.on("pointerout",  () => { if (this._activeTab !== t.key) drawPill(false, false); });
      zone.on("pointerup", () => {
        if (this._activeTab === t.key) return;
        playTabSound(this);
        this._switchTab(t.key);
      });

      container.add([g, txt, zone]);
      this._tabButtons.push({ key: t.key, drawPill });
    });
  }

  _buildBottomBar(width, height) {
    const barY = height - 34;
    const barG = this.add.graphics().setDepth(200);
    barG.fillStyle(0x061326, 0.78);
    barG.fillRoundedRect(18, barY - 22, width - 36, 44, 14);
    barG.lineStyle(1.6, 0xd4a640, 0.65);
    barG.strokeRoundedRect(18, barY - 22, width - 36, 44, 14);

    this._myRankText = this.add
      .text(36, barY, "Đang tải thứ hạng của bạn...", {
        fontFamily: "Signika",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#fde68a",
      })
      .setOrigin(0, 0.5)
      .setDepth(201);

    // Nút Quà Mốc Rank (có chấm đỏ khi có quà chưa nhận)
    const rewW = 152, rewH = 34;
    const rewX = width - 278;
    const rewC = this.add.container(rewX, barY).setDepth(205);
    const rewG = this.add.graphics();
    const drawRewBtn = (hover = false) => {
      rewG.clear();
      rewG.fillGradientStyle(hover ? 0x5eead4 : 0x4ade80, hover ? 0x5eead4 : 0x4ade80, 0x15803d, 0x15803d, 1);
      rewG.fillRoundedRect(-rewW / 2, -rewH / 2, rewW, rewH, 12);
      rewG.lineStyle(2, 0x0f5132, 1);
      rewG.strokeRoundedRect(-rewW / 2, -rewH / 2, rewW, rewH, 12);
    };
    drawRewBtn(false);
    const rewTxt = this.add
      .text(0, 0, "🎁 QUÀ MỐC RANK", {
        fontFamily: "Signika",
        fontSize: "13.5px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#0b3d20",
        strokeThickness: 2.5,
      })
      .setOrigin(0.5);
    this._rewardDot = this.add
      .circle(rewW / 2 - 4, -rewH / 2 + 4, 6, 0xff2b43, 1)
      .setStrokeStyle(1.8, 0xffffff, 1)
      .setVisible(false);
    const rewZone = this.add.zone(0, 0, rewW, rewH).setInteractive({ cursor: "pointer" });
    rewZone.on("pointerover", () => drawRewBtn(true));
    rewZone.on("pointerout",  () => drawRewBtn(false));
    rewZone.on("pointerup", () => {
      openRankRewardsModal({
        scene: this,
        onRewardClaimed: (newEcoin) => {
          try { EcoinManager.set(this, newEcoin); } catch {}
          this._refreshRewardBadge();
        },
      });
    });
    rewC.add([rewG, rewTxt, this._rewardDot, rewZone]);
    this._refreshRewardBadge();

    // Nút mở BXH Top 20 đầy đủ + Thả tim vinh danh
    const btnW = 152, btnH = 34;
    const btnX = width - 110;
    const top20C = this.add.container(btnX, barY).setDepth(205);
    const btnG = this.add.graphics();
    const drawTopBtn = (hover = false) => {
      btnG.clear();
      btnG.fillGradientStyle(hover ? 0xffe074 : 0xffd452, hover ? 0xffe074 : 0xffd452, 0xd9820b, 0xd9820b, 1);
      btnG.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 12);
      btnG.lineStyle(2, 0x7c4304, 1);
      btnG.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 12);
    };
    drawTopBtn(false);
    const btnTxt = this.add
      .text(0, 0, "📋 XEM TOP 20", {
        fontFamily: "Signika",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#4a1f00",
      })
      .setOrigin(0.5);
    const btnZone = this.add.zone(0, 0, btnW, btnH).setInteractive({ cursor: "pointer" });
    btnZone.on("pointerover", () => drawTopBtn(true));
    btnZone.on("pointerout",  () => drawTopBtn(false));
    btnZone.on("pointerup", () => {
      openRankingTop20Modal({
        scene: this,
        tab: this._activeTab,
        ranking: this._currentRanking,
        me: this._currentMe,
        myUserId: this._myUserId,
        onKudosUpdated: (uid, count) => {
          const item = this._currentRanking.find(x => Number(x.user_id) === Number(uid));
          if (item) item.kudos_count = count;
        },
      });
    });
    top20C.add([btnG, btnTxt, btnZone]);
  }

  async _refreshRewardBadge() {
    const token = this._playerData?.token || localStorage.getItem("token") || "";
    if (!token || !this._rewardDot) return;
    try {
      const r = await fetch(`${SERVER_URL}/api/ranking/rewards`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then(x => x.json());
      if (r?.success && this._rewardDot?.active) {
        this._rewardDot.setVisible(Number(r.claimable_count || 0) > 0);
      }
    } catch {}
  }

  _inspectPlayer(userId) {
    if (!userId) return;
    openPlayerProfileModal({
      scene: this,
      userId,
      myUserId: this._myUserId,
      onKudosUpdated: (uid, count) => {
        const item = this._currentRanking.find(x => Number(x.user_id) === Number(uid));
        if (item) item.kudos_count = count;
      },
    });
  }

  async _switchTab(tabKey) {
    const seq = ++this._tabSeq;
    const { width, height } = this.scale;
    const tabMeta = LEADERBOARD_TABS.find(t => t.key === tabKey) || LEADERBOARD_TABS[0];
    this._activeTab = tabMeta.key;

    this._tabButtons.forEach(b => b.drawPill(b.key === tabMeta.key, false));
    this._titleText.setText(tabMeta.title);
    this._themeOverlay.setFillStyle(tabMeta.tintColor, tabMeta.tintAlpha);

    this._clearStage();
    const loading = createLoadingOverlay(this);

    let ranking = [];
    let me = null;
    try {
      const qs = new URLSearchParams({ type: tabMeta.key, limit: "20" });
      if (this._myUserId) qs.set("user_id", String(this._myUserId));
      const resp = await fetch(`${SERVER_URL}/ranking?${qs.toString()}`);
      const json = await resp.json();
      if (json.success) {
        ranking = json.ranking || [];
        me = json.me || null;
      }
    } catch (e) {
      console.error("RatingScene fetch /ranking error:", e);
    }

    loading.destroy();
    if (seq !== this._tabSeq || !this.scene.isActive("RatingScene")) return;

    this._currentRanking = ranking;
    this._currentMe = me;
    this._myRankText.setText(
      me
        ? `Hạng #${me.rank} • ${me.title_badge} • ${me.primary_label}${me.goal_hint ? `  |  🎯 ${me.goal_hint}` : ""}`
        : `Chưa có thứ hạng cá nhân ở bảng ${tabMeta.title}`
    );

    if (!ranking.length) {
      this._trackObj(
        this.add
          .text(width / 2, height / 2, "Chưa có dữ liệu xếp hạng", {
            fontFamily: "Signika",
            fontSize: "26px",
            color: "#ffffff",
            stroke: "#000",
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(10)
      );
      return;
    }

    this._startAmbientEffect(tabMeta.ambient, width, height);
    this._buildPodium(ranking.slice(0, 3), width, height, seq);
  }

  // ══════════════════════════════════════════════════════════
  //  Hiệu ứng khí quyển đặc trưng riêng cho từng Bảng Xếp Hạng
  // ══════════════════════════════════════════════════════════
  _startAmbientEffect(mode, width, height) {
    if (mode === "wealth") {
      // MƯA VÀNG ECOIN: Đồng xu coin.png xoay rơi nhẹ + ánh kim cương lấp lánh
      const ev = this.time.addEvent({
        delay: 220,
        loop: true,
        callback: () => {
          if (!this.scene.isActive("RatingScene")) return;
          const x = Phaser.Math.Between(60, width - 60);
          const isCoin = this.textures.exists("coin") && Math.random() < 0.65;
          const obj = isCoin
            ? this.add.image(x, -20, "coin").setDisplaySize(22, 22).setAlpha(0.85).setDepth(5)
            : this.add.star(x, -16, 4, 3, 9, 0xffe45e, 0.9).setDepth(5);
          this._trackObj(obj);
          this.tweens.add({
            targets: obj,
            y: height + 30,
            x: x + Phaser.Math.Between(-50, 50),
            angle: Phaser.Math.Between(180, 540),
            scaleX: isCoin ? { from: 1, to: 0.35 } : 0.8,
            alpha: { from: 0.9, to: 0 },
            duration: Phaser.Math.Between(2800, 4400),
            ease: "Sine.easeIn",
            onComplete: () => obj.destroy(),
          });
        },
      });
      this._trackTimer(ev);
    } else if (mode === "scholar") {
      // HÀO QUANG HỌC VIỆN: Hạt tri thức tím-xanh & vòng rune huyền bí bay lên
      const cols = [0xc084fc, 0x38bdf8, 0xf0abfc, 0xe0f2fe];
      const ev = this.time.addEvent({
        delay: 200,
        loop: true,
        callback: () => {
          if (!this.scene.isActive("RatingScene")) return;
          const x = Phaser.Math.Between(80, width - 80);
          const y = height - 40;
          const col = Phaser.Utils.Array.GetRandom(cols);
          const isRing = Math.random() < 0.28;
          const obj = isRing
            ? this.add.circle(x, y, Phaser.Math.Between(8, 16), col, 0).setStrokeStyle(1.8, col, 0.75).setDepth(5)
            : this.add.star(x, y, 5, 2, Phaser.Math.Between(5, 9), col, 0.85).setDepth(5);
          this._trackObj(obj);
          this.tweens.add({
            targets: obj,
            y: Phaser.Math.Between(80, 220),
            x: x + Phaser.Math.Between(-35, 35),
            scale: isRing ? 1.8 : 0.4,
            alpha: { from: 0.85, to: 0 },
            angle: 180,
            duration: Phaser.Math.Between(2400, 3800),
            ease: "Sine.easeOut",
            onComplete: () => obj.destroy(),
          });
        },
      });
      this._trackTimer(ev);
    } else if (mode === "streak") {
      // NGỌN LỬA BẤT BẠI: Tàn lửa đỏ-cam-vàng bùng bay ngược từ dưới bục lên
      const cols = [0xff3838, 0xff7b00, 0xffc300, 0xff5252];
      const ev = this.time.addEvent({
        delay: 110,
        loop: true,
        callback: () => {
          if (!this.scene.isActive("RatingScene")) return;
          const x = Phaser.Math.Between(70, width - 70);
          const y = height - Phaser.Math.Between(20, 120);
          const col = Phaser.Utils.Array.GetRandom(cols);
          const p = this.add.circle(x, y, Phaser.Math.Between(2.5, 6), col, 0.92).setBlendMode(Phaser.BlendModes.ADD).setDepth(6);
          this._trackObj(p);
          this.tweens.add({
            targets: p,
            y: y - Phaser.Math.Between(180, 380),
            x: x + Phaser.Math.Between(-55, 55),
            scale: 0.15,
            alpha: 0,
            duration: Phaser.Math.Between(1200, 2200),
            ease: "Cubic.easeOut",
            onComplete: () => p.destroy(),
          });
        },
      });
      this._trackTimer(ev);
    } else {
      // CAO THỦ MÙA GIẢI: Pháo hoa chiến thắng + sao vàng bay lấp lánh
      const ev = this.time.addEvent({
        delay: 260,
        loop: true,
        callback: () => {
          if (!this.scene.isActive("RatingScene")) return;
          const x = Phaser.Math.Between(80, width - 80);
          const y = Phaser.Math.Between(90, height - 100);
          const s = this.add.star(x, y, 5, 2, Phaser.Math.Between(4, 8), 0xffe066, 0).setDepth(5);
          this._trackObj(s);
          this.tweens.add({
            targets: s,
            alpha: { from: 0, to: 0.9 },
            scale: { from: 0.4, to: 1.2 },
            y: y - 30,
            duration: 900,
            yoyo: true,
            onComplete: () => s.destroy(),
          });
        },
      });
      this._trackTimer(ev);
    }
  }

  // ══════════════════════════════════════════════════════════
  //  _buildPodium: Khởi tạo bục và các nhân vật
  // ══════════════════════════════════════════════════════════
  _buildPodium(ranking, width, height, seq = this._tabSeq) {
    const CHAR_H = 210; // Chiều cao hiển thị của nhân vật
    const scaleX = width / 1128;
    const scaleY = height / 636;

    // Tọa độ tâm mặt phẳng của 3 bục (ưu tiên tọa độ custom từ Admin Studio nếu có)
    const customSpots = Array.isArray(this._ratingSceneConfig?.spots) && this._ratingSceneConfig.spots.length === 3
      ? this._ratingSceneConfig.spots
      : null;
    const s1 = customSpots ? { x: customSpots[0].x * width, y: customSpots[0].y * height } : { x: 564 * scaleX, y: 385 * scaleY };
    const s2 = customSpots ? { x: customSpots[1].x * width, y: customSpots[1].y * height } : { x: 272 * scaleX, y: 412 * scaleY };
    const s3 = customSpots ? { x: customSpots[2].x * width, y: customSpots[2].y * height } : { x: 856 * scaleX, y: 422 * scaleY };

    const podiumLayout = {
      2: {
        x: s2.x,
        podiumY: s2.y,
        rankLabel: "HẠNG 2",
        medal: "🥈",
        color: "#E2E8F0",
        stroke: 0xc0d0e0,
      },
      1: {
        x: s1.x,
        podiumY: s1.y,
        rankLabel: "QUÁN QUÂN",
        medal: "👑",
        color: "#FFD700",
        stroke: 0xffd700,
      },
      3: {
        x: s3.x,
        podiumY: s3.y,
        rankLabel: "HẠNG 3",
        medal: "🥉",
        color: "#F6AD55",
        stroke: 0xcd7f32,
      },
    };

    const dataMap = {};
    ranking.forEach((r) => {
      dataMap[r.rank] = r;
    });

    const groups = {};
    const revealOrder = [3, 2, 1]; // Reveal từ hạng 3 -> 2 -> 1

    revealOrder.forEach((rank) => {
      const data = dataMap[rank];
      const layout = podiumLayout[rank];
      if (!data || !layout) return;

      const px = layout.x;
      const py = layout.podiumY;

      // 1. Bóng đen dưới chân nhân vật (ngay trên mặt đĩa bục)
      const shadow = this._trackObj(
        this.add
          .ellipse(px, py + 4, 76, 20, 0x000000, 0.45)
          .setDepth(15)
          .setScale(0.2)
          .setAlpha(0)
      );

      // 2. Tính vị trí đỉnh đầu thực tế của nhân vật để đặt bảng tên
      // Trong sprite 900x900, chân ở Y=750 (cách đáy 150px = 16.67%)
      // Khi origin bottom (0.5, 1) chạm py, chân thực tế cần ở py => sprite Y = py + CHAR_H * 0.1667 ≈ py + 35px
      const targetSpriteY = py + 35;
      // Đỉnh đầu thực tế nằm ở: targetSpriteY - CHAR_H + (CHAR_H * 0.22) ≈ py - 129px
      const headY = py - 129;

      // 3. Bảng thông tin nổi không khung đen (blur halo + chữ gradient đồng bộ màu aura Top 1 Cam / Top 2 Tím / Top 3 Xanh dương, không icon)
      const badgeY = headY - 40;
      const badgeContainer = this._trackObj(
        this.add
          .container(px, badgeY)
          .setDepth(30)
          .setAlpha(0)
      );

      const BADGE_THEMES = {
        1: {
          haloInner: "rgba(255, 178, 36, 0.72)",
          haloMid:   "rgba(245, 130, 11, 0.36)",
          rankTop:   "#ffffff",
          rankMid:   "#ffe66d",
          rankBot:   "#ff9800",
          stroke:    "#4a1c00",
          glow:      "rgba(255, 152, 0, 0.92)",
          winsColor: "#fde68a",
          lineColor: "rgba(255, 215, 100, 0.85)",
        },
        2: {
          haloInner: "rgba(232, 121, 249, 0.70)",
          haloMid:   "rgba(168, 85, 247, 0.35)",
          rankTop:   "#ffffff",
          rankMid:   "#f5d0fe",
          rankBot:   "#e879f9",
          stroke:    "#2e0659",
          glow:      "rgba(192, 38, 211, 0.90)",
          winsColor: "#f5d0fe",
          lineColor: "rgba(232, 121, 249, 0.85)",
        },
        3: {
          haloInner: "rgba(56, 189, 248, 0.70)",
          haloMid:   "rgba(2, 132, 199, 0.35)",
          rankTop:   "#ffffff",
          rankMid:   "#bae6fd",
          rankBot:   "#38bdf8",
          stroke:    "#062847",
          glow:      "rgba(14, 165, 233, 0.90)",
          winsColor: "#bae6fd",
          lineColor: "rgba(56, 189, 248, 0.85)",
        },
      };
      const bt = BADGE_THEMES[rank] || BADGE_THEMES[3];
      const winsStr = data.primary_label || `${Number(data.wins || 0)} Trận Thắng`;
      const topRankHeader = data.title_badge ? `${layout.rankLabel} • ${String(data.title_badge).toUpperCase()}` : layout.rankLabel;
      const uname = String(data.username || "Player").slice(0, 18);

      const cw = 268, ch = 94;
      const DPR = 2;
      const texKey = `rank_badge_${this._activeTab}_${rank}_${uname}_${Date.now()}`;
      if (this.textures.exists(texKey)) this.textures.remove(texKey);
      const cTex = this.textures.createCanvas(texKey, cw * DPR, ch * DPR);
      const ctx = cTex.getContext();
      ctx.scale(DPR, DPR);
      const cx = cw / 2, cy = ch / 2;

      // Quầng sáng blur mềm phía sau chữ (trùng màu aura dưới chân)
      ctx.save();
      ctx.filter = "blur(12px)";
      const halo = ctx.createRadialGradient(cx, cy, 6, cx, cy, cw * 0.44);
      halo.addColorStop(0, bt.haloInner);
      halo.addColorStop(0.5, bt.haloMid);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";

      // Dòng 1: QUÁN QUÂN / HẠNG 2 / HẠNG 3 (chữ gradient nổi phát sáng, không icon)
      ctx.font = `900 ${rank === 1 ? 14.5 : 13}px Signika, Arial, sans-serif`;
      ctx.save();
      ctx.shadowColor = bt.glow;
      ctx.shadowBlur = 9;
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = bt.stroke;
      ctx.strokeText(topRankHeader, cx, 22);
      ctx.restore();
      const rGrad = ctx.createLinearGradient(cx, 13, cx, 31);
      rGrad.addColorStop(0, bt.rankTop);
      rGrad.addColorStop(0.55, bt.rankMid);
      rGrad.addColorStop(1, bt.rankBot);
      ctx.fillStyle = rGrad;
      ctx.fillText(topRankHeader, cx, 22);

      // Dòng 2: Tên người chơi (trắng sáng đậm sắc nét)
      ctx.font = "900 19px Signika, Arial, sans-serif";
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
      ctx.shadowBlur = 6;
      ctx.lineWidth = 4.6;
      ctx.strokeStyle = "#081426";
      ctx.strokeText(uname, cx, 47);
      ctx.restore();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(uname, cx, 47);

      // Đường kẻ sáng mỏng trang trí mờ 2 đầu
      const lineG = ctx.createLinearGradient(cx - 58, 0, cx + 58, 0);
      lineG.addColorStop(0, "rgba(255,255,255,0)");
      lineG.addColorStop(0.5, bt.lineColor);
      lineG.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = lineG;
      ctx.fillRect(cx - 58, 60, 116, 1.5);

      // Dòng 3: Số trận thắng (không icon)
      ctx.font = "700 13px Signika, Arial, sans-serif";
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = bt.stroke;
      ctx.strokeText(winsStr, cx, 73);
      ctx.fillStyle = bt.winsColor;
      ctx.fillText(winsStr, cx, 73);

      cTex.refresh();

      const badgeImg = this.add.image(0, 0, texKey).setDisplaySize(cw, ch);
      badgeContainer.add(badgeImg);

      // Avatar đặt ngay phía SAU tên người chơi trên bục Top 3, có gradient trong suốt mờ dần xuống dưới
      const avId = ((Math.max(1, Math.floor(Number(data.active_avatar_id) || 1)) - 1) % 35) + 1;
      const avKey = `rank_av_${avId}`;
      const avFadeKey = `rank_av_fade_${avId}`;
      const mountPodiumAvatar = () => {
        if (!badgeContainer?.active || !this.textures.exists(avKey)) return;
        const srcImg = this.textures.get(avKey)?.getSourceImage?.();
        if (!srcImg) return;

        if (!this.textures.exists(avFadeKey)) {
          const sz = 96;
          const fTex = this.textures.createCanvas(avFadeKey, sz, sz);
          const fCtx = fTex.getContext();
          fCtx.clearRect(0, 0, sz, sz);

          // Vẽ nguyên ảnh avatar gốc (đã có sẵn nền trong suốt + viền bo góc tự nhiên, không cắt thừa)
          fCtx.drawImage(srcImg, 0, 0, sz, sz);

          // Gradient trong suốt nhẹ ở phần trên (rõ nét) và mờ dần mượt xuống đáy (0.96 -> 0.78 -> 0.28 -> 0)
          fCtx.globalCompositeOperation = "destination-in";
          const vGrad = fCtx.createLinearGradient(0, 0, 0, sz);
          vGrad.addColorStop(0.0,  "rgba(255, 255, 255, 0.96)");
          vGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.78)");
          vGrad.addColorStop(0.82, "rgba(255, 255, 255, 0.28)");
          vGrad.addColorStop(1.0,  "rgba(255, 255, 255, 0.0)");
          fCtx.fillStyle = vGrad;
          fCtx.fillRect(0, 0, sz, sz);
          fCtx.globalCompositeOperation = "source-over";
          fTex.refresh();
        }

        const avDisplaySize = rank === 1 ? 82 : 70;
        const avBaseY = rank === 1 ? -58 : -52;
        const avImg = this.add.image(0, avBaseY, avFadeKey)
          .setDisplaySize(avDisplaySize, avDisplaySize)
          .setAlpha(1);
        // Đặt ở chỉ số 0 -> nằm ngay SAU badgeImg (tên & danh hiệu), nhô cao lên trên tên cho rõ
        badgeContainer.addAt(avImg, 0);
        this.tweens.add({
          targets: avImg,
          y: avBaseY - 4,
          duration: 1800,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      };
      if (this.textures.exists(avKey)) {
        mountPodiumAvatar();
      } else {
        this.load.image(avKey, `assets/resources/Avatar/PNG/avatar_${String(avId).padStart(2, "0")}.png`);
        this.load.once(`filecomplete-image-${avKey}`, mountPodiumAvatar);
        this.load.start();
      }

      // Click vào bảng tên hoặc nhân vật trên bục để Soi Hồ Sơ Chi Tiết
      const inspectZone = this.add.zone(0, 0, cw, ch).setInteractive({ cursor: "pointer" });
      inspectZone.on("pointerup", () => this._inspectPlayer(data.user_id));
      badgeContainer.add(inspectZone);

      this.tweens.add({
        targets: badgeImg,
        y: -4,
        duration: 1100 + rank * 120,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      groups[rank] = {
        px,
        py,
        targetSpriteY,
        headY,
        badgeY,
        badgeContainer,
        shadow,
        data,
        charH: CHAR_H,
      };
    });

    this._revealChain(revealOrder, groups, 0, width, height, seq);
  }

  // ══════════════════════════════════════════════════════════
  //  _revealChain: Hiển thị tuần tự từng hạng với hoạt ảnh
  // ══════════════════════════════════════════════════════════
  _revealChain(order, groups, idx, width, height, seq = this._tabSeq) {
    if (seq !== this._tabSeq || !this.scene.isActive("RatingScene")) return;
    if (idx >= order.length) {
      if (this._activeTab === "season") this._fireworksBurst(width, height, seq);
      return;
    }

    const rank = order[idx];
    const g = groups[rank];
    if (!g) {
      this._trackTimer(this.time.delayedCall(200, () => this._revealChain(order, groups, idx + 1, width, height, seq)));
      return;
    }

    // 1. Spawn nhân vật và animate bóng đổ
    this._spawnCharacter(g, () => {
      if (seq !== this._tabSeq || !this.scene.isActive("RatingScene")) return;
      // 2. Hiện bóng đổ dưới chân
      this.tweens.add({
        targets: g.shadow,
        alpha: 0.45,
        scaleX: 1,
        scaleY: 1,
        duration: 400,
        ease: "Power2.Out",
      });

      // 3. Hiện bảng tên với hiệu ứng trượt nhẹ
      g.badgeContainer.y = g.badgeY - 12;
      this.tweens.add({
        targets: g.badgeContainer,
        alpha: 1,
        y: g.badgeY,
        duration: 400,
        ease: "Back.Out",
      });

      // 4. Kích hoạt Magic Buff Aura dưới chân nhân vật (Top 1 Cam S+ | Top 2 Tím S | Top 3 Xanh dương A)
      this._spawnRankMagicAura(g.px, g.py, rank);

      // Chờ một chút rồi đến lượt thứ hạng tiếp theo
      this._trackTimer(this.time.delayedCall(520, () => this._revealChain(order, groups, idx + 1, width, height, seq)));
    }, seq);
  }

  // ══════════════════════════════════════════════════════════
  //  _spawnRankMagicAura: Hiệu ứng Magic Buff đa lớp dưới chân Top 1/2/3
  //  (Top 1: Vàng Cam S+ | Top 2: Tím S | Top 3: Xanh Dương A)
  // ══════════════════════════════════════════════════════════
  _spawnRankMagicAura(sx, sy, rank) {
    const PALETTES = {
      1: {
        id: "rank1_orange",
        core: "rgba(255, 245, 210, 0.96)",
        mid: "rgba(255, 152, 0, 0.82)",
        outer: "rgba(230, 81, 0, 0.36)",
        ring1: "rgba(255, 232, 140, 0.95)",
        ring2: "rgba(255, 165, 30, 0.82)",
        tickA: "rgba(255, 248, 220, 0.96)",
        tickB: "rgba(255, 145, 0, 0.88)",
        wisp: "rgba(255, 179, 64, 0.70)",
        beamMid: "rgba(255, 200, 90, 0.94)",
        beamBot: "rgba(255, 128, 0, 0.95)",
        beamFade: "rgba(230, 81, 0, 0)",
        sparkMid: "rgba(255, 204, 102, 0.92)",
        sparkOuter: "rgba(245, 158, 11, 0.38)",
        ribbon1: 0xffb703,
        ribbon2: 0xff7b00,
        scale: 1.05,
      },
      2: {
        id: "rank2_purple",
        core: "rgba(255, 225, 255, 0.95)",
        mid: "rgba(232, 74, 255, 0.80)",
        outer: "rgba(155, 38, 255, 0.36)",
        ring1: "rgba(255, 195, 255, 0.94)",
        ring2: "rgba(216, 110, 255, 0.80)",
        tickA: "rgba(255, 240, 255, 0.95)",
        tickB: "rgba(236, 72, 255, 0.86)",
        wisp: "rgba(244, 114, 255, 0.68)",
        beamMid: "rgba(245, 160, 255, 0.92)",
        beamBot: "rgba(217, 70, 239, 0.95)",
        beamFade: "rgba(168, 85, 247, 0)",
        sparkMid: "rgba(244, 140, 255, 0.90)",
        sparkOuter: "rgba(192, 38, 211, 0.36)",
        ribbon1: 0xe879f9,
        ribbon2: 0xc026d3,
        scale: 0.94,
      },
      3: {
        id: "rank3_blue",
        core: "rgba(226, 248, 255, 0.96)",
        mid: "rgba(56, 189, 248, 0.82)",
        outer: "rgba(2, 132, 199, 0.36)",
        ring1: "rgba(186, 235, 255, 0.95)",
        ring2: "rgba(56, 189, 248, 0.82)",
        tickA: "rgba(240, 250, 255, 0.96)",
        tickB: "rgba(14, 165, 233, 0.88)",
        wisp: "rgba(125, 211, 252, 0.70)",
        beamMid: "rgba(165, 230, 255, 0.94)",
        beamBot: "rgba(14, 165, 233, 0.95)",
        beamFade: "rgba(2, 132, 199, 0)",
        sparkMid: "rgba(125, 211, 252, 0.92)",
        sparkOuter: "rgba(2, 132, 199, 0.38)",
        ribbon1: 0x38bdf8,
        ribbon2: 0x0284c7,
        scale: 0.90,
      },
    };

    const pal = PALETTES[rank] || PALETTES[3];
    const S = pal.scale;
    const footY = sy + 6;

    const runeKey  = `rank_rune_${pal.id}`;
    const beamKey  = `rank_beam_${pal.id}`;
    const sparkKey = `rank_spark_${pal.id}`;

    if (!this.textures.exists(runeKey)) {
      const sz = 256;
      const cTex = this.textures.createCanvas(runeKey, sz, sz);
      const ctx = cTex.getContext();
      const cx = sz / 2, cy = sz / 2;

      const coreGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, sz * 0.48);
      coreGrad.addColorStop(0, pal.core);
      coreGrad.addColorStop(0.28, pal.mid);
      coreGrad.addColorStop(0.62, pal.outer);
      coreGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = coreGrad;
      ctx.fillRect(0, 0, sz, sz);

      ctx.strokeStyle = pal.ring1;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, sz * 0.37, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = pal.ring2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, sz * 0.28, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.strokeStyle = i % 2 === 0 ? pal.tickA : pal.tickB;
        ctx.lineWidth = i % 2 === 0 ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(sz * 0.29, 0);
        ctx.lineTo(sz * 0.36, 0);
        ctx.stroke();
        ctx.restore();
      }

      for (let k = 0; k < 3; k++) {
        const startA = (k / 3) * Math.PI * 2;
        ctx.strokeStyle = pal.wisp;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, cy, sz * 0.42, startA, startA + 1.15);
        ctx.stroke();
      }
      cTex.refresh();
    }

    if (!this.textures.exists(beamKey)) {
      const bw = 32, bh = 128;
      const bTex = this.textures.createCanvas(beamKey, bw, bh);
      const ctx = bTex.getContext();
      const gV = ctx.createLinearGradient(0, 0, 0, bh);
      gV.addColorStop(0, "rgba(255,255,255,0)");
      gV.addColorStop(0.35, pal.beamMid);
      gV.addColorStop(0.7, pal.beamBot);
      gV.addColorStop(1, pal.beamFade);
      ctx.fillStyle = gV;
      ctx.fillRect(bw / 2 - 4, 0, 8, bh);

      const gCore = ctx.createLinearGradient(0, 0, 0, bh);
      gCore.addColorStop(0, "rgba(255,255,255,0)");
      gCore.addColorStop(0.45, "rgba(255,255,255,1)");
      gCore.addColorStop(0.78, pal.core);
      gCore.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gCore;
      ctx.fillRect(bw / 2 - 1.5, bh * 0.1, 3, bh * 0.8);
      bTex.refresh();
    }

    if (!this.textures.exists(sparkKey)) {
      const s = 24;
      const sTex = this.textures.createCanvas(sparkKey, s, s);
      const ctx = sTex.getContext();
      const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.35, pal.sparkMid);
      g.addColorStop(0.7, pal.sparkOuter);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      sTex.refresh();
    }

    // 1. Vòng ma pháp nằm phẳng trên mặt bục như bóng (xoay mượt không bị lật đứng)
    const groundContainer = this._trackObj(
      this.add.container(sx, footY)
        .setDepth(16)
        .setScale(1, 0.40)
        .setAlpha(0)
    );

    const runeOuter = this.add.image(0, 0, runeKey)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.82 * S)
      .setAlpha(0.88);
    const runeInner = this.add.image(0, 0, runeKey)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.54 * S)
      .setAlpha(0.76);
    groundContainer.add([runeOuter, runeInner]);

    this.tweens.add({ targets: groundContainer, alpha: 1, duration: 420, ease: "Power2.Out" });
    this.tweens.add({
      targets: runeOuter,
      alpha: { from: 0.72, to: 0.98 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // 2. Dải năng lượng xoáy 3D ôm quanh nhân vật (Back depth 18 / Front depth 22)
    const vortexBack  = this._trackObj(this.add.graphics().setDepth(18).setBlendMode(Phaser.BlendModes.ADD));
    const vortexFront = this._trackObj(this.add.graphics().setDepth(22).setBlendMode(Phaser.BlendModes.ADD));
    let phase = rank * 1.4;

    const drawSwirl = () => {
      if (!vortexBack?.active || !vortexFront?.active) return;
      phase += 0.04;
      runeOuter.rotation += 0.011;
      runeInner.rotation -= 0.018;

      vortexBack.clear();
      vortexFront.clear();

      const ribbons = [
        { rx: 64 * S, ry: 21 * S, cy: sy - 22 * S, tilt: 0.13, speed: 1,     color: pal.ribbon1, width: 3.0 * S },
        { rx: 52 * S, ry: 17 * S, cy: sy - 50 * S, tilt: -0.17, speed: -1.3, color: pal.ribbon2, width: 2.3 * S },
      ];

      ribbons.forEach((rb, ri) => {
        const segs = 32;
        const arcLen = Math.PI * 1.4;
        const startA = phase * rb.speed + ri * 2.1;
        for (let i = 0; i < segs; i++) {
          const t0 = i / segs, t1 = (i + 1) / segs;
          const a0 = startA + t0 * arcLen, a1 = startA + t1 * arcLen;
          const env = Math.sin(t0 * Math.PI);
          const x0 = sx + Math.cos(a0) * rb.rx;
          const y0 = rb.cy + Math.sin(a0) * rb.ry + Math.cos(a0) * rb.rx * rb.tilt;
          const x1 = sx + Math.cos(a1) * rb.rx;
          const y1 = rb.cy + Math.sin(a1) * rb.ry + Math.cos(a1) * rb.rx * rb.tilt;

          const targetG = Math.sin((a0 + a1) * 0.5) >= 0 ? vortexFront : vortexBack;
          targetG.lineStyle(rb.width * (0.55 + 0.6 * env), rb.color, 0.72 * env);
          targetG.beginPath();
          targetG.moveTo(x0, y0);
          targetG.lineTo(x1, y1);
          targetG.strokePath();

          targetG.lineStyle(rb.width * 0.34 * env, 0xffffff, 0.62 * env);
          targetG.beginPath();
          targetG.moveTo(x0, y0);
          targetG.lineTo(x1, y1);
          targetG.strokePath();
        }
      });
    };
    drawSwirl();
    this._trackTimer(this.time.addEvent({ delay: 20, loop: true, callback: drawSwirl }));

    // 3. Các tia sáng năng lượng bay thẳng lên
    const beamCount = rank === 1 ? 8 : 6;
    for (let i = 0; i < beamCount; i++) {
      const isFront = i % 2 === 0;
      const beam = this._trackObj(
        this.add.image(sx, footY, beamKey)
          .setDepth(isFront ? 22 : 18)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setOrigin(0.5, 1)
          .setAlpha(0)
      );

      const launchBeam = () => {
        if (!beam?.active) return;
        const ox = Phaser.Math.FloatBetween(-50, 50) * S;
        const startY = footY + Phaser.Math.FloatBetween(-6, 6) * S;
        const scX = Phaser.Math.FloatBetween(0.32, 0.72) * S;
        const scY = Phaser.Math.FloatBetween(0.55, 1.1) * S;
        beam.setPosition(sx + ox, startY).setScale(scX, scY * 0.4).setAlpha(0);

        this.tweens.add({
          targets: beam,
          y: startY - Phaser.Math.FloatBetween(72, 130) * S,
          scaleY: scY,
          alpha: { from: 0, to: 0.88 },
          duration: Phaser.Math.Between(650, 1050),
          ease: "Cubic.easeOut",
          onComplete: () => {
            if (!beam?.active) return;
            this.tweens.add({
              targets: beam,
              y: beam.y - 30 * S,
              alpha: 0,
              duration: Phaser.Math.Between(350, 520),
              ease: "Quad.easeIn",
              onComplete: () => this.time.delayedCall(Phaser.Math.Between(120, 650), launchBeam),
            });
          },
        });
      };
      this.time.delayedCall(i * 180, launchBeam);
    }

    // 4. Các đốm sáng mana bay xoáy lên quanh nhân vật
    const sparkCount = rank === 1 ? 12 : 8;
    for (let i = 0; i < sparkCount; i++) {
      const sp = this._trackObj(
        this.add.image(sx, footY, sparkKey)
          .setDepth(22)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0)
      );

      const launchSpark = () => {
        if (!sp?.active) return;
        const ox = Phaser.Math.FloatBetween(-54, 54) * S;
        const oy = footY + Phaser.Math.FloatBetween(-8, 6) * S;
        const sc = Phaser.Math.FloatBetween(0.30, 0.72) * S;
        sp.setPosition(sx + ox, oy).setScale(sc).setAlpha(0);

        this.tweens.add({
          targets: sp,
          x: sx + ox + Phaser.Math.FloatBetween(-20, 20) * S,
          y: oy - Phaser.Math.FloatBetween(80, 145) * S,
          alpha: { from: 0.95, to: 0 },
          scale: sc * 0.24,
          duration: Phaser.Math.Between(1100, 1750),
          ease: "Sine.easeOut",
          onComplete: () => this.time.delayedCall(Phaser.Math.Between(80, 500), launchSpark),
        });
      };
      this.time.delayedCall(i * 150, launchSpark);
    }
  }

  // ══════════════════════════════════════════════════════════
  //  _spawnCharacter: Hoạt ảnh bước lên bục của nhân vật
  // ══════════════════════════════════════════════════════════
  _spawnCharacter(g, onDone, seq = this._tabSeq) {
    const { px, targetSpriteY, data, charH } = g;
    const charName = (data.characterName || "Dark_Oracle").replace(/ /g, "_");
    const skin = data.skin_id || 1;
    const fk0 = `${charName}_${skin}_idle_000`;

    // Độ lệch tâm X trong sprite 900x900 (Visual center ở 427.5 thay vì 450 => offset -22.5)
    // Để nhân vật đứng chính giữa bục: cộng bù 5px
    const spriteX = px + 5;

    let spawned = false;
    const spawnSprite = () => {
      if (spawned) return;
      spawned = true;
      if (seq !== this._tabSeq || !this.scene.isActive("RatingScene")) return;
      if (!this.textures.exists(fk0)) {
        const ph = this._trackObj(
          this.add
            .text(px, targetSpriteY, "👤", { fontSize: "56px" })
            .setOrigin(0.5, 1)
            .setDepth(20)
            .setAlpha(0)
        );
        this.tweens.add({
          targets: ph,
          alpha: 1,
          y: { from: targetSpriteY + 70, to: targetSpriteY },
          duration: 500,
          ease: "Back.Out",
          onComplete: onDone,
        });
        return;
      }

      // Khởi tạo sprite nhân vật (bấm vào nhân vật trên bục để Soi Hồ Sơ Chi Tiết)
      const sp = this._trackObj(
        this.add
          .sprite(spriteX, targetSpriteY + 80, fk0)
          .setDisplaySize(charH, charH)
          .setOrigin(0.5, 1)
          .setDepth(20)
          .setAlpha(0)
          .setInteractive({ cursor: "pointer" })
      );
      sp.on("pointerup", () => this._inspectPlayer(data.user_id));

      // Tạo Animation Idle mượt mà nếu chưa tồn tại
      const ak = `${charName}_${skin}_idle`;
      if (!this.anims.exists(ak)) {
        const frames = [];
        for (let i = 0; i < 18; i++) {
          const num = String(i).padStart(3, "0");
          const fk = `${charName}_${skin}_idle_${num}`;
          if (this.textures.exists(fk)) frames.push({ key: fk });
        }
        if (frames.length > 1) {
          this.anims.create({ key: ak, frames, frameRate: 12, repeat: -1 });
        }
      }

      if (this.anims.exists(ak)) {
        sp.play(ak);
      }

      // Tween slide từ dưới bục đáp chân lên mặt bục
      this.tweens.add({
        targets: sp,
        alpha: 1,
        y: { from: targetSpriteY + 80, to: targetSpriteY },
        duration: 580,
        ease: "Back.Out",
        onComplete: onDone,
      });
    };

    // Nạp toàn bộ 18 frame Idle của nhân vật nếu chưa có trong cache
    let needLoad = false;
    for (let i = 0; i < 18; i++) {
      const num = String(i).padStart(3, "0");
      const fk = `${charName}_${skin}_idle_${num}`;
      const path = `./assets/characters/${charName}/${charName}_${skin}/PNG/PNG Sequences/Idle/0_${charName}_Idle_${num}.png`;
      if (!this.textures.exists(fk)) {
        this.load.image(fk, path);
        needLoad = true;
      }
    }

    if (needLoad) {
      this.load.once("complete", spawnSprite);
      this.load.start();
    } else {
      spawnSprite();
    }
  }

  // ══════════════════════════════════════════════════════════
  //  Hiệu ứng pháo hoa nhỏ khi từng nhân vật xuất hiện
  // ══════════════════════════════════════════════════════════
  _smallFirework(cx, cy) {
    const colors = [0xffd700, 0xff4488, 0x44ffcc, 0xff8800, 0xffffff, 0x88aaff];
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2;
      const speed = Phaser.Math.Between(70, 160);
      const col = Phaser.Utils.Array.GetRandom(colors);
      const p = this.add.circle(cx, cy, Phaser.Math.Between(4, 8), col).setDepth(50);
      this.tweens.add({
        targets: p,
        x: cx + Math.cos(angle) * speed,
        y: cy + Math.sin(angle) * speed,
        alpha: 0,
        scaleX: 0.1,
        scaleY: 0.1,
        duration: Phaser.Math.Between(500, 900),
        ease: "Power2.Out",
        onComplete: () => p.destroy(),
      });
    }
  }

  // ══════════════════════════════════════════════════════════
  //  Hiệu ứng pháo hoa lớn ăn mừng sau khi đủ cả 3 người
  // ══════════════════════════════════════════════════════════
  _fireworksBurst(width, height, seq = this._tabSeq) {
    if (seq !== this._tabSeq || !this.scene.isActive("RatingScene")) return;

    const pts = [
      { x: width * 0.18, y: height * 0.48 },
      { x: width * 0.5, y: height * 0.32 },
      { x: width * 0.82, y: height * 0.48 },
      { x: width * 0.34, y: height * 0.4 },
      { x: width * 0.66, y: height * 0.42 },
    ];
    const cols = [
      0xffd700, 0xff3399, 0x33ffcc, 0xff6600, 0xffffff, 0x66aaff, 0xaaff44, 0xff88ff,
    ];

    pts.forEach((pt, li) => {
      this.time.delayedCall(li * 200, () => {
        if (!this.scene.isActive("RatingScene")) return;
        for (let i = 0; i < 36; i++) {
          const angle = (i / 36) * Math.PI * 2;
          const speed = Phaser.Math.Between(90, 220);
          const col = Phaser.Utils.Array.GetRandom(cols);
          const p = this.add
            .circle(pt.x, pt.y, Phaser.Math.Between(4, 9), col)
            .setDepth(60);
          this.tweens.add({
            targets: p,
            x: pt.x + Math.cos(angle) * speed,
            y: pt.y + Math.sin(angle) * speed + Phaser.Math.Between(15, 50),
            alpha: 0,
            scaleX: 0.1,
            scaleY: 0.1,
            duration: Phaser.Math.Between(600, 1100),
            ease: "Power2.Out",
            onComplete: () => p.destroy(),
          });
        }

        // Tinh tú lấp lánh (Sparkle stars)
        for (let j = 0; j < 10; j++) {
          this.time.delayedCall(j * 40, () => {
            if (!this.scene.isActive("RatingScene")) return;
            const sx = pt.x + Phaser.Math.Between(-25, 25);
            const sy = pt.y + Phaser.Math.Between(-25, 25);
            const s = this.add
              .star(sx, sy, 5, 2, 7, Phaser.Utils.Array.GetRandom(cols))
              .setDepth(60)
              .setAlpha(0.9);
            this.tweens.add({
              targets: s,
              y: sy + Phaser.Math.Between(30, 80),
              alpha: 0,
              angle: 180,
              duration: Phaser.Math.Between(400, 700),
              ease: "Power1.Out",
              onComplete: () => s.destroy(),
            });
          });
        }
      });
    });

    // Lặp lại pháo hoa tuần hoàn
    this._trackTimer(this.time.delayedCall(2800, () => this._fireworksBurst(width, height, seq)));
  }
}
