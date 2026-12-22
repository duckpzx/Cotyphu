export const QUICK_DUEL = Object.freeze({
  turnsPerPlayer: 8,
  virtualBet: 5000,
  tarotLimit: 2,
  liquidationRate: 0.6,
});

export function planetLiquidationValue(cell) {
  return Math.floor(Math.max(0, Number(cell.total_invested ?? cell.build_cost) || 0) * QUICK_DUEL.liquidationRate);
}

export function scoreQuickDuel(players, cells) {
  const scores = players.map(player => {
    const cash = Number(player.cash) || 0;
    const liquidation = Object.values(cells || {})
      .filter(cell => Number(cell.owner_user_id) === Number(player.user_id))
      .reduce((total, cell) => total + planetLiquidationValue(cell), 0);
    return { user_id: Number(player.user_id), name: player.name, cash, liquidation, score: cash + liquidation };
  });
  return scores.sort((a, b) => b.score - a.score || b.cash - a.cash);
}
