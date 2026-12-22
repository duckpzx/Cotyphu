import { planetLiquidationValue } from "../../shared/quickDuelRules.js";
import { TOTAL_CELLS } from "./constants.js";

const DAY_MS = 86400000;
const FIRST_DAY = Date.UTC(2026, 11, 11);
const vietnamDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
});
export const DAILY_PUZZLE_EXP = 10;
const VERSION = 1;
const stars = [25000, 25000, 45000];
const planets = costs => costs.map((cost, i) => ({
  id: i + 1, name: ["Tinh cầu Bắc Phong", "Tinh cầu Lam Ngọc", "Tinh cầu Tuyết Sơn"][i], cost,
}));

const recipes = [
  {
    slug: "4k", title: "4K trước cửa phá sản", summary: "Còn 4K và phải trả ngay 30K tiền thuê. Hãy bán tinh cầu rồi trụ qua hai lượt.",
    focus: "hold", focusText: "Giữ Tinh cầu Tuyết Sơn", cash: 4000, position: 6, initialRent: 30000, costs: stars,
    rolls: [{ dice: [2, 3], bonus: 15000 }, { dice: [2, 4], rent: 12000 }],
  },
  {
    slug: "bang-thanh", title: "Tấm vé qua Băng Thành", summary: "Hai ô thuê chặn đường ra khỏi Băng Thành. Bạn có một lá Hộ Mệnh và hai lượt.",
    focus: "reserve", focusText: "Về đích còn lá Hộ Mệnh", cash: 26000, position: 9, guard: 1, costs: [25000, 42000],
    rolls: [{ dice: [3, 2], rent: 18000 }, { dice: [3, 3], rent: 22000, bonus: 3000 }],
  },
  {
    slug: "thay-giao", title: "Lần chốt của Thầy Giáo", summary: "Đáp câu hỏi để kiếm vốn hoặc dùng lá Hộ Mệnh và bán tinh cầu để trụ đến hết hai lượt.",
    focus: "actions", focusText: "Hoàn thành với ít thao tác nhất", cash: 12000, position: 12, guard: 1, costs: [20000, 26000],
    rolls: [{
      dice: [2, 4], rent: 17000,
      quiz: { prompt: "Tinh cầu đầu tư 40K bán lại được 60%. Bạn thu về bao nhiêu?", options: ["16K", "20K", "24K", "30K"], correct: 2, bonus: 18000 },
    }, { dice: [3, 4], rent: 10000 }],
  },
  {
    slug: "kho-bau", title: "Rương dưới lớp tuyết", summary: "Trả khoản thuê đầu để đến được ô có rương. Cân nhắc tinh cầu nào nên giữ.",
    focus: "cash", focusText: "Kết thúc với nhiều tiền mặt nhất", cash: 15000, position: 1, costs: [26000, 48000, 61000],
    rolls: [{ dice: [2, 2], rent: 20000 }, { dice: [1, 3], bonus: 22000 }],
  },
  {
    slug: "tuyet-son", title: "Giữ chốt Tuyết Sơn", summary: "Cả hai lượt đều thu tiền thuê. Lá Hộ Mệnh chỉ miễn tiền ở một ô.",
    focus: "hold", focusText: "Giữ Tinh cầu Tuyết Sơn", cash: 16000, position: 19, guard: 1, costs: [25000, 42000, 60000],
    rolls: [{ dice: [1, 4], rent: 13000 }, { dice: [3, 2], rent: 31000 }],
  },
  {
    slug: "qua-cau", title: "Băng qua cầu Gió Bắc", summary: "Vượt khoản nợ đầu lượt, rồi tìm đường qua cầu. Tiền mặt eo hẹp và có một lá Hộ Mệnh.",
    focus: "reserve", focusText: "Về đích còn lá Hộ Mệnh", cash: 7000, position: 22, initialRent: 19000, guard: 1, costs: [20000, 30000, 42000],
    rolls: [{ dice: [2, 2], rent: 16000 }, { dice: [3, 4], bonus: 9000, rent: 14000 }],
  },
  {
    slug: "luot-cuoi", title: "Số dư lượt cuối", summary: "Một câu hỏi cân nhắc chi phí và một ô thuê cuối cùng. Tìm cách trả tiền với ít thao tác.",
    focus: "actions", focusText: "Hoàn thành với ít thao tác nhất", cash: 21000, position: 11, costs: [30000, 50000],
    rolls: [{
      dice: [3, 4], quiz: { prompt: "Bạn có 12K, bán hai tinh cầu được tổng cộng 27K, rồi trả 30K tiền thuê. Bạn còn bao nhiêu?", options: ["5K", "7K", "9K", "12K"], correct: 2, bonus: 16000 },
    }, { dice: [2, 5], rent: 32000 }],
  },
];

export function puzzleForDate(date = new Date()) {
  const parts = Object.fromEntries(vietnamDate.formatToParts(date).map(part => [part.type, part.value]));
  const day = `${parts.year}-${parts.month}-${parts.day}`;
  const elapsed = Math.floor((Date.UTC(+parts.year, +parts.month - 1, +parts.day) - FIRST_DAY) / DAY_MS);
  const index = ((elapsed % recipes.length) + recipes.length) % recipes.length;
  const recipe = recipes[index];
  return {
    ...recipe, day, version: VERSION, code: `BANG-${day.replaceAll("-", "")}-${index + 1}`,
    planets: planets(recipe.costs),
  };
}

export function makePuzzleState(puzzle) {
  return {
    cash: puzzle.cash, position: puzzle.position, rollIndex: 0, guard: puzzle.guard || 0,
    guardArmed: false, actions: 0, planetIds: puzzle.planets.map(planet => planet.id),
    rentPaid: 0, phase: puzzle.initialRent ? "debt" : "roll", pendingRent: puzzle.initialRent || 0,
    lastRoll: null, message: "",
  };
}

function advance(state, puzzle) {
  state.pendingRent = 0;
  state.phase = state.rollIndex >= puzzle.rolls.length ? "completed" : "roll";
}

function chargeRent(state, puzzle, rent) {
  if (rent && state.guardArmed) {
    state.guardArmed = false;
    state.message += " Lá Hộ Mệnh đã miễn tiền thuê.";
    advance(state, puzzle);
  } else if (state.cash >= rent) {
    state.cash -= rent;
    state.rentPaid += rent;
    if (rent) state.message += ` Đã trả ${rent / 1000}K tiền thuê.`;
    advance(state, puzzle);
  } else {
    state.pendingRent = rent;
    const canSell = puzzle.planets.filter(planet => state.planetIds.includes(planet.id))
      .reduce((sum, planet) => sum + planetLiquidationValue({ build_cost: planet.cost }), 0);
    state.phase = state.cash + canSell < rent ? "failed" : "debt";
    state.message += state.phase === "failed" ? " Tài sản còn lại không đủ trả nợ." : " Chọn tinh cầu để bán.";
  }
}

export function playPuzzleAction(puzzle, before, action, data = {}) {
  const state = { ...before, planetIds: [...before.planetIds], message: "" };
  if (action === "guard" && state.phase === "roll" && state.guard > 0 && !state.guardArmed) {
    state.guard--;
    state.guardArmed = true;
    state.message = "Lá Hộ Mệnh sẽ miễn khoản thuê kế tiếp.";
  } else if (action === "roll" && state.phase === "roll") {
    const step = puzzle.rolls[state.rollIndex];
    if (!step) return null;
    state.rollIndex++;
    state.position = (state.position + step.dice[0] + step.dice[1]) % TOTAL_CELLS;
    state.lastRoll = step.dice;
    state.cash += step.bonus || 0;
    state.message = `Tung ${step.dice.join(" + ")} đến ô ${state.position}.`;
    if (step.bonus) state.message += ` Nhận ${step.bonus / 1000}K tiền mặt.`;
    if (step.quiz) state.phase = "quiz";
    else chargeRent(state, puzzle, step.rent || 0);
  } else if (action === "answer" && state.phase === "quiz") {
    const step = puzzle.rolls[state.rollIndex - 1];
    const option = data.option;
    if (!Number.isInteger(option) || !step.quiz.options[option]) return null;
    if (option === step.quiz.correct) {
      state.cash += step.quiz.bonus;
      state.message = `Đáp đúng, nhận ${step.quiz.bonus / 1000}K.`;
    } else state.message = "Đáp sai. Tiếp tục với số tiền hiện có.";
    chargeRent(state, puzzle, step.rent || 0);
  } else if (action === "sell" && state.phase === "debt") {
    if (!Array.isArray(data.planetIds) || !data.planetIds.length || data.planetIds.length > 3) return null;
    const ids = new Set(data.planetIds);
    if (ids.size !== data.planetIds.length || [...ids].some(id => !state.planetIds.includes(id))) return null;
    const proceeds = puzzle.planets.filter(planet => ids.has(planet.id))
      .reduce((sum, planet) => sum + planetLiquidationValue({ build_cost: planet.cost }), 0);
    if (state.cash + proceeds < state.pendingRent) return null;
    state.planetIds = state.planetIds.filter(id => !ids.has(id));
    state.cash += proceeds;
    state.message = `Đã bán ${ids.size} tinh cầu.`;
    chargeRent(state, puzzle, state.pendingRent);
  } else return null;
  state.actions++;
  return state;
}

export function puzzleSummary(puzzle) {
  return { title: puzzle.title, summary: puzzle.summary, day: puzzle.day, code: puzzle.code, version: puzzle.version,
    focus: puzzle.focusText, focusKind: puzzle.focus, totalRolls: puzzle.rolls.length };
}

export function puzzleClientState(puzzle, state) {
  const currentQuiz = state.phase === "quiz" ? puzzle.rolls[state.rollIndex - 1].quiz : null;
  return {
    ...state,
    planets: puzzle.planets.filter(planet => state.planetIds.includes(planet.id))
      .map(planet => ({ id: planet.id, name: planet.name, price: planetLiquidationValue({ build_cost: planet.cost }) })),
    quiz: currentQuiz ? { prompt: currentQuiz.prompt, options: currentQuiz.options } : null,
  };
}

export function puzzleRecord(puzzle, state) {
  const hold = state.planetIds.includes(3);
  const priority = puzzle.focus === "hold" ? Number(hold) : puzzle.focus === "reserve" ? state.guard
    : puzzle.focus === "actions" ? Math.max(0, 20 - state.actions) : 0;
  return { rank: priority * 1000000 + state.cash, cash: state.cash, guard: state.guard, actions: state.actions, hold };
}
