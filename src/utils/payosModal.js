/**
 * Modal nạp tiền tức thì (VietQR + payOS Webhook)
 * Giao diện đồng bộ 100% với bảng "Tạo Phòng" (giấy kem vàng, viền đứt nét vàng, pill chọn mệnh giá xanh/kem)
 * Kết hợp bố cục 2 cột chuyển khoản (Trái: Thông tin ngân hàng + Copy | Phải: Mã QR + Đếm ngược hết hạn)
 */

const DEFAULT_PACKAGES = [
  { id: "pkg_10k",  amount_vnd: 10000,   ecoin: 65000,   label: "10K" },
  { id: "pkg_20k",  amount_vnd: 20000,   ecoin: 135000,  label: "20K" },
  { id: "pkg_50k",  amount_vnd: 50000,   ecoin: 350000,  label: "50K" },
  { id: "pkg_100k", amount_vnd: 100000,  ecoin: 750000,  label: "100K" },
  { id: "pkg_200k", amount_vnd: 200000,  ecoin: 1600000, label: "200K" },
  { id: "pkg_500k", amount_vnd: 500000,  ecoin: 4250000, label: "500K" },
  { id: "pkg_1m",   amount_vnd: 1000000, ecoin: 9000000, label: "1M" },
];

const COPY_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
const CHECK_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

function injectStylesOnce() {
  if (document.getElementById("topup-modal-styles")) return;
  const style = document.createElement("style");
  style.id = "topup-modal-styles";
  style.textContent = `
    #payos-modal-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: rgba(0, 0, 0, 0.52);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Signika', 'Segoe UI', system-ui, sans-serif;
      padding: 14px;
      box-sizing: border-box;
      animation: topupFadeIn 0.18s ease-out;
    }
    @keyframes topupFadeIn {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    @keyframes topupPopIn {
      from { transform: scale(0.92); opacity: 0; }
      to   { transform: scale(1); opacity: 1; }
    }

    /* Khung ngoài nền kem có đường chỉ khâu nét đứt */
    .topup-panel {
      position: relative;
      width: 680px;
      max-width: 96vw;
      background: linear-gradient(180deg, #f3ecd4 0%, #e7dec0 55%, #dcd0ae 100%);
      border: 3px solid #ffffff;
      border-radius: 20px;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.55), 0 0 0 2px rgba(130, 112, 74, 0.45);
      padding: 32px 22px 20px;
      box-sizing: border-box;
      color: #162a30;
      animation: topupPopIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }
    /* Đường chỉ khâu nét đứt bên trong khung kem */
    .topup-panel::before {
      content: "";
      position: absolute;
      inset: 8px;
      border: 1.8px dashed rgba(154, 130, 82, 0.72);
      border-radius: 14px;
      pointer-events: none;
    }

    /* Header: 3 lớp chi tiết — gradient xanh ngọc + sao mờ + dải bóng cong + viền trong phát sáng + viền vàng đồng */
    .topup-header-pill {
      position: absolute;
      top: -26px;
      left: 50%;
      transform: translateX(-50%);
      min-width: 300px;
      height: 46px;
      padding: 0 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background-color: #00899c;
      background-image:
        url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='46' viewBox='0 0 300 46'%3E%3Cg fill='%23aefbff' fill-opacity='0.22'%3E%3Cpolygon points='28,12 31,19 39,19 33,24 35,31 28,27 21,31 23,24 17,19 25,19'/%3E%3Cpolygon points='56,8 58,13 63,13 59,16 60,21 56,18 52,21 53,16 49,13 54,13'/%3E%3Cpolygon points='78,24 79.5,27.5 83,27.5 80,29.5 81,33 78,31 75,33 76,29.5 73,27.5 76.5,27.5'/%3E%3Cpolygon points='248,10 251,17 259,17 253,22 255,29 248,25 241,29 243,22 237,17 245,17'/%3E%3Cpolygon points='274,22 276,26.5 281,26.5 277,29.5 278.5,34 274,31.2 269.5,34 271,29.5 267,26.5 272,26.5'/%3E%3Cpolygon points='222,26 223.5,29.5 227,29.5 224,31.5 225,35 222,33 219,35 220,31.5 217,29.5 220.5,29.5'/%3E%3C/g%3E%3C/svg%3E"),
        linear-gradient(180deg, #19d4e6 0%, #09b3c4 52%, #00899c 100%);
      background-repeat: no-repeat, no-repeat;
      background-size: 100% 100%, 100% 100%;
      border: 2px solid #cfa346;
      border-radius: 16px 16px 6px 6px;
      box-shadow:
        0 4px 12px rgba(0, 0, 0, 0.32),
        inset 0 2px 2px rgba(255, 255, 255, 0.78),
        inset 0 0 6px rgba(175, 252, 255, 0.45);
      font-size: 21px;
      font-weight: 700;
      letter-spacing: 0.7px;
      color: #03424a;
      text-shadow:
        0 0 2px rgba(185, 252, 255, 0.9),
        0 1px 0 rgba(210, 255, 255, 0.75),
        0 -1px 0 rgba(160, 245, 255, 0.55);
      user-select: none;
    }
    /* Dải bóng sáng cong ở nửa trên (glossy highlight) */
    .topup-header-pill::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 6px;
      right: 6px;
      height: 52%;
      border-radius: 12px 12px 50% 50% / 10px 10px 100% 100%;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.48) 0%, rgba(255, 255, 255, 0.14) 75%, rgba(255, 255, 255, 0) 100%);
      pointer-events: none;
    }

    /* Nút đóng X đỏ bóng đồng bộ với Chat (assets/ui/shared/close.png) */
    .topup-close-btn {
      position: absolute;
      top: -16px;
      right: -16px;
      width: 42px;
      height: 42px;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.4));
      transition: transform 0.14s ease, filter 0.14s ease;
      z-index: 5;
    }
    .topup-close-btn img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      pointer-events: none;
    }
    .topup-close-btn:hover {
      transform: scale(1.08);
      filter: drop-shadow(0 5px 10px rgba(0, 0, 0, 0.45)) brightness(1.06);
    }

    /* Khung nội dung bên trong: nền xám xanh ngọc (#b7c7c9) tạo khối nổi */
    .topup-amount-box {
      position: relative;
      z-index: 2;
      background: linear-gradient(180deg, #e9f0ec 0%, #c8d6d8 22%, #b7c7c9 100%);
      border: 1.5px solid rgba(255, 255, 255, 0.85);
      border-radius: 13px;
      padding: 10px 14px 12px;
      margin-bottom: 12px;
      box-shadow: 0 4px 10px rgba(24, 52, 58, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    }
    .topup-amount-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 9px;
      flex-wrap: wrap;
    }
    /* Tiêu đề mục: chữ vàng tươi viền nâu đồng tròn mượt (không dùng text-stroke/transparent fill) */
    .topup-amount-label {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 17.5px;
      font-weight: 700;
      color: #ffe838;
      letter-spacing: 0.2px;
      text-shadow:
         0   -1.5px 0 #6e4700,
         0    1.5px 0 #6e4700,
        -1.5px 0    0 #6e4700,
         1.5px 0    0 #6e4700,
        -1.1px -1.1px 0 #6e4700,
         1.1px -1.1px 0 #6e4700,
        -1.1px  1.1px 0 #6e4700,
         1.1px  1.1px 0 #6e4700,
         0    2.2px 0 #593800;
    }
    .topup-amount-label::before,
    .topup-amount-label::after {
      content: "★";
      font-size: 12px;
      color: #7d8e91;
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.75);
    }
    .topup-ecoin-preview {
      font-size: 13px;
      font-weight: 700;
      color: #ffffff;
      background: linear-gradient(180deg, #1fc5d8 0%, #008b9e 100%);
      border: 1.5px solid #e6bd45;
      padding: 3px 11px;
      border-radius: 999px;
      text-shadow: 0 1px 2px rgba(0, 42, 52, 0.75);
      box-shadow: 0 2px 5px rgba(0, 65, 80, 0.25), inset 0 1px 1px rgba(255, 255, 255, 0.45);
    }
    .topup-pills-row {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
    }
    /* Nút mệnh giá 3D bóng: bạc sáng, active xanh cyan bóng */
    .topup-pill {
      position: relative;
      flex: 1 1 auto;
      min-width: 66px;
      height: 34px;
      padding: 0 11px;
      border-radius: 8px;
      border: 1.5px solid #96a7ab;
      background: linear-gradient(180deg, #ffffff 0%, #eef3f5 46%, #d2dce0 54%, #becbd0 100%);
      color: #163138;
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.85);
      box-shadow:
        inset 0 2px 1px rgba(255, 255, 255, 0.9),
        inset 0 -2px 2px rgba(102, 122, 128, 0.35),
        0 3px 0 #8a9ba0,
        0 4px 6px rgba(18, 42, 48, 0.22);
      transition: transform 0.12s ease, filter 0.12s ease, box-shadow 0.12s ease;
    }
    .topup-pill:hover {
      filter: brightness(1.04);
      transform: translateY(-1px);
    }
    .topup-pill.active {
      border-color: #006f85;
      background: linear-gradient(180deg, #5ce6ff 0%, #15bdd9 48%, #0091ad 52%, #007791 100%);
      color: #ffffff;
      text-shadow: 0 1px 2px rgba(0, 48, 66, 0.78);
      box-shadow:
        inset 0 2px 2px rgba(255, 255, 255, 0.65),
        inset 0 -2px 2px rgba(0, 74, 94, 0.45),
        0 3px 0 #005b6e,
        0 4px 10px rgba(0, 140, 158, 0.4);
    }

    /* Khung nội dung chính 2 cột: nền xám xanh ngọc (#b7c7c9) tạo khối nổi */
    .topup-main-box {
      position: relative;
      z-index: 2;
      background: linear-gradient(180deg, #e7efec 0%, #c6d4d6 14%, #b7c7c9 100%);
      border: 1.5px solid rgba(255, 255, 255, 0.85);
      border-radius: 13px;
      padding: 12px 16px 14px;
      box-shadow: 0 4px 12px rgba(24, 52, 58, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    }
    .topup-notice {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-align: center;
      font-size: 15.5px;
      font-weight: 700;
      color: #ffe838;
      letter-spacing: 0.25px;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px dashed rgba(88, 112, 118, 0.48);
      text-shadow:
         0   -1.4px 0 #6e4700,
         0    1.4px 0 #6e4700,
        -1.4px 0    0 #6e4700,
         1.4px 0    0 #6e4700,
        -1px  -1px  0 #6e4700,
         1px  -1px  0 #6e4700,
        -1px   1px  0 #6e4700,
         1px   1px  0 #6e4700,
         0    2px   0 #593800;
    }
    .topup-notice::before,
    .topup-notice::after {
      content: "★";
      font-size: 11px;
      color: #7d8e91;
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.75);
      flex-shrink: 0;
    }

    .topup-grid {
      display: grid;
      grid-template-columns: 1.25fr 1px 0.95fr;
      gap: 16px;
      align-items: center;
    }
    .topup-divider {
      width: 1px;
      height: 100%;
      min-height: 210px;
      background: linear-gradient(180deg, transparent, rgba(84, 108, 114, 0.55) 25%, rgba(84, 108, 114, 0.55) 75%, transparent);
    }

    /* Cột trái: Thông tin chuyển khoản */
    .topup-info-col {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .topup-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 7px 10px;
      background: rgba(132, 152, 156, 0.42);
      border: 1px solid rgba(92, 114, 118, 0.45);
      border-radius: 9px;
      box-shadow: inset 0 1px 3px rgba(32, 54, 60, 0.16);
    }
    .topup-row-left {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
      flex: 1;
    }
    .topup-field-label {
      width: 82px;
      flex-shrink: 0;
      font-size: 13.5px;
      font-weight: 700;
      color: #ffffff;
      text-shadow:
         0   -1.2px 0 #26393e,
         0    1.2px 0 #26393e,
        -1.2px 0    0 #26393e,
         1.2px 0    0 #26393e,
        -0.9px -0.9px 0 #26393e,
         0.9px -0.9px 0 #26393e,
        -0.9px  0.9px 0 #26393e,
         0.9px  0.9px 0 #26393e;
      padding-top: 2px;
    }
    .topup-field-val-wrap {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .topup-field-val {
      font-size: 15.5px;
      font-weight: 700;
      color: #10262b;
      word-break: break-all;
      line-height: 1.2;
    }
    .topup-field-val.amount {
      color: #ffe326;
      font-size: 17.5px;
      text-shadow:
         0   -1.3px 0 #4a2600,
         0    1.3px 0 #4a2600,
        -1.3px 0    0 #4a2600,
         1.3px 0    0 #4a2600,
        -1px  -1px  0 #4a2600,
         1px  -1px  0 #4a2600,
        -1px   1px  0 #4a2600,
         1px   1px  0 #4a2600;
    }
    .topup-field-val.code {
      color: #064e3b;
      font-size: 17px;
      letter-spacing: 0.6px;
    }
    .topup-field-hint {
      font-size: 11.5px;
      font-weight: 700;
      color: #b91c1c;
      margin-top: 2px;
    }
    /* Nút copy dạng nút game 3D vàng cam bóng */
    .topup-copy-btn {
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 1.5px solid #c97a00;
      background: linear-gradient(180deg, #ffe34d 0%, #ffb712 52%, #e68a00 100%);
      color: #4a2200;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: inset 0 2px 1px rgba(255, 255, 255, 0.65), 0 2px 0 #a36100, 0 3px 5px rgba(0, 0, 0, 0.2);
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .topup-copy-btn:hover {
      transform: scale(1.06);
      filter: brightness(1.06);
    }
    .topup-copy-btn.copied {
      border-color: #15803d;
      background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%);
      color: #ffffff;
      box-shadow: inset 0 2px 1px rgba(255, 255, 255, 0.5), 0 2px 0 #14532d;
    }

    /* Cột phải: Mã QR + Đếm ngược (giữ lõi trắng tinh để dễ quét) */
    .topup-qr-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }
    .topup-qr-frame {
      position: relative;
      width: 204px;
      height: 204px;
      padding: 8px;
      background: #ffffff;
      border-radius: 14px;
      border: 2.5px solid #18c5d6;
      box-shadow: 0 6px 16px rgba(15, 48, 56, 0.28), 0 0 0 2px rgba(255, 255, 255, 0.75);
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
    }
    .topup-qr-frame img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      border-radius: 6px;
    }
    .topup-qr-loading {
      font-size: 13px;
      font-weight: 800;
      color: #0e5a66;
    }
    .topup-countdown {
      margin-top: 9px;
      font-size: 12.5px;
      font-weight: 900;
      color: #b91c1c;
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.65);
    }
    .topup-status {
      margin-top: 6px;
      font-size: 12px;
      font-weight: 800;
      color: #10323a;
      background: rgba(255, 255, 255, 0.72);
      border: 1.5px solid rgba(0, 140, 158, 0.45);
      border-radius: 999px;
      padding: 4px 12px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .topup-status.paid {
      color: #166534;
      background: rgba(220, 252, 231, 0.92);
      border-color: rgba(22, 163, 74, 0.65);
    }
    .topup-status.expired {
      color: #991b1b;
      background: rgba(254, 226, 226, 0.92);
      border-color: rgba(220, 38, 38, 0.55);
    }
    /* Nút làm mới dạng vàng cam 3D bóng */
    .topup-refresh-btn {
      margin-top: 8px;
      padding: 7px 18px;
      border-radius: 8px;
      border: 1.5px solid #c97a00;
      background: linear-gradient(180deg, #ffe34d 0%, #ffb712 52%, #e68a00 100%);
      color: #ffffff;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 900;
      text-shadow:
        -1px -1px 0 #7a4200,
         1px -1px 0 #7a4200,
        -1px  1px 0 #7a4200,
         1px  1px 0 #7a4200;
      cursor: pointer;
      box-shadow: inset 0 2px 1px rgba(255, 255, 255, 0.65), 0 3px 0 #a36100, 0 4px 8px rgba(0, 0, 0, 0.25);
      display: none;
    }
    .topup-refresh-btn:hover {
      filter: brightness(1.06);
    }

    @media (max-width: 640px) {
      .topup-grid {
        grid-template-columns: 1fr;
      }
      .topup-divider {
        width: 100%;
        height: 1px;
        min-height: 1px;
      }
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
    btnEl.innerHTML = CHECK_SVG;
    clearTimeout(btnEl._copyT);
    btnEl._copyT = setTimeout(() => {
      btnEl.classList.remove("copied");
      btnEl.innerHTML = COPY_SVG;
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

  // Mặc định KHÔNG tự chọn gói nạp (tránh tạo đơn 50K rác trên payOS khi người chơi chỉ vừa mở bảng)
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
    <div class="topup-panel" role="dialog" aria-modal="true" aria-label="Nạp Tiền">
      <div class="topup-header-pill">NẠP TIỀN</div>
      <button class="topup-close-btn" id="topup-close-btn" title="Đóng"><img src="assets/ui/shared/close.png" alt="Đóng" /></button>

      <div class="topup-amount-box">
        <div class="topup-amount-top">
          <span class="topup-amount-label">Chọn mệnh giá nạp</span>
          <span class="topup-ecoin-preview" id="topup-ecoin-preview">👆 Chọn mệnh giá bên dưới</span>
        </div>
        <div class="topup-pills-row" id="topup-pills-row"></div>
      </div>

      <div class="topup-main-box">
        <div class="topup-notice">✦ CHUYỂN KHOẢN CHÍNH XÁC ĐỂ HỆ THỐNG CỘNG ECOIN TỨC THÌ ✦</div>
        <div class="topup-grid">
          <div class="topup-info-col">
            <div class="topup-row">
              <div class="topup-row-left">
                <div class="topup-field-label">Ngân Hàng:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val" id="topup-bank-name">MB BANK</div>
                </div>
              </div>
            </div>

            <div class="topup-row">
              <div class="topup-row-left">
                <div class="topup-field-label">Số Tiền:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val amount" id="topup-amount-val">—</div>
                  <div class="topup-field-hint">Chuyển ĐÚNG số tiền</div>
                </div>
              </div>
              <button class="topup-copy-btn" id="topup-copy-amount" title="Sao chép số tiền">${COPY_SVG}</button>
            </div>

            <div class="topup-row">
              <div class="topup-row-left">
                <div class="topup-field-label">Nội Dung:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val code" id="topup-content-val">—</div>
                  <div class="topup-field-hint">Nhập ĐÚNG nội dung</div>
                </div>
              </div>
              <button class="topup-copy-btn" id="topup-copy-content" title="Sao chép nội dung">${COPY_SVG}</button>
            </div>

            <div class="topup-row">
              <div class="topup-row-left">
                <div class="topup-field-label">Số TK:</div>
                <div class="topup-field-val-wrap">
                  <div class="topup-field-val" id="topup-acc-num">—</div>
                </div>
              </div>
              <button class="topup-copy-btn" id="topup-copy-acc" title="Sao chép số tài khoản">${COPY_SVG}</button>
            </div>

            <div class="topup-row">
              <div class="topup-row-left">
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
              <div class="topup-qr-loading" style="line-height:1.5;color:#7a4e10;">👆 Chọn mệnh giá bên trên<br/>để tạo mã QR thanh toán</div>
            </div>
            <div class="topup-countdown" id="topup-countdown" style="color:#8a5a14;">Chưa tạo mã QR</div>
            <div class="topup-status" id="topup-status">💡 Bấm vào mệnh giá muốn nạp để lấy mã QR</div>
            <button class="topup-refresh-btn" id="topup-refresh-btn">Tạo mã QR mới</button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  // Chặn hoàn toàn click xuyên xuống Phaser Canvas phía sau (tránh bấm nhầm Cửa Hàng / Đấu Trường)
  const prevInputEnabled = scene?.input ? scene.input.enabled : true;
  if (scene?.input) scene.input.enabled = false;
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "wheel"].forEach((evName) => {
    overlay.addEventListener(evName, (e) => e.stopPropagation());
  });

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
    statusEl.className = "topup-status paid";
    statusEl.textContent = `✅ Nạp thành công! +${Number(added || activeOrder?.ecoin_amount || 0).toLocaleString("vi-VN")} Ecoin`;
    countdownEl.style.color = "#15803d";
    countdownEl.textContent = "Giao dịch đã hoàn tất!";
    refreshBtn.style.display = "none";
    onPaid?.(newEcoin, added || activeOrder?.ecoin_amount || 0);
    setTimeout(cleanup, 2000);
  };

  const updatePreview = (pkg) => {
    ecoinPreviewEl.textContent = `${Number(pkg.amount_vnd).toLocaleString("vi-VN")}đ  →  +${Number(pkg.ecoin).toLocaleString("vi-VN")} Ecoin`;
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
    statusEl.className = "topup-status";
    statusEl.textContent = "🔄 Đang chờ thanh toán tự động...";
    refreshBtn.style.display = "none";

    countdownTimer = setInterval(() => {
      if (closed) return;
      remainingSec -= 1;
      if (remainingSec <= 0) {
        stopTimers();
        countdownEl.textContent = "QR code đã hết hạn!";
        statusEl.className = "topup-status expired";
        statusEl.textContent = "⏳ Mã đã hết hạn — bấm Tạo mã mới";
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

    qrFrameEl.innerHTML = "";
    const img = document.createElement("img");
    img.alt = "VietQR thanh toán";
    img.src = primaryUrl;
    img.onerror = () => {
      if (img.src !== fallbackUrl) {
        img.src = fallbackUrl;
      } else {
        qrFrameEl.innerHTML = `<div class="topup-qr-loading">Không tải được ảnh QR.<br/>Vui lòng chuyển khoản thủ công.</div>`;
      }
    };
    qrFrameEl.appendChild(img);
  };

  const loadOrderForPackage = async (pkg) => {
    const seq = ++requestSeq;
    selectedPkg = pkg;
    updatePreview(pkg);

    // Cập nhật active pill
    pillsRow.querySelectorAll(".topup-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.pkgId === pkg.id);
    });

    stopTimers();
    amountValEl.textContent = Number(pkg.amount_vnd).toLocaleString("en-US");
    contentValEl.textContent = "Đang tạo...";
    qrFrameEl.innerHTML = `<div class="topup-qr-loading">Đang tạo mã QR...</div>`;
    statusEl.className = "topup-status";
    statusEl.textContent = "🔄 Đang tạo đơn nạp...";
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
        statusEl.className = "topup-status expired";
        statusEl.textContent = `❌ ${msg}`;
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
      statusEl.className = "topup-status expired";
      statusEl.textContent = "❌ Lỗi kết nối máy chủ";
      qrFrameEl.innerHTML = `<div class="topup-qr-loading">Lỗi kết nối</div>`;
      refreshBtn.style.display = "inline-block";
      onError?.("Lỗi kết nối server thanh toán!");
    }
  };

  // Render các pill mệnh giá giống Tạo Phòng
  packages.forEach((pkg) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "topup-pill" + (selectedPkg && pkg.id === selectedPkg.id ? " active" : "");
    btn.dataset.pkgId = pkg.id;
    btn.textContent = pkg.label;
    btn.addEventListener("click", () => {
      if (selectedPkg && selectedPkg.id === pkg.id && activeOrder && remainingSec > 0) return;
      loadOrderForPackage(pkg);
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
