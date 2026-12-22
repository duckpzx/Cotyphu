// =============================================================================
// src/server/services/liveOps.service.js
// Commercial-grade LiveOps Engine:
//   1) Atomic Release Sessions (Draft -> Preview -> 1-Click Publish -> Rollback)
//   2) Smart 3-State Server Lifecycle (ONLINE / DRAINING / MAINTENANCE)
//   3) Real-time Player Radar (In-Match vs Waiting Room vs Idle Lobby)
// =============================================================================
import db from "../config/db.js";
import logger from "../utils/logger.js";
import adminRepo from "../repositories/admin.repo.js";
import assetUploadService from "./assetUpload.service.js";
import weatherConfigService from "./weatherConfig.service.js";
import diceConfigService from "./diceConfig.service.js";
import systemConsoleService from "./systemConsole.service.js";
import {
  DEFAULT_WORLD_ANNOUNCEMENT,
  decodeWorldAnnouncement,
  encodeWorldAnnouncement,
} from "../../shared/worldAnnouncement.js";

const VALID_MODES = new Set(["ONLINE", "DRAINING", "MAINTENANCE"]);
const VALID_DRAIN_ACTIONS = new Set(["MAINTENANCE", "PUBLISH_RELEASE"]);
const DEFAULT_WORLD_STORED = encodeWorldAnnouncement(DEFAULT_WORLD_ANNOUNCEMENT, "HOT");

let _runtimeDeps = {
  io: null,
  gameStates: {},
  onlineUserSockets: new Map(),
  clearRoomBotTimers: null,
};

let _stateCache = {
  mode: "ONLINE",
  title: "Hệ thống hoạt động bình thường",
  message: "",
  eta_at: null,
  drain_started_at: null,
  drain_auto_action: "MAINTENANCE",
  pending_release_id: null,
  active_release_id: null,
  active_release_version: 1,
  active_release_code: "v1.0",
  active_release_title: "Phiên bản hiện tại",
  active_release_notes: "",
  allow_admin_bypass: true,
  block_topup: false,
  updated_at: null,
};

let _drainWatchdogTimer = null;
let _scheduleRunnerTimer = null;
let _scheduleBusy = false;
let _schemaReady = false;

function safeParseJson(raw, fallback = {}) {
  if (raw && typeof raw === "object") return raw;
  try {
    const parsed = JSON.parse(String(raw || "{}"));
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function normalizeBundle(raw = {}, fallback = {}) {
  const b = raw && typeof raw === "object" ? raw : {};
  const fb = fallback && typeof fallback === "object" ? fallback : {};
  const wIn = b.weather && typeof b.weather === "object" ? b.weather : {};
  const wFb = fb.weather && typeof fb.weather === "object" ? fb.weather : { mode: "snow", density: 72 };
  const dIn = b.dice && typeof b.dice === "object" ? b.dice : {};
  const dFb = fb.dice && typeof fb.dice === "object" ? fb.dice : { dice_skin: "ruby" };
  const aIn = b.world_announcement && typeof b.world_announcement === "object" ? b.world_announcement : {};
  const aFb = fb.world_announcement && typeof fb.world_announcement === "object"
    ? fb.world_announcement
    : decodeWorldAnnouncement(DEFAULT_WORLD_STORED);

  const timeMode = ["auto", "fixed"].includes(b.lobby_time_mode)
    ? b.lobby_time_mode
    : (fb.lobby_time_mode || "auto");
  const fixedHourRaw = b.lobby_fixed_hour ?? fb.lobby_fixed_hour ?? 12;
  const fixedHour = Math.max(0, Math.min(23, Number.isFinite(Number(fixedHourRaw)) ? Math.round(Number(fixedHourRaw)) : 12));

  return {
    map_id: String(b.map_id || fb.map_id || "default"),
    lobby_id: String(b.lobby_id || fb.lobby_id || "default"),
    lobby_time_mode: timeMode,
    lobby_fixed_hour: fixedHour,
    scene_rating_id: String(b.scene_rating_id || fb.scene_rating_id || "default"),
    scene_lab_id: String(b.scene_lab_id || fb.scene_lab_id || "default"),
    weather: {
      mode: String(wIn.mode || wFb.mode || "snow"),
      density: Math.max(25, Math.min(115, Math.round(Number(wIn.density ?? wFb.density ?? 72)))),
    },
    dice: {
      ...dFb,
      ...dIn,
      dice_skin: String(dIn.dice_skin || dFb.dice_skin || "ruby"),
    },
    world_announcement: {
      icon: String(aIn.icon || aFb.icon || "HOT").trim().slice(0, 16) || "HOT",
      message: String(aIn.message ?? aFb.message ?? DEFAULT_WORLD_ANNOUNCEMENT).trim().slice(0, 340),
    },
  };
}

function computeBundleDiff(draftBundle = {}, liveBundle = {}, catalogs = {}) {
  const diffs = [];
  const mapName = (id) => catalogs.maps?.find(m => m.id === id)?.name || id || "Mặc định";
  const lobbyName = (id) => catalogs.lobbies?.find(l => l.id === id)?.name || id || "Mặc định";
  const sceneName = (list, id) => list?.find(s => s.id === id)?.name || id || "Mặc định";

  if ((draftBundle.map_id || "default") !== (liveBundle.map_id || "default")) {
    diffs.push({ field: "Bản đồ bàn cờ", from: mapName(liveBundle.map_id), to: mapName(draftBundle.map_id) });
  }
  if ((draftBundle.lobby_id || "default") !== (liveBundle.lobby_id || "default")) {
    diffs.push({ field: "Sảnh chờ", from: lobbyName(liveBundle.lobby_id), to: lobbyName(draftBundle.lobby_id) });
  }
  if (
    (draftBundle.lobby_time_mode || "auto") !== (liveBundle.lobby_time_mode || "auto") ||
    (draftBundle.lobby_time_mode === "fixed" && Number(draftBundle.lobby_fixed_hour) !== Number(liveBundle.lobby_fixed_hour))
  ) {
    const fmtT = (b) => b.lobby_time_mode === "fixed" ? `Cố định ${b.lobby_fixed_hour}h` : "Tự động 24h";
    diffs.push({ field: "Khung giờ sảnh", from: fmtT(liveBundle), to: fmtT(draftBundle) });
  }
  if ((draftBundle.scene_rating_id || "default") !== (liveBundle.scene_rating_id || "default")) {
    diffs.push({ field: "Giao diện BXH", from: sceneName(catalogs.scenes_rating, liveBundle.scene_rating_id), to: sceneName(catalogs.scenes_rating, draftBundle.scene_rating_id) });
  }
  if ((draftBundle.scene_lab_id || "default") !== (liveBundle.scene_lab_id || "default")) {
    diffs.push({ field: "Giao diện Phòng Nghiên Cứu", from: sceneName(catalogs.scenes_lab, liveBundle.scene_lab_id), to: sceneName(catalogs.scenes_lab, draftBundle.scene_lab_id) });
  }
  if (
    (draftBundle.weather?.mode || "snow") !== (liveBundle.weather?.mode || "snow") ||
    Number(draftBundle.weather?.density || 72) !== Number(liveBundle.weather?.density || 72)
  ) {
    diffs.push({
      field: "Thời tiết",
      from: `${liveBundle.weather?.mode || "snow"} (${liveBundle.weather?.density || 72})`,
      to: `${draftBundle.weather?.mode || "snow"} (${draftBundle.weather?.density || 72})`,
    });
  }
  if ((draftBundle.dice?.dice_skin || "ruby") !== (liveBundle.dice?.dice_skin || "ruby")) {
    diffs.push({ field: "Xúc xắc 3D", from: liveBundle.dice?.dice_skin || "ruby", to: draftBundle.dice?.dice_skin || "ruby" });
  }
  const liveAnn = `${liveBundle.world_announcement?.icon || "HOT"}: ${liveBundle.world_announcement?.message || ""}`;
  const draftAnn = `${draftBundle.world_announcement?.icon || "HOT"}: ${draftBundle.world_announcement?.message || ""}`;
  if (liveAnn !== draftAnn) {
    diffs.push({
      field: "Thông báo Thế giới",
      from: liveAnn.slice(0, 60) + (liveAnn.length > 60 ? "…" : ""),
      to: draftAnn.slice(0, 60) + (draftAnn.length > 60 ? "…" : ""),
    });
  }
  return diffs;
}

async function readCurrentWorldAnnouncement() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS world_announcement_settings (
        id TINYINT NOT NULL PRIMARY KEY,
        message VARCHAR(400) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    const [[row]] = await db.query("SELECT message FROM world_announcement_settings WHERE id = 1 LIMIT 1");
    return decodeWorldAnnouncement(row?.message || DEFAULT_WORLD_STORED);
  } catch {
    return decodeWorldAnnouncement(DEFAULT_WORLD_STORED);
  }
}

async function saveWorldAnnouncement(icon, message, io) {
  const encoded = encodeWorldAnnouncement(message, icon || "HOT");
  await db.query(`
    CREATE TABLE IF NOT EXISTS world_announcement_settings (
      id TINYINT NOT NULL PRIMARY KEY,
      message VARCHAR(400) NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await db.query(
    "INSERT INTO world_announcement_settings (id, message) VALUES (1, ?) ON DUPLICATE KEY UPDATE message = VALUES(message)",
    [encoded]
  );
  const decoded = decodeWorldAnnouncement(encoded);
  io?.emit("world:announcement", decoded);
  return decoded;
}

const liveOpsService = {
  bindRuntimeDeps(deps = {}) {
    _runtimeDeps = {
      ..._runtimeDeps,
      ...deps,
    };
  },

  async ensureSchema() {
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS server_liveops_state (
          id TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
          mode VARCHAR(20) NOT NULL DEFAULT 'ONLINE',
          title VARCHAR(160) NOT NULL DEFAULT 'Hệ thống hoạt động bình thường',
          message TEXT NULL,
          eta_at DATETIME NULL,
          drain_started_at DATETIME NULL,
          drain_auto_action VARCHAR(24) NOT NULL DEFAULT 'MAINTENANCE',
          pending_release_id INT NULL,
          active_release_id INT NULL,
          active_release_version INT NOT NULL DEFAULT 1,
          allow_admin_bypass TINYINT(1) NOT NULL DEFAULT 1,
          block_topup TINYINT(1) NOT NULL DEFAULT 0,
          updated_by INT NULL,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      await db.query(`
        CREATE TABLE IF NOT EXISTS game_releases (
          id INT AUTO_INCREMENT PRIMARY KEY,
          version_code VARCHAR(40) NOT NULL,
          title VARCHAR(160) NOT NULL,
          notes TEXT NULL,
          status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
          bundle_json LONGTEXT NOT NULL,
          created_by INT NULL,
          published_by INT NULL,
          scheduled_at DATETIME NULL,
          scheduled_strategy VARCHAR(20) NOT NULL DEFAULT 'immediate',
          published_at DATETIME NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_release_status (status),
          INDEX idx_release_sched (scheduled_at),
          INDEX idx_release_updated (updated_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      // Migration an toàn cho bảng game_releases nếu đã tạo trước đó
      for (const sql of [
        "ALTER TABLE game_releases ADD COLUMN scheduled_at DATETIME NULL AFTER published_by",
        "ALTER TABLE game_releases ADD COLUMN scheduled_strategy VARCHAR(20) NOT NULL DEFAULT 'immediate' AFTER scheduled_at",
      ]) {
        try { await db.query(sql); } catch {}
      }

      await db.query(`INSERT IGNORE INTO server_liveops_state (id, mode) VALUES (1, 'ONLINE')`);

      // Seed baseline v1.0 nếu chưa có phiên nào
      const [[countRow]] = await db.query("SELECT COUNT(*) AS cnt FROM game_releases");
      if (Number(countRow?.cnt || 0) === 0) {
        const baseline = await this.captureCurrentLiveBundle();
        const [ins] = await db.query(
          `INSERT INTO game_releases (version_code, title, notes, status, bundle_json, published_at)
           VALUES ('v1.0', 'Phiên bản gốc hiện tại', 'Cấu hình nền mặc định được chụp tự động khi khởi tạo LiveOps.', 'LIVE', ?, NOW())`,
          [JSON.stringify(baseline)]
        );
        await db.query(
          `UPDATE server_liveops_state SET active_release_id = ?, active_release_version = 1 WHERE id = 1`,
          [ins.insertId]
        );
      }

      _schemaReady = true;
      await this.refreshStateFromDb();
      this._armDrainWatchdog();
      this._armScheduleRunner();
      logger.ok("LIVEOPS", `Verified tables: server_liveops_state, game_releases (mode=${_stateCache.mode}, rel=${_stateCache.active_release_code})`);
    } catch (err) {
      logger.err("LIVEOPS", "ensureSchema failed", err);
    }
  },

  async refreshStateFromDb() {
    try {
      const [[row]] = await db.query(`
        SELECT s.*, r.version_code AS active_release_code, r.title AS active_release_title, r.notes AS active_release_notes
        FROM server_liveops_state s
        LEFT JOIN game_releases r ON r.id = s.active_release_id
        WHERE s.id = 1 LIMIT 1
      `);
      if (!row) return _stateCache;
      _stateCache = {
        mode: VALID_MODES.has(row.mode) ? row.mode : "ONLINE",
        title: row.title || "Hệ thống hoạt động bình thường",
        message: row.message || "",
        eta_at: row.eta_at ? new Date(row.eta_at).toISOString() : null,
        drain_started_at: row.drain_started_at ? new Date(row.drain_started_at).toISOString() : null,
        drain_auto_action: VALID_DRAIN_ACTIONS.has(row.drain_auto_action) ? row.drain_auto_action : "MAINTENANCE",
        pending_release_id: row.pending_release_id ? Number(row.pending_release_id) : null,
        active_release_id: row.active_release_id ? Number(row.active_release_id) : null,
        active_release_version: Number(row.active_release_version || 1),
        active_release_code: row.active_release_code || `v1.${Number(row.active_release_version || 1) - 1}`,
        active_release_title: row.active_release_title || "Phiên bản hiện tại",
        active_release_notes: row.active_release_notes || "",
        allow_admin_bypass: Number(row.allow_admin_bypass ?? 1) === 1,
        block_topup: Number(row.block_topup ?? 0) === 1,
        updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
      };
      return _stateCache;
    } catch {
      return _stateCache;
    }
  },

  getPublicState({ isAdmin = false } = {}) {
    const activeMatchCount = Object.keys(_runtimeDeps.gameStates || {}).length;
    return {
      mode: _stateCache.mode,
      title: _stateCache.title,
      message: _stateCache.message,
      eta_at: _stateCache.eta_at,
      drain_started_at: _stateCache.drain_started_at,
      drain_auto_action: _stateCache.drain_auto_action,
      pending_release_id: _stateCache.pending_release_id,
      active_release_id: _stateCache.active_release_id,
      active_release_version: _stateCache.active_release_version,
      active_release_code: _stateCache.active_release_code,
      active_release_title: _stateCache.active_release_title,
      active_release_notes: _stateCache.active_release_notes,
      allow_admin_bypass: _stateCache.allow_admin_bypass,
      block_topup: _stateCache.block_topup,
      is_admin_bypass: Boolean(isAdmin && _stateCache.allow_admin_bypass),
      active_matches_count: activeMatchCount,
      server_now_ms: Date.now(),
    };
  },

  getActiveReleaseVersion() {
    return Number(_stateCache.active_release_version || 1);
  },

  /**
   * Kiểm tra xem người dùng có bị chặn tạo/bắt đầu trận mới không (khi DRAINING hoặc MAINTENANCE).
   */
  checkNewMatchAllowed({ isAdmin = false } = {}) {
    if (_stateCache.mode === "ONLINE") return { allowed: true };
    if (isAdmin && _stateCache.allow_admin_bypass) return { allowed: true, bypassed: true };
    const reason = _stateCache.mode === "DRAINING"
      ? `Hệ thống đang chuẩn bị nâng cấp/bảo trì${_stateCache.title ? ` (${_stateCache.title})` : ""}. Tạm khóa tạo hoặc bắt đầu trận mới — các trận đang diễn ra vẫn chơi bình thường.`
      : `Hệ thống đang bảo trì${_stateCache.title ? `: ${_stateCache.title}` : ""}. Vui lòng quay lại sau!`;
    return { allowed: false, mode: _stateCache.mode, message: reason };
  },

  /**
   * Kiểm tra xem người dùng có bị chặn đăng nhập / vào sảnh khi MAINTENANCE không.
   */
  checkMaintenanceBlocked({ isAdmin = false } = {}) {
    if (_stateCache.mode !== "MAINTENANCE") return { blocked: false };
    if (isAdmin && _stateCache.allow_admin_bypass) return { blocked: false, bypassed: true };
    return {
      blocked: true,
      message: _stateCache.message || _stateCache.title || "Máy chủ đang bảo trì nâng cấp. Vui lòng quay lại sau ít phút!",
      state: this.getPublicState({ isAdmin: false }),
    };
  },

  broadcastState() {
    _runtimeDeps.io?.emit("system:liveops_state", this.getPublicState());
  },

  async captureCurrentLiveBundle() {
    const maps = assetUploadService.listMaps();
    const lobbies = assetUploadService.listLobbyPresets();
    const ratingScenes = assetUploadService.listScenePresets("rating");
    const labScenes = assetUploadService.listScenePresets("lab");
    const [weather, dice, announcement] = await Promise.all([
      weatherConfigService.getConfig({ bypassCache: true }).catch(() => ({ mode: "snow", density: 72 })),
      diceConfigService.getConfig({ bypassCache: true }).catch(() => ({ dice_skin: "ruby" })),
      readCurrentWorldAnnouncement(),
    ]);

    const cleanDice = { ...dice };
    delete cleanDice.success;
    delete cleanDice.updated_at;

    return normalizeBundle({
      map_id: maps?.active_map_id || "default",
      lobby_id: lobbies?.active_id || "default",
      lobby_time_mode: lobbies?.time_mode || "auto",
      lobby_fixed_hour: Number(lobbies?.fixed_hour ?? 12),
      scene_rating_id: ratingScenes?.active_id || "default",
      scene_lab_id: labScenes?.active_id || "default",
      weather: {
        mode: weather?.mode || "snow",
        density: Number(weather?.density || 72),
      },
      dice: cleanDice,
      world_announcement: {
        icon: announcement?.icon || "HOT",
        message: announcement?.message || DEFAULT_WORLD_ANNOUNCEMENT,
      },
    });
  },

  getCatalogs() {
    const maps = assetUploadService.listMaps();
    const lobbies = assetUploadService.listLobbyPresets();
    const ratingScenes = assetUploadService.listScenePresets("rating");
    const labScenes = assetUploadService.listScenePresets("lab");
    return {
      maps: (maps?.maps || []).map(m => ({ id: m.id, name: m.name, image_url: m.image_url, is_custom: !!m.is_custom, version: m.version || 0 })),
      lobbies: (lobbies?.presets || []).map(l => ({ id: l.id, name: l.name, day_url: l.day_url, night_url: l.night_url, is_custom: !!l.is_custom })),
      scenes_rating: (ratingScenes?.presets || []).map(s => ({ id: s.id, name: s.name, image_url: s.image_url, is_custom: !!s.is_custom })),
      scenes_lab: (labScenes?.presets || []).map(s => ({ id: s.id, name: s.name, image_url: s.image_url, is_custom: !!s.is_custom })),
      weather_modes: [
        { id: "none", label: "Tắt hiệu ứng" },
        { id: "snow", label: "Tuyết rơi (Noel / Đông)" },
        { id: "peach", label: "Hoa đào rơi (Xuân)" },
        { id: "both", label: "Tuyết + Hoa đào" },
        { id: "tet", label: "Lễ hội Tết (Lì xì & Hoa mai)" },
        { id: "midautumn", label: "Trung Thu (Đèn lồng)" },
        { id: "national", label: "Quốc Khánh" },
        { id: "womens", label: "Quốc tế Phụ Nữ" },
        { id: "lotus", label: "Hoa Sen" },
        { id: "teachers", label: "Ngày Nhà Giáo" },
      ],
      dice_skins: [
        { id: "ruby", label: "Ruby Đỏ (Mặc định)" },
        { id: "gold", label: "Vàng Hoàng Gia" },
        { id: "emerald", label: "Ngọc Lục Bảo" },
        { id: "sapphire", label: "Băng Lam Sapphire" },
        { id: "obsidian", label: "Hắc Diện Thạch" },
        { id: "ivory", label: "Ngà Trắng Cổ Điển" },
        { id: "custom", label: "Màu tùy chỉnh (Studio)" },
      ],
      announcement_icons: ["HOT", "NEW", "EVENT", "NEWS", "GIFT", "VIP", "ALARM", "INFO"],
    };
  },

  async getLiveRadar() {
    const gameStates = _runtimeDeps.gameStates || {};
    const onlineMap = _runtimeDeps.onlineUserSockets || new Map();
    const totalOnlineUsers = onlineMap.size;

    const inMatchUserIds = new Set();
    const activeMatches = [];

    for (const [rid, gs] of Object.entries(gameStates)) {
      if (!gs) continue;
      const plist = (gs.players || []).map(p => {
        if (p?.user_id) inMatchUserIds.add(Number(p.user_id));
        return {
          user_id: Number(p.user_id),
          name: p.name || "Player",
          is_connected: p.is_connected !== false,
          is_bot_controlled: Boolean(p.is_bot_controlled),
          cash: Number(p.cash || 0),
        };
      });
      const startedAt = gs.loading?.started_at || gs.turn_started_at || Date.now();
      activeMatches.push({
        room_id: Number(rid),
        match_mode: gs.quick_duel ? "quick_duel" : (gs.match_mode || "solo_4"),
        phase: gs.phase || "IDLE",
        turn_number: Number(gs.turn_number || 1),
        bet_ecoin: Number(gs.bet_ecoin || 0),
        release_version: Number(gs.release_version || _stateCache.active_release_version || 1),
        map_name: gs.map_config?.name || "Mặc định",
        players: plist,
        player_count: plist.length,
        elapsed_sec: Math.max(0, Math.floor((Date.now() - Number(startedAt)) / 1000)),
      });
    }

    // Lấy phòng đang ở trạng thái waiting trong DB + số socket thực trong phòng chờ
    let waitingRooms = [];
    const waitingUserIds = new Set();
    try {
      const [rows] = await db.query(
        `SELECT r.id, r.room_type, r.match_mode, r.bet_ecoin, r.max_players, r.current_players,
                r.host_user_id, u.name AS host_name, r.created_at
         FROM rooms r
         LEFT JOIN users u ON u.id = r.host_user_id
         WHERE r.room_status = 'waiting'
         ORDER BY r.id DESC LIMIT 30`
      );
      for (const r of rows || []) {
        let liveCount = Number(r.current_players || 0);
        if (_runtimeDeps.io) {
          try {
            const socks = await _runtimeDeps.io.in(`room_${r.id}`).fetchSockets();
            liveCount = socks.length;
            socks.forEach(s => { if (s.user_id) waitingUserIds.add(Number(s.user_id)); });
          } catch {}
        }
        waitingRooms.push({
          id: Number(r.id),
          room_type: r.room_type,
          match_mode: r.match_mode,
          bet_ecoin: Number(r.bet_ecoin || 0),
          max_players: Number(r.max_players || 4),
          live_players: liveCount,
          host_name: r.host_name || `User #${r.host_user_id}`,
        });
      }
    } catch {}

    let inMatchOnline = 0;
    let waitingOnline = 0;
    let idleLobbyOnline = 0;
    for (const uid of onlineMap.keys()) {
      const nUid = Number(uid);
      if (inMatchUserIds.has(nUid)) inMatchOnline++;
      else if (waitingUserIds.has(nUid)) waitingOnline++;
      else idleLobbyOnline++;
    }

    return {
      total_online_users: totalOnlineUsers,
      in_match_users: inMatchOnline,
      in_match_total_seats: inMatchUserIds.size,
      waiting_room_users: waitingOnline,
      idle_lobby_users: idleLobbyOnline,
      active_matches_count: activeMatches.length,
      waiting_rooms_count: waitingRooms.length,
      ready_for_maintenance: activeMatches.length === 0,
      active_matches: activeMatches,
      waiting_rooms: waitingRooms,
    };
  },

  async listReleases() {
    const [rows] = await db.query(`
      SELECT r.*,
             cu.name AS created_by_name,
             pu.name AS published_by_name
      FROM game_releases r
      LEFT JOIN users cu ON cu.id = r.created_by
      LEFT JOIN users pu ON pu.id = r.published_by
      ORDER BY FIELD(r.status, 'LIVE', 'SCHEDULED', 'DRAFT', 'ARCHIVED'), r.scheduled_at ASC, r.updated_at DESC, r.id DESC
      LIMIT 40
    `);
    const catalogs = this.getCatalogs();
    const liveBundle = await this.captureCurrentLiveBundle();

    return (rows || []).map(row => {
      const bundle = normalizeBundle(safeParseJson(row.bundle_json, {}), liveBundle);
      return {
        id: Number(row.id),
        version_code: row.version_code,
        title: row.title,
        notes: row.notes || "",
        status: row.status,
        bundle,
        diffs_vs_live: row.status === "LIVE" ? [] : computeBundleDiff(bundle, liveBundle, catalogs),
        created_by: row.created_by ? Number(row.created_by) : null,
        created_by_name: row.created_by_name || "System",
        published_by: row.published_by ? Number(row.published_by) : null,
        published_by_name: row.published_by_name || null,
        scheduled_at: row.scheduled_at ? new Date(row.scheduled_at).toISOString() : null,
        scheduled_strategy: row.scheduled_strategy || "immediate",
        published_at: row.published_at ? new Date(row.published_at).toISOString() : null,
        created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
        updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
      };
    });
  },

  async getOverview() {
    await this.refreshStateFromDb();
    const [radar, releases, currentLiveBundle] = await Promise.all([
      this.getLiveRadar(),
      this.listReleases(),
      this.captureCurrentLiveBundle(),
    ]);
    return {
      success: true,
      state: this.getPublicState({ isAdmin: true }),
      radar,
      releases,
      current_live_bundle: currentLiveBundle,
      catalogs: this.getCatalogs(),
    };
  },

  async createDraft(payload = {}, adminId = null) {
    const liveBundle = await this.captureCurrentLiveBundle();
    let baseBundle = liveBundle;
    if (payload.clone_from_id) {
      const [[src]] = await db.query("SELECT bundle_json FROM game_releases WHERE id = ? LIMIT 1", [Number(payload.clone_from_id)]);
      if (src?.bundle_json) baseBundle = normalizeBundle(safeParseJson(src.bundle_json, {}), liveBundle);
    }

    const nextNum = Number(_stateCache.active_release_version || 1) + 1;
    const versionCode = String(payload.version_code || `v1.${nextNum}`).trim().slice(0, 40) || `v1.${nextNum}`;
    const title = String(payload.title || `Bản cập nhật ${versionCode}`).trim().slice(0, 160);
    const notes = String(payload.notes || "").trim().slice(0, 2000);
    const bundle = normalizeBundle(payload.bundle || baseBundle, baseBundle);

    const [ins] = await db.query(
      `INSERT INTO game_releases (version_code, title, notes, status, bundle_json, created_by)
       VALUES (?, ?, ?, 'DRAFT', ?, ?)`,
      [versionCode, title, notes, JSON.stringify(bundle), adminId]
    );

    if (adminId) {
      await adminRepo.logAudit(adminId, "CREATE_RELEASE_DRAFT", "game_releases", ins.insertId, { version_code: versionCode, title });
    }
    return { success: true, id: ins.insertId, message: `Đã tạo Phiên Nháp ${versionCode} — chỉnh sửa thoải mái trước khi Đồng bộ 1 lần.` };
  },

  async updateDraft(id, payload = {}, adminId = null) {
    const rid = Number(id);
    const [[existing]] = await db.query("SELECT * FROM game_releases WHERE id = ? LIMIT 1", [rid]);
    if (!existing) return { success: false, message: "Không tìm thấy phiên phát hành" };
    if (existing.status !== "DRAFT" && existing.status !== "SCHEDULED") {
      return { success: false, message: "Chỉ có thể chỉnh sửa phiên ở trạng thái NHÁP hoặc ĐÃ HẸN GIỜ. Hãy nhân bản thành nháp mới." };
    }

    const prevBundle = safeParseJson(existing.bundle_json, {});
    const versionCode = String(payload.version_code ?? existing.version_code).trim().slice(0, 40) || existing.version_code;
    const title = String(payload.title ?? existing.title).trim().slice(0, 160) || existing.title;
    const notes = String(payload.notes ?? existing.notes ?? "").trim().slice(0, 2000);
    const bundle = normalizeBundle(payload.bundle || prevBundle, prevBundle);

    await db.query(
      `UPDATE game_releases SET version_code = ?, title = ?, notes = ?, bundle_json = ? WHERE id = ?`,
      [versionCode, title, notes, JSON.stringify(bundle), rid]
    );

    if (adminId) {
      await adminRepo.logAudit(adminId, "UPDATE_RELEASE_DRAFT", "game_releases", rid, { version_code: versionCode, title });
    }
    return { success: true, message: `Đã lưu bản nháp ${versionCode}.` };
  },

  async deleteDraft(id, adminId = null) {
    const rid = Number(id);
    const [[existing]] = await db.query("SELECT id, version_code, status FROM game_releases WHERE id = ? LIMIT 1", [rid]);
    if (!existing) return { success: false, message: "Không tìm thấy phiên" };
    if (existing.status !== "DRAFT" && existing.status !== "SCHEDULED") {
      return { success: false, message: "Không thể xóa phiên đang LIVE hoặc đã lưu lịch sử Rollback." };
    }
    await db.query("DELETE FROM game_releases WHERE id = ?", [rid]);
    if (_stateCache.pending_release_id === rid) {
      await db.query("UPDATE server_liveops_state SET pending_release_id = NULL WHERE id = 1");
      await this.refreshStateFromDb();
    }
    if (adminId) {
      await adminRepo.logAudit(adminId, "DELETE_RELEASE_DRAFT", "game_releases", rid, { version_code: existing.version_code });
    }
    return { success: true, message: `Đã xóa bản nháp ${existing.version_code}.` };
  },

  /**
   * ĐỒNG BỘ 1 LẦN (Atomic Publish) — áp dụng toàn bộ Map, Sảnh, Scenes, Thời tiết, Xúc xắc 3D, Thông báo cùng lúc!
   */
  async publishRelease(id, { adminId = null, strategy = "immediate", drainMinutes = 5, isRollback = false } = {}) {
    const rid = Number(id);
    const [[rel]] = await db.query("SELECT * FROM game_releases WHERE id = ? LIMIT 1", [rid]);
    if (!rel) return { success: false, message: "Không tìm thấy phiên phát hành" };

    const activeMatches = Object.keys(_runtimeDeps.gameStates || {}).length;
    if (strategy === "drain" && activeMatches > 0) {
      return this.setServerMode({
        mode: "DRAINING",
        title: `Chuẩn bị đồng bộ ${rel.version_code}: ${rel.title}`,
        message: rel.notes || `Máy chủ sẽ tự động cập nhật sang phiên bản ${rel.version_code} ngay sau khi các trận đấu hiện tại kết thúc.`,
        etaMinutes: Math.max(1, Math.min(60, Number(drainMinutes || 5))),
        drainAutoAction: "PUBLISH_RELEASE",
        pendingReleaseId: rid,
        allowAdminBypass: _stateCache.allow_admin_bypass,
      }, adminId);
    }

    const liveFallback = await this.captureCurrentLiveBundle();
    const bundle = normalizeBundle(safeParseJson(rel.bundle_json, {}), liveFallback);
    const io = _runtimeDeps.io;
    const applied = [];

    // 1. Bản đồ bàn cờ (Trận đang đấu vẫn giữ snapshot gs.map_config cũ!)
    const mapRes = assetUploadService.activateMap(bundle.map_id || "default");
    if (mapRes?.success) applied.push(`Map: ${bundle.map_id}`);

    // 2. Sảnh chờ & Khung giờ 24h
    const lobbyRes = assetUploadService.activateLobbyPreset(bundle.lobby_id || "default");
    if (lobbyRes?.success) applied.push(`Sảnh: ${bundle.lobby_id}`);
    assetUploadService.setLobbyTimeMode({
      time_mode: bundle.lobby_time_mode || "auto",
      fixed_hour: Number(bundle.lobby_fixed_hour ?? 12),
    });

    // 3. Màn hình phụ (BXH & Phòng Nghiên Cứu)
    const rRes = assetUploadService.activateScenePreset("rating", bundle.scene_rating_id || "default");
    if (rRes?.success) applied.push(`BXH: ${bundle.scene_rating_id}`);
    const lRes = assetUploadService.activateScenePreset("lab", bundle.scene_lab_id || "default");
    if (lRes?.success) applied.push(`Lab: ${bundle.scene_lab_id}`);

    // 4. Hiệu ứng thời tiết (emit real-time)
    await weatherConfigService.saveConfig(bundle.weather, { io });
    applied.push(`Thời tiết: ${bundle.weather.mode}`);

    // 5. Xúc xắc 3D (emit real-time)
    await diceConfigService.saveConfig(bundle.dice, { io });
    applied.push(`Xúc xắc: ${bundle.dice.dice_skin}`);

    // 6. Thông báo Thế giới (emit real-time)
    const ann = await saveWorldAnnouncement(
      bundle.world_announcement?.icon || "HOT",
      bundle.world_announcement?.message || DEFAULT_WORLD_ANNOUNCEMENT,
      io
    );
    applied.push(`Thông báo: [${ann.icon}]`);

    // 7. Cập nhật trạng thái DB (LIVE cũ -> ARCHIVED, phiên mới -> LIVE, mở lại ONLINE nếu đang chờ publish)
    const nextVersion = Number(_stateCache.active_release_version || 1) + 1;
    await db.query("UPDATE game_releases SET status = 'ARCHIVED' WHERE status = 'LIVE' AND id <> ?", [rid]);
    await db.query(
      "UPDATE game_releases SET status = 'LIVE', published_by = ?, published_at = NOW(), scheduled_at = NULL WHERE id = ?",
      [adminId, rid]
    );
    await db.query(
      `UPDATE server_liveops_state
       SET mode = IF(mode = 'DRAINING' AND drain_auto_action = 'PUBLISH_RELEASE', 'ONLINE', mode),
           title = IF(mode = 'DRAINING' AND drain_auto_action = 'PUBLISH_RELEASE', 'Hệ thống hoạt động bình thường', title),
           eta_at = IF(mode = 'DRAINING' AND drain_auto_action = 'PUBLISH_RELEASE', NULL, eta_at),
           drain_started_at = IF(mode = 'DRAINING' AND drain_auto_action = 'PUBLISH_RELEASE', NULL, drain_started_at),
           pending_release_id = NULL,
           active_release_id = ?,
           active_release_version = ?,
           updated_by = ?
       WHERE id = 1`,
      [rid, nextVersion, adminId]
    );

    await this.refreshStateFromDb();
    this._armDrainWatchdog();

    const syncPayload = {
      release_id: rid,
      release_version: nextVersion,
      version_code: rel.version_code,
      title: rel.title,
      notes: rel.notes || "",
      is_rollback: Boolean(isRollback),
      published_at: new Date().toISOString(),
      applied,
      active_matches_kept_snapshot: activeMatches,
    };

    // Bắn 1 tín hiệu đồng bộ tổng cho tất cả client!
    io?.emit("system:release_sync", syncPayload);
    this.broadcastState();

    systemConsoleService.log({
      category: "SYSTEM",
      level: "OK",
      action: isRollback ? "LIVEOPS_ROLLBACK" : "LIVEOPS_PUBLISH_RELEASE",
      detail: `${rel.version_code} (${rel.title}) — ${applied.join(" | ")}`,
    });
    if (adminId) {
      await adminRepo.logAudit(
        adminId,
        isRollback ? "ROLLBACK_RELEASE" : "PUBLISH_RELEASE",
        "game_releases",
        rid,
        syncPayload
      );
    }

    return {
      success: true,
      message: `${isRollback ? "Đã khôi phục" : "Đã đồng bộ 1 lần"} phiên bản ${rel.version_code} (${rel.title}) thành công!` +
        (activeMatches > 0 ? ` (${activeMatches} trận đang đánh tiếp tục dùng snapshot cũ đến hết ván.)` : ""),
      sync: syncPayload,
    };
  },

  async setServerMode(payload = {}, adminId = null) {
    const mode = String(payload.mode || "ONLINE").toUpperCase();
    if (!VALID_MODES.has(mode)) {
      return { success: false, message: "Trạng thái máy chủ không hợp lệ (ONLINE / DRAINING / MAINTENANCE)" };
    }

    const title = String(
      payload.title ?? (
        mode === "ONLINE"
          ? "Hệ thống hoạt động bình thường"
          : mode === "DRAINING"
            ? "Máy chủ sắp nâng cấp / bảo trì"
            : "Máy chủ đang bảo trì nâng cấp"
      )
    ).trim().slice(0, 160);

    const message = String(payload.message ?? "").trim().slice(0, 2000);
    const etaMinutes = Number(payload.etaMinutes || 0);
    const etaAt = (mode !== "ONLINE" && Number.isFinite(etaMinutes) && etaMinutes > 0)
      ? new Date(Date.now() + Math.min(720, etaMinutes) * 60 * 1000)
      : null;

    const drainAutoAction = VALID_DRAIN_ACTIONS.has(payload.drainAutoAction)
      ? payload.drainAutoAction
      : "MAINTENANCE";
    const pendingReleaseId = mode === "DRAINING" && drainAutoAction === "PUBLISH_RELEASE" && payload.pendingReleaseId
      ? Number(payload.pendingReleaseId)
      : null;
    const allowAdminBypass = payload.allowAdminBypass === undefined ? true : Boolean(payload.allowAdminBypass);
    const blockTopup = payload.blockTopup === undefined ? (mode === "MAINTENANCE") : Boolean(payload.blockTopup);

    // Nếu bật DRAINING mà hiện đã có 0 trận đấu -> thực thi hành động đích ngay lập tức!
    const activeMatches = Object.keys(_runtimeDeps.gameStates || {}).length;
    if (mode === "DRAINING" && activeMatches === 0) {
      if (drainAutoAction === "PUBLISH_RELEASE" && pendingReleaseId) {
        return this.publishRelease(pendingReleaseId, { adminId, strategy: "immediate" });
      }
      // Chuyển thẳng sang MAINTENANCE vì không còn ai đang đánh dở
      return this.setServerMode({
        ...payload,
        mode: "MAINTENANCE",
      }, adminId);
    }

    await db.query(
      `UPDATE server_liveops_state
       SET mode = ?,
           title = ?,
           message = ?,
           eta_at = ?,
           drain_started_at = ?,
           drain_auto_action = ?,
           pending_release_id = ?,
           allow_admin_bypass = ?,
           block_topup = ?,
           updated_by = ?
       WHERE id = 1`,
      [
        mode,
        title,
        message,
        etaAt,
        mode === "DRAINING" ? new Date() : null,
        drainAutoAction,
        pendingReleaseId,
        allowAdminBypass ? 1 : 0,
        blockTopup ? 1 : 0,
        adminId,
      ]
    );

    await this.refreshStateFromDb();
    this._armDrainWatchdog();
    this.broadcastState();

    systemConsoleService.log({
      category: "SYSTEM",
      level: mode === "ONLINE" ? "OK" : "WARN",
      action: `SERVER_MODE_${mode}`,
      detail: `${title} (đang đấu: ${activeMatches} trận)`,
    });

    if (adminId) {
      await adminRepo.logAudit(adminId, `SET_SERVER_MODE_${mode}`, "server_liveops_state", 1, {
        mode,
        title,
        eta_at: _stateCache.eta_at,
        drain_auto_action: drainAutoAction,
        pending_release_id: pendingReleaseId,
        active_matches: activeMatches,
      });
    }

    const modeMsg = mode === "ONLINE"
      ? "Máy chủ đã MỞ LẠI hoạt động bình thường (ONLINE)."
      : mode === "DRAINING"
        ? `Đã bật Chế độ CHỜ RÚT TRẬN (DRAINING) — khóa tạo trận mới, chờ ${activeMatches} trận đang đấu kết thúc.`
        : `Đã chuyển máy chủ sang BẢO TRÌ (MAINTENANCE)${activeMatches > 0 ? ` — ${activeMatches} trận đang đấu vẫn được chơi hết ván.` : "."}`;

    return { success: true, message: modeMsg, state: this.getPublicState({ isAdmin: true }) };
  },

  /**
   * Gọi tự động mỗi khi 1 trận kết thúc để kiểm tra điều kiện hoàn tất DRAINING.
   */
  async onMatchEnded(roomId = null) {
    if (!_schemaReady) return;
    if (_stateCache.mode !== "DRAINING") {
      // Vẫn báo lại active_matches_count nếu đang MAINTENANCE
      if (_stateCache.mode === "MAINTENANCE") this.broadcastState();
      return;
    }

    const remaining = Object.keys(_runtimeDeps.gameStates || {}).length;
    if (remaining > 0) {
      this.broadcastState();
      return;
    }

    logger.info("LIVEOPS", `All active matches drained (last room=${roomId}) — executing auto-action: ${_stateCache.drain_auto_action}`);
    if (_stateCache.drain_auto_action === "PUBLISH_RELEASE" && _stateCache.pending_release_id) {
      await this.publishRelease(_stateCache.pending_release_id, { adminId: null, strategy: "immediate" });
    } else {
      await this.setServerMode({
        mode: "MAINTENANCE",
        title: _stateCache.title || "Máy chủ đang bảo trì nâng cấp",
        message: _stateCache.message || "Tất cả trận đấu đã hoàn tất. Hệ thống đang tiến hành nâng cấp, vui lòng quay lại sau ít phút!",
        allowAdminBypass: _stateCache.allow_admin_bypass,
        blockTopup: true,
      }, null);
    }
  },

  _armDrainWatchdog() {
    if (_drainWatchdogTimer) {
      clearInterval(_drainWatchdogTimer);
      _drainWatchdogTimer = null;
    }
    if (_stateCache.mode !== "DRAINING") return;
    _drainWatchdogTimer = setInterval(async () => {
      if (_stateCache.mode !== "DRAINING") {
        clearInterval(_drainWatchdogTimer);
        _drainWatchdogTimer = null;
        return;
      }
      const remaining = Object.keys(_runtimeDeps.gameStates || {}).length;
      if (remaining === 0) {
        await this.onMatchEnded("watchdog");
      }
    }, 5000);
  },

  /**
   * Đóng 1 trận đang chạy một cách an toàn khi cần bảo trì khẩn cấp (không phạt thua, thông báo rõ cho người chơi).
   */
  async safeAbortMatch(roomId, { reason = "Máy chủ bảo trì khẩn cấp — trận đấu được đóng an toàn, không bị trừ Ecoin.", adminId = null } = {}) {
    const rid = Number(roomId);
    const gs = (_runtimeDeps.gameStates || {})[rid];
    if (!gs) return { success: false, message: `Không tìm thấy trận #${rid} đang hoạt động` };

    try { _runtimeDeps.clearRoomBotTimers?.(rid); } catch {}
    if (gs._loadingBarrierTimer) { clearTimeout(gs._loadingBarrierTimer); gs._loadingBarrierTimer = null; }
    if (gs._rollWatchdogTimer) { clearTimeout(gs._rollWatchdogTimer); gs._rollWatchdogTimer = null; }
    if (gs._debtTimer) { clearTimeout(gs._debtTimer); gs._debtTimer = null; }
    if (gs._buildTimer) { clearTimeout(gs._buildTimer); gs._buildTimer = null; }
    if (gs._fateTimer) { clearTimeout(gs._fateTimer); gs._fateTimer = null; }

    const playerNames = (gs.players || []).map(p => p.name);
    delete _runtimeDeps.gameStates[rid];

    try {
      await db.query("UPDATE rooms SET room_status = 'finished', updated_at = NOW() WHERE id = ?", [rid]);
    } catch {}

    _runtimeDeps.io?.to(`room_${rid}`).to(`game_${rid}`).to(`room:${rid}`).emit("game:maintenance_aborted", {
      room_id: rid,
      reason,
      state: this.getPublicState(),
    });

    if (adminId) {
      await adminRepo.logAudit(adminId, "SAFE_ABORT_MATCH_MAINTENANCE", "rooms", rid, { reason, players: playerNames });
    }
    await this.onMatchEnded(rid);
    return { success: true, message: `Đã đóng an toàn trận #${rid} (${playerNames.join(", ")}) — không trừ Ecoin cược.` };
  },

  async scheduleRelease(id, { scheduledAt, strategy = "immediate" } = {}, adminId = null) {
    const rid = Number(id);
    const [[existing]] = await db.query("SELECT * FROM game_releases WHERE id = ? LIMIT 1", [rid]);
    if (!existing) return { success: false, message: "Không tìm thấy phiên phát hành" };
    if (existing.status === "LIVE") return { success: false, message: "Phiên này đang LIVE rồi, không cần hẹn giờ." };

    const dt = new Date(scheduledAt);
    if (!scheduledAt || Number.isNaN(dt.getTime())) {
      return { success: false, message: "Thời gian hẹn phát hành không hợp lệ" };
    }
    if (dt.getTime() < Date.now() + 15000) {
      return { success: false, message: "Vui lòng chọn thời điểm trong tương lai (ít nhất sau 1 phút)." };
    }

    const cleanStrategy = strategy === "drain" ? "drain" : "immediate";
    await db.query(
      `UPDATE game_releases
       SET status = 'SCHEDULED', scheduled_at = ?, scheduled_strategy = ?
       WHERE id = ?`,
      [dt, cleanStrategy, rid]
    );

    this._armScheduleRunner();
    if (adminId) {
      await adminRepo.logAudit(adminId, "SCHEDULE_RELEASE", "game_releases", rid, {
        version_code: existing.version_code,
        scheduled_at: dt.toISOString(),
        strategy: cleanStrategy,
      });
    }
    return {
      success: true,
      message: `Đã hẹn giờ tự động phát hành ${existing.version_code} lúc ${dt.toLocaleString("vi-VN")} (${cleanStrategy === "drain" ? "Chờ hết trận rồi đồng bộ" : "Đồng bộ ngay"}).`,
    };
  },

  async cancelSchedule(id, adminId = null) {
    const rid = Number(id);
    const [[existing]] = await db.query("SELECT id, version_code, status FROM game_releases WHERE id = ? LIMIT 1", [rid]);
    if (!existing) return { success: false, message: "Không tìm thấy phiên phát hành" };
    if (existing.status !== "SCHEDULED") {
      return { success: false, message: "Phiên này không ở trạng thái hẹn giờ." };
    }

    await db.query(
      "UPDATE game_releases SET status = 'DRAFT', scheduled_at = NULL WHERE id = ?",
      [rid]
    );
    if (adminId) {
      await adminRepo.logAudit(adminId, "CANCEL_RELEASE_SCHEDULE", "game_releases", rid, { version_code: existing.version_code });
    }
    return { success: true, message: `Đã hủy lịch hẹn phát hành ${existing.version_code} (chuyển về Bản Nháp).` };
  },

  _armScheduleRunner() {
    if (_scheduleRunnerTimer) return;
    _scheduleRunnerTimer = setInterval(async () => {
      if (!_schemaReady || _scheduleBusy) return;
      _scheduleBusy = true;
      try {
        const [dueRows] = await db.query(
          `SELECT id, version_code, title, scheduled_strategy
           FROM game_releases
           WHERE status = 'SCHEDULED' AND scheduled_at IS NOT NULL AND scheduled_at <= NOW()
           ORDER BY scheduled_at ASC LIMIT 1`
        );
        if (dueRows?.length) {
          const row = dueRows[0];
          logger.info("LIVEOPS", `Auto-publishing scheduled release ${row.version_code} (id=${row.id}, strategy=${row.scheduled_strategy})`);
          await this.publishRelease(row.id, {
            adminId: null,
            strategy: row.scheduled_strategy === "drain" ? "drain" : "immediate",
            drainMinutes: 5,
          });
        }
      } catch (err) {
        logger.err("LIVEOPS", "Schedule runner tick failed", err);
      } finally {
        _scheduleBusy = false;
      }
    }, 10000);
    _scheduleRunnerTimer.unref?.();
  },

  /**
   * Trả về toàn bộ tài nguyên/cấu hình của 1 Phiên Nháp (chỉ dành cho Admin Preview ?preview_release=<id>).
   */
  async getPreviewReleasePayload(releaseId) {
    const rid = Number(releaseId);
    if (!rid) return null;
    try {
      const [[rel]] = await db.query("SELECT * FROM game_releases WHERE id = ? LIMIT 1", [rid]);
      if (!rel) return null;
      const liveFallback = await this.captureCurrentLiveBundle();
      const b = normalizeBundle(safeParseJson(rel.bundle_json, {}), liveFallback);
      const currentDice = await diceConfigService.getConfig().catch(() => ({ dice_skin: "ruby" }));

      return {
        release: {
          id: Number(rel.id),
          version_code: rel.version_code,
          title: rel.title,
          status: rel.status,
          notes: rel.notes || "",
        },
        active_map: assetUploadService.getMapConfigById(b.map_id || "default"),
        lobby: assetUploadService.getLobbyConfigById(b.lobby_id || "default", {
          time_mode: b.lobby_time_mode || "auto",
          fixed_hour: Number(b.lobby_fixed_hour ?? 12),
        }),
        scene_rating: assetUploadService.getSceneConfigById("rating", b.scene_rating_id || "default"),
        scene_lab: assetUploadService.getSceneConfigById("lab", b.scene_lab_id || "default"),
        weather: {
          success: true,
          mode: b.weather?.mode || "snow",
          density: Number(b.weather?.density || 72),
          preview: true,
        },
        dice: {
          ...currentDice,
          ...(b.dice || {}),
          success: true,
          preview: true,
        },
        world_announcement: {
          success: true,
          icon: b.world_announcement?.icon || "HOT",
          message: b.world_announcement?.message || DEFAULT_WORLD_ANNOUNCEMENT,
          preview: true,
        },
      };
    } catch {
      return null;
    }
  },

  async safeAbortAllMatches({ reason, adminId = null } = {}) {
    const ids = Object.keys(_runtimeDeps.gameStates || {}).map(Number).filter(Boolean);
    if (!ids.length) return { success: true, count: 0, message: "Hiện không có trận đấu nào đang chạy." };
    let aborted = 0;
    for (const rid of ids) {
      const r = await this.safeAbortMatch(rid, { reason, adminId });
      if (r.success) aborted++;
    }
    return { success: true, count: aborted, message: `Đã đóng an toàn ${aborted}/${ids.length} trận đấu đang chạy.` };
  },
};

export default liveOpsService;
