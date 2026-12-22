import { ensureSharedModalTokens } from "../../utils/sharedModalTokens.js";

export function injectTarotUpgradeStylesOnce() {
  ensureSharedModalTokens();
  if (document.getElementById("tarot-upgrade-cpvm-styles")) return;
  const style = document.createElement("style");
  style.id = "tarot-upgrade-cpvm-styles";
  style.textContent = `
    #tarot-upg-overlay {
      --tu-close-size: 48px;
      --tu-close-overhang: 20px;
      position: absolute;
      inset: 0;
      z-index: 99998;
      display: grid;
      place-items: center;
      padding: calc(var(--tu-close-overhang) + 5px);
      box-sizing: border-box;
      background: rgba(10, 19, 42, .73);
      backdrop-filter: blur(3px);
      font: 700 14px var(--ctp-font-ui);
      color: #392951;
      animation: tuFade .44s ease-out;
    }
    @keyframes tuFade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes tuPop {
      from { transform: translateY(14px) scale(.97); opacity: 0; }
      to { transform: translateY(0) scale(1); opacity: 1; }
    }

    .tu-panel {
      --tu-checker-x: repeating-linear-gradient(90deg, #fff0 0 23px, #f0d6ff12 23px 46px);
      --tu-checker-y: repeating-linear-gradient(0deg, #fff0 0 23px, #f0d6ff0c 23px 46px);
      position: relative;
      display: flex;
      flex-direction: column;
      width: min(900px, 100%);
      max-height: 100%;
      min-height: 0;
      box-sizing: border-box;
      border-radius: 23px;
      border: 2px solid #fff3c5;
      background: radial-gradient(ellipse at 48% 6%, #fff9e8, #f3e6c8 74%);
      box-shadow: 0 18px 50px #080a23bb, inset 0 0 0 4px #c8954952;
      animation: tuPop .48s cubic-bezier(.22, 1, .36, 1);
    }
    .tu-header {
      display: grid;
      place-items: center;
      flex: none;
      min-height: 58px;
      padding-inline: 52px;
      border-radius: 21px 21px 0 0;
      border-bottom: 2px solid #d6a95f;
      color: #fff3cd;
      text-shadow: 0 2px 3px #110e2e;
      background:
        linear-gradient(180deg, #f4daff40, transparent 38%),
        var(--tu-checker-x), var(--tu-checker-y),
        linear-gradient(180deg, #6a4c9f, #4b387e 57%, #362958);
      box-shadow: inset 0 2px 2px #d1aff394, inset 0 -3px 8px #26164e7a;
    }
    .tu-header h2 { margin: 0; text-align: center; font-size: clamp(19px, 3vw, 27px); }
    .tu-close-btn {
      position: absolute;
      z-index: 4;
      top: calc(-1 * var(--tu-close-overhang));
      right: calc(-1 * var(--tu-close-overhang));
      width: var(--tu-close-size);
      height: var(--tu-close-size);
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      cursor: pointer;
      transition: transform .14s ease;
    }
    .tu-close-btn img { display: block; width: 100%; height: 100%; }
    .tu-close-btn:hover { transform: scale(1.06); }
    #tuContent { min-height: 0; padding: 14px 16px; overflow: auto; overscroll-behavior: contain; border-radius: 0 0 21px 21px; }
    .tu-top-row { display: grid; grid-template-columns: 1fr 1.12fr 1.24fr; gap: 12px; }
    .tu-panel h3 { margin: 0; font-size: 15px; line-height: 1.2; }
    .tu-recessed {
      min-width: 0;
      padding: 13px;
      border: 1px solid #cba970;
      border-radius: 15px;
      background: linear-gradient(#fffaf0, #f0e1be);
      box-shadow: inset 0 1px #fff, 0 2px 5px #713e131c;
    }

    .tu-left-box { display: flex; flex-direction: column; justify-content: space-between; gap: 9px; }
    .tu-book-slot {
      position: relative;
      display: grid;
      place-items: center;
      min-height: 88px;
      background: radial-gradient(ellipse at 50% 52%, #b784ed51, transparent 70%);
    }
    .tu-book-slot::before {
      content: "";
      position: absolute;
      width: 100px;
      height: 22px;
      bottom: 5px;
      border: 1px solid #8964be92;
      border-radius: 50%;
      background: #a478d525;
      box-shadow: 0 0 9px #a978df61;
    }
    .tu-book-slot img { z-index: 1; width: 92px; height: 92px; object-fit: contain; filter: drop-shadow(0 5px 5px #34244955); }
    .tu-book-slot[data-charging="true"] img { animation: tuBookLift .72s ease-in-out infinite alternate; }
    @keyframes tuBookLift { to { transform: translateY(-8px) rotate(-4deg); filter: drop-shadow(0 0 12px #a779ff); } }
    .tu-book-summary { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px; color: #544373; font-size: 12px; }
    .tu-book-summary b { font-size: 15px; color: #6027a2; }
    .tu-book-ctrl {
      display: grid;
      grid-template-columns: 41px minmax(0, 1fr) 41px;
      align-items: center;
      gap: 4px;
      padding: 4px;
      border-radius: 12px;
      border: 1px solid #d7c091;
      background: #fff9eac9;
    }
    .tu-step-btn {
      width: 41px;
      height: 41px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: url("assets/ui/shared/plus_minus.png") no-repeat 0% 50% / 200% 100%;
      filter: drop-shadow(0 2px 2px #14487955);
      cursor: pointer;
    }
    .tu-step-btn.plus { background-position: 100% 50%; }
    .tu-step-btn:disabled, .tu-page-arrow:disabled { opacity: .5; cursor: default; }
    .tu-step-btn:disabled { filter: grayscale(.65); }
    .tu-quantity { text-align: center; font-size: 11px; color: #544373; }
    .tu-quantity strong { display: block; font-size: 18px; line-height: 1; color: #392057; }
    .tu-book-hint { margin: 0; font-size: 11px; color: #665438; }

    .tu-center-col {
      position: relative;
      isolation: isolate;
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 9px 7px;
      overflow: hidden;
      border: 1px solid #b58e53;
      border-radius: 16px;
      background: radial-gradient(ellipse at 50% 54%, #6254a1, #22234c 71%, #17193c);
      box-shadow: inset 0 0 0 3px #e5c17b24, inset 0 0 25px #0f102da3;
      color: #fff1ca;
    }
    .tu-panel .tu-card-banner {
      position: relative;
      z-index: 2;
      width: calc(100% - 14px);
      box-sizing: border-box;
      padding: 7px 5px;
      border: 1px solid #d0ad6d;
      border-radius: 6px;
      background: linear-gradient(#ffffff19, transparent 50%), var(--tu-checker-x), var(--tu-checker-y),
        linear-gradient(#6b519d, #3a2a64);
      box-shadow: inset 0 1px #c9afe75e, 0 3px 8px #17122f94;
      text-align: center;
      text-shadow: 0 2px #201439;
      overflow-wrap: anywhere;
    }
    .tu-orb-stage { position: relative; display: grid; place-items: center; width: 100%; flex: 1; min-height: 176px; }
    .tu-orb-shine {
      position: absolute;
      top: 50%;
      left: 50%;
      width: min(94%, 180px);
      aspect-ratio: 1;
      box-sizing: border-box;
      border: 2px solid #fad88c;
      border-radius: 50%;
      transform: translate(-50%, -50%);
      background: radial-gradient(circle at 50% 47%, #37265d 22%, #58388a 61%, #a977e8 86%, #d4b7fc);
      box-shadow: inset 0 0 0 2px #604491, inset 0 0 13px 4px #d9b9ffbf, 0 0 0 1px #6d4533, 0 4px 16px #160f36b3;
    }
    .tu-orb-shine::before {
      content: "";
      position: absolute;
      inset: 6px;
      border-radius: 50%;
      background: radial-gradient(ellipse at 44% 9%, #f9e8ffad, transparent 55%);
      animation: tuOrbGleam 3.6s ease-in-out infinite alternate;
    }
    @keyframes tuOrbGleam { from { opacity: .48; } to { opacity: 1; } }
    .tu-orb-shine span {
      position: absolute;
      width: var(--size, 9px);
      height: var(--size, 9px);
      left: var(--left);
      top: var(--top);
      background: #fff2ff;
      clip-path: polygon(50% 0, 63% 37%, 100% 50%, 63% 63%, 50% 100%, 37% 63%, 0 50%, 37% 37%);
      opacity: .65;
      animation: tuIdleTwinkle 2.8s ease-in-out var(--delay, 0s) infinite alternate;
    }
    .tu-orb-shine span:nth-child(1) { --top: 19%; --left: 24%; --delay: -1.2s; }
    .tu-orb-shine span:nth-child(2) { --top: 23%; --left: 75%; --size: 11px; --delay: -.4s; }
    .tu-orb-shine span:nth-child(3) { --top: 47%; --left: 9%; --size: 8px; --delay: -2.4s; }
    .tu-orb-shine span:nth-child(4) { --top: 60%; --left: 83%; --delay: -1.7s; }
    .tu-orb-shine span:nth-child(5) { --top: 75%; --left: 23%; --size: 7px; --delay: -.8s; }
    @keyframes tuIdleTwinkle {
      from { opacity: .28; transform: scale(.65) rotate(10deg); }
      to { opacity: .96; transform: scale(1.15) rotate(32deg); }
    }
    .tu-orb-bezel { position: relative; z-index: 1; }
    .tu-orb-card { display: block; width: auto; height: clamp(112px, 22vh, 158px); filter: drop-shadow(0 5px 9px #11102d); }
    .tu-level-plaque {
      z-index: 2;
      margin-top: 3px;
      padding: 4px 13px;
      border: 1px solid #f1d59d;
      border-radius: 6px;
      color: #502c12;
      background: linear-gradient(#fff1bd, #db9f48);
      box-shadow: 0 2px 4px #1411339c;
      font-size: 12px;
    }

    .tu-right-box { display: flex; flex-direction: column; gap: 9px; }
    .tu-right-head, .tu-stat-line, .tu-rate-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
    .tu-right-head { flex-wrap: wrap; }
    .tu-ecoin-pill, .tu-price-pill { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
    .tu-ecoin-pill { padding: 4px 7px; border-radius: 20px; border: 1px solid #dab970; color: #56340f; background: #fff4d6; font-size: 11px; }
    .tu-ecoin-pill img, .tu-price-pill img { width: 14px; height: 14px; object-fit: contain; }
    .tu-stats-block { display: grid; gap: 5px; padding: 8px; border-radius: 8px; background: #fff9ec; border: 1px solid #e3cca2; font-size: 12px; }
    .tu-stat-line > :last-child { text-align: right; }
    .tu-stat-val-ok { color: #176040; }
    .tu-btn-stack { display: grid; gap: 6px; margin-top: auto; }
    .tu-rate-head { font-size: 12px; }
    .tu-rate-head strong { color: #5c2b9f; }
    .tu-prog-track { height: 6px; border-radius: 6px; background: #dccae6; overflow: hidden; }
    .tu-prog-track div { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #6840ac, #b364df); }
    .tu-action-btn {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 5px;
      min-height: 34px;
      padding: 5px 8px;
      border-radius: 9px;
      font: 800 13px/1.2 var(--ctp-font-ui);
      text-align: left;
      cursor: pointer;
    }
    .tu-btn-normal {
      color: #42230d;
      border: 1px solid #aa6122;
      background: linear-gradient(#fff3bd, #f6bc54);
      box-shadow: inset 0 1px #fff9e6, 0 2px #a55f29;
    }
    .tu-btn-sure {
      color: #482675;
      border: 1px solid #b799d9;
      background: linear-gradient(#fffbff, #e2d1f4);
      box-shadow: inset 0 1px #fff, 0 2px #b495cf;
    }
    .tu-action-btn small { display: block; font-size: 10px; opacity: .8; }
    .tu-action-btn:disabled { opacity: .6; cursor: default; }
    .tu-price-pill { padding: 3px 5px; border-radius: 6px; background: #fffdf0af; font-size: 11px; }
    .tu-max-note { margin: 0; padding: 9px; border-radius: 8px; background: #ebdfba; color: #55412b; text-align: center; }
    .tu-result-msg { font-size: 12px; line-height: 1.3; }
    .tu-result-msg:empty { display: none; }

    .tu-dock-head { display: flex; align-items: baseline; justify-content: space-between; margin: 12px 1px 6px; }
    .tu-dock-head span { font-size: 11px; color: #665237; }
    .tu-dock {
      display: grid;
      grid-template-columns: 40px minmax(0, 1fr) 40px;
      align-items: center;
      gap: 7px;
      padding: 9px 8px;
      border: 1px solid #aa8a58;
      border-radius: 13px;
      background: linear-gradient(#23254c, #383661);
      box-shadow: inset 0 2px 10px #1114318a;
    }
    .tu-page-arrow {
      position: relative;
      width: 38px;
      height: 38px;
      padding: 0;
      border: 2px solid #fff5d7d6;
      border-radius: 50%;
      background: radial-gradient(circle at 50% 34%, #f3e8ff42, #ae95d127);
      cursor: pointer;
    }
    .tu-page-arrow img {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 44px;
      height: 44px;
      object-fit: contain;
      pointer-events: none;
      transform: translate(calc(-50% - 2px), -50%);
    }
    .tu-page-arrow.prev img { transform: translate(calc(-50% + 2px), -50%) scaleX(-1); }
    .tu-five-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; justify-items: center; }
    .tu-slot {
      position: relative;
      width: min(100%, 96px);
      aspect-ratio: 0.69;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 8px;
      background: #1c1b41;
      cursor: pointer;
      box-shadow: 0 3px 6px #10112d9c;
    }
    .tu-slot > img:first-child { display: block; width: 100%; height: 100%; object-fit: fill; border-radius: inherit; }
    .tu-slot.selected { outline: 2px solid #ffda90; outline-offset: 1px; box-shadow: 0 0 12px #ffd78e8a; }
    .tu-slot-lv-img { position: absolute; left: 6%; bottom: 20%; object-fit: contain; max-width: 53%; }
    .tu-slot-bar {
      position: absolute;
      left: 5%;
      right: 5%;
      bottom: 4%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 2px;
      padding: 2px 4px;
      border: 1px solid #d5aa7087;
      border-radius: 4px;
      color: #fff5d7;
      background: #22172eea;
      font: 800 9px/1.4 var(--ctp-font-ui);
      white-space: nowrap;
    }
    .tu-slot-stars { display: flex; gap: 1px; }
    .tu-slot-star-img { width: 8px; height: 8px; object-fit: contain; }
    #tarot-upg-overlay button:not(:disabled):hover { filter: brightness(1.12); }
    #tarot-upg-overlay button:focus-visible { outline: 2px solid #347ede; outline-offset: 2px; }

    .tu-vfx-layer { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
    .tu-vfx-layer > * { position: absolute; left: 50%; top: 50%; }
    .tu-upgrade-sigil {
      width: 84%;
      aspect-ratio: 1;
      border-radius: 50%;
      border: 2px solid #b4a1ff;
      background: repeating-conic-gradient(from 8deg, transparent 0deg 40deg, #d8c5ffb3 41deg 43deg, transparent 44deg 45deg);
      mask-image: radial-gradient(transparent 0 58%, black 59%);
      transform: translate(-50%, -50%);
    }
    .tu-vfx-charge .tu-upgrade-sigil { animation: tuGatherMana .8s linear infinite; }
    @keyframes tuGatherMana {
      from { opacity: .88; transform: translate(-50%, -50%) scale(1.1) rotate(0); }
      to { opacity: .35; transform: translate(-50%, -50%) scale(.66) rotate(72deg); }
    }
    .tu-vfx-miss .tu-upgrade-sigil { border-color: #e0a4cb; animation: tuFall .52s ease-in both; }
    @keyframes tuFall { to { opacity: 0; transform: translate(-50%, -50%) scale(.7) rotate(-18deg); } }
    .tu-vfx-success .tu-upgrade-sigil, .tu-vfx-critical .tu-upgrade-sigil { border-color: #ffda7b; animation: tuRing .7s ease-out both; }
    .tu-flash-ring {
      width: 58%;
      aspect-ratio: 1;
      border: 2px solid #ffde89;
      border-radius: 50%;
      box-shadow: 0 0 14px #fbaf53;
      animation: tuRing .64s ease-out both;
    }
    @keyframes tuRing {
      from { opacity: .92; transform: translate(-50%, -50%) scale(.65); }
      to { opacity: 0; transform: translate(-50%, -50%) scale(1.7); }
    }
    .tu-starburst-rays {
      width: 92%;
      aspect-ratio: 1;
      background: radial-gradient(ellipse, #fff3cce8, #f1aa46a6 34%, transparent 70%);
      animation: tuFlash .62s ease-out both;
    }
    .tu-vfx-critical .tu-starburst-rays { background: radial-gradient(ellipse, #fff9e6, #ffe794 29%, #ae83ff95 52%, transparent 70%); }
    @keyframes tuFlash {
      from { opacity: .8; transform: translate(-50%, -50%) scale(.6); }
      to { opacity: 0; transform: translate(-50%, -50%) scale(1.18); }
    }
    .tu-spark {
      width: var(--sz);
      height: var(--sz);
      background: var(--col);
      clip-path: polygon(50% 0, 63% 37%, 100% 50%, 63% 63%, 50% 100%, 37% 63%, 0 50%, 37% 37%);
      animation: tuSparkFly var(--dur) cubic-bezier(.15, .85, .3, 1) both;
    }
    @keyframes tuSparkFly {
      from { opacity: 1; transform: translate(-50%, -50%) scale(.5); }
      to { opacity: 0; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) rotate(var(--rot)) scale(.4); }
    }
    .tu-orb-stage[data-phase="charge"] .tu-orb-card { animation: tuBookLift .7s ease-in-out infinite alternate; }
    .tu-orb-stage[data-phase="miss"] .tu-orb-card { animation: tuMiss .5s ease-out; }
    @keyframes tuMiss { 23% { transform: translateX(-4px); filter: saturate(.5); } 48% { transform: translateX(3px); } }
    .tu-orb-bezel.bouncing { animation: tuAscend .58s cubic-bezier(.22, 1, .36, 1); }
    @keyframes tuAscend { 40% { transform: translateY(-9px) scale(1.075); } }

    @media (max-width: 660px) {
      #tarot-upg-overlay {
        --tu-close-size: 40px;
        --tu-close-overhang: 16px;
        padding: calc(var(--tu-close-overhang) + 5px);
      }
      #tuContent { padding: 9px; }
      .tu-top-row { grid-template-columns: 1fr 1fr; gap: 8px; }
      .tu-center-col { grid-column: 1 / -1; grid-row: 1; }
      .tu-recessed { padding: 9px; }
      .tu-dock { grid-template-columns: 34px minmax(0, 1fr) 34px; gap: 4px; padding: 7px 5px; }
      .tu-page-arrow { width: 33px; height: 33px; }
      .tu-page-arrow img { width: 39px; height: 39px; }
      .tu-five-grid { gap: 3px; }
      .tu-slot-stars { display: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      #tarot-upg-overlay, #tarot-upg-overlay * { animation: none !important; }
      .tu-close-btn { transition: none; }
      .tu-vfx-layer > * { display: none; }
    }
  `;
  document.head.appendChild(style);
}
