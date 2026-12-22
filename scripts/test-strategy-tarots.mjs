import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { STRATEGY_TAROTS } from "../src/shared/strategyTarots.js";
import { normalizeAbilityVfx } from "../src/shared/abilityVfx.js";
import { isQuickDuelEnabled } from "../src/server/game/quickDuel.js";
import { createTarotEngine } from "../src/server/game/tarotEngine.js";
import { tarotCooldownFor } from "../src/server/game/tarotHelpers.js";
import { registerGameplaySkillEvents } from "../src/server/socket/gameplaySkills.socket.js";
import { registerGameplayMovementEvents } from "../src/server/socket/gameplayMovement.socket.js";
import { registerGameplayEconomyEvents } from "../src/server/socket/gameplayEconomy.socket.js";

function fixture(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const player = { user_id: 1, name: "P1", cash: 10000, index: 0 };
  const enemy = { user_id: 2, name: "P2", cash: 10000, index: 0 };
  const gs = { room_id: 71, phase: "IDLE", players: [player, enemy], cellStates: {},
    bet_ecoin: 5000, build_cost: 25000, turn_number: 1, traps: {} };
  const socket = Object.assign(new EventEmitter(), { user_id: 1 });
  const io = new EventEmitter();
  io.to = () => io;
  const context = { gameStates: { 71: gs }, io, getCurrentTurnPlayer: () => player };
  const noop = () => {};
  for (const key of ["clearRollWatchdog", "reclaimControlFromAfkBot", "clearTurnAfkTimer",
    "armRollWatchdog", "emitTarotState", "emitCharSkillState", "addCharEnergy", "awardPassiveEnergy",
    "emitGameStateSync", "consumeEscortShield", "checkZombieRevive", "emitPassiveEffect", "endTurn"]) {
    context[key] = noop;
  }
  const engine = createTarotEngine(context);
  const cast = (id, cell) => engine.applyTarotEffect(gs, player, STRATEGY_TAROTS.find(card => card.id === id),
    { target_cell_index: cell });
  registerGameplaySkillEvents(socket, context);
  registerGameplayEconomyEvents(socket, context);
  registerGameplayMovementEvents(socket, context);
  return { gs, player, enemy, socket, io, cast, context };
}

test("an equipped card uses the match version and its configured LV2 cooldown", async t => {
  const { gs, player, socket, context, io } = fixture(t);
  const card = {
    id: 11, level: 2, name: "Thẻ nháp", effect_type: "tarot_build_coupon", cooldown_lv1: 7, cooldown_lv2: 5,
    fx_type: "arcane", fx_config: { color: "#c585ff", impact: "rune", particles: 0 },
  };
  let used;
  io.once("game:tarot_used", payload => { used = payload; });
  player.tarot_cards = [card];
  player.tarot_runtime = { 11: {} };
  context.getTarotByIdSafe = () => assert.fail("a snapshotted card must not reload the live catalog");
  context.applyTarotEffect = async (state, caster, def) => {
    assert.equal(state, gs);
    assert.equal(caster, player);
    assert.equal(def, card);
    return true;
  };
  socket.emit("game:use_tarot", { room_id: gs.room_id, tarot_id: card.id });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(player.tarot_runtime[11].cooldown_turns_left, 5);
  assert.equal(used.fx_type, "arcane");
  assert.deepEqual(used.fx_config, card.fx_config);
  assert.equal(tarotCooldownFor({ id: 11, cooldown_seconds: 5 }, 2), 3);
});

test("active skill sends its visual settings while consuming the configured rage", t => {
  const { gs, player, socket, io } = fixture(t);
  player.energy = 85;
  player.skill = { active_type: "escort_shield", energy_cost: 80, fx_type: "jade",
    fx_config: JSON.stringify({ impact: "dome", duration: 115, particles: 0 }) };
  let used;
  io.once("game:char_skill_used", payload => { used = payload; });
  socket.emit("game:use_char_skill", { room_id: gs.room_id });
  assert.equal(player.energy, 5);
  assert.equal(player.escort_shield, true);
  assert.deepEqual(used.fx_config, { impact: "dome", duration: 115, particles: 0 });
  assert.throws(() => normalizeAbilityVfx({ color: "red", scale: 500 }, { strict: true }), RangeError);
  assert.equal(normalizeAbilityVfx({ impact: "auto", scale: 100 }), null);
});

test("old quick duel stays disabled", () => {
  assert.equal(isQuickDuelEnabled(), false);
});

test("construction discount is consumed only after a successful build", async t => {
  const { gs, player, socket, cast } = fixture(t);
  assert.equal(await cast(11), true);
  gs.phase = "RESOLVING";
  gs._pendingPrompt = { type: "build", user_id: 1, data: { cell_index: 3 } };
  socket.emit("game:build_response", { room_id: 71, cell_index: 3, accept: true });
  assert.equal(gs.cellStates[3], undefined);
  assert.equal(player.strategy_tarot.tarot_build_coupon, true);
  player.cash = 25000;
  gs._pendingPrompt = { type: "build", user_id: 1, data: { cell_index: 3 } };
  socket.emit("game:build_response", { room_id: 71, cell_index: 3, accept: true });
  assert.equal(player.cash, 3750);
  assert.equal(gs.cellStates[3].total_invested, 21250);
  assert.equal(player.strategy_tarot.tarot_build_coupon, undefined);
});

test("shield consumes only once and removes an enemy poison trap", async t => {
  const { gs, player, socket, cast } = fixture(t);
  await cast(12);
  for (const cell of [1, 2]) {
    gs.phase = "ROLLING";
    gs.traps[cell] = { owner_user_id: 2, percent: 10 };
    socket.emit("game:move_done", { room_id: 71, cell_index: cell });
    assert.equal(gs.traps[cell], undefined);
    assert.equal(player.cash, cell === 1 ? 10000 : 9000);
  }
});

test("liquidation only sells own planets and pays 60% once", async t => {
  const { gs, player, enemy, cast } = fixture(t);
  gs.cellStates = {
    3: { owner_user_id: 1, total_invested: 22000 },
    4: { owner_user_id: 2, total_invested: 30000 },
  };
  assert.equal(await cast(13, 4), false);
  assert.equal(await cast(13, 3), true);
  assert.equal(await cast(13, 3), false);
  assert.equal(player.cash, 23200);
  assert.equal(enemy.cash, 10000);
});

test("balanced dice constrain just the next roll and count it as one roll", async t => {
  const { gs, player, socket, io, cast } = fixture(t);
  gs.roll_limit = 24;
  gs.roll_count = 0;
  await cast(14);
  t.mock.method(Math, "random", () => 0.999);
  const rolls = [];
  io.on("game:dice_result", data => rolls.push(data));
  socket.emit("game:roll", { room_id: 71 });
  assert.equal(rolls[0].dice, 10);
  assert.equal(rolls[0].extra_turn, false);
  gs.phase = "IDLE";
  socket.emit("game:roll", { room_id: 71 });
  assert.equal(rolls[1].dice, 12);
  assert.equal(gs.roll_count, 2);
  assert.equal(player.strategy_tarot.tarot_balanced_dice, undefined);
});

test("scholarship and ticket add only the promised bonuses", async t => {
  const { gs, player, socket, cast } = fixture(t);
  await cast(15);
  gs.phase = "QUIZ";
  gs.currentQuiz = { user_id: 1, question: { correct: 2 } };
  socket.emit("game:quiz_answer", { room_id: 71, answer: 2 });
  assert.equal(player.cash, 13500);
  assert.equal(player.strategy_tarot.tarot_scholarship, undefined);
  await cast(16);
  gs.phase = "ROLLING";
  player.index = 36;
  socket.emit("game:move_done", { room_id: 71, cell_index: 0 });
  assert.equal(player.cash, 38500);
  assert.equal(player.strategy_tarot.tarot_start_ticket, undefined);
});
