// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./designs/persistence.controller"),
  ...require("./designs/versions.controller"),
  ...require("./designs/export.controller"),
  ...require("./designs/preview.controller"),
};
