// =============================================================================
// src/admin/serverTopology.js — 60fps HiDPI Canvas2D Live Server Topology Visualizer
// Thay thế các thanh CSS cứng bằng cụm Máy Chủ Isometric 3D + 3 đường cong Bézier
// sợi quang bắn hạt năng lượng mềm mại, phản ứng theo lưu lượng real-time.
// =============================================================================

const STREAMS = [
  {
    key: "socket_connections",
    label: "SOCKET.IO",
    color: "#ff5470",
    glow: "rgba(255, 84, 112, 0.55)",
    soft: "rgba(255, 84, 112, 0.16)",
    core: "#ffd6de",
    nodeYFrac: 0.22,
    portOffsetY: -22,
  },
  {
    key: "online_users",
    label: "ONLINE",
    color: "#38e8ff",
    glow: "rgba(56, 232, 255, 0.55)",
    soft: "rgba(56, 232, 255, 0.16)",
    core: "#e0fbff",
    nodeYFrac: 0.50,
    portOffsetY: 0,
  },
  {
    key: "active_matches",
    label: "BÀN CỜ",
    color: "#ffb74d",
    glow: "rgba(255, 183, 77, 0.55)",
    soft: "rgba(255, 183, 77, 0.16)",
    core: "#fff3d1",
    nodeYFrac: 0.78,
    portOffsetY: 22,
  },
];

function evalCubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function drawPoly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

export function mountServerTopology(container) {
  if (!container) return null;

  const canvas = document.createElement("canvas");
  canvas.className = "ops-topology-canvas";
  container.innerHTML = "";
  container.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  let width = 560;
  let height = 316;
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  let rafId = 0;
  let destroyed = false;
  let lastTs = performance.now();
  let time = 0;
  let highlightedKey = null;
  let telemetryState = "paused";

  const values = {
    socket_connections: 0,
    online_users: 0,
    active_matches: 0,
  };

  // Quản lý các vệt năng lượng (comets) & vòng va chạm (impacts) trên từng tia
  const streamState = STREAMS.map((s, idx) => ({
    ...s,
    comets: [
      { t: (idx * 0.31) % 1, speed: 0.24, len: 0.16, size: 2.6, phase: idx * 2.1 },
      { t: (idx * 0.31 + 0.5) % 1, speed: 0.24, len: 0.12, size: 2.0, phase: idx * 2.1 + 3.1 },
    ],
    impacts: [],
    spawnAcc: 0,
    nodePulse: idx * 1.4,
  }));

  // Hạt ánh sáng trôi nhẹ phía nền tạo chiều sâu chuyên nghiệp
  const dust = Array.from({ length: 26 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    r: 0.9 + (i % 3) * 0.55,
    vy: 0.008 + (i % 5) * 0.003,
    phase: i * 0.9,
  }));

  // Tia sáng bay lên từ đế hologram máy chủ
  const holoWisps = Array.from({ length: 12 }, (_, i) => ({
    angle: (i / 12) * Math.PI * 2,
    rad: 44 + (i % 3) * 18,
    yOff: (i * 19) % 72,
    speed: 14 + (i % 4) * 5,
    size: 1.3 + (i % 2) * 0.8,
  }));

  function resize() {
    if (!container.isConnected) return;
    const w = Math.max(300, Math.round(container.clientWidth || 560));
    const h = Math.max(260, Math.round(container.clientHeight || 332));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetCW = Math.round(w * dpr);
    const targetCH = Math.round(h * dpr);
    if (w !== width || h !== height || canvas.width !== targetCW || canvas.height !== targetCH) {
      width = w;
      height = h;
      canvas.width = targetCW;
      canvas.height = targetCH;
    }
  }

  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  resize();

  function drawBackground(W, H, serverX, serverY) {
    // 1. Nền sâu cyber obsidian + quầng sáng hologram phía sau cụm máy chủ
    const bgGrad = ctx.createRadialGradient(serverX, serverY + 20, 12, serverX, serverY + 10, Math.max(W, H) * 0.72);
    bgGrad.addColorStop(0, "rgba(18, 76, 102, 0.52)");
    bgGrad.addColorStop(0.42, "rgba(10, 36, 54, 0.34)");
    bgGrad.addColorStop(1, "rgba(6, 12, 20, 0)");
    ctx.fillStyle = "#060d15";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Lưới phối cảnh sàn isometric mịn (perspective cyber floor)
    ctx.save();
    const horizonY = H * 0.36;
    const floorBot = H + 10;
    const gridGrad = ctx.createLinearGradient(0, horizonY, 0, floorBot);
    gridGrad.addColorStop(0, "rgba(56, 232, 255, 0)");
    gridGrad.addColorStop(0.35, "rgba(56, 232, 255, 0.08)");
    gridGrad.addColorStop(0.85, "rgba(56, 232, 255, 0.14)");
    gridGrad.addColorStop(1, "rgba(56, 232, 255, 0.02)");
    ctx.strokeStyle = gridGrad;
    ctx.lineWidth = 1;

    // Đường ngang phối cảnh
    const rows = 9;
    for (let i = 1; i <= rows; i++) {
      const f = Math.pow(i / rows, 1.55);
      const y = horizonY + (floorBot - horizonY) * f;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Đường dọc hội tụ nhẹ về tâm máy chủ
    const cols = 14;
    for (let i = -cols / 2; i <= cols / 2; i++) {
      const topX = serverX + i * 34;
      const botX = serverX + i * 96;
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(botX, floorBot);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Hạt bụi ánh sáng nền nhẹ nhàng
    ctx.save();
    for (const p of dust) {
      const alpha = 0.14 + 0.18 * (0.5 + 0.5 * Math.sin(time * 1.4 + p.phase));
      ctx.fillStyle = `rgba(125, 226, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHoloPedestal(cx, cy, totalActivity) {
    ctx.save();
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.1);
    const boost = Math.min(1, totalActivity / 12);

    // Quầng sáng đáy bục
    const underG = ctx.createRadialGradient(cx, cy, 8, cx, cy, 118);
    underG.addColorStop(0, `rgba(56, 232, 255, ${(0.28 + boost * 0.18 + pulse * 0.06).toFixed(3)})`);
    underG.addColorStop(0.55, `rgba(14, 165, 233, ${(0.12 + boost * 0.08).toFixed(3)})`);
    underG.addColorStop(1, "rgba(14, 165, 233, 0)");
    ctx.fillStyle = underG;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 122, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vòng ngoài elip hologram (nét mảnh)
    ctx.strokeStyle = `rgba(82, 220, 253, ${(0.34 + pulse * 0.14).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 98, 37, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Vòng nét đứt xoay chậm mượt mà (telemetry scanner ring)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.38);
    ctx.rotate(time * (0.35 + boost * 0.35));
    ctx.strokeStyle = `rgba(125, 240, 255, ${(0.45 + boost * 0.25).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([18, 12, 5, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Đĩa kim cương isometric lõi bên trong
    const dx = 66, dy = 26;
    const dia = [
      [cx, cy - dy],
      [cx + dx, cy],
      [cx, cy + dy],
      [cx - dx, cy],
    ];
    drawPoly(ctx, dia);
    const padG = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    padG.addColorStop(0, "rgba(38, 185, 230, 0.28)");
    padG.addColorStop(0.5, "rgba(16, 72, 108, 0.42)");
    padG.addColorStop(1, "rgba(56, 232, 255, 0.22)");
    ctx.fillStyle = padG;
    ctx.fill();
    ctx.strokeStyle = "rgba(116, 228, 255, 0.72)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Hạt năng lượng bốc nhẹ quanh bục
    for (const w of holoWisps) {
      const ang = w.angle + time * 0.45;
      const wx = cx + Math.cos(ang) * w.rad;
      const wy = cy + Math.sin(ang) * (w.rad * 0.36) - w.yOff;
      const a = Math.max(0, 1 - w.yOff / 72) * (0.36 + boost * 0.28);
      ctx.fillStyle = `rgba(126, 242, 255, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(wx, wy, w.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawIsometricServer(cx, baseY, totalActivity) {
    const floatY = Math.sin(time * 2.0) * 2.6;
    const y0 = baseY + floatY;
    const boost = Math.min(1, totalActivity / 12);

    // Chiều kích khối 3D isometric chuẩn hình học (mọi cạnh khớp tuyệt đối 100%)
    const halfW = 54;   // nửa chiều rộng ngang
    const isoY = 23;    // độ nghiêng isometric
    const towerH = 98;  // chiều cao thân tháp

    // 7 đỉnh hình học chính xác của khối hộp isometric
    const topN = [cx, y0 - towerH - isoY * 2];
    const topE = [cx + halfW, y0 - towerH - isoY];
    const topS = [cx, y0 - towerH];
    const topW = [cx - halfW, y0 - towerH - isoY];

    const botE = [cx + halfW, y0 - isoY];
    const botS = [cx, y0];
    const botW = [cx - halfW, y0 - isoY];

    ctx.save();

    // Bóng đổ mềm dưới khối máy chủ trên bục hologram
    ctx.fillStyle = "rgba(2, 10, 18, 0.56)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 2, 56, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. MẶT TRÁI (Front-Left Blade Face — hướng đón 3 tia năng lượng)
    drawPoly(ctx, [topW, topS, botS, botW]);
    const leftGrad = ctx.createLinearGradient(topW[0], topW[1], botS[0], botS[1]);
    leftGrad.addColorStop(0, "#173c58");
    leftGrad.addColorStop(0.55, "#0d253b");
    leftGrad.addColorStop(1, "#081728");
    ctx.fillStyle = leftGrad;
    ctx.fill();

    // 2. MẶT PHẢI (Right Cooling Louver Face — tạo chiều sâu kim loại)
    drawPoly(ctx, [topS, topE, botE, botS]);
    const rightGrad = ctx.createLinearGradient(topS[0], topS[1], botE[0], botE[1]);
    rightGrad.addColorStop(0, "#102f49");
    rightGrad.addColorStop(0.5, "#0a2033");
    rightGrad.addColorStop(1, "#061220");
    ctx.fillStyle = rightGrad;
    ctx.fill();

    // Khe tản nhiệt phát sáng nhẹ bên mặt phải
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const f = 0.16 + i * 0.13;
      const x1 = topS[0] + 10;
      const y1 = topS[1] + towerH * f - 4;
      const x2 = topE[0] - 9;
      const y2 = topE[1] + towerH * f + 4;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(72, 218, 255, 0.24)" : "rgba(56, 189, 248, 0.12)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();

    // 3. MẶT ĐỈNH (Top Roof Face — ánh sáng kính phản chiếu)
    drawPoly(ctx, [topN, topE, topS, topW]);
    const roofGrad = ctx.createLinearGradient(topW[0], topN[1], topE[0], topS[1]);
    roofGrad.addColorStop(0, "#4ce4ff");
    roofGrad.addColorStop(0.35, "#238ab5");
    roofGrad.addColorStop(1, "#124264");
    ctx.fillStyle = roofGrad;
    ctx.fill();

    // Đường sáng trang trí trên nóc máy chủ
    ctx.save();
    const roofGlow = 0.48 + 0.28 * Math.sin(time * 2.4);
    for (let k = -1; k <= 1; k++) {
      const rx = cx + k * 14;
      const ry = y0 - towerH - isoY;
      ctx.strokeStyle = `rgba(186, 248, 255, ${roofGlow.toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(rx - 9, ry - 4);
      ctx.lineTo(rx + 9, ry + 4);
      ctx.stroke();
    }
    ctx.restore();

    // 4. 3 KHAY SERVER BLADE TRÊN MẶT TRÁI (đèn LED + thanh sóng tải live!)
    const bladeColors = ["#ff5470", "#38e8ff", "#ffb74d"];
    const bladeKeys = ["socket_connections", "online_users", "active_matches"];
    for (let b = 0; b < 3; b++) {
      const fTop = 0.12 + b * 0.285;
      const fBot = fTop + 0.21;
      const pad = 0.10;
      const pTL = [
        topW[0] + (topS[0] - topW[0]) * pad,
        topW[1] + (topS[1] - topW[1]) * pad + towerH * fTop,
      ];
      const pTR = [
        topW[0] + (topS[0] - topW[0]) * (1 - pad),
        topW[1] + (topS[1] - topW[1]) * (1 - pad) + towerH * fTop,
      ];
      const pBR = [pTR[0], topW[1] + (topS[1] - topW[1]) * (1 - pad) + towerH * fBot];
      const pBL = [pTL[0], topW[1] + (topS[1] - topW[1]) * pad + towerH * fBot];

      drawPoly(ctx, [pTL, pTR, pBR, pBL]);
      ctx.fillStyle = "rgba(5, 16, 28, 0.85)";
      ctx.fill();
      const isHL = highlightedKey === bladeKeys[b];
      ctx.strokeStyle = isHL ? bladeColors[b] : "rgba(86, 200, 238, 0.45)";
      ctx.lineWidth = isHL ? 1.5 : 0.9;
      ctx.stroke();

      // Đèn LED trạng thái nhấp nháy mềm theo từng nhóm
      const val = values[bladeKeys[b]] || 0;
      const ledPulse = 0.55 + 0.45 * Math.sin(time * (val > 0 ? 5.5 : 1.9) + b * 1.7);
      const ledX = pTL[0] + (pTR[0] - pTL[0]) * 0.16;
      const ledY = (pTL[1] + pBL[1]) / 2 + (pTR[1] - pTL[1]) * 0.16;

      ctx.save();
      ctx.shadowColor = bladeColors[b];
      ctx.shadowBlur = val > 0 ? 10 : 5;
      ctx.fillStyle = bladeColors[b];
      ctx.globalAlpha = ledPulse;
      ctx.beginPath();
      ctx.arc(ledX, ledY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Đèn xanh emerald phụ
      const led2X = pTL[0] + (pTR[0] - pTL[0]) * 0.30;
      const led2Y = (pTL[1] + pBL[1]) / 2 + (pTR[1] - pTL[1]) * 0.30;
      ctx.fillStyle = "#5ef2a8";
      ctx.beginPath();
      ctx.arc(led2X, led2Y, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Thanh tải hoạt động (live activity meter bar nghiêng chuẩn isometric)
      const barStart = 0.44;
      const barMaxLen = 0.46;
      const wave = 0.25 + 0.20 * Math.sin(time * (2.6 + b) + b) + Math.min(0.55, Math.log10(val + 1) * 0.45);
      const bx1 = pTL[0] + (pTR[0] - pTL[0]) * barStart;
      const by1 = (pTL[1] + pBL[1]) / 2 + (pTR[1] - pTL[1]) * barStart;
      const bx2 = pTL[0] + (pTR[0] - pTL[0]) * (barStart + barMaxLen);
      const by2 = (pTL[1] + pBL[1]) / 2 + (pTR[1] - pTL[1]) * (barStart + barMaxLen);
      const bxFill = bx1 + (bx2 - bx1) * Math.min(1, wave);
      const byFill = by1 + (by2 - by1) * Math.min(1, wave);

      ctx.strokeStyle = "rgba(125, 195, 224, 0.22)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.lineTo(bx2, by2);
      ctx.stroke();

      ctx.strokeStyle = bladeColors[b];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.lineTo(bxFill, byFill);
      ctx.stroke();
    }

    // 5. Viền cạnh phát sáng sắc nét bao khối isometric
    ctx.strokeStyle = `rgba(110, 231, 255, ${(0.68 + boost * 0.25).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.lineJoin = "round";
    drawPoly(ctx, [topN, topE, botE, botS, botW, topW]);
    ctx.stroke();

    // Cạnh chữ Y bên trong tạo nổi khối 3D
    ctx.strokeStyle = "rgba(165, 243, 255, 0.72)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(topW[0], topW[1]);
    ctx.lineTo(topS[0], topS[1]);
    ctx.lineTo(topE[0], topE[1]);
    ctx.moveTo(topS[0], topS[1]);
    ctx.lineTo(botS[0], botS[1]);
    ctx.stroke();

    ctx.restore();

    // Trả về đúng tọa độ 3 cổng nhận tín hiệu trên mặt trái khối máy chủ
    return {
      intakeX: topW[0] + 2,
      intakeCenterY: y0 - towerH * 0.50 - isoY * 0.65,
      floatY,
    };
  }

  function drawStreamAndNode(st, p0, p1, p2, p3, dt) {
    const val = values[st.key] || 0;
    const isActive = val > 0;
    const isHighlighted = highlightedKey === st.key;
    const speedFactor = isActive ? Math.min(2.4, 0.55 + Math.log10(val + 1) * 0.85) : 0.24;

    ctx.save();

    // 1. Dải phát sáng mềm bao quanh đường cong Bézier (volumetric soft bloom)
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.strokeStyle = st.soft;
    ctx.lineWidth = isHighlighted ? 11 : (isActive ? 8 : 5.5);
    ctx.lineCap = "round";
    ctx.stroke();

    // 2. Sợi quang lõi mảnh mượt mà với gradient dọc đường cong
    const fiberGrad = ctx.createLinearGradient(p0.x, p0.y, p3.x, p3.y);
    fiberGrad.addColorStop(0, isHighlighted ? st.color : st.glow);
    fiberGrad.addColorStop(0.55, isActive || isHighlighted ? st.color : st.soft);
    fiberGrad.addColorStop(1, isActive || isHighlighted ? st.core : st.glow);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.strokeStyle = fiberGrad;
    ctx.lineWidth = isHighlighted ? 2.4 : (isActive ? 1.8 : 1.25);
    ctx.stroke();

    // 3. Sinh thêm hạt comet mềm khi lưu lượng cao
    const targetComets = isActive ? Math.min(5, 2 + Math.floor(Math.log10(val + 1) * 2)) : 2;
    while (st.comets.length < targetComets) {
      st.comets.push({
        t: Math.random(),
        speed: 0.26 + Math.random() * 0.14,
        len: 0.11 + Math.random() * 0.07,
        size: 2.0 + Math.random() * 1.1,
        phase: Math.random() * 6.28,
      });
    }
    if (st.comets.length > targetComets) {
      st.comets.length = targetComets;
    }

    // 4. Vẽ từng tia năng lượng mềm (tapered glowing comet) trượt theo đường cong Bézier
    for (const c of st.comets) {
      c.t += dt * c.speed * speedFactor;
      if (c.t >= 1) {
        c.t -= 1;
        // Tạo vòng gợn sáng mềm ngay cổng vào máy chủ khi tia chạm đích
        st.impacts.push({ r: 2, alpha: isActive || isHighlighted ? 0.85 : 0.35 });
      }

      const headT = c.t;
      const tailT = Math.max(0, headT - (isActive ? c.len * 1.25 : c.len));
      const steps = 14;
      const alphaScale = isActive || isHighlighted ? 1 : 0.48;

      // Vẽ đuôi mượt chia đoạn tăng dần độ sáng + độ dày
      for (let s = 0; s < steps; s++) {
        const f0 = s / steps;
        const f1 = (s + 1) / steps;
        const tA = tailT + (headT - tailT) * f0;
        const tB = tailT + (headT - tailT) * f1;
        const ptA = evalCubicBezier(p0, p1, p2, p3, tA);
        const ptB = evalCubicBezier(p0, p1, p2, p3, tB);

        ctx.beginPath();
        ctx.moveTo(ptA.x, ptA.y);
        ctx.lineTo(ptB.x, ptB.y);
        ctx.strokeStyle = st.color;
        ctx.globalAlpha = Math.pow(f1, 1.7) * 0.88 * alphaScale;
        ctx.lineWidth = (0.7 + f1 * (c.size + 1.6));
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // Đầu hạt năng lượng trắng sáng + hào quang mềm
      const head = evalCubicBezier(p0, p1, p2, p3, headT);
      ctx.globalAlpha = alphaScale;
      const headG = ctx.createRadialGradient(head.x, head.y, 0.4, head.x, head.y, c.size * 4.5);
      headG.addColorStop(0, "#ffffff");
      headG.addColorStop(0.32, st.core);
      headG.addColorStop(0.65, st.glow);
      headG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = headG;
      ctx.beginPath();
      ctx.arc(head.x, head.y, c.size * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Hiệu ứng gợn sáng mềm tại điểm tiếp xúc cổng máy chủ
    ctx.globalAlpha = 1;
    for (let i = st.impacts.length - 1; i >= 0; i--) {
      const imp = st.impacts[i];
      imp.r += dt * 34;
      imp.alpha -= dt * 1.15;
      if (imp.alpha <= 0) {
        st.impacts.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = st.color;
      ctx.globalAlpha = Math.max(0, imp.alpha);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p3.x, p3.y, imp.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Điểm sáng cổng nhận tín hiệu trên thân máy chủ
    ctx.globalAlpha = isActive || isHighlighted ? 0.95 : 0.45;
    const portG = ctx.createRadialGradient(p3.x, p3.y, 0.5, p3.x, p3.y, 8);
    portG.addColorStop(0, "#ffffff");
    portG.addColorStop(0.45, st.color);
    portG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = portG;
    ctx.beginPath();
    ctx.arc(p3.x, p3.y, 8, 0, Math.PI * 2);
    ctx.fill();

    // 6. Nút nguồn phát tín hiệu bên trái (Glowing Telemetry Node + Pill Label)
    ctx.globalAlpha = 1;
    st.nodePulse += dt * (isActive ? 2.8 : 1.3);
    const ripple = (st.nodePulse % 1);
    const rippleR = 9 + ripple * (isActive || isHighlighted ? 16 : 11);
    ctx.strokeStyle = st.color;
    ctx.globalAlpha = (1 - ripple) * (isActive || isHighlighted ? 0.55 : 0.25);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(p0.x, p0.y, rippleR, 0, Math.PI * 2);
    ctx.stroke();

    // Hào quang node
    ctx.globalAlpha = 1;
    const nGlow = ctx.createRadialGradient(p0.x, p0.y, 2, p0.x, p0.y, 17);
    nGlow.addColorStop(0, st.glow);
    nGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = nGlow;
    ctx.beginPath();
    ctx.arc(p0.x, p0.y, 17, 0, Math.PI * 2);
    ctx.fill();

    // Vòng kim loại tối + lõi màu phát sáng
    ctx.fillStyle = "#0b1a2b";
    ctx.strokeStyle = st.color;
    ctx.lineWidth = isHighlighted ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.arc(p0.x, p0.y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isActive || isHighlighted ? "#ffffff" : st.core;
    ctx.beginPath();
    ctx.arc(p0.x, p0.y, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Pill nhãn kênh gọn bên trái/trên node (chỉ vẽ khi đủ chiều rộng)
    const pillText = `${st.label} · ${val.toLocaleString("vi-VN")}`;
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    const tw = ctx.measureText(pillText).width;
    const pillW = tw + 16;
    const pillH = 20;
    const pillX = Math.max(10, p0.x - pillW - 14);
    const pillY = p0.y - pillH / 2;

    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 4);
    ctx.fillStyle = isHighlighted ? "rgba(16, 38, 58, 0.96)" : "rgba(8, 20, 34, 0.86)";
    ctx.fill();
    ctx.strokeStyle = isHighlighted ? st.color : "rgba(120, 175, 205, 0.28)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = isHighlighted || isActive ? "#eef8ff" : "#9db6c6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pillText, pillX + pillW / 2, p0.y + 0.5);

    ctx.restore();
  }

  function drawServerFooterBadge(cx, y) {
    ctx.save();
    const isLive = telemetryState === "push";
    const statusText = isLive ? "LIVE" : (telemetryState === "poll" ? "SYNC" : "IDLE");
    const label = `MÁY CHỦ GAME  ·  ${statusText}`;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    const tw = ctx.measureText(label).width;
    const bw = tw + 28;
    const bh = 23;
    const bx = cx - bw / 2;
    const by = y - bh / 2;

    drawRoundedRectPath(ctx, bx, by, bw, bh, 11.5);
    ctx.fillStyle = "rgba(8, 24, 40, 0.88)";
    ctx.fill();
    ctx.strokeStyle = isLive ? "rgba(54, 240, 152, 0.52)" : "rgba(82, 220, 253, 0.42)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const dotCol = isLive ? "#36f098" : "#52dcfd";
    ctx.fillStyle = dotCol;
    ctx.shadowColor = dotCol;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(bx + 12, y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#d9f4ff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, bx + 20, y + 0.5);
    ctx.restore();
  }

  function frame(ts) {
    if (destroyed) return;
    if (!container.isConnected) {
      destroy();
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (!document.hidden) {
      time += dt;
      for (const p of dust) {
        p.y -= p.vy * dt;
        if (p.y < -0.02) p.y = 1.02;
      }
      for (const w of holoWisps) {
        w.yOff += w.speed * dt;
        if (w.yOff > 72) w.yOff = 0;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const W = width;
      const H = height;
      const serverX = Math.round(W * 0.72);
      const pedestalY = Math.round(H * 0.70);
      const totalActivity =
        (values.socket_connections || 0) +
        (values.online_users || 0) +
        (values.active_matches || 0);

      drawBackground(W, H, serverX, pedestalY - 40);
      drawHoloPedestal(serverX, pedestalY, totalActivity);

      // Tính trước tọa độ khối server để vẽ tia nối khít đúng cổng nhận
      const floatY = Math.sin(time * 2.0) * 2.6;
      const intakeX = serverX - 52;
      const intakeCenterY = pedestalY - 4 + floatY - 64;
      const nodeX = Math.max(126, Math.round(W * 0.26));

      // Vẽ 3 đường cong Bézier sợi quang mềm mại từ trái uốn nhẹ vào 3 tầng máy chủ
      streamState.forEach((st) => {
        const p0 = { x: nodeX, y: Math.round(H * st.nodeYFrac) };
        const p3 = { x: intakeX, y: Math.round(intakeCenterY + st.portOffsetY) };
        const span = Math.max(80, p3.x - p0.x);
        const p1 = { x: p0.x + span * 0.46, y: p0.y };
        const p2 = { x: p3.x - span * 0.42, y: p3.y };
        drawStreamAndNode(st, p0, p1, p2, p3, dt);
      });

      // Vẽ khối Máy chủ 3D Isometric nằm nổi trên điểm chạm của các tia
      drawIsometricServer(serverX, pedestalY - 4, totalActivity);
      drawServerFooterBadge(serverX, Math.min(H - 18, pedestalY + 46));

      ctx.restore();
    }

    rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(rafId);
    ro?.disconnect();
  }

  return {
    setMetrics(next) {
      if (!next) return;
      for (const s of STREAMS) {
        const raw = next[s.key];
        values[s.key] = raw != null && Number.isFinite(Number(raw)) ? Math.max(0, Number(raw)) : 0;
      }
    },
    setTelemetryState(state) {
      telemetryState = state || "paused";
    },
    setHighlight(key) {
      highlightedKey = key || null;
    },
    destroy,
  };
}
