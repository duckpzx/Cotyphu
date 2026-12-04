import db from "../config/db.js";

const userRepo = {
  async register(username, email, password) {
    const [result] = await db.query(
      "INSERT INTO users (username,email,password,ecoin) VALUES (?,?,?,?)",
      [username, email, password, 200000]
    );

    return result.insertId;
  },

  async findByUsername(username) {
    const [rows] = await db.query(
      "SELECT * FROM users WHERE username=?",
      [username]
    );

    return rows[0];
  },

  async updatePasswordHash(userId, hashedPassword) {
    await db.query(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, userId]
    );
  },

  async buildLoginPayload(user) {
    if (!user) return null;

    const safeUser = { ...user };
    delete safeUser.password;

    if (safeUser.active_tarot_ids) {
      safeUser.active_tarot_ids =
        typeof safeUser.active_tarot_ids === "string"
          ? JSON.parse(safeUser.active_tarot_ids)
          : safeUser.active_tarot_ids;
    } else {
      safeUser.active_tarot_ids = [];
    }

    const [active] = await db.query(`
      SELECT 
        uc.character_id,
        c.name AS characterName,
        uc.active_skin_id,
        COALESCE(cs.skin_number, 1) AS active_skin_number
      FROM user_characters uc
      JOIN characters c ON c.id = uc.character_id
      LEFT JOIN character_skins cs ON cs.id = uc.active_skin_id
      WHERE uc.user_id = ? 
        AND uc.character_id = ?
    `, [safeUser.id, safeUser.active_character_id]);

    const [characters] = await db.query(`
      SELECT 
        uc.character_id AS id,
        c.name,
        uc.active_skin_id,
        COALESCE(cs.skin_number, 1) AS active_skin_number
      FROM user_characters uc
      JOIN characters c ON c.id = uc.character_id
      LEFT JOIN character_skins cs ON cs.id = uc.active_skin_id
      WHERE uc.user_id = ?
    `, [safeUser.id]);

    const [skins] = await db.query(`
      SELECT skin_id 
      FROM user_skins 
      WHERE user_id = ?
    `, [safeUser.id]);

    const [backgrounds] = await db.query(`
      SELECT ub.background_id, b.image_path, b.name
      FROM user_backgrounds ub
      JOIN backgrounds b ON b.id = ub.background_id
      WHERE ub.user_id = ?
    `, [safeUser.id]);

    return {
      user: safeUser,
      active: active[0] || null,
      characters,
      skins,
      backgrounds
    };
  },

  async login(username, password) {
    const [users] = await db.query(
      "SELECT * FROM users WHERE username=? AND password=?",
      [username, password]
    );

    const user = users[0];
    if (!user) return null;
    return await this.buildLoginPayload(user);
  },

  async findById(user_id) {
    const [rows] = await db.query(
      "SELECT * FROM users WHERE id = ?",
      [user_id]
    );

    const user = rows[0];
    if (!user) return null;

    if (user.active_tarot_ids) {
      user.active_tarot_ids =
        typeof user.active_tarot_ids === "string"
          ? JSON.parse(user.active_tarot_ids)
          : user.active_tarot_ids;
    } else {
      user.active_tarot_ids = [];
    }

    return user;
  }
};

export default userRepo;