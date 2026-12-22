// =============================================================================
// src/scenes/tarot/TarotGridAndEquip.js — Extracted TarotScene Module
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

export const TarotGridAndEquipMethods = {
    _createPurpleShowcaseTab(x, y) {
        const W = 76;
        const H = 60;
        const DPR = 2;
        const texKey = "tarot_purple_ribbon_tab_v1";

        if (!this.textures.exists(texKey)) {
            const pad = 10;
            const cw = (W + pad * 2) * DPR;
            const ch = (H + pad * 2) * DPR;
            const canvas = document.createElement("canvas");
            canvas.width = cw;
            canvas.height = ch;
            const ctx = canvas.getContext("2d");
            ctx.scale(DPR, DPR);
            ctx.translate(pad, pad);

            const drawRibbonPath = (inset = 0) => {
                const l = inset;
                const r = W - inset;
                const t = inset;
                const b = H - inset;
                const notch = 7;
                ctx.beginPath();
                ctx.moveTo(l, t + 4);
                ctx.quadraticCurveTo(l + notch, (t + b) / 2, l, b - 4);
                ctx.quadraticCurveTo(l, b, l + 4, b);
                ctx.lineTo(r - 6, b);
                ctx.quadraticCurveTo(r, b, r, b - 6);
                ctx.lineTo(r, t + 6);
                ctx.quadraticCurveTo(r, t, r - 6, t);
                ctx.lineTo(l + 4, t);
                ctx.quadraticCurveTo(l, t, l, t + 4);
                ctx.closePath();
            };

            // Bóng đổ mềm + chân 3D tím đậm
            ctx.save();
            ctx.shadowColor = "rgba(42, 8, 76, 0.36)";
            ctx.shadowBlur = 8;
            ctx.shadowOffsetX = 1;
            ctx.shadowOffsetY = 4;
            drawRibbonPath(0);
            ctx.fillStyle = "#540c96";
            ctx.fill();
            ctx.restore();

            // Chân 3D gờ dưới
            ctx.save();
            ctx.translate(0, 3);
            drawRibbonPath(0);
            ctx.fillStyle = "#580e9c";
            ctx.fill();
            ctx.restore();

            // Thân ruy-băng tím bóng
            ctx.save();
            drawRibbonPath(0);
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, "#df8dff");
            g.addColorStop(0.18, "#c25bf9");
            g.addColorStop(0.58, "#9b30ea");
            g.addColorStop(1, "#7418c2");
            ctx.fillStyle = g;
            ctx.fill();

            // Ánh bóng trên cùng
            ctx.clip();
            const gloss = ctx.createLinearGradient(0, 0, 0, H * 0.48);
            gloss.addColorStop(0, "rgba(255, 255, 255, 0.42)");
            gloss.addColorStop(1, "rgba(255, 255, 255, 0.0)");
            ctx.fillStyle = gloss;
            ctx.fillRect(0, 0, W, H * 0.48);

            // Mép gấp nổi bên phải giống mẫu thẻ ruy-băng
            const foldG = ctx.createLinearGradient(W - 9, 0, W, 0);
            foldG.addColorStop(0, "rgba(64, 10, 114, 0.32)");
            foldG.addColorStop(0.45, "rgba(244, 198, 255, 0.48)");
            foldG.addColorStop(1, "rgba(104, 22, 178, 0.45)");
            ctx.fillStyle = foldG;
            ctx.fillRect(W - 9, 0, 9, H);
            ctx.restore();

            // Viền ngoài mảnh
            drawRibbonPath(0.6);
            ctx.strokeStyle = "rgba(92, 16, 158, 0.65)";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Đường chỉ khâu nét đứt bên trong
            ctx.save();
            drawRibbonPath(4.5);
            ctx.setLineDash([4, 3]);
            ctx.strokeStyle = "rgba(255, 240, 255, 0.55)";
            ctx.lineWidth = 1.15;
            ctx.stroke();
            ctx.restore();

            this.textures.addCanvas(texKey, canvas);
        }

        const c = this.add.container(x, y).setDepth(35);
        const bg = this.add.image(0, 0, texKey).setDisplaySize(W + 20, H + 20);
        const lbl = this.add.text(-1, -1, "Xem\nhiệu ứng", {
            fontFamily: "Signika",
            fontSize: "13px",
            fontStyle: "bold",
            color: "#ffffff",
            align: "center",
            lineSpacing: -1,
            stroke: "#3c1060",
            strokeThickness: 4,
            shadow: { offsetX: 0, offsetY: 1.5, color: "#2d074d", blur: 2, fill: true },
        }).setOrigin(0.5);

        c.add([bg, lbl]);
        c.setSize(W, H).setInteractive({ cursor: "pointer" });

        c.on("pointerover", () => {
            bg.setTint(0xf2d9ff);
        });
        c.on("pointerout", () => {
            bg.clearTint();
        });
        c.on("pointerdown", () => {
            bg.setTint(0xd8b2f5);
            this.time.delayedCall(90, () => { if (bg?.active) bg.clearTint(); });
            const activeKey = this.selectedSlots[this.activeSlot] || this.selectedSlots[0] || this.selectedSlots[1];
            const activeId = activeKey ? this.cardData[activeKey]?.id : this.tarotList[0]?.id;
            const cards = this.tarotList.map((t) => {
                const d = this.cardData[`tarot_${t.id}`] || {};
                return {
                    id: t.id,
                    name: d.name || t.name,
                    effect: d.effect || t.description,
                    effect_type: d.effect_type || t.effect_type,
                    art_lv1: t.art_lv1,
                    art_lv2: t.art_lv2,
                    level: d.level || getTarotLevel(this, t.id),
                    cooldown_seconds: d.cooldown_seconds ?? t.cooldown_seconds ?? 0,
                    lv1_cooldown: d.lv1_cooldown ?? t.cooldown_seconds ?? 0,
                    lv2_cooldown: d.lv2_cooldown ?? Math.max(1, (t.cooldown_seconds ?? 3) - 2),
                };
            });
            const diceKey = this._getMiniGameDiceTexture(16);
            const starKey = this._getGoldenStarTexture();
            const toUrl = (k) => {
                try {
                    const src = this.textures.exists(k) ? this.textures.get(k).getSourceImage() : null;
                    return src && typeof src.toDataURL === "function" ? src.toDataURL() : null;
                } catch { return null; }
            };
            const firstSrc = this.textures.exists(`tarot_${this.tarotList[0]?.id}`)
                ? this.textures.get(`tarot_${this.tarotList[0]?.id}`).getSourceImage()
                : null;
            const cardRatio = firstSrc ? (firstSrc.width / firstSrc.height) : 0.68;
            const previewCardW = Math.max(88, Math.min(104, Math.round(144 * cardRatio)));
            const lv1Tex = this._getLvBadgeTexture(1, previewCardW);
            const lv2Tex = this._getLvBadgeTexture(2, previewCardW);

            openTarotShowcaseModal({
                cards,
                activeCardId: activeId,
                diceIconUrl: toUrl(diceKey),
                starIconUrl: toUrl(starKey),
                lvIcons: {
                    1: { url: toUrl(lv1Tex.key), w: lv1Tex.w, h: lv1Tex.h },
                    2: { url: toUrl(lv2Tex.key), w: lv2Tex.w, h: lv2Tex.h },
                },
                cardRatio,
            });
        });

        this._purpleShowcaseTab = c;
        return c;
    },

    _createPageArrow(x, y, dir) {
        const c = this.add.container(x, y).setDepth(30);
        const R = 22;

        // Vòng tròn kính trắng mờ nhẹ thanh thoát chuẩn mẫu
        const circle = this.add.graphics();
        const drawCircle = (enabled, hover = false) => {
            circle.clear();
            const a = enabled ? 1 : 0.4;
            // Nền kính trong mờ dịu nhẹ
            circle.fillStyle(0xeef4f8, (hover ? 0.36 : 0.24) * a);
            circle.fillCircle(0, 0, R);
            circle.fillStyle(0xffffff, (hover ? 0.28 : 0.18) * a);
            circle.fillCircle(0, -2, R - 3);
            // Viền trắng mảnh dịu (2px, alpha 0.72)
            circle.lineStyle(2, 0xffffff, (hover ? 0.85 : 0.72) * a);
            circle.strokeCircle(0, 0, R);
        };

        // Ảnh mũi tên vàng phóng lớn đầy đặn vừa khít bên trong vòng tròn trắng
        const img = this.add.image(0, 0, "arrow")
            .setDisplaySize(56, 56)
            .setFlipX(dir < 0);

        const draw = (enabled, hover = false) => {
            drawCircle(enabled, hover);
            img.setAlpha(enabled ? (hover ? 1 : 0.96) : 0.32);
            img.setTint(enabled ? 0xffffff : 0x777777);
            if (c.input) c.input.cursor = enabled ? "pointer" : "default";
        };

        draw(true, false);
        c.add([circle, img]);
        c.setSize(56, 56).setInteractive({ cursor: "pointer" });
        c._draw = draw;
        c._enabled = true;

        c.on("pointerover", () => { if (c._enabled) draw(true, true); });
        c.on("pointerout",  () => { draw(c._enabled, false); });
        c.on("pointerdown", () => {
            if (!c._enabled) return;
            this.tweens.add({ targets: c, scaleX: 0.92, scaleY: 0.92, duration: 60, yoyo: true });
            this._goToPage((this._gridPaging?.page || 0) + dir);
        });
        return c;
    },

    _goToPage(pageIdx) {
        if (!this._gridPaging) return;
        const clamped = Math.max(0, Math.min(this._gridPaging.totalPages - 1, pageIdx));
        this._gridPaging.page = clamped;
        this._gridPaging.targetX = this._gridPaging.baseX - clamped * this._gridPaging.stride;
        this.velocityX = 0;
        this._updatePageArrowState();
    },

    _updatePageArrowState() {
        if (!this._gridPaging) return;
        const { page, totalPages } = this._gridPaging;
        if (this._prevPageBtn) {
            this._prevPageBtn._enabled = page > 0;
            this._prevPageBtn._draw(page > 0, false);
        }
        if (this._nextPageBtn) {
            this._nextPageBtn._enabled = page < totalPages - 1;
            this._nextPageBtn._draw(page < totalPages - 1, false);
        }
    },

    update() {
        if (this.cardContainer && !this.isDragging && this._gridPaging) {
            const target = this._gridPaging.targetX;
            if (Math.abs(this.cardContainer.x - target) > 0.4) {
                this.cardContainer.x = Phaser.Math.Linear(this.cardContainer.x, target, 0.18);
            } else {
                this.cardContainer.x = target;
            }
        }
    },

    createStyledPanel(x, y, w, h, radius) {
        return drawCreamBoxPanel(this, {
            left: x - w / 2,
            top: y - h / 2,
            width: w,
            height: h,
            radius,
            depth: 2,
        });
    },

    buildLeftContent(cx, cy, w, h) {
        const top    = cy - h / 2;
        const padX   = 22;

        // ── 1. Tính chiều cao tổng cả cột trái để căn giữa dọc & ngang tuyệt đối ──
        const OUTER_PAD  = 20;
        const gap        = 12;
        const PAD        = 14;
        const contentW   = w - OUTER_PAD * 2;
        const boxW       = contentW;
        const slotW      = Math.floor((boxW - PAD * 2 - gap) / 2);
        const slotH      = Math.round(slotW * 1.42);
        const boxH       = PAD * 2 + slotH;
        const boxX       = Math.round(cx - boxW / 2);
        const boxR       = 15;

        // Căn giữa dọc toàn bộ cột (khung xanh + tiêu đề Thông tin thẻ + 2 hộp mô tả) trong panel trái
        const gapToTitle = 14;
        const titleH     = 26;
        const titleGap   = 10;
        const infoBoxGap = 12;
        const maxAvail   = h - 32 - boxH - gapToTitle - titleH - titleGap - infoBoxGap;
        const infoBoxH   = Math.max(72, Math.min(86, Math.floor(maxAvail / 2)));
        const totalColH  = boxH + gapToTitle + titleH + titleGap + infoBoxH * 2 + infoBoxGap;
        const boxY       = Math.round(top + (h - totalColH) / 2);

        const boxG = this.add.graphics().setDepth(3);

        // Viền sáng mảnh ngoài tạo cảm giác khung ăn lõm vào nền giấy kem
        boxG.fillStyle(0xffffff, 0.55);
        boxG.fillRoundedRect(boxX - 1, boxY + 1, boxW + 2, boxH + 2, boxR + 1);

        // Nền xanh biển sâu (linear-gradient #0d4a63 -> #176c8c)
        boxG.fillGradientStyle(0x0d4a63, 0x0d4a63, 0x176c8c, 0x176c8c, 1);
        boxG.fillRoundedRect(boxX, boxY, boxW, boxH, boxR);

        // Đổ bóng lõm sâu bên trong (inset 0 4px 10px rgba(0,0,0,0.45))
        boxG.fillGradientStyle(0x02131c, 0x02131c, 0x0d4a63, 0x0d4a63, 0.62, 0.62, 0, 0);
        boxG.fillRoundedRect(boxX + 1, boxY + 1, boxW - 2, 18, { tl: boxR - 1, tr: boxR - 1, bl: 0, br: 0 });
        boxG.lineStyle(4, 0x031824, 0.42);
        boxG.strokeRoundedRect(boxX + 2, boxY + 2, boxW - 4, boxH - 4, boxR - 2);

        // Viền sáng mảnh bao quanh khung lõm
        boxG.lineStyle(2, 0x6ce0ff, 0.78);
        boxG.strokeRoundedRect(boxX, boxY, boxW, boxH, boxR);

        // Đường chỉ nét đứt mảnh bên trong khung xanh (giống ảnh mẫu 1)
        const ins = 6;
        boxG.lineStyle(1.1, 0xb6efff, 0.28);
        const dash = 7, skip = 5;
        const lx = boxX + ins, ly = boxY + ins, lw = boxW - ins * 2, lh = boxH - ins * 2, lr = boxR - 5;
        for (let d = lr; d < lw - lr; d += dash + skip) {
            const e = Math.min(d + dash, lw - lr);
            boxG.beginPath(); boxG.moveTo(lx + d, ly); boxG.lineTo(lx + e, ly); boxG.strokePath();
            boxG.beginPath(); boxG.moveTo(lx + d, ly + lh); boxG.lineTo(lx + e, ly + lh); boxG.strokePath();
        }
        for (let d = lr; d < lh - lr; d += dash + skip) {
            const e = Math.min(d + dash, lh - lr);
            boxG.beginPath(); boxG.moveTo(lx, ly + d); boxG.lineTo(lx, ly + e); boxG.strokePath();
            boxG.beginPath(); boxG.moveTo(lx + lw, ly + d); boxG.lineTo(lx + lw, ly + e); boxG.strokePath();
        }

        // ── 2 Slot thẻ căn giữa ngang & dọc tuyệt đối trong khung xanh ───────
        const slotY   = Math.round(boxY + boxH / 2);
        const slot1X  = Math.round(cx - (slotW + gap) / 2);
        const slot2X  = Math.round(cx + (slotW + gap) / 2);

        this._slots = [];
        [slot1X, slot2X].forEach((sx, i) => {
            const slot = this.buildSlot(sx, slotY, slotW, slotH, i);
            this._slots.push(slot);
        });

        // ── 2. Vùng Thông tin thẻ (cùng chiều rộng khung xanh, căn giữa đối xứng) ─
        this._effectAreaTop = boxY + boxH + gapToTitle;
        this._effectAreaBot = top + h - (boxY - top);
        this._effectBoxH    = infoBoxH;
        this._effectBoxGap  = infoBoxGap;
        this._effectTitleGap = titleGap;
        this._effectCX   = cx;
        this._effectW    = contentW;
        this._effectObjs = [];
        this.renderEffects();
    },

    buildSlot(cx, cy, w, h, idx) {
        const g = this.add.graphics().setDepth(4);
        const r = 12;

        const drawEmpty = () => {
            g.clear();
            // Ô lõm tối bên trong khung biển sâu
            g.fillStyle(0x062938, 0.72);
            g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, r);
            g.lineStyle(1.8, 0x56c8e8, 0.52);
            g.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, r);

            // Nét đứt mảnh bên trong ô trống
            const ins = 6;
            g.lineStyle(1.1, 0xb8eeff, 0.35);
            const dash = 7, skip = 5;
            const lx = cx - w / 2 + ins, ly = cy - h / 2 + ins;
            const lw = w - ins * 2, lh = h - ins * 2;
            const lr = r - 4;
            for (let d = lr; d < lw - lr; d += dash + skip) {
                const e = Math.min(d + dash, lw - lr);
                g.beginPath(); g.moveTo(lx + d, ly); g.lineTo(lx + e, ly); g.strokePath();
                g.beginPath(); g.moveTo(lx + d, ly + lh); g.lineTo(lx + e, ly + lh); g.strokePath();
            }
            for (let d = lr; d < lh - lr; d += dash + skip) {
                const e = Math.min(d + dash, lh - lr);
                g.beginPath(); g.moveTo(lx, ly + d); g.lineTo(lx, ly + e); g.strokePath();
                g.beginPath(); g.moveTo(lx + lw, ly + d); g.lineTo(lx + lw, ly + e); g.strokePath();
            }
        };

        const drawActive = () => {
            drawEmpty();
            g.fillStyle(0x18c5e0, 0.14);
            g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, r);
            g.lineStyle(2.6, 0x4ef0ff, 1);
            g.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, r);
        };

        const drawHasCard = () => {
            g.clear();
            g.fillStyle(0x000000, 0.38);
            g.fillRoundedRect(cx - w / 2 + 2, cy - h / 2 + 3, w, h, r);
            g.fillStyle(0x082e40, 1);
            g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, r);
            g.lineStyle(2, 0xffe07d, 0.92);
            g.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, r);
        };

        drawEmpty();

        const hintTxt = this.add.text(cx, cy, "Chọn\nthẻ bài", {
            fontFamily: "Signika", fontSize: "13px",
            color: "#9adfff", fontStyle: "bold",
            stroke: "#072638", strokeThickness: 2.5,
            align: "center",
        }).setOrigin(0.5).setDepth(5).setAlpha(0.78);

        let imgObj = null;
        let overlayObjs = [];
        let maskG = null;

        const clearCard = () => {
            if (imgObj) { imgObj.destroy(); imgObj = null; }
            if (maskG)  { maskG.destroy();  maskG  = null; }
            overlayObjs.forEach(o => { try { o?.destroy?.(); } catch (_) {} });
            overlayObjs = [];
            ref.hasCard = false;
            ref.imgObj  = null;
            hintTxt.setVisible(true);
            drawEmpty();
        };

        const zone = this.add.zone(cx, cy, w, h)
            .setInteractive({ cursor: "pointer" }).setDepth(10);

        zone.on("pointerup", () => {
            if (ref.hasCard) {
                this.selectedSlots[idx] = null;
                clearCard();
                this.renderEffects();
                this._refreshEquippedBadges();
                if (this.playerUserId) {
                    const ids = this.selectedSlots.filter(Boolean).map(k => parseInt(k.split("_")[1]));
                    this.saveActiveTarots(this.playerUserId, ids).catch(() => {});
                }
            } else {
                this.activeSlot = idx;
                this._slots.forEach((s, i) => {
                    if (i === idx) s.drawActive();
                    else if (!s.hasCard) s.drawEmpty();
                });
            }
        });

        const ref = {
            g, hintTxt, cx, cy, w, h, r,
            hasCard: false, imgObj: null,
            drawEmpty, drawActive, drawHasCard,
            setCard(scene, key) {
                clearCard();
                hintTxt.setVisible(false);
                drawHasCard();

                const crisp = scene._getCrispCardTexture?.(key, w - 2, h - 2);
                const img = crisp
                    ? scene.add.image(Math.round(cx), Math.round(cy), crisp.key).setDisplaySize(crisp.w, crisp.h).setDepth(5)
                    : scene.add.image(cx, cy, key);
                if (!crisp) {
                    const scale = Math.min((w - 2) / img.width, (h - 2) / img.height);
                    img.setScale(scale).setDepth(5);
                }
                imgObj = img;
                ref.imgObj = img;
                ref.hasCard = true;

                maskG = scene.make.graphics();
                maskG.fillStyle(0xffffff);
                maskG.fillRoundedRect(cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h - 4, r - 2);
                img.setMask(maskG.createGeometryMask());

                // Đè badge LV + thanh thông số đáy lên thẻ đang trang bị
                const data = scene.cardData[key] || {};
                const ov = scene._createCardOverlayNodes(cx - w / 2, cy - h / 2, w, h, data, 7, false);
                overlayObjs = ov.all;
            }
        };
        return ref;
    },

    renderEffects() {
        this._effectObjs.forEach(o => o.destroy());
        this._effectObjs = [];

        const cx      = this._effectCX;
        const w       = this._effectW;
        const areaTop = this._effectAreaTop || 0;
        const areaBot = this._effectAreaBot || areaTop + 200;
        const areaH   = areaBot - areaTop;

        // Tiêu đề "Thông tin thẻ" phong cách chữ "Chỉ số" (kem trắng -> kem bơ nhạt, viền nâu sô-cô-la tròn đậm, giãn chữ nhẹ thoáng mắt)
        const titleH = 26;
        const titleKey = "tarot_info_title_chiso_v2";
        if (!this.textures.exists(titleKey)) {
            const DPR = 2;
            const tw = 240, th = 36;
            const cvs = document.createElement("canvas");
            cvs.width = tw * DPR;
            cvs.height = th * DPR;
            const ctx = cvs.getContext("2d");
            ctx.scale(DPR, DPR);

            const label = "Thông tin thẻ";
            const letterSpace = 1.4;
            ctx.font = "800 20px Signika, sans-serif";
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.lineJoin = "round";
            ctx.lineCap = "round";

            const chars = Array.from(label);
            const widths = chars.map(ch => ctx.measureText(ch).width);
            const totalW = widths.reduce((a, b) => a + b, 0) + letterSpace * Math.max(0, chars.length - 1);
            const startX = (tw - totalW) / 2;
            const drawSpaced = (mode) => {
                let xCur = startX;
                chars.forEach((ch, idx) => {
                    if (mode === "stroke") ctx.strokeText(ch, xCur, th / 2);
                    else ctx.fillText(ch, xCur, th / 2);
                    xCur += widths[idx] + letterSpace;
                });
            };

            // Bóng nhẹ dưới viền
            ctx.save();
            ctx.shadowColor = "rgba(58, 26, 4, 0.36)";
            ctx.shadowBlur = 1.5;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 1.5;
            ctx.lineWidth = 4.6;
            ctx.strokeStyle = "#4f2505";
            drawSpaced("stroke");
            ctx.restore();

            // Viền nâu sô-cô-la sắc nét + ruột gradient kem trắng -> kem vàng nhạt (giống "Chỉ số")
            ctx.lineWidth = 4.6;
            ctx.strokeStyle = "#4f2505";
            drawSpaced("stroke");

            const gFill = ctx.createLinearGradient(0, th / 2 - 11, 0, th / 2 + 11);
            gFill.addColorStop(0, "#fffef7");
            gFill.addColorStop(0.55, "#fff4c6");
            gFill.addColorStop(1, "#f2d88e");
            ctx.fillStyle = gFill;
            drawSpaced("fill");

            this.textures.addCanvas(titleKey, cvs);
        }
        const selected   = this.selectedSlots.filter(Boolean);
        const BOX_GAP    = this._effectBoxGap || 12;
        const titleGap   = this._effectTitleGap || 10;
        const BOX_H      = selected.length > 0
            ? (this._effectBoxH || 82)
            : 58;
        const boxesH     = selected.length > 0
            ? selected.length * BOX_H + (selected.length - 1) * BOX_GAP
            : BOX_H;
        const blockH     = titleH + titleGap + boxesH;
        // Khi có đủ 2 thẻ: bám đúng mốc areaTop để đối xứng top/bottom toàn panel trái;
        // khi ít hơn 2 thẻ: căn giữa dọc gọn trong phần còn lại
        const blockTop   = selected.length >= 2
            ? areaTop
            : areaTop + Math.max(0, (areaH - blockH) / 2);

        const titleTxt = this.add.image(cx, Math.round(blockTop + titleH / 2), titleKey)
            .setDisplaySize(240, 36).setOrigin(0.5, 0.5).setDepth(6);
        this._effectObjs.push(titleTxt);

        const contentTop = Math.round(blockTop + titleH + titleGap);
        const contentH   = boxesH;

        const drawRecessedInfoBox = (bx, by, bw, bh, rad = 13) => {
            const rw = Math.round(bw);
            const rh = Math.round(bh);
            const rr = Math.round(rad);
            const PAD = 4;
            const bKey = `tarot_recessed_info_v1_${rw}x${rh}_r${rr}`;

            if (!this.textures.exists(bKey)) {
                const cvs = document.createElement("canvas");
                cvs.width = rw + PAD * 2;
                cvs.height = rh + PAD * 2;
                const ctx = cvs.getContext("2d");
                const x = PAD, y = PAD;

                const traceRR = (rx, ry, ww, hh, cr) => {
                    const k = Math.min(cr, ww / 2, hh / 2);
                    ctx.beginPath();
                    ctx.moveTo(rx + k, ry);
                    ctx.lineTo(rx + ww - k, ry);
                    ctx.arcTo(rx + ww, ry, rx + ww, ry + k, k);
                    ctx.arcTo(rx + ww, ry + hh, rx + ww - k, ry + hh, k);
                    ctx.lineTo(rx + k, ry + hh);
                    ctx.arcTo(rx, ry + hh, rx, ry + hh - k, k);
                    ctx.arcTo(rx, ry, rx + k, ry, k);
                    ctx.closePath();
                };

                // 1) Gờ sáng trắng kem ở mép dưới ngoài (tạo ảo giác khắc lõm 3D xuống mặt giấy)
                ctx.save();
                traceRR(x, y + 1.5, rw, rh, rr);
                ctx.fillStyle = "rgba(255, 255, 255, 0.76)";
                ctx.fill();
                ctx.restore();

                // 2) Nền rãnh vàng kem ấm dịu (#e2cca0 -> #ecdcb6 -> #f4e8ca) + bóng lõm cạnh trên
                ctx.save();
                traceRR(x, y, rw, rh, rr);
                ctx.clip();

                const grad = ctx.createLinearGradient(0, y, 0, y + rh);
                grad.addColorStop(0, "#e2cca0");
                grad.addColorStop(0.36, "#ecdcb6");
                grad.addColorStop(1, "#f4e8ca");
                ctx.fillStyle = grad;
                ctx.fillRect(x, y, rw, rh);

                // Bóng lõm mềm ở cạnh trên + 2 mép trái/phải
                const topShade = ctx.createLinearGradient(0, y, 0, y + 11);
                topShade.addColorStop(0, "rgba(105, 68, 15, 0.25)");
                topShade.addColorStop(0.5, "rgba(105, 68, 15, 0.09)");
                topShade.addColorStop(1, "rgba(105, 68, 15, 0)");
                ctx.fillStyle = topShade;
                ctx.fillRect(x, y, rw, 11);

                const leftShade = ctx.createLinearGradient(x, 0, x + 6, 0);
                leftShade.addColorStop(0, "rgba(105, 68, 15, 0.11)");
                leftShade.addColorStop(1, "rgba(105, 68, 15, 0)");
                ctx.fillStyle = leftShade;
                ctx.fillRect(x, y, 6, rh);

                const rightShade = ctx.createLinearGradient(x + rw - 6, 0, x + rw, 0);
                rightShade.addColorStop(0, "rgba(105, 68, 15, 0)");
                rightShade.addColorStop(1, "rgba(105, 68, 15, 0.10)");
                ctx.fillStyle = rightShade;
                ctx.fillRect(x + rw - 6, y, 6, rh);
                ctx.restore();

                // 3) Viền rãnh nâu mảnh đậm phía trên, dịu dần xuống dưới
                ctx.save();
                traceRR(x + 0.5, y + 0.5, rw - 1, rh - 1, rr);
                const bGrad = ctx.createLinearGradient(0, y, 0, y + rh);
                bGrad.addColorStop(0, "rgba(148, 106, 44, 0.74)");
                bGrad.addColorStop(0.55, "rgba(176, 138, 76, 0.54)");
                bGrad.addColorStop(1, "rgba(196, 160, 98, 0.42)");
                ctx.strokeStyle = bGrad;
                ctx.lineWidth = 1.4;
                ctx.stroke();
                ctx.restore();

                this.textures.addCanvas(bKey, cvs);
            }

            const img = this.add.image(Math.round(bx + rw / 2), Math.round(by + rh / 2), bKey).setDepth(5);
            this._effectObjs.push(img);
            return img;
        };

        if (selected.length === 0) {
            const ebH = 54;
            const ebY = contentTop + (contentH - ebH) / 2;
            drawRecessedInfoBox(cx - w / 2, ebY, w, ebH, 13);

            const t = this.add.text(cx, ebY + ebH / 2, "← Chọn thẻ bài để xem tác dụng", {
                fontFamily: "Signika", fontSize: "13px",
                color: "#6b4514", fontStyle: "bold",
            }).setOrigin(0.5).setDepth(6);
            this._effectObjs.push(t);
            return;
        }

        let yy = contentTop;

        selected.forEach((key) => {
            const data = this.cardData[key];
            if (!data) return;

            const boxX = cx - w / 2;
            drawRecessedInfoBox(boxX, yy, w, BOX_H, 13);

            const nameCY = yy + BOX_H * 0.29;
            const descCY = yy + BOX_H * 0.70;

            // Tên thẻ đặt sát mép trái gọn gàng (đã bỏ nút chấm tròn)
            this._effectObjs.push(this.add.text(boxX + 12, nameCY, data.name, {
                fontFamily: "Signika", fontSize: "14.5px", color: "#4a2400", fontStyle: "bold", resolution: 2,
            }).setOrigin(0, 0.5).setDepth(6));

            // Pill Cooldown + Level bên phải kèm icon xúc xắc nhỏ đồng bộ
            const cd = Number(data.cooldown_seconds || 0);
            const lv = Number(data.level || 1);
            const cdLabel = cd > 0 ? `${cd} lượt · Lv.${lv}` : `Lv.${lv}`;
            const cdTxt = this.add.text(0, nameCY, cdLabel, {
                fontFamily: "Signika", fontSize: "11.5px", color: "#5e3308", fontStyle: "bold",
            }).setOrigin(1, 0.5).setDepth(7);

            const diceSz   = cd > 0 ? 13 : 0;
            const diceKey  = cd > 0 ? this._getMiniGameDiceTexture(diceSz) : null;
            const hasDice  = Boolean(diceKey && this.textures.exists(diceKey));
            const pillPadX = 7;
            const pillW    = pillPadX * 2 + (hasDice ? diceSz + 4 : 0) + cdTxt.width;
            const pillH    = 19;
            const pillX    = boxX + w - 9 - pillW;
            const pillY    = nameCY - pillH / 2;

            const pillG = this.add.graphics().setDepth(6);
            pillG.fillStyle(0xfff9ea, 0.88);
            pillG.fillRoundedRect(pillX, pillY, pillW, pillH, pillH / 2);
            pillG.lineStyle(1, 0xc29a56, 0.65);
            pillG.strokeRoundedRect(pillX, pillY, pillW, pillH, pillH / 2);
            this._effectObjs.push(pillG);

            if (hasDice) {
                this._effectObjs.push(
                    this.add.image(pillX + pillPadX + diceSz / 2, nameCY, diceKey)
                        .setDisplaySize(diceSz, diceSz).setOrigin(0.5).setDepth(7)
                );
            }
            cdTxt.setX(pillX + pillW - pillPadX);
            this._effectObjs.push(cdTxt);

            // Đường phân cách khắc mảnh (nâu dịu + sợi sáng)
            const divY = yy + BOX_H * 0.48;
            const dg = this.add.graphics().setDepth(6);
            dg.lineStyle(1, 0xa47834, 0.34);
            dg.lineBetween(boxX + 11, divY, boxX + w - 11, divY);
            dg.lineStyle(1, 0xffffff, 0.42);
            dg.lineBetween(boxX + 11, divY + 1, boxX + w - 11, divY + 1);
            this._effectObjs.push(dg);

            // Mô tả kỹ năng màu nâu sô-cô-la đậm sắc nét, dễ đọc trên nền rãnh lõm
            this._effectObjs.push(this.add.text(boxX + 12, descCY, data.effect, {
                fontFamily: "Signika", fontSize: "11.8px", color: "#432206", fontStyle: "bold",
                lineSpacing: 2, wordWrap: { width: w - 24 },
            }).setOrigin(0, 0.5).setDepth(6));

            yy += BOX_H + BOX_GAP;
        });
    },

    isCardAlreadySelected(key, excludeSlotIndex) {
        // Kiểm tra xem key đã tồn tại trong selectedSlots ở slot khác với excludeSlotIndex chưa
        for (let i = 0; i < this.selectedSlots.length; i++) {
            if (i !== excludeSlotIndex && this.selectedSlots[i] === key) {
                return true;
            }
        }
        return false;
    },

    _playEquipEffect(fromX, fromY, slot) {
        const toX = slot.cx;
        const toY = slot.cy;

        // Ngôi sao bay lướt nhẹ từ card đến slot
        const star = this.add.text(fromX, fromY, "✦", {
            fontSize: "18px", color: "#eeffff",
            stroke: "#88ccff", strokeThickness: 2,
        }).setOrigin(0.5).setDepth(50).setAlpha(0.9);

        this.tweens.add({
            targets: star,
            x: toX, y: toY,
            alpha: 0,
            scaleX: 0.4, scaleY: 0.4,
            duration: 320,
            ease: "Sine.easeIn",
            onComplete: () => star.destroy()
        });
    },

    showToast(msg, color = "#ff6644", duration = 1800) {
        const { width, height } = this.scale;
        const t = this.add.text(width / 2, height - 80, msg, {
            fontFamily: "Signika", fontSize: "15px",
            color: color, fontStyle: "bold",
            stroke: "#000000", strokeThickness: 3,
            backgroundColor: "#00000088",
            padding: { x: 14, y: 8 },
        }).setOrigin(0.5).setDepth(300).setAlpha(0);

        this.tweens.add({
            targets: t, alpha: 1, y: height - 100,
            duration: 200, ease: "Back.easeOut",
            onComplete: () => {
                this.time.delayedCall(duration, () => {
                    this.tweens.add({ targets: t, alpha: 0, duration: 300, onComplete: () => t.destroy() });
                });
            }
        });
    },

    createDashedPanel(x, y, w, h, radius) {
        this.createStyledPanel(x, y, w, h, radius);
    },

    async fetchTarots() {
    const res = await fetch(`${SERVER_URL}/tarots`);
    const json = await res.json();

    if (!json.success) {
        throw new Error(json.message || "Không lấy được danh sách tarot");
    }

    return json.data || [];
},

async fetchActiveTarots(userId) {
    const res = await fetch(`${SERVER_URL}/users/${userId}/tarots/active`);
    const json = await res.json();

    if (!json.success) return [];
    return json.active_tarot_ids || [];
},

async saveActiveTarots(userId, tarotIds) {
    const res = await fetch(`${SERVER_URL}/users/${userId}/tarots/active`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ tarotIds })
    });

    return await res.json();
},

getTarotColor(effectType) {
    const map = {
        skip_turn_enemy:           0xe84060,  // đỏ hồng — bỏ lượt địch
        extra_roll:                0xffcc00,  // vàng — thêm lượt tung
        steal_cash_percent:        0xff6600,  // cam — ăn cắp tiền
        move_forward_range:        0x44aaff,  // xanh dương — tiến nhanh
        tax_multiplier:            0xaa44ff,  // tím — thuế
        bonus_cash_percent:        0x44dd88,  // xanh lá — thưởng tiền
        recover_house_money:       0x88ccff,  // xanh nhạt — thu hồi nhà
        destroy_enemy_house:       0xff3366,  // đỏ — phá nhà
        swap_planet:               0x9966ff,  // tím xanh — hoán đổi
        bonus_starting_cash_percent: 0xf5a623, // vàng cam — Tài Phú
        protect_planet_turns:      0x4488ff,  // xanh dương — Bảo Vệ
        tarot_build_coupon: 0x49e6c7,
        tarot_safety_ward: 0x74d7ff,
        tarot_liquidation: 0xffaf61,
        tarot_balanced_dice: 0xcf9aff,
        tarot_scholarship: 0xf4e1a1,
        tarot_start_ticket: 0x98f88b,
    };

    return map[effectType] || 0xc08a40;
},

async loadTarotAssetsFromServer(visit) {
    let catalog;
    try {
        catalog = await this.fetchTarots();
    } catch (e) {
        console.warn("Failed to load tarots from server:", e);
        catalog = [];
    }
    if (this._tarotVisit !== visit) return;
    this.tarotList = catalog;
    this.cardData = {};

    if (!this.tarotList.length) return;

    // Xây cardData
    this.tarotList.forEach((tarot) => {
        const key = `tarot_${tarot.id}`;
        this.cardData[key] = {
            id: tarot.id,
            name: tarot.name,
            effect: tarot.description || "Chưa có mô tả",
            color: this.getTarotColor(tarot.effect_type),
            cooldown_seconds: tarot.cooldown_seconds || 0,
            effect_type: tarot.effect_type,
        };
    });

    // Cấp thẻ: lấy mới nhất từ server (mặc định Lv1 = Tarot_1)
    try {
        const uid = this.playerUserId;
        if (uid) {
            const r = await fetch(`${SERVER_URL}/users/${uid}/tarots/upgrades`).then(x => x.json());
            if (this._tarotVisit !== visit) return;
            if (r?.success) {
                saveTarotLevels(this, r.levels || {});
                // Thời gian hồi chiêu theo cấp: Lv1 lâu hơn Lv2
                this.tarotList.forEach(t => {
                    const lvl = Number(r.levels?.[t.id]) >= 2 ? 2 : 1;
                    const table = lvl >= 2 ? r.config?.lv2_cooldown : r.config?.lv1_cooldown;
                    const d = this.cardData[`tarot_${t.id}`];
                    if (d) {
                        d.level = lvl;
                        if (r.config?.lv1_cooldown?.[t.id] != null) d.lv1_cooldown = r.config.lv1_cooldown[t.id];
                        if (r.config?.lv2_cooldown?.[t.id] != null) d.lv2_cooldown = r.config.lv2_cooldown[t.id];
                        if (table?.[t.id] != null) d.cooldown_seconds = table[t.id];
                    }
                });
            }
        }
    } catch (e) { /* dùng cấp đã lưu cục bộ */ }
    if (this._tarotVisit !== visit) return;

    // Load ảnh theo cấp: Lv1 → Tarot_1, Lv2 → Tarot_2 (texture sai cấp sẽ bị thay)
    const toLoad = this.tarotList.filter(tarot =>
        prepareLevelTexture(this, `tarot_${tarot.id}`, getTarotLevel(this, tarot.id), tarot)
    );

    if (!toLoad.length) return;

    await new Promise((resolve) => {
        const pending = new Set(toLoad.map(tarot => `tarot_${tarot.id}`));
        const finish = () => {
            this.load.off("filecomplete", done);
            this.load.off("loaderror", failed);
            this.events.off("shutdown", finish);
            resolve();
        };
        const done = key => { if (pending.delete(key) && !pending.size) finish(); };
        const failed = file => {
            if (!pending.has(file.key)) return;
            console.warn("Tarot image load error:", file.key, file.src);
            done(file.key);
        };
        this.load.on("filecomplete", done);
        this.load.on("loaderror", failed);
        this.events.once("shutdown", finish);
        toLoad.forEach((tarot) => {
            const lv = getTarotLevel(this, tarot.id);
            this.load.image(`tarot_${tarot.id}`, tarotImagePath(tarot.id, lv, false, tarot));
        });
        this.load.start();
    });
    if (this._tarotVisit !== visit) return;
    this.tarotList.forEach(t => markLevelTexture(this, `tarot_${t.id}`, getTarotLevel(this, t.id), t));
}
};
