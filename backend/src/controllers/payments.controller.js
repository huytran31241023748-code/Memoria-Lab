// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./payments/vnpay-request.controller"),
  ...require("./payments/vnpay-return.controller"),
  ...require("./payments/vnpay-ipn.controller"),
  ...require("./payments/cod.controller"),
  ...require("./payments/signature.controller"),
  ...require("./payments/idempotency.controller"),
  ...require("./payments/admin-payment.controller"),
};
