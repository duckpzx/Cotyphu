const ART = "assets/characters/Wizard/PNG/wizard";
const TAP_ART = "assets/characters/Wizard/Lab/wizard_staff_tap";
const TAP_TEXTURE = "lab_wizard_staff_tap";
const TAP_POINTS = "lab_wizard_staff_points";
const TAP_ANIMATION = "lab_wizard_tap_anim";
const TAP_FRAMES = 24;
const TAP_CONTACT = 16;
const IDLE = [175, 350, 324, 75];
const CAST = [
  [180, 409, 333, 135],
  [169, 417, 222, 96],
  [165, 419, 137, 116],
  [179, 416, 225, 106],
  [180, 413, 410, 244],
];
const idleKey = "lab_wizard_idle_0";
const castKey = index => `lab_wizard_cast_${index}`;

export function preloadLabWizard(scene) {
  if (!scene.textures.exists(idleKey)) scene.load.image(idleKey, `${ART}/1_IDLE_000.png`);
  if (!scene.textures.exists(TAP_TEXTURE)) {
    scene.load.spritesheet(TAP_TEXTURE, `${TAP_ART}.webp`, { frameWidth: 420, frameHeight: 425 });
  }
  if (!scene.cache.json.exists(TAP_POINTS)) scene.load.json(TAP_POINTS, `${TAP_ART}.json`);
  CAST.forEach((_, index) => {
    const key = castKey(index);
    if (!scene.textures.exists(key)) scene.load.image(key, `${ART}/5_ATTACK_00${index}.png`);
  });
}

function glowTexture(scene, gold) {
  const key = gold ? "lab_wizard_gold_glow" : "lab_wizard_violet_glow";
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, 96, 96);
  const ctx = texture.getContext();
  const light = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  light.addColorStop(0, gold ? "#fff8dc" : "#eed7ff");
  light.addColorStop(0.25, gold ? "#ffd57f" : "#c87cff");
  light.addColorStop(0.6, gold ? "rgba(255,168,48,.32)" : "rgba(141,84,255,.38)");
  light.addColorStop(1, "rgba(139,70,255,0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 96, 96);
  texture.refresh();
  return key;
}

export function createLabWizard(scene, { x, y, scale, flipX }) {
  const reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const artScale = scale * 0.56;
  const direction = flipX ? -1 : 1;
  const footY = y + artScale * 70;
  const violet = glowTexture(scene, false);
  const gold = glowTexture(scene, true);
  scene.add.ellipse(x, footY + 1, 130 * scale, 29 * scale, 0x201336, 0.32).setDepth(8);
  const groundLight = scene.add.image(x, footY - 2 * scale, violet)
    .setDisplaySize(232 * scale, 76 * scale).setDepth(8).setAlpha(0.34);
  const seal = scene.add.container(x, footY - 3 * scale).setDepth(9).setScale(1, 0.34);
  const glyph = scene.add.graphics();
  const radius = 87 * scale;
  glyph.lineStyle(4 * scale, 0x4f286e, 0.8).strokeCircle(0, 0, radius);
  glyph.lineStyle(2 * scale, 0xe0adff, 0.94).strokeCircle(0, 0, radius);
  glyph.lineStyle(1.5 * scale, 0xffd99b, 0.8).strokeCircle(0, 0, radius * 0.79);
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const centerX = Math.cos(angle) * radius;
    const centerY = Math.sin(angle) * radius;
    const size = (i % 3 === 0 ? 6 : 3) * scale;
    glyph.fillStyle(i % 3 === 0 ? 0xffdc9b : 0xe8c9ff, 0.95);
    glyph.fillPoints([
      { x: centerX, y: centerY - size },
      { x: centerX + size, y: centerY },
      { x: centerX, y: centerY + size },
      { x: centerX - size, y: centerY },
    ], true);
  }
  seal.add(glyph);

  const wizard = scene.add.sprite(x, footY, idleKey).setDepth(10);
  const tapPoints = scene.cache.json.get(TAP_POINTS);
  const canTap = tapPoints?.staff?.length === TAP_FRAMES && scene.textures.exists(TAP_TEXTURE);
  if (canTap && !scene.anims.exists(TAP_ANIMATION)) {
    scene.anims.create({ key: TAP_ANIMATION, frameRate: 24,
      frames: scene.anims.generateFrameNumbers(TAP_TEXTURE, { start: 0, end: TAP_FRAMES - 1 }) });
  }
  // The click target stays aligned with the body even on the wider lightning frame.
  const hitArea = scene.add.zone(x - direction * 16 * artScale, footY - 162 * artScale,
    260 * artScale, 330 * artScale).setDepth(10).setInteractive({ cursor: "pointer" });
  const halo = scene.add.image(0, 0, violet).setDepth(11).setBlendMode(Phaser.BlendModes.ADD);
  const motes = reducedMotion ? [] : Array.from({ length: 7 }, (_, index) =>
    scene.add.star(0, 0, 4, 1.4 * scale, (index % 2 ? 5 : 3.5) * scale, index % 3 ? 0xe0b8ff : 0xffdb9a)
      .setDepth(11));
  let pose = IDLE;
  let focus = 0;
  let focused = false;
  let casting = false;
  let castLight = { amount: 0 };
  let elapsed = 0;
  let lastTime = scene.time.now;

  function applyPose(key, nextPose, frame) {
    if (!scene.textures.exists(key)) return;
    pose = nextPose;
    wizard.setTexture(key, frame).setOrigin(pose[0] / wizard.width, pose[1] / wizard.height);
  }

  function rest() {
    if (canTap) applyPose(TAP_TEXTURE, [...tapPoints.anchor, ...tapPoints.staff[0].orb], 0);
    else applyPose(idleKey, IDLE);
  }

  function spritePoint(px, py) {
    const dx = (px - pose[0]) * wizard.scaleX;
    const dy = (py - pose[1]) * wizard.scaleY;
    const angle = wizard.rotation;
    return {
      x: x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: footY + dx * Math.sin(angle) + dy * Math.cos(angle),
    };
  }

  function update() {
    const now = scene.time.now;
    const delta = Math.min(Math.max(now - lastTime, 0), 50);
    lastTime = now;
    elapsed += delta;
    focus = reducedMotion ? Number(focused) : focus + (Number(focused) - focus) * (1 - Math.exp(-delta / 130));
    const breath = reducedMotion || casting ? 0 : Math.sin(elapsed / 450) * 0.012;
    wizard.setScale(direction * artScale * (1 - breath * 0.4), artScale * (1 + breath));
    wizard.setRotation(direction * breath * 0.66);

    const energy = castLight.amount;
    const pulse = reducedMotion ? 0 : Math.sin(elapsed / 390) * 0.08;
    const orbit = elapsed / 1400;
    if (!reducedMotion) glyph.setRotation(orbit * 0.42);
    seal.setAlpha(0.52 + 0.26 * focus + 0.2 * energy);
    groundLight.setAlpha(0.27 + 0.19 * focus + 0.27 * energy);
    const tip = spritePoint(pose[2], pose[3]);
    const size = (64 + 24 * focus + 77 * energy + pulse * 54) * scale;
    halo.setPosition(tip.x, tip.y).setDisplaySize(size, size).setAlpha(0.32 + 0.29 * focus + 0.35 * energy + pulse);
    motes.forEach((mote, index) => {
      const angle = orbit + index * Math.PI * 2 / motes.length;
      const rise = (elapsed / 2050 + index / motes.length) % 1;
      mote.setPosition(x + Math.cos(angle) * (71 + 22 * rise) * scale,
        footY + Math.sin(angle) * 21 * scale - rise * (89 + 35 * focus) * scale);
      mote.setAlpha(Math.sin(rise * Math.PI) * (0.32 + 0.4 * focus + 0.25 * energy));
      mote.setRotation(angle * 0.5).setScale(0.65 + rise * 0.45);
    });
  }

  rest();
  update();
  scene.events.on("postupdate", update);
  scene.events.once("shutdown", () => scene.events.off("postupdate", update));

  function burst(critical, greeting) {
    const color = greeting ? 0xd5a6ff : 0xffd889;
    const ring = scene.add.ellipse(x, footY, 155 * scale, 51 * scale)
      .setStrokeStyle(2.6 * scale, color, 0.95).setDepth(11);
    scene.tweens.add({ targets: ring, scale: reducedMotion ? 1 : 1.68, alpha: 0, duration: 480,
      ease: "Cubic.easeOut", onComplete: () => ring.destroy() });
    const tip = spritePoint(pose[2], pose[3]);
    const flare = scene.add.image(tip.x, tip.y, greeting ? violet : gold).setDepth(12).setScale(0.68 * scale);
    scene.tweens.add({ targets: flare, alpha: 0, scale: (critical ? 1.95 : 1.38) * scale, duration: 380,
      ease: "Quad.easeOut", onComplete: () => flare.destroy() });
    if (reducedMotion) return;
    const count = critical ? 14 : 9;
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      const spark = scene.add.star(tip.x, tip.y, 4, 2.4 * scale, 8 * scale, i % 2 ? color : 0xf4e2ff)
        .setDepth(12).setRotation(angle);
      const distance = (44 + 19 * (i % 3)) * scale;
      scene.tweens.add({ targets: spark, x: tip.x + Math.cos(angle) * distance,
        y: tip.y + Math.sin(angle) * distance - 18 * scale, angle: spark.angle + 50,
        scale: 0.3, alpha: 0, duration: 340 + i % 3 * 70, ease: "Cubic.easeOut", onComplete: () => spark.destroy() });
    }
  }

  function tapImpact(contact) {
    const point = spritePoint(...contact);
    const light = scene.add.image(point.x, point.y - 2 * scale, violet)
      .setDepth(11).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(74 * scale, 52 * scale);
    scene.tweens.add({ targets: light, alpha: 0, scaleX: light.scaleX * 2.35, scaleY: light.scaleY * 1.35,
      duration: 420, ease: "Cubic.easeOut", onComplete: () => light.destroy() });

    [0xdcaeff, 0xffdda1].forEach((color, index) => {
      const ripple = scene.add.ellipse(point.x, point.y, 56 * scale, 21 * scale)
        .setDepth(9).setStrokeStyle(3 * scale, color).setAlpha(0);
      scene.tweens.add({ targets: ripple, delay: index * 95, alpha: { from: 0.92, to: 0 },
        scale: { from: 0.56, to: 4.1 - index * 0.9 }, duration: 500, ease: "Cubic.easeOut",
        onComplete: () => ripple.destroy() });
    });
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const spark = scene.add.star(point.x, point.y, 4, 1.5 * scale, 5.5 * scale,
        i % 2 ? 0xe4c2ff : 0xffdf9e).setDepth(11).setRotation(angle);
      scene.tweens.add({ targets: spark, x: point.x + Math.cos(angle) * 63 * scale,
        y: point.y + Math.sin(angle) * 20 * scale - (19 + i % 3 * 11) * scale,
        alpha: 0, scale: 0.25, ease: "Cubic.easeOut", duration: 340 + i % 3 * 60,
        onComplete: () => spark.destroy() });
    }
  }

  function cast({ critical = false, onReveal } = {}) {
    if (casting || !wizard.active) return;
    casting = true;
    const greeting = Boolean(onReveal);
    const finish = () => {
      rest();
      halo.setTexture(violet);
      casting = false;
      onReveal?.();
    };
    if (reducedMotion) {
      burst(critical, greeting);
      scene.time.delayedCall(90, finish);
      return;
    }

    castLight = { amount: 0 };
    if (greeting && canTap) {
      let impactPlayed = false;
      const trackStaff = (_animation, frame) => {
        const index = frame.textureFrame;
        const points = tapPoints.staff[index];
        pose = [...tapPoints.anchor, ...points.orb];
        if (index >= TAP_CONTACT && !impactPlayed) {
          impactPlayed = true;
          tapImpact(tapPoints.staff[TAP_CONTACT].tip);
        }
      };
      scene.tweens.add({ targets: castLight, amount: 1, duration: 440,
        yoyo: true, ease: "Sine.easeInOut" });
      wizard.on("animationupdate", trackStaff);
      wizard.once(`animationcomplete-${TAP_ANIMATION}`, () => {
        wizard.off("animationupdate", trackStaff);
        finish();
      });
      wizard.play(TAP_ANIMATION);
      return;
    }

    halo.setTexture(greeting ? violet : gold);
    scene.tweens.add({ targets: castLight, amount: 1, duration: 305, yoyo: true, ease: "Sine.easeInOut" });
    [45, 151, 235, 281, 333].forEach((delay, index) => {
      scene.time.delayedCall(delay, () => {
        applyPose(castKey(index), CAST[index]);
        if (index === CAST.length - 1) burst(critical, greeting);
      });
    });
    scene.time.delayedCall(470, () => applyPose(castKey(0), CAST[0]));
    scene.time.delayedCall(535, finish);
  }

  return { hitArea, focus(value) { focused = value; }, cast };
}
