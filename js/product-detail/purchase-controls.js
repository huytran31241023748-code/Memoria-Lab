/* Memoria Lab: Số lượng, ghi chú và thao tác thêm giỏ. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function initPurchaseControls({ $, $$, product, money }) {
    const addButton = $("#detail-add-to-cart");
    const purchaseNote = $("#purchase-note");
    const quantityInput = $("#quantity");
    const decreaseButton = $("#detail-quantity-decrease");
    const increaseButton = $("#detail-quantity-increase");
    quantityInput.max = String(Number.MAX_SAFE_INTEGER);
    if (product.additionalCopyUnitPrice != null && money) {
      const copyNote = document.createElement("p");
      copyNote.className = "purchase-note";
      copyNote.textContent = `Từ bản thứ 2 cùng thiết kế: ${money.format(product.additionalCopyUnitPrice)}/bản, chưa gồm phụ kiện.`;
      quantityInput.closest(".detail-cart-row")?.after(copyNote);
    }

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
    customizeButton.addEventListener("click", async () => {
      const routing = window.MemoriaCustomizationRouting;
      if (!routing?.getDestination) {
        purchaseNote.dataset.state = "error";
        purchaseNote.textContent = "Chưa khởi tạo được điểm nối luồng tùy chỉnh. Vui lòng tải lại trang.";
        return;
      }

      try {
        const quantity = quantityInput.valueAsNumber;
        if (!Number.isSafeInteger(quantity) || quantity < 1) {
          quantityInput.setCustomValidity("Vui lòng nhập số nguyên dương hợp lệ.");
          quantityInput.reportValidity();
          return;
        }
        if (quantity > 99) throw new Error("Studio hỗ trợ tối đa 99 sản phẩm mỗi dòng. Vui lòng giảm số lượng.");
        const destination = routing.getDestination(product.id);
        const options = {};
        $$("#detail-choices select").forEach(select => {
          options[select.dataset.optionLabel || select.id] = select.value;
        });
        const currentParams = new URLSearchParams(window.location.search);
        const entry = {
          product_id: Number(product.id),
          quantity,
          options,
          personal_note: $("#personal-note").value.trim().slice(0, 500),
          cart_item_id: currentParams.get("cart_item_id"),
          guest_cart_item_id: currentParams.get("guest_cart_item_id"),
          source: "product-detail",
        };

        // Chỉ bàn giao ngữ cảnh sản phẩm; không upload/chuyển file ảnh tại trang chi tiết.
        try {
          window.sessionStorage.setItem(routing.ENTRY_KEY, JSON.stringify(entry));
        } catch {
          throw new Error("Không thể giữ lựa chọn hiện tại. Vui lòng cho phép lưu trữ trình duyệt rồi thử lại.");
        }
        purchaseNote.dataset.state = "info";
        purchaseNote.textContent = "Đang mở bước tải ảnh…";
        customizeButton.disabled = true;
        if (!await routing.checkUploadEditor(destination)) {
          purchaseNote.textContent = "Màn tải ảnh của Studio đang chờ tích hợp. Lựa chọn của bạn đã được giữ lại.";
          return;
        }
        const slotCount = (product.photoUploadGroups || []).reduce((total, group) => total + Number(group.count), 0);
        if (!Number.isSafeInteger(slotCount) || slotCount < 1) {
          throw new Error("Chưa tải được số ô ảnh của sản phẩm.");
        }
        window.sessionStorage.setItem("memoria:product-studio-handoff", JSON.stringify({
          ...entry,
          file_ids: [],
          slot_count: slotCount,
        }));
        window.sessionStorage.setItem("memoria_studio_preview_quantity", String(quantity));
        window.location.assign(destination.url);
      } catch (error) {
        purchaseNote.dataset.state = "error";
        purchaseNote.textContent = error.message || "Không thể mở luồng tùy chỉnh của sản phẩm.";
      } finally {
        customizeButton.disabled = false;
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
      let codes;
      let labels;
      try {
        const adapter = window.MemoriaCartOptions;
        codes = adapter.optionCodes(product, options);
        labels = adapter.optionLabels(product, codes);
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
            const update = await fetch(`/api/cart/items/${encodeURIComponent(editCartItemId)}`, {
              method: "PATCH",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ quantity, options: codes, personal_note: customization.personalNote }),
            });
            const updatePayload = await update.json().catch(() => null);
            if (!update.ok || updatePayload?.success !== true) {
              throw new Error(updatePayload?.error?.message || "Không cập nhật được dòng giỏ.");
            }
            window.location.assign("cart.html");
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
        if (!window.MemoriaCart.updateCartItemCustomization(guestLine.cartItemId, quantity, customization)) {
          purchaseNote.textContent = "Không thể lưu tùy chọn. Vui lòng kiểm tra số bản in hoặc dòng trùng trong giỏ.";
          return;
        }
        window.location.assign("cart.html");
        return;
      }

      window.addToCartWithFeedback(product, quantity, addButton, customization);
    });
  }
  api.initPurchaseControls = initPurchaseControls;
})();
