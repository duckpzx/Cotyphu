import { GAME_ICONS_PATH, registerPhaserGameIconFrames } from "../utils/gameIcons.js";

const LAB_ICONS = "lab_station_icons";
const FONT = "Signika, Arial, sans-serif";

export const LAB_STATIONS = {
  upgrade: {
    title: "NÂNG CẤP THẺ BÀI", caption: "Lò phép của phù thủy", icon: "star_ribbon",
    surface: "#7349af", accent: 0xdbaeff, width: 229,
    beamTop: "#fae6ff", beamMid: "#c054ff", beamBot: "#5e17c9",
  },
  codex: {
    title: "BÁCH KHOA", caption: "Tra cứu chiến thuật", icon: "book",
    surface: "#a35f25", accent: 0xffd18a, width: 190,
    beamTop: "#fff7cc", beamMid: "#ffaa1d", beamBot: "#d95308",
  },
  quiz: {
    title: "LUYỆN THI 60S", caption: "Thử thách kiến thức", icon: "clock",
    surface: "#206cbe", accent: 0x95dfff, width: 200,
    beamTop: "#e6fcff", beamMid: "#22c4ff", beamBot: "#0954cc",
  },
  craft: {
    title: "CHẾ TẠO BÙA", caption: "Bùa trợ chiến", icon: "potion_blue",
    surface: "#088589", accent: 0x94f1da, width: 190,
    beamTop: "#defff6", beamMid: "#1ae0a5", beamBot: "#05756c",
  },
  raid: {
    title: "ĐỘT KÍCH DI TÍCH", caption: "Sắp ra mắt", icon: "lock",
    surface: "#445265", accent: 0xffd688, width: 228,
    beamTop: "#fff4d6", beamMid: "#d4a448", beamBot: "#5c4a2a",
  },
};

function hexToRgb(hex) {
  const clean = String(hex || "#38bdf8").replace("#", "");
  const n = parseInt(clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean, 16);
  if (!Number.isFinite(n)) return [56, 189, 248];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function preloadLabInterface(scene) {
  if (!scene.textures.exists(LAB_ICONS)) scene.load.image(LAB_ICONS, GAME_ICONS_PATH);
}

export function createLabBackdrop(scene, width, height) {
  registerPhaserGameIconFrames(scene, LAB_ICONS);
  const key = `lab_atmosphere_${width}x${height}`;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, width, height);
    const ctx = texture.getContext();
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, "rgba(12, 31, 67, .60)");
    shade.addColorStop(0.22, "rgba(18, 39, 78, .13)");
    shade.addColorStop(0.47, "rgba(24, 48, 85, .04)");
    shade.addColorStop(0.75, "rgba(18, 44, 84, .13)");
    shade.addColorStop(1, "rgba(13, 35, 72, .42)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    texture.refresh();
  }
  scene.add.image(width / 2, height / 2, key).setDepth(1);
}

function crystalPlate(scene, width, height, accent, color, bright = false) {
  const key = `lab_station_${width}x${height}_${accent}_${bright}`;
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, width * 2, height * 2);
  const ctx = texture.getContext();
  ctx.scale(2, 2);
  const edge = `#${accent.toString(16).padStart(6, "0")}`;
  ctx.beginPath();
  ctx.roundRect(1, 1, width - 2, height - 2, 11);
  const surface = ctx.createLinearGradient(0, 0, 0, height);
  surface.addColorStop(0, color);
  surface.addColorStop(0.48, color);
  surface.addColorStop(1, "#14274d");
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 0, width, height);
  sheen.addColorStop(0, `${edge}50`);
  sheen.addColorStop(0.57, bright ? "#ffffff32" : "#10205144");
  sheen.addColorStop(1, `${edge}39`);
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff09";
  for (let x = 0; x < width; x += 28) ctx.fillRect(x, 0, 14, height);
  for (let y = 0; y < height; y += 28) ctx.fillRect(0, y, width, 14);
  ctx.fillStyle = "#ffffff0d";
  ctx.fillRect(0, 0, width, height * .46);
  ctx.fillStyle = "#ffffff29";
  ctx.fillRect(0, 1, width, 2);
  ctx.restore();
  ctx.strokeStyle = bright ? edge : `${edge}bc`;
  ctx.lineWidth = bright ? 1.6 : 1.2;
  ctx.stroke();
  texture.refresh();
  return key;
}

function labIcon(scene, x, y, frame, size) {
  if (!scene.textures.get(LAB_ICONS).has(frame)) return null;
  const icon = scene.add.image(x, y, LAB_ICONS, frame);
  return icon.setScale(size / Math.max(icon.width, icon.height));
}

export function createLabHeading(scene) {
  scene.add.text(98, 48, "NGHIÊN CỨU", {
    fontFamily: "Signika",
    fontSize: "32px",
    color: "#ffffff",
    fontStyle: "bold",
    stroke: "#003388",
    strokeThickness: 6,
    shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
  }).setOrigin(0, 0.5).setPadding(8, 6, 8, 6).setDepth(201);
}

/**
 * Dựng texture khối cột ánh sáng hình nón/trụ chuyển sắc 3 màu rực rỡ (2x HiDPI):
 * - mode "rich": lớp màu bão hòa đặt dưới để nổi bật rực rỡ ngay cả trên nền tuyết sáng
 * - mode "add":  lớp hào quang năng lượng ADD + lõi tia sáng trắng rực nối từ bệ đá lên biển mục
 */
function buildBeaconBeamTex(scene, height, { beamTop, beamMid, beamBot }, mode = "add") {
  const bh = Math.max(48, Math.round(height));
  const bw = 96;
  const tag = `${beamTop}_${beamMid}_${beamBot}`.replace(/#/g, "");
  const key = `lab_beacon_beam_v2_${mode}_${bw}x${bh}_${tag}`;
  if (scene.textures.exists(key)) return { key, w: bw, h: bh };

  const [tr, tg, tb] = hexToRgb(beamTop);
  const [mr, mg, mb] = hexToRgb(beamMid);
  const [br, bg, bb] = hexToRgb(beamBot);

  const tex = scene.textures.createCanvas(key, bw * 2, bh * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);

  const cx = bw / 2;
  const topHalfW = 19;
  const botHalfW = 39;

  const traceCone = (scaleX = 1) => {
    const thw = topHalfW * scaleX;
    const bhw = botHalfW * scaleX;
    ctx.beginPath();
    ctx.moveTo(cx - thw, 0);
    ctx.lineTo(cx + thw, 0);
    ctx.quadraticCurveTo(cx + (thw + bhw) * 0.48, bh * 0.52, cx + bhw, bh);
    ctx.lineTo(cx - bhw, bh);
    ctx.quadraticCurveTo(cx - (thw + bhw) * 0.48, bh * 0.52, cx - thw, 0);
    ctx.closePath();
  };

  if (mode === "rich") {
    ctx.save();
    traceCone(1.0);
    ctx.clip();

    const vGrad = ctx.createLinearGradient(0, 0, 0, bh);
    vGrad.addColorStop(0.00, `rgba(${mr}, ${mg}, ${mb}, 0.56)`);
    vGrad.addColorStop(0.32, `rgba(${br}, ${bg}, ${bb}, 0.36)`);
    vGrad.addColorStop(0.76, `rgba(${mr}, ${mg}, ${mb}, 0.54)`);
    vGrad.addColorStop(1.00, `rgba(${br}, ${bg}, ${bb}, 0.72)`);
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, bw, bh);

    ctx.globalCompositeOperation = "destination-in";
    const hFade = ctx.createLinearGradient(0, 0, bw, 0);
    hFade.addColorStop(0.00, "rgba(0,0,0,0)");
    hFade.addColorStop(0.24, "rgba(0,0,0,0.55)");
    hFade.addColorStop(0.50, "rgba(0,0,0,1)");
    hFade.addColorStop(0.76, "rgba(0,0,0,0.55)");
    hFade.addColorStop(1.00, "rgba(0,0,0,0)");
    ctx.fillStyle = hFade;
    ctx.fillRect(0, 0, bw, bh);
    ctx.restore();
  } else {
    const drawLayer = (scaleX, stops) => {
      ctx.save();
      traceCone(scaleX);
      ctx.clip();
      const lg = ctx.createLinearGradient(0, 0, 0, bh);
      stops.forEach(([pos, col]) => lg.addColorStop(pos, col));
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, bw, bh);

      ctx.globalCompositeOperation = "destination-in";
      const hf = ctx.createLinearGradient(cx - botHalfW * scaleX, 0, cx + botHalfW * scaleX, 0);
      hf.addColorStop(0.00, "rgba(0,0,0,0)");
      hf.addColorStop(0.26, "rgba(0,0,0,0.68)");
      hf.addColorStop(0.50, "rgba(0,0,0,1)");
      hf.addColorStop(0.74, "rgba(0,0,0,0.68)");
      hf.addColorStop(1.00, "rgba(0,0,0,0)");
      ctx.fillStyle = hf;
      ctx.fillRect(0, 0, bw, bh);
      ctx.restore();
    };

    drawLayer(1.05, [
      [0.00, `rgba(${tr}, ${tg}, ${tb}, 0.62)`],
      [0.45, `rgba(${mr}, ${mg}, ${mb}, 0.42)`],
      [0.85, `rgba(${mr}, ${mg}, ${mb}, 0.68)`],
      [1.00, `rgba(${tr}, ${tg}, ${tb}, 0.85)`],
    ]);

    drawLayer(0.56, [
      [0.00, `rgba(255, 255, 255, 0.78)`],
      [0.35, `rgba(${tr}, ${tg}, ${tb}, 0.56)`],
      [0.75, `rgba(${mr}, ${mg}, ${mb}, 0.74)`],
      [1.00, `rgba(255, 255, 255, 0.90)`],
    ]);

    ctx.save();
    [-1, 1].forEach((dir) => {
      const sg = ctx.createLinearGradient(0, 0, 0, bh);
      sg.addColorStop(0.0, `rgba(${tr}, ${tg}, ${tb}, 0.75)`);
      sg.addColorStop(0.5, `rgba(${mr}, ${mg}, ${mb}, 0.45)`);
      sg.addColorStop(1.0, `rgba(255, 255, 255, 0.82)`);
      ctx.strokeStyle = sg;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + dir * 7, 2);
      ctx.quadraticCurveTo(cx + dir * 13, bh * 0.52, cx + dir * 18, bh - 2);
      ctx.stroke();
    });

    const coreGrad = ctx.createLinearGradient(0, 0, 0, bh);
    coreGrad.addColorStop(0.00, "#ffffff");
    coreGrad.addColorStop(0.50, `rgba(${tr}, ${tg}, ${tb}, 0.92)`);
    coreGrad.addColorStop(1.00, "#ffffff");
    ctx.strokeStyle = coreGrad;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = `rgb(${mr}, ${mg}, ${mb})`;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(cx, 1);
    ctx.lineTo(cx, bh - 1);
    ctx.stroke();
    ctx.restore();
  }

  tex.refresh();
  return { key, w: bw, h: bh };
}

/**
 * Dựng vòng ma pháp phát sáng dưới bệ đá (2x HiDPI) có hào quang chuyển sắc, vòng năng lượng kép và điểm sáng tâm.
 */
function buildPedestalPortalTex(scene, { beamTop, beamMid, beamBot }) {
  const bw = 114, bh = 42;
  const tag = `${beamTop}_${beamMid}_${beamBot}`.replace(/#/g, "");
  const key = `lab_portal_base_v2_${tag}`;
  if (scene.textures.exists(key)) return { key, w: bw, h: bh };

  const [tr, tg, tb] = hexToRgb(beamTop);
  const [mr, mg, mb] = hexToRgb(beamMid);
  const [br, bg, bb] = hexToRgb(beamBot);

  const tex = scene.textures.createCanvas(key, bw * 2, bh * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  const cx = bw / 2, cy = bh / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, bh / bw);
  const outer = ctx.createRadialGradient(0, 0, 4, 0, 0, bw * 0.48);
  outer.addColorStop(0.00, `rgba(255, 255, 255, 0.95)`);
  outer.addColorStop(0.24, `rgba(${tr}, ${tg}, ${tb}, 0.85)`);
  outer.addColorStop(0.56, `rgba(${mr}, ${mg}, ${mb}, 0.56)`);
  outer.addColorStop(0.84, `rgba(${br}, ${bg}, ${bb}, 0.24)`);
  outer.addColorStop(1.00, `rgba(${br}, ${bg}, ${bb}, 0)`);
  ctx.fillStyle = outer;
  ctx.fillRect(-bw / 2, -bw / 2, bw, bw);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = `rgb(${mr}, ${mg}, ${mb})`;
  ctx.shadowBlur = 7;
  ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, 0.96)`;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 40, 13.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = `rgba(255, 255, 255, 0.85)`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 30, 9.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 16, 5.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  [[40, 0], [-40, 0], [0, 13.2], [0, -13.2]].forEach(([ox, oy]) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  tex.refresh();
  return { key, w: bw, h: bh };
}

/**
 * Dải ánh sáng khóa chân ngay mép dưới biển mục (nối liền trụ sáng vào khung chữ).
 */
function buildDockFlareTex(scene, { beamTop, beamMid }) {
  const bw = 128, bh = 28;
  const tag = `${beamTop}_${beamMid}`.replace(/#/g, "");
  const key = `lab_dock_flare_v2_${tag}`;
  if (scene.textures.exists(key)) return { key, w: bw, h: bh };

  const [tr, tg, tb] = hexToRgb(beamTop);
  const [mr, mg, mb] = hexToRgb(beamMid);

  const tex = scene.textures.createCanvas(key, bw * 2, bh * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  const cx = bw / 2, cy = bh / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.24);
  const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, bw * 0.48);
  rg.addColorStop(0.0, "#ffffff");
  rg.addColorStop(0.28, `rgba(${tr}, ${tg}, ${tb}, 0.92)`);
  rg.addColorStop(0.65, `rgba(${mr}, ${mg}, ${mb}, 0.45)`);
  rg.addColorStop(1.0, `rgba(${mr}, ${mg}, ${mb}, 0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(-bw / 2, -bw / 2, bw, bw);
  ctx.restore();

  const line = ctx.createLinearGradient(8, cy, bw - 8, cy);
  line.addColorStop(0.0, `rgba(${mr}, ${mg}, ${mb}, 0)`);
  line.addColorStop(0.25, `rgba(${tr}, ${tg}, ${tb}, 0.95)`);
  line.addColorStop(0.50, "#ffffff");
  line.addColorStop(0.75, `rgba(${tr}, ${tg}, ${tb}, 0.95)`);
  line.addColorStop(1.0, `rgba(${mr}, ${mg}, ${mb}, 0)`);
  ctx.fillStyle = line;
  ctx.fillRect(8, cy - 1.2, bw - 16, 2.4);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = `rgb(${mr}, ${mg}, ${mb})`;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.moveTo(0, -4.5);
  ctx.lineTo(5.5, 0);
  ctx.lineTo(0, 4.5);
  ctx.lineTo(-5.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  tex.refresh();
  return { key, w: bw, h: bh };
}

function buildSparkOrbTex(scene, colorHex) {
  const clean = String(colorHex || "#ffffff").replace("#", "");
  const key = `lab_spark_orb_v2_${clean}`;
  if (scene.textures.exists(key)) return key;
  const [r, g, b] = hexToRgb(colorHex);
  const S = 20;
  const tex = scene.textures.createCanvas(key, S * 2, S * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  const c = S / 2;
  const rg = ctx.createRadialGradient(c, c, 0.5, c, c, c);
  rg.addColorStop(0.0, "#ffffff");
  rg.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, 0.92)`);
  rg.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, 0.25)`);
  rg.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  tex.refresh();
  return key;
}

function addStationBeacon(scene, x, fromY, floorY, stationCfg, still, widthScale = 1) {
  const { accent, beamMid, beamBot } = stationCfg;
  const pillarH = Math.max(48, Math.round(floorY - fromY + 6));
  const midY = Math.round((fromY + floorY) / 2);

  // 1) Vòng ma pháp phát sáng trên mặt bệ đá
  const portalBase = buildPedestalPortalTex(scene, stationCfg);
  const baseShade = scene.add.ellipse(x, floorY + 1, 86 * widthScale, 28 * widthScale, parseInt(beamBot.slice(1), 16), 0.34).setDepth(6.5);
  const baseGlow = scene.add.image(x, floorY, portalBase.key)
    .setDisplaySize(portalBase.w * widthScale, portalBase.h * widthScale)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.95)
    .setDepth(7.6);

  // 2) Khối trụ ánh sáng chuyển sắc 2 lớp (lớp màu bão hòa dưới + lớp hào quang ADD rực rỡ trên)
  const richBeamTex = buildBeaconBeamTex(scene, pillarH, stationCfg, "rich");
  const addBeamTex  = buildBeaconBeamTex(scene, pillarH, stationCfg, "add");

  const beamRich = scene.add.image(x, midY, richBeamTex.key)
    .setDisplaySize(richBeamTex.w * widthScale, pillarH)
    .setAlpha(0.76)
    .setDepth(7.2);

  const beamAdd = scene.add.image(x, midY, addBeamTex.key)
    .setDisplaySize(addBeamTex.w * widthScale, pillarH)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.92)
    .setDepth(8.2);

  // 3) Tia sáng khóa tiếp xúc ngay mép dưới biển mục
  const dockTex = buildDockFlareTex(scene, stationCfg);
  const dockFlare = scene.add.image(x, fromY + 1, dockTex.key)
    .setDisplaySize(dockTex.w * Math.min(1.22, widthScale), dockTex.h)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.92)
    .setDepth(26.5);

  if (!still) {
    scene.tweens.add({
      targets: [beamAdd, baseGlow],
      alpha: { from: 0.76, to: 1.0 },
      duration: 1550,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    scene.tweens.add({
      targets: dockFlare,
      alpha: { from: 0.72, to: 1.0 },
      scaleX: { from: dockFlare.scaleX * 0.92, to: dockFlare.scaleX * 1.12 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // 2 vòng sóng năng lượng dâng từ bệ đá thu nhỏ dần lên tới biển mục
    for (let i = 0; i < 2; i++) {
      const wave = scene.add.ellipse(x, floorY, 68 * widthScale, 21 * widthScale, accent, 0.08)
        .setStrokeStyle(2.1, accent, 0.92)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(8.5)
        .setAlpha(0);
      scene.tweens.add({
        targets: wave,
        y: { from: floorY, to: fromY + 6 },
        scaleX: { from: 1.08, to: 0.44 },
        scaleY: { from: 1.08, to: 0.44 },
        alpha: { from: 0.95, to: 0 },
        duration: 1850,
        delay: i * 925,
        repeat: -1,
        ease: "Cubic.easeOut",
      });
    }

    // 7 hạt sáng & ngôi sao 4 cánh bay rực rỡ dọc theo cột ánh sáng từ chân lên mục
    const orbKey = buildSparkOrbTex(scene, beamMid);
    for (let i = 0; i < 7; i++) {
      const spreadX = (i - 3) * 9.5 * widthScale;
      const startX = x + spreadX;
      const endX = x + spreadX * 0.35;
      const isStar = i % 2 === 0;
      const particle = isStar
        ? scene.add.star(startX, floorY, 4, 1.8, 5.6, i % 4 === 0 ? 0xffffff : accent)
            .setBlendMode(Phaser.BlendModes.ADD).setDepth(8.8).setAlpha(0)
        : scene.add.image(startX, floorY, orbKey)
            .setDisplaySize(10 + (i % 3) * 3, 10 + (i % 3) * 3)
            .setBlendMode(Phaser.BlendModes.ADD).setDepth(8.8).setAlpha(0);

      scene.tweens.add({
        targets: particle,
        x: { from: startX, to: endX },
        y: { from: floorY - 2, to: fromY + 4 },
        alpha: { from: 0.98, to: 0 },
        angle: isStar ? { from: 0, to: 95 } : 0,
        duration: 1450 + (i % 3) * 320,
        delay: i * 260,
        repeat: -1,
        ease: "Sine.easeOut",
      });
    }
  }

  const baseAddSX = beamAdd.scaleX;
  const baseRichSX = beamRich.scaleX;
  return {
    setHover: (active) => {
      beamRich.setAlpha(active ? 0.94 : 0.76);
      baseShade.setAlpha(active ? 0.48 : 0.34);
      if (!still) {
        scene.tweens.add({
          targets: beamAdd,
          scaleX: active ? baseAddSX * 1.18 : baseAddSX,
          duration: 150,
          ease: "Quad.easeOut",
        });
        scene.tweens.add({
          targets: beamRich,
          scaleX: active ? baseRichSX * 1.12 : baseRichSX,
          duration: 150,
          ease: "Quad.easeOut",
        });
      }
    },
  };
}

export function createLabStation(scene, key, x, y, { floorY = null, beamWidthScale = 1, skipFloorZone = false, onOpen, onHover } = {}) {
  const cfg = LAB_STATIONS[key];
  const { title, caption, icon, accent, width, surface } = cfg;
  const height = key === "upgrade" ? 52 : 48;
  const safeX = Phaser.Math.Clamp(x, width / 2 + 14, scene.scale.width - width / 2 - 14);
  const still = Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const beacon = floorY !== null ? addStationBeacon(scene, safeX, y + height / 2, floorY, cfg, still, beamWidthScale) : null;

  const group = scene.add.container(safeX, y).setDepth(26).setName(`lab-station-${key}`);
  const plate = crystalPlate(scene, width, height, accent, surface);
  const bright = crystalPlate(scene, width, height, accent, surface, true);
  const backing = scene.add.image(0, 0, plate).setDisplaySize(width, height);
  const shadow = scene.add.image(0, 3, plate).setDisplaySize(width, height).setTintFill(0x071735).setAlpha(.46);
  const iconX = 23 - width / 2;
  const glyph = labIcon(scene, iconX, 0, icon, 33);
  const tint = `#${accent.toString(16).padStart(6, "0")}`;
  const label = scene.add.text(46 - width / 2, -7, title, {
    fontFamily: FONT, fontSize: "13.5px", fontStyle: "bold", color: "#fffaf0",
    stroke: "#142039", strokeThickness: 2.1, resolution: 2,
  }).setOrigin(0, 0.5);
  label.setScale(Math.min(1, (width - 68) / Math.max(1, label.width)), 1);
  const description = scene.add.text(46 - width / 2, 9, caption, {
    fontFamily: FONT, fontSize: "11.5px", fontStyle: "bold", color: tint, resolution: 2, stroke: "#16244d", strokeThickness: 1.8,
  }).setOrigin(0, 0.5);
  group.add([shadow, backing, glyph, label, description].filter(Boolean));
  if (!onOpen) {
    label.setColor("#d8e1ef");
    backing.setTint(0xc8ccda);
    return group;
  }
  const arrow = scene.add.graphics().lineStyle(1.7, accent, 0.9).strokePoints([
    { x: width / 2 - 17, y: -4 }, { x: width / 2 - 12, y: 0 }, { x: width / 2 - 17, y: 4 },
  ]);
  const zone = scene.add.zone(0, 0, width, height).setInteractive({ cursor: "pointer" });
  group.add([arrow, zone]);
  function setHover(state) {
    backing.setTexture(state ? bright : plate).setDisplaySize(width, height);
    beacon?.setHover?.(state);
    if (!still) {
      scene.tweens.killTweensOf(group);
      scene.tweens.add({ targets: group, y: state ? y - 3 : y, duration: 145, ease: "Quad.easeOut" });
    }
    onHover?.(state);
  }
  if (floorY !== null && !skipFloorZone) {
    scene.add.zone(safeX, floorY, 114, 50).setDepth(9).setInteractive({ cursor: "pointer" })
      .on("pointerover", () => setHover(true)).on("pointerout", () => setHover(false))
      .on("pointerup", () => { setHover(false); onOpen(); });
  }
  group.setStationHover = setHover;
  zone.on("pointerover", () => setHover(true));
  zone.on("pointerout", () => setHover(false));
  zone.on("pointerup", () => { setHover(false); onOpen(); });
  return group;
}
