// =============================================================================
// src/scenes/board/BoardSocketController.js — Extracted BoardScene Controller Module
// =============================================================================
import PowerDiceSystem from "../components/PowerDiceSystem.js";
import CardSystem from "../components/CardSystem.js";
import { SERVER_URL } from "../../config.js";
import { getPlayerData } from "../../server/utils/playerData.js";
import voiceChat from "../../utils/voiceChatManager.js";
import {
  playBoardBuySound, playBoardErrSound, playBoardHunterSound,
  playBoardIncreaseSound, playBoardTeacherSound, playBoardSkillSound,
  playBoardBGM, playBoardAnswerSound, playBoardCoinSound, playBoardDiceSound,
  playBoardStartSound, startFootstepSound, stopFootstepSound,
  setupClickSound,
  isMusicEnabled, isSoundEnabled, setMusicEnabled, setSoundEnabled
} from "../../utils/clickSound.js";

export const BoardSocketControllerMethods = {
  async _recoverDemoMatchIfNeeded(reason = "missing") {
    if (!this._isDemoMode || this._hasMatchSnapshot || this._demoRecovering) return false;
    if ((this._demoRecoverAttempts || 0) >= 2) return false;
    if (!this.scene?.isActive?.() || !this.socket) return false;

    const playerData = getPlayerData(this);
    const token = playerData?.token;
    if (!token) return false;

    this._demoRecovering = true;
    this._demoRecoverAttempts = (this._demoRecoverAttempts || 0) + 1;
    console.warn(`🔄 [DEMO] Recovering demo match (${reason}, attempt ${this._demoRecoverAttempts})...`);
    this._showToast?.("Đang khởi tạo lại trận thử mới...", "#38bdf8", 2400);

    try {
      const res = await fetch(`${SERVER_URL}/api/demo/start-match`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout?.(12000),
      });
      const result = await res.json();
      if (!this.scene?.isActive?.() || this._hasMatchSnapshot) return false;
      if (!result?.success || !result?.roomData?.id) {
        this._demoRecovering = false;
        this._showAlert?.(result?.message || "Không thể khởi tạo lại trận thử", "#ff5555", 3200);
        return false;
      }

      this.gameRoomId = result.roomData.id;
      const emitJoinDemo = () => {
        if (!this.scene?.isActive?.() || !this.socket?.connected) return;
        this.socket.emit("join", {
          room_id:       this.gameRoomId,
          name:          playerData?.user?.name || this.playerName || "Player",
          user_id:       playerData?.user?.id,
          characterName: this.characterName || "Dark_Oracle",
          skin:          this.mySkin || 1,
        });
        this.socket.emit("game:request_state", { room_id: this.gameRoomId });
      };

      if (this.socket.connected) {
        emitJoinDemo();
      } else {
        this.socket.once("connect", emitJoinDemo);
        this.socket.connect();
      }
      this._demoRecovering = false;
      return true;
    } catch (err) {
      console.warn("❌ [DEMO] Recovery failed:", err);
      this._demoRecovering = false;
      return false;
    }
  },

  _applyPlayerElimination(data, status) {
    const uid = Number(data.user_id);
    if (!uid || this._boardEliminations.has(uid)) return null;
    const player = data.player || this.gamePlayers?.find(p => Number(p.user_id) === uid);
    if (!player) return null;

    const entry = { ...player, status };
    this._boardEliminations.set(uid, entry);
    this.gamePlayers = (this.gamePlayers || []).filter(p => Number(p.user_id) !== uid);
    try {
      const session = JSON.parse(localStorage.getItem("activeGame") || "null");
      if (session && Number(session.room_id) === Number(this.gameRoomId)) {
        const eliminated_players = [...this._boardEliminations.values()];
        localStorage.setItem("activeGame", JSON.stringify({ ...session, eliminated_players }));
      }
    } catch {}

    for (const [index, state] of Object.entries(this.cellStates || {})) {
      if (Number(state.owner_user_id) !== uid) continue;
      const cell = this.boardPath?.[index];
      if (cell) this.clearCell(cell);
      delete this.cellStates[index];
    }
    this._refreshAllCellComboBadges?.();

    const sprite = Object.values(this.otherPlayers || {}).find(p => Number(p.user_id) === uid);
    sprite?.setVisible(false);
    sprite?.shadow?.setVisible(false);
    sprite?.nameText?.setVisible(false);

    if (Number(this._turnRollTimerState?.userId) === uid) this._stopTurnRollTimer();
    const panel = this.playerPanels?.find(p => Number(p.userId) === uid);
    this._stampEliminatedPlayer(panel, status, true);
    this._refreshPlayerPanelsFromGameState();
    return entry;
  },

  handleReconnect() {
    console.log("🔄 BoardScene: Handling reconnect...");
    
    if (!this.socket || !this.gameRoomId) {
      console.warn("⚠️ Cannot reconnect - no socket or room ID");
      return;
    }

    // Nếu socket đã connected → force rejoin
    if (this.socket.connected) {
      console.log("✅ Socket connected - rejoining room");
      const playerData = JSON.parse(localStorage.getItem("playerData") || "{}");
      
      this.socket.emit("join", {
        room_id:       this.gameRoomId,
        name:          playerData?.user?.name || "Player",
        user_id:       playerData?.user?.id,
        characterName: this.characterName || "Dark_Oracle",
        skin:          this.mySkin || 1
      });

      // Request lại game state
      setTimeout(() => {
        this.socket.emit("game:request_state", { room_id: this.gameRoomId });
      }, 500);
    } else {
      // Socket chưa connected → force reconnect
      console.log("⚠️ Socket disconnected - attempting reconnect");
      this.socket.connect();
    }
  },

  _normalizeTarotIds(raw) {
  let ids = raw ?? [];
  if (typeof ids === "string") {
    try { ids = JSON.parse(ids); } catch { ids = []; }
  }
  if (!Array.isArray(ids)) ids = [];
  return ids.map(Number).filter(Boolean).slice(0, 2);
},

_estimateServerNowMs() {
  return Date.now() + Number(this.serverClockOffsetMs || 0);
},

_ingestTarotPlayerData(player) {
  if (!player?.user_id) return;

  const userId = Number(player.user_id);
  const activeIds = this._normalizeTarotIds(player.active_tarot_ids);

  this.tarotStateByUserId[userId] = {
    tarot_runtime: player.tarot_runtime || this.tarotStateByUserId[userId]?.tarot_runtime || {},
    cooldown_seconds_left: [],
    used_tarot_this_turn: !!player.used_tarot_this_turn
  };

  if (Array.isArray(player.tarot_cards)) {
    this.tarotCardsByUserId[userId] = player.tarot_cards;
  }

  if (activeIds.length) {
    this.updatePlayerTarotSlotsByUserId(userId, activeIds);
  }
},

_refreshPlayerTarotCooldownByUserId(userId) {
  const panel = this.playerPanels?.find(p => p.userId === userId);
  if (!panel || !panel.tarotSlots) return;

  const runtime = this.tarotStateByUserId?.[userId]?.tarot_runtime || {};
  const ids = this._normalizeTarotIds(
    this.gamePlayers?.find(p => Number(p.user_id) === Number(userId))?.active_tarot_ids
  );

  // Cooldown tính bằng số lần đổ xúc xắc còn lại
  const rollsLeft = ids.map((id) => {
    return Math.max(0, Number(runtime?.[id]?.cooldown_turns_left ?? 0));
  });

  this.updatePlayerTarotCooldownsByUserId(userId, rollsLeft);
},

_refreshAllTarotCooldownUIs() {
  (this.gamePlayers || []).forEach((p) => {
    this._refreshPlayerTarotCooldownByUserId(Number(p.user_id));
  });
},

_startTarotUiTicker() {
  // Cooldown theo rolls — không cần ticker giây, refresh khi nhận event từ server
},

_canUseTarotNow() {
  const myUid = this._myUserId();
  const myState = this.tarotStateByUserId?.[myUid];

  if (!this.isMyTurn || !this.canRoll || this.mustAnswerNext) return false;
  if (myState?.used_tarot_this_turn) return false;

  // Kiểm tra có ít nhất 1 thẻ đã hết cooldown (cooldown_turns_left === 0)
  const me = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(myUid));
  const activeIds = this._normalizeTarotIds(me?.active_tarot_ids);
  if (!activeIds.length) return false;

  const runtime = myState?.tarot_runtime || {};
  const hasUsableCard = activeIds.some(id => {
    const rt = runtime[id] || {};
    return Number(rt.cooldown_turns_left ?? 0) === 0;
  });

  return hasUsableCard;
},

_bindMyTarotSlotClicks() {
  const myUid = this._myUserId();
  const myPanel = this.playerPanels?.find(p => Number(p.userId) === Number(myUid));
  if (!myPanel?.tarotSlots) return;

  myPanel.tarotSlots.forEach((slot) => {
    const hitTarget = slot?.zone || slot?.icon;
    if (!hitTarget || hitTarget._tarotBound) return;

    hitTarget._tarotBound = true;
    hitTarget.setInteractive({ useHandCursor: true });

    hitTarget.on("pointerover", () => {
      if (!slot.tarotId || !slot.icon?.active) return;
      const baseSc = slot._baseScale || slot.icon.scaleX || 1;
      this.tweens.killTweensOf(slot.icon);
      this.tweens.add({
        targets: slot.icon,
        scaleX: baseSc * 1.09,
        scaleY: baseSc * 1.09,
        duration: 100,
        ease: "Sine.easeOut",
      });
    });

    hitTarget.on("pointerout", () => {
      if (!slot.icon?.active) return;
      const baseSc = slot._baseScale || slot.icon.scaleX || 1;
      this.tweens.killTweensOf(slot.icon);
      this.tweens.add({
        targets: slot.icon,
        scaleX: baseSc,
        scaleY: baseSc,
        duration: 100,
        ease: "Sine.easeOut",
      });
    });

    hitTarget.on("pointerdown", () => {
      if (!slot.tarotId) return;
      this._openTarotModal(slot.tarotId);
    });
  });
},

_openTarotModal(focusTarotId = null) {
  this.tarotModal?.open(focusTarotId);
},

// _openTarotModal()  { this.tarotModal?.open();  }

_closeTarotModal() { this.tarotModal?.close(); },

  setupSocketEvents() {
    // ── currentPlayers ──────────────────────────────────────────
    this.socket.on("currentPlayers", (players) => {
      if (this.gameRoomId && this._hasMatchSnapshot) return;
      Object.values(this.otherPlayers).forEach(p => {
        p.shadow?.destroy();
        p.nameText?.destroy();
        p.destroy();
      });
      this.otherPlayers = {};

      const myUid = Number(this._myUserId?.() || 0);
      const roomId = Number(this.gameRoomId || 0);
      const allowedUids = this.gamePlayers?.length
        ? new Set(this.gamePlayers.map(gp => Number(gp.user_id)))
        : null;

      const list = Object.values(players || {});
      list.forEach(player => {
        if (!player || player.id === this.socket.id) return;
        if (myUid && Number(player.user_id) === myUid) return;
        if (roomId && player.room_id != null && Number(player.room_id) !== roomId) return;
        if (allowedUids && !allowedUids.has(Number(player.user_id))) return;
        this.addOtherPlayer(player);
      });
      this._refreshPlayerPanelsFromGameState();
    });

    // Thêm vào setupSocketEvents
    this.socket.on('game:extra_move', (data) => {
      if (data.user_id === this._myUserId()) {
        this._movePlayerSteps(data.steps, () => {
          this.socket.emit('game:move_done', { room_id: this.gameRoomId, cell_index: this.currentIndex });
        });
      }
    });

    this.socket.on('game:extra_turn', (data) => {
      if (data.user_id === this._myUserId()) {
        this.isMyTurn = true;
        this.canRoll = true;
        this._applyTurnState();
        this._updateTurnInfo();
        this._showTurnBanner('✨ Lượt thêm từ Xúc Xắc Ma Thuật!', '#ffcc44');
      }
    });

    this.socket.on('game:steal_effect', (data) => {
      const isMe = Number(data.user_id) === Number(this._myUserId());
      const amt = Number(data.total ?? data.amount ?? 0);
      this._showToast(`${isMe ? 'Bạn' : data.name} đã thu ${this._formatMoney(amt)} từ đối thủ!`,
        isMe ? '#ffdd55' : '#ff8844');
      this.abilityVfx?.tarotTransfer(data);
      this._updatePlayerStatsInUI();
    });

    this.socket.on('game:rent_refund', (data) => {
      if (data.user_id === this._myUserId()) {
        this._showToast(`🛡️ Thần Giữ Của hoàn trả ${this._formatMoney(data.amount)}!`, '#88ff88');
        this._updatePlayerStatsInUI();
      }
    });

    // ── Loading Barrier thật (cập nhật % tải của từng người chơi) ─
    this.socket.on("game:loading_status", (data) => {
      this._updateLoadingStatus?.(data);
    });

    // ── Đo Ping real-time (ms) ───────────────────────────────────
    this.socket.on("net:pong", (data) => {
      if (!data?.sent_at) return;
      const rtt = Math.max(1, Date.now() - Number(data.sent_at));
      this._updateMyPingIndicator?.(rtt);
    });
    this.socket.on("game:player_pings", (data) => {
      if (data?.pings) this._updateAllPlayerPings?.(data.pings);
    });

    // ── game:init ────────────────────────────────────────────────
    this.socket.on("game:init", (data) => {
      if (!Array.isArray(data?.players) || (this.gameRoomId && Number(data.room_id) !== Number(this.gameRoomId))) return;
      this._hasMatchSnapshot = true;
      if (this._demoRecoveryTimer) {
        clearTimeout(this._demoRecoveryTimer);
        this._demoRecoveryTimer = null;
      }
      this._demoRecovering = false;
      this._hideReconnectingIndicator();
      const myUid = this._myUserId();
      this.gamePlayers = data.players;
      const buffs = data.players.find(p => Number(p.user_id) === Number(myUid))?.lab_buffs;
      if (buffs?.length) {
        const names = { buff_start_cash: "Tài Lộc +10%", buff_shield_rent: "Bảo Hộ −20%", buff_quiz_5050: "Trí Tuệ 50/50" };
        this._showToast("Bùa trợ chiến · " + buffs.map(key => names[key]).join(" · "), "#ffde85", 3200);
      }
      this._quickDuel = data.quick_duel || this._quickDuel;
      this._rollLimit = Number(data.roll_limit) || 0;
      this._rollCount = Number(data.roll_count) || 0;
      this._syncSoloClock(data.solo_duel);
      let eliminated = data.eliminated_players;
      if (!Array.isArray(eliminated)) {
        try {
          const session = JSON.parse(localStorage.getItem("activeGame") || "null");
          if (Number(session?.room_id) === Number(data.room_id)) eliminated = session?.eliminated_players;
        } catch {}
      }
      const activeUserIds = new Set(data.players.map(player => Number(player.user_id)));
      // Dọn mọi sprite lạc phòng (vd: [BOT] từ phòng khác) không thuộc danh sách người chơi trận này
      for (const [key, op] of Object.entries(this.otherPlayers || {})) {
        const opUid = Number(op?.user_id || 0);
        if (!opUid || !activeUserIds.has(opUid) || opUid === Number(myUid)) {
          op?.shadow?.destroy();
          op?.nameText?.destroy();
          op?.destroy();
          delete this.otherPlayers[key];
        }
      }
      for (const [uid] of this._boardEliminations) {
        if (activeUserIds.has(uid)) this._boardEliminations.delete(uid);
      }
      for (const player of Array.isArray(eliminated) ? eliminated : []) {
        if (!player?.user_id || activeUserIds.has(Number(player.user_id))) continue;
        this._boardEliminations.set(Number(player.user_id), player);
        const sprite = Object.values(this.otherPlayers || {}).find(p => Number(p.user_id) === Number(player.user_id));
        sprite?.setVisible(false);
        sprite?.shadow?.setVisible(false);
        sprite?.nameText?.setVisible(false);
      }
      this.cellStates = data.cellStates || {};
      this._renderAllCells(this.cellStates);
      this.abilityVfx?.syncMarkers({ cells: this.cellStates });
      this.isMyTurn = (data.current_turn_user_id === myUid);
      this.currentTurnUserId = data.current_turn_user_id;
      this.currentTurnNumber = Number(data.turn_number || 1);
      this._matchMode = data.match_mode;
      this._fatePending = Boolean(data.fate_pending);
      this.canRoll = this.isMyTurn && !this._fatePending;
      this.gameRoomId = data.room_id || this.gameRoomId;
      this.serverClockOffsetMs = Number(data.server_now_ms || Date.now()) - Date.now();
      if (this.gameRoomId && this.socket) {
        voiceChat.join(this.socket, this.gameRoomId, myUid, this.playerName);
        if (!this._unsubVoiceErr) {
          this._unsubVoiceErr = voiceChat.onError((msg) => this._showToast?.(msg, "#ff6666", 3000));
        }
      }

      // ── Lưu session reconnect ────────────────────────────────
      if (!this._isDemoMode) try {
        localStorage.setItem("activeGame", JSON.stringify({
          room_id:     data.room_id,
          match_mode:  data.match_mode || "solo_4",
          bet_ecoin:   data.bet_ecoin,
          roomData:    { id: data.room_id, match_mode: data.match_mode, bet_ecoin: data.bet_ecoin, quick_duel: this._quickDuel, roll_limit: this._rollLimit },
          eliminated_players: [...this._boardEliminations.values()],
          saved_at:    Date.now(),
        }));
      } catch(e) {}
      // Nhạc nền khi vào trận — dừng nhạc lobby nếu còn chạy
      try {
        const lobbyBgm = this.sound.get("lobby_bgm");
        if (lobbyBgm?.isPlaying) lobbyBgm.stop();
      } catch(e) {}
      playBoardBGM(this);

      // Phân biệt lần vào trận mới (chạy hiệu ứng Intro như video) vs reconnect / init lần 2
      const isFirstFreshInit =
        !this._isReconnecting &&
        !this._fatePending &&
        !this._introPlayedOnce &&
        Number(data.turn_number || 1) <= 1 &&
        Object.keys(this.cellStates || {}).length === 0;

      // Cập nhật tên thật, trạng thái "Hoàn thành" + hiện huy hiệu thứ tự lượt 1st..4th
      if (this._loadingStatusTexts) {
        data.players.forEach((p, idx) => {
          const entry = this._loadingStatusTexts[p.user_id];
          const isBotPlayer = Boolean(p.is_bot || p.is_bot_controlled || Number(p.user_id) < 0);
          if (entry?.setName) entry.setName(p.name, isBotPlayer);
          if (entry?.drawStatus) entry.drawStatus("Hoàn thành", 0x16a34a);
          if (entry?.drawRankBadge) entry.drawRankBadge(p.turn_order || (idx + 1));
        });
      }
      this._loadingFallbackTimer && clearTimeout(this._loadingFallbackTimer);
      this._loadingFallbackTimer = null;

      if (isFirstFreshInit) {
        this._introPlayedOnce = true;
        this._isIntroRunning = true;
        this._playMatchStartIntro(data.players);
      } else if (!this._isIntroRunning) {
        this._hideLoadingScreen();
      }

      if (this._isReconnecting && !this._gameChatHistoryFetched) {
        this._gameChatHistoryFetched = true;
        this.socket?.emit("chat:game:history:get");
      }

      if (data.bet_ecoin) this.betEcoin = Number(data.bet_ecoin);
      this.createPlayerPanels(this.minRatio);
      this._refreshPlayerPanelsFromGameState();
      this._syncAllPlayerConnectionBadges?.();
      if (!this._isIntroRunning && !this._fatePending && this.currentTurnUserId) {
        const remainMs = Number(data.turn_remaining_ms ?? data.turn_timeout_ms ?? 15000);
        if (remainMs > 0) this._startTurnRollTimer(this.currentTurnUserId, remainMs);
      }

      data.players.forEach((gp) => {
        this._ingestTarotPlayerData(gp);
      });

      const me = data.players.find(p => Number(p.user_id) === Number(myUid));
      if (me && this.player) this._setSpriteWing(this.player, this._ownWingFromApi ?? me.wing_id ?? this.myWingId);
      if (me) {
        this.myPlanetColor = me.planet_color;
        const myColor = this._getPlayerColor(this.myPlanetColor);
        this.playerNameText.setColor(myColor);
        this.playerNameText.setText(me.name);
      }

      data.players.forEach(p => {
        const otherPlayer = this.otherPlayers[p.socket_id] ||
          Object.values(this.otherPlayers).find(op => op.user_id === p.user_id);
        if (otherPlayer) this._setSpriteWing(otherPlayer, p.wing_id);
        if (otherPlayer && otherPlayer.nameText) {
          const color = this._getPlayerColor(p.planet_color);
          otherPlayer.nameText.setColor(color);
          otherPlayer.planet_color = p.planet_color;
        }
      });

      if (!this.tarotCardsByUserId) this.tarotCardsByUserId = {};
      if (!this.tarotStateByUserId) this.tarotStateByUserId = {};

      data.players.forEach((gp) => {
        let ids = gp.active_tarot_ids;

        if (typeof ids === "string") {
          try {
            ids = JSON.parse(ids);
          } catch {
            ids = [];
          }
        }

        if (Array.isArray(ids) && ids.length) {
          this.updatePlayerTarotSlotsByUserId(gp.user_id, ids);
        }

        if (Array.isArray(gp.tarot_cards) && gp.tarot_cards.length) {
          this.tarotCardsByUserId[gp.user_id] = gp.tarot_cards;
        }

        if (gp.tarot_runtime) {
          this.tarotStateByUserId[gp.user_id] = {
            tarot_runtime: gp.tarot_runtime,
            used_tarot_this_turn: !!gp.used_tarot_this_turn
          };
        }
      });

      this._applyTurnState();
      this._updateTurnInfo();
      this._updateTurnCounter(data.turn_number || 1);
      this._updatePlayerStatsInUI();

      this._bindMyTarotSlotClicks();
      this._refreshAllTarotCooldownUIs();
      this._startTarotUiTicker();

      // ── Restore vị trí tất cả player từ game state ───────────────
      // Luôn chạy: cả lần đầu vào lẫn reconnect
      const isReconnect = this._isReconnecting;
      this._isReconnecting = false;

      data.players.forEach(p => {
        const cellIdx = Number(p.index || 0);
        const cell    = this.boardPath[cellIdx];
        if (!cell) return;

        const wx = cell.x * this.scale.width;
        const wy = cell.y * this.scale.height;
        const nameOffsetY = 140 * this.minRatio;

        if (Number(p.user_id) === Number(myUid)) {
          // ── Vị trí nhân vật mình ─────────────────────────────────
          this.currentIndex = cellIdx;
          if (this.player) {
            this.player.x = wx;
            this.player.y = wy;
          }
          this.shadow?.setPosition(wx, wy + 5);
          if (this.playerNameText) {
            this.playerNameText.x = wx;
            this.playerNameText.y = wy - nameOffsetY;
          }
        } else {
          // ── Vị trí nhân vật người khác ───────────────────────────
          // Tìm sprite theo user_id (socket_id đã đổi sau reconnect)
          let op = Object.values(this.otherPlayers).find(
            o => Number(o.user_id) === Number(p.user_id)
          );

          if (!op) {
            // Tạo sprite từ danh sách trận kể cả khi currentPlayers chưa về.
            this.addOtherPlayer({
              id:            p.socket_id,
              user_id:       p.user_id,
              name:          p.name,
              characterName: p.characterName || "Dark_Oracle",
              skin:          p.skin || 1,
              index:         cellIdx,
              planet_color:  p.planet_color,
              wing_id:       p.wing_id,
            });
            op = this.otherPlayers[p.socket_id];
          }

          if (op) {
            // Remap key sang socket_id mới nếu cần
            const oldKey = Object.keys(this.otherPlayers).find(
              k => Number(this.otherPlayers[k]?.user_id) === Number(p.user_id)
            );
            if (oldKey && p.socket_id && oldKey !== p.socket_id) {
              this.otherPlayers[p.socket_id] = op;
              delete this.otherPlayers[oldKey];
            }
            // Teleport đến vị trí đúng (không animate)
            op.x = wx;
            op.y = wy;
            op.index = cellIdx;
            if (op.shadow)   { op.shadow.x   = wx;              op.shadow.y   = wy + 5; }
            if (op.nameText) { op.nameText.x  = wx;              op.nameText.y = wy - nameOffsetY; }
            if (op.nameText && p.name && op.nameText.text !== p.name) op.nameText.setText(p.name);
          }
        }
      });

      if (isReconnect) {
        this._showToast("🔄 Đã kết nối lại ván đấu!", "#44ccff", 3000);
      }
    });

    // ── game:turn_changed ────────────────────────────────────────
    this.socket.on("game:turn_changed", (data) => {
      this._fatePending = false;
      this._fateMoveTurn = null;
      this.charSkillWidget?.closeFateChoice();
      this.charSkillWidget?._closeModal();
      this.tarotModal?.close();
      const myUid = this._myUserId();
      this.isMyTurn            = (data.current_turn_user_id === myUid);
      this.currentTurnUserId   = data.current_turn_user_id;
      this.currentTurnNumber   = Number(data.turn_number || this.currentTurnNumber || 1);
      this._syncSoloClock(data.solo_duel);
      this.currentTurnSocketId = data.socket_id || data.current_turn || null;
      this.mustAnswerNext      = !!data.must_answer;
      this.canRoll             = this.isMyTurn && !this.mustAnswerNext;

      if (!this._isIntroRunning && !this.mustAnswerNext && this.currentTurnUserId) {
        this._startTurnRollTimer(this.currentTurnUserId, data.turn_timeout_ms || 15000);
      } else {
        this._stopTurnRollTimer();
      }

      if (data.server_now_ms) {
        this.serverClockOffsetMs = Number(data.server_now_ms) - Date.now();
      }

      if (this.mustAnswerNext && this.isMyTurn) {
        this.infoText.setText("⏳ Đang tải câu hỏi...").setColor("#ff8844");
        this.powerDice?.hide();
        if (this.diceSprite) this.diceSprite.setVisible(false);
        if (this.diceShadow) this.diceShadow.setVisible(false);
        if (this.diceSprite2) this.diceSprite2.setVisible(false);
        if (this.diceShadow2) this.diceShadow2.setVisible(false);
      }

      this._applyTurnState();
      this._updateTurnInfo();
      this._updateTurnCounter(data.turn_number || 0);
      if (!this._isIntroRunning) {
        this._showTurnBanner(
          this.isMyTurn ? "🎲 Lượt của bạn! Nhấn SPACE" : `⏸ Lượt của ${data.name}...`,
          this.isMyTurn ? "#ffdd00" : "#aaaaaa"
        );
      }

        // Trong handler game:turn_changed, thêm đoạn này:
      if (this.tarotStateByUserId[myUid]) {
        // Server sẽ emit tarot_state mới, nhưng reset local ngay để UI phản hồi nhanh
        if (data.current_turn_user_id !== myUid) {
          // Lượt người khác — không reset của mình
        }
      }
      // Thêm: mở/đóng nút tarot theo lượt
      this._applyTurnState();  // dòng này đã có, đảm bảo gọi sau khi set isMyTurn

      // Tick cooldown theo lượt cho người vừa kết thúc lượt
      const prevUserId = data.prev_turn_user_id ?? data.user_id;
      if (prevUserId) this.cardSystem?.tickCooldowns(Number(prevUserId));

      this._refreshAllTarotCooldownUIs();
    });

    // ── game:dice_result — NGUỒN DUY NHẤT ───────────────────────
    //  Cả online lẫn offline đều đi qua đây.
    //  PowerDiceSystem KHÔNG tự tính kết quả — chỉ nhận từ đây.
    this.socket.on("game:dice_result", (data) => {
      if (data.roll_limit) {
        this._rollLimit = Number(data.roll_limit);
        this._rollCount = Number(data.roll_count);
        this._updateTurnCounter(data.turn_number);
      }
      // Người chơi đã tung xúc xắc -> ẩn thanh thời gian chờ tung
      this._stopTurnRollTimer(true);
      const myUid = this._myUserId();
      const isMe  = (data.socket_id === this.socket.id)
                 || (data.user_id   === myUid && this.isMyTurn);

      // Phát âm thanh cho người khác (người tung đã phát sớm hơn)
      if (!isMe) playBoardDiceSound(this);

      const diceText = (data.dice1 && data.dice2)
        ? `${data.dice1} + ${data.dice2} = ${data.dice}`
        : `${data.dice}`;

      if (isMe) {
        this._closeQuickGuide();
        this.canRoll = false;
        this._fatePending = Boolean(data.fate_choice);
        if (data.extra_turn) {
          this._showToast?.(`Đôi ${data.dice1}! Được tung thêm lượt`, "#86efac", 2200);
        }

        // Nếu PowerDice đang chờ kết quả → dùng PD animation
        if (this.powerDice?.rolling) {
          this.powerDice.playResultAnimation(data, () => {
            this._onDiceHandoff(data);
          });
        } else {
          // Fallback: PD không active, dùng animation scene cũ
          this._onDiceHandoff(data);
        }
      } else if (data.extra_turn) {
        this._showToast?.(`${data.name} tung đôi ${data.dice1} — Được đi tiếp!`, "#bae6fd", 2000);
      }
    });

    // ── game:error ────────────────────────────────────────────────
    this.socket.on("game:error", (data) => {
      const msg = String(data?.message || "");
      console.warn("game:error:", msg);
      if (
        this._isDemoMode &&
        !this._hasMatchSnapshot &&
        (data?.code === "GAME_STATE_MISSING" || /chưa sẵn sàng/i.test(msg))
      ) {
        this._recoverDemoMatchIfNeeded("game_state_missing");
        return;
      }
      playBoardErrSound(this);
      this.infoText.setText(`❌ ${msg}`);
      this.infoText.setColor("#ff4444");
      this.canRoll = this.isMyTurn && !this._fatePending;
      this.time.delayedCall(2500, () => this._updateTurnInfo());
    });

    // ── newPlayer ─────────────────────────────────────────────────
    this.socket.on("newPlayer", (player) => {
      if (!player || player.id === this.socket.id) return;
      const myUid = this._myUserId();
      if (player.user_id && myUid && Number(player.user_id) === Number(myUid)) return;
      if (this.gameRoomId && player.room_id != null && Number(player.room_id) !== Number(this.gameRoomId)) return;
      if (this.gameRoomId && this.gamePlayers?.length) {
        const inRoom = this.gamePlayers.some(p => Number(p.user_id) === Number(player.user_id));
        if (!inRoom) return;
      }
      this.addOtherPlayer(player);
    });

    // ── game:player_reconnected — người chơi kết nối lại ─────────
    // Server gửi vị trí đúng ngay sau game:request_state
    this.socket.on("game:player_reconnected", (data) => {
      const myUid = this._myUserId();
      if (Number(data.user_id) === Number(myUid)) return; // không xử lý cho chính mình

      // Tìm tất cả sprite hiện có theo user_id (tránh bị trùng lặp)
      const matchingKeys = Object.keys(this.otherPlayers).filter(
        k => Number(this.otherPlayers[k]?.user_id) === Number(data.user_id)
      );
      let op = matchingKeys.length ? this.otherPlayers[matchingKeys[0]] : null;
      // Dọn các bản sao thừa nếu có
      for (let i = 1; i < matchingKeys.length; i++) {
        const dupKey = matchingKeys[i];
        const dup = this.otherPlayers[dupKey];
        dup?.shadow?.destroy();
        dup?.nameText?.destroy();
        dup?.destroy();
        delete this.otherPlayers[dupKey];
      }

      const cellIdx = Number(data.index || 0);
      const cell    = this.boardPath[cellIdx];
      if (!cell) return;

      const wx = cell.x * this.scale.width;
      const wy = cell.y * this.scale.height;

      if (op) {
        // Sprite đã tồn tại — remap sang socket_id mới và teleport đến đúng ô
        const oldKey = Object.keys(this.otherPlayers).find(
          k => Number(this.otherPlayers[k]?.user_id) === Number(data.user_id)
        );
        if (oldKey && oldKey !== data.socket_id) {
          this.otherPlayers[data.socket_id] = op;
          delete this.otherPlayers[oldKey];
        }
        // Đặt vị trí đúng không animate
        op.x = wx;
        op.y = wy;
        op.index = cellIdx;
        const matchedGamePlayer = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(data.user_id));
        this._setSpriteWing(op, data.wing_id ?? matchedGamePlayer?.wing_id);
        if (op.shadow)   { op.shadow.x = wx; op.shadow.y = wy + 5; }
        if (op.nameText) { op.nameText.x = wx; op.nameText.y = wy - 140 * this.minRatio; }
        // Cập nhật tên nếu thay đổi
        if (op.nameText && data.name) op.nameText.setText(data.name);
        op.setVisible(true);
        op.shadow?.setVisible(true);
        op.nameText?.setVisible(true);
      } else {
        // Sprite chưa tồn tại (vd: client reload trễ) — tạo mới tại đúng ô
        this.addOtherPlayer({
          id:            data.socket_id,
          user_id:       data.user_id,
          name:          data.name,
          characterName: data.characterName || "Dark_Oracle",
          skin:          data.skin || 1,
          index:         cellIdx,
          planet_color:  data.planet_color,
          wing_id:       data.wing_id,
        });
      }

      const reconnectedGp = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(data.user_id));
      if (reconnectedGp) {
        reconnectedGp.is_connected = true;
        reconnectedGp.disconnected_at = null;
        reconnectedGp.is_bot_controlled = false;
        reconnectedGp.afk_takeover = false;
      }
      this._syncAllPlayerConnectionBadges?.();
      this._showToast(`🔄 ${data.name} đã kết nối lại`, "#44ccff", 2500);
    });

    // ── game:player_disconnected — hiển thị cố định trạng thái Mất mạng + đếm ngược trên thẻ HUD ──
    this.socket.on("game:player_disconnected", (data) => {
      if (!data) return;
      const uid = Number(data.user_id);
      const sec = Number(data.grace_seconds) || 15;
      const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === uid);
      if (gp) {
        gp.is_connected = false;
        gp.disconnected_at = Number(data.disconnected_at || Date.now());
        gp.disconnect_grace_sec = sec;
      }
      this._syncAllPlayerConnectionBadges?.();
      const myUid = this._myUserId();
      if (uid === Number(myUid)) return;
      this._showToast(`⚠️ ${data.name} mất kết nối — Bot AI sẽ chơi hộ sau ${sec}s`, "#ffbb55", 3500);
    });

    // ── game:bot_status — Tách bạch rõ BOT (AFK) vs Mất kết nối ──
    this.socket.on("game:bot_status", (data) => {
      if (!data) return;
      const uid = Number(data.user_id);
      const isBot = !!data.is_bot;
      const isAfkReason = data.reason === "afk_timeout";
      const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === uid);
      if (gp) {
        gp.is_bot_controlled = isBot;
        gp.afk_takeover = isBot ? isAfkReason : false;
        // KHÔNG gán đè is_connected = !isBot khi là AFK (người chơi vẫn đang mở máy!)
        if (!isBot) {
          gp.is_connected = true;
          gp.disconnected_at = null;
        }
      }

      // Cập nhật nhãn tên & độ rõ nhân vật trên bàn cờ (tự khôi phục sprite nếu trước đó bị mất)
      let opKey = Object.keys(this.otherPlayers || {}).find(
        k => Number(this.otherPlayers[k]?.user_id) === uid
      );
      if (!opKey && gp && uid !== Number(this._myUserId?.() || 0)) {
        this.addOtherPlayer({
          id: gp.socket_id || `bot_${this.gameRoomId}_${uid}`,
          user_id: uid,
          name: data.name || gp.name || "Player",
          characterName: gp.characterName || "Dark_Oracle",
          skin: gp.skin || 1,
          index: gp.index || 0,
          planet_color: gp.planet_color,
        });
        opKey = Object.keys(this.otherPlayers || {}).find(
          k => Number(this.otherPlayers[k]?.user_id) === uid
        );
      }
      if (opKey && this.otherPlayers[opKey]) {
        this.otherPlayers[opKey].setAlpha(1);
        if (this.otherPlayers[opKey].nameText) {
          const baseName = data.name || gp?.name || "Player";
          this.otherPlayers[opKey].nameText.setText(isBot ? `🤖 ${baseName}` : baseName);
        }
      }

      this._refreshPlayerPanelsFromGameState();
      this._syncAllPlayerConnectionBadges?.();
      const myUid = Number(this._myUserId?.() || 0);
      if (isBot) {
        this._showToast(
          isAfkReason ? `🤖 ${data.name} AFK — Bot AI đang chơi hộ` : `🤖 Bot AI đang chơi hộ ${data.name}`,
          "#66e0ff",
          3500
        );
        if (uid === myUid) this._showAfkReclaimBanner();
      } else {
        this._showToast(`✅ ${data.name} đã quay lại trận đấu!`, "#44ff88", 3000);
        if (uid === myUid) this._hideAfkReclaimBanner();
      }
    });

    // ── playerMoved ───────────────────────────────────────────────
    this.socket.on("playerMoved", (data) => {
      if (data.id === this.socket.id || (data.user_id != null && Number(data.user_id) === Number(this._myUserId()))) {
        if (data.direction === "backward" && data.steps > 0 && this.currentIndex !== data.index) {
          this._movePlayerSteps(data.steps, undefined, { direction: -1, notifyServer: false });
        }
        return;
      }

      // Tìm theo socket_id trước, fallback theo user_id (sau reconnect socket_id đổi)
      let other = this.otherPlayers[data.id];
      if (!other && data.user_id) {
        other = Object.values(this.otherPlayers).find(
          o => Number(o.user_id) === Number(data.user_id)
        );
        // Remap key sang socket_id mới
        if (other) {
          const oldKey = Object.keys(this.otherPlayers).find(
            k => Number(this.otherPlayers[k]?.user_id) === Number(data.user_id)
          );
          if (oldKey && oldKey !== data.id) {
            this.otherPlayers[data.id] = other;
            delete this.otherPlayers[oldKey];
          }
        }
      }
      if (!other && data.user_id) {
        const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(data.user_id));
        if (gp && Number(gp.user_id) !== Number(this._myUserId())) {
          this.addOtherPlayer({
            id: data.id || gp.socket_id,
            user_id: gp.user_id,
            name: gp.is_bot_controlled ? `🤖 ${gp.name}` : gp.name,
            characterName: gp.characterName || data.characterName || "Dark_Oracle",
            skin: gp.skin || data.skin || 1,
            index: gp.index || 0,
            planet_color: gp.planet_color,
          });
          other = this.otherPlayers[data.id || gp.socket_id];
        }
      }
      if (!other || other.specialMoveTarget === data.index) return;

      const startIndex  = other.index || 0;
      const targetIndex = data.index;
      const totalCells  = this.boardPath.length;

      // Nếu server báo đi lùi (send_enemy_back), animate ngược chiều
      if (data.direction === "backward") {
        const backSteps = data.steps || 2;
        let step = 0;
        const moveBack = () => {
          if (step >= backSteps) {
            other.index = targetIndex;
            const key = `board_${data.characterName||'Dark_Oracle'}_${data.skin||1}_idle`;
            if (this.anims.exists(key)) other.play(key);
            return;
          }
          const ni = ((startIndex - step - 1) + totalCells) % totalCells;
          const nc = this.boardPath[ni];
          const nx = nc.x * this.scale.width, ny = nc.y * this.scale.height;
          // Khi lùi, flip ngược lại hướng đang đứng
          if (nx > other.x) other.setFlipX(true);
          else if (nx < other.x) other.setFlipX(false);
          const rKey = `board_${data.characterName||'Dark_Oracle'}_${data.skin||1}_run_throw`;
          if (this.anims.exists(rKey)) other.play(rKey);
          this.tweens.add({
            targets: other, x: nx, y: ny, duration: 350, ease: "Sine.easeInOut",
            onUpdate: () => {
              if (other.shadow)    { other.shadow.x = other.x; other.shadow.y = other.y + 5; }
              if (other.nameText)  { other.nameText.x = other.x; other.nameText.y = other.y - 140 * this.minRatio; }
            },
            onComplete: () => { step++; moveBack(); }
          });
        };
        moveBack();
        return;
      }

      // Di chuyển tiến bình thường
      const steps = targetIndex >= startIndex
        ? targetIndex - startIndex
        : (totalCells - startIndex) + targetIndex;

      let step = 0;
      const moveNext = () => {
        if (step >= steps) {
          other.index = targetIndex;
          const key = `board_${data.characterName||'Dark_Oracle'}_${data.skin||1}_idle`;
          if (this.anims.exists(key)) other.play(key);
          return;
        }
        const ni = (startIndex + step + 1) % totalCells;
        const nc = this.boardPath[ni];
        const nx = nc.x * this.scale.width, ny = nc.y * this.scale.height;
        if (nx < other.x) other.setFlipX(true);
        else if (nx > other.x) other.setFlipX(false);
        const rKey = `board_${data.characterName||'Dark_Oracle'}_${data.skin||1}_run_throw`;
        if (this.anims.exists(rKey)) other.play(rKey);
        this.tweens.add({
          targets: other, x: nx, y: ny, duration: 350, ease: "Sine.easeInOut",
          onUpdate: () => {
            if (other.shadow) { other.shadow.x = other.x; other.shadow.y = other.y+5; }
            if (other.nameText) { other.nameText.x = other.x; other.nameText.y = other.y-140 * this.minRatio; }
          },
          onComplete: () => {
            if (ni === 0) {
              this._triggerPassStartVfxOnce?.(other?.user_id || data.user_id);
            }
            step++;
            moveNext();
          }
        });
      };
      moveNext();
    });

    // ── playerDisconnected ────────────────────────────────────────
    this.socket.on("playerDisconnected", (id) => {
      // Nếu người chơi này vẫn đang trong ván đấu (đợi reconnect / Bot AI tiếp quản) -> KHÔNG xóa nhân vật!
      const target = this.otherPlayers[id];
      if (!target) return;
      const stillInMatch = (this.gamePlayers || []).some(
        p => !p.eliminated && (p.socket_id === id || (target.user_id && Number(p.user_id) === Number(target.user_id)))
      );
      if (stillInMatch) {
        target.setAlpha(0.65);
        return;
      }
      target.shadow?.destroy();
      target.nameText?.destroy();
      target.destroy();
      delete this.otherPlayers[id];
    });

    // ── playerRolled (legacy) ─────────────────────────────────────
    this.socket.on("playerRolled", (data) => {
      if (data.id === this.socket.id) return;
      const target = this.otherPlayers[data.id];
      if (!target) return;
      const name = target.nameText?.text || "Player khác";
      this.infoText.setText(`${name} đã roll được ${data.diceValue}`);
      this.infoText.setColor("#00ff00");
      this.time.delayedCall(2000, () => this._updateTurnInfo());
    });

    this.socket.on("game:build_prompt", (data) => {
      this._showBuildPanel(data);
    });
    
    this.socket.on("game:cell_built", (data) => {
      const lv = Math.max(1, Math.min(2, Number(data.level || 1)));
      const totalInv = Number(data.total_invested ?? data.build_cost ?? 0);

      // Cập nhật cellStates
      if (!this.cellStates) this.cellStates = {};
      this.cellStates[data.cell_index] = {
        owner_user_id: data.owner_user_id,
        planet_color: data.planet_color,
        build_cost: totalInv,
        total_invested: totalInv,
        level: lv,
      };
      
      // Cập nhật cash của player (trừ đi chi phí hành động này, và cộng cho chủ cũ nếu Thâu Tóm)
      if (this.gamePlayers) {
        const player = this.gamePlayers.find(p => p.user_id === data.owner_user_id);
        if (player) {
          player.cash = (player.cash || 0) - (data.build_cost || 0);
        }
        if (data.is_buyout && data.previous_owner_id) {
          const prevOwner = this.gamePlayers.find(p => Number(p.user_id) === Number(data.previous_owner_id));
          if (prevOwner) {
            prevOwner.cash = (prevOwner.cash || 0) + (data.build_cost || 0);
          }
        }
      }
      
      // Ẩn panel hỏi mua/nâng cấp/thâu tóm
      this._closeBuildPanel();
      
      const cell = this.boardPath[data.cell_index];
      if (cell && cell.type !== 'skill') {
        const hex = this._planetColorToHex(data.planet_color);
        this.paintCellGlowAnimated(cell, hex, lv);
        if (data.is_upgrade || data.is_buyout) {
          this._playCellLevelUpFX(cell, hex, lv);
        }
      }
      this._refreshAllCellComboBadges();

      const myUid = this._myUserId();
      const isMe = data.owner_user_id === myUid;
      let msg;
      let toastCol = isMe ? "#00ff88" : "#ffffff";
      if (data.is_buyout) {
        msg = isMe
          ? `Bạn đã mua lại tinh cầu ô ${data.cell_index} (Cấp ${lv}) từ ${data.previous_owner_name || "đối thủ"}! (-${this._formatMoney(data.build_cost)})`
          : `${data.owner_name} đã mua lại tinh cầu ô ${data.cell_index} (Cấp ${lv})!`;
        toastCol = isMe ? "#d8b4fe" : "#facc15";
      } else if (data.is_upgrade) {
        msg = isMe
          ? `⬆️ Bạn đã nâng cấp ô ${data.cell_index} lên Cấp ${lv}! (-${this._formatMoney(data.build_cost)})`
          : `✨ ${data.owner_name} nâng cấp ô ${data.cell_index} lên Cấp ${lv}!`;
        toastCol = "#ffe066";
      } else {
        msg = isMe
          ? `✅ Bạn đã đặt tinh cầu ô ${data.cell_index}! (-${this._formatMoney(data.build_cost)})`
          : `🏗 ${data.owner_name} đặt tinh cầu ô ${data.cell_index}`;
      }
      this._showToast(msg, toastCol);
      if (isMe) {
        if (data.is_upgrade || data.is_buyout) playBoardIncreaseSound(this);
        else playBoardBuySound(this);
      }
      this._refreshPlayerPanelsFromGameState();
      this._updatePlayerStatsInUI();
    });
    
    this.socket.on("game:rent_paid", (data) => {
      // Cập nhật cash
      if (this.gamePlayers) {
        const payer = this.gamePlayers.find(p => p.user_id === data.payer_user_id);
        const owner = this.gamePlayers.find(p => p.user_id === data.owner_user_id);
        if (payer) payer.cash = (payer.cash || 0) - data.rent;
        if (owner) owner.cash = (owner.cash || 0) + data.rent;
      }

      const myUid = this._myUserId();

      // ── Lấy sprite của payer và owner ────────────────────────
      const payerSprite = this._getSpriteByUserId(data.payer_user_id);
      const ownerSprite = this._getSpriteByUserId(data.owner_user_id);

      // ── Hiệu ứng "bị đau" cho người trả tiền ─────────────────
      if (data.payer_user_id === myUid) {
        this._playHurtEffect(this.player);
      } else {
        if (payerSprite) this._playHurtEffect(payerSprite);
      }

      // ── Số tiền nổi lên trên đầu payer (đỏ, -) ───────────────
      if (payerSprite) {
        this._showFloatingMoney(
          payerSprite.x,
          payerSprite.y - payerSprite.displayHeight * 0.6,
          `-${this._formatMoney(data.rent)}`,
          "#ff3333"
        );
      }

      // ── Số tiền nổi lên trên đầu owner (xanh, +) ─────────────
      if (ownerSprite) {
        this._showFloatingMoney(
          ownerSprite.x,
          ownerSprite.y - ownerSprite.displayHeight * 0.6,
          `+${this._formatMoney(data.rent)}`,
          "#44ff88"
        );
      }

      // ── Bubble thông báo cho owner (giống "Đổ xúc xắc") ──────
      if (ownerSprite) {
        this._showRentMoneyBubble(ownerSprite, `+${this._formatMoney(data.rent)}`, "owner");
      }
      // ── Bubble thông báo cho payer ────────────────────────────
      if (payerSprite) {
        this._showRentMoneyBubble(payerSprite, `-${this._formatMoney(data.rent)}`, "payer");
      }

      // ── Hiệu ứng coin bay từ payer → panel owner ─────────────
      if (payerSprite) {
        const ownerPanel = this._getPlayerPanelPos(data.owner_user_id);
        if (ownerPanel) {
          this._playCoinsFlying(
            payerSprite.x, payerSprite.y,
            ownerPanel.x, ownerPanel.y
          );
        }
      }

      const cell = this.boardPath[data.cell_index];
      if (cell && data.owner_user_id === myUid) {
        const hex = this._planetColorToHex(data.planet_color);
        this.paintCellGlow(cell, hex, 0.8);
        this.time.delayedCall(500, () => this.paintCellGlow(cell, hex, 0.5));
      }

      if (data.payer_user_id === myUid) {
        playBoardCoinSound(this);
        this._showToast(`Trả thuê ${this._formatMoney(data.rent)} cho ${data.owner_name}`, "#fca5a5", 2000);
      } else if (data.owner_user_id === myUid) {
        this._showToast(`Nhận thuê ${this._formatMoney(data.rent)} từ ${data.payer_name}`, "#fde047", 2000);
      }

      this._refreshPlayerPanelsFromGameState();
      this._updatePlayerStatsInUI();
    });

    this.socket.on("game:rent_cannot_afford", (data) => {
      const myUid = this._myUserId();
      const isMe = Number(data.payer_user_id) === Number(myUid);

      if (isMe) {
        this._closeQuickGuide();
        this._startBankruptcyResolution(data);
      } else {
        this._showToast(`💸 ${data.payer_name} không đủ tiền trả thuê ô ${data.cell_index}!`, "#ff8800");
      }
    });

    // Đồng đội dẫm vào nhà nhau => miễn phí
    this.socket.on("game:teammate_cell", (data) => {
      const myUid = this._myUserId();
      const isMe  = data.user_id === myUid;
      const isMyCellOwned = data.owner_user_id === myUid;

      const moverSprite = this._getSpriteByUserId(data.user_id);
      if (moverSprite) {
        this._showFloatingMoney(
          moverSprite.x,
          moverSprite.y - moverSprite.displayHeight * 0.6,
          "🤝 Đồng đội",
          "#44ccff"
        );
      }

      if (isMe) {
        this._showToast(`🤝 Nhà đồng đội ${data.owner_name} — miễn thuê!`, "#44ccff");
      } else if (isMyCellOwned) {
        this._showToast(`🤝 Đồng đội ${data.name} qua nhà bạn — miễn thuê`, "#44ccff");
      } else {
        this._showToast(`🤝 ${data.name} qua nhà đồng đội — miễn thuê`, "#aaaaaa");
      }
    });

    this.socket.on("game:skill_event", (data) => {
      const isMe = data.user_id === this._myUserId();

      if (data.type === "protect_expired") {
        for (const index of data.cell_indexes || []) {
          if (this.cellStates?.[index]) delete this.cellStates[index].protected_turns;
        }
        this.abilityVfx?.syncMarkers({ cells: this.cellStates });
        return;
      }
      if (this.abilityVfx?.tarotEvent(data)) {
        if (data.type === "tax_multiplier") {
          for (const { index, multiplier } of data.cells || []) {
            const state = this.cellStates?.[index];
            if (state) {
              state.tax_multiplier = multiplier;
              state.tax_multiplier_active = true;
            }
          }
          this._refreshAllCellComboBadges?.();
        } else if (data.type === "protect_planet_turns" && this.cellStates?.[data.cell_index]) {
          const state = this.cellStates[data.cell_index];
          state.protected_turns = Number(state.protected_turns || 0) + Number(data.turns || 0);
          this.abilityVfx.syncMarkers({ cells: this.cellStates });
        }
        if (data.type !== "move_forward_range") return;
      }

      // Hiệu ứng vòng tròn ánh sáng & hạt sao khi bốc trúng ô Cơ Hội (Ô 9) / Thầy Giáo (Ô 18)
      const chanceTypes = new Set([
        "move_plus_1", "move_plus_2", "move_plus_3", "extra_roll", "free_rent",
        "bonus_money", "steal_money", "buff_random_cell", "walk_to_cell",
        "teleport_safe_cell", "downgrade_enemy_cell", "send_enemy_back", "swap_positions"
      ]);
      if (chanceTypes.has(data?.type)) {
        this._playChanceCellFX(data.user_id, data.type);
      }

      // ================== MOVE STEPS ==================
      if (data.type === "move_plus_1" || data.type === "move_plus_2" || data.type === "move_plus_3") {
        let steps = 1;
        if (data.type === "move_plus_2") steps = 2;
        if (data.type === "move_plus_3") steps = 3;
        this._showSkillPanel({
          title: `Tiến thêm ${steps} ô`,
          text: `${data.name} được tiến thêm ${steps} ô!`,
          iconFrame: "arrow_up",
          icon: "orb_blue",
          accent: "blue",
          onComplete: () => {
            if (isMe) {
              this._movePlayerSteps(steps, () => {
                this.socket.emit("game:move_done", {
                  room_id: this.gameRoomId,
                  cell_index: this.currentIndex
                });
              });
            }
          },
        });
        return;
      }

      // ================== EXTRA ROLL ==================
      if (data.type === "extra_roll") {
        if (data.roll_timeout_ms) this._startTurnRollTimer(data.user_id, data.roll_timeout_ms);
        this._showSkillPanel({
          title: "Thêm lượt tung",
          text: `${data.name} nhận thêm 1 lượt tung xúc xắc!`,
          iconFrame: "lightning",
          icon: "orb_orange",
          accent: "gold",
          onComplete: () => {
            if (isMe && !(this._soloDuel && this._soloDuel.deadline <= performance.now())) {
              this.canRoll = true;
              this.isMyTurn = true;
              this._applyTurnState();
              this._updateTurnInfo();
            }
          },
        });
        return;
      }

      // ================== FREE RENT ==================
      if (data.type === "free_rent") {
        this._showSkillPanel({
          title: "Miễn thuế",
          text: `${data.name} được miễn trả tiền thuê 1 lượt!`,
          iconFrame: "shield",
          icon: "orb_purple",
          accent: "purple",
        });
        return;
      }

      // ================== BONUS MONEY ==================
      if (data.type === "bonus_money") {
        this._showSkillPanel({
          title: "Thưởng tiền",
          text: `${data.name} nhận được ${Number(data.amount || 0).toLocaleString("vi-VN")} Ecoin`,
          iconFrame: "coins_stack",
          icon: "coin",
          accent: "blue",
          onComplete: () => {
            const targetPlayer = this.gamePlayers?.find(p => Number(p.user_id) === Number(data.user_id));
            if (targetPlayer) {
              targetPlayer.cash = (targetPlayer.cash || 0) + Number(data.amount || 0);
            }
            const skillCell = this.boardPath?.[this.mapLayout.chest];
            const panel = this.playerPanels?.find(p => Number(p.userId) === Number(data.user_id));
            if (skillCell && panel?.cashDeltaAnchor) {
              this._playCoinsFlying?.(
                skillCell.x * this.scale.width,
                skillCell.y * this.scale.height,
                panel.cashDeltaAnchor.x,
                panel.cashDeltaAnchor.y
              );
            }
            this._refreshPlayerPanelsFromGameState?.();
            if (isMe) {
              playBoardCoinSound(this);
              this._updatePlayerStatsInUI();
            }
          },
        });
        return;
      }

      // ================== BUFF RANDOM CELL ==================
      if (data.type === "buff_random_cell") {
        const upLv = Number(data.new_level || 1);
        const buffedToNewLv = data.old_level && upLv > Number(data.old_level);
        this._showSkillPanel({
          title: buffedToNewLv ? `Thăng cấp Lv.${upLv}` : "Cường hóa đất",
          text: buffedToNewLv
            ? `${data.name} thăng cấp miễn phí ô ${data.cell_index} lên Lv.${upLv}!`
            : `${data.name} tăng giá trị ô ${data.cell_index}!`,
          iconFrame: "upgrade_up",
          icon: upLv >= 2 ? "orb_blue2" : "orb_blue",
          accent: "green",
          onComplete: () => {
            if (this.cellStates && data.cell_index !== undefined && (data.new_cost || data.total_invested)) {
              const cellState = this.cellStates[data.cell_index];
              if (cellState) {
                cellState.build_cost = data.total_invested || data.new_cost;
                cellState.total_invested = data.total_invested || data.new_cost;
                if (data.new_level) cellState.level = Number(data.new_level);
                if (data.value_bonus_mult != null) cellState.value_bonus_mult = Number(data.value_bonus_mult);
                const cell = this.boardPath[data.cell_index];
                if (cell && cell.type !== "skill") {
                  const hex = this._planetColorToHex(cellState.planet_color);
                  this.paintCellGlowAnimated(cell, hex, cellState.level || 1);
                  if (buffedToNewLv) this._playCellLevelUpFX(cell, hex, cellState.level || 1);
                }
                this._refreshAllCellComboBadges?.();
                this._updatePlayerStatsInUI();
              }
            }
          },
        });
        return;
      }

      // ================== WALK TO CELL (go_to_teacher / go_to_monster) ==================
      if (data.type === "walk_to_cell") {
        const toTeacher = data.dest_index === this.mapLayout.teacher;
        this._showSkillPanel({
          title: toTeacher ? "Gặp Thầy Giáo" : "Gặp Quái Vật",
          text: toTeacher
            ? `${data.name} di chuyển tới ô Thầy Giáo!`
            : `${data.name} di chuyển tới ô Quái Vật!`,
          iconFrame: toTeacher ? "book" : "lightning",
          icon: toTeacher ? "orb_blue" : "orb_red",
          accent: toTeacher ? "blue" : "red",
          onComplete: () => {
            if (isMe && data.steps > 0) {
              this._movePlayerSteps(data.steps, () => {
                this.socket.emit("game:move_done", {
                  room_id: this.gameRoomId,
                  cell_index: this.currentIndex
                });
              });
            } else if (!isMe && data.steps > 0) {
              const otherEntry = Object.entries(this.otherPlayers || {})
                .find(([, op]) => Number(op?.user_id) === Number(data.user_id));
              if (otherEntry) {
                const [, otherSprite] = otherEntry;
                this._moveOtherPlayerSteps(otherSprite, data.steps, data.dest_index);
              }
            }
          },
        });
        return;
      }

      // ================== MONSTER NO TARGET ==================
      if (data.type === "monster_no_target") {
        this._showToast(`${data.name} vào ô Quái Vật nhưng chưa có tinh cầu nào`, "#fca5a5", 2200);
        return;
      }

      // ================== TELEPORT SAFE CELL ==================
      if (data.type === "teleport_safe_cell") {
        this._showSkillPanel({
          title: "Dịch chuyển",
          text: `${data.name} dịch chuyển đến ô an toàn ${data.dest_index}!`,
          iconFrame: "refresh",
          icon: "orb_blue",
          accent: "purple",
          onComplete: () => {
            if (isMe && data.dest_index !== undefined) {
              this.currentIndex = data.dest_index;
              const cell = this.boardPath[data.dest_index];
              const x = cell.x * this.scale.width;
              const y = cell.y * this.scale.height;
              this.player.setPosition(x, y);
              this.shadow.setPosition(x, y + 5);
              this.playerNameText.setPosition(x, y - 140 * this.minRatio);
              this.onPlayerStop();
              this.socket.emit("game:move_done", {
                room_id: this.gameRoomId,
                cell_index: this.currentIndex
              });
            }
          },
        });
        return;
      }

      // ================== DOWNGRADE ENEMY CELL ==================
      if (data.type === "downgrade_enemy_cell") {
        const droppedLv = data.old_level && data.new_level && Number(data.new_level) < Number(data.old_level);
        this._showSkillPanel({
          title: droppedLv ? "Giáng cấp đất địch" : "Giảm giá trị đất địch",
          text: droppedLv
            ? `Giáng cấp ô ${data.cell_index} của ${data.target_name} xuống Lv.${data.new_level}!`
            : `Giảm giá trị ô ${data.cell_index} của ${data.target_name}!`,
          iconFrame: "arrow_down",
          icon: "orb_red",
          accent: "red",
          onComplete: () => {
            if (this.cellStates && data.cell_index !== undefined && (data.new_cost || data.total_invested)) {
              const cellState = this.cellStates[data.cell_index];
              if (cellState) {
                cellState.build_cost = data.total_invested || data.new_cost;
                cellState.total_invested = data.total_invested || data.new_cost;
                if (data.new_level) cellState.level = Number(data.new_level);
                if (data.value_bonus_mult != null) cellState.value_bonus_mult = Number(data.value_bonus_mult);
                const cell = this.boardPath[data.cell_index];
                if (cell && cell.type !== "skill") {
                  const hex = this._planetColorToHex(cellState.planet_color);
                  this.paintCellGlowAnimated(cell, hex, cellState.level || 1);
                }
                this._refreshAllCellComboBadges?.();
                this._updatePlayerStatsInUI();
              }
            }
          },
        });
        return;
      }

      // ================== SEND ENEMY BACK ==================
      if (data.type === "send_enemy_back") {
        this._showSkillPanel({
          title: "Đẩy lùi đối thủ",
          text: `${data.name} đẩy ${data.target_name} lùi ${data.steps || 2} ô!`,
          iconFrame: "arrow_down",
          icon: "orb_red",
          accent: "red",
        });
        return;
      }

      // ================== DESTROY RANDOM ==================
      if (data.type === "destroy_random") {
        this._startDarkMapEffect();
        // Hiệu ứng phá hủy được xử lý riêng qua sự kiện game:cell_destroyed
        return;
      }

      if (data.type === "move_forward_range") {
        if (isMe && data.steps > 0) {
          this.time.delayedCall(600, () => {
            this._movePlayerSteps(data.steps, () => {
              this.socket.emit("game:move_done", {
                room_id: this.gameRoomId,
                cell_index: this.currentIndex
              });
            });
          });
        } else if (!isMe && data.steps > 0) {
          const otherEntry = Object.entries(this.otherPlayers || {})
            .find(([, op]) => Number(op?.user_id) === Number(data.user_id));
          if (otherEntry) {
            const [, otherSprite] = otherEntry;
            this._moveOtherPlayerSteps(otherSprite, data.steps, data.dest_index);
          }
        }
        return;
      }

    });

  this.socket.on("game:tax_boost", (data) => {
    if (!data.boosts || data.boosts.length === 0) return;
    playBoardIncreaseSound(this);
    this._showToast("Thuế tăng vù vù!", "#ffffff", 2400);
    if (!this._taxBadges) this._taxBadges = {};

    const seenBoost = new Set();
    let idxOrder = 0;
    data.boosts.forEach(b => {
      const ci = Number(b.cell_index);
      if (seenBoost.has(ci)) return;
      seenBoost.add(ci);
      // Cập nhật cellStates
      if (this.cellStates?.[ci]) {
        this.cellStates[ci].rent_multiplier = b.multiplier;
      }
      // Hiệu ứng lần lượt
      const targetCell = this.boardPath[ci];
      if (!targetCell) return;
      const delayMs = idxOrder * 700;
      idxOrder++;
      this.time.delayedCall(delayMs, () => {
        this._waterBallDrop(targetCell, b.multiplier);
      });
    });
  });

  this.socket.on("game:tax_reset", (data) => {
    if (!data.cell_indexes) return;
    data.cell_indexes.forEach(ci => {
      if (this.cellStates?.[ci]) this.cellStates[ci].rent_multiplier = 1;
      if (this._taxBadges?.[ci]) {
        this._taxBadges[ci].forEach(o => { try { o?.destroy(); } catch(e){} });
        delete this._taxBadges[ci];
      }
    });
    this._refreshAllCellComboBadges?.();
  });

  this.socket.on("game:monster_target", (data) => {
    const rawDetails = data.target_details || (data.cell_indexes || []).map(i => ({ cell_index: i, had_planet: true }));
    const uniq = new Map();
    rawDetails.forEach(d => {
      const ci = Number(d?.cell_index);
      if (Number.isInteger(ci) && !uniq.has(ci)) uniq.set(ci, d);
    });
    const details = Array.from(uniq.values()).slice(0, 3);
    if (!details || details.length === 0) return;

    const sig = details.map(d => d.cell_index).join(",");
    const now = Date.now();
    if (this._lastMonsterSig === sig && (now - (this._lastMonsterAt || 0)) < 4000) return;
    this._lastMonsterSig = sig;
    this._lastMonsterAt = now;

    const sourceCell = this.boardPath[this.mapLayout.monster];
    this._startDarkMapEffect();

    if (this.bloody) {
      this._setHunter28Mode(true);
      this.bloody.play("Hunter_Greeting_2");
    }

    details.forEach((detail, i) => {
      const targetCell = this.boardPath[detail.cell_index];
      if (!targetCell || !sourceCell) return;
      const isLast = (i === details.length - 1);

      this.time.delayedCall(800 + i * 600, () => {
        this._highlightTargetCell(targetCell);
        this.time.delayedCall(400, () => {
          this._fireArrowFromAbove(sourceCell, targetCell, isLast);
        });
      });
    });
    // State được cập nhật khi nhận game:cell_destroyed
  });

  this.socket.on("game:cell_destroyed", (data) => {
    const cell = this.boardPath[data.cell_index];
    if (!cell) return;

    if (data.had_planet && data.downgraded && Number(data.new_level || 0) >= 1) {
      if (this.cellStates?.[data.cell_index]) {
        this.cellStates[data.cell_index].level = Number(data.new_level);
        if (data.total_invested) {
          this.cellStates[data.cell_index].total_invested = data.total_invested;
          this.cellStates[data.cell_index].build_cost = data.total_invested;
        }
      }
      const color = data.planet_color || this.cellStates?.[data.cell_index]?.planet_color;
      const hex = this._planetColorToHex(color);
      this.paintCellGlowAnimated(cell, hex, Number(data.new_level));
      this._showToast(`🛡️ Ô ${data.cell_index} đỡ đòn Quái Vật, giáng xuống Cấp ${data.new_level}!`, "#ffaa44");
    } else if (data.had_planet) {
      const tarotDestruction = data.destroyed_by != null && this.abilityVfx;
      if (tarotDestruction) this.abilityVfx.destroyPlanet(cell);
      this.clearCell(cell, !tarotDestruction);
      if (this.cellStates) delete this.cellStates[data.cell_index];
      this.abilityVfx?.syncMarkers({ cells: this.cellStates });
      this._showToast(`Ô ${data.cell_index} bị phá hủy!`, "#fca5a5", 2200);
    }

    this._refreshAllCellComboBadges();
    this._stopDarkMapEffect();
    this._setHunter28Mode(false);
    this._refreshPlayerPanelsFromGameState();
    this._updatePlayerStatsInUI();
  });

  this.socket.on("game:cell_sold", (data) => {
    // Xóa visual từng ô bị bán (broadcast từ server)
    (data.cell_indexes || [data.cell_index]).forEach(ci => {
      if (ci === undefined || ci === null) return;
      const cell = this.boardPath[ci];
      if (cell) this.clearCell(cell);
      if (this.cellStates) delete this.cellStates[ci];
    });
    this.abilityVfx?.syncMarkers({ cells: this.cellStates });
    this._refreshAllCellComboBadges();

    // Cập nhật cash trong gamePlayers
    if (this.gamePlayers) {
      const seller = this.gamePlayers.find(p => p.user_id === data.seller_user_id);
      const buyer  = this.gamePlayers.find(p => p.user_id === data.buyer_user_id);
      if (seller && data.seller_cash_after !== undefined) seller.cash = data.seller_cash_after;
      if (buyer  && data.buyer_cash_after  !== undefined) buyer.cash  = data.buyer_cash_after;
    }

    this._refreshPlayerPanelsFromGameState();
    this._updatePlayerStatsInUI();

    if (data.source === "tarot_liquidation") return;
    const myUid = this._myUserId();
    if (Number(data.seller_user_id) === Number(myUid)) {
      this._clearBankruptcyUI();
      this._showToast(`💰 Bán tinh cầu & trả nợ thành công! Còn lại: ${this._formatMoney(data.seller_cash_after)}`, "#00ff88");
    } else if (data.buyer_user_id === myUid) {
      this._showToast(`💵 Nhận ${this._formatMoney(data.rent_paid)} tiền thuê từ ${data.seller_name}`, "#ffdd00");
    } else {
      this._showToast(`🏠 ${data.seller_name} bán tinh cầu trả nợ`, "#aaaaaa");
    }
  });

  this.socket.on("game:bankruptcy", (data) => {
    const myUid = this._myUserId();
    const bankruptPlayer = this._applyPlayerElimination(data, "bankrupt");
    if (!bankruptPlayer) return;

    if (Number(data.user_id) === Number(myUid)) {
      // Phá sản = kết thúc ván của mình — xóa session reconnect
      if (!this._isDemoMode) try { localStorage.removeItem("activeGame"); } catch(e) {}
      this._intentionalExit = true;
      this._clearBankruptcyUI();
      this._stopDarkMapEffect();
      if (!this._quickDuel) this._showBankruptcyLoseScreen();
    } else {
      this._showOtherPlayerBankrupt(bankruptPlayer.name);
    }
  });

  // ── game:player_surrendered — đầu hàng chủ động ─────────────────
  this.socket.on("game:player_surrendered", (data) => {
    const myUid = this._myUserId();
    if (!this._applyPlayerElimination(data, "surrendered")) return;

    if (Number(data.user_id) === Number(myUid)) {
      // Mình đầu hàng
      this._clearBankruptcyUI();
      if (!this._isDemoMode) try { localStorage.removeItem("activeGame"); } catch(e) {}
      this._intentionalExit = true;
      if (this._quickDuel) {
        this._closeQuickGuide();
      } else if (data.is_team) {
        this._showToast("🏳️ Bạn đã đầu hàng! Đồng đội tiếp tục chiến đấu...", "#ffaa44", 4000);
        // Chuyển sang màn hình chờ spectator nhẹ
        this.time.delayedCall(3000, () => this._showSurrenderWaitScreen());
      } else {
        this._showSurrenderLoseScreen(data.name);
      }
    } else {
      // Người khác đầu hàng
      const teamNote = data.is_team ? " (đồng đội vẫn tiếp tục)" : "";
      this._showToast(`🏳️ ${data.name} đã đầu hàng!${teamNote}`, "#ffaa44", 3500);
    }
  });

  this.socket.on("game:game_over", (data) => {
    this.charSkillWidget?.closeFateChoice();
    this._soloClockTimer?.remove();
    this._stopTurnRollTimer();
    this.canRoll = false;
    this.isMyTurn = false;
    if (data.solo_duel || data.roll_limit) {
      this._closeBuildPanel();
      this._closeQuizPanel();
      this._clearBankruptcyUI();
      this._soloClockText?.setVisible(false);
    }
    const myUid = this._myUserId();
    // Xóa session reconnect — ván đã kết thúc
    if (!this._isDemoMode) try { localStorage.removeItem("activeGame"); } catch(e) {}
    if (!this._isDemoMode && (data.solo_duel || data.roll_limit)) localStorage.removeItem("gameState");
    this._intentionalExit = true;

    // Cập nhật ecoin mới vào localStorage ngay
    if (data.ecoins_after && myUid && data.ecoins_after[myUid] !== undefined) {
      try {
        const pd = JSON.parse(localStorage.getItem("playerData") || "null");
        if (pd?.user) {
          pd.user.ecoin = data.ecoins_after[myUid];
          localStorage.setItem("playerData", JSON.stringify(pd));
        }
      } catch(e) {}
    }

    // Team mode: Check if my team won
    const isTeam = data.is_team || false;
    const winnerIds = (data.winner_ids || [data.winner_user_id]).map(Number);
    const isWinner = winnerIds.includes(Number(myUid));

    this.time.delayedCall(isWinner ? 0 : 1200, () => {
      this._clearBankruptcyResult();
      this._clearBankruptcyUI();
      this._showGameOverScreen(isWinner, data, isTeam, winnerIds);
    });
  });

  this.socket.on("game:quiz_prompt", (data) => {
      this.mustAnswerNext = true;
      if (this.isMyTurn) {
        this.canRoll = false;
        this.powerDice?.hide();
        if (this.diceSprite) this.diceSprite.setVisible(false);
        if (this.diceShadow) this.diceShadow.setVisible(false);
        if (this.diceSprite2) this.diceSprite2.setVisible(false);
        if (this.diceShadow2) this.diceShadow2.setVisible(false);
      }

      // 1) Phát hiệu ứng nhân vật buồn ngay khi bước vào Ô Thầy Giáo
      this._playCharacterSadEffect?.(this._myUserId?.());

      // 2) Chờ một nhịp ngắn cho người chơi thấy biểu cảm buồn, rồi bảng câu hỏi mới hiện từ từ lên
      if (this._quizOpenDelayTimer) {
        try { this._quizOpenDelayTimer.remove(false); } catch {}
        this._quizOpenDelayTimer = null;
      }
      this._quizOpenDelayTimer = this.time.delayedCall(650, () => {
        this._quizOpenDelayTimer = null;
        if (!this.scene?.isActive?.("BoardScene")) return;
        this._showQuizPanel(data.question);
      });

      this._applyTurnState();
      this._updateTurnInfo();
  });

  this.socket.on("game:quiz_result", (data) => {
    const isMe = Number(data.user_id) === Number(this._myUserId?.());
    if (data.correct) {
      playBoardAnswerSound(this);
      this._showToast(`Trả lời đúng! +${this._formatMoney(data.reward)}`, "#66ff99");
      if (isMe && this.gamePlayers) {
        const me = this.gamePlayers.find(p => p.user_id === this._myUserId());
        if (me && data.reward) {
          me.cash = (me.cash || 0) + data.reward;
          this._refreshPlayerPanelsFromGameState();
          this._updatePlayerStatsInUI();
        }
      }
      if (isMe) {
        this._revealQuizResult?.({
          answer: data.answer,
          correct: true,
          holdMs: 1100,
        });
      }
    } else {
      if (isMe) playBoardErrSound(this);
      this._playCharacterSadEffect?.(data.user_id);

      const showWrongFollowUp = () => {
        if (data.locked_out) {
          const playerName = data.name
            || (this.gamePlayers || []).find(p => Number(p.user_id) === Number(data.user_id))?.name
            || "Người chơi";
          this._showTeacherPenaltyNotice?.({
            isMe,
            playerName,
            timedOut: !!data.timed_out,
          });
        } else {
          const msg = isMe
            ? "Trả lời sai lần 1/2 — Lượt sau trả lời tiếp (sai 2 lần sẽ bị đẩy về Ô Bắt Đầu & không nhận tiền hỗ trợ)"
            : `${data.name || "Đối thủ"} trả lời sai lần 1/2 — lượt sau phải trả lời tiếp!`;
          this._showToast(msg, "#fbbf24", 3400);
        }
      };

      if (isMe) {
        this.mustAnswerNext = !data.locked_out;
        this.canRoll = false;
        if (data.timed_out || !this._quizPanelOpen) {
          this._closeQuizPanel?.();
          showWrongFollowUp();
        } else {
          this._revealQuizResult?.({
            answer: data.answer,
            correct: false,
            holdMs: 1100,
            onDone: showWrongFollowUp,
          });
        }
      } else {
        showWrongFollowUp();
      }
    }
  });

  this.socket.on("game:start_bonus", (data) => {
    // Cập nhật cash trong gamePlayers trước khi refresh UI
    if (this.gamePlayers) {
      const player = this.gamePlayers.find(p => p.user_id === data.user_id);
      if (player) {
        player.cash = (player.cash || 0) + data.bonus;
      }
    }
    // Hiệu ứng Ecoin phát sáng + nhãn +tiền ngay trên ô Bắt đầu thay cho toast trùng lặp
    // Nếu chưa kích hoạt hiệu ứng Ecoin lúc nhân vật bước ngang ô 0 (vd: bị đẩy lùi / bot / đồng bộ trễ) thì kích hoạt ngay tại đây
    const firedNow = this._triggerPassStartVfxOnce?.(data.user_id, data.bonus, { fromServer: true });
    // Chỉ phát âm thanh cho chính người chơi đi qua START (tránh phát trùng nếu vừa phát lúc bước qua ô 0)
    if (data.user_id === this._myUserId()) {
      if (firedNow) playBoardStartSound(this);
      this._refreshPlayerPanelsFromGameState();
      this._updatePlayerStatsInUI();
    } else {
      this._refreshPlayerPanelsFromGameState();
    }
  });

  this.socket.on("game:player_teleported", (data) => {
    if (data.user_id === this._myUserId()) {
      this.resetPlayer();
      if (!data.no_start_bonus) {
        this._showToast("Bạn đã quay về Ô Bắt Đầu", "#ff6666", 2600);
      }
    } else if (!data.no_start_bonus) {
      this._showToast(`${data.name} đã quay về Ô Bắt Đầu`, "#ff9999", 2400);
    }
  });

this.socket.on("game:tarot_state", (data) => {
  if (data.server_now_ms) {
    this.serverClockOffsetMs = Number(data.server_now_ms) - Date.now();
  }

  const userId = Number(data.user_id);
  if (!userId) return;

  this.tarotStateByUserId[userId] = {
    tarot_runtime: data.tarot_runtime || {},
    cooldown_seconds_left: data.cooldown_seconds_left || [],
    used_tarot_this_turn: !!data.used_tarot_this_turn
  };

  if (Array.isArray(data.tarot_cards)) {
    this.tarotCardsByUserId[userId] = data.tarot_cards;
  }

  if (Array.isArray(data.active_tarot_ids)) {
    const gp = this.gamePlayers?.find(p => Number(p.user_id) === userId);
    if (gp) gp.active_tarot_ids = [...data.active_tarot_ids];

    this.updatePlayerTarotSlotsByUserId(userId, data.active_tarot_ids);
  }

  this._refreshPlayerTarotCooldownByUserId(userId);

  // Cập nhật trạng thái nút THẺ BÀI nếu là của mình
  if (Number(userId) === Number(this._myUserId())) {
    this.tarotBtn?.updateCooldownState();
  }
});


  this.socket.on("game:tarot_used", (data) => {
    const uid = Number(data.user_id);
    if (this.tarotStateByUserId[uid]) this.tarotStateByUserId[uid].used_tarot_this_turn = true;
    if (uid === Number(this._myUserId())) {
      this.tarotModal?.close();
      this.tarotBtn?.updateCooldownState();
      this.charSkillWidget?.refresh();
    }
    this.abilityVfx?.tarotUsed(data);
  });

this.socket.on("game:tarot_denied", (data) => {
    this._showToast(`⚠️ ${data.message || "Không thể dùng thẻ"}`, "#ff6666", 2000);
    this.tarotModal?.close();
  });

  // ── Character Skill Events ──
  this.socket.on("game:char_skill_state", (data) => {
    this.charSkillWidget?.syncState(data);
    this.abilityVfx?.syncMarkers({ players: data?.players || [], traps: data?.traps || {}, cells: this.cellStates });
  });
  this.socket.on("game:char_skill_used", (data) => {
    this.abilityVfx?.active(data);
    if (data.message && data.visual_outcome !== "blocked") this._showSkillToast?.(data.message);
  });
  this.socket.on("game:fate_prompt", (data) => {
    if (!this.isMyTurn || Number(data.turn_number) !== this.currentTurnNumber) return;
    this.canRoll = false;
    this.charSkillWidget?.showFateChoice(data);
  });
  this.socket.on("game:fate_move", (data) => {
    if (Number(data.user_id) !== Number(this._myUserId()) || Number(data.turn_number) !== this.currentTurnNumber
      || this._fateMoveTurn === data.turn_number) return;
    this._fateMoveTurn = data.turn_number;
    this.canRoll = false;
    this.charSkillWidget?.closeFateChoice();
    this._walkDiceResult(data.steps, data.cell_index, data.turn_number);
  });
  this.socket.on("game:char_skill_denied", (data) => {
    this._showToast(`⚠️ ${data.message || "Không thể dùng kỹ năng"}`, "#ff6666", 2000);
  });
  this.socket.on("game:char_passive_triggered", (data) => {
    if (data?.message) this._showToast(data.message, "#88ffcc", 2400);
    if (data?.user_id) {
      const p = this.charSkillWidget?.allPlayers?.find(player => Number(player.user_id) === Number(data.user_id));
      this.abilityVfx?.passive(data, p?.skill?.passive_type);
    }
  });
  this.socket.on("game:char_skill_fx", (data) => {
    if (data?.message) this._showToast(data.message, "#ffaa55", 2400);
    if (data) this.abilityVfx?.consequence(data);
  });

  // ── game:state_sync — đồng bộ toàn bộ state (cellStates, players) ──
  this.socket.on("game:state_sync", (data) => {
    if (!data || (data.room_id != null && Number(data.room_id) !== Number(this.gameRoomId))) return;
    this._syncSoloClock(data.solo_duel);
    if (data.roll_limit) {
      this._rollLimit = Number(data.roll_limit);
      this._rollCount = Number(data.roll_count);
      this._updateTurnCounter(data.turn_number);
    }

    if (data.cellStates) {
      this.cellStates = data.cellStates;
      this._renderAllCells(this.cellStates);
      this.abilityVfx?.syncMarkers({ cells: this.cellStates });
    }

    if (data.turn_number) {
      this.currentTurnNumber = Number(data.turn_number);
    }

    if (Array.isArray(data.players)) {
      const pingUpdates = {};
      data.players.forEach(sp => {
        const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(sp.user_id));
        if (gp) {
          if (sp.cash !== undefined) gp.cash = sp.cash;
          if (sp.skip_next_turn !== undefined) gp.skip_next_turn = sp.skip_next_turn;
          if (sp.is_bot_controlled !== undefined) gp.is_bot_controlled = !!sp.is_bot_controlled;
          if (sp.is_connected !== undefined) gp.is_connected = sp.is_connected !== false;
          if (sp.afk_takeover !== undefined) gp.afk_takeover = !!sp.afk_takeover;
          if (sp.disconnected_at !== undefined) gp.disconnected_at = sp.disconnected_at;
          if (sp.ping_ms !== undefined && sp.ping_ms !== null) pingUpdates[gp.user_id] = sp.ping_ms;
        }
      });
      this._refreshPlayerPanelsFromGameState();
      this._updatePlayerStatsInUI();
      this._syncAllPlayerConnectionBadges?.();
      if (Object.keys(pingUpdates).length) this._updateAllPlayerPings?.(pingUpdates);
    }
  });

  this.socket.on("game:tarot_state", (data) => {
    if (data.server_now_ms) {
      this.serverClockOffsetMs = Number(data.server_now_ms) - Date.now();
    }
    const userId = Number(data.user_id);
    if (!userId) return;

    this.tarotStateByUserId[userId] = {
      tarot_runtime:        data.tarot_runtime || {},
      cooldown_seconds_left: data.cooldown_seconds_left || [],
      used_tarot_this_turn: !!data.used_tarot_this_turn
    };
    if (Array.isArray(data.tarot_cards)) {
      this.tarotCardsByUserId[userId] = data.tarot_cards;
    }
    if (Array.isArray(data.active_tarot_ids)) {
      this.updatePlayerTarotSlotsByUserId(userId, data.active_tarot_ids);
    }
    this._refreshPlayerTarotCooldownByUserId(userId);

    // Sync cooldown_turns_left vào CardSystem
    this.cardSystem?.syncFromServer(userId, data.active_tarot_ids || [], data.tarot_runtime || {});
    this._refreshPlayerTarotCooldownByUserId(userId);
  });

  }
};
