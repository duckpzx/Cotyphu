// =============================================================================
// src/server/routes/ranking.routes.js — Ranking, Kudos, Public Profile & Season Rewards
// =============================================================================
import express from "express";
import jwt from "jsonwebtoken";
import logger from "../utils/logger.js";
import rankingService from "../services/ranking.service.js";
import rankSeason from "../services/rankSeason.service.js";

export function createRankingRouter(secret) {
  const router = express.Router();
  const getSupportAuthUser = req => {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return null;
    try {
      const claims = jwt.verify(header.slice(7), secret);
      return Number.isSafeInteger(Number(claims.id)) && Number(claims.id) > 0 ? claims : null;
    } catch { return null; }
  };

  router.get("/api/ranking/season/current", async (_req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      const { id, name, starts_ms, ends_ms } = await rankSeason.current();
      res.json({ success: true, season: { id, name, starts_ms, ends_ms }, server_now_ms: Date.now() });
    } catch (error) {
      logger.err("RANKING", "GET /api/ranking/season/current failed", error);
      res.status(503).json({ success: false });
    }
  });

  router.get("/api/ranking/season/progress", async (req, res) => {
    const user = getSupportAuthUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Vui lòng đăng nhập." });
    res.set("Cache-Control", "no-store").json({ success: true, ...await rankSeason.playerProgress(Number(user.id)) });
  });

  router.get("/api/ranking/season/locker", async (req, res) => {
    const user = getSupportAuthUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Vui lòng đăng nhập." });
    const locker = await rankingService.getRankLocker(Number(user.id));
    res.set("Cache-Control", "no-store").json({ success: true, ...locker });
  });

  router.put("/api/ranking/season/locker", async (req, res) => {
    const user = getSupportAuthUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Vui lòng đăng nhập." });
    const seasonId = req.body?.season_id;
    if (seasonId !== null && (!Number.isSafeInteger(seasonId) || seasonId < 1)) {
      return res.status(400).json({ success: false, message: "Phần thưởng không hợp lệ." });
    }
    if (!await rankSeason.equip(Number(user.id), seasonId)) {
      return res.status(403).json({ success: false, message: "Bạn chưa sở hữu phần thưởng này." });
    }
    res.json({ success: true, ...await rankingService.getRankLocker(Number(user.id)) });
  });

  router.post("/api/ranking/season/locker/claim-top", async (req, res) => {
    const user = getSupportAuthUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Vui lòng đăng nhập." });
    const uid = Number(user.id);
    if (!await rankingService.claimTopReward(uid, req.body?.board, req.body?.guardian_id || null)) {
      return res.status(409).json({ success: false, message: "Bạn hiện chưa đủ điều kiện Top 3 để nhận bộ này." });
    }
    res.json({ success: true, ...await rankingService.getRankLocker(uid) });
  });

// ══════════════════════════════════════════════════════════════════
// GET /ranking?type=season|wealth|scholar|streak&user_id=...
// 4 Bảng Xếp Hạng chuyên biệt (Cao Thủ / Tỷ Phú / Trạng Nguyên / Chuỗi Thắng)
// ══════════════════════════════════════════════════════════════════
router.get("/ranking", async (req, res) => {
  try {
    const type = req.query?.type || "season";
    const viewerId = req.query?.user_id ? Number(req.query.user_id) : null;
    const limit = req.query?.limit ? Number(req.query.limit) : 20;
    const data = await rankingService.getLeaderboard(type, { viewerId, limit });
    res.json(data);
  } catch (err) {
    logger.err("RANKING", "GET /ranking failed", err);
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
});

// Thả tim vinh danh người chơi trên BXH (1 lần/ngày)
router.post("/api/ranking/kudos", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await rankingService.giveKudos(u.id, req.body?.to_user_id);
    res.status(r.success ? 200 : 400).json(r);
  } catch (err) {
    logger.err("RANKING", "POST /api/ranking/kudos failed", err);
    res.status(500).json({ success: false, message: "Lỗi máy chủ" });
  }
});

// Soi hồ sơ chi tiết đối thủ từ BXH (Avatar, Skin, Tỷ lệ thắng, IQ, Bộ thẻ Tarot tủ, trạng thái kết bạn)
router.get("/api/ranking/profile/:userId", async (req, res) => {
  const viewer = getSupportAuthUser(req);
  try {
    const r = await rankingService.getPlayerProfile(req.params.userId, { viewerId: viewer?.id || null });
    res.status(r.success ? 200 : 404).json(r);
  } catch (err) {
    logger.err("RANKING", "GET /api/ranking/profile failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải hồ sơ" });
  }
});

// Gửi lời mời kết bạn ngay từ BXH
router.post("/api/ranking/friend-request", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await rankingService.sendFriendRequest(u.id, req.body?.to_user_id);
    res.status(r.success ? 200 : 400).json(r);
  } catch (err) {
    logger.err("RANKING", "POST /api/ranking/friend-request failed", err);
    res.status(500).json({ success: false, message: "Lỗi gửi lời mời kết bạn" });
  }
});

// Lấy danh sách & nhận Quà Mốc Rank (Thương Gia / Triệu Phú / Tỷ Phú / Huyền Thoại)
router.get("/api/ranking/rewards", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await rankingService.getRankRewards(u.id));
  } catch (err) {
    logger.err("RANKING", "GET /api/ranking/rewards failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải quà mốc Rank" });
  }
});

router.post("/api/ranking/rewards/claim", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await rankingService.claimRankReward(u.id, req.body?.milestone_key);
    res.status(r.success ? 200 : 400).json(r);
  } catch (err) {
    logger.err("RANKING", "POST /api/ranking/rewards/claim failed", err);
    res.status(500).json({ success: false, message: "Lỗi nhận quà mốc Rank" });
  }
});


  return router;
}
