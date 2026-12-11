// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./admin/dashboard.controller"),
  ...require("./admin/order-list.controller"),
  ...require("./admin/design-approval.controller"),
  ...require("./admin/print-access.controller"),
  ...require("./reviews/moderation.controller"),
};
