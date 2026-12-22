import { STRATEGY_TAROTS } from "./strategyTarots.js";
import { ABILITY_VISUAL_PRESETS } from "./abilityVfx.js";

const value = (label, initial, max = 100) => ({ label, initial, min: 1, max });
const effect = (label, target, detail, parameter) => ({ label, target, detail, parameter });

export const ABILITY_VISUALS = Object.fromEntries(Object.entries(ABILITY_VISUAL_PRESETS)
  .map(([key, preset]) => [key, preset.label]));

export const TAROT_TEMPLATES = {
  skip_turn_enemy: effect("Khóa lượt", "Một đối thủ", "Bỏ lượt kế tiếp của người được chọn."),
  extra_roll: effect("Tung thêm", "Bản thân", "Nhận thêm một lần tung trong lượt."),
  steal_cash_percent: effect("Cướp tiền", "Một đối thủ", "Chuyển một phần tiền mặt của đối thủ sang cho bạn.", value("Tiền mặt bị lấy (%)", 20)),
  move_forward_range: effect("Nhanh chân", "Bản thân", "Tiến thêm từ 1 đến 6 ô sau khi tung, ưu tiên ô không có Tinh Cầu địch."),
  tax_multiplier: effect("Tăng tiền thuê", "Tối đa hai Tinh Cầu ngẫu nhiên của mình", "Nhân tiền thuê từ 1,5 đến 2 lần."),
  recover_house_money: effect("Hoàn tiền thuê", "Bản thân", "Hoàn tiền thuê nếu phải trả trong lượt này."),
  destroy_enemy_house: effect("Giải tỏa", "Tinh Cầu của địch", "Phá công trình ở ô đã chọn."),
  swap_planet: effect("Hoán đổi", "Một Tinh Cầu của mỗi bên", "Đổi quyền sở hữu của hai ô được chọn."),
  bonus_starting_cash_percent: effect("Nhận tiền thưởng", "Bản thân", "Nhận tiền dựa trên vốn khởi điểm của ván.", value("Vốn khởi điểm nhận thêm (%)", 30)),
  protect_planet_turns: effect("Bảo vệ Tinh Cầu", "Tinh Cầu của mình", "Bảo vệ ô được chọn trong 3 lượt."),
  ...Object.fromEntries(STRATEGY_TAROTS.map(card => [card.effect_type,
    effect(card.name, card.effect_type === "tarot_liquidation" ? "Tinh Cầu của mình" : "Bản thân", card.description),
  ])),
};

export const PASSIVE_TEMPLATES = {
  none: effect("Không có nội tại", "", ""),
  start_bonus_percent: effect("Thưởng khi qua Xuất Phát", "", "", value("Thưởng thêm (%)", 15)),
  build_discount_percent: effect("Giảm chi phí xây", "", "", value("Chi phí giảm (%)", 15, 90)),
  rent_bonus_percent: effect("Tăng tiền thuê thu được", "", "", value("Tiền thuê tăng (%)", 10)),
  rent_discount_percent: effect("Giảm tiền thuê phải trả", "", "", value("Tiền thuê giảm (%)", 10)),
  touch_tax_percent: effect("Thu tiền khi chạm người khác", "", "", value("Tiền mặt bị thu (%)", 3)),
  siphon_rent_percent: effect("Hưởng một phần tiền thuê", "", "", value("Phần tiền thuê nhận (%)", 5)),
  revive_cash_percent: effect("Hồi tiền khi gặp nguy", "", "", value("Ngưỡng theo vốn khởi điểm (%)", 15)),
  distill_rage: effect("Nhận Nộ khi xây hoặc nâng cấp", "", "", value("Nộ nhận thêm", 10)),
  decode_omen: effect("Nhận Nộ khi trả lời đúng", "", "", value("Nộ nhận thêm", 15)),
  stand_ground: effect("Giảm số ô bị đẩy lùi", "", "", value("Số ô được giảm", 2, 3)),
};

export const ACTIVE_TEMPLATES = {
  none: { ...effect("Không có chiêu Nộ", "", ""), mode: "none" },
  remote_upgrade: { ...effect("Nâng Tinh Cầu từ xa", "Tinh Cầu Lv.1 của mình", "Vẫn cần mở Lv.2 và đủ tiền."), mode: "none" },
  fate_choice: { ...effect("Rẽ nhánh vận mệnh", "Ô đến sau khi tung", "Cho chọn điểm đến; hết giờ dùng kết quả mặc định.", value("Thời gian chọn (giây)", 5, 10)), mode: "none" },
  escort_shield: { ...effect("Khiên hộ tống", "Bản thân hoặc đồng đội", "Gỡ hoặc chặn một hiệu ứng bất lợi."), mode: "none" },
  dice_bias: { ...effect("Chọn tầm xúc xắc", "Bản thân", "Chọn tầm thấp hoặc cao cho lần tung tới."), mode: "none" },
  weaken_cell_rent: { ...effect("Giảm tiền thuê một ô", "Tinh Cầu của địch", "Giảm tiền thuê trên ô được chọn.", value("Tiền thuê giảm (%)", 40, 90)), mode: "enemy_cell" },
  rent_shield: { ...effect("Khiên tiền thuê", "Bản thân", "Giảm một lần tiền thuê kế tiếp khi khiên còn hiệu lực.", value("Tiền thuê giảm (%)", 50, 90)), mode: "self" },
  push_back_enemy: { ...effect("Đẩy lùi đối thủ", "Một đối thủ", "Đẩy đối thủ lùi ngẫu nhiên 2 hoặc 3 ô."), mode: "enemy" },
  curse_enemy: { ...effect("Nguyền rủa", "Một đối thủ", "Tăng chi phí thuê và xây của mục tiêu trong 2 lượt.", value("Chi phí tăng (%)", 25)), mode: "enemy" },
  soul_mark: { ...effect("Đánh dấu đối thủ", "Một đối thủ", "Nhận thêm tiền khi mục tiêu phải trả tiền thuê trong 2 lượt.", value("Tính theo tiền thuê (%)", 25)), mode: "enemy" },
  poison_trap: { ...effect("Đặt bẫy độc", "Một ô đường đi", "Bẫy tồn tại 3 lượt, làm đối thủ mất tiền khi dẫm vào.", value("Tiền mặt mất (%)", 10, 50)), mode: "any_cell" },
};
