import { randomUUID } from "node:crypto";
import db from "../config/db.js";
import userRepo from "../repositories/user.repo.js";
import rankSeason from "./rankSeason.service.js";
import labService from "./lab.service.js";
import { SEASON_RANKS, seasonRankProgress } from "../../shared/seasonRanks.js";
import { ensurePlayerMatchActivity } from "./playerMatchActivity.service.js";

const restricted = "((u.is_banned = 1 AND (u.banned_until IS NULL OR u.banned_until > NOW())) OR u.muted_until > NOW())";
const cutoff = "NOW() - INTERVAL 7 DAY";
const recipientLimit = 500;
const amountLimit = 1_000_000;
const capacity = 2_147_483_647;
const scopes = new Set(["new", "inactive", "top"]);
const presentIds = ids => ids.length ? ids : [0];
const array = value => Array.isArray(value) ? value : typeof value === "string" ? JSON.parse(value) : [];
const issue = (message, status = 400) => Object.assign(new Error(message), { status });

let presenceSchema;
function ensurePresenceSchema() {
  presenceSchema ??= db.query(`CREATE TABLE IF NOT EXISTS player_presence_samples (
    minute_bucket BIGINT PRIMARY KEY, online_count INT NOT NULL
  ) ENGINE=InnoDB`).catch(error => { presenceSchema = null; throw error; });
  return presenceSchema;
}

export function startPlayerPresenceHistory(onlineUserSockets) {
  async function sample() {
    try {
      await ensurePresenceSchema();
      const bucket = Math.floor(Date.now() / 60000);
      await db.query("INSERT IGNORE INTO player_presence_samples (minute_bucket,online_count) VALUES (?,?)", [bucket, onlineUserSockets.size]);
      await db.query("DELETE FROM player_presence_samples WHERE minute_bucket<?", [bucket - 14 * 1440]);
    } catch (error) { console.warn("Player presence history:", error.message); }
  }
  void sample();
  const timer = setInterval(sample, 60000);
  timer.unref();
  return () => clearInterval(timer);
}

let schemas;
function ensureCampaignTables() {
  schemas ??= (async () => {
    await db.query(`CREATE TABLE IF NOT EXISTS player_reward_batches (
      id CHAR(36) PRIMARY KEY, admin_id INT NOT NULL, audience VARCHAR(24) NOT NULL,
      title VARCHAR(100) NOT NULL, message VARCHAR(500) NOT NULL, amount INT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, sent_at DATETIME NULL,
      INDEX idx_reward_sent (sent_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await db.query(`CREATE TABLE IF NOT EXISTS player_reward_recipients (
      batch_id CHAR(36) NOT NULL, user_id INT NOT NULL, balance_before INT NULL,
      balance_after INT NULL, read_at DATETIME NULL,
      PRIMARY KEY (batch_id,user_id), INDEX idx_reward_player (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  })().catch(error => { schemas = null; throw error; });
  return schemas;
}

async function transaction(work) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function seasonContext() {
  const season = await rankSeason.current();
  const [rows] = await db.query(`SELECT p.user_id FROM rank_season_points p JOIN users u ON u.id=p.user_id
    WHERE p.season_id=? AND p.exp>0 AND COALESCE(u.is_banned,0)=0
    ORDER BY p.exp DESC, p.wins DESC, p.wins/NULLIF(p.matches,0) DESC, p.user_id LIMIT 20`, [season.id]);
  return { season, top: presentIds(rows.map(row => row.user_id)) };
}

function conditionFor(scope, live, season, params) {
  if (scope === "new") return `u.created_at >= ${cutoff}`;
  if (scope === "restricted") return restricted;
  if (scope === "inactive") {
    params.push(presentIds(live.online));
    return `u.id NOT IN (?) AND COALESCE((SELECT MAX(last_seen_at) FROM user_sessions_log WHERE user_id=u.id),u.created_at)<${cutoff}`;
  }
  const ids = { online: live.online, playing: [...live.matches.keys()], top: season.top }[scope];
  if (ids) {
    params.push(presentIds(ids));
    return "u.id IN (?)";
  }
  return "1=1";
}

export function createPlayerOperations({ gameStates = {}, onlineUserSockets } = {}) {
  function liveSnapshot() {
    const matches = new Map();
    for (const [id, match] of Object.entries(gameStates)) {
      if (match?.demo_match || !match?.players?.length || ["LOADING", "FINISHED", "GAME_OVER"].includes(match.phase)) continue;
      for (const player of match.players) {
        if (Number(player.user_id) > 0) matches.set(Number(player.user_id), {
          id: Number(id), mode: match.match_mode, phase: match.phase, turn: match.turn_number,
          players: match.players.map(p => ({ name: p.name, user_id: p.user_id, bot: !!p.is_bot_controlled })),
        });
      }
    }
    return { matches, online: [...(onlineUserSockets?.keys() || [])].map(Number).filter(n => n > 0) };
  }

  async function list(query) {
    const live = liveSnapshot();
    const season = await seasonContext();
    const params = [];
    const conditions = [conditionFor(query.scope, live, season, params)];
    const search = String(query.search || "").trim().slice(0, 100);
    if (search) {
      const like = `%${search}%`;
      conditions.push("(CAST(u.id AS CHAR)=? OR u.username LIKE ? OR u.name LIKE ? OR u.email LIKE ?)");
      params.push(search.replace(/^#/, ""), like, like, like);
    }
    if (query.vip === "none") conditions.push("COALESCE(u.vip_tier,'')=''");
    else if (["F", "E", "D", "C", "SS", "VIP"].includes(query.vip)) {
      conditions.push("u.vip_tier=?");
      params.push(query.vip);
    }
    const tierIndex = SEASON_RANKS.findIndex(rank => rank.id === query.rank);
    if (tierIndex >= 0) {
      conditions.push("COALESCE(p.exp,0)>=?");
      params.push(SEASON_RANKS[tierIndex].minExp);
      if (SEASON_RANKS[tierIndex + 1]) {
        conditions.push("COALESCE(p.exp,0)<?");
        params.push(SEASON_RANKS[tierIndex + 1].minExp);
      }
    }
    const day = String(query.day || "");
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) {
      conditions.push("u.created_at>=? AND u.created_at < DATE_ADD(?, INTERVAL 1 DAY)");
      params.push(day, day);
    }
    if (query.stage === "character") conditions.push("u.active_character_id IS NOT NULL AND u.active_character_id>0");
    if (query.stage === "match") conditions.push("EXISTS (SELECT 1 FROM game_results g WHERE JSON_CONTAINS(g.all_player_ids,JSON_ARRAY(u.id)))");
    const from = `FROM users u LEFT JOIN rank_season_points p ON p.user_id=u.id AND p.season_id=? WHERE ${conditions.join(" AND ")}`;
    const filterParams = [season.season.id, ...params];
    const pageSize = 25;
    const [ [[totals]], [[count]] ] = await Promise.all([
      db.query(`SELECT COUNT(*) AS total, SUM(u.created_at>=${cutoff}) AS new_count,
        SUM(${restricted}) AS restricted_count,
        SUM(u.id IN (?)) AS online_count, SUM(u.id IN (?)) AS playing_count FROM users u`,
      [presentIds(live.online), presentIds([...live.matches.keys()])]),
      db.query(`SELECT COUNT(*) AS total ${from}`, filterParams),
    ]);
    const page = Math.min(Math.max(1, Math.floor(Number(query.page) || 1)), Math.max(1, Math.ceil(count.total / pageSize)));
    const order = query.sort === "new" ? "u.created_at DESC,u.id DESC" : query.sort === "active" ? "last_seen DESC,u.id" : "u.id";
    const [users] = await db.query(`SELECT u.id,u.username,u.name,u.ecoin,u.role,u.vip_tier,u.total_topup_vnd,u.active_avatar_id,u.created_at,
      u.ban_reason,u.banned_until,u.mute_reason,u.muted_until,
      (u.is_banned=1 AND (u.banned_until IS NULL OR u.banned_until>NOW())) AS is_banned_active,
      COALESCE(u.muted_until>NOW(),0) AS is_muted_active,
      COALESCE(p.exp,0) AS season_exp, (SELECT MAX(last_seen_at) FROM user_sessions_log WHERE user_id=u.id) AS last_seen
      ${from} ORDER BY ${order} LIMIT ? OFFSET ?`, [...filterParams, pageSize, (page - 1) * pageSize]);
    const online = new Set(live.online);
    return { users: users.map(user => ({ ...user, is_online: online.has(user.id), room: live.matches.get(user.id)?.id,
      rank: seasonRankProgress(user.season_exp).tier })), totals, total: Number(count.total), page, page_size: pageSize, season: season.season.name };
  }

  async function profile(id, tab) {
    const [[user]] = await db.query(`SELECT id,name,username,email,role,active_avatar_id,active_character_id,active_bg_id,active_wing_id,
      active_tarot_ids,tarot_levels,ecoin,vip_tier,total_topup_vnd,created_at,ban_reason,banned_until,is_banned,mute_reason,muted_until,
      (SELECT MAX(last_seen_at) FROM user_sessions_log WHERE user_id=users.id) AS last_seen FROM users WHERE id=?`, [id]);
    if (!user) throw issue("Không tìm thấy người chơi.", 404);
    if (tab === "matches") {
      await ensurePlayerMatchActivity();
      const [matches] = await db.query(`SELECT g.id,room_id,match_mode,bet_ecoin,winner_id,winner_team_ids,winner_name,win_amount,all_player_ids,played_at,a.outcome_json
        FROM game_results g LEFT JOIN player_match_activity a ON a.game_result_id=g.id
        WHERE JSON_CONTAINS(all_player_ids,JSON_ARRAY(?)) ORDER BY played_at DESC,g.id DESC LIMIT 40`, [id]);
      return { matches: matches.map(({ outcome_json, ...match }) => {
        const data = typeof outcome_json === "string" ? JSON.parse(outcome_json) : outcome_json;
        return { ...match, player_outcome: data ? {
          surrendered: data.surrendered.includes(id), exp: data.xp[id] ?? null,
          season_exp: data.seasonXp[id] ?? null, ecoin: data.ecoin[id] ?? (Number(match.winner_id) === 0 ? 0 : null),
        } : null };
      }) };
    }
    if (tab === "assets") {
      const ids = array(user.active_tarot_ids).map(Number).filter(x => Number.isSafeInteger(x) && x > 0);
      const [inventory, buffs, locker, [tarots], [avatars], [wings]] = await Promise.all([
        userRepo.buildLoginPayload(user), labService.getLabBuffs(id), rankSeason.getLocker(id),
        db.query("SELECT id,name,art_lv1,art_lv2 FROM tarots WHERE id IN (?)", [presentIds(ids)]),
        db.query("SELECT avatar_id FROM user_avatars WHERE user_id=? ORDER BY avatar_id", [id]),
        db.query("SELECT wing_id FROM user_wings WHERE user_id=? ORDER BY wing_id", [id]),
      ]);
      return { active: inventory.active, characters: inventory.characters, skins: inventory.skins, backgrounds: inventory.backgrounds,
        tarots, levels: user.tarot_levels, equipped: { bg: user.active_bg_id, wing: user.active_wing_id }, buffs, locker, avatars, wings };
    }
    if (tab === "economy") {
      await ensureCampaignTables();
      const [[payments], [ledger]] = await Promise.all([
        db.query(`SELECT order_code,amount_vnd,paid_amount_vnd,ecoin_amount,status,exception_reason,paid_at,created_at
          FROM payment_orders WHERE user_id=? ORDER BY id DESC LIMIT 30`, [id]),
        db.query(`SELECT b.title,b.message,b.sent_at,b.admin_id,b.amount,r.balance_before,r.balance_after
          FROM player_reward_recipients r JOIN player_reward_batches b ON b.id=r.batch_id
          WHERE r.user_id=? AND b.sent_at IS NOT NULL ORDER BY b.sent_at DESC LIMIT 30`, [id]),
      ]);
      return { user, payments, ledger };
    }
    if (tab === "support") {
      const [[tickets], [audit]] = await Promise.all([
        db.query("SELECT id,ticket_code,status,subject,created_at FROM support_tickets WHERE user_id=? ORDER BY id DESC LIMIT 25", [id]),
        db.query(`SELECT l.action,l.created_at,l.admin_id,u.username AS operator
          FROM admin_audit_logs l LEFT JOIN users u ON u.id=l.admin_id
          WHERE l.target_type='user' AND l.target_id=? ORDER BY l.id DESC LIMIT 30`, [String(id)]),
      ]);
      return { user, tickets, audit };
    }
    const live = liveSnapshot();
    return { user, room: live.matches.get(id) || null, is_online: live.online.includes(id),
      season: await rankSeason.playerProgress(id, { includeHistory: false }) };
  }

  async function analytics() {
    await ensurePlayerMatchActivity();
    await ensurePresenceSchema();
    const [[registrations], [[funnel]], [modes], [surrenders], [online]] = await Promise.all([
      db.query(`SELECT DATE_FORMAT(created_at,'%Y-%m-%d') AS day,COUNT(*) AS total FROM users
        WHERE created_at>=CURDATE()-INTERVAL 13 DAY GROUP BY day ORDER BY day`),
      db.query(`SELECT COUNT(*) AS registered, SUM(u.active_character_id>0) AS character_count,
        SUM(u.active_character_id>0 AND EXISTS(SELECT 1 FROM game_results g WHERE JSON_CONTAINS(g.all_player_ids,JSON_ARRAY(u.id)))) AS match_count
        FROM users u WHERE u.created_at>=${cutoff}`),
      db.query(`SELECT match_mode, COUNT(*) AS total FROM game_results
        WHERE played_at>=${cutoff} GROUP BY match_mode ORDER BY total DESC`),
      db.query(`SELECT g.match_mode,COUNT(*) AS tracked,SUM(a.surrendered_count>0) AS total
        FROM player_match_activity a JOIN game_results g ON g.id=a.game_result_id
        WHERE g.played_at>=${cutoff} GROUP BY g.match_mode ORDER BY tracked DESC`),
      db.query(`SELECT FLOOR(minute_bucket/15)*15 AS bucket,MAX(online_count) AS total
        FROM player_presence_samples WHERE minute_bucket>=? GROUP BY bucket ORDER BY bucket`, [Math.floor(Date.now()/60000)-1440]),
    ]);
    return { registrations, funnel, modes, surrenders, online };
  }

  async function preview(adminId, input) {
    const scope = String(input.scope || "");
    const playerId = Number(input.user_id);
    const amount = Number(input.amount);
    const title = String(input.title || "").trim();
    const message = String(input.message || "").trim();
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > amountLimit || !title || title.length > 100 || !message || message.length > 500) {
      throw issue("Nhập tiêu đề, nội dung và từ 1 đến 1.000.000 Ecoin mỗi người.");
    }
    if (scope !== "single" && !scopes.has(scope)) throw issue("Nhóm nhận quà không hợp lệ.");
    if (scope === "single" && (!Number.isSafeInteger(playerId) || playerId < 1)) throw issue("UID không hợp lệ.");
    const params = [];
    const where = scope === "single" ? "u.id=?" : conditionFor(scope, liveSnapshot(), await seasonContext(), params);
    if (scope === "single") params.push(playerId);
    else params.push(capacity - amount);
    const limits = scope === "single" ? "" : `AND u.role='user' AND NOT COALESCE(${restricted},0) AND COALESCE(u.ecoin,0)<=?`;
    const [rows] = await db.query(`SELECT u.id,u.name,u.ecoin FROM users u WHERE ${where} ${limits} ORDER BY u.id LIMIT ?`, [...params, recipientLimit + 1]);
    if (!rows.length) throw issue("Nhóm này chưa có người nhận đủ điều kiện.");
    if (rows.length > recipientLimit) throw issue("Nhóm có hơn 500 người. Hãy chọn nhóm nhỏ hơn.");
    if (scope === "single" && Number(rows[0].ecoin) > capacity - amount) throw issue("Số dư sau khi cộng vượt giới hạn.");
    await ensureCampaignTables();
    const id = randomUUID();
    await transaction(async connection => {
      await connection.query("DELETE FROM player_reward_recipients WHERE batch_id IN (SELECT id FROM player_reward_batches WHERE sent_at IS NULL AND created_at<NOW()-INTERVAL 1 DAY)");
      await connection.query("DELETE FROM player_reward_batches WHERE sent_at IS NULL AND created_at<NOW()-INTERVAL 1 DAY");
      await connection.query("INSERT INTO player_reward_batches (id,admin_id,audience,title,message,amount) VALUES (?,?,?,?,?,?)",
        [id, adminId, scope, title, message, amount]);
      await connection.query("INSERT INTO player_reward_recipients (batch_id,user_id,balance_before) VALUES ?",
        [rows.map(row => [id, row.id, scope === "single" ? Number(row.ecoin || 0) : null])]);
    });
    return { id, scope, title, message, amount, count: rows.length, total: rows.length * amount,
      sample: rows.slice(0, 8), balance_after: scope === "single" ? Number(rows[0].ecoin || 0) + amount : null };
  }

  async function send(adminId, id) {
    if (!/^[0-9a-f-]{36}$/i.test(String(id))) throw issue("Mã xem trước không hợp lệ.");
    await ensureCampaignTables();
    return transaction(async connection => {
      const [[batch]] = await connection.query(`SELECT *, created_at<NOW()-INTERVAL 15 MINUTE AS expired
        FROM player_reward_batches WHERE id=? AND admin_id=? FOR UPDATE`, [id, adminId]);
      if (!batch) throw issue("Không tìm thấy bản xem trước.", 404);
      const [[{ total }]] = await connection.query("SELECT COUNT(*) AS total FROM player_reward_recipients WHERE batch_id=?", [id]);
      if (batch.sent_at) return { count: Number(total), already_sent: true };
      if (batch.expired) throw issue("Bản xem trước đã hết hạn. Hãy xem trước lại.", 409);
      const [rows] = await connection.query(`SELECT u.id,COALESCE(u.ecoin,0) AS balance,u.role,
        r.balance_before AS preview_balance,COALESCE(${restricted},0) AS restricted
        FROM player_reward_recipients r JOIN users u ON u.id=r.user_id WHERE r.batch_id=? ORDER BY u.id FOR UPDATE`, [id]);
      if (rows.length !== Number(total) || !rows.length || rows.some(row => Number(row.balance) > capacity - batch.amount ||
          (batch.audience === "single" ? Number(row.preview_balance) !== Number(row.balance) : row.role !== "user" || row.restricted))) {
        throw issue("Danh sách hoặc số dư đã đổi. Hãy xem trước lại.", 409);
      }
      await connection.query(`UPDATE player_reward_recipients r JOIN users u ON u.id=r.user_id
        SET r.balance_before=COALESCE(u.ecoin,0),r.balance_after=COALESCE(u.ecoin,0)+? WHERE r.batch_id=?`, [batch.amount, id]);
      await connection.query(`UPDATE users u JOIN player_reward_recipients r ON r.user_id=u.id
        SET u.ecoin=r.balance_after WHERE r.batch_id=?`, [id]);
      await connection.query("UPDATE player_reward_batches SET sent_at=NOW() WHERE id=?", [id]);
      await connection.query("INSERT INTO admin_audit_logs (admin_id,action,target_type,target_id,detail) VALUES (?,?,?,?,?)", [
        adminId, "PLAYER_REWARD_SENT", batch.audience === "single" ? "user" : "reward_batch",
        batch.audience === "single" ? String(rows[0].id) : id, JSON.stringify({ batch_id: id, count: rows.length, amount: batch.amount }),
      ]);
      return { count: rows.length };
    });
  }

  async function rewardHistory() {
    await ensureCampaignTables();
    const [history] = await db.query(`SELECT b.id,b.title,b.audience,b.amount,b.sent_at,b.admin_id,COUNT(*) AS recipients
      FROM player_reward_batches b JOIN player_reward_recipients r ON r.batch_id=b.id WHERE b.sent_at IS NOT NULL
      GROUP BY b.id,b.title,b.audience,b.amount,b.sent_at,b.admin_id ORDER BY b.sent_at DESC LIMIT 30`);
    return history;
  }

  async function rewardRecipients(id) {
    await ensureCampaignTables();
    const [[batch]] = await db.query("SELECT id,title,sent_at FROM player_reward_batches WHERE id=? AND sent_at IS NOT NULL", [id]);
    if (!batch) throw issue("Không tìm thấy đợt gửi đã hoàn tất.", 404);
    const [recipients] = await db.query(`SELECT r.user_id,u.name,u.username,r.balance_before,r.balance_after,r.read_at
      FROM player_reward_recipients r LEFT JOIN users u ON u.id=r.user_id WHERE r.batch_id=? ORDER BY r.user_id`, [id]);
    return { batch, recipients };
  }

  return { list, profile, analytics, preview, send, rewardHistory, rewardRecipients };
}

export async function listRewardMail(userId, summary = false) {
  await ensureCampaignTables();
  if (summary) {
    const [[{ unread }]] = await db.query(`SELECT COUNT(*) AS unread FROM player_reward_recipients r
      JOIN player_reward_batches b ON b.id=r.batch_id WHERE r.user_id=? AND r.read_at IS NULL AND b.sent_at IS NOT NULL`, [userId]);
    return { unread: Number(unread) };
  }
  const [[user]] = await db.query("SELECT COALESCE(ecoin,0) AS ecoin FROM users WHERE id=?", [userId]);
  const [mail] = await db.query(`SELECT b.id,b.title,b.message,b.amount,b.sent_at,r.read_at
    FROM player_reward_recipients r JOIN player_reward_batches b ON b.id=r.batch_id
    WHERE r.user_id=? AND b.sent_at IS NOT NULL ORDER BY b.sent_at DESC,b.id DESC LIMIT 30`, [userId]);
  return { ecoin: user?.ecoin ?? 0, mail };
}

export async function markRewardMailRead(userId, id) {
  await ensureCampaignTables();
  await db.query(`UPDATE player_reward_recipients r JOIN player_reward_batches b ON b.id=r.batch_id
    SET r.read_at=COALESCE(r.read_at,NOW()) WHERE r.user_id=? AND r.batch_id=? AND b.sent_at IS NOT NULL`, [userId, id]);
}
