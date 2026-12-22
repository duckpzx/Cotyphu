import { getPlayerData } from "../server/utils/playerData.js";
import { buildDomGameIconHtml as icon } from "./gameIcons.js";
import { getCharacterDisplayName } from "../shared/characterCatalog.js";
import { tarotImagePath } from "./tarotLevel.js";
import { escapeHtml as esc } from "./tarotCardVisuals.js";
import { ensureLabStyles } from "../scenes/components/labStyles.js";

const money = value => Number(value).toLocaleString("vi-VN");
const metrics = items => `<div class="lab-metrics">${items.map(([glyph, label]) =>
  `<span>${icon(glyph, 23)} ${esc(label)}</span>`).join("")}</div>`;

function openPanel({ scene, onEcoinUpdated }, key, prefix, glyph, title) {
  ensureLabStyles();
  const player = getPlayerData(scene);
  const overlay = document.createElement("div");
  overlay.id = "lab-" + key + "-overlay";
  overlay.className = "lab-overlay";
  overlay.innerHTML = `
    <div class="tu-panel" role="dialog" aria-modal="true" aria-label="${title}">
      <button class="tu-close-btn" id="lab${prefix}Close"><img src="assets/ui/shared/close.png" alt="Đóng"></button>
      <div class="tu-header">${icon(glyph, 32)}<h2>${title}</h2></div>
      <div class="lab-body" id="lab${prefix}Body">Đang tải…</div>
    </div>`;
  const host = document.getElementById("root-game") || document.body;
  if (host === document.body) overlay.style.position = "fixed";
  host.append(overlay);
  scene.input.enabled = false;
  const body = overlay.querySelector(".lab-body");
  const closeButton = overlay.querySelector("button");
  const panel = { body, close, request, error, busy: false };
  function close() {
    if (!overlay.isConnected) return;
    panel.stop?.();
    window.removeEventListener("keydown", onKey);
    scene.events.off("shutdown", close);
    overlay.remove();
    scene.input.enabled = true;
  }
  function onKey(event) {
    if (event.key === "Escape" && !panel.busy) close();
  }
  function error(message, retry = close) {
    body.innerHTML = `<div class="lab-center"><p class="lab-error">${esc(message)}</p>
      <button class="lab-btn">${retry === close ? "Đóng" : "Thử lại"}</button></div>`;
    body.querySelector("button").onclick = retry;
  }
  async function request(path, payload) {
    const headers = { Authorization: "Bearer " + player?.token };
    const options = { headers, cache: "no-store", signal: AbortSignal.timeout?.(12000) };
    if (payload) {
      headers["Content-Type"] = "application/json";
      options.method = "POST";
      options.body = JSON.stringify(payload);
    }
    try {
      const response = await fetch("/api/lab/" + path, options);
      const data = await response.json();
      if (data.success && data.new_ecoin != null && getPlayerData(scene)?.user?.id === player.user.id) {
        player.user.ecoin = Number(data.new_ecoin);
        onEcoinUpdated?.(player.user.ecoin);
      }
      return data;
    } catch {
      return { success: false, offline: true, message: "Chưa kết nối được máy chủ." };
    }
  }
  scene.events.once("shutdown", close);
  window.addEventListener("keydown", onKey);
  closeButton.onclick = () => { if (!panel.busy) close(); };
  closeButton.focus({ preventScroll: true });
  for (const event of ["pointerdown", "pointerup", "touchstart", "touchend", "wheel"]) {
    overlay.addEventListener(event, e => e.stopPropagation());
  }
  return panel;
}

export async function openQuizSprintModal(options) {
  const panel = openPanel(options, "quiz", "Qz", "clock", "Luyện thi 60 giây");
  const { body, request, error } = panel;
  let timer, nextQuestion;
  panel.stop = () => {
    clearInterval(timer);
    clearTimeout(nextQuestion);
  };

  async function intro() {
    const info = await request("quiz/info");
    if (!body.isConnected) return;
    if (!info.success) return error(info.message, intro);
    const remaining = Math.max(0, info.daily_reward_limit - info.runs_today);
    body.innerHTML = `<div class="lab-center">
      <div class="lab-orb">${icon("clock", 50)}</div>
      <h3>15 câu hỏi trong 60 giây</h3>
      ${metrics([["book", money(info.current_iq) + " IQ"], ["lightning", "Kỷ lục " + info.best_streak + " câu liên tiếp"],
        ["gift", "Còn " + remaining + "/" + info.daily_reward_limit + " lượt thưởng"]])}
      <div class="lab-card">${icon("coins_stack", 40)}
        <div>Đúng liên tiếp 3 câu nhân đôi Ecoin, 6 câu nhân ba.
        <p>${remaining ? "Tối đa 25.000 Ecoin mỗi lượt. Đúng 4 câu hoặc đạt chuỗi 3 để có cơ hội nhận Sách Cổ May Mắn." : "Hôm nay bạn đã dùng hết lượt nhận Ecoin và sách. Thi tiếp vẫn được cộng IQ."}</p></div>
      </div>
      <div class="lab-actions"><button class="lab-btn lab-confirm" id="labQzStartBtn">BẮT ĐẦU THI</button></div>
    </div>`;
    body.querySelector("#labQzStartBtn").onclick = start;
  }

  async function start() {
    body.textContent = "Đang chuẩn bị câu hỏi…";
    const run = await request("quiz/start");
    if (!body.isConnected) return;
    if (!run.success) return error(run.message, intro);
    const duration = run.duration_sec * 1000;
    const deadline = Date.now() + duration;
    let index = 0, correct = 0, streak = 0, best = 0;
    let answering = false, finished = false;
    async function finish() {
      if (!body.isConnected || panel.busy) return;
      finished = true;
      panel.stop();
      panel.busy = true;
      body.textContent = "Đang tổng kết lượt thi…";
      const score = await request("quiz/submit", { run_id: run.run_id });
      panel.busy = false;
      if (!score.success) return error(score.message, score.offline ? finish : intro);
      body.innerHTML = `<div class="lab-center">
        <div class="lab-orb">${icon("trophy", 52)}</div>
        <h3>Đúng ${score.correct_count}/${score.total_answered} câu đã trả lời</h3>
        ${metrics([["lightning", "Chuỗi " + score.max_combo + " · ×" + score.combo_mult],
          ["book", "+" + score.iq_gained + " IQ"], ["ecoin", "+" + money(score.ecoin_reward) + " Ecoin"]])}
        <p>Bảng Trạng Nguyên · ${money(score.total_iq)} IQ</p>
        ${score.luck_dust_gained ? '<p class="lab-success">+1 Sách Cổ May Mắn để nâng cấp thẻ bài</p>' : ""}
        <p>${score.reward_capped ? "Đã hết lượt thưởng hôm nay" : "Còn " + (score.daily_reward_limit - score.runs_today) + " lượt thưởng hôm nay"}</p>
        <div class="lab-actions"><button class="lab-btn" id="labQzDone">Đóng</button>
          <button class="lab-btn lab-confirm" id="labQzReplay">Thi tiếp</button></div></div>`;
      body.querySelector("#labQzReplay").onclick = start;
      body.querySelector("#labQzDone").onclick = panel.close;
    }
    function tick() {
      if (finished) return;
      const left = Math.max(0, deadline - Date.now());
      const clock = body.querySelector("#qzTimeVal");
      clock.textContent = Math.ceil(left / 1000) + "s";
      if (left <= 10000) clock.style.color = "#ff9686";
      body.querySelector("#qzBarFill").style.transform = "scaleX(" + left / duration + ")";
      if (!left && !answering) finish();
    }
    function showQuestion() {
      if (finished || !body.isConnected) return;
      if (index >= run.questions.length || Date.now() >= deadline) return finish();
      const q = run.questions[index];
      body.innerHTML = `<div class="lab-metrics">
        <span>${icon("clock",24)} <b id="qzTimeVal"></b></span>
        <span>Câu ${index + 1}/${run.questions.length}</span>
        <span>Đúng ${correct}</span><span>${icon("lightning",22)} Chuỗi ${streak} · ×${best >= 6 ? 3 : best >= 3 ? 2 : 1}</span></div>
        <div class="lab-time"><div id="qzBarFill"></div></div>
        <h3 class="lab-question">${esc(q.question)}</h3>
        <div class="lab-answers">${["A","B","C","D"].map(key =>
          `<button class="lab-answer qz-opt" data-ans="${key}"><b>${key}</b>${esc(q[key])}</button>`).join("")}</div>
        <div class="lab-note" role="status"></div>`;
      body.scrollTop = 0;
      tick();
      const buttons = body.querySelectorAll(".qz-opt");
      buttons.forEach(btn => btn.onclick = async () => {
        if (finished || answering || Date.now() >= deadline) return;
        answering = true;
        buttons.forEach(b => b.disabled = true);
        const result = await request("quiz/answer", { run_id: run.run_id, index, answer: btn.dataset.ans });
        if (!body.isConnected || finished) return;
        answering = false;
        if (result.timed_out) return finish();
        if (!result.success) {
          body.querySelector(".lab-note").textContent = result.message;
          buttons.forEach(b => b.disabled = false);
          return;
        }
        const right = result.picked === result.correct;
        if (right) {
          correct++;
          best = Math.max(best, ++streak);
        } else {
          streak = 0;
          body.querySelector('[data-ans="' + result.picked + '"]').classList.add("wrong");
        }
        body.querySelector('[data-ans="' + result.correct + '"]').classList.add("correct");
        index++;
        nextQuestion = setTimeout(showQuestion, 440);
      });
    }
    timer = setInterval(tick, 100);
    showQuestion();
  }
  await intro();
}

function collection(label, current, total, cards) {
  return `<div class="lab-progress">${label} <progress max="${total || 1}" value="${current}"></progress>
    ${current}/${total}</div><div class="lab-grid">${cards.join("")}</div>`;
}

function tarotEntry(card) {
  const level = card.owned ? 2 : 1;
  return `<article class="lab-card"><div class="lab-figure">
    <img src="${tarotImagePath(card.id, level, false, card)}" alt="Lv.${level}" loading="lazy"></div>
    <div><h3>${esc(card.name)}</h3><p>${esc(card.description)}</p>
    <span class="lab-tag ${card.owned ? "done" : ""}">Lv.${level}</span>
    Hồi chiêu ${card.cd_lv1} → ${card.cd_lv2} lượt</div></article>`;
}

function characterEntry(c) {
  const name = encodeURIComponent(c.name);
  const portrait = `assets/characters/${name}/${name}_1/PNG/PNG%20Sequences/Idle/0_${name}_Idle_000.png`;
  return `<article class="lab-card"><div class="lab-figure hero">
    <img src="${portrait}" loading="lazy" alt=""></div>
    <div><h3>${esc(getCharacterDisplayName(c.name))}</h3>
      <span class="lab-tag ${c.owned ? "done" : ""}">${c.owned ? "Đã sở hữu" : money(c.price) + " Ecoin"}</span>
      ${c.passive_name ? `<p><strong>Nội tại · ${esc(c.passive_name)}</strong><br>${esc(c.passive_desc)}</p>` : ""}
      ${c.active_name ? `<p><strong>Chiêu nộ · ${esc(c.active_name)}</strong><br>${esc(c.active_desc)}</p>` : ""}
      ${!c.active_name && !c.passive_name ? `<p>${esc(c.description)}</p>` : ""}
    </div></article>`;
}

const guide = [
  ["star_ribbon", "Tinh Cầu", "Đặt Tinh Cầu trên ô trống để thu tiền thuê. Nối các ô liền kề để tăng tiền thuê. Nâng lên cấp 2 để ngăn đối thủ mua lại."],
  ["ticket_purple", "Thẻ chiến thuật", "Trang bị tối đa hai lá trước khi vào trận. Mỗi lượt chỉ dùng một lá. Nâng lên Lv.2 để rút ngắn thời gian hồi chiêu."],
  ["lightning", "Nội tại và chiêu nộ", "Xem điều kiện kích hoạt của từng nhân vật. Khi đủ Nộ, chọn chiêu và mục tiêu hợp lệ trước khi tung xúc xắc."],
  ["potion_blue", "Bùa trợ chiến", "Mỗi loại bùa đã chế tạo tự dùng một lượt khi bắt đầu ván trên bàn cờ. Bùa cùng loại được để dành cho ván sau."],
  ["book", "Ô Thầy Giáo", "Trả lời đúng để tiếp tục hành trình. Bùa Trí Tuệ loại hai phương án sai ở câu hỏi đầu tiên."],
  ["coins_stack", "Dự phòng tiền thuê", "Giữ lại tiền mặt khi xây nhà. Nếu thiếu tiền thuê, bạn có thể bán Tinh Cầu để thanh toán trước khi phá sản."],
];

export async function openCodexModal(options) {
  const panel = openPanel(options, "codex", "Codex", "book", "Bách khoa chiến thuật");
  const { body, request, error } = panel;
  const tabs = document.createElement("div");
  tabs.className = "lab-tabs";
  tabs.id = "labCodexTabs";
  body.before(tabs);
  let data;
  let active = "tarots";

  async function load() {
    data = await request("codex");
    if (!data.success) return error(data.message, load);
    render();
  }
  function render() {
    const p = data.progress;
    const available = data.milestones.filter(m => m.can_claim).length;
    const names = { tarots: "Thẻ bài", chars: "Nhân vật", rules: "Luật chơi", rewards: "Quà sưu tập" + (available ? " (" + available + ")" : "") };
    tabs.innerHTML = Object.entries(names).map(([key, label]) =>
      `<button class="lab-tab ${active === key ? "active" : ""}" data-ctab="${key}" aria-pressed="${active === key}">${label}</button>`).join("");
    tabs.querySelectorAll("button").forEach(btn => btn.onclick = () => {
      if (panel.busy) return;
      active = btn.dataset.ctab;
      body.scrollTop = 0;
      render();
    });
    if (active === "tarots") {
      body.innerHTML = collection("Đã nâng lên Lv.2", p.tarots_owned, p.tarots_total, data.tarots.map(tarotEntry));
    } else if (active === "chars") {
      body.innerHTML = collection("Nhân vật đã sở hữu", p.chars_owned, p.chars_total, data.characters.map(characterEntry));
    } else if (active === "rules") {
      body.innerHTML = `<div class="lab-grid">${guide.map(([glyph, title, text]) =>
        `<article class="lab-card">${icon(glyph,44)}<div><h3>${title}</h3><p>${text}</p></div></article>`).join("")}</div>`;
    } else {
      body.innerHTML = `<div id="codexFb" role="status" class="lab-progress">Mỗi mốc nhận thưởng một lần</div>
        ${data.milestones.map(m => `<div class="lab-card lab-reward">
          ${icon(m.claimed ? "check" : m.unlocked ? "gift" : "lock", 35)}
          <div>${esc(m.label)} <span class="lab-tag">${Math.min(m.current, m.target)}/${m.target}</span></div>
          <strong>${icon("ecoin",20)} +${money(m.reward_ecoin)}</strong>
          <button data-key="${m.key}" class="lab-btn codex-claim-btn" ${m.can_claim ? "" : "disabled"}>
            ${m.claimed ? "Đã nhận" : m.can_claim ? "Nhận" : "Chưa đủ"}</button></div>`).join("")}`;
      body.querySelectorAll(".codex-claim-btn:enabled").forEach(btn => btn.onclick = async () => {
        if (panel.busy) return;
        panel.busy = true;
        btn.disabled = true;
        const result = await request("codex/claim", { reward_key: btn.dataset.key });
        panel.busy = false;
        if (result.success) {
          const milestone = data.milestones.find(m => m.key === btn.dataset.key);
          milestone.claimed = true;
          milestone.can_claim = false;
          render();
        } else btn.disabled = false;
        const note = body.querySelector("#codexFb");
        note.classList.add(result.success ? "lab-success" : "lab-error");
        note.textContent = result.message;
        body.scrollTop = 0;
      });
    }
    body.querySelectorAll("img").forEach(img => img.onerror = () => {
      img.parentElement.innerHTML = icon(active === "chars" ? "medal" : "ticket_purple", 48);
    });
  }
  await load();
}

const buffIcons = { buff_start_cash: "money_bag", buff_shield_rent: "shield", buff_quiz_5050: "potion_blue" };

export async function openLabBuffsModal(options) {
  const panel = openPanel(options, "buffs", "Buff", "potion_blue", "Chế tạo bùa trợ chiến");
  const { body, request, error } = panel;
  let data;
  async function load() {
    data = await request("buffs");
    if (!data.success) return error(data.message, load);
    render();
  }

  function render(result) {
    body.innerHTML = metrics([["ecoin", money(data.ecoin) + " Ecoin"], ["book", money(data.iq_score) + " IQ"],
      ["clover", data.tarot_luck_dust + " Sách Cổ May Mắn"]]) +
      `<div class="lab-potions">${data.buffs.map(buff => {
        const needIQ = buff.min_iq - data.iq_score;
        const needCash = buff.cost_ecoin - data.ecoin;
        const reason = needIQ > 0 ? "Thiếu " + needIQ + " IQ" : needCash > 0 ? "Thiếu " + money(needCash) + " Ecoin" : "";
        return `<article class="lab-card lab-potion ${result?.buff_key === buff.key ? "lab-crafted" : ""}">
          <div class="lab-orb" style="--glow:${buff.color}">${icon(buffIcons[buff.key], 50)}</div>
          <h3>${esc(buff.name)}</h3>
          <span class="lab-tag ${buff.charges ? "done" : ""}">Đang có ${buff.charges}</span>
          <p>${esc(buff.effect)}</p>
          <strong>${icon("ecoin",20)} ${money(buff.cost_ecoin)} · Cần ${buff.min_iq} IQ</strong>
          <button class="lab-btn lab-craft-btn" data-key="${buff.key}" ${reason ? "disabled" : ""}>${reason || "Chế tạo"}</button>
        </article>`;
      }).join("")}</div>
      <div role="status" class="lab-note ${result ? result.success ? "lab-success" : "lab-error" : ""}">
        ${esc(result?.message || "Tự dùng một bùa mỗi loại khi vào trận bàn cờ chính thức. IQ là điều kiện chế tạo, bạn chỉ trả Ecoin.")}</div>`;
    body.querySelectorAll(".lab-craft-btn:enabled").forEach(btn => btn.onclick = async () => {
      if (panel.busy) return;
      panel.busy = true;
      btn.disabled = true;
      btn.textContent = "Đang chế tạo…";
      const result = await request("buffs/craft", { buff_key: btn.dataset.key });
      panel.busy = false;
      if (!result.success) return loadError(result);
      data.ecoin = result.new_ecoin;
      data.buffs.find(buff => buff.key === result.buff_key).charges = result.charges;
      render(result);
    });
  }
  async function loadError(result) {
    const latest = await request("buffs");
    if (!latest.success) return error(latest.message, load);
    data = latest;
    render(result);
  }
  await load();
}
