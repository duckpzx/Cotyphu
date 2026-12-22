// Stable IDs and original image URLs for the shop API.
// The game renders the animated atlas in src/utils/wingAnimation.js.
const WING_NAMES = [
  "Cánh Lông Trắng", "Cánh Bóng Tối", "Cánh Nâu Uốn Lượn", "Cánh Hắc Vũ",
  "Cánh Tiên Hồng", "Cánh Dơi Đỏ", "Cánh Dơi Tím", "Cánh Bướm Lục Bảo",
  "Cánh Cầu Vồng", "Cánh Kim Long", "Cánh Lưu Vân", "Cánh Lông Nâu",
  "Cánh Lam Thần", "Cánh Hoa Sương", "Cánh Hồng Nguyệt", "Cánh Băng Lam",
];

export const WING_CATALOG = WING_NAMES.map((name, index) => {
  const id = index + 1;
  const tier = id <= 4 ? "Phổ thông" : id <= 8 ? "Hiếm" : id <= 12 ? "Sử thi" : "Huyền thoại";
  const price_ecoin = id <= 4 ? 15000 : id <= 8 ? 25000 : id <= 12 ? 40000 : 60000;
  return {
    id,
    name,
    tier,
    price_ecoin,
    image_path: `assets/wings/meowbaby/wing_${String(id).padStart(2, "0")}.png`,
  };
});

export function getWingById(id) {
  return WING_CATALOG.find((wing) => Number(wing.id) === Number(id)) || null;
}
