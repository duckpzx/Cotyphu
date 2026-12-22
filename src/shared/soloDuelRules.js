export const SOLO_DUEL = Object.freeze({
  matchMs: 15 * 60 * 1000,
  rollMs: 8000,
  propertyMs: 6000,
  debtMs: 12000,
  startingCashFactor: 18,
  startBonusFactor: 2,
  buildFactor: 4,
  upgradeFactor: 3.6,
  rentCapFactor: 11,
  controlRentWeight: 0.25,
  drawMarginRate: 0.1,
  startingEnergy: 25,
  skillCost: 100,
  skillRechargeTurns: 2,
  energyPerTurnCap: 25,
});

export function soloDuelClock(gs, now = Date.now()) {
  return gs.solo_duel && gs.match_deadline_at ? {
    remaining_ms: Math.max(0, gs.match_deadline_at - now),
  } : null;
}

