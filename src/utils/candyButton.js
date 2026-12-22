/**
 * candyButton.js — Helper dùng chung vẽ nút 3D mềm (Candy / Gel Pill)
 * Phong cách đồng bộ chuẩn nút "TẠO PHÒNG" / "CHƠI NHANH":
 *  - Thân pill bo tròn hoàn toàn (border-radius: 999px), 3-stop gradient mượt, bỏ vệt cắt cứng
 *  - Viền sáng trong (inner rim light) + đổ bóng mềm dưới đáy
 *  - Dải bóng trắng mờ uốn cong sát mép trên + 2 đốm sáng oval ở vai trên trái & phải
 *  - Chữ IN HOA kim loại bạc (#ffffff -> #b6c4d1) + viền ngoài dày #343b42 (stroke-then-fill) + drop-shadow
 *  - Render Canvas2D ở độ phân giải 2x (HiDPI) nên sắc nét tuyệt đối trên Phaser
 */

const PALETTES = {
  orange: {
    stops: ["#ffe047", "#ff9d00", "#e66a00"],
    hoverStops: ["#ffea6e", "#ffad1f", "#f07600"],
    innerBot: "rgba(180, 70, 0, 0.42)",
    shadow: "rgba(140, 62, 0, 0.34)",
  },
  green: {
    stops: ["#9cf03c", "#58c718", "#279407"],
    hoverStops: ["#b0f759", "#69d926", "#31a60d"],
    innerBot: "rgba(20, 110, 0, 0.45)",
    shadow: "rgba(25, 110, 0, 0.32)",
  },
  blue: {
    stops: ["#63dbff", "#1da1f2", "#0a68c7"],
    hoverStops: ["#82e5ff", "#33b0ff", "#1578db"],
    innerBot: "rgba(5, 65, 145, 0.45)",
    shadow: "rgba(10, 80, 165, 0.32)",
  },
  cyan: {
    stops: ["#6cf3eb", "#27c9ca", "#129ea9"],
    hoverStops: ["#86f8f2", "#39dadb", "#1bb0bb"],
    innerBot: "rgba(8, 102, 112, 0.42)",
    shadow: "rgba(12, 115, 125, 0.30)",
  },
  tan: {
    stops: ["#f5ebd1", "#e4d2a6", "#d1b982"],
    hoverStops: ["#faf2dd", "#ecdcb4", "#dcc48f"],
    innerBot: "rgba(130, 92, 34, 0.28)",
    shadow: "rgba(110, 76, 26, 0.18)",
  },
  red: {
    stops: ["#ff7a6b", "#e53935", "#b71c1c"],
    hoverStops: ["#ff9285", "#f44336", "#c62828"],
    innerBot: "rgba(130, 15, 15, 0.48)",
    shadow: "rgba(145, 20, 20, 0.34)",
  },
  purple: {
    stops: ["#d88cff", "#9b4dff", "#6b21cc"],
    hoverStops: ["#e3a6ff", "#ab66ff", "#7b2fe0"],
    innerBot: "rgba(68, 12, 138, 0.46)",
    shadow: "rgba(76, 18, 150, 0.34)",
  },
  gray: {
    stops: ["#e2e8f0", "#a0aec0", "#64748b"],
    hoverStops: ["#edf2f7", "#b2becd", "#718096"],
    innerBot: "rgba(50, 62, 80, 0.42)",
    shadow: "rgba(50, 62, 80, 0.25)",
  },
};

/**
 * Tự nhận diện bảng màu Candy từ mã màu hex cũ (c1) nếu caller truyền hex.
 */
export function detectCandyVariant(colorOrName) {
  if (typeof colorOrName === "string" && PALETTES[colorOrName]) {
    return colorOrName;
  }
  const hex = Number(colorOrName) & 0xffffff;
  const r = (hex >> 16) & 0xff;
  const g = (hex >> 8) & 0xff;
  const b = hex & 0xff;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  // Độ bão hòa thấp -> xám
  if (max - min < 28) return "gray";
  // Xanh lá nổi trội
  if (g >= r && g >= b && g - Math.max(r, b) > 15) return "green";
  // Tím (cả R và B đều cao hơn G rõ)
  if (r > g + 25 && b > g + 25) return "purple";
  // Xanh dương nổi trội
  if (b >= r && b >= g && b - r > 20) return "blue";
  // Đỏ nổi trội (g thấp)
  if (r > g && r > b && g < 105) return "red";
  // Còn lại (vàng/cam)
  return "orange";
}

function drawPillPath(ctx, x, y, w, h) {
  const r = Math.min(h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function cleanButtonLabel(raw) {
  return String(raw || "")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function drawCandyPillBody(ctx, x, y, w, h, variant, hovered) {
  const pal = PALETTES[variant] || PALETTES.orange;
  const stops = hovered ? pal.hoverStops : pal.stops;
  const r = h / 2;

  // 1. Đổ bóng mềm dưới đáy nút
  ctx.save();
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = hovered ? 5 : 4;
  drawPillPath(ctx, x, y, w, h);
  ctx.fillStyle = stops[2];
  ctx.fill();
  ctx.restore();

  // Bóng tiếp xúc mảnh sát đáy
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
  ctx.shadowBlur = 2.5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1.5;
  drawPillPath(ctx, x, y, w, h);
  ctx.fillStyle = stops[2];
  ctx.fill();
  ctx.restore();

  // 2. Thân nút 3D mềm — 3-stop gradient ấm mượt (không có vệt cắt cứng)
  ctx.save();
  drawPillPath(ctx, x, y, w, h);
  ctx.clip();

  const bodyGrad = ctx.createLinearGradient(0, y, 0, y + h);
  bodyGrad.addColorStop(0, stops[0]);
  bodyGrad.addColorStop(0.55, stops[1]);
  bodyGrad.addColorStop(1, stops[2]);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(x, y, w, h);

  // 3. Viền sáng/tối bên trong (inset top light + inset bottom depth)
  const insetBotGrad = ctx.createLinearGradient(0, y + h - 9, 0, y + h);
  insetBotGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
  insetBotGrad.addColorStop(1, pal.innerBot);
  ctx.fillStyle = insetBotGrad;
  ctx.fillRect(x, y + h - 9, w, 9);

  // Phản quang gel nhẹ sát mép dưới
  const bounceGrad = ctx.createLinearGradient(0, y + h - h * 0.24, 0, y + h - 2);
  bounceGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
  bounceGrad.addColorStop(1, "rgba(255, 255, 255, 0.24)");
  ctx.fillStyle = bounceGrad;
  drawPillPath(ctx, x + 12, y + h - h * 0.24, Math.max(8, w - 24), h * 0.22);
  ctx.fill();

  // 4. Dải bóng trắng mờ uốn cong sát mép trên
  const glossX = x + Math.max(8, h * 0.22);
  const glossW = Math.max(10, w - Math.max(16, h * 0.44));
  const glossH = h * 0.44;
  const glossGrad = ctx.createLinearGradient(0, y + 2, 0, y + 2 + glossH);
  glossGrad.addColorStop(0, hovered ? "rgba(255, 255, 255, 0.72)" : "rgba(255, 255, 255, 0.60)");
  glossGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.20)");
  glossGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glossGrad;
  drawPillPath(ctx, glossX, y + 2, glossW, glossH);
  ctx.fill();

  // 5. 2 đốm sáng trắng tròn/oval nhỏ ở vai trên bên trái và bên phải
  const drawShoulderDot = (cx, cy, angleRad) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);
    const rx = Math.max(5.5, h * 0.16);
    const ry = Math.max(2.6, h * 0.072);
    const rad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    rad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    rad.addColorStop(0.55, "rgba(255, 255, 255, 0.48)");
    rad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.scale(1, ry / rx);
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const dotInsetX = Math.max(12, r * 0.52);
  const dotInsetY = Math.max(6.5, h * 0.19);
  drawShoulderDot(x + dotInsetX, y + dotInsetY, -0.46);
  drawShoulderDot(x + w - dotInsetX, y + dotInsetY, 0.46);

  // Viền sáng mảnh bên trong (inset top rim)
  drawPillPath(ctx, x + 1, y + 1, w - 2, h - 2);
  const rimGrad = ctx.createLinearGradient(0, y, 0, y + h);
  rimGrad.addColorStop(0, "rgba(255, 255, 255, 0.72)");
  rimGrad.addColorStop(0.45, "rgba(255, 255, 255, 0.12)");
  rimGrad.addColorStop(1, pal.innerBot);
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore(); // end clip
}

/**
 * Tạo texture chỉ chứa thân nút Candy/Gel Pill (không có chữ) ở 2x DPR
 * Dùng cho các pill có icon/mũi tên tùy biến (TRẠNG THÁI ▶, Tự do, 5K, VS Team...).
 */
export function getCandyPillBgTexture(scene, bw, bh, variant = "cyan", hovered = false) {
  const w = Math.round(bw);
  const h = Math.round(bh);
  const PAD = 12;
  const DPR = 2;
  const key = `candy_bg_${variant}_${w}x${h}_${hovered ? "h" : "n"}`;

  if (!scene.textures.exists(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil((w + PAD * 2) * DPR);
    canvas.height = Math.ceil((h + PAD * 2) * DPR);
    const ctx = canvas.getContext("2d");
    ctx.scale(DPR, DPR);
    drawCandyPillBody(ctx, PAD, PAD - 1, w, h, variant, hovered);
    scene.textures.addCanvas(key, canvas);
  }
  return { key, displayW: w + PAD * 2, displayH: h + PAD * 2 };
}

function renderCandyButtonTexture(scene, key, bw, bh, label, variant, hovered, fontSizeOverride) {
  if (scene.textures.exists(key)) return key;

  const DPR = 2;
  const PAD = 12; // padding cho bóng đổ mềm
  const cw = Math.ceil((bw + PAD * 2) * DPR);
  const ch = Math.ceil((bh + PAD * 2) * DPR);

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  ctx.scale(DPR, DPR);

  const x = PAD;
  const y = PAD - 1;
  const w = bw;
  const h = bh;

  drawCandyPillBody(ctx, x, y, w, h, variant, hovered);

  // 6. Chữ kim loại bạc IN HOA ĐẬM (thu gọn font chữ 1 xíu cho cân đối)
  const text = cleanButtonLabel(label);
  let fontSize = fontSizeOverride || Math.round(h * 0.365);
  fontSize = Math.max(12, Math.min(20, fontSize));

  const maxTextW = w - Math.max(26, h * 0.65);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  while (fontSize > 11) {
    ctx.font = `800 ${fontSize}px Signika, sans-serif`;
    if (ctx.measureText(text).width <= maxTextW) break;
    fontSize -= 1;
  }

  const tx = x + w / 2;
  const ty = y + h / 2 + 0.5;
  const strokeW = Math.max(2.1, fontSize * 0.16);

  // Drop-shadow dưới chữ: drop-shadow(0 1.5px 0 rgba(0,0,0,0.45))
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = strokeW;
  ctx.strokeStyle = "#343b42";
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 0.5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1.6;
  ctx.strokeText(text, tx, ty);
  ctx.restore();

  // Viền sắc nét không blur đè lên + ruột gradient trắng -> xám bạc (#ffffff -> #b6c4d1)
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = strokeW;
  ctx.strokeStyle = "#343b42";
  ctx.strokeText(text, tx, ty);

  const textGrad = ctx.createLinearGradient(0, ty - fontSize * 0.52, 0, ty + fontSize * 0.52);
  textGrad.addColorStop(0, "#ffffff");
  textGrad.addColorStop(0.52, "#eef3f7");
  textGrad.addColorStop(1, "#b6c4d1");
  ctx.fillStyle = textGrad;
  ctx.fillText(text, tx, ty);
  ctx.restore();

  scene.textures.addCanvas(key, canvas);
  return key;
}

/**
 * Tạo nút Candy/Gel Pill hoàn chỉnh trong Phaser.
 * Trả về { img, zone, objects } để caller dễ push vào group/shell.
 */
export function createCandyPillButton(scene, {
  x,
  y,
  w,
  h,
  label = "",
  variant = "orange",
  colorHint = null,
  depth = 5,
  zoneDepth = null,
  disabled = false,
  alpha = 1,
  fontSize = null,
  onClick = null,
} = {}) {
  const bw = Math.round(w);
  const bh = Math.round(h);
  const resolvedVariant = disabled
    ? "gray"
    : (colorHint !== null ? detectCandyVariant(colorHint) : detectCandyVariant(variant));

  const cleanTxt = cleanButtonLabel(label);
  const fsTag = fontSize ? Math.round(fontSize) : "auto";
  const baseKey  = `candy_btn_${resolvedVariant}_${bw}x${bh}_${fsTag}_${cleanTxt}_n`;
  const hoverKey = `candy_btn_${resolvedVariant}_${bw}x${bh}_${fsTag}_${cleanTxt}_h`;

  renderCandyButtonTexture(scene, baseKey, bw, bh, cleanTxt, resolvedVariant, false, fontSize);
  if (!disabled) {
    renderCandyButtonTexture(scene, hoverKey, bw, bh, cleanTxt, resolvedVariant, true, fontSize);
  }

  const PAD = 12;
  const img = scene.add.image(x, y, baseKey)
    .setDisplaySize(bw + PAD * 2, bh + PAD * 2)
    .setDepth(depth)
    .setAlpha(disabled ? Math.min(alpha, 0.72) : alpha);
  const baseScaleX = img.scaleX;
  const baseScaleY = img.scaleY;

  const zDepth = zoneDepth !== null ? zoneDepth : (depth + 2);
  const zone = scene.add.zone(x, y, bw, bh)
    .setDepth(zDepth);

  if (!disabled && typeof onClick === "function") {
    zone.setInteractive({ useHandCursor: true });

    zone.on("pointerover", () => {
      if (!img.active) return;
      img.setTexture(hoverKey);
      scene.tweens.add({ targets: img, y: y - 1.5, duration: 90, ease: "Sine.easeOut" });
    });

    zone.on("pointerout", () => {
      if (!img.active) return;
      img.setTexture(baseKey);
      scene.tweens.add({ targets: img, y: y, scaleX: baseScaleX, scaleY: baseScaleY, duration: 90, ease: "Sine.easeOut" });
    });

    zone.on("pointerdown", () => {
      if (!img.active) return;
      scene.tweens.add({
        targets: img,
        y: y + 1.5,
        scaleX: baseScaleX * 0.96,
        scaleY: baseScaleY * 0.96,
        duration: 55,
        yoyo: true,
        ease: "Sine.easeInOut",
        onComplete: () => {
          if (img.active) {
            img.y = y;
            img.setScale(baseScaleX, baseScaleY);
          }
          onClick();
        },
      });
    });
  }

  return { img, zone, objects: [img, zone] };
}

/**
 * Trả về dataURL ảnh nút Candy Pill (đã có chữ) để dùng cho nút DOM — giống hệt nút Phaser.
 * Kích thước hiển thị CSS = (w + 24) x (h + 24) (đã gồm padding đổ bóng 12px mỗi cạnh).
 */
export function getCandyButtonDataURL(scene, { w, h, label = "", variant = "orange", fontSize = null, hovered = false } = {}) {
  const bw = Math.round(w);
  const bh = Math.round(h);
  const cleanTxt = cleanButtonLabel(label);
  const fsTag = fontSize ? Math.round(fontSize) : "auto";
  const key = `candy_btn_${variant}_${bw}x${bh}_${fsTag}_${cleanTxt}_${hovered ? "h" : "n"}`;
  renderCandyButtonTexture(scene, key, bw, bh, cleanTxt, variant, hovered, fontSize);
  const src = scene.textures.get(key).getSourceImage();
  return { url: src.toDataURL("image/png"), displayW: bw + 24, displayH: bh + 24 };
}