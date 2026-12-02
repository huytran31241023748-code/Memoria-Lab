// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./designs/persistence.service"),
  ...require("./designs/versions.service"),
  ...require("./designs/export.service"),
  ...require("./designs/preview.service"),
};
