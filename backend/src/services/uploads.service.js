// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./uploads/receive.service"),
  ...require("./uploads/access.service"),
  ...require("./uploads/validation.service"),
};
