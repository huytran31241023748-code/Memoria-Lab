// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./designs/persistence.validator"),
  ...require("./designs/versions.validator"),
  ...require("./designs/export.validator"),
  ...require("./designs/preview.validator"),
};
