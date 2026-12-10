/**
 * TarotUpgradeModal — Giao diện Nâng Cấp Thẻ Bài (Mẫu 4 — 2 Tầng Tinh Gọn):
 *  - Khung FriendPanel kem lanh (gắn trong #root-game) + Thanh tiêu đề xanh lá caro + nút close.png
 *  - Tầng trên (3 khối cân xứng trên nền kem):
 *      Trái : Khay lõm 3D Sách Cổ May Mắn (Tỷ lệ %, thanh tiến trình, nút [-] [+] plus_minus.png, Có/Dùng)
 *      Giữa : Đài Vòng Tròn Hoàng Kim 3D đứng nổi trực tiếp trên nền kem (không đóng hộp thừa) + VFX nâng cấp
 *      Phải : Khay lõm 3D Thông tin thẻ (Tên, Ecoin, Hồi chiêu Lv1 -> Lv2) + 2 nút Candy 3D Nâng cấp
 *  - Tầng dưới: 1 Khay xanh biển sâu đồng bộ TarotScene hiển thị trọn vẹn đúng 5 thẻ/trang + 2 mũi tên ◀ ▶
 */
import { SERVER_URL } from "../../config.js";
import { getPlayerData, setPlayerData } from "../../server/utils/playerData.js";
import EcoinManager from "../../server/utils/ecoinManager.js";
import {
  escapeHtml as esc,
  formatShortNumber as fmtShort,
  getLvBadgeInfo,
  getGoldenStarUrl,
} from "../../utils/tarotCardVisuals.js";
import { ensureSharedModalTokens } from "../../utils/sharedModalTokens.js";

import { injectTarotUpgradeStylesOnce } from "./tarotUpgradeStyles.js";

export async function openTarotUpgradeModal(scene) {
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
      <div class="tu-green-hdr">
        <span class="tu-green-title">Nâng Cấp Thẻ Bài</span>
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

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener("keydown", onKeyDown);
    overlay.remove();
    scene._tarotModal = false;
    if (scene?.input) {
      setTimeout(() => {
        try { if (scene?.input && !document.getElementById("tarot-upg-overlay")) scene.input.enabled = true; } catch {}
      }, 60);
    }
  };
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
  const pityStep = Number(cfg.pity_step || 5);
  const lv1Cd = cfg.lv1_cooldown || {};
  const lv2Cd = cfg.lv2_cooldown || {};

  const CARDS_PER_PAGE = 5;
  const totalPages = Math.max(1, Math.ceil(tarots.length / CARDS_PER_PAGE));

  // Mặc định ưu tiên chọn thẻ Lv1 đầu tiên nếu có (để thấy ngay nút nâng cấp), không thì thẻ đầu tiên
  const firstLv1 = tarots.find(t => (Number(levels[t.id]) || 1) < 2);
  let selectedId = firstLv1 ? firstLv1.id : tarots[0].id;
  let currentPage = Math.floor(Math.max(0, tarots.findIndex(t => t.id === selectedId)) / CARDS_PER_PAGE);
  let booksUsed = 0;
  let busy = false;
  let statusMsg = "";
  let statusColor = "#15803d";

  const onKeyDown = (e) => {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft" && currentPage > 0) { currentPage--; render(); }
    else if (e.key === "ArrowRight" && currentPage < totalPages - 1) { currentPage++; render(); }
  };
  window.addEventListener("keydown", onKeyDown);

  const syncEcoin = (val) => {
    ecoin = Number(val || 0);
    if (pd?.user) {
      pd.user.ecoin = ecoin;
      setPlayerData(scene, pd);
    }
    try { EcoinManager.set(scene, ecoin); } catch {}
  };

  const render = (shakeOrb = false) => {
    const curTarot = tarots.find(t => t.id === selectedId) || tarots[0];
    const curLv = Number(levels[curTarot.id]) || 1;
    const isMax = curLv >= 2;
    const curPity = Number(pity[curTarot.id]) || 0;

    const ecoinBaseChance = Math.max(5, Math.min(ecoinMaxRate, baseRate + curPity));
    const maxNeeded = Math.max(0, Math.ceil((100 - ecoinBaseChance) / bookBonus));
    const maxUsable = isMax ? 0 : Math.min(books, maxNeeded);
    if (booksUsed > maxUsable) booksUsed = maxUsable;

    const totalChance = isMax ? 100 : Math.min(100, ecoinBaseChance + booksUsed * bookBonus);
    const cd1 = lv1Cd[curTarot.id] ?? curTarot.cooldown_seconds ?? 5;
    const cd2 = lv2Cd[curTarot.id] ?? Math.max(1, cd1 - 2);
    const cardImgPath = isMax
      ? `assets/gameplay/tarot/lv2/resize/card_${curTarot.id}.png`
      : `assets/gameplay/tarot/lv1/resize/card_${curTarot.id}.png`;

    const starUrl = getGoldenStarUrl();
    const lv1Info = getLvBadgeInfo(1, 104);
    const lv2Info = getLvBadgeInfo(2, 104);
    const pageCards = tarots.slice(currentPage * CARDS_PER_PAGE, (currentPage + 1) * CARDS_PER_PAGE);

    contentEl.style.padding = "15px 18px 14px";
    contentEl.style.textAlign = "left";
    contentEl.innerHTML = `
      <!-- TẦNG TRÊN: 3 KHỐI CÂN XỨNG -->
      <div class="tu-top-row">
        <!-- TRÁI: Khay Sách Cổ May Mắn & Tỷ lệ -->
        <div class="tu-recessed tu-left-box">
          <div>
            <div class="tu-rate-head">
              <span class="tu-rate-label">Tỷ lệ thành công</span>
              <span class="tu-rate-val ${isMax ? "max" : ""}">${isMax ? "MAX" : `${totalChance}%`}</span>
            </div>
            <div class="tu-prog-track" style="margin-top:6px;">
              <div class="tu-prog-fill ${isMax ? "max" : ""}" style="width:${totalChance}%"></div>
            </div>
          </div>

          <div class="tu-book-ctrl">
            <button type="button" class="tu-step-btn minus" id="tuBookMinus" aria-label="Giảm Sách Cổ" ${isMax || booksUsed <= 0 || busy ? "disabled" : ""}></button>
            <div class="tu-book-slot" title="Sách Cổ May Mắn (+${bookBonus}% tỷ lệ mỗi quyển)">
              <img src="assets/gameplay/books/15.png" alt="Sách Cổ May Mắn" />
            </div>
            <button type="button" class="tu-step-btn plus" id="tuBookPlus" aria-label="Tăng Sách Cổ" ${isMax || booksUsed >= maxUsable || busy ? "disabled" : ""}></button>
          </div>

          <div class="tu-book-summary">
            <span>Sách có: <b style="color:#7c3aed">${books}</b></span>
            <span>Dùng: <b style="color:#15803d">${isMax ? 0 : booksUsed} (+${isMax ? 0 : booksUsed * bookBonus}%)</b></span>
          </div>

          <div class="tu-book-hint">
            Rơi ngẫu nhiên từ <b>Quiz 60s &amp; Quà Top Rank</b>
          </div>
        </div>

        <!-- GIỮA: Đài Vòng Tròn Hoàng Kim đứng nổi trực tiếp trên nền kem -->
        <div class="tu-center-col">
          <div class="tu-center-halo"></div>
          <div class="tu-orb-stage">
            <div class="tu-vfx-layer" id="tuVfxLayer"></div>
            <div class="tu-orb-bezel" id="tuOrbBezel">
              <div class="tu-orb-core">
                <span class="tu-idle-star" style="top:14%;left:22%;--dur:2.1s;--del:0s">✦</span>
                <span class="tu-idle-star" style="top:20%;right:18%;--dur:2.5s;--del:0.5s">✦</span>
                <span class="tu-idle-star" style="top:48%;left:10%;--dur:1.9s;--del:0.9s;font-size:9px">✦</span>
                <span class="tu-idle-star" style="top:54%;right:11%;--dur:2.4s;--del:0.3s;font-size:10px">✦</span>
                <span class="tu-idle-star" style="bottom:22%;left:20%;--dur:2.7s;--del:1.1s;font-size:9px">✦</span>
                <span class="tu-idle-star" style="bottom:26%;right:22%;--dur:2.0s;--del:0.7s">✦</span>
                <img class="tu-orb-card" src="${cardImgPath}" alt="${esc(curTarot.name)}" />
              </div>
            </div>
          </div>
          <span class="tu-jb ${isMax ? "gold" : "purple"} tu-orb-badge">
            <span>${isMax ? "MAX LV.2" : "LV.1 → LV.2"}</span>
          </span>
        </div>

        <!-- PHẢI: Thông tin thẻ + Ecoin + 2 nút Candy 3D -->
        <div class="tu-recessed tu-right-box">
          <div class="tu-right-head">
            <div class="tu-card-name" title="${esc(curTarot.name)}">${esc(curTarot.name)}</div>
            <div class="tu-ecoin-pill" title="Số dư Ecoin hiện có">
              <img src="assets/ui/shared/coin.png" alt="Ecoin" />
              <span>${ecoin.toLocaleString("vi-VN")}</span>
            </div>
          </div>

          <div class="tu-stats-block">
            <div class="tu-stat-line">
              <span class="tu-stat-left"><span class="tu-orb-dot blue"></span> Hồi chiêu</span>
              <span>${cd1} lượt → <span class="tu-stat-val-ok">${cd2} lượt</span></span>
            </div>
            <div class="tu-stat-line">
              <span class="tu-stat-left"><span class="tu-orb-dot green"></span> ${isMax ? "Trạng thái" : "Tích lũy"}</span>
              <span class="tu-stat-val-ok">${isMax ? "Đã đạt tối đa" : `+${curPity}% may mắn`}</span>
            </div>
          </div>

          <div class="tu-btn-stack">
            ${isMax ? `
              <button type="button" class="tu-action-btn tu-btn-max" disabled>
                <span>ĐÃ ĐẠT CẤP TỐI ĐA LV.2</span>
              </button>
            ` : `
              <button type="button" class="tu-action-btn tu-btn-normal" id="tuUpgradeNormalBtn" ${busy ? "disabled" : ""}>
                <span>Nâng cấp (${totalChance}%)</span>
                <span class="tu-price-pill"><img src="assets/ui/shared/coin.png" alt="" /> ${fmtShort(baseCost)}</span>
              </button>
              <button type="button" class="tu-action-btn tu-btn-sure" id="tuUpgradeSureBtn" ${busy ? "disabled" : ""}>
                <span>Dùng Ecoin (${ecoinMaxRate}%)</span>
                <span class="tu-price-pill"><img src="assets/ui/shared/coin.png" alt="" /> ${fmtShort(highEcoinCost)}</span>
              </button>
            `}
            ${statusMsg ? `<div class="tu-result-msg" style="color:${statusColor}">${esc(statusMsg)}</div>` : ""}
          </div>
        </div>
      </div>

      <!-- TẦNG DƯỚI: 1 KHAY XANH BIỂN SÂU DUY NHẤT CHỨA TRỌN 5 THẺ / TRANG -->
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
            const img = lv >= 2
              ? `assets/gameplay/tarot/lv2/resize/card_${t.id}.png`
              : `assets/gameplay/tarot/lv1/resize/card_${t.id}.png`;
            return `
              <button type="button" class="tu-slot ${lv >= 2 ? "lv2" : "lv1"} ${isSel ? "selected" : ""}" data-tid="${t.id}" title="${esc(t.name)} (Lv.${lv} • ${cd} lượt)">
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

      ${totalPages > 1 ? `
        <div class="tu-page-dots">
          ${Array.from({ length: totalPages }, (_, pi) => `<button type="button" class="tu-dot ${pi === currentPage ? "active" : ""}" data-page="${pi}" aria-label="Trang ${pi + 1}"></button>`).join("")}
        </div>
      ` : ""}
    `;

    // Chọn thẻ trong khay 5 thẻ
    contentEl.querySelectorAll(".tu-slot").forEach(slot => {
      slot.addEventListener("click", () => {
        selectedId = Number(slot.dataset.tid);
        booksUsed = 0;
        statusMsg = "";
        render();
      });
    });

    // Chuyển trang 5 thẻ/trang
    contentEl.querySelector("#tuPrevPage")?.addEventListener("click", () => {
      if (currentPage > 0) { currentPage--; render(); }
    });
    contentEl.querySelector("#tuNextPage")?.addEventListener("click", () => {
      if (currentPage < totalPages - 1) { currentPage++; render(); }
    });
    contentEl.querySelectorAll(".tu-dot").forEach(dot => {
      dot.addEventListener("click", () => {
        currentPage = Number(dot.dataset.page);
        render();
      });
    });

    // Bind nút +/- Sách Cổ May Mắn
    contentEl.querySelector("#tuBookMinus")?.addEventListener("click", () => {
      if (booksUsed > 0) { booksUsed--; render(); }
    });
    contentEl.querySelector("#tuBookPlus")?.addEventListener("click", () => {
      if (booksUsed < maxUsable) { booksUsed++; render(); }
    });

    // Hiệu ứng Upgrade VFX
    const triggerUpgradeVfx = (isSuccess = true) => {
      const bezel = contentEl.querySelector("#tuOrbBezel");
      const vfx = contentEl.querySelector("#tuVfxLayer");
      if (bezel) {
        bezel.classList.remove("bouncing");
        void bezel.offsetWidth;
        bezel.classList.add("bouncing");
      }
      if (!vfx) return;
      vfx.innerHTML = "";
      const rays = document.createElement("div");
      rays.className = "tu-starburst-rays";
      const ring = document.createElement("div");
      ring.className = "tu-flash-ring";
      vfx.appendChild(rays);
      vfx.appendChild(ring);

      const sparkColors = isSuccess
        ? ["#ffffff", "#fff7b2", "#fde047", "#7dd3fc", "#facc15"]
        : ["#ffffff", "#fca5a5", "#fb923c", "#fde047"];
      const sparkChars = ["✦", "✧", "★", "•"];
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const dist = 105 + Math.random() * 80;
        const sp = document.createElement("span");
        sp.className = "tu-spark";
        sp.textContent = sparkChars[i % sparkChars.length];
        sp.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
        sp.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist)}px`);
        sp.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 240)}deg`);
        sp.style.setProperty("--sz", `${12 + Math.round(Math.random() * 12)}px`);
        sp.style.setProperty("--dur", `${(0.55 + Math.random() * 0.32).toFixed(2)}s`);
        sp.style.setProperty("--col", sparkColors[i % sparkColors.length]);
        vfx.appendChild(sp);
      }
      setTimeout(() => { if (vfx) vfx.innerHTML = ""; }, 920);
    };

    if (shakeOrb) triggerUpgradeVfx(true);

    // Thực hiện nâng cấp
    const doUpgrade = async (highEcoinBoost = false) => {
      if (busy) return;
      busy = true;
      statusColor = "#b45309";
      statusMsg = "Đang truyền ma lực nâng cấp...";
      triggerUpgradeVfx(true);
      await new Promise(res => setTimeout(res, 260));
      try {
        const r = await fetch(`${SERVER_URL}/users/${userId}/tarots/upgrade`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tarot_id: curTarot.id,
            books_used: highEcoinBoost ? 0 : booksUsed,
            high_ecoin_boost: highEcoinBoost,
          }),
        }).then(x => x.json());
        if (r?.success) {
          syncEcoin(r.ecoin);
          books = Number(r.books ?? books);
          levels = r.levels || levels;
          pity = r.pity || pity;
          booksUsed = 0;
          if (r.upgraded) {
            statusColor = "#15803d";
            statusMsg = r.critical
              ? `ĐẠI THÀNH CÔNG! Lên Lv.2 & hoàn ${Number(r.refund || 0).toLocaleString("vi-VN")} Ecoin!`
              : `NÂNG CẤP THÀNH CÔNG! ${curTarot.name} đã lên Lv.2!`;
          } else {
            statusColor = "#dc2626";
            statusMsg = `Thất bại (${r.chance}%) • +${pityStep}% tích lũy!`;
          }
          busy = false;
          render(Boolean(r.upgraded));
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

