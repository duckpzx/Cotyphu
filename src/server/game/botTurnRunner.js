// =============================================================================
// src/server/game/botTurnRunner.js — Match Init, AFK Timer, Bot AI & Reconnect
// =============================================================================
import { EventEmitter } from "events";
import db from "../config/db.js";
import logger from "../utils/logger.js";
import roomRepo from "../repositories/room.repo.js";
import userService from "../services/user.service.js";
import botAI from "../ai/botAI.js";
import assetUploadService from "../services/assetUpload.service.js";
import labService from "../services/lab.service.js";
import { PLANET_COLORS, TOTAL_CELLS, TURN_AFK_TIMEOUT_MS } from "./constants.js";
import { shuffle, resolveTeamId, computeCellRent } from "./propertyMath.js";

export function createBotTurnRunner(ctx) {
  const { io, players, gameStates } = ctx;
  const normalizeTarotIds = (...a) => ctx.normalizeTarotIds(...a);
  const getTarotCardsByIds = (...a) => ctx.getTarotCardsByIds(...a);
  const buildTarotRuntime = (...a) => ctx.buildTarotRuntime(...a);
  const getCharacterSkillForPlayer = (...a) => ctx.getCharacterSkillForPlayer(...a);
  const emitGameStateSync = (...a) => ctx.emitGameStateSync(...a);
  const emitTarotState = (...a) => ctx.emitTarotState(...a);
  const emitCharSkillState = (...a) => ctx.emitCharSkillState(...a);
  const endTurn = (...a) => ctx.endTurn(...a);
  const handleGameOver = (...a) => ctx.handleGameOver(...a);
  const getCurrentTurnPlayer = (...a) => ctx.getCurrentTurnPlayer(...a);

async function initGameState(room_id, sockets, bet_ecoin = 5000, match_mode = "solo_4") {
  const shuffled  = shuffle([...sockets]);
  const colorPool = shuffle([...PLANET_COLORS]);

  const gamePlayers = await Promise.all(
    shuffled.map(async (s, i) => {
      const user = await userService.getUserById(s.user_id);

      const activeTarotIds = normalizeTarotIds(user?.active_tarot_ids);
      const tarotCards = await getTarotCardsByIds(activeTarotIds, s.user_id);
      const charSkill = await getCharacterSkillForPlayer(user?.active_character_id, s.character_name);

      // slot_index được gán khi join phòng; fallback theo thứ tự shuffle
      const slotIndex = typeof s.slot_index === "number" ? s.slot_index : i;
      const teamId    = resolveTeamId(match_mode, slotIndex);

      let activeAvatarId = 1;
      try {
        const [[uAv]] = await db.query("SELECT active_avatar_id FROM users WHERE id = ? LIMIT 1", [s.user_id]);
        activeAvatarId = Number(uAv?.active_avatar_id || 1);
      } catch (_) {}

      return {
        socket_id: s.id,
        user_id: s.user_id,
        name: s.player_name || "Player",
        active_avatar_id: activeAvatarId,
        turn_order: i + 1,
        planet_color: colorPool[i % colorPool.length],
        cash: bet_ecoin * 20,
        index: 0,
        laps: 0,
        slot_index: slotIndex,
        team_id: teamId,

        characterName: s.character_name || "Dark_Oracle",
        skin: s.skin_id || 1,

        active_tarot_ids: activeTarotIds,
        tarot_cards: tarotCards,
        tarot_runtime: buildTarotRuntime(activeTarotIds),
        used_tarot_this_turn: false,

        skill: charSkill,
        energy: 25,
        used_skill_this_turn: false,
        dice_bias: null,
        rent_shield_turns: 0,
        cursed_turns: 0,
        cursed_percent: 0,
        soul_marked_by: null,
        soul_mark_turns: 0,
        soul_mark_percent: 0,
        revive_used: false,
        passive_cooldown_left: 0,
        passive_active_turns: 0,
        is_connected: true,
        is_bot_controlled: false,
        disconnected_at: null,
      };
    })
  );

  gameStates[room_id] = {
    room_id,
    match_mode,
    players: gamePlayers,
    current_turn_index: 0,
    phase: "IDLE",
    turn_number: 1,
    bet_ecoin,
    build_cost: bet_ecoin * 5,
    cellStates: {},
    traps: {},
    map_config: assetUploadService.getActiveMapConfig(),
    _buildTimer: null,
    _botActionTimer: null,
    _botTakeoverTimers: {},
    _allBotsCleanupTimer: null,
    _pendingPrompt: null,
    _pendingMoveTarget: null,
  };

  return gameStates[room_id];
}

// ===== BOT AI TAKEOVER CONTROLLER =====


function clearTurnAfkTimer(gs) {
  if (gs?._turnAfkTimer) {
    clearTimeout(gs._turnAfkTimer);
    gs._turnAfkTimer = null;
  }
}

function startTurnAfkTimer(room_id, delayMs = TURN_AFK_TIMEOUT_MS) {
  const gs = gameStates[room_id];
  if (!gs) return;
  clearTurnAfkTimer(gs);
  if (gs.phase !== "IDLE") return;
  const cur = getCurrentTurnPlayer(room_id);
  if (!cur || cur.eliminated || cur.is_bot_controlled || cur.must_answer_next) return;

  const expectedTurn = gs.turn_number;
  const expectedUid = Number(cur.user_id);

  gs._turnAfkTimer = setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || liveGs !== gs) return;
    liveGs._turnAfkTimer = null;
    if (liveGs.phase !== "IDLE" || liveGs.turn_number !== expectedTurn) return;

    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== expectedUid || liveCur.eliminated || liveCur.is_bot_controlled) return;

    // Hết 15s không tung xúc xắc -> Bot AI tự động tiếp quản để trận đấu không bị kẹt
    liveCur.is_bot_controlled = true;
    liveCur.afk_takeover = true;
    logger.warn("AFK", `Turn timeout (${TURN_AFK_TIMEOUT_MS}ms) — Bot AI takeover`, {
      room: room_id,
      uid: liveCur.user_id,
      name: liveCur.name,
    });

    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bot_status", {
      room_id,
      user_id: liveCur.user_id,
      name: liveCur.name,
      is_bot: true,
      reason: "afk_timeout",
    });
    emitGameStateSync(room_id);
    scheduleBotTurn(room_id);
  }, delayMs);
}

function reclaimControlFromAfkBot(room_id, socket) {
  if (!socket || socket.is_bot) return false;
  const gs = gameStates[room_id];
  if (!gs) return false;
  const player = gs.players.find(p => Number(p.user_id) === Number(socket.user_id));
  if (!player || !player.is_bot_controlled) return false;

  player.is_bot_controlled = false;
  player.afk_takeover = false;
  player.is_connected = true;
  player.socket_id = socket.id;

  const cur = getCurrentTurnPlayer(room_id);
  if (cur && Number(cur.user_id) === Number(player.user_id)) {
    clearBotActionTimer(gs);
  }

  logger.ok("AFK", `Player reclaimed control from Bot AI`, {
    room: room_id,
    uid: player.user_id,
    name: player.name,
  });

  io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bot_status", {
    room_id,
    user_id: player.user_id,
    name: player.name,
    is_bot: false,
    reason: "player_reclaimed",
  });
  emitGameStateSync(room_id);
  return true;
}

function clearBotActionTimer(gs) {
  if (gs?._botActionTimer) {
    clearTimeout(gs._botActionTimer);
    gs._botActionTimer = null;
  }
}

function clearRoomBotTimers(gs) {
  if (!gs) return;
  clearTurnAfkTimer(gs);
  clearBotActionTimer(gs);
  if (gs._buildTimer) { clearTimeout(gs._buildTimer); gs._buildTimer = null; }
  if (gs._quizTimer) { clearTimeout(gs._quizTimer); gs._quizTimer = null; }
  if (gs._sellEndTimer) { clearTimeout(gs._sellEndTimer); gs._sellEndTimer = null; }
  if (gs._allBotsCleanupTimer) {
    clearTimeout(gs._allBotsCleanupTimer);
    gs._allBotsCleanupTimer = null;
  }
  if (gs._botTakeoverTimers) {
    Object.values(gs._botTakeoverTimers).forEach(t => clearTimeout(t));
    gs._botTakeoverTimers = {};
  }
}

function scheduleBotAction(room_id, delayMs, fn) {
  const gs = gameStates[room_id];
  if (!gs) return;
  clearBotActionTimer(gs);
  gs._botActionTimer = setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || liveGs !== gs) return;
    liveGs._botActionTimer = null;
    try {
      fn(liveGs);
    } catch (err) {
      console.error(`🤖 [BOT][room ${room_id}] action error:`, err);
    }
  }, delayMs);
}

function getOrCreateBotSocket(room_id, player) {
  const emitter = new EventEmitter();
  const botSocket = {
    id: player.socket_id || `bot_${room_id}_${player.user_id}`,
    user_id: player.user_id,
    game_room_id: room_id,
    current_room_id: room_id,
    is_bot: true,
    on(event, handler) {
      emitter.on(event, handler);
      return botSocket;
    },
    emit(event, payload) {
      const gs = gameStates[room_id];
      if (!gs || !player.is_bot_controlled) return;
      if (event === "game:build_prompt") {
        scheduleBotPropertyDecision(room_id, player, payload);
      } else if (event === "game:quiz_prompt") {
        scheduleBotQuizDecision(room_id, player);
      } else if (event === "game:error" || event === "game:char_skill_denied") {
        console.log(`🤖 [BOT][room ${room_id}] ${player.name} notice (${event}):`, payload?.message || "");
      }
    },
    _dispatch(event, payload) {
      const listeners = emitter.listeners(event);
      for (const fn of listeners) {
        Promise.resolve(fn(payload)).catch(err => {
          console.error(`🤖 [BOT][room ${room_id}] handler error (${event}):`, err);
        });
      }
    },
  };
  if (typeof ctx.registerGameplayOnSocket === "function") {
    ctx.registerGameplayOnSocket(botSocket);
  }
  return botSocket;
}

function scheduleBotTurn(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;
  const cur = getCurrentTurnPlayer(room_id);
  if (!cur || !cur.is_bot_controlled || gs.phase !== "IDLE") return;

  const delay = botAI.pickHumanDelay(1050, 1950);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || !liveCur.is_bot_controlled || liveGs.phase !== "IDLE") return;

    const decision = botAI.decidePreRollAction(liveGs, liveCur, { computeCellRent });
    const botSock = getOrCreateBotSocket(room_id, liveCur);

    if (decision.type === "use_char_passive") {
      console.log(`🤖 [BOT][room ${room_id}] ${liveCur.name} -> bật kỹ năng phụ`);
      botSock._dispatch("game:use_char_passive", { room_id });
      scheduleBotTurn(room_id);
      return;
    }

    if (decision.type === "use_char_skill") {
      console.log(`🤖 [BOT][room ${room_id}] ${liveCur.name} -> dùng kỹ năng chủ động`, decision.payload || {});
      botSock._dispatch("game:use_char_skill", { room_id, ...(decision.payload || {}) });
      scheduleBotTurn(room_id);
      return;
    }

    console.log(`🤖 [BOT][room ${room_id}] ${liveCur.name} -> tung xúc xắc`);
    botSock._dispatch("game:roll", { room_id });
  });
}

function scheduleBotWalkAndMoveDone(room_id, player, destIndex, steps = 4) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;
  gs._pendingMoveTarget = destIndex;

  // Phát sự kiện di chuyển để các client đang kết nối thấy nhân vật bot đi bộ mượt
  setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || !player.is_bot_controlled) return;
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
      id: player.socket_id,
      user_id: player.user_id,
      index: destIndex,
      characterName: player.characterName || "Dark_Oracle",
      skin: player.skin || 1,
      steps,
    });
  }, 650);

  const walkMs = Math.min(5200, Math.max(1300, Number(steps || 4) * 320 + 950));
  scheduleBotAction(room_id, walkMs, (liveGs) => {
    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== Number(player.user_id) || !liveCur.is_bot_controlled) return;
    liveGs.phase = "MOVING";
    const botSock = getOrCreateBotSocket(room_id, liveCur);
    botSock._dispatch("game:move_done", { room_id, cell_index: destIndex });
  });
}

function scheduleBotPropertyDecision(room_id, player, promptData) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;

  const delay = botAI.pickHumanDelay(1200, 2400);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== Number(player.user_id) || !liveCur.is_bot_controlled) return;
    if (liveGs.phase !== "RESOLVING") return;

    const decision = botAI.decidePropertyAction(liveGs, liveCur, promptData, { computeCellRent });
    console.log(
      `🤖 [BOT][room ${room_id}] ${liveCur.name} -> ${promptData?.mode || "build"} ô #${promptData?.cell_index}: ` +
      `${decision.accept ? "ĐỒNG Ý" : "BỎ QUA"} (${decision.reason})`
    );
    const botSock = getOrCreateBotSocket(room_id, liveCur);
    botSock._dispatch("game:build_response", {
      room_id,
      cell_index: promptData.cell_index,
      accept: decision.accept,
    });
  });
}

function scheduleBotQuizDecision(room_id, player) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;

  const delay = botAI.pickHumanDelay(2200, 4200);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== Number(player.user_id) || !liveCur.is_bot_controlled) return;
    if (liveGs.phase !== "QUIZ" || !liveGs.currentQuiz) return;

    const answer = botAI.decideQuizAnswer(liveGs.currentQuiz.question);
    console.log(`🤖 [BOT][room ${room_id}] ${liveCur.name} -> trả lời Quiz: ${answer}`);
    const botSock = getOrCreateBotSocket(room_id, liveCur);
    botSock._dispatch("game:quiz_answer", { room_id, answer });
  });
}

function scheduleBotDebtDecision(room_id, player, debtData) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;

  const delay = botAI.pickHumanDelay(1800, 3200);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const livePlayer = liveGs.players.find(p => Number(p.user_id) === Number(player.user_id));
    if (!livePlayer || !livePlayer.is_bot_controlled) return;

    const decision = botAI.decideDebtResolution(liveGs, livePlayer, debtData.required_rent);
    const botSock = getOrCreateBotSocket(room_id, livePlayer);

    if (decision.action === "sell" && decision.cells_to_sell.length > 0) {
      console.log(
        `🤖 [BOT][room ${room_id}] ${livePlayer.name} -> bán ${decision.cells_to_sell.length} ô ` +
        `(+${decision.total_sell_price}) để trả thuê ${debtData.required_rent}`
      );
      botSock._dispatch("game:sell_and_pay_rent", {
        room_id,
        seller_user_id: livePlayer.user_id,
        buyer_user_id: debtData.owner_user_id,
        cells_to_sell: decision.cells_to_sell,
        total_sell_price: decision.total_sell_price,
        required_rent: debtData.required_rent,
        cash_before: livePlayer.cash || 0,
      });
    } else {
      console.log(`🤖 [BOT][room ${room_id}] ${livePlayer.name} -> không đủ tài sản, phá sản!`);
      botSock._dispatch("game:bankruptcy", {
        room_id,
        user_id: livePlayer.user_id,
      });
    }
  });
}

function resumeBotIfCurrentTurn(room_id, player) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;
  const cur = getCurrentTurnPlayer(room_id);
  if (!cur || Number(cur.user_id) !== Number(player.user_id)) return;

  if (gs.phase === "IDLE") {
    scheduleBotTurn(room_id);
  } else if (gs.phase === "ROLLING" || gs.phase === "MOVING") {
    const target = gs._pendingMoveTarget ?? player.index ?? 0;
    scheduleBotWalkAndMoveDone(room_id, player, target, 2);
  } else if (gs.phase === "RESOLVING" && gs._pendingPrompt && Number(gs._pendingPrompt.user_id) === Number(player.user_id)) {
    if (gs._pendingPrompt.type === "build") {
      scheduleBotPropertyDecision(room_id, player, gs._pendingPrompt.data);
    } else if (gs._pendingPrompt.type === "debt") {
      scheduleBotDebtDecision(room_id, player, gs._pendingPrompt.data);
    }
  } else if (gs.phase === "QUIZ" && gs.currentQuiz && Number(gs.currentQuiz.user_id) === Number(player.user_id)) {
    scheduleBotQuizDecision(room_id, player);
  }
}

function handlePlayerDisconnectInActiveGame(socket) {
  const uid = Number(socket.user_id);
  for (const [roomIdKey, gs] of Object.entries(gameStates)) {
    if (!gs || !Array.isArray(gs.players)) continue;
    const room_id = Number(roomIdKey);
    const p = gs.players.find(
      pl => pl.socket_id === socket.id || (uid && Number(pl.user_id) === uid)
    );
    if (!p) continue;
    // Nếu user vẫn còn tab/socket khác đang online thì bỏ qua
    if (onlineUserSockets.has(uid) && onlineUserSockets.get(uid).size > 0) continue;

    p.is_connected = false;
    p.disconnected_at = Date.now();
    const graceSec = Math.round(botAI.BOT_TAKEOVER_DELAY_MS / 1000);

    console.log(`⚠️ [BOT][room ${room_id}] ${p.name} mất kết nối — Bot AI sẽ tiếp quản sau ${graceSec}s`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_disconnected", {
      room_id,
      user_id: p.user_id,
      name: p.name,
      grace_seconds: graceSec,
    });

    gs._botTakeoverTimers = gs._botTakeoverTimers || {};
    if (gs._botTakeoverTimers[p.user_id]) {
      clearTimeout(gs._botTakeoverTimers[p.user_id]);
    }
    gs._botTakeoverTimers[p.user_id] = setTimeout(() => {
      const liveGs = gameStates[room_id];
      if (!liveGs) return;
      const liveP = liveGs.players.find(pl => Number(pl.user_id) === Number(p.user_id));
      if (!liveP || liveP.is_connected) return;

      delete liveGs._botTakeoverTimers[p.user_id];
      liveP.is_bot_controlled = true;
      console.log(`🤖 [BOT][room ${room_id}] Bot AI ĐÃ TIẾP QUẢN ${liveP.name}`);

      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bot_status", {
        room_id,
        user_id: liveP.user_id,
        name: liveP.name,
        is_bot: true,
      });
      emitGameStateSync(room_id);
      resumeBotIfCurrentTurn(room_id, liveP);

      // Bảo vệ: nếu TẤT CẢ người chơi đều mất kết nối thì dọn phòng sau ALL_BOTS_CLEANUP_MS
      const allOffline = liveGs.players.every(pl => pl.is_connected === false);
      if (allOffline && !liveGs._allBotsCleanupTimer) {
        liveGs._allBotsCleanupTimer = setTimeout(async () => {
          const checkGs = gameStates[room_id];
          if (!checkGs) return;
          if (checkGs.players.every(pl => pl.is_connected === false)) {
            console.log(`🧹 [BOT][room ${room_id}] Toàn bộ người chơi đều rời trận — đóng gameState`);
            clearRoomBotTimers(checkGs);
            try { await roomRepo.updateRoomStatus(room_id, "finished"); } catch (_) {}
            delete gameStates[room_id];
          }
        }, botAI.ALL_BOTS_CLEANUP_MS);
      }
    }, botAI.BOT_TAKEOVER_DELAY_MS);
  }
}

function handlePlayerReconnectInActiveGame(room_id, player, newSocketId) {
  const gs = gameStates[room_id];
  if (!gs || !player) return;

  if (gs._botTakeoverTimers?.[player.user_id]) {
    clearTimeout(gs._botTakeoverTimers[player.user_id]);
    delete gs._botTakeoverTimers[player.user_id];
  }
  if (gs._allBotsCleanupTimer) {
    clearTimeout(gs._allBotsCleanupTimer);
    gs._allBotsCleanupTimer = null;
  }

  const wasBot = !!player.is_bot_controlled;
  player.socket_id = newSocketId;
  player.is_connected = true;
  player.disconnected_at = null;
  player.is_bot_controlled = false;

  if (wasBot) {
    const cur = getCurrentTurnPlayer(room_id);
    if (cur && Number(cur.user_id) === Number(player.user_id)) {
      clearBotActionTimer(gs);
    }
    console.log(`✅ [BOT][room ${room_id}] ${player.name} đã kết nối lại — trả quyền điều khiển về người thật`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bot_status", {
      room_id,
      user_id: player.user_id,
      name: player.name,
      is_bot: false,
    });
  }
}


  return {
    initGameState,
    clearTurnAfkTimer,
    startTurnAfkTimer,
    reclaimControlFromAfkBot,
    clearBotActionTimer,
    clearRoomBotTimers,
    scheduleBotAction,
    getOrCreateBotSocket,
    scheduleBotTurn,
    scheduleBotWalkAndMoveDone,
    scheduleBotPropertyDecision,
    scheduleBotQuizDecision,
    scheduleBotDebtDecision,
    resumeBotIfCurrentTurn,
    handlePlayerDisconnectInActiveGame,
    handlePlayerReconnectInActiveGame,
  };
}
