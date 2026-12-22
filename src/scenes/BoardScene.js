import { boardLayout } from "../shared/boardLayout.js";
// =============================================================================
// src/scenes/BoardScene.js — Match Scene Coordinator (Lifecycle + Module Wiring)
// =============================================================================
import PowerDiceSystem   from "./components/PowerDiceSystem.js";
import TarotModalSystem  from "./components/TarotModalSystem.js";
import CharSkillWidget   from "./components/CharSkillWidget.js";
import BoardAbilityVfx, { preloadAbilityImpacts } from "./board/BoardAbilityVfx.js";
import TarotButtonWidget from "./components/TarotButtonWidget.js";
import CardSystem        from "./components/CardSystem.js";
import { SERVER_URL }    from "../config.js";
import { attachLiveOpsSocket } from "../utils/liveOpsClient.js";
import { CHARACTER_SKIN_NAMES } from "../shared/characterCatalog.js";
import { getActiveProfile, getPlayerData } from "../server/utils/playerData.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { getTarotLevel, tarotImagePath, prepareLevelTexture, markLevelTexture, tarotLevelKey, ensureTarotLevelTexture } from "../utils/tarotLevel.js";
import ChatWidget         from "./components/ChatWidget.js";
import PlayerProfilePanel from "./components/PlayerProfilePanel.js";
import voiceChat          from "../utils/voiceChatManager.js";
import { extractEmojiId, showCharacterEmojiBubble } from "../utils/emojiBubble.js";
import { renderAvatarBadge } from "../utils/avatarBadge.js";
import { drawCreamModalPanel } from "../utils/creamPanel.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { getGrayscaleTexture } from "../utils/settingsBar.js";
import { mountBoardDemoSandbox } from "../utils/boardDemoSandbox.js";
import { createMatchChatBar } from "../utils/matchChatBar.js";
import { showMatchResultOverlay, closeMatchResultOverlay } from "../utils/matchResultOverlay.js";
import { ANNOUNCEMENT_ICONS_PATH, registerPhaserGameIconFrames } from "../utils/gameIcons.js";
import { preloadWingAnimation } from "../utils/wingAnimation.js";
import { fetchPlayerWings } from "../utils/playerWings.js";
import {
  playBoardBuySound, playBoardErrSound, playBoardHunterSound,
  playBoardIncreaseSound, playBoardTeacherSound, playBoardSkillSound,
  playBoardBGM, playBoardAnswerSound, playBoardCoinSound, playBoardDiceSound,
  playBoardStartSound, startFootstepSound, stopFootstepSound,
  setupClickSound,
  isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled
} from "../utils/clickSound.js";

import { BoardSocketControllerMethods } from "./board/BoardSocketController.js";
import { BoardVfxManagerMethods } from "./board/BoardVfxManager.js";
import { BoardQuizAndBuildModalsMethods } from "./board/BoardQuizAndBuildModals.js";
import { BoardBankruptcyModalsMethods } from "./board/BoardBankruptcyModals.js";
import { BoardHudAndChatMethods } from "./board/BoardHudAndChat.js";
import { BoardMapAndDiceMethods } from "./board/BoardMapAndDice.js";
import { BoardLoadingScreenMethods } from "./board/BoardLoadingScreen.js";
import { BoardCellInfoModalMethods } from "./board/BoardCellInfoModal.js";

export default class BoardScene extends Phaser.Scene {
  constructor() {
    super("BoardScene");
    this.originalWidth  = 1920;
    this.originalHeight = 1080;
    this.canRoll        = true;
    this.otherPlayers   = {};
    this.characterSkins = new Map();
    this.isMyTurn            = false;
    this.myTurnOrder         = null;
    this.myPlanetColor       = null;
    this.gameRoomId          = null;
    this.gamePlayers         = [];
    this.currentTurnSocketId = null;
    this.currentTurnNumber   = 1;
    this._lastPingRttMs      = null;
    this._pingInterval       = null;
    this._disconnectTicker   = null;

    this.serverClockOffsetMs = 0;
    this.tarotCardsByUserId  = {};
    this.tarotStateByUserId  = {};
    this._tarotUiTimer       = null;
    this._tarotModalObjs     = [];
  }

  init(data) {
    this.gameRoomId = data?.roomData?.id || null;
    if (data?.roomData?.bet_ecoin) this.betEcoin = Number(data.roomData.bet_ecoin);
  }

  preload() {
    this._preloadOverlay = createLoadingOverlay(this, "Đang tải trận đấu...");
    this._onPreloadProgress = (p) => {
      this._preloadOverlay?.updateProgress(p);
    };
    this.load.on("progress", this._onPreloadProgress);

    this.load.image("bg", "./assets/scenes/bg_board_default.jpg");
    preloadWingAnimation(this);
    this.load.image("board_game_icons", ANNOUNCEMENT_ICONS_PATH);
    this.load.once("filecomplete-image-board_game_icons", () => {
      registerPhaserGameIconFrames(this, "board_game_icons");
    });

    // Nạp cấu hình bản đồ theo mùa (ưu tiên snapshot của phòng đang đấu nếu đang reconnect)
    this._activeMapConfig = null;
    const mapRoomParam = this.gameRoomId ? `room_id=${encodeURIComponent(this.gameRoomId)}&` : "";
    if (this.cache.json.exists("map_config_live")) {
      this.cache.json.remove("map_config_live");
    }
    this.load.json("map_config_live", `/api/assets/map-config?${mapRoomParam}t=${Date.now()}`);
    this.load.once("filecomplete-json-map_config_live", (_k, _t, payload) => {
      const m = payload?.active_map;
      if (m) {
        this._activeMapConfig = m;
        if (m.is_custom && m.image_url) {
          const texKey = `bg_custom_${m.version || 0}`;
          if (!this.textures.exists(texKey)) {
            this.load.image(texKey, `${m.image_url}?v=${m.version || 0}`);
          }
        }
      }
    });

    // Mỗi trang phục có một atlas chứa các frame của trận đấu.
    this.characterSkins.clear();
    const queueCharacterAtlas = (character, skin) => {
      if (!this.characterSkins.has(character)) this.characterSkins.set(character, new Set());
      const skins = this.characterSkins.get(character);
      if (!skins.has(skin)) {
        skins.add(skin);
        const atlasKey = `${character}_${skin}_atlas`;
        if (!this.textures.exists(atlasKey)) {
          this.load.atlas(
            atlasKey,
            `./assets/atlases/characters/${character}_${skin}.webp`,
            `./assets/atlases/characters/${character}_${skin}.json`
          );
        }
      }
    };
    for (const [character, skins] of Object.entries(CHARACTER_SKIN_NAMES)) {
      for (const skin of Object.keys(skins)) queueCharacterAtlas(character, Number(skin));
    }
    if (this.cache.json.exists("board_character_skins")) this.cache.json.remove("board_character_skins");
    this.load.json("board_character_skins", "/shop/skins");
    this.load.once("filecomplete-json-board_character_skins", (_key, _type, payload) => {
      for (const skin of payload?.skins || []) {
        const name = skin.character_name;
        const number = Number(skin.skin_number);
        if (/^[A-Za-z][A-Za-z0-9_]{1,47}$/.test(name) && Number.isInteger(number) && number >= 1 && number <= 3) {
          queueCharacterAtlas(name, number);
        }
      }
    });

    for (let i = 1; i <= 6; i++) {
      this.load.image(`dice_${i}`, `./assets/gameplay/dice/normal/dice_${i}.png`);
      this.load.image(`dice_blur_${i}`, `./assets/gameplay/dice/blur/dice_blur_${i}.png`);
    }

    // Nạp cấu hình NPC tùy biến từ Admin Sprite Studio (nếu có)
    this._npcConfig = null;
    if (this.cache.json.exists("npc_config_live")) {
      this.cache.json.remove("npc_config_live");
    }
    this.load.json("npc_config_live", `/api/assets/npc-config?t=${Date.now()}`);
    this.load.once("filecomplete-json-npc_config_live", (_key, _type, payload) => {
      const npcs = payload?.npcs || {};
      this._npcConfig = npcs;

      const tCfg = npcs.teacher;
      if (tCfg?.is_custom && Array.isArray(tCfg.idle_frames) && tCfg.idle_frames.length > 0) {
        const ver = tCfg.version || 0;
        tCfg.idle_frames.forEach((url, i) => {
          const num = String(i).padStart(3, "0");
          const k = `Fantasy_Teacher_custom_${ver}_idle_${num}`;
          if (!this.textures.exists(k)) this.load.image(k, `${url}?v=${ver}`);
        });
      }

      const mCfg = npcs.monster;
      if (mCfg?.is_custom && Array.isArray(mCfg.idle_frames) && mCfg.idle_frames.length > 0) {
        const ver = mCfg.version || 0;
        mCfg.idle_frames.forEach((url, i) => {
          const num = String(i).padStart(3, "0");
          const k = `Fantasy_Monster_custom_${ver}_idle_${num}`;
          if (!this.textures.exists(k)) this.load.image(k, `${url}?v=${ver}`);
        });
        const atkFrames = (Array.isArray(mCfg.attack_frames) && mCfg.attack_frames.length > 0)
          ? mCfg.attack_frames
          : mCfg.idle_frames;
        atkFrames.forEach((url, i) => {
          const num = String(i).padStart(3, "0");
          const k = `Hunter_Greeting_custom_${ver}_${num}`;
          if (!this.textures.exists(k)) this.load.image(k, `${url}?v=${ver}`);
        });
      }

      const trCfg = npcs.treasure;
      if (trCfg?.is_custom && Array.isArray(trCfg.idle_frames) && trCfg.idle_frames.length > 0) {
        const ver = trCfg.version || 0;
        trCfg.idle_frames.forEach((url, i) => {
          const num = String(i).padStart(3, "0");
          const k = `Fantasy_Treasure_custom_${ver}_idle_${num}`;
          if (!this.textures.exists(k)) this.load.image(k, `${url}?v=${ver}`);
        });
      }
    });

    for (let i = 0; i < 18; i++) {
      const num = String(i).padStart(3, "0");
      this.load.image(`Fantasy_Teacher_idle_${num}`,
        `./assets/characters/Fantasy_Teacher/Sage/PNG/PNG Sequences/Idle Blinking/0_Sage_Idle Blinking_${num}.png`);
    }

    // Quái vật ô 28: Devil Leader (Idle Blinking 16 frames + Attacking 10 frames)
    for (let i = 0; i < 16; i++) {
      const num = String(i).padStart(3, "0");
      this.load.image(`Fantasy_Monster_1_idle_${num}`,
        `./assets/characters/Fantasy_Monster/Devil Leader/PNG/PNG Sequences/Front - Idle Blinking/Front - Idle Blinking_${num}.png`);
    }
    for (let i = 0; i < 10; i++) {
      const num = String(i).padStart(3, "0");
      this.load.image(`Hunter_Greeting_${num}`,
        `./assets/characters/Fantasy_Monster/Devil Leader/PNG/PNG Sequences/Front - Attacking/Front - Attacking_${num}.png`);
    }

    this.load.image("treasure",     "./assets/characters/Fantasy_Treasure/PNG/without background/47.png");
    this.load.image("target_arrow", "./assets/gameplay/gps/gps_marker.png");
    this.load.image("orb_orange",   "./assets/gameplay/orbs/resized/orb_orange.png");
    this.load.image("orb_red",      "./assets/gameplay/orbs/resized/orb_red.png");
    this.load.image("orb_blue",     "./assets/gameplay/orbs/resized/orb_blue.png");
    this.load.image("orb_purple",   "./assets/gameplay/orbs/resized/orb_purple.png");
    this.load.image("orb_orange2",  "./assets/gameplay/orbs/resized/orb_orange2.png");
    this.load.image("orb_red2",     "./assets/gameplay/orbs/resized/orb_red2.png");
    this.load.image("orb_blue2",    "./assets/gameplay/orbs/resized/orb_blue2.png");
    this.load.image("orb_purple2",  "./assets/gameplay/orbs/resized/orb_purple2.png");
    this.load.image("coin",         "./assets/ui/shared/coin.png");
    this.load.image("coinm",        "./assets/ui/shared/coinm.png");
    this.load.image("close_btn",    "./assets/ui/shared/close.png");
    this.load.image("close_icon",   "./assets/ui/shared/close.png");
    this.load.image("ls_versus",    "./assets/ui/shared/versus3.png");
    this.load.image("ls_bg_default","./assets/ui/backgrounds/bg_00.png");

    // Fire arrow frames for ô 28 skill effect
    for (let i = 1; i <= 8; i++) {
      const frame = String(i).padStart(2, "0");
      this.load.image(`fire_arrow_${frame}`,
        `./assets/vfx/magic_pack/fire_arrow/fire_arrow_frame_${frame}.png`);
    }

    // Water Ball frames for tax boost effect
    for (let i = 1; i <= 12; i++) {
      const frame = String(i).padStart(2, "0");
      this.load.image(`water_ball_${frame}`,
        `./assets/vfx/magic_pack/water_ball/water_ball_frame_${frame}.png`);
    }
    for (let i = 1; i <= 8; i++) {
      const frame = String(i).padStart(2, "0");
      this.load.image(`fire_ball_${frame}`,
        `./assets/vfx/magic_pack/fire_ball/fire_ball_frame_${frame}.png`);
    }

    // Hoạt ảnh tác động Nước (Water4 - 16 frames) & Lửa/Nổ (flame2 - 16 frames)
    preloadAbilityImpacts(this);

    // Skill icons pack (50 RPG icons)
    for (let i = 1; i <= 50; i++) {
      const key = `skill_icon_${i}`;
      if (!this.textures.exists(key)) this.load.image(key, `./assets/gameplay/skills/${i}.png`);
    }

    this.load.image("chat_btn",        "./assets/ui/lobby/chat.png");
    this.load.image("add_friend",      "./assets/ui/shared/friend.png");
    this.load.image("icon_setting",    "./assets/ui/shared/setting.png");
    this.load.image("icon_sound",      "./assets/ui/shared/sound.png");
    this.load.image("icon_music",      "./assets/ui/shared/music.png");
    this.load.image("icon_mic",        "./assets/ui/shared/microphone.png");
    for (let i = 1; i <= 10; i++) {
      const lv = getTarotLevel(this, i);
      if (prepareLevelTexture(this, `tarot_${i}`, lv)) {
        this.load.image(`tarot_${i}`, `./${tarotImagePath(i, lv, true)}`);
      }
      if (prepareLevelTexture(this, `tarot_large_${i}`, lv)) {
        this.load.image(`tarot_large_${i}`, `./${tarotImagePath(i, lv, false)}`);
      }
    }
    this.load.once("complete", () => {
      for (let i = 1; i <= 10; i++) {
        const lv = getTarotLevel(this, i);
        markLevelTexture(this, `tarot_${i}`, lv);
        markLevelTexture(this, `tarot_large_${i}`, lv);
      }
      if (this._onPreloadProgress) {
        this.load.off("progress", this._onPreloadProgress);
        this._onPreloadProgress = null;
      }
      if (this._preloadOverlay) {
        this._preloadOverlay.destroy();
        this._preloadOverlay = null;
      }
    });
  }

  create(data) {
    const { width, height } = this.scale;

    const playerData = getPlayerData(this);
    if (!playerData) { this.scene.start("LoginScene"); return; }

    setupClickSound(this);
    this.events.once("shutdown", () => this.shutdown());

    this.gameRoomId = data?.roomData?.id || null;
    this._quickDuel = data?.roomData?.quick_duel || null;
    this._rollLimit = Number(data?.roomData?.roll_limit) || 0;
    this._rollCount = 0;
    this._soloDuel = null;
    this._soloClockText = null;
    this._soloClockTimer = null;
    this._intentionalExit = false;
    this._quickGuideTip = null;
    this._quickGuide = null;
    this._quickRoundsText = null;
    if (this._quickDuel && !data?._reconnecting) {
      this.currentIndex = 0;
      try {
        const key = `quick-duel-guide:${playerData.user?.id}`;
        if (!localStorage.getItem(key)) this._quickGuide = { key, shown: new Set() };
      } catch {}
    }
    this.gamePlayers = [];
    this._boardEliminations = new Map();
    this._isIntroRunning = false;
    this._introPlayedOnce = false;
    this._introTimers = [];

    const activeProfile = getActiveProfile(this);
    this.myWingId = activeProfile.active_wing_id;
    this._ownWingFromApi = null;

    if (data?.characterName) {
      this.playerName    = data.name || playerData?.user?.name || "Player";
      this.mySkin        = data.skin ?? activeProfile.skin_id ?? 1;
      this.characterName = data.characterName || activeProfile.characterName || "Dark_Oracle";
    } else {
      this.playerName    = playerData?.user?.name || "Player";
      this.characterName = activeProfile.characterName || "Dark_Oracle";
      this.mySkin        = activeProfile.skin_id || 1;
    }

    const customBgKey = this._activeMapConfig?.is_custom
      ? `bg_custom_${this._activeMapConfig.version || 0}`
      : null;
    const bgTex = (customBgKey && this.textures.exists(customBgKey)) ? customBgKey : "bg";
    const bg = this.add.image(width/2, height/2, bgTex).setDisplaySize(width, height);
    this.minRatio = Math.min(width/this.originalWidth, height/this.originalHeight);
    const minRatio = this.minRatio;

    // ── Loading screen — hiện ngay khi vào, ẩn sau game:init ─────
    this._buildLoadingScreen(width, height, data);

    // Fallback: nếu sau 15s game:init vẫn chưa về thì tự ẩn (dùng setTimeout native tránh throttle)
    this._loadingFallbackTimer = setTimeout(() => {
      this._hideLoadingScreen();
    }, 15000);

    this._isDemoMode = Boolean(data?.demoMode);
    this._demoRecovering = false;
    this._demoRecoverAttempts = 0;
    if (this._demoRecoveryTimer) {
      clearTimeout(this._demoRecoveryTimer);
      this._demoRecoveryTimer = null;
    }
    if (this._isDemoMode) {
      // Nếu trận demo hết hạn lúc đang tải ngầm (tab nền) hoặc server vừa restart -> tự khởi tạo lại trận mới thay vì treo ở "- LƯỢT"
      this._demoRecoveryTimer = setTimeout(() => {
        this._demoRecoveryTimer = null;
        if (this.scene?.isActive?.() && this._isDemoMode && !this._hasMatchSnapshot) {
          this._recoverDemoMatchIfNeeded?.("startup_timeout");
        }
      }, 5000);
    }
    const saved = this._isDemoMode ? null : localStorage.getItem("gameState");
    if (saved) { try { this.currentIndex = JSON.parse(saved).currentIndex||0; } catch(e){} }
    this.currentIndex = this._isDemoMode ? 0 : this.currentIndex || 0;

    const token = playerData?.token;
    this.socket = io(SERVER_URL, {
      transports:['websocket','polling'],
      reconnection:true,
      reconnectionAttempts:10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout:20000,
      auth:{ token }
    });
    attachLiveOpsSocket(this.socket);
    if (this._isDemoMode) {
      mountBoardDemoSandbox(this);
    }

    // ── Flag reconnect (vào lại từ ván đang dở) ───────────────────
    this._isReconnecting = !!(data?._reconnecting);
    this._hasMatchSnapshot = false;

    this.socket.on("connect", () => {
      this.socket.emit("join", {
        room_id:       this.gameRoomId,
        name:          playerData?.user?.name || "Player",
        user_id:       playerData?.user?.id,
        characterName: this.characterName || "Dark_Oracle",
        skin:          this.mySkin || 1
      });
      if (this.gameRoomId) {
        // Bắt đầu đo Ping real-time (3s/lần)
        this._startPingMonitor?.();
        if (this._isReconnecting || this._hasMatchSnapshot || this._isDemoMode) {
          this.socket.emit("game:request_state", { room_id: this.gameRoomId });
        } else {
          this.socket.emit("game:load_progress", { room_id: this.gameRoomId, progress: 100 });
          this.socket.emit("game:client_ready", { room_id: this.gameRoomId });
        }
      }
    });

    // Xử lý mất kết nối trong ván — tự động thử lại
    this.socket.on("disconnect", (reason) => {
      console.warn("⚠ Socket disconnect trong ván:", reason);
      this._isReconnecting = true;
      this.canRoll = false;
      this._stopTurnRollTimer();
      this._showReconnectingIndicator();
    });
    this._onReconnectFailed = () => {
      console.error("❌ Reconnect failed");
      this._hideReconnectingIndicator();
      this._showAlert("Mất kết nối - vui lòng reload trang", "#ff4444", 5000);
    };
    this.socket.io.on("reconnect_failed", this._onReconnectFailed);

    this.setupSocketEvents();

    // ── GAME CHAT ─────────────────────────────────────────────────
    this._buildGameChat(width, height);
    this.boardPath = [
      { index:0,  x:0.24,  y:0.59,  hw:0.022, hh:0.018, name:"START",   type:"skill" },
      { index:1,  x:0.304, y:0.62,  hw:0.027, hh:0.0266,name:"Cell 1",  type:"land"  },
      { index:2,  x:0.355, y:0.63,  hw:0.0199,hh:0.0149,name:"Cell 2",  type:"land"  },
      { index:3,  x:0.402, y:0.61,  hw:0.0115,hh:0.007, name:"Cell 3",  type:"land"  },
      { index:4,  x:0.447, y:0.597, hw:0.023, hh:0.0196,name:"Cell 4",  type:"land"  },
      { index:5,  x:0.487, y:0.626, hw:0.0248,hh:0.0266,name:"Cell 5",  type:"land"  },
      { index:6,  x:0.52,  y:0.662, hw:0.0256,hh:0.0297,name:"Cell 6",  type:"land"  },
      { index:7,  x:0.566, y:0.69,  hw:0.0256,hh:0.0235,name:"Cell 7",  type:"land"  },
      { index:8,  x:0.621, y:0.695, hw:0.0212,hh:0.0133,name:"Cell 8",  type:"land"  },
      { index:9,  x:0.68,  y:0.665, hw:0.022, hh:0.018, name:"Cell 9",  type:"skill" },
      { index:10, x:0.732, y:0.634, hw:0.022, hh:0.018, name:"Cell 10", type:"land"  },
      { index:11, x:0.767, y:0.592, hw:0.020, hh:0.017, name:"Cell 11", type:"land"  },
      { index:12, x:0.8,   y:0.557, hw:0.020, hh:0.017, name:"Cell 12", type:"land"  },
      { index:13, x:0.834, y:0.518, hw:0.018, hh:0.016, name:"Cell 13", type:"land"  },
      { index:14, x:0.86,  y:0.47,  hw:0.0102,hh:0.018, name:"Cell 14", type:"land"  },
      { index:15, x:0.847, y:0.415, hw:0.0225,hh:0.025, name:"Cell 15", type:"land"  },
      { index:16, x:0.809, y:0.39,  hw:0.0212,hh:0.0157,name:"Cell 16", type:"land"  },
      { index:17, x:0.765, y:0.409, hw:0.0225,hh:0.0227,name:"Cell 17", type:"land"  },
      { index:18, x:0.72,  y:0.425, hw:0.022, hh:0.018, name:"Cell 18", type:"skill" },
      { index:19, x:0.67,  y:0.43,  hw:0.0212,hh:0.0196,name:"Cell 19", type:"land"  },
      { index:20, x:0.635, y:0.405, hw:0.0217,hh:0.0227,name:"Cell 20", type:"land"  },
      { index:21, x:0.607, y:0.372, hw:0.0212,hh:0.0282,name:"Cell 21", type:"land"  },
      { index:22, x:0.594, y:0.325, hw:0.019, hh:0.025, name:"Cell 22", type:"land"  },
      { index:23, x:0.583, y:0.277, hw:0.0111,hh:0.0149,name:"Cell 23", type:"land"  },
      { index:24, x:0.574, y:0.230, hw:0.0181,hh:0.0235,name:"Cell 24", type:"land"  },
      { index:25, x:0.541, y:0.198, hw:0.0212,hh:0.0211,name:"Cell 25", type:"land"  },
      { index:26, x:0.501, y:0.189, hw:0.019, hh:0.0125,name:"Cell 26", type:"land"  },
      { index:27, x:0.46,  y:0.198, hw:0.0119,hh:0.0078,name:"Cell 27", type:"land"  },
      { index:28, x:0.416, y:0.212, hw:0.022, hh:0.018, name:"Cell 28", type:"skill" },
      { index:29, x:0.374, y:0.234, hw:0.018, hh:0.015, name:"Cell 29", type:"land"  },
      { index:30, x:0.335, y:0.261, hw:0.0248,hh:0.0235,name:"Cell 30", type:"land"  },
      { index:31, x:0.304, y:0.294, hw:0.018, hh:0.016, name:"Cell 31", type:"land"  },
      { index:32, x:0.289, y:0.343, hw:0.0199,hh:0.0235,name:"Cell 32", type:"land"  },
      { index:33, x:0.32,  y:0.382, hw:0.0239,hh:0.0219,name:"Cell 33", type:"land"  },
      { index:34, x:0.336, y:0.431, hw:0.0141,hh:0.0164,name:"Cell 34", type:"land"  },
      { index:35, x:0.314, y:0.476, hw:0.0261,hh:0.0227,name:"Cell 35", type:"land"  },
      { index:36, x:0.274, y:0.52,  hw:0.0261,hh:0.0258,name:"Cell 36", type:"land"  },
    ];

    // Dùng tọa độ thuộc bản đồ của trận hiện tại
    if (this._activeMapConfig?.board_path?.length) {
      this.boardPath = this._activeMapConfig.board_path.map(c => ({ ...c }));
    }

    this.mapLayout = boardLayout(this.boardPath);
    this.createLandTiles(minRatio);
    this.createBloodyAnimation();

    // this.debugAllCells(minRatio);

this.input.keyboard.on("keydown-T", () => {
  console.log("TEST ô 24");

  const cell = this.boardPath[24];
  if (!cell || !this.player) return;
  this.currentIndex = 24;
  const x = cell.x * this.scale.width;
  const y = cell.y * this.scale.height;

  this.player.setPosition(x, y);
  this.shadow?.setPosition(x, y + 5);
  this.playerNameText?.setPosition(x, y - 140 * this.minRatio);

  this._startDarkMapEffect();
  // this._showSkillPanel({
  //   title: "PHÁ HỦY",
  //   text: "TEST hiệu ứng ô 24",
  //   icon: "orb_red"
  // });
});

this.input.keyboard.on("keydown-Y", () => {
  console.log("TEST ô 14");

  const cell = this.boardPath[14];
  if (!cell || !this.player) return;
  this.currentIndex = 14;
  const x = cell.x * this.scale.width;
  const y = cell.y * this.scale.height;

  this.player.setPosition(x, y);
  this.shadow?.setPosition(x, y + 5);
  this.playerNameText?.setPosition(x, y - 140 * this.minRatio);

  this._startDarkMapEffect();
  // this._showSkillPanel({
  //   title: "PHÁ HỦY",
  //   text: "TEST hiệu ứng ô 24",
  //   icon: "orb_red"
  // });
});


    // NPC: Quái vật tại ô 28 (hỗ trợ custom sprite & scale từ Admin Sprite Studio)
    const mCfgSpawn = this._npcConfig?.monster;
    const mKey0 = (mCfgSpawn?.is_custom && this.textures.exists(`Fantasy_Monster_custom_${mCfgSpawn.version || 0}_idle_000`))
      ? `Fantasy_Monster_custom_${mCfgSpawn.version || 0}_idle_000`
      : "Fantasy_Monster_1_idle_000";
    const mScaleMult = Number(mCfgSpawn?.scale) || 1;
    const c28 = this.boardPath[this.mapLayout.monster];
    const hx = c28.x * width;
    const tileY = c28.y * height + 2 * minRatio;
    const hy = tileY + 25 * minRatio;
    this.bloody = this.add.sprite(hx, hy, mKey0)
      .setScale(0.315 * mScaleMult * minRatio).setOrigin(0.5, 0.85).setDepth(6);
    this.bloodyBaseScale = 0.315 * mScaleMult * minRatio;
    this.bloodyBaseDepth = 6;
    this.bloody.play("Bloody_Alchemist_1_idle");
    this.createCharacterAura(hx, tileY - 10 * minRatio, minRatio,[0x4a6cff,0x4a6cff,0x2f4fd1,0x4a6cff,0x6688ff,0x1b2f75],0x050816);
    this.createLightningAura(hx, tileY, minRatio);
    this.add.ellipse(hx, tileY, 44*minRatio, 18*minRatio, 0x000000, 0.35).setDepth(5);

    // NPC: Teacher tại ô 18 (hỗ trợ custom sprite & scale từ Admin Sprite Studio)
    const tCfgSpawn = this._npcConfig?.teacher;
    const tKey0 = (tCfgSpawn?.is_custom && this.textures.exists(`Fantasy_Teacher_custom_${tCfgSpawn.version || 0}_idle_000`))
      ? `Fantasy_Teacher_custom_${tCfgSpawn.version || 0}_idle_000`
      : "Fantasy_Teacher_idle_000";
    const tScaleMult = Number(tCfgSpawn?.scale) || 1;
    const c18 = this.boardPath[this.mapLayout.teacher];
    const tx=c18.x*(width-4), ty=c18.y*(height-17);
    this.teacher = this.add.sprite(tx, ty, tKey0)
      .setScale(0.22 * tScaleMult * minRatio).setOrigin(0.5,0.8).setDepth(6);
    this.teacher.play("Fantasy_Teacher_idle");
    this.createCharacterAura(tx,ty,minRatio,[0xffdd00,0xffdd00,0xffaa00,0xffdd00,0xffee55,0xcc8800],0x1a0e00);
    this.createLightningAura(tx, ty+18*minRatio, minRatio);
    this.add.ellipse(tx, ty+19*minRatio, 35*minRatio, 16*minRatio, 0x000000, 0.35).setDepth(5);

    // NPC: Treasure tại ô 9 (hỗ trợ custom ảnh tĩnh hoặc hoạt ảnh nhiều frame từ Admin Studio)
    const trCfgSpawn = this._npcConfig?.treasure;
    const trVer = trCfgSpawn?.version || 0;
    const trCustomKey0 = `Fantasy_Treasure_custom_${trVer}_idle_000`;
    const trUseCustom = !!(trCfgSpawn?.is_custom && this.textures.exists(trCustomKey0));
    const trScaleMult = Number(trCfgSpawn?.scale) || 1;
    const c9 = this.boardPath[this.mapLayout.chest];
    const trx=c9.x*(width-5), try_=c9.y*(height-7);
    if (trUseCustom && this.anims.exists("Fantasy_Treasure_custom_idle")) {
      this.treasure = this.add.sprite(trx, try_, trCustomKey0)
        .setScale(0.18 * trScaleMult * minRatio).setOrigin(0.5, 0.8).setDepth(6);
      this.treasure.play("Fantasy_Treasure_custom_idle");
    } else {
      this.treasure = this.add.image(trx, try_, trUseCustom ? trCustomKey0 : "treasure")
        .setScale(0.18 * trScaleMult * minRatio).setOrigin(0.5, 0.8).setDepth(6);
    }
    this.add.ellipse(trx, try_+5, 35*minRatio, 14*minRatio, 0x000000, 0.35).setDepth(5);
    for (let i=0;i<4;i++)
      this.spawnLightningBolt(trx,try_+16*minRatio,minRatio,38*minRatio,13*minRatio,1800,(i/4)*Math.PI*2,0xffaa00,0xffdd55,0xffcc00);
    this.tweens.add({ targets:this.treasure, y:try_-4, duration:1200, yoyo:true, repeat:-1, ease:"Sine.easeInOut" });

    if (typeof window !== "undefined" && window.location.search.includes("debug=1")) {
      this.enableCoordinateDebug();
    }
    this.createAllAnimations();
    this.initPlayer(minRatio);
    const boardActor = this.player;
    if (playerData?.user?.id) {
      fetchPlayerWings(playerData.user.id).then(({ active_wing_id }) => {
        if (!boardActor.scene || this.player !== boardActor) return;
        this._ownWingFromApi = Number(active_wing_id || 0);
        this._setSpriteWing(boardActor, this._ownWingFromApi);
      }).catch(() => {});
    }
    this.createDiceAnimations();
    this.createDiceSprite(minRatio);
    this.createUI(minRatio);

    // PowerDice — gắn callback để nhận yêu cầu tung
    this.powerDice = new PowerDiceSystem(this);
    this.powerDice.create(minRatio);

    // ── Tarot Modal System ──
    this.tarotModal = new TarotModalSystem(this);

    // ── Card System (turn-based cooldown + effect logic) ──
    this.cardSystem = new CardSystem(this);
    this.cardSystem.on('card:cooldown_tick', ({ userId }) => {
      this._refreshPlayerTarotCooldownByUserId(userId);
    });

    // ── Tarot Button Widget ──
    this.tarotBtn = new TarotButtonWidget(this, this.tarotModal);
    this.tarotBtn.create(minRatio);

    // ── Character Skill Widget ──
    this.charSkillWidget = new CharSkillWidget(this);
    this.abilityVfx = new BoardAbilityVfx(this);
    this._showSkillToast = (msg) => this._showToast(msg, "#ffe066", 2400);

    // Target arrow
    this.targetArrow = this.add.image(0,0,"target_arrow")
      .setVisible(false).setDepth(20).setOrigin(0.5,1).setScale(1*minRatio);
    this.targetArrowTween = null;

    // Keyboard handler — chỉ Space để bắt đầu giữ, R để reset, F9 mở thanh Demo
    this.input.keyboard.on("keydown-SPACE", () => this.handleSpacePress());
    this.input.keyboard.on("keyup-SPACE",   () => this.handleSpaceRelease());
    this.input.keyboard.on("keydown-R",     () => this.resetPlayer());

    if (this._onDemoKeyDown) window.removeEventListener("keydown", this._onDemoKeyDown);
    this._onDemoKeyDown = (e) => {
      if (this._isDemoMode && e.key === "F9" && !e.repeat && !document.querySelector("#cp-demo-dialog[open]") &&
          !e.target?.closest?.("input, textarea, select, [contenteditable]")) {
        e.preventDefault();
        this._toggleDemoPanel();
      }
    };
    window.addEventListener("keydown", this._onDemoKeyDown);
  }

  shutdown() {
    this.abilityVfx?.destroy();
    this.abilityVfx = null;
    // Dừng nhạc nền board & xóa intro timers
    try { this.sound.get("board_bgm")?.stop(); } catch(e) {}
    try {
      this.game.canvas.style.filter = "";
      this.game.canvas.style.transition = "";
    } catch(e) {}
    if (this._onDemoKeyDown) {
      window.removeEventListener("keydown", this._onDemoKeyDown);
      this._onDemoKeyDown = null;
    }
    this._closeDemoPanel();
    this._closeCellInfoModal?.();
    this.tarotModal?.close();
    this.charSkillWidget?.closeFateChoice();
    this._profilePanel?.destroy();
    this._profilePanel = null;
    if (this._skillHideTimer) {
      try { this._skillHideTimer.remove(false); } catch (e) {}
      this._skillHideTimer = null;
    }
    this._skillObjs?.forEach(o => { try { o?.destroy(); } catch (e) {} });
    this._skillObjs = [];
    this._miniEventLogObjs?.forEach(o => { try { o?.destroy(); } catch (e) {} });
    this._miniEventLogObjs = [];
    (this._introTimers || []).forEach(id => clearTimeout(id));
    this._introTimers = [];
    this._isIntroRunning = false;
    this._stopTurnRollTimer();
    this._stopPingMonitor?.();
    if (this._disconnectTicker) {
      clearInterval(this._disconnectTicker);
      this._disconnectTicker = null;
    }
    this._loadingFallbackTimer && clearTimeout(this._loadingFallbackTimer);
    this._loadingFallbackTimer = null;
    if (this._demoRecoveryTimer) {
      clearTimeout(this._demoRecoveryTimer);
      this._demoRecoveryTimer = null;
    }
    this._demoRecovering = false;
    if (this._onGameChatMsg) {
      this.socket?.off("chat:game:message", this._onGameChatMsg);
      this._onGameChatMsg = null;
    }
    if (this._onGameChatHist) {
      this.socket?.off("chat:game:history", this._onGameChatHist);
      this._onGameChatHist = null;
    }
    this._gameChatBadgeG = null;
    this._gameChatBadgeTxt = null;
    this._gameChatHistory = [];
    this._gameChatUnread = 0;
    this._destroyGameChatPanel();
    this._matchChatBar?.destroy();
    this._matchChatBar = null;
    this._hideAfkReclaimBanner();
    this._clearBankruptcyUI();
    this._clearBankruptcyResult();
    this._closeQuickGuide();
    this._matchResultOverlay?.destroy?.();
    closeMatchResultOverlay();
    this._matchResultOverlay = null;
    if (this._unsubVoiceHud) { try { this._unsubVoiceHud(); } catch {} this._unsubVoiceHud = null; }
    if (this._unsubVoiceErr) { try { this._unsubVoiceErr(); } catch {} this._unsubVoiceErr = null; }
    voiceChat.leave();
    this._gameChatBtnObjs?.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._gameChatBtnObjs = [];
    if (this.socket) {
      try {
        this.socket.io.off("reconnect_failed", this._onReconnectFailed);
        this.socket.removeAllListeners();
        this.socket.disconnect();
      } catch (e) {}
      this.socket = null;
    }
    // Chỉ xóa session reconnect khi người dùng chủ động thoát (flag _intentionalExit = true)
    // Không xóa khi trang bị reload/unload — để SplashScene có thể reconnect
    if (this._intentionalExit && !this._isDemoMode) {
      try { localStorage.removeItem("activeGame"); } catch(e) {}
    }
  }
}

Object.assign(
  BoardScene.prototype,
  BoardSocketControllerMethods,
  BoardVfxManagerMethods,
  BoardQuizAndBuildModalsMethods,
  BoardBankruptcyModalsMethods,
  BoardHudAndChatMethods,
  BoardMapAndDiceMethods,
  BoardLoadingScreenMethods,
  BoardCellInfoModalMethods
);
