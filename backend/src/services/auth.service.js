// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./auth/registration.service"),
  ...require("./auth/session.service"),
  ...require("./auth/password-reset.service"),
  ...require("./auth/profile.service"),
  ...require("./auth/avatar.service"),
  ...require("./auth/addresses.service"),
  ...require("./auth/users-management.service"),
};
