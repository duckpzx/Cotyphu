// =============================================================================
// src/server/routes/payment.routes.js — PayOS Top-up & Webhook Routes
// =============================================================================
import express from "express";
import jwt from "jsonwebtoken";
import payosService, { TOPUP_PACKAGES } from "../services/payos.service.js";

export function createPaymentRouter({ SECRET, io, onlineUserSockets }) {
  const router = express.Router();

// ── PAYOS REAL-MONEY TOP-UP & WEBHOOK ──────────────────────────
router.get("/api/payment/packages", async (req, res) => {
  try {
    const cfg = await payosService.getEffectiveConfig();
    res.json({
      success: true,
      packages: cfg.packages,
      maintenance_mode: cfg.maintenanceMode,
      qr_expire_minutes: cfg.qrExpireMinutes,
    });
  } catch (err) {
    res.json({ success: true, packages: TOPUP_PACKAGES, maintenance_mode: false, qr_expire_minutes: 15 });
  }
});

router.post("/api/payment/create", async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
    const decoded = jwt.verify(token, SECRET);
    const result = await payosService.createPaymentOrder(decoded.id, req.body || {});
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    console.error("POST /api/payment/create error:", err.message);
    res.status(401).json({ success: false, message: "Phiên đăng nhập không hợp lệ hoặc lỗi tạo đơn" });
  }
});

router.get("/api/payment/status/:orderCode", async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) return res.status(401).json({ success: false, message: "Thiếu token" });
    const decoded = jwt.verify(token, SECRET);
    const result = await payosService.getOrderStatus(decoded.id, req.params.orderCode, { io, onlineUserSockets });
    res.json(result);
  } catch (err) {
    res.status(401).json({ success: false, message: "Token không hợp lệ" });
  }
});

// Webhook nhận thông tin thanh toán từ payOS (khai báo URL này trong kênh payOS)
const handlePayosWebhookRoute = async (req, res) => {
  try {
    const { httpStatus, payload } = await payosService.handleWebhook(req.body, { io, onlineUserSockets });
    res.status(httpStatus).json(payload);
  } catch (err) {
    console.error("POST payos-webhook error:", err);
    res.status(500).json({ success: false, message: "Webhook error" });
  }
};
router.post("/api/payment/payos-webhook", handlePayosWebhookRoute);
router.post("/api/payment/webhook/payos", handlePayosWebhookRoute);


  return router;
}
