import { SERVER_URL } from "../config.js";

/**
 * Màn hình kết quả trận đấu chuẩn mẫu CPVM + chọn 1 trong 3 rương quà (Lọ Nâng Thẻ / Ecoin / Chúc may mắn).
 * Hiển thị đè gọn gàng theo đúng khung canvas game (pointer-events hoạt động đầy đủ), tự dọn sạch khi đóng.
 */
export function showMatchResultOverlay(scene, {
  isWinner = false,
  data = {},
  gamePlayers = [],
  myUserId = null,
  onClose = null,
  onSettings = null,
} = {}) {
  closeMatchResultOverlay();

  const canvas = scene?.game?.canvas;
  const rect = canvas
    ? canvas.getBoundingClientRect()
    : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

  // Inject CSS 1 lần duy nhất
  if (!document.getElementById("cpvm-match-result-style")) {
    const style = document.createElement("style");
    style.id = "cpvm-match-result-style";
    style.textContent = `
      .cpvm-res-root {
        position: fixed;
        z-index: 9800;
        overflow: hidden;
        font-family: 'Signika', 'Segoe UI', sans-serif;
        user-select: none;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background:
          repeating-conic-gradient(from -10deg at 50% 42%, rgba(92, 184, 255, 0.24) 0deg 14deg, rgba(16, 78, 152, 0.08) 14deg 28deg),
          radial-gradient(circle at 50% 35%, #2b82d4 0%, #144d94 62%, #0b3062 100%);
        opacity: 0;
        transition: opacity 260ms ease;
      }
      .cpvm-res-root.show { opacity: 1; }

      /* 2 nút góc trên (Quay về + Cài đặt) đồng bộ với các scene khác — dùng trực tiếp ảnh nút tròn sẵn */
      .cpvm-res-corner-btn {
        position: absolute;
        top: 18px;
        width: 56px;
        height: 56px;
        padding: 0;
        border: none;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 25;
        filter: drop-shadow(0 4px 8px rgba(0, 18, 48, 0.45));
        transition: transform 0.14s ease, filter 0.14s ease;
      }
      .cpvm-res-corner-btn:hover { transform: scale(1.08); filter: drop-shadow(0 5px 10px rgba(0, 18, 48, 0.55)) brightness(1.06); }
      .cpvm-res-corner-btn:active { transform: scale(0.92); }
      .cpvm-res-corner-btn img { width: 54px; height: 54px; object-fit: contain; pointer-events: none; }

      /* Biểu trưng đỉnh bảng: KHÔNG tạo stacking context ở wrapper để đống xu (z:4) nằm SAU bảng kem (z:8), còn chữ THẮNG/THUA (z:16) nằm TRƯỚC bảng kem */
      .cpvm-res-hero {
        position: relative;
        width: 540px;
        height: 112px;
        margin-bottom: -38px;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        pointer-events: none;
      }
      .cpvm-res-gold-img {
        position: absolute;
        bottom: -124px;
        left: 50%;
        transform: translateX(-50%);
        width: 540px;
        height: auto;
        object-fit: contain;
        filter: drop-shadow(0 4px 12px rgba(72, 36, 0, 0.45));
        z-index: 4;
      }
      .cpvm-res-lose-cloud {
        position: absolute;
        bottom: -24px;
        left: 50%;
        transform: translateX(-50%);
        width: 360px;
        height: 102px;
        z-index: 4;
      }
      .cpvm-res-title-svg {
        position: relative;
        z-index: 16;
        width: 340px;
        height: 86px;
        overflow: visible;
        margin-bottom: -4px;
      }

      /* Khung giấy kem viền chỉ khâu nét đứt */
      .cpvm-res-board {
        position: relative;
        z-index: 8;
        width: min(740px, 86%);
        background: linear-gradient(180deg, #faf3df 0%, #f1e4c6 100%);
        border-radius: 18px;
        padding: 7px;
        border: 3px solid #ffffff;
        box-shadow: 0 14px 36px rgba(4, 18, 48, 0.55);
      }
      .cpvm-res-dashed {
        border: 2px dashed #b9944e;
        border-radius: 12px;
        padding: 28px 14px 12px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }

      /* Thanh THẮNG / THUA 3D chia 2 nửa sáng trên - đậm dưới (điểm gãy 50%) */
      .cpvm-res-row {
        height: 58px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        overflow: hidden;
        position: relative;
      }
      .cpvm-res-row.win {
        background: linear-gradient(180deg, #32d6ff 0%, #1bb8ec 49%, #0c89c2 50%, #0972ab 100%);
        border: 2.5px solid #ffe04a;
        box-shadow: inset 0 2px 1px rgba(255, 255, 255, 0.55), 0 3px 9px rgba(10, 74, 128, 0.36);
      }
      .cpvm-res-row.lose {
        background: linear-gradient(180deg, #dde3ea 0%, #c6cfd9 49%, #adb8c5 50%, #98a5b4 100%);
        border: 2px solid #edf2f7;
        box-shadow: inset 0 2px 1px rgba(255, 255, 255, 0.72), 0 2px 5px rgba(0, 0, 0, 0.16);
      }
      .cpvm-res-row.empty {
        background: linear-gradient(180deg, #d7dde5 0%, #c2cbd5 49%, #aab5c2 50%, #96a3b2 100%);
        border: 2px solid #e7edf4;
        box-shadow: inset 0 2px 1px rgba(255, 255, 255, 0.62);
      }

      /* Tem THẮNG / THUA bên trái cũng chia 2 nửa bóng 3D */
      .cpvm-res-tag {
        width: 112px;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: 0.5px;
        flex-shrink: 0;
      }
      .cpvm-res-tag.win {
        background: linear-gradient(180deg, #ff3b3b 0%, #e61919 49%, #c40e0e 50%, #a30a0a 100%);
        color: #fff39e;
        paint-order: stroke fill;
        -webkit-text-stroke: 2.5px #5e0505;
        border-right: 1.5px solid rgba(255, 224, 120, 0.72);
      }
      .cpvm-res-tag.lose {
        background: linear-gradient(180deg, #a7b1bc 0%, #8f9aa7 49%, #7a8592 50%, #6a7582 100%);
        color: #f8fafc;
        paint-order: stroke fill;
        -webkit-text-stroke: 2.5px #334155;
        border-right: 1.5px solid rgba(255, 255, 255, 0.35);
      }

      /* Avatar hiển thị nguyên khung sticker bo góc của ảnh gốc (transparent, không viền thừa) */
      .cpvm-res-ava {
        width: 44px;
        height: 44px;
        margin-left: 14px;
        flex-shrink: 0;
        background: transparent;
        border: none;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.42));
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
      }
      .cpvm-res-row.lose .cpvm-res-ava { border: none; }
      .cpvm-res-ava img { width: 100%; height: 100%; object-fit: contain; }

      /* Tên người chơi */
      .cpvm-res-name {
        flex: 1;
        margin-left: 14px;
        font-size: 18px;
        font-weight: 700;
        color: #ffffff;
        paint-order: stroke fill;
        -webkit-text-stroke: 3.2px #141c26;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      /* Vạch ngăn dọc mờ giữa tên người chơi & cụm 3 phần thưởng (và giữa hàng trống) */
      .cpvm-res-vdiv {
        width: 1.5px;
        height: 36px;
        background: linear-gradient(180deg, rgba(15, 35, 55, 0.08), rgba(15, 35, 55, 0.38), rgba(15, 35, 55, 0.08));
        flex-shrink: 0;
        margin: 0 12px;
      }
      .cpvm-res-row.empty .cpvm-res-vdiv {
        position: absolute;
        left: 58%;
        top: 50%;
        transform: translateY(-50%);
        margin: 0;
      }

      /* Cụm 2 phần thưởng ngang hàng: Ecoin xanh + Cúp xếp hạng */
      .cpvm-res-stats {
        width: 224px;
        display: grid;
        grid-template-columns: 1.35fr 0.9fr;
        align-items: center;
        gap: 10px;
        padding-right: 14px;
        flex-shrink: 0;
      }
      .cpvm-stat-cell {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 5px;
      }
      .cpvm-stat-num {
        font-size: 16.5px;
        font-weight: 700;
        color: #ffffff;
        paint-order: stroke fill;
        -webkit-text-stroke: 3.4px #141c26;
        letter-spacing: 0.2px;
      }

      /* Khu vực QUÀ TẶNG đặt trực tiếp trên nền kem (KHÔNG khung hộp nâu bao quanh) */
      .cpvm-gift-area {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 4px 6px 2px;
        min-height: 88px;
      }
      .cpvm-gift-heading {
        font-size: 20px;
        font-weight: 700;
        color: #ffe34d;
        paint-order: stroke fill;
        -webkit-text-stroke: 4px #6b3800;
        text-shadow: 0 2px 3px rgba(72, 36, 0, 0.45);
        line-height: 1.15;
      }
      .cpvm-gift-sub {
        font-size: 15px;
        font-weight: 700;
        color: #523009;
        margin-top: 4px;
      }
      .cpvm-gift-chests {
        display: flex;
        align-items: center;
        gap: 14px;
        flex-shrink: 0;
      }

      .cpvm-chest-btn {
        width: 96px;
        height: 82px;
        border: none;
        background: transparent;
        padding: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: transform 0.18s cubic-bezier(0.22, 1.3, 0.36, 1), filter 0.2s ease;
      }
      .cpvm-chest-btn.pickable:hover {
        transform: translateY(-6px) scale(1.09);
        filter: drop-shadow(0 0 12px rgba(255, 224, 74, 0.92));
      }
      .cpvm-chest-btn.pickable img {
        animation: cpvmChestBob 1.7s ease-in-out infinite;
      }
      .cpvm-chest-btn:nth-child(2).pickable img { animation-delay: 0.22s; }
      .cpvm-chest-btn:nth-child(3).pickable img { animation-delay: 0.44s; }

      @keyframes cpvmChestBob {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        50% { transform: translateY(-4px) rotate(-1.5deg); }
      }
      @keyframes cpvmRewardPop {
        0% { transform: scale(0.65); opacity: 0; }
        65% { transform: scale(1.1); opacity: 1; }
        100% { transform: scale(1); opacity: 1; }
      }

      .cpvm-reward-box {
        width: 100%;
        height: 100%;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 4px;
        text-align: center;
        animation: cpvmRewardPop 0.34s cubic-bezier(0.22, 1.28, 0.36, 1) forwards;
      }
      .cpvm-reward-box.picked {
        background: linear-gradient(180deg, #fffdf0 0%, #fde68a 100%);
        border: 2.5px solid #f59e0b;
        box-shadow: 0 0 16px rgba(245, 158, 11, 0.65);
      }
      .cpvm-reward-box.unpicked {
        background: rgba(255, 250, 236, 0.58);
        border: 1.5px dashed #b89458;
        opacity: 0.62;
      }

      .cpvm-continue-btn {
        margin-top: 12px;
        padding: 9px 34px;
        border-radius: 999px;
        border: 2.5px solid #fff5c2;
        background: linear-gradient(180deg, #4ade80 0%, #22c55e 49%, #16a34a 50%, #15803d 100%);
        color: #ffffff;
        font-family: 'Signika', sans-serif;
        font-size: 17px;
        font-weight: 700;
        paint-order: stroke fill;
        -webkit-text-stroke: 2.5px #0c4a20;
        box-shadow: 0 5px 14px rgba(0, 0, 0, 0.42), inset 0 2px 2px rgba(255, 255, 255, 0.5);
        cursor: pointer;
        z-index: 20;
        transition: transform 0.14s ease, filter 0.14s ease;
      }
      .cpvm-continue-btn:hover { transform: scale(1.05); filter: brightness(1.07); }
      .cpvm-continue-btn:active { transform: scale(0.96); }
    `;
    document.head.appendChild(style);
  }

  // Icon Ecoin xanh chuẩn của game + Huy hiệu Cúp xếp hạng + Lọ Nâng Thẻ
  const ECOIN_IMG = `<img src="assets/ui/shared/coin.png" style="width:26px;height:26px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,0.45));" alt="Ecoin" />`;
  const ECOIN_IMG_LG = `<img src="assets/ui/shared/coin.png" style="width:32px;height:32px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.4));" alt="Ecoin" />`;

  const SVG_TROPHY_BADGE = `
    <svg width="28" height="28" viewBox="0 0 32 32" style="flex-shrink:0;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,0.45));">
      <circle cx="16" cy="16" r="14" fill="#0d4a63" stroke="#ffd84d" stroke-width="2.2"/>
      <path d="M11 9 H21 V14 C21 17.5 18.8 19.5 16 19.5 C13.2 19.5 11 17.5 11 14 Z" fill="#ffe24d" stroke="#7a4200" stroke-width="1.2"/>
      <path d="M11 11 H8.5 C8.5 14 9.5 15.5 11.2 15.5 M21 11 H23.5 C23.5 14 22.5 15.5 20.8 15.5" fill="none" stroke="#ffd84d" stroke-width="1.6"/>
      <rect x="14.5" y="19.5" width="3" height="3.5" fill="#f5a618"/>
      <rect x="11.5" y="23" width="9" height="2.6" rx="1.2" fill="#ffe24d" stroke="#7a4200" stroke-width="0.9"/>
    </svg>`;

  const SVG_POTION = `
    <svg width="34" height="34" viewBox="0 0 36 36" style="filter:drop-shadow(0 2px 4px rgba(107,33,168,0.45));">
      <rect x="14" y="4" width="8" height="4" rx="1.5" fill="#d97706" stroke="#78350f" stroke-width="1.2"/>
      <path d="M15 8 V13 L8.5 23 C7 25.5 8.8 30 12 30 H24 C27.2 30 29 25.5 27.5 23 L21 13 V8 Z"
            fill="#c084fc" stroke="#4c1d95" stroke-width="1.8"/>
      <path d="M10.5 22.5 C13 21 23 21 25.5 22.5 C26.6 25 25.4 28 23.2 28 H12.8 C10.6 28 9.4 25 10.5 22.5 Z"
            fill="#7e22ce"/>
      <circle cx="15" cy="24" r="1.8" fill="#f5d0fe" opacity="0.85"/>
      <circle cx="20" cy="26" r="1.3" fill="#f5d0fe" opacity="0.75"/>
    </svg>`;

  // Chuẩn hóa danh sách 4 hàng người chơi (ưu tiên players_summary từ server, fallback gamePlayers)
  const winnerIds = (Array.isArray(data.winner_ids) ? data.winner_ids : [data.winner_user_id]).map(Number);
  const bet = Number(data.bet_ecoin) || 5000;
  const winAmount = Number(data.win_amount) || bet;

  let rowsData = Array.isArray(data.players_summary) && data.players_summary.length
    ? data.players_summary
    : (gamePlayers || []).map((gp) => {
        const uid = Number(gp.user_id);
        const isWin = winnerIds.includes(uid);
        return {
          user_id: uid,
          name: gp.name || `Player ${uid}`,
          active_avatar_id: Number(gp.active_avatar_id || 1),
          is_winner: isWin,
          ecoin_delta: isWin ? winAmount : -bet,
          stars: isWin ? Math.max(20, Math.round(bet / 250)) : Math.max(5, Math.round(bet / 500)),
          cups: isWin ? 20 : 0,
        };
      });

  // Sắp xếp người THẮNG lên đầu
  rowsData = [...rowsData].sort((a, b) => Number(b.is_winner) - Number(a.is_winner));
  while (rowsData.length < 4) rowsData.push(null);
  rowsData = rowsData.slice(0, 4);

  const root = document.createElement("div");
  root.id = "cpvm-match-result-root";
  root.className = "cpvm-res-root";
  root.style.left   = `${rect.left}px`;
  root.style.top    = `${rect.top}px`;
  root.style.width  = `${rect.width}px`;
  root.style.height = `${rect.height}px`;

  // Nút Quay về (góc trên-trái) & Nút Cài đặt (góc trên-phải)
  const backBtn = document.createElement("button");
  backBtn.className = "cpvm-res-corner-btn";
  backBtn.style.left = "18px";
  backBtn.title = "Quay về danh sách phòng";
  backBtn.innerHTML = `<img src="assets/ui/shared/return.png" alt="Back" />`;
  backBtn.onclick = () => {
    closeMatchResultOverlay();
    if (typeof onClose === "function") onClose();
  };

  const settingBtn = document.createElement("button");
  settingBtn.className = "cpvm-res-corner-btn";
  settingBtn.style.right = "18px";
  settingBtn.title = "Cài đặt âm thanh";
  settingBtn.innerHTML = `<img src="assets/ui/shared/setting.png" alt="Setting" />`;
  let settingsPopover = null;
  settingBtn.onclick = () => {
    if (typeof onSettings === "function") { onSettings(); return; }
    if (settingsPopover) { settingsPopover.remove(); settingsPopover = null; return; }
    settingsPopover = document.createElement("div");
    settingsPopover.style.cssText = "position:absolute;top:74px;right:18px;z-index:30;background:rgba(12,34,68,0.88);backdrop-filter:blur(10px);border:1.5px solid rgba(186,230,253,0.65);border-radius:12px;padding:10px 14px;color:#fff;font-size:13px;font-weight:700;display:flex;flex-direction:column;gap:8px;min-width:155px;box-shadow:0 8px 20px rgba(0,0,0,0.45);";
    const musicOn = localStorage.getItem("musicEnabled") !== "false";
    const sfxOn   = localStorage.getItem("soundEnabled") !== "false";
    settingsPopover.innerHTML = `<label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;gap:10px;"><span>🎵 Nhạc nền</span><input type="checkbox" id="cpvm-res-music" ${musicOn ? "checked" : ""} /></label><label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;gap:10px;"><span>🔊 Hiệu ứng</span><input type="checkbox" id="cpvm-res-sfx" ${sfxOn ? "checked" : ""} /></label>`;
    root.appendChild(settingsPopover);
    settingsPopover.querySelector("#cpvm-res-music").onchange = (e) => {
      localStorage.setItem("musicEnabled", e.target.checked ? "true" : "false");
      if (scene?.sound) scene.sound.mute = !e.target.checked && localStorage.getItem("soundEnabled") === "false";
    };
    settingsPopover.querySelector("#cpvm-res-sfx").onchange = (e) => {
      localStorage.setItem("soundEnabled", e.target.checked ? "true" : "false");
    };
  };

  root.appendChild(backBtn);
  root.appendChild(settingBtn);

  // Biểu trưng đỉnh bảng: ảnh gold-coins.png (khi THẮNG) / mây trầm (khi THUA) + Chữ SVG viền kép 2 lớp bóng kính
  const heroWrap = document.createElement("div");
  heroWrap.className = "cpvm-res-hero";

  const titleLabel = isWinner ? "THẮNG" : "THUA";
  const gradStops = isWinner
    ? `<stop offset="0%" stop-color="#fff799"/>
       <stop offset="48%" stop-color="#ffe047"/>
       <stop offset="52%" stop-color="#f5b800"/>
       <stop offset="100%" stop-color="#d48800"/>`
    : `<stop offset="0%" stop-color="#f3f8fc"/>
       <stop offset="48%" stop-color="#c7daed"/>
       <stop offset="52%" stop-color="#8da7c4"/>
       <stop offset="100%" stop-color="#607b99"/>`;
  const outerStroke = isWinner ? "#3d2200" : "#18293d";
  const innerStroke = isWinner ? "#fff4b8" : "#e6f0fa";

  const bgVisual = isWinner
    ? `<img src="assets/ui/shared/gold-coins.png" class="cpvm-res-gold-img" alt="Gold Coins" />`
    : `<svg class="cpvm-res-lose-cloud" viewBox="0 0 280 84">
         <defs>
           <linearGradient id="loseCloudG" x1="0" y1="0" x2="0" y2="1">
             <stop offset="0%" stop-color="#7c96b3" stop-opacity="0.85"/>
             <stop offset="100%" stop-color="#354b66" stop-opacity="0.92"/>
           </linearGradient>
         </defs>
         <g fill="url(#loseCloudG)" filter="drop-shadow(0 4px 8px rgba(8,20,38,0.45))">
           <circle cx="88" cy="54" r="24"/>
           <circle cx="122" cy="40" r="32"/>
           <circle cx="164" cy="42" r="30"/>
           <circle cx="198" cy="54" r="22"/>
           <rect x="74" y="50" width="136" height="28" rx="14"/>
         </g>
       </svg>`;

  heroWrap.innerHTML = `
    ${bgVisual}
    <svg class="cpvm-res-title-svg" viewBox="0 0 340 86">
      <defs>
        <linearGradient id="cpvmTitleGrad" x1="0" y1="0" x2="0" y2="1">
          ${gradStops}
        </linearGradient>
        <filter id="cpvmTitleShadow" x="-15%" y="-15%" width="130%" height="145%">
          <feDropShadow dx="0" dy="5" stdDeviation="3" flood-color="#000000" flood-opacity="0.52"/>
        </filter>
      </defs>
      <g filter="url(#cpvmTitleShadow)" font-family="Signika, 'Segoe UI', sans-serif" font-weight="700" font-size="60" letter-spacing="2" text-anchor="middle">
        <text x="170" y="66" fill="none" stroke="${outerStroke}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">${titleLabel}</text>
        <text x="170" y="66" fill="none" stroke="${innerStroke}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${titleLabel}</text>
        <text x="170" y="66" fill="url(#cpvmTitleGrad)">${titleLabel}</text>
      </g>
    </svg>
  `;
  root.appendChild(heroWrap);

  // Bảng giấy kem nét đứt
  const board = document.createElement("div");
  board.className = "cpvm-res-board";
  const dashed = document.createElement("div");
  dashed.className = "cpvm-res-dashed";

  // 4 hàng kết quả
  rowsData.forEach((row) => {
    const rEl = document.createElement("div");
    if (!row) {
      rEl.className = "cpvm-res-row empty";
      rEl.innerHTML = `
        <div class="cpvm-res-tag lose">THUA</div>
        <div class="cpvm-res-vdiv"></div>
      `;
      dashed.appendChild(rEl);
      return;
    }

    const isWinRow = !!row.is_winner;
    const isMeRow = myUserId && Number(row.user_id) === Number(myUserId);
    const sign = row.ecoin_delta >= 0 ? "+" : "-";
    const ecoinTxt = `${sign}${Math.abs(Number(row.ecoin_delta || 0)).toLocaleString("vi-VN")}`;
    const avId = ((Math.max(1, Math.floor(Number(row.active_avatar_id) || 1)) - 1) % 35) + 1;
    const avFile = `assets/resources/Avatar/PNG/avatar_${String(avId).padStart(2, "0")}.png`;

    rEl.className = `cpvm-res-row ${isWinRow ? "win" : "lose"}`;
    rEl.innerHTML = `
      <div class="cpvm-res-tag ${isWinRow ? "win" : "lose"}">${isWinRow ? "THẮNG" : "THUA"}</div>
      <div class="cpvm-res-ava">
        <img src="${avFile}" onerror="this.style.display='none';this.parentNode.textContent='🧑';" alt="" />
      </div>
      <div class="cpvm-res-name">
        <span>${String(row.name || "").replace(/</g, "&lt;")}</span>
        ${isMeRow ? `<span style="font-size:11px;padding:1px 7px;border-radius:99px;background:#fde047;color:#451a03;-webkit-text-stroke:0;">BẠN</span>` : ""}
      </div>
      <div class="cpvm-res-vdiv"></div>
      <div class="cpvm-res-stats">
        <div class="cpvm-stat-cell"><span class="cpvm-stat-num">${ecoinTxt}</span>${ECOIN_IMG}</div>
        <div class="cpvm-stat-cell"><span class="cpvm-stat-num">${isWinRow ? `+${Number(row.cups || 20)}` : `${Number(row.cups || 0)}`}</span>${SVG_TROPHY_BADGE}</div>
      </div>
    `;
    dashed.appendChild(rEl);
  });

  // Khu vực QUÀ TẶNG trực tiếp trên nền kem (KHÔNG khung hộp nâu)
  const giftArea = document.createElement("div");
  giftArea.className = "cpvm-gift-area";

  const giftLeft = document.createElement("div");
  giftLeft.innerHTML = `
    <div class="cpvm-gift-heading">QUÀ TẶNG</div>
    <div id="cpvm-gift-sub" class="cpvm-gift-sub">Chọn một hộp quà trong ba hộp quà</div>
  `;

  const chestsWrap = document.createElement("div");
  chestsWrap.className = "cpvm-gift-chests";

  let picked = false;
  let claiming = false;

  const renderRewardIcon = (rw) => {
    if (rw.type === "potion") return SVG_POTION;
    if (rw.type === "ecoin")  return ECOIN_IMG_LG;
    return `<span style="font-size:26px;line-height:1;">🍀</span>`;
  };

  const revealAllChests = (pickedIdx, allChests, pickedReward) => {
    picked = true;
    const subEl = giftLeft.querySelector("#cpvm-gift-sub");
    if (subEl) {
      subEl.innerHTML = pickedReward.type === "luck"
        ? `<span style="color:#64748b;">🍀 Chúc bạn may mắn lần sau!</span>`
        : `<span style="color:#15803d;">🎉 Bạn nhận được: <b>${pickedReward.label}</b></span>`;
    }

    chestsWrap.innerHTML = "";
    allChests.forEach((rw, idx) => {
      const slot = document.createElement("div");
      slot.className = "cpvm-chest-btn";
      slot.style.cursor = "default";
      const isMePick = idx === pickedIdx;
      const color = rw.type === "potion" ? "#6b21a8" : rw.type === "ecoin" ? "#b45309" : "#475569";
      slot.innerHTML = `
        <div class="cpvm-reward-box ${isMePick ? "picked" : "unpicked"}">
          ${renderRewardIcon(rw)}
          <div style="font-size:11px;font-weight:700;color:${color};margin-top:3px;line-height:1.15;">${rw.label}</div>
        </div>
      `;
      chestsWrap.appendChild(slot);
    });

    continueBtn.style.display = "inline-flex";
  };

  const fallbackLocalChests = (chestIdx) => {
    const pool = isWinner
      ? [
          { type: "potion", amount: 1, label: "+1 Lọ Nâng Thẻ" },
          { type: "ecoin",  amount: Math.max(1000, Math.round(bet * 0.4)), label: `+${Math.max(1000, Math.round(bet * 0.4)).toLocaleString("vi-VN")} Ecoin` },
          { type: "luck",   amount: 0, label: "Chúc may mắn!" },
        ]
      : [
          { type: "ecoin",  amount: Math.max(250, Math.round(bet * 0.1)), label: `+${Math.max(250, Math.round(bet * 0.1)).toLocaleString("vi-VN")} Ecoin` },
          { type: "luck",   amount: 0, label: "Chúc may mắn!" },
          { type: "luck",   amount: 0, label: "Chúc may mắn!" },
        ];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return { picked_index: chestIdx, reward: pool[chestIdx], all_chests: pool };
  };

  [0, 1, 2].forEach((idx) => {
    const btn = document.createElement("button");
    btn.className = "cpvm-chest-btn pickable";
    btn.title = "Bấm để mở rương quà";
    btn.innerHTML = `<img src="assets/ui/shared/treasure_chest.png" style="width:84px;height:74px;object-fit:contain;filter:drop-shadow(0 4px 6px rgba(80,35,0,0.38));" alt="Rương quà" />`;
    btn.onclick = async () => {
      if (picked || claiming) return;
      claiming = true;
      btn.style.transform = "scale(1.14)";

      let result = null;
      if (data.chest_session_id && myUserId) {
        try {
          const resp = await fetch(`${SERVER_URL}/api/match/claim-chest`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id: data.chest_session_id,
              user_id: Number(myUserId),
              chest_index: idx,
            }),
          });
          const json = await resp.json();
          if (json?.success && Array.isArray(json.all_chests)) {
            result = json;
            // Đồng bộ lại Ecoin vào localStorage nếu nhận được Ecoin
            if (json.ecoin_after != null) {
              try {
                const pd = JSON.parse(localStorage.getItem("playerData") || "null");
                if (pd?.user) {
                  pd.user.ecoin = Number(json.ecoin_after);
                  localStorage.setItem("playerData", JSON.stringify(pd));
                }
              } catch {}
            }
          }
        } catch (err) {
          console.warn("claim-chest fallback:", err);
        }
      }

      if (!result) result = fallbackLocalChests(idx);
      revealAllChests(result.picked_index, result.all_chests, result.reward);
    };
    chestsWrap.appendChild(btn);
  });

  giftArea.appendChild(giftLeft);
  giftArea.appendChild(chestsWrap);
  dashed.appendChild(giftArea);
  board.appendChild(dashed);
  root.appendChild(board);

  // Nút Tiếp tục (hiện rõ sau khi đã chọn rương quà)
  const continueBtn = document.createElement("button");
  continueBtn.className = "cpvm-continue-btn";
  continueBtn.textContent = "Tiếp Tục";
  continueBtn.style.display = "none";
  continueBtn.onclick = () => {
    closeMatchResultOverlay();
    if (typeof onClose === "function") onClose();
  };
  root.appendChild(continueBtn);

  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add("show"));

  return { destroy: closeMatchResultOverlay };
}

export function closeMatchResultOverlay() {
  const existing = document.getElementById("cpvm-match-result-root");
  if (existing) {
    try { existing.remove(); } catch {}
  }
}
