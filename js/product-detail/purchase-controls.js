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
    const customizeButton = $("#detail-customize");
    customizeButton.addEventListener("click", () => {
      const routing = window.MemoriaCustomizationRouting;
      if (!routing?.getDestination) {
        purchaseNote.dataset.state = "error";
        purchaseNote.textContent = "Chưa khởi tạo được điểm tải ảnh. Vui lòng tải lại trang.";
        return;
      }

      try {
        const quantity = quantityInput.valueAsNumber;
        if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
          quantityInput.setCustomValidity("Vui lòng nhập số nguyên dương từ 1 đến 99.");
          quantityInput.reportValidity();
          return;
        }

        routing.getDestination(product.id);
        const uploader = document.querySelector("#photo-customizer");
        if (!uploader) {
          throw new Error("Bộ tải ảnh chưa sẵn sàng. Vui lòng tải lại trang.");
        }

        purchaseNote.dataset.state = "info";
        purchaseNote.textContent = [1, 2, 3, 5].includes(Number(product.id))
          ? "Hãy tải và xác minh đủ ảnh tại đây; sau đó tiếp tục sang Studio để hoàn thiện thiết kế."
          : "Hãy tải ảnh và hoàn thiện sản phẩm ngay trên trang này theo các công cụ được hỗ trợ.";
        uploader.scrollIntoView?.({ behavior: "smooth", block: "start" });
        uploader.focus({ preventScroll: true });
      } catch (error) {
        purchaseNote.dataset.state = "error";
        purchaseNote.textContent = error.message || "Không thể mở phần tùy chỉnh sản phẩm.";
      }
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

      const editCartItemId = addButton.dataset.editCartItemId;
      if (editCartItemId) {
        addButton.disabled = true;
        (async () => {
          try {
            const response = await fetch("/api/cart", {
              credentials: "same-origin",
              cache: "no-store",
            });
            const payload = await response.json().catch(() => null);
            if (!response.ok || payload?.success !== true) {
              throw new Error(payload?.error?.message || "Không thể kiểm tra dòng giỏ hiện tại.");
            }
            const currentLine = payload.data?.items?.find(
              item => String(item.cart_item_id) === String(editCartItemId),
            );
            if (!currentLine || Number(currentLine.product_id) !== Number(product.id)) {
              throw new Error("Dòng giỏ hiện tại không còn tồn tại hoặc không đúng sản phẩm.");
            }
            const currentOptions = Object.fromEntries((currentLine.options || [])
              .map(option => [option.option_code, option.value_code]));
            const selectedCodes = window.MemoriaCartOptions.optionCodes(product, options);
            if (JSON.stringify(Object.entries(currentOptions).sort())
              !== JSON.stringify(Object.entries(selectedCodes).sort())
              || String(currentLine.personal_note || "") !== String(customization.personalNote || "").trim()) {
              throw new Error("API giỏ hiện chưa hỗ trợ đổi lựa chọn hoặc ghi chú của dòng đã có. Hãy giữ nguyên thông tin hiện tại để tránh tạo dòng trùng.");
            }
            const update = await fetch(`/api/cart/items/${encodeURIComponent(editCartItemId)}`, {
              method: "PATCH",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ quantity }),
            });
            const updatePayload = await update.json().catch(() => null);
            if (!update.ok || updatePayload?.success !== true) {
              throw new Error(updatePayload?.error?.message || "Không cập nhật được số lượng dòng giỏ.");
            }
            purchaseNote.textContent = "Đã cập nhật số lượng của đúng dòng giỏ. Tùy chọn và ghi chú hiện tại được giữ nguyên.";
          } catch (error) {
            purchaseNote.textContent = error.message || "Không cập nhật được dòng giỏ.";
          } finally {
            addButton.disabled = false;
          }
        })();
        return;
      }

      const guestCartItemId = addButton.dataset.guestCartItemId;
      if (guestCartItemId) {
        const guestLine = (typeof window.getCart === "function" ? window.getCart() : [])
          .find(item => String(item.cartItemId) === guestCartItemId);
        if (!guestLine || String(guestLine.productId) !== String(product.id)) {
          purchaseNote.textContent = "Không tìm thấy dòng giỏ khách đang chỉnh sửa. Vui lòng quay lại giỏ hàng.";
          return;
        }
        const adapter = window.MemoriaCartOptions;
        const currentCodes = adapter.optionCodes(product, guestLine.options || {});
        const selectedCodes = adapter.optionCodes(product, options);
        if (JSON.stringify(Object.entries(currentCodes).sort())
          !== JSON.stringify(Object.entries(selectedCodes).sort())
          || String(guestLine.personalNote || "").trim() !== String(customization.personalNote || "").trim()) {
          purchaseNote.textContent = "Giỏ khách chưa hỗ trợ đổi lựa chọn hoặc ghi chú tại bước này. Hãy giữ nguyên thông tin để tiếp tục đúng dòng.";
          return;
        }
        if (!window.updateCartItemQuantity?.(guestLine.cartItemId, quantity)) {
          purchaseNote.textContent = "Không cập nhật được số lượng của dòng giỏ khách.";
          return;
        }
        purchaseNote.textContent = "Đã cập nhật số lượng của đúng dòng giỏ khách.";
        return;
      }

      // Giữ thao tác thêm giỏ đồng bộ và hoạt động cả khi khách chưa đăng nhập.
      // Giỏ trình duyệt được chuyển sang giỏ tài khoản qua POST /api/cart/merge khi đăng nhập.
      window.addToCartWithFeedback(product, quantity, addButton, customization);
    });
  }
  api.initPurchaseControls = initPurchaseControls;
})();
