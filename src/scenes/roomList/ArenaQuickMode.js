import { QUICK_DUEL } from "../../shared/quickDuelRules.js";
import { drawCreamModalPanel, drawCandyStripedFrame } from "../../utils/creamPanel.js";
import { drawRecessedInfoTray } from "../../utils/charSkillCard.js";
import { createJellyBadge } from "../../utils/jellyBadge.js";

const MAP_PREVIEW = "arena_active_map_preview";
const ICONS_SHEET_KEY = "qd_icons_sheet";

// Tọa độ đo chính xác từ assets/ui/shared/icons_1.png (512x341)
const ICON_SHEET_FRAMES = {
  money_bag:  { x: 152, y: 206, w: 48, h: 41 }, // R4 C2 — Túi tiền vàng (Vốn khởi điểm)
  clock:      { x: 394, y: 57,  w: 46, h: 44 }, // R1 C6 — Đồng hồ xanh (Thời lượng ván)
  tarot_card: { x: 154, y: 160, w: 49, h: 38 }, // R3 C2 — Thẻ tím ngôi sao (Thẻ chiến thuật)
  free_check: { x: 159, y: 298, w: 43, h: 40 }, // R6 C2 — Tích xanh (Miễn phí · Không cược)
  trophy:     { x: 333, y: 57,  w: 49, h: 44 }, // R1 C5 — Cúp vàng (Luật thắng thua)
  bolt:       { x: 278, y: 4,   w: 39, h: 46 }, // R0 C4 — Tia sét (Vào trận)
};

function getSheetIconTexture(scene, frameName, displaySize = 22) {
  const f = ICON_SHEET_FRAMES[frameName];
  if (!f || !scene.textures.exists(ICONS_SHEET_KEY)) return null;
  const sz = Math.round(displaySize);
  const key = `qd_sheet_ic_v1_${frameName}_${sz}`;
  if (scene.textures.exists(key)) return key;

  const DPR = 2;
  const cvs = document.createElement("canvas");
  cvs.width = sz * DPR;
  cvs.height = sz * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const scale = Math.min((sz - 2) / f.w, (sz - 2) / f.h);
  const dw = f.w * scale;
  const dh = f.h * scale;
  ctx.drawImage(
    scene.textures.get(ICONS_SHEET_KEY).getSourceImage(),
    f.x, f.y, f.w, f.h,
    (sz - dw) / 2, (sz - dh) / 2, dw, dh
  );
  scene.textures.addCanvas(key, cvs);
  return key;
}

function getQuickOrbTexture(scene, hexColor) {
  const clean = String(hexColor || "#f59e0b").replace("#", "");
  const key = `quick_orb_v1_${clean}`;
  if (scene.textures.exists(key)) return key;

  const S = 20, DPR = 4;
  const big = document.createElement("canvas");
  big.width = S * DPR;
  big.height = S * DPR;
  const ctx = big.getContext("2d");
  ctx.scale(DPR, DPR);

  const cx = S / 2, cy = S / 2, r = 7.4;
  const num = parseInt(clean, 16) || 0xf59e0b;
  const rC = (num >> 16) & 0xff, gC = (num >> 8) & 0xff, bC = num & 0xff;
  const mix = (a, b, t) => Math.round(a + (b - a) * t);

  const rg = ctx.createRadialGradient(cx - 2.2, cy - 2.4, 0.8, cx, cy, r);
  rg.addColorStop(0, `rgb(${mix(rC, 255, 0.6)},${mix(gC, 255, 0.6)},${mix(bC, 255, 0.6)})`);
  rg.addColorStop(0.56, `#${clean}`);
  rg.addColorStop(1, `rgb(${mix(rC, 0, 0.36)},${mix(gC, 0, 0.36)},${mix(bC, 0, 0.36)})`);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = rg; ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.beginPath(); ctx.ellipse(cx - 2.1, cy - 2.5, 2.1, 1.3, -0.5, 0, Math.PI * 2); ctx.fill();

  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 1.6; ctx.strokeStyle = "#ffffff"; ctx.stroke();

  const out = document.createElement("canvas");
  out.width = 40; out.height = 40;
  const octx = out.getContext("2d");
  octx.imageSmoothingQuality = "high";
  octx.drawImage(big, 0, 0, 40, 40);

  scene.textures.addCanvas(key, out);
  return key;
}

function drawRecessedMiniCard(scene, push, x, y, w, h, rad = 11, depth = 10, sheetFrameName = null) {
  const rw = Math.round(w);
  const rh = Math.round(h);
  const rr = Math.round(rad);
  const PAD = 3;
  const DPR = 2;
  const cw = rw + PAD * 2;
  const ch = rh + PAD * 2;
  const frame = sheetFrameName ? ICON_SHEET_FRAMES[sheetFrameName] : null;
  const hasIcon = !!(frame && scene.textures.exists(ICONS_SHEET_KEY));
  const key = `quick_recessed_card_v3_${rw}x${rh}_r${rr}_${hasIcon ? sheetFrameName : "plain"}`;

  if (!scene.textures.exists(key)) {
    const cvs = document.createElement("canvas");
    cvs.width = cw * DPR;
    cvs.height = ch * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);
    const gx = PAD, gy = PAD;

    const traceRR = (rx, ry, ww, hh, cr) => {
      const k = Math.min(cr, ww / 2, hh / 2);
      ctx.beginPath();
      ctx.moveTo(rx + k, ry);
      ctx.lineTo(rx + ww - k, ry);
      ctx.arcTo(rx + ww, ry, rx + ww, ry + k, k);
      ctx.arcTo(rx + ww, ry + hh, rx + ww - k, ry + hh, k);
      ctx.lineTo(rx + k, ry + hh);
      ctx.arcTo(rx, ry + hh, rx, ry + hh - k, k);
      ctx.arcTo(rx, ry, rx + k, ry, k);
      ctx.closePath();
    };

    // Gờ sáng đáy 3D
    ctx.save();
    traceRR(gx, gy + 1.4, rw, rh, rr);
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.fill();
    ctx.restore();

    // Nền kem ấm dịu nổi nhẹ bên trong khay
    ctx.save();
    traceRR(gx, gy, rw, rh, rr);
    ctx.clip();
    const grad = ctx.createLinearGradient(0, gy, 0, gy + rh);
    grad.addColorStop(0, "#fffdf5");
    grad.addColorStop(0.65, "#f9eed3");
    grad.addColorStop(1, "#f1dfb4");
    ctx.fillStyle = grad;
    ctx.fillRect(gx, gy, rw, rh);

    // Icon từ bộ icons_1.png đồng đều kích thước (gọn đẹp ~36px) + transparent gradient mượt bên phải
    if (hasIcon) {
      const srcImg = scene.textures.get(ICONS_SHEET_KEY).getSourceImage();
      if (srcImg && srcImg.width > 0 && srcImg.height > 0) {
        const tmp = document.createElement("canvas");
        tmp.width = rw * DPR;
        tmp.height = rh * DPR;
        const tctx = tmp.getContext("2d");
        tctx.scale(DPR, DPR);
        tctx.imageSmoothingEnabled = true;
        tctx.imageSmoothingQuality = "high";

        const maxBox = Math.min(36, Math.round(rh * 0.68));
        const scale = Math.min(maxBox / frame.w, maxBox / frame.h);
        const drawW = frame.w * scale;
        const drawH = frame.h * scale;
        const drawCX = rw - 28;
        const drawCY = rh * 0.50;

        tctx.save();
        tctx.translate(drawCX, drawCY);
        tctx.rotate(-0.08);
        tctx.drawImage(srcImg, frame.x, frame.y, frame.w, frame.h, -drawW / 2, -drawH / 2, drawW, drawH);
        tctx.restore();

        // Transparent gradient ngang: mờ dần phía chữ bên trái -> rõ sắc nét về bên phải
        tctx.globalCompositeOperation = "destination-in";
        const fadeStart = Math.max(0, drawCX - drawW * 0.95);
        const maskG = tctx.createLinearGradient(fadeStart, 0, rw - 6, 0);
        maskG.addColorStop(0.0, "rgba(0, 0, 0, 0.08)");
        maskG.addColorStop(0.45, "rgba(0, 0, 0, 0.36)");
        maskG.addColorStop(1.0, "rgba(0, 0, 0, 0.62)");
        tctx.fillStyle = maskG;
        tctx.fillRect(0, 0, rw, rh);

        ctx.drawImage(tmp, 0, 0, rw * DPR, rh * DPR, gx, gy, rw, rh);
      }
    }
    ctx.restore();

    // Viền nâu ấm mảnh sắc nét
    ctx.save();
    traceRR(gx + 0.5, gy + 0.5, rw - 1, rh - 1, rr);
    ctx.strokeStyle = "rgba(176, 132, 62, 0.62)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();

    scene.textures.addCanvas(key, cvs);
  }

  return push(
    scene.add.image(Math.round(x + rw / 2), Math.round(y + rh / 2), key)
      .setDisplaySize(cw, ch)
      .setDepth(depth)
  );
}

export async function loadArenaMapPreview(scene, isCurrent) {
  const response = await fetch("/api/assets/map-config", { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Không tải được cấu hình bản đồ");
  const { active_map: map } = await response.json();
  if (!map) throw new Error("Chưa có cấu hình bản đồ");
  const source = map.is_custom && map.image_url
    ? `${map.image_url}?v=${map.version || 0}`
    : "/assets/scenes/bg_board_default.jpg";
  const preview = { key: MAP_PREVIEW, name: map.name || "Bản đồ thi đấu" };
  if (!isCurrent()) return null;
  if (scene._quickMapSource === source && scene.textures.exists(MAP_PREVIEW)) return preview;

  const image = new Image();
  image.src = source;
  await image.decode();
  if (!isCurrent()) return null;
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 840 / image.naturalWidth, 516 / image.naturalHeight);
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (scene.textures.exists(MAP_PREVIEW)) scene.textures.remove(MAP_PREVIEW);
  scene.textures.addCanvas(MAP_PREVIEW, canvas);
  scene._quickMapSource = source;
  return preview;
}

function openQuickRules(scene, rules) {
  const { width, height } = scene.scale;
  const w = 626;
  const h = 390;
  const left = (width - w) / 2;
  const top = (height - h) / 2;
  const depth = 3900;
  const objects = [];
  const push = object => { objects.push(object); return object; };
  const close = () => {
    scene.events.off("shutdown", close);
    objects.splice(0).forEach(object => { if (object.scene) object.destroy(); });
  };

  push(scene.add.rectangle(width / 2, height / 2, width, height, 0x081b34, 0.64).setDepth(depth).setInteractive());
  drawCreamModalPanel(scene, { left, top, width: w, height: h, radius: 22, depth, push, onClose: close });

  // Tiêu đề gọn nhẹ, bớt đậm 3D (đồng bộ Tủ đồ)
  push(scene.add.text(width / 2, top + 36, "CÁCH CHƠI ĐẤU NHANH", {
    fontFamily: "Signika, sans-serif", fontSize: "23px", fontStyle: "bold",
    color: "#4a2505", resolution: 2,
  }).setOrigin(0.5).setDepth(depth + 5));

  const sections = [
    ["Vào trận", "bolt", `Bấm Tìm đối thủ để ghép 1vs1 với người chơi thật. Mỗi bên có ${rules.virtualBet * 20 / 1000}K tiền trong ván và tối đa ${rules.tarotLimit} lá Tarot.`],
    ["Trong trận", "clock", `Mỗi bên có ${rules.turnsPerPlayer} lượt tiêu chuẩn (tối đa 1 lần tung thêm mỗi lượt). Phá sản hoặc đầu hàng sẽ kết thúc ván sớm.`],
    ["Tính thắng thua", "trophy", `Hết lượt, tổng điểm bằng tiền mặt cộng ${Math.round(rules.liquidationRate * 100)}% giá trị đầu tư Tinh Cầu đang giữ. Bằng điểm thì so tiền mặt, vẫn bằng thì hòa.`],
  ];

  const cardX = left + 26;
  const cardW = w - 52;
  let cy = top + 66;
  sections.forEach(([heading, frameName, description]) => {
    const descTxt = scene.add.text(0, 0, description, {
      fontFamily: "Signika, sans-serif", fontSize: "13.5px", color: "#432206", fontStyle: "bold",
      lineSpacing: 2, wordWrap: { width: cardW - 26 }, resolution: 2,
    });
    const cardH = Math.max(72, Math.round(32 + descTxt.height + 10));
    drawRecessedInfoTray(scene, push, left + w / 2, cy, cardW, cardH, 12).setDepth(depth + 3);

    const icKey = getSheetIconTexture(scene, frameName, 20);
    if (icKey) {
      push(scene.add.image(cardX + 19, cy + 16, icKey).setDisplaySize(20, 20).setDepth(depth + 5));
    } else {
      const orbKey = getQuickOrbTexture(scene, "#f59e0b");
      push(scene.add.image(cardX + 18, cy + 16, orbKey).setDisplaySize(16, 16).setDepth(depth + 5));
    }
    push(scene.add.text(cardX + 34, cy + 16, heading, {
      fontFamily: "Signika, sans-serif", fontSize: "15px", fontStyle: "bold",
      color: "#5c2e04", resolution: 2,
    }).setOrigin(0, 0.5).setDepth(depth + 5));

    const dg = push(scene.add.graphics().setDepth(depth + 4));
    dg.lineStyle(1, 0xa47834, 0.34);
    dg.lineBetween(cardX + 12, cy + 29, cardX + cardW - 12, cy + 29);
    dg.lineStyle(1, 0xffffff, 0.45);
    dg.lineBetween(cardX + 12, cy + 30, cardX + cardW - 12, cy + 30);

    descTxt.setPosition(cardX + 13, cy + 35).setOrigin(0, 0).setDepth(depth + 5);
    push(descTxt);
    cy += cardH + 8;
  });

  // Nhãn Jelly giống Tủ đồ ở đáy
  const freeBadge = createJellyBadge(scene, {
    text: "Chế độ giải trí · Không cược Ecoin",
    palette: "green",
    height: 26,
    fontSize: 12.5,
    radius: 9,
    padX: 16,
    x: width / 2,
    y: top + h - 25,
    depth: depth + 5,
  });
  push(freeBadge.img);

  scene.events.once("shutdown", close);
}

export function drawArenaQuickMode(scene, panel, config, push) {
  const margin = 24;
  const innerPadY = 22;
  const contentH = panel.h - innerPadY * 2;
  const artW = Math.min(416, Math.round((panel.w - margin * 2 - 20) * 0.45));
  const artH = Math.min(298, contentH);
  const art = {
    x: Math.round(panel.x + margin),
    y: Math.round(panel.y + (panel.h - artH) / 2),
    w: artW,
    h: artH,
  };

  const rightX = art.x + art.w + 20;
  const rightW = Math.round(panel.x + panel.w - margin - rightX);
  const rightY = art.y;
  const rightH = art.h;
  const depth = 8;
  const rules = { ...QUICK_DUEL, ...config };

  // ── 1. CỘT TRÁI: Sân khấu Bản đồ viền sọc trắng-xanh 3D đồng bộ Shop/Profile ──
  const stagePad = 5;
  const innerX = art.x + stagePad;
  const innerY = art.y + stagePad;
  const innerW = art.w - stagePad * 2;
  const innerH = art.h - stagePad * 2;

  const backing = push(scene.add.graphics().setDepth(depth));
  backing.fillStyle(0x0b1c36, 1).fillRoundedRect(innerX, innerY, innerW, innerH, 12);

  const mapPreview = scene._quickMapPreview;
  const artCX = art.x + art.w / 2;
  const artCY = art.y + art.h / 2;

  if (mapPreview?.key) {
    const map = push(scene.add.image(artCX, artCY, mapPreview.key).setDepth(depth + 1));
    // Cover-fill vừa khít khung, không còn 2 dải đen letterbox trên/dưới
    const coverScale = Math.max(innerW / map.width, innerH / map.height);
    map.setScale(coverScale);

    const maskShape = push(scene.make.graphics({ add: false }));
    maskShape.fillStyle(0xffffff);
    maskShape.fillRoundedRect(innerX, innerY, innerW, innerH, 12);
    map.setMask(maskShape.createGeometryMask());
  } else {
    const message = mapPreview?.error ? "Chưa tải được ảnh bản đồ" : "Đang tải bản đồ…";
    push(scene.add.text(artCX, artCY, message, {
      fontFamily: "Signika, sans-serif", fontSize: "15px", color: "#e1f2ff", fontStyle: "bold", resolution: 2,
    }).setOrigin(0.5).setDepth(depth + 2));
  }

  // Viền sọc trắng–xanh 3D chuẩn game (truyền đúng left/top/width/height)
  drawCandyStripedFrame(scene, {
    left: art.x, top: art.y, width: art.w, height: art.h, radius: 16, depth: depth + 3, push,
  });

  // Label Jelly giống Tủ đồ ("Đang sử dụng" xanh dương) góc trên trái ảnh bản đồ
  const modeBadge = createJellyBadge(scene, {
    text: "1 vs 1 · Tốc độ",
    palette: "blue",
    height: 25,
    fontSize: 12,
    radius: 9,
    padX: 12,
    x: innerX + 12,
    y: innerY + 21,
    originX: 0,
    originY: 0.5,
    depth: depth + 5,
  });
  push(modeBadge.img);

  // Label Jelly giống Tủ đồ ("Đại Lộ Ánh Sao" màu amber) ngay mép dưới ảnh bản đồ
  const mapLabel = mapPreview?.name || "Map Giáng Sinh";
  const mapBadge = createJellyBadge(scene, {
    text: mapLabel,
    palette: "amber",
    height: 28,
    fontSize: 13.5,
    radius: 10,
    padX: 16,
    maxWidth: innerW - 24,
    x: artCX,
    y: innerY + innerH - 21,
    depth: depth + 5,
  });
  push(mapBadge.img);

  // ── 2. CỘT PHẢI: Khay rãnh lõm 3D ấm áp đồng bộ CSKH / Tarot / Shop ──
  drawRecessedInfoTray(scene, push, rightX + rightW / 2, rightY, rightW, rightH, 15).setDepth(depth);

  const padX = 16;
  const contentL = rightX + padX;
  const contentW = rightW - padX * 2;
  const headingY = rightY + 28;

  // Tiêu đề gọn nhẹ, chữ nâu đậm thanh lịch (bớt nặng 3D)
  push(scene.add.text(contentL, headingY, `SO TÀI TRONG ${rules.turnsPerPlayer} LƯỢT`, {
    fontFamily: "Signika, sans-serif", fontSize: "24px", fontStyle: "bold",
    color: "#4a2505", resolution: 2,
  }).setOrigin(0, 0.5).setDepth(depth + 4));

  // Nút hỏi chấm luật chơi kích thước 50x50 gọn cân đối
  const helpSize = 50;
  const help = push(scene.add.image(rightX + rightW - padX - helpSize / 2 + 2, headingY + 10, "icon_question")
    .setDisplaySize(helpSize, helpSize).setDepth(depth + 5).setInteractive({ cursor: "pointer" }));
  help.on("pointerover", () => help.setDisplaySize(helpSize + 4, helpSize + 4));
  help.on("pointerout", () => help.setDisplaySize(helpSize, helpSize));
  help.on("pointerup", () => openQuickRules(scene, rules));

  // Phụ đề mô tả (chừa khoảng trống cho nút hỏi chấm 50x50 góc phải)
  push(scene.add.text(contentL, headingY + 29, "Ghép trực tiếp 1 đối thủ thật và vào bàn cờ ngay lập tức.", {
    fontFamily: "Signika, sans-serif", fontSize: "14px", fontStyle: "bold", color: "#6d4316", resolution: 2,
    wordWrap: { width: contentW - helpSize - 10 },
  }).setOrigin(0, 0.5).setDepth(depth + 4));

  // Đường kẻ khắc mảnh 2 lớp dưới tiêu đề
  const divY = headingY + 48;
  const divG = push(scene.add.graphics().setDepth(depth + 3));
  divG.lineStyle(1, 0xa47834, 0.36).lineBetween(contentL, divY, contentL + contentW, divY);
  divG.lineStyle(1, 0xffffff, 0.45).lineBetween(contentL, divY + 1, contentL + contentW, divY + 1);

  // Lưới 2x2 thẻ thông số nổi kem ấm — dùng đồng bộ 100% bộ icon icons_1.png gọn đều nhau
  const statCards = [
    { label: "Vốn khởi điểm",   value: `${rules.virtualBet * 20 / 1000}K tiền trong ván`, icon: "money_bag",  valColor: "#7c2d12" },
    { label: "Thời lượng ván",  value: `${rules.turnsPerPlayer} lượt mỗi bên`,            icon: "clock",      valColor: "#0c4a6e" },
    { label: "Thẻ chiến thuật", value: `Tối đa ${rules.tarotLimit} lá Tarot`,             icon: "tarot_card", valColor: "#581c87" },
    { label: "Cược Ecoin",      value: "Miễn phí · Không cược",                           icon: "free_check", valColor: "#14532d" },
  ];

  const gapX = 10;
  const gapY = 10;
  const tileW = Math.floor((contentW - gapX) / 2);
  const tileH = 58;
  const gridTop = divY + 11;

  statCards.forEach((sc, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = contentL + col * (tileW + gapX);
    const ty = gridTop + row * (tileH + gapY);

    drawRecessedMiniCard(scene, push, tx, ty, tileW, tileH, 11, depth + 2, sc.icon);

    push(scene.add.text(tx + 14, ty + 18, sc.label, {
      fontFamily: "Signika, sans-serif", fontSize: "12.5px", fontStyle: "bold", color: "#7c5222", resolution: 2,
    }).setOrigin(0, 0.5).setDepth(depth + 4));

    push(scene.add.text(tx + 14, ty + 40, sc.value, {
      fontFamily: "Signika, sans-serif", fontSize: "15px", fontStyle: "bold", color: sc.valColor, resolution: 2,
      wordWrap: { width: tileW - 24 },
    }).setOrigin(0, 0.5).setDepth(depth + 4));
  });

  // Dải tóm tắt luật thắng thua ở đáy khay — icon Cúp cùng bộ icons_1.png
  const ruleY = gridTop + tileH * 2 + gapY + 11;
  const ruleH = Math.max(44, rightY + rightH - ruleY - 12);
  drawRecessedMiniCard(scene, push, contentL, ruleY, contentW, ruleH, 11, depth + 2, "trophy");
  push(scene.add.text(contentL + 14, ruleY + ruleH / 2,
    `Hết ${rules.turnsPerPlayer} lượt: so Tiền mặt + ${Math.round(rules.liquidationRate * 100)}% giá trị Tinh Cầu (phá sản kết thúc sớm).`,
    {
      fontFamily: "Signika, sans-serif", fontSize: "13px", fontStyle: "bold", color: "#4a2808",
      wordWrap: { width: contentW - 56 }, lineSpacing: 1.5, resolution: 2,
    }
  ).setOrigin(0, 0.5).setDepth(depth + 4));
}
