// Coordinates are in pixels of the supplied 1536 × 1024 map.
const points = [
  ["start", 708, 813, "south", "Ngã ba làng"],
  ["inn", 549, 813, "south", "Nhà hồi sức"],
  ["west", 377, 734, "mill"],
  ["bend", 229, 548, "mill"],
  ["mill", 153, 360, "mill", "Cối xay"],
  ["bridgeEntry", 475, 268, "mill"],
  ["bridge", 650, 270, "camp", "Cầu gỗ"],
  ["fork", 777, 268, "camp"],
  ["camp", 977, 367, "camp", "Trại tiếp tế"],
  ["crystalEntry", 896, 813, "south"],
  ["crystal", 1035, 479, "crystal", "Trụ pha lê"],
  ["crystalExit", 1191, 813, "south"],
  ["castleRoad", 1358, 724, "south"],
  ["gate", 1365, 467, "gate", "Cổng thành"],
  ["westTower", 1302, 526, "gate", "Tháp Tây"],
  ["eastTower", 1431, 527, "gate", "Tháp Đông"],
  ["courtWest", 1290, 365, "court"],
  ["courtEast", 1441, 366, "court"],
];
const byId = Object.fromEntries(points.map(([id, x, y, lane, label]) => [id, Object.freeze({ id, x, y, lane, label })]));

// An edge costs one movement point, even when it contains several bends.
export const TRAIL_EDGES = [
  ["start", "inn"], ["inn", "west", [[473, 813], [404, 803], [385, 780]]],
  ["west", "bend", [[376, 645], [354, 616], [307, 583]]],
  ["bend", "mill", [[177, 500], [156, 445], [149, 390]]],
  ["mill", "bridgeEntry", [[167, 308], [198, 273], [253, 268], [337, 265]]],
  ["bridgeEntry", "bridge", [[561, 269]]], ["bridge", "fork", [[707, 274]]],
  ["fork", "camp", [[823, 268], [855, 290], [909, 358]], true],
  ["camp", "westTower", [[1060, 393], [1172, 419], [1277, 502]], true],
  ["start", "crystalEntry"], ["crystalEntry", "crystalExit"],
  ["crystalEntry", "crystal", [[924, 778], [925, 677], [923, 570], [941, 526], [976, 491]]],
  ["crystal", "crystalExit", [[1098, 505], [1141, 548], [1152, 634], [1154, 752], [1170, 792]]],
  ["crystalExit", "castleRoad", [[1303, 812], [1350, 801], [1363, 769]]],
  ["castleRoad", "gate", [[1360, 606], [1363, 531]]],
  ["gate", "westTower", [[1354, 522]], true], ["gate", "eastTower", [[1379, 522]], true],
  ["gate", "courtWest", [[1363, 410], [1327, 383]], true],
  ["gate", "courtEast", [[1368, 410], [1405, 383]], true],
  ["courtWest", "courtEast", [[1368, 393]]],
].map(([from, to, via = [], footpath = false]) => ({
  from: byId[from], to: byId[to], via: via.map(([x, y]) => ({ x, y })), footpath,
}));

export const TRAIL_NODES = Object.values(byId);
export const TRAIL_PLACES = byId;
export const TRAIL_BOSS = Object.freeze({ id: "core", x: 1368, y: 326 });
const coreEdges = [byId.courtWest, byId.courtEast];
const links = Object.fromEntries(TRAIL_NODES.map(node => [node.id, []]));
for (const { from, to } of TRAIL_EDGES) {
  links[from.id].push(to);
  links[to.id].push(from);
}

export function trailNeighbors(cell) {
  return links[cell.id] || [];
}

export function trailSegment(from, to) {
  for (const edge of TRAIL_EDGES) {
    if (edge.from.id === from.id && edge.to.id === to.id) return [...edge.via, to];
    if (edge.to.id === from.id && edge.from.id === to.id) return [...edge.via].reverse().concat(to);
  }
  return [to];
}

// The core can be targeted from the courtyard but is never a movement node.
const distances = new Map();
for (const origin of [...TRAIL_NODES, TRAIL_BOSS]) {
  const queue = [origin];
  const reached = new Map([[origin.id, 0]]);
  for (const cell of queue) {
    const neighbors = cell === TRAIL_BOSS ? coreEdges : trailNeighbors(cell);
    for (const next of neighbors) {
      if (reached.has(next.id)) continue;
      reached.set(next.id, reached.get(cell.id) + 1);
      queue.push(next);
    }
  }
  distances.set(origin.id, reached);
}

export function trailDistance(a, b) {
  if (a.id === TRAIL_BOSS.id) return distances.get(a.id)?.get(b.id) ?? Infinity;
  if (b.id === TRAIL_BOSS.id) return distances.get(b.id)?.get(a.id) ?? Infinity;
  return distances.get(a.id)?.get(b.id) ?? Infinity;
}
