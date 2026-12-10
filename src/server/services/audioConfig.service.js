import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import db from "../config/db.js";
import logger from "../utils/logger.js";
import { AUDIO_TRACKS } from "../../shared/audioCatalog.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "../../..");
const AUDIO_DIR = path.join(PROJECT_ROOT, "assets", "audio");
const CUSTOM_AUDIO_DIR = path.join(AUDIO_DIR, "custom");

const MAX_AUDIO_BYTES = 12 * 1024 * 1024; // 12MB

export { AUDIO_TRACKS };

const MIME_TO_EXT = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "m4a",
  "audio/webm": "webm",
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function decodeDataUrlAudio(dataUrl, fallbackName = "") {
  if (typeof dataUrl !== "string") return null;
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/i);
  if (!m) return null;
  const mime = m[1].toLowerCase().trim();
  let ext = MIME_TO_EXT[mime];
  if (!ext && fallbackName) {
    const fnExt = path.extname(fallbackName).replace(".", "").toLowerCase();
    if (["mp3", "wav", "ogg", "m4a", "webm"].includes(fnExt)) ext = fnExt;
  }
  if (!ext) return null;
  const buffer = Buffer.from(m[2], "base64");
  if (!buffer.length || buffer.length > MAX_AUDIO_BYTES) return null;
  return { buffer, ext, mime, size: buffer.length };
}

function safeUnlinkCustom(relUrl) {
  const s = String(relUrl || "");
  if (!s.startsWith("assets/audio/custom/") && !s.startsWith("assets/music/custom/")) return;
  const abs = path.join(PROJECT_ROOT, s);
  if (fs.existsSync(abs)) {
    try { fs.unlinkSync(abs); } catch {}
  }
}

let _audioCache = null;
let _audioCacheAt = 0;

const audioConfigService = {
  /**
   * Tạo bảng MySQL `audio_settings` và tự động seed đủ 19 âm thanh gốc của game.
   */
  async ensureAudioSchema() {
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS audio_settings (
          track_id VARCHAR(48) NOT NULL PRIMARY KEY,
          category VARCHAR(24) NOT NULL,
          label VARCHAR(120) NOT NULL,
          description VARCHAR(255) NULL,
          default_url VARCHAR(255) NOT NULL,
          custom_url VARCHAR(255) NULL DEFAULT NULL,
          custom_name VARCHAR(160) NULL DEFAULT NULL,
          volume DECIMAL(4,2) NOT NULL DEFAULT 1.00,
          enabled TINYINT(1) NOT NULL DEFAULT 1,
          version BIGINT NOT NULL DEFAULT 1,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_audio_cat (category)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      for (const t of AUDIO_TRACKS) {
        await db.query(
          `INSERT INTO audio_settings
            (track_id, category, label, description, default_url, volume, enabled, version)
           VALUES (?, ?, ?, ?, ?, ?, 1, 1)
           ON DUPLICATE KEY UPDATE
            default_url = VALUES(default_url)`,
          [t.id, t.category, t.label, t.desc, t.default_url, t.default_volume]
        );
      }

      logger.ok("AUDIO", `Verified table: audio_settings (${AUDIO_TRACKS.length} tracks)`);
    } catch (err) {
      logger.err("AUDIO", "ensureAudioSchema failed", err);
    }
  },

  invalidateCache() {
    _audioCache = null;
    _audioCacheAt = 0;
  },

  /**
   * Lấy toàn bộ danh sách âm thanh từ MySQL `audio_settings` (cache 5s cho client game).
   */
  async listTracks({ bypassCache = false } = {}) {
    const now = Date.now();
    if (!bypassCache && _audioCache && now - _audioCacheAt < 5000) {
      return _audioCache;
    }

    let dbMap = {};
    try {
      const [rows] = await db.query("SELECT * FROM audio_settings");
      for (const r of rows || []) dbMap[r.track_id] = r;
    } catch {
      // Fallback sang danh sách mặc định nếu bảng chưa tạo
    }

    const tracks = AUDIO_TRACKS.map((t) => {
      const r = dbMap[t.id] || {};
      const activeUrl = r.custom_url || t.default_url;
      const absPath = path.join(PROJECT_ROOT, activeUrl);
      let fileSize = 0;
      try {
        if (fs.existsSync(absPath)) fileSize = fs.statSync(absPath).size;
      } catch {}
      const volume = r.volume !== undefined && r.volume !== null
        ? Math.max(0, Math.min(1, Number(r.volume)))
        : t.default_volume;
      const enabled = r.enabled !== undefined && r.enabled !== null ? Boolean(Number(r.enabled)) : true;
      return {
        ...t,
        active_url: activeUrl,
        is_custom: Boolean(r.custom_url),
        custom_name: r.custom_name || null,
        volume,
        enabled,
        file_size: fileSize,
        version: Number(r.version || 1),
        updated_at: r.updated_at || null,
      };
    });

    const result = { success: true, tracks };
    _audioCache = result;
    _audioCacheAt = now;
    return result;
  },

  /**
   * Cập nhật file âm thanh mới hoặc âm lượng / bật-tắt vào bảng `audio_settings`.
   */
  async updateTrack(trackId, { data_url, file_name, volume, enabled } = {}) {
    const def = AUDIO_TRACKS.find((t) => t.id === String(trackId));
    if (!def) return { success: false, message: "Không tìm thấy mã âm thanh!" };

    const [rows] = await db.query("SELECT * FROM audio_settings WHERE track_id = ? LIMIT 1", [def.id]);
    const cur = rows[0] || {};

    let customUrl = cur.custom_url || null;
    let customName = cur.custom_name || null;

    if (data_url) {
      const dec = decodeDataUrlAudio(data_url, file_name);
      if (!dec) {
        return { success: false, message: "File âm thanh không hợp lệ (chỉ hỗ trợ MP3, WAV, OGG, M4A ≤ 12MB)!" };
      }
      ensureDir(CUSTOM_AUDIO_DIR);
      safeUnlinkCustom(customUrl);
      const outName = `${def.id}_${Date.now()}.${dec.ext}`;
      fs.writeFileSync(path.join(CUSTOM_AUDIO_DIR, outName), dec.buffer);
      customUrl = `assets/audio/custom/${outName}`;
      customName = String(file_name || outName).slice(0, 150);
    }

    const nextVol = volume !== undefined && volume !== null && !Number.isNaN(Number(volume))
      ? Math.max(0, Math.min(1, Number(volume)))
      : (cur.volume !== undefined && cur.volume !== null ? Number(cur.volume) : def.default_volume);
    const nextEnabled = enabled !== undefined ? (enabled ? 1 : 0) : (cur.enabled !== undefined ? Number(cur.enabled) : 1);
    const nextVersion = Date.now();

    await db.query(
      `INSERT INTO audio_settings
         (track_id, category, label, description, default_url, custom_url, custom_name, volume, enabled, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         custom_url = VALUES(custom_url),
         custom_name = VALUES(custom_name),
         volume = VALUES(volume),
         enabled = VALUES(enabled),
         version = VALUES(version)`,
      [def.id, def.category, def.label, def.desc, def.default_url, customUrl, customName, nextVol, nextEnabled, nextVersion]
    );

    this.invalidateCache();
    const list = await this.listTracks({ bypassCache: true });
    return {
      success: true,
      message: data_url
        ? `Đã thay file âm thanh "${def.label}" và lưu vào Database!`
        : `Đã cập nhật cấu hình "${def.label}"!`,
      track: list.tracks.find((t) => t.id === def.id),
    };
  },

  /**
   * Khôi phục 1 track về file mặc định gốc trong MySQL `audio_settings`.
   */
  async resetTrack(trackId) {
    const def = AUDIO_TRACKS.find((t) => t.id === String(trackId));
    if (!def) return { success: false, message: "Không tìm thấy mã âm thanh!" };

    const [rows] = await db.query("SELECT custom_url FROM audio_settings WHERE track_id = ? LIMIT 1", [def.id]);
    if (rows[0]?.custom_url) {
      safeUnlinkCustom(rows[0].custom_url);
    }

    await db.query(
      `UPDATE audio_settings
       SET custom_url = NULL, custom_name = NULL, volume = ?, enabled = 1, version = ?
       WHERE track_id = ?`,
      [def.default_volume, Date.now(), def.id]
    );

    this.invalidateCache();
    const list = await this.listTracks({ bypassCache: true });
    return {
      success: true,
      message: `Đã khôi phục "${def.label}" về âm thanh mặc định!`,
      track: list.tracks.find((t) => t.id === def.id),
    };
  },
};

export default audioConfigService;
