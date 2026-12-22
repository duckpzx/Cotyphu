/**
 * Modal nạp tiền tức thì (VietQR + payOS Webhook)
 * Phong cách Kho Báu Hoàng Gia đồng bộ giấy kem ấm, thẻ gói nạp 3D kích thích nạp,
 * dải ribbon kính mờ 2 đầu, VFX shimmer/laser quét QR và hiệu ứng ăn mừng Ecoin.
 */

import { buildDomGameIconHtml } from "./gameIcons.js";
import { buildDomJellyBadgeHtml } from "./jellyBadge.js";

const DEFAULT_PACKAGES = [
  { id: "pkg_10k",  amount_vnd: 10000,   ecoin: 65000,   label: "10K" },
  { id: "pkg_20k",  amount_vnd: 20000,   ecoin: 135000,  label: "20K" },
  { id: "pkg_50k",  amount_vnd: 50000,   ecoin: 350000,  label: "50K" },
  { id: "pkg_100k", amount_vnd: 100000,  ecoin: 750000,  label: "100K" },
  { id: "pkg_200k", amount_vnd: 200000,  ecoin: 1600000, label: "200K" },
  { id: "pkg_500k", amount_vnd: 500000,  ecoin: 4250000, label: "500K" },
  { id: "pkg_1m",   amount_vnd: 1000000, ecoin: 9000000, label: "1M" },
];

// Order follows the 4 × 4 atlas in assets/ui/topup.
const TOPUP_ICONS = [
  "coin", "coin-pair", "coin-stack", "coin-tower", "pouch", "chest", "royal-chest", "vip",
  "bank", "amount", "memo", "account", "recipient", "scan", "copy", "wallet",
];

function topupIcon(name, size) {
  const index = TOPUP_ICONS.indexOf(name);
  const x = index % 4 * 100 / 3;
  const y = Math.floor(index / 4) * 100 / 3;
  return `<span aria-hidden="true" class="topup-art" style="--art-size:${size}px;background-position:${x}% ${y}%"></span>`;
}

function packageIcon(amount) {
  const thresholds = [20000, 50000, 100000, 200000, 500000, 1000000];
  const tier = thresholds.findIndex(limit => Number(amount) < limit);
  return TOPUP_ICONS[tier < 0 ? thresholds.length : tier];
}

const COPY_ICON = topupIcon("copy", 23);
const COPIED_ICON = buildDomGameIconHtml("check", 22, { pad: 0 });

function formatCompactEcoin(val) {
  const n = Number(val || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 2).replace(/\.?0+$/, "")}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

function getPackageBadge(pkg, baseRate) {
  const amt = Number(pkg.amount_vnd || 0);
  const ecoin = Number(pkg.ecoin || 0);
  const rate = amt > 0 ? ecoin / amt : 0;
  const bonusPct = baseRate > 0 ? Math.round(((rate / baseRate) - 1) * 100) : 0;
  if (amt >= 1_000_000) return { text: bonusPct > 0 ? `VIP +${bonusPct}%` : "SIÊU VIP", cls: "vip", palette: "purple" };
  if (amt >= 500_000) return { text: bonusPct > 0 ? `HOT +${bonusPct}%` : "HOT", cls: "hot", palette: "red" };
  if (amt === 100_000) return { text: "PHỔ BIẾN", cls: "pop", palette: "blue" };
  if (bonusPct >= 15) return { text: `+${bonusPct}%`, cls: "bonus", palette: "green" };
  return null;
}

function buildTopupTierBadgeHtml(badge) {
  if (!badge) return "";
  const jelly = buildDomJellyBadgeHtml({
    text: badge.text,
    palette: badge.palette || "blue",
    height: 19,
    fontSize: 9.6,
    radius: 7,
    padX: 7,
    minWidth: 46,
    maxWidth: 78,
  });
  return `<span class="topup-pill-badge ${badge.cls}">${jelly}</span>`;
}

function setTopupStatus(element, text, icon, state = "") {
  if (!element) return;
  element.className = `topup-status${state ? ` ${state}` : ""}`;
  element.replaceChildren();

  const iconHolder = document.createElement("span");
  iconHolder.innerHTML = icon === "info" ? topupIcon("scan", 22) : buildDomGameIconHtml(icon, 20, { pad: 0 });
  const iconWrap = iconHolder.firstElementChild;
  if (iconWrap) {
    element.appendChild(iconWrap);
  }

  const label = document.createElement("span");
  label.textContent = String(text ?? "");
  element.appendChild(label);
}

function spawnDomSparkBurst(anchorEl, containerEl, { count = 10, goldOnly = false } = {}) {
  if (!anchorEl || !containerEl) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
  const aRect = anchorEl.getBoundingClientRect();
  const cRect = containerEl.getBoundingClientRect();
  const ox = aRect.left - cRect.left + aRect.width / 2;
  const oy = aRect.top - cRect.top + aRect.height / 2;

  for (let i = 0; i < count; i++) {
    const sp = document.createElement("span");
    sp.className = "topup-vfx-spark";
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 26 + Math.random() * 44;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 14;
    const sz = 5 + Math.random() * 5;
    const colors = goldOnly ? ["#fff4b8", "#ffd038", "#ff9e24"] : ["#fff4b8", "#ffd038", "#5ef0ff", "#75f5be"];
    sp.style.left = `${ox}px`;
    sp.style.top = `${oy}px`;
    sp.style.width = `${sz}px`;
    sp.style.height = `${sz}px`;
    sp.style.background = colors[i % colors.length];
    sp.style.setProperty("--dx", `${dx.toFixed(1)}px`);
    sp.style.setProperty("--dy", `${dy.toFixed(1)}px`);
    containerEl.appendChild(sp);
    setTimeout(() => sp.remove(), 680);
  }
}

function injectStylesOnce() {
  const prev = document.getElementById("topup-modal-styles");
  if (prev) prev.remove();
  const style = document.createElement("style");
  style.id = "topup-modal-styles";
  style.textContent = `
    #payos-modal-overlay {
      position: absolute;
      inset: 0;
      z-index: 99999;
      background: radial-gradient(circle at 50% 42%, rgba(9, 32, 64, 0.62) 0%, rgba(3, 12, 28, 0.78) 100%);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: flex-start;
      justify-content: center;
      font-family: "Signika", sans-serif;
      padding: 32px 18px 16px;
      overflow-y: auto;
      overscroll-behavior: contain;
      box-sizing: border-box;
      animation: topupFadeIn 0.18s ease-out;
    }
    @keyframes topupFadeIn {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    @keyframes topupPopIn {
      from { transform: scale(0.92) translateY(8px); opacity: 0; }
      to   { transform: scale(1) translateY(0); opacity: 1; }
    }
    @keyframes topupShimmerSweep {
      0%   { transform: translateX(-140%) skewX(-22deg); }
      45%  { transform: translateX(260%) skewX(-22deg); }
      100% { transform: translateX(260%) skewX(-22deg); }
    }
    @keyframes topupFloatY {
      0%, 100% { transform: translateY(0); }
      50%      { transform: translateY(-5px); }
    }
    @keyframes topupQrScan {
      0%   { top: 10px; opacity: 0; }
      15%  { opacity: 0.75; }
      85%  { opacity: 0.75; }
      100% { top: calc(100% - 14px); opacity: 0; }
    }
    @keyframes topupSparkFly {
      0%   { transform: translate(-50%, -50%) scale(0.3) rotate(0deg); opacity: 1; }
      70%  { opacity: 0.95; }
      100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.1) rotate(135deg); opacity: 0; }
    }
    @keyframes topupPreviewPop {
      0%   { transform: scale(0.92); }
      55%  { transform: scale(1.06); }
      100% { transform: scale(1); }
    }
    @keyframes topupPulseGold {
      0%, 100% { box-shadow: 0 0 0 0 rgba(255, 198, 56, 0.35), 0 4px 10px rgba(154, 86, 12, 0.25); }
      50%      { box-shadow: 0 0 14px 2px rgba(255, 206, 72, 0.62), 0 4px 12px rgba(154, 86, 12, 0.35); }
    }

    /* Khung ngoài giấy kem hoàng gia đồng bộ 100% toàn game */
    .topup-panel {
      position: relative;
      width: 710px;
      max-width: 96vw;
      margin: auto 0;
      background: linear-gradient(180deg, #faf3dd 0%, #efe2be 56%, #e4d1a2 100%);
      border: 3px solid #ffffff;
      border-radius: 22px;
      box-shadow:
        0 22px 54px rgba(2, 14, 34, 0.62),
        0 0 0 2.5px rgba(168, 128, 58, 0.55),
        0 0 36px rgba(56, 202, 248, 0.18);
      padding: 34px 22px 20px;
      box-sizing: border-box;
      color: #462809;
      animation: topupPopIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .topup-panel::before {
      content: "";
      position: absolute;
      inset: 8px;
      border: 1.8px dashed rgba(176, 136, 68, 0.62);
      border-radius: 15px;
      pointer-events: none;
    }

    .topup-vfx-spark {
      position: absolute;
      pointer-events: none;
      z-index: 25;
      border-radius: 2px;
      clip-path: polygon(50% 0%, 64% 36%, 100% 50%, 64% 64%, 50% 100%, 36% 64%, 0% 50%, 36% 36%);
      animation: topupSparkFly 0.64s cubic-bezier(0.2, 0.85, 0.3, 1) forwards;
    }

    /* Header NẠP TIỀN: kính xanh ngọc hoàng gia viền vàng + chữ trắng nổi + ánh sáng lướt */
    .topup-header-pill {
      position: absolute;
      top: -26px;
      left: 50%;
      transform: translateX(-50%);
      min-width: 312px;
      height: 48px;
      padding: 0 34px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      overflow: hidden;
      background-color: #00899c;
      background-image: linear-gradient(180deg, #3ee9f3, #0ebac9 48%, #07869e 52%, #005976);
      border: 2.2px solid #f4c856;
      border-radius: 18px 18px 8px 8px;
      box-shadow:
        0 6px 18px rgba(3, 38, 66, 0.42),
        0 0 18px rgba(46, 224, 245, 0.32),
        inset 0 2px 2px rgba(255, 255, 255, 0.78),
        inset 0 -3px 5px rgba(0, 66, 98, 0.42);
      font-size: 21px;
      font-weight: 800;
      letter-spacing: 0.9px;
      color: #fff7db;
      text-shadow:
        0 2px 3px #00445c;
      user-select: none;
    }
    .topup-header-pill::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      width: 44%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.46), transparent);
      animation: topupShimmerSweep 3.8s ease-in-out infinite;
      pointer-events: none;
    }
    .topup-header-pill::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 8px;
      right: 8px;
      height: 48%;
      border-radius: 12px 12px 50% 50% / 10px 10px 100% 100%;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0) 100%);
      pointer-events: none;
    }
    .topup-header-pill > * {
      position: relative;
      z-index: 2;
    }

    /* Nút đóng X đỏ bóng */
    .topup-close-btn {
      position: absolute;
      top: -16px;
      right: -16px;
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.42));
      transition: transform 0.14s ease, filter 0.14s ease;
      z-index: 6;
    }
    .topup-close-btn img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      pointer-events: none;
    }
    .topup-close-btn:hover {
      transform: scale(1.09);
      filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.46)) brightness(1.06);
    }

    /* Khối chọn mệnh giá: khay giấy kem lõm 3D ấm áp đồng bộ Tạo Phòng / Túi Đồ */
    .topup-amount-box {
      position: relative;
      z-index: 2;
      background: linear-gradient(180deg, #ead8b2 0%, #f3e6c8 35%, #f9f0d8 100%);
      border: 1.5px solid rgba(186, 144, 74, 0.56);
      border-radius: 14px;
      padding: 11px 14px 13px;
      margin-bottom: 12px;
      box-shadow:
        inset 0 3px 8px rgba(132, 92, 32, 0.16),
        0 1.5px 0 rgba(255, 252, 240, 0.88);
    }
    .topup-amount-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }
    .topup-amount-heading-wrap {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
    }
    /* Chữ tiêu đề ấm áp sang trọng (nâu hoàng gia ánh đồng, bỏ vàng viền đen thô) */
    .topup-amount-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 16.5px;
      font-weight: 800;
      color: #5b2e06;
      letter-spacing: 0.2px;
      text-shadow: 0 1px 0 rgba(255, 252, 242, 0.92);
    }
    .topup-art {
      display: inline-block;
      flex: 0 0 var(--art-size);
      width: var(--art-size);
      height: var(--art-size);
      background-image: url("/assets/ui/topup/payment-icons.webp");
      background-size: 400% 400%;
      background-repeat: no-repeat;
      filter: drop-shadow(0 2px 2px #44260438);
      vertical-align: middle;
      pointer-events: none;
    }
    .topup-pill .topup-art { transition: transform .16s ease-out; }
    .topup-pill:enabled:hover .topup-art, .topup-pill.active .topup-art { transform: translateY(-2px) scale(1.07); }
    .topup-row-left > .topup-art { align-self: center; }
    .topup-copy-btn { padding: 0; }
    .topup-qr-placeholder > .topup-art { margin-bottom: 6px; }
    .topup-vip-perk-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11.5px;
      font-weight: 800;
      color: #8f4104;
      background: linear-gradient(180deg, #fff5cc 0%, #fde08d 100%);
      border: 1px solid #d99b26;
      border-radius: 999px;
      padding: 2px 9px;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8), 0 1px 3px rgba(140, 76, 8, 0.16);
    }
    .topup-ecoin-preview {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 800;
      color: #fffef5;
      background: linear-gradient(180deg, #17a589 0%, #0d7a64 55%, #095c4c 100%);
      border: 1.5px solid #f4c856;
      padding: 4px 12px;
      border-radius: 999px;
      text-shadow: 0 1px 2px rgba(4, 38, 30, 0.72);
      box-shadow:
        0 3px 8px rgba(10, 74, 58, 0.26),
        inset 0 1px 1px rgba(255, 255, 255, 0.45);
    }
    .topup-ecoin-preview.pop {
      animation: topupPreviewPop 0.26s cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* Hàng thẻ chọn mệnh giá 2 dòng kích thích nạp */
    .topup-pills-row {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 7px;
      padding-top: 10px;
    }
    .topup-pill {
      position: relative;
      height: 84px;
      padding: 8px 4px 4px;
      border-radius: 11px;
      border: 1.5px solid #c9a86a;
      background: linear-gradient(180deg, #fffdf6 0%, #faefd6 52%, #eedcb6 100%);
      color: #4f2a06;
      font-family: inherit;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      overflow: visible;
      box-shadow:
        inset 0 2px 1px rgba(255, 255, 255, 0.92),
        inset 0 -2px 2px rgba(162, 118, 52, 0.22),
        0 3px 0 #b8914f,
        0 4px 7px rgba(84, 50, 10, 0.16);
      transition: transform 0.14s ease, filter 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
    }
    .topup-pill-vnd {
      font-size: 14.5px;
      font-weight: 800;
      line-height: 1.1;
      color: #4a2404;
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.85);
    }
    .topup-pill-ecoin {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-size: 11px;
      font-weight: 800;
      line-height: 1.1;
      color: #0f704c;
    }
    /* Nhãn cấp gói nạp dạng Jelly 3D đồng bộ toàn game */
    .topup-pill-badge {
      position: absolute;
      top: -12px;
      left: 50%;
      transform: translateX(-50%);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
      z-index: 3;
      pointer-events: none;
      filter: drop-shadow(0 2px 3px rgba(42, 20, 0, 0.24));
      transition: transform 0.16s ease-out, filter 0.16s ease-out;
    }
    .topup-pill-badge.hot {
      filter: drop-shadow(0 2px 4px rgba(168, 22, 16, 0.36));
    }
    .topup-pill-badge.vip {
      filter: drop-shadow(0 2px 5px rgba(128, 20, 210, 0.40));
    }
    .topup-pill:hover .topup-pill-badge,
    .topup-pill.active .topup-pill-badge {
      transform: translateX(-50%) translateY(-1px) scale(1.04);
    }
    .topup-pill.tier-vip {
      border-color: #d99b26;
      background: linear-gradient(180deg, #fffbe6 0%, #fdeba8 52%, #f5cf6e 100%);
      box-shadow:
        inset 0 2px 1px rgba(255, 255, 255, 0.92),
        0 3px 0 #b87414,
        0 4px 10px rgba(196, 118, 12, 0.25);
      animation: topupPulseGold 2.6s ease-in-out infinite;
    }
    .topup-pill:hover {
      transform: translateY(-2px);
      filter: brightness(1.03);
      border-color: #14a4c4;
    }
    .topup-pill.active {
      border-color: #027394;
      background: linear-gradient(180deg, #52e5ff 0%, #14bddb 46%, #008db0 54%, #007091 100%);
      transform: translateY(-2px);
      animation: none;
      box-shadow:
        inset 0 2px 2px rgba(255, 255, 255, 0.68),
        inset 0 -2px 2px rgba(0, 66, 88, 0.45),
        0 3px 0 #005470,
        0 6px 14px rgba(0, 146, 178, 0.44);
    }
    .topup-pill.active .topup-pill-vnd {
      color: #ffffff;
      text-shadow: 0 1.5px 2px rgba(0, 48, 72, 0.78);
    }
    .topup-pill.active .topup-pill-ecoin {
      color: #fff6b8;
      text-shadow: 0 1px 2px rgba(0, 46, 66, 0.68);
    }

    /* Khối chính 2 cột: nền kem ấm đồng bộ + dải ribbon thông báo hoàng gia */
    .topup-main-box {
      position: relative;
      z-index: 2;
      background: linear-gradient(180deg, #f8efd7 0%, #f1e3c2 52%, #ead8b0 100%);
      border: 1.5px solid rgba(186, 144, 74, 0.56);
      border-radius: 14px;
      padding: 12px 16px 15px;
      box-shadow:
        inset 0 2px 6px rgba(132, 92, 32, 0.12),
        0 1.5px 0 rgba(255, 252, 240, 0.88);
    }
    /* Dải thông báo trên cùng: ribbon gradient xanh hoàng gia mờ 2 đầu, chữ trắng-vàng sang trọng */
    .topup-notice {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      text-align: center;
      font-size: 13.5px;
      font-weight: 800;
      color: #fff6cc;
      letter-spacing: 0.35px;
      margin: 0 auto 13px;
      padding: 6px 18px;
      border-radius: 999px;
      background: linear-gradient(90deg, rgba(12, 62, 108, 0.06) 0%, rgba(12, 66, 114, 0.88) 16%, rgba(16, 86, 138, 0.94) 50%, rgba(12, 66, 114, 0.88) 84%, rgba(12, 62, 108, 0.06) 100%);
      text-shadow: 0 1.5px 2px rgba(4, 24, 52, 0.78);
      overflow: hidden;
    }
    .topup-notice::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(90deg, transparent, rgba(255, 245, 196, 0.22), transparent);
      width: 38%;
      animation: topupShimmerSweep 4.6s ease-in-out infinite;
      pointer-events: none;
    }
    .topup-notice-accent {
      color: #7bf4ff;
    }

    .topup-grid {
      display: grid;
      grid-template-columns: 1.24fr 1px 0.96fr;
      gap: 16px;
      align-items: center;
    }
    .topup-divider {
      width: 1px;
      height: 100%;
      min-height: 222px;
      background: linear-gradient(180deg, transparent, rgba(176, 134, 68, 0.55) 20%, rgba(176, 134, 68, 0.55) 80%, transparent);
    }

    /* Cột trái: Thông tin chuyển khoản sạch sẽ, ấm áp, tương phản cao */
    .topup-info-col {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .topup-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 7px 11px;
      background: linear-gradient(180deg, #fffdf7 0%, #f9f0da 100%);
      border: 1.2px solid rgba(196, 156, 88, 0.55);
      border-radius: 10px;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.9),
        0 1.5px 3px rgba(102, 66, 16, 0.08);
      transition: border-color 0.14s ease, box-shadow 0.14s ease;
    }
    .topup-row:hover {
      border-color: rgba(20, 164, 196, 0.65);
    }
    .topup-row-left {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
      flex: 1;
    }
    .topup-field-label {
      width: 68px;
      flex-shrink: 0;
      font-size: 13px;
      font-weight: 800;
      color: #7c4d18;
      padding-top: 2px;
    }
    .topup-field-val-wrap {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .topup-field-val {
      font-size: 15.5px;
      font-weight: 800;
      color: #2b1804;
      word-break: break-all;
      line-height: 1.2;
    }
    .topup-field-val.amount {
      color: #c25106;
      font-size: 18px;
      letter-spacing: 0.2px;
    }
    .topup-field-val.code {
      color: #0a6847;
      font-size: 17px;
      letter-spacing: 0.6px;
    }
    .topup-field-hint {
      font-size: 11px;
      font-weight: 700;
      color: #b91c1c;
      margin-top: 2px;
    }
    /* Nút copy dạng nút game 3D vàng cam bóng */
    .topup-copy-btn {
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: 9px;
      border: 1.5px solid #c97a00;
      background: linear-gradient(180deg, #ffe55c 0%, #ffb712 52%, #e68200 100%);
      color: #4a2200;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow:
        inset 0 2px 1px rgba(255, 255, 255, 0.72),
        0 2px 0 #a35c00,
        0 3px 5px rgba(82, 42, 0, 0.18);
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .topup-copy-btn:hover {
      transform: scale(1.07);
      filter: brightness(1.06);
    }
    .topup-copy-btn.copied {
      border-color: #15803d;
      background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%);
      color: #ffffff;
      box-shadow: inset 0 2px 1px rgba(255, 255, 255, 0.5), 0 2px 0 #14532d;
    }

    /* Cột phải: Khung QR nổi 3D + góc ngắm vàng-lam + tia quét laser mượt */
    .topup-qr-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }
    .topup-qr-frame {
      position: relative;
      width: 210px;
      height: 210px;
      padding: 10px;
      background: linear-gradient(180deg, #ffffff 0%, #fffdf5 100%);
      border-radius: 16px;
      border: 2.5px solid #16bfd4;
      box-shadow:
        0 8px 20px rgba(8, 52, 74, 0.22),
        0 0 0 3px rgba(255, 250, 232, 0.9),
        0 0 18px rgba(22, 191, 212, 0.22);
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      overflow: hidden;
      transition: border-color 0.25s ease, box-shadow 0.25s ease;
    }
    .topup-qr-frame.scanning::after {
      content: "";
      position: absolute;
      left: 10px;
      right: 10px;
      height: 3px;
      border-radius: 999px;
      background: linear-gradient(90deg, transparent, rgba(20, 200, 230, 0.85) 35%, #ffffff 50%, rgba(20, 200, 230, 0.85) 65%, transparent);
      box-shadow: 0 0 10px rgba(20, 200, 230, 0.65);
      pointer-events: none;
      animation: topupQrScan 2.6s ease-in-out infinite;
    }
    .topup-qr-frame.paid {
      border-color: #16a34a;
      box-shadow:
        0 8px 24px rgba(16, 128, 62, 0.34),
        0 0 24px rgba(74, 222, 128, 0.48);
    }
    .topup-qr-frame img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      border-radius: 6px;
    }
    .topup-qr-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px;
    }
    .topup-qr-placeholder-icon {
      animation: topupFloatY 2.4s ease-in-out infinite;
      filter: drop-shadow(0 6px 10px rgba(212, 136, 16, 0.35));
    }
    .topup-qr-loading {
      font-size: 13px;
      font-weight: 800;
      color: #6e410d;
      line-height: 1.45;
    }
    .topup-countdown {
      margin-top: 9px;
      font-size: 12.5px;
      font-weight: 800;
      color: #8a5614;
    }
    .topup-status {
      margin-top: 6px;
      font-size: 12px;
      font-weight: 800;
      color: #103b48;
      background: linear-gradient(180deg, #ffffff 0%, #f2f9fb 100%);
      border: 1.4px solid rgba(18, 152, 178, 0.45);
      border-radius: 999px;
      padding: 4px 12px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 2px 5px rgba(8, 48, 66, 0.1);
    }
    .topup-status.paid {
      color: #14532d;
      background: linear-gradient(180deg, #ecfdf5 0%, #bbf7d0 100%);
      border-color: rgba(22, 163, 74, 0.72);
    }
    .topup-status.expired {
      color: #991b1b;
      background: linear-gradient(180deg, #fef2f2 0%, #fecaca 100%);
      border-color: rgba(220, 38, 38, 0.58);
    }
    /* Nút làm mới dạng vàng cam 3D bóng */
    .topup-refresh-btn {
      margin-top: 8px;
      padding: 7px 18px;
      border-radius: 999px;
      border: 1.5px solid #c97a00;
      background: linear-gradient(180deg, #ffe55c 0%, #ffb712 52%, #e68200 100%);
      color: #ffffff;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      text-shadow: 0 1.5px 2px rgba(102, 46, 0, 0.85);
      cursor: pointer;
      box-shadow: inset 0 2px 1px rgba(255, 255, 255, 0.65), 0 3px 0 #a35c00, 0 4px 8px rgba(0, 0, 0, 0.22);
      display: none;
    }
    .topup-refresh-btn:hover {
      filter: brightness(1.06);
    }

    @media (max-width: 660px) {
      .topup-header-pill { min-width: 0; width: min(312px, 90%); box-sizing: border-box; }
      .topup-pill { height: 71px; }
      .topup-pill > .topup-art { --art-size: 27px !important; }

      .topup-pills-row {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        row-gap: 13px;
      }
      .topup-grid {
        grid-template-columns: 1fr;
      }
      .topup-divider {
        width: 100%;
        height: 1px;
        min-height: 1px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .topup-header-pill::before, .topup-notice::after, .topup-qr-frame.scanning::after,
      .topup-pill.tier-vip, .topup-qr-placeholder-icon { animation: none !important; }
      .topup-pill .topup-art { transition: none; transform: none !important; }
    }
  `;
  document.head.appendChild(style);
}

async function copyText(text, btnEl) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(String(text));
  } catch {
    const ta = document.createElement("textarea");
    ta.value = String(text);
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch {}
    ta.remove();
  }
  if (btnEl) {
    btnEl.classList.add("copied");
    btnEl.innerHTML = COPIED_ICON;
    clearTimeout(btnEl._copyT);
    btnEl._copyT = setTimeout(() => {
      btnEl.classList.remove("copied");
      btnEl.innerHTML = COPY_ICON;
    }, 1400);
  }
}

/**
 * Mở bảng Nạp Tiền tức thì (gộp chọn mệnh giá + VietQR + tự động nhận payOS webhook)
 */
export async function openPayosTopUpFlow({
  scene,
  token,
  amountVnd = null,
  packageId = null,
  onPaid,
  onError,
  onClose,
}) {
  if (!token) {
    onError?.("Bạn chưa đăng nhập!");
    return;
  }

  injectStylesOnce();

  const existing = document.getElementById("payos-modal-overlay");
  if (existing) existing.remove();

  // Tải danh sách gói nạp động từ Admin Dashboard (fallback DEFAULT_PACKAGES nếu lỗi)
  let packages = DEFAULT_PACKAGES;
  try {
    const pkgRes = await fetch("/api/payment/packages");
    const pkgJson = await pkgRes.json().catch(() => null);
    if (pkgJson?.maintenance_mode) {
      onError?.("Cổng nạp tiền đang tạm bảo trì. Vui lòng quay lại sau!");
      return;
    }
    if (pkgJson?.success && Array.isArray(pkgJson.packages) && pkgJson.packages.length > 0) {
      packages = pkgJson.packages;
    }
  } catch {}

  const minPkg = packages.reduce((best, p) => (!best || Number(p.amount_vnd) < Number(best.amount_vnd) ? p : best), null);
  const baseRate = minPkg && Number(minPkg.amount_vnd) > 0 ? Number(minPkg.ecoin) / Number(minPkg.amount_vnd) : 6.5;

  // Mặc định KHÔNG tự chọn gói nạp (tránh tạo đơn rác trên payOS khi người chơi chỉ vừa mở bảng)
  let selectedPkg =
    (packageId ? packages.find(p => p.id === packageId) : null) ||
    (amountVnd ? packages.find(p => Number(p.amount_vnd) === Number(amountVnd)) : null) ||
    null;

  let activeOrder = null;
  let pollTimer = null;
  let countdownTimer = null;
  let remainingSec = 15 * 60;
  let closed = false;
  let requestSeq = 0;

  const overlay = document.createElement("div");
  overlay.id = "payos-modal-overlay";
  overlay.innerHTML = `
    <div class="topup-panel" id="topup-panel-root" role="dialog" aria-modal="true" aria-label="Nạp Tiền">
      <div class="topup-header-pill">${topupIcon("wallet", 37)}<span>NẠP TIỀN</span></div>
      <button class="topup-close-btn" id="topup-close-btn" title="Đóng"><img src="assets/ui/shared/close.png" alt="Đóng" /></button>

      <div class="topup-amount-box">
        <div class="topup-amount-top">
          <div class="topup-amount-heading-wrap">
            <span class="topup-amount-label">${topupIcon("coin-stack", 24)}Chọn gói nạp Ecoin</span>
            <span class="topup-vip-perk-pill">${topupIcon("vip", 19)}Tích lũy điểm VIP</span>
          </div>
          <span class="topup-ecoin-preview" id="topup-ecoin-preview"><span>Chọn gói để nhận Ecoin ngay</span></span>
        </div>
        <div class="topup-pills-row" id="topup-pills-row"></div>
      </div>

      <div class="topup-main-box">
        <div class="topup-notice">
          ${topupIcon("bank", 24)}<span>CHUYỂN KHOẢN CHÍNH XÁC ĐỂ HỆ THỐNG <span class="topup-notice-accent">CỘNG ECOIN TỨC THÌ</span></span>
        </div>
        <div class="topup-grid">
          <div class="topup-info-col">
            <div class="topup-row">
              <div class="topup-row-left">
                ${topupIcon("bank", 25)}
                <div class="topup-field-label">Ngân Hàng:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val" id="topup-bank-name">MB BANK</div>
                </div>
              </div>
            </div>

            <div class="topup-row">
              <div class="topup-row-left">
                ${topupIcon("amount", 25)}
                <div class="topup-field-label">Số Tiền:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val amount" id="topup-amount-val">—</div>
                  <div class="topup-field-hint">Chuyển ĐÚNG số tiền</div>
                </div>
              </div>
              <button class="topup-copy-btn" id="topup-copy-amount" title="Sao chép số tiền">${COPY_ICON}</button>
            </div>

            <div class="topup-row">
              <div class="topup-row-left">
                ${topupIcon("memo", 25)}
                <div class="topup-field-label">Nội Dung:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val code" id="topup-content-val">—</div>
                  <div class="topup-field-hint">Nhập ĐÚNG nội dung</div>
                </div>
              </div>
              <button class="topup-copy-btn" id="topup-copy-content" title="Sao chép nội dung">${COPY_ICON}</button>
            </div>

            <div class="topup-row">
              <div class="topup-row-left">
                ${topupIcon("account", 25)}
                <div class="topup-field-label">Số TK:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val" id="topup-acc-num">—</div>
                </div>
              </div>
              <button class="topup-copy-btn" id="topup-copy-acc" title="Sao chép số tài khoản">${COPY_ICON}</button>
            </div>

            <div class="topup-row">
              <div class="topup-row-left">
                ${topupIcon("recipient", 25)}
                <div class="topup-field-label">Tên TK:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val" id="topup-acc-name">PHAM XUAN DUC</div>
                </div>
              </div>
            </div>
          </div>

          <div class="topup-divider"></div>

          <div class="topup-qr-col">
            <div class="topup-qr-frame" id="topup-qr-frame">
              <div class="topup-qr-placeholder">
                ${topupIcon("scan", 62)}
                <div class="topup-qr-loading">Chọn gói nạp phía trên<br/>để lấy mã VietQR tức thì</div>
              </div>
            </div>
            <div class="topup-countdown" id="topup-countdown">Chưa tạo mã QR</div>
            <div class="topup-status" id="topup-status">Bấm vào mệnh giá muốn nạp để lấy mã QR</div>
            <button class="topup-refresh-btn" id="topup-refresh-btn">Tạo mã QR mới</button>
          </div>
        </div>
      </div>
    </div>
  `;
  // Chỉ phủ/blur vùng khung game bên trong (#root-game), không phủ toàn trình duyệt
  const host = document.getElementById("root-game") || document.body;
  if (host === document.body) overlay.style.position = "fixed";
  host.appendChild(overlay);

  // Chặn hoàn toàn click xuyên xuống Phaser Canvas phía sau (tránh bấm nhầm Cửa Hàng / Đấu Trường)
  const prevInputEnabled = scene?.input ? scene.input.enabled : true;
  if (scene?.input) scene.input.enabled = false;
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "wheel"].forEach((evName) => {
    overlay.addEventListener(evName, (e) => e.stopPropagation());
  });

  const panelRoot = overlay.querySelector("#topup-panel-root");
  const pillsRow = overlay.querySelector("#topup-pills-row");
  const ecoinPreviewEl = overlay.querySelector("#topup-ecoin-preview");
  const bankNameEl = overlay.querySelector("#topup-bank-name");
  const amountValEl = overlay.querySelector("#topup-amount-val");
  const contentValEl = overlay.querySelector("#topup-content-val");
  const accNumEl = overlay.querySelector("#topup-acc-num");
  const accNameEl = overlay.querySelector("#topup-acc-name");
  const qrFrameEl = overlay.querySelector("#topup-qr-frame");
  const countdownEl = overlay.querySelector("#topup-countdown");
  const statusEl = overlay.querySelector("#topup-status");
  const refreshBtn = overlay.querySelector("#topup-refresh-btn");

  setTopupStatus(statusEl, "Bấm vào mệnh giá muốn nạp để lấy mã QR", "info");

  const copyAmountBtn = overlay.querySelector("#topup-copy-amount");
  const copyContentBtn = overlay.querySelector("#topup-copy-content");
  const copyAccBtn = overlay.querySelector("#topup-copy-acc");

  // Lắng nghe sự kiện Socket.IO real-time từ server khi webhook payOS báo đã nhận tiền
  const socket = scene?._worldSocket || scene?.socket || null;
  const onSocketPaid = (payload) => {
    if (closed || !activeOrder) return;
    const matchOrder = Number(payload?.order_code) === Number(activeOrder.order_code);
    const matchCode =
      payload?.transfer_code &&
      activeOrder.transfer_code &&
      String(payload.transfer_code).toUpperCase() === String(activeOrder.transfer_code).toUpperCase();
    if (matchOrder || matchCode) {
      handleSuccess(payload.ecoin, payload.ecoin_added);
    }
  };
  if (socket) socket.on("payment:paid", onSocketPaid);

  const stopTimers = () => {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  };

  const cleanup = () => {
    if (closed) return;
    closed = true;
    stopTimers();
    if (socket) socket.off("payment:paid", onSocketPaid);
    overlay.remove();
    if (scene?.input) {
      setTimeout(() => {
        try { if (scene?.input) scene.input.enabled = prevInputEnabled; } catch {}
      }, 60);
    }
    onClose?.();
  };

  const handleSuccess = (newEcoin, added) => {
    stopTimers();
    const reward = Number(added || activeOrder?.ecoin_amount || 0);
    qrFrameEl.classList.remove("scanning");
    qrFrameEl.classList.add("paid");
    spawnDomSparkBurst(qrFrameEl, panelRoot, { count: 18, goldOnly: true });
    spawnDomSparkBurst(ecoinPreviewEl, panelRoot, { count: 12, goldOnly: true });
    setTopupStatus(statusEl, `Nạp thành công! +${reward.toLocaleString("vi-VN")} Ecoin`, "check", "paid");
    countdownEl.style.color = "#15803d";
    countdownEl.textContent = "Giao dịch đã hoàn tất!";
    refreshBtn.style.display = "none";
    onPaid?.(newEcoin, reward);
    setTimeout(cleanup, 2100);
  };

  const updatePreview = (pkg) => {
    ecoinPreviewEl.innerHTML = `<span>${Number(pkg.amount_vnd).toLocaleString("vi-VN")}đ → +${Number(pkg.ecoin).toLocaleString("vi-VN")} Ecoin</span>`;
    ecoinPreviewEl.classList.remove("pop");
    void ecoinPreviewEl.offsetWidth;
    ecoinPreviewEl.classList.add("pop");
  };

  const formatTimer = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}s`;
  };

  const startOrderTracking = (order) => {
    stopTimers();
    remainingSec = Number(order.expires_in_sec || 900);
    countdownEl.style.color = "#dc2626";
    countdownEl.textContent = `QR code hết hạn sau ${formatTimer(remainingSec)}`;
    setTopupStatus(statusEl, "Đang chờ thanh toán tự động...", "refresh");
    refreshBtn.style.display = "none";

    countdownTimer = setInterval(() => {
      if (closed) return;
      remainingSec -= 1;
      if (remainingSec <= 0) {
        stopTimers();
        qrFrameEl.classList.remove("scanning");
        countdownEl.textContent = "QR code đã hết hạn!";
        setTopupStatus(statusEl, "Mã đã hết hạn — bấm Tạo mã mới", "clock", "expired");
        refreshBtn.style.display = "inline-block";
      } else {
        countdownEl.textContent = `QR code hết hạn sau ${formatTimer(remainingSec)}`;
      }
    }, 1000);

    // Polling dự phòng mỗi 3 giây (song song Socket.IO)
    pollTimer = setInterval(async () => {
      if (closed || !activeOrder) return;
      try {
        const stRes = await fetch(`/api/payment/status/${activeOrder.order_code}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const stJson = await stRes.json().catch(() => null);
        if (stJson?.success && stJson.status === "PAID") {
          handleSuccess(stJson.ecoin, stJson.ecoin_amount);
        }
      } catch {}
    }, 3000);
  };

  const renderQrImage = (order) => {
    const bankCode = encodeURIComponent(order.bank_code || "MB");
    const accNum = encodeURIComponent(order.account_number || "0396605617");
    const fallbackUrl = `https://img.vietqr.io/image/${bankCode}-${accNum}-qr_only.png?amount=${encodeURIComponent(order.amount_vnd)}&addInfo=${encodeURIComponent(order.description || order.transfer_code || "")}&accountName=${encodeURIComponent(order.account_name || "PHAM XUAN DUC")}`;
    const primaryUrl = order.qr_image_url || fallbackUrl;

    qrFrameEl.classList.remove("paid");
    qrFrameEl.classList.add("scanning");
    qrFrameEl.innerHTML = "";
    const img = document.createElement("img");
    img.alt = "VietQR thanh toán";
    img.src = primaryUrl;
    img.onerror = () => {
      if (img.src !== fallbackUrl) {
        img.src = fallbackUrl;
      } else {
        qrFrameEl.classList.remove("scanning");
        qrFrameEl.innerHTML = `<div class="topup-qr-loading">Không tải được ảnh QR.<br/>Vui lòng chuyển khoản thủ công.</div>`;
      }
    };
    qrFrameEl.appendChild(img);
  };

  const loadOrderForPackage = async (pkg, clickedBtn = null) => {
    const seq = ++requestSeq;
    selectedPkg = pkg;
    updatePreview(pkg);
    if (clickedBtn) spawnDomSparkBurst(clickedBtn, panelRoot, { count: 9 });

    // Cập nhật active pill
    pillsRow.querySelectorAll(".topup-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.pkgId === pkg.id);
    });

    stopTimers();
    qrFrameEl.classList.remove("scanning", "paid");
    amountValEl.textContent = Number(pkg.amount_vnd).toLocaleString("en-US");
    contentValEl.textContent = "Đang tạo...";
    qrFrameEl.innerHTML = `<div class="topup-qr-loading">Đang tạo mã QR...</div>`;
    setTopupStatus(statusEl, "Đang tạo đơn nạp...", "refresh");
    refreshBtn.style.display = "none";

    try {
      const res = await fetch("/api/payment/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ package_id: pkg.id, amount_vnd: pkg.amount_vnd }),
      });
      const json = await res.json().catch(() => null);
      if (closed || seq !== requestSeq) return;

      if (!res.ok || !json?.success || !json.order) {
        const msg = json?.message || "Không thể tạo đơn nạp tiền";
        setTopupStatus(statusEl, msg, "cross", "expired");
        qrFrameEl.innerHTML = `<div class="topup-qr-loading">Lỗi tạo mã QR</div>`;
        refreshBtn.style.display = "inline-block";
        onError?.(msg);
        return;
      }

      const order = json.order;
      activeOrder = order;

      bankNameEl.textContent = order.bank_name || "MB BANK";
      amountValEl.textContent = Number(order.amount_vnd).toLocaleString("en-US");
      contentValEl.textContent = order.description || order.transfer_code || "";
      accNumEl.textContent = order.account_number || "0396605617";
      accNameEl.textContent = order.account_name || "PHAM XUAN DUC";

      renderQrImage(order);
      startOrderTracking(order);
    } catch (err) {
      if (closed || seq !== requestSeq) return;
      setTopupStatus(statusEl, "Lỗi kết nối máy chủ", "cross", "expired");
      qrFrameEl.innerHTML = `<div class="topup-qr-loading">Lỗi kết nối</div>`;
      refreshBtn.style.display = "inline-block";
      onError?.("Lỗi kết nối server thanh toán!");
    }
  };

  // Render các thẻ gói nạp 2 dòng 3D (Mệnh giá + Ecoin nhận + nhãn HOT/VIP)
  packages.forEach((pkg) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const badge = getPackageBadge(pkg, baseRate);
    btn.className = "topup-pill"
      + (badge?.cls === "vip" ? " tier-vip" : "")
      + (selectedPkg && pkg.id === selectedPkg.id ? " active" : "");
    btn.dataset.pkgId = pkg.id;
    btn.innerHTML = `
      ${buildTopupTierBadgeHtml(badge)}
      ${topupIcon(packageIcon(pkg.amount_vnd), 40)}
      <span class="topup-pill-vnd"></span>
      <span class="topup-pill-ecoin">${buildDomGameIconHtml("ecoin", 12, { pad: 0 })}<span>+${formatCompactEcoin(pkg.ecoin)}</span></span>
    `;
    btn.querySelector(".topup-pill-vnd").textContent = pkg.label;
    btn.addEventListener("click", () => {
      if (selectedPkg && selectedPkg.id === pkg.id && activeOrder && remainingSec > 0) return;
      loadOrderForPackage(pkg, btn);
    });
    pillsRow.appendChild(btn);
  });

  // Sự kiện nút Copy
  copyAmountBtn.addEventListener("click", () => {
    const val = activeOrder?.amount_vnd || selectedPkg?.amount_vnd;
    if (val) copyText(val, copyAmountBtn);
  });
  copyContentBtn.addEventListener("click", () => {
    const val = activeOrder?.description || activeOrder?.transfer_code || "";
    if (val) copyText(val, copyContentBtn);
  });
  copyAccBtn.addEventListener("click", () => {
    const val = activeOrder?.account_number || "";
    if (val) copyText(val, copyAccBtn);
  });

  // Nút Tạo mã mới khi hết hạn / lỗi
  refreshBtn.addEventListener("click", () => {
    if (selectedPkg) loadOrderForPackage(selectedPkg);
  });

  // Đóng modal
  overlay.querySelector("#topup-close-btn").addEventListener("click", cleanup);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) cleanup();
  });

  // Chỉ tự tạo đơn ngay nếu nơi gọi chủ động truyền sẵn mệnh giá
  if (selectedPkg) {
    loadOrderForPackage(selectedPkg);
  }
}
