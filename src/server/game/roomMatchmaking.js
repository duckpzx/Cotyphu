import { BET_TIERS, ROLL_LIMITS, ROOM_SEATS } from "../../shared/roomRules.js";
import roomService from "../services/room.service.js";
import roomRepo from "../repositories/room.repo.js";
import userRepo from "../repositories/user.repo.js";
import liveOpsService from "../services/liveOps.service.js";

export function validSearch(filter) {
  return filter && typeof filter.match_mode === "string" && Object.hasOwn(ROOM_SEATS, filter.match_mode) && ROLL_LIMITS.includes(filter.roll_limit)
    && Array.isArray(filter.bets) && filter.bets.length > 0
    && filter.bets.length <= Object.keys(BET_TIERS).length
    && filter.bets.every(bet => Number.isInteger(bet) && Object.hasOwn(BET_TIERS, bet));
}

export function acceptsRoom(ticket, room) {
  return room.room_status === "waiting" && !Number(room.is_private)
    && Number(room.host_user_id) !== ticket.uid && ticket.match_mode === room.match_mode
    && ticket.roll_limit === Number(room.roll_limit || 0) && ticket.bets.includes(Number(room.bet_ecoin));
}

// One queue per game server. The lobby socket hands off to a new RoomScene socket.
export function createRoomMatchmaking({ io, gameStates }) {
  const queue = new Map();
  const reservations = new Map();
  let running = false, timer;
  const occupants = id => [...(io.sockets.adapter.rooms.get("room_" + id) || [])]
    .map(sid => io.sockets.sockets.get(sid)).filter(Boolean);
  const busy = uid => Object.values(gameStates).some(gs => gs.players?.some(p => Number(p.user_id) === uid))
    || [...io.sockets.sockets.values()].some(s => Number(s.user_id) === uid && s.current_room_id);
  const current = t => queue.get(t.uid) === t && t.socket.connected;
  function cancel(socket) {
    const uid = Number(socket.user_id);
    if (queue.get(uid)?.socket === socket) queue.delete(uid);
  }
  function fail(t, message) {
    if (!current(t)) return;
    queue.delete(t.uid);
    t.socket.emit("room:search_error", { message });
  }
  function freeSeats(room, uid) {
    const members = occupants(room.id);
    const held = reservations.get(Number(room.id));
    return Number(room.max_players) - members.length
      - [...(held || [])].filter(id => id !== uid && !members.some(s => Number(s.user_id) === id)).length;
  }
  function deliver(room, tickets, created) {
    const id = Number(room.id);
    const held = reservations.get(id) || new Set();
    reservations.set(id, held);
    for (const t of tickets) {
      held.add(t.uid);
      queue.delete(t.uid);
      t.socket.emit("room:found", { room });
    }
    // Expire seats even if a browser closes during scene loading.
    setTimeout(async () => {
      for (const t of tickets) held.delete(t.uid);
      if (!held.size) reservations.delete(id);
      if (!created || gameStates[id] || occupants(id).some(s => Number(s.user_id) === Number(room.host_user_id))) return;
      try {
        const latest = await roomRepo.getRoomById(id);
        if (latest?.room_status !== "waiting" || occupants(id).some(s => Number(s.user_id) === Number(room.host_user_id))) return;
        await roomRepo.deleteRoom(id);
        io.to("room_" + id).emit("room:closed", { message: "Chủ phòng không kết nối được." });
      } catch (error) { console.error("room:expire", error); }
    }, 20000).unref();
  }
  async function match() {
    if (running) return;
    clearTimeout(timer);
    const batch = [...queue.values()].filter(t => t.ready);
    if (!batch.length) return;
    running = true;
    try {
      const rooms = (await roomRepo.getVisibleRooms()).filter(room => room.room_status === "waiting"
        && !Number(room.is_private) && occupants(room.id).some(s => Number(s.user_id) === Number(room.host_user_id)))
        .sort((a, b) => freeSeats(a) - freeSeats(b));
      const groups = new Map();
      for (const t of batch) {
        if (!current(t)) continue;
        const gate = liveOpsService.checkNewMatchAllowed({ isAdmin: t.socket.user_role === "admin" });
        if (!gate.allowed || busy(t.uid)) {
          fail(t, gate.message || "Bạn đang ở trong phòng khác.");
          continue;
        }
        const room = rooms.find(r => acceptsRoom(t, r) && !gameStates[r.id] && freeSeats(r) > 0);
        if (room) {
          deliver(room, [t], false);
          continue;
        }
        for (const bet of t.bets) {
          const key = [t.match_mode, t.roll_limit, bet].join("/");
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(t);
        }
      }
      for (const group of groups.values()) {
        const size = ROOM_SEATS[group[0].match_mode];
        const pending = group.filter(current);
        while (pending.length >= size) {
          const party = pending.splice(0, size);
          if (!party.every(current)) continue;
          const host = party[0];
          const bet = host.bets.find(value => party.every(p => p.bets.includes(value)));
          const result = await roomService.createRoom({
            host_user_id: host.uid, room_type: BET_TIERS[bet], match_mode: host.match_mode,
            roll_limit: host.roll_limit, bet_ecoin: bet,
          });
          if (!result.success) throw new Error(result.message);
          if (!party.every(current)) {
            await roomRepo.deleteRoom(result.room.id);
            continue;
          }
          deliver(result.room, party, true);
        }
      }
    } catch (error) {
      console.error("room:search", error);
      for (const t of batch) fail(t, "Không thể ghép phòng. Hãy thử lại.");
    } finally {
      running = false;
      if (queue.size) timer = setTimeout(match, 1500).unref();
    }
  }
  function attach(socket) {
    socket.on("room:search_cancel", () => cancel(socket));
    socket.once("disconnect", () => cancel(socket));
    socket.on("room:search", async filter => {
      const uid = Number(socket.user_id);
      if (!uid || !validSearch(filter)) return socket.emit("room:search_error", { message: "Tùy chọn không hợp lệ." });
      if (queue.has(uid) || [...reservations.values()].some(ids => ids.has(uid))) {
        return socket.emit("room:search_error", { message: "Bạn đã tìm trận hoặc đang được giữ chỗ." });
      }
      const t = { uid, socket, match_mode: filter.match_mode, roll_limit: filter.roll_limit,
        bets: [...new Set(filter.bets)].sort((a, b) => a - b) };
      queue.set(uid, t);
      try {
        const user = await userRepo.findById(uid);
        if (!current(t)) return;
        if (!user || !t.bets.every(bet => Number(user.ecoin) >= bet)) return fail(t, "Không đủ Ecoin cho mức cược đã chọn.");
        t.ready = true;
        socket.emit("room:search_ready");
        void match();
      } catch { fail(t, "Không kiểm tra được số dư."); }
    });
  }
  return { attach, occupants, freeSeats, joined(roomId, uid) { reservations.get(roomId)?.delete(uid); } };
}
