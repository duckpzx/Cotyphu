// =============================================================================
// src/server/routes/admin/users.admin.routes.js — Admin Overview, Users, VIP & Rooms
// =============================================================================
import express from "express";
import vipService from "../../services/vip.service.js";
import { createPlayerOperations } from "../../services/playerOperations.service.js";

export function createAdminUsersRouter({ adminService, deps }) {
  const router = express.Router();
  const players = createPlayerOperations(deps);

  const playerRequest = work => async (req, res) => {
    try {
      res.json({ success: true, ...await work(req) });
    } catch (error) {
      if (!error.status) console.error("Player operations error", error);
      res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Không tải được dữ liệu quản lý người chơi." });
    }
  };
  router.get("/players", playerRequest(req => players.list(req.query)));
  router.get("/players/analytics", playerRequest(() => players.analytics()));
  router.get("/players/rewards", playerRequest(async () => ({ history: await players.rewardHistory() })));
  router.get("/players/rewards/:id", playerRequest(req => players.rewardRecipients(req.params.id)));
  router.post("/players/rewards/preview", playerRequest(req => players.preview(req.adminUser.id, req.body || {})));
  router.post("/players/rewards/:id/send", playerRequest(req => players.send(req.adminUser.id, req.params.id)));
  router.get("/players/:id", playerRequest(req => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) throw Object.assign(new Error("UID không hợp lệ."), { status: 400 });
    return players.profile(id, req.query.tab);
  }));

  router.get("/me", (req, res) => {
    res.json({ success: true, admin: req.adminUser });
  });

  router.get("/overview", async (req, res) => {
    try {
      res.json(await adminService.getOverview());
    } catch (err) {
      console.error("GET /api/admin/overview error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải thống kê tổng quan" });
    }
  });

  router.get("/overview/stream", (_req, res) => {
    res.set({
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();

    const send = () => {
      if (res.writableNeedDrain || res.writableEnded) return;
      const snapshot = { ...adminService.getOverviewTelemetry(), observed_at: Date.now() };
      res.write(`data: ${JSON.stringify(snapshot)}\n\n`);
      res.flush?.();
    };
    const timer = setInterval(send, 1000);
    // Reopen periodically so the normal Admin middleware revalidates permissions.
    const renew = setTimeout(() => res.end(), 30_000);
    res.once("close", () => {
      clearInterval(timer);
      clearTimeout(renew);
    });
    send();
  });

  // ── USERS & MODERATION ───────────────────────────────────────────
  router.get("/users", async (req, res) => {
    try {
      res.json(await adminService.listUsers(req.query));
    } catch (err) {
      console.error("GET /api/admin/users error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải danh sách người chơi" });
    }
  });

  router.patch("/users/:id", async (req, res) => {
    try {
      const body = req.body || {};
      const result = await adminService.updateUser(req.adminUser.id, req.params.id, body);
      if (result.success && (body.total_topup_vnd !== undefined || body.vip_tier !== undefined)) {
        const vipRes = await vipService.adminUpdateUserVip(req.params.id, {
          total_topup_vnd: body.total_topup_vnd,
          vip_tier: body.vip_tier,
        });
        if (vipRes.success) {
          result.total_topup_vnd = vipRes.total_topup_vnd;
          result.vip_tier = vipRes.vip_tier;
        }
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("PATCH /api/admin/users/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi cập nhật người chơi" });
    }
  });

  router.put("/users/:id/vip", async (req, res) => {
    try {
      const vipRes = await vipService.adminUpdateUserVip(req.params.id, req.body || {});
      res.status(vipRes.success ? 200 : 400).json(vipRes);
    } catch (err) {
      console.error("PUT /api/admin/users/:id/vip error:", err);
      res.status(500).json({ success: false, message: "Lỗi cập nhật cấp VIP" });
    }
  });

  router.post("/users/:id/ban", async (req, res) => {
    try {
      const result = await adminService.banUser(req.adminUser.id, req.params.id, req.body || {});
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/users/:id/ban error:", err);
      res.status(500).json({ success: false, message: "Lỗi khóa người chơi" });
    }
  });

  router.post("/users/:id/unban", async (req, res) => {
    try {
      const result = await adminService.unbanUser(req.adminUser.id, req.params.id);
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/users/:id/unban error:", err);
      res.status(500).json({ success: false, message: "Lỗi mở khóa người chơi" });
    }
  });

  router.post("/users/:id/mute", async (req, res) => {
    try {
      const result = await adminService.muteUser(req.adminUser.id, req.params.id, req.body || {});
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/users/:id/mute error:", err);
      res.status(500).json({ success: false, message: "Lỗi cấm chat người chơi" });
    }
  });

  router.post("/users/:id/unmute", async (req, res) => {
    try {
      const result = await adminService.unmuteUser(req.adminUser.id, req.params.id);
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/users/:id/unmute error:", err);
      res.status(500).json({ success: false, message: "Lỗi gỡ cấm chat" });
    }
  });

  // ── ROOMS ────────────────────────────────────────────────────────
  router.get("/rooms", async (req, res) => {
    try {
      res.json(await adminService.listRooms(req.query));
    } catch (err) {
      console.error("GET /api/admin/rooms error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải danh sách phòng" });
    }
  });

  router.post("/rooms/:id/close", async (req, res) => {
    try {
      res.json(await adminService.forceCloseRoom(req.adminUser.id, req.params.id));
    } catch (err) {
      console.error("POST /api/admin/rooms/:id/close error:", err);
      res.status(500).json({ success: false, message: "Lỗi buộc đóng phòng" });
    }
  });

  router.delete("/rooms/:id", async (req, res) => {
    try {
      res.json(await adminService.deleteRoom(req.adminUser.id, req.params.id));
    } catch (err) {
      console.error("DELETE /api/admin/rooms/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi xóa phòng" });
    }
  });

  // ── QUESTIONS (QUIZ) ─────────────────────────────────────────────

  return router;
}
