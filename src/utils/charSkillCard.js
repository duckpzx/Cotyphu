import { SERVER_URL } from "../config.js";

let _cache = null;
let _pending = null;

export async function loadCharSkills() {
  if (_cache) return _cache;
  if (_pending) return _pending;
  _pending = fetch(`${SERVER_URL}/characters/skills`)
    .then(r => r.json())
    .then(j => {
      _cache = Array.isArray(j?.data) ? j.data : [];
      return _cache;
    })
    .catch(() => [])
    .finally(() => { _pending = null; });
  return _pending;
}

export function findCharSkill(skills, charId, charName) {
  if (!Array.isArray(skills) || !skills.length) return null;
  if (charId) {
    const byId = skills.find(s => Number(s.character_id) === Number(charId));
    if (byId) return byId;
  }
  if (charName) {
    const clean = String(charName).replace(/ /g, "_").toLowerCase();
    const byName = skills.find(s => String(s.character_name || "").replace(/ /g, "_").toLowerCase() === clean);
    if (byName) return byName;
  }
  return null;
}

/**
 * Vẽ khay lõm 3D mềm bằng Canvas2D 2x đồng bộ 100% với rãnh lõm CSKH / Bạn Bè / Tarot
 * (#dfca9e -> #ead8b2 -> #f4e8ca -> #f9f0d8, bóng lõm mượt, viền mảnh dịu).
 * Dùng chung cho khung thông tin bên dưới ảnh nhân vật trong BagScene & ShopScene.
 */
export function drawRecessedInfoTray(scene, push, cx, topY, w, h, radius = 14) {
  const rw = Math.round(w);
  const rh = Math.round(h);
  const rr = Math.round(radius);
  const PAD = 4;
  const dpr = 2;
  const cw = rw + PAD * 2;
  const ch = rh + PAD * 2;
  const key = `recessed_info_tray_cskh_v1_${rw}x${rh}_r${rr}`;

  if (!scene.textures.exists(key)) {
    const cvs = document.createElement("canvas");
    cvs.width = cw * dpr;
    cvs.height = ch * dpr;
    const ctx = cvs.getContext("2d");
    ctx.scale(dpr, dpr);

    const x = PAD;
    const y = PAD;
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

    // 1) Gờ sáng kem trắng mảnh ở đáy ngoài (0 1.5px 0 rgba(255,252,240,0.82))
    ctx.save();
    traceRR(x, y + 1.5, rw, rh, rr);
    ctx.fillStyle = "rgba(255, 252, 240, 0.82)";
    ctx.fill();
    ctx.restore();

    // 2) Nền rãnh lõm đồng bộ CSKH (#dfca9e -> #ead8b2 -> #f4e8ca -> #f9f0d8)
    ctx.save();
    traceRR(x, y, rw, rh, rr);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, y, 0, y + rh);
    grad.addColorStop(0.00, "#dfca9e");
    grad.addColorStop(0.26, "#ead8b2");
    grad.addColorStop(0.72, "#f4e8ca");
    grad.addColorStop(1.00, "#f9f0d8");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, rw, rh);

    // Bóng lõm mượt ở cạnh trên và 2 mép trái/phải
    const topSh = ctx.createLinearGradient(0, y, 0, y + 12);
    topSh.addColorStop(0, "rgba(132, 96, 44, 0.22)");
    topSh.addColorStop(0.55, "rgba(132, 96, 44, 0.08)");
    topSh.addColorStop(1, "rgba(132, 96, 44, 0)");
    ctx.fillStyle = topSh;
    ctx.fillRect(x, y, rw, 12);

    const leftSh = ctx.createLinearGradient(x, 0, x + 7, 0);
    leftSh.addColorStop(0, "rgba(132, 96, 44, 0.10)");
    leftSh.addColorStop(1, "rgba(132, 96, 44, 0)");
    ctx.fillStyle = leftSh;
    ctx.fillRect(x, y, 7, rh);

    const rightSh = ctx.createLinearGradient(x + rw - 7, 0, x + rw, 0);
    rightSh.addColorStop(0, "rgba(132, 96, 44, 0)");
    rightSh.addColorStop(1, "rgba(132, 96, 44, 0.10)");
    ctx.fillStyle = rightSh;
    ctx.fillRect(x + rw - 7, y, 7, rh);
    ctx.restore();

    // 3) Viền mảnh dịu chuẩn CSKH (1.2px rgba(176, 138, 76, 0.50))
    ctx.save();
    traceRR(x + 0.5, y + 0.5, rw - 1, rh - 1, rr);
    ctx.strokeStyle = "rgba(176, 138, 76, 0.52)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    scene.textures.addCanvas(key, cvs);
  }

  return push(
    scene.add.image(Math.round(cx), Math.round(topY + rh / 2), key)
      .setDisplaySize(cw, ch)
      .setDepth(3)
  );
}

function _getSkillOrbTexture(scene, colorInt) {
  const hex = (Number(colorInt) >>> 0).toString(16).padStart(6, "0");
  const key = `skill_card_orb_v3_tarot_${hex}`;
  if (scene.textures.exists(key)) return key;

  const DPR = 4;
  const S = 18;
  const cvs = document.createElement("canvas");
  cvs.width = S * DPR;
  cvs.height = S * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);

  const cx = S / 2, cy = S / 2;
  const r = 6.6;
  const rC = (colorInt >> 16) & 0xff;
  const gC = (colorInt >> 8) & 0xff;
  const bC = colorInt & 0xff;
  const mix = (a, b, t) => Math.round(a + (b - a) * t);
  const hiCol   = `rgb(${mix(rC,255,0.58)},${mix(gC,255,0.58)},${mix(bC,255,0.58)})`;
  const midCol  = `rgb(${rC},${gC},${bC})`;
  const darkCol = `rgb(${mix(rC,0,0.34)},${mix(gC,0,0.34)},${mix(bC,0,0.34)})`;

  ctx.save();
  ctx.shadowColor = "rgba(60, 30, 5, 0.36)";
  ctx.shadowBlur = 2.0;
  ctx.shadowOffsetY = 1.0;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  const rg = ctx.createRadialGradient(cx - 2.1, cy - 2.3, 0.8, cx, cy, r);
  rg.addColorStop(0.0, hiCol);
  rg.addColorStop(0.58, midCol);
  rg.addColorStop(1.0, darkCol);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = rg;
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
  ctx.beginPath();
  ctx.ellipse(cx - 2.1, cy - 2.4, 2.0, 1.3, -0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 0.85, 0, Math.PI * 2);
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = "rgba(95, 56, 14, 0.48)";
  ctx.stroke();

  // Downsample mượt giống TarotScene (_getColorOrbTexture)
  const crisp = document.createElement("canvas");
  crisp.width = 22;
  crisp.height = 22;
  const cCtx = crisp.getContext("2d");
  cCtx.imageSmoothingEnabled = true;
  cCtx.imageSmoothingQuality = "high";
  cCtx.drawImage(cvs, 0, 0, 22, 22);

  scene.textures.addCanvas(key, crisp);
  return key;
}

function _drawTarotRecessedBox(scene, push, bx, by, bw, bh, rad = 12) {
  const rw = Math.round(bw);
  const rh = Math.round(bh);
  const rr = Math.round(rad);
  const PAD = 4;
  const DPR = 2;
  const cw = rw + PAD * 2;
  const ch = rh + PAD * 2;
  const bKey = `skill_tarot_recessed_v1_${rw}x${rh}_r${rr}`;

  if (!scene.textures.exists(bKey)) {
    const cvs = document.createElement("canvas");
    cvs.width = cw * DPR;
    cvs.height = ch * DPR;
    const ctx = cvs.getContext("2d");
    ctx.scale(DPR, DPR);
    const x = PAD, y = PAD;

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

    // 1) Gờ sáng trắng kem ở mép dưới ngoài (tạo ảo giác khắc lõm 3D giống Thẻ Bài)
    ctx.save();
    traceRR(x, y + 1.5, rw, rh, rr);
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.fill();
    ctx.restore();

    // 2) Nền rãnh vàng kem ấm dịu (#e2cca0 -> #ecdcb6 -> #f4e8ca) + bóng lõm cạnh trên & 2 mép
    ctx.save();
    traceRR(x, y, rw, rh, rr);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, y, 0, y + rh);
    grad.addColorStop(0, "#e2cca0");
    grad.addColorStop(0.36, "#ecdcb6");
    grad.addColorStop(1, "#f4e8ca");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, rw, rh);

    const topShade = ctx.createLinearGradient(0, y, 0, y + 10);
    topShade.addColorStop(0, "rgba(105, 68, 15, 0.25)");
    topShade.addColorStop(0.5, "rgba(105, 68, 15, 0.09)");
    topShade.addColorStop(1, "rgba(105, 68, 15, 0)");
    ctx.fillStyle = topShade;
    ctx.fillRect(x, y, rw, 10);

    const leftShade = ctx.createLinearGradient(x, 0, x + 6, 0);
    leftShade.addColorStop(0, "rgba(105, 68, 15, 0.11)");
    leftShade.addColorStop(1, "rgba(105, 68, 15, 0)");
    ctx.fillStyle = leftShade;
    ctx.fillRect(x, y, 6, rh);

    const rightShade = ctx.createLinearGradient(x + rw - 6, 0, x + rw, 0);
    rightShade.addColorStop(0, "rgba(105, 68, 15, 0)");
    rightShade.addColorStop(1, "rgba(105, 68, 15, 0.10)");
    ctx.fillStyle = rightShade;
    ctx.fillRect(x + rw - 6, y, 6, rh);
    ctx.restore();

    // 3) Viền rãnh nâu mảnh đậm phía trên, dịu dần xuống dưới
    ctx.save();
    traceRR(x + 0.5, y + 0.5, rw - 1, rh - 1, rr);
    const bGrad = ctx.createLinearGradient(0, y, 0, y + rh);
    bGrad.addColorStop(0, "rgba(148, 106, 44, 0.74)");
    bGrad.addColorStop(0.55, "rgba(176, 138, 76, 0.54)");
    bGrad.addColorStop(1, "rgba(196, 160, 98, 0.42)");
    ctx.strokeStyle = bGrad;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    scene.textures.addCanvas(bKey, cvs);
  }

  return push(
    scene.add.image(Math.round(bx + rw / 2), Math.round(by + rh / 2), bKey)
      .setDisplaySize(cw, ch)
      .setDepth(4)
  );
}

function _buildSkillItems(skill) {
  if (!skill) return [];
  const items = [];
  if (skill.passive_name || skill.passive_desc) {
    items.push({
      tag: "Nội tại",
      tagColor: "#14532d",
      orbColor: 0x16a34a,
      name: skill.passive_name || "Nội tại",
      desc: skill.passive_desc || "",
    });
  }
  if (skill.active_name || skill.active_desc) {
    items.push({
      tag: "Chủ động",
      tagColor: "#7c2d12",
      orbColor: 0xe84060,
      name: skill.active_name || "Chủ động",
      desc: skill.active_desc || "",
    });
  }
  return items;
}

const SKILL_BOX_LAYOUT = {
  hdrH: 20,
  padTop: 6,
  hdrDescGap: 3,
  sectionGap: 11,
  padBot: 7,
};

function _resolveSkillBoxMetrics(w, opts = {}) {
  const flat = Boolean(opts.flat);
  const padX = opts.padX ?? (flat ? 4 : 10);
  const descFont = Math.min(12.2, (opts.fontSize ?? (flat ? 12 : 11.2)));
  const lineSpacing = Math.min(2.5, opts.lineSpacing ?? (flat ? 2.2 : 1.5));
  return {
    flat,
    padX,
    descFont,
    lineSpacing,
    textW: w - padX * 2,
    hdrH: SKILL_BOX_LAYOUT.hdrH,
    padTop: flat ? 2 : SKILL_BOX_LAYOUT.padTop,
    hdrDescGap: flat ? 3 : SKILL_BOX_LAYOUT.hdrDescGap,
    sectionGap: flat ? 13 : SKILL_BOX_LAYOUT.sectionGap,
    padBot: flat ? 4 : SKILL_BOX_LAYOUT.padBot,
  };
}

/**
 * Đo trước chiều cao của 1 ô kỹ năng gộp (Nội tại + Chủ động)
 * để căn giữa dọc chuẩn trong khay lõm của ShopScene & BagScene.
 */
export function measureCharSkillBox(scene, w, skill, opts = {}) {
  const items = _buildSkillItems(skill);
  if (!items.length) return 0;

  const m = _resolveSkillBoxMetrics(w, opts);
  let total = m.padTop + m.padBot;

  items.forEach((it, idx) => {
    const t = scene.add.text(-9999, -9999, it.desc, {
      fontFamily: "Signika", fontSize: `${m.descFont}px`, fontStyle: "bold",
      wordWrap: { width: m.textW }, lineSpacing: m.lineSpacing, resolution: 2,
    });
    const descH = t.height;
    t.destroy();
    total += m.hdrH + m.hdrDescGap + descH + (idx > 0 ? m.sectionGap : 0);
  });

  return Math.round(total);
}

/**
 * Vẽ 1 ô kỹ năng gộp (Nội tại + Chủ động):
 * - Mặc định: 1 khung rãnh lõm 3D vàng kem ấm bao trọn cả Nội tại & Chủ động
 * - Khi opts.flat = true (Mẫu 4 tối giản): đặt thẳng trên nền kem, bỏ khung phụ, chữ nâu đậm sắc nét 2x
 */
export function renderCharSkillBox(scene, push, cx, topY, w, skill, opts = {}) {
  const items = _buildSkillItems(skill);
  if (!items.length) return 0;

  const m = _resolveSkillBoxMetrics(w, opts);
  const left = Math.round(cx - w / 2);
  const startY = Math.round(topY);

  const measured = items.map((it) => {
    const descTxt = scene.add.text(0, 0, it.desc, {
      fontFamily: "Signika",
      fontSize: `${m.descFont}px`,
      color: m.flat ? "#5c340e" : "#432206",
      fontStyle: "bold",
      wordWrap: { width: m.textW },
      lineSpacing: m.lineSpacing,
      resolution: 2,
    });
    return { it, descTxt, descH: descTxt.height };
  });

  const totalH = Math.round(
    m.padTop +
    m.padBot +
    measured.reduce((acc, row, idx) => acc + m.hdrH + m.hdrDescGap + row.descH + (idx > 0 ? m.sectionGap : 0), 0)
  );

  // 1) Khung rãnh lõm 3D (bỏ qua khi ở chế độ flat Mẫu 4)
  if (!m.flat) {
    _drawTarotRecessedBox(scene, push, left, startY, w, totalH, 12);
  }

  let yy = startY + m.padTop;

  measured.forEach(({ it, descTxt, descH }, idx) => {
    if (idx > 0) {
      const divY = Math.round(yy + Math.floor(m.sectionGap / 2));
      const dg = push(scene.add.graphics().setDepth(6));
      if (m.flat) {
        // Đường gạch đứt mảnh tinh tế trên nền kem
        dg.lineStyle(1, 0x9a783e, 0.42);
        const x0 = left + m.padX;
        const x1 = left + w - m.padX;
        for (let dx = x0; dx < x1; dx += 7) {
          dg.lineBetween(dx, divY, Math.min(dx + 4, x1), divY);
        }
      } else {
        dg.lineStyle(1, 0xa47834, 0.34);
        dg.lineBetween(left + m.padX, divY, left + w - m.padX, divY);
        dg.lineStyle(1, 0xffffff, 0.42);
        dg.lineBetween(left + m.padX, divY + 1, left + w - m.padX, divY + 1);
      }
      yy += m.sectionGap;
    }

    const nameCY = yy + m.hdrH / 2;

    // 2) Viên ngọc tròn 3D sắc nét bên trái
    const orbKey = _getSkillOrbTexture(scene, it.orbColor);
    const orbSize = m.flat ? 18 : 18;
    const orbX = m.flat ? Math.round(left + m.padX + orbSize / 2) : Math.round(left + 16);
    push(
      scene.add.image(orbX, Math.round(nameCY), orbKey)
        .setDisplaySize(orbSize, orbSize)
        .setOrigin(0.5)
        .setDepth(6)
    );

    if (m.flat) {
      // 3) Nhãn màu gọn sắc nét bên phải (Nội tại xanh lá / Chủ động đỏ hồng)
      const tagColor = it.tag === "Nội tại" ? "#15803d" : "#be123c";
      const tagTxt = push(
        scene.add.text(left + w - m.padX, nameCY, it.tag, {
          fontFamily: "Signika", fontSize: "11px", color: tagColor, fontStyle: "bold", resolution: 2,
        }).setOrigin(1, 0.5).setDepth(7)
      );

      // 4) Tên kỹ năng nâu đậm sắc nét (không viền trắng nhòe)
      const nameX = Math.round(orbX + orbSize / 2 + 6);
      const maxNameW = Math.max(60, (left + w - m.padX - tagTxt.width) - nameX - 8);
      const nameTxt = push(
        scene.add.text(nameX, nameCY, it.name, {
          fontFamily: "Signika", fontSize: "13.5px", color: "#3d1d00", fontStyle: "bold", resolution: 2,
        }).setOrigin(0, 0.5).setDepth(6)
      );
      if (nameTxt.width > maxNameW) {
        nameTxt.setScale(Math.max(0.80, maxNameW / nameTxt.width));
      }
    } else {
      // 3) Pill "Nội tại" / "Chủ động" bên phải
      const tagTxt = push(
        scene.add.text(0, nameCY, it.tag, {
          fontFamily: "Signika", fontSize: "10.5px", color: it.tagColor, fontStyle: "bold", resolution: 2,
        }).setOrigin(1, 0.5).setDepth(7)
      );
      const pillPadX = 7;
      const pillW = Math.ceil(tagTxt.width) + pillPadX * 2;
      const pillH = 17;
      const pillX = left + w - 8 - pillW;
      const pillY = nameCY - pillH / 2;

      const pillG = push(scene.add.graphics().setDepth(6));
      pillG.fillStyle(0xfff9ea, 0.90);
      pillG.fillRoundedRect(pillX, pillY, pillW, pillH, pillH / 2);
      pillG.lineStyle(1, 0xc29a56, 0.68);
      pillG.strokeRoundedRect(pillX, pillY, pillW, pillH, pillH / 2);
      tagTxt.setX(pillX + pillW - pillPadX);

      // 4) Tên kỹ năng trắng nổi viền nâu đậm
      const nameX = left + 26;
      const maxNameW = Math.max(60, pillX - nameX - 6);
      const nameTxt = push(
        scene.add.text(nameX, nameCY, it.name, {
          fontFamily: "Signika", fontSize: "13.2px", color: "#ffffff", fontStyle: "bold",
          stroke: "#4f2505", strokeThickness: 2.6, resolution: 2,
        }).setOrigin(0, 0.5).setDepth(6)
      );
      if (nameTxt.width > maxNameW) {
        nameTxt.setScale(Math.max(0.76, maxNameW / nameTxt.width));
      }
    }

    // 5) Mô tả kỹ năng sắc nét
    descTxt.setPosition(left + m.padX, yy + m.hdrH + m.hdrDescGap).setOrigin(0, 0).setDepth(6);
    push(descTxt);

    yy += m.hdrH + m.hdrDescGap + descH;
  });

  return totalH;
}
