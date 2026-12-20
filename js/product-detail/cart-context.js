import { apiRequest } from "../core/api-client.js";

export async function restoreProductCartContext({ product, documentRef = document, locationRef = window.location, request = apiRequest, guestCartApi = typeof window !== "undefined" ? window : {} } = {}) {
  const params = new URLSearchParams(locationRef.search);
  const rawId = params.get("cart_item_id");
  const guestId = params.get("guest_cart_item_id");
  if (rawId === null && guestId === null) return null;
  const customize = documentRef.querySelector("#detail-customize");
  if (customize && params.get("edit_options") === "1") customize.hidden = true;

  // Khôi phục dòng giỏ khách từ dữ liệu trên thiết bị.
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
      if (!matching) continue;
      select.value = matching.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    documentRef.querySelector("#purchase-note")?.replaceChildren(
      documentRef.createTextNode("Đang tiếp tục dòng giỏ khách. Sau khi đăng nhập, dòng này sẽ được chuyển vào giỏ tài khoản và cập nhật thiết kế."),
    );
    const add = documentRef.querySelector("#detail-add-to-cart");
    if (add) {
      add.dataset.guestCartItemId = String(guestLine.cartItemId);
      add.textContent = "Cập nhật giỏ hàng";
    }
    return guestLine;
  }
  // Kiểm tra mã dòng giỏ tài khoản trước khi yêu cầu dữ liệu từ máy chủ.
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(Number(rawId)) || Number(rawId) < 1) {
    throw new Error("Mã dòng giỏ hàng không hợp lệ.");
  }
  const response = await request("cart", { cache: "no-store" });
  const line = response?.data?.items?.find(item => String(item.cart_item_id) === rawId);
  // Đối chiếu sản phẩm để tránh điền thông tin của dòng giỏ khác.
  if (!line || Number(line.product_id) !== Number(product.id)) {
    throw new Error("Không tìm thấy đúng dòng sản phẩm trong giỏ. Vui lòng mở lại từ giỏ hàng.");
  }

  const quantity = documentRef.querySelector("#quantity");
  const note = documentRef.querySelector("#personal-note");
  if (quantity) quantity.value = String(line.quantity);
  if (note) note.value = String(line.personal_note || "");

  // Ghép lựa chọn đã lưu với từng ô theo nhãn thay vì thứ tự hiển thị.
  for (const select of documentRef.querySelectorAll("#detail-choices select")) {
    const option = (line.options || []).find(item =>
      item.option_label === (select.dataset.optionLabel || select.id));
    if (!option) continue;
    const matching = Array.from(select.options).find(candidate => candidate.value === option.value_label);
    if (!matching) continue;
    select.value = matching.value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  documentRef.querySelector("#purchase-note")?.replaceChildren(
    documentRef.createTextNode(line.available === false
      ? "Hãy kiểm tra lựa chọn hiện có rồi bấm Cập nhật giỏ hàng."
      : "Thay đổi sẽ được lưu vào đúng dòng trong giỏ của bạn."),
  );
  const add = documentRef.querySelector("#detail-add-to-cart");
  if (add) {
    add.dataset.editCartItemId = String(line.cart_item_id);
    add.textContent = "Cập nhật giỏ hàng";
  }
  if (customize && line.available === false) customize.disabled = true;
  return line;
}
