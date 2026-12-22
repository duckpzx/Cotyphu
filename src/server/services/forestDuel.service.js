import { randomUUID } from "node:crypto";
import db from "../config/db.js";
import questionsRepo from "../repositories/questions.repo.js";
import { FOREST_STAKES } from "../../shared/forestDuelRules.js";
import { advanceForestClock, createForestDuel, forestDuelView, playForestAction, upgradeForestDuel } from "../game/forestDuel.js";

const QUEUE_MS = 90000;
const WAITING_LEASE_MS = 6000;

export function createForestDuelService(pool = db, { clock = Date.now, random } = {}) {
  let schema;
  function ensureSchema() {
    schema ??= Promise.all([
      pool.query(`CREATE TABLE IF NOT EXISTS forest_duels (
        id CHAR(36) PRIMARY KEY, stake INT NOT NULL, state JSON NOT NULL,
        deadline BIGINT NULL, status VARCHAR(12) NOT NULL,
        INDEX idx_forest_due (status, deadline)
      ) ENGINE=InnoDB`),
      pool.query(`CREATE TABLE IF NOT EXISTS forest_duel_seats (
        match_id CHAR(36) NOT NULL, user_id INT NOT NULL, seat TINYINT NOT NULL,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (match_id, user_id), INDEX idx_forest_player (user_id, created_at)
      ) ENGINE=InnoDB`),
      pool.query(`CREATE TABLE IF NOT EXISTS forest_duel_queue (
        user_id INT PRIMARY KEY, stake INT NOT NULL, queued_at BIGINT NOT NULL, seen_at BIGINT NOT NULL,
        INDEX idx_forest_queue (stake, queued_at)
      ) ENGINE=InnoDB`),
      pool.query("CREATE TABLE IF NOT EXISTS forest_duel_matchmaker (id TINYINT PRIMARY KEY) ENGINE=InnoDB")
        .then(() => pool.query("INSERT IGNORE INTO forest_duel_matchmaker VALUES (1)")),
    ]).catch(error => { schema = undefined; throw error; });
    return schema;
  }

  async function transaction(work) {
    await ensureSchema();
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback().catch(() => {});
      throw error;
    } finally {
      connection.release();
    }
  }

  async function latestMatch(reader, uid, activeOnly = false) {
    const [[row]] = await reader.query(`
      SELECT m.id FROM forest_duel_seats s JOIN forest_duels m ON m.id = s.match_id
      WHERE s.user_id = ? ${activeOnly ? "AND m.status = 'active'" : ""}
      ORDER BY (m.status = 'active') DESC, s.created_at DESC, m.id DESC LIMIT 1
    `, [uid]);
    return row?.id;
  }

  async function roundQuestions(connection) {
    const questions = await questionsRepo.getRandomQuestions(38, connection);
    return questions.filter(q => ["A", "B", "C", "D"].includes(q.correct));
  }

  async function updateMatch(connection, id, uid = null, input = null) {
    const [[match]] = await connection.query("SELECT * FROM forest_duels WHERE id = ? FOR UPDATE", [id]);
    if (!match) return { http: 404, message: "Không tìm thấy ván." };
    const [seats] = await connection.query(
      "SELECT user_id, seat FROM forest_duel_seats WHERE match_id = ? ORDER BY seat", [id],
    );
    const seat = seats.find(item => Number(item.user_id) === uid)?.seat;
    if (uid !== null && seat === undefined) return { http: 404, message: "Không tìm thấy ván." };
    const state = typeof match.state === "string" ? JSON.parse(match.state) : match.state;
    const revision = state.revision;
    const now = clock();
    let message;
    if (match.status === "active") {
      if (state.version !== 3) {
        const questions = state.phase === "build" ? await roundQuestions(connection) : [];
        upgradeForestDuel(state, now, questions);
      }
      advanceForestClock(state, now, random);
      if (input) message = playForestAction(state, Number(seat), input, now, random);
      if (state.revision !== revision) {
        if (state.phase === "finished") {
          const recipients = state.result.winner === null
            ? seats : [seats[state.result.winner]];
          const credit = state.result.winner === null ? match.stake : match.stake * 2;
          for (const player of [...recipients].sort((a, b) => a.user_id - b.user_id)) {
            await connection.query("UPDATE users SET ecoin = COALESCE(ecoin, 0) + ? WHERE id = ?", [credit, player.user_id]);
          }
        }
        await connection.query("UPDATE forest_duels SET state = ?, deadline = ?, status = ? WHERE id = ?", [
          JSON.stringify(state), state.deadline, state.phase === "finished" ? "finished" : "active", id,
        ]);
      }
    } else if (input) message = "Ván đã kết thúc.";

    if (uid === null) return;
    return {
      http: message ? 409 : 200, message,
      match: { id, stake: Number(match.stake), ...forestDuelView(state, Number(seat)) },
      serverTime: now,
      ecoin: await balance(connection, uid),
    };
  }

  async function balance(reader, uid) {
    const [[row]] = await reader.query("SELECT ecoin FROM users WHERE id = ?", [uid]);
    return Number(row?.ecoin || 0);
  }

  async function status(uid) {
    await ensureSchema();
    const now = clock();
    const id = await latestMatch(pool, uid, true);
    if (id) return transaction(connection => updateMatch(connection, id, uid));
    const [[entry]] = await pool.query("SELECT stake, queued_at, seen_at FROM forest_duel_queue WHERE user_id = ?", [uid]);
    if (entry && entry.queued_at > now - QUEUE_MS && entry.seen_at > now - WAITING_LEASE_MS) {
      const [touch] = await pool.query(
        "UPDATE forest_duel_queue SET seen_at = ? WHERE user_id = ? AND stake = ? AND queued_at = ?",
        [now, uid, entry.stake, entry.queued_at],
      );
      if (touch.affectedRows) {
        return { waiting: true, stake: Number(entry.stake), deadline: Number(entry.queued_at) + QUEUE_MS, serverTime: now,
          ecoin: await balance(pool, uid) };
      }
    }
    const last = await latestMatch(pool, uid);
    if (last) return transaction(connection => updateMatch(connection, last, uid));
    return { waiting: false, serverTime: now, ecoin: await balance(pool, uid) };
  }

  async function enqueue(uid, stake) {
    if (!FOREST_STAKES.includes(stake)) return { http: 400, message: "Mức cược không hợp lệ." };
    const result = await transaction(async connection => {
      await connection.query("SELECT id FROM forest_duel_matchmaker WHERE id = 1 FOR UPDATE");
      const now = clock();
      if (await latestMatch(connection, uid, true)) return null;
      await connection.query("DELETE FROM forest_duel_queue WHERE queued_at <= ? OR seen_at <= ?",
        [now - QUEUE_MS, now - WAITING_LEASE_MS]);
      const [[mine]] = await connection.query("SELECT stake FROM forest_duel_queue WHERE user_id = ?", [uid]);
      if (mine) {
        return Number(mine.stake) === stake ? null : { http: 409, message: "Hãy hủy tìm trận trước khi đổi cược." };
      }

      const [queue] = await connection.query(
        "SELECT user_id FROM forest_duel_queue WHERE stake = ? AND user_id <> ? ORDER BY queued_at, user_id", [stake, uid],
      );
      for (const { user_id } of queue) {
        const opponent = Number(user_id);
        const ids = [uid, opponent].sort((a, b) => a - b);
        const [users] = await connection.query(
          "SELECT id, username, name, active_avatar_id, ecoin FROM users WHERE id IN (?, ?) ORDER BY id FOR UPDATE", ids,
        );
        const me = users.find(user => Number(user.id) === uid);
        const other = users.find(user => Number(user.id) === opponent);
        if (Number(me?.ecoin || 0) < stake) return { http: 409, message: "Bạn không đủ Ecoin cho mức cược này." };
        if (Number(other?.ecoin || 0) < stake) {
          await connection.query("DELETE FROM forest_duel_queue WHERE user_id = ?", [opponent]);
          continue;
        }
        for (const id of ids) {
          const [debit] = await connection.query("UPDATE users SET ecoin = ecoin - ? WHERE id = ? AND ecoin >= ?", [stake, id, stake]);
          if (debit.affectedRows !== 1) throw new Error("Forest stake was not reserved");
        }
        const matchId = randomUUID();
        const questions = await roundQuestions(connection);
        const state = createForestDuel([other, me].map(user => ({
          name: user.name || user.username || "Người chơi", avatar: Number(user.active_avatar_id) || 1,
        })), now, questions);
        await connection.query(
          "INSERT INTO forest_duels (id, stake, state, deadline, status) VALUES (?, ?, ?, ?, 'active')",
          [matchId, stake, JSON.stringify(state), state.deadline],
        );
        await connection.query("INSERT INTO forest_duel_seats (match_id, user_id, seat) VALUES (?, ?, 0), (?, ?, 1)",
          [matchId, opponent, matchId, uid]);
        await connection.query("DELETE FROM forest_duel_queue WHERE user_id IN (?, ?)", ids);
        return null;
      }
      if (await balance(connection, uid) < stake) return { http: 409, message: "Bạn không đủ Ecoin cho mức cược này." };
      await connection.query("INSERT INTO forest_duel_queue (user_id, stake, queued_at, seen_at) VALUES (?, ?, ?, ?)",
        [uid, stake, now, now]);
      return null;
    });
    return result || status(uid);
  }

  async function cancel(uid) {
    await transaction(async connection => {
      await connection.query("SELECT id FROM forest_duel_matchmaker WHERE id = 1 FOR UPDATE");
      await connection.query("DELETE FROM forest_duel_queue WHERE user_id = ?", [uid]);
    });
    return status(uid);
  }

  let sweeping = false;
  function startClock() {
    const timer = setInterval(async () => {
      if (!schema || sweeping) return;
      sweeping = true;
      try {
        await ensureSchema();
        const [due] = await pool.query(
          "SELECT id FROM forest_duels WHERE status = 'active' AND deadline <= ? ORDER BY deadline LIMIT 50", [clock()],
        );
        for (const { id } of due) await transaction(connection => updateMatch(connection, id));
      } catch (error) {
        console.error("Forest duel clock error", error);
      } finally {
        sweeping = false;
      }
    }, 1000);
    timer.unref?.();
    return () => clearInterval(timer);
  }

  return {
    ensureSchema, status, enqueue, cancel, startClock,
    move: (uid, id, input) => transaction(connection => updateMatch(connection, id, uid, input)),
  };
}
