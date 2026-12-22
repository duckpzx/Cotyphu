import { injectTarotUpgradeStylesOnce } from "./tarotUpgradeStyles.js";

export function ensureLabStyles() {
  injectTarotUpgradeStylesOnce();
  if (document.getElementById("lab-modals-styles")) return;
  const style = document.createElement("style");
  style.id = "lab-modals-styles";
  style.textContent = `
    .lab-overlay {
      --tu-close-size: 48px;
      --tu-close-overhang: 18px;
      position: absolute; inset: 0; z-index: 99998; display: grid; place-items: center;
      grid-template-rows: minmax(0,1fr); padding: 24px;
      color: #462f21; background: #091834ad; backdrop-filter: blur(3px);
      font: 600 16px/1.35 "Signika", sans-serif;
      animation: tuFade .18s ease-out;
    }
    .lab-overlay, .lab-overlay * { box-sizing: border-box; }
    .lab-overlay .tu-panel { width: min(920px, 100%); min-width: 0; animation-duration: .28s; }
    #lab-quiz-overlay .tu-panel { width: min(745px, 100%); }
    .lab-overlay .tu-header { display: flex; justify-content: center; gap: 11px;
      background: linear-gradient(#fff4,transparent 45%), var(--tu-checker-x), var(--tu-checker-y),
        linear-gradient(var(--light),var(--dark)); }
    #lab-codex-overlay { --light:#3579bf; --dark:#173d80; }
    #lab-buffs-overlay { --light:#199f9d; --dark:#095061; }
    #lab-quiz-overlay { --light:#308ce7; --dark:#18458a; }
    .lab-body { padding: 16px 18px 20px; overflow: auto; overscroll-behavior: contain;
      scrollbar-color: #c39754 transparent; scrollbar-width: thin; border-radius: 0 0 22px 22px;
      touch-action: pan-y; }
    .lab-body p { margin: 6px 0; }
    .lab-body h3 { font-size: 20px; color: #43254f; }
    .lab-overlay button { font: inherit; cursor: pointer; transition: transform .15s, filter .15s, box-shadow .15s; }
    .lab-overlay button:disabled { cursor: default; }
    .lab-overlay button:focus-visible { outline: 3px solid #03bfee; outline-offset: 2px; }
    @media (hover:hover) {
      .lab-overlay button:enabled:hover { transform: translateY(-2px); filter: brightness(1.07); }
    }
    .lab-overlay button:enabled:active { transform: scale(.97); }
    .lab-body .lab-btn, .lab-tabs button {
      padding: 8px 18px; border-radius: 24px; border: 1px solid #a36109;
      background: linear-gradient(#ffed94, #ffb313 45%, #ed7602);
      color: white; text-shadow: 0 2px 2px #743608, 0 0 3px #814010;
      font-weight: 700; box-shadow: inset 0 2px 2px #fff9, inset 0 -3px 3px #924e0044, 0 3px 4px #77420733;
    }
    .lab-tabs { display: flex; gap: 8px; padding: 13px 18px 0; }
    .lab-tabs button { flex: 1; padding: 7px 3px; }
    .lab-tabs button, .lab-body .lab-btn:disabled { background: linear-gradient(#fffdf3,#e7cd91); border-color:#c8944c; color: #674019; text-shadow: 0 1px white; }
    .lab-body .lab-btn:disabled { filter: grayscale(.55); }
    .lab-tabs button.active, .lab-body .lab-confirm { background: linear-gradient(#91ffff,#1dc3cf 48%,#00899e); color:white; border-color:#078899; text-shadow:0 2px 2px #125574; }
    .lab-tabs button.active { box-shadow: inset 0 -3px 4px #13455842, 0 2px 5px #1078a045; }
    .lab-metrics, .lab-actions, .lab-progress, .lab-reward, .lab-figure { display:flex; align-items:center; justify-content:center; gap:12px; }
    .lab-metrics { flex-wrap:wrap; justify-content:space-around; padding:10px; border-radius:14px;
      background:linear-gradient(#314475,#19284b); color:#ffedbb; border:1px solid #d6a252; box-shadow:inset 0 3px 8px #08122d88; }
    .lab-metrics span { display:inline-flex; align-items:center; gap:5px; }
    .lab-progress { margin-bottom:10px; color:#654824; }
    .lab-progress progress { flex:1; accent-color:#069e96; max-width:260px; height:12px; }
    .lab-note { font-size:15px; color:#705229; margin-top:12px; text-align:center; }
    .lab-success { color:#116b46; }
    .lab-error { color:#a42625; }
    .lab-grid, .lab-potions, .lab-answers { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:11px; }
    .lab-potions { grid-template-columns: repeat(3,minmax(0,1fr)); margin-top:13px; }
    .lab-card, .lab-answer { display:flex; align-items:center; padding:12px; gap:12px;
      border:1px solid #d8aa65; border-radius:15px; background:linear-gradient(155deg,#fffdf1,#f7e6c3);
      box-shadow:inset 0 2px white, 0 3px 6px #66360019; overflow-wrap:anywhere; }
    .lab-card p { font-size:15px; font-weight:500; color:#69492a; }
    .lab-card strong { color:#42295f; }
    .lab-card .lab-tag { display:inline-block; font-size:13px; padding:2px 7px; border-radius:8px; background:#e9d7b2; color:#674520; }
    .lab-tag.done { color:#11654e; background:#c8f0da; }
    .lab-figure { width:86px; flex:none; }
    .lab-figure img { display:block; width:100%; filter:drop-shadow(0 3px 2px #582a0038); }
    .lab-figure.hero { overflow:hidden; background:radial-gradient(#7fd8ff,#26437c 80%); border:2px solid #d9a449; height:104px; border-radius:14px; }
    .lab-figure.hero img { width:132%; }
    .lab-reward { justify-content:space-between; flex-wrap:wrap; margin-bottom:8px; }
    .lab-reward div { flex:1; }
    .lab-reward .lab-btn { min-width:110px; }
    .lab-potion { flex-direction:column; text-align:center; padding:18px 13px; gap:8px; }
    .lab-potion .lab-btn { width:100%; }
    .lab-potion p { margin:0 0 auto; }
    .lab-orb { width:86px; height:86px; display:grid; place-items:center; border-radius:50%;
      border:3px solid #fdd880; background:radial-gradient(var(--glow,#54c5ff),#243568 74%);
      box-shadow:inset 0 2px 4px #fff9,0 0 0 2px #8a592b,0 6px 14px #30186742; }
    .lab-orb > span { animation: labFloat 3s ease-in-out infinite alternate; }
    .lab-potion:nth-child(2) .lab-orb > span { animation-delay:-1s; }
    .lab-potion:nth-child(3) .lab-orb > span { animation-delay:-2s; }
    .lab-crafted .lab-orb { animation: labFlash .65s ease-out; }
    .lab-center { text-align:center; padding:6px; }
    .lab-center h3 { margin:12px 0; font-size:24px; }
    .lab-center .lab-orb { margin:5px auto 15px; }
    .lab-center .lab-actions { margin-top:16px; }
    .lab-center .lab-btn { min-width:150px; }
    .lab-center .lab-card { text-align:left; margin-top:12px; }
    .lab-time { background:#cfb993; height:9px; border-radius:10px; overflow:hidden; margin:9px 0 12px; }
    .lab-time div { height:100%; background:linear-gradient(90deg,#26a788,#7cdd44); transform-origin:left; transition:transform .12s linear; }
    .lab-question { text-align:center; padding:12px 0 20px; }
    .lab-body .lab-answer { text-align:left; font-size:17px; color:#483222; min-height:64px; }
    .lab-answer b { flex:none; width:32px; height:32px; display:grid; place-content:center; color:white; background:#2a6cb1; border-radius:50%; }
    .lab-answer.correct { background:#caf2c1; border-color:#45993b; }
    .lab-answer.wrong { background:#ffd2c8; border-color:#c34139; }
    @keyframes labFloat { to { transform:translateY(-4px) rotate(4deg); } }
    @keyframes labFlash { 40% { transform:scale(1.12); box-shadow:0 0 24px var(--glow); } }
    @media(max-width:850px) {
      .lab-body { padding:12px; }
      .lab-overlay { font-size:14px; --tu-close-size:40px; --tu-close-overhang:14px; padding:18px; }
      .lab-overlay .tu-header { min-height:44px; }
      .lab-grid { grid-template-columns:1fr; }
      .lab-potion { padding:10px; }
      .lab-potion h3 { font-size:17px; }
      .lab-orb { width:62px; height:62px; }
      .lab-body .lab-btn { padding:7px 10px; }
    }
    @media(max-width:580px) {
      .lab-potions,.lab-answers { grid-template-columns:1fr; }
      .lab-tabs { display:grid; grid-template-columns:1fr 1fr; gap:4px; padding-inline:10px; }
      .lab-figure { width:64px; }
      .lab-actions { flex-wrap:wrap; }
    }
    @media(min-width:581px) and (max-height:510px) {
      .lab-overlay { padding:15px; --tu-close-size:36px; --tu-close-overhang:12px; font-size:14px; }
      .lab-overlay .tu-header { min-height:37px; }
      .lab-overlay .tu-header h2 { font-size:20px; }
      .lab-body { padding:8px 12px; }
      .lab-metrics { padding:5px; }
      .lab-potions { gap:8px; margin-top:7px; }
      .lab-potion { padding:8px; gap:4px; display:grid; grid-template-columns:44px 1fr; grid-template-rows:auto auto 1fr auto auto; }
      .lab-potion .lab-orb { width:40px; height:40px; grid-row:1/3; }
      .lab-potion .lab-orb > span { zoom:.64; }
      .lab-potion h3 { font-size:15px; }
      .lab-potion .lab-tag { justify-self:center; font-size:12px; }
      .lab-potion p, .lab-potion strong, .lab-potion .lab-btn { grid-column:1/-1; font-size:13px; margin:0; }
      .lab-body .lab-btn { padding:5px 10px; }
      .lab-note { margin-top:6px; font-size:13px; }
      .lab-center .lab-orb { display:none; }
      .lab-center h3 { font-size:19px; margin:0 0 8px; }
      .lab-center .lab-actions { margin-top:8px; }
      .lab-question { padding:6px 0 10px; font-size:17px !important; }
      .lab-body .lab-answer { padding:6px; min-height:45px; font-size:15px; }
      .lab-time { margin:5px 0; }
    }
    @media(prefers-reduced-motion:reduce) {
      .lab-overlay,.lab-overlay * { animation:none !important; transition:none !important; }
    }
  `;
  document.head.appendChild(style);
}
