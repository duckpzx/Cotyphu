import { getPlayerData, setPlayerData, getActiveProfile } from "../server/utils/playerData.js";
import { preloadWingAnimation } from "../utils/wingAnimation.js";
import EcoinManager from "../server/utils/ecoinManager.js";
import ChatWidget from "./components/ChatWidget.js";
import FriendPanel from "./components/FriendPanel.js";
import { SERVER_URL } from "../config.js";
import { tarotLevelKey, tarotImagePath } from "../utils/tarotLevel.js";
import { setupClickSound, playTabSound, playOutSound, isMusicEnabled, getAudioTrackUrl, getAudioTrackVolume, isAudioTrackEnabled } from "../utils/clickSound.js";
import { openPayosTopUpFlow } from "../utils/payosModal.js";
import { openSupportModal } from "../utils/supportModal.js";
import { mountPlayerRewardMail } from "../utils/playerRewardMail.js";
import { renderAvatarBadge } from "../utils/avatarBadge.js";
import { createSettingsButton } from "../utils/settingsBar.js";
import { createCandyPillButton, getCandyButtonDataURL } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../utils/creamPanel.js";
import { drawRecessedInfoTray } from "../utils/charSkillCard.js";
import { getGlassCornerRibbonDataURL } from "../utils/glassRibbon.js";
import { renderProfileCardView } from "../utils/profileCardView.js";
import { getItemRarityTier } from "../utils/rarityCard.js";
import {
  preloadVipBadgeSheet,
  createPhaserVipBadge,
  fetchMyVipStatus,
  openVipModal,
} from "../utils/vipBadge.js";
import { getClaimableVipTiers, normalizeVipTier } from "../shared/vipTiers.js";
import { ANNOUNCEMENT_ICONS_PATH } from "../utils/gameIcons.js";

// ── Helper: tính trạng thái khí quyển 24h mượt mà (Bình minh → Sáng → Trưa → Hoàng hôn → Đêm) ──
function computeLobbyAtmosphere(hourFloat) {
  const h = ((hourFloat % 24) + 24) % 24;
  // 05:00 -> 07:30: Bình minh (đêm tan dần sang ngày + ánh nắng cam vàng dịu)
  if (h >= 5 && h < 7.5) {
    const t = (h - 5) / 2.5;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: +(0.85 * (1 - t)).toFixed(3), tintColor: 0xffaa55, tintAlpha: +(0.18 * bell).toFixed(3), addMode: false };
  }
  // 07:30 -> 10:30: Sáng sớm nắng nhẹ
  if (h >= 7.5 && h < 10.5) {
    const t = (h - 7.5) / 3.0;
    return { nightAlpha: 0, tintColor: 0xfff3cc, tintAlpha: +(0.08 * (1 - t * 0.5)).toFixed(3), addMode: true };
  }
  // 10:30 -> 15:30: Trưa nắng sáng rực rỡ
  if (h >= 10.5 && h < 15.5) {
    const t = (h - 10.5) / 5.0;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: 0, tintColor: 0xffffff, tintAlpha: +(0.03 + 0.06 * bell).toFixed(3), addMode: true };
  }
  // 15:30 -> 18:30: Hoàng hôn (ánh cam hồng ấm + bắt đầu chuyển dần sang nền đêm)
  if (h >= 15.5 && h < 18.5) {
    const t = (h - 15.5) / 3.0;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: +(0.55 * t).toFixed(3), tintColor: 0xff6b35, tintAlpha: +(0.24 * bell).toFixed(3), addMode: false };
  }
  // 18:30 -> 20:30: Chạng vạng (tối dần sang hoàn toàn ban đêm)
  if (h >= 18.5 && h < 20.5) {
    const t = (h - 18.5) / 2.0;
    return { nightAlpha: +(0.55 + 0.45 * t).toFixed(3), tintColor: 0x2b1e5a, tintAlpha: +(0.16 * (1 - t * 0.4)).toFixed(3), addMode: false };
  }
  // 20:30 -> 05:00: Ban đêm sâu lắng
  return { nightAlpha: 1, tintColor: 0x0a1936, tintAlpha: 0.1, addMode: false };
}

// src/scenes/LobbyScene.js
import { LobbyChatControllerMethods } from "./lobby/LobbyChatController.js";
import { LobbyProfileModalMethods } from "./lobby/LobbyProfileModal.js";

export default class LobbyScene extends Phaser.Scene {
  constructor() {
    super("LobbyScene");
  }

  preload() {
    preloadWingAnimation(this);
    // Load cả 2 nền mặc định, đồng thời kiểm tra cấu hình sảnh tùy biến từ Admin
    this.load.image("lobby-bg-light", "assets/ui/lobby/background_light.png");
    if (!this.textures.exists("world_announcement_badges")) {
      this.load.image("world_announcement_badges", ANNOUNCEMENT_ICONS_PATH);
    }
    preloadVipBadgeSheet(this);
    this.load.image("lobby-bg-dark",  "assets/ui/lobby/background_dark.png");

    this._lobbyConfig = null;
    if (this.cache.json.exists("lobby_config_live")) {
      this.cache.json.remove("lobby_config_live");
    }
    this.load.json("lobby_config_live", `/api/assets/lobby-config?t=${Date.now()}`);
    this.load.once("filecomplete-json-lobby_config_live", (_k, _t, payload) => {
      const cfg = payload?.lobby;
      if (cfg) {
        this._lobbyConfig = cfg;
        if (cfg.is_custom && cfg.day_url && cfg.night_url) {
          const ver = cfg.version || 0;
          const dk = `lobby-bg-custom-day-${ver}`;
          const nk = `lobby-bg-custom-night-${ver}`;
          if (!this.textures.exists(dk)) this.load.image(dk, `${cfg.day_url}?v=${ver}`);
          if (!this.textures.exists(nk)) this.load.image(nk, `${cfg.night_url}?v=${ver}`);
        }
      }
    });

    // icon top bar
    this.load.image("coin","assets/ui/shared/coin.png");
    this.load.image("add","assets/ui/shared/add.png");
    this.load.image("deposit_badge","assets/ui/shared/deposit.png");
    this.load.image("border","assets/ui/lobby/border.png");
    this.load.image("bag","assets/ui/lobby/backpack.png");
    this.load.image("shop","assets/ui/lobby/shop.png");
    this.load.image("tarot","assets/ui/lobby/tarot.png");
    this.load.image("friend","assets/ui/lobby/friend.png");
    this.load.image("chat_btn","assets/ui/lobby/chat.png");
    this.load.image("close_btn",  "assets/ui/shared/close.png");
    this.load.image("add_friend", "assets/ui/shared/friend.png");
    this.load.image("icon_search", "assets/ui/shared/icon_search.png");
    this.load.image("lobby_return", "assets/ui/shared/return.png");
    this.load.image("icon_setting", "assets/ui/shared/setting.png");
    this.load.image("icon_sound",   "assets/ui/shared/sound.png");
    this.load.image("icon_music",   "assets/ui/shared/music.png");
    this.load.image("icon_support", "assets/ui/shared/sp.png");

    // Nhạc sảnh
    if (!this.cache.audio.exists("lobby_bgm")) {
      this.load.audio("lobby_bgm", getAudioTrackUrl("lobby_bgm", "assets/audio/bgm/bgm_lobby.mp3"));
    }
  }

  create() {
    const { width, height } = this.scale;

    this.player = getPlayerData(this);
    EcoinManager.init(this);

    this.playerName = this.player?.user?.name || "Player";
    const activeProfile = getActiveProfile(this);

    this.playerSkin = activeProfile.skin_id;
    this.characterName = activeProfile.characterName;

    // ── Nhạc nền sảnh ────────────────────────────────────────────
    // Lấy reference hoặc play lại nếu đã bị dừng (ví dụ sau khi thoát trận)
    this._bgm = this.sound.get("lobby_bgm") || null;
    if (!this._bgm && this.cache.audio.exists("lobby_bgm") && isMusicEnabled() && isAudioTrackEnabled("lobby_bgm")) {
      this._bgm = this.sound.add("lobby_bgm", { loop: true, volume: getAudioTrackVolume("lobby_bgm", 0.56) });
    }
    if (this._bgm && !this._bgm.isPlaying && isMusicEnabled() && isAudioTrackEnabled("lobby_bgm")) {
      this._bgm.setVolume?.(getAudioTrackVolume("lobby_bgm", 0.56));
      this._bgm.play();
    } else if (this._bgm && this._bgm.isPlaying && (!isMusicEnabled() || !isAudioTrackEnabled("lobby_bgm"))) {
      this._bgm.stop();
    }
    setupClickSound(this);

    // Nút Cài Đặt (Âm thanh / Nhạc nền) góc trên phải đồng bộ với Phòng Chờ
    createSettingsButton(this, { x: width - 46, y: 46, size: 58, depth: 80 });

    // Nút Trung Tâm Hỗ Trợ (CSKH 3 Tầng: AI • Tự Chẩn Đoán • Ticket SLA) ngay dưới nút Cài Đặt
    const supportBtn = this.add
      .image(width - 46, 118, "icon_support")
      .setDisplaySize(72, 72)
      .setDepth(80)
      .setInteractive({ cursor: "pointer" });
    const supportDot = this.add
      .circle(width - 18, 92, 7, 0xff2b43, 1)
      .setStrokeStyle(2, 0xffffff, 1)
      .setDepth(81)
      .setVisible(false);

    supportBtn.on("pointerup", () => {
      supportDot.setVisible(false);
      const pd = getPlayerData(this);
      const token = pd?.token || this.player?.token || localStorage.getItem("token") || "";
      openSupportModal({
        scene: this,
        token,
        onEcoinSync: (latestEcoin) => {
          EcoinManager.set(this, latestEcoin);
          if (this.ecoinText) this.ecoinText.setText(Number(latestEcoin || 0).toLocaleString("vi-VN"));
        },
      });
    });
    this._supportBtn = supportBtn;
    this._supportUnreadDot = supportDot;
    mountPlayerRewardMail(this, this.player?.token);

    // ===== NỀN SẢNH CHUYỂN CẢNH KHÍ QUYỂN 24 GIỜ (DAY ↔ NIGHT CROSSFADE) =====
    const lCfg = this._lobbyConfig;
    const lVer = lCfg?.version || 0;
    const dayKey = (lCfg?.is_custom && this.textures.exists(`lobby-bg-custom-day-${lVer}`))
      ? `lobby-bg-custom-day-${lVer}`
      : "lobby-bg-light";
    const nightKey = (lCfg?.is_custom && this.textures.exists(`lobby-bg-custom-night-${lVer}`))
      ? `lobby-bg-custom-night-${lVer}`
      : "lobby-bg-dark";

    const bgDay = this.add.image(width / 2, height / 2, dayKey);
    bgDay.setScale(Math.max(width / bgDay.width, height / bgDay.height));

    const bgNight = this.add.image(width / 2, height / 2, nightKey);
    bgNight.setScale(Math.max(width / bgNight.width, height / bgNight.height));

    const atmosphereOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0);

    const applyAtmosphereNow = () => {
      const now = new Date();
      const hourFloat = lCfg?.time_mode === "fixed"
        ? Number(lCfg.fixed_hour ?? 12)
        : now.getHours() + now.getMinutes() / 60;
      const atm = computeLobbyAtmosphere(hourFloat);
      bgNight.setAlpha(atm.nightAlpha);
      atmosphereOverlay.setFillStyle(atm.tintColor, atm.tintAlpha);
      atmosphereOverlay.setBlendMode(atm.addMode ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    };
    applyAtmosphereNow();

    // Cập nhật ánh sáng mượt mỗi 30 giây nếu đang ở chế độ giờ thực
    this.time.addEvent({
      delay: 30000,
      loop: true,
      callback: applyAtmosphereNow,
    });

    // ===== LẤY TỌA ĐỘ & NỘI DUNG CHỮ 4 KHU VỰC TỪ CẤU HÌNH ADMIN (HOẶC MẶC ĐỊNH) =====
    const formatIslandLabel = (raw) => {
      const normalized = String(raw || "").trim().replace(/\\n/g, "\n").replace(/\s*\|\s*/g, "\n");
      if (!normalized || normalized.includes("\n")) return normalized;
      const words = normalized.split(/\s+/);
      // Nếu có từ 4 từ trở lên (vd: "ĐẤU TRƯỜNG TRÍ TUỆ") -> tự chia cân 2 dòng (2 từ trên / 2 từ dưới)
      if (words.length >= 4) {
        const mid = Math.ceil(words.length / 2);
        return `${words.slice(0, mid).join(" ")}\n${words.slice(mid).join(" ")}`;
      }
      return normalized;
    };
    const islandCfgMap = new Map((lCfg?.islands || []).map(it => [it.key, it]));
    const getIslandPos = (key, defX, defY, defLabel) => {
      const found = islandCfgMap.get(key);
      const rawLbl = typeof found?.label === "string" && found.label.trim() ? found.label.trim() : defLabel;
      return {
        rx: Number.isFinite(Number(found?.x)) ? Number(found.x) : defX,
        ry: Number.isFinite(Number(found?.y)) ? Number(found.y) : defY,
        label: formatIslandLabel(rawLbl),
      };
    };

    // ===== NÚT Ở ĐẢO GIỮA: ĐẤU TRƯỜNG TRÒ CHƠI =====
    const playPos = getIslandPos("play", 0.50, 0.5393, "ĐẤU TRƯỜNG\nTRÍ TUỆ");
    const playText = this.add
      .text(width * playPos.rx, height * playPos.ry, playPos.label, {
        fontFamily: "Signika",
        fontSize: "36px",
        fontWeight: 900,
        align: "center",
        color: "#dff8ff",
        stroke: "#222222",
        strokeThickness: 6,
        padding: { top: 10, bottom: 10, left: 5, right: 5 }
      })
      .setOrigin(0.5)
      .setInteractive({ cursor: "pointer" });

    playText.setShadow(0, 0, "#00000055", 12, true, true);

    playText.on("pointerup", () => {

      this.cameras.main.fadeOut(200);

      this.cameras.main.once("camerafadeoutcomplete", () => {
        this.scene.start("RoomListScene",{
          name: this.playerName,
          skin: this.playerSkin,
          characterName: this.characterName
        });
      });

    });

    // ===== STYLE CHUNG CHO 3 CHỮ TRÊN CÁC ĐẢO KHÁC =====
    const islandTextStyle = {
      fontFamily: "Signika",
      fontSize: "32px",
      fontWeight: 900,
      align: "center",
      color: "#dff8ff",
      stroke: "#222222",
      strokeThickness: 6,
      padding: { top: 10, bottom: 10 }
    };

    // ===== TOẠ ĐỘ TƯƠNG ĐỐI 3 ĐẢO (dùng tỉ lệ để auto fit màn hình) =====
    const shopPos = getIslandPos("shop", 0.31, 0.23, "CỬA HÀNG");
    const rankPos = getIslandPos("rank", 0.12, 0.42, "XẾP HẠNG");
    const labPos  = getIslandPos("lab",  0.84, 0.44, "NGHIÊN CỨU");
    const menuItems = [
      {
        key: "shop",
        label: shopPos.label,
        rx: shopPos.rx,
        ry: shopPos.ry
      },
      {
        key: "rank",
        label: rankPos.label,
        rx: rankPos.rx,
        ry: rankPos.ry
      },
      {
        key: "lab",
        label: labPos.label,
        rx: labPos.rx,
        ry: labPos.ry
      }
    ];

    // lưu lại nếu muốn dùng resize sau này
    this.islandTexts = [];

    menuItems.forEach((item) => {
      const x = width * item.rx;
      const y = height * item.ry;

      const txt = this.add
        .text(x, y, item.label, islandTextStyle)
        .setOrigin(0.5)
        .setInteractive({ cursor: "pointer" });

      txt.setShadow(0, 0, "#00000055", 12, true, true);

      txt.on("pointerup", () => {
        if (item.key === "shop") {
          this.cameras.main.fadeOut(200);
          this.cameras.main.once("camerafadeoutcomplete", () => {
            this.scene.start("ShopScene");
          });
        } else if (item.key === "rank") {
          this.cameras.main.fadeOut(200);
          this.cameras.main.once("camerafadeoutcomplete", () => {
            this.scene.start("RatingScene");
          });
        } else if (item.key === "lab") {
          this.cameras.main.fadeOut(200);
          this.cameras.main.once("camerafadeoutcomplete", () => {
            this.scene.start("LabScene");
          });
        } else {
          console.log("Click menu:", item.key);
        }
      });

      this.islandTexts.push({ text: txt, config: item });
    });

    this.createTopBar();

    // ===== handle khi resize màn hình =====
    this.scale.on("resize", (gameSize) => {
      const { width: w, height: h } = gameSize;

      // cập nhật lại nền Ngày/Đêm + lớp phủ khí quyển
      bgDay.setPosition(w / 2, h / 2);
      bgDay.setScale(Math.max(w / bgDay.width, h / bgDay.height));
      bgNight.setPosition(w / 2, h / 2);
      bgNight.setScale(Math.max(w / bgNight.width, h / bgNight.height));
      atmosphereOverlay.setPosition(w / 2, h / 2).setSize(w, h);

      // cập nhật vị trí 4 chữ đảo
      this.islandTexts.forEach(({ text, config }) => {
        text.setPosition(w * config.rx, h * config.ry);
      });

      playText.setPosition(w * playPos.rx, h * playPos.ry);
      if (this._supportBtn) this._supportBtn.setPosition(w - 46, 118);
      if (this._supportUnreadDot) this._supportUnreadDot.setPosition(w - 18, 92);
    });
  }

createTopBar() {

  const { width, height } = this.scale;
  const barHeight = 70;
  const y = height - barHeight / 2;

  // ===== GRADIENT TEXTURE =====
  const g = this.add.graphics();

  g.fillGradientStyle(
    0xffffff, 0xffffff,
    0x000000, 0x000000,
    0.45, 0.45, 0, 0
  );

  g.fillRect(0, 0, width, barHeight);
  g.generateTexture("barGradient", width, barHeight);
  g.destroy();


  // ===== BACKGROUND =====
  const barBg = this.add.rectangle(
    width / 2,
    y,
    width,
    barHeight,
    0x111111
  )
  .setAlpha(0.43)   // giống #ffffff6f
  .setDepth(100);


  // ===== GRADIENT OVERLAY =====
  const gradient = this.add.image(
    width / 2,
    y,
    "barGradient"
  )
  .setAlpha(0.25)
  .setDepth(101);


  // ===== BORDER TOP =====
  const topBorder = this.add.rectangle(
    width / 2,
    y - barHeight / 2,
    width,
    3,
    0x1f1f1f
  )
  .setAlpha(0.4)
  .setDepth(102);


  // ===== SHADOW =====
  const shadow = this.add.rectangle(
    width / 2,
    y + barHeight / 2,
    width,
    10,
    0x000000
  )
  .setAlpha(0.15)
  .setDepth(99);


  // ===== AVATAR =====
  // ===== CỤM PROFILE (AVATAR + TÊN + HUY HIỆU CẤP VIP) =====
  const profileX = 40;
  const profileBgWidth = 248;
  const profileBgHeight = 48;
  const avatarSize = 55;
  const avatarRadius = avatarSize / 2;

  // 1. Vẽ khung nền thẫm cho Profile (nằm dưới Avatar, Tên & Huy hiệu VIP)
  const profileBg = this.add.graphics();
  profileBg.fillStyle(0x0f0f0f, 0.42);
  profileBg.fillRoundedRect(profileX + 20, y - profileBgHeight / 2, profileBgWidth, profileBgHeight, 10);
  profileBg.lineStyle(1.8, 0x1f1f1f, 0.28);
  profileBg.strokeRoundedRect(profileX + 20, y - profileBgHeight / 2, profileBgWidth, profileBgHeight, 10);
  profileBg.setDepth(102);

  // 2. Vẽ Avatar người chơi (nguyên ảnh bo góc trắng + bóng đổ mềm giống Bảng Xếp Hạng)
  const avX = profileX + avatarRadius;
  const avY = y - 2;
  const avBoxSize = avatarSize - 2;
  const avShadow = this.add.graphics().setDepth(103);
  avShadow.fillStyle(0x000000, 0.28);
  avShadow.fillRoundedRect(avX - avBoxSize / 2 + 1, avY - avBoxSize / 2 + 3, avBoxSize - 2, avBoxSize - 2, Math.round(avBoxSize * 0.2));

  this._lobbyAvatarGlow = null;
  this._lobbyAvatarImg = null;
  this._refreshLobbyAvatar = (avatarId) => {
    const id = ((Math.max(1, Math.floor(Number(avatarId) || 1)) - 1) % 35) + 1;
    const key = `avatar_96_${id}`;

    const applyTex = () => {
      if (!this.sys?.isActive?.() || !this.textures?.exists(key)) return;
      if (this._lobbyAvatarImg?.active) {
        this._lobbyAvatarImg.setTexture(key).setDisplaySize(avBoxSize, avBoxSize);
      } else {
        this._lobbyAvatarImg = this.add.image(avX, avY, key)
          .setDisplaySize(avBoxSize, avBoxSize)
          .setDepth(104);
      }
    };
    if (this.textures.exists(key)) {
      applyTex();
    } else {
      this.load.image(key, `assets/gameplay/avatars/PNG/avatar_${String(id).padStart(2, "0")}.png`);
      this.load.once(`filecomplete-image-${key}`, applyTex);
      this.load.start();
    }
  };

  const initialAvId = Number(this.player?.user?.active_avatar_id || 1);
  this._refreshLobbyAvatar(initialAvId);

  const myUid = this.player?.user?.id || this.player?.user_id;
  if (myUid) {
    fetch(`${SERVER_URL}/users/${myUid}/avatars`)
      .then(r => r.json())
      .then(d => {
        if (d?.success && d.active_avatar_id) {
          if (this.player?.user) {
            this.player.user.active_avatar_id = Number(d.active_avatar_id);
            setPlayerData(this, this.player);
          }
          this._refreshLobbyAvatar(d.active_avatar_id);
        }
      })
      .catch(() => {});
  }

  // 3. Tên người chơi (căn gọn nhường chỗ hài hòa cho huy hiệu VIP bên phải)
  const vipSlotW = 58;
  const nameStartX = profileX + avatarSize + 14;
  const maxNameW = (profileX + 20 + profileBgWidth - vipSlotW - 8) - nameStartX;
  const name = this.add.text(nameStartX, y, this.playerName, {
    fontFamily: "Signika",
    fontSize: "21px",
    fontWeight: "bold",
    color: "#ffffff",
    stroke: "#222222",
    strokeThickness: 3
  })
  .setOrigin(0, 0.5)
  .setDepth(104);
  if (name.width > maxNameW && maxNameW > 40) {
    name.setScale(maxNameW / name.width);
  }

  // Vách ngăn tinh tế giữa Tên và Huy hiệu VIP
  const vipDividerX = profileX + 20 + profileBgWidth - vipSlotW - 4;
  const vipDivider = this.add.graphics().setDepth(103);
  vipDivider.lineStyle(1, 0xffffff, 0.16);
  vipDivider.lineBetween(vipDividerX, y - 13, vipDividerX, y + 13);

  // 4. Huy hiệu Cấp VIP hiện tại (F/E/D/C/SS/VIP) ngay ngoài sảnh — hover chỉ sáng nhẹ, KHÔNG viền, KHÔNG zoom
  const vipCx = profileX + 20 + profileBgWidth - vipSlotW / 2 - 2;
  const vipCy = y;

  let lobbyVipBadgeImg = null;
  let lobbyVipGlowImg = null;
  let lobbyVipDotG = null;
  let lobbyVipHovering = false;

  const renderLobbyVipBadge = (vipData) => {
    if (!this.sys?.isActive?.()) return;
    const rawTier = vipData?.vip_tier || this.player?.user?.vip_tier || window.__myVipStatus?.vip_tier || "F";
    const tier = normalizeVipTier(rawTier) || "F";
    const claimable = vipData
      ? getClaimableVipTiers(vipData.total_topup_vnd || 0, vipData.claimed_tiers || [])
      : [];

    if (lobbyVipBadgeImg) { try { lobbyVipBadgeImg.destroy(); } catch {} lobbyVipBadgeImg = null; }
    if (lobbyVipGlowImg) { try { lobbyVipGlowImg.destroy(); } catch {} lobbyVipGlowImg = null; }
    if (lobbyVipDotG) { try { lobbyVipDotG.destroy(); } catch {} lobbyVipDotG = null; }

    const onBadgeReady = (img, info) => {
      if (!this.sys?.isActive?.()) return;
      lobbyVipBadgeImg = img;
      // Lớp sáng cộng (ADD) trùng khớp hình khối huy hiệu → hover chỉ sáng nhẹ, KHÔNG viền, KHÔNG zoom
      if (info?.key && this.textures?.exists(info.key)) {
        lobbyVipGlowImg = this.add.image(vipCx, vipCy, info.key)
          .setOrigin(0.5)
          .setDisplaySize(info.w, info.h)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(lobbyVipHovering ? 0.34 : 0)
          .setDepth(106);
      }

      if (claimable.length > 0) {
        const dotX = vipCx + (info?.innerW || 38) / 2 - 2;
        const dotY = vipCy - (info?.innerH || 24) / 2 + 1;
        lobbyVipDotG = this.add.graphics().setDepth(108);
        lobbyVipDotG.fillStyle(0xfffdf5, 1);
        lobbyVipDotG.fillCircle(dotX, dotY, 5.5);
        lobbyVipDotG.fillStyle(0xef4444, 1);
        lobbyVipDotG.fillCircle(dotX, dotY, 4.1);
      }
    };

    createPhaserVipBadge(this, {
      x: vipCx,
      y: vipCy,
      tier,
      height: 26,
      depth: 105,
      onReady: onBadgeReady,
    });
  };
  this._refreshLobbyVipBadge = renderLobbyVipBadge;

  renderLobbyVipBadge(window.__myVipStatus || null);
  if (myUid) {
    fetchMyVipStatus(myUid).then((vipData) => {
      if (vipData) renderLobbyVipBadge(vipData);
    });
  }

  // Vùng click riêng cho Huy hiệu VIP (mở trực tiếp bảng Ưu đãi VIP)
  const vipZone = this.add.zone(vipCx, vipCy, vipSlotW, profileBgHeight + 4)
    .setInteractive({ cursor: "pointer" })
    .setDepth(112);

  vipZone.on("pointerover", () => {
    lobbyVipHovering = true;
    if (lobbyVipGlowImg?.active) {
      this.tweens.killTweensOf(lobbyVipGlowImg);
      this.tweens.add({ targets: lobbyVipGlowImg, alpha: 0.34, duration: 120 });
    }
  });
  vipZone.on("pointerout", () => {
    lobbyVipHovering = false;
    if (lobbyVipGlowImg?.active) {
      this.tweens.killTweensOf(lobbyVipGlowImg);
      this.tweens.add({ targets: lobbyVipGlowImg, alpha: 0, duration: 120 });
    }
  });
  vipZone.on("pointerdown", () => {
    openVipModal({
      scene: this,
      userId: myUid,
      onClaimed: (updated) => {
        if (updated) renderLobbyVipBadge(updated);
        else fetchMyVipStatus(myUid).then((d) => d && renderLobbyVipBadge(d));
      },
    });
  });

  // ── Click vào phần Avatar + Tên → mở panel hồ sơ & lịch sử ───────
  const profileClickLeft = profileX;
  const profileClickW = vipDividerX - profileClickLeft;
  const profileZone = this.add.zone(
    profileClickLeft + profileClickW / 2,
    y,
    profileClickW,
    profileBgHeight + 10
  ).setInteractive({ cursor: "pointer" }).setDepth(110);

  profileZone.on("pointerover", () => {
    profileBg.setAlpha(0.78);
    name.setTint(0xffff88);
  });
  profileZone.on("pointerout", () => {
    profileBg.setAlpha(1);
    name.clearTint();
  });
  profileZone.on("pointerdown", () => {
    this.tweens.add({ targets: profileBg, alpha: 0.45, duration: 80, yoyo: true });
    this._openMyProfilePanel(width, height);
  });

// ===== CỤM COIN (KHUNG NỀN THẪM) =====
  const coinX = 324;
  const bgWidth = 240;
  const bgHeight = 48;

  // Vẽ khung nền thẫm bằng Graphics
  const coinBg = this.add.graphics();
  coinBg.fillStyle(0x0f0f0f, 0.4); // Màu đen, alpha 0.6
  coinBg.lineStyle(2, 0x1f1f1f, 0.2); // Viền xám mỏng
  // Vẽ hình chữ nhật bo góc (x, y, width, height, radius)
  coinBg.fillRoundedRect(coinX, y - bgHeight / 2, bgWidth, bgHeight, 8);
  coinBg.strokeRoundedRect(coinX, y - bgHeight / 2, bgWidth, bgHeight, 8);
  coinBg.setDepth(102);

  // Icon Coin (đặt đè lên khung)
  const coinIcon = this.add.image(coinX + 5, y, "coin")
    .setScale(0.8) // Chỉnh scale cho vừa khung
    .setOrigin(0, 0.5)
    .setDepth(103);

  // Text Coin
  const ecoinValue = EcoinManager.get(this);

  const coinText = this.add.text(
    coinIcon.x + 50,
    y,
    EcoinManager.format(ecoinValue),
    {
      fontFamily: "Signika",
      fontSize: "23px",
      fontWeight: "bold",
      color: "#ffffff",
      stroke: "#222222",
      strokeThickness: 3,
      padding: { left: 15 }
    }
  )
  .setOrigin(0, 0.5)
  .setDepth(103);

  // Sync real-time
  EcoinManager.onChange(this, (newEcoin) => {
      coinText.setText(EcoinManager.format(newEcoin));
  });

  // Nút cộng (icon add.png) - Giống trong ảnh mẫu của bạn
  const plusBtn = this.add.image(coinX + bgWidth - 25, y, "add")
    .setScale(0.7) // Điều chỉnh kích thước cho phù hợp
    .setOrigin(0.5)
    .setDepth(103)
    .setInteractive({ cursor: 'pointer' });

  plusBtn.on("pointerover",  () => plusBtn.setTint(0xddffdd));
  plusBtn.on("pointerout",   () => plusBtn.clearTint());
  plusBtn.on("pointerdown",  () => {
    this.tweens.add({ targets: plusBtn, scale: 0.55, duration: 80, yoyo: true });
    this.time.delayedCall(100, () => this._showTopUpPanel(width, height));
  });

  // Nhãn "NẠP" (deposit.png) phía trên nút + với hiệu ứng nhún lên xuống nhịp nhàng
  const depositBadge = this.add.image(plusBtn.x, y - 26, "deposit_badge")
    .setDisplaySize(46, 30)
    .setOrigin(0.5)
    .setDepth(108)
    .setInteractive({ cursor: "pointer" });

  this.tweens.add({
    targets: depositBadge,
    y: y - 31,
    duration: 720,
    yoyo: true,
    repeat: -1,
    ease: "Sine.easeInOut",
  });

  depositBadge.on("pointerover", () => depositBadge.setScale(1.06));
  depositBadge.on("pointerout",  () => depositBadge.setDisplaySize(46, 30));
  depositBadge.on("pointerdown", () => {
    this.tweens.add({ targets: plusBtn, scale: 0.55, duration: 80, yoyo: true });
    this.time.delayedCall(100, () => this._showTopUpPanel(width, height));
  });


// ===== ICON MENU =====
  const iconStartX = width - 440;
  const gap = 120;
  const menuBgWidth = 100; // Độ rộng của mỗi ô nền icon
  const menuBgHeight = 48; // Chiều cao bằng với cụm profile/coin

  // 1. Vẽ nền thẫm cho 4 icon (Không dùng lineStyle/stroke để bỏ border)
  const menuBg = this.add.graphics();
  menuBg.fillStyle(0x0f0f0f, 0.4);
  menuBg.setDepth(102);

  // Vẽ 4 hình nền tại 4 vị trí icon
  for (let i = 0; i < 4; i++) {
    const bgX = (iconStartX + gap * i) - menuBgWidth / 2;
    const bgY = y - menuBgHeight / 2;
    menuBg.fillRoundedRect(bgX, bgY, menuBgWidth, menuBgHeight, 8);
  }

  // 2. Thêm các icon (Đã thêm cấu hình con trỏ chuột)
  const friend = this.add.image(iconStartX, y - 5, "friend")
    .setScale(1)
    .setDepth(103)
    .setInteractive({ cursor: 'pointer' });

  // ── Badge đỏ YC kết bạn trên icon friend ─────────────────────
  const frBadgeR   = 10;
  const frBadgeX   = iconStartX + 28;
  const frBadgeY   = y - 5 - 22;
  const frBadgeG   = this.add.graphics().setDepth(106);
  const frBadgeTxt = this.add.text(frBadgeX, frBadgeY, "", {
    fontFamily: "Signika", fontSize: "10px", color: "#ffffff", fontStyle: "bold"
  }).setOrigin(0.5).setDepth(107);

  const updateFriendBadge = (count) => {
    frBadgeG.clear();
    frBadgeTxt.setText("");
    if (count <= 0) return;
    frBadgeG.fillStyle(0xdd2222, 1);
    frBadgeG.fillCircle(frBadgeX, frBadgeY, frBadgeR);
    frBadgeTxt.setText(count > 99 ? "99+" : String(count));
  };
  this._updateFriendBadge = updateFriendBadge;

  // Lắng nghe event từ FriendPanel
  this.events.off("friendrequest:count");
  this.events.on("friendrequest:count", (count) => {
    this._friendRequestCount = count;
    updateFriendBadge(count);
  });

  // Fetch số lượng YC kết bạn ngay khi lobby load (qua socket)
  const fetchFriendRequestCount = () => {
    if (!this._worldSocket?.connected) return;
    this._worldSocket.emit("friend:requests");
    this._worldSocket.once("friend:requests", (data) => {
      const count = (data || []).length;
      this._friendRequestCount = count;
      updateFriendBadge(count);
    });
  };
  // Thử fetch sau 1s để socket kịp connect
  this.time.delayedCall(1000, fetchFriendRequestCount);

  friend.on("pointerdown", () => {
    if (this._friendPanelOpen) {
      this._destroyFriendPanel();
    } else {
      this._openFriendPanel(width, height);
    }
  });

  // Khi bấm nút Chat trong FriendPanel → đóng FriendPanel, mở chat PM
  this.events.off("friend:open_pm"); // tránh duplicate listener
  this.events.on("friend:open_pm", (friend) => {
    // Đóng FriendPanel
    if (this._friendPanelOpen) {
      this._destroyFriendPanel();
    }
    this._pmFriend = friend;
    this._activeTab = 1;
    // Xóa unread của người này
    const fid = Number(friend.friend_uid ?? friend.id);
    if (this._pmUnreadPerFriend?.has(fid)) {
      const cleared = this._pmUnreadPerFriend.get(fid) || 0;
      this._pmUnreadPerFriend.delete(fid);
      this._pmUnreadTotal = Math.max(0, (this._pmUnreadTotal || 0) - cleared);
      this._updateChatBadge?.();
    }
    if (this._chatPanelOpen) {
      this._destroyChatPanel();
    }
    this._openChatPanel(width, height, { tab: 1, friend });
  });

  const shop = this.add.image(iconStartX + gap, y - 5, "shop")
    .setScale(1)
    .setDepth(103)
    .setInteractive({ cursor: 'pointer' }); // Thêm ở đây

  shop.on("pointerup", () => {
    this.cameras.main.fadeOut(200);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("ShopScene");
    });
  });

  const bag = this.add.image(iconStartX + gap * 2, y - 5, "bag")
    .setScale(1)
    .setDepth(103)
    .setInteractive({ cursor: 'pointer' });

  bag.on("pointerup", () => {
    this.cameras.main.fadeOut(200);

    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("BagScene");
    });
  });

  const tarot = this.add.image(iconStartX + gap * 3, y - 5, "tarot")
    .setScale(1)
    .setDepth(103)
    .setInteractive({ cursor: 'pointer' });

  tarot.on("pointerup", () => {

    this.cameras.main.fadeOut(200);

    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start("TarotScene");
    });

  });
  
  const buildCyanOutlineGlowTexture = (srcKey) => {
    const glowKey = `lobby_dock_cyan_glow_v1_${srcKey}`;
    if (this.textures.exists(glowKey)) {
      const f = this.textures.get(glowKey).getSourceImage();
      return f ? { key: glowKey, w: f.width / 2, h: f.height / 2 } : null;
    }
    const srcImg = this.textures.get(srcKey)?.getSourceImage?.();
    if (!srcImg || !srcImg.width || !srcImg.height) return null;

    const PAD = 22;
    const DPR = 2;
    const lw = srcImg.width + PAD * 2;
    const lh = srcImg.height + PAD * 2;

    // 1) Tạo mask silhouette xanh lam sáng chuẩn theo đúng đường viền alpha của icon
    const makeTintSil = (color) => {
      const c = document.createElement("canvas");
      c.width = srcImg.width * DPR;
      c.height = srcImg.height * DPR;
      const g = c.getContext("2d");
      g.scale(DPR, DPR);
      g.drawImage(srcImg, 0, 0, srcImg.width, srcImg.height);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = color;
      g.fillRect(0, 0, srcImg.width, srcImg.height);
      return c;
    };

    const silHalo = makeTintSil("#1ad1ff");
    const silRim  = makeTintSil("#7cf4ff");
    const silCore = makeTintSil("#dcfcff");

    const cvs = document.createElement("canvas");
    cvs.width = lw * DPR;
    cvs.height = lh * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // 2) Lớp hào quang xanh dương mềm tỏa rộng quanh đường viền icon
    ctx.save();
    ctx.shadowColor = "rgba(0, 204, 255, 0.95)";
    ctx.shadowBlur = 11;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(silHalo, PAD, PAD, srcImg.width, srcImg.height);
    ctx.shadowBlur = 6;
    ctx.globalAlpha = 0.72;
    ctx.drawImage(silHalo, PAD, PAD, srcImg.width, srcImg.height);
    ctx.restore();

    // 3) Vòng viền xanh băng sắc nét ôm sát theo đúng hình khối icon
    ctx.save();
    ctx.shadowColor = "rgba(102, 236, 255, 0.92)";
    ctx.shadowBlur = 3.5;
    ctx.globalAlpha = 0.88;
    const ringR = 2.6;
    for (let k = 0; k < 12; k++) {
      const ang = (Math.PI * 2 * k) / 12;
      ctx.drawImage(
        silRim,
        PAD + Math.cos(ang) * ringR,
        PAD + Math.sin(ang) * ringR,
        srcImg.width,
        srcImg.height
      );
    }
    ctx.restore();

    // 4) Viền sáng băng mảnh sát mép tiếp xúc icon
    ctx.save();
    ctx.globalAlpha = 0.55;
    const coreR = 1.1;
    for (let k = 0; k < 8; k++) {
      const ang = (Math.PI * 2 * k) / 8;
      ctx.drawImage(
        silCore,
        PAD + Math.cos(ang) * coreR,
        PAD + Math.sin(ang) * coreR,
        srcImg.width,
        srcImg.height
      );
    }
    ctx.restore();

    this.textures.addCanvas(glowKey, cvs);
    return { key: glowKey, w: lw, h: lh };
  };

  const menuIcons = [friend, shop, bag, tarot];

  menuIcons.forEach(icon => {
    const glowInfo = buildCyanOutlineGlowTexture(icon.texture.key);
    const glowImg = glowInfo
      ? this.add.image(icon.x, icon.y, glowInfo.key)
          .setDisplaySize(glowInfo.w * icon.scaleX, glowInfo.h * icon.scaleY)
          .setDepth(102.5)
          .setAlpha(0)
      : null;

    icon.on("pointerover", () => {
      if (!glowImg?.active) return;
      this.tweens.killTweensOf(glowImg);
      this.tweens.add({ targets: glowImg, alpha: 1, duration: 90, ease: "Quad.easeOut" });
    });

    icon.on("pointerout", () => {
      if (!glowImg?.active) return;
      this.tweens.killTweensOf(glowImg);
      this.tweens.add({ targets: glowImg, alpha: 0, duration: 110, ease: "Quad.easeOut" });
    });
  });

  // ── WORLD CHAT ────────────────────────────────────────────────────
  this._buildChatButton(width, height);

  // ── Nút Return — góc trên trái, về LoginScene ─────────────────────
  const retBtn = this.add.image(48, 48, "lobby_return")
    .setScale(1).setDepth(110).setInteractive({ cursor: "pointer" });
  retBtn.on("pointerover",  () => retBtn.setTint(0xddddff));
  retBtn.on("pointerout",   () => retBtn.clearTint());
  retBtn.on("pointerdown",  () => {
    playOutSound(this);
    this.tweens.add({ targets: retBtn, scale: 0.7, duration: 80, yoyo: true });
    this.time.delayedCall(160, () => {
      this._showLogoutConfirm(width, height);
    });
  });
  }
}

Object.assign(
  LobbyScene.prototype,
  LobbyChatControllerMethods,
  LobbyProfileModalMethods
);
