// =============================================================================
// server.js — Entry Point (Express, Security Shield, Socket.IO, Modular Runtime)
// =============================================================================
import dotenv from "dotenv";
dotenv.config({ quiet: true });
import logger from "./src/server/utils/logger.js";
logger.installConsoleNormalizer();

import express from "express";
import http from "http";
import cors from "cors";
import compression from "compression";
import morgan from "morgan";
import { Server } from "socket.io";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import crypto from "crypto";

import db from "./src/server/config/db.js";
import { startChatCleanupJob } from "./src/server/handlers/chatHandler.js";
import adminRepo from "./src/server/repositories/admin.repo.js";
import { createAdminRouter } from "./src/server/routes/admin.routes.js";
import { mountHttpRoutes } from "./src/server/routes/index.js";
import { ensureAvatarTables } from "./src/server/routes/shop.routes.js";
import { createGameRuntime } from "./src/server/game/index.js";
import securityService, { extractClientIp, extractUserAgent } from "./src/server/services/security.service.js";
import payosService from "./src/server/services/payos.service.js";
import audioConfigService from "./src/server/services/audioConfig.service.js";
import weatherConfigService from "./src/server/services/weatherConfig.service.js";
import diceConfigService from "./src/server/services/diceConfig.service.js";
import supportService from "./src/server/services/support.service.js";
import rankingService from "./src/server/services/ranking.service.js";
import rankSeason from "./src/server/services/rankSeason.service.js";
import { startPlayerPresenceHistory } from "./src/server/services/playerOperations.service.js";
import labService from "./src/server/services/lab.service.js";
import vipService from "./src/server/services/vip.service.js";
import liveOpsService from "./src/server/services/liveOps.service.js";
import systemConsoleService from "./src/server/services/systemConsole.service.js";
import socketAuthMiddleware from "./src/server/middleware/auth.socket.js";

const SECRET = process.env.JWT_SECRET;
const app    = express();
const server = http.createServer(app);
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

app.use(cors());
app.use(compression());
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
const SENSITIVE_STATIC_RE = /^\/(\.env(\..*)?|\.git(\/|$)|design(\/|$)|scripts(\/|$)|server\.js|package(-lock)?\.json|src\/server\/(config|services|repositories|routes|middleware|handlers|ai|game|socket|migrations)(\/|$))/i;
const ADMIN_STATIC_RE = /^\/(src\/admin(\/|$)|dist\/admin\.bundle\.js)/i;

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

// ── TRANSPARENT WEBP CONTENT-NEGOTIATION FOR /assets (91% smaller over wire, 0 broken paths) ─
const ASSETS_ROOT = path.join(__dirname, "assets");
app.use("/assets", (req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  const accept = String(req.headers.accept || "");
  if (!accept.includes("image/webp")) return next();
  if (!/\.(png|jpe?g)$/i.test(req.path)) return next();

  const relDecoded = decodeURIComponent(req.path).replace(/^\/+/, "");
  const webpAbs = path.resolve(ASSETS_ROOT, relDecoded.replace(/\.(png|jpe?g)$/i, ".webp"));
  if (!webpAbs.startsWith(ASSETS_ROOT)) return next();
  if (fs.existsSync(webpAbs)) {
    res.setHeader("Vary", "Accept");
    res.setHeader("Cache-Control", "public, max-age=604800");
    return res.type("image/webp").sendFile(webpAbs);
  }
  return next();
});

// ── STATIC FILES ────────────────────────────────────────────────
app.use("/assets", express.static(ASSETS_ROOT, {
  maxAge: "7d",
  etag: true,
  lastModified: true,
  immutable: false,
}));
app.use(express.static(path.join(__dirname), {
  maxAge: "0",
  etag: true,
}));

// ── SOCKET.IO & GAME RUNTIME ────────────────────────────────────
const io = new Server(server, { cors: { origin: "*" } });
io.use(socketAuthMiddleware);

const players = {};
const gameStates = {};
const onlineUserSockets = new Map();

const gameRuntime = createGameRuntime({
  io,
  players,
  gameStates,
  onlineUserSockets,
});

liveOpsService.bindRuntimeDeps({
  io,
  gameStates,
  onlineUserSockets,
  clearRoomBotTimers: gameRuntime.clearRoomBotTimers,
});

// ── HTTP ROUTES ─────────────────────────────────────────────────
mountHttpRoutes(app, {
  SECRET,
  rootDir: __dirname,
  io,
  players,
  gameStates,
  onlineUserSockets,
  initGameState: gameRuntime.initGameState,
  resumeBotIfCurrentTurn: gameRuntime.resumeBotIfCurrentTurn,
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

app.use("/api/admin", requireAdminIpAllowlist, createAdminRouter({
  io,
  gameStates,
  onlineUserSockets,
  clearRoomBotTimers: gameRuntime.clearRoomBotTimers,
}));
app.get(ADMIN_SECRET_PATH, requireAdminIpAllowlist, (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader(
    "Set-Cookie",
    `${ADMIN_GATE_COOKIE}=${ADMIN_GATE_TOKEN}; Path=/; HttpOnly; SameSite=Strict`
  );
  res.sendFile(path.join(__dirname, "admin.html"));
});

// ── STARTUP & SCHEMA VERIFICATION ───────────────────────────────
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

  try {
    await db.query("SELECT 1");
    logger.ok("MYSQL", "Database connection pool ready");
    server.once("close", startPlayerPresenceHistory(onlineUserSockets));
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
    rankSeason.ensureSchema().then(() => rankSeason.startClock()),
    labService.ensureLabSchema(),
    vipService.ensureVipSchema(),
    liveOpsService.ensureSchema(),
  ]);

  db.query(
    `UPDATE rooms SET room_status = 'finished', updated_at = NOW()
     WHERE room_status = 'playing'`
  ).then(([r]) => {
    if (r.affectedRows > 0) {
      logger.info("ROOM", `Recovered ${r.affectedRows} stale 'playing' room(s) -> 'finished'`);
    }
  }).catch(err => logger.err("ROOM", "Startup room cleanup failed", err));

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
  `).then(async () => {
    const [columns] = await db.query("SHOW COLUMNS FROM game_results LIKE 'winner_team_ids'");
    if (!columns.length) await db.query("ALTER TABLE game_results ADD COLUMN winner_team_ids JSON NULL");
    logger.ok("MYSQL", "Verified table: game_results");
  })
    .catch(err => logger.err("MYSQL", "Verify table game_results failed", err));
});
