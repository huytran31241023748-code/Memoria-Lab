// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./vouchers/eligibility.validator"),
  ...require("./vouchers/management.validator"),
  ...require("./vouchers/usage.validator"),
};
