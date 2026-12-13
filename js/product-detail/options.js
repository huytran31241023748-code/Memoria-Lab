/* Memoria Lab: Lựa chọn sản phẩm và giá hiển thị. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});

  function renderOptions({ $, product, money }) {
    const choiceGrid = $("#detail-choices");
    const priceElement = $(".product-price");
    const productOptions = Array.isArray(product.options) ? product.options : [];
    const surcharge = (label, value) => {
      const config = productOptions.find(option => option?.optionLabel === label && option.label === value);
      const amount = Number(config?.surcharge);
      return Number.isSafeInteger(amount) && amount > 0 ? amount : 0;
    };
    const groups = Object.entries(product.previewOptions || {}).filter(([, choices]) =>
      Array.isArray(choices) && choices.length > 1);

    groups.forEach(([label, choices], index) => {
      const item = document.createElement("fieldset");
      const title = document.createElement("legend");
      const choiceList = document.createElement("div");
      const select = document.createElement("select");
      select.id = "detail-choice-" + index;
      select.dataset.optionLabel = label;
      select.hidden = true;
      title.className = "field-title";
      title.textContent = label;
      choiceList.className = "detail-option-list";
      const orderedChoices = [...choices].sort((first, second) => surcharge(label, first) - surcharge(label, second));
      const inputs = orderedChoices.map((choice, choiceIndex) => {
        const amount = surcharge(label, choice);
        const option = document.createElement("label");
        const input = document.createElement("input");
        const text = document.createElement("span");
        input.type = "radio";
        input.name = select.id;
        input.value = choice;
        input.checked = choiceIndex === 0;
        text.className = "detail-option__name";
        text.textContent = choice;
        option.className = "detail-option";
        option.append(input, text);
        if (amount) {
          const price = document.createElement("span");
          price.className = "detail-option__price";
          price.textContent = "+" + money.format(amount);
          option.append(price);
        }
        input.addEventListener("change", () => {
          if (!input.checked) return;
          select.value = choice;
          select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        choiceList.append(option);
        select.add(new Option(choice, choice));
        return input;
      });
      select.addEventListener("change", () => {
        inputs.forEach(input => { input.checked = input.value === select.value; });
      });
      item.append(title, choiceList, select);
      choiceGrid.append(item);
    });
    choiceGrid.hidden = !choiceGrid.childElementCount;

    function updateDisplayedPrice() {
      const amount = [...choiceGrid.querySelectorAll("select")].reduce((total, select) =>
        total + surcharge(select.dataset.optionLabel, select.value), 0);
      if (priceElement && Number.isSafeInteger(amount) && amount >= 0) {
        if (window.MemoriaProductApi?.renderPrice) window.MemoriaProductApi.renderPrice(priceElement, product, money.format, amount);
        else priceElement.textContent = money.format(Number(product.price) + amount);
      }
    }

    choiceGrid.addEventListener("change", updateDisplayedPrice);
    updateDisplayedPrice();
  }

  api.renderOptions = renderOptions;
})();
