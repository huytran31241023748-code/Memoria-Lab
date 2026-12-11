import { apiRequest } from "../core/api-client.js";

export async function restoreProductCartContext({ product, documentRef = document, locationRef = window.location, request = apiRequest, guestCartApi = typeof window !== "undefined" ? window : {} } = {}) {
  const params = new URLSearchParams(locationRef.search);
  const rawId = params.get("cart_item_id");
  const guestId = params.get("guest_cart_item_id");
  if (rawId === null && guestId === null) return null;

  if (rawId === null && guestId !== null) {
    const guestItems = typeof guestCartApi.getCart === "function" ? guestCartApi.getCart() : [];
    const guestLine = guestItems.find(item => String(item.cartItemId) === guestId);
    if (!guestLine || String(guestLine.productId) !== String(product.id)) {
      throw new Error("Không tìm thấy dòng giỏ khách hiện tại. Vui lòng quay lại giỏ hàng.");
    }
    const quantity = documentRef.querySelector("#quantity");
    const note = documentRef.querySelector("#personal-note");
    if (quantity) quantity.value = String(guestLine.quantity);
    if (note) note.value = String(guestLine.personalNote || "");
    for (const select of documentRef.querySelectorAll("#detail-choices select")) {
      const selectedValue = guestLine.options?.[select.dataset.optionLabel || select.id];
      if (selectedValue === undefined) continue;
      const matching = Array.from(select.options).find(candidate => candidate.value === selectedValue);
      if (!matching) throw new Error("Lựa chọn trong giỏ khách không còn khả dụng.");
      select.value = matching.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    documentRef.querySelector("#purchase-note")?.replaceChildren(
      documentRef.createTextNode("Đang tiếp tục dòng giỏ khách. Sau khi đăng nhập, dòng này sẽ được chuyển vào giỏ tài khoản và cập nhật thiết kế."),
    );
    documentRef.querySelector("#detail-add-to-cart")?.setAttribute("data-guest-cart-item-id", String(guestLine.cartItemId));
    return guestLine;
  }
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(Number(rawId)) || Number(rawId) < 1) {
    throw new Error("Mã dòng giỏ hàng không hợp lệ.");
  }
  const response = await request("cart", { cache: "no-store" });
  const line = response?.data?.items?.find(item => String(item.cart_item_id) === rawId);
  if (!line || Number(line.product_id) !== Number(product.id)) {
    throw new Error("Không tìm thấy đúng dòng sản phẩm trong giỏ. Vui lòng mở lại từ giỏ hàng.");
  }

  const quantity = documentRef.querySelector("#quantity");
  const note = documentRef.querySelector("#personal-note");
  if (quantity) quantity.value = String(line.quantity);
  if (note) note.value = String(line.personal_note || "");

  for (const select of documentRef.querySelectorAll("#detail-choices select")) {
    const option = (line.options || []).find(item =>
      item.option_label === (select.dataset.optionLabel || select.id));
    if (!option) continue;
    const matching = Array.from(select.options).find(candidate => candidate.value === option.value_label);
    if (!matching) {
      throw new Error(`Lựa chọn ${option.option_label} trong dòng giỏ không còn khả dụng.`);
    }
    select.value = matching.value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  documentRef.querySelector("#purchase-note")?.replaceChildren(
    documentRef.createTextNode(`Đang tiếp tục dòng giỏ #${line.cart_item_id}. Ảnh và thiết kế mới sẽ được cập nhật vào đúng dòng này.`),
  );
  documentRef.querySelector("#detail-add-to-cart")?.setAttribute("data-edit-cart-item-id", String(line.cart_item_id));
  return line;
}
