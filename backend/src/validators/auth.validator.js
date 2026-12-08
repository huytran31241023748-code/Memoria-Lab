// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./auth/registration.validator"),
  ...require("./auth/session.validator"),
  ...require("./auth/password-reset.validator"),
  ...require("./auth/profile.validator"),
  ...require("./auth/addresses.validator"),
  ...require("./auth/users-management.validator"),
};
