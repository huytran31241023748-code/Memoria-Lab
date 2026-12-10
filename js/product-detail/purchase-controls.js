/* Memoria Lab: Số lượng, ghi chú và thao tác thêm giỏ. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function initPurchaseControls({ $, $$, product }) {
    const addButton = $("#detail-add-to-cart");
    const purchaseNote = $("#purchase-note");
    const quantityInput = $("#quantity");
    const decreaseButton = $("#detail-quantity-decrease");
    const increaseButton = $("#detail-quantity-increase");
    quantityInput.max = String(Number.MAX_SAFE_INTEGER);

    function updateQuantityControls() {
      quantityInput.setCustomValidity("");
      const quantity = quantityInput.valueAsNumber;
      decreaseButton.disabled = quantity === 1;
      increaseButton.disabled = quantity === Number.MAX_SAFE_INTEGER;
    }
    function changeQuantity(step) {
      const current = quantityInput.valueAsNumber;
      const next =
        Number.isSafeInteger(current) && current >= 1 ? current + step : 1;
      if (Number.isSafeInteger(next) && next >= 1)
        quantityInput.value = String(next);
      updateQuantityControls();
    }
    quantityInput.addEventListener("input", updateQuantityControls);
    decreaseButton.addEventListener("click", () => changeQuantity(-1));
    increaseButton.addEventListener("click", () => changeQuantity(1));
    $("#detail-customize").addEventListener("click", () => {
      $("#personal-note").focus();
      purchaseNote.textContent =
        "Bạn có thể chọn quy cách và ghi chú cá nhân hóa trước khi thêm vào giỏ.";
    });

    addButton.addEventListener("click", () => {
      const quantity = quantityInput.valueAsNumber;
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        quantityInput.setCustomValidity(
          "Vui lòng nhập số nguyên dương hợp lệ.",
        );
        quantityInput.reportValidity();
        return;
      }
      const options = {};
      $$("#detail-choices select").forEach((select) => {
        options[select.dataset.optionLabel || select.id] = select.value;
      });
      let labels;
      try {
        const adapter = window.MemoriaCartOptions;
        labels = adapter.optionLabels(product, adapter.optionCodes(product, options));
      } catch (error) { purchaseNote.textContent = error.message; return; }
      const customization = {
        options: labels,
        personalNote: $("#personal-note").value,
      };
      window.addToCartWithFeedback(product, quantity, addButton, customization);
    });
  }
  api.initPurchaseControls = initPurchaseControls;
})();
