import db from "../config/db.js";

let schemaReady;
function ensureRollLimit() {
  schemaReady ??= db.query("SHOW COLUMNS FROM rooms LIKE 'roll_limit'").then(async ([columns]) => {
    if (columns.length) return;
    try {
      await db.query("ALTER TABLE rooms ADD COLUMN roll_limit SMALLINT UNSIGNED NOT NULL DEFAULT 0");
    } catch (error) {
      if (error.code !== "ER_DUP_FIELDNAME") throw error;
    }
  }).catch(error => { schemaReady = null; throw error; });
  return schemaReady;
}

const roomRepo = {
  async createRoom(roomData) {
    await ensureRollLimit();
    const [result] = await db.query(
      `
      INSERT INTO rooms (
        room_type,
        match_mode,
        roll_limit,
        bet_ecoin,
        max_players,
        current_players,
        host_user_id,
        room_status,
        is_private,
        room_password
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        roomData.room_type,
        roomData.match_mode,
        roomData.roll_limit ?? 0,
        roomData.bet_ecoin,
        roomData.max_players,
        roomData.current_players,
        roomData.host_user_id,
        roomData.room_status,
        roomData.is_private,
        roomData.room_password
      ]
    );

    return result.insertId || null;
  },

  async getRoomById(roomId) {
    const [rows] = await db.query(
      `
      SELECT *
      FROM rooms
      WHERE id = ?
      LIMIT 1
      `,
      [roomId]
    );

    return rows[0] || null;
  },

  async getVisibleRooms(roomType = null) {
    await ensureRollLimit();
    let query = `
      SELECT
        id,
        room_type,
        match_mode,
        roll_limit,
        bet_ecoin,
        max_players,
        current_players,
        host_user_id,
        room_status,
        is_private,
        created_at,
        updated_at
      FROM rooms
      WHERE room_status IN ('waiting', 'playing')
    `;
    const params = [];

    if (roomType) {
      query += ` AND room_type = ?`;
      params.push(roomType);
    }

    query += `
      ORDER BY
        CASE WHEN room_status = 'waiting' THEN 0 ELSE 1 END,
        created_at DESC
    `;

    const [rows] = await db.query(query, params);

    return rows;
  },

  async startWaitingRoom(roomId, count) {
    const [result] = await db.query(
      "UPDATE rooms SET room_status = 'playing', updated_at = NOW() WHERE id = ? AND room_status = 'waiting' AND current_players = ?",
      [roomId, count]
    );
    return result.affectedRows === 1;
  },

  async updateRoomStatus(roomId, status) {
    await db.query(
      `UPDATE rooms SET room_status = ?, updated_at = NOW() WHERE id = ?`,
      [status, roomId]
    );
  },

  async updateCurrentPlayers(roomId, count) {
    await db.query(
      `UPDATE rooms SET current_players = ?, updated_at = NOW() WHERE id = ?`,
      [count, roomId]
    );
  },

  async deleteRoom(roomId) {
    await db.query(`DELETE FROM rooms WHERE id = ?`, [roomId]);
  },
};

export default roomRepo;