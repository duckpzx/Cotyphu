// =============================================================================
// src/server/socket/gameplaySkills.socket.js — Tarot, Character Skills, Demo & Roll
// =============================================================================
import db from "../config/db.js";
import securityService from "../services/security.service.js";
import { tarotCooldownFor, parseJsonCol } from "../game/tarotHelpers.js";
import { TOTAL_CELLS, SKILL_CELLS, TURN_AFK_TIMEOUT_MS } from "../game/constants.js";
import {
  getEnemies,
  getTargetEnemy,
  getTargetEnemyCell,
  isSameTeam,
  getRealEnemyIds,
} from "../game/propertyMath.js";

export function registerGameplaySkillEvents(socket, ctx) {
  const { io, gameStates } = ctx;
  const getCurrentTurnPlayer = (...a) => ctx.getCurrentTurnPlayer(...a);
  const getTarotByIdSafe = (...a) => ctx.getTarotByIdSafe(...a);
  const applyTarotEffect = (...a) => ctx.applyTarotEffect(...a);
  const emitTarotState = (...a) => ctx.emitTarotState(...a);
  const emitCharSkillState = (...a) => ctx.emitCharSkillState(...a);
  const emitGameStateSync = (...a) => ctx.emitGameStateSync(...a);
  const clearTurnAfkTimer = (...a) => ctx.clearTurnAfkTimer(...a);
  const startTurnAfkTimer = (...a) => ctx.startTurnAfkTimer(...a);
  const reclaimControlFromAfkBot = (...a) => ctx.reclaimControlFromAfkBot(...a);
  const scheduleBotWalkAndMoveDone = (...a) => ctx.scheduleBotWalkAndMoveDone(...a);
  const applyPendingSteal = (...a) => ctx.applyPendingSteal(...a);
  const applyPendingExtraMove = (...a) => ctx.applyPendingExtraMove(...a);
  const canTriggerPassive = (...a) => ctx.canTriggerPassive(...a);
  const triggerPassiveCooldown = (...a) => ctx.triggerPassiveCooldown(...a);
  const addCharEnergy = (...a) => ctx.addCharEnergy(...a);
  const endTurn = (...a) => ctx.endTurn(...a);

socket.on("game:use_tarot", async ({ room_id, tarot_id, target_user_id = null, target_cell_index = null, my_cell_index = null }) => {
  try {
    const gs = gameStates[room_id];
    if (!gs) return socket.emit("game:tarot_denied", { message: "Không tìm thấy game" });

    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || Number(cur.user_id) !== Number(socket.user_id)) {
      return socket.emit("game:tarot_denied", { message: "Chưa tới lượt của bạn" });
    }

    if (gs.phase !== "IDLE") {
      return socket.emit("game:tarot_denied", { message: "Chỉ được dùng thẻ trước khi tung xúc xắc" });
    }

    if (cur.used_tarot_this_turn) {
      return socket.emit("game:tarot_denied", { message: "Mỗi lượt chỉ dùng được 1 thẻ" });
    }

    const tarotIdNum = Number(tarot_id);
    const runtime = cur.tarot_runtime?.[tarotIdNum];
    if (!runtime) {
      return socket.emit("game:tarot_denied", { message: "Bạn không sở hữu lá này" });
    }

    const now = Date.now();
    // Cooldown tính theo số lần tung xúc xắc — nếu còn > 0 thì chưa được dùng
    if (Number(runtime.cooldown_turns_left ?? 0) > 0) {
      return socket.emit("game:tarot_denied", {
        message: `Thẻ đang hồi chiêu — còn ${runtime.cooldown_turns_left} lần tung xúc xắc`
      });
    }

    const tarotDef = await getTarotByIdSafe(tarotIdNum);
    if (!tarotDef) {
      return socket.emit("game:tarot_denied", { message: "Không tìm thấy dữ liệu thẻ" });
    }

    const ok = await applyTarotEffect(gs, cur, tarotDef, {
      target_user_id,
      target_cell_index,
      my_cell_index
    });

    if (!ok) return;

    cur.used_tarot_this_turn = true;
    runtime.used_this_turn = true;
    runtime.last_used_at = now;
    runtime.last_used_turn = gs.turn_number;
    // Cooldown tính theo số lần tung xúc xắc — đây là cơ chế chính
    let baseCd = Number(tarotDef.cooldown_turns ?? tarotDef.cooldown_seconds ?? 0);
    try {
      const [lvRows] = await db.query("SELECT tarot_levels FROM users WHERE id = ?", [cur.user_id]);
      const lv = parseJsonCol(lvRows[0]?.tarot_levels);
      baseCd = tarotCooldownFor(tarotIdNum, Number(lv[tarotIdNum]) || 1, baseCd);
    } catch (e) { console.warn("tarot level cooldown lookup failed", e.message); }
    runtime.cooldown_turns_left = baseCd;

    io.to(`game_${room_id}`).emit("game:tarot_used", {
      room_id,
      user_id: cur.user_id,
      name: cur.name,
      tarot_id: tarotIdNum,
      tarot_name: tarotDef.name,
      effect_type: tarotDef.effect_type
    });

    emitTarotState(room_id);
    setTimeout(() => emitGameStateSync(room_id), 700);
  } catch (err) {
    console.error("game:use_tarot error:", err);
    socket.emit("game:tarot_denied", { message: "Lỗi server khi dùng thẻ" });
  }
});

  // ── CHARACTER ACTIVE SKILL (game:use_char_skill) ─────────────────
  socket.on("game:use_char_skill", ({ room_id, target_user_id = null, target_cell_index = null, bias = null }) => {
    const rid = Number(room_id) || Number(socket.game_room_id) || Number(socket.current_room_id);
    const gs = gameStates[rid];
    if (!gs) return socket.emit("game:char_skill_denied", { message: "Không tìm thấy game" });

    const cur = getCurrentTurnPlayer(rid);
    if (!cur || Number(cur.user_id) !== Number(socket.user_id)) {
      return socket.emit("game:char_skill_denied", { message: "Chưa tới lượt của bạn" });
    }
    if (gs.phase !== "IDLE") {
      return socket.emit("game:char_skill_denied", { message: "Chỉ được dùng kỹ năng trước khi tung xúc xắc" });
    }
    if (cur.used_skill_this_turn) {
      return socket.emit("game:char_skill_denied", { message: "Mỗi lượt chỉ dùng kỹ năng 1 lần" });
    }
    const skill = cur.skill;
    if (!skill) {
      return socket.emit("game:char_skill_denied", { message: "Nhân vật chưa có kỹ năng" });
    }
    const cost = Number(skill.energy_cost || 100);
    if ((cur.energy || 0) < cost) {
      return socket.emit("game:char_skill_denied", { message: `Chưa đủ năng lượng (${cur.energy || 0}/${cost})` });
    }

    let msg = "";
    const enemyIds = getRealEnemyIds(gs, cur.user_id);

    switch (skill.active_type) {
      case "dice_bias": {
        const chosen = bias === "high" ? "high" : "low";
        cur.dice_bias = chosen;
        msg = `${cur.name} dùng ${skill.active_name}: xúc xắc lượt này sẽ ra ${chosen === "high" ? "Cao (8-12)" : "Thấp (2-6)"}!`;
        break;
      }
      case "weaken_cell_rent": {
        const idx = Number(target_cell_index);
        const cell = gs.cellStates?.[idx];
        if (!cell || Number(cell.owner_user_id) === Number(cur.user_id) || isSameTeam(gs, cur.user_id, cell.owner_user_id)) {
          return socket.emit("game:char_skill_denied", { message: "Hãy chọn tinh cầu của đối thủ!" });
        }
        cell.weaken_turns = 2;
        cell.weaken_percent = skill.active_value || 40;
        msg = `${cur.name} bắn ${skill.active_name} vào ô #${idx + 1}: giảm 40% thuế trong 2 lượt!`;
        break;
      }
      case "rent_shield": {
        cur.rent_shield_turns = 2;
        msg = `${cur.name} kích hoạt ${skill.active_name}: giảm 50% tiền thuê tiếp theo!`;
        break;
      }
      case "push_back_enemy": {
        const tUid = Number(target_user_id) || enemyIds[0];
        const target = gs.players.find(p => Number(p.user_id) === tUid);
        if (!target || Number(target.user_id) === Number(cur.user_id) || isSameTeam(gs, cur.user_id, target.user_id)) {
          return socket.emit("game:char_skill_denied", { message: "Không thể chọn mục tiêu này!" });
        }
        const steps = 2 + Math.floor(Math.random() * 2); // 2 hoặc 3 ô
        const newIdx = ((Number(target.index) || 0) - steps + TOTAL_CELLS) % TOTAL_CELLS;
        target.index = newIdx;
        io.to(`room_${rid}`).to(`game_${rid}`).emit("playerMoved", {
          id: target.socket_id,
          user_id: target.user_id,
          index: newIdx,
          characterName: target.characterName,
          skin: target.skin || 1,
        });
        msg = `${cur.name} dùng ${skill.active_name} đẩy lùi ${target.name} ${steps} ô!`;
        break;
      }
      case "curse_enemy": {
        const tUid = Number(target_user_id) || enemyIds[0];
        const target = gs.players.find(p => Number(p.user_id) === tUid);
        if (!target || Number(target.user_id) === Number(cur.user_id) || isSameTeam(gs, cur.user_id, target.user_id)) {
          return socket.emit("game:char_skill_denied", { message: "Không thể nguyền đồng đội!" });
        }
        target.cursed_turns = 2;
        target.cursed_percent = skill.active_value || 25;
        msg = `${cur.name} yểm ${skill.active_name} lên ${target.name} (+${target.cursed_percent}% tiền thuê & xây nhà)!`;
        break;
      }
      case "soul_mark": {
        const tUid = Number(target_user_id) || enemyIds[0];
        const target = gs.players.find(p => Number(p.user_id) === tUid);
        if (!target || Number(target.user_id) === Number(cur.user_id) || isSameTeam(gs, cur.user_id, target.user_id)) {
          return socket.emit("game:char_skill_denied", { message: "Không thể đánh dấu đồng đội!" });
        }
        target.soul_marked_by = cur.user_id;
        target.soul_mark_turns = 2;
        target.soul_mark_percent = skill.active_value || 25;
        msg = `${cur.name} gắn ${skill.active_name} lên ${target.name} (thu thêm +${target.soul_mark_percent}% khi họ trả thuế)!`;
        break;
      }
      case "poison_trap": {
        const idx = Number(target_cell_index);
        if (isNaN(idx) || idx < 0 || idx >= TOTAL_CELLS || SKILL_CELLS.includes(idx)) {
          return socket.emit("game:char_skill_denied", { message: "Hãy chọn một ô thường trên bàn cờ!" });
        }
        gs.traps = gs.traps || {};
        gs.traps[idx] = { owner_user_id: cur.user_id, turns_left: 3, percent: skill.active_value || 10 };
        msg = `${cur.name} đặt ${skill.active_name} lên ô #${idx + 1}!`;
        break;
      }
      default:
        return socket.emit("game:char_skill_denied", { message: "Kỹ năng không hợp lệ" });
    }

    cur.energy = Math.max(0, (cur.energy || 0) - cost);
    cur.used_skill_this_turn = true;

    io.to(`room_${rid}`).to(`game_${rid}`).emit("game:char_skill_used", {
      room_id: rid,
      user_id: cur.user_id,
      name: cur.name,
      skill_name: skill.active_name,
      active_type: skill.active_type,
      fx_type: skill.fx_type || "fire_ball",
      target_user_id: target_user_id ? Number(target_user_id) : null,
      target_cell_index: target_cell_index !== null && target_cell_index !== undefined ? Number(target_cell_index) : null,
      message: msg,
    });

    emitGameStateSync(rid);
    emitCharSkillState(rid);
  });

  // ── KÍCH HOẠT CHỦ ĐỘNG KỸ NĂNG PHỤ (NỘI TẠI) ────────────────────────
  socket.on("game:use_char_passive", ({ room_id }) => {
    const rid = Number(room_id);
    const gs = gameStates[rid];
    if (!gs || gs.phase !== "IDLE") {
      return socket.emit("game:char_skill_denied", { message: "Chỉ bật được trước khi tung xúc xắc!" });
    }
    const cur = getCurrentTurnPlayer(rid);
    if (!cur || Number(cur.user_id) !== Number(socket.user_id)) {
      return socket.emit("game:char_skill_denied", { message: "Chưa tới lượt của bạn!" });
    }
    const skill = cur.skill;
    if (!skill?.passive_type) {
      return socket.emit("game:char_skill_denied", { message: "Nhân vật không có kỹ năng này!" });
    }
    if ((cur.passive_active_turns || 0) > 0) {
      return socket.emit("game:char_skill_denied", { message: `${skill.passive_name} đang được kích hoạt!` });
    }
    if ((cur.passive_cooldown_left || 0) > 0) {
      return socket.emit("game:char_skill_denied", { message: `Đang hồi chiêu (còn ${cur.passive_cooldown_left} lượt)!` });
    }

    cur.passive_active_turns = 2;
    if (skill.passive_type === "revive_cash_percent") {
      const startingCash = (gs.bet_ecoin || 5000) * 20;
      const threshold = Math.floor(startingCash * (skill.passive_value || 15) / 100);
      if ((cur.cash || 0) < threshold && (cur.cash || 0) >= 0) {
        cur.cash += threshold;
        triggerPassiveCooldown(
          gs, rid, cur, 4,
          `${cur.name} kích hoạt ${skill.passive_name}: hồi +${threshold.toLocaleString()} tiền mặt (Hồi chiêu: 4 lượt)!`
        );
        return;
      }
    }

    io.to(`room_${rid}`).to(`game_${rid}`).emit("game:char_passive_triggered", {
      user_id: cur.user_id,
      name: cur.name,
      passive_name: skill.passive_name,
      message: `${cur.name} đã bật ${skill.passive_name} (hiệu lực 2 lượt)!`,
    });
    emitCharSkillState(rid);
  });

  // ── DEMO / BÁO CÁO: ÉP TUNG XÚC XẮC ĐẾN ĐÚNG Ô CHỈ ĐỊNH (Phím F9) ──
  socket.on("game:demo_roll_to", ({ room_id, target_cell }) => {
    const gs = gameStates[room_id];
    if (!gs) return socket.emit("game:error", { message: "Không tìm thấy game" });
    if (gs.phase !== "IDLE") return socket.emit("game:error", { message: "Đang xử lý, chờ hoàn tất lượt!" });
    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || cur.user_id !== socket.user_id) {
      if (!socket.is_bot) {
        securityService.recordEvent({
          user_id: socket.user_id,
          ip_address: socket.client_ip || "unknown",
          user_agent: socket.user_agent || null,
          event_type: "CHEAT_TURN_SPOOF",
          endpoint: "game:roll",
          payload: { room_id, expected_user: cur?.user_id },
        });
      }
      return socket.emit("game:error", { message: "Chưa tới lượt của bạn!" });
    }

    const targetIdx = Number(target_cell);
    if (!Number.isInteger(targetIdx) || targetIdx < 0 || targetIdx >= TOTAL_CELLS) {
      return socket.emit("game:error", { message: "Số ô không hợp lệ (0 - 36)!" });
    }

    Object.values(cur.tarot_runtime || {}).forEach(rt => {
      if ((rt.cooldown_turns_left ?? 0) > 0) rt.cooldown_turns_left -= 1;
    });
    addCharEnergy(cur, 25);

    gs.phase = "ROLLING";
    const steps = (targetIdx - Number(cur.index || 0) + TOTAL_CELLS) % TOTAL_CELLS || TOTAL_CELLS;
    let dice1 = 6, dice2 = 6;
    if (steps >= 2 && steps <= 12) {
      dice1 = Math.max(1, Math.min(6, Math.floor(steps / 2)));
      dice2 = steps - dice1;
      if (dice2 > 6) { dice1 += dice2 - 6; dice2 = 6; }
    }

    console.log(`🎯 [DEMO] ${cur.name} forced roll -> cell ${targetIdx} (${steps} steps) in room ${room_id}`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:dice_result", {
      room_id, socket_id: socket.id, user_id: socket.user_id, name: cur.name,
      dice: steps, dice1, dice2, extra_turn: false, is_demo: true,
    });

    emitTarotState(room_id);
    emitCharSkillState(room_id);
  });

  socket.on("game:demo_fill_energy", ({ room_id }) => {
    const gs = gameStates[room_id];
    if (!gs) return;
    const p = gs.players.find(pl => Number(pl.user_id) === Number(socket.user_id));
    if (!p) return;
    p.energy = Number(p.skill?.energy_cost || 100);
    p.used_skill_this_turn = false;
    p.passive_cooldown_left = 0;
    emitCharSkillState(room_id);
  });

  // ── NHẬN LẠI QUYỀN ĐIỀU KHIỂN KHI BỊ BOT TIẾP QUẢN DO AFK ────────
  socket.on("game:take_control", ({ room_id } = {}) => {
    const rid = Number(room_id || socket.game_room_id || socket.current_game_id);
    if (!rid) return;
    const reclaimed = reclaimControlFromAfkBot(rid, socket);
    if (reclaimed) {
      const gs = gameStates[rid];
      const cur = getCurrentTurnPlayer(rid);
      if (gs && gs.phase === "IDLE" && cur && Number(cur.user_id) === Number(socket.user_id)) {
        startTurnAfkTimer(rid, TURN_AFK_TIMEOUT_MS);
      }
    }
  });

  // ── GAME ROLL ────────────────────────────────────────────────────
  socket.on("game:roll", ({ room_id }) => {
    const gs = gameStates[room_id];
    if (!gs) return socket.emit("game:error", { message: "Không tìm thấy game" });
    // Nếu người chơi thật đang bị Bot tiếp quản do AFK bấm tung xúc xắc -> trả lại quyền điều khiển ngay
    if (!socket.is_bot) reclaimControlFromAfkBot(room_id, socket);
    if (gs.phase !== "IDLE") return socket.emit("game:error", { message: "Đang xử lý, chờ tí" });
    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || cur.user_id !== socket.user_id) {
      if (!socket.is_bot) {
        securityService.recordEvent({
          user_id: socket.user_id,
          ip_address: socket.client_ip || "unknown",
          user_agent: socket.user_agent || null,
          event_type: "CHEAT_TURN_SPOOF",
          endpoint: "game:roll",
          payload: { room_id, expected_user: cur?.user_id },
        });
      }
      return socket.emit("game:error", { message: "Chưa tới lượt của bạn!" });
    }
    // Hủy bộ đếm AFK ngay khi đã tung xúc xắc
    clearTurnAfkTimer(gs);

    // ── Giảm cooldown_turns_left của tất cả thẻ khi người chơi tung xúc xắc ──
    Object.values(cur.tarot_runtime || {}).forEach(rt => {
      if ((rt.cooldown_turns_left ?? 0) > 0) {
        rt.cooldown_turns_left -= 1;
      }
    });

    // ── Tích năng lượng kỹ năng nhân vật (+25 mỗi lần tung) ──
    addCharEnergy(cur, 25);

    gs.phase = "ROLLING";
    let dice1 = Math.floor(Math.random() * 6) + 1;
    let dice2 = Math.floor(Math.random() * 6) + 1;
    if (cur.dice_bias === "low") {
      dice1 = Math.floor(Math.random() * 3) + 1; // 1-3
      dice2 = Math.floor(Math.random() * 3) + 1; // 1-3
      cur.dice_bias = null;
    } else if (cur.dice_bias === "high") {
      dice1 = Math.floor(Math.random() * 3) + 4; // 4-6
      dice2 = Math.floor(Math.random() * 3) + 4; // 4-6
      cur.dice_bias = null;
    }
    const dice = dice1 + dice2;
    const isLuckyDouble = (dice1 === 1 && dice2 === 1) || (dice1 === 6 && dice2 === 6);
    if (isLuckyDouble) {
      cur.extra_roll_queued = true;
    }
    console.log(`🎲 ${cur.name} rolled ${dice1} + ${dice2} = ${dice}${isLuckyDouble ? " (LUCKY DOUBLE -> EXTRA TURN)" : ""} in room ${room_id}`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:dice_result", {
      room_id, socket_id: socket.id, user_id: socket.user_id, name: cur.name, dice, dice1, dice2,
      extra_turn: isLuckyDouble,
    });

    // Emit tarot state mới sau khi cooldown đã giảm
    emitTarotState(room_id);
    emitCharSkillState(room_id);

    const destIdx = (Number(cur.index || 0) + dice) % TOTAL_CELLS;
    gs._pendingMoveTarget = destIdx;
    if (cur.is_bot_controlled || socket.is_bot) {
      scheduleBotWalkAndMoveDone(room_id, cur, destIdx, dice);
    }
  });

  // ── GAME MOVE DONE ───────────────────────────────────────────────
}
