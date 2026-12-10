// =============================================================================
// src/server/game/turnSettlementEngine.js — Turn Loop, Buff Ticks & Match Settlement
// =============================================================================
import db from "../config/db.js";
import logger from "../utils/logger.js";
import roomRepo from "../repositories/room.repo.js";
import questionsService from "../services/questions.service.js";
import rankingService from "../services/ranking.service.js";
import labService from "../services/lab.service.js";
import vipService from "../services/vip.service.js";
import { getVipPerks, getVipTierByTopup } from "../../shared/vipTiers.js";
import {
  SKILL_CELLS,
  TOTAL_CELLS,
  TAX_BOOST_DURATION,
  PASSIVE_COOLDOWN_TURNS,
  TURN_AFK_TIMEOUT_MS,
} from "./constants.js";
import { isSameTeam } from "./propertyMath.js";

export function createTurnSettlementEngine(ctx) {
  const { io, gameStates } = ctx;
  const emitGameStateSync = (...a) => ctx.emitGameStateSync(...a);
  const emitTarotState = (...a) => ctx.emitTarotState(...a);
  const emitCharSkillState = (...a) => ctx.emitCharSkillState(...a);
  const clearRoomBotTimers = (...a) => ctx.clearRoomBotTimers(...a);
  const clearBotActionTimer = (...a) => ctx.clearBotActionTimer(...a);
  const clearTurnAfkTimer = (...a) => ctx.clearTurnAfkTimer(...a);
  const startTurnAfkTimer = (...a) => ctx.startTurnAfkTimer(...a);
  const scheduleBotTurn = (...a) => ctx.scheduleBotTurn(...a);
  const getOrCreateBotSocket = (...a) => ctx.getOrCreateBotSocket(...a);

function getCurrentTurnPlayer(room_id) {
  const gs = gameStates[room_id];
  return gs ? gs.players[gs.current_turn_index] : null;
}

function resetTurnTarotFlags(player) {
  player.used_tarot_this_turn = false;
  player.used_skill_this_turn = false;
  player.touch_tax_used = false;
  if ((player.rent_shield_turns || 0) > 0) player.rent_shield_turns -= 1;
  if ((player.cursed_turns || 0) > 0) player.cursed_turns -= 1;
  if ((player.soul_mark_turns || 0) > 0) {
    player.soul_mark_turns -= 1;
    if (player.soul_mark_turns <= 0) player.soul_marked_by = null;
  }
  Object.values(player.tarot_runtime || {}).forEach(rt => {
    rt.used_this_turn = false;
    // Cooldown KHÔNG giảm theo lượt — chỉ giảm khi tung xúc xắc (xem game:roll)
  });
}

// Tick protected_turns cho tất cả cellStates mỗi lượt
function tickProtectedCells(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;
  const expired = [];
  Object.entries(gs.cellStates).forEach(([idx, cell]) => {
    if ((cell.weaken_turns || 0) > 0) {
      cell.weaken_turns -= 1;
      if (cell.weaken_turns <= 0) {
        delete cell.weaken_turns;
        delete cell.weaken_percent;
      }
    }
    if ((cell.protected_turns || 0) > 0) {
      cell.protected_turns -= 1;
      if (cell.protected_turns <= 0) {
        delete cell.protected_turns;
        delete cell.protected_by;
        expired.push(Number(idx));
      }
    }
  });
  if (gs.traps) {
    Object.keys(gs.traps).forEach(idx => {
      gs.traps[idx].turns_left -= 1;
      if (gs.traps[idx].turns_left <= 0) delete gs.traps[idx];
    });
  }
  if (expired.length > 0) {
    io.to(`game_${room_id}`).emit('game:skill_event', {
      type: 'protect_expired', cell_indexes: expired
    });
  }
}

// ── TAX BOOST — tăng thuế ngẫu nhiên sau mỗi vòng ──────────────

// Giảm đếm ngược boost mỗi lượt, reset ô hết hạn và trigger boost mới nếu cần
function tickTaxBoost(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;

  const expiredCells = [];
  Object.entries(gs.cellStates).forEach(([idx, cell]) => {
    if (cell._boost_turns_left > 0) {
      cell._boost_turns_left -= 1;
      if (cell._boost_turns_left <= 0) {
        cell.rent_multiplier = 1;
        delete cell._boost_turns_left;
        expiredCells.push(Number(idx));
      }
    }
  });

  if (expiredCells.length > 0) {
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:tax_reset", {
      cell_indexes: expiredCells
    });
    // Trigger boost mới ngay sau khi reset
    setTimeout(() => triggerTaxBoost(room_id), 400);
  }
}

function triggerTaxBoost(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;

  // Chỉ random ô chưa đang boost
  const ownedCells = Object.entries(gs.cellStates)
    .filter(([, c]) => !c._boost_turns_left || c._boost_turns_left <= 0);
  if (ownedCells.length === 0) return;

  // Ưu tiên ô cùng chủ gần nhau (±3)
  const ownerGroups = {};
  ownedCells.forEach(([idx, cell]) => {
    const uid = cell.owner_user_id;
    if (!ownerGroups[uid]) ownerGroups[uid] = [];
    ownerGroups[uid].push(Number(idx));
  });

  const candidates = [];
  Object.values(ownerGroups).forEach(indexes => {
    indexes.forEach(idx => {
      const hasNeighbor = indexes.some(o => o !== idx && Math.abs(o - idx) <= 3);
      candidates.push({ idx, priority: hasNeighbor ? 2 : 1 });
    });
  });
  candidates.sort((a, b) => b.priority - a.priority || Math.random() - 0.5);

  const boostCount = Math.min(candidates.length, Math.floor(Math.random() * 2) + 1); // 1-2 ô
  const multipliers = [1.2, 1.3, 1.4, 1.5, 1.6, 1.8];
  const boostDetails = candidates.slice(0, boostCount).map(({ idx }) => {
    const mult = multipliers[Math.floor(Math.random() * multipliers.length)];
    const cell = gs.cellStates[idx];
    cell.rent_multiplier = mult;
    cell._boost_turns_left = TAX_BOOST_DURATION;
    return { cell_index: idx, multiplier: mult };
  });

  if (boostDetails.length > 0) {
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:tax_boost", {
      boosts: boostDetails
    });
  }
}

// ── Xử lý kết thúc game + payout ecoin ──────────────────────────
async function handleGameOver(room_id, gs, allPlayerIds) {
  const isTeam = gs.match_mode === "team_2v2";
  
  // Lấy team thắng cuối (team còn lại)
  const remainingPlayers = gs.players || [];
  if (remainingPlayers.length === 0) {
    // Không có người thắng (tất cả đều thua) — đánh dấu phòng finished rồi xóa state
    clearRoomBotTimers(gs);
    try { await roomRepo.updateRoomStatus(room_id, "finished"); } catch(e) {}
    delete gameStates[room_id];
    return;
  }

  const bet = Number(gs.bet_ecoin) || 0;
  let winnerIds = [];
  let winnerNames = [];
  let loserIds = [];

  if (isTeam) {
    // Team mode: Lấy cả team thắng
    const winningTeamId = remainingPlayers[0].team_id;
    winnerIds = remainingPlayers
      .filter(p => p.team_id === winningTeamId)
      .map(p => Number(p.user_id));
    winnerNames = remainingPlayers
      .filter(p => p.team_id === winningTeamId)
      .map(p => p.name);
    loserIds = allPlayerIds.filter(id => !winnerIds.includes(Number(id)));
  } else {
    // Solo mode: Chỉ 1 người thắng
    winnerIds = [Number(remainingPlayers[0].user_id)];
    winnerNames = [remainingPlayers[0].name];
    loserIds = allPlayerIds.filter(id => Number(id) !== winnerIds[0]);
  }

  const totalWinAmount = bet * loserIds.length;
  const amountPerWinner = isTeam ? Math.floor(totalWinAmount / winnerIds.length) : totalWinAmount;

  // Lấy VIP tier của toàn bộ người chơi trong trận để tính ưu ái thưởng Ecoin & EXP
  const vipTierMap = new Map();
  try {
    const uidList = [...new Set([...winnerIds, ...loserIds].map(Number))].filter((id) => id > 0);
    if (uidList.length > 0) {
      const [vRows] = await db.query(
        `SELECT id, vip_tier, COALESCE(total_topup_vnd, 0) AS total_topup_vnd FROM users WHERE id IN (${uidList.map(() => "?").join(",")})`,
        uidList
      );
      for (const r of vRows || []) {
        vipTierMap.set(Number(r.id), r.vip_tier || getVipTierByTopup(r.total_topup_vnd) || null);
      }
    }
  } catch {}

  const ecoinDeltaByUser = new Map();
  const expGainByUser = new Map();

  // ── 1. Cập nhật ecoin trong DB (áp dụng +% thưởng thắng trận theo cấp VIP) ──
  try {
    for (const winnerId of winnerIds) {
      const perks = getVipPerks(vipTierMap.get(Number(winnerId)));
      const finalWin = amountPerWinner > 0
        ? Math.round(amountPerWinner * (1 + (perks.ecoin_win_bonus_pct || 0) / 100))
        : 0;
      ecoinDeltaByUser.set(Number(winnerId), finalWin);
      if (finalWin > 0) {
        await db.query("UPDATE users SET ecoin = ecoin + ? WHERE id = ?", [finalWin, winnerId]);
      }
    }

    // Trừ tiền thua
    for (const loserId of loserIds) {
      ecoinDeltaByUser.set(Number(loserId), -bet);
      if (bet > 0) {
        await db.query(
          "UPDATE users SET ecoin = GREATEST(0, ecoin - ?) WHERE id = ?",
          [bet, loserId]
        );
      }
    }

    console.log(`🏆 Game over room ${room_id}:`);
    console.log(`   ${isTeam ? 'Team' : 'Winner'}: ${winnerNames.join(', ')} (+${amountPerWinner} base each)`);
    console.log(`   Losers: [${loserIds}] (-${bet} each)`);
  } catch (err) {
    console.error("handleGameOver DB (ecoin) error:", err);
  }

  // ── 1b. Cập nhật total_games / total_wins / exp (cả Thắng & Thua + thưởng % EXP theo VIP) ──
  const baseWinExp  = Math.min(60, 35 + Math.floor(bet / 25000) * 5);
  const baseLoseExp = Math.min(18, 10 + Math.floor(bet / 50000) * 2);
  try {
    for (const winnerId of winnerIds) {
      const perks = getVipPerks(vipTierMap.get(Number(winnerId)));
      const finalExp = Math.round(baseWinExp * (1 + (perks.exp_bonus_pct || 0) / 100));
      expGainByUser.set(Number(winnerId), finalExp);
      await db.query(
        "UPDATE users SET total_games = total_games + 1, total_wins = total_wins + 1, exp = COALESCE(exp, 0) + ? WHERE id = ?",
        [finalExp, winnerId]
      );
    }
    for (const loserId of loserIds) {
      const perks = getVipPerks(vipTierMap.get(Number(loserId)));
      const finalExp = Math.round(baseLoseExp * (1 + (perks.exp_bonus_pct || 0) / 100));
      expGainByUser.set(Number(loserId), finalExp);
      await db.query(
        "UPDATE users SET total_games = total_games + 1, exp = COALESCE(exp, 0) + ? WHERE id = ?",
        [finalExp, loserId]
      );
    }
  } catch (err) {
    if (!err.message?.includes("Unknown column")) {
      console.error("handleGameOver DB (total_games/exp) error:", err);
    } else {
      for (const winnerId of winnerIds) {
        await db.query("UPDATE users SET total_games = total_games + 1, total_wins = total_wins + 1 WHERE id = ?", [winnerId]).catch(() => {});
      }
      for (const loserId of loserIds) {
        await db.query("UPDATE users SET total_games = total_games + 1 WHERE id = ?", [loserId]).catch(() => {});
      }
    }
  }

  // ── 2. Lưu kết quả ván đấu vào game_results ──────────────────────
  try {
    await db.query(
      `INSERT INTO game_results
         (room_id, match_mode, bet_ecoin, winner_id, winner_name, win_amount, all_player_ids, winner_team_ids)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(room_id),
        gs.match_mode || "solo_4",
        bet,
        Number(winnerIds[0]), // Primary winner (for backward compat)
        winnerNames.join(" & "), // "Player1 & Player2" cho team
        totalWinAmount,
        JSON.stringify(allPlayerIds.map(Number)),
        isTeam ? JSON.stringify(winnerIds) : null, // Array winner IDs cho team
      ]
    );
    console.log(`📝 Saved game_results for room ${room_id}`);
  } catch (err) {
    console.error("handleGameOver DB (game_results) error:", err);
  }

  // ── 3. Đánh dấu phòng là 'finished' ─────────────────────────────
  try {
    await roomRepo.updateRoomStatus(room_id, "finished");
  } catch (err) {
    console.error("handleGameOver updateRoomStatus error:", err);
  }

  // ── 4. Broadcast kết quả + ecoin mới cho từng người + tạo phiên chọn 3 rương quà ──
  const ecoinsAfter = {};
  try {
    const allIds = [...new Set([...winnerIds, ...loserIds])];
    for (const pid of allIds) {
      const [[row]] = await db.query("SELECT ecoin FROM users WHERE id = ?", [Number(pid)]);
      if (row) ecoinsAfter[pid] = Number(row.ecoin);
    }
  } catch(e) {}

  // Tạo phiên chọn rương sau trận (chống nhận trùng, tự dọn sau 10 phút)
  const chestSessionId = `chest_${room_id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const allParticipantIds = [...new Set([...winnerIds.map(Number), ...loserIds.map(Number)])];
  const playersSummary = (gs.players || []).map((pl) => {
    const uid = Number(pl.user_id);
    const isWin = winnerIds.map(Number).includes(uid);
    const vTier = vipTierMap.get(uid) || null;
    const vPerks = getVipPerks(vTier);
    const expGain = expGainByUser.has(uid) ? expGainByUser.get(uid) : (isWin ? baseWinExp : baseLoseExp);
    const ecoinDelta = ecoinDeltaByUser.has(uid) ? ecoinDeltaByUser.get(uid) : (isWin ? amountPerWinner : -bet);
    return {
      user_id: uid,
      name: pl.name || `Player ${uid}`,
      active_avatar_id: Number(pl.active_avatar_id || 1),
      vip_tier: vTier,
      chest_picks: vPerks.chest_picks || 1,
      is_winner: isWin,
      ecoin_delta: ecoinDelta,
      stars: isWin ? Math.max(20, Math.round(bet / 250)) : Math.max(5, Math.round(bet / 500)),
      exp_gained: expGain,
      cups: expGain,
    };
  });

  if (!global._matchChestSessions) global._matchChestSessions = new Map();
  global._matchChestSessions.set(chestSessionId, {
    room_id,
    bet,
    winnerIds: winnerIds.map(Number),
    participantIds: allParticipantIds,
    vipTiersByUser: Object.fromEntries(vipTierMap),
    userStates: new Map(),
    createdAt: Date.now(),
  });
  // Dọn các phiên cũ quá 15 phút
  const nowTs = Date.now();
  for (const [k, v] of global._matchChestSessions.entries()) {
    if (nowTs - v.createdAt > 15 * 60 * 1000) global._matchChestSessions.delete(k);
  }

  io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:game_over", {
    is_team:          isTeam,
    winner_ids:       winnerIds,        // Array: [id1, id2] cho team, [id] cho solo
    winner_names:     winnerNames,      // Array: ["Player1", "Player2"]
    winner_user_id:   winnerIds[0],     // Backward compat
    winner_name:      winnerNames[0],   // Backward compat
    win_amount:       amountPerWinner,  // Amount mỗi người nhận
    total_win:        totalWinAmount,   // Tổng tiền thắng
    bet_ecoin:        bet,
    ecoins_after:     ecoinsAfter,
    players_summary:  playersSummary,
    chest_session_id: chestSessionId,
  });

  // ── 5. Xóa game state khỏi bộ nhớ ───────────────────────────────
  clearRoomBotTimers(gs);
  delete gameStates[room_id];
}

function endTurn(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;
  if (gs._buildTimer) {
    clearTimeout(gs._buildTimer);
    gs._buildTimer = null;
  }
  clearTurnAfkTimer(gs);
  clearBotActionTimer(gs);
  gs._pendingPrompt = null;
  gs._pendingMoveTarget = null;

  // Xúc Xắc Ma Thuật hoặc tung đôi 1 / đôi 6: giữ lại lượt hiện tại
  const curPlayer = getCurrentTurnPlayer(room_id);
  if (curPlayer && !curPlayer.eliminated && curPlayer.extra_roll_queued) {
    curPlayer.extra_roll_queued = false;
    gs.phase = "IDLE";
    gs._monsterAttackLock = false;
    const now = Date.now();
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:turn_changed", {
      current_turn: curPlayer.socket_id,
      socket_id: curPlayer.socket_id,
      current_turn_user_id: curPlayer.user_id,
      user_id: curPlayer.user_id,
      name: curPlayer.name,
      turn_order: curPlayer.turn_order,
      planet_color: curPlayer.planet_color,
      turn_number: gs.turn_number,
      must_answer: false,
      server_now_ms: now,
      turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
      is_extra_turn: true
    });
    emitTarotState(room_id);
    if (curPlayer.is_bot_controlled) {
      scheduleBotTurn(room_id);
    } else {
      startTurnAfkTimer(room_id, TURN_AFK_TIMEOUT_MS);
    }
    return;
  }

  gs.phase = "IDLE";
  gs._monsterAttackLock = false;

  let next = null;
  let safe = 0;

  while (safe < gs.players.length + 2) {
    gs.current_turn_index = (gs.current_turn_index + 1) % gs.players.length;
    gs.turn_number += 1;

    next = getCurrentTurnPlayer(room_id);
    if (!next) return;

    resetTurnTarotFlags(next);
    if ((next.passive_active_turns || 0) > 0) {
      next.passive_active_turns -= 1;
      if (next.passive_active_turns <= 0) {
        next.passive_active_turns = 0;
        next.passive_cooldown_left = PASSIVE_COOLDOWN_TURNS;
      }
    } else if ((next.passive_cooldown_left || 0) > 0) {
      next.passive_cooldown_left -= 1;
    }
    emitCharSkillState(room_id);
    tickProtectedCells(room_id);

    if ((next.skip_next_turn || 0) > 0) {
      next.skip_next_turn -= 1;

      io.to(`game_${room_id}`).emit("game:skill_event", {
        type: "skip_turn_applied",
        user_id: next.user_id,
        name: next.name
      });

      emitTarotState(room_id, next.user_id);
      safe++;
      continue;
    }

    break;
  }

  if (!next) return;

  const now = Date.now();
  io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:turn_changed", {
    current_turn: next.socket_id,
    socket_id: next.socket_id,
    current_turn_user_id: next.user_id,
    user_id: next.user_id,
    name: next.name,
    turn_order: next.turn_order,
    planet_color: next.planet_color,
    turn_number: gs.turn_number,
    must_answer: !!next.must_answer_next,
    server_now_ms: now,
    turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
  });

  // Tick boost mỗi lượt (giảm đếm ngược, reset hết hạn, trigger mới nếu cần)
  tickTaxBoost(room_id);

  // Trigger boost lần đầu sau lượt thứ players*2 (đủ thời gian có tinh cầu)
  const firstBoostTurn = gs.players.length * 2;
  if (gs.turn_number === firstBoostTurn) {
    setTimeout(() => triggerTaxBoost(room_id), 600);
  }

  // Nếu người chơi phải trả lời câu hỏi từ lượt trước, gửi quiz ngay
  if (next.must_answer_next) {
    next.must_answer_next = false; // reset trước để không lặp
    gs.phase = "QUIZ";

    const nextSocket = next.is_bot_controlled
      ? getOrCreateBotSocket(room_id, next)
      : io.sockets.sockets.get(next.socket_id);
    if (!nextSocket) {
      gs.phase = "IDLE";
  gs._monsterAttackLock = false;
      setTimeout(() => endTurn(room_id), 500);
    } else {
      questionsService.getRandomQuestion()
        .then((result) => {
          if (!result.success || !result.question) {
            gs.phase = "IDLE";
  gs._monsterAttackLock = false;
            setTimeout(() => endTurn(room_id), 500);
            return;
          }
          const question = result.question;
          const safeQuestion = {
            id: question.id,
            question: question.question,
            A: question.A, B: question.B, C: question.C, D: question.D
          };
          gs.currentQuiz = {
            user_id: next.user_id,
            question: { ...safeQuestion, correct: question.correct }
          };
          nextSocket.emit("game:quiz_prompt", {
            cell_index: 18,
            question: safeQuestion
          });
          if (gs._quizTimer) clearTimeout(gs._quizTimer);
          gs._quizTimer = setTimeout(() => {
            if (gs.phase !== "QUIZ") return;
            next.wrong_quiz_count = (next.wrong_quiz_count || 0) + 1;
            const lockedOut = next.wrong_quiz_count >= 2;
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:quiz_result", {
              user_id: next.user_id,
              correct: false,
              answer: null,
              timed_out: true,
              locked_out: lockedOut
            });
            if (lockedOut) {
              next.index = 0;
              next.wrong_quiz_count = 0;
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_teleported", {
                user_id: next.user_id, name: next.name, dest_index: 0, reason: "Hết giờ 2 lần liên tiếp"
              });
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
                id: next.socket_id, index: 0, user_id: next.user_id, characterName: next.name, skin: next.skin || 1
              });
            } else {
              next.must_answer_next = true;
            }
            gs.currentQuiz = null;
            gs._quizTimer = null;
            gs.phase = "IDLE";
  gs._monsterAttackLock = false;
            setTimeout(() => endTurn(room_id), 800);
          }, 15000);
        })
        .catch(() => {
          gs.phase = "IDLE";
  gs._monsterAttackLock = false;
          setTimeout(() => endTurn(room_id), 500);
        });
    }
  }

  emitTarotState(room_id);
  emitCharSkillState(room_id);

  // Nếu lượt kế thuộc người chơi đang do Bot AI tiếp quản → tự động đi; ngược lại bật bộ đếm AFK 15s
  if (next.is_bot_controlled && gs.phase === "IDLE") {
    scheduleBotTurn(room_id);
  } else if (!next.is_bot_controlled && gs.phase === "IDLE") {
    startTurnAfkTimer(room_id, TURN_AFK_TIMEOUT_MS);
  }
}

  return {
    getCurrentTurnPlayer,
    resetTurnTarotFlags,
    tickProtectedCells,
    tickTaxBoost,
    triggerTaxBoost,
    handleGameOver,
    endTurn,
  };
}
