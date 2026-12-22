import { setupClickSound, playOutSound, playTabSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { SERVER_URL } from "../config.js";
import { getPlayerData } from "../server/utils/playerData.js";
import EcoinManager from "../server/utils/ecoinManager.js";
import { openRankingTop20Modal, openPlayerProfileModal, openRankRewardsModal, openSeasonProgressModal } from "../utils/rankingModal.js";
import { createSeasonCountdown } from "../utils/seasonCountdown.js";
import { seasonImageUrl } from "../shared/rankSeasonCosmetics.js";
import { isRankingGuardian } from "../utils/rankingVisuals.js";
import { SEASON_RANKS, seasonRankIcon, seasonRankProgress } from "../shared/seasonRanks.js";
import { GAME_ICONS_PATH, registerPhaserGameIconFrames } from "../utils/gameIcons.js";
import { preloadVipBadgeSheet } from "../utils/vipBadge.js";
import { preloadWingAnimation } from "../utils/wingAnimation.js";
import { addRankingSpotlights, preloadRankingGuardians, RatingPodiumVfxMethods } from "./rating/RatingPodiumVfx.js";

const LEADERBOARD_TABS = [
  {
    key: "season",
    label: "CAO THỦ",
    title: "CAO THỦ MÙA GIẢI",
    tintColor: 0xffc83d,
    tintAlpha: 0.08,
    icon: "trophy",
    jelly: "gold",
    stroke: "#591600",
    accent: "#ffd56b",
    bannerHex: "#f5a623",
  },
  {
    key: "wealth",
    label: "ĐẠI GIA",
    title: "ĐẠI GIA TỶ PHÚ",
    tintColor: 0x22c55e,
    tintAlpha: 0.08,
    icon: "ecoin",
    jelly: "green",
    stroke: "#083d02",
    accent: "#9df78b",
    bannerHex: "#22c55e",
  },
  {
    key: "scholar",
    label: "TRẠNG NGUYÊN",
    title: "TRẠNG NGUYÊN TRÍ TUỆ",
    tintColor: 0xa855f7,
    tintAlpha: 0.11,
    icon: "book",
    jelly: "purple",
    stroke: "#2c0059",
    accent: "#e2b8ff",
    bannerHex: "#a855f7",
  },
  {
    key: "streak",
    label: "CHUỖI THẮNG",
    title: "CHUỖI THẮNG BẤT BẠI",
    tintColor: 0xef4444,
    tintAlpha: 0.11,
    icon: "lightning",
    jelly: "red",
    stroke: "#470303",
    accent: "#ffb199",
    bannerHex: "#ef4444",
  },
];

const RATING_ICONS = "rating_game_icons";
const HUD_FONT = "Signika, Arial, sans-serif";

function hexToRgbTuple(hex) {
  const clean = String(hex || "#38bdf8").replace("#", "");
  const n = parseInt(clean.length === 3
    ? clean.split("").map(c => c + c).join("")
    : clean, 16);
  if (!Number.isFinite(n)) return [56, 189, 248];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function hudText(scene, x, y, text, size, color, opts = {}) {
  return scene.add.text(x, y, text, {
    fontFamily: HUD_FONT,
    fontSize: `${size}px`,
    fontStyle: "bold",
    color,
    resolution: 2,
    ...opts,
  }).setOrigin(0.5);
}

const RATING_JELLY_PALETTES = {
  gold:   { top: "#fff366", mid: "#ff9900", bot: "#de4500", lip: "#852200", glowBot: "#ffd95c", border: "#731e00" },
  amber:  { top: "#ffedb3", mid: "#d98e24", bot: "#964f06", lip: "#572a02", glowBot: "#ffd97d", border: "#4d2402" },
  green:  { top: "#b6ff4d", mid: "#28c90a", bot: "#0c8f04", lip: "#085c02", glowBot: "#8eff66", border: "#0a4f03" },
  purple: { top: "#f8a8ff", mid: "#aa22f5", bot: "#6d00cc", lip: "#410080", glowBot: "#ec99ff", border: "#390070" },
  red:    { top: "#ff9e96", mid: "#f0382e", bot: "#b81010", lip: "#6e0606", glowBot: "#ff8c82", border: "#5c0404" },
  slate:  { top: "#dce5f0", mid: "#8b9cb0", bot: "#59687a", lip: "#374250", glowBot: "#c7d4e3", border: "#2c3642" },
};

function createProtrudingButtonIcon(scene, icon, x, y, size) {
  const isEcoin = icon === "ecoin" && scene.textures.exists("coin");
  const hasSprite = !isEcoin && scene.textures.exists(RATING_ICONS) && scene.textures.get(RATING_ICONS).has(icon);
  if (!isEcoin && !hasSprite) return null;

  const texKey = isEcoin ? "coin" : RATING_ICONS;
  const frame = isEcoin ? undefined : icon;

  // Bóng đổ đúng dáng icon tạo chiều sâu nổi bật đè lên viền nút
  const shadow = scene.add.image(x + 2.5, y + 4.5, texKey, frame)
    .setTintFill(0x071020)
    .setAlpha(0.46);
  const img = scene.add.image(x, y, texKey, frame);

  const baseScale = size / Math.max(1, img.width, img.height);
  shadow.setScale(baseScale * 1.04);
  img.setScale(baseScale);

  const baseAngle = -7;
  shadow.setAngle(baseAngle);
  img.setAngle(baseAngle);

  const setVisual = ({ active = false, hover = false } = {}) => {
    const mult = hover ? 1.12 : active ? 1.06 : 0.96;
    const ang = hover ? -2 : active ? -5 : -8;
    const liftY = hover ? y - 2 : active ? y - 1 : y;
    img.setScale(baseScale * mult).setAngle(ang).setY(liftY).setAlpha(active || hover ? 1 : 0.94);
    shadow.setScale(baseScale * mult * 1.04).setAngle(ang).setPosition(x + 2.5, liftY + 4.5).setAlpha(active || hover ? 0.5 : 0.38);
  };

  return { shadow, img, setVisual };
}

/**
 * Vẽ thân nút 3D (Jelly nổi bật hoặc Glass tối lịch lãm) có vầng sáng hậu cảnh bên trái
 * làm bệ phóng cho icon 3D phóng to đính nổi vượt viền nút.
 */
function ratingDepthButtonTexture(scene, {
  width = 132,
  height = 34,
  radius = 10,
  mode = "jelly",
  palette = "gold",
  accent = "#ffd56b",
  hovered = false,
} = {}) {
  const w = Math.ceil(width);
  const h = Math.ceil(height);
  const cleanAccent = String(accent || "#ffd56b").replace("#", "");
  const key = `rating_depth_btn_v2_${mode}_${palette}_${w}x${h}_r${radius}_${cleanAccent}_${hovered ? "h" : "n"}`;
  const pad = 4;
  const depth3d = mode === "jelly" ? 1.8 : 0;
  const cw = w + pad * 2;
  const ch = Math.ceil(h + depth3d) + pad * 2;

  if (!scene.textures.exists(key)) {
    const canvas = scene.textures.createCanvas(key, cw * 2, ch * 2);
    const ctx = canvas.getContext();
    ctx.scale(2, 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const x = pad, y = pad;

    if (mode === "jelly") {
      const pal = RATING_JELLY_PALETTES[palette] || RATING_JELLY_PALETTES.gold;

      // 1) Đổ bóng + đế 3D phía dưới nút
      ctx.save();
      ctx.shadowColor = "rgba(25, 10, 0, 0.36)";
      ctx.shadowBlur = hovered ? 6 : 4.5;
      ctx.shadowOffsetY = 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y + depth3d, w, h, radius);
      ctx.fillStyle = pal.lip;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.roundRect(x, y + depth3d, w, h, radius);
      ctx.fillStyle = pal.lip;
      ctx.fill();

      // 2) Thân Jelly bo góc
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.clip();

      const bodyG = ctx.createLinearGradient(0, y, 0, y + h);
      bodyG.addColorStop(0.0, pal.top);
      bodyG.addColorStop(0.46, pal.mid);
      bodyG.addColorStop(0.88, pal.bot);
      bodyG.addColorStop(1.0, pal.glowBot);
      ctx.fillStyle = bodyG;
      ctx.fillRect(x, y, w, h);

      // Vầng sáng hậu cảnh bên trái nơi icon 3D đính nổi
      const halo = ctx.createRadialGradient(x + 14, y + h * 0.5, 2, x + 14, y + h * 0.5, h * 0.95);
      halo.addColorStop(0, "rgba(255, 255, 255, 0.44)");
      halo.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(x, y, w, h);

      // Vòm bóng kính sắc nét nửa trên
      const glossG = ctx.createLinearGradient(0, y + 1, 0, y + h * 0.54);
      glossG.addColorStop(0, hovered ? "rgba(255,255,255,0.74)" : "rgba(255,255,255,0.64)");
      glossG.addColorStop(0.55, "rgba(255,255,255,0.16)");
      glossG.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 1.5, w - 4, h * 0.46, Math.max(3, radius - 2));
      ctx.fillStyle = glossG;
      ctx.fill();

      // Điểm sáng bầu dục ở vai trên phải
      ctx.save();
      ctx.translate(x + w - 11, y + 6);
      ctx.rotate(0.45);
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.6, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Viền sáng bên trong
      ctx.strokeStyle = "rgba(255,255,255,0.48)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
      ctx.stroke();

      if (hovered) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.11)";
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();

      // Viền ngoài sắc nét
      ctx.beginPath();
      ctx.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, radius);
      ctx.lineWidth = 1;
      ctx.strokeStyle = pal.border;
      ctx.stroke();
    } else {
      // Thân kính tối cho tab chưa chọn
      ctx.save();
      ctx.shadowColor = "rgba(4, 12, 26, 0.48)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = hovered ? "rgba(25, 48, 82, 0.92)" : "rgba(14, 30, 56, 0.86)";
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.clip();

      const fill = ctx.createLinearGradient(0, y, 0, y + h);
      fill.addColorStop(0, hovered ? "rgba(48, 80, 126, 0.92)" : "rgba(30, 54, 88, 0.88)");
      fill.addColorStop(0.55, hovered ? "rgba(24, 46, 78, 0.94)" : "rgba(16, 33, 60, 0.90)");
      fill.addColorStop(1, hovered ? "rgba(15, 31, 56, 0.96)" : "rgba(9, 20, 40, 0.94)");
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);

      // Hào quang màu bảng ở mép trái nơi icon nổi đính lên
      const rgb = hexToRgbTuple(accent);
      const aura = ctx.createRadialGradient(x + 14, y + h * 0.5, 2, x + 14, y + h * 0.5, h * 1.15);
      aura.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${hovered ? 0.46 : 0.30})`);
      aura.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
      ctx.fillStyle = aura;
      ctx.fillRect(x, y, w, h);

      // Vòm bóng kính nửa trên
      const gloss = ctx.createLinearGradient(0, y, 0, y + h * 0.48);
      gloss.addColorStop(0, hovered ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.18)");
      gloss.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gloss;
      ctx.fillRect(x + 2, y + 1, w - 4, h * 0.44);
      ctx.restore();

      ctx.beginPath();
      ctx.roundRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2, radius);
      ctx.strokeStyle = hovered ? `${accent}eb` : `${accent}88`;
      ctx.lineWidth = hovered ? 1.4 : 1.1;
      ctx.stroke();
    }

    canvas.refresh();
  }
  return { key, w: cw, h: ch };
}

/**
 * Banner mức rank góc dưới trái:
 * Nền gradient đậm theo màu mức rank bên trái, mờ dần trong suốt mượt sang phải,
 * kèm quầng hào quang phía sau biểu tượng rank phóng to.
 */
function buildRankFadeBannerTexture(scene, width, height, colorHex, hovered = false) {
  const w = Math.ceil(width);
  const h = Math.ceil(height);
  const cleanHex = String(colorHex || "#94a3b8").replace("#", "");
  const key = `rating_fade_banner_v1_${w}x${h}_${cleanHex}_${hovered ? "h" : "n"}`;
  if (scene.textures.exists(key)) return key;

  const rgb = hexToRgbTuple(colorHex);
  const deep = mixRgb(rgb, [10, 20, 38], 0.72);
  const mid  = mixRgb(rgb, [18, 34, 60], 0.42);
  const glow = mixRgb(rgb, [255, 255, 255], 0.46);

  const canvas = scene.textures.createCanvas(key, w * 2, h * 2);
  const ctx = canvas.getContext();
  ctx.scale(2, 2);

  const r = 14;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(r, 1);
  ctx.lineTo(w, 1);
  ctx.lineTo(w, h - 1);
  ctx.lineTo(r, h - 1);
  ctx.quadraticCurveTo(1, h - 1, 1, h - 1 - r);
  ctx.lineTo(1, 1 + r);
  ctx.quadraticCurveTo(1, 1, r, 1);
  ctx.closePath();
  ctx.clip();

  // 1) Nền màu chuyển sắc từ trái sang phải mờ dần trong suốt
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.00, `rgba(${deep[0]}, ${deep[1]}, ${deep[2]}, ${hovered ? 0.96 : 0.92})`);
  bg.addColorStop(0.24, `rgba(${mid[0]}, ${mid[1]}, ${mid[2]}, ${hovered ? 0.88 : 0.80})`);
  bg.addColorStop(0.56, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${hovered ? 0.42 : 0.34})`);
  bg.addColorStop(0.84, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${hovered ? 0.12 : 0.08})`);
  bg.addColorStop(1.00, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 2) Quầng hào quang phát sáng sau icon rank phóng to bên trái
  const aura = ctx.createRadialGradient(34, h / 2, 4, 34, h / 2, 76);
  aura.addColorStop(0.00, `rgba(${glow[0]}, ${glow[1]}, ${glow[2]}, ${hovered ? 0.56 : 0.44})`);
  aura.addColorStop(0.42, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${hovered ? 0.30 : 0.22})`);
  aura.addColorStop(1.00, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, 140, h);

  // 3) Vệt bóng sáng cong nhẹ ở nửa trên phía trái, cũng mờ dần sang phải
  const gloss = ctx.createLinearGradient(0, 0, w * 0.72, 0);
  gloss.addColorStop(0.0, "rgba(255, 255, 255, 0.22)");
  gloss.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
  gloss.addColorStop(1.0, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = gloss;
  ctx.fillRect(2, 2, w * 0.72, h * 0.44);

  // 4) Dải sáng dọc sắc nét sát mép trái cùng màu rank
  const leftBar = ctx.createLinearGradient(0, 4, 0, h - 4);
  leftBar.addColorStop(0.0, `rgba(${glow[0]}, ${glow[1]}, ${glow[2]}, 0.95)`);
  leftBar.addColorStop(0.5, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 1)`);
  leftBar.addColorStop(1.0, `rgba(${deep[0]}, ${deep[1]}, ${deep[2]}, 0.9)`);
  ctx.fillStyle = leftBar;
  ctx.fillRect(1, 3, 3.5, h - 6);
  ctx.restore();

  // 5) Viền sáng trên & dưới đồng màu rank, mờ dần sang phải
  const rimGrad = ctx.createLinearGradient(0, 0, w * 0.88, 0);
  rimGrad.addColorStop(0.00, `rgba(${glow[0]}, ${glow[1]}, ${glow[2]}, ${hovered ? 0.95 : 0.82})`);
  rimGrad.addColorStop(0.45, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${hovered ? 0.65 : 0.50})`);
  rimGrad.addColorStop(0.85, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.12)`);
  rimGrad.addColorStop(1.00, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);

  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.88, 1.2);
  ctx.lineTo(r, 1.2);
  ctx.quadraticCurveTo(1.2, 1.2, 1.2, r);
  ctx.lineTo(1.2, h - r);
  ctx.quadraticCurveTo(1.2, h - 1.2, r, h - 1.2);
  ctx.lineTo(w * 0.88, h - 1.2);
  ctx.stroke();

  canvas.refresh();
  return key;
}

function buildRankCrestGlowTex(scene, colorHex) {
  const cleanHex = String(colorHex || "#94a3b8").replace("#", "");
  const key = `rating_crest_glow_v1_${cleanHex}`;
  if (scene.textures.exists(key)) return key;
  const rgb = hexToRgbTuple(colorHex);
  const glow = mixRgb(rgb, [255, 255, 255], 0.45);
  const S = 96;
  const canvas = scene.textures.createCanvas(key, S * 2, S * 2);
  const ctx = canvas.getContext();
  ctx.scale(2, 2);
  const c = S / 2;
  const rg = ctx.createRadialGradient(c, c, 4, c, c, c);
  rg.addColorStop(0.0, `rgba(255, 255, 255, 0.72)`);
  rg.addColorStop(0.32, `rgba(${glow[0]}, ${glow[1]}, ${glow[2]}, 0.48)`);
  rg.addColorStop(0.68, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.16)`);
  rg.addColorStop(1.0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  canvas.refresh();
  return key;
}

export default class RatingScene extends Phaser.Scene {
  constructor() {
    super("RatingScene");
  }

  preload() {
    preloadWingAnimation(this);
    preloadRankingGuardians(this);
    for (const tier of SEASON_RANKS) {
      if (!this.textures.exists(`season-tier-${tier.id}`)) this.load.image(`season-tier-${tier.id}`, seasonRankIcon(tier.id));
    }
    this.load.image("rating-bg", "assets/scenes/bg_rating_default.png");
    this.load.image("out", "assets/ui/shared/return.png");
    this.load.image("coin", "assets/ui/shared/coin.png");
    if (!this.textures.exists(RATING_ICONS)) this.load.image(RATING_ICONS, GAME_ICONS_PATH);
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
    registerPhaserGameIconFrames(this, RATING_ICONS);

    this._playerData = getPlayerData(this);
    this._myUserId = this._playerData?.user?.id || null;
    this._tabMeta = LEADERBOARD_TABS[0];
    this._activeTab = this._tabMeta.key;
    this._tabSeq = 0;
    this._currentSeason = null;
    this._stageObjects = [];
    this._stageTimers = [];
    this._currentRanking = [];
    this._currentMe = null;
    this.events.once("shutdown", () => {
      this._tabSeq++;
      this._clearStage();
    });

    // ── Nền bục đá (hỗ trợ nền tùy biến từ Admin Studio) ──
    const rVer = this._ratingSceneConfig?.version || 0;
    const customBgKey = this._ratingSceneConfig?.is_custom ? `rating-bg-custom-${rVer}` : null;
    const bgKey = (customBgKey && this.textures.exists(customBgKey)) ? customBgKey : "rating-bg";
    const bg = this.add.image(width / 2, height / 2, bgKey);
    bg.setScale(Math.max(width / bg.width, height / bg.height));
    addRankingSpotlights(this, width, height);

    // Lớp phủ ánh sáng khí quyển đổi màu mượt theo từng Bảng Xếp Hạng
    this._themeOverlay = this.add
      .rectangle(width / 2, height / 2, width, height, 0xffc83d, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(2);

    // ── Nút Quay lại ──
    const backBtn = this.add
      .image(43, 42, "out")
      .setScale(0.85)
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

    // ── Tiêu đề động theo BXH (đồng bộ phong cách ĐẤU TRƯỜNG / CỬA HÀNG / THẺ BÀI) ──
    this._titleText = this.add
      .text(84, 42, "CAO THỦ MÙA GIẢI", {
        fontFamily: HUD_FONT,
        fontSize: "28px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#003388",
        strokeThickness: 6,
        shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
      })
      .setOrigin(0, 0.5)
      .setPadding(8, 6, 8, 6)
      .setDepth(200);

    // ── Thanh chuyển bảng xếp hạng ──
    this._buildTabBar(width);
    createSeasonCountdown(this, {
      x: 92, y: 64, iconSheet: RATING_ICONS, depth: 201,
      onSeasonChange: season => {
        if (this._activeTab === "season" && this._currentSeason && this._currentSeason.id !== season.id) {
          void this._switchTab("season");
        }
      },
    });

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
    this.tweens.killTweensOf(this._stageObjects);
    this._stageObjects.forEach(o => { try { o?.destroy(); } catch {} });
    this._stageObjects = [];
  }

  _buildTabBar(width) {
    const totalW = Math.min(574, width - 394);
    const gap = 14;
    const tabW = Math.floor((totalW - gap * (LEADERBOARD_TABS.length - 1)) / LEADERBOARD_TABS.length);
    const tabH = 34;
    const left = width - (tabW * LEADERBOARD_TABS.length + gap * (LEADERBOARD_TABS.length - 1)) - 22;
    const tabY = 42;

    this._tabButtons = LEADERBOARD_TABS.map((t, idx) => {
      const tx = Math.round(left + tabW / 2 + idx * (tabW + gap));
      const container = this.add.container(tx, tabY).setDepth(210);

      const restGlass   = ratingDepthButtonTexture(this, { width: tabW, height: tabH, radius: 10, mode: "glass", accent: t.accent, hovered: false });
      const hoverGlass  = ratingDepthButtonTexture(this, { width: tabW, height: tabH, radius: 10, mode: "glass", accent: t.accent, hovered: true });
      const activeJelly = ratingDepthButtonTexture(this, { width: tabW, height: tabH, radius: 10, mode: "jelly", palette: t.jelly, hovered: false });
      const hoverJelly  = ratingDepthButtonTexture(this, { width: tabW, height: tabH, radius: 10, mode: "jelly", palette: t.jelly, hovered: true });
      const card = this.add.image(0, 0, restGlass.key).setDisplaySize(restGlass.w, restGlass.h);

      // Icon 3D phóng to đính nổi vượt viền trên/dưới/trái của nút (không bị cắt)
      const iconPin = createProtrudingButtonIcon(this, t.icon, -tabW / 2 + 12, -2, 42);

      const text = hudText(this, 14, -0.5, t.label, 13, "#fff8e6", {
        stroke: "#0b182e",
        strokeThickness: 2.8,
        shadow: { offsetX: 0, offsetY: 1.5, color: "rgba(0,0,0,0.45)", blur: 2, fill: true },
      });
      const maxLabelW = tabW - 38;
      if (text.width > maxLabelW) text.setScale(maxLabelW / text.width);

      const drawTab = (active, hover = false) => {
        iconPin?.setVisual({ active, hover });
        if (active) {
          const j = hover ? hoverJelly : activeJelly;
          card.setTexture(j.key).setDisplaySize(j.w, j.h).setAlpha(1);
          text.setColor("#ffffff");
          text.setStroke(t.stroke, 3);
          container.y = hover ? tabY - 1.5 : tabY - 0.5;
        } else {
          const g = hover ? hoverGlass : restGlass;
          card.setTexture(g.key).setDisplaySize(g.w, g.h).setAlpha(hover ? 1 : 0.96);
          text.setColor(hover ? "#ffffff" : t.accent);
          text.setStroke("#09162b", 2.6);
          container.y = hover ? tabY - 1.5 : tabY;
        }
      };

      const zone = this.add.zone(0, 0, tabW + 8, tabH + 8).setInteractive({ cursor: "pointer" });
      zone.on("pointerover", () => drawTab(this._activeTab === t.key, true));
      zone.on("pointerout",  () => drawTab(this._activeTab === t.key, false));
      zone.on("pointerdown", () => {
        if (this._activeTab === t.key) return;
        container.setScale(0.96);
      });
      zone.on("pointerup", () => {
        container.setScale(1);
        if (this._activeTab === t.key) return;
        playTabSound(this);
        this._switchTab(t.key);
      });

      const children = iconPin ? [card, text, iconPin.shadow, iconPin.img, zone] : [card, text, zone];
      container.add(children);
      drawTab(false, false);
      return { key: t.key, drawTab };
    });
  }

  _buildBottomBar(width, height) {
    const y = height - 38;
    const x = 18;
    const bannerW = Math.min(448, width - 350);
    const bannerH = 56;
    const initial = this._tabMeta;

    this._rankBannerW = bannerW;
    this._rankBannerH = bannerH;
    this._rankBannerColor = initial.bannerHex;
    this._rankBannerHovered = false;

    // Banner gradient từ trái sang phải mờ dần theo màu mức rank
    this._rankBanner = this.add.image(
      x,
      y,
      buildRankFadeBannerTexture(this, bannerW, bannerH, initial.bannerHex, false)
    ).setOrigin(0, 0.5).setDisplaySize(bannerW, bannerH).setDepth(200);

    // Quầng hào quang nhịp thở sau icon rank phóng to
    const crestX = x + 36;
    this._rankCrestX = crestX;
    this._rankCrestY = y;
    this._rankCrestGlow = this.add.image(crestX, y, buildRankCrestGlowTex(this, initial.bannerHex))
      .setDisplaySize(86, 86)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.65)
      .setDepth(202);
    this.tweens.add({
      targets: this._rankCrestGlow,
      alpha: { from: 0.42, to: 0.85 },
      scaleX: { from: this._rankCrestGlow.scaleX * 0.92, to: this._rankCrestGlow.scaleX * 1.1 },
      scaleY: { from: this._rankCrestGlow.scaleY * 0.92, to: this._rankCrestGlow.scaleY * 1.1 },
      duration: 1650,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Icon mức rank phóng to nổi bật (60×60)
    this._seasonTierIcon = this.add.image(crestX, y, "season-tier-tapsu")
      .setDisplaySize(60, 60).setDepth(205).setVisible(false);

    // Icon lớn cho 3 tab không phải mùa giải (Đại Gia / Trạng Nguyên / Chuỗi Thắng)
    this._tabCrestIcon = this.add.image(crestX, y, "coin")
      .setDisplaySize(38, 38).setDepth(205).setVisible(false);

    const textStartX = x + 76;
    this._seasonRankTextX = textStartX;
    this._rankDetailsWidth = bannerW - 92;

    // Hàng 1: Tên mức rank + EXP sắc nét + huy hiệu hạng gọn bên cạnh
    this._myRankText = hudText(this, textStartX, y - 11, "", 15.5, "#ffffff", {
      stroke: "#091529",
      strokeThickness: 3.2,
      shadow: { offsetX: 0, offsetY: 1.5, color: "rgba(0,0,0,0.6)", blur: 3, fill: true },
    }).setOrigin(0, 0.5).setDepth(206);

    this._myRankBadgeBg = this.add.graphics().setDepth(205);
    this._myRankNumber = hudText(this, textStartX, y - 11, "", 11, "#fff6d6", {
      stroke: "#091529",
      strokeThickness: 2.2,
    }).setOrigin(0.5, 0.5).setDepth(206);

    // Hàng 2: Thanh tiến độ EXP mini + gợi ý lên bậc tiếp theo
    this._myRankProgG = this.add.graphics().setDepth(205);
    this._myRankHint = hudText(this, textStartX, y + 12, "", 12, "#fff1c7", {
      stroke: "#091529",
      strokeThickness: 2.5,
      shadow: { offsetX: 0, offsetY: 1, color: "rgba(0,0,0,0.55)", blur: 2, fill: true },
    }).setOrigin(0, 0.5).setDepth(206);

    this._seasonRankZone = this.add.zone(x + bannerW / 2, y, bannerW, bannerH).setDepth(209);
    this._seasonRankZone.on("pointerover", () => {
      this._rankBannerHovered = true;
      this._rankBanner.setTexture(buildRankFadeBannerTexture(this, this._rankBannerW, this._rankBannerH, this._rankBannerColor, true));
      if (this._seasonTierIcon.visible) this._seasonTierIcon.setDisplaySize(64, 64);
    });
    this._seasonRankZone.on("pointerout", () => {
      this._rankBannerHovered = false;
      this._rankBanner.setTexture(buildRankFadeBannerTexture(this, this._rankBannerW, this._rankBannerH, this._rankBannerColor, false));
      if (this._seasonTierIcon.visible) this._seasonTierIcon.setDisplaySize(60, 60);
    });
    this._seasonRankZone.on("pointerup", () => {
      playTabSound(this);
      void openSeasonProgressModal({ scene: this, userId: this._myUserId });
    });

    // ── 2 Nút hành động góc dưới phải kiểu Jelly bo góc nhẹ + icon 3D đính nổi vượt viền nút ──
    const addAction = (cx, w, label, icon, styleForTab, onClick) => {
      const h = 38;
      const disTex = ratingDepthButtonTexture(this, { width: w, height: h, radius: 10, mode: "jelly", palette: "slate", hovered: false });

      const container = this.add.container(cx, y + 2).setDepth(206);
      const bgImg = this.add.image(0, 0, disTex.key).setDisplaySize(disTex.w, disTex.h);
      const iconPin = createProtrudingButtonIcon(this, icon, -w / 2 + 13, -3, 46);

      const text = hudText(this, 16, -0.5, label, 13.8, "#ffffff", {
        stroke: "#3d1a00",
        strokeThickness: 3,
        shadow: { offsetX: 0, offsetY: 1.5, color: "rgba(0,0,0,0.45)", blur: 2, fill: true },
      });
      const maxLabelW = w - 42;
      if (text.width > maxLabelW) text.setScale(maxLabelW / text.width);

      const zone = this.add.zone(0, 0, w + 8, h + 8);
      const children = iconPin ? [bgImg, text, iconPin.shadow, iconPin.img, zone] : [bgImg, text, zone];
      container.add(children);

      let enabled = true;
      const draw = (hover = false) => {
        const st = styleForTab();
        const tex = enabled
          ? ratingDepthButtonTexture(this, { width: w, height: h, radius: 10, mode: "jelly", palette: st.palette, hovered: hover })
          : disTex;
        bgImg.setTexture(tex.key).setDisplaySize(tex.w, tex.h);
        text.setStroke(enabled ? st.stroke : "#1f2730", 3);
        iconPin?.setVisual({ active: enabled, hover: enabled && hover });
        container.y = enabled && hover ? y + 0.5 : y + 2;
        container.setScale(enabled && hover ? 1.03 : 1);
      };

      zone.on("pointerover", () => { if (enabled) draw(true); });
      zone.on("pointerout",  () => { if (enabled) draw(false); });
      zone.on("pointerdown", () => {
        if (!enabled) return;
        this.tweens.add({
          targets: container,
          scaleX: 0.95,
          scaleY: 0.95,
          duration: 55,
          yoyo: true,
          onComplete: () => {
            if (container.active) container.setScale(1);
            onClick();
          },
        });
      });

      const setEnabled = value => {
        enabled = value;
        if (value) zone.setInteractive({ cursor: "pointer" });
        else zone.disableInteractive();
        container.setAlpha(value ? 1 : 0.72);
        draw(false);
      };
      setEnabled(true);
      return setEnabled;
    };

    const listW = 144, rewardW = 154;
    const listX = width - 22 - listW / 2;
    const rewardX = listX - listW / 2 - 18 - rewardW / 2;
    addAction(rewardX, rewardW, "QUÀ XẾP HẠNG", "gift", () => ({ palette: "amber", stroke: "#4a2100" }), () => {
      openRankRewardsModal({
        scene: this,
        onRewardClaimed: (newEcoin) => {
          try { EcoinManager.set(this, newEcoin); } catch {}
          this._refreshRewardBadge();
        },
      });
    });
    this._rewardDot = this.add.circle(rewardX + rewardW / 2 - 4, y - 15, 5.5, 0xef4444)
      .setStrokeStyle(2, 0xfffdf5)
      .setDepth(212)
      .setVisible(false);
    this._refreshRewardBadge();

    this._setTop20Enabled = addAction(
      listX,
      listW,
      "XEM TOP 20",
      "podium",
      () => ({ palette: this._tabMeta.jelly, stroke: this._tabMeta.stroke }),
      () => {
        openRankingTop20Modal({
          scene: this,
          tab: this._activeTab,
          ranking: this._currentRanking,
          me: this._currentMe,
          season: this._currentSeason,
          recentWinners: this._recentSeasonWinners,
          myUserId: this._myUserId,
          onKudosUpdated: (uid, count) => {
            const item = this._currentRanking.find(x => Number(x.user_id) === Number(uid));
            if (item) item.kudos_count = count;
          },
        });
      }
    );
  }

  _updatePersonalRank(me, loading = false) {
    const progress = this._activeTab === "season" && me ? me.season_progress || seasonRankProgress(me.exp) : null;
    const tierColor = progress?.tier?.color || this._tabMeta.bannerHex || "#94a3b8";
    const tierColorNum = parseInt(tierColor.replace("#", ""), 16) || 0x94a3b8;

    // Cập nhật banner gradient trái -> phải & quầng hào quang đúng màu bậc rank
    this._rankBannerColor = tierColor;
    this._rankBanner.setTexture(
      buildRankFadeBannerTexture(this, this._rankBannerW, this._rankBannerH, tierColor, this._rankBannerHovered)
    );
    this._rankCrestGlow.setTexture(buildRankCrestGlowTex(this, tierColor));

    if (progress && seasonRankIcon(progress.tier.id)) {
      this._seasonTierIcon.setTexture(`season-tier-${progress.tier.id}`)
        .setDisplaySize(this._rankBannerHovered ? 64 : 60, this._rankBannerHovered ? 64 : 60)
        .setVisible(true);
      this._tabCrestIcon.setVisible(false);
      this._seasonRankZone.setInteractive({ cursor: "pointer" });
    } else {
      this._seasonTierIcon.setVisible(false);
      this._seasonRankZone.disableInteractive();
      const tabIcon = this._tabMeta.icon;
      if (tabIcon === "ecoin" && this.textures.exists("coin")) {
        this._tabCrestIcon.setTexture("coin").setDisplaySize(38, 38).setVisible(true);
      } else if (this.textures.exists(RATING_ICONS) && this.textures.get(RATING_ICONS).has(tabIcon)) {
        this._tabCrestIcon.setTexture(RATING_ICONS, tabIcon);
        const s = 40 / Math.max(1, this._tabCrestIcon.width, this._tabCrestIcon.height);
        this._tabCrestIcon.setScale(s).setVisible(true);
      } else {
        this._tabCrestIcon.setVisible(false);
      }
    }

    const summary = progress
      ? `${progress.tier.name.toUpperCase()} · ${Number(progress.exp).toLocaleString("vi-VN")} EXP`
      : [me?.title_badge, me?.primary_label].filter(Boolean).join("  ·  ");
    this._myRankText.setText(loading ? "Đang tải thứ hạng…" : summary || "Chưa có thứ hạng cá nhân");
    this._myRankText.setScale(1);

    // Huy hiệu hạng gọn đặt ngay sau tên mức rank
    this._myRankBadgeBg.clear();
    const rankStr = loading ? "" : (me?.rank ? `HẠNG #${me.rank}` : "CHƯA XẾP HẠNG");
    if (rankStr) {
      this._myRankNumber.setText(rankStr).setColor("#fff8e0").setVisible(true);
      const pillW = Math.ceil(this._myRankNumber.width + 14);
      const pillH = 19;
      const maxTitleW = Math.max(110, this._rankDetailsWidth - pillW - 14);
      if (this._myRankText.width > maxTitleW) {
        this._myRankText.setScale(maxTitleW / this._myRankText.width);
      }
      const pillX = Math.round(this._seasonRankTextX + this._myRankText.displayWidth + 10);
      const pillY = Math.round(this._myRankText.y - pillH / 2);
      this._myRankBadgeBg.fillStyle(0x09162b, 0.72).fillRoundedRect(pillX, pillY, pillW, pillH, 9);
      this._myRankBadgeBg.lineStyle(1.2, tierColorNum, 0.92).strokeRoundedRect(pillX, pillY, pillW, pillH, 9);
      this._myRankNumber.setPosition(Math.round(pillX + pillW / 2), this._myRankText.y);
    } else {
      this._myRankNumber.setVisible(false);
    }

    // Hàng 2: Thanh tiến độ EXP đồng màu rank + chữ gợi ý mốc tiếp theo
    this._myRankProgG.clear();
    const hint = progress?.next
      ? `Còn ${Number(progress.remaining).toLocaleString("vi-VN")} EXP lên ${progress.next.name} ›`
      : progress ? "Đã đạt bậc cao nhất · Xem tiến độ ›" : me?.goal_hint || "";
    this._myRankHint.setText(loading ? "" : hint);
    this._myRankHint.setColor(progress ? "#fff2c6" : this._tabMeta.accent);
    this._myRankHint.setScale(1);

    let hintX = this._seasonRankTextX;
    if (progress && !loading) {
      const barW = 78;
      const barH = 6.5;
      const barX = this._seasonRankTextX;
      const barY = Math.round(this._myRankHint.y - barH / 2);
      this._myRankProgG.fillStyle(0x071326, 0.78).fillRoundedRect(barX, barY, barW, barH, barH / 2);
      this._myRankProgG.lineStyle(0.9, tierColorNum, 0.5).strokeRoundedRect(barX, barY, barW, barH, barH / 2);
      const pct = Math.max(0, Math.min(100, Number(progress.percent || 0)));
      const fillW = pct > 0 ? Math.max(8, Math.round((barW * pct) / 100)) : 5;
      this._myRankProgG.fillStyle(tierColorNum, 1).fillRoundedRect(barX, barY, fillW, barH, barH / 2);
      this._myRankProgG.fillStyle(0xffffff, 0.36).fillRoundedRect(barX + 1, barY + 0.8, Math.max(0, fillW - 2), 2, 1);
      hintX = barX + barW + 10;
    }

    this._myRankHint.setX(hintX);
    const maxHintW = Math.max(90, (this._seasonRankTextX + this._rankDetailsWidth) - hintX);
    if (this._myRankHint.width > maxHintW) {
      this._myRankHint.setScale(maxHintW / this._myRankHint.width, 1);
    }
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
    this._tabMeta = tabMeta;

    this._tabButtons.forEach(b => b.drawTab(b.key === tabMeta.key));
    this._titleText.setText(tabMeta.title);
    this._themeOverlay.setFillStyle(tabMeta.tintColor, tabMeta.tintAlpha);
    this._updatePersonalRank(null, true);
    this._setTop20Enabled(false);

    this._clearStage();
    const loading = createLoadingOverlay(this);

    let ranking = [];
    let me = null;
    let season = null;
    let recentWinners = [];
    try {
      const qs = new URLSearchParams({ type: tabMeta.key, limit: "20" });
      if (this._myUserId) qs.set("user_id", String(this._myUserId));
      const resp = await fetch(`${SERVER_URL}/ranking?${qs.toString()}`);
      const json = await resp.json();
      if (json.success) {
        ranking = json.ranking || [];
        me = json.me || null;
        season = json.season || null;
        recentWinners = json.recent_winners || [];
      }
    } catch (e) {
      console.error("RatingScene fetch /ranking error:", e);
    }

    loading.destroy();
    if (seq !== this._tabSeq || !this.scene.isActive("RatingScene")) return;

    this._currentRanking = ranking;
    this._currentMe = me;
    this._currentSeason = season;
    this._recentSeasonWinners = recentWinners;
    this._updatePersonalRank(me);
    this._setTop20Enabled(true);

    if (!ranking.length) {
      const noticeY = Math.round(height * 0.35);
      const noticeStr = season ? "Chưa có người xếp hạng mùa này" : "Chưa có dữ liệu xếp hạng";
      const noticeTxt = this._trackObj(
        this.add
          .text(width / 2, noticeY, noticeStr, {
            fontFamily: HUD_FONT,
            fontSize: "21px",
            fontStyle: "bold",
            color: "#fff8e8",
            stroke: "#0a2042",
            strokeThickness: 4,
            shadow: { offsetX: 0, offsetY: 2, color: "rgba(0,0,0,0.45)", blur: 4, fill: true },
            resolution: 2,
          })
          .setOrigin(0.5)
          .setDepth(20)
      );
      const pw = Math.ceil(noticeTxt.width + 44);
      const ph = 42;
      const pillG = this._trackObj(this.add.graphics().setDepth(19));
      pillG.fillStyle(0x0b1f3d, 0.66).fillRoundedRect(width / 2 - pw / 2, noticeY - ph / 2, pw, ph, ph / 2);
      pillG.lineStyle(1.4, 0x9bdcff, 0.55).strokeRoundedRect(width / 2 - pw / 2, noticeY - ph / 2, pw, ph, ph / 2);
      return;
    }

    let queued = false;
    season?.rewards?.forEach(reward => {
      const image = seasonImageUrl(reward?.icon_url);
      if (!image || isRankingGuardian(reward.id) || this.textures.exists(`season-podium-${reward.id}`)) return;
      this.load.image(`season-podium-${reward.id}`, image.slice(1));
      queued = true;
    });
    if (queued) {
      await new Promise(resolve => {
        this.load.once("complete", resolve);
        if (!this.load.isLoading()) this.load.start();
      });
    }
    if (seq === this._tabSeq && this.scene.isActive("RatingScene")) {
      this._buildPodium(ranking.slice(0, 3), width, height, seq);
    }
  }
}

Object.assign(
  RatingScene.prototype,
  RatingPodiumVfxMethods
);
