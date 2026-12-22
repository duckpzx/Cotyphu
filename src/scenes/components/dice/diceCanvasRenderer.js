// =============================================================================
// src/scenes/components/dice/diceCanvasRenderer.js — 3D Marble Dice & Arcade Gauge Renderer
// =============================================================================
import {
  DICE_SKINS,
  DEFAULT_DICE_CONFIG,
  CORE_VERTS,
  CUBE_FACES,
  rotPoint,
  convexHull,
  darkenHex,
  resolveDiceSkinPalette,
} from "./dicePresetsAndMath.js";

export const diceCanvasRendererMethods = {
  _renderDiceScene(ctx, dt) {
    const diceScale = Math.max(0.65, Math.min(1.6, Number(this.themeConfig?.dice_scale ?? 1.0)));
    const baseRadius = Math.max(17, Math.min(23, Math.round(Math.min(this._cw, this._ch) * 0.034))) * diceScale;

    // 1) Bóng đổ 2 lớp rõ nét dưới chân xúc xắc (bóng lan mềm + bóng tiếp xúc đậm ghim xuống mặt đất)
    for (const d of this._dice) {
      if (d.delay > 0) continue;
      const hf = Math.min(1, d.z / 170);
      const sx = d.x + 5 + hf * 18;
      const sy = d.y + baseRadius * 1.24;
      const outerRx = baseRadius * 1.68 * (1 - hf * 0.28);
      const outerRy = baseRadius * 0.62 * (1 - hf * 0.28);

      // Lớp bóng lan mềm (radial gradient)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, outerRy / outerRx);
      const shGrad = ctx.createRadialGradient(0, 0, outerRx * 0.12, 0, 0, outerRx);
      shGrad.addColorStop(0, `rgba(10, 14, 28, ${(0.62 * (1 - hf * 0.58)).toFixed(2)})`);
      shGrad.addColorStop(0.62, `rgba(10, 14, 28, ${(0.34 * (1 - hf * 0.62)).toFixed(2)})`);
      shGrad.addColorStop(1, "rgba(10, 14, 28, 0)");
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.arc(0, 0, outerRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Lớp bóng tiếp xúc (contact ambient occlusion) đậm ngay sát đáy khi gần mặt đất
      if (hf < 0.35) {
        const contactAlpha = (1 - hf / 0.35) * 0.52;
        ctx.save();
        ctx.fillStyle = `rgba(6, 8, 18, ${contactAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(d.x + 2, sy - 1, baseRadius * 1.08, baseRadius * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2) Vòng sóng chạm đất
    for (let i = this._rings.length - 1; i >= 0; i--) {
      const r = this._rings[i];
      r.life -= dt * 2.2;
      if (r.life <= 0) { this._rings.splice(i, 1); continue; }
      const curR = r.r + (r.maxR - r.r) * (1 - r.life);
      ctx.save();
      ctx.strokeStyle = `${r.color}${(r.life * 0.88).toFixed(2)})`;
      ctx.lineWidth = (r.lw || 2.8) * (0.5 + r.life * 0.5);
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, curR, curR * 0.40, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2.5) Bụi / tuyết bung ra khi chạm đất
    for (let i = this._dust.length - 1; i >= 0; i--) {
      const du = this._dust[i];
      du.x += du.vx * dt;
      du.y += du.vy * dt;
      du.vx *= 0.94;
      du.vy *= 0.94;
      du.r += du.grow * dt;
      du.life -= du.decay * dt;
      if (du.life <= 0) { this._dust.splice(i, 1); continue; }
      ctx.save();
      const dg = ctx.createRadialGradient(du.x, du.y, 0, du.x, du.y, du.r);
      dg.addColorStop(0, `rgba(255, 252, 240, ${(du.life * 0.62).toFixed(2)})`);
      dg.addColorStop(1, "rgba(255, 252, 240, 0)");
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(du.x, du.y, du.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3) 2 khối xúc xắc 3D bo tròn (sort theo Y để viên gần hơn luôn đè lên trên tự nhiên)
    const sorted = this._dice.filter(d => d.delay <= 0).sort((a, b) => a.y - b.y);
    for (const d of sorted) {
      const airScale = 1 + (d.z / 200) * 0.36;
      const rxScale = 1 + (1 - d.scaleSquash) * 0.42;
      const ryScale = d.scaleSquash;
      ctx.save();
      ctx.translate(d.x, d.y - d.z);
      ctx.scale(rxScale, ryScale);
      this._drawRounded3DDie(ctx, 0, 0, baseRadius * airScale, d);
      ctx.restore();
    }

    // 4) Tia bụi / ánh sáng văng khi tiếp đất
    for (let i = this._sparks.length - 1; i >= 0; i--) {
      const sp = this._sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 155 * dt;
      sp.life -= dt * 2.3;
      if (sp.life <= 0) { this._sparks.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = sp.life * this._diceAlpha;
      ctx.fillStyle = sp.color;
      ctx.shadowColor = sp.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5) Quả cầu trắng bóng 3D hiện tổng điểm + chữ "THÊM LƯỢT" vàng nổi (mẫu CPVM)
    if ((this._phase === "settled" || this._phase === "fadeout") && this._resultData && this._orbPop > 0.01) {
      const t = Math.min(1, this._orbPop);
      const c1 = 1.70158, c3 = c1 + 1;
      const popScale = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      const S = Math.max(0.75, Math.min(1.18, Math.min(this._cw / 1128, this._ch / 636)));
      const tcOrb = this.themeConfig || DEFAULT_DICE_CONFIG;
      const cx = this._cw * Math.max(0.22, Math.min(0.78, Number(tcOrb.land_x ?? 0.508)));
      const orbY = Math.max(58 * S, this._ch * Math.max(0.22, Math.min(0.78, Number(tcOrb.land_y ?? 0.435))) - 115 * S);
      const orbR = 38 * S;

      ctx.save();
      ctx.globalAlpha = Math.min(1, this._orbPop * 2.5) * this._diceAlpha;
      ctx.translate(cx, orbY);
      ctx.scale(popScale, popScale);

      // Bóng mềm dưới quả cầu trắng
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
      ctx.shadowBlur = 14 * S;
      ctx.shadowOffsetY = 5 * S;
      const orbG = ctx.createRadialGradient(-10 * S, -14 * S, 4 * S, 0, 4 * S, orbR * 1.15);
      orbG.addColorStop(0,    "#ffffff");
      orbG.addColorStop(0.55, "#f4f6f9");
      orbG.addColorStop(0.86, "#d4dce6");
      orbG.addColorStop(1,    "#9aa6b5");
      ctx.fillStyle = orbG;
      ctx.beginPath(); ctx.arc(0, 0, orbR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Viền xám bạc mảnh
      ctx.strokeStyle = "rgba(130, 145, 165, 0.78)";
      ctx.lineWidth = 2 * S;
      ctx.beginPath(); ctx.arc(0, 0, orbR, 0, Math.PI * 2); ctx.stroke();

      // Vệt bóng kính cong trắng ở nửa trên quả cầu
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, orbR - 2 * S, 0, Math.PI * 2); ctx.clip();
      const gl = ctx.createRadialGradient(-6 * S, -orbR * 0.7, 2 * S, 0, -orbR * 0.2, orbR * 0.9);
      gl.addColorStop(0, "rgba(255,255,255,0.92)");
      gl.addColorStop(0.5, "rgba(255,255,255,0.35)");
      gl.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.ellipse(0, -orbR * 0.36, orbR * 0.88, orbR * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Số tổng điểm xám than đậm sắc nét
      ctx.font = `700 ${Math.round(42 * S)}px Signika, 'Segoe UI', Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#262b33";
      ctx.fillText(String(this._resultData.total), 0, 2 * S);
      ctx.restore();

      // Chữ "THÊM LƯỢT" vàng kem nổi 3D khi ra Đôi
      if (this._isDouble) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this._orbPop * 2.2) * this._diceAlpha;
        ctx.translate(cx, orbY + 56 * S);
        ctx.scale(popScale, popScale);
        ctx.transform(1, 0, -0.10, 1, 0, 0);

        ctx.font = `700 ${Math.round(40 * S)}px Signika, 'Segoe UI', Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";

        ctx.lineWidth = 10 * S;
        ctx.strokeStyle = "rgba(62, 34, 0, 0.85)";
        ctx.strokeText("THÊM LƯỢT", 0, 3 * S);

        ctx.lineWidth = 7 * S;
        ctx.strokeStyle = "#7a4a00";
        ctx.strokeText("THÊM LƯỢT", 0, 0);

        const tg = ctx.createLinearGradient(0, -22 * S, 0, 20 * S);
        tg.addColorStop(0,    "#ffffff");
        tg.addColorStop(0.32, "#fff7a8");
        tg.addColorStop(0.68, "#ffd426");
        tg.addColorStop(1,    "#f59e0b");
        ctx.fillStyle = tg;
        ctx.fillText("THÊM LƯỢT", 0, 0);
        ctx.restore();
      }
    }
  },

  _drawRounded3DDie(ctx, cx, cy, radius, d) {
    const s = this._skinPalette || DICE_SKINS[this.skinKey] || DICE_SKINS.ruby;
    const fov = 5.4;
    const coreR = radius * 0.78;
    const bevelW = radius * 0.48;

    // Xoay 2 bước: (1) Đưa mặt kết quả về +Z -> (2) Xoay lăn + nghiêng góc nhìn Isometric từ trên xuống
    const transformVert = (v) => {
      const aligned = rotPoint(v, d.faceRx, d.faceRy, 0);
      return rotPoint(aligned, d.isoRx + d.curSpinX, d.isoRy + d.curSpinY, d.isoRz + d.curSpinZ);
    };

    const project = (v, rad) => {
      const [x, y, z] = transformVert(v);
      const persp = fov / (fov - z * 0.4);
      return [cx + x * rad * persp, cy + y * rad * persp, z];
    };

    const hullPts = convexHull(CORE_VERTS.map(v => project(v, coreR)));
    const traceHull = () => {
      ctx.beginPath();
      hullPts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
      ctx.closePath();
    };

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    traceHull();
    ctx.strokeStyle = s.outline;
    ctx.lineWidth = bevelW + 3.6;
    ctx.stroke();

    const bodyGrad = ctx.createRadialGradient(
      cx - radius * 0.35, cy - radius * 0.42, radius * 0.1,
      cx, cy, radius * 1.35
    );
    bodyGrad.addColorStop(0, s.bodyLight);
    bodyGrad.addColorStop(0.52, s.bodyMid);
    bodyGrad.addColorStop(1, s.bodyDark);
    traceHull();
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = bodyGrad;
    ctx.lineWidth = bevelW;
    ctx.stroke();
    ctx.restore();

    const facesToDraw = [];
    for (const f of CUBE_FACES) {
      const tv = f.verts.map(v => transformVert(v));
      const ux = tv[1][0] - tv[0][0], uy = tv[1][1] - tv[0][1], uz = tv[1][2] - tv[0][2];
      const vx = tv[3][0] - tv[0][0], vy = tv[3][1] - tv[0][1], vz = tv[3][2] - tv[0][2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      if (nz <= 0.06) continue;

      const avgZ = (tv[0][2] + tv[1][2] + tv[2][2] + tv[3][2]) * 0.25;
      const faceR = radius * 0.88;
      const pts = tv.map(([x, y, z]) => {
        const persp = fov / (fov - z * 0.4);
        return [cx + x * faceR * persp, cy + y * faceR * persp];
      });
      const len = Math.hypot(nx, ny, nz) || 1;
      const light = Math.max(0.48, Math.min(1.12, (nx * -0.3 + ny * -0.45 + nz * 0.84) / len + 0.18));
      facesToDraw.push({ num: f.num, pts, avgZ, light });
    }

    facesToDraw.sort((a, b) => a.avgZ - b.avgZ);

    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (const face of facesToDraw) {
      const [p0, p1, p2, p3] = face.pts;
      const tex = this._faceTex[face.num];

      const traceRoundedQuad = () => {
        const pts = [p0, p1, p2, p3];
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const prev = pts[(i + 3) % 4];
          const curr = pts[i];
          const next = pts[(i + 1) % 4];
          const a = lerp(curr, prev, 0.22);
          const b = lerp(curr, next, 0.22);
          if (i === 0) ctx.moveTo(a[0], a[1]); else ctx.lineTo(a[0], a[1]);
          ctx.quadraticCurveTo(curr[0], curr[1], b[0], b[1]);
        }
        ctx.closePath();
      };

      ctx.save();
      traceRoundedQuad();
      ctx.clip();
      ctx.transform(
        (p1[0] - p0[0]) / 128, (p1[1] - p0[1]) / 128,
        (p3[0] - p0[0]) / 128, (p3[1] - p0[1]) / 128,
        p0[0], p0[1]
      );
      ctx.drawImage(tex, 0, 0);
      ctx.restore();

      if (face.light < 0.96) {
        ctx.save();
        traceRoundedQuad();
        ctx.fillStyle = `rgba(10, 12, 24, ${(1 - face.light) * 0.45})`;
        ctx.fill();
        ctx.restore();
      }
      if (face.light > 0.85) {
        ctx.save();
        traceRoundedQuad();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }
  },

  _drawArcadeButtonAndArc(ctx, bx, by) {
    const S = Math.max(0.72, Math.min(1.18, Math.min(this._cw / 1128, this._ch / 636)));
    const isPressed = this._phase === "charging";
    const pushDepth = (2.2 + this._pushAnim * 10.8) * S;
    const shakeX = isPressed ? (Math.random() - 0.5) * this.chargeLevel * 2.2 * S : 0;
    const shakeY = isPressed ? (Math.random() - 0.5) * this.chargeLevel * 2.2 * S : 0;

    const traceCurvedCapsule = (cx, cy, radius, halfThick, a0, a1) => {
      const rOut = radius + halfThick;
      const rIn  = radius - halfThick;
      const c0x = cx + Math.cos(a0) * radius;
      const c0y = cy + Math.sin(a0) * radius;
      const c1x = cx + Math.cos(a1) * radius;
      const c1y = cy + Math.sin(a1) * radius;
      ctx.beginPath();
      ctx.arc(cx, cy, rOut, a0, a1, false);
      ctx.arc(c1x, c1y, halfThick, a1, a1 + Math.PI, false);
      ctx.arc(cx, cy, rIn, a1, a0, true);
      ctx.arc(c0x, c0y, halfThick, a0 + Math.PI, a0, false);
      ctx.closePath();
    };

    const traceRoundedPoly = (pts, cornerRatio = 0.24) => {
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const prev = pts[(i + pts.length - 1) % pts.length];
        const curr = pts[i];
        const next = pts[(i + 1) % pts.length];
        const pA = lerp(curr, prev, cornerRatio);
        const pB = lerp(curr, next, cornerRatio);
        if (i === 0) ctx.moveTo(pA[0], pA[1]); else ctx.lineTo(pA[0], pA[1]);
        ctx.quadraticCurveTo(curr[0], curr[1], pB[0], pB[1]);
      }
      ctx.closePath();
    };

    // ── 1) THANH TỤ LỰC KÍNH TỐI BÁN TRONG SUỐT (KHÔNG ĐƯỜNG KẺ GIỮA) ──
    const arcCy = by + 6 * S;
    const arcR = 94 * S;
    const halfT = 10.5 * S;
    const startA = Math.PI * 1.18;
    const endA = Math.PI * 1.82;

    ctx.save();
    traceCurvedCapsule(bx, arcCy, arcR, halfT, startA, endA);
    ctx.fillStyle = "rgba(15, 25, 30, 0.45)";
    ctx.fill();

    ctx.save();
    ctx.clip();
    traceCurvedCapsule(bx, arcCy + 1.8 * S, arcR, halfT, startA, endA);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
    ctx.lineWidth = 2.5 * S;
    ctx.stroke();

    const tc = this.themeConfig || DEFAULT_DICE_CONFIG;
    const nowMs = performance.now();
    const fillEnd = startA + (endA - startA) * this.chargeLevel;
    const drawFourPointStar = (sx, sy, outerR, innerR, rot, alpha, glowCol) => {
      if (alpha <= 0.02 || outerR <= 0.5) return;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.shadowColor = glowCol || "#ffffff";
      ctx.shadowBlur = outerR * 1.4;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4;
        const rad = k % 2 === 0 ? outerR : innerR;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    };

    if (this.chargeLevel > 0.01) {
      const fillGrad = ctx.createLinearGradient(bx - arcR, arcCy - arcR, bx + arcR, arcCy - arcR);
      fillGrad.addColorStop(0,    tc.arc_color_start || "#34d399");
      fillGrad.addColorStop(0.50, tc.arc_color_mid   || "#facc15");
      fillGrad.addColorStop(1,    tc.arc_color_end   || "#f43f5e");

      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(bx, arcCy, arcR, startA, fillEnd);
      ctx.strokeStyle = fillGrad;
      ctx.lineWidth = (halfT * 2) - 1.4 * S;
      ctx.shadowColor = this.chargeLevel > 0.72 ? (tc.arc_color_end || "#f43f5e") : (tc.arc_color_start || "#34d399");
      ctx.shadowBlur = 10 * S;
      ctx.stroke();

      // Vệt bóng kính mịn phía mép trên thanh
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(bx, arcCy, arcR + 3.6 * S, startA, fillEnd);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
      ctx.lineWidth = 3.2 * S;
      ctx.stroke();

      // Luồng ánh sáng chạy dọc bên trong thanh tụ lực (2 dải shimmer trượt liên tục)
      const span = Math.max(0.01, fillEnd - startA);
      ctx.globalCompositeOperation = "lighter";
      for (let w = 0; w < 2; w++) {
        const phase = ((nowMs * 0.00145 + w * 0.5) % 1);
        const waveA = startA + span * phase;
        const halfArc = Math.min(0.11, span * 0.24);
        const a0 = Math.max(startA, waveA - halfArc);
        const a1 = Math.min(fillEnd, waveA + halfArc);
        if (a1 - a0 > 0.005) {
          const wx = bx + Math.cos(waveA) * arcR;
          const wy = arcCy + Math.sin(waveA) * arcR;
          const wg = ctx.createRadialGradient(wx, wy, 1 * S, wx, wy, 28 * S);
          wg.addColorStop(0, "rgba(255, 255, 255, 0.68)");
          wg.addColorStop(0.5, "rgba(186, 238, 255, 0.28)");
          wg.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.beginPath();
          ctx.arc(bx, arcCy, arcR, a0, a1);
          ctx.strokeStyle = wg;
          ctx.lineWidth = halfT * 1.75;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    [0.33, 0.66].forEach(frac => {
      const a = startA + (endA - startA) * frac;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a) * (arcR - halfT + 1.5 * S), arcCy + Math.sin(a) * (arcR - halfT + 1.5 * S));
      ctx.lineTo(bx + Math.cos(a) * (arcR + halfT - 1.5 * S), arcCy + Math.sin(a) * (arcR + halfT - 1.5 * S));
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.1 * S;
      ctx.stroke();
    });
    ctx.restore();

    traceCurvedCapsule(bx, arcCy, arcR, halfT, startA, endA);
    ctx.shadowColor = "rgba(175, 240, 255, 0.28)";
    ctx.shadowBlur = 4 * S;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 1.2 * S;
    ctx.stroke();

    // ── HIỆU ỨNG ÁNH SÁNG TỎA BÊN NGOÀI + NGÔI SAO LẤP LÁNH KHI THANH CHẠY ──
    if (this.chargeLevel > 0.01) {
      const pulse = 0.78 + 0.22 * Math.sin(nowMs * 0.008);
      const glowCol = this.chargeLevel > 0.72
        ? (tc.arc_color_end || "#a855f7")
        : (this.chargeLevel > 0.35 ? (tc.arc_color_mid || "#3b82f6") : (tc.arc_color_start || "#38bdf8"));

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      // 1) Hào quang sáng lan tỏa mềm bên ngoài viền thanh đang chạy
      const outerGrad = ctx.createLinearGradient(bx - arcR, arcCy - arcR, bx + arcR, arcCy - arcR);
      outerGrad.addColorStop(0,    tc.arc_color_start || "#38bdf8");
      outerGrad.addColorStop(0.50, tc.arc_color_mid   || "#3b82f6");
      outerGrad.addColorStop(1,    tc.arc_color_end   || "#a855f7");
      ctx.globalAlpha = (0.28 + this.chargeLevel * 0.28) * pulse;
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = (14 + this.chargeLevel * 10) * S;
      ctx.beginPath();
      ctx.arc(bx, arcCy, arcR, startA, fillEnd);
      ctx.strokeStyle = outerGrad;
      ctx.lineWidth = (halfT * 2 + 5 * S);
      ctx.stroke();

      // 2) Đầu tia sáng năng lượng (flare orb) tại đúng mũi đang chạy của thanh
      const tipX = bx + Math.cos(fillEnd) * arcR;
      const tipY = arcCy + Math.sin(fillEnd) * arcR;
      const flareR = (14 + this.chargeLevel * 7) * S * pulse;
      const tipGlow = ctx.createRadialGradient(tipX, tipY, 1 * S, tipX, tipY, flareR);
      tipGlow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      tipGlow.addColorStop(0.38, "rgba(186, 238, 255, 0.55)");
      tipGlow.addColorStop(1, "rgba(120, 180, 255, 0)");
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.fillStyle = tipGlow;
      ctx.beginPath();
      ctx.arc(tipX, tipY, flareR, 0, Math.PI * 2);
      ctx.fill();

      // 3) Ngôi sao 4 cánh nổi bật ngay đầu mũi đang chạy
      drawFourPointStar(
        tipX,
        tipY,
        (7.5 + this.chargeLevel * 2.5) * S * (0.9 + 0.15 * Math.sin(nowMs * 0.012)),
        (2.1 + this.chargeLevel * 0.6) * S,
        nowMs * 0.0022,
        0.95,
        glowCol
      );

      // 4) Các ngôi sao nhỏ tô điểm dọc mép ngoài thanh (chỉ hiện trên phần đã tụ lực)
      const starSpecs = [
        { frac: 0.14, rOff:  12.5, sz: 5.2, phase: 0.3 },
        { frac: 0.36, rOff: -12.0, sz: 4.5, phase: 1.9 },
        { frac: 0.58, rOff:  13.5, sz: 5.8, phase: 3.4 },
        { frac: 0.80, rOff: -11.5, sz: 4.8, phase: 4.8 },
        { frac: 0.94, rOff:  12.0, sz: 5.4, phase: 5.9 },
      ];
      for (const sp of starSpecs) {
        if (this.chargeLevel < sp.frac) continue;
        const a = startA + (endA - startA) * sp.frac;
        const drift = Math.sin(nowMs * 0.0045 + sp.phase) * 2.2 * S;
        const sx = bx + Math.cos(a) * (arcR + sp.rOff * S + drift);
        const sy = arcCy + Math.sin(a) * (arcR + sp.rOff * S + drift);
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(nowMs * 0.0075 + sp.phase));
        const starR = sp.sz * S * (0.78 + 0.30 * tw);
        drawFourPointStar(sx, sy, starR, starR * 0.28, sp.phase * 0.4 + nowMs * 0.001, 0.88 * tw, glowCol);
      }

      // 5) 2 chấm sáng li ti bay nhẹ theo sau mũi thanh
      for (let p = 0; p < 2; p++) {
        const backA = Math.max(startA, fillEnd - (0.08 + p * 0.07));
        const offR = (p === 0 ? 11 : -10) * S + Math.sin(nowMs * 0.01 + p * 2.5) * 2.5 * S;
        const px = bx + Math.cos(backA) * (arcR + offR);
        const py = arcCy + Math.sin(backA) * (arcR + offR);
        ctx.globalAlpha = 0.72 * pulse;
        ctx.fillStyle = "#e0f2fe";
        ctx.beginPath();
        ctx.arc(px, py, (2.0 - p * 0.4) * S, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
    ctx.restore();

    // ── 2) CỤM NÚT XÚC XẮC 3D — CHẤT LIỆU KIM LOẠI + BÓNG KÍNH MỀM + AO ──
    ctx.save();
    ctx.translate(bx + shakeX, by + shakeY);

    const baseRx = 58 * S, baseRy = 50 * S;
    const capRx  = 44 * S, capRy  = 37 * S;

    // Bóng đổ mềm xuống bàn cờ
    ctx.save();
    const groundSh = ctx.createRadialGradient(0, 8 * S, baseRx * 0.4, 0, 8 * S, baseRx * 1.25);
    groundSh.addColorStop(0, "rgba(0, 0, 0, 0.48)");
    groundSh.addColorStop(0.7, "rgba(0, 0, 0, 0.18)");
    groundSh.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = groundSh;
    ctx.beginPath(); ctx.ellipse(0, 8 * S, baseRx * 1.22, baseRy * 1.15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Hào quang dịu quanh đế bạc
    ctx.save();
    ctx.shadowColor = isPressed ? "rgba(255, 248, 170, 0.92)" : (this._btnHover ? "rgba(255, 248, 195, 0.85)" : "rgba(255, 245, 195, 0.55)");
    ctx.shadowBlur = (isPressed ? 24 : this._btnHover ? 18 : 13) * S;
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.beginPath(); ctx.ellipse(0, 2 * S, baseRx + 1 * S, baseRy + 1 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Đế kim loại bạc Chrome 3D
    const chromeG = ctx.createLinearGradient(-baseRx, -baseRy, baseRx, baseRy);
    chromeG.addColorStop(0,    "#f8fafc");
    chromeG.addColorStop(0.22, "#cbd5e1");
    chromeG.addColorStop(0.48, "#64748b");
    chromeG.addColorStop(0.76, "#e2e8f0");
    chromeG.addColorStop(1,    "#475569");
    ctx.fillStyle = chromeG;
    ctx.beginPath(); ctx.ellipse(0, 2 * S, baseRx, baseRy, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = 1.5 * S;
    ctx.stroke();

    // Hốc lõm kim loại tối bên trong đế bạc
    const wellG = ctx.createLinearGradient(0, -capRy, 0, capRy);
    wellG.addColorStop(0, "#1e293b");
    wellG.addColorStop(0.55, "#334155");
    wellG.addColorStop(1, "#94a3b8");
    ctx.fillStyle = wellG;
    ctx.beginPath(); ctx.ellipse(0, 1.5 * S, capRx + 4 * S, capRy + 4 * S, 0, 0, Math.PI * 2); ctx.fill();

    // Ambient Occlusion tiếp xúc giữa thân nút vàng và đế bạc
    ctx.save();
    const aoGrad = ctx.createRadialGradient(0, 3 * S, capRx * 0.65, 0, 3 * S, capRx + 9 * S);
    aoGrad.addColorStop(0, "rgba(18, 12, 4, 0.68)");
    aoGrad.addColorStop(0.65, "rgba(18, 12, 4, 0.36)");
    aoGrad.addColorStop(1, "rgba(18, 12, 4, 0)");
    ctx.fillStyle = aoGrad;
    ctx.beginPath(); ctx.ellipse(0, 3.5 * S, capRx + 9 * S, capRy + 8 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Thân trụ nút 3D theo bảng màu Admin tùy chỉnh
    const btnTop = tc.btn_color_top || "#fff799";
    const btnMid = tc.btn_color_mid || "#ffd426";
    const btnBot = tc.btn_color_bot || "#cc7400";
    const btnDeep = darkenHex(btnBot, 0.72);
    const btnEmboss = darkenHex(btnBot, 0.85);

    const capY = 1.5 * S - pushDepth;
    const sideG = ctx.createLinearGradient(-capRx, 0, capRx, 0);
    sideG.addColorStop(0,    btnDeep);
    sideG.addColorStop(0.18, btnBot);
    sideG.addColorStop(0.45, btnMid);
    sideG.addColorStop(0.72, btnBot);
    sideG.addColorStop(0.90, btnMid);
    sideG.addColorStop(1,    btnDeep);
    ctx.fillStyle = sideG;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * S, capRx, capRy, 0, 0, Math.PI);
    ctx.lineTo(-capRx, capY);
    ctx.ellipse(0, capY, capRx, capRy, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = "rgba(35, 18, 0, 0.50)";
    ctx.lineWidth = 2.2 * S;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * S, capRx, capRy, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Mặt trên nút 3D
    const topG = ctx.createRadialGradient(-8 * S, capY - 14 * S, 4 * S, 0, capY + 2 * S, capRx * 1.12);
    topG.addColorStop(0,    btnTop);
    topG.addColorStop(0.45, btnMid);
    topG.addColorStop(0.86, btnBot);
    topG.addColorStop(1,    btnDeep);
    ctx.fillStyle = topG;
    ctx.beginPath(); ctx.ellipse(0, capY, capRx, capRy, 0, 0, Math.PI * 2); ctx.fill();

    // Rãnh tròn khắc chìm tinh tế
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.2 * S;
    ctx.beginPath(); ctx.ellipse(0, capY + 1.4 * S, capRx * 0.80, capRy * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = btnEmboss;
    ctx.globalAlpha *= 0.45;
    ctx.lineWidth = 1.3 * S;
    ctx.beginPath(); ctx.ellipse(0, capY + 0.2 * S, capRx * 0.80, capRy * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = this._btnAlpha || 1;

    // Lớp phủ bóng kính mềm (soft glossy reflection) nửa trên + phản sáng ấm mép dưới
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, capY, capRx - 1.5 * S, capRy - 1.5 * S, 0, 0, Math.PI * 2); ctx.clip();
    const glossG = ctx.createRadialGradient(-4 * S, capY - capRy * 0.78, 2 * S, 0, capY - capRy * 0.28, capRx * 0.92);
    glossG.addColorStop(0,    "rgba(255, 255, 255, 0.68)");
    glossG.addColorStop(0.48, "rgba(255, 255, 255, 0.22)");
    glossG.addColorStop(1,    "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glossG;
    ctx.beginPath(); ctx.ellipse(0, capY - capRy * 0.36, capRx * 0.92, capRy * 0.56, 0, 0, Math.PI * 2); ctx.fill();

    const rimGlow = ctx.createRadialGradient(0, capY + capRy * 0.9, 2 * S, 0, capY + capRy * 0.65, capRx * 0.75);
    rimGlow.addColorStop(0, "rgba(255, 248, 190, 0.35)");
    rimGlow.addColorStop(1, "rgba(255, 248, 190, 0)");
    ctx.fillStyle = rimGlow;
    ctx.beginPath(); ctx.ellipse(0, capY + capRy * 0.5, capRx * 0.78, capRy * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ── 3) ICON XÚC XẮC KHẮC NỔI LIỀN KHỐI BO GÓC MỀM ──
    ctx.save();
    ctx.translate(0, capY + 1.5 * S);

    const vTop = [0,       -19.5 * S];
    const vTR  = [19 * S,  -10.2 * S];
    const vBR  = [19.6 * S,  6.8 * S];
    const vBot = [3.2 * S,  16.8 * S];
    const vBL  = [-14.8 * S, 8.6 * S];
    const vTL  = [-18.4 * S, -9.6 * S];
    const vC   = [1.4 * S,  -0.8 * S];
    const outerHex = [vTop, vTR, vBR, vBot, vBL, vTL];

    ctx.save();
    ctx.translate(0, 1.5 * S);
    traceRoundedPoly(outerHex, 0.24);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 2.0 * S;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();

    ctx.save();
    traceRoundedPoly(outerHex, 0.24);
    ctx.clip();

    const fillTriFace = (pts, fill) => {
      ctx.beginPath();
      pts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    fillTriFace([vTop, vTR, vC, vTL],   "rgba(255, 255, 255, 0.48)");
    fillTriFace([vTL,  vC,  vBot, vBL], "rgba(255, 255, 255, 0.16)");
    fillTriFace([vC,   vTR, vBR, vBot], "rgba(0, 0, 0, 0.12)");

    const strokeYCrease = (offsetY, color, lw) => {
      ctx.save();
      ctx.translate(0, offsetY);
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(vTL[0], vTL[1]); ctx.lineTo(vC[0], vC[1]); ctx.lineTo(vTR[0], vTR[1]);
      ctx.moveTo(vC[0],  vC[1]);  ctx.lineTo(vBot[0], vBot[1]);
      ctx.stroke();
      ctx.restore();
    };
    strokeYCrease(1.2 * S, "rgba(255, 255, 255, 0.52)", 1.6 * S);
    strokeYCrease(0,       btnEmboss,                   1.55 * S);
    ctx.restore();

    traceRoundedPoly(outerHex, 0.24);
    ctx.strokeStyle = btnEmboss;
    ctx.lineWidth = 1.75 * S;
    ctx.lineJoin = "round";
    ctx.stroke();

    const drawEmbossedPip = (px, py, rx, ry, rot) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
      ctx.beginPath(); ctx.ellipse(px * S, (py + 1.2) * S, rx * S, ry * S, rot, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = btnEmboss;
      ctx.beginPath(); ctx.ellipse(px * S, py * S, rx * S, ry * S, rot, 0, Math.PI * 2); ctx.fill();
    };

    [[-5.8, -10.5], [3.8, -13.5], [1.2, -6.8], [9.8, -9.8]].forEach(([px, py]) => drawEmbossedPip(px, py, 2.2, 1.35, -0.2));
    drawEmbossedPip(-6.8, 3.8, 2.2, 2.5, 0.28);
    drawEmbossedPip(9.6, 2.8, 1.85, 2.35, -0.28);
    drawEmbossedPip(15.0, 6.6, 1.85, 2.35, -0.28);

    ctx.restore();
    ctx.restore();
  }
};
