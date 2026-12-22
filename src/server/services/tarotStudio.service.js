import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import db from "../config/db.js";
import adminRepo from "../repositories/admin.repo.js";
import { ensureStrategyTarots } from "../repositories/tarot.repo.js";
import { parseJsonCol, tarotCooldownFor } from "../game/tarotHelpers.js";
import { ABILITY_VISUALS, TAROT_TEMPLATES } from "../../shared/contentTemplates.js";
import { normalizeAbilityVfx } from "../../shared/abilityVfx.js";
import { PROJECT_ROOT, decodeDataUrlImage } from "./assets/assetUploadHelpers.js";

const text = (value, max) => String(value ?? "").trim().slice(0, max);
const fail = message => ({ success: false, message });
const asObject = value => value == null ? null : parseJsonCol(value);

function cardConfig(card) {
  return {
    name: card.name, description: card.description, effect_type: card.effect_type,
    effect_value: card.effect_value, fx_type: card.fx_type, fx_config: normalizeAbilityVfx(card.fx_config),
    cooldown_lv1: tarotCooldownFor(card, 1), cooldown_lv2: tarotCooldownFor(card, 2),
    art_lv1: card.art_lv1 || null, art_lv2: card.art_lv2 || null,
  };
}

function validate(body, current = {}) {
  const name = text(body.name ?? current.name, 100);
  const effectType = body.effect_type ?? current.effect_type;
  const visual = body.fx_type ?? current.fx_type ?? "auto";
  if (!name) throw new RangeError("Hãy nhập tên thẻ.");
  if (!Object.hasOwn(TAROT_TEMPLATES, effectType)) throw new RangeError("Hãy chọn một tác động có sẵn.");
  if (!Object.hasOwn(ABILITY_VISUALS, visual)) throw new RangeError("VFX không hợp lệ.");
  const template = TAROT_TEMPLATES[effectType];
  const integer = (raw, min, max, label) => {
    const n = raw === "" || raw == null ? NaN : Number(raw);
    if (!Number.isInteger(n) || n < min || n > max) throw new RangeError(`${label} phải từ ${min} đến ${max}.`);
    return n;
  };
  const cd1 = integer(body.cooldown_lv1 ?? body.cooldown_seconds ?? current.cooldown_lv1 ?? 5, 0, 30, "Hồi chiêu LV1");
  const cd2 = integer(body.cooldown_lv2 ?? current.cooldown_lv2 ?? Math.max(0, cd1 - 2), 0, cd1, "Hồi chiêu LV2");
  const spec = template.parameter;
  const prior = current.effect_type === effectType ? current.effect_value : undefined;
  return {
    name, effect_type: effectType, fx_type: visual, cooldown_lv1: cd1, cooldown_lv2: cd2,
    fx_config: body.fx_config === undefined ? normalizeAbilityVfx(current.fx_config) : normalizeAbilityVfx(body.fx_config, { strict: true }),
    description: text(body.description ?? current.description, 1000) || template.detail,
    effect_value: spec ? integer(body.effect_value ?? prior ?? spec.initial, spec.min, spec.max, spec.label) : prior ?? 1,
    art_lv1: current.art_lv1 || null, art_lv2: current.art_lv2 || null,
  };
}

async function prepareArt(value) {
  if (!value) return null;
  const input = decodeDataUrlImage(value);
  if (!input || input.ext !== "png") throw new RangeError("Chọn ảnh PNG tối đa 6 MB cho mỗi cấp.");
  try {
    const image = sharp(input.buffer, { limitInputPixels: 4_000_000 });
    const { format, width, height, pages } = await image.metadata();
    if (format !== "png" || pages > 1 || width < 100 || height < 150
      || Math.abs(width / height - 2 / 3) > 0.05) throw new Error("Invalid card art");
    return await Promise.all([306, 136].map(width =>
      image.clone().resize({ width, height: Math.round(width * 1.5), fit: "contain", background: "#00000000" }).png().toBuffer()));
  } catch {
    throw new RangeError("Ảnh cần là PNG tĩnh tỷ lệ gần 2:3, ít nhất 100 × 150 px và tối đa 4 triệu điểm ảnh.");
  }
}

async function writeArt(images) {
  const key = randomUUID();
  const folder = path.join(PROJECT_ROOT, "assets", "custom", "tarots", key);
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, "full.png"), images[0], { flag: "wx" });
  await fs.writeFile(path.join(folder, "small.png"), images[1], { flag: "wx" });
  return key;
}

async function change(adminId, action, rawId, body = {}) {
  await ensureStrategyTarots();
  const existingId = rawId == null ? null : Number(rawId);
  if (rawId != null && (!Number.isSafeInteger(existingId) || existingId < 1)) return fail("ID thẻ không hợp lệ.");
  let images = [];
  try {
    if (action === "save") images = await Promise.all([prepareArt(body.image_lv1), prepareArt(body.image_lv2)]);
  } catch (error) {
    if (error instanceof RangeError) return fail(error.message);
    throw error;
  }

  let id = existingId;
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [[row]] = id ? await connection.query("SELECT * FROM tarots WHERE id = ? FOR UPDATE", [id]) : [[]];
    if (id && !row) throw new RangeError("Không tìm thấy thẻ Tarot.");
    if (row && Number(body.editor_revision) !== Number(row.editor_revision)) {
      throw new RangeError("Thẻ đã thay đổi. Hãy đóng cửa sổ và mở lại bản mới nhất.");
    }
    const draft = asObject(row?.editor_draft);
    const live = row?.is_published ? cardConfig(row) : null;
    if (action === "save") {
      const next = validate(body, draft || live || {});
      if (!live && ![0, 1].every(i => images[i] || next[`art_lv${i + 1}`])) {
        throw new RangeError("Thẻ mới cần ảnh riêng cho cả LV1 và LV2.");
      }
      for (const [i, artwork] of images.entries()) {
        if (artwork) next[`art_lv${i + 1}`] = await writeArt(artwork);
      }
      if (!row) {
        const [inserted] = await connection.query(
          `INSERT INTO tarots (name, description, effect_type, effect_value, cooldown_seconds, icon, fx_type,
                               is_published, editor_draft, editor_revision)
           VALUES (?, ?, ?, ?, ?, '', ?, 0, ?, 1)`,
          [next.name, next.description, next.effect_type, next.effect_value, next.cooldown_lv1, next.fx_type, JSON.stringify(next)],
        );
        id = inserted.insertId;
      } else {
        await connection.query("UPDATE tarots SET editor_draft = ?, editor_revision = editor_revision + 1 WHERE id = ?", [JSON.stringify(next), id]);
      }
    } else if (action === "discard") {
      if (!draft) throw new RangeError("Thẻ này chưa có bản nháp.");
      if (live) await connection.query("UPDATE tarots SET editor_draft = NULL, editor_revision = editor_revision + 1 WHERE id = ?", [id]);
      else await connection.query("DELETE FROM tarots WHERE id = ?", [id]);
    } else {
      const next = action === "publish" ? draft : asObject(row.editor_previous);
      if (!next) throw new RangeError(action === "publish" ? "Hãy lưu bản nháp trước khi phát hành." : "Thẻ chưa có bản phát hành trước.");
      if (action === "rollback" && draft) throw new RangeError("Hãy xử lý bản nháp hiện tại trước khi khôi phục.");
      const icon = next.art_lv1 ? `assets/custom/tarots/${next.art_lv1}/full.png` : `assets/gameplay/tarot/lv1/card_${id}.png`;
      await connection.query(
        `UPDATE tarots SET name = ?, description = ?, effect_type = ?, effect_value = ?, fx_type = ?, fx_config = ?,
           cooldown_seconds = ?, cooldown_lv1 = ?, cooldown_lv2 = ?, art_lv1 = ?, art_lv2 = ?, icon = ?,
           is_published = 1, editor_draft = NULL, editor_previous = ?, editor_revision = editor_revision + 1
         WHERE id = ?`,
        [next.name, next.description, next.effect_type, next.effect_value, next.fx_type,
          next.fx_config ? JSON.stringify(next.fx_config) : null, next.cooldown_lv1,
          next.cooldown_lv1, next.cooldown_lv2, next.art_lv1, next.art_lv2, icon, live ? JSON.stringify(live) : null, id],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error instanceof RangeError) return fail(error.message);
    throw error;
  } finally {
    connection.release();
  }
  await adminRepo.logAudit(adminId, `${action.toUpperCase()}_TAROT`, "tarot", id);
  const message = {
    save: "Đã lưu bản nháp Tarot.", publish: "Đã phát hành cho ván mới.",
    rollback: "Đã khôi phục bản phát hành trước.", discard: "Đã bỏ bản nháp.",
  }[action];
  return { success: true, id, message };
}

export const tarotStudio = {
  async list() {
    await ensureStrategyTarots();
    const [rows] = await db.query("SELECT * FROM tarots ORDER BY id ASC");
    return { success: true, studio_version: 1, ability_vfx_version: 1, tarots: rows.map(row => ({
      id: row.id, ...cardConfig(row), icon: row.icon,
      is_published: Boolean(row.is_published), editor_revision: row.editor_revision,
      draft: asObject(row.editor_draft), has_previous: Boolean(row.editor_previous),
    })) };
  },
  create: (adminId, body) => change(adminId, "save", null, body),
  update: (adminId, id, body) => change(adminId, "save", id, body),
  publish: (adminId, id, body) => change(adminId, "publish", id, body),
  rollback: (adminId, id, body) => change(adminId, "rollback", id, body),
  discard: (adminId, id, body) => change(adminId, "discard", id, body),
  async saveLegacyArt(adminId, id, body) {
    await ensureStrategyTarots();
    const [[row]] = await db.query("SELECT editor_revision FROM tarots WHERE id = ?", [Number(id)]);
    if (!row) return fail("Không tìm thấy thẻ Tarot.");
    return this.update(adminId, id, {
      editor_revision: row.editor_revision,
      name: body.name, description: body.description,
      [Number(body.level) >= 2 ? "image_lv2" : "image_lv1"]: body.image_data_url,
    });
  },
  async getDraft(id, revision) {
    await ensureStrategyTarots();
    const [[row]] = await db.query("SELECT editor_draft FROM tarots WHERE id = ? AND editor_revision = ?", [id, revision]);
    const draft = asObject(row?.editor_draft);
    return draft && { id, ...draft };
  },
};
