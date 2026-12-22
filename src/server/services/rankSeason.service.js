import db from "../config/db.js";
import logger from "../utils/logger.js";
import { SEASON_MATCH_EXP, seasonRankProgress } from "../../shared/seasonRanks.js";

const DAY = 86_400_000;
const guardians = [
  ["dragon", "Kim Long", "gold", "bg_02"],
  ["phoenix", "Tử Phượng", "violet", "bg_04"],
  ["turtle", "Huyền Vũ", "azure", "bg_00"],
  ["fox", "Hồ Ly Băng", "azure", "bg_00", "png"],
  ["deer", "Linh Lộc Ngọc", "gold", "bg_02", "png"],
  ["qilin", "Kỳ Lân Lam", "violet", "bg_04", "png"],
];

const cosmeticsSql = `SELECT a.season_id, a.rank_position, a.guardian_id, g.name, g.palette,
  g.icon_url, g.background_url, s.name AS season_name
  FROM rank_season_awards a JOIN rank_guardians g ON g.id = a.guardian_id
  JOIN rank_seasons s ON s.id = a.season_id`;
const standingsSql = `SELECT p.user_id, p.exp, p.wins, p.matches
  FROM rank_season_points p JOIN users u ON p.user_id = u.id
  WHERE p.season_id = ? AND p.exp > 0 AND COALESCE(u.is_banned, 0) = 0
  ORDER BY p.exp DESC, p.wins DESC, p.wins / p.matches DESC, p.user_id ASC`;

export function createRankSeasonService(pool = db, now = Date.now) {
  let ready;
  function ensureSchema() {
    ready ??= (async () => {
      const tables = [
        `CREATE TABLE IF NOT EXISTS rank_guardians (
          id VARCHAR(40) PRIMARY KEY, name VARCHAR(80) NOT NULL, palette VARCHAR(12) NOT NULL,
          icon_url VARCHAR(255) NOT NULL, background_url VARCHAR(255) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS rank_seasons (
          id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80) NOT NULL,
          starts_ms BIGINT NOT NULL, ends_ms BIGINT NOT NULL, closed_ms BIGINT NULL,
          first_guardian VARCHAR(40) NOT NULL, second_guardian VARCHAR(40) NOT NULL, third_guardian VARCHAR(40) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS rank_season_settings (
          id TINYINT PRIMARY KEY, active_id INT NULL, duration_days SMALLINT NOT NULL,
          first_guardian VARCHAR(40) NOT NULL, second_guardian VARCHAR(40) NOT NULL, third_guardian VARCHAR(40) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS rank_season_points (
          season_id INT NOT NULL, user_id INT NOT NULL, exp INT NOT NULL, wins INT NOT NULL, matches INT NOT NULL,
          PRIMARY KEY (season_id, user_id), INDEX idx_rank_score (season_id, exp, wins)
        ) ENGINE=InnoDB`,
        `CREATE TABLE IF NOT EXISTS rank_season_matches (
          match_key VARCHAR(85) PRIMARY KEY, season_id INT NOT NULL, completed_ms BIGINT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS rank_season_awards (
          season_id INT NOT NULL, user_id INT NOT NULL, rank_position TINYINT NOT NULL,
          guardian_id VARCHAR(40) NOT NULL, final_exp INT NOT NULL,
          PRIMARY KEY (season_id, user_id), UNIQUE KEY uq_rank_position (season_id, rank_position),
          INDEX idx_rank_award_user (user_id, rank_position, season_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS rank_season_equipped (
          user_id INT PRIMARY KEY, season_id INT NULL
        ) ENGINE=InnoDB`,
        `CREATE TABLE IF NOT EXISTS rank_live_guardian_claims (
          user_id INT NOT NULL, season_id INT NOT NULL, board VARCHAR(10) NOT NULL, guardian_id VARCHAR(40) NOT NULL,
          PRIMARY KEY (user_id, season_id, board, guardian_id)
        ) ENGINE=InnoDB`,
        `CREATE TABLE IF NOT EXISTS rank_live_guardian_featured (
          user_id INT PRIMARY KEY, board VARCHAR(10) NOT NULL, season_id INT NOT NULL, guardian_id VARCHAR(40) NOT NULL
        ) ENGINE=InnoDB`,
      ];
      for (const sql of tables) await pool.query(sql);
      for (const [id, name, palette, background, ext = "webp"] of guardians) {
        await pool.query("INSERT IGNORE INTO rank_guardians VALUES (?, ?, ?, ?, ?)", [
          id, name, palette, `/assets/ui/rating/${id}.${ext}`, `/assets/ui/backgrounds/${background}.png`,
        ]);
      }
      await pool.query("INSERT IGNORE INTO rank_season_settings VALUES (1, NULL, 30, 'dragon', 'phoenix', 'turtle')");
    })().catch(error => {
      ready = null;
      throw error;
    });
    return ready;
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
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async function activeSeason(connection) {
    const [[settings]] = await connection.query("SELECT * FROM rank_season_settings WHERE id = 1 FOR UPDATE");
    const moment = now();
    const [[current]] = await connection.query("SELECT * FROM rank_seasons WHERE id = ?", [settings.active_id]);
    if (current && moment < Number(current.ends_ms)) return current;
    if (current) {
      const [top] = await connection.query(standingsSql + " LIMIT 3", [current.id]);
      const prizes = [current.first_guardian, current.second_guardian, current.third_guardian];
      for (const [index, entry] of top.entries()) {
        await connection.query("INSERT INTO rank_season_awards VALUES (?, ?, ?, ?, ?)", [
          current.id, entry.user_id, index + 1, prizes[index], entry.exp,
        ]);
      }
      await connection.query("UPDATE rank_seasons SET closed_ms = ? WHERE id = ?", [moment, current.id]);
    }
    const name = `Mùa ${Number(current?.id || 0) + 1}`;
    const end = moment + Number(settings.duration_days) * DAY;
    const [{ insertId }] = await connection.query(
      `INSERT INTO rank_seasons (name, starts_ms, ends_ms, first_guardian, second_guardian, third_guardian)
       VALUES (?, ?, ?, ?, ?, ?)`, [name, moment, end, settings.first_guardian, settings.second_guardian, settings.third_guardian]
    );
    await connection.query("UPDATE rank_season_settings SET active_id = ? WHERE id = 1", [insertId]);
    return { id: insertId, name, starts_ms: moment, ends_ms: end,
      first_guardian: settings.first_guardian, second_guardian: settings.second_guardian, third_guardian: settings.third_guardian };
  }

  let currentCheck;
  async function current() {
    if (!currentCheck) {
      currentCheck = transaction(activeSeason).finally(() => { currentCheck = null; });
    }
    return currentCheck;
  }

  async function recordMatch({ matchKey, participants, winners = [], draw = false, includeProgress = false }) {
    const ids = [...new Set(participants.map(Number))].filter(id => Number.isSafeInteger(id) && id > 0);
    if (ids.length < 2) return {};
    const winnerIds = new Set(winners.map(Number));
    return transaction(async connection => {
      const season = await activeSeason(connection);
      const [eligible] = await connection.query(
        "SELECT id FROM users WHERE id IN (?) AND COALESCE(is_banned, 0) = 0", [ids]
      );
      if (eligible.length < 2) return {};
      const [insert] = await connection.query(
        "INSERT IGNORE INTO rank_season_matches VALUES (?, ?, ?)", [matchKey, season.id, now()]
      );
      if (!insert.affectedRows) return {};
      const gains = {};
      const [currentPoints] = includeProgress ? await connection.query(
        "SELECT user_id, exp FROM rank_season_points WHERE season_id = ? AND user_id IN (?)",
        [season.id, eligible.map(entry => entry.id)]
      ) : [[]];
      const before = new Map(currentPoints.map(row => [Number(row.user_id), Number(row.exp)]));
      for (const { id } of eligible) {
        const win = !draw && winnerIds.has(Number(id));
        const exp = win ? SEASON_MATCH_EXP.win : draw ? SEASON_MATCH_EXP.draw : SEASON_MATCH_EXP.loss;
        if (includeProgress) {
          const previous = seasonRankProgress(before.get(Number(id)));
          const progress = seasonRankProgress(previous.exp + exp);
          gains[id] = { exp: progress.exp, tier: progress.tier.id, previousTier: previous.tier.id, gained: exp };
        } else {
          gains[id] = exp;
        }
        await connection.query(
          `INSERT INTO rank_season_points (season_id, user_id, exp, wins, matches) VALUES (?, ?, ?, ?, 1)
           ON DUPLICATE KEY UPDATE exp = exp + VALUES(exp), wins = wins + VALUES(wins), matches = matches + 1`,
          [season.id, id, exp, Number(win)]
        );
      }
      return gains;
    });
  }

  async function playerProgress(userId, { includeHistory = true } = {}) {
    const season = await current();
    const [[[points]], [history]] = await Promise.all([
      pool.query("SELECT exp, wins, matches FROM rank_season_points WHERE season_id = ? AND user_id = ?", [season.id, userId]),
      includeHistory ? pool.query(`SELECT s.id, s.name, s.closed_ms, p.exp, p.matches, p.wins, a.rank_position
        FROM rank_season_points p JOIN rank_seasons s ON s.id = p.season_id
        LEFT JOIN rank_season_awards a ON a.season_id = s.id AND a.user_id = p.user_id
        WHERE p.user_id = ? AND s.closed_ms IS NOT NULL
        ORDER BY s.id DESC LIMIT 12`, [userId]) : [[]],
    ]);
    return {
      season: { id: season.id, name: season.name, starts_ms: season.starts_ms, ends_ms: season.ends_ms },
      progress: seasonRankProgress(points?.exp),
      wins: Number(points?.wins || 0),
      matches: Number(points?.matches || 0),
      history: history.map(row => ({ ...row, tier: seasonRankProgress(row.exp).tier })),
    };
  }

  async function leaderboard() {
    const season = await current();
    const [[points], [prizes], [archive]] = await Promise.all([
      pool.query(standingsSql, [season.id]),
      pool.query("SELECT * FROM rank_guardians WHERE id IN (?)", [[season.first_guardian, season.second_guardian, season.third_guardian]]),
      pool.query(`SELECT a.season_id, a.rank_position, a.final_exp, u.name AS username,
        g.name AS guardian_name, g.icon_url, s.name AS season_name
        FROM rank_season_awards a JOIN rank_guardians g ON a.guardian_id = g.id JOIN rank_seasons s ON s.id = a.season_id
        LEFT JOIN users u ON u.id = a.user_id ORDER BY a.season_id DESC, a.rank_position LIMIT 15`),
    ]);
    const byId = new Map(prizes.map(prize => [prize.id, prize]));
    const rewards = [season.first_guardian, season.second_guardian, season.third_guardian].map(id => byId.get(id));
    return { season: { ...season, rewards }, points, archive };
  }

  async function getLocker(userId) {
    await ensureSchema();
    const [[cosmetics], [[equipped]]] = await Promise.all([
      pool.query(cosmeticsSql + " WHERE a.user_id = ? ORDER BY a.rank_position, a.season_id DESC", [userId]),
      pool.query("SELECT season_id FROM rank_season_equipped WHERE user_id = ?", [userId]),
    ]);
    const featured = equipped
      ? cosmetics.find(item => Number(item.season_id) === Number(equipped.season_id)) || null
      : cosmetics[0] || null;
    return { cosmetics, featured };
  }

  async function equip(userId, seasonId) {
    await ensureSchema();
    if (seasonId !== null) {
      const [[award]] = await pool.query(
        "SELECT user_id FROM rank_season_awards WHERE user_id = ? AND season_id = ?", [userId, seasonId]
      );
      if (!award) return false;
    }
    await transaction(async connection => {
      await connection.query(`INSERT INTO rank_season_equipped VALUES (?, ?)
        ON DUPLICATE KEY UPDATE season_id = VALUES(season_id)`, [userId, seasonId]);
      await connection.query("DELETE FROM rank_live_guardian_featured WHERE user_id = ?", [userId]);
    });
    return true;
  }

  async function getLiveClaims(userId, seasonId) {
    await ensureSchema();
    const [[claimed], [[featured]]] = await Promise.all([
      pool.query("SELECT board, guardian_id FROM rank_live_guardian_claims WHERE user_id = ? AND season_id = ?", [userId, seasonId]),
      pool.query("SELECT board, guardian_id FROM rank_live_guardian_featured WHERE user_id = ? AND season_id = ?", [userId, seasonId]),
    ]);
    return { claimed, featured };
  }

  async function claimLive(userId, { board, season_id, guardian_id, unlock_guardian_ids = null }) {
    return transaction(async connection => {
      const season = await activeSeason(connection);
      if (Number(season.id) !== Number(season_id)) return false;
      const toUnlock = Array.isArray(unlock_guardian_ids) && unlock_guardian_ids.length
        ? [...new Set([guardian_id, ...unlock_guardian_ids].filter(Boolean))]
        : [guardian_id];
      for (const gid of toUnlock) {
        await connection.query("INSERT IGNORE INTO rank_live_guardian_claims VALUES (?, ?, ?, ?)", [userId, season_id, board, gid]);
      }
      await connection.query(`INSERT INTO rank_live_guardian_featured VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE board = VALUES(board), season_id = VALUES(season_id), guardian_id = VALUES(guardian_id)`,
        [userId, board, season_id, guardian_id]);
      return true;
    });
  }

  async function getHistoricalSticker(userId, guardianId) {
    await ensureSchema();
    const [[sticker]] = await pool.query(`SELECT g.name, g.icon_url FROM rank_live_guardian_claims c
      JOIN rank_guardians g ON g.id = c.guardian_id WHERE c.user_id = ? AND c.guardian_id = ? LIMIT 1`, [userId, guardianId]);
    return sticker || null;
  }

  async function getSticker(userId, guardianId) {
    await ensureSchema();
    const [[sticker]] = await pool.query(cosmeticsSql + " WHERE a.user_id = ? AND a.guardian_id = ? LIMIT 1", [userId, guardianId]);
    return sticker || null;
  }

  async function adminConfig() {
    const season = await current();
    const [[[settings]], [catalog]] = await Promise.all([
      pool.query("SELECT * FROM rank_season_settings WHERE id = 1"),
      pool.query("SELECT * FROM rank_guardians ORDER BY name"),
    ]);
    return { season, settings, catalog };
  }

  async function configure(duration, ids) {
    await ensureSchema();
    if (!Number.isInteger(duration) || duration < 7 || duration > 120 || new Set(ids).size !== 3
      || !ids.every(id => typeof id === "string" && /^[a-z0-9-]{1,40}$/.test(id))) return false;
    const [[count]] = await pool.query("SELECT COUNT(*) AS total FROM rank_guardians WHERE id IN (?)", [ids]);
    if (Number(count.total) !== 3) return false;
    await pool.query(
      "UPDATE rank_season_settings SET duration_days = ?, first_guardian = ?, second_guardian = ?, third_guardian = ? WHERE id = 1",
      [duration, ...ids]
    );
    return true;
  }

  async function addGuardian(guardian) {
    await ensureSchema();
    await pool.query("INSERT INTO rank_guardians VALUES (?, ?, ?, ?, ?)", [
      guardian.id, guardian.name, guardian.palette, guardian.icon_url, guardian.background_url,
    ]);
  }

  function startClock() {
    const run = () => current().catch(error => logger.err("RANKING", "Season rollover failed", error));
    void run();
    const timer = setInterval(run, 60_000);
    timer.unref?.();
    return timer;
  }

  return { ensureSchema, current, recordMatch, playerProgress, leaderboard, getLocker, equip, getSticker, getLiveClaims,
    claimLive, getHistoricalSticker, adminConfig, configure, addGuardian, startClock };
}

export default createRankSeasonService();
