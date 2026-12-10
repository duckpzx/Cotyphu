// ===== ENV =====
import dotenv from "dotenv";
dotenv.config({ quiet: true });
import logger from "./src/server/utils/logger.js";
logger.installConsoleNormalizer();

// ===== CORE =====
import express from "express";
import http from "http";
import cors from "cors";
import compression from "compression";
import morgan from "morgan";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import { EventEmitter } from "events";
import crypto from "crypto";
import jwt from "jsonwebtoken";

// ===== SERVICES =====
import userService from "./src/server/services/user.service.js";
import userRepo from "./src/server/repositories/user.repo.js";
import characterService from "./src/server/services/character.service.js";
import characterRepo from "./src/server/repositories/character.repo.js"; 
import roomService from "./src/server/services/room.service.js";
import roomRepo from "./src/server/repositories/room.repo.js";
import tarotService from "./src/server/services/tarot.service.js";
import tarotRepo from "./src/server/repositories/tarot.repo.js";
import questionsService from "./src/server/services/questions.service.js";
import db from "./src/server/config/db.js";
import { registerChatHandlers, startChatCleanupJob } from "./src/server/handlers/chatHandler.js";
import { registerFriendHandlers } from "./src/server/handlers/friendHandler.js";
import { registerVoiceHandlers } from "./src/server/handlers/voiceHandler.js";
import botAI from "./src/server/ai/botAI.js";
import adminRepo from "./src/server/repositories/admin.repo.js";
import { createAdminRouter } from "./src/server/routes/admin.routes.js";
import securityService, { extractClientIp, extractUserAgent } from "./src/server/services/security.service.js";
import assetUploadService from "./src/server/services/assetUpload.service.js";
import payosService, { TOPUP_PACKAGES } from "./src/server/services/payos.service.js";
import audioConfigService from "./src/server/services/audioConfig.service.js";
import weatherConfigService from "./src/server/services/weatherConfig.service.js";
import diceConfigService from "./src/server/services/diceConfig.service.js";
import supportService from "./src/server/services/support.service.js";
import rankingService from "./src/server/services/ranking.service.js";
import labService from "./src/server/services/lab.service.js";
import vipService from "./src/server/services/vip.service.js";
import { createVipRouter } from "./src/server/routes/vip.routes.js";
import { getVipPerks, applyShopVipDiscount, getVipTierByTopup } from "./src/shared/vipTiers.js";
import systemConsoleService from "./src/server/services/systemConsole.service.js";
import socketAuthMiddleware from "./src/server/middleware/auth.socket.js";

const SECRET = process.env.JWT_SECRET;
const app    = express();
const server = http.createServer(app);
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

app.use(cors());
app.use(compression()); // gzip tất cả response
app.use(express.json({ limit: "40mb" }));
app.use((req, res, next) => securityService.ipGuardMiddleware(req, res, next));
app.use((req, res, next) => systemConsoleService.httpLoggerMiddleware(req, res, next));
app.use(morgan(":method :url :status :res[content-length] - :response-time ms", {
  stream: logger.httpStream,
  skip: (req) => req.path.startsWith("/assets/"),
}));

// ── SECURITY SHIELD: HONEYPOT & SENSITIVE STATIC FILE BLOCKER ────
const ADMIN_GATE_COOKIE = "admin_portal_gate";
const ADMIN_GATE_TOKEN = crypto.randomBytes(24).toString("hex");
const HONEYPOT_PATHS = new Set([
  "/admin",
  "/admin.html",
  "/administrator",
  "/wp-admin",
  "/wp-login.php",
  "/cpanel",
  "/phpmyadmin",
]);
const SENSITIVE_STATIC_RE = /^\/(\.env(\..*)?|\.git(\/|$)|server\.js|package(-lock)?\.json|src\/server\/(config|services|repositories|routes|middleware|handlers|ai)(\/|$))/i;
const ADMIN_STATIC_RE = /^\/src\/admin(\/|$)/i;

function hasValidAdminGateCookie(req) {
  const raw = String(req.headers?.cookie || "");
  if (!raw) return false;
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k === ADMIN_GATE_COOKIE && v === ADMIN_GATE_TOKEN) return true;
  }
  return false;
}

app.use((req, res, next) => {
  const cleanPath = (req.path || "").toLowerCase().replace(/\/+$/, "") || "/";
  const activeAdminPath = String(process.env.ADMIN_SECRET_PATH || "/ops-9x7k2m")
    .trim()
    .toLowerCase()
    .replace(/\/+$/, "");

  if (HONEYPOT_PATHS.has(cleanPath) && cleanPath !== activeAdminPath) {
    const ip = extractClientIp(req);
    logger.warn("SOC", "Honeypot probe blocked", { ip, path: req.path });
    securityService.recordEvent({
      ip_address: ip,
      user_agent: extractUserAgent(req),
      event_type: "ADMIN_HONEYPOT_PROBE",
      severity: "HIGH",
      risk_score: 65,
      endpoint: req.path,
    }).catch(() => {});
    return res.status(404).type("text/plain").send(`Cannot ${req.method} ${req.path}`);
  }

  if (ADMIN_STATIC_RE.test(req.path || "") && !hasValidAdminGateCookie(req)) {
    const ip = extractClientIp(req);
    logger.warn("SOC", "Unauthorized admin asset probe blocked", { ip, path: req.path });
    securityService.recordEvent({
      ip_address: ip,
      user_agent: extractUserAgent(req),
      event_type: "SENSITIVE_FILE_PROBE",
      severity: "HIGH",
      risk_score: 60,
      endpoint: req.path,
    }).catch(() => {});
    return res.status(404).type("text/plain").send(`Cannot ${req.method} ${req.path}`);
  }

  if (SENSITIVE_STATIC_RE.test(req.path || "")) {
    const ip = extractClientIp(req);
    logger.warn("SOC", "Sensitive file probe blocked", { ip, path: req.path });
    securityService.recordEvent({
      ip_address: ip,
      user_agent: extractUserAgent(req),
      event_type: "SENSITIVE_FILE_PROBE",
      severity: "HIGH",
      risk_score: 60,
      endpoint: req.path,
    }).catch(() => {});
    return res.status(404).type("text/plain").send(`Cannot ${req.method} ${req.path}`);
  }

  return next();
});

// Static files với cache dài hạn cho assets (ảnh, âm thanh, font)
// Browser sẽ cache lại sau lần đầu load — không cần download lại
app.use("/assets", express.static(path.join(__dirname, "assets"), {
  maxAge: "7d",          // cache 7 ngày
  etag: true,
  lastModified: true,
  immutable: false
}));
app.use(express.static(path.join(__dirname), {
  maxAge: "0",           // HTML/JS không cache để luôn lấy code mới nhất
  etag: true
}));

// Startup banner is printed cleanly when server.listen() binds.

// ===== SOCKET.IO =====
const io = new Server(server, { cors: { origin: "*" } });

// Middleware xác thực JWT Token + IP Blacklist + Ban status (tách tại src/server/middleware/auth.socket.js)
io.use(socketAuthMiddleware);

// ===== GAME STATE =====
const players = {};
const gameStates = {};

// ===== ONLINE USER TRACKING =====
// Map<user_id, Set<socket_id>> — một user có thể mở nhiều tab
const onlineUserSockets = new Map();
const PLANET_COLORS = ["red", "blue", "purple", "orange"];
const SKILL_CELLS   = [0, 9, 18, 28]; // ô kỹ năng — không mua/thuê

const TOTAL_CELLS = 37;

function normalizeTarotIds(raw) {
  let ids = raw ?? [];
  if (typeof ids === "string") {
    try { ids = JSON.parse(ids); } catch { ids = []; }
  }
  if (!Array.isArray(ids)) ids = [];
  return ids.map(Number).filter(Boolean).slice(0, 2);
}

function sanitizeTarotCard(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name || `Tarot ${row.id}`,
    description: row.description || "",
    cooldown_seconds: Number(row.cooldown_seconds || 0),
    effect_type: row.effect_type || "",
    icon: row.icon || null
  };
}

async function getTarotByIdSafe(tarotId) {
  const id = Number(tarotId);
  if (!id) return null;

  if (typeof tarotService.getTarotById === "function") {
    const result = await tarotService.getTarotById(id);
    if (result?.success && result?.tarot) return sanitizeTarotCard(result.tarot);
    if (result?.id) return sanitizeTarotCard(result);
  }

  if (typeof tarotService.getAllTarots === "function") {
    const result = await tarotService.getAllTarots();
    const arr =
      result?.tarots ||
      result?.data ||
      result?.cards ||
      (Array.isArray(result) ? result : []);
    const found = arr.find(t => Number(t.id) === id);
    return sanitizeTarotCard(found);
  }

  return null;
}

async function getTarotCardsByIds(ids = [], userId = null) {
  const rows = (await Promise.all(ids.map(getTarotByIdSafe))).filter(Boolean);
  if (!userId) return rows.map(r => ({ ...r, level: 1 }));
  let levels = {};
  try {
    const [lr] = await db.query("SELECT tarot_levels FROM users WHERE id = ?", [userId]);
    levels = parseJsonCol(lr[0]?.tarot_levels);
  } catch (e) { /* mặc định Lv1 */ }
  return rows.map(r => {
    const level = Number(levels[r.id]) >= 2 ? 2 : 1;
    return { ...r, level, cooldown_seconds: tarotCooldownFor(r.id, level, r.cooldown_seconds) };
  });
}

function buildTarotRuntime(ids = []) {
  const runtime = {};
  ids.forEach((id) => {
    runtime[id] = {
      tarot_id: Number(id),
      next_available_at: 0,
      last_used_at: null,
      last_used_turn: null,
      used_this_turn: false
    };
  });
  return runtime;
}

function buildTarotCooldownArray(runtime = {}, ids = [], now = Date.now()) {
  return ids.map((id) => {
    const rt     = runtime?.[id] || {};
    const nextAt = Number(rt.next_available_at || 0);
    return {
      seconds_left: Math.max(0, Math.ceil((nextAt - now) / 1000)),
      turns_left:   Math.max(0, Number(rt.cooldown_turns_left ?? 0))
    };
  });
}

function emitTarotState(room_id, user_id = null) {
  const gs = gameStates[room_id];
  if (!gs) return;

  const now = Date.now();
  const list = user_id != null
    ? gs.players.filter(p => p.user_id === user_id)
    : gs.players;

  list.forEach((p) => {
    io.to(`game_${room_id}`).emit("game:tarot_state", {
      room_id,
      user_id: p.user_id,
      active_tarot_ids: p.active_tarot_ids || [],
      tarot_cards: p.tarot_cards || [],
      tarot_runtime: p.tarot_runtime || {},
      cooldown_seconds_left: buildTarotCooldownArray(
        p.tarot_runtime,
        p.active_tarot_ids,
        now
      ),
      used_tarot_this_turn: !!p.used_tarot_this_turn,
      server_now_ms: now
    });
  });
}

function getEnemies(gs, cur) {
  return (gs.players || []).filter(p =>
    Number(p.user_id) !== Number(cur.user_id) &&
    !isSameTeam(gs, cur.user_id, p.user_id)
  );
}

function getTargetEnemy(gs, cur, requestedUserId = null) {
  const enemies = getEnemies(gs, cur);
  if (!enemies.length) return null;

  if (requestedUserId != null) {
    return enemies.find(p => Number(p.user_id) === Number(requestedUserId)) || null;
  }

  return enemies[0] || null;
}

function getOwnedCells(gs, ownerUserId) {
  return Object.entries(gs.cellStates || {})
    .filter(([_, cell]) => Number(cell.owner_user_id) === Number(ownerUserId))
    .map(([cell_index, cell]) => ({
      cell_index: Number(cell_index),
      ...cell
    }));
}

function getTargetEnemyCell(gs, cur, targetUserId = null, targetCellIndex = null) {
  const enemy = getTargetEnemy(gs, cur, targetUserId);
  if (!enemy) return null;

  const enemyCells = getOwnedCells(gs, enemy.user_id);
  if (!enemyCells.length) return null;

  if (targetCellIndex != null) {
    return enemyCells.find(c => Number(c.cell_index) === Number(targetCellIndex)) || null;
  }

  return enemyCells[0] || null;
}

// ── HỆ THỐNG CẤP TINH CẦU & LUẬT CHIẾN THUẬT (2 CẤP: LV1 -> LV2) ──────────
const MAX_CELL_LEVEL = 2;

function getLevelRentMultiplier(level = 1) {
  return Number(level || 1) >= 2 ? 2.0 : 1.0;
}

function getPropertyActionCost(gs, player, targetLevel = 1) {
  const base = Number(gs.build_cost || (gs.bet_ecoin || 5000) * 5);
  let raw = Number(targetLevel) >= 2 ? Math.floor(base * 0.8) : base;

  if (player?.skill?.passive_type === "build_discount_percent") {
    raw = Math.floor(raw * (1 - (player.skill.passive_value || 15) / 100));
  }
  if ((player?.cursed_turns || 0) > 0) {
    raw = Math.floor(raw * (1 + (player.cursed_percent || 20) / 100));
  }
  return Math.max(0, raw);
}

function getAdjacentChainInfo(gs, cellIndex, ownerUserId) {
  const idx = Number(cellIndex);
  const uid = Number(ownerUserId);
  if (!gs?.cellStates || !uid || SKILL_CELLS.includes(idx)) {
    return { chainLen: 1, comboMult: 1.0, comboBonusPercent: 0 };
  }

  let left = 0;
  for (let step = 1; step < TOTAL_CELLS; step++) {
    const ni = (idx - step + TOTAL_CELLS) % TOTAL_CELLS;
    if (SKILL_CELLS.includes(ni)) break;
    const c = gs.cellStates[ni];
    if (!c || Number(c.owner_user_id) !== uid) break;
    left++;
  }

  let right = 0;
  for (let step = 1; step < TOTAL_CELLS; step++) {
    const ni = (idx + step) % TOTAL_CELLS;
    if (SKILL_CELLS.includes(ni)) break;
    const c = gs.cellStates[ni];
    if (!c || Number(c.owner_user_id) !== uid) break;
    right++;
  }

  const chainLen = 1 + left + right;
  const comboMult = chainLen >= 3 ? 1.35 : chainLen === 2 ? 1.2 : 1.0;
  const comboBonusPercent = Math.round((comboMult - 1) * 100);
  return { chainLen, comboMult, comboBonusPercent };
}

function computeCellRent(gs, cellIndex, cell, overrideLevel = null, overrideOwnerId = null) {
  const baseRent = Math.floor((gs.bet_ecoin || 5000) * 3);
  const level = Math.max(1, Math.min(MAX_CELL_LEVEL, Number(overrideLevel ?? cell?.level ?? 1)));
  const ownerId = overrideOwnerId ?? cell?.owner_user_id;
  const levelMult = getLevelRentMultiplier(level);
  const taxMult =
    (cell?.rent_multiplier || 1) *
    (cell?.tax_multiplier_active && cell?.tax_multiplier ? Number(cell.tax_multiplier) : 1) *
    (cell?.value_bonus_mult || 1);
  const combo = getAdjacentChainInfo(gs, cellIndex, ownerId);
  const rent = Math.floor(baseRent * levelMult * combo.comboMult * taxMult);
  return {
    rent,
    baseRent,
    level,
    levelMult,
    taxMult,
    ...combo,
  };
}

function getBuyoutCost(gs, cell) {
  const invested = Number(cell?.total_invested || cell?.build_cost || gs.build_cost || 0);
  return Math.floor(invested * 1.4);
}

// server.js – bổ sung vào game state
// Mỗi player có thêm:
//   pending_tarot_effect: null | { type, params, used }
//   extra_roll_queued: bool
//   rent_refund_pending: bool
//   steal_pending: { active, targetUserIds, percent }

// Hàm xử lý thẻ mở rộng
async function applyTarotEffect(gs, cur, tarotDef, payload = {}) {
  const effectType = tarotDef.effect_type;
  const room_id    = gs.room_id;
 
  // ── Helper: lấy danh sách user_id đối thủ thật (hỗ trợ team 2v2) ──────────────
  const getEnemyIds = () => getRealEnemyIds(gs, cur.user_id);
 
  // ── Helper: lấy tất cả cellState thuộc về user_id ──────────────────────────
  const getOwnedCellEntries = (userId) =>
    Object.entries(gs.cellStates || {})
      .filter(([_, c]) => Number(c.owner_user_id) === Number(userId))
      .map(([idx, c]) => ({ cell_index: Number(idx), ...c }));
 
  switch (effectType) {
 
    // ═══════════════════════════════════════════════════════════════════════
    //  1. CÔNG AN — skip_turn_enemy
    //     Mất lượt 1 đối thủ chỉ định (team: chọn 1 người phía đối)
    // ═══════════════════════════════════════════════════════════════════════
    case 'skip_turn_enemy': {
      // Validate target
      const targetUserId = Number(payload.target_user_id) || getEnemyIds()[0];
      if (!targetUserId) return false;
 
      const target = gs.players.find(p => Number(p.user_id) === targetUserId);
      if (!target) return false;
 
      // Không cho phép target chính mình hoặc đồng đội
      if (Number(target.user_id) === Number(cur.user_id)) return false;
      if (isSameTeam(gs, cur.user_id, target.user_id)) {
        socket.emit('game:tarot_denied', { message: 'Không thể dùng thẻ này lên đồng đội!' });
        return false;
      }
 
      // Tích lũy: nếu bị dùng 2 thẻ liên tiếp thì mất 2 lượt
      target.skip_next_turn = (target.skip_next_turn || 0) + 1;
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:           'skip_turn_enemy',
        user_id:        cur.user_id,
        name:           cur.name,
        target_user_id: target.user_id,
        target_name:    target.name,
        skip_count:     target.skip_next_turn
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  2. XÚC XẮC MA THUẬT — extra_roll
    //     Sau khi kết thúc lượt bình thường → được tung lại ngay lập tức
    // ═══════════════════════════════════════════════════════════════════════
    case 'extra_roll': {
      cur.extra_roll_queued = true;

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:    'extra_roll',
        source:  'tarot',
        user_id: cur.user_id,
        name:    cur.name
      });

      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  3. NHẬN TRỢ GIÚP — steal_cash_percent
    //     Chọn 1 đối thủ mục tiêu để lấy 20% vàng hiện có
    //     Nếu solo (chỉ có 1 đối thủ) thì lấy thẳng không cần chọn
    // ═══════════════════════════════════════════════════════════════════════
    case 'steal_cash_percent': {
      const percent  = Number(tarotDef.effect_params?.percent ?? tarotDef.effect_value ?? 20);
      const enemyIds = getEnemyIds();
      if (!enemyIds.length) return false;

      let chosenUid = null;
      if (enemyIds.length === 1) {
        chosenUid = enemyIds[0];
      } else if (payload.target_user_id != null && enemyIds.some(uid => Number(uid) === Number(payload.target_user_id))) {
        chosenUid = Number(payload.target_user_id);
      } else {
        chosenUid = enemyIds[0];
      }

      const target = gs.players.find(p => Number(p.user_id) === Number(chosenUid));
      if (!target || (target.cash || 0) <= 0) return false;

      const amount = Math.floor(target.cash * percent / 100);
      if (amount <= 0) return false;

      target.cash -= amount;
      cur.cash    += amount;
      const totalStolen = amount;
      const breakdown = [{ from_user_id: target.user_id, from_name: target.name, amount }];

      io.to(`game_${room_id}`).emit('game:steal_effect', {
        user_id:        cur.user_id,
        name:           cur.name,
        target_user_id: target.user_id,
        target_name:    target.name,
        total:          totalStolen,
        breakdown,
        percent
      });

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:           'steal_cash_percent_done',
        user_id:        cur.user_id,
        name:           cur.name,
        target_user_id: target.user_id,
        target_name:    target.name,
        total:          totalStolen,
        percent
      });

      emitGameStateSync(room_id);
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  4. NHANH CHÂN — move_forward_range
    //     Pending: kích hoạt sau khi di chuyển chính xong
    //     Ưu tiên ô an toàn (không phải nhà đối thủ) nếu có
    // ═══════════════════════════════════════════════════════════════════════
    case 'move_forward_range': {
      const min = Number(tarotDef.effect_params?.min ?? 1);
      const max = Number(tarotDef.effect_params?.max ?? 6);
 
      cur.pending_extra_move = {
        active:          true,
        min,
        max,
        avoidEnemyCells: true
      };
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:    'move_forward_range_pending',
        user_id: cur.user_id,
        name:    cur.name,
        min,
        max
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  5. TÀI PHIỆT — tax_multiplier
    //     Chọn ngẫu nhiên 1–2 tinh cầu của mình → buff hệ số thuế x1.2–x1.6
    //     Lưu vào cellState: { tax_multiplier, tax_multiplier_active }
    // ═══════════════════════════════════════════════════════════════════════
    case 'tax_multiplier': {
      const ownedCells = getOwnedCellEntries(cur.user_id);
      if (!ownedCells.length) return false;
 
      const countToBuff = Math.min(
        ownedCells.length,
        Number(tarotDef.effect_params?.count ?? 2)
      );
 
      // Xáo trộn và chọn
      const shuffled = [...ownedCells].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, countToBuff);
 
      const buffedCells = selected.map(c => {
        // Multiplier ngẫu nhiên trong khoảng [1.2, 1.6]
        const [mMin, mMax] = tarotDef.effect_params?.multiplier_range ?? [1.2, 1.6];
        const mult = +(mMin + Math.random() * (mMax - mMin)).toFixed(2);
 
        const cellState = gs.cellStates[c.cell_index];
        if (cellState) {
          cellState.tax_multiplier        = mult;
          cellState.tax_multiplier_active = true;
        }
 
        return { index: c.cell_index, multiplier: mult };
      });
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:        'tax_multiplier',
        user_id:     cur.user_id,
        name:        cur.name,
        cells:       buffedCells   // [{index, multiplier}, ...]
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  6. THẦN GIỮ CỦA — recover_house_money
    //     Pending: trong lượt này nếu trả thuê → được hoàn lại 100%
    //     Nếu không dẫm vào nhà đối thủ → hết hiệu lực sau lượt
    // ═══════════════════════════════════════════════════════════════════════
    case 'recover_house_money': {
      cur.rent_refund_pending = true;
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:    'recover_house_money',
        user_id: cur.user_id,
        name:    cur.name
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  7. GIẢI TỎA — destroy_enemy_house
    //     Xóa 1 tinh cầu / công trình đối thủ do client chỉ định
    //     Validation: ô phải tồn tại & không thuộc mình
    // ═══════════════════════════════════════════════════════════════════════
    case 'destroy_enemy_house': {
      const targetCellIndex = Number(payload.target_cell_index);
      if (isNaN(targetCellIndex)) return false;
 
      const targetCell = gs.cellStates[targetCellIndex];
      if (!targetCell) return false; // ô trống
      if (Number(targetCell.owner_user_id) === Number(cur.user_id)) return false; // không được phá của mình

      // Không được phá nhà đồng đội
      if (isSameTeam(gs, cur.user_id, targetCell.owner_user_id)) {
        socket.emit('game:tarot_denied', { message: 'Không thể phá tinh cầu của đồng đội!' });
        return false;
      }

      // Không thể phá ô đang được bảo vệ
      if ((targetCell.protected_turns || 0) > 0) {
        socket.emit('game:tarot_denied', { message: 'Tinh cầu này đang được bảo vệ!' });
        return false;
      }
 
      const previousOwner = targetCell.owner_user_id;
      delete gs.cellStates[targetCellIndex];
 
      io.to(`game_${room_id}`).emit('game:cell_destroyed', {
        cell_index:     targetCellIndex,
        had_planet:     true,
        destroyed_by:   cur.user_id,
        destroyer_name: cur.name,
        previous_owner: previousOwner
      });
 
      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:            'destroy_enemy_house',
        user_id:         cur.user_id,
        name:            cur.name,
        target_cell:     targetCellIndex,
        previous_owner:  previousOwner
      });
 
      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  8. HOÁN ĐỔI — swap_planet
    //     Hoán đổi quyền sở hữu 2 tinh cầu (1 của mình, 1 của đối thủ)
    //     Payload: { target_cell_index: enemyCell, my_cell_index: myCell }
    // ═══════════════════════════════════════════════════════════════════════
    case 'swap_planet': {
      const enemyCellIdx = Number(payload.target_cell_index);
      const myCellIdx    = Number(payload.my_cell_index);

      if (isNaN(enemyCellIdx) || isNaN(myCellIdx)) return false;

      const myCell    = gs.cellStates[myCellIdx];
      const enemyCell = gs.cellStates[enemyCellIdx];

      if (!myCell || !enemyCell) return false;
      if (Number(myCell.owner_user_id)    !== Number(cur.user_id)) return false;
      if (Number(enemyCell.owner_user_id) === Number(cur.user_id)) return false;

      // Không được hoán đổi với tinh cầu của đồng đội
      if (isSameTeam(gs, cur.user_id, enemyCell.owner_user_id)) {
        socket.emit('game:tarot_denied', { message: 'Không thể hoán đổi tinh cầu với đồng đội!' });
        return false;
      }

      // Không thể hoán đổi ô đang được bảo vệ
      if ((myCell.protected_turns || 0) > 0 || (enemyCell.protected_turns || 0) > 0) {
        socket.emit('game:tarot_denied', { message: 'Một trong hai tinh cầu đang được bảo vệ!' });
        return false;
      }

      console.log('[swap_planet] TRƯỚC:', {
        myCell:    { idx: myCellIdx,    owner: myCell.owner_user_id,    color: myCell.planet_color },
        enemyCell: { idx: enemyCellIdx, owner: enemyCell.owner_user_id, color: enemyCell.planet_color }
      });

      // Swap toàn bộ: owner + màu (tinh cầu đi theo người)
      const tmpOwner = myCell.owner_user_id;
      const tmpColor = myCell.planet_color;

      myCell.owner_user_id    = enemyCell.owner_user_id;
      myCell.planet_color     = enemyCell.planet_color;
      enemyCell.owner_user_id = tmpOwner;
      enemyCell.planet_color  = tmpColor;

      console.log('[swap_planet] SAU:', {
        myCell:    { idx: myCellIdx,    owner: myCell.owner_user_id,    color: myCell.planet_color },
        enemyCell: { idx: enemyCellIdx, owner: enemyCell.owner_user_id, color: enemyCell.planet_color }
      });

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:             'swap_planet',
        user_id:          cur.user_id,
        name:             cur.name,
        my_cell_index:    myCellIdx,
        enemy_cell_index: enemyCellIdx
      });

      return true;
    }
 
    // ═══════════════════════════════════════════════════════════════════════
    //  9. TÀI PHÚ — bonus_starting_cash_percent
    //     Kích hoạt để nhận ngay 30% lượng vàng khởi đầu (bet_ecoin * 20)
    //     từ hệ thống — mức cố định theo bàn, không trừ tiền đối thủ
    // ═══════════════════════════════════════════════════════════════════════
    case 'bonus_starting_cash_percent': {
      const percent      = Number(tarotDef.effect_params?.percent ?? tarotDef.effect_value ?? 30);
      const startingCash = (gs.bet_ecoin || 5000) * 20;
      const bonus        = Math.floor(startingCash * percent / 100);
      if (bonus <= 0) return false;

      cur.cash += bonus;

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:    'bonus_starting_cash_percent',
        user_id: cur.user_id,
        name:    cur.name,
        bonus,
        percent
      });

      emitGameStateSync(room_id);
      return true;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  10. BẢO VỆ — protect_planet_turns
    //      Bảo vệ 1 tinh cầu do người dùng chỉ định khỏi mọi tác động
    //      (phá nhà, hoán đổi, tăng thuế) trong N lượt tung xúc xắc
    // ═══════════════════════════════════════════════════════════════════════
    case 'protect_planet_turns': {
      const targetCellIndex = Number(payload.target_cell_index);
      if (isNaN(targetCellIndex)) return false;

      const targetCell = gs.cellStates[targetCellIndex];
      if (!targetCell) return false;
      // Chỉ được bảo vệ tinh cầu của mình
      if (Number(targetCell.owner_user_id) !== Number(cur.user_id)) return false;

      const turns = Number(tarotDef.effect_params?.turns ?? 3);
      targetCell.protected_turns = (targetCell.protected_turns || 0) + turns;
      targetCell.protected_by    = cur.user_id;

      io.to(`game_${room_id}`).emit('game:skill_event', {
        type:       'protect_planet_turns',
        user_id:    cur.user_id,
        name:       cur.name,
        cell_index: targetCellIndex,
        turns
      });

      return true;
    }

    default:
      console.warn(`[TarotEffect] Unknown effect_type: ${effectType}`);
      return false;
  }
}

function applyPendingSteal(gs, cur) {
  if (!cur.pending_steal?.active) return;
 
  const { targetUserIds, percent } = cur.pending_steal;
  let totalStolen = 0;
  const breakdown = [];
 
  targetUserIds.forEach(uid => {
    const target = gs.players.find(p => Number(p.user_id) === Number(uid));
    if (!target || target.cash <= 0) return;
 
    const stealAmount = Math.floor(target.cash * percent / 100);
    if (stealAmount <= 0) return;
 
    target.cash -= stealAmount;
    cur.cash    += stealAmount;
    totalStolen += stealAmount;
    breakdown.push({ from_user_id: uid, from_name: target.name, amount: stealAmount });
  });
 
  // Reset pending
  cur.pending_steal = null;
 
  if (totalStolen > 0) {
    io.to(`game_${gs.room_id}`).emit('game:steal_effect', {
      user_id:    cur.user_id,
      name:       cur.name,
      total:      totalStolen,
      breakdown,              // [{from_user_id, from_name, amount}]
      percent
    });
 
    // Đồng bộ cash mới cho tất cả
    emitCashSync(gs);
  }
}

// Hook xử lý extra move sau khi di chuyển chính
function applyPendingExtraMove(gs, cur, currentIndex, boardPath) {
  if (!cur.pending_extra_move?.active) return null;
  const { min, max, avoidEnemyCells } = cur.pending_extra_move;
  let steps = Math.floor(Math.random() * (max - min + 1)) + min;

  if (avoidEnemyCells) {
    // Ưu tiên đi đúng số bước random, nhưng nếu ô đích là nhà đối thủ
    // thì lùi dần về phía trước cho đến khi tìm được ô an toàn
    let bestSteps = steps;
    const targetIdx = (currentIndex + steps) % TOTAL_CELLS;
    const targetCell = gs.cellStates[targetIdx];
    const isEnemyCell = targetCell &&
      Number(targetCell.owner_user_id) !== Number(cur.user_id);

    if (isEnemyCell) {
      // Tìm ô an toàn gần nhất trong khoảng [min, steps]
      let found = false;
      for (let s = steps - 1; s >= min; s--) {
        const idx = (currentIndex + s) % TOTAL_CELLS;
        const cell = gs.cellStates[idx];
        if (!cell || Number(cell.owner_user_id) === Number(cur.user_id)) {
          bestSteps = s;
          found = true;
          break;
        }
      }
      // Nếu không tìm được ô an toàn nào trong khoảng, vẫn đi số bước gốc
      if (!found) bestSteps = steps;
    }
    steps = bestSteps;
  }

  cur.pending_extra_move = null;
  return steps;
}

/** Shuffle Fisher-Yates */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Xác định team_id dựa theo slot_index trong chế độ team_2v2.
 * slot 0,1 => team 0  |  slot 2,3 => team 1
 */
function resolveTeamId(match_mode, slot_index) {
  if (match_mode !== "team_2v2") return null;
  return slot_index <= 1 ? 0 : 1;
}

/** Kiểm tra hai user_id có cùng team không (chỉ có nghĩa trong team_2v2) */
function isSameTeam(gs, userIdA, userIdB) {
  if (!gs.match_mode || gs.match_mode !== "team_2v2") return false;
  const a = gs.players.find(p => Number(p.user_id) === Number(userIdA));
  const b = gs.players.find(p => Number(p.user_id) === Number(userIdB));
  if (!a || !b) return false;
  return a.team_id === b.team_id && a.team_id !== null;
}

/** Lấy danh sách user_id là đối thủ thật (khác team) của cur */
function getRealEnemyIds(gs, curUserId) {
  return gs.players
    .filter(p => Number(p.user_id) !== Number(curUserId) && !isSameTeam(gs, curUserId, p.user_id))
    .map(p => p.user_id);
}

/** Khởi tạo game state */
async function getCharacterSkillForPlayer(characterId, characterName) {
  try {
    if (characterId) {
      const [rows] = await db.query("SELECT * FROM character_skills WHERE character_id = ? LIMIT 1", [characterId]);
      if (rows[0]) return rows[0];
    }
    if (characterName) {
      const clean = String(characterName).replace(/ /g, "_");
      const [rows] = await db.query(
        "SELECT cs.* FROM character_skills cs JOIN characters c ON c.id = cs.character_id WHERE c.name = ? LIMIT 1",
        [clean]
      );
      if (rows[0]) return rows[0];
    }
  } catch (e) { console.warn("getCharacterSkillForPlayer error:", e.message); }
  return null;
}

function addCharEnergy(player, amount) {
  if (!player || !player.skill) return;
  const maxE = Number(player.skill.energy_cost || 100);
  player.energy = Math.min(maxE, (Number(player.energy) || 0) + Number(amount || 0));
}

const PASSIVE_COOLDOWN_TURNS = 3;

function canTriggerPassive(player, passiveType) {
  return (
    player?.skill?.passive_type === passiveType &&
    (Number(player.passive_active_turns) || 0) > 0
  );
}

function triggerPassiveCooldown(gs, room_id, player, turns = PASSIVE_COOLDOWN_TURNS, message = null) {
  if (!player) return;
  player.passive_active_turns = 0;
  player.passive_cooldown_left = turns;
  if (message) {
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_passive_triggered", {
      user_id: player.user_id,
      name: player.name,
      passive_name: player.skill?.passive_name || "Kỹ năng phụ",
      passive_cooldown_left: turns,
      message,
    });
  }
  emitCharSkillState(room_id);
}

function emitCharSkillState(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;
  io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_skill_state", {
    room_id,
    traps: gs.traps || {},
    players: gs.players.map(p => ({
      user_id: p.user_id,
      energy: p.energy || 0,
      max_energy: p.skill?.energy_cost || 100,
      used_skill_this_turn: !!p.used_skill_this_turn,
      passive_cooldown_left: Number(p.passive_cooldown_left || 0),
      passive_active_turns: Number(p.passive_active_turns || 0),
      skill: p.skill || null,
      dice_bias: p.dice_bias || null,
      rent_shield_turns: p.rent_shield_turns || 0,
      cursed_turns: p.cursed_turns || 0,
      soul_mark_turns: p.soul_mark_turns || 0,
    })),
  });
}

function checkZombieRevive(gs, room_id, player) {
  if (!player || player.revive_used) return;
  if (player.skill?.passive_type !== "revive_cash_percent") return;
  const startingCash = (gs.bet_ecoin || 5000) * 20;
  const threshold = Math.floor(startingCash * (player.skill.passive_value || 15) / 100);
  if ((player.cash || 0) < threshold && (player.cash || 0) >= 0) {
    player.revive_used = true;
    player.cash += threshold;
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_passive_triggered", {
      user_id: player.user_id,
      name: player.name,
      passive_name: player.skill.passive_name,
      message: `${player.name} kích hoạt ${player.skill.passive_name}: hồi +${threshold.toLocaleString()} tiền mặt!`,
    });
  }
}

async function initGameState(room_id, sockets, bet_ecoin = 5000, match_mode = "solo_4") {
  const shuffled  = shuffle([...sockets]);
  const colorPool = shuffle([...PLANET_COLORS]);

  const gamePlayers = await Promise.all(
    shuffled.map(async (s, i) => {
      const user = await userService.getUserById(s.user_id);

      const activeTarotIds = normalizeTarotIds(user?.active_tarot_ids);
      const tarotCards = await getTarotCardsByIds(activeTarotIds, s.user_id);
      const charSkill = await getCharacterSkillForPlayer(user?.active_character_id, s.character_name);

      // slot_index được gán khi join phòng; fallback theo thứ tự shuffle
      const slotIndex = typeof s.slot_index === "number" ? s.slot_index : i;
      const teamId    = resolveTeamId(match_mode, slotIndex);

      let activeAvatarId = 1;
      try {
        const [[uAv]] = await db.query("SELECT active_avatar_id FROM users WHERE id = ? LIMIT 1", [s.user_id]);
        activeAvatarId = Number(uAv?.active_avatar_id || 1);
      } catch (_) {}

      return {
        socket_id: s.id,
        user_id: s.user_id,
        name: s.player_name || "Player",
        active_avatar_id: activeAvatarId,
        turn_order: i + 1,
        planet_color: colorPool[i % colorPool.length],
        cash: bet_ecoin * 20,
        index: 0,
        laps: 0,
        slot_index: slotIndex,
        team_id: teamId,

        characterName: s.character_name || "Dark_Oracle",
        skin: s.skin_id || 1,

        active_tarot_ids: activeTarotIds,
        tarot_cards: tarotCards,
        tarot_runtime: buildTarotRuntime(activeTarotIds),
        used_tarot_this_turn: false,

        skill: charSkill,
        energy: 25,
        used_skill_this_turn: false,
        dice_bias: null,
        rent_shield_turns: 0,
        cursed_turns: 0,
        cursed_percent: 0,
        soul_marked_by: null,
        soul_mark_turns: 0,
        soul_mark_percent: 0,
        revive_used: false,
        passive_cooldown_left: 0,
        passive_active_turns: 0,
        is_connected: true,
        is_bot_controlled: false,
        disconnected_at: null,
      };
    })
  );

  gameStates[room_id] = {
    room_id,
    match_mode,
    players: gamePlayers,
    current_turn_index: 0,
    phase: "IDLE",
    turn_number: 1,
    bet_ecoin,
    build_cost: bet_ecoin * 5,
    cellStates: {},
    traps: {},
    map_config: assetUploadService.getActiveMapConfig(),
    _buildTimer: null,
    _botActionTimer: null,
    _botTakeoverTimers: {},
    _allBotsCleanupTimer: null,
    _pendingPrompt: null,
    _pendingMoveTarget: null,
  };

  return gameStates[room_id];
}

// ===== BOT AI TAKEOVER CONTROLLER =====
let _registerGameplayOnSocket = null;

const TURN_AFK_TIMEOUT_MS = 15000;

function clearTurnAfkTimer(gs) {
  if (gs?._turnAfkTimer) {
    clearTimeout(gs._turnAfkTimer);
    gs._turnAfkTimer = null;
  }
}

function startTurnAfkTimer(room_id, delayMs = TURN_AFK_TIMEOUT_MS) {
  const gs = gameStates[room_id];
  if (!gs) return;
  clearTurnAfkTimer(gs);
  if (gs.phase !== "IDLE") return;
  const cur = getCurrentTurnPlayer(room_id);
  if (!cur || cur.eliminated || cur.is_bot_controlled || cur.must_answer_next) return;

  const expectedTurn = gs.turn_number;
  const expectedUid = Number(cur.user_id);

  gs._turnAfkTimer = setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || liveGs !== gs) return;
    liveGs._turnAfkTimer = null;
    if (liveGs.phase !== "IDLE" || liveGs.turn_number !== expectedTurn) return;

    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== expectedUid || liveCur.eliminated || liveCur.is_bot_controlled) return;

    // Hết 15s không tung xúc xắc -> Bot AI tự động tiếp quản để trận đấu không bị kẹt
    liveCur.is_bot_controlled = true;
    liveCur.afk_takeover = true;
    logger.warn("AFK", `Turn timeout (${TURN_AFK_TIMEOUT_MS}ms) — Bot AI takeover`, {
      room: room_id,
      uid: liveCur.user_id,
      name: liveCur.name,
    });

    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bot_status", {
      room_id,
      user_id: liveCur.user_id,
      name: liveCur.name,
      is_bot: true,
      reason: "afk_timeout",
    });
    emitGameStateSync(room_id);
    scheduleBotTurn(room_id);
  }, delayMs);
}

function reclaimControlFromAfkBot(room_id, socket) {
  if (!socket || socket.is_bot) return false;
  const gs = gameStates[room_id];
  if (!gs) return false;
  const player = gs.players.find(p => Number(p.user_id) === Number(socket.user_id));
  if (!player || !player.is_bot_controlled) return false;

  player.is_bot_controlled = false;
  player.afk_takeover = false;
  player.is_connected = true;
  player.socket_id = socket.id;

  const cur = getCurrentTurnPlayer(room_id);
  if (cur && Number(cur.user_id) === Number(player.user_id)) {
    clearBotActionTimer(gs);
  }

  logger.ok("AFK", `Player reclaimed control from Bot AI`, {
    room: room_id,
    uid: player.user_id,
    name: player.name,
  });

  io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bot_status", {
    room_id,
    user_id: player.user_id,
    name: player.name,
    is_bot: false,
    reason: "player_reclaimed",
  });
  emitGameStateSync(room_id);
  return true;
}

function clearBotActionTimer(gs) {
  if (gs?._botActionTimer) {
    clearTimeout(gs._botActionTimer);
    gs._botActionTimer = null;
  }
}

function clearRoomBotTimers(gs) {
  if (!gs) return;
  clearTurnAfkTimer(gs);
  clearBotActionTimer(gs);
  if (gs._buildTimer) { clearTimeout(gs._buildTimer); gs._buildTimer = null; }
  if (gs._quizTimer) { clearTimeout(gs._quizTimer); gs._quizTimer = null; }
  if (gs._sellEndTimer) { clearTimeout(gs._sellEndTimer); gs._sellEndTimer = null; }
  if (gs._allBotsCleanupTimer) {
    clearTimeout(gs._allBotsCleanupTimer);
    gs._allBotsCleanupTimer = null;
  }
  if (gs._botTakeoverTimers) {
    Object.values(gs._botTakeoverTimers).forEach(t => clearTimeout(t));
    gs._botTakeoverTimers = {};
  }
}

function scheduleBotAction(room_id, delayMs, fn) {
  const gs = gameStates[room_id];
  if (!gs) return;
  clearBotActionTimer(gs);
  gs._botActionTimer = setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || liveGs !== gs) return;
    liveGs._botActionTimer = null;
    try {
      fn(liveGs);
    } catch (err) {
      console.error(`🤖 [BOT][room ${room_id}] action error:`, err);
    }
  }, delayMs);
}

function getOrCreateBotSocket(room_id, player) {
  const emitter = new EventEmitter();
  const botSocket = {
    id: player.socket_id || `bot_${room_id}_${player.user_id}`,
    user_id: player.user_id,
    game_room_id: room_id,
    current_room_id: room_id,
    is_bot: true,
    on(event, handler) {
      emitter.on(event, handler);
      return botSocket;
    },
    emit(event, payload) {
      const gs = gameStates[room_id];
      if (!gs || !player.is_bot_controlled) return;
      if (event === "game:build_prompt") {
        scheduleBotPropertyDecision(room_id, player, payload);
      } else if (event === "game:quiz_prompt") {
        scheduleBotQuizDecision(room_id, player);
      } else if (event === "game:error" || event === "game:char_skill_denied") {
        console.log(`🤖 [BOT][room ${room_id}] ${player.name} notice (${event}):`, payload?.message || "");
      }
    },
    _dispatch(event, payload) {
      const listeners = emitter.listeners(event);
      for (const fn of listeners) {
        Promise.resolve(fn(payload)).catch(err => {
          console.error(`🤖 [BOT][room ${room_id}] handler error (${event}):`, err);
        });
      }
    },
  };
  if (typeof _registerGameplayOnSocket === "function") {
    _registerGameplayOnSocket(botSocket);
  }
  return botSocket;
}

function scheduleBotTurn(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;
  const cur = getCurrentTurnPlayer(room_id);
  if (!cur || !cur.is_bot_controlled || gs.phase !== "IDLE") return;

  const delay = botAI.pickHumanDelay(1050, 1950);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || !liveCur.is_bot_controlled || liveGs.phase !== "IDLE") return;

    const decision = botAI.decidePreRollAction(liveGs, liveCur, { computeCellRent });
    const botSock = getOrCreateBotSocket(room_id, liveCur);

    if (decision.type === "use_char_passive") {
      console.log(`🤖 [BOT][room ${room_id}] ${liveCur.name} -> bật kỹ năng phụ`);
      botSock._dispatch("game:use_char_passive", { room_id });
      scheduleBotTurn(room_id);
      return;
    }

    if (decision.type === "use_char_skill") {
      console.log(`🤖 [BOT][room ${room_id}] ${liveCur.name} -> dùng kỹ năng chủ động`, decision.payload || {});
      botSock._dispatch("game:use_char_skill", { room_id, ...(decision.payload || {}) });
      scheduleBotTurn(room_id);
      return;
    }

    console.log(`🤖 [BOT][room ${room_id}] ${liveCur.name} -> tung xúc xắc`);
    botSock._dispatch("game:roll", { room_id });
  });
}

function scheduleBotWalkAndMoveDone(room_id, player, destIndex, steps = 4) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;
  gs._pendingMoveTarget = destIndex;

  // Phát sự kiện di chuyển để các client đang kết nối thấy nhân vật bot đi bộ mượt
  setTimeout(() => {
    const liveGs = gameStates[room_id];
    if (!liveGs || !player.is_bot_controlled) return;
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
      id: player.socket_id,
      user_id: player.user_id,
      index: destIndex,
      characterName: player.characterName || "Dark_Oracle",
      skin: player.skin || 1,
      steps,
    });
  }, 650);

  const walkMs = Math.min(5200, Math.max(1300, Number(steps || 4) * 320 + 950));
  scheduleBotAction(room_id, walkMs, (liveGs) => {
    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== Number(player.user_id) || !liveCur.is_bot_controlled) return;
    liveGs.phase = "MOVING";
    const botSock = getOrCreateBotSocket(room_id, liveCur);
    botSock._dispatch("game:move_done", { room_id, cell_index: destIndex });
  });
}

function scheduleBotPropertyDecision(room_id, player, promptData) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;

  const delay = botAI.pickHumanDelay(1200, 2400);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== Number(player.user_id) || !liveCur.is_bot_controlled) return;
    if (liveGs.phase !== "RESOLVING") return;

    const decision = botAI.decidePropertyAction(liveGs, liveCur, promptData, { computeCellRent });
    console.log(
      `🤖 [BOT][room ${room_id}] ${liveCur.name} -> ${promptData?.mode || "build"} ô #${promptData?.cell_index}: ` +
      `${decision.accept ? "ĐỒNG Ý" : "BỎ QUA"} (${decision.reason})`
    );
    const botSock = getOrCreateBotSocket(room_id, liveCur);
    botSock._dispatch("game:build_response", {
      room_id,
      cell_index: promptData.cell_index,
      accept: decision.accept,
    });
  });
}

function scheduleBotQuizDecision(room_id, player) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;

  const delay = botAI.pickHumanDelay(2200, 4200);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const liveCur = getCurrentTurnPlayer(room_id);
    if (!liveCur || Number(liveCur.user_id) !== Number(player.user_id) || !liveCur.is_bot_controlled) return;
    if (liveGs.phase !== "QUIZ" || !liveGs.currentQuiz) return;

    const answer = botAI.decideQuizAnswer(liveGs.currentQuiz.question);
    console.log(`🤖 [BOT][room ${room_id}] ${liveCur.name} -> trả lời Quiz: ${answer}`);
    const botSock = getOrCreateBotSocket(room_id, liveCur);
    botSock._dispatch("game:quiz_answer", { room_id, answer });
  });
}

function scheduleBotDebtDecision(room_id, player, debtData) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;

  const delay = botAI.pickHumanDelay(1800, 3200);
  scheduleBotAction(room_id, delay, (liveGs) => {
    const livePlayer = liveGs.players.find(p => Number(p.user_id) === Number(player.user_id));
    if (!livePlayer || !livePlayer.is_bot_controlled) return;

    const decision = botAI.decideDebtResolution(liveGs, livePlayer, debtData.required_rent);
    const botSock = getOrCreateBotSocket(room_id, livePlayer);

    if (decision.action === "sell" && decision.cells_to_sell.length > 0) {
      console.log(
        `🤖 [BOT][room ${room_id}] ${livePlayer.name} -> bán ${decision.cells_to_sell.length} ô ` +
        `(+${decision.total_sell_price}) để trả thuê ${debtData.required_rent}`
      );
      botSock._dispatch("game:sell_and_pay_rent", {
        room_id,
        seller_user_id: livePlayer.user_id,
        buyer_user_id: debtData.owner_user_id,
        cells_to_sell: decision.cells_to_sell,
        total_sell_price: decision.total_sell_price,
        required_rent: debtData.required_rent,
        cash_before: livePlayer.cash || 0,
      });
    } else {
      console.log(`🤖 [BOT][room ${room_id}] ${livePlayer.name} -> không đủ tài sản, phá sản!`);
      botSock._dispatch("game:bankruptcy", {
        room_id,
        user_id: livePlayer.user_id,
      });
    }
  });
}

function resumeBotIfCurrentTurn(room_id, player) {
  const gs = gameStates[room_id];
  if (!gs || !player?.is_bot_controlled) return;
  const cur = getCurrentTurnPlayer(room_id);
  if (!cur || Number(cur.user_id) !== Number(player.user_id)) return;

  if (gs.phase === "IDLE") {
    scheduleBotTurn(room_id);
  } else if (gs.phase === "ROLLING" || gs.phase === "MOVING") {
    const target = gs._pendingMoveTarget ?? player.index ?? 0;
    scheduleBotWalkAndMoveDone(room_id, player, target, 2);
  } else if (gs.phase === "RESOLVING" && gs._pendingPrompt && Number(gs._pendingPrompt.user_id) === Number(player.user_id)) {
    if (gs._pendingPrompt.type === "build") {
      scheduleBotPropertyDecision(room_id, player, gs._pendingPrompt.data);
    } else if (gs._pendingPrompt.type === "debt") {
      scheduleBotDebtDecision(room_id, player, gs._pendingPrompt.data);
    }
  } else if (gs.phase === "QUIZ" && gs.currentQuiz && Number(gs.currentQuiz.user_id) === Number(player.user_id)) {
    scheduleBotQuizDecision(room_id, player);
  }
}

function handlePlayerDisconnectInActiveGame(socket) {
  const uid = Number(socket.user_id);
  for (const [roomIdKey, gs] of Object.entries(gameStates)) {
    if (!gs || !Array.isArray(gs.players)) continue;
    const room_id = Number(roomIdKey);
    const p = gs.players.find(
      pl => pl.socket_id === socket.id || (uid && Number(pl.user_id) === uid)
    );
    if (!p) continue;
    // Nếu user vẫn còn tab/socket khác đang online thì bỏ qua
    if (onlineUserSockets.has(uid) && onlineUserSockets.get(uid).size > 0) continue;

    p.is_connected = false;
    p.disconnected_at = Date.now();
    const graceSec = Math.round(botAI.BOT_TAKEOVER_DELAY_MS / 1000);

    console.log(`⚠️ [BOT][room ${room_id}] ${p.name} mất kết nối — Bot AI sẽ tiếp quản sau ${graceSec}s`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_disconnected", {
      room_id,
      user_id: p.user_id,
      name: p.name,
      grace_seconds: graceSec,
    });

    gs._botTakeoverTimers = gs._botTakeoverTimers || {};
    if (gs._botTakeoverTimers[p.user_id]) {
      clearTimeout(gs._botTakeoverTimers[p.user_id]);
    }
    gs._botTakeoverTimers[p.user_id] = setTimeout(() => {
      const liveGs = gameStates[room_id];
      if (!liveGs) return;
      const liveP = liveGs.players.find(pl => Number(pl.user_id) === Number(p.user_id));
      if (!liveP || liveP.is_connected) return;

      delete liveGs._botTakeoverTimers[p.user_id];
      liveP.is_bot_controlled = true;
      console.log(`🤖 [BOT][room ${room_id}] Bot AI ĐÃ TIẾP QUẢN ${liveP.name}`);

      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bot_status", {
        room_id,
        user_id: liveP.user_id,
        name: liveP.name,
        is_bot: true,
      });
      emitGameStateSync(room_id);
      resumeBotIfCurrentTurn(room_id, liveP);

      // Bảo vệ: nếu TẤT CẢ người chơi đều mất kết nối thì dọn phòng sau ALL_BOTS_CLEANUP_MS
      const allOffline = liveGs.players.every(pl => pl.is_connected === false);
      if (allOffline && !liveGs._allBotsCleanupTimer) {
        liveGs._allBotsCleanupTimer = setTimeout(async () => {
          const checkGs = gameStates[room_id];
          if (!checkGs) return;
          if (checkGs.players.every(pl => pl.is_connected === false)) {
            console.log(`🧹 [BOT][room ${room_id}] Toàn bộ người chơi đều rời trận — đóng gameState`);
            clearRoomBotTimers(checkGs);
            try { await roomRepo.updateRoomStatus(room_id, "finished"); } catch (_) {}
            delete gameStates[room_id];
          }
        }, botAI.ALL_BOTS_CLEANUP_MS);
      }
    }, botAI.BOT_TAKEOVER_DELAY_MS);
  }
}

function handlePlayerReconnectInActiveGame(room_id, player, newSocketId) {
  const gs = gameStates[room_id];
  if (!gs || !player) return;

  if (gs._botTakeoverTimers?.[player.user_id]) {
    clearTimeout(gs._botTakeoverTimers[player.user_id]);
    delete gs._botTakeoverTimers[player.user_id];
  }
  if (gs._allBotsCleanupTimer) {
    clearTimeout(gs._allBotsCleanupTimer);
    gs._allBotsCleanupTimer = null;
  }

  const wasBot = !!player.is_bot_controlled;
  player.socket_id = newSocketId;
  player.is_connected = true;
  player.disconnected_at = null;
  player.is_bot_controlled = false;

  if (wasBot) {
    const cur = getCurrentTurnPlayer(room_id);
    if (cur && Number(cur.user_id) === Number(player.user_id)) {
      clearBotActionTimer(gs);
    }
    console.log(`✅ [BOT][room ${room_id}] ${player.name} đã kết nối lại — trả quyền điều khiển về người thật`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bot_status", {
      room_id,
      user_id: player.user_id,
      name: player.name,
      is_bot: false,
    });
  }
}

function getCurrentTurnPlayer(room_id) {
  const gs = gameStates[room_id];
  return gs ? gs.players[gs.current_turn_index] : null;
}

function resetTurnTarotFlags(player) {
  player.used_tarot_this_turn = false;
  player.used_skill_this_turn = false;
  player.touch_tax_used = false;
  if ((player.rent_shield_turns || 0) > 0) player.rent_shield_turns -= 1;
  if ((player.cursed_turns || 0) > 0) player.cursed_turns -= 1;
  if ((player.soul_mark_turns || 0) > 0) {
    player.soul_mark_turns -= 1;
    if (player.soul_mark_turns <= 0) player.soul_marked_by = null;
  }
  Object.values(player.tarot_runtime || {}).forEach(rt => {
    rt.used_this_turn = false;
    // Cooldown KHÔNG giảm theo lượt — chỉ giảm khi tung xúc xắc (xem game:roll)
  });
}

// Tick protected_turns cho tất cả cellStates mỗi lượt
function tickProtectedCells(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;
  const expired = [];
  Object.entries(gs.cellStates).forEach(([idx, cell]) => {
    if ((cell.weaken_turns || 0) > 0) {
      cell.weaken_turns -= 1;
      if (cell.weaken_turns <= 0) {
        delete cell.weaken_turns;
        delete cell.weaken_percent;
      }
    }
    if ((cell.protected_turns || 0) > 0) {
      cell.protected_turns -= 1;
      if (cell.protected_turns <= 0) {
        delete cell.protected_turns;
        delete cell.protected_by;
        expired.push(Number(idx));
      }
    }
  });
  if (gs.traps) {
    Object.keys(gs.traps).forEach(idx => {
      gs.traps[idx].turns_left -= 1;
      if (gs.traps[idx].turns_left <= 0) delete gs.traps[idx];
    });
  }
  if (expired.length > 0) {
    io.to(`game_${room_id}`).emit('game:skill_event', {
      type: 'protect_expired', cell_indexes: expired
    });
  }
}

// ── TAX BOOST — tăng thuế ngẫu nhiên sau mỗi vòng ──────────────
const TAX_BOOST_DURATION = 5; // số lượt tung xúc sắc tồn tại

// Giảm đếm ngược boost mỗi lượt, reset ô hết hạn và trigger boost mới nếu cần
function tickTaxBoost(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;

  const expiredCells = [];
  Object.entries(gs.cellStates).forEach(([idx, cell]) => {
    if (cell._boost_turns_left > 0) {
      cell._boost_turns_left -= 1;
      if (cell._boost_turns_left <= 0) {
        cell.rent_multiplier = 1;
        delete cell._boost_turns_left;
        expiredCells.push(Number(idx));
      }
    }
  });

  if (expiredCells.length > 0) {
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:tax_reset", {
      cell_indexes: expiredCells
    });
    // Trigger boost mới ngay sau khi reset
    setTimeout(() => triggerTaxBoost(room_id), 400);
  }
}

function triggerTaxBoost(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;

  // Chỉ random ô chưa đang boost
  const ownedCells = Object.entries(gs.cellStates)
    .filter(([, c]) => !c._boost_turns_left || c._boost_turns_left <= 0);
  if (ownedCells.length === 0) return;

  // Ưu tiên ô cùng chủ gần nhau (±3)
  const ownerGroups = {};
  ownedCells.forEach(([idx, cell]) => {
    const uid = cell.owner_user_id;
    if (!ownerGroups[uid]) ownerGroups[uid] = [];
    ownerGroups[uid].push(Number(idx));
  });

  const candidates = [];
  Object.values(ownerGroups).forEach(indexes => {
    indexes.forEach(idx => {
      const hasNeighbor = indexes.some(o => o !== idx && Math.abs(o - idx) <= 3);
      candidates.push({ idx, priority: hasNeighbor ? 2 : 1 });
    });
  });
  candidates.sort((a, b) => b.priority - a.priority || Math.random() - 0.5);

  const boostCount = Math.min(candidates.length, Math.floor(Math.random() * 2) + 1); // 1-2 ô
  const multipliers = [1.2, 1.3, 1.4, 1.5, 1.6, 1.8];
  const boostDetails = candidates.slice(0, boostCount).map(({ idx }) => {
    const mult = multipliers[Math.floor(Math.random() * multipliers.length)];
    const cell = gs.cellStates[idx];
    cell.rent_multiplier = mult;
    cell._boost_turns_left = TAX_BOOST_DURATION;
    return { cell_index: idx, multiplier: mult };
  });

  if (boostDetails.length > 0) {
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:tax_boost", {
      boosts: boostDetails
    });
  }
}

// ── Xử lý kết thúc game + payout ecoin ──────────────────────────
async function handleGameOver(room_id, gs, allPlayerIds) {
  const isTeam = gs.match_mode === "team_2v2";
  
  // Lấy team thắng cuối (team còn lại)
  const remainingPlayers = gs.players || [];
  if (remainingPlayers.length === 0) {
    // Không có người thắng (tất cả đều thua) — đánh dấu phòng finished rồi xóa state
    clearRoomBotTimers(gs);
    try { await roomRepo.updateRoomStatus(room_id, "finished"); } catch(e) {}
    delete gameStates[room_id];
    return;
  }

  const bet = Number(gs.bet_ecoin) || 0;
  let winnerIds = [];
  let winnerNames = [];
  let loserIds = [];

  if (isTeam) {
    // Team mode: Lấy cả team thắng
    const winningTeamId = remainingPlayers[0].team_id;
    winnerIds = remainingPlayers
      .filter(p => p.team_id === winningTeamId)
      .map(p => Number(p.user_id));
    winnerNames = remainingPlayers
      .filter(p => p.team_id === winningTeamId)
      .map(p => p.name);
    loserIds = allPlayerIds.filter(id => !winnerIds.includes(Number(id)));
  } else {
    // Solo mode: Chỉ 1 người thắng
    winnerIds = [Number(remainingPlayers[0].user_id)];
    winnerNames = [remainingPlayers[0].name];
    loserIds = allPlayerIds.filter(id => Number(id) !== winnerIds[0]);
  }

  const totalWinAmount = bet * loserIds.length;
  const amountPerWinner = isTeam ? Math.floor(totalWinAmount / winnerIds.length) : totalWinAmount;

  // Lấy VIP tier của toàn bộ người chơi trong trận để tính ưu ái thưởng Ecoin & EXP
  const vipTierMap = new Map();
  try {
    const uidList = [...new Set([...winnerIds, ...loserIds].map(Number))].filter((id) => id > 0);
    if (uidList.length > 0) {
      const [vRows] = await db.query(
        `SELECT id, vip_tier, COALESCE(total_topup_vnd, 0) AS total_topup_vnd FROM users WHERE id IN (${uidList.map(() => "?").join(",")})`,
        uidList
      );
      for (const r of vRows || []) {
        vipTierMap.set(Number(r.id), r.vip_tier || getVipTierByTopup(r.total_topup_vnd) || null);
      }
    }
  } catch {}

  const ecoinDeltaByUser = new Map();
  const expGainByUser = new Map();

  // ── 1. Cập nhật ecoin trong DB (áp dụng +% thưởng thắng trận theo cấp VIP) ──
  try {
    for (const winnerId of winnerIds) {
      const perks = getVipPerks(vipTierMap.get(Number(winnerId)));
      const finalWin = amountPerWinner > 0
        ? Math.round(amountPerWinner * (1 + (perks.ecoin_win_bonus_pct || 0) / 100))
        : 0;
      ecoinDeltaByUser.set(Number(winnerId), finalWin);
      if (finalWin > 0) {
        await db.query("UPDATE users SET ecoin = ecoin + ? WHERE id = ?", [finalWin, winnerId]);
      }
    }

    // Trừ tiền thua
    for (const loserId of loserIds) {
      ecoinDeltaByUser.set(Number(loserId), -bet);
      if (bet > 0) {
        await db.query(
          "UPDATE users SET ecoin = GREATEST(0, ecoin - ?) WHERE id = ?",
          [bet, loserId]
        );
      }
    }

    console.log(`🏆 Game over room ${room_id}:`);
    console.log(`   ${isTeam ? 'Team' : 'Winner'}: ${winnerNames.join(', ')} (+${amountPerWinner} base each)`);
    console.log(`   Losers: [${loserIds}] (-${bet} each)`);
  } catch (err) {
    console.error("handleGameOver DB (ecoin) error:", err);
  }

  // ── 1b. Cập nhật total_games / total_wins / exp (cả Thắng & Thua + thưởng % EXP theo VIP) ──
  const baseWinExp  = Math.min(60, 35 + Math.floor(bet / 25000) * 5);
  const baseLoseExp = Math.min(18, 10 + Math.floor(bet / 50000) * 2);
  try {
    for (const winnerId of winnerIds) {
      const perks = getVipPerks(vipTierMap.get(Number(winnerId)));
      const finalExp = Math.round(baseWinExp * (1 + (perks.exp_bonus_pct || 0) / 100));
      expGainByUser.set(Number(winnerId), finalExp);
      await db.query(
        "UPDATE users SET total_games = total_games + 1, total_wins = total_wins + 1, exp = COALESCE(exp, 0) + ? WHERE id = ?",
        [finalExp, winnerId]
      );
    }
    for (const loserId of loserIds) {
      const perks = getVipPerks(vipTierMap.get(Number(loserId)));
      const finalExp = Math.round(baseLoseExp * (1 + (perks.exp_bonus_pct || 0) / 100));
      expGainByUser.set(Number(loserId), finalExp);
      await db.query(
        "UPDATE users SET total_games = total_games + 1, exp = COALESCE(exp, 0) + ? WHERE id = ?",
        [finalExp, loserId]
      );
    }
  } catch (err) {
    if (!err.message?.includes("Unknown column")) {
      console.error("handleGameOver DB (total_games/exp) error:", err);
    } else {
      for (const winnerId of winnerIds) {
        await db.query("UPDATE users SET total_games = total_games + 1, total_wins = total_wins + 1 WHERE id = ?", [winnerId]).catch(() => {});
      }
      for (const loserId of loserIds) {
        await db.query("UPDATE users SET total_games = total_games + 1 WHERE id = ?", [loserId]).catch(() => {});
      }
    }
  }

  // ── 2. Lưu kết quả ván đấu vào game_results ──────────────────────
  try {
    await db.query(
      `INSERT INTO game_results
         (room_id, match_mode, bet_ecoin, winner_id, winner_name, win_amount, all_player_ids, winner_team_ids)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(room_id),
        gs.match_mode || "solo_4",
        bet,
        Number(winnerIds[0]), // Primary winner (for backward compat)
        winnerNames.join(" & "), // "Player1 & Player2" cho team
        totalWinAmount,
        JSON.stringify(allPlayerIds.map(Number)),
        isTeam ? JSON.stringify(winnerIds) : null, // Array winner IDs cho team
      ]
    );
    console.log(`📝 Saved game_results for room ${room_id}`);
  } catch (err) {
    console.error("handleGameOver DB (game_results) error:", err);
  }

  // ── 3. Đánh dấu phòng là 'finished' ─────────────────────────────
  try {
    await roomRepo.updateRoomStatus(room_id, "finished");
  } catch (err) {
    console.error("handleGameOver updateRoomStatus error:", err);
  }

  // ── 4. Broadcast kết quả + ecoin mới cho từng người + tạo phiên chọn 3 rương quà ──
  const ecoinsAfter = {};
  try {
    const allIds = [...new Set([...winnerIds, ...loserIds])];
    for (const pid of allIds) {
      const [[row]] = await db.query("SELECT ecoin FROM users WHERE id = ?", [Number(pid)]);
      if (row) ecoinsAfter[pid] = Number(row.ecoin);
    }
  } catch(e) {}

  // Tạo phiên chọn rương sau trận (chống nhận trùng, tự dọn sau 10 phút)
  const chestSessionId = `chest_${room_id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const allParticipantIds = [...new Set([...winnerIds.map(Number), ...loserIds.map(Number)])];
  const playersSummary = (gs.players || []).map((pl) => {
    const uid = Number(pl.user_id);
    const isWin = winnerIds.map(Number).includes(uid);
    const vTier = vipTierMap.get(uid) || null;
    const vPerks = getVipPerks(vTier);
    const expGain = expGainByUser.has(uid) ? expGainByUser.get(uid) : (isWin ? baseWinExp : baseLoseExp);
    const ecoinDelta = ecoinDeltaByUser.has(uid) ? ecoinDeltaByUser.get(uid) : (isWin ? amountPerWinner : -bet);
    return {
      user_id: uid,
      name: pl.name || `Player ${uid}`,
      active_avatar_id: Number(pl.active_avatar_id || 1),
      vip_tier: vTier,
      chest_picks: vPerks.chest_picks || 1,
      is_winner: isWin,
      ecoin_delta: ecoinDelta,
      stars: isWin ? Math.max(20, Math.round(bet / 250)) : Math.max(5, Math.round(bet / 500)),
      exp_gained: expGain,
      cups: expGain,
    };
  });

  if (!global._matchChestSessions) global._matchChestSessions = new Map();
  global._matchChestSessions.set(chestSessionId, {
    room_id,
    bet,
    winnerIds: winnerIds.map(Number),
    participantIds: allParticipantIds,
    vipTiersByUser: Object.fromEntries(vipTierMap),
    userStates: new Map(),
    createdAt: Date.now(),
  });
  // Dọn các phiên cũ quá 15 phút
  const nowTs = Date.now();
  for (const [k, v] of global._matchChestSessions.entries()) {
    if (nowTs - v.createdAt > 15 * 60 * 1000) global._matchChestSessions.delete(k);
  }

  io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:game_over", {
    is_team:          isTeam,
    winner_ids:       winnerIds,        // Array: [id1, id2] cho team, [id] cho solo
    winner_names:     winnerNames,      // Array: ["Player1", "Player2"]
    winner_user_id:   winnerIds[0],     // Backward compat
    winner_name:      winnerNames[0],   // Backward compat
    win_amount:       amountPerWinner,  // Amount mỗi người nhận
    total_win:        totalWinAmount,   // Tổng tiền thắng
    bet_ecoin:        bet,
    ecoins_after:     ecoinsAfter,
    players_summary:  playersSummary,
    chest_session_id: chestSessionId,
  });

  // ── 5. Xóa game state khỏi bộ nhớ ───────────────────────────────
  clearRoomBotTimers(gs);
  delete gameStates[room_id];
}

function endTurn(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;
  if (gs._buildTimer) {
    clearTimeout(gs._buildTimer);
    gs._buildTimer = null;
  }
  clearTurnAfkTimer(gs);
  clearBotActionTimer(gs);
  gs._pendingPrompt = null;
  gs._pendingMoveTarget = null;

  // Xúc Xắc Ma Thuật hoặc tung đôi 1 / đôi 6: giữ lại lượt hiện tại
  const curPlayer = getCurrentTurnPlayer(room_id);
  if (curPlayer && !curPlayer.eliminated && curPlayer.extra_roll_queued) {
    curPlayer.extra_roll_queued = false;
    gs.phase = "IDLE";
    gs._monsterAttackLock = false;
    const now = Date.now();
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:turn_changed", {
      current_turn: curPlayer.socket_id,
      socket_id: curPlayer.socket_id,
      current_turn_user_id: curPlayer.user_id,
      user_id: curPlayer.user_id,
      name: curPlayer.name,
      turn_order: curPlayer.turn_order,
      planet_color: curPlayer.planet_color,
      turn_number: gs.turn_number,
      must_answer: false,
      server_now_ms: now,
      turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
      is_extra_turn: true
    });
    emitTarotState(room_id);
    if (curPlayer.is_bot_controlled) {
      scheduleBotTurn(room_id);
    } else {
      startTurnAfkTimer(room_id, TURN_AFK_TIMEOUT_MS);
    }
    return;
  }

  gs.phase = "IDLE";
  gs._monsterAttackLock = false;

  let next = null;
  let safe = 0;

  while (safe < gs.players.length + 2) {
    gs.current_turn_index = (gs.current_turn_index + 1) % gs.players.length;
    gs.turn_number += 1;

    next = getCurrentTurnPlayer(room_id);
    if (!next) return;

    resetTurnTarotFlags(next);
    if ((next.passive_active_turns || 0) > 0) {
      next.passive_active_turns -= 1;
      if (next.passive_active_turns <= 0) {
        next.passive_active_turns = 0;
        next.passive_cooldown_left = PASSIVE_COOLDOWN_TURNS;
      }
    } else if ((next.passive_cooldown_left || 0) > 0) {
      next.passive_cooldown_left -= 1;
    }
    emitCharSkillState(room_id);
    tickProtectedCells(room_id);

    if ((next.skip_next_turn || 0) > 0) {
      next.skip_next_turn -= 1;

      io.to(`game_${room_id}`).emit("game:skill_event", {
        type: "skip_turn_applied",
        user_id: next.user_id,
        name: next.name
      });

      emitTarotState(room_id, next.user_id);
      safe++;
      continue;
    }

    break;
  }

  if (!next) return;

  const now = Date.now();
  io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:turn_changed", {
    current_turn: next.socket_id,
    socket_id: next.socket_id,
    current_turn_user_id: next.user_id,
    user_id: next.user_id,
    name: next.name,
    turn_order: next.turn_order,
    planet_color: next.planet_color,
    turn_number: gs.turn_number,
    must_answer: !!next.must_answer_next,
    server_now_ms: now,
    turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
  });

  // Tick boost mỗi lượt (giảm đếm ngược, reset hết hạn, trigger mới nếu cần)
  tickTaxBoost(room_id);

  // Trigger boost lần đầu sau lượt thứ players*2 (đủ thời gian có tinh cầu)
  const firstBoostTurn = gs.players.length * 2;
  if (gs.turn_number === firstBoostTurn) {
    setTimeout(() => triggerTaxBoost(room_id), 600);
  }

  // Nếu người chơi phải trả lời câu hỏi từ lượt trước, gửi quiz ngay
  if (next.must_answer_next) {
    next.must_answer_next = false; // reset trước để không lặp
    gs.phase = "QUIZ";

    const nextSocket = next.is_bot_controlled
      ? getOrCreateBotSocket(room_id, next)
      : io.sockets.sockets.get(next.socket_id);
    if (!nextSocket) {
      gs.phase = "IDLE";
  gs._monsterAttackLock = false;
      setTimeout(() => endTurn(room_id), 500);
    } else {
      questionsService.getRandomQuestion()
        .then((result) => {
          if (!result.success || !result.question) {
            gs.phase = "IDLE";
  gs._monsterAttackLock = false;
            setTimeout(() => endTurn(room_id), 500);
            return;
          }
          const question = result.question;
          const safeQuestion = {
            id: question.id,
            question: question.question,
            A: question.A, B: question.B, C: question.C, D: question.D
          };
          gs.currentQuiz = {
            user_id: next.user_id,
            question: { ...safeQuestion, correct: question.correct }
          };
          nextSocket.emit("game:quiz_prompt", {
            cell_index: 18,
            question: safeQuestion
          });
          if (gs._quizTimer) clearTimeout(gs._quizTimer);
          gs._quizTimer = setTimeout(() => {
            if (gs.phase !== "QUIZ") return;
            next.wrong_quiz_count = (next.wrong_quiz_count || 0) + 1;
            const lockedOut = next.wrong_quiz_count >= 2;
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:quiz_result", {
              user_id: next.user_id,
              correct: false,
              answer: null,
              timed_out: true,
              locked_out: lockedOut
            });
            if (lockedOut) {
              next.index = 0;
              next.wrong_quiz_count = 0;
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_teleported", {
                user_id: next.user_id, name: next.name, dest_index: 0, reason: "Hết giờ 2 lần liên tiếp"
              });
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
                id: next.socket_id, index: 0, user_id: next.user_id, characterName: next.name, skin: next.skin || 1
              });
            } else {
              next.must_answer_next = true;
            }
            gs.currentQuiz = null;
            gs._quizTimer = null;
            gs.phase = "IDLE";
  gs._monsterAttackLock = false;
            setTimeout(() => endTurn(room_id), 800);
          }, 15000);
        })
        .catch(() => {
          gs.phase = "IDLE";
  gs._monsterAttackLock = false;
          setTimeout(() => endTurn(room_id), 500);
        });
    }
  }

  emitTarotState(room_id);
  emitCharSkillState(room_id);

  // Nếu lượt kế thuộc người chơi đang do Bot AI tiếp quản → tự động đi; ngược lại bật bộ đếm AFK 15s
  if (next.is_bot_controlled && gs.phase === "IDLE") {
    scheduleBotTurn(room_id);
  } else if (!next.is_bot_controlled && gs.phase === "IDLE") {
    startTurnAfkTimer(room_id, TURN_AFK_TIMEOUT_MS);
  }
}

// ===== HELPERS =====
function findFreeSlot(existingSockets) {
  const used = existingSockets.map(s => s.slot_index).filter(v => typeof v === "number");
  let slot = 0;
  while (used.includes(slot)) slot++;
  return slot;
}

function buildPlayerList(sockets, host_user_id) {
  return sockets.map(s => ({
    socket_id: s.id, user_id: s.user_id,
    name: s.player_name || "Player", character_name: s.character_name || "Unknown",
    skin_id: s.skin_id || 1, is_host: s.user_id === host_user_id,
    is_ready: s.is_ready || false,
    slot_index: typeof s.slot_index === "number" ? s.slot_index : 0,
    active_bg_id: s.active_bg_id || null,
    active_bg_path: s.active_bg_path || null,
    elo: Number(s.player_elo || 1000),
    exp: Number(s.player_exp || 0),
    vip_tier: s.player_vip_tier || null,
  }));
}

function getMinPlayers(match_mode) {
  return match_mode === "team_2v2" ? 4 : 2;
}

async function checkAllReady(room_id) {
  try {
    const room = await roomRepo.getRoomById(room_id);
    if (!room) return;
    const sockets  = await io.in(`room_${room_id}`).fetchSockets();
    const minP     = getMinPlayers(room.match_mode);
    const nonHost  = sockets.filter(s => s.user_id !== room.host_user_id);
    const hostSock = sockets.find(s => s.user_id === room.host_user_id);
    if (!hostSock) return;
    const totalPlayers  = sockets.length;
    const hasMinPlayers = totalPlayers >= minP;
    const allReady      = nonHost.length > 0 && nonHost.every(s => s.is_ready === true);
    io.to(hostSock.id).emit("room:all_ready_status", {
      all_ready: hasMinPlayers && allReady,
      ready_count: nonHost.filter(s => s.is_ready).length,
      total: nonHost.length, total_players: totalPlayers,
      min_players: minP, has_min: hasMinPlayers,
    });
  } catch (err) { console.error("checkAllReady error:", err); }
}

async function handleLeaveRoom(socket) {
  const room_id = socket.current_room_id;
  if (!room_id) return;
  socket.leave(`room_${room_id}`);
  socket.current_room_id = null;
  try {
    const room = await roomRepo.getRoomById(room_id);
    if (!room) return;
    if (room.room_status === "playing") return;
    if (room.host_user_id === socket.user_id) {
      await roomRepo.deleteRoom(room_id);
      io.to(`room_${room_id}`).emit("room:closed", { message: "Chủ phòng đã rời, phòng bị đóng" });
      const rem = await io.in(`room_${room_id}`).fetchSockets();
      rem.forEach(s => { s.leave(`room_${room_id}`); s.current_room_id = null; });
    } else {
      const rem = await io.in(`room_${room_id}`).fetchSockets();
      await roomRepo.updateCurrentPlayers(room_id, Math.max(rem.length, 0));
      io.to(`room_${room_id}`).emit("room:player_left", {
        socket_id: socket.id, user_id: socket.user_id, slot_index: socket.slot_index,
      });
      await checkAllReady(room_id);
    }
  } catch (err) { console.error("handleLeaveRoom error:", err); }
}

function emitGameStateSync(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;

  const payload = {
    room_id,
    server_now_ms: Date.now(),
    phase: gs.phase,
    current_turn_user_id: gs.players?.[gs.current_turn_index]?.user_id ?? null,
    players: (gs.players || []).map(p => ({
      user_id: p.user_id,
      socket_id: p.socket_id,
      name: p.name,
      index: p.index || 0,
      cash: p.cash || 0,
      planet_color: p.planet_color,
      team_id: p.team_id ?? null,
      slot_index: p.slot_index ?? null,
      active_tarot_ids: p.active_tarot_ids || [],
      used_tarot_this_turn: !!p.used_tarot_this_turn,
      has_extra_roll: !!p.has_extra_roll,
      skip_next_turn: Number(p.skip_next_turn || 0),
      tax_multiplier_active: !!p.tax_multiplier_active,
      tax_multiplier_value: Number(p.tax_multiplier_value || 0),
      tax_multiplier_charges: Number(p.tax_multiplier_charges || 0),
      recover_house_money_charges: Number(p.recover_house_money_charges || 0),
      is_connected: p.is_connected !== false,
      is_bot_controlled: !!p.is_bot_controlled
    })),
    cellStates: gs.cellStates || {}
  };

  console.log('[emitGameStateSync] cellStates gửi đi:', JSON.stringify(payload.cellStates));
  io.to(`game_${room_id}`).emit("game:state_sync", payload);
}

// ===== LAB ROOM STATE =====
const MAX_LAB_SLOTS  = 6;          // Số tảng đá = 6 spots
const labRooms       = new Map();  // Map<labId, { members: Map<user_id, memberData> }>
let   labRoomCounter = 0;

function labMemberList(lab) {
  return [...lab.members.values()];
}

function handleLabLeave(socket) {
  const labId = socket.lab_room_id;
  if (!labId) return;
  socket.lab_room_id = null;
  socket.leave(`lab_${labId}`);

  const lab = labRooms.get(labId);
  if (!lab) return;

  const removed = lab.members.get(socket.user_id);
  lab.members.delete(socket.user_id);

  // Báo cho người khác
  if (removed) {
    io.to(`lab_${labId}`).emit("lab:member_left", {
      user_id:    socket.user_id,
      spot_index: removed.spot_index,
    });
  }

  // Dọn lab rỗng
  if (lab.members.size === 0) {
    labRooms.delete(labId);
    logger.info("LAB", `Room ${labId} closed (empty)`);
  }
}

// ===== SOCKET EVENTS =====
io.on("connection", (socket) => {
  logger.ok("SOCKET", `Client connected`, { sid: socket.id, uid: socket.user_id });

  // ── Track online user ────────────────────────────────────────────────
  const userId = Number(socket.user_id);
  if (!onlineUserSockets.has(userId)) {
    onlineUserSockets.set(userId, new Set());
  }
  onlineUserSockets.get(userId).add(socket.id);

  // Ghi nhận phiên socket & chống flood event gameplay
  securityService.recordSession({
    user_id: userId,
    ip_address: socket.client_ip || "unknown",
    user_agent: socket.user_agent || null,
  });
  let lastFloodLog = 0;
  socket.use(([eventName, payload], next) => {
    systemConsoleService.logSocketEvent(socket, eventName, payload);
    if (typeof eventName === "string" && eventName.startsWith("game:")) {
      if (securityService.checkSocketFlood(socket)) {
        const now = Date.now();
        if (now - lastFloodLog > 5000) {
          lastFloodLog = now;
          securityService.recordEvent({
            user_id: userId,
            ip_address: socket.client_ip || "unknown",
            user_agent: socket.user_agent || null,
            event_type: "SOCKET_FLOOD",
            endpoint: eventName,
            payload: { sample: payload },
          });
        }
        return; // Drop flooded packet
      }
    }
    next();
  });

  // ── CHAT ─────────────────────────────────────────────────────────────
  registerChatHandlers(socket, io);

  // ── VOICE CHAT (WebRTC Signaling) ────────────────────────────────────
  registerVoiceHandlers(socket, io);

  // ── FRIEND ───────────────────────────────────────────────────────────
  registerFriendHandlers(socket, io, { onlineUserSockets, gameStates });

  // ── PLAYER PROFILE (dùng trong RoomScene) ────────────────────────────
  socket.on("room:player:profile", async ({ user_id: target_id }) => {
    if (!target_id) return;
    try {
      const user  = await userService.getUserById(Number(target_id));
      if (!user) return socket.emit("room:player:profile:result", { error: "Không tìm thấy người chơi" });

      const chars = await characterService.getCharactersByUser(Number(target_id));
      const ac    = chars.find(c => c.id === user.active_character_id) || chars[0];

      // Lấy active tarot IDs trực tiếp từ DB rồi query tarots
      const activeTarotIds = normalizeTarotIds(user?.active_tarot_ids);
      const tarotCards     = activeTarotIds.length > 0
        ? await tarotRepo.getTarotsByIds(activeTarotIds)
        : [];

      // Kiểm tra trạng thái kết bạn giữa mình và target
      const me = socket.user_id;
      let friend_status = "none"; // none | pending_sent | pending_received | accepted
      if (me && Number(target_id) !== me) {
        const [fsRows] = await db.query(
          `SELECT user_id, status FROM friendships
           WHERE ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?))
           LIMIT 1`,
          [me, Number(target_id), Number(target_id), me]
        );
        if (fsRows.length > 0) {
          const row = fsRows[0];
          if (row.status === "accepted") {
            friend_status = "accepted";
          } else if (row.status === "pending") {
            friend_status = row.user_id === me ? "pending_sent" : "pending_received";
          }
        }
      }

      // Lấy bg path nếu có active_bg_id
      let active_bg_path = null;
      if (user.active_bg_id) {
        const [bgRows] = await db.query(
          "SELECT image_path FROM backgrounds WHERE id = ? LIMIT 1",
          [user.active_bg_id]
        );
        if (bgRows[0]) {
          const raw = bgRows[0].image_path;
          active_bg_path = raw?.startsWith("assets/") ? raw : `assets/ui/bg/${raw}`;
        }
      }

      const profLv = parseJsonCol(user?.tarot_levels);
      socket.emit("room:player:profile:result", {
        user_id:          Number(target_id),
        name:             user.name || user.username || "Player",
        username:         user.username || "",
        elo:              Number(user.elo || 1000),
        created_at:       user.createAt || user.created_at || user.createdAt || null,
        active_avatar_id: Number(user.active_avatar_id || 1),
        character_name:   ac?.name || ac?.character_name || "Unknown",
        skin_id:          ac?.active_skin_number || 1,
        active_bg_id:     user.active_bg_id || null,
        active_bg_path,
        tarot_cards:    tarotCards.map(t => ({ tarot_id: t.id, name: t.name, icon: t.icon, level: Number(profLv[t.id]) >= 2 ? 2 : 1 })),
        total_games:    user.total_games || 0,
        total_wins:     user.total_wins  || 0,
        friend_status,
      });
    } catch (err) {
      console.error("room:player:profile error:", err);
    }
  });

  // ── BOARD GAME join ───────────────────────────────────────────────
  socket.on("join", async (data) => {
    try {
      const user_id = socket.user_id;
      const room_id = data.room_id;
      let assignedColor = null;

      // Nếu người chơi đã có trong gameState thì cập nhật lại socket mới
      if (room_id && gameStates[room_id]) {
        const p = gameStates[room_id].players.find((p) => p.user_id === user_id);
        if (p) {
          handlePlayerReconnectInActiveGame(Number(room_id), p, socket.id);
          assignedColor = p.planet_color;
          console.log(`🔄 Updated socket_id & color for User ${user_id}`);
          // Rejoin game room để nhận chat và events
          socket.join(`game_${room_id}`);
          socket.game_room_id = room_id;
          socket.current_game_id = room_id;
        }
      }

      const user = await userService.getUserById(user_id);
      if (!user) return;

      const chars = await characterService.getCharactersByUser(user_id);
      const activeChar = chars.find((c) => c.id === user.active_character_id);

      let activeTarotIds = user?.active_tarot_ids ?? [];
      if (typeof activeTarotIds === "string") {
        try {
          activeTarotIds = JSON.parse(activeTarotIds);
        } catch {
          activeTarotIds = [];
        }
      }
      if (!Array.isArray(activeTarotIds)) activeTarotIds = [];

      const pd = {
        id: socket.id,
        user_id,
        name: data?.name || user.name || "Player",
        characterName: (data?.characterName || activeChar?.name || "Dark_Oracle").replace(/ /g, "_"),
        skin: Number(data?.skin) || activeChar?.active_skin_number || 1,
        // Lấy index đúng từ gameState nếu đang trong ván (không hardcode 0)
        index: (() => {
          if (room_id && gameStates[room_id]) {
            const gp = gameStates[room_id].players.find(p => p.user_id === user_id);
            if (gp) return gp.index || 0;
          }
          return 0;
        })(),
        planet_color: assignedColor,
        active_tarot_ids: activeTarotIds
      };

      players[socket.id] = pd;

      if (room_id) {
        socket.join(`room:${room_id}`);
      }

      socket.emit("currentPlayers", players);
      socket.broadcast.emit("newPlayer", pd);

    } catch (err) {
      console.error("JOIN ERROR:", err);
    }
  });

  socket.on("move", (data) => {
    if (!players[socket.id]) return;
    players[socket.id].index = data.index;
    io.emit("playerMoved", { id: socket.id, index: data.index, ...players[socket.id] });
  });

  socket.on("rollDice", (data) => {
    io.emit("playerRolled", { id: socket.id, diceValue: data.diceValue, ...players[socket.id] });
  });

  // ── ROOM JOIN ────────────────────────────────────────────────────
  socket.on("room:join", async (data) => {
    try {
      const room_id = Number(data?.room_id ?? data?.id);
      const user_id = socket.user_id;
      if (!room_id || isNaN(room_id)) {
        socket.emit("room:error", { message: `room_id không hợp lệ: ${JSON.stringify(data)}` }); return;
      }
      const room = await roomRepo.getRoomById(room_id);
      if (!room) { socket.emit("room:error", { message: "Phòng không tồn tại" }); return; }
      if (room.room_status !== "waiting") { socket.emit("room:error", { message: "Phòng đã bắt đầu" }); return; }

      // ── Kiểm tra mật khẩu phòng nội bộ ──────────────────────────
      if (Number(room.is_private) === 1 && room.host_user_id !== user_id) {
        const enteredPw = String(data?.password ?? "").trim();
        const correctPw = String(room.room_password ?? "").trim();
        console.log(`🔒 Room ${room_id} password check: entered="${enteredPw}" correct="${correctPw}" match=${enteredPw === correctPw}`);
        if (!enteredPw || enteredPw !== correctPw) {
          socket.emit("room:error", { message: "Sai mật khẩu phòng" }); return;
        }
      }

      const before = await io.in(`room_${room_id}`).fetchSockets();
      if (before.some(s => s.id === socket.id)) {
        socket.emit("room:players", { players: buildPlayerList(before, room.host_user_id), room }); return;
      }
      if (before.length >= room.max_players) {
        socket.emit("room:error", { message: "Phòng đã đầy người chơi" }); return;
      }

      const user = await userService.getUserById(user_id);
      if (!user) return;
      let characterName = "Dark_Oracle", skinId = 1, activeBgId = null, activeBgPath = null;
      try {
        const chars = await characterService.getCharactersByUser(user_id);
        const ac    = chars.find(c => c.id === user.active_character_id) || chars[0];
        if (ac) { characterName = ac.name || ac.character_name || "Dark_Oracle"; skinId = ac.active_skin_number || 1; }
      } catch(e) { console.error("Error matching chars", e); }

      // Lấy active background
      try {
        if (user.active_bg_id) {
          const [bgRows] = await db.query(
            "SELECT id, image_path FROM backgrounds WHERE id = ?",
            [user.active_bg_id]
          );
          if (bgRows[0]) { activeBgId = bgRows[0].id; activeBgPath = bgRows[0].image_path; }
        }
      } catch(e) { console.error("Error fetching bg", e); }

      const isHost = room.host_user_id === user_id;
      const mySlot = findFreeSlot(before);
      const myElo  = Number(user.elo || 1000);
      const myExp  = Number(user.exp || 0);
      const myVipTier = user.vip_tier || getVipTierByTopup(user.total_topup_vnd) || null;
      socket.player_name = user.name || user.username || "Player";
      socket.player_elo  = myElo;
      socket.player_exp  = myExp;
      socket.player_vip_tier = myVipTier;
      socket.character_name = characterName; socket.skin_id = skinId;
      socket.active_bg_id = activeBgId; socket.active_bg_path = activeBgPath;
      socket.is_ready = false; socket.slot_index = mySlot; socket.current_room_id = room_id;
      socket.join(`room_${room_id}`);
      await roomRepo.updateCurrentPlayers(room_id, before.length + 1);

      const allPlayers = [
        ...buildPlayerList(before, room.host_user_id),
        { socket_id: socket.id, user_id, name: socket.player_name, character_name: characterName,
          skin_id: skinId, is_host: isHost, is_ready: false, slot_index: mySlot,
          active_bg_id: activeBgId, active_bg_path: activeBgPath, elo: myElo, exp: myExp, vip_tier: myVipTier }
      ];
      socket.emit("room:players", { players: allPlayers, room });
      socket.to(`room_${room_id}`).emit("room:player_joined", {
        socket_id: socket.id, user_id, name: socket.player_name,
        character_name: characterName, skin_id: skinId, is_host: isHost, is_ready: false, slot_index: mySlot,
        active_bg_id: activeBgId, active_bg_path: activeBgPath, elo: myElo, exp: myExp, vip_tier: myVipTier,
      });
    } catch (err) { console.error("room:join error:", err); }
  });

  socket.on("room:ready", async (data) => {
    const room_id = socket.current_room_id; if (!room_id) return;
    socket.is_ready = data.is_ready;
    io.to(`room_${room_id}`).emit("room:player_ready", { socket_id: socket.id, user_id: socket.user_id, is_ready: data.is_ready });
    await checkAllReady(room_id);
  });

  socket.on("room:kick", async ({ target_user_id } = {}) => {
    const room_id = socket.current_room_id;
    if (!room_id || !target_user_id) return;
    try {
      const room = await roomRepo.getRoomById(room_id);
      if (!room || Number(room.host_user_id) !== Number(socket.user_id)) return;
      if (Number(target_user_id) === Number(socket.user_id)) return;
      const sockets = await io.in(`room_${room_id}`).fetchSockets();
      const targetSock = sockets.find(s => Number(s.user_id) === Number(target_user_id));
      if (!targetSock) return;
      targetSock.leave(`room_${room_id}`);
      targetSock.current_room_id = null;
      targetSock.is_ready = false;
      targetSock.emit("room:kicked", { room_id, message: "Bạn đã bị chủ phòng mời ra khỏi phòng." });
      const remain = sockets.filter(s => s.id !== targetSock.id);
      await roomRepo.updateCurrentPlayers(room_id, remain.length);
      io.to(`room_${room_id}`).emit("room:player_left", { socket_id: targetSock.id, user_id: targetSock.user_id });
      await checkAllReady(room_id);
    } catch (err) {
      console.error("room:kick error:", err);
    }
  });

  socket.on("room:swap_slot", async (data) => {
    const room_id = socket.current_room_id; if (!room_id) return;
    const { target_slot } = data;
    const sockets = await io.in(`room_${room_id}`).fetchSockets();
    const tgtSock = sockets.find(s => s.slot_index === target_slot);
    const myOld   = socket.slot_index;
    if (tgtSock && tgtSock.id !== socket.id) {
      io.to(tgtSock.id).emit("room:swap_request", { from_socket_id: socket.id, from_name: socket.player_name, from_slot: myOld, target_slot });
      socket.emit("room:swap_pending", { target_socket_id: tgtSock.id, target_name: tgtSock.player_name });
    } else if (!tgtSock) {
      socket.slot_index = target_slot;
      io.to(`room_${room_id}`).emit("room:slots_swapped", { socket_id_a: socket.id, slot_a: target_slot, socket_id_b: null, slot_b: myOld });
    }
  });

  socket.on("room:swap_response", async (data) => {
    const room_id = socket.current_room_id; if (!room_id) return;
    const { from_socket_id, accepted } = data;
    const sockets  = await io.in(`room_${room_id}`).fetchSockets();
    const fromSock = sockets.find(s => s.id === from_socket_id); if (!fromSock) return;
    if (accepted) {
      const slotA = fromSock.slot_index, slotB = socket.slot_index;
      fromSock.slot_index = slotB; socket.slot_index = slotA;
      io.to(`room_${room_id}`).emit("room:slots_swapped", { socket_id_a: fromSock.id, slot_a: slotB, socket_id_b: socket.id, slot_b: slotA });
    } else {
      io.to(fromSock.id).emit("room:swap_declined", { by_name: socket.player_name });
    }
  });

  socket.on("room:update_character", async (data) => {
    const room_id = socket.current_room_id; if (!room_id) return;
    const room = await roomRepo.getRoomById(room_id); if (!room) return;
    socket.character_name = data.character_name;
    socket.skin_id = data.skin_id;

    // Build the full player list and emit it to everyone
    const sockets = await io.in(`room_${room_id}`).fetchSockets();
    const allPlayers = buildPlayerList(sockets, room.host_user_id);
    io.to(`room_${room_id}`).emit("room:players", { players: allPlayers, room });
  });

  // ── START GAME ───────────────────────────────────────────────────
  // ── MỜI BẠN VÀO PHÒNG ─────────────────────────────────────────────
  socket.on("room:invite", async ({ to_id, room_id }) => {
    try {
      const rid = Number(room_id) || Number(socket.current_room_id);
      const targetUid = Number(to_id);
      if (!rid || !targetUid) return socket.emit("room:invite_error", { message: "Thiếu thông tin phòng" });
      if (gameStates[rid]) return socket.emit("room:invite_error", { message: "Phòng đã bắt đầu trận" });

      const room = await roomRepo.getRoomById(rid);
      if (!room) return socket.emit("room:invite_error", { message: "Phòng không tồn tại" });

      let targetSock = null;
      for (const [, s] of io.sockets.sockets) {
        if (Number(s.user_id) === targetUid) { targetSock = s; break; }
      }
      if (!targetSock) return socket.emit("room:invite_error", { message: "Người chơi không trực tuyến" });
      if (targetSock.current_game_id) return socket.emit("room:invite_error", { message: "Người chơi đang trong trận đấu" });

      targetSock.emit("room:invited", {
        room_id: rid,
        roomData: { ...room, enteredPassword: room.password || null },
        from_id: socket.user_id,
        from_name: socket.player_name || "Bạn bè",
      });
      socket.emit("room:invite_sent", { message: "Đã gửi lời mời vào phòng!" });
    } catch (e) {
      console.error("room:invite error:", e);
      socket.emit("room:invite_error", { message: "Lỗi gửi lời mời" });
    }
  });

  // ── XIN VÀO PHÒNG BẠN BÈ ĐANG Ở ───────────────────────────────────
  socket.on("room:request_join", async ({ friend_id }) => {
    try {
      const fid = Number(friend_id);
      if (!fid || !socket.user_id) return;

      let friendSock = null;
      for (const [, s] of io.sockets.sockets) {
        if (Number(s.user_id) === fid) { friendSock = s; break; }
      }
      const rid = Number(friendSock?.current_room_id);
      if (!rid) return socket.emit("room:join_rejected", { message: "Bạn bè đã rời khỏi phòng" });
      if (gameStates[rid]) return socket.emit("room:join_rejected", { message: "Phòng đã bắt đầu trận" });

      const room = await roomRepo.getRoomById(rid);
      if (!room) return socket.emit("room:join_rejected", { message: "Phòng không tồn tại" });

      const roomSockets = await io.in(`room_${rid}`).fetchSockets();
      if (roomSockets.length >= (room.max_players || 4)) {
        return socket.emit("room:join_rejected", { message: "Phòng đã đầy" });
      }

      // Gửi yêu cầu cho chủ phòng (hoặc friendSock nếu chủ phòng trùng)
      const hostSock = roomSockets.find(s => Number(s.user_id) === Number(room.host_user_id)) || friendSock;
      const [uRows] = await db.query("SELECT name, username FROM users WHERE id = ?", [socket.user_id]);
      const reqName = uRows[0]?.name || uRows[0]?.username || "Người chơi";

      io.to(hostSock.id).emit("room:join_requested", {
        room_id: rid,
        requester_id: socket.user_id,
        requester_name: reqName,
      });
    } catch (e) {
      console.error("room:request_join error:", e);
      socket.emit("room:join_rejected", { message: "Không thể gửi yêu cầu" });
    }
  });

  socket.on("room:respond_join_request", async ({ room_id, requester_id, accept }) => {
    try {
      const rid = Number(room_id) || Number(socket.current_room_id);
      const reqUid = Number(requester_id);
      let reqSock = null;
      for (const [, s] of io.sockets.sockets) {
        if (Number(s.user_id) === reqUid) { reqSock = s; break; }
      }
      if (!reqSock) return;

      if (!accept) {
        reqSock.emit("room:join_rejected", { message: "Yêu cầu xin vào phòng bị từ chối." });
        return;
      }
      const room = await roomRepo.getRoomById(rid);
      if (!room || gameStates[rid]) {
        reqSock.emit("room:join_rejected", { message: "Phòng không còn khả dụng." });
        return;
      }
      reqSock.emit("room:join_approved", {
        room_id: rid,
        roomData: { ...room, enteredPassword: room.password || null },
      });
    } catch (e) {
      console.error("room:respond_join_request error:", e);
    }
  });

  socket.on("room:start", async () => {
    const room_id = socket.current_room_id; if (!room_id) return;
    try {
      const room = await roomRepo.getRoomById(room_id);
      if (!room) return;
      if (room.host_user_id !== socket.user_id) { socket.emit("room:error", { message: "Chỉ chủ phòng mới có thể bắt đầu" }); return; }
      const sockets = await io.in(`room_${room_id}`).fetchSockets();
      const nonHost = sockets.filter(s => s.user_id !== room.host_user_id);
      const minP    = getMinPlayers(room.match_mode);
      if (sockets.length < minP) {
        socket.emit("room:error", { message: room.match_mode === "team_2v2" ? `Team 2v2 cần đủ 4 người!` : `Cần ít nhất 2 người để bắt đầu!` }); return;
      }
      if (nonHost.length > 0 && !nonHost.every(s => s.is_ready)) { socket.emit("room:error", { message: "Vẫn còn người chưa sẵn sàng!" }); return; }

      await roomRepo.updateRoomStatus(room_id, "playing");
      const bet_ecoin  = Number(room.bet_ecoin) || 5000;
      const match_mode = room.match_mode || "solo_4";
      const gs         = await initGameState(room_id, sockets, bet_ecoin, match_mode);
      const first     = getCurrentTurnPlayer(room_id);
      console.log(`🎮 Game init room ${room_id}, bet=${bet_ecoin}, buildCost=${gs.build_cost}`);

      io.to(`room_${room_id}`).emit("room:starting", { countdown: 3, room_id });
      sockets.forEach(s => { s.join(`game_${room_id}`); s.game_room_id = room_id; s.current_game_id = room_id; });

      setTimeout(() => {
        io.to(`game_${room_id}`).emit("game:init", {
          players: gs.players, current_turn: first.socket_id,
          current_turn_user_id: first.user_id, turn_number: 1,
          room_id, build_cost: gs.build_cost, bet_ecoin,
          match_mode: gs.match_mode,
          turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
        });
        // Khởi động bộ đếm AFK 15s cho lượt đầu tiên (cộng thêm ~3.5s thời gian intro ván đấu)
        startTurnAfkTimer(room_id, TURN_AFK_TIMEOUT_MS + 3500);
      }, 3700);
    } catch (err) { console.error("room:start error:", err); }
  });

  // ── REQUEST STATE ────────────────────────────────────────────────
  socket.on("game:request_state", async (data) => {
    const room_id = Number(data?.room_id);
    if (!room_id) return;

    const gs = gameStates[room_id];
    if (!gs) {
      socket.emit("game:error", { message: "Game state chưa sẵn sàng, thử lại sau" });
      return;
    }

    socket.join(`game_${room_id}`);
    socket.game_room_id = room_id;

    const p = gs.players.find(p => p.user_id === socket.user_id);
    if (p) {
      handlePlayerReconnectInActiveGame(room_id, p, socket.id);
    }

    const cur = getCurrentTurnPlayer(room_id);

    socket.emit("game:init", {
      players: gs.players,
      current_turn: cur.socket_id,
      current_turn_user_id: cur.user_id,
      turn_number: gs.turn_number,
      room_id,
      build_cost: gs.build_cost,
      bet_ecoin: gs.bet_ecoin,
      cellStates: gs.cellStates,
      server_now_ms: Date.now(),
      match_mode: gs.match_mode,
    });

    // Báo cho tất cả người khác biết vị trí đúng của người vừa reconnect
    if (p) {
      socket.to(`game_${room_id}`).emit("game:player_reconnected", {
        socket_id:     socket.id,
        user_id:       p.user_id,
        name:          p.name,
        index:         p.index  || 0,
        planet_color:  p.planet_color,
        characterName: p.characterName || "Dark_Oracle",
        skin:          p.skin  || 1,
      });
    }

    emitTarotState(room_id);
    emitCharSkillState(room_id);
  });

  // ── ĐĂNG KÝ HANDLER GAMEPLAY (DÙNG CHUNG CHO NGƯỜI THẬT & BOT AI) ──
  function registerGameplayOnSocket(socket) {
socket.on("game:use_tarot", async ({ room_id, tarot_id, target_user_id = null, target_cell_index = null, my_cell_index = null }) => {
  try {
    const gs = gameStates[room_id];
    if (!gs) return socket.emit("game:tarot_denied", { message: "Không tìm thấy game" });

    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || Number(cur.user_id) !== Number(socket.user_id)) {
      return socket.emit("game:tarot_denied", { message: "Chưa tới lượt của bạn" });
    }

    if (gs.phase !== "IDLE") {
      return socket.emit("game:tarot_denied", { message: "Chỉ được dùng thẻ trước khi tung xúc xắc" });
    }

    if (cur.used_tarot_this_turn) {
      return socket.emit("game:tarot_denied", { message: "Mỗi lượt chỉ dùng được 1 thẻ" });
    }

    const tarotIdNum = Number(tarot_id);
    const runtime = cur.tarot_runtime?.[tarotIdNum];
    if (!runtime) {
      return socket.emit("game:tarot_denied", { message: "Bạn không sở hữu lá này" });
    }

    const now = Date.now();
    // Cooldown tính theo số lần tung xúc xắc — nếu còn > 0 thì chưa được dùng
    if (Number(runtime.cooldown_turns_left ?? 0) > 0) {
      return socket.emit("game:tarot_denied", {
        message: `Thẻ đang hồi chiêu — còn ${runtime.cooldown_turns_left} lần tung xúc xắc`
      });
    }

    const tarotDef = await getTarotByIdSafe(tarotIdNum);
    if (!tarotDef) {
      return socket.emit("game:tarot_denied", { message: "Không tìm thấy dữ liệu thẻ" });
    }

    const ok = await applyTarotEffect(gs, cur, tarotDef, {
      target_user_id,
      target_cell_index,
      my_cell_index
    });

    if (!ok) return;

    cur.used_tarot_this_turn = true;
    runtime.used_this_turn = true;
    runtime.last_used_at = now;
    runtime.last_used_turn = gs.turn_number;
    // Cooldown tính theo số lần tung xúc xắc — đây là cơ chế chính
    let baseCd = Number(tarotDef.cooldown_turns ?? tarotDef.cooldown_seconds ?? 0);
    try {
      const [lvRows] = await db.query("SELECT tarot_levels FROM users WHERE id = ?", [cur.user_id]);
      const lv = parseJsonCol(lvRows[0]?.tarot_levels);
      baseCd = tarotCooldownFor(tarotIdNum, Number(lv[tarotIdNum]) || 1, baseCd);
    } catch (e) { console.warn("tarot level cooldown lookup failed", e.message); }
    runtime.cooldown_turns_left = baseCd;

    io.to(`game_${room_id}`).emit("game:tarot_used", {
      room_id,
      user_id: cur.user_id,
      name: cur.name,
      tarot_id: tarotIdNum,
      tarot_name: tarotDef.name,
      effect_type: tarotDef.effect_type
    });

    emitTarotState(room_id);
    setTimeout(() => emitGameStateSync(room_id), 700);
  } catch (err) {
    console.error("game:use_tarot error:", err);
    socket.emit("game:tarot_denied", { message: "Lỗi server khi dùng thẻ" });
  }
});

  // ── CHARACTER ACTIVE SKILL (game:use_char_skill) ─────────────────
  socket.on("game:use_char_skill", ({ room_id, target_user_id = null, target_cell_index = null, bias = null }) => {
    const rid = Number(room_id) || Number(socket.game_room_id) || Number(socket.current_room_id);
    const gs = gameStates[rid];
    if (!gs) return socket.emit("game:char_skill_denied", { message: "Không tìm thấy game" });

    const cur = getCurrentTurnPlayer(rid);
    if (!cur || Number(cur.user_id) !== Number(socket.user_id)) {
      return socket.emit("game:char_skill_denied", { message: "Chưa tới lượt của bạn" });
    }
    if (gs.phase !== "IDLE") {
      return socket.emit("game:char_skill_denied", { message: "Chỉ được dùng kỹ năng trước khi tung xúc xắc" });
    }
    if (cur.used_skill_this_turn) {
      return socket.emit("game:char_skill_denied", { message: "Mỗi lượt chỉ dùng kỹ năng 1 lần" });
    }
    const skill = cur.skill;
    if (!skill) {
      return socket.emit("game:char_skill_denied", { message: "Nhân vật chưa có kỹ năng" });
    }
    const cost = Number(skill.energy_cost || 100);
    if ((cur.energy || 0) < cost) {
      return socket.emit("game:char_skill_denied", { message: `Chưa đủ năng lượng (${cur.energy || 0}/${cost})` });
    }

    let msg = "";
    const enemyIds = getRealEnemyIds(gs, cur.user_id);

    switch (skill.active_type) {
      case "dice_bias": {
        const chosen = bias === "high" ? "high" : "low";
        cur.dice_bias = chosen;
        msg = `${cur.name} dùng ${skill.active_name}: xúc xắc lượt này sẽ ra ${chosen === "high" ? "Cao (8-12)" : "Thấp (2-6)"}!`;
        break;
      }
      case "weaken_cell_rent": {
        const idx = Number(target_cell_index);
        const cell = gs.cellStates?.[idx];
        if (!cell || Number(cell.owner_user_id) === Number(cur.user_id) || isSameTeam(gs, cur.user_id, cell.owner_user_id)) {
          return socket.emit("game:char_skill_denied", { message: "Hãy chọn tinh cầu của đối thủ!" });
        }
        cell.weaken_turns = 2;
        cell.weaken_percent = skill.active_value || 40;
        msg = `${cur.name} bắn ${skill.active_name} vào ô #${idx + 1}: giảm 40% thuế trong 2 lượt!`;
        break;
      }
      case "rent_shield": {
        cur.rent_shield_turns = 2;
        msg = `${cur.name} kích hoạt ${skill.active_name}: giảm 50% tiền thuê tiếp theo!`;
        break;
      }
      case "push_back_enemy": {
        const tUid = Number(target_user_id) || enemyIds[0];
        const target = gs.players.find(p => Number(p.user_id) === tUid);
        if (!target || Number(target.user_id) === Number(cur.user_id) || isSameTeam(gs, cur.user_id, target.user_id)) {
          return socket.emit("game:char_skill_denied", { message: "Không thể chọn mục tiêu này!" });
        }
        const steps = 2 + Math.floor(Math.random() * 2); // 2 hoặc 3 ô
        const newIdx = ((Number(target.index) || 0) - steps + TOTAL_CELLS) % TOTAL_CELLS;
        target.index = newIdx;
        io.to(`room_${rid}`).to(`game_${rid}`).emit("playerMoved", {
          id: target.socket_id,
          user_id: target.user_id,
          index: newIdx,
          characterName: target.characterName,
          skin: target.skin || 1,
        });
        msg = `${cur.name} dùng ${skill.active_name} đẩy lùi ${target.name} ${steps} ô!`;
        break;
      }
      case "curse_enemy": {
        const tUid = Number(target_user_id) || enemyIds[0];
        const target = gs.players.find(p => Number(p.user_id) === tUid);
        if (!target || Number(target.user_id) === Number(cur.user_id) || isSameTeam(gs, cur.user_id, target.user_id)) {
          return socket.emit("game:char_skill_denied", { message: "Không thể nguyền đồng đội!" });
        }
        target.cursed_turns = 2;
        target.cursed_percent = skill.active_value || 25;
        msg = `${cur.name} yểm ${skill.active_name} lên ${target.name} (+${target.cursed_percent}% tiền thuê & xây nhà)!`;
        break;
      }
      case "soul_mark": {
        const tUid = Number(target_user_id) || enemyIds[0];
        const target = gs.players.find(p => Number(p.user_id) === tUid);
        if (!target || Number(target.user_id) === Number(cur.user_id) || isSameTeam(gs, cur.user_id, target.user_id)) {
          return socket.emit("game:char_skill_denied", { message: "Không thể đánh dấu đồng đội!" });
        }
        target.soul_marked_by = cur.user_id;
        target.soul_mark_turns = 2;
        target.soul_mark_percent = skill.active_value || 25;
        msg = `${cur.name} gắn ${skill.active_name} lên ${target.name} (thu thêm +${target.soul_mark_percent}% khi họ trả thuế)!`;
        break;
      }
      case "poison_trap": {
        const idx = Number(target_cell_index);
        if (isNaN(idx) || idx < 0 || idx >= TOTAL_CELLS || SKILL_CELLS.includes(idx)) {
          return socket.emit("game:char_skill_denied", { message: "Hãy chọn một ô thường trên bàn cờ!" });
        }
        gs.traps = gs.traps || {};
        gs.traps[idx] = { owner_user_id: cur.user_id, turns_left: 3, percent: skill.active_value || 10 };
        msg = `${cur.name} đặt ${skill.active_name} lên ô #${idx + 1}!`;
        break;
      }
      default:
        return socket.emit("game:char_skill_denied", { message: "Kỹ năng không hợp lệ" });
    }

    cur.energy = Math.max(0, (cur.energy || 0) - cost);
    cur.used_skill_this_turn = true;

    io.to(`room_${rid}`).to(`game_${rid}`).emit("game:char_skill_used", {
      room_id: rid,
      user_id: cur.user_id,
      name: cur.name,
      skill_name: skill.active_name,
      active_type: skill.active_type,
      fx_type: skill.fx_type || "fire_ball",
      target_user_id: target_user_id ? Number(target_user_id) : null,
      target_cell_index: target_cell_index !== null && target_cell_index !== undefined ? Number(target_cell_index) : null,
      message: msg,
    });

    emitGameStateSync(rid);
    emitCharSkillState(rid);
  });

  // ── KÍCH HOẠT CHỦ ĐỘNG KỸ NĂNG PHỤ (NỘI TẠI) ────────────────────────
  socket.on("game:use_char_passive", ({ room_id }) => {
    const rid = Number(room_id);
    const gs = gameStates[rid];
    if (!gs || gs.phase !== "IDLE") {
      return socket.emit("game:char_skill_denied", { message: "Chỉ bật được trước khi tung xúc xắc!" });
    }
    const cur = getCurrentTurnPlayer(rid);
    if (!cur || Number(cur.user_id) !== Number(socket.user_id)) {
      return socket.emit("game:char_skill_denied", { message: "Chưa tới lượt của bạn!" });
    }
    const skill = cur.skill;
    if (!skill?.passive_type) {
      return socket.emit("game:char_skill_denied", { message: "Nhân vật không có kỹ năng này!" });
    }
    if ((cur.passive_active_turns || 0) > 0) {
      return socket.emit("game:char_skill_denied", { message: `${skill.passive_name} đang được kích hoạt!` });
    }
    if ((cur.passive_cooldown_left || 0) > 0) {
      return socket.emit("game:char_skill_denied", { message: `Đang hồi chiêu (còn ${cur.passive_cooldown_left} lượt)!` });
    }

    cur.passive_active_turns = 2;
    if (skill.passive_type === "revive_cash_percent") {
      const startingCash = (gs.bet_ecoin || 5000) * 20;
      const threshold = Math.floor(startingCash * (skill.passive_value || 15) / 100);
      if ((cur.cash || 0) < threshold && (cur.cash || 0) >= 0) {
        cur.cash += threshold;
        triggerPassiveCooldown(
          gs, rid, cur, 4,
          `${cur.name} kích hoạt ${skill.passive_name}: hồi +${threshold.toLocaleString()} tiền mặt (Hồi chiêu: 4 lượt)!`
        );
        return;
      }
    }

    io.to(`room_${rid}`).to(`game_${rid}`).emit("game:char_passive_triggered", {
      user_id: cur.user_id,
      name: cur.name,
      passive_name: skill.passive_name,
      message: `${cur.name} đã bật ${skill.passive_name} (hiệu lực 2 lượt)!`,
    });
    emitCharSkillState(rid);
  });

  // ── DEMO / BÁO CÁO: ÉP TUNG XÚC XẮC ĐẾN ĐÚNG Ô CHỈ ĐỊNH (Phím F9) ──
  socket.on("game:demo_roll_to", ({ room_id, target_cell }) => {
    const gs = gameStates[room_id];
    if (!gs) return socket.emit("game:error", { message: "Không tìm thấy game" });
    if (gs.phase !== "IDLE") return socket.emit("game:error", { message: "Đang xử lý, chờ hoàn tất lượt!" });
    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || cur.user_id !== socket.user_id) {
      if (!socket.is_bot) {
        securityService.recordEvent({
          user_id: socket.user_id,
          ip_address: socket.client_ip || "unknown",
          user_agent: socket.user_agent || null,
          event_type: "CHEAT_TURN_SPOOF",
          endpoint: "game:roll",
          payload: { room_id, expected_user: cur?.user_id },
        });
      }
      return socket.emit("game:error", { message: "Chưa tới lượt của bạn!" });
    }

    const targetIdx = Number(target_cell);
    if (!Number.isInteger(targetIdx) || targetIdx < 0 || targetIdx >= TOTAL_CELLS) {
      return socket.emit("game:error", { message: "Số ô không hợp lệ (0 - 36)!" });
    }

    Object.values(cur.tarot_runtime || {}).forEach(rt => {
      if ((rt.cooldown_turns_left ?? 0) > 0) rt.cooldown_turns_left -= 1;
    });
    addCharEnergy(cur, 25);

    gs.phase = "ROLLING";
    const steps = (targetIdx - Number(cur.index || 0) + TOTAL_CELLS) % TOTAL_CELLS || TOTAL_CELLS;
    let dice1 = 6, dice2 = 6;
    if (steps >= 2 && steps <= 12) {
      dice1 = Math.max(1, Math.min(6, Math.floor(steps / 2)));
      dice2 = steps - dice1;
      if (dice2 > 6) { dice1 += dice2 - 6; dice2 = 6; }
    }

    console.log(`🎯 [DEMO] ${cur.name} forced roll -> cell ${targetIdx} (${steps} steps) in room ${room_id}`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:dice_result", {
      room_id, socket_id: socket.id, user_id: socket.user_id, name: cur.name,
      dice: steps, dice1, dice2, extra_turn: false, is_demo: true,
    });

    emitTarotState(room_id);
    emitCharSkillState(room_id);
  });

  socket.on("game:demo_fill_energy", ({ room_id }) => {
    const gs = gameStates[room_id];
    if (!gs) return;
    const p = gs.players.find(pl => Number(pl.user_id) === Number(socket.user_id));
    if (!p) return;
    p.energy = Number(p.skill?.energy_cost || 100);
    p.used_skill_this_turn = false;
    p.passive_cooldown_left = 0;
    emitCharSkillState(room_id);
  });

  // ── NHẬN LẠI QUYỀN ĐIỀU KHIỂN KHI BỊ BOT TIẾP QUẢN DO AFK ────────
  socket.on("game:take_control", ({ room_id } = {}) => {
    const rid = Number(room_id || socket.game_room_id || socket.current_game_id);
    if (!rid) return;
    const reclaimed = reclaimControlFromAfkBot(rid, socket);
    if (reclaimed) {
      const gs = gameStates[rid];
      const cur = getCurrentTurnPlayer(rid);
      if (gs && gs.phase === "IDLE" && cur && Number(cur.user_id) === Number(socket.user_id)) {
        startTurnAfkTimer(rid, TURN_AFK_TIMEOUT_MS);
      }
    }
  });

  // ── GAME ROLL ────────────────────────────────────────────────────
  socket.on("game:roll", ({ room_id }) => {
    const gs = gameStates[room_id];
    if (!gs) return socket.emit("game:error", { message: "Không tìm thấy game" });
    // Nếu người chơi thật đang bị Bot tiếp quản do AFK bấm tung xúc xắc -> trả lại quyền điều khiển ngay
    if (!socket.is_bot) reclaimControlFromAfkBot(room_id, socket);
    if (gs.phase !== "IDLE") return socket.emit("game:error", { message: "Đang xử lý, chờ tí" });
    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || cur.user_id !== socket.user_id) {
      if (!socket.is_bot) {
        securityService.recordEvent({
          user_id: socket.user_id,
          ip_address: socket.client_ip || "unknown",
          user_agent: socket.user_agent || null,
          event_type: "CHEAT_TURN_SPOOF",
          endpoint: "game:roll",
          payload: { room_id, expected_user: cur?.user_id },
        });
      }
      return socket.emit("game:error", { message: "Chưa tới lượt của bạn!" });
    }
    // Hủy bộ đếm AFK ngay khi đã tung xúc xắc
    clearTurnAfkTimer(gs);

    // ── Giảm cooldown_turns_left của tất cả thẻ khi người chơi tung xúc xắc ──
    Object.values(cur.tarot_runtime || {}).forEach(rt => {
      if ((rt.cooldown_turns_left ?? 0) > 0) {
        rt.cooldown_turns_left -= 1;
      }
    });

    // ── Tích năng lượng kỹ năng nhân vật (+25 mỗi lần tung) ──
    addCharEnergy(cur, 25);

    gs.phase = "ROLLING";
    let dice1 = Math.floor(Math.random() * 6) + 1;
    let dice2 = Math.floor(Math.random() * 6) + 1;
    if (cur.dice_bias === "low") {
      dice1 = Math.floor(Math.random() * 3) + 1; // 1-3
      dice2 = Math.floor(Math.random() * 3) + 1; // 1-3
      cur.dice_bias = null;
    } else if (cur.dice_bias === "high") {
      dice1 = Math.floor(Math.random() * 3) + 4; // 4-6
      dice2 = Math.floor(Math.random() * 3) + 4; // 4-6
      cur.dice_bias = null;
    }
    const dice = dice1 + dice2;
    const isLuckyDouble = (dice1 === 1 && dice2 === 1) || (dice1 === 6 && dice2 === 6);
    if (isLuckyDouble) {
      cur.extra_roll_queued = true;
    }
    console.log(`🎲 ${cur.name} rolled ${dice1} + ${dice2} = ${dice}${isLuckyDouble ? " (LUCKY DOUBLE -> EXTRA TURN)" : ""} in room ${room_id}`);
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:dice_result", {
      room_id, socket_id: socket.id, user_id: socket.user_id, name: cur.name, dice, dice1, dice2,
      extra_turn: isLuckyDouble,
    });

    // Emit tarot state mới sau khi cooldown đã giảm
    emitTarotState(room_id);
    emitCharSkillState(room_id);

    const destIdx = (Number(cur.index || 0) + dice) % TOTAL_CELLS;
    gs._pendingMoveTarget = destIdx;
    if (cur.is_bot_controlled || socket.is_bot) {
      scheduleBotWalkAndMoveDone(room_id, cur, destIdx, dice);
    }
  });

  // ── GAME MOVE DONE ───────────────────────────────────────────────
  socket.on("game:move_done", ({ room_id, cell_index }) => {
    const gs = gameStates[room_id];
    if (!gs) {
      console.warn("❌ game:move_done nhưng không thấy gameState:", room_id);
      return;
    }

    const cur = getCurrentTurnPlayer(room_id);
    if (!cur) {
      console.warn("❌ game:move_done nhưng không có current turn player:", room_id);
      return;
    }

    if (cur.user_id !== socket.user_id) {
      console.warn("❌ game:move_done sai người chơi:", {
        room_id,
        from_user: socket.user_id,
        current_user: cur.user_id
      });
      return;
    }

    // Đừng chặn cứng vì phase, chỉ log để debug
    if (gs.phase !== "MOVING") {
      console.warn("⚠ game:move_done khi phase không phải MOVING:", gs.phase);
    }

    gs.phase = "RESOLVING";

    // ── NHANH CHÂN: pending_extra_move ────────────────────────────────────
    // Chỉ áp dụng khi đây là lần move_done đầu tiên (chưa tiêu pending)
    if (cur.pending_extra_move?.active) {
      const currentIdx = Number(cell_index);
      const extraSteps = applyPendingExtraMove(gs, cur, currentIdx, null);
      if (extraSteps && extraSteps > 0) {
        // Tính ô đích sau khi đi thêm
        const destIdx = (currentIdx + extraSteps) % TOTAL_CELLS;
        cur.index = currentIdx; // giữ vị trí hiện tại, client sẽ cập nhật sau khi đi xong

        io.to(`room_${room_id}`).to(`game_${room_id}`).emit('game:skill_event', {
          type:    'move_forward_range',
          user_id: cur.user_id,
          name:    cur.name,
          steps:   extraSteps,
          dest_index: destIdx
        });
        // Chờ client gửi game:move_done lần 2 sau khi đi xong
        gs.phase = "MOVING";
        gs._pendingMoveTarget = destIdx;
        if (cur.is_bot_controlled || socket.is_bot) {
          scheduleBotWalkAndMoveDone(room_id, cur, destIdx, extraSteps);
        }
        return;
      }
    }

    // Nếu người chơi bị cấm tung lượt kế, áp dụng ngay
    if (cur.no_roll_next) {
      cur.no_roll_next = false;
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:error", { message: "Bạn bị trượt lượt do trả lời sai trước đó." });
      setTimeout(() => endTurn(room_id), 600);
      return;
    }

    const idx = Number(cell_index);
    const cell = gs.cellStates[idx];

    console.log("📍 move_done:", {
      room_id,
      idx,
      phase: gs.phase,
      currentPlayer: cur.name,
      hasCellOwner: !!cell,
      isSkill: SKILL_CELLS.includes(idx)
    });

    // Tính toán đi qua START
    const prevIdx = typeof cur.index === 'number' ? cur.index : 0;
    const didPassStart = prevIdx > idx || idx === 0;
    cur.index = idx;

    if (didPassStart) {
      cur.laps = (cur.laps || 0) + 1;
      let bonus = Math.floor(gs.bet_ecoin * 4);
      if (cur.skill?.passive_type === "start_bonus_percent") {
        bonus = Math.floor(bonus * (1 + (cur.skill.passive_value || 15) / 100));
      }
      cur.cash = (cur.cash || 0) + bonus;

      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:start_bonus", {
        user_id: cur.user_id,
        name: cur.name,
        bonus,
        passed: prevIdx !== idx
      });

      if (idx === 0) {
        setTimeout(() => endTurn(room_id), 900);
        return;
      }
    }

    // ── Nội tại Reaper_Man: đứng cùng ô với đối thủ ────────────────────
    if (!cur.touch_tax_used) {
      const sameCellOthers = gs.players.filter(p => p.user_id !== cur.user_id && Number(p.index) === idx && !isSameTeam(gs, cur.user_id, p.user_id));
      for (const other of sameCellOthers) {
        if (cur.skill?.passive_type === "touch_tax_percent" && (other.cash || 0) > 0) {
          const amt = Math.floor(other.cash * (cur.skill.passive_value || 3) / 100);
          if (amt > 0) {
            other.cash -= amt;
            cur.cash += amt;
            cur.touch_tax_used = true;
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_passive_triggered", {
              user_id: cur.user_id, name: cur.name, target_user_id: other.user_id,
              passive_name: cur.skill.passive_name,
              message: `${cur.name} thu ${amt.toLocaleString()} từ ${other.name} (${cur.skill.passive_name})`,
            });
            emitGameStateSync(room_id);
            break;
          }
        } else if (other.skill?.passive_type === "touch_tax_percent" && (cur.cash || 0) > 0) {
          const amt = Math.floor(cur.cash * (other.skill.passive_value || 3) / 100);
          if (amt > 0) {
            cur.cash -= amt;
            other.cash += amt;
            cur.touch_tax_used = true;
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_passive_triggered", {
              user_id: other.user_id, name: other.name, target_user_id: cur.user_id,
              passive_name: other.skill.passive_name,
              message: `${other.name} thu ${amt.toLocaleString()} từ ${cur.name} (${other.skill.passive_name})`,
            });
            emitGameStateSync(room_id);
            break;
          }
        }
      }
    }

    // ── Bẫy Độc (Zombie_Villager) trên ô idx ────────────────────────────
    const trap = gs.traps?.[idx];
    if (trap && Number(trap.owner_user_id) !== Number(cur.user_id) && !isSameTeam(gs, cur.user_id, trap.owner_user_id)) {
      const trapLoss = Math.floor((cur.cash || 0) * (trap.percent || 10) / 100);
      if (trapLoss > 0) {
        cur.cash = Math.max(0, (cur.cash || 0) - trapLoss);
        const trapOwner = gs.players.find(p => Number(p.user_id) === Number(trap.owner_user_id));
        if (trapOwner) trapOwner.cash = (trapOwner.cash || 0) + Math.floor(trapLoss * 0.5);
      }
      delete gs.traps[idx];
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_skill_fx", {
        type: "poison_trap_hit", cell_index: idx, target_user_id: cur.user_id,
        owner_user_id: trap.owner_user_id, loss: trapLoss,
        message: `${cur.name} dẫm phải Bẫy Độc, mất ${trapLoss.toLocaleString()}!`,
      });
      checkZombieRevive(gs, room_id, cur);
      emitGameStateSync(room_id);
      emitCharSkillState(room_id);
    }

    // START / skill
    if (SKILL_CELLS.includes(idx)) {
      // Ô 9: cơ hội random
      if (idx === 9) {
        const skills = [
          { type: "move_plus_1", label: "Tiến thêm 1 ô" },
          { type: "move_plus_2", label: "Tiến thêm 2 ô" },
          { type: "move_plus_3", label: "Tiến thêm 3 ô" },
          { type: "teleport_safe_cell", label: "Đến ô an toàn gần nhất" },
          { type: "go_to_teacher", label: "Di chuyển tới ô Thầy giáo" },
          { type: "go_to_monster", label: "Di chuyển tới ô Quái vật" },
          { type: "extra_roll", label: "Nhận thêm 1 lượt tung" },
          { type: "bonus_money", label: "Nhận tiền thưởng" },
          { type: "buff_random_cell", label: "Tăng giá trị 1 ô đất ngẫu nhiên" },
          { type: "free_rent", label: "Miễn trả tiền thuê 1 lượt" },
          { type: "downgrade_enemy_cell", label: "Giảm giá trị 1 ô đất đối thủ" },
          { type: "send_enemy_back", label: "Đẩy đối thủ lùi 2 ô" },
        ];

        const picked = skills[Math.floor(Math.random() * skills.length)];

        // Move steps
        if (picked.type === "move_plus_1" || picked.type === "move_plus_2" || picked.type === "move_plus_3") {
          let steps = 1;
          if (picked.type === "move_plus_2") steps = 2;
          if (picked.type === "move_plus_3") steps = 3;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: picked.type,
            user_id: cur.user_id,
            name: cur.name,
            step: steps
          });
          // không end turn, chờ client gửi move_done tiếp
          const nextDest = (Number(cur.index || 0) + steps) % TOTAL_CELLS;
          gs._pendingMoveTarget = nextDest;
          if (cur.is_bot_controlled || socket.is_bot) {
            scheduleBotWalkAndMoveDone(room_id, cur, nextDest, steps);
          }
          return;
        }

        // Extra roll
        if (picked.type === "extra_roll") {
          gs.phase = "IDLE";
          gs._monsterAttackLock = false;
          cur.has_extra_roll = true;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "extra_roll",
            user_id: cur.user_id,
            name: cur.name
          });
          // giữ nguyên lượt hiện tại
          if (cur.is_bot_controlled || socket.is_bot) {
            scheduleBotTurn(room_id);
          }
          return;
        }

        // Free rent
        if (picked.type === "free_rent") {
          cur.free_rent_turns = (cur.free_rent_turns || 0) + 1;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "free_rent",
            user_id: cur.user_id,
            name: cur.name
          });
          setTimeout(() => endTurn(room_id), 900);
          return;
        }

        // Bonus money
        if (picked.type === "bonus_money") {
          const bonus = Math.floor(gs.bet_ecoin * 2);
          cur.cash = (cur.cash || 0) + bonus;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "bonus_money",
            user_id: cur.user_id,
            name: cur.name,
            amount: bonus
          });
          setTimeout(() => endTurn(room_id), 900);
          return;
        }

        // Buff random cell — Thăng cấp miễn phí (+1 Lv nếu < 3) hoặc tăng giá trị 20%
        if (picked.type === "buff_random_cell") {
          const ownedCells = Object.entries(gs.cellStates)
            .filter(([_, c]) => c.owner_user_id === cur.user_id);
          if (ownedCells.length > 0) {
            // Ưu tiên chọn ô chưa tối đa cấp (< 3) nếu có
            const upgradable = ownedCells.filter(([_, c]) => Number(c.level || 1) < MAX_CELL_LEVEL);
            const pool = upgradable.length > 0 ? upgradable : ownedCells;
            const [buffIdx, buffCell] = pool[Math.floor(Math.random() * pool.length)];
            const oldLevel = Number(buffCell.level || 1);
            let newLevel = oldLevel;
            if (oldLevel < MAX_CELL_LEVEL) {
              newLevel = oldLevel + 1;
              buffCell.level = newLevel;
              const addedVal = Math.floor((gs.build_cost || 0) * 0.8);
              buffCell.total_invested = Number(buffCell.total_invested || buffCell.build_cost || gs.build_cost) + addedVal;
              buffCell.build_cost = buffCell.total_invested;
            } else {
              buffCell.value_bonus_mult = +((buffCell.value_bonus_mult || 1) * 1.2).toFixed(2);
              buffCell.total_invested = Math.floor(Number(buffCell.total_invested || buffCell.build_cost || gs.build_cost) * 1.2);
              buffCell.build_cost = buffCell.total_invested;
            }
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
              type: "buff_random_cell",
              user_id: cur.user_id,
              name: cur.name,
              cell_index: Number(buffIdx),
              old_level: oldLevel,
              new_level: newLevel,
              total_invested: buffCell.total_invested,
              new_cost: buffCell.build_cost,
              value_bonus_mult: buffCell.value_bonus_mult || 1,
            });
          }
          setTimeout(() => endTurn(room_id), 1200);
          return;
        }

        // Teleport safe cell — dùng TOTAL_CELLS thay vì gs.boardPath
        if (picked.type === "teleport_safe_cell") {
          const safeCells = [];
          for (let i = 0; i < TOTAL_CELLS; i++) {
            if (!SKILL_CELLS.includes(i) && !gs.cellStates[i]) safeCells.push(i);
          }
          if (safeCells.length > 0) {
            const destIndex = safeCells[Math.floor(Math.random() * safeCells.length)];
            cur.index = destIndex;
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
              type: "teleport_safe_cell",
              user_id: cur.user_id,
              name: cur.name,
              dest_index: destIndex
            });
            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
              id: cur.socket_id,
              user_id: cur.user_id,
              index: destIndex,
              characterName: cur.name,
              skin: cur.skin || 1
            });
          }
          setTimeout(() => endTurn(room_id), 1200);
          return;
        }

        // Go to teacher (cell 18) — đi bộ từng bước
        if (picked.type === "go_to_teacher") {
          const targetIndex = 18;
          const steps = (targetIndex - cur.index + TOTAL_CELLS) % TOTAL_CELLS || TOTAL_CELLS;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "walk_to_cell",
            user_id: cur.user_id,
            name: cur.name,
            steps,
            dest_index: targetIndex
          });
          // không end turn, chờ client gửi move_done sau khi đi xong
          gs._pendingMoveTarget = targetIndex;
          if (cur.is_bot_controlled || socket.is_bot) {
            scheduleBotWalkAndMoveDone(room_id, cur, targetIndex, steps);
          }
          return;
        }

        // Go to monster (cell 28) — đi bộ từng bước
        if (picked.type === "go_to_monster") {
          const targetIndex = 28;
          const steps = (targetIndex - cur.index + TOTAL_CELLS) % TOTAL_CELLS || TOTAL_CELLS;
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
            type: "walk_to_cell",
            user_id: cur.user_id,
            name: cur.name,
            steps,
            dest_index: targetIndex
          });
          // không end turn, chờ client gửi move_done sau khi đi xong
          gs._pendingMoveTarget = targetIndex;
          if (cur.is_bot_controlled || socket.is_bot) {
            scheduleBotWalkAndMoveDone(room_id, cur, targetIndex, steps);
          }
          return;
        }

        // Downgrade enemy cell — Giáng 1 cấp nếu Lv > 1, hoặc giảm 20% giá trị nếu Lv 1
        if (picked.type === "downgrade_enemy_cell") {
          const enemies = gs.players.filter(p =>
            p.user_id !== cur.user_id && !isSameTeam(gs, cur.user_id, p.user_id)
          );
          if (enemies.length > 0) {
            const targetEnemy = enemies[Math.floor(Math.random() * enemies.length)];
            const enemyCells = Object.entries(gs.cellStates).filter(([_, c]) => c.owner_user_id === targetEnemy.user_id);
            if (enemyCells.length > 0) {
              const sorted = [...enemyCells].sort((a, b) => Number(b[1].level || 1) - Number(a[1].level || 1));
              const [cellIdx, cellData] = sorted[0];
              const oldLevel = Number(cellData.level || 1);
              let newLevel = oldLevel;
              if (oldLevel > 1) {
                newLevel = oldLevel - 1;
                cellData.level = newLevel;
                const dropVal = Math.floor((gs.build_cost || 0) * 0.8);
                cellData.total_invested = Math.max(
                  Math.floor((gs.build_cost || 0) * 0.8),
                  Number(cellData.total_invested || cellData.build_cost || gs.build_cost) - dropVal
                );
                cellData.build_cost = cellData.total_invested;
              } else {
                cellData.value_bonus_mult = +((cellData.value_bonus_mult || 1) * 0.8).toFixed(2);
                cellData.total_invested = Math.floor(Number(cellData.total_invested || cellData.build_cost || gs.build_cost) * 0.8);
                cellData.build_cost = cellData.total_invested;
              }
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
                type: "downgrade_enemy_cell",
                user_id: cur.user_id,
                name: cur.name,
                target_user_id: targetEnemy.user_id,
                target_name: targetEnemy.name,
                cell_index: Number(cellIdx),
                old_level: oldLevel,
                new_level: newLevel,
                total_invested: cellData.total_invested,
                new_cost: cellData.build_cost,
                value_bonus_mult: cellData.value_bonus_mult || 1,
              });
            }
          }
          setTimeout(() => endTurn(room_id), 1200);
          return;
        }

        // Send enemy back
        if (picked.type === "send_enemy_back") {
          const enemies = gs.players.filter(p =>
            p.user_id !== cur.user_id && !isSameTeam(gs, cur.user_id, p.user_id)
          );
          if (enemies.length > 0) {
            const targetEnemy = enemies[Math.floor(Math.random() * enemies.length)];
            const oldIdx = targetEnemy.index;
            const newIdx = (oldIdx - 2 + TOTAL_CELLS) % TOTAL_CELLS;
            targetEnemy.index = newIdx;

            // Kiểm tra đi qua START (lùi qua ô 0)
            const didPassStart = oldIdx < 2; // ô 0 hoặc 1 → lùi qua START
            if (didPassStart) {
              const bonus = Math.floor(gs.bet_ecoin * 4);
              targetEnemy.cash = (targetEnemy.cash || 0) + bonus;
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:start_bonus", {
                user_id: targetEnemy.user_id,
                name: targetEnemy.name,
                bonus,
                passed: true
              });
            }

            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:skill_event", {
              type: "send_enemy_back",
              user_id: cur.user_id,
              name: cur.name,
              target_user_id: targetEnemy.user_id,
              target_name: targetEnemy.name,
              dest_index: newIdx
            });

            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
              id: targetEnemy.socket_id,
              index: newIdx,
              characterName: targetEnemy.name,
              skin: targetEnemy.skin || 1,
              direction: "backward",
              steps: 2
            });
          }
          setTimeout(() => endTurn(room_id), 1200);
          return;
        }
      }

      // Ô 18: câu hỏi
      if (idx === 18) {
      gs.phase = "QUIZ";

      questionsService.getRandomQuestion()
        .then((result) => {
          if (!result.success || !result.question) {
            socket.emit("game:error", {
              message: result.message || "Không lấy được câu hỏi từ hệ thống"
            });
            gs.phase = "IDLE";
  gs._monsterAttackLock = false;
            setTimeout(() => endTurn(room_id), 500);
            return;
          }

          const question = result.question;

          const safeQuestion = {
            id: question.id,
            question: question.question,
            A: question.A,
            B: question.B,
            C: question.C,
            D: question.D
          };

          // Lưu câu hỏi vào game state để quiz_answer có thể kiểm tra
          gs.currentQuiz = {
            user_id: cur.user_id,
            question: { ...safeQuestion, correct: question.correct }
          };

          socket.emit("game:quiz_prompt", {
            cell_index: 18,
            question: safeQuestion
          });

          if (gs._quizTimer) clearTimeout(gs._quizTimer);

          gs._quizTimer = setTimeout(() => {
            if (gs.phase !== "QUIZ") return; // đã được xử lý rồi
            cur.wrong_quiz_count = (cur.wrong_quiz_count || 0) + 1;
            const lockedOut = cur.wrong_quiz_count >= 2;

            io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:quiz_result", {
              user_id: cur.user_id,
              correct: false,
              answer: null,
              timed_out: true,
              locked_out: lockedOut
            });

            if (lockedOut) {
              cur.index = 0;
              cur.wrong_quiz_count = 0;
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_teleported", {
                user_id: cur.user_id,
                name: cur.name,
                dest_index: 0,
                reason: "Hết giờ 2 lần liên tiếp"
              });
              io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
                id: cur.socket_id,
                index: 0,
                characterName: cur.name,
                skin: cur.skin || 1
              });
            } else {
              cur.must_answer_next = true;
            }

            gs.currentQuiz = null;
            gs._quizTimer = null;
            gs.phase = "IDLE";
  gs._monsterAttackLock = false;
            setTimeout(() => endTurn(room_id), 800);
          }, 15000);
        })
        .catch((err) => {
          console.error("Lỗi lấy câu hỏi từ DB:", err);
          socket.emit("game:error", {
            message: "Lỗi server khi lấy câu hỏi"
          });
          gs.phase = "IDLE";
  gs._monsterAttackLock = false;
          setTimeout(() => endTurn(room_id), 500);
        });

      return;
    }

    // Ô 28: quái vật phá tối đa 1-3 ô ngẫu nhiên (kể cả ô trống hoặc có tinh cầu)
    if (idx === 28) {
      if (gs._monsterAttackLock) return;
      gs._monsterAttackLock = true;

      // Random 1-3 ô bất kỳ (kể cả ô trống), bỏ qua ô skill
      const candidateIndexes = [];
      for (let i = 0; i < TOTAL_CELLS; i++) {
        if (!SKILL_CELLS.includes(i)) candidateIndexes.push(i);
      }

      if (candidateIndexes.length === 0) {
        gs._monsterAttackLock = false;
        setTimeout(() => endTurn(room_id), 800);
        return;
      }

      const destroyCount = Math.min(
        candidateIndexes.length,
        Math.floor(Math.random() * 3) + 1 // Random 1, 2 hoặc tối đa 3 ô
      );

      const shuffled = [...new Set(candidateIndexes)].sort(() => Math.random() - 0.5);
      const targetIndexes = shuffled.slice(0, destroyCount);
      console.log(`👹 [Cell 28] room=${room_id} destroyCount=${destroyCount} targets=`, targetIndexes);

      const targetDetails = targetIndexes.map(cellIndex => {
        const existing = gs.cellStates[cellIndex];
        if (!existing) {
          return { cell_index: cellIndex, had_planet: false, downgraded: false, new_level: 0 };
        }
        const lv = Number(existing.level || 1);
        if (lv >= 2) {
          const newLv = lv - 1;
          existing.level = newLv;
          const dropVal = Math.floor((gs.build_cost || 0) * 0.8);
          existing.total_invested = Math.max(
            Number(gs.build_cost || 0),
            Number(existing.total_invested || existing.build_cost || gs.build_cost) - dropVal
          );
          existing.build_cost = existing.total_invested;
          return {
            cell_index: cellIndex,
            had_planet: true,
            downgraded: true,
            new_level: newLv,
            planet_color: existing.planet_color,
            owner_user_id: existing.owner_user_id,
            total_invested: existing.total_invested,
          };
        }
        delete gs.cellStates[cellIndex];
        return { cell_index: cellIndex, had_planet: true, downgraded: false, new_level: 0 };
      });

      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:monster_target", {
        cell_indexes: targetIndexes,
        target_details: targetDetails
      });

      const effectDuration = 800 + targetDetails.length * 600 + 500;
      setTimeout(() => {
        targetDetails.forEach(detail => {
          io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_destroyed", {
            cell_index: detail.cell_index,
            had_planet: detail.had_planet,
            downgraded: !!detail.downgraded,
            new_level: detail.new_level || 0,
            planet_color: detail.planet_color || null,
            owner_user_id: detail.owner_user_id || null,
            total_invested: detail.total_invested || 0,
          });
        });
        setTimeout(() => endTurn(room_id), 700);
      }, effectDuration);

      return;
    }
    }

    // Ô trống => hỏi đặt Tinh cầu (Cấp 1 luôn mở; Cấp 2 mở khi qua vòng 1 HOẶC sở hữu >= 2 ô)
    if (!cell) {
      const lv1Cost = getPropertyActionCost(gs, cur, 1);
      const lv2Cost = lv1Cost + getPropertyActionCost(gs, cur, 2);
      const previewRent1 = computeCellRent(gs, idx, { level: 1, owner_user_id: cur.user_id }, 1, cur.user_id);
      const previewRent2 = computeCellRent(gs, idx, { level: 2, owner_user_id: cur.user_id }, 2, cur.user_id);
      const ownedCells = Object.values(gs.cellStates || {}).filter(
        c => Number(c.owner_user_id) === Number(cur.user_id)
      ).length;
      const lv2Unlocked = (cur.laps || 0) >= 1 || ownedCells >= 2;

      const buildPromptPayload = {
        mode: "build",
        cell_index: idx,
        build_cost: lv1Cost,
        lv1_cost: lv1Cost,
        lv2_cost: lv2Cost,
        lv1_rent: previewRent1.rent,
        lv2_rent: previewRent2.rent,
        lv2_unlocked: lv2Unlocked,
        lv2_unlock_reason: "Qua vòng 1 hoặc sở hữu 2 ô",
        laps: cur.laps || 0,
        owned_cells: ownedCells,
        player_cash: cur.cash || 0,
        planet_color: cur.planet_color,
        current_level: 0,
        target_level: 1,
        current_rent: 0,
        next_rent: previewRent1.rent,
        chain_len: previewRent1.chainLen,
        combo_bonus: previewRent1.comboBonusPercent,
        can_afford: (cur.cash || 0) >= lv1Cost,
        can_afford_lv2: lv2Unlocked && (cur.cash || 0) >= lv2Cost,
        time_limit: 15,
      };
      gs._pendingPrompt = { type: "build", user_id: cur.user_id, data: buildPromptPayload };
      socket.emit("game:build_prompt", buildPromptPayload);

      if (gs._buildTimer) {
        clearTimeout(gs._buildTimer);
        gs._buildTimer = null;
      }

      gs._buildTimer = setTimeout(() => {
        if (gs.phase === "RESOLVING") endTurn(room_id);
      }, 15500);

      return;
    }

    // Ô của mình => nếu đang Lv.1 thì hỏi NÂNG CẤP lên Lv.2 (tối đa)
    if (cell.owner_user_id === socket.user_id) {
      const curLevel = Number(cell.level || 1);
      if (curLevel < MAX_CELL_LEVEL) {
        const nextLevel = curLevel + 1;
        const upgradeCost = getPropertyActionCost(gs, cur, nextLevel);
        const curRentInfo = computeCellRent(gs, idx, cell, curLevel, cur.user_id);
        const nextRentInfo = computeCellRent(gs, idx, cell, nextLevel, cur.user_id);

        const upgradePromptPayload = {
          mode: "upgrade",
          cell_index: idx,
          build_cost: upgradeCost,
          lv1_cost: Number(cell.build_cost || getPropertyActionCost(gs, cur, 1)),
          lv2_cost: upgradeCost,
          lv1_rent: curRentInfo.rent,
          lv2_rent: nextRentInfo.rent,
          lv2_unlocked: true,
          player_cash: cur.cash || 0,
          planet_color: cur.planet_color,
          current_level: curLevel,
          target_level: nextLevel,
          current_rent: curRentInfo.rent,
          next_rent: nextRentInfo.rent,
          chain_len: nextRentInfo.chainLen,
          combo_bonus: nextRentInfo.comboBonusPercent,
          can_afford: (cur.cash || 0) >= upgradeCost,
          time_limit: 15,
        };
        gs._pendingPrompt = { type: "build", user_id: cur.user_id, data: upgradePromptPayload };
        socket.emit("game:build_prompt", upgradePromptPayload);

        if (gs._buildTimer) {
          clearTimeout(gs._buildTimer);
          gs._buildTimer = null;
        }
        gs._buildTimer = setTimeout(() => {
          if (gs.phase === "RESOLVING") endTurn(room_id);
        }, 15500);
        return;
      }

      // Đã đạt cấp tối đa (Lv.2 Có Cánh)
      setTimeout(() => endTurn(room_id), 450);
      return;
    }

    // Ô của đồng đội (team_2v2) => miễn thuê
    if (isSameTeam(gs, socket.user_id, cell.owner_user_id)) {
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:teammate_cell", {
        user_id:        socket.user_id,
        name:           cur.name,
        owner_user_id:  cell.owner_user_id,
        owner_name:     gs.players.find(p => Number(p.user_id) === Number(cell.owner_user_id))?.name || "?",
        cell_index:     idx,
      });
      setTimeout(() => endTurn(room_id), 900);
      return;
    }

    // Ô người khác => trả tiền thuê theo Cấp nhà + Combo chuỗi + Thuế
    const rentInfo = computeCellRent(gs, idx, cell);
    let rent = rentInfo.rent;
    const payer = gs.players.find(p => p.user_id === socket.user_id);
    const owner = gs.players.find(p => p.user_id === cell.owner_user_id);

    // Áp dụng nội tại & kỹ năng lên tiền thuê
    if (owner?.skill?.passive_type === "rent_bonus_percent") {
      rent = Math.floor(rent * (1 + (owner.skill.passive_value || 10) / 100));
    }
    if ((cell.weaken_turns || 0) > 0) {
      rent = Math.floor(rent * (1 - (cell.weaken_percent || 40) / 100));
    }
    if (payer?.skill?.passive_type === "rent_discount_percent") {
      rent = Math.floor(rent * (1 - (payer.skill.passive_value || 10) / 100));
    }
    if ((payer?.rent_shield_turns || 0) > 0) {
      rent = Math.floor(rent * 0.5);
      payer.rent_shield_turns = 0;
    }
    if ((payer?.cursed_turns || 0) > 0) {
      rent = Math.floor(rent * (1 + (payer.cursed_percent || 20) / 100));
      payer.cursed_turns = 0;
    }

    let actualRent = rent;
    let usedFreeRent = false;
    if (payer && payer.free_rent_turns > 0) {
      actualRent = 0;
      payer.free_rent_turns -= 1;
      usedFreeRent = true;
    }

    // Thần Giữ Của: hoàn lại toàn bộ tiền thuê
    if (payer && payer.rent_refund_pending) {
      payer.rent_refund_pending = false;
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit('game:skill_event', {
        type: 'rent_refunded',
        user_id: payer.user_id,
        name: payer.name,
        amount: actualRent
      });
      setTimeout(() => endTurn(room_id), 1200);
      return;
    }

    // Check if payer can afford the rent
    if (payer && (payer.cash || 0) < actualRent) {
      // Cannot afford - trigger bankruptcy resolution
      const debtPayload = {
        payer_user_id: socket.user_id,
        payer_name: payer.name,
        owner_user_id: cell.owner_user_id,
        owner_name: owner?.name || "?",
        cell_index: idx,
        required_rent: actualRent,
        current_cash: payer.cash || 0,
        planet_color: cell.planet_color,
      };
      gs._pendingPrompt = { type: "debt", user_id: payer.user_id, data: debtPayload };
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:rent_cannot_afford", debtPayload);
      if (payer.is_bot_controlled || socket.is_bot) {
        scheduleBotDebtDecision(room_id, payer, debtPayload);
      }
      return; // Don't end turn yet - wait for bankruptcy resolution
    }

    // Can afford - proceed with payment
    if (payer) {
      payer.cash = (payer.cash || 0) - actualRent;
      addCharEnergy(payer, 25);
    }
    if (owner) {
      owner.cash = (owner.cash || 0) + actualRent;
      addCharEnergy(owner, 15);
    }

    // Necromancer nội tại: hút 5% tiền thuê từ hệ thống
    gs.players.forEach(p => {
      if (p.user_id !== payer?.user_id && p.skill?.passive_type === "siphon_rent_percent" && actualRent > 0) {
        const siphon = Math.floor(actualRent * (p.skill.passive_value || 5) / 100);
        if (siphon > 0) p.cash = (p.cash || 0) + siphon;
      }
    });
    // Reaper_Man Dấu Ấn Tử Thần
    if (payer?.soul_marked_by && (payer?.soul_mark_turns || 0) > 0 && actualRent > 0) {
      const reaper = gs.players.find(p => Number(p.user_id) === Number(payer.soul_marked_by));
      if (reaper) {
        const markGain = Math.floor(actualRent * (payer.soul_mark_percent || 20) / 100);
        if (markGain > 0) reaper.cash = (reaper.cash || 0) + markGain;
      }
    }

    checkZombieRevive(gs, room_id, payer);
    emitCharSkillState(room_id);

    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:rent_paid", {
      payer_user_id: socket.user_id,
      payer_name: payer?.name || "?",
      owner_user_id: cell.owner_user_id,
      owner_name: owner?.name || "?",
      cell_index: idx,
      rent: actualRent,
      level: rentInfo.level,
      chain_len: rentInfo.chainLen,
      combo_bonus: rentInfo.comboBonusPercent,
      planet_color: cell.planet_color,
    });

    // ── LUẬT MỚI: THÂU TÓM (Buyout) nhà Lv1 / Lv2 sau khi trả xong tiền thuê ──
    const cellLv = Number(cell.level || 1);
    const buyoutCost = getBuyoutCost(gs, cell);
    const canBuyout =
      payer &&
      !usedFreeRent &&
      actualRent > 0 &&
      cellLv < MAX_CELL_LEVEL &&
      !(cell.protected_turns > 0) &&
      (payer.cash || 0) >= buyoutCost &&
      gs.players.some(p => Number(p.user_id) === Number(cell.owner_user_id));

    if (canBuyout) {
      const myRentPreview = computeCellRent(gs, idx, cell, cellLv, payer.user_id);
      if (gs._buildTimer) {
        clearTimeout(gs._buildTimer);
        gs._buildTimer = null;
      }
      setTimeout(() => {
        if (!gameStates[room_id] || gs.phase !== "RESOLVING") return;
        const buyoutPromptPayload = {
          mode: "buyout",
          cell_index: idx,
          build_cost: buyoutCost,
          planet_color: payer.planet_color,
          owner_planet_color: cell.planet_color,
          owner_name: owner?.name || "?",
          current_level: cellLv,
          target_level: cellLv,
          current_rent: rentInfo.rent,
          next_rent: myRentPreview.rent,
          chain_len: myRentPreview.chainLen,
          combo_bonus: myRentPreview.comboBonusPercent,
          can_afford: true,
          time_limit: 15,
        };
        gs._pendingPrompt = { type: "build", user_id: payer.user_id, data: buyoutPromptPayload };
        socket.emit("game:build_prompt", buyoutPromptPayload);
      }, 900);

      gs._buildTimer = setTimeout(() => {
        if (gs.phase === "RESOLVING") endTurn(room_id);
      }, 16500);
      return;
    }

    setTimeout(() => endTurn(room_id), 1500);
  });

  // ── GAME BUILD RESPONSE ──────────────────────────────────────────
  socket.on("game:build_response", ({ room_id, cell_index, accept, level = 1 }) => {
    const gs = gameStates[room_id];
    if (!gs || gs.phase !== "RESOLVING") return;

    if (gs._buildTimer) {
      clearTimeout(gs._buildTimer);
      gs._buildTimer = null;
    }

    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || cur.user_id !== socket.user_id) return;
    gs._pendingPrompt = null;

    const idx = Number(cell_index);

    if (accept) {
      const existing = gs.cellStates[idx];

      // ── TRƯỜNG HỢP 1: MUA MỚI CẤP 1 HOẶC ĐẶT THẲNG CẤP 2 (khi đã mở khóa) ──
      if (!existing) {
        const ownedCells = Object.values(gs.cellStates || {}).filter(
          c => Number(c.owner_user_id) === Number(cur.user_id)
        ).length;
        const lv2Unlocked = (cur.laps || 0) >= 1 || ownedCells >= 2;
        const requestedLv = Number(level) === 2 ? 2 : 1;
        if (requestedLv === 2 && !lv2Unlocked) {
          socket.emit("game:error", { message: "Cần qua vòng 1 hoặc sở hữu 2 ô để đặt Tinh cầu cấp 2!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        const lv1Cost = getPropertyActionCost(gs, cur, 1);
        const actualBuildCost = requestedLv === 2
          ? (lv1Cost + getPropertyActionCost(gs, cur, 2))
          : lv1Cost;
        if ((cur.cursed_turns || 0) > 0) cur.cursed_turns = 0;

        if ((cur.cash || 0) < actualBuildCost) {
          socket.emit("game:error", { message: "Không đủ tiền để đặt tinh cầu!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        cur.cash -= actualBuildCost;
        addCharEnergy(cur, requestedLv === 2 ? 25 : 15);

        gs.cellStates[idx] = {
          owner_user_id: socket.user_id,
          planet_color: cur.planet_color,
          build_cost: actualBuildCost,
          total_invested: actualBuildCost,
          level: requestedLv,
        };

        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_built", {
          mode: "build",
          is_upgrade: false,
          is_buyout: false,
          cell_index: idx,
          owner_user_id: socket.user_id,
          owner_name: cur.name,
          planet_color: cur.planet_color,
          build_cost: actualBuildCost,
          total_invested: actualBuildCost,
          level: requestedLv,
        });
        emitCharSkillState(room_id);
      }
      // ── TRƯỜNG HỢP 2: NÂNG CẤP NHÀ CỦA MÌNH (LV1 -> LV2 -> LV3) ────
      else if (Number(existing.owner_user_id) === Number(socket.user_id)) {
        const curLv = Number(existing.level || 1);
        if (curLv >= MAX_CELL_LEVEL) {
          socket.emit("game:error", { message: "Tinh cầu đã đạt cấp tối đa (Lv.2)!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }
        const nextLv = curLv + 1;
        const upgradeCost = getPropertyActionCost(gs, cur, nextLv);
        if ((cur.cursed_turns || 0) > 0) cur.cursed_turns = 0;

        if ((cur.cash || 0) < upgradeCost) {
          socket.emit("game:error", { message: "Không đủ tiền để nâng cấp tinh cầu!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        cur.cash -= upgradeCost;
        addCharEnergy(cur, 20);

        const newTotalInvested = Number(existing.total_invested || existing.build_cost || gs.build_cost) + upgradeCost;
        existing.level = nextLv;
        existing.total_invested = newTotalInvested;
        existing.build_cost = newTotalInvested;

        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_built", {
          mode: "upgrade",
          is_upgrade: true,
          is_buyout: false,
          cell_index: idx,
          owner_user_id: socket.user_id,
          owner_name: cur.name,
          planet_color: cur.planet_color,
          build_cost: upgradeCost,
          total_invested: newTotalInvested,
          level: nextLv,
          previous_level: curLv,
        });
        emitCharSkillState(room_id);
      }
      // ── TRƯỜNG HỢP 3: THÂU TÓM NHÀ ĐỐI THỦ (LV1 / LV2) ───────────
      else {
        const prevOwnerId = existing.owner_user_id;
        const cellLv = Number(existing.level || 1);
        if (isSameTeam(gs, socket.user_id, prevOwnerId) || cellLv >= MAX_CELL_LEVEL || (existing.protected_turns || 0) > 0) {
          socket.emit("game:error", { message: "Không thể thâu tóm tinh cầu này!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        const buyoutCost = getBuyoutCost(gs, existing);
        if ((cur.cash || 0) < buyoutCost) {
          socket.emit("game:error", { message: "Không đủ tiền để thâu tóm tinh cầu!" });
          setTimeout(() => endTurn(room_id), 400);
          return;
        }

        const prevOwner = gs.players.find(p => Number(p.user_id) === Number(prevOwnerId));
        cur.cash -= buyoutCost;
        if (prevOwner) {
          prevOwner.cash = (prevOwner.cash || 0) + buyoutCost;
        }
        addCharEnergy(cur, 20);

        existing.owner_user_id = socket.user_id;
        existing.planet_color = cur.planet_color;
        existing.total_invested = buyoutCost;
        existing.build_cost = buyoutCost;
        existing.rent_multiplier = 1;
        delete existing._boost_turns_left;
        delete existing.tax_multiplier;
        delete existing.tax_multiplier_active;

        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_built", {
          mode: "buyout",
          is_upgrade: false,
          is_buyout: true,
          cell_index: idx,
          owner_user_id: socket.user_id,
          owner_name: cur.name,
          previous_owner_id: prevOwnerId,
          previous_owner_name: prevOwner?.name || "?",
          planet_color: cur.planet_color,
          build_cost: buyoutCost,
          total_invested: buyoutCost,
          level: cellLv,
        });
        emitCharSkillState(room_id);
      }
    }

    setTimeout(() => endTurn(room_id), 600);
  });

  socket.on("game:quiz_answer", ({ room_id, answer }) => {
    const gs = gameStates[room_id];
    if (!gs || gs.phase !== "QUIZ") return;
    const cur = getCurrentTurnPlayer(room_id);
    if (!cur || cur.user_id !== socket.user_id) return;
    gs._pendingPrompt = null;

    const quizData = gs.currentQuiz;
    if (!quizData || quizData.user_id !== cur.user_id) return;

    if (gs._quizTimer) {
      clearTimeout(gs._quizTimer);
      gs._quizTimer = null;
    }

    const isCorrect = (answer === quizData.question.correct);
    if (isCorrect) {
      cur.wrong_quiz_count = 0;
      const reward = Math.floor(gs.bet_ecoin * 0.2);
      cur.cash = (cur.cash || 0) + reward;

      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:quiz_result", {
        user_id: cur.user_id,
        correct: true,
        answer,
        reward
      });

      gs.phase = "IDLE";
  gs._monsterAttackLock = false;
      gs.currentQuiz = null;
      // Giữ lượt hiện tại
      setTimeout(() => {
        io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:turn_changed", {
          current_turn: cur.socket_id,
          current_turn_user_id: cur.user_id,
          user_id: cur.user_id,
          name: cur.name,
          turn_order: cur.turn_order,
          planet_color: cur.planet_color,
          turn_number: gs.turn_number,
          turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
        });
        if (cur.is_bot_controlled) {
          scheduleBotTurn(room_id);
        } else {
          startTurnAfkTimer(room_id, TURN_AFK_TIMEOUT_MS);
        }
      }, 200);
      return;
    }

    // Sai câu hỏi: bắt trả lời tiếp lượt sau (không được tung)
    cur.wrong_quiz_count = (cur.wrong_quiz_count || 0) + 1;
    const isLockedOut = cur.wrong_quiz_count >= 2;
    if (isLockedOut) {
      cur.index = 0;
      cur.must_answer_next = false;
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_teleported", {
        user_id: cur.user_id,
        name: cur.name,
        dest_index: 0,
        reason: "Thua 2 lần câu hỏi liên tiếp"
      });
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("playerMoved", {
        id: cur.socket_id,
        index: 0,
        characterName: cur.name,
        skin: cur.skin || 1
      });
    } else {
      cur.must_answer_next = true;
    }
    cur.no_roll_next = false; // dùng cho các tình huống khác
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:quiz_result", {
      user_id: cur.user_id,
      correct: false,
      answer,
    });

    gs.phase = "IDLE";
  gs._monsterAttackLock = false;
    gs.currentQuiz = null;
    setTimeout(() => endTurn(room_id), 800);
  });

  // ── GAME SELL AND PAY RENT (atomic, không cho âm tiền) ──────────
  socket.on("game:sell_and_pay_rent", async ({ room_id, seller_user_id, buyer_user_id, cells_to_sell, total_sell_price, required_rent, cash_before }) => {
    const gs = gameStates[room_id];
    if (!gs) return;
    gs._pendingPrompt = null;

    const seller = gs.players.find(p => p.user_id === seller_user_id);
    const buyer  = gs.players.find(p => p.user_id === buyer_user_id);
    if (!seller) return;

    // Validate: tổng tiền sau khi bán phải đủ trả
    const sellerCash = seller.cash || 0;
    const totalAvailable = sellerCash + total_sell_price;
    if (totalAvailable < required_rent) {
      // Không đủ dù bán hết — phá sản
      gs.players = gs.players.filter(p => p.user_id !== seller_user_id);
      Object.keys(gs.cellStates).forEach(ci => {
        if (gs.cellStates[ci].owner_user_id === seller_user_id) delete gs.cellStates[ci];
      });
      io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bankruptcy", { user_id: seller_user_id });
      if (gs.players.length <= 1) {
        const allIds = [seller_user_id, ...gs.players.map(p => p.user_id)];
        await handleGameOver(room_id, gs, allIds);
      } else {
        setTimeout(() => endTurn(room_id), 2000);
      }
      return;
    }

    // Xóa các ô đã bán
    const soldIndexes = [];
    cells_to_sell.forEach(({ cell_index }) => {
      delete gs.cellStates[cell_index];
      soldIndexes.push(cell_index);
    });

    // Tính tiền sau giao dịch — không âm
    const sellerCashAfter = Math.max(0, sellerCash + total_sell_price - required_rent);
    const buyerCashAfter  = (buyer?.cash || 0) + required_rent;

    seller.cash = sellerCashAfter;
    if (buyer) buyer.cash = buyerCashAfter;

    // Broadcast cho tất cả
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_sold", {
      cell_indexes: soldIndexes,
      cell_index: soldIndexes[0], // backward compat
      seller_user_id,
      seller_name: seller.name,
      buyer_user_id,
      buyer_name: buyer?.name || "?",
      total_sell_price,
      rent_paid: required_rent,
      seller_cash_after: sellerCashAfter,
      buyer_cash_after: buyerCashAfter
    });

    if (gs._sellEndTimer) clearTimeout(gs._sellEndTimer);
    gs._sellEndTimer = setTimeout(() => {
      gs._sellEndTimer = null;
      endTurn(room_id);
    }, 1200);
  });

  // ── GAME CELL SOLD (BANKRUPTCY RESOLUTION) ──────────────────────
  // Client có thể gửi nhiều lần (bán nhiều ô). Tiền thuê chỉ trả 1 lần ở lần đầu tiên.
  socket.on("game:cell_sold", ({ room_id, cell_index, seller_user_id, buyer_user_id, sell_price, rent_paid }) => {
    const gs = gameStates[room_id];
    if (!gs) return;

    // Remove cell from cellStates
    delete gs.cellStates[cell_index];

    const seller = gs.players.find(p => p.user_id === seller_user_id);
    const buyer  = gs.players.find(p => p.user_id === buyer_user_id);

    // Tiền thuê chỉ trả 1 lần — dùng flag trên gs để track
    const rentKey = `_rentPaid_${seller_user_id}_${buyer_user_id}`;
    const alreadyPaidRent = !!gs[rentKey];

    if (seller) seller.cash = (seller.cash || 0) + sell_price - (alreadyPaidRent ? 0 : rent_paid);
    if (buyer)  buyer.cash  = (buyer.cash  || 0) + (alreadyPaidRent ? 0 : rent_paid);

    if (!alreadyPaidRent) gs[rentKey] = true;

    // Broadcast
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:cell_sold", {
      cell_index,
      seller_user_id,
      buyer_user_id,
      sell_price,
      rent_paid: alreadyPaidRent ? 0 : rent_paid
    });

    // Xóa flag sau 3s (đủ thời gian cho tất cả ô được bán trong 1 lượt)
    if (!alreadyPaidRent) {
      setTimeout(() => { delete gs[rentKey]; }, 3000);
    }

    // Kết thúc lượt sau khi xử lý xong
    if (gs._sellEndTimer) clearTimeout(gs._sellEndTimer);
    gs._sellEndTimer = setTimeout(() => {
      gs._sellEndTimer = null;
      endTurn(room_id);
    }, 1200);
  });

  // ── GAME BANKRUPTCY ─────────────────────────────────────────────
  socket.on("game:bankruptcy", async ({ room_id, user_id }) => {
    const gs = gameStates[room_id];
    if (!gs) return;

    // Lưu tất cả player IDs trước khi xóa
    const allPlayerIds = gs.players.map(p => p.user_id);

    // Remove bankrupt player
    gs.players = gs.players.filter(p => p.user_id !== user_id);

    // Remove all cells owned by bankrupt player
    Object.keys(gs.cellStates).forEach(cellIndex => {
      if (gs.cellStates[cellIndex].owner_user_id === user_id) {
        delete gs.cellStates[cellIndex];
      }
    });

    // Broadcast bankruptcy
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:bankruptcy", {
      user_id
    });

    // Check if game should end (only 1 player left)
    if (gs.players.length <= 1) {
      await handleGameOver(room_id, gs, allPlayerIds);
      return;
    }

    // Continue with remaining players
    setTimeout(() => endTurn(room_id), 2000);
  });
  } // end registerGameplayOnSocket
  _registerGameplayOnSocket = registerGameplayOnSocket;
  registerGameplayOnSocket(socket);

  // ── GAME SURRENDER (đầu hàng chủ động) ─────────────────────────
  socket.on("game:surrender", async ({ room_id, user_id }) => {
    const gs = gameStates[room_id];
    if (!gs) return;

    const surrenderingPlayer = gs.players.find(p => Number(p.user_id) === Number(user_id));
    if (!surrenderingPlayer) return;

    const allPlayerIds = gs.players.map(p => p.user_id);
    const isTeam2v2    = gs.match_mode === "team_2v2";

    // Xóa nhà của người đầu hàng
    Object.keys(gs.cellStates).forEach(ci => {
      if (Number(gs.cellStates[ci].owner_user_id) === Number(user_id)) {
        delete gs.cellStates[ci];
      }
    });

    // Xóa player khỏi danh sách
    gs.players = gs.players.filter(p => Number(p.user_id) !== Number(user_id));

    // Broadcast: người này đầu hàng
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_surrendered", {
      user_id:  Number(user_id),
      name:     surrenderingPlayer.name,
      is_team:  isTeam2v2,
      team_id:  surrenderingPlayer.team_id ?? null,
    });

    if (isTeam2v2) {
      // Team 2v2: kiểm tra xem cả team đã thua chưa
      const remainingByTeam = {};
      gs.players.forEach(p => {
        const tid = p.team_id ?? "none";
        remainingByTeam[tid] = (remainingByTeam[tid] || 0) + 1;
      });
      const teamsLeft = Object.keys(remainingByTeam).length;

      if (teamsLeft <= 1) {
        // Chỉ còn 1 team → game over
        await handleGameOver(room_id, gs, allPlayerIds);
      } else {
        // Đồng đội vẫn còn → tiếp tục
        // Điều chỉnh turn_index nếu cần
        if (gs.current_turn_index >= gs.players.length) {
          gs.current_turn_index = 0;
        }
        setTimeout(() => endTurn(room_id), 2000);
      }
    } else {
      // Solo: nếu còn ≥ 2 người thì tiếp tục, còn 1 người thì game over
      if (gs.players.length <= 1) {
        await handleGameOver(room_id, gs, allPlayerIds);
      } else {
        if (gs.current_turn_index >= gs.players.length) {
          gs.current_turn_index = 0;
        }
        setTimeout(() => endTurn(room_id), 2000);
      }
    }
  });

  // ── LEAVE / DISCONNECT ───────────────────────────────────────────
  socket.on("room:leave", async () => { await handleLeaveRoom(socket); });
  socket.on("disconnect", async () => {
    logger.info("SOCKET", `Client disconnected`, { sid: socket.id, uid: socket.user_id });

    // Rời Lab nếu đang ở Lab
    if (socket.lab_room_id) {
      handleLabLeave(socket);
    }

    await handleLeaveRoom(socket);
    delete players[socket.id];
    io.emit("playerDisconnected", socket.id);

    const uid = Number(socket.user_id);
    securityService.clearSocketRate(socket.id);
    if (onlineUserSockets.has(uid)) {
      onlineUserSockets.get(uid).delete(socket.id);
      if (onlineUserSockets.get(uid).size === 0) {
        onlineUserSockets.delete(uid);
      }
    }

    // Nếu đang trong ván đấu → kích hoạt đếm ngược Bot AI tiếp quản
    handlePlayerDisconnectInActiveGame(socket);
  });

  // ── LAB ROOMS ────────────────────────────────────────────────────
  // Mỗi lab room chứa tối đa MAX_LAB_SLOTS người, mỗi người 1 spot
  // không trùng nhau. Khi full tự tạo lab mới.

  socket.on("lab:join", (data) => {
    const user_id  = socket.user_id;
    const name     = data?.name     || socket.player_name || "Player";
    const charName = data?.charName || "Dark_Oracle";
    const skin     = data?.skin     || 1;

    // Tìm lab có chỗ trống (chưa full)
    let labId = null;
    for (const [lid, lab] of labRooms.entries()) {
      if (lab.members.size < MAX_LAB_SLOTS) { labId = lid; break; }
    }

    // Không có lab trống → tạo lab mới
    if (!labId) {
      labId = `lab_${++labRoomCounter}`;
      labRooms.set(labId, { members: new Map() });
    }

    const lab = labRooms.get(labId);

    // Nếu user đã ở lab khác → rời trước
    if (socket.lab_room_id && socket.lab_room_id !== labId) {
      handleLabLeave(socket);
    }

    // Chọn spot_index chưa bị dùng
    const usedSpots = new Set([...lab.members.values()].map(m => m.spot_index));
    let spot_index = 0;
    while (usedSpots.has(spot_index)) spot_index++;

    // Lưu vào lab
    lab.members.set(user_id, { user_id, name, charName, skin, spot_index, socket_id: socket.id });
    socket.lab_room_id = labId;
    socket.join(`lab_${labId}`);

    // Gửi cho chính mình: danh sách đầy đủ + spot của mình
    socket.emit("lab:joined", {
      lab_id:     labId,
      spot_index,
      members:    labMemberList(lab),
    });

    // Báo cho người khác trong lab: có người mới
    socket.to(`lab_${labId}`).emit("lab:member_joined", {
      user_id, name, charName, skin, spot_index,
    });

    logger.info("LAB", `${name} joined ${labId}`, { spot: spot_index, members: lab.members.size });
  });

  socket.on("lab:leave", () => { handleLabLeave(socket); });
});

// ===== ROUTES =====
app.get("/",           (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.post("/register",  async (req, res) => res.json(await userService.register(req.body.username, req.body.email, req.body.password)));
app.post("/login", async (req, res) => {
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
app.get("/auth/me", async (req, res) => {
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
app.get("/characters", async (req, res) => {
  try { res.json(await characterService.getCharacters()); }
  catch { res.status(500).json({ success: false, message: "Server error" }); }
});
app.post("/create-character", async (req, res) => {
  try {
    const { user_id, character_id, name } = req.body;
    if (!user_id || !character_id || !name) return res.json({ success: false, message: "Thiếu dữ liệu" });
    res.json(await characterService.createCharacter(user_id, character_id, name));
  } catch { res.status(500).json({ success: false, message: "Server error" }); }
});
app.post("/rooms/create", async (req, res) => {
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
app.get("/rooms", async (req, res) => {
  try { res.json(await roomService.getVisibleRooms(req.query.room_type)); }
  catch { res.status(500).json({ success: false, message: "Server error" }); }
});

// Kiểm tra xem user có đang trong ván đấu nào không (dùng cho reconnect)
app.get("/api/active-game", async (req, res) => {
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
app.post("/rooms/:id/verify-password", async (req, res) => {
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
app.post("/api/security/report", (req, res) => securityService.handleClientReport(req, res));
app.get("/api/assets/npc-config", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, npcs: assetUploadService.getNpcConfig() });
});
app.get("/api/assets/map-config", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const roomId = Number(req.query.room_id);
  const liveGs = roomId ? gameStates[roomId] : null;
  // Nếu phòng đang trong trận → luôn trả đúng bản đồ snapshot của trận đó (an toàn khi F5 reconnect)
  const activeMap = liveGs?.map_config || assetUploadService.getActiveMapConfig();
  res.json({ success: true, active_map: activeMap, from_match_snapshot: !!liveGs?.map_config });
});
app.get("/api/assets/lobby-config", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, lobby: assetUploadService.getActiveLobbyConfig() });
});
app.get("/api/assets/scene-config/:sceneType", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const cfg = assetUploadService.getActiveSceneConfig(req.params.sceneType);
  if (!cfg) return res.status(404).json({ success: false, message: "Invalid sceneType" });
  res.json({ success: true, scene: cfg });
});

// ── PUBLIC AUDIO CONFIG (Cấu hình nhạc nền & SFX từ MySQL audio_settings) ─
app.get("/api/audio-config", async (req, res) => {
  try {
    res.json(await audioConfigService.listTracks());
  } catch (err) {
    res.status(500).json({ success: false, tracks: [] });
  }
});

// ── PUBLIC WEATHER EFFECT CONFIG (Tuyết rơi / Hoa đào toàn game) ─
app.get("/api/weather-config", async (req, res) => {
  try {
    res.json(await weatherConfigService.getConfig());
  } catch (err) {
    res.json({ success: true, mode: "snow", density: 48 });
  }
});

// ── PUBLIC 3D DICE & ARCADE BUTTON CONFIG ────────────────────────
app.get("/api/dice-config", async (_req, res) => {
  try {
    res.json(await diceConfigService.getConfig());
  } catch {
    res.json({ success: true, dice_skin: "ruby" });
  }
});

// ── THÔNG BÁO CHẠY CHỮ CHAT THẾ GIỚI (ADMIN BROADCAST) ──────────────
const DEFAULT_WORLD_ANNOUNCEMENT = "🔥 [HỆ THỐNG] CHÀO MỪNG ĐẾN VỚI CHAT THẾ GIỚI — CỜ TỶ PHÚ ONLINE • GIAO LƯU VĂN MINH & CHÚC BẠN CHƠI VUI! 🔥";
app.get("/api/world-announcement", async (_req, res) => {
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
app.post("/api/demo/start-match", async (req, res) => {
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

app.post("/api/demo/toggle-afk", (req, res) => {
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

// ── PAYOS REAL-MONEY TOP-UP & WEBHOOK ──────────────────────────
app.get("/api/payment/packages", async (req, res) => {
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

app.post("/api/payment/create", async (req, res) => {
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

app.get("/api/payment/status/:orderCode", async (req, res) => {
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
app.post("/api/payment/payos-webhook", handlePayosWebhookRoute);
app.post("/api/payment/webhook/payos", handlePayosWebhookRoute);

// ── PLAYER SUPPORT CENTER (TIER 0 AI + TIER 1 DIAGNOSTICS + TIER 2 TICKETS) ─
const getSupportAuthUser = (req) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return null;
  try { return jwt.verify(token, SECRET); } catch { return null; }
};

app.get("/api/support/diagnostics", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try { res.json(await supportService.runDiagnostics(u.id)); }
  catch (err) { res.status(500).json({ success: false, message: "Lỗi chẩn đoán hệ thống" }); }
});

app.post("/api/support/ai-ask", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try { res.json(await supportService.askSupportAI(u.id, req.body?.question)); }
  catch (err) { res.status(500).json({ success: false, message: "Lỗi trợ lý AI" }); }
});

app.get("/api/support/tickets", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try { res.json(await supportService.listUserTickets(u.id)); }
  catch (err) { res.status(500).json({ success: false, message: "Lỗi tải danh sách phiếu" }); }
});

app.post("/api/support/tickets", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await supportService.createTicket(u.id, req.body || {});
    res.status(r.success ? 201 : 400).json(r);
  } catch (err) {
    res.status(500).json({ success: false, message: "Lỗi tạo phiếu hỗ trợ" });
  }
});

app.get("/api/support/tickets/:id", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try { res.json(await supportService.getTicketDetail(req.params.id, { userId: u.id, isAdmin: false })); }
  catch (err) { res.status(500).json({ success: false, message: "Lỗi tải chi tiết phiếu" }); }
});

app.post("/api/support/tickets/:id/reply", async (req, res) => {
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

app.post("/api/support/tickets/:id/rate", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    const r = await supportService.rateTicket(req.params.id, u.id, req.body || {});
    res.status(r.success ? 200 : 400).json(r);
  } catch (err) {
    res.status(500).json({ success: false, message: "Lỗi gửi đánh giá CSAT" });
  }
});

// ── ADMIN DASHBOARD API & SECRET PORTAL ─────────────────────────
const RAW_ADMIN_PATH = String(process.env.ADMIN_SECRET_PATH || "/ops-9x7k2m").trim();
const ADMIN_SECRET_PATH = RAW_ADMIN_PATH.startsWith("/") ? RAW_ADMIN_PATH.replace(/\/+$/, "") || "/ops-9x7k2m" : `/${RAW_ADMIN_PATH}`;
const ADMIN_ALLOWED_IPS = String(process.env.ADMIN_ALLOWED_IPS || "")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

function requireAdminIpAllowlist(req, res, next) {
  if (!ADMIN_ALLOWED_IPS.length) return next();
  const ip = extractClientIp(req);
  const normalized = ip.replace(/^::ffff:/, "");
  if (ADMIN_ALLOWED_IPS.includes(ip) || ADMIN_ALLOWED_IPS.includes(normalized)) {
    return next();
  }
  logger.warn("SOC", "Admin IP not in allowlist", { ip, path: req.path });
  securityService.recordEvent({
    ip_address: ip,
    user_agent: extractUserAgent(req),
    event_type: "ADMIN_IP_DENIED",
    severity: "HIGH",
    risk_score: 70,
    endpoint: req.path,
  }).catch(() => {});
  return res.status(404).type("text/plain").send(`Cannot ${req.method} ${req.path}`);
}

app.use("/api/vip", createVipRouter());
app.use("/api/admin", requireAdminIpAllowlist, createAdminRouter({ io, gameStates, onlineUserSockets, clearRoomBotTimers }));
app.get(ADMIN_SECRET_PATH, requireAdminIpAllowlist, (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader(
    "Set-Cookie",
    `${ADMIN_GATE_COOKIE}=${ADMIN_GATE_TOKEN}; Path=/src/admin; HttpOnly; SameSite=Strict`
  );
  res.sendFile(path.join(__dirname, "admin.html"));
});

server.on("error", (err) => {
  if (err?.code === "EADDRINUSE") {
    logger.err("BOOT", "Port 3000 is already in use — stop the existing Node process before starting again");
    process.exit(1);
  }
  logger.err("BOOT", "HTTP server error", err);
});

server.listen(3000, "0.0.0.0", async () => {
  logger.banner({ name: "COTYPHU SERVER", host: "0.0.0.0", port: 3000 });
  logger.info("ADMIN", `Secret portal active`, {
    path: ADMIN_SECRET_PATH,
    ipLock: ADMIN_ALLOWED_IPS.length ? ADMIN_ALLOWED_IPS.join(",") : "off",
  });
  startChatCleanupJob();

  // Kiểm tra kết nối MySQL 1 lần duy nhất trước khi chạy các tác vụ khởi tạo schema
  try {
    await db.query("SELECT 1");
    logger.ok("MYSQL", "Database connection pool ready");
  } catch (err) {
    logger.err("MYSQL", "Database unavailable on startup — skipping schema sync", err);
    systemConsoleService.log({
      category: "SYSTEM",
      level: "ERR",
      action: "MYSQL_OFFLINE",
      detail: logger.formatError(err),
    });
    return;
  }

  await Promise.allSettled([
    ensureAvatarTables(),
    adminRepo.ensureAdminSchema(),
    securityService.init(),
    payosService.ensurePaymentSchema(),
    audioConfigService.ensureAudioSchema(),
    weatherConfigService.ensureWeatherSchema(),
    diceConfigService.ensureDiceSchema(),
    supportService.ensureSupportSchema(),
    rankingService.ensureRankingSchema(),
    labService.ensureLabSchema(),
    vipService.ensureVipSchema(),
  ]);

  // ── Dọn dẹp các phòng bị kẹt khi server restart ──────────────
  db.query(
    `UPDATE rooms SET room_status = 'finished', updated_at = NOW()
     WHERE room_status = 'playing'`
  ).then(([r]) => {
    if (r.affectedRows > 0) {
      logger.info("ROOM", `Recovered ${r.affectedRows} stale 'playing' room(s) -> 'finished'`);
    }
  }).catch(err => logger.err("ROOM", "Startup room cleanup failed", err));

  // ── Đảm bảo bảng game_results tồn tại ────────────────────────
  db.query(`
    CREATE TABLE IF NOT EXISTS game_results (
      id             INT AUTO_INCREMENT PRIMARY KEY,
      room_id        INT          NOT NULL,
      match_mode     VARCHAR(20)  NOT NULL DEFAULT 'solo_4',
      bet_ecoin      INT          NOT NULL DEFAULT 0,
      winner_id      INT          NOT NULL,
      winner_name    VARCHAR(100) NOT NULL,
      win_amount     INT          NOT NULL DEFAULT 0,
      all_player_ids JSON         NOT NULL,
      winner_team_ids JSON        NULL,
      played_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_room   (room_id),
      INDEX idx_winner (winner_id),
      INDEX idx_played (played_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `).then(() => logger.ok("MYSQL", "Verified table: game_results"))
    .catch(err => logger.err("MYSQL", "Verify table game_results failed", err));
});
app.get("/characters/skills", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT cs.*, c.name AS character_name FROM character_skills cs JOIN characters c ON c.id = cs.character_id ORDER BY cs.character_id"
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("GET /characters/skills error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.get("/tarots", async (req, res) => {
  try {
    const result = await tarotService.getAllTarots();
    res.json(result);
  } catch (err) {
    console.error("GET /tarots error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

app.get("/users/:userId/tarots/active", async (req, res) => {
  try {
    const result = await tarotService.getActiveTarot(Number(req.params.userId));
    if (result?.success && Array.isArray(result.active_tarots)) {
      const d = await getUserTarotLevels(Number(req.params.userId));
      const lv = d?.levels || {};
      result.active_tarots = result.active_tarots.map(t => {
        const level = Number(lv[t.id]) >= 2 ? 2 : 1;
        return { ...t, level, cooldown_seconds: tarotCooldownFor(t.id, level, t.cooldown_seconds) };
      });
    }
    res.json(result);
  } catch (err) {
    console.error("GET active tarots error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

app.post("/users/:userId/tarots/active", async (req, res) => {
  try {
    const result = await tarotService.saveActiveTarot(
      Number(req.params.userId),
      req.body.tarotIds
    );
    res.json(result);
  } catch (err) {
    console.error("POST active tarots error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// ══════════════════════════════════════════════════════════════════
//  MỞ RƯƠNG QUÀ SAU TRẬN ĐẤU (1 trong 3 rương: Lọ Nâng Thẻ / Ecoin / Chúc may mắn)
// ══════════════════════════════════════════════════════════════════
app.post("/api/match/claim-chest", async (req, res) => {
  try {
    const sessionId  = String(req.body?.session_id || "");
    const userId     = Number(req.body?.user_id || 0);
    const chestIndex = Number(req.body?.chest_index);

    if (!sessionId || !userId || !Number.isInteger(chestIndex) || chestIndex < 0 || chestIndex > 2) {
      return res.status(400).json({ success: false, message: "Dữ liệu mở rương không hợp lệ" });
    }

    const store = global._matchChestSessions;
    const sess = store?.get(sessionId);
    if (!sess) {
      return res.json({ success: false, message: "Phiên nhận thưởng đã hết hạn" });
    }
    if (!sess.participantIds.includes(userId)) {
      return res.status(403).json({ success: false, message: "Bạn không thuộc trận đấu này" });
    }

    if (!sess.userStates) sess.userStates = new Map();
    let uState = sess.userStates.get(userId);

    const vipTier = sess.vipTiersByUser?.[userId] ?? await vipService.getUserVipTier(userId).catch(() => null);
    const perks = getVipPerks(vipTier);
    const maxPicks = Math.max(1, Math.min(2, Number(perks.chest_picks || 1)));

    if (!uState) {
      const isWinner = sess.winnerIds.includes(userId);
      const bet = Math.max(1000, Number(sess.bet) || 5000);
      const mult = Number(perks.chest_reward_mult || 1.0);
      const dBoost = perks.chest_tier === "boost_potion_2" ? 1.2 : 1.0;

      const winEcoin = Math.max(1000, Math.round(bet * 0.4 * dBoost * mult));
      const winEcoinSmall = Math.max(600, Math.round(bet * 0.25 * mult));
      const loseEcoin = Math.max(250, Math.round(bet * 0.1 * dBoost * mult));
      const loseEcoinSmall = Math.max(150, Math.round(bet * 0.06 * mult));
      const potionAmt = mult >= 1.5 ? 2 : 1;

      const fmtEcoin = (v) => `+${v.toLocaleString("vi-VN")} Ecoin`;
      const fmtPotion = (v) => `+${v} Lọ Nâng Thẻ`;

      let pool;
      if (perks.chest_no_empty) {
        // Từ cấp C trở lên: không có ô trống ("Chúc may mắn!")
        pool = isWinner
          ? [
              { type: "potion", amount: potionAmt, label: fmtPotion(potionAmt) },
              { type: "ecoin",  amount: winEcoin,  label: fmtEcoin(winEcoin) },
              { type: "ecoin",  amount: winEcoinSmall, label: fmtEcoin(winEcoinSmall) },
            ]
          : [
              { type: "potion", amount: 1, label: fmtPotion(1) },
              { type: "ecoin",  amount: loseEcoin, label: fmtEcoin(loseEcoin) },
              { type: "ecoin",  amount: loseEcoinSmall, label: fmtEcoin(loseEcoinSmall) },
            ];
      } else if (perks.chest_tier === "boost_potion_2") {
        // Cấp D: tăng tỷ lệ ra Lọ & Ecoin lớn
        pool = isWinner
          ? [
              { type: "potion", amount: 1, label: fmtPotion(1) },
              { type: "potion", amount: 1, label: fmtPotion(1) },
              { type: "ecoin",  amount: winEcoin, label: fmtEcoin(winEcoin) },
            ]
          : [
              { type: "potion", amount: 1, label: fmtPotion(1) },
              { type: "ecoin",  amount: loseEcoin, label: fmtEcoin(loseEcoin) },
              { type: "luck",   amount: 0, label: "Chúc may mắn!" },
            ];
      } else if (perks.chest_tier === "boost_potion_1") {
        // Cấp E: tăng nhẹ tỷ lệ ra Lọ
        pool = isWinner
          ? [
              { type: "potion", amount: 1, label: fmtPotion(1) },
              { type: "ecoin",  amount: winEcoin, label: fmtEcoin(winEcoin) },
              Math.random() < 0.45
                ? { type: "potion", amount: 1, label: fmtPotion(1) }
                : { type: "luck",   amount: 0, label: "Chúc may mắn!" },
            ]
          : [
              { type: "ecoin",  amount: loseEcoin, label: fmtEcoin(loseEcoin) },
              Math.random() < 0.4
                ? { type: "potion", amount: 1, label: fmtPotion(1) }
                : { type: "luck",   amount: 0, label: "Chúc may mắn!" },
              { type: "luck",   amount: 0, label: "Chúc may mắn!" },
            ];
      } else {
        // Chuẩn (chưa có VIP hoặc cấp F)
        pool = isWinner
          ? [
              { type: "potion", amount: 1, label: fmtPotion(1) },
              { type: "ecoin",  amount: winEcoin, label: fmtEcoin(winEcoin) },
              { type: "luck",   amount: 0, label: "Chúc may mắn!" },
            ]
          : [
              { type: "ecoin",  amount: loseEcoin, label: fmtEcoin(loseEcoin) },
              { type: "luck",   amount: 0, label: "Chúc may mắn!" },
              { type: "luck",   amount: 0, label: "Chúc may mắn!" },
            ];
      }

      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      uState = { pool, picks: [], maxPicks };
      sess.userStates.set(userId, uState);
    }

    if (uState.picks.includes(chestIndex)) {
      return res.json({ success: false, message: "Rương này đã được mở rồi" });
    }
    if (uState.picks.length >= uState.maxPicks) {
      return res.json({ success: false, message: "Bạn đã hết lượt mở rương cho trận này" });
    }
    uState.picks.push(chestIndex);

    const picked = uState.pool[chestIndex];
    let ecoinAfter = null;

    if (picked.type === "ecoin" && picked.amount > 0) {
      await db.query("UPDATE users SET ecoin = ecoin + ? WHERE id = ?", [picked.amount, userId]);
      const [[uRow]] = await db.query("SELECT ecoin FROM users WHERE id = ?", [userId]);
      if (uRow) ecoinAfter = Number(uRow.ecoin);
    } else if (picked.type === "potion" && picked.amount > 0) {
      await db.query(
        `INSERT INTO user_lab_buffs (user_id, buff_key, charges)
         VALUES (?, 'tarot_luck', ?)
         ON DUPLICATE KEY UPDATE charges = charges + VALUES(charges)`,
        [userId, picked.amount]
      );
    }

    const picksRemaining = Math.max(0, uState.maxPicks - uState.picks.length);

    return res.json({
      success: true,
      picked_index: chestIndex,
      picked_indices: [...uState.picks],
      max_picks: uState.maxPicks,
      picks_remaining: picksRemaining,
      vip_tier: vipTier,
      reward: picked,
      all_chests: picksRemaining === 0 ? uState.pool : null,
      ecoin_after: ecoinAfter,
    });
  } catch (err) {
    logger.err("MATCH", "claim-chest failed", err);
    return res.status(500).json({ success: false, message: "Lỗi hệ thống khi mở rương" });
  }
});

// ══════════════════════════════════════════════════════════════════
//  NÂNG CẤP TAROT (Lv1 → Lv2) bằng May Mắn — LabScene
// ══════════════════════════════════════════════════════════════════
const TAROT_UPGRADE_BASE_COST = 10000;  // Nâng cấp thường: 10K Ecoin — tỷ lệ gốc 5%
const TAROT_HIGH_ECOIN_COST   = 80000;  // Nâng bằng Ecoin cao cấp: 80K Ecoin — tỷ lệ 45%
const TAROT_BASE_RATE         = 5;      // Tỷ lệ gốc 5%
const TAROT_ECOIN_MAX_RATE    = 45;     // Trần tối đa khi nâng bằng Ecoin là 45%
const TAROT_BOOK_BONUS        = 20;     // +20% mỗi quyển Sách Cổ May Mắn (duy nhất cách vượt >45% lên 100%)
const TAROT_PITY_STEP         = 5;      // Thất bại +5% tích lũy (không vượt trần 45% nếu không có Sách Cổ)
const TAROT_CRIT_CHANCE       = 0.10;
const TAROT_LUCK_TIERS = [
  { tier: 0, bonus: 0,  cost: 0 },
];
// cooldown (số lần tung xúc xắc) theo cấp thẻ — Lv1 chờ lâu hơn Lv2
const TAROT_LV1_COOLDOWN = { 1:6, 2:5, 3:5, 4:4, 5:5, 6:6, 7:7, 8:6, 9:5, 10:6 };
const TAROT_LV2_COOLDOWN = { 1:3, 2:2, 3:3, 4:2, 5:2, 6:3, 7:4, 8:3, 9:2, 10:3 };
function tarotCooldownFor(id, level, fallback = 0) {
  const t = Number(level) >= 2 ? TAROT_LV2_COOLDOWN : TAROT_LV1_COOLDOWN;
  return t[id] ?? fallback;
}

function parseJsonCol(v) {
  if (!v) return {};
  if (typeof v === "string") { try { return JSON.parse(v); } catch { return {}; } }
  return v;
}

async function getUserTarotLevels(userId) {
  const [rows] = await db.query(
    "SELECT ecoin, tarot_levels, tarot_luck_pity FROM users WHERE id = ?", [userId]);
  if (!rows[0]) return null;
  return {
    ecoin: Number(rows[0].ecoin) || 0,
    levels: parseJsonCol(rows[0].tarot_levels),
    pity: parseJsonCol(rows[0].tarot_luck_pity),
  };
}

app.get("/users/:userId/tarots/upgrades", async (req, res) => {
  try {
    const uid = Number(req.params.userId);
    const data = await getUserTarotLevels(uid);
    if (!data) return res.json({ success: false, message: "Không tìm thấy user" });
    const [[bookRow]] = await db.query(
      "SELECT charges FROM user_lab_buffs WHERE user_id = ? AND buff_key = 'tarot_luck' LIMIT 1",
      [uid]
    ).catch(() => [[{ charges: 0 }]]);
    const vipTier = await vipService.getUserVipTier(uid).catch(() => null);
    const vipPerks = getVipPerks(vipTier);
    const discFactor = (100 - (vipPerks.upgrade_cost_discount_pct || 0)) / 100;
    res.json({
      success: true,
      ecoin: data.ecoin,
      books: Number(bookRow?.charges || 0),
      levels: data.levels,
      pity: data.pity,
      vip_tier: vipTier,
      config: {
        base_rate: TAROT_BASE_RATE + (vipPerks.upgrade_rate_bonus_pct || 0),
        ecoin_max_rate: Math.min(100, TAROT_ECOIN_MAX_RATE + (vipPerks.upgrade_rate_bonus_pct || 0)),
        base_cost: Math.round(TAROT_UPGRADE_BASE_COST * discFactor),
        high_ecoin_cost: Math.round(TAROT_HIGH_ECOIN_COST * discFactor),
        vip_rate_bonus: vipPerks.upgrade_rate_bonus_pct || 0,
        vip_cost_discount_pct: vipPerks.upgrade_cost_discount_pct || 0,
        pity_step: TAROT_PITY_STEP,
        book_bonus: TAROT_BOOK_BONUS,
        tiers: TAROT_LUCK_TIERS,
        lv1_cooldown: TAROT_LV1_COOLDOWN,
        lv2_cooldown: TAROT_LV2_COOLDOWN,
      },
    });
  } catch (err) {
    logger.err("TAROT", "GET tarot upgrades failed", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/users/:userId/tarots/upgrade", async (req, res) => {
  try {
    const userId  = Number(req.params.userId);
    const tarotId = Number(req.body.tarot_id);
    const highEcoinBoost = Boolean(req.body?.high_ecoin_boost);
    const booksRequested = Math.max(0, Math.min(10, Math.round(Number(req.body?.books_used || 0))));
    if (!Number.isInteger(tarotId)) {
      return res.json({ success: false, message: "Dữ liệu không hợp lệ" });
    }

    const tarot = await tarotRepo.getTarotsByIds([tarotId]);
    if (!tarot.length) return res.json({ success: false, message: "Thẻ không tồn tại" });

    const data = await getUserTarotLevels(userId);
    if (!data) return res.json({ success: false, message: "Không tìm thấy user" });

    if ((Number(data.levels[tarotId]) || 1) >= 2) {
      return res.json({ success: false, message: "Thẻ đã đạt cấp tối đa" });
    }

    const [[bookRow]] = await db.query(
      "SELECT charges FROM user_lab_buffs WHERE user_id = ? AND buff_key = 'tarot_luck' LIMIT 1",
      [userId]
    ).catch(() => [[{ charges: 0 }]]);
    const currentBooks = Number(bookRow?.charges || 0);

    const vipTier = await vipService.getUserVipTier(userId).catch(() => null);
    const vipPerks = getVipPerks(vipTier);
    const costDiscFactor = (100 - (vipPerks.upgrade_cost_discount_pct || 0)) / 100;
    const rawCost = highEcoinBoost ? TAROT_HIGH_ECOIN_COST : TAROT_UPGRADE_BASE_COST;
    const cost = Math.max(0, Math.round(rawCost * costDiscFactor));
    const booksToUse = highEcoinBoost ? 0 : booksRequested;

    if (booksToUse > currentBooks) {
      return res.json({ success: false, message: `Bạn chỉ còn ${currentBooks} Sách Cổ May Mắn!` });
    }
    if (data.ecoin < cost) {
      return res.json({ success: false, message: `Không đủ Ecoin (cần ${cost.toLocaleString("vi-VN")} Ecoin)` });
    }

    if (booksToUse > 0) {
      await db.query(
        "UPDATE user_lab_buffs SET charges = GREATEST(0, charges - ?) WHERE user_id = ? AND buff_key = 'tarot_luck'",
        [booksToUse, userId]
      );
    }

    const pity = Number(data.pity[tarotId]) || 0;
    const ecoinPart = highEcoinBoost
      ? TAROT_ECOIN_MAX_RATE
      : Math.max(5, Math.min(TAROT_ECOIN_MAX_RATE, TAROT_BASE_RATE + pity));
    const chance = Math.min(100, ecoinPart + (vipPerks.upgrade_rate_bonus_pct || 0) + booksToUse * TAROT_BOOK_BONUS);

    const roll = Math.random() * 100;
    const success = roll < chance;
    const critical = success && Math.random() < TAROT_CRIT_CHANCE;
    const refund = critical ? Math.floor(cost / 2) : 0;

    if (success) {
      data.levels[tarotId] = 2;
      data.pity[tarotId] = 0;
    } else {
      data.pity[tarotId] = Math.min(TAROT_ECOIN_MAX_RATE - TAROT_BASE_RATE, pity + TAROT_PITY_STEP);
    }
    const newEcoin = data.ecoin - cost + refund;
    const remainingBooks = Math.max(0, currentBooks - booksToUse);

    await db.query(
      "UPDATE users SET ecoin = ?, tarot_levels = ?, tarot_luck_pity = ? WHERE id = ?",
      [newEcoin, JSON.stringify(data.levels), JSON.stringify(data.pity), userId]
    );

    res.json({
      success: true,
      upgraded: success,
      critical,
      chance: Math.round(chance),
      cost,
      refund,
      ecoin: newEcoin,
      books: remainingBooks,
      levels: data.levels,
      pity: data.pity,
      tarot_id: tarotId,
      new_pity: data.pity[tarotId] || 0,
    });
  } catch (err) {
    logger.err("TAROT", "POST tarot upgrade failed", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/users/:userId/characters/active", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const charId = Number(req.body.character_id);

    // KIỂM TRA BẢO VỆ: Nếu charId không phải là số, dừng lại ngay
    if (!charId || isNaN(charId)) {
      return res.status(400).json({ 
        success: false, 
        message: "ID nhân vật không hợp lệ (NaN)" 
      });
    }

    await characterRepo.setActiveCharacter(userId, charId);

    res.json({ success: true, message: "Đổi nhân vật thành công" });
  } catch (err) {
    console.error("POST /active error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.get("/users/:userId/characters", async (req, res) => {
  try {
    const result = await characterService.getCharactersByUser(Number(req.params.userId));
    res.json(result);
  } catch (err) {
    console.error("GET /users/:userId/characters error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

app.get("/users/:userId/characters/:characterId/skins", async (req, res) => {
    try {
        const result = await characterService.getOwnedSkinsForBag(
            Number(req.params.userId),
            Number(req.params.characterId)
        );
        res.json(result);
    } catch (err) {
        console.error("GET skins error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.post("/users/:userId/characters/:characterId/skin", async (req, res) => {
  try {
    await db.query(`
      UPDATE user_characters
      SET active_skin_id = ?
      WHERE user_id = ? AND character_id = ?
    `, [
      Number(req.body.skin_id),
      Number(req.params.userId),
      Number(req.params.characterId)
    ]);

    res.json({
      success: true,
      message: "Đổi trang phục thành công"
    });
  } catch (err) {
    console.error("POST /users/:userId/characters/:characterId/skin error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// Route lấy nhân vật cho BagScene — dùng getOwnedCharactersForBag để có đầy đủ dữ liệu
app.get("/users/:userId/characters/bag", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const result = await characterService.getOwnedCharactersForBag(userId);
    res.json(result);
  } catch (err) {
    console.error("Lỗi API Bag:", err);
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
});

// ═══════════════════════════════════════════════════════════════
//  SHOP APIS
// ═══════════════════════════════════════════════════════════════

// Bảng giá nhân vật (có thể chuyển vào DB sau)
const CHARACTER_PRICES = {
  1: 0,       // Dark_Oracle — miễn phí (starter)
  2: 15000,   // Forest_Ranger
  3: 25000,   // Golem
  4: 25000,   // Minotaur
  5: 0,       // Necromancer_of_the_Shadow (starter)
  7: 35000,   // Reaper_Man
  8: 10000,   // Zombie_Villager
};

// Bảng giá skin
// GET /shop/characters — Tất cả nhân vật kèm giá từ DB
app.get("/shop/characters", async (req, res) => {
  try {
    const result = await characterService.getCharacters();
    const characters = (result.characters || []).map(c => ({
      ...c,
      price: Number(c.price ?? 0),
    }));
    res.json({ success: true, characters });
  } catch (err) {
    console.error("GET /shop/characters error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// GET /shop/skins — Tất cả skin trong game (giá từ DB)
app.get("/shop/skins", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        cs.id AS skin_id,
        cs.character_id,
        cs.skin_number,
        cs.image,
        cs.is_default,
        cs.price,
        c.name AS character_name
      FROM character_skins cs
      JOIN characters c ON c.id = cs.character_id
      ORDER BY cs.character_id, cs.skin_number
    `);
    const skins = rows.map(s => ({ ...s, price: Number(s.price ?? 0) }));
    res.json({ success: true, skins });
  } catch (err) {
    console.error("GET /shop/skins error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// GET /users/:userId/stats — Thống kê tổng trận / thắng + ngày tham gia
app.get("/users/:userId/stats", async (req, res) => {
  try {
    const uid = Number(req.params.userId);

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) as total FROM game_results
       WHERE all_player_ids LIKE ?`,
      [`%${uid}%`]
    );
    const [[{ wins }]] = await db.query(
      `SELECT COUNT(*) as wins FROM game_results WHERE winner_id = ?`,
      [uid]
    );
    // Lấy ngày tham gia & username từ bảng users
    let joinDate = null;
    let userRow = null;
    try {
      const [[row]] = await db.query(
        `SELECT * FROM users WHERE id = ? LIMIT 1`,
        [uid]
      );
      userRow = row || null;
      if (userRow) {
        // Thử các tên cột phổ biến (DB dùng "createAt" camelCase)
        joinDate = userRow.createAt    || userRow.created_at || userRow.createdAt
                || userRow.create_at   || userRow.register_date
                || userRow.joined_at   || userRow.created || null;
      }
    } catch(e) { /* bỏ qua nếu lỗi */ }

    res.json({
      success:     true,
      total_games: Number(total || 0),
      total_wins:  Number(wins  || 0),
      created_at:  joinDate || null,
      username:    userRow?.username || "",
      name:        userRow?.name || "",
      elo:         Number(userRow?.elo || 1000),
      exp:         Number(userRow?.exp || 0),
      vip_tier:    userRow?.vip_tier || getVipTierByTopup(userRow?.total_topup_vnd) || null,
      total_topup_vnd: Number(userRow?.total_topup_vnd || 0),
    });
  } catch (err) {
    console.error("GET /users/:userId/stats error:", err);
    res.status(500).json({ success: false });
  }
});

// GET /users/:userId/history — Lịch sử trận đấu (tối đa 50)
app.get("/users/:userId/history", async (req, res) => {
  try {
    const uid   = Number(req.params.userId);
    const limit = Math.min(Number(req.query.limit) || 20, 50);

    console.log(`📋 History request: uid=${uid}, limit=${limit}`);

    // Đếm tổng số record trong bảng để debug
    const [[countRow]] = await db.query("SELECT COUNT(*) as cnt FROM game_results");
    console.log(`📊 Total game_results rows: ${countRow.cnt}`);

    // Lấy tất cả rồi lọc trong JS — tránh mọi vấn đề SQL
    const [allRows] = await db.query(
      `SELECT id, room_id, match_mode, bet_ecoin, winner_id, winner_name, win_amount,
              all_player_ids, played_at
       FROM game_results
       ORDER BY played_at DESC
       LIMIT 200`
    );

    console.log(`📋 All rows fetched: ${allRows.length}`);

    // Lọc những trận có uid tham gia
    const rows = allRows.filter(r => {
      try {
        let ids = r.all_player_ids;
        if (typeof ids === "string") ids = JSON.parse(ids);
        return Array.isArray(ids) && ids.map(Number).includes(uid);
      } catch(e) {
        return false;
      }
    }).slice(0, limit);

    console.log(`✅ Matched rows for uid=${uid}: ${rows.length}`);

    // Tính stats từ game_results thay vì từ bảng users (tránh lỗi cột không tồn tại)
    const total = allRows.filter(r => {
      try {
        let ids = r.all_player_ids;
        if (typeof ids === "string") ids = JSON.parse(ids);
        return Array.isArray(ids) && ids.map(Number).includes(uid);
      } catch(e) { return false; }
    }).length;
    const wins = allRows.filter(r => Number(r.winner_id) === uid).length;

    // Lấy thông tin tất cả người chơi tham gia các trận hiển thị (1 query duy nhất)
    const parsedIdsPerRow = rows.map(r => {
      try {
        const raw = typeof r.all_player_ids === "string" ? JSON.parse(r.all_player_ids) : r.all_player_ids;
        return Array.isArray(raw) ? raw.map(Number).filter(n => !Number.isNaN(n)) : [];
      } catch (e) {
        return [];
      }
    });
    const uniquePlayerIds = [...new Set(parsedIdsPerRow.flat().filter(id => id > 0))];
    const userMap = new Map();
    if (uniquePlayerIds.length > 0) {
      try {
        const [uRows] = await db.query(
          `SELECT id, name, username, active_avatar_id FROM users WHERE id IN (?)`,
          [uniquePlayerIds]
        );
        uRows.forEach(u => userMap.set(Number(u.id), u));
      } catch (e) {
        console.warn("History users lookup warning:", e.message);
      }
    }

    res.json({
      success: true,
      history: rows.map((r, idx) => {
        const pIds = parsedIdsPerRow[idx];
        const players = pIds.map(pid => {
          const u = userMap.get(pid);
          const isWinner = Number(r.winner_id) === pid;
          return {
            id:               pid,
            name:             u?.name || u?.username || (isWinner && r.winner_name ? r.winner_name : `Người chơi #${pid}`),
            username:         u?.username || "",
            active_avatar_id: Number(u?.active_avatar_id || 1),
            is_winner:        isWinner,
          };
        });
        return {
          id:          r.id,
          room_id:     r.room_id,
          match_mode:  r.match_mode,
          bet_ecoin:   Number(r.bet_ecoin),
          winner_id:   Number(r.winner_id),
          winner_name: r.winner_name,
          win_amount:  Number(r.win_amount),
          played_at:   r.played_at,
          players,
        };
      }),
      total,
      wins,
    });
  } catch (err) {
    console.error("GET /users/:userId/history error:", err);
    res.status(500).json({ success: false, history: [], message: err.message });
  }
});

// GET /users/:userId/ecoin — Lấy số dư ecoin
app.get("/users/:userId/ecoin", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT ecoin FROM users WHERE id = ?", [Number(req.params.userId)]);
    if (!rows[0]) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, ecoin: Number(rows[0].ecoin || 0) });
  } catch (err) {
    console.error("GET ecoin error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// POST /shop/buy-character — Mua nhân vật (trừ ecoin)
app.post("/shop/buy-character", async (req, res) => {
  try {
    const { user_id, character_id } = req.body;
    if (!user_id || !character_id) {
      return res.json({ success: false, message: "Thiếu dữ liệu" });
    }

    const userId = Number(user_id);
    const charId = Number(character_id);

    // 1) Kiểm tra đã sở hữu chưa
    const [owned] = await db.query(
      "SELECT id FROM user_characters WHERE user_id = ? AND character_id = ?",
      [userId, charId]
    );
    if (owned.length > 0) {
      return res.json({ success: false, message: "Bạn đã sở hữu nhân vật này rồi!" });
    }

    // 2) Lấy giá từ DB + áp dụng giảm giá VIP phía Server
    const [charRows] = await db.query("SELECT price FROM characters WHERE id = ?", [charId]);
    if (!charRows[0]) return res.json({ success: false, message: "Nhân vật không tồn tại" });
    const rawPrice = Number(charRows[0].price ?? 0);

    // 3) Kiểm tra ecoin
    const [userRows] = await db.query("SELECT ecoin, vip_tier, COALESCE(total_topup_vnd, 0) AS total_topup_vnd FROM users WHERE id = ?", [userId]);
    if (!userRows[0]) return res.json({ success: false, message: "User không tồn tại" });
    const vipTier = userRows[0].vip_tier || getVipTierByTopup(userRows[0].total_topup_vnd) || null;
    const disc = applyShopVipDiscount(rawPrice, vipTier);
    const price = disc.final_price;

    const currentEcoin = Number(userRows[0].ecoin || 0);
    if (currentEcoin < price) {
      return res.json({
        success: false,
        message: `Không đủ Ecoin! Cần ${price.toLocaleString()}, bạn có ${currentEcoin.toLocaleString()}`
      });
    }

    // 4) Trừ ecoin
    if (price > 0) {
      await db.query("UPDATE users SET ecoin = ecoin - ? WHERE id = ?", [price, userId]);
    }

    // 5) Thêm nhân vật vào kho
    await db.query(`
      INSERT INTO user_characters (user_id, character_id)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE user_id = user_id
    `, [userId, charId]);

    // 6) Thêm skin mặc định (skin_number = 1) vào kho
    const [defaultSkin] = await db.query(
      "SELECT id FROM character_skins WHERE character_id = ? AND is_default = 1",
      [charId]
    );
    if (defaultSkin[0]) {
      await db.query(`
        INSERT INTO user_skins (user_id, skin_id)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE user_id = user_id
      `, [userId, defaultSkin[0].id]);

      // Set active skin cho nhân vật mới
      await db.query(`
        UPDATE user_characters SET active_skin_id = ? WHERE user_id = ? AND character_id = ?
      `, [defaultSkin[0].id, userId, charId]);
    }

    // 7) Lấy ecoin mới
    const [newUser] = await db.query("SELECT ecoin FROM users WHERE id = ?", [userId]);
    const newEcoin = Number(newUser[0]?.ecoin || 0);

    res.json({
      success: true,
      message: price > 0
        ? `Mua thành công! -${price.toLocaleString()} Ecoin`
        : "Nhận nhân vật miễn phí thành công!",
      ecoin: newEcoin
    });

  } catch (err) {
    console.error("POST /shop/buy-character error:", err);
    res.status(500).json({ success: false, message: "Lỗi server khi mua nhân vật" });
  }
});

// POST /shop/buy-skin — Mua trang phục (trừ ecoin)
app.post("/shop/buy-skin", async (req, res) => {
  try {
    const { user_id, skin_id } = req.body;
    if (!user_id || !skin_id) {
      return res.json({ success: false, message: "Thiếu dữ liệu" });
    }

    const userId = Number(user_id);
    const skinId = Number(skin_id);

    // 1) Kiểm tra đã sở hữu chưa
    const [owned] = await db.query(
      "SELECT id FROM user_skins WHERE user_id = ? AND skin_id = ?",
      [userId, skinId]
    );
    if (owned.length > 0) {
      return res.json({ success: false, message: "Bạn đã sở hữu trang phục này rồi!" });
    }

    // 2) Lấy thông tin skin kèm giá từ DB
    const [skinRows] = await db.query(
      "SELECT skin_number, character_id, price FROM character_skins WHERE id = ?",
      [skinId]
    );
    if (!skinRows[0]) return res.json({ success: false, message: "Skin không tồn tại" });

    const skinNumber = skinRows[0].skin_number;
    const charId = skinRows[0].character_id;

    // 3) Kiểm tra có sở hữu nhân vật không
    const [ownedChar] = await db.query(
      "SELECT id FROM user_characters WHERE user_id = ? AND character_id = ?",
      [userId, charId]
    );
    if (ownedChar.length === 0) {
      return res.json({ success: false, message: "Bạn cần sở hữu nhân vật trước khi mua trang phục!" });
    }

    // 4) Lấy giá từ DB + áp dụng giảm giá VIP phía Server
    const rawPrice = Number(skinRows[0].price ?? 0);

    // 5) Kiểm tra ecoin
    const [userRows] = await db.query("SELECT ecoin, vip_tier, COALESCE(total_topup_vnd, 0) AS total_topup_vnd FROM users WHERE id = ?", [userId]);
    const vipTier = userRows[0]?.vip_tier || getVipTierByTopup(userRows[0]?.total_topup_vnd) || null;
    const price = applyShopVipDiscount(rawPrice, vipTier).final_price;
    const currentEcoin = Number(userRows[0]?.ecoin || 0);
    if (currentEcoin < price) {
      return res.json({
        success: false,
        message: `Không đủ Ecoin! Cần ${price.toLocaleString()}, bạn có ${currentEcoin.toLocaleString()}`
      });
    }

    // 6) Trừ ecoin
    if (price > 0) {
      await db.query("UPDATE users SET ecoin = ecoin - ? WHERE id = ?", [price, userId]);
    }

    // 7) Thêm vào kho
    await db.query(`
      INSERT INTO user_skins (user_id, skin_id)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE user_id = user_id
    `, [userId, skinId]);

    // 8) Lấy ecoin mới
    const [newUser] = await db.query("SELECT ecoin FROM users WHERE id = ?", [userId]);
    const newEcoin = Number(newUser[0]?.ecoin || 0);

    res.json({
      success: true,
      message: price > 0
        ? `Mua trang phục thành công! -${price.toLocaleString()} Ecoin`
        : "Nhận trang phục miễn phí!",
      ecoin: newEcoin
    });

  } catch (err) {
    console.error("POST /shop/buy-skin error:", err);
    res.status(500).json({ success: false, message: "Lỗi server khi mua trang phục" });
  }
});

// POST /shop/add-ecoin — Thêm ecoin cho user (nạp tiền)
app.post("/shop/add-ecoin", async (req, res) => {
  try {
    const { user_id, amount } = req.body;
    if (!user_id || !amount) {
      return res.json({ success: false, message: "Thiếu dữ liệu" });
    }

    const userId = Number(user_id);
    const addAmount = Number(amount);

    if (addAmount <= 0) {
      return res.json({ success: false, message: "Số Ecoin không hợp lệ" });
    }

    await db.query("UPDATE users SET ecoin = ecoin + ? WHERE id = ?", [addAmount, userId]);

    const [newUser] = await db.query("SELECT ecoin FROM users WHERE id = ?", [userId]);
    const newEcoin = Number(newUser[0]?.ecoin || 0);

    res.json({
      success: true,
      message: `Nạp thành công +${addAmount.toLocaleString()} Ecoin!`,
      ecoin: newEcoin
    });
  } catch (err) {
    console.error("POST /shop/add-ecoin error:", err);
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
});

// GET /shop/backgrounds — Tất cả phông nền
app.get("/shop/backgrounds", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM backgrounds ORDER BY id ASC");
    const formattedRows = rows.map(r => {
      if (r.image_path) {
        const parts = r.image_path.replace(/\\/g, "/").split("/");
        r.image_path = "assets/ui/bg/" + parts[parts.length - 1];
      }
      return r;
    });
    res.json({ success: true, backgrounds: formattedRows });
  } catch (err) {
    console.error("GET /shop/backgrounds error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// POST /shop/buy-background — Mua phông nền
app.post("/shop/buy-background", async (req, res) => {
  try {
    const { user_id, background_id } = req.body;
    if (!user_id || !background_id) return res.json({ success: false, message: "Thiếu dữ liệu" });

    const userId = Number(user_id);
    const bgId = Number(background_id);

    // Kiểm tra đã sở hữu
    const [owned] = await db.query("SELECT * FROM user_backgrounds WHERE user_id = ? AND background_id = ?", [userId, bgId]);
    if (owned.length > 0) return res.json({ success: false, message: "Bạn đã sở hữu phông nền này rồi!" });

    // Lấy thông tin phông nền + áp dụng giảm giá VIP phía Server
    const [bg] = await db.query("SELECT price_ecoin FROM backgrounds WHERE id = ?", [bgId]);
    if (!bg[0]) return res.json({ success: false, message: "Phông nền không tồn tại" });
    const rawPrice = Number(bg[0].price_ecoin || 0);

    // Kiểm tra ecoin
    const [userRows] = await db.query("SELECT ecoin, vip_tier, COALESCE(total_topup_vnd, 0) AS total_topup_vnd FROM users WHERE id = ?", [userId]);
    const vipTier = userRows[0]?.vip_tier || getVipTierByTopup(userRows[0]?.total_topup_vnd) || null;
    const price = applyShopVipDiscount(rawPrice, vipTier).final_price;
    const currentEcoin = Number(userRows[0]?.ecoin || 0);
    if (currentEcoin < price) {
      return res.json({ success: false, message: `Không đủ Ecoin! Cần ${price.toLocaleString()}` });
    }

    // Trừ ecoin
    if (price > 0) {
      await db.query("UPDATE users SET ecoin = ecoin - ? WHERE id = ?", [price, userId]);
    }

    // Thêm vào kho
    await db.query("INSERT INTO user_backgrounds (user_id, background_id) VALUES (?, ?)", [userId, bgId]);

    const [newUser] = await db.query("SELECT ecoin FROM users WHERE id = ?", [userId]);
    res.json({
      success: true,
      message: price > 0 ? `Mua thành công! -${price.toLocaleString()} Ecoin` : "Nhận miễn phí thành công!",
      ecoin: Number(newUser[0]?.ecoin || 0)
    });
  } catch (err) {
    console.error("POST /shop/buy-background error:", err);
    res.status(500).json({ success: false, message: "Lỗi server khi mua phông nền" });
  }
});

// GET /users/:userId/backgrounds/bag — Danh sách phông nền sở hữu
app.get("/users/:userId/backgrounds/bag", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT b.* 
      FROM user_backgrounds ub
      JOIN backgrounds b ON b.id = ub.background_id
      WHERE ub.user_id = ?
    `, [Number(req.params.userId)]);
    
    const formattedRows = rows.map(r => {
      if (r.image_path) {
        const parts = r.image_path.replace(/\\/g, "/").split("/");
        r.image_path = "assets/ui/bg/" + parts[parts.length - 1];
      }
      return r;
    });
    
    res.json({ success: true, data: formattedRows });
  } catch (err) {
    console.error("GET bag backgrounds error:", err);
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
});

// POST /users/:userId/backgrounds/active — Đổi phông nền
app.post("/users/:userId/backgrounds/active", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const bgId = Number(req.body.background_id);
    await db.query("UPDATE users SET active_bg_id = ? WHERE id = ?", [bgId, userId]);
    res.json({ success: true, message: "Đổi phông nền thành công" });
  } catch (err) {
    console.error("POST active background error:", err);
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
});

// ══════════════════════════════════════════════════════════════════
//  AVATAR SHOP & PROFILE SYSTEM (35 AVATARS — assets/resources/Avatar/PNG/avatar_01..35.png)
// ══════════════════════════════════════════════════════════════════
const AVATAR_COUNT = 35;
const AVATAR_NAMES = [
  "Bé Kem Tím",
  "Phi Công Nhí",
  "Nơ Hồng Dịu",
  "Nón Kết Năng",
  "Kính Râm Ngầu",
  "Mũ Bơi Xanh",
  "Kính Tròn Híp",
  "Thợ Sửa Xe",
  "Học Sinh Ngoan",
  "Đầu Bếp Nhí",
  "Họa Sĩ Mơ Mộng",
  "Cầu Thủ Sân Cỏ",
  "Kỵ Sĩ Bạc",
  "Thám Tử Tí Hon",
  "Nhạc Công Jazz",
  "Bác Sĩ Tận Tâm",
  "Nông Dân Vui Vẻ",
  "Thủy Thủ Biển",
  "Cao Bồi Miền Tây",
  "Ninja Bóng Đêm",
  "Phù Thủy Tập Sự",
  "Tiểu Thư Hoa Hồng",
  "Chiến Binh Lửa",
  "Thợ Săn Kho Báu",
  "Hiệp Sĩ Ánh Sáng",
  "Ảo Thuật Gia",
  "Phi Hành Gia",
  "Đạo Sĩ Cổ Tự",
  "Vệ Thần Băng Giá",
  "Nữ Hoàng Tuyết",
  "Long Vương Vàng",
  "Thiên Sứ Hào Quang",
  "Bá Tước Bóng Tối",
  "Đại Đế Tỷ Phú",
  "Huyền Thoại Vô Song",
];

const AVATAR_CATALOG = Array.from({ length: AVATAR_COUNT }, (_, idx) => {
  const id = idx + 1;
  const padId = String(id).padStart(2, "0");
  let price_ecoin = 15000;
  let tier = "Phổ thông";
  if (id === 1) { price_ecoin = 0; tier = "Mặc định"; }
  else if (id <= 12) { price_ecoin = 15000; tier = "Phổ thông"; }
  else if (id <= 22) { price_ecoin = 25000; tier = "Hiếm"; }
  else if (id <= 30) { price_ecoin = 40000; tier = "Sử thi"; }
  else { price_ecoin = 60000; tier = "Huyền thoại"; }
  return {
    id,
    name: AVATAR_NAMES[idx] || `Avatar #${id}`,
    tier,
    price_ecoin,
    image_path: `assets/resources/Avatar/PNG/avatar_${padId}.png`,
  };
});

let _avatarTablesReady = false;
async function ensureAvatarTables() {
  if (_avatarTablesReady) return;
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS user_avatars (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        avatar_id INT NOT NULL,
        acquired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_user_avatar (user_id, avatar_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    const [cols] = await db.query("SHOW COLUMNS FROM users LIKE 'active_avatar_id'");
    if (!cols.length) {
      await db.query("ALTER TABLE users ADD COLUMN active_avatar_id INT NOT NULL DEFAULT 1");
    }
    _avatarTablesReady = true;
  } catch (err) {
    logger.warn("AVATAR", "ensureAvatarTables skipped", err);
  }
}

// GET /shop/avatars — Danh sách 50 avatar trong cửa hàng
app.get("/shop/avatars", (req, res) => {
  res.json({ success: true, avatars: AVATAR_CATALOG });
});

// GET /users/:userId/avatars — Avatar đang dùng + danh sách đã sở hữu
app.get("/users/:userId/avatars", async (req, res) => {
  try {
    await ensureAvatarTables();
    const userId = Number(req.params.userId);
    const [[userRow]] = await db.query("SELECT active_avatar_id FROM users WHERE id = ?", [userId]);
    const [ownedRows] = await db.query("SELECT avatar_id FROM user_avatars WHERE user_id = ?", [userId]);
    const ownedSet = new Set([1, ...ownedRows.map(r => Number(r.avatar_id))]);
    const activeId = Number(userRow?.active_avatar_id || 1);
    res.json({
      success: true,
      active_avatar_id: ownedSet.has(activeId) ? activeId : 1,
      owned_ids: [...ownedSet].sort((a, b) => a - b),
      avatars: AVATAR_CATALOG,
    });
  } catch (err) {
    console.error("GET /users/:userId/avatars error:", err);
    res.status(500).json({ success: false, message: "Lỗi tải danh sách avatar" });
  }
});

// POST /shop/buy-avatar — Mua avatar bằng Ecoin
app.post("/shop/buy-avatar", async (req, res) => {
  try {
    await ensureAvatarTables();
    const userId = Number(req.body?.user_id);
    const avatarId = Number(req.body?.avatar_id);
    const item = AVATAR_CATALOG.find(a => a.id === avatarId);
    if (!userId || !item) return res.json({ success: false, message: "Avatar không hợp lệ" });

    if (avatarId === 1) {
      return res.json({ success: false, message: "Avatar mặc định đã có sẵn!" });
    }
    const [owned] = await db.query(
      "SELECT 1 FROM user_avatars WHERE user_id = ? AND avatar_id = ?",
      [userId, avatarId]
    );
    if (owned.length > 0) {
      return res.json({ success: false, message: "Bạn đã sở hữu avatar này rồi!" });
    }

    const [[userRow]] = await db.query("SELECT ecoin, name, vip_tier, COALESCE(total_topup_vnd, 0) AS total_topup_vnd FROM users WHERE id = ?", [userId]);
    const currentEcoin = Number(userRow?.ecoin || 0);
    const vipTier = userRow?.vip_tier || getVipTierByTopup(userRow?.total_topup_vnd) || null;
    const finalAvatarPrice = applyShopVipDiscount(item.price_ecoin, vipTier).final_price;
    if (currentEcoin < finalAvatarPrice) {
      return res.json({ success: false, message: `Không đủ Ecoin! Cần ${finalAvatarPrice.toLocaleString("vi-VN")}` });
    }

    if (finalAvatarPrice > 0) {
      await db.query("UPDATE users SET ecoin = ecoin - ? WHERE id = ?", [finalAvatarPrice, userId]);
    }
    await db.query("INSERT INTO user_avatars (user_id, avatar_id) VALUES (?, ?)", [userId, avatarId]);

    const [[newUser]] = await db.query("SELECT ecoin FROM users WHERE id = ?", [userId]);
    systemConsoleService.log({
      category: "SHOP",
      level: "SUCCESS",
      action: "BUY_AVATAR",
      actor: userRow?.name || `UID:${userId}`,
      actorId: userId,
      detail: `Mua ${item.name} (-${finalAvatarPrice.toLocaleString("vi-VN")} Ecoin)`,
      meta: { avatar_id: avatarId, price: finalAvatarPrice, raw_price: item.price_ecoin, vip_tier: vipTier },
    });

    res.json({
      success: true,
      message: `Mua ${item.name} thành công! -${finalAvatarPrice.toLocaleString("vi-VN")} Ecoin`,
      ecoin: Number(newUser?.ecoin || 0),
      avatar_id: avatarId,
    });
  } catch (err) {
    console.error("POST /shop/buy-avatar error:", err);
    res.status(500).json({ success: false, message: "Lỗi server khi mua avatar" });
  }
});

// POST /users/:userId/avatars/active — Chọn / trang bị avatar đã sở hữu
app.post("/users/:userId/avatars/active", async (req, res) => {
  try {
    await ensureAvatarTables();
    const userId = Number(req.params.userId);
    const avatarId = Number(req.body?.avatar_id);
    if (!userId || avatarId < 1 || avatarId > 50) {
      return res.json({ success: false, message: "Avatar không hợp lệ" });
    }
    if (avatarId !== 1) {
      const [owned] = await db.query(
        "SELECT 1 FROM user_avatars WHERE user_id = ? AND avatar_id = ?",
        [userId, avatarId]
      );
      if (!owned.length) {
        return res.json({ success: false, message: "Bạn chưa sở hữu avatar này! Hãy mua trong Cửa Hàng." });
      }
    }
    await db.query("UPDATE users SET active_avatar_id = ? WHERE id = ?", [avatarId, userId]);
    const item = AVATAR_CATALOG.find(a => a.id === avatarId);
    res.json({ success: true, active_avatar_id: avatarId, message: `Đã đổi sang ${item?.name || `Avatar #${avatarId}`}!` });
  } catch (err) {
    console.error("POST /users/:userId/avatars/active error:", err);
    res.status(500).json({ success: false, message: "Lỗi khi đổi avatar" });
  }
});

// ══════════════════════════════════════════════════════════════════
// GET /ranking?type=season|wealth|scholar|streak&user_id=...
// 4 Bảng Xếp Hạng chuyên biệt (Cao Thủ / Tỷ Phú / Trạng Nguyên / Chuỗi Thắng)
// ══════════════════════════════════════════════════════════════════
app.get("/ranking", async (req, res) => {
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
app.post("/api/ranking/kudos", async (req, res) => {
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
app.get("/api/ranking/profile/:userId", async (req, res) => {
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
app.post("/api/ranking/friend-request", async (req, res) => {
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
app.get("/api/ranking/rewards", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await rankingService.getRankRewards(u.id));
  } catch (err) {
    logger.err("RANKING", "GET /api/ranking/rewards failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải quà mốc Rank" });
  }
});

app.post("/api/ranking/rewards/claim", async (req, res) => {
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

// ══════════════════════════════════════════════════════════════════
// HỌC VIỆN TRÍ TUỆ (LAB SCENE): Quiz Sprint 60s, Bách Khoa Codex, Chế Tạo Bùa
// ══════════════════════════════════════════════════════════════════
app.get("/api/lab/quiz/start", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await labService.startQuizSprint(u.id));
  } catch (err) {
    logger.err("LAB", "GET /api/lab/quiz/start failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải câu hỏi Quiz 60s" });
  }
});

app.post("/api/lab/quiz/submit", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await labService.submitQuizSprint(u.id, req.body || {}));
  } catch (err) {
    logger.err("LAB", "POST /api/lab/quiz/submit failed", err);
    res.status(500).json({ success: false, message: "Lỗi lưu kết quả Quiz 60s" });
  }
});

app.get("/api/lab/codex", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await labService.getCodex(u.id));
  } catch (err) {
    logger.err("LAB", "GET /api/lab/codex failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải Bách Khoa Toàn Thư" });
  }
});

app.post("/api/lab/codex/claim", async (req, res) => {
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

app.get("/api/lab/buffs", async (req, res) => {
  const u = getSupportAuthUser(req);
  if (!u) return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
  try {
    res.json(await labService.getLabBuffs(u.id));
  } catch (err) {
    logger.err("LAB", "GET /api/lab/buffs failed", err);
    res.status(500).json({ success: false, message: "Lỗi tải Bùa Trợ Chiến" });
  }
});

app.post("/api/lab/buffs/craft", async (req, res) => {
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