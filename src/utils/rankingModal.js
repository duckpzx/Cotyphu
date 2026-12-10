/**
 * Modal Bảng Xếp Hạng Chi Tiết (Top 20), Soi Hồ Sơ Đối Thủ (Kết bạn + Thả Tim + Tarot tủ),
 * và Quà Mốc Rank (Thương Gia / Triệu Phú / Tỷ Phú / Huyền Thoại).
 * Giao diện giấy kem vàng đồng bộ 100% với game Cờ Tỷ Phú, chặn click xuyên xuống Phaser.
 */

const TAB_META = {
  season:  { title: "CAO THỦ MÙA GIẢI",     accent: "#d97706", badgeBg: "linear-gradient(135deg,#ffb829,#e07808)", badgeTxt: "#ffffff" },
  wealth:  { title: "ĐẠI GIA TỶ PHÚ",       accent: "#15803d", badgeBg: "linear-gradient(135deg,#5fd424,#249610)", badgeTxt: "#ffffff" },
  scholar: { title: "TRẠNG NGUYÊN TRÍ TUỆ", accent: "#0d72c9", badgeBg: "linear-gradient(135deg,#32b8f5,#0d72c9)", badgeTxt: "#ffffff" },
  streak:  { title: "CHUỖI THẮNG BẤT BẠI",  accent: "#c62020", badgeBg: "linear-gradient(135deg,#f45b50,#c62020)", badgeTxt: "#ffffff" },
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getToken(scene) {
  if (scene?.player?.token) return scene.player.token;
  try {
    const reg = scene?.registry?.get?.("playerData");
    if (reg?.token) return reg.token;
  } catch {}
  try {
    const pd = JSON.parse(localStorage.getItem("playerData") || "null");
    if (pd?.token) return pd.token;
  } catch {}
  return localStorage.getItem("token") || "";
}

function lockPhaserInput(scene, overlay) {
  if (scene?.input) scene.input.enabled = false;
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "wheel"].forEach((ev) => {
    overlay.addEventListener(ev, (e) => e.stopPropagation());
  });
  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;
    overlay.remove();
    if (scene?.input) {
      setTimeout(() => {
        try {
          if (scene?.input && !document.querySelector(".rk-overlay")) {
            scene.input.enabled = true;
          }
        } catch {}
      }, 60);
    }
  };
}

function mountRankingOverlay(overlay) {
  const host = document.getElementById("root-game") || document.body;
  if (host === document.body) overlay.style.position = "fixed";
  host.appendChild(overlay);
}

function injectRankingModalStylesOnce() {
  const old = document.getElementById("ranking-modal-styles");
  if (old) old.remove();
  const st = document.createElement("style");
  st.id = "ranking-modal-styles";
  st.textContent = `
    .rk-overlay {
      position: absolute; inset: 0; z-index: 9800;
      background: rgba(0, 0, 0, 0.46);
      display: flex; align-items: center; justify-content: center;
      font-family: 'Signika', 'Segoe UI', system-ui, sans-serif;
      padding: 26px 16px 18px; box-sizing: border-box;
      animation: rkFade 0.18s ease-out;
    }
    @keyframes rkFade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes rkPop  { from { transform: scale(0.94) translateY(6px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }

    .rk-panel {
      position: relative;
      width: 780px; max-width: 94%;
      height: 520px; max-height: 90%;
      display: flex; flex-direction: column;
      background:
        repeating-linear-gradient(45deg, rgba(186, 160, 116, 0.045) 0px, rgba(186, 160, 116, 0.045) 1px, transparent 1px, transparent 8px),
        repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.06) 0px, rgba(255, 255, 255, 0.06) 1px, transparent 1px, transparent 8px),
        linear-gradient(180deg, #fcf4dc 0%, #f5e6be 58%, #ebd397 100%);
      border: 3px solid #ffffff;
      border-radius: 20px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.44), 0 0 0 1.8px rgba(154, 106, 26, 0.42);
      padding: 30px 22px 20px;
      box-sizing: border-box;
      color: #4a2400;
      animation: rkPop 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .rk-panel.compact { width: 640px; height: auto; max-height: 88%; }
    .rk-panel::before {
      content: ""; position: absolute; inset: 8px;
      border: 1.35px dashed rgba(154, 120, 62, 0.52);
      border-radius: 13px; pointer-events: none;
    }
    .rk-header-pill {
      position: absolute; top: -24px; left: 50%; transform: translateX(-50%);
      min-width: 280px; height: 44px; padding: 0 30px;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      overflow: hidden;
      background: linear-gradient(180deg, #19d4e6 0%, #09b3c4 52%, #00899c 100%);
      border: 2px solid #cfa346; border-radius: 16px 16px 6px 6px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3), inset 0 2px 2px rgba(255, 255, 255, 0.78);
      font-size: 18px; font-weight: 800; letter-spacing: 0.5px; color: #03424a;
      text-shadow: 0 0 2px rgba(185, 252, 255, 0.9), 0 1px 0 rgba(210, 255, 255, 0.75);
      white-space: nowrap;
    }
    .rk-header-pill::after {
      content: ""; position: absolute; top: 2px; left: 6px; right: 6px; height: 50%;
      border-radius: 12px 12px 50% 50% / 10px 10px 100% 100%;
      background: linear-gradient(180deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0) 100%);
      pointer-events: none;
    }
    .rk-close-btn {
      position: absolute; top: -15px; right: -15px;
      width: 44px; height: 44px; padding: 0; border: none; background: transparent;
      cursor: pointer; z-index: 6; transition: transform 0.14s ease;
    }
    .rk-close-btn img { width: 44px; height: 44px; display: block; }
    .rk-close-btn:hover { transform: scale(1.1) rotate(6deg); }

    .rk-list {
      flex: 1; min-height: 0; overflow-y: auto; position: relative; z-index: 2;
      background: transparent; border: none;
      padding: 4px 4px 2px; display: flex; flex-direction: column; gap: 7px;
    }
    .rk-list::-webkit-scrollbar { width: 7px; }
    .rk-list::-webkit-scrollbar-thumb { background: #c9a152; border-radius: 99px; }

    .rk-row {
      display: flex; align-items: center; gap: 11px;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 26%, #f4e8ca 72%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.48); border-radius: 12px;
      padding: 8px 12px; cursor: pointer;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.18), 0 1.5px 0 rgba(255, 252, 240, 0.78);
      transition: transform 0.12s, border-color 0.12s, filter 0.12s;
    }
    .rk-row:hover { border-color: #1c85d6; filter: brightness(1.03); transform: translateY(-1px); }
    .rk-row.top1 { border-color: rgba(217, 138, 22, 0.72); }
    .rk-row.top2 { border-color: rgba(147, 82, 214, 0.55); }
    .rk-row.top3 { border-color: rgba(28, 133, 214, 0.55); }
    .rk-row.is-me { box-shadow: 0 0 0 2px rgba(28, 133, 214, 0.42), inset 0 2px 4px rgba(132, 96, 44, 0.16); }

    .rk-pos {
      width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 14px; color: #5c3104;
      background: linear-gradient(180deg, #fffdf5 0%, #f1dfb4 100%);
      border: 1px solid #c9a255;
    }
    .rk-row.top1 .rk-pos { background: linear-gradient(135deg, #ffb829, #e07808); color: #ffffff; border: none; }
    .rk-row.top2 .rk-pos { background: linear-gradient(135deg, #b86ef8, #7c3aed); color: #ffffff; border: none; }
    .rk-row.top3 .rk-pos { background: linear-gradient(135deg, #32b8f5, #0d72c9); color: #ffffff; border: none; }

    .rk-avatar {
      width: 44px; height: 44px; flex-shrink: 0;
      object-fit: contain; border: none; background: transparent;
      filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.22));
    }
    .rk-info { flex: 1; min-width: 0; }
    .rk-name-line { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .rk-name { font-size: 14.5px; font-weight: 900; color: #3d1f02; }
    .rk-title-tag {
      font-size: 10.5px; font-weight: 800; padding: 2.5px 9px; border-radius: 999px;
      border: none; text-shadow: 0 1px 1px rgba(0,0,0,0.18);
    }
    .rk-sub { font-size: 12px; color: #78501c; margin-top: 2px; }

    .rk-score-col { text-align: right; flex-shrink: 0; }
    .rk-primary { font-size: 14.5px; font-weight: 900; color: #8c4a06; }
    .rk-kudos-btn {
      margin-top: 3px; border: 1.2px solid #e879a8; background: #fff5f8; color: #be185d;
      font-family: inherit; font-size: 11.5px; font-weight: 800;
      padding: 3px 9px; border-radius: 999px; cursor: pointer;
      transition: transform 0.12s, background 0.12s;
    }
    .rk-kudos-btn:hover { background: #fce7f3; transform: scale(1.06); }
    .rk-kudos-btn:disabled { opacity: 0.6; cursor: default; transform: none; }

    .rk-footer {
      margin-top: 10px; position: relative; z-index: 2;
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 28%, #f4e8ca 74%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.5); border-radius: 12px;
      padding: 8px 13px; font-size: 12.5px; font-weight: 800; color: #4a2400;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.18), 0 1.5px 0 rgba(255, 252, 240, 0.78);
    }

    /* Profile Modal — rãnh lõm CSKH */
    .rk-prof-head {
      display: flex; align-items: center; gap: 14px;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 26%, #f4e8ca 72%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.5); border-radius: 14px;
      padding: 12px 15px; margin-bottom: 10px; position: relative; z-index: 2;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.18), 0 1.5px 0 rgba(255, 252, 240, 0.78);
    }
    .rk-prof-av {
      width: 74px; height: 74px; object-fit: contain;
      border: none; background: transparent; flex-shrink: 0;
      filter: drop-shadow(0 4px 8px rgba(80, 48, 0, 0.28));
    }
    .rk-stat-grid {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;
      margin-bottom: 10px; position: relative; z-index: 2;
    }
    .rk-stat-card {
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 28%, #f4e8ca 74%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.48); border-radius: 12px;
      padding: 9px 8px; text-align: center;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.16), 0 1.5px 0 rgba(255, 252, 240, 0.78);
    }
    .rk-stat-lbl { font-size: 11px; font-weight: 800; color: #7a5422; }
    .rk-stat-val { font-size: 16px; font-weight: 900; color: #3d1f02; margin-top: 2px; }
    .rk-tarot-box {
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 28%, #f4e8ca 74%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.48); border-radius: 13px;
      padding: 10px 12px; margin-bottom: 10px; position: relative; z-index: 2;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.16), 0 1.5px 0 rgba(255, 252, 240, 0.78);
    }
    .rk-tarot-list { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 8px; }
    .rk-tarot-card {
      display: flex; align-items: center; gap: 8px;
      background: #fffdf6; border: 1.2px solid #cfa556; border-radius: 10px;
      padding: 6px 10px; font-size: 12.5px; font-weight: 800;
    }
    .rk-tarot-card img { width: 32px; height: 44px; object-fit: contain; border-radius: 4px; }

    /* Nút Candy / Gel Pill 3D đồng bộ toàn game */
    .rk-btn {
      position: relative; overflow: hidden; border: none;
      background:
        radial-gradient(ellipse 14px 6px at 14px 7px, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0) 75%),
        radial-gradient(ellipse 14px 6px at calc(100% - 14px) 7px, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0) 75%),
        linear-gradient(180deg, #63dbff 0%, #1da1f2 52%, #0a68c7 100%);
      color: #f4f8fc; font-family: inherit; font-size: 13.5px; font-weight: 900;
      padding: 8px 18px; border-radius: 999px; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      paint-order: stroke fill; -webkit-text-stroke: 2.4px #343b42;
      text-shadow: 0 1.5px 2px rgba(0, 0, 0, 0.28);
      box-shadow: 0 4px 10px rgba(10, 80, 165, 0.32), inset 0 -3px 5px rgba(5, 65, 145, 0.45), inset 0 1.5px 2px rgba(255,255,255,0.78);
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .rk-btn::after {
      content: ""; position: absolute; top: 2px; left: 10px; right: 10px; height: 44%;
      border-radius: 999px;
      background: linear-gradient(180deg, rgba(255,255,255,0.54) 0%, rgba(255,255,255,0.05) 100%);
      pointer-events: none;
    }
    .rk-btn:hover:not(:disabled) { filter: brightness(1.07); transform: translateY(-1px) scale(1.02); }
    .rk-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .rk-btn-gold {
      background:
        radial-gradient(ellipse 14px 6px at 14px 7px, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0) 75%),
        radial-gradient(ellipse 14px 6px at calc(100% - 14px) 7px, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0) 75%),
        linear-gradient(180deg, #ffe047 0%, #ff9d00 52%, #e66a00 100%);
      box-shadow: 0 4px 10px rgba(140, 62, 0, 0.34), inset 0 -3px 5px rgba(180, 70, 0, 0.42), inset 0 1.5px 2px rgba(255,255,255,0.8);
    }
    .rk-btn-green {
      background:
        radial-gradient(ellipse 14px 6px at 14px 7px, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0) 75%),
        radial-gradient(ellipse 14px 6px at calc(100% - 14px) 7px, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0) 75%),
        linear-gradient(180deg, #9cf03c 0%, #58c718 52%, #279407 100%);
      box-shadow: 0 4px 10px rgba(25, 110, 0, 0.32), inset 0 -3px 5px rgba(20, 110, 0, 0.45), inset 0 1.5px 2px rgba(255,255,255,0.8);
    }
    .rk-btn-pink {
      background:
        radial-gradient(ellipse 14px 6px at 14px 7px, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 75%),
        radial-gradient(ellipse 14px 6px at calc(100% - 14px) 7px, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 75%),
        linear-gradient(180deg, #ff7a6b 0%, #e53935 52%, #b71c1c 100%);
      box-shadow: 0 4px 10px rgba(145, 20, 20, 0.34), inset 0 -3px 5px rgba(130, 15, 15, 0.48), inset 0 1.5px 2px rgba(255,255,255,0.78);
    }
  `;
  document.head.appendChild(st);
}

/**
 * 1. POPUP BXH TOP 20 (Bấm vào bất kỳ hàng nào sẽ mở Popup Soi Hồ Sơ Chi Tiết!)
 */
export function openRankingTop20Modal({ scene, tab = "season", ranking = [], me = null, myUserId = null, onKudosUpdated = null } = {}) {
  injectRankingModalStylesOnce();
  document.getElementById("ranking-modal-overlay")?.remove();

  const meta = TAB_META[tab] || TAB_META.season;
  const token = getToken(scene);

  const overlay = document.createElement("div");
  overlay.id = "ranking-modal-overlay";
  overlay.className = "rk-overlay";
  overlay.innerHTML = `
    <div class="rk-panel" role="dialog" aria-modal="true" aria-label="Bảng xếp hạng Top 20">
      <div class="rk-header-pill">${esc(meta.title)} • TOP 20</div>
      <button class="rk-close-btn" id="rkCloseBtn" title="Đóng">
        <img src="assets/ui/shared/close.png" alt="Đóng" />
      </button>

      <div class="rk-list" id="rkList">
        ${ranking.length ? ranking.map((r) => {
          const topCls = r.rank === 1 ? "top1" : r.rank === 2 ? "top2" : r.rank === 3 ? "top3" : "";
          const meCls = myUserId && Number(r.user_id) === Number(myUserId) ? "is-me" : "";
          const avId = Math.max(1, Math.min(50, Number(r.active_avatar_id || 1)));
          const isSelf = myUserId && Number(r.user_id) === Number(myUserId);
          return `
            <div class="rk-row ${topCls} ${meCls}" data-inspect-uid="${r.user_id}" title="Bấm để soi hồ sơ chi tiết">
              <div class="rk-pos">#${r.rank}</div>
              <img class="rk-avatar" src="assets/resources/Avatar/PNG/avatar_${String(((Math.max(1, Number(avId || 1)) - 1) % 35) + 1).padStart(2, "0")}.png" alt="" onerror="this.src='assets/resources/Avatar/PNG/avatar_01.png'" />
              <div class="rk-info">
                <div class="rk-name-line">
                  <span class="rk-name">${esc(r.username)}</span>
                  <span class="rk-title-tag" style="background:${meta.badgeBg};color:${meta.badgeTxt};">${esc(r.title_badge || r.tier_name)}</span>
                  ${isSelf ? `<span class="rk-title-tag" style="background:#dbeafe;color:#1d4ed8;">BẠN</span>` : ""}
                </div>
                <div class="rk-sub">${esc(r.secondary_label || "")} • <i>Bấm để soi hồ sơ</i></div>
              </div>
              <div class="rk-score-col">
                <div class="rk-primary" style="color:${meta.accent}">${esc(r.primary_label)}</div>
                <button class="rk-kudos-btn" data-uid="${r.user_id}" ${isSelf ? "disabled" : ""} title="${isSelf ? "Không thể tự thả tim" : "Thả tim vinh danh (1 lần/ngày)"}">
                  <span class="rk-kudos-num">${Number(r.kudos_count || 0)}</span>
                </button>
              </div>
            </div>
          `;
        }).join("") : `<div style="padding:36px;text-align:center;font-weight:800;color:#7a5422;">Chưa có dữ liệu xếp hạng cho bảng này.</div>`}
      </div>

      <div class="rk-footer">
        <span>${me ? `Hạng của bạn: <b>#${me.rank}</b> • ${esc(me.primary_label)}${me.goal_hint ? ` • ${esc(me.goal_hint)}` : ""}` : "Chưa có thứ hạng cá nhân"}</span>
        <span id="rkToast" style="font-size:12px;color:#15803d;"></span>
      </div>
    </div>
  `;
  mountRankingOverlay(overlay);
  const cleanup = lockPhaserInput(scene, overlay);

  overlay.querySelector("#rkCloseBtn").addEventListener("click", cleanup);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) cleanup(); });

  const toastEl = overlay.querySelector("#rkToast");
  overlay.querySelectorAll(".rk-row[data-inspect-uid]").forEach((row) => {
    row.addEventListener("click", () => {
      const uid = Number(row.dataset.inspectUid);
      cleanup();
      openPlayerProfileModal({ scene, userId: uid, myUserId, onKudosUpdated });
    });
  });

  overlay.querySelectorAll(".rk-kudos-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const toId = Number(btn.dataset.uid);
      if (!token) {
        toastEl.style.color = "#b91c1c";
        toastEl.textContent = "Vui lòng đăng nhập để thả tim!";
        return;
      }
      btn.disabled = true;
      try {
        const res = await fetch("/api/ranking/kudos", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ to_user_id: toId }),
        });
        const j = await res.json().catch(() => null);
        if (j?.success) {
          btn.querySelector(".rk-kudos-num").textContent = j.kudos_count;
          toastEl.style.color = "#15803d";
          toastEl.textContent = "Đã thả tim vinh danh thành công!";
          if (onKudosUpdated) onKudosUpdated(toId, j.kudos_count);
        } else {
          toastEl.style.color = "#b45309";
          toastEl.textContent = j?.message || "Hôm nay bạn đã thả tim rồi!";
        }
      } catch {
        toastEl.style.color = "#b91c1c";
        toastEl.textContent = "Lỗi kết nối máy chủ";
        btn.disabled = false;
      }
    });
  });
}

/**
 * 2. POPUP SOI HỒ SƠ CHI TIẾT ĐỐI THỦ (Avatar, Skin, Tỷ lệ thắng, IQ, Bộ thẻ Tarot tủ, Kết bạn, Thả Tim)
 */
export async function openPlayerProfileModal({ scene, userId, myUserId = null, onKudosUpdated = null } = {}) {
  injectRankingModalStylesOnce();
  document.getElementById("ranking-profile-overlay")?.remove();

  const token = getToken(scene);
  const overlay = document.createElement("div");
  overlay.id = "ranking-profile-overlay";
  overlay.className = "rk-overlay";
  overlay.innerHTML = `
    <div class="rk-panel compact" role="dialog" aria-modal="true" aria-label="Hồ sơ người chơi">
      <div class="rk-header-pill">HỒ SƠ CAO THỦ</div>
      <button class="rk-close-btn" id="rkProfCloseBtn" title="Đóng">
        <img src="assets/ui/shared/close.png" alt="Đóng" />
      </button>
      <div id="rkProfBody" style="position:relative;z-index:2;padding:24px;text-align:center;font-weight:800;">Đang tải hồ sơ người chơi...</div>
    </div>
  `;
  mountRankingOverlay(overlay);
  const cleanup = lockPhaserInput(scene, overlay);

  overlay.querySelector("#rkProfCloseBtn").addEventListener("click", cleanup);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) cleanup(); });

  const body = overlay.querySelector("#rkProfBody");
  try {
    const res = await fetch(`/api/ranking/profile/${userId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const json = await res.json();
    if (!json?.success || !json.profile) {
      body.textContent = json?.message || "Không tìm thấy hồ sơ người chơi!";
      return;
    }
    const p = json.profile;
    const avId = Math.max(1, Math.min(50, Number(p.active_avatar_id || 1)));
    const isSelf = p.friend_status === "self" || (myUserId && Number(p.user_id) === Number(myUserId));
    const friendBtnLabel =
      p.friend_status === "friends" ? "Đã là bạn bè"
      : p.friend_status === "pending_out" ? "Đã gửi lời mời"
      : p.friend_status === "pending_in" ? "Chấp nhận kết bạn"
      : "Kết bạn";

    body.style.padding = "0";
    body.style.textAlign = "left";
    body.innerHTML = `
      <div class="rk-prof-head">
        <img class="rk-prof-av" src="assets/resources/Avatar/PNG/avatar_${String(((Math.max(1, Number(avId || 1)) - 1) % 35) + 1).padStart(2, "0")}.png" alt="" onerror="this.src='assets/resources/Avatar/PNG/avatar_01.png'" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:19px;font-weight:900;color:#3d1f02;">${esc(p.username)}</span>
            <span class="rk-title-tag" style="background:#fef3c7;color:#92400e;font-size:12px;">Hạng #${p.rank} • ${esc(p.tier_name)}</span>
          </div>
          <div style="font-size:12.5px;color:#78501c;margin-top:4px;">
            Nhân vật: <b>${esc(String(p.characterName || "Dark_Oracle").replace(/_/g, " "))}</b> (Skin #${p.skin_id || 1}) •
            Ecoin: <b style="color:#b45309">${Number(p.ecoin || 0).toLocaleString("vi-VN")}</b>
          </div>
        </div>
      </div>

      <div class="rk-stat-grid">
        <div class="rk-stat-card">
          <div class="rk-stat-lbl">ELO / HẠNG</div>
          <div class="rk-stat-val" style="color:#d97706">${p.elo}</div>
        </div>
        <div class="rk-stat-card">
          <div class="rk-stat-lbl">TỶ LỆ THẮNG</div>
          <div class="rk-stat-val" style="color:#15803d">${p.win_rate}%</div>
          <div style="font-size:10.5px;color:#78501c">${p.wins}/${p.matches} trận</div>
        </div>
        <div class="rk-stat-card">
          <div class="rk-stat-lbl">HỌC GIẢ (IQ)</div>
          <div class="rk-stat-val" style="color:#7c3aed">${p.iq_score}</div>
          <div style="font-size:10.5px;color:#78501c">Chuỗi ${p.best_quiz_streak} Quiz</div>
        </div>
        <div class="rk-stat-card">
          <div class="rk-stat-lbl">CHUỖI THẮNG</div>
          <div class="rk-stat-val" style="color:#dc2626">${p.max_streak}</div>
          <div style="font-size:10.5px;color:#78501c">${p.kudos_count} lượt thích</div>
        </div>
      </div>

      <div class="rk-tarot-box">
        <div style="font-size:12.5px;font-weight:900;color:#5c3104;">🃏 BỘ THẺ TAROT TỦ ĐANG TRANG BỊ</div>
        <div class="rk-tarot-list">
          ${(p.active_tarots && p.active_tarots.length) ? p.active_tarots.map(t => `
            <div class="rk-tarot-card">
              ${t.icon ? `<img src="${esc(t.icon)}" alt="" onerror="this.style.display='none'" />` : ""}
              <div>
                <div>${esc(t.name)}</div>
                <div style="font-size:10.5px;color:#78501c;font-weight:700">CD: ${t.cooldown_seconds || 3} lượt</div>
              </div>
            </div>
          `).join("") : `<span style="font-size:12px;color:#78501c;">Chưa trang bị thẻ Tarot nào.</span>`}
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;position:relative;z-index:2;">
        <div id="rkProfFeedback" style="font-size:12.5px;font-weight:800;color:#15803d;"></div>
        <div style="display:flex;gap:8px;">
          ${!isSelf ? `
            <button class="rk-btn" id="rkAddFriendBtn" ${(p.friend_status === "friends" || p.friend_status === "pending_out") ? "disabled" : ""}>${friendBtnLabel}</button>
            <button class="rk-btn rk-btn-pink" id="rkProfKudosBtn">Thả Tim (<span id="rkProfKudosNum">${Number(p.kudos_count || 0)}</span>)</button>
          ` : `<span style="font-size:12.5px;font-weight:800;color:#1d4ed8;">Đây là hồ sơ của chính bạn!</span>`}
        </div>
      </div>
    `;

    const fb = body.querySelector("#rkProfFeedback");
    body.querySelector("#rkAddFriendBtn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      const r = await fetch("/api/ranking/friend-request", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ to_user_id: p.user_id }),
      }).then(x => x.json()).catch(() => null);
      if (r?.success) {
        btn.textContent = r.friend_status === "friends" ? "Đã là bạn bè" : "Đã gửi lời mời";
        fb.style.color = "#15803d";
        fb.textContent = r.message || "Đã gửi lời mời kết bạn!";
      } else {
        fb.style.color = "#b91c1c";
        fb.textContent = r?.message || "Không thể gửi lời mời kết bạn";
        btn.disabled = false;
      }
    });

    body.querySelector("#rkProfKudosBtn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      const r = await fetch("/api/ranking/kudos", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ to_user_id: p.user_id }),
      }).then(x => x.json()).catch(() => null);
      if (r?.success) {
        body.querySelector("#rkProfKudosNum").textContent = r.kudos_count;
        fb.style.color = "#15803d";
        fb.textContent = "Đã thả tim vinh danh thành công!";
        if (onKudosUpdated) onKudosUpdated(p.user_id, r.kudos_count);
      } else {
        fb.style.color = "#b45309";
        fb.textContent = r?.message || "Hôm nay bạn đã thả tim rồi!";
      }
    });
  } catch {
    body.textContent = "Lỗi kết nối máy chủ khi tải hồ sơ!";
  }
}

/**
 * 3. POPUP QUÀ MỐC RANK MÙA GIẢI (Tập Sự → Thương Gia → Triệu Phú → Tỷ Phú → Huyền Thoại)
 */
export async function openRankRewardsModal({ scene, onRewardClaimed = null } = {}) {
  injectRankingModalStylesOnce();
  document.getElementById("ranking-rewards-overlay")?.remove();

  const token = getToken(scene);
  const overlay = document.createElement("div");
  overlay.id = "ranking-rewards-overlay";
  overlay.className = "rk-overlay";
  overlay.innerHTML = `
    <div class="rk-panel compact" role="dialog" aria-modal="true" aria-label="Quà Mốc Rank">
      <div class="rk-header-pill">QUÀ MỐC RANK MÙA GIẢI</div>
      <button class="rk-close-btn" id="rkRewCloseBtn" title="Đóng">
        <img src="assets/ui/shared/close.png" alt="Đóng" />
      </button>
      <div id="rkRewBody" style="position:relative;z-index:2;padding:20px;text-align:center;font-weight:800;">Đang tải mốc thưởng Rank...</div>
    </div>
  `;
  mountRankingOverlay(overlay);
  const cleanup = lockPhaserInput(scene, overlay);

  overlay.querySelector("#rkRewCloseBtn").addEventListener("click", cleanup);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) cleanup(); });

  const body = overlay.querySelector("#rkRewBody");

  const renderRewards = async () => {
    const res = await fetch("/api/ranking/rewards", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).then(r => r.json()).catch(() => null);

    if (!res?.success) {
      body.textContent = res?.message || "Vui lòng đăng nhập để nhận Quà Mốc Rank!";
      return;
    }

    body.style.padding = "0";
    body.style.textAlign = "left";
    body.innerHTML = `
      <div class="rk-footer" style="margin-top:0;margin-bottom:10px;">
        <span>Bậc Rank hiện tại: <b style="color:#b45309">${esc(res.tier_name)}</b> (${res.elo} ELO${res.rank ? ` • Hạng #${res.rank}` : ""})</span>
        <span id="rkRewFb" style="color:#15803d;"></span>
      </div>
      <div class="rk-list" style="max-height:380px;">
        ${(res.milestones || []).map(m => `
          <div class="rk-row" style="cursor:default;border-left:5px solid ${m.color};">
            <div style="flex:1;min-width:0;">
              <div style="font-size:14.5px;font-weight:900;color:#3d1f02;">
                ${esc(m.name)} <span style="font-size:12px;color:#78501c;font-weight:700">(Từ ${m.min_elo.toLocaleString("vi-VN")} ELO)</span>
              </div>
              <div style="font-size:12px;color:#78501c;margin-top:2px;">${esc(m.desc)}</div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">
              <div style="display:flex;align-items:center;gap:4px;font-weight:900;color:#b45309;font-size:14px;">
                <img src="assets/ui/shared/coin.png" alt="" style="width:20px;height:20px;" />
                +${m.reward_ecoin.toLocaleString("vi-VN")}
              </div>
              ${m.claimed
                ? `<button class="rk-btn" disabled style="background:linear-gradient(180deg,#d8e0e8,#94a3b8,#64748b);box-shadow:0 3px 6px rgba(50,62,80,0.22),inset 0 -2px 4px rgba(50,62,80,0.35),inset 0 1px 1.5px rgba(255,255,255,0.65);">Đã nhận</button>`
                : m.can_claim
                  ? `<button class="rk-btn rk-btn-green rk-claim-btn" data-key="${esc(m.key)}">Nhận ngay</button>`
                  : `<button class="rk-btn" disabled style="background:linear-gradient(180deg,#d8e0e8,#94a3b8,#64748b);box-shadow:0 3px 6px rgba(50,62,80,0.22),inset 0 -2px 4px rgba(50,62,80,0.35),inset 0 1px 1.5px rgba(255,255,255,0.65);">Chưa đạt</button>`}
            </div>
          </div>
        `).join("")}
      </div>
    `;

    const fb = body.querySelector("#rkRewFb");
    body.querySelectorAll(".rk-claim-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        btn.textContent = "Đang nhận...";
        const r = await fetch("/api/ranking/rewards/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ milestone_key: btn.dataset.key }),
        }).then(x => x.json()).catch(() => null);
        if (r?.success) {
          try {
            const pd = JSON.parse(localStorage.getItem("playerData") || "null");
            if (pd?.user) {
              pd.user.ecoin = r.new_ecoin;
              localStorage.setItem("playerData", JSON.stringify(pd));
            }
          } catch {}
          if (onRewardClaimed) onRewardClaimed(r.new_ecoin, r.reward_ecoin);
          await renderRewards();
          const fb2 = body.querySelector("#rkRewFb");
          if (fb2) fb2.textContent = r.message;
        } else {
          if (fb) { fb.style.color = "#b91c1c"; fb.textContent = r?.message || "Không thể nhận quà"; }
          btn.disabled = false;
          btn.textContent = "Nhận ngay";
        }
      });
    });
  };

  renderRewards();
}
