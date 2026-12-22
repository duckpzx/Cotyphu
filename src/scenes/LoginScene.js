// =============================================================================
// src/scenes/LoginScene.js — Unified Live-World Login Screen
// =============================================================================
import { isBoardDemo, prepareBoardDemo } from "../utils/boardDemoEntry.js";
import { SERVER_URL } from "../config.js";
import { needsStarterCharacter } from "../server/utils/playerData.js";
import { setupClickSound, isMusicEnabled, getAudioTrackUrl, getAudioTrackVolume, isAudioTrackEnabled } from "../utils/clickSound.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { applyLiveOpsState } from "../utils/liveOpsClient.js";
import {
  preloadAuthAssets,
  injectAuthInputStyles,
  buildAuthStage,
  playAuthSuccessBurst,
  showAuthToast,
} from "../utils/authBackdrop.js";

export default class LoginScene extends Phaser.Scene {
  constructor() {
    super("LoginScene");
    this.form = null;
    this._submitting = false;
  }

  preload() {
    preloadAuthAssets(this, "bg_login_scroll", "assets/scenes/bg_login.png");
    this.load.audio("lobby_bgm", getAudioTrackUrl("lobby_bgm", "assets/audio/bgm/bgm_lobby.mp3"));
  }

  create() {
    const { width, height } = this.scale;
    this._submitting = false;
    setupClickSound(this);
    injectAuthInputStyles();

    // ── Khung cảnh sống động + 2 nhân vật hoạt ảnh + Bảng kem chuẩn game ──
    const { panelCX, py, panelW, panelH } = buildAuthStage(this, {
      bgKey: "bg_login_scroll",
      panelW: 436,
      panelH: 364,
      panelCenterYOffset: 10,
      subtitle: "Đăng nhập để bắt đầu trò chơi",
    });

    // ── DOM Inputs neo chuẩn tọa độ theo Canvas (không lệch trên mọi màn hình) ──
    const FORM_W = 330;
    const INP_H = 46;
    const INP_GAP = 14;
    const FORM_H = INP_H * 2 + INP_GAP;
    const formTop = py + 66;
    const formLeft = panelCX - FORM_W / 2;

    this.form = document.createElement("div");
    this.form.innerHTML = `
      <div class="cpAuthInputWrap"><input id="username" class="cpAuthInput" autocomplete="username" placeholder="Tài khoản" /></div>
      <div class="cpAuthInputWrap"><input id="password" class="cpAuthInput" type="password" autocomplete="current-password" placeholder="Mật khẩu" /></div>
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
        inp.style.fontSize = `${Math.max(13, 15.5 * sy)}px`;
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
        this._handleLogin();
      }
    });

    this.events.once("shutdown", () => {
      if (this._onResize) { window.removeEventListener("resize", this._onResize); this._onResize = null; }
      if (this.form) { this.form.remove(); this.form = null; }
    });

    // ── Nút 3D Candy Pill "ĐĂNG NHẬP" chuẩn toàn game ──────────────────────
    const loginBtnY = py + panelH - 122;
    this._loginBtn = createCandyPillButton(this, {
      x: panelCX,
      y: loginBtnY,
      w: 226,
      h: 50,
      label: "ĐĂNG NHẬP",
      variant: "green",
      depth: 8,
      zoneDepth: 12,
      onClick: () => this._handleLogin(),
    });

    // ── Đường phân cách mảnh ────────────────────────────────────────────────
    const divY = py + panelH - 76;
    const dg = this.add.graphics().setDepth(5);
    dg.lineStyle(1, 0xb89242, 0.38);
    dg.lineBetween(panelCX - panelW / 2 + 28, divY, panelCX + panelW / 2 - 28, divY);

    // ── Dòng chuyển sang Đăng ký ────────────────────────────────────────────
    const regY = py + panelH - 42;
    this.add.text(panelCX - 62, regY, "Chưa có tài khoản?", {
      fontFamily: "Signika",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#7a5420",
      resolution: 2,
    }).setOrigin(0.5).setDepth(6);

    createCandyPillButton(this, {
      x: panelCX + 70,
      y: regY,
      w: 112,
      h: 32,
      label: "ĐĂNG KÝ",
      variant: "orange",
      depth: 8,
      zoneDepth: 12,
      onClick: () => this._goTo("RegisterScene"),
    });
  }

  async _handleLogin() {
    if (this._submitting) return;
    const username = document.getElementById("username")?.value?.trim();
    const password = document.getElementById("password")?.value;

    if (!username || !password) {
      showAuthToast(this, "Vui lòng nhập đầy đủ tài khoản và mật khẩu");
      this._shakeForm();
      return;
    }
    if (username.includes(" ") || password.includes(" ")) {
      showAuthToast(this, "Thông tin không được chứa khoảng trắng");
      this._shakeForm();
      return;
    }

    this._submitting = true;
    try {
      const res = await fetch(`${SERVER_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (data.maintenance && data.maintenance_state) {
        applyLiveOpsState(data.maintenance_state);
        showAuthToast(this, data.message || "Máy chủ đang bảo trì nâng cấp", "#fde68a", 3200);
        this._submitting = false;
        return;
      }

      if (data.success) {
        const playerData = {
          user: data.user,
          characters: data.characters,
          skins: data.skins,
          token: data.token,
          active: {
            characterId: data.active?.character_id,
            characterName: data.active?.characterName,
            skin: data.active?.active_skin_id,
            active_skin_id: data.active?.active_skin_id,
          },
        };
        this.registry.set("playerData", playerData);
        localStorage.setItem("playerData", JSON.stringify(playerData));

        playAuthSuccessBurst(this);
        this.time.delayedCall(450, async () => {
          if (needsStarterCharacter(data.user)) return this._goTo("CreateCharacterScene");
          if (isBoardDemo()) {
            const demo = await prepareBoardDemo(playerData, this.registry);
            if (!this.sys.isActive()) return;
            if (demo.success) return this._goTo("BoardScene", demo.data);
            if (demo.needs_character) return this._goTo("CreateCharacterScene");
            showAuthToast(this, demo.message || "Không thể mở trận thử.", "#ffd2cc");
            this._submitting = false;
            return;
          }
          this._goTo("LobbyScene");
        });
      } else {
        showAuthToast(this, data.message || "Sai tài khoản hoặc mật khẩu", "#ffd2cc");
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

    if (sceneName === "LobbyScene" && isMusicEnabled() && isAudioTrackEnabled("lobby_bgm") && !this.sound.get("lobby_bgm")) {
      try {
        const bgm = this.sound.add("lobby_bgm", { loop: true, volume: getAudioTrackVolume("lobby_bgm", 0.56) });
        bgm.play();
      } catch {}
    }

    const { width, height } = this.scale;
    let started = false;
    const startNext = () => {
      if (started) return;
      started = true;
      if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
      if (this.scene?.isActive?.()) {
        this.scene.start(sceneName, data);
      }
    };
    // Chống treo fadeOut khi người dùng chuyển tab lúc đăng nhập (?demo=board)
    let fallbackTimer = setTimeout(startNext, 450);

    const flash = this.add.rectangle(width / 2, height / 2, width, height, 0xffffff, 0).setDepth(500);
    this.tweens.add({
      targets: flash,
      alpha: 0.45,
      duration: 110,
      ease: "Quad.easeOut",
      onComplete: () => {
        if (started || !this.scene?.isActive?.()) return;
        this.cameras.main.fadeOut(240, 0, 0, 0);
        this.cameras.main.once("camerafadeoutcomplete", startNext);
      },
    });
  }
}
