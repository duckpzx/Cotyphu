import db from "../config/db.js";
import logger from "../utils/logger.js";

const VALID_SKINS = new Set(["ruby", "jade", "ocean", "amber", "ivory", "custom"]);
const VALID_THROW_DIRS = new Set(["top_right", "top_left", "bottom_right", "bottom_left", "bottom_center"]);
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const DEFAULT_CONFIG = {
  dice_skin: "ruby",
  dice_custom_light: "#ff9b70",
  dice_custom_mid: "#ef233c",
  dice_custom_dark: "#800f2f",
  dice_custom_pip: "#fff8f0",
  btn_color_top: "#fff799",
  btn_color_mid: "#ffd426",
  btn_color_bot: "#cc7400",
  arc_color_start: "#34d399",
  arc_color_mid: "#facc15",
  arc_color_end: "#f43f5e",
  throw_dir: "top_right",
  land_x: 0.508,
  land_y: 0.435,
  land_spread: 36,
  die1_dx: -36,
  die1_dy: -18,
  die2_dx: 36,
  die2_dy: 18,
  dice_scale: 1.0,
};

function cleanHex(val, fallback) {
  const s = String(val || "").trim();
  return HEX_RE.test(s) ? s.toLowerCase() : fallback;
}

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

let _cache = null;
let _cacheAt = 0;

const diceConfigService = {
  async ensureDiceSchema() {
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS dice_settings (
          id TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
          dice_skin VARCHAR(20) NOT NULL DEFAULT 'ruby',
          dice_custom_light VARCHAR(16) NOT NULL DEFAULT '#ff9b70',
          dice_custom_mid VARCHAR(16) NOT NULL DEFAULT '#ef233c',
          dice_custom_dark VARCHAR(16) NOT NULL DEFAULT '#800f2f',
          dice_custom_pip VARCHAR(16) NOT NULL DEFAULT '#fff8f0',
          btn_color_top VARCHAR(16) NOT NULL DEFAULT '#fff799',
          btn_color_mid VARCHAR(16) NOT NULL DEFAULT '#ffd426',
          btn_color_bot VARCHAR(16) NOT NULL DEFAULT '#cc7400',
          arc_color_start VARCHAR(16) NOT NULL DEFAULT '#34d399',
          arc_color_mid VARCHAR(16) NOT NULL DEFAULT '#facc15',
          arc_color_end VARCHAR(16) NOT NULL DEFAULT '#f43f5e',
          throw_dir VARCHAR(24) NOT NULL DEFAULT 'top_right',
          land_x DECIMAL(5,3) NOT NULL DEFAULT 0.508,
          land_y DECIMAL(5,3) NOT NULL DEFAULT 0.435,
          land_spread INT NOT NULL DEFAULT 36,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      // Tự động bổ sung cột mới nếu bảng đã được tạo ở phiên bản trước
      const extraCols = [
        "ALTER TABLE dice_settings ADD COLUMN throw_dir VARCHAR(24) NOT NULL DEFAULT 'top_right'",
        "ALTER TABLE dice_settings ADD COLUMN land_x DECIMAL(5,3) NOT NULL DEFAULT 0.508",
        "ALTER TABLE dice_settings ADD COLUMN land_y DECIMAL(5,3) NOT NULL DEFAULT 0.435",
        "ALTER TABLE dice_settings ADD COLUMN land_spread INT NOT NULL DEFAULT 36",
        "ALTER TABLE dice_settings ADD COLUMN die1_dx INT NOT NULL DEFAULT -36",
        "ALTER TABLE dice_settings ADD COLUMN die1_dy INT NOT NULL DEFAULT -18",
        "ALTER TABLE dice_settings ADD COLUMN die2_dx INT NOT NULL DEFAULT 36",
        "ALTER TABLE dice_settings ADD COLUMN die2_dy INT NOT NULL DEFAULT 18",
        "ALTER TABLE dice_settings ADD COLUMN dice_scale DECIMAL(4,2) NOT NULL DEFAULT 1.00",
      ];
      for (const sql of extraCols) {
        try { await db.query(sql); } catch {}
      }

      await db.query(`INSERT IGNORE INTO dice_settings (id) VALUES (1)`);
      logger.ok("DICE", "Verified table: dice_settings");
    } catch (err) {
      logger.err("DICE", "ensureDiceSchema failed", err);
    }
  },

  invalidateCache() {
    _cache = null;
    _cacheAt = 0;
  },

  async getConfig({ bypassCache = false } = {}) {
    const now = Date.now();
    if (!bypassCache && _cache && now - _cacheAt < 5000) {
      return _cache;
    }
    let row = null;
    try {
      const [rows] = await db.query("SELECT * FROM dice_settings WHERE id = 1 LIMIT 1");
      row = rows[0] || null;
    } catch {}

    const result = {
      success: true,
      dice_skin: VALID_SKINS.has(row?.dice_skin) ? row.dice_skin : DEFAULT_CONFIG.dice_skin,
      dice_custom_light: cleanHex(row?.dice_custom_light, DEFAULT_CONFIG.dice_custom_light),
      dice_custom_mid:   cleanHex(row?.dice_custom_mid,   DEFAULT_CONFIG.dice_custom_mid),
      dice_custom_dark:  cleanHex(row?.dice_custom_dark,  DEFAULT_CONFIG.dice_custom_dark),
      dice_custom_pip:   cleanHex(row?.dice_custom_pip,   DEFAULT_CONFIG.dice_custom_pip),
      btn_color_top:     cleanHex(row?.btn_color_top,     DEFAULT_CONFIG.btn_color_top),
      btn_color_mid:     cleanHex(row?.btn_color_mid,     DEFAULT_CONFIG.btn_color_mid),
      btn_color_bot:     cleanHex(row?.btn_color_bot,     DEFAULT_CONFIG.btn_color_bot),
      arc_color_start:   cleanHex(row?.arc_color_start,   DEFAULT_CONFIG.arc_color_start),
      arc_color_mid:     cleanHex(row?.arc_color_mid,     DEFAULT_CONFIG.arc_color_mid),
      arc_color_end:     cleanHex(row?.arc_color_end,     DEFAULT_CONFIG.arc_color_end),
      throw_dir:   VALID_THROW_DIRS.has(row?.throw_dir) ? row.throw_dir : DEFAULT_CONFIG.throw_dir,
      land_x:      Number(clampNum(row?.land_x, 0.18, 0.82, DEFAULT_CONFIG.land_x).toFixed(3)),
      land_y:      Number(clampNum(row?.land_y, 0.22, 0.78, DEFAULT_CONFIG.land_y).toFixed(3)),
      land_spread: Math.round(clampNum(row?.land_spread, 22, 80, DEFAULT_CONFIG.land_spread)),
      die1_dx:     Math.round(clampNum(row?.die1_dx, -180, 180, DEFAULT_CONFIG.die1_dx)),
      die1_dy:     Math.round(clampNum(row?.die1_dy, -140, 140, DEFAULT_CONFIG.die1_dy)),
      die2_dx:     Math.round(clampNum(row?.die2_dx, -180, 180, DEFAULT_CONFIG.die2_dx)),
      die2_dy:     Math.round(clampNum(row?.die2_dy, -140, 140, DEFAULT_CONFIG.die2_dy)),
      dice_scale:  Number(clampNum(row?.dice_scale, 0.65, 1.6, DEFAULT_CONFIG.dice_scale).toFixed(2)),
      updated_at: row?.updated_at || null,
    };
    _cache = result;
    _cacheAt = now;
    return result;
  },

  async saveConfig(body = {}, { io } = {}) {
    const cur = await this.getConfig({ bypassCache: true });
    const next = {
      dice_skin: VALID_SKINS.has(String(body.dice_skin)) ? String(body.dice_skin) : cur.dice_skin,
      dice_custom_light: cleanHex(body.dice_custom_light, cur.dice_custom_light),
      dice_custom_mid:   cleanHex(body.dice_custom_mid,   cur.dice_custom_mid),
      dice_custom_dark:  cleanHex(body.dice_custom_dark,  cur.dice_custom_dark),
      dice_custom_pip:   cleanHex(body.dice_custom_pip,   cur.dice_custom_pip),
      btn_color_top:     cleanHex(body.btn_color_top,     cur.btn_color_top),
      btn_color_mid:     cleanHex(body.btn_color_mid,     cur.btn_color_mid),
      btn_color_bot:     cleanHex(body.btn_color_bot,     cur.btn_color_bot),
      arc_color_start:   cleanHex(body.arc_color_start,   cur.arc_color_start),
      arc_color_mid:     cleanHex(body.arc_color_mid,     cur.arc_color_mid),
      arc_color_end:     cleanHex(body.arc_color_end,     cur.arc_color_end),
      throw_dir:   VALID_THROW_DIRS.has(String(body.throw_dir)) ? String(body.throw_dir) : cur.throw_dir,
      land_x:      Number(clampNum(body.land_x, 0.18, 0.82, cur.land_x).toFixed(3)),
      land_y:      Number(clampNum(body.land_y, 0.22, 0.78, cur.land_y).toFixed(3)),
      land_spread: Math.round(clampNum(body.land_spread, 22, 80, cur.land_spread)),
      die1_dx:     Math.round(clampNum(body.die1_dx, -180, 180, cur.die1_dx)),
      die1_dy:     Math.round(clampNum(body.die1_dy, -140, 140, cur.die1_dy)),
      die2_dx:     Math.round(clampNum(body.die2_dx, -180, 180, cur.die2_dx)),
      die2_dy:     Math.round(clampNum(body.die2_dy, -140, 140, cur.die2_dy)),
      dice_scale:  Number(clampNum(body.dice_scale, 0.65, 1.6, cur.dice_scale).toFixed(2)),
    };

    await db.query(
      `INSERT INTO dice_settings (
         id, dice_skin, dice_custom_light, dice_custom_mid, dice_custom_dark, dice_custom_pip,
         btn_color_top, btn_color_mid, btn_color_bot, arc_color_start, arc_color_mid, arc_color_end,
         throw_dir, land_x, land_y, land_spread, die1_dx, die1_dy, die2_dx, die2_dy, dice_scale
       ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         dice_skin = VALUES(dice_skin),
         dice_custom_light = VALUES(dice_custom_light),
         dice_custom_mid = VALUES(dice_custom_mid),
         dice_custom_dark = VALUES(dice_custom_dark),
         dice_custom_pip = VALUES(dice_custom_pip),
         btn_color_top = VALUES(btn_color_top),
         btn_color_mid = VALUES(btn_color_mid),
         btn_color_bot = VALUES(btn_color_bot),
         arc_color_start = VALUES(arc_color_start),
         arc_color_mid = VALUES(arc_color_mid),
         arc_color_end = VALUES(arc_color_end),
         throw_dir = VALUES(throw_dir),
         land_x = VALUES(land_x),
         land_y = VALUES(land_y),
         land_spread = VALUES(land_spread),
         die1_dx = VALUES(die1_dx),
         die1_dy = VALUES(die1_dy),
         die2_dx = VALUES(die2_dx),
         die2_dy = VALUES(die2_dy),
         dice_scale = VALUES(dice_scale)`,
      [
        next.dice_skin,
        next.dice_custom_light, next.dice_custom_mid, next.dice_custom_dark, next.dice_custom_pip,
        next.btn_color_top, next.btn_color_mid, next.btn_color_bot,
        next.arc_color_start, next.arc_color_mid, next.arc_color_end,
        next.throw_dir, next.land_x, next.land_y, next.land_spread,
        next.die1_dx, next.die1_dy, next.die2_dx, next.die2_dy, next.dice_scale,
      ]
    );

    this.invalidateCache();
    const cfg = await this.getConfig({ bypassCache: true });

    if (io) {
      io.emit("dice:config_updated", cfg);
    }
    return cfg;
  },
};

export default diceConfigService;
