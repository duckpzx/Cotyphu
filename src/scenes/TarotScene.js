import { SERVER_URL } from "../config.js";
import { setupClickSound, playOutSound } from "../utils/clickSound.js";
import { createLoadingOverlay } from "../utils/loadingOverlay.js";
import { getTarotLevel, saveTarotLevels, tarotImagePath, prepareLevelTexture, markLevelTexture } from "../utils/tarotLevel.js";
import { drawCreamBoxPanel } from "../utils/creamPanel.js";
import { resolveDiceSkinPalette, DEFAULT_DICE_CONFIG } from "./components/PowerDiceSystem.js";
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
        this.load.image("tarot-bg",          "assets/ui/nen_chung.png");
        this.load.image("out",               "assets/ui/shared/return.png");
        this.load.image("arrow",             "assets/ui/shared/arrow.png");
        this.load.image("tarot-ribbon-used", "assets/ui/tarot/ribbon_used.png");
    }

    async create() {
        const { width, height } = this.scale;
        setupClickSound(this);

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
            this.loadTarotAssetsFromServer(),
            fetch("/api/assets/dice-config")
                .then(r => r.json())
                .then(j => { if (j?.dice_config) this._diceConfig = { ...DEFAULT_DICE_CONFIG, ...j.dice_config }; })
                .catch(() => {}),
        ]);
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

        const SIDE_PAD = totalPages > 1 ? 64 : 24;
        const PAD_Y    = 22;
        const cardGapX = 14;
        const cardGapY = 12;

        const viewW = RIGHT_W - SIDE_PAD * 2;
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
        const viewLeftX  = rightCX - RIGHT_W / 2 + SIDE_PAD;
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

        // Nút mũi tên chuyển trang giống màn Đấu Trường — nằm gọn bên trong viền nét đứt
        if (totalPages > 1) {
            const arrowY = panelY;
            const leftArrowX  = rightCX - RIGHT_W / 2 + 36;
            const rightArrowX = rightCX + RIGHT_W / 2 - 36;
            this._prevPageBtn = this._createPageArrow(leftArrowX, arrowY, -1);
            this._nextPageBtn = this._createPageArrow(rightArrowX, arrowY, 1);
            this._updatePageArrowState();
        }

        // Đồng bộ ruy-băng "Đã dùng" cho các thẻ đã trang bị từ server
        this._refreshEquippedBadges();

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
    }

    _goToPage(pageIdx) {
        if (!this._gridPaging) return;
        const clamped = Math.max(0, Math.min(this._gridPaging.totalPages - 1, pageIdx));
        this._gridPaging.page = clamped;
        this._gridPaging.targetX = this._gridPaging.baseX - clamped * this._gridPaging.stride;
        this.velocityX = 0;
        this._updatePageArrowState();
    }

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
    }

    update() {
        if (this.cardContainer && !this.isDragging && this._gridPaging) {
            const target = this._gridPaging.targetX;
            if (Math.abs(this.cardContainer.x - target) > 0.4) {
                this.cardContainer.x = Phaser.Math.Linear(this.cardContainer.x, target, 0.18);
            } else {
                this.cardContainer.x = target;
            }
        }
    }

    // =========================================================================
    // PANEL — giống BagScene/ShopScene
    // =========================================================================
    createStyledPanel(x, y, w, h, radius) {
        return drawCreamBoxPanel(this, {
            left: x - w / 2,
            top: y - h / 2,
            width: w,
            height: h,
            radius,
            depth: 2,
        });
    }


    // =========================================================================
    // PANEL TRÁI — Khung xanh biển sâu lõm (2 slot + thanh chỉ số nhanh) + Thông tin thẻ kem ấm
    // =========================================================================
    buildLeftContent(cx, cy, w, h) {
        const top    = cy - h / 2;
        const padX   = 22;

        // ── 1. Khung lõm xanh biển sâu chứa 2 slot + chỉ số nhanh bên dưới ──
        const OUTER_PAD = 20;
        const gap       = 12;
        const PAD       = 12;
        const STAT_BAR_H = 26;
        const boxW      = w - OUTER_PAD * 2;
        const slotW     = Math.floor((boxW - PAD * 2 - gap) / 2);
        const slotH     = Math.round(slotW * 1.42);
        const boxH      = PAD + slotH + 8 + STAT_BAR_H + 10;
        const boxX      = cx - w / 2 + OUTER_PAD;
        const boxY      = top + 20;
        const boxR      = 15;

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

        // ── 2 Slot thẻ + thanh chỉ số nhanh dưới từng thẻ ────────────────────
        const slotY   = boxY + PAD + slotH / 2;
        const slot1X  = boxX + PAD + slotW / 2;
        const slot2X  = slot1X + slotW + gap;
        const statY   = boxY + PAD + slotH + 8 + STAT_BAR_H / 2;

        this._slots = [];
        [slot1X, slot2X].forEach((sx, i) => {
            const slot = this.buildSlot(sx, slotY, slotW, slotH, i, statY);
            this._slots.push(slot);
        });

        // ── 2. Vùng Thông tin thẻ (nền giấy kem đồng bộ, thẻ giấy kem nổi) ───
        const effectAreaTop = boxY + boxH + 10;
        const effectAreaBot = cy + h / 2 - 14;
        this._effectAreaTop = effectAreaTop;
        this._effectAreaBot = effectAreaBot;
        this._effectCX   = cx;
        this._effectW    = w - padX * 2;
        this._effectObjs = [];
        this.renderEffects();
    }

    buildSlot(cx, cy, w, h, idx, statY) {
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

        // ── Thanh chỉ số nhanh ngay dưới mỗi thẻ trong khung xanh ────────────
        const statPillW = w - 2;
        const statPillH = 22;
        const statG = this.add.graphics().setDepth(5);
        const statTxt = this.add.text(cx + 9, statY, "Trống", {
            fontFamily: "Signika",
            fontSize: "12.5px",
            color: "#b8e6f8",
            fontStyle: "bold",
            stroke: "#061824",
            strokeThickness: 3.5,
        }).setOrigin(0.5).setDepth(6);

        const drawStatBar = (data) => {
            statG.clear();
            const px = cx - statPillW / 2;
            const py = statY - statPillH / 2;
            statG.fillStyle(0x05212e, data ? 0.78 : 0.45);
            statG.fillRoundedRect(px, py, statPillW, statPillH, statPillH / 2);
            statG.lineStyle(1.2, 0x7dd3fc, data ? 0.48 : 0.22);
            statG.strokeRoundedRect(px, py, statPillW, statPillH, statPillH / 2);

            // Icon tròn nhỏ bên trái (xanh lá cho slot 1, cam vàng cho slot 2 — giống Ảnh 1)
            const orbX = px + 12;
            const orbR = 8.5;
            const orbMain  = idx === 0 ? 0x22c55e : 0xf97316;
            const orbLight = idx === 0 ? 0x86efac : 0xfde047;
            statG.fillStyle(orbMain, data ? 1 : 0.4);
            statG.fillCircle(orbX, statY, orbR);
            statG.fillStyle(orbLight, data ? 0.65 : 0.2);
            statG.fillCircle(orbX - 2, statY - 2.5, orbR * 0.42);
            statG.lineStyle(1.4, 0xffffff, data ? 0.92 : 0.35);
            statG.strokeCircle(orbX, statY, orbR);

            if (data) {
                const lv = Number(data.level || 1);
                const cd = Number(data.cooldown_seconds || 0);
                statTxt.setText(cd > 0 ? `Lv.${lv} · ${cd} lượt` : `Lv.${lv}`);
                statTxt.setColor("#ffffff").setAlpha(1);
            } else {
                statTxt.setText("Trống");
                statTxt.setColor("#9cd3eb").setAlpha(0.65);
            }
        };
        drawStatBar(null);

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
            drawStatBar(null);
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

                const img = scene.add.image(cx, cy, key);
                const scale = Math.min((w - 2) / img.width, (h - 2) / img.height);
                img.setScale(scale).setDepth(5);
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
                drawStatBar(data);
            }
        };
        return ref;
    }

    // =========================================================================
    // HELPER: Tạo texture chữ "LV X" gradient vàng kim viền đen đậm 2x (chuẩn mẫu LV 20)
    // =========================================================================
    _getLvBadgeTexture(lv, cardW) {
        const prefixSize = Math.max(13, Math.round(cardW * 0.105));
        const numSize    = Math.max(24, Math.round(cardW * 0.215));
        const key        = `tarot_lv_gold_v1_${lv}_${prefixSize}_${numSize}`;
        const DPR        = 2;
        const padX       = 6;
        const padY       = 6;

        if (!this.textures.exists(key)) {
            const tmp = document.createElement("canvas").getContext("2d");
            tmp.font = `800 ${prefixSize}px 'Baloo 2', 'Signika', sans-serif`;
            const wPref = Math.ceil(tmp.measureText("LV").width);
            tmp.font = `800 ${numSize}px 'Baloo 2', 'Signika', sans-serif`;
            const wNum  = Math.ceil(tmp.measureText(String(lv)).width);

            const gap = 3;
            const cw  = wPref + gap + wNum + padX * 2;
            const ch  = numSize + padY * 2;

            const cvs = document.createElement("canvas");
            cvs.width  = cw * DPR;
            cvs.height = ch * DPR;
            const ctx  = cvs.getContext("2d");
            ctx.scale(DPR, DPR);

            const baseY = padY + numSize * 0.84;

            const drawGoldPart = (text, px, py, fs, strokeW) => {
                ctx.font = `800 ${fs}px 'Baloo 2', 'Signika', sans-serif`;
                ctx.textAlign = "left";
                ctx.textBaseline = "alphabetic";
                ctx.lineJoin = "round";
                ctx.lineCap = "round";

                // Bóng mềm dưới viền
                ctx.save();
                ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
                ctx.shadowBlur = 2.5;
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 1.8;
                ctx.lineWidth = strokeW;
                ctx.strokeStyle = "#220f02";
                ctx.strokeText(text, px, py);
                ctx.restore();

                // Viền nâu đen đậm sắc cạnh
                ctx.lineWidth = strokeW;
                ctx.strokeStyle = "#220f02";
                ctx.strokeText(text, px, py);

                // Gradient vàng kim sáng -> vàng rực -> cam mật ong chuẩn mẫu LV 20
                const g = ctx.createLinearGradient(0, py - fs * 0.78, 0, py + fs * 0.08);
                g.addColorStop(0, "#fffcd0");
                g.addColorStop(0.48, "#ffd43b");
                g.addColorStop(1, "#e08206");
                ctx.fillStyle = g;
                ctx.fillText(text, px, py);
            };

            drawGoldPart("LV", padX, baseY - 1, prefixSize, Math.max(3.6, prefixSize * 0.28));
            drawGoldPart(String(lv), padX + wPref + gap, baseY, numSize, Math.max(5.0, numSize * 0.21));

            this.textures.addCanvas(key, cvs);
            this._lvTexSizes = this._lvTexSizes || {};
            this._lvTexSizes[key] = { w: cw, h: ch };
        }

        const sz = this._lvTexSizes?.[key] || { w: 68, h: 36 };
        return { key, w: sz.w, h: sz.h };
    }

    // =========================================================================
    // HELPER: Vẽ icon cục xúc xắc 3D thu nhỏ đồng bộ skin đang dùng trong game
    // =========================================================================
    _getMiniGameDiceTexture() {
        const pal = this._dicePalette || resolveDiceSkinPalette(DEFAULT_DICE_CONFIG);
        const skinTag = this._diceConfig?.dice_skin || "ruby";
        const key = `tarot_mini_3ddice_${skinTag}_${(pal.bodyMid || "").replace("#", "")}`;
        if (this.textures.exists(key)) return key;

        const DPR = 2;
        const S = 28;
        const cvs = document.createElement("canvas");
        cvs.width = S * DPR;
        cvs.height = S * DPR;
        const ctx = cvs.getContext("2d");
        ctx.scale(DPR, DPR);

        const cx = S / 2, cy = S / 2;
        const vTop = [cx,      cy - 10.6];
        const vTR  = [cx + 10, cy - 5.2];
        const vBR  = [cx + 10, cy + 5.2];
        const vBot = [cx,      cy + 10.6];
        const vBL  = [cx - 10, cy + 5.2];
        const vTL  = [cx - 10, cy - 5.2];
        const vC   = [cx,      cy + 0.2];
        const hex  = [vTop, vTR, vBR, vBot, vBL, vTL];

        const traceRoundedPoly = (pts, frac = 0.24) => {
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

        const fillFace = (pts, fill) => {
            ctx.beginPath();
            pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
        };

        // 1) Bóng nhẹ dưới khối xúc xắc
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
        ctx.shadowBlur = 2.5;
        ctx.shadowOffsetY = 1.2;
        traceRoundedPoly(hex, 0.24);
        ctx.fillStyle = pal.bodyDark || "#800f2f";
        ctx.fill();
        ctx.restore();

        // 2) 3 mặt khối 3D theo đúng skin xúc xắc đang tung trong game
        ctx.save();
        traceRoundedPoly(hex, 0.24);
        ctx.clip();
        fillFace([vTop, vTR, vC, vTL],   pal.bodyLight || "#ff9b70");
        fillFace([vTL,  vC,  vBot, vBL], pal.bodyMid   || "#ef233c");
        fillFace([vC,   vTR, vBR, vBot], pal.bodyDark  || "#800f2f");

        // Ánh bóng kính mềm ở mặt trên
        const gloss = ctx.createLinearGradient(cx, vTop[1], cx, vC[1]);
        gloss.addColorStop(0, "rgba(255, 255, 255, 0.45)");
        gloss.addColorStop(1, "rgba(255, 255, 255, 0)");
        fillFace([vTop, vTR, vC, vTL], gloss);

        // Đường gờ cạnh chữ Y mảnh sáng
        ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(vTL[0], vTL[1]); ctx.lineTo(vC[0], vC[1]); ctx.lineTo(vTR[0], vTR[1]);
        ctx.moveTo(vC[0],  vC[1]);  ctx.lineTo(vBot[0], vBot[1]);
        ctx.stroke();

        // Chấm xúc xắc 3 mặt (mặt trên 1 chấm lớn, trái 2 chấm, phải 3 chấm)
        const pip = (px, py, rx, ry, color) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
        };
        pip(cx,       cy - 5.2, 2.2, 1.4, pal.pipOne  || "#fef08a");
        pip(cx - 6.4, cy + 0.6, 1.3, 1.6, pal.pipFill || "#fff8f0");
        pip(cx - 3.0, cy + 4.4, 1.3, 1.6, pal.pipFill || "#fff8f0");
        pip(cx + 3.0, cy + 5.0, 1.15, 1.4, pal.pipFill || "#fff8f0");
        pip(cx + 5.2, cy + 2.4, 1.15, 1.4, pal.pipFill || "#fff8f0");
        pip(cx + 7.4, cy - 0.2, 1.15, 1.4, pal.pipFill || "#fff8f0");
        ctx.restore();

        // 3) Viền ngoài mảnh sắc nét
        traceRoundedPoly(hex, 0.24);
        ctx.strokeStyle = pal.outline || "#580614";
        ctx.lineWidth = 1.4;
        ctx.lineJoin = "round";
        ctx.stroke();

        this.textures.addCanvas(key, cvs);
        return key;
    }

    // =========================================================================
    // HELPER: Vẽ ngôi sao vàng 5 cánh sắc nét 2x cho thanh đáy lá bài
    // =========================================================================
    _getGoldenStarTexture() {
        const key = "tarot_gold_star_5pt_v1";
        if (this.textures.exists(key)) return key;

        const DPR = 2;
        const S = 20;
        const cvs = document.createElement("canvas");
        cvs.width = S * DPR;
        cvs.height = S * DPR;
        const ctx = cvs.getContext("2d");
        ctx.scale(DPR, DPR);

        const cx = S / 2, cy = S / 2;
        const outerR = 7.6, innerR = 3.5;

        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const ang = -Math.PI / 2 + (i * Math.PI) / 5;
            const rad = i % 2 === 0 ? outerR : innerR;
            const px = cx + Math.cos(ang) * rad;
            const py = cy + Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();

        // Viền nâu đậm nổi bật trên nền tối
        ctx.lineJoin = "round";
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = "#4a1f02";
        ctx.stroke();

        // Ruột vàng kim rực rỡ
        const g = ctx.createLinearGradient(0, cy - outerR, 0, cy + outerR);
        g.addColorStop(0, "#fffbd0");
        g.addColorStop(0.5, "#ffd43b");
        g.addColorStop(1, "#e07b00");
        ctx.fillStyle = g;
        ctx.fill();

        this.textures.addCanvas(key, cvs);
        return key;
    }

    // =========================================================================
    // HELPER: Tạo chi tiết đè lên từng lá bài (LV vàng kim lớn + xúc xắc 3D trái + sao vàng phải + ruy-băng)
    // =========================================================================
    _createCardOverlayNodes(x, y, cardW, cardH, data, baseDepth = 15, includeUsedRibbon = true) {
        const all = [];
        const lv  = Number(data?.level || 1);
        const cd  = Number(data?.cooldown_seconds || 0);
        const stripH = Math.max(21, Math.round(cardH * 0.128));
        const stripY = y + cardH - stripH - 2;
        const iconY  = stripY + stripH / 2;

        // 1. Thanh thông số tối ở đáy thẻ (trái: xúc xắc 3D trong game + số lượt | phải: ngôi sao vàng)
        const footG = this.add.graphics().setDepth(baseDepth);
        footG.fillStyle(0x0c0805, 0.82);
        footG.fillRoundedRect(x + 3, stripY, cardW - 6, stripH, { tl: 0, tr: 0, bl: 7, br: 7 });
        footG.lineStyle(1, 0xffdc7d, 0.55);
        footG.beginPath();
        footG.moveTo(x + 4, stripY);
        footG.lineTo(x + cardW - 4, stripY);
        footG.strokePath();
        all.push(footG);

        // Icon cục xúc xắc 3D thu nhỏ bên trái (đồng bộ skin xúc xắc đang tung trong game)
        const diceKey = this._getMiniGameDiceTexture();
        const diceSz  = Math.max(16, Math.round(stripH * 0.86));
        const diceX   = x + 7 + diceSz / 2;
        const diceImg = this.add.image(diceX, iconY, diceKey)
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
        const starSz    = Math.max(11, Math.round(stripH * 0.56));
        const starGap   = starSz - 1;
        for (let i = 0; i < starCount; i++) {
            const sx = x + cardW - 7 - starSz / 2 - i * starGap;
            const sImg = this.add.image(sx, iconY, starKey)
                .setDisplaySize(starSz, starSz)
                .setOrigin(0.5)
                .setDepth(baseDepth + 1);
            all.push(sImg);
        }

        // 2. Chữ LV X cỡ lớn màu vàng kim viền đen đậm ngay phía trên thanh đáy (chuẩn mẫu LV 20)
        const lvTex = this._getLvBadgeTexture(lv, cardW);
        const lvImg = this.add.image(x + 5, stripY - 1, lvTex.key)
            .setDisplaySize(lvTex.w, lvTex.h)
            .setOrigin(0, 1)
            .setDepth(baseDepth + 1);
        all.push(lvImg);

        // 3. Ruy-băng đỏ 3D "Đã dùng" ôm góc trên-trái lá bài (ảnh mẫu người dùng cung cấp)
        let usedRibbonNodes = null;
        if (includeUsedRibbon) {
            const rG = this.add.graphics().setDepth(baseDepth + 2);
            // Viền phát sáng nhẹ quanh thẻ đang trang bị
            rG.lineStyle(2.2, 0xff5a4e, 0.88);
            rG.strokeRoundedRect(x + 1, y + 1, cardW - 2, cardH - 2, 9);

            const ribSize = Math.min(Math.round(cardW * 0.56), 88);
            const rImg = this.add.image(x - 3, y - 3, "tarot-ribbon-used")
                .setOrigin(0, 0)
                .setDisplaySize(ribSize, ribSize)
                .setDepth(baseDepth + 3);

            rG.setVisible(false);
            rImg.setVisible(false);
            usedRibbonNodes = [rG, rImg];
            all.push(rG, rImg);
        }

        return { all, usedRibbonNodes };
    }

    _refreshEquippedBadges() {
        if (!this._gridCardsByKey) return;
        const equippedSet = new Set(this.selectedSlots.filter(Boolean));
        this._gridCardsByKey.forEach((cardContainer, key) => {
            const isEquipped = equippedSet.has(key);
            if (Array.isArray(cardContainer._usedRibbonNodes)) {
                cardContainer._usedRibbonNodes.forEach(n => n?.setVisible?.(isEquipped));
            }
        });
    }

    // =========================================================================
    // 2. KHUNG MÔ TẢ KỸ NĂNG THẺ — Nền giấy kem ấm + Tiêu đề "Thông tin thẻ" + Thẻ giấy nổi #fff9eb
    // =========================================================================
    renderEffects() {
        this._effectObjs.forEach(o => o.destroy());
        this._effectObjs = [];

        const cx      = this._effectCX;
        const w       = this._effectW;
        const areaTop = this._effectAreaTop || 0;
        const areaBot = this._effectAreaBot || areaTop + 200;
        const areaH   = areaBot - areaTop;

        // Tiêu đề "Thông tin thẻ" phong cách chữ "Chỉ số" (kem trắng -> kem bơ nhạt, viền nâu sô-cô-la tròn đậm)
        const titleH = 26;
        const titleKey = "tarot_info_title_chiso_v1";
        if (!this.textures.exists(titleKey)) {
            const DPR = 2;
            const tw = 220, th = 36;
            const cvs = document.createElement("canvas");
            cvs.width = tw * DPR;
            cvs.height = th * DPR;
            const ctx = cvs.getContext("2d");
            ctx.scale(DPR, DPR);

            const label = "Thông tin thẻ";
            ctx.font = "800 20px 'Baloo 2', 'Signika', sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.lineJoin = "round";
            ctx.lineCap = "round";

            // Bóng nhẹ dưới viền
            ctx.save();
            ctx.shadowColor = "rgba(58, 26, 4, 0.36)";
            ctx.shadowBlur = 1.5;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 1.5;
            ctx.lineWidth = 4.6;
            ctx.strokeStyle = "#4f2505";
            ctx.strokeText(label, tw / 2, th / 2);
            ctx.restore();

            // Viền nâu sô-cô-la sắc nét + ruột gradient kem trắng -> kem vàng nhạt (giống "Chỉ số")
            ctx.lineWidth = 4.6;
            ctx.strokeStyle = "#4f2505";
            ctx.strokeText(label, tw / 2, th / 2);

            const gFill = ctx.createLinearGradient(0, th / 2 - 11, 0, th / 2 + 11);
            gFill.addColorStop(0, "#fffef7");
            gFill.addColorStop(0.55, "#fff4c6");
            gFill.addColorStop(1, "#f2d88e");
            ctx.fillStyle = gFill;
            ctx.fillText(label, tw / 2, th / 2);

            this.textures.addCanvas(titleKey, cvs);
        }
        const titleTxt = this.add.image(cx, areaTop + 12, titleKey)
            .setDisplaySize(220, 36).setOrigin(0.5, 0.5).setDepth(6);
        this._effectObjs.push(titleTxt);

        const contentTop = areaTop + titleH + 4;
        const contentH   = Math.max(60, areaBot - contentTop);
        const selected   = this.selectedSlots.filter(Boolean);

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

        const BOX_GAP = 8;
        const maxBoxH = Math.min(82, Math.floor((contentH - BOX_GAP) / 2));
        const BOX_H   = Math.max(66, maxBoxH);
        const totalH  = selected.length * BOX_H + (selected.length - 1) * BOX_GAP;
        let yy        = contentTop + Math.max(0, (contentH - totalH) / 2);

        selected.forEach((key) => {
            const data = this.cardData[key];
            if (!data) return;

            const boxX = cx - w / 2;
            drawRecessedInfoBox(boxX, yy, w, BOX_H, 13);

            const nameCY = yy + BOX_H * 0.29;
            const descCY = yy + BOX_H * 0.70;

            // Huy hiệu màu tròn 3D có viền trắng + điểm sáng (đồng bộ ngôn ngữ 4 ô chỉ số)
            const dot = this.add.graphics().setDepth(6);
            dot.fillStyle(0x4a2504, 0.25);
            dot.fillCircle(boxX + 17, nameCY + 1.2, 7.2);
            dot.fillStyle(data.color, 1);
            dot.fillCircle(boxX + 17, nameCY, 6.8);
            dot.fillStyle(0xffffff, 0.55);
            dot.fillCircle(boxX + 15, nameCY - 2, 2.3);
            dot.lineStyle(1.6, 0xffffff, 0.95);
            dot.strokeCircle(boxX + 17, nameCY, 6.8);
            this._effectObjs.push(dot);

            // Tên thẻ trắng nổi viền nâu đậm (sắc nét trên nền rãnh lõm)
            this._effectObjs.push(this.add.text(boxX + 29, nameCY, data.name, {
                fontFamily: "Signika", fontSize: "14.5px", color: "#ffffff", fontStyle: "bold",
                stroke: "#4f2505", strokeThickness: 2.8,
            }).setOrigin(0, 0.5).setDepth(6));

            // Pill Cooldown + Level bên phải kèm icon xúc xắc nhỏ đồng bộ
            const cd = Number(data.cooldown_seconds || 0);
            const lv = Number(data.level || 1);
            const cdLabel = cd > 0 ? `${cd} lượt · Lv.${lv}` : `Lv.${lv}`;
            const cdTxt = this.add.text(0, nameCY, cdLabel, {
                fontFamily: "Signika", fontSize: "11.5px", color: "#5e3308", fontStyle: "bold",
            }).setOrigin(1, 0.5).setDepth(7);

            const diceKey  = this._getMiniGameDiceTexture();
            const hasDice  = cd > 0 && this.textures.exists(diceKey);
            const diceSz   = hasDice ? 14 : 0;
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
    }

    isCardAlreadySelected(key, excludeSlotIndex) {
        // Kiểm tra xem key đã tồn tại trong selectedSlots ở slot khác với excludeSlotIndex chưa
        for (let i = 0; i < this.selectedSlots.length; i++) {
            if (i !== excludeSlotIndex && this.selectedSlots[i] === key) {
                return true;
            }
        }
        return false;
    }

    // =========================================================================
    // 3. THẺ BÀI TRONG LƯỚI 4×2 — Kèm LV lớn + thanh đáy + ruy-băng "Đã dùng"
    // =========================================================================
    createStyledCard(x, y, key, cardW, cardH) {
        const container = this.add.container(x, y);

        // Bóng đổ nhẹ dưới lá bài cho chiều sâu 3D
        const shadowG = this.add.graphics();
        shadowG.fillStyle(0x4a2e08, 0.24);
        shadowG.fillRoundedRect(2, 4, cardW, cardH, 10);
        container.add(shadowG);

        // Ảnh gốc thẻ bài fit gọn trong cardW × cardH
        const img = this.add.image(cardW / 2, cardH / 2, key);
        const scale = Math.min(cardW / img.width, cardH / img.height);
        img.setScale(scale);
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

    // Hiệu ứng tia sáng khi trang bị thẻ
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
    }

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
    }

    // createDashedPanel GIỮ NGUYÊN (không dùng nữa nhưng để tránh lỗi nếu có gọi)
    createDashedPanel(x, y, w, h, radius) {
        this.createStyledPanel(x, y, w, h, radius);
    }

    async fetchTarots() {
    const res = await fetch(`${SERVER_URL}/tarots`);
    const json = await res.json();

    if (!json.success) {
        throw new Error(json.message || "Không lấy được danh sách tarot");
    }

    return json.data || [];
}

async fetchActiveTarots(userId) {
    const res = await fetch(`${SERVER_URL}/users/${userId}/tarots/active`);
    const json = await res.json();

    if (!json.success) return [];
    return json.active_tarot_ids || [];
}

async saveActiveTarots(userId, tarotIds) {
    const res = await fetch(`${SERVER_URL}/users/${userId}/tarots/active`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ tarotIds })
    });

    return await res.json();
}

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
    };

    return map[effectType] || 0xc08a40;
}

async loadTarotAssetsFromServer() {
    try {
        this.tarotList = await this.fetchTarots();
    } catch (e) {
        console.warn("Failed to load tarots from server:", e);
        this.tarotList = [];
    }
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
            if (r?.success) {
                saveTarotLevels(this, r.levels || {});
                // Thời gian hồi chiêu theo cấp: Lv1 lâu hơn Lv2
                this.tarotList.forEach(t => {
                    const lvl = Number(r.levels?.[t.id]) >= 2 ? 2 : 1;
                    const table = lvl >= 2 ? r.config?.lv2_cooldown : r.config?.lv1_cooldown;
                    const d = this.cardData[`tarot_${t.id}`];
                    if (d) { d.level = lvl; if (table?.[t.id] != null) d.cooldown_seconds = table[t.id]; }
                });
            }
        }
    } catch (e) { /* dùng cấp đã lưu cục bộ */ }

    // Load ảnh theo cấp: Lv1 → Tarot_1, Lv2 → Tarot_2 (texture sai cấp sẽ bị thay)
    const toLoad = this.tarotList.filter(tarot =>
        prepareLevelTexture(this, `tarot_${tarot.id}`, getTarotLevel(this, tarot.id))
    );

    if (!toLoad.length) return;

    await new Promise((resolve) => {
        let loaded = 0;
        const total = toLoad.length;
        const done = () => { if (++loaded >= total) resolve(); };

        this.load.on("filecomplete", done);
        this.load.on("loaderror", (file) => {
            console.warn("Tarot image load error:", file.key, file.src);
            done();
        });
        toLoad.forEach((tarot) => {
            const lv = getTarotLevel(this, tarot.id);
            this.load.image(`tarot_${tarot.id}`, tarotImagePath(tarot.id, lv));
        });
        this.load.start();
    });
    this.tarotList.forEach(t => markLevelTexture(this, `tarot_${t.id}`, getTarotLevel(this, t.id)));
}
}