import db from "../config/db.js";

let tarotSchema;
let characterSchema;
let characterVfxSchema;

async function addColumn(table, definition) {
  try {
    await db.query(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
  } catch (error) {
    if (error.code !== "ER_DUP_FIELDNAME") throw error;
  }
}

export function ensureTarotVisual() {
  return tarotSchema ??= (async () => {
    const columns = [
      "fx_type VARCHAR(30) NOT NULL DEFAULT 'auto'",
      "fx_config JSON NULL",
      "cooldown_lv1 SMALLINT NULL", "cooldown_lv2 SMALLINT NULL",
      "art_lv1 CHAR(36) NULL", "art_lv2 CHAR(36) NULL",
      "is_published TINYINT NOT NULL DEFAULT 1",
      "editor_revision INT NOT NULL DEFAULT 0",
      "editor_draft JSON NULL", "editor_previous JSON NULL",
    ];
    for (const column of columns) await addColumn("tarots", column);
  })().catch(error => {
    tarotSchema = null;
    throw error;
  });
}

export function ensureCharacterVfx() {
  return characterVfxSchema ??= addColumn("character_skills", "fx_config JSON NULL").catch(error => {
    characterVfxSchema = null;
    throw error;
  });
}

export function ensureShopCharacterFlag() {
  return characterSchema ??= addColumn("characters", "shop_only TINYINT NOT NULL DEFAULT 0").catch(error => {
    characterSchema = null;
    throw error;
  });
}
