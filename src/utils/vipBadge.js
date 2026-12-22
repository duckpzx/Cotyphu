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
import { buildDomJellyBadgeHtml, getJellyBadgeDataURL, VIP_TIER_JELLY_PALETTE } from "./jellyBadge.js";
import { buildDomGameIconHtml } from "./gameIcons.js";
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
    img.src = `/${VIP_BADGE_SHEET_PATH}?v=2`;
  });
  return _htmlSheetPromise;
}

export function preloadVipBadgeSheet(scene) {
  if (!scene?.load || scene.textures?.exists(VIP_SHEET_KEY)) return;
  scene.load.image(VIP_SHEET_KEY, `${VIP_BADGE_SHEET_PATH}?v=2`);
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
  const pad = 5;
  const key = `vip_badge_crop_v2_${norm}_${w}x${h}`;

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
  // Atlas đã có padding trong suốt an toàn xung quanh mỗi icon (không cắt lẹm vào viền)
  const scale = displayH / f.h;
  const w = Math.round(f.w * scale);
  const h = Math.round(displayH);
  const bgW = (VIP_BADGE_SHEET_W * scale).toFixed(2);
  const bgH = (VIP_BADGE_SHEET_H * scale).toFixed(2);
  const posX = (-f.x * scale).toFixed(2);
  const posY = (-f.y * scale).toFixed(2);
  return `<span class="cpvm-vip-sprite-wrap" title="${cfg.title}" style="display:inline-flex;align-items:center;justify-content:center;padding:4px 6px;box-sizing:border-box;flex-shrink:0;vertical-align:middle;"><span class="cpvm-vip-sprite" style="display:block;width:${w}px;height:${h}px;background-image:url('/${VIP_BADGE_SHEET_PATH}?v=2');background-repeat:no-repeat;background-size:${bgW}px ${bgH}px;background-position:${posX}px ${posY}px;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,0.32));"></span></span>`;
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
      font-family: "Signika", sans-serif;
      padding: 6px 16px 22px;
      box-sizing: border-box;
      animation: cpvmVipFadeIn 0.18s ease-out;
    }
    @keyframes cpvmVipFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes cpvmVipPopIn { from { transform: scale(0.94) translateY(6px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }

    .cpvm-vip-shell {
      position: relative;
      width: 836px;
      max-width: 95%;
      height: 540px;
      max-height: 92%;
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
      height: 38px;
      min-width: 158px;
      padding: 0 18px;
      border: 1.8px solid rgba(255, 248, 232, 0.72);
      border-bottom: none;
      border-radius: 13px 13px 0 0;
      background: linear-gradient(180deg, #e5cb9b 0%, #cfb078 58%, #be9c62 100%);
      color: #56300a;
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 800;
      letter-spacing: 0.2px;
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
      height: 44px;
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
      padding: 15px 20px 15px;
      box-sizing: border-box;
      color: #4a2400;
    }
    .cpvm-vip-panel::before {
      content: "";
      position: absolute;
      inset: 7px;
      border: 1.35px dashed rgba(154, 120, 62, 0.52);
      border-radius: 13px;
      pointer-events: none;
    }

    .cpvm-vip-close {
      position: absolute;
      top: -25px;
      right: -25px;
      width: 45px;
      height: 45px;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.14s ease, opacity 0.14s ease;
      z-index: 6;
    }
    .cpvm-vip-close img { width: 45px; height: 45px; display: block; pointer-events: none; }
    .cpvm-vip-close:hover { transform: scale(1.06); opacity: 0.88; }

    .cpvm-vip-body {
      flex: 1;
      min-height: 0;
      position: relative;
      z-index: 2;
      padding: 2px 2px 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      overflow-y: auto;
    }

    /* Thanh tiến độ tích nạp — Hero card nổi bật */
    .cpvm-vip-summary {
      background: linear-gradient(135deg, #fff8e2 0%, #f5e2b3 55%, #ebd08f 100%);
      border: 1.5px solid rgba(196, 140, 42, 0.58);
      border-radius: 14px;
      padding: 9px 13px;
      flex-shrink: 0;
      box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.9), 0 4px 12px rgba(112, 70, 12, 0.14);
      display: flex;
      align-items: center;
      gap: 13px;
      flex-wrap: wrap;
    }
    .cpvm-vip-cur-box {
      display: flex;
      align-items: center;
      gap: 9px;
      padding-right: 12px;
      border-right: 1.5px dashed rgba(164, 120, 46, 0.38);
    }
    .cpvm-vip-aura {
      min-width: 58px;
      height: 48px;
      padding: 4px 6px;
      box-sizing: border-box;
      border-radius: 13px;
      background: radial-gradient(circle at 50% 45%, rgba(255, 236, 156, 0.92) 0%, rgba(217, 152, 42, 0.24) 78%);
      border: 1.5px solid rgba(217, 152, 42, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(180, 110, 16, 0.22);
    }
    .cpvm-vip-progress-wrap { flex: 1; min-width: 210px; }
    .cpvm-vip-progress-top {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      font-size: 13px; font-weight: 800; color: #542d07; margin-bottom: 6px;
    }
    .cpvm-vip-bar-bg {
      position: relative;
      height: 13px; border-radius: 999px; background: rgba(95, 62, 18, 0.20);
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

    .cpvm-vip-tabs {
      display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; flex-shrink: 0;
    }
    .cpvm-vip-tab {
      position: relative; border-radius: 13px; padding: 6px 4px 6px;
      border: 1.5px solid rgba(164, 120, 52, 0.45);
      background: linear-gradient(180deg, #f9f0d8 0%, #ebd8ae 100%);
      cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px;
      transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease, filter 0.12s ease;
      box-shadow: 0 2px 0 rgba(164, 120, 52, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.78);
      font-family: inherit;
    }
    .cpvm-vip-tab:hover { transform: translateY(-2px); filter: brightness(1.03); }
    .cpvm-vip-tab.locked { opacity: 0.92; }

    /* Màu nền pastel nhạt đồng bộ từng icon VIP F -> VIP */
    .cpvm-vip-tab.tier-F, .cpvm-vip-aura.tier-F {
      background: linear-gradient(180deg, #fff6ea 0%, #fde0bc 100%);
      border-color: rgba(217, 119, 6, 0.48);
    }
    .cpvm-vip-tab.tier-F.active {
      background: linear-gradient(180deg, #fffbf4 0%, #fccf95 100%);
      border-color: #ea580c;
      box-shadow: 0 0 0 2.5px rgba(234, 88, 12, 0.34), 0 5px 12px rgba(180, 83, 9, 0.22);
    }
    .cpvm-vip-tab.tier-E, .cpvm-vip-aura.tier-E {
      background: linear-gradient(180deg, #eefeff 0%, #c6f6fa 100%);
      border-color: rgba(14, 165, 183, 0.50);
    }
    .cpvm-vip-tab.tier-E.active {
      background: linear-gradient(180deg, #f6ffff 0%, #99eef7 100%);
      border-color: #0891b2;
      box-shadow: 0 0 0 2.5px rgba(8, 145, 178, 0.34), 0 5px 12px rgba(8, 115, 145, 0.22);
    }
    .cpvm-vip-tab.tier-D, .cpvm-vip-aura.tier-D {
      background: linear-gradient(180deg, #f0f6ff 0%, #cde2ff 100%);
      border-color: rgba(37, 99, 235, 0.46);
    }
    .cpvm-vip-tab.tier-D.active {
      background: linear-gradient(180deg, #f7faff 0%, #a9ceff 100%);
      border-color: #2563eb;
      box-shadow: 0 0 0 2.5px rgba(37, 99, 235, 0.34), 0 5px 12px rgba(30, 64, 175, 0.22);
    }
    .cpvm-vip-tab.tier-C, .cpvm-vip-aura.tier-C {
      background: linear-gradient(180deg, #f8fafc 0%, #dde6f0 100%);
      border-color: rgba(100, 116, 139, 0.50);
    }
    .cpvm-vip-tab.tier-C.active {
      background: linear-gradient(180deg, #ffffff 0%, #c7d5e5 100%);
      border-color: #475569;
      box-shadow: 0 0 0 2.5px rgba(100, 116, 139, 0.36), 0 5px 12px rgba(51, 65, 85, 0.22);
    }
    .cpvm-vip-tab.tier-SS, .cpvm-vip-aura.tier-SS {
      background: linear-gradient(180deg, #fefce8 0%, #fde68a 100%);
      border-color: rgba(217, 119, 6, 0.55);
    }
    .cpvm-vip-tab.tier-SS.active {
      background: linear-gradient(180deg, #fffef4 0%, #fcd34d 100%);
      border-color: #d97706;
      box-shadow: 0 0 0 2.5px rgba(245, 158, 11, 0.42), 0 5px 12px rgba(180, 83, 9, 0.24);
    }
    .cpvm-vip-tab.tier-VIP, .cpvm-vip-aura.tier-VIP {
      background: linear-gradient(135deg, #fce7ff 0%, #e6f3ff 54%, #fef3c7 100%);
      border-color: rgba(168, 85, 247, 0.52);
    }
    .cpvm-vip-tab.tier-VIP.active {
      background: linear-gradient(135deg, #f8d4ff 0%, #cfeaff 54%, #fde68a 100%);
      border-color: #a855f7;
      box-shadow: 0 0 0 2.5px rgba(168, 85, 247, 0.38), 0 5px 12px rgba(126, 34, 206, 0.24);
    }
    .cpvm-vip-tab.tier-E .cpvm-vip-tab-vnd { color: #0e5a6d; }
    .cpvm-vip-tab.tier-D .cpvm-vip-tab-vnd { color: #1e40af; }
    .cpvm-vip-tab.tier-C .cpvm-vip-tab-vnd { color: #334155; }
    .cpvm-vip-tab.tier-SS .cpvm-vip-tab-vnd { color: #854d0e; }
    .cpvm-vip-tab.tier-VIP .cpvm-vip-tab-vnd { color: #6b21a8; }
    .cpvm-vip-tab.tier-E .cpvm-vip-tab-sub-lock { background: rgba(8, 145, 178, 0.14); color: #0e5a6d; }
    .cpvm-vip-tab.tier-D .cpvm-vip-tab-sub-lock { background: rgba(37, 99, 235, 0.14); color: #1e40af; }
    .cpvm-vip-tab.tier-C .cpvm-vip-tab-sub-lock { background: rgba(71, 85, 105, 0.14); color: #334155; }
    .cpvm-vip-tab.tier-SS .cpvm-vip-tab-sub-lock { background: rgba(180, 83, 9, 0.14); color: #854d0e; }
    .cpvm-vip-tab.tier-VIP .cpvm-vip-tab-sub-lock { background: rgba(147, 51, 234, 0.14); color: #6b21a8; }
    .cpvm-vip-tab-vnd { font-size: 11px; font-weight: 900; color: #6e410d; }
    .cpvm-vip-tab-sub-lock {
      font-size: 10px; font-weight: 800; padding: 1.5px 8px; border-radius: 99px;
      background: rgba(120, 76, 18, 0.13); color: #7c4d15;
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
      border-radius: 14px; padding: 10px 14px;
      box-shadow: inset 0 2px 6px rgba(132, 96, 44, 0.14), 0 1.5px 0 rgba(255, 252, 240, 0.85);
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .cpvm-vip-detail-hdr {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding-bottom: 7px; margin-bottom: 7px;
      border-bottom: 1px dashed rgba(164, 120, 52, 0.42);
    }

    .cpvm-vip-perks-grid {
      display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 10px;
    }
    .cpvm-vip-perk-item {
      background: linear-gradient(180deg, #fffefb 0%, #fdf7e7 100%);
      border: 1px solid rgba(182, 140, 74, 0.42);
      border-radius: 10px; padding: 3px 11px; min-height: 36px; box-sizing: border-box;
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      font-size: 12.5px; font-weight: 800; color: #542d07;
      box-shadow: 0 1.5px 0 rgba(182, 140, 74, 0.14);
    }
    .cpvm-vip-perk-val { font-weight: 900; color: #b45309; text-align: right; }
    .cpvm-vip-reward-bar {
      margin-top: 7px; padding-top: 7px;
      border-top: 1px dashed rgba(164, 120, 52, 0.42);
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    }
    .cpvm-vip-reward-chips {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 4px;
    }
    .cpvm-vip-rchip {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 2px 11px; min-height: 30px; box-sizing: border-box; border-radius: 999px;
      background: linear-gradient(180deg, #fffdf4 0%, #fde8b2 100%);
      border: 1.3px solid rgba(217, 119, 6, 0.52);
      font-size: 12px; font-weight: 900; color: #78350f;
      box-shadow: 0 1.5px 0 rgba(180, 110, 16, 0.18), inset 0 1px 0 rgba(255,255,255,0.85);
    }
    .cpvm-vip-msg { font-size: 11.5px; font-weight: 800; color: #15803d; min-height: 14px; margin-top: 2px; }

    /* ===== BẢNG QUYỀN LỢI (TAB 2) — GRADIENT BẮT MẮT + ICON CÓ PADDING KHÔNG LEM ===== */
    .cpvm-vip-table-wrap {
      flex: 1; min-height: 0; overflow-y: auto;
      background: linear-gradient(180deg, #f3e2bc 0%, #f8edd1 100%);
      border: 1.5px solid rgba(176, 132, 58, 0.58);
      border-radius: 14px; padding: 0;
      box-shadow: inset 0 2px 6px rgba(132, 96, 44, 0.16), 0 2px 8px rgba(120, 72, 12, 0.12);
    }
    .cpvm-vip-table {
      width: 100%; border-collapse: separate; border-spacing: 0;
      font-size: 12.5px; color: #4a2400;
    }
    .cpvm-vip-table thead tr {
      background: linear-gradient(180deg, #e79e2d 0%, #c0680f 55%, #994c07 100%);
      box-shadow: inset 0 1.5px 0 rgba(255, 240, 195, 0.65);
    }
    .cpvm-vip-table th {
      text-align: center; padding: 10px 8px;
      font-size: 12px; font-weight: 900; letter-spacing: 0.25px;
      color: #ffffff;
      text-shadow: 0 1.5px 2px rgba(74, 30, 0, 0.72);
      border-bottom: 2px solid #78350f;
    }
    .cpvm-vip-table th:first-child { border-top-left-radius: 12px; text-align: center; padding-left: 14px; }
    .cpvm-vip-table th:last-child { border-top-right-radius: 12px; padding-right: 14px; }

    .cpvm-vip-table tbody tr {
      transition: filter 0.14s ease;
    }
    .cpvm-vip-table tbody tr:hover {
      filter: brightness(1.03);
    }
    .cpvm-vip-table td {
      padding: 8px 8px;
      font-weight: 800;
      text-align: center;
      vertical-align: middle;
      border-bottom: 1px solid rgba(164, 120, 52, 0.24);
    }
    .cpvm-vip-table tbody tr:last-child td { border-bottom: none; }
    .cpvm-vip-table td.col-tier {
      padding: 8px 12px 8px 14px;
      width: 108px;
    }
    .cpvm-tbl-badge-box {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 5px 10px;
      box-sizing: border-box;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.62);
      border: 1px solid rgba(180, 134, 62, 0.28);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 1.5px 4px rgba(90, 50, 10, 0.12);
    }

    /* Gradient nền riêng cho từng bậc VIP trong bảng */
    .cpvm-vip-table tbody tr.tier-F {
      background: linear-gradient(90deg, rgba(255, 241, 214, 0.96) 0%, rgba(253, 246, 230, 0.92) 55%, rgba(252, 237, 206, 0.96) 100%);
    }
    .cpvm-vip-table tbody tr.tier-E {
      background: linear-gradient(90deg, rgba(218, 248, 252, 0.88) 0%, rgba(244, 252, 254, 0.90) 55%, rgba(214, 245, 250, 0.88) 100%);
    }
    .cpvm-vip-table tbody tr.tier-D {
      background: linear-gradient(90deg, rgba(219, 236, 255, 0.90) 0%, rgba(244, 249, 255, 0.92) 55%, rgba(214, 233, 255, 0.90) 100%);
    }
    .cpvm-vip-table tbody tr.tier-C {
      background: linear-gradient(90deg, rgba(232, 238, 246, 0.94) 0%, rgba(248, 250, 252, 0.95) 55%, rgba(226, 233, 244, 0.94) 100%);
    }
    .cpvm-vip-table tbody tr.tier-SS {
      background: linear-gradient(90deg, rgba(255, 240, 184, 0.96) 0%, rgba(255, 249, 224, 0.96) 55%, rgba(254, 233, 162, 0.96) 100%);
    }
    .cpvm-vip-table tbody tr.tier-VIP {
      background: linear-gradient(90deg, rgba(245, 222, 255, 0.96) 0%, rgba(255, 245, 226, 0.96) 55%, rgba(247, 216, 255, 0.96) 100%);
    }
    .cpvm-vip-table tbody tr.is-cur td:first-child {
      box-shadow: inset 4px 0 0 #d97706;
    }
    .cpvm-vip-table tbody tr.is-cur {
      outline: 1.5px solid rgba(217, 119, 6, 0.55);
      outline-offset: -1.5px;
    }

    .cpvm-tbl-val-hot {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 99px;
      background: linear-gradient(180deg, #fff5dc 0%, #fde2a4 100%);
      border: 1px solid rgba(217, 119, 6, 0.36);
      color: #b45309;
      font-weight: 900;
      font-size: 12px;
    }
    .cpvm-tbl-val-green {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 99px;
      background: linear-gradient(180deg, #ebfef0 0%, #c8f7d6 100%);
      border: 1px solid rgba(22, 163, 74, 0.34);
      color: #15803d;
      font-weight: 900;
      font-size: 12px;
    }
    .cpvm-tbl-val-gift {
      display: inline-block;
      padding: 2.5px 10px;
      border-radius: 99px;
      background: linear-gradient(180deg, #fffaf0 0%, #fce3b0 100%);
      border: 1px solid rgba(180, 83, 9, 0.34);
      color: #7c2d12;
      font-weight: 900;
      font-size: 11.5px;
      white-space: nowrap;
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
  if (prev) {
    if (typeof prev.__closeVipModal === "function") prev.__closeVipModal();
    else prev.remove();
  }

  // Khóa input Phaser trong lúc modal mở để thao tác chọn cấp không xuyên xuống màn chơi.
  const prevInputEnabled = scene?.input ? scene.input.enabled : null;
  if (scene?.input) scene.input.enabled = false;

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

  const close = () => {
    root.remove();
    if (scene?.input && prevInputEnabled !== null) {
      setTimeout(() => {
        try { if (scene?.input) scene.input.enabled = prevInputEnabled; } catch {}
      }, 60);
    }
  };
  root.__closeVipModal = close;
  const triggerTopUp = () => {
    let playerData = null;
    try {
      playerData = scene?.registry?.get?.("playerData")
        || JSON.parse(localStorage.getItem("playerData") || "null");
    } catch {}
    const token = scene?.player?.token
      || playerData?.token
      || localStorage.getItem("token")
      || localStorage.getItem("auth_token")
      || "";

    if (!token) {
      scene?._showToast?.("❌ Bạn chưa đăng nhập!");
      return;
    }

    close();
    openPayosTopUpFlow({
      scene,
      token,
      onError: (message) => scene?._showToast?.(`❌ ${message}`),
    });
  };
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "wheel"].forEach((eventName) => {
    root.addEventListener(eventName, (e) => e.stopPropagation());
  });
  root.addEventListener("click", (e) => {
    if (e.target === root) close();
    else e.stopPropagation();
  });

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
          <div class="cpvm-vip-aura tier-${curTier}">
            ${buildDomVipBadgeHtml(curTier, curTier === "VIP" ? 34 : 27)}
          </div>
          <div>
            <div style="font-size:10.5px;font-weight:800;color:#854d0e;text-transform:uppercase;letter-spacing:0.3px;">Cấp hiện tại</div>
            <div style="font-size:16px;font-weight:900;color:#4a2404;line-height:1.15;">${formatVnd(totalVnd)}</div>
          </div>
        </div>
        <div class="cpvm-vip-progress-wrap">
          <div class="cpvm-vip-progress-top">
            ${buildDomJellyBadgeHtml({
              text: getVipTierConfig(curTier)?.title || curTier,
              palette: VIP_TIER_JELLY_PALETTE[curTier] || "amber",
              height: 24,
              fontSize: 11.5,
              radius: 8,
              padX: 11,
              minWidth: 74,
            })}
            <span style="color:#b45309;font-size:12.5px;font-weight:900;">${progText}</span>
          </div>
          <div class="cpvm-vip-bar-bg">
            <div class="cpvm-vip-bar-fill" style="width:${progPct}%"></div>
          </div>
        </div>
        ${readOnly ? "" : buildDomJellyBadgeHtml({
          text: "+ NẠP NGAY",
          palette: "amber",
          height: 32,
          fontSize: 14,
          radius: 10,
          padX: 16,
          minWidth: 116,
          asButton: true,
          id: "cpvmVipTopUpNowBtn",
        })}
      </div>

      <div class="cpvm-vip-tabs">
        ${VIP_TIERS.map((t) => {
          const activeCls = t.tier === selectedTier ? "active" : "";
          const unlocked = totalVnd >= t.min_topup_vnd;
          const lockCls = unlocked ? "" : "locked";
          const highCls = (t.tier === "SS" || t.tier === "VIP") ? "is-high" : "";
          const hasDot = !readOnly && claimableSet.has(t.tier);
          const vndLabel = t.min_topup_vnd <= 0 ? "Khởi đầu" : `${(t.min_topup_vnd / 1000).toLocaleString("vi-VN")}K`;
          const subHtml = unlocked
            ? buildDomJellyBadgeHtml({
                text: t.tier === curTier ? "Hiện tại" : "Đã mở",
                palette: t.tier === curTier ? "green" : (VIP_TIER_JELLY_PALETTE[t.tier] || "amber"),
                height: 22,
                fontSize: 10.5,
                radius: 7.5,
                padX: 9,
                minWidth: 56,
              })
            : `<span class="cpvm-vip-tab-sub-lock">Khóa</span>`;
          return `
            <button type="button" class="cpvm-vip-tab tier-${t.tier} ${activeCls} ${lockCls} ${highCls}" data-vip-tab="${t.tier}">
              ${hasDot ? `<span class="cpvm-vip-dot"></span>` : ""}
              ${buildDomVipBadgeHtml(t.tier, t.tier === "VIP" ? 28 : 23)}
              <span class="cpvm-vip-tab-vnd">${vndLabel}</span>
              ${subHtml}
            </button>
          `;
        }).join("")}
      </div>

      <div class="cpvm-vip-detail">
        <div>
          <div class="cpvm-vip-detail-hdr">
            <div style="display:flex;align-items:center;gap:10px;">
              ${buildDomVipBadgeHtml(selCfg.tier, selCfg.tier === "VIP" ? 34 : 28)}
              <div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;">
                ${buildDomJellyBadgeHtml({
                  text: selCfg.title,
                  palette: VIP_TIER_JELLY_PALETTE[selCfg.tier] || "amber",
                  height: 30,
                  fontSize: 14,
                  radius: 10,
                  padX: 16,
                  minWidth: 108,
                })}
                <div style="font-size:11.5px;font-weight:800;color:#7c4d15;padding-left:2px;">
                  ${selCfg.min_topup_vnd <= 0 ? "Cấp xuất phát miễn phí (không cần nạp)" : `Mốc tích nạp: ${formatVnd(selCfg.min_topup_vnd)}`}
                </div>
              </div>
            </div>
            ${buildDomJellyBadgeHtml({
              text: isUnlocked ? "✓ ĐÃ MỞ KHÓA" : `THIẾU ${formatVnd(selCfg.min_topup_vnd - totalVnd)}`,
              palette: isUnlocked ? "green" : "amber",
              height: 28,
              fontSize: 12.5,
              radius: 9,
              padX: 14,
              minWidth: 112,
            })}
          </div>

          <div class="cpvm-vip-perks-grid">
            <div class="cpvm-vip-perk-item"><span style="display:inline-flex;align-items:center;gap:7px;">${buildDomGameIconHtml("ecoin", 24, { pad: 0 })}<span>Thưởng Ecoin thắng trận</span></span><span class="cpvm-vip-perk-val">+${selCfg.ecoin_win_bonus_pct}%</span></div>
            <div class="cpvm-vip-perk-item"><span style="display:inline-flex;align-items:center;gap:7px;">${buildDomGameIconHtml("trophy", 24, { pad: 0 })}<span>Thưởng EXP (Cúp)</span></span><span class="cpvm-vip-perk-val">+${selCfg.exp_bonus_pct}%</span></div>
            <div class="cpvm-vip-perk-item"><span style="display:inline-flex;align-items:center;gap:7px;">${buildDomGameIconHtml("cart", 24, { pad: 0 })}<span>Giảm giá Cửa Hàng</span></span><span class="cpvm-vip-perk-val">${selCfg.shop_discount_pct > 0 ? `-${selCfg.shop_discount_pct}%` : "0%"}</span></div>
            <div class="cpvm-vip-perk-item"><span style="display:inline-flex;align-items:center;gap:7px;">${buildDomGameIconHtml("upgrade_up", 24, { pad: 0 })}<span>Nâng cấp Thẻ Bài</span></span><span class="cpvm-vip-perk-val">+${selCfg.upgrade_rate_bonus_pct}% tỷ lệ${selCfg.upgrade_cost_discount_pct > 0 ? `, -${selCfg.upgrade_cost_discount_pct}% phí` : ""}</span></div>
            <div class="cpvm-vip-perk-item" style="grid-column:span 2;"><span style="display:inline-flex;align-items:center;gap:7px;">${buildDomGameIconHtml("chest", 24, { pad: 0 })}<span>Rương quà cuối trận</span></span><span class="cpvm-vip-perk-val">${selCfg.chest_desc}</span></div>
          </div>
        </div>

        <div class="cpvm-vip-reward-bar">
          <div>
            <div style="font-size:11px;font-weight:900;color:#7a4b14;text-transform:uppercase;">Quà mốc 1 lần (${selCfg.label}):</div>
            <div class="cpvm-vip-reward-chips">
              <span class="cpvm-vip-rchip">${buildDomGameIconHtml("ecoin", 21, { pad: 0 })}<span>+${selCfg.milestone_reward.ecoin.toLocaleString("vi-VN")} Ecoin</span></span>
              <span class="cpvm-vip-rchip">${buildDomGameIconHtml("potion_gold", 21, { pad: 0 })}<span>+${selCfg.milestone_reward.potions} Lọ Nâng Thẻ</span></span>
            </div>
            ${toastMsg ? `<div class="cpvm-vip-msg" style="color:${isErr ? "#b91c1c" : "#15803d"};">${toastMsg}</div>` : ""}
          </div>
          ${readOnly ? "" : (
            isClaimed
              ? buildDomJellyBadgeHtml({
                  text: "✓ Đã Nhận Quà",
                  palette: "slate",
                  height: 32,
                  fontSize: 13.5,
                  radius: 10,
                  padX: 16,
                  minWidth: 130,
                  asButton: true,
                  disabled: true,
                })
              : (isUnlocked
                  ? buildDomJellyBadgeHtml({
                      text: "Nhận Quà Mốc",
                      palette: "green",
                      height: 32,
                      fontSize: 13.5,
                      radius: 10,
                      padX: 16,
                      minWidth: 130,
                      asButton: true,
                      id: "cpvmVipClaimBtn",
                    })
                  : buildDomJellyBadgeHtml({
                      text: "Nạp Thêm Để Mở",
                      palette: "amber",
                      height: 32,
                      fontSize: 13.5,
                      radius: 10,
                      padX: 16,
                      minWidth: 136,
                      asButton: true,
                      id: "cpvmVipNeedTopUpBtn",
                    }))
          )}
        </div>
      </div>
    `;

    const compareTabHtml = `
      <div class="cpvm-vip-table-wrap">
        <table class="cpvm-vip-table">
          <thead>
            <tr>
              <th>Cấp VIP</th>
              <th>Mốc Nạp</th>
              <th>Ecoin Thắng</th>
              <th>EXP Cúp</th>
              <th>Giảm Shop</th>
              <th>Nâng Thẻ</th>
              <th>Quà Mốc</th>
            </tr>
          </thead>
          <tbody>
            ${VIP_TIERS.map((t) => {
              const isCur = t.tier === curTier;
              const topupTxt = t.min_topup_vnd <= 0 ? "Khởi đầu" : `${(t.min_topup_vnd / 1000).toLocaleString("vi-VN")}K`;
              return `
                <tr class="tier-${t.tier} ${isCur ? "is-cur" : ""}">
                  <td class="col-tier">
                    <div class="cpvm-tbl-badge-box">
                      ${buildDomVipBadgeHtml(t.tier, t.tier === "VIP" ? 26 : 22)}
                    </div>
                  </td>
                  <td>${buildDomJellyBadgeHtml({
                    text: topupTxt,
                    palette: VIP_TIER_JELLY_PALETTE[t.tier] || "amber",
                    height: 23,
                    fontSize: 11,
                    radius: 8,
                    padX: 10,
                    minWidth: 58,
                  })}</td>
                  <td><span class="cpvm-tbl-val-hot">+${t.ecoin_win_bonus_pct}%</span></td>
                  <td><span class="cpvm-tbl-val-hot">+${t.exp_bonus_pct}%</span></td>
                  <td>${t.shop_discount_pct > 0 ? `<span class="cpvm-tbl-val-green">-${t.shop_discount_pct}%</span>` : `<span style="color:#8c6838;">0%</span>`}</td>
                  <td style="color:#5c2d06;">+${t.upgrade_rate_bonus_pct}%${t.upgrade_cost_discount_pct > 0 ? ` / -${t.upgrade_cost_discount_pct}%` : ""}</td>
                  <td><span class="cpvm-tbl-val-gift">+${(t.milestone_reward.ecoin / 1000).toLocaleString("vi-VN")}K + ${t.milestone_reward.potions} Lọ</span></td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;

    const modalHtml = `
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

    const currentShell = root.querySelector(".cpvm-vip-shell");
    if (!currentShell) {
      root.innerHTML = modalHtml;
    } else {
      // Giữ nguyên shell/panel đang hiển thị để không chạy lại animation mở modal.
      // Chỉ thay tab và nội dung bên trong khi đổi cấp hoặc chuyển bảng quyền lợi.
      const nextView = document.createElement("div");
      nextView.innerHTML = modalHtml;
      const nextTabs = nextView.querySelector(".cpvm-vip-folder-tabs");
      const nextBody = nextView.querySelector(".cpvm-vip-body");
      currentShell.querySelector(".cpvm-vip-folder-tabs")?.replaceWith(nextTabs);
      const currentBody = currentShell.querySelector(".cpvm-vip-body");
      if (currentBody && nextBody) currentBody.innerHTML = nextBody.innerHTML;
    }

    const closeBtn = root.querySelector("#cpvmVipCloseBtn");
    if (closeBtn) closeBtn.onclick = close;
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
        const loadingBadge = getJellyBadgeDataURL({
          text: "Đang nhận...",
          palette: "slate",
          height: 32,
          fontSize: 13.5,
          radius: 10,
          padX: 16,
          minWidth: 130,
        });
        const btnImg = claimBtn.querySelector("img");
        if (btnImg) {
          btnImg.src = loadingBadge.dataUrl;
          btnImg.style.width = `${loadingBadge.width}px`;
          btnImg.style.height = `${loadingBadge.height}px`;
        }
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
