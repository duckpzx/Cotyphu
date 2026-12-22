// =============================================================================
// src/server/routes/auth.routes.js — Auth, Character Create, Rooms, Public Configs & Demo
// =============================================================================
import express from "express";
import { QUICK_DUEL } from "../../shared/quickDuelRules.js";
import path from "path";
import jwt from "jsonwebtoken";
import { isLegacyDemoSession, requirePlayer } from "./requirePlayer.js";
import db from "../config/db.js";
import userService from "../services/user.service.js";
import userRepo from "../repositories/user.repo.js";
import characterService from "../services/character.service.js";
import roomService from "../services/room.service.js";
import roomRepo from "../repositories/room.repo.js";
import securityService, { extractClientIp, extractUserAgent } from "../services/security.service.js";
import assetUploadService from "../services/assetUpload.service.js";
import audioConfigService from "../services/audioConfig.service.js";
import weatherConfigService from "../services/weatherConfig.service.js";
import diceConfigService from "../services/diceConfig.service.js";
import liveOpsService from "../services/liveOps.service.js";
import { tarotStudio } from "../services/tarotStudio.service.js";
import { tarotCooldownFor } from "../game/tarotHelpers.js";
import { DEFAULT_WORLD_ANNOUNCEMENT, decodeWorldAnnouncement, encodeWorldAnnouncement } from "../../shared/worldAnnouncement.js";
import { listRewardMail, markRewardMailRead } from "../services/playerOperations.service.js";

export function createAuthPublicRouter({
  SECRET,
  rootDir,
  io,
  gameStates,
  initGameState,
  resumeBotIfCurrentTurn,
}) {
  const router = express.Router();
  const __dirname = rootDir;
  const authenticatePlayer = requirePlayer(SECRET);
  let nextDemoRoom = 1900000000 + Math.floor(Date.now() % 100000000);

  router.get("/api/player/reward-mail", authenticatePlayer, async (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ success: true, ...await listRewardMail(req.playerId, req.query.summary === "1") });
  });
  router.post("/api/player/reward-mail/:id/read", authenticatePlayer, async (req, res) => {
    await markRewardMailRead(req.playerId, req.params.id);
    res.json({ success: true });
  });

async function verifyAdminRequest(req) {
  const headerToken = String(req.headers["x-admin-preview-token"] || "").trim();
  const auth = String(req.headers.authorization || "");
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const candidates = [headerToken, bearer].filter(Boolean);
  for (const tok of candidates) {
    try {
      const decoded = jwt.verify(tok, SECRET);
      if (decoded?.role === "admin") return true;
      if (decoded?.id) {
        const u = await userRepo.findById(decoded.id);
        if (u?.role === "admin") return true;
      }
    } catch {}
  }
  return false;
}

async function resolveAdminPreview(req) {
  const previewId = Number(req.query?.preview_release || 0);
  if (!previewId) return null;
  const ok = await verifyAdminRequest(req);
  if (!ok) return null;
  return liveOpsService.getPreviewReleasePayload(previewId);
}

router.get("/api/liveops/preview/:id", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const ok = await verifyAdminRequest(req);
  if (!ok) return res.status(403).json({ success: false, message: "Chỉ tài khoản Admin mới có quyền xem trước bản nháp" });
  const preview = await liveOpsService.getPreviewReleasePayload(req.params.id);
  if (!preview) return res.status(404).json({ success: false, message: "Không tìm thấy phiên phát hành" });
  res.json({ success: true, ...preview });
});

router.get("/api/liveops/status", async (req, res) => {
  try {
    let isAdmin = false;
    const auth = req.headers.authorization || "";
    if (auth.startsWith("Bearer ")) {
      try {
        const decoded = jwt.verify(auth.slice(7), SECRET);
        if (decoded?.role === "admin") {
          isAdmin = true;
        } else if (decoded?.id) {
          const u = await userRepo.findById(decoded.id);
          if (u?.role === "admin") isAdmin = true;
        }
      } catch {}
    }
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.json({ success: true, ...liveOpsService.getPublicState({ isAdmin }) });
  } catch {
    res.json({ success: true, ...liveOpsService.getPublicState({ isAdmin: false }) });
  }
});

router.get("/",           (req, res) => res.sendFile(path.join(__dirname, "index.html")));
router.post("/register",  async (req, res) => {
  const maint = liveOpsService.checkMaintenanceBlocked({ isAdmin: false });
  if (maint.blocked) return res.status(503).json({ success: false, maintenance: true, maintenance_state: maint.state, message: maint.message });
  res.json(await userService.register(req.body.username, req.body.email, req.body.password));
});
router.post("/login", async (req, res) => {
  const ip = extractClientIp(req);
  const ua = extractUserAgent(req);
  const result = await userService.login(req.body.username, req.body.password);
  if (result?.success && result.user) {
    const isAdmin = String(result.user.role || "").toLowerCase() === "admin";
    const maint = liveOpsService.checkMaintenanceBlocked({ isAdmin });
    if (maint.blocked) {
      return res.status(503).json({
        success: false,
        maintenance: true,
        maintenance_state: maint.state,
        message: maint.message,
      });
    }
    securityService.recordSession({
      user_id: result.user.id,
      username: result.user.username,
      ip_address: ip,
      user_agent: ua,
    });
    securityService.recordEvent({
      user_id: result.user.id,
      username: result.user.username,
      ip_address: ip,
      user_agent: ua,
      event_type: "LOGIN_SUCCESS",
      endpoint: "POST /login",
    });
  } else {
    securityService.recordEvent({
      username: req.body?.username || null,
      ip_address: ip,
      user_agent: ua,
      event_type: "LOGIN_FAIL",
      endpoint: "POST /login",
      payload: { username: req.body?.username, reason: result?.message },
    });
  }
  res.json(result);
});

// Verify token — dùng để auto-login khi reload game
router.get("/auth/me", async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith("Bearer ")) return res.json({ success: false });
    const token = auth.slice(7);
    const decoded = jwt.verify(token, SECRET);
    if (isLegacyDemoSession(decoded)) return res.status(401).json({ success: false, legacy_demo: true });
    const result = await userRepo.findById(decoded.id);
    if (!result) return res.json({ success: false });
    const { password, ...user } = result;
    res.json({ success: true, user });
  } catch {
    res.json({ success: false });
  }
});
router.get("/characters", async (req, res) => {
  try { res.json(await characterService.getCharacters({ starterOnly: true })); }
  catch { res.status(500).json({ success: false, message: "Server error" }); }
});
router.post("/create-character", async (req, res) => {
  try {
    const { user_id, character_id, name } = req.body;
    if (!user_id || !character_id || !name) return res.json({ success: false, message: "Thiếu dữ liệu" });
    res.json(await characterService.createCharacter(user_id, character_id, name));
  } catch { res.status(500).json({ success: false, message: "Server error" }); }
});
router.post("/rooms/create", async (req, res) => {
  try {
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer ")) return res.status(401).json({ success: false, message: "Thiếu token" });
    const decoded = jwt.verify(auth.split(" ")[1], SECRET);
    let isAdmin = decoded?.role === "admin";
    if (!isAdmin && decoded?.id) {
      const u = await userRepo.findById(decoded.id).catch(() => null);
      if (u?.role === "admin") isAdmin = true;
    }
    const gate = liveOpsService.checkNewMatchAllowed({ isAdmin });
    if (!gate.allowed) {
      return res.status(503).json({ success: false, maintenance: true, mode: gate.mode, message: gate.message });
    }
    const result = await roomService.createRoom({
      host_user_id: decoded.id, room_type: req.body.room_type, roll_limit: req.body.roll_limit,
      match_mode: req.body.match_mode, bet_ecoin: req.body.bet_ecoin,
      is_private: req.body.is_private, room_password: req.body.room_password,
    });
    if (result?.success && result.room) {
      io.emit("rooms:updated", { action: "created", room_id: result.room.id, room_type: result.room.room_type });
    }
    res.json(result);
  } catch { res.status(500).json({ success: false, message: "Server error" }); }
});
router.get("/rooms", async (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  try { res.json(await roomService.getVisibleRooms(req.query.room_type)); }
  catch { res.status(500).json({ success: false, message: "Server error" }); }
});

// Kiểm tra xem user có đang trong ván đấu nào không (dùng cho reconnect)
router.get("/api/active-game", async (req, res) => {
  try {
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer ")) return res.json({ active: false });
    let decoded;
    try { decoded = jwt.verify(auth.split(" ")[1], SECRET); }
    catch { return res.json({ active: false }); }

    const userId = Number(decoded.id);

    // Tìm trong tất cả gameState xem user_id có player nào không
    for (const [room_id, gs] of Object.entries(gameStates)) {
      if (gs.demo_match) continue;
      const player = gs.players.find(p => Number(p.user_id) === userId);
      if (player) {
        // Lấy thêm info phòng từ DB để gửi roomData cho client
        const room = await roomRepo.getRoomById(Number(room_id)).catch(() => null);
        return res.json({
          active: true,
          room_id: Number(room_id),
          match_mode: gs.match_mode || "solo_4",
          bet_ecoin: gs.bet_ecoin,
          roomData: room ? {
            id: room.id,
            match_mode: room.match_mode,
            bet_ecoin: room.bet_ecoin,
            roll_limit: gs.roll_limit || 0,
            room_type: room.room_type,
          } : { id: Number(room_id), match_mode: gs.match_mode, quick_duel: gs.quick_duel ? QUICK_DUEL : null },
          player_name: player.name,
          character_name: player.characterName || "Dark_Oracle",
          skin_id: player.skin || 1,
        });
      }
    }

    res.json({ active: false });
  } catch (err) {
    console.error("GET /api/active-game error:", err);
    res.json({ active: false });
  }
});

// Verify room password trước khi vào
router.post("/rooms/:id/verify-password", async (req, res) => {
  try {
    const room = await roomRepo.getRoomById(Number(req.params.id));
    if (!room) return res.json({ success: false, message: "Phòng không tồn tại" });
    if (Number(room.is_private) !== 1) return res.json({ success: true }); // không cần pass
    const entered = String(req.body.password ?? "").trim();
    const correct = String(room.room_password ?? "").trim();
    if (!entered || entered !== correct) return res.json({ success: false, message: "Bạn đã nhập sai mật khẩu" });
    res.json({ success: true });
  } catch { res.status(500).json({ success: false, message: "Server error" }); }
});

// ── CLIENT SECURITY TELEMETRY & DYNAMIC NPC CONFIG ─────────────
router.post("/api/security/report", (req, res) => securityService.handleClientReport(req, res));
router.get("/api/assets/npc-config", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, npcs: assetUploadService.getNpcConfig() });
});
router.get("/api/assets/map-config", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const preview = await resolveAdminPreview(req);
  if (preview?.active_map) {
    return res.json({ success: true, active_map: preview.active_map, from_preview: true, preview_release: preview.release });
  }
  const roomId = Number(req.query.room_id);
  const liveGs = roomId ? gameStates[roomId] : null;
  // Nếu phòng đang trong trận → luôn trả đúng bản đồ snapshot của trận đó (an toàn khi F5 reconnect)
  const activeMap = liveGs?.map_config || assetUploadService.getActiveMapConfig();
  res.json({ success: true, active_map: activeMap, from_match_snapshot: !!liveGs?.map_config });
});
router.get("/api/assets/lobby-config", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const preview = await resolveAdminPreview(req);
  if (preview?.lobby) {
    return res.json({ success: true, lobby: preview.lobby, from_preview: true });
  }
  res.json({ success: true, lobby: assetUploadService.getActiveLobbyConfig() });
});
router.get("/api/assets/scene-config/:sceneType", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const preview = await resolveAdminPreview(req);
  if (preview) {
    const pScene = req.params.sceneType === "lab" ? preview.scene_lab : req.params.sceneType === "rating" ? preview.scene_rating : null;
    if (pScene) return res.json({ success: true, scene: pScene, from_preview: true });
  }
  const cfg = assetUploadService.getActiveSceneConfig(req.params.sceneType);
  if (!cfg) return res.status(404).json({ success: false, message: "Invalid sceneType" });
  res.json({ success: true, scene: cfg });
});

// ── PUBLIC AUDIO CONFIG (Cấu hình nhạc nền & SFX từ MySQL audio_settings) ─
router.get("/api/audio-config", async (req, res) => {
  try {
    res.json(await audioConfigService.listTracks());
  } catch (err) {
    res.status(500).json({ success: false, tracks: [] });
  }
});

// ── PUBLIC WEATHER EFFECT CONFIG (Tuyết rơi / Hoa đào toàn game) ─
router.get("/api/weather-config", async (req, res) => {
  try {
    const preview = await resolveAdminPreview(req);
    if (preview?.weather) return res.json(preview.weather);
    res.json(await weatherConfigService.getConfig());
  } catch (err) {
    res.json({ success: true, mode: "snow", density: 48 });
  }
});

// ── PUBLIC 3D DICE & ARCADE BUTTON CONFIG ────────────────────────
router.get("/api/dice-config", async (req, res) => {
  try {
    const preview = await resolveAdminPreview(req);
    if (preview?.dice) return res.json(preview.dice);
    res.json(await diceConfigService.getConfig());
  } catch {
    res.json({ success: true, dice_skin: "ruby" });
  }
});

// ── THÔNG BÁO CHẠY CHỮ CHAT THẾ GIỚI (ADMIN BROADCAST) ──────────────
const DEFAULT_WORLD_ANNOUNCEMENT_STORED = encodeWorldAnnouncement(DEFAULT_WORLD_ANNOUNCEMENT, "HOT");
router.get("/api/world-announcement", async (req, res) => {
  try {
    const preview = await resolveAdminPreview(req);
    if (preview?.world_announcement) return res.json(preview.world_announcement);
    await db.query(`
      CREATE TABLE IF NOT EXISTS world_announcement_settings (
        id TINYINT NOT NULL PRIMARY KEY,
        message VARCHAR(400) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    const [[row]] = await db.query("SELECT message FROM world_announcement_settings WHERE id = 1 LIMIT 1");
    res.json({ success: true, ...decodeWorldAnnouncement(row?.message || DEFAULT_WORLD_ANNOUNCEMENT_STORED) });
  } catch {
    res.json({ success: true, ...decodeWorldAnnouncement(DEFAULT_WORLD_ANNOUNCEMENT_STORED) });
  }
});

// ── DEMO SANDBOX 1v1 VS BOT AI (?demo=board) ──────────────────────
router.post("/api/demo/start-match", authenticatePlayer, async (req, res) => {
  try {
    const account = await userService.getUserById(req.playerId);
    if (!account || userService.isAccountBanned(account)) {
      return res.status(403).json({ success: false, message: "Tài khoản không thể vào trận thử." });
    }
    let demoTarot = null;
    if (req.body?.tarot_draft != null) {
      if (account.role !== "admin") return res.status(403).json({ success: false, message: "Hãy đăng nhập game bằng tài khoản Admin để thử bản nháp." });
      const draftId = Number(req.body.tarot_draft);
      const level = Number(req.body.tarot_level);
      const revision = Number(req.body.tarot_revision);
      if (!Number.isSafeInteger(draftId) || draftId < 1 || ![1, 2].includes(level)
        || !Number.isSafeInteger(revision) || revision < 1) {
        return res.status(400).json({ success: false, message: "ID hoặc cấp thẻ thử không hợp lệ." });
      }
      const draft = await tarotStudio.getDraft(draftId, revision);
      if (!draft) return res.status(404).json({ success: false, message: "Bản nháp đã được phát hành, bỏ hoặc thay đổi." });
      demoTarot = { ...draft, level, cooldown_seconds: tarotCooldownFor(draft, level) };
    }
    const profile = await userRepo.buildLoginPayload(account);
    const active = profile.active;
    if (!active || Number(account.is_new_player) === 1) {
      return res.status(409).json({ success: false, needs_character: true, message: "Hãy chọn nhân vật trước khi vào trận thử." });
    }

    const roomId = ++nextDemoRoom;
    const seats = [
      {
        id: `demo_player_${roomId}`, user_id: req.playerId, player_name: account.name || account.username,
        character_name: active.characterName.replace(/ /g, "_"), skin_id: Number(active.active_skin_number) || 1,
        slot_index: 0,
      },
      {
        id: `demo_bot_${roomId}`, user_id: -1, player_name: "Đối thủ [BOT]",
        character_name: "Forest_Ranger", skin_id: 1, slot_index: 1,
      },
    ];

    const gs = await initGameState(roomId, seats, 5000, "solo_2", { demoMatch: true, demoTarot });
    gs.players.sort((a, b) => a.slot_index - b.slot_index);
    gs.players.forEach((player, index) => { player.turn_order = index + 1; });
    const [human, bot] = gs.players;
    bot.is_bot_controlled = true;
    bot.is_connected = false;
    gs._loadingBarrierTimer = setTimeout(() => {
      if (gameStates[roomId] === gs && gs.phase === "LOADING") delete gameStates[roomId];
    }, 600000);
    gs._loadingBarrierTimer.unref();

    const activeBackground = profile.backgrounds.find(bg => Number(bg.background_id) === Number(account.active_bg_id));
    res.json({
      success: true,
      profile,
      players: [{ ...seats[0], active_bg_path: activeBackground?.image_path }, seats[1]],
      activeCharacter: { name: human.characterName, skin: human.skin },
      roomData: { id: roomId, match_mode: "solo_2", bet_ecoin: 5000 },
    });
  } catch (err) {
    console.error("POST /api/demo/start-match error:", err);
    res.status(500).json({ success: false, message: "Lỗi khởi tạo trận Demo" });
  }
});

router.post("/api/demo/toggle-afk", authenticatePlayer, (req, res) => {
  try {
    const rid = Number(req.body?.room_id);
    const gs = gameStates[rid];
    if (!gs?.demo_match) return res.status(404).json({ success: false, message: "Không tìm thấy phòng demo" });
    const p = gs.players.find(pl => Number(pl.user_id) === req.playerId);
    if (!p) return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });

    p.is_bot_controlled = !p.is_bot_controlled;
    io.to(`room_${rid}`).to(`game_${rid}`).emit("game:bot_status", {
      user_id: p.user_id,
      name: p.name,
      is_bot_controlled: p.is_bot_controlled,
    });
    if (p.is_bot_controlled) {
      resumeBotIfCurrentTurn(rid, p);
    }
    res.json({ success: true, is_bot_controlled: p.is_bot_controlled });
  } catch (err) {
    res.status(500).json({ success: false, message: "Lỗi bật/tắt Bot AI" });
  }
});


  return router;
}
