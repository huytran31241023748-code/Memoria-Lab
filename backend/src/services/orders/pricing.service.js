const { AppError, notImplemented } = require("../../utils/app-error");
// Quyên: công thức tiền duy nhất tại server (đặc tả GĐ1 mục 3).
// Giỏ hàng và tạo đơn cùng dùng calculateLineAmounts để không có hai công thức khác nhau.

function toVnd(value, label) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new AppError(500, "PRICE_DATA_INVALID", `Dữ liệu giá không hợp lệ: ${label}.`);
  }
  return number;
}

// Thành tiền một dòng: (đơn giá + phụ thu mỗi sản phẩm) × số lượng. Tiền VND nguyên, không số lẻ.
function calculateLineAmounts({ basePrice, surcharges = [], quantity }) {
  const unitPrice = toVnd(basePrice, "đơn giá");
  const surchargePerUnit = surcharges.reduce((sum, value) => sum + toVnd(value, "phụ thu"), 0);
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new AppError(500, "PRICE_DATA_INVALID", "Dữ liệu giá không hợp lệ: số lượng.");
  }
  const lineTotal = (unitPrice + surchargePerUnit) * quantity;
  if (!Number.isSafeInteger(lineTotal)) {
    throw new AppError(400, "CART_QUANTITY_TOO_LARGE", "Số lượng quá lớn.");
  }
  return { unitPrice, surchargePerUnit, quantity, lineTotal };
}

// Tổng đơn (giảm giá voucher, phí giao) làm cùng service tạo đơn ở bước tiếp theo.
async function calculateOrderTotal(command) {
  throw notImplemented("công thức tiền duy nhất tại server");
}

module.exports = { calculateOrderTotal, calculateLineAmounts };
