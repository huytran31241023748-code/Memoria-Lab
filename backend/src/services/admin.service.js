// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./admin/dashboard.service"),
  ...require("./admin/order-list.service"),
  ...require("./admin/design-approval.service"),
  ...require("./admin/print-access.service"),
};
