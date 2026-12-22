// =============================================================================
// src/utils/authBackdrop.js — Clean Unified Auth UI for LoginScene & RegisterScene
// Keeps the original scroll artwork (bg_login / bg_register) and upgrades only
// the cream panel, 3D Jelly header, inputs, stars, and 3D Candy Pill buttons.
// =============================================================================
import { drawCreamModalPanel } from "./creamPanel.js";
import { createJellyBadge } from "./jellyBadge.js";

export function preloadAuthAssets(scene, bgKey = "bg_login_scroll", bgPath = "assets/scenes/bg_login.png") {
  if (!scene.textures.exists(bgKey)) {
    scene.load.image(bgKey, bgPath);
  }
}

export function injectAuthInputStyles() {
  if (document.getElementById("cpAuthUnifiedStyles")) return;
  const style = document.createElement("style");
  style.id = "cpAuthUnifiedStyles";
  style.textContent = `
    .cpAuthInputWrap {
      position: relative;
      width: 100%;
    }
    .cpAuthInput {
      width: 100%;
      height: 100%;
      box-sizing: border-box;
      border-radius: 13px;
      border: 2px solid rgba(188, 144, 72, 0.82);
      background: linear-gradient(180deg, #fffdf6 0%, #f5e7c4 100%);
      color: #3f2006;
      font-family: 'Signika', sans-serif;
      font-weight: 700;
      outline: none;
      box-shadow: inset 0 2px 5px rgba(90, 52, 10, 0.14), 0 1px 0 rgba(255, 255, 255, 0.85);
      transition: border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
    }
    .cpAuthInput:focus {
      border-color: #ea8810;
      background: #ffffff;
      box-shadow: inset 0 2px 4px rgba(90, 52, 10, 0.10), 0 0 0 3px rgba(251, 191, 36, 0.35);
    }
    .cpAuthInput::placeholder {
      color: rgba(138, 102, 52, 0.72);
      font-weight: 600;
    }
    .cpAuthInput:-webkit-autofill,
    .cpAuthInput:-webkit-autofill:hover,
    .cpAuthInput:-webkit-autofill:focus {
      -webkit-text-fill-color: #3f2006 !important;
      -webkit-box-shadow: 0 0 0 1000px #fbf1d8 inset !important;
      box-shadow: 0 0 0 1000px #fbf1d8 inset !important;
      transition: background-color 9999s ease-in-out 0s;
    }
    .cpAuthShake {
      animation: cpAuthShakeAnim 0.32s ease-in-out;
    }
    @keyframes cpAuthShakeAnim {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-7px); }
      40% { transform: translateX(7px); }
      60% { transform: translateX(-5px); }
      80% { transform: translateX(5px); }
    }
  `;
  document.head.appendChild(style);
}

/**
 * Giữ nguyên nền cuộn thư gốc (bg_login.png / bg_register.png) + sao lấp lánh nhẹ,
 * chỉ nâng cấp khung Panel kem chuẩn game + tiêu đề 3D Jelly Badge đồng bộ bên trong.
 */
export function buildAuthStage(scene, {
  bgKey = "bg_login_scroll",
  panelW = 436,
  panelH = 360,
  panelCenterYOffset = 10,
  subtitle = "",
} = {}) {
  const { width, height } = scene.scale;

  // 1) Nền cuộn thư gốc của game
  if (scene.textures.exists(bgKey)) {
    const bg = scene.add.image(width / 2, height / 2, bgKey).setDepth(-10);
    bg.setScale(Math.max(width / bg.width, height / bg.height));
  }
  scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.24).setDepth(-5);

  // 2) Sao lấp lánh nhẹ (giữ không khí ấm của màn hình gốc)
  for (let i = 0; i < 42; i++) {
    const x = Phaser.Math.Between(0, width);
    const y = Phaser.Math.Between(0, height);
    const size = Phaser.Math.FloatBetween(2.5, 6);
    const g = scene.add.graphics().setDepth(-3);
    g.fillStyle(0xfff0c0, Phaser.Math.FloatBetween(0.35, 0.85));
    g.fillTriangle(x, y - size, x - size * 0.35, y, x + size * 0.35, y);
    g.fillTriangle(x, y + size, x - size * 0.35, y, x + size * 0.35, y);
    g.fillTriangle(x - size, y, x, y - size * 0.35, x, y + size * 0.35);
    g.fillTriangle(x + size, y, x, y - size * 0.35, x, y + size * 0.35);
    scene.tweens.add({
      targets: g,
      alpha: 0.08,
      duration: Phaser.Math.Between(1200, 2800),
      yoyo: true,
      repeat: -1,
      delay: Phaser.Math.Between(0, 1800),
      ease: "Sine.easeInOut",
    });
  }

  // 3) Khung Panel kem chuẩn đồng bộ toàn game (drawCreamModalPanel)
  const panelCX = width / 2;
  const panelCY = height / 2 + panelCenterYOffset;
  const px = Math.round(panelCX - panelW / 2);
  const py = Math.round(panelCY - panelH / 2);

  drawCreamModalPanel(scene, {
    left: px,
    top: py,
    width: panelW,
    height: panelH,
    radius: 20,
    depth: 2,
  });

  // 4) Tiêu đề 3D Jelly Badge "CỜ TỶ PHÚ" đồng bộ Túi Đồ / Cửa Hàng
  createJellyBadge(scene, {
    text: "CỜ TỶ PHÚ",
    palette: "gold",
    height: 44,
    fontSize: 20,
    radius: 15,
    padX: 34,
    minWidth: 230,
    x: panelCX,
    y: py - 2,
    originX: 0.5,
    originY: 0.5,
    depth: 10,
  });

  if (subtitle) {
    scene.add.text(panelCX, py + 38, subtitle, {
      fontFamily: "Signika",
      fontSize: "13.5px",
      fontStyle: "bold",
      color: "#8a6228",
      resolution: 2,
    }).setOrigin(0.5).setDepth(6);
  }

  return { panelCX, panelCY, px, py, panelW, panelH };
}

export function playAuthSuccessBurst(scene) {
  const { width, height } = scene.scale;
  const colors = [0xffd700, 0xffffff, 0xff8800, 0x4ade80];
  for (let i = 0; i < 20; i++) {
    const dot = scene.add.circle(
      Phaser.Math.Between(Math.round(width * 0.22), Math.round(width * 0.78)),
      Phaser.Math.Between(Math.round(height * 0.22), Math.round(height * 0.76)),
      Phaser.Math.Between(3, 7),
      colors[i % colors.length],
      0.92
    ).setDepth(220);
    scene.tweens.add({
      targets: dot,
      y: dot.y - Phaser.Math.Between(60, 150),
      alpha: 0,
      duration: Phaser.Math.Between(550, 900),
      delay: Phaser.Math.Between(0, 260),
      ease: "Quad.easeOut",
      onComplete: () => dot.destroy(),
    });
  }
}

export function showAuthToast(scene, message, color = "#fff6d7", duration = 2300) {
  const { width, height } = scene.scale;
  const t = scene.add.text(width / 2, height - 62, message, {
    fontFamily: "Signika",
    fontSize: "16px",
    color,
    fontStyle: "bold",
    stroke: "#000000",
    strokeThickness: 3,
    backgroundColor: "#0c1b33cc",
    padding: { x: 18, y: 9 },
    resolution: 2,
  }).setOrigin(0.5).setDepth(320).setAlpha(0);

  scene.tweens.add({
    targets: t,
    alpha: 1,
    y: height - 80,
    duration: 180,
    ease: "Back.easeOut",
    onComplete: () => {
      scene.time.delayedCall(duration, () => {
        if (!t.active) return;
        scene.tweens.add({ targets: t, alpha: 0, duration: 260, onComplete: () => t.destroy() });
      });
    },
  });
}
