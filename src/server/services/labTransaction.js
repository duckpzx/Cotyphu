import db from "../config/db.js";

// Serialize purchases and credits on the same wallet, including retries from another tab.
export async function withLabWallet(userId, operation) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[user]] = await conn.query("SELECT ecoin FROM users WHERE id = ? FOR UPDATE", [userId]);
    if (!user) throw new Error("Tài khoản không tồn tại");
    const result = await operation(conn, Number(user.ecoin));
    if (result.success) await conn.commit();
    else await conn.rollback();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
