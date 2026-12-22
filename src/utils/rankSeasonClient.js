import { seasonImageUrl } from "../shared/rankSeasonCosmetics.js";
import { seasonRankProgress } from "../shared/seasonRanks.js";

export function rankSeasonToken() {
  try {
    const player = JSON.parse(localStorage.getItem("playerData") || "null");
    if (player?.token) return player.token;
  } catch {}
  return localStorage.getItem("token") || "";
}

export async function rankSeasonLocker(options = {}, token = rankSeasonToken(), action = "") {
  if (!token) return null;
  const response = await fetch(`/api/ranking/season/locker${action}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result?.message || "Không tải được bộ sưu tập mùa.");
  return result;
}

export async function fetchSeasonStanding(userId) {
  const id = Number(userId);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const response = await fetch(`/ranking?type=season&limit=3&user_id=${id}`, { cache: "no-store" });
  if (!response.ok) return null;
  const data = await response.json();
  if (!data.success || !data.season || Number(data.me?.user_id) !== id) return null;
  return {
    season: data.season,
    progress: seasonRankProgress(data.me.exp),
    rank: data.me.rank,
    matches: Number(data.me.matches || 0),
    wins: Number(data.me.wins || 0),
  };
}

export const seasonPalette = {
  gold: { light: "#ffe7a8", dark: "#47300c" },
  violet: { light: "#f1cdff", dark: "#352051" },
  azure: { light: "#c1f7ff", dark: "#103a51" },
};

export function seasonProfileArt(item) {
  const icon = seasonImageUrl(item?.icon_url);
  const background = seasonImageUrl(item?.background_url);
  return icon && background ? { icon, background, ...(seasonPalette[item.palette] || seasonPalette.gold) } : null;
}
