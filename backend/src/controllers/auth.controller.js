// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  // Xuất các thao tác gỡ Google, yêu cầu mã và xác nhận xóa của chủ phiên.
  ...require("./auth/account-removal.controller"),
  ...require("./auth/registration.controller"),
  ...require("./auth/session.controller"),
  ...require("./auth/password-reset.controller"),
  ...require("./auth/profile.controller"),
  ...require("./auth/avatar.controller"),
  ...require("./auth/addresses.controller"),
  ...require("./auth/users-management.controller"),
};
