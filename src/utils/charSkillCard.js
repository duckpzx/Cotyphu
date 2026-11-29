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

// Vẽ hộp thông tin kỹ năng (Nội tại + Chủ động) kiểu khung lõm 3D (recessed/inset panel) đồng bộ BagScene / ShopScene
// Trả về chiều cao hộp đã vẽ để caller cộng vào layout
export function renderCharSkillBox(scene, push, cx, topY, w, skill) {
  if (!skill) return 0;

  const padX = 10;
  const padY = 6;
  const radius = 12;
  const textW = w - padX * 2;

  const pText = scene.add.text(0, 0, `Nội tại · ${skill.passive_name}: ${skill.passive_desc}`, {
    fontFamily: "Signika", fontSize: "10.5px", color: "#144d2e", fontStyle: "bold",
    wordWrap: { width: textW }, lineSpacing: 1,
  });
  const aText = scene.add.text(0, 0, `Chủ động · ${skill.active_name}: ${skill.active_desc}`, {
    fontFamily: "Signika", fontSize: "10.5px", color: "#5c2e00", fontStyle: "bold",
    wordWrap: { width: textW }, lineSpacing: 1,
  });

  const pH = pText.height;
  const aH = aText.height;
  const boxH = padY * 2 + pH + 7 + aH;
  const left = cx - w / 2;

  const g = push(scene.add.graphics().setDepth(4));

  // 1) Viền sáng mảnh ở mép dưới ngoài (0 1px 0 rgba(255,255,255,0.65)) tạo cảm giác mặt giấy nổi lên trên khung lõm
  g.fillStyle(0xffffff, 0.65);
  g.fillRoundedRect(left, topY + 1.5, w, boxH, radius);

  // 2) Nền khung lõm vàng nâu trầm (#e6c88e)
  g.fillStyle(0xe6c88e, 1);
  g.fillRoundedRect(left, topY, w, boxH, radius);

  // 3) Hiệu ứng bóng đổ tối bên trong cạnh trên (inset 0 3px 6px rgba(110,75,25,0.28))
  g.fillStyle(0x6e4b19, 0.24);
  g.fillRoundedRect(left + 1.5, topY + 1, w - 3, 5, { tl: radius - 1, tr: radius - 1, bl: 0, br: 0 });
  g.fillStyle(0x6e4b19, 0.13);
  g.fillRoundedRect(left + 1.5, topY + 4, w - 3, 5, 0);
  g.fillStyle(0x6e4b19, 0.06);
  g.fillRoundedRect(left + 1.5, topY + 8, w - 3, 4, 0);

  // 4) Viền liền mảnh màu nâu đất (1.5px solid #a68550)
  g.lineStyle(1.5, 0xa68550, 0.95);
  g.strokeRoundedRect(left, topY, w, boxH, radius);

  // 5) Đường phân cách giữa Nội tại và Chủ động
  const divY = topY + padY + pH + 3.5;
  g.lineStyle(1, 0xa68550, 0.45);
  g.lineBetween(left + padX, divY, left + w - padX, divY);
  g.lineStyle(1, 0xffffff, 0.35);
  g.lineBetween(left + padX, divY + 1, left + w - padX, divY + 1);

  pText.setPosition(left + padX, topY + padY).setOrigin(0, 0).setDepth(5);
  aText.setPosition(left + padX, divY + 3.5).setOrigin(0, 0).setDepth(5);
  push(pText);
  push(aText);

  return boxH;
}
