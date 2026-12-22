import { randomUUID } from "node:crypto";
import express from "express";
import jwt from "jsonwebtoken";
import db from "../config/db.js";
import {
  DAILY_PUZZLE_EXP, makePuzzleState, playPuzzleAction, puzzleClientState,
  puzzleForDate, puzzleRecord, puzzleSummary,
} from "../game/dailyPuzzle.js";

let schema;
function ensureSchema() {
  schema ??= Promise.all([
    db.query(`CREATE TABLE IF NOT EXISTS daily_puzzle_runs (
      id CHAR(36) NOT NULL PRIMARY KEY,
      user_id INT NOT NULL,
      day_key CHAR(10) NOT NULL,
      puzzle JSON NOT NULL,
      run_state JSON NOT NULL,
      step INT NOT NULL DEFAULT 0,
      status VARCHAR(12) NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX idx_daily_runs (user_id, day_key, status, updated_at)
    ) ENGINE=InnoDB`),
    db.query(`CREATE TABLE IF NOT EXISTS daily_puzzle_records (
      user_id INT NOT NULL,
      day_key CHAR(10) NOT NULL,
      best_rank INT NOT NULL,
      best_result JSON NOT NULL,
      completions INT NOT NULL DEFAULT 1,
      first_completed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (user_id, day_key)
    ) ENGINE=InnoDB`),
  ]).catch(error => { schema = undefined; throw error; });
  return schema;
}

const json = value => typeof value === "string" ? JSON.parse(value) : value;
const decode = row => row ? { ...row, puzzle: json(row.puzzle), state: json(row.run_state) } : null;
const publicRun = run => run ? {
  id: run.id, step: Number(run.step), puzzle: puzzleSummary(run.puzzle), state: puzzleClientState(run.puzzle, run.state),
} : null;

async function getRecord(reader, uid, day) {
  const [[row]] = await reader.query(
    "SELECT best_result, completions FROM daily_puzzle_records WHERE user_id = ? AND day_key = ?", [uid, day],
  );
  return row ? { best: json(row.best_result), completions: Number(row.completions) } : null;
}

async function findLatestRun(reader, uid, day, activeOnly = false) {
  const [[row]] = await reader.query(
    `SELECT id, puzzle, run_state, step FROM daily_puzzle_runs
      WHERE user_id = ? AND ${activeOnly ? "status = 'active'" : "(status = 'active' OR day_key = ?)"}
      ORDER BY (status = 'active') DESC, updated_at DESC, created_at DESC LIMIT 1`,
    activeOnly ? [uid] : [uid, day],
  );
  return decode(row);
}

function protectedRoute(handler) {
  return async (req, res) => {
    try {
      await ensureSchema();
      await handler(req, res);
    } catch (error) {
      console.error("daily puzzle request failed", error);
      res.status(500).json({ message: "Thế cờ hiện không tải được. Bạn có thể thử lại." });
    }
  };
}

async function transactionForPlayer(uid, work) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [[user]] = await connection.query("SELECT id FROM users WHERE id = ? FOR UPDATE", [uid]);
    const result = user ? await work(connection) : { http: 401, message: "Phiên đăng nhập đã hết hạn." };
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback().catch(() => {});
    throw error;
  } finally {
    connection.release();
  }
}

export function createDailyPuzzleRouter(secret) {
  const router = express.Router();
  router.use("/api/daily-puzzle", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    const header = String(req.headers.authorization || "");
    try {
      const claims = jwt.verify(header.startsWith("Bearer ") ? header.slice(7) : "", secret);
      req.dailyUserId = Number(claims.id);
      if (!Number.isSafeInteger(req.dailyUserId) || req.dailyUserId <= 0) throw new Error();
    } catch {
      return res.status(401).json({ message: "Vui lòng đăng nhập để chơi thế cờ." });
    }
    next();
  });

  router.get("/api/daily-puzzle", protectedRoute(async (req, res) => {
    const today = puzzleForDate();
    const uid = req.dailyUserId;
    const run = await findLatestRun(db, uid, today.day);
    res.json({ today: puzzleSummary(today), run: publicRun(run), record: await getRecord(db, uid, run?.puzzle.day || today.day) });
  }));

  router.post("/api/daily-puzzle/start", protectedRoute(async (req, res) => {
    const uid = req.dailyUserId;
    const today = puzzleForDate();
    const { http = 200, ...data } = await transactionForPlayer(uid, async connection => {
      const active = await findLatestRun(connection, uid, today.day, true);
      if (active) {
        return { run: publicRun(active), record: await getRecord(connection, uid, active.puzzle.day) };
      }
      const id = randomUUID();
      const state = makePuzzleState(today);
      await connection.query(
        "INSERT INTO daily_puzzle_runs (id, user_id, day_key, puzzle, run_state, status) VALUES (?, ?, ?, ?, ?, 'active')",
        [id, uid, today.day, JSON.stringify(today), JSON.stringify(state)],
      );
      return { run: publicRun({ id, step: 0, puzzle: today, state }), record: await getRecord(connection, uid, today.day) };
    });
    res.status(http).json({ ...data, today: puzzleSummary(today) });
  }));

  router.post("/api/daily-puzzle/move", protectedRoute(async (req, res) => {
    const { id, action, step, option, planetIds } = req.body || {};
    if (typeof id !== "string" || !/^[\da-f-]{36}$/i.test(id) || !Number.isSafeInteger(step)) {
      return res.status(400).json({ message: "Nước đi không hợp lệ." });
    }
    const uid = req.dailyUserId;
    const { http = 200, ...data } = await transactionForPlayer(uid, async connection => {
      const [[row]] = await connection.query(
        "SELECT id, puzzle, run_state, step FROM daily_puzzle_runs WHERE id = ? AND user_id = ? FOR UPDATE", [id, uid],
      );
      const run = decode(row);
      if (!run) return { http: 404, message: "Không tìm thấy lượt chơi." };
      const day = run.puzzle.day;
      const record = await getRecord(connection, uid, day);
      if (Number(run.step) !== step) return { run: publicRun(run), record, rewardExp: 0 };
      const state = playPuzzleAction(run.puzzle, run.state, action, { option, planetIds });
      if (!state) return { http: 400, message: "Thao tác này chưa thể thực hiện." };

      const status = state.phase === "completed" ? "completed" : state.phase === "failed" ? "failed" : "active";
      await connection.query(
        "UPDATE daily_puzzle_runs SET run_state = ?, step = step + 1, status = ? WHERE id = ?",
        [JSON.stringify(state), status, id],
      );
      let rewardExp = 0;
      if (status === "completed") {
        const result = puzzleRecord(run.puzzle, state);
        if (!record) {
          await connection.query(
            "INSERT INTO daily_puzzle_records (user_id, day_key, best_rank, best_result) VALUES (?, ?, ?, ?)",
            [uid, day, result.rank, JSON.stringify(result)],
          );
          await connection.query("UPDATE users SET exp = COALESCE(exp, 0) + ? WHERE id = ?", [DAILY_PUZZLE_EXP, uid]);
          rewardExp = DAILY_PUZZLE_EXP;
        } else if (result.rank > record.best.rank) {
          await connection.query(
            "UPDATE daily_puzzle_records SET best_rank = ?, best_result = ?, completions = completions + 1 WHERE user_id = ? AND day_key = ?",
            [result.rank, JSON.stringify(result), uid, day],
          );
        } else {
          await connection.query("UPDATE daily_puzzle_records SET completions = completions + 1 WHERE user_id = ? AND day_key = ?", [uid, day]);
        }
      }
      return {
        run: publicRun({ ...run, state, step: step + 1 }),
        record: status === "completed" ? await getRecord(connection, uid, day) : record, rewardExp,
      };
    });
    res.status(http).json(data);
  }));
  return router;
}
