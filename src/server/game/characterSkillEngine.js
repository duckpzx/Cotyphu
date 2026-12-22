// =============================================================================
// src/server/game/characterSkillEngine.js — Character Active & Passive Skills
// =============================================================================
import db from "../config/db.js";
import { PASSIVE_COOLDOWN_TURNS } from "./constants.js";
import { getSkinTierPerks } from "../../shared/skinPerks.js";
import { SOLO_DUEL } from "../../shared/soloDuelRules.js";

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
  const rawAmt = Number(amount || 0);
  if (player.solo_duel && rawAmt > 0) {
    const gained = Math.max(0, Math.min(rawAmt, SOLO_DUEL.energyPerTurnCap - (player.solo_energy_gained || 0), maxE - (player.energy || 0)));
    player.solo_energy_gained = (player.solo_energy_gained || 0) + gained;
    player.energy = (player.energy || 0) + gained;
    return;
  }
  const mult = Number(player.skin_perks?.energyGainMult || getSkinTierPerks(player.skin).energyGainMult || 1);
  const scaledAmt = rawAmt > 0 ? Math.ceil(rawAmt * mult) : rawAmt;
  player.energy = Math.min(maxE, Math.max(0, (Number(player.energy) || 0) + scaledAmt));
}


function canTriggerPassive(player, passiveType) {
  return (
    player?.skill?.passive_type === passiveType &&
    (Number(player.passive_active_turns) || 0) > 0
  );
}

function emitPassiveEffect(roomId, player, details = {}) {
  io.to(`room_${roomId}`).to(`game_${roomId}`).emit("game:char_passive_triggered", {
    user_id: player.user_id,
    name: player.name,
    passive_name: player.skill?.passive_name || "Nội tại",
    passive_type: player.skill?.passive_type,
    phase: "triggered",
    ...details,
  });
}

function triggerPassiveCooldown(gs, room_id, player, turns = null, message = null, visual = {}) {
  if (!player) return;
  const defaultCd = Number(player.skill?.passive_cooldown_turns ?? PASSIVE_COOLDOWN_TURNS);
  const finalTurns = Math.max(1, Number(turns ?? defaultCd));
  player.passive_active_turns = 0;
  player.passive_cooldown_left = finalTurns;
  if (message) {
    emitPassiveEffect(room_id, player, { passive_cooldown_left: finalTurns, message, ...visual });
  }
  emitCharSkillState(room_id);
}

function awardPassiveEnergy(gs, roomId, player, type) {
  if (!canTriggerPassive(player, type)) return false;
  const amount = Math.max(0, Number(player.skill.passive_value) || 0);
  const previousEnergy = Number(player.energy) || 0;
  addCharEnergy(player, amount);
  const gained = player.energy - previousEnergy;
  const message = gained > 0
    ? `${player.name} dùng ${player.skill.passive_name}: +${gained} Nộ!`
    : `${player.name} kích hoạt ${player.skill.passive_name} khi đã đầy Nộ.`;
  triggerPassiveCooldown(gs, roomId, player, undefined, message, { amount: gained, unit: "rage" });
  return true;
}

function consumeEscortShield(roomId, target, blockedName) {
  if (!target.escort_shield) return false;
  target.escort_shield = false;
  io.to(`room_${roomId}`).to(`game_${roomId}`).emit("game:char_skill_fx", {
    type: "escort_shield_block", target_user_id: target.user_id,
    message: `Khiên Hộ Tống của ${target.name} đã chặn ${blockedName}!`,
  });
  emitCharSkillState(roomId);
  return true;
}

function reduceForcedRetreat(gs, roomId, target, steps) {
  if (!canTriggerPassive(target, "stand_ground")) return steps;
  const blocked = Math.min(steps, Math.max(0, Number(target.skill.passive_value) || 0));
  if (blocked > 0) {
    triggerPassiveCooldown(gs, roomId, target, undefined,
      `${target.name} dùng Kiên Định, giảm ${blocked} ô bị đẩy lùi!`, { amount: blocked, unit: "steps" });
  }
  return steps - blocked;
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
      skin_tier: p.skin_perks?.tier || getSkinTierPerks(p.skin).tier,
      skin_number: Number(p.skin || 1),
      passive_cooldown_turns: Number(p.skill?.passive_cooldown_turns ?? PASSIVE_COOLDOWN_TURNS),
      passive_duration_turns: Number(p.skill?.passive_duration_turns ?? 2),
      energy_gain_pct: p.solo_duel ? 0 : Number(p.skin_perks?.energyGainPct || 0),
      skill_recharge_left: Math.max(0, Math.min(SOLO_DUEL.skillRechargeTurns,
        Math.floor(((p.solo_skill_ready_turn || 0) - gs.turn_number) / 2))),
      solo_duel: !!p.solo_duel,
      used_skill_this_turn: !!p.used_skill_this_turn,
      passive_cooldown_left: Number(p.passive_cooldown_left || 0),
      passive_active_turns: Number(p.passive_active_turns || 0),
      skill: p.skill || null,
      dice_bias: p.dice_bias || null,
      rent_shield_turns: p.rent_shield_turns || 0,
      rent_refund_pending: !!p.rent_refund_pending,
      cursed_turns: p.cursed_turns || 0,
      soul_mark_turns: p.soul_mark_turns || 0,
      escort_shield: !!p.escort_shield,
    })),
  });
}

function checkZombieRevive(gs, room_id, player) {
  if (!player || player.revive_used) return;
  if (player.skill?.passive_type !== "revive_cash_percent") return;
  const startingCash = gs.starting_cash ?? (gs.bet_ecoin || 5000) * 20;
  const threshold = Math.floor(startingCash * (player.skill.passive_value || 15) / 100);
  if ((player.cash || 0) < threshold && (player.cash || 0) >= 0) {
    player.revive_used = true;
    player.cash += threshold;
    emitPassiveEffect(room_id, player, {
      amount: threshold,
      message: `${player.name} kích hoạt ${player.skill.passive_name}: hồi +${threshold.toLocaleString()} tiền mặt!`,
    });
  }
}


  return {
    getCharacterSkillForPlayer,
    addCharEnergy,
    canTriggerPassive,
    emitPassiveEffect,
    triggerPassiveCooldown,
    awardPassiveEnergy,
    consumeEscortShield,
    reduceForcedRetreat,
    emitCharSkillState,
    checkZombieRevive,
  };
}
