export const STRATEGY_TAROTS = [
  [11, "Phiếu Xây Dựng", "tarot_build_coupon", "Giảm 15% chi phí đặt hoặc nâng một Tinh Cầu trong lượt này. Không áp dụng khi mua lại của đối thủ.", 5, 3],
  [12, "Khiên Hộ Tống", "tarot_safety_ward", "Chặn một Bẫy Độc hoặc một đòn Quái Vật đánh vào Tinh Cầu của bạn. Hết hiệu lực đầu lượt kế tiếp của bạn.", 6, 4],
  [13, "Thanh Khoản", "tarot_liquidation", "Bán ngay một Tinh Cầu của bạn và thu 60% vốn đã đầu tư. Ô đó trở về ô trống.", 5, 3],
  [14, "Xúc Xắc Cân Bằng", "tarot_balanced_dice", "Trong lần tung tiếp theo, mỗi viên chỉ ra từ 2 đến 5. Tổng nằm trong khoảng 4 đến 10.", 5, 3],
  [15, "Học Bổng", "tarot_scholarship", "Nếu trả lời đúng tại ô Thầy Giáo trong lượt này, nhận thêm tiền trong ván bằng nửa mức cược.", 4, 2],
  [16, "Vé Qua Trạm", "tarot_start_ticket", "Khi đi qua Xuất Phát trong lượt này, nhận thêm 25% thưởng cơ bản, tối đa bằng mức cược.", 5, 3],
].map(([id, name, effect_type, description, cooldown_seconds, levelTwo]) => ({
  id, name, effect_type, description, cooldown_seconds, levelTwo,
}));
