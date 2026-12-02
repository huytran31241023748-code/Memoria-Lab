// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./products/catalog.service"),
  ...require("./products/detail.service"),
  ...require("./products/management.service"),
};
