// =============================================================================
// src/shared/skinPerks.js — Nguồn chân lý duy nhất cho ưu tiên theo bậc Trang phục
// Dùng chung cho Server (trận đấu) & Client (Cửa Hàng, Túi Đồ, HUD BoardScene)
// =============================================================================

export const BASE_PASSIVE_COOLDOWN = 3;
export const BASE_PASSIVE_DURATION = 2;
export const BASE_STARTING_ENERGY = 25;

export const SKIN_TIER_PERKS = {
  1: {
    skinNumber: 1,
    tier: "B",
    label: "Cơ Bản (B)",
    energyCostMult: 1.0,
    energyCostReductionPct: 0,
    passiveCooldownReduction: 0,
    passiveDurationBonus: 0,
    startingEnergy: 25,
    energyGainMult: 1.0,
    energyGainPct: 0,
  },
  2: {
    skinNumber: 2,
    tier: "S",
    label: "Tinh Anh (S)",
    energyCostMult: 0.85,
    energyCostReductionPct: 15,
    passiveCooldownReduction: 1,
    passiveDurationBonus: 0,
    startingEnergy: 35,
    energyGainMult: 1.15,
    energyGainPct: 15,
  },
  3: {
    skinNumber: 3,
    tier: "S+",
    label: "Huyền Thoại (S+)",
    energyCostMult: 0.70,
    energyCostReductionPct: 30,
    passiveCooldownReduction: 2,
    passiveDurationBonus: 1,
    startingEnergy: 45,
    energyGainMult: 1.30,
    energyGainPct: 30,
  },
};

export function normalizeSkinNumber(skinNumber) {
  const n = Number(skinNumber || 1);
  if (n >= 3) return 3;
  if (n === 2) return 2;
  return 1;
}

export function getSkinTierPerks(skinNumber = 1) {
  const n = normalizeSkinNumber(skinNumber);
  return SKIN_TIER_PERKS[n] || SKIN_TIER_PERKS[1];
}

/**
 * Áp dụng chỉ số ưu tiên của bậc trang phục lên đối tượng kỹ năng (không sửa object gốc).
 */
export function applySkinPerksToSkill(skill, skinNumber = 1) {
  if (!skill) return null;
  const perks = getSkinTierPerks(skinNumber);
  const baseEnergyCost = Math.max(20, Number(skill.base_energy_cost ?? skill.energy_cost ?? 100));
  const effectiveEnergyCost = Math.max(
    40,
    Math.round((baseEnergyCost * perks.energyCostMult) / 5) * 5
  );
  const effectivePassiveCd = Math.max(1, BASE_PASSIVE_COOLDOWN - perks.passiveCooldownReduction);
  const effectivePassiveDur = BASE_PASSIVE_DURATION + perks.passiveDurationBonus;

  return {
    ...skill,
    base_energy_cost: baseEnergyCost,
    energy_cost: effectiveEnergyCost,
    passive_cooldown_turns: effectivePassiveCd,
    passive_duration_turns: effectivePassiveDur,
    skin_tier: perks.tier,
    skin_number: perks.skinNumber,
    energy_gain_pct: perks.energyGainPct,
    starting_energy: perks.startingEnergy,
    energy_cost_reduction_pct: perks.energyCostReductionPct,
  };
}

/**
 * Tóm tắt ngắn gọn 1 dòng hiển thị ưu tiên trang phục ở Cửa Hàng / Túi Đồ / Tooltip.
 */
export function formatSkinPerksShort(skinNumber = 1, baseEnergyCost = 100) {
  const perks = getSkinTierPerks(skinNumber);
  const effCost = Math.max(40, Math.round((Number(baseEnergyCost || 100) * perks.energyCostMult) / 5) * 5);
  const effCd = Math.max(1, BASE_PASSIVE_COOLDOWN - perks.passiveCooldownReduction);
  const effDur = BASE_PASSIVE_DURATION + perks.passiveDurationBonus;
  if (perks.skinNumber <= 1) {
    return `Bậc B: ${effCost} Nộ • Hồi Nội tại ${effCd}L • Mở đầu ${perks.startingEnergy} Nộ`;
  }
  const durStr = effDur > BASE_PASSIVE_DURATION ? ` (${effDur}L hiệu lực)` : "";
  return `Ưu tiên ${perks.tier}: ${effCost} Nộ (-${perks.energyCostReductionPct}%) • Hồi ${effCd}L${durStr} • Tích Nộ +${perks.energyGainPct}% • Mở đầu ${perks.startingEnergy}`;
}
