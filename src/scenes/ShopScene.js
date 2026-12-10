import EcoinManager from "../server/utils/ecoinManager.js";
import { getPlayerData, setPlayerData } from "../server/utils/playerData.js";
import { SERVER_URL } from "../config.js";
import { setupClickSound, playTabSound, playOutSound, playBuySound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { loadCharSkills, findCharSkill, renderCharSkillBox, measureCharSkillBox, drawRecessedInfoTray } from "../utils/charSkillCard.js";
import { openPayosTopUpFlow } from "../utils/payosModal.js";
import { getItemRarityTier, ensureRarityCardTexture, preloadRarityBadges, createRarityBadgeImage } from "../utils/rarityCard.js";
import { fetchMyVipStatus } from "../utils/vipBadge.js";
import { applyShopVipDiscount } from "../shared/vipTiers.js";
import { avatarImagePath, AVATAR_TOTAL } from "../utils/avatarBadge.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../utils/creamPanel.js";
import { createCardSelectionGlow, createOrbitingBorderGlow } from "../utils/selectionGlow.js";
import { createGlassCornerRibbon } from "../utils/glassRibbon.js";
import { getCharacterDisplayName, getCharacterSkinName } from "../shared/characterCatalog.js";

// src/scenes/ShopScene.js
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

        // ── Dữ liệu sở hữu ──
        this.ownedCharacters = [];  // { character_id, ... }
        this.ownedSkins      = [];  // { skin_id, ... }
        this.ownedBgIds      = [];
        this.ownedAvatarIds  = [1];
        this.activeAvatarId  = 1;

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
        this.load.image("shop-bg",    "assets/ui/nen_chung.png");
        this.load.image("out",        "assets/ui/shared/return.png");
        this.load.image("coin",       "assets/ui/shared/coin.png");
        this.load.image("card_item1", "assets/ui/shared/item_card2.png");
        this.load.image("use_badge",  "assets/ui/shared/use.png?v=2");
        this.load.image("own_badge",  "assets/ui/shared/own.png?v=2");
        this.load.image("default_bg", "assets/ui/bg/0-ngocphumedia_0.png");
        preloadRarityBadges(this);
    }

    async create() {
        const { width, height } = this.scale;
        setupClickSound(this);

        EcoinManager.init(this);
        this.playerData = getPlayerData(this) || {};
        this.playerUserId = this.playerData?.user_id || this.playerData?.user?.id || null;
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

        this._setupDrag(rightCX, RIGHT_W);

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

    // ═══════════════════════════════════════════════════════════════
    //  LOAD DATA
    // ═══════════════════════════════════════════════════════════════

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

        for (const { charName, skinNum } of uniqueSprites) {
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
        // Chỉ giữ đúng 35 avatar bộ mới (assets/resources/Avatar/PNG/avatar_01..35.png)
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

    // ═══════════════════════════════════════════════════════════════
    //  HELPERS — ownership / status
    // ═══════════════════════════════════════════════════════════════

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

    // ═══════════════════════════════════════════════════════════════
    //  ECOIN HEADER
    // ═══════════════════════════════════════════════════════════════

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

    // ═══════════════════════════════════════════════════════════════
    //  LEFT PANEL — Preview + Actions
    // ═══════════════════════════════════════════════════════════════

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
    }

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
    }


    // ═══════════════════════════════════════════════════════════════
    //  TABS
    // ═══════════════════════════════════════════════════════════════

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
    }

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
    }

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

    // ═══════════════════════════════════════════════════════════════
    //  RIGHT PANEL — Item Grid
    // ═══════════════════════════════════════════════════════════════

    renderRightPanel() {
        let oldGridX = null;
        if (this._gridContainer) { 
            oldGridX = this._gridContainer.x;
            this._gridContainer.destroy(); 
            this._gridContainer = null; 
        }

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

        if (oldGridX !== null) {
            this._gridContainer.x = Phaser.Math.Clamp(oldGridX, this._maxX, this._minX);
        } else {
            this._gridContainer.x = gridStartX;
        }

        const maskShape = push(this.make.graphics());
        maskShape.fillRoundedRect(
            rightCX - RIGHT_W / 2 + 20,
            top + 6,
            RIGHT_W - 36,
            GRID_H - 6,
            12
        );
        this._gridContainer.setMask(maskShape.createGeometryMask());
        this._setupDrag(rightCX, RIGHT_W, top, GRID_H);
    }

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
    }

    // ═══════════════════════════════════════════════════════════════
    //  ITEM CARD
    // ═══════════════════════════════════════════════════════════════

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
        const maxChars = 12;
        const displayLabel = rawLabel.length > maxChars ? rawLabel.substring(0, maxChars) + "..." : rawLabel;
        const fontSize = Math.max(12.5, Math.min(16.5, Math.round(w * 0.13)));
        const nameTxt = this.add.text(w / 2, HDR_H / 2, displayLabel, {
            fontFamily: "Signika", fontSize: fontSize + "px",
            color: "#ffffff", fontStyle: "bold",
            stroke: "#0b0a2bff", strokeThickness: 3,
            align: "center",
        }).setOrigin(0.5);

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
            imgObj = this.add.image(w / 2, imgCenterY, item.imgKey).setOrigin(0.5);
            if (item.type === "background") {
                imgObj.setScale(Math.min((w - 10) / imgObj.width, (imgAreaH - 8) / imgObj.height));
            } else if (item.type === "avatar") {
                const sz = Math.min(w - 28, imgAreaH - 22, 92);
                imgObj.setDisplaySize(sz, sz);
            } else {
                imgObj.setScale(Math.min((w - 28) / imgObj.width, (imgAreaH - 20) / imgObj.height) * 1.3);
            }
        } else {
            imgObj = this.add.text(w / 2, imgCenterY,
                item.type === "background" ? "🖼" : "🎭",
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
        container.on("pointerup",   async () => {
            if (this._wasDragged) return;
            // Check card có nằm trong visible area không
            const worldX = container.parentContainer ? container.parentContainer.x + container.x : container.x;
            const { rightCX, RIGHT_W } = this._layout;
            const visLeft  = rightCX - RIGHT_W / 2 + 10;
            const visRight = rightCX + RIGHT_W / 2 - 10;
            if (worldX + w < visLeft || worldX > visRight) return;

            this.selectedItem = item;
            if (item.type === "skin" && item.charName) {
                await this._loadSkinSprites(item.charName, item.skinNum);
            }
            this.buildLeftPanel();
            this.renderRightPanel();
        });

        return container;
    }

    /**
     * Vẽ dải giá đáy thẻ Cửa Hàng bằng Canvas2D 2x (xóa hoàn toàn vệt sọc chéo WebGL,
     * chuyển sắc kem ngà → cát ấm, viền sáng trắng đỉnh, chữ ánh bạc nổi khối 3D).
     */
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
    }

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
    }

    // ═══════════════════════════════════════════════════════════════
    //  ACTIONS — Buy / Equip
    // ═══════════════════════════════════════════════════════════════

    _isItemOwned(item) {
        if (!item) return false;
        if (item.type === "character") return this._isCharOwned(item.id);
        if (item.type === "skin") return !!item.isOwned;
        if (item.type === "background") return this._isBgOwned(item.id);
        if (item.type === "avatar") return this._isAvatarOwned(item.id);
        return false;
    }

    _isItemActive(item) {
        if (!item) return false;
        if (item.type === "character") return this._isCharActive(item.id);
        if (item.type === "skin") return !!item.isActive;
        if (item.type === "background") return this._isBgActive(item.id);
        if (item.type === "avatar") return this._isAvatarActive(item.id);
        return false;
    }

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
        }
    }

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
        }
    }

    // ═══════════════════════════════════════════════════════════════
    //  DISPLAY NAME HELPERS
    // ═══════════════════════════════════════════════════════════════

    _getDisplayName(name) {
        return getCharacterDisplayName(name);
    }

    // ═══════════════════════════════════════════════════════════════
    //  DRAG SCROLL
    // ═══════════════════════════════════════════════════════════════

    _setupDrag(rightCX, RIGHT_W, top, gridH) {
        this.input.off("pointerdown", this._onPDown, this);
        this.input.off("pointermove", this._onPMove, this);
        this.input.off("pointerup",   this._onPUp,   this);
        this.input.off("pointerout",  this._onPOut,  this);

        const panelLeft  = rightCX - RIGHT_W / 2;
        const panelRight = rightCX + RIGHT_W / 2;

        this._onPDown = (p) => {
            // Reset wasDragged khi bắt đầu bất kỳ click mới nào
            this._wasDragged = false;
            if (p.x > panelLeft && p.x < panelRight) {
                this._isDragging = true; this._dragX = p.x;
                this._dragMoved = false; this._velocityX = 0;
            }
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
        this._onPUp  = () => { 
            this._isDragging = false;
            this.time.delayedCall(50, () => { this._wasDragged = false; });
        };
        this._onPOut = () => { this._isDragging = false; };

        this.input.on("pointerdown", this._onPDown, this);
        this.input.on("pointermove", this._onPMove, this);
        this.input.on("pointerup",   this._onPUp,   this);
        this.input.on("pointerout",  this._onPOut,  this);
    }

    // ═══════════════════════════════════════════════════════════════
    //  UI COMPONENTS
    // ═══════════════════════════════════════════════════════════════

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
    }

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
    }

    // ═══════════════════════════════════════════════════════════════
    //  STYLED PANEL — đồng bộ với BagScene
    // ═══════════════════════════════════════════════════════════════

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
}
