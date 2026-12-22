import fs from "node:fs";
import path from "node:path";
import db from "../config/db.js";
import adminRepo from "../repositories/admin.repo.js";
import { ensureCharacterVfx, ensureShopCharacterFlag } from "../repositories/contentSchema.js";
import { ABILITY_VISUALS, ACTIVE_TEMPLATES, PASSIVE_TEMPLATES } from "../../shared/contentTemplates.js";
import { normalizeAbilityVfx } from "../../shared/abilityVfx.js";
import { PROJECT_ROOT } from "./assets/assetUploadHelpers.js";

const fail = message => ({ success: false, message });
const cleanText = (value, length) => String(value ?? "").trim().slice(0, length);

function intBetween(value, min, max, label) {
  const number = value === "" || value == null ? NaN : Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new RangeError(`${label} phải là số nguyên từ ${min} đến ${max}.`);
  }
  return number;
}

function templateValue(template, raw, fallback) {
  const spec = template.parameter;
  if (!spec) return fallback;
  return intBetween(raw ?? spec.initial, spec.min, spec.max, spec.label);
}

function validateSkills(body, current = {}) {
  const result = {};
  for (const [slot, templates] of [["passive", PASSIVE_TEMPLATES], ["active", ACTIVE_TEMPLATES]]) {
    const type = body[`${slot}_type`] ?? (current[`${slot}_type`] || "none");
    if (!Object.hasOwn(templates, type)) throw new RangeError("Hãy chọn kỹ năng từ danh sách.");
    const template = templates[type];
    const sameType = current[`${slot}_type`] === type;
    result[`${slot}_type`] = type === "none" ? "" : type;
    result[`${slot}_name`] = type === "none" ? "" : cleanText(body[`${slot}_name`] ?? current[`${slot}_name`], 100) || template.label;
    result[`${slot}_desc`] = type === "none" ? "" : cleanText(body[`${slot}_desc`] ?? current[`${slot}_desc`], 1000) || template.detail;
    const priorValue = sameType ? current[`${slot}_value`] : undefined;
    result[`${slot}_value`] = templateValue(template, body[`${slot}_value`] ?? priorValue, priorValue ?? 0);
    if (slot === "active") result.target_mode = template.mode;
  }
  result.energy_cost = intBetween(body.energy_cost ?? current.energy_cost ?? 100, 1, 200, "Nộ yêu cầu");
  const fxType = body.fx_type ?? current.fx_type ?? "auto";
  if (!Object.hasOwn(ABILITY_VISUALS, fxType) && !["fire_ball", "water_ball"].includes(fxType)) {
    throw new RangeError("VFX không hợp lệ.");
  }
  result.fx_type = fxType;
  result.fx_config = body.fx_config === undefined ? normalizeAbilityVfx(current.fx_config)
    : normalizeAbilityVfx(body.fx_config, { strict: true });
  return result;
}

function verifySkinAssets(name, number) {
  const folder = `${name}_${number}`;
  const atlas = path.join(PROJECT_ROOT, "assets", "atlases", "characters", folder);
  const idle = path.join(PROJECT_ROOT, "assets", "characters", name, folder, "PNG", "PNG Sequences", "Idle");
  let frames;
  try {
    frames = JSON.parse(fs.readFileSync(`${atlas}.json`, "utf-8")).frames;
  } catch {
    throw new RangeError(`Thiếu atlas JSON hợp lệ cho ${folder}.`);
  }
  const frameNames = new Set(Array.isArray(frames) ? frames.map(frame => frame.filename) : Object.keys(frames ?? {}));
  if (!fs.existsSync(`${atlas}.webp`)) throw new RangeError(`Thiếu ảnh atlas WebP cho ${folder}.`);
  for (const [prefix, count, padded] of [["idle", 18, true], ["run_throw", 12, false], ["hurt", 12, true]]) {
    for (let frame = 0; frame < count; frame += 1) {
      const suffix = padded ? String(frame).padStart(3, "0") : String(frame);
      if (!frameNames.has(`${prefix}_${suffix}`)) {
        throw new RangeError(`Atlas ${folder} thiếu frame ${prefix}_${suffix}.`);
      }
      if (prefix === "idle" && !fs.existsSync(path.join(idle, `0_${name}_Idle_${suffix}.png`))) {
        throw new RangeError(`Thiếu ảnh xem trước Idle ${suffix} cho ${folder}.`);
      }
    }
  }
  return folder;
}

export const adminContent = {
  async createCharacter(adminId, body = {}) {
    const name = cleanText(body.name, 150);
    if (!/^[A-Za-z][A-Za-z0-9_]{1,47}$/.test(name)) return fail("Mã nhân vật dùng 2–48 chữ cái Latin, chữ số hoặc dấu gạch dưới.");
    let price, skill, skins;
    try {
      price = intBetween(body.price, 0, 1_000_000_000, "Giá Ecoin");
      skill = validateSkills(body);
      const count = intBetween(body.skin_count ?? 1, 1, 3, "Số trang phục");
      skins = Array.from({ length: count }, (_, i) => ({
        number: i + 1,
        image: verifySkinAssets(name, i + 1),
        price: i === 0 ? 0 : intBetween(body[`skin_price_${i + 1}`], 0, 1_000_000_000, "Giá trang phục"),
      }));
    } catch (error) { return fail(error.message); }
    await ensureShopCharacterFlag();
    await ensureCharacterVfx();
    const connection = await db.getConnection();
    const lockName = "cotyphu:admin-character-catalog";
    let locked = false;
    let id;
    try {
      const [[lock]] = await connection.query("SELECT GET_LOCK(?, 5) AS acquired", [lockName]);
      locked = Number(lock.acquired) === 1;
      if (!locked) return fail("Danh mục đang được cập nhật. Hãy thử lại.");
      await connection.beginTransaction();
      const [[existing]] = await connection.query("SELECT id FROM characters WHERE name = ?", [name]);
      if (existing) {
        await connection.rollback();
        return fail("Mã nhân vật này đã được dùng.");
      }
      const [inserted] = await connection.query(
        "INSERT INTO characters (name, description, price, shop_only) VALUES (?, ?, ?, 1)",
        [name, cleanText(body.description, 1000), price],
      );
      id = inserted.insertId;
      for (const skin of skins) {
        await connection.query(
          "INSERT INTO character_skins (character_id, skin_number, image, price, currency, is_default) VALUES (?, ?, ?, ?, 'ecoin', ?)",
          [id, skin.number, skin.image, skin.price, Number(skin.number === 1)],
        );
      }
      await adminRepo.upsertCharacterSkill(id, skill, connection);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      try {
        if (locked) await connection.query("SELECT RELEASE_LOCK(?)", [lockName]);
      } finally {
        connection.release();
      }
    }
    await adminRepo.logAudit(adminId, "CREATE_CHARACTER", "character", id, { name, price });
    return { success: true, id, message: "Đã đưa nhân vật và trang phục vào Cửa hàng." };
  },

  async updateCharacterAndSkill(adminId, id, body = {}) {
    await ensureCharacterVfx();
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [[current]] = await connection.query(
        "SELECT c.name, c.price, cs.* FROM characters c LEFT JOIN character_skills cs ON cs.character_id = c.id WHERE c.id = ? FOR UPDATE",
        [Number(id)],
      );
      if (!current) return fail("Không tìm thấy nhân vật.");
      if (body.name !== undefined && body.name !== current.name) return fail("Mã nhân vật phải khớp với bộ sprite đã đăng ký.");
      const price = intBetween(body.price ?? current.price, 0, 1_000_000_000, "Giá Ecoin");
      if (Object.keys(body).some(key => key.startsWith("active_") || key.startsWith("passive_") || ["target_mode", "energy_cost", "fx_type", "fx_config"].includes(key))) {
        await adminRepo.upsertCharacterSkill(id, validateSkills(body, current), connection);
      }
      await adminRepo.updateCharacter(id, { price }, connection);
      await connection.commit();
    } catch (error) {
      if (error instanceof RangeError) return fail(error.message);
      throw error;
    } finally {
      try { await connection.rollback(); }
      finally { connection.release(); }
    }
    await adminRepo.logAudit(adminId, "UPDATE_CHARACTER", "character", id, { price: body.price, energy_cost: body.energy_cost });
    return { success: true, message: "Đã lưu giá và cấu hình kỹ năng nhân vật." };
  },
};
