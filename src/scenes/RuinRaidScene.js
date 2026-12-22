import { createForestRunner, playForestImpact, preloadForestRunner } from "./roomList/ForestDuelArt.js";
import { createCandyPillButton } from "../utils/candyButton.js";
import { drawCreamBoxPanel, drawCreamModalPanel } from "../utils/creamPanel.js";
import { playBoardDiceSound, setupClickSound } from "../utils/clickSound.js";
import {
  BOSS_TILE, RAID_BOSSES, RAID_COLUMNS, RAID_ROWS, RAID_SKILLS, RAID_MAX_CHARGE,
  RAID_MAX_HEALTH, RAID_MAX_BOSS, RAID_TURN_LIMIT, SUPPLY, TOWERS,
  previewRaidTurn, raidAttackDamage, raidLayout, raidSkillCost,
  raidStarRating, raidTargets, raidThreat, resolveRaid, rollRaid, sameTile, startRaid, tileKey,
} from "../shared/ruinRaid.js";
import { TRAIL_EDGES, trailSegment } from "../shared/ruinRaidTrail.js";

const LEFT = 10;
const TOP = 70;
const BOARD_W = 1108;
const BOARD_H = 448;
const CELL_W = BOARD_W / RAID_COLUMNS;
const CELL_H = BOARD_H / RAID_ROWS;
const RUNNER_OFFSET = 12;
const TAG_OFFSET = 10;
const FONT = "Signika";

const fromGridTile = ({ x, y }) => ({ x: LEFT + (x + 0.5) * CELL_W, y: TOP + (y + 0.5) * CELL_H });

const TILE_ROOT = "assets/gameplay/ruin_raid/tiles/";
const BOSS_ROOT = "assets/gameplay/ruin_raid/monsters/";
const BOSS_KEYS = Object.keys(RAID_BOSSES);

const TRAIL_ART_TOP = 110;
const TRAIL_SCALE = BOARD_H / 800;
const TRAIL_W = Math.round(1536 * TRAIL_SCALE); // ~860px
const TRAIL_CARD_LEFT = LEFT + TRAIL_W + 10;
const TRAIL_CARD_W = BOARD_W - TRAIL_W - 10;   // ~238px

const SITE_BADGES = {
  mill:    { short: "+2 Bước", color: "#0b6e4f" },
  inn:     { short: "+4 Máu",  color: "#15803d" },
  camp:    { short: "Khiên 0", color: "#1d4ed8" },
  crystal: { short: "+2 Nộ",   color: "#7e22ce" },
};

const PROPS = {
  camp: "prop_camp", tree: "prop_tree", chest: "prop_chest",
  tower: "prop_tower", castle: "prop_castle", bush: "prop_bush",
};

const BOSS_ANIMS = {
  idle:   { start: 0,  end: 7,  frameRate: 9,  repeat: -1 },
  attack: { start: 8,  end: 12, frameRate: 10, repeat: 0 },
  hurt:   { start: 13, end: 17, frameRate: 14, repeat: 0 },
  dying:  { start: 18, end: 23, frameRate: 10, repeat: 0 },
};

export default class RuinRaidScene extends Phaser.Scene {
  constructor() { super("RuinRaidScene"); }

  init(data) {
    const bossId = data?.bossId;
    this.bossId = BOSS_KEYS.includes(bossId) ? bossId : BOSS_KEYS[0];
    this.bossTexture = `raid_monster_${this.bossId}`;
    this.mapId = data?.mapId === "grid" ? "grid" : "trail";
  }

  preload() {
    preloadForestRunner(this);
    const image = (key, path) => {
      if (!this.textures.exists(key)) this.load.image(key, encodeURI(path));
    };
    image("raid_back", "assets/ui/shared/return.png");
    image("raid_help", "assets/ui/shared/question.png");
    image("close_btn", "assets/ui/shared/close.png");
    if (this.mapId === "trail") image("raid_two_towers", "assets/gameplay/ruin_raid/den_hai_thap.png");
    image("raid_grass", `${TILE_ROOT}ground_grass.png`);
    image("raid_sand", `${TILE_ROOT}ground_sand.png`);
    image("raid_top", `${TILE_ROOT}ground_top.png`);
    image("raid_bottom", `${TILE_ROOT}ground_bottom.png`);
    for (let i = 1; i <= 6; i++) image(`dice_${i}`, `assets/gameplay/dice/normal/dice_${i}.png`);
    for (const [name, file] of Object.entries(PROPS)) image(`raid_${name}`, `${TILE_ROOT}${file}.png`);
    if (!this.textures.exists(this.bossTexture)) {
      this.load.spritesheet(this.bossTexture, `${BOSS_ROOT}${this.bossId}.webp`, { frameWidth: 280, frameHeight: 240 });
    }
  }

  create() {
    this.cameras.main.resetFX();
    setupClickSound(this);
    this.raid = startRaid(this.bossId, this.mapId);
    this.layout = raidLayout(this.raid);
    this.skill = "strike";
    this.target = null;
    this.animating = false;
    this.raidUI = [];
    this.helpUI = [];

    this.add.rectangle(564, 318, 1128, 636, 0x0e2530);

    // Thanh tiêu đề trên cùng
    const header = this.add.graphics().setDepth(20);
    header.fillStyle(0x133842, 1).fillRoundedRect(LEFT, 8, BOARD_W, 54, 13);
    header.lineStyle(2, 0xd9bc76, 1).strokeRoundedRect(LEFT, 8, BOARD_W, 54, 13);

    this.add.image(40, 35, "raid_back").setDisplaySize(40, 40).setDepth(22)
      .setInteractive({ cursor: "pointer" })
      .on("pointerup", () => this.scene.start("LabScene"));

    this.text(68, 25, "ĐỘT KÍCH DI TÍCH", 20, "#fff4d1", 22).setOrigin(0, 0.5).setStroke("#0f2b3a", 4);

    this.mapSwitch = this.text(68, 46, "", 12.5, "#8ef0f5", 22).setOrigin(0, 0.5);
    this.mapSwitch.on("pointerup", () => {
      if (this.animating || (this.raid.round !== 1 && !["win", "loss"].includes(this.raid.phase))) return;
      if (this.raid.phase === "move") return;
      this.scene.restart({ bossId: this.bossId, mapId: this.mapId === "trail" ? "grid" : "trail" });
    });

    this.add.image(1086, 30, "raid_help").setDisplaySize(29, 29).setDepth(22)
      .setInteractive({ cursor: "pointer" })
      .on("pointerup", () => this.showRules());
    this.text(1086, 51, "Luật chơi", 10.5, "#e5f9f6", 22);

    this.makeBoard();
    drawCreamBoxPanel(this, { left: LEFT, top: 526, width: BOARD_W, height: 102, depth: 2, radius: 15 });

    // Boss sprite + animations
    const bossPt = this.boardPoint(this.layout.boss);
    for (const [anim, { start, end, frameRate, repeat }] of Object.entries(BOSS_ANIMS)) {
      const key = this.bossAnimation(anim);
      if (!this.anims.exists(key)) {
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(this.bossTexture, { start, end }),
          frameRate,
          repeat,
        });
      }
    }
    const bossSize = this.mapId === "trail" ? [156, 134] : [220, 190];
    this.boss = this.add.sprite(
      bossPt.x,
      bossPt.y + (this.mapId === "trail" ? 4 : 18),
      this.bossTexture,
      0
    ).setDisplaySize(...bossSize).setOrigin(0.5, 0.78).setDepth(15).play(this.bossAnimation("idle"));

    const heroPt = this.boardPoint(this.raid.hero);
    const size = this.mapId === "trail" ? 90 : 112;
    this.hero = createForestRunner(this, heroPt.x, heroPt.y, 12);
    this.hero.sprite.setPosition(heroPt.x, heroPt.y + RUNNER_OFFSET).setDisplaySize(size, size);
    this.hero.shadow.setPosition(heroPt.x, heroPt.y + RUNNER_OFFSET - 2).setDisplaySize(size * 0.32, size * 0.11);
    this.hero.tag = this.runnerLabel(this.hero, "Bạn", "#ffefb6");

    this.refresh();
  }

  bossAnimation(name) {
    return `${this.bossTexture}_${name}`;
  }

  switchBoss() {
    if (this.animating) return;
    const next = BOSS_KEYS[(BOSS_KEYS.indexOf(this.bossId) + 1) % BOSS_KEYS.length];
    this.scene.restart({ bossId: next, mapId: this.mapId });
  }

  boardPoint(cell) {
    if (this.mapId === "trail") {
      return {
        x: LEFT + cell.x * TRAIL_SCALE,
        y: TOP + (cell.y - TRAIL_ART_TOP) * TRAIL_SCALE,
      };
    }
    return fromGridTile(cell);
  }

  text(x, y, value, size, color, depth = 7, wrap = 700) {
    return this.add.text(x, y, value, {
      fontFamily: FONT,
      fontSize: `${size}px`,
      color,
      fontStyle: "bold",
      wordWrap: { width: wrap },
      align: "center",
      resolution: 2,
    }).setOrigin(0.5).setDepth(depth);
  }

  runnerLabel(runner, name, color) {
    return this.text(runner.sprite.x, runner.sprite.y + TAG_OFFSET, name, 11.5, color, 17)
      .setBackgroundColor("#122e33").setPadding(5, 1, 5, 1);
  }

  makeBoard() {
    if (this.mapId === "trail") {
      this.makeTrailBoard();
      return;
    }
    this.add.rectangle(564, TOP + BOARD_H / 2, BOARD_W + 6, BOARD_H + 6, 0x38482c)
      .setStrokeStyle(2, 0xd8b675).setDepth(1);
    const ground = this.add.container(0, 0).setDepth(2);
    for (let y = 0; y < RAID_ROWS; y++) {
      for (let x = 0; x < RAID_COLUMNS; x++) {
        const pt = fromGridTile({ x, y });
        const kind = y === 0 || y === RAID_ROWS - 1 ? "grass" : y === 1 ? "top" : y === RAID_ROWS - 2 ? "bottom" : "sand";
        ground.add(
          this.add.image(pt.x, pt.y, `raid_${kind}`)
            .setDisplaySize(CELL_W + 0.5, CELL_H + 0.5)
            .setTint((x + y) % 2 === 0 ? 0xf3efd8 : 0xffffff)
        );
      }
    }
    const prop = (name, x, y, max, depth = 4) => {
      const img = this.add.image(x, y, `raid_${name}`).setDepth(depth);
      return img.setScale(Math.min(max / img.width, max / img.height));
    };
    const scenery = (name, tile, size, opacity) => {
      const { x, y } = fromGridTile(tile);
      prop(name, x, y, size).setAlpha(opacity);
    };
    scenery("tree", { x: 0, y: 0 }, 72, 0.65);
    scenery("castle", { x: 8, y: 0 }, 91, 0.66);
    scenery("tree", { x: 10, y: 0 }, 74, 0.65);
    scenery("bush", { x: 0, y: 5 }, 64, 0.55);
    scenery("camp", { x: 2, y: 5 }, 34, 0.78);
    scenery("bush", { x: 10, y: 5 }, 64, 0.55);

    const arena = fromGridTile(BOSS_TILE);
    this.add.ellipse(arena.x, arena.y + 3, 86, 46, 0x413226, 0.52)
      .setStrokeStyle(2, 0xd8a86c).setDepth(4);

    const supply = fromGridTile(SUPPLY);
    this.chest = prop("chest", supply.x, supply.y - 10, 44, 9);
    this.towers = TOWERS.map(tile => {
      const { x, y } = fromGridTile(tile);
      return prop("tower", x, y - 10, 62, 9);
    });
  }

  makeTrailBoard() {
    this.add.rectangle(LEFT + TRAIL_W / 2, TOP + BOARD_H / 2, TRAIL_W + 4, BOARD_H + 4, 0x38482c)
      .setStrokeStyle(2, 0xd8b675).setDepth(1);

    const crop = this.make.graphics({ add: false });
    crop.fillStyle(0xffffff).fillRect(LEFT, TOP, TRAIL_W, BOARD_H);
    const mask = crop.createGeometryMask();
    this.add.image(LEFT, TOP - TRAIL_ART_TOP * TRAIL_SCALE, "raid_two_towers")
      .setOrigin(0, 0).setScale(TRAIL_SCALE).setDepth(2).setMask(mask);
    this.events.once("shutdown", () => { mask.destroy(); crop.destroy(); });

    // Vẽ đường mòn phụ nối trại tiếp tế và sân trong
    const tracks = this.add.graphics().setDepth(3);
    for (const edge of TRAIL_EDGES.filter(link => link.footpath)) {
      const points = [edge.from, ...edge.via, edge.to].map(cell => this.boardPoint(cell));
      tracks.lineStyle(12, 0x62502f, 0.34).strokePoints(points);
      tracks.lineStyle(7, 0xe8c786, 0.88).strokePoints(points);
    }

    // Bảng Chỉ Huy Chiến Thuật bên phải
    drawCreamBoxPanel(this, {
      left: TRAIL_CARD_LEFT, top: TOP, width: TRAIL_CARD_W, height: BOARD_H, depth: 2, radius: 14,
    });

    const marker = (cell, tint, size) => {
      const { x, y } = this.boardPoint(cell);
      return this.add.ellipse(x, y + 6, size, 15, tint, 0.38).setStrokeStyle(2, tint, 0.88).setDepth(5);
    };
    this.towers = this.layout.towers.map(cell => marker(cell, 0x45e6ff, 44));
    this.chest = marker(this.layout.supply, 0x6ef07a, 40);
  }

  button(x, y, w, label, variant, onClick, disabled = false, h = 35, fontSize = 14) {
    this.raidUI.push(...createCandyPillButton(this, {
      x, y, w, h, label, variant, fontSize, depth: 18, zoneDepth: 19, onClick, disabled,
    }).objects);
  }

  refresh() {
    this.raidUI.splice(0).forEach(object => { try { object.destroy(); } catch {} });
    const state = this.raid;
    const add = object => { this.raidUI.push(object); return object; };
    const label = (...args) => add(this.text(...args));
    const towerCount = state.towers.filter(Boolean).length;
    const ended = state.phase === "win" || state.phase === "loss";
    const available = !this.animating && state.phase === "move" ? raidTargets(state) : null;
    const plan = this.target && available ? previewRaidTurn(state, this.target, this.skill) : null;
    const canChangeMap = !this.animating && (ended || (state.round === 1 && state.phase === "roll"));
    const mapName = this.mapId === "trail" ? "Làng Hai Tháp" : "Đền Hai Trụ";
    this.mapSwitch.setText(canChangeMap ? `Chơi đơn · ${mapName} ⇄` : `Chơi đơn · ${mapName}`);
    if (canChangeMap) this.mapSwitch.setInteractive({ cursor: "pointer" });
    else this.mapSwitch.disableInteractive();

    this.drawHeaderStatus(add, label, towerCount);

    if (this.mapId === "trail") {
      this.drawTrailNodes(add, label, ended, available, plan);
      this.drawTrailSidebar(add, label);
    } else {
      this.drawGridCells(add, label, ended, available, plan);
    }

    this.drawBottomDock(add, label, towerCount, ended, plan);
  }

  drawHeaderStatus(add, label, towerCount) {
    const state = this.raid;
    const boss = RAID_BOSSES[this.bossId];
    const maxHp = state.maxHealth || RAID_MAX_HEALTH;
    const maxBoss = state.maxBoss || RAID_MAX_BOSS;
    const furious = state.boss <= Math.floor(maxBoss / 2);
    const g = add(this.add.graphics().setDepth(21));

    const meter = (cx, title, val, max, col) => {
      label(cx, 24, `${title}: ${val}/${max}`, 13.5, "#fff5d5", 22);
      g.fillStyle(0x0a212c, 1).fillRoundedRect(cx - 76, 41, 152, 9, 4.5);
      if (val > 0) g.fillStyle(col, 1).fillRoundedRect(cx - 76, 41, Math.max(8, 152 * val / max), 9, 4.5);
      g.lineStyle(1, 0xffffff, 0.22).strokeRoundedRect(cx - 76, 41, 152, 9, 4.5);
    };

    meter(348, "Máu của bạn", state.health, maxHp, state.health <= 4 ? 0xf43f5e : 0x4ade80);
    meter(540, boss.name, state.boss, maxBoss, furious ? 0xf97316 : 0xfbbf24);

    // Thanh trạng thái mục tiêu ngắn gọn
    const objTxt = towerCount
      ? `MỤC TIÊU · PHÁ ${towerCount} THÁP CÒN LẠI`
      : state.cracked
        ? "THỦ HỘ NỨT GIÁP · LÔI KÍCH MẠNH HƠN"
        : "MỤC TIÊU · HẠ THỦ HỘ";
    label(824, 24, objTxt, 13, towerCount ? "#fde68a" : state.cracked ? "#e9d5ff" : "#86efac", 22);

    const attack = state.boss > 0
      ? `Đòn sắp tung: ${furious ? boss.fury : boss.attack} (−${raidAttackDamage(state)} máu)`
      : "Thủ Hộ đã gục ngã";
    label(824, 45, `Lượt ${Math.min(state.round, RAID_TURN_LIMIT)}/${RAID_TURN_LIMIT} · ${attack}`,
      12.5, furious && state.boss > 0 ? "#fca5a5" : "#cfe9ec", 22);
  }

  // ===== BẢNG CHỈ HUY CHIẾN THUẬT BÊN PHẢI (LÀNG HAI THÁP) =====
  drawTrailSidebar(add, label) {
    const state = this.raid;
    const sx = TRAIL_CARD_LEFT + 14;
    const sw = TRAIL_CARD_W - 28;
    const cx = TRAIL_CARD_LEFT + TRAIL_CARD_W / 2;
    const g = add(this.add.graphics().setDepth(5));

    // 1. Tiêu đề bảng
    label(cx, TOP + 22, "PHÁ THÁP, HẠ THỦ HỘ", 14, "#4a2400", 7);
    g.lineStyle(1.2, 0xc9ab70, 0.7).lineBetween(sx, TOP + 36, sx + sw, TOP + 36);

    // 2. Tiến độ 2 Tháp giáp
    label(sx, TOP + 50, "ĐỨNG VÀO ĐIỂM THÁP ĐỂ PHÁ", 11, "#7c4d15", 7).setOrigin(0, 0.5);
    const towerNames = ["Tháp Tây", "Tháp Đông"];
    towerNames.forEach((name, i) => {
      const active = state.towers[i];
      const bx = sx + i * (sw / 2 + 4);
      const bw = sw / 2 - 4;
      g.fillStyle(active ? 0x164e63 : 0xd9ecd5, 1).fillRoundedRect(bx, TOP + 61, bw, 28, 8);
      g.lineStyle(1.4, active ? 0x38bdf8 : 0x22c55e, 0.9).strokeRoundedRect(bx, TOP + 61, bw, 28, 8);
      label(bx + bw / 2, TOP + 75, active ? `${name}: SÁNG` : `${name}: TẮT ✓`, 11.5,
        active ? "#e0f2fe" : "#166534", 7);
    });

    // 3. Thanh Nộ (6 viên ngọc phát sáng)
    label(sx, TOP + 106, `NỘ CHIÊU THỨC (${state.charge}/${RAID_MAX_CHARGE})`, 11, "#7c4d15", 7).setOrigin(0, 0.5);
    const orbGap = sw / RAID_MAX_CHARGE;
    for (let i = 0; i < RAID_MAX_CHARGE; i++) {
      const ox = sx + orbGap * i + orbGap / 2;
      const oy = TOP + 126;
      const filled = i < state.charge;
      g.fillStyle(filled ? 0xf59e0b : 0xd6c49e, 1).fillCircle(ox, oy, 11);
      g.lineStyle(2, filled ? 0xfff3b0 : 0xa38756, 0.95).strokeCircle(ox, oy, 11);
      if (filled) g.fillStyle(0xffffff, 0.55).fillCircle(ox - 3, oy - 3, 3.5);
    }

    label(sx, TOP + 153, "HỒI MÁU & HIỆU ỨNG", 11, "#7c4d15", 7).setOrigin(0, 0.5);
    const buffs = [];
    if (state.cracked) buffs.push({ txt: "Boss Nứt Giáp (Lôi Kích 9 ST!)", bg: 0x6b21a8, fg: "#f3e8ff" });
    if (state.wind) buffs.push({ txt: "Bước Gió: +2 bước lượt sau", bg: 0x0f766e, fg: "#ccfbf1" });
    if (state.campShield) buffs.push({ txt: "Khiên Trại: Phản Khiên 0 Nộ", bg: 0x1d4ed8, fg: "#dbeafe" });
    if (state.conduit) buffs.push({ txt: "Dẫn Sét: Bắn Boss từ Trụ Pha Lê", bg: 0x7e22ce, fg: "#f3e8ff" });
    buffs.unshift({
      txt: `Nhà hồi sức: còn ${state.healsLeft ?? 0}/2 lần (+4 máu)`,
      bg: (state.healsLeft ?? 0) > 0 ? 0x854d0e : 0x78716c,
      fg: "#fef9c3",
    });

    let by = TOP + 165;
    buffs.slice(0, 4).forEach((b) => {
      g.fillStyle(b.bg, 0.92).fillRoundedRect(sx, by, sw, 24, 7);
      label(cx, by + 12, b.txt, 11, b.fg, 7);
      by += 28;
    });

    // 5. Chú giải các điểm có thể chọn trên bản đồ
    const tipY = TOP + 286;
    g.fillStyle(0xf2e1b8, 0.95).fillRoundedRect(sx, tipY, sw, 56, 9);
    g.lineStyle(1.2, 0xc7a35e, 0.85).strokeRoundedRect(sx, tipY, sw, 56, 9);
    label(sx + 8, tipY + 12, "SAU KHI TUNG XÚC XẮC", 10.5, "#854d0e", 7).setOrigin(0, 0.5);
    label(sx + 8, tipY + 23, "Viền sáng: tới được.\nSố đỏ: máu mất nếu dừng ở đó.", 11.5, "#4a2400", 7, sw - 16).setOrigin(0, 0).setAlign("left");

    // 6. Nhật ký lượt gần nhất
    const logY = TOP + 350;
    g.fillStyle(0xfff9ea, 0.92).fillRoundedRect(sx, logY, sw, 86, 9);
    g.lineStyle(1, 0xd4b67c, 0.75).strokeRoundedRect(sx, logY, sw, 86, 9);
    label(sx + 8, logY + 12, "DIỄN BIẾN GẦN NHẤT", 10.5, "#7c4d15", 7).setOrigin(0, 0.5);
    const logLines = state.lines.slice(-3).join("\n");
    label(sx + 8, logY + 23, logLines, 11, "#3f2710", 7, sw - 16).setOrigin(0, 0).setAlign("left");
  }

  // ===== VẼ CÁC ĐIỂM ĐƯỜNG ĐI TRỰC QUAN TRÊN BẢN ĐỒ LÀNG HAI THÁP =====
  drawTrailNodes(add, label, ended, available, plan) {
    const state = this.raid;
    const g = add(this.add.graphics().setDepth(6));
    const nodes = this.layout.nodes || [];

    const path = plan?.heroPath ?? [];
    for (let i = 1; i < path.length; i++) {
      const points = [path[i - 1], ...trailSegment(path[i - 1], path[i])].map(tile => this.boardPoint(tile));
      g.lineStyle(7, 0x102731, 0.48).strokePoints(points);
      g.lineStyle(4, 0xffdf6b, 0.94).strokePoints(points);
      const { x, y } = points.at(-1);
      label(x, y, String(i), 11, "#fff4c7", 10).setStroke("#3c2e1b", 3);
    }

    // 2. Đánh dấu từng điểm nút trên bản đồ
    nodes.forEach((node) => {
      const pt = this.boardPoint(node);
      const key = tileKey(node);
      const reachable = available?.has(key);
      const chosen = Boolean(this.target && sameTile(this.target, node));
      const threat = !ended && raidThreat(state, node);
      const isHeroHere = sameTile(state.hero, node);

      // Xem trước nhanh tác dụng khi đi tới ô này với chiêu đang chọn
      const nodePlan = reachable ? previewRaidTurn(state, node, this.skill) : null;
      const canHitBoss = Boolean(nodePlan?.damage);
      const canKillTower = Boolean(nodePlan?.towers?.some((active, i) => state.towers[i] && !active));

      // Vòng nền nút
      const radius = chosen ? 19 : reachable ? 16 : 11;
      const fillCol = chosen
        ? 0xfacc15
        : threat
          ? 0xdc2626
          : canHitBoss
            ? 0xf59e0b
            : reachable
              ? 0x10b981
              : 0x1e293b;
      const fillAlpha = chosen ? 0.55 : threat ? 0.45 : reachable ? 0.42 : 0.25;
      const strokeCol = chosen
        ? 0xfff7ad
        : canHitBoss
          ? 0xfde047
          : threat
            ? 0xff858d
            : reachable
              ? 0x86efac
              : 0xe2e8f0;

      g.fillStyle(fillCol, fillAlpha).fillCircle(pt.x, pt.y, radius);
      g.lineStyle(chosen ? 3.5 : reachable || threat ? 2.4 : 1.4, strokeCol, chosen || reachable || threat ? 0.98 : 0.65)
        .strokeCircle(pt.x, pt.y, radius);

      // Nhãn địa danh / buff / sát thương trực quan
      if (threat && reachable) {
        g.fillStyle(0x991b1b, 0.96).fillRoundedRect(pt.x - 15, pt.y - radius - 17, 30, 16, 6);
        label(pt.x, pt.y - radius - 9, `−${raidAttackDamage(state)}`, 11, "#fff1f2", 11);
      }

      if (canKillTower) {
        label(pt.x, pt.y + radius + 11, "PHÁ THÁP", 10.5, "#ecfeff", 11)
          .setBackgroundColor("#0e7490").setPadding(5, 1, 5, 1);
      } else if (canHitBoss) {
        label(pt.x, pt.y + radius + 11, `Thủ Hộ −${nodePlan.damage}`, 10.5, "#fffbeb", 11)
          .setBackgroundColor(nodePlan.comboTriggered ? "#7e22ce" : "#b45309").setPadding(5, 1, 5, 1);
      } else if (node.id && SITE_BADGES[node.id]) {
        const visited = node.id === "inn"
          ? (state.healsLeft ?? 0) <= 0
          : state.visitedSites.includes(node.id);
        if (!visited) {
          const info = SITE_BADGES[node.id];
          label(pt.x, pt.y + radius + 10, info.short, 10, "#ffffff", 10)
            .setBackgroundColor(info.color).setPadding(4, 1, 4, 1);
        }
      } else if (node.label && !isHeroHere && (node.id === "westTower" || node.id === "eastTower")) {
        const idx = node.id === "westTower" ? 0 : 1;
        label(pt.x, pt.y + radius + 10, state.towers[idx] ? node.label : "Đã tắt", 10, "#f8fafc", 10)
          .setBackgroundColor(state.towers[idx] ? "#164e63" : "#475569").setPadding(4, 1, 4, 1);
      }

      if (reachable) {
        add(this.add.zone(pt.x, pt.y, 44, 44).setDepth(16).setInteractive({
          hitArea: new Phaser.Geom.Circle(22, 22, 22),
          hitAreaCallback: Phaser.Geom.Circle.Contains,
          cursor: "pointer",
        }))
          .on("pointerup", () => this.selectTarget(node));
      }
    });

    // Vòng mục tiêu khi chiêu đang nhắm vào Tháp hoặc Boss
    if (plan && !plan.issue && (plan.damage > 0 || plan.towerTarget >= 0)) {
      const tgt = plan.towerTarget >= 0 ? this.layout.towers[plan.towerTarget] : this.layout.boss;
      const pt = this.boardPoint(tgt);
      g.lineStyle(3.2, this.skill === "lightning" ? 0xc084fc : 0xfde047, 0.98).strokeCircle(pt.x, pt.y, 26);
    }

    // Cập nhật độ sáng 2 Tháp & Nhà hồi sức
    this.layout.towers.forEach((_, i) => {
      this.towers[i]?.setAlpha(state.towers[i] ? 1 : 0.25);
    });
    this.chest?.setAlpha((state.healsLeft ?? 0) > 0 ? 1 : 0.25);

    // Nhãn trạng thái ngay dưới chân Boss
    if (state.boss > 0) {
      const bp = this.boardPoint(this.layout.boss);
      const bossTag = state.towers.some(Boolean)
        ? "Giáp Tháp (−50% ST)"
        : state.cracked ? "ĐANG NỨT GIÁP!" : "VỠ GIÁP (×2 ST)";
      label(bp.x, bp.y + 18, bossTag, 11, "#fffbeb", 16)
        .setBackgroundColor(state.towers.some(Boolean) ? "#7c2d12" : state.cracked ? "#6b21a8" : "#15803d")
        .setPadding(6, 1, 6, 2);
    }
  }

  // ===== VẼ LƯỚI CHIẾN THUẬT CHO BẢN ĐỒ ĐỀN HAI TRỤ (GRID) =====
  drawGridCells(add, label, ended, available, plan) {
    const state = this.raid;
    const g = add(this.add.graphics().setDepth(5));
    const path = plan?.heroPath.slice(1) ?? [];

    for (let y = 0; y < RAID_ROWS; y++) {
      for (let x = 0; x < RAID_COLUMNS; x++) {
        const cell = { x, y };
        const pt = fromGridTile(cell);
        const left = pt.x - CELL_W / 2 + 2;
        const top = pt.y - CELL_H / 2 + 2;
        const threat = !ended && raidThreat(state, cell);
        const reachable = available?.has(`${x},${y}`);
        const chosen = Boolean(this.target && sameTile(this.target, cell));
        const onPath = path.some(tile => sameTile(tile, cell));
        const blocked = sameTile(BOSS_TILE, cell);
        const nodePlan = reachable ? previewRaidTurn(state, cell, this.skill) : null;
        const canHit = Boolean(nodePlan?.damage);

        g.fillStyle(threat ? 0xb91c1c : canHit ? 0xd97706 : onPath ? 0x10b981 : 0x1e293b,
          threat || onPath ? 0.42 : canHit || blocked ? 0.34 : 0.10)
          .fillRoundedRect(left, top, CELL_W - 4, CELL_H - 4, 7);

        const border = chosen || canHit ? 0xfde047 : reachable ? 0x86efac : threat ? 0xfca5a5 : 0x334155;
        g.lineStyle(chosen ? 4 : reachable || canHit ? 2 : 1, border, threat || reachable || chosen || canHit ? 0.95 : 0.42)
          .strokeRoundedRect(left, top, CELL_W - 4, CELL_H - 4, 7);

        if (threat && reachable) {
          g.fillStyle(0x7f1d1d, 0.94).fillRoundedRect(left + 5, top + 5, 28, 17, 5);
          label(left + 19, top + 13.5, `−${raidAttackDamage(state)}`, 11.5, "#fff2d4", 9);
        }
        if (canHit) {
          const dmgTag = `Thủ Hộ −${nodePlan.damage}`;
          label(pt.x, top + 13, dmgTag, 11, "#fffbeb", 9)
            .setBackgroundColor(nodePlan.comboTriggered ? "#7e22ce" : "#b45309").setPadding(4, 1, 4, 1);
        }

        if (reachable) {
          add(this.add.zone(pt.x, pt.y, CELL_W - 4, CELL_H - 4).setDepth(16).setInteractive({ cursor: "pointer" }))
            .on("pointerup", () => this.selectTarget(cell));
        }
      }
    }

    let previous = fromGridTile(state.hero);
    path.forEach((tile, i) => {
      const pt = fromGridTile(tile);
      g.lineStyle(4, 0xffdf6b, 0.88).lineBetween(previous.x, previous.y, pt.x, pt.y);
      label(pt.x, pt.y, String(i + 1), 11, "#fff4c7", 10).setStroke("#3c2e1b", 3);
      previous = pt;
    });

    if (plan && !plan.issue && (plan.damage > 0 || plan.towerTarget >= 0)) {
      const pt = fromGridTile(plan.towerTarget >= 0 ? TOWERS[plan.towerTarget] : BOSS_TILE);
      g.lineStyle(3, this.skill === "lightning" ? 0xc084fc : 0xfde047, 0.96).strokeCircle(pt.x, pt.y, 24);
    }

    const tileTag = (tile, val, bg) => {
      const { x, y } = fromGridTile(tile);
      return label(x, y + CELL_H / 2 - 11, val, 11.5, "#fff6d4", 10).setBackgroundColor(bg).setPadding(6, 1, 6, 2);
    };
    TOWERS.forEach((tile, i) => {
      this.towers[i]?.setAlpha(state.towers[i] ? 1 : 0.35);
      tileTag(tile, `Tháp ${i + 1}${state.towers[i] ? "" : " · Tắt ✓"}`, state.towers[i] ? "#164e63" : "#475569");
    });
    this.chest?.setAlpha((state.healsLeft ?? 0) > 0 ? 1 : 0.35);
    if ((state.healsLeft ?? 0) > 0) tileTag(SUPPLY, `Hồi +4 (${state.healsLeft})`, "#15803d");
    if (state.boss > 0) {
      tileTag(BOSS_TILE, state.towers.some(Boolean) ? "Giáp (−50%)" : "Vỡ Giáp (×2)", "#7c2d12").setDepth(16);
    }
  }

  // ===== THANH ĐIỀU KHIỂN DƯỚI CÙNG =====
  drawBottomDock(add, label, towerCount, ended, plan) {
    const state = this.raid;
    const heading = (title, copy) => {
      label(28, 548, title, 17.5, "#24495b", 8).setOrigin(0, 0.5);
      label(28, 566, copy, 13, "#5e4625", 8, 290).setOrigin(0, 0).setAlign("left");
    };

    if (ended) {
      const won = state.phase === "win";
      const stars = raidStarRating(state);
      const starText = won ? "★".repeat(stars) + "☆".repeat(3 - stars) : "";
      heading(
        won ? `CHIẾN THẮNG! ${starText}` : state.lossReason === "timeout" ? "HẾT 14 LƯỢT!" : "BẠN ĐÃ HẾT MÁU",
        won
          ? `Hạ ${RAID_BOSSES[this.bossId].name} sau ${state.round - 1} lượt · Còn ${state.health}/${state.maxHealth} máu.`
          : state.lossReason === "timeout"
            ? "Phá hai tháp sớm để đánh Thủ Hộ mạnh hơn."
            : "Chọn điểm an toàn hoặc dùng Phản Khiên khi phải dừng ở điểm đỏ."
      );
      this.button(590, 577, 146, "Chơi lại", "green", () => this.scene.restart({ bossId: this.bossId, mapId: this.mapId }));
      this.button(775, 577, 174, "Đổi Boss", "orange", () => this.switchBoss());
      this.button(992, 577, 184, "Về Nghiên Cứu", "blue", () => this.scene.start("LabScene"));
      return;
    }

    if (this.animating) {
      heading(
        state.phase === "roll" ? "ĐANG TUNG XÚC XẮC..." : "ĐANG THỰC HIỆN LƯỢT...",
        state.phase === "roll"
          ? "Xúc xắc cho bạn số bước đi và Nộ để dùng chiêu."
          : "Bạn di chuyển. Thủ Hộ ra đòn, rồi chiêu của bạn được thực hiện."
      );
      return;
    }

    if (state.phase === "roll") {
      const goal = towerCount
        ? "Đến tháp để phá, hoặc dùng Búa Nứt từ tối đa 2 bước."
        : "Thủ Hộ đã mất giáp. Áp sát hoặc dùng Lôi Kích từ xa.";
      heading("1 · TUNG XÚC XẮC", goal);
      label(558, 576, state.lines.slice(-2).join("\n"), 13.5, "#5c4322", 8, 360);
      if (state.round === 1) this.button(812, 577, 138, "Đổi Boss", "orange", () => this.switchBoss());
      this.button(1002, 577, 186, "Tung Xúc Xắc", "green", () => this.throwDice());
      return;
    }

    heading(plan ? "3 · XEM TRƯỚC VÀ XÁC NHẬN" : "2 · CHỌN ĐIỂM ĐẾN",
      plan ? "Đổi chiêu hoặc chạm điểm khác để so sánh kết quả."
        : "Chạm một điểm có viền sáng. Chọn điểm không có số đỏ để né đòn.");
    add(this.add.image(330, 548, `dice_${state.face}`).setDepth(9).setDisplaySize(28, 28));
    label(
      584, 545,
      `Tối đa ${state.steps} bước${state.windUsed ? " (Cối xay +2)" : ""} · +${state.charged} Nộ · Có ${state.charge}/${RAID_MAX_CHARGE} Nộ`,
      13.5, "#1e4e52", 8
    );

    if (!plan) {
      label(582, 585, "Đường đi và chiêu thức hiện sau khi bạn chọn điểm đến.", 13.5, "#285050", 8, 475);
      return;
    }

    Object.entries(RAID_SKILLS).forEach(([id, sk], index) => {
      const cost = raidSkillCost(state, id);
      const affordable = cost <= state.charge;
      const btnText = cost > 0 ? `${sk.short} · ${cost} Nộ` : id === "guard" ? "Khiên · miễn phí" : sk.name;
      this.button(
        396 + index * 124,
        575,
        118,
        btnText,
        this.skill === id ? "blue" : (affordable ? "tan" : "gray"),
        () => this.chooseSkill(id),
        !affordable,
        34,
        13.5
      );
    });
    label(582, 610, RAID_SKILLS[this.skill].detail, 12.5, "#285050", 8, 500);

    if (plan.issue) {
      label(988, 551, plan.issue, 13, "#9e2625", 8, 226);
    } else {
      const hp = plan.hit ? `Bạn −${plan.hit} máu` : plan.shielded ? "Bạn chặn được đòn" : "Bạn an toàn";
      const attack = plan.damage ? `Thủ Hộ −${plan.damage} máu` : "";
      const towersBroken = towerCount - plan.towers.filter(Boolean).length;
      const extras = [
        towersBroken > 0 && `Phá ${towersBroken} tháp`,
        plan.healed > 0 && `Hồi ${plan.healed} máu`,
        { mill: "Lượt sau +2 bước", camp: "Nhận khiên miễn phí", crystal: "Mở dẫn sét" }[plan.siteReward],
      ].filter(Boolean);
      label(988, 543, [hp, attack].filter(Boolean).join(" · "), 13, plan.hit ? "#9e2625" : "#166534", 8, 233);
      if (plan.health === 0) label(988, 565, "Nước đi này khiến bạn hết máu.", 12, "#9e2625", 8, 233);
      else if (extras.length) label(988, 565, extras.join(" · "), 12, "#5e4625", 8, 233);
      else if (!attack && !plan.shielded) {
        const steps = plan.heroPath.length - 1;
        label(988, 565, steps ? `Di chuyển ${steps} bước` : "Giữ vị trí", 12, "#5e4625", 8, 233);
      }
    }
    this.button(
      988, 600, 218,
      "Xác nhận lượt",
      "green",
      () => this.commitMove(),
      Boolean(plan.issue),
      36,
      14.5
    );
  }

  showRules() {
    if (this.helpUI.length || this.animating) return;
    const add = object => { this.helpUI.push(object); return object; };
    const close = () => this.helpUI.splice(0).forEach(object => { try { object.destroy(); } catch {} });

    add(this.add.rectangle(564, 318, 1128, 636, 0x071622, 0.74).setDepth(300)
      .setInteractive()).on("pointerup", close);
    add(this.add.zone(564, 323, 680, 404).setDepth(302).setInteractive());
    drawCreamModalPanel(this, {
      left: 224, top: 120, width: 680, height: 404, depth: 303,
      title: "HƯỚNG DẪN ĐỘT KÍCH DI TÍCH", titleWidth: 385, onClose: close, push: add,
    });

    const sections = [
      ["Mục tiêu · Hạ Thủ Hộ trong 14 lượt", "Hai tháp giảm một nửa sát thương lên Thủ Hộ. Đứng vào điểm tháp để phá, hoặc dùng Búa Nứt cách tháp tối đa 2 bước."],
      ["1. Tung xúc xắc", "Bạn luôn đi được ít nhất 3 bước. Xúc xắc còn cho Nộ để dùng chiêu. Nộ dư được giữ lại cho lượt sau."],
      ["2. Chọn một điểm có viền sáng", "Đường vàng cho thấy đường bạn sẽ đi. Số đỏ báo lượng máu mất nếu dừng ở đó. Chỉ điểm dừng quyết định việc trúng đòn."],
      ["3. Xem trước rồi xác nhận lượt", "Đòn thường miễn phí và đánh khi bạn đứng sát Thủ Hộ. Đổi sang Phản Khiên để chặn đòn ở điểm đỏ, hoặc dùng Lôi Kích để đánh từ xa."],
    ];
    sections.forEach(([title, copy], i) => {
      const y = 160 + i * 88;
      add(this.text(256, y, title, 16.5, "#1e4b5b", 310).setOrigin(0, 0.5));
      add(this.text(272, y + 14, copy, 13.5, "#594225", 310, 588).setOrigin(0, 0).setAlign("left"));
    });
  }

  selectTarget(target) {
    if (this.animating || this.raid.phase !== "move" || sameTile(this.target, target)) return;
    this.target = target;
    this.refresh();
  }

  chooseSkill(skill) {
    if (this.animating || this.raid.phase !== "move" || !this.target) return;
    if (raidSkillCost(this.raid, skill) > this.raid.charge) return;
    this.skill = skill;
    this.refresh();
  }

  throwDice() {
    if (this.animating) return;
    const rolled = rollRaid(this.raid);
    if (rolled === this.raid) return;
    this.animating = true;
    this.refresh();
    playBoardDiceSound(this);

    const die = this.add.image(490, 578, "dice_1").setDepth(25).setDisplaySize(46, 46);
    let face = 0;
    this.time.addEvent({
      delay: 54, repeat: 5, callback: () => { if (die.active) die.setTexture(`dice_${1 + (++face % 6)}`); },
    });
    this.tweens.add({
      targets: die, x: 568, angle: 360, duration: 390, ease: "Cubic.easeOut",
      onComplete: () => {
        die.setTexture(`dice_${rolled.face}`).setAngle(0);
        this.time.delayedCall(180, () => {
          die.destroy();
          this.raid = rolled;
          this.skill = "strike";
          this.target = null;
          this.animating = false;
          this.refresh();
        });
      },
    });
  }

  walk(runner, path) {
    if (!path || path.length < 2) return Promise.resolve();

    // Trên bản đồ Làng Hai Tháp: bám theo từng điểm uốn cong thật của đường đất!
    const waypoints = [];
    if (this.mapId === "trail") {
      for (let i = 0; i < path.length - 1; i++) {
        const seg = trailSegment(path[i], path[i + 1]);
        seg.forEach(pt => waypoints.push(this.boardPoint(pt)));
      }
    } else {
      path.slice(1).forEach(tile => waypoints.push(fromGridTile(tile)));
    }
    if (!waypoints.length) return Promise.resolve();

    runner.sprite.play(runner.run, true);
    const origin = this.boardPoint(path[0]);
    const isTrail = this.mapId === "trail";

    return new Promise(resolve => this.tweens.chain({
      targets: runner.sprite,
      tweens: waypoints.map((pt, i) => {
        const previous = i === 0 ? origin : waypoints[i - 1];
        const prevX = previous.x;
        const nextX = pt.x;
        const length = Math.hypot(pt.x - previous.x, pt.y - previous.y);
        return {
          x: nextX,
          y: pt.y + RUNNER_OFFSET,
          duration: isTrail ? Math.max(18, Math.round(length / 0.42)) : 150,
          ease: isTrail ? "Linear" : "Sine.easeInOut",
          onStart: () => { if (Math.abs(nextX - prevX) > 2) runner.sprite.setFlipX(nextX < prevX); },
          onUpdate: () => {
            runner.shadow.setPosition(runner.sprite.x, runner.sprite.y - 2);
            runner.tag.setPosition(runner.sprite.x, runner.sprite.y + TAG_OFFSET);
          },
        };
      }),
      onComplete: () => {
        runner.sprite.play(runner.idle);
        resolve();
      },
    }));
  }

  flashDanger() {
    const flash = this.add.graphics().setDepth(14);
    if (this.mapId === "trail") {
      for (const node of (this.layout.nodes || [])) {
        if (!raidThreat(this.raid, node)) continue;
        const pt = this.boardPoint(node);
        flash.fillStyle(0xff6b57, 0.56).fillCircle(pt.x, pt.y, 26);
      }
    } else {
      for (let y = 0; y < RAID_ROWS; y++) {
        for (let x = 0; x < RAID_COLUMNS; x++) {
          if (!raidThreat(this.raid, { x, y })) continue;
          const pt = fromGridTile({ x, y });
          flash.fillStyle(0xff6b57, 0.52).fillRoundedRect(
            pt.x - CELL_W / 2 + 4, pt.y - CELL_H / 2 + 4, CELL_W - 8, CELL_H - 8, 7
          );
        }
      }
    }
    this.tweens.add({ targets: flash, alpha: 0, duration: 360, onComplete: () => flash.destroy() });
  }

  floatResult(targetObj, message, color) {
    const tag = this.text(targetObj.x, targetObj.y - 34, message, 18.5, color, 26)
      .setStroke("#142228", 4);
    this.tweens.add({
      targets: tag, y: tag.y - 28, alpha: 0, delay: 280, duration: 420,
      onComplete: () => tag.destroy(),
    });
  }

  skillImpact(cell, skill, onImpact) {
    const pt = this.boardPoint(cell);
    const { x, y } = pt;

    if (skill === "hammer") {
      const objects = [];
      return new Promise(resolve => playForestImpact(this, x, y, 19, obj => { objects.push(obj); return obj; }, {
        outcome: "enemy", orbSeat: null, stacked: false,
        onImpact: () => {
          this.cameras.main.shake(150, 0.004);
          onImpact?.();
        },
        onComplete: () => { objects.forEach(o => { if (o.scene) o.destroy(); }); resolve(); },
      }));
    }

    const tint = skill === "lightning" ? 0xd946ef : skill === "guard" ? 0x7dd3fc : 0xfbbf24;
    const ring = this.add.circle(x, y - 14, 16, tint, 0.30).setStrokeStyle(3.2, tint).setDepth(20);
    const ray = this.add.graphics().setDepth(19);

    if (skill === "lightning") {
      const src = this.hero.sprite;
      const sx = src.x;
      const sy = src.y - 16;
      const ey = y - 22;
      const points = [
        { x: sx, y: sy },
        { x: sx + (x - sx) * 0.33, y: sy + (ey - sy) * 0.28 - 20 },
        { x: sx + (x - sx) * 0.66, y: sy + (ey - sy) * 0.65 + 14 },
        { x, y: ey },
      ];
      ray.lineStyle(8, tint, 0.72).strokePoints(points);
      ray.lineStyle(2.5, 0xffffff, 1).strokePoints(points);
      this.cameras.main.shake(170, 0.005);
    }

    onImpact?.();
    return new Promise(resolve => this.tweens.add({
      targets: [ring, ray],
      alpha: 0,
      duration: 380,
      onComplete: () => { ring.destroy(); ray.destroy(); resolve(); },
    }));
  }

  async commitMove() {
    if (this.animating || !this.target) return;
    const skill = this.skill;
    const turn = resolveRaid(this.raid, this.target, skill);
    if (!turn) return;

    this.animating = true;
    this.refresh();

    await this.walk(this.hero, turn.heroPath);

    // 2. Phá Tháp bằng Búa Nứt từ xa hoặc đi vào ô Tháp
    if (turn.towerTarget >= 0) {
      const twCell = this.layout.towers[turn.towerTarget];
      await this.skillImpact(twCell, "hammer", () => this.towers[turn.towerTarget]?.setAlpha(0.28));
    }
    turn.towers.forEach((active, i) => {
      if (!active && this.raid.towers[i]) {
        this.towers[i]?.setAlpha(0.28);
        const twPt = this.boardPoint(this.layout.towers[i]);
        this.floatResult({ x: twPt.x, y: twPt.y }, "PHÁ THÁP!", "#fde68a");
      }
    });

    // 3. Hiệu ứng hồi máu / buff địa danh
    if (turn.healed) this.floatResult(this.hero.sprite, `+${turn.healed} Máu`, "#4ade80");
    if (turn.siteReward === "mill") this.floatResult(this.hero.sprite, "+2 Bước & +1 Nộ", "#5eead4");
    if (turn.siteReward === "camp") this.floatResult(this.hero.sprite, "Một lượt Khiên miễn phí", "#93c5fd");
    if (turn.siteReward === "crystal") this.floatResult(this.hero.sprite, "+2 Nộ · Dẫn Sét", "#e9d5ff");

    // 4. Boss ra đòn vào vùng đỏ
    this.boss.play(this.bossAnimation("attack"));
    await new Promise(resolve => this.time.delayedCall(200, resolve));
    this.flashDanger();

    if (turn.hit) {
      this.cameras.main.shake(140, 0.004);
      this.floatResult(this.hero.sprite, `−${turn.hit} Máu`, "#ff7a85");
    }
    if (turn.shielded) {
      const shield = this.add.circle(this.hero.sprite.x, this.hero.sprite.y - 18, 26, 0x60a5fa, 0.34)
        .setStrokeStyle(3, 0xbae6fd).setDepth(18);
      this.tweens.add({
        targets: shield, alpha: 0, scale: 1.4, duration: 320,
        onComplete: () => shield.destroy(),
      });
      this.floatResult(this.hero.sprite, "CHẶN ĐÒN!", "#7dd3fc");
    }
    await new Promise(resolve => this.time.delayedCall(260, resolve));

    // 5. Người chơi tấn công Boss
    if (turn.damage > 0) {
      await this.skillImpact(this.layout.boss, skill, () => {
        this.boss.play(this.bossAnimation("hurt"));
        const msg = turn.comboTriggered ? `COMBO −${turn.damage}!` : `−${turn.damage}`;
        this.floatResult(this.boss, msg, turn.comboTriggered ? "#f0abfc" : "#fde047");
      });
    }

    this.boss.play(this.bossAnimation(turn.state.boss > 0 ? "idle" : "dying"));
    this.raid = turn.state;
    this.skill = "strike";
    this.target = null;
    this.animating = false;
    this.refresh();
  }
}
