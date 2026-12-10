// =============================================================================
// src/server/services/assetUpload.service.js — Unified Asset Studio Service Facade
// =============================================================================
import { DEFAULT_BOARD_PATH } from "./assets/assetUploadHelpers.js";
import { assetItemsMethods } from "./assets/assetItems.service.js";
import { assetWorldsMethods } from "./assets/assetWorlds.service.js";

export { DEFAULT_BOARD_PATH };

const assetUploadService = {
  ...assetItemsMethods,
  ...assetWorldsMethods,
};

export default assetUploadService;
