// ═══════════════════════════════════════════════════════════════════════════
//  TarotModalSystem.js  — v2 (COMPLETE)
//  Hệ thống modal thẻ bài Tarot — hoàn chỉnh với validation + targeting
//
//  Tích hợp: this.tarotModal = new TarotModalSystem(scene)
import { playBoardTarotSound } from "../../utils/clickSound.js";
import { getTarotLevel, tarotLevelKey, ensureTarotLevelTexture } from "../../utils/tarotLevel.js";
import { createCandyPillButton } from "../../utils/candyButton.js";

/** Mũi tên xanh lá 3D bóng bẩy chỉ xuống (HiDPI 2x) giống hệt ảnh mẫu Hoán đổi / Giải tỏa */
function buildGreenTargetArrowTex(scene, width = 36, height = 44, hovered = false) {
  const w = Math.max(24, Math.round(width));
  const h = Math.max(28, Math.round(height));
  const pad = 10;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const key = `tarot_green_arrow_v1_${w}x${h}_${hovered ? 1 : 0}`;
  if (scene.textures.exists(key)) return { key, w: cw, h: ch, pad };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = cw * dpr;
  cvs.height = ch * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const cx = cw / 2;
  const topY = pad + 2;
  const botY = pad + h - 2;
  const shaftW = w * 0.44;
  const headW = w * 0.96;
  const headStartY = topY + (botY - topY) * 0.48;

  const traceArrow = () => {
    ctx.beginPath();
    ctx.moveTo(cx - shaftW / 2, topY);
    ctx.lineTo(cx + shaftW / 2, topY);
    ctx.lineTo(cx + shaftW / 2, headStartY);
    ctx.lineTo(cx + headW / 2, headStartY);
    ctx.lineTo(cx, botY);
    ctx.lineTo(cx - headW / 2, headStartY);
    ctx.lineTo(cx - shaftW / 2, headStartY);
    ctx.closePath();
  };

  // 1. Đổ bóng mềm + hào quang xanh khi hover
  ctx.save();
  ctx.shadowColor = hovered ? "rgba(154, 255, 56, 0.85)" : "rgba(10, 38, 4, 0.65)";
  ctx.shadowBlur = hovered ? 12 : 7;
  ctx.shadowOffsetY = hovered ? 2 : 3;
  traceArrow();
  ctx.fillStyle = "#225c04";
  ctx.fill();
  ctx.restore();

  // 2. Viền tối đậm bên ngoài giúp mũi tên tách rõ cả trên nền tuyết trắng lẫn nền tối
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  traceArrow();
  ctx.strokeStyle = hovered ? "#eaffb8" : "#1d5204";
  ctx.lineWidth = hovered ? 4.4 : 4.2;
  ctx.stroke();
  ctx.restore();

  // 3. Thân mũi tên xanh lá mạ chuyển sắc 3D căng bóng
  ctx.save();
  traceArrow();
  const bodyG = ctx.createLinearGradient(0, topY, 0, botY);
  if (hovered) {
    bodyG.addColorStop(0.0, "#e5ff70");
    bodyG.addColorStop(0.45, "#92ee1f");
    bodyG.addColorStop(1.0, "#4fb807");
  } else {
    bodyG.addColorStop(0.0, "#c8ff4a");
    bodyG.addColorStop(0.46, "#78d912");
    bodyG.addColorStop(1.0, "#3b9904");
  }
  ctx.fillStyle = bodyG;
  ctx.fill();
  ctx.clip();

  // Dải sáng kính nửa trên thân mũi tên
  const glossG = ctx.createLinearGradient(0, topY, 0, headStartY + 4);
  glossG.addColorStop(0.0, "rgba(255, 255, 255, 0.65)");
  glossG.addColorStop(0.65, "rgba(255, 255, 255, 0.14)");
  glossG.addColorStop(1.0, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glossG;
  ctx.fillRect(pad, topY, w, (botY - topY) * 0.56);

  // Vệt sáng cạnh trái tạo khối 3D
  ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
  ctx.fillRect(cx - shaftW / 2 + 1.2, topY + 1, shaftW * 0.28, headStartY - topY);
  ctx.restore();

  // 4. Viền nội vi trắng ánh vàng mảnh giống mũi tên chuẩn game
  ctx.save();
  ctx.lineJoin = "round";
  traceArrow();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  scene.textures.addCanvas(key, cvs);
  return { key, w: cw, h: ch, pad };
}

/** Dải banner hướng dẫn chọn mục tiêu ở giữa phía trên ("Chọn nhà đối phương" / "Chọn nhà của mình") */
function buildTargetPromptRibbonTex(scene, width = 540, height = 56) {
  const w = Math.max(260, Math.round(width));
  const h = Math.max(40, Math.round(height));
  const key = `tarot_prompt_ribbon_v1_${w}x${h}`;
  if (scene.textures.exists(key)) return { key, w, h };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = w * dpr;
  cvs.height = h * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  // Nền kính tối xanh hoàng gia tan mờ mượt về 2 đầu giống ảnh mẫu
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.00, "rgba(4, 14, 30, 0)");
  bg.addColorStop(0.18, "rgba(5, 19, 42, 0.78)");
  bg.addColorStop(0.50, "rgba(4, 17, 38, 0.88)");
  bg.addColorStop(0.82, "rgba(5, 19, 42, 0.78)");
  bg.addColorStop(1.00, "rgba(4, 14, 30, 0)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Đường viền ánh sáng xanh băng trên & dưới mờ dần 2 đầu
  const line = ctx.createLinearGradient(0, 0, w, 0);
  line.addColorStop(0.00, "rgba(56, 189, 248, 0)");
  line.addColorStop(0.18, "rgba(56, 189, 248, 0.65)");
  line.addColorStop(0.50, "rgba(186, 236, 255, 0.92)");
  line.addColorStop(0.82, "rgba(56, 189, 248, 0.65)");
  line.addColorStop(1.00, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = line;
  ctx.fillRect(0, 1, w, 1.8);
  ctx.fillRect(0, h - 2.8, w, 1.8);

  scene.textures.addCanvas(key, cvs);
  return { key, w, h };
}

/** Vầng sáng spotlight mềm dưới chân Tinh Cầu mục tiêu */
function buildTargetOrbSpotTex(scene, size = 110, rgb = [132, 242, 62]) {
  const s = Math.max(64, Math.round(size));
  const key = `tarot_orb_spot_v1_${s}_${rgb.join("_")}`;
  if (scene.textures.exists(key)) return { key, size: s };

  const dpr = 2;
  const cvs = document.createElement("canvas");
  cvs.width = s * dpr;
  cvs.height = s * dpr;
  const ctx = cvs.getContext("2d");
  ctx.scale(dpr, dpr);

  const cx = s / 2;
  const cy = s / 2;
  const r = s / 2;
  const rg = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
  rg.addColorStop(0.00, `rgba(255, 255, 255, 0.55)`);
  rg.addColorStop(0.38, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.44)`);
  rg.addColorStop(0.72, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.14)`);
  rg.addColorStop(1.00, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, s, s);

  scene.textures.addCanvas(key, cvs);
  return { key, size: s };
}
//
//  Thay thế hoàn toàn file TarotModalSystem.js cũ.
// ═══════════════════════════════════════════════════════════════════════════

export default class TarotModalSystem {
  constructor(scene) {
    this.scene  = scene;
    this._objs  = [];
    this._timer = null;
    this._open  = false;
    this._hidPowerDice = false;

    
    // Targeting state
    this._targetingListener   = null;
    this._secondaryListener   = null;
    this._targetingEscHandler = null;
    this._targetingMode       = null;
    this._selectedEnemyCell   = null;
    this._swapCard            = null;
    this._enemyCells          = [];
    this._elevatedOrbRefs     = [];
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  PUBLIC API
  // ─────────────────────────────────────────────────────────────────────────

  open(focusTarotId = null) {
    if (this._open || this._targetingMode) { this.close(); return; }

    const sc    = this.scene;
    const myUid = sc._myUserId();
    const me    = (sc.gamePlayers || []).find(p => Number(p.user_id) === Number(myUid));
    if (!me) return;

    // ── Kiểm tra điều kiện chung ──────────────────────────────────────────
    if (!sc._canUseTarotNow()) {
      const myState = sc.tarotStateByUserId?.[myUid];
      const me2 = (sc.gamePlayers || []).find(p => Number(p.user_id) === Number(myUid));
      const activeIds = sc._normalizeTarotIds(me2?.active_tarot_ids);
      const runtime = myState?.tarot_runtime || {};

      // Tìm thẻ có cooldown thấp nhất để thông báo
      let minCd = Infinity;
      activeIds.forEach(id => {
        const left = Number(runtime[id]?.cooldown_turns_left ?? 0);
        if (left > 0 && left < minCd) minCd = left;
      });

      const reason = !sc.isMyTurn              ? "Chưa đến lượt của bạn"
                   : !sc.canRoll               ? "Không thể dùng thẻ sau khi đã tung xúc xắc"
                   : myState?.used_tarot_this_turn
                                               ? "Đã dùng thẻ trong lượt này"
                   : minCd !== Infinity        ? `Tất cả thẻ đang hồi chiêu — còn ${minCd} lần tung`
                   :                             "Không thể dùng thẻ lúc này";
      sc._showToast(`⚠️ ${reason}`, "#ff9999", 2000);
      return;
    }

    const activeIds = sc._normalizeTarotIds(me.active_tarot_ids);
    const allCards  = sc.tarotCardsByUserId?.[myUid] || [];
    const cards     = activeIds
      .map(id => allCards.find(c => Number(c.id) === Number(id)))
      .filter(Boolean);

    if (!cards.length) {
      sc._showToast("Bạn chưa được trang bị thẻ bài nào", "#ff9999", 1800);
      return;
    }

    // Tạm ẩn nút tung xúc xắc (PowerDice) để người chơi nhìn rõ toàn bộ thẻ bài
    if (sc.powerDice?.active && !sc.powerDice?.rolling) {
      this._hidPowerDice = true;
      sc.powerDice.hide();
    } else {
      this._hidPowerDice = false;
    }

    this._build(cards, me, activeIds, focusTarotId);
    this._open = true;
    this._startLiveCooldownTicker(cards, myUid);
  }

  /** Đóng giao diện chọn thẻ nhưng giữ nguyên trạng thái ẩn PowerDice khi chuyển sang chọn mục tiêu trên bàn cờ */
  _closePickerKeepTargeting() {
    this._hideCardTooltip();
    if (this._progressTween) {
      try { this._progressTween.stop(); } catch {}
      this._progressTween = null;
    }
    this._objs.forEach(o => { try { o?.destroy?.(); } catch {} });
    this._objs = [];
    this._cardUIs = [];
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    this._open = false;
  }

  _restorePowerDiceIfHidden() {
    if (this._hidPowerDice) {
      this._hidPowerDice = false;
      const sc = this.scene;
      if (sc?.isMyTurn && sc?.canRoll && !sc._quizPanelOpen && sc?.powerDice && !sc.powerDice.rolling) {
        sc.powerDice.showForMyTurn();
      }
    }
  }

  close() {
    this._hideCardTooltip();
    this._cleanupTargetingListeners();
    if (this._progressTween) {
      try { this._progressTween.stop(); } catch {}
      this._progressTween = null;
    }
    this._objs.forEach(o => { try { o?.destroy?.(); } catch {} });
    this._objs   = [];
    this._cardUIs = [];
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    this._open = false;
    // Tắt hiệu ứng tối map
    this.scene._stopDarkMapEffect?.();
    // Hiện lại nút tung xúc xắc nếu vẫn đang đến lượt và chưa tung
    this._restorePowerDiceIfHidden();
  }

  isOpen() { return this._open; }

  // ─────────────────────────────────────────────────────────────────────────
  //  BUILD MODAL — Thiết kế gọn gàng chuẩn game:
  //  Banner ngang phát sáng + 2 thẻ bài lớn nổi trực tiếp + Thanh tiến độ xanh + Nút "Để sau" vàng cam
  // ─────────────────────────────────────────────────────────────────────────

  _build(cards, me, activeIds, focusTarotId) {
    const sc          = this.scene;
    const { width, height } = sc.scale;
    const S           = sc.minRatio || 1;
    const D           = 600;
    const push        = o => { this._objs.push(o); return o; };

    this._cardUIs = [];

    // ── Backdrop tối phủ toàn bàn cờ ───────────────────────────────────────
    const backdrop = push(
      sc.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.72)
        .setDepth(D).setAlpha(0).setInteractive()
    );
    sc.tweens.add({ targets: backdrop, alpha: 1, duration: 200, ease: "Power2" });
    backdrop.on("pointerdown", () => this.close());

    // ── Bố cục căn giữa màn hình ──────────────────────────────────────────
    const CARD_W   = Math.round(264 * S);
    const CARD_H   = Math.round(384 * S);
    const GAP      = Math.round(36 * S);
    const BANNER_H = Math.round(62 * S);
    const BAR_H    = Math.round(8 * S);
    const BTN_H    = Math.round(50 * S);
    const TOTAL_H  = BANNER_H + 26 * S + CARD_H + 20 * S + BAR_H + 16 * S + BTN_H;

    const blockTop = Math.max(20 * S, height / 2 - TOTAL_H / 2);
    const bannerCY = blockTop + BANNER_H / 2;
    const cardCY   = blockTop + BANNER_H + 26 * S + CARD_H / 2;
    const barCY    = cardCY + CARD_H / 2 + 20 * S + BAR_H / 2;
    const closeBY  = barCY + BAR_H / 2 + 16 * S + BTN_H / 2;

    // ── Banner tiêu đề ngang mờ 2 đầu với đường viền sáng cyan ────────────
    const bannerW = Math.round(640 * S);
    const bannerKey = `tarot_modal_banner_${bannerW}x${BANNER_H}`;
    if (!sc.textures.exists(bannerKey)) {
      const cTex = sc.textures.createCanvas(bannerKey, bannerW, BANNER_H);
      const ctx = cTex.getContext();
      ctx.clearRect(0, 0, bannerW, BANNER_H);

      // Nền tối xanh đen mờ dần 2 đầu
      const bgGrad = ctx.createLinearGradient(0, 0, bannerW, 0);
      bgGrad.addColorStop(0,    "rgba(3, 16, 34, 0)");
      bgGrad.addColorStop(0.18, "rgba(3, 18, 38, 0.82)");
      bgGrad.addColorStop(0.5,  "rgba(5, 24, 52, 0.90)");
      bgGrad.addColorStop(0.82, "rgba(3, 18, 38, 0.82)");
      bgGrad.addColorStop(1,    "rgba(3, 16, 34, 0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, bannerW, BANNER_H);

      // Hai đường kẻ sáng cyan trên & dưới mờ dần 2 đầu
      const lineGrad = ctx.createLinearGradient(0, 0, bannerW, 0);
      lineGrad.addColorStop(0,    "rgba(56, 189, 248, 0)");
      lineGrad.addColorStop(0.22, "rgba(56, 189, 248, 0.72)");
      lineGrad.addColorStop(0.5,  "rgba(186, 230, 253, 0.95)");
      lineGrad.addColorStop(0.78, "rgba(56, 189, 248, 0.72)");
      lineGrad.addColorStop(1,    "rgba(56, 189, 248, 0)");
      ctx.fillStyle = lineGrad;
      ctx.fillRect(0, 0, bannerW, 2);
      ctx.fillRect(0, BANNER_H - 2, bannerW, 2);
      cTex.refresh();
    }

    const bannerImg = push(sc.add.image(width / 2, bannerCY, bannerKey).setDepth(D + 2).setAlpha(0));
    const bannerTxt = push(sc.add.text(width / 2, bannerCY, "Chọn vào thẻ bài để sử dụng", {
      fontFamily: "Signika",
      fontSize: Math.max(17, Math.round(22 * S)) + "px",
      color: "#ffffff",
      fontStyle: "bold",
      stroke: "#021329",
      strokeThickness: 3,
      shadow: { offsetX: 0, offsetY: 2, color: "#000000", blur: 6, fill: true },
    }).setOrigin(0.5).setDepth(D + 3).setAlpha(0));
    sc.tweens.add({ targets: [bannerImg, bannerTxt], alpha: 1, duration: 220, delay: 40 });

    // ── 2 Thẻ bài lớn nổi giữa màn hình ──────────────────────────────────
    const totalW = cards.length * CARD_W + (cards.length - 1) * GAP;
    const startX = width / 2 - totalW / 2;

    cards.forEach((card, index) => {
      const cardCX = startX + index * (CARD_W + GAP) + CARD_W / 2;
      const delay  = 70 + index * 70;
      const ui     = this._buildCard(card, cardCX, cardCY, CARD_W, CARD_H, S, D, push, delay, me);
      this._cardUIs.push({ card, ui, cx: cardCX, cy: cardCY });
    });

    // ── Thanh thời gian màu xanh lá mỏng ngay dưới 2 thẻ ──────────────────
    const barW = Math.round(220 * S);
    const barX = width / 2 - barW / 2;
    const barTrack = push(sc.add.graphics().setDepth(D + 3).setAlpha(0));
    barTrack.fillStyle(0x0b1622, 0.85);
    barTrack.fillRoundedRect(barX, barCY - BAR_H / 2, barW, BAR_H, BAR_H / 2);
    barTrack.lineStyle(1, 0x475569, 0.7);
    barTrack.strokeRoundedRect(barX, barCY - BAR_H / 2, barW, BAR_H, BAR_H / 2);

    const barFill = push(sc.add.graphics().setDepth(D + 4).setAlpha(0));
    const drawTimeBar = (ratio) => {
      if (!barFill?.active) return;
      barFill.clear();
      const fw = Math.max(0, (barW - 2) * Phaser.Math.Clamp(ratio, 0, 1));
      if (fw < 2) return;
      barFill.fillGradientStyle(0xa3e635, 0xa3e635, 0x65a30d, 0x65a30d, 1);
      barFill.fillRoundedRect(barX + 1, barCY - BAR_H / 2 + 1, fw, BAR_H - 2, (BAR_H - 2) / 2);
    };
    drawTimeBar(1);
    sc.tweens.add({ targets: [barTrack, barFill], alpha: 1, duration: 240, delay: 160 });

    const timerObj = { ratio: 1 };
    this._progressTween = sc.tweens.add({
      targets: timerObj,
      ratio: 0,
      duration: 15000,
      ease: "Linear",
      onUpdate: () => drawTimeBar(timerObj.ratio),
      onComplete: () => {
        if (this._open && !this._targetingMode) this.close();
      },
    });

    // ── Nút "Để sau" màu vàng cam bóng ────────────────────────────────────
    this._buildCloseBtn(width / 2, closeBY, S, D, push);
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  BUILD CARD — Thẻ bài full-bleed nổi trực tiếp trên nền tối (không khung đen dày)
  // ─────────────────────────────────────────────────────────────────────────

  _buildCard(card, cx, cy, CW, CH, S, D, push, delay, me) {
    const sc      = this.scene;
    const myUid   = sc._myUserId();
    const runtime = sc.tarotStateByUserId?.[myUid]?.tarot_runtime?.[card.id] || {};
    const remaining    = Math.max(0, Number(runtime.cooldown_turns_left ?? 0));
    const onCooldown   = remaining > 0;
    const usedThisTurn = !!(sc.tarotStateByUserId?.[myUid]?.used_tarot_this_turn);

    const left = cx - CW / 2;
    const top  = cy - CH / 2;
    const RAD  = Math.round(14 * S);
    const ui   = {};

    // Bóng đổ mềm phía sau thẻ
    const shadow = push(sc.add.graphics().setDepth(D + 2).setAlpha(0));
    shadow.fillStyle(0x000000, 0.5);
    shadow.fillRoundedRect(left + 4 * S, top + 8 * S, CW, CH, RAD);
    sc.tweens.add({ targets: shadow, alpha: 1, duration: 240, delay, ease: "Power2" });

    // Hào quang vàng dịu khi di chuột vào thẻ sẵn sàng
    const hoverGlow = push(sc.add.graphics().setDepth(D + 3).setAlpha(0));
    hoverGlow.lineStyle(5 * S, 0xfacc15, 0.45);
    hoverGlow.strokeRoundedRect(left - 3 * S, top - 3 * S, CW + 6 * S, CH + 6 * S, RAD + 2 * S);
    hoverGlow.lineStyle(2 * S, 0xfff3b0, 0.95);
    hoverGlow.strokeRoundedRect(left - 1 * S, top - 1 * S, CW + 2 * S, CH + 2 * S, RAD);

    // Cấp thẻ chính xác (ưu tiên dữ liệu từ server, fallback playerData)
    const lv = card.level != null ? (Number(card.level) >= 2 ? 2 : 1) : getTarotLevel(sc, card.id);

    // Ảnh thẻ lớn full-bleed (để thẻ bài tự tỏa sáng đúng thiết kế gốc)
    const lvlKey = tarotLevelKey(card.id, lv, false, card);
    const fallbackKey = sc.textures.exists(lvlKey)
      ? lvlKey
      : (!(lv >= 2 ? card.art_lv2 : card.art_lv1) && sc.textures.exists(`tarot_${card.id}`) && sc.textures.get(`tarot_${card.id}`).customData?.tarotLevel === lv
        ? `tarot_${card.id}`
        : null);

    const img = push(sc.add.image(cx, cy + 12 * S, fallbackKey || `tarot_${card.id}`)
      .setDepth(D + 5).setAlpha(0)
      .setTint(onCooldown ? 0x666666 : 0xffffff));

    let imgBaseScale = 1;
    const fitCardImage = (texKey) => {
      if (!img.scene || !sc.textures.exists(texKey)) return;
      img.setTexture(texKey);
      const nat = sc.textures.get(texKey).source[0];
      if (nat?.width && nat?.height) {
        imgBaseScale = Math.min(CW / nat.width, CH / nat.height);
        img.setScale(imgBaseScale);
      }
    };

    const popInCard = () => {
      sc.tweens.add({
        targets: img,
        alpha: 1,
        y: cy,
        duration: 260,
        delay,
        ease: "Back.easeOut",
      });
    };

    if (fallbackKey) {
      fitCardImage(fallbackKey);
      popInCard();
    } else {
      ensureTarotLevelTexture(sc, card.id, lv, false, (loadedKey) => {
        if (!img.scene) return;
        fitCardImage(loadedKey || `tarot_${card.id}`);
        popInCard();
      }, card);
    }
    ui.img = img;

    // Badge cấp LV1 / LV2 gọn đẹp ở góc dưới trái thẻ
    const lvW = Math.round(44 * S), lvH = Math.round(20 * S);
    const lvX = left + 10 * S, lvY = top + CH - lvH - 10 * S;
    const lvBg = push(sc.add.graphics().setDepth(D + 6).setAlpha(0));
    lvBg.fillStyle(lv >= 2 ? 0x7c3aed : 0x0369a1, 0.92);
    lvBg.fillRoundedRect(lvX, lvY, lvW, lvH, 6 * S);
    lvBg.lineStyle(1.4 * S, lv >= 2 ? 0xfde047 : 0x7dd3fc, 0.95);
    lvBg.strokeRoundedRect(lvX, lvY, lvW, lvH, 6 * S);
    const lvTxt = push(sc.add.text(lvX + lvW / 2, lvY + lvH / 2, `LV.${lv}`, {
      fontFamily: "Signika",
      fontSize: Math.max(10, Math.round(11.5 * S)) + "px",
      color: "#ffffff",
      fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 7).setAlpha(0));
    sc.tweens.add({ targets: [lvBg, lvTxt], alpha: 1, duration: 240, delay: delay + 60 });

    // Zone tương tác: hover phóng nhẹ + tỏa hào quang vàng + hiện mô tả, click dùng ngay
    const canUse = !onCooldown && !usedThisTurn;
    const cardZone = push(sc.add.zone(cx, cy, CW, CH)
      .setInteractive({ useHandCursor: canUse }).setDepth(D + 10));

    cardZone.on("pointerover", () => {
      if (canUse) {
        sc.tweens.add({ targets: hoverGlow, alpha: 1, duration: 120 });
        sc.tweens.add({ targets: img, scaleX: imgBaseScale * 1.045, scaleY: imgBaseScale * 1.045, y: cy - 6 * S, duration: 130, ease: "Sine.easeOut" });
      }
      this._showCardTooltip(card, lv, cx, cy, CW, CH, onCooldown, remaining, S, D);
    });
    cardZone.on("pointerout", () => {
      if (canUse) {
        sc.tweens.add({ targets: hoverGlow, alpha: 0, duration: 120 });
        sc.tweens.add({ targets: img, scaleX: imgBaseScale, scaleY: imgBaseScale, y: cy, duration: 130, ease: "Sine.easeOut" });
      }
      this._hideCardTooltip();
    });
    if (canUse) {
      cardZone.on("pointerdown", () => {
        this._hideCardTooltip();
        sc.tweens.add({
          targets: img,
          scaleX: imgBaseScale * 0.94,
          scaleY: imgBaseScale * 0.94,
          duration: 65,
          yoyo: true,
          onComplete: () => this._useCard(card),
        });
      });
    }

    // Overlay tối + số lượt hồi chiêu lớn nếu thẻ đang cooldown
    if (onCooldown) {
      const overlay = push(sc.add.graphics().setDepth(D + 7).setAlpha(0));
      overlay.fillStyle(0x000000, 0.56);
      overlay.fillRoundedRect(left, top, CW, CH, RAD);
      sc.tweens.add({ targets: overlay, alpha: 1, duration: 240, delay });

      const bigCD = push(sc.add.text(cx, cy - 8 * S, `${remaining}`, {
        fontFamily: "Signika",
        fontSize: Math.floor(62 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 6,
      }).setOrigin(0.5).setDepth(D + 8).setAlpha(0));

      const subCD = push(sc.add.text(cx, cy + 34 * S, `Còn ${remaining} lần tung`, {
        fontFamily: "Signika",
        fontSize: Math.max(12, Math.floor(14 * S)) + "px",
        color: "#fde68a",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 3,
      }).setOrigin(0.5).setDepth(D + 8).setAlpha(0));

      sc.tweens.add({ targets: [bigCD, subCD], alpha: 1, duration: 240, delay });
      ui.bigCD = bigCD;
    }

    return ui;
  }

  _showCardTooltip(card, lv, cx, cy, CW, CH, onCooldown, remaining, S, D) {
    this._hideCardTooltip();
    const sc = this.scene;
    const { width, height } = sc.scale;
    const tw = Math.round(300 * S);
    const padX = Math.round(14 * S);
    const padY = Math.round(10 * S);

    const cdLine = onCooldown
      ? `⏳ Đang hồi chiêu: còn ${remaining} lần đổ`
      : `⚡ Hồi chiêu: ${card.cooldown_turns ?? card.cooldown_seconds ?? 0} lần đổ`;

    const txt = sc.add.text(0, 0,
      `${card.name || `Thẻ ${card.id}`} (LV${lv})\n${card.description || "Không có mô tả"}\n${cdLine}`,
      {
        fontFamily: "Signika",
        fontSize: Math.max(11, Math.floor(13.5 * S)) + "px",
        color: "#f8fafc",
        align: "center",
        wordWrap: { width: tw - padX * 2 },
        lineSpacing: 3,
      }
    ).setOrigin(0.5, 0).setDepth(D + 22);

    const th = Math.ceil(txt.height + padY * 2);
    const tx = Math.max(tw / 2 + 12 * S, Math.min(width - tw / 2 - 12 * S, cx));
    // Ưu tiên hiện phía trên lá bài nếu đủ chỗ, hoặc ngay phía dưới
    let ty = cy - CH / 2 - th / 2 - 10 * S;
    if (ty - th / 2 < 10 * S) ty = Math.min(height - th / 2 - 10 * S, cy + CH / 2 + th / 2 + 10 * S);

    txt.setPosition(tx, ty - th / 2 + padY);

    const g = sc.add.graphics().setDepth(D + 21);
    g.fillStyle(0x0b162c, 0.96);
    g.fillRoundedRect(tx - tw / 2, ty - th / 2, tw, th, 12 * S);
    g.lineStyle(2 * S, onCooldown ? 0xfb923c : 0xfacc15, 0.95);
    g.strokeRoundedRect(tx - tw / 2, ty - th / 2, tw, th, 12 * S);

    this._cardTooltipObjs = [g, txt];
  }

  _hideCardTooltip() {
    if (!this._cardTooltipObjs) return;
    this._cardTooltipObjs.forEach(o => { try { o?.destroy?.(); } catch {} });
    this._cardTooltipObjs = [];
  }

  _drawCardBg(g, left, top, CW, CH, RAD, onCooldown, S) {
    g.clear();
    g.fillStyle(onCooldown ? 0x1a1a2e : 0x0d1b3e, 0.95);
    g.fillRoundedRect(left, top, CW, CH, RAD);
    g.lineStyle(2.5 * S, onCooldown ? 0x555555 : 0xf5c542, 1);
    g.strokeRoundedRect(left, top, CW, CH, RAD);
    g.lineStyle(1 * S, onCooldown ? 0x333333 : 0xc8901a, 0.45);
    g.strokeRoundedRect(left + 4 * S, top + 4 * S, CW - 8 * S, CH - 8 * S, RAD - 3 * S);
  }

  _drawCdBar(g, barX, barY, barW, barH, pct, onCooldown) {
    g.clear();
    if (pct <= 0) {
      g.fillStyle(0x00cc44, 1);
      g.fillRoundedRect(barX, barY, barW, barH, barH / 2);
      return;
    }
    const fillW = barW * pct;
    g.fillStyle(pct > 0.6 ? 0xff4444 : pct > 0.3 ? 0xff9900 : 0xffdd00, 1);
    g.fillRoundedRect(barX, barY, Math.max(fillW, 4), barH, barH / 2);
  }

  _buildUseButton(card, bx, by, CW, S, D, push) {
    const sc    = this.scene;
    const BTN_W = CW * 0.72;
    const BTN_H = 38 * S;

    const g = push(sc.add.graphics().setDepth(D + 5).setAlpha(0));
    const draw = (h) => {
      g.clear();
      g.fillStyle(0x000000, 0.3);
      g.fillRoundedRect(bx - BTN_W/2 + 3*S, by - BTN_H/2 + 5*S, BTN_W, BTN_H, BTN_H/2);
      g.fillGradientStyle(
        h ? 0xffcc00 : 0xff9900, h ? 0xffcc00 : 0xff9900,
        h ? 0xff7700 : 0xcc5500, h ? 0xff7700 : 0xcc5500, 1
      );
      g.fillRoundedRect(bx - BTN_W/2, by - BTN_H/2, BTN_W, BTN_H, BTN_H/2);
      g.fillStyle(0xffffff, h ? 0.35 : 0.20);
      g.fillRoundedRect(bx - BTN_W/2 + 6*S, by - BTN_H/2 + 4*S, BTN_W - 12*S, BTN_H*0.38, BTN_H/2 - 3*S);
      g.lineStyle(2*S, 0xffffff, 0.8);
      g.strokeRoundedRect(bx - BTN_W/2, by - BTN_H/2, BTN_W, BTN_H, BTN_H/2);
    };
    draw(false);
    sc.tweens.add({ targets: g, alpha: 1, duration: 280, delay: 200 });

    const txt = push(sc.add.text(bx, by, "✨  DÙNG THẺ", {
      fontFamily: "Signika", fontSize: Math.floor(17 * S) + "px",
      color: "#ffffff", fontStyle: "bold", stroke: "#663300", strokeThickness: 3
    }).setOrigin(0.5).setDepth(D + 6).setAlpha(0));
    sc.tweens.add({ targets: txt, alpha: 1, duration: 280, delay: 200 });

    const zone = push(sc.add.zone(bx, by, BTN_W + 10*S, BTN_H + 10*S)
      .setInteractive({ useHandCursor: true }).setDepth(D + 10));
    zone.on("pointerover",  () => draw(true));
    zone.on("pointerout",   () => draw(false));
    zone.on("pointerdown",  () => {
      sc.tweens.add({ targets: [g, txt], scaleX: 0.92, scaleY: 0.92, duration: 60, yoyo: true,
        onComplete: () => this._useCard(card) });
    });
  }

  _buildCloseBtn(bx, by, S, D, push) {
    const sc  = this.scene;
    const BW  = Math.round(188 * S);
    const BH  = Math.round(46 * S);

    const btn = createCandyPillButton(sc, {
      x: bx, y: by, w: BW, h: BH,
      label: "Để sau",
      variant: "orange",
      depth: D + 5,
      zoneDepth: D + 10,
      alpha: 0,
      onClick: () => this.close(),
    });
    push(btn.img);
    push(btn.zone);
    sc.tweens.add({ targets: btn.img, alpha: 1, duration: 240, delay: 180 });
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  USE CARD — dispatcher
  // ─────────────────────────────────────────────────────────────────────────

  _useCard(card) {
    const sc         = this.scene;
    const effectType = card.effect_type;

    // Phát âm thanh dùng thẻ — chỉ cho người dùng
    playBoardTarotSound(sc);

    // ── Validation client-side trước khi gửi ──────────────────────────────
    if (!sc._canUseTarotNow()) {
      sc._showToast("⚠️ Không thể dùng thẻ lúc này", "#ff9999", 1800);
      this.close();
      return;
    }

    switch (effectType) {

      // Công An & Nhận Trợ Giúp — chọn đối thủ mục tiêu (solo 1v1 tự chọn luôn)
      case 'skip_turn_enemy':
      case 'steal_cash_percent':
        this._enterEnemyPlayerTargeting(card);
        return;

      // Giải Tỏa — chọn tinh cầu đối thủ để phá
      case 'destroy_enemy_house':
        this._enterDestroyTargeting(card);
        return;

      // Hoán Đổi — 2 bước: chọn tinh cầu đối thủ rồi tinh cầu mình
      case 'swap_planet':
        this._enterSwapTargeting(card);
        return;

      // Bảo Vệ — chọn tinh cầu của mình để bọc khiên
      case 'protect_planet_turns':
      case 'tarot_liquidation':
        this._enterOwnPlanetTargeting(card);
        return;

      // Các thẻ không cần target: gửi thẳng
      // extra_roll | steal_cash_percent | move_forward_range |
      // tax_multiplier | recover_house_money
      default:
        this._sendTarotSimple(card);
        return;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  GỬII ĐƠN GIẢN (không cần targeting)
  // ─────────────────────────────────────────────────────────────────────────

  _sendTarotSimple(card) {
    const sc = this.scene;
    sc.socket.emit('game:use_tarot', {
      room_id:  sc.gameRoomId,
      tarot_id: card.id
    });
    this._flashEffect(() => this.close());
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  TARGETING: CÔNG AN — chọn người chơi đối thủ
  // ─────────────────────────────────────────────────────────────────────────

  _enterEnemyPlayerTargeting(card) {
    const sc    = this.scene;
    const myUid = sc._myUserId();
    this.close(); // đóng modal

    const myPlayer = (sc.gamePlayers || []).find(p => Number(p.user_id) === Number(myUid));
    const enemies = (sc.gamePlayers || []).filter(p => {
      if (Number(p.user_id) === Number(myUid)) return false;
      if (p.is_bankrupt || p.bankrupt) return false;
      if (myPlayer?.team && p.team && p.team === myPlayer.team) return false;
      return true;
    });
    if (!enemies.length) {
      sc._showToast("Không có đối thủ để chỉ định!", "#ff8888");
      return;
    }

    // Nếu chỉ có 1 đối thủ (1vs1) → gửi thẳng không cần chọn
    if (enemies.length === 1) {
      sc.socket.emit('game:use_tarot', {
        room_id:        sc.gameRoomId,
        tarot_id:       card.id,
        target_user_id: enemies[0].user_id
      });
      this._flashEffect(() => {});
      return;
    }

    // Team 2v2: hiển thị panel chọn người chơi
    this._showPlayerSelectPanel(card, enemies, (chosenUid) => {
      sc.socket.emit('game:use_tarot', {
        room_id:        sc.gameRoomId,
        tarot_id:       card.id,
        target_user_id: chosenUid
      });
      this._flashEffect(() => {});
    });
  }

  _showPlayerSelectPanel(card, enemies, onChoose) {
    const sc           = this.scene;
    const { width, height } = sc.scale;
    const S            = sc.minRatio || 1;
    const D            = 650;
    const panelObjs    = [];
    const pushP        = o => { panelObjs.push(o); this._objs.push(o); return o; };

    // Backdrop
    const bd = pushP(sc.add.rectangle(width/2, height/2, width, height, 0x000000, 0.72).setDepth(D).setInteractive());
    bd.on("pointerdown", () => { panelObjs.forEach(o => o?.destroy?.()); });

    const isSteal = card?.effect_type === 'steal_cash_percent';
    const titleStr = isSteal ? "Chọn đối thủ để lấy 20% vàng:" : "Chọn đối thủ:";
    pushP(sc.add.text(width/2, height/2 - 80*S, titleStr, {
      fontFamily: "Signika", fontSize: Math.floor(22*S) + "px", color: "#ffe28a", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D+1));

    enemies.forEach((enemy, i) => {
      const bx  = width/2;
      const by  = height/2 - 20*S + i * 60*S;
      const BW  = 320*S, BH = 48*S;
      const bg  = pushP(sc.add.graphics().setDepth(D+1));

      const draw = (h) => {
        bg.clear();
        bg.fillStyle(h ? 0x7744aa : 0x441177, 1);
        bg.fillRoundedRect(bx-BW/2, by-BH/2, BW, BH, BH/2);
        bg.lineStyle(2*S, 0xff88ff, 1);
        bg.strokeRoundedRect(bx-BW/2, by-BH/2, BW, BH, BH/2);
      };
      draw(false);

      const cashStr = isSteal && typeof sc._formatMoney === "function"
        ? ` — ${sc._formatMoney(enemy.cash || 0)}`
        : "";
      pushP(sc.add.text(bx, by, `👤 ${enemy.name}${cashStr}`, {
        fontFamily: "Signika", fontSize: Math.floor(17*S) + "px", color: "#ffffff", fontStyle: "bold"
      }).setOrigin(0.5).setDepth(D+2));

      const zone = pushP(sc.add.zone(bx, by, BW, BH).setInteractive({ useHandCursor: true }).setDepth(D+5));
      zone.on("pointerover",  () => draw(true));
      zone.on("pointerout",   () => draw(false));
      zone.on("pointerdown",  () => {
        panelObjs.forEach(o => { try { o?.destroy?.(); } catch {} });
        onChoose(enemy.user_id);
      });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  SPOTLIGHT TARGETING CHUNG (Hoán Đổi / Giải Tỏa / Bảo Vệ)
  //  Làm tối bàn cờ + làm sáng nổi bật các Tinh Cầu hợp lệ + Mũi tên xanh 3D nhấp nhô
  // ─────────────────────────────────────────────────────────────────────────

  _getEligibleTargetCells(kind = "enemy", { excludeProtected = true } = {}) {
    const sc = this.scene;
    const myUid = Number(sc._myUserId());
    const myPlayer = (sc.gamePlayers || []).find(p => Number(p.user_id) === myUid);
    const isTeam2v2 = sc._matchMode === "team_2v2" && myPlayer?.team_id != null;
    const cells = [];
    let skippedProtected = 0;

    Object.entries(sc.cellStates || {}).forEach(([rawIdx, cell]) => {
      const idx = Number(rawIdx);
      const ownerUid = Number(cell?.owner_user_id || 0);
      if (!ownerUid) return;

      if (kind === "enemy") {
        if (ownerUid === myUid) return;
        if (isTeam2v2) {
          const ownerPlayer = (sc.gamePlayers || []).find(p => Number(p.user_id) === ownerUid);
          if (ownerPlayer && ownerPlayer.team_id === myPlayer.team_id) return;
        }
      } else {
        if (ownerUid !== myUid) return;
      }

      if (excludeProtected && Number(cell.protected_turns || 0) > 0) {
        skippedProtected++;
        return;
      }
      if (sc.boardPath?.[idx]) cells.push(idx);
    });

    return { cells, skippedProtected };
  }

  _showPlanetSpotlightTargeting({ cellIndexes = [], promptText = "Chọn nhà đối phương", selectedEnemyIdx = null, onSelect, onCancel } = {}) {
    const sc = this.scene;
    const { width, height } = sc.scale;
    const S = sc.minRatio || 1;

    this._clearHighlightObjs();
    this._highlightObjs = [];
    this._elevatedOrbRefs = [];
    const pushH = (o) => { this._highlightObjs.push(o); return o; };

    // 1. Lớp tối mờ bàn cờ đặt ở depth 40 -> giữ nguyên HUD người chơi & số lượt (depth 50..65) luôn sáng rõ như ảnh mẫu
    const dim = pushH(
      sc.add.rectangle(width / 2, height / 2, width, height, 0x030814, 0.58)
        .setDepth(40)
        .setInteractive()
        .setAlpha(0)
    );
    sc.tweens.add({ targets: dim, alpha: 1, duration: 170, ease: "Quad.easeOut" });

    // 2. Dải hướng dẫn kính mờ giữa phía trên ngay dưới "X LƯỢT" ("Chọn nhà đối phương" / "Chọn nhà của mình")
    const ribW = Math.min(width * 0.56, Math.round(580 * S));
    const ribH = Math.round(54 * S);
    const ribY = Math.round(88 * S);
    const ribSpec = buildTargetPromptRibbonTex(sc, ribW, ribH);
    const ribImg = pushH(
      sc.add.image(width / 2, ribY - 10 * S, ribSpec.key)
        .setDisplaySize(ribSpec.w, ribSpec.h)
        .setDepth(520)
        .setAlpha(0)
    );
    const promptTxt = pushH(
      sc.add.text(width / 2, ribY - 10 * S, promptText, {
        fontFamily: "Signika, Arial, sans-serif",
        fontSize: Math.floor(28 * S) + "px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#04162e",
        strokeThickness: Math.max(3.5, Math.round(4.5 * S)),
        shadow: { offsetX: 0, offsetY: 2, color: "rgba(0, 12, 32, 0.85)", blur: 5, fill: true },
        padding: { top: 6, bottom: 6, left: 8, right: 8 },
        resolution: 2,
      }).setOrigin(0.5).setDepth(521).setAlpha(0)
    );
    sc.tweens.add({
      targets: [ribImg, promptTxt],
      y: ribY,
      alpha: 1,
      duration: 200,
      ease: "Cubic.easeOut",
    });

    // 3. Nút Hủy gọn phía dưới (trên thanh chat) + phím ESC để thoát an toàn
    const handleCancel = () => {
      this._cleanupTargetingListeners();
      this._restorePowerDiceIfHidden();
      if (typeof onCancel === "function") onCancel();
    };

    const cancelBtn = createCandyPillButton(sc, {
      x: Math.round(width / 2),
      y: Math.round(height - 114 * S),
      w: Math.round(126 * S),
      h: Math.round(38 * S),
      label: "HỦY",
      variant: "orange",
      depth: 522,
      zoneDepth: 525,
      onClick: handleCancel,
    });
    pushH(cancelBtn.img);
    pushH(cancelBtn.zone);

    if (this._targetingEscHandler) {
      window.removeEventListener("keydown", this._targetingEscHandler);
    }
    this._targetingEscHandler = (e) => {
      if (e.key === "Escape") handleCancel();
    };
    window.addEventListener("keydown", this._targetingEscHandler);

    // 4. Ở Bước 2 Hoán Đổi: giữ dấu khóa nhẹ trên nhà đối thủ đã chọn ở Bước 1 để dễ đối chiếu
    if (selectedEnemyIdx != null && sc.boardPath?.[selectedEnemyIdx]) {
      const selCell = sc.boardPath[selectedEnemyIdx];
      const sx = selCell.x * width;
      const sy = selCell.y * height;
      const selRing = pushH(sc.add.graphics().setDepth(41.2));
      selRing.lineStyle(3 * S, 0xfde047, 0.92);
      selRing.strokeEllipse(sx, sy, 68 * S, 36 * S);
      selRing.fillStyle(0xfde047, 0.16);
      selRing.fillEllipse(sx, sy, 68 * S, 36 * S);
      sc.tweens.add({
        targets: selRing,
        alpha: { from: 0.95, to: 0.45 },
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
      pushH(
        sc.add.text(sx, sy + 24 * S, "ĐÃ CHỌN", {
          fontFamily: "Signika, Arial, sans-serif",
          fontSize: Math.floor(13 * S) + "px",
          color: "#fef08a",
          fontStyle: "bold",
          stroke: "#2b1600",
          strokeThickness: Math.max(2.5, Math.round(3 * S)),
          resolution: 2,
        }).setOrigin(0.5).setDepth(46)
      );
    }

    // 5. Nâng nổi bật từng Tinh Cầu hợp lệ lên trên màn tối + gắn Mũi Tên Xanh 3D nhấp nhô ngay phía trên
    const arrowW = Math.round(34 * S);
    const arrowH = Math.round(42 * S);
    const arrowBaseSpec  = buildGreenTargetArrowTex(sc, arrowW, arrowH, false);
    const arrowHoverSpec = buildGreenTargetArrowTex(sc, arrowW, arrowH, true);
    const spotSpec       = buildTargetOrbSpotTex(sc, Math.round(108 * S), [132, 242, 62]);

    const elevateObj = (obj, newDepth) => {
      if (!obj?.active) return;
      this._elevatedOrbRefs.push({
        obj,
        depth: obj.depth,
        scaleX: obj.scaleX,
        scaleY: obj.scaleY,
      });
      obj.setDepth(newDepth);
    };

    cellIndexes.forEach((idx, i) => {
      const cellObj = sc.boardPath?.[idx];
      if (!cellObj) return;
      const cellState = sc.cellStates?.[idx];
      const lv = Math.max(1, Math.min(2, Number(cellState?.level || 1)));
      const cx = cellObj.x * width;
      const cy = cellObj.y * height;

      // Nâng Tinh Cầu thực trên bàn cờ vượt lên trên lớp tối để quả cầu sáng rực y hệt ảnh mẫu
      elevateObj(cellObj.orbShadow, 42);
      elevateObj(cellObj.orb, 44);
      elevateObj(cellObj.comboBadge, 45);

      const orbCenterY = cellObj.orb?.active
        ? cellObj.orb.y
        : (cy - (lv >= 2 ? 25 : 18) * S);
      const orbHalfH = cellObj.orb?.active
        ? Math.max(20 * S, cellObj.orb.displayHeight * 0.5)
        : (lv >= 2 ? 36 : 26) * S;
      const orbBaseSX = cellObj.orb?.active ? (cellObj._orbTargetScale || cellObj.orb.scaleX) : 1;
      const orbBaseSY = cellObj.orb?.active ? (cellObj._orbTargetScale || cellObj.orb.scaleY) : 1;

      // Vầng sáng spotlight mềm dưới Tinh Cầu
      const spotImg = pushH(
        sc.add.image(cx, orbCenterY + 6 * S, spotSpec.key)
          .setDisplaySize(spotSpec.size * (lv >= 2 ? 1.18 : 0.94), spotSpec.size * (lv >= 2 ? 1.18 : 0.94))
          .setDepth(41.5)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.62)
      );
      sc.tweens.add({
        targets: spotImg,
        alpha: { from: 0.48, to: 0.78 },
        duration: 850,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
        delay: i * 55,
      });

      // Mũi tên xanh lá 3D bóng chỉ thẳng xuống đầu Tinh Cầu & nhấp nhô mềm mại
      const arrowBaseY = Math.round(orbCenterY - orbHalfH - 22 * S);
      const arrowImg = pushH(
        sc.add.image(cx, arrowBaseY, arrowBaseSpec.key)
          .setDisplaySize(arrowBaseSpec.w, arrowBaseSpec.h)
          .setDepth(47)
      );
      const arrowBaseSX = arrowImg.scaleX;
      const arrowBaseSY = arrowImg.scaleY;

      sc.tweens.add({
        targets: arrowImg,
        y: arrowBaseY - 10 * S,
        duration: 480,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
        delay: i * 45,
      });

      // Vùng bấm rộng bao trọn cả Tinh Cầu lẫn Mũi Tên Xanh phía trên
      const hitW = Math.round((lv >= 2 ? 104 : 78) * S);
      const hitTop = arrowBaseY - arrowH * 0.65;
      const hitBot = cy + 28 * S;
      const hitH = Math.max(Math.round(92 * S), Math.round(hitBot - hitTop));
      const hitCY = Math.round((hitTop + hitBot) / 2);

      const zone = pushH(
        sc.add.zone(cx, hitCY, hitW, hitH)
          .setDepth(49)
          .setInteractive({ useHandCursor: true })
      );

      zone.on("pointerover", () => {
        if (arrowImg.active) {
          arrowImg.setTexture(arrowHoverSpec.key);
          arrowImg.setScale(arrowBaseSX * 1.14, arrowBaseSY * 1.14);
        }
        if (spotImg.active) spotImg.setAlpha(0.95);
        if (cellObj.orb?.active) {
          cellObj.orb.setScale(orbBaseSX * 1.12, orbBaseSY * 1.12);
        }
      });

      zone.on("pointerout", () => {
        if (arrowImg.active) {
          arrowImg.setTexture(arrowBaseSpec.key);
          arrowImg.setScale(arrowBaseSX, arrowBaseSY);
        }
        if (spotImg.active) spotImg.setAlpha(0.62);
        if (cellObj.orb?.active) {
          cellObj.orb.setScale(orbBaseSX, orbBaseSY);
        }
      });

      zone.on("pointerdown", () => {
        if (typeof onSelect === "function") onSelect(idx, cellObj);
      });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  TARGETING: GIẢI TỎA — 1 bước: hiện mũi tên xanh trên nhà đối phương để phá
  // ─────────────────────────────────────────────────────────────────────────

  _enterDestroyTargeting(card) {
    const sc = this.scene;
    this._closePickerKeepTargeting();

    const { cells: enemyCells, skippedProtected } = this._getEligibleTargetCells("enemy", { excludeProtected: true });
    if (!enemyCells.length) {
      this._restorePowerDiceIfHidden();
      sc._showToast(
        skippedProtected > 0
          ? "Tất cả nhà đối phương đang được bảo vệ!"
          : "Không có nhà đối phương để giải tỏa!",
        "#ff8888",
        2200
      );
      return;
    }

    this._targetingMode = "destroy";
    this._showPlanetSpotlightTargeting({
      cellIndexes: enemyCells,
      promptText: "Chọn nhà đối phương",
      onSelect: (chosenIdx) => {
        this._cleanupTargetingListeners();
        this._restorePowerDiceIfHidden();
        sc.socket.emit("game:use_tarot", {
          room_id:           sc.gameRoomId,
          tarot_id:          card.id,
          target_cell_index: chosenIdx,
        });
      },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  TARGETING: HOÁN ĐỔI — 2 bước:
  //    Bước 1: "Chọn nhà đối phương" (mũi tên xanh trên nhà địch)
  //    Bước 2: "Chọn nhà của mình"   (mũi tên xanh trên nhà mình)
  // ─────────────────────────────────────────────────────────────────────────

  _enterSwapTargeting(card) {
    const sc = this.scene;
    this._closePickerKeepTargeting();

    const { cells: enemyCells, skippedProtected: enemyProt } = this._getEligibleTargetCells("enemy", { excludeProtected: true });
    if (!enemyCells.length) {
      this._restorePowerDiceIfHidden();
      sc._showToast(
        enemyProt > 0
          ? "Tất cả nhà đối phương đang được bảo vệ!"
          : "Không có nhà đối phương để hoán đổi!",
        "#ff8888",
        2200
      );
      return;
    }

    const { cells: ownCellsCheck, skippedProtected: ownProt } = this._getEligibleTargetCells("own", { excludeProtected: true });
    if (!ownCellsCheck.length) {
      this._restorePowerDiceIfHidden();
      sc._showToast(
        ownProt > 0
          ? "Tinh cầu của bạn đang được bảo vệ nên chưa thể hoán đổi!"
          : "Bạn cần có ít nhất 1 nhà để hoán đổi!",
        "#ff8888",
        2200
      );
      return;
    }

    this._targetingMode = "swap_step1";
    this._swapCard = card;
    this._enemyCells = enemyCells;

    this._showPlanetSpotlightTargeting({
      cellIndexes: enemyCells,
      promptText: "Chọn nhà đối phương",
      onSelect: (chosenEnemyIdx) => {
        const { cells: myCells, skippedProtected: myProt } = this._getEligibleTargetCells("own", { excludeProtected: true });
        if (!myCells.length) {
          this._cleanupTargetingListeners();
          this._restorePowerDiceIfHidden();
          sc._showToast(
            myProt > 0
              ? "Tinh cầu của bạn đang được bảo vệ!"
              : "Bạn không có nhà để hoán đổi!",
            "#ff8888",
            2200
          );
          return;
        }

        this._selectedEnemyCell = chosenEnemyIdx;
        this._targetingMode = "swap_step2";

        this._showPlanetSpotlightTargeting({
          cellIndexes: myCells,
          promptText: "Chọn nhà của mình",
          selectedEnemyIdx: chosenEnemyIdx,
          onSelect: (chosenMyIdx) => {
            const enemyIdx = this._selectedEnemyCell;
            this._cleanupTargetingListeners();
            this._restorePowerDiceIfHidden();
            sc.socket.emit("game:use_tarot", {
              room_id:           sc.gameRoomId,
              tarot_id:          card.id,
              target_cell_index: enemyIdx,
              my_cell_index:     chosenMyIdx,
            });
          },
        });
      },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  TARGETING: BẢO VỆ / THANH LÝ — 1 bước: chọn nhà của mình (đồng bộ mũi tên xanh)
  // ─────────────────────────────────────────────────────────────────────────

  _enterOwnPlanetTargeting(card) {
    const selling = card.effect_type === "tarot_liquidation";
    const sc = this.scene;
    this._closePickerKeepTargeting();

    const { cells: myCells } = this._getEligibleTargetCells("own", { excludeProtected: false });
    if (!myCells.length) {
      this._restorePowerDiceIfHidden();
      sc._showToast(
        selling ? "Bạn chưa có Tinh Cầu để bán." : "Bạn chưa có nhà nào để bảo vệ!",
        "#ff8888",
        2000
      );
      return;
    }

    this._targetingMode = selling ? "liquidation" : "protect";
    this._showPlanetSpotlightTargeting({
      cellIndexes: myCells,
      promptText: selling ? "Chọn nhà muốn bán" : "Chọn nhà của mình",
      onSelect: (chosenIdx) => {
        this._cleanupTargetingListeners();
        this._restorePowerDiceIfHidden();
        sc.socket.emit("game:use_tarot", {
          room_id:           sc.gameRoomId,
          tarot_id:          card.id,
          target_cell_index: chosenIdx,
        });
      },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  CLEANUP
  // ─────────────────────────────────────────────────────────────────────────

  _cleanupTargetingListeners() {
    const sc = this.scene;
    if (this._targetingListener) {
      sc.input.off("pointerdown", this._targetingListener);
      this._targetingListener = null;
    }
    if (this._secondaryListener) {
      sc.input.off("pointerdown", this._secondaryListener);
      this._secondaryListener = null;
    }
    if (this._targetingEscHandler) {
      window.removeEventListener("keydown", this._targetingEscHandler);
      this._targetingEscHandler = null;
    }
    this._clearHighlightObjs();
    sc._stopDarkMapEffect?.();
    sc._clearToasts?.();
    this._targetingMode     = null;
    this._selectedEnemyCell = null;
    this._swapCard          = null;
    this._enemyCells        = [];
  }

  _clearHighlightObjs() {
    const sc = this.scene;
    (this._elevatedOrbRefs || []).forEach(({ obj, depth, scaleX, scaleY }) => {
      try {
        if (obj?.active) {
          obj.setDepth(depth);
          if (typeof scaleX === "number" && typeof scaleY === "number") {
            obj.setScale(scaleX, scaleY);
          }
        }
      } catch {}
    });
    this._elevatedOrbRefs = [];
    (this._highlightObjs || []).forEach(o => {
      try { sc?.tweens?.killTweensOf?.(o); } catch {}
      try { o?.destroy?.(); } catch {}
    });
    this._highlightObjs = [];
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  FLASH EFFECT
  // ─────────────────────────────────────────────────────────────────────────

  _flashEffect(onDone) {
    const sc              = this.scene;
    const { width, height } = sc.scale;
    const flash = sc.add.rectangle(width/2, height/2, width, height, 0xffdd88, 0.4).setDepth(900).setAlpha(0);
    sc.tweens.add({ targets: flash, alpha: 1, duration: 80, yoyo: true,
      onComplete: () => { flash.destroy(); if (onDone) onDone(); }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  LIVE COOLDOWN TICKER
  // ─────────────────────────────────────────────────────────────────────────

  _startLiveCooldownTicker(cards, myUid) {
    // Cooldown theo rolls — không cần ticker giây
    // Chỉ update 1 lần khi mở modal
    this._updateCooldownDisplays(cards, myUid);
  }

  _updateCooldownDisplays(cards, myUid) {
    const sc = this.scene;

    (this._cardUIs || []).forEach(({ card, ui }) => {
      const runtime   = sc.tarotStateByUserId?.[myUid]?.tarot_runtime?.[card.id] || {};
      const rollsLeft = Math.max(0, Number(runtime.cooldown_turns_left ?? 0));
      const maxCd     = Number(card.cooldown_turns ?? card.cooldown_seconds ?? 1);
      const pct       = rollsLeft > 0 ? rollsLeft / maxCd : 0;

      if (ui.cdText) {
        ui.cdText.setText(rollsLeft > 0
          ? `⏳ Còn ${rollsLeft} lần đổ`
          : `⚡ CD: ${Number(card.cooldown_turns ?? card.cooldown_seconds ?? 0)} lần`);
        ui.cdText.setColor(rollsLeft > 0 ? "#ff9966" : "#ffe28a");
      }
      if (ui.barFill) this._drawCdBar(ui.barFill, ui.barX, ui.barY, ui.barW, ui.barH, pct, rollsLeft > 0);
      if (ui.bigCD)   ui.bigCD.setText(rollsLeft > 0 ? `${rollsLeft}` : '');
    });
  }
}
