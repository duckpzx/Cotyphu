/**
 * gameIcons.js — Helper tái sử dụng hiển thị 53 icon 3D sắc nét từ assets/ui/shared/icons_1.png
 * Ảnh nguồn thực tế 512×341 với 53 icon bố trí theo 7 hàng (8×6 + 5).
 * Mỗi icon được định nghĩa bằng bounding box pixel thật (GAME_ICON_FRAMES) để cắt sắc nét,
 * giữ đúng tỷ lệ gốc, không méo dọc và không lem sang icon kế bên.
 */

export const GAME_ICONS_PATH = "assets/ui/shared/icons_1.png";
export const GAME_ICONS_COLS = 8;
export const GAME_ICONS_ROWS = 7;
export const GAME_ICONS_CELL = 64;
export const GAME_ICONS_W = GAME_ICONS_COLS * GAME_ICONS_CELL; // 512 (legacy Phaser grid)
export const GAME_ICONS_H = GAME_ICONS_ROWS * GAME_ICONS_CELL; // 448 (legacy Phaser grid)
export const GAME_ICONS_SRC_W = 512;
export const GAME_ICONS_SRC_H = 341;

// The announcement badges use source-pixel bounds from the current 512×341 artwork.
export const ANNOUNCEMENT_ICONS_PATH = `${GAME_ICONS_PATH}?v=5`;
export const ANNOUNCEMENT_BADGE_FRAMES = {
  HOT: { x: 153, y: 249, w: 50, h: 45 },
  NEW: { x: 213, y: 254, w: 52, h: 36 },
  TOP: { x: 275, y: 253, w: 50, h: 39 },
};

const ICON_ORDER = [
  "coin", "diamond", "potion_gold", "potion_hp", "lightning", "exp", "crown", "chest",
  "gift", "scroll", "medal", "upgrade_up", "shield", "trophy", "clock", "calendar",
  "key", "lock", "gear", "mail", "chat", "megaphone", "heart", "potion_blue",
  "coins_stack", "clover", "ticket_purple", "ticket_blue", "cart", "shop", "star_ribbon", "candy",
  "book", "quill_scroll", "money_bag", "podium", "rank_2", "rank_3", "rank_4", "rank_5",
  "rank_6", "rank_star", "tag_hot", "tag_new", "tag_top", "arrow_up", "arrow_down", "crown_sm",
  "info", "help", "check", "cross", "refresh",
];

// Bounding box pixel thật đo trực tiếp từ assets/ui/shared/icons_1.png (512×341) + 1px biên chống cắt anti-alias
export const GAME_ICON_FRAMES = {
  // Row 0
  coin:          { x: 32,  y: 3,   w: 50, h: 48 },
  diamond:       { x: 96,  y: 6,   w: 49, h: 43 },
  potion_gold:   { x: 158, y: 2,   w: 40, h: 48 },
  potion_hp:     { x: 219, y: 2,   w: 37, h: 48 },
  lightning:     { x: 277, y: 3,   w: 41, h: 48 },
  exp:           { x: 330, y: 2,   w: 54, h: 51 },
  crown:         { x: 393, y: 5,   w: 52, h: 43 },
  chest:         { x: 453, y: 5,   w: 52, h: 44 },
  // Row 1
  gift:          { x: 32,  y: 56,  w: 52, h: 47 },
  scroll:        { x: 92,  y: 57,  w: 52, h: 46 },
  medal:         { x: 154, y: 54,  w: 48, h: 50 },
  upgrade_up:    { x: 216, y: 55,  w: 44, h: 47 },
  shield:        { x: 275, y: 54,  w: 48, h: 49 },
  trophy:        { x: 332, y: 56,  w: 52, h: 46 },
  clock:         { x: 393, y: 56,  w: 48, h: 46 },
  calendar:      { x: 453, y: 56,  w: 50, h: 45 },
  // Row 2
  key:           { x: 32,  y: 106, w: 49, h: 47 },
  lock:          { x: 98,  y: 106, w: 42, h: 46 },
  gear:          { x: 157, y: 107, w: 47, h: 44 },
  mail:          { x: 215, y: 112, w: 47, h: 36 },
  chat:          { x: 275, y: 108, w: 48, h: 43 },
  megaphone:     { x: 334, y: 109, w: 53, h: 41 },
  heart:         { x: 393, y: 110, w: 51, h: 41 },
  potion_blue:   { x: 460, y: 106, w: 39, h: 47 },
  // Row 3
  coins_stack:   { x: 35,  y: 158, w: 46, h: 41 },
  clover:        { x: 95,  y: 155, w: 48, h: 46 },
  ticket_purple: { x: 153, y: 159, w: 51, h: 40 },
  ticket_blue:   { x: 213, y: 157, w: 51, h: 42 },
  cart:          { x: 274, y: 159, w: 49, h: 40 },
  shop:          { x: 334, y: 160, w: 53, h: 39 },
  star_ribbon:   { x: 395, y: 157, w: 48, h: 44 },
  candy:         { x: 452, y: 159, w: 52, h: 42 },
  // Row 4
  book:          { x: 30,  y: 206, w: 53, h: 42 },
  quill_scroll:  { x: 93,  y: 206, w: 50, h: 42 },
  money_bag:     { x: 151, y: 205, w: 50, h: 43 },
  podium:        { x: 212, y: 208, w: 51, h: 33 },
  rank_2:        { x: 275, y: 207, w: 50, h: 37 },
  rank_3:        { x: 334, y: 209, w: 51, h: 37 },
  rank_4:        { x: 393, y: 207, w: 51, h: 39 },
  rank_5:        { x: 452, y: 207, w: 49, h: 38 },
  // Row 5
  rank_6:        { x: 29,  y: 255, w: 53, h: 36 },
  rank_star:     { x: 91,  y: 255, w: 53, h: 37 },
  tag_hot:       { x: 153, y: 250, w: 49, h: 43 },
  tag_new:       { x: 214, y: 255, w: 50, h: 34 },
  tag_top:       { x: 276, y: 254, w: 48, h: 37 },
  arrow_up:      { x: 334, y: 251, w: 46, h: 44 },
  arrow_down:    { x: 396, y: 252, w: 45, h: 44 },
  crown_sm:      { x: 452, y: 254, w: 49, h: 39 },
  // Row 6
  info:          { x: 33,  y: 297, w: 45, h: 42 },
  help:          { x: 96,  y: 297, w: 44, h: 42 },
  check:         { x: 158, y: 297, w: 45, h: 42 },
  cross:         { x: 218, y: 297, w: 46, h: 42 },
  refresh:       { x: 280, y: 296, w: 45, h: 43 },
};

export const GAME_ICON_MAP = Object.fromEntries(
  ICON_ORDER.map((name, idx) => [
    name,
    { col: idx % GAME_ICONS_COLS, row: Math.floor(idx / GAME_ICONS_COLS) },
  ])
);

/**
 * Đăng ký toàn bộ 53 sub-frame theo bounding box pixel thật (512×341) lên 1 texture Phaser
 * (vd: "board_game_icons") để dùng `scene.add.image(x, y, "board_game_icons", "arrow_up")`
 * sắc nét, giữ nguyên tỷ lệ và không bị cắt lem.
 */
export function registerPhaserGameIconFrames(scene, textureKey = "board_game_icons") {
  if (!scene?.textures?.exists?.(textureKey)) return false;
  const tex = scene.textures.get(textureKey);
  if (!tex) return false;
  for (const [name, f] of Object.entries(GAME_ICON_FRAMES)) {
    if (!tex.has(name)) {
      tex.add(name, 0, f.x, f.y, f.w, f.h);
    }
  }
  return true;
}

/**
 * Tạo HTML <span> cắt 1 icon 3D sắc nét từ icons_1.png (hoặc đồng Ecoin xanh "ecoin") để thay thế emoji trong DOM UI.
 * Cắt đúng theo bounding box pixel thật (512×341), giữ đúng tỷ lệ gốc, căn giữa trong ô vuông sz×sz, không lem biên.
 */
export function buildDomGameIconHtml(name, size = 26, { title = "", className = "", pad = 2 } = {}) {
  const sz = Math.max(12, Math.round(size));
  const p = Math.max(0, Math.round(pad));
  const titleAttr = title ? ` title="${String(title).replace(/"/g, "&quot;")}"` : "";
  const cls = className ? `cpvm-game-icon-wrap ${className}` : "cpvm-game-icon-wrap";

  if (name === "ecoin") {
    return `<span class="${cls}"${titleAttr} style="display:inline-flex;align-items:center;justify-content:center;box-sizing:content-box;width:${sz}px;height:${sz}px;padding:${p}px;margin:-${p}px 0;flex-shrink:0;vertical-align:middle;line-height:0;"><img src="/assets/ui/shared/coin.png" alt="Ecoin" draggable="false" style="display:block;flex-shrink:0;box-sizing:content-box;width:${sz}px;height:${sz}px;object-fit:contain;pointer-events:none;user-select:none;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,0.22));" /></span>`;
  }

  const frame = GAME_ICON_FRAMES[name];
  if (!frame) return "";

  const scale = sz / Math.max(frame.w, frame.h);
  const w = (frame.w * scale).toFixed(2);
  const h = (frame.h * scale).toFixed(2);
  const bgW = (GAME_ICONS_SRC_W * scale).toFixed(2);
  const bgH = (GAME_ICONS_SRC_H * scale).toFixed(2);
  const posX = (-frame.x * scale).toFixed(2);
  const posY = (-frame.y * scale).toFixed(2);
  return `<span class="${cls}"${titleAttr} style="display:inline-flex;align-items:center;justify-content:center;box-sizing:content-box;width:${sz}px;height:${sz}px;padding:${p}px;margin:-${p}px 0;flex-shrink:0;vertical-align:middle;line-height:0;"><span class="cpvm-game-icon" style="display:block;flex-shrink:0;box-sizing:content-box;width:${w}px;height:${h}px;background-image:url('/${ANNOUNCEMENT_ICONS_PATH}');background-repeat:no-repeat;background-size:${bgW}px ${bgH}px;background-position:${posX}px ${posY}px;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,0.18));"></span></span>`;
}
