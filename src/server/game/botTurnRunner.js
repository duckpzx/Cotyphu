// =============================================================================
// src/server/game/botTurnRunner.js — Match Init, AFK Timer, Bot AI & Reconnect
// =============================================================================
import { EventEmitter } from "events";
import { randomUUID } from "node:crypto";
import db from "../config/db.js";
import logger from "../utils/logger.js";
import roomRepo from "../repositories/room.repo.js";
import tarotRepo from "../repositories/tarot.repo.js";
import userService from "../services/user.service.js";
import botAI from "../ai/botAI.js";
import assetUploadService from "../services/assetUpload.service.js";
import labService from "../services/lab.service.js";
import liveOpsService from "../services/liveOps.service.js";
import {
  PLANET_COLORS,
  TURN_AFK_TIMEOUT_MS,
  LOADING_BARRIER_TIMEOUT_MS,
  ROLL_WATCHDOG_TIMEOUT_MS,
  DEBT_DECISION_TIMEOUT_MS,
} from "./constants.js";
import { shuffle, resolveTeamId, computeCellRent } from "./propertyMath.js";
import { QUICK_DUEL } from "../../shared/quickDuelRules.js";
import { rollProgress } from "../../shared/roomRules.js";
import { SOLO_DUEL, soloDuelClock } from "../../shared/soloDuelRules.js";
import { boardStepDuration } from "../../shared/boardLayout.js";
import { getSkinTierPerks, applySkinPerksToSkill } from "../../shared/skinPerks.js";
import { clearFateChoice } from "./fateChoice.js";

export function createBotTurnRunner(ctx) {
  const { io, players, gameStates, onlineUserSockets } = ctx;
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

async function initGameState(room_id, sockets, bet_ecoin = 5000, match_mode = "solo_4", { demoMatch = false, quickDuel = false, rollLimit = 0, demoTarot = null } = {}) {
  const soloDuel = match_mode === "solo_2" && !quickDuel && sockets.length === 2;
  const startingCash = bet_ecoin * (soloDuel ? SOLO_DUEL.startingCashFactor : 20);
  const shuffled  = shuffle([...sockets]);
  const colorPool = shuffle([...PLANET_COLORS]);
  const catalog = new Map((await tarotRepo.getAllTarots()).map(card => [Number(card.id), card]));

  const gamePlayers = await Promise.all(
    shuffled.map(async (s, i) => {
      const user = demoMatch && s.user_id < 0 ? null : await userService.getUserById(s.user_id);

      const activeTarotIds = normalizeTarotIds(user?.active_tarot_ids);
      const tarotCards = demoMatch && demoTarot && user ? [demoTarot] : await getTarotCardsByIds(activeTarotIds, user?.id, catalog);
      const snapshotIds = tarotCards.map(card => card.id);
      const rawCharSkill = await getCharacterSkillForPlayer(user?.active_character_id, s.character_name);

      // Xác thực bậc trang phục đang mặc từ DB (tránh client gửi sai skin_id)
      let resolvedSkin = Number(s.skin_id || 1);
      try {
        if (user?.active_character_id && s.user_id) {
          const [[ucSkin]] = await db.query(
            `SELECT COALESCE(cs.skin_number, 1) AS skin_number
             FROM user_characters uc
             LEFT JOIN character_skins cs ON cs.id = uc.active_skin_id
             WHERE uc.user_id = ? AND uc.character_id = ? LIMIT 1`,
            [s.user_id, user.active_character_id]
          );
          if (ucSkin?.skin_number) resolvedSkin = Number(ucSkin.skin_number);
        }
      } catch (_) {}
      const skinPerks = getSkinTierPerks(resolvedSkin);
      const charSkill = applySkinPerksToSkill(rawCharSkill, resolvedSkin);
      if (soloDuel && charSkill) charSkill.energy_cost = SOLO_DUEL.skillCost;

      // slot_index được gán khi join phòng; fallback theo thứ tự shuffle
      const slotIndex = typeof s.slot_index === "number" ? s.slot_index : i;
      const teamId    = resolveTeamId(match_mode, slotIndex);

      let activeAvatarId = 1;
      try {
        const [[uAv]] = await db.query("SELECT active_avatar_id FROM users WHERE id = ? LIMIT 1", [s.user_id]);
        activeAvatarId = Number(uAv?.active_avatar_id || 1);
      } catch (_) {}

      const activeWingId = Number(user?.active_wing_id ?? s.active_wing_id ?? 0);

      return {
        socket_id: s.id,
        user_id: s.user_id,
        name: s.player_name || "Player",
        active_avatar_id: activeAvatarId,
        wing_id: activeWingId,
        turn_order: i + 1,
        planet_color: colorPool[i % colorPool.length],
        cash: startingCash,
        index: 0,
        laps: 0,
        slot_index: slotIndex,
        team_id: teamId,

        characterName: s.character_name || "Dark_Oracle",
        skin: resolvedSkin,
        skin_perks: skinPerks,

        active_tarot_ids: snapshotIds,
        tarot_cards: tarotCards,
        tarot_runtime: buildTarotRuntime(snapshotIds),
        used_tarot_this_turn: false,

        skill: charSkill,
        energy: soloDuel ? SOLO_DUEL.startingEnergy : Math.min(Number(charSkill?.energy_cost || 100), Number(skinPerks.startingEnergy || 25)),
        solo_duel: soloDuel,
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
        afk_takeover: false,
        disconnected_at: null,
        ping_ms: null,
      };
    })
  );

  if (!demoMatch && !quickDuel) await labService.activateMatchBuffs(gamePlayers);

  const loadingPlayers = {};
  for (const gp of gamePlayers) {
    loadingPlayers[gp.user_id] = { progress: 0, ready: false };
  }

  gameStates[room_id] = {
    room_id,
    rank_match_key: randomUUID(),
    match_mode,
    quick_duel: quickDuel,
    roll_limit: rollLimit,
    roll_count: 0,
    solo_duel: soloDuel,
    demo_match: demoMatch,
    starting_cash: startingCash,
    participant_ids: gamePlayers.map(player => Number(player.user_id)),
    players: gamePlayers,
    current_turn_index: 0,
    phase: "LOADING",
    turn_number: 1,
    turn_started_at: null,
    turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
    bet_ecoin,
    build_cost: bet_ecoin * (soloDuel ? SOLO_DUEL.buildFactor : 5),
    cellStates: {},
    traps: {},
    release_version: liveOpsService.getActiveReleaseVersion(),
    map_config: assetUploadService.getActiveMapConfig(),
    loading: {
      started_at: Date.now(),
      max_wait_ms: LOADING_BARRIER_TIMEOUT_MS,
      players: loadingPlayers,
    },
    _loadingBarrierTimer: null,
    _rollWatchdogTimer: null,
    _debtTimer: null,
    _buildTimer: null,
    _botActionTimer: null,
    _botTakeoverTimers: {},
    _allBotsCleanupTimer: null,
    _pendingPrompt: null,
    _pendingMoveTarget: null,
  };

  return gameStates[room_id];
}

function clearLoadingBarrier(gs) {
  if (gs?._loadingBarrierTimer) {
    clearTimeout(gs._loadingBarrierTimer);
    gs._loadingBarrierTimer = null;
  }
}

function clearRollWatchdog(gs) {
  if (gs?._rollWatchdogTimer) {
    clearTimeout(gs._rollWatchdogTimer);
    gs._rollWatchdogTimer = null;
  }
}

function clearDebtTimer(gs) {
  if (gs?._debtTimer) {
    clearTimeout(gs._debtTimer);
    gs._debtTimer = null;
  }
}

function buildLoadingStatusPayload(gs) {
  const playersStatus = (gs.players || []).map((p) => {
    const st = gs.loading?.players?.[p.user_id] || { progress: 0, ready: false };
    return {
      user_id: p.user_id,
      name: p.name,
      progress: p.is_bot_controlled ? 100 : Math.max(0, Math.min(100, Number(st.progress || 0))),
      ready: p.is_bot_controlled ? true : !!st.ready,
    };
  });
  return {
    room_id: gs.room_id,
    phase: gs.phase,
    max_wait_ms: gs.loading?.max_wait_ms || LOADING_BARRIER_TIMEOUT_MS,
    elapsed_ms: Date.now() - (gs.loading?.started_at || Date.now()),
    players: playersStatus,
  };
}

function finalizeMatchLoading(room_id, { reason = "all_ready" } = {}) {
  const gs = gameStates[room_id];
  if (!gs || gs.phase !== "LOADING") return false;
  clearLoadingBarrier(gs);

  gs.phase = "IDLE";
  const first = getCurrentTurnPlayer(room_id);
  if (!first) return false;

  const now = Date.now();
  const rollLimit = gs.solo_duel ? SOLO_DUEL.rollMs : TURN_AFK_TIMEOUT_MS;
  const initialDelay = rollLimit + 3500;
  gs.turn_started_at = now;
  gs.turn_timeout_ms = initialDelay;
  if (gs.solo_duel && !gs.roll_limit) {
    gs.match_deadline_at = now + SOLO_DUEL.matchMs;
    gs._soloDeadlineTimer = setTimeout(() => {
      if (gameStates[room_id] === gs) void handleGameOver(room_id, gs, gs.participant_ids, "time_limit");
    }, SOLO_DUEL.matchMs);
  }

  logger.ok("MATCH", `Loading barrier cleared (${reason}) -> starting room ${room_id}`, {
    room: room_id,
    first: first.name,
  });

  io.to(`game_${room_id}`).emit("game:init", {
    players: gs.players,
    eliminated_players: gs.eliminated_players || [],
    current_turn: first.socket_id,
    current_turn_user_id: first.user_id,
    turn_number: gs.turn_number,
    room_id,
    build_cost: gs.build_cost,
    bet_ecoin: gs.bet_ecoin,
    cellStates: gs.cellStates,
    server_now_ms: now,
    match_mode: gs.match_mode,
    turn_timeout_ms: rollLimit,
    turn_remaining_ms: rollLimit,
    ...rollProgress(gs),
    solo_duel: soloDuelClock(gs, now),
    quick_duel: gs.quick_duel ? QUICK_DUEL : null,
  });

  emitTarotState(room_id);
  emitCharSkillState(room_id);

  if (first.is_bot_controlled) {
    scheduleBotTurn(room_id);
  } else {
    startTurnAfkTimer(room_id, initialDelay);
  }
  return true;
}

function armRollWatchdog(room_id, expectedTurn, expectedUserId, targetIndex, steps = 0) {
  const gs = gameStates[room_id];
  if (!gs) return;
  clearRollWatchdog(gs);
  gs._pendingMoveTarget = Number(targetIndex);
  const timeout = Math.max(ROLL_WATCHDOG_TIMEOUT_MS, steps * boardStepDuration(steps) + 4500);
  gs._rollWatchdogTimer = setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || liveGs !== gs) return;
    liveGs._rollWatchdogTimer = null;
    if (liveGs.turn_number !== expectedTurn) return;
    if (liveGs.phase !== "ROLLING" && liveGs.phase !== "MOVING") return;

    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || Number(cur.user_id) !== Number(expectedUserId)) return;

    const dest = Number(liveGs._pendingMoveTarget ?? cur.index ?? 0);
    logger.warn("WATCHDOG", `Roll/Move timeout (${timeout}ms) -> auto-completing move to cell ${dest}`, {
      room: room_id,
      uid: cur.user_id,
      name: cur.name,
    });
    const botSock = getOrCreateBotSocket(room_id, cur);
    botSock._dispatch("game:move_done", {
      room_id,
      cell_index: dest,
      turn_number: liveGs.turn_number,
    });
  }, timeout);
}

function armDebtTimeout(room_id, expectedTurn, payer, debtPayload) {
  const gs = gameStates[room_id];
  if (!gs || !payer) return;
  clearDebtTimer(gs);
  const payerUid = Number(payer.user_id);
  const delay = gs.solo_duel ? SOLO_DUEL.debtMs : DEBT_DECISION_TIMEOUT_MS;
  gs._debtTimer = setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || liveGs !== gs) return;
    liveGs._debtTimer = null;
    if (liveGs.turn_number !== expectedTurn) return;
    if (liveGs._pendingPrompt?.type !== "debt" || Number(liveGs._pendingPrompt.user_id) !== payerUid) return;

    const livePayer = liveGs.players.find(p => Number(p.user_id) === payerUid);
    if (!livePayer) return;

    logger.warn("WATCHDOG", `Debt decision timeout (${delay}ms) -> Bot AI resolving debt`, {
      room: room_id,
      uid: livePayer.user_id,
      name: livePayer.name,
    });
    scheduleBotDebtDecision(room_id, livePayer, debtPayload, { automatic: !!liveGs.solo_duel });
  }, delay);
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
  if (gs.solo_duel && delayMs === TURN_AFK_TIMEOUT_MS) delayMs = SOLO_DUEL.rollMs;
  clearTurnAfkTimer(gs);
  if (gs.phase !== "IDLE") return;
  const cur = getCurrentTurnPlayer(room_id);
  if (!cur || cur.eliminated || cur.is_bot_controlled || cur.must_answer_next) return;

  const expectedTurn = gs.turn_number;
  const expectedUid = Number(cur.user_id);
  gs.turn_started_at = Date.now();
  gs.turn_timeout_ms = delayMs;

  gs._turnAfkTimer = setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || liveGs !== gs) return;
    liveGs._turnAfkTimer = null;
    if (liveGs.phase !== "IDLE" || liveGs.turn_number !== expectedTurn) return;

    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== expectedUid || liveCur.eliminated || liveCur.is_bot_controlled) return;

    if (liveGs.solo_duel && io.sockets?.sockets?.has(liveCur.socket_id)) {
      getOrCreateBotSocket(room_id, liveCur, { rollOnly: true })._dispatch("game:roll", { room_id });
      return;
    }

    // Hết 15s không tung xúc xắc -> Bot AI tự động tiếp quản để trận đấu không bị kẹt
    liveCur.is_bot_controlled = true;
    liveCur.afk_takeover = true;
    logger.warn("AFK", `Turn timeout (${delayMs}ms) — Bot AI takeover`, {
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
    if (liveGs.solo_duel) getOrCreateBotSocket(room_id, liveCur)._dispatch("game:roll", { room_id });
    else scheduleBotTurn(room_id);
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
  clearTimeout(gs._soloDeadlineTimer);
  gs._soloDeadlineTimer = null;
  clearLoadingBarrier(gs);
  clearRollWatchdog(gs);
  clearFateChoice(gs);
  clearDebtTimer(gs);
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

function getOrCreateBotSocket(room_id, player, { rollOnly = false } = {}) {
  const emitter = new EventEmitter();
  const botSocket = {
    id: player.socket_id || `bot_${room_id}_${player.user_id}`,
    user_id: player.user_id,
    game_room_id: room_id,
    current_room_id: room_id,
    is_bot: true,
    roll_only: rollOnly,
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

function scheduleBotWalkAndMoveDone(room_id, player, destIndex, steps = 4, { animateFromSkillEvent = false } = {}) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;
  gs._pendingMoveTarget = destIndex;

  // Phát sự kiện di chuyển để các client đang kết nối thấy nhân vật bot đi bộ mượt
  if (!animateFromSkillEvent) setTimeout(() => {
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

  const walkMs = animateFromSkillEvent
    ? steps * boardStepDuration(steps) + 350
    : Math.min(5200, Math.max(1300, Number(steps || 4) * 320 + 950));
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

function scheduleBotDebtDecision(room_id, player, debtData, { automatic = false } = {}) {
  const gs = gameStates[room_id];
  if (!gs || !player || (!automatic && !player.is_bot_controlled)) return;

  const delay = automatic ? 0 : botAI.pickHumanDelay(1800, 3200);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const livePlayer = liveGs.players.find(p => Number(p.user_id) === Number(player.user_id));
    if (!livePlayer || (!automatic && !livePlayer.is_bot_controlled)) return;
    if (liveGs.solo_duel && (liveGs._pendingPrompt?.type !== "debt" || liveGs._pendingPrompt.data !== debtData)) return;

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
    if (Boolean(socket.data?.boardDemo) !== Boolean(gs.demo_match)) continue;
    const p = gs.players.find(player =>
      player.socket_id === socket.id || (!gs.demo_match && uid && Number(player.user_id) === uid)
    );
    if (!p) continue;
    // Nếu user vẫn còn tab/socket khác đang online thì bỏ qua
    if (!gs.demo_match && onlineUserSockets.get(uid)?.size > 0) continue;

    p.is_connected = false;
    p.disconnected_at = Date.now();
    const graceSec = Math.round(botAI.BOT_TAKEOVER_DELAY_MS / 1000);

    console.log(`⚠️ [BOT][room ${room_id}] ${p.name} mất kết nối — Bot AI sẽ tiếp quản sau ${graceSec}s`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_disconnected", {
      room_id,
      user_id: p.user_id,
      name: p.name,
      grace_seconds: graceSec,
      disconnected_at: p.disconnected_at,
    });
    emitGameStateSync(room_id);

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
            if (!checkGs.quick_duel && !checkGs.demo_match) {
              try { await roomRepo.updateRoomStatus(room_id, "finished"); } catch (_) {}
            }
            delete gameStates[room_id];
            liveOpsService.onMatchEnded(room_id);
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
    clearLoadingBarrier,
    clearRollWatchdog,
    clearDebtTimer,
    buildLoadingStatusPayload,
    finalizeMatchLoading,
    armRollWatchdog,
    armDebtTimeout,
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
