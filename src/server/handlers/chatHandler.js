import chatRepo from "../repositories/chat.repo.js";
import db from "../config/db.js";
import rankingService from "../services/ranking.service.js";
import { seasonStickerId } from "../../shared/rankSeasonCosmetics.js";

// Cache tên user để tránh query DB liên tục
const nameCache = new Map(); // user_id → name

async function getUserName(user_id, fallback) {
  // Ưu tiên fallback (socket.player_name) nếu đã có
  if (fallback && fallback !== "Player") return fallback;
  if (nameCache.has(user_id)) return nameCache.get(user_id);
  try {
    const [rows] = await db.query("SELECT name FROM users WHERE id = ? LIMIT 1", [user_id]);
    const name = rows[0]?.name || "Player";
    nameCache.set(user_id, name);
    // Xóa cache sau 5 phút để tránh stale
    setTimeout(() => nameCache.delete(user_id), 5 * 60 * 1000);
    return name;
  } catch {
    return "Player";
  }
}

// Rate limit đơn giản: max 3 tin/3 giây mỗi user
const rateLimitMap = new Map(); // user_id → [timestamps]
const RATE_LIMIT   = 3;
const RATE_WINDOW  = 3000; // ms
const MAX_LENGTH   = 200;

function isRateLimited(user_id) {
  const now  = Date.now();
  const list = (rateLimitMap.get(user_id) || []).filter(t => now - t < RATE_WINDOW);
  if (list.length >= RATE_LIMIT) return true;
  list.push(now);
  rateLimitMap.set(user_id, list);
  return false;
}

function sanitize(msg) {
  return String(msg || "").trim().slice(0, MAX_LENGTH);
}

/**
 * Kiểm tra người chơi có đang bị cấm chat (mute) không.
 */
async function getMuteError(user_id) {
  try {
    const [rows] = await db.query(
      "SELECT muted_until, mute_reason FROM users WHERE id = ? LIMIT 1",
      [Number(user_id)]
    );
    const row = rows[0];
    if (row?.muted_until) {
      const until = new Date(row.muted_until);
      if (until.getTime() > Date.now()) {
        return `Bạn đang bị cấm chat đến ${until.toLocaleString("vi-VN")}. Lý do: ${row.mute_reason || "Vi phạm quy tắc chat"}`;
      }
    }
  } catch (_) {}
  return null;
}

/**
 * Đăng ký tất cả chat events cho một socket
 * @param {import("socket.io").Socket} socket
 * @param {import("socket.io").Server} io
 */
export function registerChatHandlers(socket, io) {
  const user_id = socket.user_id;

  // ── WORLD CHAT ────────────────────────────────────────────────────────
  socket.on("chat:world:send", async ({ message }) => {
    const msg = sanitize(message);
    if (!msg) return;
    const muteErr = await getMuteError(user_id);
    if (muteErr) {
      socket.emit("chat:error", { message: muteErr });
      return;
    }
    if (isRateLimited(user_id)) {
      socket.emit("chat:error", { message: "Bạn gửi quá nhanh, hãy chờ chút!" });
      return;
    }

    try {
      await chatRepo.saveMessage({ channel: "world", channel_id: null, user_id, message: msg });
      const payload = {
        user_id,
        name:    await getUserName(user_id, socket.player_name),
        message: msg,
        time:    Date.now()
      };
      io.to("chat:world").emit("chat:world:message", payload);
    } catch (err) {
      console.error("chat:world:send error:", err);
    }
  });

  // ── ROOM CHAT ─────────────────────────────────────────────────────────
  socket.on("chat:room:send", async ({ message }) => {
    const room_id = socket.current_room_id;
    if (!room_id) return;

    const msg = sanitize(message);
    if (!msg) return;
    const muteErr = await getMuteError(user_id);
    if (muteErr) {
      socket.emit("chat:error", { message: muteErr });
      return;
    }
    if (isRateLimited(user_id)) {
      socket.emit("chat:error", { message: "Bạn gửi quá nhanh!" });
      return;
    }

    try {
      await chatRepo.saveMessage({ channel: "room", channel_id: room_id, user_id, message: msg });
      const payload = {
        user_id,
        name:    await getUserName(user_id, socket.player_name),
        message: msg,
        time:    Date.now()
      };
      io.to(`room_${room_id}`).emit("chat:room:message", payload);
    } catch (err) {
      console.error("chat:room:send error:", err);
    }
  });

  // ── ROOM CHAT HISTORY ─────────────────────────────────────────────────
  socket.on("chat:room:history:get", async () => {
    const room_id = socket.current_room_id;
    if (!room_id) return;
    try {
      const history = await chatRepo.getHistory({ channel: "room", channel_id: room_id, limit: 30 });
      socket.emit("chat:room:history", history.map(r => ({
        user_id: r.user_id,
        name:    r.user_name,
        message: r.message,
        time:    new Date(r.created_at).getTime()
      })));
    } catch (err) {
      console.error("chat:room:history:get error:", err);
    }
  });

  // ── GAME CHAT ─────────────────────────────────────────────────────────
  socket.on("chat:game:send", async ({ message } = {}) => {
    const game_id = socket.current_game_id || socket.game_room_id;
    if (!game_id) return;

    const msg = sanitize(message);
    if (!msg) return;
    const muteErr = await getMuteError(user_id);
    if (muteErr) {
      socket.emit("chat:error", { message: muteErr });
      return;
    }
    if (isRateLimited(user_id)) {
      socket.emit("chat:error", { message: "Bạn gửi quá nhanh!" });
      return;
    }

    try {
      const guardianId = seasonStickerId(msg);
      const sticker = guardianId ? await rankingService.getRankSticker(user_id, guardianId) : null;
      if (guardianId && !sticker) {
        socket.emit("chat:error", { message: "Bạn chưa có biểu cảm linh vật này." });
        return;
      }
      if (!socket.data?.boardDemo) {
        await chatRepo.saveMessage({ channel: "game", channel_id: game_id, user_id, message: msg });
      }
      const payload = {
        user_id,
        name:    await getUserName(user_id, socket.player_name),
        message: msg,
        time:    Date.now(),
        sticker,
      };
      io.to(`game_${game_id}`).emit("chat:game:message", payload);
    } catch (err) {
      console.error("chat:game:send error:", err);
    }
  });

  // ── GAME CHAT HISTORY ─────────────────────────────────────────────────
  socket.on("chat:game:history:get", async () => {
    const game_id = socket.current_game_id || socket.game_room_id;
    if (!game_id) return;
    if (socket.data?.boardDemo) {
      socket.emit("chat:game:history", []);
      return;
    }
    try {
      const history = await chatRepo.getHistory({ channel: "game", channel_id: game_id, limit: 50 });
      const stickers = new Map();
      const messages = await Promise.all(history.map(async r => {
        const id = seasonStickerId(r.message);
        const key = `${r.user_id}:${id}`;
        if (id && !stickers.has(key)) stickers.set(key, rankingService.getRankSticker(r.user_id, id, { historical: true }).catch(() => null));
        return {
          user_id: r.user_id,
          name:    r.user_name,
          message: r.message,
          time:    new Date(r.created_at).getTime(),
          sticker: id ? await stickers.get(key) : null,
        };
      }));
      socket.emit("chat:game:history", messages);
    } catch (err) {
      console.error("chat:game:history:get error:", err);
    }
  });

  // ── JOIN WORLD CHAT ROOM ──────────────────────────────────────────────
  socket.on("chat:world:join", async () => {
    socket.join("chat:world");
    try {
      const history = await chatRepo.getHistory({ channel: "world", channel_id: null, limit: 30 });
      socket.emit("chat:world:history", history.map(r => ({
        user_id:  r.user_id,
        name:     r.user_name,
        message:  r.message,
        time:     new Date(r.created_at).getTime()
      })));
    } catch (err) {
      console.error("chat:world:join history error:", err);
    }
  });

  // ── LEAVE WORLD CHAT ROOM ─────────────────────────────────────────────
  socket.on("chat:world:leave", () => {
    socket.leave("chat:world");
  });

  // ── PRIVATE MESSAGE (PM) — lưu DB để đọc được tin nhắn gửi trước khi mở ──
  socket.on("chat:pm:send", async ({ to_id, message }) => {
    const msg = sanitize(message);
    const targetId = Number(to_id);
    if (!msg || !targetId) return;
    if (isRateLimited(user_id)) {
      socket.emit("chat:error", { message: "Gửi quá nhanh, chờ chút!" });
      return;
    }
    try {
      const name = await getUserName(user_id, socket.player_name);
      let msgId = null;
      try {
        msgId = await chatRepo.savePmMessage({ from_id: user_id, to_id: targetId, message: msg });
      } catch (dbErr) {
        console.error("chat:pm:send save DB error:", dbErr);
      }
      const payload = {
        id:      msgId,
        from_id: Number(user_id),
        to_id:   targetId,
        name,
        message: msg,
        time:    Date.now(),
      };
      // Gửi cho tất cả socket của người nhận
      const allSockets = await io.fetchSockets();
      allSockets
        .filter(s => Number(s.user_id) === targetId)
        .forEach(s => s.emit("chat:pm:message", payload));
      // Gửi lại cho người gửi
      socket.emit("chat:pm:message", payload);
    } catch (err) {
      console.error("chat:pm:send error:", err);
    }
  });

  // ── PRIVATE MESSAGE HISTORY — tải lại tin nhắn đã gửi trước khi mở khung chat ──
  socket.on("chat:pm:history", async ({ friend_id } = {}) => {
    const fid = Number(friend_id);
    if (!fid) return;
    try {
      const rows = await chatRepo.getPmHistory({ user_id, friend_id: fid, limit: 50 });
      socket.emit("chat:pm:history", {
        friend_id: fid,
        messages: rows.map(r => ({
          id:      r.id,
          from_id: Number(r.from_id),
          to_id:   Number(r.to_id),
          name:    r.from_name || `User ${r.from_id}`,
          message: r.message,
          time:    new Date(r.created_at).getTime(),
        })),
      });
    } catch (err) {
      console.error("chat:pm:history error:", err);
    }
  });
}

/**
 * Dọn dẹp world chat cũ — gọi mỗi giờ
 */
export function startChatCleanupJob() {
  setInterval(async () => {
    try {
      await chatRepo.cleanWorldChat();
      console.log("🧹 World chat cleaned");
    } catch (err) {
      console.error("Chat cleanup error:", err);
    }
  }, 60 * 60 * 1000); // mỗi 1 giờ
}
