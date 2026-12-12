/* Memoria Lab: điểm nối điều hướng 8 nút Tùy chỉnh thiết kế.
 * Kim Anh chỉ phân luồng. Trang upload riêng và công cụ Sáng tạo do Vanh phụ trách.
 * Khi Vanh bàn giao trang upload, chỉ cần cập nhật PHOTO_UPLOAD_PAGE bên dưới.
 */
(() => {
  "use strict";

  const STUDIO_PRODUCTS = new Set([1, 2, 3, 5]);
  const PHOTO_UPLOAD_PRODUCTS = new Set([4, 6, 7, 8]);
  const PHOTO_UPLOAD_PAGE = "photo-upload.html";
  const PHOTO_UPLOAD_READY = false; // Bật sau khi trang upload đã được bàn giao và kiểm thử. // Điểm nối chờ Vanh tạo/bàn giao trang upload riêng.

  function getDestination(productId, currentUrl = window.location.href) {
    const id = Number(productId);
    if (!Number.isSafeInteger(id) || (!STUDIO_PRODUCTS.has(id) && !PHOTO_UPLOAD_PRODUCTS.has(id))) {
      throw new Error("Không xác định được luồng tùy chỉnh của sản phẩm.");
    }

    const destination = new URL(
      STUDIO_PRODUCTS.has(id) ? "studio.html" : PHOTO_UPLOAD_PAGE,
      currentUrl,
    );
    destination.searchParams.set("product_id", String(id));
    destination.searchParams.set("source", "product-detail");

    const current = new URL(currentUrl);
    for (const key of ["cart_item_id", "guest_cart_item_id"]) {
      const value = current.searchParams.get(key);
      if (value) destination.searchParams.set(key, value);
    }

    return {
      ready: STUDIO_PRODUCTS.has(id) || PHOTO_UPLOAD_READY,
      productId: id,
      flow: STUDIO_PRODUCTS.has(id) ? "studio" : "photo-upload",
      url: destination.href,
      page: STUDIO_PRODUCTS.has(id) ? "studio.html" : PHOTO_UPLOAD_PAGE,
    };
  }

  window.MemoriaCustomizationRouting = Object.freeze({
    getDestination,
    studioProducts: Object.freeze([1, 2, 3, 5]),
    photoUploadProducts: Object.freeze([4, 6, 7, 8]),
    photoUploadPage: PHOTO_UPLOAD_PAGE,
  });
})();
