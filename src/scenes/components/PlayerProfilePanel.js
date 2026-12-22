/**
 * PlayerProfilePanel — Panel xem thông tin người chơi (Danh sách bạn bè / Phòng chờ / Bàn chơi)
 * Tái sử dụng 100% component dùng chung renderProfileCardView (profileCardView.js)
 * để đồng bộ tuyệt đối với Tab THÔNG TIN trong Hồ Sơ Cá Nhân (LobbyScene).
 */
import { drawCreamBoxPanel } from "../../utils/creamPanel.js";
import { renderProfileCardView } from "../../utils/profileCardView.js";

export default class PlayerProfilePanel {
  constructor(scene, { socket, depth = 500 }) {
    this.scene  = scene;
    this.socket = socket;
    this.depth  = depth;
    this._objs  = [];
    this._view  = null;
    this._open  = false;
  }

  open(width, height, player, myUserId = null) {
    if (this._open) this.destroy();
    this._open   = true;
    this._player = player;

    const W  = 680;
    const H  = 396;
    const L  = Math.round(width  / 2 - W / 2);
    const T  = Math.round(height / 2 - H / 2);
    const R  = 22;
    const D  = this.depth;

    const push = (o) => { this._objs.push(o); return o; };

    // ── Overlay tối + click ra ngoài để đóng ─────────────────────────
    push(this.scene.add.graphics().setDepth(D - 1))
      .fillStyle(0x000000, 0.62).fillRect(0, 0, width, height);
    push(this.scene.add.zone(width / 2, height / 2, width, height)
      .setInteractive().setDepth(D - 1))
      .on("pointerdown", () => this.destroy());

    // ── Panel kem chuẩn CSKH / LobbyScene ────────────────────────────
    drawCreamBoxPanel(this.scene, {
      left: L,
      top: T,
      width: W,
      height: H,
      radius: R,
      depth: D + 1,
      push,
    });
    push(this.scene.add.zone(L + W / 2, T + H / 2, W, H)
      .setInteractive().setDepth(D + 1));

    // ── Nút X góc trên-phải đồng bộ kích thước & hiệu ứng ────────────
    const closeR    = 21;
    const closeSize = closeR * 2.15;
    const closeX    = L + W;
    const closeY    = T;
    const closeShadow = push(this.scene.add.ellipse(closeX, closeY + 3, closeSize * 0.88, closeSize * 0.88, 0x000000, 0.32)
      .setDepth(D + 8));
    const closeBtn = push(this.scene.add.image(closeX, closeY, "close_btn")
      .setDisplaySize(closeSize, closeSize).setOrigin(0.5).setDepth(D + 9));
    const baseSX = closeBtn.scaleX;
    const baseSY = closeBtn.scaleY;
    const closeZone = push(this.scene.add.zone(closeX, closeY, closeR * 2.5, closeR * 2.5)
      .setInteractive({ cursor: "pointer" }).setDepth(D + 10));
    closeZone.on("pointerover", () => {
      this.scene.tweens?.killTweensOf(closeBtn);
      this.scene.tweens?.add({
        targets: closeBtn, scaleX: baseSX * 1.08, scaleY: baseSY * 1.08, duration: 120, ease: "Quad.easeOut",
      });
      closeBtn.setAlpha(0.92);
      closeShadow.setScale(1.06);
    });
    closeZone.on("pointerout", () => {
      this.scene.tweens?.killTweensOf(closeBtn);
      this.scene.tweens?.add({
        targets: closeBtn, scaleX: baseSX, scaleY: baseSY, duration: 120, ease: "Quad.easeOut",
      });
      closeBtn.setAlpha(1);
      closeShadow.setScale(1);
    });
    closeZone.on("pointerdown", () => {
      this.scene.tweens?.killTweensOf(closeBtn);
      closeBtn.setScale(baseSX * 0.92, baseSY * 0.92);
    });
    closeZone.on("pointerup", () => this.destroy());

    // ── Toast nhỏ hiển thị trạng thái kết bạn ────────────────────────
    const showPanelToast = (msg, color = "#ffffff") => {
      if (this._panelToast?.active) { try { this._panelToast.destroy(); } catch (e) {} }
      const t = this.scene.add.text(L + W / 2, T + H - 16, msg, {
        fontFamily: "Signika", fontSize: "13px", color,
        fontStyle: "bold", stroke: "#000000", strokeThickness: 3,
        backgroundColor: "#00000088", padding: { x: 10, y: 5 },
      }).setOrigin(0.5, 1).setDepth(D + 11).setAlpha(0);
      this._objs.push(t);
      this._panelToast = t;
      this.scene.tweens?.add({
        targets: t, alpha: 1, duration: 180,
        onComplete: () => {
          this.scene.time?.delayedCall(2000, () => {
            this.scene.tweens?.add({
              targets: t, alpha: 0, duration: 300,
              onComplete: () => { try { t.destroy(); } catch (e) {} },
            });
          });
        },
      });
    };

    // ── Tái sử dụng layout 2 cột dùng chung ──────────────────────────
    const PAD = 20;
    const isSelf = myUserId != null && Number(myUserId) === Number(player.user_id);
    this._view = renderProfileCardView(this.scene, {
      left: L + PAD,
      top: T + 18,
      width: W - PAD * 2,
      height: H - 36,
      depth: D + 1,
      push,
      isAlive: () => this._open,
      isSelf,
      initialName: player.name || "Player",
      initialUsername: player.username || "",
      userId: player.user_id,
      avatarId: player.active_avatar_id || 1,
      onAddFriend: isSelf ? null : () => {
        this.socket?.emit("friend:request", { to_id: player.user_id });
      },
    });

    if (player.character_name && player.character_name !== "Unknown") {
      this._view.setCharacter(player.character_name, player.skin_id || 1, {
        animate: false, wingId: player.active_wing_id ?? player.wing_id,
      });
    }
    if (player.active_bg_id) {
      const bgKey = `bg_${player.active_bg_id}`;
      if (this.scene.textures.exists(bgKey)) {
        this._view.setBackground(bgKey, null);
      }
    }

    if (!isSelf) {
      this._onFriendSent = () => {
        this._view?.setFriendState?.("pending_sent");
        showPanelToast("Đã gửi lời mời kết bạn!", "#44ff88");
        this.scene._showToast?.("Đã gửi lời mời kết bạn!");
      };
      this._onFriendError = (d) => {
        if (d.message && d.message.includes("đã là bạn")) {
          this._view?.setFriendState?.("accepted");
        } else if (d.message && d.message.includes("Đã gửi")) {
          this._view?.setFriendState?.("pending_sent");
        }
        showPanelToast(d.message || "Lỗi", "#ff6666");
        this.scene._showToast?.(d.message);
      };
    }

    this._bindProfileResult();
    this.socket?.emit("room:player:profile", { user_id: player.user_id });
    return this;
  }

  destroy() {
    this._unbindProfileResult();
    this._view?.destroy?.();
    this._view = null;
    this._objs.forEach(o => { try { o?.destroy?.(); } catch (e) {} });
    this._objs = [];
    this._open = false;
  }

  _bindProfileResult() {
    this._onProfileResult = (data) => {
      if (!this._open || Number(data.user_id) !== Number(this._player?.user_id)) return;
      if (data.error) { this._view?.setStats({ error: data.error }); return; }

      if (data.active_avatar_id) {
        this._view?.setAvatar(data.active_avatar_id);
      }
      if (data.name || data.username) {
        this._view?.setIdentity(data.name || this._player?.name, data.username || "", data.user_id);
      }
      if (data.friend_status === "accepted" || data.friend_status === "pending_sent") {
        this._view?.setFriendState?.(data.friend_status);
      }
      if (data.character_name && data.character_name !== "Unknown") {
        this._view?.setCharacter(data.character_name, data.skin_id || 1, {
          animate: false, wingId: data.active_wing_id,
        });
      }
      if (data.active_bg_id && data.active_bg_path) {
        this._view?.setBackground(`bg_${data.active_bg_id}`, data.active_bg_path);
      } else {
        this._view?.setBackground(null, null);
      }
      this._view?.setSeasonCosmetic(data.season_cosmetic);
      this._view?.setTopBadges(data.top_badges);
      if (data.season_tier) this._view?.setRankTier(data.season_tier, data.season_exp);
      this._view?.setStats({
        totalGames: data.total_games || 0,
        totalWins:  data.total_wins  || 0,
        createdAt:  data.created_at  || null,
        elo:        data.elo         ?? null,
        vipTier:    data.vip_tier    ?? null,
        totalTopupVnd: data.total_topup_vnd ?? 0,
      });
      this._view?.setTarotCards(data.tarot_cards || []);
    };

    if (!this._onFriendSent)  this._onFriendSent  = () => this.scene._showToast?.("Đã gửi lời mời kết bạn!");
    if (!this._onFriendError) this._onFriendError = (d) => this.scene._showToast?.(d.message);
    this.socket?.on("room:player:profile:result", this._onProfileResult);
    this.socket?.on("friend:request:sent",        this._onFriendSent);
    this.socket?.on("friend:request:error",       this._onFriendError);
  }

  _unbindProfileResult() {
    if (this._onProfileResult) { this.socket?.off("room:player:profile:result", this._onProfileResult); this._onProfileResult = null; }
    if (this._onFriendSent)    { this.socket?.off("friend:request:sent",        this._onFriendSent);    this._onFriendSent    = null; }
    if (this._onFriendError)   { this.socket?.off("friend:request:error",       this._onFriendError);   this._onFriendError   = null; }
  }
}
