// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./orders/query.service"),
  ...require("./orders/checkout.service"),
  ...require("./orders/cancellation.service"),
  ...require("./orders/revisions.service"),
  ...require("./orders/pricing.service"),
  ...require("./orders/state.service"),
  ...require("./orders/snapshot.service"),
  ...require("./orders/confirmation-email.service"),
};
