/**
 * TarotUpgradeModal — Giao diện Nâng Cấp Thẻ Bài chuẩn phong cách Chinh Phục Vũ Môn (CPVM):
 *  - Khung kem vàng viền đứt nét + tiêu đề pill vàng + nút đóng X đỏ
 *  - Phần trên 3 cột:
 *      Trái : Tỷ lệ thành công (%) + Sách Cổ May Mắn (assets/resources/Book/15.png) với nút [-] [+] & Có / Dùng
 *      Giữa : Vòng tròn hào quang xanh-vàng phát sáng chứa Thẻ Bài đang nâng cấp + huy hiệu cấp độ
 *      Phải : Khung thông tin thẻ (Tên, Hồi chiêu Lv1 -> Lv2) + nút [Nâng cấp 5K] + nút [Tỷ lệ 100% 120K]
 *  - Phần dưới: Thanh kéo ngang 1 hàng chọn toàn bộ 10 Thẻ Bài Tarot sắc nét!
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

function injectTarotUpgradeStylesOnce() {
  const old = document.getElementById("tarot-upgrade-cpvm-styles");
  if (old) old.remove();
  const st = document.createElement("style");
  st.id = "tarot-upgrade-cpvm-styles";
  st.textContent = `
    #tarot-upg-overlay {
      position: fixed; inset: 0; z-index: 99998;
      background: rgba(0, 0, 0, 0.50);
      display: flex; align-items: center; justify-content: center;
      font-family: 'Signika', 'Segoe UI', system-ui, sans-serif;
      padding: 14px; box-sizing: border-box;
      animation: tuFade 0.18s ease-out;
    }
    @keyframes tuFade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes tuPop  { from { transform: scale(0.92); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    @keyframes tuOrbIdleGlow {
      0%, 100% {
        box-shadow: inset 0 0 26px 6px rgba(56, 224, 255, 0.72), inset 0 0 10px 2px rgba(215, 250, 255, 0.85);
      }
      50% {
        box-shadow: inset 0 0 36px 11px rgba(103, 238, 255, 0.94), inset 0 0 16px 4px rgba(255, 255, 255, 0.95);
      }
    }
    @keyframes tuOrbBounce {
      0%   { transform: scale(1); }
      28%  { transform: scale(1.12); }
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

    .tu-panel {
      position: relative;
      width: 860px; max-width: 96vw;
      background: linear-gradient(180deg, #fcf4dc 0%, #f5e6be 58%, #ebd397 100%);
      border: 4px solid #ffffff; border-radius: 24px;
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.56), 0 0 0 2.5px rgba(154, 106, 26, 0.5);
      padding: 34px 22px 18px; box-sizing: border-box; color: #4a2400;
      animation: tuPop 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .tu-panel::before {
      content: ""; position: absolute; inset: 8px;
      border: 2px dashed rgba(184, 142, 42, 0.55);
      border-radius: 17px; pointer-events: none;
    }
    .tu-header-pill {
      position: absolute; top: -25px; left: 50%; transform: translateX(-50%);
      min-width: 260px; height: 48px; padding: 0 28px;
      display: flex; align-items: center; justify-content: center;
      background: linear-gradient(180deg, #ffd966 0%, #e5a324 55%, #ba7810 100%);
      border: 3px solid #7d4a08; border-radius: 26px;
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.32), inset 0 2px 1px rgba(255, 255, 255, 0.65);
      font-size: 19px; font-weight: 900; color: #4a2000;
      text-shadow: 0 1px 0 rgba(255, 248, 210, 0.85);
      white-space: nowrap;
    }
    .tu-close-btn {
      position: absolute; top: -16px; right: -16px;
      width: 44px; height: 44px; padding: 0; border: none; background: transparent;
      cursor: pointer; z-index: 5; transition: transform 0.14s ease;
    }
    .tu-close-btn img { width: 44px; height: 44px; display: block; }
    .tu-close-btn:hover { transform: scale(1.1) rotate(6deg); }

    /* PHẦN TRÊN: 3 CỘT CHUẨN CPVM */
    .tu-top {
      position: relative; z-index: 2;
      display: grid;
      grid-template-columns: 235px 1fr 270px;
      gap: 14px;
      align-items: center;
      margin-bottom: 14px;
    }

    /* Cột trái: Tỷ lệ thành công + Sách Cổ May Mắn */
    .tu-left {
      display: flex; flex-direction: column; align-items: center; text-align: center;
    }
    .tu-rate-title { font-size: 16px; font-weight: 700; color: #5c3104; }
    .tu-rate-pct {
      font-size: 32px; font-weight: 700; color: #5ec22d;
      text-shadow:
         0   -1.8px 0 #1f4d08,
         0    1.8px 0 #1f4d08,
        -1.8px 0    0 #1f4d08,
         1.8px 0    0 #1f4d08,
        -1.3px -1.3px 0 #1f4d08,
         1.3px -1.3px 0 #1f4d08,
        -1.3px  1.3px 0 #1f4d08,
         1.3px  1.3px 0 #1f4d08,
         0    3px   4px rgba(0,0,0,0.28);
      line-height: 1.1; margin: 2px 0 8px;
    }
    .tu-book-ctrl {
      display: flex; align-items: center; justify-content: center; gap: 10px;
    }
    .tu-step-btn {
      width: 38px; height: 38px; border-radius: 50%; border: 2.5px solid #0d548c;
      background: linear-gradient(180deg, #52c4ff 0%, #1682d6 65%, #0e63a8 100%);
      color: #fff; font-size: 22px; font-weight: 900; line-height: 1;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 3px 0 #094170, inset 0 2px 1px rgba(255,255,255,0.5);
      transition: transform 0.1s;
    }
    .tu-step-btn.minus {
      border-color: #64748b;
      background: linear-gradient(180deg, #cbd5e1 0%, #94a3b8 65%, #64748b 100%);
      box-shadow: 0 3px 0 #475569, inset 0 2px 1px rgba(255,255,255,0.5);
    }
    .tu-step-btn:hover:not(:disabled) { transform: scale(1.07); }
    .tu-step-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .tu-book-slot {
      width: 78px; height: 78px; border-radius: 16px;
      background: linear-gradient(180deg, #fffdf4 0%, #f3e0b0 100%);
      border: 2.5px solid #c99938;
      box-shadow: inset 0 2px 6px rgba(120,75,10,0.18), 0 3px 8px rgba(0,0,0,0.12);
      display: flex; align-items: center; justify-content: center;
      position: relative;
    }
    .tu-book-slot img { width: 64px; height: 64px; object-fit: contain; filter: drop-shadow(0 3px 5px rgba(80,20,120,0.35)); }
    .tu-book-counts {
      margin-top: 6px; font-size: 13.5px; font-weight: 900; color: #5c3104; line-height: 1.3;
    }
    .tu-buy-book-btn {
      margin-top: 6px; border: 1.8px solid #8a5208;
      background: linear-gradient(180deg, #ffe27a 0%, #e59b1c 100%);
      color: #4a2000; font-family: inherit; font-size: 11.5px; font-weight: 900;
      padding: 4px 10px; border-radius: 99px; cursor: pointer;
      box-shadow: 0 2px 0 #7a4706;
    }
    .tu-buy-book-btn:hover { filter: brightness(1.06); }
    .tu-book-hint { font-size: 10.5px; color: #8c5c18; margin-top: 3px; font-weight: 700; }

    /* Cột giữa: Vòng tròn hào quang trung tâm 3D chuẩn CPVM */
    .tu-center {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      position: relative;
      overflow: visible;
    }
    .tu-orb-stage {
      position: relative;
      width: 222px; height: 222px;
      display: flex; align-items: center; justify-content: center;
      overflow: visible;
    }
    /* Viền vàng kim loại nổi 3D */
    .tu-orb-bezel {
      position: relative;
      width: 214px; height: 214px; border-radius: 50%;
      padding: 8px; box-sizing: border-box;
      background: linear-gradient(145deg, #fff7b8 0%, #f3c43c 22%, #9a6209 48%, #ffe27a 74%, #7a4904 100%);
      box-shadow:
        0 8px 20px rgba(0, 0, 0, 0.46),
        0 0 0 2px #5c3402,
        inset 0 2px 3px rgba(255, 255, 255, 0.88),
        inset 0 -3px 5px rgba(80, 42, 0, 0.7);
      display: flex; align-items: center; justify-content: center;
      z-index: 2;
    }
    .tu-orb-bezel.bouncing {
      animation: tuOrbBounce 0.58s cubic-bezier(0.22, 1, 0.36, 1);
    }
    /* Lòng tròn xanh ngọc sâu + vòng hào quang cyan phát sáng bên trong */
    .tu-orb-core {
      position: relative;
      width: 100%; height: 100%; border-radius: 50%;
      background: radial-gradient(circle at 50% 48%, #0a4b6e 0%, #063452 46%, #031e33 82%, #021424 100%);
      border: 2px solid rgba(125, 240, 255, 0.72);
      overflow: hidden;
      display: flex; align-items: center; justify-content: center;
      animation: tuOrbIdleGlow 2.4s ease-in-out infinite;
    }
    /* Vệt bóng kính glossy phía trên */
    .tu-orb-core::before {
      content: "";
      position: absolute; top: 5px; left: 16%; right: 16%; height: 34%;
      border-radius: 50%;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.08) 65%, rgba(255, 255, 255, 0) 100%);
      pointer-events: none; z-index: 4;
    }
    /* Hạt sao nhỏ lấp lánh ở trạng thái chờ */
    .tu-idle-star {
      position: absolute; color: #e0f9ff; font-size: 11px; line-height: 1;
      pointer-events: none; z-index: 3;
      text-shadow: 0 0 6px #38e0ff, 0 0 10px #ffffff;
      animation: tuStarTwinkle var(--dur, 2.2s) ease-in-out infinite;
      animation-delay: var(--del, 0s);
    }
    .tu-orb-card {
      position: relative; z-index: 3;
      width: 108px; height: 152px; object-fit: contain;
      filter: drop-shadow(0 6px 14px rgba(0, 12, 32, 0.65));
      transition: transform 0.22s ease;
    }
    .tu-orb-lv {
      position: absolute; bottom: 7px; left: 50%; transform: translateX(-50%);
      z-index: 5;
      color: #ffffff;
      font-size: 15px; font-weight: 700; letter-spacing: 0.4px;
      text-shadow:
         0   -1.4px 0 #111111,
         0    1.4px 0 #111111,
        -1.4px 0    0 #111111,
         1.4px 0    0 #111111,
        -1px  -1px  0 #111111,
         1px  -1px  0 #111111,
        -1px   1px  0 #111111,
         1px   1px  0 #111111,
         0    2px   6px rgba(56, 224, 255, 0.85);
      white-space: nowrap;
    }
    /* Badge nguyên liệu góc dưới phải: viền vàng nổi 3D + chữ viền đen sắc nét */
    .tu-orb-corner-wrap {
      position: absolute; right: -8px; bottom: -2px; z-index: 6;
      display: flex; flex-direction: column; align-items: center;
    }
    .tu-orb-corner {
      width: 58px; height: 58px; border-radius: 50%;
      padding: 4px; box-sizing: border-box;
      background: linear-gradient(145deg, #fff6b3 0%, #eab308 35%, #8a5208 75%, #fde047 100%);
      box-shadow: 0 4px 12px rgba(0,0,0,0.45), 0 0 0 1.8px #4a2400, inset 0 1.5px 2px rgba(255,255,255,0.85);
      display: flex; align-items: center; justify-content: center;
    }
    .tu-orb-corner-in {
      width: 100%; height: 100%; border-radius: 50%;
      background: radial-gradient(circle at 45% 40%, #1e4e6e 0%, #09263d 75%, #041524 100%);
      display: flex; align-items: center; justify-content: center;
      box-shadow: inset 0 0 10px rgba(56, 224, 255, 0.5);
    }
    .tu-orb-corner-in img { width: 38px; height: 38px; object-fit: contain; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.55)); }
    .tu-corner-txt {
      margin-top: -10px;
      font-size: 13.5px; font-weight: 700; color: #ffffff;
      text-shadow:
         0   -1.4px 0 #000000,
         0    1.4px 0 #000000,
        -1.4px 0    0 #000000,
         1.4px 0    0 #000000,
        -1px  -1px  0 #000000,
         1px  -1px  0 #000000,
        -1px   1px  0 #000000,
         1px   1px  0 #000000,
         0    2px   3px rgba(0,0,0,0.85);
      white-space: nowrap;
      pointer-events: none;
    }

    /* VFX Lớp chùm tia sáng hướng tâm & hạt văng khi bấm nâng cấp */
    .tu-vfx-layer {
      position: absolute; left: 50%; top: 50%; width: 0; height: 0;
      pointer-events: none; z-index: 8; overflow: visible;
    }
    .tu-starburst-rays {
      position: absolute; left: 0; top: 0;
      width: 340px; height: 340px; border-radius: 50%;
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
      width: 220px; height: 220px; border-radius: 50%;
      border: 6px solid rgba(255, 248, 196, 0.95);
      box-shadow: 0 0 28px 8px rgba(255, 215, 64, 0.9), inset 0 0 24px rgba(255, 255, 255, 0.9);
      animation: tuFlashRing 0.65s ease-out forwards;
    }
    .tu-spark {
      position: absolute; left: 0; top: 0;
      color: var(--col, #fff7b2);
      font-size: var(--sz, 18px); font-weight: 900; line-height: 1;
      text-shadow: 0 0 8px #ffffff, 0 0 14px #facc15;
      animation: tuSparkFly var(--dur, 0.75s) cubic-bezier(0.15, 0.85, 0.3, 1) forwards;
    }

    .tu-result-msg {
      margin-top: 8px; min-height: 20px; font-size: 13px; font-weight: 900; text-align: center;
    }

    /* Cột phải: Khung thông tin thẻ + 2 nút Nâng cấp */
    .tu-right {
      background: linear-gradient(180deg, #f3deb0 0%, #e8cc8f 100%);
      border: 2px solid #c99d44; border-radius: 16px;
      padding: 12px 14px;
      box-shadow: inset 0 2px 5px rgba(120,75,10,0.14);
      display: flex; flex-direction: column; gap: 9px;
    }
    .tu-card-name { font-size: 18px; font-weight: 900; color: #4a2000; text-align: center; }
    .tu-stat-row {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      font-size: 14.5px; font-weight: 900;
    }
    .tu-stat-old { color: #5c3104; }
    .tu-stat-new { color: #16a34a; font-size: 16px; }
    .tu-ecoin-line {
      text-align: center; font-size: 12px; font-weight: 800; color: #784d18;
      background: rgba(255,255,255,0.55); border-radius: 99px; padding: 3px 10px;
    }
    .tu-action-btn {
      width: 100%; border-radius: 12px; padding: 9px 12px;
      font-family: inherit; font-size: 14.5px; font-weight: 900;
      cursor: pointer; display: flex; align-items: center; justify-content: space-between;
      transition: transform 0.1s, filter 0.1s;
    }
    .tu-action-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.06); }
    .tu-action-btn:disabled { opacity: 0.52; cursor: not-allowed; }
    .tu-btn-normal {
      border: 2.2px solid #156d37;
      background: linear-gradient(180deg, #5ce08d 0%, #26a858 60%, #1b8744 100%);
      color: #ffffff; text-shadow: 0 1.5px 2px rgba(0,40,15,0.55);
      box-shadow: 0 3px 0 #11542a, inset 0 2px 1px rgba(255,255,255,0.45);
    }
    .tu-btn-sure {
      border: 2.2px solid #8a5208;
      background: linear-gradient(180deg, #ffe066 0%, #e59b1c 60%, #c77e0e 100%);
      color: #4a2000; text-shadow: 0 1px 0 rgba(255,248,200,0.75);
      box-shadow: 0 3px 0 #7a4706, inset 0 2px 1px rgba(255,255,255,0.55);
    }
    .tu-price-pill {
      display: inline-flex; align-items: center; gap: 4px;
      background: rgba(0,0,0,0.18); padding: 2px 9px; border-radius: 99px;
      font-size: 13.5px; color: #fff;
    }
    .tu-btn-sure .tu-price-pill { background: rgba(74,32,0,0.16); color: #4a2000; }
    .tu-price-pill img { width: 17px; height: 17px; }

    /* PHẦN DƯỚI: THANH KÉO NGANG 1 HÀNG CHỌN THẺ BÀI (CHUẨN ẢNH CPVM) */
    .tu-bottom-wrap {
      position: relative; z-index: 2;
      background: rgba(255, 250, 232, 0.72);
      border: 2px solid #d4b162; border-radius: 16px;
      padding: 8px 10px 10px;
    }
    .tu-strip-head {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 12px; font-weight: 800; color: #784d18; margin-bottom: 6px; padding: 0 4px;
    }
    .tu-strip {
      display: flex; gap: 10px; overflow-x: auto; padding: 5px 4px 6px;
      user-select: none; cursor: grab;
      touch-action: pan-x;
      scrollbar-width: none; /* ẩn thanh trượt để vuốt tay/chuột tự nhiên */
      -ms-overflow-style: none;
    }
    .tu-strip::-webkit-scrollbar { display: none; }
    .tu-strip:active { cursor: grabbing; }

    .tu-slot {
      width: 142px; flex-shrink: 0;
      border-radius: 14px; overflow: hidden;
      background: linear-gradient(180deg, #fffdf6 0%, #f7ebd0 100%);
      border: 3px solid #22c55e;
      box-shadow: 0 3px 7px rgba(80,45,0,0.12);
      cursor: pointer; transition: transform 0.13s, box-shadow 0.13s;
      display: flex; flex-direction: column;
    }
    .tu-slot.lv1 {
      border-color: #22c55e;
    }
    .tu-slot.lv2 {
      border-color: #ef4444;
    }
    .tu-slot:hover { transform: translateY(-2px); }
    .tu-slot.selected {
      box-shadow: 0 0 0 3.5px rgba(250, 204, 21, 0.9), 0 6px 14px rgba(180, 100, 0, 0.28);
      transform: translateY(-3px);
    }
    .tu-slot-head {
      padding: 5px 6px; text-align: center;
      font-size: 12.5px; font-weight: 900; color: #fff;
      text-shadow: 0 1px 2px rgba(0,0,0,0.45);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%);
    }
    .tu-slot.lv2 .tu-slot-head {
      background: linear-gradient(180deg, #f87171 0%, #dc2626 100%);
    }
    .tu-slot-body {
      padding: 7px 6px 6px; display: flex; flex-direction: column; align-items: center; gap: 4px;
      position: relative;
    }
    .tu-slot-body img { width: 78px; height: 108px; object-fit: contain; pointer-events: none; -webkit-user-drag: none; }
    .tu-slot-foot {
      width: 100%; display: flex; align-items: center; justify-content: space-between;
      font-size: 11.5px; font-weight: 900; padding: 0 4px; box-sizing: border-box;
    }
    .tu-lv-tag { color: #15803d; }
    .tu-slot.lv2 .tu-lv-tag { color: #dc2626; }
    .tu-cd-tag { color: #784d18; }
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
      <div class="tu-header-pill">NÂNG CẤP THẺ BÀI</div>
      <button class="tu-close-btn" id="tuCloseBtn" title="Đóng"><img src="assets/ui/shared/close.png" alt="Đóng" /></button>
      <div id="tuContent" style="padding:40px;text-align:center;font-weight:900;">Đang tải kho thẻ bài &amp; Sách Cổ May Mắn...</div>
    </div>
  `;
  document.body.appendChild(overlay);

  if (scene?.input) scene.input.enabled = false;
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "wheel"].forEach((ev) => {
    overlay.addEventListener(ev, (e) => e.stopPropagation());
  });

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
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

  let selectedId = tarots[0].id;
  let booksUsed = 0;
  let busy = false;
  let statusMsg = "";
  let statusColor = "#15803d";
  let savedStripScroll = 0;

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

    // Ecoin thuần chỉ đạt 5% -> tối đa 50%; dùng Sách Cổ (+20%/quyển) mới vượt >50% lên 100%!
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

    contentEl.style.padding = "0";
    contentEl.style.textAlign = "left";
    contentEl.innerHTML = `
      <div class="tu-top">
        <!-- CỘT TRÁI: TỶ LỆ THÀNH CÔNG & SÁCH CỔ MAY MẮN -->
        <div class="tu-left">
          <div class="tu-rate-title">Tỷ lệ thành công</div>
          <div class="tu-rate-pct">${isMax ? "MAX" : `${totalChance}%`}</div>
          <div class="tu-book-ctrl">
            <button type="button" class="tu-step-btn minus" id="tuBookMinus" ${isMax || booksUsed <= 0 || busy ? "disabled" : ""}>−</button>
            <div class="tu-book-slot" title="Sách Cổ May Mắn (+${bookBonus}% tỷ lệ mỗi quyển)">
              <img src="assets/resources/Book/15.png" alt="Sách Cổ May Mắn" />
            </div>
            <button type="button" class="tu-step-btn" id="tuBookPlus" ${isMax || booksUsed >= maxUsable || busy ? "disabled" : ""}>+</button>
          </div>
          <div class="tu-book-counts">
            <div>Có: <b style="color:#7c3aed">${books}</b></div>
            <div>Dùng: <b style="color:#15803d">${booksUsed}</b> <span style="font-size:11px;color:#784d18">(+${booksUsed * bookBonus}%)</span></div>
          </div>
          <div class="tu-book-hint" style="margin-top:6px;background:rgba(255,255,255,0.65);border:1px dashed #c99d44;border-radius:9px;padding:4px 8px;line-height:1.35;">
            ✨ Rơi ngẫu nhiên từ<br/><b>Quiz 60s &amp; Quà Top Rank</b>
          </div>
        </div>

        <!-- CỘT GIỮA: HÀO QUANG TRUNG TÂM 3D CHỨA THẺ BÀI -->
        <div class="tu-center">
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
                <div class="tu-orb-lv">${isMax ? "★ MAX" : `Lv.${curLv}`}</div>
              </div>
              <div class="tu-orb-corner-wrap" title="Sách Cổ May Mắn đang sở hữu">
                <div class="tu-orb-corner">
                  <div class="tu-orb-corner-in">
                    <img src="assets/resources/Book/16.png" alt="" />
                  </div>
                </div>
                <div class="tu-corner-txt">${books}/${Math.max(1, booksUsed || 1)}</div>
              </div>
            </div>
          </div>
          <div class="tu-result-msg" style="color:${statusColor}">${esc(statusMsg)}</div>
        </div>

        <!-- CỘT PHẢI: THÔNG TIN THẺ + 2 NÚT NÂNG CẤP -->
        <div class="tu-right">
          <div class="tu-card-name">${esc(curTarot.name)}</div>
          <div class="tu-stat-row">
            <span class="tu-stat-old">Hồi chiêu: ${cd1} lượt</span>
            <span>→</span>
            <span class="tu-stat-new">${cd2} lượt</span>
          </div>
          <div class="tu-ecoin-line">
            Ecoin: <b>${ecoin.toLocaleString("vi-VN")}</b>${curPity > 0 && !isMax ? ` • Tích lũy: <b style="color:#15803d">+${curPity}%</b>` : ""}
          </div>
          ${isMax ? `
            <button type="button" class="tu-action-btn tu-btn-normal" disabled style="justify-content:center;">
              ★ ĐÃ ĐẠT CẤP TỐI ĐA LV.2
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
        </div>
      </div>

      <!-- PHẦN DƯỚI: THANH KÉO NGANG CHỌN 10 THẺ BÀI -->
      <div class="tu-bottom-wrap">
        <div class="tu-strip-head">
          <span>CHỌN THẺ BÀI CẦN NÂNG CẤP (${tarots.length} thẻ)</span>
          <span>◄ Vuốt ngang để chọn ►</span>
        </div>
        <div class="tu-strip" id="tuCardStrip">
          ${tarots.map(t => {
            const lv = Number(levels[t.id]) || 1;
            const isSel = t.id === selectedId;
            const cd = lv >= 2 ? (lv2Cd[t.id] ?? 2) : (lv1Cd[t.id] ?? 5);
            const img = lv >= 2
              ? `assets/resources/Tarot/Tarot_2/resize/thebai_${t.id}.png`
              : `assets/resources/Tarot/Tarot_1/resize/thebai_${t.id}.png`;
            return `
              <div class="tu-slot ${lv >= 2 ? "lv2" : "lv1"} ${isSel ? "selected" : ""}" data-tid="${t.id}">
                <div class="tu-slot-head">${esc(t.name)}</div>
                <div class="tu-slot-body">
                  <img src="${img}" alt="${esc(t.name)}" />
                  <div class="tu-slot-foot">
                    <span class="tu-lv-tag">Lv.${lv}</span>
                    <span class="tu-cd-tag">CD: ${cd}</span>
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    // Bind nút +/- Sách Cổ May Mắn
    contentEl.querySelector("#tuBookMinus")?.addEventListener("click", () => {
      if (booksUsed > 0) { booksUsed--; render(); }
    });
    contentEl.querySelector("#tuBookPlus")?.addEventListener("click", () => {
      if (booksUsed < maxUsable) { booksUsed++; render(); }
    });

    // Hiệu ứng Upgrade VFX: vòng tròn nảy scale(1.12 -> 1) + chùm tia hướng tâm trắng-vàng + hạt sáng văng ra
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
        const dist = 115 + Math.random() * 85;
        const sp = document.createElement("span");
        sp.className = "tu-spark";
        sp.textContent = sparkChars[i % sparkChars.length];
        sp.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
        sp.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist)}px`);
        sp.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 240)}deg`);
        sp.style.setProperty("--sz", `${12 + Math.round(Math.random() * 14)}px`);
        sp.style.setProperty("--dur", `${(0.55 + Math.random() * 0.32).toFixed(2)}s`);
        sp.style.setProperty("--col", sparkColors[i % sparkColors.length]);
        vfx.appendChild(sp);
      }
      setTimeout(() => { if (vfx) vfx.innerHTML = ""; }, 920);
    };

    if (shakeOrb) triggerUpgradeVfx(true);

    // Thực hiện nâng cấp (thường hoặc gói Ecoin 50%)
    const doUpgrade = async (highEcoinBoost = false) => {
      if (busy) return;
      busy = true;
      statusColor = "#b45309";
      statusMsg = "⏳ Đang truyền ma lực nâng cấp...";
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
              ? `🌟 ĐẠI THÀNH CÔNG! Lên Lv.2 & hoàn ${Number(r.refund || 0).toLocaleString("vi-VN")} Ecoin!`
              : `🎉 NÂNG CẤP THÀNH CÔNG! ${curTarot.name} đã lên Lv.2!`;
          } else {
            statusColor = "#dc2626";
            statusMsg = `💥 Thất bại (${r.chance}%) • +${pityStep}% tích lũy (Ecoin tối đa ${ecoinMaxRate}%, dùng Sách Cổ để vượt!)`;
          }
          busy = false;
          render(Boolean(r.upgraded));
          return;
        } else {
          statusColor = "#b91c1c";
          statusMsg = `❌ ${r?.message || "Nâng cấp thất bại"}`;
        }
      } catch {
        statusColor = "#b91c1c";
        statusMsg = "❌ Lỗi kết nối máy chủ";
      }
      busy = false;
      render(false);
    };

    contentEl.querySelector("#tuUpgradeNormalBtn")?.addEventListener("click", () => doUpgrade(false));
    contentEl.querySelector("#tuUpgradeSureBtn")?.addEventListener("click", () => doUpgrade(true));

    // Vuốt ngang 1:1 mượt bằng chuột hoặc cảm ứng (không thanh cuộn, giữ nguyên vị trí khi chọn thẻ)
    const strip = contentEl.querySelector("#tuCardStrip");
    if (strip) {
      strip.scrollLeft = savedStripScroll;
      strip.addEventListener("scroll", () => { savedStripScroll = strip.scrollLeft; });

      let isDown = false, startX = 0, startScroll = 0, dragged = false;
      strip.addEventListener("pointerdown", (e) => {
        isDown = true;
        dragged = false;
        startX = e.clientX;
        startScroll = strip.scrollLeft;
      });
      strip.addEventListener("pointermove", (e) => {
        if (!isDown) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 5) dragged = true;
        strip.scrollLeft = startScroll - dx;
      });
      const endDrag = () => { isDown = false; };
      strip.addEventListener("pointerup", endDrag);
      strip.addEventListener("pointercancel", endDrag);
      strip.addEventListener("pointerleave", endDrag);

      strip.querySelectorAll(".tu-slot").forEach(slot => {
        slot.addEventListener("click", () => {
          if (dragged) return;
          selectedId = Number(slot.dataset.tid);
          booksUsed = 0;
          statusMsg = "";
          render();
        });
      });
    }
  };

  render();
}
