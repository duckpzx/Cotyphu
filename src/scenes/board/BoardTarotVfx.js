// =============================================================================
// src/scenes/board/BoardTarotVfx.js — Hiệu ứng trực quan từng thẻ bài Tarot
// =============================================================================
import {
  getVfxStar4Tex,
  getVfxSoftOrbTex,
  getVfxShockRingTex,
} from "./boardVfxTextures.js";

export default class BoardTarotVfx {
  constructor(fx) {
    this.fx = fx;
    this.scene = fx.scene;
  }

  get unit() { return this.fx.unit; }

  graphics(pos, depth = 14) {
    return this.fx.keep(this.scene.add.graphics().setPosition(pos.x, pos.y).setDepth(depth));
  }

  icon(name, pos, width) {
    const key = "board_game_icons";
    if (!this.scene.textures.exists(key)) return null;
    const texture = this.scene.textures.get(key);
    if (!texture.has(name)) return null;
    const image = this.fx.keep(this.scene.add.image(pos.x, pos.y, key, name).setDepth(15));
    return image.setScale(width * this.unit / Math.max(1, image.width));
  }

  animate(node, terms) {
    this.scene.tweens.add({ ...terms, targets: node, onComplete: () => this.fx.remove(node) });
  }

  /** Khóa lượt đối thủ: vòng khóa mục tiêu + tia băng kết nối + xích năng lượng siết chặt + ổ khóa */
  lock(pos, profile, count, from = null) {
    if (!pos) return;
    const s = this.unit;
    const starKey = getVfxStar4Tex(this.scene);

    this.fx.reticle(pos, profile, 900);
    this.scene.time.delayedCall(260, () => {
      if (!this.scene?.sys?.isActive?.()) return;
      if (from && Math.hypot(pos.x - from.x, pos.y - from.y) > 24 * s) {
        this.fx.lightningArc(from, pos, profile, 320);
      }
      this.fx.rune(pos, profile, 1.12);
      this.fx.pillar(pos, profile, { heightScale: 0.78, widthScale: 0.75, duration: 640 });

      for (const side of [-1, 1]) {
        const chain = this.graphics({ x: pos.x + side * 112 * s, y: pos.y - 36 * s }, 15);
        for (let i = 0; i < 5; i++) {
          const x = side * (i * 14 + 14) * s;
          chain.lineStyle(4.5 * s, 0x0d2d5e, 0.96).strokeRoundedRect(x - 9 * s, -5 * s, 18 * s, 10 * s, 4 * s);
          chain.lineStyle(2 * s, i % 2 ? 0xf2f9ff : profile.color, 1)
            .strokeRoundedRect(x - 9 * s, -5 * s, 18 * s, 10 * s, 4 * s);
        }
        this.scene.tweens.add({
          targets: chain,
          x: pos.x,
          duration: 250,
          ease: "Back.Out",
          onComplete: () => this.animate(chain, { alpha: 0, duration: 280, delay: 560 }),
        });
      }

      const emblem = this.icon("lock", { x: pos.x, y: pos.y - 62 * s }, 46);
      if (emblem) {
        const baseSx = emblem.scaleX, baseSy = emblem.scaleY;
        emblem.setAlpha(0).setScale(baseSx * 0.45, baseSy * 0.45);
        this.scene.tweens.add({
          targets: emblem,
          y: pos.y - 40 * s,
          scaleX: baseSx,
          scaleY: baseSy,
          alpha: 1,
          delay: 190,
          duration: 220,
          ease: "Back.Out",
          onComplete: () => {
            for (let i = 0; i < 6; i++) {
              const a = (i * Math.PI * 2) / 6;
              const sp = this.fx.keep(
                this.scene.add.image(pos.x, pos.y - 40 * s, starKey)
                  .setDisplaySize(16 * s, 16 * s)
                  .setTint(i % 2 ? 0xffffff : profile.color)
                  .setBlendMode(Phaser.BlendModes.ADD)
                  .setDepth(16)
              );
              this.animate(sp, {
                x: pos.x + Math.cos(a) * 44 * s,
                y: pos.y - 40 * s + Math.sin(a) * 32 * s,
                alpha: 0,
                angle: 110,
                duration: 360,
                ease: "Quad.easeOut",
              });
            }
            this.animate(emblem, { alpha: 0, y: pos.y - 54 * s, duration: 280, delay: 580 });
          },
        });
      }
      this.fx.badge(pos, profile, count > 1 ? `Khóa ${count} lượt` : "Khóa lượt kế tiếp");
    });
  }

  /** Thêm lượt tung xúc xắc: cột sáng vàng kim + sóng xung kích + 2 viên xúc xắc 3D nảy lên */
  dice(pos, profile) {
    if (!pos) return;
    const s = this.unit;
    const ringKey = getVfxShockRingTex(this.scene);

    this.fx.pillar(pos, profile, { heightScale: 0.88, widthScale: 0.80, duration: 640 });
    this.fx.rune(pos, profile, 1.18);

    const ring = this.fx.keep(
      this.scene.add.image(pos.x, pos.y + 2 * s, ringKey)
        .setDisplaySize(128 * s, 66 * s)
        .setTint(profile.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(10.5)
        .setAlpha(0.92)
    );
    const rSx = ring.scaleX, rSy = ring.scaleY;
    ring.setScale(rSx * 0.3, rSy * 0.3);
    this.animate(ring, { scaleX: rSx * 1.45, scaleY: rSy * 1.45, alpha: 0, duration: 480, ease: "Cubic.easeOut" });

    for (const side of [-1, 1]) {
      const die = this.graphics({ x: pos.x, y: pos.y - 16 * s }, 15).setAngle(-side * 120).setScale(0.42);
      die.fillStyle(0x9c511a, 1).fillRoundedRect(-16 * s, -14 * s, 32 * s, 32 * s, 7 * s);
      die.fillStyle(0xfff5d4, 1).fillRoundedRect(-16 * s, -18 * s, 32 * s, 29 * s, 7 * s);
      die.lineStyle(1.8 * s, 0xffc646, 1).strokeRoundedRect(-16 * s, -18 * s, 32 * s, 29 * s, 7 * s);
      die.fillStyle(0x8d4d21, 1);
      for (const d of [-1, 1]) die.fillCircle(d * 6 * s, (d * 6 - 3) * s, 2.7 * s);
      if (side > 0) die.fillCircle(0, -3 * s, 2.7 * s);
      this.scene.tweens.add({
        targets: die,
        x: pos.x + side * 24 * s,
        y: pos.y - 62 * s,
        scale: 1.06,
        angle: side * 14,
        duration: 360,
        ease: "Back.Out",
        onComplete: () => this.animate(die, { y: die.y - 20 * s, alpha: 0, duration: 300, delay: 540 }),
      });
    }
    this.fx.badge(pos, profile, profile.label);
  }

  /** Cướp / thu tiền trực tiếp từ đối thủ: vòng khóa nạn nhân + dây hút năng lượng + đồng tiền bay vòng cung */
  transfer(data, profile) {
    const receiver = this.fx.user(data.user_id);
    if (!receiver) return;
    const s = this.unit;
    const orbKey = getVfxSoftOrbTex(this.scene);
    const ringKey = getVfxShockRingTex(this.scene);
    const total = Number(data.total ?? data.amount ?? 0);
    const sources = data.breakdown?.length ? data.breakdown : [{ from_user_id: data.target_user_id, amount: total }];

    for (const source of sources) {
      const payer = this.fx.user(source.from_user_id);
      if (!payer || !(source.amount > 0)) continue;
      const lossProfile = { ...profile, color: 0xff7052 };

      this.fx.reticle(payer, lossProfile, 580);
      this.fx.rune(payer, lossProfile, 1.05);
      this.fx.badge(payer, lossProfile, `−${this.scene._formatMoney(source.amount)}`);

      const from = { x: payer.x, y: payer.y - 28 * s };
      const to = { x: receiver.x, y: receiver.y - 28 * s };

      // Dây ánh sáng hút năng lượng cong nối nạn nhân → người thu tiền để quan sát lập tức dòng tiền
      const tether = this.fx.keep(this.scene.add.graphics().setDepth(13).setBlendMode(Phaser.BlendModes.ADD));
      const ctrlX = (from.x + to.x) * 0.5;
      const ctrlY = Math.min(from.y, to.y) - 86 * s;
      const curvePts = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        const u = 1 - t;
        curvePts.push({
          x: u * u * from.x + 2 * u * t * ctrlX + t * t * to.x,
          y: u * u * from.y + 2 * u * t * ctrlY + t * t * to.y,
        });
      }
      tether.lineStyle(9 * s, 0xffae42, 0.22).beginPath().moveTo(curvePts[0].x, curvePts[0].y);
      for (let k = 1; k < curvePts.length; k++) tether.lineTo(curvePts[k].x, curvePts[k].y);
      tether.strokePath();
      tether.lineStyle(2.4 * s, 0xfff3b0, 0.85).beginPath().moveTo(curvePts[0].x, curvePts[0].y);
      for (let k = 1; k < curvePts.length; k++) tether.lineTo(curvePts[k].x, curvePts[k].y);
      tether.strokePath();
      this.animate(tether, { alpha: 0, duration: 420, delay: 460, ease: "Sine.easeOut" });

      // 8 đồng Ecoin bay lấp lánh theo vòng cung
      for (let i = 0; i < 8; i++) {
        const coin = this.icon("coin", from, 23);
        if (!coin) break;
        const base = coin.scaleX;
        this.arc(coin, from, to, (76 + i * 8) * s, 520, i * 44, undefined, p => {
          coin.setScale(base * (0.4 + 0.6 * Math.abs(Math.cos(p * Math.PI * 2.5))), base);
        });
      }
    }

    if (total > 0) {
      this.scene.time.delayedCall(520, () => {
        if (!this.scene?.sys?.isActive?.()) return;
        const ring = this.fx.keep(
          this.scene.add.image(receiver.x, receiver.y + 2 * s, ringKey)
            .setDisplaySize(124 * s, 62 * s)
            .setTint(profile.color)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(12.5)
            .setAlpha(0.95)
        );
        const rSx = ring.scaleX, rSy = ring.scaleY;
        ring.setScale(rSx * 0.3, rSy * 0.3);
        this.animate(ring, { scaleX: rSx * 1.5, scaleY: rSy * 1.5, alpha: 0, duration: 440, ease: "Cubic.easeOut" });

        const flash = this.fx.keep(
          this.scene.add.image(receiver.x, receiver.y - 24 * s, orbKey)
            .setDisplaySize(90 * s, 90 * s)
            .setTint(0xffe066)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(12.8)
            .setAlpha(0.85)
        );
        this.animate(flash, { alpha: 0, duration: 360, ease: "Quad.easeOut" });

        this.fx.badge(receiver, profile, `+${this.scene._formatMoney(total)}`);
      });
    }
  }

  arc(node, from, to, height, duration, delay = 0, onArrival, onUpdate) {
    node.setAlpha(0);
    this.scene.tweens.add({
      targets: node,
      alpha: 1,
      ease: "Sine.InOut",
      duration,
      delay,
      onUpdate: tween => {
        const p = tween.progress;
        node.setPosition(
          from.x + (to.x - from.x) * p,
          from.y + (to.y - from.y) * p - height * Math.sin(p * Math.PI)
        );
        onUpdate?.(p);
      },
      onComplete: () => { this.fx.remove(node); onArrival?.(); },
    });
  }

  /** Tăng tốc tiến thêm ô: dải plasma mượt nối theo nhân vật + sóng gió khi về đích */
  dash(uid, dest, steps, profile) {
    const start = this.fx.user(uid);
    if (!start || !dest || !(steps > 0)) return;
    const s = this.unit;
    const starKey = getVfxStar4Tex(this.scene);

    this.fx.rune(start, profile, 1.0);
    const streak = this.fx.keep(this.scene.add.graphics().setDepth(9.5).setBlendMode(Phaser.BlendModes.ADD));
    const points = [];
    let last = start;
    let arrived = false;
    let tick = 0;

    this.scene.tweens.add({
      targets: streak,
      alpha: { from: 1, to: 0.78 },
      duration: 1200 + steps * 360,
      onUpdate: () => {
        const point = this.fx.user(uid);
        if (!point || arrived) return;
        if (Math.hypot(point.x - last.x, point.y - last.y) > 5 * s) {
          points.push(last);
          if (points.length > 13) points.shift();
          last = point;
          streak.clear();
          points.forEach((segment, i) => {
            const end = points[i + 1] || point;
            const strength = (i + 1) / points.length;
            streak.lineStyle(15 * s * strength, profile.color, 0.36 * strength).lineBetween(segment.x, segment.y, end.x, end.y);
            streak.lineStyle(6 * s * strength, profile.color, 0.70 * strength).lineBetween(segment.x, segment.y, end.x, end.y);
            streak.lineStyle(2.5 * s * strength, 0xeefcff, 0.96 * strength).lineBetween(segment.x, segment.y, end.x, end.y);
          });
          tick++;
          if (tick % 3 === 0) {
            const sp = this.fx.keep(
              this.scene.add.image(point.x, point.y - 10 * s, starKey)
                .setDisplaySize(14 * s, 14 * s)
                .setTint(0xcffafe)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(10)
            );
            this.animate(sp, { y: sp.y - 18 * s, alpha: 0, angle: 90, duration: 280 });
          }
        }
        if (points.length && Math.hypot(point.x - dest.x, point.y - dest.y) <= 4 * s) {
          arrived = true;
          this.fx.hit(dest, profile, `Tăng tốc +${steps} ô`);
          this.animate(streak, { alpha: 0, duration: 260 });
        }
      },
      onComplete: () => this.fx.remove(streak),
    });
  }

  /** Nhân tiền thuê Tinh Cầu (×2 / ×3): cột sáng thạch anh tím khối mềm + vòng ma pháp trên từng ô được buff */
  tax(pos, profile, multiplier) {
    if (!pos) return;
    this.fx.reticle(pos, profile, 820);
    this.scene.time.delayedCall(260, () => {
      if (!this.scene?.sys?.isActive?.()) return;
      this.fx.pillar(pos, profile, { heightScale: 0.95, widthScale: 0.85, duration: 760 });
      this.fx.rune(pos, profile, 1.12);
      this.fx.badge(pos, profile, `Tiền thuê ×${multiplier}`);
    });
  }

  /** Hoàn tiền thuê / kích hoạt khiên hoàn thuế */
  refund(pos, profile, amount) {
    if (!pos) return;
    const s = this.unit;
    this.fx.hit(pos, profile, amount == null ? "Khiên hoàn tiền thuê" : `Hoàn +${this.scene._formatMoney(amount)}`, { pillar: true });
    const purse = this.icon("money_bag", { x: pos.x, y: pos.y - 34 * s }, 42);
    if (purse) this.animate(purse, { y: pos.y - 84 * s, alpha: 0, duration: 520, delay: 260, ease: "Cubic.Out" });
  }

  /** Hoán đổi chủ sở hữu 2 Tinh Cầu: khóa cả 2 ô + 2 luồng ánh sáng xoắn đối xứng mang 2 Tinh Cầu đổi chỗ */
  swap(aIndex, bIndex, profile) {
    const indexes = [aIndex, bIndex];
    const positions = indexes.map(index => this.fx.cell(index));
    if (!positions.every(Boolean)) return;
    const s = this.unit;
    const orbKey = getVfxSoftOrbTex(this.scene);

    indexes.forEach((index, i) => {
      const from = positions[i], to = positions[1 - i];
      const color = { ...profile, color: i ? 0x56d8ff : profile.color };
      const orb = this.scene.boardPath[index]?.orb;
      const look = orb?.active ? { key: orb.texture.key, frame: orb.frame.name, sx: orb.scaleX, sy: orb.scaleY } : null;
      const wasVisible = orb?.visible;

      this.fx.reticle(from, color, 620);
      this.fx.rune(from, color, 1.08);

      const token = look
        ? this.fx.keep(this.scene.add.image(from.x, from.y - 24 * s, look.key, look.frame)
            .setScale(look.sx * 0.94, look.sy * 0.94).setDepth(15.5))
        : this.fx.sprite("waterOrb", from.x, from.y - 24 * s, 54 * s, 15.5)?.setTint(color.color);

      if (!token) { this.fx.hit(to, color, "Đổi chủ Tinh Cầu"); return; }
      if (look) orb.setVisible(false);

      const halo = this.fx.keep(
        this.scene.add.image(from.x, from.y - 24 * s, orbKey)
          .setDisplaySize(72 * s, 72 * s)
          .setTint(color.color)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(15)
          .setAlpha(0.82)
      );
      const trail = this.fx.keep(this.scene.add.graphics().setDepth(14.2).setBlendMode(Phaser.BlendModes.ADD));
      const pts = [];

      const arcH = (i ? -52 : 112) * s;
      this.arc(token, { x: from.x, y: from.y - 25 * s }, { x: to.x, y: to.y - 25 * s },
        arcH, 540, 0, () => {
          this.fx.remove(halo);
          this.fx.remove(trail);
          this.fx.hit(to, color, "Đổi chủ Tinh Cầu", { pillar: true });
          if (!look) return;
          const landed = this.fx.keep(this.scene.add.image(to.x, to.y - 25 * s, look.key, look.frame)
            .setScale(look.sx, look.sy).setDepth(8));
          this.scene.tweens.add({
            targets: landed,
            alpha: 0,
            delay: 160,
            duration: 95,
            onComplete: () => {
              this.fx.remove(landed);
              if (orb.active) orb.setVisible(wasVisible);
            },
          });
        }, p => {
          token.setAngle((i ? -1 : 1) * p * 36);
          halo.setPosition(token.x, token.y);
          pts.push({ x: token.x, y: token.y });
          if (pts.length > 11) pts.shift();
          trail.clear();
          for (let k = 1; k < pts.length; k++) {
            const f = k / pts.length;
            trail.lineStyle(10 * s * f, color.color, 0.34 * f).lineBetween(pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y);
            trail.lineStyle(2.5 * s * f, 0xffffff, 0.85 * f).lineBetween(pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y);
          }
        });
    });
  }

  /** Kho báu thưởng tiền mặt: cột sáng vàng kim + rương bật sáng + mưa Ecoin */
  treasure(pos, profile, bonus) {
    if (!pos) return;
    const s = this.unit;
    this.fx.pillar(pos, profile, { heightScale: 0.92, widthScale: 0.86, duration: 720 });
    this.fx.rune(pos, profile, 1.24);
    const chest = this.icon("chest", { x: pos.x, y: pos.y - 16 * s }, 68);
    if (chest) this.animate(chest, { y: pos.y - 78 * s, angle: -8, alpha: 0, duration: 600, delay: 300, ease: "Back.In" });
    for (let i = 0; i < 10; i++) {
      const from = { x: pos.x, y: pos.y - 28 * s };
      const coin = this.icon("coin", from, 22);
      if (!coin) break;
      this.arc(coin, from, { x: pos.x + (i - 4.5) * 13 * s, y: pos.y - 2 * s }, (56 + (i % 3) * 20) * s, 500, 140 + i * 28);
    }
    this.fx.badge(pos, profile, `+${this.scene._formatMoney(bonus)}`);
  }

  /** Các thẻ chiến thuật mới (Phiếu Xây Dựng, Khiên Hộ Tống, Thanh Khoản, Xúc Xắc Cân Bằng, Học Bổng, Vé Qua Trạm) */
  strategy(data, profile) {
    const actor = this.fx.user(data.user_id);
    const tile = this.fx.cell(data.cell_index);
    const hasReward = Number(data.amount) > 0;
    const label = hasReward ? `+${this.scene._formatMoney(data.amount)}` : (data.message || profile.label);
    if (!label) return;
    switch (data.type) {
      case "tarot_build_coupon":
        this.fx.pillar(tile || actor, profile, { heightScale: 0.78, widthScale: 0.72, duration: 560 });
        this.fx.rune(tile || actor, profile, 0.95);
        this.fx.badge(tile || actor, profile, label);
        break;
      case "tarot_safety_ward":
        this.protect(tile || actor, profile, null, label);
        break;
      case "tarot_liquidation":
      case "tarot_start_ticket":
        this.rewardCoin(tile, actor, profile, label);
        break;
      case "tarot_balanced_dice":
        this.fx.pillar(actor, profile, { heightScale: 0.76, widthScale: 0.72, duration: 560 });
        this.fx.rune(actor, profile, 0.95);
        this.fx.badge(actor, profile, label);
        break;
      case "tarot_scholarship":
        this.rewardCoin(actor, actor, profile, label);
        break;
    }
  }

  rewardCoin(tile, actor, profile, label) {
    const start = tile || actor;
    const end = actor || tile;
    if (!start) return;
    const s = this.unit;
    this.fx.rune(start, profile, 0.92);
    const coin = this.icon("coin", start, 24);
    const showAmount = () => this.fx.hit(end, profile, label);
    if (coin) this.arc(coin, start, { x: end.x, y: end.y - 24 * s }, 36 * s, 380, 0, showAmount);
    else showAmount();
  }

  /** Vòm khiên bảo vệ pha lê 3D + vòng ma pháp trên ô Tinh Cầu hoặc nhân vật */
  protect(pos, profile, turns, label = turns ? `Bảo vệ · ${turns} lượt` : "Khiên bảo vệ") {
    if (!pos) return;
    this.fx.reticle(pos, profile, 760);
    this.scene.time.delayedCall(240, () => {
      if (!this.scene?.sys?.isActive?.()) return;
      this.fx.rune(pos, profile, 1.15);
      this.fx.crystalDome(pos, profile, 960);
      this.fx.badge(pos, profile, label);
    });
  }
}
