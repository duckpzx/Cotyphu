export const RANK_PODIUM_THEMES = {
  1: { color: 0xfbc569, text: "#ffe3a1", glow: "#ffb229", creature: "dragon", palette: "gold" },
  2: { color: 0xd59be9, text: "#efc8ff", glow: "#d786ff", creature: "phoenix", palette: "violet" },
  3: { color: 0x91e1e8, text: "#b9f4ff", glow: "#5bd8fe", creature: "turtle", palette: "azure" },
};

export const GUARDIAN_SHEET = Object.freeze({
  columns: 6, rows: 3, frameWidth: 208, frameHeight: 192, frames: 18,
});

export const RANKING_GUARDIANS = Object.freeze({
  dragon: { format: "webp", fps: 12 },
  phoenix: { format: "webp", fps: 14 },
  turtle: { format: "webp", fps: 10 },
  fox: { format: "png", fps: 12 },
  deer: { format: "png", fps: 12 },
  qilin: { format: "png", fps: 12 },
});

export function isRankingGuardian(id) {
  return typeof id === "string" && Object.hasOwn(RANKING_GUARDIANS, id);
}

export function rankingGuardianArt(creature, animated = false) {
  const stem = `assets/ui/rating/${creature}`;
  return animated ? `${stem}-flight.webp` : `${stem}.${RANKING_GUARDIANS[creature]?.format || "webp"}`;
}
