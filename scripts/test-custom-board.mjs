import assert from "node:assert/strict";
import test from "node:test";
import { boardLayout, drawChestEffect, validateBoardPath, validateChestWeights } from "../src/shared/boardLayout.js";
import { assetWorldsMethods } from "../src/server/services/assets/assetWorlds.service.js";
import { DEFAULT_BOARD_PATH } from "../src/server/services/assets/assetUploadHelpers.js";
import { getAdjacentChainInfo } from "../src/server/game/propertyMath.js";
import { registerGameplayMovementEvents } from "../src/server/socket/gameplayMovement.socket.js";
import { createTarotEngine } from "../src/server/game/tarotEngine.js";

function board48() {
  const roles = { 0: "start", 39: "chest", 44: "teacher", 27: "monster" };
  return Array.from({ length: 48 }, (_, i) => ({
    x: .12 + i % 8 * .1,
    y: .12 + Math.floor(i / 8) * .14,
    role: roles[i] || "land",
  }));
}

test("legacy map and a 48-cell map validate, with exactly four distinct special cells", () => {
  assert.deepEqual([...boardLayout(validateBoardPath(DEFAULT_BOARD_PATH)).special], [0, 9, 18, 28]);
  const path = validateBoardPath(board48());
  assert.equal(boardLayout(path).size, 48);
  assert.deepEqual([...boardLayout(path).special], [0, 39, 44, 27]);
  const invalid = board48();
  invalid[3].role = "chest";
  assert.throws(() => validateBoardPath(invalid), /Chỉ được đặt một ô/);
  invalid[3] = { ...invalid[4] };
  assert.throws(() => validateBoardPath(invalid), /trùng tọa độ/);
  invalid[3].x = .935;
  invalid[39].role = "land";
  assert.throws(() => validateBoardPath(invalid), /Cần đủ bốn ô/);
  assert.throws(() => validateChestWeights({ bonus_money: 0 }), /ít nhất một/);
  const odds = validateChestWeights({ move_plus_1: 3, bonus_money: 1 });
  assert.equal(drawChestEffect(odds, .74), "move_plus_1");
  assert.equal(drawChestEffect(odds, .75), "bonus_money");
});

test("map edits are read by new matches and old snapshots keep their own roles and weights", () => {
  let config = { active_map_id: "test-map", maps: [{
    id: "test-map", name: "48 ô", image_url: "/assets/custom/maps/test.webp",
    board_path: board48(), chest_weights: { bonus_money: 100 },
  }] };
  const service = { ...assetWorldsMethods, _readMapConfig: () => structuredClone(config), _writeMapConfig: next => { config = next; } };
  const snapshot = service.getActiveMapConfig();
  const changed = board48();
  [changed[39].role, changed[42].role] = [changed[42].role, changed[39].role];
  assert.equal(service.saveCustomMap({
    id: "test-map", name: "48 ô", board_path: changed, chest_weights: { go_to_teacher: 100 },
  }).success, true);
  const updated = service.getActiveMapConfig();
  assert.equal(boardLayout(snapshot.board_path).chest, 39);
  assert.equal(boardLayout(updated.board_path).chest, 42);
  assert.equal(drawChestEffect(snapshot.chest_weights), "bonus_money");
  assert.equal(drawChestEffect(updated.chest_weights), "go_to_teacher");
});

test("socket landing uses the configured chest and teacher indices beyond 36", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const player = { user_id: 1, index: 36, cash: 1000 };
  const state = {
    room_id: 8, phase: "MOVING", turn_number: 5, _pendingMoveTarget: 39, bet_ecoin: 5000, players: [player],
    cellStates: {}, map_config: { board_path: validateBoardPath(board48()), chest_weights: validateChestWeights({ go_to_teacher: 100 }) },
  };
  const handlers = {};
  const packets = [];
  const io = { to: () => io, emit: (event, payload) => packets.push({ event, payload }) };
  const socket = { user_id: 1, on: (event, callback) => { handlers[event] = callback; }, emit: io.emit };
  registerGameplayMovementEvents(socket, {
    io, gameStates: { 8: state }, getCurrentTurnPlayer: () => player,
    clearRollWatchdog: gs => { gs._pendingMoveTarget = null; },
    armRollWatchdog: (_room, _turn, _user, target) => { state._pendingMoveTarget = target; },
  });
  const move = cell_index => handlers["game:move_done"]({ room_id: 8, turn_number: 5, cell_index });
  move(9);
  assert.equal(player.index, 36);
  move(39);
  assert.equal(player.index, 39);
  assert.equal(state.phase, "MOVING");
  assert.equal(state._pendingMoveTarget, 44);
  assert.equal(packets.find(event => event.payload.type === "walk_to_cell").payload.steps, 5);
  assert.equal(packets.find(event => event.payload.type === "walk_to_cell").payload.dest_index, 44);
});

test("property chain counts cells beyond 36 and stops at the relocated chest", () => {
  const cellStates = Object.fromEntries([37, 38, 39, 40].map(index => [index, { owner_user_id: 1 }]));
  const state = { cellStates, map_config: { board_path: validateBoardPath(board48()) } };
  assert.equal(getAdjacentChainInfo(state, 38, 1).chainLen, 2);
  assert.equal(getAdjacentChainInfo(state, 40, 1).chainLen, 1);
});

test("a configurable Tarot can change actual cash and target a property on a long map", async () => {
  const packets = [];
  const io = { to: () => io, emit: (event, payload) => packets.push({ event, payload }) };
  const tarot = createTarotEngine({ io, emitGameStateSync() {} });
  const player = { user_id: 1, cash: 1000, name: "P1" };
  const state = { room_id: 8, starting_cash: 10000, players: [player], cellStates: { 45: { owner_user_id: 1 } } };
  assert.equal(await tarot.applyTarotEffect(state, player, { effect_type: "bonus_starting_cash_percent", effect_value: 17 }), true);
  assert.equal(player.cash, 2700);
  assert.equal(await tarot.applyTarotEffect(state, player, { effect_type: "protect_planet_turns" }, { target_cell_index: 45 }), true);
  assert.equal(state.cellStates[45].protected_turns, 3);
  assert.equal(packets.at(-1).payload.cell_index, 45);
});
