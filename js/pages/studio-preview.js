import "../core/cart-options.js";
import { apiRequest } from "../core/api-client.js";
import { mergeBrowserCart } from "../product-detail/studio-handoff.js";
import { persistPreview } from "../studio/combo.js";
import { accessPreviewFiles } from "../studio/preview-files.js";
import { uploadStudioImage } from "../studio/images.js";

// Khóa phiên dùng chung với Studio để truyền cấu hình và dữ liệu xem trước.
const PREVIEW_KEY = "memoria_studio_preview_state";
const storePreview = (data) => sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(data));

const $ = (selector) => document.querySelector(selector);
const money = (value) => `${new Intl.NumberFormat("vi-VN").format(Number(value) || 0)} đ`;

// Dữ liệu xem trước lưu trong phiên trình duyệt. Nếu bản lưu cũ bị lỗi, trang có thể xử lý như khi chưa có bản xem trước.
function readPreview() {
  try {
    const value = JSON.parse(sessionStorage.getItem(PREVIEW_KEY) || "null");
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

// Tạo query quay lại đúng sản phẩm và đánh dấu luồng xuất phát từ preview.
function queryForStudio(data) {
  const params = new URLSearchParams(data?.query || {});
  params.set("productId", String(data.productId));
  params.set("fromPreview", "1");
  return params;
}

function frameLabel(frameId, backgroundColor) {
  if (backgroundColor) return `Màu nền · ${backgroundColor}`;
  return ({
    "classic-cream": "Cổ điển Kem",
    "christmas-red": "Đỏ Giáng sinh",
    "pine-snow": "Cây thông & Tuyết",
    "y2k-korea": "Y2K / Hàn Quốc",
    "retro-film": "Dải phim Retro",
    gingerbread: "Bánh quy Gừng",
    "pastel-floral": "Hoa nhí Pastel",
    "gold-party": "Tiệc Vàng Kim",
  }[frameId] || "Mẫu khung tùy chỉnh");
}

async function loadProductFromApi(productId) {
  if (!window.MemoriaProductApi?.detail) throw new Error("Chưa tải được API sản phẩm.");
  const product = await window.MemoriaProductApi.detail(productId);
  if (!product || Number(product.id) !== Number(productId)) throw new Error("Không tìm thấy sản phẩm trong danh mục.");
  return product;
}

// Khôi phục tùy chọn hợp lệ từ ngữ cảnh vào trang và tính phụ phí tương ứng.
function selectedProductOptions(product, query) {
  let entry = null;
  try {
    entry = JSON.parse(sessionStorage.getItem("memoria:customization-entry") || "null");
  } catch {
    entry = null;
  }
  const matches = entry?.product_id === product.id
    && entry.cart_item_id === (query.cart_item_id || null)
    && entry.guest_cart_item_id === (query.guest_cart_item_id || null)
    && ["cart", "upload", "product-detail"].includes(query.source);
  const chosen = matches ? entry.options || {} : {};
  const codes = window.MemoriaCartOptions.optionCodes(product, chosen);
  const labels = window.MemoriaCartOptions.optionLabels(product, codes);
  const surcharge = Object.values(codes).reduce((total, code) => {
    const option = (product.options || []).find((item) => item.code === code);
    return total + Number(option?.surcharge || 0);
  }, 0);
  return { codes, labels, surcharge, personalNote: matches ? entry.personal_note || "" : "" };
}

// Giữ payload để tiếp tục thêm giỏ sau khi người dùng đăng nhập.
function savePendingCartState(data, payload) {
  sessionStorage.setItem("memoria_studio_cart_pending", JSON.stringify({ data, payload, returnUrl: location.href }));
}

// Tải ảnh chỉ có trên máy trước khi lưu thiết kế và chuẩn bị tệp in cho dòng giỏ.
async function prepareCartDesign(product, data, progress) {
  if (data.localImageSlots?.length) {
    progress("Đang tải ảnh nguồn lên…");
    const session = await fetch("/api/auth/me", { credentials: "include", headers: { Accept: "application/json" } });
    if (session.status === 401) return { unauthorized: true };
    if (!session.ok) throw new Error("Chưa xác minh được phiên đăng nhập. Vui lòng thử lại.");
    await uploadLocalPreviewSources(data);
  }
  progress("Đang lưu thiết kế và chuẩn bị file in…");
  return persistPreview(product, data, true, storePreview);
}

// Tận dụng thiết kế đã lưu ở lần thử trước để tránh lưu thêm bản khi khôi phục thao tác giỏ.
async function addToRemoteCart(product, quantity, data, payload, progress) {
  const recovery = data.cartRecoveryDesign;
  const saved = recovery || await prepareCartDesign(product, data, progress);
  if (saved.unauthorized) return saved;

  // Trong luồng khôi phục, bỏ ID dòng giỏ cũ để tránh gửi cập nhật đến dòng không còn tồn tại.
  let cartItemId = recovery ? null : data.cartItemId || data.query?.cart_item_id;
  const browserId = data.query?.guest_cart_item_id;
  if (!recovery && !cartItemId && browserId) {
    const items = window.getCart();
    const targetIndex = items.findIndex((item) => item.cartItemId === browserId);
    if (targetIndex < 0) return { missingCartLine: true, saved };
    if (Number(items[targetIndex].productId) !== product.id) {
      throw new Error("Sản phẩm trong giỏ không khớp với bản xem trước.");
    }
    ({ cartItemId } = await mergeBrowserCart({ request: apiRequest, guestCartApi: window, targetIndex, quantity }));
    data.cartItemId = cartItemId;
    sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(data));
  }
  const cartUrl = cartItemId
    ? `/api/cart/items/${encodeURIComponent(cartItemId)}`
    : "/api/cart/items";
  const cartBody = cartItemId
    ? { ...saved, quantity }
    : { product_id: product.id, ...saved, quantity, options: payload.customization.options, personal_note: payload.customization.personalNote };
  progress("Đang cập nhật giỏ hàng…");
  const cartResponse = await fetch(cartUrl, { method: cartItemId ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(cartBody) });
  if (cartResponse.status === 401) return { unauthorized: true };
  const cartEnvelope = await cartResponse.json().catch(() => null);
  if (cartItemId && cartResponse.status === 404 && cartEnvelope?.error?.code === "CART_ITEM_NOT_FOUND") {
    return { missingCartLine: true, saved };
  }
  if (!cartResponse.ok) {
    throw Object.assign(new Error(cartEnvelope?.error?.message || "Không cập nhật được giỏ hàng."), { code: cartEnvelope?.error?.code });
  }
  if (cartEnvelope?.success !== true) throw new Error("API chưa xác nhận đã lưu thiết kế vào giỏ hàng.");
  return { success: true, cartItemId: cartEnvelope.data?.cart_item_id || cartItemId };
}

// Các ô chưa tải lên được đọc lại từ kho tệp cục bộ theo khóa của bản xem trước.
async function uploadLocalPreviewSources(data) {
  const pending = new Set((data.localImageSlots || []).map(Number));
  if (!pending.size) return data;
  const sources = data.sourceKey && await accessPreviewFiles(data.sourceKey);
  const uploads = [...pending].map(slot => {
    const blob = sources?.[slot];
    if (!blob || !blob.type.startsWith("image/")) {
      throw new Error("Thiếu ảnh nguồn trong phiên. Vui lòng quay lại Studio để bổ sung.");
    }
    const target = data.config?.source_images?.find((item) => Number(item.slot_index) === slot);
    if (!target) throw new Error("Ô ảnh không khớp bản xem trước. Vui lòng quay lại Studio.");
    return { slot, blob, target };
  });
  const results = await Promise.allSettled(uploads.map(async ({ slot, blob, target }) => {
    const fileInfo = await uploadStudioImage(blob);
    target.file_id = fileInfo.file_id;
    pending.delete(slot);
  }));
  data.localImageSlots = [...pending];
  storePreview(data);
  const failed = results.find(result => result.status === "rejected");
  if (failed) throw failed.reason;
  return data;
}

// Nạp dữ liệu sản phẩm/preview, dựng tóm tắt và kết nối các hành động trang.
async function init() {
  const successModal = $("#cart-success-modal");
  const successFlakes = $("#cart-success-flakes");
  if (successFlakes) {
    ["✦", "✧", "❄", "·", "✦", "❅", "✧", "·"].forEach((symbol, index) => {
      const flake = document.createElement("span");
      flake.className = "cart-success-modal__flake";
      flake.textContent = symbol;
      flake.style.left = `${10 + index * 11}%`;
      flake.style.animationDelay = `${index * 0.45}s`;
      flake.style.animationDuration = `${4.2 + (index % 3) * 0.7}s`;
      successFlakes.append(flake);
    });
  }
  $("#cart-success-close")?.addEventListener("click", () => successModal?.close());
  successModal?.addEventListener("click", (event) => { if (event.target === successModal) successModal.close(); });
  const data = readPreview();
  if (!data?.config) {
    $("#preview-empty").hidden = false;
    $("#preview-validation").hidden = false;
    $("#preview-validation").textContent = "Chưa có bản xem trước. Vui lòng quay lại Studio để tạo bản thiết kế.";
    return;
  }

  let product;
  try {
    product = await loadProductFromApi(data.productId);
  } catch (cause) {
    $("#preview-empty").hidden = false;
    $("#preview-validation").hidden = false;
    $("#preview-validation").textContent = cause.message || "Không thể tải thông tin sản phẩm. Vui lòng thử lại.";
    return;
  }
  const productName = product.name;
  const component = product.photoUploadGroups?.[0];
  const size = component?.physicalSize || product.filterAttributes?.sizes?.[0] || "—";
  const displaySize = String(size).replace(/^(\d+)\s*x\s*(\d+)\s*cm$/i, "$1 × $2 cm");
  const requiredPhotos = (product.photoUploadGroups || []).reduce((sum, group) => sum + (Number(group.count) || 0), 0);
  const slots = requiredPhotos || (Array.isArray(data.config.source_images) ? data.config.source_images.length : 0);
  const localSlots = new Set((data.localImageSlots || []).map((slot) => Number(slot)));
  const available = (data.config.source_images || []).filter((source) => Number.isSafeInteger(source.file_id) || localSlots.has(Number(source.slot_index))).length;
  const hasAppearance = true;
  const complete = slots > 0 && available >= slots;

  $("#preview-product-name").textContent = productName;
  $("#summary-product").textContent = productName;
  $("#summary-style").textContent = frameLabel(data.frameId, data.backgroundColor);
  $("#summary-size").textContent = displaySize;
  const query = data.query || {};
  let selectionError;
  let selectedOptions;
  try { selectedOptions = selectedProductOptions(product, query); }
  catch (error) {
    selectionError = error.message;
    selectedOptions = selectedProductOptions(product, {});
  }
  $("#summary-options").textContent = Object.values(selectedOptions.labels).join(", ") || "Không có";
  $("#preview-price").textContent = money(Number(product.price) + selectedOptions.surcharge);
  const layout = component?.layout || "single";
  $("#preview-size-badge").textContent = `TỶ LỆ ${layout === "strip-4" ? "1:4" : layout === "strip-3" ? "1:3" : ["grid", "grid-2"].includes(layout) ? "2:2" : "A5"} · ${displaySize}`;
  if (data.previewDataUrl || data.renderedImage) {
    $("#preview-rendered-image").src = data.previewDataUrl || data.renderedImage;
    $("#preview-rendered-image").hidden = false;
  } else $("#preview-empty").hidden = false;
  if (!complete) {
    $("#preview-validation").hidden = false;
    $("#preview-validation").textContent = !hasAppearance
      ? "Hãy chọn Mẫu khung hoặc Màu nền trước khi thêm vào giỏ."
      : `Thiếu ảnh: đã có ${available}/${slots} ảnh. Hãy quay lại Studio để bổ sung trước khi đặt in.`;
  }
  if (selectionError) {
    $("#preview-validation").hidden = false;
    $("#preview-validation").textContent = `${selectionError} Hãy chọn lại tùy chọn ở trang sản phẩm hoặc giỏ hàng.`;
  }

  // Khôi phục số lượng bản in và cập nhật tổng tiền/giá bản in thêm.
  const copyPrice = product.additionalCopyUnitPrice;
  let quantity = Number(data.quantity || sessionStorage.getItem("memoria_studio_preview_quantity") || 1);
  quantity = Number.isSafeInteger(quantity) && quantity > 0 ? Math.min(quantity, 99) : 1;
  const quantityOutput = $("#quantity-value");
  const quantityNote = $("#print-copies-note");
  const priceBreakdown = $("#preview-copy-price");
  const decrease = $("#quantity-decrease");
  const increase = $("#quantity-increase");
  const updateQuantity = () => {
    quantityOutput.value = String(quantity);
    quantityNote.textContent = quantity === 1
      ? "In 1 bản theo mẫu đang xem."
      : `In ${quantity} bản giống mẫu đang xem.`;
    const surcharge = selectedOptions.surcharge;
    $("#preview-price").textContent = money(window.MemoriaProductApi.printLineTotal(product.price, copyPrice, quantity, surcharge));
    priceBreakdown.hidden = copyPrice == null;
    if (copyPrice != null) {
      const first = money(Number(product.price) + surcharge);
      const next = money(Number(copyPrice) + surcharge);
      priceBreakdown.textContent = quantity === 1
        ? `Bản đầu ${first} · Bản in thêm ${next}/bản`
        : `Bản đầu ${first} + ${quantity - 1} bản thêm × ${next}`;
    }
    decrease.disabled = quantity === 1;
    increase.disabled = quantity === 99;
  };
  updateQuantity();
  function changeQuantity(change) {
    quantity = Math.min(99, Math.max(1, quantity + change));
    sessionStorage.setItem("memoria_studio_preview_quantity", String(quantity));
    updateQuantity();
  }
  decrease.addEventListener("click", () => changeQuantity(-1));
  increase.addEventListener("click", () => changeQuantity(1));

  // Xác định hành vi nút theo việc tạo dòng mới hay cập nhật dòng giỏ hiện tại.
  const updatingCart = Boolean(data.cartItemId || query.cart_item_id || query.guest_cart_item_id);
  $("#cart-success-new-design").addEventListener("click", () => {
    const fromPhotobooth = query.flow === "photobooth";
    sessionStorage.removeItem("memoria_studio_preview_quantity");
    sessionStorage.removeItem("memoria:customization-entry");
    if (fromPhotobooth) sessionStorage.removeItem("memoria_photobooth_captures");
    const id = encodeURIComponent(product.id);
    location.assign(fromPhotobooth ? `studio-select.html?productId=${id}` : `product-detail.html?id=${id}`);
  });

  const confirmed = $("#preview-confirm-checkbox");
  const addButton = $("#add-to-cart-button");
  const idleLabel = () => data.cartRecoveryDesign ? "Thêm lại vào giỏ" : updatingCart ? "Cập nhật vào giỏ" : "Thêm vào giỏ";
  const explainMissingLine = () => {
    const notice = $("#preview-validation");
    notice.hidden = false;
    notice.textContent = "Dòng cũ không còn trong giỏ. Thiết kế đã được giữ lại. Nếu vẫn muốn đặt in, hãy chọn Thêm lại vào giỏ.";
  };
  addButton.textContent = idleLabel();
  if (data.cartRecoveryDesign && !selectionError) explainMissingLine();
  let adding = false;
  let completed = false;
  const progressNote = $("#preview-cart-progress");
  const setProgress = (message = "") => {
    progressNote.hidden = !message;
    progressNote.textContent = message;
  };
  const updateActionState = () => { addButton.disabled = Boolean(selectionError) || adding || completed || available === 0 || !confirmed.checked; };
  confirmed.addEventListener("change", updateActionState);
  updateActionState();

  $("#back-to-studio-button").addEventListener("click", () => {
    location.assign(`studio.html?${queryForStudio(data).toString()}`);
  });
  // Lưu bản nháp không gắn file in; nếu cần thì chuyển người dùng sang đăng nhập.
  $("#save-draft-preview-button").addEventListener("click", async () => {
    const next = location.href;
    const login = () => location.assign(`login.html?next=${encodeURIComponent(next)}`);
    if (document.querySelector("[data-account-entry]")?.hidden !== false) return login();
    try {
      await uploadLocalPreviewSources(data);
      const result = await persistPreview(product, data, false, storePreview);
      if (result.unauthorized) return login();
      $("#preview-validation").hidden = false;
      $("#preview-validation").textContent = "Đã lưu bản nháp thành công.";
    } catch (error) {
      if (error.status === 401) return login();
      $("#preview-validation").hidden = false;
      $("#preview-validation").textContent = error.status === 401
        ? "Đăng nhập để lưu bản nháp."
        : "Không thể lưu bản nháp: " + error.message;
    }
  });

  // Xác nhận thiết kế, xử lý xác thực/lỗi dòng giỏ và hiển thị kết quả thành công.
  addButton.addEventListener("click", async () => {
    if (addButton.disabled) return;
    adding = true;
    data.quantity = quantity;
    updateActionState();
    decrease.disabled = increase.disabled = true;
    addButton.textContent = "Đang lưu…";
    addButton.setAttribute("aria-busy", "true");
    setProgress("Đang chuẩn bị thiết kế…");
    let success = false;
    try {
      const payload = { customization: {
        options: selectedOptions.codes,
        personalNote: selectedOptions.personalNote,
      } };
      const remote = await addToRemoteCart(product, quantity, data, payload, setProgress);
      if (remote.unauthorized) {
        savePendingCartState(data, { ...payload, quantity });
        sessionStorage.setItem("memoria_studio_auth_return", location.href);
        location.assign(`login.html?next=${encodeURIComponent(location.href)}`);
        return;
      }
      if (remote.missingCartLine) {
        data.cartRecoveryDesign = remote.saved;
        storePreview(data);
        explainMissingLine();
        return;
      }
      success = remote.success === true;
    } catch (error) {
      $("#preview-validation").textContent = error.code === "DESIGN_VERSION_CONFLICT"
        ? "Thiết kế đã có bản nháp mới hơn. Thay đổi hiện tại vẫn ở bản xem trước."
        : error.message || "Không thể cập nhật giỏ. Vui lòng thử lại.";
      success = false;
    } finally {
      adding = false;
      completed = success;
      addButton.removeAttribute("aria-busy");
      addButton.textContent = idleLabel();
      setProgress();
      updateQuantity();
      updateActionState();
    }
    if (!success) {
      updateActionState();
      $("#preview-validation").hidden = false;
      $("#preview-validation").textContent ||= "Không thể thêm vào giỏ lúc này. Vui lòng thử lại.";
      return;
    }
    const previewImage = data.previewDataUrl || data.renderedImage || "";
    $("#cart-success-thumbnail").src = previewImage;
    $("#cart-success-product").textContent = product.name;
    $("#cart-success-style").textContent = frameLabel(data.frameId, data.backgroundColor);
    if (updatingCart && !data.cartRecoveryDesign) $("#cart-success-title").textContent = "Đã cập nhật giỏ hàng";
    $("#cart-success-quantity").textContent = `${quantity} bản in`;
    const readiness = $("#cart-success-readiness");
    readiness.hidden = complete;
    if (!complete) readiness.textContent = `Còn thiếu ${slots - available} ảnh. Bạn có thể bổ sung trong giỏ trước khi thanh toán.`;
    if (successModal?.showModal) successModal.showModal();
    else $("#preview-success").hidden = false;
    sessionStorage.removeItem(PREVIEW_KEY);
    const keys = [data.exportKey, data.sourceKey, ...(data.components || []).map((item) => item.exportKey)];
    await Promise.all(keys.filter(Boolean).map((key) => accessPreviewFiles(key, null).catch(() => {})));
  });
}

// Khởi tạo sau khi DOM sẵn sàng; export init/readPreview phục vụ kiểm tra module.
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
else init();

export { init, readPreview };
