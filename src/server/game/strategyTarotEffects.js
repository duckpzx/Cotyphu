import { planetLiquidationValue } from "../../shared/quickDuelRules.js";

const pendingEffects = new Set([
  "tarot_build_coupon",
  "tarot_safety_ward",
  "tarot_balanced_dice",
  "tarot_scholarship",
  "tarot_start_ticket",
]);

export function emitStrategyEffect(io, gs, player, type, details = {}) {
  io.to(`game_${gs.room_id}`).emit("game:skill_event", { type, user_id: player.user_id, ...details });
}

export function useStrategyTarot(io, gs, player, type, targetIndex) {
  if (pendingEffects.has(type)) {
    (player.strategy_tarot ??= {})[type] = true;
    emitStrategyEffect(io, gs, player, type);
    return true;
  }
  if (type !== "tarot_liquidation") return null;

  const index = Number(targetIndex);
  if (targetIndex == null || !Number.isInteger(index) || index < 0) return false;
  const cell = gs.cellStates[index];
  if (!cell || Number(cell.owner_user_id) !== Number(player.user_id)) return false;

  const proceeds = planetLiquidationValue(cell);
  if (proceeds <= 0) return false;
  player.cash += proceeds;
  delete gs.cellStates[index];
  io.to(`game_${gs.room_id}`).emit("game:cell_sold", {
    source: type, cell_index: index, seller_user_id: player.user_id,
    seller_name: player.name, seller_cash_after: player.cash, amount: proceeds,
  });
  emitStrategyEffect(io, gs, player, type, { cell_index: index, amount: proceeds });
  return true;
}

export function consumeStrategyTarot(player, type) {
  if (!player?.strategy_tarot?.[type]) return false;
  delete player.strategy_tarot[type];
  return true;
}
