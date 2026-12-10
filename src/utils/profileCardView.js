/**
 * profileCardView.js — Shared 2-column Profile Card renderer
 * Dùng chung cho cả:
 *  - LobbyScene (_openMyProfilePanel -> Tab THÔNG TIN)
 *  - PlayerProfilePanel (xem hồ sơ bạn bè / người lạ trong FriendPanel, RoomScene, BoardScene)
 */
import { tarotLevelKey, tarotImagePath } from "./tarotLevel.js";
import { renderAvatarBadge } from "./avatarBadge.js";
import { drawCandyStripedFrame } from "./creamPanel.js";
import { drawRecessedInfoTray } from "./charSkillCard.js";
import { createPhaserVipBadge, fetchMyVipStatus, openVipModal } from "./vipBadge.js";
import { normalizeVipTier } from "../shared/vipTiers.js";
import EcoinManager from "../server/utils/ecoinManager.js";

function getStatOrbTex(scene, hexColor) {
  const key = `prof_stat_orb_v2_${hexColor.replace("#", "")}`;
  if (scene.textures.exists(key)) return key;
  const S = 22, DPR = 4;
  const big = document.createElement("canvas");
  big.width = S * DPR; big.height = S * DPR;
  const ctx = big.getContext("2d");
  ctx.scale(DPR, DPR);
  const cx = S / 2, cy = S / 2, r = 8.2;
  const num = parseInt(hexColor.replace("#", ""), 16);
  const rC = (num >> 16) & 0xff, gC = (num >> 8) & 0xff, bC = num & 0xff;
  const mix = (a, b, t) => Math.round(a + (b - a) * t);
  const rg = ctx.createRadialGradient(cx - 2.3, cy - 2.5, 0.9, cx, cy, r);
  rg.addColorStop(0, `rgb(${mix(rC,255,0.62)},${mix(gC,255,0.62)},${mix(bC,255,0.62)})`);
  rg.addColorStop(0.55, hexColor);
  rg.addColorStop(1, `rgb(${mix(rC,0,0.38)},${mix(gC,0,0.38)},${mix(bC,0,0.38)})`);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = rg; ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.beginPath(); ctx.ellipse(cx - 2.3, cy - 2.7, 2.3, 1.4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 1.8; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r + 0.8, 0, Math.PI * 2);
  ctx.lineWidth = 0.8; ctx.strokeStyle = "rgba(95,56,14,0.42)"; ctx.stroke();

  // Progressive downsample 88 -> 44 -> 22 chống mờ WebGL
  const mid = document.createElement("canvas");
  mid.width = 44; mid.height = 44;
  const mctx = mid.getContext("2d");
  mctx.imageSmoothingQuality = "high";
  mctx.drawImage(big, 0, 0, 44, 44);

  const out = document.createElement("canvas");
  out.width = 22; out.height = 22;
  const octx = out.getContext("2d");
  octx.imageSmoothingQuality = "high";
  octx.drawImage(mid, 0, 0, 22, 22);

  scene.textures.addCanvas(key, out);
  return key;
}

function getFriendRectBtnTex(scene, btnW, btnH, variant) {
  const key = `prof_rect_fbtn_v2_${variant}_${btnW}x${btnH}`;
  if (scene.textures.exists(key)) return key;
  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = btnW * dpr;
  cvs.height = btnH * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);
  const r = 11;
  const drawRR = (x, y, w, h, rad) => {
    ctx.beginPath();
    ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y);
    ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(x + rad, y + h);
    ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.arcTo(x, y, x + rad, y, rad);
    ctx.closePath();
  };

  drawRR(0.5, 0.5, btnW - 1, btnH - 1, r);
  ctx.fillStyle = variant === "blue" ? "#00467a" : "#444a52";
  ctx.fill();

  ctx.save();
  drawRR(2, 2, btnW - 4, btnH - 6, r - 1.5);
  ctx.clip();
  const baseG = ctx.createLinearGradient(0, 2, 0, btnH - 4);
  if (variant === "blue") {
    baseG.addColorStop(0, "#0082d6");
    baseG.addColorStop(1, "#005fa8");
  } else {
    baseG.addColorStop(0, "#7c828c");
    baseG.addColorStop(1, "#5d636c");
  }
  ctx.fillStyle = baseG;
  ctx.fillRect(0, 0, btnW, btnH);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(btnW, 0);
  ctx.lineTo(btnW, btnH * 0.52);
  ctx.quadraticCurveTo(btnW * 0.5, btnH * 0.36, 0, btnH * 0.52);
  ctx.closePath();
  const topG = ctx.createLinearGradient(0, 2, 0, btnH * 0.52);
  if (variant === "blue") {
    topG.addColorStop(0, "#24c6ff");
    topG.addColorStop(1, "#049ae8");
  } else {
    topG.addColorStop(0, "#b8bec6");
    topG.addColorStop(1, "#9096a0");
  }
  ctx.fillStyle = topG;
  ctx.fill();

  const botGlow = ctx.createLinearGradient(0, btnH - 11, 0, btnH - 3);
  botGlow.addColorStop(0, "rgba(255,255,255,0)");
  botGlow.addColorStop(1, variant === "blue" ? "rgba(110, 224, 255, 0.38)" : "rgba(255,255,255,0.22)");
  ctx.fillStyle = botGlow;
  ctx.fillRect(4, btnH - 11, btnW - 8, 8);

  ctx.save();
  ctx.translate(btnW - 14, 11);
  ctx.rotate(0.42);
  const sp = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 8.5);
  sp.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  sp.addColorStop(0.5, "rgba(255, 255, 255, 0.52)");
  sp.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.scale(1, 0.62);
  ctx.fillStyle = sp;
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  drawRR(2.2, 2.2, btnW - 4.4, btnH - 6.4, r - 1.6);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = variant === "blue" ? "rgba(170, 240, 255, 0.55)" : "rgba(255, 255, 255, 0.38)";
  ctx.stroke();

  scene.textures.addCanvas(key, cvs);
  return key;
}

/**
 * Dựng toàn bộ nội dung 2 cột của thẻ Thông Tin Cá Nhân / Thông Tin Người Chơi.
 */
export function renderProfileCardView(scene, {
  left,
  top,
  width,
  height,
  depth = 300,
  push = null,
  isAlive = () => true,
  isSelf = true,
  initialName = "Player",
  initialUsername = "",
  userId = null,
  avatarId = 1,
  onAddFriend = null,
} = {}) {
  const ownObjs = [];
  const reg = (o) => {
    ownObjs.push(o);
    if (typeof push === "function") push(o);
    return o;
  };

  const D      = depth;
  const GAP    = 12;
  const leftW  = Math.round((width - GAP) * 0.49);
  const rightW = width - GAP - leftW;
  const leftX  = left;
  const rightX = leftX + leftW + GAP;

  // ── CỘT TRÁI: Khay lõm tổng (Avatar + Name + Username | Sân khấu viền sọc) ──
  drawRecessedInfoTray(scene, reg, leftX + leftW / 2, top, leftW, height, 14).setDepth(D + 2);

  const headerH     = 74;
  const hdrPadL     = 28;
  const avBadgeSize = 50;
  const avBadgeX    = Math.round(leftX + hdrPadL + avBadgeSize / 2);
  const avBadgeY    = Math.round(top + headerH / 2);
  const avatarBadge = renderAvatarBadge(scene, {
    x: avBadgeX,
    y: avBadgeY,
    size: avBadgeSize,
    avatarId: avatarId || 1,
    depth: D + 5,
    push: reg,
    glow: true,
  });

  const nameAreaL = leftX + hdrPadL + avBadgeSize + 16;
  const vipSlotW  = 66;
  const nameAreaW = Math.max(96, (leftX + leftW - 14 - vipSlotW) - nameAreaL);
  const nameTopY  = Math.round(avBadgeY - 26);
  let nameBadgeImg = null;
  let vipBadgeObjs = [];
  let currentVipState = { vipTier: null, totalTopupVnd: 0, hasClaimable: false };

  const clearVipBadgeObjs = () => {
    vipBadgeObjs.forEach((o) => { try { o?.destroy?.(); } catch {} });
    vipBadgeObjs = [];
  };

  const renderHeaderVipBadge = (vipTier, { hasClaimable = false, totalTopupVnd = 0 } = {}) => {
    if (!isAlive()) return;
    clearVipBadgeObjs();
    const norm = normalizeVipTier(vipTier) || "F";
    currentVipState = { vipTier: norm, totalTopupVnd: Number(totalTopupVnd || 0), hasClaimable: !!hasClaimable };

    const badgeRightX = Math.round(leftX + leftW - 14);
    const badgeY = avBadgeY;

    const handleOpenVip = () => {
      openVipModal({
        scene,
        userId,
        readOnly: !isSelf,
        previewTier: norm,
        previewTopup: currentVipState.totalTopupVnd,
        onClaimed: (j) => {
          if (j?.ecoin_after != null) {
            try { EcoinManager.set(scene, Number(j.ecoin_after)); } catch {}
          }
          renderHeaderVipBadge(j?.vip_tier ?? norm, {
            hasClaimable: !!j?.has_claimable,
            totalTopupVnd: Number(j?.total_topup_vnd ?? currentVipState.totalTopupVnd),
          });
        },
      });
    };

    const addRedDot = (dx, dy) => {
      if (!isSelf || !hasClaimable) return;
      const dot = reg(scene.add.graphics().setDepth(D + 9));
      dot.fillStyle(0xef4444, 1);
      dot.fillCircle(dx, dy, 5.5);
      dot.lineStyle(1.6, 0xfffdf5, 1);
      dot.strokeCircle(dx, dy, 5.5);
      vipBadgeObjs.push(dot);
    };

    const h = norm === "VIP" ? 40 : 30;
    createPhaserVipBadge(scene, {
      x: badgeRightX,
      y: badgeY,
      tier: norm,
      height: h,
      originX: 1,
      originY: 0.5,
      depth: D + 7,
      push: (img) => {
        reg(img);
        vipBadgeObjs.push(img);
        img.setInteractive({ useHandCursor: true });
        img.on("pointerover", () => img.setScale(img.scaleX * 1.07, img.scaleY * 1.07));
        img.on("pointerout", () => {
          const baseInfo = img._vipBaseScale;
          if (baseInfo) img.setScale(baseInfo.sx, baseInfo.sy);
        });
        img.on("pointerup", handleOpenVip);
        img._vipBaseScale = { sx: img.scaleX, sy: img.scaleY };
        addRedDot(badgeRightX - 3, badgeY - h / 2 + 3);
      },
    });
  };

  if (isSelf && userId) {
    renderHeaderVipBadge("F", { hasClaimable: false });
    fetchMyVipStatus(userId).then((st) => {
      if (!st || !isAlive()) return;
      renderHeaderVipBadge(st.vip_tier, {
        hasClaimable: !!st.has_claimable,
        totalTopupVnd: st.total_topup_vnd || 0,
      });
    });
  }

  const setIdentity = (fullName, unameStr, uidOverride = userId) => {
    if (!isAlive()) return;
    try { nameBadgeImg?.destroy(); } catch (e) {}
    const safeName = String(fullName || "Player").slice(0, 18);
    const idText   = unameStr ? `ID: ${unameStr}` : (uidOverride ? `ID: #${uidOverride}` : "");
    const cw = Math.ceil(nameAreaW + 8);
    const ch = 52;
    const nbKey = `prof_id_hdr_shared_${uidOverride || 0}_${safeName}_${idText}_${cw}`;
    if (scene.textures.exists(nbKey)) scene.textures.remove(nbKey);

    const dpr = 2;
    const cvs = document.createElement("canvas");
    cvs.width = cw * dpr;
    cvs.height = ch * dpr;
    const ctx = cvs.getContext("2d");
    ctx.scale(dpr, dpr);

    let fSize = 18.5;
    ctx.font = `900 ${fSize}px Signika, Arial, sans-serif`;
    while (ctx.measureText(safeName).width > nameAreaW - 4 && fSize > 12.5) {
      fSize -= 0.5;
      ctx.font = `900 ${fSize}px Signika, Arial, sans-serif`;
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.save();
    ctx.shadowColor = "rgba(105, 62, 16, 0.45)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1.5;
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "rgba(110, 68, 20, 0.38)";
    ctx.strokeText(safeName, 4, 16);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(safeName, 4, 16);
    ctx.restore();

    if (idText) {
      ctx.save();
      ctx.font = "700 12.5px Signika, Arial, sans-serif";
      ctx.shadowColor = "rgba(105, 62, 16, 0.35)";
      ctx.shadowBlur = 2;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = "#fffdf5";
      ctx.fillText(idText, 4, 38);
      ctx.restore();
    }

    scene.textures.addCanvas(nbKey, cvs);
    nameBadgeImg = reg(
      scene.add.image(nameAreaL - 4, nameTopY, nbKey)
        .setOrigin(0, 0).setDisplaySize(cw, ch).setDepth(D + 5)
    );
  };
  setIdentity(initialName, initialUsername, userId);

  // Sân khấu nhân vật viền sọc trắng–xanh 3D
  const STAGE_PAD_X = 10;
  const AVT_LEFT = leftX + STAGE_PAD_X;
  const AVT_TOP  = top + headerH;
  const AVT_W    = leftW - STAGE_PAD_X * 2;
  const AVT_H    = height - headerH - 12;
  const AVX      = Math.round(AVT_LEFT + AVT_W / 2);
  const AVY      = Math.round(AVT_TOP + AVT_H / 2);

  const stagePad = 5;
  const maskG = scene.make.graphics({ add: false });
  maskG.fillStyle(0xffffff);
  maskG.fillRoundedRect(AVT_LEFT + stagePad, AVT_TOP + stagePad, AVT_W - stagePad * 2, AVT_H - stagePad * 2, 11);
  const geomMask = maskG.createGeometryMask();
  reg(maskG);

  const avBg = reg(scene.add.graphics().setDepth(D + 3));
  avBg.fillGradientStyle(0x1b4d82, 0x1b4d82, 0x0d2746, 0x0d2746, 1);
  avBg.fillRoundedRect(AVT_LEFT + stagePad, AVT_TOP + stagePad, AVT_W - stagePad * 2, AVT_H - stagePad * 2, 11);

  drawCandyStripedFrame(scene, {
    left: AVT_LEFT,
    top: AVT_TOP,
    width: AVT_W,
    height: AVT_H,
    radius: 14,
    borderWidth: 5,
    depth: D + 5,
    push: reg,
  });

  let bgImgObj = null;
  let charSpriteObj = null;
  let charPlaceholder = null;
  const DEFAULT_BG_PATH = "assets/ui/backgrounds/bg_00.png";

  const setBackground = (bgKey, bgPath) => {
    if (!isAlive()) return;
    const doShow = (key) => {
      if (!isAlive()) return;
      if (!scene.textures.exists(key) || scene.textures.get(key).key === "__MISSING") return;
      avBg.clear();
      try { bgImgObj?.destroy(); } catch (e) {}
      const img = reg(scene.add.image(AVX, AVY, key).setDepth(D + 3).setMask(geomMask));
      const tex = scene.textures.get(key);
      const ia  = tex.source[0].width / tex.source[0].height;
      const fa  = AVT_W / AVT_H;
      img.setDisplaySize(ia > fa ? AVT_H * ia : AVT_W, ia > fa ? AVT_H : AVT_W / ia);
      bgImgObj = img;
      charSpriteObj?.setDepth(D + 4);
    };

    const loadBg = (key, path, onFail) => {
      if (scene.textures.exists(key) && scene.textures.get(key).key !== "__MISSING") {
        doShow(key); return;
      }
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.load.once(`filecomplete-image-${key}`, () => doShow(key));
      scene.load.once("loaderror", (file) => {
        if (file?.key === key) {
          try { scene.textures.remove(key); } catch (e) {}
          onFail?.();
        }
      });
      scene.load.image(key, path);
      if (!scene.load.isLoading()) scene.load.start();
    };

    if (bgKey && bgPath) {
      const safePath = bgPath.startsWith("assets/") ? bgPath
        : bgPath.startsWith("/") ? bgPath.slice(1)
        : `assets/ui/backgrounds/${bgPath.split("/").pop()}`;
      loadBg(bgKey, safePath, () => loadBg("profile_bg_default", DEFAULT_BG_PATH, null));
    } else {
      loadBg("profile_bg_default", DEFAULT_BG_PATH, null);
    }
  };

  const setCharacter = (rawCharName, skinId = 1, { animate = true } = {}) => {
    if (!isAlive() || !rawCharName || rawCharName === "Unknown") return;
    const charName = String(rawCharName).replace(/ /g, "_");
    const skin = skinId || 1;
    const fk0 = `${charName}_${skin}_idle_000`;

    const doSpawn = () => {
      if (!isAlive() || !scene.textures.exists(fk0)) return;
      try { charPlaceholder?.destroy(); } catch (e) {}
      try { charSpriteObj?.destroy(); } catch (e) {}
      const srcImg = scene.textures.get(fk0).getSourceImage();
      const charScale = Math.min((AVT_W - 20) / srcImg.width, (AVT_H - 20) / srcImg.height) * 0.78;
      const sp = reg(
        scene.add.sprite(AVX, AVY + Math.round(AVT_H * 0.05), fk0)
          .setScale(charScale)
          .setDepth(D + 4)
          .setMask(geomMask)
      );
      if (animate) {
        const ak = `${charName}_${skin}_idle`;
        let allFramesReady = true;
        for (let i = 0; i < 18; i++) {
          if (!scene.textures.exists(`${charName}_${skin}_idle_${String(i).padStart(3, "0")}`)) {
            allFramesReady = false; break;
          }
        }
        if (allFramesReady) {
          if (!scene.anims.exists(ak)) {
            const frames = [];
            for (let i = 0; i < 18; i++)
              frames.push({ key: `${charName}_${skin}_idle_${String(i).padStart(3, "0")}` });
            scene.anims.create({ key: ak, frames, frameRate: 12, repeat: -1 });
          }
          sp.play(ak);
        }
      }
      charSpriteObj = sp;
    };

    if (scene.textures.exists(fk0) && scene.textures.get(fk0).key !== "__MISSING") {
      doSpawn();
    } else {
      try { charPlaceholder?.destroy(); } catch (e) {}
      charPlaceholder = reg(
        scene.add.text(AVX, AVY, "...", { fontFamily: "Signika", fontSize: "20px", color: "#fff" })
          .setOrigin(0.5).setDepth(D + 4)
      );
      const count = animate ? 18 : 1;
      for (let i = 0; i < count; i++) {
        const num = String(i).padStart(3, "0");
        const k   = `${charName}_${skin}_idle_${num}`;
        if (!scene.textures.exists(k)) {
          scene.load.image(k, `./assets/characters/${charName}/${charName}_${skin}/PNG/PNG Sequences/Idle/0_${charName}_Idle_${num}.png`);
        }
      }
      scene.load.once(animate ? "complete" : `filecomplete-image-${fk0}`, doSpawn);
      if (!scene.load.isLoading()) scene.load.start();
    }
  };

  // ── CỘT PHẢI (TRÊN): Khay lõm chỉ số gọn + 2 Thẻ Tarot lớn ───────
  const botRowH = 64;
  const botGap  = 10;
  const topBoxH = height - botRowH - botGap;
  drawRecessedInfoTray(scene, reg, rightX + rightW / 2, top, rightW, topBoxH, 14).setDepth(D + 2);

  const statHalfW = rightW / 2;
  const statRowY  = top + 22;
  reg(scene.add.image(rightX + 20, statRowY, getStatOrbTex(scene, "#3b82f6")).setDisplaySize(20, 20).setDepth(D + 4));
  reg(scene.add.text(rightX + 35, statRowY - 8, "Tỷ lệ thắng", {
    fontFamily: "Signika", fontSize: "10.5px", color: "#7a5422", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 4));
  const winRateTxt = reg(scene.add.text(rightX + 35, statRowY + 7, "—", {
    fontFamily: "Signika", fontSize: "14px", color: "#3d1f02", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 4));

  const miniBarX = rightX + 76;
  const miniBarY = statRowY + 6;
  const miniBarW = Math.max(40, statHalfW - 86);
  const barBgG = reg(scene.add.graphics().setDepth(D + 3));
  barBgG.fillStyle(0xb89040, 0.32);
  barBgG.fillRoundedRect(miniBarX, miniBarY, miniBarW, 4.5, 2.2);
  const barFillG = reg(scene.add.graphics().setDepth(D + 4));

  const col2X = rightX + statHalfW;
  reg(scene.add.image(col2X + 14, statRowY, getStatOrbTex(scene, "#a855f7")).setDisplaySize(20, 20).setDepth(D + 4));
  reg(scene.add.text(col2X + 29, statRowY - 8, "Tham gia", {
    fontFamily: "Signika", fontSize: "10.5px", color: "#7a5422", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 4));
  const joinDateTxt = reg(scene.add.text(col2X + 29, statRowY + 7, "—", {
    fontFamily: "Signika", fontSize: "13.5px", color: "#3d1f02", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 4));

  const divG = reg(scene.add.graphics().setDepth(D + 3));
  divG.fillStyle(0xb68d4c, 0.32);
  divG.fillRect(rightX + 14, top + 44, rightW - 28, 1.2);

  // Khu vực 2 Thẻ Tarot lớn song song
  const cardAreaTop = top + 52;
  const cardAreaH   = topBoxH - 60;
  const CARD_GAP    = 14;
  const cardW       = Math.min(134, Math.floor((rightW - 28 - CARD_GAP) / 2));
  const cardH       = Math.min(cardAreaH - 26, Math.round(cardW * 1.44));
  const cardCY      = Math.round(cardAreaTop + (cardAreaH - 20) / 2);
  const c1cx        = Math.round(rightX + rightW / 2 - (cardW + CARD_GAP) / 2);
  const c2cx        = Math.round(rightX + rightW / 2 + (cardW + CARD_GAP) / 2);

  let tarotObjs = [];
  const clearTarotObjs = () => {
    tarotObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
    tarotObjs = [];
  };

  const setTarotCards = (rawCards) => {
    if (!isAlive()) return;
    clearTarotObjs();
    const cards = (rawCards || []).slice(0, 2);
    if (cards.length === 0) {
      tarotObjs.push(reg(scene.add.text(rightX + rightW / 2, cardAreaTop + cardAreaH / 2,
        "Chưa trang bị thẻ bài", {
        fontFamily: "Signika", fontSize: "14px",
        color: "#8a6a30", fontStyle: "bold", align: "center",
      }).setOrigin(0.5).setDepth(D + 4)));
      return;
    }

    const centers = cards.length === 1 ? [Math.round(rightX + rightW / 2)] : [c1cx, c2cx];
    centers.forEach((cx, i) => {
      const card = cards[i];
      if (!card) return;
      const id   = card.id || card.tarot_id;
      const lvl  = Number(card.level) >= 2 ? 2 : 1;
      const key  = tarotLevelKey(id, lvl, false);
      const key2 = tarotLevelKey(id, lvl, true);

      const sg = reg(scene.add.graphics().setDepth(D + 3));
      sg.fillStyle(0x2a1400, 0.26);
      sg.fillRoundedRect(cx - cardW / 2 + 2.5, cardCY - cardH / 2 + 4, cardW, cardH, 9);
      tarotObjs.push(sg);

      const doRenderCard = (usedKey) => {
        if (!isAlive()) return;
        const tex = scene.textures.get(usedKey);
        if (!tex || tex.key === "__MISSING") return;
        const asp = tex.source[0].width / tex.source[0].height;
        let dw = cardW, dh = cardW / asp;
        if (dh > cardH) { dh = cardH; dw = cardH * asp; }
        tarotObjs.push(reg(scene.add.image(cx, cardCY, usedKey).setDisplaySize(dw, dh).setDepth(D + 4)));
        if (card.name) {
          tarotObjs.push(reg(scene.add.text(cx, cardCY + dh / 2 + 7, card.name, {
            fontFamily: "Signika", fontSize: "12.5px",
            fontStyle: "bold", color: "#4a2400", align: "center",
            wordWrap: { width: cardW + 10 },
          }).setOrigin(0.5, 0).setDepth(D + 4)));
        }
      };

      const tryLoad = (k, path, fallbackK, fallbackPath) => {
        if (scene.textures.exists(k) && scene.textures.get(k).key !== "__MISSING") {
          doRenderCard(k); return;
        }
        scene.load.once(`filecomplete-image-${k}`, () => doRenderCard(k));
        scene.load.once("loaderror", (f) => {
          if (f?.key !== k) return;
          if (scene.textures.exists(fallbackK)) { doRenderCard(fallbackK); return; }
          scene.load.once(`filecomplete-image-${fallbackK}`, () => doRenderCard(fallbackK));
          scene.load.image(fallbackK, fallbackPath);
          if (!scene.load.isLoading()) scene.load.start();
        });
        scene.load.image(k, path);
        if (!scene.load.isLoading()) scene.load.start();
      };

      tryLoad(key, tarotImagePath(id, lvl, false), key2, tarotImagePath(id, lvl, true));
    });
  };

  // ── CỘT PHẢI (ĐÁY): Khay Số trận / Thắng + Nút "Kết bạn" bo góc vuông 3D ──
  const botY     = top + topBoxH + botGap;
  const btnGap   = 10;
  const statBoxW = Math.round((rightW - btnGap) * 0.56);
  const btnW     = rightW - btnGap - statBoxW;

  drawRecessedInfoTray(scene, reg, rightX + statBoxW / 2, botY, statBoxW, botRowH, 12).setDepth(D + 2);
  const gamesTxt = reg(scene.add.text(rightX + 14, botY + 20, "Số trận: ...", {
    fontFamily: "Signika", fontSize: "14.5px", color: "#4a2400", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 4));
  const winsTxt = reg(scene.add.text(rightX + 14, botY + 44, "Thắng: ...", {
    fontFamily: "Signika", fontSize: "14.5px", color: "#4a2400", fontStyle: "bold",
  }).setOrigin(0, 0.5).setDepth(D + 4));

  const btnCX   = rightX + statBoxW + btnGap + btnW / 2;
  const btnCY   = botY + botRowH / 2;
  const blueKey = getFriendRectBtnTex(scene, btnW, botRowH, "blue");
  const grayKey = getFriendRectBtnTex(scene, btnW, botRowH, "gray");

  let fbObjs = [];
  const setFriendDisabled = (disabled) => {
    if (!isAlive()) return;
    fbObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
    fbObjs = [];
    const texKey = disabled ? grayKey : blueKey;
    const img = reg(scene.add.image(btnCX, btnCY, texKey).setDisplaySize(btnW, botRowH).setDepth(D + 4));
    const txt = reg(scene.add.text(btnCX, btnCY - 1, "Kết bạn", {
      fontFamily: "Signika", fontSize: "19px",
      color: "#ffffff", fontStyle: "bold",
      stroke: disabled ? "#2f353d" : "#002d54",
      strokeThickness: 4,
      shadow: { offsetX: 0, offsetY: 1.5, color: "rgba(0,0,0,0.45)", blur: 2, fill: true },
    }).setOrigin(0.5).setDepth(D + 5));
    fbObjs.push(img, txt);

    if (!disabled && typeof onAddFriend === "function") {
      const baseSX = img.scaleX;
      const baseSY = img.scaleY;
      const zone = reg(scene.add.zone(btnCX, btnCY, btnW, botRowH)
        .setInteractive({ cursor: "pointer" }).setDepth(D + 6));
      fbObjs.push(zone);
      zone
        .on("pointerover", () => { img.setScale(baseSX * 1.03, baseSY * 1.03); txt.setScale(1.03); })
        .on("pointerout",  () => { img.setScale(baseSX, baseSY); txt.setScale(1); })
        .on("pointerdown", () => {
          img.setScale(baseSX * 0.96, baseSY * 0.96);
          txt.setScale(0.96);
          onAddFriend();
        })
        .on("pointerup", () => { img.setScale(baseSX, baseSY); txt.setScale(1); });
    }
  };
  setFriendDisabled(isSelf);

  const setStats = ({ totalGames = 0, totalWins = 0, createdAt = null, elo = null, vipTier = undefined, totalTopupVnd = undefined, error = null } = {}) => {
    if (!isAlive()) return;
    if (vipTier !== undefined) {
      renderHeaderVipBadge(vipTier, {
        hasClaimable: currentVipState.hasClaimable,
        totalTopupVnd: totalTopupVnd ?? currentVipState.totalTopupVnd,
      });
    }
    if (error) { gamesTxt.setText(error); return; }
    gamesTxt.setText(`Số trận: ${totalGames}`);
    winsTxt.setText(`Thắng: ${totalWins}`);
    const rate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;
    winRateTxt.setText(`${rate}%`);

    barFillG.clear();
    const fillW = Math.max(0, Math.min(1, rate / 100)) * miniBarW;
    if (fillW > 0) {
      const color = rate >= 60 ? 0x22c55e : rate >= 40 ? 0xf59e0b : 0xef4444;
      barFillG.fillStyle(color, 1);
      barFillG.fillRoundedRect(miniBarX, miniBarY, fillW, 4.5, 2.2);
    }

    if (createdAt) {
      const d = new Date(createdAt);
      joinDateTxt.setText(d.toLocaleDateString("vi-VN", {
        day: "2-digit", month: "2-digit", year: "numeric",
      }));
    } else if (elo != null) {
      joinDateTxt.setText(`${elo} ELO`);
    } else {
      joinDateTxt.setText("N/A");
    }
  };

  return {
    setIdentity,
    setAvatar: (id) => avatarBadge?.setAvatar?.(id),
    setBackground,
    setCharacter,
    setStats,
    setVipBadge: renderHeaderVipBadge,
    setTarotCards,
    setFriendDisabled,
    destroy: () => {
      clearTarotObjs();
      clearVipBadgeObjs();
      ownObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
      ownObjs.length = 0;
    },
  };
}
