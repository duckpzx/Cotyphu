import { setupClickSound, playOutSound, playTabSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { SERVER_URL } from "../config.js";
import { getPlayerData } from "../server/utils/playerData.js";
import EcoinManager from "../server/utils/ecoinManager.js";
import { openRankingTop20Modal, openPlayerProfileModal, openRankRewardsModal } from "../utils/rankingModal.js";
import { createCandyPillButton, getCandyPillBgTexture } from "../utils/candyButton.js";
import { preloadVipBadgeSheet, VIP_SHEET_KEY } from "../utils/vipBadge.js";
import { VIP_TIER_MAP, normalizeVipTier } from "../shared/vipTiers.js";

const LEADERBOARD_TABS = [
  {
    key: "season",
    label: "CAO THỦ",
    title: "CAO THỦ MÙA GIẢI",
    tintColor: 0xffc83d,
    tintAlpha: 0.08,
    candyVariant: "orange",
    ambient: "season",
  },
  {
    key: "wealth",
    label: "ĐẠI GIA",
    title: "ĐẠI GIA TỶ PHÚ",
    tintColor: 0x22c55e,
    tintAlpha: 0.08,
    candyVariant: "green",
    ambient: "wealth",
  },
  {
    key: "scholar",
    label: "TRẠNG NGUYÊN",
    title: "TRẠNG NGUYÊN TRÍ TUỆ",
    tintColor: 0xa855f7,
    tintAlpha: 0.11,
    candyVariant: "blue",
    ambient: "scholar",
  },
  {
    key: "streak",
    label: "CHUỖI THẮNG",
    title: "CHUỖI THẮNG BẤT BẠI",
    tintColor: 0xef4444,
    tintAlpha: 0.11,
    candyVariant: "red",
    ambient: "streak",
  },
];

// ─────────────────────────────────────────────────────────────────
//  RatingScene — Canvas 1128×636
//  Podium bục 1, 2, 3 căn chuẩn tâm mặt đĩa bục từ ảnh bg_rating_default.png:
//    - Rank 2 (Trái): X = 272, podiumY = 412
//    - Rank 1 (Giữa): X = 564, podiumY = 385
//    - Rank 3 (Phải): X = 856, podiumY = 422
// ─────────────────────────────────────────────────────────────────
import { RatingPodiumVfxMethods } from "./rating/RatingPodiumVfx.js";

export default class RatingScene extends Phaser.Scene {
  constructor() {
    super("RatingScene");
  }

  preload() {
    this.load.image("rating-bg", "assets/scenes/bg_rating_default.png");
    this.load.image("out", "assets/ui/shared/return.png");
    this.load.image("coin", "assets/ui/shared/coin.png");
    this.load.image("icon_cup", "assets/ui/shared/cup.png");
    preloadVipBadgeSheet(this);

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
      const bgImg = this.add.image(0, 0, "__DEFAULT").setOrigin(0.5);
      const txt = this.add
        .text(0, 0, t.label, {
          fontFamily: "Signika",
          fontSize: "13.5px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#343b42",
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const drawPill = (active, hover = false) => {
        const variant = active ? t.candyVariant : "gray";
        const { key, displayW, displayH } = getCandyPillBgTexture(this, tabW, tabH, variant, hover);
        bgImg.setTexture(key).setDisplaySize(displayW, displayH).setAlpha(active ? 1 : (hover ? 0.96 : 0.84));
        txt.setColor(active ? "#ffffff" : (hover ? "#ffffff" : "#e2e8f0"));
      };

      const zone = this.add.zone(0, 0, tabW, tabH).setInteractive({ cursor: "pointer" });
      zone.on("pointerover", () => { if (this._activeTab !== t.key) drawPill(false, true); });
      zone.on("pointerout",  () => { if (this._activeTab !== t.key) drawPill(false, false); });
      zone.on("pointerup", () => {
        if (this._activeTab === t.key) return;
        playTabSound(this);
        this._switchTab(t.key);
      });

      container.add([bgImg, txt, zone]);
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

    // Nút Quà Mốc Rank (Candy Pill 3D xanh lá, có chấm đỏ khi có quà chưa nhận)
    const rewW = 156, rewH = 34;
    const rewX = width - 282;
    createCandyPillButton(this, {
      x: rewX,
      y: barY,
      w: rewW,
      h: rewH,
      label: "Quà Mốc Rank",
      variant: "green",
      fontSize: 13,
      depth: 205,
      zoneDepth: 210,
      onClick: () => {
        openRankRewardsModal({
          scene: this,
          onRewardClaimed: (newEcoin) => {
            try { EcoinManager.set(this, newEcoin); } catch {}
            this._refreshRewardBadge();
          },
        });
      },
    });
    this._rewardDot = this.add
      .circle(rewX + rewW / 2 - 4, barY - rewH / 2 + 4, 6, 0xff2b43, 1)
      .setStrokeStyle(1.8, 0xffffff, 1)
      .setDepth(212)
      .setVisible(false);
    this._refreshRewardBadge();

    // Nút mở BXH Top 20 đầy đủ (Candy Pill 3D vàng cam)
    const btnW = 152, btnH = 34;
    const btnX = width - 110;
    createCandyPillButton(this, {
      x: btnX,
      y: barY,
      w: btnW,
      h: btnH,
      label: "Xem Top 20",
      variant: "orange",
      fontSize: 13.5,
      depth: 205,
      zoneDepth: 210,
      onClick: () => {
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
      },
    });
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
        ? `Hạng #${me.rank} • ${me.title_badge} • ${me.primary_label}${me.goal_hint ? `  |  ${me.goal_hint}` : ""}`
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

  _startAmbientEffect(_mode, _width, _height) {
    // Không còn bắn pháo hoa hay thả đồng tiền rơi tràn màn hình
  }
}

Object.assign(
  RatingScene.prototype,
  RatingPodiumVfxMethods
);
