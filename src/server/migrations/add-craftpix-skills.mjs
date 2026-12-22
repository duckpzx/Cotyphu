import db from "../config/db.js";
import { CRAFTPIX_SKILLS } from "../../shared/craftpixSkills.js";

try {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    for (const [name, { passive, active }] of Object.entries(CRAFTPIX_SKILLS)) {
      const [rows] = await conn.query("SELECT id FROM characters WHERE name = ? FOR UPDATE", [name]);
      if (rows.length !== 1) throw new Error(`Expected one character named ${name}, found ${rows.length}`);
      await conn.query(`
        INSERT INTO character_skills
          (character_id, passive_name, passive_desc, passive_type, passive_value,
           active_name, active_desc, active_type, active_value, target_mode, energy_cost, fx_type)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'none', 100, ?)
        ON DUPLICATE KEY UPDATE character_id = character_id
      `, [rows[0].id, passive.name, passive.desc, passive.type, passive.value,
        active.name, active.desc, active.type, active.value, active.fx]);
    }
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
  console.log("Craftpix character skills installed.");
} finally {
  await db.end();
}
