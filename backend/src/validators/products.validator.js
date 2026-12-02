// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./products/catalog.validator"),
  ...require("./products/detail.validator"),
  ...require("./products/management.validator"),
};
