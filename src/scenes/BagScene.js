import { getPlayerData, setPlayerData } from "../server/utils/playerData.js";
import { SERVER_URL } from "../config.js";
import { setupClickSound, playTabSound, playOutSound, playUseSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { loadCharSkills, findCharSkill, renderCharSkillBox, measureCharSkillBox, drawRecessedInfoTray } from "../utils/charSkillCard.js";
import { getItemRarityTier, ensureRarityCardTexture, preloadRarityBadges, createRarityBadgeImage } from "../utils/rarityCard.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../utils/creamPanel.js";
import { createCardSelectionGlow } from "../utils/selectionGlow.js";
import { createGlassCornerRibbon } from "../utils/glassRibbon.js";
import { getCharacterDisplayName, getCharacterSkinName } from "../shared/characterCatalog.js";
import { createJellyBadge } from "../utils/jellyBadge.js";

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
        this.load.image("bag-bg",    "assets/ui/nen_chung.png");
        this.load.image("out",       "assets/ui/shared/return.png");
        this.load.image("card_item1","assets/ui/shared/item_card2.png");
        this.load.image("use_badge",  "assets/ui/shared/use.png?v=2");
        this.load.image("own_badge",  "assets/ui/shared/own.png?v=2");
        this.load.image("default_bg", "assets/ui/bg/0-ngocphumedia_0.png");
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

        const [, skills] = await Promise.all([this.loadAllAssets(), loadCharSkills()]);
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

    // ═══════════════════════════════════════════════════════════════
    //  LOAD DATA + ASSETS
    // ═══════════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════════
    //  PANEL TRÁI — Preview nhân vật + tên
    // ═══════════════════════════════════════════════════════════════
    buildLeftPanel() {
        const { leftCX, panelY, LEFT_W, PANEL_H, PANEL_Y } = this._layout;
        this._previewObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
        this._previewObjs = [];
        const push = o => { this._previewObjs.push(o); return o; };

        const top     = PANEL_Y || (panelY - PANEL_H / 2);
        const PAD     = 16;

        // ── Khung preview — căn thẳng hàng tuyệt đối với khay thông tin & viền sọc trắng-xanh 3D ──
        const PREVIEW_W = LEFT_W - PAD * 2;
        const PREVIEW_H = Math.round(PANEL_H * 0.52);
        const PREVIEW_X = Math.round(leftCX - PREVIEW_W / 2);
        const PREVIEW_Y = Math.round(top + PAD);
        const r = 16;
        const bw = 5.2;
        const innerPad = Math.floor(bw - 0.5);
        const innerR = Math.max(7, Math.round(r - bw * 0.72));

        // Nền mặc định bên trong khung sân khấu
        if (this.textures.exists("default_bg")) {
            const defBg = push(this.add.image(leftCX, PREVIEW_Y + PREVIEW_H / 2, "default_bg").setDepth(4));
            defBg.setScale(Math.max((PREVIEW_W - innerPad * 2) / defBg.width, (PREVIEW_H - innerPad * 2) / defBg.height));
            const maskDef = push(this.make.graphics());
            maskDef.fillRoundedRect(PREVIEW_X + innerPad, PREVIEW_Y + innerPad, PREVIEW_W - innerPad * 2, PREVIEW_H - innerPad * 2, innerR);
            defBg.setMask(maskDef.createGeometryMask());
        } else {
            const prevG = push(this.add.graphics().setDepth(4));
            prevG.fillGradientStyle(0x1a9fd4, 0x1a9fd4, 0x0a5e96, 0x0a5e96, 1);
            prevG.fillRoundedRect(PREVIEW_X + innerPad, PREVIEW_Y + innerPad, PREVIEW_W - innerPad * 2, PREVIEW_H - innerPad * 2, innerR);
        }

        // Khung viền sọc chéo trắng–xanh 3D dạng ống bóng (đè lên mép sân khấu + đổ bóng lõm vào trong)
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

        // ── Luôn hiển thị phông nền đang dùng (hoặc đang chọn) ──────
        const activeBgId = Number(this.playerData?.user?.active_bg_id || this.playerData?.active_bg_id);
        // Tab background: dùng selectedBgId; tab khác: dùng activeBgId
        const previewBgId = (this.activeTab === "background" && this.selectedBgId)
            ? this.selectedBgId
            : (activeBgId || this.selectedBgId);

        const bgKey = `bg_${previewBgId}`;
        if (previewBgId && this.textures.exists(bgKey)) {
            const bgSprite = push(this.add.sprite(leftCX, PREVIEW_Y + PREVIEW_H / 2, bgKey));
            const wRatio = (PREVIEW_W - innerPad * 2) / bgSprite.width;
            const hRatio = (PREVIEW_H - innerPad * 2) / bgSprite.height;
            bgSprite.setScale(Math.max(wRatio, hRatio)).setDepth(5);

            const maskShape = push(this.make.graphics());
            maskShape.fillRoundedRect(PREVIEW_X + innerPad, PREVIEW_Y + innerPad, PREVIEW_W - innerPad * 2, PREVIEW_H - innerPad * 2, innerR);
            bgSprite.setMask(maskShape.createGeometryMask());
        }

        // ── Luôn đè nhân vật lên trên nền ───────────────────────────
        const currentChar = this.getCurrentCharacter();
        if (currentChar) {
            const charName = currentChar.name;
            // Dùng đúng trang phục đang trang bị của nhân vật ở cả tab Nhân vật & tab Trang phục
            const skinNum  = (this.activeTab === "skin")
                ? (this.selectedSkinNum || currentChar.active_skin_number || 1)
                : (currentChar.active_skin_number || this.selectedSkinNum || 1);
            const animKey  = `bag_${charName}_${skinNum}_idle`;
            const frame0   = `bag_${charName}_${skinNum}_idle_000`;

            if (this.textures.exists(frame0)) {
                const src = this.textures.get(frame0).getSourceImage();
                const charScale = Math.min(
                    (PREVIEW_W - 20) / src.width,
                    (PREVIEW_H - 20) / src.height
                ) * 0.92;
                const charCY = PREVIEW_Y + PREVIEW_H / 2 + 1;

                // ── AURA EFFECT ──────────────────────────────────────────
                const groundY = PREVIEW_Y + PREVIEW_H - 18;

                // ring radius dùng cho particles
                const ringRX = PREVIEW_W * 0.38, ringRY = PREVIEW_W * 0.09;



                // 4. Nhân vật chính
                const charSprite = push(this.add.sprite(leftCX, charCY, frame0));
                charSprite.setScale(charScale).setDepth(7);

                if (this.anims.exists(animKey)) {
                    charSprite.play(animKey);
                }

                // Float animation đã tắt — nhân vật đứng yên

                // 5. Ngôi sao lấp lánh ngẫu nhiên xung quanh nhân vật
                const STAR_COUNT = 12;
                const spreadX = (src.width  * charScale) * 0.85;
                const spreadY = (src.height * charScale) * 0.75;
                const starPalette = [0xffffff, 0xddbbff, 0xffddff, 0xaaddff, 0xffeeaa];

                for (let i = 0; i < STAR_COUNT; i++) {
                    const sg = push(this.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setDepth(8));
                    const col = starPalette[i % starPalette.length];
                    const sz  = Phaser.Math.Between(2, 5);

                    // vị trí ngẫu nhiên quanh nhân vật (hình ellipse)
                    const angle = Math.random() * Math.PI * 2;
                    const dist  = 0.5 + Math.random() * 0.5; // 50%–100% bán kính
                    const baseX = leftCX + Math.cos(angle) * spreadX * dist;
                    const baseY = charCY  + Math.sin(angle) * spreadY * dist;
                    sg.x = baseX; sg.y = baseY;

                    const drawStar = (size, alpha) => {
                        sg.clear();
                        sg.fillStyle(col, alpha);
                        sg.fillCircle(0, 0, size * 0.55);
                        sg.fillTriangle(0, -size * 1.7,  -size * 0.3, 0,  size * 0.3, 0);
                        sg.fillTriangle(0,  size * 1.7,  -size * 0.3, 0,  size * 0.3, 0);
                        sg.fillTriangle(-size * 1.7, 0,  0, -size * 0.3,  0, size * 0.3);
                        sg.fillTriangle( size * 1.7, 0,  0, -size * 0.3,  0, size * 0.3);
                    };
                    drawStar(sz, 0.05);

                    // lấp lánh: alpha dao động ngẫu nhiên, delay lệch nhau
                    const twinkleDur  = Phaser.Math.Between(600, 1800);
                    const twinkleDelay = Phaser.Math.Between(0, 2000);
                    const peakAlpha   = 0.5 + Math.random() * 0.5;

                    const alphaState = { v: 0.05 };
                    this.tweens.add({
                        targets: alphaState,
                        v: peakAlpha,
                        duration: twinkleDur,
                        delay: twinkleDelay,
                        yoyo: true,
                        repeat: -1,
                        ease: "Sine.easeInOut",
                        onUpdate: () => drawStar(sz, alphaState.v)
                    });

                    // drift nhẹ lên xuống / trái phải
                    this.tweens.add({
                        targets: sg,
                        x: baseX + Phaser.Math.Between(-8, 8),
                        y: baseY + Phaser.Math.Between(-10, 10),
                        duration: Phaser.Math.Between(1200, 2400),
                        delay: twinkleDelay,
                        yoyo: true, repeat: -1,
                        ease: "Sine.easeInOut"
                    });

                    // scale pulse nhẹ
                    this.tweens.add({
                        targets: sg,
                        scaleX: { from: 0.8, to: 1.4 },
                        scaleY: { from: 0.8, to: 1.4 },
                        duration: twinkleDur * 1.1,
                        delay: twinkleDelay,
                        yoyo: true, repeat: -1,
                        ease: "Sine.easeInOut"
                    });
                }

                // 7. Tia sáng dọc (energy beam) từ dưới lên
                const beamG = push(this.add.graphics().setDepth(5).setBlendMode(Phaser.BlendModes.ADD));
                const drawBeam = (alpha) => {
                    beamG.clear();
                    beamG.fillStyle(0xcc44ff, alpha);
                    beamG.fillRect(leftCX - 3, groundY - 90, 6, 90);
                    beamG.fillStyle(0xffffff, alpha * 0.5);
                    beamG.fillRect(leftCX - 1, groundY - 90, 2, 90);
                };
                drawBeam(0.18);
                this.tweens.add({ targets: { v: 0.18 }, v: 0.04, duration: 800, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
                    onUpdate: (tw) => drawBeam(tw.targets[0].v) });
            }
        }

        // ── Nội dung bên dưới preview ────────────────────────────────
        const infoY    = PREVIEW_Y + PREVIEW_H + 12;
        const infoBot  = top + PANEL_H - 18;
        const trayY    = infoY - 2;
        const trayH    = Math.max(80, infoBot - trayY);
        const trayW    = LEFT_W - 32;
        const innerW   = trayW - 12;

        // Mẫu 4 tối giản: đặt nội dung trực tiếp lên nền giấy kem (không lồng khay lõm)

        if (this.activeTab === "background") {
            const currentBg = this.myBackgrounds.find(b => Number(b.background_id || b.id) === Number(this.selectedBgId));
            const isCurrentActive = currentBg && Number(currentBg.background_id || currentBg.id) === activeBgId;
            const displayName = currentBg?.name || `Phông nền ${this.selectedBgId || ""}`;

            const blockH   = 76;
            const blockTop = Math.round(trayY + (trayH - blockH) / 2);

            const bgTitleBadge = createJellyBadge(this, {
                text: displayName,
                palette: "amber",
                height: 30,
                fontSize: 14,
                radius: 10,
                padX: 16,
                maxWidth: innerW - 8,
                x: leftCX,
                y: blockTop + 16,
                originX: 0.5,
                originY: 0.5,
                depth: 6,
            });
            push(bgTitleBadge.img);

            const dg = push(this.add.graphics().setDepth(5));
            dg.lineStyle(1.2, 0xa67f3d, 0.42);
            dg.lineBetween(leftCX - innerW / 2 + 12, blockTop + 40, leftCX + innerW / 2 - 12, blockTop + 40);

            const bgStateBadge = createJellyBadge(this, {
                text: isCurrentActive ? "Đang sử dụng" : "Đã sở hữu",
                palette: isCurrentActive ? "blue" : "green",
                height: 26,
                fontSize: 12.5,
                radius: 8.5,
                padX: 14,
                x: leftCX,
                y: blockTop + 62,
                originX: 0.5,
                originY: 0.5,
                depth: 6,
            });
            push(bgStateBadge.img);

        } else {
            const displayName = currentChar ? getCharacterDisplayName(currentChar.name) : "Chưa chọn";
            const desc = currentChar?.description || currentChar?.desc || null;
            const skill = findCharSkill(this._charSkills, currentChar?.character_id || currentChar?.id, currentChar?.name);
            const isCurrentActive = currentChar && Number(currentChar.is_active_character) === 1;
            const hasBtn = !isCurrentActive;

            const activeSkinNum = this.selectedSkinNum || currentChar?.active_skin_number || 1;
            const skinBadgeText = getCharacterSkinName(currentChar?.name, activeSkinNum);

            // Mẫu 4: Tên trái + Nhãn phải, kỹ năng phẳng sắc nét đặt thẳng trên nền kem
            const skillOpts = { flat: true, fontSize: 12, padX: 4, lineSpacing: 2.2 };
            const headerH = 26;
            const divH    = 1;
            const skillH  = skill ? measureCharSkillBox(this, innerW, skill, skillOpts) : (desc ? 38 : 0);
            const btnH    = hasBtn ? 38 : 0;
            const gap     = hasBtn ? 10 : 12;

            let totalH = headerH + 8 + divH;
            if (skillH > 0) totalH += gap + skillH;
            if (hasBtn)     totalH += gap + btnH;

            let cy = Math.max(trayY + 8, Math.round(trayY + (trayH - totalH) / 2));

            // 1) Hàng tiêu đề Mẫu A: Cả Tên nhân vật (3D Jelly hổ phách) + Nhãn Trang phục (3D Jelly theo bậc)
            const rowCY = cy + headerH / 2;
            const rowLeft = Math.round(leftCX - innerW / 2);
            const rowRight = Math.round(leftCX + innerW / 2);
            const skinPal = activeSkinNum === 3 ? "gold" : activeSkinNum === 2 ? "purple" : "green";

            const maxRightW = Math.round(innerW * 0.48);
            const skinBadge = createJellyBadge(this, {
                text: skinBadgeText,
                palette: skinPal,
                height: 25,
                fontSize: 11.5,
                radius: 8.5,
                padX: 10,
                maxWidth: maxRightW,
                x: rowRight,
                y: rowCY,
                originX: 1,
                originY: 0.5,
                depth: 6,
            });
            push(skinBadge.img);

            const maxLeftW = Math.max(76, innerW - skinBadge.width - 4);
            const nameBadge = createJellyBadge(this, {
                text: displayName,
                palette: "amber",
                height: 26,
                fontSize: 12,
                radius: 9,
                padX: 10,
                maxWidth: maxLeftW,
                x: rowLeft,
                y: rowCY,
                originX: 0,
                originY: 0.5,
                depth: 6,
            });
            push(nameBadge.img);
            cy += headerH + 8;

            // Đường phân cách mảnh dịu
            const dg = push(this.add.graphics().setDepth(5));
            dg.lineStyle(1, 0x9a783e, 0.36);
            dg.lineBetween(leftCX - innerW / 2 + 8, cy, leftCX + innerW / 2 - 8, cy);
            cy += divH;

            if (skill) {
                cy += gap;
                const boxH = renderCharSkillBox(this, push, leftCX, cy, innerW, skill, skillOpts);
                cy += boxH;
            } else if (desc) {
                cy += gap;
                push(this.add.text(leftCX, cy, desc, {
                    fontFamily: "Signika", fontSize: "12px", color: "#5c390f",
                    align: "center", wordWrap: { width: innerW - 8 },
                }).setOrigin(0.5, 0).setDepth(5));
                cy += 38;
            }

            if (hasBtn) {
                cy += gap;
                const btnY = Math.min(infoBot - btnH / 2 - 10, Math.round(cy + btnH / 2));
                this._buildActionBtn(leftCX, btnY, 196, btnH,
                    "Trang Bị", 0xd4a030, 0x8a5e10,
                    async () => {
                        if (this.playerUserId && this.selectedCharId) {
                            try {
                                playUseSound(this);
                                await fetch(`${SERVER_URL}/users/${this.playerUserId}/characters/active`, {
                                    method: "POST", headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ character_id: this.selectedCharId }),
                                });
                                this.myCharacters.forEach(c => c.is_active_character = (Number(c.character_id) === Number(this.selectedCharId)) ? 1 : 0);
                                if (this.playerData?.user) {
                                    this.playerData.user.active_character_id = this.selectedCharId;
                                    setPlayerData(this, this.playerData);
                                }
                                this.buildLeftPanel();
                                this.renderRightPanel();
                            } catch (e) {
                                console.warn("Save character failed", e);
                                this.showToast("Lỗi khi trang bị!");
                            }
                        }
                    }
                );
            }
        }
    }

    // ═══════════════════════════════════════════════════════════════
    //  TABS: Nhân Vật | Trang Phục | Phông Nền
    // ═══════════════════════════════════════════════════════════════
    buildTabs() {
        this._tabBtnObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
        this._tabBtnObjs = [];
        const push = o => { this._tabBtnObjs.push(o); return o; };

        const { rightCX, RIGHT_W, PANEL_Y } = this._layout;

        const tabs   = ["NHÂN VẬT", "TRANG PHỤC", "PHÔNG NỀN"];
        const ids    = ["character", "skin", "background"];
        const gap    = 6;
        const tabW   = 162;
        const tabH   = 46;
        const startX = rightCX - RIGHT_W / 2 + 26;
        const tabY   = PANEL_Y - tabH;

        // Khởi tạo ảnh tab và text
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
                fontFamily: "Signika", fontSize: "18.5px", color: "#5a3308",
                fontStyle: "bold",
            }).setOrigin(0.5).setPadding(6, 4, 6, 4));
            this._tabTexts.push(txt);

            push(this.add.zone(tx + tabW / 2, tabY + tabH / 2, tabW, tabH)
                .setInteractive({ cursor: "pointer" }).setDepth(17))
                .on("pointerdown", async () => {
                    if (this.activeTab === ids[i]) return;
                    playTabSound(this);
                    this.activeTab = ids[i];
                    if (ids[i] === "skin") {
                        this.ensureSelectedCharacter();
                        await this.loadSkinsForCharacter(this.selectedCharId);
                    }
                    this._drawAllTabs(startX, PANEL_Y, tabW, tabH, gap);
                    this._fadeRefresh();
                });
        });

        this._drawAllTabs(startX, PANEL_Y, tabW, tabH, gap);
        this._tabMeta = { startX, tabY: PANEL_Y, tabW, tabH, gap };
    } 

    _drawAllTabs(startX, panelTopY, tabW, tabH, gap) {
        const ids = ["character", "skin", "background"];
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

    // ═══════════════════════════════════════════════════════════════
    //  PANEL PHẢI — Grid item theo tab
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

        if (this.activeTab === "skin") {
            this.ensureSelectedCharacter();
        }

        let items = [];

        // ── Tab Nhân Vật ─────────────────────────────────────────
        if (this.activeTab === "character") {
            items = this.myCharacters.map(c => {
                // Tab nhân vật luôn dùng skin 1 để hiển thị
                const isActive = Number(c.is_active_character) === 1;
                const activeSkinNum = Number(c.active_skin_number || 1);
                const activeKey = `bag_${c.name}_${activeSkinNum}_idle_000`;
                const fallbackKey = `bag_${c.name}_1_idle_000`;
                return {
                    id: c.character_id,
                    type: "character",
                    imgKey: this.textures.exists(activeKey) ? activeKey : fallbackKey,
                    label: getCharacterDisplayName(c.name) || `Nhân vật ${c.character_id}`,
                    isActive,
                    skinNum: activeSkinNum,
                    charName: c.name
                };
            });
        }

        // ── Tab Trang Phục ───────────────────────────────────────
        if (this.activeTab === "skin") {
            const currentChar = this.getCurrentCharacter();
            const charName = currentChar?.name || "";

            if (this.mySkins.length > 0) {
                // Luôn đảm bảo skin lv1 (default) có trong danh sách
                const activeSkinNum = Number(currentChar?.active_skin_number || this.selectedSkinNum || 1);
                const hasSkin1 = this.mySkins.some(s => Number(s.skin_number) === 1);
                const skinList = hasSkin1 ? this.mySkins : [
                    { skin_id: null, skin_number: 1, is_active: activeSkinNum === 1 ? 1 : 0 },
                    ...this.mySkins
                ];

                items = skinList.map(s => {
                    const skinNum = Number(s.skin_number || 1);
                    const isActive = skinNum === activeSkinNum;
                    const frameKey = `bag_${charName}_${skinNum}_idle_000`;
                    return {
                        id: s.skin_id || skinNum,
                        type: "skin",
                        imgKey: this.textures.exists(frameKey) ? frameKey : null,
                        label: this._getSkinLabel(skinNum, charName),
                        isActive,
                        skinNum,
                        skinId: s.skin_id,
                        charName,
                        locked: !this.textures.exists(frameKey) && skinNum !== 1
                    };
                });
            } else {
                // Fallback: hiện 3 skin, lv1 luôn unlock
                for (let s = 1; s <= 3; s++) {
                    const frameKey = `bag_${charName}_${s}_idle_000`;
                    const hasTexture = this.textures.exists(frameKey);
                    items.push({
                        id: s,
                        type: "skin",
                        imgKey: hasTexture ? frameKey : null,
                        label: this._getSkinLabel(s, charName),
                        isActive: s === (this.selectedSkinNum || 1),
                        skinNum: s,
                        skinId: null,
                        charName,
                        locked: !hasTexture && s !== 1
                    });
                }
            }
        }

        // ── Tab Phông Nền ────────────────────────────────────────
        if (this.activeTab === "background") {
            const activeBgId = Number(this.playerData?.user?.active_bg_id || this.playerData?.active_bg_id);
            items = this.myBackgrounds.map(b => ({
                id: b.background_id || b.id,
                type: "background",
                imgKey: `bg_${b.background_id || b.id}`,
                label: b.name || `Phông nền ${b.background_id || b.id}`,
                isActive: Number(b.background_id || b.id) === activeBgId
            }));
        }

        if (items.length === 0) {
            const currentChar = this.getCurrentCharacter();
            const emptyMsg = this.activeTab === "skin"
                ? `Nhân vật ${currentChar?.name || ""} chưa có trang phục nào`
                : this.activeTab === "background"
                    ? "Chưa có phông nền nào."
                    : "Chưa có nhân vật nào.";

            push(this.add.text(rightCX, panelY, emptyMsg, {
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

        // Hiển thị đúng 3 cột cùng lúc, tính CARD_W từ RIGHT_W
        const VISIBLE_COLS = 3;
        const CARD_W = Math.floor((RIGHT_W - PAD_X * 2 - GAP_X * (VISIBLE_COLS - 1)) / VISIBLE_COLS * 0.82);
        // CARD_H vừa khít 2 hàng trong GRID_H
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

    // ═══════════════════════════════════════════════════════════════
    //  THẺ ITEM — Card nhân vật / trang phục / phông nền
    // ═══════════════════════════════════════════════════════════════
    _buildItemCard(x, y, w, h, item) {
        const container = this.add.container(x, y);

        const isSelected =
            (item.type === "character"  && Number(item.id) === Number(this.selectedCharId)) ||
            (item.type === "skin"       && item.skinNum === this.selectedSkinNum) ||
            (item.type === "background" && item.id === this.selectedBgId);

        const isActive = !!item.isActive;
        const isLocked = !!item.locked;

        // Header cam chiếm ~26% chiều cao card
        const HDR_H = Math.round(h * 0.26);

        // ── Ảnh nền card theo cấp độ (S+ Vàng, S Tím, A Xanh dương, B Xanh lá) ──
        const rarityTier = getItemRarityTier(item);
        const cardTexKey = ensureRarityCardTexture(this, rarityTier, w, h, { drawBadge: false });
        const cardBg = this.add.image(w / 2, h / 2, cardTexKey)
            .setDisplaySize(w, h);
        if (isLocked) cardBg.setAlpha(0.55);
        const rarityBadgeObj = createRarityBadgeImage(this, rarityTier, w, h);
        if (rarityBadgeObj && isLocked) rarityBadgeObj.setAlpha(0.55);

        // ── Hiệu ứng selected Mẫu 3: Viền kép trắng–xanh mờ + 2 sao lóe ──
        const selGlowObjs = isSelected ? createCardSelectionGlow(this, { w, h, r: 18 }) : [];

        // ── Tên trên header cam ───────────────────────────────────
        const rawLabel = (item.label || "").replace(/_/g, " ");
        const maxChars = 12;
        const displayLabel = rawLabel.length > maxChars ? rawLabel.substring(0, maxChars) + "..." : rawLabel;
        const fontSize = Math.max(12.5, Math.min(16.5, Math.round(w * 0.13)));
        const nameTxt = this.add.text(w / 2, HDR_H / 2, displayLabel, {
            fontFamily: "Signika",
            fontSize: fontSize + "px",
            color: "#ffffff",
            fontStyle: "bold",
            stroke: "#0b0a2bff",
            strokeThickness: 3,
            align: "center",
        }).setOrigin(0.5);

        // ── Badge "Đã dùng" / "Sở hữu" — ribbon kính mờ vẽ bằng Canvas 2D ôm khít mép góc trên trái ──
        let badgeObj = null;
        {
            const size = Math.round(w * 0.56);
            const ribbon = createGlassCornerRibbon(this, {
                variant: isActive ? "used" : "owned",
                size,
                cornerRadius: 11,
                x: 0,
                y: 0,
            });
            badgeObj = this.add.container(0, 0, [ribbon]);
        }

        // ── Ảnh nhân vật / skin / background ─────────────────────
        // Chiếm toàn bộ phần thân (dưới header)
        const imgAreaY   = HDR_H + 4;
        const imgAreaH   = h - HDR_H - 8;
        const imgCenterY = imgAreaY + imgAreaH / 2 - 11;

        let imgObj = null;
        if (item.imgKey && this.textures.exists(item.imgKey)) {
            imgObj = this.add.image(w / 2, imgCenterY, item.imgKey).setOrigin(0.5, 0.5);
            if (item.type === "background") {
                // Fill vừa khít vùng thân, không tràn ra ngoài
                const scale = Math.min((w - 10) / imgObj.width, (imgAreaH - 8) / imgObj.height);
                imgObj.setScale(scale);
            } else {
                const scale = Math.min((w - 28) / imgObj.width, (imgAreaH - 20) / imgObj.height) * 1.3;
                imgObj.setScale(scale);
            }
            if (isLocked) imgObj.setAlpha(0.35);
        } else if (!isLocked) {
            imgObj = this.add.text(w / 2, imgCenterY,
                item.type === "background" ? "🖼" : "🎭",
                { fontSize: Math.round(h * 0.35) + "px" }
            ).setOrigin(0.5);
        }

        // ── Badge khóa ────────────────────────────────────────────
        let lockBadge = null;
        if (isLocked) {
            lockBadge = this.add.text(w / 2, imgCenterY, "🔒",
                { fontSize: Math.round(h * 0.25) + "px" }
            ).setOrigin(0.5);
        }

        const children = [cardBg, nameTxt];
        if (imgObj)         children.push(imgObj);
        if (rarityBadgeObj) children.push(rarityBadgeObj);
        if (lockBadge)      children.push(lockBadge);
        if (selGlowObjs.length) children.push(...selGlowObjs);
        if (badgeObj)       children.push(badgeObj);  // ribbon luôn trên cùng
        container.add(children);

        // ── Interactive ───────────────────────────────────────────
        if (!isLocked) {
            container.setInteractive(new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains);
            container.input.cursor = "pointer";
            container.on("pointerover", () => {
                cardBg.setTint(0xffe8cc);
            });
            container.on("pointerout", () => {
                cardBg.clearTint();
            });
            container.on("pointerup", () => {
                if (this._dragMoved) return;
                this._onSelectItem(item);
            });
        }

        return container;
    }

    /**
     * Tải danh sách skin đã sở hữu cho một nhân vật cụ thể
     */
    async loadSkinsForCharacter(characterId = null) {
        const targetCharId = Number(characterId || this.selectedCharId);
        if (!this.playerUserId || !targetCharId) {
            this.mySkins = [];
            return;
        }

        try {
            const res = await fetch(`${SERVER_URL}/users/${this.playerUserId}/characters/${targetCharId}/skins`);

            if (!res.ok) {
                console.warn("Skin API lỗi:", res.status);
                this.mySkins = [];
                return;
            }

            const json = await res.json();
            this.mySkins = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
            console.log("mySkins từ server:", JSON.stringify(this.mySkins, null, 2));

            // Preload sprites cho các skin chưa load
            const currentChar = this.getCurrentCharacter();
            const charName = currentChar?.name || "";
            if (!charName) return;

            const toLoad = [];
            for (const skin of this.mySkins) {
                const skinNum = skin.skin_number || 1;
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

            if (toLoad.length) {
                await new Promise(resolve => {
                    let done = 0;
                    const total = toLoad.length;
                    const tick = () => { if (++done >= total) resolve(); };
                    this.load.on("filecomplete", tick);
                    this.load.on("loaderror",    tick);
                    toLoad.forEach(({ key, path }) => this.load.image(key, path));
                    this.load.start();
                });
                this._createAllBagAnimations();
            }
        } catch (e) {
            console.warn("Failed to load skins", e);
            this.mySkins = [];
        }
    }

    // ═══════════════════════════════════════════════════════════════
    //  CHỌN ITEM
    // ═══════════════════════════════════════════════════════════════
    async _onSelectItem(item) {
        if (item.locked) {
            this.showToast("Trang phục này chưa được mở khóa!");
            return;
        }

        if (item.type === "background") {
            this.selectedBgId = item.id;
            if (this.playerUserId) {
                const activeBgId = Number(this.playerData?.user?.active_bg_id || this.playerData?.active_bg_id);
                if (Number(item.id) !== activeBgId) {
                    try {
                        await fetch(`${SERVER_URL}/users/${this.playerUserId}/backgrounds/active`, {
                            method: "POST", headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ background_id: item.id }),
                        });
                        if (this.playerData) {
                            if (this.playerData.user) this.playerData.user.active_bg_id = item.id;
                            this.playerData.active_bg_id = item.id;
                            setPlayerData(this, this.playerData);
                        }
                        playUseSound(this);
                    } catch (e) { console.warn("Save background failed", e); }
                }
            }
            this._fadeRefresh();
            return;
        }

        if (item.type === "character") {
            this.selectedCharId = item.id;
            this.selectedSkinNum = null;

            const currentChar = this.getCurrentCharacter();
            const charName1 = currentChar?.name || "";
            const frame1 = `bag_${charName1}_1_idle_000`;
            if (charName1 && !this.textures.exists(frame1)) {
                await this._loadCharacterSprites();
                this._createAllBagAnimations();
            }

            // Auto equip ngay
            if (this.playerUserId) {
                try {
                    await fetch(`${SERVER_URL}/users/${this.playerUserId}/characters/active`, {
                        method: "POST", headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ character_id: item.id }),
                    });
                    this.myCharacters.forEach(c => {
                        c.is_active_character = (Number(c.character_id) === Number(item.id)) ? 1 : 0;
                    });
                    if (this.playerData?.user) {
                        this.playerData.user.active_character_id = item.id;
                        setPlayerData(this, this.playerData);
                    }
                    playUseSound(this);
                } catch (e) { console.warn("Save character failed", e); }
            }

            this._fadeRefresh();

        } else if (item.type === "skin") {
            this.selectedSkinNum = item.skinNum;
            this.selectedSkinId = item.skinId || item.id;

            const currentChar = this.getCurrentCharacter();
            if (currentChar) {
                currentChar.active_skin_number = item.skinNum;
                currentChar.active_skin_id = item.skinId || item.id;
            }

            const charName = item.charName || currentChar?.name;
            const animKey = `bag_${charName}_${item.skinNum}_idle`;
            if (!this.anims.exists(animKey)) {
                await this._loadCharacterSprites();
                this._createAllBagAnimations();
            }

            // Auto equip skin ngay
            if (this.playerUserId && this.selectedCharId) {
                try {
                    if (item.skinId) {
                        await fetch(`${SERVER_URL}/users/${this.playerUserId}/characters/${this.selectedCharId}/skin`, {
                            method: "POST", headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ skin_id: item.skinId }),
                        });
                    }
                    // Cập nhật mySkins để isActive đúng khi rebuild
                    this.mySkins.forEach(s => {
                        s.is_active = (Number(s.skin_number) === Number(item.skinNum)) ? 1 : 0;
                    });
                    if (this.playerData?.characters) {
                        const ac = this.playerData.characters.find(c => Number(c.id) === Number(this.selectedCharId));
                        if (ac) { ac.active_skin_number = item.skinNum; ac.active_skin_id = item.skinId; }
                        setPlayerData(this, this.playerData);
                    }
                    playUseSound(this);
                } catch (e) { console.warn("Save skin failed", e); }
            }

            this._fadeRefresh();
        }
    }

    // Fade out → rebuild → fade in mượt
    _fadeRefresh() {
        const rightObjs = this._rightObjs.filter(o => o?.active);
        const leftObjs  = this._previewObjs.filter(o => o?.active);
        const all = [...rightObjs, ...leftObjs];

        if (all.length === 0) {
            this.buildLeftPanel();
            this.renderRightPanel();
            return;
        }

        this.tweens.add({
            targets: all,
            alpha: 0,
            duration: 100,
            ease: "Sine.easeIn",
            onComplete: () => {
                this.buildLeftPanel();
                this.renderRightPanel();
                const newAll = [...this._rightObjs, ...this._previewObjs].filter(o => o?.active);
                newAll.forEach(o => { try { o.setAlpha(0); } catch(e){} });
                this.tweens.add({ targets: newAll, alpha: 1, duration: 200, ease: "Sine.easeOut" });
            }
        });
    }

    // ═══════════════════════════════════════════════════════════════
    //  DRAG
    // ═══════════════════════════════════════════════════════════════
    _setupDrag(rightCX, RIGHT_W, top, gridH) {
        // Xóa listener cũ trước
        this.input.off("pointerdown",  this._onPDown,  this);
        this.input.off("pointermove",  this._onPMove,  this);
        this.input.off("pointerup",    this._onPUp,    this);
        this.input.off("pointerout",   this._onPOut,   this);

        const panelLeft  = rightCX - RIGHT_W / 2;
        const panelRight = rightCX + RIGHT_W / 2;

        this._onPDown = (p) => {
            if (p.x > panelLeft && p.x < panelRight) {
                this._isDragging = true;
                this._dragX      = p.x;
                this._dragMoved  = false;
                this._velocityX  = 0;
            }
        };
        this._onPMove = (p) => {
            if (!this._isDragging) return;
            if (Math.abs(p.x - this._dragX) > 8) this._dragMoved = true;
            if (this._dragMoved && this._gridContainer) {
                const delta = p.x - this._dragX;
                this._gridContainer.x += delta;
                this._dragX      = p.x;
                this._velocityX  = delta;
            }
        };
        this._onPUp  = () => { this._isDragging = false; };
        this._onPOut = () => { this._isDragging = false; };

        this.input.on("pointerdown",  this._onPDown,  this);
        this.input.on("pointermove",  this._onPMove,  this);
        this.input.on("pointerup",    this._onPUp,    this);
        this.input.on("pointerout",   this._onPOut,   this);
    }

    // ═══════════════════════════════════════════════════════════════
    //  UI HELPERS
    // ═══════════════════════════════════════════════════════════════
    _buildActionBtn(bx, by, bw, bh, label, c1, c2, cb) {
        const btn = createCandyPillButton(this, {
            x: bx, y: by, w: bw, h: bh,
            label,
            colorHint: c1,
            depth: 8,
            zoneDepth: 10,
            onClick: cb,
        });
        this._previewObjs.push(btn.img, btn.zone);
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
    //  PANEL ĐẸP — copy từ TarotScene
    // ═══════════════════════════════════════════════════════════════
    createStyledPanel(cx, cy, w, h, radius, opts = {}) {
        return drawCreamBoxPanel(this, {
            left: cx - w / 2,
            top: cy - h / 2,
            width: w,
            height: h,
            radius,
            depth: 2,
            ...opts,
        });
    }

    // ═══════════════════════════════════════════════════════════════
    //  HELPERS
    // ═══════════════════════════════════════════════════════════════

    getCurrentCharacter() {
        if (!this.selectedCharId) return null;
        return this.myCharacters.find(c => Number(c.character_id) === Number(this.selectedCharId)) || null;
    }

    ensureSelectedCharacter() {
        if (this.selectedCharId) return;

        const activeCharId =
            Number(this.playerData?.user?.active_character_id) ||
            Number(this.playerData?.active_character_id) ||
            null;

        if (activeCharId) {
            this.selectedCharId = activeCharId;
        } else if (this.myCharacters.length > 0) {
            this.selectedCharId = this.myCharacters[0].character_id;
        }

        const currentChar = this.getCurrentCharacter();
        if (currentChar) {
            this.selectedSkinNum = currentChar.active_skin_number || 1;
            this.selectedSkinId = currentChar.active_skin_id || null;
        }
    }

    _getSkinLabel(skinNum, charName = "") {
        return getCharacterSkinName(charName, skinNum);
    }
}