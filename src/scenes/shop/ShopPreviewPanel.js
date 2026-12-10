// =============================================================================
// src/scenes/shop/ShopPreviewPanel.js — Extracted ShopScene Module
// =============================================================================
import EcoinManager from "../../server/utils/ecoinManager.js";
import { getPlayerData, setPlayerData } from "../../server/utils/playerData.js";
import { SERVER_URL } from "../../config.js";
import { setupClickSound, playTabSound, playOutSound, playBuySound } from "../../utils/clickSound.js";
import { createLoadingOverlay } from "../../utils/loadingOverlay.js";
import { loadCharSkills, findCharSkill, renderCharSkillBox, measureCharSkillBox, drawRecessedInfoTray } from "../../utils/charSkillCard.js";
import { openPayosTopUpFlow } from "../../utils/payosModal.js";
import { getItemRarityTier, ensureRarityCardTexture, preloadRarityBadges, createRarityBadgeImage } from "../../utils/rarityCard.js";
import { fetchMyVipStatus } from "../../utils/vipBadge.js";
import { applyShopVipDiscount } from "../../shared/vipTiers.js";
import { avatarImagePath, AVATAR_TOTAL } from "../../utils/avatarBadge.js";
import { createCandyPillButton } from "../../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../../utils/creamPanel.js";
import { createCardSelectionGlow, createOrbitingBorderGlow } from "../../utils/selectionGlow.js";
import { createGlassCornerRibbon } from "../../utils/glassRibbon.js";
import { getCharacterDisplayName, getCharacterSkinName } from "../../shared/characterCatalog.js";

// src/scenes/ShopScene.js

export const ShopPreviewPanelMethods = {
    buildLeftPanel() {
        const { leftCX, panelY, LEFT_W, PANEL_H, PANEL_Y } = this._layout;
        this._previewObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
        this._previewObjs = [];
        const push = o => { this._previewObjs.push(o); return o; };

        const top = PANEL_Y || (panelY - PANEL_H / 2);
        const PAD = 16;

        // ── Khung preview — căn thẳng hàng tuyệt đối với khay thông tin & viền sọc trắng-xanh 3D ──
        const PREVIEW_W = LEFT_W - PAD * 2;
        const PREVIEW_H = Math.round(PANEL_H * 0.52);
        const PREVIEW_X = Math.round(leftCX - PREVIEW_W / 2);
        const PREVIEW_Y = Math.round(top + PAD);
        const r = 16;
        const bw = 5.2;
        const innerPad = Math.floor(bw - 0.5);
        const innerR = Math.max(7, Math.round(r - bw * 0.72));

        // Nền mặc định từ ảnh
        if (this.textures.exists("default_bg")) {
            const defBg = push(this.add.image(leftCX, PREVIEW_Y + PREVIEW_H / 2, "default_bg").setDepth(4));
            const wRatio = (PREVIEW_W - innerPad * 2) / defBg.width;
            const hRatio = (PREVIEW_H - innerPad * 2) / defBg.height;
            defBg.setScale(Math.max(wRatio, hRatio));
            const maskDef = push(this.make.graphics());
            maskDef.fillRoundedRect(PREVIEW_X + innerPad, PREVIEW_Y + innerPad, PREVIEW_W - innerPad * 2, PREVIEW_H - innerPad * 2, innerR);
            defBg.setMask(maskDef.createGeometryMask());
        } else {
            const prevG = push(this.add.graphics().setDepth(4));
            prevG.fillGradientStyle(0x1a9fd4, 0x1a9fd4, 0x0a5e96, 0x0a5e96, 1);
            prevG.fillRoundedRect(PREVIEW_X + innerPad, PREVIEW_Y + innerPad, PREVIEW_W - innerPad * 2, PREVIEW_H - innerPad * 2, innerR);
        }

        // Khung viền sọc chéo trắng–xanh 3D dạng ống bóng (đồng bộ Túi Đồ)
        drawCandyStripedFrame(this, {
            left: PREVIEW_X,
            top: PREVIEW_Y,
            width: PREVIEW_W,
            height: PREVIEW_H,
            radius: r,
            borderWidth: bw,
            depth: 9,
            push,
        });

        const item = this.selectedItem;

        // helper: vẽ ngôi sao lấp lánh quanh nhân vật
        const _addStarEffect = (charCY, charScale, src) => {
            const STAR_COUNT = 12;
            const spreadX = (src.width  * charScale) * 0.85;
            const spreadY = (src.height * charScale) * 0.75;
            const starPalette = [0xffffff, 0xddbbff, 0xffddff, 0xaaddff, 0xffeeaa];

            for (let i = 0; i < STAR_COUNT; i++) {
                const sg = push(this.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setDepth(8));
                const col = starPalette[i % starPalette.length];
                const sz  = Phaser.Math.Between(2, 5);
                const angle = Math.random() * Math.PI * 2;
                const dist  = 0.5 + Math.random() * 0.5;
                const baseX = leftCX + Math.cos(angle) * spreadX * dist;
                const baseY = charCY  + Math.sin(angle) * spreadY * dist;
                sg.x = baseX; sg.y = baseY;

                const drawStar = (size, alpha) => {
                    sg.clear();
                    sg.fillStyle(col, alpha);
                    sg.fillCircle(0, 0, size * 0.55);
                    sg.fillTriangle(0, -size * 1.7, -size * 0.3, 0,  size * 0.3, 0);
                    sg.fillTriangle(0,  size * 1.7, -size * 0.3, 0,  size * 0.3, 0);
                    sg.fillTriangle(-size * 1.7, 0, 0, -size * 0.3, 0, size * 0.3);
                    sg.fillTriangle( size * 1.7, 0, 0, -size * 0.3, 0, size * 0.3);
                };
                drawStar(sz, 0.05);

                const twinkleDur   = Phaser.Math.Between(600, 1800);
                const twinkleDelay = Phaser.Math.Between(0, 2000);
                const peakAlpha    = 0.5 + Math.random() * 0.5;
                const alphaState   = { v: 0.05 };
                this.tweens.add({ targets: alphaState, v: peakAlpha, duration: twinkleDur, delay: twinkleDelay, yoyo: true, repeat: -1, ease: "Sine.easeInOut", onUpdate: () => drawStar(sz, alphaState.v) });
                this.tweens.add({ targets: sg, x: baseX + Phaser.Math.Between(-8, 8), y: baseY + Phaser.Math.Between(-10, 10), duration: Phaser.Math.Between(1200, 2400), delay: twinkleDelay, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
                this.tweens.add({ targets: sg, scaleX: { from: 0.8, to: 1.4 }, scaleY: { from: 0.8, to: 1.4 }, duration: twinkleDur * 1.1, delay: twinkleDelay, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
            }
        };

        if (item) {
            if (item.type === "avatar") {
                const avKey = `avatar_96_${item.id}`;
                const avCY = PREVIEW_Y + PREVIEW_H / 2 - 2;
                const avSize = 122;
                const framePad = 8;
                const frameW = avSize + framePad * 2;
                const frameH = avSize + framePad * 2;
                const frameR = 18;
                const frameG = push(this.add.graphics().setDepth(6));
                frameG.fillStyle(0x0b1a33, 0.78);
                frameG.fillRoundedRect(leftCX - frameW / 2, avCY - frameH / 2, frameW, frameH, frameR);

                // Viền ngoài Avatar dùng Mẫu 2 (Vệt sáng chạy viền) đổi màu theo hạng avatar (S+ cam, S tím, A xanh dương, B xanh lá)
                const avTier = getItemRarityTier(item);
                createOrbitingBorderGlow(this, {
                    cx: leftCX,
                    cy: avCY,
                    w: frameW,
                    h: frameH,
                    r: frameR,
                    tier: avTier,
                    depth: 8,
                    push,
                });

                if (this.textures.exists(avKey)) {
                    const avImg = push(this.add.image(leftCX, avCY, avKey).setDisplaySize(avSize, avSize).setDepth(7));
                    const maskShape = push(this.make.graphics({ add: false }));
                    maskShape.fillStyle(0xffffff);
                    maskShape.fillRoundedRect(leftCX - avSize / 2, avCY - avSize / 2, avSize, avSize, 13);
                    avImg.setMask(maskShape.createGeometryMask());
                }
            } else if (item.type === "background") {
                const bgKey = `bg_${item.id}`;
                if (this.textures.exists(bgKey)) {
                    const bgSprite = push(this.add.sprite(leftCX, PREVIEW_Y + PREVIEW_H / 2, bgKey));
                    const wRatio = (PREVIEW_W - innerPad * 2) / bgSprite.width;
                    const hRatio = (PREVIEW_H - innerPad * 2) / bgSprite.height;
                    bgSprite.setScale(Math.max(wRatio, hRatio)).setDepth(5);
                    const maskShape = push(this.make.graphics());
                    maskShape.fillRoundedRect(PREVIEW_X + innerPad, PREVIEW_Y + innerPad, PREVIEW_W - innerPad * 2, PREVIEW_H - innerPad * 2, innerR);
                    bgSprite.setMask(maskShape.createGeometryMask());
                }
                // Nhân vật active đè lên nền
                const activeCharId = Number(this.playerData?.user?.active_character_id);
                const activeChar = (this.ownedCharacters || []).find(c => Number(c.character_id) === activeCharId) || (this.ownedCharacters || [])[0];
                if (activeChar) {
                    const charName = activeChar.name;
                    const skinNum  = activeChar.active_skin_number || 1;
                    const animKey  = `shop_${charName}_${skinNum}_idle`;
                    const frame0   = `shop_${charName}_${skinNum}_idle_000`;
                    if (this.textures.exists(frame0)) {
                        const src = this.textures.get(frame0).getSourceImage();
                        const charScale = Math.min((PREVIEW_W - 20) / src.width, (PREVIEW_H - 20) / src.height) * 0.92;
                        const charCY = PREVIEW_Y + PREVIEW_H / 2 + 1;
                        _addStarEffect(charCY, charScale, src);
                        const charSprite = push(this.add.sprite(leftCX, charCY, frame0));
                        charSprite.setScale(charScale).setDepth(7);
                        if (this.anims.exists(animKey)) charSprite.play(animKey);
                    }
                }
            } else {
                const charName = item.charName || item.name || "";
                const skinNum  = item.skinNum || 1;
                const animKey  = `shop_${charName}_${skinNum}_idle`;
                const frame0   = `shop_${charName}_${skinNum}_idle_000`;
                if (charName && this.textures.exists(frame0)) {
                    const src = this.textures.get(frame0).getSourceImage();
                    const charScale = Math.min((PREVIEW_W - 20) / src.width, (PREVIEW_H - 20) / src.height) * 0.92;
                    const charCY = PREVIEW_Y + PREVIEW_H / 2 + 1;
                    _addStarEffect(charCY, charScale, src);
                    const charSprite = push(this.add.sprite(leftCX, charCY, frame0));
                    charSprite.setScale(charScale).setDepth(7);
                    if (this.anims.exists(animKey)) charSprite.play(animKey);
                }
            }
        }

        // ── Nội dung bên dưới preview ──
        const infoY   = PREVIEW_Y + PREVIEW_H + 10;
        const infoBot = top + PANEL_H - 18;
        const trayH   = Math.max(80, infoBot - infoY);
        const trayW   = LEFT_W - 32;
        const padX    = 10;
        const padY    = 12;
        const innerW  = trayW - padX * 2;
        const infoCY  = infoY + trayH / 2;

        // Mẫu 4 tối giản: đặt nội dung thẳng lên nền giấy kem (không lồng khay lõm)

        if (!item) {
            push(this.add.text(leftCX, infoCY, "Chọn một vật phẩm\ntừ bên phải", {
                fontFamily: "Signika", fontSize: "16px", color: "#5a3708", align: "center",
            }).setOrigin(0.5).setDepth(5));
            return;
        }

        const displayName = item.label || this._getDisplayName(item.charName || item.name || "");
        const isOwned  = this._isItemOwned(item);
        const isActive = this._isItemActive(item);
        const price    = item.price || 0;
        const skill    = (this.activeTab === "character" || this.activeTab === "skin")
            ? findCharSkill(this._charSkills, item.charId || item.id, item.charName || item.name)
            : null;

        // 1) Tên vật phẩm/nhân vật đặt gọn ở đỉnh khung preview (sắc nét, không shadow)
        push(this.add.text(leftCX, PREVIEW_Y + 23, displayName, {
            fontFamily: "Signika",
            fontSize: "18.5px",
            color: "#fff8dc",
            fontStyle: "bold",
            stroke: "#3d1e04",
            strokeThickness: 3,
            resolution: 2,
        }).setOrigin(0.5, 0.5).setDepth(10));

        // 2) Thẻ giá tiền / trạng thái đặt cân đối ở đáy khung preview (gradient đồng bộ ruy-băng khi Đang sử dụng / Đã sở hữu)
        const pillH  = 28;
        const pillR  = 8;
        const pillCY = PREVIEW_Y + PREVIEW_H - 30;
        const drawStagePill = (pw, variant = "price") => {
            const rw = Math.round(pw);
            const rh = pillH;
            if (variant === "used" || variant === "owned") {
                const pKey = `shop_stage_pill_v1_${variant}_${rw}x${rh}`;
                if (!this.textures.exists(pKey)) {
                    const dpr = 2;
                    const cvs = document.createElement("canvas");
                    cvs.width = rw * dpr;
                    cvs.height = rh * dpr;
                    const ctx = cvs.getContext("2d");
                    ctx.scale(dpr, dpr);
                    const trace = (x, y, w, h, r) => {
                        const k = Math.min(r, w / 2, h / 2);
                        ctx.beginPath();
                        ctx.moveTo(x + k, y);
                        ctx.lineTo(x + w - k, y);
                        ctx.arcTo(x + w, y, x + w, y + k, k);
                        ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
                        ctx.lineTo(x + k, y + h);
                        ctx.arcTo(x, y + h, x, y + h - k, k);
                        ctx.arcTo(x, y, x + k, y, k);
                        ctx.closePath();
                    };
                    trace(0.75, 0.75, rw - 1.5, rh - 1.5, pillR);
                    const g = ctx.createLinearGradient(0, rh, rw, 0);
                    if (variant === "used") {
                        g.addColorStop(0, "rgba(56, 189, 248, 0.88)");
                        g.addColorStop(0.5, "rgba(2, 132, 199, 0.84)");
                        g.addColorStop(1, "rgba(29, 78, 216, 0.88)");
                    } else {
                        g.addColorStop(0, "rgba(74, 222, 128, 0.88)");
                        g.addColorStop(0.5, "rgba(22, 163, 74, 0.84)");
                        g.addColorStop(1, "rgba(15, 118, 110, 0.88)");
                    }
                    ctx.fillStyle = g;
                    ctx.fill();

                    // Ánh phản chiếu nửa trên đồng bộ ruy-băng kính mờ
                    ctx.save();
                    trace(1.5, 1.5, rw - 3, rh - 3, pillR - 1);
                    ctx.clip();
                    ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
                    ctx.fillRect(0, 0, rw, rh * 0.46);
                    ctx.restore();

                    trace(0.75, 0.75, rw - 1.5, rh - 1.5, pillR);
                    ctx.lineWidth = 1.4;
                    ctx.strokeStyle = variant === "used" ? "rgba(224, 242, 254, 0.92)" : "rgba(220, 252, 231, 0.92)";
                    ctx.stroke();
                    this.textures.addCanvas(pKey, cvs);
                }
                push(this.add.image(Math.round(leftCX), Math.round(pillCY), pKey)
                    .setDisplaySize(rw, rh).setDepth(10));
                return;
            }
            const px = Math.round(leftCX - rw / 2);
            const py = Math.round(pillCY - rh / 2);
            const pg = push(this.add.graphics().setDepth(10));
            pg.fillStyle(0x0e2648, 0.62);
            pg.fillRoundedRect(px, py, rw, rh, pillR);
            pg.lineStyle(1, 0xffffff, 0.26);
            pg.lineBetween(px + pillR, py + 1.5, px + rw - pillR, py + 1.5);
            pg.lineStyle(1.5, 0xbee8ff, 0.65);
            pg.strokeRoundedRect(px, py, rw, rh, pillR);
        };

        const vipDisc = applyShopVipDiscount(price, this.myVipTier);
        const effectivePrice = vipDisc.final_price;

        if (!isOwned && price > 0) {
            const iconSize = 23;
            if (vipDisc.discount_pct > 0) {
                const origTxt = push(this.add.text(0, pillCY, this._formatMoney(price), {
                    fontFamily: "Signika", fontSize: "11.5px", color: "#cbd5e1", fontStyle: "bold", resolution: 2,
                }).setOrigin(0, 0.5).setDepth(11));
                const discTxt = push(this.add.text(0, pillCY, `${this._formatMoney(effectivePrice)} (-${vipDisc.discount_pct}%)`, {
                    fontFamily: "Signika", fontSize: "13.5px", color: "#86efac", fontStyle: "bold",
                    stroke: "#092b16", strokeThickness: 2.8, resolution: 2,
                }).setOrigin(0, 0.5).setDepth(11));
                const innerContentW = iconSize + 6 + origTxt.width + 6 + discTxt.width;
                const pillW = Math.min(PREVIEW_W - 18, Math.max(150, innerContentW + 24));
                drawStagePill(pillW);
                const startX = leftCX - innerContentW / 2;
                push(this.add.image(startX + iconSize / 2, pillCY, "coin")
                    .setDisplaySize(iconSize, iconSize).setDepth(11));
                const origX = startX + iconSize + 6;
                origTxt.setX(origX);
                const strikeG = push(this.add.graphics().setDepth(12));
                strikeG.lineStyle(1.4, 0xf87171, 0.95);
                strikeG.lineBetween(origX - 1, pillCY, origX + origTxt.width + 1, pillCY);
                discTxt.setX(origX + origTxt.width + 6);
            } else {
                const priceStr = this._formatMoney(price);
                const priceTxt = push(this.add.text(0, pillCY, priceStr, {
                    fontFamily: "Signika", fontSize: "15px", color: "#fff3b0", fontStyle: "bold",
                    stroke: "#2b1600", strokeThickness: 3, resolution: 2,
                }).setOrigin(0, 0.5).setDepth(11));
                const innerContentW = iconSize + 7 + priceTxt.width;
                const pillW = Math.min(PREVIEW_W - 36, Math.max(122, innerContentW + 28));
                drawStagePill(pillW);
                const startX = leftCX - innerContentW / 2;
                push(this.add.image(startX + iconSize / 2, pillCY, "coin")
                    .setDisplaySize(iconSize, iconSize).setDepth(11));
                priceTxt.setX(startX + iconSize + 7);
            }
        } else if (!isOwned && price === 0) {
            const freeTxt = push(this.add.text(leftCX, pillCY, "Miễn phí", {
                fontFamily: "Signika", fontSize: "13.5px", color: "#ffffff", fontStyle: "bold",
                stroke: "#052e16", strokeThickness: 2.2, resolution: 2,
            }).setOrigin(0.5).setDepth(11));
            drawStagePill(Math.min(PREVIEW_W - 36, Math.max(106, freeTxt.width + 28)), "owned");
        } else {
            const stTxt = push(this.add.text(leftCX, pillCY,
                isActive ? "Đang sử dụng" : "Đã sở hữu", {
                fontFamily: "Signika", fontSize: "13px", fontStyle: "bold",
                color: "#ffffff",
                stroke: isActive ? "#071d49" : "#052e16", strokeThickness: 2.2, resolution: 2,
            }).setOrigin(0.5).setDepth(11));
            drawStagePill(Math.min(PREVIEW_W - 36, Math.max(122, stTxt.width + 28)), isActive ? "used" : "owned");
        }

        // 3) Khung kỹ năng / mô tả phẳng Mẫu 4 + Nút Candy Pill — không shadow, sạch sắc nét
        const skillOpts = { flat: true, fontSize: 12, padX: 4, lineSpacing: 2.2 };
        const skillH = skill ? measureCharSkillBox(this, innerW, skill, skillOpts) : 0;
        const descH  = skill ? 0 : 38;
        const btnW   = 198;
        const btnH   = 38;
        const gap    = 14;
        const totalBlockH = (skill ? skillH : descH) + gap + btnH;

        let cy = Math.max(infoY + padY, Math.round(infoY + (trayH - totalBlockH) / 2));

        if (skill) {
            const boxH = renderCharSkillBox(this, push, leftCX, cy, innerW, skill, skillOpts);
            cy += boxH + gap;
        } else {
            const descLabel = item.type === "avatar"
                ? "Ảnh đại diện hiển thị trên hồ sơ & bảng xếp hạng."
                : "Phông nền sân khấu nhân vật trong phòng chờ & tủ đồ.";
            push(this.add.text(leftCX, cy + 4, descLabel, {
                fontFamily: "Signika", fontSize: "13px", color: "#5a3708", fontStyle: "bold",
                align: "center", lineSpacing: 3, wordWrap: { width: innerW - 12 }, resolution: 2,
            }).setOrigin(0.5, 0).setDepth(5));
            cy += descH + gap;
        }

        // 4) Nút Candy Pill căn đều dưới khung kỹ năng
        const btnBY = Math.min(infoBot - padY - btnH / 2, Math.round(cy + btnH / 2));
        this._buildShopPillBtn(push, leftCX, btnBY, btnW, btnH, item, isOwned, isActive, effectivePrice);
    },

    _buildShopPillBtn(push, bx, by, bw, bh, item, isOwned, isActive, price) {
        let variant, label, cb, disabled = false;

        if (isActive) {
            variant = "gray";
            label = "Đang Sử Dụng"; disabled = true; cb = null;
        } else if (isOwned) {
            variant = "blue";
            label = "Sử Dụng";
            cb = async () => { await this._equipItem(item); };
        } else {
            const canAfford = this.playerEcoin >= price;
            variant = canAfford ? "orange" : "gray";
            label = price === 0 ? "Nhận Miễn Phí" : "Mua Ngay";
            cb = async () => {
                if (!canAfford && price > 0) { this.showToast("Không đủ Ecoin!"); return; }
                await this._buyItem(item);
            };
        }

        const btn = createCandyPillButton(this, {
            x: bx, y: by, w: bw, h: bh,
            label,
            variant,
            depth: 6,
            zoneDepth: 50,
            disabled,
            onClick: cb,
        });
        push(btn.img);
        push(btn.zone);
    },

    buildTabs() {
        this._tabBtnObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
        this._tabBtnObjs = [];
        const push = o => { this._tabBtnObjs.push(o); return o; };

        const { rightCX, RIGHT_W, PANEL_Y } = this._layout;

        const tabs = ["NHÂN VẬT", "TRANG PHỤC", "PHÔNG NỀN", "AVATAR"];
        const ids  = ["character", "skin", "background", "avatar"];
        const gap  = 6;
        const tabW = 148;
        const tabH = 48;
        const totalW = tabs.length * tabW + (tabs.length - 1) * gap;
        const startX = rightCX - totalW / 2;
        const tabY   = PANEL_Y - tabH;

        this._tabGraphics = this._tabGraphics || [];
        this._tabTexts    = this._tabTexts    || [];
        this._tabGraphics.forEach(g => { try { g?.destroy(); } catch(e){} });
        this._tabTexts.forEach(t => { try { t?.destroy(); } catch(e){} });
        this._tabGraphics = [];
        this._tabTexts    = [];

        tabs.forEach((label, i) => {
            const tx  = startX + i * (tabW + gap);
            const img = push(this.add.image(tx + tabW / 2, tabY, "__DEFAULT").setOrigin(0.5, 0));
            this._tabGraphics.push(img);

            const txt = push(this.add.text(tx + tabW / 2, tabY + tabH / 2, label, {
                fontFamily: "Signika", fontSize: "17.5px", color: "#5a3308",
                fontStyle: "bold",
            }).setOrigin(0.5).setPadding(6, 4, 6, 4));
            this._tabTexts.push(txt);

            push(this.add.zone(tx + tabW / 2, tabY + tabH / 2, tabW, tabH)
                .setInteractive({ cursor: "pointer" }).setDepth(17))
                .on("pointerdown", () => {
                    if (this.activeTab === ids[i]) return;
                    playTabSound(this);
                    this.activeTab = ids[i];
                    this._autoSelectFirstForTab();
                    this._drawAllTabs(startX, PANEL_Y, tabW, tabH, gap);
                    this.buildLeftPanel();
                    this.renderRightPanel();
                });
        });

        this._drawAllTabs(startX, PANEL_Y, tabW, tabH, gap);
        this._tabMeta = { startX, tabY: PANEL_Y, tabW, tabH, gap };
    },

    _drawAllTabs(startX, panelTopY, tabW, tabH, gap) {
        const ids = ["character", "skin", "background", "avatar"];
        this._tabGraphics.forEach((img, i) => {
            const tx     = startX + i * (tabW + gap);
            const active = this.activeTab === ids[i];
            applyFolderTabStyle(this, img, this._tabTexts[i], {
                x: tx,
                panelTopY,
                w: tabW,
                h: tabH,
                active,
                panelDepth: 2,
            });
        });
    },

    _autoSelectFirstForTab() {
        if (this.activeTab === "character" && this.allCharacters.length > 0) {
            const c = this.allCharacters[0];
            this.selectedItem = {
                id: c.id, type: "character", name: c.name, description: c.description,
                price: c.price, skinNum: c.skin_number || 1, charName: c.name
            };
        } else if (this.activeTab === "skin") {
            // Skins for all characters
            const items = this._buildSkinItems();
            if (items.length > 0) {
                this.selectedItem = items[0];
            } else {
                this.selectedItem = null;
            }
        } else if (this.activeTab === "background" && this.allBackgrounds.length > 0) {
            const b = this.allBackgrounds[0];
            this.selectedItem = {
                id: b.id, type: "background", name: b.name || `Phông nền ${b.id}`, description: "Một phông nền tuyệt đẹp cho phòng chơi.",
                price: Number(b.price_ecoin) || 0, imgKey: `bg_${b.id}`
            };
        } else if (this.activeTab === "avatar" && this.allAvatars.length > 0) {
            const a = this.allAvatars[0];
            this.selectedItem = {
                id: a.id, type: "avatar", name: a.name, label: a.name,
                description: `Hạng ${a.tier}`,
                price: Number(a.price_ecoin) || 0, imgKey: `avatar_96_${a.id}`,
            };
        } else {
            this.selectedItem = null;
        }
    }
};
