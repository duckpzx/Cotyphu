// =============================================================================
// src/server/game/constants.js — Game Rules & Engine Constants
// =============================================================================
export const PLANET_COLORS = ["red", "blue", "purple", "orange"];
export const SKILL_CELLS = [0, 9, 18, 28]; // ô kỹ năng — không mua/thuê
export const TOTAL_CELLS = 37;
export const MAX_CELL_LEVEL = 2;
export const PASSIVE_COOLDOWN_TURNS = 3;
export const TURN_AFK_TIMEOUT_MS = 15000;
export const TAX_BOOST_DURATION = 5; // số lượt tung xúc sắc tồn tại
export const LOADING_BARRIER_TIMEOUT_MS = 22000; // trần chờ tối đa 4 người tải tài nguyên (22s)
export const ROLL_WATCHDOG_TIMEOUT_MS = 12000; // chống kẹt phase ROLLING/MOVING nếu rớt mạng giữa lúc tung
export const DEBT_DECISION_TIMEOUT_MS = 30000; // chống treo trận vĩnh viễn ở bảng Bán Nhà Trả Nợ (30s)
