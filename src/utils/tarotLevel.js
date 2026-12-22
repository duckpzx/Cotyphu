import { getPlayerData, setPlayerData } from "../server/utils/playerData.js";

// Cấp thẻ tarot của người chơi: { [tarotId]: 1|2 } — mặc định Lv1 (Tarot_1, màu xanh)
export function getTarotLevels(scene) {
  let lv = getPlayerData(scene)?.user?.tarot_levels;
  if (typeof lv === "string") { try { lv = JSON.parse(lv); } catch { lv = {}; } }
  return lv && typeof lv === "object" ? lv : {};
}

export function getTarotLevel(scene, id) {
  return Number(getTarotLevels(scene)[id]) >= 2 ? 2 : 1;
}

export function saveTarotLevels(scene, levels) {
  const data = getPlayerData(scene);
  if (data?.user) {
    data.user.tarot_levels = levels;
    setPlayerData(scene, data);
  }
}

function artKey(card, level) {
  const key = level >= 2 ? card?.art_lv2 : card?.art_lv1;
  return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(key ?? "") ? key : "";
}

// small=true: dùng ảnh đã thu nhỏ cho giao diện trong trận.
export function tarotImagePath(id, level, small = false, card = null) {
  const revision = artKey(card, level);
  if (revision) return `assets/custom/tarots/${revision}/${small ? "small" : "full"}.png`;
  const cardId = Number(id);
  const version = cardId >= 1 && cardId <= 10 ? "?v=classic-frame-1"
    : cardId >= 11 && cardId <= 16 ? "?v=centered-art-1" : "";
  return `assets/gameplay/tarot/lv${level >= 2 ? 2 : 1}${small ? "/resize" : ""}/card_${id}.png${version}`;
}

// Nếu texture `key` đang giữ sai cấp → xoá để load lại đúng cấp.
// Trả về true nếu cần load.
export function prepareLevelTexture(scene, key, level, card = null) {
  if (scene.textures.exists(key)) {
    const current = scene.textures.get(key).customData;
    if (current?.tarotLevel === level && (current.artKey || "") === artKey(card, level)) return false;
    scene.textures.remove(key);
  }
  return true;
}

export function markLevelTexture(scene, key, level, card = null) {
  if (scene.textures.exists(key)) {
    scene.textures.get(key).customData = { tarotLevel: level, artKey: artKey(card, level) };
  }
}

// Texture riêng theo (thẻ, cấp) — dùng để hiển thị thẻ của BẤT KỲ người chơi nào đúng cấp của họ.
export function tarotLevelKey(id, level, small = true, card = null) {
  const revision = artKey(card, level);
  return `tarotL${level >= 2 ? 2 : 1}${small ? "s" : "l"}_${id}${revision ? `_${revision}` : ""}`;
}

// Load (nếu chưa có) rồi gọi cb(key). Nếu lỗi thì cb(null).
export function ensureTarotLevelTexture(scene, id, level, small, cb, card = null) {
  const lv = level >= 2 ? 2 : 1;
  const key = tarotLevelKey(id, lv, small, card);
  if (scene.textures.exists(key)) { cb(key); return; }
  const onOk = (k) => { if (k !== key) return; cleanup(); cb(key); };
  const onErr = (f) => { if (f?.key !== key) return; cleanup(); cb(null); };
  const cleanup = () => {
    scene.load.off("filecomplete", onOk);
    scene.load.off("loaderror", onErr);
  };
  scene.load.on("filecomplete", onOk);
  scene.load.on("loaderror", onErr);
  scene.load.image(key, tarotImagePath(id, lv, small, card));
  if (!scene.load.isLoading()) scene.load.start();
}
