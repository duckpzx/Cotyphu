import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { setImmediate as tick } from "node:timers/promises";
import db from "../src/server/config/db.js";
import roomRepo from "../src/server/repositories/room.repo.js";
import userRepo from "../src/server/repositories/user.repo.js";
import roomService from "../src/server/services/room.service.js";
import rankSeason from "../src/server/services/rankSeason.service.js";
import { createRoomMatchmaking } from "../src/server/game/roomMatchmaking.js";
import { createTurnSettlementEngine } from "../src/server/game/turnSettlementEngine.js";
import { registerGameplaySkillEvents } from "../src/server/socket/gameplaySkills.socket.js";
import { scoreRollLimit } from "../src/server/game/propertyMath.js";

const filter = { match_mode: "solo_2", bets: [5000, 20000], roll_limit: 24 };
const publicRoom = { id: 42, host_user_id: 9, room_type: "pho_thong", match_mode: "solo_2",
  max_players: 2, bet_ecoin: 20000, room_status: "waiting", is_private: 0, roll_limit: 24 };

test("create accepts legacy rooms and allowed limits only", async t => {
  let row;
  t.mock.method(roomRepo, "createRoom", async data => { row = data; return 1; });
  t.mock.method(roomRepo, "getRoomById", async () => row);
  for (const roll_limit of [undefined, 24, 36, 48]) {
    const result = await roomService.createRoom({ ...publicRoom, roll_limit });
    assert.equal(result.room.roll_limit, roll_limit ?? 0);
  }
  for (const roll_limit of [-1, 1, 18, "36", {}, 99]) {
    assert.equal((await roomService.createRoom({ ...publicRoom, roll_limit })).success, false);
  }
});

function lobby(t, rooms) {
  const sockets = new Map();
  const adapter = { rooms: new Map() };
  const queue = createRoomMatchmaking({ io: { sockets: { sockets, adapter } }, gameStates: {} });
  t.mock.method(userRepo, "findById", async () => ({ ecoin: 50000 }));
  t.mock.method(roomRepo, "getVisibleRooms", async () => rooms);
  const create = t.mock.method(roomService, "createRoom", async data => ({
    success: true, room: { ...publicRoom, ...data, id: 57 },
  }));
  const join = uid => {
    const s = Object.assign(new EventEmitter(), { id: String(uid), user_id: uid, connected: true });
    sockets.set(s.id, s);
    s.on("room:found", data => s.room = data.room);
    s.on("room:search_error", data => s.error = data.message);
    queue.attach(s);
    return s;
  };
  for (const r of rooms) adapter.rooms.set("room_" + r.id, new Set([join(r.host_user_id).id]));
  return { join, create, queue };
}

test("only a matching, public, waiting room can be reserved once", async t => {
  const { join, queue } = lobby(t, [
    { ...publicRoom, id: 11, is_private: 1 }, { ...publicRoom, id: 12, roll_limit: 0 },
    { ...publicRoom, id: 13, match_mode: "solo_3" }, { ...publicRoom, id: 14, bet_ecoin: 50000 },
    { ...publicRoom, id: 15, room_status: "playing" }, publicRoom,
  ]);
  const a = join(1);
  a.emit("room:search", filter);
  await tick();
  assert.equal(a.room.id, 42);
  assert.equal(queue.freeSeats(publicRoom, 2), 0);
  assert.equal(queue.freeSeats(publicRoom, 1), 1);
});

test("queue respects cancellation, balance, mode, rule and common stake", async t => {
  const { join, create } = lobby(t, []);
  const [a, b, c, d, e] = [1, 2, 3, 4, 5].map(join);
  a.emit("room:search", filter);
  a.emit("room:search_cancel");
  b.emit("room:search", { ...filter, bets: [500000] });
  await tick();
  assert.ok(b.error);
  c.emit("room:search", { ...filter, roll_limit: 36 });
  await tick();
  d.emit("room:search", filter);
  await tick();
  assert.equal(create.mock.callCount(), 0);
  e.emit("room:search", { ...filter, bets: [20000, 50000] });
  await tick();
  assert.equal(create.mock.callCount(), 1);
  assert.equal(d.room.id, e.room.id);
  assert.equal(e.room.bet_ecoin, 20000);
  assert.equal(e.room.roll_limit, 24);
  assert.equal(a.room || c.room, undefined);
  c.emit("disconnect");
});

function setup(t, count = 2) {
  const players = Array.from({ length: count }, (_, i) => ({
    user_id: i+1, name: "P"+(i+1), cash: 10000, team_id: Math.floor(i/2), index: 0,
  }));
  const gs = { players, room_id: 77, participant_ids: players.map(p => p.user_id), phase: "IDLE",
    match_mode: count === 4 ? "team_2v2" : "solo_" + count, cellStates: {}, bet_ecoin: 5000,
    turn_number: 19, current_turn_index: 0, roll_count: 23, roll_limit: 24 };
  const io = new EventEmitter();
  io.to = () => io;
  const noop = () => {};
  const ctx = { io, gameStates: { 77: gs }, armRollWatchdog: noop, clearTurnAfkTimer: noop,
    clearRoomBotTimers: noop, reclaimControlFromAfkBot: noop, emitTarotState: noop,
    emitCharSkillState: noop, addCharEnergy: noop, startTurnAfkTimer: noop,
    clearRollWatchdog: noop, clearDebtTimer: noop, clearBotActionTimer: noop };
  Object.assign(ctx, createTurnSettlementEngine(ctx));
  const socket = Object.assign(new EventEmitter(), { user_id: 1 });
  registerGameplaySkillEvents(socket, ctx);
  t.mock.method(db, "query", async () => [[]]);
  t.mock.method(rankSeason, "recordMatch", async () => ({}));
  const results = [];
  io.on("game:game_over", data => results.push(data));
  return { socket, gs, ctx, results };
}

test("last double counts once, waits for settlement and cannot grant another roll", async t => {
  const { socket, gs, ctx, results } = setup(t);
  t.mock.method(Math, "random", () => 0);
  gs.players[0].extra_roll_queued = true;
  let dice;
  ctx.io.on("game:dice_result", data => dice = data);
  socket.emit("game:roll", { room_id: 77 });
  socket.emit("game:roll", { room_id: 77 });
  assert.equal(gs.roll_count, 24);
  assert.equal(dice.roll_count, 24);
  assert.equal(dice.extra_turn, false);
  assert.equal(results.length, 0);
  gs.cellStates[5] = { owner_user_id: 2, total_invested: 20000, build_cost: 5000 };
  ctx.endTurn(77);
  ctx.endTurn(77);
  await tick();
  assert.equal(results.length, 1);
  assert.equal(results[0].reason, "roll_limit");
  assert.deepEqual(results[0].winner_ids, [2]);
  assert.equal(results[0].scores[0].score, 30000);
});

test("24 accepted rolls span bonus and skipped turns, without a 24-turn cutoff", async t => {
  const { socket, gs, ctx, results } = setup(t, 3);
  gs.roll_count = 0;
  gs.turn_number = 1;
  gs.players[1].skip_next_turn = 1;
  gs.players[0].extra_roll_queued = true;
  t.mock.method(Math, "random", () => 0.4);
  for (let i = 1; i <= 24; i++) {
    socket.user_id = ctx.getCurrentTurnPlayer(77).user_id;
    socket.emit("game:roll", { room_id: 77 });
    assert.equal(gs.roll_count, i);
    assert.equal(results.length, 0);
    gs.phase = "RESOLVING";
    ctx.endTurn(77);
    if (i === 1) assert.equal(gs.turn_number, 1);
    if (i === 2) assert.equal(gs.current_turn_index, 2);
  }
  await tick();
  assert.equal(results.length, 1);
  assert.equal(results[0].roll_count, 24);
});

test("three-way draw never charges stakes", async t => {
  const { gs, ctx, results } = setup(t, 3);
  gs.roll_count = 24;
  ctx.endTurn(77);
  await tick();
  assert.ok(results[0].draw);
  assert.equal(results[0].win_amount, 0);
  assert.ok(results[0].players_summary.every(p => p.ecoin_delta === 0));
  assert.ok(!db.query.mock.calls.some(c => c.arguments[0].includes("SET ecoin")));
});

test("team score includes surviving assets only and shares the pot", async t => {
  const { gs, ctx, results } = setup(t, 4);
  gs.eliminated_players = [gs.players.pop()];
  gs.cellStates[3] = { owner_user_id: 3, build_cost: 15000 };
  gs.roll_count = 24;
  assert.equal(scoreRollLimit(gs).scores[0].score, 25000);
  ctx.endTurn(77);
  await tick();
  assert.deepEqual(results[0].winner_ids, [3, 4]);
  assert.equal(results[0].win_amount, 5000);
  assert.equal(results[0].players_summary.length, 4);
});
