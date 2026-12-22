import db from "../config/db.js";
import { ensureTarotVisual } from "./contentSchema.js";
import { STRATEGY_TAROTS } from "../../shared/strategyTarots.js";

let strategyCatalog;

export function ensureStrategyTarots() {
  strategyCatalog ??= ensureTarotVisual().then(() => db.query(
    `INSERT INTO tarots (id, name, description, cooldown_seconds, icon, effect_type)
     VALUES ? ON DUPLICATE KEY UPDATE id = id`,
    [STRATEGY_TAROTS.map(card => [
      card.id, card.name, card.description, card.cooldown_seconds, String(card.id), card.effect_type,
    ])],
  )).catch(error => {
    strategyCatalog = null;
    throw error;
  });
  return strategyCatalog;
}

const tarotRepo = {
  async getAllTarots() {
    await ensureStrategyTarots();
    const [rows] = await db.query(`
      SELECT id, name, description, cooldown_seconds, cooldown_lv1, cooldown_lv2,
             icon, effect_type, effect_value, fx_type, fx_config, art_lv1, art_lv2
      FROM tarots WHERE is_published = 1
      ORDER BY id ASC
    `);
    return rows;
  },

  async getTarotsByIds(ids) {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    await ensureStrategyTarots();

    const placeholders = ids.map(() => "?").join(",");
    const [rows] = await db.query(
      `
      SELECT id, name, description, cooldown_seconds, cooldown_lv1, cooldown_lv2,
             icon, effect_type, effect_value, fx_type, fx_config, art_lv1, art_lv2
      FROM tarots
      WHERE is_published = 1 AND id IN (${placeholders})
      `,
      ids
    );

    const orderMap = new Map(ids.map((id, index) => [Number(id), index]));
    rows.sort((a, b) => orderMap.get(Number(a.id)) - orderMap.get(Number(b.id)));

    return rows;
  },

  async saveActiveTarotIds(userId, tarotIds) {
    const [result] = await db.query(
      `
      UPDATE users
      SET active_tarot_ids = ?
      WHERE id = ?
      `,
      [JSON.stringify(tarotIds), userId]
    );

    return result.affectedRows > 0;
  },

  async getActiveTarotIds(userId) {
    const [rows] = await db.query(
      `
      SELECT active_tarot_ids
      FROM users
      WHERE id = ?
      `,
      [userId]
    );

    if (!rows[0]) return null;

    let tarotIds = [];

    if (rows[0].active_tarot_ids) {
      tarotIds =
        typeof rows[0].active_tarot_ids === "string"
          ? JSON.parse(rows[0].active_tarot_ids)
          : rows[0].active_tarot_ids;
    }

    return tarotIds;
  }
};

export default tarotRepo;
