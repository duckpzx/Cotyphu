export const DEFAULT_WORLD_ANNOUNCEMENT = "[HỆ THỐNG] CHÀO MỪNG ĐẾN VỚI CHAT THẾ GIỚI — CỜ TỶ PHÚ ONLINE • GIAO LƯU VĂN MINH & CHÚC BẠN CHƠI VUI!";

const VALID_BADGES = new Set(["HOT", "NEW", "TOP"]);

export function normalizeAnnouncementBadge(value) {
  const badge = String(value || "HOT").trim().toUpperCase();
  return VALID_BADGES.has(badge) ? badge : "HOT";
}

export function encodeWorldAnnouncement(message, badge = "HOT") {
  const cleanMessage = String(message || "").trim().replace(/^\[\[BADGE:(?:HOT|NEW|TOP)\]\]\s*/i, "");
  const safeMessage = (cleanMessage || DEFAULT_WORLD_ANNOUNCEMENT).slice(0, 360);
  return `[[BADGE:${normalizeAnnouncementBadge(badge)}]] ${safeMessage}`;
}

export function decodeWorldAnnouncement(rawMessage) {
  const raw = String(rawMessage || "").trim();
  const match = raw.match(/^\[\[BADGE:(HOT|NEW|TOP)\]\]\s*/i);
  const badge = match ? normalizeAnnouncementBadge(match[1]) : "HOT";
  const message = (match
    ? raw.slice(match[0].length)
    : raw.replace(/^🔥\s*/, "").replace(/\s*🔥$/, "").trim()) || DEFAULT_WORLD_ANNOUNCEMENT;
  return { message, icon: badge };
}
