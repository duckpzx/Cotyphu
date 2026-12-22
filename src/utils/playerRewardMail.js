import EcoinManager from "../server/utils/ecoinManager.js";
import { GAME_ICON_FRAMES } from "./gameIcons.js";

export function mountPlayerRewardMail(scene, token) {
  if (!token) return;
  const key = "world_announcement_badges";
  const texture = scene.textures.get(key);
  const frame = GAME_ICON_FRAMES.mail;
  if (!texture.has("player_reward_mail")) texture.add("player_reward_mail", 0, frame.x, frame.y, frame.w, frame.h);
  const x = scene.scale.width - 46;
  const icon = scene.add.image(x, 186, key, "player_reward_mail").setDisplaySize(48, 37).setDepth(81).setInteractive({ useHandCursor: true });
  scene.add.text(x, 208, "Thư quà", { fontFamily: "Signika", fontSize: "13px", fontStyle: "bold", color: "#fff0b8", stroke: "#10284d", strokeThickness: 3 }).setDepth(81).setOrigin(0.5);
  const dot = scene.add.circle(x + 20, 174, 6, 0xff3b49).setDepth(82).setVisible(false);
  const headers = { Authorization: `Bearer ${token}` };
  const endpoint = "/api/player/reward-mail";
  const abort = new AbortController();
  let dialog;

  async function request(path = "", method = "GET") {
    const response = await fetch(endpoint + path, { method, headers, signal: abort.signal });
    if (!response.ok) throw new Error("Không tải được thư quà. Hãy thử lại.");
    return response.json();
  }

  async function checkUnread() {
    try {
      const data = await request("?summary=1");
      if (!abort.signal.aborted) dot.setVisible(data.unread > 0);
    } catch { /* state will be refreshed on the next check */ }
  }

  icon.on("pointerup", async () => {
    if (dialog) return;
    dialog = document.createElement("dialog");
    dialog.className = "reward-mail-dialog";
    dialog.setAttribute("aria-labelledby", "playerRewardTitle");
    dialog.innerHTML = `<header><h2 id="playerRewardTitle">Thư quà</h2><button type="button" aria-label="Đóng thư" autofocus><img src="/assets/ui/shared/close.png" alt=""></button></header><div class="reward-mail-body" role="status">Đang tải thư…</div>`;
    const panel = dialog;
    panel.querySelector("button").onclick = () => panel.close();
    panel.addEventListener("touchmove", event => event.stopPropagation(), { passive: true });
    panel.addEventListener("close", () => { panel.remove(); dialog = null; }, { once: true });
    document.body.append(panel);
    panel.showModal();
    const content = panel.querySelector(".reward-mail-body");
    try {
      const data = await request();
      if (!panel.isConnected || !panel.open || abort.signal.aborted) return;
      EcoinManager.set(scene, data.ecoin);
      if (!data.mail.length) { content.textContent = "Bạn chưa có thư quà nào."; return; }
      content.replaceChildren();
      for (const mail of data.mail) {
        const row = document.createElement("details");
        row.className = "reward-mail-item";
        row.toggleAttribute("data-unread", !mail.read_at);
        const header = document.createElement("summary");
        const title = document.createElement("strong");
        title.textContent = mail.title;
        const amount = document.createElement("span");
        amount.textContent = `+${Number(mail.amount).toLocaleString("vi-VN")} Ecoin`;
        header.append(title, amount);
        const message = document.createElement("p");
        message.textContent = mail.message;
        const time = document.createElement("small");
        time.textContent = `Đã cộng vào tài khoản · ${new Date(mail.sent_at).toLocaleString("vi-VN")}`;
        row.append(header, message, time);
        row.addEventListener("toggle", async () => {
          if (!row.open || !row.hasAttribute("data-unread")) return;
          try {
            await request(`/${encodeURIComponent(mail.id)}/read`, "POST");
            row.removeAttribute("data-unread");
            void checkUnread();
          } catch { /* leave unread until the request can be retried */ }
        });
        content.append(row);
      }
    } catch (error) { if (panel.isConnected) content.textContent = error.message; }
  });

  const poll = scene.time.addEvent({ delay: 30000, loop: true, callback: checkUnread });
  scene.events.once("shutdown", () => {
    abort.abort();
    poll.remove(false);
    dialog?.remove();
  });
  void checkUnread();
}
