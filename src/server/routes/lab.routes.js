// =============================================================================
// src/server/routes/lab.routes.js — Học Viện Trí Tuệ (Quiz Sprint 60s, Codex, Buffs)
// =============================================================================
import express from "express";
import logger from "../utils/logger.js";
import labService from "../services/lab.service.js";

export function createLabRouter() {
  const router = express.Router();

// ══════════════════════════════════════════════════════════════════
// HỌC VIỆN TRÍ TUỆ (LAB SCENE): Quiz Sprint 60s, Bách Khoa Codex, Chế Tạo Bùa
// ══════════════════════════════════════════════════════════════════
router.get("/api/lab/quiz/start", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await labService.startQuizSprint(u.id));
  } catch (err) {
    logger.err("LAB", "GET /api/lab/quiz/start failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải câu hỏi Quiz 60s" });
  }
});

router.post("/api/lab/quiz/submit", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await labService.submitQuizSprint(u.id, req.body || {}));
  } catch (err) {
    logger.err("LAB", "POST /api/lab/quiz/submit failed", err);
    res.status(500).json({ success: false, message: "Lỗi lưu kết quả Quiz 60s" });
  }
});

router.get("/api/lab/codex", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await labService.getCodex(u.id));
  } catch (err) {
    logger.err("LAB", "GET /api/lab/codex failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải Bách Khoa Toàn Thư" });
  }
});

router.post("/api/lab/codex/claim", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await labService.claimCodexReward(u.id, req.body?.reward_key);
    res.status(r.success ? 200 : 400).json(r);
  } catch (err) {
    logger.err("LAB", "POST /api/lab/codex/claim failed", err);
    res.status(500).json({ success: false, message: "Lỗi nhận thưởng sưu tập" });
  }
});

router.get("/api/lab/buffs", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await labService.getLabBuffs(u.id));
  } catch (err) {
    logger.err("LAB", "GET /api/lab/buffs failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải Bùa Trợ Chiến" });
  }
});

router.post("/api/lab/buffs/craft", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await labService.craftLabBuff(u.id, req.body?.buff_key);
    res.status(r.success ? 200 : 400).json(r);
  } catch (err) {
    logger.err("LAB", "POST /api/lab/buffs/craft failed", err);
    res.status(500).json({ success: false, message: "Lỗi chế tạo bùa" });
  }
});

  return router;
}
