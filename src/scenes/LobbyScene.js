import { getPlayerData, setPlayerData, getActiveProfile } from "../server/utils/playerData.js";
import EcoinManager from "../server/utils/ecoinManager.js";
import ChatWidget from "./components/ChatWidget.js";
import FriendPanel from "./components/FriendPanel.js";
import { SERVER_URL } from "../config.js";
import { tarotLevelKey, tarotImagePath } from "../utils/tarotLevel.js";
import { setupClickSound, playTabSound, playOutSound, isMusicEnabled, getAudioTrackUrl, getAudioTrackVolume, isAudioTrackEnabled } from "../utils/clickSound.js";
import { openPayosTopUpFlow } from "../utils/payosModal.js";
import { openSupportModal } from "../utils/supportModal.js";
import { renderAvatarBadge } from "../utils/avatarBadge.js";
import { createSettingsButton } from "../utils/settingsBar.js";
import { createCandyPillButton, getCandyButtonDataURL } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../utils/creamPanel.js";
import { drawRecessedInfoTray } from "../utils/charSkillCard.js";
import { getGlassCornerRibbonDataURL } from "../utils/glassRibbon.js";
import { renderProfileCardView } from "../utils/profileCardView.js";
import { getItemRarityTier } from "../utils/rarityCard.js";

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
export default class LobbyScene extends Phaser.Scene {
  constructor() {
    super("LobbyScene");
  }

  preload() {
    // Load cả 2 nền mặc định, đồng thời kiểm tra cấu hình sảnh tùy biến từ Admin
    this.load.image("lobby-bg-light", "assets/ui/lobby/background_light.png");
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
      this.load.audio("lobby_bgm", getAudioTrackUrl("lobby_bgm", "assets/music/lobby/lobbyscene.mp3"));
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

    supportBtn.on("pointerover", () => {
      this.tweens.add({ targets: supportBtn, scaleX: supportBtn.scaleX * 1.08, scaleY: supportBtn.scaleY * 1.08, duration: 110, ease: "Back.easeOut" });
    });
    supportBtn.on("pointerout", () => {
      supportBtn.setDisplaySize(72, 72);
    });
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
// ===== CỤM PROFILE (AVATAR + TÊN) =====
  const profileX = 40; // Vị trí bắt đầu của cụm
  const profileBgWidth = 220; 
  const profileBgHeight = 48;
  const avatarSize = 55; // Kích thước bạn muốn
  const avatarRadius = avatarSize / 2;

  // 1. Vẽ khung nền thẫm cho Profile (nằm dưới Avatar và Tên)
  const profileBg = this.add.graphics();
  profileBg.fillStyle(0x0f0f0f, 0.4);
  // Vẽ lùi lại một chút để Avatar đè lên đầu khung
  profileBg.fillRoundedRect(profileX + 20, y - profileBgHeight / 2, profileBgWidth, profileBgHeight, 8);
  profileBg.lineStyle(2, 0x1f1f1f, 0.2);
  profileBg.strokeRoundedRect(profileX + 20, y - profileBgHeight / 2, profileBgWidth, profileBgHeight, 8);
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
      this.load.image(key, `assets/resources/Avatar/PNG/avatar_${String(id).padStart(2, "0")}.png`);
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

  // 3. Tên người chơi (đặt vào trong khung nền)
  const name = this.add.text(profileX + avatarSize + 15, y, this.playerName, {
    fontFamily: "Signika",
    fontSize: "23px",
    fontWeight: "bold",
    color: "#ffffff",
    stroke: "#222222",
    strokeThickness: 3
  })
  .setOrigin(0, 0.5)
  .setDepth(104);

  // ── Click vào cụm profile → mở panel thông tin + lịch sử ─────────
  const profileZone = this.add.zone(
    profileX + 20 + profileBgWidth / 2,
    y,
    profileBgWidth + avatarSize / 2,
    profileBgHeight + 10
  ).setInteractive({ cursor: "pointer" }).setDepth(110);

  profileZone.on("pointerover", () => {
    profileBg.setAlpha(0.7);
    name.setTint(0xffff88);
  });
  profileZone.on("pointerout", () => {
    profileBg.setAlpha(1);
    name.clearTint();
  });
  profileZone.on("pointerdown", () => {
    this.tweens.add({ targets: profileBg, alpha: 0.3, duration: 80, yoyo: true });
    this._openMyProfilePanel(width, height);
  });

// ===== CỤM COIN (KHUNG NỀN THẪM) =====
  const coinX = 310;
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
  
  const menuIcons = [friend, shop, bag, tarot];

  menuIcons.forEach(icon => {
      let glowFx = null;

      icon.on('pointerover', () => {
          if (icon.postFX && !glowFx) {
              glowFx = icon.postFX.addGlow(0x66e8ff, 3.6, 0, false, 0.2, 12);
          }
      });

      icon.on('pointerout', () => {
          if (icon.postFX && glowFx) {
              icon.postFX.remove(glowFx);
              glowFx = null;
          }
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

  _buildChatButton(width, height) {
    const BTN_SIZE = 90;
    const LABEL_H  = 22;
    const btnX     = 12 + BTN_SIZE / 2;
    const btnY     = height - 170;
    const D        = 110;

    // Icon chat
    const icon = this.add.image(btnX, btnY, "chat_btn")
      .setDisplaySize(BTN_SIZE, BTN_SIZE)
      .setDepth(D)
      .setInteractive({ cursor: "pointer" });

    // Label "Tin nhắn" với nền bo góc
    const label = this.add.text(btnX, btnY - BTN_SIZE / 2 + 90, "Tin Nhắn", {
      fontFamily: "Signika", fontSize: "17px", color: "#dff8ff",
      fontStyle: "bold", stroke: "#222222", strokeThickness: 3,
    }).setOrigin(0.5, 0).setDepth(D + 1);

    const lbPadX = 12, lbPadY = 4, lbR = 8;
    const labelBg = this.add.graphics().setDepth(D);
    labelBg.fillStyle(0x0f0f0f, 0.4);
    labelBg.fillRoundedRect(
      label.x - label.width / 2 - lbPadX,
      label.y - lbPadY,
      label.width + lbPadX * 2,
      label.height + lbPadY * 2,
      lbR
    );

    // ── Badge đỏ tổng tin chưa đọc ──────────────────────────────
    const badgeR  = 11;
    const badgeX  = btnX + BTN_SIZE * 0.32;
    const badgeY  = btnY - BTN_SIZE * 0.32;
    const badgeG  = this.add.graphics().setDepth(D + 3);
    const badgeTxt = this.add.text(badgeX, badgeY, "", {
      fontFamily: "Signika", fontSize: "11px", color: "#ffffff", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D + 4);

    const updateBadge = () => {
      badgeG.clear();
      const total = this._pmUnreadTotal || 0;
      if (total <= 0) { badgeTxt.setText(""); return; }
      badgeG.fillStyle(0xdd2222, 1);
      badgeG.fillCircle(badgeX, badgeY, badgeR);
      badgeTxt.setText(total > 99 ? "99+" : String(total));
    };
    this._updateChatBadge = updateBadge;
    updateBadge();

    // Hover
    icon.on("pointerover",  () => icon.setTint(0xddddff));
    icon.on("pointerout",   () => icon.clearTint());
    icon.on("pointerdown",  () => {
      this._toggleChatPanel(width, height);
    });
  }

  _toggleChatPanel(width, height) {
    if (this._chatPanelOpen) {
      this._destroyChatPanel();
    } else {
      this._openChatPanel(width, height);
    }
  }

  _openChatPanel(width, height, opts = {}) {
    this._chatPanelOpen = true;
    // opts.tab: 0=Thế Giới, 1=Bạn Bè
    // opts.friend: object friend để mở PM ngay
    if (opts.tab !== undefined) this._activeTab = opts.tab;
    if (opts.friend !== undefined) this._pmFriend = opts.friend;

    const TOP_TAB_W   = 168;
    const TOP_TAB_H   = 40;
    const TOP_TAB_GAP = 8;
    const PANEL_W = Math.min(540, width - 160);
    const PANEL_H = Math.min(450, height - 150);
    const PANEL_X = Math.round((width - PANEL_W) / 2);
    const PANEL_Y = Math.max(TOP_TAB_H + 18, Math.round((height - 60 - PANEL_H) / 2) + 16);
    const D       = 120; // thấp hơn FriendPanel (160) để FriendPanel đè lên trên

    const objs = [];
    const push  = o => { objs.push(o); return o; };

    // ── Dimmer tối phía sau giúp khung chat nổi bật & dễ đọc ──────
    const dim = push(this.add.graphics().setDepth(D - 2));
    dim.fillStyle(0x000000, 0.48);
    dim.fillRect(0, 0, width, height);
    push(this.add.zone(width / 2, height / 2, width, height)
      .setInteractive().setDepth(D - 2))
      .on("pointerdown", () => this._destroyChatPanel());

    // ── Khung chính to ở giữa (viền xanh cyan phát sáng kiểu Phòng Tán Gẫu) ──
    const bg = push(this.add.graphics().setDepth(D));
    // Hào quang xanh dương dịu ngoài viền
    bg.lineStyle(6, 0x1ea7ff, 0.2);
    bg.strokeRoundedRect(PANEL_X - 2, PANEL_Y - 2, PANEL_W + 4, PANEL_H + 4, 16);
    // Nền xanh đen trong suốt
    bg.fillStyle(0x031429, 0.86);
    bg.fillRoundedRect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 14);
    // Viền sáng cyan sắc nét
    bg.lineStyle(2, 0x38bdf8, 0.92);
    bg.strokeRoundedRect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 14);

    // Chặn click xuyên qua khung chat xuống dimmer
    push(this.add.zone(PANEL_X + PANEL_W / 2, PANEL_Y + PANEL_H / 2, PANEL_W, PANEL_H)
      .setInteractive().setDepth(D));

    // ── Tabs gắn khớp mép trên khung chat (PHÒNG TÁN GẪU / BẠN BÈ) ──
    const tabs = ["PHÒNG TÁN GẪU", "BẠN BÈ"];
    this._activeTab = this._activeTab || 0;
    const tabObjs = [];

    const buildTabs = () => {
      tabObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabObjs.length = 0;

      const tabsStartX = PANEL_X + 20;

      tabs.forEach((label, i) => {
        const isActive = i === this._activeTab;
        const tx = tabsStartX + i * (TOP_TAB_W + TOP_TAB_GAP);
        const tabH = isActive ? TOP_TAB_H + 4 : TOP_TAB_H;
        const ty = PANEL_Y - tabH;

        // Cả 2 tab đặt ở depth D - 1 (ngay sau viền sáng khung chính) giống tab Túi Đồ
        // để đường viền trên của khung chat chạy thẳng tắp, không bị tab chen đè lên
        const tg = this.add.graphics().setDepth(D - 1);
        if (isActive) {
          tg.fillGradientStyle(0x28c2ff, 0x28c2ff, 0x0284c7, 0x0284c7, 1);
          tg.fillRoundedRect(tx, ty, TOP_TAB_W, tabH + 4, { tl: 12, tr: 12, bl: 0, br: 0 });
          tg.fillStyle(0xffffff, 0.24);
          tg.fillRoundedRect(tx + 6, ty + 4, TOP_TAB_W - 12, Math.round(tabH * 0.34), 6);
          tg.lineStyle(1.8, 0x7dd3fc, 0.95);
          tg.strokeRoundedRect(tx, ty, TOP_TAB_W, tabH + 4, { tl: 12, tr: 12, bl: 0, br: 0 });
        } else {
          tg.fillStyle(0x061d3a, 0.9);
          tg.fillRoundedRect(tx, ty, TOP_TAB_W, tabH + 4, { tl: 10, tr: 10, bl: 0, br: 0 });
          tg.lineStyle(1.4, 0x2b6cb0, 0.72);
          tg.strokeRoundedRect(tx, ty, TOP_TAB_W, tabH + 4, { tl: 10, tr: 10, bl: 0, br: 0 });
        }
        tabObjs.push(tg);

        const tt = this.add.text(tx + TOP_TAB_W / 2, ty + tabH / 2, label, {
          fontFamily: "Signika", fontSize: "14px",
          color: isActive ? "#ffffff" : "#89b7df",
          fontStyle: "bold",
          stroke: isActive ? "#034078" : "#021020",
          strokeThickness: isActive ? 3 : 2,
          padding: { left: 4, right: 4, top: 6, bottom: 4 },
        }).setOrigin(0.5).setDepth(D + 3);
        tabObjs.push(tt);

        // Badge đỏ trên tab "BẠN BÈ" (i === 1)
        if (i === 1) {
          const unread = this._pmUnreadTotal || 0;
          if (unread > 0 && !isActive) {
            const bR = 9;
            const bX = tx + TOP_TAB_W - 14;
            const bY = ty + 10;
            const bG = this.add.graphics().setDepth(D + 4);
            bG.fillStyle(0xdd2222, 1);
            bG.fillCircle(bX, bY, bR);
            tabObjs.push(bG);
            const bt = this.add.text(bX, bY, unread > 99 ? "99+" : String(unread), {
              fontFamily: "Signika", fontSize: "10px", color: "#ffffff", fontStyle: "bold"
            }).setOrigin(0.5).setDepth(D + 5);
            tabObjs.push(bt);
          }
        }

        const tz = this.add.zone(tx + TOP_TAB_W / 2, ty + tabH / 2, TOP_TAB_W, tabH)
          .setInteractive({ cursor: "pointer" }).setDepth(D + 5);
        tz.on("pointerdown", () => {
          if (this._activeTab === i) return;
          playTabSound(this);
          this._activeTab = i;
          if (i === 1) {
            this._pmUnreadTotal = 0;
            this._pmUnreadPerFriend = new Map();
            this._updateChatBadge?.();
          }
          this._pmFriend = null;
          buildTabs();
          rebuildChatArea();
        });
        tabObjs.push(tz);
      });

      objs.push(...tabObjs);
    };

    // ── Khu vực chat bên trong khung lớn ───────────────────────────
    const CHAT_X = PANEL_X + 6;
    const CHAT_Y = PANEL_Y + 6;
    const CHAT_W = PANEL_W - 12;
    const CHAT_H = PANEL_H - 12;
    let currentChat = null;

    const rebuildChatArea = () => {
      currentChat?.destroy();

      if (this._activeTab === 0) {
        this._initWorldSocket(() => {
          currentChat = new ChatWidget(this, {
            channel: "world", socket: this._worldSocket, depth: D + 1,
            myId: this.player?.user?.id
          });
          currentChat.build(CHAT_X, CHAT_Y, CHAT_W, CHAT_H);
          this._currentChatWidget = currentChat;
        });
      } else {
        const friend = this._pmFriend;
        if (!friend) {
          currentChat = this._buildPMList(CHAT_X, CHAT_Y, CHAT_W, CHAT_H, D + 1, (f) => {
            this._pmFriend = f;
            rebuildChatArea();
          });
          this._currentChatWidget = currentChat;
        } else {
          currentChat = this._buildPMWidget(CHAT_X, CHAT_Y, CHAT_W, CHAT_H, D + 1, friend, () => {
            this._pmFriend = null;
            rebuildChatArea();
          });
          this._currentChatWidget = currentChat;
        }
      }
    };

    // ── Nút đóng X (nhô ra góc trên phải khung lớn) ───────────────
    const closeR = 20;
    const closeX = PANEL_X + PANEL_W - 2;
    const closeY = PANEL_Y + 2;
    const closeBtn = push(this.add.image(closeX, closeY, "close_btn")
      .setDisplaySize(closeR * 2.2, closeR * 2.2)
      .setDepth(D + 6));
    const closeZone = push(this.add.zone(closeX, closeY, closeR * 2.4, closeR * 2.4)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 7));
    closeZone.on("pointerover",  () => closeBtn.setAlpha(0.85));
    closeZone.on("pointerout",   () => closeBtn.setAlpha(1));
    closeZone.on("pointerdown",  () => this._destroyChatPanel());

    buildTabs();
    rebuildChatArea();

    this._chatPanelObjs = objs;
    this._chatPanelTabObjs = tabObjs;
    this._chatPanelRebuild = rebuildChatArea;
    this._chatPanelBuildTabs = buildTabs;
    this._chatPanelCurrentRef = () => currentChat;
  }

  _destroyChatPanel() {
    this._chatPanelOpen = false;
    this._currentChatWidget?.destroy();
    this._currentChatWidget = null;
    this._chatPanelObjs?.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._chatPanelObjs = null;
  }

  // ── PM LIST — danh sách conversation ────────────────────────────
  _buildPMList(x, y, w, h, depth, onSelect) {
    const objs = [];
    const push = o => { objs.push(o); return o; };
    const D = depth;

    // Nền
    const bg = push(this.add.graphics().setDepth(D));
    bg.fillStyle(0x041428, 0.62);
    bg.fillRoundedRect(x, y, w, h, { tl: 0, tr: 10, bl: 0, br: 0 });
    bg.lineStyle(1.5, 0x2255aa, 0.5);
    bg.strokeRoundedRect(x, y, w, h, { tl: 0, tr: 10, bl: 0, br: 0 });

    // Mask để clip nội dung trong vùng list
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(x, y, w, h);
    const listMask = maskShape.createGeometryMask();

    const rowObjs = [];
    const clearRows = () => {
      rowObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      rowObjs.length = 0;
    };
    const pushRow = (o) => { rowObjs.push(o); return o; };

    let scrollY = 0;
    let maxScroll = 0;
    let alive = true;

    const loadingTxt = pushRow(this.add.text(x + w / 2, y + h / 2, "⏳ Đang tải danh sách bạn bè...", {
      fontFamily: "Signika", fontSize: "14px", color: "#7799bb", align: "center"
    }).setOrigin(0.5).setDepth(D + 1));

    const renderFriendList = (friends) => {
      if (!alive) return;
      clearRows();
      scrollY = 0;

      if (!Array.isArray(friends) || friends.length === 0) {
        pushRow(this.add.text(x + w / 2, y + h / 2, "Bạn chưa có bạn bè nào.\nHãy kết bạn để trò chuyện!", {
          fontFamily: "Signika", fontSize: "14px", color: "#7799bb", align: "center"
        }).setOrigin(0.5).setDepth(D + 1));
        maxScroll = 0;
        return;
      }

      // Sắp xếp bạn Online / Trong phòng / Trong trận lên đầu
      const rankOf = (f) => f.online ? 0 : (f.in_room ? 1 : (f.in_game ? 2 : 3));
      const sorted = [...friends].sort((a, b) => {
        const ra = rankOf(a), rb = rankOf(b);
        if (ra !== rb) return ra - rb;
        return (a.name || "").localeCompare(b.name || "");
      });

      const ROW_H = 54;
      const conversations = this._pmConversations;
      let rowY = y + 8;

      sorted.forEach((friend) => {
        const fid = friend.friend_uid ?? friend.id;
        const isOnline = !!(friend.online || friend.in_room || friend.in_game);
        const rowAlpha = isOnline ? 1 : 0.48;
        const capturedRowY = rowY;

        const rowBg = pushRow(this.add.graphics().setDepth(D + 1).setMask(listMask).setAlpha(rowAlpha));
        const drawRowBg = (hover = false) => {
          rowBg.clear();
          rowBg.fillStyle(hover ? 0x163b6b : (isOnline ? 0x0a2244 : 0x07162b), hover ? 0.92 : 0.82);
          rowBg.fillRoundedRect(x + 6, capturedRowY, w - 12, ROW_H - 5, 8);
          rowBg.lineStyle(1, isOnline ? (hover ? 0x58b8ff : 0x2a66a8) : 0x1e334d, isOnline ? 0.7 : 0.4);
          rowBg.strokeRoundedRect(x + 6, capturedRowY, w - 12, ROW_H - 5, 8);
        };
        drawRowBg(false);

        // Avatar tròn 34x34
        const avX = x + 28;
        const avY = capturedRowY + (ROW_H - 5) / 2;
        renderAvatarBadge(this, {
          x: avX,
          y: avY,
          size: 34,
          avatarId: friend.active_avatar_id || 1,
          depth: D + 2,
          push: (o) => {
            o.setMask(listMask);
            if (!isOnline) o.setAlpha(0.55);
            return pushRow(o);
          },
          glow: isOnline,
        });

        // Chấm trạng thái góc dưới phải avatar
        const dotColor = friend.in_game ? 0xe05030
                       : friend.in_room ? 0xe8a020
                       : friend.online  ? 0x22c55e
                       : 0x64748b;
        const dotG = pushRow(this.add.graphics().setDepth(D + 5).setMask(listMask));
        dotG.fillStyle(dotColor, 1);
        dotG.fillCircle(avX + 12, avY + 12, 4.5);
        dotG.lineStyle(1.2, 0x041428, 1);
        dotG.strokeCircle(avX + 12, avY + 12, 4.5);

        // Tên bạn bè
        pushRow(this.add.text(x + 54, capturedRowY + 9, friend.name || `User ${fid}`, {
          fontFamily: "Signika", fontSize: "14px",
          color: isOnline ? "#d8ecff" : "#7c91a8", fontStyle: "bold"
        }).setDepth(D + 3).setMask(listMask));

        // Dòng phụ: trạng thái hoặc tin nhắn gần nhất
        const msgs = conversations?.get(fid);
        let subText = friend.in_game ? "Trong trận"
                    : friend.in_room ? "Trong phòng"
                    : friend.online  ? "Online • Nhấn để chat"
                    : "Offline";
        if (msgs && msgs.length > 0 && isOnline) {
          const last = msgs[msgs.length - 1].text.replace(/^\[.+?\] /, "");
          subText = last.slice(0, 24) + (last.length > 24 ? "…" : "");
        }
        const subColor = friend.in_game ? "#f87171"
                       : friend.in_room ? "#fbbf24"
                       : friend.online  ? "#4ade80"
                       : "#64748b";
        pushRow(this.add.text(x + 54, capturedRowY + 28, subText, {
          fontFamily: "Signika", fontSize: "11.5px", color: subColor
        }).setDepth(D + 3).setMask(listMask));

        // Chỉ cho phép bấm chat khi bạn đang Online
        if (isOnline) {
          pushRow(this.add.text(x + w - 18, avY, "💬", {
            fontSize: "15px"
          }).setOrigin(0.5).setDepth(D + 3).setMask(listMask));

          const zone = pushRow(this.add.zone(x + w / 2, avY, w - 12, ROW_H - 5)
            .setInteractive({ cursor: "pointer" }).setDepth(D + 6));
          zone.on("pointerover", () => drawRowBg(true));
          zone.on("pointerout",  () => drawRowBg(false));
          zone.on("pointerdown", () => {
            onSelect({
              friend_uid: fid,
              id: fid,
              name: friend.name || `User ${fid}`,
              active_avatar_id: friend.active_avatar_id || 1,
            });
          });
        }

        rowY += ROW_H;
      });

      const totalH = sorted.length * ROW_H + 12;
      maxScroll = Math.max(0, totalH - h);
      rowObjs.forEach(o => { if (o) o._pmBaseY = o.y; });
    };

    const onWheel = (pointer, _objs, _dx, dy) => {
      if (!alive || maxScroll <= 0) return;
      if (pointer.x < x || pointer.x > x + w || pointer.y < y || pointer.y > y + h) return;
      scrollY = Phaser.Math.Clamp(scrollY + dy * 0.45, 0, maxScroll);
      rowObjs.forEach(o => {
        if (!o || o._pmBaseY === undefined) return;
        try { o.y = o._pmBaseY - scrollY; } catch(_) {}
      });
    };
    this.input.on("wheel", onWheel);

    const socket = this._worldSocket;
    const onFriendList = (list) => renderFriendList(list || []);
    if (socket) {
      socket.on("friend:list", onFriendList);
      socket.emit("friend:list");
    } else {
      loadingTxt.setText("Chưa kết nối máy chủ chat");
    }

    return {
      destroy: () => {
        alive = false;
        this.input.off("wheel", onWheel);
        if (socket) socket.off("friend:list", onFriendList);
        clearRows();
        maskShape.destroy();
        objs.forEach(o => { try { o?.destroy(); } catch(e){} });
      }
    };
  }

  // ── PM WIDGET ────────────────────────────────────────────────────
  _buildPMWidget(x, y, w, h, depth, friend, onBack = null) {
    const objs = [];
    const push = o => { objs.push(o); return o; };
    const socket = this._worldSocket;
    const toId   = friend.friend_uid ?? friend.id;
    const D      = depth;

    // Cache conversation — lưu tin nhắn trong memory
    if (!this._pmConversations) this._pmConversations = new Map();
    if (!this._pmConversations.has(toId)) {
      this._pmConversations.set(toId, []);
    }
    const conversation = this._pmConversations.get(toId);

    const INPUT_H = 40;
    const HEADER_H = 32;
    const MSG_H   = h - INPUT_H - HEADER_H;
    const SEND_W  = 52;
    const INPUT_W = w - SEND_W;

    // ── Header tên bạn + nút Back ───────────────────────────────
    const hdrBg = push(this.add.graphics().setDepth(D));
    hdrBg.fillStyle(0x041428, 0.85);
    hdrBg.fillRoundedRect(x, y, w, HEADER_H, { tl: 0, tr: 10, bl: 0, br: 0 });

    // Nút Back ←
    if (onBack) {
      const backTxt = push(this.add.text(x + 10, y + HEADER_H / 2, "◀", {
        fontFamily: "Signika", fontSize: "18px", color: "#7799bb"
      }).setOrigin(0, 0.5).setDepth(D + 2).setInteractive({ cursor: "pointer" }));
      backTxt.on("pointerover",  () => backTxt.setColor("#aaccff"));
      backTxt.on("pointerout",   () => backTxt.setColor("#7799bb"));
      backTxt.on("pointerdown",  () => onBack());
    }

    push(this.add.text(x + w / 2, y + HEADER_H / 2, `${friend.name}`, {
      fontFamily: "Signika", fontSize: "14px", color: "#aaccff", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D + 1));

    // ── Vùng tin nhắn ───────────────────────────────────────────
    const msgY = y + HEADER_H;
    const msgBg = push(this.add.graphics().setDepth(D));
    msgBg.fillStyle(0x041428, 0.62);
    msgBg.fillRoundedRect(x, msgY, w, MSG_H, 0);
    msgBg.lineStyle(1.5, 0x2255aa, 0.5);
    msgBg.strokeRoundedRect(x, msgY, w, MSG_H, 0);

    const chatBox = { x: x + 8, y: msgY + 6, w: w - 16, h: MSG_H - 10, lineH: 18 };
    const lines = [];

    const appendLine = (text, color = "#ffffff", time = null, saveToCache = true) => {
      // Lưu vào cache
      if (saveToCache) {
        conversation.push({ text, color, time });
        // Giới hạn 100 tin nhắn mỗi conversation
        if (conversation.length > 100) conversation.shift();
      }

      const maxLines = Math.floor(chatBox.h / chatBox.lineH);
      if (lines.length >= maxLines) {
        const old = lines.shift();
        try { old?.ts?.destroy(); old?.msg?.destroy(); } catch(e) {}
        lines.forEach(l => {
          l.msg.setY(l.msg.y - chatBox.lineH);
          l.ts?.setY(l.ts?.y - chatBox.lineH);
        });
      }
      const lineY = chatBox.y + lines.length * chatBox.lineH;
      let tsStr = "";
      if (time) {
        const diffMin = Math.floor((Date.now() - time) / 60000);
        tsStr = diffMin < 1 ? "vừa xong" : diffMin < 60 ? `${diffMin}ph`
              : new Date(time).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      }
      const msg = push(this.add.text(chatBox.x, lineY, text, {
        fontFamily: "Signika", fontSize: "13px", color,
        wordWrap: { width: chatBox.w - (tsStr ? 52 : 0) }
      }).setDepth(D + 1));
      let ts = null;
      if (tsStr) {
        ts = push(this.add.text(chatBox.x + chatBox.w, lineY, tsStr, {
          fontFamily: "Signika", fontSize: "11px", color: "#6688aa"
        }).setOrigin(1, 0).setDepth(D + 1));
      }
      lines.push({ msg, ts });
    };

    // Restore tin nhắn cũ từ cache
    conversation.forEach(m => appendLine(m.text, m.color, m.time, false));

    // ── Input ────────────────────────────────────────────────────
    const inputY = msgY + MSG_H;
    const inputBg = push(this.add.graphics().setDepth(D));
    inputBg.fillStyle(0x020d1e, 0.92);
    inputBg.fillRoundedRect(x, inputY, INPUT_W, INPUT_H, 0);
    inputBg.lineStyle(1.5, 0x2255aa, 0.6);
    inputBg.strokeRoundedRect(x, inputY, INPUT_W, INPUT_H, 0);

    let inputText = "";
    const placeholder = push(this.add.text(x + 12, inputY + INPUT_H / 2, "Nhập tin nhắn...", {
      fontFamily: "Signika", fontSize: "13px", color: "#4477aa"
    }).setOrigin(0, 0.5).setDepth(D + 1));
    const inputDisplay = push(this.add.text(x + 12, inputY + INPUT_H / 2, "", {
      fontFamily: "Signika", fontSize: "13px", color: "#ffffff"
    }).setOrigin(0, 0.5).setDepth(D + 1));

    const syncInput = () => {
      inputDisplay.setText(inputText);
      placeholder.setVisible(inputText.length === 0);
    };

    const sendMsg = () => {
      const msg = inputText.trim();
      if (!msg) return;
      socket?.emit("chat:pm:send", { to_id: toId, message: msg });
      inputText = "";
      syncInput();
    };

    let focused = false;
    const keyListener = (e) => {
      if (!focused) return;
      if (e.key === "Enter")     { sendMsg(); }
      else if (e.key === "Backspace") { inputText = inputText.slice(0, -1); syncInput(); }
      else if (e.key === "Escape")    { focused = false; }
      else if (e.key.length === 1 && inputText.length < 200) { inputText += e.key; syncInput(); }
    };
    window.addEventListener("keydown", keyListener);

    const inputZone = push(this.add.zone(x + INPUT_W / 2, inputY + INPUT_H / 2, INPUT_W, INPUT_H)
      .setInteractive({ cursor: "text" }).setDepth(D + 2));
    inputZone.on("pointerdown", () => { focused = true; placeholder.setVisible(false); });

    // ── Nút Gửi ─────────────────────────────────────────────────
    const sendX = x + INPUT_W;
    const sendG = push(this.add.graphics().setDepth(D));
    const drawSend = (hover) => {
      sendG.clear();
      sendG.fillGradientStyle(
        hover ? 0x22bbff : 0x0099ff, hover ? 0x22bbff : 0x0099ff,
        hover ? 0x0055cc : 0x0066cc, hover ? 0x0055cc : 0x0066cc, 1
      );
      sendG.fillRoundedRect(sendX, inputY, SEND_W, INPUT_H, 0);
    };
    drawSend(false);
    push(this.add.text(sendX + SEND_W / 2, inputY + INPUT_H / 2, "Gửi", {
      fontFamily: "Signika", fontSize: "13px", color: "#ffffff", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D + 1));
    const sendZone = push(this.add.zone(sendX + SEND_W / 2, inputY + INPUT_H / 2, SEND_W, INPUT_H)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 2));
    sendZone.on("pointerover",  () => drawSend(true));
    sendZone.on("pointerout",   () => drawSend(false));
    sendZone.on("pointerdown",  () => sendMsg());

    // ── Socket listeners ─────────────────────────────────────────
    const myId = this.player?.user?.id;

    // Xóa unread của conversation này khi mở
    if (this._pmUnreadPerFriend?.has(Number(toId))) {
      const cleared = this._pmUnreadPerFriend.get(Number(toId)) || 0;
      this._pmUnreadPerFriend.delete(Number(toId));
      this._pmUnreadTotal = Math.max(0, (this._pmUnreadTotal || 0) - cleared);
      this._updateChatBadge?.();
      this._chatPanelBuildTabs?.();
    }

    const onPmMessage = (data) => {
      const isMe = Number(data.from_id) === Number(myId);
      const isRelevant = isMe
        ? Number(data.to_id) === Number(toId)
        : Number(data.from_id) === Number(toId);
      if (!isRelevant) return;
      const label = isMe ? `[Bạn] ${data.message}` : `[${data.name}] ${data.message}`;
      appendLine(label, isMe ? "#aaddff" : "#ffffff", data.time);
    };
    socket?.on("chat:pm:message", onPmMessage);

    // Nhận PM từ bất kỳ ai khi widget đang mở (lưu vào cache dù không đang xem)
    const onPmAny = (data) => {
      const isMe = Number(data.from_id) === Number(myId);
      const otherId = isMe ? Number(data.to_id) : Number(data.from_id);
      if (otherId === Number(toId)) return; // đã xử lý bởi onPmMessage
      // Lưu vào cache của conversation khác
      if (!this._pmConversations.has(otherId)) {
        this._pmConversations.set(otherId, []);
      }
      const label = isMe ? `[Bạn] ${data.message}` : `[${data.name}] ${data.message}`;
      const cache = this._pmConversations.get(otherId);
      cache.push({ text: label, color: isMe ? "#aaddff" : "#ffffff", time: data.time });
      if (cache.length > 100) cache.shift();
    };
    socket?.on("chat:pm:message", onPmAny);

    return {
      destroy: () => {
        window.removeEventListener("keydown", keyListener);
        socket?.off("chat:pm:message", onPmMessage);
        socket?.off("chat:pm:message", onPmAny);
        objs.forEach(o => { try { o?.destroy(); } catch(e){} });
      }
    };
  }

  _initWorldSocket(cb) {
    const playerData = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");
    if (!token) return;

    if (this._worldSocket?.connected) { cb(); return; }

    this._worldSocket?.disconnect();
    this._worldSocket = io(SERVER_URL, {
      transports: ["websocket", "polling"],
      auth: { token }
    });
    this._worldSocket.on("connect", () => cb());

    // ── Mời vào phòng / Duyệt xin vào phòng ───────────────────────
    this._worldSocket.on("room:invited", (data) => {
      if (!data?.roomData) return;
      this._showConfirm(
        `${data.from_name || "Bạn bè"} mời bạn vào phòng #${data.room_id}. Vào ngay?`,
        () => {
          this._destroyFriendPanel?.();
          this.scene.start("RoomScene", { roomData: data.roomData });
        }
      );
    });
    this._worldSocket.on("room:join_approved", (data) => {
      if (!data?.roomData) return;
      this._showToast?.("Đã được duyệt vào phòng!");
      this._destroyFriendPanel?.();
      this.scene.start("RoomScene", { roomData: data.roomData });
    });
    this._worldSocket.on("room:join_rejected", (data) => {
      this._showToast?.(data?.message || "Yêu cầu vào phòng bị từ chối.");
    });

    // ── Thông báo real-time từ CSKH Admin (Hỗ Trợ Tier 2) ────────
    this._worldSocket.on("support:admin_reply", (data) => {
      this._supportUnreadDot?.setVisible(true);
      this._showToast?.(`🎧 CSKH đã trả lời phiếu ${data?.ticket_code || ""}!`);
    });
    this._worldSocket.on("support:ticket_resolved", (data) => {
      this._supportUnreadDot?.setVisible(true);
      this._showToast?.(`⭐ Phiếu ${data?.ticket_code || ""} đã giải quyết — hãy chấm điểm hài lòng!`);
    });

    // ── Lắng nghe PM đến để track unread ────────────────────────
    this._worldSocket.on("chat:pm:message", (data) => {
      const myId = this.player?.user?.id;
      const isMe = Number(data.from_id) === Number(myId);
      if (isMe) return; // tin mình gửi không tính unread

      // Chỉ tăng unread nếu tab Bạn Bè không đang active với đúng người này
      const fromId = Number(data.from_id);
      const isViewingThisConv = this._chatPanelOpen
        && this._activeTab === 1
        && this._pmFriend
        && Number(this._pmFriend.friend_uid ?? this._pmFriend.id) === fromId;

      if (!isViewingThisConv) {
        if (!this._pmUnreadTotal) this._pmUnreadTotal = 0;
        if (!this._pmUnreadPerFriend) this._pmUnreadPerFriend = new Map();
        this._pmUnreadTotal++;
        this._pmUnreadPerFriend.set(fromId, (this._pmUnreadPerFriend.get(fromId) || 0) + 1);
        this._updateChatBadge?.();
        if (this._chatPanelOpen && this._chatPanelBuildTabs) {
          this._chatPanelBuildTabs();
        }
      }
    });

    // ── Lắng nghe YC kết bạn mới khi FriendPanel chưa mở ────────
    this._worldSocket.on("friend:request:incoming", () => {
      if (this._friendPanelOpen) return; // FriendPanel tự xử lý
      this._friendRequestCount = (this._friendRequestCount || 0) + 1;
      this._updateFriendBadge?.(this._friendRequestCount);
    });
  }

  // ── Confirm dialog — đồng bộ panel kem CSKH + nút Candy Pill 3D ──
  _showConfirm(message, onConfirm, onCancel = null) {
    if (this._confirmObjs) {
      this._confirmObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this._confirmObjs = null;
    }
    this._confirmDomBtns?.forEach(b => b.remove());
    this._confirmDomBtns = null;

    const { width, height } = this.scale;
    const D = 400;
    const w = 340, h = 168;
    const x = Math.round(width / 2 - w / 2);
    const y = Math.round(height / 2 - h / 2);
    const ui = [];
    const push = (o) => { ui.push(o); return o; };

    const close = () => {
      ui.forEach(o => { try { o?.destroy(); } catch(e){} });
      if (this._confirmObjs === ui) this._confirmObjs = null;
    };

    // Lớp phủ chặn click
    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5)
      .setDepth(D - 1).setInteractive());

    // Panel kem lanh bo tròn 3D chuẩn CSKH / Bạn Bè
    drawCreamBoxPanel(this, { left: x, top: y, width: w, height: h, radius: 22, depth: D, push });

    // Nội dung
    push(this.add.text(x + w / 2, y + 54, message, {
      fontFamily: "Signika", fontSize: "17px",
      color: "#4a2400", fontStyle: "bold",
      align: "center", lineSpacing: 4, wordWrap: { width: w - 56 },
    }).setOrigin(0.5).setDepth(D + 2));

    // 2 nút Candy Pill 3D
    const bw = 124, bh = 38;
    const btnY = y + h - 42;
    const mk = (cx, label, variant, cb) => {
      const b = createCandyPillButton(this, {
        x: cx, y: btnY, w: bw, h: bh, label, variant, depth: D + 2, zoneDepth: D + 5,
        onClick: () => { close(); cb?.(); },
      });
      b.objects.forEach(push);
    };
    mk(x + w / 2 - 74, "Xác nhận", "red",  onConfirm);
    mk(x + w / 2 + 74, "Hủy",      "blue", onCancel);

    // Fade in
    ui.forEach(o => { if (o.setAlpha && o.type !== "Zone") o.setAlpha(0); });
    this.tweens.add({ targets: ui.filter(o => o.setAlpha && o.type !== "Zone" && o.type !== "Rectangle"), alpha: 1, duration: 160 });
    ui[0].setAlpha(1);

    this._confirmObjs = ui;
  }


  // ── Logout confirm panel ─────────────────────────────────────────
  _showLogoutConfirm(width, height) {
    this._destroyLogoutConfirm();

    const D = 500;
    const w = 300, h = 130;
    const x = width / 2 - w / 2;
    const y = height / 2 - h / 2;
    const ui = [];

    // Blocker Phaser — chặn click xuống scene
    const blocker = this.add.rectangle(width/2, height/2, width, height, 0x000000, 0.45)
      .setDepth(D - 1).setInteractive();
    ui.push(blocker);

    // Hộp + text vẽ bằng Phaser
    const box = this.add.graphics().setDepth(D);
    box.fillStyle(0x0b1f3a, 0.97);
    box.fillRoundedRect(x, y, w, h, 14);
    box.lineStyle(2, 0x5bc0ff, 0.9);
    box.strokeRoundedRect(x, y, w, h, 14);
    box.fillStyle(0xffffff, 0.08);
    box.fillRoundedRect(x + 6, y + 6, w - 12, 18, 8);
    ui.push(box);

    ui.push(this.add.text(x + w / 2, y + 28, "Đăng xuất", {
      fontFamily: "Signika", fontSize: "18px", color: "#ffffff", fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 1));

    ui.push(this.add.text(x + w / 2, y + 54, "Bạn có chắc muốn đăng xuất?", {
      fontFamily: "Signika", fontSize: "14px", color: "#aaccff",
      align: "center", wordWrap: { width: w - 28 }
    }).setOrigin(0.5, 0).setDepth(D + 1));

    // ── Dùng DOM button để tránh hoàn toàn Phaser input conflict ──
    const canvas = this.game.canvas;
    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvasRect.width  / this.scale.width;
    const scaleY = canvasRect.height / this.scale.height;

    const btnW    = 108;
    const btnH    = 34;
    const btnY    = y + h - 27;
    const acceptX = x + w / 2 - 68;
    const cancelX = x + w / 2 + 68;

    // Vẽ button Candy/Gel Pill đồng bộ toàn game
    const makeBtn = (cx, label, variant) => {
      const btn = createCandyPillButton(this, {
        x: cx, y: btnY, w: btnW, h: btnH,
        label,
        variant,
        depth: D + 1,
        zoneDepth: D + 2,
      });
      ui.push(btn.img, btn.zone);
      return btn.img;
    };

    const gAccept = makeBtn(acceptX, "Đăng xuất", "red");
    const gCancel = makeBtn(cancelX, "Hủy",       "blue");

    // DOM hit area trong suốt đè lên để bắt click (tránh Phaser input conflict)
    const makeDomHitArea = (cx, img, cb) => {
      const baseScaleX = img.scaleX;
      const baseScaleY = img.scaleY;
      const btn = document.createElement("div");
      btn.style.cssText = `
        position: fixed;
        left:   ${canvasRect.left + (cx - btnW / 2) * scaleX}px;
        top:    ${canvasRect.top  + (btnY - btnH / 2) * scaleY}px;
        width:  ${btnW * scaleX}px;
        height: ${btnH * scaleY}px;
        border-radius: ${(btnH / 2) * scaleY}px;
        cursor: pointer;
        z-index: 99999;
        background: transparent;
      `;
      btn.onmouseenter = () => { if (img.active) img.setPosition(cx, btnY - 1.5); };
      btn.onmouseleave = () => { if (img.active) { img.setPosition(cx, btnY); img.setScale(baseScaleX, baseScaleY); } };
      btn.onmousedown  = () => { if (img.active) { img.setPosition(cx, btnY + 1.5); img.setScale(baseScaleX * 0.96, baseScaleY * 0.96); } };
      btn.onclick = () => { this._destroyLogoutConfirm(); cb(); };
      document.body.appendChild(btn);
      this._logoutDomBtns = this._logoutDomBtns || [];
      this._logoutDomBtns.push(btn);
    };

    makeDomHitArea(acceptX, gAccept, () => {
      this._bgm?.stop();
      this.cameras.main.fadeOut(220);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        localStorage.removeItem("playerData");
        this.scene.start("LoginScene");
      });
    });
    makeDomHitArea(cancelX, gCancel, () => {});

    ui.forEach(o => { if (o.setAlpha) o.setAlpha(0); });
    this.tweens.add({
      targets: ui.filter(o => o.setAlpha),
      alpha: 1, duration: 180, ease: "Power2"
    });

    this._logoutConfirmUi = ui;
  }

  _destroyLogoutConfirm() {
    this._logoutConfirmUi?.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._logoutConfirmUi = null;
    this._logoutDomBtns?.forEach(b => b.remove());
    this._logoutDomBtns = null;
  }

  shutdown() {
    this._bgm?.stop();
    this._bgm = null;    this._destroyChatPanel();
    this._destroyFriendPanel();
    this._worldSocket?.disconnect();
    this._worldSocket = null;
    // Xóa cache PM khi thoát game
    this._pmConversations = null;
  }

  // ── FRIEND PANEL ─────────────────────────────────────────────────

  _openFriendPanel(width, height) {
    this._friendPanelOpen = true;
    const playerData = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");

    // Dùng lại worldSocket nếu đã connect, hoặc tạo mới
    const doOpen = () => {
      this._friendPanel = new FriendPanel(this, {
        socket:     this._worldSocket,
        playerData: this.player,
        depth:      160
      });
      this._friendPanel.build(width, height);
      // Khôi phục count badge từ cache nếu có
      if (this._friendRequestCount > 0) {
        this._updateFriendBadge?.(this._friendRequestCount);
      }
    };

    if (this._worldSocket?.connected) {
      doOpen();
    } else {
      this._initWorldSocket(() => doOpen());
    }
  }

  _destroyFriendPanel() {
    this._friendPanelOpen = false;
    this._friendPanel?.destroy();
    this._friendPanel = null;
  }

  _showToast(msg) {
    const { width, height } = this.scale;
    const t = this.add.text(width / 2, height / 2 - 60, msg, {
      fontFamily: "Signika", fontSize: "16px", color: "#ffffff",
      backgroundColor: "#00000099", padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setDepth(300);
    this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 400, onComplete: () => t.destroy() });
  }

  // ── PANEL NẠP TIỀN TỨC THÌ (VietQR + payOS Webhook) ─────────────
  _showTopUpPanel() {
    if (this._topUpPanelOpen) return;
    const playerData = this.registry.get("playerData")
      || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");
    if (!token) {
      this._showToast("❌ Bạn chưa đăng nhập!");
      return;
    }

    this._topUpPanelOpen = true;
    openPayosTopUpFlow({
      scene: this,
      token,
      onPaid: (newEcoin, added) => {
        EcoinManager.set(this, newEcoin);
        if (playerData?.user) {
          playerData.user.ecoin = newEcoin;
          localStorage.setItem("playerData", JSON.stringify(playerData));
        }
        this._showToast(`✅ Nạp thành công +${Number(added || 0).toLocaleString()} Ecoin!`);
      },
      onError: (msg) => {
        this._showToast(`❌ ${msg}`);
      },
      onClose: () => {
        this._topUpPanelOpen = false;
      },
    });
  }

  _showToast(msg) {
    const { width, height } = this.scale;
    const t = this.add.text(width / 2, height / 2 - 60, msg, {
      fontFamily: "Signika", fontSize: "16px", color: "#ffffff",
      backgroundColor: "#00000099", padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setDepth(300);
    this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 400, onComplete: () => t.destroy() });
  }

// ─────────────────────────────────────────────────────────────────
  //  PANEL THÔNG TIN CÁ NHÂN + LỊCH SỬ TRẬN ĐẤU (ĐỒNG BỘ GIAO DIỆN FRIEND)
  // ─────────────────────────────────────────────────────────────────
  _openMyProfilePanel(width, height) {
    if (this._myProfilePanelOpen) return;
    this._myProfilePanelOpen = true;

    const objs = [];
    const push = o => { objs.push(o); return o; };
    const D = 250;

    const tabBtns    = [];
    const tabContent = [];
    let avatarDomEl  = null;
    const removeAvatarDom = () => {
      if (avatarDomEl) {
        try { avatarDomEl.remove(); } catch(_) {}
        avatarDomEl = null;
      }
    };

    const closeAll = () => {
      this._myProfilePanelOpen = false;
      removeAvatarDom();
      tabBtns.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabContent.forEach(o => { try { o?.destroy(); } catch(e){} });
      objs.forEach(o => { try { o?.destroy(); } catch(e){} });
    };

    const PW = Math.min(680, width - 40);
    const PH = Math.min(396, height - 135);
    const PX = Math.round(width / 2);
    const PY = Math.round(height / 2 + 6);
    const L  = Math.round(PX - PW / 2);
    const T  = Math.round(PY - PH / 2);
    const R  = 20;

    // ── Dimmer ────────────────────────────────────────────────────
    const dim = push(this.add.graphics().setDepth(D).setAlpha(0));
    dim.fillStyle(0x000000, 0.48);
    dim.fillRect(0, 0, width, height);
    this.tweens.add({ targets: dim, alpha: 1, duration: 180 });
    push(this.add.zone(PX, PY, width, height).setInteractive().setDepth(D))
      .on("pointerdown", closeAll);

    // ── Panel nền chính chuẩn CSKH / FriendPanel / Túi Đồ (Canvas2D 2x vân lanh) ──
    drawCreamBoxPanel(this, {
      left: L,
      top: T,
      width: PW,
      height: PH,
      radius: R,
      depth: D + 2,
      push,
    });

    // Chặn click xuyên panel
    push(this.add.zone(PX, PY, PW, PH).setInteractive().setDepth(D + 2));

    // ── Nút X góc trên phải panel (đồng bộ kích thước & hiệu ứng Bạn Bè / Nạp Tiền) ──
    const closeR = 21;
    const closeSize = closeR * 2.15; // ~45px đồng bộ creamPanel.js (Bạn Bè) & payosModal.js (Nạp Tiền)
    const closeX = L + PW;
    const closeY = T;
    const closeShadow = push(this.add.ellipse(closeX, closeY + 3, closeSize * 0.88, closeSize * 0.88, 0x000000, 0.32)
      .setDepth(D + 9));
    const closeImg = push(this.add.image(closeX, closeY, "close_btn")
      .setDisplaySize(closeSize, closeSize).setOrigin(0.5).setDepth(D + 10));
    const baseSX = closeImg.scaleX;
    const baseSY = closeImg.scaleY;
    const closeZone = push(this.add.zone(closeX, closeY, closeR * 2.5, closeR * 2.5)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 11));
    closeZone.on("pointerover", () => {
      this.tweens.killTweensOf(closeImg);
      this.tweens.add({
        targets: closeImg,
        scaleX: baseSX * 1.08,
        scaleY: baseSY * 1.08,
        duration: 120,
        ease: "Quad.easeOut",
      });
      closeImg.setAlpha(0.92);
      closeShadow.setScale(1.06);
    });
    closeZone.on("pointerout", () => {
      this.tweens.killTweensOf(closeImg);
      this.tweens.add({
        targets: closeImg,
        scaleX: baseSX,
        scaleY: baseSY,
        duration: 120,
        ease: "Quad.easeOut",
      });
      closeImg.setAlpha(1);
      closeShadow.setScale(1);
    });
    closeZone.on("pointerdown", () => {
      this.tweens.killTweensOf(closeImg);
      closeImg.setScale(baseSX * 0.92, baseSY * 0.92);
    });
    closeZone.on("pointerup", () => {
      closeAll();
    });

    // ── 3 Folder Tab gắn phía trên mép panel giống CSKH / FriendPanel / Túi Đồ ──
    const TAB_H = 44;
    const PAD   = 20;
    const GAP   = 12;
    const TAB_GAP = 6;
    const tabs  = ["THÔNG TIN", "AVATAR", "LỊCH SỬ TRẬN"];
    const TAB_W = 152;
    const tabStartX = L + 26;
    let activeTab = 0;

    const pd    = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = pd?.token;
    const uid   = pd?.user?.id;

    const drawTabs = () => {
      tabBtns.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabBtns.length = 0;
      tabs.forEach((label, i) => {
        const tx = tabStartX + i * (TAB_W + TAB_GAP);
        const isAct = i === activeTab;
        const img = this.add.image(tx + TAB_W / 2, T - TAB_H, "__DEFAULT");
        const tt = this.add.text(tx + TAB_W / 2, T - TAB_H / 2, label, {
          fontFamily: "Signika", fontSize: "14.5px",
          color: "#4a2805", fontStyle: "bold",
        }).setOrigin(0.5);
        applyFolderTabStyle(this, img, tt, {
          x: tx,
          panelTopY: T,
          w: TAB_W,
          h: TAB_H,
          active: isAct,
          panelDepth: D + 2,
        });
        const tz = this.add.zone(tx + TAB_W / 2, T - TAB_H / 2, TAB_W, TAB_H)
          .setInteractive({ cursor: "pointer" }).setDepth(D + 5);
        tz.on("pointerdown", () => {
          if (activeTab === i) return;
          playTabSound(this);
          activeTab = i;
          drawTabs();
          renderContent();
        });
        tabBtns.push(img, tt, tz);
      });
    };

    const CONTENT_Y = T + 18;
    const CONTENT_H = PH - 36;

    const clearContent = () => {
      removeAvatarDom();
      tabContent.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabContent.length = 0;
    };

    // ── TAB 1: THÔNG TIN (Tái sử dụng component dùng chung renderProfileCardView) ──
    const renderInfoTab = () => {
      const profile  = getActiveProfile(this);
      const user     = pd?.user || {};
      const pushTC   = (o) => { tabContent.push(o); return o; };
      const charName = (profile.characterName || "Dark_Oracle").replace(/ /g, "_");
      const skin     = profile.skin_id || 1;
      const dispName = user.name || this.playerName || "Player";
      const initUname = user.username || "";

      const view = renderProfileCardView(this, {
        left: L + PAD,
        top: CONTENT_Y,
        width: PW - PAD * 2,
        height: CONTENT_H,
        depth: D + 1,
        push: pushTC,
        isAlive: () => !!this._myProfilePanelOpen,
        isSelf: true,
        initialName: dispName,
        initialUsername: initUname,
        userId: uid,
        avatarId: user.active_avatar_id || this.player?.user?.active_avatar_id || 1,
      });

      view.setCharacter(charName, skin, { animate: true });

      // ── Fetch song song stats + thẻ bài + bg đang trang bị ──────
      if (uid) {
        Promise.all([
          fetch(`${SERVER_URL}/users/${uid}/stats`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({})),

          fetch(`${SERVER_URL}/users/${uid}/tarots/active`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({})),

          fetch(`${SERVER_URL}/users/${uid}/backgrounds/bag`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({ data: [] })),
        ]).then(([statsData, tarotData, bagData]) => {
          if (!this._myProfilePanelOpen) return;
          if (statsData.username || statsData.name) {
            view.setIdentity(statsData.name || dispName, statsData.username || initUname, uid);
          }
          view.setStats({
            totalGames: statsData.total_games || 0,
            totalWins:  statsData.total_wins  || 0,
            createdAt:  statsData.created_at  || null,
            elo:        statsData.elo         ?? null,
          });

          const cards = tarotData.active_tarots || tarotData.tarots || tarotData.data || [];
          view.setTarotCards(cards);

          const activeBgId  = pd?.user?.active_bg_id || pd?.active_bg_id || null;
          const bagList     = bagData?.data || [];
          const activeBgRow = bagList.find(b => Number(b.id) === Number(activeBgId));
          if (activeBgRow?.image_path) {
            view.setBackground(`bg_${activeBgId}`, activeBgRow.image_path);
          } else {
            view.setBackground(null, null);
          }
        });
      } else {
        view.setStats({ totalGames: 0, totalWins: 0 });
        view.setTarotCards([]);
        view.setBackground(null, null);
      }
    };

    // ── TAB 3: LỊCH SỬ TRẬN (Tên chế độ tiếng Việt + bấm vào hàng xem chi tiết đối thủ) ──
    const renderHistoryTab = () => {
      const pushTC = (o) => { tabContent.push(o); return o; };
      const listX  = L + PAD;
      const listW  = PW - PAD * 2;

      const cols = [
        { label: "#",          w: 0.06 },
        { label: "Chế độ",     w: 0.22 },
        { label: "Cược",       w: 0.12 },
        { label: "Kết quả",    w: 0.14 },
        { label: "Thắng/Thua", w: 0.19 },
        { label: "Thời gian",  w: 0.27 }
      ];

      // Modal xem chi tiết đối thủ trong trận (đồng bộ phong cách kem CSKH)
      let detailObjs = [];
      const closeMatchDetail = () => {
        detailObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
        detailObjs = [];
      };
      // Tự dọn modal chi tiết nếu người chơi chuyển tab hoặc đóng panel hồ sơ
      tabContent.push({ destroy: closeMatchDetail });

      const openMatchDetail = (row, meta) => {
        closeMatchDetail();
        const pushD = (o) => { detailObjs.push(o); return o; };
        const players = Array.isArray(row.players) && row.players.length > 0
          ? [...row.players].sort((a, b) => (b.is_winner ? 1 : 0) - (a.is_winner ? 1 : 0))
          : [{
              id: Number(uid) || 0,
              name: pd?.user?.name || this.playerName || "Bạn",
              username: pd?.user?.username || "",
              active_avatar_id: pd?.user?.active_avatar_id || 1,
              is_winner: meta.isWin,
            }];

        const MW = 440;
        const pRowH = 42;
        const pGap  = 7;
        const listAreaH = players.length * pRowH + Math.max(0, players.length - 1) * pGap;
        const MH = Math.max(230, 132 + listAreaH + 22);
        const ML = Math.round(width / 2 - MW / 2);
        const MT = Math.round(height / 2 - MH / 2);
        const MD = D + 30;

        // Overlay mờ chặn click + bấm ngoài để đóng
        pushD(this.add.graphics().setDepth(MD - 1))
          .fillStyle(0x000000, 0.56).fillRect(0, 0, width, height);
        pushD(this.add.zone(width / 2, height / 2, width, height)
          .setInteractive().setDepth(MD - 1))
          .on("pointerdown", closeMatchDetail);

        drawCreamBoxPanel(this, {
          left: ML, top: MT, width: MW, height: MH, radius: 20, depth: MD, push: pushD,
        });
        pushD(this.add.zone(ML + MW / 2, MT + MH / 2, MW, MH).setInteractive().setDepth(MD));

        // Nút X góc trên-phải đồng bộ kích thước & hiệu ứng
        const cr = 20, csz = cr * 2.15, cxX = ML + MW, cxY = MT;
        const cSh = pushD(this.add.ellipse(cxX, cxY + 3, csz * 0.88, csz * 0.88, 0x000000, 0.32).setDepth(MD + 8));
        const cImg = pushD(this.add.image(cxX, cxY, "close_btn").setDisplaySize(csz, csz).setOrigin(0.5).setDepth(MD + 9));
        const bSX = cImg.scaleX, bSY = cImg.scaleY;
        const cZone = pushD(this.add.zone(cxX, cxY, cr * 2.5, cr * 2.5).setInteractive({ cursor: "pointer" }).setDepth(MD + 10));
        cZone.on("pointerover", () => {
          this.tweens.killTweensOf(cImg);
          this.tweens.add({ targets: cImg, scaleX: bSX * 1.08, scaleY: bSY * 1.08, duration: 110, ease: "Quad.easeOut" });
          cImg.setAlpha(0.92); cSh.setScale(1.06);
        });
        cZone.on("pointerout", () => {
          this.tweens.killTweensOf(cImg);
          this.tweens.add({ targets: cImg, scaleX: bSX, scaleY: bSY, duration: 110, ease: "Quad.easeOut" });
          cImg.setAlpha(1); cSh.setScale(1);
        });
        cZone.on("pointerdown", () => cImg.setScale(bSX * 0.92, bSY * 0.92));
        cZone.on("pointerup", closeMatchDetail);

        // Tiêu đề & thông tin trận
        pushD(this.add.text(ML + MW / 2, MT + 26, "CHI TIẾT TRẬN ĐẤU", {
          fontFamily: "Signika", fontSize: "17px", color: "#4a2400", fontStyle: "bold",
        }).setOrigin(0.5).setDepth(MD + 4));

        pushD(this.add.text(ML + MW / 2, MT + 48, `${meta.mode}   •   Cược ${meta.bet}   •   ${meta.date}`, {
          fontFamily: "Signika", fontSize: "12.5px", color: "#7a5422", fontStyle: "bold",
        }).setOrigin(0.5).setDepth(MD + 4));

        // Thanh tóm tắt kết quả của bạn
        const innerX = ML + 20;
        const innerW = MW - 40;
        const sumBarY = MT + 64;
        const sumBarH = 32;
        drawRecessedInfoTray(this, pushD, ML + MW / 2, sumBarY, innerW, sumBarH, 10).setDepth(MD + 2);
        pushD(this.add.text(innerX + 14, sumBarY + sumBarH / 2,
          `Kết quả: ${meta.isWin ? "Thắng" : "Thua"} (${meta.delta})`, {
          fontFamily: "Signika", fontSize: "13px",
          color: meta.isWin ? "#1f7a38" : "#b42318", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(MD + 4));
        pushD(this.add.text(innerX + innerW - 14, sumBarY + sumBarH / 2,
          `${players.length} người chơi`, {
          fontFamily: "Signika", fontSize: "12px", color: "#6b4310", fontStyle: "bold",
        }).setOrigin(1, 0.5).setDepth(MD + 4));

        // Nhãn danh sách người chơi
        pushD(this.add.text(innerX + 4, sumBarY + sumBarH + 14, "NGƯỜI CHƠI TRONG TRẬN", {
          fontFamily: "Signika", fontSize: "11px", color: "#7a5422", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(MD + 4));

        // Danh sách từng người chơi / đối thủ
        const listStartY = sumBarY + sumBarH + 26;
        players.forEach((p, idx) => {
          const py = listStartY + idx * (pRowH + pGap);
          drawRecessedInfoTray(this, pushD, ML + MW / 2, py, innerW, pRowH, 10).setDepth(MD + 2);

          const isMe = Number(p.id) === Number(uid);
          renderAvatarBadge(this, {
            x: innerX + 24,
            y: py + pRowH / 2,
            size: 30,
            avatarId: p.active_avatar_id || 1,
            depth: MD + 4,
            push: pushD,
            glow: p.is_winner,
          });

          const nameLabel = isMe ? `${p.name} (Bạn)` : p.name;
          pushD(this.add.text(innerX + 48, py + (p.username ? 14 : pRowH / 2), nameLabel, {
            fontFamily: "Signika", fontSize: "13.5px",
            color: isMe ? "#0b69bd" : "#3d1f02", fontStyle: "bold",
          }).setOrigin(0, 0.5).setDepth(MD + 4));

          if (p.username) {
            pushD(this.add.text(innerX + 48, py + 29, `ID: ${p.username}`, {
              fontFamily: "Signika", fontSize: "11px", color: "#7a5422",
            }).setOrigin(0, 0.5).setDepth(MD + 4));
          }

          // Badge trạng thái phẳng gọn bên phải (THẮNG / THUA)
          const badgeW = 64, badgeH = 22;
          const badgeX = innerX + innerW - badgeW / 2 - 10;
          const badgeY = py + pRowH / 2;
          const bgG = pushD(this.add.graphics().setDepth(MD + 3));
          bgG.fillStyle(p.is_winner ? 0x22a84b : 0xb39a72, 1);
          bgG.fillRoundedRect(badgeX - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 11);
          pushD(this.add.text(badgeX, badgeY, p.is_winner ? "THẮNG" : "THUA", {
            fontFamily: "Signika", fontSize: "11px", color: "#ffffff", fontStyle: "bold",
          }).setOrigin(0.5).setDepth(MD + 4));
        });
      };

      // Header bảng rõ nét
      let hx = listX;
      cols.forEach(c => {
        pushTC(this.add.text(hx + listW * c.w / 2, CONTENT_Y + 6, c.label, {
          fontFamily: "Signika", fontSize: "12.5px",
          color: "#6b4310", fontStyle: "bold",
        }).setOrigin(0.5, 0).setDepth(D + 5));
        hx += listW * c.w;
      });

      const loadingTxt = pushTC(this.add.text(L + PW / 2, CONTENT_Y + CONTENT_H / 2,
        "Đang tải lịch sử trận đấu...", {
        fontFamily: "Signika", fontSize: "15px", color: "#7a5010", fontStyle: "bold",
      }).setOrigin(0.5).setDepth(D + 4));

      if (!uid) { loadingTxt.setText("Vui lòng đăng nhập để xem lịch sử"); return; }

      fetch(`${SERVER_URL}/users/${uid}/history?limit=10`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }).then(r => r.json()).then(data => {
        if (!this._myProfilePanelOpen) return;
        loadingTxt.destroy();

        const history = data.history || [];
        if (history.length === 0) {
          pushTC(this.add.text(L + PW / 2, CONTENT_Y + CONTENT_H / 2,
            "Chưa có trận đấu nào", {
            fontFamily: "Signika", fontSize: "15px", color: "#7a5422", fontStyle: "bold",
          }).setOrigin(0.5).setDepth(D + 4));
          return;
        }

        const HEADER_H = 26;
        const SUM_H    = 34;
        const ROW_H    = 35;
        const ROW_GAP  = 6;
        const availH   = CONTENT_H - HEADER_H - SUM_H - 10;
        const maxRows  = Math.max(1, Math.floor((availH + ROW_GAP) / (ROW_H + ROW_GAP)));
        const rows     = history.slice(0, maxRows);

        const modeMap = {
          solo_2:   "Solo 2 người",
          solo_3:   "Solo 3 người",
          solo_4:   "Solo 4 người",
          team_2v2: "Đấu Team 2v2",
        };

        rows.forEach((row, i) => {
          const ry = CONTENT_Y + HEADER_H + i * (ROW_H + ROW_GAP);
          // Mỗi hàng bảng là 1 khay rãnh lõm 3D mềm giống CSKH
          const trayImg = drawRecessedInfoTray(this, pushTC, listX + listW / 2, ry, listW, ROW_H, 10).setDepth(D + 3);

          const isTeamMode = row.match_mode === "team_2v2";
          let isWin = false;
          if (isTeamMode && row.winner_team_ids) {
            try {
              const winnerIds = JSON.parse(row.winner_team_ids);
              isWin = winnerIds.includes(Number(uid));
            } catch {
              isWin = Number(row.winner_id) === Number(uid);
            }
          } else {
            isWin = Number(row.winner_id) === Number(uid);
          }

          const pCount = Array.isArray(row.players) ? row.players.length : 0;
          const mode = modeMap[row.match_mode] || (pCount >= 2 ? `Solo ${pCount} người` : "Tự do");
          const bet  = row.bet_ecoin >= 1000
            ? (row.bet_ecoin / 1000).toFixed(row.bet_ecoin % 1000 === 0 ? 0 : 1) + "K"
            : String(row.bet_ecoin);
          const result = isWin ? "Thắng" : "Thua";
          const resultColor = isWin ? "#1f7a38" : "#b42318";
          const delta = isWin
            ? `+${row.win_amount >= 1000 ? (row.win_amount / 1000).toFixed(1) + "K" : row.win_amount}`
            : `-${bet}`;
          const deltaColor = isWin ? "#1f7a38" : "#b42318";
          const date = new Date(row.played_at).toLocaleDateString("vi-VN", {
            day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
          });

          const vals = [String(i + 1), mode, bet, result, delta, date];
          let vx = listX;
          cols.forEach((c, ci) => {
            const color = ci === 3 ? resultColor : ci === 4 ? deltaColor : (ci === 0 ? "#1c7bc4" : "#3d1f02");
            pushTC(this.add.text(vx + listW * c.w / 2, ry + ROW_H / 2, vals[ci], {
              fontFamily: "Signika", fontSize: "12.5px", color,
              fontStyle: (ci === 0 || ci === 3 || ci === 4) ? "bold" : "normal",
            }).setOrigin(0.5).setDepth(D + 5));
            vx += listW * c.w;
          });

          // Vùng bấm toàn hàng: hover sáng nhẹ + click mở Chi Tiết Trận Đấu
          const hoverHL = pushTC(this.add.graphics().setDepth(D + 4).setAlpha(0));
          hoverHL.lineStyle(1.6, 0x26b6ff, 0.85);
          hoverHL.strokeRoundedRect(listX + 1, ry + 1, listW - 2, ROW_H - 2, 10);
          hoverHL.fillStyle(0xffffff, 0.14);
          hoverHL.fillRoundedRect(listX + 1, ry + 1, listW - 2, ROW_H - 2, 10);

          const rowZone = pushTC(this.add.zone(listX + listW / 2, ry + ROW_H / 2, listW, ROW_H)
            .setInteractive({ cursor: "pointer" }).setDepth(D + 6));
          rowZone.on("pointerover", () => { hoverHL.setAlpha(1); trayImg?.setAlpha?.(0.95); });
          rowZone.on("pointerout",  () => { hoverHL.setAlpha(0); trayImg?.setAlpha?.(1); });
          rowZone.on("pointerup",   () => {
            playTabSound(this);
            openMatchDetail(row, { mode, bet, isWin, delta, date });
          });
        });

        // Thanh tổng kết phía dưới (cùng kiểu rãnh lõm 3D CSKH + gợi ý bấm xem chi tiết)
        const total = data.total || 0, wins = data.wins || 0;
        const rate  = total > 0 ? Math.round(wins / total * 100) : 0;
        const sumY  = CONTENT_Y + CONTENT_H - SUM_H;
        drawRecessedInfoTray(this, pushTC, L + PW / 2, sumY, listW, SUM_H, 10).setDepth(D + 3);
        pushTC(this.add.text(L + PW / 2, sumY + SUM_H / 2,
          `Tổng: ${total} trận   •   Thắng: ${wins}   •   Tỷ lệ thắng: ${rate}%   •   Bấm vào trận để xem đối thủ`, {
          fontFamily: "Signika", fontSize: "12.5px", color: "#4a2400", fontStyle: "bold",
          align: "center",
        }).setOrigin(0.5).setDepth(D + 5));
      }).catch(() => {
        if (!this._myProfilePanelOpen) return;
        loadingTxt.setText("Không tải được lịch sử");
      });
    };

    // ── TAB 2: CHỌN & THIẾT LẬP AVATAR (50 AVATARS 96x96) ─────────
    const renderAvatarTab = () => {
      const boxX = L + PAD;
      const boxY = CONTENT_Y;
      const boxW = PW - PAD * 2;
      const boxH = CONTENT_H;

      const avTray = drawRecessedInfoTray(this, (o) => { tabContent.push(o); return o; }, boxX + boxW / 2, boxY, boxW, boxH, 13);
      avTray.setDepth(D + 3);

      const canvas = this.game?.canvas;
      const rect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width, height };
      const sx = rect.width / width;
      const sy = rect.height / height;

      const wrap = document.createElement("div");
      wrap.style.cssText = `
        position: fixed;
        left: ${rect.left + (boxX + 6) * sx}px;
        top: ${rect.top + (boxY + 6) * sy}px;
        width: ${(boxW - 12) * sx}px;
        height: ${(boxH - 12) * sy}px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        z-index: 99980;
        font-family: Signika, system-ui, sans-serif;
        box-sizing: border-box;
      `;

      const statusBar = document.createElement("div");
      statusBar.style.cssText = `
        display: flex; align-items: center; justify-content: space-between;
        padding: 4px 8px; border-radius: 7px;
        background: rgba(138, 90, 24, 0.16); color: #4a2500;
        font-size: 12px; font-weight: 700; flex-shrink: 0;
      `;
      statusBar.innerHTML = `<span>Đang tải bộ sưu tập Avatar...</span>`;
      wrap.appendChild(statusBar);

      const innerW = Math.max(240, (boxW - 12) * sx);
      const cols = 6;
      const cellGap = 8;
      const cellSize = Math.max(48, Math.floor((innerW - 24 - cellGap * (cols - 1)) / cols));

      const grid = document.createElement("div");
      grid.style.cssText = `
        flex: 1; overflow-y: auto; overflow-x: hidden; padding: 6px;
        display: grid;
        grid-template-columns: repeat(${cols}, ${cellSize}px);
        grid-auto-rows: ${cellSize}px;
        gap: ${cellGap}px;
        justify-content: center;
        align-content: start;
      `;
      wrap.appendChild(grid);
      document.body.appendChild(wrap);
      avatarDomEl = wrap;

      const renderAvatarGrid = (avatars, ownedIds, activeAvId) => {
        if (!avatarDomEl || !this._myProfilePanelOpen) return;
        const list35 = (avatars || []).filter(av => Number(av.id) >= 1 && Number(av.id) <= 35);
        const ownedSet = new Set(ownedIds.map(Number).filter(id => id >= 1 && id <= 35));
        ownedSet.add(1);
        const shopBtnImg = getCandyButtonDataURL(this, { w: 96, h: 28, label: "Mua thêm", variant: "orange", fontSize: 13 });
        statusBar.innerHTML = `
          <span>Đã sở hữu: <b>${ownedSet.size}/${list35.length}</b> • Chọn avatar đã mở khóa để trang bị</span>
          <button type="button" id="goAvatarShopBtn" style="padding:0;border:none;background:transparent;cursor:pointer;margin:-12px -10px -12px 0;line-height:0;transition:transform .09s ease, filter .09s ease;"><img src="${shopBtnImg.url}" width="${shopBtnImg.displayW}" height="${shopBtnImg.displayH}" style="display:block;pointer-events:none;" /></button>
        `;
        const shopBtnEl = statusBar.querySelector("#goAvatarShopBtn");
        shopBtnEl.onmouseenter = () => { shopBtnEl.style.transform = "translateY(-1.5px)"; shopBtnEl.style.filter = "brightness(1.08)"; };
        shopBtnEl.onmouseleave = () => { shopBtnEl.style.transform = ""; shopBtnEl.style.filter = ""; };
        shopBtnEl.onclick = () => {
          closeAll();
          this.scene.start("ShopScene");
        };

        const AV_TIER_GLOW = {
          "S+": {
            grad: "linear-gradient(135deg, #ffe580 0%, #ff9d00 50%, #d95d00 100%)",
            glow: "rgba(255, 160, 20, 0.56)",
            lockGlow: "rgba(255, 160, 20, 0.28)",
          },
          "S": {
            grad: "linear-gradient(135deg, #f0abfc 0%, #b522ef 50%, #7e12c2 100%)",
            glow: "rgba(192, 84, 255, 0.52)",
            lockGlow: "rgba(192, 84, 255, 0.26)",
          },
          "A": {
            grad: "linear-gradient(135deg, #9eeeff 0%, #26b6ff 50%, #006ee6 100%)",
            glow: "rgba(38, 182, 255, 0.56)",
            lockGlow: "rgba(38, 182, 255, 0.28)",
          },
          "B": {
            grad: "linear-gradient(135deg, #bef264 0%, #4ade80 50%, #16a34a 100%)",
            glow: "rgba(74, 222, 128, 0.52)",
            lockGlow: "rgba(74, 222, 128, 0.26)",
          },
        };

        grid.innerHTML = "";
        list35.forEach((av) => {
          const isOwned  = av.id === 1 || ownedSet.has(Number(av.id));
          const isActive = Number(activeAvId) === Number(av.id);
          const tier     = getItemRarityTier({ type: "avatar", price: av.price_ecoin });
          const tg       = AV_TIER_GLOW[tier] || AV_TIER_GLOW.B;

          const cell = document.createElement("button");
          cell.type = "button";
          cell.title = isOwned
            ? `${av.name} (${isActive ? "Đang dùng" : "Bấm để chọn"})`
            : `${av.name} — Chưa sở hữu (${Number(av.price_ecoin).toLocaleString("vi-VN")} Ecoin)`;

          // Mẫu 1 tĩnh (không chạy): viền gradient mỏng theo màu hạng + hào quang mờ xung quanh
          const glowShadow = isActive
            ? `0 0 11px 2px ${tg.glow}, 0 0 0 1px rgba(255,255,255,0.65) inset, 0 3px 8px rgba(0,0,0,0.28)`
            : isOwned
              ? `0 0 8px 1px ${tg.glow}, 0 2px 5px rgba(0,0,0,0.22)`
              : `0 0 6px 0.5px ${tg.lockGlow}, 0 2px 4px rgba(0,0,0,0.20)`;

          cell.style.cssText = `
            position: relative; width: ${cellSize}px; height: ${cellSize}px;
            padding: 2.5px; margin: 0; box-sizing: border-box;
            border-radius: 13px; overflow: visible; cursor: pointer;
            border: none;
            background: ${tg.grad};
            box-shadow: ${glowShadow};
            transition: transform 0.12s ease, box-shadow 0.12s ease;
          `;

          const inner = document.createElement("div");
          inner.style.cssText = `
            position: relative; width: 100%; height: 100%;
            border-radius: 10.5px; overflow: hidden;
            background: #1a2433;
            box-shadow: inset 0 0 0 1px rgba(255,255,255,${isOwned ? "0.65" : "0.28"});
          `;

          const img = document.createElement("img");
          img.src = `/assets/resources/Avatar/PNG/avatar_${String(av.id).padStart(2, "0")}.png`;
          img.alt = av.name;
          img.loading = "lazy";
          img.style.cssText = `
            width: 100%; height: 100%; object-fit: cover; display: block;
            ${isOwned ? "" : "filter: grayscale(0.28) brightness(0.62);"}
          `;
          inner.appendChild(img);

          if (!isOwned) {
            const lockMask = document.createElement("div");
            lockMask.style.cssText = `
              position: absolute; inset: 0;
              background: rgba(10, 14, 24, 0.44);
              display: flex; align-items: center; justify-content: center;
            `;
            const lockIcon = document.createElement("img");
            lockIcon.src = "/assets/ui/shared/lock.png";
            lockIcon.alt = "Chưa sở hữu";
            lockIcon.style.cssText = `
              width: 30px; height: 30px; object-fit: contain; display: block;
              pointer-events: none;
              filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.7));
            `;
            lockMask.appendChild(lockIcon);
            inner.appendChild(lockMask);
          }

          cell.appendChild(inner);

          if (isOwned && isActive) {
            const ribbon = document.createElement("img");
            ribbon.src = getGlassCornerRibbonDataURL({ variant: "used", size: 68, cornerRadius: 11 });
            ribbon.alt = "Đã dùng";
            ribbon.style.cssText = `
              position: absolute; top: 0; left: 0;
              width: 64%; height: 64%; object-fit: contain;
              pointer-events: none; z-index: 3;
            `;
            cell.appendChild(ribbon);
          }

          cell.onmouseenter = () => { cell.style.transform = "scale(1.06)"; };
          cell.onmouseleave = () => { cell.style.transform = "scale(1)"; };
          cell.onclick = async () => {
            if (!isOwned) {
              statusBar.querySelector("span").innerHTML =
                `<b>${av.name}</b> chưa sở hữu (${Number(av.price_ecoin).toLocaleString("vi-VN")} Ecoin) — bấm <b>Mua thêm</b>!`;
              return;
            }
            if (isActive) return;
            try {
              const r = await fetch(`${SERVER_URL}/users/${uid}/avatars/active`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ avatar_id: av.id }),
              });
              const j = await r.json();
              if (j.success) {
                if (this.player?.user) {
                  this.player.user.active_avatar_id = av.id;
                  setPlayerData(this, this.player);
                }
                if (pd?.user) pd.user.active_avatar_id = av.id;
                this._refreshLobbyAvatar?.(av.id);
                renderAvatarGrid(avatars, ownedIds, av.id);
                statusBar.querySelector("span").innerHTML = `Đã đổi sang <b>${av.name}</b>!`;
              }
            } catch (_) {
              statusBar.querySelector("span").textContent = "Lỗi kết nối khi đổi avatar";
            }
          };
          grid.appendChild(cell);
        });
      };

      fetch(`${SERVER_URL}/users/${uid}/avatars`)
        .then(r => r.json())
        .then(data => {
          if (!data?.success) {
            statusBar.innerHTML = `<span>❌ Không tải được danh sách avatar</span>`;
            return;
          }
          renderAvatarGrid(data.avatars || [], data.owned_ids || [1], data.active_avatar_id || 1);
        })
        .catch(() => {
          if (statusBar) statusBar.innerHTML = `<span>❌ Lỗi kết nối server</span>`;
        });
    };

    const renderContent = () => {
      clearContent();
      if (activeTab === 0)      renderInfoTab();
      else if (activeTab === 1) renderAvatarTab();
      else                      renderHistoryTab();
    };

    drawTabs();
    renderContent();

    objs.forEach(o => { try { o?.setAlpha?.(0); } catch(e){} });
    this.tweens.add({
      targets: objs.filter(o => o?.setAlpha),
      alpha: 1, duration: 200, ease: "Power2.easeOut",
    });
  }
}
