import express from "express";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import rankSeason from "../../services/rankSeason.service.js";
import adminRepo from "../../repositories/admin.repo.js";

const imageLimit = 2 * 1024 * 1024;
const palettes = new Set(["gold", "violet", "azure"]);

function decodeImage(value) {
  if (typeof value !== "string" || value.length > Math.ceil(imageLimit / 3) * 4 + 32) return null;
  const match = /^data:image\/(png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) return null;
  const [, type, data] = match;
  const buffer = Buffer.from(data, "base64");
  if (buffer.length < 24 || buffer.length > imageLimit) return null;
  const png = buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const webp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  return (type === "png" ? png : webp) ? { type, buffer } : null;
}

export function createAdminRankSeasonRouter() {
  const router = express.Router();
  router.get("/rank-seasons", async (_, res) => {
    res.json({ success: true, ...await rankSeason.adminConfig() });
  });
  router.put("/rank-seasons/settings", async (req, res) => {
    const { duration_days, first_guardian, second_guardian, third_guardian } = req.body || {};
    if (!await rankSeason.configure(duration_days, [first_guardian, second_guardian, third_guardian])) {
      return res.status(400).json({ success: false, message: "Chọn ba linh vật khác nhau và thời lượng từ 7 đến 120 ngày." });
    }
    await adminRepo.logAudit(req.adminUser.id, "rank_season_configure", "rank_season", null, req.body);
    res.json({ success: true });
  });
  router.post("/rank-seasons/guardians", async (req, res) => {
    const { name: rawName, palette, icon, background } = req.body || {};
    const name = typeof rawName === "string" ? rawName.trim() : "";
    const emoji = decodeImage(icon);
    const backdrop = decodeImage(background);
    if (!name || name.length > 80 || !palettes.has(palette) || !emoji || !backdrop) {
      return res.status(400).json({ success: false, message: "Nhập tên, màu và hai ảnh PNG/WebP tối đa 2 MB mỗi ảnh." });
    }
    const id = randomUUID();
    const directory = resolve("assets/custom/rank-seasons");
    const iconFile = `${id}-icon.${emoji.type}`;
    const backgroundFile = `${id}-bg.${backdrop.type}`;
    const iconPath = resolve(directory, iconFile);
    const backgroundPath = resolve(directory, backgroundFile);
    await mkdir(directory, { recursive: true });
    try {
      await writeFile(iconPath, emoji.buffer, { flag: "wx" });
      await writeFile(backgroundPath, backdrop.buffer, { flag: "wx" });
      await rankSeason.addGuardian({
        id, name, palette, icon_url: `/assets/custom/rank-seasons/${iconFile}`,
        background_url: `/assets/custom/rank-seasons/${backgroundFile}`,
      });
    } catch (error) {
      await Promise.allSettled([unlink(iconPath), unlink(backgroundPath)]);
      throw error;
    }
    await adminRepo.logAudit(req.adminUser.id, "rank_guardian_add", "rank_guardian", null, { id, name, palette });
    res.status(201).json({ success: true, id, icon_url: `/assets/custom/rank-seasons/${iconFile}` });
  });
  return router;
}
