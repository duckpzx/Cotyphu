// =============================================================================
// src/scenes/components/tarotUpgradeStyles.js — TarotUpgradeModal Stylesheet
// =============================================================================
import { ensureSharedModalTokens } from "../../utils/sharedModalTokens.js";

export function injectTarotUpgradeStylesOnce() {
  ensureSharedModalTokens();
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

