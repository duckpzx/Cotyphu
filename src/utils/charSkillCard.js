import { SERVER_URL } from "../config.js";
import { CRAFTPIX_SKILL_ICONS } from "../shared/craftpixSkills.js";
import { CHARACTER_SKILL_ICON_IDS, getCharacterSkillIcon } from "../shared/characterSkillIcons.js";
import { applySkinPerksToSkill, getSkinTierPerks } from "../shared/skinPerks.js";

export function preloadCharacterSkillIcons(scene) {
  for (const id of CHARACTER_SKILL_ICON_IDS) {
    const key = `skill_icon_${id}`;
    if (!scene.textures.exists(key)) scene.load.image(key, `assets/gameplay/skills/${id}.png`);
  }
}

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

function _buildSkillItems(skill, skinNum = 1) {
  if (!skill) return [];
  const eff = applySkinPerksToSkill(skill, skinNum) || skill;
  const perks = getSkinTierPerks(skinNum);
  const items = [];
  if (eff.passive_name || eff.passive_desc) {
    const cdTurns = Number(eff.passive_cooldown_turns || 3);
    const durTurns = Number(eff.passive_duration_turns || 2);
    const passiveLead = "NỘI TẠI";
    const passiveVal = perks.skinNumber >= 3
      ? `Hồi ${cdTurns}L · ${durTurns}L`
      : `Hồi ${cdTurns}L`;
    items.push({
      kind: "passive",
      tag: `${passiveLead} · ${passiveVal}`,
      tagLead: passiveLead,
      tagVal: passiveVal,
      tagColor: "#14532d",
      name: eff.passive_name || "Nội tại",
      desc: eff.passive_desc || "",
      icon: getCharacterSkillIcon(eff.passive_type, "passive"),
    });
  }
  if (eff.active_name || eff.active_desc) {
    const cost = Number(eff.energy_cost || 100);
    const activeLead = `${cost} NỘ`;
    const activeVal = perks.skinNumber >= 2 ? `+${perks.energyGainPct}% tích` : "";
    items.push({
      kind: "active",
      tag: activeVal ? `${activeLead} · ${activeVal}` : activeLead,
      tagLead: activeLead,
      tagVal: activeVal,
      tagColor: "#7c2d12",
      name: eff.active_name || "Chủ động",
      desc: eff.active_desc || "",
      icon: getCharacterSkillIcon(eff.active_type, "active"),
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
  const padX = opts.padX ?? (flat ? 6 : 10);
  const descFont = Math.min(12.0, (opts.fontSize ?? (flat ? 11.6 : 11.2)));
  const lineSpacing = Math.min(2.2, opts.lineSpacing ?? (flat ? 1.8 : 1.5));
  const textIndent = flat ? 56 : 48;
  const skinNum = Number(opts.skinNum || 1);
  const fixedRowH = opts.fixedRowH ?? (flat ? 60 : 56);
  return {
    flat,
    padX,
    textIndent,
    skinNum,
    fixedRowH,
    descFont,
    lineSpacing,
    textW: Math.max(110, w - textIndent - padX - 8),
    hdrH: SKILL_BOX_LAYOUT.hdrH,
    padTop: flat ? 2 : SKILL_BOX_LAYOUT.padTop,
    hdrDescGap: flat ? 2 : SKILL_BOX_LAYOUT.hdrDescGap,
    sectionGap: flat ? 8 : 9,
    padBot: flat ? 2 : SKILL_BOX_LAYOUT.padBot,
  };
}

/**
 * Cắt gọn mô tả kỹ năng tối đa `maxLines` dòng, nếu dài hơn tự thêm "..." ở cuối.
 */
function _clampTextToLines(textObj, rawText, maxLines = 2) {
  const clean = String(rawText || "").replace(/\s+/g, " ").trim();
  textObj.setText(clean);
  const wrapped = textObj.getWrappedText(clean);
  if (!Array.isArray(wrapped) || wrapped.length <= maxLines) {
    return clean;
  }
  const head = wrapped.slice(0, maxLines - 1).join("\n");
  let lastLine = wrapped[maxLines - 1] || "";
  // Cắt dần cuối dòng cuối đến khi ghép "..." vẫn nằm gọn trong 1 dòng
  while (lastLine.length > 2) {
    const candidate = `${head ? head + "\n" : ""}${lastLine.trimEnd()}...`;
    const check = textObj.getWrappedText(candidate);
    if (check.length <= maxLines) {
      textObj.setText(candidate);
      return candidate;
    }
    lastLine = lastLine.slice(0, -1);
  }
  const fallback = `${head ? head + "\n" : ""}...`;
  textObj.setText(fallback);
  return fallback;
}

const _skillAccentCache = new Map();

/**
 * Tự trích xuất màu chủ đạo rực rỡ nhất trực tiếp từ ảnh kỹ năng (cache theo iconKey)
 * để mỗi thẻ kỹ năng có dải nền gradient chuyển sắc đồng bộ hoàn toàn với sắc tố của kỹ năng đó.
 */
function _extractSkillAccentRgb(iconKey, src, kind = "passive") {
  if (_skillAccentCache.has(iconKey)) return _skillAccentCache.get(iconKey);
  const fallback = kind === "passive" ? [126, 82, 212] : [232, 126, 36];
  if (!src || !src.width || !src.height) return fallback;

  try {
    const sample = document.createElement("canvas");
    sample.width = 14;
    sample.height = 14;
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    sctx.drawImage(src, 0, 0, 14, 14);
    const data = sctx.getImageData(0, 0, 14, 14).data;

    let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 100) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max > 0 ? (max - min) / max : 0;
      const lum = (max + min) / 510;
      // Ưu tiên điểm ảnh có độ bão hòa màu tốt & không quá tối/quá trắng lóa
      if (lum < 0.14 || lum > 0.94) continue;
      const weight = (0.18 + sat * sat * 3.2) * (1 - Math.abs(lum - 0.52) * 0.9);
      rSum += r * weight;
      gSum += g * weight;
      bSum += b * weight;
      wSum += weight;
    }

    if (wSum > 0.25) {
      // Tăng nhẹ độ tươi để gradient nhìn có hồn và chiều sâu trên nền giấy kem
      let r = rSum / wSum;
      let g = gSum / wSum;
      let b = bSum / wSum;
      const avg = (r + g + b) / 3;
      const boost = 1.24;
      r = Math.max(20, Math.min(242, Math.round(avg + (r - avg) * boost)));
      g = Math.max(20, Math.min(242, Math.round(avg + (g - avg) * boost)));
      b = Math.max(20, Math.min(242, Math.round(avg + (b - avg) * boost)));
      const rgb = [r, g, b];
      _skillAccentCache.set(iconKey, rgb);
      return rgb;
    }
  } catch {
    // Fallback nếu không đọc được pixel
  }
  _skillAccentCache.set(iconKey, fallback);
  return fallback;
}

function _mixRgb(c1, c2, t) {
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ];
}

function _traceSkillRR(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.arcTo(x + w, y, x + w, y + k, k);
  ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
  ctx.lineTo(x + k, y + h);
  ctx.arcTo(x, y + h, x, y + h - k, k);
  ctx.arcTo(x, y, x + k, y, k);
  ctx.closePath();
}

/**
 * Dựng nền tỏa sáng mềm tự nhiên cho thẻ kỹ năng (HiDPI 2x):
 * - Bỏ hẳn khung viền hộp cứng nhắc; nền màu chủ đạo của kỹ năng và ảnh kỹ năng
 *   cùng tỏa rộng nhẹ rồi mờ dần trong suốt đều ra cả 4 biên xung quanh (trên/dưới/trái/phải),
 *   hòa mượt trực tiếp vào nền giấy kem của game.
 */
function _getRichSkillCardKey(scene, iconKey, rw, rh, { radius = 10, kind = "passive", flat = true } = {}) {
  const W = Math.max(120, Math.round(rw));
  const H = Math.max(44, Math.round(rh));
  const PAD = 14;
  const CW = W + PAD * 2;
  const CH = H + PAD * 2;
  const cacheKey = `skill_soft_bloom_v5_${iconKey}_${W}x${H}_${flat ? 1 : 0}`;
  if (scene.textures.exists(cacheKey)) return { key: cacheKey, cw: CW, ch: CH, pad: PAD };

  const hasIcon = scene.textures.exists(iconKey);
  const src = hasIcon ? scene.textures.get(iconKey).getSourceImage() : null;
  const accent = _extractSkillAccentRgb(iconKey, src, kind);
  const [ar, ag, ab] = accent;
  const softGlow = _mixRgb(accent, [255, 248, 226], 0.35);

  const DPR = 2;
  const tex = scene.textures.createCanvas(cacheKey, CW * DPR, CH * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const x = PAD;
  const y = PAD;
  const cy = y + H / 2;
  const imgCX = Math.round(PAD + 29);

  // 1) Dải hào quang màu kỹ năng tỏa rộng nhẹ và mờ dần trong suốt đều ra cả 4 viền
  const washCvs = document.createElement("canvas");
  washCvs.width = CW * DPR;
  washCvs.height = CH * DPR;
  const wctx = washCvs.getContext("2d");
  wctx.scale(DPR, DPR);

  const hWash = wctx.createLinearGradient(x, 0, x + W, 0);
  hWash.addColorStop(0.00, `rgba(${ar}, ${ag}, ${ab}, 0.14)`);
  hWash.addColorStop(0.18, `rgba(${ar}, ${ag}, ${ab}, 0.22)`);
  hWash.addColorStop(0.50, `rgba(${softGlow[0]}, ${softGlow[1]}, ${softGlow[2]}, 0.14)`);
  hWash.addColorStop(0.82, `rgba(${softGlow[0]}, ${softGlow[1]}, ${softGlow[2]}, 0.05)`);
  hWash.addColorStop(1.00, `rgba(${softGlow[0]}, ${softGlow[1]}, ${softGlow[2]}, 0)`);
  wctx.fillStyle = hWash;
  wctx.fillRect(0, 0, CW, CH);

  // Quầng sáng tròn tỏa mềm sau tâm ảnh kỹ năng (bán kính nằm gọn trong canvas để không bị cắt cạnh trái)
  const auraR = Math.round(Math.min(imgCX - 2, H * 0.92));
  const aura = wctx.createRadialGradient(imgCX, cy, 4, imgCX, cy, auraR);
  aura.addColorStop(0.00, `rgba(${ar}, ${ag}, ${ab}, 0.30)`);
  aura.addColorStop(0.50, `rgba(${ar}, ${ag}, ${ab}, 0.12)`);
  aura.addColorStop(1.00, `rgba(${ar}, ${ag}, ${ab}, 0)`);
  wctx.fillStyle = aura;
  wctx.fillRect(0, 0, CW, CH);

  // Mặt nạ làm mờ 4 biên xung quanh thật mượt (trái bắt đầu mờ xa mép để không bao giờ lộ đường thẳng)
  wctx.globalCompositeOperation = "destination-in";
  const vFeather = wctx.createLinearGradient(0, 0, 0, CH);
  vFeather.addColorStop(0.00, "rgba(0,0,0,0)");
  vFeather.addColorStop(0.26, "rgba(0,0,0,0.86)");
  vFeather.addColorStop(0.50, "rgba(0,0,0,1)");
  vFeather.addColorStop(0.74, "rgba(0,0,0,0.86)");
  vFeather.addColorStop(1.00, "rgba(0,0,0,0)");
  wctx.fillStyle = vFeather;
  wctx.fillRect(0, 0, CW, CH);

  const lFeather = wctx.createLinearGradient(0, 0, CW, 0);
  lFeather.addColorStop(0.00, "rgba(0,0,0,0)");
  lFeather.addColorStop(0.14, "rgba(0,0,0,0.92)");
  lFeather.addColorStop(0.84, "rgba(0,0,0,0.92)");
  lFeather.addColorStop(1.00, "rgba(0,0,0,0)");
  wctx.fillStyle = lFeather;
  wctx.fillRect(0, 0, CW, CH);

  ctx.drawImage(washCvs, 0, 0, CW, CH);

  // 2) Ảnh kỹ năng với mặt nạ tròn mờ hoàn toàn trước mép trái/trên/dưới + bên phải mờ dịu hơn vào chữ
  if (src && src.width && src.height) {
    const artBoxW = Math.min(118, Math.max(92, Math.round(W * 0.40)));
    const artBoxH = CH;
    const artCvs = document.createElement("canvas");
    artCvs.width = Math.round(artBoxW * DPR);
    artCvs.height = Math.round(artBoxH * DPR);
    const actx = artCvs.getContext("2d");
    actx.scale(DPR, DPR);
    actx.imageSmoothingEnabled = true;
    actx.imageSmoothingQuality = "high";

    const drawSize = Math.round(H * 1.24);
    const scale = drawSize / Math.min(src.width, src.height);
    const dw = src.width * scale;
    const dh = src.height * scale;
    const imgCY = Math.round(artBoxH / 2);
    actx.drawImage(src, imgCX - dw / 2, imgCY - dh / 2, dw, dh);

    // Bước A: Mặt nạ tròn 360° với bán kính luôn nhỏ hơn khoảng cách tới mép ảnh & mép trái canvas
    // => mép trái, trên, dưới tan tròn hoàn toàn thành 0, tuyệt đối không bị cắt thẳng
    const maxSafeR = Math.min(imgCX - 5, imgCY - 5, Math.min(dw, dh) * 0.45);
    const radR = Math.max(20, Math.round(maxSafeR));
    actx.save();
    actx.globalCompositeOperation = "destination-in";
    const radMask = actx.createRadialGradient(imgCX, imgCY, radR * 0.16, imgCX, imgCY, radR);
    radMask.addColorStop(0.00, "rgba(0,0,0,0.98)");
    radMask.addColorStop(0.42, "rgba(0,0,0,0.82)");
    radMask.addColorStop(0.68, "rgba(0,0,0,0.38)");
    radMask.addColorStop(0.88, "rgba(0,0,0,0.08)");
    radMask.addColorStop(1.00, "rgba(0,0,0,0)");
    actx.fillStyle = radMask;
    actx.fillRect(0, 0, artBoxW, artBoxH);

    // Bước B: Tăng độ mờ dịu riêng cho nửa bên phải vòng tròn để tan êm trước phần chữ mô tả
    const rightSoft = actx.createLinearGradient(imgCX - 6, 0, imgCX + radR * 0.94, 0);
    rightSoft.addColorStop(0.00, "rgba(0,0,0,1.00)");
    rightSoft.addColorStop(0.45, "rgba(0,0,0,0.72)");
    rightSoft.addColorStop(0.76, "rgba(0,0,0,0.24)");
    rightSoft.addColorStop(1.00, "rgba(0,0,0,0.00)");
    actx.fillStyle = rightSoft;
    actx.fillRect(0, 0, artBoxW, artBoxH);
    actx.restore();

    ctx.drawImage(artCvs, 0, 0, artBoxW, artBoxH);
  }

  // 3) Vệt ánh sáng mảnh rất dịu lướt nhẹ phía dưới đáy làm đường phân tách mềm (tan hẳn 2 đầu)
  const softLine = ctx.createLinearGradient(x + 14, 0, x + W - 8, 0);
  softLine.addColorStop(0.00, `rgba(${ar}, ${ag}, ${ab}, 0)`);
  softLine.addColorStop(0.24, `rgba(${ar}, ${ag}, ${ab}, 0.22)`);
  softLine.addColorStop(0.65, "rgba(176, 138, 76, 0.14)");
  softLine.addColorStop(1.00, "rgba(176, 138, 76, 0)");
  ctx.fillStyle = softLine;
  ctx.fillRect(x + 14, y + H + 2, W - 22, 1.2);

  tex.refresh();
  return { key: cacheKey, cw: CW, ch: CH, pad: PAD };
}

/**
 * Vẽ thẻ chỉ số kỹ năng (Nội tại / Nộ) phong cách kính ngọc bán trong suốt gọn nhẹ có chiều sâu
 * đồng bộ nền giấy kem của game (HiDPI 2x, kèm icon vector sắc nét).
 */
function _getSkillStatChipTexture(scene, {
  kind = "passive",
  lead = "",
  val = "",
  height = 17,
  maxWidth = 132,
}) {
  const isPassive = kind === "passive";
  const safeLead = String(lead || "").trim();
  const safeVal = String(val || "").trim();
  const key = `skill_stat_chip_v2_${kind}_${height}_${maxWidth}_${safeLead}_${safeVal}`;
  const pad = 5;

  // Đo độ rộng chữ để cắt bề ngang thẻ khít gọn
  const mCvs = document.createElement("canvas");
  const mctx = mCvs.getContext("2d");
  const iconSlot = 15;
  const rightPad = 6.5;
  let fsLead = isPassive ? 8.2 : 8.8;
  let fsVal = isPassive ? 8.5 : 8.3;
  const sep = safeVal ? " · " : "";

  let leadW = 0, sepW = 0, valW = 0;
  while (fsLead >= 7.2) {
    mctx.font = `800 ${fsLead}px Signika, Arial, sans-serif`;
    leadW = mctx.measureText(safeLead).width;
    mctx.font = `700 ${fsVal}px Signika, Arial, sans-serif`;
    sepW = sep ? mctx.measureText(sep).width : 0;
    valW = safeVal ? mctx.measureText(safeVal).width : 0;
    if (iconSlot + leadW + sepW + valW + rightPad <= maxWidth) break;
    fsLead -= 0.35;
    fsVal -= 0.35;
  }

  const bw = Math.min(maxWidth, Math.max(46, Math.ceil(iconSlot + leadW + sepW + valW + rightPad)));
  const bh = Math.round(height);
  const cw = bw + pad * 2;
  const ch = bh + pad * 2;

  if (scene.textures.exists(key)) {
    return { key, cw, ch, bw, bh, pad };
  }

  const pal = isPassive
    ? {
        rimTop: "rgba(218, 255, 236, 0.78)", rimMid: "rgba(56, 198, 130, 0.62)", rimBot: "rgba(16, 98, 64, 0.58)",
        bgTop: "rgba(24, 110, 74, 0.72)", bgMid: "rgba(14, 72, 49, 0.78)", bgBot: "rgba(9, 46, 32, 0.84)",
        shadow: "rgba(18, 86, 54, 0.28)",
        glow: "rgba(74, 236, 158, 0.34)",
        leadColor: "#c8ffe2", valColor: "#fffbe8", sepColor: "rgba(200, 255, 226, 0.75)", stroke: "rgba(6, 32, 20, 0.68)",
      }
    : {
        rimTop: "rgba(255, 238, 178, 0.80)", rimMid: "rgba(242, 128, 42, 0.64)", rimBot: "rgba(140, 32, 36, 0.58)",
        bgTop: "rgba(128, 38, 42, 0.72)", bgMid: "rgba(86, 22, 28, 0.78)", bgBot: "rgba(52, 12, 18, 0.84)",
        shadow: "rgba(122, 34, 18, 0.28)",
        glow: "rgba(255, 178, 72, 0.38)",
        leadColor: "#ffe994", valColor: "#fff6e5", sepColor: "rgba(255, 233, 148, 0.75)", stroke: "rgba(42, 10, 12, 0.68)",
      };

  const DPR = 2;
  const tex = scene.textures.createCanvas(key, cw * DPR, ch * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const x = pad, y = pad, r = 6;

  // 1) Bóng chiều sâu tỏa mềm theo tông màu ngọc (tạo cảm giác nổi nhẹ, trong trẻo)
  ctx.save();
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = 5.5;
  ctx.shadowOffsetY = 1.6;
  _traceSkillRR(ctx, x, y, bw, bh, r);
  ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
  ctx.fill();
  ctx.restore();

  // 2) Thân kính ngọc bán trong suốt chuyển sắc 3 tầng chiều sâu
  ctx.save();
  _traceSkillRR(ctx, x, y, bw, bh, r);
  ctx.clip();

  const bodyGrad = ctx.createLinearGradient(0, y, 0, y + bh);
  bodyGrad.addColorStop(0.0, pal.bgTop);
  bodyGrad.addColorStop(0.55, pal.bgMid);
  bodyGrad.addColorStop(1.0, pal.bgBot);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(x, y, bw, bh);

  // Quầng sáng dịu sau biểu tượng bên trái
  const rg = ctx.createRadialGradient(x + 8.5, y + bh / 2, 0.5, x + 8.5, y + bh / 2, 16);
  rg.addColorStop(0, pal.glow);
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(x, y, 28, bh);

  // Vệt phản quang kính chéo rất mảnh
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.beginPath();
  ctx.moveTo(x + bw * 0.44, y);
  ctx.lineTo(x + bw * 0.56, y);
  ctx.lineTo(x + bw * 0.45, y + bh);
  ctx.lineTo(x + bw * 0.33, y + bh);
  ctx.closePath();
  ctx.fill();

  // Lớp bóng kính cong mờ nhẹ nửa trên tạo độ dày 3D
  const gloss = ctx.createLinearGradient(0, y, 0, y + bh * 0.52);
  gloss.addColorStop(0, "rgba(255, 255, 255, 0.22)");
  gloss.addColorStop(1, "rgba(255, 255, 255, 0.00)");
  ctx.fillStyle = gloss;
  ctx.fillRect(x, y, bw, bh * 0.48);

  // Ánh sáng đáy ngược nhẹ bên trong (inner rim light) tăng chiều sâu khối kính
  const botLift = ctx.createLinearGradient(0, y + bh - 4, 0, y + bh);
  botLift.addColorStop(0, "rgba(255, 255, 255, 0)");
  botLift.addColorStop(1, "rgba(255, 255, 255, 0.10)");
  ctx.fillStyle = botLift;
  ctx.fillRect(x, y + bh - 4, bw, 4);
  ctx.restore();

  // 3) Viền kim loại mảnh bán trong suốt ôm gọn khối kính
  ctx.save();
  const rimGrad = ctx.createLinearGradient(0, y, 0, y + bh);
  rimGrad.addColorStop(0.0, pal.rimTop);
  rimGrad.addColorStop(0.5, pal.rimMid);
  rimGrad.addColorStop(1.0, pal.rimBot);
  _traceSkillRR(ctx, x + 0.55, y + 0.55, bw - 1.1, bh - 1.1, Math.max(3, r - 0.5));
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  ctx.restore();

  // 4) Biểu tượng vector sắc nét thu gọn cân đối (Khiên cho Nội tại / Tia sét vàng cho Nộ)
  const ix = x + 8.5;
  const iy = y + bh / 2;
  ctx.save();
  ctx.translate(ix, iy);
  ctx.scale(0.78, 0.78);
  if (isPassive) {
    const sg = ctx.createLinearGradient(0, -5.5, 0, 5.5);
    sg.addColorStop(0, "#ecfff5");
    sg.addColorStop(0.55, "#4ade80");
    sg.addColorStop(1, "#16803c");
    ctx.beginPath();
    ctx.moveTo(0, -5.4);
    ctx.lineTo(4.6, -3.5);
    ctx.lineTo(4.1, 1.3);
    ctx.quadraticCurveTo(2.4, 4.6, 0, 5.6);
    ctx.quadraticCurveTo(-2.4, 4.6, -4.1, 1.3);
    ctx.lineTo(-4.6, -3.5);
    ctx.closePath();
    ctx.fillStyle = sg;
    ctx.shadowColor = "rgba(74, 222, 128, 0.55)";
    ctx.shadowBlur = 3.5;
    ctx.fill();
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = "rgba(6, 59, 34, 0.75)";
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.arc(0, -0.4, 1.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const lg = ctx.createLinearGradient(0, -6, 0, 6);
    lg.addColorStop(0, "#fffce6");
    lg.addColorStop(0.5, "#ffd029");
    lg.addColorStop(1, "#f97316");
    ctx.beginPath();
    ctx.moveTo(1.6, -5.8);
    ctx.lineTo(-4.1, 0.5);
    ctx.lineTo(-0.3, 0.5);
    ctx.lineTo(-1.8, 5.8);
    ctx.lineTo(4.2, -0.8);
    ctx.lineTo(0.4, -0.8);
    ctx.closePath();
    ctx.fillStyle = lg;
    ctx.shadowColor = "rgba(255, 196, 48, 0.65)";
    ctx.shadowBlur = 4;
    ctx.fill();
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = "rgba(110, 28, 0, 0.75)";
    ctx.stroke();
  }
  ctx.restore();

  // 5) Chữ 2 tông màu thanh thoát sắc nét
  let tx = x + iconSlot;
  const ty = y + bh / 2 + 0.4;
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  ctx.font = `800 ${fsLead}px Signika, Arial, sans-serif`;
  ctx.lineWidth = 1.65;
  ctx.strokeStyle = pal.stroke;
  ctx.strokeText(safeLead, tx, ty);
  ctx.fillStyle = pal.leadColor;
  ctx.fillText(safeLead, tx, ty);
  tx += leadW;

  if (safeVal) {
    ctx.font = `700 ${fsVal}px Signika, Arial, sans-serif`;
    ctx.strokeStyle = pal.stroke;
    ctx.strokeText(sep, tx, ty);
    ctx.fillStyle = pal.sepColor;
    ctx.fillText(sep, tx, ty);
    tx += sepW;

    ctx.strokeStyle = pal.stroke;
    ctx.strokeText(safeVal, tx, ty);
    ctx.fillStyle = pal.valColor;
    ctx.fillText(safeVal, tx, ty);
  }
  ctx.restore();

  tex.refresh();
  return { key, cw, ch, bw, bh, pad };
}

/**
 * Đo trước chiều cao của 1 ô kỹ năng gộp (Nội tại + Chủ động)
 * để căn giữa dọc chuẩn trong khay lõm của ShopScene & BagScene.
 */
export function measureCharSkillBox(scene, w, skill, opts = {}) {
  const m = _resolveSkillBoxMetrics(w, opts);
  const items = _buildSkillItems(skill, m.skinNum);
  if (!items.length) return 0;

  const total =
    m.padTop +
    m.padBot +
    items.length * m.fixedRowH +
    Math.max(0, items.length - 1) * m.sectionGap;
  return Math.round(total);
}

/**
 * Vẽ 1 ô kỹ năng gộp (Nội tại + Chủ động):
 * - Mặc định: 1 khung rãnh lõm 3D vàng kem ấm bao trọn cả Nội tại & Chủ động
 * - Khi opts.flat = true (Mẫu 4 tối giản): 2 thẻ kỹ năng chiều cao đồng đều tuyệt đối, ảnh nền mờ trái
 */
export function renderCharSkillBox(scene, push, cx, topY, w, skill, opts = {}) {
  const m = _resolveSkillBoxMetrics(w, opts);
  const items = _buildSkillItems(skill, m.skinNum);
  if (!items.length) return 0;

  const left = Math.round(cx - w / 2);
  const startY = Math.round(topY);

  const measured = items.map((it) => {
    const descTxt = scene.add.text(0, 0, "", {
      fontFamily: "Signika",
      fontSize: `${m.descFont}px`,
      color: m.flat ? "#5c340e" : "#432206",
      fontStyle: "bold",
      wordWrap: { width: m.textW },
      lineSpacing: m.lineSpacing,
      resolution: 2,
    });
    _clampTextToLines(descTxt, it.desc, 2);
    return { it, descTxt, descH: descTxt.height };
  });

  const totalH = Math.round(
    m.padTop +
    m.padBot +
    measured.length * m.fixedRowH +
    Math.max(0, measured.length - 1) * m.sectionGap
  );

  // 1) Khung rãnh lõm 3D (bỏ qua khi ở chế độ flat Mẫu 4)
  if (!m.flat) {
    _drawTarotRecessedBox(scene, push, left, startY, w, totalH, 12);
  }

  let yy = startY + m.padTop;

  measured.forEach(({ it, descTxt, descH }, idx) => {
    if (idx > 0) {
      if (!m.flat) {
        const divY = Math.round(yy + Math.floor(m.sectionGap / 2));
        const dg = push(scene.add.graphics().setDepth(6));
        dg.lineStyle(1, 0xa47834, 0.34);
        dg.lineBetween(left + m.padX, divY, left + w - m.padX, divY);
        dg.lineStyle(1, 0xffffff, 0.42);
        dg.lineBetween(left + m.padX, divY + 1, left + w - m.padX, divY + 1);
      }
      yy += m.sectionGap;
    }

    const rowTop = Math.round(yy);
    const rowH = m.fixedRowH;
    const rowLeft = m.flat ? left : left + 3;
    const rowW = m.flat ? w : w - 6;
    const rowRadius = m.flat ? 10 : 8;
    // Căn giữa dọc khối chữ (Tên kỹ năng + Mô tả) theo đúng chiều cao mỗi thẻ kỹ năng
    const headerLineH = 16;
    const hdrDescGap = 3;
    const contentBlockH = headerLineH + hdrDescGap + descH;
    const blockTop = Math.max(rowTop + 2, Math.round(rowTop + (rowH - contentBlockH) / 2));
    const nameCY = Math.round(blockTop + headerLineH / 2);
    const descY = Math.round(blockTop + headerLineH + hdrDescGap);

    // 2) Thẻ nền full-width có chiều sâu 3D & dải gradient tự đồng bộ theo màu chủ đạo của kỹ năng
    const iconKey = `skill_icon_${it.icon}`;
    const cardTex = _getRichSkillCardKey(scene, iconKey, rowW, rowH, {
      radius: rowRadius,
      kind: it.kind,
      flat: m.flat,
    });
    if (cardTex?.key) {
      push(
        scene.add.image(rowLeft - cardTex.pad, rowTop - cardTex.pad, cardTex.key)
          .setDisplaySize(cardTex.cw, cardTex.ch)
          .setOrigin(0, 0)
          .setDepth(5.5)
      );
    }

    const textStartX = Math.round(left + m.textIndent);
    const badgeRightX = m.flat ? (left + w - m.padX - 2) : (left + w - 7);
    const maxBadgeW = Math.max(70, Math.round(rowW * 0.44));

    // 3) Thẻ chỉ số kính ngọc bán trong suốt gọn nhẹ có chiều sâu
    const chip = _getSkillStatChipTexture(scene, {
      kind: it.kind,
      lead: it.tagLead || it.tag,
      val: it.tagVal || "",
      height: 17,
      maxWidth: maxBadgeW,
    });
    push(
      scene.add.image(Math.round(badgeRightX + chip.pad), nameCY, chip.key)
        .setOrigin(1, 0.5)
        .setDisplaySize(chip.cw, chip.ch)
        .setAlpha(0.92)
        .setDepth(7.2)
    );
    const badgeLeftX = Math.round(badgeRightX - chip.bw);

    if (m.flat) {
      // 4) Tên kỹ năng nâu đậm sắc nét có viền sáng nhẹ để luôn rõ trên nền gradient
      const maxNameW = Math.max(60, badgeLeftX - textStartX - 6);
      const nameTxt = push(
        scene.add.text(textStartX, nameCY, it.name, {
          fontFamily: "Signika", fontSize: "13px", color: "#3b1c00", fontStyle: "bold",
          stroke: "rgba(255, 250, 238, 0.85)", strokeThickness: 2.2, resolution: 2,
        }).setOrigin(0, 0.5).setDepth(7.2)
      );
      if (nameTxt.width > maxNameW) {
        nameTxt.setScale(Math.max(0.80, maxNameW / nameTxt.width));
      }
    } else {
      // 4) Tên kỹ năng trắng nổi viền nâu đậm
      const maxNameW = Math.max(60, badgeLeftX - textStartX - 6);
      const nameTxt = push(
        scene.add.text(textStartX, nameCY, it.name, {
          fontFamily: "Signika", fontSize: "13px", color: "#ffffff", fontStyle: "bold",
          stroke: "#4f2505", strokeThickness: 2.6, resolution: 2,
        }).setOrigin(0, 0.5).setDepth(7.2)
      );
      if (nameTxt.width > maxNameW) {
        nameTxt.setScale(Math.max(0.76, maxNameW / nameTxt.width));
      }
    }

    // 5) Mô tả kỹ năng cố định tối đa 2 dòng, căn giữa dọc đồng bộ cùng tiêu đề
    descTxt.setPosition(textStartX, descY).setOrigin(0, 0).setDepth(7);
    push(descTxt);

    yy += rowH;
  });

  return totalH;
}
