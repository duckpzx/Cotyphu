// =============================================================================
// src/scenes/board/BoardSocketController.js — Extracted BoardScene Controller Module
// =============================================================================
import PowerDiceSystem from "../components/PowerDiceSystem.js";
import CardSystem from "../components/CardSystem.js";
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
    if (!slot?.icon || slot.icon._tarotBound) return;

    slot.icon._tarotBound = true;
    slot.icon.setInteractive({ useHandCursor: true });

    slot.icon.on("pointerdown", () => {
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
      Object.values(this.otherPlayers).forEach(p => {
        p.shadow?.destroy();
        p.nameText?.destroy();
        p.destroy();
      });
      this.otherPlayers = {};

      const list = Object.values(players);
      list.forEach(player => {
        if (player.id !== this.socket.id) this.addOtherPlayer(player);
      });
      list.forEach((player, i) => {
        const panelId = ['p1','p2','p3','p4'][i];
        this.updatePlayerPanel(panelId, player.name || `Player ${i+1}`, 0, i+1);
      });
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
      this._playTarotStealFX(data);
      this._updatePlayerStatsInUI();
    });

    this.socket.on('game:rent_refund', (data) => {
      if (data.user_id === this._myUserId()) {
        this._showToast(`🛡️ Thần Giữ Của hoàn trả ${this._formatMoney(data.amount)}!`, '#88ff88');
        this._updatePlayerStatsInUI();
      }
    });

    // ── game:init ────────────────────────────────────────────────
    this.socket.on("game:init", (data) => {
      const myUid = this._myUserId();
      this.gamePlayers = data.players;
      this.cellStates = data.cellStates || {};
      this.isMyTurn = (data.current_turn_user_id === myUid);
      this.currentTurnUserId = data.current_turn_user_id;
      this.canRoll = this.isMyTurn;
      this.gameRoomId = data.room_id || this.gameRoomId;
      this.serverClockOffsetMs = Number(data.server_now_ms || Date.now()) - Date.now();
      if (this.gameRoomId && this.socket) {
        voiceChat.join(this.socket, this.gameRoomId, myUid, this.playerName);
        if (!this._unsubVoiceErr) {
          this._unsubVoiceErr = voiceChat.onError((msg) => this._showToast?.(msg, "#ff6666", 3000));
        }
      }

      // ── Lưu session reconnect ────────────────────────────────
      try {
        localStorage.setItem("activeGame", JSON.stringify({
          room_id:     data.room_id,
          match_mode:  data.match_mode || "solo_4",
          bet_ecoin:   data.bet_ecoin,
          roomData:    { id: data.room_id, match_mode: data.match_mode, bet_ecoin: data.bet_ecoin },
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
        !this._introPlayedOnce &&
        Number(data.turn_number || 1) <= 1 &&
        Object.keys(this.cellStates || {}).length === 0;

      // Cập nhật tất cả badges thành "Hoàn thành" + hiện huy hiệu thứ tự lượt 1st..4th
      if (this._loadingStatusTexts) {
        data.players.forEach((p, idx) => {
          const entry = this._loadingStatusTexts[p.user_id];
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

      this.createPlayerPanels(this.minRatio);
      this._refreshPlayerPanelsFromGameState();

      data.players.forEach((gp) => {
        this._ingestTarotPlayerData(gp);
      });

      const me = data.players.find(p => p.user_id === myUid);
      if (me) {
        this.myPlanetColor = me.planet_color;
        const myColor = this._getPlayerColor(this.myPlanetColor);
        this.playerNameText.setColor(myColor);
        this.playerNameText.setText(me.name);
      }

      data.players.forEach(p => {
        const otherPlayer = this.otherPlayers[p.socket_id] ||
          Object.values(this.otherPlayers).find(op => op.user_id === p.user_id);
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
      this._renderAllCells(this.cellStates);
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

          if (!op && isReconnect) {
            // Reconnect muộn: tạo mới sprite tại đúng ô
            this.addOtherPlayer({
              id:            p.socket_id,
              user_id:       p.user_id,
              name:          p.name,
              characterName: p.characterName || "Dark_Oracle",
              skin:          p.skin || 1,
              index:         cellIdx,
              planet_color:  p.planet_color,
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
      const myUid = this._myUserId();
      this.isMyTurn            = (data.current_turn_user_id === myUid);
      this.currentTurnUserId   = data.current_turn_user_id;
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
        this.canRoll = false;
        if (data.extra_turn) {
          this.infoText.setText(`🎲 ĐÔI ${data.dice1}! ${diceText} — Được đi tiếp!`);
          this.infoText.setColor("#00ffcc");
          this._showToast?.(`✨ ĐÔI ${data.dice1}! Bạn được đi tiếp thêm lượt!`, "#00ffcc", 2600);
        } else {
          this.infoText.setText(`🎲 Bạn tung được ${diceText}!`);
          this.infoText.setColor("#ffdd00");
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
      } else {
        // Người khác tung — chỉ hiện info text, không động vào PD
        if (data.extra_turn) {
          this.infoText.setText(`🎲 ${data.name} tung ĐÔI ${data.dice1} (${diceText}) — Đi tiếp!`);
          this.infoText.setColor("#00ffcc");
        } else {
          this.infoText.setText(`${data.name} tung được ${diceText}!`);
          this.infoText.setColor("#aaffaa");
        }
      }
    });

    // ── game:error ────────────────────────────────────────────────
    this.socket.on("game:error", (data) => {
      console.warn("game:error:", data.message);
      playBoardErrSound(this);
      this.infoText.setText(`❌ ${data.message}`);
      this.infoText.setColor("#ff4444");
      this.canRoll = this.isMyTurn;
      this.time.delayedCall(2500, () => this._updateTurnInfo());
    });

    // ── newPlayer ─────────────────────────────────────────────────
    this.socket.on("newPlayer", (player) => {
      if (!player || player.id === this.socket.id) return;
      const myUid = this._myUserId();
      if (player.user_id && myUid && Number(player.user_id) === Number(myUid)) return;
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
        });
      }

      this._showToast(`🔄 ${data.name} đã kết nối lại`, "#44ccff", 2500);
    });

    // ── game:player_disconnected — cảnh báo mất kết nối trước khi Bot AI tiếp quản ──
    this.socket.on("game:player_disconnected", (data) => {
      if (!data) return;
      const myUid = this._myUserId();
      if (Number(data.user_id) === Number(myUid)) return;
      const sec = Number(data.grace_seconds) || 15;
      this._showToast(`⚠️ ${data.name} mất kết nối — Bot AI sẽ chơi hộ sau ${sec}s`, "#ffbb55", 3500);
    });

    // ── game:bot_status — Bot AI tiếp quản hoặc trả lại quyền cho người chơi ──
    this.socket.on("game:bot_status", (data) => {
      if (!data) return;
      const uid = Number(data.user_id);
      const isBot = !!data.is_bot;
      const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === uid);
      if (gp) {
        gp.is_bot_controlled = isBot;
        gp.is_connected = !isBot;
      }

      // Cập nhật nhãn tên trên đầu nhân vật
      const opKey = Object.keys(this.otherPlayers || {}).find(
        k => Number(this.otherPlayers[k]?.user_id) === uid
      );
      if (opKey && this.otherPlayers[opKey]?.nameText) {
        const baseName = data.name || gp?.name || "Player";
        this.otherPlayers[opKey].nameText.setText(isBot ? `🤖 ${baseName}` : baseName);
      }

      this._refreshPlayerPanelsFromGameState();
      const myUid = Number(this._myUserId?.() || 0);
      if (isBot) {
        this._showToast(`🤖 Bot AI đang chơi hộ ${data.name}`, "#66e0ff", 3500);
        if (uid === myUid) this._showAfkReclaimBanner();
      } else {
        this._showToast(`✅ ${data.name} đã quay lại trận đấu!`, "#44ff88", 3000);
        if (uid === myUid) this._hideAfkReclaimBanner();
      }
    });

    // ── playerMoved ───────────────────────────────────────────────
    this.socket.on("playerMoved", (data) => {
      if (data.id === this.socket.id) return;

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
      if (!other) return;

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
            const key = `${data.characterName||'Dark_Oracle'}_${data.skin||1}_idle`;
            if (this.anims.exists(key)) other.play(key);
            return;
          }
          const ni = ((startIndex - step - 1) + totalCells) % totalCells;
          const nc = this.boardPath[ni];
          const nx = nc.x * this.scale.width, ny = nc.y * this.scale.height;
          // Khi lùi, flip ngược lại hướng đang đứng
          if (nx > other.x) other.setFlipX(true);
          else if (nx < other.x) other.setFlipX(false);
          const rKey = `${data.characterName||'Dark_Oracle'}_${data.skin||1}_run_throw`;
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
          const key = `${data.characterName||'Dark_Oracle'}_${data.skin||1}_idle`;
          if (this.anims.exists(key)) other.play(key);
          return;
        }
        const ni = (startIndex + step + 1) % totalCells;
        const nc = this.boardPath[ni];
        const nx = nc.x * this.scale.width, ny = nc.y * this.scale.height;
        if (nx < other.x) other.setFlipX(true);
        else if (nx > other.x) other.setFlipX(false);
        const rKey = `${data.characterName||'Dark_Oracle'}_${data.skin||1}_run_throw`;
        if (this.anims.exists(rKey)) other.play(rKey);
        this.tweens.add({
          targets: other, x: nx, y: ny, duration: 350, ease: "Sine.easeInOut",
          onUpdate: () => {
            if (other.shadow) { other.shadow.x = other.x; other.shadow.y = other.y+5; }
            if (other.nameText) { other.nameText.x = other.x; other.nameText.y = other.y-140 * this.minRatio; }
          },
          onComplete: () => { step++; moveNext(); }
        });
      };
      moveNext();
    });

    // ── playerDisconnected ────────────────────────────────────────
    this.socket.on("playerDisconnected", (id) => {
      // id là socket_id cũ — tìm và xóa sprite tương ứng
      const target = this.otherPlayers[id];
      if (target) {
        target.shadow?.destroy();
        target.nameText?.destroy();
        target.destroy();
        delete this.otherPlayers[id];
      }
    });

    // ── playerRolled (legacy) ─────────────────────────────────────
    this.socket.on("playerRolled", (data) => {
      if (data.id === this.socket.id) return;
      const name = this.otherPlayers[data.id]?.nameText?.text || "Player khác";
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
          ? `🏴 Bạn đã thâu tóm ô ${data.cell_index} (Lv.${lv}) từ ${data.previous_owner_name || "đối thủ"}! (-${this._formatMoney(data.build_cost)})`
          : `🏴 ${data.owner_name} thâu tóm ô ${data.cell_index} (Lv.${lv})!`;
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

      const lvTag = Number(data.level || 1) >= 2 ? ` (Lv.${data.level})` : "";
      const comboTag = Number(data.combo_bonus || 0) > 0 ? ` 🔗+${data.combo_bonus}%` : "";
      if (data.payer_user_id === myUid) {
        playBoardCoinSound(this);
        this._showToast(`💸 Trả ${this._formatMoney(data.rent)} cho ${data.owner_name}${lvTag}${comboTag}`, "#ff8800");
      } else if (data.owner_user_id === myUid)
        this._showToast(`💰 Nhận ${this._formatMoney(data.rent)} từ ${data.payer_name}${lvTag}${comboTag}`, "#ffdd00");
      else
        this._showToast(`${data.payer_name} trả thuê ô ${data.cell_index}${lvTag}`, "#aaaaaa");

      this._refreshPlayerPanelsFromGameState();
      this._updatePlayerStatsInUI();
    });

    this.socket.on("game:rent_cannot_afford", (data) => {
      const myUid = this._myUserId();
      const isMe = data.payer_user_id === myUid;

      if (isMe) {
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
          title: "KHÍCH BÍCH",
          text: `${data.name} nhận: tiến thêm ${steps} ô!`,
          icon: "orb_blue"
        });
        if (isMe) {
          this.time.delayedCall(900, () => {
            this._movePlayerSteps(steps, () => {
              this.socket.emit("game:move_done", {
                room_id: this.gameRoomId,
                cell_index: this.currentIndex
              });
            }); 
          });
        }
        return;
      }

      // ================== EXTRA ROLL ==================
      if (data.type === "extra_roll") {
        this._showSkillPanel({
          title: "SAO MAY MẮN",
          text: `${data.name} được thêm 1 lượt tung!`,
          icon: "orb_orange"
        });
        if (isMe) {
          this.canRoll = true;
          this.isMyTurn = true;
          this._applyTurnState();
          this._updateTurnInfo();
        }
        return;
      }

      // ================== FREE RENT ==================
      if (data.type === "free_rent") {
        this._showSkillPanel({
          title: "MIỄN THUÊ",
          text: `${data.name} được miễn trả thuê 1 lượt!`,
          icon: "orb_purple"
        });
        if (isMe) {
          this._showToast("✨ Bạn có 1 lượt miễn thuê!", "#ffaa88", 3000);
          // Có thể lưu số lượt miễn thuê vào biến this.freeRentTurns và hiển thị trên UI nếu muốn
        }
        return;
      }

      // ================== BONUS MONEY ==================
      if (data.type === "bonus_money") {
        this._showSkillPanel({
          title: "TIỀN THƯỞNG",
          text: `${data.name} nhận ${this._formatMoney(data.amount)} Ecoin!`,
          icon: "orb_orange"
        });
        if (isMe) {
          const myPlayer = this.gamePlayers?.find(p => p.user_id === this._myUserId());
          if (myPlayer) {
            myPlayer.cash = (myPlayer.cash || 0) + data.amount;
            this._updatePlayerStatsInUI();
          }
        }
        return;
      }

      // ================== BUFF RANDOM CELL ==================
      if (data.type === "buff_random_cell") {
        const upLv = Number(data.new_level || 1);
        const buffedToNewLv = data.old_level && upLv > Number(data.old_level);
        this._showSkillPanel({
          title: buffedToNewLv ? `THĂNG CẤP LV.${upLv}` : "CƯỜNG HÓA",
          text: buffedToNewLv
            ? `${data.name} thăng cấp miễn phí ô ${data.cell_index} lên Lv.${upLv}!`
            : `${data.name} tăng giá trị ô ${data.cell_index}!`,
          icon: upLv >= 2 ? "orb_blue2" : "orb_blue"
        });
        if (this.cellStates && data.cell_index !== undefined && (data.new_cost || data.total_invested)) {
          const cellState = this.cellStates[data.cell_index];
          if (cellState) {
            cellState.build_cost = data.total_invested || data.new_cost;
            cellState.total_invested = data.total_invested || data.new_cost;
            if (data.new_level) cellState.level = Number(data.new_level);
            const cell = this.boardPath[data.cell_index];
            if (cell && cell.type !== 'skill') {
              const hex = this._planetColorToHex(cellState.planet_color);
              this.paintCellGlowAnimated(cell, hex, cellState.level || 1);
              if (buffedToNewLv) this._playCellLevelUpFX(cell, hex, cellState.level || 1);
              this._showToast(
                buffedToNewLv ? `✨ Ô ${data.cell_index} được thăng lên Cấp ${cellState.level}!` : `✨ Ô ${data.cell_index} đã được cường hóa!`,
                "#ffdd44", 2200
              );
            }
            this._updatePlayerStatsInUI();
          }
        }
        return;
      }

      // ================== WALK TO CELL (go_to_teacher / go_to_monster) ==================
      if (data.type === "walk_to_cell") {
        this._showSkillPanel({
          title: data.dest_index === 18 ? "ĐI TỚI THẦY GIÁO" : "ĐI TỚI QUÁI VẬT",
          text: `${data.name} di chuyển tới ô ${data.dest_index}!`,
          icon: data.dest_index === 18 ? "orb_blue" : "orb_red"
        });
        if (isMe && data.steps > 0) {
          // Nhân vật của mình đi bộ từng bước
          this._movePlayerSteps(data.steps, () => {
            this.socket.emit("game:move_done", {
              room_id: this.gameRoomId,
              cell_index: this.currentIndex
            });
          });
        } else if (!isMe && data.steps > 0) {
          // Nhân vật người khác — animate qua otherPlayers
          const otherEntry = Object.entries(this.otherPlayers || {})
            .find(([, op]) => op?._userId === data.user_id || op?.userId === data.user_id);
          if (otherEntry) {
            const [, otherSprite] = otherEntry;
            this._moveOtherPlayerSteps(otherSprite, data.steps, data.dest_index, data.name);
          }
        }
        return;
      }

      // ================== MONSTER NO TARGET ==================
      if (data.type === "monster_no_target") {
        this._showSkillPanel({
          title: "QUÁI VẬT",
          text: `${data.name} vào ô 28 nhưng chưa có tinh cầu nào để phá!`,
          icon: "orb_red"
        });
        return;
      }

      // ================== TELEPORT SAFE CELL ==================
      if (data.type === "teleport_safe_cell") {
        this._showSkillPanel({
          title: "DỊCH CHUYỂN",
          text: `${data.name} được dịch chuyển đến ô ${data.dest_index}!`,
          icon: "orb_blue"
        });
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
        return;
      }

      // ================== DOWNGRADE ENEMY CELL ==================
      if (data.type === "downgrade_enemy_cell") {
        const droppedLv = data.old_level && data.new_level && Number(data.new_level) < Number(data.old_level);
        this._showSkillPanel({
          title: "GIÁNG CẤP",
          text: droppedLv
            ? `${data.name} giáng cấp ô ${data.cell_index} của ${data.target_name} xuống Lv.${data.new_level}!`
            : `${data.name} giảm giá trị ô ${data.cell_index} của ${data.target_name}!`,
          icon: "orb_red"
        });
        if (this.cellStates && data.cell_index !== undefined && (data.new_cost || data.total_invested)) {
          const cellState = this.cellStates[data.cell_index];
          if (cellState) {
            cellState.build_cost = data.total_invested || data.new_cost;
            cellState.total_invested = data.total_invested || data.new_cost;
            if (data.new_level) cellState.level = Number(data.new_level);
            const cell = this.boardPath[data.cell_index];
            if (cell && cell.type !== 'skill') {
              const hex = this._planetColorToHex(cellState.planet_color);
              this.paintCellGlowAnimated(cell, hex, cellState.level || 1);
              this._showToast(
                droppedLv
                  ? `⚠️ Ô ${data.cell_index} của ${data.target_name} bị giáng xuống Cấp ${cellState.level}!`
                  : `⚠️ Ô ${data.cell_index} của ${data.target_name} bị giảm giá trị!`,
                "#ff8866", 2200
              );
            }
            this._updatePlayerStatsInUI();
          }
        }
        return;
      }

      // ================== SEND ENEMY BACK ==================
      if (data.type === "send_enemy_back") {
        this._showSkillPanel({
          title: "ĐẨY LÙI",
          text: `${data.name} đẩy ${data.target_name} lùi 2 ô!`,
          icon: "orb_red"
        });

        // Nếu là mình bị đẩy → animate lùi 2 ô
        if (data.target_user_id === this._myUserId()) {
          this._showToast(`🌀 Bạn bị đẩy lùi 2 ô bởi ${data.name}!`, "#ff8888", 2000);
          const backSteps = 2;
          const totalCells = this.boardPath.length;
          const startIdx = this.currentIndex;
          let step = 0;
          const moveBack = () => {
            if (step >= backSteps) {
              this.currentIndex = data.dest_index;
              this.onPlayerStop();
              return;
            }
            const ni = ((startIdx - step - 1) + totalCells) % totalCells;
            const nc = this.boardPath[ni];
            const nx = nc.x * this.scale.width;
            const ny = nc.y * this.scale.height;
            if (nx > this.player.x) this.player.setFlipX(true);
            else if (nx < this.player.x) this.player.setFlipX(false);
            this.tweens.add({
              targets: this.player, x: nx, y: ny, duration: 350, ease: "Sine.easeInOut",
              onUpdate: () => {
                if (this.shadow)         { this.shadow.x = this.player.x; this.shadow.y = this.player.y + 5; }
                if (this.playerNameText) { this.playerNameText.x = this.player.x; this.playerNameText.y = this.player.y - 140 * this.minRatio; }
              },
              onComplete: () => { step++; moveBack(); }
            });
          };
          moveBack();
        }
        return;
      }

      // ================== DESTROY RANDOM ==================
      if (data.type === "destroy_random") {
        this._startDarkMapEffect();
        // Hiệu ứng phá hủy được xử lý riêng qua sự kiện game:cell_destroyed
        return;
      }

      // ================== SWAP PLANET ==================
      if (data.type === "swap_planet") {
        this._showSkillPanel({
          title: "HOÁN ĐỔI",
          text: `${data.name} hoán đổi quyền sở hữu 2 tinh cầu!`,
          icon: "orb_purple"
        });
        this._playTarotSwapFX(data.my_cell_index, data.enemy_cell_index);
        return;
      }

      // ================== TAX MULTIPLIER (Tài Phiệt) ==================
      if (data.type === "tax_multiplier") {
        this._showSkillPanel({
          title: "TÀI PHIỆT",
          text: `${data.name} tăng hệ số thu thuế các tinh cầu!`,
          icon: "orb_orange"
        });
        (data.cells || []).forEach((c, idx) => {
          if (this.cellStates?.[c.index]) {
            this.cellStates[c.index].tax_multiplier        = c.multiplier;
            this.cellStates[c.index].tax_multiplier_active = true;
          }
          const cell = this.boardPath[c.index];
          if (cell && cell.type !== 'skill') {
            this.time.delayedCall(220 + idx * 180, () => {
              this._waterBallDrop(cell, c.multiplier);
              this._playCoinShowerAt(cell.x * this.scale.width, cell.y * this.scale.height, 8);
            });
          }
        });
        return;
      }

      // ================== STEAL CASH (Nhận Trợ Giúp) ==================
      if (data.type === "steal_cash_percent_pending" || data.type === "steal_cash_percent_done") {
        const victim = data.target_name ? `của ${data.target_name}` : "đối thủ";
        this._showSkillPanel({
          title: "NHẬN TRỢ GIÚP",
          text: `${data.name} lấy ${data.percent}% vàng ${victim}! (+${this._formatMoney(data.total)})`,
          icon: "orb_orange"
        });
        return;
      }

      // ================== SKIP TURN ENEMY (Công An) ==================
      if (data.type === "skip_turn_enemy") {
        this._showSkillPanel({
          title: "CÔNG AN",
          text: `${data.name} khiến ${data.target_name} mất lượt kế tiếp!`,
          icon: "orb_red"
        });
        this._playTarotPoliceFX(data.target_user_id);
        if (Number(data.target_user_id) === Number(this._myUserId())) {
          this._showToast(`🚔 Bạn bị ${data.name} khóa lượt kế tiếp!`, "#ff6666", 3000);
        }
        return;
      }

      // ================== RECOVER HOUSE MONEY (Thần Giữ Của) ==================
      if (data.type === "recover_house_money") {
        this._showSkillPanel({
          title: "THẦN GIỮ CỦA",
          text: `${data.name} kích hoạt khiên hoàn tiền thuê lượt này!`,
          icon: "orb_blue"
        });
        this._playTarotShieldAuraFX(data.user_id, 0x44ffcc, "🛡 HOÀN THUẾ");
        if (isMe) this._showToast("🛡 Bạn được hoàn 100% tiền thuê nếu dẫm vào nhà đối thủ!", "#88ffcc", 3000);
        return;
      }

      // ================== RENT REFUNDED ==================
      if (data.type === "rent_refunded") {
        this._showSkillPanel({
          title: "HOÀN TIỀN THUÊ",
          text: `${data.name} được hoàn lại ${this._formatMoney(data.amount)} tiền thuê!`,
          icon: "orb_blue"
        });
        const pos = this._getPlayerPosByUid(data.user_id);
        if (pos) {
          this._playCoinShowerAt(pos.x, pos.y, 14);
          this._playFloatingBadge(pos.x, pos.y - 60 * this.minRatio, `+${this._formatMoney(data.amount)}`, "#88ffcc");
        }
        if (isMe) this._showToast(`🛡 Hoàn lại ${this._formatMoney(data.amount)} tiền thuê!`, "#88ffcc", 2500);
        return;
      }

      // ================== MOVE FORWARD PENDING (Nhanh Chân) ==================
      if (data.type === "move_forward_range_pending") {
        this._showSkillPanel({
          title: "NHANH CHÂN",
          text: `${data.name} tăng tốc — sẽ tiến thêm ${data.min}–${data.max} ô sau khi đi!`,
          icon: "orb_blue"
        });
        this._playTarotSpeedAuraFX(data.user_id);
        return;
      }

      // ================== MOVE FORWARD RANGE (Nhanh Chân — thực thi) ==================
      if (data.type === "move_forward_range") {
        this._showSkillPanel({
          title: "NHANH CHÂN",
          text: `${data.name} lướt tiến thêm ${data.steps} ô!`,
          icon: "orb_blue"
        });
        this._playTarotSpeedAuraFX(data.user_id);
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
            this._moveOtherPlayerSteps(otherSprite, data.steps, data.dest_index, data.name);
          }
        }
        return;
      }

      // ================== EXTRA ROLL TAROT (Xúc Xắc Ma Thuật) ==================
      if (data.type === "extra_roll" && data.source === "tarot") {
        this._showSkillPanel({
          title: "XÚC XẮC MA THUẬT",
          text: `${data.name} nhận thêm 1 lượt tung xúc xắc!`,
          icon: "orb_orange"
        });
        this._playTarotExtraRollFX(data.user_id);
        return;
      }

      // ================== DESTROY ENEMY HOUSE (Giải Tỏa) ==================
      if (data.type === "destroy_enemy_house") {
        this._showSkillPanel({
          title: "GIẢI TỎA",
          text: `${data.name} phá hủy tinh cầu ở ô #${Number(data.target_cell) + 1}!`,
          icon: "orb_red"
        });
        this._playTarotDestroyCellFX(data.target_cell);
        return;
      }

      // ================== BONUS STARTING CASH (Tài Phú) ==================
      if (data.type === "bonus_starting_cash_percent") {
        this._showSkillPanel({
          title: "TÀI PHÚ",
          text: `${data.name} nhận trợ cấp +${this._formatMoney(data.bonus)} (${data.percent}% vốn)!`,
          icon: "orb_orange"
        });
        const pos = this._getPlayerPosByUid(data.user_id);
        if (pos) {
          this._playCoinShowerAt(pos.x, pos.y, 18);
          this._playFloatingBadge(pos.x, pos.y - 65 * this.minRatio, `+${this._formatMoney(data.bonus)}`, "#ffe066");
        }
        return;
      }

      // ================== PROTECT PLANET TURNS (Bảo Vệ) ==================
      if (data.type === "protect_planet_turns") {
        this._showSkillPanel({
          title: "BẢO VỆ",
          text: `${data.name} bọc khiên bảo vệ ô #${Number(data.cell_index) + 1} trong ${data.turns} lượt!`,
          icon: "orb_blue"
        });
        this._playTarotProtectCellFX(data.cell_index, data.turns);
        return;
      }
    });

  this.socket.on("game:tax_boost", (data) => {
    if (!data.boosts || data.boosts.length === 0) return;
    playBoardIncreaseSound(this);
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
      // Xóa badge
      if (this._taxBadges?.[ci]) {
        this._taxBadges[ci].forEach(o => { try { o?.destroy(); } catch(e){} });
        delete this._taxBadges[ci];
      }
    });
    if (data.cell_indexes.length > 0) {
      this._showToast(`🔄 Thuế ${data.cell_indexes.length} ô đã reset về bình thường`, "#88ccff", 2500);
    }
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

    const sourceCell = this.boardPath[28];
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
      this.clearCell(cell);
      if (this.cellStates) delete this.cellStates[data.cell_index];
      this._showToast(`☄ Ô ${data.cell_index} bị phá hủy!`, "#ff4444");
    } else {
      // Ô trống — hiệu ứng nổ lửa đã chạy khi mũi tên chạm đất trong _fireArrowFromAbove
      this._showToast(`💨 Ô ${data.cell_index} trúng đạn nhưng trống`, "#aaaaaa");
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

    const myUid = this._myUserId();
    if (data.seller_user_id === myUid) {
      this._showToast(`💰 Bán tinh cầu & trả nợ thành công! Còn lại: ${this._formatMoney(data.seller_cash_after)}`, "#00ff88");
    } else if (data.buyer_user_id === myUid) {
      this._showToast(`💵 Nhận ${this._formatMoney(data.rent_paid)} tiền thuê từ ${data.seller_name}`, "#ffdd00");
    } else {
      this._showToast(`🏠 ${data.seller_name} bán tinh cầu trả nợ`, "#aaaaaa");
    }
  });

  this.socket.on("game:bankruptcy", (data) => {
    const myUid = this._myUserId();
    const bankruptPlayer = this.gamePlayers?.find(p => p.user_id === data.user_id);
    if (!bankruptPlayer) return;

    if (data.user_id === myUid) {
      // Phá sản = kết thúc ván của mình — xóa session reconnect
      try { localStorage.removeItem("activeGame"); } catch(e) {}
      this._intentionalExit = true;
      this._showBankruptcyLoseScreen(bankruptPlayer.name);
    } else {
      this._showOtherPlayerBankrupt(bankruptPlayer.name);
    }

    this.gamePlayers = this.gamePlayers.filter(p => p.user_id !== data.user_id);
    this._refreshPlayerPanelsFromGameState();
  });

  // ── game:player_surrendered — đầu hàng chủ động ─────────────────
  this.socket.on("game:player_surrendered", (data) => {
    const myUid = this._myUserId();

    // Xóa nhà của người đầu hàng khỏi bản đồ
    if (this.cellStates) {
      Object.keys(this.cellStates).forEach(ci => {
        if (Number(this.cellStates[ci]?.owner_user_id) === Number(data.user_id)) {
          // Xóa visual orb
          const cell = this.boardPath[Number(ci)];
          if (cell) {
            if (this._orbSprites?.[ci]) {
              this._orbSprites[ci].forEach?.(o => { try { o?.destroy(); } catch(e){} });
              delete this._orbSprites[ci];
            }
            this.paintCellGlowAnimated(cell, 0x444444);
          }
          delete this.cellStates[ci];
        }
      });
    }

    // Ẩn sprite nhân vật của người đầu hàng
    const op = Object.values(this.otherPlayers).find(
      o => Number(o.user_id) === Number(data.user_id)
    );
    if (op) {
      op.setVisible(false);
      op.shadow?.setVisible(false);
      op.nameText?.setVisible(false);
    }

    // Xóa khỏi danh sách player
    this.gamePlayers = (this.gamePlayers || []).filter(
      p => Number(p.user_id) !== Number(data.user_id)
    );
    this._refreshPlayerPanelsFromGameState();

    if (Number(data.user_id) === Number(myUid)) {
      // Mình đầu hàng
      try { localStorage.removeItem("activeGame"); } catch(e) {}
      this._intentionalExit = true;
      if (data.is_team) {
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
    const myUid = this._myUserId();
    // Xóa session reconnect — ván đã kết thúc
    try { localStorage.removeItem("activeGame"); } catch(e) {}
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
    const winnerIds = data.winner_ids || [data.winner_user_id];
    const isWinner = winnerIds.includes(myUid);

    this.time.delayedCall(isWinner ? 0 : 1200, () => {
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
      this._showQuizPanel(data.question);
      this._applyTurnState();
      this._updateTurnInfo();
  });

  this.socket.on("game:quiz_result", (data) => {
    if (data.correct) {
      playBoardAnswerSound(this);
      this._showToast(`✅ Trả lời đúng! +${this._formatMoney(data.reward)}`, "#66ff99");
      if (data.user_id === this._myUserId() && this.gamePlayers) {
        const me = this.gamePlayers.find(p => p.user_id === this._myUserId());
        if (me && data.reward) {
          me.cash = (me.cash || 0) + data.reward;
          this._refreshPlayerPanelsFromGameState();
          this._updatePlayerStatsInUI();
        }
      }
    } else {
      if (data.user_id === this._myUserId()) playBoardErrSound(this);
      if (data.locked_out) {
        this._showToast("❌ Sai 2 lần — bị trả về ô xuất phát!", "#ff4444");
      } else {
        this._showToast("❌ Trả lời sai — lượt sau phải trả lời tiếp!", "#ff6666");
      }
      if (data.user_id === this._myUserId()) {
        if (!data.locked_out) {
          this.mustAnswerNext = true;
        }
        this.canRoll = false;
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
    this._showToast(`💰 ${data.name} nhận ${this._formatMoney(data.bonus)} khi qua/về START`, "#00ccff");
    // Chỉ phát âm thanh cho chính người chơi đi qua START
    if (data.user_id === this._myUserId()) {
      playBoardStartSound(this);
      this._refreshPlayerPanelsFromGameState();
      this._updatePlayerStatsInUI();
    } else {
      this._refreshPlayerPanelsFromGameState();
    }
  });

  this.socket.on("game:player_teleported", (data) => {
    if (data.user_id === this._myUserId()) {
      this._showToast("🚨 Bạn bị trả về ô xuất phát do trả lời sai 2 lần liên tiếp", "#ff5555");
      this.resetPlayer();
    } else {
      this._showToast(`🌀 ${data.name} bị trả về START`, "#ff9999");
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
    const myUid = this._myUserId();
    const isMe  = data.user_id === myUid;
 
    const msg = isMe
      ? `🃏 Bạn đã dùng thẻ: ${data.tarot_name || data.tarot_id}`
      : `🃏 ${data.name || "Người chơi"} đã dùng thẻ: ${data.tarot_name || ''}`;
 
    this._showToast(msg, isMe ? "#ffe066" : "#ffffff", 2000);
 
    // Cập nhật used_tarot_this_turn trong state local
    const uid = Number(data.user_id);
    if (this.tarotStateByUserId[uid]) {
      this.tarotStateByUserId[uid].used_tarot_this_turn = true;
    }
 
    // Đóng modal nếu đang mở
    this.tarotModal?.close();

    // Cập nhật trạng thái nút THẺ BÀI
    if (isMe) {
      this.tarotBtn?.updateCooldownState();
      this.charSkillWidget?.refresh();
    }
 
    // Hiệu ứng kích hoạt thẻ toàn màn hình (chỉ với người dùng)
    if (isMe) {
      this._playTarotActivationEffect(data.tarot_name);
    }
  });

this.socket.on("game:tarot_denied", (data) => {
    this._showToast(`⚠️ ${data.message || "Không thể dùng thẻ"}`, "#ff6666", 2000);
    this.tarotModal?.close();
  });

  // ── Character Skill Events ──
  this.socket.on("game:char_skill_state", (data) => {
    this.charSkillWidget?.syncState(data);
  });
  this.socket.on("game:char_skill_used", (data) => {
    this.charSkillWidget?.playSkillFX(data);
  });
  this.socket.on("game:char_skill_denied", (data) => {
    this._showToast(`⚠️ ${data.message || "Không thể dùng kỹ năng"}`, "#ff6666", 2000);
  });
  this.socket.on("game:char_passive_triggered", (data) => {
    if (data?.message) this._showToast(data.message, "#88ffcc", 2400);
    if (data?.user_id) this.charSkillWidget?.playImpactOnUser?.(data.user_id, "water");
  });
  this.socket.on("game:char_skill_fx", (data) => {
    if (data?.message) this._showToast(data.message, "#ffaa55", 2400);
    if (data?.cell_index !== undefined && data?.cell_index !== null) {
      this.charSkillWidget?.playImpactOnCell?.(data.cell_index, "flame");
    } else if (data?.target_user_id) {
      this.charSkillWidget?.playImpactOnUser?.(data.target_user_id, "flame");
    }
  });

  // ── game:state_sync — đồng bộ toàn bộ state (cellStates, players) ──
  this.socket.on("game:state_sync", (data) => {
    if (!data) return;

    if (data.cellStates) {
      console.log('[state_sync] cellStates nhận được:', JSON.stringify(data.cellStates));
      console.log('[state_sync] cellStates cũ:', JSON.stringify(this.cellStates));
      this.cellStates = data.cellStates;
      this._renderAllCells(this.cellStates);
      console.log('[state_sync] _renderAllCells xong');
    } else {
      console.warn('[state_sync] KHÔNG có cellStates trong data!');
    }

    if (Array.isArray(data.players)) {
      data.players.forEach(sp => {
        const gp = (this.gamePlayers || []).find(p => Number(p.user_id) === Number(sp.user_id));
        if (gp) {
          if (sp.cash !== undefined) gp.cash = sp.cash;
          if (sp.skip_next_turn !== undefined) gp.skip_next_turn = sp.skip_next_turn;
          if (sp.is_bot_controlled !== undefined) gp.is_bot_controlled = !!sp.is_bot_controlled;
          if (sp.is_connected !== undefined) gp.is_connected = sp.is_connected !== false;
        }
      });
      this._refreshPlayerPanelsFromGameState();
      this._updatePlayerStatsInUI();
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
