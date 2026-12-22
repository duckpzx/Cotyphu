import { boardLayout } from "../../shared/boardLayout.js";
import { isSameTeam } from "./propertyMath.js";

// A client normally acknowledges the end of the existing dice animation.
// This grace period lets disconnected clients proceed without that acknowledgement.
const DICE_HANDOFF_GRACE_MS = 4000;

export function clearFateChoice(gs) {
  clearTimeout(gs._fateTimer);
  gs._fateTimer = null;
  gs.fateChoice = null;
  gs.fateMove = null;
}

function promptPayload(gs) {
  const { roll, options, deadline } = gs.fateChoice;
  return { room_id: roll.room_id, turn_number: roll.turn_number, options, deadline, server_now_ms: Date.now() };
}

export function resumeFateChoice(socket, gs) {
  if (gs.phase === "FATE_CHOICE" && gs.fateChoice?.deadline && Number(gs.fateChoice.roll.user_id) === Number(socket.user_id)) {
    socket.emit("game:fate_prompt", promptPayload(gs));
  } else if ((gs.phase === "ROLLING" || gs.phase === "MOVING") && Number(gs.fateMove?.user_id) === Number(socket.user_id)) {
    socket.emit("game:fate_move", gs.fateMove);
  }
}

export function registerFateChoice(socket, ctx) {
  const { io, gameStates } = ctx;

  function resolve(gs, choice, selected) {
    const { room_id, turn_number, user_id } = choice.roll;
    if (gameStates[room_id] !== gs || gs.phase !== "FATE_CHOICE" || gs.fateChoice !== choice || gs.turn_number !== turn_number) return;
    const player = ctx.getCurrentTurnPlayer(room_id);
    if (!player || Number(player.user_id) !== Number(user_id)) return;

    clearFateChoice(gs);
    gs.fateMove = { room_id, turn_number, user_id, steps: selected.steps, cell_index: selected.cell_index };
    gs.phase = "ROLLING";
    ctx.armRollWatchdog(room_id, turn_number, user_id, selected.cell_index);
    if (player.is_bot_controlled) {
      ctx.scheduleBotWalkAndMoveDone(room_id, player, selected.cell_index, selected.steps);
    } else {
      io.to(player.socket_id).emit("game:fate_move", gs.fateMove);
    }
  }

  function open(gs, choice) {
    const { room_id, turn_number } = choice.roll;
    if (gameStates[room_id] !== gs || gs.phase !== "FATE_CHOICE" || gs.fateChoice !== choice || gs.turn_number !== turn_number || choice.deadline) return;
    const player = ctx.getCurrentTurnPlayer(room_id);
    if (!player || Number(player.user_id) !== Number(choice.roll.user_id)) return;
    choice.deadline = Date.now() + choice.duration;
    clearTimeout(gs._fateTimer);
    gs._fateTimer = setTimeout(() => resolve(gs, choice, choice.options[0]), choice.duration);
    io.to(player.socket_id).emit("game:fate_prompt", promptPayload(gs));
  }

  function pendingForClient(roomId, turnNumber) {
    const gs = gameStates[roomId];
    if (gs?.phase !== "FATE_CHOICE" || !gs.fateChoice) return null;
    const choice = gs.fateChoice;
    if (Number(socket.user_id) !== Number(choice.roll.user_id) || Number(turnNumber) !== choice.roll.turn_number) return null;
    return gs;
  }

  socket.on("game:fate_ready", ({ room_id, turn_number } = {}) => {
    const gs = pendingForClient(room_id, turn_number);
    if (gs) open(gs, gs.fateChoice);
  });

  socket.on("game:fate_select", ({ room_id, turn_number, cell_index } = {}) => {
    const gs = pendingForClient(room_id, turn_number);
    if (!gs?.fateChoice.deadline || !Number.isInteger(cell_index)) return;
    const choice = gs.fateChoice;
    const selected = choice.options.find(option => option.cell_index === cell_index);
    if (Date.now() >= choice.deadline) resolve(gs, choice, choice.options[0]);
    else if (selected) resolve(gs, choice, selected);
  });

  return function beginFateChoice(gs, player, roll) {
    const { size } = boardLayout(gs?.map_config?.board_path);
    const from = Number(player.index) || 0;
    const options = [roll.dice, roll.dice - 1].map(steps => ({ steps, cell_index: (from + steps) % size }));
    const duration = Math.max(1, Math.min(10, player.skill.active_value || 5)) * 1000;
    const choice = { roll, options, duration, deadline: null };
    gs.phase = "FATE_CHOICE";
    gs.fateChoice = choice;
    if (player.is_bot_controlled || socket.is_bot) {
      const isHostile = option => {
        const owner = gs.cellStates[option.cell_index]?.owner_user_id;
        return owner != null && Number(owner) !== Number(player.user_id) && !isSameTeam(gs, player.user_id, owner);
      };
      resolve(gs, choice, isHostile(options[0]) && !isHostile(options[1]) ? options[1] : options[0]);
    } else {
      gs._fateTimer = setTimeout(() => open(gs, choice), DICE_HANDOFF_GRACE_MS);
    }
  };
}
