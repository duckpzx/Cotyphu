export function recordMatchElimination(state, player, status) {
  const entry = {
    user_id: player.user_id,
    name: player.name,
    turn_order: player.turn_order,
    team_id: player.team_id,
    planet_color: player.planet_color,
    active_avatar_id: player.active_avatar_id,
    characterName: player.characterName,
    skin: player.skin,
    wing_id: player.wing_id,
    status,
  };
  (state.eliminated_players ??= []).push(entry);
  return entry;
}
