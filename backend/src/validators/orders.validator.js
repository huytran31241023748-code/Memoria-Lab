// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./orders/query.validator"),
  ...require("./orders/checkout.validator"),
  ...require("./orders/cancellation.validator"),
  ...require("./orders/revisions.validator"),
  ...require("./orders/pricing.validator"),
  ...require("./orders/state.validator"),
  ...require("./orders/snapshot.validator"),
  ...require("./orders/confirmation-email.validator"),
};
