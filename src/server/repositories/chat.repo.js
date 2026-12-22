import db from "../config/db.js";

let _lastWorldCleanAt = 0;
let _pmTableReady = null;

const chatRepo = {
  /**
   * Đảm bảo bảng private_messages tồn tại để lưu lịch sử chat riêng giữa bạn bè.
   */
  ensurePmTable() {
    if (!_pmTableReady) {
      _pmTableReady = db.query(`
        CREATE TABLE IF NOT EXISTS private_messages (
          id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          from_id    INT UNSIGNED NOT NULL,
          to_id      INT UNSIGNED NOT NULL,
          message    VARCHAR(500) NOT NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          INDEX idx_pm_pair (from_id, to_id, created_at),
          INDEX idx_pm_rev  (to_id, from_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `).catch((err) => {
        _pmTableReady = null;
        throw err;
      });
    }
    return _pmTableReady;
  },

  async savePmMessage({ from_id, to_id, message }) {
    await this.ensurePmTable();
    const [result] = await db.query(
      `INSERT INTO private_messages (from_id, to_id, message) VALUES (?, ?, ?)`,
      [Number(from_id), Number(to_id), message]
    );
    return result.insertId;
  },

  async getPmHistory({ user_id, friend_id, limit = 50 }) {
    await this.ensurePmTable();
    const uid = Number(user_id);
    const fid = Number(friend_id);
    const [rows] = await db.query(
      `SELECT pm.id, pm.from_id, pm.to_id, pm.message, pm.created_at,
              u.name AS from_name
       FROM private_messages pm
       JOIN users u ON u.id = pm.from_id
       WHERE (pm.from_id = ? AND pm.to_id = ?) OR (pm.from_id = ? AND pm.to_id = ?)
       ORDER BY pm.id DESC
       LIMIT ?`,
      [uid, fid, fid, uid, Number(limit) || 50]
    );
    return rows.reverse();
  },
  /**
   * Lưu tin nhắn vào DB
   */
  async saveMessage({ channel, channel_id = null, user_id, message }) {
    const [result] = await db.query(
      `INSERT INTO chat_messages (channel, channel_id, user_id, message) VALUES (?, ?, ?, ?)`,
      [channel, channel_id, user_id, message]
    );
    return result.insertId;
  },

  /**
   * Lấy lịch sử chat (mới nhất trước)
   * Riêng Chat Thế Giới (channel = 'world') chỉ lưu & hiển thị tin nhắn trong ngày hiện tại (CURDATE()).
   */
  async getHistory({ channel, channel_id = null, limit = 50 }) {
    const isWorld = channel === "world";
    if (isWorld && Date.now() - _lastWorldCleanAt > 60_000) {
      _lastWorldCleanAt = Date.now();
      this.cleanWorldChat().catch(() => {});
    }

    const dayFilter = isWorld ? "AND DATE(cm.created_at) = CURDATE()" : "";
    const [rows] = await db.query(
      `SELECT cm.id, cm.channel, cm.channel_id, cm.user_id, cm.message, cm.created_at,
              u.name AS user_name
       FROM chat_messages cm
       JOIN users u ON u.id = cm.user_id
       WHERE cm.channel = ? AND (cm.channel_id = ? OR (cm.channel_id IS NULL AND ? IS NULL))
       ${dayFilter}
       ORDER BY cm.created_at DESC
       LIMIT ?`,
      [channel, channel_id, channel_id, limit]
    );
    return rows.reverse(); // trả về thứ tự cũ → mới
  },

  /**
   * Xóa tin nhắn Chat Thế Giới của các ngày cũ (chỉ giữ lại trong ngày hiện tại)
   */
  async cleanWorldChat() {
    const [res] = await db.query(
      `DELETE FROM chat_messages WHERE channel = 'world' AND DATE(created_at) < CURDATE()`
    );
    return res?.affectedRows || 0;
  },

  /**
   * Xóa toàn bộ chat của 1 room/game khi kết thúc
   */
  async deleteChannelMessages({ channel, channel_id }) {
    await db.query(
      `DELETE FROM chat_messages WHERE channel = ? AND channel_id = ?`,
      [channel, channel_id]
    );
  }
};

export default chatRepo;
