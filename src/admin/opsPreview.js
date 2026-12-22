import { ANNOUNCEMENT_BADGE_FRAMES, ANNOUNCEMENT_ICONS_PATH, GAME_ICONS_SRC_H, GAME_ICONS_SRC_W } from "../utils/gameIcons.js";
import { decodeWorldAnnouncement, encodeWorldAnnouncement } from "../shared/worldAnnouncement.js";

export function announcementPreviewMarkup() {
  return `<div class="ops-chat-preview"><span class="ops-chat-badge" aria-hidden="true"></span><div class="ops-marquee-window"><span class="ops-marquee-text"></span></div></div>`;
}

export function updateAnnouncementPreview(root, message, badge) {
  const preview = root.querySelector(".ops-chat-preview");
  const icon = preview.querySelector(".ops-chat-badge");
  const text = preview.querySelector(".ops-marquee-text");
  const { message: content, icon: normalized } = decodeWorldAnnouncement(encodeWorldAnnouncement(message, badge));
  const { x, y, w, h } = ANNOUNCEMENT_BADGE_FRAMES[normalized];
  const scale = Math.min(28 / w, 23 / h);
  Object.assign(icon.style, {
    width: `${w * scale}px`, height: `${h * scale}px`,
    backgroundImage: `url("/${ANNOUNCEMENT_ICONS_PATH}")`,
    backgroundSize: `${GAME_ICONS_SRC_W * scale}px ${GAME_ICONS_SRC_H * scale}px`,
    backgroundPosition: `${-x * scale}px ${-y * scale}px`,
  });
  if (text.textContent !== content) text.textContent = content;
  const viewport = text.parentElement;
  const textWidth = text.offsetWidth;
  preview.classList.toggle("is-scrolling", textWidth > viewport.clientWidth);
  preview.style.setProperty("--ops-slide-distance", `${-(textWidth + 20)}px`);
  preview.style.setProperty("--ops-slide-duration", `${Math.max(6, (textWidth + 20) / 50)}s`);
}
