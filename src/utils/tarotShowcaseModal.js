// =============================================================================
// src/utils/tarotShowcaseModal.js — Tarot Visual Showcase Modal Controller
// =============================================================================
import { tarotImagePath } from "./tarotLevel.js";
import { JELLY_PALETTES, getLvBadgeInfo, getGoldenStarUrl } from "./tarotCardVisuals.js";
import { ensureSharedModalTokens } from "./sharedModalTokens.js";
import { EFFECT_META, injectStyles } from "./tarotShowcaseData.js";
import { renderSimulationFrame } from "./tarotShowcaseCanvas.js";

const MODAL_ID = "tarotShowcaseModalOverlay";

export function closeTarotShowcaseModal() {
  const existing = document.getElementById(MODAL_ID);
  if (existing) {
    if (typeof existing._cleanup === "function") existing._cleanup();
    existing.remove();
  }
}

export function openTarotShowcaseModal({
  cards = [],
  activeCardId = null,
  diceIconUrl = null,
  starIconUrl = null,
  lvIcons = null,
  cardRatio = 0.68,
} = {}) {
  closeTarotShowcaseModal();
  if (!cards.length) return;
  ensureSharedModalTokens();
  injectStyles();

  const cardH = 144;
  const cardW = Math.max(88, Math.min(104, Math.round(cardH * (cardRatio || 0.68))));
  const resolvedStarUrl = starIconUrl || getGoldenStarUrl();
  const resolvedLvIcons = {
    1: lvIcons?.[1] || getLvBadgeInfo(1, cardW),
    2: lvIcons?.[2] || getLvBadgeInfo(2, cardW),
  };

  let currentIdx = Math.max(0, cards.findIndex((c) => Number(c.id) === Number(activeCardId)));
  let viewLevel = Number(cards[currentIdx]?.level) >= 2 ? 2 : 1;

  const overlay = document.createElement("div");
  overlay.id = MODAL_ID;
  overlay.style.setProperty("--ts-card-w", `${cardW}px`);
  overlay.style.setProperty("--ts-card-h", `${cardH}px`);
  overlay.innerHTML = `
    <div class="ts-panel" role="dialog" aria-modal="true">
      <button class="ts-close-btn" id="tsCloseBtn" title="Đóng">
        <img src="assets/ui/shared/close.png" alt="Đóng" />
      </button>

      <div class="ts-green-hdr">
        <span class="ts-green-title">Xem Hiệu Ứng Thẻ Bài</span>
      </div>

      <div class="ts-body">
        <!-- Cột trái: Khung xanh biển sâu lõm đồng bộ khung trang bị 2 thẻ bài -->
        <div class="ts-card-well-wrap">
          <div class="ts-card-well" id="tsCardWell">
            <div class="ts-card-grid" id="tsCardGrid"></div>
          </div>
        </div>

        <!-- Cột phải: Tiêu đề + Sân khấu lớn + 1 Khay lõm 3D gọn -->
        <div class="ts-right-col">
          <div class="ts-top-bar">
            <div class="ts-title-group">
              <div class="ts-card-name" id="tsCardName"></div>
              <span class="ts-jelly-badge" id="tsTypePill"><span></span></span>
            </div>
            <div class="ts-controls">
              <div class="ts-lv-switch">
                <button class="ts-lv-btn" id="tsLv1Btn" type="button">LV.1</button>
                <button class="ts-lv-btn" id="tsLv2Btn" type="button">LV.2</button>
              </div>
              <button class="ts-replay-btn" id="tsReplayBtn" type="button">
                <img class="ts-play-ic" src="assets/ui/shared/play.png" alt="" />
                <span>Phát lại</span>
              </button>
            </div>
          </div>

          <div class="ts-stage-frame">
            <canvas class="ts-stage-canvas" id="tsStageCanvas"></canvas>
            <div class="ts-phase-overlay" id="tsPhaseBar">
              <div class="ts-phase-step" data-step="0"></div>
              <div class="ts-phase-step" data-step="1"></div>
              <div class="ts-phase-step" data-step="2"></div>
            </div>
          </div>

          <div class="ts-info-tray">
            <div class="ts-info-col-left">
              <div class="ts-info-row">
                <span class="ts-orb green"></span>
                <div>
                  <div class="ts-lbl green">Cách kích hoạt</div>
                  <div class="ts-txt" id="tsTriggerText"></div>
                </div>
              </div>
              <div class="ts-info-row">
                <span class="ts-orb blue"></span>
                <div>
                  <div class="ts-lbl blue">Hiệu ứng trong trận</div>
                  <div class="ts-txt" id="tsEffectText"></div>
                </div>
              </div>
            </div>

            <div class="ts-info-col-right">
              <div class="ts-info-row">
                <span class="ts-orb amber"></span>
                <div>
                  <div class="ts-lbl amber">Mẹo chiến thuật</div>
                  <div class="ts-txt" id="tsTipText"></div>
                </div>
              </div>
              <div class="ts-cd-bar">
                <span class="ts-cd-now" id="tsCooldownNow"></span>
                <span class="ts-cd-up" id="tsCooldownCmp"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const mountRoot = document.getElementById("root-game") || document.body;
  if (mountRoot === document.body) overlay.style.position = "fixed";
  mountRoot.appendChild(overlay);

  const nameEl = overlay.querySelector("#tsCardName");
  const pillEl = overlay.querySelector("#tsTypePill");
  const lv1Btn = overlay.querySelector("#tsLv1Btn");
  const lv2Btn = overlay.querySelector("#tsLv2Btn");
  const replayBtn = overlay.querySelector("#tsReplayBtn");
  const cdNowEl = overlay.querySelector("#tsCooldownNow");
  const cdCmpEl = overlay.querySelector("#tsCooldownCmp");
  const triggerEl = overlay.querySelector("#tsTriggerText");
  const effectEl = overlay.querySelector("#tsEffectText");
  const tipEl = overlay.querySelector("#tsTipText");
  const gridEl = overlay.querySelector("#tsCardGrid");
  const canvas = overlay.querySelector("#tsStageCanvas");
  const phaseEls = Array.from(overlay.querySelectorAll(".ts-phase-step"));

  let loopStart = performance.now();
  let rafId = 0;

  function getCurrentCard() {
    return cards[currentIdx] || cards[0];
  }

  function renderCardGrid() {
    gridEl.innerHTML = cards
      .map((c, i) => {
        const isSel = i === currentIdx;
        const lv = isSel ? viewLevel : (Number(c.level) >= 2 ? 2 : 1);
        const cd1 = c.lv1_cooldown ?? c.cooldown_seconds ?? 0;
        const cd2 = c.lv2_cooldown ?? Math.max(1, cd1 - 2);
        const cd = lv >= 2 ? cd2 : cd1;
        const starCount = lv >= 2 ? 3 : 2;
        const starsHtml = resolvedStarUrl
          ? Array.from({ length: starCount }, () => `<img class="ts-bare-star-img" src="${resolvedStarUrl}" alt="" />`).join("")
          : "★".repeat(starCount);
        const lvInfo = resolvedLvIcons?.[lv >= 2 ? 2 : 1];
        const lvHtml = lvInfo?.url
          ? `<img class="ts-bare-lv-img" src="${lvInfo.url}" style="width:${lvInfo.w}px;height:${lvInfo.h}px;" alt="LV${lv}" />`
          : `<span class="ts-bare-lv"><span class="p">LV</span><span class="n">${lv}</span></span>`;
        return `
          <button class="ts-bare-card ${isSel ? "active" : ""}" data-idx="${i}" type="button" title="${c.name || `Thẻ ${c.id}`}">
            <img src="${tarotImagePath(c.id, lv, false, c)}" alt="${c.name || ""}" />
            ${lvHtml}
            <span class="ts-bare-foot">
              <span>${cd > 0 ? `${cd} lượt` : "Sẵn sàng"}</span>
              <span class="ts-bare-stars">${starsHtml}</span>
            </span>
          </button>
        `;
      })
      .join("");

    gridEl.querySelectorAll(".ts-bare-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentIdx = Number(btn.dataset.idx);
        viewLevel = Number(cards[currentIdx]?.level) >= 2 ? 2 : 1;
        renderCardDetails(false);
      });
    });
  }

  function renderCardDetails(scrollActive = false) {
    const card = getCurrentCard();
    const meta = EFFECT_META[card.effect_type] || {
      badge: "Thẻ bài Tarot",
      palette: "purple",
      trigger: "Kích hoạt trong lượt của bạn.",
      tip: "Canh thời điểm thích hợp để tạo lợi thế lớn nhất.",
      phases: ["Kích hoạt", "Hiệu ứng", "Kết quả"],
    };

    const pal = JELLY_PALETTES[meta.palette] || JELLY_PALETTES.amber;
    nameEl.textContent = card.name || `Thẻ #${card.id}`;
    const pillSpan = pillEl.querySelector("span") || pillEl;
    pillSpan.textContent = meta.badge;
    pillEl.style.setProperty("--jb-top", pal.top);
    pillEl.style.setProperty("--jb-mid", pal.mid);
    pillEl.style.setProperty("--jb-bot", pal.bot);
    pillEl.style.setProperty("--jb-glow", pal.glowBot);
    pillEl.style.setProperty("--jb-lip", pal.lip);
    pillEl.style.setProperty("--jb-border", pal.border);
    pillEl.style.setProperty("--jb-stroke", pal.stroke);

    lv1Btn.classList.toggle("active", viewLevel === 1);
    lv2Btn.classList.toggle("active", viewLevel === 2);

    const cdLv1 = card.lv1_cooldown ?? card.cooldown_seconds ?? 0;
    const cdLv2 = card.lv2_cooldown ?? Math.max(1, cdLv1 - 2);
    const activeCd = viewLevel >= 2 ? cdLv2 : cdLv1;
    const diceHtml = diceIconUrl
      ? `<img class="ts-cd-dice-ic" src="${diceIconUrl}" alt="" />`
      : "🎲";
    cdNowEl.innerHTML = `${diceHtml}<span>${activeCd > 0 ? `Hồi chiêu: ${activeCd} lượt` : "Dùng ngay"}</span>`;
    cdCmpEl.textContent = cdLv1 > 0 && cdLv1 !== cdLv2 ? `LV.1 (${cdLv1}) → LV.2 (${cdLv2})` : `Cấp ${viewLevel}`;

    triggerEl.textContent = meta.trigger;
    effectEl.textContent = card.effect || card.description || "Chưa có mô tả";
    tipEl.textContent = meta.tip;

    meta.phases.forEach((label, idx) => {
      if (phaseEls[idx]) phaseEls[idx].textContent = `${idx + 1}. ${label}`;
    });

    renderCardGrid();
    if (scrollActive) {
      const activeBtn = gridEl.querySelector(".ts-bare-card.active");
      activeBtn?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    }

    loopStart = performance.now();
  }

  lv1Btn.addEventListener("click", () => {
    viewLevel = 1;
    renderCardDetails(false);
  });
  lv2Btn.addEventListener("click", () => {
    viewLevel = 2;
    renderCardDetails(false);
  });
  replayBtn.addEventListener("click", () => {
    loopStart = performance.now();
  });

  const onKeyDown = (e) => {
    if (e.key === "Escape") closeTarotShowcaseModal();
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      currentIdx = (currentIdx + 1) % cards.length;
      viewLevel = Number(cards[currentIdx]?.level) >= 2 ? 2 : 1;
      renderCardDetails(true);
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      currentIdx = (currentIdx - 1 + cards.length) % cards.length;
      viewLevel = Number(cards[currentIdx]?.level) >= 2 ? 2 : 1;
      renderCardDetails(true);
    }
  };
  window.addEventListener("keydown", onKeyDown);

  overlay.querySelector("#tsCloseBtn").addEventListener("click", closeTarotShowcaseModal);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeTarotShowcaseModal();
  });

  const LOOP_MS = 3600;
  function tick(now) {
    if (!document.body.contains(overlay)) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(320, Math.round(rect.width || 560));
    const H = Math.max(180, Math.round(rect.height || 240));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);

    const elapsedMs = now - loopStart;
    const p = (elapsedMs % LOOP_MS) / LOOP_MS;
    const activePhase = p < 0.33 ? 0 : p < 0.66 ? 1 : 2;
    phaseEls.forEach((el, idx) => el.classList.toggle("active", idx === activePhase));

    renderSimulationFrame(ctx, W, H, getCurrentCard().effect_type, p, elapsedMs / 1000);
    ctx.restore();

    rafId = requestAnimationFrame(tick);
  }

  overlay._cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("keydown", onKeyDown);
  };

  renderCardDetails(true);
  rafId = requestAnimationFrame(tick);
}

