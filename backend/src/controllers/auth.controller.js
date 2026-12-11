// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  ...require("./auth/registration.controller"),
  ...require("./auth/session.controller"),
  ...require("./auth/password-reset.controller"),
  ...require("./auth/profile.controller"),
  ...require("./auth/avatar.controller"),
  ...require("./auth/addresses.controller"),
  ...require("./auth/users-management.controller"),
};
