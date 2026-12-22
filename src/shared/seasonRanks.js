export const SEASON_RANKS = Object.freeze([
  { id: "tapsu", name: "Tập Sự", minExp: 0, color: "#94a3b8" },
  { id: "thuonggia", name: "Thương Gia", minExp: 150, color: "#38bdf8" },
  { id: "trieuphu", name: "Triệu Phú", minExp: 400, color: "#c084fc" },
  { id: "typhu", name: "Tỷ Phú", minExp: 900, color: "#ffd700" },
  { id: "huyenthoai", name: "Huyền Thoại", minExp: 1800, color: "#ff667a" },
]);

export const SEASON_MATCH_EXP = Object.freeze({ win: 35, draw: 18, loss: 10 });

export function seasonRankProgress(value) {
  const exp = Math.max(0, Math.trunc(Number(value) || 0));
  const nextIndex = SEASON_RANKS.findIndex(tier => tier.minExp > exp);
  const next = nextIndex > 0 ? SEASON_RANKS[nextIndex] : null;
  const tier = SEASON_RANKS[nextIndex > 0 ? nextIndex - 1 : SEASON_RANKS.length - 1];
  return {
    exp,
    tier,
    next,
    remaining: next ? next.minExp - exp : 0,
    percent: next ? Math.floor((exp - tier.minExp) / (next.minExp - tier.minExp) * 100) : 100,
  };
}

export function seasonRankIcon(id) {
  return SEASON_RANKS.some(tier => tier.id === id) ? `/assets/ui/rating/ranks/${id}.png` : "";
}
