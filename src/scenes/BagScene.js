import { getPlayerData, setPlayerData } from "../server/utils/playerData.js";
import { SERVER_URL } from "../config.js";
import { setupClickSound, playTabSound, playOutSound, playUseSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { loadCharSkills, findCharSkill, renderCharSkillBox, measureCharSkillBox, drawRecessedInfoTray, preloadCharacterSkillIcons } from "../utils/charSkillCard.js";
import { getItemRarityTier, ensureRarityCardTexture, preloadRarityBadges, createRarityBadgeImage } from "../utils/rarityCard.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../utils/creamPanel.js";
import { createCardSelectionGlow } from "../utils/selectionGlow.js";
import { createGlassCornerRibbon } from "../utils/glassRibbon.js";
import { getCharacterDisplayName, getCharacterSkinName } from "../shared/characterCatalog.js";
import { createJellyBadge } from "../utils/jellyBadge.js";
import { WING_CATALOG } from "../shared/wingCatalog.js";
import { preloadWingAnimation } from "../utils/wingAnimation.js";
import { fetchPlayerWings } from "../utils/playerWings.js";

import { BagPanelsRendererMethods } from "./bag/BagPanelsRenderer.js";

export default class BagScene extends Phaser.Scene {
    constructor() {
        super("BagScene");

        // Dữ liệu người chơi
        this.playerData   = null;
        this.playerUserId = null;

        // Tab đang active: "character" | "skin" | "background"
        this.activeTab = "character";

        // Dữ liệu từ server
        this.myCharacters  = [];   // { character_id, name, active_skin_id, active_skin_number, is_active_character, ... }
        this.mySkins       = [];   // { skin_id, skin_number, is_active, ... }
        this.myBackgrounds = [];   // tương lai
        this.myWings = [];
        this.activeWingId = 0;
        this.selectedWingId = 0;

        // Character đang preview bên trái
        this.selectedCharId    = null;
        this.selectedSkinId    = null;
        this.selectedSkinNum   = null;
        this.selectedBgId      = null;

        // Objects cần xóa khi đổi tab / reload
        this._rightObjs     = [];
        this._previewObjs   = [];
        this._tabBtnObjs    = [];

        // Drag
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
        preloadWingAnimation(this);
        this.load.image("bag-bg",    "assets/scenes/bg_common_frame.png");
        this.load.image("out",       "assets/ui/shared/return.png");
        this.load.image("card_item1","assets/ui/shared/item_card2.png");
        this.load.image("default_bg", "assets/ui/backgrounds/bg_00.png");
        preloadRarityBadges(this);
    }

    async create() {
        const { width, height } = this.scale;
        setupClickSound(this);

        this.playerData = getPlayerData(this) || {};
        this.playerUserId = this.playerData?.user_id || this.playerData?.user?.id || null;

        const bg = this.add.image(width / 2, height / 2, "bag-bg");
        bg.setScale(Math.max(width / bg.width, height / bg.height));

        this._buildStarfield(width, height);

        // ── Loading overlay: hiện ngay để che khoảng trống khi fetch data ──
        const loading = createLoadingOverlay(this);

        const [, skills] = await Promise.all([this.loadAllAssets(), loadCharSkills(), this.loadOwnedWings()]);
        this._charSkills = skills;

        loading.destroy();

        // ── Layout ───────────────────────────────────────────────────
        const TAB_H   = 46;
        const PANEL_Y = 110;
        const PANEL_H = height - PANEL_Y - 40;
        const GAP     = 16;
        const LEFT_W  = 340;
        const RIGHT_W = width - LEFT_W - GAP - 40;
        const START_X = 20;

        const leftCX  = START_X + LEFT_W / 2;
        const rightCX = START_X + LEFT_W + GAP + RIGHT_W / 2;
        const panelY  = PANEL_Y + PANEL_H / 2;

        this._layout = { leftCX, rightCX, panelY, LEFT_W, RIGHT_W, PANEL_H, GAP, PANEL_Y, TAB_H };

        // ── Header: Back + "TÚI ĐỒ" ─────────────────────────────────
        const backBtn = this.add.image(48, 48, "out").setScale(1).setDepth(200).setInteractive({ cursor: "pointer" });
        backBtn.on("pointerdown", () => {
            playOutSound(this);
            this.tweens.add({ targets: backBtn, scale: 0.7, duration: 80, yoyo: true });
            this.time.delayedCall(160, () => {
                this.cameras.main.fadeOut(200);
                this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("LobbyScene"));
            });
        });
        this.add.text(105, 55, "TÚI ĐỒ", {
            fontFamily: "Signika", fontSize: "32px", color: "#ffffff", fontStyle: "bold",
            stroke: "#003388", strokeThickness: 6,
            shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
        }).setOrigin(0, 0.5).setPadding(8, 6, 8, 6).setDepth(200);
        [[230, 30], [310, 22], [355, 38]].forEach(([sx, sy]) => {
            this.add.text(sx, sy, "✦", { fontSize: "14px", color: "#ffffff" }).setOrigin(0.5).setAlpha(0.6);
        });

        // const backBtn = this.add.image(48, 48, "back").setScale(1).setInteractive({ cursor: "pointer" });
        //     backBtn.on("pointerdown", () => {
        //     this.tweens.add({ targets: backBtn, scale: 0.6, duration: 80, yoyo: true });
        //     this.time.delayedCall(160, () => this.scene.start("LobbyScene"));
        // });
        // this.add.text(105, 55, "ĐẤU TRƯỜNG", {
        // fontFamily: "Signika", fontSize: "32px", color: "#ffffff", fontStyle: "bold",
        // stroke: "#003388", strokeThickness: 6,
        // shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
        // }).setOrigin(0, 0.5).setPadding(7, 5, 7, 5);

        // ── 2 Panel chính ────────────────────────────────────────────
        this.createStyledPanel(leftCX,  panelY, LEFT_W,  PANEL_H, 18);
        this.createStyledPanel(rightCX, panelY, RIGHT_W, PANEL_H, 18);

        // ── Tabs phía trên panel phải ────────────────────────────────
        this.buildTabs();

        // ── Nội dung ─────────────────────────────────────────────────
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

    _buildStarfield(width, height) {
        for (let i = 0; i < 22; i++) {
            const x  = Phaser.Math.Between(0, width);
            const y  = Phaser.Math.Between(0, height * 0.55);
            const sz = Phaser.Math.FloatBetween(1, 2.5);
            const g  = this.add.graphics();
            g.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.2, 0.65));
            g.fillCircle(x, y, sz);
            this.tweens.add({ targets: g, alpha: { from: g.alpha, to: 0.04 },
                duration: Phaser.Math.Between(900, 2200), yoyo: true, repeat: -1,
                delay: Phaser.Math.Between(0, 1800), ease: "Sine.easeInOut" });
        }
    }

    async loadOwnedWings() {
        this.myWings = [];
        this.activeWingId = Number(this.playerData?.user?.active_wing_id || 0);
        this.selectedWingId = 0;
        this._wingLoadError = false;
        if (!this.playerUserId) return;
        try {
            const data = await fetchPlayerWings(this.playerUserId);
            const owned = new Set(data.owned_ids.map(Number));
            this.myWings = WING_CATALOG.filter(wing => owned.has(wing.id));
            this.activeWingId = Number(data.active_wing_id || 0);
            this.selectedWingId = this.activeWingId || this.myWings[0]?.id || 0;
            if (this.playerData?.user && this.playerData.user.active_wing_id !== this.activeWingId) {
                this.playerData.user.active_wing_id = this.activeWingId;
                setPlayerData(this, this.playerData);
            }
        } catch (error) {
            this._wingLoadError = true;
            console.warn("Failed to load wings", error);
        }
    }

    async loadAllAssets() {
        if (!this.playerUserId) return;

        // ── 1. Tải danh sách nhân vật sở hữu ─────────────────────
        try {
            const charRes = await fetch(`${SERVER_URL}/users/${this.playerUserId}/characters/bag`);
            const charJson = await charRes.json();
            this.myCharacters = charJson.data || [];
            console.log("myCharacters từ server:", JSON.stringify(this.myCharacters, null, 2));
        } catch (e) {
            console.warn("Failed to load characters", e);
            return;
        }

        if (this.myCharacters.length === 0) return;

        // ── 2. Xác định nhân vật active ──────────────────────────
        const activeChar =
            this.myCharacters.find(c => Number(c.is_active_character) === 1) ||
            this.myCharacters[0];

        this.selectedCharId = activeChar.character_id;
        this.selectedSkinNum = activeChar.active_skin_number || 1;
        this.selectedSkinId = activeChar.active_skin_id || null;

        // ── 3. Tải sprite frames cho TẤT CẢ nhân vật (skin active) ──
        //    + Tải thêm tất cả skin 1,2,3 cho nhân vật đang chọn
        await this._loadCharacterSprites();

        // ── 4. Tạo animations ────────────────────────────────────
        this._createAllBagAnimations();
        // ── 5. Tải backgrounds ────────────────────────────────────
        try {
            const bgRes = await fetch(`${SERVER_URL}/users/${this.playerUserId}/backgrounds/bag`);
            const bgJson = await bgRes.json();
            this.myBackgrounds = bgJson.data || [];
        } catch (e) {
            console.warn("Failed to load backgrounds", e);
        }

        const activeBgId = this.playerData?.user?.active_bg_id || this.playerData?.active_bg_id || null;
        if (activeBgId) {
            this.selectedBgId = activeBgId;
        } else if (this.myBackgrounds.length > 0) {
            this.selectedBgId = this.myBackgrounds[0].background_id || this.myBackgrounds[0].id;
        }

        let needsBgLoad = false;
        for (const bg of this.myBackgrounds) {
            const imgKey = `bg_${bg.background_id || bg.id}`;
            if (!this.textures.exists(imgKey) && bg.image_path) {
                this.load.image(imgKey, bg.image_path);
                needsBgLoad = true;
            }
        }
        if (needsBgLoad) {
            this.load.on('loaderror', () => {});
            await new Promise(resolve => {
                this.load.once("complete", resolve);
                this.load.start();
            });
        }
    }

    /**
     * Tải sprite idle frames cho tất cả nhân vật (skin active)
     * và TẤT CẢ skin (1-3) của nhân vật đang chọn
     */

    async _loadCharacterSprites() {
        const toLoad = [];

        for (const char of this.myCharacters) {
            const charName = char.name;
            if (!charName) continue;

            const skinsToLoad = new Set();
            skinsToLoad.add(1); // luôn load skin 1 cho mọi nhân vật
            skinsToLoad.add(char.active_skin_number || 1);

            if (Number(char.character_id) === Number(this.selectedCharId)) {
                skinsToLoad.add(2);
                skinsToLoad.add(3);
            }

            for (const skinNum of skinsToLoad) {
                for (let i = 0; i < 18; i++) {
                    const num      = String(i).padStart(3, "0");
                    const frameKey = `bag_${charName}_${skinNum}_idle_${num}`;
                    if (!this.textures.exists(frameKey)) {
                        toLoad.push({
                            key:  frameKey,
                            path: `assets/characters/${charName}/${charName}_${skinNum}/PNG/PNG Sequences/Idle/0_${charName}_Idle_${num}.png`
                        });
                    }
                }
            }
        }

        if (!toLoad.length) return;

        await new Promise(resolve => {
            let done = 0;
            const total = toLoad.length;
            const tick = () => { if (++done >= total) resolve(); };
            this.load.on("filecomplete", tick);
            this.load.on("loaderror", (file) => {
                console.warn("Load lỗi:", file.key, file.src);
                tick();
            });
            toLoad.forEach(({ key, path }) => this.load.image(key, path));
            this.load.start();
        });
    }

    /**
     * Tạo tất cả animation idle cho các nhân vật + skin đã load
     */

    _createAllBagAnimations() {
        for (const char of this.myCharacters) {
            const charName = char.name;
            if (!charName) continue;

            const skinsToCreate = new Set();
            skinsToCreate.add(1); // luôn tạo anim skin 1
            skinsToCreate.add(char.active_skin_number || 1);

            if (Number(char.character_id) === Number(this.selectedCharId)) {
                for (let s = 1; s <= 3; s++) skinsToCreate.add(s);
            }

            for (const skinNum of skinsToCreate) {
                const animKey = `bag_${charName}_${skinNum}_idle`;
                if (this.anims.exists(animKey)) continue;

                // Kiểm tra frame đầu tiên tồn tại
                const firstFrame = `bag_${charName}_${skinNum}_idle_000`;
                if (!this.textures.exists(firstFrame)) continue;

                const frames = [];
                for (let i = 0; i < 18; i++) {
                    const num = String(i).padStart(3, "0");
                    const key = `bag_${charName}_${skinNum}_idle_${num}`;
                    if (this.textures.exists(key)) {
                        frames.push({ key });
                    }
                }

                if (frames.length > 0) {
                    this.anims.create({
                        key: animKey,
                        frames,
                        frameRate: 10,
                        repeat: -1
                    });
                }
            }
        }
    }
}

Object.assign(
  BagScene.prototype,
  BagPanelsRendererMethods
);
