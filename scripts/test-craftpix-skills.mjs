import assert from "node:assert/strict";
import test from "node:test";
import { CRAFTPIX_SKILLS } from "../src/shared/craftpixSkills.js";
import { TOTAL_CELLS } from "../src/server/game/constants.js";
import { createCharacterSkillEngine } from "../src/server/game/characterSkillEngine.js";
import { resumeFateChoice } from "../src/server/game/fateChoice.js";
import { createTurnSettlementEngine } from "../src/server/game/turnSettlementEngine.js";
import { registerGameplaySkillEvents } from "../src/server/socket/gameplaySkills.socket.js";
import { registerGameplayEconomyEvents } from "../src/server/socket/gameplayEconomy.socket.js";
import { registerGameplayMovementEvents } from "../src/server/socket/gameplayMovement.socket.js";

function player(id, character, extra = {}) {
  const { passive, active } = CRAFTPIX_SKILLS[character] || {};
  const skill = typeof character === "string" ? {
    passive_name: passive.name, passive_type: passive.type, passive_value: passive.value,
    active_name: active.name, active_type: active.type, active_value: active.value,
    energy_cost: 100, fx_type: active.fx,
  } : { active_name: character.active_type, energy_cost: 100, ...character };
  return { user_id: id, socket_id: `s${id}`, name: `P${id}`, index: 0, cash: 10000, energy: 100, skill, ...extra };
}

function setup(...players) {
  const roomId = 96;
  const gs = { players, turn_number: 4, phase: "IDLE", cellStates: {}, build_cost: 1000, bet_ecoin: 100 };
  const sent = [];
  const broadcast = { to: () => broadcast, emit: (event, data) => sent.push({ event, data }) };
  const noop = () => {};
  const ctx = {
    io: broadcast, gameStates: { [roomId]: gs }, getCurrentTurnPlayer: () => gs.current || players[0],
    emitGameStateSync: noop, emitTarotState: noop, clearTurnAfkTimer: noop, startTurnAfkTimer: noop,
    reclaimControlFromAfkBot: noop, scheduleBotWalkAndMoveDone: noop, clearRollWatchdog: noop,
    armRollWatchdog: (_room, _turn, _owner, target) => { gs._pendingMoveTarget = target; },
    endTurn: noop,
  };
  Object.assign(ctx, createCharacterSkillEngine(ctx));
  function makeSocket(owner) {
    const handlers = new Map();
    const socket = {
      id: owner.socket_id, user_id: owner.user_id,
      on: (event, callback) => handlers.set(event, callback),
      emit: broadcast.emit,
      send: (event, data = {}) => handlers.get(event)({ room_id: roomId, turn_number: gs.turn_number, ...data }),
    };
    registerGameplaySkillEvents(socket, ctx);
    registerGameplayEconomyEvents(socket, ctx);
    registerGameplayMovementEvents(socket, ctx);
    return socket;
  }
  return { gs, ctx, sent, sockets: players.map(makeSocket) };
}

test("Solo active skill requires both full rage and two completed personal recharge turns", () => {
  const caster = player(1, { active_type: "dice_bias" }, { solo_duel: true });
  const other = player(2, {});
  const { gs, sent, sockets: [socket] } = setup(caster, other);
  gs.solo_duel = true;
  const cast = () => socket.send("game:use_char_skill", { bias: "low" });
  cast();
  assert.equal(caster.energy, 0);
  const firstTurn = gs.turn_number;
  for (const turnsLater of [2, 4, 6]) {
    gs.turn_number = firstTurn + turnsLater;
    caster.energy = 100;
    caster.used_skill_this_turn = false;
    cast();
    assert.equal(caster.energy, turnsLater === 6 ? 0 : 100);
  }
  assert.equal(sent.filter(packet => packet.event === "game:char_skill_used").length, 2);
});

test("Luyện Kim Sư only upgrades a valid owned Lv1 after unlock and consumes cash and Nộ once", () => {
  const alchemist = player(1, "Bloody_Alchemist", { passive_active_turns: 2 });
  const { gs, sent, sockets: [socket] } = setup(alchemist);
  gs.cellStates[1] = { owner_user_id: 1, level: 1, total_invested: 1000 };
  gs.cellStates[2] = { owner_user_id: 2, level: 1, total_invested: 1000 };
  socket.send("game:use_char_skill", { target_cell_index: 1 });
  assert.equal(alchemist.energy, 100);
  alchemist.laps = 1;
  socket.send("game:use_char_skill", { target_cell_index: 2 });
  socket.send("game:use_char_skill", { target_cell_index: 0 });
  alchemist.cash = 799;
  socket.send("game:use_char_skill", { target_cell_index: 1 });
  assert.equal(alchemist.energy, 100);
  assert.equal(gs.cellStates[1].level, 1);
  alchemist.cash = 1000;
  socket.send("game:use_char_skill", { target_cell_index: 1 });
  socket.send("game:use_char_skill", { target_cell_index: 1 });
  assert.equal(alchemist.cash, 200);
  assert.equal(alchemist.energy, 0);
  assert.equal(alchemist.passive_active_turns, 2);
  assert.equal(gs.cellStates[1].level, 2);
  assert.equal(gs.cellStates[1].total_invested, 1800);
  assert.equal(sent.filter(e => e.event === "game:cell_built").length, 1);
});

test("passive Nộ is awarded once on a paid build or a correct quiz answer", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const alchemist = player(1, "Bloody_Alchemist", { energy: 30 });
  const seer = player(2, "Seer", { energy: 35 });
  const { gs, sockets: [build, quiz] } = setup(alchemist, seer);
  build.send("game:use_char_passive");
  gs.phase = "RESOLVING";
  gs._pendingPrompt = { type: "build", user_id: 1, data: { cell_index: 1 } };
  build.send("game:build_response", { cell_index: 2, accept: true });
  assert.equal(alchemist.energy, 30);
  build.send("game:build_response", { cell_index: 1, accept: true });
  build.send("game:build_response", { cell_index: 1, accept: true });
  assert.equal(alchemist.energy, 55);
  assert.equal(gs.cellStates[1].level, 1);
  assert.equal(alchemist.passive_cooldown_left, 3);

  gs.current = seer;
  gs.phase = "IDLE";
  quiz.send("game:use_char_passive");
  gs.phase = "QUIZ";
  gs.currentQuiz = { user_id: 2, question: { correct: 1 } };
  quiz.send("game:quiz_answer", { answer: 1 });
  quiz.send("game:quiz_answer", { answer: 1 });
  assert.equal(seer.energy, 50);
  assert.equal(seer.passive_cooldown_left, 3);
});

test("Ngã Rẽ keeps dice faces and doubles, rejects invalid choices, and resumes after reconnect", t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 10000 });
  t.mock.method(Math, "random", () => 0.99);
  const seer = player(1, "Seer", { index: TOTAL_CELLS - 2 });
  const { gs, sent, sockets: [socket, enemy] } = setup(seer, player(2, {}));
  socket.send("game:use_char_skill");
  socket.send("game:roll");
  assert.equal(gs.phase, "FATE_CHOICE");
  const roll = sent.find(e => e.event === "game:dice_result").data;
  assert.deepEqual([roll.dice1, roll.dice2, roll.extra_turn], [6, 6, true]);
  socket.send("game:move_done", { cell_index: 12 });
  enemy.send("game:fate_ready");
  assert.equal(gs.fateChoice.deadline, null);
  socket.send("game:fate_ready");
  assert.equal(gs.fateChoice.deadline, 15000);
  t.mock.timers.tick(2000);
  socket.send("game:fate_ready");
  resumeFateChoice(socket, gs);
  assert.equal(sent.at(-1).data.deadline, 15000);
  socket.send("game:fate_select", { cell_index: 12 });
  enemy.send("game:fate_select", { cell_index: 9 });
  assert.equal(gs.phase, "FATE_CHOICE");
  socket.send("game:fate_select", { cell_index: 9 });
  socket.send("game:fate_select", { cell_index: 10 });
  assert.equal(gs.fateMove.steps, 11);
  assert.equal(gs._pendingMoveTarget, 9);
  socket.send("game:move_done", { cell_index: 10 });
  assert.equal(seer.index, TOTAL_CELLS - 2);
  resumeFateChoice(socket, gs);
  assert.equal(sent.at(-1).data.cell_index, 9);
});

test("Ngã Rẽ walks the full roll when nobody acknowledges the dice or makes a choice", t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 10000 });
  t.mock.method(Math, "random", () => 0.3);
  const { gs, sockets: [socket] } = setup(player(1, "Seer"));
  socket.send("game:use_char_skill");
  socket.send("game:roll");
  t.mock.timers.tick(4000);
  assert.equal(gs.fateChoice.deadline, 19000);
  t.mock.timers.tick(5000);
  assert.equal(gs.fateMove.steps, 4);
  assert.equal(gs._pendingMoveTarget, 4);
});

test("Kiên Định reduces a forced retreat once and applies the normal cooldown", t => {
  t.mock.method(Math, "random", () => 0.9);
  const valkyrie = player(1, "Valkyrie", { index: 10 });
  const enemy = player(2, { active_type: "push_back_enemy" });
  const { gs, sent, sockets: [self, attacker] } = setup(valkyrie, enemy);
  self.send("game:use_char_passive");
  gs.current = enemy;
  attacker.send("game:use_char_skill", { target_user_id: 1 });
  assert.equal(valkyrie.index, 9);
  assert.equal(valkyrie.passive_cooldown_left, 3);
  assert.equal(sent.find(e => e.event === "playerMoved").data.steps, 1);
  const passive = sent.find(e => e.event === "game:char_passive_triggered" && e.data.phase === "triggered").data;
  assert.equal(passive.passive_type, "stand_ground");
  assert.equal(passive.unit, "steps");
  assert.equal(passive.amount, 2);
  assert.equal(sent.find(e => e.event === "game:char_skill_used").data.visual_steps, 1);
});

test("Khiên Hộ Tống targets an ally, cures one effect, blocks one effect, and expires at the next turn", () => {
  const valkyrie = player(1, "Valkyrie", { team_id: 1 });
  const ally = player(2, {}, { team_id: 1, cursed_turns: 2, soul_mark_turns: 2 });
  const enemy = player(3, { active_type: "soul_mark" }, { team_id: 2 });
  const { gs, ctx, sent, sockets: [self, , attacker] } = setup(valkyrie, ally, enemy);
  gs.match_mode = "team_2v2";
  self.send("game:use_char_skill", { target_user_id: 3 });
  assert.equal(valkyrie.energy, 100);
  self.send("game:use_char_skill", { target_user_id: 2 });
  assert.equal(ally.cursed_turns, 0);
  assert.equal(ally.soul_mark_turns, 2);
  assert.equal(sent.find(e => e.event === "game:char_skill_used").data.visual_outcome, "cleansed");

  ally.soul_mark_turns = 0;
  valkyrie.energy = 100;
  valkyrie.used_skill_this_turn = false;
  self.send("game:use_char_skill", { target_user_id: 2 });
  assert.equal(ally.escort_shield, true);
  gs.current = enemy;
  attacker.send("game:use_char_skill", { target_user_id: 2 });
  assert.equal(ally.escort_shield, false);
  assert.equal(ally.soul_mark_turns, 0);
  assert.equal(sent.filter(e => e.event === "game:char_skill_used").at(-1).data.visual_outcome, "blocked");
  assert.equal(sent.find(e => e.event === "game:char_skill_fx").data.target_user_id, 2);
  enemy.used_skill_this_turn = false;
  enemy.energy = 100;
  attacker.send("game:use_char_skill", { target_user_id: 2 });
  assert.equal(ally.soul_mark_turns, 2);
  ally.escort_shield = true;
  createTurnSettlementEngine(ctx).resetTurnTarotFlags(ally);
  assert.equal(ally.escort_shield, false);
});

test("Khiên Hộ Tống blocks poison but the landing still charges normal rent", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const valkyrie = player(1, "Valkyrie");
  const enemy = player(2, { active_type: "poison_trap" });
  const { gs, sockets: [self] } = setup(valkyrie, enemy);
  gs.cellStates[2] = { owner_user_id: 2, level: 1 };
  gs.traps = { 2: { owner_user_id: 2, percent: 10 } };
  self.send("game:use_char_skill");
  gs.phase = "MOVING";
  self.send("game:move_done", { cell_index: 2 });
  assert.equal(valkyrie.escort_shield, false);
  assert.equal(valkyrie.cash, 9700);
  assert.equal(enemy.cash, 10300);
  assert.equal(gs.traps[2], undefined);
});
