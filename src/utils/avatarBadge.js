/**
 * Helper hiển thị Avatar 96x96 bo tròn sắc nét + hào quang blur ánh xạ từ chính ảnh.
 * Dùng CanvasTexture đã cắt tròn sẵn nên cuộn/di chuyển mượt mà không bị lỗi GeometryMask.
 */
export const AVATAR_TOTAL = 35;

export function normalizeAvatarId(avatarId) {
  const n = Math.max(1, Math.floor(Number(avatarId) || 1));
  return ((n - 1) % AVATAR_TOTAL) + 1;
}

export function avatarImagePath(avatarId) {
  const id = normalizeAvatarId(avatarId);
  return `assets/resources/Avatar/PNG/avatar_${String(id).padStart(2, "0")}.png`;
}

function drawClippedAvatar(cTex, srcImg, isCircle) {
  const sz = 96;
  const ctx = cTex.getContext();
  ctx.clearRect(0, 0, sz, sz);
  if (isCircle) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(sz / 2, sz / 2, sz / 2 - 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(srcImg, 0, 0, sz, sz);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(sz / 2, sz / 2, sz / 2 - 2.5, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
    ctx.stroke();
  } else {
    // Vẽ nguyên ảnh avatar trong suốt kèm đổ bóng mềm đồng bộ với Bảng Xếp Hạng
    const pad = 7;
    const drawSz = sz - pad * 2;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.30)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
    ctx.drawImage(srcImg, pad, pad - 1, drawSz, drawSz);
    ctx.restore();
  }
  cTex.refresh();
}

export function renderAvatarBadge(scene, {
  x,
  y,
  size = 44,
  avatarId = 1,
  depth = 10,
  push = null,
  glow = true,
  shape = "rounded",
} = {}) {
  const id = normalizeAvatarId(avatarId);
  const isCircle = shape === "circle";
  const shapeTag = isCircle ? "circ" : "sq";
  const rawKey  = `avatar_96_${id}`;
  const circKey = `avatar_${shapeTag}_${id}`;
  const glowKey = `avatar_glow_${id}`;

  const reg = (obj) => {
    if (typeof push === "function") push(obj);
    return obj;
  };

  let glowImg = null;
  let mainImg = null;
  let destroyed = false;

  const buildTextures = () => {
    const srcImg = scene.textures.get(rawKey)?.getSourceImage?.();
    if (!srcImg) return false;

    if (!scene.textures.exists(circKey)) {
      const cTex = scene.textures.createCanvas(circKey, 96, 96);
      drawClippedAvatar(cTex, srcImg, isCircle);
    }

    if (glow && !scene.textures.exists(glowKey)) {
      const sz = 128;
      const gTex = scene.textures.createCanvas(glowKey, sz, sz);
      const ctx = gTex.getContext();
      ctx.clearRect(0, 0, sz, sz);
      ctx.save();
      ctx.filter = "blur(9px) saturate(1.45) brightness(1.15)";
      ctx.drawImage(srcImg, 18, 18, sz - 36, sz - 36);
      ctx.restore();
      ctx.globalCompositeOperation = "destination-in";
      const grad = ctx.createRadialGradient(sz / 2, sz / 2, sz * 0.24, sz / 2, sz / 2, sz * 0.5);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.68, "rgba(255,255,255,0.72)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, sz, sz);
      ctx.globalCompositeOperation = "source-over";
      gTex.refresh();
    }
    return true;
  };

  const apply = () => {
    if (destroyed || !scene?.sys?.isActive?.() || !scene.textures?.exists(rawKey)) return;
    if (!buildTextures()) return;

    if (glow && scene.textures.exists(glowKey)) {
      const gSize = Math.round(size * 1.38);
      if (glowImg?.active) {
        glowImg.setTexture(glowKey).setDisplaySize(gSize, gSize);
      } else {
        glowImg = reg(scene.add.image(x, y, glowKey).setDisplaySize(gSize, gSize).setDepth(depth).setAlpha(0.85));
      }
    }

    if (scene.textures.exists(circKey)) {
      if (mainImg?.active) {
        mainImg.setTexture(circKey).setDisplaySize(size, size);
      } else {
        mainImg = reg(scene.add.image(x, y, circKey).setDisplaySize(size, size).setDepth(depth + 1));
      }
    }
  };

  const setAvatar = (newId) => {
    const nid = normalizeAvatarId(newId);
    const nRaw = `avatar_96_${nid}`;
    const nCirc = `avatar_${shapeTag}_${nid}`;
    const nGlow = `avatar_glow_${nid}`;

    const applyNew = () => {
      if (destroyed || !scene?.sys?.isActive?.() || !scene.textures?.exists(nRaw)) return;
      const srcImg = scene.textures.get(nRaw)?.getSourceImage?.();
      if (!srcImg) return;
      if (!scene.textures.exists(nCirc)) {
        const cTex = scene.textures.createCanvas(nCirc, 96, 96);
        drawClippedAvatar(cTex, srcImg, isCircle);
      }
      if (glow && !scene.textures.exists(nGlow)) {
        const sz = 128;
        const gTex = scene.textures.createCanvas(nGlow, sz, sz);
        const ctx = gTex.getContext();
        ctx.clearRect(0, 0, sz, sz);
        ctx.save();
        ctx.filter = "blur(9px) saturate(1.5) brightness(1.18)";
        ctx.drawImage(srcImg, 18, 18, sz - 36, sz - 36);
        ctx.restore();
        ctx.globalCompositeOperation = "destination-in";
        const grad = ctx.createRadialGradient(sz / 2, sz / 2, sz * 0.24, sz / 2, sz / 2, sz * 0.5);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.68, "rgba(255,255,255,0.72)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, sz, sz);
        ctx.globalCompositeOperation = "source-over";
        gTex.refresh();
      }
      if (glow && scene.textures.exists(nGlow)) {
        const gSize = Math.round(size * 1.38);
        if (glowImg?.active) glowImg.setTexture(nGlow).setDisplaySize(gSize, gSize);
        else glowImg = reg(scene.add.image(x, y, nGlow).setDisplaySize(gSize, gSize).setDepth(depth).setAlpha(0.85));
      }
      if (scene.textures.exists(nCirc)) {
        if (mainImg?.active) mainImg.setTexture(nCirc).setDisplaySize(size, size);
        else mainImg = reg(scene.add.image(x, y, nCirc).setDisplaySize(size, size).setDepth(depth + 1));
      }
    };

    if (scene.textures.exists(nRaw)) {
      applyNew();
    } else {
      scene.load.image(nRaw, avatarImagePath(nid));
      scene.load.once(`filecomplete-image-${nRaw}`, applyNew);
      scene.load.start();
    }
  };

  if (scene.textures.exists(rawKey)) {
    apply();
  } else {
    scene.load.image(rawKey, avatarImagePath(id));
    scene.load.once(`filecomplete-image-${rawKey}`, apply);
    scene.load.start();
  }

  return {
    setAvatar,
    getMainImage: () => mainImg,
    destroy: () => {
      destroyed = true;
      try { glowImg?.destroy(); } catch (_) {}
      try { mainImg?.destroy(); } catch (_) {}
    },
  };
}
