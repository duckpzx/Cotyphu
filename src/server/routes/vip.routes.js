import express from "express";
import jwt from "jsonwebtoken";
import vipService from "../services/vip.service.js";

const JWT_SECRET = process.env.JWT_SECRET || "secret_key";

function extractUserId(req) {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) {
    try {
      const decoded = jwt.verify(auth.slice(7), JWT_SECRET);
      if (decoded?.id) return Number(decoded.id);
    } catch {}
  }
  const fallback = Number(req.query?.user_id || req.body?.user_id || 0);
  return fallback > 0 ? fallback : 0;
}

export function createVipRouter() {
  const router = express.Router();

  // GET /api/vip/status
  router.get("/status", async (req, res) => {
    try {
      const userId = extractUserId(req);
      if (!userId) return res.status(401).json({ success: false, message: "Chưa đăng nhập" });
      const data = await vipService.getVipStatus(userId);
      return res.json(data);
    } catch (err) {
      return res.status(500).json({ success: false, message: "Lỗi tải thông tin Cấp Đánh Giá" });
    }
  });

  // POST /api/vip/claim
  router.post("/claim", async (req, res) => {
    try {
      const userId = extractUserId(req);
      if (!userId) return res.status(401).json({ success: false, message: "Chưa đăng nhập" });
      const tier = req.body?.tier;
      const result = await vipService.claimVipMilestone(userId, tier);
      return res.json(result);
    } catch (err) {
      return res.status(500).json({ success: false, message: "Lỗi nhận quà mốc Cấp Đánh Giá" });
    }
  });

  return router;
}

export default createVipRouter;
