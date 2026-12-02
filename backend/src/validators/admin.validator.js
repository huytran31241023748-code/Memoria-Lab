// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./admin/dashboard.validator"),
  ...require("./admin/order-list.validator"),
  ...require("./admin/design-approval.validator"),
  ...require("./admin/print-access.validator"),
};
