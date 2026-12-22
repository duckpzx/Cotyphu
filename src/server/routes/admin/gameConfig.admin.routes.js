// =============================================================================
// src/server/routes/admin/gameConfig.admin.routes.js — Questions, Tarots, Characters, Weather, Dice & Broadcast
// =============================================================================
import express from "express";
import db from "../../config/db.js";
import adminRepo from "../../repositories/admin.repo.js";
import weatherConfigService from "../../services/weatherConfig.service.js";
import diceConfigService from "../../services/diceConfig.service.js";
import { tarotStudio } from "../../services/tarotStudio.service.js";
import { DEFAULT_WORLD_ANNOUNCEMENT, decodeWorldAnnouncement, encodeWorldAnnouncement } from "../../../shared/worldAnnouncement.js";

export function createAdminGameConfigRouter({ adminService, deps }) {
  const router = express.Router();
  const DEFAULT_WORLD_MSG = encodeWorldAnnouncement(DEFAULT_WORLD_ANNOUNCEMENT, "HOT");

  router.get("/questions", async (req, res) => {
    try {
      res.json(await adminService.listQuestions(req.query));
    } catch (err) {
      console.error("GET /api/admin/questions error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải câu hỏi Quiz" });
    }
  });

  router.post("/questions", async (req, res) => {
    try {
      const result = await adminService.createQuestion(req.adminUser.id, req.body);
      res.status(result.success ? 201 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/questions error:", err);
      res.status(500).json({ success: false, message: "Lỗi thêm câu hỏi" });
    }
  });

  router.put("/questions/:id", async (req, res) => {
    try {
      const result = await adminService.updateQuestion(req.adminUser.id, req.params.id, req.body);
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("PUT /api/admin/questions/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi sửa câu hỏi" });
    }
  });

  router.delete("/questions/:id", async (req, res) => {
    try {
      const result = await adminService.deleteQuestion(req.adminUser.id, req.params.id);
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("DELETE /api/admin/questions/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi xóa câu hỏi" });
    }
  });

  // ── TAROTS ───────────────────────────────────────────────────────
  router.get("/tarots", async (req, res) => {
    try {
      res.json(await tarotStudio.list());
    } catch (err) {
      console.error("GET /api/admin/tarots error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải thẻ Tarot" });
    }
  });

  router.post("/tarots", async (req, res) => {
    try {
      const result = await tarotStudio.create(req.adminUser.id, req.body);
      res.status(result.success ? 201 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/tarots error:", err);
      res.status(500).json({ success: false, message: "Lỗi thêm thẻ Tarot" });
    }
  });

  router.put("/tarots/:id", async (req, res) => {
    try {
      const result = await tarotStudio.update(req.adminUser.id, req.params.id, req.body);
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("PUT /api/admin/tarots/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi cập nhật thẻ Tarot" });
    }
  });

  router.delete("/tarots/:id", async (req, res) => {
    try {
      const result = await tarotStudio.discard(req.adminUser.id, req.params.id, req.body || {});
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("DELETE /api/admin/tarots/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi xóa thẻ Tarot" });
    }
  });

  for (const action of ["publish", "rollback"]) {
    router.post(`/tarots/:id/${action}`, async (req, res) => {
      try {
        const result = await tarotStudio[action](req.adminUser.id, req.params.id, req.body || {});
        res.status(result.success ? 200 : 400).json(result);
      } catch (err) {
        console.error(`POST admin tarot ${action} error:`, err);
        res.status(500).json({ success: false, message: "Lỗi cập nhật phiên bản thẻ Tarot." });
      }
    });
  }

  // ── CHARACTERS & SKILLS ──────────────────────────────────────────
  router.get("/characters", async (req, res) => {
    try {
      res.json(await adminService.listCharacters());
    } catch (err) {
      console.error("GET /api/admin/characters error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải danh sách nhân vật" });
    }
  });

  router.post("/characters", async (req, res) => {
    try {
      const result = await adminService.createCharacter(req.adminUser.id, req.body);
      res.status(result.success ? 201 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/characters error:", err);
      res.status(500).json({ success: false, message: "Lỗi đăng ký nhân vật" });
    }
  });

  router.put("/characters/:id", async (req, res) => {
    try {
      const result = await adminService.updateCharacterAndSkill(req.adminUser.id, req.params.id, req.body || {});
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("PUT /api/admin/characters/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi cập nhật nhân vật" });
    }
  });

  // ── AUDIT LOGS ───────────────────────────────────────────────────

  router.get("/weather", async (req, res) => {
    try {
      res.json(await weatherConfigService.getConfig({ bypassCache: true }));
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi tải cấu hình thời tiết" });
    }
  });

  router.put("/weather", async (req, res) => {
    try {
      const r = await weatherConfigService.saveConfig(req.body || {}, { io: deps.io });
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPDATE_WEATHER_EFFECT", "weather_settings", 1, {
          mode: r.mode,
          density: r.density,
        });
      }
      res.json(r);
    } catch (err) {
      console.error("PUT /api/admin/weather error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu hiệu ứng thời tiết" });
    }
  });

  // ── 3D DICE & ARCADE BUTTON STUDIO CONFIG ────────────────────────
  router.get("/dice-config", async (_req, res) => {
    try {
      res.json(await diceConfigService.getConfig({ bypassCache: true }));
    } catch {
      res.status(500).json({ success: false, message: "Lỗi tải cấu hình xúc xắc 3D" });
    }
  });

  router.put("/dice-config", async (req, res) => {
    try {
      const r = await diceConfigService.saveConfig(req.body || {}, { io: deps.io });
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPDATE_DICE_CONFIG", "dice_settings", 1, {
          dice_skin: r.dice_skin,
          btn_color_mid: r.btn_color_mid,
          arc_color_start: r.arc_color_start,
          arc_color_end: r.arc_color_end,
        });
      }
      res.json(r);
    } catch (err) {
      console.error("PUT /api/admin/dice-config error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu cấu hình xúc xắc 3D" });
    }
  });

  // ── SUPPORT CENTER / CSKH (MODULE 13) ────────────────────────────

  router.get("/world-announcement", async (_req, res) => {
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS world_announcement_settings (
          id TINYINT NOT NULL PRIMARY KEY,
          message VARCHAR(400) NOT NULL,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      const [[row]] = await db.query("SELECT message FROM world_announcement_settings WHERE id = 1 LIMIT 1");
      res.json({ success: true, ...decodeWorldAnnouncement(row?.message || DEFAULT_WORLD_MSG) });
    } catch {
      res.json({ success: true, ...decodeWorldAnnouncement(DEFAULT_WORLD_MSG) });
    }
  });
  router.put("/world-announcement", async (req, res) => {
    try {
      const msg = encodeWorldAnnouncement(req.body?.message, req.body?.icon || "HOT");
      await db.query(`
        CREATE TABLE IF NOT EXISTS world_announcement_settings (
          id TINYINT NOT NULL PRIMARY KEY,
          message VARCHAR(400) NOT NULL,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      await db.query(
        "INSERT INTO world_announcement_settings (id, message) VALUES (1, ?) ON DUPLICATE KEY UPDATE message = VALUES(message)",
        [msg]
      );
      const announcement = decodeWorldAnnouncement(msg);
      deps.io?.emit("world:announcement", announcement);
      await adminRepo.logAudit(req.adminUser.id, "BROADCAST_WORLD_ANNOUNCEMENT", "world_announcement_settings", 1, announcement);
      res.json({ success: true, ...announcement });
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi phát thông báo Chat Thế Giới" });
    }
  });

  return router;

  return router;
}
