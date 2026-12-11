import { isStudioUploadSource } from "../studio/state.js";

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

function isFixedLayout(data) {
  return Boolean(data?.fixedLayout) || [4, 6, 7, 8].includes(Number(data?.productId));
}

function productFromState(data) {
  const products = Array.isArray(window.products) ? window.products : [];
  const productId = Number(data?.productId);
  return products.find((item) => Number(item.id) === productId) || {
    id: productId, name: data?.product?.name || `Sản phẩm SP${data?.productId}`,
    price: ({ 1: 89000, 2: 99000, 3: 129000, 4: 159000, 5: 69000, 6: 149000, 7: 119000, 8: 249000 })[productId] || 0,
    filterAttributes: { sizes: productId === 8 ? ["5 × 15 cm", "10 × 15 cm"] : productId === 7 ? ["5 × 15 cm"] : ["—"] },
    componentSlots: productId === 8 ? [
      { label: "Dải ảnh", start: 1, count: 3 },
      { label: "Ảnh trong khung", start: 4, count: 1 },
    ] : [],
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
  if (authResponse.status === 404 || authResponse.status === 405 || authResponse.status === 501) return { fallback: true };
  if (!authResponse.ok) throw new Error(`AUTH_${authResponse.status}`);

  const designResponse = await fetch("/api/designs", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload.design) });
  if (designResponse.status === 401) return { unauthorized: true };
  if (designResponse.status === 404 || designResponse.status === 405 || designResponse.status === 501) return { fallback: true };
  if (!designResponse.ok) throw new Error(`DESIGN_${designResponse.status}`);
  let design;
  try { design = await designResponse.json(); } catch (error) {
    if (error instanceof SyntaxError) return { fallback: true };
    throw error;
  }
  const designId = design.designId || design.design_id || design.id;

  const cartResponse = await fetch("/api/cart/items", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ product_id: product.id, design_id: designId, quantity, options: payload.customization.options, personal_note: payload.customization.personalNote }) });
  if (cartResponse.status === 401) return { unauthorized: true };
  if (cartResponse.status === 404 || cartResponse.status === 405 || cartResponse.status === 501) return { fallback: true };
  if (!cartResponse.ok) throw new Error(`CART_${cartResponse.status}`);
  return { success: true };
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
  const displaySize = Number(data.productId) === 8
    ? data.product?.physicalSizeLabel || "5 × 15 cm + 10 × 15 cm"
    : Number(data.productId) === 3 || data.product?.orientation === "landscape"
    ? `${size} (Nằm ngang)`
    : size;
  const slots = Array.isArray(data.config.source_images) ? data.config.source_images.length : Number(data.product?.slots || 0);
  const localSlots = new Set((data.localImageSlots || []).map((slot) => Number(slot)));
  const available = (data.config.source_images || []).filter((source) => Number.isSafeInteger(source.file_id) || localSlots.has(Number(source.slot_index))).length;
  const fixedLayout = isFixedLayout(data);
  const uploadSource = isStudioUploadSource(data.source);
  const lockedAppearance = fixedLayout || uploadSource;
  const hasAppearance = lockedAppearance || Boolean(data.frameId || data.backgroundColor);
  const complete = slots > 0 && available >= slots && hasAppearance;
  const componentSlots = data.product?.componentSlots || product.componentSlots || [];

  $("#preview-product-name").textContent = productName;
  $("#summary-product").textContent = productName;
  $("#summary-style").textContent = lockedAppearance ? "Bố cục cố định theo sản phẩm" : frameLabel(data.frameId, data.backgroundColor);
  $("#summary-options").textContent = componentSlots.length > 0
    ? componentSlots.map((component) => `${component.label}: ${component.count} ảnh`).join(" · ")
    : "Không có";
  $("#summary-size").textContent = displaySize;
  $("#preview-price").textContent = money(product.price);
  const layout = product.photoUploadGroups?.[0]?.layout || product.layout || "single";
  const layoutLabel = Number(data.productId) === 8
    ? "Combo 2 thành phần"
    : lockedAppearance ? "Bố cục cố định" : layout === "strip-4" ? "1:4" : layout === "strip-3" ? "1:3" : ["grid", "grid-2"].includes(layout) ? "2:2" : "A5";
  $("#preview-size-badge").textContent = `${layoutLabel} · ${displaySize}`;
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
  addButton.addEventListener("click", async () => {
    if (addButton.disabled) return;
    const customization = {
      options: lockedAppearance
        ? {}
        : data.options && typeof data.options === "object"
          ? Object.fromEntries(Object.entries(data.options).filter(([key, value]) => typeof key === "string" && typeof value === "string" && !/^data:image\//i.test(value) && !/data:image|preview|frameId|appearanceMode|backgroundColor/i.test(key)))
          : data.frameId
            ? { "Mẫu khung": frameLabel(data.frameId, "") }
            : data.backgroundColor
              ? { "Màu nền": data.backgroundColor }
              : {},
      personalNote: "",
    };
    const thumbnailDataUrl = await createCartThumbnail(data.previewDataUrl || data.renderedImage || "");
    const appearanceMode = lockedAppearance ? "fixed" : data.backgroundColor ? "color" : "frame";
    const templateCode = lockedAppearance ? "TPL-UPLOAD" : data.frameId ? `TPL-${String(data.frameId).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toUpperCase()}` : "TPL-BASIC";
    const payload = {
      customization,
      design: {
        product_id: product.id,
        template_id: Number(data.templateId) || undefined,
        template_code: Number(data.templateId) ? undefined : templateCode,
        canvas_config_json: data.config,
        appearance_mode: appearanceMode,
        frame_id: data.frameId || null,
        background_color: data.backgroundColor || null,
        preview_data_url: data.previewDataUrl || data.renderedImage || "",
        image: thumbnailDataUrl,
      },
    };
    let success = false;
    try {
      const remote = await addToRemoteCart(product, quantity, data, payload);
      if (remote.unauthorized) {
        savePendingCartState(data, { ...payload, quantity });
        sessionStorage.setItem("memoria_studio_auth_return", location.href);
        location.assign(`login.html?next=${encodeURIComponent(location.href)}`);
        return;
      }
      success = remote.success || (remote.fallback && await localCartFallbackSafe(product, quantity, payload.customization, thumbnailDataUrl));
    } catch (error) {
      console.error("[studio-preview] add-to-cart failed:", error);
      success = await localCartFallbackSafe(product, quantity, payload.customization, thumbnailDataUrl);
    }
    if (!success) {
      $("#preview-validation").hidden = false;
      $("#preview-validation").textContent = "Không thể thêm vào giỏ lúc này. Vui lòng thử lại.";
      return;
    }
    const previewImage = data.previewDataUrl || data.renderedImage || "";
    $("#cart-success-thumbnail").src = previewImage;
    $("#cart-success-product").textContent = product.name;
    $("#cart-success-style").textContent = lockedAppearance ? "Bố cục cố định theo sản phẩm" : frameLabel(data.frameId, data.backgroundColor);
    $("#cart-success-quantity").textContent = `Số lượng · ${quantity}`;
    if (successModal?.showModal) successModal.showModal();
    addButton.disabled = true;
    sessionStorage.removeItem(PREVIEW_KEY);
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
else init();

export { init, readPreview };
