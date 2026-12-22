export const BOARD_LIMITS = Object.freeze({ min: 12, max: 96 });
export function boardStepDuration(steps) {
  return Math.min(350, Math.ceil(10_000 / Math.max(1, steps)));
}

export const LEGACY_BOARD_SIZE = 37;
export const LEGACY_SPECIAL_CELLS = Object.freeze({ start: 0, chest: 9, teacher: 18, monster: 28 });
export const BOARD_ROLES = Object.freeze({
  land: "Ô thường", start: "Xuất phát", chest: "Rương cơ hội", teacher: "Thầy giáo", monster: "Quái vật",
});

export const CHEST_EFFECTS = Object.freeze({
  move_plus_1: "Tiến thêm 1 ô", move_plus_2: "Tiến thêm 2 ô", move_plus_3: "Tiến thêm 3 ô",
  teleport_safe_cell: "Dịch chuyển đến một ô trống", go_to_teacher: "Đi tới Thầy giáo",
  go_to_monster: "Đi tới Quái vật", extra_roll: "Tung xúc xắc thêm", bonus_money: "Nhận tiền thưởng",
  buff_random_cell: "Nâng cấp hoặc tăng giá trị Tinh Cầu của mình", free_rent: "Miễn một lần tiền thuê",
  downgrade_enemy_cell: "Giảm cấp hoặc giá trị Tinh Cầu đối thủ", send_enemy_back: "Đẩy đối thủ lùi 2 ô",
});
const DEFAULT_WEIGHTS = Object.freeze(Object.fromEntries(Object.keys(CHEST_EFFECTS).map(key => [key, 1])));

export function validateChestWeights(value = DEFAULT_WEIGHTS) {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || Object.keys(value).some(key => !Object.hasOwn(CHEST_EFFECTS, key))) {
    throw new Error("Danh sách hiệu ứng Rương không hợp lệ.");
  }
  const weights = Object.fromEntries(Object.keys(CHEST_EFFECTS).map(key => [key, value[key] ?? 0]));
  if (Object.values(weights).some(weight => !Number.isInteger(weight) || weight < 0 || weight > 100)
    || !Object.values(weights).some(weight => weight > 0)) {
    throw new Error("Trọng số phải từ 0 đến 100 và cần ít nhất một hiệu ứng đang bật.");
  }
  return weights;
}

export function drawChestEffect(weights = DEFAULT_WEIGHTS, roll = Math.random()) {
  const entries = Object.entries(weights).filter(([key, weight]) => Object.hasOwn(CHEST_EFFECTS, key) && weight > 0);
  let ticket = roll * entries.reduce((total, [, weight]) => total + weight, 0);
  for (const [key, weight] of entries) {
    if (ticket < weight) return key;
    ticket -= weight;
  }
  return entries.at(-1)?.[0] || "bonus_money";
}

export function boardCellRole(cell, count) {
  if (cell?.role && Object.hasOwn(BOARD_ROLES, cell.role)) return cell.role;
  if (count === LEGACY_BOARD_SIZE) {
    return Object.keys(LEGACY_SPECIAL_CELLS).find(role => LEGACY_SPECIAL_CELLS[role] === cell?.index) || "land";
  }
  return "land";
}

export function validateBoardPath(path, { allowUnplaced = false } = {}) {
  if (!Array.isArray(path) || path.length < BOARD_LIMITS.min || path.length > BOARD_LIMITS.max) {
    throw new Error(`Bản đồ cần ${BOARD_LIMITS.min}–${BOARD_LIMITS.max} ô, tính cả Xuất phát.`);
  }
  const seen = new Set();
  const points = new Set();
  const result = path.map((cell, index) => {
    const role = boardCellRole({ ...cell, index }, path.length);
    if (cell?.role != null && !Object.hasOwn(BOARD_ROLES, cell.role)) throw new Error(`Loại ô #${index} không hợp lệ.`);
    if ((index === 0) !== (role === "start")) throw new Error("Ô #0 phải là Xuất phát.");
    if (role !== "land" && seen.has(role)) throw new Error(`Chỉ được đặt một ô ${BOARD_ROLES[role]}.`);
    if (role !== "land") seen.add(role);
    const coordinate = key => {
      const raw = cell?.[key];
      if ((typeof raw !== "number" && typeof raw !== "string") || String(raw).trim() === "") return NaN;
      return Number(Number(raw).toFixed(4));
    };
    const x = coordinate("x"), y = coordinate("y");
    const unplaced = allowUnplaced && cell?.x === null && cell?.y === null;
    if (!unplaced) {
      if (![x, y].every(n => Number.isFinite(n) && n >= 0.02 && n <= 0.98)) throw new Error(`Chưa đặt tọa độ hợp lệ cho ô #${index}.`);
      const point = `${x},${y}`;
      if (points.has(point)) throw new Error(`Ô #${index} trùng tọa độ với ô khác.`);
      points.add(point);
    }
    const size = (value, fallback) => Number(value) >= .004 && Number(value) <= .12 ? Number(value) : fallback;
    return { index, role, type: role === "land" ? "land" : "skill",
      x: unplaced ? null : x, y: unplaced ? null : y,
      hw: size(cell.hw, .022), hh: size(cell.hh, .018), name: role === "land" ? `Cell ${index}` : BOARD_ROLES[role] };
  });
  if (seen.size !== 4) throw new Error("Cần đủ bốn ô Xuất phát, Rương, Thầy giáo và Quái vật.");
  return result;
}

const defaultLayout = { size: LEGACY_BOARD_SIZE, ...LEGACY_SPECIAL_CELLS, special: new Set(Object.values(LEGACY_SPECIAL_CELLS)) };
const layoutCache = new WeakMap();

export function boardLayout(path) {
  if (!Array.isArray(path) || !path.length) return defaultLayout;
  if (layoutCache.has(path)) return layoutCache.get(path);
  const special = {};
  path.forEach((cell, index) => {
    const role = boardCellRole(cell, path.length);
    if (role !== "land") special[role] = index;
  });
  const layout = { size: path.length, ...LEGACY_SPECIAL_CELLS, ...special };
  layout.special = new Set([layout.start, layout.chest, layout.teacher, layout.monster]);
  layoutCache.set(path, layout);
  return layout;
}
