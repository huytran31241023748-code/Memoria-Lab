import { apiRequest } from "../core/api-client.js";
import { createStudioHistory } from "./history.js";
import { mountStudioCanvas } from "./canvas.js";
import { uploadStudioImage } from "./images.js";
import { editStudioText } from "./text.js";
import { setStudioBackground } from "./background.js";
import { editStudioLayers } from "./layers.js";
import { loadStudioDesign, loadStudioDesigns, saveStudioDesign } from "./persistence.js";
import { exportStudioPng } from "./export.js";
import { createStudioState, STUDIO_PRODUCTS } from "./state.js";
import { addStudioSticker } from "./stickers.js";
import { STUDIO_STICKERS } from "./sticker-catalog.js";

const $ = (selector) => document.querySelector(selector);
const MAX_SOURCE_BYTES = 10_000_000;
const PRODUCT_ID = 1;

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
    "#layer-forward-button", "#layer-back-button", "#delete-layer-button", "#frame-style",
  ]) {
    const control = $(selector);
    if (control) control.disabled = isBusy;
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

function updateQuery(designId) {
  const url = new URL(location.href);
  url.searchParams.set("designId", String(designId));
  history.replaceState(null, "", url);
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
    showToast("Ảnh vượt quá giới hạn 10 MB.", "error");
    return;
  }
  showToast(error.message || "Có lỗi mạng hoặc API. Vui lòng thử lại.", "error");
}

async function startStudio() {
  await new Promise((resolve) => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", resolve, { once: true });
    else resolve();
  });

  const product = STUDIO_PRODUCTS[PRODUCT_ID];
  const state = createStudioState({ productId: PRODUCT_ID });
  const params = new URLSearchParams(location.search);
  const requestedDesignId = params.get("designId");
  let canvas;
  let historyStack;
  let restoringHistory = false;
  let savedPng = null;
  let savedPngUrl = null;
  const localOnlySlots = new Set();
  const localObjectUrls = new Set();
  let isAuthenticated = false;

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

  $("#canvas-title").textContent = "Photostrip 1×3 · 5×15 cm";
  $("#canvas-size").textContent = "Mẫu đơn giản sẵn sàng chỉnh sửa.";
  $("#canvas-dimensions").textContent = `${product.width} × ${product.height} px`;
  $("#session-message").textContent = "Đang mở mẫu Photostrip 1×3…";
  const stickerPicker = $("#sticker-picker");
  stickerPicker.replaceChildren();
  for (const sticker of STUDIO_STICKERS) {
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
  $("#session-message").textContent = "Mẫu Photostrip 1×3 đã sẵn sàng. Chọn ô ảnh, thêm chữ hoặc sticker để bắt đầu.";
  drawSlots(state, canvas);
  drawLayerList(canvas, state);
  updateHistoryButtons(historyStack);

  function handleError(error) {
    setStatusFromError(error);
  }

  async function persist() {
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
    const config = canvas.getConfig();
    const design = await saveStudioDesign(state, config);
    state.designId = design.design_id;
    state.versionId = design.version_id;
    state.versionNo = design.version_no;
    state.templateId = design.template_id;
    state.config = config;
    state.dirty = false;
    updateQuery(design.design_id);
    showToast(`Lưu thành công · design_id ${design.design_id} · version_no ${design.version_no}.`, "success");
    return design;
  }

  async function saveDesign() {
    if (document.body.classList.contains("studio-is-busy")) return;
    setBusy(true);
    showToast("Đang lưu thiết kế…");
    try { await persist(); }
    catch (error) { handleError(error); }
    finally { setBusy(false); updateHistoryButtons(historyStack); }
  }

  async function downloadPng() {
    if (document.body.classList.contains("studio-is-busy")) return;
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

  $("#save-draft-button").addEventListener("click", saveDesign);
  $("#save-design-bottom-button").addEventListener("click", saveDesign);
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
      if (design.product_id !== PRODUCT_ID) {
        throw new Error("Thiết kế này không thuộc mẫu Photostrip 1×3 đang hỗ trợ.");
      }
      localOnlySlots.clear();
      canvas.clearLocalImages();
      Object.assign(state, {
        designId: design.design_id,
        versionId: design.version_id,
        versionNo: design.version_no,
        templateId: design.template_id,
        config: design.canvas_config,
      });
      await canvas.render(state.config);
      state.config = canvas.getConfig();
      let background;
      try { background = JSON.parse(state.config.background.value); }
      catch { background = { color: state.config.background.value }; }
      $("#frame-style").value = background.frame_style || "classic";
      document.querySelectorAll(".color-swatch").forEach((swatch) => {
        swatch.classList.toggle("is-selected", swatch.dataset.color === background.color);
      });
      state.dirty = false;
      historyStack = createStudioHistory(captureSnapshot());
      drawSlots(state, canvas);
      drawLayerList(canvas, state);
      updateHistoryButtons(historyStack);
      updateQuery(design.design_id);
      $("#saved-designs").value = String(design.design_id);
      showToast(`Đã mở thiết kế ${design.design_id}, phiên bản v${design.version_no}.`, "success");
  }

  async function openDesign(designId) {
    const design = await loadStudioDesign(designId);
    await restoreDesign(design);
  }

  $("#saved-designs").addEventListener("change", async (event) => {
    const designId = event.target.value;
    if (!designId) return;
    if (document.body.classList.contains("studio-is-busy")) return;
    setBusy(true);
    showToast("Đang mở thiết kế đã lưu…");
    try { await openDesign(designId); }
    catch (error) { handleError(error); }
    finally { setBusy(false); updateHistoryButtons(historyStack); }
  });

  const designLoad = authCheck.then(async (authenticated) => {
    if (!authenticated) {
      if (requestedDesignId) throw new Error("Đăng nhập để mở thiết kế đã lưu.");
      return;
    }
    const savedDesigns = $("#saved-designs");
    try {
      const designs = await loadStudioDesigns();
      savedDesigns.replaceChildren(new Option("Chọn thiết kế đã lưu…", ""));
      for (const design of designs) {
        savedDesigns.add(new Option(
          `#${design.design_id} · v${design.version_no} · ${design.physical_size || "Studio"}`,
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
    if (requestedDesignId) await openDesign(requestedDesignId);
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
