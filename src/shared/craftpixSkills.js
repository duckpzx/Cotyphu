export const CRAFTPIX_SKILLS = {
  Bloody_Alchemist: {
    passive: { name: "Chiết Xuất", desc: "Bật nội tại để nhận thêm 10 Nộ khi đặt hoặc nâng cấp Tinh Cầu thành công.", type: "distill_rage", value: 10, icon: 18 },
    active: { name: "Phản Ứng Luyện Kim", desc: "Nâng Tinh Cầu Lv1 của mình từ xa. Vẫn cần mở Lv2 và trả đủ tiền. Lần nâng cấp này không hồi Nộ.", type: "remote_upgrade", value: 0, icon: 37, fx: "fire_ball" },
  },
  Seer: {
    passive: { name: "Giải Mã Điềm Báo", desc: "Bật nội tại để nhận thêm 15 Nộ khi trả lời đúng câu hỏi tiếp theo.", type: "decode_omen", value: 15, icon: 8 },
    active: { name: "Ngã Rẽ Định Mệnh", desc: "Sau khi tung, có 5 giây chọn đi đủ bước hoặc bớt 1 bước. Hết giờ đi đủ bước.", type: "fate_choice", value: 5, icon: 25, fx: "water_ball" },
  },
  Valkyrie: {
    passive: { name: "Kiên Định", desc: "Bật nội tại để giảm 2 ô ở lần tiếp theo bị kỹ năng đối thủ đẩy lùi.", type: "stand_ground", value: 2, icon: 9 },
    active: { name: "Khiên Hộ Tống", desc: "Gỡ 1 Lời Nguyền hoặc Dấu Ấn cho mình hay đồng đội. Nếu đang sạch hiệu ứng, chặn 1 lần dính chúng hoặc Bẫy Độc đến đầu lượt sau của mục tiêu.", type: "escort_shield", value: 0, icon: 13, fx: "water_ball" },
  },
};

export const CRAFTPIX_SKILL_ICONS = Object.fromEntries(
  Object.values(CRAFTPIX_SKILLS).flatMap(({ passive, active }) => [[passive.type, passive.icon], [active.type, active.icon]]),
);
