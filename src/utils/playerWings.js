import { SERVER_URL } from "../config.js";
import { getPlayerData, setPlayerData } from "../server/utils/playerData.js";

export async function fetchPlayerWings(userId) {
  const response = await fetch(`${SERVER_URL}/users/${encodeURIComponent(userId)}/wings`);
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Không thể tải đôi cánh");
  return data;
}

export async function equipPlayerWing(scene, userId, wingId) {
  const response = await fetch(`${SERVER_URL}/users/${encodeURIComponent(userId)}/wings/active`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ wing_id: wingId }),
  });
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Không thể đổi trang bị cánh");
  const equipped = Number(data.active_wing_id || 0);
  const player = getPlayerData(scene);
  if (Number(player?.user?.id) === Number(userId)) {
    player.user.active_wing_id = equipped;
    setPlayerData(scene, player);
  }
  return equipped;
}
