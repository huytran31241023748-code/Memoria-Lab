/* Memoria Lab: Lựa chọn thay đổi và thông số cố định. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function renderOptions({ $, product }) {
    const quickSpecs = $(".product-quick-specs");
    const choiceGrid = $("#detail-choices");
    const quickSpecLabels = [
      "Kích thước / quy cách",
      "Bố cục / thành phần",
      "Chất liệu",
      "Màu khung",
      "Phong bì",
      "Hộp quà",
      "Kỷ niệm số",
    ];
    quickSpecLabels.forEach((label, index) => {
      const choices = product.previewOptions?.[label] || [];
      const value = choices[0] || product.specs?.[label];
      if (!value) return;
      const item = document.createElement("div");
      if (choices.length > 1) {
        const title = document.createElement("label");
        const select = document.createElement("select");
        select.id = `detail-choice-${index}`;
        select.dataset.optionLabel = label;
        select.setAttribute("aria-describedby", "customization-note");
        title.className = "field-title";
        title.htmlFor = select.id;
        title.textContent = label;
        choices.forEach((choice) => select.add(new Option(choice)));
        item.append(title, select);
        choiceGrid.append(item);
      } else {
        const term = document.createElement("dt");
        const description = document.createElement("dd");
        term.className = "field-title";
        term.textContent = label;
        description.textContent = value;
        item.append(term, description);
        quickSpecs.append(item);
      }
    });
    choiceGrid.hidden = choiceGrid.childElementCount === 0;
  }
  api.renderOptions = renderOptions;
})();
