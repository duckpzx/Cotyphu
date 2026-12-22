import { drawCandyStripedFrame, drawCreamBoxPanel } from "../../utils/creamPanel.js";
import { createCandyPillButton, getCandyPillBgTexture } from "../../utils/candyButton.js";
import { FOREST_HAMMERS, FOREST_HOUSES, FOREST_STAKES, FOREST_STRIKE_SECONDS } from "../../shared/forestDuelRules.js";
import { addForestHammer, addForestOrb, drawForestStone, FOREST_TEXTURE } from "./ForestDuelArt.js";

const money = amount => Number(amount).toLocaleString("vi-VN");

function previewTexture(scene, w, h) {
  const key = `forest_duel_preview_v3_${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const source = scene.textures.get(FOREST_TEXTURE).getSourceImage();
  const scale = Math.max(w / source.width, h / source.height);
  const texture = scene.textures.createCanvas(key, w * 2, h * 2);
  const ctx = texture.getContext();
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 14);
  ctx.clip();
  ctx.drawImage(source, (w - source.width * scale) / 2, (h - source.height * scale) * 0.48,
    source.width * scale, source.height * scale);

  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0.00, "rgba(4, 24, 34, 0.72)");
  shade.addColorStop(0.30, "rgba(6, 30, 38, 0.12)");
  shade.addColorStop(0.76, "rgba(6, 28, 36, 0.16)");
  shade.addColorStop(1.00, "rgba(3, 18, 28, 0.56)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  // Dải ribbon gradient mờ 2 đầu cho tiêu đề RỪNG TINH CẦU
  const rbY = 12, rbH = 34;
  const rbGrad = ctx.createLinearGradient(14, 0, w - 14, 0);
  rbGrad.addColorStop(0.00, "rgba(4, 28, 48, 0)");
  rbGrad.addColorStop(0.22, "rgba(6, 38, 66, 0.76)");
  rbGrad.addColorStop(0.50, "rgba(10, 58, 92, 0.86)");
  rbGrad.addColorStop(0.78, "rgba(6, 38, 66, 0.76)");
  rbGrad.addColorStop(1.00, "rgba(4, 28, 48, 0)");
  ctx.fillStyle = rbGrad;
  ctx.fillRect(14, rbY, w - 28, rbH);

  const lineGrad = ctx.createLinearGradient(22, 0, w - 22, 0);
  lineGrad.addColorStop(0.00, "rgba(116, 242, 232, 0)");
  lineGrad.addColorStop(0.30, "rgba(116, 242, 232, 0.68)");
  lineGrad.addColorStop(0.50, "rgba(255, 244, 190, 0.90)");
  lineGrad.addColorStop(0.70, "rgba(116, 242, 232, 0.68)");
  lineGrad.addColorStop(1.00, "rgba(116, 242, 232, 0)");
  ctx.fillStyle = lineGrad;
  ctx.fillRect(22, rbY, w - 44, 1.2);
  ctx.fillRect(22, rbY + rbH - 1.2, w - 44, 1.2);

  texture.refresh();
  return key;
}

/**
 * Thẻ giới thiệu lối chơi (Xây Ẩn / Đoán Phá) với vùng nền tối-phát sáng mềm bên trái
 * giúp Tinh Cầu xanh và Búa Hoàng Kim hiện lên sắc nét, nổi bật, không bị chìm trên nền kem.
 */
function buildFeatureCardTex(scene, w, h, accent = "cyan") {
  const rw = Math.round(w), rh = Math.round(h);
  const key = `forest_lobby_feature_v3_${accent}_${rw}x${rh}`;
  if (scene.textures.exists(key)) return key;

  const DPR = 2;
  const tex = scene.textures.createCanvas(key, rw * DPR, rh * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const r = 12;
  const isCyan = accent === "cyan";

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(1, 1, rw - 2, rh - 2, r);
  ctx.clip();

  // Nền giấy kem ấm bên phải
  const bg = ctx.createLinearGradient(0, 0, rw, 0);
  bg.addColorStop(0.00, isCyan ? "#0c3456" : "#4f2108");
  bg.addColorStop(0.22, isCyan ? "#165078" : "#7c3710");
  bg.addColorStop(0.36, isCyan ? "#e5f6f7" : "#fdf0d5");
  bg.addColorStop(0.68, "#fff9ea");
  bg.addColorStop(1.00, "#f5e4bf");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, rw, rh);

  // Vầng sáng phát ra từ sau vật phẩm ở khung trái (tạo chiều sâu 3D mềm, không bo khung cứng)
  const artCX = 38, artCY = rh / 2;
  const glow = ctx.createRadialGradient(artCX, artCY, 3, artCX, artCY, 46);
  if (isCyan) {
    glow.addColorStop(0.00, "rgba(104, 240, 255, 0.58)");
    glow.addColorStop(0.55, "rgba(28, 162, 232, 0.22)");
    glow.addColorStop(1.00, "rgba(28, 162, 232, 0)");
  } else {
    glow.addColorStop(0.00, "rgba(255, 212, 92, 0.54)");
    glow.addColorStop(0.55, "rgba(235, 132, 28, 0.22)");
    glow.addColorStop(1.00, "rgba(235, 132, 28, 0)");
  }
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 100, rh);

  // Dải chuyển chéo mượt giữa nền tối tôn vật phẩm và nền kem chứa chữ
  const diag = ctx.createLinearGradient(58, 0, 108, 0);
  diag.addColorStop(0.0, isCyan ? "rgba(12, 54, 86, 0.65)" : "rgba(86, 36, 10, 0.62)");
  diag.addColorStop(0.55, isCyan ? "rgba(229, 246, 247, 0.72)" : "rgba(253, 240, 213, 0.72)");
  diag.addColorStop(1.0, "rgba(255, 249, 234, 0)");
  ctx.fillStyle = diag;
  ctx.fillRect(58, 0, 52, rh);

  // Bóng kính mảnh mép trên
  const shine = ctx.createLinearGradient(0, 1, 0, rh * 0.42);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.34)");
  shine.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = shine;
  ctx.fillRect(1, 1, rw - 2, rh * 0.42);
  ctx.restore();

  // Viền tinh tế theo tông màu
  ctx.strokeStyle = isCyan ? "rgba(32, 148, 178, 0.46)" : "rgba(196, 124, 34, 0.48)";
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.roundRect(1, 1, rw - 2, rh - 2, r);
  ctx.stroke();

  tex.refresh();
  return key;
}

/**
 * Sân khấu đối đầu 1v1 hợp nhất (Xanh Lam vs Đỏ Tím) chia chéo bằng tia sét năng lượng ngay sau icon VS (HiDPI 2x).
 */
function buildVsClashBannerTex(scene, w, h, waiting = false) {
  const rw = Math.round(w), rh = Math.round(h);
  const key = `forest_vs_clash_stage_v3_${waiting ? 1 : 0}_${rw}x${rh}`;
  if (scene.textures.exists(key)) return key;

  const DPR = 2;
  const tex = scene.textures.createCanvas(key, rw * DPR, rh * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const r = 15;
  const midX = rw / 2;
  const slant = 16;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, rw - 3, rh - 3, r);
  ctx.clip();

  // 1) Nửa trái — Phe Xanh (Royal Sapphire -> Electric Cyan)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(midX + slant, 0);
  ctx.lineTo(midX - slant, rh);
  ctx.lineTo(0, rh);
  ctx.closePath();
  ctx.clip();

  const leftBg = ctx.createLinearGradient(0, 0, midX + slant, rh);
  leftBg.addColorStop(0.00, "#0b3d7a");
  leftBg.addColorStop(0.50, "#0e58a8");
  leftBg.addColorStop(1.00, "#062552");
  ctx.fillStyle = leftBg;
  ctx.fillRect(0, 0, midX + slant + 2, rh);

  // Quầng sáng xanh băng sau Avatar bạn
  const lGlow = ctx.createRadialGradient(48, rh / 2, 6, 48, rh / 2, 84);
  lGlow.addColorStop(0.0, "rgba(72, 224, 255, 0.48)");
  lGlow.addColorStop(0.6, "rgba(18, 134, 232, 0.16)");
  lGlow.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = lGlow;
  ctx.fillRect(0, 0, midX + slant, rh);

  // Vệt tia tốc độ năng lượng chéo bên trái
  ctx.fillStyle = "rgba(140, 232, 255, 0.08)";
  for (let i = 0; i < 3; i++) {
    const sx = 95 + i * 52;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 18, 0);
    ctx.lineTo(sx - 12, rh);
    ctx.lineTo(sx - 30, rh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 2) Nửa phải — Phe Đỏ/Tím (Royal Violet -> Crimson Rose, đồng bộ Tinh Cầu Đỏ)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(midX + slant, 0);
  ctx.lineTo(rw, 0);
  ctx.lineTo(rw, rh);
  ctx.lineTo(midX - slant, rh);
  ctx.closePath();
  ctx.clip();

  const rightBg = ctx.createLinearGradient(midX - slant, 0, rw, rh);
  if (waiting) {
    rightBg.addColorStop(0.00, "#5e1856");
    rightBg.addColorStop(0.52, "#7d1c58");
    rightBg.addColorStop(1.00, "#2f0e3d");
  } else {
    rightBg.addColorStop(0.00, "#461b54");
    rightBg.addColorStop(0.52, "#5c2052");
    rightBg.addColorStop(1.00, "#281138");
  }
  ctx.fillStyle = rightBg;
  ctx.fillRect(midX - slant - 2, 0, rw - (midX - slant) + 4, rh);

  // Quầng sáng đỏ-hồng sau vị trí Đối Thủ
  const rGlow = ctx.createRadialGradient(rw - 48, rh / 2, 6, rw - 48, rh / 2, 84);
  rGlow.addColorStop(0.0, waiting ? "rgba(255, 112, 166, 0.52)" : "rgba(244, 114, 182, 0.36)");
  rGlow.addColorStop(0.6, "rgba(180, 48, 128, 0.14)");
  rGlow.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = rGlow;
  ctx.fillRect(midX - slant, 0, rw - (midX - slant), rh);

  // Vệt tia tốc độ năng lượng chéo bên phải
  ctx.fillStyle = "rgba(255, 180, 220, 0.075)";
  for (let i = 0; i < 3; i++) {
    const sx = midX + 36 + i * 52;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 18, 0);
    ctx.lineTo(sx - 12, rh);
    ctx.lineTo(sx - 30, rh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3) Tia năng lượng va chạm chạy chéo ngay giữa 2 phe (sau icon VS)
  ctx.save();
  ctx.shadowColor = "#ffd866";
  ctx.shadowBlur = 10;
  const seam = ctx.createLinearGradient(midX + slant, 0, midX - slant, rh);
  seam.addColorStop(0.00, "rgba(104, 240, 255, 0.95)");
  seam.addColorStop(0.50, "#fff8cf");
  seam.addColorStop(1.00, "rgba(255, 118, 168, 0.95)");
  ctx.strokeStyle = seam;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(midX + slant, -2);
  ctx.lineTo(midX - slant, rh + 2);
  ctx.stroke();
  ctx.restore();

  // 4) Quầng sáng bùng nổ trung tâm ngay sau nút VS
  const clash = ctx.createRadialGradient(midX, rh / 2, 4, midX, rh / 2, 68);
  clash.addColorStop(0.00, "rgba(255, 245, 185, 0.56)");
  clash.addColorStop(0.45, "rgba(148, 122, 255, 0.24)");
  clash.addColorStop(1.00, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = clash;
  ctx.fillRect(midX - 72, 0, 144, rh);

  // Bóng kính cong nhẹ nửa trên toàn sân khấu
  const topGloss = ctx.createLinearGradient(0, 1, 0, rh * 0.44);
  topGloss.addColorStop(0, "rgba(255, 255, 255, 0.18)");
  topGloss.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = topGloss;
  ctx.fillRect(1, 1, rw - 2, rh * 0.44);
  ctx.restore();

  // 5) Viền kim loại chuyển sắc Xanh Băng -> Vàng Kim -> Hồng Tím bao quanh sân khấu
  const rim = ctx.createLinearGradient(0, 0, rw, 0);
  rim.addColorStop(0.00, "#7ae8ff");
  rim.addColorStop(0.45, "#42b6f5");
  rim.addColorStop(0.50, "#ffe58f");
  rim.addColorStop(0.55, "#f472b6");
  rim.addColorStop(1.00, "#f9a8d4");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, rw - 3, rh - 3, r);
  ctx.stroke();

  tex.refresh();
  return key;
}

function buildVsFlareTex(scene) {
  const key = "forest_vs_center_flare_v1";
  if (scene.textures.exists(key)) return key;
  const S = 124;
  const tex = scene.textures.createCanvas(key, S * 2, S * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  const c = S / 2;
  const rg = ctx.createRadialGradient(c, c, 4, c, c, c);
  rg.addColorStop(0.00, "rgba(255, 252, 224, 0.92)");
  rg.addColorStop(0.32, "rgba(255, 210, 88, 0.48)");
  rg.addColorStop(0.68, "rgba(96, 195, 255, 0.18)");
  rg.addColorStop(1.00, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  tex.refresh();
  return key;
}

function buildRewardTrayTex(scene, w, h) {
  const rw = Math.round(w), rh = Math.round(h);
  const key = `forest_lobby_reward_v4_${rw}x${rh}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, rw * 2, rh * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const r = 13;

  // Bóng thả nhẹ tạo độ nổi 3D trên nền giấy kem
  ctx.save();
  ctx.shadowColor = "rgba(32, 20, 4, 0.24)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.roundRect(2, 2, rw - 4, rh - 4, r);
  ctx.fillStyle = "#083d2e";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(2, 2, rw - 4, rh - 4, r);
  ctx.clip();

  // Nền kính ngọc lục bảo sang trọng chuyển sắc sâu
  const bg = ctx.createLinearGradient(0, 0, rw, rh);
  bg.addColorStop(0.00, "#0b5c44");
  bg.addColorStop(0.45, "#0e7555");
  bg.addColorStop(1.00, "#083e31");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, rw, rh);

  // Vầng sáng vàng kim ấm tỏa ra phía sau đồng Ecoin bên trái
  const coinGlow = ctx.createRadialGradient(34, rh / 2, 4, 34, rh / 2, 74);
  coinGlow.addColorStop(0.00, "rgba(255, 232, 112, 0.42)");
  coinGlow.addColorStop(0.55, "rgba(245, 186, 54, 0.14)");
  coinGlow.addColorStop(1.00, "rgba(245, 186, 54, 0)");
  ctx.fillStyle = coinGlow;
  ctx.fillRect(0, 0, 128, rh);

  // Vệt ánh sáng chéo pha lê tạo chiều sâu cao cấp
  ctx.fillStyle = "rgba(255, 250, 214, 0.075)";
  [120, 215].forEach((sx) => {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 24, 0);
    ctx.lineTo(sx + 4, rh);
    ctx.lineTo(sx - 20, rh);
    ctx.closePath();
    ctx.fill();
  });

  // Lớp bóng kính mềm nửa trên
  const shine = ctx.createLinearGradient(0, 2, 0, rh * 0.46);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.20)");
  shine.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = shine;
  ctx.fillRect(2, 2, rw - 4, rh * 0.46);
  ctx.restore();

  // Viền vàng kim vát cạnh 3D ôm gọn thẻ phần thưởng
  const rim = ctx.createLinearGradient(0, 0, 0, rh);
  rim.addColorStop(0.00, "#fff4b8");
  rim.addColorStop(0.45, "#f2b840");
  rim.addColorStop(1.00, "#9e6212");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(2, 2, rw - 4, rh - 4, r);
  ctx.stroke();

  // Chấm sáng sao mảnh góc trên phải tạo điểm nhấn trang sức
  ctx.fillStyle = "rgba(255, 248, 200, 0.85)";
  const sx = rw - 134, sy = 12;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 3.5); ctx.lineTo(sx + 1.2, sy - 1.2);
  ctx.lineTo(sx + 3.5, sy); ctx.lineTo(sx + 1.2, sy + 1.2);
  ctx.lineTo(sx, sy + 3.5); ctx.lineTo(sx - 1.2, sy + 1.2);
  ctx.lineTo(sx - 3.5, sy); ctx.lineTo(sx - 1.2, sy - 1.2);
  ctx.closePath();
  ctx.fill();

  tex.refresh();
  return key;
}

export function drawForestDuelLobby(scene, { depth, add, avatar, player, view, stake, notice, pending, connectionLost,
  selectStake, queue, cancel, close }) {
  const { width, height } = scene.scale;
  const left = 44;
  const top = 102;
  const paneHeight = height - top - 64;
  const previewWidth = Math.round((width - left * 2 - 20) * 0.36);
  const actionLeft = left + previewWidth + 20;
  const actionWidth = width - left - actionLeft;
  const center = actionLeft + actionWidth / 2;
  const waiting = Boolean(view?.waiting);
  const amount = waiting ? view.stake : stake;
  const balance = view?.ecoin;
  const canAfford = balance != null && balance >= amount;
  const button = (x, y, w, label, variant, onClick, disabled = false, h = 44, fontSize = 18) => {
    createCandyPillButton(scene, {
      x, y, w, h, label, variant, fontSize, onClick, depth: depth + 6, zoneDepth: depth + 9,
      disabled: disabled || pending || (connectionLost && onClick !== close),
    }).objects.forEach(add);
  };

  const text = (x, y, value, size, { color = "#4a2805", origin = 0.5, wrap = 0, stroke, strokeThickness = 3, layer = depth + 8 } = {}) =>
    add(scene.add.text(x, y, value, {
      fontFamily: "Signika, Arial, sans-serif", fontSize: `${size}px`, fontStyle: "bold", color, align: origin === 0 ? "left" : "center",
      resolution: 2, wordWrap: wrap ? { width: wrap } : undefined, stroke, strokeThickness: stroke ? strokeThickness : 0,
    }).setOrigin(origin, 0.5).setDepth(layer));

  drawCreamBoxPanel(scene, { left, top, width: previewWidth, height: paneHeight, depth: depth + 3, push: add });
  drawCreamBoxPanel(scene, { left: actionLeft, top, width: actionWidth, height: paneHeight, depth: depth + 3, push: add });

  // ── BÊN TRÁI: Khung Preview Rừng Tinh Cầu sắc nét ─────────────────
  const px = left + 17, py = top + 17, pw = previewWidth - 34, ph = Math.round(paneHeight * 0.53);
  const pc = px + pw / 2;
  add(scene.add.image(pc, py + ph / 2, previewTexture(scene, pw, ph)).setDisplaySize(pw, ph).setDepth(depth + 4));
  drawCandyStripedFrame(scene, { left: px, top: py, width: pw, height: ph, depth: depth + 5, push: add });
  text(pc, py + 29, "RỪNG TINH CẦU", 21.5, { color: "#fff7db", stroke: "#0b2a48", strokeThickness: 4 });

  // Đường nối mạch năng lượng + các ô đá cổ chạm khắc 3D trong preview
  const path = [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [-1, 2], [-2, 2]];
  const tileY = py + ph * 0.42;
  const step = Math.min(48, (pw - 44) / 5);
  const tileSize = Math.round(step - 6);
  const pathPts = path.map(([col, row]) => ({ x: pc + col * step, y: tileY + row * step * 0.84 }));

  const stones = add(scene.add.graphics().setDepth(depth + 5.6));
  for (let i = 0; i < pathPts.length - 1; i++) {
    const a = pathPts[i], b = pathPts[i + 1];
    stones.lineStyle(8, 0x06202a, 0.48).lineBetween(a.x, a.y + 2, b.x, b.y + 2);
    stones.lineStyle(2.8, 0x4df2d8, 0.48).lineBetween(a.x, a.y + 1, b.x, b.y + 1);
    stones.lineStyle(1.1, 0xd8fff9, 0.85).lineBetween(a.x, a.y + 1, b.x, b.y + 1);
  }

  const stoneEdges = add(scene.add.graphics().setDepth(depth + 6.4));
  pathPts.forEach((pt, i) => {
    const kind = i === 0 ? "start" : i === pathPts.length - 1 ? "goal" : "normal";
    drawForestStone(scene, stoneEdges, tile => add(tile.setDisplaySize(tileSize, tileSize)),
      pt.x, pt.y, i + 1, { kind }, depth + 6);
  });

  // 2 Tinh Cầu 1:1 sắc nét không bị bẹp + Búa Hoàng Kim 1:1 không viền đen
  addForestOrb(scene, add, pathPts[1].x, pathPts[1].y - 6, 0, depth + 7, { float: true, glow: true, size: 46 });
  addForestOrb(scene, add, pathPts[6].x, pathPts[6].y - 6, 1, depth + 7, { float: true, glow: true, size: 46 });
  const previewHammer = addForestHammer(scene, add, pathPts[8].x + 2, pathPts[8].y + 11, depth + 7.2, 50)
    .setAngle(-20);
  if (!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    scene.tweens.add({
      targets: previewHammer,
      angle: { from: -24, to: -10 },
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  // 6 hạt đom đóm ma thuật lấp lánh nhẹ bên trong khung preview
  for (let i = 0; i < 6; i++) {
    const fx = px + 24 + ((i * 59) % Math.max(40, pw - 48));
    const fy = py + 56 + ((i * 37) % Math.max(40, ph - 72));
    const dot = add(scene.add.circle(fx, fy, i % 2 ? 2.4 : 1.7, i % 2 ? 0x86f7e4 : 0xffe985, 0.72)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(depth + 7.4));
    scene.tweens.add({
      targets: dot, y: fy - 14, alpha: { from: 0.2, to: 0.85 },
      duration: 1700 + i * 240, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
    });
  }

  // ── 2 Thẻ hướng dẫn nhanh (Xây Ẩn / Đoán Phá) tôn vật phẩm nổi bật ──
  const ruleGap = 11;
  const ruleAreaTop = py + ph + 15;
  const ruleAreaH = (top + paneHeight - 17) - ruleAreaTop;
  const ruleH = Math.min(76, Math.floor((ruleAreaH - ruleGap) / 2));
  const intro = (i, title, caption, badgeStr, accent) => {
    const ry = ruleAreaTop + i * (ruleH + ruleGap);
    const cy = ry + ruleH / 2;
    const isCyan = accent === "cyan";
    add(scene.add.image(pc, cy, buildFeatureCardTex(scene, pw, ruleH, accent))
      .setDisplaySize(pw, ruleH).setDepth(depth + 5));

    // Vật phẩm đúng tỷ lệ 1:1 to rõ nổi bật trên nền tối-sáng bên trái
    if (i === 0) {
      addForestOrb(scene, add, px + 38, cy - 1, 0, depth + 6.8, { float: false, glow: true, size: 52 });
    } else {
      addForestHammer(scene, add, px + 39, cy + 16, depth + 6.8, 52).setAngle(-14);
    }

    text(px + 84, cy - 12, title, 17, { origin: 0, color: isCyan ? "#0b465c" : "#6b3005" });
    // Chip tóm tắt thông số gọn ở góc trên-phải thẻ
    const chipW = isCyan ? 76 : 78;
    const chipX = px + pw - 10 - chipW;
    const chipY = cy - 22;
    const chipG = add(scene.add.graphics().setDepth(depth + 6.5));
    chipG.fillStyle(isCyan ? 0x0e5b73 : 0x8f3f0a, 0.84).fillRoundedRect(chipX, chipY, chipW, 19, 9.5);
    chipG.lineStyle(1, isCyan ? 0x7ae8ff : 0xffd578, 0.72).strokeRoundedRect(chipX, chipY, chipW, 19, 9.5);
    text(chipX + chipW / 2, chipY + 9.5, badgeStr, 11, { color: isCyan ? "#dffbff" : "#fff4cf", layer: depth + 7 });

    text(px + 84, cy + 12, caption, 13.5, { origin: 0, wrap: pw - 94, color: "#694112" });
  };
  intro(0, "Xây Ẩn", "Đổ xúc xắc, giấu tinh cầu bí mật.", `${FOREST_HOUSES} Tinh Cầu`, "cyan");
  intro(1, "Đoán Phá", "Chọn ô đập phá tinh cầu đối thủ.", `${FOREST_HAMMERS} Búa · ${FOREST_STRIKE_SECONDS}s`, "amber");

  // ── BÊN PHẢI: Khung Ghép Trận ────────────────────────────────────
  const pad = 24;
  const rx = actionLeft + pad;
  const roomW = actionWidth - pad * 2;
  const g = add(scene.add.graphics().setDepth(depth + 5));
  const box = (x, y, w, h, fill, edge, r = 12) => {
    g.fillStyle(fill).fillRoundedRect(x, y, w, h, r);
    g.lineStyle(1.5, edge).strokeRoundedRect(x, y, w, h, r);
  };
  const coin = (x, y, size) => {
    if (scene.textures.exists("coin")) add(scene.add.image(x, y, "coin").setDisplaySize(size, size).setDepth(depth + 7));
  };

  text(rx, top + 36, "GHÉP TRẬN", 24, { origin: 0, color: "#4d2704" });
  box(rx + roomW - 154, top + 18, 154, 36, 0xfff5d8, 0xd4ae62, 18);
  coin(rx + roomW - 133, top + 36, 22);
  text(rx + roomW - 79, top + 36, balance == null ? "—" : money(balance), 17, { color: "#5c390c" });

  // ── Sân khấu đối đầu 1v1 hợp nhất (Xanh Lam VS Đỏ Tím) ───────────
  const duelY = top + 64, cardH = 108;
  const midY = duelY + cardH / 2;
  const leftAvX = rx + 48;
  const rightAvX = rx + roomW - 48;

  add(scene.add.image(center, midY, buildVsClashBannerTex(scene, roomW, cardH, waiting))
    .setDisplaySize(roomW, cardH).setDepth(depth + 5));

  // Biểu tượng Tinh Cầu mờ tạo sắc thái 2 phe ở góc trong
  if (scene.textures.exists("orb_blue2")) {
    const lb = add(scene.add.image(center - 74, midY + 18, "orb_blue2").setDepth(depth + 5.4).setAlpha(0.24));
    lb.setScale(52 / Math.max(lb.width, lb.height));
  }
  if (scene.textures.exists("orb_red2")) {
    const rb = add(scene.add.image(center + 74, midY + 18, "orb_red2").setDepth(depth + 5.4).setAlpha(0.24));
    rb.setScale(52 / Math.max(rb.width, rb.height));
  }

  // Khung Avatar tròn kim loại 3D cho 2 phe
  const avRing = add(scene.add.graphics().setDepth(depth + 6));
  avRing.fillStyle(0x051830, 0.96).fillCircle(leftAvX, midY, 35).fillCircle(rightAvX, midY, 34);
  avRing.lineStyle(3.2, 0x72e6ff, 0.98).strokeCircle(leftAvX, midY, 35);
  avRing.lineStyle(1.4, 0xfff3b8, 0.82).strokeCircle(leftAvX, midY, 32);
  avRing.lineStyle(3.0, waiting ? 0xff7eb6 : 0xd884c8, 0.95).strokeCircle(rightAvX, midY, 34);
  avRing.lineStyle(1.2, 0xffd6ec, 0.72).strokeCircle(rightAvX, midY, 31);

  const user = player?.user;
  const name = user?.name || player?.name || "Bạn";
  avatar({ name, avatar: user?.active_avatar_id || player?.active_avatar_id || 1 }, leftAvX, midY);
  const myName = Array.from(name);
  const shortName = myName.length > 14 ? `${myName.slice(0, 13).join("")}…` : name;

  // Nhãn Phe Xanh (Bạn)
  const tagG = add(scene.add.graphics().setDepth(depth + 6.2));
  tagG.fillStyle(0x072b52, 0.78).fillRoundedRect(leftAvX + 46, midY + 8, 96, 20, 10);
  tagG.lineStyle(1, 0x67e8f9, 0.72).strokeRoundedRect(leftAvX + 46, midY + 8, 96, 20, 10);
  text(leftAvX + 46, midY - 12, shortName, 18.5, { origin: 0, color: "#ffffff", stroke: "#062048", strokeThickness: 3 });
  text(leftAvX + 94, midY + 18, "PHE XANH · BẠN", 10.5, { color: "#9cf2ff" });

  // Nhãn Phe Đỏ (Đối thủ)
  const oppBadgeW = 104;
  const oppBadgeX = rightAvX - 46 - oppBadgeW;
  tagG.fillStyle(0x4a1036, 0.80).fillRoundedRect(oppBadgeX, midY + 8, oppBadgeW, 20, 10);
  tagG.lineStyle(1, waiting ? 0xff82bc : 0xf4a4cc, 0.72).strokeRoundedRect(oppBadgeX, midY + 8, oppBadgeW, 20, 10);
  text(rightAvX - 46, midY - 12, "Đối thủ", 18.5, { origin: 1, color: "#ffffff", stroke: "#3b0c2e", strokeThickness: 3 });
  text(oppBadgeX + oppBadgeW / 2, midY + 18, waiting ? "PHE ĐỎ · ĐANG TÌM" : "PHE ĐỎ · CHỜ GHÉP", 10.5, { color: "#ffd2eb" });
  text(rightAvX, midY, "?", 30, { color: waiting ? "#ffe2f4" : "#f5c8e6", stroke: "#2b0a24", strokeThickness: 3 });

  // Quầng sáng bùng nổ ADD sau logo VS
  const vsFlare = add(scene.add.image(center, midY, buildVsFlareTex(scene))
    .setDisplaySize(118, 118)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(waiting ? 0.92 : 0.72)
    .setDepth(depth + 7.2));

  const mountVersusIcon = () => {
    if (!scene.textures.exists("versus_forest")) return false;
    const vsImg = scene.add.image(center, midY, "versus_forest")
      .setOrigin(0.5)
      .setDisplaySize(96, 96)
      .setDepth(depth + 8);
    add(vsImg);
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      scene.tweens.add({
        targets: vsFlare,
        alpha: { from: waiting ? 0.62 : 0.45, to: waiting ? 1.0 : 0.78 },
        scaleX: vsFlare.scaleX * 1.12,
        scaleY: vsFlare.scaleY * 1.12,
        duration: waiting ? 650 : 1400,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
      if (waiting) {
        scene.tweens.add({
          targets: vsImg,
          scaleX: vsImg.scaleX * 1.09, scaleY: vsImg.scaleY * 1.09,
          duration: 650, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
        });
      }
    }
    return true;
  };
  if (!mountVersusIcon()) {
    scene.load.image("versus_forest", "assets/ui/shared/versus.png");
    scene.load.once("filecomplete-image-versus_forest", () => {
      if (scene.scene?.isActive?.()) mountVersusIcon();
    });
    scene.load.start();
  }
  let radarTween;
  if (waiting) {
    const radar = add(scene.add.graphics().setPosition(rightAvX, midY).setDepth(depth + 7.5));
    radar.lineStyle(2.8, 0x67e8f9, 0.95).beginPath().arc(0, 0, 38, 0, Math.PI * 1.15).strokePath();
    radar.lineStyle(2.4, 0xff7eb6, 0.92).beginPath().arc(0, 0, 38, Math.PI, Math.PI * 1.65).strokePath();
    radarTween = scene.tweens.add({ targets: radar, angle: 360, duration: 1200, repeat: -1, ease: "Linear" });
  }

  // ── Mức cược trong khay lõm 3D + nút pill cyan/tan kèm icon Ecoin ──
  text(rx, top + 194, "Mức cược mỗi người", 17, { origin: 0 });
  text(rx + roomW, top + 194, "Ecoin", 13, { origin: 1, color: "#805722" });

  const trayTop = top + 209;
  const trayH = 54;
  const trayG = add(scene.add.graphics().setDepth(depth + 5));
  trayG.fillStyle(0xfffdf2, 0.72);
  trayG.fillRoundedRect(rx, trayTop + 2, roomW, trayH, 10);
  trayG.fillGradientStyle(0xd9c293, 0xd9c293, 0xe8d7b2, 0xe8d7b2, 1);
  trayG.fillRoundedRect(rx, trayTop, roomW, trayH, 10);
  trayG.fillStyle(0x8a6124, 0.14);
  trayG.fillRoundedRect(rx + 1, trayTop + 1, roomW - 2, 7, { tl: 9, tr: 9, bl: 0, br: 0 });
  trayG.lineStyle(1.5, 0xb59155, 0.85);
  trayG.strokeRoundedRect(rx, trayTop, roomW, trayH, 10);

  const fmtCompactStake = (v) => {
    if (v >= 1_000_000) return `${(v / 1_000_000).toString().replace(/\.0+$/, "")}M`;
    if (v >= 1_000) return `${Math.round(v / 1_000)}K`;
    return String(v);
  };

  const pillRowY = trayTop + trayH / 2;
  const pillH = 38;
  const pillGap = 12;
  const pillPadX = 14;
  const pillW = Math.floor((roomW - pillPadX * 2 - pillGap * (FOREST_STAKES.length - 1)) / FOREST_STAKES.length);
  const stakeDisabled = !view || waiting || pending || connectionLost;

  FOREST_STAKES.forEach((value, i) => {
    const on = value === amount;
    const btnCX = rx + pillPadX + pillW / 2 + i * (pillW + pillGap);
    const bgTex = getCandyPillBgTexture(scene, pillW, pillH, on ? "cyan" : "tan", false);
    const pillImg = add(
      scene.add.image(btnCX, pillRowY, bgTex.key)
        .setDisplaySize(bgTex.displayW, bgTex.displayH)
        .setDepth(depth + 6)
    );

    const lblStr = fmtCompactStake(value);
    const iconSize = 24;
    const tmpTxt = scene.add.text(0, -9999, lblStr, { fontFamily: "Signika, Arial, sans-serif", fontSize: "15px", fontStyle: "bold" });
    const textW = tmpTxt.width;
    tmpTxt.destroy();
    const contentW = (scene.textures.exists("coin") ? iconSize + 5 : 0) + textW;
    let curX = btnCX - contentW / 2;

    if (scene.textures.exists("coin")) {
      add(scene.add.image(curX + iconSize / 2, pillRowY, "coin")
        .setDisplaySize(iconSize, iconSize).setDepth(depth + 7));
      curX += iconSize + 5;
    }

    const lblTxt = add(scene.add.text(curX, pillRowY, lblStr, {
      fontFamily: "Signika, Arial, sans-serif",
      fontSize: "15px",
      fontStyle: "bold",
      color: on ? "#f4f8fb" : "#5c3508",
      stroke: on ? "#343b42" : "#fff9e6",
      strokeThickness: on ? 2.8 : 1.5,
      resolution: 2,
    }).setOrigin(0, 0.5).setDepth(depth + 7));
    if (on) lblTxt.setShadow(0, 1.5, "rgba(0,0,0,0.45)", 1, false, true);

    if (!stakeDisabled) {
      const zone = add(scene.add.zone(btnCX, pillRowY, pillW, pillH)
        .setInteractive({ cursor: "pointer" }).setDepth(depth + 9));
      zone.on("pointerover", () => {
        const hTex = getCandyPillBgTexture(scene, pillW, pillH, on ? "cyan" : "tan", true);
        pillImg.setTexture(hTex.key);
      });
      zone.on("pointerout", () => {
        const nTex = getCandyPillBgTexture(scene, pillW, pillH, on ? "cyan" : "tan", false);
        pillImg.setTexture(nTex.key);
      });
      zone.on("pointerup", () => selectStake(value));
    } else if (!on) {
      pillImg.setAlpha(0.76);
      lblTxt.setAlpha(0.8);
    }
  });

  // Khay hiển thị Phần Thưởng Thắng Nhận (Ngọc lục bảo viền vàng kim 3D sang trọng)
  const payoutY = top + 275;
  const payoutCY = payoutY + 29;
  add(scene.add.image(rx + roomW / 2, payoutCY, buildRewardTrayTex(scene, roomW, 58))
    .setDisplaySize(roomW, 58).setDepth(depth + 5));
  coin(rx + 32, payoutCY, 30);
  text(rx + 56, payoutCY - 10, "PHẦN THƯỞNG THẮNG", 11.5, { origin: 0, color: "#a8f5d8", stroke: "#052b20", strokeThickness: 2.2 });
  text(rx + 56, payoutCY + 10, `+${money(amount * 2)} Ecoin`, 21, { origin: 0, color: "#ffe97a", stroke: "#062e20", strokeThickness: 3.2 });
  const drawChipG = add(scene.add.graphics().setDepth(depth + 6.5));
  drawChipG.fillStyle(0x063226, 0.76).fillRoundedRect(rx + roomW - 126, payoutCY - 13, 112, 26, 13);
  drawChipG.lineStyle(1.15, 0x9ef5d4, 0.56).strokeRoundedRect(rx + roomW - 126, payoutCY - 13, 112, 26, 13);
  text(rx + roomW - 70, payoutCY, "Hòa hoàn cược", 12.5, { color: "#dcfef0" });

  const statusY = top + 353;
  let timerText;
  if (waiting && !connectionLost && !notice) {
    text(center - 24, statusY, "Đang tìm đối thủ cùng mức cược", 15, { color: "#174e75" });
    timerText = text(center + 125, statusY, "00:00", 20, { color: "#104977" });
  } else {
    const status = notice || (!view ? "Đang kết nối máy chủ…" : !canAfford ? "Bạn chưa đủ Ecoin cho mức cược này."
      : pending ? "Đang vào hàng chờ…" : "Tiền cược chỉ trừ khi ghép trận thành công.");
    text(center, statusY, status, 15, { color: notice || (view && !canAfford) ? "#a33223" : "#70491e", wrap: roomW });
  }

  if (waiting) button(center, top + 408, 224, pending ? "Đang hủy…" : "Hủy tìm trận", "red", cancel);
  else if (view) button(center, top + 408, 250, "Tìm đối thủ", "green", queue, !canAfford, 46, 20);
  else button(center, top + 408, 224, "Quay lại", "blue", close);

  return { radarTween, timerText };
}
