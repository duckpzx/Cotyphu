export function getPlayerData(scene){

  let data = scene.registry.get("playerData");

  if(!data){
    data = JSON.parse(localStorage.getItem("playerData"));

    if(data){
      scene.registry.set("playerData", data);
    }
  }

  return data;
}

export function setPlayerData(scene, data){

  scene.registry.set("playerData", data);
  localStorage.setItem("playerData", JSON.stringify(data));
  
  if (scene.registry && scene.registry.events) {
    scene.registry.events.emit("playerData_changed", data);
  }
}

export function needsStarterCharacter(user) {
  return Number(user?.is_new_player) === 1;
}

export function getActiveProfile(scene) {
  const pd = getPlayerData(scene);
  if (!pd || !pd.user) return { characterName: "Dark_Oracle", skin_id: 1, character_id: null, active_wing_id: 0 };

  const activeCharId = pd.user.active_character_id;
  let character = (pd.characters || []).find(c => Number(c.id) === Number(activeCharId));

  if (!character && pd.characters && pd.characters.length > 0) {
    character = pd.characters[0];
  }

  const active_wing_id = Number(pd.user.active_wing_id || 0);
  if (!character) {
    if (pd.active?.characterName) {
      return {
        character_id: pd.active.characterId || activeCharId || null,
        characterName: pd.active.characterName,
        skin_id: Number(pd.active.skin || pd.active.active_skin_id || 1),
        active_wing_id,
      };
    }
    return { characterName: "Dark_Oracle", skin_id: 1, character_id: null, active_wing_id };
  }

  return {
    character_id: character.id,
    characterName: character.name || character.character_name || "Dark_Oracle",
    skin_id: character.active_skin_number || 1,
    active_wing_id
  };
}
