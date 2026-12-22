// =============================================================================
// src/scenes/lobby/LobbyChatController.js — Extracted LobbyScene Module
// =============================================================================
import { getPlayerData, setPlayerData, getActiveProfile } from "../../server/utils/playerData.js";
import EcoinManager from "../../server/utils/ecoinManager.js";
import ChatWidget from "../components/ChatWidget.js";
import FriendPanel from "../components/FriendPanel.js";
import { SERVER_URL } from "../../config.js";
import { attachLiveOpsSocket } from "../../utils/liveOpsClient.js";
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
import { registerPhaserGameIconFrames, ANNOUNCEMENT_ICONS_PATH } from "../../utils/gameIcons.js";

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

export const LobbyChatControllerMethods = {
  _buildChatButton(width, height) {
    const BTN_SIZE = 90;
    const LABEL_H  = 22;
    const btnX     = 12 + BTN_SIZE / 2;
    const btnY     = height - 170;
    const D        = 110;

    // Icon chat
    const icon = this.add.image(btnX, btnY, "chat_btn")
      .setDisplaySize(BTN_SIZE, BTN_SIZE)
      .setDepth(D)
      .setInteractive({ cursor: "pointer" });

    // Label "Tin nhắn" với nền bo góc
    const label = this.add.text(btnX, btnY - BTN_SIZE / 2 + 90, "Tin Nhắn", {
      fontFamily: "Signika", fontSize: "17px", color: "#dff8ff",
      fontStyle: "bold", stroke: "#222222", strokeThickness: 3,
    }).setOrigin(0.5, 0).setDepth(D + 1);

    const lbPadX = 12, lbPadY = 4, lbR = 8;
    const labelBg = this.add.graphics().setDepth(D);
    labelBg.fillStyle(0x0f0f0f, 0.4);
    labelBg.fillRoundedRect(
      label.x - label.width / 2 - lbPadX,
      label.y - lbPadY,
      label.width + lbPadX * 2,
      label.height + lbPadY * 2,
      lbR
    );

    // ── Badge đỏ tổng tin chưa đọc ──────────────────────────────
    const badgeR  = 11;
    const badgeX  = btnX + BTN_SIZE * 0.32;
    const badgeY  = btnY - BTN_SIZE * 0.32;
    const badgeG  = this.add.graphics().setDepth(D + 3);
    const badgeTxt = this.add.text(badgeX, badgeY, "", {
      fontFamily: "Signika", fontSize: "11px", color: "#ffffff", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D + 4);

    const updateBadge = () => {
      badgeG.clear();
      const total = this._pmUnreadTotal || 0;
      if (total <= 0) { badgeTxt.setText(""); return; }
      badgeG.fillStyle(0xdd2222, 1);
      badgeG.fillCircle(badgeX, badgeY, badgeR);
      badgeTxt.setText(total > 99 ? "99+" : String(total));
    };
    this._updateChatBadge = updateBadge;
    updateBadge();

    // Hover
    icon.on("pointerover",  () => icon.setTint(0xddddff));
    icon.on("pointerout",   () => icon.clearTint());
    icon.on("pointerdown",  () => {
      this._toggleChatPanel(width, height);
    });
  },

  _toggleChatPanel(width, height) {
    if (this._chatPanelOpen) {
      this._destroyChatPanel();
    } else {
      this._openChatPanel(width, height);
    }
  },

  _openChatPanel(width, height, opts = {}) {
    this._chatPanelOpen = true;
    // opts.tab: 0=Thế Giới, 1=Bạn Bè
    // opts.friend: object friend để mở PM ngay
    if (opts.tab !== undefined) this._activeTab = opts.tab;
    if (opts.friend !== undefined) this._pmFriend = opts.friend;

    const TOP_TAB_W   = 168;
    const TOP_TAB_H   = 40;
    const TOP_TAB_GAP = 8;
    const PANEL_W = Math.min(540, width - 160);
    const PANEL_H = Math.min(450, height - 150);
    const PANEL_X = Math.round((width - PANEL_W) / 2);
    const PANEL_Y = Math.max(TOP_TAB_H + 18, Math.round((height - 60 - PANEL_H) / 2) + 16);
    const D       = 120; // thấp hơn FriendPanel (160) để FriendPanel đè lên trên

    const objs = [];
    const push  = o => { objs.push(o); return o; };

    // ── Dimmer tối phía sau giúp khung chat nổi bật & dễ đọc ──────
    const dim = push(this.add.graphics().setDepth(D - 2));
    dim.fillStyle(0x000000, 0.48);
    dim.fillRect(0, 0, width, height);
    push(this.add.zone(width / 2, height / 2, width, height)
      .setInteractive().setDepth(D - 2))
      .on("pointerdown", () => this._destroyChatPanel());

    // ── Khung chính to ở giữa (viền xanh cyan phát sáng kiểu Phòng Tán Gẫu) ──
    const bg = push(this.add.graphics().setDepth(D));
    // Hào quang xanh dương dịu ngoài viền
    bg.lineStyle(6, 0x1ea7ff, 0.2);
    bg.strokeRoundedRect(PANEL_X - 2, PANEL_Y - 2, PANEL_W + 4, PANEL_H + 4, 16);
    // Nền xanh đen trong suốt
    bg.fillStyle(0x031429, 0.86);
    bg.fillRoundedRect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 14);
    // Viền sáng cyan sắc nét
    bg.lineStyle(2, 0x38bdf8, 0.92);
    bg.strokeRoundedRect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 14);

    // Chặn click xuyên qua khung chat xuống dimmer
    push(this.add.zone(PANEL_X + PANEL_W / 2, PANEL_Y + PANEL_H / 2, PANEL_W, PANEL_H)
      .setInteractive().setDepth(D));

    // ── Tabs gắn khớp mép trên khung chat (PHÒNG TÁN GẪU / BẠN BÈ) ──
    const tabs = ["PHÒNG TÁN GẪU", "BẠN BÈ"];
    this._activeTab = this._activeTab || 0;
    const tabObjs = [];

    const buildTabs = () => {
      tabObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      tabObjs.length = 0;

      const tabsStartX = PANEL_X + 20;

      tabs.forEach((label, i) => {
        const isActive = i === this._activeTab;
        const tx = tabsStartX + i * (TOP_TAB_W + TOP_TAB_GAP);
        const tabH = isActive ? TOP_TAB_H + 4 : TOP_TAB_H;
        const ty = PANEL_Y - tabH;

        // Cả 2 tab đặt ở depth D - 1 (ngay sau viền sáng khung chính) giống tab Túi Đồ
        // để đường viền trên của khung chat chạy thẳng tắp, không bị tab chen đè lên
        const tg = this.add.graphics().setDepth(D - 1);
        if (isActive) {
          tg.fillGradientStyle(0x28c2ff, 0x28c2ff, 0x0284c7, 0x0284c7, 1);
          tg.fillRoundedRect(tx, ty, TOP_TAB_W, tabH + 4, { tl: 12, tr: 12, bl: 0, br: 0 });
          tg.fillStyle(0xffffff, 0.24);
          tg.fillRoundedRect(tx + 6, ty + 4, TOP_TAB_W - 12, Math.round(tabH * 0.34), 6);
          tg.lineStyle(1.8, 0x7dd3fc, 0.95);
          tg.strokeRoundedRect(tx, ty, TOP_TAB_W, tabH + 4, { tl: 12, tr: 12, bl: 0, br: 0 });
        } else {
          tg.fillStyle(0x061d3a, 0.9);
          tg.fillRoundedRect(tx, ty, TOP_TAB_W, tabH + 4, { tl: 10, tr: 10, bl: 0, br: 0 });
          tg.lineStyle(1.4, 0x2b6cb0, 0.72);
          tg.strokeRoundedRect(tx, ty, TOP_TAB_W, tabH + 4, { tl: 10, tr: 10, bl: 0, br: 0 });
        }
        tabObjs.push(tg);

        const tt = this.add.text(tx + TOP_TAB_W / 2, ty + tabH / 2, label, {
          fontFamily: "Signika", fontSize: "14px",
          color: isActive ? "#ffffff" : "#89b7df",
          fontStyle: "bold",
          stroke: isActive ? "#034078" : "#021020",
          strokeThickness: isActive ? 3 : 2,
          padding: { left: 4, right: 4, top: 6, bottom: 4 },
        }).setOrigin(0.5).setDepth(D + 3);
        tabObjs.push(tt);

        // Badge đỏ trên tab "BẠN BÈ" (i === 1)
        if (i === 1) {
          const unread = this._pmUnreadTotal || 0;
          if (unread > 0 && !isActive) {
            const bR = 9;
            const bX = tx + TOP_TAB_W - 14;
            const bY = ty + 10;
            const bG = this.add.graphics().setDepth(D + 4);
            bG.fillStyle(0xdd2222, 1);
            bG.fillCircle(bX, bY, bR);
            tabObjs.push(bG);
            const bt = this.add.text(bX, bY, unread > 99 ? "99+" : String(unread), {
              fontFamily: "Signika", fontSize: "10px", color: "#ffffff", fontStyle: "bold"
            }).setOrigin(0.5).setDepth(D + 5);
            tabObjs.push(bt);
          }
        }

        const tz = this.add.zone(tx + TOP_TAB_W / 2, ty + tabH / 2, TOP_TAB_W, tabH)
          .setInteractive({ cursor: "pointer" }).setDepth(D + 5);
        tz.on("pointerdown", () => {
          if (this._activeTab === i) return;
          playTabSound(this);
          this._activeTab = i;
          if (i === 1) {
            this._pmUnreadTotal = 0;
            this._pmUnreadPerFriend = new Map();
            this._updateChatBadge?.();
          }
          this._pmFriend = null;
          buildTabs();
          rebuildChatArea();
        });
        tabObjs.push(tz);
      });

      objs.push(...tabObjs);
    };

    // ── Khu vực chat bên trong khung lớn ───────────────────────────
    const CHAT_X = PANEL_X + 6;
    const CHAT_Y = PANEL_Y + 6;
    const CHAT_W = PANEL_W - 12;
    const CHAT_H = PANEL_H - 12;
    let currentChat = null;

    const rebuildChatArea = () => {
      currentChat?.destroy();

      if (this._activeTab === 0) {
        this._initWorldSocket(() => {
          currentChat = new ChatWidget(this, {
            channel: "world", socket: this._worldSocket, depth: D + 1,
            myId: this.player?.user?.id
          });
          currentChat.build(CHAT_X, CHAT_Y, CHAT_W, CHAT_H);
          this._currentChatWidget = currentChat;
        });
      } else {
        this._initWorldSocket(() => {
          const friend = this._pmFriend;
          if (!friend) {
            currentChat = this._buildPMList(CHAT_X, CHAT_Y, CHAT_W, CHAT_H, D + 1, (f) => {
              this._pmFriend = f;
              rebuildChatArea();
            });
            this._currentChatWidget = currentChat;
          } else {
            currentChat = this._buildPMWidget(CHAT_X, CHAT_Y, CHAT_W, CHAT_H, D + 1, friend, () => {
              this._pmFriend = null;
              rebuildChatArea();
            });
            this._currentChatWidget = currentChat;
          }
        });
      }
    };

    // ── Nút đóng X (nhô ra góc trên phải khung lớn) ───────────────
    const closeR = 20;
    const closeX = PANEL_X + PANEL_W - 2;
    const closeY = PANEL_Y + 2;
    const closeBtn = push(this.add.image(closeX, closeY, "close_btn")
      .setDisplaySize(closeR * 2.2, closeR * 2.2)
      .setDepth(D + 6));
    const closeZone = push(this.add.zone(closeX, closeY, closeR * 2.4, closeR * 2.4)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 7));
    closeZone.on("pointerover",  () => closeBtn.setAlpha(0.85));
    closeZone.on("pointerout",   () => closeBtn.setAlpha(1));
    closeZone.on("pointerdown",  () => this._destroyChatPanel());

    buildTabs();
    rebuildChatArea();

    this._chatPanelObjs = objs;
    this._chatPanelTabObjs = tabObjs;
    this._chatPanelRebuild = rebuildChatArea;
    this._chatPanelBuildTabs = buildTabs;
    this._chatPanelCurrentRef = () => currentChat;
  },

  _destroyChatPanel() {
    this._chatPanelOpen = false;
    this._currentChatWidget?.destroy();
    this._currentChatWidget = null;
    this._chatPanelObjs?.forEach(o => { try { o?.destroy(); } catch(e){} });
    this._chatPanelObjs = null;
  },

  _buildPMList(x, y, w, h, depth, onSelect) {
    const objs = [];
    const push = o => { objs.push(o); return o; };
    const D = depth;

    // Nền
    const bg = push(this.add.graphics().setDepth(D));
    bg.fillStyle(0x041428, 0.62);
    bg.fillRoundedRect(x, y, w, h, { tl: 0, tr: 10, bl: 0, br: 0 });
    bg.lineStyle(1.5, 0x2255aa, 0.5);
    bg.strokeRoundedRect(x, y, w, h, { tl: 0, tr: 10, bl: 0, br: 0 });

    // Mask để clip nội dung trong vùng list
    const maskShape = this.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(x, y, w, h);
    const listMask = maskShape.createGeometryMask();

    const rowObjs = [];
    const clearRows = () => {
      rowObjs.forEach(o => { try { o?.destroy(); } catch(e){} });
      rowObjs.length = 0;
    };
    const pushRow = (o) => { rowObjs.push(o); return o; };

    let scrollY = 0;
    let maxScroll = 0;
    let alive = true;

    const loadingTxt = pushRow(this.add.text(x + w / 2, y + h / 2, "⏳ Đang tải danh sách bạn bè...", {
      fontFamily: "Signika", fontSize: "14px", color: "#7799bb", align: "center"
    }).setOrigin(0.5).setDepth(D + 1));

    const renderFriendList = (friends) => {
      if (!alive) return;
      clearRows();
      scrollY = 0;

      if (!Array.isArray(friends) || friends.length === 0) {
        pushRow(this.add.text(x + w / 2, y + h / 2, "Bạn chưa có bạn bè nào.\nHãy kết bạn để trò chuyện!", {
          fontFamily: "Signika", fontSize: "14px", color: "#7799bb", align: "center"
        }).setOrigin(0.5).setDepth(D + 1));
        maxScroll = 0;
        return;
      }

      // Sắp xếp bạn Online / Trong phòng / Trong trận lên đầu
      const rankOf = (f) => f.online ? 0 : (f.in_room ? 1 : (f.in_game ? 2 : 3));
      const sorted = [...friends].sort((a, b) => {
        const ra = rankOf(a), rb = rankOf(b);
        if (ra !== rb) return ra - rb;
        return (a.name || "").localeCompare(b.name || "");
      });

      const ROW_H = 54;
      const conversations = this._pmConversations;
      const ICON_SHEET = "world_announcement_badges";
      const hasChatIcon = this.textures.exists(ICON_SHEET) && registerPhaserGameIconFrames(this, ICON_SHEET);
      if (!this.textures.exists(ICON_SHEET)) {
        this.load.image(ICON_SHEET, ANNOUNCEMENT_ICONS_PATH);
        if (!this.load.isLoading()) this.load.start();
      }
      let rowY = y + 8;

      sorted.forEach((friend) => {
        const fid = Number(friend.friend_uid ?? friend.id);
        const isOnline = !!(friend.online || friend.in_room || friend.in_game);
        const rowAlpha = isOnline ? 1 : 0.62;
        const capturedRowY = rowY;

        const rowBg = pushRow(this.add.graphics().setDepth(D + 1).setMask(listMask).setAlpha(rowAlpha));
        const drawRowBg = (hover = false) => {
          rowBg.clear();
          rowBg.fillStyle(hover ? 0x163b6b : (isOnline ? 0x0a2244 : 0x07162b), hover ? 0.92 : 0.82);
          rowBg.fillRoundedRect(x + 6, capturedRowY, w - 12, ROW_H - 5, 8);
          rowBg.lineStyle(1, isOnline ? (hover ? 0x58b8ff : 0x2a66a8) : (hover ? 0x3b6ea5 : 0x1e334d), isOnline ? 0.7 : 0.48);
          rowBg.strokeRoundedRect(x + 6, capturedRowY, w - 12, ROW_H - 5, 8);
        };
        drawRowBg(false);

        // Avatar tròn 34x34
        const avX = x + 28;
        const avY = capturedRowY + (ROW_H - 5) / 2;
        renderAvatarBadge(this, {
          x: avX,
          y: avY,
          size: 34,
          avatarId: friend.active_avatar_id || 1,
          depth: D + 2,
          push: (o) => {
            o.setMask(listMask);
            if (!isOnline) o.setAlpha(0.65);
            return pushRow(o);
          },
          glow: isOnline,
        });

        // Chấm trạng thái góc dưới phải avatar
        const dotColor = friend.in_game ? 0xe05030
                       : friend.in_room ? 0xe8a020
                       : friend.online  ? 0x22c55e
                       : 0x64748b;
        const dotG = pushRow(this.add.graphics().setDepth(D + 5).setMask(listMask));
        dotG.fillStyle(dotColor, 1);
        dotG.fillCircle(avX + 12, avY + 12, 4.5);
        dotG.lineStyle(1.2, 0x041428, 1);
        dotG.strokeCircle(avX + 12, avY + 12, 4.5);

        // Tên bạn bè
        pushRow(this.add.text(x + 54, capturedRowY + 9, friend.name || `User ${fid}`, {
          fontFamily: "Signika", fontSize: "14px",
          color: isOnline ? "#d8ecff" : "#93a8bf", fontStyle: "bold"
        }).setDepth(D + 3).setMask(listMask));

        // Dòng phụ: trạng thái hoặc tin nhắn gần nhất
        const msgs = conversations?.get(fid);
        let subText = friend.in_game ? "Trong trận"
                    : friend.in_room ? "Trong phòng"
                    : friend.online  ? "Online • Nhấn để chat"
                    : "Offline • Nhấn để xem tin nhắn";
        if (msgs && msgs.length > 0) {
          const last = msgs[msgs.length - 1].text.replace(/^\[.+?\] /, "");
          subText = last.slice(0, 28) + (last.length > 28 ? "…" : "");
        }
        const subColor = friend.in_game ? "#f87171"
                       : friend.in_room ? "#fbbf24"
                       : friend.online  ? "#4ade80"
                       : "#7c94ad";
        pushRow(this.add.text(x + 54, capturedRowY + 28, subText, {
          fontFamily: "Signika", fontSize: "11.5px", color: subColor
        }).setDepth(D + 3).setMask(listMask));

        // Icon chat 3D sắc nét từ assets/ui/shared/icons_1.png (frame "chat")
        let chatIconImg = null;
        if (hasChatIcon && this.textures.get(ICON_SHEET).has("chat")) {
          chatIconImg = pushRow(
            this.add.image(x + w - 24, avY, ICON_SHEET, "chat")
              .setOrigin(0.5)
              .setDepth(D + 3)
              .setMask(listMask)
              .setAlpha(isOnline ? 0.96 : 0.55)
          );
          const sc = 24 / Math.max(chatIconImg.width, chatIconImg.height);
          chatIconImg.setScale(sc);
        }

        // Cho phép bấm xem & nhắn tin cả khi bạn đang offline để đọc tin đã nhắn trước đó
        const zone = pushRow(this.add.zone(x + w / 2, avY, w - 12, ROW_H - 5)
          .setInteractive({ cursor: "pointer" }).setDepth(D + 6));
        const baseIconScale = chatIconImg ? chatIconImg.scaleX : 1;
        zone.on("pointerover", () => {
          drawRowBg(true);
          if (chatIconImg?.active) chatIconImg.setScale(baseIconScale * 1.12).setAlpha(1);
        });
        zone.on("pointerout", () => {
          drawRowBg(false);
          if (chatIconImg?.active) chatIconImg.setScale(baseIconScale).setAlpha(isOnline ? 0.96 : 0.55);
        });
        zone.on("pointerdown", () => {
          onSelect({
            friend_uid: fid,
            id: fid,
            name: friend.name || `User ${fid}`,
            active_avatar_id: friend.active_avatar_id || 1,
          });
        });

        rowY += ROW_H;
      });

      const totalH = sorted.length * ROW_H + 12;
      maxScroll = Math.max(0, totalH - h);
      rowObjs.forEach(o => { if (o) o._pmBaseY = o.y; });
    };

    const onWheel = (pointer, _objs, _dx, dy) => {
      if (!alive || maxScroll <= 0) return;
      if (pointer.x < x || pointer.x > x + w || pointer.y < y || pointer.y > y + h) return;
      scrollY = Phaser.Math.Clamp(scrollY + dy * 0.45, 0, maxScroll);
      rowObjs.forEach(o => {
        if (!o || o._pmBaseY === undefined) return;
        try { o.y = o._pmBaseY - scrollY; } catch(_) {}
      });
    };
    this.input.on("wheel", onWheel);

    const socket = this._worldSocket;
    const onFriendList = (list) => renderFriendList(list || []);
    if (socket) {
      socket.on("friend:list", onFriendList);
      socket.emit("friend:list");
    } else {
      loadingTxt.setText("Chưa kết nối máy chủ chat");
    }

    return {
      destroy: () => {
        alive = false;
        this.input.off("wheel", onWheel);
        if (socket) socket.off("friend:list", onFriendList);
        clearRows();
        maskShape.destroy();
        objs.forEach(o => { try { o?.destroy(); } catch(e){} });
      }
    };
  },

  _storePmInCache(data) {
    if (!data) return null;
    if (!this._pmConversations) this._pmConversations = new Map();
    const myId = Number(this.player?.user?.id || getPlayerData(this)?.user?.id || 0);
    const fromId = Number(data.from_id);
    const toId = Number(data.to_id);
    const isMe = fromId === myId;
    const otherId = isMe ? toId : fromId;
    if (!otherId) return null;

    if (!this._pmConversations.has(otherId)) {
      this._pmConversations.set(otherId, []);
    }
    const cache = this._pmConversations.get(otherId);
    const entry = {
      id: data.id != null ? Number(data.id) : null,
      from_id: fromId,
      text: isMe ? `[Bạn] ${data.message}` : `[${data.name || `User ${fromId}`}] ${data.message}`,
      color: isMe ? "#aaddff" : "#ffffff",
      time: Number(data.time) || Date.now(),
    };
    const isDup = cache.some((m) =>
      (entry.id && m.id && m.id === entry.id) ||
      (m.from_id === entry.from_id && m.text === entry.text && Math.abs((m.time || 0) - entry.time) < 2500)
    );
    if (!isDup) {
      cache.push(entry);
      cache.sort((a, b) => (a.time || 0) - (b.time || 0));
      if (cache.length > 100) cache.splice(0, cache.length - 100);
    }
    return { otherId, entry, added: !isDup };
  },

  _buildPMWidget(x, y, w, h, depth, friend, onBack = null) {
    const objs = [];
    const push = o => { objs.push(o); return o; };
    const socket = this._worldSocket;
    const toId   = Number(friend.friend_uid ?? friend.id);
    const D      = depth;

    // Cache conversation — lưu tin nhắn theo Number(toId)
    if (!this._pmConversations) this._pmConversations = new Map();
    if (!this._pmConversations.has(toId)) {
      this._pmConversations.set(toId, []);
    }
    const conversation = this._pmConversations.get(toId);

    const INPUT_H = 40;
    const HEADER_H = 32;
    const MSG_H   = h - INPUT_H - HEADER_H;
    const SEND_W  = 52;
    const INPUT_W = w - SEND_W;

    // ── Header tên bạn + nút Back ───────────────────────────────
    const hdrBg = push(this.add.graphics().setDepth(D));
    hdrBg.fillStyle(0x041428, 0.85);
    hdrBg.fillRoundedRect(x, y, w, HEADER_H, { tl: 0, tr: 10, bl: 0, br: 0 });

    // Nút Back ←
    if (onBack) {
      const backTxt = push(this.add.text(x + 10, y + HEADER_H / 2, "◀", {
        fontFamily: "Signika", fontSize: "18px", color: "#7799bb"
      }).setOrigin(0, 0.5).setDepth(D + 2).setInteractive({ cursor: "pointer" }));
      backTxt.on("pointerover",  () => backTxt.setColor("#aaccff"));
      backTxt.on("pointerout",   () => backTxt.setColor("#7799bb"));
      backTxt.on("pointerdown",  () => onBack());
    }

    push(this.add.text(x + w / 2, y + HEADER_H / 2, `${friend.name}`, {
      fontFamily: "Signika", fontSize: "14px", color: "#aaccff", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D + 1));

    // ── Vùng tin nhắn ───────────────────────────────────────────
    const msgY = y + HEADER_H;
    const msgBg = push(this.add.graphics().setDepth(D));
    msgBg.fillStyle(0x041428, 0.62);
    msgBg.fillRoundedRect(x, msgY, w, MSG_H, 0);
    msgBg.lineStyle(1.5, 0x2255aa, 0.5);
    msgBg.strokeRoundedRect(x, msgY, w, MSG_H, 0);

    const chatBox = { x: x + 8, y: msgY + 6, w: w - 16, h: MSG_H - 10, lineH: 18 };
    const lines = [];

    const appendLine = (text, color = "#ffffff", time = null, saveToCache = true) => {
      // Lưu vào cache
      if (saveToCache) {
        conversation.push({ text, color, time });
        // Giới hạn 100 tin nhắn mỗi conversation
        if (conversation.length > 100) conversation.shift();
      }

      const maxLines = Math.floor(chatBox.h / chatBox.lineH);
      if (lines.length >= maxLines) {
        const old = lines.shift();
        try { old?.ts?.destroy(); old?.msg?.destroy(); } catch(e) {}
        lines.forEach(l => {
          l.msg.setY(l.msg.y - chatBox.lineH);
          l.ts?.setY(l.ts?.y - chatBox.lineH);
        });
      }
      const lineY = chatBox.y + lines.length * chatBox.lineH;
      let tsStr = "";
      if (time) {
        const diffMin = Math.floor((Date.now() - time) / 60000);
        tsStr = diffMin < 1 ? "vừa xong" : diffMin < 60 ? `${diffMin}ph`
              : new Date(time).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      }
      const msg = push(this.add.text(chatBox.x, lineY, text, {
        fontFamily: "Signika", fontSize: "13px", color,
        wordWrap: { width: chatBox.w - (tsStr ? 52 : 0) }
      }).setDepth(D + 1));
      let ts = null;
      if (tsStr) {
        ts = push(this.add.text(chatBox.x + chatBox.w, lineY, tsStr, {
          fontFamily: "Signika", fontSize: "11px", color: "#6688aa"
        }).setOrigin(1, 0).setDepth(D + 1));
      }
      lines.push({ msg, ts });
    };

    // Restore tin nhắn cũ từ cache
    conversation.forEach(m => appendLine(m.text, m.color, m.time, false));

    // ── Input ────────────────────────────────────────────────────
    const inputY = msgY + MSG_H;
    const inputBg = push(this.add.graphics().setDepth(D));
    inputBg.fillStyle(0x020d1e, 0.92);
    inputBg.fillRoundedRect(x, inputY, INPUT_W, INPUT_H, 0);
    inputBg.lineStyle(1.5, 0x2255aa, 0.6);
    inputBg.strokeRoundedRect(x, inputY, INPUT_W, INPUT_H, 0);

    let inputText = "";
    const placeholder = push(this.add.text(x + 12, inputY + INPUT_H / 2, "Nhập tin nhắn...", {
      fontFamily: "Signika", fontSize: "13px", color: "#4477aa"
    }).setOrigin(0, 0.5).setDepth(D + 1));
    const inputDisplay = push(this.add.text(x + 12, inputY + INPUT_H / 2, "", {
      fontFamily: "Signika", fontSize: "13px", color: "#ffffff"
    }).setOrigin(0, 0.5).setDepth(D + 1));

    const syncInput = () => {
      inputDisplay.setText(inputText);
      placeholder.setVisible(inputText.length === 0);
    };

    const sendMsg = () => {
      const msg = inputText.trim();
      if (!msg) return;
      socket?.emit("chat:pm:send", { to_id: toId, message: msg });
      inputText = "";
      syncInput();
    };

    let focused = false;
    const keyListener = (e) => {
      if (!focused) return;
      if (e.key === "Enter")     { sendMsg(); }
      else if (e.key === "Backspace") { inputText = inputText.slice(0, -1); syncInput(); }
      else if (e.key === "Escape")    { focused = false; }
      else if (e.key.length === 1 && inputText.length < 200) { inputText += e.key; syncInput(); }
    };
    window.addEventListener("keydown", keyListener);

    const inputZone = push(this.add.zone(x + INPUT_W / 2, inputY + INPUT_H / 2, INPUT_W, INPUT_H)
      .setInteractive({ cursor: "text" }).setDepth(D + 2));
    inputZone.on("pointerdown", () => { focused = true; placeholder.setVisible(false); });

    // ── Nút Gửi ─────────────────────────────────────────────────
    const sendX = x + INPUT_W;
    const sendG = push(this.add.graphics().setDepth(D));
    const drawSend = (hover) => {
      sendG.clear();
      sendG.fillGradientStyle(
        hover ? 0x22bbff : 0x0099ff, hover ? 0x22bbff : 0x0099ff,
        hover ? 0x0055cc : 0x0066cc, hover ? 0x0055cc : 0x0066cc, 1
      );
      sendG.fillRoundedRect(sendX, inputY, SEND_W, INPUT_H, 0);
    };
    drawSend(false);
    push(this.add.text(sendX + SEND_W / 2, inputY + INPUT_H / 2, "Gửi", {
      fontFamily: "Signika", fontSize: "13px", color: "#ffffff", fontStyle: "bold"
    }).setOrigin(0.5).setDepth(D + 1));
    const sendZone = push(this.add.zone(sendX + SEND_W / 2, inputY + INPUT_H / 2, SEND_W, INPUT_H)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 2));
    sendZone.on("pointerover",  () => drawSend(true));
    sendZone.on("pointerout",   () => drawSend(false));
    sendZone.on("pointerdown",  () => sendMsg());

    // ── Socket listeners ─────────────────────────────────────────
    const myId = Number(this.player?.user?.id || getPlayerData(this)?.user?.id || 0);

    // Xóa unread của conversation này khi mở
    if (this._pmUnreadPerFriend?.has(toId)) {
      const cleared = this._pmUnreadPerFriend.get(toId) || 0;
      this._pmUnreadPerFriend.delete(toId);
      this._pmUnreadTotal = Math.max(0, (this._pmUnreadTotal || 0) - cleared);
      this._updateChatBadge?.();
      this._chatPanelBuildTabs?.();
    }

    const redrawFromCache = () => {
      lines.forEach((l) => {
        try { l?.ts?.destroy(); l?.msg?.destroy(); } catch {}
      });
      lines.length = 0;
      const list = this._pmConversations.get(toId) || [];
      list.forEach((m) => appendLine(m.text, m.color, m.time, false));
    };

    const onPmMessage = (data) => {
      const isMe = Number(data.from_id) === myId;
      const isRelevant = isMe
        ? Number(data.to_id) === toId
        : Number(data.from_id) === toId;
      if (!isRelevant) return;
      this._storePmInCache(data);
      redrawFromCache();
    };
    socket?.on("chat:pm:message", onPmMessage);

    // Tải lịch sử tin nhắn đã gửi trước khi mở khung chat từ server (DB)
    const onPmHistory = (payload) => {
      if (Number(payload?.friend_id) !== toId) return;
      const msgs = Array.isArray(payload?.messages) ? payload.messages : [];
      msgs.forEach((m) => this._storePmInCache(m));
      redrawFromCache();
    };
    socket?.on("chat:pm:history", onPmHistory);
    socket?.emit("chat:pm:history", { friend_id: toId });

    return {
      destroy: () => {
        window.removeEventListener("keydown", keyListener);
        socket?.off("chat:pm:message", onPmMessage);
        socket?.off("chat:pm:history", onPmHistory);
        objs.forEach(o => { try { o?.destroy(); } catch(e){} });
      }
    };
  },

  _initWorldSocket(cb) {
    const playerData = this.registry.get("playerData") || JSON.parse(localStorage.getItem("playerData") || "null");
    const token = playerData?.token || localStorage.getItem("token");
    if (!token) return;

    if (this._worldSocket?.connected) { cb(); return; }

    this._worldSocket?.disconnect();
    this._worldSocket = io(SERVER_URL, {
      transports: ["websocket", "polling"],
      auth: { token }
    });
    attachLiveOpsSocket(this._worldSocket);
    this._worldSocket.on("connect", () => cb());

    // ── Mời vào phòng / Duyệt xin vào phòng ───────────────────────
    this._worldSocket.on("room:invited", (data) => {
      if (!data?.roomData) return;
      this._showConfirm(
        `${data.from_name || "Bạn bè"} mời bạn vào phòng #${data.room_id}. Vào ngay?`,
        () => {
          this._destroyFriendPanel?.();
          this.scene.start("RoomScene", { roomData: data.roomData });
        }
      );
    });
    this._worldSocket.on("room:join_approved", (data) => {
      if (!data?.roomData) return;
      this._showToast?.("Đã được duyệt vào phòng!");
      this._destroyFriendPanel?.();
      this.scene.start("RoomScene", { roomData: data.roomData });
    });
    this._worldSocket.on("room:join_rejected", (data) => {
      this._showToast?.(data?.message || "Yêu cầu vào phòng bị từ chối.");
    });

    // ── Thông báo real-time từ CSKH Admin (Hỗ Trợ Tier 2) ────────
    this._worldSocket.on("support:admin_reply", (data) => {
      this._supportUnreadDot?.setVisible(true);
      this._showToast?.(`🎧 CSKH đã trả lời phiếu ${data?.ticket_code || ""}!`);
    });
    this._worldSocket.on("support:ticket_resolved", (data) => {
      this._supportUnreadDot?.setVisible(true);
      this._showToast?.(`⭐ Phiếu ${data?.ticket_code || ""} đã giải quyết — hãy chấm điểm hài lòng!`);
    });

    // ── Lắng nghe PM đến (luôn lưu vào cache dù khung chat chưa mở + track unread) ──
    this._worldSocket.on("chat:pm:message", (data) => {
      this._storePmInCache(data);

      const myId = Number(this.player?.user?.id || getPlayerData(this)?.user?.id || 0);
      const isMe = Number(data.from_id) === myId;
      if (isMe) return; // tin mình gửi không tính unread

      // Chỉ tăng unread nếu tab Bạn Bè không đang active với đúng người này
      const fromId = Number(data.from_id);
      const isViewingThisConv = this._chatPanelOpen
        && this._activeTab === 1
        && this._pmFriend
        && Number(this._pmFriend.friend_uid ?? this._pmFriend.id) === fromId;

      if (!isViewingThisConv) {
        if (!this._pmUnreadTotal) this._pmUnreadTotal = 0;
        if (!this._pmUnreadPerFriend) this._pmUnreadPerFriend = new Map();
        this._pmUnreadTotal++;
        this._pmUnreadPerFriend.set(fromId, (this._pmUnreadPerFriend.get(fromId) || 0) + 1);
        this._updateChatBadge?.();
        if (this._chatPanelOpen && this._chatPanelBuildTabs) {
          this._chatPanelBuildTabs();
        }
        // Nếu đang mở danh sách Bạn Bè (chưa bấm vào ai), cập nhật luôn dòng tin nhắn mới nhất
        if (this._chatPanelOpen && this._activeTab === 1 && !this._pmFriend) {
          this._worldSocket?.emit("friend:list");
        }
      }
    });

    // ── Lắng nghe YC kết bạn mới khi FriendPanel chưa mở ────────
    this._worldSocket.on("friend:request:incoming", () => {
      if (this._friendPanelOpen) return; // FriendPanel tự xử lý
      this._friendRequestCount = (this._friendRequestCount || 0) + 1;
      this._updateFriendBadge?.(this._friendRequestCount);
    });
  }
};
