import db from "../config/db.js";
import logger from "../utils/logger.js";
import {
  VIP_TIERS,
  VIP_TIER_MAP,
  normalizeVipTier,
  getVipTierByTopup,
  getVipPerks,
  getNextVipTier,
  getClaimableVipTiers,
} from "../../shared/vipTiers.js";

function parseClaimedList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((t) => normalizeVipTier(t)).filter(Boolean);
  if (typeof raw === "string") {
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.map((t) => normalizeVipTier(t)).filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return [];
}

const vipService = {
  async ensureVipSchema() {
    try {
      const [cols] = await db.query(
        `SELECT COLUMN_NAME
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'
           AND COLUMN_NAME IN ('total_topup_vnd', 'vip_tier', 'vip_claimed_tiers')`
      );
      const existing = new Set((cols || []).map((c) => c.COLUMN_NAME));

      if (!existing.has("total_topup_vnd")) {
        await db.query(`ALTER TABLE users ADD COLUMN total_topup_vnd INT NOT NULL DEFAULT 0`);
      }
      if (!existing.has("vip_tier")) {
        await db.query(`ALTER TABLE users ADD COLUMN vip_tier VARCHAR(8) NULL DEFAULT NULL`);
      }
      if (!existing.has("vip_claimed_tiers")) {
        await db.query(`ALTER TABLE users ADD COLUMN vip_claimed_tiers TEXT NULL`);
      }

      logger.ok("VIP", "Verified users VIP columns: total_topup_vnd, vip_tier, vip_claimed_tiers");
    } catch (err) {
      logger.err("VIP", "ensureVipSchema failed", err);
    }
  },

  async getUserVipRow(userId) {
    const uid = Number(userId);
    if (!uid) return null;
    const [[row]] = await db.query(
      "SELECT id, ecoin, total_topup_vnd, vip_tier, vip_claimed_tiers FROM users WHERE id = ? LIMIT 1",
      [uid]
    );
    if (!row) return null;
    const totalTopup = Math.max(0, Math.floor(Number(row.total_topup_vnd) || 0));
    const computedTier = getVipTierByTopup(totalTopup);
    const dbTier = normalizeVipTier(row.vip_tier);
    const effectiveTier = dbTier || computedTier;
    return {
      user_id: uid,
      ecoin: Number(row.ecoin || 0),
      total_topup_vnd: totalTopup,
      vip_tier: effectiveTier,
      claimed_tiers: parseClaimedList(row.vip_claimed_tiers),
    };
  },

  async getUserVipTier(userId) {
    const row = await this.getUserVipRow(userId);
    return row?.vip_tier || null;
  },

  async getVipStatus(userId) {
    const row = await this.getUserVipRow(userId);
    if (!row) return { success: false, message: "Không tìm thấy người chơi" };

    const nextCfg = getNextVipTier(row.total_topup_vnd);
    const claimable = getClaimableVipTiers(row.total_topup_vnd, row.claimed_tiers);
    const perks = getVipPerks(row.vip_tier);

    return {
      success: true,
      user_id: row.user_id,
      total_topup_vnd: row.total_topup_vnd,
      vip_tier: row.vip_tier,
      next_tier: nextCfg ? nextCfg.tier : null,
      next_target_vnd: nextCfg ? nextCfg.min_topup_vnd : null,
      claimed_tiers: row.claimed_tiers,
      claimable_tiers: claimable,
      has_claimable: claimable.length > 0,
      perks,
      tiers: VIP_TIERS,
    };
  },

  /**
   * Cộng tiền nạp (VND) tích lũy khi thanh toán PayOS thành công và cập nhật vip_tier.
   */
  async addTopupVnd(userId, amountVnd) {
    const uid = Number(userId);
    const addVnd = Math.max(0, Math.floor(Number(amountVnd) || 0));
    if (!uid || addVnd <= 0) return null;

    await db.query(
      "UPDATE users SET total_topup_vnd = COALESCE(total_topup_vnd, 0) + ? WHERE id = ?",
      [addVnd, uid]
    );
    const [[row]] = await db.query(
      "SELECT total_topup_vnd, vip_tier FROM users WHERE id = ? LIMIT 1",
      [uid]
    );
    const total = Math.max(0, Math.floor(Number(row?.total_topup_vnd) || 0));
    const newTier = getVipTierByTopup(total);
    if (normalizeVipTier(row?.vip_tier) !== newTier) {
      await db.query("UPDATE users SET vip_tier = ? WHERE id = ?", [newTier, uid]);
    }
    return { total_topup_vnd: total, vip_tier: newTier };
  },

  /**
   * Admin chỉnh trực tiếp total_topup_vnd hoặc vip_tier để test nhanh.
   */
  async adminUpdateUserVip(userId, { total_topup_vnd, vip_tier } = {}) {
    const uid = Number(userId);
    if (!uid) return { success: false, message: "Thiếu user_id" };

    const [[cur]] = await db.query(
      "SELECT total_topup_vnd, vip_tier FROM users WHERE id = ? LIMIT 1",
      [uid]
    );
    if (!cur) return { success: false, message: "Không tìm thấy người chơi" };

    let nextTopup = Math.max(0, Math.floor(Number(cur.total_topup_vnd) || 0));
    let nextTier = normalizeVipTier(cur.vip_tier);

    if (total_topup_vnd !== undefined && total_topup_vnd !== null && total_topup_vnd !== "") {
      nextTopup = Math.max(0, Math.floor(Number(total_topup_vnd) || 0));
      nextTier = getVipTierByTopup(nextTopup);
    }

    if (vip_tier !== undefined) {
      const cleanTier = vip_tier === "" || vip_tier === null ? null : normalizeVipTier(vip_tier);
      if (vip_tier !== "" && vip_tier !== null && !cleanTier) {
        return { success: false, message: "Cấp VIP không hợp lệ (F, E, D, C, SS, VIP)" };
      }
      nextTier = cleanTier;
      if (cleanTier && VIP_TIER_MAP[cleanTier] && nextTopup < VIP_TIER_MAP[cleanTier].min_topup_vnd) {
        nextTopup = VIP_TIER_MAP[cleanTier].min_topup_vnd;
      } else if (!cleanTier && total_topup_vnd === undefined) {
        nextTopup = 0;
      }
    }

    await db.query(
      "UPDATE users SET total_topup_vnd = ?, vip_tier = ? WHERE id = ?",
      [nextTopup, nextTier, uid]
    );

    return {
      success: true,
      user_id: uid,
      total_topup_vnd: nextTopup,
      vip_tier: nextTier,
    };
  },

  /**
   * Nhận quà mốc 1 lần cho một tier đã đạt (dùng transaction + FOR UPDATE chống nhận trùng).
   */
  async claimVipMilestone(userId, tierInput) {
    const uid = Number(userId);
    const tier = normalizeVipTier(tierInput);
    if (!uid || !tier || !VIP_TIER_MAP[tier]) {
      return { success: false, message: "Cấp đánh giá không hợp lệ" };
    }

    const tierCfg = VIP_TIER_MAP[tier];
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [[uRow]] = await conn.query(
        "SELECT id, ecoin, total_topup_vnd, vip_tier, vip_claimed_tiers FROM users WHERE id = ? FOR UPDATE",
        [uid]
      );
      if (!uRow) {
        await conn.rollback();
        return { success: false, message: "Không tìm thấy người chơi" };
      }

      const totalTopup = Math.max(0, Math.floor(Number(uRow.total_topup_vnd) || 0));
      if (totalTopup < tierCfg.min_topup_vnd) {
        await conn.rollback();
        return { success: false, message: `Bạn chưa đạt mốc tích nạp cho ${tierCfg.label}` };
      }

      const claimed = parseClaimedList(uRow.vip_claimed_tiers);
      if (claimed.includes(tier)) {
        await conn.rollback();
        return { success: false, message: `Bạn đã nhận quà mốc ${tierCfg.label} rồi` };
      }

      claimed.push(tier);
      const rewardEcoin = Number(tierCfg.milestone_reward?.ecoin || 0);
      const rewardPotions = Number(tierCfg.milestone_reward?.potions || 0);
      const newEcoin = Number(uRow.ecoin || 0) + rewardEcoin;
      const computedTier = getVipTierByTopup(totalTopup);

      await conn.query(
        "UPDATE users SET ecoin = ?, vip_tier = ?, vip_claimed_tiers = ? WHERE id = ?",
        [newEcoin, computedTier, JSON.stringify(claimed), uid]
      );

      if (rewardPotions > 0) {
        await conn.query(
          `INSERT INTO user_lab_buffs (user_id, buff_key, charges)
           VALUES (?, 'tarot_luck', ?)
           ON DUPLICATE KEY UPDATE charges = charges + VALUES(charges)`,
          [uid, rewardPotions]
        );
      }

      await conn.commit();

      const nextCfg = getNextVipTier(totalTopup);
      const claimable = getClaimableVipTiers(totalTopup, claimed);

      return {
        success: true,
        tier,
        reward: { ecoin: rewardEcoin, potions: rewardPotions },
        ecoin_after: newEcoin,
        total_topup_vnd: totalTopup,
        vip_tier: computedTier,
        next_tier: nextCfg ? nextCfg.tier : null,
        next_target_vnd: nextCfg ? nextCfg.min_topup_vnd : null,
        claimed_tiers: claimed,
        claimable_tiers: claimable,
        has_claimable: claimable.length > 0,
      };
    } catch (err) {
      await conn.rollback().catch(() => {});
      logger.err("VIP", "claimVipMilestone failed", err);
      return { success: false, message: "Lỗi hệ thống khi nhận quà mốc" };
    } finally {
      conn.release();
    }
  },
};

export default vipService;
