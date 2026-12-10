// =============================================================================
// src/utils/sharedModalTokens.js
// Design Tokens chuẩn hóa cho hệ thống Popup/Modal trong #root-game
// (FriendPanel kem lanh, Header xanh lá caro, Khay lõm 3D, Khay xanh biển sâu)
// =============================================================================

const TOKEN_STYLE_ID = "cotyphu-shared-modal-tokens";

export const MODAL_THEME = Object.freeze({
  creamBase: "#faf2df",
  creamBorder: "#fffcf0",
  creamTrayGrad: "linear-gradient(180deg, #dcc597 0%, #e7d5ae 30%, #f2e5c6 100%)",
  tealWellGrad: "linear-gradient(180deg, #0b3d59 0%, #093048 100%)",
  greenHeaderGrad: "linear-gradient(180deg, #7be020 0%, #4db914 48%, #34950a 100%)",
  textBrownDark: "#4a2a07",
  textBrownMuted: "#6c481c",
  closeIconUrl: "assets/ui/shared/close.png",
  fontStack: "'Signika', 'Nunito', 'Fredoka', sans-serif",
});

/**
 * Inject `:root` CSS Custom Properties một lần duy nhất để các modal DOM dùng chung.
 */
export function ensureSharedModalTokens() {
  if (typeof document === "undefined") return;
  if (document.getElementById(TOKEN_STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = TOKEN_STYLE_ID;
  st.textContent = `
    :root {
      --ctp-cream-base: ${MODAL_THEME.creamBase};
      --ctp-cream-border: ${MODAL_THEME.creamBorder};
      --ctp-cream-tray-bg: ${MODAL_THEME.creamTrayGrad};
      --ctp-teal-well-bg: ${MODAL_THEME.tealWellGrad};
      --ctp-green-header-bg: ${MODAL_THEME.greenHeaderGrad};
      --ctp-text-brown: ${MODAL_THEME.textBrownDark};
      --ctp-text-muted: ${MODAL_THEME.textBrownMuted};
      --ctp-font-ui: ${MODAL_THEME.fontStack};
    }
  `;
  document.head.appendChild(st);
}
