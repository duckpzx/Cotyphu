import { SERVER_URL } from "../../config.js";
import { getPlayerData, setPlayerData } from "../../server/utils/playerData.js";
import EcoinManager from "../../server/utils/ecoinManager.js";
import {
  escapeHtml as esc,
  formatShortNumber as fmtShort,
  getLvBadgeInfo,
  getGoldenStarUrl,
  LUCK_BOOK_URL,
} from "../../utils/tarotCardVisuals.js";

import { injectTarotUpgradeStylesOnce } from "./tarotUpgradeStyles.js";
import { tarotImagePath } from "../../utils/tarotLevel.js";

export async function openTarotUpgradeModal(scene, { onUpgradeSuccess } = {}) {
  if (scene._tarotModal) return;
  scene._tarotModal = true;
  injectTarotUpgradeStylesOnce();

  const pd = getPlayerData(scene);
  const userId = pd?.user?.id || pd?.user_id;

  const overlay = document.createElement("div");
  overlay.id = "tarot-upg-overlay";
  overlay.innerHTML = `
    <div class="tu-panel" role="dialog" aria-modal="true" aria-label="Nâng cấp thẻ bài">
      <button class="tu-close-btn" id="tuCloseBtn" title="Đóng"><img src="assets/ui/shared/close.png" alt="Đóng" /></button>
      <div class="tu-header">
        <h2>Nâng cấp thẻ bài</h2>
      </div>
      <div id="tuContent" style="padding:40px;text-align:center;font-weight:900;">Đang tải kho thẻ bài &amp; Sách Cổ May Mắn...</div>
    </div>
  `;

  const mountRoot = document.getElementById("root-game") || document.body;
  if (mountRoot === document.body) overlay.style.position = "fixed";
  mountRoot.appendChild(overlay);

  if (scene?.input) scene.input.enabled = false;
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "wheel"].forEach((ev) => {
    overlay.addEventListener(ev, (e) => e.stopPropagation());
  });

  let busy = false;
  let closed = false;
  let onKeyDown;
  let pendingCelebration;
  const close = () => {
    if (closed || (busy && scene.sys.isActive())) return;
    closed = true;
    if (onKeyDown) window.removeEventListener("keydown", onKeyDown);
    scene.events?.off("shutdown", close);
    overlay.remove();
    scene._tarotModal = false;
    if (pendingCelebration) onUpgradeSuccess?.(pendingCelebration);
    if (scene?.input) {
      setTimeout(() => {
        try { if (scene?.input && !document.getElementById("tarot-upg-overlay")) scene.input.enabled = true; } catch {}
      }, 60);
    }
  };
  scene.events?.once("shutdown", close);
  overlay.querySelector("#tuCloseBtn").addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });

  const contentEl = overlay.querySelector("#tuContent");

  let tarots = [], info = null;
  try {
    const [t, u] = await Promise.all([
      fetch(`${SERVER_URL}/tarots`).then(r => r.json()),
      fetch(`${SERVER_URL}/users/${userId}/tarots/upgrades`).then(r => r.json()),
    ]);
    tarots = t.data || [];
    info = u;
  } catch {}

  if (closed) return;
  if (!info?.success || !tarots.length) {
    contentEl.textContent = "Không tải được dữ liệu nâng cấp thẻ bài!";
    return;
  }

  let levels = info.levels || {};
  let pity = info.pity || {};
  let ecoin = Number(info.ecoin || 0);
  let books = Number(info.books || 0);
  const cfg = info.config || {};
  const baseRate = Number(cfg.base_rate || 5);
  const ecoinMaxRate = Number(cfg.ecoin_max_rate || 45);
  const baseCost = Number(cfg.base_cost || 10000);
  const highEcoinCost = Number(cfg.high_ecoin_cost || 80000);
  const bookBonus = Number(cfg.book_bonus || 20);
  const lv1Cd = cfg.lv1_cooldown || {};
  const lv2Cd = cfg.lv2_cooldown || {};

  const CARDS_PER_PAGE = 5;
  const totalPages = Math.max(1, Math.ceil(tarots.length / CARDS_PER_PAGE));

  // Mặc định ưu tiên chọn thẻ Lv1 đầu tiên nếu có (để thấy ngay nút nâng cấp), không thì thẻ đầu tiên
  const firstLv1 = tarots.find(t => (Number(levels[t.id]) || 1) < 2);
  let selectedId = firstLv1 ? firstLv1.id : tarots[0].id;
  let currentPage = Math.floor(Math.max(0, tarots.findIndex(t => t.id === selectedId)) / CARDS_PER_PAGE);
  let booksUsed = 0;
  let statusMsg = "";
  let statusColor = "#15803d";

  onKeyDown = (e) => {
    if (e.key === "Escape") close();
    else if (busy) return;
    else if (e.key === "ArrowLeft" && currentPage > 0) { currentPage--; render(); }
    else if (e.key === "ArrowRight" && currentPage < totalPages - 1) { currentPage++; render(); }
  };
  window.addEventListener("keydown", onKeyDown);

  const syncEcoin = (val) => {
    ecoin = Number(val || 0);
    if (pd?.user && getPlayerData(scene)?.user?.id === userId) {
      pd.user.ecoin = ecoin;
      setPlayerData(scene, pd);
      EcoinManager.set(scene, ecoin);
    }
  };

  const render = (effect = null, usingBooks = false) => {
    if (closed) return;
    const curTarot = tarots.find(t => t.id === selectedId) || tarots[0];
    const curLv = Number(levels[curTarot.id]) || 1;
    const isMax = curLv >= 2;
    const curPity = Number(pity[curTarot.id]) || 0;

    const ecoinBaseChance = Math.max(5, Math.min(ecoinMaxRate, baseRate + curPity));
    const maxNeeded = Math.max(0, Math.ceil((100 - ecoinBaseChance) / bookBonus));
    const maxUsable = isMax ? 0 : Math.min(books, maxNeeded, 10);
    if (booksUsed > maxUsable) booksUsed = maxUsable;

    const totalChance = isMax ? 100 : Math.min(100, ecoinBaseChance + booksUsed * bookBonus);
    const cd1 = lv1Cd[curTarot.id] ?? curTarot.cooldown_seconds ?? 5;
    const cd2 = lv2Cd[curTarot.id] ?? Math.max(1, cd1 - 2);
    const cardImgPath = tarotImagePath(curTarot.id, isMax ? 2 : 1, false, curTarot);

    const starUrl = getGoldenStarUrl();
    const lv1Info = getLvBadgeInfo(1, 104);
    const lv2Info = getLvBadgeInfo(2, 104);
    const pageCards = tarots.slice(currentPage * CARDS_PER_PAGE, (currentPage + 1) * CARDS_PER_PAGE);

    const focusedId = contentEl.contains(document.activeElement) ? document.activeElement.id : null;
    contentEl.removeAttribute("style");
    contentEl.innerHTML = `

      <div class="tu-top-row">

        <div class="tu-recessed tu-left-box">
          <h3>Sách Cổ May Mắn</h3>
          <div class="tu-book-slot" data-charging="${usingBooks}">
            <img src="${LUCK_BOOK_URL}" alt="" />
          </div>
          <div class="tu-book-summary"><span>Đang có <b>${books}</b></span><span>+${bookBonus}% mỗi quyển</span></div>
          <div class="tu-book-ctrl">
            <button type="button" class="tu-step-btn minus" id="tuBookMinus" aria-label="Giảm Sách Cổ" ${isMax || booksUsed <= 0 || busy ? "disabled" : ""}></button>
            <output class="tu-quantity" aria-live="polite"><strong>${booksUsed}</strong> sử dụng</output>
            <button type="button" class="tu-step-btn plus" id="tuBookPlus" aria-label="Tăng Sách Cổ" ${isMax || booksUsed >= maxUsable || busy ? "disabled" : ""}></button>
          </div>
          <p class="tu-book-hint">Có thể nhận từ Quiz 60s và quà Top Rank</p>
        </div>

        <div class="tu-center-col">
          <h3 class="tu-card-banner">${esc(curTarot.name)}</h3>
          <div class="tu-orb-stage" ${effect ? `data-phase="${effect}"` : ""}>
            <div class="tu-orb-shine" aria-hidden="true">
              <span></span><span></span><span></span><span></span><span></span>
            </div>
            <div class="tu-vfx-layer" id="tuVfxLayer" aria-hidden="true"></div>
            <div class="tu-orb-bezel" id="tuOrbBezel">
              <div class="tu-orb-core">
                <img class="tu-orb-card" src="${cardImgPath}" alt="${esc(curTarot.name)}" />
              </div>
            </div>
          </div>
          <span class="tu-level-plaque">${isMax ? "LV.2 · Tối đa" : "LV.1 → LV.2"}</span>
        </div>

        <div class="tu-recessed tu-right-box">
          <div class="tu-right-head">
            <h3>Nâng cấp</h3>
            <div class="tu-ecoin-pill" title="Số dư Ecoin hiện có">
              <img src="assets/ui/shared/coin.png" alt="Ecoin" />
              <span>${ecoin.toLocaleString("vi-VN")}</span>
            </div>
          </div>

          <div class="tu-stats-block">
            <div class="tu-stat-line">
              <span>Hồi chiêu</span>
              <span>${cd1} lượt → <span class="tu-stat-val-ok">${cd2} lượt</span></span>
            </div>
            <div class="tu-stat-line">
              <span>${isMax ? "Trạng thái" : "May mắn tích lũy"}</span>
              <span class="tu-stat-val-ok">${isMax ? "Đã đạt tối đa" : `+${curPity}%`}</span>
            </div>
          </div>

          <div class="tu-btn-stack">
            ${isMax ? `
              <p class="tu-max-note">Thẻ đã đạt cấp tối đa</p>
            ` : `
              <div class="tu-rate-head"><span>Tỷ lệ nâng cấp thường</span><strong>${totalChance}%</strong></div>
              <div class="tu-prog-track" aria-hidden="true"><div style="width:${totalChance}%"></div></div>
              <button type="button" class="tu-action-btn tu-btn-normal" id="tuUpgradeNormalBtn" ${busy || ecoin < baseCost ? "disabled" : ""}>
                <span>Nâng cấp thường</span>
                <span class="tu-price-pill"><img src="assets/ui/shared/coin.png" alt="" /> ${fmtShort(baseCost)}</span>
              </button>
              <button type="button" class="tu-action-btn tu-btn-sure" id="tuUpgradeSureBtn" ${busy || ecoin < highEcoinCost ? "disabled" : ""}>
                <span>Ecoin · ${ecoinMaxRate}%<small>Không dùng sách</small></span>
                <span class="tu-price-pill"><img src="assets/ui/shared/coin.png" alt="" /> ${fmtShort(highEcoinCost)}</span>
              </button>
            `}
            <div class="tu-result-msg" role="status" style="color:${statusColor}">${esc(statusMsg || (!isMax && ecoin < baseCost ? "Thiếu " + (baseCost - ecoin).toLocaleString("vi-VN") + " Ecoin để nâng cấp" : ""))}</div>
          </div>
        </div>
      </div>

      <div class="tu-dock-head"><h3>Bộ thẻ bài</h3>${totalPages > 1 ? `<span>Trang ${currentPage + 1}/${totalPages}</span>` : ""}</div>
      <div class="tu-dock">
        <button type="button" class="tu-page-arrow prev" id="tuPrevPage" aria-label="Trang trước" ${currentPage <= 0 ? "disabled" : ""}>
          <img src="assets/ui/shared/arrow.png" alt="Trước" />
        </button>

        <div class="tu-five-grid" id="tuFiveGrid">
          ${pageCards.map(t => {
            const lv = Number(levels[t.id]) || 1;
            const isSel = t.id === selectedId;
            const cd = lv >= 2 ? (lv2Cd[t.id] ?? 2) : (lv1Cd[t.id] ?? 5);
            const starCount = lv >= 2 ? 3 : 2;
            const lvInfo = lv >= 2 ? lv2Info : lv1Info;
            const starsHtml = Array.from({ length: starCount }, () => `<img class="tu-slot-star-img" src="${starUrl}" alt="" />`).join("");
            const img = tarotImagePath(t.id, lv, true, t);
            return `
              <button type="button" class="tu-slot ${lv >= 2 ? "lv2" : "lv1"} ${isSel ? "selected" : ""}" data-tid="${t.id}" aria-pressed="${isSel}" title="${esc(t.name)} (Lv.${lv} • ${cd} lượt)">
                <img src="${img}" alt="${esc(t.name)}" />
                <img class="tu-slot-lv-img" src="${lvInfo.url}" style="width:${lvInfo.w}px;height:${lvInfo.h}px;" alt="LV${lv}" />
                <span class="tu-slot-bar">
                  <span>${cd} lượt</span>
                  <span class="tu-slot-stars">${starsHtml}</span>
                </span>
              </button>
            `;
          }).join("")}
        </div>

        <button type="button" class="tu-page-arrow next" id="tuNextPage" aria-label="Trang sau" ${currentPage >= totalPages - 1 ? "disabled" : ""}>
          <img src="assets/ui/shared/arrow.png" alt="Sau" />
        </button>
      </div>

    `;
    if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });

    // Chọn thẻ trong khay 5 thẻ
    contentEl.querySelectorAll(".tu-slot").forEach(slot => {
      slot.addEventListener("click", () => {
        if (busy) return;
        selectedId = Number(slot.dataset.tid);
        booksUsed = 0;
        statusMsg = "";
        render();
      });
    });

    // Chuyển trang 5 thẻ/trang
    contentEl.querySelector("#tuPrevPage")?.addEventListener("click", () => {
      if (!busy && currentPage > 0) { currentPage--; render(); }
    });
    contentEl.querySelector("#tuNextPage")?.addEventListener("click", () => {
      if (!busy && currentPage < totalPages - 1) { currentPage++; render(); }
    });

    // Bind nút +/- Sách Cổ May Mắn
    contentEl.querySelector("#tuBookMinus")?.addEventListener("click", () => {
      if (!busy && booksUsed > 0) { booksUsed--; render(); }
    });
    contentEl.querySelector("#tuBookPlus")?.addEventListener("click", () => {
      if (!busy && booksUsed < maxUsable) { booksUsed++; render(); }
    });

    // Hiệu ứng Upgrade VFX
    const triggerUpgradeVfx = phase => {
      const bezel = contentEl.querySelector("#tuOrbBezel");
      const vfx = contentEl.querySelector("#tuVfxLayer");
      if (!vfx) return;
      const success = phase === "success" || phase === "critical";
      vfx.classList.add(`tu-vfx-${phase}`);
      const sigil = document.createElement("div");
      sigil.className = "tu-upgrade-sigil";
      vfx.appendChild(sigil);
      if (!success) return;
      bezel?.classList.add("bouncing");
      const rays = document.createElement("div");
      rays.className = "tu-starburst-rays";
      const ring = document.createElement("div");
      ring.className = "tu-flash-ring";
      vfx.appendChild(rays);
      vfx.appendChild(ring);

      const sparkColors = ["#fffaf0", "#ffe194", "#f8bf53", "#e3bdff", "#a78bfa"];
      const count = phase === "critical" ? 18 : 12;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const dist = 80 + Math.random() * 38;
        const sp = document.createElement("span");
        sp.className = "tu-spark";
        sp.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
        sp.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist)}px`);
        sp.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 240)}deg`);
        sp.style.setProperty("--sz", `${6 + Math.round(Math.random() * 9)}px`);
        sp.style.setProperty("--dur", `${(0.55 + Math.random() * 0.32).toFixed(2)}s`);
        sp.style.setProperty("--col", sparkColors[i % sparkColors.length]);
        vfx.appendChild(sp);
      }
      setTimeout(() => vfx.replaceChildren(), 920);
    };

    if (effect) triggerUpgradeVfx(effect);

    // Thực hiện nâng cấp
    const doUpgrade = async (highEcoinBoost = false) => {
      if (busy) return;
      busy = true;
      statusColor = "#b45309";
      statusMsg = "Đang truyền ma lực nâng cấp...";
      const booksToUse = highEcoinBoost ? 0 : booksUsed;
      render("charge", booksToUse > 0);
      const startedAt = performance.now();
      try {
        const r = await fetch(`${SERVER_URL}/users/${userId}/tarots/upgrade`, {
          method: "POST",
          signal: AbortSignal.timeout?.(15000),
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${pd.token}` },
          body: JSON.stringify({
            tarot_id: curTarot.id,
            books_used: booksToUse,
            high_ecoin_boost: highEcoinBoost,
          }),
        }).then(x => x.json());
        if (r?.success) {
          pd.user.tarot_levels = r.levels || levels;
          syncEcoin(r.ecoin);
          books = Number(r.books ?? books);
          levels = r.levels || levels;
          pity = r.pity || pity;
          booksUsed = 0;
          if (r.upgraded) {
            const celebration = { critical: Boolean(r.critical) };
            if (closed) onUpgradeSuccess?.(celebration);
            else if (!pendingCelebration?.critical) pendingCelebration = celebration;
            statusColor = "#15803d";
            statusMsg = r.critical
              ? `ĐẠI THÀNH CÔNG! Lên Lv.2 & hoàn ${Number(r.refund || 0).toLocaleString("vi-VN")} Ecoin!`
              : `NÂNG CẤP THÀNH CÔNG! ${curTarot.name} đã lên Lv.2!`;
          } else {
            statusColor = "#dc2626";
            const gainedPity = Math.max(0, (Number(pity[curTarot.id]) || 0) - curPity);
            statusMsg = gainedPity > 0
              ? `Nâng cấp thất bại · +${gainedPity}% may mắn tích lũy`
              : "Nâng cấp thất bại · May mắn đã tích lũy tối đa";
          }
          if (!closed && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            const remaining = 640 - (performance.now() - startedAt);
            if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
          }
          busy = false;
          render(r.upgraded ? (r.critical ? "critical" : "success") : "miss");
          return;
        } else {
          statusColor = "#b91c1c";
          statusMsg = r?.message || "Nâng cấp thất bại";
        }
      } catch {
        statusColor = "#b91c1c";
        statusMsg = "Lỗi kết nối máy chủ";
      }
      busy = false;
      render(false);
    };

    contentEl.querySelector("#tuUpgradeNormalBtn")?.addEventListener("click", () => doUpgrade(false));
    contentEl.querySelector("#tuUpgradeSureBtn")?.addEventListener("click", () => doUpgrade(true));
  };

  render();
}

