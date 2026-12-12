/* Memoria Lab: mọi sản phẩm bắt đầu cá nhân hóa tại trang chi tiết.
 * SP1/2/3/5 tiếp tục sang Studio sau khi ảnh đã được tải và xác minh.
 * SP4/6/7/8 giữ nguyên trang để hoàn thiện theo công cụ được bàn giao.
 */
(() => {
  "use strict";

  const STUDIO_PRODUCTS = Object.freeze([1, 2, 3, 5]);
  const PRODUCT_PAGE_PRODUCTS = Object.freeze([4, 6, 7, 8]);
  const PRODUCT_IDS = new Set([...STUDIO_PRODUCTS, ...PRODUCT_PAGE_PRODUCTS]);

  function getDestination(productId, currentUrl = window.location.href) {
    const id = Number(productId);
    if (!Number.isSafeInteger(id) || !PRODUCT_IDS.has(id)) {
      throw new Error("Không xác định được luồng tùy chỉnh của sản phẩm.");
    }

    const destination = new URL(currentUrl);
    destination.hash = "photo-customizer";

    return {
      productId: id,
      flow: "product-page",
      ready: true,
      page: destination.pathname.split("/").pop(),
      url: destination.href,
      nextStep: STUDIO_PRODUCTS.includes(id) ? "studio-after-upload" : "finish-on-product-page",
    };
  }

  window.MemoriaCustomizationRouting = Object.freeze({
    getDestination,
    studioProducts: STUDIO_PRODUCTS,
    productPageProducts: PRODUCT_PAGE_PRODUCTS,
  });
})();
