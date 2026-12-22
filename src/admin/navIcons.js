import { buildDomGameIconHtml } from "../utils/gameIcons.js";

const NAV_ICONS = {
  overview: "gear",
  rooms: "ticket_blue",
  users: "medal",
  liveops: "upgrade_up",
  payments: "coins_stack",
  support: "chat",
  questions: "help",
  tarots: "ticket_purple",
  characters: "lightning",
  sprites: "chest",
  rankSeasons: "trophy",
  security: "shield",
  blacklist: "lock",
  audit: "quill_scroll",
  console: "clock",
};

export function installAdminNavIcons() {
  document.querySelectorAll(".nav-item[data-tab]").forEach(button => {
    const name = NAV_ICONS[button.dataset.tab];
    if (!name || button.querySelector(".nav-icon")) return;

    const icon = buildDomGameIconHtml(name, 24, { className: "nav-icon", pad: 0 });
    button.insertAdjacentHTML("afterbegin", icon);
    button.querySelector(".nav-icon")?.setAttribute("aria-hidden", "true");
  });
}
