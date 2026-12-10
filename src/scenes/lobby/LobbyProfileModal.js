// =============================================================================
// src/scenes/lobby/LobbyProfileModal.js — Extracted LobbyScene Module
// =============================================================================
import { getPlayerData, setPlayerData, getActiveProfile } from "../../server/utils/playerData.js";
import EcoinManager from "../../server/utils/ecoinManager.js";
import ChatWidget from "../components/ChatWidget.js";
import FriendPanel from "../components/FriendPanel.js";
import { SERVER_URL } from "../../config.js";
import { tarotLevelKey, tarotImagePath } from "../../utils/tarotLevel.js";
import { setupClickSound, playTabSound, playOutSound, isMusicEnabled, getAudioTrackUrl, getAudioTrackVolume, isAudioTrackEnabled } from "../../utils/clickSound.js";
import { openPayosTopUpFlow } from "../../utils/payosModal.js";
import { openSupportModal } from "../../utils/supportModal.js";
import { renderAvatarBadge } from "../../utils/avatarBadge.js";
import { createSettingsButton } from "../../utils/settingsBar.js";
import { createCandyPillButton, getCandyButtonDataURL } from "../../utils/candyButton.js";
import { drawCreamBoxPanel, applyFolderTabStyle, drawCandyStripedFrame } from "../../utils/creamPanel.js";
import { drawRecessedInfoTray } from "../../utils/charSkillCard.js";
import { getGlassCornerRibbonDataURL } from "../../utils/glassRibbon.js";
import { renderProfileCardView } from "../../utils/profileCardView.js";
import { getItemRarityTier } from "../../utils/rarityCard.js";

// ── Helper: tính trạng thái khí quyển 24h mượt mà (Bình minh → Sáng → Trưa → Hoàng hôn → Đêm) ──
function computeLobbyAtmosphere(hourFloat) {
  const h = ((hourFloat % 24) + 24) % 24;
  // 05:00 -> 07:30: Bình minh (đêm tan dần sang ngày + ánh nắng cam vàng dịu)
  if (h >= 5 && h < 7.5) {
    const t = (h - 5) / 2.5;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: +(0.85 * (1 - t)).toFixed(3), tintColor: 0xffaa55, tintAlpha: +(0.18 * bell).toFixed(3), addMode: false };
  }
  // 07:30 -> 10:30: Sáng sớm nắng nhẹ
  if (h >= 7.5 && h < 10.5) {
    const t = (h - 7.5) / 3.0;
    return { nightAlpha: 0, tintColor: 0xfff3cc, tintAlpha: +(0.08 * (1 - t * 0.5)).toFixed(3), addMode: true };
  }
  // 10:30 -> 15:30: Trưa nắng sáng rực rỡ
  if (h >= 10.5 && h < 15.5) {
    const t = (h - 10.5) / 5.0;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: 0, tintColor: 0xffffff, tintAlpha: +(0.03 + 0.06 * bell).toFixed(3), addMode: true };
  }
  // 15:30 -> 18:30: Hoàng hôn (ánh cam hồng ấm + bắt đầu chuyển dần sang nền đêm)
  if (h >= 15.5 && h < 18.5) {
    const t = (h - 15.5) / 3.0;
    const bell = Math.sin(t * Math.PI);
    return { nightAlpha: +(0.55 * t).toFixed(3), tintColor: 0xff6b35, tintAlpha: +(0.24 * bell).toFixed(3), addMode: false };
  }
  // 18:30 -> 20:30: Chạng vạng (tối dần sang hoàn toàn ban đêm)
  if (h >= 18.5 && h < 20.5) {
    const t = (h - 18.5) / 2.0;
    return { nightAlpha: +(0.55 + 0.45 * t).toFixed(3), tintColor: 0x2b1e5a, tintAlpha: +(0.16 * (1 - t * 0.4)).toFixed(3), addMode: false };
  }
  // 20:30 -> 05:00: Ban đêm sâu lắng
  return { nightAlpha: 1, tintColor: 0x0a1936, tintAlpha: 0.1, addMode: false };
}

// src/scenes/LobbyScene.js

export const LobbyProfileModalMethods = {
  _showConfirm(message, onConfirm, onCancel = null) {
    if (this._confirmObjs) {
      this._confirmObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      this._confirmObjs = null;
    }
    this._confirmDomBtns?.forEach(b => b.remove());
    this._confirmDomBtns = null;

    const { width, height } = this.scale;
    const D = 400;
    const w = 340, h = 168;
    const x = Math.round(width / 2 - w / 2);
    const y = Math.round(height / 2 - h / 2);
    const ui = [];
    const push = (o) => { ui.push(o); return o; };

    const close = () => {
      ui.forEach(o => { try { o?.destroy(); } catch(e){} });
      if (this._confirmObjs === ui) this._confirmObjs = null;
    };

    // Lớp phủ chặn click
    push(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5)
      .setDepth(D - 1).setInteractive());

    // Panel kem lanh bo tròn 3D chuẩn CSKH / Bạn Bè
    drawCreamBoxPanel(this, { left: x, top: y, width: w, height: h, radius: 22, depth: D, push });

    // Nội dung
    push(this.add.text(x + w / 2, y + 54, message, {
      fontFamily: "Signika", fontSize: "17px",
      color: "#4a2400", fontStyle: "bold",
      align: "center", lineSpacing: 4, wordWrap: { width: w - 56 },
    }).setOrigin(0.5).setDepth(D + 2));

    // 2 nút Candy Pill 3D
    const bw = 124, bh = 38;
    const btnY = y + h - 42;
    const mk = (cx, label, variant, cb) => {
      const b = createCandyPillButton(this, {
        x: cx, y: btnY, w: bw, h: bh, label, variant, depth: D + 2, zoneDepth: D + 5,
        onClick: () => { close(); cb?.(); },
      });
      b.objects.forEach(push);
    };
    mk(x + w / 2 - 74, "Xác nhận", "red",  onConfirm);
    mk(x + w / 2 + 74, "Hủy",      "blue", onCancel);

    // Fade in
    ui.forEach(o => { if (o.setAlpha && o.type !== "Zone") o.setAlpha(0); });
    this.tweens.add({ targets: ui.filter(o => o.setAlpha && o.type !== "Zone" && o.type !== "Rectangle"), alpha: 1, duration: 160 });
    ui[0].setAlpha(1);

    this._confirmObjs = ui;
  },

  _showLogoutConfirm(width, height) {
    this._destroyLogoutConfirm();

    const D = 500;
    const w = 300, h = 130;
    const x = width / 2 - w / 2;
    const y = height / 2 - h / 2;
    const ui = [];

    // Blocker Phaser — chặn click xuống scene
    const blocker = this.add.rectangle(width/2, height/2, width, height, 0x000000, 0.45)
      .setDepth(D - 1).setInteractive();
    ui.push(blocker);

    // Hộp + text vẽ bằng Phaser
    const box = this.add.graphics().setDepth(D);
    box.fillStyle(0x0b1f3a, 0.97);
    box.fillRoundedRect(x, y, w, h, 14);
    box.lineStyle(2, 0x5bc0ff, 0.9);
    box.strokeRoundedRect(x, y, w, h, 14);
    box.fillStyle(0xffffff, 0.08);
    box.fillRoundedRect(x + 6, y + 6, w - 12, 18, 8);
    ui.push(box);

    ui.push(this.add.text(x + w / 2, y + 28, "Đăng xuất", {
      fontFamily: "Signika", fontSize: "18px", color: "#ffffff", fontStyle: "bold",
    }).setOrigin(0.5).setDepth(D + 1));

    ui.push(this.add.text(x + w / 2, y + 54, "Bạn có chắc muốn đăng xuất?", {
      fontFamily: "Signika", fontSize: "14px", color: "#aaccff",
      align: "center", wordWrap: { width: w - 28 }
    }).setOrigin(0.5, 0).setDepth(D + 1));

    // ── Dùng DOM button để tránh hoàn toàn Phaser input conflict ──
    const canvas = this.game.canvas;
    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvasRect.width  / this.scale.width;
    const scaleY = canvasRect.height / this.scale.height;

    const btnW    = 108;
    const btnH    = 34;
    const btnY    = y + h - 27;
    const acceptX = x + w / 2 - 68;
    const cancelX = x + w / 2 + 68;

    // Vẽ button Candy/Gel Pill đồng bộ toàn game
    const makeBtn = (cx, label, variant) => {
      const btn = createCandyPillButton(this, {
        x: cx, y: btnY, w: btnW, h: btnH,
        label,
        variant,
        depth: D + 1,
        zoneDepth: D + 2,
      });
      ui.push(btn.img, btn.zone);
      return btn.img;
    };

    const gAccept = makeBtn(acceptX, "Đăng xuất", "red");
    const gCancel = makeBtn(cancelX, "Hủy",       "blue");

    // DOM hit area trong suốt đè lên để bắt click (tránh Phaser input conflict)
    const makeDomHitArea = (cx, img, cb) => {
      const baseScaleX = img.scaleX;
      const baseScaleY = img.scaleY;
      const btn = document.createElement("div");
      btn.style.cssText = `
        position: fixed;
        left:   ${canvasRect.left + (cx - btnW / 2) * scaleX}px;
        top:    ${canvasRect.top  + (btnY - btnH / 2) * scaleY}px;
        width:  ${btnW * scaleX}px;
        height: ${btnH * scaleY}px;
        border-radius: ${(btnH / 2) * scaleY}px;
        cursor: pointer;
        z-index: 99999;
        background: transparent;
      `;
      btn.onmouseenter = () => { if (img.active) img.setPosition(cx, btnY - 1.5); };
      btn.onmouseleave = () => { if (img.active) { img.setPosition(cx, btnY); img.setScale(baseScaleX, baseScaleY); } };
      btn.onmousedown  = () => { if (img.active) { img.setPosition(cx, btnY + 1.5); img.setScale(baseScaleX * 0.96, baseScaleY * 0.96); } };
      btn.onclick = () => { this._destroyLogoutConfirm(); cb(); };
      document.body.appendChild(btn);
      this._logoutDomBtns = this._logoutDomBtns || [];
      this._logoutDomBtns.push(btn);
    };

    makeDomHitArea(acceptX, gAccept, () => {
      this._bgm?.stop();
      this.cameras.main.fadeOut(220);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        localStorage.removeItem("playerData");
        this.scene.start("LoginScene");
      });
    });
    makeDomHitArea(cancelX, gCancel, () => {});

    ui.forEach(o => { if (o.setAlpha) o.setAlpha(0); });
    this.tweens.add({
      targets: ui.filter(o => o.setAlpha),
      alpha: 1, duration: 180, ease: "Power2"
    });

    this._logoutConfirmUi = ui;
  },

  _destroyLogoutConfirm() {
    this._logoutConfirmUi?.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._logoutConfirmUi = null;
    this._logoutDomBtns?.forEach(b => b.remove());
    this._logoutDomBtns = null;
  },

  shutdown() {
    this._bgm?.stop();
    this._bgm = null;    this._destroyChatPanel();
    this._destroyFriendPanel();
    this._worldSocket?.disconnect();
    this._worldSocket = null;
    // Xóa cache PM khi thoát game
    this._pmConversations = null;
  },

  _openFriendPanel(width, height) {
    this._friendPanelOpen = true;
    const playerData = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");

    // Dùng lại worldSocket nếu đã connect, hoặc tạo mới
    const doOpen = () => {
      this._friendPanel = new FriendPanel(this, {
        socket:     this._worldSocket,
        playerData: this.player,
        depth:      160
      });
      this._friendPanel.build(width, height);
      // Khôi phục count badge từ cache nếu có
      if (this._friendRequestCount > 0) {
        this._updateFriendBadge?.(this._friendRequestCount);
      }
    };

    if (this._worldSocket?.connected) {
      doOpen();
    } else {
      this._initWorldSocket(() => doOpen());
    }
  },

  _destroyFriendPanel() {
    this._friendPanelOpen = false;
    this._friendPanel?.destroy();
    this._friendPanel = null;
  },

  _showTopUpPanel() {
    if (this._topUpPanelOpen) return;
    const playerData = this.registry.get("playerData")
      || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");
    if (!token) {
      this._showToast("❌ Bạn chưa đăng nhập!");
      return;
    }

    this._topUpPanelOpen = true;
    openPayosTopUpFlow({
      scene: this,
      token,
      onPaid: (newEcoin, added) => {
        EcoinManager.set(this, newEcoin);
        if (playerData?.user) {
          playerData.user.ecoin = newEcoin;
          localStorage.setItem("playerData", JSON.stringify(playerData));
        }
        this._showToast(`✅ Nạp thành công +${Number(added || 0).toLocaleString()} Ecoin!`);
      },
      onError: (msg) => {
        this._showToast(`❌ ${msg}`);
      },
      onClose: () => {
        this._topUpPanelOpen = false;
      },
    });
  },

  _showToast(msg) {
    const { width, height } = this.scale;
    const t = this.add.text(width / 2, height / 2 - 60, msg, {
      fontFamily: "Signika", fontSize: "16px", color: "#ffffff",
      backgroundColor: "#00000099", padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setDepth(300);
    this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 400, onComplete: () => t.destroy() });
  },

  _openMyProfilePanel(width, height) {
    if (this._myProfilePanelOpen) return;
    this._myProfilePanelOpen = true;

    const objs = [];
    const push = o => { objs.push(o); return o; };
    const D = 250;

    const tabBtns    = [];
    const tabContent = [];
    let avatarDomEl  = null;
    const removeAvatarDom = () => {
      if (avatarDomEl) {
        try { avatarDomEl.remove(); } catch(_) {}
        avatarDomEl = null;
      }
    };

    const closeAll = () => {
      this._myProfilePanelOpen = false;
      removeAvatarDom();
      tabBtns.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabContent.forEach(o => { try { o?.destroy(); } catch(e){} });
      objs.forEach(o => { try { o?.destroy(); } catch(e){} });
    };

    const PW = Math.min(680, width - 40);
    const PH = Math.min(396, height - 135);
    const PX = Math.round(width / 2);
    const PY = Math.round(height / 2 + 6);
    const L  = Math.round(PX - PW / 2);
    const T  = Math.round(PY - PH / 2);
    const R  = 20;

    // ── Dimmer ────────────────────────────────────────────────────
    const dim = push(this.add.graphics().setDepth(D).setAlpha(0));
    dim.fillStyle(0x000000, 0.48);
    dim.fillRect(0, 0, width, height);
    this.tweens.add({ targets: dim, alpha: 1, duration: 180 });
    push(this.add.zone(PX, PY, width, height).setInteractive().setDepth(D))
      .on("pointerdown", closeAll);

    // ── Panel nền chính chuẩn CSKH / FriendPanel / Túi Đồ (Canvas2D 2x vân lanh) ──
    drawCreamBoxPanel(this, {
      left: L,
      top: T,
      width: PW,
      height: PH,
      radius: R,
      depth: D + 2,
      push,
    });

    // Chặn click xuyên panel
    push(this.add.zone(PX, PY, PW, PH).setInteractive().setDepth(D + 2));

    // ── Nút X góc trên phải panel (đồng bộ kích thước & hiệu ứng Bạn Bè / Nạp Tiền) ──
    const closeR = 21;
    const closeSize = closeR * 2.15; // ~45px đồng bộ creamPanel.js (Bạn Bè) & payosModal.js (Nạp Tiền)
    const closeX = L + PW;
    const closeY = T;
    const closeShadow = push(this.add.ellipse(closeX, closeY + 3, closeSize * 0.88, closeSize * 0.88, 0x000000, 0.32)
      .setDepth(D + 9));
    const closeImg = push(this.add.image(closeX, closeY, "close_btn")
      .setDisplaySize(closeSize, closeSize).setOrigin(0.5).setDepth(D + 10));
    const baseSX = closeImg.scaleX;
    const baseSY = closeImg.scaleY;
    const closeZone = push(this.add.zone(closeX, closeY, closeR * 2.5, closeR * 2.5)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 11));
    closeZone.on("pointerover", () => {
      this.tweens.killTweensOf(closeImg);
      this.tweens.add({
        targets: closeImg,
        scaleX: baseSX * 1.08,
        scaleY: baseSY * 1.08,
        duration: 120,
        ease: "Quad.easeOut",
      });
      closeImg.setAlpha(0.92);
      closeShadow.setScale(1.06);
    });
    closeZone.on("pointerout", () => {
      this.tweens.killTweensOf(closeImg);
      this.tweens.add({
        targets: closeImg,
        scaleX: baseSX,
        scaleY: baseSY,
        duration: 120,
        ease: "Quad.easeOut",
      });
      closeImg.setAlpha(1);
      closeShadow.setScale(1);
    });
    closeZone.on("pointerdown", () => {
      this.tweens.killTweensOf(closeImg);
      closeImg.setScale(baseSX * 0.92, baseSY * 0.92);
    });
    closeZone.on("pointerup", () => {
      closeAll();
    });

    // ── 3 Folder Tab gắn phía trên mép panel giống CSKH / FriendPanel / Túi Đồ ──
    const TAB_H = 44;
    const PAD   = 20;
    const GAP   = 12;
    const TAB_GAP = 6;
    const tabs  = ["THÔNG TIN", "AVATAR", "LỊCH SỬ TRẬN"];
    const TAB_W = 152;
    const tabStartX = L + 26;
    let activeTab = 0;

    const pd    = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = pd?.token;
    const uid   = pd?.user?.id;

    const drawTabs = () => {
      tabBtns.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabBtns.length = 0;
      tabs.forEach((label, i) => {
        const tx = tabStartX + i * (TAB_W + TAB_GAP);
        const isAct = i === activeTab;
        const img = this.add.image(tx + TAB_W / 2, T - TAB_H, "__DEFAULT");
        const tt = this.add.text(tx + TAB_W / 2, T - TAB_H / 2, label, {
          fontFamily: "Signika", fontSize: "14.5px",
          color: "#4a2805", fontStyle: "bold",
        }).setOrigin(0.5);
        applyFolderTabStyle(this, img, tt, {
          x: tx,
          panelTopY: T,
          w: TAB_W,
          h: TAB_H,
          active: isAct,
          panelDepth: D + 2,
        });
        const tz = this.add.zone(tx + TAB_W / 2, T - TAB_H / 2, TAB_W, TAB_H)
          .setInteractive({ cursor: "pointer" }).setDepth(D + 5);
        tz.on("pointerdown", () => {
          if (activeTab === i) return;
          playTabSound(this);
          activeTab = i;
          drawTabs();
          renderContent();
        });
        tabBtns.push(img, tt, tz);
      });
    };

    const CONTENT_Y = T + 18;
    const CONTENT_H = PH - 36;

    const clearContent = () => {
      removeAvatarDom();
      tabContent.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabContent.length = 0;
    };

    // ── TAB 1: THÔNG TIN (Tái sử dụng component dùng chung renderProfileCardView) ──
    const renderInfoTab = () => {
      const profile  = getActiveProfile(this);
      const user     = pd?.user || {};
      const pushTC   = (o) => { tabContent.push(o); return o; };
      const charName = (profile.characterName || "Dark_Oracle").replace(/ /g, "_");
      const skin     = profile.skin_id || 1;
      const dispName = user.name || this.playerName || "Player";
      const initUname = user.username || "";

      const view = renderProfileCardView(this, {
        left: L + PAD,
        top: CONTENT_Y,
        width: PW - PAD * 2,
        height: CONTENT_H,
        depth: D + 1,
        push: pushTC,
        isAlive: () => !!this._myProfilePanelOpen,
        isSelf: true,
        initialName: dispName,
        initialUsername: initUname,
        userId: uid,
        avatarId: user.active_avatar_id || this.player?.user?.active_avatar_id || 1,
      });

      view.setCharacter(charName, skin, { animate: true });

      // ── Fetch song song stats + thẻ bài + bg đang trang bị ──────
      if (uid) {
        Promise.all([
          fetch(`${SERVER_URL}/users/${uid}/stats`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({})),

          fetch(`${SERVER_URL}/users/${uid}/tarots/active`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({})),

          fetch(`${SERVER_URL}/users/${uid}/backgrounds/bag`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }).then(r => r.json()).catch(() => ({ data: [] })),
        ]).then(([statsData, tarotData, bagData]) => {
          if (!this._myProfilePanelOpen) return;
          if (statsData.username || statsData.name) {
            view.setIdentity(statsData.name || dispName, statsData.username || initUname, uid);
          }
          view.setStats({
            totalGames: statsData.total_games || 0,
            totalWins:  statsData.total_wins  || 0,
            createdAt:  statsData.created_at  || null,
            elo:        statsData.elo         ?? null,
          });

          const cards = tarotData.active_tarots || tarotData.tarots || tarotData.data || [];
          view.setTarotCards(cards);

          const activeBgId  = pd?.user?.active_bg_id || pd?.active_bg_id || null;
          const bagList     = bagData?.data || [];
          const activeBgRow = bagList.find(b => Number(b.id) === Number(activeBgId));
          if (activeBgRow?.image_path) {
            view.setBackground(`bg_${activeBgId}`, activeBgRow.image_path);
          } else {
            view.setBackground(null, null);
          }
        });
      } else {
        view.setStats({ totalGames: 0, totalWins: 0 });
        view.setTarotCards([]);
        view.setBackground(null, null);
      }
    };

    // ── TAB 3: LỊCH SỬ TRẬN (Tên chế độ tiếng Việt + bấm vào hàng xem chi tiết đối thủ) ──
    const renderHistoryTab = () => {
      const pushTC = (o) => { tabContent.push(o); return o; };
      const listX  = L + PAD;
      const listW  = PW - PAD * 2;

      const cols = [
        { label: "#",          w: 0.06 },
        { label: "Chế độ",     w: 0.22 },
        { label: "Cược",       w: 0.12 },
        { label: "Kết quả",    w: 0.14 },
        { label: "Thắng/Thua", w: 0.19 },
        { label: "Thời gian",  w: 0.27 }
      ];

      // Modal xem chi tiết đối thủ trong trận (đồng bộ phong cách kem CSKH)
      let detailObjs = [];
      const closeMatchDetail = () => {
        detailObjs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
        detailObjs = [];
      };
      // Tự dọn modal chi tiết nếu người chơi chuyển tab hoặc đóng panel hồ sơ
      tabContent.push({ destroy: closeMatchDetail });

      const openMatchDetail = (row, meta) => {
        closeMatchDetail();
        const pushD = (o) => { detailObjs.push(o); return o; };
        const players = Array.isArray(row.players) && row.players.length > 0
          ? [...row.players].sort((a, b) => (b.is_winner ? 1 : 0) - (a.is_winner ? 1 : 0))
          : [{
              id: Number(uid) || 0,
              name: pd?.user?.name || this.playerName || "Bạn",
              username: pd?.user?.username || "",
              active_avatar_id: pd?.user?.active_avatar_id || 1,
              is_winner: meta.isWin,
            }];

        const MW = 440;
        const pRowH = 42;
        const pGap  = 7;
        const listAreaH = players.length * pRowH + Math.max(0, players.length - 1) * pGap;
        const MH = Math.max(230, 132 + listAreaH + 22);
        const ML = Math.round(width / 2 - MW / 2);
        const MT = Math.round(height / 2 - MH / 2);
        const MD = D + 30;

        // Overlay mờ chặn click + bấm ngoài để đóng
        pushD(this.add.graphics().setDepth(MD - 1))
          .fillStyle(0x000000, 0.56).fillRect(0, 0, width, height);
        pushD(this.add.zone(width / 2, height / 2, width, height)
          .setInteractive().setDepth(MD - 1))
          .on("pointerdown", closeMatchDetail);

        drawCreamBoxPanel(this, {
          left: ML, top: MT, width: MW, height: MH, radius: 20, depth: MD, push: pushD,
        });
        pushD(this.add.zone(ML + MW / 2, MT + MH / 2, MW, MH).setInteractive().setDepth(MD));

        // Nút X góc trên-phải đồng bộ kích thước & hiệu ứng
        const cr = 20, csz = cr * 2.15, cxX = ML + MW, cxY = MT;
        const cSh = pushD(this.add.ellipse(cxX, cxY + 3, csz * 0.88, csz * 0.88, 0x000000, 0.32).setDepth(MD + 8));
        const cImg = pushD(this.add.image(cxX, cxY, "close_btn").setDisplaySize(csz, csz).setOrigin(0.5).setDepth(MD + 9));
        const bSX = cImg.scaleX, bSY = cImg.scaleY;
        const cZone = pushD(this.add.zone(cxX, cxY, cr * 2.5, cr * 2.5).setInteractive({ cursor: "pointer" }).setDepth(MD + 10));
        cZone.on("pointerover", () => {
          this.tweens.killTweensOf(cImg);
          this.tweens.add({ targets: cImg, scaleX: bSX * 1.08, scaleY: bSY * 1.08, duration: 110, ease: "Quad.easeOut" });
          cImg.setAlpha(0.92); cSh.setScale(1.06);
        });
        cZone.on("pointerout", () => {
          this.tweens.killTweensOf(cImg);
          this.tweens.add({ targets: cImg, scaleX: bSX, scaleY: bSY, duration: 110, ease: "Quad.easeOut" });
          cImg.setAlpha(1); cSh.setScale(1);
        });
        cZone.on("pointerdown", () => cImg.setScale(bSX * 0.92, bSY * 0.92));
        cZone.on("pointerup", closeMatchDetail);

        // Tiêu đề & thông tin trận
        pushD(this.add.text(ML + MW / 2, MT + 26, "CHI TIẾT TRẬN ĐẤU", {
          fontFamily: "Signika", fontSize: "17px", color: "#4a2400", fontStyle: "bold",
        }).setOrigin(0.5).setDepth(MD + 4));

        pushD(this.add.text(ML + MW / 2, MT + 48, `${meta.mode}   •   Cược ${meta.bet}   •   ${meta.date}`, {
          fontFamily: "Signika", fontSize: "12.5px", color: "#7a5422", fontStyle: "bold",
        }).setOrigin(0.5).setDepth(MD + 4));

        // Thanh tóm tắt kết quả của bạn
        const innerX = ML + 20;
        const innerW = MW - 40;
        const sumBarY = MT + 64;
        const sumBarH = 32;
        drawRecessedInfoTray(this, pushD, ML + MW / 2, sumBarY, innerW, sumBarH, 10).setDepth(MD + 2);
        pushD(this.add.text(innerX + 14, sumBarY + sumBarH / 2,
          `Kết quả: ${meta.isWin ? "Thắng" : "Thua"} (${meta.delta})`, {
          fontFamily: "Signika", fontSize: "13px",
          color: meta.isWin ? "#1f7a38" : "#b42318", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(MD + 4));
        pushD(this.add.text(innerX + innerW - 14, sumBarY + sumBarH / 2,
          `${players.length} người chơi`, {
          fontFamily: "Signika", fontSize: "12px", color: "#6b4310", fontStyle: "bold",
        }).setOrigin(1, 0.5).setDepth(MD + 4));

        // Nhãn danh sách người chơi
        pushD(this.add.text(innerX + 4, sumBarY + sumBarH + 14, "NGƯỜI CHƠI TRONG TRẬN", {
          fontFamily: "Signika", fontSize: "11px", color: "#7a5422", fontStyle: "bold",
        }).setOrigin(0, 0.5).setDepth(MD + 4));

        // Danh sách từng người chơi / đối thủ
        const listStartY = sumBarY + sumBarH + 26;
        players.forEach((p, idx) => {
          const py = listStartY + idx * (pRowH + pGap);
          drawRecessedInfoTray(this, pushD, ML + MW / 2, py, innerW, pRowH, 10).setDepth(MD + 2);

          const isMe = Number(p.id) === Number(uid);
          renderAvatarBadge(this, {
            x: innerX + 24,
            y: py + pRowH / 2,
            size: 30,
            avatarId: p.active_avatar_id || 1,
            depth: MD + 4,
            push: pushD,
            glow: p.is_winner,
          });

          const nameLabel = isMe ? `${p.name} (Bạn)` : p.name;
          pushD(this.add.text(innerX + 48, py + (p.username ? 14 : pRowH / 2), nameLabel, {
            fontFamily: "Signika", fontSize: "13.5px",
            color: isMe ? "#0b69bd" : "#3d1f02", fontStyle: "bold",
          }).setOrigin(0, 0.5).setDepth(MD + 4));

          if (p.username) {
            pushD(this.add.text(innerX + 48, py + 29, `ID: ${p.username}`, {
              fontFamily: "Signika", fontSize: "11px", color: "#7a5422",
            }).setOrigin(0, 0.5).setDepth(MD + 4));
          }

          // Badge trạng thái phẳng gọn bên phải (THẮNG / THUA)
          const badgeW = 64, badgeH = 22;
          const badgeX = innerX + innerW - badgeW / 2 - 10;
          const badgeY = py + pRowH / 2;
          const bgG = pushD(this.add.graphics().setDepth(MD + 3));
          bgG.fillStyle(p.is_winner ? 0x22a84b : 0xb39a72, 1);
          bgG.fillRoundedRect(badgeX - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 11);
          pushD(this.add.text(badgeX, badgeY, p.is_winner ? "THẮNG" : "THUA", {
            fontFamily: "Signika", fontSize: "11px", color: "#ffffff", fontStyle: "bold",
          }).setOrigin(0.5).setDepth(MD + 4));
        });
      };

      // Header bảng rõ nét
      let hx = listX;
      cols.forEach(c => {
        pushTC(this.add.text(hx + listW * c.w / 2, CONTENT_Y + 6, c.label, {
          fontFamily: "Signika", fontSize: "12.5px",
          color: "#6b4310", fontStyle: "bold",
        }).setOrigin(0.5, 0).setDepth(D + 5));
        hx += listW * c.w;
      });

      const loadingTxt = pushTC(this.add.text(L + PW / 2, CONTENT_Y + CONTENT_H / 2,
        "Đang tải lịch sử trận đấu...", {
        fontFamily: "Signika", fontSize: "15px", color: "#7a5010", fontStyle: "bold",
      }).setOrigin(0.5).setDepth(D + 4));

      if (!uid) { loadingTxt.setText("Vui lòng đăng nhập để xem lịch sử"); return; }

      fetch(`${SERVER_URL}/users/${uid}/history?limit=10`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }).then(r => r.json()).then(data => {
        if (!this._myProfilePanelOpen) return;
        loadingTxt.destroy();

        const history = data.history || [];
        if (history.length === 0) {
          pushTC(this.add.text(L + PW / 2, CONTENT_Y + CONTENT_H / 2,
            "Chưa có trận đấu nào", {
            fontFamily: "Signika", fontSize: "15px", color: "#7a5422", fontStyle: "bold",
          }).setOrigin(0.5).setDepth(D + 4));
          return;
        }

        const HEADER_H = 26;
        const SUM_H    = 34;
        const ROW_H    = 35;
        const ROW_GAP  = 6;
        const availH   = CONTENT_H - HEADER_H - SUM_H - 10;
        const maxRows  = Math.max(1, Math.floor((availH + ROW_GAP) / (ROW_H + ROW_GAP)));
        const rows     = history.slice(0, maxRows);

        const modeMap = {
          solo_2:   "Solo 2 người",
          solo_3:   "Solo 3 người",
          solo_4:   "Solo 4 người",
          team_2v2: "Đấu Team 2v2",
        };

        rows.forEach((row, i) => {
          const ry = CONTENT_Y + HEADER_H + i * (ROW_H + ROW_GAP);
          // Mỗi hàng bảng là 1 khay rãnh lõm 3D mềm giống CSKH
          const trayImg = drawRecessedInfoTray(this, pushTC, listX + listW / 2, ry, listW, ROW_H, 10).setDepth(D + 3);

          const isTeamMode = row.match_mode === "team_2v2";
          let isWin = false;
          if (isTeamMode && row.winner_team_ids) {
            try {
              const winnerIds = JSON.parse(row.winner_team_ids);
              isWin = winnerIds.includes(Number(uid));
            } catch {
              isWin = Number(row.winner_id) === Number(uid);
            }
          } else {
            isWin = Number(row.winner_id) === Number(uid);
          }

          const pCount = Array.isArray(row.players) ? row.players.length : 0;
          const mode = modeMap[row.match_mode] || (pCount >= 2 ? `Solo ${pCount} người` : "Tự do");
          const bet  = row.bet_ecoin >= 1000
            ? (row.bet_ecoin / 1000).toFixed(row.bet_ecoin % 1000 === 0 ? 0 : 1) + "K"
            : String(row.bet_ecoin);
          const result = isWin ? "Thắng" : "Thua";
          const resultColor = isWin ? "#1f7a38" : "#b42318";
          const delta = isWin
            ? `+${row.win_amount >= 1000 ? (row.win_amount / 1000).toFixed(1) + "K" : row.win_amount}`
            : `-${bet}`;
          const deltaColor = isWin ? "#1f7a38" : "#b42318";
          const date = new Date(row.played_at).toLocaleDateString("vi-VN", {
            day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
          });

          const vals = [String(i + 1), mode, bet, result, delta, date];
          let vx = listX;
          cols.forEach((c, ci) => {
            const color = ci === 3 ? resultColor : ci === 4 ? deltaColor : (ci === 0 ? "#1c7bc4" : "#3d1f02");
            pushTC(this.add.text(vx + listW * c.w / 2, ry + ROW_H / 2, vals[ci], {
              fontFamily: "Signika", fontSize: "12.5px", color,
              fontStyle: (ci === 0 || ci === 3 || ci === 4) ? "bold" : "normal",
            }).setOrigin(0.5).setDepth(D + 5));
            vx += listW * c.w;
          });

          // Vùng bấm toàn hàng: hover sáng nhẹ + click mở Chi Tiết Trận Đấu
          const hoverHL = pushTC(this.add.graphics().setDepth(D + 4).setAlpha(0));
          hoverHL.lineStyle(1.6, 0x26b6ff, 0.85);
          hoverHL.strokeRoundedRect(listX + 1, ry + 1, listW - 2, ROW_H - 2, 10);
          hoverHL.fillStyle(0xffffff, 0.14);
          hoverHL.fillRoundedRect(listX + 1, ry + 1, listW - 2, ROW_H - 2, 10);

          const rowZone = pushTC(this.add.zone(listX + listW / 2, ry + ROW_H / 2, listW, ROW_H)
            .setInteractive({ cursor: "pointer" }).setDepth(D + 6));
          rowZone.on("pointerover", () => { hoverHL.setAlpha(1); trayImg?.setAlpha?.(0.95); });
          rowZone.on("pointerout",  () => { hoverHL.setAlpha(0); trayImg?.setAlpha?.(1); });
          rowZone.on("pointerup",   () => {
            playTabSound(this);
            openMatchDetail(row, { mode, bet, isWin, delta, date });
          });
        });

        // Thanh tổng kết phía dưới (cùng kiểu rãnh lõm 3D CSKH + gợi ý bấm xem chi tiết)
        const total = data.total || 0, wins = data.wins || 0;
        const rate  = total > 0 ? Math.round(wins / total * 100) : 0;
        const sumY  = CONTENT_Y + CONTENT_H - SUM_H;
        drawRecessedInfoTray(this, pushTC, L + PW / 2, sumY, listW, SUM_H, 10).setDepth(D + 3);
        pushTC(this.add.text(L + PW / 2, sumY + SUM_H / 2,
          `Tổng: ${total} trận   •   Thắng: ${wins}   •   Tỷ lệ thắng: ${rate}%   •   Bấm vào trận để xem đối thủ`, {
          fontFamily: "Signika", fontSize: "12.5px", color: "#4a2400", fontStyle: "bold",
          align: "center",
        }).setOrigin(0.5).setDepth(D + 5));
      }).catch(() => {
        if (!this._myProfilePanelOpen) return;
        loadingTxt.setText("Không tải được lịch sử");
      });
    };

    // ── TAB 2: CHỌN & THIẾT LẬP AVATAR (50 AVATARS 96x96) ─────────
    const renderAvatarTab = () => {
      const boxX = L + PAD;
      const boxY = CONTENT_Y;
      const boxW = PW - PAD * 2;
      const boxH = CONTENT_H;

      const avTray = drawRecessedInfoTray(this, (o) => { tabContent.push(o); return o; }, boxX + boxW / 2, boxY, boxW, boxH, 13);
      avTray.setDepth(D + 3);

      const canvas = this.game?.canvas;
      const rect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width, height };
      const sx = rect.width / width;
      const sy = rect.height / height;

      const wrap = document.createElement("div");
      wrap.style.cssText = `
        position: fixed;
        left: ${rect.left + (boxX + 6) * sx}px;
        top: ${rect.top + (boxY + 6) * sy}px;
        width: ${(boxW - 12) * sx}px;
        height: ${(boxH - 12) * sy}px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        z-index: 99980;
        font-family: Signika, system-ui, sans-serif;
        box-sizing: border-box;
      `;

      const statusBar = document.createElement("div");
      statusBar.style.cssText = `
        display: flex; align-items: center; justify-content: space-between;
        padding: 4px 8px; border-radius: 7px;
        background: rgba(138, 90, 24, 0.16); color: #4a2500;
        font-size: 12px; font-weight: 700; flex-shrink: 0;
      `;
      statusBar.innerHTML = `<span>Đang tải bộ sưu tập Avatar...</span>`;
      wrap.appendChild(statusBar);

      const innerW = Math.max(240, (boxW - 12) * sx);
      const cols = 6;
      const cellGap = 8;
      const cellSize = Math.max(48, Math.floor((innerW - 24 - cellGap * (cols - 1)) / cols));

      const grid = document.createElement("div");
      grid.style.cssText = `
        flex: 1; overflow-y: auto; overflow-x: hidden; padding: 6px;
        display: grid;
        grid-template-columns: repeat(${cols}, ${cellSize}px);
        grid-auto-rows: ${cellSize}px;
        gap: ${cellGap}px;
        justify-content: center;
        align-content: start;
      `;
      wrap.appendChild(grid);
      document.body.appendChild(wrap);
      avatarDomEl = wrap;

      const renderAvatarGrid = (avatars, ownedIds, activeAvId) => {
        if (!avatarDomEl || !this._myProfilePanelOpen) return;
        const list35 = (avatars || []).filter(av => Number(av.id) >= 1 && Number(av.id) <= 35);
        const ownedSet = new Set(ownedIds.map(Number).filter(id => id >= 1 && id <= 35));
        ownedSet.add(1);
        const shopBtnImg = getCandyButtonDataURL(this, { w: 96, h: 28, label: "Mua thêm", variant: "orange", fontSize: 13 });
        statusBar.innerHTML = `
          <span>Đã sở hữu: <b>${ownedSet.size}/${list35.length}</b> • Chọn avatar đã mở khóa để trang bị</span>
          <button type="button" id="goAvatarShopBtn" style="padding:0;border:none;background:transparent;cursor:pointer;margin:-12px -10px -12px 0;line-height:0;transition:transform .09s ease, filter .09s ease;"><img src="${shopBtnImg.url}" width="${shopBtnImg.displayW}" height="${shopBtnImg.displayH}" style="display:block;pointer-events:none;" /></button>
        `;
        const shopBtnEl = statusBar.querySelector("#goAvatarShopBtn");
        shopBtnEl.onmouseenter = () => { shopBtnEl.style.transform = "translateY(-1.5px)"; shopBtnEl.style.filter = "brightness(1.08)"; };
        shopBtnEl.onmouseleave = () => { shopBtnEl.style.transform = ""; shopBtnEl.style.filter = ""; };
        shopBtnEl.onclick = () => {
          closeAll();
          this.scene.start("ShopScene");
        };

        const AV_TIER_GLOW = {
          "S+": {
            grad: "linear-gradient(135deg, #ffe580 0%, #ff9d00 50%, #d95d00 100%)",
            glow: "rgba(255, 160, 20, 0.56)",
            lockGlow: "rgba(255, 160, 20, 0.28)",
          },
          "S": {
            grad: "linear-gradient(135deg, #f0abfc 0%, #b522ef 50%, #7e12c2 100%)",
            glow: "rgba(192, 84, 255, 0.52)",
            lockGlow: "rgba(192, 84, 255, 0.26)",
          },
          "A": {
            grad: "linear-gradient(135deg, #9eeeff 0%, #26b6ff 50%, #006ee6 100%)",
            glow: "rgba(38, 182, 255, 0.56)",
            lockGlow: "rgba(38, 182, 255, 0.28)",
          },
          "B": {
            grad: "linear-gradient(135deg, #bef264 0%, #4ade80 50%, #16a34a 100%)",
            glow: "rgba(74, 222, 128, 0.52)",
            lockGlow: "rgba(74, 222, 128, 0.26)",
          },
        };

        grid.innerHTML = "";
        list35.forEach((av) => {
          const isOwned  = av.id === 1 || ownedSet.has(Number(av.id));
          const isActive = Number(activeAvId) === Number(av.id);
          const tier     = getItemRarityTier({ type: "avatar", price: av.price_ecoin });
          const tg       = AV_TIER_GLOW[tier] || AV_TIER_GLOW.B;

          const cell = document.createElement("button");
          cell.type = "button";
          cell.title = isOwned
            ? `${av.name} (${isActive ? "Đang dùng" : "Bấm để chọn"})`
            : `${av.name} — Chưa sở hữu (${Number(av.price_ecoin).toLocaleString("vi-VN")} Ecoin)`;

          // Mẫu 1 tĩnh (không chạy): viền gradient mỏng theo màu hạng + hào quang mờ xung quanh
          const glowShadow = isActive
            ? `0 0 11px 2px ${tg.glow}, 0 0 0 1px rgba(255,255,255,0.65) inset, 0 3px 8px rgba(0,0,0,0.28)`
            : isOwned
              ? `0 0 8px 1px ${tg.glow}, 0 2px 5px rgba(0,0,0,0.22)`
              : `0 0 6px 0.5px ${tg.lockGlow}, 0 2px 4px rgba(0,0,0,0.20)`;

          cell.style.cssText = `
            position: relative; width: ${cellSize}px; height: ${cellSize}px;
            padding: 2.5px; margin: 0; box-sizing: border-box;
            border-radius: 13px; overflow: visible; cursor: pointer;
            border: none;
            background: ${tg.grad};
            box-shadow: ${glowShadow};
            transition: transform 0.12s ease, box-shadow 0.12s ease;
          `;

          const inner = document.createElement("div");
          inner.style.cssText = `
            position: relative; width: 100%; height: 100%;
            border-radius: 10.5px; overflow: hidden;
            background: #1a2433;
            box-shadow: inset 0 0 0 1px rgba(255,255,255,${isOwned ? "0.65" : "0.28"});
          `;

          const img = document.createElement("img");
          img.src = `/assets/gameplay/avatars/PNG/avatar_${String(av.id).padStart(2, "0")}.png`;
          img.alt = av.name;
          img.loading = "lazy";
          img.style.cssText = `
            width: 100%; height: 100%; object-fit: cover; display: block;
            ${isOwned ? "" : "filter: grayscale(0.28) brightness(0.62);"}
          `;
          inner.appendChild(img);

          if (!isOwned) {
            const lockMask = document.createElement("div");
            lockMask.style.cssText = `
              position: absolute; inset: 0;
              background: rgba(10, 14, 24, 0.44);
              display: flex; align-items: center; justify-content: center;
            `;
            const lockIcon = document.createElement("img");
            lockIcon.src = "/assets/ui/shared/lock.png";
            lockIcon.alt = "Chưa sở hữu";
            lockIcon.style.cssText = `
              width: 30px; height: 30px; object-fit: contain; display: block;
              pointer-events: none;
              filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.7));
            `;
            lockMask.appendChild(lockIcon);
            inner.appendChild(lockMask);
          }

          cell.appendChild(inner);

          if (isOwned && isActive) {
            const ribbon = document.createElement("img");
            ribbon.src = getGlassCornerRibbonDataURL({ variant: "used", size: 68, cornerRadius: 11 });
            ribbon.alt = "Đã dùng";
            ribbon.style.cssText = `
              position: absolute; top: 0; left: 0;
              width: 64%; height: 64%; object-fit: contain;
              pointer-events: none; z-index: 3;
            `;
            cell.appendChild(ribbon);
          }

          cell.onmouseenter = () => { cell.style.transform = "scale(1.06)"; };
          cell.onmouseleave = () => { cell.style.transform = "scale(1)"; };
          cell.onclick = async () => {
            if (!isOwned) {
              statusBar.querySelector("span").innerHTML =
                `<b>${av.name}</b> chưa sở hữu (${Number(av.price_ecoin).toLocaleString("vi-VN")} Ecoin) — bấm <b>Mua thêm</b>!`;
              return;
            }
            if (isActive) return;
            try {
              const r = await fetch(`${SERVER_URL}/users/${uid}/avatars/active`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ avatar_id: av.id }),
              });
              const j = await r.json();
              if (j.success) {
                if (this.player?.user) {
                  this.player.user.active_avatar_id = av.id;
                  setPlayerData(this, this.player);
                }
                if (pd?.user) pd.user.active_avatar_id = av.id;
                this._refreshLobbyAvatar?.(av.id);
                renderAvatarGrid(avatars, ownedIds, av.id);
                statusBar.querySelector("span").innerHTML = `Đã đổi sang <b>${av.name}</b>!`;
              }
            } catch (_) {
              statusBar.querySelector("span").textContent = "Lỗi kết nối khi đổi avatar";
            }
          };
          grid.appendChild(cell);
        });
      };

      fetch(`${SERVER_URL}/users/${uid}/avatars`)
        .then(r => r.json())
        .then(data => {
          if (!data?.success) {
            statusBar.innerHTML = `<span>❌ Không tải được danh sách avatar</span>`;
            return;
          }
          renderAvatarGrid(data.avatars || [], data.owned_ids || [1], data.active_avatar_id || 1);
        })
        .catch(() => {
          if (statusBar) statusBar.innerHTML = `<span>❌ Lỗi kết nối server</span>`;
        });
    };

    const renderContent = () => {
      clearContent();
      if (activeTab === 0)      renderInfoTab();
      else if (activeTab === 1) renderAvatarTab();
      else                      renderHistoryTab();
    };

    drawTabs();
    renderContent();

    objs.forEach(o => { try { o?.setAlpha?.(0); } catch(e){} });
    this.tweens.add({
      targets: objs.filter(o => o?.setAlpha),
      alpha: 1, duration: 200, ease: "Power2.easeOut",
    });
  }
};
