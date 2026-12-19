// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./vouchers/eligibility.controller"),
  ...require("./vouchers/management.controller"),
  ...require("./vouchers/usage.controller"),
  ...require("./vouchers/available.controller"),
};
