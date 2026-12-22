// =============================================================================
// src/scenes/RegisterScene.js — Unified Live-World Registration Screen
// =============================================================================
import { SERVER_URL } from "../config.js";
import { setupClickSound } from "../utils/clickSound.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { applyLiveOpsState } from "../utils/liveOpsClient.js";
import {
  preloadAuthAssets,
  injectAuthInputStyles,
  buildAuthStage,
  playAuthSuccessBurst,
  showAuthToast,
} from "../utils/authBackdrop.js";

export default class RegisterScene extends Phaser.Scene {
  constructor() {
    super("RegisterScene");
    this.form = null;
    this._submitting = false;
  }

  preload() {
    preloadAuthAssets(this, "bg_register_scroll", "assets/scenes/bg_register.png");
  }

  create() {
    const { width, height } = this.scale;
    this._submitting = false;
    setupClickSound(this);
    injectAuthInputStyles();

    // ── Khung cảnh sống động đồng bộ 100% với LoginScene & thế giới game ──
    const { panelCX, py, panelW, panelH } = buildAuthStage(this, {
      bgKey: "bg_register_scroll",
      panelW: 436,
      panelH: 418,
      panelCenterYOffset: 8,
      subtitle: "Tạo tài khoản mới để tham gia trò chơi",
    });

    // ── DOM Inputs neo chuẩn tọa độ theo Canvas ───────────────────────────
    const FORM_W = 330;
    const INP_H = 44;
    const INP_GAP = 12;
    const FORM_H = INP_H * 3 + INP_GAP * 2;
    const formTop = py + 62;
    const formLeft = panelCX - FORM_W / 2;

    this.form = document.createElement("div");
    this.form.innerHTML = `
      <div class="cpAuthInputWrap"><input id="reg_username" class="cpAuthInput" autocomplete="username" placeholder="Tên tài khoản" /></div>
      <div class="cpAuthInputWrap"><input id="reg_password" class="cpAuthInput" type="password" autocomplete="new-password" placeholder="Mật khẩu" /></div>
      <div class="cpAuthInputWrap"><input id="reg_email" class="cpAuthInput" type="email" autocomplete="email" placeholder="Email" /></div>
    `;

    const positionForm = () => {
      const canvas = this.game.canvas;
      if (!canvas || !this.form) return;
      const rect = canvas.getBoundingClientRect();
      const sx = rect.width / width;
      const sy = rect.height / height;
      Object.assign(this.form.style, {
        position: "fixed",
        left: `${rect.left + formLeft * sx}px`,
        top: `${rect.top + formTop * sy}px`,
        width: `${FORM_W * sx}px`,
        height: `${FORM_H * sy}px`,
        display: "flex",
        flexDirection: "column",
        gap: `${INP_GAP * sy}px`,
        zIndex: "20",
        pointerEvents: "all",
      });
      this.form.querySelectorAll(".cpAuthInputWrap").forEach(w => {
        w.style.height = `${INP_H * sy}px`;
      });
      this.form.querySelectorAll(".cpAuthInput").forEach(inp => {
        inp.style.padding = `0 ${16 * sx}px`;
        inp.style.fontSize = `${Math.max(13, 15 * sy)}px`;
        inp.style.borderRadius = `${13 * sy}px`;
      });
    };
    positionForm();

    this._onResize = () => positionForm();
    window.addEventListener("resize", this._onResize);

    document.body.appendChild(this.form);
    this.form.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this._handleRegister();
      }
    });

    this.events.once("shutdown", () => {
      if (this._onResize) { window.removeEventListener("resize", this._onResize); this._onResize = null; }
      if (this.form) { this.form.remove(); this.form = null; }
    });

    // ── Nút 3D Candy Pill "ĐĂNG KÝ" chuẩn toàn game ────────────────────────
    const regBtnY = py + panelH - 122;
    createCandyPillButton(this, {
      x: panelCX,
      y: regBtnY,
      w: 226,
      h: 50,
      label: "ĐĂNG KÝ",
      variant: "orange",
      depth: 8,
      zoneDepth: 12,
      onClick: () => this._handleRegister(),
    });

    // ── Đường phân cách mảnh ────────────────────────────────────────────────
    const divY = py + panelH - 76;
    const dg = this.add.graphics().setDepth(5);
    dg.lineStyle(1, 0xb89242, 0.38);
    dg.lineBetween(panelCX - panelW / 2 + 28, divY, panelCX + panelW / 2 - 28, divY);

    // ── Dòng chuyển về Đăng nhập ────────────────────────────────────────────
    const linkY = py + panelH - 42;
    this.add.text(panelCX - 64, linkY, "Đã có tài khoản?", {
      fontFamily: "Signika",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#7a5420",
      resolution: 2,
    }).setOrigin(0.5).setDepth(6);

    createCandyPillButton(this, {
      x: panelCX + 70,
      y: linkY,
      w: 124,
      h: 32,
      label: "ĐĂNG NHẬP",
      variant: "blue",
      depth: 8,
      zoneDepth: 12,
      onClick: () => this._goTo("LoginScene"),
    });
  }

  async _handleRegister() {
    if (this._submitting) return;
    const username = document.getElementById("reg_username")?.value?.trim();
    const email    = document.getElementById("reg_email")?.value?.trim();
    const password = document.getElementById("reg_password")?.value;

    if (!username || !email || !password) {
      showAuthToast(this, "Vui lòng nhập đầy đủ tài khoản, mật khẩu và email");
      this._shakeForm();
      return;
    }
    if (username.includes(" ") || email.includes(" ") || password.includes(" ")) {
      showAuthToast(this, "Thông tin không được chứa khoảng trắng");
      this._shakeForm();
      return;
    }

    this._submitting = true;
    try {
      const res = await fetch(`${SERVER_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();

      if (data.maintenance && data.maintenance_state) {
        applyLiveOpsState(data.maintenance_state);
        showAuthToast(this, data.message || "Máy chủ đang bảo trì nâng cấp", "#fde68a", 3200);
        this._submitting = false;
        return;
      }

      if (data.success) {
        playAuthSuccessBurst(this);
        showAuthToast(this, "Đăng ký thành công! Đang chuyển sang đăng nhập...", "#86efac", 1100);
        this.time.delayedCall(950, () => this._goTo("LoginScene"));
      } else {
        showAuthToast(this, data.message || "Đăng ký thất bại", "#ffd2cc");
        this._shakeForm();
        this._submitting = false;
      }
    } catch {
      showAuthToast(this, "Không thể kết nối server", "#ffd2cc");
      this._submitting = false;
    }
  }

  _shakeForm() {
    if (!this.form) return;
    this.form.classList.remove("cpAuthShake");
    void this.form.offsetWidth;
    this.form.classList.add("cpAuthShake");
  }

  _goTo(sceneName, data = {}) {
    if (this.form) { this.form.remove(); this.form = null; }
    const { width, height } = this.scale;
    const flash = this.add.rectangle(width / 2, height / 2, width, height, 0xffffff, 0).setDepth(500);
    this.tweens.add({
      targets: flash,
      alpha: 0.45,
      duration: 110,
      ease: "Quad.easeOut",
      onComplete: () => {
        this.cameras.main.fadeOut(240, 0, 0, 0);
        this.cameras.main.once("camerafadeoutcomplete", () => {
          this.scene.start(sceneName, data);
        });
      },
    });
  }
}
