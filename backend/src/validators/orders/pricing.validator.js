const { requireUser } = require("../cart/items.validator");
const { provinceCode, voucherCode, cartItemIds, requireBody } = require("./checkout.validator");
// Quyên: xem trước tổng tiền trước khi đặt (cùng công thức với lúc tạo đơn).
// Đầu vào: province_code, voucher_code (nếu có), cart_item_ids (các dòng được chọn). Không nhận số tiền nào từ trình duyệt.
function calculateOrderTotal(input) {
  const userId = requireUser(input);
  const body = requireBody(input);
  return { userId, provinceCode: provinceCode(body), voucherCode: voucherCode(body), cartItemIds: cartItemIds(body) };
}
module.exports = { calculateOrderTotal };
