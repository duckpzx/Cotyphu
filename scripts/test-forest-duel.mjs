import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import express from "express";
import jwt from "jsonwebtoken";
import mysql from "mysql2/promise";
import db from "../src/server/config/db.js";
import { createForestDuelRouter } from "../src/server/routes/forestDuel.routes.js";
import { createForestDuelService } from "../src/server/services/forestDuel.service.js";

// Test HTTP, match state and payout in a disposable local schema.
const schema = `forest_test_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
const admin = await mysql.createConnection({ host: "localhost", user: "root" });
let pool, server;
try {
  await admin.query(`CREATE DATABASE \`${schema}\``);
  pool = mysql.createPool({ host: "localhost", user: "root", database: schema, connectionLimit: 10 });
  await pool.query(`CREATE TABLE users (
    id INT PRIMARY KEY, username VARCHAR(50), name VARCHAR(50),
    active_avatar_id INT NOT NULL DEFAULT 1, ecoin INT NOT NULL
  ) ENGINE=InnoDB`);
  await pool.query("INSERT INTO users VALUES (1, 'forest_a', 'Linh', 1, 20000), (2, 'forest_b', 'Minh', 2, 20000), (3, 'other', 'An', 3, 100)");
  await pool.query(`CREATE TABLE questions (id INT PRIMARY KEY, question TEXT,
    option_a VARCHAR(50), option_b VARCHAR(50), option_c VARCHAR(50), option_d VARCHAR(50), correct_answer CHAR(1))`);
  await pool.query("INSERT INTO questions VALUES (1, '2 + 3 bằng bao nhiêu?', '5', '6', '7', '8', 'A')");
  const secret = randomUUID();
  let time = Date.now();
  const random = (low, high) => high === 7 ? 6 : low;
  const start = async () => {
    const app = express();
    app.use(express.json());
    const store = createForestDuelService(pool, { clock: () => time, random });
    // Drive deadlines with the test clock; the HTTP request uses the same settlement path as the sweeper.
    app.use(createForestDuelRouter(secret, { ...store, startClock() {} }));
    server = await new Promise(resolve => {
      const running = app.listen(0, "127.0.0.1", () => resolve(running));
    });
  };
  const disconnect = () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await start();

  const session = uid => jwt.sign({ id: uid }, secret);
  const tokens = [null, session(1), session(2), session(3)];
  const request = async (uid, path = "", payload, token = tokens[uid]) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/forest-duel${path}`, {
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(payload ? { method: "POST", body: JSON.stringify(payload) } : {}),
    });
    return { code: response.status, ...(await response.json()) };
  };
  const move = (uid, match, action, fields) => request(uid, "/move", {
    id: match.id, phase: match.phase, revision: match.revision, action, ...fields,
  });
  const balances = async () => {
    const [rows] = await pool.query("SELECT ecoin FROM users WHERE id IN (1,2) ORDER BY id");
    return rows.map(row => row.ecoin);
  };

  assert.equal((await request(0)).code, 401);
  assert.equal((await request(3, "/queue", { stake: 5000 })).code, 409);
  assert.equal((await request(1, "/queue", { stake: 100 })).code, 400);
  assert.equal((await request(1, "/queue", { stake: 20000 })).waiting, true);
  assert.equal((await request(2, "/queue", { stake: 5000 })).waiting, true);
  assert.deepEqual(await balances(), [20000, 20000]);
  assert.equal((await request(1, "/cancel", {})).waiting, false);
  await request(2, "/cancel", {});

  const startMatch = async () => {
    assert.equal((await request(1, "/queue", { stake: 5000 })).waiting, true);
    const matching = await Promise.all([
      request(2, "/queue", { stake: 5000 }), request(2, "/queue", { stake: 5000 }),
    ]);
    assert.equal(matching[0].match.id, matching[1].match.id);
    const mine = await request(1);
    assert.equal(mine.match.id, matching[0].match.id);
    return mine.match.id;
  };
  const raceId = await startMatch();
  assert.deepEqual(await balances(), [15000, 15000]);
  assert.equal((await request(3, "/move", { id: raceId, phase: "build", revision: 0, action: "roll" })).code, 404);

  async function build() {
    const opponentBefore = (await request(2)).match;
    assert.equal(opponentBefore.players[0], null);
    assert.equal(opponentBefore.turn, null);
    const firstRoll = await move(1, (await request(1)).match, "roll");
    assert.equal(firstRoll.code, 200);
    assert.deepEqual(firstRoll.match.houses, [6]);
    assert.equal(firstRoll.match.lastRoll.built, true);
    assert.deepEqual((await request(2)).match, opponentBefore);
    assert.equal(firstRoll.match.quiz.correct, undefined);
    assert.equal((await move(1, firstRoll.match, "roll")).code, 409);
    assert.equal((await move(1, firstRoll.match, "answer", { quizKey: firstRoll.match.quiz.key, answer: "B" })).code, 200);
    for (const uid of [1, 2]) {
      let progress = (await request(uid)).match;
      while (progress.players[progress.seat].position < 19) {
        time += 1300;
        const rolled = await move(uid, progress, "roll");
        assert.equal(rolled.code, 200);
        const answer = await move(uid, rolled.match, "answer", { quizKey: rolled.match.quiz.key, answer: "B" });
        assert.equal(answer.code, 200);
        progress = answer.match;
      }
      assert.deepEqual(progress.houses, [6, 12, 18]);
      if (uid === 1) assert.equal(progress.phase, "build");
    }
    return (await request(1)).match;
  }

  const layout = await build();
  assert.equal(layout.phase, "layout");
  assert.equal(layout.deadline - time, 60000);
  assert.equal(layout.players[1], null);
  const beforeLayoutEdit = (await request(2)).match;
  for (const [uid, cells] of [[1, [1, 2, 7]], [2, [1, 4, 5]]]) {
    let current = (await request(uid)).match;
    for (const [i, from] of [6, 12, 18].entries()) {
      const edit = await move(uid, current, "place", { cell: cells[i], from });
      assert.equal(edit.code, 200);
      current = edit.match;
    }
    assert.deepEqual(current.houses, cells);
    if (uid === 1) assert.deepEqual((await request(2)).match, beforeLayoutEdit);
  }
  const noSkip = await move(1, (await request(1)).match, "ready");
  assert.equal(noSkip.code, 409);
  time = layout.deadline - 1;
  assert.equal((await request(2)).match.phase, "layout");
  time++;
  let strike = (await request(2)).match;
  assert.equal(strike.phase, "strike");
  assert.equal(strike.turn, 0);

  // Same revision arrives twice, including a hit on an overlapping house.
  const twice = await Promise.all([
    move(1, strike, "strike", { cell: 1 }), move(1, strike, "strike", { cell: 1 }),
  ]);
  assert.deepEqual(twice.map(item => item.code).sort(), [200, 409]);
  strike = (await request(2)).match;
  assert.deepEqual(strike.houses, [4, 5]);
  assert.equal(strike.event.outcome, "enemy");
  assert.equal(strike.event.cell, undefined);
  assert.deepEqual((await request(1)).match.houses, [1, 2, 7]);
  strike = (await move(2, strike, "strike", { cell: 6 })).match;
  assert.equal(strike.event.outcome, "empty");
  const replayed = await move(1, strike, "strike", { cell: 1 });
  assert.equal(replayed.code, 409);
  strike = (await move(1, strike, "strike", { cell: 2 })).match;
  assert.equal(strike.event.outcome, "own");
  assert.deepEqual(strike.houses, [1, 7]);

  // A fresh login and new server instance read the same filtered state and deadline.
  await disconnect();
  await start();
  const resumed = await request(2, "", undefined, session(2));
  assert.equal(resumed.match.id, raceId);
  assert.equal(resumed.match.turn, 1);
  assert.equal(resumed.match.deadline, strike.deadline);
  assert.deepEqual(resumed.match.houses, [4, 5]);
  time = resumed.match.deadline;
  strike = (await request(1)).match;
  assert.equal(strike.turn, 0);
  assert.equal(strike.event.outcome, "timeout");
  strike = (await move(1, strike, "strike", { cell: 4 })).match;
  strike = (await move(2, strike, "strike", { cell: 18 })).match;
  const finals = await Promise.all([
    move(1, strike, "strike", { cell: 5 }), move(1, strike, "strike", { cell: 5 }),
  ]);
  assert.deepEqual(finals.map(item => item.code).sort(), [200, 409]);
  assert.equal((await request(2)).match.phase, "finished");
  assert.deepEqual((await request(2)).match.result, { winner: 0, reason: "houses" });
  assert.deepEqual(await balances(), [25000, 15000]);
  const drawId = await startMatch();
  assert.notEqual(drawId, raceId);
  assert.deepEqual(await balances(), [20000, 10000]);
  const nextLayout = await build();
  time = nextLayout.deadline;
  const auto = (await request(1)).match;
  assert.equal(auto.phase, "strike");
  assert.equal(new Set(auto.houses).size, 3);
  assert.equal(new Set((await request(2)).match.houses).size, 3);
  time = auto.deadline + 15 * 12000;
  const draws = await Promise.all([request(1), request(2), request(2)]);
  assert.ok(draws.every(({ match }) => match.result.winner === null && match.phase === "finished"));
  assert.deepEqual(draws[0].match.players.map(p => p.used), [8, 8]);
  assert.deepEqual(await balances(), [25000, 15000]);
  await startMatch();
  let playerOne = (await move(1, (await request(1)).match, "roll")).match;
  const firstAnswer = { quizKey: playerOne.quiz.key, answer: "A" };
  const duplicateQuiz = await Promise.all([
    move(1, playerOne, "answer", firstAnswer), move(1, playerOne, "answer", firstAnswer),
  ]);
  assert.deepEqual(duplicateQuiz.map(x => x.code).sort(), [200, 409]);
  let playerTwo = (await request(2)).match;
  assert.equal(playerTwo.players[1].position, 1);
  assert.deepEqual(playerTwo.houses, []);
  assert.equal(playerTwo.players[0], null);
  time += 1300;
  playerOne = (await move(1, (await request(1)).match, "roll")).match;
  await move(1, playerOne, "answer", { quizKey: playerOne.quiz.key, answer: "A" });
  playerTwo = (await request(2)).match;
  assert.equal(playerTwo.players[1].position, 3);
  playerTwo = (await move(2, playerTwo, "roll")).match;
  time = playerTwo.quiz.deadline;
  const expired = (await request(2)).match;
  assert.equal(expired.quiz, null);
  assert.equal(expired.quizResult.expired, true);
  console.log("Forest duel HTTP/MySQL passed: pairing, hold, overlap, move, hidden state, self-hit, miss, timeout, rejoin, win, draw, replay and single settlement");
} finally {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  await pool?.end();
  await admin.query(`DROP DATABASE IF EXISTS \`${schema}\``);
  await admin.end();
  await db.end();
}
