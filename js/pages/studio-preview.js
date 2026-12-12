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

function localCartFallback(product, quantity, customization, thumbnailDataUrl = "") {
  try {
    if (typeof window.addToCart === "function" && window.addToCart(product.id, quantity, customization) === true) return true;
    const key = "memoria_cart";
    const cart = JSON.parse(localStorage.getItem(key) || "[]");
    const options = customization.options || {};
    const cartItemId = JSON.stringify([String(product.id), options, customization.personalNote || ""]);
    const existing = cart.find((item) => item.cartItemId === cartItemId);
    if (existing) existing.quantity = Number(existing.quantity || 0) + quantity;
    else cart.push({ cartItemId, productId: product.id, name: product.name, price: Number(product.price), image: thumbnailDataUrl || product.image, quantity, options, personalNote: customization.personalNote || "" });
    localStorage.setItem(key, JSON.stringify(cart));
    window.dispatchEvent(new CustomEvent("cartUpdated", { detail: { cart } }));
    return true;
  } catch (error) {
    console.error("Memoria Lab: không thể lưu giỏ hàng cục bộ.", error);
    return false;
  }
}

function createCartThumbnail(source) {
  return new Promise((resolve) => {
    if (!source || typeof Image === "undefined") return resolve("");
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 480 / Math.max(image.naturalWidth || 1, image.naturalHeight || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((image.naturalWidth || 1) * scale));
      canvas.height = Math.max(1, Math.round((image.naturalHeight || 1) * scale));
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      try { resolve(canvas.toDataURL("image/jpeg", 0.75)); } catch { resolve(""); }
    };
    image.onerror = () => resolve("");
    image.src = source;
  });
}

function saveCartSafely(key, cart) {
  try {
    localStorage.setItem(key, JSON.stringify(cart));
    return true;
  } catch (error) {
    if (error?.name !== "QuotaExceededError") return false;
    const compactCart = cart.map((item) => ({
      ...item,
      image: typeof item.image === "string" && item.image.startsWith("data:image/") ? "" : item.image,
    }));
    try {
      localStorage.setItem(key, JSON.stringify(compactCart));
      return true;
    } catch {
      try { localStorage.removeItem(key); localStorage.setItem(key, JSON.stringify(compactCart.slice(-10))); return true; } catch { return false; }
    }
  }
}

function applyCartThumbnail(product, customization, thumbnailDataUrl) {
  if (!thumbnailDataUrl || typeof window.getCart !== "function" || typeof window.saveCart !== "function") return;
  const cart = window.getCart();
  const item = [...cart].reverse().find((entry) =>
    String(entry.productId) === String(product.id)
    && JSON.stringify(entry.options || {}) === JSON.stringify(customization.options || {})
    && String(entry.personalNote || "") === String(customization.personalNote || ""),
  );
  if (!item) return;
  item.image = thumbnailDataUrl;
  if (window.saveCart(cart)) window.dispatchEvent(new CustomEvent("cartUpdated", { detail: { cart } }));
}

async function localCartFallbackSafe(product, quantity, customization, thumbnailDataUrl) {
  try {
    if (typeof window.addToCart === "function" && window.addToCart(product.id, quantity, customization) === true) {
      applyCartThumbnail(product, customization, thumbnailDataUrl);
      return true;
    }
    const key = "memoria_cart";
    const cart = JSON.parse(localStorage.getItem(key) || "[]");
    const options = customization.options || {};
    const cartItemId = JSON.stringify([String(product.id), options, customization.personalNote || ""]);
    const existing = cart.find((item) => item.cartItemId === cartItemId);
    if (existing) existing.quantity = Number(existing.quantity || 0) + quantity;
    else cart.push({ cartItemId, productId: product.id, name: product.name, price: Number(product.price), image: thumbnailDataUrl || product.image || "", quantity, options, personalNote: customization.personalNote || "" });
    if (!saveCartSafely(key, cart)) return false;
    window.dispatchEvent(new CustomEvent("cartUpdated", { detail: { cart } }));
    return true;
  } catch (error) {
    console.error("Memoria Lab: không thể lưu giỏ hàng cục bộ.", error);
    return false;
  }
}

async function addToRemoteCart(product, quantity, data, payload) {
  const authResponse = await fetch("/api/auth/me", { credentials: "include", headers: { Accept: "application/json" } });
  if (authResponse.status === 401) return { unauthorized: true };
  if (!authResponse.ok) throw new Error(`AUTH_${authResponse.status}`);

  const designResponse = await fetch("/api/designs", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload.design) });
  if (designResponse.status === 401) return { unauthorized: true };
  if (!designResponse.ok) throw new Error(`DESIGN_${designResponse.status}`);
  const designEnvelope = await designResponse.json();
  const design = designEnvelope?.success === true ? designEnvelope.data : null;
  if (!Number.isSafeInteger(design?.design_id) || !Number.isSafeInteger(design?.version_id)) {
    throw new Error("API không trả về design_id/version_id hợp lệ cho bản thiết kế.");
  }

  const cartItemId = data.cartItemId || data.query?.cart_item_id || data.query?.cartItemId;
  const cartUrl = cartItemId
    ? `/api/cart/items/${encodeURIComponent(cartItemId)}`
    : "/api/cart/items";
  const cartBody = cartItemId
    ? { design_id: design.design_id, version_id: design.version_id, quantity }
    : { product_id: product.id, design_id: design.design_id, version_id: design.version_id, quantity, options: payload.customization.options, personal_note: payload.customization.personalNote };
  const cartResponse = await fetch(cartUrl, { method: cartItemId ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(cartBody) });
  if (cartResponse.status === 401) return { unauthorized: true };
  if (!cartResponse.ok) throw new Error(`CART_${cartResponse.status}`);
  const cartEnvelope = await cartResponse.json().catch(() => null);
  if (cartEnvelope?.success !== true) throw new Error("API chưa xác nhận đã lưu thiết kế vào giỏ hàng.");
  return { success: true, designId: design.design_id, versionId: design.version_id, cartItemId: cartEnvelope.data?.cart_item_id || cartItemId };
}

async function saveDraftRemote(product, data) {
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
      product_id: product.id,
      ...(hasDesign ? { version_id: Number(data.versionId) } : {}),
      template_code: data.product?.templateCode || "TPL-BASIC",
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
  return result;
}

async function uploadLocalPreviewSources(data) {
  const pending = new Set((data.localImageSlots || []).map(Number));
  if (!pending.size) return data;
  let captures = null;
  try { captures = JSON.parse(sessionStorage.getItem("memoria_photobooth_captures") || "null"); } catch { captures = null; }
  const photos = Array.isArray(captures?.photos) ? captures.photos : [];
  for (const slot of pending) {
    const source = photos[slot - 1];
    if (typeof source !== "string" || !/^data:image\//.test(source)) continue;
    const blob = await fetch(source).then((response) => response.blob());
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
  const updateActionState = () => { addButton.disabled = !complete || !confirmed.checked; };
  confirmed.addEventListener("change", updateActionState);

  $("#back-to-studio-button").addEventListener("click", () => {
    location.assign(`studio.html?${queryForStudio(data).toString()}`);
  });
  $("#save-draft-preview-button").addEventListener("click", () => {
    const next = `studio.html?${queryForStudio(data).toString()}`;
    const accountVisible = document.querySelector("[data-account-entry]")?.hidden === false;
    if (!accountVisible) {
      sessionStorage.setItem("memoria_studio_auth_return", next);
      location.assign(`login.html?next=${encodeURIComponent(next)}`);
      return;
    }
    $("#preview-validation").hidden = false;
    $("#preview-validation").textContent = "Bản nháp đã được giữ nguyên trong phiên. Bạn có thể tiếp tục chỉnh sửa hoặc đồng bộ tài khoản.";
  });
  $("#save-draft-preview-button").addEventListener("click", async () => {
    const next = "studio.html?" + queryForStudio(data).toString();
    if (document.querySelector("[data-account-entry]")?.hidden !== false) return;
    try {
      await uploadLocalPreviewSources(data);
      const result = await saveDraftRemote(product, data);
      if (result.unauthorized) throw Object.assign(new Error("AUTH_REQUIRED"), { status: 401 });
      data.designId = result.design_id;
      data.versionId = result.version_id;
      sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(data));
      $("#preview-validation").hidden = false;
      $("#preview-validation").textContent = "Đã lưu bản nháp thành công.";
    } catch (error) {
      $("#preview-validation").hidden = false;
      $("#preview-validation").textContent = error.status === 401
        ? "Đăng nhập để lưu bản nháp."
        : "Không thể lưu bản nháp: " + error.message;
    }
  });

  addButton.addEventListener("click", async () => {
    if (addButton.disabled) return;
    const customization = {
      options: data.frameId
        ? { "Mẫu khung": frameLabel(data.frameId, "") }
        : data.backgroundColor
          ? { "Màu nền": data.backgroundColor }
          : {},
      personalNote: "",
    };
    const appearanceMode = data.backgroundColor ? "color" : "frame";
    const templateCode = data.frameId ? `TPL-${String(data.frameId).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toUpperCase()}` : "TPL-BASIC";
    const payload = {
      customization,
      design: {
        product_id: product.id,
        template_id: Number(data.templateId) || undefined,
        template_code: Number(data.templateId) ? undefined : templateCode,
        canvas_config_json: data.config,
        preview_file_id: null,
        print_file_id: null,
      },
    };
    let success = false;
    try {
      await uploadLocalPreviewSources(data);
      const remote = await addToRemoteCart(product, quantity, data, payload);
      if (remote.unauthorized) {
        savePendingCartState(data, { ...payload, quantity });
        sessionStorage.setItem("memoria_studio_auth_return", location.href);
        location.assign(`login.html?next=${encodeURIComponent(location.href)}`);
        return;
      }
      success = remote.success === true;
    } catch (error) {
      console.error("[studio-preview] add-to-cart failed:", error);
      success = false;
    }
    if (!success) {
      $("#preview-validation").hidden = false;
      $("#preview-validation").textContent = "Không thể thêm vào giỏ lúc này. Vui lòng thử lại.";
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
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
else init();

export { init, readPreview };
