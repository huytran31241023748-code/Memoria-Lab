import { apiRequest } from "../core/api-client.js";

const STUDIO_SLOT_COUNTS = Object.freeze({ 1: 3, 2: 4, 3: 4, 5: 1 });
const HANDOFF_KEY = "memoria:product-studio-handoff";

export function collectStudioFileIds(photoState) {
  const productId = Number(photoState?.productId);
  const expected = STUDIO_SLOT_COUNTS[productId];
  if (!expected) throw new Error("Sản phẩm này không chuyển sang Studio.");
  if (photoState.ready !== true || !Array.isArray(photoState.groups) || photoState.groups.length !== 1) {
    throw new Error("Ảnh chưa đủ hoặc chưa được xác minh để chuyển sang Studio.");
  }
  const photos = photoState.groups[0]?.photos;
  if (!Array.isArray(photos) || photos.length !== expected) {
    throw new Error(`Cần đúng ${expected} ảnh theo thứ tự của sản phẩm.`);
  }
  const ordered = [...photos].sort((a, b) => Number(a.slotIndex) - Number(b.slotIndex));
  const ids = ordered.map((photo, index) => {
    if (photo.slotIndex !== index + 1 || photo.state !== "ready"
      || !Number.isSafeInteger(photo.fileId) || photo.fileId < 1) {
      throw new Error(`Ảnh ở vị trí ${index + 1} chưa được tải và xác minh hoàn tất.`);
    }
    return photo.fileId;
  });
  return ids;
}

// Chuẩn bị dữ liệu Studio từ trang sản phẩm. Giữ mã sản phẩm, lựa chọn và ngữ cảnh dòng giỏ để bước tiếp theo mở đúng thiết kế.
export async function beginProductStudioHandoff({
  product,
  photoState,
  documentRef = document,
  locationRef = window.location,
  storage = window.sessionStorage,
  request = apiRequest,
  optionAdapter = window.MemoriaCartOptions,
  guestCartApi = typeof window !== "undefined" ? window : {},
} = {}) {
  const productId = Number(product?.id);
  const fileIds = collectStudioFileIds(photoState);
  if (productId !== Number(photoState.productId)) throw new Error("Sản phẩm và danh sách ảnh không khớp.");

  // Kiểm tra khả năng ghi sessionStorage trước khi tạo dòng giỏ, tránh để lại dòng không nhận được dữ liệu bàn giao.
  const probe = `${HANDOFF_KEY}:probe`;
  storage.setItem(probe, "1");
  storage.removeItem(probe);

  const userResponse = await request("auth/me", { cache: "no-store" });
  if (!Number.isSafeInteger(userResponse?.data?.id)) {
    const error = new Error("Phiên đăng nhập đã hết hạn. Hãy đăng nhập rồi thử lại.");
    error.status = 401;
    error.code = "AUTH_REQUIRED";
    throw error;
  }

  const chosen = {};
  for (const select of documentRef.querySelectorAll("#detail-choices select")) {
    chosen[select.dataset.optionLabel || select.id] = select.value;
  }
  if (!optionAdapter?.optionCodes) throw new Error("Chưa tải được bộ chuyển mã lựa chọn sản phẩm.");
  const options = optionAdapter.optionCodes(product, chosen);
  const quantity = Number(documentRef.querySelector("#quantity")?.value || 1);
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 2147483647) {
    throw new Error("Số lượng phải là số nguyên dương hợp lệ.");
  }
  const personalNote = String(documentRef.querySelector("#personal-note")?.value || "").trim().slice(0, 500);
  const params = new URLSearchParams(locationRef.search);
  const requestedCartItemId = params.get("cart_item_id");
  const guestCartItemId = params.get("guest_cart_item_id");
  let cartItemId;
  let existingDesignId = null;

  if (requestedCartItemId) {
    if (!/^\d+$/.test(requestedCartItemId) || Number(requestedCartItemId) < 1) {
      throw new Error("Mã dòng giỏ hàng không hợp lệ.");
    }
    const cart = await request("cart", { cache: "no-store" });
    const line = cart?.data?.items?.find(item => String(item.cart_item_id) === requestedCartItemId);
    if (!line || Number(line.product_id) !== productId) {
      throw new Error("Không tìm thấy đúng dòng sản phẩm trong giỏ. Vui lòng mở lại từ giỏ hàng.");
    }
    const existingOptions = Object.fromEntries((line.options || []).map(option => [option.option_code, option.value_code]));
    if (JSON.stringify(Object.entries(existingOptions).sort()) !== JSON.stringify(Object.entries(options).sort())
      || String(line.personal_note || "") !== personalNote) {
      throw new Error("Lựa chọn hoặc ghi chú đã khác dòng giỏ hiện tại. Hãy giữ nguyên thông tin để tiếp tục đúng dòng.");
    }
    if (line.quantity !== quantity) {
      await request(`cart/items/${requestedCartItemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
    }
    cartItemId = Number(line.cart_item_id);
    existingDesignId = Number.isSafeInteger(line.design_id) ? line.design_id : null;
  } else {
    const guestItems = typeof guestCartApi.getCart === "function" ? guestCartApi.getCart() : [];
    let targetIndex = -1;
    if (guestCartItemId) {
      targetIndex = guestItems.findIndex(item => String(item.cartItemId) === guestCartItemId);
      if (targetIndex < 0) throw new Error("Không tìm thấy dòng giỏ khách cần tiếp tục.");
    } else {
      targetIndex = guestItems.findIndex(item => {
        if (String(item.productId) !== String(productId)
          || String(item.personalNote || "").trim() !== personalNote) return false;
        const guestOptionCodes = optionAdapter.optionCodes(product, item.options || {});
        return JSON.stringify(Object.entries(guestOptionCodes).sort())
          === JSON.stringify(Object.entries(options).sort());
      });
    }
    if (targetIndex >= 0) {
      const guestLine = guestItems[targetIndex];
      if (String(guestLine.productId) !== String(productId)
        || String(guestLine.personalNote || "").trim() !== personalNote) {
        throw new Error("Dòng giỏ khách không khớp sản phẩm hoặc ghi chú.");
      }
      const guestOptionCodes = optionAdapter.optionCodes(product, guestLine.options || {});
      if (JSON.stringify(Object.entries(guestOptionCodes).sort())
        !== JSON.stringify(Object.entries(options).sort())) {
        throw new Error("Lựa chọn hiện tại khác dòng giỏ khách. Vui lòng giữ nguyên lựa chọn để tiếp tục đúng dòng.");
      }
    }
    if (guestItems.length) {
      const merged = await mergeBrowserCart({ request, guestCartApi, targetIndex, quantity });
      cartItemId = merged.cartItemId;
    }
    if (!cartItemId) {
      const created = await request("cart/items", {
        method: "POST",
        body: JSON.stringify({
          product_id: productId,
          quantity,
          options,
          personal_note: personalNote,
        }),
      });
      cartItemId = created?.data?.cart_item_id;
    }
    if (!Number.isSafeInteger(cartItemId) || cartItemId < 1) {
      throw new Error("Giỏ hàng không trả về mã dòng hợp lệ; ảnh chưa được chuyển sang Studio.");
    }
  }

  const handoff = {
    product_id: productId,
    cart_item_id: cartItemId,
    file_ids: fileIds,
    options,
    personal_note: personalNote,
    source: "product-detail",
  };
  storage.setItem(HANDOFF_KEY, JSON.stringify(handoff));
  const destination = new URL("studio.html", locationRef.href);
  destination.searchParams.set("product_id", String(productId));
  destination.searchParams.set("cart_item_id", String(cartItemId));
  destination.searchParams.set("handoff", "product");
  destination.searchParams.set("source", "product-detail");
  if (existingDesignId) destination.searchParams.set("designId", String(existingDesignId));
  locationRef.assign(destination.href);
  return handoff;
}


const PRODUCT_PAGE_PHOTO_RULES = Object.freeze({
  1: [{ min: 3, max: 3 }],
  2: [{ min: 4, max: 4 }],
  3: [{ min: 4, max: 4 }],
  5: [{ min: 1, max: 1 }],
  4: [{ min: 1, max: 1 }],
  6: [{ min: 3, max: 3 }],
  7: [{ min: 3, max: 3 }],
  8: [{ min: 3, max: 3 }, { min: 1, max: 1 }],
});

export function collectPendingPhotoGroups(photoState) {
  const productId = Number(photoState?.productId);
  const rules = PRODUCT_PAGE_PHOTO_RULES[productId];
  if (!rules || !Array.isArray(photoState.groups)
    || photoState.groups.length !== rules.length) {
    throw new Error("Ảnh chưa đủ hoặc cấu hình nhóm ảnh không đúng sản phẩm.");
  }
  let verifiedCount = 0;
  const groups = photoState.groups.map((group, groupIndex) => {
    const photos = Array.isArray(group.photos) ? [...group.photos] : [];
    const rule = rules[groupIndex];
    if (photos.length < rule.min || photos.length > rule.max) {
      throw new Error(`Nhóm ảnh ${groupIndex + 1} cần từ ${rule.min} đến ${rule.max} ảnh.`);
    }
    photos.sort((a, b) => Number(a.slotIndex) - Number(b.slotIndex));
    const fileIds = photos.map((photo, index) => {
      if (photo.slotIndex !== index + 1) {
        throw new Error("Thứ tự vị trí ảnh không hợp lệ.");
      }
      if (photo.state === "empty" && photo.fileId == null) return null;
      if (photo.state !== "ready"
        || !Number.isSafeInteger(photo.fileId) || photo.fileId < 1) {
        throw new Error(`Ảnh ${index + 1} của nhóm ${groupIndex + 1} chưa được tải và xác minh.`);
      }
      verifiedCount += 1;
      return photo.fileId;
    });
    return {
      component_index: groupIndex + 1,
      layout: group.layout || null,
      file_ids: fileIds,
    };
  });
  if (!verifiedCount) throw new Error("Chưa có ảnh đã tải và xác minh để lưu vào giỏ.");
  return groups;
}

// Khi chuyển giỏ trình duyệt, giữ khóa dòng từ dữ liệu hiện có để kết quả được gắn lại đúng cấu hình.
export async function mergeBrowserCart({ request, guestCartApi, targetIndex = -1, quantity }) {
  const items = typeof guestCartApi.getCart === "function" ? guestCartApi.getCart() : [];
  if (!items.length) return { cartItemId: null, items: [] };
  const target = targetIndex >= 0 ? items[targetIndex] : null;
  if (target && Number(target.quantity) !== quantity
    && typeof guestCartApi.updateCartItemQuantity === "function") {
    if (!guestCartApi.updateCartItemQuantity(target.cartItemId, quantity)) {
      throw new Error("Không cập nhật được số lượng của dòng giỏ khách.");
    }
  }
  const currentItems = guestCartApi.getCart();
  const result = await request("cart/merge", {
    method: "POST",
    body: JSON.stringify({
      items: currentItems.map(item => ({
        product_id: Number(item.productId),
        quantity: Number(item.quantity),
        options: item.options || {},
        personal_note: item.personalNote || "",
      })),
    }),
  });
  const merged = result?.data?.merged || [];
  for (const item of merged) {
    const local = currentItems[item.index];
    if (local && typeof guestCartApi.removeCartItem === "function") {
      guestCartApi.removeCartItem(local.cartItemId);
    }
  }
  const targetResult = targetIndex >= 0 ? merged.find(item => item.index === targetIndex) : null;
  if (targetIndex >= 0 && !targetResult?.cart_item_id) {
    const skipped = (result?.data?.skipped || []).find(item => item.index === targetIndex);
    throw new Error(skipped?.message || "Không chuyển được dòng giỏ khách; dòng gốc vẫn được giữ.");
  }
  return {
    cartItemId: targetResult ? Number(targetResult.cart_item_id) : null,
    items: currentItems,
  };
}

// Đưa ảnh đã xác minh vào dòng giỏ theo chế độ hiện tại: cập nhật dòng đang sửa hoặc thêm dòng khi bắt đầu từ trang sản phẩm.
export async function saveProductPhotosToCart({
  product,
  photoState,
  documentRef = document,
  locationRef = window.location,
  storage = window.sessionStorage,
  request = apiRequest,
  optionAdapter = window.MemoriaCartOptions,
  guestCartApi = typeof window !== "undefined" ? window : {},
} = {}) {
  const productId = Number(product?.id);
  const groups = collectPendingPhotoGroups(photoState);
  if (productId !== Number(photoState.productId)) throw new Error("Sản phẩm và nhóm ảnh không khớp.");
  const probe = `${HANDOFF_KEY}:pending-probe`;
  storage.setItem(probe, "1");
  storage.removeItem(probe);

  const auth = await request("auth/me", { cache: "no-store" });
  if (!Number.isSafeInteger(auth?.data?.id)) {
    const error = new Error("Cần đăng nhập để lưu ảnh đã tải lên vào dòng giỏ.");
    error.status = 401;
    error.code = "AUTH_REQUIRED";
    throw error;
  }

  const chosen = {};
  for (const select of documentRef.querySelectorAll("#detail-choices select")) {
    chosen[select.dataset.optionLabel || select.id] = select.value;
  }
  if (!optionAdapter?.optionCodes || !optionAdapter?.optionLabels) {
    throw new Error("Chưa tải được bộ chuyển mã lựa chọn sản phẩm.");
  }
  const options = optionAdapter.optionCodes(product, chosen);
  const labels = optionAdapter.optionLabels(product, options);
  const quantity = Number(documentRef.querySelector("#quantity")?.value || 1);
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 2147483647) {
    throw new Error("Số lượng phải là số nguyên dương hợp lệ.");
  }
  const personalNote = String(documentRef.querySelector("#personal-note")?.value || "").trim().slice(0, 500);
  const params = new URLSearchParams(locationRef.search);
  const serverCartItemId = params.get("cart_item_id");
  const guestCartItemId = params.get("guest_cart_item_id");
  let cartItemId = null;

  if (serverCartItemId) {
    if (!/^\d+$/.test(serverCartItemId) || Number(serverCartItemId) < 1) {
      throw new Error("Mã dòng giỏ hàng không hợp lệ.");
    }
    const cart = await request("cart", { cache: "no-store" });
    const line = cart?.data?.items?.find(item => String(item.cart_item_id) === serverCartItemId);
    if (!line || Number(line.product_id) !== productId) {
      throw new Error("Không tìm thấy đúng dòng sản phẩm trong giỏ.");
    }
    const lineOptions = Object.fromEntries((line.options || []).map(option => [option.option_code, option.value_code]));
    if (JSON.stringify(Object.entries(lineOptions).sort()) !== JSON.stringify(Object.entries(options).sort())
      || String(line.personal_note || "") !== personalNote) {
      throw new Error("Lựa chọn hoặc ghi chú khác dòng giỏ hiện tại; không thể tự tạo dòng thay thế.");
    }
    if (line.quantity !== quantity) {
      await request(`cart/items/${serverCartItemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
    }
    cartItemId = Number(line.cart_item_id);
  } else {
    const localItems = typeof guestCartApi.getCart === "function" ? guestCartApi.getCart() : [];
    let targetIndex = -1;
    if (guestCartItemId) {
      targetIndex = localItems.findIndex(item => String(item.cartItemId) === guestCartItemId);
      if (targetIndex < 0) throw new Error("Không tìm thấy dòng giỏ khách cần tiếp tục.");
    } else {
      targetIndex = localItems.findIndex(item => {
        if (Number(item.productId) !== productId
          || String(item.personalNote || "").trim() !== personalNote) return false;
        const localOptions = optionAdapter.optionCodes(product, item.options || {});
        return JSON.stringify(Object.entries(localOptions).sort()) === JSON.stringify(Object.entries(options).sort());
      });
    }
    if (targetIndex >= 0) {
      const target = localItems[targetIndex];
      if (Number(target.productId) !== productId
        || String(target.personalNote || "").trim() !== personalNote) {
        throw new Error("Dòng giỏ khách không khớp sản phẩm hoặc ghi chú.");
      }
      const localOptions = optionAdapter.optionCodes(product, target.options || {});
      if (JSON.stringify(Object.entries(localOptions).sort()) !== JSON.stringify(Object.entries(options).sort())) {
        throw new Error("Lựa chọn hiện tại khác dòng giỏ khách; vui lòng giữ nguyên để tiếp tục đúng dòng.");
      }
    }
    if (localItems.length) {
      const merged = await mergeBrowserCart({ request, guestCartApi, targetIndex, quantity });
      cartItemId = merged.cartItemId;
    }
    if (!cartItemId) {
      const created = await request("cart/items", {
        method: "POST",
        body: JSON.stringify({
          product_id: productId,
          quantity,
          options,
          personal_note: personalNote,
        }),
      });
      cartItemId = Number(created?.data?.cart_item_id);
    }
  }

  if (!Number.isSafeInteger(cartItemId) || cartItemId < 1) {
    throw new Error("Không nhận được mã dòng giỏ hợp lệ; ảnh chưa được lưu vào giỏ.");
  }
  const pending = {
    product_id: productId,
    cart_item_id: cartItemId,
    groups,
    options,
    option_labels: labels,
    quantity,
    personal_note: personalNote,
    qr_fixed: productId === 7,
    combo_components: productId === 8 ? 2 : 1,
    source: "product-detail",
  };
  storage.setItem(`memoria:product-pending-uploads:${cartItemId}`, JSON.stringify(pending));
  return pending;
}
