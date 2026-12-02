// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./uploads/receive.validator"),
  ...require("./uploads/access.validator"),
  ...require("./uploads/validation.validator"),
};
