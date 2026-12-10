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

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtShort(n) {
  const v = Number(n || 0);
  if (v >= 1000000) return `${(v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1)}M`;
  if (v >= 1000) return `${Math.round(v / 1000)}K`;
  return String(v);
}

// Tạo texture chữ "LV 1 / LV 2" nghiêng vàng kem viền mảnh đồng bộ 100% TarotScene
const _lvBadgeCache = {};
function getLvBadgeInfo(lv, cardW = 104) {
  const key = `${lv}_${cardW}`;
  if (_lvBadgeCache[key]) return _lvBadgeCache[key];
  const prefixSize = Math.max(13, Math.round(cardW * 0.105));
  const numSize = Math.max(24, Math.round(cardW * 0.215));
  const DPR = 2;
  const padX = 8, padY = 6, gap = 3;

  const tmp = document.createElement("canvas").getContext("2d");
  tmp.font = `italic 800 ${prefixSize}px 'Baloo 2', 'Signika', sans-serif`;
  const wPref = Math.ceil(tmp.measureText("LV").width);
  tmp.font = `italic 800 ${numSize}px 'Baloo 2', 'Signika', sans-serif`;
  const wNum = Math.ceil(tmp.measureText(String(lv)).width);

  const cw = wPref + gap + wNum + padX * 2 + 4;
  const ch = numSize + padY * 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * DPR;
  cvs.height = ch * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);

  const baseY = padY + numSize * 0.84;
  const drawGoldPart = (text, px, py, fs, strokeW) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.transform(1, 0, -0.14, 1, 0, 0);
    ctx.font = `800 ${fs}px 'Baloo 2', 'Signika', sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 2.0;
    ctx.shadowOffsetY = 1.4;
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = "#2f1604";
    ctx.strokeText(text, 0, 0);
    ctx.restore();

    ctx.lineWidth = strokeW;
    ctx.strokeStyle = "#2f1604";
    ctx.strokeText(text, 0, 0);

    const g = ctx.createLinearGradient(0, -fs * 0.80, 0, fs * 0.06);
    g.addColorStop(0, "#fffef0");
    g.addColorStop(0.52, "#ffe169");
    g.addColorStop(1, "#e29a20");
    ctx.fillStyle = g;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  drawGoldPart("LV", padX, baseY - 1, prefixSize, Math.max(2.1, prefixSize * 0.16));
  drawGoldPart(String(lv), padX + wPref + gap, baseY, numSize, Math.max(2.9, numSize * 0.125));

  const info = { url: cvs.toDataURL(), w: cw, h: ch };
  _lvBadgeCache[key] = info;
  return info;
}

// Tạo ngôi sao vàng 3D bầu tròn đồng bộ 100% TarotScene
let _goldenStarUrl = null;
function getGoldenStarUrl() {
  if (_goldenStarUrl) return _goldenStarUrl;
  const DPR = 3, S = 16;
  const cvs = document.createElement("canvas");
  cvs.width = S * DPR;
  cvs.height = S * DPR;
  const ctx = cvs.getContext("2d");
  ctx.scale(DPR, DPR);
  const cx = S / 2, cy = S / 2 + 0.3, outerR = 6.3, innerR = 3.1;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push({ x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad });
  }
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const rF = 0.30;
    const p1x = curr.x + (prev.x - curr.x) * rF;
    const p1y = curr.y + (prev.y - curr.y) * rF;
    const p2x = curr.x + (next.x - curr.x) * rF;
    const p2y = curr.y + (next.y - curr.y) * rF;
    if (i === 0) ctx.moveTo(p1x, p1y);
    else ctx.lineTo(p1x, p1y);
    ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
  }
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = 2.0;
  ctx.strokeStyle = "#522204";
  ctx.stroke();

  const g = ctx.createLinearGradient(0, cy - outerR, 0, cy + outerR);
  g.addColorStop(0.0, "#fffce0");
  g.addColorStop(0.45, "#ffd43b");
  g.addColorStop(1.0, "#e07b00");
  ctx.fillStyle = g;
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.ellipse(cx - 1.3, cy - 2.3, 2.0, 1.2, -0.4, 0, Math.PI * 2);
  ctx.fill();

  _goldenStarUrl = cvs.toDataURL();
  return _goldenStarUrl;
}

function injectTarotUpgradeStylesOnce() {
  const old = document.getElementById("tarot-upgrade-cpvm-styles");
  if (old) old.remove();
  const st = document.createElement("style");
  st.id = "tarot-upgrade-cpvm-styles";
  st.textContent = `
    #tarot-upg-overlay {
      position: absolute;
      inset: 0;
      z-index: 99998;
      background: rgba(8, 16, 36, 0.72);
      backdrop-filter: blur(3px);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Signika', 'Nunito', 'Segoe UI', sans-serif;
      padding: 16px 20px;
      box-sizing: border-box;
      animation: tuFade 0.16s ease-out;
    }
    @keyframes tuFade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes tuPop  { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    @keyframes tuOrbIdleGlow {
      0%, 100% {
        box-shadow: inset 0 0 22px 5px rgba(56, 224, 255, 0.65), inset 0 0 8px 2px rgba(215, 250, 255, 0.82);
      }
      50% {
        box-shadow: inset 0 0 34px 10px rgba(103, 238, 255, 0.94), inset 0 0 14px 4px rgba(255, 255, 255, 0.96);
      }
    }
    @keyframes tuOrbBounce {
      0%   { transform: scale(1); }
      28%  { transform: scale(1.11); }
      55%  { transform: scale(0.97); }
      78%  { transform: scale(1.04); }
      100% { transform: scale(1); }
    }
    @keyframes tuStarTwinkle {
      0%, 100% { opacity: 0.25; transform: scale(0.65) rotate(0deg); }
      50%      { opacity: 1;    transform: scale(1.15) rotate(25deg); }
    }
    @keyframes tuStarburst {
      0%   { opacity: 0; transform: translate(-50%, -50%) scale(0.35) rotate(0deg); }
      22%  { opacity: 1; transform: translate(-50%, -50%) scale(1.08) rotate(18deg); }
      70%  { opacity: 0.92; transform: translate(-50%, -50%) scale(1.28) rotate(42deg); }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(1.48) rotate(60deg); }
    }
    @keyframes tuFlashRing {
      0%   { opacity: 0.95; transform: translate(-50%, -50%) scale(0.6); }
      100% { opacity: 0;    transform: translate(-50%, -50%) scale(1.65); }
    }
    @keyframes tuSparkFly {
      0%   { opacity: 1; transform: translate(-50%, -50%) scale(0.5) rotate(0deg); }
      30%  { opacity: 1; transform: translate(calc(-50% + var(--tx) * 0.45), calc(-50% + var(--ty) * 0.45)) scale(1.25) rotate(var(--rot)); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0.2) rotate(calc(var(--rot) * 2)); }
    }

    /* Khung FriendPanel kem lanh chuẩn đồng bộ Tạo Phòng & Xem Hiệu Ứng */
    .tu-panel {
      position: relative;
      width: min(868px, 100%);
      display: flex;
      flex-direction: column;
      background:
        repeating-linear-gradient(45deg, rgba(186, 160, 116, 0.048) 0px, rgba(186, 160, 116, 0.048) 1px, transparent 1px, transparent 8px),
        repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.065) 0px, rgba(255, 255, 255, 0.065) 1px, transparent 1px, transparent 8px),
        linear-gradient(180deg, #fcf4dc 0%, #f5e6be 58%, #ebd397 100%);
      border: 3px solid #ffffff;
      border-radius: 20px;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.48), 0 0 0 2px rgba(154, 106, 26, 0.42);
      box-sizing: border-box;
      color: #4a2400;
      animation: tuPop 0.18s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .tu-panel::before {
      content: "";
      position: absolute;
      inset: 52px 8px 8px 8px;
      border: 1.35px dashed rgba(154, 120, 62, 0.50);
      border-top: none;
      border-radius: 0 0 13px 13px;
      pointer-events: none;
      z-index: 1;
    }

    /* Thanh tiêu đề xanh lá caro dịu đồng bộ Tạo Phòng / Xem Hiệu Ứng */
    .tu-green-hdr {
      position: relative;
      z-index: 4;
      margin: -3px -3px 0 -3px;
      height: 50px;
      flex-shrink: 0;
      border-radius: 19px 19px 0 0;
      background:
        repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.038) 0 22px, transparent 22px 44px),
        repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.028) 0 22px, transparent 22px 44px),
        linear-gradient(90deg, rgba(18, 96, 10, 0.46) 0%, rgba(24, 114, 14, 0.14) 2.2%, transparent 4.5%, transparent 95.5%, rgba(24, 114, 14, 0.14) 97.8%, rgba(18, 96, 10, 0.46) 100%),
        linear-gradient(180deg, #a8f660 0%, #74dd44 12%, #51c232 48%, #3cab26 85%, #2f941d 100%);
      border: 1.4px solid rgba(32, 118, 20, 0.75);
      border-bottom: 1.8px solid #247c18;
      box-shadow: 0 2px 5px rgba(60, 42, 10, 0.22), inset 0 2px 8px rgba(235, 255, 175, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .tu-green-title {
      font-size: 22px;
      font-weight: 900;
      color: #fff5c8;
      paint-order: stroke fill;
      -webkit-text-stroke: 4px #2d2207;
      letter-spacing: 0.2px;
      user-select: none;
    }

    .tu-close-btn {
      position: absolute;
      top: -15px;
      right: -15px;
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      z-index: 10;
      transition: transform 0.14s ease;
    }
    .tu-close-btn img { width: 44px; height: 44px; display: block; pointer-events: none; }
    .tu-close-btn:hover { transform: scale(1.08) rotate(6deg); }

    #tuContent {
      position: relative;
      z-index: 2;
      padding: 15px 18px 16px;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 13px;
    }

    /* ── TẦNG TRÊN: 3 CỘT CÂN XỨNG (Trái = Sách Cổ | Giữa = Đài Tròn Mở | Phải = Info & Nút) ── */
    .tu-top-row {
      display: grid;
      grid-template-columns: 1fr 222px 1.06fr;
      gap: 14px;
      align-items: stretch;
    }

    /* Khay lõm 3D đồng bộ Tạo Phòng / Xem Hiệu Ứng */
    .tu-recessed {
      background: linear-gradient(180deg, #dcc597 0%, #e7d5ae 30%, #f2e5c6 100%);
      border: 1.3px solid rgba(168, 128, 66, 0.62);
      border-radius: 14px;
      box-shadow: inset 0 2px 5px rgba(120, 84, 30, 0.20), 0 1.5px 0 rgba(255, 252, 240, 0.78);
      box-sizing: border-box;
    }

    /* Cột trái: Khay Sách Cổ May Mắn & Tỷ lệ thành công */
    .tu-left-box {
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 9px;
    }
    .tu-rate-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    .tu-rate-label {
      font-size: 11.5px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.35px;
      color: #6e3d08;
    }
    .tu-rate-val {
      font-size: 24px;
      font-weight: 900;
      line-height: 1;
      color: #4dc424;
      paint-order: stroke fill;
      -webkit-text-stroke: 2.8px #1c4a08;
      text-shadow: 0 1.5px 2px rgba(0, 0, 0, 0.22);
    }
    .tu-rate-val.max {
      color: #ffbd2e;
      -webkit-text-stroke: 2.8px #662e00;
    }
    .tu-prog-track {
      width: 100%;
      height: 9px;
      border-radius: 999px;
      background: rgba(132, 96, 44, 0.28);
      border: 1px solid rgba(154, 114, 52, 0.55);
      overflow: hidden;
      box-shadow: inset 0 1.5px 3px rgba(68, 42, 8, 0.28);
    }
    .tu-prog-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #52e877 0%, #1ea63c 100%);
      transition: width 0.24s ease;
    }
    .tu-prog-fill.max {
      background: linear-gradient(90deg, #ffe05c 0%, #f08c00 100%);
    }

    .tu-book-ctrl {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 13px;
      margin: 2px 0;
    }
    .tu-step-btn {
      width: 39px;
      height: 39px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background-color: transparent;
      background-image: url("assets/ui/shared/plus_minus.png");
      background-size: 200% 100%;
      background-repeat: no-repeat;
      background-position: 100% 50%;
      cursor: pointer;
      flex-shrink: 0;
      filter: drop-shadow(0 3px 5px rgba(2, 60, 120, 0.30));
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .tu-step-btn.minus { background-position: 0% 50%; }
    .tu-step-btn:hover:not(:disabled) { transform: scale(1.08); filter: drop-shadow(0 4px 7px rgba(2, 60, 120, 0.40)) brightness(1.06); }
    .tu-step-btn:active:not(:disabled) { transform: scale(0.94); }
    .tu-step-btn:disabled { filter: grayscale(1) drop-shadow(0 2px 3px rgba(0, 0, 0, 0.2)); opacity: 0.72; cursor: not-allowed; }

    .tu-book-slot {
      width: 68px;
      height: 68px;
      border-radius: 14px;
      background: linear-gradient(180deg, #fffdf4 0%, #f3e0b0 100%);
      border: 2.2px solid #c99938;
      box-shadow: inset 0 2px 5px rgba(120,75,10,0.18), 0 3px 7px rgba(0,0,0,0.12);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .tu-book-slot img { width: 55px; height: 55px; object-fit: contain; filter: drop-shadow(0 3px 5px rgba(80,20,120,0.35)); }

    .tu-book-summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(255, 249, 226, 0.86);
      border: 1px solid rgba(182, 140, 66, 0.48);
      border-radius: 9px;
      padding: 5.5px 10px;
      font-size: 11.8px;
      font-weight: 800;
      color: #542d06;
    }
    .tu-book-hint {
      text-align: center;
      font-size: 10.6px;
      font-weight: 700;
      color: #7c5119;
      line-height: 1.25;
    }

    /* Cột giữa: Vòng Tròn Hoàng Kim đứng nổi trực tiếp trên nền kem lanh (không đóng hộp xanh!) */
    .tu-center-col {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: visible;
    }
    /* Vầng hào quang ấm dịu phía sau vòng tròn trên nền kem */
    .tu-center-halo {
      position: absolute;
      width: 224px;
      height: 224px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255, 224, 120, 0.44) 0%, rgba(255, 210, 90, 0.14) 55%, rgba(255, 210, 90, 0) 74%);
      pointer-events: none;
      z-index: 0;
    }
    .tu-orb-stage {
      position: relative;
      z-index: 2;
      width: 204px;
      height: 204px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: visible;
    }
    .tu-orb-bezel {
      position: relative;
      width: 196px;
      height: 196px;
      border-radius: 50%;
      padding: 7.5px;
      box-sizing: border-box;
      background: linear-gradient(145deg, #fff7b8 0%, #f3c43c 22%, #9a6209 48%, #ffe27a 74%, #7a4904 100%);
      box-shadow:
        0 10px 24px rgba(72, 42, 4, 0.36),
        0 0 0 2px #5c3402,
        inset 0 2px 3px rgba(255, 255, 255, 0.90),
        inset 0 -3px 5px rgba(80, 42, 0, 0.68);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2;
    }
    .tu-orb-bezel.bouncing {
      animation: tuOrbBounce 0.58s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .tu-orb-core {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      background: radial-gradient(circle at 50% 48%, #126285 0%, #083d5a 52%, #031e33 85%, #021424 100%);
      border: 2px solid rgba(125, 240, 255, 0.78);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: tuOrbIdleGlow 2.4s ease-in-out infinite;
    }
    .tu-orb-core::before {
      content: "";
      position: absolute;
      top: 4px; left: 16%; right: 16%; height: 32%;
      border-radius: 50%;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.44) 0%, rgba(255, 255, 255, 0.08) 65%, rgba(255, 255, 255, 0) 100%);
      pointer-events: none;
      z-index: 4;
    }
    .tu-idle-star {
      position: absolute;
      color: #e0f9ff;
      font-size: 11px;
      line-height: 1;
      pointer-events: none;
      z-index: 3;
      text-shadow: 0 0 6px #38e0ff, 0 0 10px #ffffff;
      animation: tuStarTwinkle var(--dur, 2.2s) ease-in-out infinite;
      animation-delay: var(--del, 0s);
    }
    .tu-orb-card {
      position: relative;
      z-index: 3;
      width: 98px;
      height: 140px;
      object-fit: contain;
      filter: drop-shadow(0 6px 12px rgba(0, 12, 32, 0.65));
    }

    /* Nhãn 3D Jelly chuẩn jellyBadge.js ôm gọn chân vòng tròn */
    .tu-jb {
      position: relative;
      overflow: hidden;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 4px 13px 4.5px;
      border-radius: 9px;
      font-size: 11.8px;
      font-weight: 900;
      color: #ffffff;
      paint-order: stroke fill;
      line-height: 1.15;
      white-space: nowrap;
      z-index: 5;
    }
    .tu-jb::before {
      content: "";
      position: absolute;
      top: 1.5px; left: 2px; right: 2px; height: 48%;
      border-radius: 7px;
      background: linear-gradient(180deg, rgba(255,255,255,0.72), rgba(255,255,255,0.18) 58%, rgba(255,255,255,0));
      pointer-events: none;
    }
    .tu-jb > span { position: relative; z-index: 1; }
    .tu-jb.purple { background: linear-gradient(180deg,#f8a8ff,#aa22f5 45%,#6d00cc 88%,#ec99ff); border:1.2px solid #390070; box-shadow:0 2px 0 #410080, 0 3px 6px rgba(45,0,96,.38); -webkit-text-stroke:2.1px #2c0059; }
    .tu-jb.gold   { background: linear-gradient(180deg,#fff366,#ff9900 45%,#de4500 88%,#ffd95c); border:1.2px solid #731e00; box-shadow:0 2px 0 #852200, 0 3px 6px rgba(90,30,0,.35); -webkit-text-stroke:2.1px #591600; }
    .tu-orb-badge { margin-top: -14px; }

    /* VFX Lớp chùm tia sáng & hạt văng khi nâng cấp */
    .tu-vfx-layer {
      position: absolute; left: 50%; top: 50%; width: 0; height: 0;
      pointer-events: none; z-index: 8; overflow: visible;
    }
    .tu-starburst-rays {
      position: absolute; left: 0; top: 0;
      width: 320px; height: 320px; border-radius: 50%;
      background:
        repeating-conic-gradient(
          from 0deg,
          rgba(255, 255, 255, 0.96) 0deg 5deg,
          rgba(255, 224, 102, 0.85) 5deg 10deg,
          rgba(255, 215, 0, 0) 10deg 22.5deg
        );
      -webkit-mask-image: radial-gradient(circle, rgba(0,0,0,1) 24%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0) 72%);
      mask-image: radial-gradient(circle, rgba(0,0,0,1) 24%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0) 72%);
      filter: drop-shadow(0 0 14px rgba(255, 230, 120, 0.95));
      animation: tuStarburst 0.78s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .tu-flash-ring {
      position: absolute; left: 0; top: 0;
      width: 210px; height: 210px; border-radius: 50%;
      border: 6px solid rgba(255, 248, 196, 0.95);
      box-shadow: 0 0 28px 8px rgba(255, 215, 64, 0.9), inset 0 0 24px rgba(255, 255, 255, 0.9);
      animation: tuFlashRing 0.65s ease-out forwards;
    }
    .tu-spark {
      position: absolute; left: 0; top: 0;
      color: var(--col, #fff7b2);
      font-size: var(--sz, 16px); font-weight: 900; line-height: 1;
      text-shadow: 0 0 8px #ffffff, 0 0 14px #facc15;
      animation: tuSparkFly var(--dur, 0.75s) cubic-bezier(0.15, 0.85, 0.3, 1) forwards;
    }

    /* Cột phải: Thông tin thẻ + Số dư Ecoin + 2 nút Candy 3D */
    .tu-right-box {
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 9px;
    }
    .tu-right-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .tu-card-name {
      font-size: 18px;
      font-weight: 900;
      color: #4a2400;
      line-height: 1.1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tu-ecoin-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 27px;
      box-sizing: border-box;
      padding: 0 10px 0 5px;
      border-radius: 999px;
      background: linear-gradient(180deg, #ffffff 0%, #faf3e4 54%, #e9dcc2 100%);
      border: 1px solid rgba(176, 138, 76, 0.62);
      box-shadow: 0 2px 4px rgba(105, 76, 30, 0.16), inset 0 1.5px 2px rgba(255, 255, 255, 0.94);
      font-size: 12px;
      font-weight: 900;
      color: #542d06;
      flex-shrink: 0;
    }
    .tu-ecoin-pill img { width: 17px; height: 17px; object-fit: contain; display: block; }

    .tu-stats-block {
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding: 7px 10px;
      background: rgba(255, 249, 226, 0.80);
      border: 1px solid rgba(182, 140, 66, 0.44);
      border-radius: 10px;
    }
    .tu-stat-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12.2px;
      font-weight: 800;
      color: #542d06;
    }
    .tu-stat-left {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .tu-orb-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      flex-shrink: 0;
      border: 1.4px solid #ffffff;
      box-shadow: 0 1px 2.5px rgba(60, 30, 5, 0.35);
    }
    .tu-orb-dot.blue  { background: radial-gradient(circle at 32% 30%, #b5ecff, #1ca6f2 60%, #0956a8 100%); }
    .tu-orb-dot.green { background: radial-gradient(circle at 32% 30%, #b4ff9f, #2dc956 60%, #117a2c 100%); }
    .tu-stat-val-ok   { color: #15803d; font-weight: 900; }

    .tu-btn-stack {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .tu-action-btn {
      position: relative;
      overflow: hidden;
      width: 100%;
      border: none;
      border-radius: 999px;
      padding: 9px 13px;
      font-family: 'Signika', sans-serif;
      font-size: 13.5px;
      font-weight: 900;
      color: #ffffff;
      paint-order: stroke fill;
      -webkit-text-stroke: 2.2px #24303c;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .tu-action-btn::before {
      content: "";
      position: absolute;
      top: 2.5px; left: 11px; right: 11px; height: 43%;
      border-radius: 999px;
      background: linear-gradient(180deg, rgba(255,255,255,0.58), rgba(255,255,255,0.05));
      pointer-events: none;
    }
    .tu-action-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.06); }
    .tu-action-btn:active:not(:disabled) { transform: translateY(1px) scale(0.98); }
    .tu-action-btn:disabled { cursor: default; }

    .tu-btn-normal {
      background: linear-gradient(180deg, #98ee3b 0%, #4ec214 52%, #228e06 100%);
      box-shadow: 0 3.5px 8px rgba(24, 110, 0, 0.34), inset 0 -3px 5px rgba(16, 98, 0, 0.45), inset 0 1.5px 2px rgba(255,255,255,0.78);
    }
    .tu-btn-sure {
      background: linear-gradient(180deg, #ffe047 0%, #ff9d00 52%, #e06600 100%);
      box-shadow: 0 3.5px 8px rgba(140, 62, 0, 0.34), inset 0 -3px 5px rgba(175, 68, 0, 0.44), inset 0 1.5px 2px rgba(255,255,255,0.82);
    }
    .tu-btn-max {
      background: linear-gradient(180deg, #d8cab0 0%, #b5a07a 54%, #8f7a55 100%);
      box-shadow: 0 3px 6px rgba(85, 60, 18, 0.26), inset 0 -2.5px 4px rgba(88, 66, 26, 0.38), inset 0 1.5px 2px rgba(255,255,255,0.72);
      justify-content: center;
      padding: 10px 14px;
      font-size: 13.5px;
    }
    .tu-price-pill {
      position: relative;
      z-index: 1;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: rgba(0, 0, 0, 0.22);
      padding: 2px 9px 2px 6px;
      border-radius: 99px;
      font-size: 12.2px;
      font-weight: 900;
      white-space: nowrap;
    }
    .tu-price-pill img { width: 16px; height: 16px; object-fit: contain; display: block; }

    .tu-result-msg {
      min-height: 16px;
      font-size: 11.6px;
      font-weight: 900;
      text-align: center;
      line-height: 1.25;
    }

    /* ── TẦNG DƯỚI: 1 KHAY XANH BIỂN SÂU DUY NHẤT HIỆN TRỌN ĐÚNG 5 THẺ / TRANG ── */
    .tu-dock {
      position: relative;
      border-radius: 15px;
      background: linear-gradient(180deg, #0d4a63 0%, #176c8c 100%);
      border: 2px solid rgba(108, 224, 255, 0.78);
      box-shadow:
        0 1.5px 0 rgba(255, 255, 255, 0.58),
        inset 0 7px 14px rgba(2, 19, 28, 0.62),
        inset 0 0 0 3px rgba(3, 24, 36, 0.36);
      padding: 12px 12px 11px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .tu-dock::before {
      content: "";
      position: absolute;
      inset: 5px;
      border: 1.1px dashed rgba(182, 239, 255, 0.28);
      border-radius: 10px;
      pointer-events: none;
      z-index: 1;
    }

    .tu-page-arrow {
      position: relative;
      z-index: 3;
      width: 40px;
      height: 40px;
      padding: 0;
      flex-shrink: 0;
      border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.80);
      background: radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.34), rgba(220, 244, 255, 0.16));
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.12s ease, opacity 0.15s ease, filter 0.15s ease;
    }
    .tu-page-arrow img {
      width: 46px;
      height: 46px;
      object-fit: contain;
      pointer-events: none;
      display: block;
    }
    .tu-page-arrow.prev img { transform: scaleX(-1); }
    .tu-page-arrow:hover:not(:disabled) { transform: scale(1.07); filter: brightness(1.08); }
    .tu-page-arrow:active:not(:disabled) { transform: scale(0.94); }
    .tu-page-arrow:disabled { opacity: 0.32; filter: grayscale(1); cursor: default; }

    .tu-five-grid {
      position: relative;
      z-index: 2;
      flex: 1;
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 10px;
      justify-items: center;
      align-items: center;
    }

    /* Thẻ bài trần full-art đồng bộ 100% TarotScene & Xem Hiệu Ứng */
    .tu-slot {
      position: relative;
      width: 104px;
      height: 152px;
      border: none;
      padding: 0;
      background: transparent;
      border-radius: 8px;
      font-family: 'Signika', sans-serif;
      cursor: pointer;
      transition: transform 0.13s ease, filter 0.13s ease;
      filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.40));
    }
    .tu-slot:hover { transform: translateY(-2px); filter: brightness(1.06) drop-shadow(0 4px 8px rgba(0, 0, 0, 0.44)); }
    .tu-slot.selected {
      box-shadow: 0 0 0 2.5px #ffffff, 0 0 0 4.8px #28c5ff, 0 0 16px rgba(40, 197, 255, 0.90);
      transform: translateY(-2px);
      z-index: 3;
    }
    .tu-slot > img {
      width: 100%;
      height: 100%;
      object-fit: fill;
      display: block;
      border-radius: 8px;
      pointer-events: none;
    }
    .tu-slot-lv-img {
      position: absolute;
      bottom: 21px;
      left: 3px;
      display: block;
      pointer-events: none;
    }
    .tu-slot-bar {
      position: absolute;
      left: 5px;
      right: 5px;
      bottom: 5px;
      height: 19px;
      border-radius: 0 0 4px 4px;
      background: rgba(12, 8, 5, 0.85);
      border-top: 1px solid rgba(255, 220, 125, 0.55);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 5px;
      font-family: 'Signika', sans-serif;
      font-size: 10.8px;
      font-weight: 700;
      color: #ffffff;
      paint-order: stroke fill;
      -webkit-text-stroke: 1.6px #090502;
      pointer-events: none;
    }
    .tu-slot-stars {
      display: inline-flex;
      align-items: center;
      gap: 1px;
    }
    .tu-slot-star-img {
      width: 10.5px;
      height: 10.5px;
      object-fit: contain;
      display: block;
    }

    /* Chấm phân trang nhỏ gọn tinh tế dưới khay xanh */
    .tu-page-dots {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      margin-top: -5px;
    }
    .tu-dot {
      width: 8px;
      height: 8px;
      border-radius: 99px;
      border: none;
      padding: 0;
      background: rgba(140, 102, 42, 0.36);
      cursor: pointer;
      transition: all 0.16s ease;
    }
    .tu-dot.active {
      width: 22px;
      background: linear-gradient(90deg, #2cb8ff, #0a78d4);
      box-shadow: 0 1px 4px rgba(10, 100, 190, 0.45);
    }
  `;
  document.head.appendChild(st);
}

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
      ? `assets/resources/Tarot/Tarot_2/resize/thebai_${curTarot.id}.png`
      : `assets/resources/Tarot/Tarot_1/resize/thebai_${curTarot.id}.png`;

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
              <img src="assets/resources/Book/15.png" alt="Sách Cổ May Mắn" />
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
              ? `assets/resources/Tarot/Tarot_2/resize/thebai_${t.id}.png`
              : `assets/resources/Tarot/Tarot_1/resize/thebai_${t.id}.png`;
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
