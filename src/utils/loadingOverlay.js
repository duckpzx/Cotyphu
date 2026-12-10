// d:\cotyphu\src\utils\loadingOverlay.js
// Hiệu ứng loading thống nhất toàn game: nền blur thật (backdrop-filter) + thanh xanh dương sọc chéo bóng 3D.

const STYLE_ID = "ctp-loading-overlay-styles";

function ensureLoadingStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes ctpLoadingStripes {
      from { background-position: 0 0; }
      to   { background-position: 25.4558px 0; }
    }

    .ctp-load-overlay {
      position: absolute;
      inset: 0;
      z-index: 9500;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: radial-gradient(
        circle at 50% 45%,
        rgba(12, 36, 66, 0.22) 0%,
        rgba(5, 16, 34, 0.54) 100%
      );
      backdrop-filter: blur(9px) brightness(0.78) saturate(1.08);
      -webkit-backdrop-filter: blur(9px) brightness(0.78) saturate(1.08);
      opacity: 0;
      transition: opacity 0.2s ease-out;
      pointer-events: auto;
      user-select: none;
      -webkit-user-select: none;
    }

    .ctp-load-overlay.is-visible {
      opacity: 1;
    }

    .ctp-load-overlay.is-hiding {
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.22s ease-in;
    }

    .ctp-load-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: min(320px, 78%);
      gap: 11px;
      transform: translateY(6px);
    }

    .ctp-load-track {
      position: relative;
      width: 100%;
      height: 18px;
      border-radius: 999px;
      background: linear-gradient(180deg, rgba(4, 22, 38, 0.86) 0%, rgba(10, 42, 66, 0.78) 100%);
      border: 1.5px solid rgba(132, 238, 255, 0.68);
      box-shadow:
        0 4px 18px rgba(0, 175, 228, 0.30),
        0 2px 6px rgba(0, 8, 20, 0.65),
        inset 0 2px 5px rgba(0, 10, 24, 0.82);
      overflow: hidden;
      padding: 1.5px;
      box-sizing: border-box;
    }

    .ctp-load-fill {
      position: relative;
      width: 0%;
      height: 100%;
      min-width: 0;
      border-radius: 999px;
      background: linear-gradient(
        180deg,
        #6ef6ff 0%,
        #18cceb 42%,
        #009ac8 78%,
        #007ba8 100%
      );
      box-shadow:
        0 0 12px rgba(66, 236, 255, 0.72),
        inset 0 1px 1px rgba(255, 255, 255, 0.78);
      overflow: hidden;
      will-change: width;
    }

    .ctp-load-fill::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background-image: repeating-linear-gradient(
        -45deg,
        rgba(255, 255, 255, 0.30) 0px,
        rgba(255, 255, 255, 0.30) 9px,
        rgba(0, 94, 138, 0.24) 9px,
        rgba(0, 94, 138, 0.24) 18px
      );
      background-size: 25.4558px 25.4558px;
      animation: ctpLoadingStripes 0.62s linear infinite;
    }

    .ctp-load-fill::after {
      content: "";
      position: absolute;
      top: 1px;
      left: 4px;
      right: 4px;
      height: 44%;
      border-radius: 999px;
      background: linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.68) 0%,
        rgba(255, 255, 255, 0.08) 100%
      );
      pointer-events: none;
    }

    .ctp-load-text {
      font-family: "Signika", "Segoe UI", sans-serif;
      font-size: 16.5px;
      font-weight: 700;
      letter-spacing: 0.2px;
      color: #ffffff;
      text-align: center;
      text-shadow:
        0 2px 6px rgba(0, 10, 26, 0.94),
        0 0 2px rgba(0, 0, 0, 0.88);
      white-space: nowrap;
    }
  `;
  document.head.appendChild(style);
}

export function createLoadingOverlay(scene, text = "Đang tải dữ liệu...") {
  ensureLoadingStyles();

  const labelBase = String(text || "Đang tải dữ liệu...").trimEnd();
  const mountHost =
    (typeof document !== "undefined" && document.getElementById("root-game")) ||
    (typeof document !== "undefined" && document.body) ||
    null;

  let overlayEl = null;
  let fillEl = null;
  let textEl = null;

  if (mountHost) {
    overlayEl = document.createElement("div");
    overlayEl.className = "ctp-load-overlay";
    if (mountHost === document.body) {
      overlayEl.style.position = "fixed";
    }

    const wrap = document.createElement("div");
    wrap.className = "ctp-load-wrap";

    const track = document.createElement("div");
    track.className = "ctp-load-track";

    fillEl = document.createElement("div");
    fillEl.className = "ctp-load-fill";
    track.appendChild(fillEl);

    textEl = document.createElement("div");
    textEl.className = "ctp-load-text";
    textEl.textContent = `${labelBase} 0%`;

    wrap.appendChild(track);
    wrap.appendChild(textEl);
    overlayEl.appendChild(wrap);
    mountHost.appendChild(overlayEl);

    // Trigger smooth fade-in on next frame
    requestAnimationFrame(() => {
      if (overlayEl && !isDestroyed) {
        overlayEl.classList.add("is-visible");
      }
    });
  }

  // ===== Loading tracking (chỉ tăng tiến, không bao giờ lùi %) =====
  let targetProgress = 0;
  let displayProgress = 0;
  let totalAssets = 0;
  let loadedAssets = 0;
  let hasExternalProgress = false;
  let lastRenderedPct = 0;
  let isDestroyed = false;
  let rafId = null;
  let finishRafId = null;
  let fallbackInterval = null;
  let removeTimer = null;

  const setTarget = (p) => {
    const clamped = Math.max(0, Math.min(Number(p) || 0, 0.99));
    if (clamped > targetProgress) {
      targetProgress = clamped;
    }
  };

  const renderProgress = (p, maxPct = 99) => {
    if (fillEl) {
      const pctWidth = Math.max(0, Math.min(100, p * 100));
      fillEl.style.width = `${pctWidth.toFixed(2)}%`;
    }
    const pct = Math.min(maxPct, Math.floor(p * 100));
    if (pct > lastRenderedPct) {
      lastRenderedPct = pct;
      if (textEl) textEl.textContent = `${labelBase} ${pct}%`;
    }
  };

  // Theo dõi Phaser Loader nếu có
  const originalStart = scene?.load?.start;
  if (scene?.load && typeof originalStart === "function") {
    scene.load.start = function (...args) {
      if (!isDestroyed && !hasExternalProgress) {
        totalAssets = Math.max(totalAssets, this.list?.size || 0);
      }
      return originalStart.apply(this, args);
    };
  }

  const onFileComplete = () => {
    if (!isDestroyed && !hasExternalProgress && totalAssets > 0) {
      loadedAssets++;
      setTarget(loadedAssets / totalAssets);
    }
  };
  scene?.load?.on("filecomplete", onFileComplete);

  // Fallback chỉ chạy khi chưa có progress thật và chưa biết totalAssets
  fallbackInterval = setInterval(() => {
    if (!isDestroyed && !hasExternalProgress && totalAssets === 0) {
      const remaining = 0.92 - targetProgress;
      if (remaining > 0.002) {
        setTarget(targetProgress + Math.max(0.004, remaining * 0.025));
      }
    }
  }, 80);

  // Nội suy mượt thanh tiến độ (~60fps độc lập với Phaser time scale)
  const tick = () => {
    if (isDestroyed) return;
    const diff = targetProgress - displayProgress;
    if (diff > 0.0005) {
      displayProgress += Math.max(0.0035, diff * 0.18);
      if (displayProgress > targetProgress) displayProgress = targetProgress;
    }
    renderProgress(displayProgress, 99);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  // ===== Cleanup listeners an toàn =====
  const cleanupListeners = () => {
    if (fallbackInterval) { clearInterval(fallbackInterval); fallbackInterval = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (finishRafId) { cancelAnimationFrame(finishRafId); finishRafId = null; }
    try { scene?.load?.off("filecomplete", onFileComplete); } catch (_) {}
    try {
      if (scene?.load && originalStart && scene.load.start !== originalStart) {
        scene.load.start = originalStart;
      }
    } catch (_) {}
    try { scene?.events?.off("shutdown", forceRemove); } catch (_) {}
    try { scene?.events?.off("destroy", forceRemove); } catch (_) {}
  };

  const removeDomNow = () => {
    if (removeTimer) { clearTimeout(removeTimer); removeTimer = null; }
    try { overlayEl?.remove(); } catch (_) {}
    overlayEl = null;
    fillEl = null;
    textEl = null;
  };

  const forceRemove = () => {
    isDestroyed = true;
    cleanupListeners();
    removeDomNow();
  };

  // Tự dọn sạch nếu scene chuyển đột ngột mà chưa gọi destroy()
  scene?.events?.once("shutdown", forceRemove);
  scene?.events?.once("destroy", forceRemove);

  // ===== Update manual (khóa tăng tiến + tắt fallback tranh chấp) =====
  const updateProgress = (p) => {
    if (!isDestroyed) {
      hasExternalProgress = true;
      setTarget(p);
    }
  };

  // ===== Destroy mượt lên 100% rồi fade out =====
  const destroy = (callback) => {
    if (isDestroyed) return;
    isDestroyed = true;
    cleanupListeners();

    const startP = displayProgress;
    const startTime = performance.now();
    const finishDur = 140;

    const finishTick = (now) => {
      const t = Math.min(1, (now - startTime) / finishDur);
      const eased = Math.sin((t * Math.PI) / 2); // Sine.easeOut
      const curP = startP + (1 - startP) * eased;
      renderProgress(curP, 100);

      if (t < 1) {
        finishRafId = requestAnimationFrame(finishTick);
      } else {
        if (fillEl) fillEl.style.width = "100%";
        if (textEl) textEl.textContent = `${labelBase} 100%`;
        if (overlayEl) {
          overlayEl.classList.remove("is-visible");
          overlayEl.classList.add("is-hiding");
        }
        removeTimer = setTimeout(() => {
          removeDomNow();
          if (callback) callback();
        }, 230);
      }
    };

    finishRafId = requestAnimationFrame(finishTick);
  };

  return {
    updateProgress,
    destroy,
  };
}
