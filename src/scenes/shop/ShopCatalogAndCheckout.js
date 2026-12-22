// =============================================================================
// src/scenes/shop/ShopCatalogAndCheckout.js — Extracted ShopScene Module
// =============================================================================
import EcoinManager from "../../server/utils/ecoinManager.js";
import { getPlayerData, setPlayerData } from "../../server/utils/playerData.js";
import { SERVER_URL } from "../../config.js";
import { playBuySound } from "../../utils/clickSound.js";
import { createLoadingOverlay } from "../../utils/loadingOverlay.js";
import { loadCharSkills, findCharSkill, renderCharSkillBox, measureCharSkillBox, drawRecessedInfoTray } from "../../utils/charSkillCard.js";
import { openPayosTopUpFlow } from "../../utils/payosModal.js";
import { getItemRarityTier, ensureRarityCardTexture, preloadRarityBadges, createRarityBadgeImage } from "../../utils/rarityCard.js";
import { fetchMyVipStatus } from "../../utils/vipBadge.js";
import { applyShopVipDiscount } from "../../shared/vipTiers.js";
import { avatarImagePath, AVATAR_TOTAL } from "../../utils/avatarBadge.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../../utils/creamPanel.js";
import { createCardSelectionGlow, createOrbitingBorderGlow } from "../../utils/selectionGlow.js";
import { createGlassCornerRibbon } from "../../utils/glassRibbon.js";
import { getCharacterDisplayName, getCharacterSkinName } from "../../shared/characterCatalog.js";
import { WING_TEXTURE, wingCardFrame } from "../../utils/wingAnimation.js";
import { equipPlayerWing } from "../../utils/playerWings.js";

// src/scenes/ShopScene.js

export const ShopCatalogAndCheckoutMethods = {
    renderRightPanel() {
        const oldGridX = this._catalogGridTab === this.activeTab ? this._gridContainer?.x : undefined;
        this._gridContainer?.destroy();
        this._gridContainer = null;
        this._catalogViewport = null;
        this._isDragging = false;

        this._rightObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
        this._rightObjs = [];

        const { rightCX, panelY, RIGHT_W, PANEL_H, PANEL_Y } = this._layout;
        const top    = (PANEL_Y || panelY - PANEL_H / 2) + 14;
        const GRID_H = PANEL_H - 28;
        const push   = o => { this._rightObjs.push(o); return o; };

        let items = [];

        if (this.activeTab === "character") {
            items = this.allCharacters.map(c => ({
                id: c.id, type: "character", charName: c.name, name: c.name,
                description: c.description, price: c.price,
                skinNum: c.skin_number || 1,
                imgKey: `shop_${c.name}_${c.skin_number || 1}_idle_000`,
                isOwned: this._isCharOwned(c.id),
                isActive: this._isCharActive(c.id),
            }));
        } else if (this.activeTab === "skin") {
            items = this._buildSkinItems();
        } else if (this.activeTab === "background") {
            items = this.allBackgrounds.map(b => ({
                id: b.id, type: "background", name: b.name || `Phông nền ${b.id}`,
                label: b.name || `Phông nền ${b.id}`, description: "Một phông nền tuyệt đẹp cho phòng chơi.",
                price: Number(b.price_ecoin) || 0,
                imgKey: `bg_${b.id}`,
                isOwned: this._isBgOwned(b.id),
                isActive: this._isBgActive(b.id),
            }));
        } else if (this.activeTab === "avatar") {
            items = this.allAvatars.map(a => ({
                id: a.id, type: "avatar", name: a.name, label: a.name,
                description: `Hạng ${a.tier}`,
                price: Number(a.price_ecoin) || 0,
                imgKey: `avatar_96_${a.id}`,
                isOwned: this._isAvatarOwned(a.id),
                isActive: this._isAvatarActive(a.id),
            }));
        } else if (this.activeTab === "wing") {
            items = (this.allWings || []).map(wing => ({
                id: wing.id, type: "wing", name: wing.name, label: wing.name,
                tier: wing.tier,
                price: Number(wing.price_ecoin) || 0,
                imgKey: WING_TEXTURE,
                frame: wingCardFrame(wing.id),
                isOwned: this._isWingOwned(wing.id),
                isActive: this._isWingActive(wing.id),
            }));
        }

        if (items.length === 0) {
            push(this.add.text(rightCX, panelY, "Sắp ra mắt...", {
                fontFamily: "Signika", fontSize: "16px",
                color: "#9b7040", align: "center"
            }).setOrigin(0.5).setDepth(10));
            return;
        }

        const ROWS   = 2;
        const COLS   = Math.ceil(items.length / ROWS);
        const PAD_X  = 24;
        const PAD_Y  = 14;
        const GAP_X  = 10;
        const GAP_Y  = 10;

        const VISIBLE_COLS = 3;
        const CARD_W = Math.floor((RIGHT_W - PAD_X * 2 - GAP_X * (VISIBLE_COLS - 1)) / VISIBLE_COLS * 0.82);
        const CARD_H = Math.floor((GRID_H - PAD_Y * 2 - GAP_Y) / 2);

        const totalW     = COLS * CARD_W + (COLS - 1) * GAP_X;
        const gridStartX = rightCX - RIGHT_W / 2 + PAD_X;
        const gridStartY = top + PAD_Y;

        this._gridContainer = this.add.container(gridStartX, gridStartY).setDepth(12);
        this._catalogGridTab = this.activeTab;

        items.forEach((item, idx) => {
            const col = Math.floor(idx / ROWS);
            const row = idx % ROWS;
            const cx  = col * (CARD_W + GAP_X);
            const cy  = row * (CARD_H + GAP_Y);
            const card = this._buildItemCard(cx, cy, CARD_W, CARD_H, item);
            this._gridContainer.add(card);
        });

        this._minX  = gridStartX;
        this._maxX  = Math.min(gridStartX, gridStartX - (totalW - (RIGHT_W - PAD_X * 2)));
        this._velocityX = 0;

        this._gridContainer.x = Phaser.Math.Clamp(oldGridX ?? gridStartX, this._maxX, this._minX);
        const viewport = new Phaser.Geom.Rectangle(rightCX - RIGHT_W / 2 + 20, top + 6, RIGHT_W - 36, GRID_H - 6);
        this._catalogViewport = viewport;
        const maskShape = push(this.make.graphics());
        maskShape.fillRoundedRect(viewport.x, viewport.y, viewport.width, viewport.height, 12);
        this._gridContainer.setMask(push(maskShape.createGeometryMask()));
        this._setupDrag();
    },

    _buildSkinItems() {
        const items = [];

        for (const skin of this.allShopSkins) {
            // Bỏ qua skin mặc định (is_default = 1) — đó là skin gốc của nhân vật
            if (skin.is_default) continue;
            const charName = skin.character_name;
            const skinNum = skin.skin_number;
            const skinName = getCharacterSkinName(charName, skinNum);
            const frameKey = `shop_${charName}_${skinNum}_idle_000`;
            const isOwnedChar = this._isCharOwned(skin.character_id);
            // Skin mặc định sở hữu nếu đã có nhân vật
            const isOwnedSkin = skin.is_default
                ? isOwnedChar
                : this.ownedSkins.some(s => Number(s.skin_id) === Number(skin.skin_id));

            const ownedCharObj = (this.ownedCharacters || []).find(c => Number(c.character_id || c.id) === Number(skin.character_id));
            const isActiveSkin = Boolean(
                ownedCharObj &&
                Number(ownedCharObj.active_skin_number || 1) === Number(skinNum)
            );

            items.push({
                id: skin.skin_id,
                type: "skin",
                charName,
                name: charName,
                skinNum,
                description: `${skinName} — ${getCharacterDisplayName(charName)}`,
                price: skin.price || 0,
                imgKey: frameKey,
                isOwned: isOwnedSkin,
                isActive: isActiveSkin,
                charId: skin.character_id,
                skinId: skin.skin_id,
                label: skinName
            });
        }
        return items;
    },

    _buildItemCard(x, y, w, h, item) {
        const container = this.add.container(x, y);
        const r = 18;
        const isSelected = this.selectedItem &&
            this.selectedItem.id === item.id &&
            this.selectedItem.type === item.type;

        const HDR_H = Math.round(h * 0.26);

        // ── Nền card gradient + ánh sáng theo cấp độ giá (S+ Vàng, S Tím, A Xanh dương, B Xanh lá) ──
        const rarityTier = getItemRarityTier(item);
        const cardTexKey = ensureRarityCardTexture(this, rarityTier, w, h, { drawBadge: false });
        const cardBg = this.add.image(w / 2, h / 2, cardTexKey).setDisplaySize(w, h);
        const rarityBadgeObj = createRarityBadgeImage(this, rarityTier, w, h);

        // ── Tên trên header ───────────────────────────────────────
        const rawLabel = (item.label || this._getDisplayName(item.name || "")).replace(/_/g, " ");
        const maxChars = item.type === "wing" ? 24 : 12;
        const displayLabel = rawLabel.length > maxChars ? rawLabel.substring(0, maxChars) + "..." : rawLabel;
        const fontSize = Math.max(12.5, Math.min(16.5, Math.round(w * 0.13)));
        const nameTxt = this.add.text(w / 2, HDR_H / 2, displayLabel, {
            fontFamily: "Signika", fontSize: fontSize + "px",
            color: "#ffffff", fontStyle: "bold",
            stroke: "#0b0a2bff", strokeThickness: 3,
            align: "center",
        }).setOrigin(0.5);
        if (item.type === "wing" && nameTxt.width > w - 16) nameTxt.setScale((w - 16) / nameTxt.width);

        // ── Badge ribbon kính mờ "Đã dùng" / "Sở hữu" vẽ bằng Canvas 2D ──
        let badgeObj = null;
        if (item.isActive || item.isOwned) {
            const size = Math.round(w * 0.56);
            const ribbon = createGlassCornerRibbon(this, {
                variant: item.isActive ? "used" : "owned",
                size,
                cornerRadius: 11,
                x: 0,
                y: 0,
            });
            badgeObj = this.add.container(0, 0, [ribbon]);
        }

        // ── Ảnh item ──────────────────────────────────────────────
        const imgAreaY   = HDR_H + 4;
        const imgAreaH   = h - HDR_H - 8;
        const imgCenterY = imgAreaY + imgAreaH / 2 - 14;

        let imgObj = null;
        if (item.imgKey && this.textures.exists(item.imgKey)) {
            imgObj = this.add.image(w / 2, imgCenterY, item.imgKey, item.frame).setOrigin(0.5);
            if (item.type === "wing") {
                const bottom = h - (item.isOwned ? 10 : 39);
                const top = HDR_H + 10;
                imgObj.setY((top + bottom) / 2);
                imgObj.setScale(Math.min((w - 24) / imgObj.width, (bottom - top) / imgObj.height));
            } else if (item.type === "background") {
                imgObj.setScale(Math.min((w - 10) / imgObj.width, (imgAreaH - 8) / imgObj.height));
            } else if (item.type === "avatar") {
                const sz = Math.min(w - 28, imgAreaH - 22, 92);
                imgObj.setDisplaySize(sz, sz);
            } else {
                imgObj.setScale(Math.min((w - 28) / imgObj.width, (imgAreaH - 20) / imgObj.height) * 1.3);
            }
        } else {
            imgObj = this.add.text(w / 2, imgCenterY,
                item.type === "background" ? "🖼" : item.type === "wing" ? "🪽" : "🎭",
                { fontSize: Math.round(h * 0.35) + "px" }
            ).setOrigin(0.5);
        }

        // ── Giá (chỉ khi chưa sở hữu — dải đáy Canvas2D 2x mượt khối 3D giống mẫu) ──
        let priceObj = null;
        const price = item.price || 0;
        if (!item.isOwned) {
            const barH = 35;
            const barX = 1.5;
            const barW = Math.round(w - 3);
            const barY = h - barH - 1.5;
            const botR = Math.max(6, r - 1.5);
            const isFree = price === 0;
            const priceStr = isFree ? "MIỄN PHÍ" : this._formatCompactMoney(price);
            const iconSz = 42;
            const coinX  = iconSz / 2 + 5;
            const coinY  = barY + barH / 2 - 4;

            const footerKey = this._getPriceFooterTexture(barW, barH, botR, priceStr, isFree, coinX - barX, iconSz);
            const padBot = 4;
            const footerImg = this.add.image(barX, barY, footerKey)
                .setOrigin(0, 0)
                .setDisplaySize(barW, barH + padBot);

            if (isFree) {
                priceObj = this.add.container(0, 0, [footerImg]);
            } else {
                const ci = this.add.image(coinX, coinY, "coin").setDisplaySize(iconSz, iconSz);
                priceObj = this.add.container(0, 0, [footerImg, ci]);
            }
        }

        // Selected: Mẫu 3 — Viền kép trắng–xanh dương gradient mỏng mờ + 2 sao lóe góc đối diện
        const selGlowObjs = isSelected ? createCardSelectionGlow(this, { w, h, r }) : [];

        const children = [cardBg, nameTxt];
        if (imgObj)         children.push(imgObj);
        if (rarityBadgeObj) children.push(rarityBadgeObj);
        if (priceObj)       children.push(priceObj);
        if (selGlowObjs.length) children.push(...selGlowObjs);
        if (badgeObj)       children.push(badgeObj);
        container.add(children);

        container.setInteractive(new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains);
        container.input.cursor = "pointer";
        container.on("pointerover", () => { cardBg.setTint(0xffe8cc); });
        container.on("pointerout",  () => { cardBg.clearTint(); });
        container.on("pointerup", async (pointer) => {
            if (this._wasDragged || !this._catalogViewport?.contains(pointer.x, pointer.y)) return;

            this.selectedItem = item;
            if ((item.type === "skin" || item.type === "character") && item.charName
                && !this.anims.exists(`shop_${item.charName}_${item.skinNum}_idle`)) {
                await this._loadSkinSprites(item.charName, item.skinNum);
                if (!this.sys.isActive() || this.selectedItem !== item) return;
            }
            this.buildLeftPanel();
            this.renderRightPanel();
        });

        return container;
    }

    /**
     * Vẽ dải giá đáy thẻ Cửa Hàng bằng Canvas2D 2x (xóa hoàn toàn vệt sọc chéo WebGL,
     * chuyển sắc kem ngà → cát ấm, viền sáng trắng đỉnh, chữ ánh bạc nổi khối 3D).
     */,

    _getPriceFooterTexture(barW, barH, botR, priceStr, isFree, coinRelX, iconSz) {
        const key = `shop_price_footer_v2_${barW}x${barH}_${botR}_${isFree ? "FREE" : priceStr}`;
        if (this.textures.exists(key)) return key;

        const dpr = 2;
        const padBot = 4;
        const texH = barH + padBot;
        const canvasTex = this.textures.createCanvas(key, Math.ceil(barW * dpr), Math.ceil(texH * dpr));
        const ctx = canvasTex.getContext();
        ctx.scale(dpr, dpr);

        const rrBottom = (x, y, w, h, r) => {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + w, y);
            ctx.lineTo(x + w, y + h - r);
            ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
            ctx.lineTo(x + r, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + h - r);
            ctx.closePath();
        };

        // 1) Bóng mềm dưới đáy dải giá
        ctx.save();
        rrBottom(1, 2, barW - 2, barH, botR);
        ctx.fillStyle = "rgba(118, 86, 44, 0.22)";
        ctx.fill();
        ctx.restore();

        // 2) Thân dải chuyển sắc dọc mượt (kem ngà → be ấm → cát ấm)
        ctx.save();
        rrBottom(0, 0, barW, barH, botR);
        ctx.clip();

        const grad = ctx.createLinearGradient(0, 0, 0, barH);
        grad.addColorStop(0.00, "#faf3e6");
        grad.addColorStop(0.48, "#eddcc1");
        grad.addColorStop(0.86, "#dcc19a");
        grad.addColorStop(1.00, "#cfa978");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, barW, barH);

        // Bo khối đệm mềm sát mép đáy
        const botGlow = ctx.createLinearGradient(0, barH - 6, 0, barH);
        botGlow.addColorStop(0, "rgba(255, 250, 238, 0)");
        botGlow.addColorStop(0.5, "rgba(255, 248, 232, 0.28)");
        botGlow.addColorStop(1, "rgba(150, 108, 56, 0.34)");
        ctx.fillStyle = botGlow;
        ctx.fillRect(0, barH - 6, barW, 6);

        // Viền sáng trắng sắc nét trên đỉnh dải phân cách với nền thẻ
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.fillRect(0, 0, barW, 1.8);

        ctx.fillStyle = "rgba(182, 148, 102, 0.14)";
        ctx.fillRect(0, 1.8, barW, 1);
        ctx.restore();

        // Viền trong mảnh ôm bo góc dưới
        ctx.save();
        rrBottom(0.5, 0.5, barW - 1, barH - 1, Math.max(4, botR - 0.5));
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(168, 128, 76, 0.42)";
        ctx.stroke();
        ctx.restore();

        if (isFree) {
            const ty = barH / 2 + 1;
            ctx.save();
            ctx.font = "900 14.5px Signika, 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.lineJoin = "round";
            ctx.shadowColor = "rgba(20, 60, 25, 0.32)";
            ctx.shadowBlur = 2;
            ctx.shadowOffsetY = 1.5;
            ctx.lineWidth = 3.8;
            ctx.strokeStyle = "#165c2e";
            ctx.strokeText("MIỄN PHÍ", barW / 2, ty);

            ctx.shadowColor = "transparent";
            const fg = ctx.createLinearGradient(0, ty - 8, 0, ty + 8);
            fg.addColorStop(0, "#b8ffcb");
            fg.addColorStop(0.55, "#4ade80");
            fg.addColorStop(1, "#22c55e");
            ctx.fillStyle = fg;
            ctx.fillText("MIỄN PHÍ", barW / 2, ty);
            ctx.restore();
        } else {
            // 3) Bóng tỏa tròn mềm dưới đồng Ecoin
            const coinRelY = barH / 2 - 4;
            const shY = coinRelY + iconSz * 0.43;
            ctx.save();
            const sh = ctx.createRadialGradient(coinRelX, shY, 2, coinRelX, shY, iconSz * 0.42);
            sh.addColorStop(0, "rgba(92, 60, 18, 0.34)");
            sh.addColorStop(1, "rgba(92, 60, 18, 0)");
            ctx.fillStyle = sh;
            ctx.beginPath();
            ctx.ellipse(coinRelX, shY, iconSz * 0.42, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // 4) Chữ giá tiền ánh bạc nổi khối 3D
            const textCX = (coinRelX + iconSz / 2 + barW - 6) / 2;
            const textCY = barH / 2 + 1.5;
            const fs = priceStr.length >= 5 ? 17.5 : 19.5;

            ctx.save();
            ctx.font = `900 ${fs}px Signika, 'Segoe UI', sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.lineJoin = "round";
            ctx.miterLimit = 2;

            ctx.shadowColor = "rgba(42, 32, 18, 0.36)";
            ctx.shadowBlur = 2;
            ctx.shadowOffsetY = 1.6;
            ctx.lineWidth = 4.2;
            ctx.strokeStyle = "#363c42";
            ctx.strokeText(priceStr, textCX, textCY);

            ctx.shadowColor = "transparent";
            const tg = ctx.createLinearGradient(0, textCY - fs * 0.55, 0, textCY + fs * 0.55);
            tg.addColorStop(0.00, "#ffffff");
            tg.addColorStop(0.48, "#f3f7fb");
            tg.addColorStop(0.82, "#d0dee9");
            tg.addColorStop(1.00, "#b8cad8");
            ctx.fillStyle = tg;
            ctx.fillText(priceStr, textCX, textCY);
            ctx.restore();
        }

        canvasTex.refresh();
        return key;
    },

    _createBadge(cardW, text, color) {
        const bw = 72, bh = 18;
        const g = this.add.graphics();
        g.fillStyle(color, 0.9);
        g.fillRoundedRect(cardW / 2 - bw / 2, 5, bw, bh, 9);
        g.fillStyle(0xffffff, 0.20);
        g.fillRoundedRect(cardW / 2 - bw / 2 + 2, 6, bw - 4, bh * 0.45, 6);

        const txt = this.add.text(cardW / 2, 14, text, {
            fontFamily: "Signika", fontSize: "10px", color: "#ffffff", fontStyle: "bold",
        }).setOrigin(0.5);

        return this.add.container(0, 0, [g, txt]);
    },

    _isItemOwned(item) {
        if (!item) return false;
        if (item.type === "character") return this._isCharOwned(item.id);
        if (item.type === "skin") return !!item.isOwned;
        if (item.type === "background") return this._isBgOwned(item.id);
        if (item.type === "avatar") return this._isAvatarOwned(item.id);
        if (item.type === "wing") return this._isWingOwned(item.id);
        return false;
    },

    _isItemActive(item) {
        if (!item) return false;
        if (item.type === "character") return this._isCharActive(item.id);
        if (item.type === "skin") return !!item.isActive;
        if (item.type === "background") return this._isBgActive(item.id);
        if (item.type === "avatar") return this._isAvatarActive(item.id);
        if (item.type === "wing") return this._isWingActive(item.id);
        return false;
    },

    async _buyItem(item) {
        if (!this.playerUserId) return;

        if (item.type === "character") {
            try {
                const res = await fetch(`${SERVER_URL}/shop/buy-character`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_id: this.playerUserId,
                        character_id: item.id,
                    }),
                });
                const json = await res.json();
                if (json.success) {
                    // Cập nhật ecoin qua EcoinManager
                    EcoinManager.set(this, json.ecoin);
                    playBuySound(this);

                    // Cập nhật owned characters cho ShopScene
                    this.ownedCharacters.push({
                        character_id: item.id,
                        name: item.name,
                        active_skin_number: 1,
                    });

                    // Cập nhật global playerData để LobbyScene & BagScene có thể thấy
                    if (this.playerData) {
                        if (!this.playerData.characters) this.playerData.characters = [];
                        this.playerData.characters.push({
                            id: item.id,
                            name: item.name,
                            active_skin_id: null,
                            active_skin_number: 1
                        });
                        setPlayerData(this, this.playerData);
                    }

                    this.showToast(`✅ ${json.message}`);
                    this.buildLeftPanel();
                    this.renderRightPanel();
                } else {
                    this.showToast(`❌ ${json.message || "Lỗi mua nhân vật"}`);
                }
            } catch(e) {
                console.warn("Buy character error:", e);
                this.showToast("❌ Lỗi kết nối!");
            }
        } else if (item.type === "skin") {
            if (!item.skinId) {
                this.showToast("❌ Dữ liệu skin không hợp lệ!");
                return;
            }
            try {
                const res = await fetch(`${SERVER_URL}/shop/buy-skin`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_id: this.playerUserId,
                        skin_id: item.skinId,
                    }),
                });
                const json = await res.json();
                if (json.success) {
                    EcoinManager.set(this, json.ecoin);
                    playBuySound(this);
                    // Thêm vào owned skins
                    this.ownedSkins.push({ skin_id: item.skinId });

                    // Cập nhật global playerData
                    if (this.playerData) {
                        if (!this.playerData.skins) this.playerData.skins = [];
                        this.playerData.skins.push({ skin_id: item.skinId });
                        setPlayerData(this, this.playerData);
                    }

                    this.showToast(`✅ ${json.message}`);
                    this.buildLeftPanel();
                    this.renderRightPanel();
                } else {
                    this.showToast(`❌ ${json.message || "Lỗi mua trang phục"}`);
                }
            } catch(e) {
                console.warn("Buy skin error:", e);
                this.showToast("❌ Lỗi kết nối!");
            }
        } else if (item.type === "background") {
            try {
                const res = await fetch(`${SERVER_URL}/shop/buy-background`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_id: this.playerUserId,
                        background_id: item.id,
                    }),
                });
                const json = await res.json();
                if (json.success) {
                    EcoinManager.set(this, json.ecoin);
                    playBuySound(this);
                    this.ownedBgIds.push(item.id);

                    if (this.playerData) {
                        if (!this.playerData.backgrounds) this.playerData.backgrounds = [];
                        this.playerData.backgrounds.push({ background_id: item.id });
                        localStorage.setItem("playerData", JSON.stringify(this.playerData));
                    }

                    this.showToast(`✅ ${json.message}`);
                    this.buildLeftPanel();
                    this.renderRightPanel();
                } else {
                    this.showToast(`❌ ${json.message || "Lỗi mua phông nền"}`);
                }
            } catch(e) {
                console.warn("Buy background error:", e);
                this.showToast("❌ Lỗi kết nối!");
            }
        } else if (item.type === "avatar") {
            try {
                const res = await fetch(`${SERVER_URL}/shop/buy-avatar`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_id: this.playerUserId,
                        avatar_id: item.id,
                    }),
                });
                const json = await res.json();
                if (json.success) {
                    EcoinManager.set(this, json.ecoin);
                    playBuySound(this);
                    if (!this.ownedAvatarIds.includes(Number(item.id))) {
                        this.ownedAvatarIds.push(Number(item.id));
                    }
                    this.showToast(`✅ ${json.message}`);
                    this.buildLeftPanel();
                    this.renderRightPanel();
                } else {
                    this.showToast(`❌ ${json.message || "Lỗi mua avatar"}`);
                }
            } catch(e) {
                console.warn("Buy avatar error:", e);
                this.showToast("❌ Lỗi kết nối!");
            }
        } else if (item.type === "wing") {
            try {
                const res = await fetch(`${SERVER_URL}/shop/buy-wing`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ user_id: this.playerUserId, wing_id: item.id }),
                });
                const json = await res.json();
                if (json.success) {
                    EcoinManager.set(this, json.ecoin);
                    playBuySound(this);
                    if (!this.ownedWingIds.includes(Number(item.id))) this.ownedWingIds.push(Number(item.id));
                    this.showToast(`✅ ${json.message}`);
                    this.buildLeftPanel();
                    this.renderRightPanel();
                } else {
                    this.showToast(`❌ ${json.message || "Lỗi mua cánh"}`);
                }
            } catch (e) {
                console.warn("Buy wing error:", e);
                this.showToast("❌ Lỗi kết nối!");
            }
        }
    },

    async _equipItem(item) {
        if (!this.playerUserId) return;

        if (item.type === "character") {
            try {
                await fetch(`${SERVER_URL}/users/${this.playerUserId}/characters/active`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ character_id: item.id }),
                });
                if (this.playerData?.user) {
                    this.playerData.user.active_character_id = item.id;
                    setPlayerData(this, this.playerData);
                }
                this.buildLeftPanel();
                this.renderRightPanel();
            } catch(e) {
                console.warn("Equip error:", e);
                this.showToast("❌ Lỗi trang bị!");
            }

        } else if (item.type === "skin") {
            try {
                await fetch(`${SERVER_URL}/users/${this.playerUserId}/skins/active`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ skin_id: item.id, character_id: item.charId }),
                });
                const [, skills] = await Promise.all([this._loadShopData(), loadCharSkills()]);
        this._charSkills = skills;
                this.buildLeftPanel();
                this.renderRightPanel();
            } catch(e) {
                console.warn("Equip skin error:", e);
                this.showToast("❌ Lỗi trang bị trang phục!");
            }

        } else if (item.type === "background") {
            try {
                await fetch(`${SERVER_URL}/users/${this.playerUserId}/backgrounds/active`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ background_id: item.id }),
                });
                if (this.playerData?.user) {
                    this.playerData.user.active_bg_id = item.id;
                    setPlayerData(this, this.playerData);
                }
                this.buildLeftPanel();
                this.renderRightPanel();
            } catch(e) {
                console.warn("Equip bg error:", e);
                this.showToast("❌ Lỗi áp dụng phông nền!");
            }
        } else if (item.type === "avatar") {
            try {
                const res = await fetch(`${SERVER_URL}/users/${this.playerUserId}/avatars/active`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ avatar_id: item.id }),
                });
                const json = await res.json();
                if (json.success) {
                    this.activeAvatarId = Number(item.id);
                    if (this.playerData?.user) {
                        this.playerData.user.active_avatar_id = this.activeAvatarId;
                        setPlayerData(this, this.playerData);
                    }
                    this.buildLeftPanel();
                    this.renderRightPanel();
                } else {
                    this.showToast(`❌ ${json.message || "Lỗi đổi avatar"}`);
                }
            } catch(e) {
                console.warn("Equip avatar error:", e);
                this.showToast("❌ Lỗi đổi avatar!");
            }
        } else if (item.type === "wing") {
            if (this._updatingWing) return;
            this._updatingWing = true;
            try {
                this.activeWingId = await equipPlayerWing(this, this.playerUserId, item.id);
                if (!this.sys.isActive()) return;
                this.buildLeftPanel();
                this.renderRightPanel();
            } catch (e) {
                if (this.sys.isActive()) this.showToast(e.message || "Lỗi trang bị cánh");
            } finally {
                this._updatingWing = false;
            }
        }
    },

    _getDisplayName(name) {
        return getCharacterDisplayName(name);
    },

    _setupDrag() {
        this.input.off("pointerdown", this._onPDown, this);
        this.input.off("pointermove", this._onPMove, this);
        this.input.off("pointerup",   this._onPUp,   this);
        this.input.off("pointerupoutside", this._onPUp, this);
        this.input.off("gameout", this._onPUp, this);

        this._onPDown = (p) => {
            this._wasDragged = false;
            if (!this._catalogViewport?.contains(p.x, p.y) || this._minX === this._maxX) return;
            this._isDragging = true;
            this._dragX = p.x;
            this._dragMoved = false;
            this._velocityX = 0;
        };
        this._onPMove = (p) => {
            if (!this._isDragging) return;
            if (Math.abs(p.x - this._dragX) > 8) { this._dragMoved = true; this._wasDragged = true; }
            if (this._dragMoved && this._gridContainer) {
                const delta = p.x - this._dragX;
                this._gridContainer.x += delta;
                this._dragX = p.x;
                this._velocityX = delta;
            }
        };
        this._onPUp = () => { this._isDragging = false; };

        this.input.on("pointerdown", this._onPDown, this);
        this.input.on("pointermove", this._onPMove, this);
        this.input.on("pointerup",   this._onPUp,   this);
        this.input.on("pointerupoutside", this._onPUp, this);
        this.input.on("gameout", this._onPUp, this);
    },

    _buildActionBtn(push, bx, by, bw, bh, label, c1, c2, cb, disabled = false) {
        const br = bh / 2;
        const g  = push(this.add.graphics().setDepth(8));
        const drawBtn = (hover = false) => {
            g.clear();
            g.fillStyle(c1, hover ? 0.28 : 0.15);
            g.fillRoundedRect(bx - bw/2 - 8, by - bh/2 - 8, bw + 16, bh + 16, br + 6);
            g.fillStyle(0x000000, 0.30);
            g.fillRoundedRect(bx - bw/2 + 3, by - bh/2 + 6, bw, bh, br);
            g.fillGradientStyle(c1, c1, c2, c2, 1);
            g.fillRoundedRect(bx - bw/2, by - bh/2, bw, bh, br);
            g.fillStyle(0xffffff, hover ? 0.38 : 0.22);
            g.fillRoundedRect(bx - bw/2 + 10, by - bh/2 + 5, bw - 20, bh * 0.38, br - 3);
            g.lineStyle(2, 0xffffff, disabled ? 0.25 : 0.55);
            g.strokeRoundedRect(bx - bw/2, by - bh/2, bw, bh, br);
        };
        drawBtn(false);

        const txt = push(this.add.text(bx, by, label, {
            fontFamily: "Signika", fontSize: "15px",
            color: disabled ? "#cccccc" : "#ffffff", fontStyle: "bold",
            stroke: "#00000099", strokeThickness: 3,
        }).setOrigin(0.5).setDepth(9));

        if (!disabled && cb) {
            const zone = push(this.add.zone(bx, by, bw, bh).setInteractive({ useHandCursor: true }).setDepth(10));
            zone.on("pointerover", () => { drawBtn(true); this.tweens.add({ targets: [g, txt], scaleX: 1.05, scaleY: 1.05, duration: 85 }); });
            zone.on("pointerout",  () => { drawBtn(false); this.tweens.add({ targets: [g, txt], scaleX: 1, scaleY: 1, duration: 85 }); });
            zone.on("pointerup",   () => { this.tweens.add({ targets: [g, txt], scaleX: 0.93, scaleY: 0.93, duration: 55, yoyo: true, onComplete: cb }); });
        }
    },

    showToast(msg) {
        const { width, height } = this.scale;
        const toast = this.add.text(width / 2, height - 80, msg, {
            fontFamily: "Signika", fontSize: "16px",
            color: "#fff", backgroundColor: "#4a2000cc",
            padding: { x: 18, y: 10 }, borderRadius: 12,
        }).setOrigin(0.5).setDepth(300).setAlpha(0);
        this.tweens.add({ targets: toast, alpha: 1, duration: 180, onComplete: () => {
            this.time.delayedCall(1400, () => {
                this.tweens.add({ targets: toast, alpha: 0, duration: 240, onComplete: () => toast.destroy() });
            });
        }});
    },

    createStyledPanel(x, y, w, h, radius, opts = {}) {
        return drawCreamBoxPanel(this, {
            left: x - w / 2,
            top: y - h / 2,
            width: w,
            height: h,
            radius,
            depth: 2,
            ...opts,
        });
    }
};
