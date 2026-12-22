import { VIP_SHEET_KEY } from "../../utils/vipBadge.js";
import { VIP_TIER_MAP, normalizeVipTier } from "../../shared/vipTiers.js";
import { setCharacterWing } from "../../utils/wingAnimation.js";
import { GUARDIAN_SHEET, isRankingGuardian, RANKING_GUARDIANS, RANK_PODIUM_THEMES, rankingGuardianArt } from "../../utils/rankingVisuals.js";

const PODIUM = {
  1: { ...RANK_PODIUM_THEMES[1], spot: [564, 385], label: "QUÁN QUÂN", side: 1, flight: [16, 12, 7], period: 3350 },
  2: { ...RANK_PODIUM_THEMES[2], spot: [272, 412], label: "HẠNG 2", side: -1, flight: [18, 15, 8], period: 3850 },
  3: { ...RANK_PODIUM_THEMES[3], spot: [856, 422], label: "HẠNG 3", side: 1, flight: [19, 7, 5], period: 4500 },
};

const isCurrent = (scene, seq) => seq === scene._tabSeq && scene.scene.isActive("RatingScene");
const reducedMotion = () => Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

export function preloadRankingGuardians(scene) {
  const still = reducedMotion();
  const { frameWidth, frameHeight, frames } = GUARDIAN_SHEET;
  for (const creature of Object.keys(RANKING_GUARDIANS)) {
    const key = `rating-guardian-${creature}`;
    if (!scene.textures.exists(key)) scene.load.image(key, rankingGuardianArt(creature));
    if (!still && !scene.textures.exists(`${key}-flight`)) {
      scene.load.spritesheet(`${key}-flight`, rankingGuardianArt(creature, true), {
        frameWidth, frameHeight, endFrame: frames - 1,
      });
    }
  }
}

function podiumPoint(scene, rank, width, height) {
  const spots = scene._ratingSceneConfig?.spots;
  const spot = spots?.length === 3 ? spots[rank - 1] : null;
  const [x, y] = PODIUM[rank].spot;
  return { x: (spot?.x ?? x / 1128) * width, y: (spot?.y ?? y / 636) * height };
}

export function addRankingSpotlights(scene, width, height) {
  const key = `rating_spotlights_${width}x${height}`;
  const texture = scene.textures.exists(key) ? scene.textures.get(key) : scene.textures.createCanvas(key, width, height);
  const ctx = texture.getContext();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(9, 18, 42, .53)";
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const rank of [1, 2, 3]) {
    const point = podiumPoint(scene, rank, width, height);
    ctx.save();
    ctx.translate(point.x, point.y + height * 0.105);
    ctx.scale(width * 0.148, height * 0.263);
    const falloff = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    falloff.addColorStop(0, "#000");
    falloff.addColorStop(0.52, "rgba(0,0,0,.94)");
    falloff.addColorStop(0.77, "rgba(0,0,0,.57)");
    falloff.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = falloff;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.restore();
  texture.refresh();
  return scene.add.image(width / 2, height / 2, key).setDepth(1);
}

function podiumTitle(scene, text, y, size, color, maxWidth, glow = "#0b1329") {
  const node = scene.add.text(0, y, text, {
    fontFamily: "Signika, Arial, sans-serif", fontSize: `${size}px`,
    resolution: 2, fontStyle: "bold", color, stroke: "#120f22", strokeThickness: size >= 17 ? 4.4 : 3.5,
    shadow: { color: glow, blur: 7, stroke: true, fill: false },
  }).setOrigin(0.5);
  const gradient = node.context.createLinearGradient(0, 0, 0, node.height);
  gradient.addColorStop(0, "#fffbe9");
  gradient.addColorStop(0.47, color);
  gradient.addColorStop(1, color);
  node.setFill(gradient);
  if (node.width > maxWidth) node.setScale(maxWidth / node.width, 1);
  return node;
}

function podiumGlow(scene, { creature, glow: color }) {
  const glowKey = `rating-podium-glow-v2-${creature}`;
  if (!scene.textures.exists(glowKey)) {
    const texture = scene.textures.createCanvas(glowKey, 260, 120);
    const ctx = texture.getContext();
    ctx.translate(130, 60);
    ctx.scale(1, 0.46);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 130);
    glow.addColorStop(0, `${color}a8`);
    glow.addColorStop(0.42, `${color}54`);
    glow.addColorStop(0.75, `${color}1e`);
    glow.addColorStop(1, `${color}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(-130, -130, 260, 260);
    texture.refresh();
  }
  return glowKey;
}

/**
 * Dải ánh sáng phát sáng ngang (flare trên & dưới tên trên bục vinh danh) ở 2x HiDPI:
 * Tâm trắng rực + hào quang màu bậc hạng lan mềm ra 2 đầu.
 */
function podiumLightBeamTex(scene, { creature, glow: color }, w = 180) {
  const bw = Math.round(w);
  const bh = 28;
  const key = `rating-name-beam-v1-${creature}-${bw}`;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, bw * 2, bh * 2);
    const ctx = tex.getContext();
    ctx.scale(2, 2);
    const cx = bw / 2;
    const cy = bh / 2;

    // 1) Vầng phát sáng ngang mềm bao quanh đường sáng
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.24);
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, bw * 0.48);
    halo.addColorStop(0.0, "#ffffffcc");
    halo.addColorStop(0.28, `${color}b8`);
    halo.addColorStop(0.66, `${color}3a`);
    halo.addColorStop(1.0, `${color}00`);
    ctx.fillStyle = halo;
    ctx.fillRect(-bw / 2, -bw / 2, bw, bw);
    ctx.restore();

    // 2) Tia sáng sắc nét giữa chạy thon gọn 2 đầu
    const lineGrad = ctx.createLinearGradient(8, cy, bw - 8, cy);
    lineGrad.addColorStop(0.0, `${color}00`);
    lineGrad.addColorStop(0.22, `${color}aa`);
    lineGrad.addColorStop(0.50, "#ffffff");
    lineGrad.addColorStop(0.78, `${color}aa`);
    lineGrad.addColorStop(1.0, `${color}00`);
    ctx.fillStyle = lineGrad;
    ctx.fillRect(8, cy - 1.1, bw - 16, 2.2);

    // 3) Hạt tinh thể sáng ở tâm tia
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = color;
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(0, -4.6);
    ctx.lineTo(4.2, 0);
    ctx.lineTo(0, 4.6);
    ctx.lineTo(-4.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    tex.refresh();
  }
  return { key, w: bw, h: bh };
}

/**
 * Render huy hiệu VIP (F/E/D/C/SS/VIP) phóng to sắc nét ở 2x HiDPI có chiều sâu 3D:
 * quầng sáng nền + bóng đổ sâu + viền sáng dịu, không bị vỡ hạt như sub-frame WebGL nhỏ.
 */
function podiumVipBadgeTex(scene, tier, displayH, glowColor) {
  const frame = VIP_TIER_MAP[tier]?.sprite;
  if (!frame || !scene.textures.exists(VIP_SHEET_KEY)) return null;
  const srcImg = scene.textures.get(VIP_SHEET_KEY).getSourceImage();
  if (!srcImg) return null;

  const h = Math.round(displayH);
  const w = Math.round(h * (frame.w / frame.h));
  const pad = 10;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const cleanGlow = String(glowColor || "#ffb229").replace("#", "");
  const key = `rating-vip-3d-v1-${tier}-${w}x${h}-${cleanGlow}`;

  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, cw * 2, ch * 2);
    const ctx = tex.getContext();
    ctx.scale(2, 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const cx = cw / 2;
    const cy = ch / 2;

    // 1) Hào quang dịu phía sau huy hiệu VIP
    const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(w, h) * 0.72);
    rg.addColorStop(0.0, "#ffffff90");
    rg.addColorStop(0.45, `${glowColor}66`);
    rg.addColorStop(1.0, `${glowColor}00`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, cw, ch);

    // 2) Bóng đổ 3D sâu tạo cảm giác huy hiệu nổi tách hẳn khỏi nền
    ctx.save();
    ctx.shadowColor = "rgba(8, 12, 28, 0.78)";
    ctx.shadowBlur = 5.5;
    ctx.shadowOffsetX = 1.5;
    ctx.shadowOffsetY = 2.8;
    ctx.drawImage(srcImg, frame.x, frame.y, frame.w, frame.h, pad, pad, w, h);
    ctx.restore();

    // 3) Lớp ánh sáng mảnh lần 2 giúp chi tiết chữ F/E/D/C/SS/VIP sắc nét hơn
    ctx.save();
    ctx.shadowColor = `${glowColor}88`;
    ctx.shadowBlur = 4;
    ctx.drawImage(srcImg, frame.x, frame.y, frame.w, frame.h, pad, pad, w, h);
    ctx.restore();

    tex.refresh();
  }
  return { key, cw, ch, innerW: w, innerH: h };
}

function podiumCard(scene, data, style, x, y, width) {
  const box = scene._trackObj(scene.add.container(x, y).setDepth(30).setAlpha(0));
  const isChampion = style.creature === "dragon";
  const still = reducedMotion();

  // Quầng phát sáng tổng phía sau cụm tên
  const backGlow = scene.add.image(0, 2, podiumGlow(scene, style))
    .setDisplaySize(width * 1.12, 108)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(isChampion ? 0.84 : 0.72);
  box.add(backGlow);

  const title = data.title_badge ? `${style.label}  ·  ${String(data.title_badge).toUpperCase()}` : style.label;
  const detail = data.primary_label || `${Number(data.wins || 0)} trận thắng`;
  const maxText = width - 10;

  // ── Dải danh hiệu phía trên tên ──
  const caption = podiumTitle(scene, title, -25, isChampion ? 13.5 : 12, style.text, maxText - 26, style.glow);
  const halfRibbon = Math.min(width / 2 - 8, caption.displayWidth / 2 + 14);
  const trim = scene.add.graphics();
  trim.fillStyle(0x0d1732, 0.88).fillRoundedRect(-halfRibbon, -36, halfRibbon * 2, 22, 7);
  trim.lineStyle(1.2, style.color, 0.78).strokeRoundedRect(-halfRibbon, -36, halfRibbon * 2, 22, 7);
  trim.fillStyle(style.color, 1);
  for (const position of [-halfRibbon, halfRibbon]) {
    trim.fillPoints([
      { x: position - 4.2, y: -25 }, { x: position, y: -29.2 },
      { x: position + 4.2, y: -25 }, { x: position, y: -20.8 },
    ], true);
  }

  // ── Hiệu ứng phát sáng PHÍA TRÊN tên (dải quang sáng chạy mép trên & mép dưới dải danh hiệu) ──
  const topBeamInfo = podiumLightBeamTex(scene, style, Math.max(132, Math.round(halfRibbon * 2.15)));
  const topCrownBeam = scene.add.image(0, -36, topBeamInfo.key)
    .setDisplaySize(topBeamInfo.w * 0.86, 20)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(isChampion ? 0.85 : 0.68);
  const upperNameBeam = scene.add.image(0, -13, topBeamInfo.key)
    .setDisplaySize(topBeamInfo.w, 24)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(isChampion ? 0.92 : 0.78);

  // ── Hiệu ứng phát sáng PHÍA DƯỚI tên (dải quang năng lượng thay đường gạch mờ cũ) ──
  const botBeamInfo = podiumLightBeamTex(scene, style, isChampion ? 188 : 162);
  const lowerNameBeam = scene.add.image(0, 19, botBeamInfo.key)
    .setDisplaySize(botBeamInfo.w, 26)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(isChampion ? 0.95 : 0.82);

  const detailTxt = podiumTitle(scene, detail, 31, 12.5, style.text, maxText, style.glow);
  box.add([trim, topCrownBeam, upperNameBeam, caption, lowerNameBeam, detailTxt]);

  // ── Tên người chơi + Huy hiệu VIP phóng to sắc nét có chiều sâu ──
  const tier = normalizeVipTier(data.vip_tier) || "F";
  const badgeH = tier === "VIP" ? (isChampion ? 31 : 27) : (isChampion ? 26 : 23);
  const vipTex = podiumVipBadgeTex(scene, tier, badgeH, style.glow);
  const badgeGap = 6;
  const maxNameW = vipTex ? Math.max(82, maxText - vipTex.innerW - badgeGap) : maxText;

  const name = podiumTitle(scene, String(data.username || "Player"), 2, isChampion ? 23.5 : 20.5,
    style.text, maxNameW, style.glow);

  let vipImg = null;
  if (vipTex) {
    const totalW = vipTex.innerW + badgeGap + name.displayWidth;
    const badgeCX = Math.round(-totalW / 2 + vipTex.innerW / 2);
    name.x = Math.round(-totalW / 2 + vipTex.innerW + badgeGap + name.displayWidth / 2);
    vipImg = scene.add.image(badgeCX, 2, vipTex.key)
      .setDisplaySize(vipTex.cw, vipTex.ch)
      .setAngle(-3);
    box.add(vipImg);
  }
  box.add(name);

  // Hiệu ứng nhịp thở ánh sáng sống động phía trên & dưới tên + 2 sao lấp lánh nhỏ
  if (!still) {
    const pulseTween = scene.tweens.add({
      targets: [topCrownBeam, upperNameBeam, lowerNameBeam],
      alpha: { from: isChampion ? 0.62 : 0.50, to: 1 },
      scaleX: { from: 0.94, to: 1.07 },
      duration: 1550,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    const backTween = scene.tweens.add({
      targets: backGlow,
      alpha: { from: isChampion ? 0.58 : 0.48, to: isChampion ? 0.95 : 0.80 },
      duration: 1900,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    const sparkTop = scene.add.star(halfRibbon * 0.52, -13, 4, 1.4, 5.2, 0xfff8d6)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.35);
    const sparkBot = scene.add.star(-halfRibbon * 0.48, 19, 4, 1.3, 4.8, style.color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.35);
    box.add([sparkTop, sparkBot]);
    const sparkTween = scene.tweens.add({
      targets: [sparkTop, sparkBot],
      alpha: { from: 0.25, to: 0.98 },
      scale: { from: 0.65, to: 1.25 },
      angle: { from: -18, to: 18 },
      duration: 1250,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    box.once("destroy", () => {
      pulseTween.remove();
      backTween.remove();
      sparkTween.remove();
    });
  }

  const zone = scene.add.zone(0, 0, width + 10, 78).setInteractive({ cursor: "pointer" });
  zone.on("pointerup", () => scene._inspectPlayer(data.user_id));
  box.add(zone);
  return box;
}

function guardianAccent(scene, x, y, style, still) {
  const effects = scene._trackObj(scene.add.container(x, y).setDepth(15.5));
  const aura = scene.add.image(0, 0, podiumGlow(scene, style)).setDisplaySize(186, 155).setAlpha(0.72);
  effects.add(aura);
  if (still) return effects;

  const sparks = [];
  for (let i = 0; i < 6; i++) {
    let spark;
    switch (style.creature) {
      case "dragon":
        spark = scene.add.star(0, 0, 4, 1.3, 5.8, i % 2 ? 0xffefbd : style.color);
        break;
      case "phoenix":
        spark = scene.add.ellipse(0, 0, 4, 10, i % 2 ? 0xffc6ef : style.color);
        break;
      default:
        spark = scene.add.circle(0, 0, 4).setStrokeStyle(1.35, style.color, 0.9);
        break;
    }
    sparks.push(spark.setAlpha(0));
    effects.add(spark);
  }
  const shimmer = { progress: 0 };
  const accentTween = scene.tweens.add({
    targets: shimmer, progress: 1, duration: style.period + 600, repeat: -1,
    onUpdate: () => {
      aura.setAlpha(0.54 + Math.sin(shimmer.progress * Math.PI * 2) * 0.19);
      sparks.forEach((spark, index) => {
        const phase = (shimmer.progress + index / sparks.length) % 1;
        const angle = phase * Math.PI * 2;
        const fade = Math.sin(phase * Math.PI);
        switch (style.creature) {
          case "dragon":
            spark.setPosition(78 * Math.cos(angle), 49 * Math.sin(angle));
            spark.setScale(0.45 + 0.7 * fade).setRotation(angle * 0.7).setAlpha(0.8 * fade);
            break;
          case "phoenix":
            spark.setPosition((index % 2 ? -1 : 1) * (24 + phase * 62), 31 - phase * 87);
            spark.setScale(0.95 - 0.5 * phase).setRotation(angle * 0.6).setAlpha(0.83 * fade);
            break;
          default:
            spark.setPosition(26 + phase * 63, 29 + (index % 3) * 10 - phase * 27);
            spark.setScale(0.42 + phase * 1.5).setAlpha(0.7 * fade);
            break;
        }
      });
    },
  });
  effects.once("destroy", () => accentTween.remove());
  return effects;
}

export const RatingPodiumVfxMethods = {
  _buildPodium(ranking, width, height, seq = this._tabSeq) {
    const groups = {};
    for (const data of ranking) {
      const rank = Number(data.rank);
      const style = PODIUM[rank];
      if (!style) continue;
      const { x: px, y: py } = podiumPoint(this, rank, width, height);
      const cardW = Math.min(rank === 1 ? 264 : 236, width * 0.25);
      const badgeX = Phaser.Math.Clamp(px, cardW / 2 + 14, width - cardW / 2 - 14);
      const badgeY = Math.max(102, py - 174);
      const badgeContainer = podiumCard(this, data, style, badgeX, badgeY, cardW);
      const shadow = this._trackObj(this.add.ellipse(px, py + 4, 79, 20, 0x0e2242, 0.36).setDepth(15).setAlpha(0));

      groups[rank] = { px, py, targetSpriteY: py + 35, badgeY, badgeContainer, shadow, data, charH: 210 };
    }
    this._revealPodium([1, 2, 3].filter(rank => groups[rank]), groups, 0, seq);
  },

  _revealPodium(order, groups, index, seq) {
    if (!isCurrent(this, seq) || index >= order.length) return;
    const rank = order[index];
    const group = groups[rank];
    const still = reducedMotion();
    this._spawnGuardian(group.px, group.py, rank, still);
    this._spawnCharacter(group, () => {
      if (!isCurrent(this, seq)) return;
      group.shadow.setAlpha(0.4);
      if (still) {
        group.badgeContainer.setAlpha(1);
        this._revealPodium(order, groups, index + 1, seq);
        return;
      }
      this.tweens.add({
        targets: group.badgeContainer, y: { from: group.badgeY + 7, to: group.badgeY },
        alpha: 1, duration: 270, ease: "Cubic.easeOut",
      });
      this._trackTimer(this.time.delayedCall(95, () => this._revealPodium(order, groups, index + 1, seq)));
    }, seq);
  },

  _spawnGuardian(x, y, rank, still) {
    const style = PODIUM[rank];
    const { creature, side, color, flight, period } = style;
    const halo = this._trackObj(this.add.ellipse(x, y + 4, rank === 1 ? 168 : 148, 49, color, 0.23)
      .setStrokeStyle(2, color, 0.86).setDepth(14).setAlpha(still ? 0.8 : 0.25));
    const reward = this._currentSeason?.rewards?.[rank - 1];
    const builtIn = isRankingGuardian(reward?.id) ? reward.id : creature;
    const rewardKey = `season-podium-${reward?.id}`;
    const key = this.textures.exists(rewardKey) ? rewardKey : `rating-guardian-${builtIn}`;
    const motionKey = `${key}-flight`;
    const animated = !still && this.textures.exists(motionKey);
    if (animated || this.textures.exists(key)) {
      const height = rank === 1 ? 154 : 132;
      const baseX = x + side * (rank === 1 ? 83 : 87);
      const baseY = y - height * 0.49;
      const accents = guardianAccent(this, baseX, baseY, style, still);
      const spirit = this._trackObj(this.add.sprite(baseX, baseY, animated ? motionKey : key, animated ? 0 : undefined)
        .setDepth(16).setAlpha(still ? 0.82 : 0));
      const fit = animated ? 1.13 : 1;
      spirit.setScale(fit * Math.min(171 / spirit.width, height / spirit.height));
      if (animated) {
        const animation = `${motionKey}-loop`;
        if (!this.anims.exists(animation)) this.anims.create({ key: animation,
          frames: this.anims.generateFrameNumbers(motionKey, { start: 0, end: GUARDIAN_SHEET.frames - 1 }),
          frameRate: RANKING_GUARDIANS[builtIn].fps, repeat: -1,
        });
        spirit.play(animation);
      }
      if (!still) {
        this.tweens.add({ targets: spirit, alpha: 0.86, duration: 520, ease: "Cubic.easeOut" });
        const [horizontal, vertical, tilt] = flight;
        const cycle = { phase: 0 };
        const flightTween = this.tweens.add({
          targets: cycle, phase: Math.PI * 2, duration: period, repeat: -1,
          onUpdate: () => {
            const { phase } = cycle;
            spirit.setPosition(baseX + side * Math.sin(phase) * horizontal, baseY - Math.cos(phase) * vertical);
            spirit.setAngle(side * Math.sin(phase - 0.48) * tilt);
            accents.setPosition(spirit.x, spirit.y);
          },
        });
        spirit.once("destroy", () => flightTween.remove());
      }
    }
    if (still) return;

    this.tweens.add({ targets: halo, alpha: 0.78, scaleX: 1.08, duration: 1850, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  },

  _spawnCharacter(g, onDone, seq = this._tabSeq) {
    const { px, targetSpriteY, data, charH } = g;
    const charName = (data.characterName || "Dark_Oracle").replace(/ /g, "_");
    const skin = data.skin_id || 1;
    const fk0 = `${charName}_${skin}_idle_000`;

    // Độ lệch tâm X trong sprite 900x900 (Visual center ở 427.5 thay vì 450 => offset -22.5)
    // Để nhân vật đứng chính giữa bục: cộng bù 5px
    const spriteX = px + 5;

    let spawned = false;
    const spawnSprite = () => {
      if (spawned) return;
      spawned = true;
      if (seq !== this._tabSeq || !this.scene.isActive("RatingScene")) return;
      const still = reducedMotion();
      if (!this.textures.exists(fk0)) {
        const ph = this._trackObj(
          this.add
            .text(px, targetSpriteY, "👤", { fontSize: "56px" })
            .setOrigin(0.5, 1)
            .setDepth(20)
            .setAlpha(0)
        );
        if (still) { ph.setAlpha(1); onDone(); return; }
        this.tweens.add({
          targets: ph,
          alpha: 1,
          y: { from: targetSpriteY + 70, to: targetSpriteY },
          duration: 270,
          ease: "Cubic.easeOut",
          onComplete: onDone,
        });
        return;
      }

      // Khởi tạo sprite nhân vật (bấm vào nhân vật trên bục để Soi Hồ Sơ Chi Tiết)
      const sp = this._trackObj(
        this.add
          .sprite(spriteX, targetSpriteY + 29, fk0)
          .setDisplaySize(charH, charH)
          .setOrigin(0.5, 1)
          .setDepth(20)
          .setAlpha(0)
          .setInteractive({ cursor: "pointer" })
      );
      sp.on("pointerup", () => this._inspectPlayer(data.user_id));

      // Tạo Animation Idle mượt mà nếu chưa tồn tại
      const ak = `${charName}_${skin}_idle`;
      if (!this.anims.exists(ak)) {
        const frames = [];
        for (let i = 0; i < 18; i++) {
          const num = String(i).padStart(3, "0");
          const fk = `${charName}_${skin}_idle_${num}`;
          if (this.textures.exists(fk)) frames.push({ key: fk });
        }
        if (frames.length > 1) {
          this.anims.create({ key: ak, frames, frameRate: 12, repeat: -1 });
        }
      }

      if (!still && this.anims.exists(ak)) {
        sp.play(ak);
      }
      setCharacterWing(this, sp, charName, skin, data.active_wing_id, data.user_id);

      if (still) { sp.setPosition(spriteX, targetSpriteY).setAlpha(1); onDone(); return; }
      this.tweens.add({
        targets: sp,
        alpha: 1,
        y: { from: targetSpriteY + 29, to: targetSpriteY },
        duration: 325,
        ease: "Cubic.easeOut",
        onComplete: onDone,
      });
    };

    // Nạp toàn bộ 18 frame Idle của nhân vật nếu chưa có trong cache
    let needLoad = false;
    for (let i = 0; i < 18; i++) {
      const num = String(i).padStart(3, "0");
      const fk = `${charName}_${skin}_idle_${num}`;
      const path = `./assets/characters/${charName}/${charName}_${skin}/PNG/PNG Sequences/Idle/0_${charName}_Idle_${num}.png`;
      if (!this.textures.exists(fk)) {
        this.load.image(fk, path);
        needLoad = true;
      }
    }

    if (needLoad) {
      this.load.once("complete", spawnSprite);
      this.load.start();
    } else {
      spawnSprite();
    }
  },
};
