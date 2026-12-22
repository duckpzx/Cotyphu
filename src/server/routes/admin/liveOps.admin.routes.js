// =============================================================================
// src/server/routes/admin/liveOps.admin.routes.js — Release Sessions, Radar & Maintenance
// =============================================================================
import express from "express";
import liveOpsService from "../../services/liveOps.service.js";

export function createAdminLiveOpsRouter() {
  const router = express.Router();

  // Tổng quan: trạng thái máy chủ + radar người đang chơi/dừng + danh sách phiên + catalogs
  router.get("/liveops/overview", async (_req, res) => {
    try {
      res.json(await liveOpsService.getOverview());
    } catch (err) {
      console.error("GET /api/admin/liveops/overview error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải bảng điều khiển Phát Hành & Bảo Trì" });
    }
  });

  // Đổi trạng thái máy chủ: ONLINE / DRAINING / MAINTENANCE
  router.post("/liveops/mode", async (req, res) => {
    try {
      const r = await liveOpsService.setServerMode(req.body || {}, req.adminUser.id);
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/liveops/mode error:", err);
      res.status(500).json({ success: false, message: "Lỗi cập nhật trạng thái máy chủ" });
    }
  });

  // Đóng 1 trận đang chạy an toàn (khi cần bảo trì khẩn cấp)
  router.post("/liveops/matches/:roomId/abort", async (req, res) => {
    try {
      const r = await liveOpsService.safeAbortMatch(req.params.roomId, {
        reason: req.body?.reason,
        adminId: req.adminUser.id,
      });
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/liveops/matches/:roomId/abort error:", err);
      res.status(500).json({ success: false, message: "Lỗi đóng trận đấu" });
    }
  });

  // Đóng toàn bộ trận đang chạy an toàn
  router.post("/liveops/matches/abort-all", async (req, res) => {
    try {
      const r = await liveOpsService.safeAbortAllMatches({
        reason: req.body?.reason,
        adminId: req.adminUser.id,
      });
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/liveops/matches/abort-all error:", err);
      res.status(500).json({ success: false, message: "Lỗi đóng toàn bộ trận đấu" });
    }
  });

  // Tạo Phiên Nháp mới (mặc định nhân bản từ bản LIVE hoặc 1 phiên cũ)
  router.post("/liveops/releases", async (req, res) => {
    try {
      const r = await liveOpsService.createDraft(req.body || {}, req.adminUser.id);
      res.status(r.success ? 201 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/liveops/releases error:", err);
      res.status(500).json({ success: false, message: "Lỗi tạo phiên phát hành nháp" });
    }
  });

  // Cập nhật Phiên Nháp
  router.put("/liveops/releases/:id", async (req, res) => {
    try {
      const r = await liveOpsService.updateDraft(req.params.id, req.body || {}, req.adminUser.id);
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("PUT /api/admin/liveops/releases/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi cập nhật phiên nháp" });
    }
  });

  // Xóa Phiên Nháp
  router.delete("/liveops/releases/:id", async (req, res) => {
    try {
      const r = await liveOpsService.deleteDraft(req.params.id, req.adminUser.id);
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("DELETE /api/admin/liveops/releases/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi xóa phiên nháp" });
    }
  });

  // ĐỒNG BỘ 1 LẦN (Publish ngay hoặc Chờ rút trận rồi tự đồng bộ)
  router.post("/liveops/releases/:id/publish", async (req, res) => {
    try {
      const r = await liveOpsService.publishRelease(req.params.id, {
        adminId: req.adminUser.id,
        strategy: req.body?.strategy === "drain" ? "drain" : "immediate",
        drainMinutes: Number(req.body?.drainMinutes || 5),
      });
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/liveops/releases/:id/publish error:", err);
      res.status(500).json({ success: false, message: "Lỗi đồng bộ phiên phát hành" });
    }
  });

  // Khôi phục 1 click (Rollback về phiên cũ)
  router.post("/liveops/releases/:id/rollback", async (req, res) => {
    try {
      const r = await liveOpsService.publishRelease(req.params.id, {
        adminId: req.adminUser.id,
        strategy: "immediate",
        isRollback: true,
      });
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/liveops/releases/:id/rollback error:", err);
      res.status(500).json({ success: false, message: "Lỗi khôi phục phiên bản" });
    }
  });

  // Hẹn giờ tự động phát hành
  router.post("/liveops/releases/:id/schedule", async (req, res) => {
    try {
      const r = await liveOpsService.scheduleRelease(req.params.id, req.body || {}, req.adminUser.id);
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/liveops/releases/:id/schedule error:", err);
      res.status(500).json({ success: false, message: "Lỗi hẹn giờ phát hành" });
    }
  });

  // Hủy lịch hẹn phát hành
  router.post("/liveops/releases/:id/cancel-schedule", async (req, res) => {
    try {
      const r = await liveOpsService.cancelSchedule(req.params.id, req.adminUser.id);
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/liveops/releases/:id/cancel-schedule error:", err);
      res.status(500).json({ success: false, message: "Lỗi hủy lịch hẹn" });
    }
  });

  return router;
}
