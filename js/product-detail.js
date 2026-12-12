/* Memoria Lab – Chi tiết sản phẩm lấy từ API backend. */
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const rawId = params.get("id");
    const valid = typeof rawId === "string" &&
      /^\d+$/.test(rawId.trim()) &&
      Number.isSafeInteger(Number(rawId.trim())) &&
      Number(rawId.trim()) > 0;
    const id = valid ? Number(rawId.trim()) : null;
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const money = new Intl.NumberFormat("vi-VN", {
      style: "currency", currency: "VND", maximumFractionDigits: 0
    });
    const labels = {
      photostrip: "Dải ảnh", cards: "Thiệp & Postcard",
      frames: "Khung tranh & Scrapbook", combo: "Combo"
    };
    const notice = $("#product-detail-notice");
    const breadcrumbCurrent = $('.breadcrumb [aria-current="page"]');
    const detail = window.MemoriaProductDetail;
    if (!valid) {
      detail.showMissingProduct(
        { notice, breadcrumbCurrent },
        rawId === null ? "Thiếu mã sản phẩm trong đường dẫn." : "Mã sản phẩm không hợp lệ."
      );
      return;
    }
    const api = window.MemoriaProductApi;
    try {
      if (!api) throw new Error("Không thể khởi tạo kết nối sản phẩm.");
      const product = await api.detail(id);
      let catalog = [];
      try {
        catalog = await api.list({ sort: "name_asc" });
      } catch (catalogError) {
        // Chi tiết vẫn phải hiển thị nếu endpoint danh sách tạm thời lỗi.
        console.warn("Memoria product related catalog:", catalogError);
      }
      const products = Array.isArray(catalog) && catalog.length ? catalog : window.products;
      const cartProducts = new Map(window.products.map(item => [String(item.id), item]));
      products.forEach(item => cartProducts.set(String(item.id), item));
      cartProducts.set(String(product.id), product);
      window.products.splice(0, window.products.length, ...cartProducts.values());
      window.MemoriaCartStorage?.restore?.();
      const context = {
        $, $$, products, product, money, labels, breadcrumbCurrent,
        price: money.format(Number(product.price))
      };
      detail.renderContent(context);
      detail.renderOptions(context);
      if (typeof detail.buildPhotoUploader !== "function") {
        throw new Error("Chưa khởi tạo được bộ tải ảnh sản phẩm.");
      }
      detail.buildPhotoUploader(context);
      if (params.has("cart_item_id") || params.has("guest_cart_item_id")) {
        try {
          const { restoreProductCartContext } = await import("./product-detail/cart-context.js");
          await restoreProductCartContext({ product, locationRef: window.location });
        } catch (cartError) {
          const purchaseNote = $("#purchase-note");
          if (purchaseNote) purchaseNote.textContent = cartError.message || "Không thể khôi phục dòng giỏ hiện tại.";
          $("#detail-add-to-cart").disabled = true;
          $("#detail-customize").disabled = true;
          console.error("Memoria product cart context:", cartError);
        }
      }
      if (params.get("source") === "upload") window.MemoriaCustomizationRouting.restoreEntry(product.id);
      if ($("#personal-note").value) $(".detail-note").open = true;
      detail.renderGallery(context);
      detail.renderRelated(context);
      detail.initPurchaseControls(context);
      $$("section.product-detail, section.product-tabs")
        .forEach(section => { section.hidden = false; });
      $(".related-products").hidden = !$(".related-grid").children.length;
    } catch (error) {
      detail.showMissingProduct(
        { notice, breadcrumbCurrent },
        error.status === 404
          ? "Không tìm thấy sản phẩm này."
          : "Không thể tải chi tiết sản phẩm. Vui lòng tải lại trang."
      );
      console.error("Memoria product detail API:", error);
    }
  });
})();
