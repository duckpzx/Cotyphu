// =============================================================================
// src/server/socket/gameplayEconomy.socket.js — Build, Quiz Answer, Sell & Bankruptcy
// =============================================================================
import { MAX_CELL_LEVEL, TURN_AFK_TIMEOUT_MS } from "../game/constants.js";
import {
  getPropertyActionCost,
  getAdjacentChainInfo,
  computeCellRent,
  getBuyoutCost,
  isSameTeam,
} from "../game/propertyMath.js";

export function registerGameplayEconomyEvents(socket, ctx) {
  const { io, gameStates } = ctx;
  const getCurrentTurnPlayer = (...a) => ctx.getCurrentTurnPlayer(...a);
  const emitGameStateSync = (...a) => ctx.emitGameStateSync(...a);
  const emitTarotState = (...a) => ctx.emitTarotState(...a);
  const emitCharSkillState = (...a) => ctx.emitCharSkillState(...a);
  const addCharEnergy = (...a) => ctx.addCharEnergy(...a);
  const canTriggerPassive = (...a) => ctx.canTriggerPassive(...a);
  const triggerPassiveCooldown = (...a) => ctx.triggerPassiveCooldown(...a);
  const checkZombieRevive = (...a) => ctx.checkZombieRevive(...a);
  const startTurnAfkTimer = (...a) => ctx.startTurnAfkTimer(...a);
  const scheduleBotTurn = (...a) => ctx.scheduleBotTurn(...a);
  const handleGameOver = (...a) => ctx.handleGameOver(...a);
  const endTurn = (...a) => ctx.endTurn(...a);

  socket.on("game:build_response", ({ room_id, cell_index, accept, level = 1 }) => {
    const gs = gameStates[room_id];
    if (!gs || gs.phase !== "RESOLVING") return;

    if (gs._buildTimer) {
      clearTimeout(gs._buildTimer);
      gs._buildTimer = null;
    }

    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || cur.user_id !== socket.user_id) return;
    gs._pendingPrompt = null;

    const idx = Number(cell_index);

    if (accept) {
      const existing = gs.cellStates[idx];

      // ── TRƯỜNG HỢP 1: MUA MỚI CẤP 1 HOẶC ĐẶT THẲNG CẤP 2 (khi đã mở khóa) ──
      if (!existing) {
        const ownedCells = Object.values(gs.cellStates || {}).filter(
          c => Number(c.owner_user_id) === Number(cur.user_id)
        ).length;
        const lv2Unlocked = (cur.laps || 0) >= 1 || ownedCells >= 2;
        const requestedLv = Number(level) === 2 ? 2 : 1;
        if (requestedLv === 2 && !lv2Unlocked) {
          socket.emit("game:error", { message: "Cần qua vòng 1 hoặc sở hữu 2 ô để đặt Tinh cầu cấp 2!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        const lv1Cost = getPropertyActionCost(gs, cur, 1);
        const actualBuildCost = requestedLv === 2
          ? (lv1Cost + getPropertyActionCost(gs, cur, 2))
          : lv1Cost;
        if ((cur.cursed_turns || 0) > 0) cur.cursed_turns = 0;

        if ((cur.cash || 0) < actualBuildCost) {
          socket.emit("game:error", { message: "Không đủ tiền để đặt tinh cầu!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        cur.cash -= actualBuildCost;
        addCharEnergy(cur, requestedLv === 2 ? 25 : 15);

        gs.cellStates[idx] = {
          owner_user_id: socket.user_id,
          planet_color: cur.planet_color,
          build_cost: actualBuildCost,
          total_invested: actualBuildCost,
          level: requestedLv,
        };

        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_built", {
          mode: "build",
          is_upgrade: false,
          is_buyout: false,
          cell_index: idx,
          owner_user_id: socket.user_id,
          owner_name: cur.name,
          planet_color: cur.planet_color,
          build_cost: actualBuildCost,
          total_invested: actualBuildCost,
          level: requestedLv,
        });
        emitCharSkillState(room_id);
      }
      // ── TRƯỜNG HỢP 2: NÂNG CẤP NHÀ CỦA MÌNH (LV1 -> LV2 -> LV3) ────
      else if (Number(existing.owner_user_id) === Number(socket.user_id)) {
        const curLv = Number(existing.level || 1);
        if (curLv >= MAX_CELL_LEVEL) {
          socket.emit("game:error", { message: "Tinh cầu đã đạt cấp tối đa (Lv.2)!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }
        const nextLv = curLv + 1;
        const upgradeCost = getPropertyActionCost(gs, cur, nextLv);
        if ((cur.cursed_turns || 0) > 0) cur.cursed_turns = 0;

        if ((cur.cash || 0) < upgradeCost) {
          socket.emit("game:error", { message: "Không đủ tiền để nâng cấp tinh cầu!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        cur.cash -= upgradeCost;
        addCharEnergy(cur, 20);

        const newTotalInvested = Number(existing.total_invested || existing.build_cost || gs.build_cost) + upgradeCost;
        existing.level = nextLv;
        existing.total_invested = newTotalInvested;
        existing.build_cost = newTotalInvested;

        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_built", {
          mode: "upgrade",
          is_upgrade: true,
          is_buyout: false,
          cell_index: idx,
          owner_user_id: socket.user_id,
          owner_name: cur.name,
          planet_color: cur.planet_color,
          build_cost: upgradeCost,
          total_invested: newTotalInvested,
          level: nextLv,
          previous_level: curLv,
        });
        emitCharSkillState(room_id);
      }
      // ── TRƯỜNG HỢP 3: THÂU TÓM NHÀ ĐỐI THỦ (LV1 / LV2) ───────────
      else {
        const prevOwnerId = existing.owner_user_id;
        const cellLv = Number(existing.level || 1);
        if (isSameTeam(gs, socket.user_id, prevOwnerId) || cellLv >= MAX_CELL_LEVEL || (existing.protected_turns || 0) > 0) {
          socket.emit("game:error", { message: "Không thể thâu tóm tinh cầu này!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        const buyoutCost = getBuyoutCost(gs, existing);
        if ((cur.cash || 0) < buyoutCost) {
          socket.emit("game:error", { message: "Không đủ tiền để thâu tóm tinh cầu!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        const prevOwner = gs.players.find(p => Number(p.user_id) === Number(prevOwnerId));
        cur.cash -= buyoutCost;
        if (prevOwner) {
          prevOwner.cash = (prevOwner.cash || 0) + buyoutCost;
        }
        addCharEnergy(cur, 20);

        existing.owner_user_id = socket.user_id;
        existing.planet_color = cur.planet_color;
        existing.total_invested = buyoutCost;
        existing.build_cost = buyoutCost;
        existing.rent_multiplier = 1;
        delete existing._boost_turns_left;
        delete existing.tax_multiplier;
        delete existing.tax_multiplier_active;

        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_built", {
          mode: "buyout",
          is_upgrade: false,
          is_buyout: true,
          cell_index: idx,
          owner_user_id: socket.user_id,
          owner_name: cur.name,
          previous_owner_id: prevOwnerId,
          previous_owner_name: prevOwner?.name || "?",
          planet_color: cur.planet_color,
          build_cost: buyoutCost,
          total_invested: buyoutCost,
          level: cellLv,
        });
        emitCharSkillState(room_id);
      }
    }

    setTimeout(() => endTurn(room_id), 600);
  });

  socket.on("game:quiz_answer", ({ room_id, answer }) => {
    const gs = gameStates[room_id];
    if (!gs || gs.phase !== "QUIZ") return;
    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || cur.user_id !== socket.user_id) return;
    gs._pendingPrompt = null;

    const quizData = gs.currentQuiz;
    if (!quizData || quizData.user_id !== cur.user_id) return;

    if (gs._quizTimer) {
      clearTimeout(gs._quizTimer);
      gs._quizTimer = null;
    }

    const isCorrect = (answer === quizData.question.correct);
    if (isCorrect) {
      cur.wrong_quiz_count = 0;
      const reward = Math.floor(gs.bet_ecoin * 0.2);
      cur.cash = (cur.cash || 0) + reward;

      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:quiz_result", {
        user_id: cur.user_id,
        correct: true,
        answer,
        reward
      });

      gs.phase = "IDLE";
  gs._monsterAttackLock = false;
      gs.currentQuiz = null;
      // Giữ lượt hiện tại
      setTimeout(() => {
        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:turn_changed", {
          current_turn: cur.socket_id,
          current_turn_user_id: cur.user_id,
          user_id: cur.user_id,
          name: cur.name,
          turn_order: cur.turn_order,
          planet_color: cur.planet_color,
          turn_number: gs.turn_number,
          turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
        });
        if (cur.is_bot_controlled) {
          scheduleBotTurn(room_id);
        } else {
          startTurnAfkTimer(room_id, TURN_AFK_TIMEOUT_MS);
        }
      }, 200);
      return;
    }

    // Sai câu hỏi: bắt trả lời tiếp lượt sau (không được tung)
    cur.wrong_quiz_count = (cur.wrong_quiz_count || 0) + 1;
    const isLockedOut = cur.wrong_quiz_count >= 2;
    if (isLockedOut) {
      cur.index = 0;
      cur.must_answer_next = false;
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_teleported", {
        user_id: cur.user_id,
        name: cur.name,
        dest_index: 0,
        reason: "Thua 2 lần câu hỏi liên tiếp"
      });
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
        id: cur.socket_id,
        index: 0,
        characterName: cur.name,
        skin: cur.skin || 1
      });
    } else {
      cur.must_answer_next = true;
    }
    cur.no_roll_next = false; // dùng cho các tình huống khác
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:quiz_result", {
      user_id: cur.user_id,
      correct: false,
      answer,
    });

    gs.phase = "IDLE";
  gs._monsterAttackLock = false;
    gs.currentQuiz = null;
    setTimeout(() => endTurn(room_id), 800);
  });

  // ── GAME SELL AND PAY RENT (atomic, không cho âm tiền) ──────────
  socket.on("game:sell_and_pay_rent", async ({ room_id, seller_user_id, buyer_user_id, cells_to_sell, total_sell_price, required_rent, cash_before }) => {
    const gs = gameStates[room_id];
    if (!gs) return;
    gs._pendingPrompt = null;

    const seller = gs.players.find(p => p.user_id === seller_user_id);
    const buyer  = gs.players.find(p => p.user_id === buyer_user_id);
    if (!seller) return;

    // Validate: tổng tiền sau khi bán phải đủ trả
    const sellerCash = seller.cash || 0;
    const totalAvailable = sellerCash + total_sell_price;
    if (totalAvailable < required_rent) {
      // Không đủ dù bán hết — phá sản
      gs.players = gs.players.filter(p => p.user_id !== seller_user_id);
      Object.keys(gs.cellStates).forEach(ci => {
        if (gs.cellStates[ci].owner_user_id === seller_user_id) delete gs.cellStates[ci];
      });
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bankruptcy", { user_id: seller_user_id });
      if (gs.players.length <= 1) {
        const allIds = [seller_user_id, ...gs.players.map(p => p.user_id)];
        await handleGameOver(room_id, gs, allIds);
      } else {
        setTimeout(() => endTurn(room_id), 2000);
      }
      return;
    }

    // Xóa các ô đã bán
    const soldIndexes = [];
    cells_to_sell.forEach(({ cell_index }) => {
      delete gs.cellStates[cell_index];
      soldIndexes.push(cell_index);
    });

    // Tính tiền sau giao dịch — không âm
    const sellerCashAfter = Math.max(0, sellerCash + total_sell_price - required_rent);
    const buyerCashAfter  = (buyer?.cash || 0) + required_rent;

    seller.cash = sellerCashAfter;
    if (buyer) buyer.cash = buyerCashAfter;

    // Broadcast cho tất cả
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_sold", {
      cell_indexes: soldIndexes,
      cell_index: soldIndexes[0], // backward compat
      seller_user_id,
      seller_name: seller.name,
      buyer_user_id,
      buyer_name: buyer?.name || "?",
      total_sell_price,
      rent_paid: required_rent,
      seller_cash_after: sellerCashAfter,
      buyer_cash_after: buyerCashAfter
    });

    if (gs._sellEndTimer) clearTimeout(gs._sellEndTimer);
    gs._sellEndTimer = setTimeout(() => {
      gs._sellEndTimer = null;
      endTurn(room_id);
    }, 1200);
  });

  // ── GAME CELL SOLD (BANKRUPTCY RESOLUTION) ──────────────────────
  // Client có thể gửi nhiều lần (bán nhiều ô). Tiền thuê chỉ trả 1 lần ở lần đầu tiên.
  socket.on("game:cell_sold", ({ room_id, cell_index, seller_user_id, buyer_user_id, sell_price, rent_paid }) => {
    const gs = gameStates[room_id];
    if (!gs) return;

    // Remove cell from cellStates
    delete gs.cellStates[cell_index];

    const seller = gs.players.find(p => p.user_id === seller_user_id);
    const buyer  = gs.players.find(p => p.user_id === buyer_user_id);

    // Tiền thuê chỉ trả 1 lần — dùng flag trên gs để track
    const rentKey = `_rentPaid_${seller_user_id}_${buyer_user_id}`;
    const alreadyPaidRent = !!gs[rentKey];

    if (seller) seller.cash = (seller.cash || 0) + sell_price - (alreadyPaidRent ? 0 : rent_paid);
    if (buyer)  buyer.cash  = (buyer.cash  || 0) + (alreadyPaidRent ? 0 : rent_paid);

    if (!alreadyPaidRent) gs[rentKey] = true;

    // Broadcast
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_sold", {
      cell_index,
      seller_user_id,
      buyer_user_id,
      sell_price,
      rent_paid: alreadyPaidRent ? 0 : rent_paid
    });

    // Xóa flag sau 3s (đủ thời gian cho tất cả ô được bán trong 1 lượt)
    if (!alreadyPaidRent) {
      setTimeout(() => { delete gs[rentKey]; }, 3000);
    }

    // Kết thúc lượt sau khi xử lý xong
    if (gs._sellEndTimer) clearTimeout(gs._sellEndTimer);
    gs._sellEndTimer = setTimeout(() => {
      gs._sellEndTimer = null;
      endTurn(room_id);
    }, 1200);
  });

  // ── GAME BANKRUPTCY ─────────────────────────────────────────────
  socket.on("game:bankruptcy", async ({ room_id, user_id }) => {
    const gs = gameStates[room_id];
    if (!gs) return;

    // Lưu tất cả player IDs trước khi xóa
    const allPlayerIds = gs.players.map(p => p.user_id);

    // Remove bankrupt player
    gs.players = gs.players.filter(p => p.user_id !== user_id);

    // Remove all cells owned by bankrupt player
    Object.keys(gs.cellStates).forEach(cellIndex => {
      if (gs.cellStates[cellIndex].owner_user_id === user_id) {
        delete gs.cellStates[cellIndex];
      }
    });

    // Broadcast bankruptcy
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bankruptcy", {
      user_id
    });

    // Check if game should end (only 1 player left)
    if (gs.players.length <= 1) {
      await handleGameOver(room_id, gs, allPlayerIds);
      return;
    }

    // Continue with remaining players
    setTimeout(() => endTurn(room_id), 2000);
  });
}
