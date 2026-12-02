// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./uploads/receive.controller"),
  ...require("./uploads/access.controller"),
  ...require("./uploads/validation.controller"),
};
