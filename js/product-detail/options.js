
/* Memoria Lab: Lựa chọn thay đổi và thông số cố định. */
(() => {
  "use strict";

  const api = (window.MemoriaProductDetail ||= {});

  function findOptionConfig(product, optionLabel, selectedValue) {
    return (Array.isArray(product.options) ? product.options : []).find(
      (option) =>
        option &&
        option.optionLabel === optionLabel &&
        option.label === selectedValue,
    );
  }

  function renderOptions({ $, product, money }) {
    const quickSpecs = $(".product-quick-specs");
    const choiceGrid = $("#detail-choices");
    const priceElement = $(".product-price");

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

        choices.forEach((choice) => {
          const option = new Option(choice, choice);
          const config = findOptionConfig(product, label, choice);
          const surcharge = Number(config?.surcharge);

          if (Number.isSafeInteger(surcharge) && surcharge > 0) {
            option.textContent =
              `${choice} (+${surcharge.toLocaleString("vi-VN")}đ)`;
          }

          select.add(option);
        });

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

    function updateDisplayedPrice() {
      if (
        !priceElement ||
        !money ||
        typeof money.format !== "function"
      ) {
        return;
      }

      const surcharge = Array.from(
        choiceGrid.querySelectorAll("select"),
      ).reduce((total, select) => {
        const config = findOptionConfig(product, select.dataset.optionLabel, select.value);
        const amount = Number(config?.surcharge);

        if (!Number.isSafeInteger(amount) || amount < 0) {
          return total;
        }

        return total + amount;
      }, 0);

      const finalPrice = Number(product.price) + surcharge;

      if (!Number.isSafeInteger(finalPrice) || finalPrice < 0) {
        return;
      }

      priceElement.textContent = money.format(finalPrice);
    }

    choiceGrid.addEventListener("change", updateDisplayedPrice);
    updateDisplayedPrice();
  }

  api.renderOptions = renderOptions;
})();
