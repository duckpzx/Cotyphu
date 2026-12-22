export const ROLL_LIMITS = Object.freeze([0, 24, 36, 48]);
export const ROOM_SEATS = Object.freeze({ solo_2: 2, solo_3: 3, solo_4: 4, team_2v2: 4 });
export const BET_TIERS = Object.freeze({
  5000: "pho_thong", 20000: "pho_thong", 50000: "tan_thu", 200000: "tan_thu",
  500000: "cao_thu", 1000000: "cao_thu", 5000000: "bac_thay",
});

export function roomMode(value) {
  return value === "team" ? "team_2v2" : "solo_" + value;
}

export function ruleName(limit) {
  return Number(limit) ? limit + " lần tung" : "Thường";
}

export function reachedRollLimit(gs) {
  return gs.roll_limit > 0 && gs.roll_count >= gs.roll_limit;
}

export function rollProgress(gs) {
  return { roll_limit: gs.roll_limit || 0, roll_count: gs.roll_count || 0 };
}
