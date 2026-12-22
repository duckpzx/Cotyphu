import EcoinManager from "../server/utils/ecoinManager.js";
import { getPlayerData, setPlayerData } from "../server/utils/playerData.js";
import { SERVER_URL } from "../config.js";
import { setupClickSound, playTabSound, playOutSound, playBuySound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { loadCharSkills, findCharSkill, renderCharSkillBox, measureCharSkillBox, drawRecessedInfoTray, preloadCharacterSkillIcons } from "../utils/charSkillCard.js";
import { openPayosTopUpFlow } from "../utils/payosModal.js";
import { getItemRarityTier, ensureRarityCardTexture, preloadRarityBadges, createRarityBadgeImage } from "../utils/rarityCard.js";
import { fetchMyVipStatus } from "../utils/vipBadge.js";
import { applyShopVipDiscount } from "../shared/vipTiers.js";
import { avatarImagePath, AVATAR_TOTAL } from "../utils/avatarBadge.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../utils/creamPanel.js";
import { createCardSelectionGlow, createOrbitingBorderGlow } from "../utils/selectionGlow.js";
import { createGlassCornerRibbon } from "../utils/glassRibbon.js";
import { getCharacterDisplayName, getCharacterSkinName, SHOP_ONLY_CHARACTER_NAMES } from "../shared/characterCatalog.js";
import { WING_CATALOG } from "../shared/wingCatalog.js";
import { preloadWingAnimation } from "../utils/wingAnimation.js";
import { fetchPlayerWings } from "../utils/playerWings.js";

// src/scenes/ShopScene.js
import { ShopPreviewPanelMethods } from "./shop/ShopPreviewPanel.js";
import { ShopCatalogAndCheckoutMethods } from "./shop/ShopCatalogAndCheckout.js";

export default class ShopScene extends Phaser.Scene {
    constructor() {
        super("ShopScene");

        this.playerData   = null;
        this.playerUserId = null;

        this.activeTab = "character";  // "character" | "skin" | "background"

        // ── Dữ liệu shop (tất cả item trong game) ──
        this.allCharacters  = [];   // { id, name, description, skin_number, image, price }
        this.allShopSkins   = [];   // { skin_id, character_id, skin_number, character_name, price }
        this.allBackgrounds = [];   // phông nền
        this.allAvatars     = [];   // 50 avatar 96x96
        this.allWings       = WING_CATALOG;

        // ── Dữ liệu sở hữu ──
        this.ownedCharacters = [];  // { character_id, ... }
        this.ownedSkins      = [];  // { skin_id, ... }
        this.ownedBgIds      = [];
        this.ownedAvatarIds  = [1];
        this.activeAvatarId  = 1;
        this.ownedWingIds    = [];
        this.activeWingId    = 0;

        // ── Tiền ──
        this.playerEcoin = 0;

        // ── Item đang chọn preview ──
        this.selectedItem    = null;

        // ── UI objects ──
        this._rightObjs     = [];
        this._previewObjs   = [];
        this._tabBtnObjs    = [];
        this._headerObjs    = [];

        // ── Drag scroll ──
        this._gridContainer = null;
        this._isDragging    = false;
        this._dragX         = 0;
        this._dragMoved     = false;
        this._velocityX     = 0;
        this._minX          = 0;
        this._maxX          = 0;
    }

    preload() {
        preloadCharacterSkillIcons(this);
        this.load.image("shop-bg",    "assets/scenes/bg_common_frame.png");
        this.load.image("out",        "assets/ui/shared/return.png");
        this.load.image("coin",       "assets/ui/shared/coin.png");
        this.load.image("card_item1", "assets/ui/shared/item_card2.png");
        this.load.image("default_bg", "assets/ui/backgrounds/bg_00.png");
        preloadWingAnimation(this);
        preloadRarityBadges(this);
    }

    async create() {
        const { width, height } = this.scale;
        setupClickSound(this);

        EcoinManager.init(this);
        this.playerData = getPlayerData(this) || {};
        this.playerUserId = this.playerData?.user_id || this.playerData?.user?.id || null;
        this.ownedWingIds = [];
        this.activeWingId = Number(this.playerData?.user?.active_wing_id || 0);
        this.playerEcoin = EcoinManager.get(this);
        this.myVipTier = window.__myVipStatus?.vip_tier || this.playerData?.user?.vip_tier || null;
        if (this.playerUserId) {
            fetchMyVipStatus(this.playerUserId).then((st) => {
                if (!st || !this.scene?.isActive?.("ShopScene")) return;
                if (st.vip_tier !== this.myVipTier) {
                    this.myVipTier = st.vip_tier || null;
                    if (this.selectedItem) this._renderPreview(this.selectedItem);
                }
            });
        }
        
        EcoinManager.onChange(this, (newEcoin) => {
            this.playerEcoin = newEcoin;
            if (this._ecoinText) {
                const s = this._formatMoney(newEcoin);
                this._ecoinText.setText(s);
                if (this._drawEcoinBg) this._drawEcoinBg(s);
            }
        });

        // ── Background ──
        const bg = this.add.image(width / 2, height / 2, "shop-bg");
        bg.setScale(Math.max(width / bg.width, height / bg.height));

        // ── Loading overlay: che khoảng trống khi fetch data ──
        const loading = createLoadingOverlay(this);

        // ── Tải dữ liệu ──
        const [, skills] = await Promise.all([this._loadShopData(), loadCharSkills()]);
        this._charSkills = skills;

        loading.destroy();

        // ── Layout (giống BagScene) ──
        const TAB_H   = 46;
        const PANEL_Y = 110;
        const GAP     = 16;
        const LEFT_W  = 340;
        const RIGHT_W = width - LEFT_W - GAP - 40;
        const PANEL_H = height - PANEL_Y - 40;
        const START_X = 20;

        const leftCX  = START_X + LEFT_W / 2;
        const rightCX = START_X + LEFT_W + GAP + RIGHT_W / 2;
        const panelY  = PANEL_Y + PANEL_H / 2;

        this._layout = { leftCX, rightCX, panelY, LEFT_W, RIGHT_W, PANEL_H, GAP, PANEL_Y, TAB_H };

        this.createStyledPanel(leftCX,  panelY, LEFT_W,  PANEL_H, 18);
        this.createStyledPanel(rightCX, panelY, RIGHT_W, PANEL_H, 18);

        // ── Header: Back + "CỬA HÀNG" ─────────────────────────────────
        const backBtn = this.add.image(48, 48, "out").setScale(1).setDepth(200).setInteractive({ cursor: "pointer" });
        backBtn.on("pointerdown", () => {
            playOutSound(this);
            this.tweens.add({ targets: backBtn, scale: 0.7, duration: 80, yoyo: true });
            this.time.delayedCall(160, () => {
                this.cameras.main.fadeOut(200);
                this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("LobbyScene"));
            });
        });
        this.add.text(105, 55, "CỬA HÀNG", {
            fontFamily: "Signika", fontSize: "32px", color: "#ffffff", fontStyle: "bold",
            stroke: "#003388", strokeThickness: 6,
            shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
        }).setOrigin(0, 0.5).setPadding(8, 6, 8, 6).setDepth(200);
        [[260, 30], [340, 22], [385, 38]].forEach(([sx, sy]) => {
            this.add.text(sx, sy, "✦", { fontSize: "14px", color: "#ffffff" }).setOrigin(0.5).setAlpha(0.6);
        });

        // ── Header: Ecoin bar ──
        this._buildEcoinHeader();

        // ── Chọn item đầu tiên ──
        this._autoSelectFirst();

        // ── Build UI ──
        this.buildTabs();
        this.buildLeftPanel();
        this.renderRightPanel();

        // Fade in toàn bộ UI sau khi build xong
        this.cameras.main.fadeIn(180);
    }

    update() {
        if (this._gridContainer && !this._isDragging) {
            this._gridContainer.x += this._velocityX;
            this._velocityX *= 0.88;
            if (this._gridContainer.x > this._minX) {
                this._gridContainer.x = Phaser.Math.Linear(this._gridContainer.x, this._minX, 0.18);
                this._velocityX = 0;
            } else if (this._gridContainer.x < this._maxX) {
                this._gridContainer.x = Phaser.Math.Linear(this._gridContainer.x, this._maxX, 0.18);
                this._velocityX = 0;
            }
        }
    }

    async _loadShopData() {
        // 1) Load tất cả nhân vật kèm giá từ shop API
        try {
            const res = await fetch(`${SERVER_URL}/shop/characters`);
            const json = await res.json();
            this.allCharacters = json.characters || [];
        } catch(e) {
            console.warn("Shop: Failed to load characters", e);
        }

        // 2) Load tất cả skin trong game kèm giá
        try {
            const res = await fetch(`${SERVER_URL}/shop/skins`);
            const json = await res.json();
            this.allShopSkins = json.skins || [];
        } catch(e) {
            console.warn("Shop: Failed to load skins", e);
            this.allShopSkins = [];
        }

        // 3) Load tất cả backgrounds
        try {
            const res = await fetch(`${SERVER_URL}/shop/backgrounds`);
            const json = await res.json();
            this.allBackgrounds = json.backgrounds || [];
        } catch(e) {
            console.warn("Shop: Failed to load backgrounds", e);
            this.allBackgrounds = [];
        }

        // 3b) Load tất cả 50 avatars
        try {
            const res = await fetch(`${SERVER_URL}/shop/avatars`);
            const json = await res.json();
            this.allAvatars = json.avatars || [];
        } catch(e) {
            console.warn("Shop: Failed to load avatars", e);
            this.allAvatars = [];
        }

        if (this.playerUserId) {
            // 3) Load nhân vật đã sở hữu
            try {
                const res = await fetch(`${SERVER_URL}/users/${this.playerUserId}/characters/bag`);
                const json = await res.json();
                this.ownedCharacters = json.data || [];
            } catch(e) {
                console.warn("Shop: Failed to load owned characters", e);
            }

            // 4) Load skins sở hữu (từ login data)
            this.ownedSkins = this.playerData?.skins || [];

            // 5) Load backgrounds sở hữu — fetch từ server để đảm bảo đúng
            try {
                const bgRes = await fetch(`${SERVER_URL}/users/${this.playerUserId}/backgrounds/bag`);
                const bgJson = await bgRes.json();
                const ownedBgs = bgJson.data || [];
                this.ownedBgIds = ownedBgs.map(b => Number(b.background_id || b.id));
            } catch(e) {
                // fallback về playerData nếu API lỗi
                const bgs = this.playerData?.backgrounds || [];
                this.ownedBgIds = bgs.map(b => Number(b.background_id || b.id || 0)).filter(Boolean);
            }

            // 5b) Load avatars sở hữu & đang trang bị
            try {
                const avRes = await fetch(`${SERVER_URL}/users/${this.playerUserId}/avatars`);
                const avJson = await avRes.json();
                if (avJson.success) {
                    this.ownedAvatarIds = avJson.owned_ids || [1];
                    this.activeAvatarId = Number(avJson.active_avatar_id || 1);
                    if (this.playerData?.user) {
                        this.playerData.user.active_avatar_id = this.activeAvatarId;
                        setPlayerData(this, this.playerData);
                    }
                }
            } catch(e) {
                console.warn("Shop: Failed to load owned avatars", e);
            }

            // Cánh đã sở hữu và cánh đang trang bị.
            try {
                const wings = await fetchPlayerWings(this.playerUserId);
                this.ownedWingIds = wings.owned_ids.map(Number);
                this.activeWingId = Number(wings.active_wing_id || 0);
                if (this.playerData?.user && this.playerData.user.active_wing_id !== this.activeWingId) {
                    this.playerData.user.active_wing_id = this.activeWingId;
                    setPlayerData(this, this.playerData);
                }
            } catch(e) {
                console.warn("Shop: Failed to load owned wings", e);
            }

            // 6) Load ecoin thật từ server
            this.playerEcoin = await EcoinManager.fetchFromServer(this, this.playerUserId);
        }

        // 7) Load sprite idle frames cho tất cả nhân vật, background và avatar
        await this._loadAllCharacterSprites();
        await this._loadAllBackgroundSprites();
        await this._loadAllAvatarSprites();
    }

    async _loadAllCharacterSprites() {
        let needsLoad = false;
        
        const requiredSprites = [];
        
        // Add from characters
        for (const char of this.allCharacters) {
            if (char.name) {
                requiredSprites.push({ charName: char.name, skinNum: char.skin_number || 1 });
            }
        }
        
        // Add from shop skins (this includes 1, 2, 3)
        for (const skin of this.allShopSkins) {
            if (skin.character_name) {
                requiredSprites.push({ charName: skin.character_name, skinNum: skin.skin_number || 1 });
            }
        }
        
        // Deduplicate
        const uniqueSprites = [];
        const seen = new Set();
        for (const item of requiredSprites) {
            const key = `${item.charName}_${item.skinNum}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueSprites.push(item);
            }
        }

        const equipped = this.ownedCharacters?.find(character =>
            Number(character.character_id || character.id) === Number(this.playerData?.user?.active_character_id))
            || this.ownedCharacters?.[0];
        for (const { charName, skinNum } of uniqueSprites) {
            const isEquipped = equipped?.name === charName && Number(equipped.active_skin_number || 1) === Number(skinNum);
            const framesToLoad = SHOP_ONLY_CHARACTER_NAMES.includes(charName) && !isEquipped ? 1 : 18;
            for (let i = 0; i < framesToLoad; i++) {
                const num = String(i).padStart(3, "0");
                const frameKey = `shop_${charName}_${skinNum}_idle_${num}`;
                if (!this.textures.exists(frameKey)) {
                    this.load.image(frameKey,
                        `assets/characters/${charName}/${charName}_${skinNum}/PNG/PNG Sequences/Idle/0_${charName}_Idle_${num}.png`
                    );
                    needsLoad = true;
                }
            }
        }

        if (needsLoad) {
            this.load.on('loaderror', () => {});
            await new Promise(resolve => {
                this.load.once("complete", resolve);
                this.load.start();
            });
        }

        // Tạo animation
        for (const { charName, skinNum } of uniqueSprites) {
            const animKey = `shop_${charName}_${skinNum}_idle`;
            if (this.anims.exists(animKey)) continue;

            const firstFrame = `shop_${charName}_${skinNum}_idle_000`;
            if (!this.textures.exists(firstFrame)) continue;
            if (SHOP_ONLY_CHARACTER_NAMES.includes(charName) && !this.textures.exists(`shop_${charName}_${skinNum}_idle_017`)) continue;

            const frames = [];
            for (let i = 0; i < 18; i++) {
                const num = String(i).padStart(3, "0");
                const key = `shop_${charName}_${skinNum}_idle_${num}`;
                if (this.textures.exists(key)) frames.push({ key });
            }
            if (frames.length > 0) {
                this.anims.create({ key: animKey, frames, frameRate: 10, repeat: -1 });
            }
        }
    }

    /**
     * Load thêm skin sprites cho một character cụ thể
     */

    async _loadSkinSprites(charName, skinNum) {
        let needsLoad = false;
        for (let i = 0; i < 18; i++) {
            const num = String(i).padStart(3, "0");
            const frameKey = `shop_${charName}_${skinNum}_idle_${num}`;
            if (!this.textures.exists(frameKey)) {
                this.load.image(frameKey,
                    `assets/characters/${charName}/${charName}_${skinNum}/PNG/PNG Sequences/Idle/0_${charName}_Idle_${num}.png`
                );
                needsLoad = true;
            }
        }
        if (needsLoad) {
            this.load.on('loaderror', () => {});
            await new Promise(resolve => {
                this.load.once("complete", resolve);
                this.load.start();
            });
        }

        const animKey = `shop_${charName}_${skinNum}_idle`;
        if (!this.anims.exists(animKey)) {
            const firstFrame = `shop_${charName}_${skinNum}_idle_000`;
            if (this.textures.exists(firstFrame)) {
                const frames = [];
                for (let i = 0; i < 18; i++) {
                    const num = String(i).padStart(3, "0");
                    const key = `shop_${charName}_${skinNum}_idle_${num}`;
                    if (this.textures.exists(key)) frames.push({ key });
                }
                if (frames.length) this.anims.create({ key: animKey, frames, frameRate: 10, repeat: -1 });
            }
        }
    }

    async _loadAllBackgroundSprites() {
        let needsLoad = false;
        for (const bg of this.allBackgrounds) {
            const imgKey = `bg_${bg.id}`;
            if (!this.textures.exists(imgKey) && bg.image_path) {
                this.load.image(imgKey, bg.image_path);
                needsLoad = true;
            }
        }
        if (needsLoad) {
            this.load.on('loaderror', () => {});
            await new Promise(resolve => {
                this.load.once("complete", resolve);
                this.load.start();
            });
        }
    }

    async _loadAllAvatarSprites() {
        // Chỉ giữ đúng 35 avatar bộ mới (assets/gameplay/avatars/PNG/avatar_01..35.png)
        this.allAvatars = (this.allAvatars || []).filter(av => Number(av.id) >= 1 && Number(av.id) <= AVATAR_TOTAL);
        let needsLoad = false;
        for (const av of this.allAvatars) {
            const imgKey = `avatar_96_${av.id}`;
            const imgUrl = avatarImagePath(av.id);
            av.image_path = imgUrl;
            if (!this.textures.exists(imgKey)) {
                this.load.image(imgKey, imgUrl);
                needsLoad = true;
            }
        }
        if (needsLoad) {
            this.load.on("loaderror", () => {});
            await new Promise(resolve => {
                this.load.once("complete", resolve);
                this.load.start();
            });
        }
    }

    _isCharOwned(charId) {
        return this.ownedCharacters.some(c => Number(c.character_id) === Number(charId));
    }

    _isBgOwned(bgId) {
        return this.ownedBgIds.includes(Number(bgId));
    }

    _isBgActive(bgId) {
        return Number(this.playerData?.user?.active_bg_id) === Number(bgId);
    }

    _isAvatarOwned(avId) {
        return Number(avId) === 1 || this.ownedAvatarIds.includes(Number(avId));
    }

    _isAvatarActive(avId) {
        return Number(this.activeAvatarId || 1) === Number(avId);
    }

    _isWingOwned(wingId) {
        return (this.ownedWingIds || []).includes(Number(wingId));
    }

    _isWingActive(wingId) {
        return Number(this.activeWingId || 0) === Number(wingId);
    }

    _isCharActive(charId) {
        const activeId = this.playerData?.user?.active_character_id;
        return Number(activeId) === Number(charId);
    }

    _getActiveCharId() {
        return Number(this.playerData?.user?.active_character_id || 0);
    }

    _autoSelectFirst() {
        if (this.activeTab === "character" && this.allCharacters.length > 0) {
            const c = this.allCharacters[0];
            this.selectedItem = {
                id: c.id, type: "character", name: c.name, description: c.description,
                price: c.price, skinNum: c.skin_number || 1, charName: c.name
            };
        }
    }

    _formatMoney(v) {
        return Number(v || 0).toLocaleString("vi-VN").replace(/\./g, ",");
    }

    _formatCompactMoney(v) {
        const n = Number(v || 0);
        if (n >= 1000000) {
            const m = n / 1000000;
            return (Number.isInteger(m) ? m : parseFloat(m.toFixed(1))) + "M";
        }
        if (n >= 1000) {
            const k = n / 1000;
            return (Number.isInteger(k) ? k : parseFloat(k.toFixed(1))) + "K";
        }
        return String(n);
    }

    _buildEcoinHeader() {
        const { width } = this.scale;
        this._headerObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
        this._headerObjs = [];
        const push = o => { this._headerObjs.push(o); return o; };

        const badgeH = 42;
        const iconSize = 30;
        const PAD_L = 8, PAD_R = 8;
        const by = 36;

        const calcW = (str) => PAD_L + iconSize + 6 + str.length * 10 + PAD_R;

        const bg = push(this.add.graphics().setDepth(100));
        const drawBg = (str) => {
            const tw = calcW(str);
            const bx = width - tw;
            bg.clear();
            bg.fillStyle(0xf6eac6, 0.97);
            bg.fillRoundedRect(bx, by - badgeH / 2, tw, badgeH, { tl: badgeH / 2, tr: 0, bl: badgeH / 2, br: 0 });
            bg.lineStyle(2, 0xb8922e, 0.9);
            bg.strokeRoundedRect(bx, by - badgeH / 2, tw, badgeH, { tl: badgeH / 2, tr: 0, bl: badgeH / 2, br: 0 });
        };

        const priceStr = this._formatMoney(this.playerEcoin);
        drawBg(priceStr);

        const tw0 = calcW(priceStr);
        const bx0 = width - tw0;

        push(this.add.image(bx0 + PAD_L + iconSize / 2, by, "coin")
            .setDisplaySize(iconSize, iconSize).setDepth(101));

        this._ecoinText = push(this.add.text(bx0 + PAD_L + iconSize + 6, by, priceStr, {
            fontFamily: "Signika", fontSize: "18px",
            color: "#502700", fontStyle: "bold",
            stroke: "#f5dfa0", strokeThickness: 2,
        }).setOrigin(0, 0.5).setDepth(101));

        this._drawEcoinBg = drawBg;
    }

    _showEcoinModal() {
        const token = this.playerData?.token || localStorage.getItem("token");
        if (!token) {
            this.showToast("❌ Bạn chưa đăng nhập!");
            return;
        }
        openPayosTopUpFlow({
            scene: this,
            token,
            onPaid: (newEcoin, added) => {
                this.playerEcoin = newEcoin;
                this._refreshEcoinUI();
                if (this.playerData?.user) {
                    this.playerData.user.ecoin = newEcoin;
                    localStorage.setItem("playerData", JSON.stringify(this.playerData));
                }
                this.showToast(`✅ Nạp thành công +${Number(added || 0).toLocaleString()} Ecoin!`);
                this.buildLeftPanel();
            },
            onError: (msg) => this.showToast(`❌ ${msg}`),
        });
    }

    async _addEcoin(amount) {
        if (!this.playerUserId) return;
        try {
            const res = await fetch(`${SERVER_URL}/shop/add-ecoin`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ user_id: this.playerUserId, amount }),
            });
            const json = await res.json();
            if (json.success) {
                this.playerEcoin = json.ecoin;
                this._refreshEcoinUI();
                if (this.playerData?.user) {
                    this.playerData.user.ecoin = json.ecoin;
                    localStorage.setItem("playerData", JSON.stringify(this.playerData));
                }
                this.showToast(`✅ ${json.message}`);
                this.buildLeftPanel(); // refresh buy buttons
            } else {
                this.showToast(`❌ ${json.message}`);
            }
        } catch(e) {
            console.warn("Add ecoin error:", e);
            this.showToast("❌ Lỗi kết nối!");
        }
    }

    _refreshEcoinUI() {
        if (this._ecoinText) {
            this._ecoinText.setText(this._formatMoney(this.playerEcoin));
        }
    }
}

Object.assign(
  ShopScene.prototype,
  ShopPreviewPanelMethods,
  ShopCatalogAndCheckoutMethods
);
