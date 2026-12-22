// =============================================================================
// src/scenes/tarot/TarotCardTextures.js — Extracted TarotScene Module
// =============================================================================
import { SERVER_URL } from "../../config.js";
import { setupClickSound, playOutSound } from "../../utils/clickSound.js";
import { createLoadingOverlay } from "../../utils/loadingOverlay.js";
import { getTarotLevel, saveTarotLevels, tarotImagePath, prepareLevelTexture, markLevelTexture } from "../../utils/tarotLevel.js";
import { drawCreamBoxPanel } from "../../utils/creamPanel.js";
import PowerDiceSystem, { resolveDiceSkinPalette, DEFAULT_DICE_CONFIG } from "../components/PowerDiceSystem.js";
import { createCardSelectionGlow } from "../../utils/selectionGlow.js";
import { createGlassCornerRibbon } from "../../utils/glassRibbon.js";
import { openTarotShowcaseModal, closeTarotShowcaseModal } from "../../utils/tarotShowcaseModal.js";

export const TarotCardTexturesMethods = {
    _getLvBadgeTexture(lv, cardW) {
        const prefixSize = Math.max(13, Math.round(cardW * 0.105));
        const numSize    = Math.max(24, Math.round(cardW * 0.215));
        const key        = `tarot_lv_gold_v2_${lv}_${prefixSize}_${numSize}`;
        const DPR        = 2;
        const padX       = 8;
        const padY       = 6;

        if (!this.textures.exists(key)) {
            const tmp = document.createElement("canvas").getContext("2d");
            tmp.font = `italic 800 ${prefixSize}px Signika, sans-serif`;
            const wPref = Math.ceil(tmp.measureText("LV").width);
            tmp.font = `italic 800 ${numSize}px Signika, sans-serif`;
            const wNum  = Math.ceil(tmp.measureText(String(lv)).width);

            const gap = 3;
            const cw  = wPref + gap + wNum + padX * 2 + 4;
            const ch  = numSize + padY * 2;

            const cvs = document.createElement("canvas");
            cvs.width  = cw * DPR;
            cvs.height = ch * DPR;
            const ctx  = cvs.getContext("2d");
            ctx.scale(DPR, DPR);

            const baseY = padY + numSize * 0.84;

            const drawGoldPart = (text, px, py, fs, strokeW) => {
                ctx.save();
                // Hơi nghiêng chữ sang phải giống mẫu LV 20
                ctx.translate(px, py);
                ctx.transform(1, 0, -0.14, 1, 0, 0);

                ctx.font = `800 ${fs}px Signika, sans-serif`;
                ctx.textAlign = "left";
                ctx.textBaseline = "alphabetic";
                ctx.lineJoin = "round";
                ctx.lineCap = "round";

                // Bóng mềm nhẹ dưới viền
                ctx.save();
                ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
                ctx.shadowBlur = 2.0;
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 1.4;
                ctx.lineWidth = strokeW;
                ctx.strokeStyle = "#2f1604";
                ctx.strokeText(text, 0, 0);
                ctx.restore();

                // Viền nâu đen thanh mảnh sắc nét
                ctx.lineWidth = strokeW;
                ctx.strokeStyle = "#2f1604";
                ctx.strokeText(text, 0, 0);

                // Gradient vàng kem sáng -> vàng rực -> vàng mật ong chuẩn mẫu LV 20
                const g = ctx.createLinearGradient(0, -fs * 0.80, 0, fs * 0.06);
                g.addColorStop(0, "#fffef0");
                g.addColorStop(0.52, "#ffe169");
                g.addColorStop(1, "#e29a20");
                ctx.fillStyle = g;
                ctx.fillText(text, 0, 0);
                ctx.restore();
            };

            drawGoldPart("LV", padX, baseY - 1, prefixSize, Math.max(2.1, prefixSize * 0.16));
            drawGoldPart(String(lv), padX + wPref + gap, baseY, numSize, Math.max(2.9, numSize * 0.125));

            this.textures.addCanvas(key, cvs);
            this._lvTexSizes = this._lvTexSizes || {};
            this._lvTexSizes[key] = { w: cw, h: ch };
        }

        const sz = this._lvTexSizes?.[key] || { w: 68, h: 36 };
        return { key, w: sz.w, h: sz.h };
    },

    _getCrispCardTexture(srcKey, maxW, maxH) {
        if (!this.textures?.exists(srcKey)) return null;
        const tex = this.textures.get(srcKey);
        const srcImg = tex?.getSourceImage?.();
        if (!srcImg || !srcImg.width || !srcImg.height) return null;

        const lv = tex.customData?.tarotLevel || 1;
        const scale = Math.min(maxW / srcImg.width, maxH / srcImg.height);
        const fitW = Math.max(1, Math.round(srcImg.width * scale));
        const fitH = Math.max(1, Math.round(srcImg.height * scale));
        const outKey = `tarot_crisp_v1_${srcKey}_lv${lv}_${fitW}x${fitH}`;

        if (!this.textures.exists(outKey)) {
            // 1) Thu nhỏ chất lượng cao bằng Canvas2D (bicubic/Lanczos) về đúng tỷ lệ 1:1 WebGL
            const cvs = this._downsampleCanvas(srcImg, fitW, fitH);

            // 2) Tăng nét nhẹ (3x3 unsharp kernel) giúp chữ tiêu đề nhỏ trên thẻ sắc rõ
            const ctx = cvs.getContext("2d", { willReadFrequently: true });
            const imgData = ctx.getImageData(0, 0, fitW, fitH);
            const src = new Uint8ClampedArray(imgData.data);
            const dst = imgData.data;
            const amt = 0.36;
            const center = 1 + 4 * amt;
            for (let y = 1; y < fitH - 1; y++) {
                const row = y * fitW;
                for (let x = 1; x < fitW - 1; x++) {
                    const i = (row + x) * 4;
                    if (src[i + 3] < 20) continue;
                    const up    = ((y - 1) * fitW + x) * 4;
                    const down  = ((y + 1) * fitW + x) * 4;
                    const left  = (row + x - 1) * 4;
                    const right = (row + x + 1) * 4;
                    for (let c = 0; c < 3; c++) {
                        const v = src[i + c] * center
                            - (src[up + c] + src[down + c] + src[left + c] + src[right + c]) * amt;
                        dst[i + c] = v < 0 ? 0 : (v > 255 ? 255 : v);
                    }
                }
            }
            ctx.putImageData(imgData, 0, 0);
            this.textures.addCanvas(outKey, cvs);
        }

        return { key: outKey, w: fitW, h: fitH };
    },

    _downsampleCanvas(src, targetW, targetH) {
        let cur = src;
        let cw = src.width;
        let ch = src.height;
        while (cw / 2 >= targetW && ch / 2 >= targetH) {
            const nw = Math.max(targetW, Math.round(cw / 2));
            const nh = Math.max(targetH, Math.round(ch / 2));
            const step = document.createElement("canvas");
            step.width = nw;
            step.height = nh;
            const sctx = step.getContext("2d");
            sctx.imageSmoothingEnabled = true;
            sctx.imageSmoothingQuality = "high";
            sctx.drawImage(cur, 0, 0, nw, nh);
            cur = step;
            cw = nw;
            ch = nh;
        }
        if (cw !== targetW || ch !== targetH) {
            const out = document.createElement("canvas");
            out.width = targetW;
            out.height = targetH;
            const octx = out.getContext("2d");
            octx.imageSmoothingEnabled = true;
            octx.imageSmoothingQuality = "high";
            octx.drawImage(cur, 0, 0, targetW, targetH);
            return out;
        }
        return cur;
    },

    _getMiniGameDiceTexture(displaySize = 14) {
        const cfg = { ...DEFAULT_DICE_CONFIG, ...(this._diceConfig || {}) };
        const pal = this._dicePalette || resolveDiceSkinPalette(cfg);
        const skinTag = cfg.dice_skin || "ruby";
        const targetPx = Math.max(24, Math.round(Number(displaySize || 14) * 2));
        const key = `tarot_mini_admin_3ddice_v8_${targetPx}_${skinTag}_${(pal.bodyLight || "").replace("#", "")}_${(pal.bodyMid || "").replace("#", "")}_${(pal.pipFill || "").replace("#", "")}`;
        if (this.textures.exists(key)) return key;

        const DPR = 4;
        const S = 32;
        const cvs = document.createElement("canvas");
        cvs.width = S * DPR;
        cvs.height = S * DPR;
        const ctx = cvs.getContext("2d");
        ctx.scale(DPR, DPR);

        // Dùng trực tiếp renderer _drawRounded3DDie của PowerDiceSystem (đồng bộ 100% cục xúc xắc apply trong Admin)
        const dummy = new PowerDiceSystem(null);
        dummy.applyDiceConfig(cfg);
        dummy._drawRounded3DDie(ctx, S / 2, S / 2, 10.6, {
            faceRx: 0,
            faceRy: 0,
            isoRx: 0.90,
            isoRy: 0.26,
            isoRz: -0.16,
            curSpinX: 0,
            curSpinY: 0,
            curSpinZ: 0,
        });

        // Progressive downsample 2 bước về đúng 2x kích thước hiển thị (chống mờ trên WebGL)
        const midPx = Math.max(targetPx * 2, 56);
        const mid = this._downsampleCanvas(cvs, midPx, midPx);
        const crisp = this._downsampleCanvas(mid, targetPx, targetPx);
        this.textures.addCanvas(key, crisp);
        return key;
    },

    _getGoldenStarTexture() {
        const key = "tarot_gold_star_soft_v3";
        if (this.textures.exists(key)) return key;

        const DPR = 4;
        const S = 22;
        const cvs = document.createElement("canvas");
        cvs.width = S * DPR;
        cvs.height = S * DPR;
        const ctx = cvs.getContext("2d");
        ctx.scale(DPR, DPR);

        const cx = S / 2, cy = S / 2 + 0.4;
        const outerR = 8.4, innerR = 4.5;
        const pts = [];
        for (let i = 0; i < 10; i++) {
            const ang = -Math.PI / 2 + (i * Math.PI) / 5;
            const rad = i % 2 === 0 ? outerR : innerR;
            pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
        }

        const traceSoftStar = (frac = 0.30) => {
            ctx.beginPath();
            for (let i = 0; i < pts.length; i++) {
                const prev = pts[(i - 1 + pts.length) % pts.length];
                const curr = pts[i];
                const next = pts[(i + 1) % pts.length];
                const p1x = curr[0] + (prev[0] - curr[0]) * frac;
                const p1y = curr[1] + (prev[1] - curr[1]) * frac;
                const p2x = curr[0] + (next[0] - curr[0]) * frac;
                const p2y = curr[1] + (next[1] - curr[1]) * frac;
                if (i === 0) ctx.moveTo(p1x, p1y);
                else ctx.lineTo(p1x, p1y);
                ctx.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
            }
            ctx.closePath();
        };

        traceSoftStar(0.30);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = "#522204";
        ctx.stroke();

        const g = ctx.createLinearGradient(0, cy - outerR, 0, cy + outerR);
        g.addColorStop(0.0, "#fffce0");
        g.addColorStop(0.45, "#ffd43b");
        g.addColorStop(1.0, "#e07b00");
        ctx.fillStyle = g;
        ctx.fill();

        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.beginPath();
        ctx.ellipse(cx - 1.4, cy - 2.6, 2.2, 1.3, -0.4, 0, Math.PI * 2);
        ctx.fill();

        const crisp = this._downsampleCanvas(cvs, 18, 18);
        this.textures.addCanvas(key, crisp);
        return key;
    },

    _getColorOrbTexture(colorInt) {
        const hex = (Number(colorInt) >>> 0).toString(16).padStart(6, "0");
        const key = `tarot_color_orb_crisp_v2_${hex}`;
        if (this.textures.exists(key)) return key;

        const DPR = 4;
        const S = 18;
        const cvs = document.createElement("canvas");
        cvs.width = S * DPR;
        cvs.height = S * DPR;
        const ctx = cvs.getContext("2d");
        ctx.scale(DPR, DPR);

        const cx = S / 2, cy = S / 2;
        const r = 6.6;
        const rC = (colorInt >> 16) & 0xff;
        const gC = (colorInt >> 8) & 0xff;
        const bC = colorInt & 0xff;
        const mix = (a, b, t) => Math.round(a + (b - a) * t);
        const hiCol   = `rgb(${mix(rC,255,0.58)},${mix(gC,255,0.58)},${mix(bC,255,0.58)})`;
        const midCol  = `rgb(${rC},${gC},${bC})`;
        const darkCol = `rgb(${mix(rC,0,0.34)},${mix(gC,0,0.34)},${mix(bC,0,0.34)})`;

        ctx.save();
        ctx.shadowColor = "rgba(60, 30, 5, 0.36)";
        ctx.shadowBlur = 2.0;
        ctx.shadowOffsetY = 1.0;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.restore();

        const rg = ctx.createRadialGradient(cx - 2.1, cy - 2.3, 0.8, cx, cy, r);
        rg.addColorStop(0.0, hiCol);
        rg.addColorStop(0.58, midCol);
        rg.addColorStop(1.0, darkCol);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = rg;
        ctx.fill();

        ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
        ctx.beginPath();
        ctx.ellipse(cx - 2.1, cy - 2.4, 2.0, 1.3, -0.55, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, r + 0.85, 0, Math.PI * 2);
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = "rgba(95, 56, 14, 0.48)";
        ctx.stroke();

        const crisp = this._downsampleCanvas(cvs, 22, 22);
        this.textures.addCanvas(key, crisp);
        return key;
    },

    _createCardOverlayNodes(x, y, cardW, cardH, data, baseDepth = 15, includeUsedRibbon = true) {
        const all = [];
        const lv  = Number(data?.level || 1);
        const cd  = Number(data?.cooldown_seconds || 0);
        const stripH = Math.max(20, Math.round(cardH * 0.124));
        const padX   = Math.max(6, Math.round(cardW * 0.048));
        const padBot = Math.max(6, Math.round(cardH * 0.032));
        const stripX = x + padX;
        const stripW = cardW - padX * 2;
        const stripY = y + cardH - stripH - padBot;
        const iconY  = stripY + stripH / 2;

        // 1. Thanh thông số tối nằm gọn 100% bên trong khung viền vàng của lá bài (không tràn ra mép)
        const footG = this.add.graphics().setDepth(baseDepth);
        footG.fillStyle(0x0c0805, 0.84);
        footG.fillRoundedRect(stripX, stripY, stripW, stripH, { tl: 0, tr: 0, bl: 4, br: 4 });
        footG.lineStyle(1, 0xffdc7d, 0.55);
        footG.beginPath();
        footG.moveTo(stripX + 1, stripY);
        footG.lineTo(stripX + stripW - 1, stripY);
        footG.strokePath();
        all.push(footG);

        // Icon cục xúc xắc 3D thu nhỏ gọn gàng (2x Retina theo đúng diceSz, không bị mờ)
        const diceSz  = Math.max(13, Math.round(stripH * 0.72));
        const diceKey = this._getMiniGameDiceTexture(diceSz);
        const diceX   = Math.round(stripX + 5 + diceSz / 2);
        const diceImg = this.add.image(diceX, Math.round(iconY), diceKey)
            .setDisplaySize(diceSz, diceSz)
            .setOrigin(0.5)
            .setDepth(baseDepth + 1);
        all.push(diceImg);

        // Chữ số lượt hồi chiêu đặt ngay bên phải cục xúc xắc
        const cdTxt = this.add.text(diceX + diceSz / 2 + 4, iconY, cd > 0 ? `${cd} lượt` : "Sẵn sàng", {
            fontFamily: "Signika",
            fontSize: `${Math.max(10.5, Math.round(stripH * 0.54))}px`,
            color: "#ffffff",
            fontStyle: "bold",
            stroke: "#090502",
            strokeThickness: 2.5,
        }).setOrigin(0, 0.5).setDepth(baseDepth + 1);
        all.push(cdTxt);

        // 2-3 ngôi sao vàng 5 cánh ở bên phải đáy thẻ (2 sao Lv1, 3 sao Lv2+)
        const starKey   = this._getGoldenStarTexture();
        const starCount = lv >= 2 ? 3 : 2;
        const starSz    = Math.max(10.5, Math.round(stripH * 0.55));
        const starGap   = starSz - 1;
        for (let i = 0; i < starCount; i++) {
            const sx = stripX + stripW - 4 - starSz / 2 - i * starGap;
            const sImg = this.add.image(sx, iconY, starKey)
                .setDisplaySize(starSz, starSz)
                .setOrigin(0.5)
                .setDepth(baseDepth + 1);
            all.push(sImg);
        }

        // 2. Chữ LV X cỡ lớn màu vàng kim viền đen đậm ngay phía trên thanh đáy (chuẩn mẫu LV 20)
        const lvTex = this._getLvBadgeTexture(lv, cardW);
        const lvImg = this.add.image(stripX + 2, stripY - 1, lvTex.key)
            .setDisplaySize(lvTex.w, lvTex.h)
            .setOrigin(0, 1)
            .setDepth(baseDepth + 1);
        all.push(lvImg);

        // 3. Ruy-băng xanh dương 3D "Đã dùng" + Viền kép trắng-xanh phát sáng Mẫu 3 đồng bộ Tủ đồ
        let usedRibbonNodes = null;
        if (includeUsedRibbon) {
            const selGlowNodes = createCardSelectionGlow(this, { w: cardW, h: cardH, r: 10 });
            selGlowNodes.forEach(node => {
                if (x) node.x += x;
                if (y) node.y += y;
                node.setDepth(baseDepth + 2);
                node.setVisible(false);
            });

            const ribSize = Math.min(Math.round(cardW * 0.56), 86);
            const rImg = createGlassCornerRibbon(this, {
                variant: "used",
                size: ribSize,
                cornerRadius: 10,
                x,
                y,
                depth: baseDepth + 3,
            });
            rImg.setVisible(false);

            usedRibbonNodes = [...selGlowNodes, rImg];
            all.push(...selGlowNodes, rImg);
        }

        return { all, usedRibbonNodes };
    },

    _refreshEquippedBadges() {
        if (!this._gridCardsByKey) return;
        const equippedSet = new Set(this.selectedSlots.filter(Boolean));
        this._gridCardsByKey.forEach((cardContainer, key) => {
            const isEquipped = equippedSet.has(key);
            if (Array.isArray(cardContainer._usedRibbonNodes)) {
                cardContainer._usedRibbonNodes.forEach(n => n?.setVisible?.(isEquipped));
            }
        });
    },

    createStyledCard(x, y, key, cardW, cardH) {
        const container = this.add.container(x, y);

        // Bóng đổ nhẹ dưới lá bài cho chiều sâu 3D
        const shadowG = this.add.graphics();
        shadowG.fillStyle(0x4a2e08, 0.24);
        shadowG.fillRoundedRect(2, 4, cardW, cardH, 10);
        container.add(shadowG);

        // Ảnh gốc thẻ bài đã downsample 1:1 + tăng nét nhẹ để chữ tiêu đề sắc rõ trên WebGL
        const crisp = this._getCrispCardTexture(key, cardW, cardH);
        const img = crisp
            ? this.add.image(Math.round(cardW / 2), Math.round(cardH / 2), crisp.key).setDisplaySize(crisp.w, crisp.h)
            : this.add.image(cardW / 2, cardH / 2, key);
        if (!crisp) {
            const scale = Math.min(cardW / img.width, cardH / img.height);
            img.setScale(scale);
        }
        container.add(img);

        // Các lớp đè (LV X + thanh thông số đáy + ruy-băng "Đã dùng")
        const data = this.cardData[key] || {};
        const overlay = this._createCardOverlayNodes(0, 0, cardW, cardH, data, 15, true);
        overlay.all.forEach(node => container.add(node));
        container._usedRibbonNodes = overlay.usedRibbonNodes;

        container.setInteractive(
            new Phaser.Geom.Rectangle(0, 0, cardW, cardH),
            Phaser.Geom.Rectangle.Contains
        );
        container.input.cursor = "pointer";

        container.on("pointerover", () => { img.setTint(0xe8f4ff); });
        container.on("pointerout",  () => { img.clearTint(); });

        container.on("pointerup", () => {
            if (this._dragMoved) return;

            if (this.isCardAlreadySelected(key, this.activeSlot)) {
                this.showToast("Bạn đã chọn thẻ này ở slot khác!");
                return;
            }

            img.clearTint();
            const glow = this.add.graphics().setDepth(50);
            glow.fillStyle(0xffffff, 0.24);
            glow.fillRoundedRect(0, 0, cardW, cardH, 10);
            container.add(glow);
            this.tweens.add({ targets: glow, alpha: 0, duration: 380, ease: "Sine.easeOut", onComplete: () => glow.destroy() });

            const worldX = (this.cardContainer?.x || 0) + x + cardW / 2;
            const worldY = (this.cardContainer?.y || 0) + y + cardH / 2;
            this._playEquipEffect(worldX, worldY, this._slots[this.activeSlot]);

            this._slots[this.activeSlot].setCard(this, key);
            this.selectedSlots[this.activeSlot] = key;
            this.renderEffects();
            this._refreshEquippedBadges();

            if (this.playerUserId) {
                const ids = this.selectedSlots.filter(Boolean).map(k => parseInt(k.split("_")[1]));
                this.saveActiveTarots(this.playerUserId, ids).catch(() => {});
            }

            if (this.activeSlot === 0 && !this._slots[1].hasCard) {
                this.activeSlot = 1; this._slots[1].drawActive();
            } else if (this.activeSlot === 1 && !this._slots[0].hasCard) {
                this.activeSlot = 0; this._slots[0].drawActive();
            }
        });

        return container;
    }
};
