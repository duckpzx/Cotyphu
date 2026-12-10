// =============================================================================
// src/server/routes/admin/security.admin.routes.js — Audit Logs, SOC Security & Live Console
// =============================================================================
import express from "express";
import adminRepo from "../../repositories/admin.repo.js";
import securityService from "../../services/security.service.js";
import systemConsoleService from "../../services/systemConsole.service.js";

export function createAdminSecurityRouter({ adminService, deps }) {
  const router = express.Router();

  router.get("/audit-logs", async (req, res) => {
    try {
      res.json(await adminService.getAuditLogs(req.query.limit));
    } catch (err) {
      console.error("GET /api/admin/audit-logs error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải nhật ký quản trị" });
    }
  });

  // ── SECURITY TELEMETRY & SOC ─────────────────────────────────────
  router.get("/security/summary", async (req, res) => {
    try {
      res.json(await securityService.getSummary());
    } catch (err) {
      console.error("GET /api/admin/security/summary error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải tổng quan an ninh" });
    }
  });

  router.get("/security/events", async (req, res) => {
    try {
      res.json(await securityService.listEvents(req.query));
    } catch (err) {
      console.error("GET /api/admin/security/events error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải nhật ký an ninh" });
    }
  });

  router.get("/security/events/export", async (req, res) => {
    try {
      const { events } = await securityService.listEvents({ ...req.query, limit: 500 });
      const header = ["id", "created_at", "user_id", "username", "ip_address", "event_type", "severity", "risk_score", "endpoint", "user_agent", "payload_summary"];
      const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const lines = [
        header.join(","),
        ...events.map(ev => header.map(k => csvCell(ev[k])).join(",")),
      ];
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="security_events_${Date.now()}.csv"`);
      res.send("\uFEFF" + lines.join("\n"));
    } catch (err) {
      console.error("GET /api/admin/security/events/export error:", err);
      res.status(500).json({ success: false, message: "Lỗi xuất CSV" });
    }
  });

  router.get("/security/blacklist", async (req, res) => {
    try {
      res.json(await securityService.listBlacklist());
    } catch (err) {
      console.error("GET /api/admin/security/blacklist error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải danh sách IP bị chặn" });
    }
  });

  router.post("/security/blacklist", async (req, res) => {
    try {
      const result = await securityService.addBlacklist(req.adminUser.id, req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "BLOCK_IP", "ip", req.body?.ip_address, req.body);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/security/blacklist error:", err);
      res.status(500).json({ success: false, message: "Lỗi chặn IP" });
    }
  });

  router.delete("/security/blacklist/:id", async (req, res) => {
    try {
      const result = await securityService.removeBlacklist(req.params.id);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "UNBLOCK_IP", "ip", req.params.id);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("DELETE /api/admin/security/blacklist/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi gỡ chặn IP" });
    }
  });

  router.get("/security/sessions", async (req, res) => {
    try {
      res.json(await securityService.listSessions(req.query.limit));
    } catch (err) {
      console.error("GET /api/admin/security/sessions error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải nhật ký phiên IP" });
    }
  });

  // ── NPC / SPRITE STUDIO (UPLOAD TRỰC TIẾP VÀO Ổ CỨNG DỰ ÁN) ──────

  router.get("/console/logs", (req, res) => {
    res.json(systemConsoleService.queryLogs(req.query));
  });

  router.post("/console/clear", (req, res) => {
    res.json(systemConsoleService.clearLogs());
  });

  // ── RATING (BXH) & LAB (NGHIÊN CỨU) VISUAL SCENE EDITOR ──────────

  return router;
}
