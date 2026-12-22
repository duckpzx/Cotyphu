import { SERVER_URL } from "../../config.js";
import { getPlayerData } from "../../server/utils/playerData.js";
import { createCandyPillButton } from "../../utils/candyButton.js";
import { drawCreamModalPanel } from "../../utils/creamPanel.js";

const money = amount => Number(amount).toLocaleString("vi-VN");

export function openDailyPuzzle(scene, onClose) {
  const playerToken = getPlayerData(scene)?.token;
  const { width, height } = scene.scale;
  const w = Math.min(width - 60, 820);
  const h = Math.min(height - 64, 504);
  const left = (width - w) / 2;
  const top = (height - h) / 2;
  const depth = 3900;
  const frame = [];
  const body = [];
  const keep = object => { frame.push(object); return object; };
  const push = object => { body.push(object); return object; };
  let busy = false;
  let closed = false;
  let today, run, record;
  let error = "";
  let shared = "";
  let reward = 0;
  let selected = new Set();

  const clear = list => list.splice(0).forEach(object => { if (object.scene) object.destroy(); });
  const close = () => {
    if (closed) return;
    closed = true;
    scene.events.off("shutdown", close);
    clear(body);
    clear(frame);
    onClose?.();
  };

  keep(scene.add.rectangle(width / 2, height / 2, width, height, 0x081b34, 0.64)
    .setDepth(depth).setInteractive());
  drawCreamModalPanel(scene, { left, top, width: w, height: h, radius: 22, depth, push: keep, onClose: close });
  keep(scene.add.text(width / 2, top + 36, "THẾ CỜ HÔM NAY", {
    fontFamily: "Signika", fontSize: "29px", fontStyle: "bold", color: "#1c416b", resolution: 2,
  }).setOrigin(0.5).setDepth(depth + 4));
  scene.events.once("shutdown", close);

  const leftX = left + 27;
  const leftW = Math.round(w * 0.35);
  const rightX = leftX + leftW + 27;
  const rightW = left + w - rightX - 28;
  const rightCenter = rightX + rightW / 2;
  const text = (x, y, value, size, color = "#533d2d", { bold = false, wrap = rightW, center = false } = {}) =>
    push(scene.add.text(x, top + y, value, {
      fontFamily: "Signika, sans-serif", fontSize: `${size}px`, color, fontStyle: bold ? "bold" : "normal",
      wordWrap: { width: wrap }, align: center ? "center" : "left", resolution: 2,
    }).setOrigin(center ? 0.5 : 0, 0.5).setDepth(depth + 4));
  const button = (x, y, bw, label, variant, onClick, disabled = false) => {
    const pill = createCandyPillButton(scene, {
      x, y: top + y, w: bw, h: 34, label, variant,
      disabled: disabled || busy, depth: depth + 4, zoneDepth: depth + 6, onClick,
    });
    pill.objects.forEach(push);
  };

  async function request(path = "", data) {
    if (busy || closed) return;
    busy = true;
    error = "";
    shared = "";
    render();
    try {
      const headers = { Authorization: `Bearer ${playerToken || ""}` };
      const response = await fetch(`${SERVER_URL}/api/daily-puzzle${path}`, data ? {
        method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(data),
      } : { headers });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Thế cờ hiện chưa mở.");
      if (closed) return;
      today = result.today ?? today;
      run = result.run;
      record = result.record;
      reward = Number(result.rewardExp || 0);
      selected = new Set();
    } catch (cause) {
      error = cause.message || "Không thể kết nối máy chủ.";
    } finally {
      busy = false;
      if (!closed) render();
    }
  }
  const move = (action, fields = {}) => request("/move", { id: run.id, step: run.step, action, ...fields });
  const start = () => request("/start", {});
  async function copyCode(puzzle) {
    const result = run?.state.phase === "completed" ? ` · hoàn thành với ${money(run.state.cash)} tiền mặt` : "";
    const message = `Thế Cờ Hôm Nay · ${puzzle.title} · ${puzzle.code}${result}`;
    try {
      await navigator.clipboard.writeText(message);
      shared = "Đã sao chép mã thế cờ.";
    } catch {
      shared = puzzle.code;
    }
    if (!closed) render();
  }

  function render() {
    clear(body);
    const puzzle = run?.puzzle || today;
    if (!puzzle) {
      text(width / 2, 214, error || "Đang tải thế cờ…", 21, "#9f3e29", { center: true, wrap: w - 80 });
      if (error) button(width / 2, 275, 155, "Thử lại", "blue", () => request());
      return;
    }

    const artY = top + 85;
    const artH = 196;
    const mask = push(scene.make.graphics({ add: false }));
    mask.fillStyle(0xffffff).fillRoundedRect(leftX, artY, leftW, artH, 12);
    const image = push(scene.add.image(leftX + leftW / 2, artY + artH / 2, "map1").setDepth(depth + 2));
    image.setMask(push(mask.createGeometryMask()));
    image.setScale(Math.max(leftW / image.width, artH / image.height));
    const card = push(scene.add.graphics().setDepth(depth + 3));
    card.lineStyle(2, 0x78b7d4, 1).strokeRoundedRect(leftX, artY, leftW, artH, 12);
    text(leftX, 305, puzzle.day.split("-").reverse().join("/") + " · Giờ Việt Nam", 15, "#755332", { wrap: leftW });
    text(leftX, 338, puzzle.focus, 19, "#20456b", { bold: true, wrap: leftW });
    if (record?.best) {
      let highlight = `${record.best.actions} thao tác`;
      if (puzzle.focusKind === "hold" && record.best.hold) highlight = "Giữ được Tuyết Sơn";
      if (puzzle.focusKind === "reserve" && record.best.guard) highlight = "Còn lá Hộ Mệnh";
      text(leftX, 382, `Kỷ lục · ${money(record.best.cash)} tiền mặt\n${highlight}`, 15, "#63503b", { wrap: leftW });
    } else {
      text(leftX, 382, "Thưởng 10 EXP ở lần hoàn thành đầu tiên.", 15, "#63503b", { wrap: leftW });
    }
    button(leftX + leftW / 2, 437, Math.min(leftW - 12, 183), "Sao chép mã bài", "gray", () => copyCode(puzzle));

    text(rightX, 87, puzzle.title, 27, "#24476a", { bold: true });
    if (!run) {
      text(rightX, 151, puzzle.summary, 19);
      text(rightX, 228, "Cùng một đề và chuỗi xúc xắc cho mọi người. Có thể thử lại miễn phí.", 17, "#6a4d35");
      button(rightCenter, 338, 206, "Bắt đầu", "blue", start);
    } else {
      const state = run.state;
      const metrics = [
        ["TIỀN MẶT", money(state.cash)],
        ["VỊ TRÍ", `Ô ${state.position}`],
        ["LƯỢT ĐÃ TUNG", `${state.rollIndex} / ${puzzle.totalRolls}`],
      ];
      metrics.forEach(([label, value], i) => {
        const cellW = (rightW - 16) / 3;
        const x = rightX + i * (cellW + 8);
        const tile = push(scene.add.graphics().setDepth(depth + 3));
        tile.fillStyle(0xe6f4fb, 1).fillRoundedRect(x, top + 117, cellW, 55, 9);
        tile.lineStyle(1, 0xaac9d8, 0.8).strokeRoundedRect(x, top + 117, cellW, 55, 9);
        text(x + cellW / 2, 132, label, 12, "#3c637d", { center: true, bold: true });
        text(x + cellW / 2, 154, value, 18, "#153b60", { center: true, bold: true });
      });
      text(rightX, 199, state.message || puzzle.summary, 15, "#664a34");
      if (state.phase === "debt") {
        const total = state.planets.filter(planet => selected.has(planet.id)).reduce((sum, planet) => sum + planet.price, 0);
        text(rightX, 239, `Cần trả ${money(state.pendingRent)}. Chọn tinh cầu để bán.`, 17, "#913d2b", { bold: true });
        state.planets.forEach((planet, i) => {
          const picked = selected.has(planet.id);
          button(rightCenter, 277 + i * 41, rightW - 12,
            `${picked ? "✓  " : ""}${planet.name}  ·  +${money(planet.price)}`,
            picked ? "green" : "gray", () => {
              if (picked) selected.delete(planet.id);
              else selected.add(planet.id);
              render();
            });
        });
        const missing = Math.max(0, state.pendingRent - state.cash - total);
        text(rightCenter, 403, missing ? `Còn thiếu ${money(missing)}` : "Đủ tiền thanh toán", 15,
          missing ? "#923b2b" : "#26764c", { center: true, bold: true });
        button(rightCenter, 443, 205, "Bán và trả nợ", "green", () => move("sell", { planetIds: [...selected] }), missing > 0);
      } else if (state.phase === "quiz") {
        text(rightX, 260, state.quiz.prompt, 18, "#44376a", { bold: true });
        state.quiz.options.forEach((option, i) => {
          const center = rightCenter + (i % 2 === 0 ? -90 : 90);
          button(center, 327 + Math.floor(i / 2) * 48, 157, option, "blue", () => move("answer", { option: i }));
        });
      } else if (state.phase === "roll") {
        if (state.guardArmed || state.guard > 0) {
          text(rightX, 255, state.guardArmed ? "Hộ Mệnh đang chờ miễn tiền thuê." : "Lá Hộ Mệnh miễn khoản thuê kế tiếp.", 17, "#385d9c");
        }
        button(rightCenter, 315, 194, "Tung xúc xắc", "blue", () => move("roll"));
        if (state.guard > 0 && !state.guardArmed) button(rightCenter, 365, 194, "Dùng lá Hộ Mệnh", "purple", () => move("guard"));
      } else {
        const finished = state.phase === "completed";
        text(rightCenter, 263, finished ? "HOÀN THÀNH" : "CHƯA VƯỢT QUA", 27,
          finished ? "#266c55" : "#9b422c", { center: true, bold: true });
        text(rightCenter, 311, reward ? `Nhận +${reward} EXP` : (finished ? "Kết quả đã lưu." : "Bạn có thể thử lại cùng đề."), 18,
          "#55453b", { center: true });
        text(rightCenter, 352, `${money(state.cash)} tiền mặt · ${state.actions} thao tác`, 17, "#604c36", { center: true });
        button(rightCenter, 415, 203, run.puzzle.day === today?.day ? "Chơi lại" : "Chơi bài hôm nay", "blue", start);
      }
    }
    const feedback = error || shared || (busy ? "Đang lưu…" : "");
    if (feedback) text(width / 2, h - 19, feedback, 13, error ? "#a13529" : "#3a597b", { center: true, wrap: w - 50 });
  }

  if (playerToken) void request();
  else { error = "Vui lòng đăng nhập để chơi thế cờ."; render(); }
  return { destroy: close };
}
