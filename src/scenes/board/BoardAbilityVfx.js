// =============================================================================
// src/scenes/board/BoardAbilityVfx.js — Chiêu Nộ, Nội Tại & Thẻ Bài Tarot VFX
// =============================================================================
import { getCharacterSkillIcon } from "../../shared/characterSkillIcons.js";
import { ABILITY_VISUAL_PRESETS, normalizeAbilityVfx } from "../../shared/abilityVfx.js";
import { tarotLevelKey, tarotImagePath } from "../../utils/tarotLevel.js";
import BoardTarotVfx from "./BoardTarotVfx.js";
import {
  getVfxStar4Tex,
  getVfxSoftOrbTex,
  getVfxShockRingTex,
  getVfxVolumetricPillarTex,
  getVfxMagicRuneTex,
  getVfxReticleTex,
  getVfxCrystalDomeTex,
  getVfxRibbonBannerTex,
  getVfxPillBadgeTex,
  drawForkedLightning,
} from "./boardVfxTextures.js";

const BLUE = 0x56d8ff, GOLD = 0xffca58, GREEN = 0x5ee87a, VIOLET = 0xc585ff, RED = 0xff6b57;
const palette = (color, glyph, label = "", burst = "water") => ({ color, glyph, label, burst });

const tarot = {
  skip_turn_enemy: palette(0x8cb8ff, "lock", "Khóa lượt kế tiếp"),
  extra_roll: palette(GOLD, "dice", "+1 lượt tung xúc xắc"),
  steal_cash_percent_done: palette(GOLD, "coin", "Thu tiền đối thủ"),
  move_forward_range_pending: palette(BLUE, "speed", "Tăng tốc tiến ô"),
  move_forward_range: palette(BLUE, "speed", "Tăng tốc"),
  tax_multiplier: palette(VIOLET, "coin", "Nhân tiền thuê"),
  recover_house_money: palette(0x6af0a4, "shield", "Khiên hoàn tiền thuê"),
  rent_refunded: palette(0x6af0a4, "shield", "Hoàn tiền thuê"),
  destroy_enemy_house: { ...palette(RED, "crack", "Giải tỏa Tinh Cầu", "fire"), shards: true },
  swap_planet: palette(VIOLET, "swap", "Đổi chủ Tinh Cầu"),
  bonus_starting_cash_percent: palette(0xffd86e, "coin", "Kho báu thưởng tiền"),
  protect_planet_turns: palette(BLUE, "shield", "Bảo vệ Tinh Cầu"),
  tarot_build_coupon: palette(0x49e6c7, "upgrade", "Giảm 15% xây dựng"),
  tarot_safety_ward: palette(0x74d7ff, "shield", "Khiên Hộ Tống"),
  tarot_liquidation: palette(0xffaf61, "coin", "Thanh Khoản +60%"),
  tarot_balanced_dice: palette(0xcf9aff, "dice", "Xúc Xắc 2–5"),
  tarot_scholarship: palette(0xf4e1a1, "star", "Thưởng Học Bổng"),
  tarot_start_ticket: palette(0x98f88b, "speed", "+25% Qua Xuất Phát"),
};

// Mô tả ngắn gọn 1 dòng hiển thị ngay trong ruy-băng khi kích hoạt Thẻ Bài
const TAROT_EFFECT_HINTS = {
  skip_turn_enemy: "Khóa lượt kế tiếp của đối thủ",
  extra_roll: "Nhận thêm +1 lượt tung xúc xắc",
  steal_cash_percent: "Thu trực tiếp % tiền mặt của đối thủ",
  steal_cash_percent_done: "Thu trực tiếp % tiền mặt của đối thủ",
  move_forward_range: "Tăng tốc tiến thêm nhiều ô trên bàn cờ",
  move_forward_range_pending: "Tăng tốc tiến thêm nhiều ô trên bàn cờ",
  tax_multiplier: "Nhân hệ số tiền thuê các Tinh Cầu",
  recover_house_money: "Hoàn trả tiền thuê ở lần trả kế tiếp",
  rent_refunded: "Hoàn trả tiền thuê ở lần trả kế tiếp",
  destroy_enemy_house: "Phá hủy ngay 1 Tinh Cầu của đối thủ",
  swap_planet: "Hoán đổi chủ sở hữu 2 Tinh Cầu",
  bonus_starting_cash_percent: "Mở rương kho báu nhận thưởng tiền mặt",
  protect_planet_turns: "Bật khiên bảo vệ Tinh Cầu nhiều lượt",
  tarot_build_coupon: "Giảm 15% chi phí đặt / nâng Tinh Cầu lượt này",
  tarot_safety_ward: "Chặn 1 Bẫy Độc hoặc 1 đòn Quái Vật",
  tarot_liquidation: "Bán nhanh 1 Tinh Cầu thu lại 60% vốn",
  tarot_balanced_dice: "Mỗi viên xúc xắc kế tiếp ra từ 2 đến 5",
  tarot_scholarship: "Thưởng thêm tiền khi trả lời đúng ô Thầy Giáo",
  tarot_start_ticket: "Nhận thêm +25% thưởng khi qua Xuất Phát",
};

const active = {
  remote_upgrade: palette(GOLD, "upgrade", "Nâng Tinh Cầu Lv2", "fire"),
  fate_choice: palette(VIOLET, "star", "Chọn ô sau khi tung"),
  dice_bias: palette(BLUE, "dice", "Điều khiển xúc xắc"),
  weaken_cell_rent: palette(BLUE, "crack", "Giảm tiền thuê ô"),
  rent_shield: palette(BLUE, "shield", "Khiên giảm tiền thuê"),
  push_back_enemy: palette(RED, "speed", "Đẩy lùi đối thủ", "fire"),
  curse_enemy: palette(VIOLET, "crack", "Yểm Lời Nguyền"),
  soul_mark: palette(VIOLET, "star", "Gắn Dấu Ấn Linh Hồn"),
  poison_trap: palette(GREEN, "poison", "Đặt Bẫy Độc"),
  escort_shield: palette(BLUE, "shield", "Bật Khiên Hộ Tống"),
};

const passive = {
  start_bonus_percent: palette(GOLD, "coin"),
  build_discount_percent: palette(GOLD, "upgrade"),
  rent_bonus_percent: palette(GOLD, "coin"),
  rent_discount_percent: palette(BLUE, "shield"),
  touch_tax_percent: palette(VIOLET, "coin"),
  siphon_rent_percent: palette(VIOLET, "coin"),
  revive_cash_percent: palette(GREEN, "upgrade"),
  distill_rage: palette(GOLD, "star", "", "fire"),
  decode_omen: palette(VIOLET, "star"),
  stand_ground: palette(BLUE, "shield"),
};

const neutral = palette(GOLD, "star");

export function abilityVisualProfile(kind, type, variant, config) {
  const key = type === "steal_cash_percent" ? "steal_cash_percent_done" : type;
  const base = (kind === "tarot" ? tarot[key] : active[key]) || neutral;
  const preset = Object.hasOwn(ABILITY_VISUAL_PRESETS, variant) ? ABILITY_VISUAL_PRESETS[variant] : null;
  const vfx = normalizeAbilityVfx(config);
  if (!preset?.color && !vfx) return base;
  return {
    ...base,
    color: vfx?.color ? Number.parseInt(vfx.color.slice(1), 16) : preset?.color ?? base.color,
    burst: preset?.burst ?? base.burst,
    vfx,
    customized: true,
  };
}

export function activeAbilityHasPillar(type) {
  return ["remote_upgrade", "poison_trap", "fate_choice", "dice_bias", "rent_shield", "escort_shield"].includes(type);
}

const effectScale = profile => (profile.vfx?.scale ?? 100) / 100;
const effectDuration = (profile, duration) => Math.round(duration * (profile.vfx?.duration ?? 100) / 100);

export function preloadAbilityImpacts(scene) {
  for (let i = 0; i < 16; i++) {
    const frame = String(i).padStart(2, "0");
    if (!scene.textures.exists(`fx_water4_${frame}`)) {
      scene.load.image(`fx_water4_${frame}`, `/assets/vfx/water/Water4/Png/water400${frame}.png`);
    }
    if (!scene.textures.exists(`fx_flame2_${frame}`)) {
      scene.load.image(`fx_flame2_${frame}`, `/assets/vfx/flame/flame2/png/${frame}.png`);
    }
  }
}

const animation = {
  water: { prefix: "fx_water4_", start: 0, count: 16, fps: 25, repeat: 0 },
  fire: { prefix: "fx_flame2_", start: 0, count: 16, fps: 25, repeat: 0 },
  fireArrow: { prefix: "fire_arrow_", start: 1, count: 8, fps: 22, repeat: -1 },
  waterOrb: { prefix: "water_ball_", start: 1, count: 12, fps: 24, repeat: -1 },
};

// Biểu tượng vector sắc nét cho badge & marker trạng thái trên bàn cờ
function glyph(g, type, s, color) {
  const path = (points, closed = false) => {
    g.beginPath();
    points.forEach(([x, y], i) => i === 0 ? g.moveTo(x * s, y * s) : g.lineTo(x * s, y * s));
    if (closed) g.closePath();
    g.strokePath();
  };
  g.lineStyle(1.9 * s, color, 1).fillStyle(color, 1);
  switch (type) {
    case "shield":
      path([[0, -10], [8, -7], [7, 2], [4, 6], [0, 9], [-4, 6], [-7, 2], [-8, -7]], true);
      path([[-3, 0], [-1, 3], [4, -3]]);
      break;
    case "lock":
      g.beginPath().arc(0, -3 * s, 5 * s, Math.PI, Math.PI * 2).strokePath();
      g.strokeRoundedRect(-7 * s, -3 * s, 14 * s, 12 * s, 3 * s).fillCircle(0, 3 * s, 1.6 * s);
      break;
    case "dice":
      g.strokeRoundedRect(-8 * s, -8 * s, 16 * s, 16 * s, 3 * s);
      for (const d of [-4, 0, 4]) g.fillCircle(d * s, d * s, 1.4 * s);
      break;
    case "speed":
      for (const d of [-9, -2, 5]) path([[d, -6], [d + 6, 0], [d, 6]]);
      break;
    case "coin":
      g.strokeCircle(0, 0, 8.5 * s);
      path([[4, -5], [-3, -5], [-3, 5], [4, 5]]);
      path([[-3, 0], [2, 0]]);
      break;
    case "poison":
      path([[0, -10], [5, -3], [7, 1], [6, 5], [3, 8], [-3, 8], [-6, 5], [-7, 1], [-5, -3]], true);
      g.fillCircle(-2.4 * s, 2 * s, 1.4 * s).fillCircle(2.4 * s, 2 * s, 1.4 * s);
      break;
    case "upgrade":
      path([[-7, 0], [0, -8], [7, 0], [3, 0], [3, 7], [-3, 7], [-3, 0]], true);
      break;
    case "swap":
      path([[-9, -4], [9, -4], [5, -8]]);
      path([[9, 4], [-9, 4], [-5, 8]]);
      break;
    case "crack":
      path([[0, -9], [8, -4], [8, 5], [0, 9], [-8, 5], [-8, -4]], true);
      path([[2, -8], [-3, -1], [2, 2], [-2, 8]]);
      break;
    default:
      path([[0, -10], [3, -3], [9, 0], [3, 3], [0, 10], [-3, 3], [-9, 0], [-3, -3]], true);
  }
}

export default class BoardAbilityVfx {
  constructor(scene) {
    this.scene = scene;
    this.live = new Set();
    this.markers = new Map();
    this._recentBadges = [];
    this.tarot = new BoardTarotVfx(this);
    this.updateMarkers = () => {
      for (const marker of this.markers.values()) {
        const pos = marker.locate();
        marker.node.setVisible(Boolean(pos));
        if (pos) marker.node.setPosition(pos.x, pos.y);
      }
    };
    scene.events.on("update", this.updateMarkers);
  }

  get unit() {
    return this.scene.minRatio || Math.min(this.scene.scale.width / 1920, this.scene.scale.height / 1080);
  }

  cell(index) {
    const cell = index == null ? null : this.scene.boardPath?.[Number(index)];
    return cell ? { x: cell.x * this.scene.scale.width, y: cell.y * this.scene.scale.height } : null;
  }

  user(uid) {
    return uid == null ? null : this.scene._getPlayerPosByUid(uid);
  }

  playerName(uid) {
    if (uid == null) return "";
    const nUid = Number(uid);
    const list = this.scene.gamePlayers || this.players || [];
    const found = list.find(p => Number(p?.user_id) === nUid);
    if (found?.name) return found.name;
    const panel = (this.scene.playerPanels || []).find(p => Number(p?.userId) === nUid);
    return panel?.name || "";
  }

  keep(node) { this.live.add(node); return node; }

  remove(node) {
    if (!node || !this.live.delete(node)) return;
    try { this.scene.tweens.killTweensOf(node); } catch {}
    try { node.destroy(); } catch {}
  }

  destroy() {
    this.scene.events.off("update", this.updateMarkers);
    this._clearActiveTarotShowcase();
    for (const node of [...this.live]) this.remove(node);
    this.markers.clear();
    this._recentBadges = [];
  }

  sprite(family, x, y, width, depth) {
    const { scene } = this;
    const def = animation[family];
    const key = `board_ability_${family}`;
    if (!scene.anims.exists(key)) {
      const frames = [];
      for (let i = def.start; i < def.start + def.count; i++) {
        const texture = `${def.prefix}${String(i).padStart(2, "0")}`;
        if (scene.textures.exists(texture)) frames.push({ key: texture });
      }
      if (frames.length) scene.anims.create({ key, frames, frameRate: def.fps, repeat: def.repeat });
    }
    const first = scene.anims.get(key)?.frames?.[0]?.textureKey;
    if (!first || !scene.textures.exists(first)) return null;
    const sprite = this.keep(scene.add.sprite(x, y, first).setDepth(depth));
    return sprite.setScale(width / Math.max(1, sprite.width)).play(key);
  }

  /** Vòng ma pháp đồng tâm isometric tinh xảo (Canvas2D HiDPI, ADD) */
  rune(pos, profile, size = 1) {
    if (!pos) return;
    const { scene, unit: s } = this;
    const runeKey = getVfxMagicRuneTex(scene);
    const orbKey = getVfxSoftOrbTex(scene);
    const baseW = 112 * size * s * effectScale(profile);
    const baseH = baseW * 0.50;

    const glow = this.keep(
      scene.add.image(pos.x, pos.y + 4 * s, orbKey)
        .setDisplaySize(baseW * 1.15, baseH * 1.25)
        .setTint(profile.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(8.8)
        .setAlpha(0.55)
    );
    const gSx = glow.scaleX, gSy = glow.scaleY;
    glow.setScale(gSx * 0.45, gSy * 0.45);
    scene.tweens.add({
      targets: glow, scaleX: gSx * 1.35, scaleY: gSy * 1.35, alpha: 0,
      duration: effectDuration(profile, 680), ease: "Quad.easeOut", onComplete: () => this.remove(glow),
    });

    const ring = this.keep(
      scene.add.image(pos.x, pos.y + 4 * s, runeKey)
        .setDisplaySize(baseW, baseH)
        .setTint(profile.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(9.2)
        .setAlpha(0.95)
    );
    const rSx = ring.scaleX, rSy = ring.scaleY;
    ring.setScale(rSx * 0.42, rSy * 0.42);
    scene.tweens.add({
      targets: ring,
      scaleX: rSx * 1.36,
      scaleY: rSy * 1.36,
      alpha: 0,
      duration: effectDuration(profile, 720),
      ease: "Quad.easeOut",
      onComplete: () => this.remove(ring),
    });
  }

  /** Vòng khóa mục tiêu 4 góc xoay rõ nét giúp người chơi quan sát lập tức AI / Ô NÀO bị nhắm trúng */
  reticle(pos, profile, duration = 640) {
    if (!pos) return;
    const { scene, unit: s } = this;
    const key = getVfxReticleTex(scene);
    const w = 104 * s;
    const h = 54 * s;
    const lock = this.keep(
      scene.add.image(pos.x, pos.y + 2 * s, key)
        .setDisplaySize(w, h)
        .setTint(profile.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(11.5)
        .setAlpha(0)
    );
    const sx = lock.scaleX, sy = lock.scaleY;
    lock.setScale(sx * 1.55, sy * 1.55);

    scene.tweens.add({
      targets: lock,
      alpha: 0.96,
      scaleX: sx * 0.96,
      scaleY: sy * 0.96,
      duration: 210,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!lock?.active) return;
        scene.tweens.add({
          targets: lock,
          scaleX: sx * 1.18,
          scaleY: sy * 1.18,
          alpha: 0,
          duration: Math.max(240, duration - 210),
          delay: 120,
          ease: "Cubic.easeIn",
          onComplete: () => this.remove(lock),
        });
      },
    });
  }

  /** Cột ánh sáng năng lượng mềm khối (dùng cho bộc phát Nộ, nhân thuế, nâng cấp Tinh Cầu, phá nhà) */
  pillar(pos, profile, { heightScale = 1, widthScale = 1, duration = 660 } = {}) {
    if (!pos) return;
    const { scene } = this;
    const s = this.unit * effectScale(profile);
    const pillarKey = getVfxVolumetricPillarTex(scene, "white");
    const starKey = getVfxStar4Tex(scene);
    const pw = 112 * widthScale * s;
    const ph = 240 * heightScale * s;

    const beam = this.keep(
      scene.add.image(pos.x, pos.y + 12 * s, pillarKey)
        .setOrigin(0.5, 1)
        .setDisplaySize(pw, ph)
        .setTint(profile.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(10.5)
        .setAlpha(0)
    );
    const bSx = beam.scaleX, bSy = beam.scaleY;
    beam.setScale(bSx * 0.28, bSy * 0.88);

    const core = this.keep(
      scene.add.image(pos.x, pos.y + 10 * s, pillarKey)
        .setOrigin(0.5, 1)
        .setDisplaySize(pw * 0.42, ph * 0.96)
        .setTint(0xffffff)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(10.8)
        .setAlpha(0)
    );
    const cSx = core.scaleX, cSy = core.scaleY;
    core.setScale(cSx * 0.25, cSy * 0.88);

    scene.tweens.add({
      targets: beam,
      alpha: 0.90,
      scaleX: bSx * 1.15,
      scaleY: bSy,
      duration: 140,
      ease: "Cubic.easeOut",
      onComplete: () => {
        if (!beam?.active) return;
        scene.tweens.add({
          targets: beam,
          alpha: 0,
          scaleX: bSx * 0.48,
          duration: effectDuration(profile, Math.max(260, duration - 140)),
          delay: 90,
          ease: "Sine.easeIn",
          onComplete: () => this.remove(beam),
        });
      },
    });
    scene.tweens.add({
      targets: core,
      alpha: 0.82,
      scaleX: cSx * 1.05,
      scaleY: cSy,
      duration: 120,
      ease: "Cubic.easeOut",
      onComplete: () => {
        if (!core?.active) return;
        scene.tweens.add({
          targets: core,
          alpha: 0,
          scaleX: cSx * 0.25,
          duration: effectDuration(profile, Math.max(220, duration - 180)),
          delay: 70,
          ease: "Sine.easeIn",
          onComplete: () => this.remove(core),
        });
      },
    });

    // Hạt sao bay dọc theo thân cột sáng
    for (let i = 0; i < 6; i++) {
      const px = pos.x + Phaser.Math.FloatBetween(-26, 26) * widthScale * s;
      const py = pos.y + Phaser.Math.FloatBetween(-10, 6) * s;
      const sz = Phaser.Math.FloatBetween(12, 20) * s;
      const mote = this.keep(
        scene.add.image(px, py, starKey)
          .setDisplaySize(sz, sz)
          .setTint(i % 2 === 0 ? 0xffffff : profile.color)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(12.2)
          .setAlpha(0.95)
      );
      scene.tweens.add({
        targets: mote,
        y: py - Phaser.Math.FloatBetween(90, 175) * heightScale * s,
        x: px + Phaser.Math.FloatBetween(-14, 14) * s,
        angle: 110,
        alpha: 0,
        duration: 480 + i * 55,
        delay: i * 32,
        ease: "Cubic.easeOut",
        onComplete: () => this.remove(mote),
      });
    }
  }

  /** Vòm khiên năng lượng pha lê 3D (thay thế hình ellipse dây cũ) */
  crystalDome(pos, profile, duration = 880) {
    if (!pos) return;
    const { scene } = this;
    const s = this.unit * effectScale(profile);
    const domeKey = getVfxCrystalDomeTex(scene);
    const starKey = getVfxStar4Tex(scene);
    const dSize = 104 * s;
    const domeY = pos.y - 34 * s;

    const dome = this.keep(
      scene.add.image(pos.x, domeY, domeKey)
        .setDisplaySize(dSize, dSize * 1.06)
        .setTint(profile.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(12.5)
        .setAlpha(0)
    );
    const dSx = dome.scaleX, dSy = dome.scaleY;
    dome.setScale(dSx * 0.35, dSy * 0.35);

    const iconG = this.keep(
      scene.add.graphics().setPosition(pos.x, domeY).setDepth(13).setAlpha(0).setScale(0.6)
    );
    glyph(iconG, "shield", 1.55 * s, 0xecfeff);

    scene.tweens.add({
      targets: dome,
      alpha: 0.92,
      scaleX: dSx * 1.06,
      scaleY: dSy * 1.06,
      duration: 240,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!dome?.active) return;
        scene.tweens.add({
          targets: dome,
          scaleX: dSx * 1.18,
          scaleY: dSy * 1.18,
          alpha: 0,
          duration: effectDuration(profile, Math.max(280, duration - 240)),
          delay: 240,
          ease: "Sine.easeIn",
          onComplete: () => this.remove(dome),
        });
      },
    });
    scene.tweens.add({
      targets: iconG,
      alpha: 0.95,
      scaleX: 1,
      scaleY: 1,
      duration: 220,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!iconG?.active) return;
        scene.tweens.add({
          targets: iconG,
          y: domeY - 12 * s,
          alpha: 0,
          duration: 320,
          delay: 280,
          ease: "Sine.easeIn",
          onComplete: () => this.remove(iconG),
        });
      },
    });

    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const sx = pos.x + Math.cos(a) * 38 * s;
      const sy = domeY + Math.sin(a) * 34 * s;
      const st = this.keep(
        scene.add.image(sx, sy, starKey)
          .setDisplaySize(16 * s, 16 * s)
          .setTint(0xe0fcff)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(13.2)
          .setAlpha(0)
      );
      scene.tweens.add({
        targets: st,
        alpha: { from: 0, to: 0.95 },
        y: sy - 16 * s,
        angle: 90,
        duration: 360,
        delay: 80 + i * 50,
        yoyo: true,
        ease: "Sine.easeInOut",
        onComplete: () => this.remove(st),
      });
    }
  }

  /** Tia sét nối năng lượng phân nhánh giữa người tung & mục tiêu */
  lightningArc(from, to, profile, duration = 340) {
    if (!from || !to) return;
    const { scene, unit: s } = this;
    const g = this.keep(scene.add.graphics().setDepth(15).setBlendMode(Phaser.BlendModes.ADD));
    const draw = () => {
      if (!g?.active) return;
      g.clear();
      drawForkedLightning(g, from.x, from.y - 26 * s, to.x, to.y - 22 * s, {
        S: s,
        spread: 32,
        steps: 4,
        outerColor: profile.color,
        midColor: profile.color,
        coreColor: 0xfffef2,
        thickness: 0.9,
        branches: 2,
      });
    };
    draw();
    const ev = scene.time.addEvent({ delay: 65, repeat: 3, callback: draw });
    scene.tweens.add({
      targets: g,
      alpha: 0,
      duration,
      ease: "Cubic.easeOut",
      onComplete: () => {
        try { ev?.destroy(); } catch {}
        this.remove(g);
      },
    });
  }

  /** Nhãn nổi HiDPI rõ nét, tự chống chồng chéo khi nhiều hiệu ứng nổ cùng vị trí */
  badge(pos, profile, label) {
    if (!pos || !label) return;
    const { scene, unit: s } = this;
    const now = Date.now();
    this._recentBadges = this._recentBadges.filter(b => now - b.t < 1250);

    const title = scene.add.text(0, 0, String(label), {
      fontFamily: "Signika, Arial, sans-serif",
      fontSize: `${Math.max(12.5, Math.round(17.5 * s))}px`,
      fontStyle: "bold",
      color: "#fffbf0",
      stroke: "#041024",
      strokeThickness: Math.max(2.5, 3 * s),
      resolution: 2,
    }).setOrigin(0, 0.5);

    const iconPad = 32 * s;
    const padRight = 14 * s;
    const w = Math.round(Math.max(88 * s, iconPad + title.width + padRight));
    const h = Math.round(Math.max(30 * s, title.height + 12 * s));

    const x = Math.min(scene.scale.width - w / 2 - 8, Math.max(w / 2 + 8, pos.x));
    let y = Math.max(96 * s, pos.y - 114 * s);

    // Chống đè nhau nếu cùng khu vực vừa có badge
    for (const prev of this._recentBadges) {
      if (Math.abs(prev.x - x) < 110 * s && Math.abs(prev.y - y) < 34 * s) {
        y = Math.max(84 * s, prev.y - 38 * s);
      }
    }
    this._recentBadges.push({ x, y, t: now });

    const pillSpec = getVfxPillBadgeTex(scene, w, h, profile.color);
    const group = this.keep(scene.add.container(x, y + 10 * s).setDepth(95).setAlpha(0).setScale(0.84));
    const bgImg = scene.add.image(0, 0, pillSpec.key).setDisplaySize(pillSpec.w, pillSpec.h);
    const icon = scene.add.graphics().setPosition(-w / 2 + 18 * s, 0);
    glyph(icon, profile.glyph, 0.78 * s, profile.color);
    title.setPosition(-w / 2 + iconPad, 0);

    group.add([bgImg, icon, title]);

    scene.tweens.add({
      targets: group,
      y,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 180,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!group?.active) return;
        scene.tweens.add({
          targets: group,
          y: y - 16 * s,
          alpha: 0,
          duration: 300,
          delay: 1420,
          ease: "Sine.easeIn",
          onComplete: () => this.remove(group),
        });
      },
    });
  }

  /** Vụ nổ tác động tại điểm đích (vòng ma pháp + sóng xung kích + khiên/cột sáng + sao lấp lánh + badge) */
  hit(pos, profile, label = profile.label, opts = {}) {
    if (!pos) return;
    const { scene } = this;
    const s = this.unit * effectScale(profile);
    const starKey = getVfxStar4Tex(scene);
    const impact = profile.vfx?.impact || "auto";

    if (impact === "auto" || impact === "rune") this.rune(pos, profile, opts.runeSize || 1.08);
    if (impact === "pillar" || (impact === "auto" && opts.pillar)) {
      this.pillar(pos, profile, { heightScale: 0.92, widthScale: 0.88, duration: 640 });
    }
    if (impact === "auto" || impact === "pulse") {
      const ringW = 136 * s;
      const shock = this.keep(
        scene.add.image(pos.x, pos.y + 2 * s, getVfxShockRingTex(scene))
          .setDisplaySize(ringW, ringW * 0.52)
          .setTint(profile.color)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(10.2)
          .setAlpha(0.95)
      );
      const { scaleX, scaleY } = shock;
      shock.setScale(scaleX * 0.28, scaleY * 0.28);
      scene.tweens.add({
        targets: shock,
        scaleX: scaleX * 1.48,
        scaleY: scaleY * 1.48,
        alpha: 0,
        duration: effectDuration(profile, 460),
        ease: "Cubic.easeOut",
        onComplete: () => this.remove(shock),
      });
    }

    const effect = this.sprite(profile.burst, pos.x, pos.y - 18 * s, 164 * s, 10.6);
    if (effect) {
      if (profile.burst === "water" && profile.color !== BLUE) effect.setTintFill(profile.color);
      else effect.setTint(profile.color);
      effect.setAlpha(0.84);
      effect.anims.timeScale = 100 / (profile.vfx?.duration ?? 100);
      effect.once("animationcomplete", () => this.remove(effect));
    }

    if (impact === "dome" || profile.glyph === "shield") {
      this.crystalDome(pos, profile, 840);
    }

    if (["dice", "lock", "poison", "upgrade", "swap", "star", "crack"].includes(profile.glyph)) {
      const y = pos.y - 50 * s;
      const seal = this.keep(scene.add.graphics().setPosition(pos.x, y + 12 * s).setDepth(14).setScale(0.45));
      seal.fillStyle(0x071830, 0.92).fillCircle(0, 0, 18 * s);
      seal.lineStyle(2 * s, profile.color, 0.98).strokeCircle(0, 0, 18 * s);
      glyph(seal, profile.glyph, 1.05 * s, profile.color);
      scene.tweens.add({
        targets: seal,
        y,
        scale: 1.15,
        duration: 210,
        ease: "Back.Out",
        onComplete: () => {
          if (!seal?.active) return;
          scene.tweens.add({
            targets: seal,
            y: y - 22 * s,
            alpha: 0,
            duration: 360,
            delay: 240,
            onComplete: () => this.remove(seal),
          });
        },
      });
    }

    // Tia sao tỏa ra từ điểm tác động hoặc mảnh vỡ khi giải tỏa.
    const isShard = profile.shards;
    const count = profile.vfx?.particles ?? 8;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + (Math.random() - 0.5) * 0.25;
      const dist = (54 + Math.random() * 26) * s;
      const col = i % 2 === 0 ? 0xfff8dc : profile.color;
      if (isShard) {
        const tri = this.keep(
          scene.add.triangle(pos.x, pos.y - 18 * s, 0, 0, 12 * s, -5 * s, 5 * s, 11 * s, col, 0.95)
            .setDepth(12.5).setAngle(i * 45)
        );
        scene.tweens.add({
          targets: tri,
          x: pos.x + Math.cos(a) * dist * 1.15,
          y: pos.y - 18 * s + Math.sin(a) * dist * 0.72,
          angle: i * 110 + 180,
          alpha: 0,
          duration: effectDuration(profile, 480 + i * 24),
          ease: "Cubic.easeOut",
          onComplete: () => this.remove(tri),
        });
      } else {
        const sz = (14 + (i % 3) * 4) * s;
        const star = this.keep(
          scene.add.image(pos.x, pos.y - 14 * s, starKey)
            .setDisplaySize(sz, sz)
            .setTint(col)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(12.5)
        );
        scene.tweens.add({
          targets: star,
          x: pos.x + Math.cos(a) * dist,
          y: pos.y - 16 * s + Math.sin(a) * dist * 0.66,
          angle: 135,
          alpha: 0,
          duration: effectDuration(profile, 460 + i * 24),
          ease: "Cubic.easeOut",
          onComplete: () => this.remove(star),
        });
      }
    }

    if (label) this.badge(pos, profile, label);
  }

  /**
   * Luồng năng lượng vòng cung Bezier phát sáng nối từ người dùng → mục tiêu
   * kèm vòng khóa mục tiêu ở đích và vệt sao đuổi theo.
   */
  travel(from, target, profile, label = profile.label, onImpact, opts = {}) {
    if (!target) return;
    const impact = () => {
      onImpact?.();
      if (opts.lightning && from) this.lightningArc(from, target, profile, 320);
      this.hit(target, profile, label, opts);
    };
    if (!from || Math.hypot(target.x - from.x, target.y - from.y) < 22 * this.unit) {
      this.reticle(target, profile, 420);
      impact();
      return;
    }

    const { scene, unit: s } = this;
    const fire = profile.burst === "fire";
    const startX = from.x;
    const startY = from.y - 24 * s;
    const endX = target.x;
    const endY = target.y - 18 * s;

    this.rune(from, profile, 0.78);
    this.reticle(target, profile, 560);

    const orbKey = getVfxSoftOrbTex(scene);
    const starKey = getVfxStar4Tex(scene);
    const headGlow = this.keep(
      scene.add.image(startX, startY, orbKey)
        .setDisplaySize(54 * s, 54 * s)
        .setTint(profile.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(14.2)
        .setAlpha(0.92)
    );
    const bolt = this.sprite(fire ? "fireArrow" : "waterOrb", startX, startY, 62 * s, 14.5);
    if (bolt) bolt.setTint(profile.color).setAlpha(0.95);

    const trail = this.keep(scene.add.graphics().setDepth(13.5).setBlendMode(Phaser.BlendModes.ADD));
    const history = [];

    const ctrlX = (startX + endX) * 0.5;
    const ctrlY = Math.min(startY, endY) - Math.min(130 * s, Math.max(58 * s, Math.hypot(endX - startX, endY - startY) * 0.24));
    const state = { t: 0 };
    let sparkTick = 0;

    scene.tweens.add({
      targets: state,
      t: 1,
      duration: 430,
      ease: "Sine.easeInOut",
      onUpdate: () => {
        const t = state.t;
        const u = 1 - t;
        const px = u * u * startX + 2 * u * t * ctrlX + t * t * endX;
        const py = u * u * startY + 2 * u * t * ctrlY + t * t * endY;

        headGlow.setPosition(px, py);
        if (bolt?.active) {
          const prev = history[history.length - 1];
          bolt.setPosition(px, py);
          if (fire && prev) bolt.setRotation(Math.atan2(py - prev.y, px - prev.x) + Math.PI);
        }

        history.push({ x: px, y: py });
        if (history.length > 13) history.shift();

        trail.clear();
        for (let i = 1; i < history.length; i++) {
          const frac = i / history.length;
          const p0 = history[i - 1], p1 = history[i];
          trail.lineStyle(12 * s * frac, profile.color, 0.26 * frac).lineBetween(p0.x, p0.y, p1.x, p1.y);
          trail.lineStyle(5 * s * frac, profile.color, 0.65 * frac).lineBetween(p0.x, p0.y, p1.x, p1.y);
          trail.lineStyle(2 * s * frac, 0xfffef5, 0.92 * frac).lineBetween(p0.x, p0.y, p1.x, p1.y);
        }

        sparkTick++;
        if (sparkTick % 3 === 0) {
          const sz = Phaser.Math.FloatBetween(11, 17) * s;
          const sp = this.keep(
            scene.add.image(px + Phaser.Math.FloatBetween(-6, 6) * s, py + Phaser.Math.FloatBetween(-6, 6) * s, starKey)
              .setDisplaySize(sz, sz)
              .setTint(sparkTick % 6 === 0 ? 0xffffff : profile.color)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setDepth(13.8)
              .setAlpha(0.85)
          );
          scene.tweens.add({
            targets: sp,
            y: sp.y - 16 * s,
            alpha: 0,
            angle: 90,
            duration: 280,
            ease: "Quad.easeOut",
            onComplete: () => this.remove(sp),
          });
        }
      },
      onComplete: () => {
        this.remove(headGlow);
        if (bolt) this.remove(bolt);
        this.remove(trail);
        impact();
      },
    });
  }

  /**
   * Ruy-băng thông báo Chiêu Nộ đồng bộ phong cách game:
   * hiển thị rõ AI DÙNG + TÊN CHIÊU + TÁC ĐỘNG CỤ THỂ LÊN MỤC TIÊU.
   */
  announce({ kind, title, name, detail, icon, profile }) {
    if (!title) return;
    const { scene, unit: s } = this;
    this.remove(this.banner);

    const y = Math.round(166 * s);
    const w = Math.round(Math.min(590 * s, scene.scale.width - 28));
    const h = Math.round(detail ? 92 * s : 78 * s);
    const ribbonSpec = getVfxRibbonBannerTex(scene, w, h, profile.color);

    const group = this.keep(scene.add.container(scene.scale.width / 2, y - 12 * s).setDepth(178).setAlpha(0));
    this.banner = group;

    const bgImg = scene.add.image(0, 0, ribbonSpec.key).setDisplaySize(ribbonSpec.w, ribbonSpec.h);

    // Huy hiệu icon kỹ năng lồng trong vòng tròn kim loại phát sáng bên trái
    const orbKey = getVfxSoftOrbTex(scene);
    const ix = -w * 0.30;
    const iconHalo = scene.add.image(ix, 0, orbKey)
      .setDisplaySize(76 * s, 76 * s)
      .setTint(profile.color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.75);
    const iconFrame = scene.add.graphics().setPosition(ix, 0);
    iconFrame.fillStyle(0x071832, 0.94).fillCircle(0, 0, 27 * s);
    iconFrame.lineStyle(2.4 * s, profile.color, 1).strokeCircle(0, 0, 27 * s);
    iconFrame.lineStyle(1.2 * s, 0xfff8d6, 0.85).strokeCircle(0, 0, 24 * s);

    let emblem;
    if (scene.textures.exists(icon || "")) {
      emblem = scene.add.image(ix, 0, icon);
      emblem.setScale(Math.min(40 * s / Math.max(1, emblem.width), 40 * s / Math.max(1, emblem.height)));
    } else {
      emblem = scene.add.graphics().setPosition(ix, 0);
      glyph(emblem, profile.glyph, 1.45 * s, profile.color);
    }

    const tx = ix + 40 * s;
    const maxW = w * 0.68 - 46 * s;
    const makeLine = (value, cy, size, color, stroke = "#041026") => {
      const text = scene.add.text(tx, cy * s, String(value || ""), {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: `${Math.max(11, Math.round(size * s))}px`,
        fontStyle: "bold",
        color,
        stroke,
        strokeThickness: Math.max(2, Math.round(3 * s)),
        resolution: 2,
      }).setOrigin(0, 0.5);
      if (text.width > maxW) text.setScale(maxW / Math.max(1, text.width), 1);
      return text;
    };

    const accentHexStr = `#${(profile.color || GOLD).toString(16).padStart(6, "0")}`;
    const topLabel = name ? `${kind}  •  ${name}` : kind;
    const children = [
      bgImg,
      iconHalo,
      iconFrame,
      emblem,
      makeLine(topLabel, detail ? -25 : -19, 13.5, accentHexStr),
      makeLine(String(title).toUpperCase(), detail ? -1 : 7, 23, "#fff8d6", "#2b1200"),
    ];
    if (detail) {
      children.push(makeLine(detail, 24, 14.5, "#bae6fd"));
    }

    group.add(children);

    scene.tweens.add({
      targets: group,
      y,
      alpha: 1,
      duration: 210,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!group?.active) return;
        scene.tweens.add({
          targets: group,
          alpha: 0,
          y: y - 10 * s,
          duration: 260,
          delay: 1380,
          ease: "Sine.easeIn",
          onComplete: () => this.remove(group),
        });
      },
    });
  }

  _ensureTarotShowcaseTextures() {
    const { scene } = this;
    const raysKey = "vfx_tarot_showcase_rays_v2";
    if (!scene.textures.exists(raysKey)) {
      const sz = 380, cx = sz / 2, cy = sz / 2;
      const cTex = scene.textures.createCanvas(raysKey, sz, sz);
      const ctx = cTex.getContext();
      const rg = ctx.createRadialGradient(cx, cy, 14, cx, cy, sz * 0.48);
      rg.addColorStop(0.0, "rgba(255, 252, 224, 0.94)");
      rg.addColorStop(0.35, "rgba(255, 212, 92, 0.54)");
      rg.addColorStop(0.70, "rgba(255, 170, 44, 0.16)");
      rg.addColorStop(1.0, "rgba(255, 170, 44, 0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, sz, sz);

      const rayCount = 14;
      for (let i = 0; i < rayCount; i++) {
        const a = (i * Math.PI * 2) / rayCount;
        const spread = 0.10;
        const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, sz * 0.49);
        g.addColorStop(0, "rgba(255, 252, 226, 0.56)");
        g.addColorStop(0.6, "rgba(255, 218, 108, 0.18)");
        g.addColorStop(1, "rgba(255, 218, 108, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, sz * 0.49, a - spread, a + spread);
        ctx.closePath();
        ctx.fill();
      }
      cTex.refresh();
    }
    return { raysKey, starKey: getVfxStar4Tex(scene) };
  }

  _clearActiveTarotShowcase() {
    if (this._tarotShowcaseTimer) {
      try { this._tarotShowcaseTimer.remove(false); } catch {}
      this._tarotShowcaseTimer = null;
    }
    if (this._tarotShowcaseObjs) {
      this._tarotShowcaseObjs.forEach((o) => {
        try { this.scene.tweens.killTweensOf(o); this.remove(o); } catch {}
      });
      this._tarotShowcaseObjs = null;
    }
  }

  tarotUsed(data) {
    const { scene, unit: s } = this;
    const panel = scene.playerPanels?.find(p => Number(p.userId) === Number(data.user_id));
    const slot = panel?.tarotSlots?.find(sl => Number(sl.tarotId) === Number(data.tarot_id));
    const equippedKey = slot?.icon?.texture?.key;
    const tid = Number(data.tarot_id || 0);
    const lv = Number(data.tarot_level || 1);
    const art = lv >= 2 ? data.art_lv2 : data.art_lv1;
    const levelKey = tarotLevelKey(tid, lv, true, data);
    const preferredKey = (equippedKey && equippedKey !== "tarot_slot_empty" && scene.textures.exists(equippedKey))
      ? equippedKey
      : (scene.textures.exists(levelKey)
        ? levelKey
        : (!art && scene.textures.exists(`tarot_${tid}`) ? `tarot_${tid}` : levelKey));

    const rawEffect = data.effect_type;
    const effect = rawEffect === "steal_cash_percent" ? "steal_cash_percent_done" : rawEffect;
    const profile = abilityVisualProfile("tarot", effect, data.fx_type, data.fx_config);
    if (profile.customized) this.hit(this.user(data.user_id), profile, "");
    const effectHint = TAROT_EFFECT_HINTS[rawEffect] || TAROT_EFFECT_HINTS[effect] || profile.label || "";

    const playShowcase = (cardTexKey) => {
      if (!scene?.sys?.isActive?.()) return;
      this._clearActiveTarotShowcase();

      const { width, height } = scene.scale;
      const cx = width * 0.5;
      const cy = height * 0.36;
      const D = 242;
      const objs = [];
      const track = (o) => { objs.push(o); return this.keep(o); };
      this._tarotShowcaseObjs = objs;

      const { raysKey, starKey } = this._ensureTarotShowcaseTextures();
      const orbKey = getVfxSoftOrbTex(scene);
      const ringKey = getVfxShockRingTex(scene);
      const isMe = Number(data.user_id) === Number(scene._myUserId?.());
      const accentColor = profile.color || GOLD;

      // 1) Phủ tối rất nhẹ (0.28) để người chơi vẫn quan sát rõ diễn biến hiệu ứng trên bàn cờ phía dưới
      const dim = track(
        scene.add.rectangle(cx, height * 0.5, width + 8, height + 8, 0x040b1c, 0.28)
          .setDepth(D).setAlpha(0)
      );
      scene.tweens.add({ targets: dim, alpha: 1, duration: 150, ease: "Quad.easeOut" });

      // 2) Quầng tia sáng xoay + hào quang mềm phía sau lá bài
      const raysSize = Math.round(330 * s);
      const rays = track(
        scene.add.image(cx, cy, raysKey)
          .setDisplaySize(raysSize, raysSize)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setTint(accentColor)
          .setDepth(D + 1)
          .setAlpha(0)
      );
      const raysBaseSx = rays.scaleX, raysBaseSy = rays.scaleY;
      rays.setScale(raysBaseSx * 0.35, raysBaseSy * 0.35);
      scene.tweens.add({
        targets: rays, alpha: 0.90, scaleX: raysBaseSx, scaleY: raysBaseSy,
        duration: 240, ease: "Back.easeOut",
      });
      scene.tweens.add({ targets: rays, angle: 56, duration: 1300, ease: "Linear" });

      // 3) Khung lá bài phóng gọn phía trên trung tâm để chừa tầm nhìn rộng cho bàn cờ
      const cardH = Math.round(216 * s);
      const cardW = Math.round(cardH * 0.72);
      const cardContainer = track(scene.add.container(cx, cy).setDepth(D + 3).setScale(0.28).setAlpha(0));

      const cardAura = scene.add.image(0, 0, orbKey)
        .setDisplaySize(cardW * 1.65, cardH * 1.48)
        .setTint(accentColor)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.75);
      const rimG = scene.add.graphics();
      rimG.lineStyle(3.2 * s, 0xfff2b2, 0.96);
      rimG.strokeRoundedRect(-cardW / 2 - 3 * s, -cardH / 2 - 3 * s, cardW + 6 * s, cardH + 6 * s, 14 * s);
      cardContainer.add([cardAura, rimG]);

      if (cardTexKey && scene.textures.exists(cardTexKey)) {
        const cardImg = scene.add.image(0, 0, cardTexKey).setOrigin(0.5);
        const sc = Math.min(cardW / Math.max(1, cardImg.width), cardH / Math.max(1, cardImg.height));
        cardImg.setScale(sc);
        cardContainer.add(cardImg);
      } else {
        const fallbackG = scene.add.graphics();
        fallbackG.fillStyle(0x0c2142, 0.96);
        fallbackG.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 12 * s);
        const fallbackTxt = scene.add.text(0, 0, String(data.tarot_name || "THẺ BÀI"), {
          fontFamily: "Signika", fontSize: `${Math.round(20 * s)}px`, fontStyle: "bold", color: "#ffe066",
          align: "center", wordWrap: { width: cardW - 18 * s },
        }).setOrigin(0.5);
        cardContainer.add([fallbackG, fallbackTxt]);
      }

      // Vệt sáng chéo quét ngang mặt lá bài
      const sheen = scene.add.rectangle(-cardW * 0.75, 0, 28 * s, cardH * 1.35, 0xffffff, 0.45)
        .setAngle(20).setBlendMode(Phaser.BlendModes.ADD);
      cardContainer.add(sheen);
      scene.tweens.add({
        targets: sheen,
        x: cardW * 0.85,
        alpha: { from: 0.50, to: 0 },
        delay: 200,
        duration: 460,
        ease: "Cubic.easeOut",
      });

      scene.tweens.add({
        targets: cardContainer,
        scaleX: 1, scaleY: 1, alpha: 1, duration: 260, ease: "Back.easeOut",
        onComplete: () => {
          if (!cardContainer?.active) return;
          scene.tweens.add({
            targets: cardContainer,
            scaleX: 1.035, scaleY: 1.035, duration: 360, yoyo: true, ease: "Sine.easeInOut",
          });
        },
      });

      // 4) Ruy-băng thông tin 2 dòng dưới lá bài: TÊN NGƯỜI KÍCH HOẠT + MÔ TẢ TÁC ĐỘNG DỄ HIỂU
      const casterName = data.name || (isMe ? "Bạn" : "Đối thủ");
      const titleStr = `${casterName}  •  ${String(data.tarot_name || "THẺ BÀI").toUpperCase()}`;
      const ribbonY = Math.round(cy + cardH / 2 + 44 * s);
      const ribbonW = Math.round(Math.min(width * 0.82, Math.max(460 * s, titleStr.length * 13 * s + 130 * s)));
      const ribbonH = Math.round(effectHint ? 66 * s : 44 * s);
      const ribbonSpec = getVfxRibbonBannerTex(scene, ribbonW, ribbonH, isMe ? GOLD : accentColor);

      const ribbonImg = track(
        scene.add.image(cx, ribbonY, ribbonSpec.key)
          .setDisplaySize(ribbonSpec.w, ribbonSpec.h)
          .setDepth(D + 4)
          .setAlpha(0)
      );
      const titleTxt = track(
        scene.add.text(cx, effectHint ? ribbonY - 12 * s : ribbonY, titleStr, {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: `${Math.max(15, Math.round(18 * s))}px`,
          fontStyle: "bold",
          color: isMe ? "#fff4b8" : "#c7f2ff",
          stroke: "#061124",
          strokeThickness: Math.max(3, Math.round(3.6 * s)),
          resolution: 2,
        }).setOrigin(0.5).setDepth(D + 5).setAlpha(0)
      );
      const hintTargets = [ribbonImg, titleTxt];
      if (effectHint) {
        const hintTxt = track(
          scene.add.text(cx, ribbonY + 14 * s, effectHint, {
            fontFamily: "Signika, Arial, sans-serif",
            fontSize: `${Math.max(13, Math.round(14.5 * s))}px`,
            fontStyle: "bold",
            color: "#e2f6ff",
            stroke: "#041024",
            strokeThickness: Math.max(2, Math.round(2.8 * s)),
            resolution: 2,
          }).setOrigin(0.5).setDepth(D + 5).setAlpha(0)
        );
        hintTargets.push(hintTxt);
      }
      scene.tweens.add({ targets: hintTargets, alpha: 1, duration: 220, delay: 80, ease: "Quad.easeOut" });

      // 5) 8 ngôi sao 4 cánh lấp lánh quanh viền lá bài
      const starPts = [
        [-0.56, -0.44, 1.0], [0.58, -0.38, 0.9], [-0.62, 0.08, 0.85], [0.60, 0.14, 1.05],
        [-0.48, 0.48, 0.8], [0.50, 0.46, 0.95], [0.02, -0.58, 1.1], [-0.18, 0.56, 0.75],
      ];
      starPts.forEach(([fx, fy, scMul], idx) => {
        const sx = cx + fx * cardW;
        const sy = cy + fy * cardH;
        const starImg = track(
          scene.add.image(sx, sy, starKey)
            .setDisplaySize(28 * s * scMul, 28 * s * scMul)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(D + 5)
            .setAlpha(0)
        );
        const sBaseX = starImg.scaleX, sBaseY = starImg.scaleY;
        starImg.setScale(sBaseX * 0.2, sBaseY * 0.2);
        scene.tweens.add({
          targets: starImg,
          alpha: { from: 0, to: 0.96 },
          scaleX: sBaseX,
          scaleY: sBaseY,
          angle: 90,
          delay: 100 + idx * 45,
          duration: 320,
          yoyo: true,
          repeat: 1,
          ease: "Sine.easeInOut",
        });
      });

      // 6) Pha bung nổ ánh sáng (~0.84s) + bắn luồng năng lượng về phía người kích hoạt trên bàn cờ
      this._tarotShowcaseTimer = scene.time.delayedCall(840, () => {
        if (!scene?.sys?.isActive?.()) return;

        const ring = track(
          scene.add.image(cx, cy, ringKey)
            .setDisplaySize(160 * s, 160 * s)
            .setTint(accentColor)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(D + 6)
            .setAlpha(0.95)
        );
        const rBaseSx = ring.scaleX, rBaseSy = ring.scaleY;
        ring.setScale(rBaseSx * 0.3, rBaseSy * 0.3);
        scene.tweens.add({
          targets: ring,
          scaleX: rBaseSx * 2.5,
          scaleY: rBaseSy * 2.5,
          alpha: 0,
          duration: 360,
          ease: "Cubic.easeOut",
        });

        // 12 tia sao bung tỏa 360°
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI * 2) / 12 + (Math.random() - 0.5) * 0.22;
          const dist = (115 + Math.random() * 85) * s;
          const sp = track(
            scene.add.image(cx, cy, starKey)
              .setDisplaySize(24 * s, 24 * s)
              .setTint(i % 2 === 0 ? 0xffffff : accentColor)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setDepth(D + 6)
          );
          const spSx = sp.scaleX, spSy = sp.scaleY;
          scene.tweens.add({
            targets: sp,
            x: cx + Math.cos(ang) * dist,
            y: cy + Math.sin(ang) * dist,
            scaleX: spSx * 0.15,
            scaleY: spSy * 0.15,
            alpha: 0,
            angle: 180,
            duration: 380 + Math.random() * 140,
            ease: "Cubic.easeOut",
          });
        }

        // Luồng năng lượng dẫn mắt từ lá bài đang tan → nhân vật người kích hoạt trên bàn cờ
        const casterPos = this.user(data.user_id);
        if (casterPos) {
          this.travel({ x: cx, y: cy }, casterPos, profile, "", null, { runeSize: 0.9 });
        }

        scene.tweens.add({
          targets: cardContainer,
          scaleX: 1.22,
          scaleY: 1.22,
          alpha: 0,
          duration: 280,
          ease: "Quad.easeIn",
        });
        scene.tweens.add({
          targets: [dim, rays, ...hintTargets],
          alpha: 0,
          duration: 300,
          ease: "Quad.easeIn",
          onComplete: () => this._clearActiveTarotShowcase(),
        });
      });
    };

    if (preferredKey && scene.textures.exists(preferredKey)) {
      playShowcase(preferredKey);
    } else if (tid > 0 && scene.load) {
      const loadKey = levelKey;
      scene.load.image(loadKey, tarotImagePath(tid, lv, true, data));
      scene.load.once(`filecomplete-image-${loadKey}`, () => playShowcase(loadKey));
      scene.load.once("loaderror", () => playShowcase(null));
      scene.load.start();
    } else {
      playShowcase(null);
    }
  }

  /** Phá Tinh Cầu bằng luồng sét/thiên thạch giáng từ trên xuống rõ rệt */
  destroyPlanet(cell) {
    const target = this.cell(cell.index);
    if (!target) return;
    const { scene, unit: s } = this;
    const orb = cell.orb;
    const ghost = orb?.active
      ? this.keep(scene.add.image(orb.x, orb.y, orb.texture.key, orb.frame.name)
          .setScale(orb.scaleX, orb.scaleY).setDepth(8).setAlpha(orb.alpha))
      : null;

    const skyOrigin = { x: target.x - 110 * s, y: Math.max(20, target.y - 230 * s) };
    this.reticle(target, tarot.destroy_enemy_house, 920);
    scene.time.delayedCall(340, () => {
      if (!scene?.sys?.isActive?.()) return;
      this.travel(skyOrigin, target, tarot.destroy_enemy_house, "Giải tỏa Tinh Cầu!", () => {
        this.pillar(target, tarot.destroy_enemy_house, { heightScale: 1.15, widthScale: 1.05, duration: 680 });
        try { scene.cameras?.main?.shake?.(160, 0.0028); } catch {}
        if (!ghost?.active) return;
        ghost.setTintFill(0xffd690);
        scene.tweens.add({
          targets: ghost,
          scaleX: ghost.scaleX * 1.32,
          scaleY: ghost.scaleY * 1.32,
          alpha: 0,
          duration: 240,
          onComplete: () => this.remove(ghost),
        });
      }, { lightning: true });
    });
  }

  tarotEvent(data) {
    const profile = tarot[data.type];
    if (!profile || (data.type === "extra_roll" && data.source !== "tarot")) return false;
    const from = this.user(data.user_id);
    switch (data.type) {
      case "skip_turn_enemy":
        this.rune(from, profile, 0.72);
        this.tarot.lock(this.user(data.target_user_id), profile, data.skip_count, from);
        break;
      case "extra_roll":
        this.tarot.dice(from, profile);
        break;
      case "move_forward_range_pending":
        this.pillar(from, profile, { heightScale: 0.78, widthScale: 0.75, duration: 540 });
        this.rune(from, profile, 1.05);
        this.badge(from, profile, profile.label);
        break;
      case "move_forward_range":
        this.tarot.dash(data.user_id, this.cell(data.dest_index), data.steps, profile);
        break;
      case "tax_multiplier":
        for (const cell of data.cells || []) this.tarot.tax(this.cell(cell.index), profile, cell.multiplier);
        break;
      case "steal_cash_percent_done":
      case "destroy_enemy_house":
        break;
      case "swap_planet":
        this.tarot.swap(data.my_cell_index, data.enemy_cell_index, profile);
        break;
      case "protect_planet_turns":
        this.rune(from, profile, 0.72);
        this.tarot.protect(this.cell(data.cell_index), profile, data.turns);
        break;
      case "bonus_starting_cash_percent":
        this.tarot.treasure(from, profile, data.bonus);
        break;
      case "recover_house_money":
        this.tarot.refund(from, profile);
        break;
      case "rent_refunded":
        this.tarot.refund(from, profile, data.amount);
        break;
      case "tarot_build_coupon":
      case "tarot_safety_ward":
      case "tarot_balanced_dice":
      case "tarot_liquidation":
      case "tarot_scholarship":
      case "tarot_start_ticket":
        this.tarot.strategy(data, profile);
        break;
    }
    return true;
  }

  tarotTransfer(data) {
    this.tarot.transfer(data, tarot.steal_cash_percent_done);
  }

  /** Chiêu Nộ (Active Skill) với chuỗi diễn hoạt trực quan: Bộc phát → Khóa mục tiêu → Luồng năng lượng → Tác động */
  active(data) {
    const type = data.active_type;
    const profile = abilityVisualProfile("active", type, data.fx_type, data.fx_config);
    const icon = `skill_icon_${getCharacterSkillIcon(type, "active")}`;
    const from = this.user(data.user_id);

    const isCellTarget = ["remote_upgrade", "weaken_cell_rent", "poison_trap"].includes(type);
    const target = isCellTarget
      ? this.cell(data.target_cell_index)
      : this.user(data.target_user_id) || from;

    const targetName = this.playerName(data.target_user_id);
    const cellTag = data.target_cell_index != null ? `ô #${Number(data.target_cell_index) + 1}` : "Tinh Cầu";

    let label = profile.label;
    let detail = "";
    if (data.visual_outcome === "blocked") {
      label = "Đã bị chặn!";
      detail = targetName ? `→ ${targetName} đã chặn chiêu thành công!` : "→ Chiêu đã bị khiên chặn!";
    } else if (type === "dice_bias") {
      label = data.visual_outcome === "high" ? "Xúc xắc Cao (8–12)" : data.visual_outcome === "low" ? "Xúc xắc Thấp (2–6)" : "Đổi tầm xúc xắc";
      detail = `→ ${label}`;
    } else if (type === "push_back_enemy") {
      const steps = Number(data.visual_steps || 2);
      label = `Đẩy lùi ${steps} ô`;
      detail = targetName ? `→ Đẩy lùi ${targetName} ${steps} ô` : `→ Đẩy lùi đối thủ ${steps} ô`;
    } else if (type === "curse_enemy") {
      label = "Yểm Lời Nguyền (2 lượt)";
      detail = targetName ? `→ Yểm Lời Nguyền lên ${targetName} (+chi phí)` : "→ Yểm Lời Nguyền lên đối thủ";
    } else if (type === "soul_mark") {
      label = "Gắn Dấu Ấn (2 lượt)";
      detail = targetName ? `→ Gắn Dấu Ấn lên ${targetName} (hút thêm thuế)` : "→ Gắn Dấu Ấn lên đối thủ";
    } else if (type === "remote_upgrade") {
      label = "Nâng Tinh Cầu Lv2";
      detail = `→ Nâng cấp nhanh ${cellTag} lên Cấp 2`;
    } else if (type === "weaken_cell_rent") {
      label = "Giảm tiền thuê (2 lượt)";
      detail = `→ Giảm mạnh tiền thuê ${cellTag} trong 2 lượt`;
    } else if (type === "poison_trap") {
      label = "Đặt Bẫy Độc (3 lượt)";
      detail = `→ Đặt Bẫy Độc ẩn trên ${cellTag}`;
    } else if (type === "rent_shield") {
      label = "Khiên giảm thuê (2 lượt)";
      detail = "→ Giảm tiền thuê phải trả trong 2 lượt";
    } else if (type === "escort_shield") {
      label = data.visual_outcome === "cleansed" ? "Đã gỡ hiệu ứng xấu" : "Bật Khiên Hộ Tống";
      detail = data.visual_outcome === "cleansed" ? "→ Gỡ sạch hiệu ứng bất lợi & tạo khiên" : "→ Chặn 1 chiêu bất lợi kế tiếp";
    } else if (type === "fate_choice") {
      label = "Chọn ô sau khi tung";
      detail = "→ Tự chọn điểm dừng sau khi tung xúc xắc";
    }

    this.announce({ kind: "CHIÊU NỘ", title: data.skill_name, name: data.name, detail, icon, profile });

    // Pha 1: Bộc phát hào quang & cột sáng năng lượng trên người tung chiêu
    if (from) {
      this.pillar(from, profile, { heightScale: 0.92, widthScale: 0.86, duration: 600 });
      this.rune(from, profile, 1.15);
    }

    // Nếu bị chặn: vẫn phóng tia sang mục tiêu và nổ Khiên Chặn màu băng cực rõ
    if (data.visual_outcome === "blocked") {
      if (target && target !== from) {
        this.travel(from, target, active.escort_shield, "Khiên đã chặn chiêu!", () => {
          this.crystalDome(target, active.escort_shield, 820);
        });
      }
      return;
    }

    // Pha 2: Luồng năng lượng tới mục tiêu + tác động đặc trưng cho từng loại kỹ năng
    const usesLightning = ["push_back_enemy", "curse_enemy", "soul_mark", "weaken_cell_rent"].includes(type);
    const usesPillarImpact = activeAbilityHasPillar(type);

    if (target) {
      this.travel(from, target, profile, label, () => {
        if (type === "push_back_enemy") {
          try { this.scene.cameras?.main?.shake?.(140, 0.0024); } catch {}
        }
      }, { lightning: usesLightning, pillar: usesPillarImpact });
    }
  }

  passive(data, fallbackType) {
    const profile = passive[data.passive_type || fallbackType] || neutral;
    const from = this.user(data.user_id);
    if (data.phase === "armed") {
      this.pillar(from, profile, { heightScale: 0.72, widthScale: 0.68, duration: 520 });
      this.rune(from, profile, 0.92);
      this.badge(from, profile, "Nội tại đã bật");
      return;
    }
    const value = Number(data.amount || 0);
    const money = this.scene._formatMoney(value);
    const labels = { rage: `+${value} Nộ`, steps: `Chặn ${value} ô lùi`, saving: `Tiết kiệm ${money}` };
    const label = data.label || (value > 0 ? labels[data.unit] || `+${money}` : data.passive_name);
    this.hit(this.cell(data.target_cell_index) || from, profile, label);
  }

  rageReady({ bx, by, aSize, S, D }) {
    const ring = this.keep(this.scene.add.graphics().setPosition(bx, by).setDepth(D + 5));
    const half = aSize / 2 + 2 * S;
    ring.lineStyle(6 * S, GOLD, 0.28).strokeRoundedRect(-half, -half, half * 2, half * 2, 14 * S);
    ring.lineStyle(2.2 * S, 0xffe9a8, 1).strokeRoundedRect(-half, -half, half * 2, half * 2, 14 * S);
    this.scene.tweens.add({
      targets: ring, scale: 1.25, alpha: 0, duration: 460, ease: "Cubic.Out",
      repeat: 1, onComplete: () => this.remove(ring),
    });
  }

  consequence(data) {
    const target = this.cell(data.cell_index) || this.user(data.target_user_id);
    if (data.type === "escort_shield_block") {
      this.hit(target, active.escort_shield, "Khiên đã chặn chiêu!");
    } else if (data.type === "poison_trap_hit") {
      this.hit(target, active.poison_trap,
        data.loss > 0 ? `−${this.scene._formatMoney(data.loss)} do Bẫy Độc` : "Dẫm Bẫy Độc!", { pillar: true });
    } else if (data.type === "rent_shield_block") {
      this.hit(target, active.rent_shield, `Giảm ${this.scene._formatMoney(data.saved)} tiền thuê`);
    }
  }

  /**
   * Marker trạng thái phát sáng trực quan ngay trên nhân vật & ô đất
   * (Bẫy Độc có vòng cảnh báo xanh lục, Tinh Cầu bảo vệ có vòng băng sáng, nhân vật có huy hiệu nổi)
   */
  syncMarkers({ players = this.players, traps = this.traps, cells = this.cells } = {}) {
    this.players = players;
    this.traps = traps;
    this.cells = cells;
    const wanted = new Map();
    const s = this.unit;

    for (const p of players || []) {
      const types = [
        p.escort_shield || p.rent_shield_turns > 0 ? "escort_shield" : null,
        p.rent_refund_pending ? "recover_house_money" : null,
        p.cursed_turns > 0 ? "curse_enemy" : null,
        p.soul_mark_turns > 0 ? "soul_mark" : null,
      ].filter(Boolean);
      types.forEach((type, i) => {
        wanted.set(`p-${p.user_id}-${type}`, {
          kind: "player",
          profile: active[type] || tarot[type],
          locate: () => {
            const pos = this.user(p.user_id);
            return pos && { x: pos.x + (i - (types.length - 1) / 2) * 30 * s, y: pos.y + 14 * s };
          },
        });
      });
    }

    Object.keys(traps || {}).forEach(index => {
      wanted.set(`trap-${index}`, {
        kind: "trap",
        profile: active.poison_trap,
        locate: () => this.cell(index),
      });
    });

    for (const [index, cell] of Object.entries(cells || {})) {
      if (!(cell?.protected_turns > 0)) continue;
      wanted.set(`cell-${index}`, {
        kind: "protect",
        profile: tarot.protect_planet_turns,
        locate: () => this.cell(index),
      });
    }

    for (const [key, marker] of this.markers) {
      if (wanted.has(key)) continue;
      this.remove(marker.node);
      this.markers.delete(key);
    }

    const orbKey = getVfxSoftOrbTex(this.scene);
    const runeKey = getVfxMagicRuneTex(this.scene);

    for (const [key, { kind, profile, locate }] of wanted) {
      const marker = this.markers.get(key);
      if (marker) { marker.locate = locate; continue; }

      const container = this.keep(this.scene.add.container(0, 0).setDepth(kind === "player" ? 20 : 12));

      if (kind === "trap" || kind === "protect") {
        // Vòng sáng ma pháp nằm phẳng trực tiếp trên ô đất giúp nhìn rõ Bẫy Độc / Ô đang được bảo vệ
        const ringW = (kind === "trap" ? 68 : 74) * s;
        const groundRing = this.scene.add.image(0, 3 * s, runeKey)
          .setDisplaySize(ringW, ringW * 0.50)
          .setTint(profile.color)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(kind === "trap" ? 0.85 : 0.72);
        container.add(groundRing);

        this.scene.tweens.add({
          targets: groundRing,
          alpha: kind === "trap" ? 0.42 : 0.34,
          duration: 950,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });

        const ox = kind === "protect" ? 24 * s : 0;
        const oy = kind === "protect" ? -2 * s : -6 * s;
        const badgeG = this.scene.add.graphics().setPosition(ox, oy);
        badgeG.fillStyle(0x07172b, 0.94).fillCircle(0, 0, 12.5 * s);
        badgeG.lineStyle(1.7 * s, profile.color, 1).strokeCircle(0, 0, 12.5 * s);
        glyph(badgeG, profile.glyph, 0.76 * s, profile.color);
        container.add(badgeG);
      } else {
        // Huy hiệu trạng thái phát sáng gắn theo nhân vật (Khiên / Nguyền / Dấu Ấn / Hoàn Thuê)
        const halo = this.scene.add.image(0, 0, orbKey)
          .setDisplaySize(38 * s, 38 * s)
          .setTint(profile.color)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.55);
        const medallion = this.scene.add.graphics();
        medallion.fillStyle(0x081a30, 0.96).fillCircle(0, 0, 13.5 * s);
        medallion.lineStyle(1.9 * s, profile.color, 1).strokeCircle(0, 0, 13.5 * s);
        glyph(medallion, profile.glyph, 0.82 * s, profile.color);
        container.add([halo, medallion]);

        this.scene.tweens.add({
          targets: halo,
          alpha: 0.90,
          duration: 820,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }

      this.markers.set(key, { node: container, locate });
    }
    this.updateMarkers();
  }
}
