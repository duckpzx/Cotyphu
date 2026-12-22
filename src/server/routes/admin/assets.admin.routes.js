// =============================================================================
// src/server/routes/admin/assets.admin.routes.js — NPCs, Skins, Tarots, Backgrounds, Orbs, Maps, Lobby, Scenes & Audio
// =============================================================================
import express from "express";
import adminRepo from "../../repositories/admin.repo.js";
import assetUploadService from "../../services/assetUpload.service.js";
import { tarotStudio } from "../../services/tarotStudio.service.js";
import audioConfigService from "../../services/audioConfig.service.js";

export function createAdminAssetsRouter({ deps }) {
  const router = express.Router();

  router.get("/assets/npcs", (req, res) => {
    res.json({ success: true, npcs: assetUploadService.getNpcConfig() });
  });

  router.post("/assets/npcs/:slot/upload", async (req, res) => {
    try {
      const slot = req.params.slot;
      const result = assetUploadService.saveNpcSprites(slot, req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPLOAD_NPC_SPRITE", "asset", slot, {
          name: req.body?.name,
          fps: req.body?.fps,
          scale: req.body?.scale,
          idle_count: req.body?.idle_frames?.length || 0,
          attack_count: req.body?.attack_frames?.length || 0,
        });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/npcs/:slot/upload error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu ảnh vào ổ cứng dự án" });
    }
  });

  router.post("/assets/npcs/:slot/reset", async (req, res) => {
    try {
      const slot = req.params.slot;
      const result = assetUploadService.resetNpcSlot(slot);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "RESET_NPC_SPRITE", "asset", slot);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/npcs/:slot/reset error:", err);
      res.status(500).json({ success: false, message: "Lỗi khôi phục sprite mặc định" });
    }
  });

  // ── CHARACTER SKINS STUDIO ───────────────────────────────────────
  router.get("/assets/skins", async (req, res) => {
    try {
      const skins = await assetUploadService.listCharacterSkins();
      res.json({ success: true, skins });
    } catch (err) {
      console.error("GET /api/admin/assets/skins error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải danh sách trang phục" });
    }
  });

  router.post("/assets/skins/:skinId/upload", async (req, res) => {
    try {
      const result = await assetUploadService.saveCharacterSkinSprites(req.params.skinId, req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPLOAD_SKIN_SPRITE", "skin", req.params.skinId, {
          price: req.body?.price,
          idle: req.body?.idle_frames?.length || 0,
          run: req.body?.run_frames?.length || 0,
          hurt: req.body?.hurt_frames?.length || 0,
        });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/skins/:skinId/upload error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu trang phục vào ổ cứng" });
    }
  });

  router.post("/assets/skins/:skinId/reset", async (req, res) => {
    try {
      const result = await assetUploadService.resetCharacterSkinSprites(req.params.skinId);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "RESET_SKIN_SPRITE", "skin", req.params.skinId);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/skins/:skinId/reset error:", err);
      res.status(500).json({ success: false, message: "Lỗi khôi phục trang phục gốc" });
    }
  });

  // ── TAROT IMAGE UPLOAD ───────────────────────────────────────────
  router.post("/assets/tarots/:id/upload", async (req, res) => {
    try {
      const result = await tarotStudio.saveLegacyArt(req.adminUser.id, req.params.id, req.body || {});
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/tarots/:id/upload error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu ảnh thẻ Tarot" });
    }
  });

  // ── BACKGROUNDS STUDIO ───────────────────────────────────────────
  router.get("/assets/backgrounds", async (req, res) => {
    try {
      const backgrounds = await assetUploadService.listBackgrounds();
      res.json({ success: true, backgrounds });
    } catch (err) {
      console.error("GET /api/admin/assets/backgrounds error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải danh sách phông nền" });
    }
  });

  router.post("/assets/backgrounds", async (req, res) => {
    try {
      const result = await assetUploadService.saveBackground(null, req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "CREATE_BACKGROUND", "background", result.id, { name: req.body?.name });
      }
      res.status(result.success ? 201 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/backgrounds error:", err);
      res.status(500).json({ success: false, message: "Lỗi thêm phông nền" });
    }
  });

  router.post("/assets/backgrounds/:id/upload", async (req, res) => {
    try {
      const result = await assetUploadService.saveBackground(req.params.id, req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPDATE_BACKGROUND", "background", req.params.id, { name: req.body?.name });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/backgrounds/:id/upload error:", err);
      res.status(500).json({ success: false, message: "Lỗi cập nhật phông nền" });
    }
  });

  // ── ORBS (TINH CẦU LV.1 & LV.2) ──────────────────────────────────
  router.get("/assets/orbs", (req, res) => {
    res.json({ success: true, orbs: assetUploadService.listOrbs() });
  });

  router.post("/assets/orbs/:orbKey/upload", async (req, res) => {
    try {
      const result = assetUploadService.uploadOrbImage(req.params.orbKey, req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPLOAD_ORB_IMAGE", "orb", req.params.orbKey);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/orbs/:orbKey/upload error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu ảnh tinh cầu" });
    }
  });

  router.post("/assets/orbs/:orbKey/reset", async (req, res) => {
    try {
      const result = assetUploadService.resetOrbImage(req.params.orbKey);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "RESET_ORB_IMAGE", "orb", req.params.orbKey);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/orbs/:orbKey/reset error:", err);
      res.status(500).json({ success: false, message: "Lỗi khôi phục ảnh tinh cầu" });
    }
  });

  // ── SEASONAL GAME MAPS (UPLOAD + 37 CELL COORDINATE EDITOR) ──────
  router.get("/assets/maps", (req, res) => {
    res.json({ success: true, ...assetUploadService.listMaps() });
  });

  router.post("/assets/maps/save", async (req, res) => {
    try {
      const result = assetUploadService.saveCustomMap(req.body || {});
      if (result.success) {
        const activeMatches = Object.keys(deps?.gameStates || {}).length;
        if (activeMatches > 0 && result.active_map_id === result.map?.id) {
          result.message += ` (Hiện có ${activeMatches} trận đang đấu vẫn giữ map cũ để không gián đoạn)`;
        }
        result.active_matches = activeMatches;
        await adminRepo.logAudit(req.adminUser.id, "SAVE_GAME_MAP", "map", result.map?.id, {
          name: result.map?.name,
          activated: result.active_map_id === result.map?.id,
          active_matches: activeMatches,
        });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/maps/save error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu bản đồ game" });
    }
  });

  router.post("/assets/maps/:id/activate", async (req, res) => {
    try {
      const result = assetUploadService.activateMap(req.params.id);
      if (result.success) {
        const activeMatches = Object.keys(deps?.gameStates || {}).length;
        if (activeMatches > 0) {
          result.message += ` (Hiện có ${activeMatches} trận đang đấu vẫn giữ nguyên map cũ để tránh gián đoạn)`;
        }
        result.active_matches = activeMatches;
        await adminRepo.logAudit(req.adminUser.id, "ACTIVATE_GAME_MAP", "map", req.params.id, { active_matches: activeMatches });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/maps/:id/activate error:", err);
      res.status(500).json({ success: false, message: "Lỗi áp dụng bản đồ" });
    }
  });

  router.delete("/assets/maps/:id", async (req, res) => {
    try {
      if (Object.values(deps?.gameStates || {}).some(game => game.map_config?.id === req.params.id)) {
        return res.status(409).json({ success: false, message: "Bản đồ đang được dùng trong trận. Hãy đợi trận kết thúc." });
      }
      const result = assetUploadService.deleteCustomMap(req.params.id);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "DELETE_GAME_MAP", "map", req.params.id);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("DELETE /api/admin/assets/maps/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi xóa bản đồ" });
    }
  });

  // ── LOBBY DAY / NIGHT THEMES & 24H ATMOSPHERE ────────────────────
  router.get("/assets/lobby", (req, res) => {
    res.json({ success: true, ...assetUploadService.listLobbyPresets() });
  });

  router.post("/assets/lobby/save", async (req, res) => {
    try {
      const result = assetUploadService.saveLobbyPreset(req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "SAVE_LOBBY_THEME", "lobby", result.preset?.id, { name: result.preset?.name });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/lobby/save error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu sảnh chờ" });
    }
  });

  router.post("/assets/lobby/:id/activate", async (req, res) => {
    try {
      const result = assetUploadService.activateLobbyPreset(req.params.id);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "ACTIVATE_LOBBY_THEME", "lobby", req.params.id);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/lobby/:id/activate error:", err);
      res.status(500).json({ success: false, message: "Lỗi áp dụng sảnh chờ" });
    }
  });

  router.post("/assets/lobby/time-mode", async (req, res) => {
    try {
      const result = assetUploadService.setLobbyTimeMode(req.body || {});
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "SET_LOBBY_TIME_MODE", "lobby", result.time_mode, { fixed_hour: result.fixed_hour });
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/lobby/time-mode error:", err);
      res.status(500).json({ success: false, message: "Lỗi cài đặt khung giờ sảnh" });
    }
  });

  router.post("/assets/lobby/default/reset", async (req, res) => {
    try {
      const result = assetUploadService.resetDefaultLobby();
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "RESET_DEFAULT_LOBBY", "lobby", "default");
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/lobby/default/reset error:", err);
      res.status(500).json({ success: false, message: "Lỗi khôi phục Sảnh Mặc Định" });
    }
  });

  router.post("/assets/lobby/:id/islands", async (req, res) => {
    try {
      const result = assetUploadService.updateLobbyIslands(req.params.id, req.body?.islands);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPDATE_LOBBY_ISLANDS", "lobby", req.params.id);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("POST /api/admin/assets/lobby/:id/islands error:", err);
      res.status(500).json({ success: false, message: "Lỗi lưu vị trí khu vực sảnh" });
    }
  });

  router.delete("/assets/lobby/:id", async (req, res) => {
    try {
      const result = assetUploadService.deleteLobbyPreset(req.params.id);
      if (result.success) {
        await adminRepo.logAudit(req.adminUser.id, "DELETE_LOBBY_THEME", "lobby", req.params.id);
      }
      res.status(result.success ? 200 : 400).json(result);
    } catch (err) {
      console.error("DELETE /api/admin/assets/lobby/:id error:", err);
      res.status(500).json({ success: false, message: "Lỗi xóa bộ sảnh" });
    }
  });

  // ── SYSTEM CONSOLE (LIVE ACTIVITY TAIL) ──────────────────────────

  router.get("/assets/scenes/:sceneType", (req, res) => {
    const r = assetUploadService.listScenePresets(req.params.sceneType);
    res.status(r.success ? 200 : 400).json(r);
  });

  router.post("/assets/scenes/:sceneType/save", async (req, res) => {
    try {
      const r = assetUploadService.saveScenePreset(req.params.sceneType, req.body || {});
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "SAVE_SCENE_THEME", req.params.sceneType, r.preset?.id, { name: r.preset?.name });
      }
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi lưu cấu hình màn hình" });
    }
  });

  router.post("/assets/scenes/:sceneType/:id/activate", async (req, res) => {
    try {
      const r = assetUploadService.activateScenePreset(req.params.sceneType, req.params.id);
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "ACTIVATE_SCENE_THEME", req.params.sceneType, req.params.id);
      }
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi áp dụng giao diện" });
    }
  });

  router.delete("/assets/scenes/:sceneType/:id", async (req, res) => {
    try {
      const r = assetUploadService.deleteScenePreset(req.params.sceneType, req.params.id);
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "DELETE_SCENE_THEME", req.params.sceneType, req.params.id);
      }
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      res.status(500).json({ success: false, message: "Lỗi xóa giao diện" });
    }
  });

  // ── PAYMENT / TOP-UP MANAGEMENT & CONFIGURATION ──────────────────

  router.get("/assets/audio", async (req, res) => {
    try {
      res.json(await audioConfigService.listTracks({ bypassCache: true }));
    } catch (err) {
      console.error("GET /api/admin/assets/audio error:", err);
      res.status(500).json({ success: false, message: "Lỗi tải danh sách âm thanh" });
    }
  });

  router.post("/assets/audio/:trackId", async (req, res) => {
    try {
      const r = await audioConfigService.updateTrack(req.params.trackId, req.body || {});
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "UPDATE_AUDIO_TRACK", "audio_settings", req.params.trackId, {
          custom_name: r.track?.custom_name,
          volume: r.track?.volume,
          enabled: r.track?.enabled,
        });
      }
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("POST /api/admin/assets/audio/:trackId error:", err);
      res.status(500).json({ success: false, message: "Lỗi cập nhật file âm thanh" });
    }
  });

  router.delete("/assets/audio/:trackId", async (req, res) => {
    try {
      const r = await audioConfigService.resetTrack(req.params.trackId);
      if (r.success) {
        await adminRepo.logAudit(req.adminUser.id, "RESET_AUDIO_TRACK", "audio_settings", req.params.trackId);
      }
      res.status(r.success ? 200 : 400).json(r);
    } catch (err) {
      console.error("DELETE /api/admin/assets/audio/:trackId error:", err);
      res.status(500).json({ success: false, message: "Lỗi khôi phục âm thanh mặc định" });
    }
  });

  // ── WEATHER EFFECT CONFIG (TUYẾT RƠI / HOA ĐÀO TOÀN GAME) ────────

  return router;
}
