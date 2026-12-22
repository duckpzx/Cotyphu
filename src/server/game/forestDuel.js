import { randomInt } from "node:crypto";
import {
  FOREST_CELLS, FOREST_GOAL, FOREST_HAMMERS, FOREST_HOUSES,
  FOREST_LAYOUT_SECONDS, FOREST_QUIZ_ANIMATION_MS, FOREST_QUIZ_SECONDS,
  FOREST_ROLL_COOLDOWN_MS, FOREST_ROLL_SECONDS, FOREST_STEP_MS, FOREST_STRIKE_SECONDS,
} from "../../shared/forestDuelRules.js";

export function createForestDuel(players, now = Date.now(), questions = []) {
  return {
    version: 3, questions, phase: "build", turn: null, revision: 0, deadline: now + FOREST_ROLL_SECONDS * 1000,
    players: players.map(player => ({
      ...player, position: 0, houses: [], tried: [], revision: 0,
      rollDeadline: now + FOREST_ROLL_SECONDS * 1000, nextRollAt: now, lastRoll: null,
      quiz: null, quizCount: 0, streak: 0,
    })),
    event: null, result: null,
  };
}

function scheduleBuild(state, now) {
  const deadlines = state.players.map(player => player.quiz?.deadline ?? player.rollDeadline)
    .filter(deadline => deadline !== null);
  if (!deadlines.length) {
    state.phase = "layout";
    state.deadline = now + FOREST_LAYOUT_SECONDS * 1000;
    return;
  }
  state.deadline = Math.min(...deadlines);
}

export function upgradeForestDuel(state, now, questions) {
  if (state.version === 3) return;
  const oldVersion = state.version;
  state.version = 3;
  state.questions = questions;
  state.revision += 1;
  for (const player of state.players) {
    if (oldVersion !== 2) {
      player.revision = state.revision;
      player.nextRollAt = now;
      player.rollDeadline = player.position === FOREST_GOAL ? null : now + FOREST_ROLL_SECONDS * 1000;
      player.lastRoll = null;
    }
    player.quiz = null;
    player.quizCount = 0;
    player.streak = 0;
  }
  if (state.phase === "build") {
    state.turn = null;
    state.event = null;
    scheduleBuild(state, now);
  }
}

function roll(state, seat, now, random) {
  const die = random(1, 7);
  const player = state.players[seat];
  const from = player.position;
  player.position = Math.min(FOREST_GOAL, player.position + die);
  const landing = Math.min(player.position, FOREST_CELLS);
  const built = player.position > from && !player.houses.includes(landing) && player.houses.length < FOREST_HOUSES;
  if (built) player.houses.push(landing);
  player.revision += 1;
  player.lastRoll = { die, from, to: player.position, built, revision: player.revision };
  player.nextRollAt = now + FOREST_ROLL_COOLDOWN_MS;
  player.rollDeadline = player.position === FOREST_GOAL ? null : now + FOREST_ROLL_SECONDS * 1000;
  if (state.questions.length) {
    const index = (player.quizCount * 2 + seat) % state.questions.length;
    player.quizCount += 1;
    const travelTime = (player.position - from) * FOREST_STEP_MS;
    const deadline = now + FOREST_QUIZ_ANIMATION_MS + travelTime + FOREST_QUIZ_SECONDS * 1000;
    player.quiz = { index, key: player.quizCount, deadline };
    player.rollDeadline = null;
  }
  scheduleBuild(state, now);
}

function answerQuiz(state, seat, answer, now) {
  const player = state.players[seat];
  const opponent = state.players[1 - seat];
  const quiz = player.quiz;
  const question = state.questions[quiz.index];
  const correct = answer === question.correct;
  player.quiz = null;
  player.streak = correct ? player.streak + 1 : 0;
  const boost = correct ? Math.min(2, player.streak) : 0;
  player.quizResult = { key: quiz.key, correct, boost, expired: answer === null };
  player.revision += 1;
  if (player.position < FOREST_GOAL) player.rollDeadline = now + FOREST_ROLL_SECONDS * 1000;
  if (correct && opponent.position < FOREST_GOAL) {
    opponent.position = Math.min(FOREST_GOAL, opponent.position + boost);
    opponent.revision += 1;
    if (opponent.position === FOREST_GOAL) opponent.rollDeadline = null;
  }
  scheduleBuild(state, now);
}

function startStrikes(state, now, random) {
  for (const player of state.players) {
    const free = Array.from({ length: FOREST_CELLS }, (_, i) => i + 1)
      .filter(cell => !player.houses.includes(cell));
    while (player.houses.length < FOREST_HOUSES) {
      player.houses.push(free.splice(random(0, free.length), 1)[0]);
    }
  }
  state.phase = "strike";
  state.turn = random(0, 2);
  state.deadline = now + FOREST_STRIKE_SECONDS * 1000;
}

function strike(state, cell, now) {
  const attacker = state.players[state.turn];
  const defender = state.players[1 - state.turn];
  let outcome = "timeout";
  if (cell !== null) {
    const enemyIndex = defender.houses.indexOf(cell);
    const ownIndex = attacker.houses.indexOf(cell);
    if (enemyIndex >= 0) {
      defender.houses.splice(enemyIndex, 1);
      outcome = "enemy";
    } else if (ownIndex >= 0) {
      attacker.houses.splice(ownIndex, 1);
      outcome = "own";
    } else outcome = "empty";
  }
  attacker.tried.push(cell);
  state.event = { type: "strike", by: state.turn, cell, outcome, revision: state.revision + 1 };
  if (state.players.some(player => player.houses.length === 0)
    || state.players.every(player => player.tried.length >= FOREST_HAMMERS)) {
    const [a, b] = state.players.map(player => player.houses.length);
    state.result = { winner: a === b ? null : (a > b ? 0 : 1), reason: a && b ? "limit" : "houses" };
    state.phase = "finished";
    state.deadline = null;
    return;
  }
  state.turn = 1 - state.turn;
  state.deadline = now + FOREST_STRIKE_SECONDS * 1000;
}

export function advanceForestClock(state, now, random = randomInt) {
  while (state.deadline !== null && state.deadline <= now) {
    const at = state.deadline;
    if (state.phase === "layout") startStrikes(state, at, random);
    else if (state.phase === "strike") strike(state, null, at);
    else for (const [seat, player] of state.players.entries()) {
      if (player.quiz?.deadline === at) answerQuiz(state, seat, null, at);
      else if (player.rollDeadline === at) roll(state, seat, at, random);
    }
    state.revision += 1;
  }
}

const validCell = cell => Number.isInteger(cell) && cell >= 1 && cell <= FOREST_CELLS;

export function playForestAction(state, seat, input, now, random = randomInt) {
  const actor = state.players[seat];
  const building = state.phase === "build" && actor.position < FOREST_GOAL;
  const canPlace = (building && !actor.quiz) || state.phase === "layout";
  const revision = state.phase === "build" || state.phase === "layout" ? actor.revision : state.revision;
  if (state.deadline === null || state.phase !== input.phase
    || (input.action !== "answer" && revision !== input.revision)) return "Lượt đã thay đổi.";
  const { action, cell, from } = input;
  if (action === "answer" && state.phase === "build" && actor.quiz) {
    if (actor.quiz.key !== input.quizKey || !["A", "B", "C", "D"].includes(input.answer)) return "Câu hỏi đã thay đổi.";
    answerQuiz(state, seat, input.answer, now);
  } else if (action === "roll" && building && !actor.quiz) {
    if (now < actor.nextRollAt) return "Xúc xắc đang lăn.";
    roll(state, seat, now, random);
  } else if (action === "place" && canPlace) {
    if (!validCell(cell) || cell > actor.position || actor.houses.includes(cell)) return "Ô xây không hợp lệ.";
    if (from != null) {
      const index = actor.houses.indexOf(from);
      if (index < 0) return "Hãy chọn nhà của bạn để dời.";
      actor.houses[index] = cell;
    } else {
      if (actor.houses.length >= FOREST_HOUSES) return "Hãy chọn một nhà để dời.";
      actor.houses.push(cell);
    }
    actor.revision += 1;
  } else if (action === "strike" && state.phase === "strike" && state.turn === seat) {
    if (!validCell(cell) || actor.tried.includes(cell)) return "Hãy chọn ô bạn chưa thử.";
    strike(state, cell, now);
  } else {
    return "Thao tác chưa khả dụng trong lượt này.";
  }
  state.revision += 1;
  return null;
}

export function forestDuelView(state, seat) {
  const hidden = state.phase === "build" || state.phase === "layout";
  const me = state.players[seat];
  const quiz = hidden && me.quiz ? state.questions[me.quiz.index] : null;
  const event = !hidden && state.event?.type === "strike" ? {
    type: state.event.type, by: state.event.by, revision: state.event.revision,
    outcome: state.event.outcome,
    cell: state.event.by === seat ? state.event.cell : undefined,
  } : null;
  return {
    phase: state.phase, turn: hidden ? null : state.turn,
    revision: hidden ? me.revision : state.revision,
    deadline: state.phase === "build" ? (me.quiz?.deadline ?? me.rollDeadline) : state.deadline,
    nextRollAt: state.phase === "build" ? me.nextRollAt : null,
    lastRoll: hidden ? me.lastRoll : null, result: state.result, seat, event,
    quiz: quiz ? { key: me.quiz.key, deadline: me.quiz.deadline, question: quiz.question,
      A: quiz.A, B: quiz.B, C: quiz.C, D: quiz.D } : null,
    quizResult: hidden ? me.quizResult : undefined,
    houses: me.houses, tried: me.tried.filter(cell => cell !== null),
    players: state.players.map(({ name, avatar, position, houses, tried }, index) =>
      hidden && index !== seat
        ? { name, avatar, position: null, houseCount: 0, used: 0 }
        : { name, avatar, position, houseCount: houses.length, used: tried.length }),
  };
}
