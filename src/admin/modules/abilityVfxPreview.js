import BoardAbilityVfx, { abilityVisualProfile, activeAbilityHasPillar, preloadAbilityImpacts } from "../../scenes/board/BoardAbilityVfx.js";

let phaserLoading;

function loadPhaser() {
  if (window.Phaser) return Promise.resolve(window.Phaser);
  phaserLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/dist/phaser.min.js";
    script.onload = () => {
      if (window.Phaser) resolve(window.Phaser);
      else reject(new Error("Không tải được bộ hiển thị VFX."));
    };
    script.onerror = () => reject(new Error("Không tải được bộ hiển thị VFX."));
    document.head.append(script);
  }).catch(error => {
    phaserLoading = null;
    throw error;
  });
  return phaserLoading;
}

export function createAbilityVfxPreview(panel, read) {
  const stage = panel.querySelector(".ability-vfx-stage");
  const status = panel.querySelector("[data-vfx-status]");
  const button = panel.querySelector("[data-vfx-preview]");
  let disposed = false;
  let game;
  let play;

  button.onclick = async () => {
    if (play) { play(); return; }
    button.disabled = true;
    stage.hidden = false;
    status.textContent = "Đang tải hiệu ứng…";
    try {
      const Phaser = await loadPhaser();
      if (disposed) return;
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: stage,
        width: 390,
        height: 210,
        backgroundColor: "#0b1620",
        audio: { noAudio: true },
        input: { keyboard: false, mouse: false, touch: false },
        scene: {
          preload() { preloadAbilityImpacts(this); },
          create() {
            this.minRatio = 0.59;
            this.add.ellipse(195, 158, 172, 62, 0x173543, 0.8).setStrokeStyle(1, 0x407082);
            this.add.ellipse(195, 158, 121, 43).setStrokeStyle(1, 0x305965);
            let fx;
            this.events.once("shutdown", () => fx?.destroy());
            play = () => {
              fx?.destroy();
              fx = new BoardAbilityVfx(this);
              const { kind, type, variant, config } = read();
              const profile = abilityVisualProfile(kind, type, variant, config);
              fx.hit({ x: 195, y: 148 }, profile, "", {
                pillar: kind === "active" && activeAbilityHasPillar(type),
              });
            };
            status.textContent = "Xem trước điểm tác động";
            button.disabled = false;
            play();
          },
        },
      });
    } catch (error) {
      if (disposed) return;
      status.textContent = error.message;
      button.disabled = false;
    }
  };

  return () => {
    disposed = true;
    play = null;
    game?.destroy(true);
  };
}
