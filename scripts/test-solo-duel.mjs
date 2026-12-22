import assert from "node:assert/strict";
import test from "node:test";
import db from "../src/server/config/db.js";
import rankSeason from "../src/server/services/rankSeason.service.js";
import { SOLO_DUEL, soloDuelClock } from "../src/shared/soloDuelRules.js";
import { createBotTurnRunner } from "../src/server/game/botTurnRunner.js";
import { createCharacterSkillEngine } from "../src/server/game/characterSkillEngine.js";
import { createTurnSettlementEngine } from "../src/server/game/turnSettlementEngine.js";
import { capSoloRent, computeCellRent, getPropertyActionCost, scoreSoloDuel } from "../src/server/game/propertyMath.js";

function match() {
  return {
    room_id: 801, solo_duel: true, match_mode: "solo_2", bet_ecoin: 5000, build_cost: 20000,
    phase: "IDLE", turn_number: 35, current_turn_index: 0, participant_ids: [101, 102],
    players: [101, 102].map(user_id => ({
      user_id, name: `P${user_id}`, cash: 90000, energy: 25, solo_duel: true, skill: { energy_cost: 100 },
    })),
    cellStates: {},
  };
}

function setup(gs) {
  const packets = [];
  const io = { to: () => io, emit: (name, data) => packets.push({ name, data }) };
  const noop = () => {};
  const ctx = {
    io, gameStates: { [gs.room_id]: gs }, emitTarotState: noop, emitGameStateSync: noop,
    clearRoomBotTimers: noop, clearRollWatchdog: noop, clearDebtTimer: noop, clearBotActionTimer: noop,
    clearTurnAfkTimer: noop, startTurnAfkTimer: noop, scheduleBotTurn: noop,
    getCurrentTurnPlayer: () => gs.players[gs.current_turn_index],
  };
  Object.assign(ctx, createCharacterSkillEngine(ctx), createTurnSettlementEngine(ctx));
  return { ctx, packets };
}

test("Solo pricing, rent cap, and end score use the agreed numbers", () => {
  const gs = match();
  const [a, b] = gs.players;
  for (const i of [1, 2, 3, 4]) gs.cellStates[i] = {
    owner_user_id: a.user_id, level: 2, total_invested: 38000, tax_multiplier_active: true, tax_multiplier: 1.5,
  };
  assert.equal(getPropertyActionCost(gs, a, 1), 20000);
  assert.equal(getPropertyActionCost(gs, a, 2), 18000);
  const rent = computeCellRent(gs, 2, gs.cellStates[2]);
  assert.equal(rent.comboMult, 2);
  assert.equal(rent.rawRent, 90000);
  assert.equal(capSoloRent(gs, rent.rawRent), 55000);
  assert.equal(computeCellRent({ ...gs, solo_duel: false }, 2, gs.cellStates[2]).rent, 135000);
  gs._pendingPrompt = { type: "debt", data: { payer_user_id: b.user_id, owner_user_id: a.user_id, required_rent: 10000 } };
  const { scores, drawMargin } = scoreSoloDuel(gs);
  assert.equal(scores[0].control, 55000);
  assert.deepEqual(scores.map(s => s.score), [307000, 80000]);
  assert.equal(drawMargin, 9000);
});

test("equal portfolios and cash can be decided by a stronger chain of owned cells", () => {
  const gs = match();
  for (const [user, tiles] of [[101, [1, 2, 3, 4]], [102, [11, 13, 15, 17]]]) {
    for (const tile of tiles) gs.cellStates[tile] = { owner_user_id: user, level: 1, total_invested: 20000 };
  }
  const { scores, draw } = scoreSoloDuel(gs);
  assert.deepEqual(scores.map(s => s.invested), [80000, 80000]);
  assert.deepEqual(scores.map(s => s.control), [30000, 15000]);
  assert.equal(scores[0].user_id, 101);
  assert.equal(draw, false);
});

test("extra roll keeps the main turn, energy is capped, and a skipped turn can pass the old cap", async t => {
  const gs = match();
  const { ctx, packets } = setup(gs);
  const a = gs.players[0];
  a.extra_roll_queued = true;
  a.solo_rolled_turn = 35;
  ctx.addCharEnergy(a, 24);
  ctx.addCharEnergy(a, 12);
  assert.equal(a.energy, 50);
  ctx.endTurn(gs.room_id);
  assert.equal(gs.turn_number, 35);
  assert.equal(gs.players[0].energy, 50);
  assert.ok(packets.some(packet => packet.data?.is_extra_turn));
  gs.players[1].skip_next_turn = 1;
  const queries = [];
  t.mock.method(db, "query", async (sql, args) => { queries.push({ sql, args }); return [[]]; });
  t.mock.method(rankSeason, "recordMatch", async () => ({}));
  ctx.endTurn(gs.room_id);
  assert.equal(gs.turn_number, 37);
  assert.equal(packets.some(packet => packet.name === "game:game_over"), false);
  gs.players[0].cash += 9000;
  await ctx.handleGameOver(gs.room_id, gs, gs.participant_ids, "time_limit");
  await ctx.handleGameOver(gs.room_id, gs, gs.participant_ids, "time_limit");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(packets.filter(p => p.name === "game:game_over").length, 1);
  assert.equal(packets.find(p => p.name === "game:game_over").data.draw, true);
  assert.equal(queries.filter(q => /UPDATE users SET ecoin/.test(q.sql)).length, 0);
});

test("deadline is armed at ready, uses a shared reconnect clock, and scores the leader once", async t => {
  const gs = match();
  gs.phase = "LOADING";
  gs.players[1].cash -= 9001;
  const { ctx, packets } = setup(gs);
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 10000 });
  t.mock.method(db, "query", async () => [[]]);
  t.mock.method(rankSeason, "recordMatch", async () => ({}));
  Object.assign(ctx, createBotTurnRunner(ctx));
  ctx.startTurnAfkTimer = () => {};
  // The loading barrier calls the same method for both human and bot rooms.
  assert.equal(ctx.finalizeMatchLoading(gs.room_id), true);
  assert.equal(ctx.finalizeMatchLoading(gs.room_id), false);
  assert.equal(soloDuelClock(gs).remaining_ms, SOLO_DUEL.matchMs);
  t.mock.timers.tick(SOLO_DUEL.matchMs - 1000);
  assert.equal(soloDuelClock(gs).remaining_ms, 1000);
  t.mock.timers.tick(1000);
  await new Promise(resolve => setImmediate(resolve));
  const result = packets.find(p => p.name === "game:game_over").data;
  assert.equal(result.reason, "time_limit");
  assert.deepEqual(result.winner_ids, [101]);
  assert.equal(ctx.gameStates[gs.room_id], undefined);
});

test("a connected player's roll is dispatched at eight seconds without switching to BOT", t => {
  const gs = match();
  const { ctx } = setup(gs);
  const cur = gs.players[0];
  cur.socket_id = "connected";
  ctx.io.sockets = { sockets: new Map([[cur.socket_id, {}]]) };
  const actions = [];
  ctx.registerGameplayOnSocket = socket => socket.on("game:roll", () => actions.push(socket.roll_only));
  Object.assign(ctx, createBotTurnRunner(ctx));
  t.mock.timers.enable({ apis: ["setTimeout"] });
  ctx.startTurnAfkTimer(gs.room_id);
  t.mock.timers.tick(7999);
  assert.deepEqual(actions, []);
  t.mock.timers.tick(1);
  assert.deepEqual(actions, [true]);
  assert.equal(Boolean(cur.is_bot_controlled), false);
});

test("twelve second debt timeout resolves a human's outstanding rent once", t => {
  const gs = match();
  gs.phase = "RESOLVING";
  const [payer, owner] = gs.players;
  payer.cash = 1000;
  gs.cellStates[1] = { owner_user_id: payer.user_id, total_invested: 20000 };
  const debt = { payer_user_id: payer.user_id, owner_user_id: owner.user_id, required_rent: 10000 };
  gs._pendingPrompt = { type: "debt", user_id: payer.user_id, data: debt };
  const { ctx } = setup(gs);
  const actions = [];
  ctx.registerGameplayOnSocket = socket => socket.on("game:sell_and_pay_rent", data => {
    actions.push(data);
    gs._pendingPrompt = null;
  });
  Object.assign(ctx, createBotTurnRunner(ctx));
  t.mock.timers.enable({ apis: ["setTimeout"] });
  ctx.armDebtTimeout(gs.room_id, gs.turn_number, payer, debt);
  t.mock.timers.tick(11999);
  assert.equal(actions.length, 0);
  t.mock.timers.tick(2);
  t.mock.timers.tick(1);
  assert.equal(actions.length, 1);
  assert.equal(actions[0].total_sell_price, 12000);
});

test("the demo BOT route can load Solo rules and finish without wallet or history writes", async t => {
  const initial = match();
  const { ctx, packets } = setup(initial);
  const queries = [];
  t.mock.method(db, "query", async (sql, args) => { queries.push({ sql, args }); return [[]]; });
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 10000 });
  Object.assign(ctx, createBotTurnRunner(ctx), {
    normalizeTarotIds: () => [],
    getTarotCardsByIds: async () => [],
    buildTarotRuntime: () => ({}),
    getCharacterSkillForPlayer: async () => ({ energy_cost: 100 }),
  });
  const seats = initial.players.map((player, slot_index) => ({
    id: `demo-${player.user_id}`, user_id: player.user_id, player_name: player.name, skin_id: 2, slot_index,
  }));
  const gs = await ctx.initGameState(initial.room_id, seats, 5000, "solo_2", { demoMatch: true });
  assert.equal(gs.phase, "LOADING");
  assert.equal(gs.build_cost, 20000);
  assert.equal(gs.solo_duel, true);
  assert.equal(soloDuelClock(gs), null);
  for (const player of gs.players) {
    assert.equal(player.cash, 90000);
    assert.equal(player.skill.energy_cost, 100);
    assert.equal(player.energy, 25);
  }
  assert.equal(ctx.finalizeMatchLoading(gs.room_id), true);
  assert.equal(packets.find(p => p.name === "game:init").data.solo_duel.remaining_ms, SOLO_DUEL.matchMs);
  const initQueryCount = queries.length;
  gs.turn_number = 36;
  gs.players[0].cash += 20000;
  ctx.endTurn(gs.room_id);
  assert.equal(gs.turn_number, 37);
  assert.equal(packets.some(p => p.name === "game:game_over"), false);
  t.mock.timers.tick(SOLO_DUEL.matchMs);
  const result = packets.find(p => p.name === "game:game_over").data;
  assert.equal(result.reason, "time_limit");
  assert.equal(result.demo_match, true);
  assert.deepEqual(result.winner_ids, [gs.players[0].user_id]);
  assert.equal(queries.length, initQueryCount);
  assert.equal(ctx.gameStates[gs.room_id], undefined);
});
