// =============================================================================
// src/server/routes/auth.routes.js — Auth, Character Create, Rooms, Public Configs & Demo
// =============================================================================
import express from "express";
import path from "path";
import jwt from "jsonwebtoken";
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

export function createAuthPublicRouter({
  SECRET,
  rootDir,
  io,
  players,
  gameStates,
  initGameState,
  resumeBotIfCurrentTurn,
}) {
  const router = express.Router();
  const __dirname = rootDir;

router.get("/",           (req, res) => res.sendFile(path.join(__dirname, "index.html")));
router.post("/register",  async (req, res) => res.json(await userService.register(req.body.username, req.body.email, req.body.password)));
router.post("/login", async (req, res) => {
  const ip = extractClientIp(req);
  const ua = extractUserAgent(req);
  const result = await userService.login(req.body.username, req.body.password);
  if (result?.success && result.user) {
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
    const result = await userRepo.findById(decoded.id);
    if (!result) return res.json({ success: false });
    res.json({ success: true, user: result });
  } catch {
    res.json({ success: false });
  }
});
router.get("/characters", async (req, res) => {
  try { res.json(await characterService.getCharacters()); }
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
    res.json(await roomService.createRoom({
      host_user_id: decoded.id, room_type: req.body.room_type,
      match_mode: req.body.match_mode, bet_ecoin: req.body.bet_ecoin,
      is_private: req.body.is_private, room_password: req.body.room_password,
    }));
  } catch { res.status(500).json({ success: false, message: "Server error" }); }
});
router.get("/rooms", async (req, res) => {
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
            room_type: room.room_type,
          } : { id: Number(room_id) },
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
router.get("/api/assets/map-config", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const roomId = Number(req.query.room_id);
  const liveGs = roomId ? gameStates[roomId] : null;
  // Nếu phòng đang trong trận → luôn trả đúng bản đồ snapshot của trận đó (an toàn khi F5 reconnect)
  const activeMap = liveGs?.map_config || assetUploadService.getActiveMapConfig();
  res.json({ success: true, active_map: activeMap, from_match_snapshot: !!liveGs?.map_config });
});
router.get("/api/assets/lobby-config", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, lobby: assetUploadService.getActiveLobbyConfig() });
});
router.get("/api/assets/scene-config/:sceneType", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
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
    res.json(await weatherConfigService.getConfig());
  } catch (err) {
    res.json({ success: true, mode: "snow", density: 48 });
  }
});

// ── PUBLIC 3D DICE & ARCADE BUTTON CONFIG ────────────────────────
router.get("/api/dice-config", async (_req, res) => {
  try {
    res.json(await diceConfigService.getConfig());
  } catch {
    res.json({ success: true, dice_skin: "ruby" });
  }
});

// ── THÔNG BÁO CHẠY CHỮ CHAT THẾ GIỚI (ADMIN BROADCAST) ──────────────
const DEFAULT_WORLD_ANNOUNCEMENT = "🔥 [HỆ THỐNG] CHÀO MỪNG ĐẾN VỚI CHAT THẾ GIỚI — CỜ TỶ PHÚ ONLINE • GIAO LƯU VĂN MINH & CHÚC BẠN CHƠI VUI! 🔥";
router.get("/api/world-announcement", async (_req, res) => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS world_announcement_settings (
        id TINYINT NOT NULL PRIMARY KEY,
        message VARCHAR(400) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    const [[row]] = await db.query("SELECT message FROM world_announcement_settings WHERE id = 1 LIMIT 1");
    res.json({ success: true, message: row?.message || DEFAULT_WORLD_ANNOUNCEMENT });
  } catch {
    res.json({ success: true, message: DEFAULT_WORLD_ANNOUNCEMENT });
  }
});

// ── DEMO SANDBOX 1v1 VS BOT AI (?demo=board) ──────────────────────
router.post("/api/demo/start-match", async (req, res) => {
  try {
    const [users] = await db.query(
      "SELECT id, username, name, ecoin, active_avatar_id FROM users ORDER BY id ASC LIMIT 10"
    );
    if (!users || users.length < 2) {
      return res.status(400).json({ success: false, message: "Cần ít nhất 2 tài khoản trong DB để tạo trận Demo!" });
    }
    const p1 = users[0];
    const p2 = users[Math.floor(1 + Math.random() * (users.length - 1))];

    // Dùng roomId kiểu số nguyên dương (vì game:request_state / game:roll_dice dùng Number(room_id))
    const roomId = Number(`9${Date.now().toString().slice(-6)}`);
    const demoSockets = [
      {
        id: `demo_p1_${roomId}`,
        user_id: p1.id,
        player_name: p1.name || p1.username,
        character_name: "Dark_Oracle",
        skin_id: 1,
        slot_index: 0,
      },
      {
        id: `demo_bot_${roomId}`,
        user_id: p2.id,
        player_name: `${p2.name || p2.username} [BOT]`,
        character_name: "Dark_Oracle",
        skin_id: 2,
        slot_index: 1,
      },
    ];

    const gs = await initGameState(roomId, demoSockets, 5000, "solo_2");
    // Đảm bảo P1 đi trước và P2 luôn là Bot AI AFK
    if (gs?.players?.length >= 2) {
      if (Number(gs.players[0].user_id) !== Number(p1.id)) {
        gs.players.reverse();
        gs.players.forEach((pl, idx) => { pl.turn_order = idx + 1; });
      }
      const botPlayer = gs.players.find(pl => Number(pl.user_id) === Number(p2.id));
      if (botPlayer) {
        botPlayer.is_bot_controlled = true;
        botPlayer.is_connected = false;
        // Dọn bot demo cũ và đăng ký bot mới vào `players` để BoardScene render nhân vật Bot đi bộ trên bàn cờ
        Object.keys(players).forEach(k => {
          if (k.startsWith("demo_bot_")) delete players[k];
        });
        players[botPlayer.socket_id] = {
          id: botPlayer.socket_id,
          user_id: botPlayer.user_id,
          name: botPlayer.name,
          characterName: (botPlayer.characterName || "Dark_Oracle").replace(/ /g, "_"),
          skin: Number(botPlayer.skin || 2),
          index: Number(botPlayer.index || 0),
          planet_color: botPlayer.planet_color,
          active_tarot_ids: botPlayer.active_tarot_ids || [],
        };
      }
    }

    const token = jwt.sign(
      { id: p1.id, username: p1.username, name: p1.name || p1.username },
      SECRET,
      { expiresIn: "1d" }
    );

    console.log(`🧪 [DEMO] Started live 1v1 Bot match room=${roomId} | P1=${p1.name} vs BOT=${p2.name}`);
    res.json({
      success: true,
      token,
      user: {
        id: p1.id,
        username: p1.username,
        name: p1.name || p1.username,
        ecoin: Number(p1.ecoin || 100000),
        active_avatar_id: Number(p1.active_avatar_id || 1),
      },
      roomData: {
        id: roomId,
        match_mode: "solo_2",
        bet_ecoin: 5000,
      },
    });
  } catch (err) {
    console.error("POST /api/demo/start-match error:", err);
    res.status(500).json({ success: false, message: "Lỗi khởi tạo trận Demo" });
  }
});

router.post("/api/demo/toggle-afk", (req, res) => {
  try {
    const { room_id, user_id } = req.body || {};
    const rid = Number(room_id);
    const gs = gameStates[rid] || gameStates[room_id];
    if (!gs) return res.status(404).json({ success: false, message: "Không tìm thấy phòng demo" });
    const p = gs.players.find(pl => Number(pl.user_id) === Number(user_id));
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
