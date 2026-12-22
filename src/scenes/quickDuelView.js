import { SERVER_URL } from "../config.js";
import { getPlayerData } from "../server/utils/playerData.js";
import { QUICK_DUEL } from "../shared/quickDuelRules.js";
import { drawCreamModalPanel } from "../utils/creamPanel.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawRecessedInfoTray } from "../utils/charSkillCard.js";
import { createJellyBadge } from "../utils/jellyBadge.js";
import { seasonRankProgress } from "../shared/seasonRanks.js";

export function launchQuickDuel(scene, match) {
  const uid = Number(getPlayerData(scene)?.user?.id);
  const self = match.players?.find(player => Number(player.user_id) === uid);
  const data = { ...match, name: self?.name, characterName: self?.characterName, skin: self?.skin };
  try {
    localStorage.removeItem("gameState");
    localStorage.setItem("activeGame", JSON.stringify({
      room_id: match.roomData.id, roomData: match.roomData, saved_at: Date.now(),
    }));
  } catch {}
  if (scene.sys.settings.key === "BoardScene") {
    scene._intentionalExit = false;
    scene.scene.restart(data);
  } else scene.scene.start("BoardScene", data);
}

function makeModal(scene, w, h, onClose) {
  const { width, height } = scene.scale;
  const cx = width / 2;
  const cy = height / 2;
  const top = cy - h / 2;
  const depth = 3500;
  const objects = [];
  const push = object => { objects.push(object); return object; };
  push(scene.add.rectangle(cx, cy, width, height, 0x081731, 0.58).setDepth(depth).setInteractive());
  drawCreamModalPanel(scene, {
    left: cx - w / 2, top, width: w, height: h, depth, radius: 22, push, onClose,
  });
  const title3D = (x, y, label, size = 26, color = "#4a2505") =>
    push(scene.add.text(x, y, label, {
      fontFamily: "Signika, sans-serif", fontSize: `${size}px`, color,
      fontStyle: "bold", align: "center", resolution: 2,
    }).setOrigin(0.5).setDepth(depth + 5));
  const text = (x, y, label, size = 15, color = "#4a2808", wrapWidth = w - 54) =>
    push(scene.add.text(x, y, label, {
      fontFamily: "Signika, sans-serif", fontSize: `${size}px`, color,
      fontStyle: "bold", align: "center", wordWrap: { width: wrapWidth }, resolution: 2,
    }).setOrigin(0.5).setDepth(depth + 5));
  const button = (x, y, wBtn, label, variant, onClick) => {
    const btn = createCandyPillButton(scene, {
      x, y, w: wBtn, h: 43, label, variant, depth: depth + 6, zoneDepth: depth + 7, onClick,
    });
    push(btn.img);
    push(btn.zone);
    return btn;
  };
  return {
    cx, top, w, h, depth, push, title3D, text, button,
    destroy() { objects.splice(0).forEach(object => { if (object.scene) object.destroy(); }); },
  };
}

export function openQuickDuelQueue(scene, onClose) {
  const token = getPlayerData(scene)?.token;
  if (!token) return null;
  const socket = io(SERVER_URL, { auth: { token }, autoConnect: false, reconnection: false, timeout: 8000 });
  let closed = false;
  let waiting = false;
  let matchmakingTimer;
  let spinnerTween = null;

  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(matchmakingTimer);
    try { spinnerTween?.stop(); } catch {}
    if (socket.connected) socket.emit("quick:cancel");
    socket.removeAllListeners();
    socket.disconnect();
    scene.events.off("shutdown", close);
    modal.destroy();
    onClose?.();
  };

  const modal = makeModal(scene, 520, 338, close);
  const { cx, top, w, depth, push, title3D, text, button } = modal;

  // Tiêu đề nổi 3D đồng bộ phong cách game
  title3D(cx, top + 38, "ĐẤU NHANH", 28);

  // Khay rãnh lõm 3D chứa thông số luật rõ ràng
  const trayW = w - 52;
  const trayH = 148;
  const trayY = top + 66;
  drawRecessedInfoTray(scene, push, cx, trayY, trayW, trayH, 14).setDepth(depth + 3);

  // 3 label Jelly giống Tủ đồ trên 1 hàng gọn đẹp
  const chips = [
    { label: `${QUICK_DUEL.turnsPerPlayer} Lượt / Bên`, palette: "blue" },
    { label: "100K Tiền Ván", palette: "amber" },
    { label: `Tối Đa ${QUICK_DUEL.tarotLimit} Tarot`, palette: "purple" },
  ];
  const chipGap = 8;
  const chipW = Math.floor((trayW - 28 - chipGap * 2) / 3);
  const chipStartX = cx - trayW / 2 + 14;
  const chipY = trayY + 26;

  chips.forEach((c, idx) => {
    const x = chipStartX + idx * (chipW + chipGap) + chipW / 2;
    const jb = createJellyBadge(scene, {
      text: c.label,
      palette: c.palette,
      height: 27,
      fontSize: 12.5,
      radius: 9,
      padX: 10,
      maxWidth: chipW,
      x,
      y: chipY,
      depth: depth + 5,
    });
    push(jb.img);
  });

  // Đường kẻ khắc 2 nét
  const dg = push(scene.add.graphics().setDepth(depth + 4));
  dg.lineStyle(1, 0xa47834, 0.34).lineBetween(cx - trayW / 2 + 16, trayY + 52, cx + trayW / 2 - 16, trayY + 52);
  dg.lineStyle(1, 0xffffff, 0.45).lineBetween(cx - trayW / 2 + 16, trayY + 53, cx + trayW / 2 - 16, trayY + 53);

  text(cx, trayY + 80, "Phá sản kết thúc sớm. Hết lượt, so Tiền mặt cộng 60% giá trị Tinh Cầu.", 14.5, "#4a2808", trayW - 30);

  // Label Jelly xanh lá xác nhận không cược Ecoin
  const freeBadge = createJellyBadge(scene, {
    text: "Ván thử nghiệm · Không cược Ecoin",
    palette: "green",
    height: 25,
    fontSize: 12,
    radius: 9,
    padX: 14,
    x: cx,
    y: trayY + 123,
    depth: depth + 5,
  });
  push(freeBadge.img);

  // Thanh trạng thái tìm đối thủ kèm vòng xoay nhẹ
  const stY = top + 240;
  const stW = trayW - 24;
  const stH = 32;
  const stBg = push(scene.add.graphics().setDepth(depth + 4));
  stBg.fillStyle(0xfff9ea, 0.86).fillRoundedRect(cx - stW / 2, stY - stH / 2, stW, stH, 16);
  stBg.lineStyle(1.1, 0xc29a56, 0.58).strokeRoundedRect(cx - stW / 2, stY - stH / 2, stW, stH, 16);

  const spinner = push(scene.add.graphics({ x: cx - stW / 2 + 22, y: stY }).setDepth(depth + 5));
  spinner.lineStyle(2.4, 0x0284c7, 0.95);
  spinner.beginPath();
  spinner.arc(0, 0, 7, 0, Math.PI * 1.45);
  spinner.strokePath();
  spinnerTween = scene.tweens.add({
    targets: spinner, angle: 360, duration: 900, repeat: -1, ease: "Linear",
  });

  const status = text(cx + 8, stY, "", 14.5, "#1d4e7a", stW - 50);
  const setSpinnerActive = (active) => {
    spinner.setVisible(active);
    if (spinnerTween) {
      if (active) spinnerTween.resume();
      else spinnerTween.pause();
    }
  };

  const join = () => {
    if (waiting || closed) return;
    waiting = true;
    setSpinnerActive(true);
    status.setText("Đang kết nối máy chủ ghép trận…");
    if (socket.connected) socket.emit("quick:join");
    else socket.connect();
    clearTimeout(matchmakingTimer);
    matchmakingTimer = setTimeout(() => {
      if (waiting && !closed) {
        socket.emit("quick:cancel");
        waiting = false;
        setSpinnerActive(false);
        status.setText("Đã hết thời gian tìm. Bạn có thể bấm Tìm trận để thử lại.");
      }
    }, 100000);
  };

  button(cx - 92, top + 294, 158, "Tìm trận", "blue", join);
  button(cx + 92, top + 294, 158, "Hủy", "gray", close);

  socket.on("connect", () => socket.emit("quick:join"));
  socket.on("quick:status", ({ status: code, message }) => {
    status.setText(message || "");
    if (code === "stopped") {
      waiting = false;
      setSpinnerActive(false);
      clearTimeout(matchmakingTimer);
    }
  });
  socket.on("connect_error", () => {
    waiting = false;
    setSpinnerActive(false);
    clearTimeout(matchmakingTimer);
    status.setText("Không kết nối được. Bạn có thể thử lại.");
  });
  socket.on("disconnect", () => {
    waiting = false;
    setSpinnerActive(false);
    clearTimeout(matchmakingTimer);
    status.setText("Đã mất kết nối khi tìm trận.");
  });
  socket.once("quick:matched", match => {
    if (closed) return;
    close();
    launchQuickDuel(scene, match);
  });
  scene.events.once("shutdown", close);
  join();
  return { destroy: close };
}

export function matchMomentLines(moments) {
  const amount = value => Number(value || 0).toLocaleString("vi-VN");
  return (moments || []).slice(0, 2).map(moment => {
    if (moment.type === "debt_paid") {
      return `Lượt ${moment.turn} · ${moment.name} còn ${amount(moment.cash_before)}, bán ${moment.cells_sold} tinh cầu để trả ${amount(moment.rent_paid)} tiền thuê.`;
    }
    return `Lượt ${moment.turn} · ${moment.name} trả lời đúng câu hỏi Thầy Giáo, nhận ${amount(moment.reward)} tiền mặt.`;
  });
}

export function showQuickDuelResult(scene, data, isWinner) {
  const socket = scene.socket;
  const roomId = data.room_id || scene.gameRoomId;
  const moments = matchMomentLines(data.moments);
  let disposed = false;
  let waiting = false;
  let canRematch = Boolean(data.rematch);
  const leave = (findNew = false) => {
    if (disposed) return;
    socket?.emit("quick:decline", { room_id: roomId });
    dispose();
    scene.scene.start("RoomListScene", { mode: "quick", quickQueue: findNew });
  };

  const modal = makeModal(scene, 632, moments.length ? 498 : 386, () => leave());
  const { cx, top, w, depth, push, title3D, text, button } = modal;

  const titleLabel = data.draw ? "HÒA TRẬN" : isWinner ? "CHIẾN THẮNG" : "THUA CUỘC";
  const titleColor = data.draw ? "#0c4a6e" : isWinner ? "#8a4200" : "#475569";
  title3D(cx, top + 38, titleLabel, 28, titleColor);

  const reasons = {
    turn_limit: "Hết lượt · Tổng điểm bằng Tiền mặt cộng 60% giá trị Tinh Cầu",
    bankrupt: "Kết thúc sớm vì một bên phá sản",
    surrendered: "Kết thúc sớm vì một bên đầu hàng",
  };
  text(cx, top + 76, reasons[data.reason] || "Đấu Nhanh đã kết thúc", 14.5, "#6d4316");
  if (data.draw) text(cx, top + 98, "Hai bên bằng điểm và bằng tiền mặt.", 13.5, "#15623a");
  else if (data.reason === "turn_limit" && data.scores?.[0]?.score === data.scores?.[1]?.score) {
    text(cx, top + 98, "Bằng điểm · Người có nhiều tiền mặt hơn thắng.", 13.5, "#15623a");
  }

  // Bảng điểm trong khay rãnh lõm 3D
  const trayW = w - 52;
  const scoreTrayY = top + 116;
  const scoreTrayH = 128;
  drawRecessedInfoTray(scene, push, cx, scoreTrayY, trayW, scoreTrayH, 14).setDepth(depth + 3);

  const scoreX = [cx - 200, cx - 36, cx + 96, cx + 220];
  ["Người chơi", "Tiền mặt", "Thanh lý", "Tổng điểm"].forEach((title, i) =>
    text(scoreX[i], scoreTrayY + 22, title, 14.5, "#7a4408", 142));

  const dg = push(scene.add.graphics().setDepth(depth + 4));
  dg.lineStyle(1, 0xa47834, 0.36).lineBetween(cx - trayW / 2 + 14, scoreTrayY + 38, cx + trayW / 2 - 14, scoreTrayY + 38);
  dg.lineStyle(1, 0xffffff, 0.45).lineBetween(cx - trayW / 2 + 14, scoreTrayY + 39, cx + trayW / 2 - 14, scoreTrayY + 39);

  const rows = [...(data.scores || []), ...(data.eliminated_players || [])];
  rows.slice(0, 2).forEach((row, i) => {
    const y = scoreTrayY + 62 + i * 40;
    const rowBg = push(scene.add.graphics().setDepth(depth + 4));
    rowBg.fillStyle(i === 0 ? 0xfff8df : 0xf6ead0, 0.88)
      .fillRoundedRect(cx - trayW / 2 + 12, y - 15, trayW - 24, 30, 8);
    text(scoreX[0], y, row.name, 15.5, i === 0 ? "#7c2d12" : "#334155", 145);
    [row.cash, row.liquidation, row.score].forEach((value, index) =>
      text(scoreX[index + 1], y, value == null ? "—" : value.toLocaleString("vi-VN"), 15.5, index === 2 ? "#b45309" : "#4a2808"));
  });

  let footerY = top + 334;
  if (moments.length) {
    const mY = scoreTrayY + scoreTrayH + 12;
    const mH = 102;
    drawRecessedInfoTray(scene, push, cx, mY, trayW, mH, 12).setDepth(depth + 3);
    text(cx, mY + 18, "KHOẢNH KHẮC LẬT KÈO", 15, "#7c2d12");
    moments.forEach((line, index) => text(cx, mY + 46 + index * 32, line, 13.5, "#4a2808", trayW - 28));
    footerY += 112;
  }

  const status = text(cx, footerY - 46, "", 14, "#1d4e7a");
  const userId = scene._myUserId?.();
  const seasonExp = Number(data.season_exp?.[userId] || 0);
  if (seasonExp > 0) {
    const entry = data.season_rank?.[userId];
    const progress = entry ? seasonRankProgress(entry.exp) : null;
    let summary = `+${seasonExp} EXP mùa`;
    if (progress) {
      summary += entry.previousTier !== progress.tier.id ? ` · Lên bậc ${progress.tier.name}`
        : progress.next ? ` · Còn ${progress.remaining.toLocaleString("vi-VN")} EXP lên ${progress.next.name}` : ` · ${progress.tier.name}`;
    }
    text(cx, footerY - 67, summary, 16, "#21754d");
  }
  const rematchButton = button(cx - 109, footerY, 183, "Đấu lại", "green", () => {
    if (waiting || !canRematch) return;
    if (!socket?.connected) {
      status.setText("Đã mất kết nối. Hãy tìm trận mới.");
      return;
    }
    waiting = true;
    status.setText("Đang chờ đối thủ đồng ý…");
    socket.emit("quick:rematch", { room_id: roomId });
  });
  function disableRematch() {
    rematchButton.zone.disableInteractive();
    rematchButton.img.setAlpha(0.55);
  }
  if (!canRematch) disableRematch();
  button(cx + 109, footerY, 183, "Tìm trận mới", "blue", () => leave(true));
  function onStatus({ status: code, message }) {
    status.setText(message || "");
    if (code === "stopped") {
      canRematch = false;
      disableRematch();
    }
  }
  function onMatched(match) {
    dispose();
    launchQuickDuel(scene, match);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    socket?.off("quick:status", onStatus);
    socket?.off("quick:matched", onMatched);
    modal.destroy();
  }
  socket?.on("quick:status", onStatus);
  socket?.on("quick:matched", onMatched);
  return { destroy: dispose };
}
