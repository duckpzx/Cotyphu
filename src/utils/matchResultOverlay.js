import { SERVER_URL } from "../config.js";
import { getCandyButtonDataURL } from "./candyButton.js";
import { getCreamLinenDataURL } from "./creamPanel.js";
import { LUCK_BOOK_URL } from "./tarotCardVisuals.js";
import { seasonRankIcon, seasonRankProgress } from "../shared/seasonRanks.js";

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
        font-family: "Signika", sans-serif;
        user-select: none;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: radial-gradient(circle at 50% 38%, #2e8ce0 0%, #1654a2 62%, #0c356c 100%);
        opacity: 0;
        transition: opacity 240ms ease;
      }
      .cpvm-res-root.show { opacity: 1; }

      /* Tia nắng xanh tĩnh phía sau bảng (không xoay) */
      .cpvm-sunburst {
        position: absolute;
        left: 50%;
        top: 42%;
        width: 170vmax;
        height: 170vmax;
        margin-left: -85vmax;
        margin-top: -85vmax;
        background: repeating-conic-gradient(from -10deg, rgba(112, 204, 255, 0.26) 0deg 14deg, rgba(16, 82, 160, 0.0) 14deg 28deg);
        pointer-events: none;
        z-index: 1;
      }

      /* Ngôi sao trắng lấp lánh trên nền tia sáng xanh */
      .cpvm-bg-stars {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 2;
      }
      .cpvm-star-tw {
        transform-box: fill-box;
        transform-origin: center;
        animation: cpvmStarTwinkle 2.4s ease-in-out infinite;
      }
      .cpvm-star-tw:nth-child(2n) { animation-delay: 0.7s; animation-duration: 2.9s; }
      .cpvm-star-tw:nth-child(3n) { animation-delay: 1.3s; animation-duration: 2.1s; }
      @keyframes cpvmStarTwinkle {
        0%, 100% { opacity: 0.42; transform: scale(0.84) rotate(0deg); }
        50%      { opacity: 1;    transform: scale(1.16) rotate(12deg); }
      }

      /* Hoạt ảnh xuất hiện sống động cho đống xu, chữ THẮNG, bảng kem và từng hàng */
      @keyframes cpvmCoinsRise {
        0%   { opacity: 0; transform: translateX(-50%) translateY(32px) scale(0.88); }
        100% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
      }
      @keyframes cpvmTitleBounce {
        0%   { opacity: 0; transform: translateY(-28px) scale(0.55); }
        62%  { opacity: 1; transform: translateY(4px) scale(1.08); }
        82%  { transform: translateY(-2px) scale(0.98); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes cpvmBoardPop {
        0%   { opacity: 0; transform: translateY(18px) scale(0.94); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes cpvmRowSlide {
        0%   { opacity: 0; transform: translateX(-22px); }
        100% { opacity: 1; transform: translateX(0); }
      }
      @keyframes cpvmWinSheen {
        0%   { transform: translateX(-140%) skewX(-24deg); opacity: 0; }
        18%  { opacity: 0.55; }
        45%  { transform: translateX(340%) skewX(-24deg); opacity: 0; }
        100% { transform: translateX(340%) skewX(-24deg); opacity: 0; }
      }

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
        animation: cpvmCoinsRise 0.52s cubic-bezier(0.22, 1.25, 0.36, 1) both;
      }
      .cpvm-res-lose-cloud {
        position: absolute;
        bottom: -24px;
        left: 50%;
        transform: translateX(-50%);
        width: 360px;
        height: 102px;
        z-index: 4;
        animation: cpvmCoinsRise 0.52s ease-out both;
      }
      .cpvm-res-title-svg {
        position: relative;
        z-index: 16;
        width: 356px;
        height: 90px;
        overflow: visible;
        margin-bottom: -4px;
        animation: cpvmTitleBounce 0.62s cubic-bezier(0.22, 1.25, 0.36, 1) 0.08s both;
      }

      /* Khung giấy kem vân vải lanh 8x8 tái sử dụng 100% từ creamPanel.js (đồng bộ CSKH / Túi Đồ / Cửa Hàng) */
      .cpvm-res-board {
        position: relative;
        z-index: 8;
        width: min(768px, 88%);
        background-image:
          url('${getCreamLinenDataURL()}'),
          linear-gradient(180deg, #fcf4dc 0%, #f5e6be 58%, #ebd397 100%);
        background-repeat: repeat, no-repeat;
        background-size: 8px 8px, 100% 100%;
        border-radius: 20px;
        padding: 8.5px;
        border: 3px solid #ffffff;
        box-shadow: 0 16px 40px rgba(6, 16, 40, 0.48), 0 0 0 1.8px rgba(154, 106, 26, 0.44), inset 0 1.5px 0 rgba(255, 255, 255, 0.85);
        animation: cpvmBoardPop 0.36s cubic-bezier(0.22, 1.2, 0.36, 1) 0.05s both;
      }
      .cpvm-res-dashed {
        border: 1.35px dashed rgba(154, 120, 62, 0.54);
        border-radius: 13px;
        padding: 26px 14px 12px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }

      /* Thanh THẮNG / THUA 3D có rãnh viền nổi rõ như ảnh mẫu 1 */
      .cpvm-res-row {
        height: 62px;
        border-radius: 11px;
        display: flex;
        align-items: center;
        overflow: hidden;
        position: relative;
        animation: cpvmRowSlide 0.38s cubic-bezier(0.22, 1.18, 0.36, 1) both;
      }
      .cpvm-res-row.win::after {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        width: 34%;
        height: 100%;
        background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0) 100%);
        pointer-events: none;
        animation: cpvmWinSheen 3.8s ease-in-out 0.6s infinite;
      }
      .cpvm-res-row.win {
        background: linear-gradient(180deg, #32d6ff 0%, #17b3ea 49%, #0a84c2 50%, #066ca8 100%);
        border: 3px solid #ffc926;
        box-shadow:
          0 0 0 1.5px #d48800,
          inset 0 2px 2px rgba(255, 255, 255, 0.6),
          inset 0 -2px 3px rgba(0, 48, 96, 0.35),
          0 3px 9px rgba(10, 64, 118, 0.38);
      }
      .cpvm-res-row.lose {
        background: linear-gradient(180deg, #e2e6eb 0%, #cdd4dc 49%, #b4bec9 50%, #9faab7 100%);
        border: 2.5px solid #8a929c;
        box-shadow:
          0 0 0 1.5px #ffffff,
          inset 0 2px 2px rgba(255, 255, 255, 0.85),
          inset 0 -2px 3px rgba(30, 41, 59, 0.22),
          0 2px 5px rgba(0, 0, 0, 0.18);
      }
      .cpvm-res-row.empty {
        background: linear-gradient(180deg, #dcdfe4 0%, #c8cfd7 49%, #b0b9c4 50%, #9ba5b1 100%);
        border: 2.5px solid #8b939d;
        box-shadow:
          0 0 0 1.5px rgba(255, 255, 255, 0.88),
          inset 0 2px 2px rgba(255, 255, 255, 0.78),
          inset 0 -2px 3px rgba(30, 41, 59, 0.2);
      }

      /* Tem THẮNG / THUA bên trái chia 2 nửa bóng 3D */
      .cpvm-res-tag {
        width: 114px;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18.5px;
        font-weight: 800;
        letter-spacing: 0.6px;
        flex-shrink: 0;
      }
      .cpvm-res-tag.win {
        background: linear-gradient(180deg, #ff3829 0%, #e51510 49%, #c50a08 50%, #a50606 100%);
        color: #ffea78;
        paint-order: stroke fill;
        -webkit-text-stroke: 2.8px #5c0500;
        border-right: 1.5px solid rgba(255, 224, 120, 0.75);
      }
      .cpvm-res-tag.lose {
        background: linear-gradient(180deg, #a6afb9 0%, #8e98a5 49%, #788390 50%, #687380 100%);
        color: #f8fafc;
        paint-order: stroke fill;
        -webkit-text-stroke: 2.6px #334155;
        border-right: 1.5px solid rgba(255, 255, 255, 0.45);
      }

      /* Avatar hiển thị nguyên khung sticker bo góc của ảnh gốc */
      .cpvm-res-ava {
        width: 48px;
        height: 48px;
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

      /* Tên người chơi — thêm padding trên/dưới để không bị cắt dấu tiếng Việt */
      .cpvm-res-name {
        flex: 1;
        margin-left: 14px;
        padding: 5px 2px;
        font-size: 19px;
        line-height: 1.28;
        font-weight: 700;
        color: #ffffff;
        paint-order: stroke fill;
        -webkit-text-stroke: 3.4px #141c26;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .cpvm-me-badge {
        font-size: 11px;
        font-weight: 800;
        line-height: 1.1;
        padding: 2.5px 9px;
        border-radius: 999px;
        background: linear-gradient(180deg, #ffe770 0%, #ffad1f 55%, #e67300 100%);
        color: #fffef5;
        border: 1.2px solid rgba(255, 255, 255, 0.72);
        paint-order: stroke fill;
        -webkit-text-stroke: 1.6px #6b2c00;
        box-shadow: 0 1px 3px rgba(72, 32, 0, 0.32);
        flex-shrink: 0;
      }

      /* Vạch ngăn dọc mờ giữa tên người chơi & cụm phần thưởng */
      .cpvm-res-vdiv {
        width: 1.5px;
        height: 38px;
        background: linear-gradient(180deg, rgba(15, 35, 55, 0.08), rgba(15, 35, 55, 0.38), rgba(15, 35, 55, 0.08));
        flex-shrink: 0;
        margin: 0 12px;
      }
      .cpvm-res-row.empty .cpvm-res-vdiv {
        position: absolute;
        left: 55%;
        top: 50%;
        transform: translateY(-50%);
        margin: 0;
      }

      /* Cụm 2 phần thưởng ngang hàng: Ecoin xanh + Cúp xếp hạng (lớn nổi bật) */
      .cpvm-res-stats {
        width: 286px;
        display: grid;
        grid-template-columns: 1.38fr 0.96fr;
        align-items: center;
        gap: 14px;
        padding-right: 16px;
        flex-shrink: 0;
      }
      .cpvm-stat-cell {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
      }
      .cpvm-stat-num {
        font-size: 21px;
        font-weight: 800;
        color: #ffffff;
        paint-order: stroke fill;
        -webkit-text-stroke: 4px #141c26;
        letter-spacing: 0.3px;
      }

      /* Khu vực QUÀ TẶNG trong khung cát vàng lõm chuẩn ảnh mẫu 1 (chữ QUÀ TẶNG đè nhẹ lên mép trên) */
      .cpvm-gift-area {
        position: relative;
        margin-top: 12px;
        background: linear-gradient(180deg, #e7ca96 0%, #dbba80 100%);
        border: 1.5px solid rgba(168, 124, 58, 0.45);
        border-radius: 12px;
        box-shadow: inset 0 2px 5px rgba(110, 70, 20, 0.18), 0 1px 0 rgba(255, 255, 255, 0.75);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 12px 16px 10px 20px;
        min-height: 76px;
      }
      .cpvm-gift-heading {
        position: absolute;
        top: -15px;
        left: 14px;
        font-size: 20px;
        font-weight: 800;
        color: #ffe34d;
        paint-order: stroke fill;
        -webkit-text-stroke: 4.2px #6b3800;
        text-shadow: 0 2px 3px rgba(72, 36, 0, 0.48);
        line-height: 1.1;
      }
      .cpvm-gift-sub {
        font-size: 15.5px;
        font-weight: 700;
        color: #4f2c07;
        margin-top: 4px;
      }
      .cpvm-gift-chests {
        display: flex;
        align-items: center;
        gap: 14px;
        flex-shrink: 0;
        margin: -14px 0 -8px;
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
        margin-top: 6px;
        padding: 0;
        border: none;
        background: transparent;
        line-height: 0;
        cursor: pointer;
        z-index: 20;
        transition: transform 0.12s ease, filter 0.12s ease;
      }
      .cpvm-continue-btn:hover { transform: translateY(-1.5px) scale(1.03); filter: brightness(1.07); }
      .cpvm-continue-btn:active { transform: scale(0.96); }

      /* Popup nhận quà sau khi mở rương (chuẩn mẫu CPVM: dải sáng cyan + thẻ quà xanh dương + nút Nhận cam 3D) */
      .cpvm-gift-modal {
        position: absolute;
        inset: 0;
        z-index: 45;
        background: rgba(3, 12, 28, 0.72);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 22px;
        opacity: 0;
        transition: opacity 220ms ease;
      }
      .cpvm-gift-modal.show { opacity: 1; }
      .cpvm-gift-timer {
        position: absolute;
        top: 16px;
        left: 20px;
        font-size: 13px;
        font-weight: 700;
        color: rgba(226, 238, 255, 0.86);
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
      }
      .cpvm-gift-banner {
        position: relative;
        width: 100%;
        padding: 13px 20px;
        text-align: center;
        background: linear-gradient(90deg, rgba(4, 18, 42, 0) 0%, rgba(4, 22, 52, 0.78) 20%, rgba(4, 22, 52, 0.78) 80%, rgba(4, 18, 42, 0) 100%);
      }
      .cpvm-gift-banner::before,
      .cpvm-gift-banner::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.75) 22%, rgba(224, 242, 254, 1) 50%, rgba(56, 189, 248, 0.75) 78%, transparent 100%);
        box-shadow: 0 0 10px rgba(56, 189, 248, 0.85);
      }
      .cpvm-gift-banner::before { top: 0; }
      .cpvm-gift-banner::after  { bottom: 0; }
      .cpvm-gift-banner-txt {
        font-size: 22px;
        font-weight: 900;
        color: #fff8dc;
        letter-spacing: 0.3px;
        text-shadow: 0 2px 6px rgba(0, 0, 0, 0.85), 0 0 12px rgba(56, 189, 248, 0.35);
      }
      .cpvm-gift-cards-row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 20px;
        flex-wrap: wrap;
      }
      .cpvm-gift-card {
        width: 142px;
        height: 178px;
        border-radius: 10px;
        background: linear-gradient(180deg, #0b5ca3 0%, #1078cc 52%, #063d73 100%);
        border: 2px solid #e6d5a3;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.38);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        animation: cpvmRewardPop 0.36s cubic-bezier(0.22, 1.28, 0.36, 1) both;
      }
      .cpvm-gift-card:nth-child(2) { animation-delay: 0.08s; }
      .cpvm-gift-card-head {
        padding: 7px 8px;
        text-align: center;
        font-size: 14px;
        font-weight: 900;
        color: #ffffff;
        background: rgba(4, 34, 72, 0.56);
        border-bottom: 1px solid rgba(186, 230, 253, 0.25);
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.75);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .cpvm-gift-card-body {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        position: relative;
        padding: 8px;
      }
      .cpvm-gift-card-qty {
        margin-top: 4px;
        font-size: 16px;
        font-weight: 900;
        color: #ffffff;
        text-shadow: 0 2px 3px rgba(0, 0, 0, 0.85), -1px -1px 0 #0a1f3d, 1px -1px 0 #0a1f3d, -1px 1px 0 #0a1f3d, 1px 1px 0 #0a1f3d;
      }
      .cpvm-gift-claim-btn {
        padding: 0;
        border: none;
        background: transparent;
        line-height: 0;
        cursor: pointer;
        transition: transform 0.12s ease, filter 0.12s ease;
      }
      .cpvm-gift-claim-btn:hover { transform: translateY(-1.5px) scale(1.04); filter: brightness(1.07); }
      .cpvm-gift-claim-btn:active { transform: scale(0.96); }
    `;
    document.head.appendChild(style);
  }

  // Icon Ecoin xanh chuẩn của game + Ảnh Cúp xếp hạng (assets/ui/shared/cup.png) — lớn rõ nét nổi bật
  const ECOIN_IMG = `<img src="assets/ui/shared/coin.png" style="width:37px;height:37px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.45));" alt="Ecoin" />`;
  const ECOIN_IMG_LG = `<img src="assets/ui/shared/coin.png" style="width:36px;height:36px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.4));" alt="Ecoin" />`;
  const CUP_IMG = `<img src="assets/ui/shared/cup.png" style="width:40px;height:40px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 2px 3.5px rgba(0,0,0,0.48));" alt="Cúp" />`;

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
  const seasonExp = Number(data.season_exp?.[myUserId] || 0);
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
  while (!data.solo_duel && !data.roll_limit && rowsData.length < 4) rowsData.push(null);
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
    settingsPopover.innerHTML = `<label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;gap:10px;"><span>Nhạc nền</span><input type="checkbox" id="cpvm-res-music" ${musicOn ? "checked" : ""} /></label><label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;gap:10px;"><span>Hiệu ứng</span><input type="checkbox" id="cpvm-res-sfx" ${sfxOn ? "checked" : ""} /></label>`;
    root.appendChild(settingsPopover);
    settingsPopover.querySelector("#cpvm-res-music").onchange = (e) => {
      localStorage.setItem("musicEnabled", e.target.checked ? "true" : "false");
      if (scene?.sound) scene.sound.mute = !e.target.checked && localStorage.getItem("soundEnabled") === "false";
    };
    settingsPopover.querySelector("#cpvm-res-sfx").onchange = (e) => {
      localStorage.setItem("soundEnabled", e.target.checked ? "true" : "false");
    };
  };

  // Nền tia nắng xoay chậm + các ngôi sao trắng lấp lánh giống ảnh mẫu 1
  const sunburst = document.createElement("div");
  sunburst.className = "cpvm-sunburst";
  root.appendChild(sunburst);

  const starsBg = document.createElement("div");
  starsBg.className = "cpvm-bg-stars";
  starsBg.innerHTML = `
    <svg width="100%" height="100%" viewBox="0 0 1128 636" preserveAspectRatio="none">
      <g fill="#ffffff">
        <polygon class="cpvm-star-tw" points="150,24 154,34 165,35 157,42 159,53 150,47 141,53 143,42 135,35 146,34"/>
        <polygon class="cpvm-star-tw" points="996,492 1001,504 1014,505 1004,513 1007,526 996,519 985,526 988,513 978,505 991,504"/>
        <polygon class="cpvm-star-tw" points="104,458 107,466 116,467 109,473 111,481 104,477 97,481 99,473 92,467 101,466"/>
        <polygon class="cpvm-star-tw" points="1032,126 1035,134 1044,135 1037,140 1039,149 1032,144 1025,149 1027,140 1020,135 1029,134"/>
        <circle class="cpvm-star-tw" cx="96" cy="148" r="3"/>
        <circle class="cpvm-star-tw" cx="118" cy="296" r="2.2"/>
        <circle class="cpvm-star-tw" cx="72" cy="542" r="3.4"/>
        <circle class="cpvm-star-tw" cx="1064" cy="340" r="2.4"/>
        <circle class="cpvm-star-tw" cx="940" cy="58" r="2.6"/>
        <circle class="cpvm-star-tw" cx="242" cy="596" r="2.6"/>
      </g>
    </svg>`;
  root.appendChild(starsBg);
  root.appendChild(backBtn);
  root.appendChild(settingBtn);

  // Biểu trưng đỉnh bảng: ảnh gold-coins.png (khi THẮNG) / mây trầm (khi THUA) + Chữ SVG viền kép 2 lớp bóng kính
  const heroWrap = document.createElement("div");
  heroWrap.className = "cpvm-res-hero";

  const titleLabel = data.draw ? "HÒA" : isWinner ? "THẮNG" : "THUA";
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
      <g filter="url(#cpvmTitleShadow)" font-family="Signika, sans-serif" font-weight="800" font-size="66" letter-spacing="2" text-anchor="middle">
        <text x="170" y="68" fill="none" stroke="${outerStroke}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round">${titleLabel}</text>
        <text x="170" y="68" fill="none" stroke="${innerStroke}" stroke-width="4.8" stroke-linejoin="round" stroke-linecap="round">${titleLabel}</text>
        <text x="170" y="68" fill="url(#cpvmTitleGrad)">${titleLabel}</text>
      </g>
    </svg>
  `;
  root.appendChild(heroWrap);

  // Bảng giấy kem nét đứt
  const board = document.createElement("div");
  board.className = "cpvm-res-board";
  const dashed = document.createElement("div");
  dashed.className = "cpvm-res-dashed";
  if (data.reason === "roll_limit" && Array.isArray(data.scores)) {
    const summary = document.createElement("div");
    summary.style.cssText = "text-align:center;color:#62400c;font-weight:700;padding:4px 8px 8px";
    summary.textContent = "Đủ " + data.roll_limit + " lần tung · Tiền mặt + vốn Tinh Cầu" +
      (data.draw ? " · Hòa, không trừ cược" : "");
    const totals = document.createElement("div");
    totals.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;font-size:.88em";
    const money = value => Number(value).toLocaleString("vi-VN");
    for (const score of data.scores) {
      const row = document.createElement("div");
      const name = data.is_team ? score.members.map(id => rowsData.find(p => Number(p.user_id) === id)?.name).join(" & ") : score.name;
      row.textContent = name + " · " + money(score.cash) + " + " + money(score.invested) + " = " + money(score.score);
      totals.appendChild(row);
    }
    summary.appendChild(totals);
    dashed.appendChild(summary);
  } else if (data.solo_duel && Array.isArray(data.scores)) {
    const summary = document.createElement("div");
    summary.style.cssText = "text-align:center;color:#62400c;font-weight:700;padding:4px 8px 8px";
    const reason = data.reason === "time_limit" ? "Hết giờ" : "Hết lượt";
    summary.textContent = `${reason} · Điểm thế trận${data.demo_match ? " · Ván thử" : ""}`;
    const totals = document.createElement("div");
    totals.style.cssText = "font-size:.9em;line-height:1.4";
    const money = value => Number(value).toLocaleString("vi-VN");
    for (const score of data.scores) {
      const row = document.createElement("div");
      const debt = score.rent_owed - score.rent_due;
      const control = score.control == null ? "" : ` + ${money(score.control)} kiểm soát`;
      row.textContent = `${score.name} · ${money(score.cash)} tiền mặt + ${money(score.invested)} vốn Tinh Cầu${control}${debt ? ` ${debt > 0 ? "+" : "−"} ${money(Math.abs(debt))} tiền thuê` : ""} = ${money(score.score)}`;
      totals.appendChild(row);
    }
    if (data.scores.length === 2 && data.draw_margin != null) {
      const rule = document.createElement("div");
      rule.textContent = "Điểm kiểm soát bằng 25% tổng tiền thuê Tinh Cầu theo cấp và chuỗi.";
      totals.appendChild(rule);
      const gap = document.createElement("div");
      const difference = Math.abs(data.scores[0].score - data.scores[1].score);
      gap.textContent = `Chênh ${money(difference)} điểm · Ngưỡng hòa ${money(data.draw_margin)}${data.draw && !data.demo_match ? " · Không trừ cược" : ""}`;
      totals.appendChild(gap);
    }
    summary.appendChild(totals);
    dashed.appendChild(summary);
  }

  // 4 hàng kết quả với hiệu ứng trượt xuất hiện tuần tự & chạy số mượt mà
  const countUpTargets = [];
  const fmtCompactCoin = (val) => {
    const abs = Math.abs(Math.round(val));
    if (abs >= 1000) return `${(abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}K`;
    return abs.toLocaleString("vi-VN");
  };

  rowsData.forEach((row, rowIdx) => {
    const rEl = document.createElement("div");
    rEl.style.animationDelay = `${0.12 + rowIdx * 0.08}s`;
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
    const ecoinVal = Number(row.ecoin_delta || 0);
    const sign = ecoinVal >= 0 ? "+" : "-";
    const cupVal = Number(row.exp_gained ?? row.cups ?? (isWinRow ? 35 : 10));
    const avId = ((Math.max(1, Math.floor(Number(row.active_avatar_id) || 1)) - 1) % 35) + 1;
    const avFile = `assets/gameplay/avatars/PNG/avatar_${String(avId).padStart(2, "0")}.png`;

    rEl.className = `cpvm-res-row ${isWinRow ? "win" : "lose"}`;
    rEl.innerHTML = `
      <div class="cpvm-res-tag ${isWinRow ? "win" : "lose"}">${data.draw ? "HÒA" : isWinRow ? "THẮNG" : "THUA"}</div>
      <div class="cpvm-res-ava">
        <img src="${avFile}" onerror="this.style.display='none';" alt="" />
      </div>
      <div class="cpvm-res-name">
        <span>${String(row.name || "").replace(/</g, "&lt;")}</span>
        ${isMeRow ? `<span class="cpvm-me-badge">BẠN</span>` : ""}
      </div>
      <div class="cpvm-res-vdiv"></div>
      <div class="cpvm-res-stats">
        <div class="cpvm-stat-cell"><span class="cpvm-stat-num cpvm-cu-coin">${sign}${fmtCompactCoin(ecoinVal)}</span>${ECOIN_IMG}</div>
        <div class="cpvm-stat-cell"><span class="cpvm-stat-num cpvm-cu-cup">+${cupVal}</span>${CUP_IMG}</div>
      </div>
    `;
    dashed.appendChild(rEl);
    countUpTargets.push({
      coinEl: rEl.querySelector(".cpvm-cu-coin"),
      cupEl:  rEl.querySelector(".cpvm-cu-cup"),
      sign,
      ecoinAbs: Math.abs(ecoinVal),
      cupVal,
      isWinRow,
    });
  });

  // Hiệu ứng chạy số (count-up) mượt trong 650ms ngay sau khi bảng xuất hiện
  if (countUpTargets.length > 0) {
    const cuStart = performance.now() + 260;
    const cuDur = 650;
    const tickCountUp = (now) => {
      if (!document.getElementById("cpvm-match-result-root")) return;
      const p = Math.max(0, Math.min(1, (now - cuStart) / cuDur));
      const ease = 1 - Math.pow(1 - p, 3);
      countUpTargets.forEach((it) => {
        if (it.coinEl) it.coinEl.textContent = `${it.sign}${fmtCompactCoin(it.ecoinAbs * ease)}`;
        if (it.cupEl) {
          const curCup = Math.round(it.cupVal * ease);
          it.cupEl.textContent = `+${curCup}`;
        }
      });
      if (p < 1) requestAnimationFrame(tickCountUp);
    };
    requestAnimationFrame(tickCountUp);
  }

  const mySummary = Array.isArray(data.players_summary)
    ? data.players_summary.find((p) => Number(p.user_id) === Number(myUserId))
    : null;
  const maxChestPicks = Math.max(1, Math.min(2, Number(mySummary?.chest_picks || 1)));

  // Khu vực QUÀ TẶNG trực tiếp trên nền kem (KHÔNG khung hộp nâu)
  const giftArea = document.createElement("div");
  giftArea.className = "cpvm-gift-area";

  const giftLeft = document.createElement("div");
  giftLeft.innerHTML = `
    <div class="cpvm-gift-heading">QUÀ TẶNG</div>
    <div id="cpvm-gift-sub" class="cpvm-gift-sub">${maxChestPicks > 1 ? `Chọn ${maxChestPicks} hộp quà trong ba hộp quà (Ưu ái ${mySummary?.vip_tier || "VIP"})` : "Chọn một hộp quà trong ba hộp quà"}</div>
  `;

  const chestsWrap = document.createElement("div");
  chestsWrap.className = "cpvm-gift-chests";

  let finishedPicking = false;
  let claiming = false;
  const pickedIndices = [];
  const pickedRewards = [];

  const SVG_CLOVER = `
    <svg width="32" height="32" viewBox="0 0 36 36" style="filter:drop-shadow(0 2px 3px rgba(21,128,61,0.4));">
      <path d="M18 19 C18 24 19 29 22 32" fill="none" stroke="#15803d" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="13.5" cy="13.5" r="5.5" fill="#4ade80" stroke="#15803d" stroke-width="1.6"/>
      <circle cx="22.5" cy="13.5" r="5.5" fill="#22c55e" stroke="#15803d" stroke-width="1.6"/>
      <circle cx="13.5" cy="21.5" r="5.5" fill="#22c55e" stroke="#15803d" stroke-width="1.6"/>
      <circle cx="22.5" cy="21.5" r="5.5" fill="#16a34a" stroke="#15803d" stroke-width="1.6"/>
      <circle cx="18" cy="17.5" r="2.2" fill="#bbf7d0"/>
    </svg>`;

  const renderRewardIcon = (rw) => {
    if (rw.type === "potion") return SVG_POTION;
    if (rw.type === "ecoin")  return ECOIN_IMG_LG;
    return SVG_CLOVER;
  };

  let giftModalTimer = null;

  const showGiftRewardPopup = (rewardsList) => {
    const validRewards = (Array.isArray(rewardsList) ? rewardsList : []).filter(Boolean);
    if (!validRewards.length) return;
    if (giftModalTimer) { clearInterval(giftModalTimer); giftModalTimer = null; }
    root.querySelector(".cpvm-gift-modal")?.remove();

    const hasRealPrize = validRewards.some((r) => r.type !== "luck");
    const bannerTitle = hasRealPrize ? "Chúc mừng bạn đã nhận được quà" : "Chúc bạn may mắn lần sau!";

    const renderModalCard = (rw) => {
      let title = "Phần thưởng";
      let iconHtml = "";
      let qtyText = "";
      if (rw.type === "ecoin") {
        title = "Ecoin";
        iconHtml = `<img src="assets/ui/shared/coin.png" style="width:68px;height:68px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.45));" alt="Ecoin" />`;
        qtyText = `+${Number(rw.amount || 0).toLocaleString("vi-VN")}`;
      } else if (rw.type === "potion") {
        title = "Sách Cổ May Mắn";
        iconHtml = `<img src="${LUCK_BOOK_URL}" style="width:72px;height:72px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(80,20,120,0.55));" alt="Sách Cổ" />`;
        qtyText = `${Number(rw.amount || 1)}`;
      } else {
        title = "May Mắn";
        iconHtml = `<svg width="64" height="64" viewBox="0 0 36 36" style="filter:drop-shadow(0 4px 8px rgba(21,128,61,0.45));"><circle cx="13" cy="14" r="6" fill="#4ade80" stroke="#166534" stroke-width="1.4"/><circle cx="23" cy="14" r="6" fill="#4ade80" stroke="#166534" stroke-width="1.4"/><circle cx="18" cy="22" r="6" fill="#22c55e" stroke="#166534" stroke-width="1.4"/><path d="M18 24 Q19 30 22 33" fill="none" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/><circle cx="18" cy="17.5" r="2.2" fill="#bbf7d0"/></svg>`;
        qtyText = "Lần sau nhé!";
      }
      return `
        <div class="cpvm-gift-card">
          <div class="cpvm-gift-card-head">${title}</div>
          <div class="cpvm-gift-card-body">
            ${iconHtml}
            <div class="cpvm-gift-card-qty">${qtyText}</div>
          </div>
        </div>
      `;
    };

    const modal = document.createElement("div");
    modal.className = "cpvm-gift-modal";
    let remainSec = 12;

    let claimBtnInner = `<span style="display:inline-flex;align-items:center;justify-content:center;width:156px;height:42px;border-radius:999px;background:linear-gradient(180deg,#fbbf24 0%,#f59e0b 55%,#d97706 100%);border:2px solid #fff8e1;color:#fff;font-size:17px;font-weight:900;box-shadow:0 3px 0 #92400e;">Nhận</span>`;
    if (scene?.textures) {
      const candyClaim = getCandyButtonDataURL(scene, {
        w: 158, h: 42, label: "Nhận", variant: "orange", fontSize: 17,
      });
      claimBtnInner = `<img src="${candyClaim.url}" width="${candyClaim.displayW}" height="${candyClaim.displayH}" style="display:block;pointer-events:none;" alt="Nhận" />`;
    }

    modal.innerHTML = `
      <div class="cpvm-gift-timer" id="cpvmGiftTimer">Tự động đóng sau: ${remainSec}</div>
      <div class="cpvm-gift-banner">
        <div class="cpvm-gift-banner-txt">${bannerTitle}</div>
      </div>
      <div class="cpvm-gift-cards-row">
        ${validRewards.map(renderModalCard).join("")}
      </div>
      <button type="button" class="cpvm-gift-claim-btn" id="cpvmGiftClaimBtn">${claimBtnInner}</button>
    `;

    const dismissModal = () => {
      if (giftModalTimer) { clearInterval(giftModalTimer); giftModalTimer = null; }
      modal.classList.remove("show");
      setTimeout(() => { try { modal.remove(); } catch {} }, 180);
    };

    modal.querySelector("#cpvmGiftClaimBtn")?.addEventListener("click", dismissModal);
    root.appendChild(modal);
    requestAnimationFrame(() => modal.classList.add("show"));

    const timerEl = modal.querySelector("#cpvmGiftTimer");
    giftModalTimer = setInterval(() => {
      remainSec -= 1;
      if (remainSec <= 0) {
        dismissModal();
      } else if (timerEl) {
        timerEl.textContent = `Tự động đóng sau: ${remainSec}`;
      }
    }, 1000);
  };

  const revealAllChests = (pickedList, allChests, rewardsList) => {
    finishedPicking = true;
    const subEl = giftLeft.querySelector("#cpvm-gift-sub");
    if (subEl) {
      const wonLabels = rewardsList.filter((r) => r && r.type !== "luck").map((r) => r.label);
      subEl.innerHTML = wonLabels.length === 0
        ? `<span style="color:#64748b;">Chúc bạn may mắn lần sau!</span>`
        : `<span style="color:#15803d;">Bạn nhận được: <b>${wonLabels.join(" + ")}</b></span>`;
    }

    chestsWrap.innerHTML = "";
    allChests.forEach((rw, idx) => {
      const slot = document.createElement("div");
      slot.className = "cpvm-chest-btn";
      slot.style.cursor = "default";
      const isMePick = pickedList.includes(idx);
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
    showGiftRewardPopup(rewardsList);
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
      if (finishedPicking || claiming || pickedIndices.includes(idx)) return;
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
          if (json?.success && json.reward) {
            result = json;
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
      pickedIndices.push(idx);
      pickedRewards.push(result.reward);

      const picksRemaining = Number(result.picks_remaining ?? 0);
      if (picksRemaining > 0 && !Array.isArray(result.all_chests)) {
        // Mở riêng rương vừa chọn, cho phép chọn thêm 1 rương nữa (SS / VIP)
        const rw = result.reward;
        const color = rw.type === "potion" ? "#6b21a8" : rw.type === "ecoin" ? "#b45309" : "#475569";
        btn.className = "cpvm-chest-btn";
        btn.style.transform = "";
        btn.style.cursor = "default";
        btn.innerHTML = `
          <div class="cpvm-reward-box picked">
            ${renderRewardIcon(rw)}
            <div style="font-size:11px;font-weight:700;color:${color};margin-top:3px;line-height:1.15;">${rw.label}</div>
          </div>
        `;
        const subEl = giftLeft.querySelector("#cpvm-gift-sub");
        if (subEl) {
          subEl.innerHTML = `<span style="color:#15803d;">Đã mở: <b>${rw.label}</b> — Chọn thêm <b>${picksRemaining}</b> rương nữa!</span>`;
        }
        claiming = false;
      } else {
        revealAllChests(
          Array.isArray(result.picked_indices) ? result.picked_indices : pickedIndices,
          result.all_chests || [],
          pickedRewards
        );
      }
    };
    chestsWrap.appendChild(btn);
  });

  giftArea.appendChild(giftLeft);
  giftArea.appendChild(chestsWrap);
  if (!data.demo_match) dashed.appendChild(giftArea);
  if (seasonExp > 0) {
    const label = document.createElement("div");
    const earned = data.season_rank?.[myUserId];
    label.className = "cpvm-season-result";
    label.style.cssText = "display:flex;align-items:center;justify-content:center;gap:7px;text-align:center;color:#176a45;font-weight:900;font-size:15px;";
    const text = document.createElement("span");
    text.textContent = `+${seasonExp} EXP mùa`;
    if (earned) {
      const { tier, next, remaining } = seasonRankProgress(earned.exp);
      const promotion = earned.previousTier !== tier.id;
      const badge = document.createElement("img");
      badge.src = seasonRankIcon(tier.id);
      badge.alt = "";
      badge.width = badge.height = 34;
      text.textContent += promotion ? ` · Lên bậc ${tier.name}`
        : next ? ` · Còn ${remaining.toLocaleString("vi-VN")} EXP lên ${next.name}` : ` · ${tier.name}`;
      label.append(badge);
      if (promotion && !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        badge.animate?.([{ transform: "scale(.7)", opacity: .25 }, { transform: "scale(1.08)", opacity: 1 }, { transform: "scale(1)" }],
          { duration: 450, easing: "ease-out" });
      }
    }
    label.append(text);
    dashed.prepend(label);
  }
  board.appendChild(dashed);
  root.appendChild(board);

  // Nút Tiếp tục dùng Candy Pill 3D đồng bộ 100% các nút trong game (hiện sau khi chọn rương)
  const continueBtn = document.createElement("button");
  continueBtn.type = "button";
  continueBtn.className = "cpvm-continue-btn";
  if (scene?.textures) {
    const candyImg = getCandyButtonDataURL(scene, {
      w: 168, h: 42, label: "Tiếp tục", variant: "green", fontSize: 17,
    });
    continueBtn.innerHTML = `<img src="${candyImg.url}" width="${candyImg.displayW}" height="${candyImg.displayH}" style="display:block;pointer-events:none;" alt="Tiếp tục" />`;
  } else {
    continueBtn.textContent = "TIẾP TỤC";
  }
  if (!data.demo_match) continueBtn.style.display = "none";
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
