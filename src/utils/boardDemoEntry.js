import { SERVER_URL } from "../config.js";

export function isBoardDemo() {
  return new URLSearchParams(window.location.search).get("demo") === "board";
}

export async function prepareBoardDemo(player, registry) {
  try {
    const query = new URLSearchParams(window.location.search);
    const draft = query.get("tarot_draft");
    const response = await fetch(`${SERVER_URL}/api/demo/start-match`, {
      method: "POST",
      headers: { Authorization: `Bearer ${player.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(draft == null ? {} : {
        tarot_draft: draft, tarot_level: query.get("tarot_level"), tarot_revision: query.get("tarot_revision"),
      }),
      signal: AbortSignal.timeout?.(12000),
    });
    const result = await response.json();
    if (!result.success) return result;

    const { user, characters, backgrounds, skins, active } = result.profile;
    const updated = { ...player, user, characters, skins, backgrounds, active: {
      characterId: active.character_id, characterName: active.characterName,
      skin: active.active_skin_number, active_skin_id: active.active_skin_id,
    } };
    registry.set("playerData", updated);
    localStorage.setItem("playerData", JSON.stringify(updated));
    return { success: true, data: {
      demoMode: true,
      name: user.name || user.username,
      characterName: result.activeCharacter.name,
      skin: result.activeCharacter.skin,
      roomData: result.roomData,
      players: result.players,
    } };
  } catch {
    return { success: false, message: "Không thể mở trận thử. Hãy thử lại sau." };
  }
}
