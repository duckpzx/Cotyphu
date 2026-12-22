import { QUICK_DUEL } from "../../shared/quickDuelRules.js";
import userService from "../services/user.service.js";
import characterService from "../services/character.service.js";
import liveOpsService from "../services/liveOps.service.js";
import logger from "../utils/logger.js";
import { LOADING_BARRIER_TIMEOUT_MS } from "./constants.js";

export function isQuickDuelEnabled() {
  return false;
}

const QUEUE_WAIT_MS = 90000;
const REMATCH_WAIT_MS = 60000;

export function createQuickDuel(ctx) {
  const { io, gameStates } = ctx;
  const queue = new Map();
  const pending = new Map();
  const rematches = new Map();
  let lastRoomId = 0;

  const uid = socket => Number(socket.user_id);
  const inMatch = id => Object.values(gameStates).some(game =>
    game.players?.some(player => Number(player.user_id) === id));
  const sendStatus = (socket, status, message) => socket.emit("quick:status", { status, message });
  const dequeue = id => {
    const entry = queue.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    queue.delete(id);
  };

  async function buildSeat(socket, index) {
    const userId = uid(socket);
    const [user, characters] = await Promise.all([
      userService.getUserById(userId),
      characterService.getCharactersByUser(userId),
    ]);
    if (!user) throw new Error("Invalid quick match participant");
    const character = characters.find(item => Number(item.id) === Number(user.active_character_id)) || characters[0];
    return {
      id: socket.id, user_id: userId, slot_index: index,
      player_name: user.name || user.username || "Người chơi",
      character_name: character?.name || "Dark_Oracle",
      skin_id: Number(character?.active_skin_number || 1),
    };
  }

  async function start(sockets, queuedAt = Date.now()) {
    const attempt = { cancelled: false, sockets };
    sockets.forEach(socket => {
      pending.set(uid(socket), attempt);
      sendStatus(socket, "matching", "Đã tìm thấy đối thủ. Đang chuẩn bị ván…");
    });
    let roomId;
    try {
      const seats = await Promise.all(sockets.map(buildSeat));
      if (attempt.cancelled || sockets.some(socket => !socket.connected || inMatch(uid(socket)))) {
        throw new Error("Matchmaking request is no longer active");
      }
      lastRoomId = Math.max(lastRoomId + 1, Date.now() * 1000);
      roomId = lastRoomId;
      const state = await ctx.initGameState(roomId, seats, QUICK_DUEL.virtualBet, "solo_2", { quickDuel: true });
      if (attempt.cancelled || sockets.some(socket => !socket.connected)) {
        throw new Error("Participant left during match creation");
      }
      const payload = {
        roomData: { id: roomId, match_mode: "solo_2", quick_duel: QUICK_DUEL },
        players: state.players,
      };
      logger.info("MATCH", "Quick duel paired", {
        room: roomId, wait_ms: Date.now() - queuedAt,
      });
      state._loadingBarrierTimer = setTimeout(() => {
        if (!state.players.some(player => state.loading.players[player.user_id]?.ready)) {
          ctx.clearRoomBotTimers(state);
          delete gameStates[roomId];
          liveOpsService.onMatchEnded(roomId);
          return;
        }
        for (const player of state.players) {
          if (!state.loading.players[player.user_id]?.ready) {
            player.is_connected = false;
            player.is_bot_controlled = true;
          }
        }
        ctx.finalizeMatchLoading(roomId, { reason: "quick_loading_timeout" });
      }, LOADING_BARRIER_TIMEOUT_MS);
      sockets.forEach(socket => socket.emit("quick:matched", payload));
    } catch (error) {
      if (roomId && gameStates[roomId]) {
        ctx.clearRoomBotTimers(gameStates[roomId]);
        delete gameStates[roomId];
        liveOpsService.onMatchEnded(roomId);
      }
      sockets.forEach(socket => sendStatus(socket, "stopped", "Chưa thể mở ván. Bạn có thể tìm trận mới."));
    } finally {
      sockets.forEach(socket => pending.delete(uid(socket)));
    }
  }

  function closeRematch(roomId, message) {
    const offer = rematches.get(roomId);
    if (!offer) return;
    clearTimeout(offer.timer);
    rematches.delete(roomId);
    if (message) io.to(`game_${roomId}`).emit("quick:status", { status: "stopped", message });
  }

  function offerRematch(roomId, participantIds) {
    if (!isQuickDuelEnabled() || participantIds.length !== 2) return false;
    const timer = setTimeout(() => closeRematch(roomId, "Lời mời đấu lại đã hết hạn."), REMATCH_WAIT_MS);
    timer.unref?.();
    rematches.set(roomId, { participantIds, votes: new Map(), timer });
    return true;
  }

  function bind(socket) {
    const userId = uid(socket);
    socket.on("quick:join", () => {
      if (!isQuickDuelEnabled()) return sendStatus(socket, "stopped", "Đấu Nhanh đã đóng. Hãy chọn Chơi nhanh trong Đấu trường.");
      const gate = liveOpsService.checkNewMatchAllowed({
        isAdmin: String(socket.user_role || "").toLowerCase() === "admin",
      });
      if (!gate.allowed) return sendStatus(socket, "stopped", gate.message);
      if (!userId || socket.current_room_id || inMatch(userId)) {
        return sendStatus(socket, "stopped", "Hãy rời phòng hoặc hoàn thành ván hiện tại trước.");
      }
      if (pending.has(userId)) return sendStatus(socket, "matching", "Đang chuẩn bị ván…");
      if (queue.has(userId)) return sendStatus(socket, "waiting", "Tài khoản đang tìm trận.");

      const opponent = [...queue.values()].find(entry => entry.socket.connected && !inMatch(uid(entry.socket)));
      if (opponent) {
        dequeue(uid(opponent.socket));
        void start([opponent.socket, socket], opponent.queuedAt);
        return;
      }
      const timer = setTimeout(() => {
        dequeue(userId);
        sendStatus(socket, "stopped", "Chưa có đối thủ. Bạn có thể tìm lại.");
      }, QUEUE_WAIT_MS);
      timer.unref?.();
      queue.set(userId, { socket, timer, queuedAt: Date.now() });
      sendStatus(socket, "waiting", "Đang tìm đối thủ thật…");
    });

    const cancel = () => {
      if (queue.get(userId)?.socket === socket) dequeue(userId);
      const attempt = pending.get(userId);
      if (attempt?.sockets.includes(socket)) attempt.cancelled = true;
    };
    socket.on("quick:cancel", cancel);

    socket.on("quick:rematch", ({ room_id } = {}) => {
      const gate = liveOpsService.checkNewMatchAllowed({
        isAdmin: String(socket.user_role || "").toLowerCase() === "admin",
      });
      if (!gate.allowed) return sendStatus(socket, "stopped", gate.message);
      const roomId = Number(room_id);
      const offer = rematches.get(roomId);
      if (!offer?.participantIds.includes(userId) || !socket.rooms.has(`game_${roomId}`) || pending.has(userId) || inMatch(userId)) {
        return sendStatus(socket, "stopped", "Ván này không còn mở lời mời đấu lại.");
      }
      offer.votes.set(userId, socket);
      sendStatus(socket, "waiting", "Đang chờ đối thủ đồng ý…");
      if (offer.votes.size === 2) {
        const sockets = [...offer.votes.values()];
        closeRematch(roomId);
        sockets.forEach(player => dequeue(uid(player)));
        void start(sockets);
      } else {
        socket.to(`game_${roomId}`).emit("quick:status", { status: "invited", message: "Đối thủ muốn đấu lại." });
      }
    });

    socket.on("quick:decline", ({ room_id } = {}) => {
      const roomId = Number(room_id);
      if (rematches.get(roomId)?.participantIds.includes(userId) && socket.rooms.has(`game_${roomId}`)) {
        closeRematch(roomId, "Đối thủ đã rời màn kết quả.");
      }
    });
    socket.on("disconnecting", () => {
      cancel();
      for (const room of socket.rooms) {
        if (!room.startsWith("game_")) continue;
        const roomId = Number(room.slice(5));
        if (rematches.get(roomId)?.participantIds.includes(userId)) closeRematch(roomId, "Đối thủ đã mất kết nối.");
      }
    });
  }

  return { bind, offerRematch };
}
