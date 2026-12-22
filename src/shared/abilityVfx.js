export const ABILITY_VISUAL_PRESETS = Object.freeze({
  auto: { label: "Theo hiệu ứng của kỹ năng" },
  flame: { label: "Lửa hổ phách", color: 0xffa450, burst: "fire" },
  aqua: { label: "Sóng xanh lam", color: 0x56d8ff, burst: "water" },
  arcane: { label: "Phép tím", color: 0xc585ff, burst: "water" },
  jade: { label: "Ngọc lục bảo", color: 0x5ee8ae, burst: "water" },
  solar: { label: "Ánh kim", color: 0xffd76b, burst: "fire" },
});

export const ABILITY_IMPACTS = Object.freeze({
  auto: "Theo kỹ năng",
  pulse: "Sóng xung kích",
  rune: "Vòng ma pháp",
  dome: "Vòm pha lê",
  pillar: "Cột ánh sáng",
});

export const ABILITY_VFX_LIMITS = Object.freeze({
  scale: { min: 75, max: 130, initial: 100 },
  duration: { min: 70, max: 130, initial: 100 },
  particles: { min: 0, max: 14, initial: 8 },
});

export function normalizeAbilityVfx(raw, { strict = false } = {}) {
  const invalid = message => {
    if (strict) throw new RangeError(message);
    return null;
  };
  if (raw == null) return null;
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); }
    catch { return invalid("Cấu hình VFX không hợp lệ."); }
  }
  if (raw == null) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) return invalid("Cấu hình VFX không hợp lệ.");

  const result = {};
  if (raw.color != null && raw.color !== "") {
    if (typeof raw.color !== "string" || !/^#[0-9a-f]{6}$/i.test(raw.color)) {
      return invalid("Màu VFX phải có dạng #RRGGBB.");
    }
    result.color = raw.color.toLowerCase();
  }
  if (raw.impact != null && raw.impact !== "auto") {
    if (!Object.hasOwn(ABILITY_IMPACTS, raw.impact)) return invalid("Kiểu tác động VFX không hợp lệ.");
    result.impact = raw.impact;
  }
  const labels = { scale: "Kích thước", duration: "Thời lượng", particles: "Số tia" };
  for (const [key, { min, max, initial }] of Object.entries(ABILITY_VFX_LIMITS)) {
    if (raw[key] == null) continue;
    if (typeof raw[key] !== "number" || !Number.isInteger(raw[key]) || raw[key] < min || raw[key] > max) {
      return invalid(`${labels[key]} VFX phải là số nguyên từ ${min} đến ${max}.`);
    }
    if (raw[key] !== initial) result[key] = raw[key];
  }
  return Object.keys(result).length ? result : null;
}
