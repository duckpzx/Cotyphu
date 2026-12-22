/**
 * profileCardView.js — Shared 2-column Profile Card renderer
 * Dùng chung cho cả:
 *  - LobbyScene (_openMyProfilePanel -> Tab THÔNG TIN)
 *  - PlayerProfilePanel (xem hồ sơ bạn bè / người lạ trong FriendPanel, RoomScene, BoardScene)
 */
import { tarotLevelKey, tarotImagePath } from "./tarotLevel.js";
import { setCharacterWing } from "./wingAnimation.js";
import { renderAvatarBadge } from "./avatarBadge.js";
import { drawCandyStripedFrame } from "./creamPanel.js";
import { drawRecessedInfoTray } from "./charSkillCard.js";
import { createJellyBadge } from "./jellyBadge.js";
import { createPhaserVipBadge, fetchMyVipStatus, openVipModal } from "./vipBadge.js";
import { normalizeVipTier } from "../shared/vipTiers.js";
import EcoinManager from "../server/utils/ecoinManager.js";
import { fetchSeasonStanding, seasonProfileArt } from "./rankSeasonClient.js";
import { openSeasonProgressModal } from "./rankingModal.js";
import { isRankBoard, RANK_BOARDS } from "../shared/rankSeasonCosmetics.js";
import { SEASON_RANKS, seasonRankIcon, seasonRankProgress } from "../shared/seasonRanks.js";
import { RANK_PODIUM_THEMES, rankingGuardianArt } from "./rankingVisuals.js";
import { GAME_ICONS_PATH, registerPhaserGameIconFrames } from "./gameIcons.js";

const PROF_ICON_TEX_KEY = "prof_shared_game_icons";
function attachProfileGameIcon(scene, x, y, frameName, size, depth, reg, isAlive, { shadow = false, angle = 0 } = {}) {
  const spawn = () => {
    if (!isAlive() || !scene?.textures?.exists?.(PROF_ICON_TEX_KEY)) return;
    registerPhaserGameIconFrames(scene, PROF_ICON_TEX_KEY);
    const tex = scene.textures.get(PROF_ICON_TEX_KEY);
    if (!tex?.has?.(frameName)) return;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const img = reg(scene.add.image(rx, ry, PROF_ICON_TEX_KEY, frameName).setOrigin(0.5).setDepth(depth));
    const maxDim = Math.max(1, img.width, img.height);
    const sc = size / maxDim;
    img.setScale(sc).setAngle(angle);
    if (shadow) {
      reg(
        scene.add.image(rx + 1.8, ry + 3.2, PROF_ICON_TEX_KEY, frameName)
          .setOrigin(0.5)
          .setDepth(depth - 0.1)
          .setScale(sc * 1.03)
          .setAngle(angle)
          .setTintFill(0x4a2906)
          .setAlpha(0.32)
      );
    }
  };
  if (scene.textures.exists(PROF_ICON_TEX_KEY)) {
    spawn();
    return;
  }
  if (!scene._profIconWaiters) scene._profIconWaiters = [];
  scene._profIconWaiters.push(spawn);
  if (!scene._profIconLoading) {
    scene._profIconLoading = true;
    scene.load.once(`filecomplete-image-${PROF_ICON_TEX_KEY}`, () => {
      scene._profIconLoading = false;
      registerPhaserGameIconFrames(scene, PROF_ICON_TEX_KEY);
      const q = scene._profIconWaiters || [];
      scene._profIconWaiters = [];
      q.forEach((fn) => { try { fn(); } catch {} });
    });
    scene.load.image(PROF_ICON_TEX_KEY, GAME_ICONS_PATH);
    if (!scene.load.isLoading()) scene.load.start();
  }
}

function getGuardianAuraTex(scene, paletteKey = "gold") {
  const pal = HEADER_PRESTIGE_PALETTES[paletteKey] || HEADER_PRESTIGE_PALETTES.gold;
  const key = `prof_guard_aura_v1_${paletteKey}`;
  if (scene.textures.exists(key)) return key;
  const S = 148, dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = S * dpr; cvs.height = S * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);
  const [mr, mg, mb] = pal.mid;
  const [gr, gg, gb] = pal.glow;
  const c = S / 2;
  const rg = ctx.createRadialGradient(c, c, 4, c, c, c);
  rg.addColorStop(0.00, `rgba(255, 254, 240, 0.85)`);
  rg.addColorStop(0.24, `rgba(${gr}, ${gg}, ${gb}, 0.62)`);
  rg.addColorStop(0.58, `rgba(${mr}, ${mg}, ${mb}, 0.24)`);
  rg.addColorStop(1.00, `rgba(${mr}, ${mg}, ${mb}, 0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  scene.textures.addCanvas(key, cvs);
  return key;
}

function getGuardianRaysTex(scene, paletteKey = "gold") {
  const pal = HEADER_PRESTIGE_PALETTES[paletteKey] || HEADER_PRESTIGE_PALETTES.gold;
  const key = `prof_guard_rays_v1_${paletteKey}`;
  if (scene.textures.exists(key)) return key;
  const S = 160, dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = S * dpr; cvs.height = S * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);
  const [gr, gg, gb] = pal.glow;
  const c = S / 2;

  ctx.save();
  ctx.translate(c, c);
  const rayCount = 10;
  for (let i = 0; i < rayCount; i++) {
    ctx.rotate((Math.PI * 2) / rayCount);
    const rg = ctx.createLinearGradient(0, 0, c, 0);
    rg.addColorStop(0.00, `rgba(255, 253, 232, 0.34)`);
    rg.addColorStop(0.45, `rgba(${gr}, ${gg}, ${gb}, 0.16)`);
    rg.addColorStop(1.00, `rgba(${gr}, ${gg}, ${gb}, 0)`);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(c, -8.5);
    ctx.lineTo(c, 8.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  scene.textures.addCanvas(key, cvs);
  return key;
}

function getProfileStatCardTex(scene, w, h, variant = "win") {
  const W = Math.round(w);
  const H = Math.round(h);
  const key = `prof_stat_card_v2_${W}x${H}_${variant}`;
  if (scene.textures.exists(key)) return key;
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = W * dpr; cvs.height = H * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const pal = variant === "win"
    ? {
        edgeA: "#ffe066", edgeB: "#e5890a",
        washA: "rgba(255, 190, 46, 0.34)", washB: "rgba(255, 206, 92, 0.08)",
        glow: "rgba(255, 210, 74, 0.45)", border: "#cfa658", spark: "#f5a51a",
      }
    : {
        edgeA: "#7de0ff", edgeB: "#1980db",
        washA: "rgba(56, 178, 255, 0.28)", washB: "rgba(96, 196, 255, 0.06)",
        glow: "rgba(90, 194, 255, 0.40)", border: "#b9a87a", spark: "#38a6f0",
      };
  const rad = 11;

  // Đổ bóng mềm tạo độ nổi 3D trên nền khay
  ctx.save();
  ctx.shadowColor = "rgba(92, 56, 12, 0.16)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1.5;
  drawRoundRectPath(ctx, 1, 1, W - 2, H - 2, rad);
  ctx.fillStyle = "#f4e4bd";
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundRectPath(ctx, 1, 1, W - 2, H - 2, rad);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#fffef9");
  bg.addColorStop(1, "#f5e6c2");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Dải màu chuyển sắc mượt từ trái sang phải (không dùng vòng tròn)
  const wash = ctx.createLinearGradient(0, 0, W * 0.72, 0);
  wash.addColorStop(0.00, pal.washA);
  wash.addColorStop(0.45, pal.washB);
  wash.addColorStop(1.00, "rgba(255,255,255,0)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);

  // Vầng hào quang sáng tỏa mềm ngay sau icon 3D
  const rg = ctx.createRadialGradient(21, H / 2, 2, 21, H / 2, 30);
  rg.addColorStop(0, pal.glow);
  rg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 62, H);

  // Thanh điểm nhấn ánh kim sắc nét chạy dọc mép trái
  const leftEdge = ctx.createLinearGradient(0, 2, 0, H - 2);
  leftEdge.addColorStop(0, pal.edgeA);
  leftEdge.addColorStop(1, pal.edgeB);
  ctx.fillStyle = leftEdge;
  ctx.fillRect(1, 2, 3.8, H - 4);

  // Vệt bóng kính cong mảnh sát đỉnh thẻ
  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  ctx.fillRect(6, 1.8, W - 12, 1.6);

  // 1 tia sao 4 cánh tinh tế góc trên phải cho thẻ Tham gia đỡ trống
  if (variant === "join") {
    drawFourPointSparkle(ctx, W - 12, 10, 4.2, pal.spark, 0.55);
  }
  ctx.restore();

  // Viền ngoài ấm sắc nét
  drawRoundRectPath(ctx, 1, 1, W - 2, H - 2, rad);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return key;
}

const HEADER_PRESTIGE_PALETTES = {
  gold:       { top: [217, 146, 26],  mid: [247, 201, 92],  glow: [255, 232, 148], line: "#ffe07d", sparkles: 8 },
  violet:     { top: [124, 58, 237],  mid: [192, 132, 252], glow: [240, 171, 252], line: "#e8a8ff", sparkles: 7 },
  azure:      { top: [2, 132, 199],   mid: [56, 189, 248],  glow: [165, 243, 252], line: "#8ae8ff", sparkles: 7 },
  tapsu:      { top: [78, 104, 140],  mid: [148, 174, 206], glow: [219, 234, 254], line: "#c8dcf4", sparkles: 2 },
  thuonggia:  { top: [2, 132, 199],   mid: [56, 189, 248],  glow: [186, 230, 253], line: "#8ae1ff", sparkles: 4 },
  trieuphu:   { top: [126, 34, 206],  mid: [192, 132, 252], glow: [243, 232, 255], line: "#dfb5ff", sparkles: 6 },
  typhu:      { top: [201, 130, 10],  mid: [251, 191, 36],  glow: [254, 240, 138], line: "#ffe57a", sparkles: 8 },
  huyenthoai: { top: [190, 18, 60],   mid: [251, 113, 133], glow: [254, 205, 211], line: "#ffb3be", sparkles: 9 },
};

const _prestigeImgCache = new Map();
function loadPrestigeHtmlImage(rawUrl) {
  if (!rawUrl) return Promise.resolve(null);
  const url = /^(https?:|data:|\/)/i.test(rawUrl) ? rawUrl : `/${rawUrl.replace(/^\.?\//, "")}`;
  if (_prestigeImgCache.has(url)) return _prestigeImgCache.get(url);
  const promise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
  _prestigeImgCache.set(url, promise);
  return promise;
}

function drawFourPointSparkle(ctx, cx, cy, r, color, alpha = 0.85) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const RANK_PLATE_THEMES = {
  tapsu: {
    bodyTop: "#243d63", bodyMid: "#162947", bodyBot: "#0d1a30",
    rimTop: "#e6f0fa", rimMid: "#8da9c9", rimBot: "#48607e",
    fillA: "#7dd3fc", fillB: "#38bdf8", fillGlow: "rgba(125,211,252,0.55)",
    nameColor: "#f2f8ff", tagColor: "#9cc2e6",
  },
  thuonggia: {
    bodyTop: "#11507a", bodyMid: "#0b3557", bodyBot: "#061f36",
    rimTop: "#d4f2ff", rimMid: "#38bdf8", rimBot: "#0369a1",
    fillA: "#7dd3fc", fillB: "#0ea5e9", fillGlow: "rgba(56,189,248,0.65)",
    nameColor: "#dcf7ff", tagColor: "#8ed8fa",
  },
  trieuphu: {
    bodyTop: "#522180", bodyMid: "#341357", bodyBot: "#1e0a38",
    rimTop: "#f7e0ff", rimMid: "#c084fc", rimBot: "#6b21a8",
    fillA: "#f0abfc", fillB: "#a855f7", fillGlow: "rgba(192,132,252,0.68)",
    nameColor: "#f7e3ff", tagColor: "#d9b3ff",
  },
  typhu: {
    bodyTop: "#633e09", bodyMid: "#402605", bodyBot: "#241402",
    rimTop: "#fff6bd", rimMid: "#f5b82e", rimBot: "#945f08",
    fillA: "#fef08a", fillB: "#f59e0b", fillGlow: "rgba(251,191,36,0.72)",
    nameColor: "#fff2ad", tagColor: "#f7d47c",
  },
  huyenthoai: {
    bodyTop: "#70112f", bodyMid: "#47091e", bodyBot: "#26040f",
    rimTop: "#ffd9e2", rimMid: "#ff5c77", rimBot: "#9f1239",
    fillA: "#fda4af", fillB: "#f43f5e", fillGlow: "rgba(255,102,122,0.75)",
    nameColor: "#ffe0e6", tagColor: "#ffb0be",
  },
};

function drawRoundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function buildRankPlateTexture(scene, key, {
  barW, barH, tierId, percent = 0, nextColor = null, hovered = false,
}) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const th = RANK_PLATE_THEMES[tierId] || RANK_PLATE_THEMES.tapsu;
  const padX = 8;
  const padY = 8;
  const cw = barW + padX * 2;
  const ch = barH + padY * 2;
  const dpr = 2;

  const cvs = document.createElement("canvas");
  cvs.width = Math.round(cw * dpr);
  cvs.height = Math.round(ch * dpr);
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const px = padX + 8; // chừa phần nhô ra của huy hiệu tròn bên trái
  const py = padY;
  const pw = barW - 8;
  const ph = barH;
  const rad = 11;

  // 1. Đổ bóng 3D mềm dưới thanh rank
  ctx.save();
  ctx.shadowColor = "rgba(42, 22, 4, 0.36)";
  ctx.shadowBlur = hovered ? 10 : 7;
  ctx.shadowOffsetY = 2.5;
  drawRoundRectPath(ctx, px, py, pw, ph, rad);
  ctx.fillStyle = th.bodyBot;
  ctx.fill();
  ctx.restore();

  // 2. Viền kim loại vát cạnh 3D bên ngoài
  const rimGrad = ctx.createLinearGradient(px, py, px, py + ph);
  rimGrad.addColorStop(0,   th.rimTop);
  rimGrad.addColorStop(0.5, th.rimMid);
  rimGrad.addColorStop(1,   th.rimBot);
  drawRoundRectPath(ctx, px, py, pw, ph, rad);
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // 3. Thân nền kính tối chuyển sắc bên trong viền kim loại
  const inset = 2;
  ctx.save();
  drawRoundRectPath(ctx, px + inset, py + inset, pw - inset * 2, ph - inset * 2, rad - 1.5);
  ctx.clip();

  const bodyGrad = ctx.createLinearGradient(px, py, px, py + ph);
  bodyGrad.addColorStop(0,    th.bodyTop);
  bodyGrad.addColorStop(0.52, th.bodyMid);
  bodyGrad.addColorStop(1,    th.bodyBot);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(px, py, pw, ph);

  // Vầng sáng tụ sau huy hiệu trái
  const leftGlow = ctx.createRadialGradient(px + 12, py + ph / 2, 2, px + 12, py + ph / 2, 68);
  leftGlow.addColorStop(0, th.fillGlow);
  leftGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = hovered ? 0.44 : 0.3;
  ctx.fillStyle = leftGlow;
  ctx.fillRect(px, py, 92, ph);
  ctx.restore();

  // Đường vân chéo thể thao tinh tế
  ctx.save();
  ctx.strokeStyle = hovered ? "rgba(255,255,255,0.075)" : "rgba(255,255,255,0.045)";
  ctx.lineWidth = 5;
  for (let sx = px - ph; sx < px + pw + ph; sx += 18) {
    ctx.beginPath();
    ctx.moveTo(sx, py + ph + 2);
    ctx.lineTo(sx + 16, py - 2);
    ctx.stroke();
  }
  ctx.restore();

  // Lớp bóng kính cong nửa trên
  const gloss = ctx.createLinearGradient(px, py + inset, px, py + ph * 0.52);
  gloss.addColorStop(0, hovered ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.17)");
  gloss.addColorStop(1, "rgba(255,255,255,0.01)");
  ctx.fillStyle = gloss;
  ctx.fillRect(px + inset, py + inset, pw - inset * 2, ph * 0.45);

  // Viền sáng mảnh mép trên trong
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1;
  drawRoundRectPath(ctx, px + inset + 0.5, py + inset + 0.5, pw - inset * 2 - 1, ph - inset * 2 - 1, rad - 2);
  ctx.stroke();
  ctx.restore();

  // 4. Thanh tiến độ EXP bóng 3D chạy bên dưới
  const trackX = padX + 43;
  const trackW = barW - 55;
  const trackH = 6.5;
  const trackY = py + ph - 10.5;

  // Rãnh lõm thanh tiến độ
  ctx.save();
  drawRoundRectPath(ctx, trackX, trackY, trackW, trackH, trackH / 2);
  ctx.fillStyle = "rgba(5, 11, 22, 0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Phần lấp đầy chuyển sắc + chấm sáng đầu thanh
  const pct = Math.max(0, Math.min(100, Number(percent || 0)));
  const fillW = pct > 0 ? Math.max(10, (trackW * pct) / 100) : 5;
  ctx.save();
  drawRoundRectPath(ctx, trackX + 0.8, trackY + 0.8, Math.min(trackW - 1.6, fillW), trackH - 1.6, (trackH - 1.6) / 2);
  const fGrad = ctx.createLinearGradient(trackX, trackY, trackX + trackW, trackY);
  fGrad.addColorStop(0,   th.fillB);
  fGrad.addColorStop(0.7, th.fillA);
  fGrad.addColorStop(1,   "#ffffff");
  ctx.fillStyle = fGrad;
  ctx.shadowColor = th.fillGlow;
  ctx.shadowBlur = 6;
  ctx.fill();
  ctx.restore();

  // Viên ngọc nhỏ màu bậc tiếp theo ở điểm đích bên phải thanh EXP
  if (nextColor) {
    const gx = trackX + trackW - 2;
    const gy = trackY + trackH / 2;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = nextColor;
    ctx.shadowColor = nextColor;
    ctx.shadowBlur = 5;
    ctx.fillRect(-2.8, -2.8, 5.6, 5.6);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-2.8, -2.8, 5.6, 5.6);
    ctx.restore();
  }
  ctx.restore();

  // 5. Đế huy chương tròn kim loại nhô nổi 3D bên trái
  const medCX = padX + 18;
  const medCY = py + ph / 2;
  const medR  = 18.5;

  // Quầng sáng quanh huy chương
  ctx.save();
  const halo = ctx.createRadialGradient(medCX, medCY, medR * 0.55, medCX, medCY, medR + 5.5);
  halo.addColorStop(0, th.fillGlow);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(medCX, medCY, medR + 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Vòng viền kim loại 3D ngoài huy chương
  ctx.save();
  ctx.shadowColor = "rgba(10, 14, 24, 0.55)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  const medRim = ctx.createLinearGradient(medCX - medR, medCY - medR, medCX + medR, medCY + medR);
  medRim.addColorStop(0,    "#ffffff");
  medRim.addColorStop(0.25, th.rimTop);
  medRim.addColorStop(0.65, th.rimMid);
  medRim.addColorStop(1,    th.rimBot);
  ctx.beginPath();
  ctx.arc(medCX, medCY, medR, 0, Math.PI * 2);
  ctx.fillStyle = medRim;
  ctx.fill();
  ctx.restore();

  // Lòng tối huy chương
  const innerR = medR - 2.6;
  const medBg = ctx.createRadialGradient(medCX - 4, medCY - 5, 2, medCX, medCY, innerR);
  medBg.addColorStop(0, th.bodyTop);
  medBg.addColorStop(1, "#081222");
  ctx.beginPath();
  ctx.arc(medCX, medCY, innerR, 0, Math.PI * 2);
  ctx.fillStyle = medBg;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 0.9;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return { key, cw, ch, padX, padY };
}

function buildPrestigeHeaderTexture(scene, key, { width, height, img, paletteKey, isGuardian }) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const pal = HEADER_PRESTIGE_PALETTES[paletteKey] || HEADER_PRESTIGE_PALETTES.tapsu;
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = Math.max(2, Math.round(width * dpr));
  cvs.height = Math.max(2, Math.round(height * dpr));
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const [tr, tg, tb] = pal.top;
  const [mr, mg, mb] = pal.mid;
  const [gr, gg, gb] = pal.glow;
  const rad = 12;

  // Clip gọn theo bo góc phía trên của khay lõm cột trái
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(rad, 0);
  ctx.lineTo(width - rad, 0);
  ctx.quadraticCurveTo(width, 0, width, rad);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.lineTo(0, rad);
  ctx.quadraticCurveTo(0, 0, rad, 0);
  ctx.closePath();
  ctx.clip();

  // 1. Lớp nền màu hào quang chuyển sắc trong suốt dần từ trên xuống dưới
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0,    `rgba(${tr},${tg},${tb},${isGuardian ? 0.42 : 0.30})`);
  bgGrad.addColorStop(0.36, `rgba(${mr},${mg},${mb},${isGuardian ? 0.20 : 0.14})`);
  bgGrad.addColorStop(0.72, `rgba(${mr},${mg},${mb},0.04)`);
  bgGrad.addColorStop(1,    `rgba(${mr},${mg},${mb},0)`);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Vầng sáng tụ tâm sau linh vật / biểu tượng rank
  const artCX = Math.round(width * 0.66);
  const artCY = Math.round(height * 0.35);
  const auraR = Math.round(height * 0.86);
  const aura = ctx.createRadialGradient(artCX, artCY, 4, artCX, artCY, auraR);
  aura.addColorStop(0,    `rgba(${gr},${gg},${gb},${isGuardian ? 0.34 : 0.24})`);
  aura.addColorStop(0.55, `rgba(${mr},${mg},${mb},${isGuardian ? 0.12 : 0.07})`);
  aura.addColorStop(1,    `rgba(${mr},${mg},${mb},0)`);
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  // 2. Linh vật sở hữu hoặc biểu tượng Rank phóng to vừa phải + mặt nạ gradient trong suốt từ trên xuống
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const artCvs = document.createElement("canvas");
    artCvs.width = cvs.width;
    artCvs.height = cvs.height;
    const actx = artCvs.getContext("2d");
    actx.scale(dpr, dpr);

    const aspect = img.naturalWidth / img.naturalHeight;
    let drawH = Math.round(height * (isGuardian ? 0.88 : 0.78));
    let drawW = drawH * aspect;
    const maxW = Math.round(width * (isGuardian ? 0.44 : 0.34));
    if (drawW > maxW) {
      drawW = maxW;
      drawH = drawW / aspect;
    }

    actx.save();
    actx.translate(artCX, Math.round(height * (isGuardian ? 0.39 : 0.37)));
    if (!isGuardian) actx.rotate(-0.07);
    if (isGuardian) {
      // Lớp hào quang kép giúp linh vật tỏa sáng nổi bật hơn trên nền kem
      actx.save();
      actx.shadowColor = `rgba(${gr},${gg},${gb},0.92)`;
      actx.shadowBlur = 18;
      actx.globalAlpha = 0.72;
      actx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      actx.restore();
    }
    actx.shadowColor = `rgba(${gr},${gg},${gb},${isGuardian ? 0.82 : 0.52})`;
    actx.shadowBlur = isGuardian ? 13 : 11;
    actx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    actx.restore();

    // Mặt nạ alpha mờ dần từ trên xuống dưới (destination-in)
    actx.save();
    actx.globalCompositeOperation = "destination-in";
    const fadeMask = actx.createLinearGradient(0, 0, 0, height);
    fadeMask.addColorStop(0,    "rgba(0,0,0,0.88)");
    fadeMask.addColorStop(0.34, "rgba(0,0,0,0.60)");
    fadeMask.addColorStop(0.66, "rgba(0,0,0,0.18)");
    fadeMask.addColorStop(0.88, "rgba(0,0,0,0.02)");
    fadeMask.addColorStop(1,    "rgba(0,0,0,0)");
    actx.fillStyle = fadeMask;
    actx.fillRect(0, 0, width, height);
    actx.restore();

    ctx.save();
    ctx.globalAlpha = isGuardian ? 0.84 : 0.62;
    ctx.drawImage(artCvs, 0, 0, width, height);
    ctx.restore();
  }

  // 3. Viền sáng tinh tế mép trên + lấp lánh tăng dần theo bậc rank
  const topLine = ctx.createLinearGradient(16, 0, width - 16, 0);
  topLine.addColorStop(0,    "rgba(255,255,255,0)");
  topLine.addColorStop(0.28, pal.line);
  topLine.addColorStop(0.72, pal.line);
  topLine.addColorStop(1,    "rgba(255,255,255,0)");
  ctx.save();
  ctx.globalAlpha = isGuardian ? 0.72 : 0.50;
  ctx.strokeStyle = topLine;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(16, 1.2);
  ctx.lineTo(width - 16, 1.2);
  ctx.stroke();
  ctx.restore();

  const sparkSpots = [
    [0.52, 0.16, 4.2], [0.76, 0.14, 5.0], [0.64, 0.10, 3.4], [0.83, 0.30, 3.8],
    [0.45, 0.26, 3.2], [0.71, 0.34, 3.6], [0.58, 0.42, 3.0], [0.88, 0.18, 3.2], [0.38, 0.14, 3.4],
  ];
  const sparkCount = Math.min(sparkSpots.length, pal.sparkles || 2);
  for (let i = 0; i < sparkCount; i++) {
    const [fx, fy, sr] = sparkSpots[i];
    drawFourPointSparkle(ctx, width * fx, height * fy, sr, "#fffef6", isGuardian ? 0.76 : 0.60);
  }

  ctx.restore();
  scene.textures.addCanvas(key, cvs);
  return key;
}

const TOP_RANK_RIMS = {
  1: {
    rimTop: "#fff9c2", rimMid: "#ffbf26", rimBot: "#9e5802",
    glow: "rgba(255, 208, 66, 0.72)",
    rankGradA: "#ffffff", rankGradB: "#ffe275",
    stroke: "#4a2300",
  },
  2: {
    rimTop: "#fae8ff", rimMid: "#cb84f7", rimBot: "#6222a8",
    glow: "rgba(206, 138, 255, 0.65)",
    rankGradA: "#ffffff", rankGradB: "#ecc8ff",
    stroke: "#2d0b52",
  },
  3: {
    rimTop: "#dcfaff", rimMid: "#47d4f5", rimBot: "#0b6c99",
    glow: "rgba(74, 212, 245, 0.65)",
    rankGradA: "#ffffff", rankGradB: "#b5f2ff",
    stroke: "#042c47",
  },
};

const TOP_BOARD_THEMES = {
  season:  { bgTop: "#633f0a", bgMid: "#422705", bgBot: "#211202", gem: "#ffe066", accent: "#ffb829" },
  wealth:  { bgTop: "#1a7a3a", bgMid: "#0f4f24", bgBot: "#072912", gem: "#6ef79a", accent: "#39d96e" },
  scholar: { bgTop: "#155ba6", bgMid: "#0e3b70", bgBot: "#071e3d", gem: "#73e0ff", accent: "#38bdf8" },
  streak:  { bgTop: "#961e26", bgMid: "#611016", bgBot: "#300609", gem: "#ff9a73", accent: "#ff5c5c" },
};

function drawTopRankEmblem(ctx, cx, cy, r, rankPos, gemColor) {
  ctx.save();
  ctx.translate(cx, cy);
  const pos = Number(rankPos) || 1;

  if (pos === 1) {
    // Vương miện hoàng kim 3D sắc nét có viên ngọc giữa theo màu bảng xếp hạng
    const s = r * 0.78;
    const crownGrad = ctx.createLinearGradient(0, -s, 0, s * 0.72);
    crownGrad.addColorStop(0,   "#fffbe0");
    crownGrad.addColorStop(0.45, "#ffd038");
    crownGrad.addColorStop(1,   "#c97204");

    ctx.beginPath();
    ctx.moveTo(-s * 0.86, s * 0.52);
    ctx.lineTo(-s * 1.0, -s * 0.36);
    ctx.lineTo(-s * 0.42, s * 0.02);
    ctx.lineTo(0, -s * 0.78);
    ctx.lineTo(s * 0.42, s * 0.02);
    ctx.lineTo(s * 1.0, -s * 0.36);
    ctx.lineTo(s * 0.86, s * 0.52);
    ctx.closePath();
    ctx.fillStyle = crownGrad;
    ctx.shadowColor = "rgba(255, 214, 74, 0.75)";
    ctx.shadowBlur = 5;
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = "#6e3800";
    ctx.stroke();

    // Đai đáy vương miện
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffe580";
    ctx.fillRect(-s * 0.82, s * 0.36, s * 1.64, s * 0.24);
    ctx.strokeRect(-s * 0.82, s * 0.36, s * 1.64, s * 0.24);

    // 3 hạt ngọc tròn trên đỉnh vương miện
    [[-s * 1.0, -s * 0.44, 1.8], [0, -s * 0.84, 2.2], [s * 1.0, -s * 0.44, 1.8]].forEach(([px, py, pr]) => {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fillStyle = "#fff8cc";
      ctx.fill();
      ctx.strokeStyle = "#8a4b00";
      ctx.lineWidth = 0.7;
      ctx.stroke();
    });

    // Viên ngọc màu bảng xếp hạng ở tâm vương miện
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.14);
    ctx.lineTo(s * 0.24, s * 0.12);
    ctx.lineTo(0, s * 0.34);
    ctx.lineTo(-s * 0.24, s * 0.12);
    ctx.closePath();
    ctx.fillStyle = gemColor || "#6ef79a";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.75;
    ctx.stroke();
  } else {
    // Đôi cánh kim loại + số hạng 2 / 3 sắc nét cho Top 2 & Top 3
    const wingColor = pos === 2 ? "#f3d6ff" : "#bdf3ff";
    const strokeCol = pos === 2 ? "#4a1780" : "#074a6e";
    const s = r * 0.82;
    [-1, 1].forEach((dir) => {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.beginPath();
      ctx.moveTo(s * 0.25, -s * 0.15);
      ctx.quadraticCurveTo(s * 0.95, -s * 0.72, s * 1.05, -s * 0.18);
      ctx.quadraticCurveTo(s * 0.82, s * 0.14, s * 0.92, s * 0.36);
      ctx.quadraticCurveTo(s * 0.52, s * 0.48, s * 0.24, s * 0.24);
      ctx.closePath();
      ctx.fillStyle = wingColor;
      ctx.fill();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = strokeCol;
      ctx.stroke();
      ctx.restore();
    });
    ctx.font = `900 ${Math.round(r * 1.05)}px Signika, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = strokeCol;
    ctx.strokeText(String(pos), 0, 0.8);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(pos), 0, 0.8);
  }
  ctx.restore();
}

function drawBoardTailSymbol(ctx, cx, cy, board, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.24;

  if (board === "streak") {
    // Tia sét chuỗi thắng
    ctx.beginPath();
    ctx.moveTo(2, -7.5);
    ctx.lineTo(-4.5, 0.8);
    ctx.lineTo(0.2, 0.8);
    ctx.lineTo(-2, 7.5);
    ctx.lineTo(5, -1.2);
    ctx.lineTo(0.4, -1.2);
    ctx.closePath();
    ctx.fill();
  } else if (board === "wealth") {
    // Viên kim cương / đồng vàng Đại Gia
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(6.5, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-6.5, 0);
    ctx.closePath();
    ctx.fill();
  } else if (board === "scholar") {
    // Ngôi sao 4 cánh trí tuệ
    drawFourPointSparkle(ctx, 0, 0, 7.5, color, 0.32);
  } else {
    // Cúp mini Cao Thủ
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.lineTo(5, -6);
    ctx.lineTo(3.2, 1.5);
    ctx.lineTo(-3.2, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-1.2, 1.5, 2.4, 3.2);
    ctx.fillRect(-3.8, 4.5, 7.6, 1.8);
  }
  ctx.restore();
}

function getTopBadgeSparkleTex(scene) {
  const key = "prof_top_badge_sparkle_v1";
  if (scene.textures.exists(key)) return key;
  const S = 18, dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = S * dpr;
  cvs.height = S * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);
  const rg = ctx.createRadialGradient(S / 2, S / 2, 0.5, S / 2, S / 2, S / 2);
  rg.addColorStop(0, "rgba(255, 248, 196, 0.95)");
  rg.addColorStop(0.5, "rgba(255, 214, 72, 0.35)");
  rg.addColorStop(1, "rgba(255, 214, 72, 0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  drawFourPointSparkle(ctx, S / 2, S / 2, 7.2, "#ffffff", 0.98);
  scene.textures.addCanvas(key, cvs);
  return key;
}

/**
 * Vẽ danh hiệu Top 1 / Top 2 / Top 3 phong cách huy chương hoàng gia 3D (Canvas2D 2x HiDPI):
 * - Đế huy chương tròn viền kim loại nhô nổi bên trái chứa vương miện / cánh hạng
 * - Thân ngọc chuyển sắc theo từng bảng BXH (Đại Gia / Chuỗi Thắng / Cao Thủ / Trạng Nguyên)
 * - Viền vàng kim / tím bạc / lam ngọc vát cạnh + bóng kính cong + chữ sắc nét
 */
function buildTopTitlePlaqueTexture(scene, {
  rankPos = 1,
  board = "season",
  label = "",
  height = 27,
  maxWidth = 142,
  fontSize = 11.2,
}) {
  const pos = [1, 2, 3].includes(Number(rankPos)) ? Number(rankPos) : 1;
  const bKey = TOP_BOARD_THEMES[board] ? board : "season";
  const rim = TOP_RANK_RIMS[pos] || TOP_RANK_RIMS[1];
  const th = TOP_BOARD_THEMES[bKey];
  const safeLabel = String(label || "").trim();
  const topStr = `TOP ${pos}`;

  const cacheKey = `prof_top_plaque_v1_${pos}_${bKey}_${height}_${maxWidth}_${safeLabel}`;
  const padX = 7;
  const padY = 6;

  // Đo độ rộng chữ trước để cắt kích thước thẻ khít đẹp, không thừa khoảng trống
  const measureCvs = document.createElement("canvas");
  const mctx = measureCvs.getContext("2d");
  const medR = Math.round(height * 0.52);
  const textLeftOffset = medR * 2 + 5;
  const rightPad = 11;

  let fs = fontSize;
  let topW = 0, dotW = 0, lblW = 0;
  while (fs >= 9.2) {
    mctx.font = `900 ${fs}px Signika, Arial, sans-serif`;
    topW = mctx.measureText(topStr).width;
    dotW = mctx.measureText(" · ").width;
    mctx.font = `800 ${fs}px Signika, Arial, sans-serif`;
    lblW = mctx.measureText(safeLabel).width;
    if (textLeftOffset + topW + dotW + lblW + rightPad <= maxWidth) break;
    fs -= 0.4;
  }

  const plaqueW = Math.min(maxWidth, Math.max(92, Math.ceil(textLeftOffset + topW + dotW + lblW + rightPad)));
  const cw = plaqueW + padX * 2;
  const ch = height + padY * 2;

  if (scene.textures.exists(cacheKey)) {
    return { key: cacheKey, cw, ch, plaqueW, height, padX, padY, medR };
  }

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = Math.round(cw * dpr);
  cvs.height = Math.round(ch * dpr);
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const px = padX + 5;
  const py = padY;
  const pw = plaqueW - 5;
  const ph = height;
  const rad = Math.round(ph / 2);

  // 1. Đổ bóng tối sâu + quầng sáng kim loại giúp danh hiệu nổi bật trên mọi phông nền sân khấu
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.62)";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2.2;
  drawRoundRectPath(ctx, px, py, pw, ph, rad);
  ctx.fillStyle = th.bgBot;
  ctx.fill();
  ctx.restore();

  // 2. Khung viền kim loại vát cạnh 3D bên ngoài (vàng kim cho Top 1)
  const rimGrad = ctx.createLinearGradient(px, py, px, py + ph);
  rimGrad.addColorStop(0.0, rim.rimTop);
  rimGrad.addColorStop(0.5, rim.rimMid);
  rimGrad.addColorStop(1.0, rim.rimBot);
  drawRoundRectPath(ctx, px, py, pw, ph, rad);
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // 3. Thân ngọc sâu bên trong viền kim loại
  const inset = 1.9;
  ctx.save();
  drawRoundRectPath(ctx, px + inset, py + inset, pw - inset * 2, ph - inset * 2, Math.max(4, rad - 1.5));
  ctx.clip();

  const bodyGrad = ctx.createLinearGradient(px, py, px, py + ph);
  bodyGrad.addColorStop(0.0,  th.bgTop);
  bodyGrad.addColorStop(0.55, th.bgMid);
  bodyGrad.addColorStop(1.0,  th.bgBot);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(px, py, pw, ph);

  // Vầng sáng phát ra từ huy chương bên trái
  const innerGlow = ctx.createRadialGradient(px + 10, py + ph / 2, 2, px + 10, py + ph / 2, 48);
  innerGlow.addColorStop(0, rim.glow);
  innerGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = innerGlow;
  ctx.fillRect(px, py, 64, ph);
  ctx.restore();

  // Tia bóng xéo nhẹ sang trọng
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.moveTo(px + pw * 0.34, py);
  ctx.lineTo(px + pw * 0.46, py);
  ctx.lineTo(px + pw * 0.36, py + ph);
  ctx.lineTo(px + pw * 0.24, py + ph);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Biểu tượng chìm theo bảng BXH ở đuôi phải
  drawBoardTailSymbol(ctx, px + pw - 14, py + ph / 2, bKey, th.gem);

  // Lớp bóng kính cong nửa trên đồng bộ phong cách Jelly
  const gloss = ctx.createLinearGradient(0, py + inset, 0, py + ph * 0.52);
  gloss.addColorStop(0, "rgba(255, 255, 255, 0.34)");
  gloss.addColorStop(1, "rgba(255, 255, 255, 0.02)");
  ctx.fillStyle = gloss;
  ctx.fillRect(px + inset, py + inset, pw - inset * 2, ph * 0.44);
  ctx.restore();

  // 4. Đế huy chương tròn nhô nổi 3D bên trái chứa vương miện / cánh hạng
  const medCX = padX + medR;
  const medCY = py + ph / 2;

  ctx.save();
  const halo = ctx.createRadialGradient(medCX, medCY, medR * 0.5, medCX, medCY, medR + 4.5);
  halo.addColorStop(0, rim.glow);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(medCX, medCY, medR + 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 4.5;
  ctx.shadowOffsetY = 1.5;
  const medRim = ctx.createLinearGradient(medCX - medR, medCY - medR, medCX + medR, medCY + medR);
  medRim.addColorStop(0.0,  "#ffffff");
  medRim.addColorStop(0.28, rim.rimTop);
  medRim.addColorStop(0.68, rim.rimMid);
  medRim.addColorStop(1.0,  rim.rimBot);
  ctx.beginPath();
  ctx.arc(medCX, medCY, medR, 0, Math.PI * 2);
  ctx.fillStyle = medRim;
  ctx.fill();
  ctx.restore();

  const innerR = medR - 2.2;
  const medCore = ctx.createRadialGradient(medCX - 3, medCY - 3, 1.5, medCX, medCY, innerR);
  medCore.addColorStop(0, th.bgTop);
  medCore.addColorStop(1, th.bgBot);
  ctx.beginPath();
  ctx.arc(medCX, medCY, innerR, 0, Math.PI * 2);
  ctx.fillStyle = medCore;
  ctx.fill();

  drawTopRankEmblem(ctx, medCX, medCY, innerR, pos, th.gem);

  // 5. Chữ danh hiệu 2 tầng màu sắc nét (TOP 1 vàng kim + tên bảng trắng sáng)
  const textX = padX + textLeftOffset;
  const textY = py + ph / 2 + 0.6;
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  ctx.font = `900 ${fs}px Signika, Arial, sans-serif`;
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = rim.stroke;
  ctx.strokeText(topStr, textX, textY);
  const rankTxtGrad = ctx.createLinearGradient(0, textY - fs * 0.5, 0, textY + fs * 0.5);
  rankTxtGrad.addColorStop(0, rim.rankGradA);
  rankTxtGrad.addColorStop(1, rim.rankGradB);
  ctx.fillStyle = rankTxtGrad;
  ctx.fillText(topStr, textX, textY);

  const curX = textX + topW;
  ctx.font = `800 ${fs}px Signika, Arial, sans-serif`;
  ctx.fillStyle = rim.rimTop;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
  ctx.lineWidth = 2.2;
  ctx.strokeText(" · ", curX, textY);
  ctx.fillText(" · ", curX, textY);

  const lblX = curX + dotW;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.78)";
  ctx.lineWidth = 2.6;
  ctx.strokeText(safeLabel, lblX, textY);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(safeLabel, lblX, textY);
  ctx.restore();

  scene.textures.addCanvas(cacheKey, cvs);
  return { key: cacheKey, cw, ch, plaqueW, height, padX, padY, medR };
}

function getStatOrbTex(scene, hexColor) {
  const key = `prof_stat_orb_v2_${hexColor.replace("#", "")}`;
  if (scene.textures.exists(key)) return key;
  const S = 22, DPR = 4;
  const big = document.createElement("canvas");
  big.width = S * DPR; big.height = S * DPR;
  const ctx = big.getContext("2d");
  ctx.scale(DPR, DPR);
  const cx = S / 2, cy = S / 2, r = 8.2;
  const num = parseInt(hexColor.replace("#", ""), 16);
  const rC = (num >> 16) & 0xff, gC = (num >> 8) & 0xff, bC = num & 0xff;
  const mix = (a, b, t) => Math.round(a + (b - a) * t);
  const rg = ctx.createRadialGradient(cx - 2.3, cy - 2.5, 0.9, cx, cy, r);
  rg.addColorStop(0, `rgb(${mix(rC,255,0.62)},${mix(gC,255,0.62)},${mix(bC,255,0.62)})`);
  rg.addColorStop(0.55, hexColor);
  rg.addColorStop(1, `rgb(${mix(rC,0,0.38)},${mix(gC,0,0.38)},${mix(bC,0,0.38)})`);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = rg; ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.beginPath(); ctx.ellipse(cx - 2.3, cy - 2.7, 2.3, 1.4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 1.8; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r + 0.8, 0, Math.PI * 2);
  ctx.lineWidth = 0.8; ctx.strokeStyle = "rgba(95,56,14,0.42)"; ctx.stroke();

  // Progressive downsample 88 -> 44 -> 22 chống mờ WebGL
  const mid = document.createElement("canvas");
  mid.width = 44; mid.height = 44;
  const mctx = mid.getContext("2d");
  mctx.imageSmoothingQuality = "high";
  mctx.drawImage(big, 0, 0, 44, 44);

  const out = document.createElement("canvas");
  out.width = 22; out.height = 22;
  const octx = out.getContext("2d");
  octx.imageSmoothingQuality = "high";
  octx.drawImage(mid, 0, 0, 22, 22);

  scene.textures.addCanvas(key, out);
  return key;
}

function getFriendRectBtnTex(scene, btnW, btnH, variant) {
  const key = `prof_rect_fbtn_v2_${variant}_${btnW}x${btnH}`;
  if (scene.textures.exists(key)) return key;
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = btnW * dpr;
  cvs.height = btnH * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);
  const r = 11;
  const drawRR = (x, y, w, h, rad) => {
    ctx.beginPath();
    ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y);
    ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(x + rad, y + h);
    ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.arcTo(x, y, x + rad, y, rad);
    ctx.closePath();
  };

  drawRR(0.5, 0.5, btnW - 1, btnH - 1, r);
  ctx.fillStyle = variant === "blue" ? "#00467a" : "#444a52";
  ctx.fill();

  ctx.save();
  drawRR(2, 2, btnW - 4, btnH - 6, r - 1.5);
  ctx.clip();
  const baseG = ctx.createLinearGradient(0, 2, 0, btnH - 4);
  if (variant === "blue") {
    baseG.addColorStop(0, "#0082d6");
    baseG.addColorStop(1, "#005fa8");
  } else {
    baseG.addColorStop(0, "#7c828c");
    baseG.addColorStop(1, "#5d636c");
  }
  ctx.fillStyle = baseG;
  ctx.fillRect(0, 0, btnW, btnH);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(btnW, 0);
  ctx.lineTo(btnW, btnH * 0.52);
  ctx.quadraticCurveTo(btnW * 0.5, btnH * 0.36, 0, btnH * 0.52);
  ctx.closePath();
  const topG = ctx.createLinearGradient(0, 2, 0, btnH * 0.52);
  if (variant === "blue") {
    topG.addColorStop(0, "#24c6ff");
    topG.addColorStop(1, "#049ae8");
  } else {
    topG.addColorStop(0, "#b8bec6");
    topG.addColorStop(1, "#9096a0");
  }
  ctx.fillStyle = topG;
  ctx.fill();

  const botGlow = ctx.createLinearGradient(0, btnH - 11, 0, btnH - 3);
  botGlow.addColorStop(0, "rgba(255,255,255,0)");
  botGlow.addColorStop(1, variant === "blue" ? "rgba(110, 224, 255, 0.38)" : "rgba(255,255,255,0.22)");
  ctx.fillStyle = botGlow;
  ctx.fillRect(4, btnH - 11, btnW - 8, 8);

  ctx.save();
  ctx.translate(btnW - 14, 11);
  ctx.rotate(0.42);
  const sp = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 8.5);
  sp.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  sp.addColorStop(0.5, "rgba(255, 255, 255, 0.52)");
  sp.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.scale(1, 0.62);
  ctx.fillStyle = sp;
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  drawRR(2.2, 2.2, btnW - 4.4, btnH - 6.4, r - 1.6);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = variant === "blue" ? "rgba(170, 240, 255, 0.55)" : "rgba(255, 255, 255, 0.38)";
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return key;
}

/**
 * Dựng toàn bộ nội dung 2 cột của thẻ Thông Tin Cá Nhân / Thông Tin Người Chơi.
 */
export function renderProfileCardView(scene, {
  left,
  top,
  width,
  height,
  depth = 300,
  push = null,
  isAlive = () => true,
  isSelf = true,
  initialName = "Player",
  initialUsername = "",
  userId = null,
  avatarId = 1,
  onAddFriend = null,
} = {}) {
  const ownObjs = [];
  const reg = (o) => {
    ownObjs.push(o);
    if (typeof push === "function") push(o);
    return o;
  };

  const D      = depth;
  const GAP    = 12;
  const leftW  = Math.round((width - GAP) * 0.49);
  const rightW = width - GAP - leftW;
  const leftX  = left;
  const rightX = leftX + leftW + GAP;

  // ── CỘT TRÁI: Khay lõm tổng (Avatar + Name + Username | Sân khấu viền sọc) ──
  drawRecessedInfoTray(scene, reg, leftX + leftW / 2, top, leftW, height, 14).setDepth(D + 2);

  const STAGE_PAD_X = 10;
  const AVT_LEFT    = leftX + STAGE_PAD_X;
  const AVT_W       = leftW - STAGE_PAD_X * 2;

  const headerH     = 110;
  const avBadgeSize = 46;
  const avBadgeX    = Math.round(AVT_LEFT + 2 + avBadgeSize / 2);
  const avBadgeY    = Math.round(top + 33);
  const avatarBadge = renderAvatarBadge(scene, {
    x: avBadgeX,
    y: avBadgeY,
    size: avBadgeSize,
    avatarId: avatarId || 1,
    depth: D + 5,
    push: reg,
    glow: true,
  });

  const nameAreaL = Math.round(avBadgeX + avBadgeSize / 2 + 12);
  const vipSlotW  = 58;
  const nameAreaW = Math.max(96, (AVT_LEFT + AVT_W - 2 - vipSlotW) - nameAreaL);
  const nameTopY  = top + 9;
  let nameBadgeImg = null;
  let vipBadgeObjs = [];
  let currentVipState = { vipTier: null, totalTopupVnd: 0, hasClaimable: false };
  let refreshSelfActionDot = null;

  const openOwnVipModal = () => {
    const norm = normalizeVipTier(currentVipState.vipTier) || "F";
    openVipModal({
      scene,
      userId,
      readOnly: !isSelf,
      previewTier: norm,
      previewTopup: currentVipState.totalTopupVnd,
      onClaimed: (j) => {
        if (j?.ecoin_after != null) {
          try { EcoinManager.set(scene, Number(j.ecoin_after)); } catch {}
        }
        renderHeaderVipBadge(j?.vip_tier ?? norm, {
          hasClaimable: !!j?.has_claimable,
          totalTopupVnd: Number(j?.total_topup_vnd ?? currentVipState.totalTopupVnd),
        });
      },
    });
  };

  const clearVipBadgeObjs = () => {
    vipBadgeObjs.forEach((o) => { try { o?.destroy?.(); } catch {} });
    vipBadgeObjs = [];
  };

  const renderHeaderVipBadge = (vipTier, { hasClaimable = false, totalTopupVnd = 0 } = {}) => {
    if (!isAlive()) return;
    clearVipBadgeObjs();
    const norm = normalizeVipTier(vipTier) || "F";
    currentVipState = { vipTier: norm, totalTopupVnd: Number(totalTopupVnd || 0), hasClaimable: !!hasClaimable };
    if (typeof refreshSelfActionDot === "function") refreshSelfActionDot();

    const badgeRightX = Math.round(AVT_LEFT + AVT_W - 2);
    const badgeY = avBadgeY;

    const addRedDot = (dx, dy) => {
      if (!isSelf || !hasClaimable) return;
      const dot = reg(scene.add.graphics().setDepth(D + 9));
      dot.fillStyle(0xef4444, 1);
      dot.fillCircle(dx, dy, 5);
      dot.lineStyle(1.6, 0xfffdf5, 1);
      dot.strokeCircle(dx, dy, 5);
      vipBadgeObjs.push(dot);
    };

    const h = norm === "VIP" ? 32 : 25;
    createPhaserVipBadge(scene, {
      x: badgeRightX,
      y: badgeY,
      tier: norm,
      height: h,
      originX: 1,
      originY: 0.5,
      depth: D + 7,
      push: (img) => {
        reg(img);
        vipBadgeObjs.push(img);
        img.setInteractive({ useHandCursor: true });
        img.on("pointerover", () => img.setScale(img.scaleX * 1.07, img.scaleY * 1.07));
        img.on("pointerout", () => {
          const baseInfo = img._vipBaseScale;
          if (baseInfo) img.setScale(baseInfo.sx, baseInfo.sy);
        });
        img.on("pointerup", openOwnVipModal);
        img._vipBaseScale = { sx: img.scaleX, sy: img.scaleY };
        addRedDot(badgeRightX - 2, badgeY - h / 2 + 2);
      },
    });
  };

  if (isSelf && userId) {
    renderHeaderVipBadge("F", { hasClaimable: false });
    fetchMyVipStatus(userId).then((st) => {
      if (!st || !isAlive()) return;
      renderHeaderVipBadge(st.vip_tier, {
        hasClaimable: !!st.has_claimable,
        totalTopupVnd: st.total_topup_vnd || 0,
      });
    });
  }

  const setIdentity = (fullName, unameStr, uidOverride = userId) => {
    if (!isAlive()) return;
    try { nameBadgeImg?.destroy(); } catch (e) {}
    const safeName = String(fullName || "Player").slice(0, 18);
    const idText   = unameStr ? `ID: ${unameStr}` : (uidOverride ? `ID: #${uidOverride}` : "");
    const cw = Math.ceil(nameAreaW + 8);
    const ch = 52;
    const nbKey = `prof_id_hdr_shared_${uidOverride || 0}_${safeName}_${idText}_${cw}`;
    if (scene.textures.exists(nbKey)) scene.textures.remove(nbKey);

    const dpr = 2;
    const cvs = document.createElement("canvas");
    cvs.width = cw * dpr;
    cvs.height = ch * dpr;
    const ctx = cvs.getContext("2d");
    ctx.scale(dpr, dpr);

    let fSize = 18.5;
    ctx.font = `900 ${fSize}px Signika, Arial, sans-serif`;
    while (ctx.measureText(safeName).width > nameAreaW - 4 && fSize > 12.5) {
      fSize -= 0.5;
      ctx.font = `900 ${fSize}px Signika, Arial, sans-serif`;
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.save();
    ctx.shadowColor = "rgba(68, 36, 8, 0.62)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "rgba(74, 40, 10, 0.56)";
    ctx.strokeText(safeName, 4, 16);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(safeName, 4, 16);
    ctx.restore();

    if (idText) {
      ctx.save();
      ctx.font = "700 12.5px Signika, Arial, sans-serif";
      ctx.shadowColor = "rgba(68, 36, 8, 0.52)";
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "rgba(74, 40, 10, 0.45)";
      ctx.strokeText(idText, 4, 38);
      ctx.fillStyle = "#fffdf5";
      ctx.fillText(idText, 4, 38);
      ctx.restore();
    }

    scene.textures.addCanvas(nbKey, cvs);
    nameBadgeImg = reg(
      scene.add.image(nameAreaL - 4, nameTopY, nbKey)
        .setOrigin(0, 0).setDisplaySize(cw, ch).setDepth(D + 5)
    );
  };
  setIdentity(initialName, initialUsername, userId);

  // Sân khấu nhân vật viền sọc trắng–xanh 3D
  const AVT_TOP  = top + headerH;
  const AVT_H    = height - headerH - 12;
  const AVX      = Math.round(AVT_LEFT + AVT_W / 2);
  const AVY      = Math.round(AVT_TOP + AVT_H / 2);

  const stagePad = 5;
  const maskG = scene.make.graphics({ add: false });
  maskG.fillStyle(0xffffff);
  maskG.fillRoundedRect(AVT_LEFT + stagePad, AVT_TOP + stagePad, AVT_W - stagePad * 2, AVT_H - stagePad * 2, 11);
  const geomMask = maskG.createGeometryMask();
  reg(maskG);

  const avBg = reg(scene.add.graphics().setDepth(D + 3));
  avBg.fillGradientStyle(0x1b4d82, 0x1b4d82, 0x0d2746, 0x0d2746, 1);
  avBg.fillRoundedRect(AVT_LEFT + stagePad, AVT_TOP + stagePad, AVT_W - stagePad * 2, AVT_H - stagePad * 2, 11);

  drawCandyStripedFrame(scene, {
    left: AVT_LEFT,
    top: AVT_TOP,
    width: AVT_W,
    height: AVT_H,
    radius: 14,
    borderWidth: 5,
    depth: D + 5,
    push: reg,
  });

  let bgImgObj = null;
  let charSpriteObj = null;
  let charPlaceholder = null;
  let characterRequest = 0;
  let backgroundRequest = 0;
  let cosmeticRequest = 0;
  let cosmeticObjs = [];
  let currentTopObjs = [];
  let seasonTierObjs = [];
  let tierRequest = 0;
  let headerBackdropObj = null;
  let headerFxObjs = [];
  let headerBackdropReq = 0;
  let headerBackdropKey = null;
  const headerBackdropState = { cosmetic: null, topBadges: [], rankId: null };
  const DEFAULT_BG_PATH = "assets/ui/backgrounds/bg_00.png";

  // Mask bo góc gọn cho vùng đầu cột trái để hào quang linh vật không tràn ra ngoài khay
  const hdrMaskG = scene.make.graphics({ add: false });
  hdrMaskG.fillStyle(0xffffff);
  hdrMaskG.fillRoundedRect(leftX + 2, top + 2, Math.max(40, leftW - 4), headerH + 6, 12);
  const hdrGeomMask = hdrMaskG.createGeometryMask();
  reg(hdrMaskG);

  const clearHeaderFx = () => {
    headerFxObjs.forEach((o) => {
      try { scene.tweens.killTweensOf(o); } catch {}
      try { o?.destroy?.(); } catch {}
    });
    headerFxObjs = [];
  };

  const refreshHeaderBackdrop = () => {
    if (!isAlive() || !maskG.scene) return;
    const req = ++headerBackdropReq;

    // Ưu tiên 1: Linh vật mùa đã sở hữu / trang bị
    // Ưu tiên 2: Linh vật Top 1-3 đang nắm giữ trên BXH
    // Ưu tiên 3: Biểu tượng bậc Rank mùa hiện tại
    let artUrl = "";
    let paletteKey = "tapsu";
    let isGuardian = false;

    const featuredArt = seasonProfileArt(headerBackdropState.cosmetic);
    if (featuredArt?.icon) {
      artUrl = featuredArt.icon;
      paletteKey = headerBackdropState.cosmetic?.palette || "gold";
      isGuardian = true;
    } else if (Array.isArray(headerBackdropState.topBadges) && headerBackdropState.topBadges.length > 0) {
      const podiumList = headerBackdropState.topBadges
        .filter((b) => isRankBoard(b?.board) && [1, 2, 3].includes(Number(b?.rank_position)))
        .sort((a, b) => Number(a.rank_position) - Number(b.rank_position));
      if (podiumList.length > 0) {
        const theme = RANK_PODIUM_THEMES[Number(podiumList[0].rank_position)] || RANK_PODIUM_THEMES[1];
        artUrl = rankingGuardianArt(theme.creature);
        paletteKey = theme.palette || "gold";
        isGuardian = true;
      }
    }

    if (!artUrl && headerBackdropState.rankId) {
      artUrl = seasonRankIcon(headerBackdropState.rankId);
      paletteKey = headerBackdropState.rankId;
      isGuardian = false;
    }
    if (!artUrl) {
      artUrl = seasonRankIcon("tapsu");
      paletteKey = "tapsu";
      isGuardian = false;
    }

    const bw = Math.max(40, leftW - 4);
    const bh = headerH + 8;

    loadPrestigeHtmlImage(artUrl).then((img) => {
      if (!isAlive() || !maskG.scene || req !== headerBackdropReq) return;
      try { headerBackdropObj?.destroy(); } catch {}
      headerBackdropObj = null;
      clearHeaderFx();
      if (headerBackdropKey && scene.textures.exists(headerBackdropKey)) {
        try { scene.textures.remove(headerBackdropKey); } catch {}
      }
      const texKey = `prof_hdr_prestige_${userId || 0}_${paletteKey}_${isGuardian ? 1 : 0}_${req}`;
      headerBackdropKey = texKey;
      buildPrestigeHeaderTexture(scene, texKey, {
        width: bw,
        height: bh,
        img,
        paletteKey,
        isGuardian,
      });
      headerBackdropObj = reg(
        scene.add.image(leftX + 2, top + 2, texKey)
          .setOrigin(0, 0)
          .setDisplaySize(bw, bh)
          .setDepth(D + 2.5)
      );

      // Hiệu ứng phát sáng sống động cho Linh Vật (quầng hào quang thở + tia sáng xoay + sao lấp lánh)
      if (isGuardian) {
        const gx = Math.round(leftX + 2 + bw * 0.66);
        const gy = Math.round(top + 2 + bh * 0.36);
        const tintHexMap = { gold: 0xffe484, violet: 0xebb8ff, azure: 0x9cf0ff };
        const sparkTint = tintHexMap[paletteKey] || 0xffe484;

        // 1) Tia hào quang xoay chậm phía sau linh vật
        const raysKey = getGuardianRaysTex(scene, paletteKey);
        const rays = reg(
          scene.add.image(gx, gy, raysKey)
            .setDisplaySize(136, 136)
            .setDepth(D + 2.35)
            .setAlpha(0.55)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setMask(hdrGeomMask)
        );
        headerFxObjs.push(rays);
        scene.tweens.add({
          targets: rays,
          angle: 360,
          duration: 18000,
          repeat: -1,
          ease: "Linear",
        });

        // 2) Quầng phát sáng nhịp thở ôm quanh linh vật
        const auraKey = getGuardianAuraTex(scene, paletteKey);
        const auraImg = reg(
          scene.add.image(gx, gy, auraKey)
            .setDisplaySize(118, 118)
            .setDepth(D + 2.7)
            .setAlpha(0.36)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setMask(hdrGeomMask)
        );
        const aSX = auraImg.scaleX, aSY = auraImg.scaleY;
        headerFxObjs.push(auraImg);
        scene.tweens.add({
          targets: auraImg,
          alpha: { from: 0.28, to: 0.68 },
          scaleX: { from: aSX * 0.90, to: aSX * 1.12 },
          scaleY: { from: aSY * 0.90, to: aSY * 1.12 },
          duration: 1650,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });

        // 3) 5 tia sao 4 cánh lấp lánh nhẹ quanh linh vật
        const spKey = getTopBadgeSparkleTex(scene);
        const spots = [
          [-34, -18, 12, 0],
          [ 26, -22, 14, 340],
          [ 36,   4, 11, 680],
          [-24,  10, 10, 960],
          [  6, -24, 11, 520],
        ];
        spots.forEach(([ox, oy, sz, delay], idx) => {
          const sp = reg(
            scene.add.image(gx + ox, gy + oy, spKey)
              .setDisplaySize(sz, sz)
              .setDepth(D + 2.85)
              .setTint(sparkTint)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setMask(hdrGeomMask)
          );
          const sBase = sp.scaleX;
          headerFxObjs.push(sp);
          scene.tweens.add({
            targets: sp,
            alpha: { from: 0.18, to: 0.95 },
            scaleX: { from: sBase * 0.65, to: sBase * 1.18 },
            scaleY: { from: sBase * 0.65, to: sBase * 1.18 },
            y: { from: gy + oy + 2, to: gy + oy - 3 },
            duration: 1150 + idx * 190,
            delay,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
          });
        });
      }
    });
  };
  refreshHeaderBackdrop();

  let hasEquippedBackground = false;

  const setBackground = (bgKey, bgPath, { isSeasonFallback = false } = {}) => {
    if (!isAlive()) return;
    if (!isSeasonFallback) {
      hasEquippedBackground = Boolean(bgKey && bgPath);
    }
    const request = ++backgroundRequest;
    const doShow = (key) => {
      if (!isAlive() || request !== backgroundRequest) return;
      if (!scene.textures.exists(key) || scene.textures.get(key).key === "__MISSING") return;
      avBg.clear();
      try { bgImgObj?.destroy(); } catch (e) {}
      const img = reg(scene.add.image(AVX, AVY, key).setDepth(D + 3).setMask(geomMask));
      const tex = scene.textures.get(key);
      const ia  = tex.source[0].width / tex.source[0].height;
      const fa  = AVT_W / AVT_H;
      img.setDisplaySize(ia > fa ? AVT_H * ia : AVT_W, ia > fa ? AVT_H : AVT_W / ia);
      bgImgObj = img;
      charSpriteObj?.setDepth(D + 4);
    };

    const loadBg = (key, path, onFail) => {
      if (scene.textures.exists(key) && scene.textures.get(key).key !== "__MISSING") {
        doShow(key); return;
      }
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.load.once(`filecomplete-image-${key}`, () => doShow(key));
      scene.load.once("loaderror", (file) => {
        if (file?.key === key) {
          try { scene.textures.remove(key); } catch (e) {}
          onFail?.();
        }
      });
      scene.load.image(key, path);
      if (!scene.load.isLoading()) scene.load.start();
    };

    if (bgKey && bgPath) {
      const safePath = bgPath.startsWith("assets/") ? bgPath
        : bgPath.startsWith("/") ? bgPath.slice(1)
        : `assets/ui/backgrounds/${bgPath.split("/").pop()}`;
      loadBg(bgKey, safePath, () => loadBg("profile_bg_default", DEFAULT_BG_PATH, null));
    } else {
      loadBg("profile_bg_default", DEFAULT_BG_PATH, null);
    }
  };

  const setSeasonCosmetic = item => {
    headerBackdropState.cosmetic = item || null;
    refreshHeaderBackdrop();
    ++cosmeticRequest;
    cosmeticObjs.forEach(obj => {
      try { scene.tweens.killTweensOf(obj); } catch {}
      try { obj.destroy(); } catch {}
    });
    cosmeticObjs = [];
    const art = seasonProfileArt(item);
    if (!art || !isAlive()) return;
    // Chỉ dùng nền mặc định của linh vật khi người chơi CHƯA trang bị Phông Nền riêng trong Túi Đồ
    if (!hasEquippedBackground && art.background) {
      setBackground(`profile_guardian_bg_${item.guardian_id}`, art.background, { isSeasonFallback: true });
    }
  };

  const setTopBadges = (badges = []) => {
    headerBackdropState.topBadges = Array.isArray(badges) ? badges : [];
    refreshHeaderBackdrop();
    currentTopObjs.forEach(object => {
      try { scene.tweens.killTweensOf(object); } catch {}
      try { object.destroy(); } catch {}
    });
    currentTopObjs = [];
    if (!isAlive()) return;

    const items = badges
      .filter(item => isRankBoard(item.board) && [1, 2, 3].includes(Number(item.rank_position)))
      .sort((a, b) => Number(a.rank_position) - Number(b.rank_position))
      .slice(0, 4);
    if (!items.length) return;

    const badgeH = 26;
    const colGap = 6;
    const slotW = Math.floor((AVT_W - 18 - colGap) / 2);
    const spKey = getTopBadgeSparkleTex(scene);

    // Chia từng hàng 2 huy hiệu (nếu hàng chỉ có 1 huy hiệu thì tự căn giữa cực cân đối)
    for (let rowIdx = 0; rowIdx < Math.ceil(items.length / 2); rowIdx++) {
      const rowItems = items.slice(rowIdx * 2, rowIdx * 2 + 2);
      const cy = Math.round(AVT_TOP + 23 + rowIdx * (badgeH + 7));

      const built = rowItems.map((item) => ({
        item,
        plaque: buildTopTitlePlaqueTexture(scene, {
          rankPos: Number(item.rank_position),
          board: item.board,
          label: RANK_BOARDS[item.board].label,
          height: badgeH,
          maxWidth: rowItems.length === 1 ? Math.min(186, AVT_W - 24) : slotW,
          fontSize: 11,
        }),
      }));

      const totalRowW = built.reduce((s, b) => s + b.plaque.plaqueW, 0) + (built.length - 1) * colGap;
      let cursorX = Math.round(AVX - totalRowW / 2);

      built.forEach(({ item, plaque }, ci) => {
        const cx = Math.round(cursorX + plaque.plaqueW / 2);
        const img = reg(
          scene.add.image(cx, cy, plaque.key)
            .setOrigin(0.5, 0.5)
            .setDisplaySize(plaque.cw, plaque.ch)
            .setDepth(D + 7)
        );
        currentTopObjs.push(img);

        // Hiệu ứng tia sao lấp lánh dịu trên vương miện Top 1 để tạo cảm giác danh giá muốn chinh phục
        if (Number(item.rank_position) === 1) {
          const sx = Math.round(cx - plaque.plaqueW / 2 + plaque.medR * 1.45);
          const sy = Math.round(cy - plaque.height * 0.44);
          const sp = reg(
            scene.add.image(sx, sy, spKey).setDisplaySize(13, 13).setDepth(D + 8)
          );
          currentTopObjs.push(sp);
          scene.tweens.add({
            targets: sp,
            alpha: { from: 0.32, to: 1 },
            scale: { from: sp.scaleX * 0.72, to: sp.scaleX * 1.14 },
            angle: { from: -14, to: 14 },
            duration: 1100 + ci * 280,
            delay: (rowIdx * 2 + ci) * 260,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
          });
        }

        cursorX += plaque.plaqueW + colGap;
      });
    }
  };

  let rankPlateKeys = [];
  const clearRankPlateKeys = () => {
    rankPlateKeys.forEach((k) => {
      if (k && scene.textures.exists(k)) {
        try { scene.textures.remove(k); } catch {}
      }
    });
    rankPlateKeys = [];
  };

  const setRankTier = (id, exp, loading = false) => {
    if (!isAlive() || !maskG.scene) return;
    const tier = SEASON_RANKS.find(item => item.id === id);
    if (tier) {
      headerBackdropState.rankId = tier.id;
      refreshHeaderBackdrop();
    }
    const request = ++tierRequest;
    seasonTierObjs.forEach(object => object.destroy());
    seasonTierObjs = [];
    clearRankPlateKeys();

    const tierKey = tier?.id || "tapsu";
    const th = RANK_PLATE_THEMES[tierKey] || RANK_PLATE_THEMES.tapsu;
    const key = `season-tier-${id}`;
    const barX = AVT_LEFT;
    const barW = AVT_W;
    const barH = 34;
    const barY = Math.round(top + 83);
    const barTop = Math.round(barY - barH / 2);
    const numericExp = Number(exp);
    const hasExp = exp != null && Number.isFinite(numericExp);
    const prog = hasExp ? seasonRankProgress(numericExp) : null;
    const clickable = !!(isSelf && userId);

    // Dựng 2 texture Canvas2D sắc nét (thường + hover) cho thanh Rank kim loại 3D
    const baseTexKey = `prof_rank_plate_${userId || 0}_${tierKey}_${prog?.percent ?? 0}_n_${request}`;
    const hovTexKey  = `prof_rank_plate_${userId || 0}_${tierKey}_${prog?.percent ?? 0}_h_${request}`;
    const plateInfo = buildRankPlateTexture(scene, baseTexKey, {
      barW, barH, tierId: tierKey,
      percent: prog?.percent ?? 0,
      nextColor: prog?.next?.color || null,
      hovered: false,
    });
    rankPlateKeys.push(baseTexKey);
    if (clickable) {
      buildRankPlateTexture(scene, hovTexKey, {
        barW, barH, tierId: tierKey,
        percent: prog?.percent ?? 0,
        nextColor: prog?.next?.color || null,
        hovered: true,
      });
      rankPlateKeys.push(hovTexKey);
    }

    const plateImg = reg(
      scene.add.image(barX - plateInfo.padX, barTop - plateInfo.padY, baseTexKey)
        .setOrigin(0, 0)
        .setDisplaySize(plateInfo.cw, plateInfo.ch)
        .setDepth(D + 6)
    );
    seasonTierObjs.push(plateImg);

    const textRowY = barTop + 12;

    // Nhãn EXP + mốc kế tiếp căn phải (vàng rực nổi bật trên nền tối kim loại)
    let rightReservedW = 14;
    if (hasExp) {
      const expCore = prog?.next
        ? `${numericExp.toLocaleString("vi-VN")}/${prog.next.minExp.toLocaleString("vi-VN")} EXP`
        : `${numericExp.toLocaleString("vi-VN")} EXP ★`;
      const expStr = `${expCore}${clickable ? " ›" : ""}`;
      const expLabel = reg(scene.add.text(barX + barW - 10, textRowY, expStr, {
        color: "#ffe68c",
        fontFamily: "Signika",
        fontSize: "11px",
        fontStyle: "bold",
        stroke: "#081224",
        strokeThickness: 2.6,
      }).setOrigin(1, 0.5).setDepth(D + 8));
      seasonTierObjs.push(expLabel);
      rightReservedW = Math.ceil(expLabel.width) + 16;
    } else if (clickable && !loading) {
      const arrow = reg(scene.add.text(barX + barW - 10, textRowY, "›", {
        color: "#ffe68c",
        fontFamily: "Signika",
        fontSize: "15px",
        fontStyle: "bold",
      }).setOrigin(1, 0.5).setDepth(D + 8));
      seasonTierObjs.push(arrow);
      rightReservedW = 24;
    }

    // Nhãn nhỏ "RANK" + Tên bậc Rank nổi bật bên trái (ngay sau đế huy chương)
    const contentLeftX = barX + 43;
    const tagTxt = reg(scene.add.text(contentLeftX, textRowY, "RANK", {
      color: th.tagColor,
      fontFamily: "Signika",
      fontSize: "9.5px",
      fontStyle: "bold",
      stroke: "#081224",
      strokeThickness: 2,
    }).setOrigin(0, 0.5).setDepth(D + 8));

    const nameStartX = Math.round(contentLeftX + tagTxt.width + 6);
    const tierNameStr = tier
      ? tier.name.toUpperCase()
      : loading ? "ĐANG TẢI…" : "XEM TIẾN ĐỘ";
    const nameLabel = reg(scene.add.text(nameStartX, textRowY, tierNameStr, {
      color: th.nameColor,
      fontFamily: "Signika",
      fontSize: "13px",
      fontStyle: "bold",
      stroke: "#071122",
      strokeThickness: 3,
      shadow: { offsetX: 0, offsetY: 1, color: "rgba(0,0,0,0.45)", blur: 2, fill: true },
    }).setOrigin(0, 0.5).setDepth(D + 8));

    const maxNameW = Math.max(54, (barX + barW - rightReservedW) - nameStartX);
    if (nameLabel.width > maxNameW) {
      nameLabel.setScale(maxNameW / nameLabel.width);
    }
    seasonTierObjs.push(tagTxt, nameLabel);

    let crestImg = null;
    if (clickable) {
      const hit = reg(scene.add.zone(barX + barW / 2, barY, barW, barH + 6)
        .setDepth(D + 9)
        .setInteractive({ cursor: "pointer" }));
      hit.on("pointerover", () => {
        plateImg.setTexture(hovTexKey);
        if (crestImg && crestImg._baseScale) crestImg.setScale(crestImg._baseScale * 1.07);
      });
      hit.on("pointerout", () => {
        plateImg.setTexture(baseTexKey);
        if (crestImg && crestImg._baseScale) crestImg.setScale(crestImg._baseScale);
      });
      hit.on("pointerup", () => void openSeasonProgressModal({ scene, userId }));
      seasonTierObjs.push(hit);
    }

    if (!tier) return;
    const show = () => {
      if (request !== tierRequest || !isAlive() || !maskG.scene || !scene.textures.exists(key)) return;
      const img = reg(scene.add.image(barX + 18, barY, key).setOrigin(0.5, 0.5).setDepth(D + 8));
      const maxDim = Math.max(1, img.width, img.height);
      const fitScale = 29 / maxDim;
      img.setScale(fitScale);
      img._baseScale = fitScale;
      crestImg = img;
      seasonTierObjs.push(img);
    };
    if (scene.textures.exists(key)) show();
    else {
      scene.load.once(`filecomplete-image-${key}`, show);
      scene.load.image(key, seasonRankIcon(id));
      if (!scene.load.isLoading()) scene.load.start();
    }
  };

  if (userId) {
    setRankTier(null, null, true);
    const pending = tierRequest;
    fetchSeasonStanding(userId).catch(() => null).then(standing => {
      if (pending === tierRequest && isAlive() && maskG.scene) {
        setRankTier(standing?.progress.tier.id, standing?.progress.exp);
      }
    });
  }

  const setCharacter = (rawCharName, skinId = 1, { animate = true, wingId } = {}) => {
    if (!isAlive() || !rawCharName || rawCharName === "Unknown") return;
    const charName = String(rawCharName).replace(/ /g, "_");
    const skin = skinId || 1;
    const fk0 = `${charName}_${skin}_idle_000`;
    const request = ++characterRequest;

    const doSpawn = () => {
      if (!isAlive() || !maskG.scene || request !== characterRequest || !scene.textures.exists(fk0)) return;
      try { charPlaceholder?.destroy(); } catch (e) {}
      try { charSpriteObj?.destroy(); } catch (e) {}
      const srcImg = scene.textures.get(fk0).getSourceImage();
      const charScale = Math.min((AVT_W - 20) / srcImg.width, (AVT_H - 20) / srcImg.height) * 0.78;
      const sp = reg(
        scene.add.sprite(AVX, AVY + Math.round(AVT_H * 0.05), fk0)
          .setScale(charScale)
          .setDepth(D + 4)
          .setMask(geomMask)
      );
      if (animate) {
        const ak = `${charName}_${skin}_idle`;
        let allFramesReady = true;
        for (let i = 0; i < 18; i++) {
          if (!scene.textures.exists(`${charName}_${skin}_idle_${String(i).padStart(3, "0")}`)) {
            allFramesReady = false; break;
          }
        }
        if (allFramesReady) {
          if (!scene.anims.exists(ak)) {
            const frames = [];
            for (let i = 0; i < 18; i++)
              frames.push({ key: `${charName}_${skin}_idle_${String(i).padStart(3, "0")}` });
            scene.anims.create({ key: ak, frames, frameRate: 12, repeat: -1 });
          }
          sp.play(ak);
        }
      }
      charSpriteObj = sp;
      setCharacterWing(scene, sp, charName, skin, wingId, userId);
    };

    if (scene.textures.exists(fk0) && scene.textures.get(fk0).key !== "__MISSING") {
      doSpawn();
    } else {
      try { charPlaceholder?.destroy(); } catch (e) {}
      charPlaceholder = reg(
        scene.add.text(AVX, AVY, "...", { fontFamily: "Signika", fontSize: "20px", color: "#fff" })
          .setOrigin(0.5).setDepth(D + 4)
      );
      const count = animate ? 18 : 1;
      for (let i = 0; i < count; i++) {
        const num = String(i).padStart(3, "0");
        const k   = `${charName}_${skin}_idle_${num}`;
        if (!scene.textures.exists(k)) {
          scene.load.image(k, `./assets/characters/${charName}/${charName}_${skin}/PNG/PNG Sequences/Idle/0_${charName}_Idle_${num}.png`);
        }
      }
      scene.load.once(animate ? "complete" : `filecomplete-image-${fk0}`, doSpawn);
      if (!scene.load.isLoading()) scene.load.start();
    }
  };

  // ── CỘT PHẢI (TRÊN): 2 thẻ chỉ số mini 3D đồng bộ icon game + 2 Thẻ Tarot lớn ──
  const botRowH = 64;
  const botGap  = 10;
  const topBoxH = height - botRowH - botGap;
  drawRecessedInfoTray(scene, reg, rightX + rightW / 2, top, rightW, topBoxH, 14).setDepth(D + 2);

  const statPad   = 10;
  const statGap   = 8;
  const statTop   = top + 8;
  const statH     = 38;
  const statRowY  = Math.round(statTop + statH / 2);
  const availStatW = rightW - statPad * 2 - statGap;
  const winCardW  = Math.round(availStatW * 0.53);
  const joinCardW = availStatW - winCardW;
  const winCardX  = rightX + statPad;
  const joinCardX = winCardX + winCardW + statGap;

  // Thẻ 1: Tỷ lệ thắng (bỏ vòng tròn, icon Cúp 3D phóng lớn nổi bóng + dải màu vàng kim + thanh tiến độ bóng)
  reg(
    scene.add.image(winCardX, statTop, getProfileStatCardTex(scene, winCardW, statH, "win"))
      .setOrigin(0, 0).setDisplaySize(winCardW, statH).setDepth(D + 3)
  );
  attachProfileGameIcon(scene, winCardX + 21, statRowY - 0.5, "trophy", 27, D + 5.2, reg, isAlive, { shadow: true, angle: -5 });

  reg(scene.add.text(winCardX + 41, statTop + 12, "Tỷ lệ thắng", {
    fontFamily: "Signika", fontSize: "10.5px", color: "#7f541a", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 5));
  const winRateTxt = reg(scene.add.text(winCardX + winCardW - 9, statTop + 12, "—", {
    fontFamily: "Signika", fontSize: "13.5px", color: "#3d1f02", fontStyle: "bold",
  }).setOrigin(1, 0.5).setDepth(D + 5));

  const miniBarX = winCardX + 41;
  const miniBarY = statTop + 24;
  const miniBarW = Math.max(44, winCardW - 50);
  const miniBarH = 6.5;
  const barBgG = reg(scene.add.graphics().setDepth(D + 4));
  barBgG.fillStyle(0x9a7536, 0.34).fillRoundedRect(miniBarX, miniBarY, miniBarW, miniBarH, miniBarH / 2);
  barBgG.lineStyle(0.9, 0x8a6428, 0.32).strokeRoundedRect(miniBarX, miniBarY, miniBarW, miniBarH, miniBarH / 2);
  const barFillG = reg(scene.add.graphics().setDepth(D + 5));

  // Thẻ 2: Tham gia (bỏ vòng tròn, icon Lịch 3D phóng lớn nổi bóng + dải xanh lam + ngày rõ nét)
  reg(
    scene.add.image(joinCardX, statTop, getProfileStatCardTex(scene, joinCardW, statH, "join"))
      .setOrigin(0, 0).setDisplaySize(joinCardW, statH).setDepth(D + 3)
  );
  attachProfileGameIcon(scene, joinCardX + 21, statRowY - 0.5, "calendar", 25, D + 5.2, reg, isAlive, { shadow: true, angle: -4 });

  reg(scene.add.text(joinCardX + 40, statTop + 12, "Tham gia", {
    fontFamily: "Signika", fontSize: "10.5px", color: "#7f541a", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 5));
  const joinDateTxt = reg(scene.add.text(joinCardX + 40, statTop + 26, "—", {
    fontFamily: "Signika", fontSize: "13.2px", color: "#3d1f02", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 5));

  const divG = reg(scene.add.graphics().setDepth(D + 3));
  divG.fillStyle(0xb68d4c, 0.24);
  divG.fillRect(rightX + 14, statTop + statH + 5, rightW - 28, 1);

  // Khu vực 2 Thẻ Tarot lớn song song
  const cardAreaTop = top + 55;
  const cardAreaH   = topBoxH - 61;
  const CARD_GAP    = 14;
  const cardW       = Math.min(134, Math.floor((rightW - 28 - CARD_GAP) / 2));
  const cardH       = Math.min(cardAreaH - 26, Math.round(cardW * 1.44));
  const cardCY      = Math.round(cardAreaTop + (cardAreaH - 20) / 2);
  const c1cx        = Math.round(rightX + rightW / 2 - (cardW + CARD_GAP) / 2);
  const c2cx        = Math.round(rightX + rightW / 2 + (cardW + CARD_GAP) / 2);

  let tarotObjs = [];
  const clearTarotObjs = () => {
    tarotObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
    tarotObjs = [];
  };

  const getEmptyTarotSlotKey = (w, h) => {
    const W = Math.round(w);
    const H = Math.round(h);
    const cacheKey = `profile_empty_tarot_slot_${W}x${H}`;
    if (scene.textures.exists(cacheKey)) return cacheKey;
    const DPR = 2;
    const tex = scene.textures.createCanvas(cacheKey, W * DPR, H * DPR);
    const ctx = tex.getContext();
    ctx.scale(DPR, DPR);

    const drawRR = (x, y, rw, rh, r) => {
      const rr = Math.min(r, rw / 2, rh / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + rw - rr, y);
      ctx.arcTo(x + rw, y, x + rw, y + rr, rr);
      ctx.lineTo(x + rw, y + rh - rr);
      ctx.arcTo(x + rw, y + rh, x + rw - rr, y + rh, rr);
      ctx.lineTo(x + rr, y + rh);
      ctx.arcTo(x, y + rh, x, y + rh - rr, rr);
      ctx.lineTo(x, y + rr);
      ctx.arcTo(x, y, x + rr, y, rr);
      ctx.closePath();
    };

    // Nền thẻ trống dạng rãnh lõm ấm hài hòa với khay thông tin
    drawRR(1, 1, W - 2, H - 2, 11);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "rgba(180, 146, 88, 0.18)");
    bg.addColorStop(1, "rgba(155, 118, 62, 0.11)");
    ctx.fillStyle = bg;
    ctx.fill();

    // Viền ngoài mảnh
    ctx.strokeStyle = "rgba(176, 138, 76, 0.42)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Khung nét đứt bên trong giống ô chọn thẻ bài
    drawRR(7, 7, W - 14, H - 14, 8);
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "rgba(152, 112, 54, 0.56)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.setLineDash([]);

    tex.refresh();
    return cacheKey;
  };

  const setTarotCards = (rawCards) => {
    if (!isAlive()) return;
    clearTarotObjs();
    const cards = (rawCards || []).slice(0, 2);
    const emptySlotKey = getEmptyTarotSlotKey(cardW, cardH);

    // Luôn hiển thị đủ 2 ô thẻ bài cố định (có thẻ hiện thẻ, trống hiện ô nét đứt "Chưa trang bị")
    [c1cx, c2cx].forEach((cx, i) => {
      const card = cards[i];
      if (!card) {
        tarotObjs.push(reg(
          scene.add.image(cx, cardCY, emptySlotKey).setDisplaySize(cardW, cardH).setDepth(D + 3)
        ));
        tarotObjs.push(reg(
          scene.add.text(cx, cardCY, "Chưa\ntrang bị", {
            fontFamily: "Signika",
            fontSize: "14px",
            fontStyle: "bold",
            color: "#8c6934",
            align: "center",
            lineSpacing: 3,
            resolution: 2,
          }).setOrigin(0.5).setDepth(D + 4)
        ));
        return;
      }

      const id   = card.id || card.tarot_id;
      const lvl  = Number(card.level) >= 2 ? 2 : 1;
      const key  = tarotLevelKey(id, lvl, false, card);
      const key2 = tarotLevelKey(id, lvl, true, card);

      const sg = reg(scene.add.graphics().setDepth(D + 3));
      sg.fillStyle(0x2a1400, 0.26);
      sg.fillRoundedRect(cx - cardW / 2 + 2.5, cardCY - cardH / 2 + 4, cardW, cardH, 9);
      tarotObjs.push(sg);

      const doRenderCard = (usedKey) => {
        if (!isAlive()) return;
        const tex = scene.textures.get(usedKey);
        if (!tex || tex.key === "__MISSING") return;
        const asp = tex.source[0].width / tex.source[0].height;
        let dw = cardW, dh = cardW / asp;
        if (dh > cardH) { dh = cardH; dw = cardH * asp; }
        tarotObjs.push(reg(scene.add.image(cx, cardCY, usedKey).setDisplaySize(dw, dh).setDepth(D + 4)));
        if (card.name) {
          tarotObjs.push(reg(scene.add.text(cx, cardCY + dh / 2 + 7, card.name, {
            fontFamily: "Signika", fontSize: "12.5px",
            fontStyle: "bold", color: "#4a2400", align: "center",
            wordWrap: { width: cardW + 10 },
          }).setOrigin(0.5, 0).setDepth(D + 4)));
        }
      };

      const tryLoad = (k, path, fallbackK, fallbackPath) => {
        if (scene.textures.exists(k) && scene.textures.get(k).key !== "__MISSING") {
          doRenderCard(k); return;
        }
        scene.load.once(`filecomplete-image-${k}`, () => doRenderCard(k));
        scene.load.once("loaderror", (f) => {
          if (f?.key !== k) return;
          if (scene.textures.exists(fallbackK)) { doRenderCard(fallbackK); return; }
          scene.load.once(`filecomplete-image-${fallbackK}`, () => doRenderCard(fallbackK));
          scene.load.image(fallbackK, fallbackPath);
          if (!scene.load.isLoading()) scene.load.start();
        });
        scene.load.image(k, path);
        if (!scene.load.isLoading()) scene.load.start();
      };

      tryLoad(key, tarotImagePath(id, lvl, false, card), key2, tarotImagePath(id, lvl, true, card));
    });
  };

  // ── CỘT PHẢI (ĐÁY): Khay Số trận / Thắng + Nút Candy Pill 3D thông minh ──
  const botY     = top + topBoxH + botGap;
  const btnGap   = 10;
  const statBoxW = Math.round((rightW - btnGap) * 0.54);
  const btnW     = rightW - btnGap - statBoxW;

  drawRecessedInfoTray(scene, reg, rightX + statBoxW / 2, botY, statBoxW, botRowH, 12).setDepth(D + 2);
  const gamesTxt = reg(scene.add.text(rightX + 14, botY + 20, "Số trận: ...", {
    fontFamily: "Signika", fontSize: "14.5px", color: "#4a2400", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 4));
  const winsTxt = reg(scene.add.text(rightX + 14, botY + 44, "Thắng: ...", {
    fontFamily: "Signika", fontSize: "14.5px", color: "#4a2400", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 4));

  const btnCX = Math.round(rightX + statBoxW + btnGap + btnW / 2);
  const btnCY = Math.round(botY + botRowH / 2);
  const jellyW = Math.max(96, btnW - 18);
  const jellyH = 42;

  let fbObjs = [];
  let selfDotObj = null;
  let friendState = isSelf ? "self" : "none";

  const clearActionBtn = () => {
    fbObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
    fbObjs = [];
    try { selfDotObj?.destroy?.(); } catch (e) {}
    selfDotObj = null;
  };

  refreshSelfActionDot = () => {
    if (!isSelf || !isAlive()) return;
    try { selfDotObj?.destroy?.(); } catch (e) {}
    selfDotObj = null;
    if (!currentVipState.hasClaimable) return;
    const dx = Math.round(btnCX + jellyW / 2 - 6);
    const dy = Math.round(btnCY - jellyH / 2 + 4);
    const dot = reg(scene.add.graphics().setDepth(D + 9));
    dot.fillStyle(0xef4444, 1).fillCircle(dx, dy, 5.5);
    dot.lineStyle(1.8, 0xfffdf5, 1).strokeCircle(dx, dy, 5.5);
    selfDotObj = dot;
  };

  const renderBottomActionBtn = (state) => {
    if (!isAlive()) return;
    friendState = state;
    clearActionBtn();

    let cfg;
    if (isSelf || state === "self") {
      cfg = {
        text: "Ưu đãi VIP",
        palette: "amber",
        fontSize: 15.5,
        alpha: 1,
        onClick: userId ? openOwnVipModal : null,
      };
    } else if (state === "accepted") {
      cfg = {
        text: "Bạn bè",
        palette: "green",
        fontSize: 15.5,
        alpha: 0.96,
        onClick: null,
      };
    } else if (state === "pending_sent") {
      cfg = {
        text: "Đã gửi",
        palette: "silver",
        fontSize: 15.5,
        alpha: 0.92,
        onClick: null,
      };
    } else {
      cfg = {
        text: "Kết bạn",
        palette: "blue",
        fontSize: 16,
        alpha: 1,
        onClick: typeof onAddFriend === "function" ? onAddFriend : null,
      };
    }

    const jb = createJellyBadge(scene, {
      text: cfg.text,
      palette: cfg.palette,
      height: jellyH,
      fontSize: cfg.fontSize,
      radius: 10,
      padX: 14,
      minWidth: jellyW,
      maxWidth: jellyW,
      x: btnCX,
      y: btnCY,
      originX: 0.5,
      originY: 0.5,
      depth: D + 4,
    });
    const img = reg(jb.img);
    img.setAlpha(cfg.alpha);
    fbObjs.push(img);

    if (typeof cfg.onClick === "function") {
      const baseSX = img.scaleX;
      const baseSY = img.scaleY;
      const zone = reg(scene.add.zone(btnCX, btnCY, jellyW, jellyH)
        .setInteractive({ useHandCursor: true }).setDepth(D + 7));
      fbObjs.push(zone);
      zone.on("pointerover", () => {
        if (!img.active) return;
        scene.tweens.killTweensOf(img);
        scene.tweens.add({
          targets: img,
          y: btnCY - 1.5,
          scaleX: baseSX * 1.03,
          scaleY: baseSY * 1.03,
          duration: 95,
          ease: "Sine.easeOut",
        });
      });
      zone.on("pointerout", () => {
        if (!img.active) return;
        scene.tweens.killTweensOf(img);
        scene.tweens.add({
          targets: img,
          y: btnCY,
          scaleX: baseSX,
          scaleY: baseSY,
          duration: 95,
          ease: "Sine.easeOut",
        });
      });
      zone.on("pointerdown", () => {
        if (!img.active) return;
        scene.tweens.killTweensOf(img);
        img.setPosition(btnCX, btnCY + 1.5).setScale(baseSX * 0.96, baseSY * 0.96);
      });
      zone.on("pointerup", () => {
        if (!img.active) return;
        img.setPosition(btnCX, btnCY).setScale(baseSX, baseSY);
        cfg.onClick();
      });
    }

    if (isSelf) refreshSelfActionDot();
  };

  const setFriendState = (state) => {
    if (isSelf) return;
    if (state === "accepted") renderBottomActionBtn("accepted");
    else if (state === "pending_sent") renderBottomActionBtn("pending_sent");
    else renderBottomActionBtn("none");
  };

  const setFriendDisabled = (disabled) => {
    if (isSelf) return;
    if (!disabled) {
      renderBottomActionBtn("none");
    } else if (friendState !== "accepted") {
      renderBottomActionBtn("pending_sent");
    }
  };

  renderBottomActionBtn(isSelf ? "self" : "none");

  const setStats = ({ totalGames = 0, totalWins = 0, createdAt = null, elo = null, vipTier = undefined, totalTopupVnd = undefined, error = null } = {}) => {
    if (!isAlive()) return;
    if (vipTier !== undefined) {
      renderHeaderVipBadge(vipTier, {
        hasClaimable: currentVipState.hasClaimable,
        totalTopupVnd: totalTopupVnd ?? currentVipState.totalTopupVnd,
      });
    }
    if (error) { gamesTxt.setText(error); return; }
    gamesTxt.setText(`Số trận: ${totalGames}`);
    winsTxt.setText(`Thắng: ${totalWins}`);
    const rate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;
    winRateTxt.setText(`${rate}%`);
    winRateTxt.setColor(rate >= 60 ? "#15803d" : rate >= 40 ? "#b86b08" : "#c02620");

    barFillG.clear();
    const fillW = rate > 0 ? Math.max(8, Math.round(Math.min(1, rate / 100) * miniBarW)) : 0;
    if (fillW > 0) {
      const color = rate >= 60 ? 0x22c55e : rate >= 40 ? 0xf59e0b : 0xef4444;
      barFillG.fillStyle(color, 1);
      barFillG.fillRoundedRect(miniBarX, miniBarY, fillW, miniBarH, miniBarH / 2);
      barFillG.fillStyle(0xffffff, 0.34);
      barFillG.fillRoundedRect(miniBarX + 1, miniBarY + 0.8, Math.max(0, fillW - 2), 2.2, 1.1);
    }

    if (createdAt) {
      const d = new Date(createdAt);
      joinDateTxt.setText(d.toLocaleDateString("vi-VN", {
        day: "2-digit", month: "2-digit", year: "numeric",
      }));
    } else if (elo != null) {
      joinDateTxt.setText(`${elo} ELO`);
    } else {
      joinDateTxt.setText("N/A");
    }
  };

  return {
    setIdentity,
    setAvatar: (id) => avatarBadge?.setAvatar?.(id),
    setBackground,
    setSeasonCosmetic,
    setTopBadges,
    setRankTier,
    setCharacter,
    setStats,
    setVipBadge: renderHeaderVipBadge,
    setTarotCards,
    setFriendState,
    setFriendDisabled,
    destroy: () => {
      cosmeticRequest++;
      backgroundRequest++;
      tierRequest++;
      headerBackdropReq++;
      if (headerBackdropKey && scene.textures.exists(headerBackdropKey)) {
        try { scene.textures.remove(headerBackdropKey); } catch {}
      }
      headerBackdropKey = null;
      headerBackdropObj = null;
      clearHeaderFx();
      clearRankPlateKeys();
      clearTarotObjs();
      clearVipBadgeObjs();
      ownObjs.forEach(o => {
        try { scene.tweens.killTweensOf(o); } catch {}
        try { o?.destroy?.(); } catch (e) {}
      });
      ownObjs.length = 0;
    },
  };
}
