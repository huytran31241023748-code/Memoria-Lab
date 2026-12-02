/* Memoria Lab: Thông báo mã sản phẩm thiếu hoặc sai. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function showMissingProduct({ notice, breadcrumbCurrent }, message) {
    if (!notice) return;
    notice.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.textContent = message;
    notice.append(paragraph);
    const link = document.createElement("a");
    link.href = "products.html";
    link.textContent = "← Quay lại danh sách sản phẩm";
    notice.append(link);
    notice.hidden = false;
    document.title = "Không tìm thấy sản phẩm | Memoria Lab";
    if (breadcrumbCurrent)
      breadcrumbCurrent.textContent = "Không tìm thấy sản phẩm";
  }
  api.showMissingProduct = showMissingProduct;
})();
