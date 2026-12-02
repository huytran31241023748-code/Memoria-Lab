// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./products/catalog.controller"),
  ...require("./products/detail.controller"),
  ...require("./products/management.controller"),
};
