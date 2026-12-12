import "../core/cart-options.js";
import { apiRequest } from "../core/api-client.js";
import { mergeBrowserCart } from "../product-detail/studio-handoff.js";
import { finalizeStudioExport } from "../studio/persistence.js";
import { accessPreviewFiles } from "../studio/preview-files.js";
import { uploadStudioImage } from "../studio/images.js";

const PREVIEW_KEY = "memoria_studio_preview_state";

const $ = (selector) => document.querySelector(selector);
const money = (value) => `${new Intl.NumberFormat("vi-VN").format(Number(value) || 0)} đ`;

function readPreview() {
  try {
    const value = JSON.parse(sessionStorage.getItem(PREVIEW_KEY) || "null");
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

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

function productFromState(data) {
  const products = Array.isArray(window.products) ? window.products : [];
  return products.find((item) => Number(item.id) === Number(data?.productId)) || {
    id: Number(data?.productId), name: data?.product?.name || `Sản phẩm SP${data?.productId}`,
    price: ({ 1: 89000, 2: 99000, 3: 129000, 5: 69000 })[Number(data?.productId)] || 0,
    filterAttributes: { sizes: ["—"] },
  };
}

function savePendingCartState(data, payload) {
  sessionStorage.setItem("memoria_studio_cart_pending", JSON.stringify({ data, payload, returnUrl: location.href }));
}

async function addToRemoteCart(product, quantity, data, payload) {
  const authResponse = await fetch("/api/auth/me", { credentials: "include", headers: { Accept: "application/json" } });
  if (authResponse.status === 401) return { unauthorized: true };
  if (!authResponse.ok) throw new Error(`AUTH_${authResponse.status}`);

  await uploadLocalPreviewSources(data);
  const saved = await persistPreview(product, data, true);
  if (saved.unauthorized) return saved;

  let cartItemId = data.cartItemId || data.query?.cart_item_id;
  const browserId = data.query?.guest_cart_item_id;
  if (!cartItemId && browserId) {
    const items = window.getCart();
    const targetIndex = items.findIndex((item) => item.cartItemId === browserId);
    if (targetIndex < 0 || Number(items[targetIndex].productId) !== product.id) {
      throw new Error("Không tìm thấy dòng giỏ khách cần cập nhật.");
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
  const cartResponse = await fetch(cartUrl, { method: cartItemId ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(cartBody) });
  if (cartResponse.status === 401) return { unauthorized: true };
  if (!cartResponse.ok) throw new Error(`CART_${cartResponse.status}`);
  const cartEnvelope = await cartResponse.json().catch(() => null);
  if (cartEnvelope?.success !== true) throw new Error("API chưa xác nhận đã lưu thiết kế vào giỏ hàng.");
  return { success: true, cartItemId: cartEnvelope.data?.cart_item_id || cartItemId };
}

async function saveDraftRemote(product, data, comboGroupId = null) {
  const authResponse = await fetch("/api/auth/me", { credentials: "include", headers: { Accept: "application/json" } });
  if (authResponse.status === 401) return { unauthorized: true };
  if (!authResponse.ok) throw new Error("AUTH_" + authResponse.status);
  const designId = Number(data.designId);
  const hasDesign = Number.isSafeInteger(designId) && designId > 0;
  const response = await fetch(hasDesign ? "/api/designs/" + designId : "/api/designs", {
    method: hasDesign ? "PUT" : "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      ...(hasDesign ? { version_id: Number(data.versionId) } : { product_id: product.id, ...(comboGroupId ? { combo_group_id: comboGroupId } : {}) }),
      ...(Number.isSafeInteger(data.templateId) ? { template_id: data.templateId } : { template_code: data.templateCode || data.product?.templateCode }),
      canvas_config_json: data.config,
      preview_file_id: null,
      print_file_id: null,
    }),
  });
  if (response.status === 401) return { unauthorized: true };
  if (!response.ok) throw new Error("DESIGN_" + response.status);
  const envelope = await response.json();
  const result = envelope?.success === true ? envelope.data : null;
  if (!Number.isSafeInteger(result?.design_id) || !Number.isSafeInteger(result?.version_id)) {
    throw new Error("API chưa xác nhận lưu bản nháp.");
  }
  data.designId = result.design_id;
  data.versionId = result.version_id;
  return result;
}

async function persistPreview(product, data, finalize) {
  const combo = product.id === 8;
  const drafts = combo ? data.components : [data];
  if (!drafts?.length) throw new Error("Vui lòng tạo lại bản xem trước.");
  let comboGroupId = data.comboGroupId;
  const components = [];
  for (const [index, draft] of drafts.entries()) {
    if (combo) {
      draft.config.source_images.forEach((image, slot) => {
        image.file_id = data.config.source_images.find((source) => source.slot_index === draft.slots[slot]).file_id;
      });
      if (!draft.config.source_images.some((image) => image.file_id)) continue;
    }
    const design = await saveDraftRemote(product, draft, comboGroupId);
    if (design.unauthorized) return design;
    comboGroupId = design.combo_group_id ?? comboGroupId;
    if (combo) data.comboGroupId = comboGroupId;
    sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(data));
    if (finalize && draft.config.source_images.every((slot) => Number.isSafeInteger(slot.file_id))) {
      const files = draft.exportKey && await accessPreviewFiles(draft.exportKey);
      if (!files && (!combo || data.config.source_images.every((slot) => slot.file_id))) {
        throw new Error("Thiếu file thành phẩm. Vui lòng quay lại Studio và tạo lại bản xem trước.");
      }
      if (files) await finalizeStudioExport({ designId: design.design_id }, design.version_id, files);
    }
    components.push({ component_no: index + 1, design_id: design.design_id, version_id: design.version_id });
  }
  if (combo && !components.length) throw new Error("Hãy thêm ảnh trước khi lưu combo.");
  if (combo) return { combo_group_id: comboGroupId, components };
  const [{ design_id, version_id }] = components;
  return { design_id, version_id };
}

async function uploadLocalPreviewSources(data) {
  const pending = new Set((data.localImageSlots || []).map(Number));
  if (!pending.size) return data;
  const sources = data.sourceKey && await accessPreviewFiles(data.sourceKey);
  for (const slot of pending) {
    const blob = sources?.[slot];
    if (!blob || !blob.type.startsWith("image/")) {
      throw new Error("Thiếu ảnh nguồn trong phiên. Vui lòng quay lại Studio để bổ sung.");
    }
    const fileInfo = await uploadStudioImage(blob);
    const target = data.config?.source_images?.find((item) => Number(item.slot_index) === slot);
    if (target) target.file_id = fileInfo.file_id;
    pending.delete(slot);
  }
  data.localImageSlots = [...pending];
  return data;
}

function init() {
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

  const product = productFromState(data);
  const productName = product.name;
  const size = product.filterAttributes?.sizes?.[0] || data.product?.physicalSize || "—";
  const displaySize = Number(data.productId) === 3 || data.product?.orientation === "landscape"
    ? `${size} (Nằm ngang)`
    : size;
  const slots = Array.isArray(data.config.source_images) ? data.config.source_images.length : Number(data.product?.slots || 0);
  const localSlots = new Set((data.localImageSlots || []).map((slot) => Number(slot)));
  const available = (data.config.source_images || []).filter((source) => Number.isSafeInteger(source.file_id) || localSlots.has(Number(source.slot_index))).length;
  const hasAppearance = true;
  const complete = slots > 0 && available >= slots;

  $("#preview-product-name").textContent = productName;
  $("#summary-product").textContent = productName;
  $("#summary-style").textContent = frameLabel(data.frameId, data.backgroundColor);
  $("#summary-size").textContent = displaySize;
  $("#preview-price").textContent = money(product.price);
  const layout = product.photoUploadGroups?.[0]?.layout || product.layout || "single";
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

  const unitPrice = Number(product.price) || 0;
  let quantity = Number(data.quantity || sessionStorage.getItem("memoria_studio_preview_quantity") || 1);
  quantity = Number.isSafeInteger(quantity) && quantity > 0 ? Math.min(quantity, 99) : 1;
  const updateQuantity = () => { $("#quantity-value").value = quantity; $("#quantity-value").textContent = String(quantity); $("#preview-price").textContent = money(unitPrice * quantity); };
  updateQuantity();
  $("#quantity-decrease").addEventListener("click", () => { quantity = Math.max(1, quantity - 1); sessionStorage.setItem("memoria_studio_preview_quantity", String(quantity)); updateQuantity(); });
  $("#quantity-increase").addEventListener("click", () => { quantity = Math.min(99, quantity + 1); sessionStorage.setItem("memoria_studio_preview_quantity", String(quantity)); updateQuantity(); });

  const confirmed = $("#preview-confirm-checkbox");
  const addButton = $("#add-to-cart-button");
  const updateActionState = () => { addButton.disabled = available === 0 || !confirmed.checked; };
  confirmed.addEventListener("change", updateActionState);

  $("#back-to-studio-button").addEventListener("click", () => {
    location.assign(`studio.html?${queryForStudio(data).toString()}`);
  });
  $("#save-draft-preview-button").addEventListener("click", async () => {
    const next = location.href;
    const login = () => location.assign(`login.html?next=${encodeURIComponent(next)}`);
    if (document.querySelector("[data-account-entry]")?.hidden !== false) return login();
    try {
      await uploadLocalPreviewSources(data);
      const result = await persistPreview(product, data, false);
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

  addButton.addEventListener("click", async () => {
    if (addButton.disabled) return;
    let entry;
    try { entry = JSON.parse(sessionStorage.getItem("memoria:customization-entry") || "null"); }
    catch { entry = null; }
    const query = data.query || {};
    const matchesEntry = entry?.product_id === product.id
      && entry.cart_item_id === (query.cart_item_id || null)
      && entry.guest_cart_item_id === (query.guest_cart_item_id || null)
      && ["upload", "product-detail"].includes(query.source);
    addButton.disabled = true;
    let success = false;
    try {
      const payload = { customization: {
        options: matchesEntry ? window.MemoriaCartOptions.optionCodes(product, entry.options) : {},
        personalNote: matchesEntry ? entry.personal_note : "",
      } };
      const remote = await addToRemoteCart(product, quantity, data, payload);
      if (remote.unauthorized) {
        savePendingCartState(data, { ...payload, quantity });
        sessionStorage.setItem("memoria_studio_auth_return", location.href);
        location.assign(`login.html?next=${encodeURIComponent(location.href)}`);
        return;
      }
      success = remote.success === true;
    } catch (error) {
      $("#preview-validation").textContent = "Không thể thêm vào giỏ. Vui lòng kiểm tra thiết kế hoặc thử lại.";
      success = false;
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
    $("#cart-success-quantity").textContent = `Số lượng · ${quantity}`;
    if (successModal?.showModal) successModal.showModal();
    addButton.disabled = true;
    sessionStorage.removeItem(PREVIEW_KEY);
    const keys = [data.exportKey, data.sourceKey, ...(data.components || []).map((item) => item.exportKey)];
    await Promise.all(keys.filter(Boolean).map((key) => accessPreviewFiles(key, null).catch(() => {})));
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
else init();

export { init, readPreview };
