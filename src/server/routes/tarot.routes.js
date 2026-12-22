// =============================================================================
// src/server/routes/tarot.routes.js — Character Skills, Tarot Cards, Chest & Upgrades
// =============================================================================
import express from "express";
import db from "../config/db.js";
import logger from "../utils/logger.js";
import tarotService from "../services/tarot.service.js";
import tarotRepo from "../repositories/tarot.repo.js";
import vipService from "../services/vip.service.js";
import { getVipPerks } from "../../shared/vipTiers.js";
import {
  TAROT_UPGRADE_BASE_COST,
  TAROT_HIGH_ECOIN_COST,
  TAROT_BASE_RATE,
  TAROT_ECOIN_MAX_RATE,
  TAROT_BOOK_BONUS,
  TAROT_PITY_STEP,
  TAROT_CRIT_CHANCE,
  TAROT_LUCK_TIERS,
  tarotCooldownFor,
  parseJsonCol,
  getUserTarotLevels,
} from "../game/tarotHelpers.js";

import { requirePlayer } from "./requirePlayer.js";
import { withLabWallet } from "../services/labTransaction.js";

export function createTarotRouter(secret) {
  const router = express.Router();

router.get("/characters/skills", async (req, res) => {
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

router.get("/tarots", async (req, res) => {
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

router.get("/users/:userId/tarots/active", async (req, res) => {
  try {
    const result = await tarotService.getActiveTarot(Number(req.params.userId));
    if (result?.success && Array.isArray(result.active_tarots)) {
      const d = await getUserTarotLevels(Number(req.params.userId));
      const lv = d?.levels || {};
      result.active_tarots = result.active_tarots.map(t => {
        const level = Number(lv[t.id]) >= 2 ? 2 : 1;
        return { ...t, level, cooldown_seconds: tarotCooldownFor(t, level) };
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

router.post("/users/:userId/tarots/active", async (req, res) => {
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
router.post("/api/match/claim-chest", async (req, res) => {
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

router.get("/users/:userId/tarots/upgrades", async (req, res) => {
  try {
    const uid = Number(req.params.userId);
    const data = await getUserTarotLevels(uid);
    if (!data) return res.json({ success: false, message: "Không tìm thấy user" });
    const cards = await tarotRepo.getAllTarots();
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
        lv1_cooldown: Object.fromEntries(cards.map(card => [card.id, tarotCooldownFor(card, 1)])),
        lv2_cooldown: Object.fromEntries(cards.map(card => [card.id, tarotCooldownFor(card, 2)])),
      },
    });
  } catch (err) {
    logger.err("TAROT", "GET tarot upgrades failed", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.post("/users/:userId/tarots/upgrade", requirePlayer(secret), async (req, res) => {
  try {
    const userId  = Number(req.params.userId);
    if (req.playerId !== userId) return res.status(403).json({ success: false, message: "Sai tài khoản." });
    const tarotId = Number(req.body.tarot_id);
    const highEcoinBoost = Boolean(req.body?.high_ecoin_boost);
    const booksRequested = Math.max(0, Math.min(10, Math.round(Number(req.body?.books_used || 0))));
    if (!Number.isInteger(tarotId) || !Number.isInteger(booksRequested)) {
      return res.json({ success: false, message: "Dữ liệu không hợp lệ" });
    }

    const tarot = await tarotRepo.getTarotsByIds([tarotId]);
    if (!tarot.length) return res.json({ success: false, message: "Thẻ không tồn tại" });

    const vipTier = await vipService.getUserVipTier(userId);
    const result = await withLabWallet(userId, async conn => {
      const data = await getUserTarotLevels(userId, conn);
      if (!data) return { success: false, message: "Không tìm thấy user" };

      if ((Number(data.levels[tarotId]) || 1) >= 2) {
        return { success: false, message: "Thẻ đã đạt cấp tối đa" };
      }

      const [[bookRow]] = await conn.query(
        "SELECT charges FROM user_lab_buffs WHERE user_id = ? AND buff_key = 'tarot_luck' LIMIT 1",
        [userId]
      );
      const currentBooks = Number(bookRow?.charges || 0);

      const vipPerks = getVipPerks(vipTier);
      const costDiscFactor = (100 - (vipPerks.upgrade_cost_discount_pct || 0)) / 100;
      const rawCost = highEcoinBoost ? TAROT_HIGH_ECOIN_COST : TAROT_UPGRADE_BASE_COST;
      const cost = Math.max(0, Math.round(rawCost * costDiscFactor));
      const booksToUse = highEcoinBoost ? 0 : booksRequested;

      if (booksToUse > currentBooks) {
        return { success: false, message: `Bạn chỉ còn ${currentBooks} Sách Cổ May Mắn!` };
      }
      if (data.ecoin < cost) {
        return { success: false, message: `Không đủ Ecoin (cần ${cost.toLocaleString("vi-VN")} Ecoin)` };
      }

      if (booksToUse > 0) {
        await conn.query(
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

      await conn.query(
        "UPDATE users SET ecoin = ?, tarot_levels = ?, tarot_luck_pity = ? WHERE id = ?",
        [newEcoin, JSON.stringify(data.levels), JSON.stringify(data.pity), userId]
      );

      return {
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
      };
    });
    res.json(result);
  } catch (err) {
    logger.err("TAROT", "POST tarot upgrade failed", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});


  return router;
}
