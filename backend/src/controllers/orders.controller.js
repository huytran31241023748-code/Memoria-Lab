// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./orders/query.controller"),
  ...require("./orders/checkout.controller"),
  ...require("./orders/cancellation.controller"),
  ...require("./orders/revisions.controller"),
  ...require("./orders/pricing.controller"),
  ...require("./orders/state.controller"),
  ...require("./orders/snapshot.controller"),
  ...require("./orders/confirmation-email.controller"),
  ...require("./orders/print-file.controller"),
};
