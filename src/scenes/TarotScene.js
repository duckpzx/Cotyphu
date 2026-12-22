import { SERVER_URL } from "../config.js";
import { setupClickSound, playOutSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { getTarotLevel, saveTarotLevels, tarotImagePath, prepareLevelTexture, markLevelTexture } from "../utils/tarotLevel.js";
import { drawCreamBoxPanel } from "../utils/creamPanel.js";
import PowerDiceSystem, { resolveDiceSkinPalette, DEFAULT_DICE_CONFIG } from "./components/PowerDiceSystem.js";
import { createCardSelectionGlow } from "../utils/selectionGlow.js";
import { createGlassCornerRibbon } from "../utils/glassRibbon.js";
import { openTarotShowcaseModal, closeTarotShowcaseModal } from "../utils/tarotShowcaseModal.js";
import { TarotCardTexturesMethods } from "./tarot/TarotCardTextures.js";
import { TarotGridAndEquipMethods } from "./tarot/TarotGridAndEquip.js";

export default class TarotScene extends Phaser.Scene {
    constructor() {
        super("TarotScene");
        this.isDragging = false;
        this.dragX = 0;
        this.velocityX = 0;
        this.cardContainer = null;
        this.minX = 0;
        this.maxX = 0;

        // Slot đang active (0 hoặc 1)
        this.activeSlot = 0;
        this.selectedSlots = [null, null];

        this.tarotList = [];
        this.cardData = {};
        this.playerData = null;
        this.playerUserId = null;
    }

    preload() {
        this.load.image("tarot-bg",          "assets/scenes/bg_common_frame.png");
        this.load.image("out",               "assets/ui/shared/return.png");
        this.load.image("arrow",             "assets/ui/shared/arrow.png");
        }

    async create({ presentation = false } = {}) {
        const { width, height } = this.scale;
        setupClickSound(this);
        const visit = Symbol();
        this._tarotVisit = visit;
        this.events.once("shutdown", () => {
            this._tarotVisit = null;
            closeTarotShowcaseModal();
        });

        try {
            this.playerData = JSON.parse(localStorage.getItem("playerData"));
        } catch (e) {
            this.playerData = null;
        }
        this.playerUserId = this.playerData?.user_id || this.playerData?.user?.id || null;

        // ── Loading overlay: che khoảng trống khi fetch data ──
        const loading = createLoadingOverlay(this);

        // Tải song song cấu hình xúc xắc hiện hành trong game để icon xúc xắc thu nhỏ đồng bộ 100%
        this._diceConfig = { ...DEFAULT_DICE_CONFIG };
        await Promise.all([
            this.loadTarotAssetsFromServer(visit),
            fetch(`/api/dice-config?t=${Date.now()}`)
                .then(r => (r.ok ? r.json() : null))
                .then(j => {
                    const cfg = j?.dice_config || (j?.success ? j : null);
                    if (cfg && this._tarotVisit === visit) this._diceConfig = { ...DEFAULT_DICE_CONFIG, ...cfg };
                })
                .catch(() => {}),
        ]);
        if (this._tarotVisit !== visit) return;
        this._dicePalette = resolveDiceSkinPalette(this._diceConfig);

        loading.destroy();

        // ── Background ───────────────────────────────────────────────
        const bg = this.add.image(width / 2, height / 2, "tarot-bg");
        bg.setScale(Math.max(width / bg.width, height / bg.height));

        // ── Layout giống BagScene/ShopScene ──────────────────────────
        const PANEL_Y = 110;
        const PANEL_H = height - PANEL_Y - 40;
        const GAP     = 16;
        const LEFT_W  = 340;
        const RIGHT_W = width - LEFT_W - GAP - 40;
        const START_X = 20;

        const leftCX  = START_X + LEFT_W / 2;
        const rightCX = START_X + LEFT_W + GAP + RIGHT_W / 2;
        const panelY  = PANEL_Y + PANEL_H / 2;

        this._layout = { leftCX, rightCX, panelY, LEFT_W, RIGHT_W, PANEL_H, PANEL_Y };

        // ── 2 Panel chính ────────────────────────────────────────────
        this.createStyledPanel(leftCX,  panelY, LEFT_W,  PANEL_H, 18);
        this.createStyledPanel(rightCX, panelY, RIGHT_W, PANEL_H, 18);

        // ── Header: Back + "THẺ BÀI" ─────────────────────────────────
        const backBtn = this.add.image(48, 48, "out").setScale(1).setDepth(200).setInteractive({ cursor: "pointer" });
        backBtn.on("pointerdown", () => {
            playOutSound(this);
            this.tweens.add({ targets: backBtn, scale: 0.7, duration: 80, yoyo: true });
            this.time.delayedCall(160, () => {
                this.cameras.main.fadeOut(200);
                this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("LobbyScene"));
            });
        });
        this.add.text(105, 55, "THẺ BÀI", {
            fontFamily: "Signika", fontSize: "32px", color: "#ffffff", fontStyle: "bold",
            stroke: "#003388", strokeThickness: 6,
            shadow: { offsetX: 2, offsetY: 3, color: "#001166", blur: 6, fill: true },
        }).setOrigin(0, 0.5).setPadding(8, 6, 8, 6).setDepth(200);
        [[220, 30], [295, 22], [335, 38]].forEach(([sx, sy]) => {
            this.add.text(sx, sy, "✦", { fontSize: "14px", color: "#ffffff" }).setOrigin(0.5).setAlpha(0.6);
        });

        // ── Panel trái: slots + effects ───────────────────────────────
        this.buildLeftContent(leftCX, panelY, LEFT_W, PANEL_H);

        // ── Load active tarots ────────────────────────────────────────
        if (this.playerUserId) {
            try {
                const activeIds = await this.fetchActiveTarots(this.playerUserId);
                if (this._tarotVisit !== visit) return;
                activeIds.slice(0, 2).forEach((id, index) => {
                    const key = `tarot_${id}`;
                    if (this._slots[index] && this.cardData[key]) {
                        this.selectedSlots[index] = key;
                        this._slots[index].setCard(this, key);
                    }
                });
                this.renderEffects();
            } catch (e) {
                console.warn("Failed to load active tarots:", e);
            }
        }
        if (this._tarotVisit !== visit) return;

        // ── Panel phải: lưới thẻ chuẩn 4 cột × 2 hàng vừa khít ───────
        const cardKeys = this.tarotList.map(t => `tarot_${t.id}`);
        if (cardKeys.length === 0) {
            this.add.text(rightCX, panelY, "Chưa có thẻ tarot.", {
                fontFamily: "Signika", fontSize: "18px", color: "#8b5e1a"
            }).setOrigin(0.5);
            return;
        }

        const COLS_PER_PAGE = 4;
        const ROWS_PER_PAGE = 2;
        const CARDS_PER_PAGE = COLS_PER_PAGE * ROWS_PER_PAGE;
        const totalPages = Math.max(1, Math.ceil(cardKeys.length / CARDS_PER_PAGE));

        const PAD_LEFT  = totalPages > 1 ? 52 : 20;
        const PAD_RIGHT = totalPages > 1 ? 86 : 82;
        const PAD_Y     = 22;
        const cardGapX  = 14;
        const cardGapY  = 12;

        const viewW = RIGHT_W - PAD_LEFT - PAD_RIGHT;
        const viewH = PANEL_H - PAD_Y * 2;

        const firstKey = cardKeys[0];
        const firstSrc = this.textures.exists(firstKey) ? this.textures.get(firstKey).getSourceImage() : null;
        const ratio    = firstSrc ? (firstSrc.width / firstSrc.height) : 0.68;

        const maxCardW = Math.floor((viewW - (COLS_PER_PAGE - 1) * cardGapX) / COLS_PER_PAGE);
        const maxCardH = Math.floor((viewH - (ROWS_PER_PAGE - 1) * cardGapY) / ROWS_PER_PAGE);

        let CARD_H = Math.min(maxCardH, Math.floor(maxCardW / ratio));
        let CARD_W = Math.min(maxCardW, Math.round(CARD_H * ratio));
        // Đảm bảo không vượt khung nếu tỷ lệ ảnh rộng hơn
        if (CARD_W * COLS_PER_PAGE + (COLS_PER_PAGE - 1) * cardGapX > viewW) {
            CARD_W = maxCardW;
            CARD_H = Math.min(maxCardH, Math.round(CARD_W / ratio));
        }

        const pageGridW  = COLS_PER_PAGE * CARD_W + (COLS_PER_PAGE - 1) * cardGapX;
        const pageGridH  = ROWS_PER_PAGE * CARD_H + (ROWS_PER_PAGE - 1) * cardGapY;
        const pagePadX   = Math.floor((viewW - pageGridW) / 2);
        const viewLeftX  = rightCX - RIGHT_W / 2 + PAD_LEFT;
        const gridStartX = viewLeftX + pagePadX;
        const gridStartY = panelY - pageGridH / 2;
        const pageStride = viewW + 24; // Khoảng cách giữa các trang 4×2

        this._gridPaging = {
            page: 0,
            totalPages,
            baseX: gridStartX,
            stride: pageStride,
            targetX: gridStartX,
        };
        this._gridCardsByKey = new Map();

        this.cardContainer = this.add.container(gridStartX, gridStartY).setDepth(12);

        cardKeys.forEach((key, idx) => {
            const pIdx = Math.floor(idx / CARDS_PER_PAGE);
            const inPage = idx % CARDS_PER_PAGE;
            const row = Math.floor(inPage / COLS_PER_PAGE);
            const col = inPage % COLS_PER_PAGE;

            const cx = pIdx * pageStride + col * (CARD_W + cardGapX);
            const cy = row * (CARD_H + cardGapY);
            const card = this.createStyledCard(cx, cy, key, CARD_W, CARD_H);
            this.cardContainer.add(card);
            this._gridCardsByKey.set(key, card);
        });

        this.minX = gridStartX;
        this.maxX = gridStartX - (totalPages - 1) * pageStride;
        this.velocityX = 0;

        // Mask cắt vừa khít vùng lưới 4×2 (không bao giờ lòi cột thứ 5)
        const maskShape = this.make.graphics();
        maskShape.fillStyle(0xffffff, 1);
        maskShape.fillRoundedRect(
            viewLeftX - 4,
            panelY - PANEL_H / 2 + PAD_Y - 6,
            viewW + 8,
            PANEL_H - PAD_Y * 2 + 12,
            10
        );
        this.cardContainer.setMask(maskShape.createGeometryMask());

        // Nút mũi tên chuyển trang giống màn Đấu Trường — dịch nhẹ sang trái để nhường viền phải cho nút tím
        if (totalPages > 1) {
            const arrowY = panelY;
            const leftArrowX  = rightCX - RIGHT_W / 2 + 28;
            const rightArrowX = rightCX + RIGHT_W / 2 - 42;
            this._prevPageBtn = this._createPageArrow(leftArrowX, arrowY, -1);
            this._nextPageBtn = this._createPageArrow(rightArrowX, arrowY, 1);
            this._updatePageArrowState();
        }

        // Đồng bộ ruy-băng "Đã dùng" cho các thẻ đã trang bị từ server
        this._refreshEquippedBadges();

        // Nút thẻ màu tím chạm sát viền phải khung thẻ bài — bấm để xem mô phỏng trực quan hiệu ứng thẻ
        this._createPurpleShowcaseTab(rightCX + RIGHT_W / 2 - 32, PANEL_Y + 62);
        if (presentation) {
            const newCard = this.tarotList.findIndex(card => Number(card.id) >= 11);
            if (newCard >= 0) this._goToPage(Math.floor(newCard / CARDS_PER_PAGE));
        }

        // ── Drag / Swipe chuyển trang 4×2 mượt mà ────────────────────
        this._pDownX = 0;
        this._dragMoved = false;
        const panelLeft = rightCX - RIGHT_W / 2;

        this.input.on("pointerdown", (p) => {
            this._dragMoved = false;
            if (p.x > panelLeft && totalPages > 1) {
                this.isDragging = true;
                this.dragX = p.x;
                this._pDownX = p.x;
                this.velocityX = 0;
            }
        });
        this.input.on("pointermove", (p) => {
            if (!this.isDragging) return;
            if (Math.abs(p.x - this._pDownX) > 8) this._dragMoved = true;
            if (this._dragMoved && this.cardContainer) {
                const delta = p.x - this.dragX;
                this.cardContainer.x += delta;
                this.dragX = p.x;
                this.velocityX = delta;
            }
        });
        const finishDrag = (p) => {
            if (!this.isDragging) return;
            this.isDragging = false;
            if (this._dragMoved && this._gridPaging) {
                const moved = (p?.x ?? this.dragX) - this._pDownX;
                let nextPage = this._gridPaging.page;
                if (moved < -45) nextPage += 1;
                else if (moved > 45) nextPage -= 1;
                this._goToPage(nextPage);
            }
        };
        this.input.on("pointerup",  finishDrag);
        this.input.on("pointerout", finishDrag);

        // Fade in toàn bộ UI sau khi build xong
        this.cameras.main.fadeIn(180);
    }
}

Object.assign(
  TarotScene.prototype,
  TarotCardTexturesMethods,
  TarotGridAndEquipMethods
);
