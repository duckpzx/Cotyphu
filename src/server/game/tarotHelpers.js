// =============================================================================
// src/server/game/tarotHelpers.js — Hằng số & helper nâng cấp / cooldown Tarot
// =============================================================================
import db from "../config/db.js";
import { STRATEGY_TAROTS } from "../../shared/strategyTarots.js";

const TAROT_UPGRADE_BASE_COST = 10000;  // Nâng cấp thường: 10K Ecoin — tỷ lệ gốc 5%
const TAROT_HIGH_ECOIN_COST   = 80000;  // Nâng bằng Ecoin cao cấp: 80K Ecoin — tỷ lệ 45%
const TAROT_BASE_RATE         = 5;      // Tỷ lệ gốc 5%
const TAROT_ECOIN_MAX_RATE    = 45;     // Trần tối đa khi nâng bằng Ecoin là 45%
const TAROT_BOOK_BONUS        = 20;     // +20% mỗi quyển Sách Cổ May Mắn (duy nhất cách vượt >45% lên 100%)
const TAROT_PITY_STEP         = 5;      // Thất bại +5% tích lũy (không vượt trần 45% nếu không có Sách Cổ)
const TAROT_CRIT_CHANCE       = 0.10;
const TAROT_LUCK_TIERS = [
  { tier: 0, bonus: 0,  cost: 0 },
];
// cooldown (số lần tung xúc xắc) theo cấp thẻ — Lv1 chờ lâu hơn Lv2
const TAROT_LV1_COOLDOWN = { 1:6, 2:5, 3:5, 4:4, 5:5, 6:6, 7:7, 8:6, 9:5, 10:6,
  ...Object.fromEntries(STRATEGY_TAROTS.map(card => [card.id, card.cooldown_seconds])) };
const TAROT_LV2_COOLDOWN = { 1:3, 2:2, 3:3, 4:2, 5:2, 6:3, 7:4, 8:3, 9:2, 10:3,
  ...Object.fromEntries(STRATEGY_TAROTS.map(card => [card.id, card.levelTwo])) };
function tarotCooldownFor(card, level) {
  const upgraded = Number(level) >= 2;
  const legacy = upgraded ? TAROT_LV2_COOLDOWN : TAROT_LV1_COOLDOWN;
  const fallback = Number(card.cooldown_seconds ?? 0);
  return Number((upgraded ? card.cooldown_lv2 : card.cooldown_lv1) ?? legacy[card.id]
    ?? (upgraded && fallback > 0 ? Math.max(1, fallback - 2) : fallback));
}

function parseJsonCol(v) {
  if (!v) return {};
  if (typeof v === "string") { try { return JSON.parse(v); } catch { return {}; } }
  return v;
}

async function getUserTarotLevels(userId, reader = db) {
  const [rows] = await reader.query(
    "SELECT ecoin, tarot_levels, tarot_luck_pity FROM users WHERE id = ?", [userId]);
  if (!rows[0]) return null;
  return {
    ecoin: Number(rows[0].ecoin) || 0,
    levels: parseJsonCol(rows[0].tarot_levels),
    pity: parseJsonCol(rows[0].tarot_luck_pity),
  };
}

export {
  TAROT_UPGRADE_BASE_COST,
  TAROT_HIGH_ECOIN_COST,
  TAROT_BASE_RATE,
  TAROT_ECOIN_MAX_RATE,
  TAROT_BOOK_BONUS,
  TAROT_PITY_STEP,
  TAROT_CRIT_CHANCE,
  TAROT_LUCK_TIERS,
  TAROT_LV1_COOLDOWN,
  TAROT_LV2_COOLDOWN,
  tarotCooldownFor,
  parseJsonCol,
  getUserTarotLevels,
};
