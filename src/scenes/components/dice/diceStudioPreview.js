// =============================================================================
// src/scenes/components/dice/diceStudioPreview.js — Admin Studio 3D Dice Live Preview
// =============================================================================
import {
  CORE_VERTS,
  CUBE_FACES,
  FACE_TARGET_ROT,
  DEFAULT_DICE_CONFIG,
  rotPoint,
  convexHull,
  darkenHex,
  resolveDiceSkinPalette,
  buildDiceFaceTextures,
} from "./dicePresetsAndMath.js";

export function createDiceStudioPreview(canvas, initialConfig = {}, { onPickLanding = null } = {}) {
  const ctx = canvas.getContext("2d");
  const dummy = new PowerDiceSystem(null);
  dummy.applyDiceConfig({ ...DEFAULT_DICE_CONFIG, ...initialConfig });
  dummy._btnAlpha = 1;
  dummy._pushAnim = 1;
  dummy._phase = "ready";

  let W = 720, H = 405;
  let rafId = null;
  let destroyed = false;
  let holding = false;
  let editPlacement = false;
  let dragMode = null; // "center" | "v1" | "v2" | null
  let lastTs = performance.now();

  function resize(w, h) {
    W = Math.max(320, Math.round(w || 720));
    H = Math.max(180, Math.round(h || 405));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dummy._cw = W;
    dummy._ch = H;
  }

  function getLayoutPoints() {
    const tc = dummy.themeConfig || DEFAULT_DICE_CONFIG;
    const S = Math.max(0.7, Math.min(1.2, Math.min(W / 1128, H / 636)));
    const lx = W * Math.max(0.18, Math.min(0.82, Number(tc.land_x ?? 0.508)));
    const ly = H * Math.max(0.22, Math.min(0.78, Number(tc.land_y ?? 0.435)));
    const d1dx = Number.isFinite(Number(tc.die1_dx)) ? Number(tc.die1_dx) : -36;
    const d1dy = Number.isFinite(Number(tc.die1_dy)) ? Number(tc.die1_dy) : -18;
    const d2dx = Number.isFinite(Number(tc.die2_dx)) ? Number(tc.die2_dx) : 36;
    const d2dy = Number.isFinite(Number(tc.die2_dy)) ? Number(tc.die2_dy) : 18;
    return {
      S, lx, ly,
      v1x: lx + d1dx * S, v1y: ly + d1dy * S,
      v2x: lx + d2dx * S, v2y: ly + d2dy * S,
    };
  }

  function updateDragFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) * (W / rect.width);
    const py = (e.clientY - rect.top) * (H / rect.height);
    const { S, lx, ly } = getLayoutPoints();

    if (dragMode === "v1") {
      const die1_dx = Math.max(-180, Math.min(180, Math.round((px - lx) / S)));
      const die1_dy = Math.max(-140, Math.min(140, Math.round((py - ly) / S)));
      dummy.applyDiceConfig({ ...dummy.themeConfig, die1_dx, die1_dy });
      onPickLanding?.({ die1_dx, die1_dy });
    } else if (dragMode === "v2") {
      const die2_dx = Math.max(-180, Math.min(180, Math.round((px - lx) / S)));
      const die2_dy = Math.max(-140, Math.min(140, Math.round((py - ly) / S)));
      dummy.applyDiceConfig({ ...dummy.themeConfig, die2_dx, die2_dy });
      onPickLanding?.({ die2_dx, die2_dy });
    } else {
      const land_x = Number(Math.max(0.18, Math.min(0.82, px / W)).toFixed(3));
      const land_y = Number(Math.max(0.22, Math.min(0.78, py / H)).toFixed(3));
      dummy.applyDiceConfig({ ...dummy.themeConfig, land_x, land_y });
      onPickLanding?.({ land_x, land_y });
    }
  }

  function testRoll(forceDouble = false) {
    holding = false;
    dragMode = null;
    const d1 = forceDouble ? 6 : (1 + Math.floor(Math.random() * 6));
    const d2 = forceDouble ? 6 : (1 + Math.floor(Math.random() * 6));
    dummy._launchDiceFromTopRight(Math.max(0.45, dummy.chargeLevel || 0.7), d1, d2);
    dummy._resultData = { d1, d2, total: d1 + d2 };
    dummy._isDouble = (d1 === d2);
    dummy._orbPop = 0;
  }

  const onDown = (e) => {
    e.preventDefault();
    if (editPlacement) {
      const rect = canvas.getBoundingClientRect();
      const px = (e.clientX - rect.left) * (W / rect.width);
      const py = (e.clientY - rect.top) * (H / rect.height);
      const { v1x, v1y, v2x, v2y } = getLayoutPoints();
      const distV1 = Math.hypot(px - v1x, py - v1y);
      const distV2 = Math.hypot(px - v2x, py - v2y);
      if (distV1 <= 26 && distV1 <= distV2) dragMode = "v1";
      else if (distV2 <= 26) dragMode = "v2";
      else dragMode = "center";
      updateDragFromEvent(e);
      return;
    }
    if (dummy._phase === "ready") {
      holding = true;
      dummy._phase = "charging";
      dummy.chargeLevel = 0.08;
      dummy.chargeDir = 1;
    }
  };
  const onMove = (e) => {
    if (editPlacement && dragMode) {
      updateDragFromEvent(e);
    }
  };
  const onUp = () => {
    if (dragMode) {
      dragMode = null;
      return;
    }
    if (holding && dummy._phase === "charging") {
      holding = false;
      testRoll(false);
    }
  };

  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);

  function drawPlacementOverlay(ts) {
    const tc = dummy.themeConfig || DEFAULT_DICE_CONFIG;
    const { S, lx, ly, v1x, v1y, v2x, v2y } = getLayoutPoints();

    const dirDef = DICE_THROW_DIRS.find(x => x.id === tc.throw_dir) || DICE_THROW_DIRS[0];
    const sx = W * ((dirDef.s1[0] + dirDef.s2[0]) * 0.5);
    const sy = H * ((dirDef.s1[1] + dirDef.s2[1]) * 0.5);
    const ctrlX = (sx + lx) * 0.5;
    const ctrlY = Math.min(sy, ly) - 55 * S;

    ctx.save();
    // 1) Mũi tên đường bay cong nét đứt từ hướng tung -> điểm rơi chung
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -(ts * 0.035);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.92)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(ctrlX, ctrlY, lx, ly);
    ctx.stroke();
    ctx.setLineDash([]);

    // Điểm xuất phát
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.font = "700 11px 'Signika', sans-serif";
    ctx.textAlign = sx > W * 0.5 ? "right" : "left";
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText(`Hướng: ${dirDef.label}`, sx + (sx > W * 0.5 ? -10 : 10), sy + 4);

    // Đường nối mảnh từ tâm chung tới V1 & V2
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx, ly); ctx.lineTo(v1x, v1y);
    ctx.moveTo(lx, ly); ctx.lineTo(v2x, v2y);
    ctx.stroke();

    // 2) Vẽ trực tiếp 2 viên xúc xắc 3D đúng kích thước thật (dice_scale) tại V1 & V2 để căn chỉnh siêu trực quan!
    const diceScale = Math.max(0.65, Math.min(1.6, Number(tc.dice_scale ?? 1.0)));
    const previewR = Math.max(17, Math.min(23, Math.round(Math.min(W, H) * 0.034))) * diceScale;
    const drawDieHandle = (x, y, tag, strokeCol, active, faceRx, faceRy, isoRx, isoRy, isoRz) => {
      ctx.save();
      ctx.globalAlpha = active ? 0.96 : 0.85;
      dummy._drawRounded3DDie(ctx, x, y, previewR, { faceRx, faceRy, isoRx, isoRy, isoRz, curSpinX: 0, curSpinY: 0, curSpinZ: 0 });
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = active ? 2.6 : 1.6;
      ctx.setLineDash(active ? [] : [4, 3]);
      ctx.beginPath(); ctx.arc(x, y, previewR * 1.38, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Badge V1 / V2 nhỏ phía trên
      ctx.fillStyle = "rgba(6, 14, 28, 0.85)";
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - 13, y - previewR * 1.38 - 17, 26, 16, 4);
      else ctx.rect(x - 13, y - previewR * 1.38 - 17, 26, 16);
      ctx.fill(); ctx.stroke();
      ctx.font = "700 10.5px 'Signika', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = strokeCol;
      ctx.fillText(tag, x, y - previewR * 1.38 - 9);
      ctx.restore();
    };
    drawDieHandle(v1x, v1y, "V1", "#fde047", dragMode === "v1", Math.PI, 0, 0.92, 0.34, -0.22);
    drawDieHandle(v2x, v2y, "V2", "#38bdf8", dragMode === "v2", 0, 0, 0.90, 0.26, -0.16);

    // 3) Tâm chung (+) để kéo cả 2 viên cùng lúc
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(lx - 11, ly); ctx.lineTo(lx + 11, ly);
    ctx.moveTo(lx, ly - 11); ctx.lineTo(lx, ly + 11);
    ctx.stroke();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();

    // Nhãn hướng dẫn ngắn gọn góc trên trái
    const coordLabel = `Kéo V1 / V2 để chỉnh từng viên • Kéo nền/tâm (+) để dời cả 2 viên`;
    ctx.font = "700 11.5px 'Signika', sans-serif";
    const tw = ctx.measureText(coordLabel).width + 18;
    ctx.fillStyle = "rgba(6, 14, 28, 0.86)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(10, 10, tw, 24, 6); else ctx.rect(10, 10, tw, 24);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(coordLabel, 19, 22);
    ctx.restore();
  }

  function loop(ts) {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    ctx.clearRect(0, 0, W, H);

    // Chế độ chỉnh điểm rơi trên bản đồ -> hiển thị map sáng rõ + tâm ngắm & mũi tên đường bay
    if (editPlacement && (dummy._phase === "ready" || dummy._phase === "charging")) {
      drawPlacementOverlay(ts);
      return;
    }

    // Nền tối dịu giống trong trận khi hiện nút
    const targetDim = (dummy._phase === "ready" || dummy._phase === "charging") ? 0.36 : 0;
    dummy._dimAlpha += (targetDim - dummy._dimAlpha) * Math.min(1, dt * 8);
    if (dummy._dimAlpha > 0.005) {
      ctx.fillStyle = `rgba(6, 12, 24, ${dummy._dimAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (dummy._phase === "ready" || dummy._phase === "charging") {
      const targetPush = dummy._phase === "charging" ? 0 : 1;
      dummy._pushAnim += (targetPush - dummy._pushAnim) * Math.min(1, dt * 18);
      if (dummy._phase === "charging") {
        dummy.chargeLevel += dummy.chargeDir * dt * 1.35;
        if (dummy.chargeLevel >= 1) { dummy.chargeLevel = 1; dummy.chargeDir = -1; }
        if (dummy.chargeLevel <= 0.06) { dummy.chargeLevel = 0.06; dummy.chargeDir = 1; }
      } else {
        dummy.chargeLevel += (0.62 - dummy.chargeLevel) * Math.min(1, dt * 4);
      }

      const diceScale = Math.max(0.65, Math.min(1.6, Number(dummy.themeConfig?.dice_scale ?? 1.0)));
      const idleR = Math.max(18, Math.min(26, Math.round(Math.min(W, H) * 0.056))) * diceScale;
      const dLeft = { faceRx: 0, faceRy: 0, isoRx: 0.72, isoRy: 0.45, isoRz: -0.15, curSpinX: Math.sin(ts * 0.0012) * 0.25, curSpinY: ts * 0.0007, curSpinZ: 0 };
      const dRight = { faceRx: Math.PI / 2, faceRy: 0, isoRx: 0.72, isoRy: -0.45, isoRz: 0.15, curSpinX: Math.cos(ts * 0.0012) * 0.25, curSpinY: -ts * 0.0007, curSpinZ: 0 };
      dummy._drawRounded3DDie(ctx, W * 0.20, H * 0.56, idleR, dLeft);
      dummy._drawRounded3DDie(ctx, W * 0.80, H * 0.56, idleR, dRight);

      dummy._drawArcadeButtonAndArc(ctx, W * 0.5, H * 0.58);
      return;
    }

    dummy._ctx = ctx;
    dummy._update(ts, dt * 1000);
    if (dummy._phase === "idle") {
      dummy._phase = "ready";
      dummy._btnAlpha = 1;
      dummy._pushAnim = 1;
      dummy.chargeLevel = 0.62;
    }
  }

  resize(canvas.clientWidth || 720, canvas.clientHeight || 405);
  rafId = requestAnimationFrame(loop);

  return {
    resize,
    setConfig(cfg) {
      dummy.applyDiceConfig(cfg);
    },
    setEditPlacement(on) {
      editPlacement = Boolean(on);
      canvas.style.cursor = editPlacement ? "crosshair" : "pointer";
    },
    testRoll,
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    },
  };
}

