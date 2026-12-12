import { apiRequest } from "../core/api-client.js";
import { createStudioHistory } from "./history.js";
import { mountStudioCanvas } from "./canvas.js";
import { uploadStudioImage } from "./images.js";
import { editStudioText } from "./text.js";
import { setStudioBackground } from "./background.js";
import { editStudioLayers } from "./layers.js";
import {
  finalizeStudioExport,
  loadStudioDesign,
  loadStudioDesigns,
  saveStudioDesign,
} from "./persistence.js";
import { captureStudioExportFiles, exportStudioPng } from "./export.js";
import {
  createStudioState,
  isSupportedStudioProduct,
  STUDIO_PRODUCTS,
  STUDIO_PRODUCT_IDS,
} from "./state.js";
import { addStudioSticker } from "./stickers.js";
import { loadStudioCatalog, registerHistoricalStickers } from "./catalog.js";

const $ = (selector) => document.querySelector(selector);
const MAX_SOURCE_BYTES = 10_000_000;
const UNSUPPORTED_MESSAGE = "Sản phẩm này chưa nằm trong phạm vi Studio hiện tại (SP1, SP2, SP3, SP5).";

function showToast(message, kind = "info") {
  const toast = $("#studio-toast");
  toast.textContent = message;
  toast.dataset.kind = kind;
  toast.hidden = false;
  if (kind === "success") setTimeout(() => { toast.hidden = true; }, 7000);
}

function setBusy(isBusy) {
  document.body.classList.toggle("studio-is-busy", isBusy);
  $(".studio-workspace").setAttribute("aria-busy", String(isBusy));
  for (const selector of [
    "#undo-button", "#redo-button", "#save-draft-button", "#save-design-bottom-button", "#download-png-button",
    "#photo-upload", "#image-filter", "#caption-text", "#free-text",
    "#font-select", "#font-size", "#text-color", "#add-caption-button", "#add-text-button",
    "#layer-forward-button", "#layer-back-button", "#delete-layer-button", "#frame-style", "#product-select",
  ]) {
    const control = $(selector);
    if (control) {
      control.disabled = isBusy
        || (control.id === "download-png-button" && !control.dataset.versionAvailable)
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
  for (const label of document.querySelectorAll('label[for="photo-upload"]')) {
    label.toggleAttribute("aria-disabled", isBusy);
    label.style.pointerEvents = isBusy ? "none" : "";
  }
}

function updateQuery({ designId = null, productId }) {
  const url = new URL(location.href);
  if (designId === null) url.searchParams.delete("designId");
  else url.searchParams.set("designId", String(designId));
  url.searchParams.set("product_id", String(productId));
  history.replaceState(null, "", url);
}

function updateProductChrome(productId) {
  const product = STUDIO_PRODUCTS[productId];
  if (!product) return;
  const sizeLabel = product.physicalSize === "A5" ? "A5" : `${product.physicalSize.replace("x", " × ")} cm`;
  $("#canvas-title").textContent = `${product.name} · ${sizeLabel}`;
  $("#canvas-size").textContent = `${product.slots} khung ảnh · ${sizeLabel}`;
  $("#canvas-dimensions").textContent = `${product.width} × ${product.height} px`;
  $("#studio-product-name").textContent = product.name;
}

function unsupportedProductMessage(productId) {
  const parsed = Number(productId);
  const label = Number.isSafeInteger(parsed) && parsed > 0
    ? `SP${parsed}`
    : `Mã sản phẩm "${String(productId)}" không hợp lệ`;
  return `${label}: ${UNSUPPORTED_MESSAGE}`;
}

function updateTextCounts() {
  $("#caption-count").textContent = `${Array.from($("#caption-text").value).length}/60`;
  $("#free-text-count").textContent = `${Array.from($("#free-text").value).length}/300`;
}

function drawLayerList(canvas, state) {
  const list = $("#layer-list");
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

function drawSlots(state, canvas) {
  const list = $("#slot-list");
  list.replaceChildren();
  for (const source of state.config.source_images) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slot-button";
    button.classList.toggle("is-selected", source.slot_index === state.selectedSlot);
    button.textContent = `${source.slot_index}. ${source.file_id ? "Đã có ảnh" : canvas.getLocalImage(source.slot_index) ? "Ảnh xem trước" : "Chọn ảnh"}`;
    button.setAttribute("aria-pressed", String(source.slot_index === state.selectedSlot));
    button.addEventListener("click", () => {
      state.selectedSlot = source.slot_index;
      drawSlots(state, canvas);
      canvas.select(`image-slot-${source.slot_index}`);
      $("#photo-upload").click();
    });
    list.append(button);
  }
}

function updateHistoryButtons(historyStack) {
  const busy = document.body.classList.contains("studio-is-busy");
  $("#undo-button").disabled = busy || !historyStack.canUndo;
  $("#redo-button").disabled = busy || !historyStack.canRedo;
}

function setStatusFromError(error) {
  if (error.status === 401 || error.code === "AUTH_REQUIRED") {
    showToast("Bạn cần đăng nhập để lưu thiết kế hoặc tải ảnh riêng tư lên.", "error");
    $("#session-message").textContent = "Mẫu thiết kế vẫn thao tác được. Đăng nhập để lưu hoặc đồng bộ ảnh.";
    $("#studio-login-link").hidden = false;
    return;
  }
  if (error.status === 413 || error.code === "FILE_TOO_LARGE") {
    showToast(error.message || "Ảnh vượt quá giới hạn cho phép.", "error");
    return;
  }
  showToast(error.message || "Có lỗi mạng hoặc API. Vui lòng thử lại.", "error");
}

async function startStudio() {
  await new Promise((resolve) => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", resolve, { once: true });
    else resolve();
  });

  const params = new URLSearchParams(location.search);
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
  const initialProductId = isSupportedStudioProduct(requestedProductId)
    ? requestedProductId
    : STUDIO_PRODUCT_IDS[0];
  const state = createStudioState({ productId: initialProductId });
  state.cartItemId = requestedCartItemId;
  let product = STUDIO_PRODUCTS[initialProductId];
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
  const productSelect = $("#product-select");

  productSelect.dataset.cartLocked = String(Number.isSafeInteger(requestedCartItemId));
  if (Number.isSafeInteger(requestedCartItemId)) productSelect.disabled = true;
  productSelect.value = String(initialProductId);
  if (unsupportedProductId !== null) {
    productSelect.add(new Option(unsupportedProductMessage(unsupportedProductId), String(unsupportedProductId)));
    productSelect.value = String(unsupportedProductId);
  }

  function captureSnapshot() {
    return {
      config: canvas.getConfig(),
      localImages: [...localOnlySlots]
        .map((slot) => [slot, canvas.getLocalImage(slot)])
        .filter(([, url]) => Boolean(url)),
    };
  }

  function syncCanvasState(config) {
    for (const slot of localOnlySlots) {
      if (!canvas.getLocalImage(slot)) localOnlySlots.delete(slot);
    }
    state.config = config;
    state.dirty = true;
    if (!restoringHistory && historyStack) historyStack.push(captureSnapshot());
    drawSlots(state, canvas);
    drawLayerList(canvas, state);
    updateHistoryButtons(historyStack);
  }

  function syncTextEditor() {
    const selected = canvas.getSelectedText();
    if (!selected) {
      $("#free-text").value = "";
      $("#free-text").maxLength = 300;
      updateTextCounts();
      return;
    }
    $("#free-text").value = selected.content;
    $("#free-text").maxLength = selected.zone === "caption" ? 60 : 300;
    $("#font-select").value = selected.font_family;
    $("#font-size").value = String(Math.round(selected.font_size));
    $("#text-color").value = selected.color;
    updateTextCounts();
  }

  function setUnsupportedSelection(productId) {
    unsupportedProductId = productId;
    const message = unsupportedProductMessage(productId);
    for (const selector of ["#save-draft-button", "#save-design-bottom-button", "#download-png-button"]) {
      $(selector).dataset.productUnsupported = "true";
    }
    $("#canvas-size").textContent = message;
    $("#session-message").textContent = message;
    showToast(message, "error");
    setBusy(false);
  }

  function clearUnsupportedSelection() {
    unsupportedProductId = null;
    for (const selector of ["#save-draft-button", "#save-design-bottom-button", "#download-png-button"]) {
      $(selector).dataset.productUnsupported = "false";
    }
  }

  function confirmDiscardChanges(action) {
    if (!state.dirty && localOnlySlots.size === 0) return true;
    return window.confirm(`Canvas có thay đổi chưa lưu. Bạn có chắc muốn ${action} và bỏ các thay đổi này không?`);
  }

  async function mountCanvasForProduct(productId, config = state.config) {
    const nextProduct = STUDIO_PRODUCTS[productId];
    if (!nextProduct) throw new RangeError(unsupportedProductMessage(productId));
    canvas?.destroy();
    product = nextProduct;
    state.productId = productId;
    state.config = config;
    updateProductChrome(productId);
    canvas = await mountStudioCanvas({
      container: "studio-canvas",
      product,
      config: state.config,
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
    historyStack = createStudioHistory(captureSnapshot());
    drawSlots(state, canvas);
    drawLayerList(canvas, state);
    updateHistoryButtons(historyStack);
  }

  function releaseLocalImages() {
    localOnlySlots.clear();
    for (const url of localObjectUrls) URL.revokeObjectURL(url);
    localObjectUrls.clear();
  }

  async function switchToProduct(productId) {
    const freshState = createStudioState({ productId });
    releaseLocalImages();
    Object.assign(state, freshState, {
      templateId: null,
      cartReady: false,
      dirty: false,
    });
    $("#saved-designs").value = "";
    $("#frame-style").value = "classic";
    document.querySelectorAll(".color-swatch").forEach((swatch) => {
      swatch.classList.toggle("is-selected", swatch.dataset.color === "#F7EEE8");
    });
    clearUnsupportedSelection();
    await mountCanvasForProduct(productId, freshState.config);
    $("#session-message").textContent = `${product.name} đã sẵn sàng. Chọn ô ảnh, thêm chữ hoặc sticker để bắt đầu.`;
    updateQuery({ productId });
  }

  updateProductChrome(initialProductId);
  $("#canvas-size").textContent = "Mẫu thiết kế sẵn sàng chỉnh sửa.";
  $("#session-message").textContent = "Đang mở mẫu thiết kế…";
  const stickerPicker = $("#sticker-picker");
  stickerPicker.replaceChildren();
  let catalog;
  try { catalog = await loadStudioCatalog(); }
  catch { catalog = { stickers: [], fonts: [], backgrounds: [] }; showToast('Chưa tải được danh mục tài nguyên. Vui lòng tải lại trang trước khi chọn sticker mới.', 'error'); }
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
  for (const font of catalog.fonts) {
    if ([...fontSelect.options].some(option => option.value === font.name)) continue;
    fontSelect.add(new Option(font.name, font.name));
    if (window.FontFace) {
      const face = new FontFace(font.name, `url(${font.url})`);
      face.load().then(loaded => document.fonts.add(loaded)).catch(() => {});
    }
  }

  await mountCanvasForProduct(initialProductId, state.config);
  $("#session-message").textContent = `${product.name} đã sẵn sàng. Chọn ô ảnh, thêm chữ hoặc sticker để bắt đầu.`;
  if (unsupportedProductId !== null) setUnsupportedSelection(unsupportedProductId);

  function handleError(error) {
    setStatusFromError(error);
  }

  async function persist(mode, configSnapshot, saveState, missingSlots, renderedFiles) {
    if (unsupportedProductId !== null) throw new RangeError(unsupportedProductMessage(unsupportedProductId));
    await authCheck;
    if (!isAuthenticated) {
      const error = new Error("Bạn cần đăng nhập để lưu thiết kế.");
      error.status = 401;
      error.code = "AUTH_REQUIRED";
      throw error;
    }
    if (localOnlySlots.size > 0) {
      throw new Error("Ảnh đang chỉ xem trước trên thiết bị. Hãy đăng nhập và tải lại ảnh để lưu cùng thiết kế.");
    }
    const design = await saveStudioDesign(saveState, configSnapshot);
    state.designId = design.design_id;
    state.versionId = design.version_id;
    state.versionNo = design.version_no;
    $("#download-png-button").dataset.versionAvailable="true";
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
      $("#session-message").textContent = "Bản nháp đã lưu. Có thể thử hoàn tất lại sau khi khắc phục lỗi xuất hoặc tải file.";
    }
  }

  async function saveDesign(mode) {
    if (document.body.classList.contains("studio-is-busy")) return;
    if (unsupportedProductId !== null) {
      showToast(unsupportedProductMessage(unsupportedProductId), "error");
      return;
    }
    const configSnapshot = canvas.getConfig();
    const saveState = {
      productId: state.productId,
      designId: state.designId,
      versionId: state.versionId,
      versionNo: state.versionNo,
      templateId: state.templateId,
      templateCode: state.templateCode,
      comboGroupId: state.comboGroupId,
    };
    const missingSlots = canvas.getUnavailableSourceSlots();
    const renderedFiles = mode === "cart-ready" && localOnlySlots.size === 0 && missingSlots.length === 0
      ? captureStudioExportFiles({ canvas, product })
        .then((files) => ({ files }), (error) => ({ error }))
      : null;
    setBusy(true);
    showToast(mode === "draft" ? "Đang lưu bản nháp…" : "Đang lưu và chuẩn bị file cho giỏ hàng…");
    try { await persist(mode, configSnapshot, saveState, missingSlots, renderedFiles); }
    catch (error) { handleError(error); }
    finally { setBusy(false); updateHistoryButtons(historyStack); }
  }

  async function downloadPng() {
    if (!state.designId || !state.versionId) { showToast('Hãy mở phiên bản đã đặt hàng để tải ảnh thành phẩm.', 'error'); return; }
    setBusy(true);
    try {
      const response = await fetch(`/api/designs/${state.designId}/assets/${state.versionId}/print`, {credentials:'same-origin',cache:'no-store'});
      if (!response.ok) {
        const body=await response.json().catch(()=>null);
        throw new Error(body?.error?.message || 'Ảnh thành phẩm chưa sẵn sàng.');
      }
      const url=URL.createObjectURL(await response.blob());
      const link=document.createElement('a'); link.href=url; link.download = "memoria-lab-design.png"; link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(error) { handleError(error); }
    finally {setBusy(false);updateHistoryButtons(historyStack);}
  }

  productSelect.addEventListener("change", async (event) => {
    const productId = Number(event.target.value);
    if (!isSupportedStudioProduct(productId)) {
      setUnsupportedSelection(event.target.value);
      return;
    }
    if (productId === state.productId) {
      clearUnsupportedSelection();
      updateProductChrome(productId);
      $("#session-message").textContent = `${product.name} đã sẵn sàng.`;
      updateQuery({ designId: state.designId, productId });
      setBusy(false);
      return;
    }
    if (!confirmDiscardChanges("chuyển sang sản phẩm khác")) {
      productSelect.value = String(state.productId);
      return;
    }
    setBusy(true);
    try { await switchToProduct(productId); }
    catch (error) { handleError(error); }
    finally { setBusy(false); updateHistoryButtons(historyStack); }
  });

  $("#save-draft-button").addEventListener("click", () => saveDesign("draft"));
  $("#save-design-bottom-button").addEventListener("click", () => saveDesign("cart-ready"));
  $("#download-png-button").addEventListener("click", downloadPng);
  $("#photo-upload").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("Định dạng không hợp lệ. Chỉ nhận ảnh JPEG, PNG hoặc WebP.", "error");
      return;
    }
    if (file.size < 1 || file.size > MAX_SOURCE_BYTES) {
      showToast("Ảnh phải có dung lượng từ 1 byte đến 10 MB.", "error");
      return;
    }
    if (document.body.classList.contains("studio-is-busy")) return;

    setBusy(true);
    const slot = state.selectedSlot;
    const objectUrl = URL.createObjectURL(file);
    localObjectUrls.add(objectUrl);
    localOnlySlots.add(slot);
    try {
      await canvas.setLocalImage(slot, objectUrl);
      state.config = canvas.getConfig();
      drawSlots(state, canvas);
      await authCheck;
      if (!isAuthenticated) {
        historyStack.push(captureSnapshot());
        showToast("Ảnh xem trước đã sẵn sàng trên thiết bị. Đăng nhập để tải ảnh riêng tư lên.", "info");
        return;
      }
      showToast("Đang tải ảnh riêng tư lên…");
      try {
        const fileInfo = await uploadStudioImage(file);
        await canvas.setImage(slot, fileInfo.file_id);
        localOnlySlots.delete(slot);
        state.config = canvas.getConfig();
        historyStack.push(captureSnapshot());
        drawSlots(state, canvas);
        showToast(`Tải ảnh thành công · file_id ${fileInfo.file_id}.`, "success");
      } catch (error) {
        setStatusFromError(error);
        showToast(`Ảnh vẫn hiển thị để chỉnh sửa trên thiết bị, nhưng chưa đồng bộ: ${error.message}`, "error");
      }
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
      updateHistoryButtons(historyStack);
    }
  });

  $("#image-filter").addEventListener("change", (event) => {
    const match = state.selectedId?.match(/^image-slot-(\d+)$/);
    if (!match || !canvas.setFilter(Number(match[1]), event.target.value)) {
      showToast("Chọn một ô ảnh trước khi áp dụng bộ lọc.", "error");
    }
  });

  for (const swatch of document.querySelectorAll(".color-swatch")) {
    swatch.addEventListener("click", () => {
      document.querySelectorAll(".color-swatch").forEach((item) => item.classList.toggle("is-selected", item === swatch));
      setStudioBackground({ canvas, color: swatch.dataset.color });
    });
  }

  $("#frame-style").addEventListener("change", (event) => {
    canvas.setFrameStyle(event.target.value);
  });

  document.querySelectorAll(".sticker-button").forEach((button) => {
    button.addEventListener("click", async () => {
      try { await addStudioSticker({ canvas, sticker: button.dataset.sticker }); }
      catch (error) { handleError(error); }
    });
  });

  $("#caption-text").addEventListener("input", updateTextCounts);
  $("#free-text").addEventListener("input", (event) => {
    updateTextCounts();
    if (!canvas.getSelectedText()) return;
    try { canvas.updateSelectedText({ content: event.target.value }); }
    catch (error) { showToast(error.message, "error"); }
  });
  const updateSelectedTextStyle = () => {
    if (!canvas.getSelectedText()) return;
    try {
      canvas.updateSelectedText({
        font_family: $("#font-select").value,
        font_size: Number($("#font-size").value),
        color: $("#text-color").value,
      });
    } catch (error) { showToast(error.message, "error"); }
  };
  $("#font-select").addEventListener("change", updateSelectedTextStyle);
  $("#font-size").addEventListener("input", updateSelectedTextStyle);
  $("#text-color").addEventListener("input", updateSelectedTextStyle);

  $("#add-caption-button").addEventListener("click", () => {
    try {
      editStudioText({
        canvas, content: $("#caption-text").value, zone: "caption",
        options: { fontFamily: $("#font-select").value, fontSize: Number($("#font-size").value), color: $("#text-color").value },
      });
      $("#caption-text").value = "";
      updateTextCounts();
    } catch (error) { showToast(error.message, "error"); }
  });
  $("#add-text-button").addEventListener("click", () => {
    try {
      editStudioText({
        canvas, content: $("#free-text").value, zone: "free",
        options: { fontFamily: $("#font-select").value, fontSize: Number($("#font-size").value), color: $("#text-color").value },
      });
    } catch (error) { showToast(error.message, "error"); }
  });

  $("#delete-layer-button").addEventListener("click", () => {
    if (!canvas.deleteSelected()) showToast("Chọn một lớp có thể chỉnh sửa trước.", "error");
  });
  $("#layer-forward-button").addEventListener("click", () => canvas.moveSelected("front"));
  $("#layer-back-button").addEventListener("click", () => canvas.moveSelected("back"));
  $("#undo-button").addEventListener("click", async () => {
    const snapshot = historyStack.undo();
    if (!snapshot) return;
    restoringHistory = true;
    try {
      localOnlySlots.clear();
      for (const [slot] of snapshot.localImages) localOnlySlots.add(slot);
      canvas.clearLocalImages();
      await canvas.render(snapshot.config);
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
  $("#redo-button").addEventListener("click", async () => {
    const snapshot = historyStack.redo();
    if (!snapshot) return;
    restoringHistory = true;
    try {
      localOnlySlots.clear();
      for (const [slot] of snapshot.localImages) localOnlySlots.add(slot);
      canvas.clearLocalImages();
      await canvas.render(snapshot.config);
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
  const authCheck = apiRequest("auth/me", { cache: "no-store", signal: AbortSignal.timeout(5000) })
    .then((response) => {
      const user = response?.data;
      if (!response?.success || !Number.isSafeInteger(user?.id)) throw new Error("Phiên đăng nhập không hợp lệ.");
      isAuthenticated = true;
      $("#studio-login-link").hidden = true;
      $("#session-message").textContent = `Đang thiết kế với tài khoản ${user.display_name || user.email}.`;
      return true;
    })
    .catch((error) => {
      isAuthenticated = false;
      $("#studio-login-link").hidden = false;
      $("#saved-designs").disabled = true;
      $("#saved-designs").dataset.available = "false";
      $("#saved-designs").replaceChildren(new Option("Đăng nhập để xem thiết kế", ""));
      $("#session-message").textContent = error.status === 401
        ? "Mẫu vẫn thao tác được. Đăng nhập để tải ảnh riêng tư và lưu thiết kế."
        : `Mẫu vẫn thao tác được; không xác minh được phiên: ${error.message}`;
      return false;
    });

  async function restoreDesign(design) {
    await registerHistoricalStickers(design.canvas_config);
    if (!isSupportedStudioProduct(design.product_id)) {
      throw new Error(unsupportedProductMessage(design.product_id));
    }
    const productChanged = product !== STUDIO_PRODUCTS[design.product_id];
    releaseLocalImages();
    canvas.clearLocalImages();
    Object.assign(state, {
      productId: design.product_id,
      slotCount: STUDIO_PRODUCTS[design.product_id].slots,
      designId: design.design_id,
      versionId: design.version_id,
      versionNo: design.version_no,
      templateId: design.template_id,
      templateCode: STUDIO_PRODUCTS[design.product_id].templateCode,
      cartReady: design.cart_ready === true,
      dirty: false,
      config: design.canvas_config,
      selectedId: null,
      selectedSlot: 1,
    });
    productSelect.value = String(design.product_id);
    clearUnsupportedSelection();
    if (productChanged) {
      await mountCanvasForProduct(design.product_id, state.config);
    } else {
      product = STUDIO_PRODUCTS[design.product_id];
      updateProductChrome(design.product_id);
      state.config = await canvas.render(state.config);
      historyStack = createStudioHistory(captureSnapshot());
      drawSlots(state, canvas);
      drawLayerList(canvas, state);
    }
    let background;
    try { background = JSON.parse(state.config.background.value); }
    catch { background = { color: state.config.background.value }; }
    $("#frame-style").value = background.frame_style || "classic";
    document.querySelectorAll(".color-swatch").forEach((swatch) => {
      swatch.classList.toggle("is-selected", swatch.dataset.color === background.color);
    });
    state.dirty = false;
    updateHistoryButtons(historyStack);
    updateQuery({ designId: design.design_id, productId: design.product_id });
    $("#saved-designs").value = String(design.design_id);
    $("#download-png-button").dataset.versionAvailable="true";
    showToast(`Đã mở thiết kế ${design.design_id}, phiên bản v${design.version_no}.`, "success");
  }

  async function openDesign(designId, { initial = false } = {}) {
    const design = await loadStudioDesign(designId);
    if (initial && requestedProductParam !== null && requestedProductId !== design.product_id) {
      throw new Error(
        `product_id ${requestedProductParam} không khớp sản phẩm SP${design.product_id} của thiết kế đã lưu; không nạp canvas.`,
      );
    }
    if (!initial && !confirmDiscardChanges("mở thiết kế đã lưu")) {
      $("#saved-designs").value = state.designId ? String(state.designId) : "";
      return false;
    }
    await restoreDesign(design);
    return true;
  }

  $("#saved-designs").addEventListener("change", async (event) => {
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

  const designLoad = authCheck.then(async (authenticated) => {
    if (unsupportedProductId !== null) setUnsupportedSelection(unsupportedProductId);
    if (!authenticated) {
      if (requestedDesignId || productHandoff) throw new Error("Đăng nhập để mở thiết kế và đồng bộ ảnh đã tải lên.");
      return;
    }
    const savedDesigns = $("#saved-designs");
    try {
      const designs = await loadStudioDesigns();
      savedDesigns.replaceChildren(new Option("Chọn thiết kế đã lưu…", ""));
      for (const design of designs) {
        savedDesigns.add(new Option(
          `#${design.design_id} · SP${design.product_id} · v${design.version_no} · ${design.cart_ready ? "Sẵn sàng cho giỏ" : "Bản nháp"} · ${design.physical_size || "Studio"}`,
          String(design.design_id),
        ));
      }
      savedDesigns.disabled = false;
      savedDesigns.dataset.available = "true";
    } catch (error) {
      savedDesigns.replaceChildren(new Option("Không tải được danh sách thiết kế", ""));
      savedDesigns.disabled = true;
      savedDesigns.dataset.available = "false";
      showToast(`Không tải được thiết kế đã lưu: ${error.message}`, "error");
    }
    if (requestedDesignId && unsupportedProductId === null) {
      await openDesign(requestedDesignId, { initial: true });
    }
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

  window.addEventListener("pagehide", () => {
    canvas?.destroy();
    if (savedPngUrl) URL.revokeObjectURL(savedPngUrl);
    for (const url of localObjectUrls) URL.revokeObjectURL(url);
  }, { once: true });
}

export function mountStudioPage() {
  return startStudio().catch((error) => {
    $("#session-message").textContent = `Không thể khởi chạy Studio: ${error.message}`;
    showToast(error.message, "error");
  });
}
