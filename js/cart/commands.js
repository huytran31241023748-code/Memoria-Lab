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

    if (!isSafeLineTotal(product.price, addQty)) return false;
    const cleanCustomization = normalizeCustomization(customization);
    const cartItemId = createCartItemId(cleanId, cleanCustomization);
    const cart = getCart();
    const existing = cart.find(
      (item) =>
        createCartItemId(normalizeProductId(item.productId), item) ===
        cartItemId,
    );

    if (existing) {
      const nextQuantity = normalizeQuantity(existing.quantity + addQty);
      if (!nextQuantity || !isSafeLineTotal(existing.price, nextQuantity))
        return false;
      existing.quantity = nextQuantity;
    } else {
      cart.push({
        cartItemId,
        productId: product.id,
        name: product.name,
        price: Number(product.price),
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
  api.updateCartQuantity = updateCartQuantity;
  api.removeCartItem = removeCartItem;
  api.removeFromCart = removeFromCart;
  api.clearCart = clearCart;
})();
