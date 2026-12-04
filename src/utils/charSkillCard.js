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
 * Vẽ khay lõm 3D (recessed info tray) tự dãn chạm sát mép dưới đường chỉ khâu
 * Dùng chung cho khung thông tin bên dưới ảnh nhân vật trong BagScene & ShopScene.
 */
export function drawRecessedInfoTray(scene, push, cx, topY, w, h, radius = 14) {
  const left = cx - w / 2;
  const g = push(scene.add.graphics().setDepth(3));

  // 1) Viền sáng mảnh mép dưới ngoài (0 1.5px 0 rgba(255,255,255,0.75))
  g.fillStyle(0xffffff, 0.75);
  g.fillRoundedRect(left, topY + 1.5, w, h, radius);

  // 2) Nền khay gradient vàng nâu khắc sâu (#d8b26e -> #e8ca8e)
  g.fillGradientStyle(0xd8b26e, 0xd8b26e, 0xe8ca8e, 0xe8ca8e, 1);
  g.fillRoundedRect(left, topY, w, h, radius);

  // 3) Bóng lõm sâu bên trong cạnh trên:
  //    inset 0 1px 3px rgba(95,58,10,0.25) + inset 0 6px 12px rgba(95,58,10,0.4)
  g.fillStyle(0x5f3a0a, 0.34);
  g.fillRoundedRect(left + 1.5, topY + 1, w - 3, 4.5, { tl: radius - 1, tr: radius - 1, bl: 0, br: 0 });
  g.fillStyle(0x5f3a0a, 0.22);
  g.fillRoundedRect(left + 1.5, topY + 4.5, w - 3, 5.5, 0);
  g.fillStyle(0x5f3a0a, 0.11);
  g.fillRoundedRect(left + 1.5, topY + 9, w - 3, 6, 0);
  g.fillStyle(0x5f3a0a, 0.04);
  g.fillRoundedRect(left + 1.5, topY + 14, w - 3, 5, 0);

  // 4) Viền liền 1.5px solid #a88242
  g.lineStyle(1.5, 0xa88242, 0.96);
  g.strokeRoundedRect(left, topY, w, h, radius);

  return g;
}

/**
 * Đo trước chiều cao của hộp kỹ năng để căn giữa dọc (justify-content: center) trong khay lõm.
 */
export function measureCharSkillBox(scene, w, skill, opts = {}) {
  if (!skill) return 0;
  const padX = opts.padX ?? 10;
  const padY = opts.padY ?? 6;
  const fontSize = opts.fontSize ?? 10.5;
  const lineSpacing = opts.lineSpacing ?? 1;
  const gapMid = opts.gapMid ?? 7;
  const textW = w - padX * 2;
  const pText = scene.add.text(-9999, -9999, `Nội tại · ${skill.passive_name}: ${skill.passive_desc}`, {
    fontFamily: "Signika", fontSize: `${fontSize}px`, fontStyle: "bold",
    wordWrap: { width: textW }, lineSpacing,
  });
  const aText = scene.add.text(-9999, -9999, `Chủ động · ${skill.active_name}: ${skill.active_desc}`, {
    fontFamily: "Signika", fontSize: `${fontSize}px`, fontStyle: "bold",
    wordWrap: { width: textW }, lineSpacing,
  });
  const boxH = padY * 2 + pText.height + gapMid + aText.height;
  pText.destroy();
  aText.destroy();
  return boxH;
}

// Vẽ hộp thông tin kỹ năng (Nội tại + Chủ động) đồng bộ BagScene / ShopScene
// opts.inTray = true khi đặt bên trong khay lõm 3D (dùng nền kem sáng mờ thanh thoát)
export function renderCharSkillBox(scene, push, cx, topY, w, skill, opts = {}) {
  if (!skill) return 0;

  const padX = opts.padX ?? 10;
  const padY = opts.padY ?? 6;
  const fontSize = opts.fontSize ?? 10.5;
  const lineSpacing = opts.lineSpacing ?? 1;
  const gapMid = opts.gapMid ?? 7;
  const radius = opts.inTray ? 10 : 12;
  const textW = w - padX * 2;

  const pText = scene.add.text(0, 0, `Nội tại · ${skill.passive_name}: ${skill.passive_desc}`, {
    fontFamily: "Signika", fontSize: `${fontSize}px`, color: "#144d2e", fontStyle: "bold",
    wordWrap: { width: textW }, lineSpacing,
  });
  const aText = scene.add.text(0, 0, `Chủ động · ${skill.active_name}: ${skill.active_desc}`, {
    fontFamily: "Signika", fontSize: `${fontSize}px`, color: "#5c2e00", fontStyle: "bold",
    wordWrap: { width: textW }, lineSpacing,
  });

  const pH = pText.height;
  const aH = aText.height;
  const boxH = padY * 2 + pH + gapMid + aH;
  const left = cx - w / 2;

  const g = push(scene.add.graphics().setDepth(4));

  if (opts.inTray) {
    // Nền kem nhạt dịu (#f5e6c8), viền mảnh 1px solid rgba(135,92,35,0.28), bo góc 12px
    g.fillStyle(0xf5e6c8, 0.96);
    g.fillRoundedRect(left, topY, w, boxH, 12);
    g.lineStyle(1, 0x875c23, 0.30);
    g.strokeRoundedRect(left, topY, w, boxH, 12);
  } else {
    // 1) Viền sáng mảnh ở mép dưới ngoài
    g.fillStyle(0xffffff, 0.65);
    g.fillRoundedRect(left, topY + 1.5, w, boxH, radius);

    // 2) Nền khung lõm vàng nâu trầm (#e6c88e)
    g.fillStyle(0xe6c88e, 1);
    g.fillRoundedRect(left, topY, w, boxH, radius);

    // 3) Hiệu ứng bóng đổ tối bên trong cạnh trên
    g.fillStyle(0x6e4b19, 0.24);
    g.fillRoundedRect(left + 1.5, topY + 1, w - 3, 5, { tl: radius - 1, tr: radius - 1, bl: 0, br: 0 });
    g.fillStyle(0x6e4b19, 0.13);
    g.fillRoundedRect(left + 1.5, topY + 4, w - 3, 5, 0);
    g.fillStyle(0x6e4b19, 0.06);
    g.fillRoundedRect(left + 1.5, topY + 8, w - 3, 4, 0);

    // 4) Viền liền mảnh màu nâu đất
    g.lineStyle(1.5, 0xa68550, 0.95);
    g.strokeRoundedRect(left, topY, w, boxH, radius);
  }

  // 5) Đường phân cách giữa Nội tại và Chủ động
  const divY = topY + padY + pH + 3.5;
  g.lineStyle(1, 0xa68550, 0.36);
  g.lineBetween(left + padX, divY, left + w - padX, divY);
  g.lineStyle(1, 0xffffff, 0.32);
  g.lineBetween(left + padX, divY + 1, left + w - padX, divY + 1);

  pText.setPosition(left + padX, topY + padY).setOrigin(0, 0).setDepth(5);
  aText.setPosition(left + padX, divY + 3.5).setOrigin(0, 0).setDepth(5);
  push(pText);
  push(aText);

  return boxH;
}
