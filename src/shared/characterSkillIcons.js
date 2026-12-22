import { CRAFTPIX_SKILL_ICONS } from "./craftpixSkills.js";

const ICON_BY_TYPE = {
  start_bonus_percent: 35,
  build_discount_percent: 38,
  rent_bonus_percent: 20,
  rent_discount_percent: 16,
  touch_tax_percent: 48,
  revive_cash_percent: 4,
  siphon_rent_percent: 28,
  weaken_cell_rent: 27,
  dice_bias: 43,
  rent_shield: 19,
  push_back_enemy: 46,
  curse_enemy: 45,
  soul_mark: 49,
  poison_trap: 31,
  ...CRAFTPIX_SKILL_ICONS,
};

export const CHARACTER_SKILL_ICON_IDS = [...new Set(Object.values(ICON_BY_TYPE))];

export function getCharacterSkillIcon(type, slot) {
  return Object.hasOwn(ICON_BY_TYPE, type) ? ICON_BY_TYPE[type] : slot === "passive" ? 35 : 27;
}
