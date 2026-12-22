import { getActiveProfile } from "../../server/utils/playerData.js";
import { CHARACTER_SKIN_NAMES } from "../../shared/characterCatalog.js";

export const FOREST_TEXTURE = "forest_duel_background";
export const FOREST_BACKGROUND = "assets/scenes/bg_forest_duel.webp?v=2";
export const FOREST_CELL_SIZE = 76;
const STONE_VARIANTS = 6;
const HAMMER_TEXTURE = "forest_duel_forged_hammer_v3";
const FOREST_TRACK = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
  [6, 1], [6, 2], [6, 3], [5, 3], [4, 3], [3, 3], [2, 3], [1, 3], [0, 3],
  [0, 2], [0, 1],
];

export const FOREST_VFX_ATLAS = "forest_board_vfx_atlas";

export function forestCellCoordinates(center, cell) {
  const [column, row] = cell === 0 ? [-1, 0] : cell === FOREST_TRACK.length + 1 ? [-1, 1] : FOREST_TRACK[cell - 1];
  return { x: center + (column - 2.5) * 102, y: 198 + row * 78 };
}

export function forestSanctuaryCenter(center) {
  return { x: center + 51, y: 315 };
}

export function preloadForestDuel(scene) {
  if (!scene.textures.exists(FOREST_TEXTURE)) scene.load.image(FOREST_TEXTURE, FOREST_BACKGROUND);
  if (!scene.textures.exists(FOREST_VFX_ATLAS)) {
    scene.load.atlas(FOREST_VFX_ATLAS, "assets/atlases/vfx/board_vfx.webp", "assets/atlases/vfx/board_vfx.json");
  }
  preloadForestRunner(scene);
  for (const color of ["blue", "red"]) {
    const key = `orb_${color}2`;
    if (!scene.textures.exists(key)) scene.load.image(key, `assets/gameplay/orbs/resized/${key}.png`);
  }
}

export function ensureForestVfxAnims(scene) {
  if (!scene?.textures?.exists?.(FOREST_VFX_ATLAS)) return false;
  const defs = [
    ["forest_vfx_flame",      "fx_flame2_",   0, 15, 24, 0],
    ["forest_vfx_water",      "fx_water4_",   0, 15, 24, 0],
    ["forest_vfx_orb_aura",   "water_ball_",  1, 12, 16, -1],
    ["forest_vfx_fire_ball",  "fire_ball_",   1, 8,  18, 0],
    ["forest_vfx_fire_arrow", "fire_arrow_",  1, 8,  20, -1],
  ];
  for (const [key, prefix, start, end, frameRate, repeat] of defs) {
    if (scene.anims.exists(key)) continue;
    const frames = [];
    for (let i = start; i <= end; i++) {
      frames.push({ key: FOREST_VFX_ATLAS, frame: `${prefix}${String(i).padStart(2, "0")}` });
    }
    scene.anims.create({ key, frames, frameRate, repeat });
  }
  return true;
}

function buildRadialGlowTex(scene, colorHex, size = 64) {
  const clean = String(colorHex || "#67e8f9").replace("#", "");
  const key = `forest_glow_${clean}_${size}`;
  if (scene.textures.exists(key)) return key;
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const tex = scene.textures.createCanvas(key, size * 2, size * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  const c = size / 2;
  const rg = ctx.createRadialGradient(c, c, 1, c, c, c);
  rg.addColorStop(0.00, "rgba(255,255,255,0.95)");
  rg.addColorStop(0.28, `rgba(${r},${g},${b},0.75)`);
  rg.addColorStop(0.68, `rgba(${r},${g},${b},0.22)`);
  rg.addColorStop(1.00, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
  return key;
}

function buildLightPillarTex(scene, colorHex) {
  const clean = String(colorHex || "#67e8f9").replace("#", "");
  const key = `forest_pillar_${clean}`;
  if (scene.textures.exists(key)) return key;
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const w = 72, h = 148;
  const tex = scene.textures.createCanvas(key, w * 2, h * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  const vg = ctx.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0.0, `rgba(${r},${g},${b},0)`);
  vg.addColorStop(0.42, `rgba(${r},${g},${b},0.55)`);
  vg.addColorStop(0.88, `rgba(255,255,255,0.92)`);
  vg.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "destination-in";
  const hg = ctx.createLinearGradient(0, 0, w, 0);
  hg.addColorStop(0.0, "rgba(0,0,0,0)");
  hg.addColorStop(0.32, "rgba(0,0,0,0.65)");
  hg.addColorStop(0.50, "rgba(0,0,0,1)");
  hg.addColorStop(0.68, "rgba(0,0,0,0.65)");
  hg.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, w, h);
  tex.refresh();
  return key;
}

/**
 * Dựng ấn ma pháp xoay nhẹ đặt ở trung tâm vòng bàn cờ Rừng Tinh Cầu (HiDPI 2x).
 */
function buildSanctuarySealTex(scene, phaseKey) {
  const palette = {
    build:    { primary: "#38f5d6", secondary: "#38bdf8", glow: "rgba(45, 226, 200, 0.24)" },
    layout:   { primary: "#ffd666", secondary: "#fb923c", glow: "rgba(255, 198, 72, 0.28)" },
    strike:   { primary: "#ff9e44", secondary: "#f43f5e", glow: "rgba(255, 134, 62, 0.26)" },
    finished: { primary: "#ffe57f", secondary: "#38bdf8", glow: "rgba(255, 224, 110, 0.28)" },
  }[phaseKey] || { primary: "#38f5d6", secondary: "#38bdf8", glow: "rgba(45, 226, 200, 0.22)" };

  const key = `forest_sanctuary_seal_v1_${phaseKey}`;
  if (scene.textures.exists(key)) return key;

  const S = 180;
  const tex = scene.textures.createCanvas(key, S * 2, S * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  const c = S / 2;

  // Quầng sáng trung tâm dịu
  const rg = ctx.createRadialGradient(c, c, 6, c, c, c - 4);
  rg.addColorStop(0.0, palette.glow);
  rg.addColorStop(0.65, "rgba(18, 92, 118, 0.08)");
  rg.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);

  ctx.save();
  ctx.translate(c, c);

  // Vòng ngoài mảnh
  ctx.strokeStyle = palette.primary;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 76, 0, Math.PI * 2);
  ctx.stroke();

  // Vòng nét đứt phù văn
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = palette.secondary;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 12 vạch rune xung quanh vòng
  ctx.strokeStyle = palette.primary;
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 68, Math.sin(a) * 68);
    ctx.lineTo(Math.cos(a) * 75, Math.sin(a) * 75);
    ctx.stroke();
  }

  // Ngôi sao 6 cánh huyền ảo mảnh ở tâm
  ctx.globalAlpha = 0.24;
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 1.2;
  for (let rot = 0; rot < 2; rot++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + (rot * Math.PI) / 3 - Math.PI / 2;
      const px = Math.cos(a) * 52, py = Math.sin(a) * 52;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 4 hạt kim cương phát sáng 4 phương
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const dx = Math.cos(a) * 76, dy = Math.sin(a) * 76;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 3.5);
    ctx.lineTo(dx + 3.5, dy);
    ctx.lineTo(dx, dy + 3.5);
    ctx.lineTo(dx - 3.5, dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  tex.refresh();
  return key;
}

/**
 * Vẽ đường nối năng lượng (leyline) liên kết các ô từ XUẤT PHÁT -> 01..18 -> VỀ ĐÍCH
 * để lộ rõ mạch đường đi và tạo chiều sâu cho toàn bộ bàn cờ.
 */
export function drawForestLeylinePath(scene, push, center, depth, { reachedCell = 0, phase = "build" } = {}) {
  const g = push(scene.add.graphics().setDepth(depth));
  const pts = [];
  for (let c = 0; c <= FOREST_TRACK.length + 1; c++) {
    pts.push(forestCellCoordinates(center, c));
  }

  // 1) Dải đường đá chìm mềm kết nối các ô
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    g.lineStyle(18, 0x091d24, 0.42);
    g.lineBetween(a.x, a.y + 4, b.x, b.y + 4);
    g.lineStyle(12, 0x26484e, 0.38);
    g.lineBetween(a.x, a.y + 2, b.x, b.y + 2);
  }

  // 2) Sợi mạch năng lượng phát sáng chạy dọc tuyến đường
  const activeColor = phase === "strike" ? 0xffb347 : phase === "layout" ? 0xffdf6b : 0x4ef2d2;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const lit = i < reachedCell || phase === "strike" || phase === "layout";
    g.lineStyle(lit ? 5 : 3.5, lit ? activeColor : 0x5ec7d9, lit ? 0.24 : 0.14);
    g.lineBetween(a.x, a.y + 1, b.x, b.y + 1);
    g.lineStyle(lit ? 2 : 1.3, lit ? 0xe0fff8 : 0x8be4f0, lit ? 0.68 : 0.32);
    g.lineBetween(a.x, a.y + 1, b.x, b.y + 1);

    // Mũi tên chỉ hướng phát sáng nhỏ nằm chính giữa đoạn nối 2 ô
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + 1;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const tipX = mx + cos * 5, tipY = my + sin * 5;
    const lX = mx - cos * 4 - sin * 4.5, lY = my - sin * 4 + cos * 4.5;
    const rX = mx - cos * 4 + sin * 4.5, rY = my - sin * 4 - cos * 4.5;
    g.fillStyle(lit ? activeColor : 0x8adcf0, lit ? 0.82 : 0.45);
    g.fillTriangle(tipX, tipY, lX, lY, rX, rY);
  }
  return g;
}

/**
 * Đặt Vòng Ma Pháp trung tâm ở khoảng trống giữa vòng bàn cờ Rừng Tinh Cầu.
 */
export function drawForestSanctuaryCore(scene, push, center, depth, { phase = "build" } = {}) {
  const { x, y } = forestSanctuaryCenter(center);
  const sealKey = buildSanctuarySealTex(scene, phase);
  const seal = push(scene.add.image(x, y, sealKey)
    .setDisplaySize(166, 166)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.74)
    .setDepth(depth));
  const glowColor = phase === "strike" ? "#ff9e44" : phase === "layout" ? "#ffd666" : "#38e8d6";
  const aura = push(scene.add.image(x, y, buildRadialGlowTex(scene, glowColor, 88))
    .setDisplaySize(230, 128)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.32)
    .setDepth(depth - 0.1));

  if (!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    scene.tweens.add({
      targets: seal,
      angle: 360,
      duration: 36000,
      repeat: -1,
      ease: "Linear",
    });
    scene.tweens.add({
      targets: aura,
      alpha: { from: 0.24, to: 0.42 },
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }
  return { x, y, seal, aura };
}

export function playForestFloatingText(scene, x, y, text, color = "#ffe88a", stroke = "#2b1200", depth = 4000, push = null) {
  const obj = scene.add.text(x, y - 10, text, {
    fontFamily: "Signika, Arial, sans-serif",
    fontSize: "19px",
    fontStyle: "900",
    color,
    stroke,
    strokeThickness: 5,
    shadow: { offsetX: 0, offsetY: 2, color: "#000000", blur: 5, fill: true },
    resolution: 2,
  }).setOrigin(0.5).setDepth(depth).setScale(0.6);
  if (push) push(obj);
  scene.tweens.add({
    targets: obj,
    y: y - 58,
    scale: { from: 0.65, to: 1.12 },
    duration: 240,
    ease: "Back.easeOut",
    onComplete: () => {
      scene.tweens.add({
        targets: obj,
        y: y - 78,
        alpha: 0,
        duration: 540,
        delay: 260,
        ease: "Cubic.easeIn",
        onComplete: () => { try { obj.destroy(); } catch {} },
      });
    },
  });
}

export function playForestBuildFx(scene, x, y, depth, push) {
  // 1) Cột sáng ma thuật dọc bùng lên từ mặt đá
  const pillar = push(scene.add.image(x, y - 24, buildLightPillarTex(scene, "#4cf0ff"))
    .setDisplaySize(66, 138)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.95)
    .setDepth(depth + 2.5));
  scene.tweens.add({
    targets: pillar,
    scaleX: pillar.scaleX * 1.35,
    alpha: 0,
    duration: 520,
    ease: "Cubic.easeOut",
    onComplete: () => { try { pillar.destroy(); } catch {} },
  });

  if (ensureForestVfxAnims(scene)) {
    const fx = push(scene.add.sprite(x, y - 8, FOREST_VFX_ATLAS, "fx_water4_00")
      .setDisplaySize(148, 148)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(depth + 3));
    fx.play("forest_vfx_water");
    fx.once("animationcomplete", () => { try { fx.destroy(); } catch {} });
  }

  // 2) 2 vòng sóng ma pháp mở rộng đồng tâm
  [0, 110].forEach((delay, idx) => {
    const ring = push(scene.add.ellipse(x, y + 6, 36, 16, idx === 0 ? 0x67e8f9 : 0x5eead4, 0.34)
      .setStrokeStyle(idx === 0 ? 3 : 2, 0xe0faff, 0.95)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(depth + 2));
    scene.tweens.add({
      targets: ring, scaleX: idx === 0 ? 2.6 : 2.1, scaleY: idx === 0 ? 2.6 : 2.1,
      alpha: 0, duration: 460, delay, ease: "Cubic.easeOut",
      onComplete: () => { try { ring.destroy(); } catch {} },
    });
  });

  // 3) 8 hạt sao phép thuật bay lên
  for (let i = 0; i < 8; i++) {
    const sx = x + Phaser.Math.Between(-24, 24);
    const star = push(scene.add.star(sx, y + 8, 4, 1.8, 5.5, i % 2 ? 0xffffff : 0x67e8f9)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 4));
    scene.tweens.add({
      targets: star,
      x: sx + Phaser.Math.Between(-14, 14),
      y: y - Phaser.Math.Between(36, 74),
      angle: 110,
      alpha: { from: 1, to: 0 },
      duration: 520 + i * 35,
      ease: "Sine.easeOut",
      onComplete: () => { try { star.destroy(); } catch {} },
    });
  }
}

export function playForestPushBolt(scene, fromX, fromY, toX, toY, depth, push) {
  if (!ensureForestVfxAnims(scene)) return;
  const angle = Phaser.Math.Angle.Between(fromX, fromY, toX, toY);
  const bolt = push(scene.add.sprite(fromX, fromY, FOREST_VFX_ATLAS, "fire_arrow_01")
    .setDisplaySize(108, 108)
    .setRotation(angle)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(depth + 6));
  bolt.play("forest_vfx_fire_arrow");

  // Vệt sáng kéo đuôi bay theo mũi tên lửa
  const glowKey = buildRadialGlowTex(scene, "#ffae36", 36);
  const trail = push(scene.add.image(fromX, fromY, glowKey)
    .setDisplaySize(54, 54)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.85)
    .setDepth(depth + 5.5));

  scene.tweens.add({
    targets: [bolt, trail], x: toX, y: toY, duration: 400, ease: "Cubic.easeIn",
    onComplete: () => {
      try { bolt.destroy(); } catch {}
      try { trail.destroy(); } catch {}
      scene.cameras?.main?.shake?.(130, 0.003);
      const burst = push(scene.add.sprite(toX, toY, FOREST_VFX_ATLAS, "fire_ball_01")
        .setDisplaySize(128, 128)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(depth + 6));
      burst.play("forest_vfx_fire_ball");
      burst.once("animationcomplete", () => { try { burst.destroy(); } catch {} });
    },
  });
}

export function preloadForestRunner(scene, additionalSkins = []) {
  if (!scene.textures.exists("target_arrow")) scene.load.image("target_arrow", "assets/gameplay/gps/gps_marker.png");
  for (const name of new Set(["Dark_Oracle_1", forestRunnerSkin(scene), ...additionalSkins])) {
    const key = `${name}_atlas`;
    if (!scene.textures.exists(key)) {
      scene.load.atlas(key, `assets/atlases/characters/${name}.webp`, `assets/atlases/characters/${name}.json`);
    }
  }
}

function forestRunnerSkin(scene) {
  const { characterName, skin_id } = getActiveProfile(scene);
  return CHARACTER_SKIN_NAMES[characterName]?.[skin_id] ? `${characterName}_${skin_id}` : "Dark_Oracle_1";
}

export function createForestRunner(scene, x, y, depth, equipped = forestRunnerSkin(scene)) {
  const name = scene.textures.exists(`${equipped}_atlas`) ? equipped : "Dark_Oracle_1";
  const atlas = `${name}_atlas`;
  if (!scene.textures.exists(atlas)) return null;
  const idle = `board_${name}_idle`;
  const run = `board_${name}_run_throw`;
  for (const [key, count, frameRate, frame] of [
    [idle, 18, 12, i => `idle_${String(i).padStart(3, "0")}`],
    [run, 12, 18, i => `run_throw_${i}`],
  ]) {
    if (!scene.anims.exists(key)) scene.anims.create({
      key, frames: Array.from({ length: count }, (_, i) => ({ key: atlas, frame: frame(i) })),
      frameRate, repeat: -1,
    });
  }
  const shadow = scene.add.ellipse(x, y + 20, 40, 14, 0x05181c, 0.52).setDepth(depth);
  const boardRatio = Math.min(scene.scale.width / 1920, scene.scale.height / 1080);
  const sprite = scene.add.sprite(x, y + 22, atlas, "idle_000").setOrigin(0.5, 0.85)
    .setScale(0.24 * (900 / 224) * boardRatio).setDepth(depth + 1);
  const target = scene.add.image(x, y, "target_arrow").setOrigin(0.5, 1)
    .setScale(boardRatio).setDepth(depth + 2).setVisible(false);
  sprite.play(idle);
  return { shadow, sprite, target, idle, run };
}

/**
 * Dựng gạch đá cổ chạm khắc 3D tinh xảo cho bàn cờ Rừng Tinh Cầu (HiDPI 2x).
 * Hỗ trợ các chế độ: normal, start (Ngọc lục bảo), goal (Hoàng kim), tried (Nứt vỡ tối).
 */
function stoneTexture(scene, variant, kind = "normal") {
  const key = `forest_duel_stone_v2_${kind}_${variant}`;
  if (scene.textures.exists(key)) return key;
  const S = 76;
  const canvas = scene.textures.createCanvas(key, S * 2, S * 2);
  const ctx = canvas.getContext();
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  let seed = 137 + variant * 1619;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const traceSlab = (yOff = 0, inset = 0) => {
    const x = 4 + inset;
    const y = 4 + yOff + inset;
    const w = S - 8 - inset * 2;
    const h = S - 14 - inset * 2;
    const r = Math.max(4, 10 - inset);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  };

  const pal = {
    start: {
      sideTop: "#28845a", sideBot: "#124230",
      faceTop: "#a4f5c6", faceMid: "#5ad494", faceBot: "#2c9966",
      border: "#1c6344", rim: "rgba(232, 255, 240, 0.86)", inner: "rgba(12, 74, 48, 0.34)",
    },
    goal: {
      sideTop: "#b8741e", sideBot: "#5c3308",
      faceTop: "#fff0a8", faceMid: "#f5c14e", faceBot: "#cf8b24",
      border: "#854c0c", rim: "rgba(255, 252, 224, 0.90)", inner: "rgba(110, 56, 4, 0.34)",
    },
    tried: {
      sideTop: "#44545c", sideBot: "#202b32",
      faceTop: "#7f8d94", faceMid: "#62717a", faceBot: "#48565f",
      border: "#2c3a42", rim: "rgba(186, 204, 214, 0.36)", inner: "rgba(14, 22, 28, 0.42)",
    },
    normal: {
      sideTop: "#8d6d4c", sideBot: "#463529",
      faceTop: variant % 2 ? "#f1e0bd" : "#ebdab5",
      faceMid: variant % 2 ? "#dac094" : "#d3b78a",
      faceBot: "#b79568",
      border: "#6e5238", rim: "rgba(255, 247, 226, 0.80)", inner: "rgba(104, 72, 36, 0.24)",
    },
  }[kind] || {};

  // 1) Bóng đổ tiếp xúc nền + khối thành đá 3D dày
  ctx.save();
  ctx.shadowColor = "rgba(3, 18, 22, 0.56)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 3;
  const sideGrad = ctx.createLinearGradient(0, 48, 0, S - 3);
  sideGrad.addColorStop(0, pal.sideTop);
  sideGrad.addColorStop(1, pal.sideBot);
  ctx.fillStyle = sideGrad;
  traceSlab(6, 0);
  ctx.fill();
  ctx.restore();

  // 2) Mặt đá chạm khắc phía trên
  ctx.save();
  traceSlab(0, 0);
  ctx.clip();

  const faceGrad = ctx.createLinearGradient(6, 4, S - 6, S - 10);
  faceGrad.addColorStop(0.0, pal.faceTop);
  faceGrad.addColorStop(0.54, pal.faceMid);
  faceGrad.addColorStop(1.0, pal.faceBot);
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, S, S);

  // Hạt vân đá tự nhiên dịu mắt
  for (let i = 0; i < 360; i++) {
    const px = 4 + rand() * (S - 8);
    const py = 4 + rand() * (S - 14);
    ctx.fillStyle = i % 2 ? "rgba(255,250,234,0.16)" : "rgba(58,42,24,0.10)";
    ctx.fillRect(px, py, 0.8 + rand() * 1.8, 0.6 + rand() * 1.2);
  }

  // Khung khắc phù văn lõm mảnh bên trong mặt đá
  ctx.strokeStyle = pal.inner;
  ctx.lineWidth = 1.1;
  traceSlab(0, 5.5);
  ctx.stroke();

  // Đinh/chấm đá nhỏ ở 4 góc khung khắc
  const corners = [[12.5, 12.5], [S - 12.5, 12.5], [12.5, S - 18.5], [S - 12.5, S - 18.5]];
  ctx.fillStyle = pal.inner;
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 1.35, 0, Math.PI * 2);
    ctx.fill();
  });

  // Rêu xanh mảnh trang trí ở 1 góc cho các ô chẵn tạo chất Rừng Cổ Đại
  if (kind === "normal" && variant % 2 === 0) {
    const mg = ctx.createRadialGradient(10, S - 14, 1, 10, S - 14, 14);
    mg.addColorStop(0, "rgba(44, 168, 108, 0.42)");
    mg.addColorStop(1, "rgba(44, 168, 108, 0)");
    ctx.fillStyle = mg;
    ctx.fillRect(4, S - 28, 22, 20);
  }

  // Họa tiết riêng cho ô Đã Đập (tried): vết nứt tỏa từ tâm + cháy sém nhẹ
  if (kind === "tried") {
    const cx = S / 2, cy = (S - 6) / 2;
    const scorch = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22);
    scorch.addColorStop(0, "rgba(14, 24, 30, 0.56)");
    scorch.addColorStop(0.65, "rgba(22, 34, 42, 0.22)");
    scorch.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = scorch;
    ctx.fillRect(4, 4, S - 8, S - 14);

    ctx.strokeStyle = "rgba(18, 28, 36, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 10); ctx.lineTo(cx - 2, cy - 2); ctx.lineTo(cx + 13, cy + 11);
    ctx.moveTo(cx + 11, cy - 9);  ctx.lineTo(cx, cy + 1);      ctx.lineTo(cx - 10, cy + 12);
    ctx.moveTo(cx - 2, cy - 2);   ctx.lineTo(cx + 3, cy - 14);
    ctx.stroke();
  }

  // Ánh bóng kính mềm cạnh trên mặt đá
  const topGloss = ctx.createLinearGradient(0, 4, 0, 26);
  topGloss.addColorStop(0, "rgba(255, 255, 255, 0.24)");
  topGloss.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = topGloss;
  ctx.fillRect(4, 4, S - 8, 22);
  ctx.restore();

  // 3) Viền cắt cạnh & mép highlight sáng góc trên-trái
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = pal.border;
  traceSlab(0, 0);
  ctx.stroke();

  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(6.5, S - 20);
  ctx.lineTo(6.5, 13);
  ctx.arcTo(6.5, 5.5, 14, 5.5, 8);
  ctx.lineTo(S - 14, 5.5);
  ctx.stroke();

  canvas.refresh();
  return key;
}

export function drawForestStone(scene, g, push, x, y, cell, { tried, chosen, eligible, tint, kind } = {}, depth = 3904) {
  const stoneKind = kind || (tried ? "tried" : "normal");
  const key = stoneTexture(scene, (cell * 5 + Math.floor(cell / 7)) % STONE_VARIANTS, stoneKind);
  const size = FOREST_CELL_SIZE + 6;
  const stone = push(scene.add.image(x, y + 2, key).setDisplaySize(size, size).setDepth(depth));
  if (tint && stoneKind === "normal") stone.setTint(tint);

  if (chosen || eligible) {
    const edge = FOREST_CELL_SIZE - 5;
    const col = chosen ? 0xffc83b : 0x56f5c2;
    // Hào quang viền ngoài mềm + viền sáng sắc nét
    g.lineStyle(chosen ? 6 : 4, col, chosen ? 0.34 : 0.20)
      .strokeRoundedRect(x - edge / 2, y - edge / 2 - 1, edge, edge - 4, 9);
    g.lineStyle(chosen ? 2.6 : 1.8, chosen ? 0xffe985 : 0x8efae0, chosen ? 0.98 : 0.82)
      .strokeRoundedRect(x - edge / 2, y - edge / 2 - 1, edge, edge - 4, 9);
  }
  return stone;
}

export function addForestOrb(scene, push, x, y, seat, depth, { float = true, glow = true, size = 58 } = {}) {
  const glowColor = seat === 0 ? "#38d9ff" : "#ff5a7a";
  if (glow) {
    const halo = push(scene.add.image(x, y + 6, buildRadialGlowTex(scene, glowColor, 54))
      .setDisplaySize(size * 1.15, size * 0.78)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.66)
      .setDepth(depth - 0.1));
    if (float && !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      scene.tweens.add({
        targets: halo,
        alpha: { from: 0.45, to: 0.82 },
        duration: 1350,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }
  const orb = push(scene.add.image(x, y + 2, seat === 0 ? "orb_blue2" : "orb_red2").setDepth(depth));
  const sc = size / Math.max(1, orb.width, orb.height);
  orb.setScale(sc);
  if (float && !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    scene.tweens.add({
      targets: orb,
      y: y - 3,
      duration: 1250 + ((Math.round(x) * 17) % 360),
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }
  return orb;
}

function makeOrbFragments(scene, orb) {
  const source = orb.texture.getSourceImage();
  const w = source.width, h = source.height;
  return Array.from({ length: 8 }, (_, index) => {
    const key = `forest_shard_${orb.texture.key}_${index}`;
    if (scene.textures.exists(key)) return key;
    const canvas = scene.textures.createCanvas(key, w, h);
    const ctx = canvas.getContext();
    const angle = index * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.arc(w / 2, h / 2, Math.hypot(w, h), angle, angle + Math.PI / 4);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(source, 0, 0);
    canvas.refresh();
    return key;
  });
}

/**
 * Dựng biểu tượng Búa Rèn Hoàng Kim 3D sắc nét (240x240, tỷ lệ 1:1 chuẩn, KHÔNG viền đen thô),
 * đồng bộ phong cách vẽ 3D bóng sáng của Tinh Cầu và icon trong game.
 */
function hammerTexture(scene) {
  if (scene.textures.exists(HAMMER_TEXTURE)) return HAMMER_TEXTURE;
  const S = 120;
  const canvas = scene.textures.createCanvas(HAMMER_TEXTURE, S * 2, S * 2);
  const ctx = canvas.getContext();
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const fillRR = (x, y, w, h, r, stops, vertical = true, rimColor = null) => {
    const grad = ctx.createLinearGradient(x, y, vertical ? x : x + w, vertical ? y + h : y);
    stops.forEach(([at, col]) => grad.addColorStop(at, col));
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = grad;
    ctx.fill();
    if (rimColor) {
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  };

  const goldVert = [
    [0.00, "#fffbe0"],
    [0.22, "#ffe169"],
    [0.52, "#f29d1f"],
    [0.82, "#b85c0b"],
    [1.00, "#f5be48"],
  ];
  const goldCap = [
    [0.00, "#fff9d6"],
    [0.24, "#ffd859"],
    [0.56, "#e08416"],
    [0.86, "#9e4808"],
    [1.00, "#e8aa38"],
  ];

  // Bóng thả mềm ấm tạo chiều sâu 3D (không dùng viền đen cứng)
  ctx.save();
  ctx.shadowColor = "rgba(42, 18, 4, 0.34)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;

  // 1) Cán búa gỗ gụ đánh bóng
  fillRR(51, 44, 18, 60, 8, [
    [0.00, "#6e3214"],
    [0.28, "#c97a3e"],
    [0.52, "#e5a062"],
    [0.78, "#9c4e22"],
    [1.00, "#5c260e"],
  ], false);

  // Vòng quấn tay cầm da ánh đồng
  ctx.shadowColor = "transparent";
  for (let i = 0; i < 4; i++) {
    fillRR(50.5, 68 + i * 6.5, 19, 3.8, 1.8, [
      [0.0, "#f6c978"],
      [0.5, "#b3621d"],
      [1.0, "#6d340d"],
    ], false);
  }

  // Chuôi búa bọc vàng
  fillRR(47, 98, 26, 11, 5.5, goldCap, true, "rgba(255, 245, 200, 0.55)");

  // 2) Thân đầu búa hoàng kim nguyên khối
  ctx.save();
  ctx.shadowColor = "rgba(56, 22, 4, 0.32)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2.5;
  fillRR(22, 23, 76, 32, 9, goldVert, true, "rgba(255, 248, 210, 0.58)");
  ctx.restore();

  // 2 mặt nện búa 2 đầu vát nổi 3D
  fillRR(13, 15, 20, 48, 7, goldCap, true, "rgba(255, 248, 215, 0.65)");
  fillRR(87, 15, 20, 48, 7, goldCap, true, "rgba(255, 248, 215, 0.65)");

  // Ánh bóng gương trắng chạy dọc mép trên 2 đầu búa
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.roundRect(16, 17.5, 14, 7, 3.5);
  ctx.roundRect(90, 17.5, 14, 7, 3.5);
  ctx.roundRect(35, 25, 50, 5.5, 3);
  ctx.fill();

  // Đai đồng đỏ ôm giữa đầu búa
  fillRR(41, 20, 38, 38, 9, [
    [0.00, "#f09938"],
    [0.45, "#a34a14"],
    [1.00, "#6e2b09"],
  ], true, "rgba(255, 230, 165, 0.50)");

  // 3) Viên ngọc pha lê xanh lam phát sáng ở tâm búa (đồng bộ Tinh Cầu)
  const cx = 60, cy = 39;
  const gemHalo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
  gemHalo.addColorStop(0, "rgba(110, 244, 255, 0.68)");
  gemHalo.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = gemHalo;
  ctx.fillRect(cx - 18, cy - 18, 36, 36);

  // Vành vàng ôm ngọc
  const bezel = ctx.createLinearGradient(cx, cy - 13, cx, cy + 13);
  bezel.addColorStop(0, "#fff8cf");
  bezel.addColorStop(0.5, "#f5a623");
  bezel.addColorStop(1, "#94450b");
  ctx.fillStyle = bezel;
  ctx.beginPath();
  ctx.arc(cx, cy, 12.5, 0, Math.PI * 2);
  ctx.fill();

  // Lõi ngọc lam rực rỡ
  const gem = ctx.createRadialGradient(cx - 2.5, cy - 3.5, 1, cx, cy, 10);
  gem.addColorStop(0.0, "#ffffff");
  gem.addColorStop(0.35, "#7af4ff");
  gem.addColorStop(0.75, "#0ea5e9");
  gem.addColorStop(1.0, "#034d94");
  ctx.fillStyle = gem;
  ctx.beginPath();
  ctx.arc(cx, cy, 9.6, 0, Math.PI * 2);
  ctx.fill();

  // Mặt cắt kim cương trắng sáng ở tâm ngọc
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 5.5);
  ctx.lineTo(cx + 4.2, cy);
  ctx.lineTo(cx, cy + 5.5);
  ctx.lineTo(cx - 4.2, cy);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  canvas.refresh();
  return HAMMER_TEXTURE;
}

export function addForestHammer(scene, push, x, y, depth, size = 76) {
  return push(scene.add.image(x, y, hammerTexture(scene)).setDisplaySize(size, size)
    .setOrigin(0.5, 0.82).setDepth(depth));
}

export function playForestImpact(scene, x, y, depth, push, { outcome, orbSeat, stacked, onImpact, onComplete }) {
  const orbY = stacked ? y - 17 : y;
  const orb = orbSeat === null ? null : addForestOrb(scene, push, x, orbY, orbSeat, depth + 1, { float: false, glow: true });
  const pieces = orb ? makeOrbFragments(scene, orb) : [];
  if (orb) {
    const scale = orb.scaleX;
    orb.setAlpha(0.35).setScale(scale * 0.62);
    scene.tweens.add({ targets: orb, alpha: 1, scale, duration: 220, ease: "Back.easeOut" });
  }

  // Vòng khóa mục tiêu thu tụ vào ô ngay trước khi búa giáng xuống
  const lockRing = push(scene.add.ellipse(x, y + 2, 92, 58, 0xffd166, 0.08)
    .setStrokeStyle(2.4, 0xffe48a, 0.9)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(depth + 1));
  scene.tweens.add({
    targets: lockRing, scaleX: 0.45, scaleY: 0.45, alpha: 0,
    duration: orb ? 440 : 280, ease: "Cubic.easeIn",
    onComplete: () => { try { lockRing.destroy(); } catch {} },
  });

  const hammer = addForestHammer(scene, push, x + 30, y + 18, depth + 2).setAngle(58).setAlpha(0);
  const impact = () => {
    if (!hammer.scene) return;
    const isHit = outcome === "enemy" || outcome === "own";
    const tint = outcome === "own" ? 0xff5e6c : outcome === "empty" ? 0xcfdbe6 : 0xffd152;
    const hexColor = outcome === "own" ? "#ff6b7a" : outcome === "empty" ? "#d6e6f2" : "#ffd65c";

    if (isHit) {
      scene.cameras?.main?.shake?.(220, outcome === "enemy" ? 0.0065 : 0.005);
    } else {
      scene.cameras?.main?.shake?.(90, 0.002);
    }

    // Chớp sáng va chạm trắng-vàng tức thì
    const flash = push(scene.add.image(x, y, buildRadialGlowTex(scene, hexColor, 76))
      .setDisplaySize(isHit ? 168 : 108, isHit ? 142 : 90)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.95)
      .setDepth(depth + 4.5));
    scene.tweens.add({
      targets: flash, scaleX: flash.scaleX * 1.45, scaleY: flash.scaleY * 1.45, alpha: 0,
      duration: isHit ? 360 : 260, ease: "Cubic.easeOut",
      onComplete: () => { try { flash.destroy(); } catch {} },
    });

    // Cột sáng bùng nổ khi phá trúng Tinh Cầu
    if (isHit) {
      const beam = push(scene.add.image(x, y - 36, buildLightPillarTex(scene, hexColor))
        .setDisplaySize(82, 168)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.92)
        .setDepth(depth + 4));
      scene.tweens.add({
        targets: beam, scaleX: beam.scaleX * 1.4, alpha: 0, duration: 520, ease: "Cubic.easeOut",
        onComplete: () => { try { beam.destroy(); } catch {} },
      });
    }

    if (ensureForestVfxAnims(scene)) {
      const animKey = isHit ? "forest_vfx_flame" : "forest_vfx_water";
      const firstFrame = isHit ? "fx_flame2_00" : "fx_water4_00";
      const fxSize = isHit ? 186 : 124;
      const fx = push(scene.add.sprite(x, y - 14, FOREST_VFX_ATLAS, firstFrame)
        .setDisplaySize(fxSize, fxSize)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(depth + 4));
      if (outcome === "own") fx.setTint(0xff6b6b);
      else if (outcome === "empty") fx.setAlpha(0.68);
      fx.play(animKey);
      fx.once("animationcomplete", () => { try { fx.destroy(); } catch {} });
    }

    if (orb) {
      const scale = orb.scaleX;
      orb.destroy();
      pieces.forEach((key, index) => {
        const angle = (index + 0.5) * Math.PI / 4;
        const shard = push(scene.add.image(x, orbY + 5, key).setScale(scale).setDepth(depth + 2.5));
        scene.tweens.add({
          targets: shard, x: x + Math.cos(angle) * 86, y: orbY + Math.sin(angle) * 64,
          angle: index % 2 ? 68 : -72, scale: scale * 0.65, alpha: 0,
          duration: 480, ease: "Quad.easeOut",
        });
      });
    }

    // Chữ chiến đấu nảy lên ngay tại ô bị đập
    const popLabel = outcome === "enemy" ? "TRÚNG ĐỊCH!" : outcome === "own" ? "PHÁ NHẦM!" : "Ô TRỐNG";
    const popColor = outcome === "enemy" ? "#9effb8" : outcome === "own" ? "#ff9ca8" : "#e2eef8";
    const popStroke = outcome === "enemy" ? "#083d22" : outcome === "own" ? "#4d0b14" : "#1c2d3d";
    playForestFloatingText(scene, x, y - 12, popLabel, popColor, popStroke, depth + 8, push);

    onImpact();

    // 2 vòng sóng xung kích đồng tâm
    [0, 90].forEach((delay, idx) => {
      const ring = push(scene.add.ellipse(x, y + 2, 34, 18, tint, 0.24)
        .setStrokeStyle(idx === 0 ? 3.5 : 2, tint, 0.95)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(depth + 1.5));
      scene.tweens.add({
        targets: ring, scaleX: idx === 0 ? 3.2 : 2.5, scaleY: idx === 0 ? 3.2 : 2.5,
        alpha: 0, duration: 420, delay, ease: "Cubic.easeOut",
        onComplete: () => { try { ring.destroy(); } catch {} },
      });
    });

    const count = isHit ? 14 : 9;
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count;
      const dust = push(scene.add.ellipse(x, y + 2, 16, 9, 0x94a3b8, 0.50).setDepth(depth));
      scene.tweens.add({
        targets: dust, x: x + Math.cos(angle) * 38, y: y + Math.sin(angle) * 20 - 5,
        scale: 2.2, alpha: 0, duration: 420, ease: "Sine.easeOut",
      });
      const spark = push(scene.add.star(x, y, 4, 1.8, isHit ? 6.2 : 4.2, i % 3 === 0 ? 0xffffff : tint)
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 2));
      scene.tweens.add({
        targets: spark, x: x + Math.cos(angle) * (isHit ? 68 : 48), y: y + Math.sin(angle) * (isHit ? 52 : 36),
        angle: 130, alpha: 0, duration: 420, ease: "Quad.easeOut",
      });
    }
  };
  scene.tweens.chain({
    targets: hammer,
    tweens: [
      { x: x + 20, y: y - 10, alpha: 1, angle: 84, delay: orb ? 240 : 0, duration: 165, ease: "Sine.easeOut" },
      { x: x + 28, y: y + 19, angle: -52, duration: 155, ease: "Cubic.easeIn", onComplete: impact },
      { x: x + 17, y: y + 2, angle: -30, duration: 135, ease: "Quad.easeOut" },
      { x: x + 20, y: y + 3, alpha: 0, angle: -39, duration: 260, ease: "Sine.easeIn" },
    ],
    onComplete: () => { if (hammer.scene) onComplete(); },
  });
}
