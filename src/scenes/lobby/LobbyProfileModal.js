// =============================================================================
// src/scenes/lobby/LobbyProfileModal.js — Extracted LobbyScene Module
// =============================================================================
import { getPlayerData, setPlayerData, getActiveProfile } from "../../server/utils/playerData.js";
import EcoinManager from "../../server/utils/ecoinManager.js";
import ChatWidget from "../components/ChatWidget.js";
import FriendPanel from "../components/FriendPanel.js";
import { SERVER_URL } from "../../config.js";
import { tarotLevelKey, tarotImagePath } from "../../utils/tarotLevel.js";
import { setupClickSound, playTabSound, playOutSound, isMusicEnabled, getAudioTrackUrl, getAudioTrackVolume, isAudioTrackEnabled } from "../../utils/clickSound.js";
import { openPayosTopUpFlow } from "../../utils/payosModal.js";
import { openSupportModal } from "../../utils/supportModal.js";
import { renderAvatarBadge } from "../../utils/avatarBadge.js";
import { createSettingsButton } from "../../utils/settingsBar.js";
import { createCandyPillButton, getCandyButtonDataURL } from "../../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../../utils/creamPanel.js";
import { drawRecessedInfoTray } from "../../utils/charSkillCard.js";
import { getGlassCornerRibbonDataURL } from "../../utils/glassRibbon.js";
import { renderProfileCardView } from "../../utils/profileCardView.js";
import { rankSeasonLocker } from "../../utils/rankSeasonClient.js";
import { getItemRarityTier } from "../../utils/rarityCard.js";
import { createJellyBadge } from "../../utils/jellyBadge.js";
import { GAME_ICONS_PATH, registerPhaserGameIconFrames } from "../../utils/gameIcons.js";
import { getModalHeaderBarTexture, getModalTitleTextTexture } from "../../utils/gameNotice.js";

function drawHistRoundRect(ctx, x, y, w, h, r) {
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

/**
 * Nền thẻ lịch sử trận 3D chuẩn phong cách game (HiDPI 2x):
 * khối giấy kem ngà nổi nhẹ + đế 3D mềm + thanh dải màu trạng thái bóng bên trái + ánh chuyển sắc.
 */
function getHistoryCardTexture(scene, w, h, outcome = "win", hovered = false) {
  const key = `prof_hist_card_v3_${w}x${h}_${outcome}_${hovered ? "h" : "n"}`;
  if (scene.textures.exists(key)) return key;
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = Math.round(w * dpr);
  cvs.height = Math.round(h * dpr);
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const accentMap = {
    win: {
      barTop: "#4be674", barBot: "#14993d",
      wash: "rgba(34, 185, 82, 0.11)",
      border: hovered ? "#1da848" : "#d1b372",
      lip: hovered ? "#198c3d" : "#c7a662",
    },
    loss: {
      barTop: "#ff7a70", barBot: "#cc251e",
      wash: "rgba(224, 66, 58, 0.095)",
      border: hovered ? "#d9433b" : "#d1b372",
      lip: hovered ? "#b53029" : "#c7a662",
    },
    draw: {
      barTop: "#ffd14d", barBot: "#d4840c",
      wash: "rgba(232, 160, 26, 0.11)",
      border: hovered ? "#d98c16" : "#d1b372",
      lip: hovered ? "#b5720c" : "#c7a662",
    },
  };
  const pal = accentMap[outcome] || accentMap.win;
  const rad = 11;
  const bodyH = h - 3;

  // Đế 3D mỏng tạo độ nổi tactile
  drawHistRoundRect(ctx, 1, 2.5, w - 2, bodyH, rad);
  ctx.fillStyle = pal.lip;
  ctx.fill();

  // Thân thẻ kem ngà sáng ấm
  ctx.save();
  drawHistRoundRect(ctx, 1, 1, w - 2, bodyH, rad);
  const bg = ctx.createLinearGradient(0, 1, 0, bodyH + 1);
  bg.addColorStop(0, hovered ? "#ffffff" : "#fffdf6");
  bg.addColorStop(0.58, hovered ? "#fdf4dd" : "#faf0d4");
  bg.addColorStop(1, hovered ? "#f5e3b6" : "#f1ddac");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Dải ánh màu dịu phía trái theo kết quả trận
  const washGrad = ctx.createLinearGradient(0, 0, 210, 0);
  washGrad.addColorStop(0, pal.wash);
  washGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = washGrad;
  ctx.fillRect(0, 0, 210, bodyH + 1);

  // Thanh nhấn 5.5px gradient bóng sát mép trái
  const barGrad = ctx.createLinearGradient(0, 0, 0, bodyH);
  barGrad.addColorStop(0, pal.barTop);
  barGrad.addColorStop(1, pal.barBot);
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, 5.5, bodyH + 1);

  // Vệt sáng trắng mảnh dọc mép trên bên trong
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fillRect(6, 2, w - 12, 1.5);
  ctx.restore();

  drawHistRoundRect(ctx, 1, 1, w - 2, bodyH, rad);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = hovered ? 1.7 : 1.25;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return key;
}

/**
 * Thẻ thống kê mini 3D trên thanh đầu Tab Lịch Sử Trận (Tổng trận / Thành tích / Tỷ lệ thắng).
 */
function getHistStatTileTexture(scene, w, h, tone = "gold") {
  const key = `prof_hist_stat_v1_${w}x${h}_${tone}`;
  if (scene.textures.exists(key)) return key;
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = Math.round(w * dpr);
  cvs.height = Math.round(h * dpr);
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const tones = {
    gold:  { discTop: "#ffe985", discBot: "#e08c10", discRim: "#965304", wash: "rgba(245, 178, 36, 0.12)" },
    green: { discTop: "#9ef56c", discBot: "#1fa344", discRim: "#106126", wash: "rgba(34, 185, 82, 0.11)" },
    blue:  { discTop: "#96ebff", discBot: "#1686d9", discRim: "#0a4c8a", wash: "rgba(30, 152, 232, 0.11)" },
  };
  const pal = tones[tone] || tones.gold;
  const rad = 12;
  const bodyH = h - 3;

  // Đế nổi 3D ấm
  drawHistRoundRect(ctx, 1, 2.5, w - 2, bodyH, rad);
  ctx.fillStyle = "#c8a764";
  ctx.fill();

  ctx.save();
  drawHistRoundRect(ctx, 1, 1, w - 2, bodyH, rad);
  const bg = ctx.createLinearGradient(0, 1, 0, bodyH + 1);
  bg.addColorStop(0, "#fffef8");
  bg.addColorStop(0.6, "#f8ebd0");
  bg.addColorStop(1, "#efd9aa");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Ánh màu tỏa nhẹ từ huy hiệu bên trái
  const rg = ctx.createRadialGradient(26, bodyH / 2 + 1, 4, 26, bodyH / 2 + 1, 76);
  rg.addColorStop(0, pal.wash);
  rg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, bodyH + 1);

  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fillRect(6, 2, w - 12, 1.5);
  ctx.restore();

  drawHistRoundRect(ctx, 1, 1, w - 2, bodyH, rad);
  ctx.strokeStyle = "#cfb070";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Đĩa huy hiệu 3D tròn bên trái (chứa icon từ icons_1.png)
  const cx = 27, cy = Math.round(bodyH / 2 + 1), r = 17;
  ctx.save();
  ctx.shadowColor = "rgba(74, 42, 0, 0.22)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const dg = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  dg.addColorStop(0, pal.discTop);
  dg.addColorStop(1, pal.discBot);
  ctx.fillStyle = dg;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = pal.discRim;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return key;
}

/**
 * Hero Banner kết quả trận đấu trong modal Chi Tiết Trận Đấu (HiDPI 2x).
 */
function getDetailHeroBannerTexture(scene, w, h, outcome = "win") {
  const key = `prof_detail_hero_v1_${w}x${h}_${outcome}`;
  if (scene.textures.exists(key)) return key;
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = Math.round(w * dpr);
  cvs.height = Math.round(h * dpr);
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const palettes = {
    win: {
      top: "#e9fdee", mid: "#cff6d9", bot: "#b2ecbf",
      barTop: "#5ef284", barBot: "#15993d",
      border: "#2db356", lip: "#1f8f42",
      glow: "rgba(46, 214, 96, 0.30)",
      discTop: "#fff49e", discBot: "#e89812", discRim: "#8f4e04",
    },
    draw: {
      top: "#fff9e3", mid: "#fdedbc", bot: "#f7dc92",
      barTop: "#ffe066", barBot: "#cf7d0a",
      border: "#d9921c", lip: "#ad6d0b",
      glow: "rgba(245, 178, 36, 0.30)",
      discTop: "#fff6b3", discBot: "#e09214", discRim: "#854a04",
    },
    loss: {
      top: "#fff1f0", mid: "#ffe0dd", bot: "#fcc7c2",
      barTop: "#ff887e", barBot: "#c92620",
      border: "#d9463e", lip: "#a8241d",
      glow: "rgba(232, 66, 58, 0.26)",
      discTop: "#ffb4ab", discBot: "#d1322a", discRim: "#7d120e",
    },
  };
  const pal = palettes[outcome] || palettes.win;
  const rad = 13;
  const bodyH = h - 3;

  // Đế 3D
  drawHistRoundRect(ctx, 1, 2.5, w - 2, bodyH, rad);
  ctx.fillStyle = pal.lip;
  ctx.fill();

  ctx.save();
  drawHistRoundRect(ctx, 1, 1, w - 2, bodyH, rad);
  const bg = ctx.createLinearGradient(0, 1, 0, bodyH + 1);
  bg.addColorStop(0, pal.top);
  bg.addColorStop(0.55, pal.mid);
  bg.addColorStop(1, pal.bot);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Quầng sáng tỏa sau đĩa cúp bên trái
  const rg = ctx.createRadialGradient(34, bodyH / 2 + 1, 4, 34, bodyH / 2 + 1, 108);
  rg.addColorStop(0, pal.glow);
  rg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, bodyH + 1);

  // Vệt bóng kính nhẹ nửa trên
  const gl = ctx.createLinearGradient(0, 1, 0, bodyH * 0.45);
  gl.addColorStop(0, "rgba(255, 255, 255, 0.52)");
  gl.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = gl;
  ctx.fillRect(5, 1, w - 10, bodyH * 0.45);

  // Thanh màu nổi bên trái
  const bGrad = ctx.createLinearGradient(0, 0, 0, bodyH);
  bGrad.addColorStop(0, pal.barTop);
  bGrad.addColorStop(1, pal.barBot);
  ctx.fillStyle = bGrad;
  ctx.fillRect(0, 0, 5.5, bodyH + 1);
  ctx.restore();

  drawHistRoundRect(ctx, 1, 1, w - 2, bodyH, rad);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Đĩa huy chương tròn 3D bên trái
  const cx = 34, cy = Math.round(bodyH / 2 + 1), r = 20;
  ctx.save();
  ctx.shadowColor = "rgba(62, 32, 0, 0.28)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const dg = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  dg.addColorStop(0, pal.discTop);
  dg.addColorStop(1, pal.discBot);
  ctx.fillStyle = dg;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.6, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = pal.discRim;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return key;
}

/**
 * Thẻ từng người chơi trong modal Chi Tiết Trận Đấu (người thắng nổi bật ánh vàng kim).
 */
function getDetailPlayerRowTexture(scene, w, h, isWinner = false) {
  const key = `prof_detail_prow_v1_${w}x${h}_${isWinner ? "w" : "n"}`;
  if (scene.textures.exists(key)) return key;
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = Math.round(w * dpr);
  cvs.height = Math.round(h * dpr);
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const rad = 11;
  const bodyH = h - 2;

  drawHistRoundRect(ctx, 1, 2, w - 2, bodyH, rad);
  ctx.fillStyle = isWinner ? "#cc9933" : "rgba(255, 255, 255, 0.65)";
  ctx.fill();

  ctx.save();
  drawHistRoundRect(ctx, 1, 1, w - 2, bodyH, rad);
  const bg = ctx.createLinearGradient(0, 1, 0, bodyH + 1);
  if (isWinner) {
    bg.addColorStop(0, "#fffef6");
    bg.addColorStop(0.55, "#fcf0cb");
    bg.addColorStop(1, "#f7dfa0");
  } else {
    bg.addColorStop(0, "#ede0be");
    bg.addColorStop(0.42, "#f3e7c9");
    bg.addColorStop(1, "#f8efd9");
  }
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  if (isWinner) {
    const barG = ctx.createLinearGradient(0, 0, 0, bodyH);
    barG.addColorStop(0, "#ffe052");
    barG.addColorStop(1, "#d9820b");
    ctx.fillStyle = barG;
    ctx.fillRect(0, 0, 4.5, bodyH + 1);
  } else {
    const topSh = ctx.createLinearGradient(0, 1, 0, 9);
    topSh.addColorStop(0, "rgba(110, 72, 18, 0.14)");
    topSh.addColorStop(1, "rgba(110, 72, 18, 0)");
    ctx.fillStyle = topSh;
    ctx.fillRect(0, 1, w, 8);
  }
  ctx.restore();

  drawHistRoundRect(ctx, 1, 1, w - 2, bodyH, rad);
  ctx.strokeStyle = isWinner ? "#d99b26" : "rgba(166, 128, 66, 0.56)";
  ctx.lineWidth = isWinner ? 1.5 : 1.2;
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return key;
}

// ── Helper: tính trạng thái khí quyển 24h mượt mà (Bình minh → Sáng → Trưa → Hoàng hôn → Đêm) ──
function computeLobbyAtmosphere(hourFloat) {
  const h = ((hourFloat % 24) + 24) % 24;
  // 05:00 -> 07:30: Bình minh (đêm tan dần sang ngày + ánh nắng cam vàng dịu)
  if (h >= 5 && h < 7.5) {
    const t = (h - 5) / 2.5;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: +(0.85 * (1 - t)).toFixed(3), tintColor: 0xffaa55, tintAlpha: +(0.18 * bell).toFixed(3), addMode: false };
  }
  // 07:30 -> 10:30: Sáng sớm nắng nhẹ
  if (h >= 7.5 && h < 10.5) {
    const t = (h - 7.5) / 3.0;
    return { nightAlpha: 0, tintColor: 0xfff3cc, tintAlpha: +(0.08 * (1 - t * 0.5)).toFixed(3), addMode: true };
  }
  // 10:30 -> 15:30: Trưa nắng sáng rực rỡ
  if (h >= 10.5 && h < 15.5) {
    const t = (h - 10.5) / 5.0;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: 0, tintColor: 0xffffff, tintAlpha: +(0.03 + 0.06 * bell).toFixed(3), addMode: true };
  }
  // 15:30 -> 18:30: Hoàng hôn (ánh cam hồng ấm + bắt đầu chuyển dần sang nền đêm)
  if (h >= 15.5 && h < 18.5) {
    const t = (h - 15.5) / 3.0;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: +(0.55 * t).toFixed(3), tintColor: 0xff6b35, tintAlpha: +(0.24 * bell).toFixed(3), addMode: false };
  }
  // 18:30 -> 20:30: Chạng vạng (tối dần sang hoàn toàn ban đêm)
  if (h >= 18.5 && h < 20.5) {
    const t = (h - 18.5) / 2.0;
    return { nightAlpha: +(0.55 + 0.45 * t).toFixed(3), tintColor: 0x2b1e5a, tintAlpha: +(0.16 * (1 - t * 0.4)).toFixed(3), addMode: false };
  }
  // 20:30 -> 05:00: Ban đêm sâu lắng
  return { nightAlpha: 1, tintColor: 0x0a1936, tintAlpha: 0.1, addMode: false };
}

// src/scenes/LobbyScene.js

export const LobbyProfileModalMethods = {
  _showConfirm(message, onConfirm, onCancel = null) {
    if (this._confirmObjs) {
      this._confirmObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this._confirmObjs = null;
    }
    this._confirmDomBtns?.forEach(b => b.remove());
    this._confirmDomBtns = null;

    const { width, height } = this.scale;
    const D = 400;
    const w = 340, h = 168;
    const x = Math.round(width / 2 - w / 2);
    const y = Math.round(height / 2 - h / 2);
    const ui = [];
    const push = (o) => { ui.push(o); return o; };

    const close = () => {
      ui.forEach(o => { try { o?.destroy(); } catch(e){} });
      if (this._confirmObjs === ui) this._confirmObjs = null;
    };

    // Lớp phủ chặn click
    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5)
      .setDepth(D - 1).setInteractive());

    // Panel kem lanh bo tròn 3D chuẩn CSKH / Bạn Bè
    drawCreamBoxPanel(this, { left: x, top: y, width: w, height: h, radius: 22, depth: D, push });

    // Nội dung
    push(this.add.text(x + w / 2, y + 54, message, {
      fontFamily: "Signika", fontSize: "17px",
      color: "#4a2400", fontStyle: "bold",
      align: "center", lineSpacing: 4, wordWrap: { width: w - 56 },
    }).setOrigin(0.5).setDepth(D + 2));

    // 2 nút Candy Pill 3D
    const bw = 124, bh = 38;
    const btnY = y + h - 42;
    const mk = (cx, label, variant, cb) => {
      const b = createCandyPillButton(this, {
        x: cx, y: btnY, w: bw, h: bh, label, variant, depth: D + 2, zoneDepth: D + 5,
        onClick: () => { close(); cb?.(); },
      });
      b.objects.forEach(push);
    };
    mk(x + w / 2 - 74, "Xác nhận", "red",  onConfirm);
    mk(x + w / 2 + 74, "Hủy",      "blue", onCancel);

    // Fade in
    ui.forEach(o => { if (o.setAlpha && o.type !== "Zone") o.setAlpha(0); });
    this.tweens.add({ targets: ui.filter(o => o.setAlpha && o.type !== "Zone" && o.type !== "Rectangle"), alpha: 1, duration: 160 });
    ui[0].setAlpha(1);

    this._confirmObjs = ui;
  },

  _showLogoutConfirm(width, height) {
    this._destroyLogoutConfirm();

    const D = 500;
    const w = 300, h = 130;
    const x = width / 2 - w / 2;
    const y = height / 2 - h / 2;
    const ui = [];

    // Blocker Phaser — chặn click xuống scene
    const blocker = this.add.rectangle(width/2, height/2, width, height, 0x000000, 0.45)
      .setDepth(D - 1).setInteractive();
    ui.push(blocker);

    // Hộp + text vẽ bằng Phaser
    const box = this.add.graphics().setDepth(D);
    box.fillStyle(0x0b1f3a, 0.97);
    box.fillRoundedRect(x, y, w, h, 14);
    box.lineStyle(2, 0x5bc0ff, 0.9);
    box.strokeRoundedRect(x, y, w, h, 14);
    box.fillStyle(0xffffff, 0.08);
    box.fillRoundedRect(x + 6, y + 6, w - 12, 18, 8);
    ui.push(box);

    ui.push(this.add.text(x + w / 2, y + 28, "Đăng xuất", {
      fontFamily: "Signika", fontSize: "18px", color: "#ffffff", fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 1));

    ui.push(this.add.text(x + w / 2, y + 54, "Bạn có chắc muốn đăng xuất?", {
      fontFamily: "Signika", fontSize: "14px", color: "#aaccff",
      align: "center", wordWrap: { width: w - 28 }
    }).setOrigin(0.5, 0).setDepth(D + 1));

    // ── Dùng DOM button để tránh hoàn toàn Phaser input conflict ──
    const canvas = this.game.canvas;
    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvasRect.width  / this.scale.width;
    const scaleY = canvasRect.height / this.scale.height;

    const btnW    = 108;
    const btnH    = 34;
    const btnY    = y + h - 27;
    const acceptX = x + w / 2 - 68;
    const cancelX = x + w / 2 + 68;

    // Vẽ button Candy/Gel Pill đồng bộ toàn game
    const makeBtn = (cx, label, variant) => {
      const btn = createCandyPillButton(this, {
        x: cx, y: btnY, w: btnW, h: btnH,
        label,
        variant,
        depth: D + 1,
        zoneDepth: D + 2,
      });
      ui.push(btn.img, btn.zone);
      return btn.img;
    };

    const gAccept = makeBtn(acceptX, "Đăng xuất", "red");
    const gCancel = makeBtn(cancelX, "Hủy",       "blue");

    // DOM hit area trong suốt đè lên để bắt click (tránh Phaser input conflict)
    const makeDomHitArea = (cx, img, cb) => {
      const baseScaleX = img.scaleX;
      const baseScaleY = img.scaleY;
      const btn = document.createElement("div");
      btn.style.cssText = `
        position: fixed;
        left:   ${canvasRect.left + (cx - btnW / 2) * scaleX}px;
        top:    ${canvasRect.top  + (btnY - btnH / 2) * scaleY}px;
        width:  ${btnW * scaleX}px;
        height: ${btnH * scaleY}px;
        border-radius: ${(btnH / 2) * scaleY}px;
        cursor: pointer;
        z-index: 99999;
        background: transparent;
      `;
      btn.onmouseenter = () => { if (img.active) img.setPosition(cx, btnY - 1.5); };
      btn.onmouseleave = () => { if (img.active) { img.setPosition(cx, btnY); img.setScale(baseScaleX, baseScaleY); } };
      btn.onmousedown  = () => { if (img.active) { img.setPosition(cx, btnY + 1.5); img.setScale(baseScaleX * 0.96, baseScaleY * 0.96); } };
      btn.onclick = () => { this._destroyLogoutConfirm(); cb(); };
      document.body.appendChild(btn);
      this._logoutDomBtns = this._logoutDomBtns || [];
      this._logoutDomBtns.push(btn);
    };

    makeDomHitArea(acceptX, gAccept, () => {
      this._bgm?.stop();
      this.cameras.main.fadeOut(220);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        localStorage.removeItem("playerData");
        this.scene.start("LoginScene");
      });
    });
    makeDomHitArea(cancelX, gCancel, () => {});

    ui.forEach(o => { if (o.setAlpha) o.setAlpha(0); });
    this.tweens.add({
      targets: ui.filter(o => o.setAlpha),
      alpha: 1, duration: 180, ease: "Power2"
    });

    this._logoutConfirmUi = ui;
  },

  _destroyLogoutConfirm() {
    this._logoutConfirmUi?.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._logoutConfirmUi = null;
    this._logoutDomBtns?.forEach(b => b.remove());
    this._logoutDomBtns = null;
  },

  shutdown() {
    this._bgm?.stop();
    this._bgm = null;    this._destroyChatPanel();
    this._destroyFriendPanel();
    this._worldSocket?.disconnect();
    this._worldSocket = null;
    // Xóa cache PM khi thoát game
    this._pmConversations = null;
  },

  _openFriendPanel(width, height) {
    this._friendPanelOpen = true;
    const playerData = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");

    // Dùng lại worldSocket nếu đã connect, hoặc tạo mới
    const doOpen = () => {
      this._friendPanel = new FriendPanel(this, {
        socket:     this._worldSocket,
        playerData: this.player,
        depth:      160
      });
      this._friendPanel.build(width, height);
      // Khôi phục count badge từ cache nếu có
      if (this._friendRequestCount > 0) {
        this._updateFriendBadge?.(this._friendRequestCount);
      }
    };

    if (this._worldSocket?.connected) {
      doOpen();
    } else {
      this._initWorldSocket(() => doOpen());
    }
  },

  _destroyFriendPanel() {
    this._friendPanelOpen = false;
    this._friendPanel?.destroy();
    this._friendPanel = null;
  },

  _showTopUpPanel() {
    if (this._topUpPanelOpen) return;
    const playerData = this.registry.get("playerData")
      || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");
    if (!token) {
      this._showToast("❌ Bạn chưa đăng nhập!");
      return;
    }

    this._topUpPanelOpen = true;
    openPayosTopUpFlow({
      scene: this,
      token,
      onPaid: (newEcoin, added) => {
        EcoinManager.set(this, newEcoin);
        if (playerData?.user) {
          playerData.user.ecoin = newEcoin;
          localStorage.setItem("playerData", JSON.stringify(playerData));
        }
        this._showToast(`✅ Nạp thành công +${Number(added || 0).toLocaleString()} Ecoin!`);
      },
      onError: (msg) => {
        this._showToast(`❌ ${msg}`);
      },
      onClose: () => {
        this._topUpPanelOpen = false;
      },
    });
  },

  _showToast(msg) {
    const { width, height } = this.scale;
    const t = this.add.text(width / 2, height / 2 - 60, msg, {
      fontFamily: "Signika", fontSize: "16px", color: "#ffffff",
      backgroundColor: "#00000099", padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setDepth(300);
    this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 400, onComplete: () => t.destroy() });
  },

  _openMyProfilePanel(width, height) {
    if (this._myProfilePanelOpen) return;
    this._myProfilePanelOpen = true;

    const objs = [];
    const push = o => { objs.push(o); return o; };
    const D = 250;

    const tabBtns    = [];
    const tabContent = [];
    let avatarDomEl  = null;
    const removeAvatarDom = () => {
      if (avatarDomEl) {
        try { avatarDomEl.remove(); } catch(_) {}
        avatarDomEl = null;
      }
    };

    const closeAll = () => {
      this._myProfilePanelOpen = false;
      removeAvatarDom();
      tabBtns.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabContent.forEach(o => { try { o?.destroy(); } catch(e){} });
      objs.forEach(o => { try { o?.destroy(); } catch(e){} });
    };

    const PW = Math.min(680, width - 40);
    const PH = Math.min(396, height - 135);
    const PX = Math.round(width / 2);
    const PY = Math.round(height / 2 + 6);
    const L  = Math.round(PX - PW / 2);
    const T  = Math.round(PY - PH / 2);
    const R  = 20;

    // ── Dimmer ────────────────────────────────────────────────────
    const dim = push(this.add.graphics().setDepth(D).setAlpha(0));
    dim.fillStyle(0x000000, 0.48);
    dim.fillRect(0, 0, width, height);
    this.tweens.add({ targets: dim, alpha: 1, duration: 180 });
    push(this.add.zone(PX, PY, width, height).setInteractive().setDepth(D))
      .on("pointerdown", closeAll);

    // ── Panel nền chính chuẩn CSKH / FriendPanel / Túi Đồ (Canvas2D 2x vân lanh) ──
    drawCreamBoxPanel(this, {
      left: L,
      top: T,
      width: PW,
      height: PH,
      radius: R,
      depth: D + 2,
      push,
    });

    // Chặn click xuyên panel
    push(this.add.zone(PX, PY, PW, PH).setInteractive().setDepth(D + 2));

    // ── Nút X góc trên phải panel (đồng bộ kích thước & hiệu ứng Bạn Bè / Nạp Tiền) ──
    const closeR = 21;
    const closeSize = closeR * 2.15; // ~45px đồng bộ creamPanel.js (Bạn Bè) & payosModal.js (Nạp Tiền)
    const closeX = L + PW;
    const closeY = T;
    const closeShadow = push(this.add.ellipse(closeX, closeY + 3, closeSize * 0.88, closeSize * 0.88, 0x000000, 0.32)
      .setDepth(D + 9));
    const closeImg = push(this.add.image(closeX, closeY, "close_btn")
      .setDisplaySize(closeSize, closeSize).setOrigin(0.5).setDepth(D + 10));
    const baseSX = closeImg.scaleX;
    const baseSY = closeImg.scaleY;
    const closeZone = push(this.add.zone(closeX, closeY, closeR * 2.5, closeR * 2.5)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 11));
    closeZone.on("pointerover", () => {
      this.tweens.killTweensOf(closeImg);
      this.tweens.add({
        targets: closeImg,
        scaleX: baseSX * 1.08,
        scaleY: baseSY * 1.08,
        duration: 120,
        ease: "Quad.easeOut",
      });
      closeImg.setAlpha(0.92);
      closeShadow.setScale(1.06);
    });
    closeZone.on("pointerout", () => {
      this.tweens.killTweensOf(closeImg);
      this.tweens.add({
        targets: closeImg,
        scaleX: baseSX,
        scaleY: baseSY,
        duration: 120,
        ease: "Quad.easeOut",
      });
      closeImg.setAlpha(1);
      closeShadow.setScale(1);
    });
    closeZone.on("pointerdown", () => {
      this.tweens.killTweensOf(closeImg);
      closeImg.setScale(baseSX * 0.92, baseSY * 0.92);
    });
    closeZone.on("pointerup", () => {
      closeAll();
    });

    // ── 3 Folder Tab gắn phía trên mép panel giống CSKH / FriendPanel / Túi Đồ ──
    const TAB_H = 44;
    const PAD   = 20;
    const GAP   = 12;
    const TAB_GAP = 6;
    const tabs  = ["THÔNG TIN", "AVATAR", "LỊCH SỬ TRẬN"];
    const TAB_W = 152;
    const tabStartX = L + 26;
    let activeTab = 0;

    const pd    = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = pd?.token;
    const uid   = pd?.user?.id;

    const drawTabs = () => {
      tabBtns.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabBtns.length = 0;
      tabs.forEach((label, i) => {
        const tx = tabStartX + i * (TAB_W + TAB_GAP);
        const isAct = i === activeTab;
        const img = this.add.image(tx + TAB_W / 2, T - TAB_H, "__DEFAULT");
        const tt = this.add.text(tx + TAB_W / 2, T - TAB_H / 2, label, {
          fontFamily: "Signika", fontSize: "14.5px",
          color: "#4a2805", fontStyle: "bold",
        }).setOrigin(0.5);
        applyFolderTabStyle(this, img, tt, {
          x: tx,
          panelTopY: T,
          w: TAB_W,
          h: TAB_H,
          active: isAct,
          panelDepth: D + 2,
        });
        const tz = this.add.zone(tx + TAB_W / 2, T - TAB_H / 2, TAB_W, TAB_H)
          .setInteractive({ cursor: "pointer" }).setDepth(D + 5);
        tz.on("pointerdown", () => {
          if (activeTab === i) return;
          playTabSound(this);
          activeTab = i;
          drawTabs();
          renderContent();
        });
        tabBtns.push(img, tt, tz);
      });
    };

    const CONTENT_Y = T + 18;
    const CONTENT_H = PH - 36;

    const clearContent = () => {
      removeAvatarDom();
      tabContent.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabContent.length = 0;
    };

    // ── TAB 1: THÔNG TIN (Tái sử dụng component dùng chung renderProfileCardView) ──
    const renderInfoTab = () => {
      const profile  = getActiveProfile(this);
      const user     = pd?.user || {};
      const pushTC   = (o) => { tabContent.push(o); return o; };
      const charName = (profile.characterName || "Dark_Oracle").replace(/ /g, "_");
      const skin     = profile.skin_id || 1;
      const dispName = user.name || this.playerName || "Player";
      const initUname = user.username || "";

      const view = renderProfileCardView(this, {
        left: L + PAD,
        top: CONTENT_Y,
        width: PW - PAD * 2,
        height: CONTENT_H,
        depth: D + 1,
        push: pushTC,
        isAlive: () => !!this._myProfilePanelOpen,
        isSelf: true,
        initialName: dispName,
        initialUsername: initUname,
        userId: uid,
        avatarId: user.active_avatar_id || this.player?.user?.active_avatar_id || 1,
      });

      view.setCharacter(charName, skin, { animate: true, wingId: profile.active_wing_id });

      // ── Fetch song song stats + thẻ bài + bg đang trang bị ──────
      if (uid) {
        Promise.all([
          fetch(`${SERVER_URL}/users/${uid}/stats`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({})),

          fetch(`${SERVER_URL}/users/${uid}/tarots/active`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({})),

          fetch(`${SERVER_URL}/users/${uid}/backgrounds/bag`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({ data: [] })),

          fetch(`${SERVER_URL}/users/${uid}/characters/bag`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({ data: [] })),
          rankSeasonLocker({}, token).catch(() => null),
        ]).then(([statsData, tarotData, bagData, charBagData, seasonLocker]) => {
          if (!this._myProfilePanelOpen) return;
          const ownedChars = Array.isArray(charBagData?.data) ? charBagData.data : [];
          if (ownedChars.length > 0) {
            const activeRow =
              ownedChars.find(c => Number(c.is_active_character) === 1) ||
              ownedChars.find(c => Number(c.character_id) === Number(pd?.user?.active_character_id)) ||
              ownedChars[0];
            if (activeRow) {
              const liveCharName = (activeRow.name || charName).replace(/ /g, "_");
              const liveSkin = Number(activeRow.active_skin_number || 1);
              if (liveCharName !== charName || liveSkin !== skin) {
                view.setCharacter(liveCharName, liveSkin, { animate: true, wingId: profile.active_wing_id });
              }
              // Đồng bộ lại localStorage/registry để mọi scene khác đều thấy đúng nhân vật đang dùng
              try {
                const freshPd = getPlayerData(this) || pd || {};
                freshPd.characters = ownedChars.map(c => ({
                  id: c.character_id,
                  name: c.name,
                  active_skin_number: Number(c.active_skin_number || 1),
                  image: c.image || null,
                }));
                if (freshPd.user) freshPd.user.active_character_id = activeRow.character_id;
                freshPd.active = {
                  ...(freshPd.active || {}),
                  characterId: activeRow.character_id,
                  characterName: activeRow.name,
                  skin: liveSkin,
                  active_skin_id: liveSkin,
                };
                this.registry.set("playerData", freshPd);
                localStorage.setItem("playerData", JSON.stringify(freshPd));
              } catch {}
            }
          }
          if (statsData.username || statsData.name) {
            view.setIdentity(statsData.name || dispName, statsData.username || initUname, uid);
          }
          view.setStats({
            totalGames: statsData.total_games || 0,
            totalWins:  statsData.total_wins  || 0,
            createdAt:  statsData.created_at  || null,
            elo:        statsData.elo         ?? null,
          });

          const cards = tarotData.active_tarots || tarotData.tarots || tarotData.data || [];
          view.setTarotCards(cards);

          const livePd      = getPlayerData(this) || pd;
          const activeBgId  = statsData?.active_bg_id || livePd?.user?.active_bg_id || livePd?.active_bg_id || null;
          const bagList     = bagData?.data || [];
          const activeBgRow = bagList.find(b => Number(b.id) === Number(activeBgId))
            || bagList.find(b => Number(b.is_active) === 1 || Number(b.is_equipped) === 1);
          const resolvedBgId   = activeBgRow?.id || activeBgId;
          const resolvedBgPath = activeBgRow?.image_path || statsData?.active_bg_path || null;
          if (resolvedBgId && resolvedBgPath) {
            view.setBackground(`bg_${resolvedBgId}`, resolvedBgPath);
          } else {
            view.setBackground(null, null);
          }
          view.setSeasonCosmetic(seasonLocker?.featured);
          view.setTopBadges(seasonLocker?.top_badges);
        });
      } else {
        view.setStats({ totalGames: 0, totalWins: 0 });
        view.setTarotCards([]);
        view.setBackground(null, null);
      }
    };

    // ── TAB 3: LỊCH SỬ TRẬN (Thẻ trận 3D phong cách Game + Thống kê trực quan + Phân trang) ──
    const renderHistoryTab = () => {
      const pushTC = (o) => { tabContent.push(o); return o; };
      const listX  = L + PAD;
      const listW  = PW - PAD * 2;
      const ICON_SHEET_KEY = "lobby_hist_game_icons";

      // Helper nạp & gắn icon 3D từ icons_1.png (đồng bộ Đấu Nhanh / Phòng Nghiên Cứu)
      const pendingIcons = [];
      const attachGameIcon = (x, y, frameName, size, depth, pushFn = pushTC, alpha = 1) => {
        const spawn = () => {
          if (!this._myProfilePanelOpen) return;
          if (!this.textures.exists(ICON_SHEET_KEY)) return;
          registerPhaserGameIconFrames(this, ICON_SHEET_KEY);
          const tex = this.textures.get(ICON_SHEET_KEY);
          if (!tex?.has(frameName)) return;
          const img = pushFn(this.add.image(x, y, ICON_SHEET_KEY, frameName).setOrigin(0.5).setDepth(depth).setAlpha(alpha));
          const maxD = Math.max(1, img.width, img.height);
          img.setScale(size / maxD);
        };
        if (this.textures.exists(ICON_SHEET_KEY)) {
          spawn();
        } else {
          pendingIcons.push(spawn);
          if (!this._histIconLoading) {
            this._histIconLoading = true;
            this.load.once(`filecomplete-image-${ICON_SHEET_KEY}`, () => {
              this._histIconLoading = false;
              registerPhaserGameIconFrames(this, ICON_SHEET_KEY);
              while (pendingIcons.length > 0) {
                const fn = pendingIcons.shift();
                try { fn(); } catch {}
              }
            });
            this.load.image(ICON_SHEET_KEY, GAME_ICONS_PATH);
            if (!this.load.isLoading()) this.load.start();
          }
        }
      };

      // Modal xem chi tiết đối thủ trong trận (đồng bộ thanh tiêu đề caro 3D + Hero Banner + Thẻ người chơi)
      let detailObjs = [];
      let detailEscHandler = null;
      const closeMatchDetail = () => {
        if (detailEscHandler) {
          window.removeEventListener("keydown", detailEscHandler);
          detailEscHandler = null;
        }
        detailObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
        detailObjs = [];
      };
      tabContent.push({ destroy: closeMatchDetail });

      const openMatchDetail = (row, meta) => {
        closeMatchDetail();
        const pushD = (o) => { detailObjs.push(o); return o; };
        const players = Array.isArray(row.players) && row.players.length > 0
          ? [...row.players].sort((a, b) => (b.is_winner ? 1 : 0) - (a.is_winner ? 1 : 0))
          : [{
              id: Number(uid) || 0,
              name: pd?.user?.name || this.playerName || "Bạn",
              username: pd?.user?.username || "",
              active_avatar_id: pd?.user?.active_avatar_id || 1,
              is_winner: meta.isWin,
            }];

        const MW = 478;
        const HDR_H = 48;
        const sumBarH = 66;
        const pRowH = 50;
        const pGap  = 8;
        const listAreaH = players.length * pRowH + Math.max(0, players.length - 1) * pGap;
        const MH = Math.max(264, HDR_H + 14 + sumBarH + 34 + listAreaH + 22);
        const ML = Math.round(width / 2 - MW / 2);
        const MT = Math.round(height / 2 - MH / 2);
        const MR = 18;
        const MD = D + 30;

        detailEscHandler = (e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            closeMatchDetail();
          }
        };
        window.addEventListener("keydown", detailEscHandler);

        const dimD = pushD(this.add.graphics().setDepth(MD - 1).setAlpha(0));
        dimD.fillStyle(0x000000, 0.58).fillRect(0, 0, width, height);
        this.tweens.add({ targets: dimD, alpha: 1, duration: 150 });
        pushD(this.add.zone(width / 2, height / 2, width, height)
          .setInteractive().setDepth(MD - 1))
          .on("pointerdown", closeMatchDetail);

        // Khung kem lanh chuẩn toàn game
        drawCreamBoxPanel(this, {
          left: ML, top: MT, width: MW, height: MH, radius: MR, depth: MD, push: pushD,
        });
        pushD(this.add.zone(ML + MW / 2, MT + MH / 2, MW, MH).setInteractive().setDepth(MD));

        // Thanh tiêu đề caro 3D bóng theo màu kết quả trận (Xanh lá = Thắng, Cam = Hòa, Đỏ = Thua)
        const hdrVariant = meta.outcome === "win" ? "green" : meta.outcome === "draw" ? "orange" : "red";
        const hdr = getModalHeaderBarTexture(this, MW, HDR_H, MR, hdrVariant);
        pushD(
          this.add.image(ML + MW / 2, MT - hdr.bleed, hdr.key)
            .setOrigin(0.5, 0)
            .setDisplaySize(hdr.w, hdr.h)
            .setDepth(MD + 2)
        );

        const titleTex = getModalTitleTextTexture(this, "CHI TIẾT TRẬN ĐẤU", 21);
        pushD(
          this.add.image(ML + MW / 2, MT + HDR_H / 2, titleTex.key)
            .setOrigin(0.5)
            .setDisplaySize(titleTex.w, titleTex.h)
            .setDepth(MD + 5)
        );

        // Nút X đỏ bóng ôm gọn góc trên phải thanh tiêu đề
        const cr = 18, csz = cr * 2.15, cxX = ML + MW - 3, cxY = MT + 3;
        const cSh = pushD(this.add.ellipse(cxX, cxY + 3, csz * 0.88, csz * 0.88, 0x000000, 0.30).setDepth(MD + 8));
        const cImg = pushD(this.add.image(cxX, cxY, "close_btn").setDisplaySize(csz, csz).setOrigin(0.5).setDepth(MD + 9));
        const bSX = cImg.scaleX, bSY = cImg.scaleY;
        const cZone = pushD(this.add.zone(cxX, cxY, cr * 2.5, cr * 2.5).setInteractive({ cursor: "pointer" }).setDepth(MD + 10));
        cZone.on("pointerover", () => {
          this.tweens.killTweensOf(cImg);
          this.tweens.add({ targets: cImg, scaleX: bSX * 1.08, scaleY: bSY * 1.08, duration: 110, ease: "Quad.easeOut" });
          cImg.setAlpha(0.92); cSh.setScale(1.06);
        });
        cZone.on("pointerout", () => {
          this.tweens.killTweensOf(cImg);
          this.tweens.add({ targets: cImg, scaleX: bSX, scaleY: bSY, duration: 110, ease: "Quad.easeOut" });
          cImg.setAlpha(1); cSh.setScale(1);
        });
        cZone.on("pointerdown", () => cImg.setScale(bSX * 0.92, bSY * 0.92));
        cZone.on("pointerup", closeMatchDetail);

        // ── Hero Banner Kết Quả (Cúp 3D + CHIẾN THẮNG nổi 3D + Meta + Pill Ecoin bóng) ──
        const innerX = ML + 20;
        const innerW = MW - 40;
        const sumBarY = MT + HDR_H + 14;
        const heroTex = getDetailHeroBannerTexture(this, innerW, sumBarH, meta.outcome);
        pushD(
          this.add.image(innerX, sumBarY, heroTex)
            .setOrigin(0, 0)
            .setDisplaySize(innerW, sumBarH)
            .setDepth(MD + 2)
        );

        attachGameIcon(
          innerX + 34,
          sumBarY + Math.round((sumBarH - 3) / 2) + 1,
          meta.outcome === "win" ? "trophy" : meta.outcome === "draw" ? "medal" : "shield",
          25,
          MD + 5,
          pushD
        );

        const heroTitle = meta.outcome === "win" ? "CHIẾN THẮNG" : meta.outcome === "draw" ? "HÒA TRẬN" : "THẤT BẠI";
        const heroStroke = meta.outcome === "win" ? "#11612a" : meta.outcome === "draw" ? "#7a4405" : "#8a1510";
        pushD(this.add.text(innerX + 64, sumBarY + 21, heroTitle, {
          fontFamily: "Signika",
          fontSize: "16.5px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: heroStroke,
          strokeThickness: 3.4,
          padding: { top: 4, bottom: 2 },
        }).setOrigin(0, 0.5).setDepth(MD + 5));

        pushD(this.add.text(innerX + 64, sumBarY + 45, `${meta.mode}  ·  Cược ${meta.bet}  ·  ${meta.date}`, {
          fontFamily: "Signika",
          fontSize: "12px",
          color: "#6b4312",
          fontStyle: "bold",
          padding: { top: 2, bottom: 1 },
        }).setOrigin(0, 0.5).setDepth(MD + 5));

        // Pill Ecoin biến động bóng 3D góc phải Hero Banner
        const pillRightX = innerX + innerW - 14;
        const pillMidY = sumBarY + Math.round((sumBarH - 3) / 2) + 1;
        const detailDeltaTxt = pushD(this.add.text(pillRightX - 11, pillMidY, meta.delta, {
          fontFamily: "Signika",
          fontSize: "14.5px",
          color: "#fffef2",
          fontStyle: "bold",
          stroke: "#1f1202",
          strokeThickness: 2.4,
          padding: { top: 2, bottom: 1 },
        }).setOrigin(1, 0.5).setDepth(MD + 6));
        const hasCoin = this.textures.exists("coin");
        const epW = Math.max(78, Math.ceil(detailDeltaTxt.width + (hasCoin ? 38 : 22)));
        const epH = 30;
        const epX = pillRightX - epW;
        const epY = pillMidY - epH / 2;
        const epG = pushD(this.add.graphics().setDepth(MD + 4));
        const epTop = meta.outcome === "win" ? 0x22a652 : meta.outcome === "draw" ? 0xd98a16 : 0xd1332c;
        const epBot = meta.outcome === "win" ? 0x116931 : meta.outcome === "draw" ? 0x995806 : 0x8f1712;
        epG.fillGradientStyle(epTop, epTop, epBot, epBot, 1).fillRoundedRect(epX, epY, epW, epH, epH / 2);
        epG.fillStyle(0xffffff, 0.24).fillRoundedRect(epX + 5, epY + 2.5, epW - 10, epH * 0.38, epH / 2);
        epG.lineStyle(1.5, 0xf6d565, 0.95).strokeRoundedRect(epX, epY, epW, epH, epH / 2);
        if (hasCoin) {
          pushD(this.add.image(epX + 16, pillMidY, "coin").setDisplaySize(17, 17).setDepth(MD + 6));
        }

        // ── Tiêu đề mục Người chơi + vạch chia vàng mảnh ──
        const secY = sumBarY + sumBarH + 17;
        attachGameIcon(innerX + 9, secY, "podium", 15, MD + 4, pushD);
        const secTxt = pushD(this.add.text(innerX + 22, secY, `NGƯỜI CHƠI TRONG TRẬN (${players.length})`, {
          fontFamily: "Signika",
          fontSize: "11.5px",
          color: "#7a4e16",
          fontStyle: "bold",
          padding: { top: 3, bottom: 1 },
        }).setOrigin(0, 0.5).setDepth(MD + 4));
        const secLine = pushD(this.add.graphics().setDepth(MD + 3));
        const lineStartX = Math.round(innerX + 22 + secTxt.width + 10);
        if (lineStartX < innerX + innerW - 10) {
          secLine.lineStyle(1.2, 0xc79e52, 0.55).lineBetween(lineStartX, secY, innerX + innerW - 2, secY);
          secLine.lineStyle(1, 0xffffff, 0.65).lineBetween(lineStartX, secY + 1.3, innerX + innerW - 2, secY + 1.3);
        }

        // ── Danh sách người chơi trong trận ──
        const listStartY = sumBarY + sumBarH + 31;
        players.forEach((p, idx) => {
          const py = listStartY + idx * (pRowH + pGap);
          const pMidY = py + Math.round((pRowH - 2) / 2) + 1;
          const isMe = Number(p.id) === Number(uid);
          const isWinPlayer = Boolean(p.is_winner);

          const pRowTex = getDetailPlayerRowTexture(this, innerW, pRowH, isWinPlayer);
          pushD(
            this.add.image(innerX, py, pRowTex)
              .setOrigin(0, 0)
              .setDisplaySize(innerW, pRowH)
              .setDepth(MD + 2)
          );

          const avHandle = renderAvatarBadge(this, {
            x: innerX + 28,
            y: pMidY,
            size: 35,
            avatarId: p.active_avatar_id || 1,
            depth: MD + 4,
            push: pushD,
            glow: isWinPlayer,
          });
          pushD(avHandle);

          const nameX = innerX + 56;
          const nameY = p.username ? py + 17 : pMidY;
          const nameTxt = pushD(this.add.text(nameX, nameY, p.name || "Người chơi", {
            fontFamily: "Signika",
            fontSize: "14px",
            color: isMe ? "#0a5ca8" : "#3d1f02",
            fontStyle: "bold",
            padding: { top: 3, bottom: 1 },
          }).setOrigin(0, 0.5).setDepth(MD + 5));

          // Chip xanh "BẠN" nhỏ gọn sắc nét thay cho ngoặc đơn thô
          if (isMe) {
            const tagX = Math.round(nameX + nameTxt.width + 7);
            const tagW = 34, tagH = 16;
            const tagG = pushD(this.add.graphics().setDepth(MD + 4));
            tagG.fillStyle(0x1688db, 1).fillRoundedRect(tagX, nameY - tagH / 2, tagW, tagH, 8);
            tagG.lineStyle(1, 0x9be3ff, 0.85).strokeRoundedRect(tagX, nameY - tagH / 2, tagW, tagH, 8);
            pushD(this.add.text(tagX + tagW / 2, nameY, "BẠN", {
              fontFamily: "Signika", fontSize: "9.5px", color: "#ffffff", fontStyle: "bold",
              padding: { top: 2, bottom: 1 },
            }).setOrigin(0.5).setDepth(MD + 5));
          }

          if (p.username) {
            pushD(this.add.text(nameX, py + 34, `ID: ${p.username}`, {
              fontFamily: "Signika", fontSize: "11px", color: "#7d5826",
              padding: { top: 1, bottom: 1 },
            }).setOrigin(0, 0.5).setDepth(MD + 5));
          }

          if (isWinPlayer) {
            attachGameIcon(innerX + innerW - 96, pMidY, "crown", 21, MD + 5, pushD);
          }

          const badgeText = meta.outcome === "draw" ? "Hòa" : isWinPlayer ? "Thắng" : "Thua";
          const badgePal  = meta.outcome === "draw" ? "amber" : isWinPlayer ? "green" : "slate";
          const jbStatus = createJellyBadge(this, {
            text: badgeText,
            palette: badgePal,
            height: 25,
            fontSize: 11.5,
            radius: 7,
            padX: 10,
            minWidth: 68,
            maxWidth: 72,
            x: innerX + innerW - 46,
            y: pMidY,
            originX: 0.5,
            originY: 0.5,
            depth: MD + 5,
          });
          pushD(jbStatus.img);
        });
      };

      const loadingTxt = pushTC(this.add.text(L + PW / 2, CONTENT_Y + CONTENT_H / 2,
        "Đang tải lịch sử trận đấu...", {
        fontFamily: "Signika", fontSize: "15px", color: "#7a5010", fontStyle: "bold",
      }).setOrigin(0.5).setDepth(D + 4));

      if (!uid) { loadingTxt.setText("Vui lòng đăng nhập để xem lịch sử"); return; }

      fetch(`${SERVER_URL}/users/${uid}/history?limit=20`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }).then(r => r.json()).then(data => {
        if (!this._myProfilePanelOpen) return;
        loadingTxt.destroy();

        const history = data.history || [];
        const total = Number(data.total ?? history.length) || 0;
        const wins  = Number(data.wins || 0);
        const losses = Math.max(0, total - wins);
        const rate  = total > 0 ? Math.round((wins / total) * 100) : 0;

        // ── 1. BỘ 3 THẺ THỐNG KÊ 3D SẮC NÉT (TỔNG TRẬN / THÀNH TÍCH / TỶ LỆ THẮNG) ──
        const SUM_H = 58;
        const tileGap = 10;
        const w1 = Math.round((listW - tileGap * 2) * 0.275);
        const w2 = Math.round((listW - tileGap * 2) * 0.345);
        const w3 = listW - tileGap * 2 - w1 - w2;
        const t1X = listX;
        const t2X = t1X + w1 + tileGap;
        const t3X = t2X + w2 + tileGap;
        const tileMidY = CONTENT_Y + Math.round((SUM_H - 3) / 2) + 1;

        // Tile 1: TỔNG TRẬN
        pushTC(
          this.add.image(t1X, CONTENT_Y, getHistStatTileTexture(this, w1, SUM_H, "gold"))
            .setOrigin(0, 0).setDisplaySize(w1, SUM_H).setDepth(D + 3)
        );
        attachGameIcon(t1X + 27, tileMidY, "podium", 21, D + 5, pushTC);
        pushTC(this.add.text(t1X + 52, CONTENT_Y + 16, "TỔNG TRẬN", {
          fontFamily: "Signika", fontSize: "10.5px", color: "#8a5f24", fontStyle: "bold",
          padding: { top: 2, bottom: 1 },
        }).setOrigin(0, 0.5).setDepth(D + 5));
        const totalNumTxt = pushTC(this.add.text(t1X + 52, CONTENT_Y + 37, `${total}`, {
          fontFamily: "Signika", fontSize: "19px", color: "#3d1f02", fontStyle: "bold",
          padding: { top: 2, bottom: 1 },
        }).setOrigin(0, 0.5).setDepth(D + 5));
        pushTC(this.add.text(t1X + 52 + totalNumTxt.width + 5, CONTENT_Y + 39, "trận", {
          fontFamily: "Signika", fontSize: "11.5px", color: "#8a622a", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(D + 5));

        // Tile 2: THÀNH TÍCH (chip Thắng xanh + chip Thua đỏ)
        pushTC(
          this.add.image(t2X, CONTENT_Y, getHistStatTileTexture(this, w2, SUM_H, "green"))
            .setOrigin(0, 0).setDisplaySize(w2, SUM_H).setDepth(D + 3)
        );
        attachGameIcon(t2X + 27, tileMidY, "trophy", 21, D + 5, pushTC);
        pushTC(this.add.text(t2X + 52, CONTENT_Y + 16, "THÀNH TÍCH", {
          fontFamily: "Signika", fontSize: "10.5px", color: "#8a5f24", fontStyle: "bold",
          padding: { top: 2, bottom: 1 },
        }).setOrigin(0, 0.5).setDepth(D + 5));

        const drawMiniChip = (x, cy, label, fillHex, strokeHex, textCol) => {
          const t = pushTC(this.add.text(x + 8, cy, label, {
            fontFamily: "Signika", fontSize: "12px", color: textCol, fontStyle: "bold",
            padding: { top: 2, bottom: 1 },
          }).setOrigin(0, 0.5).setDepth(D + 6));
          const cw = Math.ceil(t.width + 16);
          const ch = 21;
          const cg = pushTC(this.add.graphics().setDepth(D + 5));
          cg.fillStyle(fillHex, 0.96).fillRoundedRect(x, cy - ch / 2, cw, ch, ch / 2);
          cg.lineStyle(1.2, strokeHex, 0.85).strokeRoundedRect(x, cy - ch / 2, cw, ch, ch / 2);
          return cw;
        };
        const chipW1 = drawMiniChip(t2X + 51, CONTENT_Y + 37, `${wins} Thắng`, 0xdff7e6, 0x33b55a, "#147a35");
        drawMiniChip(t2X + 51 + chipW1 + 6, CONTENT_Y + 37, `${losses} Thua`, 0xfde5e3, 0xe05246, "#b82218");

        // Tile 3: TỶ LỆ THẮNG + thanh tiến độ bóng 3D
        pushTC(
          this.add.image(t3X, CONTENT_Y, getHistStatTileTexture(this, w3, SUM_H, "blue"))
            .setOrigin(0, 0).setDisplaySize(w3, SUM_H).setDepth(D + 3)
        );
        attachGameIcon(t3X + 27, tileMidY, "star_ribbon", 22, D + 5, pushTC);
        pushTC(this.add.text(t3X + 52, CONTENT_Y + 17, "TỶ LỆ THẮNG", {
          fontFamily: "Signika", fontSize: "10.5px", color: "#8a5f24", fontStyle: "bold",
          padding: { top: 2, bottom: 1 },
        }).setOrigin(0, 0.5).setDepth(D + 5));
        pushTC(this.add.text(t3X + w3 - 14, CONTENT_Y + 17, `${rate}%`, {
          fontFamily: "Signika", fontSize: "15.5px",
          color: rate >= 60 ? "#147d37" : rate >= 40 ? "#b86b08" : "#c02620",
          fontStyle: "bold",
          padding: { top: 2, bottom: 1 },
        }).setOrigin(1, 0.5).setDepth(D + 5));

        const barX = t3X + 52;
        const barY = CONTENT_Y + 34;
        const barW = Math.max(60, w3 - 66);
        const barH = 10;
        const barG = pushTC(this.add.graphics().setDepth(D + 5));
        barG.fillStyle(0xb5914e, 0.45).fillRoundedRect(barX, barY, barW, barH, barH / 2);
        barG.lineStyle(1, 0x9e7736, 0.55).strokeRoundedRect(barX, barY, barW, barH, barH / 2);
        const fillW = rate > 0 ? Math.max(10, Math.round((barW * rate) / 100)) : 0;
        if (fillW > 0) {
          const cTop = rate >= 60 ? 0x52e674 : rate >= 40 ? 0xffcc3d : 0xff756b;
          const cBot = rate >= 60 ? 0x169c40 : rate >= 40 ? 0xd97d0b : 0xc9261e;
          barG.fillGradientStyle(cTop, cTop, cBot, cBot, 1).fillRoundedRect(barX, barY, fillW, barH, barH / 2);
          barG.fillStyle(0xffffff, 0.42).fillRoundedRect(barX + 3, barY + 1.5, Math.max(4, fillW - 6), 3, 1.5);
        }

        // ── 2. KHAY LÕM CHỨA DANH SÁCH TRẬN ĐẤU GỌN THOÁNG ──────────
        const FOOT_H = 24;
        const LIST_TOP = CONTENT_Y + SUM_H + 10;
        const LIST_H = CONTENT_H - SUM_H - FOOT_H - 18;
        drawRecessedInfoTray(this, pushTC, listX + listW / 2, LIST_TOP, listW, LIST_H, 14).setDepth(D + 2);

        if (history.length === 0) {
          const emptyCY = LIST_TOP + LIST_H / 2;
          const empG = pushTC(this.add.graphics().setDepth(D + 3));
          empG.fillStyle(0xf5e2b0, 0.9).fillCircle(L + PW / 2, emptyCY - 22, 28);
          empG.lineStyle(2, 0xd4a442, 0.85).strokeCircle(L + PW / 2, emptyCY - 22, 28);
          attachGameIcon(L + PW / 2, emptyCY - 22, "trophy", 34, D + 4, pushTC, 0.92);
          pushTC(this.add.text(L + PW / 2, emptyCY + 18, "Chưa có lịch sử trận đấu nào", {
            fontFamily: "Signika", fontSize: "15.5px", color: "#5c3409", fontStyle: "bold",
            padding: { top: 3, bottom: 1 },
          }).setOrigin(0.5).setDepth(D + 4));
          pushTC(this.add.text(L + PW / 2, emptyCY + 38, "Hãy vào Đấu Trường để bắt đầu ván cờ đầu tiên!", {
            fontFamily: "Signika", fontSize: "12.5px", color: "#8c6530",
          }).setOrigin(0.5).setDepth(D + 4));
          return;
        }

        const modeMap = {
          solo_2:   "Solo 2 người",
          solo_3:   "Solo 3 người",
          solo_4:   "Solo 4 người",
          team_2v2: "Đấu Team 2v2",
        };

        const CARD_PAD = 9;
        const CARD_W = listW - CARD_PAD * 2;
        const CARD_H = 54;
        const CARD_GAP = 8;
        const pageSize = Math.max(1, Math.floor((LIST_H - CARD_PAD * 2 + CARD_GAP) / (CARD_H + CARD_GAP)));
        const totalPages = Math.max(1, Math.ceil(history.length / pageSize));
        let curPage = 0;

        let pageObjs = [];
        const clearPageObjs = () => {
          pageObjs.forEach((o) => { try { o?.destroy?.(); } catch {} });
          pageObjs = [];
        };
        tabContent.push({ destroy: clearPageObjs });

        const renderPage = () => {
          clearPageObjs();
          const pushP = (o) => { pageObjs.push(o); return o; };
          const slice = history.slice(curPage * pageSize, (curPage + 1) * pageSize);

          slice.forEach((row, idx) => {
            const cx = listX + CARD_PAD;
            const cy = LIST_TOP + CARD_PAD + idx * (CARD_H + CARD_GAP);
            const midY = Math.round(cy + (CARD_H - 3) / 2) + 1;

            const isTeamMode = row.match_mode === "team_2v2";
            let isWin = false;
            if (isTeamMode && row.winner_team_ids) {
              try {
                const winnerIds = Array.isArray(row.winner_team_ids) ? row.winner_team_ids : JSON.parse(row.winner_team_ids);
                isWin = winnerIds.includes(Number(uid));
              } catch {
                isWin = Number(row.winner_id) === Number(uid);
              }
            } else {
              isWin = Number(row.winner_id) === Number(uid);
            }

            const draw = Number(row.winner_id) === 0;
            const outcome = draw ? "draw" : isWin ? "win" : "loss";
            const resultLabel = draw ? "Hòa" : isWin ? "Thắng" : "Thua";
            const playersArr = Array.isArray(row.players) ? row.players : [];
            const pCount = playersArr.length;
            const mode = modeMap[row.match_mode] || (pCount >= 2 ? `Solo ${pCount} người` : "Tự do");
            const bet  = row.bet_ecoin >= 1000
              ? (row.bet_ecoin / 1000).toFixed(row.bet_ecoin % 1000 === 0 ? 0 : 1) + "K"
              : String(row.bet_ecoin || 0);
            const delta = draw ? "0" : isWin
              ? `+${row.win_amount >= 1000 ? (row.win_amount / 1000).toFixed(1) + "K" : row.win_amount}`
              : `-${bet}`;
            const date = new Date(row.played_at).toLocaleDateString("vi-VN", {
              day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
            });

            const normTex = getHistoryCardTexture(this, CARD_W, CARD_H, outcome, false);
            const hovTex  = getHistoryCardTexture(this, CARD_W, CARD_H, outcome, true);
            const cardImg = pushP(
              this.add.image(cx, cy, normTex).setOrigin(0, 0).setDisplaySize(CARD_W, CARD_H).setDepth(D + 3)
            );

            // 1) Huy hiệu Jelly 3D chuẩn game bên trái (Thắng / Thua / Hòa)
            const statusBadge = createJellyBadge(this, {
              text: resultLabel,
              palette: outcome === "win" ? "green" : outcome === "draw" ? "amber" : "red",
              height: 27,
              fontSize: 12,
              radius: 8,
              padX: 11,
              minWidth: 74,
              maxWidth: 74,
              x: cx + 52,
              y: midY,
              originX: 0.5,
              originY: 0.5,
              depth: D + 5,
            });
            pushP(statusBadge.img);

            // 2) Thông tin 2 dòng sắc nét: Chế độ + chip Cược | Đồng hồ + Thời gian + Đối thủ
            const infoX = cx + 102;
            const modeTxt = pushP(this.add.text(infoX, cy + 16, mode, {
              fontFamily: "Signika", fontSize: "14.5px", color: "#3d1f02", fontStyle: "bold",
              padding: { top: 3, bottom: 1 },
            }).setOrigin(0, 0.5).setDepth(D + 5));

            // Chip mức cược vàng ấm tinh tế
            const betChipX = Math.round(infoX + modeTxt.width + 9);
            const betChipTxt = pushP(this.add.text(betChipX + 8, cy + 16, `Cược ${bet}`, {
              fontFamily: "Signika", fontSize: "11.5px", color: "#7a4908", fontStyle: "bold",
              padding: { top: 2, bottom: 1 },
            }).setOrigin(0, 0.5).setDepth(D + 6));
            const betChipW = Math.ceil(betChipTxt.width + 16);
            const betChipG = pushP(this.add.graphics().setDepth(D + 5));
            betChipG.fillStyle(0xf5e1ad, 0.95).fillRoundedRect(betChipX, cy + 16 - 9.5, betChipW, 19, 9.5);
            betChipG.lineStyle(1, 0xcba14a, 0.8).strokeRoundedRect(betChipX, cy + 16 - 9.5, betChipW, 19, 9.5);

            // Dòng dưới: icon đồng hồ + ngày giờ + tên đối thủ (nếu 2 người) hoặc số người chơi
            attachGameIcon(infoX + 6, cy + 36, "clock", 13, D + 5, pushP, 0.85);
            const opponent = pCount === 2 ? playersArr.find(p => Number(p.id) !== Number(uid)) : null;
            const peerLabel = opponent?.name ? `vs ${opponent.name}` : (pCount > 0 ? `${pCount} người chơi` : "");
            const subStr = peerLabel ? `${date}   ·   ${peerLabel}` : date;
            pushP(this.add.text(infoX + 16, cy + 36, subStr, {
              fontFamily: "Signika", fontSize: "11.5px", color: "#876130", fontStyle: "bold",
              padding: { top: 1, bottom: 1 },
            }).setOrigin(0, 0.5).setDepth(D + 5));

            // 3) Pill biến động Ecoin gọn đẹp (nền màu trạng thái dịu + icon xu + số đậm)
            const deltaRightX = cx + CARD_W - 100;
            const deltaColor = outcome === "win" ? "#147a35" : outcome === "draw" ? "#8f5908" : "#c02620";
            const deltaTxt = pushP(this.add.text(deltaRightX - 9, midY, delta, {
              fontFamily: "Signika", fontSize: "14px", color: deltaColor, fontStyle: "bold",
              padding: { top: 2, bottom: 1 },
            }).setOrigin(1, 0.5).setDepth(D + 6));
            const hasCoinTex = this.textures.exists("coin");
            const dpW = Math.max(76, Math.ceil(deltaTxt.width + (hasCoinTex ? 36 : 20)));
            const dpH = 26;
            const dpX = deltaRightX - dpW;
            const dpY = midY - dpH / 2;
            const dpG = pushP(this.add.graphics().setDepth(D + 5));
            const dpFill = outcome === "win" ? 0xe1f8e7 : outcome === "draw" ? 0xfef3d4 : 0xfde6e4;
            const dpStroke = outcome === "win" ? 0x39b860 : outcome === "draw" ? 0xde9c26 : 0xe3584f;
            dpG.fillStyle(dpFill, 0.96).fillRoundedRect(dpX, dpY, dpW, dpH, dpH / 2);
            dpG.lineStyle(1.3, dpStroke, 0.78).strokeRoundedRect(dpX, dpY, dpW, dpH, dpH / 2);
            if (hasCoinTex) {
              pushP(this.add.image(dpX + 15, midY, "coin").setDisplaySize(16, 16).setDepth(D + 6));
            }

            // 4) Nút Jelly "Chi tiết" đồng bộ phong cách game ở góc phải
            const detNormal = createJellyBadge(this, {
              text: "Chi tiết",
              palette: "amber",
              height: 27,
              fontSize: 11.5,
              radius: 8,
              padX: 11,
              minWidth: 74,
              maxWidth: 74,
              x: cx + CARD_W - 49,
              y: midY,
              originX: 0.5,
              originY: 0.5,
              depth: D + 5,
            });
            const detHover = createJellyBadge(this, {
              text: "Chi tiết",
              palette: "blue",
              height: 27,
              fontSize: 11.5,
              radius: 8,
              padX: 11,
              minWidth: 74,
              maxWidth: 74,
              x: cx + CARD_W - 49,
              y: midY,
              originX: 0.5,
              originY: 0.5,
              depth: D + 5,
            });
            detHover.img.setVisible(false);
            pushP(detNormal.img);
            pushP(detHover.img);

            const rowZone = pushP(this.add.zone(cx + CARD_W / 2, midY, CARD_W, CARD_H)
              .setInteractive({ cursor: "pointer" }).setDepth(D + 7));
            rowZone.on("pointerover", () => {
              cardImg.setTexture(hovTex);
              detNormal.img.setVisible(false);
              detHover.img.setVisible(true);
            });
            rowZone.on("pointerout", () => {
              cardImg.setTexture(normTex);
              detHover.img.setVisible(false);
              detNormal.img.setVisible(true);
            });
            rowZone.on("pointerup", () => {
              playTabSound(this);
              openMatchDetail(row, { mode, bet, isWin, outcome, delta, date });
            });
          });

          // Thanh chân gọn nhẹ: gợi ý + phân trang
          const footY = LIST_TOP + LIST_H + 5 + FOOT_H / 2;
          pushP(this.add.text(listX + 4, footY, "Bấm vào trận để xem đối thủ & chi tiết", {
            fontFamily: "Signika", fontSize: "11.5px", color: "#7a5422", fontStyle: "bold",
          }).setOrigin(0, 0.5).setDepth(D + 5));

          if (totalPages > 1) {
            const mkPagerBtn = (bx, label, disabled, onClick) => {
              const pb = createJellyBadge(this, {
                text: label,
                palette: disabled ? "slate" : "blue",
                height: 22,
                fontSize: 13,
                radius: 6,
                padX: 8,
                minWidth: 28,
                maxWidth: 28,
                x: bx,
                y: footY,
                originX: 0.5,
                originY: 0.5,
                depth: D + 5,
              });
              pb.img.setAlpha(disabled ? 0.55 : 1);
              pushP(pb.img);
              if (!disabled) {
                pushP(this.add.zone(bx, footY, 32, 26).setInteractive({ cursor: "pointer" }).setDepth(D + 6))
                  .on("pointerup", () => { playTabSound(this); onClick(); });
              }
            };
            mkPagerBtn(listX + listW - 90, "‹", curPage <= 0, () => { curPage--; renderPage(); });
            pushP(this.add.text(listX + listW - 52, footY, `${curPage + 1} / ${totalPages}`, {
              fontFamily: "Signika", fontSize: "12px", color: "#4a2400", fontStyle: "bold",
            }).setOrigin(0.5).setDepth(D + 5));
            mkPagerBtn(listX + listW - 16, "›", curPage >= totalPages - 1, () => { curPage++; renderPage(); });
          } else {
            pushP(this.add.text(listX + listW - 4, footY, `${history.length} trận gần nhất`, {
              fontFamily: "Signika", fontSize: "11.5px", color: "#7a5422", fontStyle: "bold",
            }).setOrigin(1, 0.5).setDepth(D + 5));
          }
        };

        renderPage();
      }).catch(() => {
        if (!this._myProfilePanelOpen) return;
        loadingTxt.setText("Không tải được lịch sử");
      });
    };

    // ── TAB 2: CHỌN & THIẾT LẬP AVATAR (50 AVATARS 96x96) ─────────
    const renderAvatarTab = () => {
      const boxX = L + PAD;
      const boxY = CONTENT_Y;
      const boxW = PW - PAD * 2;
      const boxH = CONTENT_H;

      const avTray = drawRecessedInfoTray(this, (o) => { tabContent.push(o); return o; }, boxX + boxW / 2, boxY, boxW, boxH, 13);
      avTray.setDepth(D + 3);

      const canvas = this.game?.canvas;
      const rect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width, height };
      const sx = rect.width / width;
      const sy = rect.height / height;

      const wrap = document.createElement("div");
      wrap.style.cssText = `
        position: fixed;
        left: ${rect.left + (boxX + 6) * sx}px;
        top: ${rect.top + (boxY + 6) * sy}px;
        width: ${(boxW - 12) * sx}px;
        height: ${(boxH - 12) * sy}px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        z-index: 99980;
        font-family: Signika, system-ui, sans-serif;
        box-sizing: border-box;
      `;

      const statusBar = document.createElement("div");
      statusBar.style.cssText = `
        display: flex; align-items: center; justify-content: space-between;
        padding: 4px 8px; border-radius: 7px;
        background: rgba(138, 90, 24, 0.16); color: #4a2500;
        font-size: 12px; font-weight: 700; flex-shrink: 0;
      `;
      statusBar.innerHTML = `<span>Đang tải bộ sưu tập Avatar...</span>`;
      wrap.appendChild(statusBar);

      const innerW = Math.max(240, (boxW - 12) * sx);
      const cols = 6;
      const cellGap = 8;
      const cellSize = Math.max(48, Math.floor((innerW - 24 - cellGap * (cols - 1)) / cols));

      const grid = document.createElement("div");
      grid.style.cssText = `
        flex: 1; overflow-y: auto; overflow-x: hidden; padding: 6px;
        display: grid;
        grid-template-columns: repeat(${cols}, ${cellSize}px);
        grid-auto-rows: ${cellSize}px;
        gap: ${cellGap}px;
        justify-content: center;
        align-content: start;
      `;
      wrap.appendChild(grid);
      document.body.appendChild(wrap);
      avatarDomEl = wrap;

      const renderAvatarGrid = (avatars, ownedIds, activeAvId) => {
        if (!avatarDomEl || !this._myProfilePanelOpen) return;
        const list35 = (avatars || []).filter(av => Number(av.id) >= 1 && Number(av.id) <= 35);
        const ownedSet = new Set(ownedIds.map(Number).filter(id => id >= 1 && id <= 35));
        ownedSet.add(1);
        const shopBtnImg = getCandyButtonDataURL(this, { w: 96, h: 28, label: "Mua thêm", variant: "orange", fontSize: 13 });
        statusBar.innerHTML = `
          <span>Đã sở hữu: <b>${ownedSet.size}/${list35.length}</b> • Chọn avatar đã mở khóa để trang bị</span>
          <button type="button" id="goAvatarShopBtn" style="padding:0;border:none;background:transparent;cursor:pointer;margin:-12px -10px -12px 0;line-height:0;transition:transform .09s ease, filter .09s ease;"><img src="${shopBtnImg.url}" width="${shopBtnImg.displayW}" height="${shopBtnImg.displayH}" style="display:block;pointer-events:none;" /></button>
        `;
        const shopBtnEl = statusBar.querySelector("#goAvatarShopBtn");
        shopBtnEl.onmouseenter = () => { shopBtnEl.style.transform = "translateY(-1.5px)"; shopBtnEl.style.filter = "brightness(1.08)"; };
        shopBtnEl.onmouseleave = () => { shopBtnEl.style.transform = ""; shopBtnEl.style.filter = ""; };
        shopBtnEl.onclick = () => {
          closeAll();
          this.scene.start("ShopScene");
        };

        const AV_TIER_GLOW = {
          "S+": {
            grad: "linear-gradient(135deg, #ffe580 0%, #ff9d00 50%, #d95d00 100%)",
            glow: "rgba(255, 160, 20, 0.56)",
            lockGlow: "rgba(255, 160, 20, 0.28)",
          },
          "S": {
            grad: "linear-gradient(135deg, #f0abfc 0%, #b522ef 50%, #7e12c2 100%)",
            glow: "rgba(192, 84, 255, 0.52)",
            lockGlow: "rgba(192, 84, 255, 0.26)",
          },
          "A": {
            grad: "linear-gradient(135deg, #9eeeff 0%, #26b6ff 50%, #006ee6 100%)",
            glow: "rgba(38, 182, 255, 0.56)",
            lockGlow: "rgba(38, 182, 255, 0.28)",
          },
          "B": {
            grad: "linear-gradient(135deg, #bef264 0%, #4ade80 50%, #16a34a 100%)",
            glow: "rgba(74, 222, 128, 0.52)",
            lockGlow: "rgba(74, 222, 128, 0.26)",
          },
        };

        grid.innerHTML = "";
        list35.forEach((av) => {
          const isOwned  = av.id === 1 || ownedSet.has(Number(av.id));
          const isActive = Number(activeAvId) === Number(av.id);
          const tier     = getItemRarityTier({ type: "avatar", price: av.price_ecoin });
          const tg       = AV_TIER_GLOW[tier] || AV_TIER_GLOW.B;

          const cell = document.createElement("button");
          cell.type = "button";
          cell.title = isOwned
            ? `${av.name} (${isActive ? "Đang dùng" : "Bấm để chọn"})`
            : `${av.name} — Chưa sở hữu (${Number(av.price_ecoin).toLocaleString("vi-VN")} Ecoin)`;

          // Mẫu 1 tĩnh (không chạy): viền gradient mỏng theo màu hạng + hào quang mờ xung quanh
          const glowShadow = isActive
            ? `0 0 11px 2px ${tg.glow}, 0 0 0 1px rgba(255,255,255,0.65) inset, 0 3px 8px rgba(0,0,0,0.28)`
            : isOwned
              ? `0 0 8px 1px ${tg.glow}, 0 2px 5px rgba(0,0,0,0.22)`
              : `0 0 6px 0.5px ${tg.lockGlow}, 0 2px 4px rgba(0,0,0,0.20)`;

          cell.style.cssText = `
            position: relative; width: ${cellSize}px; height: ${cellSize}px;
            padding: 2.5px; margin: 0; box-sizing: border-box;
            border-radius: 13px; overflow: visible; cursor: pointer;
            border: none;
            background: ${tg.grad};
            box-shadow: ${glowShadow};
            transition: transform 0.12s ease, box-shadow 0.12s ease;
          `;

          const inner = document.createElement("div");
          inner.style.cssText = `
            position: relative; width: 100%; height: 100%;
            border-radius: 10.5px; overflow: hidden;
            background: #1a2433;
            box-shadow: inset 0 0 0 1px rgba(255,255,255,${isOwned ? "0.65" : "0.28"});
          `;

          const img = document.createElement("img");
          img.src = `/assets/gameplay/avatars/PNG/avatar_${String(av.id).padStart(2, "0")}.png`;
          img.alt = av.name;
          img.loading = "lazy";
          img.style.cssText = `
            width: 100%; height: 100%; object-fit: cover; display: block;
            ${isOwned ? "" : "filter: grayscale(0.28) brightness(0.62);"}
          `;
          inner.appendChild(img);

          if (!isOwned) {
            const lockMask = document.createElement("div");
            lockMask.style.cssText = `
              position: absolute; inset: 0;
              background: rgba(10, 14, 24, 0.44);
              display: flex; align-items: center; justify-content: center;
            `;
            const lockIcon = document.createElement("img");
            lockIcon.src = "/assets/ui/shared/lock.png";
            lockIcon.alt = "Chưa sở hữu";
            lockIcon.style.cssText = `
              width: 30px; height: 30px; object-fit: contain; display: block;
              pointer-events: none;
              filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.7));
            `;
            lockMask.appendChild(lockIcon);
            inner.appendChild(lockMask);
          }

          cell.appendChild(inner);

          if (isOwned && isActive) {
            const ribbon = document.createElement("img");
            ribbon.src = getGlassCornerRibbonDataURL({ variant: "used", size: 68, cornerRadius: 11 });
            ribbon.alt = "Đã dùng";
            ribbon.style.cssText = `
              position: absolute; top: 0; left: 0;
              width: 64%; height: 64%; object-fit: contain;
              pointer-events: none; z-index: 3;
            `;
            cell.appendChild(ribbon);
          }

          cell.onmouseenter = () => { cell.style.transform = "scale(1.06)"; };
          cell.onmouseleave = () => { cell.style.transform = "scale(1)"; };
          cell.onclick = async () => {
            if (!isOwned) {
              statusBar.querySelector("span").innerHTML =
                `<b>${av.name}</b> chưa sở hữu (${Number(av.price_ecoin).toLocaleString("vi-VN")} Ecoin) — bấm <b>Mua thêm</b>!`;
              return;
            }
            if (isActive) return;
            try {
              const r = await fetch(`${SERVER_URL}/users/${uid}/avatars/active`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ avatar_id: av.id }),
              });
              const j = await r.json();
              if (j.success) {
                if (this.player?.user) {
                  this.player.user.active_avatar_id = av.id;
                  setPlayerData(this, this.player);
                }
                if (pd?.user) pd.user.active_avatar_id = av.id;
                this._refreshLobbyAvatar?.(av.id);
                renderAvatarGrid(avatars, ownedIds, av.id);
                statusBar.querySelector("span").innerHTML = `Đã đổi sang <b>${av.name}</b>!`;
              }
            } catch (_) {
              statusBar.querySelector("span").textContent = "Lỗi kết nối khi đổi avatar";
            }
          };
          grid.appendChild(cell);
        });
      };

      fetch(`${SERVER_URL}/users/${uid}/avatars`)
        .then(r => r.json())
        .then(data => {
          if (!data?.success) {
            statusBar.innerHTML = `<span>❌ Không tải được danh sách avatar</span>`;
            return;
          }
          renderAvatarGrid(data.avatars || [], data.owned_ids || [1], data.active_avatar_id || 1);
        })
        .catch(() => {
          if (statusBar) statusBar.innerHTML = `<span>❌ Lỗi kết nối server</span>`;
        });
    };

    const renderContent = () => {
      clearContent();
      if (activeTab === 0)      renderInfoTab();
      else if (activeTab === 1) renderAvatarTab();
      else                      renderHistoryTab();
    };

    drawTabs();
    renderContent();

    objs.forEach(o => { try { o?.setAlpha?.(0); } catch(e){} });
    this.tweens.add({
      targets: objs.filter(o => o?.setAlpha),
      alpha: 1, duration: 200, ease: "Power2.easeOut",
    });
  }
};
