import { TRAIL_BOSS, TRAIL_NODES, TRAIL_PLACES, trailDistance, trailNeighbors } from "./ruinRaidTrail.js";

export const RAID_COLUMNS = 11;
export const RAID_ROWS = 6;
export const RAID_TURN_LIMIT = 14;
export const RAID_MAX_HEALTH = 14;
export const RAID_MAX_BOSS = 24;
export const RAID_MAX_CHARGE = 6;

export const BOSS_TILE = Object.freeze({ x: 8, y: 2 });
export const TOWERS = Object.freeze([{ x: 3, y: 1 }, { x: 7, y: 4 }]);
export const SUPPLY = Object.freeze({ x: 4, y: 3 });

export const RAID_BOSSES = Object.freeze({
  boar: {
    name: "Vua Lợn Rừng",
    attack: "Húc càn tuyến đường",
    fury: "Cuồng Nộ · Càn quét rộng",
    tip: "Di chuyển sang nhánh đường khác để né cú húc.",
  },
  devil: {
    name: "Quỷ Vương",
    attack: "Trảm dọc",
    fury: "Cuồng Nộ · Xé chữ thập",
    tip: "Tránh đứng cùng cột (và cùng hàng khi Boss nổi giận).",
  },
  shaman: {
    name: "Vua Pháp Sư",
    attack: "Vòng nguyền tầm gần",
    fury: "Cuồng Nộ · Nguyền lan rộng",
    tip: "Tận dụng Lôi Kích tầm xa hoặc Phản Khiên để áp sát.",
  },
});

export const RAID_SKILLS = Object.freeze({
  strike: {
    name: "Đòn thường",
    short: "Thường",
    cost: 0,
    detail: "Đánh khi dừng sát Thủ Hộ. Dùng miễn phí.",
  },
  hammer: {
    name: "Búa Nứt",
    short: "Búa Nứt",
    cost: 2,
    detail: "Phá tháp cách tối đa 2 bước. Đứng sát Thủ Hộ để đánh nứt giáp.",
  },
  lightning: {
    name: "Lôi Kích",
    short: "Lôi Kích",
    cost: 2,
    detail: "Đánh từ tối đa 3 bước. Mạnh hơn khi Thủ Hộ đã nứt giáp.",
  },
  guard: {
    name: "Phản Khiên",
    short: "Phản Khiên",
    cost: 1,
    detail: "Chặn đòn ở điểm đỏ. Gây sát thương khi cách Thủ Hộ tối đa 2 bước.",
  },
});

const GRID_LAYOUT = Object.freeze({ boss: BOSS_TILE, towers: TOWERS, supply: SUPPLY });
const TRAIL_LAYOUT = Object.freeze({
  boss: TRAIL_BOSS,
  towers: [TRAIL_PLACES.westTower, TRAIL_PLACES.eastTower],
  supply: TRAIL_PLACES.inn,
  nodes: TRAIL_NODES,
});

export const raidLayout = state => (state?.mapId === "trail" ? TRAIL_LAYOUT : GRID_LAYOUT);
export const sameTile = (a, b) => Boolean(a && b) && (
  a.id && b.id ? a.id === b.id : (a.x === b.x && a.y === b.y)
);
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const raidDistance = (state, a, b) => (state?.mapId === "trail" ? trailDistance(a, b) : distance(a, b));
export const besideRaidBoss = (cell, state) => raidDistance(state, cell, raidLayout(state).boss) === 1;

export function raidSkillCost(state, skill) {
  if (!Object.hasOwn(RAID_SKILLS, skill)) return 0;
  return skill === "guard" && state?.campShield ? 0 : RAID_SKILLS[skill].cost;
}

const inside = ({ x, y }) => Number.isInteger(x) && Number.isInteger(y)
  && x >= 0 && x < RAID_COLUMNS && y >= 0 && y < RAID_ROWS;
export const tileKey = cell => (cell?.id ? cell.id : `${cell.x},${cell.y}`);

const gridNeighbors = ({ x, y }) => [
  { x: x - 1, y }, { x: x + 1, y }, { x, y: y - 1 }, { x, y: y + 1 },
].filter(cell => inside(cell) && !sameTile(cell, BOSS_TILE));

function raidPaths(state, start, steps) {
  const paths = new Map([[tileKey(start), [start]]]);
  const queue = [start];
  for (const cell of queue) {
    const path = paths.get(tileKey(cell));
    if (path.length > steps) continue;
    const nextList = state.mapId === "trail" ? trailNeighbors(cell) : gridNeighbors(cell);
    for (const next of nextList) {
      const key = tileKey(next);
      if (paths.has(key)) continue;
      paths.set(key, [...path, next]);
      queue.push(next);
    }
  }
  return paths;
}

export function startRaid(bossId = "boar", mapId = "trail") {
  const trail = mapId !== "grid";
  return {
    phase: "roll",
    round: 1,
    health: RAID_MAX_HEALTH,
    maxHealth: RAID_MAX_HEALTH,
    boss: RAID_MAX_BOSS,
    maxBoss: RAID_MAX_BOSS,
    bossId: Object.hasOwn(RAID_BOSSES, bossId) ? bossId : "boar",
    mapId: trail ? "trail" : "grid",
    hero: trail ? TRAIL_PLACES.start : { x: 1, y: 3 },
    towers: [true, true],
    healsLeft: 2,
    usedCache: false,
    lossReason: null,
    face: 0,
    steps: 0,
    charge: 2,
    charged: 0,
    cracked: false,
    visitedSites: [],
    wind: false,
    windUsed: false,
    campShield: false,
    conduit: false,
    lines: [
      "Phá hai tháp để bỏ giáp của Thủ Hộ.",
      "Bạn có sẵn 2 Nộ để dùng chiêu.",
    ],
  };
}

export function rollRaid(state, random = Math.random) {
  if (state.phase !== "roll") return state;
  const face = 1 + Math.floor(random() * 6);
  const steps = Math.max(3, face) + (state.wind ? 2 : 0);
  const gain = face <= 2 ? 2 : 1;
  const charge = Math.min(RAID_MAX_CHARGE, state.charge + gain);
  return {
    ...state,
    phase: "move",
    face,
    steps,
    charge,
    charged: charge - state.charge,
    wind: false,
    windUsed: state.wind,
  };
}

export function raidTargets(state) {
  return state.phase === "move" ? raidPaths(state, state.hero, state.steps) : new Map();
}

export function raidThreat(state, cell) {
  if (!state || state.boss <= 0 || !cell) return false;
  const aim = state.hero;
  const furious = state.boss <= Math.floor((state.maxBoss || RAID_MAX_BOSS) / 2);
  if (state.mapId === "trail") {
    if (state.bossId === "devil") {
      return Math.abs(cell.x - aim.x) <= 85 || (furious && Math.abs(cell.y - aim.y) <= 68);
    }
    if (state.bossId === "shaman") {
      return Math.hypot(cell.x - aim.x, cell.y - aim.y) <= (furious ? 210 : 148);
    }
    return cell.lane === aim.lane || (furious && trailDistance(aim, cell) <= 1);
  }
  if (state.bossId === "devil") return cell.x === aim.x || (furious && cell.y === aim.y);
  if (state.bossId === "shaman") return distance(cell, aim) <= (furious ? 2 : 1);
  const extraRow = aim.y < BOSS_TILE.y ? aim.y + 1 : aim.y - 1;
  return cell.y === aim.y || (furious && cell.y === extraRow);
}

export const raidAttackDamage = state => (state.boss <= Math.floor((state.maxBoss || RAID_MAX_BOSS) / 2) ? 3 : 2);

export function previewRaidTurn(state, destination, skill = "strike") {
  if (!destination || !Object.hasOwn(RAID_SKILLS, skill)) return null;
  const heroPath = raidTargets(state).get(tileKey(destination));
  if (!heroPath) return null;

  const target = heroPath.at(-1);
  const layout = raidLayout(state);
  const cost = raidSkillCost(state, skill);
  const trail = state.mapId === "trail";
  const site = trail && target.id && !state.visitedSites.includes(target.id) ? target.id : "";

  const wind = site === "mill";
  const pickedCamp = site === "camp";
  const pickedCrystal = site === "crystal";
  const conduit = state.conduit || pickedCrystal;
  const useConduit = skill === "lightning" && conduit && target.id === "crystal" && raidDistance(state, target, layout.boss) > 3;

  // 1. Kiểm tra tắt Tháp (đi vào ô Tháp hoặc dùng Búa Nứt trong tầm 2 bước)
  const towersAfterWalk = state.towers.map((active, i) => active && !sameTile(target, layout.towers[i]));
  const towerTarget = skill === "hammer"
    ? towersAfterWalk.reduce((closest, active, i) => {
        if (!active || raidDistance(state, target, layout.towers[i]) > 2) return closest;
        return closest < 0 || raidDistance(state, target, layout.towers[i]) < raidDistance(state, target, layout.towers[closest])
          ? i : closest;
      }, -1)
    : -1;

  const nextTowers = towersAfterWalk;
  if (towerTarget >= 0 && state.charge >= cost) nextTowers[towerTarget] = false;
  const exposed = nextTowers.every(active => !active);
  const threatened = raidThreat(state, target);
  const distToBoss = raidDistance(state, target, layout.boss);

  // 2. Kiểm tra điều kiện chiêu thức rõ ràng, ít cản trở nhất có thể
  let issue = "";
  if (state.charge < cost) {
    issue = `Thiếu Nộ (cần ${cost} Nộ)`;
  } else if (skill === "hammer" && towerTarget < 0 && distToBoss > 1) {
    issue = exposed ? "Búa Nứt cần điểm đứng sát Thủ Hộ."
      : "Chọn điểm cách tháp sáng tối đa 2 bước hoặc đứng sát Thủ Hộ.";
  } else if (skill === "lightning" && !useConduit && distToBoss > 3) {
    issue = "Chọn điểm cách Thủ Hộ tối đa 3 bước.";
  } else if (skill === "guard" && !threatened && distToBoss > 2) {
    issue = "Chọn điểm đỏ hoặc điểm cách Thủ Hộ tối đa 2 bước.";
  }

  if (issue) return { issue, heroPath };

  // 3. Hồi máu & Phòng thủ
  const maxHp = state.maxHealth || RAID_MAX_HEALTH;
  const healsLeft = state.healsLeft ?? (state.usedCache ? 0 : 1);
  const usedCache = healsLeft > 0 && state.health < maxHp && sameTile(target, layout.supply);
  const healed = usedCache ? Math.min(4, maxHp - state.health) : 0;

  const shielded = threatened && skill === "guard";
  const hit = threatened && !shielded ? raidAttackDamage(state) : 0;
  const health = Math.max(0, state.health + healed - hit);

  // 4. Tính sát thương lên Boss (Giáp Tháp chỉ giảm 50% thay vì miễn nhiễm hoàn toàn → luôn cảm giác đánh sướng!)
  const armorScale = exposed ? 1 : 0.5;
  let heroDamage = 0;
  let cracked = state.cracked;
  let comboTriggered = false;
  let refundCharge = 0;

  if (health > 0) {
    if (skill === "hammer") {
      if (towerTarget >= 0) {
        refundCharge += 1; // thưởng +1 Nộ khi đập Tháp từ xa
      } else if (distToBoss === 1) {
        heroDamage = Math.ceil(6 * armorScale);
        cracked = true;
      }
    } else if (skill === "lightning") {
      const base = cracked ? 9 : 5;
      if (cracked) comboTriggered = true;
      heroDamage = Math.ceil(base * armorScale);
      cracked = false;
    } else if (skill === "guard") {
      if (distToBoss <= 2) {
        heroDamage = Math.ceil(4 * armorScale);
        if (shielded) refundCharge += 1;
      }
    } else if (skill === "strike" && distToBoss === 1) {
      heroDamage = Math.ceil(4 * armorScale);
    }
  }

  const damage = Math.min(state.boss, heroDamage);

  // Nộ cộng thêm từ Địa danh / Hoàn chiêu
  const siteCharge = (pickedCrystal ? 2 : 0) + (wind ? 1 : 0);
  const nextCharge = Math.min(RAID_MAX_CHARGE, Math.max(0, state.charge - cost + refundCharge + siteCharge));
  const siteReward = wind || pickedCamp || pickedCrystal ? site : null;

  return {
    heroPath,
    hero: target,
    towers: nextTowers,
    exposed,
    threatened,
    towerTarget,
    cracked,
    comboTriggered,
    boss: state.boss - damage,
    charge: nextCharge,
    refundCharge,
    bonusCharge: siteCharge,
    siteReward,
    useConduit,
    wind: state.wind || wind,
    campShield: pickedCamp || (state.campShield && skill !== "guard"),
    conduit: conduit && !useConduit,
    damage,
    health,
    hit,
    healed,
    usedCache,
    healsLeft: usedCache ? Math.max(0, healsLeft - 1) : healsLeft,
    shielded,
    distToBoss,
  };
}

export function resolveRaid(state, target, skill = "strike") {
  const plan = previewRaidTurn(state, target, skill);
  if (!plan || plan.issue) return null;

  const notes = [];
  raidLayout(state).towers.forEach((tile, i) => {
    if (state.towers[i] && !plan.towers[i]) {
      const actor = plan.towerTarget === i ? "Búa Nứt" : "Bạn";
      notes.push(`${actor} đã phá ${tile.label || `tháp ${i + 1}`}.`);
    }
  });
  if (state.towers.some(Boolean) && plan.exposed) {
    notes.push("Cả hai tháp đã tắt. Thủ Hộ mất giáp.");
  }
  if (plan.usedCache) notes.push(`Nhà hồi sức: +${plan.healed} máu.`);
  if (plan.siteReward === "mill") notes.push("Cối xay: +2 bước lượt sau & +1 Nộ!");
  if (plan.siteReward === "camp") notes.push("Trại Tiếp Tế: một lần Phản Khiên miễn phí.");
  if (plan.siteReward === "crystal") notes.push("Trụ Pha Lê: +2 Nộ & mở Dẫn Sét toàn map!");
  if (plan.useConduit) notes.push("Phóng Lôi Kích siêu xa từ Trụ Pha Lê!");
  if (plan.shielded) notes.push(plan.refundCharge ? "Phản Khiên chặn 100% đòn (+1 Nộ)!" : "Phản Khiên chặn 100% đòn!");
  if (plan.hit) notes.push(`Trúng đòn Boss: −${plan.hit} máu.`);
  if (plan.damage) {
    const tag = plan.comboTriggered ? "Sét đánh vào giáp nứt" : RAID_SKILLS[skill].name;
    notes.push(`${tag}: Thủ Hộ −${plan.damage} máu.`);
  }

  const lossReason = plan.health <= 0
    ? "health"
    : (plan.boss > 0 && state.round >= RAID_TURN_LIMIT ? "timeout" : null);

  return {
    ...plan,
    state: {
      ...state,
      hero: plan.hero,
      towers: plan.towers,
      boss: plan.boss,
      health: plan.health,
      phase: lossReason ? "loss" : plan.boss <= 0 ? "win" : "roll",
      charge: plan.charge,
      cracked: plan.cracked,
      face: 0,
      steps: 0,
      charged: 0,
      wind: plan.wind,
      windUsed: false,
      campShield: plan.campShield,
      conduit: plan.conduit,
      visitedSites: plan.siteReward ? [...state.visitedSites, plan.siteReward] : state.visitedSites,
      round: state.round + 1,
      healsLeft: plan.healsLeft,
      usedCache: plan.healsLeft <= 0,
      lossReason,
      lines: notes.length ? notes : ["Đã di chuyển vào vị trí an toàn."],
    },
  };
}

export function raidStarRating(state) {
  if (state?.phase !== "win") return 0;
  const turnsUsed = Math.max(1, (state.round || 1) - 1);
  if (turnsUsed <= 9 && state.health >= 8) return 3;
  if (turnsUsed <= 12 && state.health >= 5) return 2;
  return 1;
}

