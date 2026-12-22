import { BOARD_LIMITS } from "../../shared/boardLayout.js";

export function isMapCellPlaced(cell) {
  return Number.isFinite(cell.x) && Number.isFinite(cell.y);
}

export function isMapCellCount(count) {
  return Number.isInteger(count) && count >= BOARD_LIMITS.min && count <= BOARD_LIMITS.max;
}

function emptyCell(role = "land") {
  return { role, x: null, y: null };
}

export function createMapDraft(count) {
  const roles = new Map([[0, "start"], [Math.floor(count / 4), "chest"],
    [Math.floor(count / 2), "teacher"], [Math.floor(count * 3 / 4), "monster"]]);
  return Array.from({ length: count }, (_, index) => emptyCell(roles.get(index)));
}

export function resizeMapDraft(path, count, selected) {
  const difference = count - path.length;
  if (difference > 0) {
    return [
      ...path.slice(0, selected + 1),
      ...Array.from({ length: difference }, () => emptyCell()),
      ...path.slice(selected + 1),
    ];
  }
  const removable = path.filter(cell => cell.role === "land").reverse();
  const preferred = [...removable.filter(cell => !isMapCellPlaced(cell)), ...removable.filter(isMapCellPlaced)];
  const remove = new Set(preferred.slice(0, -difference));
  return path.filter(cell => !remove.has(cell));
}
