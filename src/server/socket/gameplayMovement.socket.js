import { teacherQuestion, applyRentBuff } from "../game/labBuffs.js";
// =============================================================================
// src/server/socket/gameplayMovement.socket.js — Cell Landing Engine (game:move_done)
// =============================================================================
import questionsService from "../services/questions.service.js";
import { reachedRollLimit } from "../../shared/roomRules.js";
import { consumeStrategyTarot, emitStrategyEffect } from "../game/strategyTarotEffects.js";
import { SOLO_DUEL } from "../../shared/soloDuelRules.js";
import { MAX_CELL_LEVEL, DEBT_DECISION_TIMEOUT_MS } from "../game/constants.js";
import { boardLayout, drawChestEffect } from "../../shared/boardLayout.js";
import {
  getOwnedCells,
  getPropertyActionCost,
  getAdjacentChainInfo,
  computeCellRent,
  capSoloRent,
  getBuyoutCost,
  isSameTeam,
} from "../game/propertyMath.js";

export function registerGameplayMovementEvents(socket, ctx) {
  const { io, gameStates } = ctx;
  const getCurrentTurnPlayer = (...a) => ctx.getCurrentTurnPlayer(...a);
  const emitGameStateSync = (...a) => ctx.emitGameStateSync(...a);
  const emitTarotState = (...a) => ctx.emitTarotState(...a);
  const emitCharSkillState = (...a) => ctx.emitCharSkillState(...a);
  const addCharEnergy = (...a) => ctx.addCharEnergy(...a);
  const canTriggerPassive = (...a) => ctx.canTriggerPassive(...a);
  const triggerPassiveCooldown = (...a) => ctx.triggerPassiveCooldown(...a);
  const checkZombieRevive = (...a) => ctx.checkZombieRevive(...a);
  const triggerTaxBoost = (...a) => ctx.triggerTaxBoost(...a);
  const applyPendingExtraMove = (...a) => ctx.applyPendingExtraMove(...a);
  const scheduleBotTurn = (...a) => ctx.scheduleBotTurn(...a);
  const scheduleBotWalkAndMoveDone = (...a) => ctx.scheduleBotWalkAndMoveDone(...a);
  const scheduleBotPropertyDecision = (...a) => ctx.scheduleBotPropertyDecision(...a);
  const scheduleBotQuizDecision = (...a) => ctx.scheduleBotQuizDecision(...a);
  const scheduleBotDebtDecision = (...a) => ctx.scheduleBotDebtDecision(...a);
  const clearRollWatchdog = (...a) => ctx.clearRollWatchdog(...a);
  const armRollWatchdog = (...a) => ctx.armRollWatchdog(...a);
  const armDebtTimeout = (...a) => ctx.armDebtTimeout(...a);
  const endTurn = (...a) => ctx.endTurn(...a);

  socket.on("game:move_done", ({ room_id, cell_index, turn_number = null }) => {
    const gs = gameStates[room_id];
    if (!gs) {
      console.warn("❌ game:move_done nhưng không thấy gameState:", room_id);
      return;
    }

    const cur = getCurrentTurnPlayer(room_id);
    if (!cur) {
      console.warn("❌ game:move_done nhưng không có current turn player:", room_id);
      return;
    }

    if (cur.user_id !== socket.user_id) {
      console.warn("❌ game:move_done sai người chơi:", {
        room_id,
        from_user: socket.user_id,
        current_user: cur.user_id
      });
      return;
    }

    // Chống gói tin đến trễ / trùng lặp (Idempotency)
    if (turn_number != null && Number(turn_number) !== Number(gs.turn_number)) {
      console.warn("⚠ Bỏ qua game:move_done trễ lượt:", { got: turn_number, current: gs.turn_number });
      return;
    }
    if (gs.phase !== "ROLLING" && gs.phase !== "MOVING") {
      console.warn("⚠ Bỏ qua game:move_done trùng lặp khi phase =", gs.phase);
      return;
    }
    if (gs.fateMove && Number(cell_index) !== gs.fateMove.cell_index) return;
    const board = boardLayout(gs.map_config?.board_path);
    const idx = Number(cell_index);
    if (cell_index == null || !Number.isInteger(idx) || idx < 0 || idx >= board.size
      || (gs._pendingMoveTarget != null && idx !== gs._pendingMoveTarget)) return;
    gs.fateMove = null;

    clearRollWatchdog(gs);
    gs.phase = "RESOLVING";
    const prevIdx = typeof cur.index === "number" ? cur.index : 0;
    const didPassStart = prevIdx >= idx || cur._passedStartBeforeExtraMove === true;
    cur._passedStartBeforeExtraMove = false;

    // ── NHANH CHÂN: pending_extra_move ────────────────────────────────────
    // Chỉ áp dụng khi đây là lần move_done đầu tiên (chưa tiêu pending)
    if (cur.pending_extra_move?.active) {
      const currentIdx = Number(cell_index);
      const extraSteps = applyPendingExtraMove(gs, cur, currentIdx, null);
      if (extraSteps && extraSteps > 0) {
        // Tính ô đích sau khi đi thêm
        const destIdx = (currentIdx + extraSteps) % board.size;
        cur._passedStartBeforeExtraMove = didPassStart;
        cur.index = currentIdx; // giữ vị trí hiện tại, client sẽ cập nhật sau khi đi xong

        io.to(`room_${room_id}`).to(`game_${room_id}`).emit('game:skill_event', {
          type:    'move_forward_range',
          user_id: cur.user_id,
          name:    cur.name,
          steps:   extraSteps,
          dest_index: destIdx
        });
        // Chờ client gửi game:move_done lần 2 sau khi đi xong (bảo vệ bằng Roll Watchdog)
        gs.phase = "MOVING";
        armRollWatchdog(room_id, gs.turn_number, cur.user_id, destIdx);
        if (cur.is_bot_controlled || socket.is_bot) {
          scheduleBotWalkAndMoveDone(room_id, cur, destIdx, extraSteps);
        }
        return;
      }
    }

    // Nếu người chơi bị cấm tung lượt kế, áp dụng ngay
    if (cur.no_roll_next) {
      cur.no_roll_next = false;
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:error", { message: "Bạn bị trượt lượt do trả lời sai trước đó." });
      setTimeout(() => endTurn(room_id), 600);
      return;
    }

    const cell = gs.cellStates[idx];

    console.log("📍 move_done:", {
      room_id,
      idx,
      phase: gs.phase,
      currentPlayer: cur.name,
      hasCellOwner: !!cell,
      isSkill: board.special.has(idx)
    });

    // Tính toán đi qua START
    cur.index = idx;

    if (didPassStart) {
      cur.laps = (cur.laps || 0) + 1;
      const baseBonus = Math.floor(gs.bet_ecoin * (gs.solo_duel ? SOLO_DUEL.startBonusFactor : 4));
      let bonus = baseBonus;
      if (cur.skill?.passive_type === "start_bonus_percent") {
        bonus = Math.floor(bonus * (1 + (cur.skill.passive_value || 15) / 100));
      }
      if (bonus > baseBonus) ctx.emitPassiveEffect(room_id, cur, { amount: bonus - baseBonus, target_cell_index: 0 });
      if (consumeStrategyTarot(cur, "tarot_start_ticket")) {
        const ticketBonus = Math.min(Number(gs.bet_ecoin), Math.floor(baseBonus * 0.25));
        bonus += ticketBonus;
        emitStrategyEffect(io, gs, cur, "tarot_start_ticket", { cell_index: board.start, amount: ticketBonus });
      }
      cur.cash = (cur.cash || 0) + bonus;

      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:start_bonus", {
        user_id: cur.user_id,
        name: cur.name,
        bonus,
        passed: prevIdx !== idx
      });

      if (idx === 0) {
        setTimeout(() => endTurn(room_id), 900);
        return;
      }
    }

    // ── Nội tại Reaper_Man: đứng cùng ô với đối thủ ────────────────────
    if (!cur.touch_tax_used) {
      const sameCellOthers = gs.players.filter(p => p.user_id !== cur.user_id && Number(p.index) === idx && !isSameTeam(gs, cur.user_id, p.user_id));
      for (const other of sameCellOthers) {
        if (cur.skill?.passive_type === "touch_tax_percent" && (other.cash || 0) > 0) {
          const amt = Math.floor(other.cash * (cur.skill.passive_value || 3) / 100);
          if (amt > 0) {
            other.cash -= amt;
            cur.cash += amt;
            cur.touch_tax_used = true;
            ctx.emitPassiveEffect(room_id, cur, {
              target_user_id: other.user_id, amount: amt,
              message: `${cur.name} thu ${amt.toLocaleString()} từ ${other.name} (${cur.skill.passive_name})`,
            });
            emitGameStateSync(room_id);
            break;
          }
        } else if (other.skill?.passive_type === "touch_tax_percent" && (cur.cash || 0) > 0) {
          const amt = Math.floor(cur.cash * (other.skill.passive_value || 3) / 100);
          if (amt > 0) {
            cur.cash -= amt;
            other.cash += amt;
            cur.touch_tax_used = true;
            ctx.emitPassiveEffect(room_id, other, {
              target_user_id: cur.user_id, amount: amt,
              message: `${other.name} thu ${amt.toLocaleString()} từ ${cur.name} (${other.skill.passive_name})`,
            });
            emitGameStateSync(room_id);
            break;
          }
        }
      }
    }

    // ── Bẫy Độc (Zombie_Villager) trên ô idx ────────────────────────────
    const trap = gs.traps?.[idx];
    if (trap && Number(trap.owner_user_id) !== Number(cur.user_id) && !isSameTeam(gs, cur.user_id, trap.owner_user_id)) {
      delete gs.traps[idx];
      if (consumeStrategyTarot(cur, "tarot_safety_ward")) {
        emitStrategyEffect(io, gs, cur, "tarot_safety_ward", { cell_index: idx, message: "Chặn Bẫy Độc" });
        emitGameStateSync(room_id);
      } else if (!ctx.consumeEscortShield(room_id, cur, "Bẫy Độc")) {
        const trapLoss = Math.floor((cur.cash || 0) * (trap.percent || 10) / 100);
        if (trapLoss > 0) {
          cur.cash = Math.max(0, (cur.cash || 0) - trapLoss);
          const trapOwner = gs.players.find(p => Number(p.user_id) === Number(trap.owner_user_id));
          if (trapOwner) trapOwner.cash = (trapOwner.cash || 0) + Math.floor(trapLoss * 0.5);
        }
        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_skill_fx", {
          type: "poison_trap_hit", cell_index: idx, target_user_id: cur.user_id,
          owner_user_id: trap.owner_user_id, loss: trapLoss,
          message: `${cur.name} dẫm phải Bẫy Độc, mất ${trapLoss.toLocaleString()}!`,
        });
        checkZombieRevive(gs, room_id, cur);
        emitGameStateSync(room_id);
        emitCharSkillState(room_id);
      }
    }

    // START / skill
    if (board.special.has(idx)) {
      if (idx === board.chest) {
        const picked = { type: drawChestEffect(gs.map_config?.chest_weights) };

        // Move steps
        if (picked.type === "move_plus_1" || picked.type === "move_plus_2" || picked.type === "move_plus_3") {
          let steps = 1;
          if (picked.type === "move_plus_2") steps = 2;
          if (picked.type === "move_plus_3") steps = 3;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: picked.type,
            user_id: cur.user_id,
            name: cur.name,
            step: steps
          });
          // không end turn, chờ client gửi move_done tiếp
          const nextDest = (Number(cur.index || 0) + steps) % board.size;
          gs.phase = "MOVING";
          armRollWatchdog(room_id, gs.turn_number, cur.user_id, nextDest);
          if (cur.is_bot_controlled || socket.is_bot) {
            setTimeout(() => scheduleBotWalkAndMoveDone(room_id, cur, nextDest, steps), 2300);
          }
          return;
        }

        // Extra roll
        if (picked.type === "extra_roll") {
          if (reachedRollLimit(gs)) {
            setTimeout(() => endTurn(room_id), 2300);
            return;
          }
          gs.phase = "IDLE";
          gs._monsterAttackLock = false;
          cur.has_extra_roll = true;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "extra_roll",
            user_id: cur.user_id,
            name: cur.name,
            roll_timeout_ms: gs.solo_duel ? SOLO_DUEL.rollMs : undefined,
          });
          // giữ nguyên lượt hiện tại (đợi thẻ cơ hội mở xong)
          if (cur.is_bot_controlled || socket.is_bot) {
            setTimeout(() => {
              if (gameStates[room_id] === gs && !gs._settling) scheduleBotTurn(room_id);
            }, 2300);
          } else if (gs.solo_duel || gs.roll_limit) {
            ctx.startTurnAfkTimer(room_id, gs.solo_duel ? SOLO_DUEL.rollMs : undefined);
          }
          return;
        }

        // Free rent
        if (picked.type === "free_rent") {
          cur.free_rent_turns = (cur.free_rent_turns || 0) + 1;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "free_rent",
            user_id: cur.user_id,
            name: cur.name
          });
          setTimeout(() => endTurn(room_id), 2600);
          return;
        }

        // Bonus money
        if (picked.type === "bonus_money") {
          const bonus = Math.floor(gs.bet_ecoin * 2);
          cur.cash = (cur.cash || 0) + bonus;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "bonus_money",
            user_id: cur.user_id,
            name: cur.name,
            amount: bonus
          });
          setTimeout(() => endTurn(room_id), 2700);
          return;
        }

        // Buff random cell — Thăng cấp miễn phí (+1 Lv nếu < 3) hoặc tăng giá trị 20%
        if (picked.type === "buff_random_cell") {
          const ownedCells = Object.entries(gs.cellStates)
            .filter(([_, c]) => c.owner_user_id === cur.user_id);
          if (ownedCells.length > 0) {
            // Ưu tiên chọn ô chưa tối đa cấp (< 3) nếu có
            const upgradable = ownedCells.filter(([_, c]) => Number(c.level || 1) < MAX_CELL_LEVEL);
            const pool = upgradable.length > 0 ? upgradable : ownedCells;
            const [buffIdx, buffCell] = pool[Math.floor(Math.random() * pool.length)];
            const oldLevel = Number(buffCell.level || 1);
            let newLevel = oldLevel;
            if (oldLevel < MAX_CELL_LEVEL) {
              newLevel = oldLevel + 1;
              buffCell.level = newLevel;
              const addedVal = Math.floor((gs.build_cost || 0) * 0.8);
              buffCell.total_invested = Number(buffCell.total_invested || buffCell.build_cost || gs.build_cost) + addedVal;
              buffCell.build_cost = buffCell.total_invested;
            } else {
              buffCell.value_bonus_mult = +((buffCell.value_bonus_mult || 1) * 1.2).toFixed(2);
              buffCell.total_invested = Math.floor(Number(buffCell.total_invested || buffCell.build_cost || gs.build_cost) * 1.2);
              buffCell.build_cost = buffCell.total_invested;
            }
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
              type: "buff_random_cell",
              user_id: cur.user_id,
              name: cur.name,
              cell_index: Number(buffIdx),
              old_level: oldLevel,
              new_level: newLevel,
              total_invested: buffCell.total_invested,
              new_cost: buffCell.build_cost,
              value_bonus_mult: buffCell.value_bonus_mult || 1,
            });
          }
          setTimeout(() => endTurn(room_id), 2700);
          return;
        }

        // Teleport safe cell — dùng board.size thay vì gs.boardPath
        if (picked.type === "teleport_safe_cell") {
          const safeCells = [];
          for (let i = 0; i < board.size; i++) {
            if (!board.special.has(i) && !gs.cellStates[i]) safeCells.push(i);
          }
          if (safeCells.length > 0) {
            const destIndex = safeCells[Math.floor(Math.random() * safeCells.length)];
            cur.index = destIndex;
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
              type: "teleport_safe_cell",
              user_id: cur.user_id,
              name: cur.name,
              dest_index: destIndex
            });
            setTimeout(() => {
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
                id: cur.socket_id,
                user_id: cur.user_id,
                index: destIndex,
                characterName: cur.name,
                skin: cur.skin || 1
              });
            }, 2200);
          }
          setTimeout(() => endTurn(room_id), 2900);
          return;
        }

        // Đi bộ đến ô Thầy giáo
        if (picked.type === "go_to_teacher") {
          const targetIndex = board.teacher;
          const steps = (targetIndex - cur.index + board.size) % board.size || board.size;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "walk_to_cell",
            user_id: cur.user_id,
            name: cur.name,
            steps,
            dest_index: targetIndex
          });
          // không end turn, chờ client gửi move_done sau khi đi xong
          gs.phase = "MOVING";
          armRollWatchdog(room_id, gs.turn_number, cur.user_id, targetIndex, steps);
          if (cur.is_bot_controlled || socket.is_bot) {
            setTimeout(() => scheduleBotWalkAndMoveDone(room_id, cur, targetIndex, steps, { animateFromSkillEvent: true }), 2300);
          }
          return;
        }

        // Đi bộ đến ô Quái vật
        if (picked.type === "go_to_monster") {
          const targetIndex = board.monster;
          const steps = (targetIndex - cur.index + board.size) % board.size || board.size;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "walk_to_cell",
            user_id: cur.user_id,
            name: cur.name,
            steps,
            dest_index: targetIndex
          });
          // không end turn, chờ client gửi move_done sau khi đi xong
          gs.phase = "MOVING";
          armRollWatchdog(room_id, gs.turn_number, cur.user_id, targetIndex, steps);
          if (cur.is_bot_controlled || socket.is_bot) {
            setTimeout(() => scheduleBotWalkAndMoveDone(room_id, cur, targetIndex, steps, { animateFromSkillEvent: true }), 2300);
          }
          return;
        }

        // Downgrade enemy cell — Giáng 1 cấp nếu Lv > 1, hoặc giảm 20% giá trị nếu Lv 1
        if (picked.type === "downgrade_enemy_cell") {
          const enemies = gs.players.filter(p =>
            p.user_id !== cur.user_id && !isSameTeam(gs, cur.user_id, p.user_id)
          );
          if (enemies.length > 0) {
            const targetEnemy = enemies[Math.floor(Math.random() * enemies.length)];
            const enemyCells = Object.entries(gs.cellStates).filter(([_, c]) => c.owner_user_id === targetEnemy.user_id);
            if (enemyCells.length > 0) {
              const sorted = [...enemyCells].sort((a, b) => Number(b[1].level || 1) - Number(a[1].level || 1));
              const [cellIdx, cellData] = sorted[0];
              const oldLevel = Number(cellData.level || 1);
              let newLevel = oldLevel;
              if (oldLevel > 1) {
                newLevel = oldLevel - 1;
                cellData.level = newLevel;
                const dropVal = Math.floor((gs.build_cost || 0) * 0.8);
                cellData.total_invested = Math.max(
                  Math.floor((gs.build_cost || 0) * 0.8),
                  Number(cellData.total_invested || cellData.build_cost || gs.build_cost) - dropVal
                );
                cellData.build_cost = cellData.total_invested;
              } else {
                cellData.value_bonus_mult = +((cellData.value_bonus_mult || 1) * 0.8).toFixed(2);
                cellData.total_invested = Math.floor(Number(cellData.total_invested || cellData.build_cost || gs.build_cost) * 0.8);
                cellData.build_cost = cellData.total_invested;
              }
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
                type: "downgrade_enemy_cell",
                user_id: cur.user_id,
                name: cur.name,
                target_user_id: targetEnemy.user_id,
                target_name: targetEnemy.name,
                cell_index: Number(cellIdx),
                old_level: oldLevel,
                new_level: newLevel,
                total_invested: cellData.total_invested,
                new_cost: cellData.build_cost,
                value_bonus_mult: cellData.value_bonus_mult || 1,
              });
            }
          }
          setTimeout(() => endTurn(room_id), 2700);
          return;
        }

        // Send enemy back
        if (picked.type === "send_enemy_back") {
          const enemies = gs.players.filter(p =>
            p.user_id !== cur.user_id && !isSameTeam(gs, cur.user_id, p.user_id)
          );
          if (enemies.length > 0) {
            const targetEnemy = enemies[Math.floor(Math.random() * enemies.length)];
            const oldIdx = targetEnemy.index;
            const steps = ctx.reduceForcedRetreat(gs, room_id, targetEnemy, 2);
            if (!steps) {
              setTimeout(() => endTurn(room_id), 1200);
              return;
            }
            const newIdx = (oldIdx - steps + board.size) % board.size;
            targetEnemy.index = newIdx;

            // Kiểm tra đi qua START (lùi qua ô 0)
            const didPassStart = oldIdx < steps;
            if (didPassStart) {
              const bonus = Math.floor(gs.bet_ecoin * (gs.solo_duel ? SOLO_DUEL.startBonusFactor : 4));
              targetEnemy.cash = (targetEnemy.cash || 0) + bonus;
              setTimeout(() => {
                io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:start_bonus", {
                  user_id: targetEnemy.user_id,
                  name: targetEnemy.name,
                  bonus,
                  passed: true
                });
              }, 2350);
            }

            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
              type: "send_enemy_back",
              user_id: cur.user_id,
              name: cur.name,
              target_user_id: targetEnemy.user_id,
              target_name: targetEnemy.name,
              steps,
            });

            setTimeout(() => {
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
                id: targetEnemy.socket_id,
                user_id: targetEnemy.user_id,
                index: newIdx,
                characterName: targetEnemy.characterName,
                skin: targetEnemy.skin || 1,
                direction: "backward",
                steps,
              });
            }, 2200);
          }
          setTimeout(() => endTurn(room_id), 3100);
          return;
        }
      }

      // Ô Thầy giáo: câu hỏi
      if (idx === board.teacher) {
      gs.phase = "QUIZ";

      questionsService.getRandomQuestion()
        .then((result) => {
          if (!result.success || !result.question) {
            socket.emit("game:error", {
              message: result.message || "Không lấy được câu hỏi từ hệ thống"
            });
            gs.phase = reachedRollLimit(gs) ? "RESOLVING" : "IDLE";
  gs._monsterAttackLock = false;
            setTimeout(() => endTurn(room_id), 500);
            return;
          }

          const question = result.question;

          const safeQuestion = teacherQuestion(cur, question);

          // Lưu câu hỏi vào game state để quiz_answer có thể kiểm tra
          gs.currentQuiz = {
            user_id: cur.user_id,
            question: { ...safeQuestion, correct: question.correct }
          };

          socket.emit("game:quiz_prompt", {
            cell_index: idx,
            question: safeQuestion
          });

          if (gs._quizTimer) clearTimeout(gs._quizTimer);

          gs._quizTimer = setTimeout(() => {
            if (gs.phase !== "QUIZ") return; // đã được xử lý rồi
            const wrongCount = (cur.wrong_quiz_count || 0) + 1;
            const lockedOut = wrongCount >= 2;

            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:quiz_result", {
              user_id: cur.user_id,
              name: cur.name,
              correct: false,
              answer: null,
              timed_out: true,
              wrong_count: wrongCount,
              locked_out: lockedOut,
              no_start_bonus: lockedOut,
            });

            if (lockedOut) {
              cur.index = 0;
              cur.wrong_quiz_count = 0;
              cur.must_answer_next = false;
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_teleported", {
                user_id: cur.user_id,
                name: cur.name,
                dest_index: 0,
                no_start_bonus: true,
                reason: "Hết giờ trả lời 2 lần liên tiếp — không được nhận tiền hỗ trợ"
              });
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
                id: cur.socket_id,
                index: 0,
                characterName: cur.name,
                skin: cur.skin || 1
              });
            } else {
              cur.wrong_quiz_count = wrongCount;
              cur.must_answer_next = true;
            }

            gs.currentQuiz = null;
            gs._quizTimer = null;
            gs.phase = reachedRollLimit(gs) ? "RESOLVING" : "IDLE";
  gs._monsterAttackLock = false;
            setTimeout(() => endTurn(room_id), 800);
          }, 15000);
        })
        .catch((err) => {
          console.error("Lỗi lấy câu hỏi từ DB:", err);
          socket.emit("game:error", {
            message: "Lỗi server khi lấy câu hỏi"
          });
          gs.phase = reachedRollLimit(gs) ? "RESOLVING" : "IDLE";
  gs._monsterAttackLock = false;
          setTimeout(() => endTurn(room_id), 500);
        });

      return;
    }

    // Ô Quái vật: phá tối đa 1–3 ô ngẫu nhiên
    if (idx === board.monster) {
      if (gs._monsterAttackLock) return;
      gs._monsterAttackLock = true;

      // Random 1-3 ô bất kỳ (kể cả ô trống), bỏ qua ô skill
      const candidateIndexes = [];
      for (let i = 0; i < board.size; i++) {
        if (!board.special.has(i)) candidateIndexes.push(i);
      }

      if (candidateIndexes.length === 0) {
        gs._monsterAttackLock = false;
        setTimeout(() => endTurn(room_id), 800);
        return;
      }

      const destroyCount = Math.min(
        candidateIndexes.length,
        Math.floor(Math.random() * 3) + 1 // Random 1, 2 hoặc tối đa 3 ô
      );

      const shuffled = [...new Set(candidateIndexes)].sort(() => Math.random() - 0.5);
      const targetIndexes = shuffled.slice(0, destroyCount);
      console.log(`👹 [Cell ${idx}] room=${room_id} destroyCount=${destroyCount} targets=`, targetIndexes);

      const targetDetails = targetIndexes.flatMap(cellIndex => {
        const existing = gs.cellStates[cellIndex];
        const owner = existing && gs.players.find(p => Number(p.user_id) === Number(existing.owner_user_id));
        if (consumeStrategyTarot(owner, "tarot_safety_ward")) {
          emitStrategyEffect(io, gs, owner, "tarot_safety_ward", { cell_index: cellIndex, message: "Chặn đòn Quái Vật" });
          return [];
        }
        if (!existing) {
          return { cell_index: cellIndex, had_planet: false, downgraded: false, new_level: 0 };
        }
        const lv = Number(existing.level || 1);
        if (lv >= 2) {
          const newLv = lv - 1;
          existing.level = newLv;
          const dropVal = Math.floor((gs.build_cost || 0) * 0.8);
          existing.total_invested = Math.max(
            Number(gs.build_cost || 0),
            Number(existing.total_invested || existing.build_cost || gs.build_cost) - dropVal
          );
          existing.build_cost = existing.total_invested;
          return {
            cell_index: cellIndex,
            had_planet: true,
            downgraded: true,
            new_level: newLv,
            planet_color: existing.planet_color,
            owner_user_id: existing.owner_user_id,
            total_invested: existing.total_invested,
          };
        }
        delete gs.cellStates[cellIndex];
        return { cell_index: cellIndex, had_planet: true, downgraded: false, new_level: 0 };
      });

      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:monster_target", {
        cell_indexes: targetDetails.map(detail => detail.cell_index),
        target_details: targetDetails
      });

      const effectDuration = 800 + targetDetails.length * 600 + 500;
      setTimeout(() => {
        targetDetails.forEach(detail => {
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_destroyed", {
            cell_index: detail.cell_index,
            had_planet: detail.had_planet,
            downgraded: !!detail.downgraded,
            new_level: detail.new_level || 0,
            planet_color: detail.planet_color || null,
            owner_user_id: detail.owner_user_id || null,
            total_invested: detail.total_invested || 0,
          });
        });
        setTimeout(() => endTurn(room_id), 700);
      }, effectDuration);

      return;
    }
    }

    // Ô trống => hỏi đặt Tinh cầu (Cấp 1 luôn mở; Cấp 2 mở khi qua vòng 1 HOẶC sở hữu >= 2 ô)
    if (!cell) {
      const lv1Cost = getPropertyActionCost(gs, cur, 1);
      const lv2Cost = lv1Cost + getPropertyActionCost(gs, cur, 2);
      const previewRent1 = computeCellRent(gs, idx, { level: 1, owner_user_id: cur.user_id }, 1, cur.user_id);
      const previewRent2 = computeCellRent(gs, idx, { level: 2, owner_user_id: cur.user_id }, 2, cur.user_id);
      const ownedCells = Object.values(gs.cellStates || {}).filter(
        c => Number(c.owner_user_id) === Number(cur.user_id)
      ).length;
      const lv2Unlocked = (cur.laps || 0) >= 1 || ownedCells >= 2;

      const buildPromptPayload = {
        mode: "build",
        cell_index: idx,
        build_cost: lv1Cost,
        lv1_cost: lv1Cost,
        lv2_cost: lv2Cost,
        lv1_rent: previewRent1.rent,
        lv2_rent: previewRent2.rent,
        lv2_unlocked: lv2Unlocked,
        lv2_unlock_reason: "Qua vòng 1 hoặc sở hữu 2 ô",
        laps: cur.laps || 0,
        owned_cells: ownedCells,
        player_cash: cur.cash || 0,
        planet_color: cur.planet_color,
        current_level: 0,
        target_level: 1,
        current_rent: 0,
        next_rent: previewRent1.rent,
        chain_len: previewRent1.chainLen,
        combo_bonus: previewRent1.comboBonusPercent,
        can_afford: (cur.cash || 0) >= lv1Cost,
        can_afford_lv2: lv2Unlocked && (cur.cash || 0) >= lv2Cost,
        time_limit: gs.solo_duel ? SOLO_DUEL.propertyMs / 1000 : 15,
        ...(gs.solo_duel ? { deadline_at: Date.now() + SOLO_DUEL.propertyMs } : {}),
      };
      gs._pendingPrompt = { type: "build", user_id: cur.user_id, data: buildPromptPayload };
      socket.emit("game:build_prompt", buildPromptPayload);

      if (gs._buildTimer) {
        clearTimeout(gs._buildTimer);
        gs._buildTimer = null;
      }

      gs._buildTimer = setTimeout(() => {
        if (gs.phase === "RESOLVING") endTurn(room_id);
      }, gs.solo_duel ? SOLO_DUEL.propertyMs : 15500);

      return;
    }

    // Ô của mình => nếu đang Lv.1 thì hỏi NÂNG CẤP lên Lv.2 (tối đa)
    if (cell.owner_user_id === socket.user_id) {
      const curLevel = Number(cell.level || 1);
      if (curLevel < MAX_CELL_LEVEL) {
        const nextLevel = curLevel + 1;
        const upgradeCost = getPropertyActionCost(gs, cur, nextLevel);
        const curRentInfo = computeCellRent(gs, idx, cell, curLevel, cur.user_id);
        const nextRentInfo = computeCellRent(gs, idx, cell, nextLevel, cur.user_id);

        const upgradePromptPayload = {
          mode: "upgrade",
          cell_index: idx,
          build_cost: upgradeCost,
          lv1_cost: Number(cell.build_cost || getPropertyActionCost(gs, cur, 1)),
          lv2_cost: upgradeCost,
          lv1_rent: curRentInfo.rent,
          lv2_rent: nextRentInfo.rent,
          lv2_unlocked: true,
          player_cash: cur.cash || 0,
          planet_color: cur.planet_color,
          current_level: curLevel,
          target_level: nextLevel,
          current_rent: curRentInfo.rent,
          next_rent: nextRentInfo.rent,
          chain_len: nextRentInfo.chainLen,
          combo_bonus: nextRentInfo.comboBonusPercent,
          can_afford: (cur.cash || 0) >= upgradeCost,
          time_limit: gs.solo_duel ? SOLO_DUEL.propertyMs / 1000 : 15,
          ...(gs.solo_duel ? { deadline_at: Date.now() + SOLO_DUEL.propertyMs } : {}),
        };
        gs._pendingPrompt = { type: "build", user_id: cur.user_id, data: upgradePromptPayload };
        socket.emit("game:build_prompt", upgradePromptPayload);

        if (gs._buildTimer) {
          clearTimeout(gs._buildTimer);
          gs._buildTimer = null;
        }
        gs._buildTimer = setTimeout(() => {
          if (gs.phase === "RESOLVING") endTurn(room_id);
        }, gs.solo_duel ? SOLO_DUEL.propertyMs : 15500);
        return;
      }

      // Đã đạt cấp tối đa (Lv.2 Có Cánh)
      setTimeout(() => endTurn(room_id), 450);
      return;
    }

    // Ô của đồng đội (team_2v2) => miễn thuê
    if (isSameTeam(gs, socket.user_id, cell.owner_user_id)) {
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:teammate_cell", {
        user_id:        socket.user_id,
        name:           cur.name,
        owner_user_id:  cell.owner_user_id,
        owner_name:     gs.players.find(p => Number(p.user_id) === Number(cell.owner_user_id))?.name || "?",
        cell_index:     idx,
      });
      setTimeout(() => endTurn(room_id), 900);
      return;
    }

    // Ô người khác => trả tiền thuê theo Cấp nhà + Combo chuỗi + Thuế
    const rentInfo = computeCellRent(gs, idx, cell);
    let rent = rentInfo.rawRent;
    const payer = gs.players.find(p => p.user_id === socket.user_id);
    const owner = gs.players.find(p => p.user_id === cell.owner_user_id);
    let rentBonus = 0;
    let rentDiscount = 0;
    let shieldSavings = 0;

    // Áp dụng nội tại & kỹ năng lên tiền thuê
    if (owner?.skill?.passive_type === "rent_bonus_percent") {
      const baseRent = rent;
      rent = Math.floor(rent * (1 + (owner.skill.passive_value || 10) / 100));
      rentBonus = rent - baseRent;
    }
    if ((cell.weaken_turns || 0) > 0) {
      rent = Math.floor(rent * (1 - (cell.weaken_percent || 40) / 100));
    }
    if (payer?.skill?.passive_type === "rent_discount_percent") {
      const baseRent = rent;
      rent = Math.floor(rent * (1 - (payer.skill.passive_value || 10) / 100));
      rentDiscount = baseRent - rent;
    }
    if ((payer?.rent_shield_turns || 0) > 0) {
      const baseRent = rent;
      rent = Math.floor(rent * (1 - (Number(payer.skill?.active_value) || 50) / 100));
      shieldSavings = baseRent - rent;
      payer.rent_shield_turns = 0;
    }
    if ((payer?.cursed_turns || 0) > 0) {
      rent = Math.floor(rent * (1 + (payer.cursed_percent || 20) / 100));
      payer.cursed_turns = 0;
    }

    let actualRent = capSoloRent(gs, rent);
    let usedFreeRent = false;
    if (payer && payer.free_rent_turns > 0) {
      actualRent = 0;
      payer.free_rent_turns -= 1;
      usedFreeRent = true;
    }

    // Thần Giữ Của: hoàn lại toàn bộ tiền thuê
    if (payer && payer.rent_refund_pending) {
      payer.rent_refund_pending = false;
      emitCharSkillState(room_id);
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit('game:skill_event', {
        type: 'rent_refunded',
        user_id: payer.user_id,
        name: payer.name,
        amount: actualRent
      });
      setTimeout(() => endTurn(room_id), 1200);
      return;
    }

    const discounted = applyRentBuff(payer, actualRent);
    const labSavings = actualRent - discounted;
    shieldSavings += labSavings;
    actualRent = discounted;
    if (actualRent > 0) {
      if (rentBonus > 0) ctx.emitPassiveEffect(room_id, owner, { label: "Tăng tiền thuê", target_cell_index: idx });
      if (rentDiscount > 0) ctx.emitPassiveEffect(room_id, payer, { label: "Giảm tiền thuê" });
      if (shieldSavings > 0) {
        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_skill_fx", {
          type: "rent_shield_block", target_user_id: payer.user_id, saved: shieldSavings,
          message: labSavings ? payer.name + " dùng Bùa Bảo Hộ · Giảm " + labSavings.toLocaleString("vi-VN") + " tiền thuê" : undefined,
        });
      }
    }

    // Check if payer can afford the rent
    if (payer && (payer.cash || 0) < actualRent) {
      // Cannot afford - trigger bankruptcy resolution
      const debtPayload = {
        payer_user_id: socket.user_id,
        payer_name: payer.name,
        owner_user_id: cell.owner_user_id,
        owner_name: owner?.name || "?",
        cell_index: idx,
        required_rent: actualRent,
        current_cash: payer.cash || 0,
        planet_color: cell.planet_color,
        time_limit: Math.round((gs.solo_duel ? SOLO_DUEL.debtMs : DEBT_DECISION_TIMEOUT_MS) / 1000),
        ...(gs.solo_duel ? { deadline_at: Date.now() + SOLO_DUEL.debtMs } : {}),
        turn_number: gs.turn_number,
      };
      gs._pendingPrompt = { type: "debt", user_id: payer.user_id, data: debtPayload };
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:rent_cannot_afford", debtPayload);
      if (payer.is_bot_controlled || socket.is_bot) {
        scheduleBotDebtDecision(room_id, payer, debtPayload);
      } else {
        // Chống treo vĩnh viễn ở bảng Bán Nhà Trả Nợ (30s timeout -> Bot AI tự xử lý)
        armDebtTimeout(room_id, gs.turn_number, payer, debtPayload);
      }
      return; // Don't end turn yet - wait for bankruptcy resolution
    }

    // Can afford - proceed with payment
    if (payer) {
      payer.cash = (payer.cash || 0) - actualRent;
      if (!gs.solo_duel || actualRent > 0) addCharEnergy(payer, gs.solo_duel ? 12 : 25);
    }
    if (owner) {
      owner.cash = (owner.cash || 0) + actualRent;
      if (!gs.solo_duel) addCharEnergy(owner, 15);
    }

    // Necromancer nội tại: hút 5% tiền thuê từ hệ thống
    gs.players.forEach(p => {
      if (p.user_id !== payer?.user_id && p.skill?.passive_type === "siphon_rent_percent" && actualRent > 0) {
        const siphon = Math.floor(actualRent * (p.skill.passive_value || 5) / 100);
        if (siphon > 0) {
          p.cash = (p.cash || 0) + siphon;
          ctx.emitPassiveEffect(room_id, p, { amount: siphon });
        }
      }
    });
    // Reaper_Man Dấu Ấn Tử Thần
    if (payer?.soul_marked_by && (payer?.soul_mark_turns || 0) > 0 && actualRent > 0) {
      const reaper = gs.players.find(p => Number(p.user_id) === Number(payer.soul_marked_by));
      if (reaper) {
        const markGain = Math.floor(actualRent * (payer.soul_mark_percent || 20) / 100);
        if (markGain > 0) reaper.cash = (reaper.cash || 0) + markGain;
      }
    }

    checkZombieRevive(gs, room_id, payer);
    emitCharSkillState(room_id);

    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:rent_paid", {
      payer_user_id: socket.user_id,
      payer_name: payer?.name || "?",
      owner_user_id: cell.owner_user_id,
      owner_name: owner?.name || "?",
      cell_index: idx,
      rent: actualRent,
      level: rentInfo.level,
      chain_len: rentInfo.chainLen,
      combo_bonus: rentInfo.comboBonusPercent,
      planet_color: cell.planet_color,
    });

    // ── LUẬT MỚI: THÂU TÓM (Buyout) nhà Lv1 / Lv2 sau khi trả xong tiền thuê ──
    const cellLv = Number(cell.level || 1);
    const buyoutCost = getBuyoutCost(gs, cell);
    const canBuyout =
      payer &&
      !usedFreeRent &&
      actualRent > 0 &&
      cellLv < MAX_CELL_LEVEL &&
      !(cell.protected_turns > 0) &&
      (payer.cash || 0) >= buyoutCost &&
      gs.players.some(p => Number(p.user_id) === Number(cell.owner_user_id));

    if (canBuyout) {
      const myRentPreview = computeCellRent(gs, idx, cell, cellLv, payer.user_id);
      if (gs._buildTimer) {
        clearTimeout(gs._buildTimer);
        gs._buildTimer = null;
      }
      setTimeout(() => {
        if (gameStates[room_id] !== gs || gs.phase !== "RESOLVING") return;
        const buyoutPromptPayload = {
          mode: "buyout",
          cell_index: idx,
          build_cost: buyoutCost,
          planet_color: payer.planet_color,
          owner_planet_color: cell.planet_color,
          owner_name: owner?.name || "?",
          current_level: cellLv,
          target_level: cellLv,
          current_rent: rentInfo.rent,
          next_rent: myRentPreview.rent,
          chain_len: myRentPreview.chainLen,
          combo_bonus: myRentPreview.comboBonusPercent,
          can_afford: true,
          time_limit: gs.solo_duel ? SOLO_DUEL.propertyMs / 1000 : 15,
          ...(gs.solo_duel ? { deadline_at: Date.now() + SOLO_DUEL.propertyMs } : {}),
        };
        gs._pendingPrompt = { type: "build", user_id: payer.user_id, data: buyoutPromptPayload };
        socket.emit("game:build_prompt", buyoutPromptPayload);
      }, 900);

      gs._buildTimer = setTimeout(() => {
        if (gs.phase === "RESOLVING") endTurn(room_id);
      }, gs.solo_duel ? SOLO_DUEL.propertyMs + 900 : 16500);
      return;
    }

    setTimeout(() => endTurn(room_id), 1500);
  });

  // ── GAME BUILD RESPONSE ──────────────────────────────────────────
}
