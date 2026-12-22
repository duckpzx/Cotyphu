// =============================================================================
// src/server/game/propertyMath.js — Pure Property, Rent, Target & Team Math
// =============================================================================
import { MAX_CELL_LEVEL } from "./constants.js";
import { boardLayout } from "../../shared/boardLayout.js";
import { SOLO_DUEL } from "../../shared/soloDuelRules.js";

function getEnemies(gs, cur) {
  return (gs.players || []).filter(p =>
    Number(p.user_id) !== Number(cur.user_id) &&
    !isSameTeam(gs, cur.user_id, p.user_id)
  );
}

function getTargetEnemy(gs, cur, requestedUserId = null) {
  const enemies = getEnemies(gs, cur);
  if (!enemies.length) return null;

  if (requestedUserId != null) {
    return enemies.find(p => Number(p.user_id) === Number(requestedUserId)) || null;
  }

  return enemies[0] || null;
}

function getOwnedCells(gs, ownerUserId) {
  return Object.entries(gs.cellStates || {})
    .filter(([_, cell]) => Number(cell.owner_user_id) === Number(ownerUserId))
    .map(([cell_index, cell]) => ({
      cell_index: Number(cell_index),
      ...cell
    }));
}

function getTargetEnemyCell(gs, cur, targetUserId = null, targetCellIndex = null) {
  const enemy = getTargetEnemy(gs, cur, targetUserId);
  if (!enemy) return null;

  const enemyCells = getOwnedCells(gs, enemy.user_id);
  if (!enemyCells.length) return null;

  if (targetCellIndex != null) {
    return enemyCells.find(c => Number(c.cell_index) === Number(targetCellIndex)) || null;
  }

  return enemyCells[0] || null;
}

// ── HỆ THỐNG CẤP TINH CẦU & LUẬT CHIẾN THUẬT (2 CẤP: LV1 -> LV2) ──────────

function getLevelRentMultiplier(level = 1) {
  return Number(level || 1) >= 2 ? 2.0 : 1.0;
}

function getPropertyActionCost(gs, player, targetLevel = 1, useCoupon = true) {
  const base = Number(gs.build_cost || (gs.bet_ecoin || 5000) * 5);
  let raw = Number(targetLevel) >= 2
    ? Math.floor(gs.solo_duel ? (gs.bet_ecoin || 5000) * SOLO_DUEL.upgradeFactor : base * 0.8)
    : base;

  if (player?.skill?.passive_type === "build_discount_percent") {
    raw = Math.floor(raw * (1 - (player.skill.passive_value || 15) / 100));
  }
  if ((player?.cursed_turns || 0) > 0) {
    raw = Math.floor(raw * (1 + (player.cursed_percent || 20) / 100));
  }
  if (useCoupon && player?.strategy_tarot?.tarot_build_coupon) raw -= Math.floor(raw * 0.15);
  return Math.max(0, raw);
}

function hasUnlockedLevelTwo(gs, player) {
  return (player.laps || 0) >= 1 || getOwnedCells(gs, player.user_id).length >= 2;
}

function applyPlanetUpgrade(gs, player, cellIndex, upgradeCost) {
  const cell = gs.cellStates[cellIndex];
  const previousLevel = Number(cell.level || 1);
  const invested = Number(cell.total_invested || cell.build_cost || gs.build_cost) + upgradeCost;
  player.cash -= upgradeCost;
  cell.level = previousLevel + 1;
  cell.total_invested = invested;
  cell.build_cost = invested;
  return {
    mode: "upgrade", is_upgrade: true, is_buyout: false,
    cell_index: cellIndex, owner_user_id: player.user_id, owner_name: player.name,
    planet_color: player.planet_color, build_cost: upgradeCost,
    total_invested: invested, level: cell.level, previous_level: previousLevel,
  };
}

function getAdjacentChainInfo(gs, cellIndex, ownerUserId) {
  const { size, special } = boardLayout(gs?.map_config?.board_path);
  const idx = Number(cellIndex);
  const uid = Number(ownerUserId);
  if (!gs?.cellStates || !uid || special.has(idx)) {
    return { chainLen: 1, comboMult: 1.0, comboBonusPercent: 0 };
  }

  let left = 0;
  for (let step = 1; step < size; step++) {
    const ni = (idx - step + size) % size;
    if (special.has(ni)) break;
    const c = gs.cellStates[ni];
    if (!c || Number(c.owner_user_id) !== uid) break;
    left++;
  }

  let right = 0;
  for (let step = 1; step < size; step++) {
    const ni = (idx + step) % size;
    if (special.has(ni)) break;
    const c = gs.cellStates[ni];
    if (!c || Number(c.owner_user_id) !== uid) break;
    right++;
  }

  const chainLen = 1 + left + right;
  const multipliers = gs.solo_duel ? [1, 1.25, 1.5, 2] : [1, 1.5, 2, 3];
  const comboMult = multipliers[Math.min(chainLen, 4) - 1];
  const comboBonusPercent = Math.round((comboMult - 1) * 100);
  return { chainLen, comboMult, comboBonusPercent };
}

function computeCellRent(gs, cellIndex, cell, overrideLevel = null, overrideOwnerId = null) {
  const baseRent = Math.floor((gs.bet_ecoin || 5000) * 3);
  const level = Math.max(1, Math.min(MAX_CELL_LEVEL, Number(overrideLevel ?? cell?.level ?? 1)));
  const ownerId = overrideOwnerId ?? cell?.owner_user_id;
  const levelMult = getLevelRentMultiplier(level);
  const taxMult =
    (cell?.rent_multiplier || 1) *
    (cell?.tax_multiplier_active && cell?.tax_multiplier ? Number(cell.tax_multiplier) : 1) *
    (cell?.value_bonus_mult || 1);
  const combo = getAdjacentChainInfo(gs, cellIndex, ownerId);
  const rawRent = Math.floor(baseRent * levelMult * combo.comboMult * taxMult);
  const rent = capSoloRent(gs, rawRent);
  return {
    rent,
    rawRent,
    baseRent,
    level,
    levelMult,
    taxMult,
    ...combo,
  };
}

export function capSoloRent(gs, amount) {
  return Math.floor(gs.solo_duel ? Math.min(amount, (gs.bet_ecoin || 5000) * SOLO_DUEL.rentCapFactor) : amount);
}

// Only surviving assets count. A team shares one score and one verdict.
export function scoreRollLimit(gs) {
  const teams = gs.match_mode === "team_2v2";
  const sides = new Map();
  for (const player of gs.players) {
    const id = Number(player.user_id);
    const key = teams ? player.team_id : id;
    if (!sides.has(key)) sides.set(key, {
      name: teams ? "Đội " + (Number(key) + 1) : player.name,
      members: [], cash: 0, invested: 0, score: 0,
    });
    const side = sides.get(key);
    side.members.push(id);
    side.cash += Number(player.cash) || 0;
    for (const cell of getOwnedCells(gs, id)) {
      side.invested += Math.max(0, Number(cell.total_invested ?? cell.build_cost) || 0);
    }
    side.score = side.cash + side.invested;
  }
  if (teams) {
    for (const player of gs.eliminated_players || []) {
      sides.get(player.team_id)?.members.push(Number(player.user_id));
    }
  }
  const scores = [...sides.values()].sort((a, b) => b.score - a.score);
  return { scores, draw: scores.length > 1 && scores[0].score === scores[1].score, drawMargin: null };
}

export function scoreSoloDuel(gs) {
  const debt = gs._pendingPrompt?.type === "debt" ? gs._pendingPrompt.data : null;
  const unpaid = Math.max(0, Number(debt?.required_rent) || 0);
  const scores = gs.players.map(player => {
    const user_id = Number(player.user_id);
    const cash = Number(player.cash) || 0;
    const rent_due = Number(debt?.payer_user_id) === user_id ? unpaid : 0;
    const rent_owed = Number(debt?.owner_user_id) === user_id ? unpaid : 0;
    let invested = 0;
    let permanentRent = 0;
    for (const cell of getOwnedCells(gs, user_id)) {
      invested += Math.max(0, Number(cell.total_invested ?? cell.build_cost) || 0);
      // Level and adjacent ownership count. Temporary rent effects only affect rent paid in play.
      permanentRent += computeCellRent(gs, cell.cell_index, { owner_user_id: user_id, level: cell.level }).rent;
    }
    const control = Math.floor(permanentRent * SOLO_DUEL.controlRentWeight);
    return { user_id, name: player.name, cash, invested, control, rent_due, rent_owed,
      score: cash + invested + control + rent_owed - rent_due };
  }).sort((a, b) => b.score - a.score);
  const startingCash = gs.starting_cash ?? (gs.bet_ecoin || 5000) * SOLO_DUEL.startingCashFactor;
  const drawMargin = Math.floor(startingCash * SOLO_DUEL.drawMarginRate);
  const draw = scores.length === 2 && scores[0].score - scores[1].score <= drawMargin;
  return { scores, draw, drawMargin };
}

function getBuyoutCost(gs, cell) {
  const invested = Number(cell?.total_invested || cell?.build_cost || gs.build_cost || 0);
  return Math.floor(invested * 1.4);
}

// server.js – bổ sung vào game state
// Mỗi player có thêm:
//   pending_tarot_effect: null | { type, params, used }
//   extra_roll_queued: bool
//   rent_refund_pending: bool
//   steal_pending: { active, targetUserIds, percent }

// Hàm xử lý thẻ mở rộng

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Xác định team_id dựa theo slot_index trong chế độ team_2v2.
 * slot 0,1 => team 0  |  slot 2,3 => team 1
 */
function resolveTeamId(match_mode, slot_index) {
  if (match_mode !== "team_2v2") return null;
  return slot_index <= 1 ? 0 : 1;
}

/** Kiểm tra hai user_id có cùng team không (chỉ có nghĩa trong team_2v2) */
function isSameTeam(gs, userIdA, userIdB) {
  if (!gs.match_mode || gs.match_mode !== "team_2v2") return false;
  const a = gs.players.find(p => Number(p.user_id) === Number(userIdA));
  const b = gs.players.find(p => Number(p.user_id) === Number(userIdB));
  if (!a || !b) return false;
  return a.team_id === b.team_id && a.team_id !== null;
}

/** Lấy danh sách user_id là đối thủ thật (khác team) của cur */
function getRealEnemyIds(gs, curUserId) {
  return gs.players
    .filter(p => Number(p.user_id) !== Number(curUserId) && !isSameTeam(gs, curUserId, p.user_id))
    .map(p => p.user_id);
}

/** Khởi tạo game state */

export {
  getEnemies,
  getTargetEnemy,
  getOwnedCells,
  getTargetEnemyCell,
  getLevelRentMultiplier,
  getPropertyActionCost,
  hasUnlockedLevelTwo,
  applyPlanetUpgrade,
  getAdjacentChainInfo,
  computeCellRent,
  getBuyoutCost,
  shuffle,
  resolveTeamId,
  isSameTeam,
  getRealEnemyIds,
};
