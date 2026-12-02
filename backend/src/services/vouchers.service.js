// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./vouchers/eligibility.service"),
  ...require("./vouchers/management.service"),
  ...require("./vouchers/usage.service"),
};
