// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./payments/vnpay-request.validator"),
  ...require("./payments/vnpay-return.validator"),
  ...require("./payments/vnpay-ipn.validator"),
  ...require("./payments/cod.validator"),
  ...require("./payments/signature.validator"),
  ...require("./payments/idempotency.validator"),
};
