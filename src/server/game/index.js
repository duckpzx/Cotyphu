// =============================================================================
// src/server/game/index.js — Game Engine & Socket Runtime Container
// =============================================================================
import { createTarotEngine } from "./tarotEngine.js";
import { createCharacterSkillEngine } from "./characterSkillEngine.js";
import { createBotTurnRunner } from "./botTurnRunner.js";
import { createTurnSettlementEngine } from "./turnSettlementEngine.js";
import { registerGameplaySkillEvents } from "../socket/gameplaySkills.socket.js";
import { registerGameplayMovementEvents } from "../socket/gameplayMovement.socket.js";
import { registerGameplayEconomyEvents } from "../socket/gameplayEconomy.socket.js";
import { createLobbyRoomSockets } from "../socket/lobbyRoom.socket.js";
import { createQuickDuel } from "./quickDuel.js";

export function createGameRuntime({ io, players, gameStates, onlineUserSockets }) {
  const ctx = {
    io,
    players,
    gameStates,
    onlineUserSockets,
  };

  Object.assign(ctx, createTarotEngine(ctx));
  Object.assign(ctx, createCharacterSkillEngine(ctx));
  Object.assign(ctx, createBotTurnRunner(ctx));
  Object.assign(ctx, createTurnSettlementEngine(ctx));
  ctx.quickDuel = createQuickDuel(ctx);

  ctx.registerGameplayOnSocket = function registerGameplayOnSocket(socket) {
    registerGameplaySkillEvents(socket, ctx);
    registerGameplayMovementEvents(socket, ctx);
    registerGameplayEconomyEvents(socket, ctx);
  };

  const lobbyRoom = createLobbyRoomSockets(ctx);
  ctx.emitGameStateSync = lobbyRoom.emitGameStateSync;
  lobbyRoom.attachConnectionHandlers();

  return ctx;
}
