// Điểm nối tương thích. Sửa phần xử lý ở các tệp con, không thêm nghiệp vụ vào đây.
module.exports = {
  // Xuất các thao tác gỡ Google, yêu cầu mã và xác nhận xóa của chủ phiên.
  ...require("./auth/account-removal.service"),
  ...require("./auth/registration.service"),
  ...require("./auth/session.service"),
  ...require("./auth/password-reset.service"),
  ...require("./auth/profile.service"),
  ...require("./auth/avatar.service"),
  ...require("./auth/addresses.service"),
  ...require("./auth/users-management.service"),
};
