// Điểm nối các phần, không dồn xử lý công cụ/màn hình vào đây.
export {
  createStudioState,
  createCanvasConfig,
  isSupportedStudioProduct,
  STUDIO_PRODUCTS,
  STUDIO_PRODUCT_IDS,
} from "./state.js";
export { mountStudioCanvas } from "./canvas.js";
export { editStudioImage, uploadStudioArtifact } from "./images.js";
export { editStudioText } from "./text.js";
export { addStudioSticker } from "./stickers.js";
export { setStudioBackground } from "./background.js";
export { editStudioLayers } from "./layers.js";
export { editStudioHistory } from "./history.js";
export { showStudioPreview } from "./preview.js";
export { persistStudioDesign } from "./persistence.js";
export { exportStudioPng, captureStudioExportFiles, captureStudioExportDataUrls } from "./export.js";
export { placeStudioQr, createStudioQrPlacement } from "./qr.js";
export { editComboDesigns } from "./combo.js";
export { createStudioHistory } from "./history.js";
export {
  loadStudioDesign,
  saveStudioDesign,
  attachStudioExportFiles,
  finalizeStudioExport,
} from "./persistence.js";
export { add300PpiMetadata } from "./export.js";
