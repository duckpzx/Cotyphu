/**
 * ChatWidget — Widget chat với scrollable message area + nút Micro đồng bộ (tùy chọn)
 */
import voiceChat from "../../utils/voiceChatManager.js";
import { ANNOUNCEMENT_BADGE_FRAMES } from "../../utils/gameIcons.js";
import { DEFAULT_WORLD_ANNOUNCEMENT, decodeWorldAnnouncement, normalizeAnnouncementBadge } from "../../shared/worldAnnouncement.js";

export function drawMicVectorIcon(g, cx, cy, scale = 1, active = false) {
  const col = active ? 0xffffff : 0xcbd5e1;
  const a = active ? 1 : 0.72;
  // Thân bầu micro
  const mw = 8 * scale;
  const mh = 13 * scale;
  g.fillStyle(col, a);
  g.fillRoundedRect(cx - mw / 2, cy - mh / 2 - 3 * scale, mw, mh, 4 * scale);

  // Vòng chữ U ôm micro
  g.lineStyle(2.1 * scale, col, a);
  g.beginPath();
  g.arc(cx, cy - 1 * scale, 7.5 * scale, 0.12 * Math.PI, 0.88 * Math.PI, false);
  g.strokePath();

  // Chân đứng & đế ngang
  g.beginPath();
  g.moveTo(cx, cy + 6.5 * scale);
  g.lineTo(cx, cy + 10.5 * scale);
  g.moveTo(cx - 4.8 * scale, cy + 10.5 * scale);
  g.lineTo(cx + 4.8 * scale, cy + 10.5 * scale);
  g.strokePath();
}

/**
 * Dựng texture khung chat kính xanh hoàng gia 3D (HiDPI 2x) đồng bộ phong cách game.
 */
function buildChatPanelTexture(scene, w, h, footerH) {
  const rw = Math.max(120, Math.round(w));
  const rh = Math.max(80, Math.round(h));
  const fh = Math.round(footerH);
  const key = `chat_panel_glass_v2_${rw}x${rh}_${fh}`;
  if (scene.textures.exists(key)) return key;

  const DPR = 2;
  const tex = scene.textures.createCanvas(key, rw * DPR, rh * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const rTR = 16;
  const tracePanel = (inset = 0) => {
    const x0 = inset;
    const y0 = inset;
    const x1 = rw - inset;
    const y1 = rh;
    const rr = Math.max(4, rTR - inset);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - rr, y0);
    ctx.arcTo(x1, y0, x1, y0 + rr, rr);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x0, y1);
    ctx.closePath();
  };

  // 1) Nền kính xanh sapphire sâu chuyển sắc mềm
  ctx.save();
  tracePanel(0);
  ctx.clip();

  const bgGrad = ctx.createLinearGradient(0, 0, 0, rh);
  bgGrad.addColorStop(0.00, "rgba(10, 42, 88, 0.78)");
  bgGrad.addColorStop(0.58, "rgba(6, 28, 64, 0.83)");
  bgGrad.addColorStop(1.00, "rgba(4, 19, 46, 0.89)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, rw, rh);

  // Ánh sáng kính dịu ở mép trên & góc trên trái
  const topGlow = ctx.createLinearGradient(0, 0, 0, 36);
  topGlow.addColorStop(0.0, "rgba(130, 218, 255, 0.16)");
  topGlow.addColorStop(0.6, "rgba(72, 168, 248, 0.04)");
  topGlow.addColorStop(1.0, "rgba(72, 168, 248, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, rw, 36);

  // Vùng thanh nhập liệu đáy đậm hơn nhẹ tạo phân tầng rõ ràng
  const footY = rh - fh;
  const footGrad = ctx.createLinearGradient(0, footY, 0, rh);
  footGrad.addColorStop(0.0, "rgba(3, 16, 38, 0.32)");
  footGrad.addColorStop(1.0, "rgba(2, 12, 30, 0.52)");
  ctx.fillStyle = footGrad;
  ctx.fillRect(0, footY, rw, fh);

  // Đường phân tách sáng mảnh mờ dần 2 đầu giữa vùng tin nhắn và thanh nhập
  const sepGrad = ctx.createLinearGradient(10, 0, rw - 10, 0);
  sepGrad.addColorStop(0.00, "rgba(120, 210, 255, 0)");
  sepGrad.addColorStop(0.15, "rgba(120, 210, 255, 0.24)");
  sepGrad.addColorStop(0.85, "rgba(120, 210, 255, 0.24)");
  sepGrad.addColorStop(1.00, "rgba(120, 210, 255, 0)");
  ctx.fillStyle = sepGrad;
  ctx.fillRect(10, footY, rw - 20, 1);
  ctx.restore();

  // 2) Viền sáng kính xanh lam trên & phải (chừa cạnh trái và đáy sát mép màn hình)
  ctx.save();
  const borderGrad = ctx.createLinearGradient(0, 0, rw, rh);
  borderGrad.addColorStop(0.00, "rgba(155, 228, 255, 0.72)");
  borderGrad.addColorStop(0.45, "rgba(74, 174, 248, 0.56)");
  borderGrad.addColorStop(1.00, "rgba(42, 118, 206, 0.42)");
  ctx.beginPath();
  ctx.moveTo(0, 0.75);
  ctx.lineTo(rw - rTR, 0.75);
  ctx.arcTo(rw - 0.75, 0.75, rw - 0.75, rTR, rTR - 0.75);
  ctx.lineTo(rw - 0.75, rh);
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Vệt highlight kính trắng mảnh phía trong mép trên
  ctx.beginPath();
  ctx.moveTo(0, 2.2);
  ctx.lineTo(rw - rTR - 2, 2.2);
  ctx.strokeStyle = "rgba(224, 247, 255, 0.24)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  tex.refresh();
  return key;
}

/**
 * Dựng texture nút tròn thủy tinh 3D xanh dương đồng bộ 100% giữa Emoji / Gửi / Micro (HiDPI 2x).
 * Cùng đường kính, cùng độ bóng kính, cùng ánh sáng và viền như nút tròn chuẩn của game (microphone/return).
 */
function buildChatOrbTexture(scene, kind, diameter, { hover = false, active = true, speaking = false } = {}) {
  const d = Math.round(diameter);
  const pad = 5;
  const cw = d + pad * 2;
  const ch = d + pad * 2;
  const key = `chat_orb_v2_${kind}_${d}_${hover ? 1 : 0}_${active ? 1 : 0}_${speaking ? 1 : 0}`;
  if (scene.textures.exists(key)) return { key, cw, ch };

  const DPR = 2;
  const tex = scene.textures.createCanvas(key, cw * DPR, ch * DPR);
  const ctx = tex.getContext();
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const cx = cw / 2;
  const cy = ch / 2;
  const r = d / 2;

  const isMuted = kind === "mic" && !active;

  // 1) Hào quang ngoài khi đang nói hoặc hover + bóng đổ 3D mềm
  ctx.save();
  if (speaking) {
    ctx.shadowColor = "rgba(44, 245, 178, 0.85)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 0;
  } else {
    ctx.shadowColor = hover ? "rgba(64, 200, 255, 0.52)" : "rgba(2, 16, 44, 0.48)";
    ctx.shadowBlur = hover ? 6 : 4;
    ctx.shadowOffsetY = hover ? 1.5 : 2;
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
  ctx.fillStyle = isMuted ? "#0c2548" : "#0035a8";
  ctx.fill();
  ctx.restore();

  // 2) Viền ngoài vát kính sáng (từ xanh băng trên xuống xanh hoàng gia dưới)
  const rimGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  if (speaking) {
    rimGrad.addColorStop(0.0, "#d6fff2");
    rimGrad.addColorStop(0.5, "#2de5a8");
    rimGrad.addColorStop(1.0, "#057a62");
  } else if (isMuted) {
    rimGrad.addColorStop(0.0, hover ? "#a9d5f5" : "#89b7db");
    rimGrad.addColorStop(0.5, hover ? "#4682b8" : "#376796");
    rimGrad.addColorStop(1.0, "#173458");
  } else {
    rimGrad.addColorStop(0.0, hover ? "#d9fbff" : "#9cf0ff");
    rimGrad.addColorStop(0.45, hover ? "#38c6ff" : "#18a8ff");
    rimGrad.addColorStop(1.0, "#0046c7");
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // 3) Khối cầu thủy tinh 3D bên trong (radial gradient có chiều sâu)
  const innerR = r - 1.7;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  const orbGrad = ctx.createRadialGradient(
    cx - innerR * 0.25, cy - innerR * 0.38, innerR * 0.1,
    cx, cy + innerR * 0.12, innerR * 1.18
  );
  if (speaking) {
    orbGrad.addColorStop(0.00, "#75ffd2");
    orbGrad.addColorStop(0.42, "#15c798");
    orbGrad.addColorStop(0.82, "#067d70");
    orbGrad.addColorStop(1.00, "#034b4d");
  } else if (isMuted) {
    orbGrad.addColorStop(0.00, hover ? "#4c89c2" : "#3a6e9e");
    orbGrad.addColorStop(0.48, hover ? "#26598f" : "#1f4b7a");
    orbGrad.addColorStop(0.86, "#123259");
    orbGrad.addColorStop(1.00, "#0b2240");
  } else {
    orbGrad.addColorStop(0.00, hover ? "#6be4ff" : "#3fd2ff");
    orbGrad.addColorStop(0.40, hover ? "#1aa2ff" : "#0b82f5");
    orbGrad.addColorStop(0.82, "#0249cb");
    orbGrad.addColorStop(1.00, "#002e96");
  }
  ctx.fillStyle = orbGrad;
  ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  // Vòng phản xạ sáng đáy cầu (bounce light tạo khối tròn 3D mọng)
  const botBounce = ctx.createRadialGradient(cx, cy + innerR * 0.92, 1, cx, cy + innerR * 0.92, innerR * 0.85);
  botBounce.addColorStop(0.0, isMuted ? "rgba(145, 202, 245, 0.26)" : "rgba(115, 238, 255, 0.45)");
  botBounce.addColorStop(1.0, "rgba(115, 238, 255, 0)");
  ctx.fillStyle = botBounce;
  ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  // Bóng kính cong nửa trên (gloss dome)
  const dome = ctx.createLinearGradient(cx, cy - innerR, cx, cy);
  dome.addColorStop(0.0, isMuted ? "rgba(255, 255, 255, 0.28)" : "rgba(255, 255, 255, 0.42)");
  dome.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  ctx.beginPath();
  ctx.ellipse(cx, cy - innerR * 0.42, innerR * 0.78, innerR * 0.46, 0, 0, Math.PI * 2);
  ctx.fillStyle = dome;
  ctx.fill();

  // Điểm lóe kính nghiêng góc trên trái (y hệt microphone.png & return.png)
  ctx.save();
  ctx.translate(cx - innerR * 0.44, cy - innerR * 0.46);
  ctx.rotate(-0.66);
  ctx.fillStyle = isMuted ? "rgba(255, 255, 255, 0.50)" : "rgba(255, 255, 255, 0.84)";
  ctx.beginPath();
  ctx.ellipse(0, 0, innerR * 0.26, innerR * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Vòng viền mảnh phía trong tạo độ dày pha lê
  ctx.beginPath();
  ctx.arc(cx, cy, innerR - 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = isMuted ? "rgba(186, 224, 255, 0.24)" : "rgba(180, 246, 255, 0.36)";
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();

  // 4) Biểu tượng 3D trắng ánh băng bên trong — đồng bộ tỷ lệ & bóng đổ cho cả 3 nút
  const iconFill = ctx.createLinearGradient(cx, cy - 8, cx, cy + 8);
  if (isMuted) {
    iconFill.addColorStop(0.0, "#eef6ff");
    iconFill.addColorStop(1.0, "#9dc0df");
  } else {
    iconFill.addColorStop(0.0, "#ffffff");
    iconFill.addColorStop(1.0, "#bcefff");
  }

  ctx.save();
  ctx.shadowColor = isMuted ? "rgba(7, 24, 48, 0.55)" : "rgba(0, 38, 128, 0.62)";
  ctx.shadowBlur = 2.5;
  ctx.shadowOffsetY = 1.1;

  if (kind === "emoji") {
    // Mặt cười sắc nét cân đối
    const fr = r * 0.52;
    ctx.beginPath();
    ctx.arc(cx, cy, fr, 0, Math.PI * 2);
    ctx.fillStyle = iconFill;
    ctx.fill();

    // Tắt bóng khi vẽ mắt & miệng bên trong mặt cười
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#0353b8";
    ctx.beginPath();
    ctx.arc(cx - fr * 0.36, cy - fr * 0.18, 1.35, 0, Math.PI * 2);
    ctx.arc(cx + fr * 0.36, cy - fr * 0.18, 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0353b8";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy - fr * 0.04, fr * 0.50, 0.18 * Math.PI, 0.82 * Math.PI, false);
    ctx.stroke();
  } else if (kind === "send") {
    // Bong bóng thoại bo tròn có đuôi + 3 chấm ngang cân giữa
    ctx.fillStyle = iconFill;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 0.8, 8.6, 6.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 5.2, cy + 3.2);
    ctx.lineTo(cx - 1.2, cy + 4.4);
    ctx.lineTo(cx - 6.6, cy + 7.6);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#0353b8";
    [-3.6, 0, 3.6].forEach((dx) => {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 0.8, 1.35, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (kind === "mic") {
    // Biểu tượng Micro đồng bộ hoàn toàn với microphone.png
    const sc = d / 32;
    const mw = 5.6 * sc;
    const mh = 9.4 * sc;
    ctx.fillStyle = iconFill;
    ctx.beginPath();
    ctx.roundRect(cx - mw / 2, cy - mh / 2 - 2.3 * sc, mw, mh, mw / 2);
    ctx.fill();

    ctx.strokeStyle = iconFill;
    ctx.lineWidth = 1.85 * sc;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy - 1.1 * sc, 5.4 * sc, 0.10 * Math.PI, 0.90 * Math.PI, false);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy + 4.3 * sc);
    ctx.lineTo(cx, cy + 7.3 * sc);
    ctx.moveTo(cx - 3.6 * sc, cy + 7.3 * sc);
    ctx.lineTo(cx + 3.6 * sc, cy + 7.3 * sc);
    ctx.stroke();

    // Đường gạch chéo gọn tinh tế khi đang tắt mic
    if (isMuted) {
      ctx.shadowColor = "rgba(8, 22, 46, 0.72)";
      ctx.shadowBlur = 2;
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 1.9 * sc;
      ctx.beginPath();
      ctx.moveTo(cx - 6.6 * sc, cy - 6.6 * sc);
      ctx.lineTo(cx + 6.6 * sc, cy + 6.6 * sc);
      ctx.stroke();
    }
  }
  ctx.restore();

  tex.refresh();
  return { key, cw, ch };
}

export default class ChatWidget {
  constructor(scene, { channel, socket, depth = 200, myId = null, enableMic = false, onEmojiMessage = null, onTextMessage = null }) {
    this.scene     = scene;
    this.channel   = channel;
    this.socket    = socket;
    this.depth     = depth;
    this.myId      = myId ? Number(myId) : null;
    this.enableMic = !!enableMic;
    this.onEmojiMessage = typeof onEmojiMessage === "function" ? onEmojiMessage : null;
    this.onTextMessage  = typeof onTextMessage === "function" ? onTextMessage : null;

    this._objects     = [];
    this._msgObjs     = []; // text objects trong vùng chat (bị mask)
    this._allMessages = []; // { text, color, tsStr } — toàn bộ lịch sử
    this._scrollOffset = 0; // số dòng scroll từ dưới lên (0 = bottom)
    this._inputText   = "";
    this._keyListener = null;
    this._focused     = false;
    this._chatBox     = null;
    this._scrollBar   = null;
    this._scrollThumb = null;
    this._isDragging  = false;
    this._unsubVoice  = null;
    this._emojiPickerEl = null;
    this._emojiOutsideHandler = null;
    this._bannerTimer = null;
    this._bannerMaskGfx = null;
    this._bannerTextObj = null;
    this._onWorldAnnouncement = null;
  }

  build(x, y, w, h) {
    this._x = x; this._y = y; this._w = w; this._h = h;

    const SCROLL_W = 6;
    const PAD_X    = 10;
    const PAD_BOT  = 8;
    const PILL_H   = 32;
    const INPUT_H  = PILL_H + PAD_BOT + 6; // vùng đáy chứa ô pill + nút tròn
    const BANNER_H = this.channel === "world" ? 30 : 0;
    const MSG_H    = h - INPUT_H;
    const BTN_D    = 32;
    const BTN_GAP  = 7;
    const MIC_SLOT = this.enableMic ? (BTN_D + BTN_GAP) : 0;
    const RIGHT_BTNS_W = BTN_D + BTN_GAP + BTN_D + MIC_SLOT;
    const PILL_W   = Math.max(90, w - PAD_X * 2 - RIGHT_BTNS_W - 8);
    const D        = this.depth;

    this._MSG_H   = MSG_H;
    this._SCROLL_W = SCROLL_W;

    // ── Khung chat kính xanh hoàng gia 3D đồng bộ phong cách game ───
    const panelKey = buildChatPanelTexture(this.scene, w, h, INPUT_H);
    const panelImg = this.scene.add.image(x, y, panelKey)
      .setOrigin(0, 0)
      .setDisplaySize(w, h)
      .setDepth(D);
    this._push(panelImg);

    // ── Thanh Thông Báo Chạy Chữ Gradient Nổi (chỉ hiện ở Chat Thế Giới) ──
    if (BANNER_H > 0) {
      const bx = x + 6;
      const by = y + 8;
      const bw = w - 12;
      const bh = BANNER_H - 4;
      const badgeSlotW = 32;
      const textClipLeft = bx + badgeSlotW + 5;
      const textClipRight = bx + bw - 12;
      const textClipWidth = textClipRight - textClipLeft;
      const textStartX = textClipRight + 8;
      const bannerBg = this.scene.add.graphics().setDepth(D + 1);
      bannerBg.fillStyle(0x2e0814, 0.82);
      bannerBg.fillRoundedRect(bx, by, bw, bh, 8);
      bannerBg.lineStyle(1.2, 0xff5a36, 0.72);
      bannerBg.strokeRoundedRect(bx, by, bw, bh, 8);
      this._push(bannerBg);

      const bMaskG = this.scene.make.graphics({ add: false });
      bMaskG.fillStyle(0xffffff);
      bMaskG.fillRect(textClipLeft, by, textClipWidth, bh);
      this._bannerMaskGfx = bMaskG;
      const bMask = bMaskG.createGeometryMask();

      const defaultBanner = DEFAULT_WORLD_ANNOUNCEMENT;
      const bText = this.scene.add.text(textStartX, by + bh / 2, defaultBanner, {
        fontFamily: "Signika",
        fontSize: "13.5px",
        fontStyle: "bold",
        color: "#ff5c4d",
        stroke: "#2b0509",
        strokeThickness: 3.5,
      }).setOrigin(0, 0.5).setDepth(D + 2).setMask(bMask);
      bText.setShadow(0, 0, "#ff3b3b", 8, true, true);
      this._bannerTextObj = bText;
      this._push(bText);

      const badgeTextureKey = "world_announcement_badges";
      let badgeImage;
      if (this.scene.textures.exists(badgeTextureKey)) {
        const texture = this.scene.textures.get(badgeTextureKey);
        for (const [name, frame] of Object.entries(ANNOUNCEMENT_BADGE_FRAMES)) {
          if (!texture.has(name)) texture.add(name, 0, frame.x, frame.y, frame.w, frame.h);
        }
        badgeImage = this.scene.add.image(bx + badgeSlotW / 2 + 2, by + bh / 2, badgeTextureKey, "HOT")
          .setDepth(D + 2);
        this._push(badgeImage);
      }

      const applyGradientAndMarquee = (msg, badge = null) => {
        if (!this._bannerTextObj?.active) return;
        const decoded = decodeWorldAnnouncement(msg || defaultBanner);
        const clean = decoded.message || defaultBanner;
        this._bannerTextObj.setText(clean);
        if (badgeImage) {
          const name = normalizeAnnouncementBadge(badge || decoded.icon);
          const { w, h } = ANNOUNCEMENT_BADGE_FRAMES[name];
          const scale = Math.min(26 / w, (bh - 4) / h);
          badgeImage.setFrame(name).setDisplaySize(w * scale, h * scale);
        }
        // Tạo chữ Gradient nổi Đỏ → Cam → Vàng Kim → Đỏ Hồng
        try {
          const tw = Math.max(180, this._bannerTextObj.width || 300);
          const grad = this._bannerTextObj.context.createLinearGradient(0, 0, tw, 0);
          grad.addColorStop(0,    "#ff3838");
          grad.addColorStop(0.28, "#ff9f1a");
          grad.addColorStop(0.55, "#fff200");
          grad.addColorStop(0.82, "#ff6b35");
          grad.addColorStop(1,    "#ff3838");
          this._bannerTextObj.setFill(grad);
        } catch {}

        // Đặt vị trí khởi đầu & chạy chữ mượt qua lại / marquee
        this._bannerTextObj.x = textClipLeft;
      };

      applyGradientAndMarquee(defaultBanner);
      let receivedLiveAnnouncement = false;
      this._setWorldBanner = (message, icon) => {
        receivedLiveAnnouncement = true;
        applyGradientAndMarquee(message, icon);
      };

      this._bannerTimer = this.scene.time.addEvent({
        delay: 25,
        loop: true,
        callback: () => {
          if (!this._bannerTextObj?.active || this._bannerTextObj.width <= textClipWidth) return;
          this._bannerTextObj.x -= 1.25;
          if (this._bannerTextObj.x + this._bannerTextObj.width < textClipLeft) {
            this._bannerTextObj.x = textStartX;
          }
        },
      });

      // Tải thông báo mới nhất từ Admin (nếu có)
      fetch("/api/world-announcement")
        .then(r => r.json())
        .then(d => { if (!receivedLiveAnnouncement && d?.success && d.message) applyGradientAndMarquee(d.message, d.icon); })
        .catch(() => {});
    }

    // ── Mask để clip tin nhắn ──────────────────────────────────────
    const msgTopY = y + 6 + BANNER_H;
    const msgAreaH = Math.max(40, MSG_H - 8 - BANNER_H);
    const maskGfx = this.scene.make.graphics({ add: false });
    maskGfx.fillStyle(0xffffff);
    maskGfx.fillRect(x + 6, msgTopY, w - SCROLL_W - 18, msgAreaH);
    this._maskGfx = maskGfx;
    this._clipMask = maskGfx.createGeometryMask();

    // chatBox dimensions (LINE_H = 34 ở Chat Thế Giới để Emoji 32x32 to rõ, sắc nét)
    const LINE_H = this.channel === "world" ? 34 : 26;
    this._chatBox = {
      x: x + 10,
      y: msgTopY + 2,
      w: w - SCROLL_W - 24,
      h: msgAreaH - 4,
      lineH: LINE_H,
    };
    this._visibleLines = Math.max(1, Math.floor(this._chatBox.h / LINE_H));

    // ── Scrollbar track ────────────────────────────────────────────
    const sbX = x + w - SCROLL_W - 5;
    const sbY = msgTopY + 6;
    const sbH = Math.max(24, msgAreaH - 12);
    this._sbX = sbX; this._sbY = sbY; this._sbH = sbH;

    const sbTrack = this.scene.add.graphics().setDepth(D + 1);
    sbTrack.fillStyle(0x0a2240, 0.45);
    sbTrack.fillRoundedRect(sbX, sbY, SCROLL_W, sbH, 3);
    this._push(sbTrack);

    // Scrollbar thumb (sẽ được vẽ lại khi scroll)
    this._scrollThumb = this.scene.add.graphics().setDepth(D + 2);
    this._push(this._scrollThumb);

    // Zone scroll bằng wheel trên vùng chat
    const wheelZone = this.scene.add.zone(x + w / 2, y + MSG_H / 2, w, MSG_H)
      .setInteractive().setDepth(D + 3);
    wheelZone.on("wheel", (_ptr, _dx, dy) => {
      this._scroll(dy > 0 ? -1 : 1);
    });
    this._push(wheelZone);

    // Drag scrollbar thumb
    const thumbZone = this.scene.add.zone(sbX + SCROLL_W / 2, sbY + sbH / 2, SCROLL_W + 6, sbH)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 4);
    this._push(thumbZone);
    let dragStartY = 0, dragStartOffset = 0;
    thumbZone.on("pointerdown", (ptr) => {
      this._isDragging = true;
      dragStartY = ptr.y;
      dragStartOffset = this._scrollOffset;
    });
    this.scene.input.on("pointermove", (ptr) => {
      if (!this._isDragging) return;
      const totalLines = this._allMessages.length;
      const maxScroll  = Math.max(0, totalLines - this._visibleLines);
      if (maxScroll === 0) return;
      const dy = ptr.y - dragStartY;
      const ratio = dy / (sbH - this._thumbH());
      const delta = Math.round(ratio * maxScroll);
      this._scrollOffset = Math.max(0, Math.min(maxScroll, dragStartOffset - delta));
      this._renderMessages();
      this._updateScrollbar();
    });
    this.scene.input.on("pointerup", () => { this._isDragging = false; });

    // ── Ô nhập tin nhắn dạng viên thuốc (pill) lõm kính 3D ─────────
    const pillX = x + PAD_X;
    const pillY = y + h - PAD_BOT - PILL_H;
    const pillCY = pillY + PILL_H / 2;
    const pillR = PILL_H / 2;

    const inputBg = this.scene.add.graphics().setDepth(D + 1);
    const drawInputPill = (focused = false) => {
      inputBg.clear();
      // Hào quang mảnh khi đang nhập
      if (focused) {
        inputBg.lineStyle(3.2, 0x38bdf8, 0.24);
        inputBg.strokeRoundedRect(pillX - 1, pillY - 1, PILL_W + 2, PILL_H + 2, pillR + 1);
      }
      // Lòng tối lõm kính
      inputBg.fillStyle(0x031328, 0.86);
      inputBg.fillRoundedRect(pillX, pillY, PILL_W, PILL_H, pillR);
      // Bóng lõm nhẹ mép trên bên trong
      inputBg.fillStyle(0x000814, 0.36);
      inputBg.fillRoundedRect(pillX + 2, pillY + 1, PILL_W - 4, 8, { tl: pillR - 2, tr: pillR - 2, bl: 0, br: 0 });
      // Viền sáng kính
      inputBg.lineStyle(1.35, focused ? 0x70d6ff : 0x4b8ec9, focused ? 0.95 : 0.62);
      inputBg.strokeRoundedRect(pillX, pillY, PILL_W, PILL_H, pillR);
    };
    drawInputPill(false);
    this._drawInputPill = drawInputPill;
    this._push(inputBg);

    // Mask nội dung text trong ô input để không tràn sang nút tròn
    const inputMaskG = this.scene.make.graphics({ add: false });
    inputMaskG.fillStyle(0xffffff);
    inputMaskG.fillRoundedRect(pillX + 10, pillY + 2, PILL_W - 20, PILL_H - 4, 8);
    this._push(inputMaskG);
    const inputMask = inputMaskG.createGeometryMask();

    this._placeholder = this.scene.add.text(pillX + 14, pillCY, "Nhập tin nhắn...", {
      fontFamily: "Signika", fontSize: "13px", color: "#7aa9d4", resolution: 2,
    }).setOrigin(0, 0.5).setDepth(D + 2).setMask(inputMask);
    this._push(this._placeholder);

    this._inputDisplay = this.scene.add.text(pillX + 14, pillCY, "", {
      fontFamily: "Signika", fontSize: "13px", color: "#ffffff", resolution: 2,
    }).setOrigin(0, 0.5).setDepth(D + 2).setMask(inputMask);
    this._push(this._inputDisplay);

    const inputZone = this.scene.add.zone(pillX + PILL_W / 2, pillCY, PILL_W, PILL_H)
      .setInteractive({ cursor: "text" }).setDepth(D + 3);
    inputZone.on("pointerdown", () => this._focusInput());
    this._push(inputZone);

    // Helper tạo nút tròn thủy tinh 3D đồng nhất kích thước (BTN_D x BTN_D) & hiệu ứng hover
    const createUniformOrb = (cx, cy, kind, onClick) => {
      const rest = buildChatOrbTexture(this.scene, kind, BTN_D, { hover: false, active: true });
      const over = buildChatOrbTexture(this.scene, kind, BTN_D, { hover: true, active: true });
      const img = this.scene.add.image(cx, cy, rest.key)
        .setDisplaySize(rest.cw, rest.ch)
        .setDepth(D + 2);
      const baseScale = img.scaleX;
      this._push(img);

      const zone = this.scene.add.zone(cx, cy, BTN_D, BTN_D)
        .setInteractive({ cursor: "pointer" }).setDepth(D + 4);
      zone.on("pointerover", () => {
        img.setTexture(over.key).setScale(baseScale * 1.07);
      });
      zone.on("pointerout", () => {
        img.setTexture(rest.key).setScale(baseScale);
      });
      zone.on("pointerdown", (ptr, lx, ly, ev) => {
        img.setScale(baseScale * 0.94);
        this.scene.time.delayedCall(90, () => {
          if (img?.active) img.setScale(baseScale);
        });
        onClick(ptr, lx, ly, ev);
      });
      this._push(zone);
      return { img, zone, baseScale };
    };

    // ── Nút tròn 1: Chọn Emoji ─────────────────────────────────────
    const orbR = BTN_D / 2;
    const emojiCX = pillX + PILL_W + 8 + orbR;
    const emojiCY = pillCY;
    createUniformOrb(emojiCX, emojiCY, "emoji", (_ptr, _lx, _ly, ev) => {
      ev?.stopPropagation?.();
      this._toggleEmojiPicker();
    });

    // ── Nút tròn 2: Gửi tin nhắn (bong bóng chat "...") ────────────
    const sendCX = emojiCX + BTN_D + BTN_GAP;
    const sendCY = pillCY;
    createUniformOrb(sendCX, sendCY, "send", () => this._sendMessage());

    // ── Nút tròn 3: Micro (đồng bộ 100% kích thước & kiểu cầu kính) ─
    if (this.enableMic) {
      const micCX = sendCX + BTN_D + BTN_GAP;
      const micCY = pillCY;
      const initTex = buildChatOrbTexture(this.scene, "mic", BTN_D, { hover: false, active: false });
      const micImg = this.scene.add.image(micCX, micCY, initTex.key)
        .setDisplaySize(initTex.cw, initTex.ch)
        .setDepth(D + 2);
      const micBaseScale = micImg.scaleX;
      this._push(micImg);

      let micHovered = false;
      const drawMic = (snap = voiceChat.getSnapshot()) => {
        if (!micImg?.active) return;
        const on = !!snap?.micEnabled;
        const speaking = on && !!snap?.isSpeaking;
        const t = buildChatOrbTexture(this.scene, "mic", BTN_D, {
          hover: micHovered,
          active: on,
          speaking,
        });
        const sc = micBaseScale * (micHovered ? 1.07 : 1) * (speaking ? 1.05 : 1);
        micImg.setTexture(t.key).setScale(sc);
      };

      const micZone = this.scene.add.zone(micCX, micCY, BTN_D, BTN_D)
        .setInteractive({ cursor: "pointer" }).setDepth(D + 4);
      micZone.on("pointerover", () => { micHovered = true; drawMic(); });
      micZone.on("pointerout",  () => { micHovered = false; drawMic(); });
      micZone.on("pointerdown", () => { voiceChat.toggleMic(); });
      this._push(micZone);

      drawMic();
      this._unsubVoice = voiceChat.onStateChange((snap) => drawMic(snap));
    }

    this._bindSocket();
    return this;
  }

  addSystemMessage(msg) {
    this._appendLine(`[Hệ thống] ${msg}`, "#88ccff");
  }

  destroy() {
    this._closeEmojiPicker();
    if (this._bannerTimer) {
      try { this._bannerTimer.remove(false); } catch {}
      this._bannerTimer = null;
    }
    if (this._bannerMaskGfx) {
      try { this._bannerMaskGfx.destroy(); } catch {}
      this._bannerMaskGfx = null;
    }
    if (this._unsubVoice) {
      try { this._unsubVoice(); } catch {}
      this._unsubVoice = null;
    }
    if (this.channel === "world") this.socket?.emit("chat:world:leave");
    this._unbindSocket();
    this._removeKeyListener();
    this.scene.input.off("pointermove");
    this.scene.input.off("pointerup");
    this._msgObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._msgObjs = [];
    this._objects.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._objects = [];
    this._maskGfx?.destroy();
  }

  // ── PRIVATE ─────────────────────────────────────────────────────

  _push(obj) { this._objects.push(obj); return obj; }

  _thumbH() {
    const total = this._allMessages.length;
    if (total <= this._visibleLines) return this._sbH;
    return Math.max(20, Math.floor(this._sbH * this._visibleLines / total));
  }

  _updateScrollbar() {
    const total    = this._allMessages.length;
    const maxScroll = Math.max(0, total - this._visibleLines);
    const thumbH   = this._thumbH();
    const sbTrackH = this._sbH - thumbH;
    const thumbY   = maxScroll > 0
      ? this._sbY + sbTrackH * (1 - this._scrollOffset / maxScroll)
      : this._sbY;

    this._scrollThumb.clear();
    if (total <= this._visibleLines) return; // không cần scrollbar
    this._scrollThumb.fillStyle(0x58b8ff, 0.78);
    this._scrollThumb.fillRoundedRect(this._sbX, thumbY, this._SCROLL_W, thumbH, 3);
  }

  _scroll(delta) {
    const maxScroll = Math.max(0, this._allMessages.length - this._visibleLines);
    this._scrollOffset = Math.max(0, Math.min(maxScroll, this._scrollOffset + delta));
    this._renderMessages();
    this._updateScrollbar();
  }

  _ensureEmojiTexture(id) {
    const key = `chat_emoji_sm_${id}`;
    if (this.scene?.textures?.exists(key)) return key;
    if (!this._loadingEmojiKeys) this._loadingEmojiKeys = new Set();
    if (!this._loadingEmojiKeys.has(key) && this.scene?.load) {
      this._loadingEmojiKeys.add(key);
      this.scene.load.image(key, `assets/gameplay/emojis/PNG/thumbs_40/${id}.png`);
      this.scene.load.once(`filecomplete-image-${key}`, () => {
        this._loadingEmojiKeys.delete(key);
        if (this._chatBox) this._renderMessages();
      });
      this.scene.load.start();
    }
    return null;
  }

  _toggleEmojiPicker() {
    if (this._emojiPickerEl) {
      this._closeEmojiPicker();
      return;
    }

    const canvas = this.scene?.game?.canvas;
    const rect = canvas ? canvas.getBoundingClientRect() : { left: 20, top: 20, width: window.innerWidth, height: window.innerHeight };
    const scaleX = rect.width / (this.scene?.scale?.width || rect.width || 1);
    const scaleY = rect.height / (this.scene?.scale?.height || rect.height || 1);

    const pickerW = 248;
    const pickerH = 226;
    const anchorLeft = rect.left + (this._x + this._w - 90) * scaleX - pickerW / 2;
    const anchorTop  = rect.top + (this._y + this._MSG_H) * scaleY - pickerH - 8;

    const clampedLeft = Math.max(8, Math.min(window.innerWidth - pickerW - 8, anchorLeft));
    const clampedTop  = Math.max(8, Math.min(window.innerHeight - pickerH - 8, anchorTop));

    const el = document.createElement("div");
    el.style.cssText = `
      position: fixed; left: ${clampedLeft}px; top: ${clampedTop}px;
      width: ${pickerW}px; max-height: ${pickerH}px; overflow-y: auto;
      background: rgba(6, 20, 42, 0.96); border: 1.5px solid #38bdf8;
      border-radius: 10px; padding: 8px; z-index: 99990;
      box-shadow: 0 14px 36px rgba(0,0,0,0.65);
      display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px;
      backdrop-filter: blur(6px);
    `;

    for (let id = 1; id <= 50; id++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.title = `Emoji #${id} (Click gửi ngay • Shift+Click chèn vào ô chat)`;
      btn.style.cssText = `
        background: rgba(255,255,255,0.04); border: 1px solid transparent;
        border-radius: 6px; padding: 3px; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: transform 0.12s ease, background 0.12s ease, border-color 0.12s ease;
      `;
      const img = document.createElement("img");
      img.src = `/assets/gameplay/emojis/PNG/thumbs_40/${id}.png`;
      img.alt = `e${id}`;
      img.loading = "lazy";
      img.style.cssText = `
        width: 34px; height: 34px; object-fit: contain; display: block;
        image-rendering: -webkit-optimize-contrast;
      `;
      btn.appendChild(img);
      btn.onmouseenter = () => {
        btn.style.background = "rgba(56, 189, 248, 0.2)";
        btn.style.borderColor = "rgba(56, 189, 248, 0.65)";
        btn.style.transform = "scale(1.14)";
      };
      btn.onmouseleave = () => {
        btn.style.background = "rgba(255,255,255,0.04)";
        btn.style.borderColor = "transparent";
        btn.style.transform = "scale(1)";
      };
      btn.onclick = (ev) => {
        ev.stopPropagation();
        const token = `[e:${id}]`;
        if (ev.shiftKey) {
          this._inputText = (this._inputText + " " + token).trim().slice(0, 200);
          this._syncInput();
          this._focusInput();
        } else {
          this.socket?.emit(`chat:${this.channel}:send`, { message: token });
          this._scrollOffset = 0;
          this._closeEmojiPicker();
        }
      };
      el.appendChild(btn);
    }

    document.body.appendChild(el);
    this._emojiPickerEl = el;

    this._emojiOutsideHandler = (ev) => {
      if (this._emojiPickerEl && !this._emojiPickerEl.contains(ev.target)) {
        this._closeEmojiPicker();
      }
    };
    setTimeout(() => window.addEventListener("pointerdown", this._emojiOutsideHandler), 60);
  }

  _closeEmojiPicker() {
    if (this._emojiOutsideHandler) {
      window.removeEventListener("pointerdown", this._emojiOutsideHandler);
      this._emojiOutsideHandler = null;
    }
    if (this._emojiPickerEl) {
      this._emojiPickerEl.remove();
      this._emojiPickerEl = null;
    }
  }

  _renderMessages() {
    // Xóa text/emoji objects cũ
    this._msgObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._msgObjs = [];

    const cb    = this._chatBox;
    const total = this._allMessages.length;
    const vis   = this._visibleLines;

    const maxScroll  = Math.max(0, total - vis);
    const startIdx   = maxScroll - this._scrollOffset;
    const endIdx     = Math.min(total, startIdx + vis);
    const emojiRe    = /\[e:(\d{1,2})\]/g;

    for (let i = startIdx; i < endIdx; i++) {
      const m     = this._allMessages[i];
      const lineY = cb.y + (i - startIdx) * cb.lineH;
      const maxTextW = cb.w - (m.tsStr ? 52 : 0);

      const emojiSize = this.channel === "world" ? 32 : 24;
      const lineMidY = lineY + cb.lineH / 2;

      if (emojiRe.test(m.text)) {
        emojiRe.lastIndex = 0;
        let curX = cb.x;
        let lastIdx = 0;
        let match;
        while ((match = emojiRe.exec(m.text)) !== null) {
          const before = m.text.slice(lastIdx, match.index);
          if (before) {
            const tObj = this.scene.add.text(curX, lineMidY, before, {
              fontFamily: "Signika", fontSize: "13.5px", color: m.color,
            }).setOrigin(0, 0.5).setDepth(this.depth + 1).setMask(this._clipMask);
            this._msgObjs.push(tObj);
            curX += tObj.width;
          }
          const eid = Number(match[1]);
          if (eid >= 1 && eid <= 50) {
            const texKey = this._ensureEmojiTexture(eid);
            if (texKey) {
              const eImg = this.scene.add.image(curX + emojiSize / 2 + 2, lineMidY, texKey)
                .setDisplaySize(emojiSize, emojiSize)
                .setDepth(this.depth + 1)
                .setMask(this._clipMask);
              this._msgObjs.push(eImg);
            }
            curX += emojiSize + 5;
          }
          lastIdx = match.index + match[0].length;
        }
        const after = m.text.slice(lastIdx);
        if (after) {
          const tAfter = this.scene.add.text(curX, lineMidY, after, {
            fontFamily: "Signika", fontSize: "13.5px", color: m.color,
          }).setOrigin(0, 0.5).setDepth(this.depth + 1).setMask(this._clipMask);
          this._msgObjs.push(tAfter);
        }
      } else {
        const msg = this.scene.add.text(cb.x, lineMidY, m.text, {
          fontFamily: "Signika", fontSize: "13.5px", color: m.color,
          wordWrap: { width: maxTextW }
        }).setOrigin(0, 0.5).setDepth(this.depth + 1).setMask(this._clipMask);
        this._msgObjs.push(msg);
      }

      if (m.tsStr) {
        const ts = this.scene.add.text(cb.x + cb.w, lineMidY, m.tsStr, {
          fontFamily: "Signika", fontSize: "11px", color: "#6688aa"
        }).setOrigin(1, 0.5).setDepth(this.depth + 1).setMask(this._clipMask);
        this._msgObjs.push(ts);
      }
    }
  }

  // Tách tin nhắn dài (kể cả chuỗi dính liền không có khoảng trắng) thành các dòng vừa khít chiều rộng khung chat
  _wrapLineToWidth(text, maxWidth) {
    const str = String(text || "");
    if (!str || maxWidth <= 40 || /\[e:(\d{1,2})\]/.test(str)) return [str];

    if (!this._measureCtx) {
      const c = document.createElement("canvas");
      this._measureCtx = c.getContext("2d");
    }
    const ctx = this._measureCtx;
    ctx.font = "13.5px Signika, sans-serif";

    const lines = [];
    const paragraphs = str.split(/\r?\n/);

    for (const para of paragraphs) {
      if (!para) { lines.push(""); continue; }
      const words = para.split(" ");
      let cur = "";

      for (const word of words) {
        const candidate = cur ? `${cur} ${word}` : word;
        if (ctx.measureText(candidate).width <= maxWidth) {
          cur = candidate;
          continue;
        }
        if (cur) {
          lines.push(cur);
          cur = "";
        }
        // Nếu bản thân từ đơn dài hơn cả maxWidth (vd: "xvfxcbbbbbb...") -> cắt theo ký tự
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          cur = chunk;
        } else {
          cur = word;
        }
      }
      if (cur) lines.push(cur);
    }

    return lines.length ? lines : [str];
  }

  _appendLine(text, color = "#ffffff", time = null) {
    // Format timestamp
    let tsStr = "";
    if (time) {
      const d = new Date(time);
      const diffMin = Math.floor((Date.now() - time) / 60000);
      if (diffMin < 1)       tsStr = "vừa xong";
      else if (diffMin < 60) tsStr = `${diffMin}ph`;
      else if (d.toDateString() === new Date().toDateString())
        tsStr = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      else
        tsStr = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
    }

    const cbW = this._chatBox?.w || 260;
    const maxW = Math.max(80, cbW - (tsStr ? 58 : 8));
    const wrapped = this._wrapLineToWidth(text, maxW);

    wrapped.forEach((line, idx) => {
      this._allMessages.push({
        text: line,
        color,
        tsStr: idx === 0 ? tsStr : "",
      });
    });

    // Giới hạn 200 dòng
    while (this._allMessages.length > 200) this._allMessages.shift();

    // Auto-scroll xuống bottom khi đang ở bottom
    if (this._scrollOffset === 0) {
      this._renderMessages();
    }
    this._updateScrollbar();
  }

  _focusInput() {
    this._focused = true;
    this._drawInputPill?.(true);
    this._placeholder?.setVisible(false);
    if (!this._keyListener) {
      this._keyListener = (e) => {
        if (!this._focused) return;
        if (e.key === "Enter")          { this._sendMessage(); }
        else if (e.key === "Backspace") { this._inputText = this._inputText.slice(0, -1); this._syncInput(); }
        else if (e.key === "Escape")    { this._focused = false; this._drawInputPill?.(false); }
        else if (e.key.length === 1 && this._inputText.length < 200) {
          this._inputText += e.key; this._syncInput();
        }
      };
      window.addEventListener("keydown", this._keyListener);
    }
  }

  _removeKeyListener() {
    if (this._keyListener) {
      window.removeEventListener("keydown", this._keyListener);
      this._keyListener = null;
    }
  }

  _syncInput() {
    this._inputDisplay?.setText(this._inputText);
    this._placeholder?.setVisible(this._inputText.length === 0);
  }

  _sendMessage() {
    const msg = this._inputText.trim();
    if (!msg) return;
    this.socket?.emit(`chat:${this.channel}:send`, { message: msg });
    this._inputText = "";
    this._syncInput();
    this._placeholder?.setVisible(true);
    // Scroll về bottom khi gửi
    this._scrollOffset = 0;
    this._renderMessages();
    this._updateScrollbar();
  }

  _bindSocket() {
    if (!this.socket) return;
    this._onMessage = (data) => {
      const isMe = this.myId && Number(data.user_id) === this.myId;
      const label = isMe ? `[Bạn] ${data.message}` : `[${data.name}] ${data.message}`;
      this._appendLine(label, isMe ? "#aaddff" : "#ffffff", data.time);
      const rawMsg = String(data.message || "");
      const em = rawMsg.match(/\[e:(\d{1,2})\]/);
      if (em && this.onEmojiMessage) {
        this.onEmojiMessage(Number(data.user_id), Number(em[1]));
      }
      const cleanText = rawMsg.replace(/\[e:\d{1,2}\]/g, "").trim();
      if (cleanText && this.onTextMessage) {
        this.onTextMessage(Number(data.user_id), cleanText, data);
      }
    };
    this._onHistory = (history) => {
      history.forEach(d => {
        const isMe = this.myId && Number(d.user_id) === this.myId;
        const label = isMe ? `[Bạn] ${d.message}` : `[${d.name}] ${d.message}`;
        this._appendLine(label, isMe ? "#aaddff" : "#ffffff", d.time);
      });
    };
    this._onError = (data) => {
      this._appendLine(`⚠ ${data.message}`, "#ff8888");
    };
    this._onWorldAnnouncement = (data) => {
      if (this.channel === "world" && data?.message && this._setWorldBanner) {
        this._setWorldBanner(data.message, data.icon);
      }
    };
    this.socket.on(`chat:${this.channel}:message`, this._onMessage);
    this.socket.on(`chat:${this.channel}:history`, this._onHistory);
    this.socket.on("chat:error", this._onError);
    if (this.channel === "world") this.socket.on("world:announcement", this._onWorldAnnouncement);
    if (this.channel === "world") this.socket.emit("chat:world:join");
    if (this.channel === "room")  this.socket.emit("chat:room:history:get");
  }

  _unbindSocket() {
    if (!this.socket) return;
    if (this._onMessage) this.socket.off(`chat:${this.channel}:message`, this._onMessage);
    if (this._onHistory) this.socket.off(`chat:${this.channel}:history`, this._onHistory);
    if (this._onError)   this.socket.off("chat:error", this._onError);
    if (this._onWorldAnnouncement) this.socket.off("world:announcement", this._onWorldAnnouncement);
  }
}
