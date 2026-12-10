/**
 * vipBadge.js — Hệ thống hiển thị Huy Hiệu Cấp Đánh Giá (F -> E -> D -> C -> SS -> VIP)
 * và Popup Bảng Ưu Ái & Nhận Quà Mốc phong cách kem ấm CSKH.
 * Cắt trực tiếp từ assets/ui/shared/item.png (256x171) theo tọa độ chuẩn trong vipTiers.js.
 */

import {
  VIP_TIERS,
  VIP_TIER_MAP,
  VIP_BADGE_SHEET_PATH,
  VIP_BADGE_SHEET_W,
  VIP_BADGE_SHEET_H,
  normalizeVipTier,
  getVipTierConfig,
  getNextVipTier,
  getClaimableVipTiers,
  formatVnd,
} from "../shared/vipTiers.js";
import { getCreamLinenDataURL } from "./creamPanel.js";
import { openPayosTopUpFlow } from "./payosModal.js";
import { SERVER_URL } from "../config.js";

export const VIP_SHEET_KEY = "rarity_badge_sheet";

let _htmlSheetImg = null;
let _htmlSheetPromise = null;

function loadHtmlBadgeSheet() {
  if (_htmlSheetImg && _htmlSheetImg.complete && _htmlSheetImg.naturalWidth > 0) {
    return Promise.resolve(_htmlSheetImg);
  }
  if (_htmlSheetPromise) return _htmlSheetPromise;
  _htmlSheetPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => { _htmlSheetImg = img; resolve(img); };
    img.onerror = () => resolve(null);
    img.src = `/${VIP_BADGE_SHEET_PATH}`;
  });
  return _htmlSheetPromise;
}

export function preloadVipBadgeSheet(scene) {
  if (!scene?.load || scene.textures?.exists(VIP_SHEET_KEY)) return;
  scene.load.image(VIP_SHEET_KEY, VIP_BADGE_SHEET_PATH);
}

/**
 * Tạo CanvasTexture 2x sắc nét cho 1 huy hiệu VIP (F/E/D/C/SS/VIP).
 * Nếu texture sheet đã có sẵn trong Phaser -> tạo đồng bộ ngay.
 * Nếu chưa có -> trả null (hoặc dùng createPhaserVipBadge để tự load async).
 */
export function ensureVipBadgeTexture(scene, tier, displayH = 22) {
  const norm = normalizeVipTier(tier);
  if (!norm || !scene?.textures) return null;
  const cfg = VIP_TIER_MAP[norm];
  if (!cfg?.sprite) return null;

  const f = cfg.sprite;
  const h = Math.max(14, Math.round(displayH));
  const w = Math.round(h * (f.w / f.h));
  const pad = 3;
  const key = `vip_badge_crop_v1_${norm}_${w}x${h}`;

  if (scene.textures.exists(key)) {
    return { key, w: w + pad * 2, h: h + pad * 2, innerW: w, innerH: h, pad };
  }

  let srcImg = null;
  if (scene.textures.exists(VIP_SHEET_KEY)) {
    srcImg = scene.textures.get(VIP_SHEET_KEY).getSourceImage();
  } else if (_htmlSheetImg && _htmlSheetImg.complete && _htmlSheetImg.naturalWidth > 0) {
    srcImg = _htmlSheetImg;
  }
  if (!srcImg) return null;

  const DPR = 2;
  const cw = (w + pad * 2) * DPR;
  const ch = (h + pad * 2) * DPR;
  const cTex = scene.textures.createCanvas(key, cw, ch);
  const ctx = cTex.getContext();
  ctx.save();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.shadowColor = "rgba(0, 0, 0, 0.36)";
  ctx.shadowBlur = 2.5;
  ctx.shadowOffsetY = 1.2;
  ctx.drawImage(srcImg, f.x, f.y, f.w, f.h, pad, pad, w, h);
  ctx.restore();
  cTex.refresh();

  return { key, w: w + pad * 2, h: h + pad * 2, innerW: w, innerH: h, pad };
}

/**
 * Tạo Phaser Image hiển thị huy hiệu VIP (tự động fallback load HTML Image nếu scene chưa preload).
 */
export function createPhaserVipBadge(scene, {
  x = 0,
  y = 0,
  tier = null,
  height = 22,
  originX = 0.5,
  originY = 0.5,
  depth = 10,
  push = null,
  onReady = null,
} = {}) {
  const norm = normalizeVipTier(tier);
  if (!norm || !scene) return null;

  const build = () => {
    const info = ensureVipBadgeTexture(scene, norm, height);
    if (!info) return null;
    const img = scene.add.image(x, y, info.key)
      .setOrigin(originX, originY)
      .setDisplaySize(info.w, info.h)
      .setDepth(depth);
    if (typeof push === "function") push(img);
    if (typeof onReady === "function") onReady(img, info);
    return img;
  };

  const immediate = build();
  if (immediate) return immediate;

  loadHtmlBadgeSheet().then((loaded) => {
    if (!loaded || !scene?.sys?.isActive?.()) return;
    build();
  });
  return null;
}

/**
 * Tạo HTML element (<span>) cắt huy hiệu VIP sắc nét bằng CSS background-position
 * để dùng trong DOM UI (Modal VIP, MatchResultOverlay, v.v.).
 */
export function buildDomVipBadgeHtml(tier, displayH = 22) {
  const norm = normalizeVipTier(tier);
  if (!norm) return "";
  const cfg = VIP_TIER_MAP[norm];
  if (!cfg?.sprite) return "";
  const f = cfg.sprite;
  const scale = displayH / f.h;
  const w = Math.round(f.w * scale);
  const h = Math.round(displayH);
  const bgW = (VIP_BADGE_SHEET_W * scale).toFixed(2);
  const bgH = (VIP_BADGE_SHEET_H * scale).toFixed(2);
  const posX = (-f.x * scale).toFixed(2);
  const posY = (-f.y * scale).toFixed(2);
  return `<span class="cpvm-vip-sprite" title="${cfg.title}" style="display:inline-block;vertical-align:middle;width:${w}px;height:${h}px;background-image:url('/${VIP_BADGE_SHEET_PATH}');background-repeat:no-repeat;background-size:${bgW}px ${bgH}px;background-position:${posX}px ${posY}px;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.35));flex-shrink:0;"></span>`;
}

/**
 * Lấy trạng thái VIP của người chơi hiện tại từ Server.
 */
export async function fetchMyVipStatus(userId) {
  try {
    const token = localStorage.getItem("token") || "";
    const uid = Number(userId || 0);
    const qs = uid ? `?user_id=${uid}` : "";
    const res = await fetch(`${SERVER_URL}/api/vip/status${qs}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const data = await res.json();
    if (data?.success) {
      window.__myVipStatus = data;
      return data;
    }
  } catch {}
  return null;
}

function injectVipModalStyles() {
  const old = document.getElementById("cpvm-vip-modal-css");
  if (old) old.remove();
  const style = document.createElement("style");
  style.id = "cpvm-vip-modal-css";
  style.textContent = `
    .cpvm-vip-backdrop {
      position: absolute;
      inset: 0;
      z-index: 9800;
      background: rgba(0, 0, 0, 0.46);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Signika', 'Segoe UI', system-ui, sans-serif;
      padding: 8px 16px 52px;
      box-sizing: border-box;
      animation: cpvmVipFadeIn 0.18s ease-out;
    }
    @keyframes cpvmVipFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes cpvmVipPopIn { from { transform: scale(0.94) translateY(6px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }

    .cpvm-vip-shell {
      position: relative;
      width: 820px;
      max-width: 94%;
      height: 500px;
      max-height: 86%;
      display: flex;
      flex-direction: column;
      animation: cpvmVipPopIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* Folder Tabs gắn mép trên đồng bộ 100% CSKH */
    .cpvm-vip-folder-tabs {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      padding: 0 26px;
      margin-bottom: -3px;
      position: relative;
      z-index: 1;
      flex-shrink: 0;
    }
    .cpvm-vip-folder-btn {
      position: relative;
      height: 40px;
      min-width: 158px;
      padding: 0 18px;
      border: 1.8px solid rgba(255, 248, 232, 0.72);
      border-bottom: none;
      border-radius: 13px 13px 0 0;
      background: linear-gradient(180deg, #e5cb9b 0%, #cfb078 58%, #be9c62 100%);
      color: #56300a;
      font-family: inherit;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.3px;
      text-transform: uppercase;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      box-shadow: inset 0 1.5px 0 rgba(255, 250, 236, 0.45);
      transition: filter 0.12s ease, height 0.14s ease;
      user-select: none;
    }
    .cpvm-vip-folder-btn:hover { filter: brightness(1.04); }
    .cpvm-vip-folder-btn.active {
      height: 46px;
      border: 3px solid #ffffff;
      border-bottom: none;
      border-radius: 14px 14px 0 0;
      background: linear-gradient(180deg, #fffdf4 0%, #fcf4dc 56%, #f4e4bc 100%);
      color: #4a2805;
      box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.14), inset 0 2px 0 rgba(255, 255, 255, 0.9);
      z-index: 2;
    }
    .cpvm-vip-folder-dot {
      width: 9px; height: 9px; border-radius: 50%;
      background: #ef4444; border: 1.5px solid #fffdf5;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
    }

    /* Khung kem ấm đồng bộ 100% CSKH */
    .cpvm-vip-panel {
      position: relative;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      z-index: 2;
      background:
        repeating-linear-gradient(45deg, rgba(186, 160, 116, 0.045) 0px, rgba(186, 160, 116, 0.045) 1px, transparent 1px, transparent 8px),
        repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.06) 0px, rgba(255, 255, 255, 0.06) 1px, transparent 1px, transparent 8px),
        linear-gradient(180deg, #fcf4dc 0%, #f5e6be 58%, #ebd397 100%);
      border: 3px solid #ffffff;
      border-radius: 20px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.44), 0 0 0 1.8px rgba(154, 106, 26, 0.42);
      padding: 20px 24px 22px;
      box-sizing: border-box;
      color: #4a2400;
    }
    .cpvm-vip-panel::before {
      content: "";
      position: absolute;
      inset: 8px;
      border: 1.35px dashed rgba(154, 120, 62, 0.52);
      border-radius: 13px;
      pointer-events: none;
    }

    .cpvm-vip-close {
      position: absolute;
      top: -15px;
      right: -15px;
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.14s ease;
      z-index: 6;
    }
    .cpvm-vip-close img { width: 44px; height: 44px; display: block; pointer-events: none; }
    .cpvm-vip-close:hover { transform: scale(1.1) rotate(6deg); }

    .cpvm-vip-body {
      flex: 1;
      min-height: 0;
      position: relative;
      z-index: 2;
      padding: 2px 4px 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
    }

    /* Thanh tiến độ tích nạp — Hero card nổi bật */
    .cpvm-vip-summary {
      background: linear-gradient(135deg, #fff8e2 0%, #f5e2b3 55%, #ebd08f 100%);
      border: 1.5px solid rgba(196, 140, 42, 0.58);
      border-radius: 14px;
      padding: 11px 14px;
      flex-shrink: 0;
      box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.9), 0 4px 12px rgba(112, 70, 12, 0.14);
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .cpvm-vip-cur-box {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-right: 12px;
      border-right: 1.5px dashed rgba(164, 120, 46, 0.38);
    }
    .cpvm-vip-aura {
      width: 48px;
      height: 48px;
      border-radius: 13px;
      background: radial-gradient(circle at 50% 45%, rgba(255, 232, 140, 0.85) 0%, rgba(217, 152, 42, 0.25) 75%);
      border: 1.5px solid rgba(217, 152, 42, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(180, 110, 16, 0.22);
    }
    .cpvm-vip-progress-wrap { flex: 1; min-width: 220px; }
    .cpvm-vip-progress-top {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 13px; font-weight: 800; color: #542d07; margin-bottom: 6px;
    }
    .cpvm-vip-bar-bg {
      position: relative;
      height: 14px; border-radius: 999px; background: rgba(95, 62, 18, 0.20);
      overflow: hidden; box-shadow: inset 0 2px 4px rgba(0,0,0,0.22);
      border: 1px solid rgba(145, 104, 42, 0.45);
    }
    .cpvm-vip-bar-fill {
      position: relative;
      height: 100%; border-radius: 999px;
      background: linear-gradient(90deg, #ea580c 0%, #f59e0b 45%, #fde047 100%);
      transition: width 0.35s ease;
      overflow: hidden;
    }
    .cpvm-vip-bar-fill::after {
      content: "";
      position: absolute; inset: 0;
      background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.48) 50%, transparent 100%);
      transform: translateX(-100%);
      animation: cpvmShimmer 2.4s infinite;
    }
    @keyframes cpvmShimmer { 100% { transform: translateX(100%); } }

    .cpvm-vip-topup-cta {
      padding: 8px 16px;
      border-radius: 999px;
      border: 2px solid #fff9e6;
      background: linear-gradient(180deg, #fbbf24 0%, #d97706 100%);
      color: #ffffff;
      font-family: inherit;
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.3px;
      cursor: pointer;
      text-shadow: 0 1.5px 2px rgba(90, 40, 0, 0.6);
      box-shadow: 0 3px 0 #92400e, 0 5px 12px rgba(180, 83, 9, 0.28), inset 0 1.5px 0 rgba(255,255,255,0.7);
      transition: transform 0.12s ease, filter 0.12s ease;
      flex-shrink: 0;
    }
    .cpvm-vip-topup-cta:hover { filter: brightness(1.07); transform: translateY(-1px); }
    .cpvm-vip-topup-cta:active { transform: translateY(1px); }

    .cpvm-vip-tabs {
      display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; flex-shrink: 0;
    }
    .cpvm-vip-tab {
      position: relative; border-radius: 13px; padding: 7px 4px 6px;
      border: 1.5px solid rgba(164, 120, 52, 0.45);
      background: linear-gradient(180deg, #f9f0d8 0%, #ebd8ae 100%);
      cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px;
      transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
      box-shadow: 0 2px 0 rgba(164, 120, 52, 0.22);
    }
    .cpvm-vip-tab.is-high {
      background: linear-gradient(180deg, #fff9e2 0%, #f8df9c 100%);
      border-color: rgba(217, 119, 6, 0.55);
    }
    .cpvm-vip-tab:hover { transform: translateY(-2px); }
    .cpvm-vip-tab.active {
      background: linear-gradient(180deg, #ffffff 0%, #fde69d 100%);
      border-color: #d97706;
      box-shadow: 0 0 0 2.5px rgba(245, 158, 11, 0.38), 0 5px 12px rgba(146, 64, 14, 0.22);
    }
    .cpvm-vip-tab.locked { opacity: 0.80; }
    .cpvm-vip-tab-vnd { font-size: 11px; font-weight: 900; color: #6e410d; }
    .cpvm-vip-tab-sub {
      font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 99px;
      background: rgba(22, 163, 74, 0.14); color: #15803d;
    }
    .cpvm-vip-tab.locked .cpvm-vip-tab-sub {
      background: rgba(120, 76, 18, 0.12); color: #7c4d15;
    }
    .cpvm-vip-dot {
      position: absolute; top: -4px; right: -4px;
      width: 11px; height: 11px; border-radius: 50%;
      background: #ef4444; border: 2px solid #fffdf5;
      box-shadow: 0 1px 4px rgba(0,0,0,0.35);
    }

    .cpvm-vip-detail {
      flex: 1; min-height: 0;
      background: linear-gradient(180deg, #f8ecd0 0%, #f2e0b6 100%);
      border: 1.5px solid rgba(176, 138, 76, 0.52);
      border-radius: 14px; padding: 12px 16px;
      box-shadow: inset 0 2px 6px rgba(132, 96, 44, 0.14), 0 1.5px 0 rgba(255, 252, 240, 0.85);
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .cpvm-vip-detail-hdr {
      display: flex; align-items: center; justify-content: space-between;
      padding-bottom: 8px; margin-bottom: 8px;
      border-bottom: 1px dashed rgba(164, 120, 52, 0.42);
    }
    .cpvm-vip-status-pill {
      padding: 4px 11px; border-radius: 999px; font-size: 11.5px; font-weight: 900;
      letter-spacing: 0.2px;
    }
    .cpvm-vip-status-pill.open { background: rgba(22, 163, 74, 0.15); color: #15803d; border: 1px solid rgba(22, 163, 74, 0.35); }
    .cpvm-vip-status-pill.lock { background: rgba(217, 119, 6, 0.14); color: #9a3412; border: 1px solid rgba(217, 119, 6, 0.32); }

    .cpvm-vip-perks-grid {
      display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px 12px;
    }
    .cpvm-vip-perk-item {
      background: rgba(255, 253, 246, 0.92);
      border: 1px solid rgba(182, 140, 74, 0.42);
      border-radius: 10px; padding: 7px 11px;
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      font-size: 12.5px; font-weight: 700; color: #542d07;
      box-shadow: 0 1.5px 0 rgba(182, 140, 74, 0.14);
    }
    .cpvm-vip-perk-val { font-weight: 900; color: #b45309; text-align: right; }
    .cpvm-vip-reward-bar {
      margin-top: 9px; padding-top: 9px;
      border-top: 1px dashed rgba(164, 120, 52, 0.42);
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    }
    .cpvm-vip-reward-chips {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 4px;
    }
    .cpvm-vip-rchip {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 10px; border-radius: 999px;
      background: linear-gradient(180deg, #fffdf4 0%, #fef0c7 100%);
      border: 1.2px solid rgba(217, 119, 6, 0.45);
      font-size: 12.5px; font-weight: 900; color: #78350f;
      box-shadow: 0 1.5px 0 rgba(180, 110, 16, 0.16);
    }
    .cpvm-vip-btn {
      padding: 9px 22px; border-radius: 999px; border: 2px solid #fff8e1;
      font-family: inherit; font-size: 13.5px; font-weight: 900;
      color: #fff; cursor: pointer;
      text-shadow: 0 1.5px 2px rgba(0,0,0,0.45);
      box-shadow: 0 3px 0 rgba(90, 50, 10, 0.28), inset 0 1.5px 0 rgba(255,255,255,0.65);
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .cpvm-vip-btn.claim {
      background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%);
      box-shadow: 0 3px 0 #14532d, 0 5px 14px rgba(22, 163, 74, 0.34), inset 0 1.5px 0 rgba(255,255,255,0.65);
    }
    .cpvm-vip-btn.claim:hover { filter: brightness(1.06); transform: translateY(-1px); }
    .cpvm-vip-btn.claimed { background: linear-gradient(180deg, #94a3b8 0%, #64748b 100%); cursor: default; }
    .cpvm-vip-btn.topup {
      background: linear-gradient(180deg, #fbbf24 0%, #d97706 100%);
      box-shadow: 0 3px 0 #92400e, 0 5px 12px rgba(217, 119, 6, 0.3), inset 0 1.5px 0 rgba(255,255,255,0.65);
    }
    .cpvm-vip-btn.topup:hover { filter: brightness(1.06); transform: translateY(-1px); }
    .cpvm-vip-msg { font-size: 12px; font-weight: 800; color: #15803d; min-height: 15px; margin-top: 2px; }

    /* Bảng so sánh 6 cấp (Tab 2) */
    .cpvm-vip-table-wrap {
      flex: 1; min-height: 0; overflow-y: auto;
      background: linear-gradient(180deg, #dfca9e 0%, #ead8b2 26%, #f4e8ca 72%, #f9f0d8 100%);
      border: 1px solid rgba(176, 138, 76, 0.48);
      border-radius: 13px; padding: 10px 12px;
      box-shadow: inset 0 2px 4px rgba(132, 96, 44, 0.2), 0 1.5px 0 rgba(255, 252, 240, 0.78);
    }
    .cpvm-vip-table {
      width: 100%; border-collapse: collapse; font-size: 12.5px; color: #4a2400;
    }
    .cpvm-vip-table th {
      text-align: left; padding: 7px 8px; font-weight: 900; color: #6b3c08;
      border-bottom: 1.5px solid rgba(154, 106, 26, 0.42);
    }
    .cpvm-vip-table td {
      padding: 7px 8px; font-weight: 700;
      border-bottom: 1px dashed rgba(154, 120, 62, 0.35);
    }
    .cpvm-vip-table tr.is-cur {
      background: rgba(255, 250, 232, 0.75);
    }
  `;
  document.head.appendChild(style);
}

/**
 * Mở Popup xem bảng 6 Cấp Đánh Giá, tiến độ tích nạp & nhận quà mốc 1 lần (đồng bộ giao diện CSKH).
 */
export async function openVipModal({ scene = null, userId = null, onClaimed = null, readOnly = false, previewTier = null, previewTopup = 0 } = {}) {
  injectVipModalStyles();
  const prev = document.getElementById("cpvm-vip-modal-root");
  if (prev) prev.remove();

  let statusData = null;
  if (!readOnly) {
    statusData = await fetchMyVipStatus(userId);
  }

  let totalVnd = Number(statusData?.total_topup_vnd ?? previewTopup ?? 0);
  let curTier = normalizeVipTier(statusData?.vip_tier ?? previewTier) || "F";
  let claimedTiers = Array.isArray(statusData?.claimed_tiers) ? [...statusData.claimed_tiers] : [];
  let selectedTier = curTier;
  let folderTab = "tiers"; // "tiers" | "compare"

  const root = document.createElement("div");
  root.id = "cpvm-vip-modal-root";
  root.className = "cpvm-vip-backdrop";

  const mountHost = document.getElementById("root-game") || document.body;
  if (mountHost === document.body) {
    root.style.position = "fixed";
  }

  const close = () => root.remove();
  const triggerTopUp = () => {
    close();
    const token = localStorage.getItem("token") || "";
    openPayosTopUpFlow({ scene, token });
  };
  root.addEventListener("click", (e) => { if (e.target === root) close(); });

  const render = (toastMsg = "", isErr = false) => {
    const nextCfg = getNextVipTier(totalVnd);
    const claimableSet = new Set(getClaimableVipTiers(totalVnd, claimedTiers));
    const selCfg = getVipTierConfig(selectedTier) || VIP_TIERS[0];
    const isUnlocked = totalVnd >= selCfg.min_topup_vnd;
    const isClaimed = claimedTiers.includes(selCfg.tier);

    let progPct = 100;
    let progText = "Đã đạt cấp tối đa VIP";
    if (nextCfg) {
      progPct = Math.max(0, Math.min(100, Math.round((totalVnd / nextCfg.min_topup_vnd) * 100)));
      progText = `Còn ${formatVnd(nextCfg.min_topup_vnd - totalVnd)} lên ${nextCfg.label}`;
    }

    const tierTabHtml = `
      <div class="cpvm-vip-summary">
        <div class="cpvm-vip-cur-box">
          <div class="cpvm-vip-aura">
            ${buildDomVipBadgeHtml(curTier, curTier === "VIP" ? 38 : 30)}
          </div>
          <div>
            <div style="font-size:11px;font-weight:800;color:#854d0e;text-transform:uppercase;letter-spacing:0.3px;">Cấp hiện tại</div>
            <div style="font-size:16px;font-weight:900;color:#4a2404;">${formatVnd(totalVnd)}</div>
          </div>
        </div>
        <div class="cpvm-vip-progress-wrap">
          <div class="cpvm-vip-progress-top">
            <span>${getVipTierConfig(curTier)?.title || curTier}</span>
            <span style="color:#b45309;">${progText}</span>
          </div>
          <div class="cpvm-vip-bar-bg">
            <div class="cpvm-vip-bar-fill" style="width:${progPct}%"></div>
          </div>
        </div>
        ${readOnly ? "" : `<button type="button" id="cpvmVipTopUpNowBtn" class="cpvm-vip-topup-cta">+ NẠP NGAY</button>`}
      </div>

      <div class="cpvm-vip-tabs">
        ${VIP_TIERS.map((t) => {
          const activeCls = t.tier === selectedTier ? "active" : "";
          const unlocked = totalVnd >= t.min_topup_vnd;
          const lockCls = unlocked ? "" : "locked";
          const highCls = (t.tier === "SS" || t.tier === "VIP") ? "is-high" : "";
          const hasDot = !readOnly && claimableSet.has(t.tier);
          const vndLabel = t.min_topup_vnd <= 0 ? "Khởi đầu" : `${(t.min_topup_vnd / 1000).toLocaleString("vi-VN")}K`;
          const subLabel = unlocked ? (t.tier === curTier ? "Hiện tại" : "Đã mở") : "Khóa";
          return `
            <button type="button" class="cpvm-vip-tab ${activeCls} ${lockCls} ${highCls}" data-vip-tab="${t.tier}">
              ${hasDot ? `<span class="cpvm-vip-dot"></span>` : ""}
              ${buildDomVipBadgeHtml(t.tier, t.tier === "VIP" ? 30 : 25)}
              <span class="cpvm-vip-tab-vnd">${vndLabel}</span>
              <span class="cpvm-vip-tab-sub">${subLabel}</span>
            </button>
          `;
        }).join("")}
      </div>

      <div class="cpvm-vip-detail">
        <div>
          <div class="cpvm-vip-detail-hdr">
            <div style="display:flex;align-items:center;gap:10px;">
              ${buildDomVipBadgeHtml(selCfg.tier, selCfg.tier === "VIP" ? 38 : 32)}
              <div>
                <div style="font-size:16.5px;font-weight:900;color:#4a2404;">${selCfg.title}</div>
                <div style="font-size:12px;font-weight:700;color:#7c4d15;">
                  ${selCfg.min_topup_vnd <= 0 ? "Cấp xuất phát miễn phí (không cần nạp)" : `Mốc tích nạp: ${formatVnd(selCfg.min_topup_vnd)}`}
                </div>
              </div>
            </div>
            <span class="cpvm-vip-status-pill ${isUnlocked ? "open" : "lock"}">
              ${isUnlocked ? "✓ ĐÃ MỞ KHÓA" : `THIẾU ${formatVnd(selCfg.min_topup_vnd - totalVnd)}`}
            </span>
          </div>

          <div class="cpvm-vip-perks-grid">
            <div class="cpvm-vip-perk-item"><span>🪙 Thưởng Ecoin thắng trận</span><span class="cpvm-vip-perk-val">+${selCfg.ecoin_win_bonus_pct}%</span></div>
            <div class="cpvm-vip-perk-item"><span>🏆 Thưởng EXP (Cúp)</span><span class="cpvm-vip-perk-val">+${selCfg.exp_bonus_pct}%</span></div>
            <div class="cpvm-vip-perk-item"><span>🛒 Giảm giá Cửa Hàng</span><span class="cpvm-vip-perk-val">${selCfg.shop_discount_pct > 0 ? `-${selCfg.shop_discount_pct}%` : "0%"}</span></div>
            <div class="cpvm-vip-perk-item"><span>✨ Nâng cấp Thẻ Bài</span><span class="cpvm-vip-perk-val">+${selCfg.upgrade_rate_bonus_pct}% tỷ lệ${selCfg.upgrade_cost_discount_pct > 0 ? `, -${selCfg.upgrade_cost_discount_pct}% phí` : ""}</span></div>
            <div class="cpvm-vip-perk-item" style="grid-column:span 2;"><span>🎁 Rương quà cuối trận</span><span class="cpvm-vip-perk-val">${selCfg.chest_desc}</span></div>
          </div>
        </div>

        <div class="cpvm-vip-reward-bar">
          <div>
            <div style="font-size:11.5px;font-weight:800;color:#7a4b14;text-transform:uppercase;">Quà mốc 1 lần (${selCfg.label}):</div>
            <div class="cpvm-vip-reward-chips">
              <span class="cpvm-vip-rchip">🪙 +${selCfg.milestone_reward.ecoin.toLocaleString("vi-VN")} Ecoin</span>
              <span class="cpvm-vip-rchip">🧪 +${selCfg.milestone_reward.potions} Lọ Nâng Thẻ</span>
            </div>
            ${toastMsg ? `<div class="cpvm-vip-msg" style="color:${isErr ? "#b91c1c" : "#15803d"};">${toastMsg}</div>` : ""}
          </div>
          ${readOnly ? "" : (
            isClaimed
              ? `<button type="button" class="cpvm-vip-btn claimed" disabled>✓ Đã Nhận Quà</button>`
              : (isUnlocked
                  ? `<button type="button" id="cpvmVipClaimBtn" class="cpvm-vip-btn claim">Nhận Quà Mốc</button>`
                  : `<button type="button" id="cpvmVipNeedTopUpBtn" class="cpvm-vip-btn topup">Nạp Thêm Để Mở</button>`)
          )}
        </div>
      </div>
    `;

    const compareTabHtml = `
      <div class="cpvm-vip-table-wrap">
        <table class="cpvm-vip-table">
          <thead>
            <tr>
              <th>Cấp</th>
              <th>Mốc Nạp</th>
              <th>Ecoin Thắng</th>
              <th>EXP Cúp</th>
              <th>Giảm Shop</th>
              <th>Nâng Thẻ</th>
              <th>Quà Mốc</th>
            </tr>
          </thead>
          <tbody>
            ${VIP_TIERS.map((t) => `
              <tr class="${t.tier === curTier ? "is-cur" : ""}">
                <td>${buildDomVipBadgeHtml(t.tier, t.tier === "VIP" ? 26 : 22)}</td>
                <td>${(t.min_topup_vnd / 1000).toLocaleString("vi-VN")}K</td>
                <td style="color:#b45309;">+${t.ecoin_win_bonus_pct}%</td>
                <td style="color:#b45309;">+${t.exp_bonus_pct}%</td>
                <td>${t.shop_discount_pct > 0 ? `-${t.shop_discount_pct}%` : "0%"}</td>
                <td>+${t.upgrade_rate_bonus_pct}%${t.upgrade_cost_discount_pct > 0 ? ` / -${t.upgrade_cost_discount_pct}%` : ""}</td>
                <td>+${(t.milestone_reward.ecoin / 1000).toLocaleString("vi-VN")}K + ${t.milestone_reward.potions} Lọ</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    root.innerHTML = `
      <div class="cpvm-vip-shell" role="dialog" aria-modal="true" aria-label="Cấp Đánh Giá và Ưu Ái Tích Nạp">
        <div class="cpvm-vip-folder-tabs">
          <button type="button" class="cpvm-vip-folder-btn ${folderTab === "tiers" ? "active" : ""}" data-folder-tab="tiers">
            <span>Cấp Đánh Giá</span>
            ${!readOnly && claimableSet.size > 0 ? `<span class="cpvm-vip-folder-dot"></span>` : ""}
          </button>
          <button type="button" class="cpvm-vip-folder-btn ${folderTab === "compare" ? "active" : ""}" data-folder-tab="compare">
            <span>Bảng Quyền Lợi</span>
          </button>
        </div>

        <div class="cpvm-vip-panel">
          <button class="cpvm-vip-close" id="cpvmVipCloseBtn" type="button" title="Đóng">
            <img src="assets/ui/shared/close.png" alt="Đóng" />
          </button>
          <div class="cpvm-vip-body">
            ${folderTab === "tiers" ? tierTabHtml : compareTabHtml}
          </div>
        </div>
      </div>
    `;

    root.querySelector("#cpvmVipCloseBtn")?.addEventListener("click", close);
    root.querySelector("#cpvmVipTopUpNowBtn")?.addEventListener("click", triggerTopUp);
    root.querySelector("#cpvmVipNeedTopUpBtn")?.addEventListener("click", triggerTopUp);
    root.querySelectorAll("[data-folder-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        folderTab = btn.getAttribute("data-folder-tab");
        render();
      });
    });
    root.querySelectorAll("[data-vip-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedTier = btn.getAttribute("data-vip-tab");
        render();
      });
    });

    const claimBtn = root.querySelector("#cpvmVipClaimBtn");
    if (claimBtn && !claimBtn.disabled) {
      claimBtn.addEventListener("click", async () => {
        claimBtn.disabled = true;
        claimBtn.textContent = "Đang nhận...";
        try {
          const token = localStorage.getItem("token") || "";
          const res = await fetch(`${SERVER_URL}/api/vip/claim`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ tier: selCfg.tier, user_id: userId }),
          });
          const j = await res.json();
          if (!j?.success) {
            render(j?.message || "Không thể nhận quà mốc", true);
            return;
          }
          claimedTiers = Array.isArray(j.claimed_tiers) ? j.claimed_tiers : [...claimedTiers, selCfg.tier];
          totalVnd = Number(j.total_topup_vnd ?? totalVnd);
          curTier = normalizeVipTier(j.vip_tier ?? curTier);
          window.__myVipStatus = { ...(window.__myVipStatus || {}), ...j };
          if (typeof onClaimed === "function") onClaimed(j);
          render(`Đã nhận +${selCfg.milestone_reward.ecoin.toLocaleString("vi-VN")} Ecoin & +${selCfg.milestone_reward.potions} Lọ Nâng Thẻ!`);
        } catch {
          render("Lỗi kết nối khi nhận quà mốc", true);
        }
      });
    }
  };

  render();
  mountHost.appendChild(root);
}
