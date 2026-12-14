
/* Memoria Lab: Thêm, đổi số lượng, xóa và làm rỗng giỏ. */
(() => {
  "use strict";

  const api = (window.MemoriaCart ||= {});

  const {
    normalizeProductId,
    normalizeQuantity,
    isSafeLineTotal,
    normalizeCustomization,
    createCartItemId,
    getCart,
    saveCart,
    notifyCartUpdated,
  } = api;

  const CART_STORAGE_KEY = "memoria_cart";

  // Tính đơn giá gồm giá gốc và phụ phí của các lựa chọn.
  function getProductUnitPrice(product, customization) {
    const basePrice = Number(product.price);

    if (!Number.isSafeInteger(basePrice) || basePrice <= 0) {
      return null;
    }

    const configuredOptions = Array.isArray(product.options)
      ? product.options
      : [];

    let surchargeTotal = 0;

    Object.entries(customization.options).forEach(
      ([optionLabel, selectedValue]) => {
        const config = configuredOptions.find(
          (option) =>
            option &&
            option.optionLabel === optionLabel &&
            option.label === selectedValue,
        );

        if (!config) {
          surchargeTotal = NaN;
          return;
        }

        const surcharge = Number(config.surcharge ?? 0);

        if (!Number.isSafeInteger(surcharge) || surcharge < 0) {
          surchargeTotal = NaN;
          return;
        }

        surchargeTotal += surcharge;
      },
    );

    const unitPrice = basePrice + surchargeTotal;

    return Number.isSafeInteger(unitPrice) && unitPrice > 0
      ? unitPrice
      : null;
  }

  function addToCart(productId, quantity = 1, customization = {}) {
    const cleanId = normalizeProductId(productId);
    const addQty = normalizeQuantity(quantity);
    const products = Array.isArray(window.products) ? window.products : [];

    if (!cleanId || !addQty) return false;

    const product = products.find(
      (item) => normalizeProductId(item.id) === cleanId,
    );

    if (!product) {
      console.error("Memoria Lab: không tìm thấy sản phẩm", cleanId);
      return false;
    }

    const cleanCustomization = normalizeCustomization(customization);
    const unitPrice = getProductUnitPrice(product, cleanCustomization);

    if (unitPrice === null || !isSafeLineTotal(unitPrice, addQty)) {
      return false;
    }

    const cartItemId = createCartItemId(cleanId, cleanCustomization);
    const cart = getCart();

    const existing = cart.find(
      (item) =>
        createCartItemId(normalizeProductId(item.productId), item) ===
        cartItemId,
    );

    if (existing) {
      const nextQuantity = normalizeQuantity(
        existing.quantity + addQty,
      );

      if (!nextQuantity || !isSafeLineTotal(unitPrice, nextQuantity)) {
        return false;
      }

      existing.price = unitPrice;
      existing.quantity = nextQuantity;
    } else {
      cart.push({
        cartItemId,
        productId: product.id,
        name: product.name,
        price: unitPrice,
        image: product.image,
        quantity: addQty,
        options: cleanCustomization.options,
        personalNote: cleanCustomization.personalNote,
      });
    }

    if (!saveCart(cart)) return false;

    notifyCartUpdated(getCart());
    return true;
  }

  function updateCartItemQuantity(cartItemId, newQuantity) {
    const quantity = normalizeQuantity(newQuantity);

    if (!quantity || typeof cartItemId !== "string") return false;

    const cart = getCart();
    const item = cart.find((entry) => entry.cartItemId === cartItemId);

    if (!item || !isSafeLineTotal(item.price, quantity)) return false;

    item.quantity = quantity;

    if (!saveCart(cart)) return false;

    notifyCartUpdated(getCart());
    return true;
  }

  function updateCartItemCustomization(cartItemId, newQuantity, customization) {
    const quantity = normalizeQuantity(newQuantity);
    if (!quantity) return false;
    const cart = getCart();
    const item = cart.find(entry => entry.cartItemId === cartItemId);
    const product = (window.products || []).find(entry => normalizeProductId(entry.id) === normalizeProductId(item?.productId));
    if (!item || !product) return false;
    const clean = normalizeCustomization(customization);
    const price = getProductUnitPrice(product, clean);
    if (price === null || !isSafeLineTotal(price, quantity)) return false;
    const id = createCartItemId(normalizeProductId(product.id), clean);
    if (cart.some(entry => entry !== item && entry.cartItemId === id)) return false;
    Object.assign(item, clean, { cartItemId: id, quantity, price });
    if (!saveCart(cart)) return false;
    notifyCartUpdated(getCart());
    return true;
  }

  // API tương thích ngược: chỉ cập nhật khi mã sản phẩm có đúng một dòng trong giỏ.
  function updateCartQuantity(productId, newQuantity) {
    const cleanId = normalizeProductId(productId);

    const matches = getCart().filter(
      (item) => normalizeProductId(item.productId) === cleanId,
    );

    if (matches.length !== 1) return false;

    return updateCartItemQuantity(matches[0].cartItemId, newQuantity);
  }

  function removeCartItem(cartItemId) {
    if (typeof cartItemId !== "string") return false;

    const cart = getCart();
    const next = cart.filter((item) => item.cartItemId !== cartItemId);

    if (next.length === cart.length) return false;
    if (!saveCart(next)) return false;

    notifyCartUpdated(getCart());
    return true;
  }

  // API tương thích ngược: chỉ xóa khi mã sản phẩm có đúng một dòng trong giỏ.
  function removeFromCart(productId) {
    const cleanId = normalizeProductId(productId);

    const matches = getCart().filter(
      (item) => normalizeProductId(item.productId) === cleanId,
    );

    if (matches.length !== 1) return false;

    return removeCartItem(matches[0].cartItemId);
  }

  function clearCart() {
    try {
      if (
        window.MemoriaCartStorage &&
        typeof window.MemoriaCartStorage.save === "function"
      ) {
        if (!window.MemoriaCartStorage.save([])) return false;
      } else {
        localStorage.removeItem(CART_STORAGE_KEY);
      }

      notifyCartUpdated([]);
      return true;
    } catch (error) {
      console.error("Memoria Lab: không xóa được giỏ hàng.", error);
      return false;
    }
  }

  api.addToCart = addToCart;
  api.updateCartItemQuantity = updateCartItemQuantity;
  api.updateCartItemCustomization = updateCartItemCustomization;
  api.updateCartQuantity = updateCartQuantity;
  api.removeCartItem = removeCartItem;
  api.removeFromCart = removeFromCart;
  api.clearCart = clearCart;
})();
