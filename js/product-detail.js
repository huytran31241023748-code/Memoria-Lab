/* Memoria Lab – Trang chi tiết động. */
(() => {
  "use strict";
  const params = new URLSearchParams(window.location.search);
  const rawId = params.get("id");
  const valid =
    typeof rawId === "string" &&
    /^\d+$/.test(rawId.trim()) &&
    Number.isSafeInteger(Number(rawId.trim())) &&
    Number(rawId.trim()) > 0;
  const id = valid ? String(Number(rawId.trim())) : null;
  const products = Array.isArray(window.products) ? window.products : [];
  const product =
    id === null ? null : products.find((item) => String(item.id) === id);
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector));
  const money = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  });
  const labels = {
    photostrip: "Dải ảnh",
    cards: "Thiệp & Postcard",
    frames: "Khung tranh & Scrapbook",
    combo: "Combo",
  };
  const notice = $("#product-detail-notice");
  const breadcrumbCurrent = $('.breadcrumb [aria-current="page"]');

  const detail = window.MemoriaProductDetail;
  if (!product) {
    detail.showMissingProduct(
      { notice, breadcrumbCurrent },
      rawId === null
        ? "Thiếu mã sản phẩm trong đường dẫn."
        : "Mã sản phẩm không hợp lệ hoặc không tồn tại.",
    );
    return;
  }
  const context = {
    $,
    $$,
    products,
    product,
    money,
    labels,
    breadcrumbCurrent,
    price: money.format(Number(product.price)),
  };
  detail.renderContent(context);
  detail.renderOptions(context);
  detail.buildPhotoUploader(context);
  detail.renderGallery(context);
  detail.renderRelated(context);
  detail.initPurchaseControls(context);
  $$(
    "section.product-detail, section.product-tabs, section.related-products",
  ).forEach((section) => {
    section.hidden = false;
  });
})();
