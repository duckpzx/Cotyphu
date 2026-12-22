import db from "../config/db.js";
import logger from "../utils/logger.js";
import { randomUUID } from "node:crypto";
import questionsRepo from "../repositories/questions.repo.js";
import tarotRepo from "../repositories/tarot.repo.js";
import characterRepo from "../repositories/character.repo.js";
import { getUserTarotLevels, tarotCooldownFor } from "../game/tarotHelpers.js";
import { withLabWallet } from "./labTransaction.js";

const quizzes = new Map();
const expired = { success: false, message: "Lượt thi đã hết hạn hoặc đã mở ở cửa sổ khác." };

const DAILY_REWARD_LIMIT = 3;

export const LAB_BUFF_CATALOG = [
  {
    key: "buff_start_cash",
    name: "Bùa Khởi Đầu Tài Lộc",
    icon: "💰",
    effect: "+10% tiền mặt khởi đầu ở ván đấu tiếp theo",
    cost_ecoin: 15000,
    min_iq: 100,
    color: "#f59e0b",
  },
  {
    key: "buff_shield_rent",
    name: "Bùa Bảo Hộ Địa Ốc",
    icon: "🛡️",
    effect: "Giảm 20% tiền thuê ô đầu tiên khi dẫm đất đối thủ",
    cost_ecoin: 18000,
    min_iq: 120,
    color: "#38bdf8",
  },
  {
    key: "buff_quiz_5050",
    name: "Bùa Trí Tuệ 50/50",
    icon: "🎓",
    effect: "Loại 2 đáp án sai ở câu hỏi đầu tiên của Thầy Giáo",
    cost_ecoin: 12000,
    min_iq: 100,
    color: "#a855f7",
  },
];

export const CODEX_MILESTONES = [
  { key: "codex_tarot_3",  type: "tarot", target: 3,  label: "Nâng 3 thẻ lên Lv.2",  reward_ecoin: 25000 },
  { key: "codex_tarot_6",  type: "tarot", target: 6,  label: "Nâng 6 thẻ lên Lv.2",  reward_ecoin: 65000 },
  { key: "codex_tarot_10", type: "tarot", target: 10, label: "Nâng 10 thẻ lên Lv.2", reward_ecoin: 180000 },
  { key: "codex_char_2",   type: "char",  target: 2,  label: "Sở hữu 2 nhân vật",    reward_ecoin: 35000 },
  { key: "codex_char_5",   type: "char",  target: 5,  label: "Sở hữu 5 nhân vật",    reward_ecoin: 120000 },
  { key: "codex_char_7",   type: "char",  target: 7,  label: "Sở hữu 7 nhân vật",    reward_ecoin: 300000 },
];

const labService = {
  async ensureLabSchema() {
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS lab_quiz_runs (
          id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          run_date DATE NOT NULL,
          correct_count INT NOT NULL DEFAULT 0,
          total_answered INT NOT NULL DEFAULT 0,
          max_combo INT NOT NULL DEFAULT 0,
          iq_gained INT NOT NULL DEFAULT 0,
          ecoin_reward INT NOT NULL DEFAULT 0,
          luck_dust_gained INT NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_lab_quiz_user_date (user_id, run_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      await db.query(`
        CREATE TABLE IF NOT EXISTS user_lab_buffs (
          user_id INT NOT NULL,
          buff_key VARCHAR(40) NOT NULL,
          charges INT NOT NULL DEFAULT 0,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (user_id, buff_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      await db.query(`
        CREATE TABLE IF NOT EXISTS user_codex_rewards (
          user_id INT NOT NULL,
          reward_key VARCHAR(40) NOT NULL,
          reward_ecoin INT NOT NULL DEFAULT 0,
          claimed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (user_id, reward_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      logger.ok("LAB", "Verified tables: lab_quiz_runs, user_lab_buffs, user_codex_rewards");
    } catch (err) {
      logger.err("LAB", "ensureLabSchema failed", err);
    }
  },

  async quizInfo(uid) {
    const [[stats]] = await db.query(
      "SELECT iq_score, best_quiz_streak FROM user_scholar_stats WHERE user_id = ?", [uid]);
    const [[runs]] = await db.query(
      "SELECT COUNT(*) AS n FROM lab_quiz_runs WHERE user_id = ? AND run_date = CURDATE()", [uid]);
    return {
      success: true, current_iq: Number(stats?.iq_score ?? 100), best_streak: Number(stats?.best_quiz_streak || 0),
      runs_today: Number(runs.n), daily_reward_limit: DAILY_REWARD_LIMIT,
    };
  },

  async startQuizSprint(uid) {
    const questions = await questionsRepo.getRandomQuestions(15);
    if (!questions.length) return { success: false, message: "Kho câu hỏi đang trống." };
    const run = { id: randomUUID(), questions, answers: [], deadline: Date.now() + 60000 };
    clearTimeout(quizzes.get(uid)?.cleanup);
    quizzes.set(uid, run);
    run.cleanup = setTimeout(() => {
      if (quizzes.get(uid) === run) quizzes.delete(uid);
    }, 180000).unref();
    return {
      success: true, run_id: run.id, duration_sec: 60,
      questions: questions.map(({ correct, ...publicQuestion }) => publicQuestion),
    };
  },

  answerQuiz(uid, { run_id, index, answer }) {
    const run = quizzes.get(uid);
    if (!run || run.id !== run_id || run.pending) return expired;
    if (!Number.isInteger(index) || !run.questions[index] || index > run.answers.length ||
        !["A", "B", "C", "D"].includes(answer)) return { success: false, message: "Đáp án không hợp lệ." };
    if (!run.answers[index]) {
      if (Date.now() >= run.deadline) return { success: true, timed_out: true };
      run.answers.push(answer);
    }
    return { success: true, correct: run.questions[index].correct, picked: run.answers[index] };
  },

  async submitQuizSprint(uid, { run_id }) {
    const run = quizzes.get(uid);
    if (!run || run.id !== run_id) return expired;
    if (run.pending) return run.pending;
    let correct = 0, streak = 0, combo = 0;
    run.answers.forEach((answer, index) => {
      if (answer === run.questions[index].correct) {
        correct++;
        combo = Math.max(combo, ++streak);
      } else streak = 0;
    });
    const total = run.answers.length;
    if (total < run.questions.length && Date.now() < run.deadline - 1500) {
      return { success: false, message: "Lượt thi vẫn đang diễn ra." };
    }
    if (!total) return { success: false, message: "Bạn chưa trả lời câu nào. Lượt thưởng được bảo lưu." };
    run.pending = withLabWallet(uid, async conn => {
      const [[row]] = await conn.query(
        "SELECT COUNT(*) AS cnt FROM lab_quiz_runs WHERE user_id = ? AND run_date = CURDATE()", [uid]);
      const runsToday = Number(row.cnt);
      const canEarnReward = runsToday < DAILY_REWARD_LIMIT;
      // Combo multiplier: x1 (<3), x2 (3-5), x3 (>=6)
      const mult = combo >= 6 ? 3 : combo >= 3 ? 2 : 1;
      const iqGained = correct > 0 ? correct * 6 + combo * 4 : 0;
      const ecoinReward = canEarnReward && correct > 0 ? Math.min(25000, correct * 1200 * mult) : 0;
      // Rơi ngẫu nhiên Sách Cổ May Mắn từ nhiệm vụ Quiz 60s (càng trả lời đúng nhiều & combo cao tỷ lệ rơi càng lớn)
      const dropProb = combo >= 6 ? 0.90 : combo >= 3 ? 0.55 : correct >= 4 ? 0.30 : 0;
      const luckDust = canEarnReward && dropProb > 0 && Math.random() < dropProb ? 1 : 0;

      await conn.query(
        `INSERT INTO lab_quiz_runs
           (user_id, run_date, correct_count, total_answered, max_combo, iq_gained, ecoin_reward, luck_dust_gained)
         VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?)`,
        [uid, correct, total, combo, iqGained, ecoinReward, luckDust]
      );

      // Cập nhật Điểm Học Giả & Chuỗi Quiz lên BXH Trạng Nguyên
      await conn.query(
          `INSERT INTO user_scholar_stats (user_id, iq_score, quiz_correct, quiz_total, best_quiz_streak)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             iq_score = iq_score + VALUES(iq_score) - 100,
             quiz_correct = quiz_correct + VALUES(quiz_correct),
             quiz_total = quiz_total + VALUES(quiz_total),
             best_quiz_streak = GREATEST(best_quiz_streak, VALUES(best_quiz_streak))`,
          [uid, 100 + iqGained, correct, total, combo]
      );

      if (ecoinReward > 0) {
        await conn.query("UPDATE users SET ecoin = COALESCE(ecoin, 0) + ? WHERE id = ?", [ecoinReward, uid]);
      }
      const [[uRow]] = await conn.query("SELECT ecoin FROM users WHERE id = ? LIMIT 1", [uid]);
      const newEcoin = Number(uRow?.ecoin || 0);

      if (luckDust > 0) {
        await conn.query(
          `INSERT INTO user_lab_buffs (user_id, buff_key, charges) VALUES (?, 'tarot_luck', ?)
           ON DUPLICATE KEY UPDATE charges = charges + VALUES(charges)`,
          [uid, luckDust]
        );
      }

      const [[statRow]] = await conn.query(
        "SELECT iq_score, best_quiz_streak FROM user_scholar_stats WHERE user_id = ? LIMIT 1",
        [uid]
      );

      return {
        success: true,
        correct_count: correct,
        total_answered: total,
        max_combo: combo,
        combo_mult: mult,
        iq_gained: iqGained,
        total_iq: Number(statRow?.iq_score || 100),
        ecoin_reward: ecoinReward,
        new_ecoin: newEcoin,
        luck_dust_gained: luckDust,
        runs_today: runsToday + 1,
        daily_reward_limit: DAILY_REWARD_LIMIT,
        reward_capped: !canEarnReward,
      };
    }).catch(error => {
      run.pending = null;
      throw error;
    });
    return run.pending;
  },

  async getCodex(uid) {
    // All cards are playable from Lv.1. Only Lv.2 represents earned progress.
    const [tarots, characters, data, [owned], [claimed]] = await Promise.all([
      tarotRepo.getAllTarots(), characterRepo.getAllCharacters(), getUserTarotLevels(uid),
      db.query("SELECT character_id FROM user_characters WHERE user_id = ?", [uid]),
      db.query("SELECT reward_key FROM user_codex_rewards WHERE user_id = ?", [uid]),
    ]);
    const claimedSet = new Set(claimed.map(row => row.reward_key));
    const ownedIds = new Set(owned.map(row => Number(row.character_id)));
    const tarotList = tarots.map(card => ({
      ...card,
      owned: Number(data.levels[card.id]) >= 2,
      cd_lv1: tarotCooldownFor(card, 1),
      cd_lv2: tarotCooldownFor(card, 2),
      art_lv1: card.art_lv1,
      art_lv2: card.art_lv2,
    }));
    const charList = characters.map(c => ({ ...c, owned: ownedIds.has(Number(c.id)) }));
    const ownedTarotCount = tarotList.filter(t => t.owned).length;
    const ownedCharCount = charList.filter(c => c.owned).length;

    const milestones = CODEX_MILESTONES.map(m => {
      const cur = m.type === "tarot" ? ownedTarotCount : ownedCharCount;
      const unlocked = cur >= m.target;
      const claimed = claimedSet.has(m.key);
      return { ...m, current: cur, unlocked, claimed, can_claim: unlocked && !claimed };
    });

    return {
      success: true,
      progress: {
        tarots_owned: ownedTarotCount,
        tarots_total: tarotList.length,
        chars_owned: ownedCharCount,
        chars_total: charList.length,
      },
      tarots: tarotList,
      characters: charList,
      milestones,
    };
  },

  async claimCodexReward(userId, rewardKey) {
    const uid = Number(userId);
    const ms = CODEX_MILESTONES.find(m => m.key === String(rewardKey));
    if (!uid || !ms) return { success: false, message: "Mốc thưởng sưu tập không hợp lệ!" };

    const codex = await this.getCodex(uid);
    const target = codex.milestones.find(m => m.key === ms.key);
    if (!target?.unlocked) return { success: false, message: `Chưa đạt điều kiện ${ms.label}!` };
    if (target.claimed) return { success: false, message: "Bạn đã nhận thưởng mốc sưu tập này rồi!" };

    return withLabWallet(uid, async conn => {
      const [ins] = await conn.query(
        "INSERT IGNORE INTO user_codex_rewards (user_id, reward_key, reward_ecoin) VALUES (?, ?, ?)",
        [uid, ms.key, ms.reward_ecoin]
      );
      if (ins.affectedRows === 0) return { success: false, message: "Bạn đã nhận thưởng mốc này rồi!" };

      await conn.query("UPDATE users SET ecoin = COALESCE(ecoin, 0) + ? WHERE id = ?", [ms.reward_ecoin, uid]);
      const [[uRow]] = await conn.query("SELECT ecoin FROM users WHERE id = ? LIMIT 1", [uid]);
      return {
        success: true,
        reward_ecoin: ms.reward_ecoin,
        new_ecoin: Number(uRow?.ecoin || 0),
        message: `Đã nhận +${ms.reward_ecoin.toLocaleString("vi-VN")} Ecoin (${ms.label})!`,
      };
    });
  },

  async activateMatchBuffs(players) {
    const ids = [...new Set(players.map(p => Number(p.user_id)).filter(id => id > 0))].sort((a,b) => a-b);
    if (!ids.length) return;
    const keys = LAB_BUFF_CATALOG.map(buff => buff.key);
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        "SELECT user_id, buff_key FROM user_lab_buffs WHERE user_id IN (?) AND buff_key IN (?) AND charges > 0 FOR UPDATE",
        [ids, keys]);
      for (const row of rows) {
        await conn.query("UPDATE user_lab_buffs SET charges = charges - 1 WHERE user_id = ? AND buff_key = ?",
          [row.user_id, row.buff_key]);
      }
      await conn.commit();
      for (const player of players) {
        const active = rows.filter(r => Number(r.user_id) === Number(player.user_id)).map(r => r.buff_key);
        if (!active.length) continue;
        player.lab_buffs = active;
        if (active.includes("buff_start_cash")) player.cash += Math.floor(player.cash / 10);
        player.lab_rent = active.includes("buff_shield_rent");
        player.lab_quiz = active.includes("buff_quiz_5050");
      }
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async getLabBuffs(userId) {
    const uid = Number(userId);
    const [[uRow]] = await db.query("SELECT ecoin FROM users WHERE id = ? LIMIT 1", [uid]);
    const [[statRow]] = await db.query("SELECT iq_score FROM user_scholar_stats WHERE user_id = ? LIMIT 1", [uid]);
    const [buffRows] = await db.query("SELECT buff_key, charges FROM user_lab_buffs WHERE user_id = ?", [uid]);
    const chargeMap = new Map((buffRows || []).map(r => [r.buff_key, Number(r.charges || 0)]));

    return {
      success: true,
      ecoin: Number(uRow?.ecoin || 0),
      iq_score: Number(statRow?.iq_score || 100),
      tarot_luck_dust: chargeMap.get("tarot_luck") || 0,
      buffs: LAB_BUFF_CATALOG.map(b => ({
        ...b,
        charges: chargeMap.get(b.key) || 0,
      })),
    };
  },

  async craftLabBuff(userId, buffKey) {
    const uid = Number(userId);
    const item = LAB_BUFF_CATALOG.find(b => b.key === String(buffKey));
    if (!uid || !item) return { success: false, message: "Loại bùa không hợp lệ!" };

    return withLabWallet(uid, async (conn, curEcoin) => {
      const [[statRow]] = await conn.query("SELECT iq_score FROM user_scholar_stats WHERE user_id = ? LIMIT 1", [uid]);
      const curIq = Number(statRow?.iq_score || 100);

      if (curIq < item.min_iq) {
        return { success: false, message: `Cần tối thiểu ${item.min_iq} điểm Học Giả (IQ) để chế tạo ${item.name}!` };
      }
      if (curEcoin < item.cost_ecoin) {
        return { success: false, message: `Không đủ Ecoin (cần ${item.cost_ecoin.toLocaleString("vi-VN")} Ecoin)!` };
      }

      const [upd] = await conn.query(
        "UPDATE users SET ecoin = ecoin - ? WHERE id = ? AND ecoin >= ?",
        [item.cost_ecoin, uid, item.cost_ecoin]
      );
      if (upd.affectedRows === 0) return { success: false, message: "Không đủ Ecoin!" };

      await conn.query(
        `INSERT INTO user_lab_buffs (user_id, buff_key, charges) VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE charges = charges + 1`,
        [uid, item.key]
      );

      const [[afterU]] = await conn.query("SELECT ecoin FROM users WHERE id = ? LIMIT 1", [uid]);
      const [[afterB]] = await conn.query("SELECT charges FROM user_lab_buffs WHERE user_id = ? AND buff_key = ? LIMIT 1", [uid, item.key]);

      return {
        success: true,
        buff_key: item.key,
        charges: Number(afterB?.charges || 1),
        new_ecoin: Number(afterU?.ecoin || 0),
        message: `Chế tạo thành công ${item.name}! Sẵn sàng kích hoạt ở trận tiếp theo.`,
      };
    });
  },
};

export default labService;
