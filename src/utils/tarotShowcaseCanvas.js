// =============================================================================
// src/utils/tarotShowcaseCanvas.js — 60fps Mini-Board Diorama Animation Engine (10 Cards)
// =============================================================================
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBadge(ctx, x, y, text, bg, border = "#ffffff", scale = 1) {
  if (scale <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = '900 13px "Signika", sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 22;
  const ph = 26;
  roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 13);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = border;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawToken(ctx, x, y, color, label, ringAlpha = 0) {
  ctx.save();
  if (ringAlpha > 0) {
    ctx.beginPath();
    ctx.arc(x, y, 22 + (1 - ringAlpha) * 10, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(110, 232, 255, ${ringAlpha})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 15, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fill();
  const g = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, 17);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.28, color);
  g.addColorStop(1, "#182338");
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = '900 10.5px "Signika", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y + 1);
  ctx.restore();
}

function drawHouse(ctx, x, y, level, color, damaged = 0) {
  ctx.save();
  ctx.translate(x, y);
  const w = 34 + level * 6;
  const h = 24 + level * 9;
  const scaleY = 1 - damaged * 0.45;
  ctx.scale(1 + damaged * 0.18, Math.max(0.25, scaleY));

  roundRectPath(ctx, -w / 2, -h, w, h, 5);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-w / 2 - 5, -h + 2);
  ctx.lineTo(0, -h - 15);
  ctx.lineTo(w / 2 + 5, -h + 2);
  ctx.closePath();
  ctx.fillStyle = "#ffe066";
  ctx.fill();
  ctx.strokeStyle = "#8a4b00";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = "#fff8c4";
  ctx.font = '900 10px "Signika", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("★".repeat(Math.max(1, level)), 0, -h / 2 + 4);
  ctx.restore();
}

function drawCoin(ctx, x, y, r = 9) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  g.addColorStop(0, "#fff8b8");
  g.addColorStop(0.5, "#ffd028");
  g.addColorStop(1, "#c97400");
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#fff4a8";
  ctx.stroke();
  ctx.fillStyle = "#7a3d00";
  ctx.font = `900 ${Math.round(r * 1.15)}px "Signika", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("$", x, y + 0.5);
  ctx.restore();
}

function drawBoardTiles(ctx, W, H, count = 6, highlightIdx = -1, dangerIdx = -1) {
  const tileW = Math.min(72, Math.floor((W - 76 - (count - 1) * 8) / count));
  const tileH = 42;
  const gap = 8;
  const totalW = count * tileW + (count - 1) * gap;
  const startX = (W - totalW) / 2;
  const y = H * 0.56;
  const centers = [];

  for (let i = 0; i < count; i++) {
    const x = startX + i * (tileW + gap);
    roundRectPath(ctx, x, y, tileW, tileH, 9);
    if (i === highlightIdx) {
      ctx.fillStyle = "rgba(56, 206, 255, 0.34)";
      ctx.strokeStyle = "#6be2ff";
    } else if (i === dangerIdx) {
      ctx.fillStyle = "rgba(235, 68, 90, 0.30)";
      ctx.strokeStyle = "#ff7688";
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.11)";
      ctx.strokeStyle = "rgba(155, 212, 255, 0.42)";
    }
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "rgba(220, 240, 255, 0.58)";
    ctx.font = '800 10px "Signika", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(`Ô ${i + 1}`, x + tileW / 2, y + tileH - 8);
    centers.push({ x: x + tileW / 2, y: y + tileH / 2 - 4 });
  }
  return centers;
}

function drawStageBackdrop(ctx, W, H, t) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#104068");
  bg.addColorStop(1, "#082038");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(180, 230, 255, 0.22)";
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 89 + 27) % W);
    const sy = ((i * 47 + 19) % (H * 0.65));
    const r = 1.2 + Math.sin(t * 4 + i) * 0.7;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(0.6, r), 0, Math.PI * 2);
    ctx.fill();
  }
}

const strategyPreviews = {
  tarot_build_coupon: ["−15% phí xây", "#148c83", "Phiếu sẵn sàng"],
  tarot_safety_ward: ["Chặn một lần", "#1d77a6", "Khiên sẵn sàng"],
  tarot_liquidation: ["Thu 60% vốn", "#9b5427", "Chọn Tinh Cầu"],
  tarot_balanced_dice: ["Tổng trong khoảng 4–10", "#6d39a6", "Mỗi viên từ 2 đến 5"],
  tarot_scholarship: ["Thêm ½ mức cược", "#4564aa", "Thầy Giáo"],
  tarot_start_ticket: ["Thêm 25% thưởng", "#27854a", "Vé Qua Trạm"],
};

function renderStrategyPreview(ctx, W, H, type, p, easeOut) {
  const [result, color, ready] = strategyPreviews[type];
  const tiles = drawBoardTiles(ctx, W, H, 4, 2);
  const actor = tiles[1], target = tiles[2];
  const progress = easeOut((p - 0.18) / 0.34);
  const done = p >= 0.54;
  const at = { x: actor.x + (target.x - actor.x) * progress, y: actor.y - Math.sin(progress * Math.PI) * 24 };
  const heldY = H * 0.32;
  drawBadge(ctx, W / 2, H * 0.17, done ? result : ready, color);
  const coins = (from, to) => {
    const t = easeOut((p - 0.48) / 0.36);
    if (t > 0 && t < 1) drawCoin(ctx, from.x + (to.x - from.x) * t,
      from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 28, 9);
  };
  switch (type) {
    case "tarot_build_coupon":
      if (!done) drawBadge(ctx, at.x, heldY, "Phiếu", color);
      if (done) drawHouse(ctx, target.x, target.y, 1, "#2ab9ad");
      break;
    case "tarot_safety_ward":
      drawHouse(ctx, target.x, target.y, 1, "#639ce7");
      if (!done) {
        drawToken(ctx, target.x, target.y - 34, "#6bacef", "Khiên", 0.55);
        if (progress > 0) {
          ctx.fillStyle = "#a65bda";
          ctx.beginPath();
          ctx.arc(target.x + (1 - progress) * 48, target.y - 37, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    case "tarot_liquidation":
      drawToken(ctx, actor.x, actor.y, "#e29948", "BẠN");
      if (!done) drawHouse(ctx, target.x, target.y, 2, "#df9557");
      coins(target, actor);
      break;
    case "tarot_balanced_dice":
      if (done) drawBadge(ctx, W / 2, heldY, "3 + 5 = 8", color);
      drawToken(ctx, actor.x, actor.y, "#9878e0", "BẠN");
      break;
    case "tarot_scholarship":
      drawToken(ctx, at.x, at.y, "#7c8be0", "BẠN");
      drawBadge(ctx, target.x, heldY, done ? "Trả lời đúng" : "?", color);
      coins({ x: target.x, y: heldY }, target);
      break;
    case "tarot_start_ticket":
      drawToken(ctx, at.x, at.y, "#56d29d", "BẠN");
      drawBadge(ctx, target.x, heldY, "Xuất Phát", color);
      coins({ x: target.x, y: heldY }, target);
      break;
  }
}

function renderSimulationFrame(ctx, W, H, effectType, p, elapsed) {
  drawStageBackdrop(ctx, W, H, elapsed);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  if (Object.hasOwn(strategyPreviews, effectType)) {
    renderStrategyPreview(ctx, W, H, effectType, p, easeOut);
    return;
  }

  switch (effectType) {
    case "skip_turn_enemy": {
      const tiles = drawBoardTiles(ctx, W, H, 5, 1, p > 0.32 ? 3 : -1);
      const pPos = tiles[1];
      const ePos = tiles[3];
      drawToken(ctx, pPos.x, pPos.y - 10, "#24a8ff", "BẠN", p > 0.66 ? 0.85 : 0.25);

      const shake = p > 0.34 && p < 0.56 ? Math.sin(elapsed * 55) * 4 : 0;
      drawToken(ctx, ePos.x + shake, ePos.y - 10, p > 0.42 ? "#6f7b8a" : "#ff4d6d", "ĐỊCH");

      if (p > 0.14 && p < 0.52) {
        const bp = easeOut((p - 0.14) / 0.22);
        const bx = pPos.x + (ePos.x - pPos.x) * bp;
        const by = pPos.y - 45 - Math.sin(bp * Math.PI) * 32;
        ctx.save();
        ctx.strokeStyle = "#ffd54f";
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(pPos.x, pPos.y - 26);
        ctx.quadraticCurveTo((pPos.x + ePos.x) / 2, pPos.y - 95, bx, by);
        ctx.stroke();
        ctx.restore();
      }
      if (p > 0.34) {
        drawBadge(ctx, ePos.x, ePos.y - 54, "KHÓA 1 LƯỢT!", "#d93654", "#fff0f3", easeOut((p - 0.34) / 0.14));
      }
      if (p > 0.66) {
        drawBadge(ctx, pPos.x, pPos.y - 54, "ĐẾN LƯỢT BẠN!", "#1b9e4b", "#e8fff0", easeOut((p - 0.66) / 0.14));
      }
      break;
    }

    case "extra_roll": {
      const tiles = drawBoardTiles(ctx, W, H, 6, p > 0.68 ? 5 : p > 0.32 ? 3 : 0);
      let idx = 0;
      if (p < 0.34) idx = easeOut(p / 0.34) * 3;
      else if (p < 0.56) idx = 3;
      else idx = 3 + easeOut((p - 0.56) / 0.32) * 2;
      const i0 = Math.min(5, Math.floor(idx));
      const i1 = Math.min(5, i0 + 1);
      const frac = idx - i0;
      const tx = tiles[i0].x + (tiles[i1].x - tiles[i0].x) * frac;
      const hop = Math.abs(Math.sin(frac * Math.PI)) * 22;
      drawToken(ctx, tx, tiles[0].y - 10 - hop, "#24a8ff", "BẠN", p > 0.36 && p < 0.62 ? 0.9 : 0.2);

      const spin = (p < 0.22 || (p > 0.48 && p < 0.68)) ? elapsed * 14 : 0;
      ctx.save();
      ctx.translate(W / 2, H * 0.24);
      ctx.rotate(Math.sin(spin) * 0.35);
      roundRectPath(ctx, -19, -19, 38, 38, 8);
      ctx.fillStyle = "#e63946";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p > 0.34 && p < 0.72) {
        drawBadge(ctx, W / 2, H * 0.42, "+1 LƯỢT TUNG NGAY!", "#f08c00", "#fff4c2", easeOut((p - 0.34) / 0.12));
      } else if (p >= 0.72) {
        drawBadge(ctx, tiles[5].x - 24, tiles[5].y - 54, "ĐI THÊM LẦN 2!", "#1b9e4b", "#e8fff0", easeOut((p - 0.72) / 0.14));
      }
      break;
    }

    case "steal_cash_percent": {
      const leftX = W * 0.24, rightX = W * 0.76, baseY = H * 0.50;
      drawToken(ctx, leftX, baseY, "#24a8ff", "BẠN", p > 0.55 ? 0.85 : 0.2);
      drawToken(ctx, rightX, baseY, "#ff4d6d", "ĐỊCH");

      const transfer = p > 0.22 ? easeOut((p - 0.22) / 0.52) : 0;
      const drawBar = (cx, ratio, col, lbl) => {
        roundRectPath(ctx, cx - 54, baseY + 26, 108, 13, 7);
        ctx.fillStyle = "rgba(0,0,0,0.42)";
        ctx.fill();
        roundRectPath(ctx, cx - 52, baseY + 28, Math.max(8, 104 * ratio), 9, 5);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.fillStyle = "#e8f6ff";
        ctx.font = '800 11px "Signika", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(lbl, cx, baseY + 53);
      };
      drawBar(leftX, 0.48 + transfer * 0.34, "#38d969", `VÍ BẠN (+${Math.round(transfer * 20)}%)`);
      drawBar(rightX, 0.82 - transfer * 0.34, "#ff5c72", `MỤC TIÊU (-${Math.round(transfer * 20)}%)`);

      if (p < 0.36) {
        drawBadge(ctx, rightX, baseY - 46, "CHỌN ĐỐI THỦ (20%)", "#e66a00", "#fff0d6", easeOut(p / 0.16));
      }
      if (p > 0.18 && p < 0.82) {
        for (let i = 0; i < 6; i++) {
          const cp = clamp((p - 0.18 - i * 0.055) / 0.36);
          if (cp > 0 && cp < 1) {
            const cx = rightX + (leftX - rightX) * cp;
            const cy = baseY - 12 - Math.sin(cp * Math.PI) * 58;
            drawCoin(ctx, cx, cy, 9);
          }
        }
      }
      if (p > 0.58) {
        drawBadge(ctx, leftX, baseY - 46, "+LẤY 20% THÀNH CÔNG!", "#1b9e4b", "#e8fff0", easeOut((p - 0.58) / 0.14));
      }
      break;
    }

    case "move_forward_range": {
      const tiles = drawBoardTiles(ctx, W, H, 6, p > 0.62 ? 5 : -1, 2);
      drawHouse(ctx, tiles[2].x, tiles[2].y - 12, 3, "#e63946", 0);

      const moveP = p > 0.16 ? easeOut((p - 0.16) / 0.52) : 0;
      const tx = tiles[0].x + (tiles[5].x - tiles[0].x) * moveP;
      const arcY = Math.sin(moveP * Math.PI) * 56;

      if (moveP > 0.04 && moveP < 0.96) {
        ctx.save();
        for (let i = 1; i <= 4; i++) {
          ctx.strokeStyle = `rgba(92, 225, 255, ${0.7 - i * 0.14})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(tx - i * 16, tiles[0].y - 12 - arcY + (i - 2) * 5);
          ctx.lineTo(tx - i * 16 - 24, tiles[0].y - 12 - arcY + (i - 2) * 5);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawToken(ctx, tx, tiles[0].y - 10 - arcY, "#24a8ff", "BẠN", 0.7);
      if (p > 0.25 && p < 0.65) {
        drawBadge(ctx, W / 2, H * 0.19, "LƯỚT VƯỢT Ô ĐỊCH!", "#1488e0", "#dcf4ff", easeOut((p - 0.25) / 0.12));
      } else if (p >= 0.65) {
        drawBadge(ctx, tiles[5].x - 28, tiles[5].y - 54, "ĐÁP Ô AN TOÀN!", "#1b9e4b", "#e8fff0", easeOut((p - 0.65) / 0.12));
      }
      break;
    }

    case "tax_multiplier": {
      const tiles = drawBoardTiles(ctx, W, H, 5, 2, -1);
      const mid = tiles[2];
      drawHouse(ctx, mid.x, mid.y - 14, 3, "#24a8ff", 0);

      const ep = clamp(p / 0.34);
      const ex = tiles[0].x + (mid.x - tiles[0].x) * easeOut(ep);
      drawToken(ctx, ex, mid.y + 4, "#ff4d6d", "ĐỊCH");
      drawToken(ctx, tiles[4].x, tiles[4].y - 10, "#24a8ff", "BẠN", p > 0.55 ? 0.85 : 0.2);

      if (p > 0.34) {
        drawBadge(ctx, mid.x, mid.y - 78, "THUẾ ×2 KÍCH HOẠT!", "#8c32e6", "#f2dcff", easeOut((p - 0.34) / 0.14));
      }
      if (p > 0.44) {
        for (let i = 0; i < 6; i++) {
          const cp = clamp((p - 0.44 - i * 0.05) / 0.34);
          if (cp > 0 && cp < 1) {
            const cx = mid.x + (tiles[4].x - mid.x) * cp;
            const cy = mid.y - 16 - Math.sin(cp * Math.PI) * 54;
            drawCoin(ctx, cx, cy, 9);
          }
        }
      }
      break;
    }

    case "recover_house_money": {
      const tiles = drawBoardTiles(ctx, W, H, 5, 2, -1);
      const mid = tiles[2];
      drawHouse(ctx, mid.x, mid.y - 12, 2, "#22b866", 0);
      drawToken(ctx, tiles[4].x, tiles[4].y - 10, "#24a8ff", "BẠN", p > 0.4 ? 0.85 : 0.2);

      if (p > 0.2) {
        const pulse = (Math.sin(elapsed * 8) + 1) * 0.5;
        ctx.beginPath();
        ctx.arc(mid.x, mid.y - 26, 30 + pulse * 8, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(88, 240, 145, 0.72)";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (p > 0.32) {
        for (let i = 0; i < 6; i++) {
          const cp = clamp((p - 0.32 - i * 0.06) / 0.38);
          if (cp > 0 && cp < 1) {
            const cx = mid.x + (tiles[4].x - mid.x) * cp;
            const cy = mid.y - 24 - Math.sin(cp * Math.PI) * 52;
            drawCoin(ctx, cx, cy, 9);
          }
        }
        drawBadge(ctx, W * 0.54, H * 0.20, "HOÀN 100% TIỀN THUẾ!", "#1d9e54", "#e4ffef", easeOut((p - 0.32) / 0.14));
      }
      break;
    }

    case "destroy_enemy_house": {
      const tiles = drawBoardTiles(ctx, W, H, 5, -1, p < 0.55 ? 2 : -1);
      const mid = tiles[2];
      const hitP = p > 0.42 ? easeOut((p - 0.42) / 0.16) : 0;
      const shake = p > 0.40 && p < 0.52 ? Math.sin(elapsed * 75) * 6 : 0;

      // Trước khi búa giáng xuống -> nhà địch nguyên vẹn; sau khi búa chạm -> nổ tan biến hoàn toàn (trả đất trống!)
      if (p < 0.56) {
        ctx.save();
        if (p > 0.42) ctx.globalAlpha = Math.max(0, 1 - hitP * 1.15);
        drawHouse(ctx, mid.x + shake, mid.y - 10, 3, "#ff4d6d", hitP * 0.85);
        ctx.restore();
      }

      // Mảnh vỡ bay tung tóe khi phá sạch nhà
      if (p > 0.42 && p < 0.78) {
        const dp = (p - 0.42) / 0.36;
        const shards = [
          [-38, -46, "#ff4d6d"], [40, -42, "#ffe066"], [-26, -68, "#ffd042"],
          [28, -64, "#ff6b81"], [-50, -22, "#ffe066"], [48, -24, "#ff4d6d"],
        ];
        shards.forEach(([vx, vy, col], idx) => {
          const sx = mid.x + vx * dp;
          const sy = mid.y - 22 + vy * dp + dp * dp * 52;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - dp);
          ctx.translate(sx, sy);
          ctx.rotate(dp * 6 + idx);
          ctx.fillStyle = col;
          ctx.fillRect(-4.5, -4.5, 9, 9);
          ctx.restore();
        });
      }

      if (p > 0.12 && p < 0.60) {
        const swing = p < 0.42 ? -0.9 + easeOut((p - 0.12) / 0.3) * 1.45 : 0.55;
        ctx.save();
        ctx.translate(mid.x + 36, mid.y - 44);
        ctx.rotate(swing);
        roundRectPath(ctx, -4, -36, 8, 42, 4);
        ctx.fillStyle = "#8c4a14";
        ctx.fill();
        roundRectPath(ctx, -20, -48, 40, 20, 6);
        ctx.fillStyle = "#ffc424";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#fff5b8";
        ctx.stroke();
        ctx.restore();
      }
      if (p > 0.42 && p < 0.72) {
        const rp = (p - 0.42) / 0.3;
        ctx.beginPath();
        ctx.arc(mid.x, mid.y - 24, 14 + rp * 48, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 200, 64, ${1 - rp})`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      if (p > 0.50) {
        drawBadge(ctx, mid.x, mid.y - 72, "PHÁ SẠCH NHÀ ĐỊCH!", "#d92b4c", "#ffe6eb", easeOut((p - 0.50) / 0.14));
      }
      break;
    }

    case "swap_planet": {
      const leftX = W * 0.25, rightX = W * 0.75, baseY = H * 0.56;
      const swapP = p > 0.28 ? easeOut((p - 0.28) / 0.42) : 0;
      const x1 = leftX + (rightX - leftX) * swapP;
      const y1 = baseY - Math.sin(swapP * Math.PI) * 48;
      const x2 = rightX + (leftX - rightX) * swapP;
      const y2 = baseY + Math.sin(swapP * Math.PI) * 30;

      ctx.fillStyle = "#7cd4ff";
      ctx.font = '900 11.5px "Signika", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("ĐẤT CỦA BẠN", leftX, baseY + 26);
      ctx.fillStyle = "#ff8599";
      ctx.fillText("ĐẤT ĐỐI THỦ", rightX, baseY + 26);

      drawHouse(ctx, x1, y1, 1, swapP > 0.5 ? "#ff4d6d" : "#24a8ff", 0);
      drawHouse(ctx, x2, y2, 3, swapP > 0.5 ? "#24a8ff" : "#ff4d6d", 0);

      if (p > 0.24 && p < 0.76) {
        drawBadge(ctx, W / 2, H * 0.18, "HOÁN ĐỔI CHỦ SỞ HỮU!", "#7842eb", "#efe0ff", easeOut((p - 0.24) / 0.14));
      } else if (p >= 0.76) {
        drawBadge(ctx, leftX, baseY - 72, "CHIẾM NHÀ 3★!", "#1b9e4b", "#e8fff0", easeOut((p - 0.76) / 0.14));
      }
      break;
    }

    case "bonus_starting_cash_percent": {
      const vaultX = W * 0.24, playerX = W * 0.76, baseY = H * 0.50;
      const transfer = p > 0.2 ? easeOut((p - 0.2) / 0.52) : 0;

      ctx.save();
      roundRectPath(ctx, vaultX - 46, baseY - 32, 92, 54, 12);
      const vg = ctx.createLinearGradient(0, baseY - 32, 0, baseY + 22);
      vg.addColorStop(0, "#ffe46b");
      vg.addColorStop(1, "#c77800");
      ctx.fillStyle = vg;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#fff6c2";
      ctx.stroke();
      ctx.fillStyle = "#5c2e00";
      ctx.font = '900 11px "Signika", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("KHO HỆ THỐNG", vaultX, baseY - 9);
      ctx.fillStyle = "#ffffff";
      ctx.font = '900 13px "Signika", sans-serif';
      ctx.fillText("+30% VÀNG", vaultX, baseY + 10);
      ctx.restore();

      drawToken(ctx, playerX, baseY, "#24a8ff", "BẠN", p > 0.45 ? 0.9 : 0.2);

      roundRectPath(ctx, playerX - 54, baseY + 26, 108, 13, 7);
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.fill();
      roundRectPath(ctx, playerX - 52, baseY + 28, Math.max(10, 104 * (0.45 + transfer * 0.45)), 9, 5);
      ctx.fillStyle = "#ffd028";
      ctx.fill();
      ctx.fillStyle = "#ffe680";
      ctx.font = '800 11px "Signika", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(`VÍ BẠN (+${Math.round(transfer * 30)}%)`, playerX, baseY + 53);

      if (p > 0.16 && p < 0.84) {
        for (let i = 0; i < 7; i++) {
          const cp = clamp((p - 0.16 - i * 0.05) / 0.36);
          if (cp > 0 && cp < 1) {
            const cx = vaultX + 38 + (playerX - vaultX - 38) * cp;
            const cy = baseY - 12 - Math.sin(cp * Math.PI) * 58;
            drawCoin(ctx, cx, cy, 9);
          }
        }
      }
      if (p > 0.42) {
        drawBadge(ctx, W / 2, H * 0.18, "+30% VÀNG TỪ HỆ THỐNG!", "#d98200", "#fff4c2", easeOut((p - 0.42) / 0.14));
      }
      break;
    }

    case "protect_planet_turns":
    default: {
      const tiles = drawBoardTiles(ctx, W, H, 5, 2, -1);
      const mid = tiles[2];
      drawHouse(ctx, mid.x, mid.y - 10, 3, "#24a8ff", 0);

      if (p > 0.14) {
        const dp = easeOut((p - 0.14) / 0.2);
        ctx.save();
        ctx.beginPath();
        ctx.arc(mid.x, mid.y - 24, 44 * dp, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(72, 224, 255, 0.22)";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#7ceeff";
        ctx.stroke();
        ctx.restore();
      }
      if (p > 0.38 && p < 0.78) {
        const ap = (p - 0.38) / 0.4;
        const ax = ap < 0.5
          ? W * 0.84 + (mid.x + 46 - W * 0.84) * (ap * 2)
          : mid.x + 46 + (W * 0.88 - (mid.x + 46)) * ((ap - 0.5) * 2);
        const ay = ap < 0.5
          ? mid.y - 40
          : mid.y - 40 - Math.sin((ap - 0.5) * Math.PI * 2) * 32;
        ctx.beginPath();
        ctx.arc(ax, ay, 10, 0, Math.PI * 2);
        ctx.fillStyle = "#ff4d6d";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (p > 0.56) {
        drawBadge(ctx, mid.x, mid.y - 80, "MIỄN NHIỄM PHÁ HOẠI!", "#1488e0", "#dcf4ff", easeOut((p - 0.56) / 0.14));
      }
      break;
    }
  }
}


export { renderSimulationFrame };
