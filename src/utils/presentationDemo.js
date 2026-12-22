import { prepareBoardDemo } from "./boardDemoEntry.js";

const PARTS = [
  { key: "1", scene: "LobbyScene", name: "Sảnh chính", detail: "Bản đồ đảo nổi, nhân vật và hiệu ứng thời tiết", icon: "branding/app_icon.png" },
  { key: "2", scene: "BoardScene", name: "Ván thử với bot", detail: "Tung xúc xắc, ô đặc biệt và kỹ năng nộ. F9 mở công cụ trong ván.", icon: "ui/shared/play.png" },
  { key: "3", scene: "TarotScene", name: "Thẻ bài & hiệu ứng", detail: "Bộ thẻ LV1/LV2. Bấm Xem hiệu ứng để minh họa cách dùng.", icon: "ui/lobby/tarot.png", data: { presentation: true } },
  { key: "4", scene: "LabScene", name: "Phòng Nghiên cứu", detail: "Phù thủy nâng cấp thẻ, Quiz 60s, Bách Khoa và chế tạo bùa", icon: "ui/shared/item_card2.png" },
  { key: "5", scene: "RatingScene", name: "Xếp hạng mùa", detail: "Linh vật, hạng cá nhân, đếm ngược mùa và quà xếp hạng", icon: "ui/shared/cup.png" },
  { key: "6", scene: "RoomListScene", name: "Đấu trường", detail: "Tạo phòng, thể thức thi đấu, mức cược và ghép trận", icon: "ui/shared/versus.png" },
];

export function installPresentationDemo(game, openOnLoad) {
  const scenes = game.scene;
  const { START, SLEEPING, Events } = Phaser.Scenes;
  const trigger = document.getElementById("cp-demo-trigger");
  const dialog = document.getElementById("cp-demo-dialog");
  const status = dialog.querySelector("[role=status]");
  const cards = dialog.querySelector(".cp-demo-parts");
  const close = dialog.querySelector("[data-demo-close]");
  const leave = dialog.querySelector("[data-demo-leave]");
  let enabled = false;
  let busy = false;
  let afterLogin = null;

  const buttons = PARTS.map(part => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cp-demo-part";
    button.setAttribute("aria-keyshortcuts", part.key);
    button.innerHTML = `<img alt="" src="/assets/${part.icon}"><span><strong>${part.name}</strong><small>${part.detail}</small></span><kbd>${part.key}</kbd>`;
    button.addEventListener("click", () => void showPart(part));
    cards.append(button);
    return button;
  });

  function running(key) {
    const state = scenes.getScene(key)?.sys.getStatus();
    return state >= START && state <= SLEEPING;
  }

  function playingLiveMatch() {
    return running("RoomScene") || (running("BoardScene") && !scenes.getScene("BoardScene")._isDemoMode) ||
      (running("RoomListScene") && Boolean(scenes.getScene("RoomListScene")._quickRoomSearch));
  }

  function enable(value) {
    enabled = value;
    trigger.hidden = !value;
    const url = new URL(location.href);
    if (value && !url.searchParams.has("demo")) url.searchParams.set("demo", "showcase");
    if (!value && url.searchParams.get("demo") === "showcase") url.searchParams.delete("demo");
    if (url.href !== location.href) history.replaceState(history.state, "", url);
  }

  function open(message = "") {
    status.textContent = message;
    if (!dialog.open) dialog.showModal();
  }

  function setBusy(value) {
    busy = value;
    buttons.forEach(button => { button.disabled = value; });
    leave.disabled = value;
  }

  function switchScene(key, data) {
    return new Promise((resolve, reject) => {
      const target = scenes.getScene(key);
      const timer = window.setTimeout(() => {
        target.sys.events.off(Events.CREATE, ready);
        reject(new Error("Màn hình tải lâu hơn dự kiến. Bạn có thể thử lại."));
      }, 25000);
      function ready() {
        window.clearTimeout(timer);
        resolve();
      }
      target.sys.events.once(Events.CREATE, ready);
      for (const scene of scenes.getScenes(false)) {
        const current = scene.sys.settings.key;
        if (current !== key && running(current)) scenes.stop(current);
      }
      scenes.start(key, data);
    });
  }

  async function showPart(part) {
    if (busy) return;
    if (playingLiveMatch()) {
      open("Hãy dừng ghép trận, rời phòng hoặc hoàn tất ván hiện tại trước khi chuyển phần trình diễn.");
      return;
    }
    if (scenes.isActive(part.scene)) {
      dialog.close();
      return;
    }

    const player = game.registry.get("playerData");
    const needsCharacter = running("CreateCharacterScene");
    if (!player?.token || !player.user || needsCharacter || running("LoginScene") || running("RegisterScene")) {
      afterLogin = part;
      dialog.close();
      trigger.textContent = needsCharacter ? "Chọn nhân vật để tiếp tục demo" : "Đăng nhập để tiếp tục demo";
      if (!needsCharacter && !running("LoginScene") && !running("RegisterScene")) {
        setBusy(true);
        try {
          await switchScene("LoginScene");
        } catch (error) {
          open(error.message);
        } finally {
          setBusy(false);
        }
      }
      return;
    }

    setBusy(true);
    open(`Đang mở ${part.name}…`);
    try {
      let data = part.data;
      if (part.scene === "BoardScene") {
        const match = await prepareBoardDemo(player, game.registry);
        if (!match.success) throw new Error(match.message || "Không thể mở ván thử.");
        data = match.data;
      }
      if (playingLiveMatch()) throw new Error("Bạn đang ở trong một phòng hoặc ván thật.");
      await switchScene(part.scene, data);
      trigger.textContent = "Demo · 0";
      dialog.close();
    } catch (error) {
      open(error.message || "Không thể mở phần trình diễn. Hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }

  function resumeAfterLogin() {
    const part = afterLogin;
    if (!part || !enabled) return;
    afterLogin = null;
    trigger.textContent = "Demo · 0";
    queueMicrotask(() => void showPart(part));
  }

  scenes.getScene("LobbyScene").sys.events.on(Events.CREATE, resumeAfterLogin);
  scenes.getScene("BoardScene").sys.events.on(Events.CREATE, () => {
    if (scenes.getScene("BoardScene")._isDemoMode) resumeAfterLogin();
  });

  function toggle() {
    if (dialog.open) dialog.close();
    else {
      enable(true);
      open(afterLogin ? `Đăng nhập hoặc chọn nhân vật để mở ${afterLogin.name}.` : "");
    }
  }

  trigger.addEventListener("click", toggle);
  close.addEventListener("click", () => dialog.close());
  leave.addEventListener("click", async () => {
    if (busy) return;
    afterLogin = null;
    if (running("BoardScene") && scenes.getScene("BoardScene")._isDemoMode) {
      if (new URLSearchParams(location.search).get("demo") === "board") {
        location.assign("/");
        return;
      }
      setBusy(true);
      try {
        await switchScene("LobbyScene");
      } catch (error) {
        open(error.message);
        return;
      } finally {
        setBusy(false);
      }
    }
    enable(false);
    trigger.textContent = "Demo · 0";
    dialog.close();
  });

  window.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        event.target?.closest?.("input, textarea, select, [contenteditable]")) return;
    if ((event.shiftKey && event.code === "KeyD") || (enabled && event.key === "0")) {
      event.preventDefault();
      event.stopPropagation();
      toggle();
      return;
    }
    if (!enabled || event.shiftKey) return;
    const part = PARTS.find(item => item.key === event.key);
    if (!part) return;
    if (!dialog.open && running("RoomListScene") && scenes.getScene("RoomListScene")._modalGroup?.length) return;
    event.preventDefault();
    event.stopPropagation();
    void showPart(part);
  }, { capture: true });

  if (openOnLoad) {
    enable(true);
    open();
  }
}
