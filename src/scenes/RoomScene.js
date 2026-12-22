import { getActiveProfile } from "../server/utils/playerData.js";
import { preloadWingAnimation } from "../utils/wingAnimation.js";
import { SERVER_URL } from "../config.js";
import { attachLiveOpsSocket } from "../utils/liveOpsClient.js";
import ChatWidget from "./components/ChatWidget.js";
import { showCharacterEmojiBubble } from "../utils/emojiBubble.js";
import PlayerProfilePanel from "./components/PlayerProfilePanel.js";
import voiceChat from "../utils/voiceChatManager.js";
import { setupClickSound, playOutSound, isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled } from "../utils/clickSound.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawCreamBoxPanel, drawCreamModalPanel, applyFolderTabStyle } from "../utils/creamPanel.js";
import { showGameToast } from "../utils/gameNotice.js";
import { getGrayscaleTexture } from "../utils/settingsBar.js";

import { RoomSlotRendererMethods } from "./room/RoomSlotRenderer.js";
import { RoomModalsAndHudMethods } from "./room/RoomModalsAndHud.js";
import { preloadForestDuel } from "./roomList/ForestDuelArt.js";

export default class RoomScene extends Phaser.Scene {
  constructor() {
    super("RoomScene");
    this.roomData   = null;
    this._slots     = [];
    this._countdownTimer = null;
    this.socket = null;
    this.players = [];       // Array slot, index = slot_index, value = player | null
    this.isHost = false;
    this._allReadyStatus = { all_ready: false, ready_count: 0, total: 0 };
    this._startBtnRef = null; // tham chiếu nút Bắt Đầu để enable/disable
  }

  handleReconnect() {
    console.log("🔄 RoomScene: Handling reconnect...");
    
    if (!this.socket || !this.roomData?.id) {
      console.warn("⚠️ Cannot reconnect - no socket or room ID");
      return;
    }

    const roomId = this.roomData.id;

    // Nếu socket đã connected → force rejoin room
    if (this.socket.connected) {
      console.log("✅ Socket connected - rejoining room", roomId);
      const playerData = JSON.parse(localStorage.getItem("playerData") || "{}");
      
      this.socket.emit("room:join", {
        room_id: roomId,
        user_id: playerData?.user?.id,
        name: playerData?.user?.name || "Player"
      });
    } else {
      // Socket chưa connected → force reconnect
      console.log("⚠️ Socket disconnected - attempting reconnect");
      this.socket.connect();
    }
  }

  init(data) {
    console.log("🎮 RoomScene init data:", JSON.stringify(data));
    const raw = data?.roomData || {
      id: 167, bet: 5000000, playing: false, players: 1,
      password: false, match_mode: "solo_4"
    };

    // bet_ecoin (server DB) hoặc bet (đã map từ RoomListScene)
    // Dùng parseInt để tránh BigInt/string gây NaN
    const betRaw = raw.bet ?? raw.bet_ecoin ?? raw.betEcoin ?? 0;
    const betNum = parseInt(String(betRaw), 10);
    const bet    = isNaN(betNum) ? 0 : betNum;

    console.log("💰 bet raw:", betRaw, "→ parsed:", bet);

    this.roomData = {
      ...raw,
      bet,
      id:         raw.id,
      match_mode: raw.match_mode || "solo_4",
      password:   raw.is_private || raw.password || false,
    };

    const mode = this.roomData.match_mode || "solo_4";
    this._matchMode  = mode;
    this._isTeam     = mode === "team_2v2";
    this._maxPlayers = mode === "solo_2" ? 2
                    : mode === "solo_3" ? 3
                    : 4;

    // Khởi tạo mảng slot rỗng
    this.players = Array(this._maxPlayers).fill(null);
  }

  preload() {
    preloadForestDuel(this);
    preloadWingAnimation(this);
    this.load.image("bg_room",       "assets/scenes/bg_common_frame.png");
    this.load.image("map1",          "assets/scenes/bg_room_preview.png");
    if (!this.textures.exists("close_btn")) this.load.image("close_btn", "assets/ui/shared/close.png");
    this.load.image("coin",          "assets/ui/shared/coin.png");
    this.load.image("user_fill",     "assets/ui/shared/user0.png");
    this.load.image("user_empty",    "assets/ui/shared/user1.png");
    this.load.image("back",          "assets/ui/shared/return.png");
    this.load.image("icon_question", "assets/ui/shared/question.png");
    if (!this.textures.exists("room_host_leave_question")) {
      this.load.image("room_host_leave_question", "assets/ui/shared/question-orange.png");
    }
    this.load.image("icon_reload",   "assets/ui/shared/reload.png");
    this.load.image("avatar_default","assets/ui/shared/user0.png");
    this.load.image("icon_info",     "assets/ui/shared/info.png");
    this.load.image("icon_setting",  "assets/ui/shared/setting.png");
    this.load.image("icon_sound",    "assets/ui/shared/sound.png");
    this.load.image("icon_music",    "assets/ui/shared/music.png");
    this.load.image("icon_mic",      "assets/ui/shared/microphone.png");
    this.load.image("versus2",       "assets/ui/shared/versus3.png");
    this.load.image("author",        "assets/ui/shared/author.png");
    this.load.image("add_friend",    "assets/ui/shared/friend.png");
    this.load.image("icon_kick",     "assets/ui/shared/kick.png");
    this.load.image("icon_lock",     "assets/ui/shared/lock.png");
    this.load.image("icon_cup",      "assets/ui/shared/cup.png");
    this.load.image("slot_shadow",   "assets/ui/shared/shadow.png");
    
    // Pre-load idle frames của người chơi hiện tại từ localStorage
    const activeProfile = getActiveProfile(this);
    const myCharName = activeProfile.characterName;
    const mySkinId   = activeProfile.skin_id;
    this._myCharName = myCharName;
    this._mySkinId   = mySkinId;

    if (myCharName) {
      const image = myCharName + "_" + mySkinId;
      for (let i = 0; i < 18; i++) {
        const num  = String(i).padStart(3, "0");
        const key  = `${myCharName}_${mySkinId}_idle_${num}`;
        const path = `assets/characters/${myCharName}/${image}/PNG/PNG Sequences/Idle Blinking/0_${myCharName}_Idle Blinking_${num}.png`;
        if (!this.textures.exists(key)) {
          this.load.image(key, path);
        }
      }
    }

    // Pre-load background của mình từ localStorage
    const playerData = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const myBgId   = playerData?.user?.active_bg_id || playerData?.active_bg_id;
    const myBgs    = playerData?.backgrounds || [];
    if (myBgId) {
      const bgKey  = `bg_${myBgId}`;
      const bgData = myBgs.find(b => Number(b.background_id || b.id) === Number(myBgId));
      const rawBgPath = bgData?.image_path;
      const bgPath = rawBgPath
        ? (rawBgPath.startsWith("assets/") ? rawBgPath : `assets/ui/backgrounds/${rawBgPath}`)
        : null;
      if (bgPath && !this.textures.exists(bgKey)) {
        this.load.image(bgKey, bgPath);
      }
      this._myBgId   = myBgId;
      this._myBgPath = bgPath || null;
    }
  }

  create() {
    const { width, height } = this.scale;
    setupClickSound(this);

    // PHẢI khởi tạo trước để _rebuildBottomPanel không crash
    this._bottomPanelGroup = [];
    this._slots = [];

    const bg = this.add.image(width / 2, height / 2, "bg_room");
    bg.setScale(Math.max(width / bg.width, height / bg.height));

    this._buildStarfield(width, height);
    this._buildTopBar(width, height);

    if (this._isTeam) {
      this._buildVsBanner(width / 2, height * 0.35);
    }

    // Render slots rỗng ngay để thấy layout
    this._rebuildPlayerSlots();

    this._buildHostStatus(width, height);
    this._buildBottomPanel(width, height);
    this._buildChatLog(width, height);

    // Kết nối socket SAU khi build UI
    this.setupSocket();

    // Preload ngầm bản đồ & xúc xắc vào HTTP cache trình duyệt trong lúc chờ sẵn sàng
    this._prewarmMatchAssets();
  }

  _prewarmMatchAssets() {
    try {
      const urls = [
        "./assets/scenes/bg_board_default.jpg",
        "./assets/gameplay/dice/normal/dice_1.png",
        "./assets/gameplay/dice/normal/dice_6.png",
      ];
      urls.forEach((u) => { const img = new Image(); img.src = u; });
      fetch(`/api/assets/map-config?t=${Date.now()}`)
        .then(r => r.ok ? r.json() : null)
        .then(cfg => {
          const m = cfg?.active_map;
          if (m?.is_custom && m?.image_url) {
            const img = new Image();
            img.src = `${m.image_url}?v=${m.version || 0}`;
          }
        })
        .catch(() => {});
    } catch (_) {}
  }

  setupSocket() {
    const playerData = this.registry.get("playerData")
      || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");

    console.log("🔑 Token found:", !!token, "| Room ID:", this.roomData?.id);

    if (!token) {
      console.error("No token found");
      this._showAlert("Bạn chưa đăng nhập!");
      return;
    }

    this.socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      auth: { token }
    });
    attachLiveOpsSocket(this.socket);

    this.socket.on("connect", () => {
      console.log("✅ Socket connected:", this.socket.id);
      console.log("📦 Full roomData:", JSON.stringify(this.roomData));
      const roomId = this.roomData?.id ?? this.roomData?.room_id;
      console.log("📤 room:join room_id:", roomId, "type:", typeof roomId);
      if (!roomId) {
        console.error("❌ room_id undefined!");
        this._showAlert("Lỗi: room_id không xác định!\n" + JSON.stringify(this.roomData));
        return;
      }
      this.socket.emit("room:join", {
        room_id: roomId,
        password: this.roomData?.enteredPassword ?? null
      });
    });

    this.socket.on("connect_error", (err) => {
      console.error("❌ Socket connect error:", err.message);
      this._showAlert("Không thể kết nối server!\n" + err.message);
    });

    this.socket.on("room:error", (data) => {
      console.error("❌ room:error from server:", data.message);
      const msg = data.message || "Có lỗi xảy ra";
      showGameToast(this, msg, {
        variant: "error",
        duration: 2200,
        depth: 350,
        onComplete: () => {
          if (!this._hasJoined) {
            this.socket.disconnect();
            this.scene.start("RoomListScene");
          }
        },
      });
    });

    // ── Nhận danh sách phòng đầy đủ khi mới vào ──────────────────────
    this.socket.on("room:players", (data) => {
      this._hasJoined = true;
      console.log("📥 room:players received:", JSON.stringify(data));
      this.players = Array(this._maxPlayers).fill(null);
      data.players.forEach(p => {
        const slot = p.slot_index ?? 0;
        if (slot < this._maxPlayers) this.players[slot] = p;
      });
      this.isHost = data.players.find(p => p.socket_id === this.socket.id)?.is_host || false;
      console.log("👥 Players:", this.players.map(p => p ? `${p.name}(${p.character_name},skin${p.skin_id},slot${p.slot_index})` : "empty"));
      console.log("👑 isHost:", this.isHost);
      // Preload skin của tất cả players rồi mới rebuild
      this._preloadPlayerSkins(data.players, () => {
        this._rebuildPlayerSlots();
        this._rebuildBottomPanel();
        // Khởi tạo chat sau khi socket đã join room thành công
        if (!this._chatWidget) this._rebuildChatWidget();
      });
    });

    // ── Người mới vào ────────────────────────────────────────────────
    this.socket.on("room:player_joined", (player) => {
      const slot = player.slot_index ?? this._findFreeSlot();
      if (slot !== -1 && slot < this._maxPlayers) {
        this.players[slot] = player;
      }
      this._preloadPlayerSkins([player], () => {
        this._rebuildPlayerSlots();
      });
      this._showToast(`${player.name} đã vào phòng`);
    });

    // ── Người rời ────────────────────────────────────────────────────
    this.socket.on("room:player_left", (data) => {
      const slot = data.slot_index;
      if (slot !== undefined && slot < this._maxPlayers) {
        this.players[slot] = null;
      } else {
        // fallback: tìm theo socket_id
        const idx = this.players.findIndex(p => p?.socket_id === data.socket_id);
        if (idx !== -1) this.players[idx] = null;
      }
      this._rebuildPlayerSlots();
      this._rebuildBottomPanel();
    });

    // ── Cập nhật trạng thái sẵn sàng ─────────────────────────────────
    this.socket.on("room:player_ready", (data) => {
      const player = this._findPlayerBySocketId(data.socket_id);
      if (player) {
        player.is_ready = data.is_ready;
        this._rebuildPlayerSlots();
        this._rebuildBottomPanel();
      }
    });

    // ── Đổi slot ─────────────────────────────────────────────────────
    this.socket.on("room:slots_swapped", (data) => {
      const { socket_id_a, slot_a, socket_id_b, slot_b } = data;

      const playerA = this._findPlayerBySocketId(socket_id_a);
      const playerB = socket_id_b ? this._findPlayerBySocketId(socket_id_b) : null;

      // Xóa khỏi slot cũ
      if (playerA) {
        const oldIdxA = this.players.findIndex(p => p?.socket_id === socket_id_a);
        if (oldIdxA !== -1) this.players[oldIdxA] = null;
      }
      if (playerB) {
        const oldIdxB = this.players.findIndex(p => p?.socket_id === socket_id_b);
        if (oldIdxB !== -1) this.players[oldIdxB] = null;
      }

      // Đặt vào slot mới
      if (playerA && slot_a < this._maxPlayers) {
        if (playerA) playerA.slot_index = slot_a;
        this.players[slot_a] = playerA;
      }
      if (playerB && slot_b < this._maxPlayers) {
        if (playerB) playerB.slot_index = slot_b;
        this.players[slot_b] = playerB;
      }

      this._rebuildPlayerSlots();
    });

    this.socket.on("room:kicked", (data) => {
      this._showNotice?.(data?.message || "Bạn đã bị chủ phòng mời ra khỏi phòng.");
      this.time.delayedCall(650, () => {
        if (this.scene?.isActive?.()) this.scene.start("LobbyScene");
      });
    });

    // ── Yêu cầu đổi chỗ (người nhận thấy popup) ────────────────────
    this.registry.set("currentRoomId", this.roomData?.id || null);

    this.socket.on("room:join_requested", (data) => {
      this._showConfirm(
        "Xin Vào Phòng",
        `${data.requester_name || "Người chơi"} muốn xin vào phòng của bạn`,
        () => {
          this.socket.emit("room:respond_join_request", {
            room_id: data.room_id, requester_id: data.requester_id, accept: true
          });
        },
        () => {
          this.socket.emit("room:respond_join_request", {
            room_id: data.room_id, requester_id: data.requester_id, accept: false
          });
        }
      );
    });
    this.socket.on("room:invite_sent",  (d) => this._showNotice?.(d?.message || "Đã gửi lời mời!"));
    this.socket.on("room:invite_error", (d) => this._showNotice?.(d?.message || "Không gửi được lời mời!"));

    this.socket.on("room:swap_request", (data) => {
      const { from_socket_id, from_name } = data;

      if (this._swapPromptUi) {
        this.socket.emit("room:swap_response", { from_socket_id, accepted: false });
        return;
      }

      this._showSwapPromptMini(
        `${from_name} muốn đổi chỗ với bạn`,
        () => {
          this.socket.emit("room:swap_response", { from_socket_id, accepted: true });
        },
        () => {
          this.socket.emit("room:swap_response", { from_socket_id, accepted: false });
        }
      );
    });

    // ── Đang chờ xác nhận ────────────────────────────────────────────
    this.socket.on("room:swap_pending", (data) => {
      this._showToast(`Đang chờ ${data.target_name} xác nhận đổi chỗ...`, 3000);
    });

    // ── Bị từ chối ───────────────────────────────────────────────────
    this.socket.on("room:swap_declined", (data) => {
      this._showToast(`${data.by_name} từ chối đổi chỗ.`, 2500);
    });

    // ── Trạng thái tất cả sẵn sàng (chỉ host nhận) ───────────────────
    this.socket.on("room:all_ready_status", (data) => {
      this._allReadyStatus = data;
      this._updateStartButton();
    });

    // ── Phòng bắt đầu đếm ngược ──────────────────────────────────────
    this.socket.on("room:starting", (data) => {
      this._forestDuel?.destroy();
      const { width, height } = this.scale;
      this._triggerStartCountdown(width, height);
    });

    // ── Phòng bị đóng ────────────────────────────────────────────────
    this.socket.on("room:closed", (data) => {
      this._showAlert(data.message || "Phòng đã đóng", () => {
        this.scene.start("RoomListScene");
      });
    });

    // ── Lỗi ─────────────────────────────────────────────────────────
    // (handled above)
  }

  _destroySwapPromptMini() {
    if (!this._swapPromptUi) return;
    this._swapPromptUi.forEach(o => {
      try { o?.destroy(); } catch (e) {}
    });
    this._swapPromptUi = null;
  }

  _findPlayerBySocketId(socket_id) {
    return this.players.find(p => p?.socket_id === socket_id) || null;
  }

  _findFreeSlot() {
    return this.players.findIndex(p => p === null);
  }

  _getMyPlayer() {
    return this.players.find(p => p?.socket_id === this.socket?.id) || null;
  }
}

Object.assign(
  RoomScene.prototype,
  RoomSlotRendererMethods,
  RoomModalsAndHudMethods
);
