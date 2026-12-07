// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./payments/vnpay-request.service"),
  ...require("./payments/vnpay-return.service"),
  ...require("./payments/vnpay-ipn.service"),
  ...require("./payments/cod.service"),
  ...require("./payments/signature.service"),
  ...require("./payments/idempotency.service"),
};
