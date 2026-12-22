// =============================================================================
// src/server/routes/shop.routes.js — Shop, Bag, Characters, Skins, Backgrounds & Avatars
// =============================================================================
import express from "express";
import db from "../config/db.js";
import logger from "../utils/logger.js";
import characterService from "../services/character.service.js";
import characterRepo from "../repositories/character.repo.js";
import systemConsoleService from "../services/systemConsole.service.js";
import { applyShopVipDiscount, getVipTierByTopup } from "../../shared/vipTiers.js";
import { WING_CATALOG } from "../../shared/wingCatalog.js";


// ══════════════════════════════════════════════════════════════════
//  AVATAR SHOP & PROFILE SYSTEM (35 AVATARS — assets/gameplay/avatars/PNG/avatar_01..35.png)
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
    image_path: `assets/gameplay/avatars/PNG/avatar_${padId}.png`,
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


export { ensureAvatarTables };

let _wingTablesReady = false;
async function ensureWingTables() {
  if (_wingTablesReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS user_wings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      wing_id INT NOT NULL,
      acquired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_user_wing (user_id, wing_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  const [cols] = await db.query("SHOW COLUMNS FROM users LIKE 'active_wing_id'");
  if (!cols.length) await db.query("ALTER TABLE users ADD COLUMN active_wing_id INT NOT NULL DEFAULT 0");
  _wingTablesReady = true;
}

export function createShopRouter() {
  const router = express.Router();

router.post("/users/:userId/characters/active", async (req, res) => {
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

router.get("/users/:userId/characters", async (req, res) => {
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

router.get("/users/:userId/characters/:characterId/skins", async (req, res) => {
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

router.post("/users/:userId/characters/:characterId/skin", async (req, res) => {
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
router.get("/users/:userId/characters/bag", async (req, res) => {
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
router.get("/shop/characters", async (req, res) => {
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
router.get("/shop/skins", async (req, res) => {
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
router.get("/users/:userId/stats", async (req, res) => {
  try {
    const uid = Number(req.params.userId);

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) as total FROM game_results
       WHERE JSON_CONTAINS(all_player_ids, ?)`,
      [String(uid)]
    );
    const [[{ wins }]] = await db.query(
      `SELECT COUNT(*) as wins FROM game_results WHERE winner_id = ? OR JSON_CONTAINS(winner_team_ids, ?)`,
      [uid, String(uid)]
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
router.get("/users/:userId/history", async (req, res) => {
  try {
    const uid   = Number(req.params.userId);
    const limit = Math.min(Number(req.query.limit) || 20, 50);

    console.log(`📋 History request: uid=${uid}, limit=${limit}`);

    // Đếm tổng số record trong bảng để debug
    const [[countRow]] = await db.query("SELECT COUNT(*) as cnt FROM game_results");
    console.log(`📊 Total game_results rows: ${countRow.cnt}`);

    // Lấy tất cả rồi lọc trong JS — tránh mọi vấn đề SQL
    const [allRows] = await db.query(
      `SELECT id, room_id, match_mode, bet_ecoin, winner_id, winner_team_ids, winner_name, win_amount,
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
    const winners = row => {
      const ids = typeof row.winner_team_ids === "string" ? JSON.parse(row.winner_team_ids) : row.winner_team_ids;
      return Array.isArray(ids) ? ids.map(Number) : [Number(row.winner_id)];
    };
    const wins = allRows.filter(r => winners(r).includes(uid)).length;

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
          const isWinner = winners(r).includes(pid);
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
          winner_team_ids: r.winner_team_ids ? winners(r) : null,
          winner_name: r.winner_name,
          win_amount:  Math.floor(Number(r.win_amount) / Math.max(1, winners(r).length)),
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
router.get("/users/:userId/ecoin", async (req, res) => {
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
router.post("/shop/buy-character", async (req, res) => {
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
router.post("/shop/buy-skin", async (req, res) => {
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
router.post("/shop/add-ecoin", async (req, res) => {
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
router.get("/shop/backgrounds", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM backgrounds ORDER BY id ASC");
    const formattedRows = rows.map(r => {
      if (r.image_path) {
        const parts = r.image_path.replace(/\\/g, "/").split("/");
        r.image_path = "assets/ui/backgrounds/" + parts[parts.length - 1];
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
router.post("/shop/buy-background", async (req, res) => {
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
router.get("/users/:userId/backgrounds/bag", async (req, res) => {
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
        r.image_path = "assets/ui/backgrounds/" + parts[parts.length - 1];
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
router.post("/users/:userId/backgrounds/active", async (req, res) => {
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

// GET /shop/avatars — Danh sách 50 avatar trong cửa hàng
router.get("/shop/avatars", (req, res) => {
  res.json({ success: true, avatars: AVATAR_CATALOG });
});

// GET /users/:userId/avatars — Avatar đang dùng + danh sách đã sở hữu
router.get("/users/:userId/avatars", async (req, res) => {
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
router.post("/shop/buy-avatar", async (req, res) => {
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
router.post("/users/:userId/avatars/active", async (req, res) => {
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

// ── Cosmetic wings ───────────────────────────────────────────────
router.get("/shop/wings", (_req, res) => {
  res.json({ success: true, wings: WING_CATALOG });
});

router.get("/users/:userId/wings", async (req, res) => {
  try {
    await ensureWingTables();
    const userId = Number(req.params.userId);
    if (!userId) return res.status(400).json({ success: false, message: "Người chơi không hợp lệ" });
    const [[user]] = await db.query("SELECT active_wing_id FROM users WHERE id = ?", [userId]);
    const [rows] = await db.query("SELECT wing_id FROM user_wings WHERE user_id = ?", [userId]);
    const owned = rows.map(row => Number(row.wing_id));
    const active = owned.includes(Number(user?.active_wing_id)) ? Number(user.active_wing_id) : 0;
    res.json({ success: true, owned_ids: owned, active_wing_id: active, wings: WING_CATALOG });
  } catch (err) {
    console.error("GET user wings error:", err);
    res.status(500).json({ success: false, message: "Lỗi tải cánh" });
  }
});

router.post("/shop/buy-wing", async (req, res) => {
  let connection;
  try {
    await ensureWingTables();
    const userId = Number(req.body?.user_id);
    const wingId = Number(req.body?.wing_id);
    const item = WING_CATALOG.find(wing => wing.id === wingId);
    if (!userId || !item) return res.json({ success: false, message: "Cánh không hợp lệ" });
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [[user]] = await connection.query("SELECT ecoin, name, vip_tier, COALESCE(total_topup_vnd, 0) AS total_topup_vnd FROM users WHERE id = ? FOR UPDATE", [userId]);
    if (!user) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });
    }
    const [owned] = await connection.query("SELECT 1 FROM user_wings WHERE user_id = ? AND wing_id = ?", [userId, wingId]);
    if (owned.length) {
      await connection.rollback();
      return res.json({ success: false, message: "Bạn đã sở hữu cánh này rồi!" });
    }
    const vipTier = user.vip_tier || getVipTierByTopup(user.total_topup_vnd) || null;
    const price = applyShopVipDiscount(item.price_ecoin, vipTier).final_price;
    if (Number(user.ecoin || 0) < price) {
      await connection.rollback();
      return res.json({ success: false, message: `Không đủ Ecoin! Cần ${price.toLocaleString("vi-VN")}` });
    }
    if (price > 0) await connection.query("UPDATE users SET ecoin = ecoin - ? WHERE id = ?", [price, userId]);
    await connection.query("INSERT INTO user_wings (user_id, wing_id) VALUES (?, ?)", [userId, wingId]);
    const [[freshUser]] = await connection.query("SELECT ecoin FROM users WHERE id = ?", [userId]);
    await connection.commit();
    systemConsoleService.log({
      category: "SHOP", level: "SUCCESS", action: "BUY_WING",
      actor: user.name || `UID:${userId}`, actorId: userId,
      detail: `Mua ${item.name} (-${price.toLocaleString("vi-VN")} Ecoin)`,
      meta: { wing_id: wingId, price, vip_tier: vipTier },
    });
    res.json({ success: true, message: `Mua ${item.name} thành công!`, ecoin: Number(freshUser?.ecoin || 0), wing_id: wingId });
  } catch (err) {
    try { await connection?.rollback(); } catch (_) {}
    console.error("POST buy wing error:", err);
    res.status(500).json({ success: false, message: "Lỗi server khi mua cánh" });
  } finally {
    connection?.release();
  }
});

router.post("/users/:userId/wings/active", async (req, res) => {
  try {
    await ensureWingTables();
    const userId = Number(req.params.userId);
    const wingId = Number(req.body?.wing_id);
    if (!userId || !Number.isInteger(wingId) || wingId < 0 || wingId > WING_CATALOG.length) {
      return res.status(400).json({ success: false, message: "Cánh không hợp lệ" });
    }
    if (wingId > 0) {
      const [owned] = await db.query("SELECT 1 FROM user_wings WHERE user_id = ? AND wing_id = ?", [userId, wingId]);
      if (!owned.length) return res.json({ success: false, message: "Bạn chưa sở hữu cánh này" });
    }
    await db.query("UPDATE users SET active_wing_id = ? WHERE id = ?", [wingId, userId]);
    res.json({ success: true, active_wing_id: wingId, message: wingId ? "Đã trang bị đôi cánh!" : "Đã tháo cánh" });
  } catch (err) {
    console.error("POST active wing error:", err);
    res.status(500).json({ success: false, message: "Lỗi trang bị cánh" });
  }
});


  return router;
}
