// =============================================================================
// src/server/routes/admin.routes.js — Admin Auth Gate & Domain Sub-Router Registry
// =============================================================================
import express from "express";
import requireAdmin from "../middleware/adminAuth.js";
import { createAdminService } from "../services/admin.service.js";
import securityService, { extractClientIp, extractUserAgent } from "../services/security.service.js";
import { createAdminUsersRouter } from "./admin/users.admin.routes.js";
import { createAdminGameConfigRouter } from "./admin/gameConfig.admin.routes.js";
import { createAdminSecurityRouter } from "./admin/security.admin.routes.js";
import { createAdminAssetsRouter } from "./admin/assets.admin.routes.js";
import { createAdminEconomySupportRouter } from "./admin/economySupport.admin.routes.js";
import { createAdminLiveOpsRouter } from "./admin/liveOps.admin.routes.js";
import { createAdminRankSeasonRouter } from "./admin/rankSeason.admin.routes.js";

export function createAdminRouter(deps) {
  const router = express.Router();
  const adminService = createAdminService(deps);

  // Brute-force protection cho Admin login: tối đa 5 lần sai / 15 phút mỗi IP (tắt tạm mặc định, bật/tắt qua Dashboard)
  const ADMIN_LOGIN_MAX_FAILS = 5;
  const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000;
  const adminLoginAttempts = new Map(); // ip -> { count, firstAt, lockedUntil }
  let adminLoginLockoutEnabled = false;

  // Public admin login (kiểm tra role = 'admin' trong service + chống brute-force khi đang bật)
  router.post("/login", async (req, res) => {
    try {
      const ip = extractClientIp(req);
      const ua = extractUserAgent(req);
      const now = Date.now();
      let rec = adminLoginLockoutEnabled ? adminLoginAttempts.get(ip) : null;

      if (adminLoginLockoutEnabled && rec && rec.lockedUntil && rec.lockedUntil > now) {
        const remainMin = Math.ceil((rec.lockedUntil - now) / 60000);
        return res.status(429).json({
          success: false,
          message: `Quá nhiều lần đăng nhập sai. Vui lòng thử lại sau ${remainMin} phút.`,
        });
      }
      if (adminLoginLockoutEnabled && rec && now - rec.firstAt > ADMIN_LOGIN_WINDOW_MS) {
        adminLoginAttempts.delete(ip);
        rec = null;
      }

      const { username, password } = req.body || {};
      const result = await adminService.login(username, password);

      if (result.success) {
        adminLoginAttempts.delete(ip);
        return res.status(200).json(result);
      }

      let nextCount = 0;
      let lockedUntil = 0;
      if (adminLoginLockoutEnabled) {
        nextCount = (rec?.count || 0) + 1;
        lockedUntil = nextCount >= ADMIN_LOGIN_MAX_FAILS ? now + ADMIN_LOGIN_WINDOW_MS : 0;
        adminLoginAttempts.set(ip, {
          count: nextCount,
          firstAt: rec?.firstAt || now,
          lockedUntil,
        });
      }

      securityService.recordEvent({
        username: String(username || "").slice(0, 64) || null,
        ip_address: ip,
        user_agent: ua,
        event_type: lockedUntil ? "ADMIN_BRUTEFORCE_BLOCKED" : "ADMIN_AUTH_FAIL",
        endpoint: "POST /api/admin/login",
        payload: { attempt: nextCount, locked: Boolean(lockedUntil), lockout_enabled: adminLoginLockoutEnabled },
      }).catch(() => {});

      return res.status(lockedUntil ? 429 : 401).json({
        success: false,
        message: lockedUntil
          ? "Tạm khóa đăng nhập 15 phút do nhập sai quá 5 lần."
          : result.message,
      });
    } catch (err) {
      console.error("POST /api/admin/login error:", err);
      res.status(500).json({ success: false, message: "Lỗi server" });
    }
  });

  // Tất cả routes phía dưới yêu cầu JWT Admin hợp lệ
  router.use(requireAdmin);

  // Bật/tắt cơ chế khóa đăng nhập sai 15 phút
  router.get("/security/login-lockout", (req, res) => {
    res.json({
      success: true,
      enabled: adminLoginLockoutEnabled,
      locked_count: adminLoginAttempts.size,
    });
  });

  router.post("/security/login-lockout", (req, res) => {
    const nextVal = Boolean(req.body?.enabled);
    adminLoginLockoutEnabled = nextVal;
    if (!adminLoginLockoutEnabled) {
      adminLoginAttempts.clear();
    }
    res.json({
      success: true,
      enabled: adminLoginLockoutEnabled,
      message: adminLoginLockoutEnabled
        ? "Đã BẬT cơ chế khóa đăng nhập sai (tối đa 5 lần / 15 phút)."
        : "Đã TẮT cơ chế khóa đăng nhập sai & mở khóa mọi IP đang bị chặn.",
    });
  });


  router.use(createAdminUsersRouter({ adminService, deps }));
  router.use(createAdminGameConfigRouter({ adminService, deps }));
  router.use(createAdminSecurityRouter({ adminService, deps }));
  router.use(createAdminAssetsRouter({ deps }));
  router.use(createAdminEconomySupportRouter({ deps }));
  router.use(createAdminLiveOpsRouter());
  router.use(createAdminRankSeasonRouter());

  return router;
}
