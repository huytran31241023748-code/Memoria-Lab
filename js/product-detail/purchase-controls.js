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

    addButton.addEventListener("click", async () => {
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
      let optionCodes;
      try {
        const adapter = window.MemoriaCartOptions;
        optionCodes = adapter.optionCodes(product, options);
        labels = adapter.optionLabels(product, optionCodes);
      } catch (error) { purchaseNote.textContent = error.message; return; }
      const personalNote = $("#personal-note").value;
      const customization = { options: labels, personalNote };

      const editCartItemId = addButton.dataset.editCartItemId;
      if (editCartItemId) {
        addButton.disabled = true;
        try {
          const cartResponse = await fetch("/api/cart", { credentials: "same-origin", cache: "no-store" });
          const cartPayload = await cartResponse.json().catch(() => null);
          if (!cartResponse.ok || cartPayload?.success !== true) {
            throw new Error(cartPayload?.error?.message || "Không thể kiểm tra dòng giỏ hiện tại.");
          }
          const currentLine = cartPayload.data?.items?.find(
            item => String(item.cart_item_id) === String(editCartItemId),
          );
          if (!currentLine || Number(currentLine.product_id) !== Number(product.id)) {
            throw new Error("Dòng giỏ hiện tại không còn tồn tại hoặc không đúng sản phẩm.");
          }
          const currentOptions = Object.fromEntries((currentLine.options || [])
            .map(option => [option.option_code, option.value_code]));
          if (JSON.stringify(Object.entries(currentOptions).sort())
            !== JSON.stringify(Object.entries(optionCodes).sort())
            || String(currentLine.personal_note || "") !== String(personalNote || "").trim()) {
            throw new Error("API giỏ hiện chưa hỗ trợ đổi lựa chọn hoặc ghi chú của dòng đã có. Tui không tự tạo dòng mới để tránh trùng; hãy giữ nguyên thông tin hiện tại.");
          }
          const response = await fetch(`/api/cart/items/${encodeURIComponent(editCartItemId)}`, {
            method: "PATCH",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quantity }),
          });
          const payload = await response.json().catch(() => null);
          if (!response.ok || payload?.success !== true) {
            throw new Error(payload?.error?.message || "Không cập nhật được số lượng dòng giỏ.");
          }
          purchaseNote.textContent = "Đã cập nhật số lượng của đúng dòng giỏ. Tùy chọn và ghi chú hiện tại được giữ nguyên.";
          return;
        } catch (error) {
          purchaseNote.textContent = error.message || "Không cập nhật được dòng giỏ.";
          return;
        } finally {
          addButton.disabled = false;
        }
      }

      addButton.disabled = true;
      try {
        let authResponse;
        try {
          authResponse = await fetch("/api/auth/me", {
            credentials: "same-origin",
            cache: "no-store",
          });
        } catch {
          window.addToCartWithFeedback(product, quantity, addButton, customization);
          purchaseNote.textContent = "Chưa kết nối được tài khoản; sản phẩm đã được giữ trong giỏ trên trình duyệt này.";
          return;
        }
        if (authResponse.status === 401 || authResponse.status === 404 || authResponse.status >= 500) {
          window.addToCartWithFeedback(product, quantity, addButton, customization);
          if (authResponse.status !== 401) {
            purchaseNote.textContent = "Dịch vụ tài khoản tạm thời chưa sẵn sàng; sản phẩm đã được giữ trong giỏ trên trình duyệt này.";
          }
          return;
        }
        const authPayload = await authResponse.json().catch(() => null);
        if (!authResponse.ok || authPayload?.success !== true
          || !Number.isSafeInteger(authPayload?.data?.id)) {
          throw new Error(authPayload?.error?.message || "Không xác minh được phiên đăng nhập.");
        }
        const response = await fetch("/api/cart/items", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            product_id: Number(product.id),
            quantity,
            options: optionCodes,
            personal_note: personalNote,
          }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || payload?.success !== true) {
          throw new Error(payload?.error?.message || "Không thể thêm sản phẩm vào giỏ.");
        }
        const total = payload?.data?.cart?.total_quantity;
        const badge = document.getElementById("header-cart-count");
        if (badge && Number.isSafeInteger(total)) {
          badge.textContent = String(total);
          badge.hidden = total === 0;
        }
        purchaseNote.textContent = "Đã thêm vào giỏ tài khoản. Dòng chưa có ảnh sẽ được giữ lại và chưa thể thanh toán cho tới khi hoàn thiện thiết kế.";
        addButton.textContent = "Đã thêm vào giỏ";
      } catch (error) {
        purchaseNote.textContent = error.message || "Không thể thêm sản phẩm vào giỏ. Vui lòng thử lại.";
      } finally {
        addButton.disabled = false;
      }
    });
  }
  api.initPurchaseControls = initPurchaseControls;
})();
