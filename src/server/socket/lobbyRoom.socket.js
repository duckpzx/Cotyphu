// =============================================================================
// src/server/socket/lobbyRoom.socket.js — Lobby, Room, Lab, Surrender & Disconnect Sockets
// =============================================================================
import db from "../config/db.js";
import logger from "../utils/logger.js";
import roomRepo from "../repositories/room.repo.js";
import tarotRepo from "../repositories/tarot.repo.js";
import userService from "../services/user.service.js";
import characterService from "../services/character.service.js";
import securityService from "../services/security.service.js";
import systemConsoleService from "../services/systemConsole.service.js";
import { registerChatHandlers } from "../handlers/chatHandler.js";
import { registerFriendHandlers } from "../handlers/friendHandler.js";
import { registerVoiceHandlers } from "../handlers/voiceHandler.js";
import { getVipTierByTopup } from "../../shared/vipTiers.js";
import { TURN_AFK_TIMEOUT_MS } from "../game/constants.js";
import { parseJsonCol } from "../game/tarotHelpers.js";

export function createLobbyRoomSockets(ctx) {
  const { io, players, gameStates, onlineUserSockets } = ctx;
  const initGameState = (...a) => ctx.initGameState(...a);
  const normalizeTarotIds = (...a) => ctx.normalizeTarotIds(...a);
  const getCurrentTurnPlayer = (...a) => ctx.getCurrentTurnPlayer(...a);
  const scheduleBotTurn = (...a) => ctx.scheduleBotTurn(...a);
  const startTurnAfkTimer = (...a) => ctx.startTurnAfkTimer(...a);
  const emitTarotState = (...a) => ctx.emitTarotState(...a);
  const emitCharSkillState = (...a) => ctx.emitCharSkillState(...a);
  const handleGameOver = (...a) => ctx.handleGameOver(...a);
  const endTurn = (...a) => ctx.endTurn(...a);
  const handlePlayerDisconnectInActiveGame = (...a) => ctx.handlePlayerDisconnectInActiveGame(...a);
  const handlePlayerReconnectInActiveGame = (...a) => ctx.handlePlayerReconnectInActiveGame(...a);
  const registerGameplayOnSocket = (...a) => ctx.registerGameplayOnSocket(...a);

function findFreeSlot(existingSockets) {
  const used = existingSockets.map(s => s.slot_index).filter(v => typeof v === "number");
  let slot = 0;
  while (used.includes(slot)) slot++;
  return slot;
}

function buildPlayerList(sockets, host_user_id) {
  return sockets.map(s => ({
    socket_id: s.id, user_id: s.user_id,
    name: s.player_name || "Player", character_name: s.character_name || "Unknown",
    skin_id: s.skin_id || 1, is_host: s.user_id === host_user_id,
    is_ready: s.is_ready || false,
    slot_index: typeof s.slot_index === "number" ? s.slot_index : 0,
    active_bg_id: s.active_bg_id || null,
    active_bg_path: s.active_bg_path || null,
    elo: Number(s.player_elo || 1000),
    exp: Number(s.player_exp || 0),
    vip_tier: s.player_vip_tier || null,
  }));
}

function getMinPlayers(match_mode) {
  return match_mode === "team_2v2" ? 4 : 2;
}

async function checkAllReady(room_id) {
  try {
    const room = await roomRepo.getRoomById(room_id);
    if (!room) return;
    const sockets  = await io.in(`room_${room_id}`).fetchSockets();
    const minP     = getMinPlayers(room.match_mode);
    const nonHost  = sockets.filter(s => s.user_id !== room.host_user_id);
    const hostSock = sockets.find(s => s.user_id === room.host_user_id);
    if (!hostSock) return;
    const totalPlayers  = sockets.length;
    const hasMinPlayers = totalPlayers >= minP;
    const allReady      = nonHost.length > 0 && nonHost.every(s => s.is_ready === true);
    io.to(hostSock.id).emit("room:all_ready_status", {
      all_ready: hasMinPlayers && allReady,
      ready_count: nonHost.filter(s => s.is_ready).length,
      total: nonHost.length, total_players: totalPlayers,
      min_players: minP, has_min: hasMinPlayers,
    });
  } catch (err) { console.error("checkAllReady error:", err); }
}

async function handleLeaveRoom(socket) {
  const room_id = socket.current_room_id;
  if (!room_id) return;
  socket.leave(`room_${room_id}`);
  socket.current_room_id = null;
  try {
    const room = await roomRepo.getRoomById(room_id);
    if (!room) return;
    if (room.room_status === "playing") return;
    if (room.host_user_id === socket.user_id) {
      await roomRepo.deleteRoom(room_id);
      io.to(`room_${room_id}`).emit("room:closed", { message: "Chủ phòng đã rời, phòng bị đóng" });
      const rem = await io.in(`room_${room_id}`).fetchSockets();
      rem.forEach(s => { s.leave(`room_${room_id}`); s.current_room_id = null; });
    } else {
      const rem = await io.in(`room_${room_id}`).fetchSockets();
      await roomRepo.updateCurrentPlayers(room_id, Math.max(rem.length, 0));
      io.to(`room_${room_id}`).emit("room:player_left", {
        socket_id: socket.id, user_id: socket.user_id, slot_index: socket.slot_index,
      });
      await checkAllReady(room_id);
    }
  } catch (err) { console.error("handleLeaveRoom error:", err); }
}

function emitGameStateSync(room_id) {
  const gs = gameStates[room_id];
  if (!gs) return;

  const payload = {
    room_id,
    server_now_ms: Date.now(),
    phase: gs.phase,
    current_turn_user_id: gs.players?.[gs.current_turn_index]?.user_id ?? null,
    players: (gs.players || []).map(p => ({
      user_id: p.user_id,
      socket_id: p.socket_id,
      name: p.name,
      index: p.index || 0,
      cash: p.cash || 0,
      planet_color: p.planet_color,
      team_id: p.team_id ?? null,
      slot_index: p.slot_index ?? null,
      active_tarot_ids: p.active_tarot_ids || [],
      used_tarot_this_turn: !!p.used_tarot_this_turn,
      has_extra_roll: !!p.has_extra_roll,
      skip_next_turn: Number(p.skip_next_turn || 0),
      tax_multiplier_active: !!p.tax_multiplier_active,
      tax_multiplier_value: Number(p.tax_multiplier_value || 0),
      tax_multiplier_charges: Number(p.tax_multiplier_charges || 0),
      recover_house_money_charges: Number(p.recover_house_money_charges || 0),
      is_connected: p.is_connected !== false,
      is_bot_controlled: !!p.is_bot_controlled
    })),
    cellStates: gs.cellStates || {}
  };

  console.log('[emitGameStateSync] cellStates gửi đi:', JSON.stringify(payload.cellStates));
  io.to(`game_${room_id}`).emit("game:state_sync", payload);
}

// ===== LAB ROOM STATE =====
const MAX_LAB_SLOTS  = 6;          // Số tảng đá = 6 spots
const labRooms       = new Map();  // Map<labId, { members: Map<user_id, memberData> }>
let   labRoomCounter = 0;

function labMemberList(lab) {
  return [...lab.members.values()];
}

function handleLabLeave(socket) {
  const labId = socket.lab_room_id;
  if (!labId) return;
  socket.lab_room_id = null;
  socket.leave(`lab_${labId}`);

  const lab = labRooms.get(labId);
  if (!lab) return;

  const removed = lab.members.get(socket.user_id);
  lab.members.delete(socket.user_id);

  // Báo cho người khác
  if (removed) {
    io.to(`lab_${labId}`).emit("lab:member_left", {
      user_id:    socket.user_id,
      spot_index: removed.spot_index,
    });
  }

  // Dọn lab rỗng
  if (lab.members.size === 0) {
    labRooms.delete(labId);
    logger.info("LAB", `Room ${labId} closed (empty)`);
  }
}

  function attachConnectionHandlers() {
// ===== SOCKET EVENTS =====
io.on("connection", (socket) => {
  logger.ok("SOCKET", `Client connected`, { sid: socket.id, uid: socket.user_id });

  // ── Track online user ────────────────────────────────────────────────
  const userId = Number(socket.user_id);
  if (!onlineUserSockets.has(userId)) {
    onlineUserSockets.set(userId, new Set());
  }
  onlineUserSockets.get(userId).add(socket.id);

  // Ghi nhận phiên socket & chống flood event gameplay
  securityService.recordSession({
    user_id: userId,
    ip_address: socket.client_ip || "unknown",
    user_agent: socket.user_agent || null,
  });
  let lastFloodLog = 0;
  socket.use(([eventName, payload], next) => {
    systemConsoleService.logSocketEvent(socket, eventName, payload);
    if (typeof eventName === "string" && eventName.startsWith("game:")) {
      if (securityService.checkSocketFlood(socket)) {
        const now = Date.now();
        if (now - lastFloodLog > 5000) {
          lastFloodLog = now;
          securityService.recordEvent({
            user_id: userId,
            ip_address: socket.client_ip || "unknown",
            user_agent: socket.user_agent || null,
            event_type: "SOCKET_FLOOD",
            endpoint: eventName,
            payload: { sample: payload },
          });
        }
        return; // Drop flooded packet
      }
    }
    next();
  });

  // ── CHAT ─────────────────────────────────────────────────────────────
  registerChatHandlers(socket, io);

  // ── VOICE CHAT (WebRTC Signaling) ────────────────────────────────────
  registerVoiceHandlers(socket, io);

  // ── FRIEND ───────────────────────────────────────────────────────────
  registerFriendHandlers(socket, io, { onlineUserSockets, gameStates });

  // ── PLAYER PROFILE (dùng trong RoomScene) ────────────────────────────
  socket.on("room:player:profile", async ({ user_id: target_id }) => {
    if (!target_id) return;
    try {
      const user  = await userService.getUserById(Number(target_id));
      if (!user) return socket.emit("room:player:profile:result", { error: "Không tìm thấy người chơi" });

      const chars = await characterService.getCharactersByUser(Number(target_id));
      const ac    = chars.find(c => c.id === user.active_character_id) || chars[0];

      // Lấy active tarot IDs trực tiếp từ DB rồi query tarots
      const activeTarotIds = normalizeTarotIds(user?.active_tarot_ids);
      const tarotCards     = activeTarotIds.length > 0
        ? await tarotRepo.getTarotsByIds(activeTarotIds)
        : [];

      // Kiểm tra trạng thái kết bạn giữa mình và target
      const me = socket.user_id;
      let friend_status = "none"; // none | pending_sent | pending_received | accepted
      if (me && Number(target_id) !== me) {
        const [fsRows] = await db.query(
          `SELECT user_id, status FROM friendships
           WHERE ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?))
           LIMIT 1`,
          [me, Number(target_id), Number(target_id), me]
        );
        if (fsRows.length > 0) {
          const row = fsRows[0];
          if (row.status === "accepted") {
            friend_status = "accepted";
          } else if (row.status === "pending") {
            friend_status = row.user_id === me ? "pending_sent" : "pending_received";
          }
        }
      }

      // Lấy bg path nếu có active_bg_id
      let active_bg_path = null;
      if (user.active_bg_id) {
        const [bgRows] = await db.query(
          "SELECT image_path FROM backgrounds WHERE id = ? LIMIT 1",
          [user.active_bg_id]
        );
        if (bgRows[0]) {
          const raw = bgRows[0].image_path;
          active_bg_path = raw?.startsWith("assets/") ? raw : `assets/ui/backgrounds/${raw}`;
        }
      }

      const profLv = parseJsonCol(user?.tarot_levels);
      socket.emit("room:player:profile:result", {
        user_id:          Number(target_id),
        name:             user.name || user.username || "Player",
        username:         user.username || "",
        elo:              Number(user.elo || 1000),
        created_at:       user.createAt || user.created_at || user.createdAt || null,
        active_avatar_id: Number(user.active_avatar_id || 1),
        character_name:   ac?.name || ac?.character_name || "Unknown",
        skin_id:          ac?.active_skin_number || 1,
        active_bg_id:     user.active_bg_id || null,
        active_bg_path,
        tarot_cards:    tarotCards.map(t => ({ tarot_id: t.id, name: t.name, icon: t.icon, level: Number(profLv[t.id]) >= 2 ? 2 : 1 })),
        total_games:    user.total_games || 0,
        total_wins:     user.total_wins  || 0,
        friend_status,
      });
    } catch (err) {
      console.error("room:player:profile error:", err);
    }
  });

  // ── BOARD GAME join ───────────────────────────────────────────────
  socket.on("join", async (data) => {
    try {
      const user_id = socket.user_id;
      const room_id = data.room_id;
      let assignedColor = null;

      // Nếu người chơi đã có trong gameState thì cập nhật lại socket mới
      if (room_id && gameStates[room_id]) {
        const p = gameStates[room_id].players.find((p) => p.user_id === user_id);
        if (p) {
          handlePlayerReconnectInActiveGame(Number(room_id), p, socket.id);
          assignedColor = p.planet_color;
          console.log(`🔄 Updated socket_id & color for User ${user_id}`);
          // Rejoin game room để nhận chat và events
          socket.join(`game_${room_id}`);
          socket.game_room_id = room_id;
          socket.current_game_id = room_id;
        }
      }

      const user = await userService.getUserById(user_id);
      if (!user) return;

      const chars = await characterService.getCharactersByUser(user_id);
      const activeChar = chars.find((c) => c.id === user.active_character_id);

      let activeTarotIds = user?.active_tarot_ids ?? [];
      if (typeof activeTarotIds === "string") {
        try {
          activeTarotIds = JSON.parse(activeTarotIds);
        } catch {
          activeTarotIds = [];
        }
      }
      if (!Array.isArray(activeTarotIds)) activeTarotIds = [];

      const pd = {
        id: socket.id,
        user_id,
        name: data?.name || user.name || "Player",
        characterName: (data?.characterName || activeChar?.name || "Dark_Oracle").replace(/ /g, "_"),
        skin: Number(data?.skin) || activeChar?.active_skin_number || 1,
        // Lấy index đúng từ gameState nếu đang trong ván (không hardcode 0)
        index: (() => {
          if (room_id && gameStates[room_id]) {
            const gp = gameStates[room_id].players.find(p => p.user_id === user_id);
            if (gp) return gp.index || 0;
          }
          return 0;
        })(),
        planet_color: assignedColor,
        active_tarot_ids: activeTarotIds
      };

      players[socket.id] = pd;

      if (room_id) {
        socket.join(`room:${room_id}`);
      }

      socket.emit("currentPlayers", players);
      socket.broadcast.emit("newPlayer", pd);

    } catch (err) {
      console.error("JOIN ERROR:", err);
    }
  });

  socket.on("move", (data) => {
    if (!players[socket.id]) return;
    players[socket.id].index = data.index;
    io.emit("playerMoved", { id: socket.id, index: data.index, ...players[socket.id] });
  });

  socket.on("rollDice", (data) => {
    io.emit("playerRolled", { id: socket.id, diceValue: data.diceValue, ...players[socket.id] });
  });

  // ── ROOM JOIN ────────────────────────────────────────────────────
  socket.on("room:join", async (data) => {
    try {
      const room_id = Number(data?.room_id ?? data?.id);
      const user_id = socket.user_id;
      if (!room_id || isNaN(room_id)) {
        socket.emit("room:error", { message: `room_id không hợp lệ: ${JSON.stringify(data)}` }); return;
      }
      const room = await roomRepo.getRoomById(room_id);
      if (!room) { socket.emit("room:error", { message: "Phòng không tồn tại" }); return; }
      if (room.room_status !== "waiting") { socket.emit("room:error", { message: "Phòng đã bắt đầu" }); return; }

      // ── Kiểm tra mật khẩu phòng nội bộ ──────────────────────────
      if (Number(room.is_private) === 1 && room.host_user_id !== user_id) {
        const enteredPw = String(data?.password ?? "").trim();
        const correctPw = String(room.room_password ?? "").trim();
        console.log(`🔒 Room ${room_id} password check: entered="${enteredPw}" correct="${correctPw}" match=${enteredPw === correctPw}`);
        if (!enteredPw || enteredPw !== correctPw) {
          socket.emit("room:error", { message: "Sai mật khẩu phòng" }); return;
        }
      }

      const before = await io.in(`room_${room_id}`).fetchSockets();
      if (before.some(s => s.id === socket.id)) {
        socket.emit("room:players", { players: buildPlayerList(before, room.host_user_id), room }); return;
      }
      if (before.length >= room.max_players) {
        socket.emit("room:error", { message: "Phòng đã đầy người chơi" }); return;
      }

      const user = await userService.getUserById(user_id);
      if (!user) return;
      let characterName = "Dark_Oracle", skinId = 1, activeBgId = null, activeBgPath = null;
      try {
        const chars = await characterService.getCharactersByUser(user_id);
        const ac    = chars.find(c => c.id === user.active_character_id) || chars[0];
        if (ac) { characterName = ac.name || ac.character_name || "Dark_Oracle"; skinId = ac.active_skin_number || 1; }
      } catch(e) { console.error("Error matching chars", e); }

      // Lấy active background
      try {
        if (user.active_bg_id) {
          const [bgRows] = await db.query(
            "SELECT id, image_path FROM backgrounds WHERE id = ?",
            [user.active_bg_id]
          );
          if (bgRows[0]) { activeBgId = bgRows[0].id; activeBgPath = bgRows[0].image_path; }
        }
      } catch(e) { console.error("Error fetching bg", e); }

      const isHost = room.host_user_id === user_id;
      const mySlot = findFreeSlot(before);
      const myElo  = Number(user.elo || 1000);
      const myExp  = Number(user.exp || 0);
      const myVipTier = user.vip_tier || getVipTierByTopup(user.total_topup_vnd) || null;
      socket.player_name = user.name || user.username || "Player";
      socket.player_elo  = myElo;
      socket.player_exp  = myExp;
      socket.player_vip_tier = myVipTier;
      socket.character_name = characterName; socket.skin_id = skinId;
      socket.active_bg_id = activeBgId; socket.active_bg_path = activeBgPath;
      socket.is_ready = false; socket.slot_index = mySlot; socket.current_room_id = room_id;
      socket.join(`room_${room_id}`);
      await roomRepo.updateCurrentPlayers(room_id, before.length + 1);

      const allPlayers = [
        ...buildPlayerList(before, room.host_user_id),
        { socket_id: socket.id, user_id, name: socket.player_name, character_name: characterName,
          skin_id: skinId, is_host: isHost, is_ready: false, slot_index: mySlot,
          active_bg_id: activeBgId, active_bg_path: activeBgPath, elo: myElo, exp: myExp, vip_tier: myVipTier }
      ];
      socket.emit("room:players", { players: allPlayers, room });
      socket.to(`room_${room_id}`).emit("room:player_joined", {
        socket_id: socket.id, user_id, name: socket.player_name,
        character_name: characterName, skin_id: skinId, is_host: isHost, is_ready: false, slot_index: mySlot,
        active_bg_id: activeBgId, active_bg_path: activeBgPath, elo: myElo, exp: myExp, vip_tier: myVipTier,
      });
    } catch (err) { console.error("room:join error:", err); }
  });

  socket.on("room:ready", async (data) => {
    const room_id = socket.current_room_id; if (!room_id) return;
    socket.is_ready = data.is_ready;
    io.to(`room_${room_id}`).emit("room:player_ready", { socket_id: socket.id, user_id: socket.user_id, is_ready: data.is_ready });
    await checkAllReady(room_id);
  });

  socket.on("room:kick", async ({ target_user_id } = {}) => {
    const room_id = socket.current_room_id;
    if (!room_id || !target_user_id) return;
    try {
      const room = await roomRepo.getRoomById(room_id);
      if (!room || Number(room.host_user_id) !== Number(socket.user_id)) return;
      if (Number(target_user_id) === Number(socket.user_id)) return;
      const sockets = await io.in(`room_${room_id}`).fetchSockets();
      const targetSock = sockets.find(s => Number(s.user_id) === Number(target_user_id));
      if (!targetSock) return;
      targetSock.leave(`room_${room_id}`);
      targetSock.current_room_id = null;
      targetSock.is_ready = false;
      targetSock.emit("room:kicked", { room_id, message: "Bạn đã bị chủ phòng mời ra khỏi phòng." });
      const remain = sockets.filter(s => s.id !== targetSock.id);
      await roomRepo.updateCurrentPlayers(room_id, remain.length);
      io.to(`room_${room_id}`).emit("room:player_left", { socket_id: targetSock.id, user_id: targetSock.user_id });
      await checkAllReady(room_id);
    } catch (err) {
      console.error("room:kick error:", err);
    }
  });

  socket.on("room:swap_slot", async (data) => {
    const room_id = socket.current_room_id; if (!room_id) return;
    const { target_slot } = data;
    const sockets = await io.in(`room_${room_id}`).fetchSockets();
    const tgtSock = sockets.find(s => s.slot_index === target_slot);
    const myOld   = socket.slot_index;
    if (tgtSock && tgtSock.id !== socket.id) {
      io.to(tgtSock.id).emit("room:swap_request", { from_socket_id: socket.id, from_name: socket.player_name, from_slot: myOld, target_slot });
      socket.emit("room:swap_pending", { target_socket_id: tgtSock.id, target_name: tgtSock.player_name });
    } else if (!tgtSock) {
      socket.slot_index = target_slot;
      io.to(`room_${room_id}`).emit("room:slots_swapped", { socket_id_a: socket.id, slot_a: target_slot, socket_id_b: null, slot_b: myOld });
    }
  });

  socket.on("room:swap_response", async (data) => {
    const room_id = socket.current_room_id; if (!room_id) return;
    const { from_socket_id, accepted } = data;
    const sockets  = await io.in(`room_${room_id}`).fetchSockets();
    const fromSock = sockets.find(s => s.id === from_socket_id); if (!fromSock) return;
    if (accepted) {
      const slotA = fromSock.slot_index, slotB = socket.slot_index;
      fromSock.slot_index = slotB; socket.slot_index = slotA;
      io.to(`room_${room_id}`).emit("room:slots_swapped", { socket_id_a: fromSock.id, slot_a: slotB, socket_id_b: socket.id, slot_b: slotA });
    } else {
      io.to(fromSock.id).emit("room:swap_declined", { by_name: socket.player_name });
    }
  });

  socket.on("room:update_character", async (data) => {
    const room_id = socket.current_room_id; if (!room_id) return;
    const room = await roomRepo.getRoomById(room_id); if (!room) return;
    socket.character_name = data.character_name;
    socket.skin_id = data.skin_id;

    // Build the full player list and emit it to everyone
    const sockets = await io.in(`room_${room_id}`).fetchSockets();
    const allPlayers = buildPlayerList(sockets, room.host_user_id);
    io.to(`room_${room_id}`).emit("room:players", { players: allPlayers, room });
  });

  // ── START GAME ───────────────────────────────────────────────────
  // ── MỜI BẠN VÀO PHÒNG ─────────────────────────────────────────────
  socket.on("room:invite", async ({ to_id, room_id }) => {
    try {
      const rid = Number(room_id) || Number(socket.current_room_id);
      const targetUid = Number(to_id);
      if (!rid || !targetUid) return socket.emit("room:invite_error", { message: "Thiếu thông tin phòng" });
      if (gameStates[rid]) return socket.emit("room:invite_error", { message: "Phòng đã bắt đầu trận" });

      const room = await roomRepo.getRoomById(rid);
      if (!room) return socket.emit("room:invite_error", { message: "Phòng không tồn tại" });

      let targetSock = null;
      for (const [, s] of io.sockets.sockets) {
        if (Number(s.user_id) === targetUid) { targetSock = s; break; }
      }
      if (!targetSock) return socket.emit("room:invite_error", { message: "Người chơi không trực tuyến" });
      if (targetSock.current_game_id) return socket.emit("room:invite_error", { message: "Người chơi đang trong trận đấu" });

      targetSock.emit("room:invited", {
        room_id: rid,
        roomData: { ...room, enteredPassword: room.password || null },
        from_id: socket.user_id,
        from_name: socket.player_name || "Bạn bè",
      });
      socket.emit("room:invite_sent", { message: "Đã gửi lời mời vào phòng!" });
    } catch (e) {
      console.error("room:invite error:", e);
      socket.emit("room:invite_error", { message: "Lỗi gửi lời mời" });
    }
  });

  // ── XIN VÀO PHÒNG BẠN BÈ ĐANG Ở ───────────────────────────────────
  socket.on("room:request_join", async ({ friend_id }) => {
    try {
      const fid = Number(friend_id);
      if (!fid || !socket.user_id) return;

      let friendSock = null;
      for (const [, s] of io.sockets.sockets) {
        if (Number(s.user_id) === fid) { friendSock = s; break; }
      }
      const rid = Number(friendSock?.current_room_id);
      if (!rid) return socket.emit("room:join_rejected", { message: "Bạn bè đã rời khỏi phòng" });
      if (gameStates[rid]) return socket.emit("room:join_rejected", { message: "Phòng đã bắt đầu trận" });

      const room = await roomRepo.getRoomById(rid);
      if (!room) return socket.emit("room:join_rejected", { message: "Phòng không tồn tại" });

      const roomSockets = await io.in(`room_${rid}`).fetchSockets();
      if (roomSockets.length >= (room.max_players || 4)) {
        return socket.emit("room:join_rejected", { message: "Phòng đã đầy" });
      }

      // Gửi yêu cầu cho chủ phòng (hoặc friendSock nếu chủ phòng trùng)
      const hostSock = roomSockets.find(s => Number(s.user_id) === Number(room.host_user_id)) || friendSock;
      const [uRows] = await db.query("SELECT name, username FROM users WHERE id = ?", [socket.user_id]);
      const reqName = uRows[0]?.name || uRows[0]?.username || "Người chơi";

      io.to(hostSock.id).emit("room:join_requested", {
        room_id: rid,
        requester_id: socket.user_id,
        requester_name: reqName,
      });
    } catch (e) {
      console.error("room:request_join error:", e);
      socket.emit("room:join_rejected", { message: "Không thể gửi yêu cầu" });
    }
  });

  socket.on("room:respond_join_request", async ({ room_id, requester_id, accept }) => {
    try {
      const rid = Number(room_id) || Number(socket.current_room_id);
      const reqUid = Number(requester_id);
      let reqSock = null;
      for (const [, s] of io.sockets.sockets) {
        if (Number(s.user_id) === reqUid) { reqSock = s; break; }
      }
      if (!reqSock) return;

      if (!accept) {
        reqSock.emit("room:join_rejected", { message: "Yêu cầu xin vào phòng bị từ chối." });
        return;
      }
      const room = await roomRepo.getRoomById(rid);
      if (!room || gameStates[rid]) {
        reqSock.emit("room:join_rejected", { message: "Phòng không còn khả dụng." });
        return;
      }
      reqSock.emit("room:join_approved", {
        room_id: rid,
        roomData: { ...room, enteredPassword: room.password || null },
      });
    } catch (e) {
      console.error("room:respond_join_request error:", e);
    }
  });

  socket.on("room:start", async () => {
    const room_id = socket.current_room_id; if (!room_id) return;
    try {
      const room = await roomRepo.getRoomById(room_id);
      if (!room) return;
      if (room.host_user_id !== socket.user_id) { socket.emit("room:error", { message: "Chỉ chủ phòng mới có thể bắt đầu" }); return; }
      const sockets = await io.in(`room_${room_id}`).fetchSockets();
      const nonHost = sockets.filter(s => s.user_id !== room.host_user_id);
      const minP    = getMinPlayers(room.match_mode);
      if (sockets.length < minP) {
        socket.emit("room:error", { message: room.match_mode === "team_2v2" ? `Team 2v2 cần đủ 4 người!` : `Cần ít nhất 2 người để bắt đầu!` }); return;
      }
      if (nonHost.length > 0 && !nonHost.every(s => s.is_ready)) { socket.emit("room:error", { message: "Vẫn còn người chưa sẵn sàng!" }); return; }

      await roomRepo.updateRoomStatus(room_id, "playing");
      const bet_ecoin  = Number(room.bet_ecoin) || 5000;
      const match_mode = room.match_mode || "solo_4";
      const gs         = await initGameState(room_id, sockets, bet_ecoin, match_mode);
      const first     = getCurrentTurnPlayer(room_id);
      console.log(`🎮 Game init room ${room_id}, bet=${bet_ecoin}, buildCost=${gs.build_cost}`);

      io.to(`room_${room_id}`).emit("room:starting", { countdown: 3, room_id });
      sockets.forEach(s => { s.join(`game_${room_id}`); s.game_room_id = room_id; s.current_game_id = room_id; });

      setTimeout(() => {
        io.to(`game_${room_id}`).emit("game:init", {
          players: gs.players, current_turn: first.socket_id,
          current_turn_user_id: first.user_id, turn_number: 1,
          room_id, build_cost: gs.build_cost, bet_ecoin,
          match_mode: gs.match_mode,
          turn_timeout_ms: TURN_AFK_TIMEOUT_MS,
        });
        // Khởi động bộ đếm AFK 15s cho lượt đầu tiên (cộng thêm ~3.5s thời gian intro ván đấu)
        startTurnAfkTimer(room_id, TURN_AFK_TIMEOUT_MS + 3500);
      }, 3700);
    } catch (err) { console.error("room:start error:", err); }
  });

  // ── REQUEST STATE ────────────────────────────────────────────────
  socket.on("game:request_state", async (data) => {
    const room_id = Number(data?.room_id);
    if (!room_id) return;

    const gs = gameStates[room_id];
    if (!gs) {
      socket.emit("game:error", { message: "Game state chưa sẵn sàng, thử lại sau" });
      return;
    }

    socket.join(`game_${room_id}`);
    socket.game_room_id = room_id;

    const p = gs.players.find(p => p.user_id === socket.user_id);
    if (p) {
      handlePlayerReconnectInActiveGame(room_id, p, socket.id);
    }

    const cur = getCurrentTurnPlayer(room_id);

    socket.emit("game:init", {
      players: gs.players,
      current_turn: cur.socket_id,
      current_turn_user_id: cur.user_id,
      turn_number: gs.turn_number,
      room_id,
      build_cost: gs.build_cost,
      bet_ecoin: gs.bet_ecoin,
      cellStates: gs.cellStates,
      server_now_ms: Date.now(),
      match_mode: gs.match_mode,
    });

    // Báo cho tất cả người khác biết vị trí đúng của người vừa reconnect
    if (p) {
      socket.to(`game_${room_id}`).emit("game:player_reconnected", {
        socket_id:     socket.id,
        user_id:       p.user_id,
        name:          p.name,
        index:         p.index  || 0,
        planet_color:  p.planet_color,
        characterName: p.characterName || "Dark_Oracle",
        skin:          p.skin  || 1,
      });
    }

    emitTarotState(room_id);
    emitCharSkillState(room_id);
  });

  registerGameplayOnSocket(socket);


  // ── GAME SURRENDER (đầu hàng chủ động) ─────────────────────────
  socket.on("game:surrender", async ({ room_id, user_id }) => {
    const gs = gameStates[room_id];
    if (!gs) return;

    const surrenderingPlayer = gs.players.find(p => Number(p.user_id) === Number(user_id));
    if (!surrenderingPlayer) return;

    const allPlayerIds = gs.players.map(p => p.user_id);
    const isTeam2v2    = gs.match_mode === "team_2v2";

    // Xóa nhà của người đầu hàng
    Object.keys(gs.cellStates).forEach(ci => {
      if (Number(gs.cellStates[ci].owner_user_id) === Number(user_id)) {
        delete gs.cellStates[ci];
      }
    });

    // Xóa player khỏi danh sách
    gs.players = gs.players.filter(p => Number(p.user_id) !== Number(user_id));

    // Broadcast: người này đầu hàng
    io.to(`room_${room_id}`).to(`game_${room_id}`).emit("game:player_surrendered", {
      user_id:  Number(user_id),
      name:     surrenderingPlayer.name,
      is_team:  isTeam2v2,
      team_id:  surrenderingPlayer.team_id ?? null,
    });

    if (isTeam2v2) {
      // Team 2v2: kiểm tra xem cả team đã thua chưa
      const remainingByTeam = {};
      gs.players.forEach(p => {
        const tid = p.team_id ?? "none";
        remainingByTeam[tid] = (remainingByTeam[tid] || 0) + 1;
      });
      const teamsLeft = Object.keys(remainingByTeam).length;

      if (teamsLeft <= 1) {
        // Chỉ còn 1 team → game over
        await handleGameOver(room_id, gs, allPlayerIds);
      } else {
        // Đồng đội vẫn còn → tiếp tục
        // Điều chỉnh turn_index nếu cần
        if (gs.current_turn_index >= gs.players.length) {
          gs.current_turn_index = 0;
        }
        setTimeout(() => endTurn(room_id), 2000);
      }
    } else {
      // Solo: nếu còn ≥ 2 người thì tiếp tục, còn 1 người thì game over
      if (gs.players.length <= 1) {
        await handleGameOver(room_id, gs, allPlayerIds);
      } else {
        if (gs.current_turn_index >= gs.players.length) {
          gs.current_turn_index = 0;
        }
        setTimeout(() => endTurn(room_id), 2000);
      }
    }
  });

  // ── LEAVE / DISCONNECT ───────────────────────────────────────────
  socket.on("room:leave", async () => { await handleLeaveRoom(socket); });
  socket.on("disconnect", async () => {
    logger.info("SOCKET", `Client disconnected`, { sid: socket.id, uid: socket.user_id });

    // Rời Lab nếu đang ở Lab
    if (socket.lab_room_id) {
      handleLabLeave(socket);
    }

    await handleLeaveRoom(socket);
    delete players[socket.id];
    io.emit("playerDisconnected", socket.id);

    const uid = Number(socket.user_id);
    securityService.clearSocketRate(socket.id);
    if (onlineUserSockets.has(uid)) {
      onlineUserSockets.get(uid).delete(socket.id);
      if (onlineUserSockets.get(uid).size === 0) {
        onlineUserSockets.delete(uid);
      }
    }

    // Nếu đang trong ván đấu → kích hoạt đếm ngược Bot AI tiếp quản
    handlePlayerDisconnectInActiveGame(socket);
  });

  // ── LAB ROOMS ────────────────────────────────────────────────────
  // Mỗi lab room chứa tối đa MAX_LAB_SLOTS người, mỗi người 1 spot
  // không trùng nhau. Khi full tự tạo lab mới.

  socket.on("lab:join", (data) => {
    const user_id  = socket.user_id;
    const name     = data?.name     || socket.player_name || "Player";
    const charName = data?.charName || "Dark_Oracle";
    const skin     = data?.skin     || 1;

    // Tìm lab có chỗ trống (chưa full)
    let labId = null;
    for (const [lid, lab] of labRooms.entries()) {
      if (lab.members.size < MAX_LAB_SLOTS) { labId = lid; break; }
    }

    // Không có lab trống → tạo lab mới
    if (!labId) {
      labId = `lab_${++labRoomCounter}`;
      labRooms.set(labId, { members: new Map() });
    }

    const lab = labRooms.get(labId);

    // Nếu user đã ở lab khác → rời trước
    if (socket.lab_room_id && socket.lab_room_id !== labId) {
      handleLabLeave(socket);
    }

    // Chọn spot_index chưa bị dùng
    const usedSpots = new Set([...lab.members.values()].map(m => m.spot_index));
    let spot_index = 0;
    while (usedSpots.has(spot_index)) spot_index++;

    // Lưu vào lab
    lab.members.set(user_id, { user_id, name, charName, skin, spot_index, socket_id: socket.id });
    socket.lab_room_id = labId;
    socket.join(`lab_${labId}`);

    // Gửi cho chính mình: danh sách đầy đủ + spot của mình
    socket.emit("lab:joined", {
      lab_id:     labId,
      spot_index,
      members:    labMemberList(lab),
    });

    // Báo cho người khác trong lab: có người mới
    socket.to(`lab_${labId}`).emit("lab:member_joined", {
      user_id, name, charName, skin, spot_index,
    });

    logger.info("LAB", `${name} joined ${labId}`, { spot: spot_index, members: lab.members.size });
  });

  socket.on("lab:leave", () => { handleLabLeave(socket); });
});
  }

  return {
    emitGameStateSync,
    attachConnectionHandlers,
  };
}
