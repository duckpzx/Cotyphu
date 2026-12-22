// =============================================================================
// src/scenes/components/dice/diceStudioPreview.js — Admin Studio 3D Dice Live Preview
// =============================================================================
import {
  DICE_SKINS,
  DICE_THROW_DIRS,
  DEFAULT_DICE_CONFIG,
} from "./dicePresetsAndMath.js";

export function createDiceStudioPreviewFactory(PowerDiceSystem) {
  return function createDiceStudioPreview(canvas, initialConfig = {}, { onPickLanding = null } = {}) {
    const ctx = canvas.getContext("2d");
    const dummy = new PowerDiceSystem(null);
    dummy.applyDiceConfig({ ...DEFAULT_DICE_CONFIG, ...initialConfig });
    dummy._btnAlpha = 1;
    dummy._pushAnim = 1;
    dummy._phase = "ready";

    let W = 720;
    let H = 405;
    let rafId = null;
    let resizeObs = null;
    let destroyed = false;
    let holding = false;
    let editPlacement = false;
    let dragMode = null; // "center" | "v1" | "v2" | null
    let hoverHandle = null; // "center" | "v1" | "v2" | "button" | null
    let lastTs = performance.now();

    function resize(w, h) {
      W = Math.max(320, Math.round(w || 720));
      H = Math.max(180, Math.round(h || 405));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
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
      const diceScale = Math.max(0.65, Math.min(1.6, Number(tc.dice_scale ?? 1.0)));
      const previewR = Math.max(17, Math.min(23, Math.round(Math.min(W, H) * 0.034))) * diceScale;
      return {
        S,
        lx,
        ly,
        previewR,
        diceScale,
        v1x: lx + d1dx * S,
        v1y: ly + d1dy * S,
        v2x: lx + d2dx * S,
        v2y: ly + d2dy * S,
      };
    }

    function getPointerPos(e) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        px: (e.clientX - rect.left) * (W / rect.width),
        py: (e.clientY - rect.top) * (H / rect.height),
      };
    }

    function hitTestHandle(px, py) {
      if (editPlacement) {
        const { lx, ly, v1x, v1y, v2x, v2y, previewR } = getLayoutPoints();
        const dieHit = Math.max(28, previewR * 1.48);
        const d1 = Math.hypot(px - v1x, py - v1y);
        const d2 = Math.hypot(px - v2x, py - v2y);
        const dc = Math.hypot(px - lx, py - ly);
        if (d1 <= dieHit && d1 <= d2) return "v1";
        if (d2 <= dieHit) return "v2";
        if (dc <= 20) return "center";
        return "center";
      }
      const btnDist = Math.hypot(px - W * 0.5, py - H * 0.50);
      return btnDist <= Math.max(56, Math.min(W, H) * 0.16) ? "button" : null;
    }

    function updateCursor() {
      if (dragMode) {
        canvas.style.cursor = "grabbing";
        return;
      }
      if (editPlacement) {
        canvas.style.cursor = (hoverHandle === "v1" || hoverHandle === "v2") ? "grab" : "crosshair";
      } else {
        canvas.style.cursor = hoverHandle === "button" ? "pointer" : "default";
      }
    }

    function updateDragFromEvent(e) {
      const pt = getPointerPos(e);
      if (!pt) return;
      const { px, py } = pt;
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
      const pt = getPointerPos(e);
      if (!pt) return;
      if (editPlacement && (dummy._phase === "ready" || dummy._phase === "charging")) {
        dragMode = hitTestHandle(pt.px, pt.py);
        hoverHandle = dragMode;
        updateCursor();
        updateDragFromEvent(e);
        return;
      }
      if (!editPlacement && dummy._phase === "ready") {
        holding = true;
        dummy._phase = "charging";
        dummy.chargeLevel = 0.08;
        dummy.chargeDir = 1;
      }
    };

    const onMove = (e) => {
      if (editPlacement && dragMode) {
        updateDragFromEvent(e);
        return;
      }
      const pt = getPointerPos(e);
      if (!pt) return;
      if (pt.px < 0 || pt.px > W || pt.py < 0 || pt.py > H) {
        hoverHandle = null;
        dummy._btnHover = false;
        return;
      }
      hoverHandle = hitTestHandle(pt.px, pt.py);
      dummy._btnHover = !editPlacement && hoverHandle === "button";
      updateCursor();
    };

    const onUp = () => {
      if (dragMode) {
        dragMode = null;
        updateCursor();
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

    function drawArrowCurve(sx, sy, tx, ty, ctrlX, ctrlY, color, ts, dashPhase = 0) {
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -(ts * 0.036 + dashPhase);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      // Mũi tên hướng tiếp tuyến tại điểm gần đích (t = 0.88)
      const t = 0.88;
      const u = 1 - t;
      const ax = u * u * sx + 2 * u * t * ctrlX + t * t * tx;
      const ay = u * u * sy + 2 * u * t * ctrlY + t * t * ty;
      const dx = 2 * u * (ctrlX - sx) + 2 * t * (tx - ctrlX);
      const dy = 2 * u * (ctrlY - sy) + 2 * t * (ty - ctrlY);
      const ang = Math.atan2(dy, dx);
      const headLen = 9;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ax + Math.cos(ang) * 4, ay + Math.sin(ang) * 4);
      ctx.lineTo(ax - Math.cos(ang - 0.5) * headLen, ay - Math.sin(ang - 0.5) * headLen);
      ctx.lineTo(ax - Math.cos(ang + 0.5) * headLen, ay - Math.sin(ang + 0.5) * headLen);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawPlacementOverlay(ts) {
      const tc = dummy.themeConfig || DEFAULT_DICE_CONFIG;
      const { S, lx, ly, v1x, v1y, v2x, v2y, previewR } = getLayoutPoints();

      const dirDef = DICE_THROW_DIRS.find(x => x.id === tc.throw_dir) || DICE_THROW_DIRS[0];
      const s1x = W * dirDef.s1[0];
      const s1y = H * dirDef.s1[1];
      const s2x = W * dirDef.s2[0];
      const s2y = H * dirDef.s2[1];
      const sx = (s1x + s2x) * 0.5;
      const sy = (s1y + s2y) * 0.5;

      ctx.save();

      // 1) Khung vùng rơi an toàn (18%–82% X, 22%–78% Y) giúp Admin thấy rõ giới hạn hợp lệ
      const safeX = W * 0.18;
      const safeY = H * 0.22;
      const safeW = W * 0.64;
      const safeH = H * 0.56;
      ctx.save();
      ctx.fillStyle = "rgba(8, 24, 48, 0.14)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.36)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(safeX, safeY, safeW, safeH, 10);
      else ctx.rect(safeX, safeY, safeW, safeH);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2) Quỹ đạo bay cong cho cả V1 (vàng) & V2 (cyan) từ hướng tung đã chọn
      const ctrl1X = (s1x + v1x) * 0.5;
      const ctrl1Y = Math.min(s1y, v1y) - 54 * S;
      const ctrl2X = (s2x + v2x) * 0.5;
      const ctrl2Y = Math.min(s2y, v2y) - 44 * S;
      drawArrowCurve(s1x, s1y, v1x, v1y, ctrl1X, ctrl1Y, "rgba(253, 224, 71, 0.85)", ts, 0);
      drawArrowCurve(s2x, s2y, v2x, v2y, ctrl2X, ctrl2Y, "rgba(56, 189, 248, 0.90)", ts, 10);

      // Điểm xuất phát & nhãn hướng tung (luôn kẹp gọn trong khung canvas)
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(sx, sy, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const dirTag = `Hướng: ${dirDef.label}`;
      ctx.font = "700 11px Signika, 'Segoe UI', sans-serif";
      const dirTw = ctx.measureText(dirTag).width + 16;
      const tagX = Math.max(10, Math.min(W - dirTw - 10, sx - dirTw / 2));
      const tagY = Math.max(40, Math.min(H - 30, sy + (sy > H * 0.5 ? -28 : 14)));
      ctx.fillStyle = "rgba(6, 18, 36, 0.88)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(tagX, tagY, dirTw, 22, 6);
      else ctx.rect(tagX, tagY, dirTw, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(dirTag, tagX + dirTw / 2, tagY + 11);

      // 3) Xem trước vị trí Quả cầu Tổng Điểm (giúp Admin canh không bị che HUD trên cùng)
      const orbX = W * Math.max(0.22, Math.min(0.78, Number(tc.land_x ?? 0.508)));
      const orbY = Math.max(58 * S, ly - 115 * S);
      const orbR = 24 * S;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.34)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(orbX, orbY + orbR);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.globalAlpha = 0.68;
      const og = ctx.createRadialGradient(orbX - 5 * S, orbY - 7 * S, 2, orbX, orbY, orbR * 1.15);
      og.addColorStop(0, "#ffffff");
      og.addColorStop(0.7, "#dbe4ef");
      og.addColorStop(1, "#94a3b8");
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = `700 ${Math.round(20 * S)}px Signika, sans-serif`;
      ctx.fillStyle = "#1e293b";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("11", orbX, orbY + 1);
      ctx.font = `700 ${Math.max(9.5, Math.round(10 * S))}px Signika, sans-serif`;
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText("Tổng điểm", orbX, orbY - orbR - 8);
      ctx.restore();

      // Đường nối mảnh từ tâm chung tới V1 & V2
      ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(lx, ly); ctx.lineTo(v1x, v1y);
      ctx.moveTo(lx, ly); ctx.lineTo(v2x, v2y);
      ctx.stroke();

      // 4) Vẽ 2 viên xúc xắc 3D đúng kích thước thật (dice_scale) + bóng đất + vòng kéo V1/V2
      const drawDieHandle = (x, y, tag, strokeCol, isActive, isHover, faceRx, faceRy, isoRx, isoRy, isoRz) => {
        // Bóng đổ tiếp đất thật giống trong trận
        ctx.save();
        ctx.fillStyle = "rgba(4, 10, 22, 0.48)";
        ctx.beginPath();
        ctx.ellipse(x + 3, y + previewR * 1.18, previewR * 1.28, previewR * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = isActive || isHover ? 1 : 0.92;
        dummy._drawRounded3DDie(ctx, x, y, previewR, {
          faceRx, faceRy, isoRx, isoRy, isoRz, curSpinX: 0, curSpinY: 0, curSpinZ: 0,
        });
        ctx.restore();

        ctx.save();
        const ringR = previewR * 1.44;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = isActive ? 2.8 : (isHover ? 2.2 : 1.6);
        if (isActive || isHover) {
          ctx.shadowColor = strokeCol;
          ctx.shadowBlur = 10;
        }
        ctx.setLineDash(isActive || isHover ? [] : [5, 3]);
        ctx.beginPath(); ctx.arc(x, y, ringR, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;

        // Nhãn V1 / V2 phía trên viên xúc xắc
        const bx = x - 14;
        const by = y - ringR - 18;
        ctx.fillStyle = "rgba(6, 16, 34, 0.90)";
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, 28, 17, 5);
        else ctx.rect(bx, by, 28, 17);
        ctx.fill();
        ctx.stroke();
        ctx.font = "700 10.5px Signika, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = strokeCol;
        ctx.fillText(tag, x, by + 8.5);
        ctx.restore();
      };

      drawDieHandle(v1x, v1y, "V1", "#fde047", dragMode === "v1", hoverHandle === "v1", Math.PI, 0, 0.92, 0.34, -0.22);
      drawDieHandle(v2x, v2y, "V2", "#38bdf8", dragMode === "v2", hoverHandle === "v2", -Math.PI / 2, 0, 0.90, 0.26, -0.16);

      // 5) Tâm chung (+) để kéo cả 2 viên cùng lúc
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 12, ly); ctx.lineTo(lx + 12, ly);
      ctx.moveTo(lx, ly - 12); ctx.lineTo(lx, ly + 12);
      ctx.stroke();
      ctx.fillStyle = dragMode === "center" ? "#fde047" : "#22c55e";
      ctx.beginPath(); ctx.arc(lx, ly, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#052e16";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // 6) Hướng dẫn thao tác góc trên trái
      const coordLabel = "Kéo V1 / V2 chỉnh từng viên • Kéo tâm (+) hoặc vùng map để dời cả 2 viên";
      ctx.font = "700 11.5px Signika, 'Segoe UI', sans-serif";
      const tw = Math.min(W - 20, ctx.measureText(coordLabel).width + 20);
      ctx.fillStyle = "rgba(6, 16, 34, 0.88)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(10, 10, tw, 24, 6);
      else ctx.rect(10, 10, tw, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(coordLabel, 20, 22);

      ctx.restore();
    }

    function drawStylePreviewHint() {
      const hint = dummy._phase === "charging"
        ? `Đang tụ lực: ${Math.round((dummy.chargeLevel || 0) * 100)}% — Thả chuột để tung!`
        : "Nhấn giữ nút giữa để tụ lực & tung thử — hoặc chuyển sang Chỉnh Vị Trí Trên Map";
      ctx.save();
      ctx.font = "700 11.5px Signika, 'Segoe UI', sans-serif";
      const tw = Math.min(W - 24, ctx.measureText(hint).width + 24);
      const bx = (W - tw) / 2;
      const by = H - 34;
      ctx.fillStyle = "rgba(6, 16, 34, 0.84)";
      ctx.strokeStyle = dummy._phase === "charging" ? "rgba(250, 204, 21, 0.78)" : "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, tw, 24, 12);
      else ctx.rect(bx, by, tw, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = dummy._phase === "charging" ? "#fef08a" : "#e0f2fe";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hint, W / 2, by + 12);
      ctx.restore();
    }

    function loop(ts) {
      if (destroyed) return;
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      try {
        ctx.clearRect(0, 0, W, H);

        // Chế độ chỉnh vị trí & hướng tung trên map -> map sáng rõ + tâm ngắm + 2 viên V1/V2 kéo thả
        if (editPlacement && (dummy._phase === "ready" || dummy._phase === "charging")) {
          drawPlacementOverlay(ts);
          return;
        }

        // Chế độ xem phong cách 3D -> nền tối dịu giống trong trận + nút tung giữa bàn + 2 viên xoay 3D
        const targetDim = (dummy._phase === "ready" || dummy._phase === "charging") ? 0.40 : 0;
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
            dummy.chargeLevel += (0.66 - dummy.chargeLevel) * Math.min(1, dt * 4);
          }

          const diceScale = Math.max(0.65, Math.min(1.6, Number(dummy.themeConfig?.dice_scale ?? 1.0)));
          const idleR = Math.max(18, Math.min(25, Math.round(Math.min(W, H) * 0.052))) * diceScale;
          const dLeft = { faceRx: 0, faceRy: 0, isoRx: 0.72, isoRy: 0.45, isoRz: -0.15, curSpinX: Math.sin(ts * 0.0012) * 0.28, curSpinY: ts * 0.0008, curSpinZ: 0 };
          const dRight = { faceRx: Math.PI / 2, faceRy: 0, isoRx: 0.72, isoRy: -0.45, isoRz: 0.15, curSpinX: Math.cos(ts * 0.0012) * 0.28, curSpinY: -ts * 0.0008, curSpinZ: 0 };
          dummy._drawRounded3DDie(ctx, W * 0.21, H * 0.50, idleR, dLeft);
          dummy._drawRounded3DDie(ctx, W * 0.79, H * 0.50, idleR, dRight);

          // Khớp đúng tọa độ trung tâm (0.50, 0.50) như trong PowerDiceSystem
          dummy._drawArcadeButtonAndArc(ctx, W * 0.5, H * 0.50);
          drawStylePreviewHint();
          return;
        }

        // Pha đang bay / nảy / hiển thị tổng điểm: dùng chung chính xác engine của game thật!
        dummy._ctx = ctx;
        dummy._update(ts, dt * 1000);
        if (dummy._phase === "idle") {
          dummy._phase = "ready";
          dummy._btnAlpha = 1;
          dummy._pushAnim = 1;
          dummy.chargeLevel = 0.66;
        }
      } catch (err) {
        console.error("DiceStudioPreview loop error:", err);
      }
    }

    const syncToHost = () => {
      const host = canvas.parentElement || canvas;
      const rect = host.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        resize(rect.width, rect.height);
      }
    };

    syncToHost();
    if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
      resizeObs = new ResizeObserver(() => syncToHost());
      resizeObs.observe(canvas.parentElement);
    }
    window.addEventListener("resize", syncToHost);

    rafId = requestAnimationFrame(loop);

    return {
      resize,
      setConfig(cfg) {
        dummy.applyDiceConfig(cfg);
      },
      setMode(mode) {
        editPlacement = mode === "placement";
        dragMode = null;
        holding = false;
        if (dummy._phase === "charging") dummy._phase = "ready";
        updateCursor();
      },
      setEditPlacement(on) {
        editPlacement = Boolean(on);
        dragMode = null;
        holding = false;
        if (dummy._phase === "charging") dummy._phase = "ready";
        updateCursor();
      },
      getMode() {
        return editPlacement ? "placement" : "style";
      },
      testRoll,
      destroy() {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (resizeObs) {
          try { resizeObs.disconnect(); } catch {}
          resizeObs = null;
        }
        window.removeEventListener("resize", syncToHost);
        canvas.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      },
    };
  };
}
