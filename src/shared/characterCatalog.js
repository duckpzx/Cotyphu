/**
 * characterCatalog.js — Nguồn chân lý dùng chung cho tên hiển thị Nhân vật & Trang phục
 * Đồng bộ giữa Túi Đồ (BagScene), Cửa Hàng (ShopScene) và các màn hình khác.
 */

export const CHARACTER_DISPLAY_NAMES = {
  Dark_Oracle: "Tiên Tri Bóng Tối",
  Forest_Ranger: "Kiểm Lâm Cổ Đại",
  Golem: "Người Đá Golem",
  Minotaur: "Bò Thần Minotaur",
  Necromancer_of_the_Shadow: "Pháp Sư Hắc Ám",
  Reaper_Man: "Thần Chết",
  Zombie_Villager: "Xác Sống Làng Cổ",
  Bloody_Alchemist: "Luyện Kim Sư",
  Seer: "Tiên Kiến Sa Mạc",
  Valkyrie: "Nữ Vệ Binh",
};

export const STARTER_CHARACTER_NAMES = [
  "Dark_Oracle",
  "Forest_Ranger",
  "Golem",
  "Minotaur",
];

export const SHOP_ONLY_CHARACTER_NAMES = [
  "Necromancer_of_the_Shadow",
  "Reaper_Man",
  "Zombie_Villager",
  "Bloody_Alchemist",
  "Seer",
  "Valkyrie",
];

export const CHARACTER_SKIN_NAMES = {
  Dark_Oracle: {
    1: "Áo Choàng Đêm",
    2: "Huyết Nguyệt",
    3: "Hư Không Tối Thượng",
  },
  Forest_Ranger: {
    1: "Lục Diệp",
    2: "Thợ Săn Hoàng Hôn",
    3: "Vệ Thần Rừng Thiêng",
  },
  Golem: {
    1: "Băng Thạch",
    2: "Dung Nham Cổ",
    3: "Kim Cương Bất Hoại",
  },
  Minotaur: {
    1: "Chiến Binh Mê Cung",
    2: "Huyết Giáp Cuồng Nộ",
    3: "Ma Vương Hoàng Kim",
  },
  Necromancer_of_the_Shadow: {
    1: "U Minh Khởi Nguyên",
    2: "Linh Hồn Băng Giá",
    3: "Chúa Tể Bóng Đêm",
  },
  Reaper_Man: {
    1: "Lưỡi Hái Đen",
    2: "Bóng Ma Lam Hỏa",
    3: "Tử Thần Hoàng Hôn",
  },
  Zombie_Villager: {
    1: "Dân Làng U Ám",
    2: "Độc Dược Đột Biến",
    3: "Vua Xác Sống",
  },
  Bloody_Alchemist: {
    1: "Kính Hồng Ngọc",
    2: "Áo Choàng Huyết Sắc",
    3: "Bóng Tím",
  },
  Seer: {
    1: "Vàng Sa Mạc",
    2: "Mắt Lam Lữ Hành",
    3: "Mặt Nạ Hoàng Hôn",
  },
  Valkyrie: {
    1: "Giáp Ngân Vũ",
    2: "Cánh Bạc",
    3: "Giáp Đồng Cổ",
  },
};

const FALLBACK_SKIN_NAMES = {
  1: "Nguyên Bản",
  2: "Tinh Anh",
  3: "Huyền Thoại",
};

export function getCharacterDisplayName(charName) {
  if (!charName) return "???";
  return CHARACTER_DISPLAY_NAMES[charName] || String(charName).replace(/_/g, " ");
}

export function getCharacterSkinName(charName, skinNum) {
  const num = Number(skinNum) || 1;
  const byChar = charName ? CHARACTER_SKIN_NAMES[charName] : null;
  if (byChar && byChar[num]) return byChar[num];
  return FALLBACK_SKIN_NAMES[num] || `Trang phục ${num}`;
}
