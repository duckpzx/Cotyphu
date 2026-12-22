import { getPlayerData } from "../../server/utils/playerData.js";
import EcoinManager from "../../server/utils/ecoinManager.js";
import { createCandyPillButton, getCandyPillBgTexture } from "../../utils/candyButton.js";
import { drawCreamModalPanel } from "../../utils/creamPanel.js";
import { playBoardDiceSound, playBoardAnswerSound, playBoardErrSound } from "../../utils/clickSound.js";
import { avatarImagePath, normalizeAvatarId, renderAvatarBadge } from "../../utils/avatarBadge.js";
import PowerDiceSystem from "../components/PowerDiceSystem.js";
import { BoardQuizAndBuildModalsMethods } from "../board/BoardQuizAndBuildModals.js";
import {
  FOREST_CELLS, FOREST_GOAL, FOREST_HAMMERS, FOREST_HOUSES,
  FOREST_LAYOUT_SECONDS, FOREST_ROLL_SECONDS, FOREST_STAKES, FOREST_STEP_MS, FOREST_STRIKE_SECONDS,
} from "../../shared/forestDuelRules.js";
import {
  addForestHammer, addForestOrb, createForestRunner, drawForestLeylinePath, drawForestSanctuaryCore,
  drawForestStone, ensureForestVfxAnims, forestCellCoordinates, forestSanctuaryCenter,
  FOREST_CELL_SIZE, FOREST_TEXTURE, FOREST_VFX_ATLAS,
  playForestBuildFx, playForestImpact, playForestPushBolt,
} from "./ForestDuelArt.js";
import { drawForestDuelLobby } from "./ForestDuelLobby.js";

const endpoint = "/api/forest-duel";
const money = amount => Number(amount).toLocaleString("vi-VN");
const outcomes = { enemy: "Trúng nhà địch", own: "Phá nhầm nhà mình", empty: "Ô trống", timeout: "Hết giờ" };
const FONT = "Signika, Arial, sans-serif";

/**
 * Dựng nền dải ribbon kính xanh mờ dần sang trong suốt 2 đầu (HiDPI 2x) cho chỉ dẫn/thông báo trong trận.
 */
function buildHudRibbonTex(scene, w, h, tone = "teal") {
  const rw = Math.round(w), rh = Math.round(h);
  const key = `forest_hud_ribbon_v1_${tone}_${rw}x${rh}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, rw * 2, rh * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);

  const pal = {
    teal:   { c0: "rgba(4, 24, 42, 0)", c1: "rgba(6, 36, 58, 0.78)", c2: "rgba(10, 52, 78, 0.86)", line: "rgba(110, 236, 240, 0.75)" },
    amber:  { c0: "rgba(42, 22, 4, 0)", c1: "rgba(74, 38, 10, 0.80)", c2: "rgba(96, 52, 14, 0.88)", line: "rgba(255, 214, 112, 0.82)" },
    strike: { c0: "rgba(46, 14, 12, 0)", c1: "rgba(82, 24, 18, 0.80)", c2: "rgba(108, 34, 22, 0.88)", line: "rgba(255, 168, 92, 0.82)" },
  }[tone] || { c0: "rgba(4, 24, 42, 0)", c1: "rgba(6, 36, 58, 0.78)", c2: "rgba(10, 52, 78, 0.86)", line: "rgba(110, 236, 240, 0.75)" };

  const bg = ctx.createLinearGradient(0, 0, rw, 0);
  bg.addColorStop(0.00, pal.c0);
  bg.addColorStop(0.18, pal.c1);
  bg.addColorStop(0.50, pal.c2);
  bg.addColorStop(0.82, pal.c1);
  bg.addColorStop(1.00, pal.c0);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, rw, rh);

  const ln = ctx.createLinearGradient(0, 0, rw, 0);
  ln.addColorStop(0.00, pal.c0);
  ln.addColorStop(0.24, pal.line);
  ln.addColorStop(0.50, "rgba(255, 250, 225, 0.85)");
  ln.addColorStop(0.76, pal.line);
  ln.addColorStop(1.00, pal.c0);
  ctx.fillStyle = ln;
  ctx.fillRect(0, 0, rw, 1.2);
  ctx.fillRect(0, rh - 1.2, rw, 1.2);

  tex.refresh();
  return key;
}

/**
 * Dựng thẻ HUD người chơi kính 3D hoàng gia (HiDPI 2x) đồng bộ với trận đấu.
 */
function buildDuelPlayerHudTex(scene, w, h, left = true) {
  const rw = Math.round(w), rh = Math.round(h);
  const key = `forest_player_hud_v2_${left ? "L" : "R"}_${rw}x${rh}`;
  if (scene.textures.exists(key)) return key;

  const DPR = 2;
  const tex = scene.textures.createCanvas(key, rw * DPR, rh * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const r = 12;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(1, 1, rw - 2, rh - 2, r);
  ctx.clip();

  // Thân kính xanh dương / tím hoàng gia bán trong suốt
  const body = ctx.createLinearGradient(0, 0, 0, rh);
  if (left) {
    body.addColorStop(0.0, "rgba(11, 56, 108, 0.90)");
    body.addColorStop(0.45, "rgba(7, 36, 74, 0.92)");
    body.addColorStop(1.0, "rgba(4, 22, 48, 0.95)");
  } else {
    body.addColorStop(0.0, "rgba(68, 24, 102, 0.90)");
    body.addColorStop(0.45, "rgba(44, 16, 70, 0.92)");
    body.addColorStop(1.0, "rgba(26, 9, 44, 0.95)");
  }
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, rw, rh);

  // Thanh tiêu đề tên sáng bóng ở đỉnh thẻ
  const hdr = ctx.createLinearGradient(0, 0, 0, 26);
  if (left) {
    hdr.addColorStop(0.0, "#3cbfff");
    hdr.addColorStop(0.5, "#1580e8");
    hdr.addColorStop(1.0, "#0a4c9e");
  } else {
    hdr.addColorStop(0.0, "#d87aff");
    hdr.addColorStop(0.5, "#9a2de0");
    hdr.addColorStop(1.0, "#5c1291");
  }
  ctx.fillStyle = hdr;
  ctx.fillRect(1, 1, rw - 2, 25);

  // Vệt bóng kính trên dải tiêu đề
  const gloss = ctx.createLinearGradient(0, 1, 0, 13);
  gloss.addColorStop(0, "rgba(255,255,255,0.42)");
  gloss.addColorStop(1, "rgba(255,255,255,0.02)");
  ctx.fillStyle = gloss;
  ctx.fillRect(1, 1, rw - 2, 12);

  // Đường kẻ sáng phân tách dải tên & phần Tinh Cầu
  ctx.fillStyle = left ? "rgba(176, 238, 255, 0.55)" : "rgba(240, 198, 255, 0.55)";
  ctx.fillRect(1, 25.5, rw - 2, 1);
  ctx.restore();

  // Viền kim loại sáng mảnh bao quanh thẻ
  const rim = ctx.createLinearGradient(0, 0, 0, rh);
  if (left) {
    rim.addColorStop(0.0, "#c8f4ff");
    rim.addColorStop(0.5, "#3bb6f5");
    rim.addColorStop(1.0, "#124c8a");
  } else {
    rim.addColorStop(0.0, "#f5d4ff");
    rim.addColorStop(0.5, "#c264f5");
    rim.addColorStop(1.0, "#541382");
  }
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(1, 1, rw - 2, rh - 2, r);
  ctx.stroke();

  tex.refresh();
  return key;
}

/**
 * Dựng bảng kết quả trận đấu kính 3D sang trọng ở trung tâm bàn cờ.
 */
function buildResultBannerTex(scene, w, h, state = "win") {
  const rw = Math.round(w), rh = Math.round(h);
  const key = `forest_result_card_v1_${state}_${rw}x${rh}`;
  if (scene.textures.exists(key)) return key;

  const DPR = 2;
  const tex = scene.textures.createCanvas(key, rw * DPR, rh * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  const r = 18;

  const pal = {
    win:  { top: "rgba(12, 66, 54, 0.94)", bot: "rgba(6, 30, 38, 0.96)", rimTop: "#fff4b8", rimBot: "#d98218", glow: "rgba(74, 240, 168, 0.24)" },
    draw: { top: "rgba(20, 56, 94, 0.94)", bot: "rgba(9, 26, 52, 0.96)", rimTop: "#d4f4ff", rimBot: "#2b7cc4", glow: "rgba(96, 206, 255, 0.22)" },
    lose: { top: "rgba(72, 22, 34, 0.94)", bot: "rgba(32, 10, 20, 0.96)", rimTop: "#ffc2cc", rimBot: "#9e2538", glow: "rgba(255, 106, 128, 0.20)" },
  }[state] || {};

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(2, 2, rw - 4, rh - 4, r);
  ctx.clip();

  const bg = ctx.createLinearGradient(0, 0, 0, rh);
  bg.addColorStop(0, pal.top);
  bg.addColorStop(1, pal.bot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, rw, rh);

  const glow = ctx.createRadialGradient(rw / 2, 28, 8, rw / 2, 28, rw * 0.56);
  glow.addColorStop(0, pal.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, rw, rh);

  const sheen = ctx.createLinearGradient(0, 0, 0, rh * 0.42);
  sheen.addColorStop(0, "rgba(255,255,255,0.16)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(2, 2, rw - 4, rh * 0.42);
  ctx.restore();

  const rim = ctx.createLinearGradient(0, 0, 0, rh);
  rim.addColorStop(0, pal.rimTop);
  rim.addColorStop(1, pal.rimBot);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(2, 2, rw - 4, rh - 4, r);
  ctx.stroke();

  tex.refresh();
  return key;
}

export function openForestDuel(scene, onClose) {
  const player = getPlayerData(scene);
  const token = player?.token || localStorage.getItem("token");
  if (!token) return null;
  const { width, height } = scene.scale;
  const center = width / 2;
  const depth = 3900;
  const frame = [], body = [], help = [], hitFx = [];
  const avatarRequests = new Set();
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const keep = object => { frame.push(object); return object; };
  const add = object => { body.push(object); return object; };
  const tidy = objects => objects.splice(0).forEach(object => {
    try { scene.tweens.killTweensOf(object); } catch {}
    if (object.scene) object.destroy();
  });
  const helpTimers = [];
  const clearHelpTimers = () => helpTimers.splice(0).forEach(ev => { try { ev?.remove?.(false); } catch {} });
  const dismissedKey = `forestDuelDismissed:${player?.user?.id}`;
  let dismissed = sessionStorage.getItem(dismissedKey);
  let sawInitialView = false;
  let view, timerText, selected = null, moveFrom = null, pending = false, busy = false, requestId = 0;
  let stake = FOREST_STAKES[0], serverOffset = 0, closed = false, notice = "", connectionLost = false;
  let rolling = false;
  let diceSystem;
  let runner, runnerMatchId, runnerCell, walking, targetBounce, quizKey, impactView, radarTween;
  let quizAnswerPending = null, quizRevealing = false;

  const close = () => {
    if (closed) return;
    closed = true;
    heartbeat.remove(false);
    scene.events.off("shutdown", close);
    if (view?.waiting || pending) {
      fetch(`${endpoint}/cancel`, { method: "POST", headers, body: "{}", keepalive: true }).catch(() => {});
    }
    clearHelpTimers();
    tidy(help);
    BoardQuizAndBuildModalsMethods._closeQuizPanel.call(scene);
    diceSystem?.destroy();
    walking?.stop();
    targetBounce?.stop();
    radarTween?.stop();
    tidy(hitFx);
    tidy(body);
    tidy(frame);
    onClose?.();
  };
  const label = (x, y, value, size, color = "#f8efcc", parent = add, layer = depth + 5, wrap = 940) =>
    parent(scene.add.text(x, y, value, {
      fontFamily: FONT, fontSize: `${size}px`, fontStyle: "800", color,
      align: "center", wordWrap: { width: wrap }, resolution: 2, stroke: "#112c2a", strokeThickness: 2.5,
    }).setOrigin(0.5).setDepth(layer));
  const button = (x, y, w, value, variant, onClick, disabled = false, h = 44, fontSize = 18) => {
    createCandyPillButton(scene, {
      x, y, w, h, fontSize, label: value, variant, onClick,
      disabled: disabled || pending || rolling || Boolean(walking || impactView) || connectionLost,
      depth: depth + 6, zoneDepth: depth + 7,
    }).objects.forEach(add);
  };
  const plaque = (x, y, w, h, variant, push = add, layer = depth + 4) => {
    const texture = getCandyPillBgTexture(scene, w, h, variant);
    return push(scene.add.image(x, y, texture.key)
      .setDisplaySize(texture.displayW, texture.displayH).setDepth(layer));
  };

  keep(scene.add.rectangle(center, height / 2, width, height, 0x071e19, 0.88)
    .setDepth(depth).setInteractive());
  const forest = keep(scene.add.image(center, height / 2, FOREST_TEXTURE).setDepth(depth + 1));
  forest.setScale(Math.max(width / forest.width, height / forest.height));
  const lobbyBackground = keep(scene.add.image(center, height / 2, "bg_room").setDepth(depth + 1.5));
  lobbyBackground.setScale(Math.max(width / lobbyBackground.width, height / lobbyBackground.height));
  scene.events.once("shutdown", close);
  const forestShade = keep(scene.add.rectangle(center, height / 2, width, height, 0x051c22, 0.10).setDepth(depth + 2));

  // Hạt đom đóm rừng phép thuật bay lơ lửng dịu mắt tạo không khí sống động
  for (let i = 0; i < 22; i++) {
    const fx = Phaser.Math.Between(36, width - 36);
    const fy = Phaser.Math.Between(82, height - 36);
    const col = i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0x67f5d2 : 0x7dd3fc;
    const dot = keep(scene.add.circle(fx, fy, Phaser.Math.FloatBetween(1.8, 3.6), col, Phaser.Math.FloatBetween(0.28, 0.68))
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 2.5));
    scene.tweens.add({
      targets: dot,
      x: fx + Phaser.Math.Between(-42, 42),
      y: fy - Phaser.Math.Between(22, 56),
      alpha: { from: 0.12, to: 0.82 },
      duration: Phaser.Math.Between(2100, 4000),
      yoyo: true,
      repeat: -1,
      delay: Phaser.Math.Between(0, 1400),
      ease: "Sine.easeInOut",
    });
  }

  const titleText = keep(scene.add.text(center, 36, "THẾ CỜ HÔM NAY", {
    fontFamily: FONT, fontSize: "30px", color: "#ffffff", fontStyle: "900",
    stroke: "#003388", strokeThickness: 6, resolution: 2,
    shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
  }).setOrigin(0.5).setPadding(8, 6, 8, 6).setDepth(depth + 5));

  // Nút Quay lại & Nút ? Hướng dẫn đồng bộ đúng kích thước 60x60 (= nút bên ngoài) ở cả sảnh chờ lẫn trong trận
  const HEADER_BTN_SIZE = 60;
  const backTex = scene.textures.exists("back") ? "back" : "close_btn";
  const applyBackSize = (hover = false) => {
    const s = HEADER_BTN_SIZE * (hover ? 1.08 : 1);
    backBtn.setDisplaySize(s, s);
  };
  const backBtn = keep(scene.add.image(48, 48, backTex).setDisplaySize(HEADER_BTN_SIZE, HEADER_BTN_SIZE)
    .setDepth(depth + 9).setInteractive({ cursor: "pointer" }));
  backBtn.on("pointerover", () => applyBackSize(true));
  backBtn.on("pointerout", () => applyBackSize(false));
  backBtn.on("pointerup", close);

  const helpBtn = keep(scene.add.image(width - 48, 48, "icon_question").setDisplaySize(HEADER_BTN_SIZE, HEADER_BTN_SIZE)
    .setDepth(depth + 9).setInteractive({ cursor: "pointer" }));
  helpBtn.on("pointerover", () => helpBtn.setDisplaySize(HEADER_BTN_SIZE * 1.08, HEADER_BTN_SIZE * 1.08));
  helpBtn.on("pointerout", () => helpBtn.setDisplaySize(HEADER_BTN_SIZE, HEADER_BTN_SIZE));
  helpBtn.on("pointerup", showHelp);

  const helpCaption = keep(scene.add.text(width - 48, 86, "Luật chơi", {
    fontFamily: FONT, fontSize: "12px", color: "#e8fffa", fontStyle: "800",
    stroke: "#0b2a26", strokeThickness: 3, resolution: 2,
  }).setOrigin(0.5).setDepth(depth + 9));

  function positionHeaderControls(inMatch) {
    if (inMatch) {
      // Trong trận: giữ đúng kích thước 60x60 (= nút bên ngoài), xếp gọn dọc mép trái dưới thẻ người chơi
      titleText.setPosition(center, 30).setOrigin(0.5);
      backBtn.setPosition(48, 134);
      applyBackSize(false);
      helpBtn.setPosition(48, 210).setDisplaySize(HEADER_BTN_SIZE, HEADER_BTN_SIZE);
      helpCaption.setPosition(48, 249).setVisible(true);
    } else {
      // Màn hình chờ / Tìm trận: 2 nút Quay lại & ? đối xứng 2 góc trên đúng kích thước 60x60
      titleText.setPosition(105, 48).setOrigin(0, 0.5);
      backBtn.setPosition(48, 48);
      applyBackSize(false);
      helpBtn.setPosition(width - 48, 48).setDisplaySize(HEADER_BTN_SIZE, HEADER_BTN_SIZE);
      helpCaption.setPosition(width - 48, 86).setVisible(true);
    }
  }

  function buildMiniDieTex() {
    const key = "forest_help_mini_die_v1";
    if (scene.textures.exists(key)) return key;
    const S = 32;
    const tex = scene.textures.createCanvas(key, S * 2, S * 2);
    const ctx = tex.getContext();
    ctx.scale(2, 2);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1.5;
    const g = ctx.createLinearGradient(0, 2, 0, S - 2);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.65, "#f3e8d2");
    g.addColorStop(1, "#d8c29a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(3, 3, S - 6, S - 6, 7);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#b89558";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(3, 3, S - 6, S - 6, 7);
    ctx.stroke();
    // 5 chấm xúc xắc đỏ-nâu sắc nét
    ctx.fillStyle = "#c92a2a";
    [[10, 10], [22, 10], [16, 16], [10, 22], [22, 22]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
    tex.refresh();
    return key;
  }

  function buildHelpDemoCardTex(w, h, tone = "cyan") {
    const rw = Math.round(w), rh = Math.round(h);
    const key = `forest_help_demo_v1_${tone}_${rw}x${rh}`;
    if (scene.textures.exists(key)) return key;
    const tex = scene.textures.createCanvas(key, rw * 2, rh * 2);
    const ctx = tex.getContext();
    ctx.scale(2, 2);
    const r = 12;
    const pal = {
      cyan:   { top: "#0c3556", bot: "#072038", glow: "rgba(56, 218, 255, 0.28)", rim: "#5ed8f5" },
      amber:  { top: "#4a2c0c", bot: "#281506", glow: "rgba(255, 206, 86, 0.28)", rim: "#f5c458" },
      crimson:{ top: "#4c172b", bot: "#260b18", glow: "rgba(255, 118, 148, 0.28)", rim: "#f582a2" },
    }[tone] || {};

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(1, 1, rw - 2, rh - 2, r);
    ctx.clip();
    const bg = ctx.createLinearGradient(0, 0, 0, rh);
    bg.addColorStop(0, pal.top);
    bg.addColorStop(1, pal.bot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, rw, rh);

    const rg = ctx.createRadialGradient(rw / 2, rh * 0.56, 6, rw / 2, rh * 0.56, rw * 0.55);
    rg.addColorStop(0, pal.glow);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, rw, rh);

    const shine = ctx.createLinearGradient(0, 1, 0, 28);
    shine.addColorStop(0, "rgba(255,255,255,0.16)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = shine;
    ctx.fillRect(1, 1, rw - 2, 27);
    ctx.restore();

    ctx.strokeStyle = pal.rim;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(1, 1, rw - 2, rh - 2, r);
    ctx.stroke();
    tex.refresh();
    return key;
  }

  function showHelp() {
    if (help.length || rolling) return;
    diceSystem?.hide();
    const w = Math.min(760, width - 56), h = 472, d = depth + 20;
    const left = center - w / 2, top = (height - h) / 2;
    const push = object => { help.push(object); return object; };
    const closeHelp = () => {
      clearHelpTimers();
      tidy(help);
      render();
    };
    push(scene.add.rectangle(center, height / 2, width, height, 0x051818, 0.72).setDepth(d).setInteractive());
    drawCreamModalPanel(scene, { left, top, width: w, height: h, depth: d, push, onClose: closeHelp });

    const padX = 24;
    const innerW = w - padX * 2;
    const addHelpText = (x, y, value, size, color, { style = "bold", originX = 0, originY = 0, wrap = 0, lineSpacing = 2, stroke = null, layer = d + 5 } = {}) =>
      push(scene.add.text(x, y, value, {
        fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: style,
        wordWrap: wrap ? { width: wrap } : undefined, lineSpacing,
        stroke: stroke || undefined, strokeThickness: stroke ? 2.5 : 0, resolution: 2,
      }).setOrigin(originX, originY).setDepth(layer));

    addHelpText(left + padX, top + 18, "LUẬT CHƠI · RỪNG TINH CẦU", 23, "#173a62");

    // ── PHẦN 1: 3 HOẠT ẢNH MINH HỌA TRỰC QUAN CÁCH CHƠI ────────────
    const demoTop = top + 54;
    const demoH = 148;
    const demoGap = 12;
    const demoW = Math.floor((innerW - demoGap * 2) / 3);
    const reduced = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

    const demos = [
      { idx: 0, title: "1. XÂY ẨN", cap: "Đổ xúc xắc, giấu Tinh Cầu", tone: "cyan", titleColor: "#8ef6ff" },
      { idx: 1, title: "2. CHỐT ẨN (60s)", cap: "Dời kín vị trí trước khi đấu", tone: "amber", titleColor: "#ffe28a" },
      { idx: 2, title: "3. ĐOÁN PHÁ (8 BÚA)", cap: "Đập trúng phá Tinh Cầu địch", tone: "crimson", titleColor: "#ffb3c6" },
    ];

    demos.forEach(({ idx, title, cap, tone, titleColor }) => {
      const dx = left + padX + idx * (demoW + demoGap);
      const dcx = dx + demoW / 2;
      push(scene.add.image(dcx, demoTop + demoH / 2, buildHelpDemoCardTex(demoW, demoH, tone))
        .setDisplaySize(demoW, demoH).setDepth(d + 3));
      addHelpText(dcx, demoTop + 16, title, 13.5, titleColor, { originX: 0.5, originY: 0.5, stroke: "#081c2e" });
      addHelpText(dcx, demoTop + demoH - 15, cap, 12, "#e8f6ff", { style: "600", originX: 0.5, originY: 0.5 });

      // 3 ô đá mini nối mạch sáng bên trong mỗi sân khấu demo
      const stageY = demoTop + 82;
      const stepX = 52;
      const tileG = push(scene.add.graphics().setDepth(d + 3.4));
      tileG.lineStyle(4, tone === "cyan" ? 0x38e8ff : tone === "amber" ? 0xffd166 : 0xff7a9e, 0.35);
      tileG.lineBetween(dcx - stepX, stageY + 2, dcx + stepX, stageY + 2);
      const stoneEdge = push(scene.add.graphics().setDepth(d + 3.8));
      const xs = [dcx - stepX, dcx, dcx + stepX];
      xs.forEach((sx, si) => {
        drawForestStone(scene, stoneEdge, img => push(img.setDisplaySize(38, 38)), sx, stageY, idx * 3 + si + 1, {
          kind: idx === 0 && si === 0 ? "start" : "normal",
        }, d + 3.6);
      });

      if (idx === 0) {
        // Hoạt ảnh 1: Xúc xắc nảy xoay -> Tinh Cầu xanh xuất hiện kèm vòng sóng phép thuật
        const die = push(scene.add.image(xs[0], stageY - 12, buildMiniDieTex()).setDisplaySize(24, 24).setDepth(d + 5));
        const orb = addForestOrb(scene, push, xs[2], stageY - 5, 0, d + 4.8, { float: false, glow: false, size: 36 });
        const orbScale = orb.scaleX;
        const ring = push(scene.add.ellipse(xs[2], stageY + 3, 24, 11, 0x67e8f9, 0.25)
          .setStrokeStyle(2, 0xa5f3fc, 0.95).setBlendMode(Phaser.BlendModes.ADD).setDepth(d + 4.5).setAlpha(0));

        const runBuildDemo = () => {
          if (!die.scene) return;
          orb.setAlpha(0).setScale(orbScale * 0.45).setY(stageY - 2);
          ring.setAlpha(0).setScale(0.6);
          die.setPosition(xs[0], stageY - 12).setAngle(0).setAlpha(1);
          scene.tweens.chain({
            targets: die,
            tweens: [
              { x: xs[1], y: stageY - 32, angle: 220, duration: 360, ease: "Sine.easeOut" },
              { x: xs[2], y: stageY - 12, angle: 360, duration: 320, ease: "Bounce.easeOut", onComplete: () => {
                if (!orb.scene) return;
                scene.tweens.add({ targets: die, alpha: 0, duration: 180 });
                scene.tweens.add({ targets: orb, alpha: 1, scale: orbScale, y: stageY - 6, duration: 280, ease: "Back.easeOut" });
                ring.setAlpha(0.95).setScale(0.6);
                scene.tweens.add({ targets: ring, scaleX: 2.1, scaleY: 2.1, alpha: 0, duration: 480, ease: "Cubic.easeOut" });
              } },
            ],
          });
        };
        if (!reduced) {
          runBuildDemo();
          helpTimers.push(scene.time.addEvent({ delay: 2500, loop: true, callback: runBuildDemo }));
        }
      } else if (idx === 1) {
        // Hoạt ảnh 2: Tinh Cầu dời mượt giữa các ô kèm vòng sáng vàng bí mật
        const orb = addForestOrb(scene, push, xs[0], stageY - 6, 0, d + 4.8, { float: false, glow: true, size: 36 });
        const selRing = push(scene.add.ellipse(xs[0], stageY + 3, 34, 16, 0xffd166, 0.14)
          .setStrokeStyle(2, 0xffe48a, 0.92).setBlendMode(Phaser.BlendModes.ADD).setDepth(d + 4.4));
        if (!reduced) {
          let stepIdx = 0;
          const order = [2, 1, 0];
          const hop = () => {
            if (!orb.scene) return;
            const tx = xs[order[stepIdx % order.length]];
            stepIdx++;
            scene.tweens.add({
              targets: orb, x: tx, y: { from: stageY - 22, to: stageY - 6 },
              duration: 520, ease: "Cubic.easeInOut",
            });
            scene.tweens.add({
              targets: selRing, x: tx, duration: 520, ease: "Cubic.easeInOut",
            });
          };
          helpTimers.push(scene.time.addEvent({ delay: 1450, loop: true, callback: hop }));
        }
      } else {
        // Hoạt ảnh 3: Búa Hoàng Kim vung lên giáng mạnh phá Tinh Cầu Đỏ địch + chữ TRÚNG!
        const redOrb = addForestOrb(scene, push, xs[1], stageY - 6, 1, d + 4.6, { float: false, glow: false, size: 36 });
        const redScale = redOrb.scaleX;
        const hammer = addForestHammer(scene, push, xs[1] + 22, stageY + 8, d + 5.2, 48).setAngle(64).setAlpha(0);
        const burst = push(scene.add.ellipse(xs[1], stageY + 2, 26, 14, 0xffd152, 0.35)
          .setStrokeStyle(2.5, 0xffe985, 0.95).setBlendMode(Phaser.BlendModes.ADD).setDepth(d + 5).setAlpha(0));
        const hitPop = addHelpText(xs[1], stageY - 24, "TRÚNG!", 12.5, "#9effb8", {
          originX: 0.5, originY: 0.5, stroke: "#083a22", layer: d + 5.6,
        }).setAlpha(0);

        const runStrikeDemo = () => {
          if (!hammer.scene) return;
          redOrb.setAlpha(1).setScale(redScale);
          burst.setAlpha(0).setScale(0.6);
          hitPop.setAlpha(0).setY(stageY - 16);
          hammer.setPosition(xs[1] + 22, stageY + 8).setAngle(64).setAlpha(0);
          scene.tweens.chain({
            targets: hammer,
            tweens: [
              { x: xs[1] + 16, y: stageY - 2, alpha: 1, angle: 78, duration: 220, ease: "Sine.easeOut" },
              { x: xs[1] + 18, y: stageY + 12, angle: -44, duration: 155, ease: "Cubic.easeIn", onComplete: () => {
                if (!burst.scene) return;
                scene.tweens.add({ targets: redOrb, alpha: 0, scale: redScale * 1.35, duration: 220, ease: "Quad.easeOut" });
                burst.setAlpha(0.95).setScale(0.6);
                scene.tweens.add({ targets: burst, scaleX: 2.3, scaleY: 2.3, alpha: 0, duration: 420, ease: "Cubic.easeOut" });
                hitPop.setAlpha(1).setY(stageY - 14);
                scene.tweens.add({ targets: hitPop, y: stageY - 36, alpha: 0, duration: 750, ease: "Cubic.easeOut" });
              } },
              { alpha: 0, duration: 300, delay: 220, ease: "Sine.easeIn" },
            ],
          });
        };
        if (!reduced) {
          runStrikeDemo();
          helpTimers.push(scene.time.addEvent({ delay: 2450, loop: true, callback: runStrikeDemo }));
        }
      }
    });

    // ── PHẦN 2: LUẬT CHƠI VIẾT LIỀN TRONG ĐÚNG 1 KHỐI DUY NHẤT ────────
    const ruleTop = demoTop + demoH + 14;
    const ruleH = (top + h - 22) - ruleTop;
    const g = push(scene.add.graphics().setDepth(d + 3));
    // Khay giấy kem ấm lõm 3D liền mạch chứa toàn bộ luật chơi
    g.fillStyle(0xffffff, 0.72).fillRoundedRect(left + padX, ruleTop + 2, innerW, ruleH, 13);
    g.fillStyle(0xfff7e2, 1).fillRoundedRect(left + padX, ruleTop, innerW, ruleH, 13);
    g.fillStyle(0x9e7434, 0.08).fillRoundedRect(left + padX + 1, ruleTop + 1, innerW - 2, 10, { tl: 12, tr: 12, bl: 0, br: 0 });
    g.lineStyle(1.4, 0xd8b878, 0.95).strokeRoundedRect(left + padX, ruleTop, innerW, ruleH, 13);

    const unifiedRules = [
      `• Xây Ẩn: Đổ xúc xắc để di chuyển và đặt Tinh Cầu (hết ${FOREST_ROLL_SECONDS}s máy chủ tự đổ). Trả lời đúng câu hỏi đẩy đối thủ +1 ô, đúng liên tiếp đẩy +2 ô (đối thủ không tự đặt Tinh Cầu khi bị đẩy).`,
      `• Chốt Tinh Cầu: Khi cả hai cùng về đích, mỗi bên có ${FOREST_LAYOUT_SECONDS} giây để sắp xếp hoặc dời kín ${FOREST_HOUSES} Tinh Cầu trên bàn cờ; vị trí hai bên hoàn toàn bảo mật.`,
      `• Đoán Phá: Luân phiên đập búa (${FOREST_HAMMERS} lượt/người, ${FOREST_STRIKE_SECONDS} giây/lượt; mỗi ô chỉ thử 1 lần). Trùng ô ưu tiên phá Tinh Cầu địch; ô chỉ có Tinh Cầu của bạn sẽ tự phá nhà mình.`,
      `• Phân thắng bại: Mất hết Tinh Cầu là thua ngay. Hết lượt búa, bên còn nhiều Tinh Cầu hơn thắng và nhận toàn bộ tổng cược; nếu hòa, cả hai được hoàn lại tiền cược.`,
    ].join("\n\n");

    addHelpText(left + padX + 18, ruleTop + 15, unifiedRules, 13.8, "#4f3108", {
      style: "600",
      wrap: innerW - 36,
      lineSpacing: 3,
      layer: d + 5,
    });
  }

  function avatar(player, x, y) {
    const id = normalizeAvatarId(player.avatar);
    const key = `avatar_96_${id}`;
    if (scene.textures.exists(key)) {
      renderAvatarBadge(scene, { x, y, avatarId: id, size: 63, depth: depth + 6.5, shape: "circle", glow: false, push: add });
    } else {
      label(x, y, player.name.charAt(0).toUpperCase(), 24, "#f8efcc", add, depth + 6.5);
      if (avatarRequests.has(key)) return;
      avatarRequests.add(key);
      const image = new Image();
      image.onload = () => {
        if (closed) return;
        if (!scene.textures.exists(key)) scene.textures.addImage(key, image);
        render();
      };
      image.src = avatarImagePath(id);
    }
  }

  function lobby() {
    ({ radarTween, timerText } = drawForestDuelLobby(scene, {
      depth, add, avatar, player, view, stake, notice, pending, connectionLost,
      selectStake: amount => { stake = amount; notice = ""; render(); },
      queue: () => request("/queue", { stake }),
      cancel: () => request("/cancel", {}),
      close,
    }));
  }

  function hideRunnerTarget() {
    targetBounce?.stop();
    targetBounce = null;
    runner?.target.setVisible(false);
  }

  function syncRunner(match) {
    if (!match) {
      runner?.sprite.setVisible(false);
      runner?.shadow.setVisible(false);
      hideRunnerTarget();
      return;
    }
    const position = match.players[match.seat].position;
    if (!runner) {
      const { x, y } = forestCellCoordinates(center, position);
      runner = createForestRunner(scene, x, y, depth + 7);
      if (!runner) return;
      keep(runner.sprite);
      keep(runner.shadow);
      keep(runner.target);
    }
    const { sprite, shadow, target, idle, run } = runner;
    sprite.setVisible(true);
    shadow.setVisible(true);
    if (runnerMatchId !== match.id) {
      hideRunnerTarget();
      runnerMatchId = match.id;
      runnerCell = position;
      const { x, y } = forestCellCoordinates(center, position);
      sprite.setPosition(x, y + 22);
      shadow.setPosition(x, y + 20);
      return;
    }
    if (rolling || walking || runnerCell >= position) return;
    const destination = forestCellCoordinates(center, position);
    target.setPosition(destination.x, destination.y - 1).setVisible(true);
    targetBounce = scene.tweens.add({
      targets: target, y: destination.y - 15, duration: 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
    });
    sprite.play(run, true);
    const steps = [];
    for (let cell = runnerCell + 1; cell <= position; cell++) {
      const from = forestCellCoordinates(center, cell - 1);
      const { x, y } = forestCellCoordinates(center, cell);
      steps.push({
        x, y: y + 22, duration: FOREST_STEP_MS, ease: "Sine.easeInOut",
        onStart: () => { if (x !== from.x) sprite.setFlipX(x < from.x); },
        onUpdate: () => shadow.setPosition(sprite.x, sprite.y - 2),
      });
    }
    walking = scene.tweens.chain({
      targets: sprite, tweens: steps,
      onComplete: () => {
        walking = null;
        runnerCell = position;
        hideRunnerTarget();
        if (closed) return;
        sprite.play(idle, true);
        render();
      },
    });
  }

  function syncQuiz(match) {
    if (quizAnswerPending || quizRevealing) return;
    const quiz = match?.quiz;
    const seconds = quiz ? Math.ceil((quiz.deadline - Date.now() - serverOffset) / 1000) : 0;
    const key = quiz && !rolling && !walking && !pending && !help.length && seconds > 0
      ? `${match.id}:${quiz.key}` : null;
    if (key === quizKey) return;
    quizKey = key;
    BoardQuizAndBuildModalsMethods._closeQuizPanel.call(scene);
    if (!key) return;
    BoardQuizAndBuildModalsMethods._showQuizPanel.call(scene, quiz, {
      depth: depth + 30, seconds,
      title: "TRẢ LỜI ĐÚNG ĐỂ ĐẨY ĐỐI THỦ",
      onAnswer: answer => {
        quizAnswerPending = { key: quiz.key, answer };
        if (!move("answer", { quizKey: quiz.key, answer })) {
          quizAnswerPending = null;
          quizKey = null;
          BoardQuizAndBuildModalsMethods._closeQuizPanel.call(scene);
          render();
        }
      },
      onExpire: () => { quizKey = null; quizAnswerPending = null; quizRevealing = false; request(); },
    });
  }

  function board(match) {
    const { seat, players } = match;
    const mine = players[seat];
    const beforeImpact = impactView && !impactView.landed;
    const active = match.phase !== "finished" || beforeImpact;
    const ownTurn = match.turn === seat;
    const building = match.phase === "build" && mine.position < FOREST_GOAL;
    const hidden = match.phase === "build" || match.phase === "layout";
    const placing = building || match.phase === "layout";
    const attacking = match.phase === "strike" && ownTurn && !impactView;
    const phase = { build: "XÂY ẨN", layout: "CHỐT TINH CẦU", strike: "ĐOÁN PHÁ",
      finished: beforeImpact ? "ĐOÁN PHÁ" : "KẾT QUẢ" }[match.phase];
    const g = add(scene.add.graphics().setDepth(depth + 4.4));
    const tileEdges = add(scene.add.graphics().setDepth(depth + 4.5));

    // 1) Đường nối mạch năng lượng (Leyline) + Ấn Ma Pháp Trung Tâm của Rừng Tinh Cầu
    drawForestLeylinePath(scene, add, center, depth + 3.2, {
      reachedCell: Math.min(FOREST_GOAL, mine.position || 0),
      phase: match.phase,
    });
    const core = drawForestSanctuaryCore(scene, add, center, depth + 3.5, { phase: match.phase });

    // Hiển thị biểu ngữ Pha đấu dải kính gradient mờ 2 đầu ở tâm trên (không bao giờ đè nút Xúc Xắc ở giữa)
    if (active) {
      const coreTone = match.phase === "strike" ? "strike" : match.phase === "layout" ? "amber" : "teal";
      const hasSub = match.phase === "layout" || match.phase === "strike";
      const topRibH = hasSub ? 48 : 34;
      const topRibY = hasSub ? 86 : 82;
      const topRib = buildHudRibbonTex(scene, 260, topRibH, coreTone);
      add(scene.add.image(center, topRibY, topRib)
        .setDisplaySize(260, topRibH)
        .setDepth(depth + 4.2));
      label(center, hasSub ? topRibY - 10 : topRibY, phase, 18, "#fff7d6", add, depth + 5);
      if (match.phase === "layout") {
        timerText = label(center, topRibY + 12, "", 14.5, "#ffe082", add, depth + 5);
      } else if (match.phase === "strike") {
        label(center, topRibY + 12, ownTurn ? "Lượt của bạn" : "Lượt đối thủ", 13.5,
          ownTurn ? "#86f7d2" : "#f5c2ff", add, depth + 5);
      }
    }

    // 2) 2 Panel HUD người chơi kính 3D hoàng gia đặt sát 2 góc trên (kèm icon Tinh Cầu thật)
    [seat, 1 - seat].forEach((index, side) => {
      const p = players[index] || null;
      const left = side === 0;
      const bodyW = 228, bodyH = 70;
      const cardTop = 14;
      const x = left ? 52 : width - 52 - bodyW;
      const avatarX = left ? x : x + bodyW;
      const avatarY = cardTop + 36;
      const textX = left ? x + 128 : x + 98;
      const { light, dark, rim } = left
        ? { light: 0x5cc8ff, dark: 0x0a498f, rim: 0xc2f2ff }
        : { light: 0xdc78ff, dark: 0x621491, rim: 0xf4ccff };

      const showClock = (match.phase === "build" && side === 0 && building)
        || (match.phase === "strike" && index === match.turn);
      const isActiveCard = (match.phase === "build" && side === 0 && building)
        || (match.phase === "strike" && index === match.turn && active);

      if (isActiveCard) {
        const turnHalo = add(scene.add.graphics().setDepth(depth + 3.8));
        turnHalo.lineStyle(4, left ? 0x4ef5c2 : 0xe879f9, 0.85);
        turnHalo.strokeRoundedRect(x - 4, cardTop - 3, bodyW + 8, bodyH + 6, 14);
        scene.tweens.add({
          targets: turnHalo, alpha: { from: 0.95, to: 0.25 },
          duration: 720, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
        });
      }

      // Thẻ kính 3D HiDPI 2x
      const hudKey = buildDuelPlayerHudTex(scene, bodyW, bodyH, left);
      add(scene.add.image(x + bodyW / 2, cardTop + bodyH / 2, hudKey)
        .setDisplaySize(bodyW, bodyH).setDepth(depth + 4.1));

      // Khung Avatar tròn viền kim loại 3D
      g.fillStyle(0x000000, 0.44).fillCircle(avatarX, avatarY + 3, 39);
      g.fillStyle(dark, 1).fillCircle(avatarX, avatarY, 37);
      g.lineStyle(3.6, light, 1).strokeCircle(avatarX, avatarY, 35.5);
      g.lineStyle(1.4, rim, 0.92).strokeCircle(avatarX, avatarY, 32);
      if (p) {
        avatar(p, avatarX, avatarY);
      } else {
        label(avatarX, avatarY, "?", 28, "#f5d0fe", add, depth + 6.5);
      }

      const rawName = String(p?.name || (left ? "Bạn" : "Đối thủ"));
      const name = rawName.length > 16 ? `${rawName.slice(0, 15)}…` : rawName;
      label(textX, cardTop + 13, name, 16, "#ffffff", add, depth + 5.5);

      const count = Number(p?.houseCount || 0) + (beforeImpact && impactView.brokenSeat === index ? 1 : 0);
      const orbRowY = showClock ? cardTop + 39 : cardTop + 47;
      if (side === 1 && (hidden || !p)) {
        label(textX, orbRowY, "Đang giấu Tinh Cầu…", 13.5, "#fde68a", add, depth + 5.5);
      } else {
        const orbKey = index === 0 ? "orb_blue2" : "orb_red2";
        const orbSpacing = 30;
        const startOrbX = textX - ((FOREST_HOUSES - 1) * orbSpacing) / 2;
        for (let oi = 0; oi < FOREST_HOUSES; oi++) {
          const intact = oi < count;
          const ox = startOrbX + oi * orbSpacing;
          // Ổ đặt Tinh Cầu mờ giúp người chơi luôn thấy rõ 0/3 -> 3/3 Tinh Cầu
          g.fillStyle(0x04162b, 0.52).fillCircle(ox, orbRowY, 10.5);
          g.lineStyle(1.2, intact ? light : 0x6488a8, intact ? 0.85 : 0.45).strokeCircle(ox, orbRowY, 10.5);
          if (scene.textures.exists(orbKey)) {
            const mini = add(scene.add.image(ox, orbRowY, orbKey).setDepth(depth + 5.5));
            const mScale = 24 / Math.max(1, mini.width, mini.height);
            mini.setScale(mScale);
            if (!intact) mini.setTint(0x6b8aa8).setAlpha(0.32);
          } else {
            g.fillStyle(intact ? (left ? 0x67e8f9 : 0xf472b6) : 0x334155, intact ? 0.95 : 0.4)
              .fillCircle(ox, orbRowY, 6);
          }
        }
      }
      if (showClock) timerText = label(textX, cardTop + 59, "", 13.5, "#ffe082", add, depth + 5.5);
    });

    // 3) Các ô đá chạm khắc 3D trên bàn cờ (XUẤT PHÁT -> 01..18 -> VỀ ĐÍCH)
    const coordinate = cell => forestCellCoordinates(center, cell);
    const start = coordinate(0), goal = coordinate(FOREST_GOAL);
    drawForestStone(scene, tileEdges, add, start.x, start.y, 0, { kind: "start" }, depth + 4.2);
    label(start.x, start.y - 21, "XUẤT PHÁT", 11.5, "#ecfff2", add, depth + 5);
    drawForestStone(scene, tileEdges, add, goal.x, goal.y, FOREST_GOAL, { kind: "goal" }, depth + 4.2);
    label(goal.x, goal.y - 21, "VỀ ĐÍCH", 12, "#fff9d6", add, depth + 5);

    const origin = FOREST_CELL_SIZE / 2;
    const buildingOnArrival = match.lastRoll?.built && (rolling || (walking && runnerCell === match.lastRoll.from));
    for (let cell = 1; cell <= FOREST_CELLS; cell++) {
      const { x, y } = coordinate(cell);
      const ownHouse = match.houses.includes(cell);
      const tried = match.tried.includes(cell) && !(beforeImpact && impactView.cell === cell);
      const eligible = (placing && cell <= mine.position) || (attacking && !tried);
      const chosen = selected === cell, moving = moveFrom === cell;
      const stoneImg = drawForestStone(scene, tileEdges, add, x, y, cell, {
        tried, chosen: chosen || moving, eligible: placing && eligible,
      }, depth + 4.2);
      label(x - origin + 13, y - origin + 12, String(cell).padStart(2, "0"), 11.5,
        tried ? "#9fb2bf" : "#fff2c6", add, depth + 5);

      if (ownHouse && !(buildingOnArrival && cell === Math.min(match.lastRoll.to, FOREST_CELLS))) {
        addForestOrb(scene, add, x, y, seat, depth + 5.2, { float: true, glow: true });
      }
      if ((chosen || moving) && ensureForestVfxAnims(scene)) {
        const selAura = add(scene.add.sprite(x, y, FOREST_VFX_ATLAS, "water_ball_01")
          .setDisplaySize(96, 96)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setTint(attacking ? 0xffb703 : moving ? 0x38bdf8 : 0x4ade80)
          .setAlpha(0.78)
          .setDepth(depth + 4.7));
        selAura.play("forest_vfx_orb_aura");
      }
      if (chosen && attacking) addForestHammer(scene, add, x + 14, y + 18, depth + 6).setAngle(-29);
      if (tried) {
        const xMark = add(scene.add.graphics().setDepth(depth + 5));
        xMark.lineStyle(2.2, 0xcbd5e1, 0.55);
        xMark.lineBetween(x + origin - 17, y + origin - 18, x + origin - 9, y + origin - 10);
        xMark.lineBetween(x + origin - 9, y + origin - 18, x + origin - 17, y + origin - 10);
      }
      if (eligible) {
        const hoverRing = add(scene.add.graphics().setDepth(depth + 4.6).setVisible(false));
        const edge = FOREST_CELL_SIZE - 5;
        hoverRing.lineStyle(2.5, attacking ? 0xffcf56 : 0x74ffe0, 0.92)
          .strokeRoundedRect(x - edge / 2, y - edge / 2 - 4, edge, edge - 4, 9);

        const zone = add(scene.add.zone(x, y, FOREST_CELL_SIZE, FOREST_CELL_SIZE)
          .setDepth(depth + 7).setInteractive({ cursor: "pointer" }));
        zone.on("pointerover", () => {
          if (pending || rolling || walking || match.quiz || connectionLost) return;
          stoneImg.setY(y - 1);
          if (!tried) stoneImg.setTint(0xffffff);
          hoverRing.setVisible(true);
        });
        zone.on("pointerout", () => {
          stoneImg.setY(y + 2);
          stoneImg.clearTint();
          hoverRing.setVisible(false);
        });
        zone.on("pointerup", () => {
          if (pending || rolling || walking || match.quiz || connectionLost) return;
          notice = "";
          if (placing && ownHouse) {
            moveFrom = moveFrom === cell ? null : cell;
            selected = null;
            render();
            return;
          }
          // Nhấn lần 2 vào đúng ô đang chọn → thực hiện ngay cho mượt, khỏi bấm thêm nút!
          if (selected === cell) {
            if (attacking) {
              move("strike", { cell });
              return;
            }
            if (placing && (moveFrom || mine.houseCount < FOREST_HOUSES)) {
              move("place", { cell, from: moveFrom });
              return;
            }
          }
          selected = cell;
          render();
        });
      }
    }

    // 4) Bảng Vinh Danh Kết Quả Trận Đấu sang trọng khi trận kết thúc
    if (!active) {
      const winner = match.result.winner;
      const state = winner === null ? "draw" : winner === seat ? "win" : "lose";
      const resW = 460, resH = 148;
      const resY = core.y;
      add(scene.add.image(core.x, resY, buildResultBannerTex(scene, resW, resH, state))
        .setDisplaySize(resW, resH).setDepth(depth + 7.5));

      const headline = winner === null ? "HÒA TRẬN" : winner === seat ? "CHIẾN THẮNG!" : "THUA TRẬN";
      const subReward = winner === null ? `Hoàn cược ${money(match.stake)} Ecoin`
        : winner === seat ? `+${money(match.stake * 2)} Ecoin` : `-${money(match.stake)} Ecoin`;
      const headColor = winner === null ? "#bae6fd" : winner === seat ? "#9effb8" : "#ffa8b5";

      label(core.x, resY - 40, headline, 28, headColor, add, depth + 8.2);
      label(core.x, resY - 8, subReward, 20, "#ffe48a", add, depth + 8.2);
      if (match.event?.type === "strike") {
        label(core.x, resY + 20,
          `${match.event.by === seat ? "Bạn" : "Đối thủ"} · ${outcomes[match.event.outcome]}`, 14.5, "#e2f5ff", add, depth + 8.2);
      }
      label(core.x, resY + 46, `Ví của bạn: ${money(view.ecoin)} Ecoin`, 15, "#fff4d2", add, depth + 8.2);

      if (winner === seat && scene.textures.exists("coin")) {
        for (let ci = 0; ci < 12; ci++) {
          const cx = core.x + Phaser.Math.Between(-200, 200);
          const cy = resY + Phaser.Math.Between(-24, 30);
          const coinFx = add(scene.add.image(cx, cy, "coin").setDisplaySize(22, 22).setDepth(depth + 8.5).setAlpha(0));
          scene.tweens.add({
            targets: coinFx,
            alpha: { from: 0.95, to: 0 },
            y: cy - Phaser.Math.Between(55, 115),
            angle: Phaser.Math.Between(-180, 180),
            duration: 950 + ci * 70,
            delay: ci * 55,
            ease: "Cubic.easeOut",
          });
        }
      }
      button(center - 108, 560, 178, "Tìm trận mới", "green", () => {
        dismissed = match.id;
        sessionStorage.setItem(dismissedKey, dismissed);
        selected = moveFrom = null;
        render();
      });
      button(center + 108, 560, 178, "Quay lại", "gray", close);
      return;
    }

    // 5) Dải chỉ dẫn & kết quả lượt (nền ribbon kính mờ dần 2 đầu) ở đáy bàn cờ
    let headlineMsg = "";
    let headlineColor = "#ffe38f";
    let instruction = "";
    const ribbonTone = match.phase === "strike" ? "strike" : match.phase === "layout" ? "amber" : "teal";

    if (impactView) {
      if (impactView.landed) headlineMsg = outcomes[match.event.outcome];
      instruction = impactView.landed ? "" : "Búa đang giáng xuống…";
    } else if (match.phase === "strike") {
      if (match.event?.type === "strike") {
        const subject = match.event.by === seat ? "Bạn" : "Đối thủ";
        headlineMsg = `${subject} · ${outcomes[match.event.outcome]}`;
      }
      instruction = ownTurn ? "Chọn một ô chưa thử rồi xác nhận đập (hoặc nhấn 2 lần)." : "Đối thủ đang ngắm búa…";
      button(center, 578, 214, "Xác nhận đập", "orange", () => move("strike", { cell: selected }), !ownTurn || !selected);
    } else {
      if (match.quizResult && !match.quiz && !rolling && !walking) {
        const { correct, boost, expired } = match.quizResult;
        headlineMsg = correct ? `Trả lời đúng · Đẩy đối thủ +${boost} ô`
          : expired ? "Hết giờ trả lời" : "Trả lời chưa đúng";
        headlineColor = correct ? "#9effb8" : "#ffd589";
      } else if (match.lastRoll && !rolling && !walking) {
        const { die, built } = match.lastRoll;
        headlineMsg = `Tung được ${die}${built ? " · Đã đặt Tinh Cầu!" : ""}`;
      }
      const layout = match.phase === "layout";
      if (rolling) instruction = "Đang đổ xúc xắc…";
      else if (walking) instruction = "Nhân vật đang di chuyển…";
      else if (match.quiz) instruction = "Trả lời câu hỏi để tạo lợi thế.";
      else if (moveFrom) instruction = `Chọn ô mới để dời Tinh Cầu từ ô ${moveFrom}.`;
      else if (layout) instruction = "Đã cùng về đích. Bố trí lại Tinh Cầu trước khi hết giờ.";
      else if (building) instruction = "Đổ xúc xắc đi tiếp · Chọn ô xanh để đặt hoặc bấm Tinh Cầu để dời.";
      else instruction = "Bạn đã về đích. Chờ đối thủ về đích để bắt đầu đếm 60 giây.";
      button(center, 578, 214, moveFrom ? "Dời Tinh Cầu" : "Đặt Tinh Cầu", moveFrom ? "orange" : "blue",
        () => move("place", { cell: selected, from: moveFrom }),
        !placing || Boolean(match.quiz) || !selected || (!moveFrom && mine.houseCount >= FOREST_HOUSES));
    }

    const subMsg = notice || instruction;
    const ribH = headlineMsg && subMsg ? 56 : 36;
    const ribY = 514;
    add(scene.add.image(center, ribY, buildHudRibbonTex(scene, 680, ribH, ribbonTone))
      .setDisplaySize(680, ribH).setDepth(depth + 4.2));
    if (headlineMsg && subMsg) {
      label(center, ribY - 11, headlineMsg, 17.5, headlineColor, add, depth + 5.2);
      label(center, ribY + 12, subMsg, 14.5, notice ? "#ffc894" : "#e8f8f0", add, depth + 5.2);
    } else if (headlineMsg || subMsg) {
      label(center, ribY, headlineMsg || subMsg, 16, notice ? "#ffc894" : headlineColor, add, depth + 5.2);
    }
  }

  function activeView() {
    const match = view?.match;
    return match && !(match.phase === "finished" && match.id === dismissed) ? match : null;
  }

  function updateTimer() {
    const target = activeView() || view;
    const deadline = target?.deadline;
    const seconds = deadline == null ? null : Math.max(0, Math.ceil((deadline - Date.now() - serverOffset) / 1000));
    const clock = seconds === null ? "" : `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    timerText?.setText(connectionLost ? "Đang kết nối lại…" : clock);
  }

  function getDiceSystem() {
    if (!diceSystem) {
      diceSystem = new PowerDiceSystem(scene, {
        singleDie: true, inputDepth: depth + 9, onRoll: () => {
          if (!move("roll")) render();
        },
      });
      diceSystem.create(1);
    }
    return diceSystem;
  }

  function render() {
    radarTween?.stop();
    radarTween = null;
    tidy(body);
    timerText = null;
    const match = activeView();
    forest.setVisible(Boolean(match));
    forestShade.setVisible(Boolean(match));
    lobbyBackground.setVisible(!match);
    positionHeaderControls(Boolean(match));
    syncRunner(match);
    if (match) board(match);
    else lobby();
    const canRoll = match?.phase === "build" && match.players[match.seat].position < FOREST_GOAL
      && !match.quiz && !quizAnswerPending && !quizRevealing && !pending && !rolling && !walking && !connectionLost && !help.length;
    if (canRoll) {
      const dice = getDiceSystem();
      if (!dice.active) dice.showForMyTurn();
    } else if (!rolling && diceSystem) diceSystem.hide();
    syncQuiz(match);
    updateTimer();
  }

  function move(action, data = {}) {
    const match = activeView();
    if (!match || pending || rolling || walking || impactView || connectionLost) return false;
    if (action === "roll" && Date.now() + serverOffset < match.nextRollAt) return false;
    request("/move", { id: match.id, phase: match.phase, revision: match.revision, action, ...data });
    return true;
  }

  async function request(path = "", payload) {
    if (closed || pending || (busy && !payload)) return;
    const id = ++requestId;
    busy = true;
    pending = Boolean(payload);
    if (pending) { notice = ""; render(); }
    try {
      const response = await fetch(endpoint + path, {
        headers, cache: "no-store", signal: AbortSignal.timeout(5000),
        ...(payload ? { method: "POST", body: JSON.stringify(payload) } : {}),
      });
      const result = await response.json();
      if (closed || id !== requestId) return;
      if (response.status >= 500) throw new Error("Unavailable");
      const previous = view;
      const wasDisconnected = connectionLost;
      const oldNotice = notice;
      connectionLost = false;
      if (wasDisconnected) notice = "";
      if (result.serverTime != null) {
        serverOffset = result.serverTime - Date.now();
        view = result;
        // Nếu lần đầu mở mà server vẫn còn lưu 1 trận ĐÃ KẾT THÚC từ trước → ưu tiên mở Màn hình chờ / Tìm trận!
        if (!sawInitialView) {
          sawInitialView = true;
          if (view?.match?.phase === "finished") {
            dismissed = view.match.id;
            sessionStorage.setItem(dismissedKey, dismissed);
          }
        }
        if (player?.user) player.user.ecoin = result.ecoin;
        if (result.ecoin !== EcoinManager.get(scene)) EcoinManager.set(scene, result.ecoin);
      }
      if (response.ok && payload) {
        selected = moveFrom = null;
        if (path === "/cancel") notice = "";
      } else if (!response.ok) notice = result.message;
      else if (previous?.waiting && !view?.waiting && !activeView()) notice = "Đã hết thời gian tìm đối thủ.";
      const priorMatch = previous?.match;
      const match = view?.match;
      const sameMatch = match && priorMatch?.id === match.id;
      const phaseChanged = match?.phase !== priorMatch?.phase;
      if (!sameMatch && impactView) {
        impactView = null;
        tidy(hitFx);
      }
      if (!sameMatch || phaseChanged || match.turn !== priorMatch.turn) {
        selected = moveFrom = null;
      }
      pending = false;
      const newRoll = sameMatch && match.lastRoll && match.lastRoll.revision !== priorMatch.lastRoll?.revision;
      if (sameMatch && !newRoll && priorMatch.phase === "build") {
        const pushed = match.players[match.seat].position - priorMatch.players[match.seat].position;
        if (pushed > 0) notice = `Đối thủ trả lời đúng. Bạn tiến thêm ${pushed} ô.`;
      }
      // Hiệu ứng VFX nước phép thuật khi vừa đặt / dời tinh cầu
      if (sameMatch && Array.isArray(match.houses) && Array.isArray(priorMatch.houses)) {
        const addedCells = match.houses.filter(c => !priorMatch.houses.includes(c));
        addedCells.forEach(c => {
          const pt = forestCellCoordinates(center, c);
          playForestBuildFx(scene, pt.x, pt.y, depth + 6, o => { hitFx.push(o); return o; });
        });
      }
      // Chốt hiệu ứng dấu tích xanh / X đỏ ngay trên bảng câu hỏi trước khi đóng
      if (quizAnswerPending) {
        const answered = quizAnswerPending;
        const qr = sameMatch && match.quizResult && match.quizResult.key === answered.key ? match.quizResult : null;
        quizAnswerPending = null;
        if (qr && scene._quizPanelOpen) {
          quizRevealing = true;
          if (qr.correct) playBoardAnswerSound(scene);
          else playBoardErrSound(scene);
          BoardQuizAndBuildModalsMethods._revealQuizResult.call(scene, {
            answer: answered.answer,
            correct: Boolean(qr.correct),
            holdMs: 1050,
            onDone: () => {
              quizRevealing = false;
              quizKey = null;
              if (!closed) render();
            },
          });
        } else {
          quizKey = null;
          BoardQuizAndBuildModalsMethods._closeQuizPanel.call(scene);
        }
      }
      // Hiệu ứng tia lửa bay sang đối thủ khi trả lời đúng câu hỏi đẩy đối thủ
      if (sameMatch && match.quizResult?.correct && match.quizResult?.key !== priorMatch.quizResult?.key) {
        playForestPushBolt(scene, 140, 54, width - 140, 54, depth + 6, o => { hitFx.push(o); return o; });
      }
      if (newRoll) {
        rolling = true;
        playBoardDiceSound(scene);
        getDiceSystem().playResultAnimation(match.lastRoll.die, () => {
          rolling = false;
          if (!closed) render();
        });
      }
      if (sameMatch && match.event?.type === "strike" && priorMatch.event?.revision !== match.event.revision) {
        const event = match.event;
        const cell = event.by === match.seat ? event.cell
          : priorMatch.houses.find(oldCell => !match.houses.includes(oldCell));
        if (cell) {
          tidy(hitFx);
          const brokenSeat = event.outcome === "enemy" ? 1 - event.by : event.outcome === "own" ? event.by : null;
          impactView = { cell, brokenSeat, landed: false };
          const { x, y } = forestCellCoordinates(center, cell);
          playForestImpact(scene, x, y, depth + 10, object => { hitFx.push(object); return object; }, {
            outcome: event.outcome, orbSeat: brokenSeat, stacked: match.houses.includes(cell),
            onImpact: () => { impactView.landed = true; render(); },
            onComplete: () => {
              impactView = null;
              tidy(hitFx);
              render();
            },
          });
        }
      }
      if (payload || newRoll || wasDisconnected || notice !== oldNotice || !previous || view?.waiting !== previous?.waiting
        || match?.id !== priorMatch?.id || phaseChanged || match?.revision !== priorMatch?.revision
        || (!activeView() && view?.ecoin !== previous?.ecoin)) {
        try { render(); } catch (err) { console.error("[ForestDuel] render error:", err); }
      }
    } catch (err) {
      if (closed || id !== requestId) return;
      console.warn("[ForestDuel] request error:", err);
      pending = false;
      if (!connectionLost) {
        connectionLost = true;
        notice = "Mất kết nối. Đang tự kết nối lại…";
        try { render(); } catch {}
      }
    } finally {
      if (id === requestId) busy = false;
    }
  }

  let ticks = 0;
  const heartbeat = scene.time.addEvent({ delay: 250, loop: true, callback: () => {
    updateTimer();
    if (++ticks % 3 === 0) request();
  } });
  render();
  request();
  return { destroy: close };
}
