// ═══════════════════════════════════════════════════════════════════════
//  TarotButtonWidget.js
//  Nút mở thẻ bài 3D Candy Pill đồng bộ hiển thị giữa màn hình khi đến lượt
//  Tích hợp: this.tarotBtn = new TarotButtonWidget(scene, tarotModal)
// ═══════════════════════════════════════════════════════════════════════
import { createCandyPillButton } from "../../utils/candyButton.js";

export default class TarotButtonWidget {
  constructor(scene, tarotModal) {
    this.scene      = scene;
    this.modal      = tarotModal;
    this._objs      = [];
    this._pulse     = null;
    this._visible   = false;
    this._btnStateKey = "";
  }

  create(minRatio) {
    const sc = this.scene;
    const { width } = sc.scale;
    const S = minRatio;

    // Vị trí: phía trên cùng, ngay dưới bộ đếm "LƯỢT"
    this._bx = width / 2;
    this._by = 90 * S;
    this._S  = S;
    this._BW = Math.round(188 * S);
    this._BH = Math.round(44 * S);

    this._buildButton("THẺ BÀI", "orange");
    this.hide(); // ẩn ban đầu
  }

  _clearVisuals() {
    this._stopPulse();
    this._objs.forEach(o => { try { o?.destroy?.(); } catch {} });
    this._objs = [];
    this._glowG = null;
    this._pill = null;
  }

  _buildButton(label, variant) {
    const stateKey = `${variant}::${label}`;
    if (this._btnStateKey === stateKey && this._pill?.img?.active) return;
    this._btnStateKey = stateKey;

    const wasVisible = this._visible;
    this._clearVisuals();

    const sc = this.scene;
    const S  = this._S || 1;
    const D  = 55;
    const bx = this._bx;
    const by = this._by;
    const BW = this._BW;
    const BH = this._BH;
    const isReady = variant === "orange";

    // Hào quang vàng dịu phía sau nút khi thẻ bài sẵn sàng
    if (isReady) {
      this._glowG = sc.add.graphics().setDepth(D);
      this._glowG.fillStyle(0xffcc33, 0.22);
      this._glowG.fillRoundedRect(
        bx - BW / 2 - 7 * S,
        by - BH / 2 - 6 * S,
        BW + 14 * S,
        BH + 12 * S,
        BH / 2 + 7 * S
      );
      this._objs.push(this._glowG);
    }

    // Nút 3D Candy Pill đồng bộ toàn bộ game
    this._pill = createCandyPillButton(sc, {
      x: bx,
      y: by,
      w: BW,
      h: BH,
      label,
      variant,
      fontSize: Math.max(15, Math.round(18 * S)),
      depth: D + 2,
      zoneDepth: D + 5,
      onClick: () => this.modal?.open(),
    });
    this._objs.push(...this._pill.objects);

    // Đồng bộ trạng thái ẩn/hiện hiện tại
    this._objs.forEach(o => o?.setVisible?.(wasVisible));
    if (this._pill?.zone) {
      if (wasVisible) this._pill.zone.setInteractive({ useHandCursor: true });
      else this._pill.zone.disableInteractive();
    }
    if (wasVisible && isReady) this._startPulse();
  }

  /**
   * Cập nhật trạng thái cooldown của nút dựa trên tarot runtime.
   * Gọi sau mỗi lần server emit tarot_state.
   */
  updateCooldownState() {
    const sc    = this.scene;
    const myUid = sc._myUserId?.();
    if (!myUid) return;

    const myState   = sc.tarotStateByUserId?.[myUid];
    const me        = (sc.gamePlayers || []).find(p => Number(p.user_id) === Number(myUid));
    const activeIds = sc._normalizeTarotIds?.(me?.active_tarot_ids) || [];
    const runtime   = myState?.tarot_runtime || {};

    const allOnCd = activeIds.length > 0 && activeIds.every(id => {
      return Number(runtime[id]?.cooldown_turns_left ?? 0) > 0;
    });

    this._onCooldown = allOnCd;

    let label = "THẺ BÀI";
    let variant = "orange";
    if (myState?.used_tarot_this_turn) {
      label = "ĐÃ DÙNG THẺ";
      variant = "gray";
    } else if (allOnCd) {
      let minCd = Infinity;
      activeIds.forEach(id => {
        const left = Number(runtime[id]?.cooldown_turns_left ?? 0);
        if (left > 0 && left < minCd) minCd = left;
      });
      label = minCd !== Infinity ? `HỒI ${minCd} LƯỢT` : "ĐANG HỒI";
      variant = "gray";
    }

    this._buildButton(label, variant);
  }

  show() {
    if (this._visible) return;
    this._visible = true;
    this._objs.forEach(o => o?.setVisible?.(true));
    if (this._pill?.zone?.active) {
      this._pill.zone.setInteractive({ useHandCursor: true });
    }
    this._startPulse();
  }

  hide() {
    this._visible = false;
    this._objs.forEach(o => o?.setVisible?.(false));
    if (this._pill?.zone?.active) {
      this._pill.zone.disableInteractive();
    }
    this._stopPulse();
  }

  _startPulse() {
    this._stopPulse();
    if (!this._glowG?.active) return;
    this._pulse = this.scene.tweens.add({
      targets: this._glowG,
      alpha: { from: 0.72, to: 0.18 },
      duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut"
    });
  }

  _stopPulse() {
    if (this._pulse) { this._pulse.stop(); this._pulse = null; }
  }

  destroy() {
    this._clearVisuals();
  }
}