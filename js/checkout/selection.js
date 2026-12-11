// Quyên: các dòng giỏ khách chọn để thanh toán (QUY TẮC THIẾT KẾ 8.5, 9.1).
// Trang giỏ lưu mã các dòng đã chọn vào sessionStorage trước khi sang checkout; checkout chỉ hiển thị,
// tính tiền và đặt đúng các dòng này. Server vẫn kiểm tra lại từng dòng (đủ ảnh, file hợp lệ, còn trong giỏ).
export const SELECTION_KEY = "memoria_checkout_selection";

export function saveCheckoutSelection(ids, storage = globalThis.sessionStorage) {
  try {
    storage?.setItem(SELECTION_KEY, JSON.stringify(ids));
  } catch {
    // Trình duyệt chặn lưu tạm: checkout sẽ dùng mặc định là mọi dòng đã hoàn thiện.
  }
}

function readSaved(storage) {
  try {
    const value = JSON.parse(storage?.getItem(SELECTION_KEY) || "null");
    return Array.isArray(value) ? value.map(Number).filter(Number.isSafeInteger) : null;
  } catch {
    return null;
  }
}

// Trả giỏ chỉ gồm các dòng được chọn VÀ đã hoàn thiện. Chưa có lựa chọn đã lưu thì lấy mọi dòng đã hoàn thiện.
export function selectCheckoutLines(cart, storage = globalThis.sessionStorage) {
  const eligible = (cart?.items || []).filter((item) => item.checkout_eligible);
  const saved = readSaved(storage);
  const items = saved ? eligible.filter((item) => saved.includes(item.cart_item_id)) : eligible;
  return {
    ...cart,
    items,
    subtotal: items.reduce((sum, item) => sum + item.line_total, 0),
    total_quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    has_unavailable_items: false,
    skipped_count: (cart?.items || []).length - items.length,
    cart_item_ids: items.map((item) => item.cart_item_id),
  };
}
