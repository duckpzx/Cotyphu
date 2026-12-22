import { setupClickSound, playOutSound } from "../utils/clickSound.js";
import { getActiveProfile, getPlayerData }  from "../server/utils/playerData.js";
import { SERVER_URL }   from "../config.js";
import { openTarotUpgradeModal } from "./components/TarotUpgradeModal.js";
import { openQuizSprintModal, openCodexModal, openLabBuffsModal } from "../utils/labModals.js";
import EcoinManager from "../server/utils/ecoinManager.js";
import { preloadWingAnimation, setCharacterWing } from "../utils/wingAnimation.js";
import { createLabWizard, preloadLabWizard } from "./labWizardVfx.js";
import { createLabBackdrop, createLabHeading, createLabStation, preloadLabInterface } from "./labInterface.js";

// ── Tọa độ 6 tảng đá (lấy từ debug mode) ────────────────────────
const PLATFORM_SPOTS = [
  { rx: 0.143, ry: 0.597, label: "Spot 1", flipX: false },
  { rx: 0.2,   ry: 0.439, label: "Spot 2", flipX: false },
  { rx: 0.488, ry: 0.453, label: "Spot 3", flipX: false },
  { rx: 0.657, ry: 0.403, label: "Spot 4", flipX: true  },
  { rx: 0.848, ry: 0.516, label: "Spot 5", flipX: true  },
  { rx: 0.713, ry: 0.606, label: "Spot 6", flipX: true  },
];

export default class LabScene extends Phaser.Scene {
    constructor() { super("LabScene"); }

    // ────────────────────────────────────────────────────────────────
    preload() {
        preloadWingAnimation(this);
        preloadLabInterface(this);
        this.load.image("lab-bg", "assets/scenes/bg_lab_default.png");
        this.load.image("out",    "assets/ui/shared/return.png");

        this._labSceneConfig = null;
        if (this.cache.json.exists("lab_scene_cfg")) {
            this.cache.json.remove("lab_scene_cfg");
        }
        this.load.json("lab_scene_cfg", `/api/assets/scene-config/lab?t=${Date.now()}`);
        this.load.once("filecomplete-json-lab_scene_cfg", (_k, _t, payload) => {
            const sc = payload?.scene;
            if (sc) {
                this._labSceneConfig = sc;
                if (sc.is_custom && sc.image_url) {
                    const tk = `lab-bg-custom-${sc.version || 0}`;
                    if (!this.textures.exists(tk)) this.load.image(tk, `${sc.image_url}?v=${sc.version || 0}`);
                }
            }
        });

        preloadLabWizard(this);

        // Chỉ load nhân vật của mình
        try {
            const profile   = getActiveProfile(this);
            const character = (profile.characterName || "Dark_Oracle").replace(/ /g, "_");
            const skin      = profile.skin_id || 1;
            for (let i = 0; i < 18; i++) {
                const num = String(i).padStart(3, "0");
                const key = `${character}_${skin}_idle_${num}`;
                if (!this.textures.exists(key)) {
                    this.load.image(key,
                        `./assets/characters/${character}/${character}_${skin}/PNG/PNG Sequences/Idle/0_${character}_Idle_${num}.png`
                    );
                }
            }
        } catch(e) {}
    }

    // ────────────────────────────────────────────────────────────────
    create() {
        const { width, height } = this.scale;
        setupClickSound(this);
        this.events.once("shutdown", this.shutdown, this);
        this._pendingMembers = new Map();

        this._memberSprites = {}; // user_id → { sprite, shadow, nameText }
        this._mySpotIndex   = null;

        // ── Tọa độ 6 tảng đá (ưu tiên cấu hình tùy biến từ Admin Studio) ──
        if (Array.isArray(this._labSceneConfig?.spots) && this._labSceneConfig.spots.length === PLATFORM_SPOTS.length) {
            this._spots = this._labSceneConfig.spots.map((s, i) => ({
                ...PLATFORM_SPOTS[i],
                rx: Number(s.x),
                ry: Number(s.y),
            }));
        } else {
            this._spots = PLATFORM_SPOTS;
        }

        // ── Nền (hỗ trợ nền tùy biến từ Admin Studio) ────────────────
        const lVer = this._labSceneConfig?.version || 0;
        const customBgKey = this._labSceneConfig?.is_custom ? `lab-bg-custom-${lVer}` : null;
        const bgKey = (customBgKey && this.textures.exists(customBgKey)) ? customBgKey : "lab-bg";
        const bg = this.add.image(width / 2, height / 2, bgKey);
        bg.setScale(Math.max(width / bg.width, height / bg.height));
        createLabBackdrop(this, width, height);

        // ── Nút Back ─────────────────────────────────────────────────
        const backBtn = this.add.image(48, 48, "out")
            .setScale(0.9).setDepth(202).setInteractive({ cursor: "pointer" });
        backBtn.on("pointerdown", () => {
            playOutSound(this);
            this.tweens.add({ targets: backBtn, scale: 0.7, duration: 80, yoyo: true });
            this.time.delayedCall(160, () => {
                this.cameras.main.fadeOut(200);
                this.cameras.main.once("camerafadeoutcomplete", () => {
                    this.scene.start("LobbyScene");
                });
            });
        });

        createLabHeading(this);

        // ── Phù thủy NPC tại Spot 3 ──────────────────────────────────
        this._spawnWizard(width, height);

        // ── 3 Điểm Nghiên Cứu Học Viện (Quiz 60s • Bách Khoa • Chế Tạo Bùa) ──
        this._buildAcademyControls(width, height);

        // ── Kết nối socket và join Lab ────────────────────────────────
        this._connectAndJoin();
    }

    _buildAcademyControls(width, height) {
        const onEcoinUpdated = (newEcoin) => {
            try { EcoinManager.set(this, newEcoin); } catch {}
        };

        const islands = [
            ["codex", 1, openCodexModal],
            ["quiz", 4, openQuizSprintModal],
            ["craft", 5, openLabBuffsModal],
        ];
        const offset = 105 * Math.min(width / 1128, height / 636);
        for (const [key, index, open] of islands) {
            const spot = this._spots[index];
            const floorY = spot.ry * height + 2;
            createLabStation(this, key, spot.rx * width, Math.max(94, floorY - offset), {
                floorY,
                onOpen: () => open({ scene: this, onEcoinUpdated }),
            });
        }

        createLabStation(this, "raid", width / 2, height - 42);
    }

    // ────────────────────────────────────────────────────────────────
    //  Phù thủy NPC tĩnh tại Spot 3 (không phải player)
    // ────────────────────────────────────────────────────────────────
    _spawnWizard(width, height) {
        const spot = (this._spots || PLATFORM_SPOTS)[2];
        if (!spot) return;
        const scale = Math.min(width / 1920, height / 1080);
        const x = spot.rx * width;
        const y = spot.ry * height;
        const { hitArea, focus, cast } = createLabWizard(this, { x, y, scale, flipX: spot.flipX });
        const openUpgrade = () => {
            if (this._tarotModal) return;
            focus(false);
            cast({ onReveal: () => this.input.enabled && openTarotUpgradeModal(this, {
                onUpgradeSuccess: ({ critical }) => { if (this.sys.isActive()) cast({ critical }); },
            }) });
        };
        const station = createLabStation(this, "upgrade", x, Math.max(95, y - 213 * scale), {
            floorY: y + 39 * scale,
            beamWidthScale: 1.32,
            skipFloorZone: true,
            onOpen: openUpgrade,
            onHover: focus,
        });
        hitArea.on("pointerup", openUpgrade);
        hitArea.on("pointerover", () => station?.setStationHover?.(true));
        hitArea.on("pointerout", () => station?.setStationHover?.(false));
    }

    _connectAndJoin() {
        const pd      = getPlayerData(this);
        const profile = getActiveProfile(this);
        const token   = pd?.token;

        // Dùng lại socket từ registry nếu có
        let socket = this.registry.get("gameSocket");
        this._ownsSocket = !socket;
        if (socket) {
            this._socket = socket;
        } else {
            this._socket = io(SERVER_URL, {
                transports: ["websocket", "polling"],
                reconnection: true,
                reconnectionAttempts: 5,
                auth: { token },
            });
        }

        const charName = (profile.characterName || "Dark_Oracle").replace(/ /g, "_");
        const skin     = profile.skin_id || 1;
        const name     = pd?.user?.name || "Player";

        // Preload frame nhân vật người khác khi cần
        this._charName = charName;
        this._skin     = skin;
        this._myName   = name;

        this._joinLab = () => {
            this._socket.emit("lab:join", { name, charName, skin });
        };

        this._socket.on("connect", this._joinLab);
        if (this._socket.connected) this._joinLab();
        else if (!this._socket.active) this._socket.connect();

        // ── Nhận danh sách phòng khi vào ─────────────────────────────
        this._socket.on("lab:joined", (data) => {
            this._pendingMembers.clear();
            for (const id of Object.keys(this._memberSprites)) this._removeMember(id);
            this._labId      = data.lab_id;
            this._mySpotIndex = data.spot_index;
            this._buildLabInfo(data.lab_id);
            // Spawn tất cả thành viên hiện có
            data.members.forEach(m => this._spawnMember(m));
        });

        // ── Người mới vào ─────────────────────────────────────────────
        this._socket.on("lab:member_joined", (data) => {
            this._spawnMember(data);
            this._showNotice(`${data.name} đã vào phòng`);
        });

        // ── Người rời ────────────────────────────────────────────────
        this._socket.on("lab:member_left", (data) => {
            this._pendingMembers.delete(data.user_id);
            this._removeMember(data.user_id);
        });
    }

    // ────────────────────────────────────────────────────────────────
    //  Hiển thị lab_id góc trên phải
    // ────────────────────────────────────────────────────────────────
    _buildLabInfo(labId) {
        // Không hiển thị mã phòng nữa (giao diện cũ)
        this._labInfoText?.destroy();
        this._labInfoText = null;
    }

    // ────────────────────────────────────────────────────────────────
    //  Spawn nhân vật một thành viên lên đúng spot
    // ────────────────────────────────────────────────────────────────
    _spawnMember(member) {
        const { width, height }  = this.scale;
        const minR = Math.min(width / 1920, height / 1080);

        const spot = (this._spots || PLATFORM_SPOTS)[member.spot_index];
        if (!spot) return;

        const sx = spot.rx * width;
        const sy = spot.ry * height;

        const character = (member.charName || "Dark_Oracle").replace(/ /g, "_");
        const skin      = member.skin || 1;
        const animKey   = `${character}_${skin}_idle`;

        // Load frames nếu chưa có (lazy load)
        const frame0 = `${character}_${skin}_idle_000`;
        if (!this.textures.exists(frame0)) {
            // Load 18 frames rồi spawn sau
            for (let i = 0; i < 18; i++) {
                const num = String(i).padStart(3,"0");
                const k   = `${character}_${skin}_idle_${num}`;
                if (!this.textures.exists(k)) {
                    this.load.image(k,
                        `./assets/characters/${character}/${character}_${skin}/PNG/PNG Sequences/Idle/0_${character}_Idle_${num}.png`
                    );
                }
            }
            this._pendingMembers.set(member.user_id, member);
            this.load.once("complete", () => {
                if (!this.sys.isActive() || this._pendingMembers.get(member.user_id) !== member) return;
                this._pendingMembers.delete(member.user_id);
                if (!this.textures.exists(frame0)) return;
                this._buildAnim(animKey, character, skin);
                this._doSpawnMember(member, sx, sy, minR, animKey);
            });
            this.load.start();
            return;
        }

        this._buildAnim(animKey, character, skin);
        this._doSpawnMember(member, sx, sy, minR, animKey);
    }

    _buildAnim(key, character, skin) {
        if (this.anims.exists(key)) return;
        const frames = [];
        for (let i = 0; i < 18; i++)
            frames.push({ key: `${character}_${skin}_idle_${String(i).padStart(3,"0")}` });
        this.anims.create({ key, frames, frameRate: 12, repeat: -1 });
    }

    _doSpawnMember(member, sx, sy, minR, animKey) {
        // Xóa sprite cũ nếu đã có
        this._removeMember(member.user_id);

        const isMe = Number(member.user_id) === Number(getPlayerData(this)?.user?.id);
        const spot = (this._spots || PLATFORM_SPOTS)[member.spot_index];
        const shouldFlip = spot?.flipX ?? false;

        const character = (member.charName || "Dark_Oracle").replace(/ /g, "_");
        const skin      = member.skin || 1;
        const frame0    = `${character}_${skin}_idle_000`;

        const sprite = this.add.sprite(sx, sy, frame0)
            .setScale(0.29 * minR).setOrigin(0.5, 0.8).setDepth(10 + (isMe ? 1 : 0))
            .setFlipX(shouldFlip);
        if (this.anims.exists(animKey)) sprite.play(animKey);

        // Viền sáng cho mình
        if (isMe) {
            sprite.setTint(0xeeffee);
        }

        const shadow = this.add.ellipse(sx, sy + 5, 44 * minR, 15 * minR, 0x000000, 0.32)
            .setOrigin(0.5).setDepth(9);

        const nameColor = isMe ? "#ffff88" : "#ffffff";
        const nameText  = this.add.text(sx, sy - 178 * minR, member.name || "Player", {
            fontFamily: "Signika", fontSize: Math.round(27 * minR) + "px",
            color: nameColor, fontStyle: "bold",
            stroke: "#000000", strokeThickness: 5,
            shadow: { offsetX: 0, offsetY: 2, color: "#000000", blur: 3, fill: true },
            resolution: 2,
        }).setOrigin(0.5).setDepth(12);

        this._memberSprites[member.user_id] = { sprite, shadow, nameText };

        // Hiệu ứng nhảy xuống khi xuất hiện
        const origY = sy;
        sprite.y = sy - 80 * minR;
        sprite.setAlpha(0);
        const activeWingId = member.active_wing_id ?? (isMe ? getPlayerData(this)?.user?.active_wing_id : undefined);
        setCharacterWing(this, sprite, character, skin, activeWingId, member.user_id);
        this.tweens.add({
            targets: sprite, y: origY, alpha: 1,
            duration: 400, ease: "Bounce.easeOut",
        });
    }

    // ────────────────────────────────────────────────────────────────
    _removeMember(userId) {
        const existing = this._memberSprites[userId];
        if (!existing) return;
        try { existing.sprite?.destroy();   } catch(e) {}
        try { existing.shadow?.destroy();   } catch(e) {}
        try { existing.nameText?.destroy(); } catch(e) {}
        try { existing.meTag?.destroy();    } catch(e) {}
        delete this._memberSprites[userId];
    }

    _leaveLabRoom() {
        if (this._socket) {
            try { this._socket.emit("lab:leave"); } catch(e) {}
        }
    }

    _showNotice(msg) {
        const { width, height } = this.scale;
        const t = this.add.text(width / 2, height - 94, msg, {
            fontFamily: "Signika", fontSize: "16px",
            color: "#aaffdd", stroke: "#000", strokeThickness: 3,
            backgroundColor: "#00000077", padding: { x: 12, y: 5 },
        }).setOrigin(0.5).setDepth(300).setAlpha(0);
        this.tweens.add({ targets: t, alpha: 1, duration: 200,
            onComplete: () => this.time.delayedCall(2500, () => {
                this.tweens.add({ targets: t, alpha: 0, duration: 300,
                    onComplete: () => { try { t.destroy(); } catch(e){} }
                });
            })
        });
    }

    shutdown() {
        this._leaveLabRoom();
        // Cleanup sprites
        Object.values(this._memberSprites || {}).forEach(s => {
            try { s.sprite?.destroy();   } catch(e) {}
            try { s.shadow?.destroy();   } catch(e) {}
            try { s.nameText?.destroy(); } catch(e) {}
            try { s.meTag?.destroy();    } catch(e) {}
        });
        this._memberSprites = {};
        // Tắt các socket listeners của lab để không bị duplicate
        if (this._socket) {
            this._socket.off("connect", this._joinLab);
            if (this._ownsSocket) this._socket.disconnect();
            this._socket.off("lab:joined");
            this._socket.off("lab:member_joined");
            this._socket.off("lab:member_left");
        }
    }
}
