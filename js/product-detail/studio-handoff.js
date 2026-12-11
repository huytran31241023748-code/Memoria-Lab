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

async function readResponse(response) {
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    const error = new Error(payload?.error?.message || "Không thể kết nối với dịch vụ. Vui lòng thử lại.");
    error.status = response.status;
    error.code = payload?.error?.code || "HTTP_ERROR";
    throw error;
  }
  return payload.data;
}

export async function beginProductStudioHandoff({
  product,
  photoState,
  documentRef = document,
  locationRef = window.location,
  storage = window.sessionStorage,
  request = apiRequest,
  optionAdapter = window.MemoriaCartOptions,
} = {}) {
  const productId = Number(product?.id);
  const fileIds = collectStudioFileIds(photoState);
  if (productId !== Number(photoState.productId)) throw new Error("Sản phẩm và danh sách ảnh không khớp.");

  // Preflight sessionStorage before creating a cart line, avoiding an orphan line if storage is blocked.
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
    if (JSON.stringify(Object.entries(existingOptions).sort()) !== JSON.stringify(Object.entries(options).sort())) {
      throw new Error("Lựa chọn sản phẩm đã khác dòng giỏ hiện tại. Hãy giữ đúng lựa chọn hoặc tạo dòng giỏ mới.");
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
  if (existingDesignId) destination.searchParams.set("designId", String(existingDesignId));
  locationRef.assign(destination.href);
  return handoff;
}
