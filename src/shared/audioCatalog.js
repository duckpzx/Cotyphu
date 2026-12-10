// =============================================================================
// src/shared/audioCatalog.js
// Single Source of Truth cho toàn bộ 19 track âm thanh & nhạc nền (Client + Server)
// =============================================================================

export const AUDIO_TRACKS = [
  // ── NHẠC NỀN (BGM) ─────────────────────────────────────────────
  { id: "lobby_bgm",      category: "bgm",    label: "Nhạc nền Sảnh Chờ",         desc: "Phát lặp lại ở màn hình đăng nhập, Sảnh Chờ, Cửa Hàng, Tủ Đồ", default_url: "assets/audio/bgm/bgm_lobby.mp3",                  default_volume: 0.56 },
  { id: "board_bgm",      category: "bgm",    label: "Nhạc nền Trong Trận Đấu",   desc: "Phát lặp lại trong suốt ván chơi Cờ Tỷ Phú",                    default_url: "assets/audio/bgm/bgm_board.mp3",                  default_volume: 0.44 },

  // ── ÂM THANH GIAO DIỆN DÙNG CHUNG (UI SFX) ────────────────────
  { id: "click_sfx",      category: "shared", label: "Click nút chung",           desc: "Phát mỗi khi người chơi chạm/click vào giao diện",              default_url: "assets/audio/sfx/ui/sfx_ui_click.mp3",            default_volume: 0.90 },
  { id: "click2_sfx",     category: "shared", label: "Chuyển Tab",                desc: "Phát khi chuyển tab Cửa Hàng, Tủ Đồ, Bạn Bè",                   default_url: "assets/audio/sfx/ui/sfx_ui_select.mp3",           default_volume: 1.00 },
  { id: "out_sfx",        category: "shared", label: "Đóng / Quay lại",           desc: "Phát khi bấm nút quay lại hoặc đóng hộp thoại",                 default_url: "assets/audio/sfx/ui/sfx_ui_back.mp3",             default_volume: 1.00 },
  { id: "buy_sfx",        category: "shared", label: "Mua vật phẩm (Shop)",       desc: "Phát khi mua thành công trang phục, avatar, vật phẩm",          default_url: "assets/audio/sfx/ui/sfx_shop_buy.mp3",            default_volume: 1.00 },
  { id: "use_sfx",        category: "shared", label: "Trang bị / Sử dụng",        desc: "Phát khi trang bị skin hoặc sử dụng vật phẩm trong Tủ Đồ",      default_url: "assets/audio/sfx/ui/sfx_item_equip.mp3",          default_volume: 1.00 },

  // ── ÂM THANH TRONG TRẬN ĐẤU (BOARD SFX) ───────────────────────
  { id: "board_start",    category: "board",  label: "Bắt đầu ván đấu",           desc: "Hiệu ứng âm thanh khai cuộc khi vào bàn cờ",                    default_url: "assets/audio/sfx/board/sfx_match_start.mp3",      default_volume: 1.00 },
  { id: "board_dice",     category: "board",  label: "Tung xúc xắc",              desc: "Âm thanh lắc và thả xúc xắc mỗi lượt",                          default_url: "assets/audio/sfx/board/sfx_dice_roll.mp3",        default_volume: 1.00 },
  { id: "board_footstep", category: "board",  label: "Bước chân nhân vật",        desc: "Phát lặp khi nhân vật di chuyển từng ô trên bàn cờ",            default_url: "assets/audio/sfx/board/sfx_step.mp3",             default_volume: 1.00 },
  { id: "board_coin",     category: "board",  label: "Nhận tiền / Thu tiền thuê", desc: "Hiệu ứng xu vang lên khi nhận tiền hoặc thu thuế",              default_url: "assets/audio/sfx/board/sfx_coin_gain.mp3",        default_volume: 1.00 },
  { id: "board_buy",      category: "board",  label: "Mua đất / Xây công trình",  desc: "Phát khi mua ô đất hoặc xây nhà trên bàn cờ",                   default_url: "assets/audio/sfx/board/sfx_property_buy.mp3",     default_volume: 1.00 },
  { id: "board_increase", category: "board",  label: "Nâng cấp / Tăng giá trị",   desc: "Phát khi nâng cấp nhà hoặc tăng sức mạnh",                      default_url: "assets/audio/sfx/board/sfx_upgrade_success.mp3",  default_volume: 1.00 },
  { id: "board_answer",   category: "board",  label: "Trả lời Quiz đúng",         desc: "Phát khi trả lời chính xác câu hỏi trắc nghiệm",                default_url: "assets/audio/sfx/board/sfx_quiz_correct.mp3",     default_volume: 1.00 },
  { id: "board_err",      category: "board",  label: "Lỗi / Trả lời sai",         desc: "Phát khi trả lời sai, hết tiền hoặc thao tác không hợp lệ",     default_url: "assets/audio/sfx/board/sfx_error.mp3",            default_volume: 1.00 },
  { id: "board_tarot",    category: "board",  label: "Rút / Dùng thẻ Tarot",      desc: "Hiệu ứng huyền bí khi mở hoặc kích hoạt thẻ Tarot",             default_url: "assets/audio/sfx/board/sfx_tarot_cast.mp3",       default_volume: 1.00 },
  { id: "board_skill",    category: "board",  label: "Tiếng kỹ năng nhân vật",    desc: "Phát khi nhân vật kích hoạt kỹ năng đặc biệt",                  default_url: "assets/audio/sfx/board/sfx_char_skill.mp3",       default_volume: 1.00 },
  { id: "board_hunter",   category: "board",  label: "Tiếng Thợ Săn (Hunter)",    desc: "Âm thanh sự kiện Thợ Săn / chiến đấu NPC",                      default_url: "assets/audio/sfx/board/sfx_npc_monster.mp3",      default_volume: 1.00 },
  { id: "board_teacher",  category: "board",  label: "Tiếng Thầy Giáo (Teacher)", desc: "Âm thanh sự kiện gặp Thầy Giáo / Quiz đặc biệt",                default_url: "assets/audio/sfx/board/sfx_npc_teacher.mp3",      default_volume: 1.00 },
];

export const AUDIO_DEFAULT_URL = Object.freeze(
  Object.fromEntries(AUDIO_TRACKS.map((t) => [t.id, t.default_url]))
);
