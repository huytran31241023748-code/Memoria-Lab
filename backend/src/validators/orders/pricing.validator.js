const { requireUser } = require("../cart/items.validator");
const { provinceCode, voucherCode, requireBody } = require("./checkout.validator");
// Quyên: xem trước tổng tiền trước khi đặt (cùng công thức với lúc tạo đơn).
// Đầu vào: province_code, voucher_code (nếu có). Không nhận số tiền nào từ trình duyệt.
function calculateOrderTotal(input) {
  const userId = requireUser(input);
  const body = requireBody(input);
  return { userId, provinceCode: provinceCode(body), voucherCode: voucherCode(body) };
}
module.exports = { calculateOrderTotal };
