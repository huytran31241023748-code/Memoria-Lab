/* Memoria Lab: Chuẩn hóa dòng giỏ và nhận diện cấu hình của bản nền. */
(() => {
  "use strict";
  const api = (window.MemoriaCart ||= {});
  function normalizeProductId(value) {
    if (typeof value === "number" && Number.isFinite(value))
      return String(value);
    if (typeof value === "string" && value.trim()) return value.trim();
    return null;
  }

  function normalizeQuantity(value) {
    const number = typeof value === "number" ? value : Number(value);
    return Number.isSafeInteger(number) && number > 0 ? number : null;
  }

  function isSafeLineTotal(price, quantity) {
    const unitPrice = Number(price);
    return (
      Number.isFinite(unitPrice) &&
      unitPrice > 0 &&
      Number.isSafeInteger(quantity) &&
      quantity <= Math.floor(Number.MAX_SAFE_INTEGER / unitPrice)
    );
  }

  function normalizeCustomization(customization = {}) {
    const source =
      customization && typeof customization === "object" ? customization : {};
    const rawOptions =
      source.options && typeof source.options === "object"
        ? source.options
        : {};
    const options = {};
    Object.keys(rawOptions)
      .sort()
      .forEach((key) => {
        const value = String(rawOptions[key] ?? "").trim();
        if (key.trim() && value) options[key.trim()] = value;
      });
    return {
      options,
      personalNote: String(source.personalNote ?? "")
        .trim()
        .slice(0, 500),
    };
  }

  function createCartItemId(productId, customization) {
    const clean = normalizeCustomization(customization);
    return JSON.stringify([
      String(productId),
      clean.options,
      clean.personalNote,
    ]);
  }
  const studioDisplayOptionLabels = new Set([
    "M\u1eabu khung",
    "M\u00e0u n\u1ec1n",
    "B\u1ed1 c\u1ee5c",
  ]);
  function isStudioDisplayOption(label) {
    return studioDisplayOptionLabels.has(String(label || "").trim());
  }
  api.normalizeProductId = normalizeProductId;
  api.normalizeQuantity = normalizeQuantity;
  api.isSafeLineTotal = isSafeLineTotal;
  api.normalizeCustomization = normalizeCustomization;
  api.createCartItemId = createCartItemId;
  api.isStudioDisplayOption = isStudioDisplayOption;
})();
