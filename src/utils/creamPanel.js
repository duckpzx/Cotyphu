/**
 * creamPanel.js — Bộ hàm tái sử dụng (UI Design System) cho các khung Panel phong cách
 * "Nạp Tiền / Tạo Phòng" trên Phaser (giấy kem vàng, bóng mềm đa lớp, viền trắng + vàng nâu,
 * viền đứt nét vàng chuẩn CSS, tiêu đề pill vàng nổi lên trên mép, nút X bóng đồng bộ Chat).
 *
 * Dùng chung cho: FriendPanel.js, TarotUpgradeModal.js, và các modal Phaser khác.
 */

export function drawCreamInnerDash(g, L, T, W, H, R = 20) {
  const ins = 8;
  const cr = Math.max(8, R - 6);
  const dashLen = 5;
  const step = 8.5;
  g.lineStyle(2, 0xb88e2a, 0.55);

  const drawD = (x1, y1, x2, y2) => {
    const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    const ang = Phaser.Math.Angle.Between(x1, y1, x2, y2);
    for (let d = 0; d < dist; d += step) {
      g.beginPath();
      g.moveTo(x1 + Math.cos(ang) * d, y1 + Math.sin(ang) * d);
      g.lineTo(
        x1 + Math.cos(ang) * Math.min(d + dashLen, dist),
        y1 + Math.sin(ang) * Math.min(d + dashLen, dist)
      );
      g.strokePath();
    }
  };

  const drawArc = (cx, cy, r, a1, a2) => {
    const arcLen = r * Math.abs(a2 - a1);
    const steps = Math.max(2, Math.round(arcLen / step));
    for (let i = 0; i < steps; i++) {
      const s = a1 + (a2 - a1) * (i / steps);
      const e = a1 + (a2 - a1) * Math.min((i + dashLen / step) / steps, 1);
      g.beginPath();
      g.arc(cx, cy, r, s, e);
      g.strokePath();
    }
  };

  drawD(L + ins + cr, T + ins, L + W - ins - cr, T + ins);
  drawD(L + W - ins, T + ins + cr, L + W - ins, T + H - ins - cr);
  drawD(L + W - ins - cr, T + H - ins, L + ins + cr, T + H - ins);
  drawD(L + ins, T + H - ins - cr, L + ins, T + ins + cr);

  drawArc(L + ins + cr,     T + ins + cr,     cr, Math.PI,       Math.PI * 1.5);
  drawArc(L + W - ins - cr, T + ins + cr,     cr, Math.PI * 1.5, Math.PI * 2);
  drawArc(L + W - ins - cr, T + H - ins - cr, cr, 0,             Math.PI * 0.5);
  drawArc(L + ins + cr,     T + H - ins - cr, cr, Math.PI * 0.5, Math.PI);
}

let _weaveTile = null;
function getLinenWeaveTile() {
  if (_weaveTile) return _weaveTile;
  const s = 8;
  const tile = document.createElement("canvas");
  tile.width = s;
  tile.height = s;
  const tctx = tile.getContext("2d");

  // Sọc chéo đan 45° & -45° nâu trắng siêu mảnh, mờ dịu nhẹ kiểu giấy bố cao cấp
  tctx.lineWidth = 0.85;
  tctx.strokeStyle = "rgba(186, 160, 116, 0.042)";
  tctx.beginPath();
  // 45° (wrap 3 đường để liền mạch tuyệt đối khi lặp tile)
  tctx.moveTo(-s, 0); tctx.lineTo(s, s * 2);
  tctx.moveTo(0, 0);  tctx.lineTo(s, s);
  tctx.moveTo(0, -s); tctx.lineTo(s * 2, s);
  // -45°
  tctx.moveTo(s, 0);     tctx.lineTo(0, s);
  tctx.moveTo(0, 0);     tctx.lineTo(-s, s);
  tctx.moveTo(s * 2, 0); tctx.lineTo(s, s);
  tctx.stroke();

  // Nét sợi kem trắng mảnh kề bên tạo độ mịn tự nhiên
  tctx.strokeStyle = "rgba(255, 252, 240, 0.075)";
  tctx.beginPath();
  tctx.moveTo(1, 0); tctx.lineTo(s + 1, s);
  tctx.moveTo(s - 1, 0); tctx.lineTo(-1, s);
  tctx.stroke();

  _weaveTile = tile;
  return tile;
}

let _weaveDataUrl = null;
/**
 * Trả về dataURL họa tiết vân vải lanh kẻ sọc chéo 8×8 dùng chung cho mọi DOM modal
 * (CSKH, Màn hình kết quả trận đấu...) để đồng bộ 100% với drawCreamBoxPanel trên Phaser.
 */
export function getCreamLinenDataURL() {
  if (!_weaveDataUrl) {
    _weaveDataUrl = getLinenWeaveTile().toDataURL("image/png");
  }
  return _weaveDataUrl;
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

/**
 * Vẽ khung Panel kem chuẩn CSS `.sup-panel` (+ tùy chọn `.sup-body`) của CSKH bằng Canvas2D:
 *  - Hiệu chỉnh tỷ lệ độ dày nét theo hệ tọa độ Phaser 1128x636 (phóng ~1.5x lên màn hình desktop)
 *    để viền trắng, viền nâu ngoài và đường nét đứt hiển thị đúng độ mảnh & độ trong của CSKH DOM!
 *  - Gradient 3 điểm chuẩn: #fcf4dc 0% -> #f5e6be 58% -> #ebd397 100%
 *  - Viền nâu đồng đậm (#684512) tách sắc nét khỏi nền trời xanh giống CSKH trên nền tối
 *  - Đường nét đứt mảnh, dịu màu (1.35px, rgba(184,142,42,0.56), dash [4.5, 3.2], inset 10px)
 *  - Tùy chọn `innerBody: true` vẽ khung nội dung tầng 2 (.sup-body) ấm dịu có bóng lõm nhẹ
 */
export function drawCreamBoxPanel(scene, {
  left,
  top,
  width,
  height,
  radius = 20,
  depth = 2,
  innerBody = false,
  innerPad = 16,
  push = null,
} = {}) {
  const reg = (o) => (typeof push === "function" ? push(o) : o);
  const w = Math.round(width);
  const h = Math.round(height);
  const r = Math.max(18, Math.round(radius));
  const PAD = 26;
  const dpr = 2;
  const bodyTag = innerBody ? `_ib${Math.round(innerPad)}` : "";
  const key = `cream_panel_cskh_v6_${w}x${h}_r${r}${bodyTag}`;

  if (!scene.textures.exists(key)) {
    const cw = w + PAD * 2;
    const ch = h + PAD * 2;
    const canvas = document.createElement("canvas");
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const x = PAD;
    const y = PAD;

    // 1. Đổ bóng mềm chuẩn CSKH (0 16px 40px rgba(0, 0, 0, 0.44))
    ctx.save();
    ctx.shadowColor = "rgba(6, 16, 40, 0.42)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 9;
    traceRoundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = "#ebd397";
    ctx.fill();
    ctx.restore();

    // 2. Nền gradient 3 điểm ấm chuẩn CSS .sup-panel + vân vải lanh 2x sắc nét
    ctx.save();
    traceRoundedRect(ctx, x, y, w, h, r);
    ctx.clip();
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, "#fcf4dc");
    grad.addColorStop(0.58, "#f5e6be");
    grad.addColorStop(1, "#ebd397");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Phủ họa tiết kẻ sọc chéo đan nhau mịn (diagonal woven linen)
    const weavePat = ctx.createPattern(getLinenWeaveTile(), "repeat");
    if (weavePat) {
      ctx.fillStyle = weavePat;
      ctx.fillRect(x, y, w, h);
    }

    // Ánh sáng mỏng ngay dưới cạnh trên
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 1.4;
    traceRoundedRect(ctx, x + 3, y + 3.5, w - 6, h - 6, Math.max(6, r - 3));
    ctx.stroke();
    ctx.restore();

    // 3. Viền nâu đồng dịu ngoài cùng chuẩn CSKH (0 0 0 1.8px rgba(154, 106, 26, 0.42))
    ctx.save();
    traceRoundedRect(ctx, x - 0.9, y - 0.9, w + 1.8, h + 1.8, r + 0.9);
    ctx.strokeStyle = "rgba(154, 106, 26, 0.44)";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    // 4. Viền trắng tinh 3px sắc nét (#ffffff)
    ctx.save();
    traceRoundedRect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, Math.max(6, r - 1.5));
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // 5. Đường nét đứt mảnh, thanh thoát chuẩn CSKH (inset 8.5px, 1.35px, rgba(154,120,62,0.52))
    const ins = 8.5;
    ctx.save();
    traceRoundedRect(ctx, x + ins, y + ins, w - ins * 2, h - ins * 2, Math.max(8, r - 7));
    ctx.strokeStyle = "rgba(154, 120, 62, 0.52)";
    ctx.lineWidth = 1.35;
    ctx.setLineDash([4.5, 3.2]);
    ctx.lineCap = "butt";
    ctx.stroke();
    ctx.restore();

    // 6. Khung nội dung tầng 2 (.sup-body) ấm dịu có bóng lõm nhẹ nếu bật innerBody
    if (innerBody) {
      const bp = Math.round(innerPad);
      const bx = x + bp;
      const by = y + bp;
      const bw = w - bp * 2;
      const bh = h - bp * 2;
      const br = 13;

      if (bw > 24 && bh > 24) {
        ctx.save();
        traceRoundedRect(ctx, bx, by, bw, bh, br);
        ctx.clip();
        const bodyGrad = ctx.createLinearGradient(0, by, 0, by + bh);
        bodyGrad.addColorStop(0, "#fffcf2");
        bodyGrad.addColorStop(1, "#f8edd2");
        ctx.fillStyle = bodyGrad;
        ctx.fillRect(bx, by, bw, bh);

        // Phủ vân sọc chéo đan cực dịu đồng bộ chất liệu với khung ngoài
        const innerWeave = ctx.createPattern(getLinenWeaveTile(), "repeat");
        if (innerWeave) {
          ctx.save();
          ctx.globalAlpha = 0.6;
          ctx.fillStyle = innerWeave;
          ctx.fillRect(bx, by, bw, bh);
          ctx.restore();
        }

        // Bóng lõm dịu bên trong cạnh trên giống box-shadow: inset 0 2px 8px rgba(130,86,18,0.09)
        const insetGrad = ctx.createLinearGradient(0, by, 0, by + 10);
        insetGrad.addColorStop(0, "rgba(130, 86, 18, 0.11)");
        insetGrad.addColorStop(1, "rgba(130, 86, 18, 0)");
        ctx.fillStyle = insetGrad;
        ctx.fillRect(bx, by, bw, 10);
        ctx.restore();

        // Viền mảnh 1.4px #d4b162 thanh thoát như .sup-body
        ctx.save();
        traceRoundedRect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, br);
        ctx.strokeStyle = "#d4b162";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    scene.textures.addCanvas(key, canvas);
  }

  const img = reg(
    scene.add.image(Math.round(left + w / 2), Math.round(top + h / 2), key)
      .setDisplaySize(w + PAD * 2, h + PAD * 2)
      .setDepth(depth)
  );
  return img;
}

function traceOpenBottomTab(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h);
}

/**
 * Tạo (và cache) texture Canvas2D cho tab kiểu tai bìa hồ sơ gắn liền mép trên panel kem
 * (giống mẫu TRANG BỊ | VẬT DỤNG | THẺ BÀI | PHÔNG NỀN, đồng bộ tuyệt đối với drawCreamBoxPanel).
 */
export function getFolderTabTexture(scene, width, height, active) {
  const w = Math.round(width);
  const h = Math.round(height);
  const PAD_X = 10;
  const PAD_TOP = 10;
  const EXTRA_BOT = 6; // lồng nhẹ phía sau mép trắng trên của panel chính
  const dpr = 2;
  const cw = w + PAD_X * 2;
  const ch = h + PAD_TOP + EXTRA_BOT;
  const key = `folder_tab_v5_${w}x${h}_${active ? "act" : "inact"}`;

  if (!scene.textures.exists(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const x = PAD_X;

    if (active) {
      const y = PAD_TOP;
      const r = 14;
      const bodyH = h + EXTRA_BOT;

      // 1. Đổ bóng nhẹ phía trên chuẩn CSKH (0 -2px 8px rgba(0, 0, 0, 0.14))
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = -1.5;
      traceOpenBottomTab(ctx, x, y, w, h + 2, r);
      ctx.closePath();
      ctx.fillStyle = "#fcf4dc";
      ctx.fill();
      ctx.restore();

      // 2. Thân tab đang chọn kem sáng tinh khiết chuẩn CSKH (#fffdf4 -> #fcf4dc -> #f4e4bc)
      ctx.save();
      traceOpenBottomTab(ctx, x, y, w, bodyH, r);
      ctx.closePath();
      ctx.clip();
      const grad = ctx.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, "#fffdf4");
      grad.addColorStop(0.56, "#fcf4dc");
      grad.addColorStop(1, "#f4e4bc");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, bodyH);

      const tabWeave = ctx.createPattern(getLinenWeaveTile(), "repeat");
      if (tabWeave) {
        ctx.fillStyle = tabWeave;
        ctx.fillRect(x, y, w, bodyH);
      }

      // Ánh sáng trắng trong mép trên (inset 0 2px 0 rgba(255,255,255,0.9))
      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
      ctx.lineWidth = 1.6;
      traceOpenBottomTab(ctx, x + 3, y + 3.5, w - 6, h + 2, Math.max(6, r - 3));
      ctx.stroke();
      ctx.restore();

      // 3. Viền trắng tinh 3px (#ffffff) sắc nét ở 3 cạnh trái-trên-phải (không viền nâu nặng)
      ctx.save();
      traceOpenBottomTab(ctx, x + 1.5, y + 1.5, w - 3, h + 4, Math.max(6, r - 1.5));
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    } else {
      const dropY = 6; // thấp hơn tab đang chọn 6px chuẩn CSKH (46px vs 40px)
      const y = PAD_TOP + dropY;
      const r = 13;
      const bodyH = h - dropY + EXTRA_BOT;

      // 1. Bóng mềm ngoài
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.14)";
      ctx.shadowBlur = 5;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      traceOpenBottomTab(ctx, x, y, w, h - dropY + 2, r);
      ctx.closePath();
      ctx.fillStyle = "#cfb078";
      ctx.fill();
      ctx.restore();

      // 2. Thân tab chưa chọn vàng mật ong ấm chuẩn CSKH (#e5cb9b -> #cfb078 -> #be9c62)
      ctx.save();
      traceOpenBottomTab(ctx, x, y, w, bodyH, r);
      ctx.closePath();
      ctx.clip();
      const grad = ctx.createLinearGradient(0, y, 0, y + h - dropY);
      grad.addColorStop(0, "#e5cb9b");
      grad.addColorStop(0.58, "#cfb078");
      grad.addColorStop(1, "#be9c62");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, bodyH);

      // Ánh sáng nhẹ mép trên (inset 0 1.5px 0 rgba(255,250,236,0.45))
      ctx.strokeStyle = "rgba(255, 250, 236, 0.45)";
      ctx.lineWidth = 1.4;
      traceOpenBottomTab(ctx, x + 2, y + 2.5, w - 4, h - dropY + 2, Math.max(5, r - 2));
      ctx.stroke();
      ctx.restore();

      // 3. Viền kem sáng mờ 1.8px (rgba(255, 248, 232, 0.72)) thanh thoát như CSKH
      ctx.save();
      traceOpenBottomTab(ctx, x + 0.9, y + 0.9, w - 1.8, h - dropY + 3, Math.max(5, r - 0.9));
      ctx.strokeStyle = "rgba(255, 248, 232, 0.72)";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    scene.textures.addCanvas(key, canvas);
  }

  return { key, cw, ch, padX: PAD_X, padTop: PAD_TOP, extraBot: EXTRA_BOT };
}

/**
 * Cập nhật visual (texture + vị trí + depth + chữ) cho một tab hồ sơ đặt gọn sau mép trắng trên panel.
 * Cả tab Active lẫn Inactive đều nằm sau đường viền trắng liền mạch của panel chính (depth = panelDepth - 1).
 */
export function applyFolderTabStyle(scene, img, txt, {
  x,
  panelTopY,
  w,
  h,
  active,
  panelDepth = 2,
}) {
  const { key, cw, ch, padTop } = getFolderTabTexture(scene, w, h, active);
  const topY = panelTopY - h;
  img.setTexture(key);
  img.setDisplaySize(cw, ch);
  img.setOrigin(0.5, 0);
  img.setPosition(Math.round(x + w / 2), Math.round(topY - padTop));
  // Cả 2 trạng thái đều lồng gọn sau đường viền trắng trên của panel để có chân cách biệt sạch sẽ
  img.setDepth(Math.max(0, panelDepth - 1));

  if (txt) {
    txt.setPosition(Math.round(x + w / 2), Math.round(topY + h / 2 + (active ? 0 : 3)));
    txt.setColor(active ? "#4a2805" : "#56300a");
    txt.setShadow(0, 0, "transparent", 0, false, false);
    txt.setDepth(panelDepth);
  }
}

/**
 * Vẽ khung Panel ngoài chuẩn phong cách Trung Tâm Hỗ Trợ (CSKH) — tái sử dụng drawCreamBoxPanel.
 */
export function drawCreamModalPanel(scene, {
  left,
  top,
  width,
  height,
  radius = 22,
  depth = 200,
  title = null,
  titleWidth = 260,
  titleHeight = 46,
  onClose = null,
  push = null,
} = {}) {
  const reg = (o) => (typeof push === "function" ? push(o) : o);

  // Tái sử dụng trực tiếp drawCreamBoxPanel để 100% đồng nhất toàn game
  const bg = drawCreamBoxPanel(scene, {
    left,
    top,
    width,
    height,
    radius,
    depth: depth + 1,
    push: reg,
  });
  const shadow = bg;

  // 3. Thanh tiêu đề pill vàng nổi lên trên mép (giống NẠP TIỀN)
  let titleText = null;
  if (title) {
    const tx = left + width / 2;
    const ty = top - titleHeight / 2;
    const tr = titleHeight / 2;

    const tg = reg(scene.add.graphics().setDepth(depth + 4));
    // Bóng pill
    tg.fillStyle(0x000000, 0.26);
    tg.fillRoundedRect(tx - titleWidth / 2 + 2, ty + 4, titleWidth, titleHeight, tr);
    // Gradient vàng mật ong
    tg.fillGradientStyle(0xf3c44d, 0xf3c44d, 0xb57714, 0xb57714, 1);
    tg.fillRoundedRect(tx - titleWidth / 2, ty, titleWidth, titleHeight, tr);
    // Gloss sáng phía trên
    tg.fillStyle(0xffffff, 0.36);
    tg.fillRoundedRect(tx - titleWidth / 2 + 12, ty + 4, titleWidth - 24, titleHeight * 0.34, tr - 6);
    // Viền nâu vàng đậm
    tg.lineStyle(2.5, 0x8a5610, 1);
    tg.strokeRoundedRect(tx - titleWidth / 2, ty, titleWidth, titleHeight, tr);

    titleText = reg(
      scene.add.text(tx, ty + titleHeight / 2, title, {
        fontFamily: "Signika",
        fontSize: "20px",
        color: "#4a2000",
        fontStyle: "bold",
        stroke: "#fff5c8",
        strokeThickness: 1.5,
      }).setOrigin(0.5).setDepth(depth + 5)
    );
  }

  // 4. Nút đóng X bóng đồng bộ Chat (assets/ui/shared/close.png) nhô ở góc trên phải
  let closeZone = null;
  if (typeof onClose === "function") {
    const closeR = 21;
    const closeX = left + width;
    const closeY = top;

    const mountCloseImg = () => {
      if (!scene?.sys?.isActive?.()) return;
      const closeBtn = reg(
        scene.add.image(closeX, closeY, "close_btn")
          .setDisplaySize(closeR * 2.15, closeR * 2.15)
          .setDepth(depth + 6)
      );
      closeZone?.on("pointerover", () => closeBtn.setAlpha(0.82));
      closeZone?.on("pointerout",  () => closeBtn.setAlpha(1));
    };

    closeZone = reg(
      scene.add.zone(closeX, closeY, closeR * 2.5, closeR * 2.5)
        .setInteractive({ cursor: "pointer" })
        .setDepth(depth + 7)
    );
    closeZone.on("pointerup", onClose);

    if (scene.textures.exists("close_btn")) {
      mountCloseImg();
    } else if (scene.load) {
      scene.load.image("close_btn", "assets/ui/shared/close.png");
      scene.load.once("filecomplete-image-close_btn", mountCloseImg);
      scene.load.start();
    }
  }

  return { shadow, bg, titleText, closeZone };
}

/**
 * Vẽ hộp nội dung kem sáng bo góc bên trong Panel (giống .topup-amount-box / .topup-main-box).
 */
export function drawCreamInnerBox(scene, {
  left,
  top,
  width,
  height,
  radius = 14,
  depth = 201,
  fillColor = 0xfffbee,
  fillAlpha = 0.92,
  borderColor = 0xc49a3a,
  borderAlpha = 0.5,
  push = null,
} = {}) {
  const reg = (o) => (typeof push === "function" ? push(o) : o);
  const g = reg(scene.add.graphics().setDepth(depth));
  g.fillStyle(fillColor, fillAlpha);
  g.fillRoundedRect(left, top, width, height, radius);
  g.lineStyle(1.5, borderColor, borderAlpha);
  g.strokeRoundedRect(left, top, width, height, radius);
  return g;
}

/**
 * Vẽ khung viền sọc chéo trắng–xanh 3D dạng ống bóng (rỗng giữa + đổ bóng lõm vào sân khấu bên trong)
 * bằng Canvas2D 2x HiDPI — dùng phủ lên khung preview nhân vật/phông nền trong Túi Đồ & Cửa Hàng.
 */
export function drawCandyStripedFrame(scene, {
  left,
  top,
  width,
  height,
  radius = 16,
  borderWidth = 5.2,
  depth = 9,
  push = null,
} = {}) {
  const reg = (o) => (typeof push === "function" ? push(o) : o);
  const w = Math.round(width);
  const h = Math.round(height);
  const r = Math.round(radius);
  const bw = Number(borderWidth) || 5.2;
  const PAD = 14;
  const dpr = 2;
  const cw = w + PAD * 2;
  const ch = h + PAD * 2;
  const key = `candy_striped_frame_v2_${w}x${h}_r${r}_b${Math.round(bw * 10)}`;

  if (!scene.textures.exists(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const x = PAD;
    const y = PAD;
    const ix = x + bw;
    const iy = y + bw;
    const iw = w - bw * 2;
    const ih = h - bw * 2;
    const innerR = Math.max(7, r - bw * 0.72);

    // 1. Đổ bóng mềm ngoài khung lên nền kem
    ctx.save();
    ctx.shadowColor = "rgba(65, 44, 14, 0.28)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2.5;
    traceRoundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    // 2. Đục rỗng phần giữa (chỉ giữ bóng ngoài + chuẩn bị vẽ vành ống sọc)
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    traceRoundedRect(ctx, ix, iy, iw, ih, innerR);
    ctx.fill();
    ctx.restore();

    // 3. Vẽ vành sọc chéo trắng–xanh nhạt thưa 3D giống mẫu Leona
    const rimCvs = document.createElement("canvas");
    rimCvs.width = cw * dpr;
    rimCvs.height = ch * dpr;
    const rctx = rimCvs.getContext("2d");
    rctx.scale(dpr, dpr);

    rctx.save();
    traceRoundedRect(rctx, x, y, w, h, r);
    rctx.clip();

    // Nền trắng tinh chủ đạo
    rctx.fillStyle = "#ffffff";
    rctx.fillRect(x, y, w, h);

    // Sọc chéo xanh trời nhạt dịu (+45° nghiêng từ trên-trái xuống dưới-phải, thưa đều như ảnh mẫu)
    const skyGrad = rctx.createLinearGradient(0, y, 0, y + h);
    skyGrad.addColorStop(0, "#70dafc");
    skyGrad.addColorStop(1, "#3ebdf0");
    rctx.fillStyle = skyGrad;

    const period = 32;
    const cyanW  = 12;
    for (let d = -h - period; d < w + h + period; d += period) {
      rctx.beginPath();
      rctx.moveTo(x + d, y);
      rctx.lineTo(x + d + cyanW, y);
      rctx.lineTo(x + d + cyanW + h, y + h);
      rctx.lineTo(x + d + h, y + h);
      rctx.closePath();
      rctx.fill();
    }

    // Hiệu ứng khối ống tròn 3D nhẹ ở cạnh trên & đáy vành
    const topGloss = rctx.createLinearGradient(0, y, 0, y + bw + 2);
    topGloss.addColorStop(0, "rgba(255, 255, 255, 0.56)");
    topGloss.addColorStop(0.55, "rgba(255, 255, 255, 0.12)");
    topGloss.addColorStop(1, "rgba(0, 45, 90, 0.18)");
    rctx.fillStyle = topGloss;
    rctx.fillRect(x, y, w, bw + 2);

    const botShade = rctx.createLinearGradient(0, y + h - bw - 2, 0, y + h);
    botShade.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    botShade.addColorStop(0.6, "rgba(0, 40, 80, 0.14)");
    botShade.addColorStop(1, "rgba(0, 35, 75, 0.34)");
    rctx.fillStyle = botShade;
    rctx.fillRect(x, y + h - bw - 2, w, bw + 2);
    rctx.restore();

    // Đục lỗ rỗng phần sân khấu giữa
    rctx.save();
    rctx.globalCompositeOperation = "destination-out";
    traceRoundedRect(rctx, ix, iy, iw, ih, innerR);
    rctx.fill();
    rctx.restore();

    // Dán vành sọc lên canvas chính
    ctx.drawImage(rimCvs, 0, 0, cw, ch);

    // 4. Đổ bóng lõm mềm vào bên trong 4 cạnh sân khấu (tạo chiều sâu như ảnh 1)
    ctx.save();
    traceRoundedRect(ctx, ix, iy, iw, ih, innerR);
    ctx.clip();

    const tSh = ctx.createLinearGradient(0, iy, 0, iy + 14);
    tSh.addColorStop(0, "rgba(0, 18, 42, 0.48)");
    tSh.addColorStop(1, "rgba(0, 18, 42, 0)");
    ctx.fillStyle = tSh;
    ctx.fillRect(ix, iy, iw, 14);

    const bSh = ctx.createLinearGradient(0, iy + ih - 10, 0, iy + ih);
    bSh.addColorStop(0, "rgba(0, 18, 42, 0)");
    bSh.addColorStop(1, "rgba(0, 18, 42, 0.32)");
    ctx.fillStyle = bSh;
    ctx.fillRect(ix, iy + ih - 10, iw, 10);

    const lSh = ctx.createLinearGradient(ix, 0, ix + 10, 0);
    lSh.addColorStop(0, "rgba(0, 18, 42, 0.34)");
    lSh.addColorStop(1, "rgba(0, 18, 42, 0)");
    ctx.fillStyle = lSh;
    ctx.fillRect(ix, iy, 10, ih);

    const rSh = ctx.createLinearGradient(ix + iw - 10, 0, ix + iw, 0);
    rSh.addColorStop(0, "rgba(0, 18, 42, 0)");
    rSh.addColorStop(1, "rgba(0, 18, 42, 0.34)");
    ctx.fillStyle = rSh;
    ctx.fillRect(ix + iw - 10, iy, 10, ih);
    ctx.restore();

    // 5. Viền mảnh tinh tế ở mép ngoài & mép trong vành sọc
    ctx.save();
    traceRoundedRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
    ctx.strokeStyle = "rgba(40, 118, 168, 0.38)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    traceRoundedRect(ctx, ix + 0.5, iy + 0.5, iw - 1, ih - 1, innerR);
    ctx.strokeStyle = "rgba(8, 72, 128, 0.48)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    scene.textures.addCanvas(key, canvas);
  }

  return reg(
    scene.add.image(Math.round(left + w / 2), Math.round(top + h / 2), key)
      .setDisplaySize(cw, ch)
      .setDepth(depth)
  );
}
