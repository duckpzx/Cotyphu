// =============================================================================
// src/server/routes/admin/economySupport.admin.routes.js — PayOS Payments & Player Support Center
// =============================================================================
import express from "express";
import adminRepo from "../../repositories/admin.repo.js";
import payosService from "../../services/payos.service.js";
import supportService from "../../services/support.service.js";

export function createAdminEconomySupportRouter({ deps }) {
  const router = express.Router();

  router.get("/payments/summary", async (req, res) => {
    try {
      const [overview, settingsRes] = await Promise.all([
        payosService.getAdminOverviewAndOrders(req.query || {}),
        payosService.getAdminSettings(),
      ]);
      res.json({
        success: true,
        ...overview,
        settings: settingsRes.settings,
        supported_banks: settingsRes.supported_banks,
        default_packages: settingsRes.default_packages,
      });
    } catch (err) {
      console.error("GET /api/admin/payments/summary error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải dữ liệu thanh toán" });
    }
  });

  router.put("/payments/settings", async (req, res) => {
    try {
      const result = await payosService.saveAdminSettings(req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPDATE_PAYMENT_SETTINGS", "payment_settings", 1, {
          bank_code: result.settings?.bank_code,
          bank_account: result.settings?.bank_account,
          maintenance_mode: result.settings?.maintenance_mode,
        });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("PUT /api/admin/payments/settings error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu cấu hình thanh toán" });
    }
  });

  router.post("/payments/orders/:orderCode/approve", async (req, res) => {
    try {
      const result = await payosService.adminApproveOrder(req.params.orderCode, req.adminUser.id, {
        io: deps.io,
        onlineUserSockets: deps.onlineUserSockets,
      });
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "APPROVE_PAYMENT_ORDER", "payment_orders", req.params.orderCode, {
          ecoin: result.ecoin,
        });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/payments/orders/:orderCode/approve error:", err);
      res.status(500).json({ success: false, message: "Lỗi duyệt đơn nạp" });
    }
  });

  router.post("/payments/orders/:orderCode/cancel", async (req, res) => {
    try {
      const result = await payosService.adminCancelOrder(req.params.orderCode);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "CANCEL_PAYMENT_ORDER", "payment_orders", req.params.orderCode);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/payments/orders/:orderCode/cancel error:", err);
      res.status(500).json({ success: false, message: "Lỗi hủy đơn nạp" });
    }
  });

  router.post("/payments/test-webhook", async (req, res) => {
    try {
      const result = await payosService.adminTestWebhookPing();
      res.json(result);
    } catch (err) {
      console.error("POST /api/admin/payments/test-webhook error:", err);
      res.status(500).json({ success: false, message: "Lỗi test webhook" });
    }
  });

  // ── AUDIO STUDIO (QUẢN LÝ FILE NHẠC NỀN & ÂM THANH TRONG MYSQL) ──

  router.get("/support/summary", async (req, res) => {
    try {
      res.json(await supportService.getAdminSummary(req.query || {}));
    } catch (err) {
      console.error("GET /api/admin/support/summary error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải trung tâm hỗ trợ" });
    }
  });

  router.get("/support/tickets/:id", async (req, res) => {
    try {
      res.json(await supportService.getTicketDetail(req.params.id, { isAdmin: true }));
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi tải chi tiết phiếu" });
    }
  });

  router.post("/support/tickets/:id/reply", async (req, res) => {
    try {
      const r = await supportService.replyTicket(req.params.id, {
        senderRole: "ADMIN",
        senderId: req.adminUser.id,
        senderName: req.adminUser.name || req.adminUser.username || "CSKH Admin",
        message: req.body?.message,
      }, { io: deps.io, onlineUserSockets: deps.onlineUserSockets });
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "REPLY_SUPPORT_TICKET", "support_tickets", req.params.id);
      }
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi trả lời phiếu hỗ trợ" });
    }
  });

  router.patch("/support/tickets/:id/status", async (req, res) => {
    try {
      const r = await supportService.updateTicketStatus(req.params.id, req.body?.status, {
        io: deps.io,
        onlineUserSockets: deps.onlineUserSockets,
      });
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPDATE_SUPPORT_STATUS", "support_tickets", req.params.id, { status: r.status });
      }
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi cập nhật trạng thái phiếu" });
    }
  });

  // AI Copilot gợi ý trả lời 1-Click cho CSKH Admin
  router.post("/support/tickets/:id/copilot-draft", async (req, res) => {
    try {
      const r = await supportService.draftCopilotReply(req.params.id);
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi AI Copilot" });
    }
  });

  // Hành động 1-Click trong Ticket (Bù Ecoin / Gỡ Mute)
  router.post("/support/tickets/:id/action", async (req, res) => {
    try {
      const r = await supportService.executeTicketAction(req.params.id, {
        action: req.body?.action,
        amount: req.body?.amount,
        reason: req.body?.reason,
        adminName: req.adminUser.name || req.adminUser.username || "CSKH Admin",
      }, { io: deps.io, onlineUserSockets: deps.onlineUserSockets });
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, `SUPPORT_ACTION_${String(req.body?.action || "").toUpperCase()}`, "support_tickets", req.params.id, { amount: req.body?.amount, reason: req.body?.reason });
      }
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi thực thi hành động CSKH" });
    }
  });

  // CRUD Kho Tri Thức AI (Knowledge Base)
  router.get("/support/kb", async (_req, res) => {
    try { res.json(await supportService.listKbArticles()); }
    catch { res.status(500).json({ success: false, message: "Lỗi tải Kho Tri Thức AI" }); }
  });
  router.post("/support/kb", async (req, res) => {
    try {
      const r = await supportService.saveKbArticle(req.body || {});
      if (r.success) await adminRepo.logAudit(req.adminUser.id, "SAVE_SUPPORT_KB", "support_kb_articles", r.id, { title: req.body?.title });
      res.status(r.success ? 200 : 400).json(r);
    } catch { res.status(500).json({ success: false, message: "Lỗi lưu bài tri thức AI" }); }
  });
  router.delete("/support/kb/:id", async (req, res) => {
    try {
      const r = await supportService.deleteKbArticle(req.params.id);
      await adminRepo.logAudit(req.adminUser.id, "DELETE_SUPPORT_KB", "support_kb_articles", req.params.id);
      res.json(r);
    } catch { res.status(500).json({ success: false, message: "Lỗi xóa bài tri thức AI" }); }
  });

  // CRUD Mẫu Phản Hồi Nhanh (Macros)
  router.get("/support/macros", async (_req, res) => {
    try { res.json(await supportService.listMacros()); }
    catch { res.status(500).json({ success: false, message: "Lỗi tải mẫu phản hồi nhanh" }); }
  });
  router.post("/support/macros", async (req, res) => {
    try {
      const r = await supportService.saveMacro(req.body || {});
      if (r.success) await adminRepo.logAudit(req.adminUser.id, "SAVE_SUPPORT_MACRO", "support_macros", r.id, { title: req.body?.title });
      res.status(r.success ? 200 : 400).json(r);
    } catch { res.status(500).json({ success: false, message: "Lỗi lưu mẫu phản hồi nhanh" }); }
  });
  router.delete("/support/macros/:id", async (req, res) => {
    try {
      const r = await supportService.deleteMacro(req.params.id);
      await adminRepo.logAudit(req.adminUser.id, "DELETE_SUPPORT_MACRO", "support_macros", req.params.id);
      res.json(r);
    } catch { res.status(500).json({ success: false, message: "Lỗi xóa mẫu phản hồi" }); }
  });

  // Luật SLA & Tự động định tuyến (Auto-Triage)
  router.get("/support/sla-rules", async (_req, res) => {
    try { res.json(await supportService.listSlaRules()); }
    catch { res.status(500).json({ success: false, message: "Lỗi tải cấu hình SLA" }); }
  });
  router.put("/support/sla-rules", async (req, res) => {
    try {
      const r = await supportService.saveSlaRules(req.body?.rules || []);
      await adminRepo.logAudit(req.adminUser.id, "UPDATE_SUPPORT_SLA_RULES", "support_sla_rules", 0);
      res.json(r);
    } catch { res.status(500).json({ success: false, message: "Lỗi lưu cấu hình SLA" }); }
  });

  // ── PHÁT THÔNG BÁO CHẠY CHỮ CHAT THẾ GIỚI ───────────────────────
  const DEFAULT_WORLD_MSG = "🔥 [HỆ THỐNG] CHÀO MỪNG ĐẾN VỚI CHAT THẾ GIỚI — CỜ TỶ PHÚ ONLINE • GIAO LƯU VĂN MINH & CHÚC BẠN CHƠI VUI! 🔥";

  return router;
}
