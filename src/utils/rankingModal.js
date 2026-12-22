/**
 * Modal Bảng Xếp Hạng Chi Tiết (Top 20), Soi Hồ Sơ Đối Thủ (Kết bạn + Thả Tim + Tarot tủ),
 * và Quà Mốc Rank (Thương Gia / Triệu Phú / Tỷ Phú / Huyền Thoại).
 * Giao diện giấy kem vàng đồng bộ 100% với game Cờ Tỷ Phú, chặn click xuyên xuống Phaser.
 */

import { buildDomGameIconHtml } from "./gameIcons.js";
import { buildDomVipBadgeHtml } from "./vipBadge.js";
import { RANK_PODIUM_THEMES, rankingGuardianArt } from "./rankingVisuals.js";
import { fetchSeasonStanding, rankSeasonLocker, seasonProfileArt } from "./rankSeasonClient.js";
import { isRankBoard, RANK_BOARDS, seasonImageUrl } from "../shared/rankSeasonCosmetics.js";
import { SEASON_MATCH_EXP, SEASON_RANKS, seasonRankIcon, seasonRankProgress } from "../shared/seasonRanks.js";

const TAB_META = {
  season:  { title: "CAO THỦ MÙA GIẢI",     icon: "trophy",    accent: "#d97706", badgeBg: "linear-gradient(135deg,#ffb829,#e07808)", badgeTxt: "#ffffff" },
  wealth:  { title: "ĐẠI GIA TỶ PHÚ",       icon: "ecoin",     accent: "#15803d", badgeBg: "linear-gradient(135deg,#5fd424,#249610)", badgeTxt: "#ffffff" },
  scholar: { title: "TRẠNG NGUYÊN TRÍ TUỆ", icon: "book",      accent: "#0d72c9", badgeBg: "linear-gradient(135deg,#32b8f5,#0d72c9)", badgeTxt: "#ffffff" },
  streak:  { title: "CHUỖI THẮNG BẤT BẠI",  icon: "lightning", accent: "#c62020", badgeBg: "linear-gradient(135deg,#f45b50,#c62020)", badgeTxt: "#ffffff" },
};

const RANK_ICON_NAMES = {
  1: "rank_star",
  2: "rank_2",
  3: "rank_3",
  4: "rank_4",
  5: "rank_5",
  6: "rank_6",
};

function topBadgeHtml({ board, rank_position }) {
  if (!isRankBoard(board) || ![1, 2, 3].includes(Number(rank_position))) return "";
  return `<span class="rk-field-badge" data-rank-board="${board}">
    ${buildDomGameIconHtml(RANK_BOARDS[board].icon, 17, { pad: 0 })}
    Top ${Number(rank_position)} · ${RANK_BOARDS[board].label}</span>`;
}

function seasonTierBadge(id) {
  const tier = SEASON_RANKS.find(item => item.id === id);
  return tier ? `<span class="rk-tier-badge" style="--tier-color:${tier.color}">
    <img src="${seasonRankIcon(id)}" alt="">${tier.name}</span>` : "";
}

function rankBackdrop(rank, reward) {
  const podium = RANK_PODIUM_THEMES[rank];
  const icon = seasonImageUrl(reward?.icon_url);
  if (podium && icon) return { palette: podium.palette, art: `<img src="${icon}" alt="" />` };
  if (podium) return { palette: podium.palette, art: `<img src="${rankingGuardianArt(podium.creature)}" alt="" />` };
  if (rank === 4) return { palette: "amethyst", art: buildDomGameIconHtml("rank_4", 75, { pad: 0 }) };
  if (rank === 5) return { palette: "sapphire", art: buildDomGameIconHtml("rank_5", 75, { pad: 0 }) };
  if (rank === 6) return { palette: "jade", art: buildDomGameIconHtml("rank_6", 75, { pad: 0 }) };
  if (rank <= 10) return { palette: "ember", art: buildDomGameIconHtml("shield", 71, { pad: 0 }) };
  if (rank <= 15) return { palette: "sapphire", art: buildDomGameIconHtml("diamond", 71, { pad: 0 }) };
  return { palette: "jade", art: buildDomGameIconHtml("medal", 71, { pad: 0 }) };
}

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
      font-family: "Signika", sans-serif;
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
    .rk-tier-badge { display:inline-flex; align-items:center; gap:3px; padding:1px 7px 1px 3px; border:1px solid var(--tier-color); border-radius:6px; background:#182342; color:#fff7dc; font-size:11px; font-weight:800; white-space:nowrap; }
    .rk-tier-badge img { width:22px; height:22px; }
    .rk-progress-body { overflow-y:auto; min-height:0; }
    .rk-progress-hero { display:flex; align-items:center; gap:clamp(8px,2vw,18px); padding:10px 13px; color:#fff3ce; border:1px solid var(--tier-color); border-radius:12px; background:radial-gradient(ellipse at 7% 50%,color-mix(in srgb,var(--tier-color) 42%,#162650),#17213c 64%); }
    .rk-progress-hero > img { width:clamp(62px,11vw,93px); aspect-ratio:1; object-fit:contain; flex:none; filter:drop-shadow(0 2px 6px #070f23c9); }
    .rk-progress-info { flex:1; min-width:0; }
    .rk-progress-info strong { font-size:20px; color:var(--tier-color); }
    .rk-progress-info small { display:block; color:#e9f3ff; }
    .rk-progress-meter { height:11px; margin:5px 0; overflow:hidden; border:1px solid #80a6c5; border-radius:20px; background:#0c1729; }
    .rk-progress-meter span { display:block; height:100%; border-radius:20px; background:linear-gradient(#fff7df,var(--tier-color) 65%); }
    .rk-progress-tiers { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:5px; margin:10px 0; padding:0; list-style:none; }
    .rk-progress-tiers li { display:grid; justify-items:center; align-content:start; text-align:center; gap:3px; min-width:0; padding:5px 2px 7px; border:1px solid color-mix(in srgb,var(--tier-color) 65%,#8b6333); border-radius:10px; background:radial-gradient(ellipse at 50% 34%,color-mix(in srgb,var(--tier-color) 37%,#fff5db),#fff9e6 79%); line-height:1.2; font-size:11px; }
    .rk-progress-tiers li[aria-current="step"] { background:radial-gradient(ellipse at 50% 35%,color-mix(in srgb,var(--tier-color) 40%,#17213c),#19274b 82%); color:#fff7dc; border-color:var(--tier-color); box-shadow:inset 0 0 0 1px var(--tier-color); }
    .rk-progress-tiers img { width:70px; max-width:94%; height:auto; filter:drop-shadow(0 3px 3px #3320404a); }
    .rk-progress-tiers b { overflow-wrap:anywhere; }
    .rk-progress-tiers li[data-locked] > span { color:#765238; }
    .rk-progress-rules { margin:6px 0 10px; font-size:12px; }
    .rk-progress-history { border-top:1px solid #cda96d; padding:7px 0; font-size:12px; }
    .rk-progress-history ul { margin:5px 0 0; padding:0; list-style:none; }
    .rk-progress-history li { display:flex; align-items:center; flex-wrap:wrap; gap:6px; padding:5px 2px; border-bottom:1px solid #ead7ac; }
    .rk-season {
      position: relative; margin-bottom: 9px; padding: 9px 11px;
      color: #fff1cc; border: 1px solid #c39442; border-radius: 11px;
      background: linear-gradient(145deg, #2f4a6a, #142641);
    }
    .rk-season small { color: #d5e8ff; }
    .rk-season-prizes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 7px; }
    .rk-season-prize { display: flex; align-items: center; gap: 5px; font-size: 12px; }
    .rk-season-prize img { width: 40px; height: 40px; object-fit: contain; }
    .rk-season-archive { margin-top: 5px; font-size: 12px; }
    .rk-season-archive summary { cursor: pointer; }
    .rk-season-archive ul { margin: 4px 0 0; padding-left: 22px; max-height: 110px; overflow: auto; }
    .rk-season-locker { margin: 0 0 12px; padding: 9px; color: #4f3515; border: 1px solid #d2ad66; border-radius: 10px; }
    #rkRewBody { min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
    .rk-season-locker-list { display: grid; gap: 5px; max-height: 134px; overflow: auto; margin-top: 5px; }
    .rk-season-locker-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 6px; border-radius: 8px; background: #fff9e3; }
    .rk-season-locker-row button { flex-shrink: 0; }
    .rk-top-badges { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
    .rk-field-badge { display: inline-flex; align-items: center; gap: 4px; border-radius: 999px; background: #ffe8ab; color: #623708; padding: 2px 7px; font-size: 11px; font-weight: 800; white-space: nowrap; }
    .rk-field-badge[data-rank-board="wealth"] { background: #ddf4ca; color: #225516; }
    .rk-field-badge[data-rank-board="scholar"] { background: #d8edff; color: #174d80; }
    .rk-field-badge[data-rank-board="streak"] { background: #ffded4; color: #882b1f; }
    .rk-season-banner {
      min-height: 84px; margin: 8px 0; padding: 8px 12px;
      display: flex; align-items: center; gap: 12px;
      border: 1px solid currentColor; border-radius: 12px;
      background-size: cover; background-position: center; text-shadow: 0 2px 3px #0b1325;
    }
    .rk-season-banner img { width: 77px; height: 74px; object-fit: contain; }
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
      position: absolute; top: -25px; right: -25px;
      width: 45px; height: 45px; padding: 0; border: none; background: transparent;
      cursor: pointer; z-index: 6; transition: transform 0.14s ease, opacity 0.14s ease;
    }
    .rk-close-btn img { width: 45px; height: 45px; display: block; }
    .rk-close-btn:hover { transform: scale(1.06); opacity: 0.88; }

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
      width: 38px; height: 38px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 16px; color: #6b3b09;
      background: transparent;
      border: none;
    }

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

    .rk-score-col { text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; }
    .rk-primary {
      font-size: 14.5px; font-weight: 900; color: #8c4a06;
      display: inline-flex; align-items: center; gap: 5px;
    }
    .rk-kudos-btn {
      margin-top: 3px; border: 1.2px solid #e879a8; background: #fff5f8; color: #be185d;
      font-family: inherit; font-size: 11.5px; font-weight: 800;
      padding: 2.5px 9px; border-radius: 999px; cursor: pointer;
      display: inline-flex; align-items: center; gap: 4px;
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

    .rk-panel.rk-toplist { container-type: inline-size; padding-top: 34px; }
    .rk-toplist .rk-header-pill {
      min-width: 0; max-width: calc(100% - 52px); box-sizing: border-box;
      padding-inline: 24px; white-space: normal; text-align: center; line-height: 1.05;
      color: #fff0c3; text-shadow: 0 2px 3px #141a35;
      background: repeating-linear-gradient(90deg,#fff1 0 14px,transparent 14px 28px),
        linear-gradient(#59779d,#264869 52%,#182b4d);
      border-color: #edc579;
    }
    .rk-toplist .rk-header-pill::after { opacity: .42; }
    .rk-toplist .rk-list { scrollbar-color: #b78e56 #e5d2a5; overscroll-behavior: contain; }
    .rk-toplist .rk-row {
      position: relative; isolation: isolate; flex-shrink: 0; overflow: hidden;
      min-height: 62px; box-sizing: border-box;
      color: var(--rk-text); border-color: var(--rk-edge);
      background: linear-gradient(90deg, var(--rk-deep) 4%, var(--rk-mid) 61%, var(--rk-deep) 100%);
      box-shadow: inset 0 1px 1px #fff3, 0 2px 3px #3625153b;
    }
    .rk-toplist .rk-row::before {
      content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
      background: linear-gradient(180deg, #fff2, transparent 42%),
        repeating-linear-gradient(120deg, transparent 0 18px, #ffd69010 18px 19px, transparent 19px 36px);
    }
    .rk-toplist .rk-row[data-palette="gold"] { --rk-deep:#442609; --rk-mid:#86531e; --rk-edge:#e2ad4e; --rk-text:#ffe2a0; --rk-glow:#ffd06a6b; }
    .rk-toplist .rk-row[data-palette="violet"] { --rk-deep:#2d194d; --rk-mid:#5e3587; --rk-edge:#c88dea; --rk-text:#f2ccff; --rk-glow:#d692fa69; }
    .rk-toplist .rk-row[data-palette="azure"] { --rk-deep:#102f52; --rk-mid:#245e8a; --rk-edge:#78c8ea; --rk-text:#c1edff; --rk-glow:#76dafa65; }
    .rk-toplist .rk-row[data-palette="amethyst"] { --rk-deep:#2b2146; --rk-mid:#493560; --rk-edge:#9e85b2; --rk-text:#ecdaf4; --rk-glow:#c18ae941; }
    .rk-toplist .rk-row[data-palette="sapphire"] { --rk-deep:#1d2b46; --rk-mid:#344c78; --rk-edge:#8fa7cd; --rk-text:#d9e7fc; --rk-glow:#88b1ed38; }
    .rk-toplist .rk-row[data-palette="jade"] { --rk-deep:#1b3835; --rk-mid:#325752; --rk-edge:#84b5a4; --rk-text:#d1f1df; --rk-glow:#79dbb341; }
    .rk-toplist .rk-row[data-palette="ember"] { --rk-deep:#472a25; --rk-mid:#70463b; --rk-edge:#c29472; --rk-text:#f8ddc9; --rk-glow:#f8a87a45; }
    .rk-toplist .rk-row.is-me { outline: 2px solid #6ec7ff; outline-offset: -3px; }
    .rk-toplist .rk-row:hover, .rk-toplist .rk-row:focus-within { border-color: #fff0bb; }
    .rk-row-art {
      position: absolute; z-index: -1; pointer-events: none;
      inset: 0 100px 0 auto; width: 36%;
      display: grid; place-items: center; opacity: .36;
      background: radial-gradient(ellipse at 50% 48%, var(--rk-glow), transparent 68%);
    }
    .rk-row-art > img { width: 100%; height: 74px; align-self: center; object-fit: contain; }
    .rk-row.hero .rk-row-art { opacity: .91; width: 42%; animation: rkGuardianHalo 3.8s ease-in-out infinite alternate; }
    .rk-row[data-palette="violet"] .rk-row-art { animation-delay: -.9s; }
    .rk-row[data-palette="azure"] .rk-row-art { animation-delay: -1.7s; }
    @keyframes rkGuardianHalo { from { filter: brightness(.91); } to { filter: brightness(1.16); } }
    .rk-row.hero .rk-row-art > img {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: min(100%, 155px); height: calc(100% - 5px);
      filter: drop-shadow(0 0 8px var(--rk-edge));
      mask-image: linear-gradient(90deg, transparent, #000 20% 83%, #0007);
    }
    .rk-toplist .rk-pos { color: var(--rk-text); }
    .rk-toplist .rk-pos:not(.has-icon) {
      width: 33px; height: 33px; margin-inline: 2.5px;
      border: 1px solid var(--rk-edge); border-radius: 9px;
      background: linear-gradient(#ffffff20, #0003);
    }
    .rk-toplist .rk-row[data-palette="violet"] .rk-pos.has-icon { filter: hue-rotate(39deg) saturate(1.15); }
    .rk-toplist .rk-row[data-palette="azure"] .rk-pos.has-icon { filter: hue-rotate(164deg) saturate(.82); }
    .rk-toplist .rk-name, .rk-toplist .rk-primary { color: var(--rk-text); text-shadow: 0 1.5px 2px #100f21, 0 0 7px var(--rk-glow); }
    .rk-toplist .rk-name {
      min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis;
      white-space: nowrap; background: none; border: 0; padding: 0; text-align: left;
      font-family: inherit; font-size: 15px; line-height: 1.2; font-weight: 900; cursor: pointer;
    }
    .rk-toplist .rk-sub { color: #fff1e1; text-shadow: 0 1px 3px #191427; }
    .rk-toplist .rk-title-tag { padding: 2px 7px; text-shadow: none; color: var(--rk-text); background: #17152595; border: 1px solid #fff4; }
    .rk-toplist .rk-title-tag.me { color: #173b66; background: #cde9ff; }
    .rk-toplist .rk-score-col {
      min-width: min(108px, 31%); max-width: 34%; padding: 3px 6px;
      border-radius: 8px; background: linear-gradient(90deg, transparent, #100e23a0);
    }
    .rk-toplist .rk-kudos-btn { background: #22162c; color: #ffd4e5; border-color: #ed9cb68c; }
    .rk-toplist .rk-kudos-btn:hover:not(:disabled) { background: #66334e; }
    .rk-toplist .rk-primary { line-height: 1.15; }
    @container (max-width: 524px) {
      .rk-toplist .rk-row { gap: 6px; padding-inline: 6px; }
      .rk-toplist .rk-avatar { width: 34px; height: 34px; }
      .rk-toplist .rk-name-line { gap: 4px; }
      .rk-toplist .rk-primary, .rk-toplist .rk-sub { font-size: 11px; }
      .rk-row.hero .rk-row-art { inset-inline-end: 58px; opacity: .54; }
      .rk-row.hero .rk-row-art > img { width: min(100%, 106px); }
    }
    @media (max-width: 560px) {
      #ranking-modal-overlay { padding-inline: 14px; }
      .rk-panel.rk-toplist { padding-inline: 9px; }
      .rk-toplist .rk-header-pill { padding-inline: 8px; font-size: 13px; }
      .rk-toplist .rk-close-btn { right: -13px; top: -20px; }
    }
    @media (prefers-reduced-motion: reduce) {
      #ranking-modal-overlay, .rk-toplist, .rk-toplist .rk-row, .rk-toplist .rk-kudos-btn,
      .rk-row.hero .rk-row-art { animation: none; transition: none; }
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
export function openRankingTop20Modal({ scene, tab = "season", ranking = [], me = null, season = null, recentWinners = [], myUserId = null, onKudosUpdated = null } = {}) {
  injectRankingModalStylesOnce();
  document.getElementById("ranking-modal-overlay")?.remove();

  const meta = TAB_META[tab] || TAB_META.season;
  const token = getToken(scene);

  const overlay = document.createElement("div");
  overlay.id = "ranking-modal-overlay";
  overlay.className = "rk-overlay";
  overlay.innerHTML = `
    <div class="rk-panel rk-toplist" role="dialog" aria-modal="true" aria-label="Bảng xếp hạng Top 20">
      <div class="rk-header-pill">${esc(meta.title)} • TOP 20</div>
      <button class="rk-close-btn" id="rkCloseBtn" title="Đóng">
        <img src="assets/ui/shared/close.png" alt="Đóng" />
      </button>

      ${tab === "season" && season ? `<section class="rk-season">
        <b>${esc(season.name)}</b> · <small>Kết thúc ${new Date(Number(season.ends_ms)).toLocaleString("vi-VN")}</small>
        <div class="rk-season-prizes">${(season.rewards || []).map((item, index) =>
          `<div class="rk-season-prize"><img src="${seasonImageUrl(item?.icon_url)}" alt=""><span><b>Top ${index + 1}</b><br>${esc(item?.name)}</span></div>`).join("")}</div>
        ${recentWinners.length ? `<details class="rk-season-archive"><summary>Vinh danh các mùa đã chốt</summary><ul>
          ${recentWinners.map(item => `<li>${esc(item.season_name)} · Top ${Number(item.rank_position)} · ${esc(item.username || "Người chơi")} · ${Number(item.final_exp)} EXP</li>`).join("")}
        </ul></details>` : ""}
      </section>` : ""}
      <div class="rk-list" id="rkList">
        ${ranking.length ? ranking.map((r) => {
          const rank = Number(r.rank);
          const hero = Boolean(RANK_PODIUM_THEMES[rank]);
          const backdrop = rankBackdrop(rank, tab === "season" ? season?.rewards?.[rank - 1] : null);
          const avId = Math.max(1, Math.min(50, Math.floor(Number(r.active_avatar_id) || 1)));
          const isSelf = myUserId && Number(r.user_id) === Number(myUserId);
          const rankIcon = RANK_ICON_NAMES[rank];
          const posHtml = rankIcon
            ? `<div class="rk-pos has-icon" title="Hạng ${rank}">${buildDomGameIconHtml(rankIcon, hero ? 42 : 38, { pad: 0 })}</div>`
            : `<div class="rk-pos">${rank}</div>`;
          const vipHtml = buildDomVipBadgeHtml(r.vip_tier || "F", 18);
          return `
            <div class="rk-row ${hero ? "hero" : ""} ${isSelf ? "is-me" : ""}" data-palette="${backdrop.palette}" data-inspect-uid="${Number(r.user_id)}">
              <div class="rk-row-art" aria-hidden="true">${backdrop.art}</div>
              ${posHtml}
              <img class="rk-avatar" src="assets/gameplay/avatars/PNG/avatar_${String(((Math.max(1, Number(avId || 1)) - 1) % 35) + 1).padStart(2, "0")}.png" alt="" onerror="this.src='assets/gameplay/avatars/PNG/avatar_01.png'" />
              <div class="rk-info">
                <div class="rk-name-line">
                  ${vipHtml}
                  <button type="button" class="rk-name" title="Xem hồ sơ ${esc(r.username)}">${esc(r.username)}</button>
                  ${tab === "season" ? seasonTierBadge(r.season_tier || seasonRankProgress(r.exp).tier.id) : `<span class="rk-title-tag">${esc(r.title_badge || r.tier_name)}</span>`}
                  ${r.top_reward_eligible ? topBadgeHtml({ board: tab, rank_position: rank }) : ""}
                  ${isSelf ? `<span class="rk-title-tag me">BẠN</span>` : ""}
                </div>
                <div class="rk-sub">${esc(r.secondary_label || "")}</div>
              </div>
              <div class="rk-score-col">
                <div class="rk-primary">${buildDomGameIconHtml(meta.icon, meta.icon === "ecoin" ? 19 : 23, { pad: 0 })}<span>${esc(r.primary_label)}</span></div>
                <button class="rk-kudos-btn" data-uid="${r.user_id}" ${isSelf ? "disabled" : ""} title="${isSelf ? "Không thể tự thả tim" : "Thả tim vinh danh (1 lần/ngày)"}">
                  ${buildDomGameIconHtml("heart", 18, { pad: 0 })}<span class="rk-kudos-num">${Number(r.kudos_count || 0)}</span>
                </button>
              </div>
            </div>
          `;
        }).join("") : `<div style="padding:36px;text-align:center;font-weight:800;color:#7a5422;">Chưa có dữ liệu xếp hạng cho bảng này.</div>`}
      </div>

      <div class="rk-footer">
        <span>${me?.rank ? `Hạng của bạn: <b>#${me.rank}</b> • ${esc(me.primary_label)}${me.goal_hint ? ` • ${esc(me.goal_hint)}` : ""}` : esc(me?.goal_hint || "Chưa có thứ hạng cá nhân")}</span>
        ${tab === "season" && myUserId ? '<button type="button" id="rkSeasonProgressBtn" class="rk-btn rk-btn-green">Tiến độ mùa</button>' : ""}
        ${me?.top_reward_eligible && myUserId ? `<button type="button" id="rkTopRewardsBtn" class="rk-btn rk-btn-green">Quà Top ${Number(me.rank)}</button>` : ""}
        <span id="rkToast" style="font-size:12px;color:#15803d;"></span>
      </div>
    </div>
  `;
  mountRankingOverlay(overlay);
  const cleanup = lockPhaserInput(scene, overlay);

  overlay.querySelector("#rkCloseBtn").addEventListener("click", cleanup);
  overlay.querySelector("#rkSeasonProgressBtn")?.addEventListener("click", () => {
    cleanup();
    void openSeasonProgressModal({ scene, userId: myUserId });
  });
  overlay.querySelector("#rkTopRewardsBtn")?.addEventListener("click", () => {
    cleanup();
    void openRankRewardsModal({ scene });
  });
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
    const cosmetic = p.season_cosmetic;
    const art = seasonProfileArt(cosmetic);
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
        <img class="rk-prof-av" src="assets/gameplay/avatars/PNG/avatar_${String(((Math.max(1, Number(avId || 1)) - 1) % 35) + 1).padStart(2, "0")}.png" alt="" onerror="this.src='assets/gameplay/avatars/PNG/avatar_01.png'" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:19px;font-weight:900;color:#3d1f02;">${esc(p.username)}</span>
            ${seasonTierBadge(p.season_tier || seasonRankProgress(p.exp).tier.id)}
            ${p.rank ? `<span class="rk-title-tag">Hạng mùa #${Number(p.rank)}</span>` : ""}
          </div>
          <div style="font-size:12.5px;color:#78501c;margin-top:4px;">
            Nhân vật: <b>${esc(String(p.characterName || "Dark_Oracle").replace(/_/g, " "))}</b> (Skin #${p.skin_id || 1}) •
            Ecoin: <b style="color:#b45309">${Number(p.ecoin || 0).toLocaleString("vi-VN")}</b>
          </div>
        </div>
      </div>
      ${art ? `<div class="rk-season-banner" style="color:${art.light};background-image:linear-gradient(90deg,${art.dark},${art.dark}60),url('${art.background}')">
        <img src="${art.icon}" alt=""><div>
          <b>${buildDomGameIconHtml(RANK_ICON_NAMES[cosmetic.rank_position], 23, { pad: 0 })} TOP ${Number(cosmetic.rank_position)} · ${esc(cosmetic.temporary ? RANK_BOARDS[cosmetic.board]?.label : cosmetic.season_name)}</b>
          <div>${esc(cosmetic.name)}</div>
        </div>
      </div>` : ""}
      ${p.top_badges?.length ? `<div class="rk-top-badges">${p.top_badges.map(topBadgeHtml).join("")}</div>` : ""}

      <div class="rk-stat-grid">
        <div class="rk-stat-card">
          <div class="rk-stat-lbl">EXP MÙA</div>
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
export async function openSeasonProgressModal({ scene, userId } = {}) {
  if (document.getElementById("ranking-season-progress")) return;
  injectRankingModalStylesOnce();
  const overlay = document.createElement("div");
  overlay.id = "ranking-season-progress";
  overlay.className = "rk-overlay";
  overlay.innerHTML = `
    <div class="rk-panel compact" role="dialog" aria-modal="true" aria-label="Tiến độ mùa">
      <div class="rk-header-pill">TIẾN ĐỘ MÙA</div>
      <button type="button" class="rk-close-btn" aria-label="Đóng">
        <img src="assets/ui/shared/close.png" alt="">
      </button>
      <div class="rk-progress-body" aria-live="polite">Đang tải tiến độ…</div>
    </div>`;
  mountRankingOverlay(overlay);
  const cleanup = lockPhaserInput(scene, overlay);
  overlay.querySelector(".rk-close-btn").addEventListener("click", cleanup);
  overlay.addEventListener("click", event => { if (event.target === overlay) cleanup(); });
  const body = overlay.querySelector(".rk-progress-body");
  const token = getToken(scene);
  try {
    const response = await fetch("/api/ranking/season/progress", { headers: { Authorization: `Bearer ${token}` } });
    const result = response.status === 404 ? await fetchSeasonStanding(userId) : await response.json();
    if (!result?.progress) throw new Error(result?.message || "Chưa tải được tiến độ mùa.");
    const { season, wins, matches, history } = result;
    const { exp, tier, next, remaining, percent } = seasonRankProgress(result.progress.exp);
    const count = n => Number(n || 0).toLocaleString("vi-VN");
    body.innerHTML = `
      <div class="rk-progress-hero" style="--tier-color:${tier.color}">
        <img src="${seasonRankIcon(tier.id)}" alt="">
        <div class="rk-progress-info">
          <small>${esc(season.name)} · Kết thúc ${new Date(Number(season.ends_ms)).toLocaleString("vi-VN")}</small>
          <strong>${tier.name}</strong> · <b>${count(exp)} EXP</b>
          <div class="rk-progress-meter" role="progressbar" aria-label="Tiến độ đến bậc tiếp theo" aria-valuenow="${percent}">
            <span style="width:${percent}%"></span>
          </div>
          <small>${next ? `Còn ${count(remaining)} EXP để lên ${next.name}` : "Đã đạt bậc cao nhất"} · ${count(wins)} thắng / ${count(matches)} trận</small>
        </div>
      </div>
      <ol class="rk-progress-tiers">${SEASON_RANKS.map(item => `
        <li style="--tier-color:${item.color}" ${item.id === tier.id ? 'aria-current="step"' : ""} ${exp < item.minExp ? "data-locked" : ""}>
          <img src="${seasonRankIcon(item.id)}" alt=""><b>${item.name}</b><span>${count(item.minExp)} EXP</span>
        </li>`).join("")}</ol>
      <p class="rk-progress-rules">EXP từ trận PvP · Thắng +${SEASON_MATCH_EXP.win} · Hòa +${SEASON_MATCH_EXP.draw} · Thua +${SEASON_MATCH_EXP.loss}</p>
      ${history?.length ? `<section class="rk-progress-history"><b>Lịch sử mùa giải</b>
        <ul>${history.map(row => `<li>${seasonTierBadge(row.tier?.id)}
          <b>${esc(row.name)}</b> · ${count(row.exp)} EXP · ${count(row.wins)} thắng / ${count(row.matches)} trận${row.rank_position ? ` · Top ${Number(row.rank_position)}` : ""}
        </li>`).join("")}</ul></section>` : ""}
      ${response.status === 404 ? '<p class="rk-progress-history">Lịch sử mùa sẽ có sau khi máy chủ được cập nhật.</p>' : ""}`;
  } catch (error) {
    body.textContent = error.message === "Failed to fetch" ? "Chưa tải được tiến độ mùa." : error.message;
  }
}

export async function openRankRewardsModal({ scene, onRewardClaimed = null } = {}) {
  injectRankingModalStylesOnce();
  document.getElementById("ranking-rewards-overlay")?.remove();

  const token = getToken(scene);
  const overlay = document.createElement("div");
  overlay.id = "ranking-rewards-overlay";
  overlay.className = "rk-overlay";
  overlay.innerHTML = `
    <div class="rk-panel compact" role="dialog" aria-modal="true" aria-label="Quà Mốc Rank">
      <div class="rk-header-pill">QUÀ XẾP HẠNG</div>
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

  const renderRewards = async (updatedLocker) => {
    const [res, locker] = await Promise.all([fetch("/api/ranking/rewards", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).then(r => r.json()).catch(() => null), updatedLocker || rankSeasonLocker({}, token).catch(() => null)]);

    if (!res?.success && !locker) {
      body.textContent = res?.message || "Vui lòng đăng nhập để nhận Quà Mốc Rank!";
      return;
    }

    body.style.padding = "0";
    body.style.textAlign = "left";
    body.innerHTML = `
      <section class="rk-season-locker">
        <b>Bộ linh vật Top 3</b>
        <div id="rkLockerStatus" aria-live="polite"></div>
        <div class="rk-season-locker-list">
          ${(locker?.top_rewards || []).filter(item => isRankBoard(item.board)).map(item => {
            const equipped = locker.featured?.temporary && locker.featured.guardian_id === item.guardian_id;
            const inherited = Number(item.achieved_rank || item.rank_position) < Number(item.rank_position);
            const subNote = inherited
              ? `Mở kèm từ Top ${Number(item.achieved_rank)} · Avatar · Emoji · Nền hồ sơ`
              : "Avatar · Emoji · Nền hồ sơ · Trong thời gian giữ Top";
            return `<div class="rk-season-locker-row"><span class="rk-season-prize">
              <img src="${seasonImageUrl(item.icon_url)}" alt=""><span><b>${esc(item.name)}</b><br>
              ${topBadgeHtml(item)}<br><small>${subNote}</small></span></span>
              ${equipped
                ? '<button type="button" class="rk-btn" data-equip-season="">Bỏ trang bị</button>'
                : `<button type="button" class="rk-btn rk-btn-green" data-claim-top="${item.board}" data-claim-guardian="${esc(item.guardian_id)}">${item.claimed ? "Trang bị" : "Nhận bộ Top"}</button>`}</div>`;
          }).join("")}
          ${(locker?.cosmetics || []).filter(item => !item.temporary).map(item => {
            const equipped = !locker.featured?.temporary && Number(locker.featured?.season_id) === Number(item.season_id);
            return `<div class="rk-season-locker-row"><span class="rk-season-prize"><img src="${seasonImageUrl(item.icon_url)}" alt=""><span><b>${esc(item.name)}</b><br>Top ${Number(item.rank_position)} · ${esc(item.season_name)} · Vĩnh viễn</span></span>
              <button type="button" class="rk-btn rk-btn-green" data-equip-season="${equipped ? "" : Number(item.season_id)}">${equipped ? "Bỏ trang bị" : "Trang bị"}</button></div>`;
          }).join("")}
          ${!locker?.cosmetics?.length && !locker?.top_rewards?.length ? `<small>${locker ? "Vào Top 3 một bảng để nhận bộ linh vật. Top 3 Cao Thủ nhận bộ vĩnh viễn khi chốt mùa." : "Chưa tải được bộ sưu tập."}</small>` : ""}
        </div>
      </section>
      <div class="rk-footer" style="margin-top:0;margin-bottom:10px;">
        <span>${res?.success ? `Quà mốc EXP tích lũy · <b style="color:#b45309">${esc(res.tier_name)}</b> (${Number(res.exp)} EXP)` : "Chưa tải được quà mốc EXP."}</span>
        <span id="rkRewFb" style="color:#15803d;"></span>
      </div>
      <div class="rk-list" style="max-height:380px;">
        ${(res?.milestones || []).map(m => `
          <div class="rk-row" style="cursor:default;border-left:5px solid ${m.color};">
            <div style="flex:1;min-width:0;">
              <div style="font-size:14.5px;font-weight:900;color:#3d1f02;">
                ${esc(m.name)} <span style="font-size:12px;color:#78501c;font-weight:700">(Từ ${m.min_exp.toLocaleString("vi-VN")} EXP)</span>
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
    const selector = "[data-equip-season], [data-claim-top]";
    body.querySelectorAll(selector).forEach(btn => {
      btn.addEventListener("click", async () => {
        const buttons = [...body.querySelectorAll(selector)];
        buttons.forEach(button => { button.disabled = true; });
        try {
          const board = btn.dataset.claimTop;
          const guardianId = btn.dataset.claimGuardian || null;
          const data = board ? await rankSeasonLocker({
            method: "POST", body: JSON.stringify({ board, guardian_id: guardianId }),
          }, token, "/claim-top") : await rankSeasonLocker({
            method: "PUT", body: JSON.stringify({ season_id: Number(btn.dataset.equipSeason) || null }),
          }, token);
          await renderRewards(data);
          const status = body.querySelector("#rkLockerStatus");
          if (status) status.textContent = board ? "Đã trang bị hồ sơ và mở biểu cảm trong trận." : "Đã cập nhật hồ sơ.";
        } catch (error) {
          body.querySelector("#rkLockerStatus").textContent = error.message;
          buttons.forEach(button => { button.disabled = false; });
        }
      });
    });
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
