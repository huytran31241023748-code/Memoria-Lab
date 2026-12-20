import { registerFonts, ensureFont, ensureTextFonts } from "./fonts.js";
import { persistPreview } from "./combo.js";
import { apiRequest } from "../core/api-client.js";
import { createStudioHistory } from "./history.js";
import { mountStudioCanvas } from "./canvas.js";
import { uploadStudioImage, validateStudioImage } from "./images.js";
import { editStudioText } from "./text.js";
import { renderBackgroundOptions } from "./background.js";
import { editStudioLayers } from "./layers.js";
import {
  finalizeStudioExport,
  loadStudioDesign,
  restoreCartPendingPhotos,
  loadStudioCombo,
  loadStudioDesigns,
  saveStudioDesign,
  saveCartDesignVersion,
} from "./persistence.js";
import { captureStudioExportFiles, exportStudioPng } from "./export.js";
import { accessPreviewFiles } from "./preview-files.js";
import {
  createStudioState,
  createCanvasConfig,
  mapStudioImageTransform,
  isSupportedStudioProduct,
  STUDIO_PRODUCTS,
  STUDIO_PRODUCT_IDS,
} from "./state.js";
import { addStudioSticker } from "./stickers.js";
import { loadStudioTemplateProduct } from "./template-api.js";
import { loadStudioCatalog, registerHistoricalStickers } from "./catalog.js";

// Hằng số phiên, giới hạn dữ liệu preview và tiện ích truy vấn DOM của trang.
const $ = (selector) => document.querySelector(selector);
const on = (selector, eventName, handler) => $(selector)?.addEventListener(eventName, handler);
const PHOTOBOOTH_STORAGE_KEY = "memoria_photobooth_captures";
const STUDIO_PREVIEW_STORAGE_KEY = "memoria_studio_preview_state";
const MAX_PREVIEW_STATE_BYTES = 480 * 1024;
const MAX_PREVIEW_IMAGE_BYTES = 360 * 1024;
const UNSUPPORTED_MESSAGE = "Sản phẩm này chưa nằm trong phạm vi Studio hiện tại (SP1–SP8).";

let ctaActionStatusOnly = false;

// Đọc ảnh Photobooth đã lưu trong phiên để khôi phục vào các ô Studio.
function readPhotoboothCaptures() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(PHOTOBOOTH_STORAGE_KEY) || "null");
    if (!stored || !Array.isArray(stored.photos)) return null;
    return stored;
  } catch {
    return null;
  }
}

// Chỉ nhận trạng thái preview có cấu hình canvas hợp lệ về cấu trúc cơ bản.
function readStudioPreviewState() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STUDIO_PREVIEW_STORAGE_KEY) || "null");
    return stored && typeof stored === "object" && stored.config ? stored : null;
  } catch {
    return null;
  }
}

// Tạo ảnh JPEG xem trước đã thu nhỏ để giảm dung lượng lưu trong phiên.
async function createCleanPreviewDataUrl(canvas, product) {
  const sourceDataUrl = await canvas.exportDataUrl(1);
  const image = new Image();
  image.decoding = "async";
  image.src = sourceDataUrl;
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });
  const offscreen = document.createElement("canvas");
  const previewScale = Math.min(1, 1200 / Math.max(product.width, product.height));
  offscreen.width = Math.max(1, Math.round(product.width * previewScale));
  offscreen.height = Math.max(1, Math.round(product.height * previewScale));
  const context = offscreen.getContext("2d", { alpha: true });
  if (!context) throw new Error("Không thể tạo vùng render bản xem trước.");
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, offscreen.width, offscreen.height);
  context.drawImage(image, 0, 0, offscreen.width, offscreen.height);
  let quality = 0.85;
  let dataUrl = offscreen.toDataURL("image/jpeg", quality);
  while (dataUrl.length * 0.75 > MAX_PREVIEW_IMAGE_BYTES && quality > 0.5) {
    quality = Math.max(0.5, quality - 0.1);
    dataUrl = offscreen.toDataURL("image/jpeg", quality);
  }
  return dataUrl;
}

// Ghép ảnh in các thành phần combo thành một ảnh đại diện trên trang preview.
async function createComboPreviewDataUrl(components) {
  const images = [];
  try {
    for (const component of components) {
      const files = await accessPreviewFiles(component.exportKey);
      if (!files?.print) throw new Error("Thiếu ảnh thành phẩm của combo.");
      images.push(await createImageBitmap(files.print));
    }
    const output = document.createElement("canvas");
    output.height = 640;
    const widths = images.map((image) => Math.round(image.width * output.height / image.height));
    output.width = widths.reduce((sum, imageWidth) => sum + imageWidth, 0) + 16;
    const context = output.getContext("2d");
    context.fillStyle = "#fbf8f3";
    context.fillRect(0, 0, output.width, output.height);
    let x = 0;
    images.forEach((image, index) => {
      context.drawImage(image, x, 0, widths[index], output.height);
      x += widths[index] + 16;
    });
    return output.toDataURL("image/jpeg", 0.78);
  } finally {
    images.forEach((image) => image.close());
  }
}

// Lưu trạng thái preview có giới hạn; khi quota đầy, dọn dữ liệu tạm có thể tạo lại.
function savePreviewState(state) {
  const serialized = JSON.stringify(state);
  if (new Blob([serialized]).size > MAX_PREVIEW_STATE_BYTES) {
    throw new Error("Bản xem trước vượt quá giới hạn lưu tạm. Vui lòng giảm số lớp ảnh hoặc thử lại.");
  }
  try {
    sessionStorage.setItem(STUDIO_PREVIEW_STORAGE_KEY, serialized);
  } catch (error) {
    if (error?.name !== "QuotaExceededError") throw error;
    sessionStorage.removeItem(STUDIO_PREVIEW_STORAGE_KEY);
    try {
      sessionStorage.removeItem(PHOTOBOOTH_STORAGE_KEY);
      sessionStorage.removeItem("memoria_studio_preview_quantity");
      sessionStorage.setItem(STUDIO_PREVIEW_STORAGE_KEY, serialized);
    } catch (retryError) {
      if (retryError?.name === "QuotaExceededError") {
        throw new Error("Không thể lưu bản xem trước trong phiên hiện tại. Vui lòng tải lại trang và thử lại.");
      }
      throw retryError;
    }
  }
}

// Ánh xạ tên bộ lọc Photobooth sang nhãn lưu trong cấu hình Studio.
function normalizePhotoboothFilter(filter) {
  return {
    none: "Gốc",
    warm: "Ấm",
    vintage: "Vintage",
    bw: "Trắng đen",
  }[filter] || (typeof filter === "string" ? filter : "Gốc");
}

// Hiển thị phản hồi ngắn; khi thao tác CTA thì chuyển sang vùng trạng thái cố định.
function showToast(message, kind = "info") {
  if (ctaActionStatusOnly) {
    showCtaStatus(message, kind);
    return;
  }
  const toast = $("#studio-toast");
  if (!toast) return;
  toast.textContent = message;
  toast.dataset.kind = kind;
  toast.hidden = false;
  if (kind === "success") setTimeout(() => { toast.hidden = true; }, 7000);
}

function showCtaStatus(message, kind = "info", content = null) {
  const status = $("#studio-cta-status");
  if (!status) return;
  status.replaceChildren();
  if (Array.isArray(content)) status.append(...content);
  else if (content) status.append(content);
  else status.textContent = message;
  status.dataset.kind = kind;
  status.hidden = false;
}

// Đồng bộ trạng thái chờ lên trang và khóa các điều khiển có thể làm đổi canvas.
function setBusy(isBusy) {
  document.body.classList.toggle("studio-is-busy", isBusy);
  $(".studio-workspace")?.setAttribute("aria-busy", String(isBusy));
  for (const selector of [
    "#undo-button", "#redo-button", "#save-draft-button", "#save-design-bottom-button", "#download-png-button",
    "#change-product-button", "#preview-button", "#save-before-product-change", "#discard-before-product-change", "#cancel-product-change",
    "#photo-upload", "#studio-upload-trigger", "#replace-slot-photo", "#image-filter", "#caption-text", "#free-text",
    "#swap-target-slot", "#swap-slot-button", "#delete-photo-button", "#image-zoom",
    "#font-select", "#font-size", "#text-color", "#add-caption-button", "#add-text-button",
    "#layer-forward-button", "#layer-back-button", "#delete-layer-button", "#frame-style", "#product-select",
  ]) {
    const control = $(selector);
    if (control) {
      control.disabled = isBusy
        || control.dataset.full === "true"
        || (control.matches("#save-draft-button, #save-design-bottom-button, #download-png-button")
          && control.dataset.productUnsupported === "true")
        || (control.id === "product-select" && control.dataset.cartLocked === "true");
    }
  }
  const savedDesigns = $("#saved-designs");
  if (savedDesigns) savedDesigns.disabled = isBusy || savedDesigns.dataset.available !== "true";
  for (const button of document.querySelectorAll(".slot-button, .color-swatch, .layer-list button, .sticker-button")) {
    button.disabled = isBusy;
  }
}

function updateQuery({ designId = null, productId }) {
  const url = new URL(location.href);
  if (designId === null) url.searchParams.delete("designId");
  else url.searchParams.set("designId", String(designId));
  url.searchParams.set("product_id", String(productId));
  history.replaceState(null, "", url);
}

// Cập nhật tên sản phẩm, kích thước in và thông tin hiển thị quanh canvas.
function updateProductChrome(productId, productOverride = null) {
  const product = productOverride || STUDIO_PRODUCTS[productId];
  if (!product) return;
  const sizeLabel = product.physicalSize === "A5"
    ? "A5"
    : `${product.physicalSize.replace("x", " × ")} cm${product.orientation === "landscape" ? " (Nằm ngang)" : ""}`;
  const canvasTitle = $("#canvas-title");
  const canvasSize = $("#canvas-size");
  const canvasDimensions = $("#canvas-dimensions");
  const canvasDimensionsToolbar = $("#canvas-dimensions-toolbar");
  if (canvasTitle) canvasTitle.textContent = `${product.name} · ${sizeLabel}`;
  if (canvasSize) canvasSize.textContent = `${product.slots} khung ảnh · ${sizeLabel}`;
  if (canvasDimensions) canvasDimensions.textContent = `${product.width} × ${product.height} px`;
  if (canvasDimensionsToolbar) canvasDimensionsToolbar.textContent = `${product.width} × ${product.height} px`;
  $("#studio-product-name")?.replaceChildren(document.createTextNode(product.name));
}

function unsupportedProductMessage(productId) {
  const parsed = Number(productId);
  const label = Number.isSafeInteger(parsed) && parsed > 0
    ? `SP${parsed}`
    : `Mã sản phẩm "${String(productId)}" không hợp lệ`;
  return `${label}: ${UNSUPPORTED_MESSAGE}`;
}

// Hiển thị số ký tự hiện tại của lời nhắn và chữ tự do.
function updateTextCounts() {
  const captionText = $("#caption-text");
  const captionCount = $("#caption-count");
  const freeText = $("#free-text");
  const freeTextCount = $("#free-text-count");
  if (captionText && captionCount) captionCount.textContent = `${Array.from(captionText.value).length}/60`;
  if (freeText && freeTextCount) freeTextCount.textContent = `${Array.from(freeText.value).length}/60`;
}

// Dựng danh sách lớp có thể chọn và đồng bộ dấu chọn với trạng thái Studio.
function drawLayerList(canvas, state) {
  const list = $("#layer-list");
  if (!list) return;
  list.replaceChildren();
  const layers = editStudioLayers({ canvas });
  if (layers.length === 0) {
    const empty = document.createElement("li");
    empty.className = "layer-empty";
    empty.textContent = "Chưa có lớp nào.";
    list.append(empty);
  }
  for (const layer of layers) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${layer.type === "image" ? "▧" : layer.type === "sticker" ? "✦" : "T"}  ${layer.label}`;
    button.classList.toggle("is-selected", layer.id === state.selectedId);
    button.setAttribute("aria-pressed", String(layer.id === state.selectedId));
    button.addEventListener("click", () => canvas.select(layer.id));
    item.append(button);
    list.append(item);
  }
}

// Chuẩn bị input file để thêm nhiều ảnh hoặc thay ảnh tại một ô chỉ định.
function openPhotoPicker({ slot = null, replace = false } = {}) {
  const input = $("#photo-upload");
  if (!input || input.disabled) return;
  input.dataset.targetSlot = slot ?? "";
  input.multiple = !replace;
  input.click();
}

// Một ô được xem là có ảnh nếu đã có file_id hoặc nguồn ảnh cục bộ.
function slotHasPhoto(source, canvas) {
  return Boolean(source.file_id || canvas.getLocalImage(source.slot_index));
}

// Đồng bộ giá trị thanh zoom, phần trăm trợ năng và phần tô trên rãnh trượt.
function updateZoomDisplay(slider, output, value, percentMultiplier = 1) {
  slider.value = String(value);
  const ratio = (slider.valueAsNumber - Number(slider.min)) / (Number(slider.max) - Number(slider.min));
  slider.style.setProperty("--zoom-fill", `${ratio * 100}%`);
  const percent = `${Math.round(slider.valueAsNumber * percentMultiplier)}%`;
  slider.setAttribute("aria-valuetext", percent);
  output.value = percent;
}

// Cập nhật ô ảnh, số ảnh, bộ chọn đổi chỗ và thanh zoom của ảnh đang chọn.
function drawSlots(state, canvas) {
  const list = $("#slot-list");
  if (!list) return;
  list.replaceChildren();
  const hasPhoto = (source) => slotHasPhoto(source, canvas);
  const sources = state.config.source_images;
  const busy = document.body.classList.contains("studio-is-busy");
  list.style.setProperty("--slot-count", sources.length);
  const filled = sources.filter(hasPhoto).length;
  const upload = $("#studio-upload-trigger");
  if (upload) {
    upload.dataset.full = String(filled >= sources.length);
    upload.disabled = busy || filled >= sources.length;
  }
  const status = $("#fixed-layout-status");
  if (status) status.textContent = state.productId === 8
    ? `Dải ảnh ${sources.slice(0, 3).filter(hasPhoto).length}/3 · Khung tranh ${sources.slice(3).filter(hasPhoto).length}/1`
    : `Đã thêm ${filled}/${sources.length} ảnh`;
  const selected = sources.find((source) => source.slot_index === state.selectedSlot);
  const selectedHasPhoto = Boolean(selected && hasPhoto(selected));
  $("#studio-photo-editor").hidden = !selectedHasPhoto;
  $("#replace-slot-photo").hidden = state.photoSource === "camera";
  const swap = $("#slot-swap");
  if (swap) swap.hidden = !selectedHasPhoto || sources.length < 2;
  const targets = $("#swap-target-slot");
  if (targets) {
    const previous = targets.value;
    targets.replaceChildren(...sources.filter((source) => source !== selected).map((source) =>
      new Option(`Ô ${source.slot_index}`, String(source.slot_index))));
    if ([...targets.options].some((option) => option.value === previous)) targets.value = previous;
  }
  const zoom = canvas.selectedImageZoom();
  const zoomControl = $("#image-zoom-control");
  if (zoomControl) zoomControl.hidden = !zoom;
  const slider = $("#image-zoom");
  if (slider && zoom) updateZoomDisplay(slider, $("#image-zoom-value"), zoom.value, 100);
  for (const source of state.config.source_images) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slot-button";
    button.classList.toggle("is-selected", source.slot_index === state.selectedSlot);
    button.disabled = busy;
    const number = document.createElement("strong");
    number.textContent = `Ô ${source.slot_index}`;
    const status = document.createElement("span");
    status.textContent = hasPhoto(source) ? "Có ảnh" : "Trống";
    button.append(number, status);
    button.setAttribute("aria-pressed", String(source.slot_index === state.selectedSlot));
    button.addEventListener("click", () => {
      state.selectedSlot = source.slot_index;
      drawSlots(state, canvas);
      canvas.select(`image-slot-${source.slot_index}`);
      if (hasPhoto(source)) return;
      if (state.photoSource === "camera") {
        void state.openCameraForSlot(source.slot_index);
        return;
      }
      openPhotoPicker({ slot: source.slot_index });
    });
    list.append(button);
  }
}

// Bật/tắt undo và redo theo lịch sử cùng trạng thái xử lý hiện tại.
function updateHistoryButtons(historyStack) {
  if (!historyStack) return;
  const busy = document.body.classList.contains("studio-is-busy");
  const undoButton = $("#undo-button");
  const redoButton = $("#redo-button");
  if (undoButton) undoButton.disabled = busy || !historyStack.canUndo;
  if (redoButton) redoButton.disabled = busy || !historyStack.canRedo;
}

// Chuyển lỗi xác thực/tệp/API thành hướng dẫn phù hợp trong giao diện.
function setStatusFromError(error) {
  if (error.status === 401 || error.code === "AUTH_REQUIRED") {
    showToast("Bạn cần đăng nhập để lưu thiết kế hoặc tải ảnh riêng tư lên.", "error");
    const sessionMessage = $("#session-message");
    const loginLink = $("#studio-login-link");
    if (sessionMessage) sessionMessage.textContent = "Mẫu thiết kế vẫn thao tác được. Đăng nhập để lưu hoặc đồng bộ ảnh.";
    if (loginLink) loginLink.hidden = false;
    return;
  }
  if (error.status === 413 || error.code === "FILE_TOO_LARGE") {
    showToast(error.message || "Ảnh vượt quá giới hạn cho phép.", "error");
    return;
  }
  showToast(error.message || "Có lỗi mạng hoặc API. Vui lòng thử lại.", "error");
}

// Khởi tạo trang sau DOM: xác định luồng, sản phẩm, phiên và dữ liệu bàn giao.
async function startStudio() {
  await new Promise((resolve) => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", resolve, { once: true });
    else resolve();
  });

  // Đọc query để phân biệt mở thiết kế, quay lại preview, Photobooth hoặc bàn giao ảnh.
  const params = new URLSearchParams(location.search);
  const source = (params.get("source") || "").toLowerCase();
  const isUploadFlow = source === "upload" || source === "product-detail" || params.get("handoff") === "product";
  const requestedDesignId = params.get("designId");
  const requestedProductParam = params.get("product_id") ?? params.get("productId");
  const requestedCartItemParam = params.get("cart_item_id");
  const requestedCartItemId = requestedCartItemParam && /^\d+$/.test(requestedCartItemParam)
    ? Number(requestedCartItemParam) : null;
  if (requestedCartItemParam !== null
    && (!Number.isSafeInteger(requestedCartItemId) || requestedCartItemId < 1)) {
    throw new Error("Mã dòng giỏ hàng trong đường dẫn không hợp lệ.");
  }
  let productHandoff = null;
  const handoffRequested = params.get("handoff") === "product";
  if (handoffRequested) {
    try {
      const raw = sessionStorage.getItem("memoria:product-studio-handoff");
      const parsed = raw ? JSON.parse(raw) : null;
      const expectedSlots = STUDIO_PRODUCTS[Number(requestedProductParam)]?.slots;
      if (parsed && parsed.source === "product-detail"
        && parsed.product_id === Number(requestedProductParam)
        && parsed.cart_item_id === requestedCartItemId
        && Array.isArray(parsed.file_ids)
        && parsed.file_ids.length === expectedSlots
        && parsed.file_ids.every(id => Number.isSafeInteger(id) && id > 0)) {
        productHandoff = parsed;
      }
    } catch {
      productHandoff = null;
    }
    if (!productHandoff) {
      throw new Error("Không tìm thấy dữ liệu bàn giao ảnh trong phiên hiện tại. Hãy quay lại trang sản phẩm và chuyển ảnh sang Studio lại.");
    }
  }
  const requestedProductId = requestedProductParam === null ? null : Number(requestedProductParam);
  const previewState = params.get("fromPreview") === "1" ? readStudioPreviewState() : null;
  const initialProductId = isSupportedStudioProduct(requestedProductId)
    ? requestedProductId
    : (isSupportedStudioProduct(previewState?.productId) ? Number(previewState.productId) : STUDIO_PRODUCT_IDS[0]);
  const cartProductId = requestedCartItemId || params.get("guest_cart_item_id") ? initialProductId : null;
  const isPhotoboothFlow = !isUploadFlow && !STUDIO_PRODUCTS[initialProductId].fixedLayout && params.get("flow") === "photobooth";
  const frameParam = params.get("frame");
  const cameraFrameId = isPhotoboothFlow && frameParam
    ? window.MemoriaStudioFrames?.resolve(frameParam).id
    : null;
  const fromPreview = previewState?.config && Number(previewState.productId) === initialProductId;
  const reopening = requestedDesignId || requestedCartItemId || fromPreview;
  const studioProduct = reopening
    ? { ...STUDIO_PRODUCTS[initialProductId], ...(fromPreview ? previewState.product : {}), id: initialProductId }
    : await loadStudioTemplateProduct(initialProductId);
  const state = createStudioState({
    productId: initialProductId,
    product: studioProduct,
    templateConfig: studioProduct.templateConfig,
    templateId: studioProduct.templateId,
    templateVersion: studioProduct.templateVersion,
  });
  state.photoSource = isPhotoboothFlow ? "camera" : "upload";
  state.openCameraForSlot = openCameraForSlot;
  if (fromPreview) {
    state.config = previewState.config;
    state.slotCount = state.config.source_images.length;
    state.templateVersion = previewState.templateVersion ?? state.templateVersion;
    state.templateCode = previewState.templateCode ?? state.templateCode;
    state.comboGroupId = previewState.comboGroupId ?? null;
    state.comboComponents = previewState.components;
    state.designId = previewState.designId ?? null;
    state.versionId = previewState.versionId ?? null;
    state.templateId = Number.isSafeInteger(previewState.templateId)
      ? previewState.templateId
      : studioProduct.templateId;
    state.selectedFrameId = previewState.frameId ?? null;
    state.selectedBgColor = previewState.backgroundColor ?? null;
  }
  state.cartItemId = requestedCartItemId;
  let product = studioProduct;
  let unsupportedProductId = requestedProductParam !== null && !isSupportedStudioProduct(requestedProductId)
    ? requestedProductParam
    : null;
  let canvas;
  let historyStack;
  let restoringHistory = false;
  let savedPng = null;
  let savedPngUrl = null;
  const localOnlySlots = new Set();
  const localObjectUrls = new Set();
  let isAuthenticated = false;
  let selectedFrameId = previewState ? state.selectedFrameId : (cameraFrameId ?? "classic-cream");
  let selectedBgColor = state.selectedBgColor ?? null;
  const productSelect = $("#product-select");
  const backLink = $("#studio-back-link");
  const canvasViewport = $(".canvas-viewport");
  const siteHeader = $(".site-header");
  const viewZoomSlider = $("#canvas-view-zoom");
  const workspace = $(".studio-workspace");
  const productPanel = $(".studio-product-panel");
  const actionDock = $(".studio-action-dock");
  const stackedLayout = window.matchMedia("(max-width: 800px)");

  // Chuyển thanh hành động cạnh canvas hoặc xuống dưới theo bố cục responsive.
  const placeStudioActions = () => {
    const target = stackedLayout.matches ? workspace : productPanel;
    if (actionDock.parentElement === target) return;
    const activeControl = actionDock.contains(document.activeElement) ? document.activeElement : null;
    target.append(actionDock);
    activeControl?.focus({ preventScroll: true });
  };
  placeStudioActions();
  stackedLayout.addEventListener("change", placeStudioActions);

  // Tính tỷ lệ vừa khung xem rồi nhân với mức zoom do người dùng chọn.
  function syncCanvasView() {
    const surface = canvasViewport?.querySelector(".konvajs-content");
    if (!surface?.offsetWidth || !surface.offsetHeight) return;
    const box = getComputedStyle(canvasViewport);
    const horizontalSpace = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"]
      .reduce((total, property) => total + parseFloat(box[property]), 0);
    const verticalSpace = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"]
      .reduce((total, property) => total + parseFloat(box[property]), 0);
    const fit = Math.min(1, (canvasViewport.offsetWidth - horizontalSpace) / surface.offsetWidth,
      (canvasViewport.offsetHeight - verticalSpace) / surface.offsetHeight);
    const zoom = viewZoomSlider.valueAsNumber;
    canvasViewport.style.setProperty("--studio-canvas-scale", String(fit * zoom / 100));
    viewZoomSlider.disabled = false;
    updateZoomDisplay(viewZoomSlider, $("#canvas-zoom"), zoom);
  }

  viewZoomSlider.addEventListener("input", () => {
    syncCanvasView();
    canvasViewport.scrollLeft = (canvasViewport.scrollWidth - canvasViewport.clientWidth) / 2;
    canvasViewport.scrollTop = (canvasViewport.scrollHeight - canvasViewport.clientHeight) / 2;
  });

  function measureStudioLayout() {
    if (siteHeader) {
      document.documentElement.style.setProperty("--studio-header-height", `${siteHeader.offsetHeight}px`);
    }
    syncCanvasView();
  }

  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(measureStudioLayout);
    if (siteHeader) observer.observe(siteHeader);
    if (canvasViewport) observer.observe(canvasViewport);
    window.addEventListener("pagehide", (event) => {
      if (!event.persisted) observer.disconnect();
    }, { once: true });
  }

  if (backLink) {
    backLink.href = isPhotoboothFlow
      ? `photobooth.html?productId=${initialProductId}&flow=photobooth`
      : isUploadFlow ? `product-detail.html?id=${initialProductId}` : "products.html";
    backLink.textContent = isPhotoboothFlow ? "Chụp lại" : "Về sản phẩm";
  }
  const imageFilterControl = $("#image-filter-control");
  if (imageFilterControl) imageFilterControl.hidden = product.fixedLayout;
  const uploadRow = $("#studio-upload-row");
  if (uploadRow) uploadRow.hidden = isPhotoboothFlow && !isUploadFlow;
  $("#studio-upload-hint").hidden = isPhotoboothFlow;
  const replacePhotoButton = $("#replace-photo-button");
  if (replacePhotoButton) {
    replacePhotoButton.hidden = !(isPhotoboothFlow || isUploadFlow);
    replacePhotoButton.href = isPhotoboothFlow
      ? `photobooth.html?productId=${initialProductId}&flow=photobooth`
      : `product-detail.html?id=${initialProductId}`;
  }

  $("#slot-list").hidden = false;
  if (product.fixedLayout) {
    if (backLink) backLink.href = `product-detail.html?id=${initialProductId}`;
    $("#change-product-button").hidden = true;
    $("#change-product-button").disabled = true;
    if (replacePhotoButton) replacePhotoButton.hidden = true;
    for (const selector of ["#frame-picker", ".frame-picker-heading", "#frame-style", "#sticker-picker", "#caption-text", "#free-text", "#font-select", "#font-size", "#text-color", "#add-caption-button", "#add-text-button"]) {
      const control = $(selector);
      if (control) control.setAttribute("hidden", "");
    }
    for (const card of document.querySelectorAll(".studio-tools > .tool-card:nth-of-type(2), .studio-tools > .tool-card:nth-of-type(3)")) card.hidden = true;
    document.body.dataset.studioMode = "upload";
    $("#studio-photo-title").textContent = "Ảnh của bạn";
    const slotList = $("#slot-list");
    if (slotList) slotList.hidden = false;
  }

  const selectFrameCard = (style) => {
    const frameId = globalThis.MemoriaStudioFrames?.resolve(style)?.id || style;
    for (const card of document.querySelectorAll(".frame-card")) {
      const selected = card.dataset.frameStyle === frameId;
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-pressed", String(selected));
    }
  };

  const syncSelectionUI = () => {
    state.selectedFrameId = selectedFrameId;
    state.selectedBgColor = selectedBgColor;
    selectFrameCard(selectedFrameId);
    document.querySelectorAll(".color-swatch").forEach((swatch) => {
      swatch.classList.toggle("is-selected", selectedBgColor !== null && swatch.dataset.color === selectedBgColor);
    });
  };
  syncSelectionUI();

  if (productSelect) {
    productSelect.dataset.cartLocked = String(cartProductId !== null);
    if (cartProductId !== null) productSelect.disabled = true;
    productSelect.value = String(initialProductId);
    if (unsupportedProductId !== null) {
      productSelect.add(new Option(unsupportedProductMessage(unsupportedProductId), String(unsupportedProductId)));
      productSelect.value = String(unsupportedProductId);
    }
  }

  // Lưu cả cấu hình canvas và ảnh còn trên máy để hoàn tác có thể khôi phục ảnh chưa tải lên.
  function captureSnapshot() {
    return {
      config: canvas.getConfig(),
      localImages: [...localOnlySlots]
        .map((slot) => [slot, canvas.getLocalImage(slot)])
        .filter(([, url]) => Boolean(url)),
    };
  }

  // Nhận cấu hình mới từ canvas và làm mới ảnh, lớp cùng lịch sử thao tác.
  function syncCanvasState(config) {
    localOnlySlots.clear();
    for (const source of config.source_images) {
      if (!source.file_id && canvas.getLocalImage(source.slot_index)) localOnlySlots.add(source.slot_index);
    }
    if (state.config.background?.value !== config.background?.value) syncBackgroundSelect(config);
    state.config = config;
    state.dirty = true;
    if (!restoringHistory && historyStack) historyStack.push(captureSnapshot());
    drawSlots(state, canvas);
    drawLayerList(canvas, state);
    updateHistoryButtons(historyStack);
  }

  // Đưa nội dung và kiểu chữ của lớp đang chọn trở lại các trường chỉnh sửa.
  function syncTextEditor() {
    const selected = canvas.getSelectedText();
    const freeText = $("#free-text");
    const fontSelect = $("#font-select");
    const fontSize = $("#font-size");
    const textColor = $("#text-color");
    if (!freeText) return;
    if (!selected) {
      if (fontSelect?.selectedOptions[0]?.disabled) fontSelect.selectedIndex = 0;
      freeText.value = "";
      freeText.maxLength = 60;
      updateTextCounts();
      return;
    }
    freeText.value = selected.content;
    freeText.maxLength = 60;
    if (fontSelect) {
      if (![...fontSelect.options].some(option => option.value === selected.font_family)) {
        const historical = new Option("Phông đã lưu (ngừng cung cấp)", selected.font_family);
        historical.disabled = true;
        fontSelect.add(historical);
      }
      fontSelect.value = selected.font_family;
    }
    if (fontSize) fontSize.value = String(Math.round(selected.font_size));
    if (textColor) textColor.value = selected.color;
    updateTextCounts();
  }

  // Hiển thị rõ sản phẩm ngoài phạm vi và khóa thao tác lưu/xuất.
  function setUnsupportedSelection(productId) {
    unsupportedProductId = productId;
    const message = unsupportedProductMessage(productId);
    for (const selector of ["#save-draft-button", "#save-design-bottom-button", "#download-png-button"]) {
      const control = $(selector);
      if (control) control.dataset.productUnsupported = "true";
    }
    const canvasSize = $("#canvas-size");
    const sessionMessage = $("#session-message");
    if (canvasSize) canvasSize.textContent = message;
    if (sessionMessage) sessionMessage.textContent = message;
    showToast(message, "error");
    setBusy(false);
  }

  // Xóa cờ lỗi và mở lại các nút lưu/xuất sau khi chọn sản phẩm hợp lệ.
  function clearUnsupportedSelection() {
    unsupportedProductId = null;
    for (const selector of ["#save-draft-button", "#save-design-bottom-button", "#download-png-button"]) {
      const control = $(selector);
      if (control) control.dataset.productUnsupported = "false";
    }
  }

  // Hỏi xác nhận trước khi bỏ cấu hình đã sửa hoặc ảnh chỉ còn trên máy.
  function confirmDiscardChanges(action) {
    if (!state.dirty && localOnlySlots.size === 0) return true;
    return window.confirm(`Canvas có thay đổi chưa lưu. Bạn có chắc muốn ${action} và bỏ các thay đổi này không?`);
  }

  // Tạo lại canvas với giới hạn ô ảnh và callback đồng bộ theo sản phẩm hiện tại.
  async function mountCanvasForProduct(productId, config = state.config) {
    const nextProduct = product?.id === productId ? product : STUDIO_PRODUCTS[productId];
    if (!nextProduct) throw new RangeError(unsupportedProductMessage(productId));
    canvas?.destroy();
    product = nextProduct;
    state.productId = productId;
    state.config = config;
    updateProductChrome(productId, nextProduct);
    canvas = await mountStudioCanvas({
      container: "studio-canvas",
      product,
      config: state.config,
      slotBounds: nextProduct.slotBounds ?? nextProduct.templateConfig?.image_transforms
        ?? createCanvasConfig(productId).image_transforms,
      request: apiRequest,
      onChange: syncCanvasState,
      onImageLoadError: (error) => showToast(`Không tải được ảnh đã lưu: ${error.message}`, "error"),
      onSelectionChange: (selectedId) => {
        state.selectedId = selectedId;
        const slot = selectedId?.match(/^image-slot-(\d+)$/);
        if (slot) state.selectedSlot = Number(slot[1]);
        if (canvas) {
          drawSlots(state, canvas);
          drawLayerList(canvas, state);
          syncTextEditor();
        }
      },
    });
    state.config = canvas.getConfig();
    syncBackgroundSelect(state.config);
    measureStudioLayout();
    historyStack = createStudioHistory(captureSnapshot());
    drawSlots(state, canvas);
    drawLayerList(canvas, state);
    updateHistoryButtons(historyStack);
  }

  // Chỉ khôi phục ảnh Photobooth của đúng sản phẩm đang chỉnh và giới hạn theo số ô của mẫu.
  async function hydratePhotoboothCaptures() {
    if (!isPhotoboothFlow) return 0;
    const stored = readPhotoboothCaptures();
    if (Number(stored?.productId) !== state.productId) return 0;
    const filters = Array.isArray(stored.filters) ? stored.filters : [];
    const available = stored.photos.filter((photo) => typeof photo === "string" && /^data:image\//.test(photo));
    const count = Math.min(product.slots, stored.photos.length);
    restoringHistory = true;
    try {
      for (let index = 0; index < count; index += 1) {
        const photo = stored.photos[index];
        if (typeof photo !== "string" || !/^data:image\//.test(photo)) continue;
        const slot = index + 1;
        localOnlySlots.add(slot);
        await canvas.setLocalImage(slot, photo);
        canvas.setFilter(slot, normalizePhotoboothFilter(filters[index]));
      }
    } finally {
      restoringHistory = false;
    }
    state.config = canvas.getConfig();
    historyStack = createStudioHistory(captureSnapshot());
    drawSlots(state, canvas);
    drawLayerList(canvas, state);
    updateHistoryButtons(historyStack);
    if (available.length > product.slots) {
      showToast(`Đang giữ ${available.length - product.slots} ảnh thừa trong bộ nhớ tạm để bạn có thể dùng lại khi đổi mẫu.`, "info");
    }
    return Math.min(available.length, product.slots);
  }

  // Xóa danh sách ảnh cục bộ và giải phóng các object URL do trang tạo.
  function releaseLocalImages() {
    localOnlySlots.clear();
    for (const url of localObjectUrls) URL.revokeObjectURL(url);
    localObjectUrls.clear();
  }

  // Tải các ảnh còn ở máy lên Files rồi thay nguồn cục bộ bằng file_id.
  async function uploadLocalImages() {
    if (!localOnlySlots.size) return;
    await authCheck;
    if (!isAuthenticated) {
      const error = new Error("Bạn cần đăng nhập để tải ảnh lên tài khoản.");
      error.status = 401;
      error.code = "AUTH_REQUIRED";
      throw error;
    }
    for (const slot of [...localOnlySlots]) {
      const source = canvas.getLocalImage(slot);
      if (!source) {
        localOnlySlots.delete(slot);
        continue;
      }
      const blob = await fetch(source).then((response) => response.blob());
      const uploaded = await uploadStudioImage(blob);
      await canvas.setImage(slot, uploaded.file_id);
      localOnlySlots.delete(slot);
    }
    state.config = canvas.getConfig();
  }

  // Dựng trạng thái mới từ mẫu của sản phẩm đích để cấu hình của sản phẩm cũ không lẫn vào bố cục mới.
  async function switchToProduct(productId) {
    const nextProduct = await loadStudioTemplateProduct(productId);
    const freshState = createStudioState({
      productId,
      product: nextProduct,
      templateConfig: nextProduct.templateConfig,
      templateId: nextProduct.templateId,
      templateVersion: nextProduct.templateVersion,
    });
    releaseLocalImages();
    product = nextProduct;
    Object.assign(state, freshState, {
      cartReady: false,
      dirty: false,
    });
    const savedDesigns = $("#saved-designs");
    const frameStyle = $("#frame-style");
    $("#studio-upload-feedback").hidden = true;
    if (savedDesigns) savedDesigns.value = "";
    if (frameStyle) frameStyle.value = "classic";
    selectedFrameId = "classic-cream";
    selectedBgColor = null;
    syncSelectionUI();
    clearUnsupportedSelection();
    await mountCanvasForProduct(productId, freshState.config);
    const sessionMessage = $("#session-message");
    if (sessionMessage) sessionMessage.textContent = `${product.name} đã sẵn sàng. Chọn ô ảnh, thêm chữ hoặc sticker để bắt đầu.`;
    if (backLink) backLink.href = isPhotoboothFlow
      ? `photobooth.html?productId=${productId}&flow=photobooth`
      : isUploadFlow ? `product-detail.html?id=${productId}` : "products.html";
    if (replacePhotoButton) replacePhotoButton.href = isPhotoboothFlow
      ? `photobooth.html?productId=${productId}&flow=photobooth`
      : `product-detail.html?id=${productId}`;
    updateQuery({ productId });
  }

  updateProductChrome(initialProductId, product);
  const canvasSizeMessage = $("#canvas-size");
  const sessionMessage = $("#session-message");
  if (canvasSizeMessage) canvasSizeMessage.textContent = "Mẫu thiết kế sẵn sàng chỉnh sửa.";
  if (sessionMessage) sessionMessage.textContent = "Đang mở mẫu thiết kế…";
  // Nạp danh mục tài nguyên và dựng các lựa chọn sticker, nền, phông chữ.
  const stickerPicker = $("#sticker-picker");
  if (!stickerPicker) throw new Error("Không tìm thấy khu vực sticker của Studio.");
  stickerPicker.replaceChildren();
  let catalog;
  try { catalog = await loadStudioCatalog(); }
  catch { catalog = { stickers: [], fonts: [], backgrounds: [] }; showToast('Chưa tải được danh mục tài nguyên. Vui lòng tải lại trang trước khi chọn sticker mới.', 'error'); }
  const backgroundSelect = $("#catalog-background");
  const syncBackgroundSelect = config => renderBackgroundOptions(backgroundSelect, catalog.backgrounds, state.productId, config.background);
  backgroundSelect.addEventListener("change", () => {
    selectedFrameId = null;
    selectedBgColor = backgroundSelect.value ? null : "#F7EEE8";
    syncSelectionUI();
    canvas.setBackground(selectedBgColor, null, null, backgroundSelect.value || null);
  });
  for (const sticker of catalog.stickers) {
    const button = document.createElement("button");
    const image = document.createElement("img");
    button.className = "sticker-button";
    button.type = "button";
    button.dataset.sticker = sticker.id;
    button.title = sticker.label;
    button.setAttribute("aria-label", `Thêm sticker ${sticker.label}`);
    image.src = sticker.dataUri;
    image.alt = "";
    image.decoding = "async";
    button.append(image);
    stickerPicker.append(button);
  }
  if (!catalog.stickers.length) stickerPicker.textContent = 'Chưa có sticker đang cung cấp.';
  const fontSelect = $("#font-select");
  const defaults = [...fontSelect.options].map(option => option.value);
  for (const { name, family } of registerFonts(catalog.fonts, defaults)) {
    fontSelect.add(new Option(name, family));
  }

  await mountCanvasForProduct(initialProductId, state.config);
  if (cameraFrameId && !previewState) {
    await canvas.setFrameStyle(cameraFrameId);
    historyStack = createStudioHistory(captureSnapshot());
    state.dirty = false;
    updateHistoryButtons(historyStack);
  }
  if (previewState?.localImages && Number(previewState.productId) === state.productId) {
    for (const [slot, sourceUrl] of previewState.localImages) {
      if (!Number.isSafeInteger(Number(slot)) || typeof sourceUrl !== "string") continue;
      try {
        localOnlySlots.add(Number(slot));
        await canvas.setLocalImage(Number(slot), sourceUrl);
      } catch (error) { showToast(`Không khôi phục được ảnh ô ${slot}: ${error.message}`, "error"); }
    }
    state.config = canvas.getConfig();
  }
  if (previewState?.sourceKey && Number(previewState.productId) === state.productId) {
    const sources = await accessPreviewFiles(previewState.sourceKey);
    for (const slot of previewState.localImageSlots || []) {
      const blob = sources?.[slot];
      if (!blob) continue;
      const url = URL.createObjectURL(blob);
      localObjectUrls.add(url);
      await canvas.setLocalImage(slot, url);
      localOnlySlots.add(slot);
    }
    state.config = canvas.getConfig();
  }
  const returnedSlot = Number(params.get("retakenSlot"));
  if (isPhotoboothFlow && previewState?.retakeSlot === returnedSlot
    && Number(previewState.productId) === state.productId) {
    const captures = readPhotoboothCaptures();
    const photo = captures?.productId === state.productId ? captures.photos[returnedSlot - 1] : null;
    if (typeof photo === "string" && photo.startsWith("data:image/")) {
      await canvas.setLocalImage(returnedSlot, photo);
      canvas.setFilter(returnedSlot, normalizePhotoboothFilter(captures.filters?.[returnedSlot - 1]));
      state.dirty = true;
    }
  }
  const hydratedPhotoCount = previewState ? 0 : await hydratePhotoboothCaptures();
  const photoboothSessionMessage = hydratedPhotoCount > 0
    ? `${product.name} đã sẵn sàng với ${hydratedPhotoCount}/${product.slots} ảnh từ Photobooth. Bạn có thể tiếp tục chỉnh sửa.`
    : null;
  const readyMessage = isPhotoboothFlow && hydratedPhotoCount > 0
    ? photoboothSessionMessage
    : `${product.name} đã sẵn sàng. Chọn ô ảnh, thêm chữ hoặc sticker để bắt đầu.`;
  if (sessionMessage) sessionMessage.textContent = readyMessage;
  if (unsupportedProductId !== null) setUnsupportedSelection(unsupportedProductId);

  // Lưu trạng thái hiện tại rồi mở Photobooth ở đúng ô cần chụp lại.
  async function openCameraForSlot(slot) {
    if (document.body.classList.contains("studio-is-busy")) return;
    setBusy(true);
    try {
      const returnPath = await saveCurrentDesignForNavigation(slot);
      const next = new URL("photobooth.html", location.href);
      next.searchParams.set("productId", String(state.productId));
      next.searchParams.set("flow", "photobooth");
      if (state.selectedFrameId) next.searchParams.set("frame", state.selectedFrameId);
      next.searchParams.set("retakeSlot", String(slot));
      next.searchParams.set("studioReturn", returnPath);
      location.assign(next.href);
    } catch (error) {
      showCtaStatus(error.message || "Không thể giữ thiết kế trước khi chụp lại.", "error");
    } finally {
      setBusy(false);
    }
  }

  if (isPhotoboothFlow) {
    for (const link of [backLink, replacePhotoButton]) {
      link?.addEventListener("click", (event) => {
        event.preventDefault();
        void openCameraForSlot(state.selectedSlot);
      });
    }
  }

  // Giữ ngữ cảnh sản phẩm và dòng giỏ khi khách rời Studio rồi quay lại từ màn xem trước.
  async function saveCurrentDesignForNavigation(retakeSlot = null) {
    const returnUrl = new URL("studio.html", location.href);
    for (const key of ["productId", "product_id", "source", "flow", "frame", "cart_item_id", "guest_cart_item_id", "designId"]) {
      const value = params.get(key);
      if (value !== null) returnUrl.searchParams.set(key, value);
    }
    returnUrl.searchParams.set("productId", String(state.productId));
    returnUrl.searchParams.set("fromPreview", "1");
    const sourceKey = localOnlySlots.size ? crypto.randomUUID() : null;
    if (sourceKey) {
      const sources = await Promise.all([...localOnlySlots].map(async (slot) => {
        const response = await fetch(canvas.getLocalImage(slot));
        if (!response.ok) throw new Error("Không đọc được ảnh đã chọn.");
        return [slot, await response.blob()];
      }));
      await accessPreviewFiles(sourceKey, Object.fromEntries(sources));
    }
    savePreviewState({
      version: 2,
      retakeSlot,
      productId: state.productId,
      product,
      frameId: state.selectedFrameId ?? null,
      backgroundColor: state.selectedBgColor ?? null,
      config: canvas.getConfig(),
      sourceKey,
      templateId: state.templateId,
      templateVersion: state.templateVersion,
      templateCode: state.templateCode,
      comboGroupId: state.comboGroupId,
      components: state.comboComponents,
      localImageSlots: [...localOnlySlots],
      query: Object.fromEntries(params.entries()),
      designId: state.designId,
      versionId: state.versionId,
      dirty: state.dirty,
      savedAt: new Date().toISOString(),
    });
    if (retakeSlot === null) sessionStorage.setItem("memoria_studio_auth_return", returnUrl.pathname + returnUrl.search);
    return returnUrl.pathname + returnUrl.search;
  }

  // Tạo liên kết đăng nhập có lưu đường quay lại Studio hiện tại.
  function showLoginCtaStatus() {
    const link = document.createElement("a");
    link.href = "login.html";
    link.className = "studio-cta-status__login";
    link.textContent = "Đăng nhập ngay";
    link.addEventListener("click", async (event) => {
      event.preventDefault();
      try {
        const next = await saveCurrentDesignForNavigation();
        const loginUrl = new URL("login.html", location.href);
        loginUrl.searchParams.set("next", next);
        location.assign(loginUrl.pathname + loginUrl.search);
      } catch (error) {
        showCtaStatus(error.message || "Không thể lưu thiết kế hiện tại. Vui lòng thử lại.", "error");
      }
    });
    showCtaStatus("Đăng nhập để lưu bản nháp.", "error", [document.createTextNode("Đăng nhập để lưu bản nháp. "), link]);
  }

  function handleError(error) {
    setStatusFromError(error);
  }

  // Xác thực và tải ảnh nguồn trước khi lưu. Cấu hình gửi lên được đọc lại sau khi ảnh đã có mã tệp.
  async function persist(mode, configSnapshot, saveState, missingSlots, renderedFiles) {
    if (unsupportedProductId !== null) throw new RangeError(unsupportedProductMessage(unsupportedProductId));
    await authCheck;
    if (!isAuthenticated) {
      const error = new Error("Bạn cần đăng nhập để lưu thiết kế.");
      error.status = 401;
      error.code = "AUTH_REQUIRED";
      throw error;
    }
    await uploadLocalImages();
    configSnapshot = canvas.getConfig();
    if (state.productId === 8) {
      const combo = {
        config: configSnapshot,
        cartItemId: state.cartItemId,
        query: Object.fromEntries(params.entries()),
        comboGroupId: state.comboGroupId ?? previewState?.comboGroupId,
        components: await prepareComboComponents(configSnapshot, mode === "cart-ready" && missingSlots.length === 0),
      };
      const saved = await persistPreview({ id: 8 }, combo, mode === "cart-ready", (data) => {
        state.comboGroupId = data.comboGroupId;
        state.comboComponents = data.components;
      });
      if (saved.unauthorized) throw Object.assign(new Error("Bạn cần đăng nhập để lưu thiết kế."), { status: 401 });
      if (mode === "cart-ready" && state.cartItemId) {
        await apiRequest(`cart/items/${state.cartItemId}`, { method: "PATCH", body: JSON.stringify(saved) });
      }
      state.dirty = false;
      showToast("Đã lưu bản thiết kế combo.", "success");
      return;
    }
    // Khi sửa từ giỏ, giữ liên kết dòng giỏ và dùng đường lưu bản mới nếu phiên bản cũ không còn cập nhật được.
    const design = await saveCartDesignVersion(
      () => saveStudioDesign(saveState, configSnapshot),
      () => saveStudioDesign({ ...saveState, designId: null, versionId: null }, configSnapshot),
      Boolean(state.cartItemId || params.get("guest_cart_item_id")),
    );
    state.designId = design.design_id;
    state.versionId = design.version_id;
    state.versionNo = design.version_no;
    state.templateId = design.template_id;
    state.config = canvas.getConfig();
    state.dirty = JSON.stringify(state.config) !== JSON.stringify(configSnapshot);
    state.cartReady = false;
    updateQuery({ designId: design.design_id, productId: state.productId });
    if (mode === "draft") {
      showToast(`Đã lưu bản nháp · design_id ${design.design_id} · version_no ${design.version_no}.`, "success");
      return;
    }

    try {
      if (localOnlySlots.size > 0) {
        throw new Error("Ảnh xem trước trên thiết bị chưa được tải lên Files.");
      }
      if (missingSlots.length > 0) {
        throw new Error(`Chưa có ảnh nguồn sẵn sàng ở ô ${missingSlots.join(", ")}.`);
      }
      const renderResult = await renderedFiles;
      if (!renderResult || renderResult.error) throw renderResult?.error || new Error("Không tạo được file xuất.");
      const completed = await finalizeStudioExport(state, design.version_id, renderResult.files);
      if (Number.isSafeInteger(state.cartItemId)) {
        const updated = await apiRequest(`cart/items/${state.cartItemId}`, {
          method: "PATCH",
          body: JSON.stringify({
            design_id: state.designId,
            version_id: completed.version_id,
          }),
        });
        const updatedLine = updated?.data?.cart?.items?.find(
          item => item.cart_item_id === state.cartItemId,
        );
        if (!updatedLine || updatedLine.design_id !== state.designId
          || updatedLine.version_id !== completed.version_id) {
          throw new Error("Giỏ hàng chưa xác nhận cập nhật đúng dòng sản phẩm; vui lòng mở giỏ để kiểm tra trước khi thanh toán.");
        }
      }
      state.cartReady = true;
      const status = state.dirty
        ? `Bản v${completed.version_no} sẵn sàng cho giỏ hàng; thay đổi mới vẫn chưa lưu.`
        : `Bản v${completed.version_no} đã sẵn sàng cho giỏ hàng.`;
      showToast(`${status} Chưa có đơn hàng hoặc duyệt sản xuất.`, "success");
    } catch (error) {
      showToast(
        `Đã lưu bản nháp v${design.version_no}; chưa xác nhận được trạng thái sẵn sàng cho giỏ hàng: ${error.message}`,
        "error",
      );
      if (sessionMessage) sessionMessage.textContent = "Bản nháp đã lưu. Có thể thử hoàn tất lại sau khi khắc phục lỗi xuất hoặc tải file.";
    }
  }

  // Điều phối thao tác lưu: chụp snapshot, khóa giao diện và báo kết quả.
  async function saveDesign(mode) {
    if (document.body.classList.contains("studio-is-busy")) return false;
    if (unsupportedProductId !== null) {
      showToast(unsupportedProductMessage(unsupportedProductId), "error");
      return false;
    }
    const configSnapshot = canvas.getConfig();
    const saveState = {
      productId: state.productId,
      designId: state.designId,
      versionId: state.versionId,
      versionNo: state.versionNo,
      templateId: state.templateId,
      templateVersion: state.templateVersion,
      templateCode: state.templateCode,
      comboGroupId: state.comboGroupId,
    };
    const missingSlots = canvas.getUnavailableSourceSlots();
    const renderedFiles = mode === "cart-ready" && state.productId !== 8 && localOnlySlots.size === 0 && missingSlots.length === 0
      ? captureStudioExportFiles({ canvas, product })
        .then((files) => ({ files }), (error) => ({ error }))
      : null;
    setBusy(true);
    ctaActionStatusOnly = true;
    showToast(mode === "draft" ? "Đang lưu bản nháp…" : "Đang lưu và chuẩn bị file cho giỏ hàng…");
    ctaActionStatusOnly = true;
    let succeeded = false;
    try { await persist(mode, configSnapshot, saveState, missingSlots, renderedFiles); succeeded = true; }
    catch (error) {
      if (error.status === 401 || error.code === "AUTH_REQUIRED") showLoginCtaStatus();
      else showCtaStatus(error.message || "KhÃ´ng thá»ƒ lÆ°u báº£n nhÃ¡p. Vui lÃ²ng thá»­ láº¡i.", "error");
    }
    finally { ctaActionStatusOnly = false; setBusy(false); updateHistoryButtons(historyStack); }
    return succeeded;
  }

  // Xuất PNG đã chuẩn hóa, tạo URL tải xuống và thu hồi URL cũ khi thay thế.
  async function downloadPng() {
    if (document.body.classList.contains("studio-is-busy")) return;
    if (unsupportedProductId !== null) {
      showToast(unsupportedProductMessage(unsupportedProductId), "error");
      return;
    }
    setBusy(true);
    showToast("Đang xuất PNG…");
    try {
      const blob = await exportStudioPng({ canvas, product });
      if (savedPngUrl) URL.revokeObjectURL(savedPngUrl);
      savedPng = blob;
      savedPngUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = savedPngUrl;
      link.download = "memoria-lab-design.png";
      document.body.append(link);
      link.click();
      link.remove();
      showToast("Xuất PNG thành công. Tệp đã được tải về thiết bị.", "success");
    } catch (error) { handleError(error); }
    finally { setBusy(false); updateHistoryButtons(historyStack); }
  }

  // Đổi sản phẩm chỉ khi không bị khóa bởi giỏ và người dùng xử lý thay đổi chưa lưu.
  on("#product-select", "change", async (event) => {
    if (cartProductId !== null) {
      event.target.value = String(cartProductId);
      return;
    }
    if (product.fixedLayout) return;
    const productId = Number(event.target.value);
    if (!isSupportedStudioProduct(productId)) {
      setUnsupportedSelection(event.target.value);
      return;
    }
    if (productId === state.productId) {
      clearUnsupportedSelection();
      updateProductChrome(productId);
      if (sessionMessage) sessionMessage.textContent = `${product.name} đã sẵn sàng.`;
      updateQuery({ designId: state.designId, productId });
      setBusy(false);
      return;
    }
    if (!confirmDiscardChanges("chuyển sang sản phẩm khác")) {
      if (productSelect) productSelect.value = String(state.productId);
      return;
    }
    setBusy(true);
    try { await switchToProduct(productId); }
    catch (error) {
      productSelect.value = String(state.productId);
      handleError(error);
    }
    finally { setBusy(false); updateHistoryButtons(historyStack); }
  });

  on("#change-product-button", "click", () => {
    if (product.fixedLayout) return;
    if (!state.dirty && localOnlySlots.size === 0) {
      location.href = `studio-select.html?productId=${state.productId}`;
      return;
    }
    $("#product-change-dialog").showModal();
  });
  on("#cancel-product-change", "click", () => $("#product-change-dialog")?.close());
  on("#discard-before-product-change", "click", () => {
    if (product.fixedLayout) return;
    $("#product-change-dialog")?.close();
    location.href = `studio-select.html?productId=${state.productId}`;
  });
  on("#save-before-product-change", "click", async () => {
    if (product.fixedLayout) return;
    const saved = await saveDesign("draft");
    if (!saved) return;
    $("#product-change-dialog")?.close();
    location.href = `studio-select.html?productId=${state.productId}`;
  });

  // Tách cấu hình combo thành hai thiết kế, ánh xạ slot và xuất file khi cần.
  async function prepareComboComponents(config, includeFiles) {
    const mappings = [[1, [1, 2, 3]], [4, [4]]];
    const savedParts = state.comboComponents ?? [];
    const currentParts = product.components ?? (savedParts.length === mappings.length
      ? [] : (await loadStudioTemplateProduct(8)).components);
    return Promise.all(mappings.map(async ([productId, slots], index) => {
      const componentNo = index + 1;
      const previous = savedParts.find((item) => item.slots[0] === slots[0]);
      const current = currentParts.find((item) => item.componentNo === componentNo);
      const component = structuredClone(previous?.config ?? current?.templateConfig);
      const slotBounds = previous?.slotBounds ?? current?.templateConfig?.image_transforms
        ?? createCanvasConfig(productId).image_transforms;
      const partProduct = STUDIO_PRODUCTS[productId];
      component.source_images = slots.map((slot, index) => ({
        ...config.source_images.find((image) => image.slot_index === slot),
        slot_index: index + 1,
      }));
      const comboLayout = createCanvasConfig(8).image_transforms;
      component.image_transforms = slotBounds.map((transform, index) => {
        const slot = slots[index];
        if (!component.source_images[index].file_id && !canvas.getLocalImage(slot)) return transform;
        const original = config.image_transforms.find((item) => item.slot_index === slot);
        return mapStudioImageTransform(original, comboLayout[slot - 1], transform);
      });
      const result = {
        componentNo, slots, slotBounds, config: component,
        designId: previous?.designId, versionId: previous?.versionId,
        templateId: previous?.templateId ?? current?.templateId,
        templateCode: previous?.templateCode ?? current?.templateCode ?? partProduct.templateCode,
        templateVersion: previous?.templateVersion ?? current?.templateVersion,
      };
      if (!includeFiles) return result;
      const host = document.createElement("div");
      const componentCanvas = await mountStudioCanvas({
        container: host,
        product: partProduct,
        config: component,
        slotBounds,
        request: apiRequest,
        onImageLoadError: (error) => { throw error; },
      });
      try {
        for (const [index, slot] of slots.entries()) {
          const local = canvas.getLocalImage(slot);
          if (local) await componentCanvas.setLocalImage(index + 1, local);
        }
        result.config = componentCanvas.getConfig();
        result.exportKey = crypto.randomUUID();
        await accessPreviewFiles(result.exportKey, await captureStudioExportFiles({
          canvas: componentCanvas,
          product: partProduct,
        }));
        return result;
      } finally {
        componentCanvas.destroy();
      }
    }));
  }

  on("#swap-slot-button", "click", async () => {
    if (document.body.classList.contains("studio-is-busy")) return;
    const target = Number($("#swap-target-slot").value);
    if (!target) return;
    setBusy(true);
    try { await canvas.swapSlots(state.selectedSlot, target); }
    catch (error) { showToast(error.message, "error"); }
    finally { setBusy(false); updateHistoryButtons(historyStack); }
  });
  on("#delete-photo-button", "click", () => {
    canvas.select(`image-slot-${state.selectedSlot}`);
    if (canvas.selectedImageZoom()) canvas.deleteSelected();
  });
  on("#image-zoom", "input", (event) => {
    updateZoomDisplay(event.target, $("#image-zoom-value"), event.target.valueAsNumber, 100);
    canvas.setSelectedImageZoom(event.target.valueAsNumber, { commit: false });
  });
  on("#image-zoom", "change", (event) => canvas.setSelectedImageZoom(event.target.valueAsNumber));

  on("#save-draft-button", "click", () => saveDesign("draft"));
  on("#save-design-bottom-button", "click", () => saveDesign("cart-ready"));
  // Tạo ảnh xem trước, snapshot cấu hình và file thành phần trước khi chuyển trang.
  on("#preview-button", "click", async () => {
    if (document.body.classList.contains("studio-is-busy")) return;
    setBusy(true);
    showCtaStatus("Đang tạo bản xem trước…");
    try {
      const previewUrl = new URL("studio-preview.html", location.href);
      for (const key of ["productId", "product_id", "source", "flow", "frame", "cart_item_id", "guest_cart_item_id", "cartItemId", "draftId", "designId"]) {
        const value = params.get(key);
        if (value !== null) previewUrl.searchParams.set(key, value);
      }
      previewUrl.searchParams.set("productId", String(state.productId));
      let previewDataUrl = await createCleanPreviewDataUrl(canvas, product);
      const configSnapshot = canvas.getConfig();
      let exportKey = null;
      const populatedSlots = configSnapshot.source_images.filter(
        (slot) => slot.file_id || localOnlySlots.has(slot.slot_index),
      ).length;
      if (populatedSlots === product.slots && state.productId !== 8) {
        exportKey = crypto.randomUUID();
        await accessPreviewFiles(exportKey, await captureStudioExportFiles({ canvas, product }));
      }
      const components = state.productId === 8
        ? await prepareComboComponents(configSnapshot, populatedSlots === product.slots) : undefined;
      if (components?.every((component) => component.exportKey)) {
        previewDataUrl = await createComboPreviewDataUrl(components);
      }
      const previousPreview = readStudioPreviewState();
      const sourceKey = localOnlySlots.size ? crypto.randomUUID() : null;
      if (sourceKey) {
        const sources = await Promise.all([...localOnlySlots].map(async (slot) => (
          [slot, await fetch(canvas.getLocalImage(slot)).then((response) => response.blob())]
        )));
        await accessPreviewFiles(sourceKey, Object.fromEntries(sources));
      }
      savePreviewState({
        version: 2,
        productId: state.productId,
        product,
        templateId: state.templateId,
        templateVersion: state.templateVersion,
        templateCode: state.templateCode,
        cartItemId: state.cartItemId,
        comboGroupId: state.comboGroupId ?? previewState?.comboGroupId,
        frameId: state.selectedFrameId ?? null,
        backgroundColor: state.selectedBgColor ?? null,
        config: configSnapshot,
        quantity: Number(sessionStorage.getItem("memoria_studio_preview_quantity") || 1),
        localImageSlots: [...localOnlySlots],
        previewDataUrl,
        exportKey,
        sourceKey,
        components,
        query: Object.fromEntries(params.entries()),
        designId: state.designId,
        versionId: state.versionId,
        dirty: state.dirty,
        savedAt: new Date().toISOString(),
      });
      const previousKeys = [previousPreview?.exportKey, previousPreview?.sourceKey, ...(previousPreview?.components || []).map((item) => item.exportKey)];
      await Promise.all(previousKeys.filter(Boolean).map((key) => accessPreviewFiles(key, null).catch(() => {})));
      location.assign(previewUrl.href);
    } catch (error) { showCtaStatus(error.message || "Không thể tạo bản xem trước.", "error"); }
    finally { setBusy(false); }
  });

  on("#studio-upload-trigger", "click", () => openPhotoPicker());
  on("#replace-slot-photo", "click", () => openPhotoPicker({ slot: state.selectedSlot, replace: true }));
  // Gán các file được chọn vào ô trống/thay thế, xác thực và đồng bộ lên máy chủ.
  on("#photo-upload", "change", async (event) => {
    const input = event.currentTarget;
    const files = [...(input.files || [])];
    const targetSlot = Number(input.dataset.targetSlot);
    const replacing = !input.multiple;
    input.value = "";
    if (!files.length || state.photoSource === "camera" || input.disabled) return;

    const emptySlots = () => state.config.source_images
      .filter((source) => !slotHasPhoto(source, canvas))
      .map((source) => source.slot_index);
    const remaining = emptySlots();
    const slots = replacing
      ? [targetSlot]
      : remaining.includes(targetSlot) ? [targetSlot, ...remaining.filter((slot) => slot !== targetSlot)] : remaining;
    const notice = $("#studio-upload-feedback");
    const failures = [];
    const added = [];
    let excess = 0;
    let pendingSync = 0;
    notice.hidden = false;
    notice.dataset.kind = "info";
    notice.textContent = "Đang đọc ảnh…";
    setBusy(true);
    restoringHistory = true;
    try {
      for (const [index, file] of files.entries()) {
        const slot = slots[added.length];
        if (slot === undefined) {
          excess = files.length - index;
          break;
        }
        let url;
        try {
          validateStudioImage(file);
          url = URL.createObjectURL(file);
          await canvas.setLocalImage(slot, url);
          localObjectUrls.add(url);
          added.push({ slot, file });
        } catch (error) {
          if (url) URL.revokeObjectURL(url);
          failures.push(`${file.name}: ${error.message}`);
        }
      }
      if (added.length) {
        await authCheck;
        if (isAuthenticated) {
          notice.textContent = "Đang đồng bộ ảnh…";
          for (const { slot, file } of added) {
            try {
              const uploaded = await uploadStudioImage(file);
              await canvas.setImage(slot, uploaded.file_id);
              localOnlySlots.delete(slot);
              state.config = canvas.getConfig();
            } catch {
              pendingSync += 1;
            }
          }
        }
        state.selectedSlot = (replacing ? targetSlot : emptySlots()[0]) ?? added.at(-1).slot;
        canvas.select(`image-slot-${state.selectedSlot}`);
        historyStack.push(captureSnapshot());
      }
      notice.dataset.kind = failures.length || excess || pendingSync ? "notice" : "info";
      notice.textContent = [
        added.length && (replacing ? `Đã thay ảnh ô ${targetSlot}.` : `Đã thêm ${added.length} ảnh.`),
        excess && `Bỏ qua ${excess} ảnh vì đã đủ số ô.`,
        failures.length && failures.join(" "),
        pendingSync && `${pendingSync} ảnh vẫn có trên máy và đang chờ đồng bộ.`,
      ].filter(Boolean).join(" ");
    } finally {
      restoringHistory = false;
      setBusy(false);
      drawSlots(state, canvas);
      updateHistoryButtons(historyStack);
    }
  });

  if (isPhotoboothFlow) $("#photo-upload")?.remove();

  on("#image-filter", "change", (event) => {
    const match = state.selectedId?.match(/^image-slot-(\d+)$/);
    if (!match || !canvas.setFilter(Number(match[1]), event.target.value)) {
      showToast("Chọn một ô ảnh trước khi áp dụng bộ lọc.", "error");
    }
  });

  // Đồng bộ lựa chọn màu nền, khung, sticker và các thao tác văn bản với canvas.
  for (const swatch of document.querySelectorAll(".color-swatch")) {
    swatch.addEventListener("click", () => {
      selectedFrameId = null;
      selectedBgColor = swatch.dataset.color;
      syncSelectionUI();
      canvas.setBackground(selectedBgColor, null, null);
    });
  }

  on("#frame-style", "change", async (event) => {
    const style = event.target.value;
    selectedFrameId = globalThis.MemoriaStudioFrames?.resolve(style)?.id || style;
    selectedBgColor = null;
    syncSelectionUI();
    try { await canvas.setFrameStyle(selectedFrameId); }
    catch (error) { handleError(error); }
  });
  for (const card of document.querySelectorAll(".frame-card")) {
    card.addEventListener("click", async () => {
      const style = card.dataset.frameStyle;
      const compatibilityStyle = globalThis.MemoriaStudioFrames?.styleFor(style) || style;
      const frameStyle = $("#frame-style");
      if (frameStyle) frameStyle.value = compatibilityStyle;
      selectedFrameId = style;
      selectedBgColor = null;
      syncSelectionUI();
      try { await canvas.setFrameStyle(style); }
      catch (error) { handleError(error); }
    });
  }

  document.querySelectorAll(".sticker-button").forEach((button) => {
    button.addEventListener("click", async () => {
      try { await addStudioSticker({ canvas, sticker: button.dataset.sticker }); }
      catch (error) { handleError(error); }
    });
  });

  on("#caption-text", "input", updateTextCounts);
  on("#free-text", "input", (event) => {
    updateTextCounts();
    if (!canvas.getSelectedText()) return;
    try { canvas.updateSelectedText({ content: event.target.value }); }
    catch (error) { showToast(error.message, "error"); }
  });
  // Áp dụng các trường kiểu chữ hiện tại cho lớp chữ đang được chọn.
  const updateSelectedTextStyle = () => {
    if (!canvas.getSelectedText()) return;
    try {
      canvas.updateSelectedText({
        font_family: $("#font-select")?.value || "Arial",
        font_size: Number($("#font-size")?.value || 32),
        color: $("#text-color")?.value || "#2B2523",
      });
    } catch (error) { showToast(error.message, "error"); }
  };
  // Chờ phông được nạp trước khi thêm/chỉnh chữ, rồi phục hồi trạng thái nút.
  async function withFont(action, adding = false) {
    const family = fontSelect.value;
    const selection = state.selectedId;
    setBusy(true);
    try {
      if (adding && fontSelect.selectedOptions[0]?.disabled) throw Error("Hãy chọn phông chữ đang cung cấp.");
      await ensureFont(family, canvas.getSelectedText()?.content || $("#free-text")?.value || $("#caption-text")?.value || "Aa");
      if (state.selectedId === selection && fontSelect.value === family) action();
    } catch (error) {
      if (canvas.getSelectedText()) syncTextEditor();
      showToast(error.message, "error");
    } finally {
      setBusy(false);
      updateHistoryButtons(historyStack);
    }
  }
  on("#font-select", "change", () => withFont(updateSelectedTextStyle));
  on("#font-size", "input", updateSelectedTextStyle);
  on("#text-color", "input", updateSelectedTextStyle);

  on("#add-caption-button", "click", () => withFont(() => {
    editStudioText({
      canvas, content: $("#caption-text")?.value || "", zone: "caption",
      options: { fontFamily: $("#font-select")?.value || "Arial", fontSize: Number($("#font-size")?.value || 32), color: $("#text-color")?.value || "#2B2523" },
    });
    const captionText = $("#caption-text");
    if (captionText) captionText.value = "";
    updateTextCounts();
  }, true));
  on("#add-text-button", "click", () => withFont(() => {
    editStudioText({
      canvas, content: $("#free-text")?.value || "", zone: "free",
      options: { fontFamily: $("#font-select")?.value || "Arial", fontSize: Number($("#font-size")?.value || 32), color: $("#text-color")?.value || "#2B2523" },
    });
  }, true));

  on("#delete-layer-button", "click", () => {
    if (!canvas.deleteSelected()) showToast("Chọn một lớp có thể chỉnh sửa trước.", "error");
  });
  on("#layer-forward-button", "click", () => canvas.moveSelected("front"));
  on("#layer-back-button", "click", () => canvas.moveSelected("back"));
  // Khôi phục snapshot trước/sau, bao gồm cả ảnh cục bộ chưa tải lên.
  on("#undo-button", "click", async () => {
    const snapshot = historyStack.undo();
    if (!snapshot) return;
    restoringHistory = true;
    try {
      localOnlySlots.clear();
      for (const [slot] of snapshot.localImages) localOnlySlots.add(slot);
      canvas.clearLocalImages();
      await canvas.render(snapshot.config);
      syncBackgroundSelect(snapshot.config);
      for (const [slot, url] of snapshot.localImages) await canvas.setLocalImage(slot, url);
      state.config = canvas.getConfig();
    } catch (error) { handleError(error); }
    finally {
      restoringHistory = false;
      updateHistoryButtons(historyStack);
      drawSlots(state, canvas);
      drawLayerList(canvas, state);
    }
  });
  on("#redo-button", "click", async () => {
    const snapshot = historyStack.redo();
    if (!snapshot) return;
    restoringHistory = true;
    try {
      localOnlySlots.clear();
      for (const [slot] of snapshot.localImages) localOnlySlots.add(slot);
      canvas.clearLocalImages();
      await canvas.render(snapshot.config);
      syncBackgroundSelect(snapshot.config);
      for (const [slot, url] of snapshot.localImages) await canvas.setLocalImage(slot, url);
      state.config = canvas.getConfig();
    } catch (error) { handleError(error); }
    finally {
      restoringHistory = false;
      updateHistoryButtons(historyStack);
      drawSlots(state, canvas);
      drawLayerList(canvas, state);
    }
  });

  updateTextCounts();
  // Xác minh phiên để bật tính năng lưu/đọc thiết kế và cập nhật thông báo đăng nhập.
  const authCheck = apiRequest("auth/me", { cache: "no-store", signal: AbortSignal.timeout(5000) })
    .then((response) => {
      const user = response?.data;
      if (!response?.success || !Number.isSafeInteger(user?.id)) throw new Error("Phiên đăng nhập không hợp lệ.");
      isAuthenticated = true;
      const loginLink = $("#studio-login-link");
      if (loginLink) loginLink.hidden = true;
      if (sessionMessage) sessionMessage.textContent = photoboothSessionMessage
        || `Đang thiết kế với tài khoản ${user.display_name || user.email}.`;
      return true;
    })
    .catch((error) => {
      isAuthenticated = false;
      const loginLink = $("#studio-login-link");
      const savedDesigns = $("#saved-designs");
      if (loginLink) loginLink.hidden = false;
      if (savedDesigns) {
        savedDesigns.disabled = true;
        savedDesigns.dataset.available = "false";
        savedDesigns.replaceChildren(new Option("Đăng nhập để xem thiết kế", ""));
      }
      if (sessionMessage) sessionMessage.textContent = photoboothSessionMessage
        || (error.status === 401
        ? "Mẫu vẫn thao tác được. Đăng nhập để tải ảnh riêng tư và lưu thiết kế."
        : `Mẫu vẫn thao tác được; không xác minh được phiên: ${error.message}`);
      return false;
    });

  // Nạp phông/sticker lịch sử, dựng lại sản phẩm và khôi phục cấu hình đã lưu.
  // Khôi phục cấu hình của phiên bản đã chọn trước khi đồng bộ ảnh, các lớp và lịch sử thao tác của thiết kế.
  async function restoreDesign(design) {
    await ensureTextFonts(design.canvas_config.text_layers);
    await registerHistoricalStickers(design.canvas_config);
    if (!isSupportedStudioProduct(design.product_id)) {
      throw new Error(unsupportedProductMessage(design.product_id));
    }
    const baseProduct = STUDIO_PRODUCTS[design.product_id];
    const slots = design.canvas_config.source_images.length;
    const fallbackBounds = createCanvasConfig(design.product_id).image_transforms;
    product = {
      ...baseProduct,
      id: design.product_id,
      slots,
      physicalSize: baseProduct.combo ? baseProduct.physicalSize : design.physical_size,
      slotBounds: baseProduct.combo ? fallbackBounds : (design.slotBounds
        ?? (fallbackBounds.length === slots ? fallbackBounds : design.canvas_config.image_transforms)),
    };
    releaseLocalImages();
    canvas.clearLocalImages();
    Object.assign(state, {
      productId: design.product_id,
      slotCount: slots,
      designId: design.product_id === 8 ? null : design.design_id,
      comboGroupId: design.combo_group_id,
      comboComponents: design.comboComponents,
      versionId: design.version_id,
      versionNo: design.version_no,
      templateId: baseProduct.combo ? null : design.template_id,
      templateVersion: design.template_version,
      templateCode: design.template_code ?? baseProduct.templateCode,
      cartReady: design.cart_ready === true,
      dirty: false,
      config: design.canvas_config,
      selectedId: null,
      selectedSlot: 1,
    });
    if (productSelect) productSelect.value = String(design.product_id);
    clearUnsupportedSelection();
    await mountCanvasForProduct(design.product_id, state.config);
    let background;
    try { background = JSON.parse(state.config.background.value); }
    catch { background = { color: state.config.background.value }; }
    const restoredFrameId = state.config.frame_id || background.frame_id
      || globalThis.MemoriaStudioFrames?.idForStyle(background.frame_style) || null;
    const restoredBgColor = Object.hasOwn(background, "background_color")
      ? background.background_color
      : (restoredFrameId ? null : background.color);
    syncBackgroundSelect(state.config);
    selectedFrameId = restoredFrameId;
    selectedBgColor = restoredFrameId || state.config.background.type === "image" ? null : restoredBgColor;
    const restoredFrameStyle = $("#frame-style");
    if (restoredFrameStyle) restoredFrameStyle.value = globalThis.MemoriaStudioFrames?.styleFor(restoredFrameId) || "classic";
    syncSelectionUI();
    state.dirty = false;
    updateHistoryButtons(historyStack);
    updateQuery({ designId: design.design_id, productId: design.product_id });
    const savedDesigns = $("#saved-designs");
    if (savedDesigns) savedDesigns.value = String(design.design_id);
    showToast(`Đã mở thiết kế ${design.design_id}, phiên bản v${design.version_no}.`, "success");
  }

  // Kiểm tra sản phẩm của bản lưu trước khi nạp canvas để tránh thay nhầm thiết kế của dòng giỏ.
  async function openDesign(designId, { initial = false } = {}) {
    let design = await loadStudioDesign(designId);
    if (cartProductId !== null && design.product_id !== cartProductId) {
      throw new Error("Hãy chọn thiết kế đã lưu của đúng sản phẩm trong giỏ.");
    }
    if (design.product_id === 8) {
      const list = await loadStudioDesigns();
      design = await loadStudioCombo(design.combo_group_id, list.filter((item) => item.combo_group_id === design.combo_group_id));
    }
    if (initial && requestedProductParam !== null && requestedProductId !== design.product_id) {
      throw new Error(
        `product_id ${requestedProductParam} không khớp sản phẩm SP${design.product_id} của thiết kế đã lưu; không nạp canvas.`,
      );
    }
    if (!initial && !confirmDiscardChanges("mở thiết kế đã lưu")) {
      const savedDesigns = $("#saved-designs");
      if (savedDesigns) savedDesigns.value = state.designId ? String(state.designId) : "";
      return false;
    }
    await restoreDesign(design);
    return true;
  }

  on("#saved-designs", "change", async (event) => {
    const designId = event.target.value;
    if (!designId) return;
    if (document.body.classList.contains("studio-is-busy")) return;
    setBusy(true);
    showToast("Đang mở thiết kế đã lưu…");
    try {
      const opened = await openDesign(designId);
      if (!opened && !state.designId) event.target.value = "";
    }
    catch (error) {
      event.target.value = state.designId ? String(state.designId) : "";
      handleError(error);
    }
    finally { setBusy(false); updateHistoryButtons(historyStack); }
  });

  // Sau xác thực, tải danh sách và khôi phục thiết kế, ảnh giỏ hoặc dữ liệu bàn giao.
  const designLoad = authCheck.then(async (authenticated) => {
    if (unsupportedProductId !== null) setUnsupportedSelection(unsupportedProductId);
    if (!authenticated) {
      if (requestedDesignId || requestedCartItemId || productHandoff) throw new Error("Đăng nhập để mở thiết kế và đồng bộ ảnh đã tải lên.");
      return;
    }
    const savedDesigns = $("#saved-designs");
    try {
      const designs = await loadStudioDesigns();
      savedDesigns.replaceChildren(new Option("Chọn thiết kế đã lưu…", ""));
      const savedDesignProductId = cartProductId ?? (product.fixedLayout ? state.productId : null);
      for (const design of designs) {
        if (savedDesignProductId !== null && design.product_id !== savedDesignProductId) continue;
        savedDesigns.add(new Option(
          `#${design.design_id} · SP${design.product_id} · v${design.version_no} · ${design.cart_ready ? "Sẵn sàng cho giỏ" : "Bản nháp"} · ${design.physical_size || "Studio"}`,
          String(design.design_id),
        ));
      }
      if (cartProductId !== null && savedDesigns.options.length === 1) {
        savedDesigns.options[0].textContent = "Chưa có thiết kế đã lưu cho sản phẩm này.";
      }
      savedDesigns.disabled = false;
      savedDesigns.dataset.available = "true";
    } catch (error) {
      savedDesigns.replaceChildren(new Option("Không tải được danh sách thiết kế", ""));
      savedDesigns.disabled = true;
      savedDesigns.dataset.available = "false";
      showToast(`Không tải được thiết kế đã lưu: ${error.message}`, "error");
    }
    // Khi đến từ giỏ, lấy đúng thiết kế và phiên bản gắn trên dòng giỏ. Nếu dòng chưa có thiết kế, thử phục hồi ảnh đang chờ theo mã dòng.
    if (requestedCartItemId && !previewState && unsupportedProductId === null) {
      const cart = await apiRequest("cart", { cache: "no-store" });
      const line = cart?.data?.items?.find((item) => item.cart_item_id === requestedCartItemId);
      if (!line || line.product_id !== state.productId) throw new Error("Không tìm thấy dòng giỏ phù hợp.");
      if (line.components?.length) {
        await restoreDesign(await loadStudioCombo(line.combo_group_id, line.components));
      } else if (line.design_id && line.version_id) {
        await restoreDesign(await loadStudioDesign(line.design_id, apiRequest, line.version_id));
      } else {
        await switchToProduct(line.product_id);
        if (await restoreCartPendingPhotos({ storage: sessionStorage, cartItemId: requestedCartItemId,
          productId: line.product_id, canvas })) {
          state.config = canvas.getConfig();
          state.dirty = true;
          historyStack.push(captureSnapshot());
          showToast("Đã khôi phục ảnh đã tải cho dòng giỏ này. Bạn có thể tiếp tục bổ sung ảnh.", "success");
        }
      }
    } else if (requestedDesignId && !previewState && unsupportedProductId === null) {
      await openDesign(requestedDesignId, { initial: true });
    }
    // Chỉ đưa ảnh bàn giao vào canvas khi mã sản phẩm và dòng giỏ cùng khớp. Xóa dữ liệu phiên sau khi đã gắn đủ ảnh.
    if (productHandoff) {
      if (productHandoff.product_id !== state.productId || productHandoff.cart_item_id !== state.cartItemId) {
        throw new Error("Thông tin bàn giao ảnh không khớp sản phẩm hoặc dòng giỏ hiện tại.");
      }
      for (let index = 0; index < productHandoff.file_ids.length; index += 1) {
        await canvas.setImage(index + 1, productHandoff.file_ids[index]);
      }
      state.config = canvas.getConfig();
      state.dirty = true;
      historyStack.push(captureSnapshot());
      drawSlots(state, canvas);
      drawLayerList(canvas, state);
      sessionStorage.removeItem("memoria:product-studio-handoff");
      const nextUrl = new URL(location.href);
      nextUrl.searchParams.delete("handoff");
      history.replaceState(null, "", nextUrl);
      showToast("Đã nhận ảnh đã xác minh từ trang sản phẩm theo đúng thứ tự. Hoàn thiện thiết kế rồi cập nhật vào dòng giỏ hiện tại.", "success");
    }
  }).catch((error) => {
    showToast(`Không mở được thiết kế: ${error.message}. Mẫu mặc định vẫn sẵn sàng.`, "error");
  });
  await Promise.all([authCheck, designLoad]);

  // Hủy canvas và giải phóng URL tạm khi người dùng rời trang.
  window.addEventListener("pagehide", () => {
    canvas?.destroy();
    if (savedPngUrl) URL.revokeObjectURL(savedPngUrl);
    for (const url of localObjectUrls) URL.revokeObjectURL(url);
  }, { once: true });
}

export function mountStudioPage() {
  return startStudio().catch((error) => {
    const sessionMessage = $("#session-message");
    if (sessionMessage) sessionMessage.textContent = `Không thể khởi chạy Studio: ${error.message}`;
    showToast(error.message, "error");
  });
}
