import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import db from "../../config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const PROJECT_ROOT = path.resolve(__dirname, "../../../..");
export const CUSTOM_NPC_DIR = path.join(PROJECT_ROOT, "assets", "custom", "npcs");
export const CUSTOM_MAP_DIR = path.join(PROJECT_ROOT, "assets", "custom", "maps");
export const CUSTOM_LOBBY_DIR = path.join(PROJECT_ROOT, "assets", "custom", "lobby");
export const CUSTOM_SCENE_DIR = path.join(PROJECT_ROOT, "assets", "custom", "scenes");
export const BACKUP_DIR = path.join(PROJECT_ROOT, "assets", "custom", "_studio_backups");
export const CONFIG_PATH = path.join(CUSTOM_NPC_DIR, "npc_config.json");
export const MAP_CONFIG_PATH = path.join(CUSTOM_MAP_DIR, "map_config.json");
export const LOBBY_CONFIG_PATH = path.join(CUSTOM_LOBBY_DIR, "lobby_config.json");
export const SCENE_CONFIG_PATH = path.join(CUSTOM_SCENE_DIR, "scene_config.json");

export const SCENE_DEFAULTS = {
  rating: {
    label: "Bảng Vàng Xếp Hạng",
    default_name: "BXH Mặc Định",
    default_image: "/assets/scenes/bg_rating_default.png",
    default_spots: [
      { id: 1, x: 0.5000, y: 0.6053, label: "Hạng 1 (Quán Quân)" },
      { id: 2, x: 0.2411, y: 0.6478, label: "Hạng 2 (Trái)" },
      { id: 3, x: 0.7589, y: 0.6635, label: "Hạng 3 (Phải)" },
    ],
  },
  lab: {
    label: "Phòng Nghiên Cứu",
    default_name: "Nghiên Cứu Mặc Định",
    default_image: "/assets/scenes/bg_lab_default.png",
    default_spots: [
      { id: 1, x: 0.1430, y: 0.5970, label: "Spot 1", flipX: false },
      { id: 2, x: 0.2000, y: 0.4390, label: "Spot 2", flipX: false },
      { id: 3, x: 0.4880, y: 0.4530, label: "Spot 3 (Phù Thủy)", flipX: false },
      { id: 4, x: 0.6570, y: 0.4030, label: "Spot 4", flipX: true },
      { id: 5, x: 0.8480, y: 0.5160, label: "Spot 5", flipX: true },
      { id: 6, x: 0.7130, y: 0.6060, label: "Spot 6", flipX: true },
    ],
  },
};

export const DEFAULT_BOARD_PATH = [
  { index:0,  x:0.24,  y:0.59,  hw:0.022, hh:0.018, name:"START",   type:"skill" },
  { index:1,  x:0.304, y:0.62,  hw:0.027, hh:0.0266,name:"Cell 1",  type:"land"  },
  { index:2,  x:0.355, y:0.63,  hw:0.0199,hh:0.0149,name:"Cell 2",  type:"land"  },
  { index:3,  x:0.402, y:0.61,  hw:0.0115,hh:0.007, name:"Cell 3",  type:"land"  },
  { index:4,  x:0.447, y:0.597, hw:0.023, hh:0.0196,name:"Cell 4",  type:"land"  },
  { index:5,  x:0.487, y:0.626, hw:0.0248,hh:0.0266,name:"Cell 5",  type:"land"  },
  { index:6,  x:0.52,  y:0.662, hw:0.0256,hh:0.0297,name:"Cell 6",  type:"land"  },
  { index:7,  x:0.566, y:0.69,  hw:0.0256,hh:0.0235,name:"Cell 7",  type:"land"  },
  { index:8,  x:0.621, y:0.695, hw:0.0212,hh:0.0133,name:"Cell 8",  type:"land"  },
  { index:9,  x:0.68,  y:0.665, hw:0.022, hh:0.018, name:"Cell 9",  type:"skill" },
  { index:10, x:0.732, y:0.634, hw:0.022, hh:0.018, name:"Cell 10", type:"land"  },
  { index:11, x:0.767, y:0.592, hw:0.020, hh:0.017, name:"Cell 11", type:"land"  },
  { index:12, x:0.8,   y:0.557, hw:0.020, hh:0.017, name:"Cell 12", type:"land"  },
  { index:13, x:0.834, y:0.518, hw:0.018, hh:0.016, name:"Cell 13", type:"land"  },
  { index:14, x:0.86,  y:0.47,  hw:0.0102,hh:0.018, name:"Cell 14", type:"land"  },
  { index:15, x:0.847, y:0.415, hw:0.0225,hh:0.025, name:"Cell 15", type:"land"  },
  { index:16, x:0.809, y:0.39,  hw:0.0212,hh:0.0157,name:"Cell 16", type:"land"  },
  { index:17, x:0.765, y:0.409, hw:0.0225,hh:0.0227,name:"Cell 17", type:"land"  },
  { index:18, x:0.72,  y:0.425, hw:0.022, hh:0.018, name:"Cell 18", type:"skill" },
  { index:19, x:0.67,  y:0.43,  hw:0.0212,hh:0.0196,name:"Cell 19", type:"land"  },
  { index:20, x:0.635, y:0.405, hw:0.0217,hh:0.0227,name:"Cell 20", type:"land"  },
  { index:21, x:0.607, y:0.372, hw:0.0212,hh:0.0282,name:"Cell 21", type:"land"  },
  { index:22, x:0.594, y:0.325, hw:0.019, hh:0.025, name:"Cell 22", type:"land"  },
  { index:23, x:0.583, y:0.277, hw:0.0111,hh:0.0149,name:"Cell 23", type:"land"  },
  { index:24, x:0.574, y:0.230, hw:0.0181,hh:0.0235,name:"Cell 24", type:"land"  },
  { index:25, x:0.541, y:0.198, hw:0.0212,hh:0.0211,name:"Cell 25", type:"land"  },
  { index:26, x:0.501, y:0.189, hw:0.019, hh:0.0125,name:"Cell 26", type:"land"  },
  { index:27, x:0.46,  y:0.198, hw:0.0119,hh:0.0078,name:"Cell 27", type:"land"  },
  { index:28, x:0.416, y:0.212, hw:0.022, hh:0.018, name:"Cell 28", type:"skill" },
  { index:29, x:0.374, y:0.234, hw:0.018, hh:0.015, name:"Cell 29", type:"land"  },
  { index:30, x:0.335, y:0.261, hw:0.0248,hh:0.0235,name:"Cell 30", type:"land"  },
  { index:31, x:0.304, y:0.294, hw:0.018, hh:0.016, name:"Cell 31", type:"land"  },
  { index:32, x:0.289, y:0.343, hw:0.0199,hh:0.0235,name:"Cell 32", type:"land"  },
  { index:33, x:0.32,  y:0.382, hw:0.0239,hh:0.0219,name:"Cell 33", type:"land"  },
  { index:34, x:0.336, y:0.431, hw:0.0141,hh:0.0164,name:"Cell 34", type:"land"  },
  { index:35, x:0.314, y:0.476, hw:0.0261,hh:0.0227,name:"Cell 35", type:"land"  },
  { index:36, x:0.274, y:0.52,  hw:0.0261,hh:0.0258,name:"Cell 36", type:"land"  },
];

export const ALLOWED_SLOTS = {
  monster: {
    slot: "monster",
    label: "Quái vật (Ô 28)",
    default_name: "Devil Leader",
    default_fps: 12,
    default_scale: 1,
    animations: ["idle", "attack"],
    default_idle_dir: "assets/characters/Fantasy_Monster/Devil Leader/PNG/PNG Sequences/Front - Idle Blinking",
    default_attack_dir: "assets/characters/Fantasy_Monster/Devil Leader/PNG/PNG Sequences/Front - Attacking",
  },
  teacher: {
    slot: "teacher",
    label: "Thầy giáo (Ô 18)",
    default_name: "Sage",
    default_fps: 12,
    default_scale: 1,
    animations: ["idle"],
    default_idle_dir: "assets/characters/Fantasy_Teacher/Sage/PNG/PNG Sequences/Idle Blinking",
    default_attack_dir: null,
  },
  treasure: {
    slot: "treasure",
    label: "Rương Kho Báu (Ô Cơ Hội)",
    default_name: "Rương Kho Báu",
    default_fps: 10,
    default_scale: 1,
    animations: ["idle"],
    default_idle_dir: null,
    default_attack_dir: null,
    default_single_file: "/assets/characters/Fantasy_Treasure/PNG/without background/47.png",
  },
};

export const ORB_ITEMS = [
  { key: "orb_red",     color: "red",    color_label: "Tinh cầu Đỏ",         level: 1, rel_path: "assets/gameplay/orbs/resized/orb_red.png" },
  { key: "orb_red2",    color: "red",    color_label: "Tinh cầu Đỏ",         level: 2, rel_path: "assets/gameplay/orbs/orb_red2.png" },
  { key: "orb_blue",    color: "blue",   color_label: "Tinh cầu Xanh dương", level: 1, rel_path: "assets/gameplay/orbs/resized/orb_blue.png" },
  { key: "orb_blue2",   color: "blue",   color_label: "Tinh cầu Xanh dương", level: 2, rel_path: "assets/gameplay/orbs/orb_blue2.png" },
  { key: "orb_purple",  color: "purple", color_label: "Tinh cầu Tím",        level: 1, rel_path: "assets/gameplay/orbs/resized/orb_purple.png" },
  { key: "orb_purple2", color: "purple", color_label: "Tinh cầu Tím",        level: 2, rel_path: "assets/gameplay/orbs/orb_purple2.png" },
  { key: "orb_orange",  color: "orange", color_label: "Tinh cầu Cam",        level: 1, rel_path: "assets/gameplay/orbs/resized/orb_orange.png" },
  { key: "orb_orange2", color: "orange", color_label: "Tinh cầu Cam",        level: 2, rel_path: "assets/gameplay/orbs/orb_orange2.png" },
];

export function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function readConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
    }
  } catch (err) {
    console.warn("readNpcConfig error:", err.message);
  }
  return {};
}

export function writeConfig(cfg) {
  ensureDir(CUSTOM_NPC_DIR);
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), "utf-8");
}

export function decodeDataUrlImage(dataUrl) {
  const str = String(dataUrl || "");
  const match = str.match(/^data:image\/(png|webp|jpeg|jpg);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
  const buffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
  if (buffer.length === 0 || buffer.length > 6 * 1024 * 1024) return null;
  return { ext, buffer };
}

export function cleanFolder(dir) {
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f);
      if (fs.statSync(full).isFile()) fs.unlinkSync(full);
    }
  } else {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Quét toàn bộ file ảnh PNG/WebP/JPG trong 1 thư mục relative và trả về danh sách URL sắp xếp tự nhiên.
 */
export function listFolderImageUrls(relDir) {
  if (!relDir) return [];
  const absDir = path.join(PROJECT_ROOT, relDir);
  if (!fs.existsSync(absDir)) return [];
  const files = fs
    .readdirSync(absDir)
    .filter(f => /\.(png|webp|jpe?g)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
  return files.map(f => "/" + [relDir.replace(/\\/g, "/"), f].join("/").replace(/\/+/g, "/"));
}

export function copyFolderFiles(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return;
  ensureDir(dstDir);
  for (const f of fs.readdirSync(srcDir)) {
    const src = path.join(srcDir, f);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, path.join(dstDir, f));
    }
  }
}

export function safeSlug(str) {
  return String(str || "").replace(/[^A-Za-z0-9_-]/g, "");
}

