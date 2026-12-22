import db from "../config/db.js";

let ready;
export function ensurePlayerMatchActivity() {
  ready ??= db.query(`CREATE TABLE IF NOT EXISTS player_match_activity (
    game_result_id INT PRIMARY KEY, surrendered_count SMALLINT NOT NULL,
    outcome_json JSON NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(error => { ready = null; throw error; });
  return ready;
}

export async function recordPlayerMatchActivity(resultId, { surrendered, xp, seasonXp, ecoin }) {
  if (!Number.isSafeInteger(resultId) || resultId < 1) return;
  await ensurePlayerMatchActivity();
  await db.query("INSERT INTO player_match_activity (game_result_id,surrendered_count,outcome_json) VALUES (?,?,?)",
    [resultId, surrendered.length, JSON.stringify({ surrendered, xp, seasonXp, ecoin })]);
}
