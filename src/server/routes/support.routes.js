// =============================================================================
// src/server/routes/support.routes.js — Player Support Center (AI + Diagnostics + Tickets)
// =============================================================================
import express from "express";
import jwt from "jsonwebtoken";
import supportService from "../services/support.service.js";

export function createSupportRouter({ SECRET, io, onlineUserSockets }) {
  const router = express.Router();

// ── PLAYER SUPPORT CENTER (TIER 0 AI + TIER 1 DIAGNOSTICS + TIER 2 TICKETS) ─
const getSupportAuthUser = (req) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return null;
  try { return jwt.verify(token, SECRET); } catch { return null; }
};

router.get("/api/support/diagnostics", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try { res.json(await supportService.runDiagnostics(u.id)); }
  catch (err) { res.status(500).json({ success: false, message: "Lỗi chẩn đoán hệ thống" }); }
});

router.post("/api/support/ai-ask", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try { res.json(await supportService.askSupportAI(u.id, req.body?.question)); }
  catch (err) { res.status(500).json({ success: false, message: "Lỗi trợ lý AI" }); }
});

router.get("/api/support/tickets", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try { res.json(await supportService.listUserTickets(u.id)); }
  catch (err) { res.status(500).json({ success: false, message: "Lỗi tải danh sách phiếu" }); }
});

router.post("/api/support/tickets", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await supportService.createTicket(u.id, req.body || {});
    res.status(r.success ? 201 : 400).json(r);
  } catch (err) {
    res.status(500).json({ success: false, message: "Lỗi tạo phiếu hỗ trợ" });
  }
});

router.get("/api/support/tickets/:id", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try { res.json(await supportService.getTicketDetail(req.params.id, { userId: u.id, isAdmin: false })); }
  catch (err) { res.status(500).json({ success: false, message: "Lỗi tải chi tiết phiếu" }); }
});

router.post("/api/support/tickets/:id/reply", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await supportService.replyTicket(req.params.id, {
      senderRole: "USER",
      senderId: u.id,
      senderName: u.name || u.username || "Người chơi",
      message: req.body?.message,
    }, { io, onlineUserSockets });
    res.status(r.success ? 200 : 400).json(r);
  } catch (err) {
    res.status(500).json({ success: false, message: "Lỗi gửi tin nhắn" });
  }
});

router.post("/api/support/tickets/:id/rate", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await supportService.rateTicket(req.params.id, u.id, req.body || {});
    res.status(r.success ? 200 : 400).json(r);
  } catch (err) {
    res.status(500).json({ success: false, message: "Lỗi gửi đánh giá CSAT" });
  }
});


  return router;
}
