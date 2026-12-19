// Vũ Huy: xác thực tùy chọn cho API công khai (đề xuất trang chủ).
// Dùng lại requireAuth của Quang, không sửa hành vi đăng nhập: có phiên hợp lệ -> gắn req.user;
// không có/hết hạn/auth chưa cấu hình -> tiếp tục như khách. Không đọc danh tính từ body/query/header tự khai.
const { requireAuth } = require('./auth.middleware');

function optionalAuth(req, res, next) {
  if (!req.headers?.cookie) return next();
  return requireAuth(req, res, () => next());
}

module.exports = { optionalAuth };
