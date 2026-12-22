// =============================================================================
// src/server/game/tarotEngine.js — Tarot Runtime & Card Effect Handlers
// =============================================================================
import db from "../config/db.js";
import { useStrategyTarot } from "./strategyTarotEffects.js";
import tarotRepo from "../repositories/tarot.repo.js";
import { tarotCooldownFor, parseJsonCol } from "./tarotHelpers.js";
import { boardLayout } from "../../shared/boardLayout.js";
import { normalizeAbilityVfx } from "../../shared/abilityVfx.js";
import {
  getEnemies,
  getTargetEnemy,
  getOwnedCells,
  getTargetEnemyCell,
  isSameTeam,
  getRealEnemyIds,
} from "./propertyMath.js";

export function createTarotEngine(ctx) {
  const { io, gameStates } = ctx;
  const emitGameStateSync = (...a) => ctx.emitGameStateSync(...a);

function normalizeTarotIds(raw) {
  let ids = raw ?? [];
  if (typeof ids === "string") {
    try { ids = JSON.parse(ids); } catch { ids = []; }
  }
  if (!Array.isArray(ids)) ids = [];
  return ids.map(Number).filter(Boolean).slice(0, 2);
}

function sanitizeTarotCard(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name || `Tarot ${row.id}`,
    description: row.description || "",
    cooldown_seconds: Number(row.cooldown_seconds || 0),
    cooldown_lv1: tarotCooldownFor(row, 1),
    cooldown_lv2: tarotCooldownFor(row, 2),
    art_lv1: row.art_lv1 || null,
    art_lv2: row.art_lv2 || null,
    effect_type: row.effect_type || "",
    effect_value: row.effect_value == null ? null : Number(row.effect_value),
    fx_type: row.fx_type || "auto",
    fx_config: normalizeAbilityVfx(row.fx_config),
    icon: row.icon || null
  };
}

async function getTarotByIdSafe(tarotId) {
  const id = Number(tarotId);
  if (!id) return null;
  const [row] = await tarotRepo.getTarotsByIds([id]);
  return sanitizeTarotCard(row);
}

async function getTarotCardsByIds(ids = [], userId = null, catalog = null) {
  const cards = catalog ? ids.map(id => catalog.get(Number(id))).filter(Boolean) : await tarotRepo.getTarotsByIds(ids);
  const rows = cards.map(sanitizeTarotCard);
  if (!userId) return rows.map(r => ({ ...r, level: 1, cooldown_seconds: r.cooldown_lv1 }));
  let levels = {};
  try {
    const [lr] = await db.query("SELECT tarot_levels FROM users WHERE id = ?", [userId]);
    levels = parseJsonCol(lr[0]?.tarot_levels);
  } catch (e) { /* mặc định Lv1 */ }
  return rows.map(r => {
    const level = Number(levels[r.id]) >= 2 ? 2 : 1;
    return { ...r, level, cooldown_seconds: tarotCooldownFor(r, level) };
  });
}

function buildTarotRuntime(ids = []) {
  const runtime = {};
  ids.forEach((id) => {
    runtime[id] = {
      tarot_id: Number(id),
      next_available_at: 0,
      last_used_at: null,
      last_used_turn: null,
      used_this_turn: false
    };
  });
  return runtime;
}

function buildTarotCooldownArray(runtime = {}, ids = [], now = Date.now()) {
  return ids.map((id) => {
    const rt     = runtime?.[id] || {};
    const nextAt = Number(rt.next_available_at || 0);
    return {
      seconds_left: Math.max(0, Math.ceil((nextAt - now) / 1000)),
      turns_left:   Math.max(0, Number(rt.cooldown_turns_left ?? 0))
    };
  });
}

function emitTarotState(room_id, user_id = null) {
  const gs = gameStates[room_id];
  if (!gs) return;

  const now = Date.now();
  const list = user_id != null
    ? gs.players.filter(p => p.user_id === user_id)
    : gs.players;

  list.forEach((p) => {
    io.to(`game_${room_id}`).emit("game:tarot_state", {
      room_id,
      user_id: p.user_id,
      active_tarot_ids: p.active_tarot_ids || [],
      tarot_cards: p.tarot_cards || [],
      tarot_runtime: p.tarot_runtime || {},
      cooldown_seconds_left: buildTarotCooldownArray(
        p.tarot_runtime,
        p.active_tarot_ids,
        now
      ),
      used_tarot_this_turn: !!p.used_tarot_this_turn,
      server_now_ms: now
    });
  });
}


async function applyTarotEffect(gs, cur, tarotDef, payload = {}) {
  const effectType = tarotDef.effect_type;
  const room_id    = gs.room_id;
  const strategyResult = useStrategyTarot(io, gs, cur, effectType, payload.target_cell_index);
  if (strategyResult !== null) return strategyResult;
 
  // ── Helper: lấy danh sách user_id đối thủ thật (hỗ trợ team 2v2) ──────────────
  const getEnemyIds = () => getRealEnemyIds(gs, cur.user_id);
 
  // ── Helper: lấy tất cả cellState thuộc về user_id ──────────────────────────
  const getOwnedCellEntries = (userId) =>
    Object.entries(gs.cellStates || {})
      .filter(([_, c]) => Number(c.owner_user_id) === Number(userId))
      .map(([idx, c]) => ({ cell_index: Number(idx), ...c }));
 
  switch (effectType) {
 
    // ═══════════════════════════════════════════════════════════════════════
    //  1. CÔNG AN — skip_turn_enemy
    //     Mất lượt 1 đối thủ chỉ định (team: chọn 1 người phía đối)
    // ═══════════════════════════════════════════════════════════════════════
    case 'skip_turn_enemy': {
      // Validate target
      const targetUserId = Number(payload.target_user_id) || getEnemyIds()[0];
      if (!targetUserId) return false;
 
      const target = gs.players.find(p => Number(p.user_id) === targetUserId);
      if (!target) return false;
 
      // Không cho phép target chính mình hoặc đồng đội
      if (Number(target.user_id) === Number(cur.user_id)) return false;
      if (isSameTeam(gs, cur.user_id, target.user_id)) {
        io.to(cur.socket_id).emit('game:tarot_denied', { message: 'Không thể dùng thẻ này lên đồng đội!' });
        return false;
      }
 
      // Tích lũy: nếu bị dùng 2 thẻ liên tiếp thì mất 2 lượt
      target.skip_next_turn = (target.skip_next_turn || 0) + 1;
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:           'skip_turn_enemy',
        user_id:        cur.user_id,
        name:           cur.name,
        target_user_id: target.user_id,
        target_name:    target.name,
        skip_count:     target.skip_next_turn
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  2. XÚC XẮC MA THUẬT — extra_roll
    //     Sau khi kết thúc lượt bình thường → được tung lại ngay lập tức
    // ═══════════════════════════════════════════════════════════════════════
    case 'extra_roll': {
      cur.extra_roll_queued = true;

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:    'extra_roll',
        source:  'tarot',
        user_id: cur.user_id,
        name:    cur.name
      });

      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  3. NHẬN TRỢ GIÚP — steal_cash_percent
    //     Chọn 1 đối thủ mục tiêu để lấy 20% vàng hiện có
    //     Nếu solo (chỉ có 1 đối thủ) thì lấy thẳng không cần chọn
    // ═══════════════════════════════════════════════════════════════════════
    case 'steal_cash_percent': {
      const percent  = Number(tarotDef.effect_params?.percent ?? tarotDef.effect_value ?? 20);
      const enemyIds = getEnemyIds();
      if (!enemyIds.length) return false;

      let chosenUid = null;
      if (enemyIds.length === 1) {
        chosenUid = enemyIds[0];
      } else if (payload.target_user_id != null && enemyIds.some(uid => Number(uid) === Number(payload.target_user_id))) {
        chosenUid = Number(payload.target_user_id);
      } else {
        chosenUid = enemyIds[0];
      }

      const target = gs.players.find(p => Number(p.user_id) === Number(chosenUid));
      if (!target || (target.cash || 0) <= 0) return false;

      const amount = Math.floor(target.cash * percent / 100);
      if (amount <= 0) return false;

      target.cash -= amount;
      cur.cash    += amount;
      const totalStolen = amount;
      const breakdown = [{ from_user_id: target.user_id, from_name: target.name, amount }];

      io.to(`game_${room_id}`).emit('game:steal_effect', {
        user_id:        cur.user_id,
        name:           cur.name,
        target_user_id: target.user_id,
        target_name:    target.name,
        total:          totalStolen,
        breakdown,
        percent
      });

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:           'steal_cash_percent_done',
        user_id:        cur.user_id,
        name:           cur.name,
        target_user_id: target.user_id,
        target_name:    target.name,
        total:          totalStolen,
        percent
      });

      emitGameStateSync(room_id);
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  4. NHANH CHÂN — move_forward_range
    //     Pending: kích hoạt sau khi di chuyển chính xong
    //     Ưu tiên ô an toàn (không phải nhà đối thủ) nếu có
    // ═══════════════════════════════════════════════════════════════════════
    case 'move_forward_range': {
      const min = Number(tarotDef.effect_params?.min ?? 1);
      const max = Number(tarotDef.effect_params?.max ?? 6);
 
      cur.pending_extra_move = {
        active:          true,
        min,
        max,
        avoidEnemyCells: true
      };
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:    'move_forward_range_pending',
        user_id: cur.user_id,
        name:    cur.name,
        min,
        max
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  5. TÀI PHIỆT — tax_multiplier
    //     Chọn ngẫu nhiên 1–2 tinh cầu của mình → buff hệ số thuế x1.2–x1.6
    //     Lưu vào cellState: { tax_multiplier, tax_multiplier_active }
    // ═══════════════════════════════════════════════════════════════════════
    case 'tax_multiplier': {
      const ownedCells = getOwnedCellEntries(cur.user_id);
      if (!ownedCells.length) return false;
 
      const countToBuff = Math.min(
        ownedCells.length,
        Number(tarotDef.effect_params?.count ?? 2)
      );
 
      // Xáo trộn và chọn
      const shuffled = [...ownedCells].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, countToBuff);
 
      const buffedCells = selected.map(c => {
        // Multiplier tròn gọn 1 chữ số thập phân (vd: x1.5, x1.8, x2)
        const [mMin, mMax] = tarotDef.effect_params?.multiplier_range ?? [1.5, 2.0];
        const rawMult = mMin + Math.random() * (mMax - mMin);
        const mult = Math.round(rawMult * 10) / 10;
 
        const cellState = gs.cellStates[c.cell_index];
        if (cellState) {
          cellState.tax_multiplier        = mult;
          cellState.tax_multiplier_active = true;
        }
 
        return { index: c.cell_index, multiplier: mult };
      });
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:        'tax_multiplier',
        user_id:     cur.user_id,
        name:        cur.name,
        cells:       buffedCells   // [{index, multiplier}, ...]
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  6. THẦN GIỮ CỦA — recover_house_money
    //     Pending: trong lượt này nếu trả thuê → được hoàn lại 100%
    //     Nếu không dẫm vào nhà đối thủ → hết hiệu lực sau lượt
    // ═══════════════════════════════════════════════════════════════════════
    case 'recover_house_money': {
      cur.rent_refund_pending = true;
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:    'recover_house_money',
        user_id: cur.user_id,
        name:    cur.name
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  7. GIẢI TỎA — destroy_enemy_house
    //     Xóa 1 tinh cầu / công trình đối thủ do client chỉ định
    //     Validation: ô phải tồn tại & không thuộc mình
    // ═══════════════════════════════════════════════════════════════════════
    case 'destroy_enemy_house': {
      const targetCellIndex = Number(payload.target_cell_index);
      if (isNaN(targetCellIndex)) return false;
 
      const targetCell = gs.cellStates[targetCellIndex];
      if (!targetCell) return false; // ô trống
      if (Number(targetCell.owner_user_id) === Number(cur.user_id)) return false; // không được phá của mình

      // Không được phá nhà đồng đội
      if (isSameTeam(gs, cur.user_id, targetCell.owner_user_id)) {
        io.to(cur.socket_id).emit('game:tarot_denied', { message: 'Không thể phá tinh cầu của đồng đội!' });
        return false;
      }

      // Không thể phá ô đang được bảo vệ
      if ((targetCell.protected_turns || 0) > 0) {
        io.to(cur.socket_id).emit('game:tarot_denied', { message: 'Tinh cầu này đang được bảo vệ!' });
        return false;
      }
 
      const previousOwner = targetCell.owner_user_id;
      delete gs.cellStates[targetCellIndex];
 
      io.to(`game_${room_id}`).emit('game:cell_destroyed', {
        cell_index:     targetCellIndex,
        had_planet:     true,
        destroyed_by:   cur.user_id,
        destroyer_name: cur.name,
        previous_owner: previousOwner
      });
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:            'destroy_enemy_house',
        user_id:         cur.user_id,
        name:            cur.name,
        target_cell:     targetCellIndex,
        previous_owner:  previousOwner
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  8. HOÁN ĐỔI — swap_planet
    //     Hoán đổi quyền sở hữu 2 tinh cầu (1 của mình, 1 của đối thủ)
    //     Payload: { target_cell_index: enemyCell, my_cell_index: myCell }
    // ═══════════════════════════════════════════════════════════════════════
    case 'swap_planet': {
      const enemyCellIdx = Number(payload.target_cell_index);
      const myCellIdx    = Number(payload.my_cell_index);

      if (isNaN(enemyCellIdx) || isNaN(myCellIdx)) return false;

      const myCell    = gs.cellStates[myCellIdx];
      const enemyCell = gs.cellStates[enemyCellIdx];

      if (!myCell || !enemyCell) return false;
      if (Number(myCell.owner_user_id)    !== Number(cur.user_id)) return false;
      if (Number(enemyCell.owner_user_id) === Number(cur.user_id)) return false;

      // Không được hoán đổi với tinh cầu của đồng đội
      if (isSameTeam(gs, cur.user_id, enemyCell.owner_user_id)) {
        io.to(cur.socket_id).emit('game:tarot_denied', { message: 'Không thể hoán đổi tinh cầu với đồng đội!' });
        return false;
      }

      // Không thể hoán đổi ô đang được bảo vệ
      if ((myCell.protected_turns || 0) > 0 || (enemyCell.protected_turns || 0) > 0) {
        io.to(cur.socket_id).emit('game:tarot_denied', { message: 'Một trong hai tinh cầu đang được bảo vệ!' });
        return false;
      }

      console.log('[swap_planet] TRƯỚC:', {
        myCell:    { idx: myCellIdx,    owner: myCell.owner_user_id,    color: myCell.planet_color },
        enemyCell: { idx: enemyCellIdx, owner: enemyCell.owner_user_id, color: enemyCell.planet_color }
      });

      // Swap toàn bộ: owner + màu (tinh cầu đi theo người)
      const tmpOwner = myCell.owner_user_id;
      const tmpColor = myCell.planet_color;

      myCell.owner_user_id    = enemyCell.owner_user_id;
      myCell.planet_color     = enemyCell.planet_color;
      enemyCell.owner_user_id = tmpOwner;
      enemyCell.planet_color  = tmpColor;

      console.log('[swap_planet] SAU:', {
        myCell:    { idx: myCellIdx,    owner: myCell.owner_user_id,    color: myCell.planet_color },
        enemyCell: { idx: enemyCellIdx, owner: enemyCell.owner_user_id, color: enemyCell.planet_color }
      });

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:             'swap_planet',
        user_id:          cur.user_id,
        name:             cur.name,
        my_cell_index:    myCellIdx,
        enemy_cell_index: enemyCellIdx
      });

      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  9. TÀI PHÚ — bonus_starting_cash_percent
    //     Kích hoạt để nhận ngay 30% lượng vàng khởi đầu (bet_ecoin * 20)
    //     từ hệ thống — mức cố định theo bàn, không trừ tiền đối thủ
    // ═══════════════════════════════════════════════════════════════════════
    case 'bonus_starting_cash_percent': {
      const percent      = Number(tarotDef.effect_params?.percent ?? tarotDef.effect_value ?? 30);
      const startingCash = gs.starting_cash ?? (gs.bet_ecoin || 5000) * 20;
      const bonus        = Math.floor(startingCash * percent / 100);
      if (bonus <= 0) return false;

      cur.cash += bonus;

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:    'bonus_starting_cash_percent',
        user_id: cur.user_id,
        name:    cur.name,
        bonus,
        percent
      });

      emitGameStateSync(room_id);
      return true;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  10. BẢO VỆ — protect_planet_turns
    //      Bảo vệ 1 tinh cầu do người dùng chỉ định khỏi mọi tác động
    //      (phá nhà, hoán đổi, tăng thuế) trong N lượt tung xúc xắc
    // ═══════════════════════════════════════════════════════════════════════
    case 'protect_planet_turns': {
      const targetCellIndex = Number(payload.target_cell_index);
      if (isNaN(targetCellIndex)) return false;

      const targetCell = gs.cellStates[targetCellIndex];
      if (!targetCell) return false;
      // Chỉ được bảo vệ tinh cầu của mình
      if (Number(targetCell.owner_user_id) !== Number(cur.user_id)) return false;

      const turns = Number(tarotDef.effect_params?.turns ?? 3);
      targetCell.protected_turns = (targetCell.protected_turns || 0) + turns;
      targetCell.protected_by    = cur.user_id;

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:       'protect_planet_turns',
        user_id:    cur.user_id,
        name:       cur.name,
        cell_index: targetCellIndex,
        turns
      });

      return true;
    }

    default:
      console.warn(`[TarotEffect] Unknown effect_type: ${effectType}`);
      return false;
  }
}

function applyPendingSteal(gs, cur) {
  if (!cur.pending_steal?.active) return;
 
  const { targetUserIds, percent } = cur.pending_steal;
  let totalStolen = 0;
  const breakdown = [];
 
  targetUserIds.forEach(uid => {
    const target = gs.players.find(p => Number(p.user_id) === Number(uid));
    if (!target || target.cash <= 0) return;
 
    const stealAmount = Math.floor(target.cash * percent / 100);
    if (stealAmount <= 0) return;
 
    target.cash -= stealAmount;
    cur.cash    += stealAmount;
    totalStolen += stealAmount;
    breakdown.push({ from_user_id: uid, from_name: target.name, amount: stealAmount });
  });
 
  // Reset pending
  cur.pending_steal = null;
 
  if (totalStolen > 0) {
    io.to(`game_${gs.room_id}`).emit('game:steal_effect', {
      user_id:    cur.user_id,
      name:       cur.name,
      total:      totalStolen,
      breakdown,              // [{from_user_id, from_name, amount}]
      percent
    });
 
    // Đồng bộ cash mới cho tất cả
    emitCashSync(gs);
  }
}

// Hook xử lý extra move sau khi di chuyển chính
function applyPendingExtraMove(gs, cur, currentIndex) {
  const { size } = boardLayout(gs?.map_config?.board_path);
  if (!cur.pending_extra_move?.active) return null;
  const { min, max, avoidEnemyCells } = cur.pending_extra_move;
  let steps = Math.floor(Math.random() * (max - min + 1)) + min;

  if (avoidEnemyCells) {
    // Ưu tiên đi đúng số bước random, nhưng nếu ô đích là nhà đối thủ
    // thì lùi dần về phía trước cho đến khi tìm được ô an toàn
    let bestSteps = steps;
    const targetIdx = (currentIndex + steps) % size;
    const targetCell = gs.cellStates[targetIdx];
    const isEnemyCell = targetCell &&
      Number(targetCell.owner_user_id) !== Number(cur.user_id);

    if (isEnemyCell) {
      // Tìm ô an toàn gần nhất trong khoảng [min, steps]
      let found = false;
      for (let s = steps - 1; s >= min; s--) {
        const idx = (currentIndex + s) % size;
        const cell = gs.cellStates[idx];
        if (!cell || Number(cell.owner_user_id) === Number(cur.user_id)) {
          bestSteps = s;
          found = true;
          break;
        }
      }
      // Nếu không tìm được ô an toàn nào trong khoảng, vẫn đi số bước gốc
      if (!found) bestSteps = steps;
    }
    steps = bestSteps;
  }

  cur.pending_extra_move = null;
  return steps;
}

/** Shuffle Fisher-Yates */

  return {
    normalizeTarotIds,
    sanitizeTarotCard,
    getTarotByIdSafe,
    getTarotCardsByIds,
    buildTarotRuntime,
    buildTarotCooldownArray,
    emitTarotState,
    applyTarotEffect,
    applyPendingSteal,
    applyPendingExtraMove,
  };
}
