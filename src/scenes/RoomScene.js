import { getActiveProfile } from "../server/utils/playerData.js";
import { SERVER_URL } from "../config.js";
import ChatWidget from "./components/ChatWidget.js";
import { showCharacterEmojiBubble } from "../utils/emojiBubble.js";
import PlayerProfilePanel from "./components/PlayerProfilePanel.js";
import voiceChat from "../utils/voiceChatManager.js";
import { setupClickSound, playOutSound, isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled } from "../utils/clickSound.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawCreamBoxPanel, drawCreamModalPanel, applyFolderTabStyle } from "../utils/creamPanel.js";
import { getGrayscaleTexture } from "../utils/settingsBar.js";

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

  // ── MOBILE RECONNECT HANDLER ───────────────────────────────────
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
    this.load.image("bg_room",       "assets/ui/nen_chung.png");
    this.load.image("map1",          "assets/nen_game_mini.png");
    this.load.image("coin",          "assets/ui/shared/coin.png");
    this.load.image("user_fill",     "assets/ui/shared/user0.png");
    this.load.image("user_empty",    "assets/ui/shared/user1.png");
    this.load.image("back",          "assets/ui/shared/return.png");
    this.load.image("icon_question", "assets/ui/shared/question.png");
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
        ? (rawBgPath.startsWith("assets/") ? rawBgPath : `assets/ui/bg/${rawBgPath}`)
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
  }

  // ══════════════════════════════════════════════════════════════════════
  // SOCKET SETUP
  // ══════════════════════════════════════════════════════════════════════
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
      const { width, height } = this.scale;
      const toast = this.add.text(width / 2, height - 80, msg, {
        fontFamily: "Signika", fontSize: "17px",
        color: "#ff4444", fontStyle: "bold",
        stroke: "#000000", strokeThickness: 3,
        backgroundColor: "#00000099",
        padding: { x: 16, y: 9 },
      }).setOrigin(0.5).setDepth(300).setAlpha(0);
      this.tweens.add({
        targets: toast, alpha: 1, y: height - 100,
        duration: 200, ease: "Back.easeOut",
        onComplete: () => {
          this.time.delayedCall(2200, () => {
            this.tweens.add({
              targets: toast, alpha: 0, duration: 300,
              onComplete: () => {
                toast.destroy();
                if (!this._hasJoined) {
                  this.socket.disconnect();
                  this.scene.start("RoomListScene");
                }
              }
            });
          });
        }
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

  _showSwapPromptMini(message, onAccept, onDecline) {
    this._destroySwapPromptMini();

    const { width } = this.scale;
    const D = 500;
    const w = 300;
    const h = 110;
    const x = width - w - 18;
    const y = 78;

    const ui = [];

    const box = this.add.graphics().setDepth(D);
    box.fillStyle(0x0b1f3a, 0.96);
    box.fillRoundedRect(x, y, w, h, 14);
    box.lineStyle(2, 0x5bc0ff, 0.9);
    box.strokeRoundedRect(x, y, w, h, 14);
    box.fillStyle(0xffffff, 0.08);
    box.fillRoundedRect(x + 6, y + 6, w - 12, 18, 8);
    ui.push(box);

    const txt = this.add.text(x + w / 2, y + h / 2 - 22, message, {
      fontFamily: "Signika",
      fontSize: "15px",
      color: "#ffffff",
      fontStyle: "bold",
      align: "center",
      wordWrap: { width: w - 28 }
    }).setOrigin(0.5, 0).setDepth(D + 1);
    ui.push(txt);

    const acceptX  = x + w / 2 - 64;
    const declineX = x + w / 2 + 64;
    const btnY     = y + h - 26;

    const makeBtn = (cx, label, c1, c2, cb) => {
      const g = this.add.graphics().setDepth(D + 1);
      g.fillGradientStyle(c1, c1, c2, c2, 1);
      g.fillRoundedRect(cx - 48, btnY - 16, 96, 32, 16);
      g.fillStyle(0xffffff, 0.20);
      g.fillRoundedRect(cx - 42, btnY - 12, 84, 10, 8);
      g.lineStyle(1.5, 0xffffff, 0.35);
      g.strokeRoundedRect(cx - 48, btnY - 16, 96, 32, 16);

      const t = this.add.text(cx, btnY, label, {
        fontFamily: "Signika",
        fontSize: "15px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#001122",
        strokeThickness: 2
      }).setOrigin(0.5).setDepth(D + 2);

      const z = this.add.zone(cx, btnY, 96, 32)
        .setInteractive({ cursor: "pointer" })
        .setDepth(D + 3);

      z.on("pointerdown", () => {
        this._destroySwapPromptMini();
        cb();
      });

      ui.push(g, t, z);
    };

    makeBtn(acceptX, "Đồng ý", 0x18a84a, 0x24d166, onAccept);
    makeBtn(declineX, "Từ chối", 0xc63a4a, 0xef5b6a, onDecline);

    this._swapPromptUi = ui;
  }

  _destroySwapPromptMini() {
    if (!this._swapPromptUi) return;
    this._swapPromptUi.forEach(o => {
      try { o?.destroy(); } catch (e) {}
    });
    this._swapPromptUi = null;
  }

  // ══════════════════════════════════════════════════════════════════════
  // HELPERS
  // ══════════════════════════════════════════════════════════════════════
  _findPlayerBySocketId(socket_id) {
    return this.players.find(p => p?.socket_id === socket_id) || null;
  }

  _findFreeSlot() {
    return this.players.findIndex(p => p === null);
  }

  _getMyPlayer() {
    return this.players.find(p => p?.socket_id === this.socket?.id) || null;
  }

  // ══════════════════════════════════════════════════════════════════════
  // PRELOAD IDLE ANIMATION CHO TẤT CẢ PLAYERS
  // Đường dẫn: assets/characters/{name}/{image}/PNG/PNG Sequences/Idle/
  // Key frame: {name}_{skin_number}_idle_{000..017}
  // ══════════════════════════════════════════════════════════════════════
  _preloadPlayerSkins(players, onDone) {
    const toLoad = [];

    players.forEach(p => {
      if (!p?.character_name || p.character_name === "Unknown" || !p.skin_id) return;
      const name       = p.character_name;
      const skinNumber = p.skin_id;
      const image      = name + "_" + skinNumber;
      const frameKey0  = `${name}_${skinNumber}_idle_000`;

      if (!this.textures.exists(frameKey0)) {
        for (let i = 0; i < 18; i++) {
          const num  = String(i).padStart(3, "0");
          const key  = `${name}_${skinNumber}_idle_${num}`;
          const path = `assets/characters/${name}/${image}/PNG/PNG Sequences/Idle Blinking/0_${name}_Idle Blinking_${num}.png`;
          toLoad.push({ key, path });
        }
      }

      // Preload background nếu có active_bg_id
      if (p.active_bg_id && p.active_bg_path) {
        const bgKey = `bg_${p.active_bg_id}`;
        if (!this.textures.exists(bgKey)) {
          // Đảm bảo path đầy đủ (DB lưu chỉ tên file)
          const bgPath = p.active_bg_path.startsWith("assets/")
            ? p.active_bg_path
            : `assets/ui/bg/${p.active_bg_path}`;
          toLoad.push({ key: bgKey, path: bgPath });
        }
      }
    });

    // Dedupe theo key trước khi load
    const uniqueLoad = [];
    const seenKeys = new Set();
    toLoad.forEach(item => {
      if (!seenKeys.has(item.key)) { seenKeys.add(item.key); uniqueLoad.push(item); }
    });

    if (uniqueLoad.length === 0) { onDone(); return; }

    const pendingKeys = new Set(uniqueLoad.map(t => t.key));
    const onComplete = (key) => {
      if (!pendingKeys.has(key)) return;
      pendingKeys.delete(key);
      if (pendingKeys.size === 0) {
        this.load.off("filecomplete", onComplete);
        this.load.off("loaderror",    onError);
        onDone();
      }
    };
    const onError = (fileObj) => {
      onComplete(fileObj?.key || fileObj);
    };
    this.load.on("filecomplete", onComplete);
    this.load.on("loaderror",    onError);
    uniqueLoad.forEach(({ key, path }) => this.load.image(key, path));
    this.load.start();
  }

  /** Tạo animation key idle nếu chưa có */
  _ensureIdleAnim(name, skinNumber) {
    const animKey = `${name}_${skinNumber}_idle`;
    if (this.anims.exists(animKey)) return animKey;

    const frames = [];
    for (let i = 0; i < 18; i++) {
      const num = String(i).padStart(3, "0");
      const key = `${name}_${skinNumber}_idle_${num}`;
      if (this.textures.exists(key)) frames.push({ key });
    }
    if (frames.length === 0) return null;

    this.anims.create({
      key:       animKey,
      frames,
      frameRate: 12,
      repeat:    -1,
    });
    return animKey;
  }

  // ══════════════════════════════════════════════════════════════════════
  // REBUILD PLAYER SLOTS
  // ══════════════════════════════════════════════════════════════════════
  _rebuildPlayerSlots() {
    this._slots.forEach(slot => { try { slot?.destroy(); } catch(e){} });
    this._slots = [];
    this._slotAnchors = {};

    const { width, height } = this.scale;
    const slotH = Math.floor(height * 0.37);
    const topY  = this._isTeam ? 132 : 118;
    const cy    = topY + slotH / 2;

    const safeW = width - 56;
    const gap   = 16;
    let slotW;
    let positions = [];

    if (this._isTeam) {
      const midGap = 54;
      const gapInTeam = 14;
      slotW = Math.floor((safeW - midGap - gapInTeam * 2) / 4);

      const leftRightEdge = width / 2 - midGap / 2;
      const left2 = leftRightEdge - slotW / 2;
      const left1 = leftRightEdge - slotW - gapInTeam - slotW / 2;

      const rightLeftEdge = width / 2 + midGap / 2;
      const right1 = rightLeftEdge + slotW / 2;
      const right2 = rightLeftEdge + slotW + gapInTeam + slotW / 2;

      positions = [left1, left2, right1, right2];

      // Header ĐỘI XANH (trái) & ĐỘI ĐỎ (phải) + biểu tượng VS ở giữa
      const blueHeader = createCandyPillButton(this, {
        x: (left1 + left2) / 2, y: topY - 48, w: 148, h: 30,
        label: "ĐỘI XANH", variant: "blue", depth: 6, fontSize: 13.5,
      });
      const redHeader = createCandyPillButton(this, {
        x: (right1 + right2) / 2, y: topY - 48, w: 148, h: 30,
        label: "ĐỘI ĐỎ", variant: "red", depth: 6, fontSize: 13.5,
      });
      const vsTxt = this.add.text(width / 2, cy, "VS", {
        fontFamily: "Signika", fontSize: "28px", fontStyle: "bold",
        color: "#ffe46b", stroke: "#3d1e04", strokeThickness: 6,
        shadow: { offsetX: 0, offsetY: 3, color: "rgba(0,0,0,0.45)", blur: 6, fill: true },
      }).setOrigin(0.5).setDepth(8);
      this._slots.push(...blueHeader.objects, ...redHeader.objects, vsTxt);
    } else {
      const FIXED_SLOTS = 4;
      slotW = Math.floor((safeW - gap * (FIXED_SLOTS - 1)) / FIXED_SLOTS);
      const totalW = slotW * FIXED_SLOTS + gap * (FIXED_SLOTS - 1);
      const startX = width / 2 - totalW / 2 + slotW / 2;
      for (let i = 0; i < FIXED_SLOTS; i++) {
        positions.push(startX + i * (slotW + gap));
      }
    }

    for (let i = 0; i < 4; i++) {
      if (i >= this._maxPlayers) {
        this._slots.push(this._buildLockedSlot(positions[i], cy, slotW, slotH));
        continue;
      }
      const player = this.players[i];
      this._slots.push(
        player
          ? this._buildSlot(positions[i], cy, slotW, slotH, player, i)
          : this._buildEmptySlot(positions[i], cy, slotW, slotH, i)
      );
    }

    this._syncSlotChatBubbles();
  }

  // Rebuild ChatWidget sau khi socket đã join room
  _rebuildChatWidget() {
    this._chatWidget?.destroy();
    const playerData = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const myId = playerData?.user?.id || playerData?.id;
    const myName = playerData?.user?.name || playerData?.name || "Player";
    this._chatWidget = new ChatWidget(this, {
      channel: "room",
      socket: this.socket,
      myId,
      enableMic: true,
      onEmojiMessage: (uid, eid) => this._showSlotEmoji(uid, eid),
      onTextMessage:  (uid, text) => this._showSlotChatBubble(uid, text),
    });
    this._chatWidget.build(0, this._chatPanelY, this._chatW, this._chatPanelH);
    this._chatWidget.addSystemMessage("Chào mừng vào phòng chờ!");
    this._chatWidget.addSystemMessage("Nhấn Sẵn Sàng khi đã chuẩn bị.");

    if (this.roomData?.id && this.socket) {
      voiceChat.join(this.socket, this.roomData.id, myId, myName);
    }
    if (this._unsubVoiceErr) { try { this._unsubVoiceErr(); } catch {} }
    this._unsubVoiceErr = voiceChat.onError((msg) => this._showNotice?.(msg));
    if (!this._shutdownHooked) {
      this._shutdownHooked = true;
      this.events.once("shutdown", () => this.shutdown());
    }
  }

  _showSlotEmoji(userId, emojiId) {
    const anchor = this._slotAnchors?.[Number(userId)];
    if (!anchor) return;
    showCharacterEmojiBubble(this, {
      userId,
      emojiId,
      x: anchor.x,
      y: anchor.y + 12,
      offsetX: 44,
      depth: 320,
      size: 44,
    });
  }

  // Bong bóng tin nhắn nền transparent blur (frosted glass) hiện ngay phía trên đầu khung người chơi
  _showSlotChatBubble(userId, message) {
    const uid = Number(userId);
    const anchor = this._slotAnchors?.[uid];
    const canvas = this.game?.canvas;
    if (!anchor || !canvas || !message) return;

    this._slotChatBubbles = this._slotChatBubbles || new Map();

    // Hủy bong bóng cũ của cùng người chơi nếu đang hiển thị
    const prev = this._slotChatBubbles.get(uid);
    if (prev) {
      clearTimeout(prev.hideTimer);
      clearTimeout(prev.removeTimer);
      try { prev.el?.remove(); } catch {}
      this._slotChatBubbles.delete(uid);
    }

    // Bảo đảm CSS animation chỉ inject 1 lần
    if (!document.getElementById("room-chat-bubble-style")) {
      const style = document.createElement("style");
      style.id = "room-chat-bubble-style";
      style.textContent = `
        .room-glass-bubble {
          position: fixed;
          z-index: 9500;
          pointer-events: none;
          transform: translate(-50%, -100%) scale(0.84);
          opacity: 0;
          transition: transform 220ms cubic-bezier(0.22, 1.25, 0.36, 1), opacity 220ms ease, left 180ms cubic-bezier(0.22, 1, 0.36, 1), top 180ms cubic-bezier(0.22, 1, 0.36, 1);
          background: rgba(14, 38, 72, 0.42);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1.5px solid rgba(190, 232, 255, 0.58);
          border-radius: 14px;
          padding: 7px 14px;
          color: #ffffff;
          font-family: 'Signika', 'Segoe UI', sans-serif;
          font-size: 14px;
          font-weight: 700;
          line-height: 1.3;
          text-align: center;
          white-space: normal;
          overflow-wrap: anywhere;
          word-break: break-word;
          box-shadow: 0 8px 22px rgba(4, 16, 40, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.32);
          text-shadow: 0 1px 3px rgba(0, 10, 28, 0.72);
        }
        .room-glass-bubble.show {
          transform: translate(-50%, -100%) scale(1);
          opacity: 1;
        }
        .room-glass-bubble.hide {
          transform: translate(-50%, calc(-100% - 8px)) scale(0.95);
          opacity: 0;
        }
        /* Mũi nhọn tam giác đặt hoàn toàn bên ngoài mép dưới -> KHÔNG đè màu tạo hình thoi bên trong */
        .room-glass-bubble::before {
          content: '';
          position: absolute;
          left: 50%;
          top: 100%;
          width: 16px;
          height: 9px;
          transform: translateX(-50%);
          clip-path: polygon(0 0, 100% 0, 50% 100%);
          background: rgba(190, 232, 255, 0.58);
        }
        .room-glass-bubble::after {
          content: '';
          position: absolute;
          left: 50%;
          top: calc(100% - 1.5px);
          width: 13px;
          height: 8px;
          transform: translateX(-50%);
          clip-path: polygon(0 0, 100% 0, 50% 100%);
          background: rgba(14, 38, 72, 0.42);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
      `;
      document.head.appendChild(style);
    }

    const coords = this._computeSlotBubbleCoords(anchor, canvas);
    const el = document.createElement("div");
    el.className = "room-glass-bubble";
    el.style.left = `${coords.left}px`;
    el.style.top  = `${coords.top}px`;
    el.style.minWidth = `${coords.minW}px`;
    el.style.maxWidth = `${coords.maxW}px`;
    el.textContent = String(message).slice(0, 90);
    document.body.appendChild(el);

    requestAnimationFrame(() => el.classList.add("show"));

    const hideTimer = setTimeout(() => {
      el.classList.remove("show");
      el.classList.add("hide");
    }, 4400);

    const removeTimer = setTimeout(() => {
      try { el.remove(); } catch {}
      if (this._slotChatBubbles?.get(uid)?.el === el) {
        this._slotChatBubbles.delete(uid);
      }
    }, 4700);

    this._slotChatBubbles.set(uid, { el, hideTimer, removeTimer });
  }

  _computeSlotBubbleCoords(anchor, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / this.scale.width;
    const scaleY = rect.height / this.scale.height;
    const screenX = rect.left + anchor.x * scaleX;
    const topYPhaser = (anchor.cardTopY != null ? anchor.cardTopY : anchor.y) - 8;
    const screenY = rect.top + topYPhaser * scaleY;
    const maxW = Math.max(150, Math.min(260, Math.round((anchor.cardW || 220) * scaleX)));
    return {
      left: Math.round(screenX),
      top: Math.round(screenY),
      minW: Math.min(120, maxW),
      maxW,
    };
  }

  _syncSlotChatBubbles() {
    if (!this._slotChatBubbles || this._slotChatBubbles.size === 0) return;
    const canvas = this.game?.canvas;
    for (const [uid, entry] of [...this._slotChatBubbles.entries()]) {
      const anchor = this._slotAnchors?.[uid];
      if (!anchor || !canvas) {
        clearTimeout(entry.hideTimer);
        clearTimeout(entry.removeTimer);
        try { entry.el?.remove(); } catch {}
        this._slotChatBubbles.delete(uid);
        continue;
      }
      const coords = this._computeSlotBubbleCoords(anchor, canvas);
      entry.el.style.left = `${coords.left}px`;
      entry.el.style.top  = `${coords.top}px`;
      entry.el.style.minWidth = `${coords.minW}px`;
      entry.el.style.maxWidth = `${coords.maxW}px`;
    }
  }

  _clearAllSlotChatBubbles() {
    if (!this._slotChatBubbles) return;
    this._slotChatBubbles.forEach((entry) => {
      clearTimeout(entry.hideTimer);
      clearTimeout(entry.removeTimer);
      try { entry.el?.remove(); } catch {}
    });
    this._slotChatBubbles.clear();
  }

  // Rebuild phần bottom panel (nút bắt đầu / sẵn sàng)
  _rebuildBottomPanel() {
    if (this._bottomPanelGroup) {
      this._bottomPanelGroup.forEach(o => { try { o?.destroy(); } catch(e){} });
    }
    this._bottomPanelGroup = [];

    const { width, height } = this.scale;
    const panelH = 120;
    const panelY = height - panelH - 8;
    const panelW = width - 16;
    const panelX = 8;
    const midY   = panelY + panelH / 2;

    const myPlayer = this._getMyPlayer();

    if (this.isHost) {
      // Nút Bắt Đầu
      const st         = this._allReadyStatus;
      const minP       = this._isTeam ? 4 : 2;
      const totalNow   = this.players.filter(p => p !== null).length;
      const hasMin     = totalNow >= minP;
      const allReady   = st.total > 0 && st.ready_count === st.total;
      const canStart   = hasMin && allReady;

      // Label nút thay đổi theo trạng thái
      let btnLabel = "Bắt Đầu";
      if (!hasMin) {
        const needed = minP - totalNow;
        btnLabel = this._isTeam
          ? `Cần ${needed} người nữa`
          : `Cần thêm ${needed} người`;
      } else if (!allReady && st.total > 0) {
        btnLabel = `Chờ sẵn sàng (${st.ready_count}/${st.total})`;
      }

      this._buildActionBtn(
        this._bottomPanelCol1CX ?? panelX + 160, midY, 160, 44,
        canStart ? 0xff7700 : 0x555566,
        canStart ? 0xffaa00 : 0x777788,
        btnLabel,
        canStart,
        () => {
          if (canStart) this.socket.emit("room:start");
          else if (!hasMin) this._showAlert(this._isTeam ? `Team 2v2 cần đủ 4 người!` : `Cần ít nhất 2 người để bắt đầu!`);
          else this._showAlert("Vẫn còn người chưa sẵn sàng!");
        },
        true // lưu tham chiếu
      );
    } else {
      // Nút Sẵn Sàng / Hủy
      const isReady = myPlayer?.is_ready || false;
      this._buildActionBtn(
        this._bottomPanelCol1CX ?? panelX + 160, midY, 160, 44,
        isReady ? 0x22cc55 : 0x1155cc,
        isReady ? 0x55ff88 : 0x3388ff,
        isReady ? "Hủy Sẵn Sàng" : "Sẵn Sàng",
        true,
        () => {
          this.socket.emit("room:ready", { is_ready: !isReady });
        }
      );
    }
  }

  _updateStartButton() {
    // Chỉ rebuild nút khi là host
    if (!this.isHost) return;
    this._rebuildBottomPanel();
  }

  // ══════════════════════════════════════════════════════════════════════
  // SHARED CANVAS2D 2X TEXTURE HELPERS FOR ROOM SLOTS
  // ══════════════════════════════════════════════════════════════════════
  _rrPath(ctx, x, y, w, h, r) {
    const k = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.lineTo(x + w - k, y);
    ctx.arcTo(x + w, y, x + w, y + k, k);
    ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
    ctx.lineTo(x + k, y + h);
    ctx.arcTo(x, y + h, x, y + h - k, k);
    ctx.arcTo(x, y, x + k, y, k);
    ctx.closePath();
  }

  _getEmptySlotTexture(sw, sh, teamColor = "blue", hovered = false) {
    const key = `room_empty_slot_v2_${Math.round(sw)}x${Math.round(sh)}_${teamColor}_${hovered ? "h" : "n"}`;
    if (this.textures.exists(key)) return { key, pad: 12 };
    const PAD = 12, DPR = 2, r = 16, bw = 5;
    const cw = Math.round(sw) + PAD * 2, ch = Math.round(sh) + PAD * 2;
    const cvs = document.createElement("canvas");
    cvs.width = cw * DPR; cvs.height = ch * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);

    const x = PAD, y = PAD;
    const stripe = teamColor === "red" ? "#ff7b8a" : "#4ec9f7";
    const bgTop  = teamColor === "red" ? (hovered ? "#c9445b" : "#b83b52") : (hovered ? "#1e8ed9" : "#187ec4");
    const bgBot  = teamColor === "red" ? (hovered ? "#ec7889" : "#df6a7c") : (hovered ? "#4cc0f2" : "#3bb0e8");

    // Soft drop shadow
    ctx.save();
    ctx.shadowColor = "rgba(0, 26, 62, 0.38)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    this._rrPath(ctx, x, y, sw, sh, r);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    // Candy-striped outer frame
    ctx.save();
    this._rrPath(ctx, x, y, sw, sh, r);
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, sw, sh);
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 7.5;
    for (let d = -sh; d < sw + sh; d += 22) {
      ctx.beginPath();
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d + sh, y + sh);
      ctx.stroke();
    }
    ctx.restore();

    // Inner bright gradient + diagonal glass sheen + character silhouette
    const ix = x + bw, iy = y + bw, iw = sw - bw * 2, ih = sh - bw * 2;
    ctx.save();
    this._rrPath(ctx, ix, iy, iw, ih, r - 4);
    ctx.clip();
    const bg = ctx.createLinearGradient(ix, iy, ix, iy + ih);
    bg.addColorStop(0, bgTop);
    bg.addColorStop(1, bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(ix, iy, iw, ih);

    // Diagonal glass shine
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    ctx.beginPath();
    ctx.moveTo(ix + iw * 0.54, iy);
    ctx.lineTo(ix + iw, iy);
    ctx.lineTo(ix + iw, iy + ih);
    ctx.lineTo(ix + iw * 0.16, iy + ih);
    ctx.closePath();
    ctx.fill();

    // Harmonious character silhouette from shadow.png
    this._drawSlotShadowSilhouette(ctx, ix, iy, iw, ih, teamColor, hovered, DPR);
    ctx.restore();

    this.textures.addCanvas(key, cvs);
    return { key, pad: PAD };
  }

  _drawSlotShadowSilhouette(ctx, ix, iy, iw, ih, teamColor, hovered, dpr = 2) {
    const shadowImg = this.textures.exists("slot_shadow")
      ? this.textures.get("slot_shadow").getSourceImage()
      : null;

    if (shadowImg && shadowImg.width > 0 && shadowImg.height > 0) {
      const targetH = Math.min(ih * 0.80, iw * 0.96 * (shadowImg.height / shadowImg.width));
      const targetW = targetH * (shadowImg.width / shadowImg.height);
      const dx = ix + (iw - targetW) / 2;
      const dy = iy + (ih - targetH) / 2 + 4;

      const tw = Math.max(1, Math.round(targetW * dpr));
      const th = Math.max(1, Math.round(targetH * dpr));
      const tmp = document.createElement("canvas");
      tmp.width = tw;
      tmp.height = th;
      const tCtx = tmp.getContext("2d");
      tCtx.drawImage(shadowImg, 0, 0, tw, th);
      tCtx.globalCompositeOperation = "source-in";
      tCtx.fillStyle = teamColor === "red" ? "#541024" : "#082d56";
      tCtx.fillRect(0, 0, tw, th);

      ctx.save();
      ctx.globalAlpha = hovered ? 0.24 : 0.19;
      ctx.drawImage(tmp, dx, dy, targetW, targetH);
      ctx.restore();
      return;
    }

    // Fallback silhouette if texture is not loaded
    const cx = ix + iw / 2, cy = iy + ih * 0.56;
    const sc = Math.min(iw / 160, ih / 170);
    ctx.fillStyle = teamColor === "red" ? "rgba(84, 16, 36, 0.19)" : "rgba(8, 45, 86, 0.19)";
    ctx.beginPath(); ctx.arc(cx, cy - 34 * sc, 25 * sc, 0, Math.PI * 2); ctx.fill();
    this._rrPath(ctx, cx - 23 * sc, cy - 8 * sc, 46 * sc, 54 * sc, 14 * sc); ctx.fill();
    this._rrPath(ctx, cx - 16 * sc, cy + 42 * sc, 12 * sc, 28 * sc, 5 * sc); ctx.fill();
    this._rrPath(ctx, cx + 4 * sc, cy + 42 * sc, 12 * sc, 28 * sc, 5 * sc); ctx.fill();
  }

  _getOccupiedFrameTexture(sw, sh, theme = "gold", hovered = false) {
    const key = `room_occ_frame_v1_${Math.round(sw)}x${Math.round(sh)}_${theme}_${hovered ? "h" : "n"}`;
    if (this.textures.exists(key)) return { key, pad: 12 };
    const PAD = 12, DPR = 2, r = 16, bw = 4.6;
    const cw = Math.round(sw) + PAD * 2, ch = Math.round(sh) + PAD * 2;
    const cvs = document.createElement("canvas");
    cvs.width = cw * DPR; cvs.height = ch * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);

    const x = PAD, y = PAD;
    ctx.save();
    ctx.shadowColor = hovered ? "rgba(56, 189, 248, 0.55)" : "rgba(0, 20, 52, 0.45)";
    ctx.shadowBlur = hovered ? 14 : 11;
    ctx.shadowOffsetY = 4;
    this._rrPath(ctx, x, y, sw, sh, r);
    const bGrad = ctx.createLinearGradient(x, y, x + sw, y + sh);
    if (theme === "blue") {
      bGrad.addColorStop(0, "#86ecff"); bGrad.addColorStop(0.5, "#1ea3f5"); bGrad.addColorStop(1, "#005ec4");
    } else if (theme === "red") {
      bGrad.addColorStop(0, "#ffa3ad"); bGrad.addColorStop(0.5, "#f43f5e"); bGrad.addColorStop(1, "#9f1239");
    } else {
      bGrad.addColorStop(0, "#fff2a6"); bGrad.addColorStop(0.5, "#f59e0b"); bGrad.addColorStop(1, "#b45309");
    }
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.restore();

    // Inner cutout (transparent interior so bg image & sprite show cleanly underneath)
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    this._rrPath(ctx, x + bw, y + bw, sw - bw * 2, sh - bw * 2, r - 4);
    ctx.fill();
    ctx.restore();

    // Subtle crisp inner light rim
    this._rrPath(ctx, x + bw - 0.5, y + bw - 0.5, sw - (bw - 0.5) * 2, sh - (bw - 0.5) * 2, r - 3.5);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.stroke();

    this.textures.addCanvas(key, cvs);
    return { key, pad: PAD };
  }

  _getEloBadgeTexture(eloVal) {
    const label = String(eloVal ?? 1000);
    const hasCup = this.textures.exists("icon_cup");
    const key = `room_elo_badge_v6_${hasCup ? "img" : "fb"}_${label}`;
    const W = 140, H = 56, DPR = 2;
    if (this.textures.exists(key)) return { key, w: W, h: H };
    const cvs = document.createElement("canvas");
    cvs.width = W * DPR; cvs.height = H * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const mcx = 27, mcy = H / 2;
    const pillX = 20, pillW = 112, pillH = 28, pillY = mcy - pillH / 2, pillR = pillH / 2;

    // Nền pill transparent glass giống bong bóng chat (.room-glass-bubble)
    ctx.save();
    ctx.shadowColor = "rgba(4, 16, 40, 0.42)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2;
    this._rrPath(ctx, pillX, pillY, pillW, pillH, pillR);
    const pillG = ctx.createLinearGradient(0, pillY, 0, pillY + pillH);
    pillG.addColorStop(0, "rgba(24, 58, 104, 0.50)");
    pillG.addColorStop(1, "rgba(10, 28, 56, 0.44)");
    ctx.fillStyle = pillG;
    ctx.fill();
    ctx.restore();

    // Highlight sáng nhẹ mép trên bên trong
    ctx.save();
    this._rrPath(ctx, pillX + 1, pillY + 1, pillW - 2, pillH - 2, pillR - 1);
    ctx.clip();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pillX + pillR, pillY + 1.2);
    ctx.lineTo(pillX + pillW - pillR, pillY + 1.2);
    ctx.stroke();
    ctx.restore();

    // Viền xanh băng mảnh đồng bộ chat bubble
    this._rrPath(ctx, pillX, pillY, pillW, pillH, pillR);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(190, 232, 255, 0.60)";
    ctx.stroke();

    // Icon cúp giữ đúng tỷ lệ gốc 60:65, kích thước cân đối (~44 x 48)
    if (hasCup) {
      const cupSrc = this.textures.get("icon_cup").getSourceImage();
      const natW = cupSrc?.width || 60;
      const natH = cupSrc?.height || 65;
      const maxDim = 48;
      const scale = Math.min(maxDim / natW, maxDim / natH);
      const dw = natW * scale;
      const dh = natH * scale;
      ctx.save();
      ctx.shadowColor = "rgba(4, 16, 40, 0.45)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1.5;
      ctx.drawImage(cupSrc, mcx - dw / 2, mcy - dh / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.beginPath(); ctx.arc(mcx, mcy, 15, 0, Math.PI * 2);
      const tg = ctx.createRadialGradient(mcx - 4, mcy - 4, 1, mcx, mcy, 15);
      tg.addColorStop(0, "#38bdf8"); tg.addColorStop(1, "#0369a1");
      ctx.fillStyle = tg; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = "#fde047"; ctx.stroke();
      ctx.restore();
    }

    // Số lượng cúp màu trắng sắc nét giống chữ chat bubble
    ctx.save();
    ctx.font = "900 15.5px Signika, Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 10, 28, 0.72)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, 90, mcy + 0.5);
    ctx.restore();

    this.textures.addCanvas(key, cvs);
    return { key, w: W, h: H };
  }
  // ══════════════════════════════════════════════════════════════════════
  // BUILD LOCKED SLOT (Solo 2 / 3 người)
  // ══════════════════════════════════════════════════════════════════════
  _buildLockedSlot(cx, cy, sw, sh) {
    const container = this.add.container(cx, cy);
    const hw = sw / 2, hh = sh / 2;
    const bg = this.add.graphics();
    bg.fillStyle(0x0b1f40, 0.72);
    bg.fillRoundedRect(-hw, -hh, sw, sh, 16);
    bg.lineStyle(2, 0x6ba6e6, 0.35);
    bg.strokeRoundedRect(-hw, -hh, sw, sh, 16);

    const items = [bg];
    if (this.textures.exists("icon_lock")) {
      items.push(this.add.image(0, -10, "icon_lock").setDisplaySize(44, 44).setAlpha(0.88));
    }
    items.push(this.add.text(0, 28, "Đã khóa", {
      fontFamily: "Signika", fontSize: "14px", color: "#bcd8f6", fontStyle: "bold",
    }).setOrigin(0.5));
    container.add(items);
    return container;
  }

  // ══════════════════════════════════════════════════════════════════════
  // BUILD EMPTY SLOT (Viền sọc chéo trắng–xanh / trắng–đỏ + bóng nhân vật)
  // ══════════════════════════════════════════════════════════════════════
  _buildEmptySlot(cx, cy, sw, sh, slotIndex) {
    const container = this.add.container(cx, cy);
    const teamColor = (this._isTeam && slotIndex >= 2) ? "red" : "blue";
    const normTex   = this._getEmptySlotTexture(sw, sh, teamColor, false);
    const hoverTex  = this._getEmptySlotTexture(sw, sh, teamColor, true);

    const bgImg = this.add.image(0, 0, normTex.key)
      .setDisplaySize(sw + normTex.pad * 2, sh + normTex.pad * 2);

    // 2 nút Candy Pill 3D: Mời bạn + Đổi chỗ
    const btnW = Math.min(166, sw - 54), btnH = 36;
    const gap  = 12;
    const btn1Y = -(btnH / 2 + gap / 2);
    const btn2Y = +(btnH / 2 + gap / 2);

    const btn1 = createCandyPillButton(this, {
      x: 0, y: btn1Y, w: btnW, h: btnH,
      label: "Mời bạn",
      variant: "green",
      depth: 2,
      zoneDepth: 3,
      onClick: () => this._openInviteFriendModal(),
    });

    const btn2 = createCandyPillButton(this, {
      x: 0, y: btn2Y, w: btnW, h: btnH,
      label: "Đổi chỗ",
      variant: "orange",
      depth: 2,
      zoneDepth: 3,
      onClick: () => {
        const myPlayer = this._getMyPlayer();
        if (!myPlayer || myPlayer.slot_index === slotIndex) return;
        this.socket.emit("room:swap_slot", { target_slot: slotIndex });
      },
    });

    container.add([bgImg, btn1.img, btn2.img, btn1.zone, btn2.zone]);
    container.setSize(sw, sh).setInteractive();
    container.on("pointerover", () => bgImg.setTexture(hoverTex.key));
    container.on("pointerout",  () => bgImg.setTexture(normTex.key));

    return container;
  }

  // ══════════════════════════════════════════════════════════════════════
  // BUILD FILLED SLOT (Chuẩn mẫu: Tên trên khung + Huy hiệu ELO + Nút i & Kick + Pill Sẵn sàng dưới)
  // ══════════════════════════════════════════════════════════════════════
  _buildSlot(cx, cy, sw, sh, player, idx) {
    const container = this.add.container(cx, cy);
    const hw = sw / 2, hh = sh / 2;
    const isMe = player.socket_id === this.socket?.id;

    const frameTheme = this._isTeam ? (idx < 2 ? "blue" : "red") : "gold";
    const normFrame  = this._getOccupiedFrameTexture(sw, sh, frameTheme, false);
    const hoverFrame = this._getOccupiedFrameTexture(sw, sh, frameTheme, true);

    const pad    = 5;
    const innerW = sw - pad * 2;
    const innerH = sh - pad * 2;

    // Nền mặc định bên trong khung
    const innerBg = this.add.graphics();
    innerBg.fillGradientStyle(0x1b4d82, 0x1b4d82, 0x0d2746, 0x0d2746, 1);
    innerBg.fillRoundedRect(-hw + pad, -hh + pad, innerW, innerH, 12);

    // Mask bo góc cho ảnh nền + nhân vật
    const maskG = this.make.graphics({ add: false });
    maskG.fillStyle(0xffffff);
    maskG.fillRoundedRect(cx - hw + pad, cy - hh + pad, innerW, innerH, 12);
    const geomMask = maskG.createGeometryMask();
    container.once("destroy", () => { try { maskG.destroy(); } catch (e) {} });

    // Background trang bị tràn khung
    let bgImgObj = null;
    if (player.active_bg_id) {
      const bgKey = `bg_${player.active_bg_id}`;
      if (this.textures.exists(bgKey)) {
        bgImgObj = this.add.image(0, 0, bgKey);
        const wRatio = innerW / bgImgObj.width;
        const hRatio = innerH / bgImgObj.height;
        bgImgObj.setScale(Math.max(wRatio, hRatio)).setMask(geomMask);
      }
    }

    // Nhân vật chính đứng giữa khung (tỷ lệ gọn chuẩn Túi Đồ)
    const hasChar = player.character_name && player.character_name !== "Unknown" && player.skin_id;
    let avatar;
    let avatarSize = Math.min(innerW, innerH) * 0.88;
    const avatarCY = Math.round(innerH * 0.02);

    if (hasChar) {
      const name       = player.character_name;
      const skinNumber = player.skin_id;
      const frame0Key  = `${name}_${skinNumber}_idle_000`;
      if (this.textures.exists(frame0Key)) {
        const animKey = this._ensureIdleAnim(name, skinNumber);
        const srcImg  = this.textures.get(frame0Key).getSourceImage();
        const sc      = Math.min((innerW - 14) / srcImg.width, (innerH - 14) / srcImg.height) * 0.92;
        avatar = this.add.sprite(0, avatarCY, frame0Key).setScale(sc).setMask(geomMask);
        avatarSize = srcImg.height * sc;
        if (animKey) avatar.play(animKey);
      } else {
        avatar = this.add.image(0, avatarCY, "avatar_default")
          .setDisplaySize(avatarSize * 0.68, avatarSize * 0.68).setAlpha(0.65).setMask(geomMask);
      }
    } else {
      avatar = this.add.image(0, avatarCY, "avatar_default")
        .setDisplaySize(avatarSize * 0.68, avatarSize * 0.68).setAlpha(0.65).setMask(geomMask);
    }

    // Viền kim loại 3D nằm trên ảnh nền & nhân vật
    const frameImg = this.add.image(0, 0, normFrame.key)
      .setDisplaySize(sw + normFrame.pad * 2, sh + normFrame.pad * 2);

    // Tên người chơi PHÍA TRÊN khung (chữ trắng đậm nổi bật)
    const vipItems = this._makeVipBadge(0, -hh - 17, sw, player.name, isMe);

    // Huy hiệu cúp Kinh Nghiệm (EXP) đè ngay chính giữa mép dưới khung
    const eloInfo  = this._getEloBadgeTexture(player.exp ?? 0);
    const eloBadge = this.add.image(0, hh - 1, eloInfo.key).setDisplaySize(eloInfo.w, eloInfo.h);

    // Nút Info "i" sát mép phải khung (dịch lên trên chút & cân đường kính bằng icon cờ chủ phòng / kick)
    const infoIcon = this.add.image(hw - 2, hh - 74, "icon_info")
      .setDisplaySize(42, 42)
      .setInteractive({ cursor: "pointer" });
    const infoBaseSX = infoIcon.scaleX, infoBaseSY = infoIcon.scaleY;
    infoIcon.on("pointerover", () => infoIcon.setScale(infoBaseSX * 1.08, infoBaseSY * 1.08));
    infoIcon.on("pointerout",  () => infoIcon.setScale(infoBaseSX, infoBaseSY));
    infoIcon.on("pointerdown", (_p, _lx, _ly, ev) => {
      ev?.stopPropagation?.();
      const { width, height } = this.scale;
      if (this._profilePanel) this._profilePanel.destroy();
      this._profilePanel = new PlayerProfilePanel(this, {
        socket: this.socket,
        depth: 500,
      });
      const myUserId = this._getMyPlayer()?.user_id;
      this._profilePanel.open(width, height, player, myUserId);
    });

    // Icon dưới nút "i": Cờ Chủ Phòng (author) HOẶC nút Đuổi (kick.png)
    const rightBotItems = [];
    if (player.is_host) {
      const hostFlag = this.add.image(hw - 2, hh - 30, "author")
        .setDisplaySize(38, 38).setOrigin(0.5);
      rightBotItems.push(hostFlag);
    } else if (!isMe && this.textures.exists("icon_kick")) {
      const canKick = !!this.isHost;
      const kickIcon = this.add.image(hw - 2, hh - 30, "icon_kick")
        .setDisplaySize(38, 38).setOrigin(0.5)
        .setAlpha(canKick ? 1 : 0.48);
      if (canKick) {
        const kSX = kickIcon.scaleX, kSY = kickIcon.scaleY;
        kickIcon.setInteractive({ cursor: "pointer" });
        kickIcon.on("pointerover", () => kickIcon.setScale(kSX * 1.1, kSY * 1.1));
        kickIcon.on("pointerout",  () => kickIcon.setScale(kSX, kSY));
        kickIcon.on("pointerdown", (_p, _lx, _ly, ev) => {
          ev?.stopPropagation?.();
          this._showConfirm(`Đuổi ${player.name || "người chơi"} khỏi phòng?`, () => {
            this.socket?.emit("room:kick", { target_user_id: player.user_id });
          });
        });
      }
      rightBotItems.push(kickIcon);
    }

    // Pill trạng thái PHÍA DƯỚI khung (CHỦ PHÒNG / SẴN SÀNG / CHỜ SẴN SÀNG)
    const readyItems = this._makeReadyBadge(0, hh + 35, sw, player, idx);

    container.add([
      innerBg,
      ...(bgImgObj ? [bgImgObj] : []),
      avatar,
      frameImg,
      eloBadge,
      ...vipItems,
      ...readyItems,
      infoIcon,
      ...rightBotItems,
    ]);

    // Lưu tọa độ ngay phía trên đầu nhân vật & mép trên thẻ để bật Emoji / bong bóng tin nhắn
    this._slotAnchors = this._slotAnchors || {};
    this._slotAnchors[Number(player.user_id)] = {
      x: container.x,
      y: container.y + avatarCY - avatarSize * 0.44,
      cardTopY: container.y - hh - 28,
      cardW: sw,
    };

    // Bấm vào nhân vật của mình -> mở nhanh bảng chọn 50 Emoji
    if (isMe && avatar) {
      avatar.setInteractive({ cursor: "pointer" });
      avatar.on("pointerdown", (_p, _lx, _ly, ev) => {
        ev?.stopPropagation?.();
        this._chatWidget?._toggleEmojiPicker();
      });
    }

    // Hover / click để đổi chỗ
    container.setSize(sw, sh).setInteractive({ cursor: "pointer" });
    container.on("pointerover", () => frameImg.setTexture(hoverFrame.key));
    container.on("pointerout",  () => frameImg.setTexture(normFrame.key));
    container.on("pointerdown", () => {
      const myPlayer = this._getMyPlayer();
      if (!myPlayer || myPlayer.slot_index === idx) return;
      this.socket.emit("room:swap_slot", { target_slot: idx });
    });

    return container;
  }

  _makeVipBadge(cx, cy, sw, name, isMe = false) {
    const shortName = name?.length > 16 ? name.slice(0, 16) + "..." : (name || "...");
    const t = this.add.text(cx, cy, shortName, {
      fontFamily: "Signika",
      fontSize:   "18px",
      color:      isMe ? "#fff8b8" : "#ffffff",
      fontStyle:  "bold",
      stroke:     "#072a59",
      strokeThickness: 4,
      shadow: { offsetX: 0, offsetY: 2, color: "rgba(0,0,0,0.48)", blur: 4, fill: true },
    }).setOrigin(0.5);
    return [t];
  }

  _makeReadyBadge(x, y, sw, player, idx) {
    const bw = 114, bh = 28;
    if (player.is_host) {
      return [];
    }
    if (player.is_ready) {
      const b = createCandyPillButton(this, {
        x, y, w: bw, h: bh, label: "Sẵn sàng", variant: "green", depth: 3, fontSize: 12.5,
      });
      this.tweens.add({
        targets: b.img, alpha: { from: 1, to: 0.78 },
        duration: 850, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
        delay: idx * 140,
      });
      return [b.img];
    }
    const b = createCandyPillButton(this, {
      x, y, w: bw, h: bh, label: "Chờ sẵn sàng", variant: "gray", depth: 3, fontSize: 11.5,
    });
    return [b.img];
  }

  // ══════════════════════════════════════════════════════════════════════
  // STARFIELD
  // ══════════════════════════════════════════════════════════════════════
  _buildStarfield(width, height) {
    for (let i = 0; i < 30; i++) {
      const x  = Phaser.Math.Between(0, width);
      const y  = Phaser.Math.Between(0, height * 0.7);
      const sz = Phaser.Math.FloatBetween(1, 3);
      const g  = this.add.graphics();
      g.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.3, 0.8));
      g.fillCircle(x, y, sz);
      this.tweens.add({
        targets: g, alpha: { from: g.alpha, to: 0.05 },
        duration: Phaser.Math.Between(800, 2000),
        yoyo: true, repeat: -1,
        delay: Phaser.Math.Between(0, 1600),
        ease: "Sine.easeInOut"
      });
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // TOP BAR
  // ══════════════════════════════════════════════════════════════════════
  _buildTopBar(width, height) {
    const rd = this.roomData;

    const backBtn = this.add.image(48, 48, "back").setScale(1).setInteractive({ cursor: "pointer" });
    backBtn.on("pointerdown", () => {
      if (this._activeConfirmDismiss || this._backBtnBusy) return;
      this._backBtnBusy = true;
      playOutSound(this);
      this.tweens.add({ targets: backBtn, scale: 0.6, duration: 80, yoyo: true });
      this.time.delayedCall(160, () => {
        this._backBtnBusy = false;
        if (this.isHost) {
          this._showConfirm(
            "Bạn là chủ phòng.\nRời phòng sẽ XÓA phòng này.\nBạn có chắc chắn muốn rời?",
            () => {
              voiceChat.leave();
              this.socket?.emit("room:leave");
              this.time.delayedCall(300, () => this.scene.start("RoomListScene"));
            }
          );
        } else {
          this._showConfirm("Bạn có muốn rời phòng không?", () => {
            voiceChat.leave();
            this.socket?.emit("room:leave");
            this.time.delayedCall(300, () => this.scene.start("RoomListScene"));
          });
        }
      });
    });

    const roomType  = rd.is_private ? "NỘI BỘ" : "TỰ DO";
    const titleStr  = `PHÒNG ${roomType} SỐ ${rd.id}`;
    this.add.text(105, 55, titleStr, {
      fontFamily: "Signika",
      fontSize:   "30px",
      color:      "#ffffff",
      fontStyle:  "bold",
      stroke:     "#003388",
      strokeThickness: 6,
      shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
    }).setOrigin(0, 0.5).setPadding(8, 6, 8, 6);

    const gearIcon = this.add.image(width - 48, 48, "icon_setting")
      .setDisplaySize(60, 60)
      .setDepth(499)
      .setInteractive({ cursor: "pointer" });

    gearIcon.on("pointerdown",  () => {
      this._toggleSettingsBar(width - 48, 48);
    });
  }

  _toggleSettingsBar(gearX, gearY) {
    if (this._settingsBar) {
      this._settingsBar.forEach(o => { try { o?.destroy(); } catch(e){} });
      this._settingsBar = null;
      return;
    }

    const ICON_SIZE = 55;
    const GAP       = 12;
    const PAD_X     = 6;
    const PAD_Y     = 3;
    const icons     = [
      { key: "icon_sound" },
      { key: "icon_music" },
    ];
    // Bar bao luôn gear: kéo dài đến hết gear bên phải
    const barW = PAD_X + icons.length * ICON_SIZE + (icons.length - 1) * GAP + GAP + ICON_SIZE + PAD_X / 2;
    const barH = PAD_Y * 2 + ICON_SIZE;
    const barX = gearX + ICON_SIZE / 2 - barW;
    const barY = gearY - barH / 2;
    const D    = 498;
    const objs = [];
    const push = o => { objs.push(o); return o; };

    // Nền pill tối xanh đậm, không viền
    const bg = push(this.add.graphics().setDepth(D));
    bg.fillStyle(0x041428, 0.35);
    bg.fillRoundedRect(barX, barY, barW, barH, barH / 2);

    // Zone cursor pointer bao toàn bar
    push(this.add.zone(barX + barW/2, barY + barH/2, barW, barH)
      .setInteractive({ useHandCursor: true, cursor: "pointer" }).setDepth(D + 0.5));

    // Sound + Music icons
    icons.forEach((item, i) => {
      const ix = barX + PAD_X + i * (ICON_SIZE + GAP) + ICON_SIZE / 2;
      const iy = barY + barH / 2;
      const isMusicBtn = item.key === "icon_music";
      const img = push(this.add.image(ix, iy, item.key)
        .setDisplaySize(ICON_SIZE, ICON_SIZE).setDepth(D + 1)
        .setInteractive({ useHandCursor: true, cursor: "pointer" }));

      const drawState = () => {
        const active = isMusicBtn ? isMusicEnabled() : isSoundEnabled();
        const texKey = active ? item.key : getGrayscaleTexture(this, item.key);
        img.setTexture(texKey).setDisplaySize(ICON_SIZE, ICON_SIZE);
        img.clearTint();
        img.setAlpha(1);
      };
      drawState();

      img.on("pointerover",  () => img.setAlpha(0.85));
      img.on("pointerout",   () => drawState());
      img.on("pointerdown",  () => {
        if (isMusicBtn) {
          setMusicEnabled(this, !isMusicEnabled());
        } else {
          setSoundEnabled(this, !isSoundEnabled());
        }
        drawState();
        this.tweens.add({ targets: img, alpha: 0.5, duration: 60, yoyo: true });
      });
    });

    this._settingsBar = objs;

    // Slide in từ phải
    objs.forEach(o => { if (o?.x !== undefined) o.x += barW * 0.6; });
    this.tweens.add({
      targets: objs.filter(o => o?.x !== undefined),
      x: `-=${barW * 0.6}`, duration: 200, ease: "Back.easeOut"
    });

    // Đóng khi click ngoài — delay để tránh trigger ngay
    this.time.delayedCall(250, () => {
      if (!this._settingsBar) return;
      const onDown = (p) => {
        const inBar = p.x >= barX - 4 && p.x <= barX + barW + 4 && p.y >= barY - 4 && p.y <= barY + barH + 4;
        if (!inBar) {
          this._settingsBar?.forEach(o => { try { o?.destroy(); } catch(e){} });
          this._settingsBar = null;
          this.input.off("pointerdown", onDown);
        }
      };
      this.input.on("pointerdown", onDown);
    });
  }

  // ══════════════════════════════════════════════════════════════════════
  // VS BADGE
  // ══════════════════════════════════════════════════════════════════════
  _buildVsBanner(cx, cy) {
    if (!this._isTeam) return;
    this.add.image(cx, cy - 110, "versus2").setOrigin(0.5).setDisplaySize(150, 150).setDepth(2);
  }

  // ══════════════════════════════════════════════════════════════════════
  // HOST STATUS / COUNTDOWN (phía trên bottom panel)
  // ══════════════════════════════════════════════════════════════════════
  _buildHostStatus(width, height) {
    const cx = width / 2;
    const cy = height - 148;

    const minP      = this._isTeam ? 4 : 2;
    const statusMsg = this._isTeam
      ? "Team 2v2: cần đủ 4 người\nvà tất cả sẵn sàng"
      : `Solo: cần ít nhất ${minP} người\nvà tất cả sẵn sàng`;

    this._hostStatusText = this.add.text(cx, cy, statusMsg, {
        fontFamily: "Signika",
        fontSize:   "17px",
        color:      "#ffffff",
        fontStyle:  "bold",
        stroke:     "#0022666a",
        strokeThickness: 3,
        align:      "center",
        wordWrap:   { width: 260 }
      }).setOrigin(0.5);
  }

  // ══════════════════════════════════════════════════════════════════════
  // BOTTOM PANEL — layout mới: chat trái | action giữa | room info phải
  // ══════════════════════════════════════════════════════════════════════
  _buildBottomPanel(width, height) {
    const panelH = 170;
    const panelY = height - panelH;
    const panelW = width - 16;
    const panelX = 8;
    const midY   = panelY + panelH / 2;
    const chatW  = Math.floor(width * 0.32);

    // ── CHAT WIDGET (room channel) ────────────────────────────────
    // ChatWidget được build lần đầu không có socket (socket chưa sẵn sàng).
    // Sau khi room:players về, gọi _rebuildChatWidget() để gắn socket thật.
    this._chatW = chatW;
    this._chatPanelY = panelY;
    this._chatPanelH = panelH;
    this._chatWidget?.destroy();
    this._chatWidget = null;

    // ── DIVIDER chat | action ─────────────────────────────────────
    const dg = this.add.graphics();
    dg.lineStyle(1, 0x55aadd, 0.35);
    dg.lineBetween(chatW + 8, panelY + 14, chatW + 8, panelY + panelH - 14);

    // ── ACTION BUTTON — giữa ─────────────────────────────────────
    this._bottomPanelMidY   = midY;
    this._bottomPanelX      = panelX;
    this._bottomPanelCol1CX = width / 2;

    // ── ROOM INFO — khung viền đứt bên phải ──────────────────────
    const rd      = this.roomData;
    const betAmt  = Number(rd.bet ?? rd.bet_ecoin ?? 0);
    const betStr  = betAmt >= 1000000
      ? (betAmt / 1000000).toFixed(betAmt % 1000000 === 0 ? 0 : 1) + "M"
      : betAmt >= 1000 ? (betAmt / 1000) + "K" : betAmt + "";

    const riW  = Math.floor(panelW * 0.26);
    const riH  = panelH - 50;
    const riX  = panelX + panelW - riW - 12;
    const riY  = panelY + 25;
    const riR  = 12;

    const riG = this.add.graphics();
    riG.fillStyle(0x000000, 0.1);
    riG.fillRoundedRect(riX, riY, riW, riH, riR);

    // --- CẤU HÌNH NÉT ĐỨT ---
    const dashLen = 3, dashGap = 3;
    riG.lineStyle(1.2, 0x1e4a8d, 0.6);

    const drawDash = (x1, y1, x2, y2) => {
      const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
      const ang  = Phaser.Math.Angle.Between(x1, y1, x2, y2);
      for (let d = 0; d < dist; d += dashLen + dashGap) {
        const e = Math.min(d + dashLen, dist);
        riG.beginPath();
        riG.moveTo(x1 + Math.cos(ang) * d, y1 + Math.sin(ang) * d);
        riG.lineTo(x1 + Math.cos(ang) * e, y1 + Math.sin(ang) * e);
        riG.strokePath();
      }
    };
    const drawArc = (cx, cy, r, startA, endA) => {
      const arcLen = r * Math.abs(endA - startA);
      const steps  = Math.ceil(arcLen / (dashLen + dashGap));
      for (let i = 0; i < steps; i++) {
        const t1 = i / steps;
        const t2 = Math.min((i + 0.4) / steps, 1); // 0.4 giúp khe hở góc đều hơn
        const a1 = startA + (endA - startA) * t1;
        const a2 = startA + (endA - startA) * t2;
        riG.beginPath();
        riG.arc(cx, cy, r, a1, a2);
        riG.strokePath();
      }
    };

    drawDash(riX + riR, riY, riX + riW - riR, riY);
    drawDash(riX + riW, riY + riR, riX + riW, riY + riH - riR);
    drawDash(riX + riW - riR, riY + riH, riX + riR, riY + riH);
    drawDash(riX, riY + riH - riR, riX, riY + riR);
    drawArc(riX + riR, riY + riR, riR, Math.PI, Math.PI * 1.5);
    drawArc(riX + riW - riR, riY + riR, riR, Math.PI * 1.5, Math.PI * 2);
    drawArc(riX + riW - riR, riY + riH - riR, riR, 0, Math.PI * 0.5);
    drawArc(riX + riR, riY + riH - riR, riR, Math.PI * 0.5, Math.PI);

    // --- MAP VỚI VIỀN TRẮNG VÀ ẢNH ĐƯỢC BO GÓC ---
    const mapTexture = this.textures.get("map1").getSourceImage();
    const maxMapArea = riH - 16; 
    const radius = 6; // Độ bo góc

    const scale = Math.min(maxMapArea / mapTexture.width, maxMapArea / mapTexture.height);
    const finalMapW = mapTexture.width * scale;
    const finalMapH = mapTexture.height * scale;

    const mapX = riX + 18; 
    const mapY = riY + (riH - finalMapH) / 2; 
    
    // 1. Vẽ viền trắng (Graphics)
    const mapBg = this.add.graphics();
    mapBg.lineStyle(2.5, 0xffffff, 1.5); 
    mapBg.strokeRoundedRect(mapX, mapY, finalMapW, finalMapH, radius);
    mapBg.setDepth(2); // Cho viền nằm trên ảnh cho sắc nét

    // 2. Thêm ảnh map
    const mapImg = this.add.image(mapX + finalMapW/2, mapY + finalMapH/2, "map1");
    mapImg.setScale(scale);
    mapImg.setDepth(1);

    // 3. Tạo MASK để bo góc ảnh (Đây là phần quan trọng nhất)
    const maskShape = this.add.graphics();
    maskShape.fillStyle(0xffffff);
    // Vẽ một hình tương tự như ảnh nhưng dùng fill để làm mặt nạ
    maskShape.fillRoundedRect(mapX, mapY, finalMapW, finalMapH, radius);
    
    // Áp mặt nạ vào ảnh
    const mask = maskShape.createGeometryMask();
    mapImg.setMask(mask);

    // --- MỨC CƯỢC ---
    const betStartX = mapX + finalMapW + 6;
    const betCX = betStartX + (riX + riW - betStartX) / 2;
    const betLabelY = riY + riH / 2 - 18;
    const betValueY = riY + riH / 2 + 16;

    const betLabel = this.add.text(betCX, betLabelY, "Mức cược", {
      fontFamily:"Signika", fontSize:"22px", color:"#ffffff", fontStyle:"bold"
    }).setOrigin(0.5);

    const coinSize = 28;
    const betTextObj = this.add.text(0, betValueY, betStr, {
      fontFamily:"Signika", fontSize:"26px", color:"#ffffff", fontStyle:"bold"
    }).setOrigin(0, 0.5);
    
    // Căn trái với "Mức cược"
    const betLeftX = betLabel.x - betLabel.width / 2;
    const coin = this.add.image(betLeftX + coinSize / 2, betValueY, "coin").setDisplaySize(coinSize, coinSize).setOrigin(0.5);
    betTextObj.setX(coin.x + coinSize / 2 + 6);
  }

  _appendChatLine(text) {
    if (!this._chatBox) return;
    const cb = this._chatBox;
    const maxLines = Math.floor(cb.h / cb.lineH);

    // Xóa dòng cũ nếu quá
    if (cb.lines.length >= maxLines) {
      const old = cb.lines.shift();
      try { old?.destroy(); } catch(e) {}
      // Dịch các dòng còn lại lên
      cb.lines.forEach((t, i) => { t.y = cb.y + i * cb.lineH; });
    }

    const y = cb.y + cb.lines.length * cb.lineH;
    const t = this.add.text(cb.x, y, text, {
      fontFamily: "Signika", fontSize: "12px",
      color: "#cce8ff", stroke: "#001133", strokeThickness: 2,
      wordWrap: { width: cb.w }
    });
    cb.lines.push(t);
  }

  // ══════════════════════════════════════════════════════════════════════
  // ACTION BUTTON (dùng cho cả Bắt Đầu & Sẵn Sàng)
  // ══════════════════════════════════════════════════════════════════════
  _buildActionBtn(bx, by, bw, bh, c1, c2, label, enabled, cb) {
    const btn = createCandyPillButton(this, {
      x: bx, y: by, w: bw, h: bh,
      label,
      colorHint: c1,
      depth: 5,
      zoneDepth: 7,
      disabled: !enabled,
      onClick: enabled ? cb : null,
    });

    if (this._bottomPanelGroup) {
      this._bottomPanelGroup.push(btn.img, btn.zone);
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // CHAT LOG
  // ══════════════════════════════════════════════════════════════════════
  _buildChatLog(width, height) {
    // Chat log đã được tích hợp vào _buildBottomPanel
  }

  // ══════════════════════════════════════════════════════════════════════
  // START COUNTDOWN OVERLAY
  // ══════════════════════════════════════════════════════════════════════
  _triggerStartCountdown(width, height) {
    this._hostStatusText?.destroy();
    this._countdownTimer?.destroy();

    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.6);
    overlay.fillRect(0, 0, width, height);

    let n = 3;
    const cTxt = this.add.text(width / 2, height / 2, String(n), {
      fontFamily: "Signika",
      fontSize:   "130px",
      color:      "#ffd700",
      fontStyle:  "bold",
      stroke:     "#553300",
      strokeThickness: 8,
      shadow: { offsetX: 4, offsetY: 5, color: "#220000", blur: 8, fill: true }
    }).setOrigin(0.5);

    const tick = () => {
      // Tween chỉ visual — không ảnh hưởng logic
      if (this.tweens) {
        this.tweens.add({ targets: cTxt, scaleX: 1.4, scaleY: 1.4, duration: 250, yoyo: true });
      }
      n--;
      // Dùng setTimeout native — không bị throttle khi tab ẩn
      setTimeout(() => {
        if (!cTxt?.active) return;
        if (n > 0) {
          cTxt.setText(String(n));
          tick();
        } else {
          cTxt.setText("BẮT ĐẦU!");
          cTxt.setStyle({ color: "#00ff88", stroke: "#005522" });
          setTimeout(() => {
            this._transitioningToBoard = true;
            voiceChat.detachForSceneTransition();
            if (this.socket) {
              this.socket.current_room_id = null;
              this.registry.set("gameSocket", this.socket);
            }
            const boardData = {
              roomData: this.roomData,
              players:  this.players.filter(Boolean).map(p => ({
                user_id:        p.user_id,
                name:           p.name,
                character_name: p.character_name,
                skin_id:        p.skin_id,
                active_bg_path: p.active_bg_path || null,
              }))
            };
            this.scene.launch("BoardScene", boardData);
            setTimeout(() => {
              this.game.canvas.style.filter = "";
              this.scene.stop("RoomScene");
            }, 200);
          }, 550);
        }
      }, 1000);
    };
    tick();
  }

  // ══════════════════════════════════════════════════════════════════════
  // SHARED HELPERS
  // ══════════════════════════════════════════════════════════════════════

  _buildPillBtn(bx, by, bw, bh, c1, c2, label, cb) {
    const br = bh / 2;
    const g  = this.add.graphics();
    const draw = (hover = false) => {
      g.clear();
      g.fillStyle(c1, 0.22);
      g.fillRoundedRect(bx - bw/2 - 7, by - bh/2 - 7, bw + 14, bh + 14, br + 5);
      g.fillStyle(0x000000, 0.28);
      g.fillRoundedRect(bx - bw/2 + 4, by - bh/2 + 6, bw, bh, br);
      g.fillGradientStyle(c1, c1, c2, c2, 1);
      g.fillRoundedRect(bx - bw/2, by - bh/2, bw, bh, br);
      g.fillStyle(0xffffff, hover ? 0.32 : 0.20);
      g.fillRoundedRect(bx - bw/2 + 8, by - bh/2 + 5, bw - 16, bh / 3, br - 4);
      g.lineStyle(2, 0xffffff, 0.45);
      g.strokeRoundedRect(bx - bw/2, by - bh/2, bw, bh, br);
    };
    draw(false);
    const txt = this.add.text(bx, by, label, {
      fontFamily: "Signika",
      fontSize:   Math.round(bh * 0.42) + "px",
      color:      "#ffffff",
      fontStyle:  "bold",
      stroke:     "#000000",
      strokeThickness: 3,
    }).setOrigin(0.5);
    this.tweens.add({
      targets: g, alpha: { from: 1, to: 0.82 },
      duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut"
    });
    const zone = this.add.zone(bx, by, bw, bh).setInteractive({ cursor: "pointer" });
    zone.on("pointerover",  () => { draw(true); });
    zone.on("pointerout",   () => { draw(false); });
    zone.on("pointerdown",  () => {
      this.tweens.add({ targets: [g, txt], scaleX: 0.96, scaleY: 0.96, duration: 60, yoyo: true });
      cb();
    });
  }

  _buildCircleIconBtn(bx, by, iconKey, cb) {
    const icon = this.add.image(bx, by, iconKey).setInteractive({ cursor: "pointer" });
    icon.on("pointerover",  () => this.tweens.add({ targets: icon, scale: 1.08, duration: 100 }));
    icon.on("pointerout",   () => this.tweens.add({ targets: icon, scale: 1,    duration: 100 }));
    icon.on("pointerdown",  () => {
      this.tweens.add({ targets: icon, scale: 0.88, duration: 80, yoyo: true });
      cb();
    });
  }

  // ── Toast notification ────────────────────────────────────────────────
  _showToast(message, duration = 2200) {
    const { width, height } = this.scale;
    const toast = this.add.text(width / 2, height - 160, message, {
      fontFamily: "Signika", fontSize: "15px",
      color: "#ffffff",
      backgroundColor: "#00000099",
      padding: { x: 18, y: 10 },
      stroke: "#002244",
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(300).setAlpha(0);
    this.tweens.add({
      targets: toast, alpha: 1, y: height - 170,
      duration: 200,
      onComplete: () => {
        this.time.delayedCall(duration, () => {
          this.tweens.add({ targets: toast, alpha: 0, duration: 300,
            onComplete: () => toast.destroy() });
        });
      }
    });
  }

  // ── Alert modal ────────────────────────────────────────────────────────
  _showAlert(message, onOk = null) {
    const { width, height } = this.scale;
    const D = 200;
    const bw = 360, bh = 160;
    const bx = width / 2 - bw / 2, by = height / 2 - bh / 2;
    const allObjs = [];
    const dismiss = () => {
      allObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      if (onOk) onOk();
    };

    const dim = this.add.graphics().setDepth(D);
    dim.fillStyle(0x000000, 0.55);
    dim.fillRect(0, 0, width, height);
    allObjs.push(dim);

    const box = this.add.graphics().setDepth(D + 1);
    box.fillStyle(0x000000, 0.25);
    box.fillRoundedRect(bx + 4, by + 6, bw, bh, 16);
    box.fillGradientStyle(0xfff9e8, 0xfff9e8, 0xf2e098, 0xf2e098, 1);
    box.fillRoundedRect(bx, by, bw, bh, 16);
    box.lineStyle(3, 0x8b5e1a, 1);
    box.strokeRoundedRect(bx, by, bw, bh, 16);
    allObjs.push(box);

    const txt = this.add.text(width / 2, by + 55, message, {
      fontFamily: "Signika", fontSize: "16px", color: "#5a2d00",
      fontStyle: "bold", align: "center", lineSpacing: 6,
      wordWrap: { width: bw - 40 }
    }).setOrigin(0.5).setDepth(D + 2);
    allObjs.push(txt);

    const okG = this.add.graphics().setDepth(D + 2);
    const okX = width / 2, okY = by + bh - 28;
    const okW = 110, okH = 38;
    okG.fillGradientStyle(0xff6600, 0xff6600, 0xff9900, 0xff9900, 1);
    okG.fillRoundedRect(okX - okW/2, okY - okH/2, okW, okH, okH/2);
    okG.fillStyle(0xffffff, 0.25);
    okG.fillRoundedRect(okX - okW/2 + 6, okY - okH/2 + 5, okW - 12, okH * 0.36, okH/2 - 3);
    allObjs.push(okG);

    const okTxt = this.add.text(okX, okY, "OK", {
      fontFamily: "Signika", fontSize: "18px", color: "#ffffff",
      fontStyle: "bold", stroke: "#662200", strokeThickness: 2,
    }).setOrigin(0.5).setDepth(D + 3);
    allObjs.push(okTxt);

    const okZone = this.add.zone(okX, okY, okW, okH)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 4);
    okZone.on("pointerdown", dismiss);
    allObjs.push(okZone);
  }

  // ── Confirm modal ─────────────────────────────────────────────────────
  _showConfirm(message, onConfirm, onCancel = null) {
    if (this._activeConfirmDismiss) {
      this._activeConfirmDismiss();
    }
    const { width, height } = this.scale;
    const D = 520;
    const bw = 360, bh = 176;
    const bx = Math.round(width / 2 - bw / 2), by = Math.round(height / 2 - bh / 2);
    const allObjs = [];
    const push = (o) => { allObjs.push(o); return o; };
    const dismiss = () => {
      if (this._activeConfirmDismiss === dismiss) this._activeConfirmDismiss = null;
      allObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    };
    this._activeConfirmDismiss = dismiss;

    // Lớp phủ chặn hoàn toàn click xuống các nút phía sau
    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.55)
      .setDepth(D)
      .setInteractive());

    // Panel kem lanh bo tròn 3D chuẩn CSKH / Bạn Bè
    drawCreamBoxPanel(this, { left: bx, top: by, width: bw, height: bh, radius: 22, depth: D + 1, push });

    push(this.add.text(width / 2, by + 58, message, {
      fontFamily: "Signika", fontSize: "17px", color: "#4a2400",
      fontStyle: "bold", align: "center", lineSpacing: 5,
      wordWrap: { width: bw - 56 }
    }).setOrigin(0.5).setDepth(D + 2));

    // 2 nút Candy Pill 3D
    const btnW = 124, btnH = 38;
    const btnY = by + bh - 42;
    const mk = (cx, label, variant, cb) => {
      const b = createCandyPillButton(this, {
        x: cx, y: btnY, w: btnW, h: btnH, label, variant, depth: D + 2, zoneDepth: D + 5,
        onClick: () => { dismiss(); cb?.(); },
      });
      b.objects.forEach(push);
    };
    mk(width / 2 - 74, "Xác nhận", "red",  onConfirm);
    mk(width / 2 + 74, "Hủy",      "blue", onCancel);
  }

  _showNotice(msg) {
    const { width } = this.scale;
    const t = this.add.text(width / 2, 100, msg, {
      fontFamily: "Signika", fontSize: "16px", color: "#ffe066", fontStyle: "bold",
      stroke: "#000000", strokeThickness: 4, backgroundColor: "#000000aa", padding: { x: 14, y: 8 },
    }).setOrigin(0.5).setDepth(700);
    this.time.delayedCall(2200, () => { try { t.destroy(); } catch (e) {} });
  }

  _openInviteFriendModal() {
    if (this._inviteModalObjs?.length) return;
    const { width, height } = this.scale;
    const D = 500;
    const objs = [];
    this._inviteModalObjs = objs;
    const push = (o) => { objs.push(o); return o; };
    const close = () => {
      objs.forEach(o => { try { o.destroy(); } catch (e) {} });
      this._inviteModalObjs = [];
      this.socket?.off("friend:list", onList);
    };

    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.52).setDepth(D).setInteractive());
    const PW = 520, PH = 400;
    const px = Math.round(width / 2 - PW / 2);
    const py = Math.round(height / 2 - PH / 2 + 16);

    // Folder Tab gắn mép trên đồng bộ CSKH / FriendPanel / BagScene
    const tabImg = push(this.add.image(0, 0, "__MISSING"));
    const tabTxt = push(this.add.text(0, 0, "MỜI BẠN BÈ VÀO PHÒNG", {
      fontFamily: "Signika", fontSize: "14px", fontStyle: "bold", color: "#4a2805",
    }));
    applyFolderTabStyle(this, tabImg, tabTxt, {
      x: px + 26,
      panelTopY: py,
      w: 224,
      h: 42,
      active: true,
      depth: D,
    });

    // Khung giấy kem ấm + viền trắng + chỉ khâu đứt nét + nút X close.png nhô góc
    drawCreamModalPanel(this, {
      left: px,
      top: py,
      width: PW,
      height: PH,
      radius: 20,
      depth: D,
      title: null,
      onClose: close,
      push,
    });

    const statusTxt = push(this.add.text(width / 2, py + PH / 2, "Đang tải danh sách bạn bè...", {
      fontFamily: "Signika", fontSize: "15px", color: "#7a5422", fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 2));

    const onList = (res) => {
      if (!this._inviteModalObjs?.length) return;
      const arr = Array.isArray(res) ? res : (res?.friends || []);
      const list = arr.filter(f => f.online && !f.in_game && !f.in_room);
      if (!list.length) {
        statusTxt.setText("Không có bạn bè nào đang rảnh trực tuyến.");
        return;
      }
      statusTxt.setVisible(false);
      list.slice(0, 5).forEach((f, i) => {
        const ry = py + 56 + i * 64;
        const rowX = px + 24, rowW = PW - 48, rowH = 54;
        const rowG = push(this.add.graphics().setDepth(D + 2));
        rowG.fillGradientStyle(0xead8b2, 0xead8b2, 0xf7ebd0, 0xf7ebd0, 1);
        rowG.fillRoundedRect(rowX, ry - rowH / 2, rowW, rowH, 12);
        rowG.lineStyle(1.2, 0xb08a4c, 0.52);
        rowG.strokeRoundedRect(rowX, ry - rowH / 2, rowW, rowH, 12);

        push(this.add.text(rowX + 16, ry, f.name || f.username || "Bạn", {
          fontFamily: "Signika", fontSize: "16px", color: "#4a2400", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(D + 3));

        const bx = px + PW - 78;
        const inviteBtn = createCandyPillButton(this, {
          x: bx, y: ry, w: 92, h: 34,
          label: "Mời",
          variant: "green",
          depth: D + 3,
          zoneDepth: D + 5,
          onClick: () => {
            this.socket.emit("room:invite", { to_id: f.friend_uid ?? f.id, room_id: this.roomData.id });
            inviteBtn.txt?.setText("Đã mời");
            inviteBtn.zone?.disableInteractive();
            inviteBtn.img?.setAlpha(0.65);
          },
        });
        inviteBtn.objects.forEach(push);
      });
    };

    this.socket?.once("friend:list", onList);
    this.socket?.emit("friend:list");
  }

  shutdown() {
    this.registry.set("currentRoomId", null);
    if (this._unsubVoiceErr) {
      try { this._unsubVoiceErr(); } catch {}
      this._unsubVoiceErr = null;
    }
    if (!this._transitioningToBoard) {
      voiceChat.leave();
    }
    this._transitioningToBoard = false;
    this._shutdownHooked = false;
    this._chatWidget?.destroy();
    this._chatWidget = null;
    this._clearAllSlotChatBubbles();
    this._profilePanel?.destroy();
    this._profilePanel = null;
  }
}