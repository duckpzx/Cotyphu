// =============================================================================
// src/server/game/characterSkillEngine.js — Character Active & Passive Skills
// =============================================================================
import db from "../config/db.js";
import { PASSIVE_COOLDOWN_TURNS } from "./constants.js";

export function createCharacterSkillEngine(ctx) {
  const { io, gameStates } = ctx;

async function getCharacterSkillForPlayer(characterId, characterName) {
  try {
    if (characterId) {
      const [rows] = await db.query("SELECT * FROM character_skills WHERE character_id = ? LIMIT 1", [characterId]);
      if (rows[0]) return rows[0];
    }
    if (characterName) {
      const clean = String(characterName).replace(/ /g, "_");
      const [rows] = await db.query(
        "SELECT cs.* FROM character_skills cs JOIN characters c ON c.id = cs.character_id WHERE c.name = ? LIMIT 1",
        [clean]
      );
      if (rows[0]) return rows[0];
    }
  } catch (e) { console.warn("getCharacterSkillForPlayer error:", e.message); }
  return null;
}

function addCharEnergy(player, amount) {
  if (!player || !player.skill) return;
  const maxE = Number(player.skill.energy_cost || 100);
  player.energy = Math.min(maxE, (Number(player.energy) || 0) + Number(amount || 0));
}


function canTriggerPassive(player, passiveType) {
  return (
    player?.skill?.passive_type === passiveType &&
    (Number(player.passive_active_turns) || 0) > 0
  );
}

function triggerPassiveCooldown(gs, room_id, player, turns = PASSIVE_COOLDOWN_TURNS, message = null) {
  if (!player) return;
  player.passive_active_turns = 0;
  player.passive_cooldown_left = turns;
  if (message) {
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_passive_triggered", {
      user_id: player.user_id,
      name: player.name,
      passive_name: player.skill?.passive_name || "Kỹ năng phụ",
      passive_cooldown_left: turns,
      message,
    });
  }
  emitCharSkillState(room_id);
}

function emitCharSkillState(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;
  io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_skill_state", {
    room_id,
    traps: gs.traps || {},
    players: gs.players.map(p => ({
      user_id: p.user_id,
      energy: p.energy || 0,
      max_energy: p.skill?.energy_cost || 100,
      used_skill_this_turn: !!p.used_skill_this_turn,
      passive_cooldown_left: Number(p.passive_cooldown_left || 0),
      passive_active_turns: Number(p.passive_active_turns || 0),
      skill: p.skill || null,
      dice_bias: p.dice_bias || null,
      rent_shield_turns: p.rent_shield_turns || 0,
      cursed_turns: p.cursed_turns || 0,
      soul_mark_turns: p.soul_mark_turns || 0,
    })),
  });
}

function checkZombieRevive(gs, room_id, player) {
  if (!player || player.revive_used) return;
  if (player.skill?.passive_type !== "revive_cash_percent") return;
  const startingCash = (gs.bet_ecoin || 5000) * 20;
  const threshold = Math.floor(startingCash * (player.skill.passive_value || 15) / 100);
  if ((player.cash || 0) < threshold && (player.cash || 0) >= 0) {
    player.revive_used = true;
    player.cash += threshold;
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:char_passive_triggered", {
      user_id: player.user_id,
      name: player.name,
      passive_name: player.skill.passive_name,
      message: `${player.name} kích hoạt ${player.skill.passive_name}: hồi +${threshold.toLocaleString()} tiền mặt!`,
    });
  }
}


  return {
    getCharacterSkillForPlayer,
    addCharEnergy,
    canTriggerPassive,
    triggerPassiveCooldown,
    emitCharSkillState,
    checkZombieRevive,
  };
}
