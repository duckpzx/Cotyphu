import dotenv from "dotenv";
dotenv.config({ quiet: true });
import jwt from "jsonwebtoken";
import adminRepo from "../repositories/admin.repo.js";
import securityService, { extractClientIp, extractUserAgent } from "../services/security.service.js";

/**
 * Middleware xác thực JWT Token cho kết nối Socket.IO:
 * 1. Trích xuất IP & User-Agent, kiểm tra IP Blacklist (SOC).
 * 2. Xác thực JWT Token từ socket.handshake.auth.token (hoặc Authorization header).
 * 3. Kiểm tra trạng thái khóa tài khoản (Ban) trong DB.
 */
export function createSocketAuthMiddleware({
  secret = process.env.JWT_SECRET,
  secService = securityService,
  moderationRepo = adminRepo,
} = {}) {
  return async function socketAuthMiddleware(socket, next) {
    try {
      const ip = extractClientIp(socket.handshake);
      const ua = extractUserAgent(socket.handshake);
      socket.client_ip = ip;
      socket.user_agent = ua;

      // 1. Chặn IP nằm trong Blacklist
      const blockedIp = secService?.isIpBlocked?.(ip);
      if (blockedIp) {
        secService.recordEvent?.({
          ip_address: ip,
          user_agent: ua,
          event_type: "IP_BLOCKED",
          endpoint: "socket:handshake",
          payload: { reason: blockedIp.reason },
        });
        return next(new Error(`IP bị chặn: ${blockedIp.reason}`));
      }

      // 2. Lấy & xác thực JWT Token
      const authHeader = socket.handshake.headers?.authorization || "";
      const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
      const token = socket.handshake.auth?.token || bearerToken;
      if (!token) return next(new Error("No token"));

      const decoded = jwt.verify(token, secret);
      socket.user_id = decoded.id;
      socket.user_role = decoded.role || null;

      // 3. Chặn socket nếu tài khoản đang bị khóa (Ban) & lấy role thực từ DB nếu cần
      try {
        const mod = await moderationRepo?.getUserModerationStatus?.(decoded.id);
        if (mod?.role) socket.user_role = mod.role;
        if (mod && Number(mod.is_banned) === 1) {
          const until = mod.banned_until ? new Date(mod.banned_until) : null;
          if (!until || until.getTime() > Date.now()) {
            return next(new Error(`Tài khoản bị khóa: ${mod.ban_reason || "Vi phạm quy định"}`));
          }
        }
      } catch (_) {}

      return next();
    } catch (err) {
      return next(new Error("Invalid token"));
    }
  };
}

const socketAuthMiddleware = createSocketAuthMiddleware();
export default socketAuthMiddleware;
