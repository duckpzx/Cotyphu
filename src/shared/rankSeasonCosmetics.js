export const RANK_BOARDS = Object.freeze({
  season: { label: "Cao Thủ", icon: "trophy" },
  wealth: { label: "Đại Gia", icon: "coins_stack" },
  scholar: { label: "Trạng Nguyên", icon: "book" },
  streak: { label: "Chuỗi Thắng", icon: "lightning" },
});

export function isRankBoard(board) {
  return typeof board === "string" && Object.hasOwn(RANK_BOARDS, board);
}

export function seasonStickerId(message) {
  return /^\[linhvat:([a-z0-9-]{1,40})\]$/.exec(String(message || ""))?.[1] || null;
}

export function seasonImageUrl(value) {
  const url = String(value || "");
  return /^\/assets\/(?:ui\/(?:rating|backgrounds)|custom\/rank-seasons)\/[a-z0-9_-]+\.(?:png|webp)$/i.test(url) ? url : "";
}
