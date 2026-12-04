import EcoinManager from "../server/utils/ecoinManager.js";
import { getPlayerData, setPlayerData } from "../server/utils/playerData.js";
import { SERVER_URL } from "../config.js";
import { setupClickSound, playTabSound, playOutSound, playBuySound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { loadCharSkills, findCharSkill, renderCharSkillBox, measureCharSkillBox, drawRecessedInfoTray } from "../utils/charSkillCard.js";
import { openPayosTopUpFlow } from "../utils/payosModal.js";
import { getItemRarityTier, ensureRarityCardTexture } from "../utils/rarityCard.js";
import { avatarImagePath, AVATAR_TOTAL } from "../utils/avatarBadge.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle } from "../utils/creamPanel.js";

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
        this.load.image("use_badge",  "assets/ui/shared/use.png");
        this.load.image("own_badge",  "assets/ui/shared/own.png");
        this.load.image("default_bg", "assets/ui/bg/0-ngocphumedia_0.png");
    }

    async create() {
        const { width, height } = this.scale;
        setupClickSound(this);

        EcoinManager.init(this);
        this.playerData = getPlayerData(this) || {};
        this.playerUserId = this.playerData?.user_id || this.playerData?.user?.id || null;
        this.playerEcoin = EcoinManager.get(this);
        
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
        const PAD = 22;

        // ── Khung preview — phong cách BagScene ──────────────────
        const PREVIEW_W = LEFT_W - PAD * 2;
        const PREVIEW_H = Math.round(PANEL_H * 0.52);
        const PREVIEW_X = leftCX - PREVIEW_W / 2;
        const PREVIEW_Y = top + PAD;
        const r = 16;

        const prevG = push(this.add.graphics().setDepth(4));

        // Bóng mờ
        prevG.fillStyle(0x000000, 0.18);
        prevG.fillRoundedRect(PREVIEW_X + 4, PREVIEW_Y + 6, PREVIEW_W, PREVIEW_H, r + 2);

        // Viền ngoài gradient trắng → xanh nhạt
        const borderThick = 1.5;
        const bx = PREVIEW_X - borderThick, by = PREVIEW_Y - borderThick;
        const bw = PREVIEW_W + borderThick * 2, bh = PREVIEW_H + borderThick * 2;
        const br = r + borderThick;
        prevG.fillGradientStyle(0xffffff, 0xebfcff, 0xffffff, 0xebfcff, 1);
        prevG.fillRoundedRect(bx, by, bw, bh, br);
        prevG.lineStyle(1.5, 0xebfcff, 0.55);
        prevG.strokeRoundedRect(bx + 2, by + 2, bw - 4, bh - 4, br - 1);

        // Nền mặc định từ ảnh
        if (this.textures.exists("default_bg")) {
            const defBg = push(this.add.image(leftCX, PREVIEW_Y + PREVIEW_H / 2, "default_bg").setDepth(4));
            const wRatio = PREVIEW_W / defBg.width;
            const hRatio = PREVIEW_H / defBg.height;
            defBg.setScale(Math.max(wRatio, hRatio));
            const maskDef = push(this.make.graphics());
            maskDef.fillRoundedRect(PREVIEW_X, PREVIEW_Y, PREVIEW_W, PREVIEW_H, r);
            defBg.setMask(maskDef.createGeometryMask());
        } else {
            prevG.fillGradientStyle(0x1a9fd4, 0x1a9fd4, 0x0a5e96, 0x0a5e96, 1);
            prevG.fillRoundedRect(PREVIEW_X, PREVIEW_Y, PREVIEW_W, PREVIEW_H, r);
        }

        // Gloss tam giác góc trên phải
        prevG.fillStyle(0xffffff, 0.28);
        prevG.fillTriangle(
            PREVIEW_X + PREVIEW_W * 0.45, PREVIEW_Y,
            PREVIEW_X + PREVIEW_W,        PREVIEW_Y,
            PREVIEW_X + PREVIEW_W,        PREVIEW_Y + PREVIEW_H * 0.55
        );

        // Viền trong trắng mỏng
        prevG.lineStyle(1.5, 0xffffff, 0.55);
        prevG.strokeRoundedRect(PREVIEW_X + 2, PREVIEW_Y + 2, PREVIEW_W - 4, PREVIEW_H - 4, r - 2);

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
                const avCY = PREVIEW_Y + PREVIEW_H / 2;
                const avSize = 152;
                const frameG = push(this.add.graphics().setDepth(6));
                frameG.fillStyle(0x0b1a33, 0.75);
                frameG.fillRoundedRect(leftCX - avSize / 2 - 8, avCY - avSize / 2 - 8, avSize + 16, avSize + 16, 20);
                frameG.lineStyle(3, 0xf5d77f, 0.95);
                frameG.strokeRoundedRect(leftCX - avSize / 2 - 8, avCY - avSize / 2 - 8, avSize + 16, avSize + 16, 20);
                if (this.textures.exists(avKey)) {
                    const avImg = push(this.add.image(leftCX, avCY, avKey).setDisplaySize(avSize, avSize).setDepth(7));
                    const maskShape = push(this.make.graphics({ add: false }));
                    maskShape.fillStyle(0xffffff);
                    maskShape.fillRoundedRect(leftCX - avSize / 2, avCY - avSize / 2, avSize, avSize, 14);
                    avImg.setMask(maskShape.createGeometryMask());
                }
            } else if (item.type === "background") {
                const bgKey = `bg_${item.id}`;
                if (this.textures.exists(bgKey)) {
                    const bgSprite = push(this.add.sprite(leftCX, PREVIEW_Y + PREVIEW_H / 2, bgKey));
                    const wRatio = (PREVIEW_W - 6) / bgSprite.width;
                    const hRatio = (PREVIEW_H - 6) / bgSprite.height;
                    bgSprite.setScale(Math.max(wRatio, hRatio)).setDepth(5);
                    const maskShape = push(this.make.graphics());
                    maskShape.fillRoundedRect(PREVIEW_X + 3, PREVIEW_Y + 3, PREVIEW_W - 6, PREVIEW_H - 6, 12);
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
        const padX    = 16;
        const padY    = 14;
        const innerW  = trayW - padX * 2;
        const infoCY  = infoY + trayH / 2;

        // Khay lõm 3D khắc sâu tự dãn chạm sát mép dưới đường chỉ khâu
        drawRecessedInfoTray(this, push, leftCX, infoY, trayW, trayH, 14);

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

        // Đo chiều cao các thành phần để phân bổ khoảng thở đều cả 4 cạnh (padding ~14-18px)
        const nameH  = 21;
        const pillH  = 24;
        const skillOpts = { inTray: true, fontSize: 11.2, padX: 11, padY: 7, lineSpacing: 2, gapMid: 7 };
        const skillH = skill ? measureCharSkillBox(this, innerW, skill, skillOpts) : 0;
        const btnW   = 198;
        const btnH   = skill ? 36 : 40;

        const availH = trayH - padY * 2;
        const contentH = nameH + pillH + (skillH > 0 ? skillH : 34) + btnH;
        const gapCount = 3;
        const gap = Math.max(6, Math.min(12, Math.floor((availH - contentH) / gapCount)));
        const totalBlockH = contentH + gap * gapCount;

        let cy = Math.max(infoY + padY, infoY + (trayH - totalBlockH) / 2);

        // 1) Tên nhân vật — nâu sẫm đặc (#5a3708) sắc nét, không bóng sáng/viền mờ
        push(this.add.text(leftCX, cy, displayName, {
            fontFamily: "Signika", fontSize: "18.5px", color: "#5a3708", fontStyle: "bold",
        }).setOrigin(0.5, 0).setDepth(5));
        cy += nameH + gap;

        // 2) Viên thuốc lõm chứa giá tiền / trạng thái (đồng bộ badge Trang phục: Sơ cấp)
        const drawPricePill = (pw) => {
            const px = leftCX - pw / 2;
            const py = cy;
            const pg = push(this.add.graphics().setDepth(5));
            pg.fillStyle(0xffffff, 0.48);
            pg.fillRoundedRect(px, py + 1, pw, pillH, pillH / 2);
            pg.fillStyle(0xc9a360, 1);
            pg.fillRoundedRect(px, py, pw, pillH, pillH / 2);
            pg.fillStyle(0x5f3a0a, 0.22);
            pg.fillRoundedRect(px + 2, py + 1, pw - 4, 4, pillH / 2);
            pg.lineStyle(1, 0x997030, 0.85);
            pg.strokeRoundedRect(px, py, pw, pillH, pillH / 2);
        };

        const pillCY = cy + pillH / 2;
        if (!isOwned && price > 0) {
            const priceStr = this._formatMoney(price);
            const iconSize = 18;
            const priceTxt = push(this.add.text(0, pillCY, priceStr, {
                fontFamily: "Signika", fontSize: "14.5px", color: "#fff0a6", fontStyle: "bold",
                stroke: "#5a3000", strokeThickness: 2.5,
            }).setOrigin(0, 0.5).setDepth(6));
            const innerContentW = iconSize + 6 + priceTxt.width;
            const pillW = Math.min(innerW, Math.max(126, innerContentW + 28));
            drawPricePill(pillW);
            const startX = leftCX - innerContentW / 2;
            push(this.add.image(startX + iconSize / 2, pillCY, "coin")
                .setDisplaySize(iconSize, iconSize).setDepth(6));
            priceTxt.setX(startX + iconSize + 6);
        } else if (!isOwned && price === 0) {
            const freeTxt = push(this.add.text(leftCX, pillCY, "✦  Miễn phí", {
                fontFamily: "Signika", fontSize: "13px", color: "#14532d", fontStyle: "bold",
            }).setOrigin(0.5).setDepth(6));
            drawPricePill(Math.min(innerW, Math.max(120, freeTxt.width + 28)));
        } else {
            const stTxt = push(this.add.text(leftCX, pillCY,
                `✦  ${isActive ? "Đang sử dụng" : "Đã sở hữu"}`, {
                fontFamily: "Signika", fontSize: "12.5px", fontStyle: "bold",
                color: isActive ? "#14532d" : "#5a3708",
            }).setOrigin(0.5).setDepth(6));
            drawPricePill(Math.min(innerW, Math.max(134, stTxt.width + 28)));
        }
        cy += pillH + gap;

        // 3) Khung kỹ năng kem nhạt (#f5e6c8, bo góc 12px) hoặc mô tả
        if (skill) {
            const boxH = renderCharSkillBox(this, push, leftCX, cy, innerW, skill, skillOpts);
            cy += boxH + gap;
        } else {
            const descLabel = item.type === "avatar"
                ? "Ảnh đại diện hiển thị trên hồ sơ & bảng xếp hạng."
                : "Phông nền sân khấu nhân vật trong phòng chờ & tủ đồ.";
            push(this.add.text(leftCX, cy + 4, descLabel, {
                fontFamily: "Signika", fontSize: "12.5px", color: "#5a3708", fontStyle: "bold",
                align: "center", lineSpacing: 3, wordWrap: { width: innerW - 12 },
            }).setOrigin(0.5, 0).setDepth(5));
            cy += 34 + gap;
        }

        // 4) Nút Candy Pill có khoảng thở đều so với mép dưới khay
        const btnBY = Math.min(infoBot - padY - btnH / 2, cy + btnH / 2);
        this._buildShopPillBtn(push, leftCX, btnBY, btnW, btnH, item, isOwned, isActive, price);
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
        const SKIN_LABELS = { 1: "Sơ cấp", 2: "Trung cấp", 3: "Cao cấp" };

        for (const skin of this.allShopSkins) {
            // Bỏ qua skin mặc định (is_default = 1) — đó là skin gốc của nhân vật
            if (skin.is_default) continue;
            const charName = skin.character_name;
            const skinNum = skin.skin_number;
            const frameKey = `shop_${charName}_${skinNum}_idle_000`;
            const isOwnedChar = this._isCharOwned(skin.character_id);
            // Skin mặc định sở hữu nếu đã có nhân vật
            const isOwnedSkin = skin.is_default
                ? isOwnedChar
                : this.ownedSkins.some(s => Number(s.skin_id) === Number(skin.skin_id));

            items.push({
                id: skin.skin_id,
                type: "skin",
                charName,
                name: charName,
                skinNum,
                description: `${SKIN_LABELS[skinNum] || `Skin ${skinNum}`} — ${this._getDisplayName(charName)}`,
                price: skin.price || 0,
                imgKey: frameKey,
                isOwned: isOwnedSkin,
                isActive: false,
                charId: skin.character_id,
                skinId: skin.skin_id,
                label: `${SKIN_LABELS[skinNum] || `Skin ${skinNum}`}`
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
        const cardTexKey = ensureRarityCardTexture(this, rarityTier, w, h);
        const cardBg = this.add.image(w / 2, h / 2, cardTexKey).setDisplaySize(w, h);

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

        // ── Badge ribbon "Đang dùng" / "Đã sở hữu" ───────────────
        let badgeObj = null;
        if (item.isActive) {
            const size = w * 0.6;
            const ribbon = this.add.image(-3.5, -3.5, "use_badge").setOrigin(0, 0).setDisplaySize(size, size);
            badgeObj = this.add.container(0, 0, [ribbon]);
        } else if (item.isOwned) {
            const size = w * 0.6;
            const ribbon = this.add.image(-3.5, -3.5, "own_badge").setOrigin(0, 0).setDisplaySize(size, size);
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

        // ── Giá (chỉ khi chưa sở hữu — dải đáy full-width + icon Ecoin lớn + format K/M) ──
        let priceObj = null;
        const price = item.price || 0;
        if (!item.isOwned) {
            const barH = 30;
            const barX = 2;
            const barW = w - 4;
            const barY = h - barH - 2;
            const botR = Math.max(6, r - 2);

            const tagG = this.add.graphics();
            // Dải chân thẻ kem ấm chuyển sắc mềm giống mẫu
            tagG.fillGradientStyle(0xfcf6e8, 0xfcf6e8, 0xe0c496, 0xe0c496, 0.96);
            tagG.fillRoundedRect(barX, barY, barW, barH, { tl: 0, tr: 0, bl: botR, br: botR });
            // Đường kẻ phân cách mảnh trên dải chân
            tagG.lineStyle(1, 0xc7a872, 0.55);
            tagG.lineBetween(barX + 1, barY, barX + barW - 1, barY);

            if (price === 0) {
                const tagTxt = this.add.text(w / 2, barY + barH / 2, "MIỄN PHÍ", {
                    fontFamily: "Signika", fontSize: "13.5px", color: "#4ade80", fontStyle: "bold",
                    stroke: "#14532d", strokeThickness: 3,
                }).setOrigin(0.5);
                priceObj = this.add.container(0, 0, [tagG, tagTxt]);
            } else {
                const priceStr = this._formatCompactMoney(price);
                const iconSz = 36;
                const coinX  = iconSz / 2 + 5;
                const coinY  = barY + barH / 2 - 4; // nhô nhẹ trên mép dải đáy nổi khối 3D

                // Bóng mềm nhỏ ngay dưới đồng Ecoin xanh
                tagG.fillStyle(0x5a3a10, 0.28);
                tagG.fillEllipse(coinX, coinY + iconSz * 0.44, iconSz * 0.72, 6);

                const ci = this.add.image(coinX, coinY, "coin").setDisplaySize(iconSz, iconSz);
                const textCX = (coinX + iconSz / 2 + barX + barW - 4) / 2;
                const pt = this.add.text(textCX, barY + barH / 2 + 1, priceStr, {
                    fontFamily: "Signika",
                    fontSize: priceStr.length >= 5 ? "15.5px" : "17px",
                    color: "#ffffff",
                    fontStyle: "bold",
                    stroke: "#343b42",
                    strokeThickness: 4,
                    shadow: { offsetX: 0, offsetY: 1.5, color: "rgba(0,0,0,0.45)", blur: 1, fill: true },
                }).setOrigin(0.5);

                priceObj = this.add.container(0, 0, [tagG, ci, pt]);
            }
        }

        // Selected: viền trắng + xanh dương pha nhau, mỏng
        const selOverlay = this.add.graphics();
        if (isSelected) {
            selOverlay.lineStyle(1.5, 0xc49856, 0.9);
            selOverlay.strokeRoundedRect(0, 0, w, h, r);
            selOverlay.lineStyle(1, 0xc49856, 0.5);
            selOverlay.strokeRoundedRect(1.5, 1.5, w - 3, h - 3, r - 1);
        }

        const children = [cardBg, nameTxt, selOverlay];
        if (imgObj)   children.push(imgObj);
        if (priceObj) children.push(priceObj);
        if (badgeObj) children.push(badgeObj);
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
                this.showToast("✅ Đã trang bị nhân vật!");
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
                this.showToast("✅ Đã trang bị trang phục!");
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
                this.showToast("✅ Đã áp dụng phông nền!");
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
                    this.showToast(`✅ ${json.message || "Đã đổi avatar!"}`);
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
        const MAP = {
            "Dark_Oracle": "Tiên Tri Bóng Tối",
            "Forest_Ranger": "Kiểm Lâm Cổ Đại",
            "Golem": "Người Đá Golem",
            "Minotaur": "Bò Thần Minotaur",
            "Necromancer_of_the_Shadow": "Pháp Sư Bóng Tối",
            "Reaper_Man": "Thần Chết",
            "Zombie_Villager": "Xác Sống",
        };
        return MAP[name] || name?.replace(/_/g, " ") || "???";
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
