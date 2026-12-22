import { registerPhaserGameIconFrames } from "./gameIcons.js";

const DAY_MS = 86400000;
const REFRESH_MS = 60000;
const RETRY_MS = 15000;
const WIDTH = 272;
const HEIGHT = 28;

function countdownText(ms) {
  const seconds = Math.ceil(ms / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = value => String(value).padStart(2, "0");
  return days
    ? `Còn ${days} ngày ${pad(hours)}g ${pad(minutes)}p`
    : `Còn ${pad(hours)}:${pad(minutes)}:${pad(seconds % 60)}`;
}

/**
 * Dựng dải nền banner gradient chuyển mờ dần sang trong suốt từ trái sang phải (HiDPI 2x),
 * đồng bộ phong cách huy hiệu & thanh rank của game.
 */
function buildSeasonBannerTex(scene, status = "live") {
  const closing = status === "closing";
  const key = `season_countdown_banner_v2_${closing ? "closing" : "live"}_${WIDTH}x${HEIGHT}`;
  if (scene.textures.exists(key)) return { key, w: WIDTH, h: HEIGHT };

  const DPR = 2;
  const tex = scene.textures.createCanvas(key, WIDTH * DPR, HEIGHT * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const r = HEIGHT / 2;

  // Clip khung bo tròn đầu trái, mở mượt hoàn toàn sang phải
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(WIDTH, 0);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.lineTo(r, HEIGHT);
  ctx.arc(r, r, r, Math.PI / 2, Math.PI * 1.5, false);
  ctx.closePath();
  ctx.clip();

  // 1) Nền gradient sâu chuyển trong suốt mượt sang phải
  const bg = ctx.createLinearGradient(0, 0, WIDTH, 0);
  if (closing) {
    bg.addColorStop(0.00, "rgba(74, 24, 10, 0.86)");
    bg.addColorStop(0.28, "rgba(124, 48, 12, 0.72)");
    bg.addColorStop(0.62, "rgba(168, 86, 18, 0.36)");
    bg.addColorStop(0.86, "rgba(214, 134, 34, 0.10)");
    bg.addColorStop(1.00, "rgba(214, 134, 34, 0.00)");
  } else {
    bg.addColorStop(0.00, "rgba(5, 24, 62, 0.86)");
    bg.addColorStop(0.26, "rgba(10, 48, 112, 0.72)");
    bg.addColorStop(0.62, "rgba(18, 84, 168, 0.38)");
    bg.addColorStop(0.86, "rgba(32, 132, 224, 0.11)");
    bg.addColorStop(1.00, "rgba(42, 164, 246, 0.00)");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 2) Quầng sáng tỏa mềm ngay sau biểu tượng đồng hồ đầu trái
  const leftGlow = ctx.createRadialGradient(16, r, 2, 16, r, 46);
  if (closing) {
    leftGlow.addColorStop(0.0, "rgba(255, 202, 92, 0.42)");
    leftGlow.addColorStop(0.55, "rgba(255, 146, 42, 0.14)");
    leftGlow.addColorStop(1.0, "rgba(255, 146, 42, 0)");
  } else {
    leftGlow.addColorStop(0.0, "rgba(86, 222, 255, 0.40)");
    leftGlow.addColorStop(0.55, "rgba(34, 166, 255, 0.14)");
    leftGlow.addColorStop(1.0, "rgba(34, 166, 255, 0)");
  }
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, 88, HEIGHT);

  // 3) Vệt bóng kính mỏng nửa trên mờ dần sang phải
  const sheen = ctx.createLinearGradient(0, 0, WIDTH * 0.82, 0);
  sheen.addColorStop(0.00, "rgba(255, 255, 255, 0.16)");
  sheen.addColorStop(0.45, "rgba(255, 255, 255, 0.07)");
  sheen.addColorStop(1.00, "rgba(255, 255, 255, 0.00)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 1, WIDTH * 0.85, HEIGHT * 0.46);

  // 4) Vệt ánh sáng chéo tinh tế tạo cảm giác pha lê
  ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(84, 0);
  ctx.lineTo(72, HEIGHT);
  ctx.lineTo(52, HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5) Viền sáng mảnh mép trên, cung tròn trái và mép dưới cùng mờ dần sang phải
  const strokeGrad = ctx.createLinearGradient(0, 0, WIDTH * 0.94, 0);
  if (closing) {
    strokeGrad.addColorStop(0.00, "rgba(255, 234, 164, 0.92)");
    strokeGrad.addColorStop(0.32, "rgba(255, 192, 86, 0.68)");
    strokeGrad.addColorStop(0.72, "rgba(255, 168, 56, 0.24)");
    strokeGrad.addColorStop(1.00, "rgba(255, 168, 56, 0.00)");
  } else {
    strokeGrad.addColorStop(0.00, "rgba(182, 242, 255, 0.92)");
    strokeGrad.addColorStop(0.32, "rgba(104, 212, 255, 0.66)");
    strokeGrad.addColorStop(0.72, "rgba(72, 178, 255, 0.22)");
    strokeGrad.addColorStop(1.00, "rgba(72, 178, 255, 0.00)");
  }
  ctx.save();
  ctx.strokeStyle = strokeGrad;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(WIDTH * 0.94, 0.8);
  ctx.lineTo(r, 0.8);
  ctx.arc(r, r, r - 0.8, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(WIDTH * 0.94, HEIGHT - 0.8);
  ctx.stroke();
  ctx.restore();

  tex.refresh();
  return { key, w: WIDTH, h: HEIGHT };
}

function buildClockHaloTex(scene, status = "live") {
  const closing = status === "closing";
  const key = `season_clock_halo_v2_${closing ? "closing" : "live"}`;
  if (scene.textures.exists(key)) return key;
  const S = 44;
  const tex = scene.textures.createCanvas(key, S * 2, S * 2);
  const ctx = tex.getContext();
  ctx.scale(2, 2);
  const c = S / 2;
  const g = ctx.createRadialGradient(c, c, 2, c, c, c);
  if (closing) {
    g.addColorStop(0.0, "rgba(255, 242, 184, 0.92)");
    g.addColorStop(0.42, "rgba(255, 178, 56, 0.45)");
    g.addColorStop(1.0, "rgba(255, 146, 36, 0)");
  } else {
    g.addColorStop(0.0, "rgba(218, 250, 255, 0.90)");
    g.addColorStop(0.42, "rgba(72, 212, 255, 0.44)");
    g.addColorStop(1.0, "rgba(32, 148, 255, 0)");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  tex.refresh();
  return key;
}

export function createSeasonCountdown(scene, { x, y, iconSheet, depth, onSeasonChange }) {
  registerPhaserGameIconFrames(scene, iconSheet);
  const group = scene.add.container(x, y).setDepth(depth).setName("season-countdown");

  const initBanner = buildSeasonBannerTex(scene, "live");
  const bannerImg = scene.add.image(0, 0, initBanner.key)
    .setOrigin(0, 0)
    .setDisplaySize(initBanner.w, initBanner.h);

  const line = scene.add.graphics();

  const glow = scene.add.image(15, HEIGHT / 2, buildClockHaloTex(scene, "live"))
    .setDisplaySize(34, 34)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.75);

  const clock = scene.add.image(15, HEIGHT / 2 - 0.5, iconSheet, "clock")
    .setDisplaySize(22, 22);

  const style = {
    fontFamily: "Signika, Arial, sans-serif",
    fontSize: "13.5px",
    fontStyle: "bold",
    color: "#eefbff",
    stroke: "#07214d",
    strokeThickness: 2.8,
    resolution: 2,
    padding: { top: 2, bottom: 2 },
  };
  const name = scene.add.text(31, HEIGHT / 2 - 1.5, "Mùa giải", {
    ...style,
    color: "#ffe48a",
    stroke: "#081f4a",
    strokeThickness: 3,
  }).setOrigin(0, 0.5);

  const sepDot = scene.add.graphics();
  const timerText = scene.add.text(98, HEIGHT / 2 - 1.5, "Đang đồng bộ…", style).setOrigin(0, 0.5);

  group.add([bannerImg, line, glow, clock, name, sepDot, timerText]);

  let season;
  let serverTime = 0;
  let syncAt = 0;
  let refreshAt = 0;
  let pending;
  let closed = false;
  let lastStatus;

  function layoutTexts(isClosing) {
    const nameRight = name.x + name.displayWidth;
    const dotX = Math.round(nameRight + 8);
    const dotY = HEIGHT / 2 - 1.5;
    sepDot.clear();
    sepDot.fillStyle(isClosing ? 0xffcf73 : 0x8de4ff, 0.85);
    sepDot.fillCircle(dotX, dotY, 1.8);

    const timerX = dotX + 8;
    timerText.setX(timerX);
    const maxTimerW = Math.max(84, WIDTH - timerX - 18);
    timerText.setScale(Math.min(1, maxTimerW / Math.max(1, timerText.width)));
  }

  function paint(status, fraction) {
    const isClosing = status === "closing";
    if (status !== lastStatus) {
      lastStatus = status;
      const bTex = buildSeasonBannerTex(scene, isClosing ? "closing" : "live");
      bannerImg.setTexture(bTex.key).setDisplaySize(bTex.w, bTex.h);
      glow.setTexture(buildClockHaloTex(scene, isClosing ? "closing" : "live")).setDisplaySize(34, 34);
      timerText.setColor(isClosing ? "#ffdf96" : "#eefbff");
    }

    layoutTexts(isClosing);

    line.clear();
    if (fraction === null) return;
    const barX = 31;
    const barY = HEIGHT - 4.5;
    const barW = WIDTH - 64;

    // Rãnh thanh tiến độ rất dịu, mờ nhẹ dần sang phải
    line.fillStyle(isClosing ? 0xffcf73 : 0x8be2ff, 0.16);
    line.fillRoundedRect(barX, barY, barW, 2, 1);

    const fillWidth = Math.max(0, barW * fraction);
    if (fillWidth >= 1.5) {
      const fillCol = isClosing ? 0xffc66e : 0x76eaff;
      line.fillStyle(fillCol, 0.88);
      line.fillRoundedRect(barX, barY, fillWidth, 2, 1);
      // Điểm sáng nhỏ đầu thanh tiến độ
      line.fillStyle(0xffffff, 0.92);
      line.fillCircle(barX + fillWidth, barY + 1, 1.6);
    }
  }

  function tick() {
    const now = performance.now();
    if (season) {
      const remaining = Math.max(0, season.ends_ms - serverTime - (now - syncAt));
      const fraction = Math.min(1, remaining / (season.ends_ms - season.starts_ms));
      timerText.setText(remaining ? countdownText(remaining) : "Đang chuyển mùa…");
      paint(remaining < DAY_MS ? "closing" : "live", fraction);
    }
    if (now >= refreshAt) void refresh();
  }

  async function refresh() {
    if (pending || closed) return;
    const request = new AbortController();
    pending = request;
    const start = performance.now();
    const timeout = setTimeout(() => request.abort(), 8000);
    try {
      const options = { cache: "no-store", signal: request.signal };
      let response = await fetch("/api/ranking/season/current", options);
      if (response.status === 404) {
        response = await fetch("/ranking?type=season&limit=1", options);
      }
      if (!response.ok) throw new Error("Season request failed");
      const data = await response.json();
      const next = data.season;
      const serverNow = Number(data.server_now_ms ?? Date.parse(response.headers.get("Date")));
      if (closed) return;
      if (!data.success || !next?.name || !Number.isFinite(serverNow) ||
          !(Number(next.starts_ms) < Number(next.ends_ms)) || !(Number(next.ends_ms) > serverNow)) {
        throw new Error("Invalid season dates");
      }
      const previousId = season?.id;
      season = next;
      syncAt = performance.now();
      serverTime = serverNow + (syncAt - start) / 2;
      refreshAt = syncAt + Math.max(1000, Math.min(REFRESH_MS, next.ends_ms - serverTime));
      name.setText(next.name);
      name.setScale(Math.min(1, 76 / Math.max(1, name.width)));
      tick();
      if (previousId !== next.id) onSeasonChange?.(next);
    } catch {
      if (closed) return;
      refreshAt = performance.now() + RETRY_MS;
      if (!season) {
        timerText.setText("Chưa có thời gian");
        layoutTexts(false);
      }
    } finally {
      clearTimeout(timeout);
      pending = null;
    }
  }

  paint("loading", null);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const baseGlowScale = glow.scaleX;
    scene.tweens.add({
      targets: glow,
      scale: { from: baseGlowScale * 0.92, to: baseGlowScale * 1.24 },
      alpha: { from: 0.82, to: 0.28 },
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  const event = scene.time.addEvent({ delay: 1000, callback: tick, loop: true });
  const resume = () => { if (!document.hidden) void refresh(); };
  document.addEventListener("visibilitychange", resume);
  scene.events.once("shutdown", () => {
    closed = true;
    pending?.abort();
    event.remove(false);
    document.removeEventListener("visibilitychange", resume);
  });
  tick();
}
