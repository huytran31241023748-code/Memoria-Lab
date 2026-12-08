/* Memoria Lab: Tên, mô tả và bảng thông số sản phẩm. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function renderContent({
    $,
    product,
    labels,
    money,
    price,
    breadcrumbCurrent,
  }) {
    document.title = `${product.name} | Memoria Lab`;
    const meta = $('meta[name="description"]');
    if (meta) meta.content = product.description;
    $("#product-title").textContent = product.name;
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = product.name;
    $(".product-price").textContent = price;
    $(".product-tag").textContent =
      labels[product.category] || product.category;
    $(".product-summary").textContent = product.description;

    const descriptions =
      Array.isArray(product.detailDescription) &&
      product.detailDescription.length
        ? product.detailDescription
        : [product.description];
    const descriptionPanel = $("#description-panel");
    const descriptionHeading = document.createElement("h2");
    descriptionHeading.textContent = `Về ${product.name}`;
    descriptionPanel.append(descriptionHeading);
    descriptions.forEach((value) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = value;
      descriptionPanel.append(paragraph);
    });
    const specs = $(".spec-list");
    const info = {
      "Tên sản phẩm": product.name,
      "Danh mục": labels[product.category] || product.category,
      ...(product.specs || {}),
      Giá: price,
    };
    Object.entries(info).forEach(([label, value]) => {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value;
      row.append(term, description);
      specs.append(row);
    });
  }
  api.renderContent = renderContent;
})();
