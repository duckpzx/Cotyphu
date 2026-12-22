/**
 * vipTiers.js — Cấu hình dùng chung (Server & Client) cho Hệ Thống Cấp Đánh Giá (VIP / Tích Nạp)
 * 6 bậc: F -> E -> D -> C -> SS -> VIP
 * Dùng trực tiếp tọa độ 6 huy hiệu đã đo từ assets/ui/shared/item.png (308x188, có padding giữa các icon).
 */

export const VIP_BADGE_SHEET_PATH = "assets/ui/shared/item.png";
export const VIP_BADGE_SHEET_W = 308;
export const VIP_BADGE_SHEET_H = 188;

export const VIP_TIER_ORDER = ["F", "E", "D", "C", "SS", "VIP"];

export const VIP_TIERS = [
  {
    tier: "F",
    label: "Cấp F",
    title: "Thành Viên F",
    min_topup_vnd: 0,
    ecoin_win_bonus_pct: 5,
    exp_bonus_pct: 5,
    shop_discount_pct: 0,
    upgrade_rate_bonus_pct: 2,
    upgrade_cost_discount_pct: 0,
    chest_picks: 1,
    chest_no_empty: false,
    chest_reward_mult: 1.0,
    chest_tier: "standard",
    chest_desc: "Rương chuẩn cuối trận",
    milestone_reward: { ecoin: 30000, potions: 1 },
    sprite: { x: 235, y: 64, w: 65, h: 46 },
    accent: "#ea580c",
    nameColor: null,
  },
  {
    tier: "E",
    label: "Cấp E",
    title: "Thành Viên E",
    min_topup_vnd: 50000,
    ecoin_win_bonus_pct: 8,
    exp_bonus_pct: 10,
    shop_discount_pct: 3,
    upgrade_rate_bonus_pct: 4,
    upgrade_cost_discount_pct: 0,
    chest_picks: 1,
    chest_no_empty: false,
    chest_reward_mult: 1.0,
    chest_tier: "boost_potion_1",
    chest_desc: "Tăng nhẹ tỷ lệ ra Lọ Nâng Thẻ",
    milestone_reward: { ecoin: 80000, potions: 2 },
    sprite: { x: 159, y: 64, w: 64, h: 46 },
    accent: "#0d9488",
    nameColor: null,
  },
  {
    tier: "D",
    label: "Cấp D",
    title: "Thành Viên D",
    min_topup_vnd: 150000,
    ecoin_win_bonus_pct: 12,
    exp_bonus_pct: 15,
    shop_discount_pct: 5,
    upgrade_rate_bonus_pct: 6,
    upgrade_cost_discount_pct: 0,
    chest_picks: 1,
    chest_no_empty: false,
    chest_reward_mult: 1.0,
    chest_tier: "boost_potion_2",
    chest_desc: "Tăng tỷ lệ ra Lọ & Ecoin lớn",
    milestone_reward: { ecoin: 200000, potions: 3 },
    sprite: { x: 83, y: 64, w: 64, h: 46 },
    accent: "#2563eb",
    nameColor: null,
  },
  {
    tier: "C",
    label: "Cấp C",
    title: "Thành Viên C",
    min_topup_vnd: 300000,
    ecoin_win_bonus_pct: 16,
    exp_bonus_pct: 20,
    shop_discount_pct: 8,
    upgrade_rate_bonus_pct: 8,
    upgrade_cost_discount_pct: 10,
    chest_picks: 1,
    chest_no_empty: true,
    chest_reward_mult: 1.0,
    chest_tier: "no_empty",
    chest_desc: "Không trúng ô trống cuối trận",
    milestone_reward: { ecoin: 400000, potions: 5 },
    sprite: { x: 6, y: 64, w: 65, h: 46 },
    accent: "#64748b",
    nameColor: null,
  },
  {
    tier: "SS",
    label: "Cấp SS",
    title: "Siêu Cấp SS",
    min_topup_vnd: 700000,
    ecoin_win_bonus_pct: 22,
    exp_bonus_pct: 30,
    shop_discount_pct: 12,
    upgrade_rate_bonus_pct: 12,
    upgrade_cost_discount_pct: 15,
    chest_picks: 2,
    chest_no_empty: true,
    chest_reward_mult: 1.0,
    chest_tier: "double_pick",
    chest_desc: "Mở 2/3 rương cuối trận (không ô trống)",
    milestone_reward: { ecoin: 900000, potions: 8 },
    sprite: { x: 6, y: 122, w: 73, h: 48 },
    accent: "#f59e0b",
    nameColor: "#ffd700",
  },
  {
    tier: "VIP",
    label: "VIP",
    title: "Thượng Khách VIP",
    min_topup_vnd: 1500000,
    ecoin_win_bonus_pct: 30,
    exp_bonus_pct: 40,
    shop_discount_pct: 15,
    upgrade_rate_bonus_pct: 15,
    upgrade_cost_discount_pct: 20,
    chest_picks: 2,
    chest_no_empty: true,
    chest_reward_mult: 1.5,
    chest_tier: "vip_double_150",
    chest_desc: "Mở 2/3 rương + x1.5 giá trị phần thưởng",
    milestone_reward: { ecoin: 2000000, potions: 15 },
    sprite: { x: 91, y: 122, w: 77, h: 60 },
    accent: "#ec4899",
    nameColor: "#ffeb3b",
  },
];

export const VIP_TIER_MAP = Object.fromEntries(VIP_TIERS.map((t) => [t.tier, t]));

export const DEFAULT_VIP_PERKS = {
  tier: null,
  ecoin_win_bonus_pct: 0,
  exp_bonus_pct: 0,
  shop_discount_pct: 0,
  upgrade_rate_bonus_pct: 0,
  upgrade_cost_discount_pct: 0,
  chest_picks: 1,
  chest_no_empty: false,
  chest_reward_mult: 1.0,
  chest_tier: "standard",
  chest_desc: "Rương chuẩn cuối trận",
};

export function normalizeVipTier(tier) {
  if (!tier) return null;
  const key = String(tier).trim().toUpperCase();
  return VIP_TIER_MAP[key] ? key : null;
}

export function getVipTierIndex(tier) {
  const norm = normalizeVipTier(tier);
  return norm ? VIP_TIER_ORDER.indexOf(norm) : -1;
}

export function getVipTierByTopup(totalTopupVnd) {
  const vnd = Math.max(0, Math.floor(Number(totalTopupVnd) || 0));
  let matched = "F";
  for (const cfg of VIP_TIERS) {
    if (vnd >= cfg.min_topup_vnd) matched = cfg.tier;
  }
  return matched;
}

export function getVipTierConfig(tier) {
  const norm = normalizeVipTier(tier);
  return norm ? VIP_TIER_MAP[norm] : null;
}

export function getVipPerks(tier) {
  const cfg = getVipTierConfig(tier);
  return cfg ? { ...DEFAULT_VIP_PERKS, ...cfg } : { ...DEFAULT_VIP_PERKS };
}

export function getNextVipTier(totalTopupVnd) {
  const vnd = Math.max(0, Math.floor(Number(totalTopupVnd) || 0));
  for (const cfg of VIP_TIERS) {
    if (vnd < cfg.min_topup_vnd) return cfg;
  }
  return null;
}

export function getUnlockedVipTiers(totalTopupVnd) {
  const vnd = Math.max(0, Math.floor(Number(totalTopupVnd) || 0));
  return VIP_TIERS.filter((t) => vnd >= t.min_topup_vnd).map((t) => t.tier);
}

export function getClaimableVipTiers(totalTopupVnd, claimedTiers = []) {
  const claimedSet = new Set(Array.isArray(claimedTiers) ? claimedTiers.map((t) => normalizeVipTier(t)).filter(Boolean) : []);
  return getUnlockedVipTiers(totalTopupVnd).filter((t) => !claimedSet.has(t));
}

export function applyShopVipDiscount(originalPrice, vipTier) {
  const base = Math.max(0, Math.round(Number(originalPrice) || 0));
  if (base <= 0) return { original_price: 0, final_price: 0, discount_pct: 0, saved: 0 };
  const perks = getVipPerks(vipTier);
  const pct = Math.max(0, Math.min(50, Number(perks.shop_discount_pct) || 0));
  if (pct <= 0) return { original_price: base, final_price: base, discount_pct: 0, saved: 0 };
  const finalPrice = Math.max(0, Math.round(base * (100 - pct) / 100));
  return {
    original_price: base,
    final_price: finalPrice,
    discount_pct: pct,
    saved: base - finalPrice,
  };
}

export function formatVnd(amount) {
  return `${Math.max(0, Math.round(Number(amount) || 0)).toLocaleString("vi-VN")}đ`;
}
